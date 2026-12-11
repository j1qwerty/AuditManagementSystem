import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { lakhToRupees, findingForm, editFindingFields, appendFindingResponse, transitionFinding } from '../src/lib/findings.js'
import { recordRecovery, submitComplianceResponse, resolveCompliance } from '../src/lib/paraRules.js'
import { partOf, assertOfficialNumbers, draftParaFields, assertParaEdit } from '../src/lib/officialParaRules.js'
import { replyCommand, linkedParaProjection } from '../src/lib/replyRules.js'
import { complianceCases, independentComplianceCases } from '../src/lib/complianceCases.js'
import { correctiveActionCommand, assertSeparateFollowup } from '../src/lib/correctiveActionRules.js'
import { paise, recoveryTotals } from '../src/lib/recoveryRules.js'
import { dispositionCommand, committeeDisposalChoices, objectionRegister, objectionRegisterRows, OBJECTION_FLOW_KEYS } from '../src/lib/dispositionRules.js'
import { closureCommand, closureReportReady } from '../src/lib/closureRules.js'
import { taskInbox } from '../src/lib/taskInbox.js'
import { canRoute } from '../src/lib/permissions.js'

describe('Findings, Official Paras & Replies', () => {
  test('canonical amount roundtrip, history preservation, response appending, and non-stale transitions', () => {
    const old = { id: 'f', title: 'Old', amount: 99, amountInvolved: 250000, responses: [{ text: 'existing' }] }
    const form = findingForm(old)
    assert.equal(form.amount, '2.5')
    const next = editFindingFields(old, { ...form, amount: '3.25', title: 'New' })
    assert.equal(next.amountInvolved, 325000)
    assert.equal('amount' in next, false)
    assert.deepEqual(next.responses, old.responses)
    assert.equal(editFindingFields(next, { ...findingForm(next), title: 'Only title' }).amountInvolved, 325000)
    for (const invalid of [-1, Infinity, 'abc', 1e20]) assert.throws(() => lakhToRupees(invalid))

    const base = { status: 'Open', responses: [] }
    const r1 = appendFindingResponse(base, { id: 'a', name: 'Admin', role: 'admin' }, 'First', '2026-12-01')
    const r2 = appendFindingResponse(r1, { id: 'c', name: 'Coordinator', role: 'coordinator' }, 'Second', '2026-12-02')
    assert.equal(r2.status, 'Under Review')
    assert.deepEqual(r2.responses.map((x) => [x.userId, x.role, x.text]), [['a', 'admin', 'First'], ['c', 'coordinator', 'Second']])
    assert.throws(() => appendFindingResponse({ ...r2, status: 'Closed' }, { id: 'c' }, 'Third'))

    const actor = { id: 'a', name: 'Alice', role: 'senior' }
    assert.throws(() => transitionFinding(base, 'Resolved', actor, '', 'Open'))
    const resolved = transitionFinding(base, 'Resolved', actor, 'Verified', 'Open', 'date')
    assert.equal(resolved.responses[0].userId, 'a')
    assert.equal(resolved.resolutionNote, 'Verified')
    assert.throws(() => transitionFinding(resolved, 'Closed', actor, 'test', 'Open'))
  })

  test('official para classification rules lock issued records and keep severity separate from official part', () => {
    assert.equal(partOf({ severity: 'Critical' }), 'Unclassified')
    assert.throws(() => assertOfficialNumbers([{ number: '1' }, { number: ' 1 ' }]))
    assert.doesNotThrow(() => assertOfficialNumbers([{ number: '1' }, { number: '2' }]))
    assert.throws(() => draftParaFields({ annualPlanId: 'p', leadAuditorId: 'a' }, { id: 'b' }))
    assert.equal(draftParaFields({ annualPlanId: 'p', leadAuditorId: 'a' }, { id: 'a' }).part, 'Unclassified')
    assert.throws(() => assertParaEdit({ lifecycleVersion: 1, issuedAt: 'date', raisedBy: 'a' }, { id: 'a' }))
  })

  test('linked corrective action reflects canonical para and reply command validates audit scope', () => {
    const o = { id: 'o', findingId: 'f', status: 'Resolved' }
    const f = { id: 'f', lifecycleVersion: 1, status: 'Open', complianceStatus: 'Non-Compliant', dueDate: '2026-01-01' }
    assert.equal(linkedParaProjection(o, [f]).status, 'Open')
    assert.equal(linkedParaProjection(o, [{ ...f, status: 'Disposed' }]).status, 'Resolved')
    assert.equal(linkedParaProjection(o, []), o)
    assert.throws(() => replyCommand(f, {}, { audits: [] }, { id: 'u' }))
  })
})

describe('Compliance Cases, Corrective Actions & Recovery Ledger', () => {
  test('legacy recovery receipts and compliance response assessment preserve independent closure', () => {
    const rows = {
      users: [
        { id: 'a', role: 'admin', name: 'Admin', status: 'Active' },
        { id: 'c', role: 'coordinator', name: 'Coordinator', departmentId: 'd', status: 'Active' }
      ],
      rolePermissions: []
    }
    const f = { id: 'f', departmentId: 'd', status: 'Open' }
    const next = recordRecovery(f, rows, 'a', { id: 'r', amount: '25.50', reference: 'R1' })
    assert.equal(next.status, 'Open')
    assert.equal(next.recoveries[0].amount, 25.5)
    assert.throws(() => recordRecovery(next, rows, 'a', { id: 'r2', amount: 3, reference: 'r1' }), /already exists/)
    assert.throws(() => recordRecovery(f, rows, 'c', { id: 'r', amount: 3, reference: 'R' }))

    const o = { id: 'o', departmentId: 'd', status: 'Open', complianceStatus: 'Pending', history: [] }
    const response = submitComplianceResponse(o, rows, 'c', { text: 'Action taken', reference: 'V-1' })
    assert.equal(response.status, 'Open')
    assert.equal(response.complianceStatus, 'Pending')
    const result = resolveCompliance(response, rows, 'a', { note: 'Insufficient', result: 'Non-Compliant' })
    assert.equal(result.status, 'Resolved')
    assert.equal(result.complianceStatus, 'Non-Compliant')
    assert.equal(result.departmentResponses.length, 1)
    assert.throws(() => submitComplianceResponse({ ...o, departmentId: 'elsewhere' }, rows, 'c', { text: 'x' }))
  })

  test('canonical compliance cases merge linked observations without mutating original records', () => {
    const f = { id: 'f', auditId: 'a', departmentId: 'd', lifecycleVersion: 1, issuedAt: '2026-01-01', part: 'II(A)', officialNumber: 'A-1', title: 'Official', status: 'Open', dueDate: '2026-02-01' }
    const o = { id: 'o', findingId: 'f', auditId: 'a', departmentId: 'd', status: 'Resolved', dueDate: '2025-12-01', history: [{ event: 'Old recorded action' }] }
    const external = { id: 'e', auditId: 'a', departmentId: 'd', source: 'CAG / AG reference', title: 'Independent' }
    const other = { ...o, id: 'different', departmentId: 'different' }

    const alias = linkedParaProjection(o, [f])
    assert.equal(alias.originalObservationStatus, 'Resolved')
    assert.equal(alias.originalObservationDueDate, '2025-12-01')
    assert.deepEqual(alias.history, o.history)
    assert.deepEqual(independentComplianceCases([o, external, other], [f]).map((x) => x.id), ['e', 'different'])

    const cases = complianceCases([o, external], [f])
    assert.equal(cases.length, 2)
    assert.equal(cases[0].canonicalParaId, 'f')
    assert.equal(cases[0].status, 'Open')
    assert.equal(complianceCases([o], [{ ...f, status: 'Disposed' }])[0].status, 'Resolved')
    assert.equal(complianceCases([o], [{ ...f, issuedAt: null }]).length, 0)
    assert.equal(o.status, 'Resolved')
  })

  test('corrective tasks verify against official replies without closing the para', () => {
    const reviewer = { id: 'r', role: 'admin', status: 'Active' }
    const office = { id: 'o', role: 'coordinator', status: 'Active', departmentId: 'd' }
    const rows = { audits: [{ id: 'a', departmentId: 'd' }], rolePermissions: [], departments: [{ id: 'd' }] }
    const f = { id: 'f', auditId: 'a', departmentId: 'd', lifecycleVersion: 1, issuedAt: '2026-01-01', status: 'Open', revision: 1, complianceStatus: 'Partially Compliant', replyVersions: [{ version: 1, state: 'Partially Compliant', by: 'o', submittedBy: 'o', verifiedBy: 'r', verifiedAt: '2026-01-02' }] }

    const cmd = { action: 'add', id: 't', title: 'Correct voucher register', owner: 'Accounts officer', dueDate: '2026-04-01', revision: 1 }
    assert.throws(() => correctiveActionCommand(f, cmd, rows, office))
    const next = correctiveActionCommand(f, cmd, rows, reviewer)
    assert.equal(next.correctiveActions[0].state, 'Open')
    assert.throws(() => correctiveActionCommand(next, { action: 'verify', id: 't', revision: 1, replyVersion: 1, reason: 'Checked' }, rows, reviewer))
    assert.throws(() => correctiveActionCommand(next, { action: 'verify', id: 't', revision: 2, replyVersion: 2, reason: 'Checked' }, rows, reviewer))
    const done = correctiveActionCommand(next, { action: 'verify', id: 't', revision: 2, replyVersion: 1, reason: 'Checked register' }, rows, reviewer)
    assert.equal(done.correctiveActions[0].state, 'Verified')
    assert.equal(done.status, 'Open')
    assert.equal(done.complianceStatus, 'Partially Compliant')
    assert.deepEqual(done.replyVersions, f.replyVersions)
    assert.equal(f.correctiveActions, undefined)
    assert.throws(() => assertSeparateFollowup({ findingId: 'f', auditId: 'a', departmentId: 'd' }, [f]), /duplicate/)
    assert.doesNotThrow(() => assertSeparateFollowup({ findingId: 'f', auditId: 'a', departmentId: 'd' }, [{ ...f, lifecycleVersion: undefined }]))
    assert.doesNotThrow(() => assertSeparateFollowup({ auditId: 'a', departmentId: 'd' }, [f]))
  })

  test('recovery ledger computes exact paise totals with verified receipts, reversals, and adjustments', () => {
    assert.equal(paise('60.01'), 6001)
    assert.throws(() => paise('1.001'))
    const f = {
      confirmedRecoverablePaise: 6000,
      recoveryLedger: [
        { id: 'a', kind: 'Receipt', state: 'Verified', amountPaise: 2000 },
        { id: 'b', kind: 'Receipt', state: 'Verified', amountPaise: 2000 },
        { kind: 'Receipt', state: 'Pending', amountPaise: 1000 }
      ]
    }
    assert.deepEqual(recoveryTotals(f), { confirmed: 6000, verified: 4000, pending: 1000, adjusted: 0, balance: 2000 })
    f.recoveryLedger.push({ kind: 'Reversal', reverses: 'a' }, { kind: 'Adjustment', amountPaise: 500 })
    assert.equal(recoveryTotals(f).balance, 3500)
  })
})

describe('Para Disposition, Objection Register & Audit Closure', () => {
  const now = Date.parse('2026-12-05T10:00:00Z')
  const stamp = new Date(now - 86400000).toISOString()
  const actions = ['para.dispose', 'para.authority.approve', 'para.reopen.request', 'para.reopen.approve']
  const makeUser = (id, dept = 'd') => ({
    id, name: id, role: 'cao', status: 'Active', appointmentMode: 'Reviewed', activeAppointmentId: 'app-' + id,
    appointments: [{ id: 'app-' + id, userId: id, roleKey: 'cao', side: 'audit', scopeKind: 'department', scopeId: dept, sourceOrderRef: 'TEST-GO', startDate: '2026-01-01', status: 'Active', actions }]
  })
  const actor = makeUser('officer')
  const reviewer = makeUser('reviewer')
  const outsider = makeUser('outsider', 'other')
  const finding = { id: 'f', auditId: 'a', departmentId: 'd', unitId: 'u', lifecycleVersion: 1, part: 'II(A)', officialNumber: 'A1', issuedAt: stamp, issuedReportId: 'r', issuedReportVersion: 1, revision: 2, status: 'Open', confirmedRecoverablePaise: 0, replyVersions: [{ version: 1, state: 'Compliant', by: 'writer', submittedBy: 'ddo', verifiedBy: 'reviewer', verifiedAt: stamp }], recoveryLedger: [] }
  const minutes = { version: 1, confirmedBy: 'chair', submittedBy: 'secretary', confirmedAt: stamp, confirmationReference: 'MIN', cases: [{ ...finding, reportId: 'r', reportVersion: 1 }], decisions: [{ findingId: 'f', decision: 'Dispose', reason: 'Verified' }] }
  const rows = {
    users: [actor, reviewer, outsider],
    rolePermissions: [{ role: 'cao', actions }],
    departments: [{ id: 'd', units: [{ id: 'u' }] }, { id: 'other', units: [] }],
    audits: [{ id: 'a', departmentId: 'd', unitId: 'u', status: 'Closed' }],
    reports: [{ id: 'r', version: 1, auditId: 'a', departmentId: 'd', officialInspection: true, status: 'Final', snapshot: { inputs: { findings: [finding] } } }],
    committees: [{ id: 'c', name: 'Serious', kind: 'serious', departmentId: 'd' }],
    committeeMeetings: [{ id: 'm', committeeId: 'c', phase: 'Minutes confirmed', minutesVersions: [minutes] }]
  }
  const cmd = (f, action, extra = {}, who = actor, w = rows, t = now) => dispositionCommand(f, { action, revision: f.revision, reason: 'Reason', reference: 'Order', ...extra }, w, who, t)

  test('committee disposal, independent reopening, and legal authority disposal are evidence- and revision-bound', () => {
    assert.equal(committeeDisposalChoices(finding, rows).length, 1)
    const c = { authority: 'committee', meetingId: 'm', minutesVersion: 1 }
    assert.throws(() => cmd(finding, 'dispose', c, outsider), /authority/)
    assert.throws(() => cmd({ ...finding, replyVersions: [] }, 'dispose', c), /verification/)
    assert.throws(() => cmd({ ...finding, confirmedRecoverablePaise: 100 }, 'dispose', c), /balances/)
    assert.throws(() => cmd(finding, 'dispose', { ...c, minutesVersion: 2 }), /confirmed committee/)
    assert.throws(() => cmd(finding, 'dispose', c, actor, { ...rows, committees: [{ ...rows.committees[0], departmentId: 'other' }] }), /confirmed committee/)

    const d = cmd(finding, 'dispose', c)
    assert.equal(d.status, 'Disposed')
    assert.equal(rows.audits[0].status, 'Closed')
    const req = cmd(d, 'requestReopen')
    assert.throws(() => cmd(req, 'approveReopen'), /Independent/)
    const reopened = cmd(req, 'approveReopen', {}, reviewer, rows, now + 1000)
    assert.equal(reopened.status, 'Open')
    assert.equal(reopened.dispositionHistory.length, 2)
    assert.deepEqual(objectionRegister([reopened], '2026-12-05', '2026-12-05').map(({ opening, additions, disposed, reopened: rep, closing }) => [opening, additions, disposed, rep, closing]), [[1, 0, 1, 1, 1]])
    assert.throws(() => cmd(reopened, 'dispose', c), /verification/)

    const authReq = cmd(finding, 'requestAuthority')
    assert.throws(() => cmd(authReq, 'approveAuthority'), /Independent/)
    const approved = cmd(authReq, 'approveAuthority', {}, reviewer)
    assert.equal(cmd(approved, 'dispose', { authority: 'legal' }).status, 'Disposed')
    assert.throws(() => cmd({ ...approved, replyVersions: [{ ...finding.replyVersions[0], verifiedAt: new Date(now).toISOString() }] }, 'dispose', { authority: 'legal' }), /approved legal authority/)
  })

  test('objection register reconciles dated movements to grouped bank and guards route access', () => {
    const f = { id: 'a', departmentId: 'd', part: 'II(A)', lifecycleVersion: 1, issuedAt: '2026-03-31T09:00:00Z', dispositionHistory: [{ type: 'Disposed', at: '2026-04-01T10:00:00Z' }, { type: 'Reopened', at: '2026-04-03T10:00:00Z' }] }
    const values = [f, { ...f, id: 'b', issuedAt: '2026-04-05T10:00:00Z', dispositionHistory: [], status: 'Disposed' }, { ...f, id: 'future', issuedAt: '2026-05-01' }, { ...f, id: 'legacy', lifecycleVersion: 0 }, { ...f, id: 'wrongpart', part: 'Unclassified' }]
    const detail = objectionRegisterRows(values, '2026-04-01', '2026-04-30')
    assert.deepEqual(detail.map((r) => r.id), ['a', 'b'])
    assert.deepEqual(detail.map((r) => [r.opening, r.additions, r.reopened, r.disposed, r.closing]), [[1, 0, 1, 1, 1], [0, 1, 0, 0, 1]])
    const [group] = objectionRegister(values, '2026-04-01', '2026-04-30')
    for (const key of OBJECTION_FLOW_KEYS) assert.equal(group[key], detail.reduce((n, r) => n + r[key], 0))
    assert.equal(group.opening + group.additions + group.reopened - group.disposed, group.closing)
    assert.deepEqual(objectionRegisterRows(values, '2026-02-30', '2026-04-01'), [])
    assert.equal(canRoute({ role: 'coordinator', status: 'Active' }, '/objections'), true)
    assert.equal(canRoute({ role: 'unassigned', status: 'Active' }, '/objections'), false)
  })

  test('audit closure requires matching issued report, signing policy, and surfaces accurate inbox tasks', () => {
    const director = { id: 'd', name: 'Director', role: 'director', status: 'Active' }
    const a = { id: 'a', departmentId: 'd', title: 'Audit', status: 'Completed', completedAt: '2026-01-01', annualPlanId: 'p' }
    const r = { id: 'r', auditId: 'a', departmentId: 'd', version: 2, status: 'Final', approvedAt: '2026-01-01', approvedBy: 'Reviewer', issuedAt: '2026-01-02', snapshot: { version: 1 }, officialInspection: true, dispatch: { number: 'D1' }, approvedInspection: {} }

    assert.throws(() => closureCommand(a, { id: 'r', version: 1 }, { reports: [r], rolePermissions: [] }, director, 'Reason'))
    assert.throws(() => closureCommand(a, { id: 'r', version: 2 }, { reports: [r], rolePermissions: [] }, director, ''))
    const closed = closureCommand(a, { id: 'r', version: 2 }, { reports: [r], rolePermissions: [] }, director, 'Reason', '2026-01-03')
    assert.equal(closed.closedAt, '2026-01-03')
    assert.equal(closed.completedAt, a.completedAt)
    assert.equal(closed.issuedReportVersion, 2)
    assert.throws(() => closureCommand({ ...a, ...closed }, { id: 'r', version: 2 }, { reports: [r], rolePermissions: [] }, director, 'Again'))

    assert.equal(closureReportReady(a, r), true)
    for (const patch of [{ departmentId: 'other' }, { status: 'Approved' }, { corrigendumOf: 'prior' }, { dispatch: null }, { signaturePolicy: { mode: 'required' } }]) {
      assert.equal(closureReportReady(a, { ...r, ...patch }), false)
    }
    const admin = { id: 'admin', role: 'admin', status: 'Active' }
    const data = { audits: [a], reports: [r], departments: [{ id: 'd' }], rolePermissions: [] }
    assert.ok(taskInbox(data, admin).some((t) => t.type === 'Close approved audit'))
    assert.ok(!taskInbox({ ...data, reports: [{ ...r, dispatch: null }] }, admin).some((t) => t.type === 'Close approved audit'))
    assert.ok(taskInbox({ ...data, reports: [] }, admin).some((t) => t.type === 'Prepare inspection report'))
  })
})

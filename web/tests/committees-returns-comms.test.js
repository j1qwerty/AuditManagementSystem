import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { constituteCommittee, updateCommittee, deleteCommittee, committeeMemberEligible, committeePeriod, committeePolicyReady, scheduleCommitteeMeeting, committeeProjection, discloseCommitteeConflict } from '../src/lib/committeeRules.js'
import { committeeProceedingCommand, latestConfirmedMinutes } from '../src/lib/committeeProceedings.js'
import { returnPeriod, periodCommand, departmentReturnCommand, returnSnapshot, monthlyReviewOptions } from '../src/lib/returnRules.js'
import { consolidateReturns, consolidationCommand } from '../src/lib/consolidationRules.js'
import { officialMetrics } from '../src/lib/officialMetrics.js'
import { prepareNotice, deliverNotice, cancelNotice, editNotice, acknowledgeNotice, eligibleNoticeRecipients, noticeVisible, sortNoticesNewest } from '../src/lib/noticeRules.js'
import { autoEligibility, recipientsFor, prepareDispatch, notificationAllowed } from '../src/lib/communicationRules.js'
import { correspondenceCommand, correspondenceVisible } from '../src/lib/correspondenceRules.js'
import { taskInbox } from '../src/lib/taskInbox.js'
import { officialRecipients, policyCommand, officialAutoEligibility, prepareOfficialDispatch, referralCommand, referralProjection } from '../src/lib/officialCommunicationRules.js'

describe('Committees & Proceedings', () => {
  const now = Date.parse('2026-12-05T10:00:00Z')
  const stamp = new Date(now).toISOString()
  const makeMember = (id, dept = 'd') => ({
    id, name: id, role: 'cao', status: 'Active', appointmentMode: 'Reviewed', activeAppointmentId: 'a' + id,
    appointments: [{ id: 'a' + id, userId: id, roleKey: 'cao', side: 'audit', scopeKind: 'department', scopeId: dept, sourceOrderRef: 'GO', startDate: '2026-01-01', status: 'Active', actions: ['committee.participate'] }]
  })

  test('committee constitution, FY cadence, duplicate meeting prevention, and conflict disclosure', () => {
    const admin = { id: 'admin', role: 'admin', status: 'Active' }
    const chair = makeMember('chair')
    const secretary = makeMember('secretary')
    const outsider = makeMember('outsider', 'other')
    const rows = {
      users: [admin, chair, secretary, outsider],
      rolePermissions: [{ role: 'cao', actions: ['committee.participate'] }],
      departments: [{ id: 'd', status: 'Active' }, { id: 'other', status: 'Active' }],
      committees: [], committeeMeetings: []
    }
    const form = { id: 'c', name: 'Ordinary committee', kind: 'ordinary', departmentId: 'd', orderRef: 'GO-1', startDate: '2026-12-01', cadence: 'Monthly', members: [{ userId: 'chair', appointmentId: 'achair', seat: 'chair' }, { userId: 'secretary', appointmentId: 'asecretary', seat: 'secretary' }] }

    const c = constituteCommittee(form, rows, admin, now)
    assert.equal(committeePolicyReady(c), false)
    assert.throws(() => constituteCommittee({ ...form, members: [form.members[0], { userId: 'outsider', appointmentId: 'aoutsider', seat: 'secretary' }] }, rows, admin, now), /eligible/)
    assert.throws(() => constituteCommittee(form, rows, chair, now), /administrator/)
    assert.throws(() => constituteCommittee({ ...form, id: 'c2' }, { ...rows, committees: [c] }, admin, now), /overlapping/)

    const workspace = { ...rows, committees: [c] }
    assert.equal(committeeProjection(workspace, chair, now).committees.length, 1)
    assert.equal(committeeProjection(workspace, outsider, now).committees.length, 0)
    assert.equal(committeeProjection(workspace, { ...chair, activeAppointmentId: 'bad' }, now).committees.length, 0)
    assert.equal(committeeMemberEligible(c.members[0], c, { ...rows, rolePermissions: [] }, now), false)

    const request = { id: 'm', date: '2026-12-20', time: '10:00', venue: 'Office' }
    const m = scheduleCommitteeMeeting(request, c, rows, secretary, now)
    assert.equal(m.period, '2026-M12')
    assert.equal(committeePeriod({ ...c, cadence: 'Quarterly' }, '2027-03-31'), '2026-Q4')
    assert.equal(committeePeriod({ ...c, cadence: 'Quarterly' }, '2027-04-01'), '2027-Q1')
    assert.throws(() => scheduleCommitteeMeeting({ ...request, id: 'm2', date: '2026-12-21' }, c, { ...rows, committeeMeetings: [m] }, secretary, now), /already exists/)
    assert.throws(() => scheduleCommitteeMeeting(request, c, rows, chair, now), /secretary/)
    const expired = { ...secretary, appointments: secretary.appointments.map((a) => ({ ...a, endDate: '2026-12-04' })) }
    assert.throws(() => scheduleCommitteeMeeting(request, c, { ...rows, users: [admin, chair, expired] }, expired, now), /secretary/)

    const next = discloseCommitteeConflict(m, c, { revision: 1, reason: 'Prior involvement' }, rows, chair, now)
    assert.equal(next.conflicts[0].userId, 'chair')
    assert.throws(() => discloseCommitteeConflict(next, c, { revision: 1, reason: 'Other' }, rows, chair, now), /changed/)
  })

  test('committee edit and delete allow Admin, Director, and CAO while rejecting other roles', () => {
    const admin = { id: 'admin', name: 'Admin', role: 'admin', status: 'Active' }
    const director = { id: 'dir', name: 'Director', role: 'director', status: 'Active' }
    const cao = { id: 'cao', name: 'CAO', role: 'cao', status: 'Active' }
    const senior = { id: 'sen', name: 'Senior', role: 'senior', status: 'Active' }
    const coord = { id: 'coord', name: 'Coord', role: 'coordinator', departmentId: 'd', status: 'Active' }
    const chair = makeMember('chair')
    const secretary = makeMember('secretary')
    const rows = {
      users: [admin, director, cao, senior, coord, chair, secretary],
      rolePermissions: [
        { role: 'admin', actions: ['committee.constitute'] },
        { role: 'director', actions: ['committee.constitute'] },
        { role: 'cao', actions: ['committee.constitute', 'committee.participate'] },
        { role: 'senior', actions: [] },
        { role: 'coordinator', actions: [] }
      ],
      departments: [{ id: 'd', status: 'Active' }],
      committees: [],
      committeeMeetings: []
    }
    const baseForm = {
      id: 'c_edit',
      kind: 'ordinary',
      name: 'Dept Committee II(B)',
      departmentId: 'd',
      orderRef: 'GO-10',
      startDate: '2026-04-01',
      cadence: 'Monthly',
      members: [
        { userId: 'chair', appointmentId: 'achair', seat: 'chair' },
        { userId: 'secretary', appointmentId: 'asecretary', seat: 'secretary' }
      ]
    }
    const base = constituteCommittee(baseForm, rows, cao, now)
    assert.equal(base.name, 'Dept Committee II(B)')
    assert.throws(() => updateCommittee(base, { ...baseForm, name: 'Unauthorized' }, { ...rows, committees: [base] }, senior, now), /administrator, Director, or Chief Audit Officer/)
    assert.throws(() => deleteCommittee(base, { ...rows, committees: [base] }, coord, now), /administrator, Director, or Chief Audit Officer/)

    const updated = updateCommittee(base, { ...baseForm, name: 'Dept Committee II(B) Revised', orderRef: 'GO-11' }, { ...rows, committees: [base] }, director, now)
    assert.equal(updated.name, 'Dept Committee II(B) Revised')
    assert.equal(updated.orderRef, 'GO-11')
    assert.equal(updated.updatedBy, 'dir')

    const deleted = deleteCommittee(updated, { ...rows, committees: [updated] }, admin, now)
    assert.equal(deleted, null)
  })

  test('committee proceedings enforce part eligibility, quorum, recusals, confirmed minutes, and amendment history', () => {
    const chair = makeMember('chair')
    const sec = makeMember('sec')
    const outsider = makeMember('outside', 'd2')
    const admin = { id: 'admin', status: 'Active', role: 'admin' }
    const audit = { id: 'a', departmentId: 'd', unitId: 'u', title: 'Audit', status: 'Closed' }
    const makePara = (id, part = 'II(B)') => ({ id, part, title: id, departmentId: 'd', unitId: 'u', auditId: 'a', status: 'Open', issuedAt: stamp, issuedReportId: 'r', issuedReportVersion: 1, officialNumber: id, revision: 1, lifecycleVersion: 1, amountInvolved: 100, confirmedRecoverablePaise: 0 })
    const findings = [makePara('B1'), makePara('B2'), makePara('B3'), makePara('A1', 'II(A)')]
    const rows = {
      users: [chair, sec, outsider, admin],
      rolePermissions: [{ role: 'cao', actions: ['committee.participate'] }],
      departments: [{ id: 'd', status: 'Active', units: [{ id: 'u' }] }, { id: 'd2', status: 'Active' }],
      audits: [audit], findings,
      reports: [{ id: 'r', auditId: 'a', departmentId: 'd', version: 1, status: 'Final', officialInspection: true, dispatch: { number: 'IR-1' }, snapshot: { inputs: { findings } } }],
      committees: [], committeeMeetings: []
    }
    const c = constituteCommittee({ id: 'c', name: 'Ordinary', kind: 'ordinary', departmentId: 'd', orderRef: 'GO', startDate: '2026-01-01', cadence: 'Monthly', quorum: 2, policyRef: 'Policy', recusalPolicy: 'Declared', votingPolicy: 'Recorded', members: [{ userId: chair.id, appointmentId: 'achair', seat: 'chair' }, { userId: sec.id, appointmentId: 'asec', seat: 'secretary' }] }, rows, admin, now)
    const command = (m, action, extra = {}, actor = sec, workspace = rows) => committeeProceedingCommand(m, c, { action, revision: m.revision, reason: 'Ref', ...extra }, workspace, actor, now)

    let m = scheduleCommitteeMeeting({ id: 'm', date: '2026-12-05', time: '10:00', venue: 'Room' }, c, rows, sec, now)
    assert.throws(() => command(m, 'addCase', { findingId: 'A1', recommendation: 'Review' }), /not eligible/)
    for (const findingId of ['B1', 'B2', 'B3']) m = command(m, 'addCase', { findingId, recommendation: 'Review' })
    const w = { ...rows, committees: [c], committeeMeetings: [m] }
    assert.equal(committeeProjection(w, chair, now).committeeMeetings[0].agendaVersions.length, 0)
    assert.equal(committeeProjection(w, outsider, now).committeeMeetings.length, 0)
    assert.equal(committeeProjection(w, admin, now).committeeMeetings[0].agendaVersions, undefined)

    m = command(m, 'publish')
    m = command(m, 'attendance', { attendance: ['chair', 'sec'] })
    for (const [findingId, decision] of [['B1', 'Dispose'], ['B2', 'Defer'], ['B3', 'Further evidence']]) {
      m = command(m, 'decide', { findingId, decision, owner: 'Office', dueDate: '2026-12-31', voteReference: 'Vote' })
    }
    m = command(m, 'submitMinutes')
    assert.equal(latestConfirmedMinutes(m), undefined)
    assert.throws(() => command(m, 'confirmMinutes'), /Independent chair/)
    m = command(m, 'confirmMinutes', {}, chair)
    assert.equal(latestConfirmedMinutes(m).decisions.length, 3)
    assert.equal(latestConfirmedMinutes(m).confirmedBy, 'chair')

    m = command(m, 'amendMinutes')
    m = command(m, 'decide', { findingId: 'B1', decision: 'Defer', owner: 'Office', dueDate: '2026-12-31', voteReference: 'Corrected' })
    m = command(m, 'submitMinutes')
    m = command(m, 'confirmMinutes', {}, chair)
    assert.equal(m.minutesVersions.length, 2)
    assert.equal(m.minutesVersions[0].decisions.find((d) => d.findingId === 'B1').decision, 'Dispose')
    assert.equal(m.minutesVersions[1].decisions.find((d) => d.findingId === 'B1').decision, 'Defer')

    let m2 = scheduleCommitteeMeeting({ id: 'm2', date: '2026-12-05', time: '10:00', venue: 'Room' }, c, rows, sec, now)
    m2 = command(m2, 'addCase', { findingId: 'B1', recommendation: 'Review' })
    assert.throws(() => command(m2, 'publish', {}, sec, { ...rows, findings: findings.map((f) => (f.id === 'B1' ? { ...f, revision: 2 } : f)) }), /changed/)
    m2 = command(m2, 'publish')
    m2 = command(m2, 'attendance', { attendance: ['chair', 'sec'] })
    m2 = command(m2, 'decide', { findingId: 'B1', decision: 'Dispose', owner: 'Office', dueDate: '2026-12-31', voteReference: 'Vote', recused: ['sec'] })
    m2 = command(m2, 'submitMinutes')
    assert.throws(() => command(m2, 'confirmMinutes', {}, chair), /quorum/)
  })
})

describe('Official Returns, Consolidation & Official Metrics', () => {
  const now = Date.parse('2027-04-05T10:00:00Z')
  const actions = ['returns.period.manage', 'returns.prepare', 'returns.review']
  const makeReturnUser = (id, role, scopeKind = 'state', scopeId = 'UP') => ({
    id, name: id, role, status: 'Active', appointmentMode: 'Reviewed', activeAppointmentId: id + 'a',
    appointments: [{ id: id + 'a', userId: id, roleKey: role, side: 'audit', scopeKind, scopeId, sourceOrderRef: 'GO', startDate: '2026-01-01', status: 'Active', actions }]
  })

  test('return periods, nil versions, carry-forward reconciliation, monthly committee review, and admin statewide management', () => {
    const director = makeReturnUser('director', 'director')
    const owner = makeReturnUser('owner', 'cao', 'department', 'd')
    const rows = { users: [director, owner], rolePermissions: [{ role: 'director', actions }, { role: 'cao', actions }], departments: [{ id: 'd', name: 'Dept', units: [] }], audits: [], findings: [], reports: [], annualPlans: [], returnPeriods: [], departmentReturns: [] }

    const q4 = returnPeriod(2026, 'Quarterly', 4)
    assert.equal(q4.from, '2027-01-01')
    assert.equal(q4.to, '2027-03-31')
    assert.equal(returnPeriod(2026, 'Monthly', 12).to, '2027-03-31')

    const p = periodCommand(null, { ...q4, revision: 0, dueDate: '2027-04-10', reference: 'GO', reason: 'Approved' }, rows, director, now)
    const w = { ...rows, returnPeriods: [p] }
    const cmd = { action: 'save', id: 'r', periodId: p.id, departmentId: 'd', revision: 0, nil: true, reason: 'Nil' }
    const draft = departmentReturnCommand(null, cmd, w, owner, now)
    const submitted = departmentReturnCommand(draft, { action: 'submit', revision: 1, reason: 'Submit' }, w, owner, now)
    assert.equal(submitted.snapshot.nilEligible, true)
    assert.throws(() => departmentReturnCommand(submitted, { action: 'accept', revision: 2, reason: 'Accept', reference: 'GO' }, w, owner, now), /Independent/)
    const accepted = departmentReturnCommand(submitted, { action: 'accept', revision: 2, reason: 'Accept', reference: 'GO' }, w, director, now)
    assert.equal(accepted.status, 'Accepted')
    assert.throws(() => departmentReturnCommand(null, { ...cmd, id: 'r2' }, { ...w, departmentReturns: [accepted] }, owner, now), /new version/)
    const next = departmentReturnCommand(null, { ...cmd, id: 'r2', amendmentReason: 'Correction' }, { ...w, departmentReturns: [accepted] }, owner, now)
    assert.equal(next.version, 2)

    const f = { id: 'f', departmentId: 'd', lifecycleVersion: 1, part: 'II(A)', issuedAt: '2026-12-01T00:00:00Z', amountInvolved: 100, dispositionHistory: [{ type: 'Disposed', at: '2027-02-01T00:00:00Z' }, { type: 'Reopened', at: '2027-03-01T00:00:00Z' }] }
    const snap = returnSnapshot({ ...rows, findings: [f] }, 'd', q4)
    assert.deepEqual([snap.parts[0].opening, snap.parts[0].additions, snap.parts[0].disposed, snap.parts[0].reopened, snap.parts[0].closing], [1, 0, 1, 1, 1])
    assert.equal(snap.nilEligible, false)

    const mPeriod = { ...returnPeriod(2026, 'Monthly', 12), dueDate: '2027-04-20' }
    const chair = { ...owner, appointments: [{ ...owner.appointments[0], actions: [...actions, 'committee.participate'] }] }
    const committee = { id: 'c', kind: 'ordinary', departmentId: 'd', startDate: '2026-01-01', members: [{ userId: chair.id, appointmentId: chair.activeAppointmentId, seat: 'chair' }] }
    const meeting = { id: 'm', committeeId: 'c', date: '2027-04-04', phase: 'Minutes confirmed', minutesVersions: [{ version: 1, confirmedAt: '2027-04-04T10:00:00Z', confirmationReference: 'MIN' }] }
    const ret = { id: 'r', periodId: mPeriod.id, departmentId: 'd', version: 1, revision: 2, status: 'Submitted', submittedAt: '2027-04-01T10:00:00Z', snapshot: { frozen: true } }
    const reviewRows = { ...rows, users: [director, chair], rolePermissions: [{ role: 'director', actions }, { role: 'cao', actions: [...actions, 'committee.participate'] }], returnPeriods: [mPeriod], committees: [committee], committeeMeetings: [meeting] }
    assert.equal(monthlyReviewOptions(ret, reviewRows, chair, now).length, 1)
    assert.equal(monthlyReviewOptions(ret, reviewRows, director, now).length, 0)
    const revCmd = { action: 'committeeReview', revision: 2, meetingId: 'm', minutesVersion: 1, reference: 'REVIEW', reason: 'Reviewed return' }
    const reviewed = departmentReturnCommand(ret, revCmd, reviewRows, chair, now)
    assert.equal(reviewed.status, 'Submitted')
    assert.deepEqual(reviewed.snapshot, ret.snapshot)
    assert.throws(() => departmentReturnCommand(reviewed, { ...revCmd, revision: 3 }, reviewRows, chair, now), /current named/)

    const admin = { id: 'admin', name: 'Administrator', role: 'admin', status: 'Active' }
    const otherAdmin = { ...admin, id: 'admin2' }
    const ap = periodCommand(null, { ...q4, revision: 0, dueDate: '2027-04-10', reference: 'GO', reason: 'Approved' }, rows, admin, now)
    const aw = { ...rows, returnPeriods: [ap] }
    const ad = departmentReturnCommand(null, { action: 'save', id: 'admin-return', periodId: ap.id, departmentId: 'd', revision: 0, nil: true, reason: 'Nil' }, aw, admin, now)
    const asub = departmentReturnCommand(ad, { action: 'submit', revision: 1, reason: 'Submit' }, aw, admin, now)
    assert.throws(() => departmentReturnCommand(asub, { action: 'accept', revision: 2, reason: 'Review', reference: 'GO' }, aw, admin, now), /Independent/)
    assert.equal(departmentReturnCommand(asub, { action: 'accept', revision: 2, reason: 'Review', reference: 'GO' }, aw, otherAdmin, now).reviewerId, otherAdmin.id)
  })

  test('consolidation counts accepted-only returns, enforces statewide authority, and freezes forwarded snapshot', () => {
    const cActions = ['returns.consolidate', 'returns.state.forward']
    const makeU = (id, scopeKind = 'state', scopeId = 'UP') => ({
      id, name: id, role: 'director', status: 'Active', appointmentMode: 'Reviewed', activeAppointmentId: id + 'a',
      appointments: [{ id: id + 'a', userId: id, roleKey: 'director', side: 'audit', scopeKind, scopeId, sourceOrderRef: 'GO', startDate: '2026-01-01', status: 'Active', actions: cActions }]
    })
    const owner = makeU('owner')
    const state = makeU('state')
    const local = makeU('local', 'department', 'd1')
    const period = { id: 'p' }
    const ret = (id, departmentId, version, status, closing) => ({ id, periodId: 'p', departmentId, version, status, snapshot: { auditMetrics: { planned: 1 }, parts: [{ part: 'II(A)', closing }] } })
    const rows = { users: [owner, state, local], rolePermissions: [{ role: 'director', actions: cActions }], departments: ['d1', 'd2', 'd3'].map((id) => ({ id, name: id })), returnPeriods: [period], departmentReturns: [ret('a', 'd1', 1, 'Accepted', 1), ret('b', 'd2', 1, 'Accepted', 2), ret('b2', 'd2', 2, 'Draft', 99)], returnConsolidations: [] }

    const s = consolidateReturns(rows, period)
    assert.equal(s.accepted, 2)
    assert.equal(s.missing, 1)
    assert.equal(s.parts[0].closing, 3)
    assert.equal(s.incomplete, true)
    const cmd = { id: 'c', periodId: 'p', action: 'save', revision: 0, reason: 'Review', reference: 'REF', analysis: 'Serious and delay analysis', gapReasons: 'd3 missing' }
    assert.throws(() => consolidationCommand(null, cmd, rows, local, now), /statewide/)
    const draft = consolidationCommand(null, cmd, rows, owner, now)
    const sub = consolidationCommand(draft, { action: 'submit', revision: 1, reason: 'Submit', reference: 'SUB' }, rows, owner, now)
    assert.throws(() => consolidationCommand(sub, { action: 'forward', revision: 2, reason: 'Forward', reference: 'FOR' }, rows, owner, now), /Independent/)
    const forwarded = consolidationCommand(sub, { action: 'forward', revision: 2, reason: 'Forward', reference: 'FOR' }, rows, state, now)
    assert.equal(forwarded.status, 'Forwarded')
    assert.equal(forwarded.snapshot.parts[0].closing, 3)
    const later = { ...rows, departmentReturns: [...rows.departmentReturns, ret('c', 'd3', 1, 'Accepted', 7)] }
    assert.equal(consolidateReturns(later, period).parts[0].closing, 10)
    assert.equal(forwarded.snapshot.parts[0].closing, 3)
  })

  test('official metrics isolate dated cohorts, unknown denominators, and canonical office geography', () => {
    const asOf = '2026-12-05'
    const f = { asOf, fy: '2026-27', departmentId: 'd', part: 'all' }
    const date = '2026-11-01T00:00:00Z'
    const audit = { id: 'a', departmentId: 'd', fiscalYear: '2026-27', auditeeId: 'e', completedAt: date, closedAt: date }
    const para = { id: 'p', auditId: 'a', lifecycleVersion: 1, part: 'II(A)', issuedAt: date, dueDate: '2026-11-15', dispositionHistory: [{ type: 'Disposed', at: date }, { type: 'Reopened', at: '2026-12-01T00:00:00Z' }] }
    const data = { audits: [audit, { ...audit, id: 'other', departmentId: 'other' }], findings: [para, { ...para, id: 'legacy', lifecycleVersion: 0 }], reports: [1, 2].map((v) => ({ id: 'r' + v, auditId: 'a', status: 'Final', officialInspection: true, issuedAt: date })), coverageSnapshots: [] }

    const m = officialMetrics(data, f)
    assert.equal(m.completed.length, 1)
    assert.equal(m.issued.length, 1)
    assert.equal(m.closed.length, 1)
    assert.equal(m.open.length, 1)
    assert.equal(m.disposed.length, 0)
    assert.equal(m.overdue.length, 1)
    assert.equal(m.legacy.length, 1)
    assert.equal(m.coverage.rate, null)
    assert.equal(officialMetrics(data, { ...f, departmentId: 'other' }).findings.length, 0)
    assert.equal(officialMetrics({ ...data, coverageSnapshots: [{ departmentId: 'd', fiscalYear: '2026-27', effectiveAt: date, entries: [{ id: 'e', eligibility: 'Eligible' }] }] }, f).coverage.rate, 100)

    const geoData = { ...data, departments: [{ id: 'd', units: [{ id: 'u', district: 'Lucknow' }] }], audits: [{ ...audit, unitId: 'u' }] }
    assert.equal(officialMetrics(geoData, { ...f, districtId: 'up-lucknow', divisionId: 'up-division-lucknow' }).completed.length, 1)
    assert.equal(officialMetrics(geoData, { ...f, districtId: 'up-kanpur-nagar' }).completed.length, 0)
  })
})

describe('Notices, Correspondence & Official Communications', () => {
  test('notice authority, scheduling, cancellation, scoped delivery, acknowledgement, and sorting', () => {
    const users = [{ id: 'd', role: 'director', name: 'Director', status: 'Active' }, { id: 'a', role: 'junior', status: 'Active' }, { id: 'b', role: 'junior', status: 'Inactive' }, { id: 'x', role: 'junior', status: 'Active' }]
    const now = 1700000000000
    const input = { title: 'Circular', body: 'Submit records', priority: 'Important', recipientIds: ['a', 'a', 'b', 'd'] }
    const n = prepareNotice({ users }, 'd', input, 'n', now)
    assert.deepEqual(n.recipientIds, ['a'])
    assert.throws(() => prepareNotice({ users }, 'a', input, 'n', now), /authorized/)
    assert.equal(noticeVisible(users[1], n), false)
    const p = deliverNotice(n, users, now)
    assert.equal(p.notice.status, 'Sent')
    assert.equal(p.notifications.length, 1)
    assert.equal(p.notifications[0].id, 'n:notice:a')
    assert.equal(noticeVisible(users[1], p.notice), true)
    assert.equal(noticeVisible(users[3], p.notice), false)
    assert.equal(deliverNotice(p.notice, users, now), null)

    assert.throws(() => prepareNotice({ users }, 'd', { ...input, scheduledAt: new Date(now).toISOString() }, 'n', now), /future/)
    const sched = prepareNotice({ users }, 'd', { ...input, scheduledAt: new Date(now + 1000).toISOString() }, 'n', now)
    assert.equal(deliverNotice(sched, users, now), null)
    assert.throws(() => cancelNotice(sched, users[1], now))
    assert.equal(deliverNotice(cancelNotice(sched, users[0], now), users, now + 1000), null)
    assert.equal(deliverNotice(sched, users, now + 1000).notice.status, 'Sent')
    assert.equal(deliverNotice(sched, users.map((u) => (u.id === 'd' ? { ...u, status: 'Inactive' } : u)), now + 1000).notice.status, 'Cancelled')

    const sNow = Date.parse('2026-12-05T06:00:00Z')
    const nActions = ['notice.compose', 'notice.issue', 'notice.schedule', 'notice.cancel', 'notice.statewide']
    const dir = { id: 'd', name: 'Director', role: 'director', status: 'Active', appointmentMode: 'Reviewed', activeAppointmentId: 'p', appointments: [{ id: 'p', userId: 'd', roleKey: 'director', side: 'audit', scopeKind: 'department', scopeId: 'a', status: 'Active', startDate: '2026-01-01', sourceOrderRef: 'Test order', actions: nActions }] }
    const a1 = { id: 'a1', name: 'A', role: 'junior', status: 'Active', departmentId: 'a', officeId: 'oa' }
    const b1 = { ...a1, id: 'b1', departmentId: 'b', officeId: 'ob' }
    const rows = { users: [dir, a1, b1], departments: [{ id: 'a', units: [{ id: 'oa' }] }, { id: 'b', units: [{ id: 'ob' }] }], rolePermissions: [{ role: 'director', actions: nActions }] }
    const scopedInput = { title: 'Test', body: 'Records', priority: 'Important', recipientIds: ['a1', 'a1'], scheduledAt: new Date(sNow + 60000).toISOString(), acknowledgmentRequired: true }

    assert.deepEqual(eligibleNoticeRecipients(dir, rows, sNow).map((u) => u.id), ['a1'])
    assert.throws(() => prepareNotice(rows, 'd', { ...scopedInput, recipientIds: ['b1'] }, 'n', sNow), /scope/)
    const sn = prepareNotice(rows, 'd', scopedInput, 'n', sNow)
    assert.throws(() => editNotice(sn, rows, dir, { ...scopedInput, revision: 0 }, sNow), /changed/)
    const edited = editNotice(sn, rows, dir, { ...scopedInput, revision: 1, title: 'Revised' }, sNow)
    assert.equal(edited.revision, 2)
    const sent = deliverNotice(edited, rows, sNow + 60001).notice
    assert.throws(() => acknowledgeNotice(sent, a1, sNow + 60001), /Open/)
    const opened = { ...sent, readBy: ['a1'] }
    assert.equal(acknowledgeNotice(opened, a1, sNow + 60001).acknowledgedBy.length, 1)
    assert.equal(noticeVisible(b1, sent, sNow + 60001), false)
    assert.equal(deliverNotice(sn, { ...rows, users: [dir, { ...a1, departmentId: 'b', officeId: 'ob' }, b1] }, sNow + 60001).notice.status, 'Cancelled')
    assert.equal(deliverNotice(sn, { ...rows, users: [{ ...dir, appointments: [{ ...dir.appointments[0], status: 'Revoked' }] }, a1, b1] }, sNow + 60001).notice.cancelReason, 'Sender no longer authorized')

    const noState = { ...dir, appointments: [{ ...dir.appointments[0], scopeKind: 'state', scopeId: 'UP', actions: nActions.filter((x) => x !== 'notice.statewide') }] }
    assert.equal(eligibleNoticeRecipients(noState, { ...rows, users: [noState, a1, b1] }, sNow).length, 0)

    const unsorted = [{ id: 'old', createdAt: '2026-12-01' }, { id: 'sent', createdAt: '2026-11-01', sentAt: '2026-12-04' }, { id: 'scheduled', createdAt: '2026-12-03', scheduledAt: '2027-01-01' }]
    assert.deepEqual(sortNoticesNewest(unsorted).map((x) => x.id), ['sent', 'scheduled', 'old'])
    assert.equal(unsorted[0].id, 'old')
  })

  test('automated reminder thresholds, idempotent dispatch, appointment correspondence, and cross-office referrals', () => {
    const due = Date.UTC(2026, 0, 1)
    const day = 86400000
    const o = { dueDate: new Date(due).toISOString(), status: 'Open' }
    assert.deepEqual(autoEligibility(o, due + 2 * day), [])
    assert.deepEqual(autoEligibility(o, due + 3 * day), ['Reminder'])
    assert.deepEqual(autoEligibility({ ...o, lastAutoReminderAt: new Date(due + 13 * day).toISOString() }, due + 14 * day), ['Escalation'])
    assert.deepEqual(autoEligibility({ ...o, status: 'Resolved' }, due + 14 * day), [])

    const prefUsers = [{ id: 'a', status: 'Active', notificationPreferences: { notifyMessages: false } }, { id: 'b', status: 'Inactive' }]
    assert.deepEqual(recipientsFor(['a', 'a', 'b'], prefUsers, 'x').map((u) => u.userId), ['a'])
    assert.equal(notificationAllowed(prefUsers[0], 'Message'), false)
    assert.equal(notificationAllowed(prefUsers[0], 'Assignment'), true)

    const dNow = Date.UTC(2026, 0, 10)
    const obs = { id: 'o', title: 'Due', departmentId: 'd', status: 'Open', dueDate: '2026-01-01', auditId: 'a' }
    const dRows = { users: [{ id: 'c', name: 'Coord', role: 'coordinator', departmentId: 'd', status: 'Active' }], audits: [{ id: 'a' }], commsLogs: [] }
    const opts = { kind: 'Reminder', contextType: 'Observation', contextId: 'o', mode: 'Automatic' }
    const first = prepareDispatch(obs, dRows, opts, dNow)
    assert.equal(first.next.remindersSent, 1)
    assert.equal(first.notices.length, 1)
    assert.equal(first.activity.userId, 'system')
    assert.equal(prepareDispatch(first.next, dRows, opts, dNow), null)

    const cNow = Date.parse('2026-12-05T10:00:00Z')
    const cActions = ['correspondence.issue', 'correspondence.receive']
    const makeCorrU = (id, unit) => ({ id, name: id, role: 'cao', status: 'Active', appointmentMode: 'Reviewed', activeAppointmentId: id + 'a', appointments: [{ id: id + 'a', userId: id, roleKey: 'cao', side: 'audit', scopeKind: 'office', scopeId: unit, sourceOrderRef: 'GO', startDate: '2026-01-01', status: 'Active', actions: cActions }] })
    const sender = makeCorrU('s', 'u1')
    const recipient = makeCorrU('r', 'u2')
    const other = makeCorrU('x', 'u3')
    const cRows = { users: [sender, recipient, other], rolePermissions: [{ role: 'cao', actions: cActions }], departments: [{ id: 'd', name: 'Dept', units: ['u1', 'u2', 'u3'].map((id) => ({ id, name: id })) }], audits: [], correspondence: [] }
    const { letter, notice } = correspondenceCommand(null, { action: 'dispatch', revision: 0, id: 'letter', recipientId: 'r', recipientAppointmentId: 'ra', reference: 'OUT-1', subject: 'Records', body: 'Please supply register', reason: 'Official request', attachments: [] }, cRows, sender, cNow)
    assert.equal(notice.userId, 'r')
    assert.equal(correspondenceVisible(letter, other, cRows, cNow), false)
    assert.equal(correspondenceVisible(letter, recipient, cRows, cNow), true)
    assert.equal(taskInbox({ ...cRows, correspondence: [letter] }, recipient, cNow).length, 1)
    assert.throws(() => correspondenceCommand(letter, { action: 'acknowledge', revision: 1, reference: 'IN-1', reason: 'Received' }, cRows, other, cNow), /receiving/)
    const acked = correspondenceCommand(letter, { action: 'acknowledge', revision: 1, reference: 'IN-1', reason: 'Received' }, cRows, recipient, cNow).letter
    assert.equal(acked.status, 'Acknowledged')
    assert.equal(taskInbox({ ...cRows, correspondence: [acked] }, recipient, cNow).length, 0)
    assert.equal(correspondenceVisible(letter, { ...recipient, activeAppointmentId: null }, cRows, cNow), false)

    const oActions = ['reminders.send', 'reminders.policy', 'observation.escalate', 'document.upload', 'reminders.referral.request', 'reminders.referral.approve']
    const actor = { id: 'a', name: 'Officer', role: 'cao', status: 'Active', appointmentMode: 'Reviewed', activeAppointmentId: 'aa', appointments: [{ id: 'aa', userId: 'a', roleKey: 'cao', side: 'audit', scopeKind: 'department', scopeId: 'd', sourceOrderRef: 'ORDER', startDate: '2026-01-01', status: 'Active', actions: oActions }] }
    const office = (id, officeId, status = 'Active') => ({ id, name: id, role: 'coordinator', departmentId: 'd', officeId, status })
    const para = { id: 'f', auditId: 'audit', departmentId: 'd', unitId: 'u', lifecycleVersion: 1, issuedAt: '2026-11-01T00:00:00Z', officialNumber: 'A-1', status: 'Open', dueDate: '2026-12-01', recipientIds: ['right', 'wrong', 'inactive'] }
    const oRows = { users: [actor, office('right', 'u'), office('wrong', 'other'), office('inactive', 'u', 'Inactive')], rolePermissions: [{ role: 'cao', actions: oActions }, { role: 'coordinator', actions: oActions }], departments: [{ id: 'd', units: [{ id: 'u' }, { id: 'other' }] }], audits: [{ id: 'audit', departmentId: 'd', unitId: 'u', leadAuditorId: 'a' }], commsLogs: [] }

    assert.deepEqual(officialRecipients(para, oRows, cNow).map((x) => x.userId).sort(), ['a', 'right'])
    assert.deepEqual(officialAutoEligibility(para, cNow), [])
    const updated = policyCommand(para, { revision: 0, policy: { orderRef: 'TEST', effectiveFrom: '2026-11-01', graceDays: 1, repeatDays: 2, escalateDays: 5, reason: 'Synthetic', enabled: true } }, oRows, actor, cNow)
    assert.deepEqual(officialAutoEligibility(updated, cNow), ['Reminder'])
    const sent = prepareOfficialDispatch(updated, oRows, { kind: 'Reminder', mode: 'Automatic' }, cNow, () => true)
    assert.equal(sent.notices.length, 1)
    assert.equal(sent.notices[0].userId, 'right')
    assert.equal(prepareOfficialDispatch(updated, { ...oRows, commsLogs: [sent.log] }, { kind: 'Reminder', mode: 'Automatic' }, cNow, () => true), null)
    assert.deepEqual(officialAutoEligibility({ ...updated, status: 'Disposed' }, cNow), [])
    assert.throws(() => prepareOfficialDispatch(updated, oRows, { kind: 'Reminder', actorId: 'a', operationId: 'manual', remark: 'test', recipientIds: ['wrong'] }, cNow, () => true), /eligible|assigned/)
    const pending = prepareOfficialDispatch(updated, { ...oRows, users: [actor] }, { kind: 'Reminder', mode: 'Automatic' }, cNow, () => true)
    assert.equal(pending.notices.length, 0)
    assert.match(pending.log.deliveryState, /Pending/)

    const receiver = { id: 'receiver', name: 'Receiver', role: 'coordinator', status: 'Active', appointmentMode: 'Reviewed', activeAppointmentId: 'rx', officeId: 'other-u', departmentId: 'other', appointments: [{ id: 'rx', userId: 'receiver', roleKey: 'coordinator', side: 'auditee', scopeKind: 'office', scopeId: 'other-u', departmentId: 'other', sourceOrderRef: 'GO', startDate: '2026-01-01', status: 'Active', actions: ['document.upload'] }] }
    const reviewer = { ...actor, id: 'reviewer', activeAppointmentId: 'rr', appointments: [{ ...actor.appointments[0], id: 'rr', userId: 'reviewer' }] }
    const refWorkspace = { ...oRows, users: [...oRows.users, receiver, reviewer], departments: [...oRows.departments, { id: 'other', name: 'Other', units: [{ id: 'other-u', name: 'Office' }] }] }
    const req = referralCommand(para, { action: 'request', id: 'ref', revision: 0, reason: 'Request records', reference: 'GO', requestText: 'Supply the requested register', targetUserId: 'receiver', targetUnitId: 'other-u', targetAppointmentId: 'rx' }, refWorkspace, actor, cNow).next
    const approve = { action: 'approve', id: 'ref', revision: 1, reason: 'Minimal text reviewed', reference: 'APP' }
    assert.throws(() => referralCommand(req, approve, refWorkspace, actor, cNow), /Independent/)
    assert.equal(referralProjection({ ...refWorkspace, findings: [req] }, receiver, cNow).incomingReferrals.length, 0)
    const approved = referralCommand(req, approve, refWorkspace, reviewer, cNow)
    assert.equal(approved.notice.userId, 'receiver')
    const incoming = referralProjection({ ...refWorkspace, findings: [approved.next] }, receiver, cNow).incomingReferrals
    assert.equal(incoming.length, 1)
    assert.equal(incoming[0].requestText, 'Supply the requested register')
    assert.equal(incoming[0].auditId, undefined)
    assert.equal(referralProjection({ ...refWorkspace, findings: [approved.next] }, { ...receiver, activeAppointmentId: null }, cNow).incomingReferrals.length, 0)
  })
})

import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { annualPlanCommand } from '../src/lib/annualPlanRules.js'
import { planFields, nextAuditSequence, departmentFields, requireAction, references } from '../src/lib/planningRules.js'
import { programmeOrder, amendmentParent } from '../src/lib/programmeOrders.js'
import { assignmentCommand } from '../src/lib/assignmentRules.js'
import { coverageStats, validFY, freezeCoverage } from '../src/lib/universeRules.js'
import { RISK_FACTORS, riskManualCommand, programmeReferences } from '../src/lib/riskManualRules.js'
import { changeStudy, changeUnit, applyOfficeImport } from '../src/lib/studyRules.js'
import { detectAnomalies } from '../src/lib/ai.js'
import { UP_DISTRICTS, UP_DIVISIONS, UP_DISTRICT_RECORDS, districtOptions, normalizeDistrict, divisionOf, districtRecord } from '../src/lib/upDirectory.js'
import { buildUPDemoDirectory, planUPDemoAdditions } from '../src/lib/upDemoDirectory.js'
import { officeIdentity, officeRows, parseOfficeImport } from '../src/lib/officeDirectory.js'
import { validateAccount, accountFields } from '../src/lib/accounts.js'
import { projectUser, buildWorkspaceBackup, parseWorkspaceBackup } from '../src/lib/backup.js'
import {
  formatFrequency, nextAuditDate, validateSimpleAuditee, validateAuditTemplate, buildPlannedPeriodicReturn
} from '../src/lib/auditTemplateRules.js'
import {
  createAuditNotice, computeReminderMilestones, dueAutoReminders, appendNoticeEvent, markAuditNoticeRead, noticeReadSummary
} from '../src/lib/auditNoticeRules.js'

describe('Annual Programme, Planning & Assignment Orders', () => {
  test('annual programme enforces independent return/approval, creates exact engagements, and rejects stale revisions', () => {
    const rows = {
      departments: [{ id: 'd', name: 'Dept', units: [{ id: 'o', name: 'Office' }] }],
      auditees: [
        { id: 'a', departmentId: 'd', unitId: 'o', fiscalYear: '2026-27', eligibility: 'Eligible' },
        { id: 'b', departmentId: 'd', unitId: 'o', fiscalYear: '2026-27', eligibility: 'Eligible' }
      ],
      audits: [], workspaceMeta: [], users: [], rolePermissions: []
    }
    const author = { id: 'cao', name: 'Author', role: 'cao', status: 'Active' }
    const director = { id: 'dir', name: 'Director', role: 'director', status: 'Active' }
    const item = { title: 'Fixture audit', type: 'Financial', auditPeriod: '2025-26', riskRationale: 'Risk', riskScore: 50, priority: 'Medium', startDate: '2026-12-10', duration: 10, budgetLakh: 0, teamIds: [] }

    let p = annualPlanCommand(null, { id: 'p', action: 'save', revision: 0, departmentId: 'd', fiscalYear: '2026-27', items: [{ ...item, id: 'i1', auditeeId: 'a' }, { ...item, id: 'i2', auditeeId: 'b' }] }, rows, author).plan
    p = annualPlanCommand(p, { action: 'submit', revision: p.revision }, rows, author).plan
    assert.throws(() => annualPlanCommand(p, { action: 'approve', revision: p.revision, remarks: 'ok' }, rows, author), /Independent/)
    p = annualPlanCommand(p, { action: 'return', revision: p.revision, remarks: 'Revise' }, rows, director).plan
    assert.equal(p.status, 'Returned')
    p = annualPlanCommand(p, { action: 'submit', revision: p.revision }, rows, author).plan
    const result = annualPlanCommand(p, { action: 'approve', revision: p.revision, remarks: 'Approved' }, rows, director)
    assert.equal(result.audits.length, 2)
    assert.notEqual(result.audits[0].code, result.audits[1].code)
    assert.equal(result.plan.status, 'Approved')
    assert.throws(() => annualPlanCommand(result.plan, { action: 'approve', revision: p.revision, remarks: 'again' }, rows, director), /changed/)
  })

  test('validated plan fields preserve zero/empty scope, audit sequence persists high-water mark, and department edits guard integrity', () => {
    const rows = { users: [{ id: 'a', role: 'admin', status: 'Active' }, { id: 's', role: 'senior', status: 'Active' }], rolePermissions: [], departments: [{ id: 'd', code: 'PWD', name: 'Works', status: 'Active' }] }
    const f = { title: 'Test', departmentId: 'd', startDate: '2026-12-01', duration: 2, budgetLakh: 0, riskScore: 0, leadAuditorId: 's', teamIds: [], scope: '' }
    const x = planFields(f, rows)
    assert.equal(x.riskScore, 0)
    assert.equal(x.scope, '')
    assert.equal(x.endDate, '2026-12-03T00:00:00.000Z')
    for (const patch of [{ startDate: '' }, { duration: -1 }, { budgetLakh: -1 }, { riskScore: 101 }, { teamIds: ['s'] }]) {
      assert.throws(() => planFields({ ...f, ...patch }, rows))
    }

    const seq = nextAuditSequence([{ code: 'FA-2026-003' }], [], 'FA', 2026)
    assert.equal(seq.code, 'FA-2026-004')
    assert.equal(nextAuditSequence([], [seq.marker], 'FA', 2026).code, 'FA-2026-005')

    assert.throws(() => requireAction(rows, 's', 'department.manage'))
    assert.ok(requireAction(rows, 'a', 'department.manage'))
    const old = { id: 'd', lastAuditDate: '2026-01-01', units: [{ id: 'unit' }] }
    const form = { name: 'Works', code: ' pwd ', annualBudget: 0, employeeCount: 0 }
    const updated = departmentFields(form, old, rows, 'd')
    assert.equal(updated.lastAuditDate, old.lastAuditDate)
    assert.deepEqual(updated.units, old.units)
    assert.equal(updated.code, 'PWD')
    assert.throws(() => departmentFields(form, null, rows, 'new'))
    assert.throws(() => departmentFields({ ...form, employeeCount: 1.2 }, old, rows, 'd'))
    assert.deepEqual(references({ findings: [{ auditId: 'a' }] }, 'auditId', 'a'), [['findings', 1]])
  })

  test('special orders require documentary authority without duplication and amendments preserve identity', () => {
    const i = { id: 'a', programmeKind: 'surprise', scope: 'Office visit', orderAuthority: 'Director', orderReference: 'GO-1', orderDate: '2026-01-01', orderDueDate: '2026-03-01' }
    assert.equal(programmeOrder(i, { id: 'p' }, { annualPlans: [] }).confidential, true)
    assert.throws(() => programmeOrder({ ...i, orderReference: '' }, { id: 'p' }, {}), /authority/)
    assert.throws(() => programmeOrder({ ...i, id: 'b' }, { id: 'q' }, { annualPlans: [{ id: 'p', items: [i] }] }), /already registered/)

    const p = { id: 'p', status: 'Approved', departmentId: 'd', fiscalYear: '2026-27', items: [{ id: 'a', auditeeId: 'e' }] }
    assert.equal(amendmentParent({ ...p, id: 'p2', parentVersionId: 'p', amendmentReason: 'Dates changed' }, null, { annualPlans: [p] }).id, 'p')
    assert.throws(() => amendmentParent({ ...p, id: 'p2', parentVersionId: 'p', amendmentReason: '' }, null, { annualPlans: [p] }), /reason/)
  })

  test('assignment order enforces audit-side eligibility, acknowledgements, and cancellation', () => {
    const author = { id: 'a', name: 'CAO', role: 'cao', status: 'Active' }
    const lead = { id: 'l', name: 'Lead', role: 'senior', status: 'Active' }
    const office = { id: 'o', role: 'coordinator', status: 'Active' }
    const audit = { id: 'x', departmentId: 'd', status: 'Planned', startDate: '2026-12-01', endDate: '2026-12-30', revision: 0 }
    const rows = { users: [author, lead, office], audits: [audit], departments: [{ id: 'd' }], rolePermissions: [] }
    const cmd = { action: 'issue', revision: 0, leadId: 'l', memberIds: [], reference: 'ORDER', duties: 'Check receipts', startDate: '2026-12-01', endDate: '2026-12-10', orderId: 'order' }

    assert.throws(() => assignmentCommand(audit, { ...cmd, memberIds: ['o'] }, rows, author), /audit-side/)
    assert.throws(() => assignmentCommand(audit, { ...cmd, memberIds: ['l'] }, rows, author), /unique/)
    const a = assignmentCommand(audit, cmd, rows, author)
    assert.equal(a.assignmentOrder.status, 'Active')
    const b = assignmentCommand(a, { action: 'acknowledge', revision: a.revision, declaration: 'No conflict' }, rows, lead)
    assert.ok(b.assignmentOrder.participants[0].acknowledgedAt)
    assert.equal(assignmentCommand(b, { action: 'cancel', revision: b.revision, reason: 'Order withdrawn' }, rows, author).assignmentOrder.status, 'Cancelled')
  })
})

describe('Universe, Risk Manuals, System Studies & Anomaly Detection', () => {
  test('coverage counts distinct eligible entities and frozen denominator survives register edits', () => {
    const entries = Array.from({ length: 100 }, (_, i) => ({ id: 'e' + i, departmentId: 'd', fiscalYear: '2026-27', eligibility: 'Eligible' }))
    const snapshot = freezeCoverage('s', 'd', '2026-27', { reference: 'Demo order', target: 12 }, { departments: [{ id: 'd' }], coverageSnapshots: [], auditees: entries }, { id: 'director' })
    const visits = Array.from({ length: 10 }, (_, i) => ({ auditeeId: 'e' + i, status: 'Completed', fiscalYear: '2026-27' }))
    visits.push({ ...visits[0] }, { auditeeId: 'unknown', status: 'Closed', fiscalYear: '2026-27' })
    entries.push({ id: 'late', eligibility: 'Eligible' })
    const stats = coverageStats(snapshot.entries, visits, '2026-27')
    assert.equal(stats.eligible, 100)
    assert.equal(stats.audited, 10)
    assert.equal(stats.percentage, 10)
    assert.equal(stats.duplicates, 1)
    assert.equal(validFY('2026-27'), true)
    assert.equal(validFY('2026-28'), false)
  })

  test('risk assessments and manual formula weights require independent approval and preserve immutable snapshots', () => {
    const a = { id: 'a', role: 'cao', name: 'Author', status: 'Active' }
    const d = { id: 'd', role: 'director', name: 'Reviewer', status: 'Active' }
    const rows = { departments: [{ id: 'dept' }], auditees: [{ id: 'e', name: 'Office', departmentId: 'dept', unitId: 'u' }], riskAssessments: [], auditManuals: [], rolePermissions: [], audits: [] }

    let r = riskManualCommand('risk', null, { action: 'save', id: 'risk', revision: 0, auditeeId: 'e', factors: RISK_FACTORS.map((name) => ({ name, score: 60, source: 'File' })) }, rows, a)
    r = riskManualCommand('risk', r, { action: 'submit', revision: r.revision }, rows, a)
    assert.throws(() => riskManualCommand('risk', r, { action: 'approve', revision: r.revision, remarks: 'yes' }, rows, a), /Independent/)
    r = riskManualCommand('risk', r, { action: 'approve', revision: r.revision, remarks: 'yes' }, rows, d)
    rows.riskAssessments = [r]
    const fields = { auditeeId: 'e', departmentId: 'dept', riskScore: 60, startDate: '2026-12-01', type: 'Financial' }
    assert.equal(programmeReferences({ riskAssessmentId: 'risk' }, rows, fields).riskSnapshot.score, 60)
    assert.throws(() => programmeReferences({ riskAssessmentId: 'risk' }, rows, { ...fields, riskScore: 90 }), /departure/)
    assert.throws(() => programmeReferences({ manualId: 'missing' }, rows, fields), /approved manual/)

    const at = '2026-12-05T10:00:00Z'
    const workspace = { ...rows, riskAssessments: [], auditManuals: [] }
    const weights = Object.fromEntries(RISK_FACTORS.map((k, i) => [k, i === 0 ? 100 : 0]))
    const cmd = { action: 'save', id: 'm', revision: 0, departmentId: 'dept', title: 'Test formula', reference: 'SYN-GO', type: 'Any', effectiveFrom: '2026-01-01', checkpointText: 'Test', riskWeights: weights }
    assert.throws(() => riskManualCommand('manual', null, { ...cmd, riskWeights: { ...weights, [RISK_FACTORS[0]]: 99 } }, workspace, a, at), /100 percent/)
    let m = riskManualCommand('manual', null, cmd, workspace, a, at)
    m = riskManualCommand('manual', m, { action: 'submit', revision: m.revision }, workspace, a, at)
    m = riskManualCommand('manual', m, { action: 'approve', revision: m.revision, remarks: 'Reviewed' }, workspace, d, at)
    workspace.auditManuals = [m]
    const r2 = riskManualCommand('risk', null, { action: 'save', id: 'r', revision: 0, auditeeId: 'e', formulaManualId: m.id, factors: RISK_FACTORS.map((name, i) => ({ name, score: i === 0 ? 80 : 0, source: 'File' })) }, workspace, a, at)
    assert.equal(r2.computed, 80)
    assert.equal(r2.formulaSnapshot.reference, 'SYN-GO')
    assert.equal(r2.formulaSnapshot.version, 1)
    assert.throws(() => riskManualCommand('risk', null, { action: 'save', id: 'r2', revision: 0, auditeeId: 'e', formulaManualId: 'missing' }, workspace, a, at), /reviewed effective/)
  })

  test('system studies enforce draft/return/approval workflow and units reject duplicates or unauthorized writes', () => {
    const users = [
      { id: 'a', name: 'Admin', role: 'admin', status: 'Active' },
      { id: 's', name: 'Senior', role: 'senior', status: 'Active' },
      { id: 'c', name: 'Coordinator', role: 'coordinator', departmentId: 'elsewhere', status: 'Active' }
    ]
    const rows = { users, rolePermissions: [] }
    const dept = { id: 'd', status: 'Active', units: [] }
    const form = { process: 'Payments', current: 'Manual', target: 'Digital', gap: 'Delay', risk: 'Duplicate', control: 'Voucher check', assessment: 'Effective', recommendation: 'Review' }

    let d = changeStudy(dept, rows, 's', { id: 'x', action: 'save', revision: 0, form })
    assert.throws(() => changeStudy(d, rows, 's', { id: 'x', action: 'save', revision: 0, form }), /changed/)
    d = changeStudy(d, rows, 's', { id: 'x', action: 'submit', revision: 1 })
    assert.throws(() => changeStudy(d, rows, 's', { id: 'x', action: 'approve', revision: 2, note: 'ok' }))
    d = changeStudy(d, rows, 'a', { id: 'x', action: 'return', revision: 2, note: 'Fix' })
    d = changeStudy(d, rows, 's', { id: 'x', action: 'save', revision: 3, form })
    d = changeStudy(d, rows, 's', { id: 'x', action: 'submit', revision: 4 })
    d = changeStudy(d, rows, 'a', { id: 'x', action: 'approve', revision: 5, note: 'Accepted' })
    assert.equal(d.systemStudies[0].status, 'Approved')
    assert.equal(d.systemStudies[0].history.length, 6)
    assert.throws(() => changeStudy(d, rows, 'a', { id: 'x', action: 'save', revision: 6, form }), /draft/)

    const unitForm = { name: 'Treasury', district: 'Lucknow', staffCount: 2, status: 'Active' }
    const d2 = changeUnit(dept, rows, 'a', { id: 'u', revision: 0, form: unitForm })
    assert.equal(d2.units[0].staffCount, 2)
    assert.throws(() => changeUnit(d2, rows, 'a', { id: 'v', revision: 0, form: unitForm }), /already exists/)
    assert.throws(() => changeUnit(d2, rows, 'c', { id: 'v', revision: 0, form: unitForm }), /permission/)
    assert.equal(changeUnit(d2, rows, 'a', { id: 'u', revision: 1, form: { ...unitForm, status: 'Inactive' } }).units[0].id, 'u')
  })

  test('anomaly detection flags 7-day duplicate pairs and per-department vendor concentration', () => {
    const duplicateReason = 'Duplicate payment: same vendor and amount within 7 days'
    const dupTxn = (id, day) => ({ id, departmentId: 'd1', vendor: 'Fixture vendor', amount: 12345, date: `2026-01-${String(day).padStart(2, '0')}` })
    const dups = (rows) => detectAnomalies(rows).filter((f) => f.reasons.includes(duplicateReason)).map((f) => [f.txn.id, f.score]).sort()

    assert.deepEqual(dups([dupTxn('a', 1), dupTxn('b', 8)]), [['a', 35], ['b', 35]])
    assert.deepEqual(dups([dupTxn('a', 1), dupTxn('b', 9)]), [])
    const triple = [dupTxn('a', 1), dupTxn('b', 20), dupTxn('c', 21)]
    assert.deepEqual(dups(triple), [['b', 35], ['c', 35]])
    assert.deepEqual(dups([triple[2], triple[0], triple[1]]), [['b', 35], ['c', 35]])
    const cluster = [dupTxn('a', 1), dupTxn('b', 3), dupTxn('c', 7)]
    assert.deepEqual(dups(cluster), [['a', 70], ['b', 70], ['c', 70]])
    assert.deepEqual(dups(cluster.slice().reverse()), [['a', 70], ['b', 70], ['c', 70]])

    const payment = (id, departmentId, vendor, amount) => ({ id, departmentId, vendor, amount, date: '2026-01-05' })
    const conc = (rows, deptId) => detectAnomalies(rows, deptId).filter((f) => f.reasons.some((r) => r.startsWith('Vendor concentration:'))).map((f) => f.txn.id).sort()
    const deptRows = [payment('a', 'A', 'Shared', 20000001), payment('b', 'B', 'Shared', 123)]
    assert.deepEqual(conc(deptRows), ['a'])
    assert.deepEqual(conc(deptRows, 'A'), ['a'])
    assert.deepEqual(conc(deptRows, 'B'), [])

    const threshRows = [payment('a1', 'A', 'Exactly', 8000000), payment('a2', 'A', 'Above', 9000000), payment('a3', 'A', 'Other', 3000000), payment('b1', 'B', 'Above', 19999999)]
    assert.deepEqual(conc(threshRows), ['a2'])
    assert.deepEqual(conc(threshRows), [...conc(threshRows, 'A'), ...conc(threshRows, 'B')].sort())
  })
})

describe('UP Directory & Office Registry', () => {
  const admin = { id: 'a', role: 'admin', status: 'Active', name: 'Admin', email: 'a@example.test' }
  const dept = { id: 'd', name: 'Department', code: 'DEP', status: 'Active', units: [] }
  const rows = { users: [admin], rolePermissions: [], departments: [dept], audits: [] }
  const form = { name: 'Treasury', district: 'Lucknow', officeType: 'Treasury', staffCount: 1, status: 'Active' }
  const addUnit = (d, id, f = form, r = rows) => changeUnit(d, r, 'a', { id, revision: 0, form: f })

  test('75 districts, 18 divisions, aliases, and additive UP reference directory', () => {
    assert.equal(UP_DISTRICTS.length, 75)
    assert.equal(new Set(UP_DISTRICTS).size, 75)
    assert.equal(Object.keys(UP_DIVISIONS).length, 18)
    assert.equal(UP_DISTRICT_RECORDS.length, 75)
    assert.equal(new Set(UP_DISTRICT_RECORDS.map((d) => d.id)).size, 75)
    assert.equal(divisionOf(' hardoi '), 'Lucknow')
    assert.equal(normalizeDistrict(' kanpur  nagar '), 'Kanpur Nagar')
    assert.equal(districtOptions(['lucknow', 'Other Place', 'other place']).length, 76)
    assert.deepEqual(districtRecord('Allahabad'), districtRecord('Prayagraj'))
    assert.equal(districtRecord('Kanpur').verified, false)
    assert.notEqual(districtRecord('Kanpur').id, districtRecord('Kanpur Nagar').id)
    assert.equal(districtRecord('Custom Place').id, districtRecord(' custom place ').id)
    assert.equal(districtRecord('Custom Place').divisionId, null)

    const dir = buildUPDemoDirectory()
    assert.equal(dir.departments.length, 33)
    assert.equal(dir.users.length, 289)
    assert.ok(dir.users.every((u) => !/(demo|synthetic)/i.test(u.name + ' ' + u.designation)))
    assert.equal(dir.departments.find((d) => d.id === 'd_demo_treasury').units.length, 75)
    for (const u of dir.users) {
      assert.ok(dir.departments.find((dep) => dep.id === u.departmentId)?.units.some((unit) => unit.id === u.officeId))
    }
    assert.equal(new Set(dir.users.map((u) => u.id)).size, dir.users.length)
    assert.equal(new Set(dir.users.map((u) => u.email)).size, dir.users.length)
    for (const district of UP_DISTRICTS) assert.equal(dir.users.filter((u) => u.district === district).length >= 3, true)
    assert.deepEqual(planUPDemoAdditions(dir, dir), { departments: [], users: [] })
    const existing = { users: [{ ...dir.users[0], name: 'Edited' }], departments: [dir.departments[0]] }
    const plan = planUPDemoAdditions(existing, dir)
    assert.equal(plan.departments.length, 32)
    assert.equal(plan.users.length, 288)
    assert.ok(!plan.users.some((u) => u.id === existing.users[0].id))
  })

  test('office identities, hierarchy cycles, batch import, account links, and backup integrity', async () => {
    const old = { id: 'old', name: 'Legacy' }
    const projected = officeIdentity(dept, old)
    assert.equal(projected.id, 'old')
    assert.equal(projected.locationKind, 'Unspecified')
    assert.equal(old.districtId, undefined)

    let d = addUnit(dept, 'u')
    d = addUnit(d, 'v', { ...form, district: 'Hardoi', parentId: 'u', officeCode: 'H01' })
    assert.equal(d.units[0].districtId, 'up-lucknow')
    assert.equal(d.units[1].districtId, 'up-hardoi')
    assert.throws(() => addUnit(d, 'w', { ...form }), /already exists/)
    assert.throws(() => addUnit(d, 'w', { ...form, district: 'Unnao', officeCode: 'h01' }), /office code/)
    assert.throws(() => changeUnit(d, rows, 'a', { id: 'u', revision: 1, form: { ...form, parentId: 'v' } }), /cycle/)
    assert.throws(() => changeUnit(d, { ...rows, audits: [{ departmentId: 'd', unitId: 'u' }] }, 'a', { id: 'u', revision: 1, form: { ...form, district: 'Unnao' } }), /Linked/)
    assert.throws(() => addUnit(dept, 'hq', { ...form, district: '' }), /headquarters/)
    assert.equal(addUnit(dept, 'hq', { ...form, district: '', locationKind: 'HQ' }).units[0].locationKind, 'HQ')
    assert.equal(officeRows([d]).length, 2)

    const input = parseOfficeImport(JSON.stringify([{ name: 'One', district: 'Hardoi', officeCode: '1' }, { name: 'Two', district: 'Other place', officeCode: '2' }]))
    const imported = applyOfficeImport(dept, rows, 'a', input, ['u', 'v'])
    assert.equal(imported.units[1].locationKind, 'Unverified')
    assert.equal(dept.units.length, 0)
    assert.throws(() => applyOfficeImport(imported, rows, 'a', input, ['u', 'v']), /already applied/)
    assert.throws(() => applyOfficeImport(dept, rows, 'a', [input[0], input[0]], ['x', 'y']), /already exists/)
    for (const item of [{ name: 1, district: 'Hardoi' }, { name: 'A', district: {} }, { name: 'A', staffCount: '2' }, { name: 'A', staffCount: -1 }]) {
      assert.throws(() => parseOfficeImport(JSON.stringify([item])), /text name/)
    }

    const dLinked = addUnit(dept, 'u')
    const r = { ...rows, departments: [dLinked] }
    const u = validateAccount(accountFields({ name: 'Test', email: 'u@example.test', role: 'coordinator', departmentId: 'd', officeName: 'Manual', district: 'Lucknow', officeId: 'u', status: 'Active' }, null, { id: 'u1', defaultPassword: 'demo' }), r)
    assert.equal(u.officeName, 'Treasury')
    assert.equal(u.officeId, 'u')
    assert.equal(u.districtId, 'up-lucknow')
    assert.equal(projectUser(u).officeId, 'u')
    assert.ok(!Object.hasOwn(projectUser(u), 'password'))
    assert.throws(() => validateAccount({ ...u, district: 'Hardoi' }, r), /does not match/)
    assert.throws(() => validateAccount({ ...u, officeId: 'missing' }, r), /active office/)
    assert.equal(validateAccount({ ...u, officeId: null, officeName: 'Treasury' }, r).officeId, null)

    const backup = await buildWorkspaceBackup({ users: [admin, u], departments: [dLinked], files: [] }, 'AMS')
    const restored = parseWorkspaceBackup(JSON.stringify(backup), ['users', 'departments', 'files'])
    assert.equal(restored.rows.users[1].officeId, 'u')
    assert.equal(restored.rows.users[1].districtId, 'up-lucknow')
    assert.equal(restored.rows.departments[0].units[0].id, 'u')
    assert.ok(!Object.hasOwn(restored.rows.users[1], 'password'))
    backup.stores.users[1].officeId = 'missing'
    assert.throws(() => parseWorkspaceBackup(backup, ['users', 'departments', 'files']), /Missing referenced office/)
  })
})

describe('Simplified Auditees, Audit Templates, Frequencies & Audit Intimation Notices', () => {
  test('simplified auditee and audit template validation exclude dates/budget and format custom frequencies', () => {
    const depts = [{ id: 'd1', name: 'Health & Family Welfare', status: 'Active', units: [{ id: 'u1', name: 'CMO Lucknow', district: 'Lucknow' }] }]
    const rows = { departments: depts, auditees: [] }
    const actor = { id: 'u_cao', name: 'CAO' }

    const auditee = validateSimpleAuditee(
      null,
      { name: 'CMO Office Lucknow', departmentId: 'd1', unitId: 'u1', kind: 'Office', district: 'Lucknow', contactPerson: 'Dr. Verma', riskCategory: 'High', defaultFrequency: 'Quarterly' },
      rows,
      'aud_1',
      actor
    )
    assert.equal(auditee.name, 'CMO Office Lucknow')
    assert.equal(auditee.departmentName, 'Health & Family Welfare')
    assert.equal(auditee.officeName, 'CMO Lucknow')
    assert.equal(auditee.defaultFrequency, 'Quarterly')
    assert.throws(() => validateSimpleAuditee(null, { name: '', departmentId: 'd1' }, rows, 'aud_bad', actor), /auditee name/i)

    const tpl = validateAuditTemplate(
      null,
      {
        name: 'Bi-Annual Procurement Template',
        defaultTitle: 'Procurement Review',
        auditeeId: auditee.id,
        departmentId: 'd1',
        type: 'Compliance',
        auditMode: 'Post-audit',
        priority: 'High',
        frequency: 'Custom',
        customInterval: { every: 2, unit: 'years' },
        periodicReturn: { enabled: true, frequency: 'Quarterly', title: 'Q1 Return' },
        startDate: '2026-09-01', // stripped from template
        allocatedBudget: 500000
      },
      { ...rows, auditees: [auditee] },
      'atpl_1',
      actor
    )
    assert.equal(tpl.frequency, 'Custom')
    assert.deepEqual(tpl.customInterval, { every: 2, unit: 'years' })
    assert.equal(tpl.startDate, undefined)
    assert.equal(tpl.allocatedBudget, undefined)
    assert.equal(tpl.periodicReturn.enabled, true)
    assert.equal(formatFrequency('One-time'), 'One-time')
    assert.equal(formatFrequency('Monthly'), 'Monthly')
    assert.equal(formatFrequency('Quarterly'), 'Quarterly')
    assert.equal(formatFrequency('Yearly'), 'Yearly')
    assert.equal(formatFrequency('Custom', { every: 2, unit: 'years' }), 'Every 2 years')
    assert.equal(formatFrequency('Custom', { every: 6, unit: 'months' }), 'Every 6 months')
    assert.equal(nextAuditDate('2026-04-01', 'Quarterly'), '2026-07-01')
    assert.equal(nextAuditDate('2026-04-01', 'Custom', { every: 2, unit: 'years' }), '2028-04-01')

    const { period, departmentReturn } = buildPlannedPeriodicReturn({
      returnId: 'dret_99',
      periodId: 'rp_99',
      audit: { id: 'a99', code: 'FA-2026-099', title: 'Procurement Review', departmentId: 'd1', startDate: '2026-06-01', endDate: '2026-06-20' },
      dept: depts[0],
      config: { frequency: 'Quarterly', dueDate: '2026-07-15', title: 'Q1 Return' },
      existingPeriods: [],
      actor,
      now: '2026-05-01T00:00:00Z'
    })
    assert.equal(period.id, 'rp_99')
    assert.equal(departmentReturn.periodId, 'rp_99')
    assert.equal(departmentReturn.auditId, 'a99')
    assert.equal(departmentReturn.departmentId, 'd1')
    assert.equal(departmentReturn.frequency, 'Quarterly')
  })

  test('audit intimation notice dispatches on plan, fires 4 idempotent auto-reminders, supports manual resend/remind and read receipts', () => {
    const users = [
      { id: 'cao1', name: 'Rajesh Singh', role: 'cao', status: 'Active' },
      { id: 'coord1', name: 'Sunita Devi', role: 'coordinator', departmentId: 'd1', designation: 'Nodal Officer', status: 'Active' },
      { id: 'coord2', name: 'Ramesh Verma', role: 'coordinator', departmentId: 'd1', designation: 'Accounts Officer', status: 'Active' },
      { id: 'other', name: 'Other Dept', role: 'coordinator', departmentId: 'd2', status: 'Active' }
    ]
    const createdAt = Date.parse('2026-06-01T09:00:00Z')
    const baseAudit = {
      id: 'a_notice',
      code: 'FA-2026-101',
      title: 'HFW District Audit',
      type: 'Financial',
      status: 'Planned',
      departmentId: 'd1',
      departmentName: 'Health & Family Welfare',
      createdAt: new Date(createdAt).toISOString(),
      startDate: '2026-06-20'
    }

    const initial = createAuditNotice(baseAudit, users[0], users, createdAt)
    assert.equal(initial.notice.history.length, 1)
    assert.equal(initial.notice.history[0].kind, 'Initial Notice')
    assert.equal(initial.notifications.length, 2)
    assert.deepEqual(initial.notifications.map((n) => n.userId).sort(), ['coord1', 'coord2'])

    let audit = { ...baseAudit, intimationNotice: initial.notice }
    const milestones = computeReminderMilestones(audit)
    assert.equal(milestones.length, 4)
    assert.deepEqual(milestones.map((m) => m.key), ['after_creation_1d', 'before_start_7d', 'before_start_1d', 'day_of_audit'])
    assert.equal(dueAutoReminders(audit, createdAt + 3600_000).length, 0)

    // +1 day after creation fires after_creation_1d
    const due1 = dueAutoReminders(audit, Date.parse('2026-06-02T10:00:00Z'))
    assert.deepEqual(due1.map((m) => m.key), ['after_creation_1d'])
    audit = {
      ...audit,
      intimationNotice: appendNoticeEvent(audit, { kind: 'Auto Reminder', trigger: 'Automatic', milestone: 'after_creation_1d', note: 'Auto +1d' }, users, Date.parse('2026-06-02T10:00:00Z')).notice
    }
    // Idempotent — does not fire again
    assert.equal(dueAutoReminders(audit, Date.parse('2026-06-03T10:00:00Z')).length, 0)
    assert.equal(appendNoticeEvent(audit, { kind: 'Auto Reminder', trigger: 'Automatic', milestone: 'after_creation_1d' }, users, Date.parse('2026-06-03T10:00:00Z')), null)

    // 7 days before start (2026-06-13) fires before_start_7d
    const due7 = dueAutoReminders(audit, Date.parse('2026-06-13T08:00:00Z'))
    assert.deepEqual(due7.map((m) => m.key), ['before_start_7d'])
    audit = {
      ...audit,
      intimationNotice: appendNoticeEvent(audit, { kind: 'Auto Reminder', trigger: 'Automatic', milestone: 'before_start_7d' }, users, Date.parse('2026-06-13T08:00:00Z')).notice
    }

    // 1 day before start (2026-06-19) fires before_start_1d
    const dueBefore1 = dueAutoReminders(audit, Date.parse('2026-06-19T08:00:00Z'))
    assert.deepEqual(dueBefore1.map((m) => m.key), ['before_start_1d'])
    audit = {
      ...audit,
      intimationNotice: appendNoticeEvent(audit, { kind: 'Auto Reminder', trigger: 'Automatic', milestone: 'before_start_1d' }, users, Date.parse('2026-06-19T08:00:00Z')).notice
    }

    // Day of audit (2026-06-20) fires day_of_audit
    const dueDay = dueAutoReminders(audit, Date.parse('2026-06-20T08:00:00Z'))
    assert.deepEqual(dueDay.map((m) => m.key), ['day_of_audit'])
    audit = {
      ...audit,
      intimationNotice: appendNoticeEvent(audit, { kind: 'Auto Reminder', trigger: 'Automatic', milestone: 'day_of_audit' }, users, Date.parse('2026-06-20T08:00:00Z')).notice
    }
    assert.equal(dueAutoReminders(audit, Date.parse('2026-06-21T08:00:00Z')).length, 0)

    // Manual resend & reminder
    const resent = appendNoticeEvent(audit, { kind: 'Resend', trigger: 'Manual', actor: users[0], note: 'Resent on request' }, users, Date.parse('2026-06-15T10:00:00Z'))
    audit = { ...audit, intimationNotice: resent.notice }
    assert.equal(audit.intimationNotice.history.at(-1).kind, 'Resend')
    assert.equal(audit.intimationNotice.history.at(-1).sentByName, 'Rajesh Singh')

    // Department read receipts
    let summary = noticeReadSummary(audit, users)
    assert.equal(summary.total, 2)
    assert.equal(summary.readCount, 0)
    assert.equal(summary.allRead, false)

    const read1 = markAuditNoticeRead(audit, users[1], Date.parse('2026-06-02T12:00:00Z'))
    assert.equal(read1.changed, true)
    audit = { ...audit, intimationNotice: read1.notice }
    assert.equal(markAuditNoticeRead(audit, users[1], Date.parse('2026-06-02T13:00:00Z')).changed, false)
    summary = noticeReadSummary(audit, users)
    assert.equal(summary.readCount, 1)
    assert.equal(summary.allRead, false)

    const read2 = markAuditNoticeRead(audit, users[2], Date.parse('2026-06-02T14:00:00Z'))
    audit = { ...audit, intimationNotice: read2.notice }
    summary = noticeReadSummary(audit, users)
    assert.equal(summary.readCount, 2)
    assert.equal(summary.allRead, true)
  })
})


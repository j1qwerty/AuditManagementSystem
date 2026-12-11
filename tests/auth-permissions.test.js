import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { accountFields, validateAccount, assertActiveAdmin, referencesToUser } from '../src/lib/accounts.js'
import { appointmentFields, changeAppointments, resolveActor, appointmentActive, selectedAppointment, indiaDay } from '../src/lib/appointmentRules.js'
import { transferPosting } from '../src/lib/postingRules.js'
import { liveCommandActor, commandNotifications, assertSameRevision, assertAuditParent } from '../src/lib/commandRules.js'
import { ROLES, ACTIONS, canAction, canDefault, canModule, canRoute, effectiveActions, validatePermissionEdit } from '../src/lib/permissions.js'
import { requireAction } from '../src/lib/planningRules.js'
import { projectUser } from '../src/lib/backup.js'
import { canAccess, visibleWorkspace, guardScopeWrite, scopeSubject, messageParticipant, threadParticipants, inDepartmentScope, mergeReader } from '../src/lib/scopeRules.js'
import { auditSections, projectAudience, fileVisible, publicUser } from '../src/lib/audienceRules.js'

describe('Accounts & Guards', () => {
  test('normalized unique identity, required coordinator department, and last active admin protection', () => {
    const admin = { id: 'a', name: 'Admin', email: 'admin@x.test', role: 'admin', status: 'Active' }
    const rows = { users: [admin], departments: [{ id: 'd' }] }
    assert.throws(() => validateAccount({ id: 'b', name: 'New', email: ' ADMIN@X.TEST ', role: 'junior' }, rows))
    assert.throws(() => validateAccount({ id: 'b', name: 'New', email: 'not-email', role: 'junior' }, rows))
    assert.throws(() => validateAccount({ id: 'b', name: 'New', email: 'new@x.test', role: 'coordinator' }, rows))
    assert.equal(validateAccount({ id: 'b', name: ' New ', email: ' NEW@X.TEST ', role: 'coordinator', departmentId: 'd' }, rows).email, 'new@x.test')
    assert.throws(() => assertActiveAdmin([admin], 'a', { ...admin, status: 'Inactive' }))
    assert.doesNotThrow(() => assertActiveAdmin([admin, { ...admin, id: 'b' }], 'a', null))
    assert.deepEqual(
      referencesToUser({ users: [admin], audits: [{ leadAuditorId: 'a' }], documents: [{ sharedWith: [{ userId: 'a' }] }] }, 'a'),
      [['audits', 1], ['documents', 1]]
    )
  })

  test('ordinary edit preserves stored password and unrelated fields; explicit replacement and new defaults remain separate', () => {
    const form = { name: 'Fixture', email: 'test@example.test', role: 'junior', designation: 'Updated', departmentId: 'd', phone: '', status: 'Active', password: '' }
    const defaults = { id: 'u', defaultPassword: 'demo', avatarColor: '#123456', now: '2026-12-01' }
    const existing = { id: 'u', password: 'changed-password', avatarColor: '#654321', joined: 'old', lastLogin: 'recent', other: true }
    const next = accountFields(form, existing, defaults)
    assert.equal(next.password, 'changed-password')
    assert.equal(next.designation, 'Updated')
    assert.equal(next.avatarColor, '#654321')
    assert.equal(next.lastLogin, 'recent')
    assert.equal(next.other, true)
    assert.equal(accountFields({ ...form, password: 'replacement' }, { id: 'u', password: 'old' }, defaults).password, 'replacement')
    assert.equal(accountFields(form, null, defaults).password, 'demo')
  })
})

describe('Appointments & Postings', () => {
  const now = Date.parse('2026-12-03T12:00:00Z')
  const user = { id: 'u', role: 'senior', status: 'Active', designation: 'Director', name: 'Test', email: 'u@example.test' }
  const workspace = { departments: [{ id: 'd', status: 'Active' }], audits: [] }
  const form = { id: 'a', roleKey: 'senior', startDate: '2026-12-01', endDate: '2099-12-31', sourceOrderRef: 'TEST', scopeKind: 'department', scopeId: 'd', actions: ['audit.execute'] }
  const add = (u, f = form) => changeAppointments(u, { action: 'add', revision: u.appointmentRevision || 0, form: f }, ['audit.execute'], workspace, now)

  test('reviewed appointment grant is explicit, dated, and independent of designation', () => {
    const u = add(user)
    assert.equal(resolveActor(u, now).role, 'senior')
    assert.equal(canAction({ ...u, designation: 'Secretary' }, 'audit.execute'), true)
    assert.equal(canAction(u, 'report.create'), false)
    assert.equal(appointmentActive({ ...u.appointments[0], endDate: '2026-12-02' }, now), false)
    const expired = { ...u, appointments: [{ ...u.appointments[0], endDate: '2026-12-02' }] }
    assert.equal(resolveActor(expired, now).role, 'unassigned')
    assert.equal(canRoute(expired, '/audits'), false)
    assert.equal(canRoute(expired, '/profile'), true)
    assert.throws(() => requireAction({ users: [expired], rolePermissions: [] }, 'u', 'audit.execute'), /permission/)
    assert.equal(canAction({ ...u, status: 'Inactive' }, 'audit.execute'), false)
    assert.equal(canAction({ ...user, role: 'unknown' }, 'audit.execute'), false)
  })

  test('multi-role selection and revocation preserve history without silent fallback', () => {
    let u = add(user)
    u = add(u, { ...form, id: 'b', roleKey: 'junior' })
    u = changeAppointments(u, { action: 'select', id: 'b', revision: 2 }, [], workspace, now)
    assert.equal(resolveActor(u, now).role, 'junior')
    u = changeAppointments(u, { action: 'revoke', id: 'b', revision: 3, reason: 'Transfer' }, [], workspace, now)
    assert.equal(resolveActor(u, now).role, 'unassigned')
    assert.equal(u.appointments.length, 2)
    assert.equal(projectUser(u).appointments[1].revocationReason, 'Transfer')
    assert.throws(() => changeAppointments(u, { action: 'select', id: 'a', revision: 2 }, [], workspace, now), /changed/)
    assert.throws(() => appointmentFields({ ...user, role: 'admin' }, form, ['audit.execute'], workspace, now), /administrator/)
    assert.throws(() => appointmentFields(user, { ...form, actions: ['user.manage'] }, ['user.manage'], workspace, now), /explicit/)
    assert.equal(canAction({ ...user, role: 'admin' }, 'user.manage'), true)
  })

  test('posting transfer closes old grants and hands over unfinished tasks without altering completed attribution', () => {
    const tNow = Date.parse('2026-01-20T10:00:00Z')
    const old = { id: 'u', name: 'Officer', email: 'u@example.com', role: 'senior', status: 'Active', departmentId: 'd', district: 'Lucknow', appointmentRevision: 0, appointments: [{ id: 'old', status: 'Active' }] }
    const admin = { id: 'admin', name: 'Admin', role: 'admin', status: 'Active' }
    const rows = {
      users: [old, admin, { id: 'r', name: 'Replacement', role: 'senior', status: 'Active' }],
      departments: [{ id: 'd', name: 'Dept', units: [{ id: 'office', name: 'Hardoi office', district: 'Hardoi' }] }],
      audits: [{ id: 'a', departmentId: 'd', status: 'In Progress', leadAuditorId: 'u', team: [], checklist: [{ id: 'c', assignedTo: 'u', status: 'Pending' }, { id: 'done', assignedTo: 'u', status: 'Completed' }] }],
      rolePermissions: []
    }
    const command = {
      revision: 0, reason: 'Transfer order', postingDepartmentId: 'd', postingOfficeId: 'office', replacementId: 'r', expectedAuditIds: ['a'],
      form: { id: 'new', roleKey: 'senior', scopeKind: 'district', scopeId: 'up-hardoi', departmentId: 'd', sourceOrderRef: 'TEST/1', startDate: indiaDay(tNow), endDate: '', actions: ['audit.execute'] }
    }
    const result = transferPosting(old, command, ['audit.execute'], rows, admin, tNow)
    assert.equal(result.user.appointments[0].status, 'Revoked')
    assert.equal(selectedAppointment(result.user, tNow).id, 'new')
    assert.equal(result.user.district, 'Hardoi')
    assert.equal(result.audits[0].leadAuditorId, 'r')
    assert.equal(result.audits[0].checklist[0].assignedTo, 'r')
    assert.equal(result.audits[0].checklist[1].assignedTo, 'u')
    assert.equal(result.audits[0].assignmentHistory[0].priorLead, 'u')
    assert.throws(() => transferPosting(old, { ...command, expectedAuditIds: [] }, ['audit.execute'], rows, admin, tNow), /changed/)
  })
})

describe('Permissions, Routes & Command Rules', () => {
  const actor = (role) => ({ id: role, role, status: 'Active' })
  const admin = actor('admin')
  const senior = actor('senior')

  test('route policy covers all modules and enforces role & active-status boundaries', () => {
    const common = ['/dashboard', '/departments', '/department/d', '/department/d/study', '/audits', '/audit/a', '/findings', '/compliance', '/reports', '/documents', '/messages', '/notices', '/notices/n', '/profile', '/guide']
    for (const role of Object.keys(ROLES)) {
      const u = actor(role)
      for (const path of common) assert.equal(canRoute(u, path), true, `${role} ${path}`)
      for (const path of ['/planning', '/analytics']) assert.equal(canRoute(u, path), ['admin', 'director', 'cao', 'senior'].includes(role))
      assert.equal(canRoute(u, '/teams'), ['admin', 'director', 'cao'].includes(role))
      assert.equal(canRoute(u, '/activity'), ['admin', 'director'].includes(role))
      for (const path of ['/users', '/settings']) assert.equal(canRoute(u, path), role === 'admin')
      assert.equal(canModule(u, 'compliance'), role !== 'junior')
      assert.equal(canRoute(u, '/bad'), false)
      assert.equal(canRoute({ ...u, status: 'Inactive' }, '/dashboard'), false)
    }
    assert.equal(canRoute(actor('unknown'), '/dashboard'), false)
    assert.equal(canRoute(actor('junior'), '#/compliance?tab=all'), true)
  })

  test('UI and transaction permission resolvers share effective grants and protect admin rights', () => {
    const rows = { users: [admin, senior], rolePermissions: [] }
    assert.equal(canDefault(senior, 'audit.execute'), true)
    assert.equal(requireAction(rows, 'senior', 'audit.execute'), senior)
    rows.rolePermissions = [{ id: 'perm_senior', role: 'senior', actions: ['unknown', 'constructor', 'report.create'] }]
    assert.deepEqual(effectiveActions('senior', rows.rolePermissions), ['report.create'])
    assert.equal(canAction(senior, 'audit.execute', rows.rolePermissions), false)
    assert.throws(() => requireAction(rows, 'senior', 'audit.execute'), /permission/)
    assert.equal(canAction(senior, 'unknown', rows.rolePermissions), false)
    assert.equal(canAction(admin, 'constructor', rows.rolePermissions), false)
    assert.throws(() => requireAction({ ...rows, users: [{ ...senior, status: 'Inactive' }] }, 'senior', 'report.create'), /active/)
    assert.equal(canAction(senior, 'report.create', [{ role: 'senior', actions: null }]), false)

    const keys = Object.keys(ACTIONS)
    assert.deepEqual(effectiveActions('admin', [{ role: 'admin', actions: [] }]), keys)
    for (const key of keys) {
      assert.equal(canAction(admin, key, [{ role: 'admin', actions: [] }]), true, key)
      assert.equal(canAction({ ...admin, status: 'Inactive' }, key), false, key)
    }
    assert.equal(canAction(admin, 'unknown.permission'), false)
    assert.equal(canAction(senior, 'reference.manage'), false)
  })

  test('permission edits validate administrator, action IDs, and stale grants', () => {
    const rows = { users: [admin, senior], rolePermissions: [] }
    const expected = effectiveActions('senior')
    assert.deepEqual(validatePermissionEdit(rows, 'admin', 'senior', ['report.create', 'report.create'], expected), ['report.create'])
    assert.throws(() => validatePermissionEdit(rows, 'senior', 'junior', [], effectiveActions('junior')), /Administrator/)
    assert.throws(() => validatePermissionEdit(rows, 'admin', 'admin', [], effectiveActions('admin')), /non-administrator/)
    assert.throws(() => validatePermissionEdit(rows, 'admin', 'senior', ['fake'], expected), /Unknown/)
    assert.throws(() => validatePermissionEdit({ ...rows, rolePermissions: [{ role: 'senior', actions: [] }] }, 'admin', 'senior', ['report.create'], expected), /another tab/)
  })

  test('live command actor checks, optimistic concurrency, parent checks, and notification deduplication', () => {
    const cmdActor = { id: 'a', name: 'Actor', role: 'senior', status: 'Active' }
    const rows = { users: [cmdActor, { id: 'b', role: 'junior', status: 'Active' }, { id: 'c', role: 'junior', status: 'Inactive' }], rolePermissions: [], audits: [{ id: 'au', departmentId: 'd' }] }
    assert.equal(liveCommandActor(rows, cmdActor, ['audit.execute']), cmdActor)
    assert.throws(() => liveCommandActor({ ...rows, users: [{ ...cmdActor, status: 'Inactive' }] }, cmdActor, ['audit.execute']), /active/)
    assert.throws(() => liveCommandActor({ ...rows, rolePermissions: [{ role: 'senior', actions: [] }] }, cmdActor, ['audit.execute']), /permission/)
    assert.throws(() => assertSameRevision({ version: 2 }, { version: 1 }, ['version']), /changed/)
    assert.throws(() => assertAuditParent(rows, { auditId: 'au', departmentId: 'wrong' }), /valid/)
    assert.equal(assertAuditParent(rows, { auditId: 'au', departmentId: 'd' }).id, 'au')

    let n = 0
    const records = commandNotifications([{ userIds: ['a', 'b', 'b', 'c', 'missing'], type: 'Review', title: 'Reviewed' }], rows, cmdActor, null, () => String(++n), 'now')
    assert.deepEqual(records.map((r) => r.userId), ['b'])

    const recipient = { id: 'b', role: 'coordinator', status: 'Active', appointmentMode: 'Reviewed', appointments: [] }
    const outside = { ...recipient, id: 'outside' }
    const msgRecords = commandNotifications([{ userIds: ['b', 'outside'], type: 'Message', title: 'Message' }], { ...rows, users: [cmdActor, recipient, outside] }, cmdActor, { threadId: 't', from: 'a', to: ['b'] }, () => 'n', 'now')
    assert.deepEqual(msgRecords.map((x) => x.userId), ['b'])
  })
})

describe('Jurisdiction, Scope & Audience Isolation', () => {
  const departments = [
    { id: 'd', name: 'Department', units: [{ id: 'h', district: 'Hardoi' }, { id: 'hc', district: 'Hardoi', parentId: 'h' }, { id: 'l', district: 'Lucknow' }] },
    { id: 'x', name: 'Other', units: [{ id: 'xh', district: 'Hardoi' }] }
  ]
  const audits = [
    { id: 'a', departmentId: 'd', unitId: 'hc' },
    { id: 'b', departmentId: 'd', unitId: 'l' },
    { id: 'c', departmentId: 'x', unitId: 'xh' },
    { id: 'orphan', departmentId: 'missing' }
  ]
  const findings = audits.map((a, i) => ({ id: 'f' + i, auditId: a.id, departmentId: a.departmentId }))
  const data = { departments, audits, findings, observations: [], reports: [], documents: [], messages: [], notices: [], notifications: [], transactions: [], teams: [], commsLogs: [], rolePermissions: [] }
  const makeScopedUser = (scopeKind, scopeId, departmentId = null) => ({
    id: 'u', role: 'senior', status: 'Active', appointmentMode: 'Reviewed', activeAppointmentId: 'p',
    appointments: [{ id: 'p', userId: 'u', roleKey: 'senior', side: 'audit', sourceOrderRef: 'TEST', status: 'Active', startDate: '2020-01-01', actions: ['audit.execute'], scopeKind, scopeId, departmentId }]
  })

  test('jurisdiction intersection, office subtree, audit scope, and live write guards', () => {
    const u = makeScopedUser('district', 'up-hardoi', 'd')
    assert.deepEqual(audits.filter((a) => canAccess(u, 'view', a, data)).map((a) => a.id), ['a'])
    assert.equal(canAccess(u, 'audit.execute', findings[0], data), true)
    assert.equal(canAccess(u, 'audit.execute', { ...findings[0], departmentId: 'x' }, data), false)
    assert.equal(canAccess(u, 'report.create', findings[0], data), false)
    assert.equal(canAccess(makeScopedUser('office', 'h'), 'view', audits[0], data), true)
    assert.equal(canAccess(makeScopedUser('office', 'h'), 'view', audits[1], data), false)
    assert.equal(canAccess(makeScopedUser('audit', 'a'), 'view', audits[0], data), true)
    assert.equal(canAccess(makeScopedUser('audit', 'a'), 'view', audits[1], data), false)
    assert.equal(canAccess(makeScopedUser('state', 'UP'), 'view', audits[3], data), false)
    assert.equal(scopeSubject({ auditId: 'missing', departmentId: 'd' }, data), null)
    assert.equal(canAccess({ ...u, appointments: [{ ...u.appointments[0], endDate: '2020-01-02' }] }, 'view', audits[0], data), false)

    const actor = resolveActor(u)
    const projected = visibleWorkspace(data, actor)
    assert.deepEqual(projected.audits.map((a) => a.id), ['a'])
    assert.deepEqual(projected.findings.map((a) => a.id), ['f0'])
    assert.deepEqual(projected.departments.map((d) => d.id), ['d'])
    assert.deepEqual(projected.departments[0].units.map((a) => a.id), ['h', 'hc'])

    const rows = { ...data, users: [u] }
    assert.doesNotThrow(() => guardScopeWrite(rows, actor, 'audits', audits[0], audits[0]))
    assert.throws(() => guardScopeWrite(rows, actor, 'audits', audits[0], audits[1]), /scope/)
    assert.throws(() => guardScopeWrite({ ...rows, users: [{ ...u, activeAppointmentId: 'missing' }] }, actor, 'audits', audits[0], null), /changed/)
    assert.equal(visibleWorkspace(data, { ...u, activeAppointmentId: 'missing' }).audits.length, 0)
  })

  test('message privacy, transactional reader merge, coordinator scope, and auditee audience isolation', () => {
    const m = { threadId: 't', from: 'a', to: ['b'], readBy: ['a'] }
    assert.equal(messageParticipant('c', m), false)
    assert.throws(() => threadParticipants([m], 't', 'c'))
    assert.deepEqual(threadParticipants([m], 't', 'b'), ['a', 'b'])
    assert.deepEqual(mergeReader(mergeReader(m, 'b'), 'c').readBy, ['a', 'b', 'c'])

    const c = { role: 'coordinator', departmentId: 'd' }
    assert.equal(inDepartmentScope(c, { departmentId: 'd' }), true)
    assert.equal(inDepartmentScope(c, { departmentId: 'x' }), false)
    assert.equal(inDepartmentScope({ role: 'admin' }, {}), true)

    const coord = { id: 'u', role: 'coordinator', status: 'Active', departmentId: 'd', password: 'secret' }
    const audData = {
      users: [coord],
      audits: [{ id: 'a', departmentId: 'd', title: 'A', comments: [{ text: 'private' }], evidence: [{ id: 'e', fileId: 'private' }], workpapers: [{}], checklist: [{}], timeline: [{}] }],
      findings: [{ id: 'f' }], observations: [], reports: [{ status: 'Draft' }, { status: 'Final' }],
      documents: [{ ownerId: 'u', fileId: 'shared' }], departments: []
    }
    const projected = projectAudience(audData, coord)
    assert.deepEqual(auditSections(coord), ['overview', 'requests', 'findings', 'observations'])
    assert.deepEqual(projected.audits[0].comments, [])
    assert.deepEqual(projected.audits[0].workpapers, [])
    assert.equal(projected.users[0].password, undefined)
    assert.equal(publicUser(coord).password, undefined)
    assert.equal(fileVisible('private', projected, coord), false)
    assert.equal(fileVisible('shared', projected, coord), true)
    assert.equal(projected.reports.length, 1)
  })
})

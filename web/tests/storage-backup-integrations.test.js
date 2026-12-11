import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { projectUser, restoreUser, workspaceDiagnostics, buildWorkspaceBackup, parseWorkspaceBackup, bytesToBase64, WORKSPACE_SCHEMA_REVISION } from '../src/lib/backup.js'
import { retentionCommand } from '../src/lib/retentionRegistry.js'
import { referencesToUser } from '../src/lib/accounts.js'
import { fileReferenced } from '../src/lib/documentRules.js'
import { buildAllSeedData } from '../src/lib/seed.js'
import { STORES } from '../src/lib/db.js'
import { isLegacySeedWorkspace, planWorkspaceSeedUpgrade, SEED_UPGRADE_STORES } from '../src/lib/workspaceSeedUpgrade.js'
import { buildDemoScenarios, planScenarioAdditions } from '../src/lib/demoScenarios.js'
import { canAccess } from '../src/lib/scopeRules.js'
import { officeRecipient } from '../src/lib/requestRules.js'
import { auditMode, recordMetadata, FINDING_CATEGORIES, PARA_EXAMPLES, fieldAssignment, evidenceLocation, verifiedComplianceHistory, planningContext, methodChecklist, observationSource, retentionProtected, validateRetentionChange } from '../src/lib/tenderRules.js'
import { parseTransactionFeed, prepareTransactionFeed } from '../src/lib/transactionFeed.js'
import { PAGES, FLOWS, GUIDE_ROLES } from '../src/lib/guideContent.js'
import { DEMOS, DEMO_ORDER } from '../src/lib/demoSteps.js'
import { generateGuide } from '../scripts/docx-documents.mjs'

describe('Backup, Restore, Migration & Retention', () => {
  test('user projection strips credentials, legacy restore keeps local password, and diagnostics expose counts only', () => {
    const original = { id: 'user1', name: 'Fixture', email: 'fixture@example.test', role: 'admin', password: 'distinctive-secret-fixture', session: { token: 'private' }, refreshToken: 'private-refresh', extra: { password: 'nested' } }
    const exported = projectUser(original)
    assert.deepEqual(exported, { id: 'user1', name: 'Fixture', email: 'fixture@example.test', role: 'admin' })
    assert.ok(!JSON.stringify(exported).includes('secret-fixture'))
    assert.ok(!JSON.stringify(exported).includes('private'))

    const incoming = { ...original, name: 'Updated', password: 'untrusted-import' }
    assert.equal(restoreUser(incoming, original, 'demo').password, original.password)
    assert.equal(restoreUser(incoming, null, 'demo').password, 'demo')
    assert.equal(restoreUser(incoming, original, 'demo').name, 'Updated')
    assert.deepEqual(workspaceDiagnostics({ users: [original], files: [{ blob: 'bytes' }], session: { token: 'private' } }), { stores: { users: 1, files: 1 } })
  })

  test('workspace backup embeds binary document/evidence blobs, handles large base64, and validates integrity on restore', async () => {
    const names = ['users', 'documents', 'audits', 'files', 'activity']
    const makeBackup = () => buildWorkspaceBackup({
      users: [{ id: 'u', name: 'Admin', email: 'admin@example.test', role: 'admin', status: 'Active', password: 'secret' }],
      documents: [{ id: 'doc', name: 'Document', fileId: 'v2', versions: [{ v: 1, fileId: 'v1' }, { v: 2, fileId: 'v2' }] }],
      audits: [{ id: 'a', code: 'A', title: 'Audit', status: 'Planned', evidence: [{ fileId: 'ev' }] }],
      files: [
        { id: 'v1', name: 'v1.txt', blob: new Blob(['v1'], { type: 'text/plain' }) },
        { id: 'v2', name: 'v2.bin', blob: new Blob([new Uint8Array([0, 255, 127, 10])], { type: 'application/octet-stream' }) },
        { id: 'ev', name: 'ev.txt', blob: new Blob(['ev'], { type: 'text/plain' }) }
      ],
      activity: []
    }, 'Fixture')

    const backup = await makeBackup()
    assert.equal(backup.version, 1)
    assert.equal(backup.format, 'ams-workspace')
    assert.equal(backup.stores.files.length, 3)
    assert.ok(!JSON.stringify(backup).includes('secret'))
    assert.equal(backup.preferences, 'excluded')

    const plan = parseWorkspaceBackup(backup, names)
    assert.equal(plan.mode, 'replace')
    assert.equal(plan.fileCount, 3)
    assert.equal(await plan.rows.files.find((f) => f.id === 'v1').blob.text(), 'v1')
    assert.equal(plan.rows.users[0].password, undefined)

    await assert.rejects(buildWorkspaceBackup({ users: [] }, 'Fixture'), /File collection/)
    await assert.rejects(buildWorkspaceBackup({ files: [{ id: 'broken' }] }, 'Fixture'), /Missing file contents/)
    const large = Uint8Array.from({ length: 70000 }, (_, i) => i % 256)
    assert.deepEqual(Buffer.from(bytesToBase64(large), 'base64'), Buffer.from(large))

    for (const mutate of [
      (b) => { b.version = 99 }, (b) => { delete b.stores.activity }, (b) => { b.stores.files.push(b.stores.files[0]) },
      (b) => { b.stores.files[2].bytes = '???' }, (b) => { b.stores.files[2].size = 100 },
      (b) => { b.stores.documents[0].versions[0].fileId = 'absent' }, (b) => { b.stores.audits[0].evidence[0].fileId = 'absent' }
    ]) {
      const b = await makeBackup()
      mutate(b)
      assert.throws(() => parseWorkspaceBackup(b, names))
    }
    assert.throws(() => parseWorkspaceBackup({ unrelated: [] }, names), /No recognized/)

    const legacy = parseWorkspaceBackup({ users: [{ id: 'u', name: 'Admin', email: 'admin@example.test', role: 'admin', status: 'Active', password: 'bad' }] }, names)
    assert.equal(legacy.mode, 'merge')
    assert.equal(legacy.metadataOnly, true)
    assert.equal(legacy.rows.users[0].password, undefined)
    assert.ok(!Object.hasOwn(legacy.rows, 'files'))
  })

  test('backup round-trip validates governance cross-links, schema migrations, and retention holds', async () => {
    const names = ['files', 'audits', 'findings', 'ruleReferences']
    const baseAudit = { id: 'a', code: 'A1', title: 'Audit', departmentId: 'd', status: 'Closed', closedAt: '2026-01-05', issuedReportId: 'r', issuedReportVersion: 1, meetingNotes: [{ id: 'n', type: 'Entry', date: '2026-01-01', reference: 'M1', attendees: 'Officers', discussion: 'Records' }], evidence: [{ id: 'e', paraIds: ['f'], pageReference: 'p1' }] }
    const baseFinding = { id: 'f', auditId: 'a', departmentId: 'd', title: 'Finding', ruleReferenceSnapshots: [{ id: 'go', version: 1 }], correctiveActions: [{ id: 't', title: 'Task', owner: 'Officer', dueDate: '2026-02-01', state: 'Open', history: [] }] }
    const fixture = () => ({ files: [], audits: [{ ...structuredClone(baseAudit), closureSnapshot: { version: 1, capturedAt: baseAudit.closedAt, audit: { id: baseAudit.id, departmentId: baseAudit.departmentId, closedAt: baseAudit.closedAt }, report: { id: 'r', version: 1 }, findings: [] } }], findings: [structuredClone(baseFinding)], ruleReferences: [{ id: 'go', version: 1 }] })

    const data = fixture()
    const backup = await buildWorkspaceBackup(data, 'test')
    assert.deepEqual(parseWorkspaceBackup(backup, names).rows, data)
    for (const [mutate, err] of [
      [(s) => { s.audits[0].evidence[0].paraIds = ['other'] }, /linked evidence/],
      [(s) => { s.findings[0].ruleReferenceSnapshots[0].version = 2 }, /rule revision/],
      [(s) => { s.audits[0].closureSnapshot.report.version = 2 }, /closure snapshot/],
      [(s) => { s.findings[0].correctiveActions[0].state = 'Invented' }, /corrective action/],
      [(s) => { s.audits[0].meetingNotes.push(s.audits[0].meetingNotes[0]) }, /audit meeting/]
    ]) {
      const invalid = structuredClone(backup)
      mutate(invalid.stores)
      assert.throws(() => parseWorkspaceBackup(invalid, names), err)
    }

    const actor = { id: 'admin', name: 'Admin', email: 'admin@example.test', role: 'admin', status: 'Active' }
    const report = { id: 'r', title: 'Frozen report', status: 'Final', snapshot: { version: 1, inputs: { signed: 'preserve' } } }
    const retRows = { users: [actor], reports: [report], files: [], rolePermissions: [], retentionRecords: [] }
    const retNames = ['users', 'reports', 'files', 'retentionRecords']
    const retBackup = await buildWorkspaceBackup(retRows, 'Test')
    assert.equal(retBackup.schemaRevision, WORKSPACE_SCHEMA_REVISION)
    const legacy = { ...retBackup, schemaRevision: undefined, stores: { ...retBackup.stores } }
    delete legacy.stores.retentionRecords
    assert.deepEqual(parseWorkspaceBackup(legacy, retNames).defaultedStores, ['retentionRecords'])
    assert.throws(() => parseWorkspaceBackup({ ...legacy, schemaRevision: WORKSPACE_SCHEMA_REVISION }, retNames), /retentionRecords/)
    assert.throws(() => parseWorkspaceBackup(legacy, [...retNames, 'unexpectedRequired']), /unexpectedRequired/)

    const cmd = { action: 'designate', id: 'reports:r', store: 'reports', recordId: 'r', revision: 0, reference: 'Verified order', reason: 'Hold', retainUntil: '2030-01-01' }
    const x = retentionCommand(null, cmd, retRows, actor)
    const archived = retentionCommand(x, { ...cmd, action: 'archive', revision: 1 }, retRows, actor)
    assert.equal(archived.archived, true)
    assert.deepEqual(report.snapshot, { version: 1, inputs: { signed: 'preserve' } })
    assert.throws(() => retentionCommand(archived, { ...cmd, retainUntil: '2029-01-01', revision: 2 }, retRows, actor), /shortened/)
    assert.ok(referencesToUser({ returnDirectives: [{ id: 'd', ownerId: 'u' }] }, 'u').length)
    assert.equal(fileReferenced('a', [], [], { correspondence: [{ attachments: [{ id: 'a' }] }] }), true)
  })
})

describe('Workspace Seed, Demo Scenarios & Transaction Feed', () => {
  test('starter seed produces valid backup and additive upgrades preserve user edits', async () => {
    const now = Date.parse('2026-12-07T10:00:00Z')
    const seed = buildAllSeedData()
    assert.deepEqual(Object.keys(seed).sort(), [...STORES].sort())
    for (const store of STORES) {
      assert.ok(Array.isArray(seed[store]))
      assert.equal(new Set(seed[store].map((x) => x.id)).size, seed[store].length, store)
    }
    assert.equal(seed.departments.length, 47)
    assert.equal(seed.users.filter((u) => u.id.startsWith('synthetic-v03-')).length, 11)
    assert.ok(seed.users.some((u) => u.id === 'u_admin'))
    assert.equal(seed.notices.length, 3)
    assert.equal(seed.departments.find((d) => d.id === 'd_demo_treasury').units.length, 75)
    assert.ok(seed.users.filter((u) => u.demo).every((u) => !/(demo|synthetic)/i.test(u.name + ' ' + u.designation)))

    const backup = await buildWorkspaceBackup(seed, 'Audit Management System')
    const parsed = parseWorkspaceBackup(backup, STORES)
    assert.equal(parsed.rows.users.length, seed.users.length)
    assert.equal(parsed.rows.files.length, seed.files.length)

    const old = Object.fromEntries(SEED_UPGRADE_STORES.map((s) => [s, seed[s].filter((r) => !r.id.startsWith('synthetic-v03-') && !r.id.startsWith('d_up_') && !r.id.startsWith('seed-notice-') && !(s === 'users' && r.departmentId?.startsWith('d_up_')))]))
    old.files = old.files.map((f) => f.id)
    old.departments = old.departments.map((d) => (d.id === 'd_demo_iaad' ? { ...d, name: 'Directorate of Internal Accounts and Audit' } : d))
    const edited = old.users.find((u) => u.id.startsWith('u_up_demo_'))
    edited.name = 'Locally edited officer'
    edited.password = 'keep-this-password'
    old.audits.push({ id: 'local-audit', title: 'Do not overwrite' })
    old.files.push('local-file')

    assert.equal(isLegacySeedWorkspace(old), true)
    assert.equal(isLegacySeedWorkspace({ ...old, users: [] }), false)
    const patch = planWorkspaceSeedUpgrade(old, 'demo123', now)
    assert.ok(patch.departments.some((d) => d.id === 'd_demo_iaad' && d.name === 'Directorate of Internal Accounts and Audit, Uttar Pradesh'))
    assert.ok(patch.users.some((u) => u.id === 'synthetic-v03-lead'))
    assert.ok(!patch.users.some((u) => u.id === edited.id))
    assert.equal(patch.rolePermissions, undefined)

    const merged = { ...old }
    for (const [store, records] of Object.entries(patch)) {
      const map = new Map(old[store].map((x) => [typeof x === 'string' ? x : x.id, x]))
      for (const r of records) map.set(r.id, store === 'files' ? r.id : r)
      merged[store] = [...map.values()]
    }
    assert.equal(merged.users.find((u) => u.id === edited.id).password, 'keep-this-password')
    assert.ok(Object.values(planWorkspaceSeedUpgrade(merged, 'demo123', now)).every((v) => v.length === 0))
  })

  test('demo scenarios enforce deterministic scope boundaries', () => {
    const now = Date.parse('2026-12-05T10:00:00Z')
    const fixtures = buildDemoScenarios('demo123', [], now)
    const rows = { ...fixtures, rolePermissions: [] }
    assert.equal(fixtures.users.length, 11)
    assert.ok(fixtures.users.every((u) => u.demo && u.email.endsWith('@demo.invalid') && u.role !== 'admin'))
    assert.ok(Object.values(planScenarioAdditions(rows, fixtures)).every((v) => v.length === 0))
    const audit = fixtures.audits[0]
    const getU = (key) => fixtures.users.find((x) => x.email === `v03-${key}@demo.invalid`)
    assert.equal(canAccess(getU('lead'), 'view', audit, rows, now), true)
    assert.equal(canAccess(getU('other-dept'), 'view', audit, rows, now), false)
    assert.equal(canAccess(getU('other-office'), 'view', audit, rows, now), false)
    assert.equal(officeRecipient(getU('other-office'), audit, rows), false)
    assert.equal(fixtures.findings.filter((f) => f.issuedAt).length, 2)
  })

  test('tender rules, field validation, retention guards, and transaction feed import', () => {
    assert.equal(auditMode(undefined), '')
    assert.equal(auditMode('Pre-audit'), 'Pre-audit')
    assert.equal(auditMode('Post-audit'), 'Post-audit')
    assert.throws(() => auditMode('Financial'))
    assert.deepEqual(recordMetadata({ recordReference: ' F-1 ', physicalReference: ' Rack 2 ', retentionUntil: '2030-01-01', permanentRetention: true }), { recordReference: 'F-1', physicalReference: 'Rack 2', retentionUntil: '2030-01-01', permanentRetention: true })
    assert.throws(() => recordMetadata({ retentionUntil: '2026-02-30' }))
    assert.equal(recordMetadata({}).permanentRetention, false)
    for (const key of Object.keys(PARA_EXAMPLES)) assert.ok(FINDING_CATEGORIES.includes(key))

    const audit = { leadAuditorId: 'a', team: [{ userId: 'b' }] }
    const users = [{ id: 'a', name: 'Lead', status: 'Active' }, { id: 'b', name: 'Inactive', status: 'Inactive' }, { id: 'c', name: 'Other', status: 'Active' }]
    assert.equal(fieldAssignment(audit, { assignedTo: 'a' }, null, users).assignedName, 'Lead')
    assert.throws(() => fieldAssignment(audit, { assignedTo: 'c' }, null, users))
    assert.throws(() => fieldAssignment(audit, { assignedTo: 'b' }, null, users))
    assert.equal(evidenceLocation(null), null)
    assert.equal(evidenceLocation({ latitude: 26, longitude: 80, accuracy: 25 }, '2026-11-01T10:00:00Z').accuracy, 25)
    assert.throws(() => evidenceLocation({ latitude: 91, longitude: 80, accuracy: 25 }, '2026-11-01'))
    assert.deepEqual(verifiedComplianceHistory([{ history: [{ date: '2026-10-02' }], status: 'Resolved', complianceStatus: 'Compliant', resolvedAt: '2026-11-03' }, { history: [{ date: '2026-10-04' }], status: 'Resolved', complianceStatus: 'Non-Compliant', resolvedAt: '2026-10-10' }], new Date('2026-11-10'), 2).map((m) => m.value), [0, 50])

    const dept = { units: [{ id: 'u', name: 'Treasury' }, { id: 'v', name: 'Other' }], systemStudies: [{ id: 's', status: 'Approved', unitId: 'u', process: 'Payments' }, { id: 'draft', status: 'Draft' }] }
    assert.deepEqual(planningContext({ unitId: 'u', studyId: 's' }, dept), { unitId: 'u', unitName: 'Treasury', studyId: 's', studyProcess: 'Payments', studyVersion: null })
    assert.throws(() => planningContext({ unitId: 'v', studyId: 's' }, dept))
    assert.throws(() => planningContext({ studyId: 'draft' }, dept))
    assert.ok(methodChecklist('Post-audit').items.length > methodChecklist('Pre-audit').items.length)
    assert.equal(methodChecklist(undefined), null)
    assert.throws(() => observationSource({ source: 'CAG / AG reference' }))
    assert.equal(observationSource({ source: 'CAG / AG reference', externalReference: 'P-1' }).externalReference, 'P-1')
    assert.equal(retentionProtected({ retentionUntil: '2030-01-01' }, '2026-01-01'), true)
    assert.throws(() => validateRetentionChange({ permanentRetention: true }, { permanentRetention: false }, { role: 'senior' }))
    assert.doesNotThrow(() => validateRetentionChange({ permanentRetention: true }, { permanentRetention: false }, { role: 'admin' }))

    const feedRows = { departments: [{ id: 'd', code: 'HFW', status: 'Active' }], transactions: [] }
    const valid = { departmentCode: 'HFW', refNo: 'P-1', vendor: 'Example', amount: 100, date: '2026-11-10' }
    const prepared = prepareTransactionFeed(parseTransactionFeed(JSON.stringify([valid])), feedRows, ['a'], '2026-11-12')
    assert.equal(prepared[0].departmentId, 'd')
    assert.equal(prepared[0].source, 'Local file import')
    assert.equal(prepared[0].anomalyReview.status, 'Pending review')
    assert.throws(() => parseTransactionFeed('[]'))
    for (const patch of [{ amount: '100' }, { amount: 0 }, { amount: 0.001 }, { departmentCode: 'unknown' }, { date: '2026-02-30' }, { refNo: '' }]) {
      assert.throws(() => prepareTransactionFeed([{ ...valid, ...patch }], feedRows, ['a'], 'now'))
    }
    assert.throws(() => prepareTransactionFeed([valid, { ...valid, refNo: 'p-1' }], feedRows, ['a', 'b'], 'now'), /Duplicate/)
    assert.throws(() => prepareTransactionFeed([valid], { ...feedRows, transactions: [{ id: 'old', departmentId: 'd', refNo: 'P-1' }] }, ['a'], 'now'), /Duplicate/)
  })
})

describe('In-App Guide, Demos & Generated Documentation', () => {
  test('every actionable workflow has a matching demo in order and guides stay synced with workspace files', () => {
    assert.equal(new Set(DEMO_ORDER).size, DEMO_ORDER.length)
    assert.equal(DEMO_ORDER.length, 19)
    assert.equal(FLOWS.length, 20)
    assert.ok(DEMO_ORDER.includes('audit-notices'))
    assert.ok(DEMO_ORDER.includes('committees-returns'))
    assert.deepEqual(FLOWS.filter((f) => f.id !== 'orient').map((f) => f.id), DEMO_ORDER)
    assert.deepEqual(Object.keys(DEMOS), DEMO_ORDER)
    for (const flow of FLOWS) {
      assert.ok(flow.steps.length)
      assert.ok(flow.roles.length)
    }
    for (const id of DEMO_ORDER) assert.ok(DEMOS[id]().length, id)
    assert.ok(PAGES.some((g) => g.items.some((i) => i.name === 'Project Guide and demos')))

    // Ensure no workflow demo references removed UI or stale "+ " icon-button prefixes
    const allStepsJson = JSON.stringify(DEMO_ORDER.map((id) => DEMOS[id]()))
    const staleTerms = [
      'Approved system study',
      'Programme approval',
      'Risk & manuals',
      '+ Plan New Audit',
      '+ Generate Report',
      '+ Add unit',
      '+ New process study',
      '+ Record recovery',
      '+ Create Team',
      '+ Add Department',
      '+ Add User',
      '+ Upload Document',
      '+ New Message',
      '+ Register reference'
    ]
    for (const term of staleTerms) {
      assert.ok(!allStepsJson.includes(term), `Stale workflow selector found: ${term}`)
    }

    // Verify key new workflows cover templates, custom frequency, notices, read receipts, full-screen & inline report previews, committees, and returns
    const planSteps = JSON.stringify(DEMOS['plan-audit']())
    assert.ok(planSteps.includes('Audit Universe & Templates'))
    assert.ok(planSteps.includes('Add Auditee'))
    assert.ok(planSteps.includes('New Audit Template'))
    assert.ok(planSteps.includes('Custom'))
    assert.ok(planSteps.includes('Plan audit using this template'))
    assert.ok(planSteps.includes('Demo Planned Audit Return'))

    const noticeSteps = JSON.stringify(DEMOS['audit-notices']())
    assert.ok(noticeSteps.includes('Audit Intimation Notice'))
    assert.ok(noticeSteps.includes('Resend Notice'))
    assert.ok(noticeSteps.includes('Send Reminder'))
    assert.ok(noticeSteps.includes('History & Receipts'))
    assert.ok(noticeSteps.includes('Mark Notice as Read'))

    const reportSteps = JSON.stringify(DEMOS.reports())
    assert.ok(reportSteps.includes('Edit template'))
    assert.ok(reportSteps.includes('Preview report'))
    assert.ok(reportSteps.includes('Full-screen preview'))
    assert.ok(reportSteps.includes('Exit full screen'))
    assert.ok(reportSteps.includes('button.sub-item'))

    const commRetSteps = JSON.stringify(DEMOS['committees-returns']())
    assert.ok(commRetSteps.includes('Edit committee'))
    assert.ok(commRetSteps.includes('Assign Return'))
    assert.ok(commRetSteps.includes('Submit return'))
    assert.ok(commRetSteps.includes('Accept return'))

    const guide = generateGuide(PAGES, FLOWS, GUIDE_ROLES)
    const read = (p) => readFileSync(new URL(p, import.meta.url))
    assert.deepEqual(Buffer.from(guide.bytes), read('../Guide.docx'))
    assert.equal(guide.md, read('../GUIDE.md').toString('utf8'))
  })
})

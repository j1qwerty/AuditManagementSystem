import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { auditTransition, workpaperNext, transitionWorkpaper, reviewReadiness, assertFieldworkEditable, checklistFields } from '../src/lib/workflow.js'
import { taskMetadata, checklistDecision, workpaperFields, qualityEvidenceException, assertManagedPatch } from '../src/lib/fieldworkRules.js'
import { workspaceGroups, workspaceLeaf } from '../src/lib/auditWorkspace.js'
import { inspectionContent, approveInspection } from '../src/lib/inspectionRules.js'
import { recordMeeting, meetingWord } from '../src/lib/auditMeetingNotes.js'
import { captureAuditPaperwork, paperworkSource, auditPaperworkBlocks, officeAtrReports, officeAtrSource } from '../src/lib/auditPaperwork.js'
import { requestCommand, requestVisible } from '../src/lib/requestRules.js'
import { evidenceVersions, evidenceFileIds, reuploadEvidence, evidenceAttachments, makeEvidenceAttachment, changeEvidenceAttachment, appendEvidenceAttachments, attachmentFileIds } from '../src/lib/evidenceFiles.js'
import { sha256Blob, manualLocation, provenanceFields, evidenceFreeze, assertEvidenceChanges, evidenceParaIds, evidenceIndex, hasMatchingEvidenceBytes } from '../src/lib/evidenceProvenance.js'
import { evidenceVisible, assertEvidenceAudience } from '../src/lib/evidenceShareRules.js'
import { validateAttachment, documentAccess, appendVersion, fileReferenced } from '../src/lib/documentRules.js'
import { assignmentWord, requisitionWord, disposalWord, correspondenceWord } from '../src/lib/supportingDocuments.js'
import { publicAudit } from '../src/lib/audienceRules.js'
import { buildDocx } from '../src/lib/auditDocx.js'

describe('Audit Workflow, Fieldwork Policy & Workspace', () => {
  const actor = { id: 'u', name: 'Auditor', role: 'senior' }
  const reviewer = { id: 'r', name: 'Reviewer', role: 'cao' }

  test('planned audit starts and submits once; workpapers enforce independent preparer/reviewer transitions', () => {
    const a = { status: 'Planned', reviewHistory: [], checklist: [{ status: 'Completed' }], evidence: [{ fileId: 'f' }], workpapers: [{ status: 'Reviewed' }] }
    const start = auditTransition(a, 'start', actor, '', 'date', { execute: true })
    assert.equal(start.status, 'In Progress')
    assert.equal(start.startedBy, 'u')
    assert.throws(() => auditTransition({ ...a, ...start }, 'start', actor, '', 'date', { execute: true }))
    assert.throws(() => auditTransition(a, 'start', actor))
    assert.equal(auditTransition({ ...a, ...start }, 'submit', actor, '', 'date', { submit: true }).status, 'Under Review')

    let wp = { status: 'Draft' }
    wp = transitionWorkpaper(wp, 'Submitted', '', actor, true, false)
    assert.deepEqual(workpaperNext(wp.status, true, false), [])
    assert.throws(() => transitionWorkpaper(wp, 'Approved', 'ok', actor, false, true))
    assert.throws(() => transitionWorkpaper(wp, 'Reviewed', 'ok', actor, false, true), /independent/)
    wp = transitionWorkpaper(wp, 'Reviewed', 'ok', reviewer, false, true)
    assert.throws(() => transitionWorkpaper(wp, 'Approved', '', actor, false, true))
    wp = transitionWorkpaper(wp, 'Approved', 'approved', reviewer, false, true)
    assert.equal(wp.reviewedById, 'r')
    assert.deepEqual(workpaperNext(wp.status, true, true), [])
  })

  test('review readiness, fieldwork lock, and checklist attribution history', () => {
    assert.equal(reviewReadiness({}).length, 3)
    assert.throws(() => assertFieldworkEditable({ status: 'Completed' }))
    const item = checklistFields(null, { id: 'c', item: 'Verify', category: 'General', status: 'Completed' }, actor, 'date1')
    assert.equal(item.completedById, 'u')
    const reopened = checklistFields(item, { ...item, status: 'Pending' }, actor, 'date2')
    assert.equal(reopened.completedBy, null)
    assert.equal(reopened.statusHistory.length, 2)
    const again = checklistFields(reopened, { ...reopened, status: 'Completed' }, { id: 'b', name: 'Bob' }, 'date3')
    assert.equal(again.completedById, 'b')
    assert.equal(again.statusHistory.length, 3)
    assert.throws(() => checklistFields(again, { ...again, status: 'N/A' }, actor))
    const a = { status: 'In Progress', checklist: [again], evidence: [{ fileId: 'f' }], workpapers: [{ status: 'Reviewed' }] }
    assert.deepEqual(reviewReadiness(a), [])
    assert.equal(auditTransition(a, 'submit', actor, '', 'date', { submit: true }).status, 'Under Review')
  })

  test('managed fieldwork enforces assigned-officer signoff, independent quality review, and targeted returns', () => {
    const lead = { id: 'l', name: 'Lead', role: 'senior', status: 'Active' }
    const junior = { id: 'j', name: 'Junior', role: 'junior', status: 'Active' }
    const rev = { id: 'r', name: 'Reviewer', role: 'cao', status: 'Active' }
    const users = [lead, junior, rev]
    const baseAudit = {
      id: 'a', annualPlanId: 'p', planStatus: 'Approved', status: 'In Progress', endDate: '2099-12-31',
      leadAuditorId: 'l', team: [{ userId: 'j' }],
      assignmentOrder: { status: 'Active', participants: [{ userId: 'l', acknowledgedAt: 'now', declaration: 'No conflict' }, { userId: 'j', acknowledgedAt: 'now', declaration: 'No conflict' }] },
      checklist: [], workpapers: [], evidence: [], revision: 0
    }

    const draft = taskMetadata(baseAudit, null, { id: 'c', status: 'Pending', assignedTo: 'j', category: 'General', item: 'Verify' }, lead, users)
    assert.throws(() => taskMetadata(baseAudit, draft, { ...draft, status: 'Completed' }, lead, users), /assigned officer/)
    assert.throws(() => taskMetadata({ ...baseAudit, status: 'Planned' }, draft, { ...draft, status: 'Completed' }, junior, users), /starts/)
    const done = taskMetadata(baseAudit, draft, checklistFields(draft, { ...draft, status: 'Completed' }, junior), junior, users)
    assert.equal(done.qualityStatus, 'Submitted')
    assert.throws(() => checklistDecision(baseAudit, done, junior, 'approve', 'done'), /independent/)
    const returned = checklistDecision(baseAudit, done, rev, 'return', 'Verify another voucher')
    assert.equal(returned.qualityStatus, 'Returned')
    const resubmitted = taskMetadata(baseAudit, returned, checklistFields(returned, { ...returned, status: 'Completed' }, junior), junior, users)
    const approved = checklistDecision(baseAudit, resubmitted, rev, 'approve', 'Verified')
    assert.throws(() => assertManagedPatch({ ...baseAudit, checklist: [approved] }, { checklist: [] }, lead, {}, null), /locked/)
    assert.equal(approved.qualityStatus, 'Approved')

    let wp = workpaperFields(baseAudit, null, { id: 'w', ref: 'WP1', title: 'Testing', date: '2099-01-01' }, junior, users)
    wp = transitionWorkpaper(wp, 'Submitted', 'Ready', junior, true, false)
    assert.throws(() => transitionWorkpaper(wp, 'Reviewed', 'Done', junior, true, true), /independent/)
    wp = transitionWorkpaper(wp, 'Reviewed', 'Checked', rev, false, true)
    wp = transitionWorkpaper(wp, 'Approved', 'Approved', rev, false, true)

    const pkg = { ...baseAudit, checklist: [approved], workpapers: [wp] }
    assert.ok(reviewReadiness(pkg).length)
    pkg.evidenceException = qualityEvidenceException(pkg, lead, 'request', 'No separate file needed', { execute: true })
    assert.throws(() => qualityEvidenceException(pkg, lead, 'approve', 'Approved', { approve: true }), /Independent/)
    pkg.evidenceException = qualityEvidenceException(pkg, rev, 'approve', 'Reviewed', { approve: true })
    assert.equal(reviewReadiness(pkg).length, 0)
    assert.throws(() => auditTransition(pkg, 'submit', junior, '', 'now', { submit: true }), /lead/)
    const submitted = { ...pkg, ...auditTransition(pkg, 'submit', lead, 'Ready', 'now', { submit: true }) }
    assert.throws(() => auditTransition(submitted, 'approve', lead, '', 'now', { approve: true }), /independent/)
    assert.equal(auditTransition(submitted, 'approve', rev, '', 'now', { approve: true }).status, 'Completed')
    const changes = auditTransition(submitted, 'reject', rev, 'Recheck workpaper', 'now', { approve: true }, ['w:w'])
    assert.equal(changes.workpapers[0].status, 'Returned')
    assert.equal(changes.checklist[0].qualityStatus, 'Approved')
  })

  test('grouped audit workspace preserves leaf links and office restrictions', () => {
    const office = ['overview', 'requests', 'findings', 'observations']
    const internal = [...office, 'checklist', 'evidence', 'workpapers', 'review', 'reports', 'discussion']
    assert.deepEqual(workspaceGroups(internal).map((g) => g.label), ['Overview', 'Fieldwork', 'Evidence', 'Findings & Objections', 'Review', 'Reports', 'Activity'])
    assert.deepEqual(workspaceGroups(office).map((g) => g.label), ['Overview', 'Fieldwork', 'Findings & Objections'])
    for (const key of internal) assert.equal(workspaceLeaf(key, internal), key)
    for (const key of ['checklist', 'evidence', 'workpapers', 'review', 'reports', 'discussion', 'activity']) assert.equal(workspaceLeaf(key, office), 'overview')
    assert.equal(workspaceLeaf('fieldwork', office), 'requests')
    assert.equal(workspaceLeaf('corrective-actions', office), 'observations')
    assert.equal(workspaceLeaf('findings-group', office), 'findings')
  })
})

describe('Inspection, Meeting Notes, Paperwork & Record Requisitions', () => {
  test('official inspection requires methodology and freezes classified paras', () => {
    const a = { id: 'a', unitId: 'o', status: 'Completed', departmentId: 'd' }
    const content = { authority: 'Order', period: 'FY', officeDDO: 'Office', methodology: 'Voucher check', scope: 'Records', limitations: 'None' }
    const r = { auditId: 'a', templateId: 't', version: 1, inspection: content }
    const f = { id: 'f', auditId: 'a', departmentId: 'd', revision: 1, lifecycleVersion: 1, classificationState: 'Classified', part: 'II(A)', title: 'Original' }
    assert.throws(() => inspectionContent({}, a))
    const rows = { audits: [a], templates: [{ id: 't', sections: [] }], departments: [{ id: 'd' }], findings: [f], observations: [], reports: [] }
    const frozen = approveInspection(r, rows, '2026-01-01')
    f.title = 'Changed'
    assert.equal(frozen.inputs.findings[0].title, 'Original')
    assert.equal(frozen.paras[0].number, 'A-1')
    assert.throws(() => approveInspection(r, { ...rows, findings: [{ ...f, part: 'Unclassified' }] }, '2026-01-01'))
  })

  test('entry and exit meeting notes are append-only, scoped, and frozen after fieldwork', () => {
    const a = { id: 'a', code: 'A1', status: 'In Progress', departmentId: 'd', revision: 2 }
    const actor = { id: 'admin', name: 'Auditor', role: 'admin', status: 'Active' }
    const form = { id: 'n', revision: 2, type: 'Entry', date: '2026-01-01', reference: 'M1', attendees: 'Auditor and officer', discussion: 'Records requested' }
    const rows = { audits: [a], departments: [{ id: 'd' }] }
    const now = '2026-01-02T12:00:00.000Z'
    const next = recordMeeting(a, form, rows, actor, now)
    assert.equal(next.revision, 3)
    assert.equal(next.meetingNotes.length, 1)
    assert.equal(a.meetingNotes, undefined)
    assert.match(JSON.stringify(meetingWord(next, next.meetingNotes[0])), /M1/)
    assert.throws(() => meetingWord(a, next.meetingNotes[0]), /Recorded/)
    assert.throws(() => recordMeeting(next, form, rows, actor, now), /revision/)
    assert.throws(() => recordMeeting({ ...a, status: 'Closed' }, form, rows, actor, now), /permission/)
    assert.throws(() => recordMeeting(a, { ...form, date: '2026-01-03' }, rows, actor, now), /actual date/)
    assert.throws(() => recordMeeting(a, form, rows, { ...actor, role: 'coordinator' }, now), /permission/)
    assert.equal(publicAudit(next, { role: 'coordinator', status: 'Active' }).meetingNotes, undefined)
  })

  test('closure paperwork snapshots, templates, department ATRs, evidence index, and supporting Word docs', () => {
    const a = { id: 'a', code: 'A1', departmentId: 'd', status: 'Closed', closedAt: '2026-01-05', issuedReportId: 'r', issuedReportVersion: 2, checklist: [{ item: 'Check invoices', status: 'Completed' }] }
    const f = { id: 'f', auditId: 'a', departmentId: 'd', title: 'Recorded finding', lifecycleVersion: 1, part: 'II(A)', officialNumber: 'A-1', issuedAt: '2026-01-04', status: 'Open', amountInvolved: 100, confirmedRecoverablePaise: 6000, recoveryLedger: [{ kind: 'Receipt', state: 'Verified', amountPaise: 1000 }], replyVersions: [{ state: 'Draft', text: 'PRIVATE DRAFT' }, { state: 'Submitted', submittedAt: '2026-01-04', text: 'Recorded reply' }] }
    const r = { id: 'r', auditId: 'a', departmentId: 'd', status: 'Final', version: 2, title: 'Inspection', issuedAt: '2026-01-04', dispatch: { number: 'IR-1', date: '2026-01-04', responseDue: '2026-02-04' } }
    const fixture = () => ({ audits: [{ ...a }], departments: [{ id: 'd', name: 'Department' }], reports: [{ ...r }], findings: [{ ...f }, { ...f, id: 'other', auditId: 'other', title: 'OTHER AUDIT' }, { ...f, id: 'wrong', departmentId: 'other', title: 'OTHER OFFICE' }, { id: 'legacy', auditId: 'a', departmentId: 'd', title: 'Historical', status: 'Closed' }] })

    const data1 = fixture()
    const audit1 = data1.audits[0]
    audit1.closureSnapshot = captureAuditPaperwork(audit1, data1, audit1.closedAt, r)
    data1.findings[0].status = 'Disposed'
    data1.findings[0].title = 'Changed'
    data1.departments[0].name = 'Renamed'
    const frozen = paperworkSource(audit1, data1)
    const latest = paperworkSource(audit1, data1, 'latest', '2026-02-01')
    assert.equal(frozen.findings[0].status, 'Open')
    assert.equal(latest.findings[0].status, 'Disposed')
    assert.equal(frozen.department, 'Department')
    assert.equal(frozen.findings.length, 2)
    assert.equal(frozen.findings[0].replies.length, 1)
    assert.doesNotMatch(JSON.stringify(frozen), /OTHER AUDIT|OTHER OFFICE|PRIVATE DRAFT/)
    assert.equal(publicAudit(audit1, { role: 'coordinator', status: 'Active' }).closureSnapshot, undefined)
    assert.throws(() => paperworkSource(audit1, { ...data1, audits: [] }), /accessible closed audit/)
    assert.throws(() => paperworkSource(audit1, { ...data1, audits: [{ ...audit1, issuedReportVersion: 3 }] }), /does not match/)

    const data2 = fixture()
    const legacy = paperworkSource(data2.audits[0], data2, 'closure', '2026-02-01')
    assert.equal(legacy.source, 'historical')
    for (const kind of ['completion', 'detailed', 'objections', 'pending', 'atr', 'atr-blank', 'recovery', 'forwarding']) {
      const blocks = auditPaperworkBlocks(kind, legacy, 'both')
      assert.match(JSON.stringify(blocks), /Historical closure/)
      assert.doesNotMatch(JSON.stringify(blocks), /OTHER AUDIT|OTHER OFFICE|PRIVATE DRAFT/)
      assert.ok(buildDocx(blocks).size > 1000)
    }
    assert.doesNotMatch(JSON.stringify(auditPaperworkBlocks('atr-blank', legacy)), /Recorded reply/)
    assert.match(JSON.stringify(auditPaperworkBlocks('atr', legacy)), /Recorded reply/)
    assert.match(JSON.stringify(auditPaperworkBlocks('recovery', legacy)), /"60.00","10.00","0.00","0.00","50.00"/)
    assert.throws(() => auditPaperworkBlocks('forwarding', { ...legacy, report: null }), /dispatch/)
    assert.throws(() => auditPaperworkBlocks('completion', { ...legacy, source: 'latest' }), /closure source/)

    const actor = { id: 'office', role: 'coordinator', status: 'Active', departmentId: 'd', officeId: 'u' }
    const data3 = fixture()
    const audit3 = data3.audits[0]
    Object.assign(audit3, { unitId: 'u', status: 'Completed', closureSnapshot: { private: 'INTERNAL SNAPSHOT' } })
    data3.departments[0].units = [{ id: 'u' }]
    Object.assign(data3.reports[0], { officialInspection: true, dispatch: { ...r.dispatch, recipientIds: [actor.id] }, snapshot: { version: 1, inputs: { findings: [{ id: 'f', part: 'II(A)', officialNumber: 'A-1', title: 'Frozen finding', recommendation: 'Furnish records' }] } } })
    Object.assign(data3.findings[0], { unitId: 'u', recipientIds: [actor.id], issuedReportId: 'r', issuedReportVersion: 2, correctiveActions: [{ title: 'PRIVATE TASK' }] })
    const s = officeAtrSource(audit3, data3, actor, 'r')
    assert.equal(s.findings.length, 1)
    assert.equal(s.findings[0].title, 'Frozen finding')
    assert.doesNotMatch(JSON.stringify(s), /PRIVATE DRAFT|PRIVATE TASK|INTERNAL SNAPSHOT|OTHER AUDIT/)
    assert.match(JSON.stringify(auditPaperworkBlocks('atr', s)), /Recorded reply/)
    assert.doesNotMatch(JSON.stringify(auditPaperworkBlocks('atr-blank', s)), /Recorded reply/)
    assert.throws(() => auditPaperworkBlocks('completion', s), /source required/)
    assert.equal(officeAtrReports(audit3, data3, { ...actor, officeId: 'wrong' }).length, 0)
    assert.throws(() => officeAtrSource(audit3, data3, { ...actor, id: 'other' }, 'r'), /released report/)
    assert.throws(() => officeAtrSource(audit3, data3, { ...actor, departmentId: 'other' }, 'r'), /released report/)

    const data4 = fixture()
    const audit4 = data4.audits[0]
    audit4.evidence = [{ id: 'e', name: 'Voucher', pageReference: '12', classification: 'Internal', paraIds: ['f'], location: { latitude: 1 } }, { id: 'x', name: 'RESTRICTED', classification: 'Restricted' }]
    audit4.closureSnapshot = captureAuditPaperwork(audit4, data4, audit4.closedAt, r)
    const evSrc = paperworkSource(audit4, data4)
    assert.match(JSON.stringify(auditPaperworkBlocks('evidence-index', evSrc)), /Voucher/)
    assert.doesNotMatch(JSON.stringify(evSrc), /RESTRICTED|latitude/)
    const histNoEv = { ...evSrc }
    delete histNoEv.evidenceIndex
    assert.match(JSON.stringify(auditPaperworkBlocks('evidence-index', histNoEv)), /not captured/)
    assert.equal(publicAudit(audit4, { id: 'unassigned', role: 'senior', status: 'Active' }).closureSnapshot.evidenceIndex.length, 0)

    const aDoc = { id: 'a', code: 'A1', departmentId: 'd', assignmentOrder: { reference: 'ORD1', issuedAt: '2026-01-01', participants: [{ name: 'Auditor', role: 'Lead' }] } }
    const reqDoc = { id: 'q', auditId: 'a', departmentId: 'd', items: [{ name: 'Vouchers', status: 'Pending' }] }
    const dispDoc = { issuedAt: '2026-01-01', officialNumber: 'A1', status: 'Open', dispositionHistory: [{ type: 'Disposed', reference: 'MIN1' }, { type: 'Reopened', reference: 'REOPEN1' }] }
    const corrDoc = { reference: 'L1', dispatchedAt: '2026-01-01', body: 'Recorded letter', attachments: [{ name: 'copy.pdf', id: 'private-file' }] }
    for (const blocks of [assignmentWord(aDoc), requisitionWord(aDoc, reqDoc), disposalWord(dispDoc), correspondenceWord(corrDoc)]) assert.ok(buildDocx(blocks).size > 1000)
    assert.throws(() => assignmentWord({}), /order required/)
    assert.throws(() => requisitionWord(aDoc, { ...reqDoc, auditId: 'other' }), /Matching/)
    assert.throws(() => disposalWord({ issuedAt: 'x' }), /history required/)
    assert.throws(() => correspondenceWord({ reference: 'L1' }), /dispatched/)
    assert.match(JSON.stringify(disposalWord(dispDoc)), /REOPEN1/)
    assert.doesNotMatch(JSON.stringify(correspondenceWord(corrDoc)), /private-file/)
  })

  test('record requisitions retain receipt versions and respect live office posting', () => {
    const lead = { id: 'l', role: 'senior', name: 'Lead', status: 'Active' }
    const office = { id: 'o', role: 'coordinator', departmentId: 'd', officeId: 'unit', status: 'Active' }
    const other = { ...office, id: 'other', officeId: 'outside' }
    const audit = { id: 'a', departmentId: 'd', unitId: 'unit', leadAuditorId: 'l', status: 'In Progress' }
    const rows = { users: [lead, office, other], audits: [audit], departments: [{ id: 'd', units: [{ id: 'unit' }] }], rolePermissions: [] }

    let r = requestCommand(null, { id: 'r', auditId: 'a', action: 'save', revision: 0, period: 'FY', authority: 'Order', deadline: '2026-12-30', itemsText: 'Ledger\nCashbook', recipientIds: ['o'] }, rows, lead)
    assert.equal(requestVisible(r, office, [audit]), false)
    r = requestCommand(r, { action: 'dispatch', revision: r.revision }, rows, lead)
    assert.equal(requestVisible(r, other, [audit]), false)
    assert.equal(requestVisible(r, office, [audit], rows), true)
    assert.equal(requestVisible(r, { ...office, officeId: 'outside' }, [audit], rows), false)
    assert.throws(() => requestCommand(r, { action: 'extend', revision: r.revision, deadline: '2027-01-01', remarks: 'Extension' }, rows, { ...lead, id: 'stranger' }), /later deadline/)
    assert.throws(() => requestCommand(r, { action: 'dispatch', revision: r.revision }, rows, lead), /dispatchable/)

    const id = r.items[0].id
    const supply = { action: 'supply', revision: r.revision, itemId: id, remarks: 'First', files: [{ id: 'f1', name: 'ledger.pdf' }] }
    assert.throws(() => requestCommand(r, supply, rows, other), /authorized/)
    r = requestCommand(r, supply, rows, office)
    r = requestCommand(r, { action: 'submit', revision: r.revision, itemId: id }, rows, office)
    r = requestCommand(r, { action: 'correct', revision: r.revision, itemId: id, remarks: 'Missing pages' }, rows, lead)
    r = requestCommand(r, { ...supply, revision: r.revision, files: [{ id: 'f2', name: 'ledger2.pdf' }] }, rows, office)
    assert.equal(r.items[0].receipts.length, 2)
    r = requestCommand(r, { action: 'submit', revision: r.revision, itemId: id }, rows, office)
    r = requestCommand(r, { action: 'accept', revision: r.revision, itemId: id, remarks: 'Complete' }, rows, lead)
    assert.equal(r.status, 'Partially supplied')
  })
})

describe('Evidence Files, Provenance, Sharing & Document Rules', () => {
  const initial = { id: 'ev1', name: 'Voucher', fileId: 'original', size: 12, type: 'text/plain', uploadedBy: 'Auditor', uploadedAt: '2026-01-01', description: 'Original notes', location: { latitude: 26, longitude: 80 } }
  const actor = { id: 'u1', name: 'Officer' }
  const file = { name: 'voucher.pdf', size: 30, type: 'application/pdf' }
  const now = '2026-12-02'

  test('re-upload versioning preserves originals, handles missing files, and supports multi-attachment histories', () => {
    const result = reuploadEvidence(initial, initial, file, actor, 'new', '  corrected copy  ', ['original'], now)
    assert.deepEqual(evidenceFileIds(result), ['new', 'original'])
    assert.equal(result.name, initial.name)
    assert.deepEqual(result.location, initial.location)
    assert.equal(result.remark, 'corrected copy')
    assert.equal(result.versions[1].v, 2)
    assert.ok(fileReferenced('original', [], [{ evidence: [result] }]))
    assert.throws(() => reuploadEvidence(result, initial, file, actor, 'other', 'remark', [], now), /changed/)
    assert.throws(() => reuploadEvidence(initial, initial, file, actor, 'other', ' ', [], now), /remark/)
    assert.throws(() => reuploadEvidence(null, initial, file, actor, 'other', 'remark', [], now), /changed/)

    const missing = reuploadEvidence(initial, initial, file, actor, 'new', 'Original missing', [], now)
    assert.deepEqual(evidenceFileIds(missing), ['new'])
    assert.deepEqual(missing.versions[0], { ...evidenceVersions(initial)[0], fileId: null, missingFileId: 'original', missing: true })
    const third = reuploadEvidence(missing, missing, file, actor, 'third', 'New copy', ['new'], now)
    assert.equal(third.versions.length, 3)
    assert.deepEqual(evidenceFileIds(third), ['third', 'new'])

    const note = { id: 'note', name: 'Notes', fileId: null, size: 0, versions: [] }
    assert.equal(reuploadEvidence(note, note, file, actor, 'one', 'Added supporting file', [], now).versions[0].v, 1)

    const old = evidenceAttachments(initial)[0]
    const extra = makeEvidenceAttachment(file, actor, 'att2', 'file2', null, now)
    const group = appendEvidenceAttachments(initial, [extra])
    assert.equal(group.attachments.length, 2)
    assert.equal(group.fileId, undefined)
    const replaced = changeEvidenceAttachment(group, old, (a) => reuploadEvidence(a, old, file, actor, 'file3', 'New copy', ['original', 'file2'], now))
    assert.deepEqual(attachmentFileIds(replaced.attachments[0]), ['file3', 'original'])
    assert.throws(() => changeEvidenceAttachment(replaced, old, () => null), /changed/)
    const removed = changeEvidenceAttachment(replaced, extra, () => null)
    assert.deepEqual(evidenceFileIds(removed), ['file3', 'original'])
    assert.ok(!fileReferenced('file2', [], [{ evidence: [removed] }]))
  })

  test('evidence hashing, consent, frozen provenance, multi-para links, and restricted visibility', async () => {
    const x = await sha256Blob(new Blob(['original']))
    const y = await sha256Blob(new Blob(['replacement']))
    assert.match(x, /^[a-f0-9]{64}$/)
    assert.notEqual(x, y)
    assert.equal(x, await sha256Blob(new Blob(['original'])))
    assert.throws(() => manualLocation('26', '80', false), /consent/)
    assert.equal(manualLocation('26', '80', true).captureMethod, 'Manual entry')

    const rows = { departments: [{ id: 'd', units: [{ id: 'u' }] }], recordRequests: [{ id: 'outside', auditId: 'other' }], findings: [{ id: 'f1', auditId: 'audit', departmentId: 'd' }, { id: 'f2', auditId: 'audit', departmentId: 'd' }, { id: 'x', auditId: 'other', departmentId: 'd' }] }
    const audit = { id: 'audit', departmentId: 'd', unitId: 'u' }
    assert.throws(() => provenanceFields({ requestId: 'outside' }, audit, rows, null, actor), /engagement/)
    assert.throws(() => provenanceFields({ paraIds: ['x'] }, audit, rows, null, actor), /engagement/)

    const fields = provenanceFields({ classification: 'Internal', documentReference: 'Ref', paraIds: ['f1', 'f2', 'f1'], pageReference: '12–14' }, audit, rows, null, actor)
    assert.deepEqual(fields.paraIds, ['f1', 'f2'])
    assert.equal(fields.paraId, 'f1')
    assert.deepEqual(evidenceParaIds({ paraId: 'legacy' }), ['legacy'])

    const first = makeEvidenceAttachment({ name: 'a.txt', size: 1, type: 'text/plain' }, actor, 'att', 'file', null, '2026-12-01', '', 'a'.repeat(64))
    const e = { id: 'e', name: 'Voucher', location: { latitude: 26 }, attachments: [first], ...fields }
    const restricted = { ...e, id: 'restricted', name: 'RESTRICTED NAME', classification: 'Restricted' }
    audit.evidence = [e, restricted]
    assert.equal(hasMatchingEvidenceBytes(audit, [{ attachment: first }]), true)
    const index = evidenceIndex(audit)
    assert.equal(index.length, 1)
    assert.equal(index[0].pageReference, '12–14')
    assert.doesNotMatch(JSON.stringify(index), /latitude|RESTRICTED NAME/)

    audit.evidenceFreezeHistory = evidenceFreeze(audit, '2026-12-01')
    const replacement = reuploadEvidence(first, first, { name: 'a2.txt', size: 2, type: 'text/plain' }, actor, 'file2', 'Revised', ['file'], '2026-12-02', 'b'.repeat(64))
    assert.throws(() => assertEvidenceChanges(audit, []), /returned/)
    assert.doesNotThrow(() => assertEvidenceChanges({ ...audit, evidenceReturned: true }, [{ ...e, attachments: [replacement] }, restricted]))
    assert.throws(() => assertEvidenceChanges({ ...audit, evidenceReturned: true }, [{ ...e, name: 'Changed' }, restricted]), /Frozen metadata/)
    assert.throws(() => assertEvidenceChanges({ ...audit, evidenceReturned: true }, [{ ...e, paraIds: ['f2'] }, restricted]), /Frozen metadata/)
    assert.equal(replacement.versions[1].supersedesFileId, 'file')

    const shareAudit = { leadAuditorId: 'l', team: [{ userId: 'j' }] }
    const priv = { id: 'e', classification: 'Restricted', uploadedById: 'j' }
    assert.equal(evidenceVisible(priv, shareAudit, { id: 'j', role: 'junior', status: 'Active' }), true)
    assert.equal(evidenceVisible(priv, shareAudit, { id: 'x', role: 'senior', status: 'Active' }), false)
    assert.throws(() => assertEvidenceAudience({ ...shareAudit, evidence: [priv] }, [], { id: 'x', role: 'senior', status: 'Active' }))
    assert.equal(evidenceVisible(priv, shareAudit, { id: 'c', role: 'coordinator', status: 'Active' }), false)
  })

  test('document attachment limits, access grants, and revision history', () => {
    assert.doesNotThrow(() => validateAttachment(new Blob([new Uint8Array(1048576)]), 1))
    assert.throws(() => validateAttachment(new Blob([new Uint8Array(1048577)]), 1), /limit/)

    const user = { id: 'u', role: 'senior', status: 'Active', departmentId: 'd' }
    const doc = { ownerId: 'o', departmentId: 'd', accessPolicy: 'restricted', sharedWith: [{ userId: 'u', permission: 'View' }] }
    assert.equal(documentAccess(user, doc), true)
    assert.equal(documentAccess(user, doc, 'edit', () => true), false)
    doc.sharedWith[0].permission = 'Edit'
    assert.equal(documentAccess(user, doc, 'edit', () => true), true)
    doc.sharedWith = []
    assert.equal(documentAccess(user, doc), false)
    delete doc.accessPolicy
    assert.equal(documentAccess(user, doc), true)

    const d = { fileId: 'f1', name: 'a', versions: [{ v: 1, fileId: 'f1' }] }
    const blob = new Blob(['v2'])
    const d2 = appendVersion(d, 'f1', blob, { name: 'A' }, 'f2', '', 'now')
    assert.throws(() => appendVersion(d2, 'f1', blob, { name: 'B' }, 'f3', '', 'now'), /Another revision/)
    const d3 = appendVersion(d2, 'f2', blob, { name: 'B' }, 'f3', '', 'now')
    assert.deepEqual(d3.versions.map((v) => v.v), [1, 2, 3])
    assert.ok(fileReferenced('f1', [d3], []))
    assert.ok(fileReferenced('f4', [], [{ evidence: [{ fileId: 'f4' }] }]))
  })
})

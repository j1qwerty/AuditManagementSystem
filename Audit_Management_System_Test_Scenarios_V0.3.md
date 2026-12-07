# Audit Management System | Test scenarios and client demonstration
Branch V-0.3 | Source baseline accd3536340310aa593bbc1493a9db725799b4c1 | 7 December 2026
This is a source-reviewed demonstration and UAT script, not a signed test execution report. Run against a disposable browser profile or backed-up local workspace. All names, orders, amounts and reference numbers below are illustrative. There are no backend HTTP APIs in this branch. The "API / local operation" column identifies React page commands, exported rule functions and IndexedDB operations, not invented endpoints. A role label alone does not confer authority; use a current reviewed appointment, matching scope and explicit permission. Expected automatic effects must be observed during the live run; they are not evidence of executed tests.
## Demonstration setup and role map
Use the existing Project Guide > Workflows for isolated automated walkthroughs; sign-in orientation is manual. The default seeded password is demo123 unless VITE_DEMO_PASSWORD was changed; never use these demo accounts in production. For connected manual scenarios use the normal sample workspace and verify the active appointment in Profile. Example office: Executive Engineer Office, Minor Irrigation Division, Lucknow; another office: Assistant Engineer Office, Minor Irrigation Subdivision, Lucknow; another department: Horticulture. FY 2026-27; use dates within the programme and the current appointment, or adjust dates to the actual demo date. Sample amount involved INR 10,000, assessed recovery INR 1,000. Use harmless sample PDF/text files and illustrative references DEMO-ORD-01, DEMO-IR-01 and DEMO-RCT-01. Keep audit ID, report version, para numbers and reply versions throughout. Avoid resetting mid-flow. If a reviewed action is unavailable, have the authorized administrator configure the missing role and appointment grant; do not bypass scope checks.

| Role / sample account (v03-...@demo.invalid) | Demonstration responsibility |
| --- | --- |
| System administrator (use configured admin account) | Workspace setup, permissions, users, backup; not automatically a statutory authority or committee member. |
| Audit Director (director) | Independent programme decision, report issue and audit closure; statewide return consolidation. |
| State Internal Auditor (state-forwarder) | Separate reviewed Director-role appointment for independent state forwarding. |
| Chief Audit Officer (cao) | Plan, assign, independently review fieldwork and reports, verify replies/recovery, prepare returns, scoped decisions. |
| Senior Audit Officer / lead (lead) | Assigned engagement start/submit, work papers, requisitions, findings, draft report. |
| Junior Audit Officer (junior) | Acknowledge assignment, assigned fieldwork and evidence. |
| Department Coordinator (ddo / accounts) | Exact-office supplied records, issued report receipt, replies, recovery evidence, ATR. |
| Committee chair (chair) / secretary (secretary) | Named appointments and seats; agenda, proceedings, independent minutes confirmation. |
| Other-office / other-dept | Negative scope tests; do not disclose the first office's records. |
## Local application contract
Routes are hash-router UI paths, not REST APIs. Source paths are relative to client/src: rule functions in lib/, page actions in pages/ or components/, data operations in context/DataContext.jsx and lib/db.js. Commands use guardedRecord / guardedMutation, revision checks and canAccess where implemented; save/remove and updateRecord are used by simpler actions. IndexedDB contains workspace records and files, sessionStorage holds current session, localStorage holds settings and related local state. BroadcastChannel refreshes the same browser workspace across tabs. Notifications, communication logs and email simulation are local. Verify each case with the stated role and an unauthorized role; mark Pass/Fail/Not run in a separate UAT record. A later action is a manual action unless the automatic column says otherwise.
## S01 | Sign-in, session and access
Purpose: establish the correct authority before touching audit records. Setup: existing active demo accounts; compare DDO, lead and administrator.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | Any | Sign In: valid account or demo card | AuthContext; accounts.js | Authenticate locally; open dashboard. | Session stored in sessionStorage; sign-in activity and role navigation updated. No real identity provider. |
| 2 | DDO / lead | Profile: inspect/select appointment; sign out and switch | selectAppointment; resolveActor | Choose an active reviewed appointment; compare scope and duties. Profile also supports local password and display settings. | Effective actor/actions recomputed; navigation and visible data reflect appointment. |
| 3 | Other office | Open prohibited audit or direct internal route; try invalid login | canRoute; visibleWorkspace; assertAccess | Denied or unavailable; no access through a direct link. | Session/permission checks and scope projection; no record mutation. |
Expected: each user sees their permitted workspace only. Invalid/inactive account and expired appointment cannot perform the governed action. SSO is simulated.
Sources: AuthContext.jsx; permissions.js; appointmentRules.js; scopeRules.js; App.jsx. Tests: account-guards, permissions, jurisdiction.
## S02 | Users, appointments, permissions and transfers
Purpose: show authority is appointment-specific. Setup: administrator; illustrative current order, department and office.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | Admin | Users & Roles: add/edit active user, designation and office | Users.jsx; appointmentFields | Create an account with correct organization and posting. | Account persists locally; user directory and pickers refresh. |
| 2 | Admin | Register reviewed appointment, order, dates, role, scope and actions | changeAppointments; postingRules.js | Review/record appointment; amend or end posting as allowed. | Current appointment eligibility recalculated; history retained; out-of-scope grants blocked. |
| 3 | Admin | Roles & Permissions: change an allowed permission; deactivate/reactivate test account | setRolePermissions; validatePermissionEdit | Change role template, then sign in as test user; verify revocation. | Latest role/appointment intersection applied; protected permissions and stale updates checked. |
Expected: role template does not replace explicit current authority. Test stale edit, invalid scope and deactivated account. Restore demo permissions afterwards.
Sources: Users.jsx; AppointmentEditor.jsx; appointmentRules.js; postingRules.js; commandRules.js. Tests: appointmentRules, postingRules, permissions.
## S03 | Departments, offices, directory and system study
Purpose: establish the auditable administrative structure and approved process understanding.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | Admin | Departments & Offices: add/edit active department and registered office | Departments.jsx; changeUnit; officeIdentity | Select district, code/name and office identity; inspect existing directory. | Validates office identity; scoped directory, pickers and histories refresh. |
| 2 | Senior | Department > System study: document as-is/to-be, control gaps, risk and recommendations; submit | changeStudy(save/submit) | Prepare a version for review. | Draft becomes submitted; editor and version history retained. |
| 3 | Independent CAO | Review, return with remarks; senior revises/resubmits; approve | changeStudy(return/approve) | Approved version can be used in audit planning. | Approval and reviewer recorded; planning can reference approved version. |
Expected: not a replacement for government master data. Inactive/other-office records are not eligible; author cannot independently approve their own study.
Sources: Departments.jsx; DepartmentUnits.jsx; SystemStudy.jsx; studyRules.js; officeDirectory.js. Tests: studyRules, officeDirectory.
## S04 | Audit universe and coverage
Purpose: define the eligible entities for a financial year before choosing engagements.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | CAO / scoped planner | Planning > Audit universe: register office auditee and mandate for FY | auditeeFields | Enter entity kind, department, office, eligibility and risk category. | Entity becomes selectable by matching FY/department; invalid FY/scope rejected. |
| 2 | CAO | Freeze coverage with basis/reference | freezeCoverage | Record the eligible universe denominator. | Frozen IDs and count retained; later directory changes do not silently rewrite denominator. |
| 3 | Director | Dashboard/Analytics: coverage and drilldown | coverageStats; officialMetrics.js | Compare frozen denominator against audit stages. | Dated scoped totals; missing denominator shown as N/A, not zero. |
Expected: ineligible entity cannot be used in approved programme; missing denominator is not treated as full coverage.
Sources: AuditUniverse.jsx; universeRules.js; officialMetrics.js. Tests: universeRules, official-metrics.
## S05 | Risk assessment, audit manual and rule references
Purpose: justify selection and attach the correct rule revision, not just a generic question.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | CAO / authorized planner | Planning > Risk & manuals: draft manual, effective dates, checkpoints, order and optional weights | riskManualCommand(manual, save/submit) | Register method-specific manual for review. | Optional six risk-factor weights must total 100%; revision/history recorded. |
| 2 | Independent reviewer | Approve or return; author revises and submits | riskManualCommand(approve/return) | Approve the effective manual with remarks. | Only applicable reviewed manual eligible; draft and superseded versions retained. |
| 3 | Planner / reviewer | Risk assessment: six sourced scores, override reason if needed, submit and independently approve | riskManualCommand(risk); programmeReferences | Record risk rationale for entity; use reviewed formula if available. | Weighted score calculated; without approved formula illustrative; references frozen in plan. |
| 4 | Reference manager / independent reviewer | Rules & Government Orders: register bilingual title, source and applicability; submit and approve | referenceCommand; referenceApplicable | Verify source and review reference; make revision current. | Version lineage preserved; effective date determines valid historical/current clause; no invented statutory authority. |
Expected: reject invalid formula, self-review, unapproved references and out-of-period rule links. Approved manual/checkpoint library is not a statutory approval by itself.
Sources: RiskManualLibrary.jsx; riskManualRules.js; RuleReferences.jsx; referenceRules.js. Tests: riskManualRules, reference-library.
## S06 | Annual programme, amendments and planning calendar
Purpose: convert planned coverage and risk into controlled engagements.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | CAO | Planning > Programme approval: create draft for FY, eligible auditee, type, method, dates, team, rationale, budget | annualPlanCommand(save); planFields | Choose approved study/risk/manual where relevant; record special/surprise order if used. | Validates scope/eligibility and references; draft does not create engagement. |
| 2 | CAO then Director | Submit; independent Director returns with remarks; author revises/resubmits | annualPlanCommand(submit/return) | Review programme before release. | Draft/Returned -> Submitted -> Returned; revision/history stored; no audit created yet. |
| 3 | Director | Approve submitted programme; open Audits and Calendar | annualPlanCommand(approve); nextAuditSequence | Approve with remarks; inspect planned audits. | One planned engagement and unique code per item; references frozen; calendar/resources reflect records. |
| 4 | CAO / Director | Create amendment for an unstarted engagement; submit and approve; inspect schedule | amendmentParent; annualPlanCommand | Change start/duration with reason, same auditee identity. | Approved parent/version and prior schedule retained; started audits cannot be rescheduled by amendment. |
Expected: approval creates engagements only once. Special/surprise order required; surprise visibility remains restricted until authorized release. Manual Annual Plan engagement form is separate from formal programme; see S25.
Sources: Planning.jsx; AnnualProgramme.jsx; annualPlanRules.js; programmeOrders.js; planningRules.js. Tests: annualPlanRules, planningRules, programmeOrders.
## S07 | Teams, assignment order and start of audit
Purpose: allocate named officers and record conflict declarations.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | CAO | Audit Teams: manage reusable active team; audit Overview > Assignment | Teams.jsx; assignmentCommand(issue) | Issue order with lead, members, dates, duties and reference. | Team copied into engagement; conflicts detected; active order/history saved. |
| 2 | Lead and junior | Open assigned audit; each acknowledges order, no conflict or disclosed conflict | assignmentCommand(acknowledge) | Record declarations separately; resolve conflict by permitted order correction. | Acknowledgment attribution saved; start blocked until all acknowledge without unresolved conflict. |
| 3 | Lead | Start fieldwork after programme and order approved; release surprise only by authorized officer when eligible | auditTransition(start); assignmentCommand(release) | Planned/Scheduled becomes In Progress. | Started time/actor and review history recorded; assigned fieldwork enabled; surprise scope stays restricted until release. |
Expected: junior/nonlead cannot start managed audit; overlapping assignment requires authorized reason. Cancel only unstarted active order with reason. Export recorded assignment Word copy, not a new order.
Sources: Teams.jsx; AssignmentOrder.jsx; assignmentRules.js; workflow.js. Tests: assignmentRules, workflow.
## S08 | Requisition and office record submission
Purpose: exchange records with the exact audited office. Setup: registered office with current DDO and active engagement; release surprise first.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | Lead / audit manager | Fieldwork > Requests: create draft with period, deadline, authority, items and named recipients; dispatch | requestCommand(save/dispatch); officeRecipient | Send request for cashbook and voucher register. | Draft -> Open; issued time/history; office recipient can now see request. |
| 2 | DDO / accounts | Open released request; attach sample file, stage reply and submit | requestCommand(supply/submit) | Provide item-wise records with remarks. | Versioned receipt Draft reply -> Supplied; request becomes Partially supplied. |
| 3 | Auditor | Accept correct item, return deficient item; DDO supplies new version; accept all | requestCommand(accept/correct/extend) | Record remarks; extend deadline with reason if needed. | Accepted items counted; Complete only when every item accepted; previous receipts retained. |
Expected: other office cannot view or supply; draft reply is not a submitted receipt. Export actual requisition Word record without changing status.
Sources: RecordRequests.jsx; requestRules.js; scopeRules.js. Tests: requestRules; request-check.
## S09 | Checklist, assignment, rules and work papers
Purpose: demonstrate actual fieldwork and independent quality checks.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | Lead | Fieldwork > Checklist: apply method/library checklist or add task, owner, assignee and due date; link exact rule clause | checklistFields; taskMetadata; linkReference | Assign voucher check to junior. | Checklist metadata and status history; My Tasks derives assigned work. |
| 2 | Junior | Complete item or N/A with reason; submit quality; create and submit work paper | checklistDecision; workpaperFields; transitionWorkpaper | Record evidence/result and submit for review. | Completion author/time, quality revision and work-paper status recorded. |
| 3 | Independent CAO | Return deficient item/work paper; assigned officer corrects and resubmits; review/approve | checklistDecision; transitionWorkpaper | Approve only valid independent work; work paper Submitted -> Reviewed -> Approved. | Quality history; approved item locks against casual edit. |
| 4 | Lead | My Tasks: authorized checklist handover if needed | checklistHandover; taskInbox | Reassign with reason; check new user's task list. | Handover history and derived assignment update; no duplicate task workflow. |
Expected: N/A without reason, own review and incomplete items are rejected. Linked rule snapshots retain exact revision and applicability date.
Sources: AuditDetail.jsx; fieldworkRules.js; workflow.js; referenceRules.js; taskInbox.js. Tests: fieldwork, fieldworkPolicy, reference-library.
## S10 | Evidence, location, sharing and entry/exit meeting notes
Purpose: collect verifiable local files and demonstrate audience restrictions.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | Assigned auditor | Evidence: add multiple sample files, classification, source, page/section, link multiple same-audit paras; capture location with consent or manual coordinates | evidenceAttachments; provenanceFields; sha256Blob; manualLocation | Inspect preview, download and map when coordinates exist. | Hash, version, provenance recorded; duplicate-content warning; attachment stored in files. |
| 2 | Auditor | Replace attachment; inspect versions; remove only eligible record | evidenceFiles.js; assertEvidenceChanges | Demonstrate controlled change while fieldwork editable. | Prior provenance retained; frozen/locked evidence guarded; invalid file/coordinates rejected. |
| 3 | Scoped authority / DDO | Share eligible office-shareable evidence to named office account; view then revoke | shareCommand; sharedEvidence | Office sees only released/explicitly shared eligible records. | Recipient scope revalidated; Restricted/internal material not disclosed. |
| 4 | Lead | Overview: record entry and exit meeting with date, reference, attendees, issues/disagreement and evidence links | recordMeeting; meetingWord | Save actual meeting notes; download Word copy. | Append-only revision history; new closure paperwork includes captured notes. |
Expected: unrelated para, denied location or inaccessible file must not expose data; no live GPS tracking. No file contents exported in metadata-only index.
Sources: AuditDetail.jsx; evidenceProvenance.js; evidenceShareRules.js; auditMeetingNotes.js. Tests: evidenceFiles, evidenceProvenance, evidence-share, auditMeetingNotes.
## S11 | Findings, para classification and audit quality review
Purpose: distinguish draft finding, independent quality approval and issued official para.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | Assigned auditor | Findings & Objections > Findings: raise discrepancy, facts, category, severity, amount, due date, rule and evidence | draftParaFields; assertParaEdit; linkReference | Add example excess payment of INR 10,000 and ordinary record delay. | Draft managed para tied to audit; no official number or office release yet. |
| 2 | Authorized reviewer | Classify Part II(A) serious / II(B) ordinary; validate references | classifyPara; assertOfficialNumbers | Record approved classification before official report. | Classification/revision history; invalid duplicate number or unclassified approval blocked. |
| 3 | Lead | Review > Submit for review | reviewReadiness; auditTransition(submit) | Submit after checklist, evidence and work-paper checks. | In Progress -> Under Review; quality package and evidence freeze captured; fieldwork locks. |
| 4 | Independent CAO | Return with remarks and selected items; lead fixes/resubmits; approve | auditTransition(reject/approve); returnQualityItems | Verify current quality package; approve. | Return -> In Progress; approval -> Completed with timestamp. Not Closed; report still needed. |
Expected: no review with unfinished checklist, unapproved work papers, no evidence (unless approved exception), self-review or modified quality package. Test blocked edit during review.
Sources: AuditDetail.jsx; officialParaRules.js; workflow.js; fieldworkRules.js. Tests: workflow, fieldworkPolicy, official-para.
## S12 | Official inspection report, approval, dispatch and acknowledgement
Purpose: issue an authoritative frozen report and release only matching office records.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | Lead / report creator | Audit Reports or audit Reports: select completed audit, official inspection, template and actual narrative | inspectionContent; reportBody.js; reportProjection.js | Prepare Part I, II(A)/II(B), scope, method, authority, limitations, previous objections, recommendations and annexures. | Draft linked to audit; My Tasks may preselect audit in existing draft modal. |
| 2 | Creator then independent CAO | Submit; reviewer returns with remarks if needed; revise same draft and resubmit; approve | transitionReport; reviseReport; approveInspection | Draft -> In Review -> Approved. | Version/history, reviewer attribution and approved inspection snapshot; all unissued paras must be classified. |
| 3 | Director (different approver) | Issue Final with dispatch reference and explicit 1-365 day response period; select eligible office recipients | transitionReport(Final); issueInspection | Issue official inspection; inspect Part I and classified para narrative. | Frozen report inputs; issued para numbers and due dates; exact recipient release; report/para history. |
| 4 | DDO | Open released report, mark read and explicitly acknowledge receipt | acknowledgeInspection(read/received) | Receipt is separate from simply reading report. | Named timestamps stored; scoped office report/para projection; no audit closure or disposal yet. |
Expected: reject own approval, same approver/issuer, changed para after approval, absent recipient and duplicate original. Corrections use linked corrigendum; original frozen snapshot unchanged. Report template setup is S25.
Sources: Reports.jsx; inspectionRules.js; reportWorkflow.js; reportProjection.js. Tests: reportWorkflow, reportProjection, report-html.
## S13 | Report export, signing and corrigendum
Purpose: prove frozen output and separate signature verification from production trust.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | Authorized report viewer | Final report > print/PDF, Word (.docx), Excel (.xlsx) | reportViewInputs; reportWorkbook.js; exporters.js | Compare report ID, version, totals, sheets and visible narrative. | Final uses frozen snapshot; audience filtering; export does not mutate issued record. |
| 2 | Issuer | Download signing payload; sign with supported RSA DSC token outside app; import certificate and detached signature | signingPayload; verifySignature; attachSignature | Verify signature against exact frozen record. | Cryptographic integrity result; certificate trust/revocation not verified. |
| 3 | Creator / reviewer / issuer | Prepare linked corrigendum if correction needed; repeat independent review and issue | inspectionRules.js; transitionReport | Preserve original report; issue correction separately. | New linked record and history; original issued data remains intact. |
Expected: tampered payload fails verification; required signature or documented unsigned exception must satisfy closure policy. No live DSC trust service or statutory certification.
Sources: ReportSignature.jsx; digitalSignature.js; reportWorkbook.js; DSC_SETUP.md. Tests: digitalSignature, signing-policy, reportWorkbook.
## S14 | Close the audit and generate editable paperwork
Purpose: distinguish completed fieldwork, audit closure and outstanding paras.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | Director / closure authority | Audit Review: choose matching issued approved original report and write closure reason | closureReportReady; closureCommand | Completed -> Closed; cannot close against draft/corrigendum/wrong report. | Closed time/actor, report ID/version and closure snapshot captured. |
| 2 | Authorized internal viewer | Closed audit > Generate audit documents; choose type, language, closure/latest view | paperworkSource; auditPaperworkBlocks | Preview completion/detailed report, objections, pending objections, ATR, recovery or forwarding letter. | Historical reconstruction/latest compliance labeled; frozen closure unchanged. |
| 3 | Authorized internal viewer | Download individual Word or Download all paperwork ZIP | paperworkBundleTypes; auditDocx.js | Open native editable Word copies and matching frozen issued report if present. | No evidence bytes, no new issue or record change; metadata indices omit restricted content. |
Expected: audit can be Closed while issued paras remain outstanding. No audit-reopen action assumed. Legacy records without closure snapshot labeled. Word editing outside app does not alter official record.
Sources: closureRules.js; auditPaperwork.js; auditDocx.js; AuditPaperwork.jsx. Tests: closureTask, auditPaperwork, auditDocx; audit-paperwork-check.
## S15 | Office response, ATR, extension and non-response
Purpose: demonstrate the actual auditee side after report release.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | DDO / accounts | Audit Overview: released report, download blank ATR; Findings: draft reply with reference, owner, action due and evidence | officeAtrSource; replyCommand(draft) | Prepare response to exact issued para; nil reply needs reason. | New reply version in Draft; office visibility limited to issued recipient. |
| 2 | DDO | Submit reply with approval reference; download submitted-replies ATR | replyCommand(submit); officeAtrReports | Submit authorized office response, not audit verification. | Reply submitted; submitted time/actor; draft replies excluded from submitted ATR. |
| 3 | Independent auditor | Verify compliant/partial/non-compliant/returned with reason; office corrects and submits new version | replyCommand(verify) | Record independent result; repeat if further action required. | Current reply/compliance state and history; verification does not dispose para. |
| 4 | DDO then reviewer | Request later due date; grant/deny; on overdue unsubmitted example record non-response | replyCommand(requestExtension/grantExtension/denyExtension/nonResponse) | Reviewer records decision; demonstrate overdue case. | Due date changes only on grant; reason and decision recorded; overdue based on current due date. |
Expected: no self-verification, cross-office reply or invalid extension. Report receipt, reply submission and compliance decision are distinct.
Sources: ParaReply.jsx; OfficeAtr.jsx; replyRules.js; auditPaperwork.js. Tests: para-reply, auditPaperwork.
## S16 | Recoverable amount and recovery ledger
Purpose: distinguish amount involved from verified recovery.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | CAO / authorized reviewer | Finding > Recovery ledger: confirm INR 1,000 recoverable from INR 10,000 involved; order/ref and reason | recoveryCommand(confirm); paise | Record assessment or explicit no-recovery classification. | Amounts stored in integer paise; balance and history derived. |
| 2 | DDO | Submit receipt INR 1,000 with treasury reference, head, date, allocation, file and remarks | recoveryCommand(submit) | Stage recovery evidence for verification. | Pending allocation; duplicate receipt total and over-allocation guards; not counted verified yet. |
| 3 | Independent reviewer | Verify/reject receipt; demonstrate authorized adjustment or independent reversal on separate case | recoveryCommand(verify/reject/adjust/reverse); recoveryTotals | Verify actual amount or record rejection/adjustment reference. | Verified/adjusted/pending/balance recomputed; history retained; reversal reopens financial balance, not automatic para reopening. |
Expected: no over-recovery, shared receipt over-allocation, self-verification, duplicate reversal or disposal with uncleared pending/balance. Local ledger is not treasury integration.
Sources: RecoveryLedger.jsx; recoveryRules.js. Tests: recovery-ledger; paraRules.
## S17 | Corrective tasks, independent compliance cases and reminders
Purpose: avoid duplicated observations and distinguish follow-up from official disposal.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | Authorized auditor | Issued finding > Corrective Actions: add task, owner and due date | correctiveActionCommand(add); assertSeparateFollowup | Add two tasks to same para; do not create duplicate linked observation. | Nested tasks; one official para row in Compliance/My Tasks; historical aliases retained. |
| 2 | Auditor | After verified reply, verify task against current reply version | correctiveActionCommand(verify) | Record verification note; inspect status. | Task verified against reply version; does not set para Disposed or change recovery. |
| 3 | Coordinator / different auditor | Compliance & Follow-up: use separate legacy/external observation; submit action taken and verify with reason | submitComplianceResponse; resolveCompliance; complianceCases.js | Demonstrate compliant/partial/non-compliant independent case. | Local response/verification history; projection separates official para and legacy/independent cases. |
| 4 | Scoped officer | Configure authorized reminder policy; send reminder/escalate; request and independently approve referral if required | policyCommand; prepareOfficialDispatch; referralCommand; commitCommunication | Notify exact office/assigned reviewer; cross-office minimum disclosure only after approved referral. | Local communication log/notifications; eligible automatic reminders when app runs; no automatic statutory escalation/approval. |
Expected: no duplicate official observation, unauthorized referral, same-response verification or hidden office data. Auto scheduler is browser-local; no email delivery claim.
Sources: CorrectiveActions.jsx; Compliance.jsx; correctiveActionRules.js; officialCommunicationRules.js; DataContext.jsx. Tests: corrective-actions, compliance-cases, official-communication.
## S18 | Committee constitution and proceedings
Purpose: demonstrate documented decision authority, not direct para closure.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | Authorized officer | Audit Committees: constitute serious, ordinary or state committee with order, seats, dates, cadence, quorum and policies | constituteCommittee; committeePolicyReady | Name eligible chair and secretary; choose II(A) or II(B). | Current appointment and policy checked; scoped membership stored. |
| 2 | Secretary | Schedule meeting; add eligible issued paras, recommendations and conflicts; publish agenda | scheduleCommitteeMeeting; committeeProceedingCommand(addCase/publish) | Select exact issued case version; disclose recusal. | Frozen/versioned agenda, scoped case packet; incorrect committee/part blocked. |
| 3 | Named officers | Record attendance and decisions; secretary submits minutes; chair returns or confirms independently | committeeProceedingCommand(attendance/decide/submitMinutes/returnMinutes/confirmMinutes) | Record Dispose/Defer/Further evidence etc. with reason and confirmation reference. | Minutes version/history; quorum and conflicts enforced; confirmation alone does not dispose. |
| 4 | Authorized member | Export scoped minutes PDF, Excel or Word; amend minutes if authorized | latestConfirmedMinutes; committeeProceedingCommand(amendMinutes) | Inspect exact version and scope; do not edit issued record via Word. | Prior confirmed minutes retained; eligible disposition choices use current matching version. |
Expected: reject invalid seat, insufficient quorum, self-confirmation and mismatched para version. No legal determination by software.
Sources: Committees.jsx; CommitteeProceedings.jsx; committeeRules.js; committeeProceedings.js. Tests: committee-register, committee-proceedings; committee-check.
## S19 | Official disposal, independent authority and reopening
Purpose: show the legally distinct objection lifecycle after compliance and recovery.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | Scoped reviewed disposer | Finding > Disposition: select current confirmed committee Dispose decision | dispositionReadiness; committeeDisposalChoices | Verify exact report/para revision, current independently compliant reply and confirmed zero balance. | Eligible authority choices computed; blockers explain missing prerequisites. |
| 2 | Disposer then independent approver | Alternative case: request separate legal authority; approve/reject with reference | dispositionCommand(requestAuthority/approveAuthority/rejectAuthority) | Record approval by different current reviewed appointment. | Pending -> Approved/Rejected; fingerprint ties approval to current reply/recovery/version. |
| 3 | Disposer | Record disposal with reason and approved authority; open objection register | dispositionCommand(dispose); objectionRegister | Explicitly dispose only after readiness. | Status Disposed, dated history with reply/recovery/authority; register and dashboard balances update. |
| 4 | Reviewed requester then different approver | Request reopening with reference/reason; approve or reject | dispositionCommand(requestReopen/approveReopen/rejectReopen) | Reopen previously disposed para, then obtain new current verification before re-disposal. | Reopen history and dated register event; prior disposal retained; old verification cannot satisfy new disposal. |
Expected: committee minute alone or compliant reply alone cannot dispose; stale authority, outstanding balance, wrong office or self-approval blocked.
Sources: ParaDisposition.jsx; dispositionRules.js; ObjectionRegister.jsx. Tests: disposition, objection-register.
## S20 | Periodic returns, consolidation and state directives
Purpose: move from individual audits to department and state-level MIS.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | State Director | Periodic Returns: configure April-March monthly/quarterly period, due date and governing ref | returnPeriod; periodCommand | Set approved reporting period. | Valid dates/period ID and revision; scope checked. |
| 2 | CAO / named ordinary committee officer | Prepare department return from dated ledger; optionally record monthly review against confirmed minutes; submit after period closes | returnSnapshot; departmentReturnCommand | Review nil eligibility, unknowns, recovery and para counts; explain exceptions. | Frozen submitted snapshot, late indicator, review history; committee review does not mean Director acceptance. |
| 3 | Independent Director | Accept or return with reference; department corrects and resubmits; consolidate accepted versions only | departmentReturnCommand(accept/return); consolidateReturns; consolidationCommand | Document missing coverage and analysis; submit consolidation. | Accepted snapshots included once; missing/unaccepted departments flagged; stale preview blocked. |
| 4 | State-forwarder, then state authority / department owner | Independently forward; record dispatch; register state directive against confirmed minutes; owner responds; independent review | consolidationCommand; directiveCommand | Forwarded -> Sent to government; directive Pending -> Submitted -> Completed/Returned. | Named forwarding record and directive history; no automatic disposal of underlying paras or real government delivery. |
Expected: no self-acceptance, nil with nonzero ledger, pre-close submission, duplicate accepted version, stale data or unauthorized forwarding.
Sources: Returns.jsx; returnRules.js; consolidationRules.js. Tests: returns, consolidation.
## S21 | Notices, correspondence, messages and task inbox
Purpose: demonstrate administrative communication and role-scoped pending work.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | Admin / Director / CAO with grant | Notices: compose General/Important/Urgent, choose permitted recipients, issue now or schedule | prepareNotice; noticeMutation; deliverNotice | Issue a synthetic notice; edit/cancel only as allowed. | Recipient revalidation; local scheduled delivery while app active; newest visible first. |
| 2 | Recipient / other office | Open full notice, acknowledge; compare unrelated user | noticeProjection; acknowledgeNotice | Read separately from acknowledgment; unauthorized notice hidden. | Read/acknowledgment stored per recipient; notification unread count changes. |
| 3 | Authorized sender / named office recipient | Dispatch official correspondence with attachment; recipient acknowledges/declines with ref | correspondenceCommand; correspondenceVisible | Record actual office letter; download Word copy. | Scoped letter history, receipt/decline; not private group chat or external email delivery. |
| 4 | Audit team | Messages: direct/group; audit Activity discussion; My Tasks: open actionable item | updateRecord; messageParticipant; taskInbox | Send test message, inspect read state and task link. | Participant-only conversation; derived tasks update as underlying records change. |
Expected: no out-of-scope broadcast, delivery to inactive recipient or unauthorized task action. Scheduled notices are not server jobs.
Sources: Notices.jsx; noticeRules.js; correspondenceRules.js; Messages.jsx; taskInbox.js. Tests: noticeScoped, correspondence, communicationRules.
## S22 | Dashboard, objection register and analytics
Purpose: client sees the effect of recorded workflow actions rather than isolated charts.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | Director / CAO / DDO | Dashboard: open KPI, pending work and official metric drilldown | officialMetrics.js; taskInbox; visibleWorkspace | Compare active audits, overdue, verified compliance and recovery by role. | Scope filters applied; drilldown links to matching contributing records. |
| 2 | Officer | Audit Objection Register: date range, office/FY, part, age, current severity/recovery; export CSV | objectionRegisterRows; objectionRegister | Reconcile opening + issued + reopened - disposed = closing. | Dated event calculation, matching rows; legacy exclusions labeled. |
| 3 | Director | Analytics & MIS: trends, risk matrix, flagged payments; filter and inspect | officialMetrics.js; ai.js | View governed metrics and advisory anomaly suggestions. | Missing denominator N/A; legacy/unclassified separate; risk/flag suggestions are not adjudicated findings. |
Expected: close audit does not remove outstanding para from register; verified recovery not equal raw amount involved. Export and dashboard scope must match.
Sources: Dashboard.jsx; Analytics.jsx; ObjectionRegister.jsx; officialMetrics.js. Tests: official-metrics, objection-register; dashboard-check.
## S23 | Transactions, pre/post audit and flagged payments
Purpose: show local financial screening without claiming bank/PFMS integration.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | Admin | Settings > Developer: import synthetic JSON transaction feed | parseTransactionFeed; importTransactionFeed; prepareTransactionFeed | Import valid department/reference/vendor/amount/date; reject malformed or duplicate records per validation. | Valid records stored locally; activity logged; no live system connection. |
| 2 | CAO / auditor | Analytics > Flagged Payments: inspect alerts and record authorized remarks | ai.js; Analytics.jsx | Review suspicious duplicate or unusual payment candidate. | Rule-based/advisory flags; not proof of irregularity or payment block. |
| 3 | Planner | Planning: compare Pre-audit and Post-audit method | auditMode; methodChecklist; planningContext | Choose relevant control checkpoints and planning scope. | Method-specific checklist suggestions/context; no actual payment authorization executed. |
Expected: invalid input does not import; approved payment/financial integration not implemented. Keep financial samples fictional.
Sources: transactionFeed.js; TransactionFeedPanel.jsx; tenderRules.js; Analytics.jsx. Tests: transactionFeed, tenderRules, tenderIntegration.
## S24 | Repository, retention, backup, history and isolated demos
Purpose: demonstrate data controls and prototype operating boundaries.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | Authorized document owner | Document Repository: upload file, metadata, physical location; share View/Edit, add version, preview/download | documentAccess; appendVersion; fileReferenced; readFile | Show prior and current versions; compare unauthorized account. | Scoped local file access; version linkage; protected/referenced records not casually deleted. |
| 2 | Admin / authorized officer | Retention register: designate policy/reference; archive eligible final record, restore | retentionCommand; retentionProtected | Demonstrate retained record without destroying history. | Revision and retention history retained; eligible state and approved policy checked. |
| 3 | Admin | Activity Log; Settings > Data: export backup, validate restore on disposable profile, inspect offline and simulated integrations | buildWorkspaceBackup; parseWorkspaceBackup; idb.applyBackup | Inspect activity, communication and login records; backup attachments and data before reseed. | Restore validates schema/references; same-browser synchronization; cached offline shell after successful load. |
| 4 | Presenter | Project Guide > Workflows: Demo / Demo all, pause/resume/stop; compare normal workspace | demoRunner.js; demoSteps.js; WorkflowDemo.jsx | Run existing automated controls in isolated sample workspace. | Separate database/session/channel protects normal records; sign-in orientation remains manual. |
Expected: invalid backup rejected without destructive partial restore; retained records cannot be deleted; no backend APIs, production identity, trusted DSC, cross-device sync or real email/finance delivery. Use reseed only after backup and confirmation.
Sources: Documents.jsx; documentRules.js; retentionRegistry.js; backup.js; db.js; demoRunner.js. Tests: backup-files, restore, retention-migration, workflow-demos; offline-check.
## S25 | Direct planning and reusable templates
Purpose: demonstrate existing convenience features separately from formal programme approval and issued snapshots.

| Step | Role | Page / action | API / local operation | What happens | Automatic system actions |
| --- | --- | --- | --- | --- | --- |
| 1 | CAO / planner | Planning > Annual Plan: create a standalone audit, choose method, lead/team, period, duration and budget | planFields; nextAuditSequence; guardedRecord | Show audit registry, month/year calendar and resources; edit or remove eligible unstarted sample only. | Unique code, dates and audit record created; calendar/workload projections update. This is not annual programme approval. |
| 2 | Lead | Audit Fieldwork > Checklist: save current checklist as reusable template; apply standard/custom template to eligible audit | AuditDetail.jsx ChecklistTab; guardedRecord(checklistTemplates) | Use existing library rather than recreating questions; compare method-specific defaults. | Template copies items; managed existing checklist cannot be destructively replaced; scope/field lead validated. |
| 3 | CAO with report.template | Audit Reports > Templates: create/edit format, audience, sections and signature policy; preview | Reports.jsx; guardedRecord(templates); reportAudience | Prepare reusable report format; generate draft using S12 workflow. | Template edits affect eligible live drafts, not frozen issued snapshots; deletion blocked when unsnapshotted reports depend on template. |
Expected: templates are reusable working formats, not independent statutory approval. No approval bypass for a managed programme. No arbitrary DOCX designer or template upload implemented.
Sources: Planning.jsx; AuditDetail.jsx; Reports.jsx; planningRules.js; tenderRules.js; reportProjection.js. Tests: planningRules, fieldworkPolicy, reportWorkflow, reportProjection.
## Final UAT coverage and handoff
Run S01-S07 first, then S08-S14 on one engagement and S15-S19 on its released paras. Use a second issued para for negative/alternative recovery and committee cases; use a previously closed period for S20. S21-S25 can run on separate sample records. Record actual user and appointment, audit ID, report version, para, input, expected/actual status, evidence screenshot or export, Pass/Fail/Not run, tester and date for every scenario. Recheck current role and store records after each step. No tests were executed solely by authoring this document; source-reviewed coverage is not production or statutory acceptance.
Coverage map: A authorization S01-S02; B directory/universe/study S03-S04; C risk/programme/assignment/requisition S05-S08; D fieldwork/evidence/inspection/closure S09-S14; E classification/reply/recovery/committee/disposal/follow-up S11,S15-S19; F return/consolidation/metrics/notice/tasks/reference/retention/demo S05,S20-S25. All current App.jsx route groups represented; no API endpoint inventory exists. Cross-cutting production items and intentionally deferred enhancements remain in V0.3_VERIFICATION_CHECKLIST.md and UP_INTERNAL_AUDIT_RESEARCH.md.
## Appendix | Application routes and local stores
The following is a code-facing operation map, not a REST contract. Store writes are browser-local. The UI does not expose a backend API.

| Routes / UI entry | Scenario coverage | Primary stores or state |
| --- | --- | --- |
| /login, /profile, /users | S01-S02 | users, rolePermissions, loginEvents, sessionStorage |
| /departments, /department/:id, /department/:id/study, /teams | S03, S07 | departments (units and studies), teams, users |
| /planning | S04-S07, S23, S25 | auditees, coverageSnapshots, annualPlans, riskAssessments, auditManuals, audits, workspaceMeta |
| /audits, /audit/:id | S07-S15, S25 | audits (assignment, checklist, work papers, evidence, meeting notes, quality/closure), checklistTemplates, recordRequests, files, findings |
| /rules | S05, S09, S11 | ruleReferences (reviewed revisions, clause snapshots linked in records) |
| /findings, /objections, /compliance | S11, S15-S19, S22 | findings (issued paras, replies, recovery, corrective tasks, disposition), observations (independent/legacy), commsLogs |
| /reports | S12-S14, S25 | reports, templates, findings, files (linked sources); frozen snapshots |
| /committees, /returns | S18-S20 | committees, committeeMeetings, returnPeriods, departmentReturns, returnConsolidations, returnDirectives |
| /dashboard, /analytics, /inbox | S04, S09, S17, S20-S23 | derived scoped workspace, audits, findings, observations, reports, transactions; correspondence in inbox |
| /notices, /notices/:id, /messages | S21 | notices, notifications, messages, correspondence, emailOutbox, commsLogs |
| /documents, /activity, /settings, /guide | S24 | documents, files, retentionRecords, activity, loginEvents, integrations, localStorage; backup covers all stores |
The common write boundary is DataContext.save/updateRecord/guardedRecord/remove; guardedRecord calls the scoped IndexedDB transaction and liveCommandActor, with command-specific validation, optional activity/notifications and refreshed stores. The file reader rechecks access. idb.snapshot and backup/restore are administrative local operations. No HTTP request or external system acknowledgment is implied. Source: App.jsx, context/AuthContext.jsx, context/DataContext.jsx, lib/db.js, lib/permissions.js and lib/scopeRules.js. For the detailed role-flow commands and negative tests see S01-S25.

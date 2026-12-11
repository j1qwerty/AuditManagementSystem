# Audit Management System: project guide

V-0.3 | For connected role-flow tests see [test scenarios](../Audit_Management_System_Test_Scenarios_V0.3.md) and [Word manual](../Audit_Management_System_Test_Scenarios_V0.3.docx).

## Contents

- Getting Started
- Auditing
- Reporting & MIS
- Workspace
- Administration
- V-0.3 reviewed audit workflows
- Client demonstration and role handoffs
- Roles
- Workflows

## Getting Started

### Sign In

Demo email/password and one-click role cards. Office SSO is simulated; sessions, sign-in history and role access are stored in the browser, not authenticated against a production identity provider.

### Dashboard

Role-aware landing page: KPI cards (active audits, open findings, overdue compliance, compliance rate, flagged payments), clickable charts (audit status, findings severity, workspace activity, department risk) and tables (my assignments, deadlines, pending approvals, recent activity). Every card and chart navigates to its module with filters applied.

### Global Back Button

The arrow at the left of the topbar walks back through your real visit order across the whole app — page to page, not just within one feature. Repeated clicks keep stepping back; the tooltip always shows where the next click will take you.

### My Profile

Personal details, avatar colour, password change, your recent activity and sign-in history.

### Project Guide and demos

Open Workflows, select Demo or Demo all workflows. A separate sample workspace plays real controls, highlights each step and supports Pause, Resume and Stop. Sign-in orientation is manual. The sample database, session and broadcast channel are separate from the live browser workspace. Use the written workflow and exported guide for manual practice.

### Prototype and offline use

This is a frontend-only prototype. Data and attachments are stored in this browser profile. After a successful online production load, the cached app shell can open offline; data is not shared across devices. Use backups before reset. External identity, email, financial systems, certificate trust and production records rules require separate implementation and approval; detached report signatures can be verified locally.

## Auditing

### Audit Planning

Annual Plan: create/edit/remove audits directly or load from a reusable Audit Template, set frequency (One-time, Monthly, Quarterly, Yearly, or Custom every N months/years), optionally configure a Periodic Return, assign lead/team, dates and budget, and automatically dispatch an Audit Intimation Notice to the concerned department. Audit Universe & Templates: register simplified auditees and reusable audit templates (without dates or budget) with one-click Plan Audit. Calendar: month and year views with audit links; Risk Assessment: advisory factor scores and recalculation; Resources: workload, coverage and budget.

### Audits

The engagement registry: search, filter by status/type/department, sort any column, CSV export. Click any row to open the audit workspace.

### Audit Workspace (core)

Overview (with Audit Intimation Notice banner, automated & manual reminders, notice history, and department read receipts); Fieldwork (Checklist, Requests and Work Papers); Evidence (multiple attachments, preview, download, provenance and replacement history); Findings & Objections (Findings and Corrective Actions); Review; Reports (full inline report preview, editing, review/approval, signing, exports, and paperwork); Activity (discussion). Fieldwork is locked during review and after approval. Office audiences see released records only. Evidence can link several findings and record page/section references.

### Findings & Objections

Scoped findings with severity, category, due date, para and reference, departmental responses, status remarks, and recoveries recorded against a receipt/treasury reference. Reminders are logged. Record recovery before resolution or closure. The existing detail modal opens linked evidence and the parent audit. Official tasks use the current verified reply, not a second disposal workflow.

### Audit Objection Register

Separate dated register of issued official paras with opening, issued, reopened, disposed and closing counts. Filter by period and permitted metadata, drill into contributing paras and export CSV. Historical legacy closures are excluded from official ledger calculations.

### Individual audit paperwork

Open a closed audit and choose Generate audit documents. Preview and download editable DOCX completion report, detailed report, objection and pending-objection statements, action taken report and blank departmental response, recovery statement or forwarding letter. An existing closure snapshot is frozen; legacy reconstruction and latest compliance are labeled separately. The text is not a statutory opinion or signed report; officers complete missing narrative and use approved departmental formats. Evidence and working-paper indices are also available. Download all paperwork (.zip) packages applicable editable DOCX files from closure records (or labeled historical reconstruction), including the matching frozen issued report if available, never raw evidence.

### Compliance & Follow-up

Open, Escalated, Resolved, All and Communication Log. Department coordinators submit action-taken responses and optional evidence references. A different authorised officer records a verified compliant, partially compliant or non-compliant position with remarks and optional decision reference. Administrative closure is not automatically compliance. Reminder and escalation recipients and history are recorded locally. The register projects each official issued para once, alongside independent cases; historical aliases remain stored. Office audit Overview offers a blank or submitted-replies ATR in Word for the exact released report.

## Reporting & MIS

### Analytics & MIS

Overview, Trends & Projection, Risk Matrix, Flagged Payments. Review rule-based anomaly alerts with remarks; they are not proof of irregularity. Verified compliance metrics use recorded outcomes, not closure alone. Imported transactions remain local.

### Audit Reports

Templates and report registry, also available inline inside every Audit Workspace → Reports tab with full feature parity. Generate Draft, revise the title/summary with version history, inspect using the expanded and full-screen report preview, send for review, return for correction or approve independently, then issue by a different authorised officer. Final snapshots retain issued content. The issuing officer can download a signing payload, sign with an RSA DSC token using PKCS#11, import the public certificate and detached signature, and verify the signature against the frozen record. Exports include print/PDF, editable Word (.docx) and structured Excel (.xlsx). Close an approved audit by selecting its matching issued report.

## Workspace

### Departments & Offices

Audit universe: administrator manages departments and units, including active/inactive status; users view permitted profiles and audit history. System study & analysis records as-is/to-be process, control gaps, risk, recommendations and integration references. Draft, submit, return, revise and independently approve studies for planning.

### Audit Teams

Create, edit, deactivate and delete reusable audit teams. Leads and members are picked with the people picker (search + role filters); active teams can be loaded directly when planning an audit.

### Document Repository

Scoped record repository with actual file attachments, preview/download, version history, and per-person View/Edit access. Record/file reference, physical location, retain-until or permanent retention support approved records policy. Archive/restore preserves versions; protected records cannot be deleted. Back up browser data in Settings.

### Messages

Internal messaging with Direct and Group conversations. Tabs: All / Direct / Groups. The header shows exactly who you are talking to (with roles), groups are marked with stacked avatars. New conversations use the people picker with search and role/department filters.

## Administration

### Users & Roles

Users tab: add, edit, deactivate and delete accounts, reset passwords, filter by role/status/department. Roles & Permissions tab: pick any role and grant or revoke each fine-grained permission with a switch — changes apply instantly across the app (including who may send reminders or escalate).

### Activity Log

Every tracked action with quick filter chips (audits, findings, documents, messages, users, system), user and date filters, and grouped-by-day display. The Reminders & Escalations tab is the full communication log — every manual and automatic reminder and escalation, with sender, recipients, remark and click-through to the audit or compliance page. The Login History & Sessions tab lists sign-ins with result, method, IP address, browser, OS and device.

### Settings

General, Notifications, Data (backup including attachments, restore validation and reset), Developer (simulated SSO/email, environment and local JSON transaction feed import). Transaction import validates department, reference, vendor, amount and date; no live PFMS, eOffice, Kosh or DDO connection.

## V-0.3 reviewed audit workflows

### Appointments and jurisdiction

Users & Roles: register reviewed appointment order, functional role, validity, scope and explicit actions. Switch current appointment in Profile. Role templates and designation alone do not grant a reviewed action. A technical administrator is not a committee member or statutory authority.

### Audit Universe, templates and scheduling

Planning: maintain simplified auditees and reusable audit templates (pre-filling department, type, objectives, scope, frequency, and team without dates or budget). Launch Plan New Audit from any template or directly, set recurrence (One-time, Monthly, Quarterly, Yearly, or Custom), and optionally attach a Periodic Return. Creating an audit automatically dispatches an Audit Intimation Notice with 4 scheduled reminder milestones (+1 day after creation, 1 week before start, 1 day before start, and day of audit).

### Fieldwork and official inspection

Audit workspace: Audit Intimation Notice banner at the top of Overview (with automated reminders, manual resend/remind, history, and department Mark as Read receipts), exact-office requisitions, assigned checklist/work paper quality review, evidence classification and version provenance; review and issue a frozen official inspection report inline from Reports. Closed audit and outstanding para are separate. Assignment and requisition notes can be exported in Word from their own screens.

### Official para lifecycle

Findings: II(A)/II(B) classification, submitted replies, independent verification, extension and recovery ledger. Approved legal authority, compliant reply and cleared recovery are required before disposal. Reopen via separate request and approval. Objection bank uses dated history. Individual corrective tasks are stored on issued paras and verified against their official reply, without closing the para. Existing legacy and independent compliance cases remain available.

### Audit Committees

Maintain departmental (Part II(A) and Part II(B)) and state oversight committee constitutions against governing orders, chair, member secretary, and members. System Administrators, Audit Directors, and Chief Audit Officers can register, edit, and delete committees; other roles have read-only access.

### Periodic Returns

Assign periodic returns directly from Periodic Returns (+ Assign Return) or automatically while planning an audit, configure FY periods and deadlines, prepare dated department returns, submit frozen versions, and accept or return independently. Directorate consolidation uses accepted versions only and shows missing coverage.

### Official metrics

Dashboard and Analytics show dated fieldwork, issue, closure, disposition, compliance, recovery and coverage with matching drilldown. Missing denominator is N/A. Legacy and unclassified rows are separate. Existing risk and anomaly suggestions are advisory.

### Notices and follow-up

All notices opens by default, showing only notices visible to the signed-in account, newest first. Audit Intimation Notices are dispatched automatically on audit creation, trigger automated reminders (+1d created, -7d start, -1d start, audit day), support manual resend/remind with history, and track per-user read receipts when concerned department users click Mark Notice as Read.

### My Tasks and correspondence

Derived pending work and due dates link to source actions. Checklist handover requires lead authority and history. Dispatch official letters to named current office appointments, upload attachments and record explicit receipt or decline. Private messages are separate. Report preparation and authorized closure tasks link directly to the audit Reports/Review tabs. Recorded dispatched correspondence has a Word copy.

### Rules & Government Orders

Register Hindi/English titles, source URL or local file, order and effective dates, applicable type and department. Independent source review precedes linking a revision to a checklist or para. Superseded revisions remain available; issued reports retain exact references. Link multiple exact clauses by applicable transaction date, including reviewed historical revisions where the recorded effective dates establish applicability. Preview source files and follow predecessor/successor links.

### Workspace reference data

The full UP directory, original starter records and reviewed workflow accounts load automatically. Settings > Developer > Reseed data replaces all local data after confirmation; download a backup first. Existing recognized starter workspaces receive an additive upgrade. Accounts use v03-<role>@demo.invalid and the configured password. Enable explicit role and appointment grants for newly governed actions in the normal workspace; isolated workflow demonstrations have illustrative grants preconfigured.

### Backup and retention

Settings > Data: current backups include schema revision and all stores/files; older v1 backups default only known newer stores. Preview counts before replacing. Record approved retention policies and archive designations without changing issued records. No automatic destruction. Complete manual verification using V0.3_VERIFICATION_CHECKLIST.md. New multiple rule links, audit templates, corrective actions, evidence links and frozen closure identity are validated on restore without destructive migration.

## Client demonstration and role handoffs

### Scenario-based test manual

Read Audit_Management_System_Test_Scenarios_V0.3.docx for connected manual scenarios and the local operation/store index. Run in a disposable or backed-up browser workspace; record actual results separately. The app is frontend-only: routes are page navigation, not REST APIs.

### From universe & templates to engagement

Register a simplified auditee in Audit Universe & Templates, create a reusable audit template (everything except dates and budget), then click Plan Audit to pre-fill the planning form, enter dates, budget, frequency, and optional periodic return, and save. An Audit Intimation Notice is dispatched automatically to the department.

### From fieldwork to official release

Assigned officers prepare and independently review checklist and work papers; lead submits a frozen quality package. Independent review returns it for correction or marks the audit Completed. The report has its own Draft, In Review, Approved and Final states and can be previewed (including full-screen) and processed inline inside Audit Detail → Reports or in Audit Reports.

### From office reply to para disposal

The exact office submits a versioned reply and receipt evidence; an independent auditor records the result and verifies recovery. Corrective task verification is not disposal. Separately approved legal authority plus a current compliant reply and cleared recovery permit an authorized disposal action. A disposed para can be reopened only through its separate request and independent decision.

### Audit closure and periodic return are distinct

Completed fieldwork is not Closed. A current closure authority selects the matching issued approved original report and reason; closure captures a frozen paperwork source. Outstanding paras can remain open. Department return acceptance and state forwarding are separate reviewed actions and do not dispose paras.

### Manual versus automatic steps

Approval and issuance require a named officer action; the app changes statuses, creates records, dispatches audit intimation notices and automated reminders, updates scoped projections and records history automatically where configured. My Tasks derives work from source records. Notices and eligible reminders use browser-local scheduling, not server jobs.

## Roles

### System Administrator

Workspace administration, users, permissions, department/unit setup, backup and authorised review; not automatically a statutory authority.

### Audit Director

Oversight and final report issuance/closure. Must differ from report approver. Independent state forwarding uses a separate reviewed Director-role appointment.

### Chief Audit Officer

Audit planning, teams, quality review, report templates, independent verification and approvals.

### Senior Audit Officer

Assigned audit fieldwork, findings, work papers, study drafting, report drafting and submission.

### Junior Audit Officer

Assigned fieldwork and permitted collaboration.

### Department Coordinator

Exact-office released findings and compliance responses; no independent approval of own response.

## Workflows

### Sign in and orient

Find your way around after sign-in: dashboard KPIs, clickable charts, colour-coded notifications and the app-wide back button.

This walkthrough orients a new user with the landing experience. It shows how every KPI card and chart is a shortcut into the underlying module, how notifications deep-link to their source, and how the topbar back button retraces your steps across the whole app.

Roles: System Administrator, Audit Director, Chief Audit Officer, Senior Audit Officer, Junior Audit Officer, Department Coordinator

Before you start: Any account. Quick access cards on the sign-in page sign you in with one click.

1. On the sign-in page, use a quick access card (e.g. Rajesh Kumar Singh — Chief Audit Officer) or the Office SSO button.
2. Note the dashboard KPI cards: active audits, open findings, overdue compliance, compliance rate and flagged payments — each one is clickable. (Tip: Hover a card to see the "Click to view details" cue, then click "Open Findings" to jump into the findings registry pre-filtered.)
3. Use the ← back button at the left of the topbar to return to the dashboard. (Tip: The tooltip shows where the next click takes you. The back stack is app-wide: dashboard → findings → an audit → compliance all retrace in order.)
4. Hover any chart segment (audit status, findings severity) to see its details; click it to jump to the relevant page with filters applied.
5. Open the notifications bell — entries are colour-coded by type (review, findings, reminders, escalations, deadlines) and clicking one navigates straight to its page.
6. Try the topbar search: type an audit code, department or person name and click a result to navigate there.

### Register units and approve a system study

Register a sub-office, document its process and control gaps, independently approve the study and link it to a pre-audit.

Register a sub-office, document its process and control gaps, independently approve the study and link it to a pre-audit.

Roles: System Administrator, Senior Audit Officer, Chief Audit Officer

Before you start: Use the seeded Health & Family Welfare department and authorised sample accounts.

1. As administrator, open Departments & Offices → Health & Family Welfare profile → Add unit. Enter Demo District Office, district and staff count. Save.
2. Switch to Priya Yadav. Open the profile → Open system studies → New process study. Select the unit and enter process, owner, current and target state, gap, risks, controls, recommendation, integration and reference.
3. Choose a control assessment, save draft and submit for review.
4. Switch to administrator. Return for correction with remarks.
5. Switch to Priya Yadav, edit the process owner, save and resubmit.
6. Switch to administrator, approve with remarks; creator, submitter and last editor cannot approve their own study.
7. Open Planning → Plan New Audit. Select Pre-audit, Health & Family Welfare, Demo District Office and lead auditor. Save and verify the plan.

### Plan a new audit using Audit Universe & Templates

Register an auditee, build a reusable audit template with custom recurrence, launch Plan New Audit pre-filled, configure a periodic return, and verify the plan.

Covers the end-to-end planning workflow: adding a streamlined auditee to the Audit Universe, creating a reusable Audit Template (type, method, team, and custom frequency without dates or budget), launching Plan New Audit from the template to set dates, budget and an optional periodic return, and verifying the engagement across Annual Plan, Calendar, Risk Assessment and Resources.

Roles: System Administrator, Chief Audit Officer

Before you start: Sign in as Rajesh Kumar Singh (Chief Audit Officer) or System Administrator.

1. Open Audit Planning → Audit Universe & Templates.
2. Click Add Auditee to register a simplified auditee (name, department, risk level, and default audit cycle) and save.
3. Click New Audit Template, pick the auditee to auto-fill details, set audit type, method, custom recurrence (e.g. Every 2 years), load Financial Audit Team A, and save the template.
4. Click Plan Audit on the template row. All blueprint fields arrive pre-filled and editable; enter start date, duration, and budget, and enable Require Periodic Return from Department.
5. Click Add to Plan & Send Notice — the audit is added to the Annual Plan, an Audit Intimation Notice is dispatched automatically, and the periodic return is registered.
6. Verify the entry across Annual Plan, Calendar (Year view), Risk Assessment (Recalculate Scores), and Resources.

### Audit intimation notice, reminders and read receipts

Resend an audit intimation notice, send a manual reminder, inspect the automated 4-milestone reminder strip and history, and confirm department read receipts.

Every planned audit automatically dispatches an Audit Intimation Notice to concerned department users with four scheduled automated reminders (+1 day after creation, 1 week before start, 1 day before start, and day of audit). Auditors can resend notices or send manual reminders with notes, while department users mark notices as read with live per-user read receipts.

Roles: System Administrator, Chief Audit Officer, Senior Audit Officer, Department Coordinator

Before you start: Two accounts: Rajesh Kumar Singh (Chief Audit Officer) and Sunita Devi (Department Coordinator, Health & Family Welfare).

1. As CAO, open Audits and open the planned Health & Family Welfare e-Hospital audit to view the Audit Intimation Notice banner at the top of Overview.
2. Click Resend Notice to re-dispatch the intimation notice to concerned department users.
3. Click Send Reminder, enter a preparation note for the department, and send.
4. Expand History & Receipts to inspect the Notice & Reminder History alongside Department Read Receipts showing Unread status.
5. Switch to Sunita Devi (Department Coordinator), open the same audit, and click Mark Notice as Read.
6. Switch back to CAO, expand History & Receipts on the audit Overview, and confirm the department user is now marked Read with timestamp.

### Execute an audit — checklist, evidence and tabs

Work through the audit workspace: apply a checklist template, track item status, upload evidence with descriptions, and watch progress update live.

The core execution workflow inside an audit workspace. It visits every working tab (Checklist, Evidence, Overview), performs real actions (template apply, add item, status change, file upload with description, inline preview) and shows how the progress bar and action history react to each change.

Roles: System Administrator, Chief Audit Officer, Senior Audit Officer, Junior Audit Officer

Before you start: Sign in as Priya Yadav (Senior Audit Officer) — lead on the Health & Family Welfare financial audit.

1. Sign in as an assigned senior auditor and open the in-progress Health & Family Welfare audit.
2. Open Overview, then Fieldwork → Checklist. Apply a standard financial checklist or suggested pre/post-audit checklist.
3. Add a verification item, choose the assigned auditor and save. Change status to Completed or In Progress; N/A requires notes.
4. Open Evidence. Select one or more files, give the evidence a descriptive name and description, and optionally capture browser location with consent. Each attachment has its own preview, download, map, replacement and version history.
5. Preview and download the attachment. Check Fieldwork → Work Papers, Activity and Overview.
6. Before submitting for review, complete every checklist item or give an N/A reason, attach evidence, and ensure all work papers are Reviewed or Approved.

### Raise a finding and track compliance

Raise a finding on an audit, let the department respond, move it through review — then raise a compliance observation linked to it.

Follows a finding end-to-end: raising it in the audit workspace, the coordinator’s response from the Findings & Objections, the reviewer’s status transitions with remarks, and finally linking a time-bound compliance observation that feeds Compliance & Follow-up.

Roles: System Administrator, Chief Audit Officer, Senior Audit Officer, Department Coordinator

Before you start: Two accounts: Priya Yadav (Senior Audit Officer) and Sunita Devi (Department Coordinator).

1. As Priya Yadav, open the in-progress HFW audit → Findings & Objections → Findings → Raise Finding.
2. Enter title, category, severity, amount in lakh, due date, para/reference, applicable rule, recommendation and description. Save.
3. Switch to Sunita Devi, open Findings & Objections, and submit a department response.
4. Switch to Priya Yadav and mark the finding Under Review with remarks.
5. Open the audit Findings & Objections → Corrective Actions tab, raise an observation with due date and link to the finding.
6. Open Compliance & Follow-up to confirm the observation. For recovery and independent verification, use the separate follow-up workflow.

### Record recovery and verify compliance

Record actual recovery separately from the finding amount, obtain a departmental response and independently assess compliance.

Record actual recovery separately from the finding amount, obtain a departmental response and independently assess compliance.

Roles: System Administrator, Senior Audit Officer, Chief Audit Officer, Department Coordinator

Before you start: Use the seeded HFW finding and medicine quality observation.

1. As Priya Yadav, open Findings & Objections and the unspent balance finding. Choose Record recovery, enter ₹25,000, receipt reference and remarks; record.
2. Switch to Sunita Devi. Open Compliance & Follow-up, locate the medicine quality observation and View details. Submit compliance response with action taken and evidence reference.
3. Switch to CAO. Open the same observation and Resolve. Select Partially Compliant, enter independent verification remarks and committee/evidence reference; Confirm resolution.
4. Check the Resolved tab and recorded compliance assessment. Do not mark all resolved observations compliant.

### Reminders, escalations and the communication log

The full follow-up loop: send a reminder with a mandatory remark to selected recipients, escalate with a level, and watch everything land in the communication log and notifications.

This is the follow-up engine of the platform. Every reminder and escalation — manual or automatic — requires a remark, lets the sender choose recipients (audit team, department coordinator, roles above / same level / below), is recorded in the communication log with sender, recipients, remark and time, and triggers a colour-coded notification that deep-links to the right page. Visibility of log entries follows role and audit-team membership.

Roles: System Administrator, Audit Director, Chief Audit Officer, Senior Audit Officer

Before you start: Sign in as Rajesh Kumar Singh (Chief Audit Officer). By default admin, director, CAO and senior officers may send reminders; the admin can change this in Users & Roles → Roles & Permissions.

1. Open Compliance & Follow-up from the sidebar.
2. The stat cards show overdue and escalated counts. Pick an overdue observation (red "late" badge).
3. Click the 🔔 icon on its row (or open the observation and use "Send Reminder").
4. The reminder dialog shows the context (audit, due date) and recipient groups built from your role: the audit team, the department coordinator, roles above your level, same-level roles and roles below. (Tip: The groups differ per role — a Senior Audit Officer sees the CAO / Director above them, other seniors at the same level, and juniors / coordinators below.)
5. Select recipients (e.g. the coordinator + a junior officer on the team) and type the mandatory remark — the send button stays disabled until both are provided.
6. Send. A toast confirms the recipient count.
7. Open the notifications bell (as one of the recipients, in a second tab): the notification is colour-coded, quotes your remark and links to the audit workspace.
8. In Compliance & Follow-up, switch to the Communication Log tab.
9. Your reminder is listed: type (Reminder, manual), about, from, recipients with avatars, and the remark. Filter by type or manual/automatic, or search remarks and names.
10. Now escalate: open an overdue observation and click ↑ Escalate. Choose a level (1 Department Director → 4 Executive Board) — suggested recipients switch with the level. Add a parallel notice to another department if needed, type the remark, confirm.
11. The observation moves to Escalated, the escalation badge shows the level, and the entry appears in the communication log and in the Activity Log → Reminders & Escalations tab.
12. Automatic actions: overdue observations receive system reminders (3-day cooling period) and 14+ day overdue open observations are auto-escalated to Level 1 — these appear in the log tagged "auto", with the system as sender.
13. Who sees what: admin / director / CAO see the whole log; everyone else sees entries they sent, entries addressed to them, and everything on audits they are assigned to. Coordinators additionally see communication about their own department’s audits.

### Department coordinator workflow

See the platform from the department side: respond to findings, read received reminders, and track your department’s observations.

The coordinator is the department’s point of contact. This walkthrough shows where reminders addressed to the coordinator arrive, how to respond to findings, and how the Communication Log keeps the department’s follow-up picture transparent.

Roles: Department Coordinator

Before you start: Sign in as Sunita Devi (Department Coordinator, Health & Family Welfare).

1. Sign in as Sunita Devi. Review your own department dashboard and notifications.
2. Open Findings & Objections and submit the department response to a medicine supplier finding.
3. Open Compliance & Follow-up, view an outstanding observation and its history.
4. For an open observation, Submit compliance response, provide action taken and optional evidence or recovery receipt reference.
5. Open Communication Log. An authorised different officer verifies the response and resolves the observation.

### Review and approve an audit

Return an audit for correction, review supporting work papers, approve, issue a separate report and close against it.

Fieldwork locks once submitted. The audit cannot be closed until a matching report is independently approved and issued.

Roles: System Administrator, Audit Director, Chief Audit Officer, Senior Audit Officer

Before you start: Use the seeded Irrigation compliance audit under review; switch between CAO, senior, administrator and director.

1. As CAO, open the Irrigation audit → Review → Request Changes. Record the reason.
2. Switch to Priya Yadav. Add a work paper, save Draft, then Submit for review. Upload an evidence attachment. Send a review reminder with recipients and remarks.
3. Switch to CAO. In Fieldwork → Work Papers, select Review on the submitted paper, then Approve with remarks.
4. Switch to the senior auditor, check readiness and Submit for Review. All checklist items must be completed or N/A with reasons; evidence and reviewed papers are required.
5. Switch to CAO. Approve Audit; the audit becomes Completed.
6. Generate a report for this audit and send it for review. Switch to administrator to independently approve. Switch to Director to Mark Final.
7. As Director return to the audit Review tab, select the matching issued report in Finalise & Issue, add remarks and confirm. Check the Closed status and issued report version.
8. Open Overview, select Generate audit documents, preview the completion report and download editable Word (.docx). (Tip: A closed audit does not dispose outstanding paras. Download all paperwork (.zip) uses the recorded closure source.)

### Generate, preview and issue a report

Customise a template, generate and revise a draft, use tall and full-screen previews, issue across independent roles, and inspect full inline parity inside the audit.

Report revision history preserves the same record. Final reports retain their issued snapshot, and every feature — preview, full-screen preview, edit, approval, signature, and export — works identically both in Audit Reports and inline inside Audit Detail → Reports.

Roles: System Administrator, Audit Director, Chief Audit Officer, Senior Audit Officer

Before you start: Sign in as Chief Audit Officer.

1. As CAO, open Audit Reports → Templates. Click Edit template on Detailed Audit Report, reorder sections, choose accent and contents page, and save.
2. Open Audit Reports → Generate Report. Choose an audit and template, enter title and summary, and click Generate Draft.
3. On the report detail page, choose Edit / revise draft, update the summary and save. Open Preview report, expand to Full-screen preview, exit full screen, and export editable Word (.docx).
4. Click Send for Review. Switch to an independent reviewer (System Administrator) to Approve with remarks.
5. Switch to Audit Director to Mark Final with remarks. Then open the linked audit → Reports tab to select and preview the issued report inline without leaving the audit workspace.

### Review flagged payments (analytics)

Work the anomaly screening queue: inspect why a payment was flagged, confirm or clear it with remarks, and explore the risk matrix.

Analytics & Risk screens transactions against rules (duplicates, round figures, split purchases, weekend transfers, vendor concentration). Each decision is recorded with remarks and visible in the review history.

Roles: System Administrator, Audit Director, Chief Audit Officer, Senior Audit Officer

Before you start: Sign in as Chief Audit Officer or Senior Audit Officer.

1. Open Analytics & Risk → Flagged Payments tab.
2. Open a flagged transaction with the view icon — the modal explains exactly which rules fired.
3. Click "Confirm Anomaly" or "False Positive" with remarks — the decision is recorded and visible in the review history.
4. Switch to the Trends tab to show monthly trends and the 3-month compliance projection.
5. Open the Risk Matrix tab: hover a heat cell for details, click it to jump to the underlying audits.

### Import and screen local transactions

Validate a JSON payment feed before using the local anomaly screening module.

Validate a JSON payment feed before using the local anomaly screening module.

Roles: System Administrator

Before you start: Use only synthetic data. No external finance connection is active.

1. As administrator, open Settings → Developer → Import transaction JSON.
2. Use the sample JSON schema: departmentCode or departmentId, refNo, vendor, amount and date (optional description and mode). Limit 2 MiB/2,000 rows.
3. Select the synthetic JSON file, Validate and import. Invalid or duplicate records are rejected without a partial import.
4. Open Analytics & Risk → Flagged Payments and review screening results. A flag is not a confirmed finding.

### Manage teams and departments

Build a reusable audit team, deactivate old ones, and maintain the department universe with profiles.

Teams are reusable staff groupings loaded at planning time; departments form the audit universe. Both support full CRUD, active/inactive status and filters.

Roles: System Administrator, Chief Audit Officer

Before you start: Sign in as Chief Audit Officer.

1. As CAO, open Audit Teams and create a reusable team with lead and members.
2. Deactivate the sample team; historical assignments remain.
3. Switch to System Administrator. Open Departments & Offices; add a department, edit its head and budget, deactivate it and open the profile.
4. Use the separate System study workflow to manage units and studies. Return with the back button.

### Users, permissions and the activity trail

Administer accounts, tune what each role may do (including who can send reminders), and audit everything via the activity and communication logs.

The administration surface: user lifecycle, the editable permission matrix that drives every action button in the app, the complete activity trail, the reminders & escalations log, and login history with IP / browser / device.

Roles: System Administrator

Before you start: Sign in as Arjun Verma (System Administrator).

1. As administrator, open Users & Roles. Add a user, reset password, deactivate and reactivate. The last administrator and current account have safety guards.
2. Open Roles & Permissions, select Junior Audit Officer, toggle Send reminders and restore the original value.
3. Open Activity Log, filter/search, inspect a record, then open Reminders & Escalations and Login History & Sessions.
4. Open Settings → Data for backup and validated restore; use Developer for simulated SSO/email and transaction feed import. Never reset a real workspace merely to try a demo.

### Documents and messaging

Version documents with notes, share them with notifications, and run direct + group conversations with the people picker.

The collaboration layer: a versioned document repository with inline preview (PDF, images, Word, CSV, text) and an internal messaging module with direct and group threads that sync live across tabs.

Roles: System Administrator, Chief Audit Officer

Before you start: Any account.

1. As CAO, open Documents, filter PDF and preview the National Audit Manual.
2. Upload a new version with a note, then open Share. Set View for Sunita Devi and Save access. View permits reading/download, Edit permits revisions when role allows.
3. As administrator, upload a document with record reference, physical location and permanent retention. Archive, filter Archived records, then Restore. Protected files cannot be deleted.
4. Switch to CAO. Open Messages from the topbar and create a group with Priya Yadav and Sunita Devi. Send a message and verify the conversation.

### Team discussion inside an audit

Keep the conversation with the work: post to the audit team chat and watch every workspace action feed the action history.

The Activity tab is the audit’s own chat. Combined with the Overview action history, it gives a complete picture of who did what and what was said, in one place.

Roles: System Administrator, Chief Audit Officer, Senior Audit Officer, Junior Audit Officer

Before you start: Sign in as a member of an audit team (e.g. Priya Yadav).

1. Open any active audit and switch to the Activity tab.
2. Post a message to the team — the chat shows sender names and roles, with your own messages aligned right.
3. Open the Overview tab: every checklist update, evidence upload, finding and review action also lands in the action history — nothing in the app is untracked.

### Manage audit committees and periodic returns

Edit and review streamlined Audit Committee constitutions (with role-gated icon actions) and assign, submit, and accept a Periodic Return.

Audit Committees focus strictly on committee constitutions, members, and decision policies (without meetings), with icon-only edit and delete controls for authorised leaders. Periodic Returns can be configured during Plan New Audit or assigned directly from the Periodic Returns page and tracked through submission and acceptance.

Roles: System Administrator, Audit Director, Chief Audit Officer

Before you start: Sign in as Rajesh Kumar Singh (Chief Audit Officer), Audit Director, or System Administrator.

1. Open Audit Committees from the sidebar and review the constitution cards.
2. Click the icon-only Edit committee button, update the constitution order reference, and Save changes. Open View constitution to inspect named members and policy details.
3. Open Periodic Returns from the sidebar and click Assign Return.
4. Select Health & Family Welfare, set Quarterly frequency, enter the return title and instructions, and click Assign Return.
5. Click Submit return on the newly assigned card with a compliance summary, then click Accept return and confirm the Accepted status.

### V-0.3 reference data and retention

Review automatically initialized workspace data and record a retention designation without altering an issued report.

The starter workspace includes illustrative audit, para, receipt, committee and return records. Department and designation terminology comes from public UP sources. Retention designation is administrative metadata, not destruction or modification of a signed original.

Roles: System Administrator

Before you start: Technical administrator; use a disposable demo workspace.

1. Open Settings, Developer, Workspace seed data.
2. Review the Reseed data option. It replaces all local data after confirmation; the demonstration does not reset the workspace.
3. Open Settings, Data, Retention and archive register.
4. Select the minor irrigation inspection report, record a permanent training retention policy and archive designation.
5. Confirm archive history, then restore the designation without changing the issued report.

### Reviewed rule source and checklist reference

Register a source, obtain independent review and link the exact applicable version.

Source claims are not certified by the prototype. Review authority, effective date and document reference must be recorded; the linked revision stays stable.

Roles: System Administrator, Chief Audit Officer, Senior Audit Officer

Before you start: Preloaded reviewed accounts; reference.manage and reference.review explicitly granted to both base role and named appointments. Isolated demo has fictional grants.

1. As administrator, open Settings > Developer and confirm the workspace seed data option is available.
2. Sign in as v03-cao@demo.invalid.
3. Rules & Government Orders: register the synthetic order, effective date and external source. Submit for independent review.
4. Sign in as v03-chair@demo.invalid and approve with verification reference.
5. Sign in as v03-lead@demo.invalid, open Financial audit of minor irrigation works and Fieldwork → Checklist.
6. Select the reviewed rule revision and Link exact revision; confirm the linked version.

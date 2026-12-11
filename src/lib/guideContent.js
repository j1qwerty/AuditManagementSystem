// Shared source for the in-app guide and the checked-in Word guide.
export const PAGES = [
  {
    "group": "Getting Started",
    "items": [
      {
        "name": "Sign In",
        "desc": "Demo email/password and one-click role cards. Office SSO is simulated; sessions, sign-in history and role access are stored in the browser, not authenticated against a production identity provider."
      },
      {
        "name": "Dashboard",
        "desc": "Role-aware landing page: KPI cards (active audits, open findings, overdue compliance, compliance rate, flagged payments), clickable charts (audit status, findings severity, workspace activity, department risk) and tables (my assignments, deadlines, pending approvals, recent activity). Every card and chart navigates to its module with filters applied."
      },
      {
        "name": "Global Back Button",
        "desc": "The arrow at the left of the topbar walks back through your real visit order across the whole app — page to page, not just within one feature. Repeated clicks keep stepping back; the tooltip always shows where the next click will take you."
      },
      {
        "name": "My Profile",
        "desc": "Personal details, avatar colour, password change, your recent activity and sign-in history."
      },
      {
        "name": "Project Guide and demos",
        "desc": "Open Workflows, select Demo or Demo all workflows. A separate sample workspace plays real controls, highlights each step and supports Pause, Resume and Stop. Sign-in orientation is manual. The sample database, session and broadcast channel are separate from the live browser workspace. Use the written workflow and exported guide for manual practice."
      },
      {
        "name": "Prototype and offline use",
        "desc": "This is a frontend-only prototype. Data and attachments are stored in this browser profile. After a successful online production load, the cached app shell can open offline; data is not shared across devices. Use backups before reset. External identity, email, financial systems, certificate trust and production records rules require separate implementation and approval; detached report signatures can be verified locally."
      }
    ]
  },
  {
    "group": "Auditing",
    "items": [
      {
        "name": "Audit Planning",
        "desc": "Annual Plan: create/edit/remove audits directly or load from a reusable Audit Template, set frequency (One-time, Monthly, Quarterly, Yearly, or Custom every N months/years), optionally configure a Periodic Return, assign lead/team, dates and budget, and automatically dispatch an Audit Intimation Notice to the concerned department. Audit Universe & Templates: register simplified auditees and reusable audit templates (without dates or budget) with one-click Plan Audit. Calendar: month and year views with audit links; Risk Assessment: advisory factor scores and recalculation; Resources: workload, coverage and budget."
      },
      {
        "name": "Audits",
        "desc": "The engagement registry: search, filter by status/type/department, sort any column, CSV export. Click any row to open the audit workspace."
      },
      {
        "name": "Audit Workspace (core)",
        "desc": "Overview (with Audit Intimation Notice banner, automated & manual reminders, notice history, and department read receipts); Fieldwork (Checklist, Requests and Work Papers); Evidence (multiple attachments, preview, download, provenance and replacement history); Findings & Objections (Findings and Corrective Actions); Review; Reports (full inline report preview, editing, review/approval, signing, exports, and paperwork); Activity (discussion). Fieldwork is locked during review and after approval. Office audiences see released records only. Evidence can link several findings and record page/section references."
      },
      {
        "name": "Findings & Objections",
        "desc": "Scoped findings with severity, category, due date, para and reference, departmental responses, status remarks, and recoveries recorded against a receipt/treasury reference. Reminders are logged. Record recovery before resolution or closure. The existing detail modal opens linked evidence and the parent audit. Official tasks use the current verified reply, not a second disposal workflow."
      },
      {
        "name": "Audit Objection Register",
        "desc": "Separate dated register of issued official paras with opening, issued, reopened, disposed and closing counts. Filter by period and permitted metadata, drill into contributing paras and export CSV. Historical legacy closures are excluded from official ledger calculations."
      },
      {
        "name": "Individual audit paperwork",
        "desc": "Open a closed audit and choose Generate audit documents. Preview and download editable DOCX completion report, detailed report, objection and pending-objection statements, action taken report and blank departmental response, recovery statement or forwarding letter. An existing closure snapshot is frozen; legacy reconstruction and latest compliance are labeled separately. The text is not a statutory opinion or signed report; officers complete missing narrative and use approved departmental formats. Evidence and working-paper indices are also available. Download all paperwork (.zip) packages applicable editable DOCX files from closure records (or labeled historical reconstruction), including the matching frozen issued report if available, never raw evidence."
      },
      {
        "name": "Compliance & Follow-up",
        "desc": "Open, Escalated, Resolved, All and Communication Log. Department coordinators submit action-taken responses and optional evidence references. A different authorised officer records a verified compliant, partially compliant or non-compliant position with remarks and optional decision reference. Administrative closure is not automatically compliance. Reminder and escalation recipients and history are recorded locally. The register projects each official issued para once, alongside independent cases; historical aliases remain stored. Office audit Overview offers a blank or submitted-replies ATR in Word for the exact released report."
      }
    ]
  },
  {
    "group": "Reporting & MIS",
    "items": [
      {
        "name": "Analytics & MIS",
        "desc": "Overview, Trends & Projection, Risk Matrix, Flagged Payments. Review rule-based anomaly alerts with remarks; they are not proof of irregularity. Verified compliance metrics use recorded outcomes, not closure alone. Imported transactions remain local."
      },
      {
        "name": "Audit Reports",
        "desc": "Templates and report registry, also available inline inside every Audit Workspace → Reports tab with full feature parity. Generate Draft, revise the title/summary with version history, inspect using the expanded and full-screen report preview, send for review, return for correction or approve independently, then issue by a different authorised officer. Final snapshots retain issued content. The issuing officer can download a signing payload, sign with an RSA DSC token using PKCS#11, import the public certificate and detached signature, and verify the signature against the frozen record. Exports include print/PDF, editable Word (.docx) and structured Excel (.xlsx). Close an approved audit by selecting its matching issued report."
      }
    ]
  },
  {
    "group": "Workspace",
    "items": [
      {
        "name": "Departments & Offices",
        "desc": "Audit universe: administrator manages departments and units, including active/inactive status; users view permitted profiles and audit history. System study & analysis records as-is/to-be process, control gaps, risk, recommendations and integration references. Draft, submit, return, revise and independently approve studies for planning."
      },
      {
        "name": "Audit Teams",
        "desc": "Create, edit, deactivate and delete reusable audit teams. Leads and members are picked with the people picker (search + role filters); active teams can be loaded directly when planning an audit."
      },
      {
        "name": "Document Repository",
        "desc": "Scoped record repository with actual file attachments, preview/download, version history, and per-person View/Edit access. Record/file reference, physical location, retain-until or permanent retention support approved records policy. Archive/restore preserves versions; protected records cannot be deleted. Back up browser data in Settings."
      },
      {
        "name": "Messages",
        "desc": "Internal messaging with Direct and Group conversations. Tabs: All / Direct / Groups. The header shows exactly who you are talking to (with roles), groups are marked with stacked avatars. New conversations use the people picker with search and role/department filters."
      }
    ]
  },
  {
    "group": "Administration",
    "items": [
      {
        "name": "Users & Roles",
        "desc": "Users tab: add, edit, deactivate and delete accounts, reset passwords, filter by role/status/department. Roles & Permissions tab: pick any role and grant or revoke each fine-grained permission with a switch — changes apply instantly across the app (including who may send reminders or escalate)."
      },
      {
        "name": "Activity Log",
        "desc": "Every tracked action with quick filter chips (audits, findings, documents, messages, users, system), user and date filters, and grouped-by-day display. The Reminders & Escalations tab is the full communication log — every manual and automatic reminder and escalation, with sender, recipients, remark and click-through to the audit or compliance page. The Login History & Sessions tab lists sign-ins with result, method, IP address, browser, OS and device."
      },
      {
        "name": "Settings",
        "desc": "General, Notifications, Data (backup including attachments, restore validation and reset), Developer (simulated SSO/email, environment and local JSON transaction feed import). Transaction import validates department, reference, vendor, amount and date; no live PFMS, eOffice, Kosh or DDO connection."
      }
    ]
  },
  {
    "group": "V-0.3 reviewed audit workflows",
    "items": [
      {
        "name": "Appointments and jurisdiction",
        "desc": "Users & Roles: register reviewed appointment order, functional role, validity, scope and explicit actions. Switch current appointment in Profile. Role templates and designation alone do not grant a reviewed action. A technical administrator is not a committee member or statutory authority."
      },
      {
        "name": "Audit Universe, templates and scheduling",
        "desc": "Planning: maintain simplified auditees and reusable audit templates (pre-filling department, type, objectives, scope, frequency, and team without dates or budget). Launch Plan New Audit from any template or directly, set recurrence (One-time, Monthly, Quarterly, Yearly, or Custom), and optionally attach a Periodic Return. Creating an audit automatically dispatches an Audit Intimation Notice with 4 scheduled reminder milestones (+1 day after creation, 1 week before start, 1 day before start, and day of audit)."
      },
      {
        "name": "Fieldwork and official inspection",
        "desc": "Audit workspace: Audit Intimation Notice banner at the top of Overview (with automated reminders, manual resend/remind, history, and department Mark as Read receipts), exact-office requisitions, assigned checklist/work paper quality review, evidence classification and version provenance; review and issue a frozen official inspection report inline from Reports. Closed audit and outstanding para are separate. Assignment and requisition notes can be exported in Word from their own screens."
      },
      {
        "name": "Official para lifecycle",
        "desc": "Findings: II(A)/II(B) classification, submitted replies, independent verification, extension and recovery ledger. Approved legal authority, compliant reply and cleared recovery are required before disposal. Reopen via separate request and approval. Objection bank uses dated history. Individual corrective tasks are stored on issued paras and verified against their official reply, without closing the para. Existing legacy and independent compliance cases remain available."
      },
      {
        "name": "Audit Committees",
        "desc": "Maintain departmental (Part II(A) and Part II(B)) and state oversight committee constitutions against governing orders, chair, member secretary, and members. System Administrators, Audit Directors, and Chief Audit Officers can register, edit, and delete committees; other roles have read-only access."
      },
      {
        "name": "Periodic Returns",
        "desc": "Assign periodic returns directly from Periodic Returns (+ Assign Return) or automatically while planning an audit, configure FY periods and deadlines, prepare dated department returns, submit frozen versions, and accept or return independently. Directorate consolidation uses accepted versions only and shows missing coverage."
      },
      {
        "name": "Official metrics",
        "desc": "Dashboard and Analytics show dated fieldwork, issue, closure, disposition, compliance, recovery and coverage with matching drilldown. Missing denominator is N/A. Legacy and unclassified rows are separate. Existing risk and anomaly suggestions are advisory."
      },
      {
        "name": "Notices and follow-up",
        "desc": "All notices opens by default, showing only notices visible to the signed-in account, newest first. Audit Intimation Notices are dispatched automatically on audit creation, trigger automated reminders (+1d created, -7d start, -1d start, audit day), support manual resend/remind with history, and track per-user read receipts when concerned department users click Mark Notice as Read."
      },
      {
        "name": "My Tasks and correspondence",
        "desc": "Derived pending work and due dates link to source actions. Checklist handover requires lead authority and history. Dispatch official letters to named current office appointments, upload attachments and record explicit receipt or decline. Private messages are separate. Report preparation and authorized closure tasks link directly to the audit Reports/Review tabs. Recorded dispatched correspondence has a Word copy."
      },
      {
        "name": "Rules & Government Orders",
        "desc": "Register Hindi/English titles, source URL or local file, order and effective dates, applicable type and department. Independent source review precedes linking a revision to a checklist or para. Superseded revisions remain available; issued reports retain exact references. Link multiple exact clauses by applicable transaction date, including reviewed historical revisions where the recorded effective dates establish applicability. Preview source files and follow predecessor/successor links."
      },
      {
        "name": "Workspace reference data",
        "desc": "The full UP directory, original starter records and reviewed workflow accounts load automatically. Settings > Developer > Reseed data replaces all local data after confirmation; download a backup first. Existing recognized starter workspaces receive an additive upgrade. Accounts use v03-<role>@demo.invalid and the configured password. Enable explicit role and appointment grants for newly governed actions in the normal workspace; isolated workflow demonstrations have illustrative grants preconfigured."
      },
      {
        "name": "Backup and retention",
        "desc": "Settings > Data: current backups include schema revision and all stores/files; older v1 backups default only known newer stores. Preview counts before replacing. Record approved retention policies and archive designations without changing issued records. No automatic destruction. Complete manual verification using V0.3_VERIFICATION_CHECKLIST.md. New multiple rule links, audit templates, corrective actions, evidence links and frozen closure identity are validated on restore without destructive migration."
      }
    ]
  },
  {
    "group": "Client demonstration and role handoffs",
    "items": [
      {
        "name": "Scenario-based test manual",
        "desc": "Read Audit_Management_System_Test_Scenarios_V0.3.docx for connected manual scenarios and the local operation/store index. Run in a disposable or backed-up browser workspace; record actual results separately. The app is frontend-only: routes are page navigation, not REST APIs."
      },
      {
        "name": "From universe & templates to engagement",
        "desc": "Register a simplified auditee in Audit Universe & Templates, create a reusable audit template (everything except dates and budget), then click Plan Audit to pre-fill the planning form, enter dates, budget, frequency, and optional periodic return, and save. An Audit Intimation Notice is dispatched automatically to the department."
      },
      {
        "name": "From fieldwork to official release",
        "desc": "Assigned officers prepare and independently review checklist and work papers; lead submits a frozen quality package. Independent review returns it for correction or marks the audit Completed. The report has its own Draft, In Review, Approved and Final states and can be previewed (including full-screen) and processed inline inside Audit Detail → Reports or in Audit Reports."
      },
      {
        "name": "From office reply to para disposal",
        "desc": "The exact office submits a versioned reply and receipt evidence; an independent auditor records the result and verifies recovery. Corrective task verification is not disposal. Separately approved legal authority plus a current compliant reply and cleared recovery permit an authorized disposal action. A disposed para can be reopened only through its separate request and independent decision."
      },
      {
        "name": "Audit closure and periodic return are distinct",
        "desc": "Completed fieldwork is not Closed. A current closure authority selects the matching issued approved original report and reason; closure captures a frozen paperwork source. Outstanding paras can remain open. Department return acceptance and state forwarding are separate reviewed actions and do not dispose paras."
      },
      {
        "name": "Manual versus automatic steps",
        "desc": "Approval and issuance require a named officer action; the app changes statuses, creates records, dispatches audit intimation notices and automated reminders, updates scoped projections and records history automatically where configured. My Tasks derives work from source records. Notices and eligible reminders use browser-local scheduling, not server jobs."
      }
    ]
  }
]

export const FLOWS = [
  {
    "id": "orient",
    "icon": "🧭",
    "title": "Sign in and orient",
    "intro": "Find your way around after sign-in: dashboard KPIs, clickable charts, colour-coded notifications and the app-wide back button.",
    "about": "This walkthrough orients a new user with the landing experience. It shows how every KPI card and chart is a shortcut into the underlying module, how notifications deep-link to their source, and how the topbar back button retraces your steps across the whole app.",
    "roles": [
      "admin",
      "director",
      "cao",
      "senior",
      "junior",
      "coordinator"
    ],
    "duration": "3 min",
    "prereq": "Any account. Quick access cards on the sign-in page sign you in with one click.",
    "steps": [
      {
        "t": "navigate",
        "text": "On the sign-in page, use a quick access card (e.g. Rajesh Kumar Singh — Chief Audit Officer) or the Office SSO button."
      },
      {
        "t": "observe",
        "text": "Note the dashboard KPI cards: active audits, open findings, overdue compliance, compliance rate and flagged payments — each one is clickable.",
        "tip": "Hover a card to see the \"Click to view details\" cue, then click \"Open Findings\" to jump into the findings registry pre-filtered."
      },
      {
        "t": "action",
        "text": "Use the ← back button at the left of the topbar to return to the dashboard.",
        "tip": "The tooltip shows where the next click takes you. The back stack is app-wide: dashboard → findings → an audit → compliance all retrace in order."
      },
      {
        "t": "action",
        "text": "Hover any chart segment (audit status, findings severity) to see its details; click it to jump to the relevant page with filters applied."
      },
      {
        "t": "observe",
        "text": "Open the notifications bell — entries are colour-coded by type (review, findings, reminders, escalations, deadlines) and clicking one navigates straight to its page."
      },
      {
        "t": "observe",
        "text": "Try the topbar search: type an audit code, department or person name and click a result to navigate there."
      }
    ]
  },
  {
    "id": "system-study",
    "title": "Register units and approve a system study",
    "icon": "",
    "intro": "Register a sub-office, document its process and control gaps, independently approve the study and link it to a pre-audit.",
    "about": "Register a sub-office, document its process and control gaps, independently approve the study and link it to a pre-audit.",
    "roles": [
      "admin",
      "senior",
      "cao"
    ],
    "duration": "5–8 min",
    "prereq": "Use the seeded Health & Family Welfare department and authorised sample accounts.",
    "steps": [
      {
        "t": "navigate",
        "text": "As administrator, open Departments & Offices → Health & Family Welfare profile → Add unit. Enter Demo District Office, district and staff count. Save."
      },
      {
        "t": "action",
        "text": "Switch to Priya Yadav. Open the profile → Open system studies → New process study. Select the unit and enter process, owner, current and target state, gap, risks, controls, recommendation, integration and reference."
      },
      {
        "t": "action",
        "text": "Choose a control assessment, save draft and submit for review."
      },
      {
        "t": "action",
        "text": "Switch to administrator. Return for correction with remarks."
      },
      {
        "t": "action",
        "text": "Switch to Priya Yadav, edit the process owner, save and resubmit."
      },
      {
        "t": "action",
        "text": "Switch to administrator, approve with remarks; creator, submitter and last editor cannot approve their own study."
      },
      {
        "t": "action",
        "text": "Open Planning → Plan New Audit. Select Pre-audit, Health & Family Welfare, Demo District Office and lead auditor. Save and verify the plan."
      }
    ]
  },
  {
    "id": "plan-audit",
    "icon": "🗓",
    "title": "Plan a new audit using Audit Universe & Templates",
    "intro": "Register an auditee, build a reusable audit template with custom recurrence, launch Plan New Audit pre-filled, configure a periodic return, and verify the plan.",
    "about": "Covers the end-to-end planning workflow: adding a streamlined auditee to the Audit Universe, creating a reusable Audit Template (type, method, team, and custom frequency without dates or budget), launching Plan New Audit from the template to set dates, budget and an optional periodic return, and verifying the engagement across Annual Plan, Calendar, Risk Assessment and Resources.",
    "roles": [
      "admin",
      "cao"
    ],
    "duration": "5 min",
    "prereq": "Sign in as Rajesh Kumar Singh (Chief Audit Officer) or System Administrator.",
    "steps": [
      {
        "t": "navigate",
        "text": "Open Audit Planning → Audit Universe & Templates."
      },
      {
        "t": "action",
        "text": "Click Add Auditee to register a simplified auditee (name, department, risk level, and default audit cycle) and save."
      },
      {
        "t": "action",
        "text": "Click New Audit Template, pick the auditee to auto-fill details, set audit type, method, custom recurrence (e.g. Every 2 years), load Financial Audit Team A, and save the template."
      },
      {
        "t": "action",
        "text": "Click Plan Audit on the template row. All blueprint fields arrive pre-filled and editable; enter start date, duration, and budget, and enable Require Periodic Return from Department."
      },
      {
        "t": "action",
        "text": "Click Add to Plan & Send Notice — the audit is added to the Annual Plan, an Audit Intimation Notice is dispatched automatically, and the periodic return is registered."
      },
      {
        "t": "action",
        "text": "Verify the entry across Annual Plan, Calendar (Year view), Risk Assessment (Recalculate Scores), and Resources."
      }
    ]
  },
  {
    "id": "audit-notices",
    "icon": "📨",
    "title": "Audit intimation notice, reminders and read receipts",
    "intro": "Resend an audit intimation notice, send a manual reminder, inspect the automated 4-milestone reminder strip and history, and confirm department read receipts.",
    "about": "Every planned audit automatically dispatches an Audit Intimation Notice to concerned department users with four scheduled automated reminders (+1 day after creation, 1 week before start, 1 day before start, and day of audit). Auditors can resend notices or send manual reminders with notes, while department users mark notices as read with live per-user read receipts.",
    "roles": [
      "admin",
      "cao",
      "senior",
      "coordinator"
    ],
    "duration": "4 min",
    "prereq": "Two accounts: Rajesh Kumar Singh (Chief Audit Officer) and Sunita Devi (Department Coordinator, Health & Family Welfare).",
    "steps": [
      {
        "t": "navigate",
        "text": "As CAO, open Audits and open the planned Health & Family Welfare e-Hospital audit to view the Audit Intimation Notice banner at the top of Overview."
      },
      {
        "t": "action",
        "text": "Click Resend Notice to re-dispatch the intimation notice to concerned department users."
      },
      {
        "t": "action",
        "text": "Click Send Reminder, enter a preparation note for the department, and send."
      },
      {
        "t": "observe",
        "text": "Expand History & Receipts to inspect the Notice & Reminder History alongside Department Read Receipts showing Unread status."
      },
      {
        "t": "switch",
        "text": "Switch to Sunita Devi (Department Coordinator), open the same audit, and click Mark Notice as Read."
      },
      {
        "t": "observe",
        "text": "Switch back to CAO, expand History & Receipts on the audit Overview, and confirm the department user is now marked Read with timestamp."
      }
    ]
  },
  {
    "id": "execute-audit",
    "icon": "📋",
    "title": "Execute an audit — checklist, evidence and tabs",
    "intro": "Work through the audit workspace: apply a checklist template, track item status, upload evidence with descriptions, and watch progress update live.",
    "about": "The core execution workflow inside an audit workspace. It visits every working tab (Checklist, Evidence, Overview), performs real actions (template apply, add item, status change, file upload with description, inline preview) and shows how the progress bar and action history react to each change.",
    "roles": [
      "admin",
      "cao",
      "senior",
      "junior"
    ],
    "duration": "6 min",
    "prereq": "Sign in as Priya Yadav (Senior Audit Officer) — lead on the Health & Family Welfare financial audit.",
    "steps": [
      {
        "t": "navigate",
        "text": "Sign in as an assigned senior auditor and open the in-progress Health & Family Welfare audit."
      },
      {
        "t": "action",
        "text": "Open Overview, then Fieldwork → Checklist. Apply a standard financial checklist or suggested pre/post-audit checklist."
      },
      {
        "t": "action",
        "text": "Add a verification item, choose the assigned auditor and save. Change status to Completed or In Progress; N/A requires notes."
      },
      {
        "t": "action",
        "text": "Open Evidence. Select one or more files, give the evidence a descriptive name and description, and optionally capture browser location with consent. Each attachment has its own preview, download, map, replacement and version history."
      },
      {
        "t": "action",
        "text": "Preview and download the attachment. Check Fieldwork → Work Papers, Activity and Overview."
      },
      {
        "t": "action",
        "text": "Before submitting for review, complete every checklist item or give an N/A reason, attach evidence, and ensure all work papers are Reviewed or Approved."
      }
    ]
  },
  {
    "id": "finding-compliance",
    "icon": "⚠",
    "title": "Raise a finding and track compliance",
    "intro": "Raise a finding on an audit, let the department respond, move it through review — then raise a compliance observation linked to it.",
    "about": "Follows a finding end-to-end: raising it in the audit workspace, the coordinator’s response from the Findings & Objections, the reviewer’s status transitions with remarks, and finally linking a time-bound compliance observation that feeds Compliance & Follow-up.",
    "roles": [
      "admin",
      "cao",
      "senior",
      "coordinator"
    ],
    "duration": "7 min",
    "prereq": "Two accounts: Priya Yadav (Senior Audit Officer) and Sunita Devi (Department Coordinator).",
    "steps": [
      {
        "t": "navigate",
        "text": "As Priya Yadav, open the in-progress HFW audit → Findings & Objections → Findings → Raise Finding."
      },
      {
        "t": "action",
        "text": "Enter title, category, severity, amount in lakh, due date, para/reference, applicable rule, recommendation and description. Save."
      },
      {
        "t": "action",
        "text": "Switch to Sunita Devi, open Findings & Objections, and submit a department response."
      },
      {
        "t": "action",
        "text": "Switch to Priya Yadav and mark the finding Under Review with remarks."
      },
      {
        "t": "action",
        "text": "Open the audit Findings & Objections → Corrective Actions tab, raise an observation with due date and link to the finding."
      },
      {
        "t": "action",
        "text": "Open Compliance & Follow-up to confirm the observation. For recovery and independent verification, use the separate follow-up workflow."
      }
    ]
  },
  {
    "id": "para-followup",
    "title": "Record recovery and verify compliance",
    "icon": "",
    "intro": "Record actual recovery separately from the finding amount, obtain a departmental response and independently assess compliance.",
    "about": "Record actual recovery separately from the finding amount, obtain a departmental response and independently assess compliance.",
    "roles": [
      "admin",
      "senior",
      "cao",
      "coordinator"
    ],
    "duration": "5–8 min",
    "prereq": "Use the seeded HFW finding and medicine quality observation.",
    "steps": [
      {
        "t": "navigate",
        "text": "As Priya Yadav, open Findings & Objections and the unspent balance finding. Choose Record recovery, enter ₹25,000, receipt reference and remarks; record."
      },
      {
        "t": "action",
        "text": "Switch to Sunita Devi. Open Compliance & Follow-up, locate the medicine quality observation and View details. Submit compliance response with action taken and evidence reference."
      },
      {
        "t": "action",
        "text": "Switch to CAO. Open the same observation and Resolve. Select Partially Compliant, enter independent verification remarks and committee/evidence reference; Confirm resolution."
      },
      {
        "t": "action",
        "text": "Check the Resolved tab and recorded compliance assessment. Do not mark all resolved observations compliant."
      }
    ]
  },
  {
    "id": "reminders-escalations",
    "icon": "🔔",
    "title": "Reminders, escalations and the communication log",
    "intro": "The full follow-up loop: send a reminder with a mandatory remark to selected recipients, escalate with a level, and watch everything land in the communication log and notifications.",
    "about": "This is the follow-up engine of the platform. Every reminder and escalation — manual or automatic — requires a remark, lets the sender choose recipients (audit team, department coordinator, roles above / same level / below), is recorded in the communication log with sender, recipients, remark and time, and triggers a colour-coded notification that deep-links to the right page. Visibility of log entries follows role and audit-team membership.",
    "roles": [
      "admin",
      "director",
      "cao",
      "senior"
    ],
    "duration": "8 min",
    "prereq": "Sign in as Rajesh Kumar Singh (Chief Audit Officer). By default admin, director, CAO and senior officers may send reminders; the admin can change this in Users & Roles → Roles & Permissions.",
    "steps": [
      {
        "t": "navigate",
        "text": "Open Compliance & Follow-up from the sidebar."
      },
      {
        "t": "observe",
        "text": "The stat cards show overdue and escalated counts. Pick an overdue observation (red \"late\" badge)."
      },
      {
        "t": "action",
        "text": "Click the 🔔 icon on its row (or open the observation and use \"Send Reminder\")."
      },
      {
        "t": "observe",
        "text": "The reminder dialog shows the context (audit, due date) and recipient groups built from your role: the audit team, the department coordinator, roles above your level, same-level roles and roles below.",
        "tip": "The groups differ per role — a Senior Audit Officer sees the CAO / Director above them, other seniors at the same level, and juniors / coordinators below."
      },
      {
        "t": "action",
        "text": "Select recipients (e.g. the coordinator + a junior officer on the team) and type the mandatory remark — the send button stays disabled until both are provided."
      },
      {
        "t": "action",
        "text": "Send. A toast confirms the recipient count."
      },
      {
        "t": "observe",
        "text": "Open the notifications bell (as one of the recipients, in a second tab): the notification is colour-coded, quotes your remark and links to the audit workspace."
      },
      {
        "t": "navigate",
        "text": "In Compliance & Follow-up, switch to the Communication Log tab."
      },
      {
        "t": "observe",
        "text": "Your reminder is listed: type (Reminder, manual), about, from, recipients with avatars, and the remark. Filter by type or manual/automatic, or search remarks and names."
      },
      {
        "t": "action",
        "text": "Now escalate: open an overdue observation and click ↑ Escalate. Choose a level (1 Department Director → 4 Executive Board) — suggested recipients switch with the level. Add a parallel notice to another department if needed, type the remark, confirm."
      },
      {
        "t": "observe",
        "text": "The observation moves to Escalated, the escalation badge shows the level, and the entry appears in the communication log and in the Activity Log → Reminders & Escalations tab."
      },
      {
        "t": "observe",
        "text": "Automatic actions: overdue observations receive system reminders (3-day cooling period) and 14+ day overdue open observations are auto-escalated to Level 1 — these appear in the log tagged \"auto\", with the system as sender."
      },
      {
        "t": "info",
        "text": "Who sees what: admin / director / CAO see the whole log; everyone else sees entries they sent, entries addressed to them, and everything on audits they are assigned to. Coordinators additionally see communication about their own department’s audits."
      }
    ]
  },
  {
    "id": "coordinator",
    "icon": "🏤",
    "title": "Department coordinator workflow",
    "intro": "See the platform from the department side: respond to findings, read received reminders, and track your department’s observations.",
    "about": "The coordinator is the department’s point of contact. This walkthrough shows where reminders addressed to the coordinator arrive, how to respond to findings, and how the Communication Log keeps the department’s follow-up picture transparent.",
    "roles": [
      "coordinator"
    ],
    "duration": "4 min",
    "prereq": "Sign in as Sunita Devi (Department Coordinator, Health & Family Welfare).",
    "steps": [
      {
        "t": "navigate",
        "text": "Sign in as Sunita Devi. Review your own department dashboard and notifications."
      },
      {
        "t": "action",
        "text": "Open Findings & Objections and submit the department response to a medicine supplier finding."
      },
      {
        "t": "action",
        "text": "Open Compliance & Follow-up, view an outstanding observation and its history."
      },
      {
        "t": "action",
        "text": "For an open observation, Submit compliance response, provide action taken and optional evidence or recovery receipt reference."
      },
      {
        "t": "action",
        "text": "Open Communication Log. An authorised different officer verifies the response and resolves the observation."
      }
    ]
  },
  {
    "id": "review-approve",
    "icon": "✅",
    "title": "Review and approve an audit",
    "intro": "Return an audit for correction, review supporting work papers, approve, issue a separate report and close against it.",
    "about": "Fieldwork locks once submitted. The audit cannot be closed until a matching report is independently approved and issued.",
    "roles": [
      "admin",
      "director",
      "cao",
      "senior"
    ],
    "duration": "6 min",
    "prereq": "Use the seeded Irrigation compliance audit under review; switch between CAO, senior, administrator and director.",
    "steps": [
      {
        "t": "navigate",
        "text": "As CAO, open the Irrigation audit → Review → Request Changes. Record the reason."
      },
      {
        "t": "action",
        "text": "Switch to Priya Yadav. Add a work paper, save Draft, then Submit for review. Upload an evidence attachment. Send a review reminder with recipients and remarks."
      },
      {
        "t": "action",
        "text": "Switch to CAO. In Fieldwork → Work Papers, select Review on the submitted paper, then Approve with remarks."
      },
      {
        "t": "action",
        "text": "Switch to the senior auditor, check readiness and Submit for Review. All checklist items must be completed or N/A with reasons; evidence and reviewed papers are required."
      },
      {
        "t": "action",
        "text": "Switch to CAO. Approve Audit; the audit becomes Completed."
      },
      {
        "t": "action",
        "text": "Generate a report for this audit and send it for review. Switch to administrator to independently approve. Switch to Director to Mark Final."
      },
      {
        "t": "action",
        "text": "As Director return to the audit Review tab, select the matching issued report in Finalise & Issue, add remarks and confirm. Check the Closed status and issued report version."
      },
      {
        "t": "action",
        "text": "Open Overview, select Generate audit documents, preview the completion report and download editable Word (.docx).",
        "tip": "A closed audit does not dispose outstanding paras. Download all paperwork (.zip) uses the recorded closure source."
      }
    ]
  },
  {
    "id": "reports",
    "icon": "📄",
    "title": "Generate, preview and issue a report",
    "intro": "Customise a template, generate and revise a draft, use tall and full-screen previews, issue across independent roles, and inspect full inline parity inside the audit.",
    "about": "Report revision history preserves the same record. Final reports retain their issued snapshot, and every feature — preview, full-screen preview, edit, approval, signature, and export — works identically both in Audit Reports and inline inside Audit Detail → Reports.",
    "roles": [
      "admin",
      "director",
      "cao",
      "senior"
    ],
    "duration": "5 min",
    "prereq": "Sign in as Chief Audit Officer.",
    "steps": [
      {
        "t": "navigate",
        "text": "As CAO, open Audit Reports → Templates. Click Edit template on Detailed Audit Report, reorder sections, choose accent and contents page, and save."
      },
      {
        "t": "action",
        "text": "Open Audit Reports → Generate Report. Choose an audit and template, enter title and summary, and click Generate Draft."
      },
      {
        "t": "action",
        "text": "On the report detail page, choose Edit / revise draft, update the summary and save. Open Preview report, expand to Full-screen preview, exit full screen, and export editable Word (.docx)."
      },
      {
        "t": "action",
        "text": "Click Send for Review. Switch to an independent reviewer (System Administrator) to Approve with remarks."
      },
      {
        "t": "action",
        "text": "Switch to Audit Director to Mark Final with remarks. Then open the linked audit → Reports tab to select and preview the issued report inline without leaving the audit workspace."
      }
    ]
  },
  {
    "id": "flagged-payments",
    "icon": "🔍",
    "title": "Review flagged payments (analytics)",
    "intro": "Work the anomaly screening queue: inspect why a payment was flagged, confirm or clear it with remarks, and explore the risk matrix.",
    "about": "Analytics & Risk screens transactions against rules (duplicates, round figures, split purchases, weekend transfers, vendor concentration). Each decision is recorded with remarks and visible in the review history.",
    "roles": [
      "admin",
      "director",
      "cao",
      "senior"
    ],
    "duration": "4 min",
    "prereq": "Sign in as Chief Audit Officer or Senior Audit Officer.",
    "steps": [
      {
        "t": "navigate",
        "text": "Open Analytics & Risk → Flagged Payments tab."
      },
      {
        "t": "action",
        "text": "Open a flagged transaction with the view icon — the modal explains exactly which rules fired."
      },
      {
        "t": "action",
        "text": "Click \"Confirm Anomaly\" or \"False Positive\" with remarks — the decision is recorded and visible in the review history."
      },
      {
        "t": "navigate",
        "text": "Switch to the Trends tab to show monthly trends and the 3-month compliance projection."
      },
      {
        "t": "observe",
        "text": "Open the Risk Matrix tab: hover a heat cell for details, click it to jump to the underlying audits."
      }
    ]
  },
  {
    "id": "transaction-import",
    "title": "Import and screen local transactions",
    "icon": "",
    "intro": "Validate a JSON payment feed before using the local anomaly screening module.",
    "about": "Validate a JSON payment feed before using the local anomaly screening module.",
    "roles": [
      "admin"
    ],
    "duration": "5–8 min",
    "prereq": "Use only synthetic data. No external finance connection is active.",
    "steps": [
      {
        "t": "navigate",
        "text": "As administrator, open Settings → Developer → Import transaction JSON."
      },
      {
        "t": "action",
        "text": "Use the sample JSON schema: departmentCode or departmentId, refNo, vendor, amount and date (optional description and mode). Limit 2 MiB/2,000 rows."
      },
      {
        "t": "action",
        "text": "Select the synthetic JSON file, Validate and import. Invalid or duplicate records are rejected without a partial import."
      },
      {
        "t": "action",
        "text": "Open Analytics & Risk → Flagged Payments and review screening results. A flag is not a confirmed finding."
      }
    ]
  },
  {
    "id": "teams-departments",
    "icon": "👥",
    "title": "Manage teams and departments",
    "intro": "Build a reusable audit team, deactivate old ones, and maintain the department universe with profiles.",
    "about": "Teams are reusable staff groupings loaded at planning time; departments form the audit universe. Both support full CRUD, active/inactive status and filters.",
    "roles": [
      "admin",
      "cao"
    ],
    "duration": "4 min",
    "prereq": "Sign in as Chief Audit Officer.",
    "steps": [
      {
        "t": "navigate",
        "text": "As CAO, open Audit Teams and create a reusable team with lead and members."
      },
      {
        "t": "action",
        "text": "Deactivate the sample team; historical assignments remain."
      },
      {
        "t": "action",
        "text": "Switch to System Administrator. Open Departments & Offices; add a department, edit its head and budget, deactivate it and open the profile."
      },
      {
        "t": "action",
        "text": "Use the separate System study workflow to manage units and studies. Return with the back button."
      }
    ]
  },
  {
    "id": "users-permissions",
    "icon": "🛡",
    "title": "Users, permissions and the activity trail",
    "intro": "Administer accounts, tune what each role may do (including who can send reminders), and audit everything via the activity and communication logs.",
    "about": "The administration surface: user lifecycle, the editable permission matrix that drives every action button in the app, the complete activity trail, the reminders & escalations log, and login history with IP / browser / device.",
    "roles": [
      "admin"
    ],
    "duration": "6 min",
    "prereq": "Sign in as Arjun Verma (System Administrator).",
    "steps": [
      {
        "t": "navigate",
        "text": "As administrator, open Users & Roles. Add a user, reset password, deactivate and reactivate. The last administrator and current account have safety guards."
      },
      {
        "t": "action",
        "text": "Open Roles & Permissions, select Junior Audit Officer, toggle Send reminders and restore the original value."
      },
      {
        "t": "action",
        "text": "Open Activity Log, filter/search, inspect a record, then open Reminders & Escalations and Login History & Sessions."
      },
      {
        "t": "action",
        "text": "Open Settings → Data for backup and validated restore; use Developer for simulated SSO/email and transaction feed import. Never reset a real workspace merely to try a demo."
      }
    ]
  },
  {
    "id": "documents-messages",
    "icon": "🗂",
    "title": "Documents and messaging",
    "intro": "Version documents with notes, share them with notifications, and run direct + group conversations with the people picker.",
    "about": "The collaboration layer: a versioned document repository with inline preview (PDF, images, Word, CSV, text) and an internal messaging module with direct and group threads that sync live across tabs.",
    "roles": [
      "admin",
      "cao"
    ],
    "duration": "5 min",
    "prereq": "Any account.",
    "steps": [
      {
        "t": "navigate",
        "text": "As CAO, open Documents, filter PDF and preview the National Audit Manual."
      },
      {
        "t": "action",
        "text": "Upload a new version with a note, then open Share. Set View for Sunita Devi and Save access. View permits reading/download, Edit permits revisions when role allows."
      },
      {
        "t": "action",
        "text": "As administrator, upload a document with record reference, physical location and permanent retention. Archive, filter Archived records, then Restore. Protected files cannot be deleted."
      },
      {
        "t": "action",
        "text": "Switch to CAO. Open Messages from the topbar and create a group with Priya Yadav and Sunita Devi. Send a message and verify the conversation."
      }
    ]
  },
  {
    "id": "discussion",
    "icon": "💬",
    "title": "Team discussion inside an audit",
    "intro": "Keep the conversation with the work: post to the audit team chat and watch every workspace action feed the action history.",
    "about": "The Activity tab is the audit’s own chat. Combined with the Overview action history, it gives a complete picture of who did what and what was said, in one place.",
    "roles": [
      "admin",
      "cao",
      "senior",
      "junior"
    ],
    "duration": "2 min",
    "prereq": "Sign in as a member of an audit team (e.g. Priya Yadav).",
    "steps": [
      {
        "t": "navigate",
        "text": "Open any active audit and switch to the Activity tab."
      },
      {
        "t": "action",
        "text": "Post a message to the team — the chat shows sender names and roles, with your own messages aligned right."
      },
      {
        "t": "observe",
        "text": "Open the Overview tab: every checklist update, evidence upload, finding and review action also lands in the action history — nothing in the app is untracked."
      }
    ]
  },
  {
    "id": "committees-returns",
    "icon": "🏛",
    "title": "Manage audit committees and periodic returns",
    "intro": "Edit and review streamlined Audit Committee constitutions (with role-gated icon actions) and assign, submit, and accept a Periodic Return.",
    "about": "Audit Committees focus strictly on committee constitutions, members, and decision policies (without meetings), with icon-only edit and delete controls for authorised leaders. Periodic Returns can be configured during Plan New Audit or assigned directly from the Periodic Returns page and tracked through submission and acceptance.",
    "roles": [
      "admin",
      "director",
      "cao"
    ],
    "duration": "4 min",
    "prereq": "Sign in as Rajesh Kumar Singh (Chief Audit Officer), Audit Director, or System Administrator.",
    "steps": [
      {
        "t": "navigate",
        "text": "Open Audit Committees from the sidebar and review the constitution cards."
      },
      {
        "t": "action",
        "text": "Click the icon-only Edit committee button, update the constitution order reference, and Save changes. Open View constitution to inspect named members and policy details."
      },
      {
        "t": "navigate",
        "text": "Open Periodic Returns from the sidebar and click Assign Return."
      },
      {
        "t": "action",
        "text": "Select Health & Family Welfare, set Quarterly frequency, enter the return title and instructions, and click Assign Return."
      },
      {
        "t": "action",
        "text": "Click Submit return on the newly assigned card with a compliance summary, then click Accept return and confirm the Accepted status."
      }
    ]
  },
  {
    "id": "v03-retention",
    "icon": "",
    "title": "V-0.3 reference data and retention",
    "intro": "Review automatically initialized workspace data and record a retention designation without altering an issued report.",
    "about": "The starter workspace includes illustrative audit, para, receipt, committee and return records. Department and designation terminology comes from public UP sources. Retention designation is administrative metadata, not destruction or modification of a signed original.",
    "roles": [
      "admin"
    ],
    "duration": "3 min",
    "prereq": "Technical administrator; use a disposable demo workspace.",
    "steps": [
      {
        "t": "navigate",
        "text": "Open Settings, Developer, Workspace seed data."
      },
      {
        "t": "action",
        "text": "Review the Reseed data option. It replaces all local data after confirmation; the demonstration does not reset the workspace."
      },
      {
        "t": "navigate",
        "text": "Open Settings, Data, Retention and archive register."
      },
      {
        "t": "action",
        "text": "Select the minor irrigation inspection report, record a permanent training retention policy and archive designation."
      },
      {
        "t": "observe",
        "text": "Confirm archive history, then restore the designation without changing the issued report."
      }
    ]
  },
  {
    "id": "v03-reviewed-source",
    "icon": "",
    "title": "Reviewed rule source and checklist reference",
    "intro": "Register a source, obtain independent review and link the exact applicable version.",
    "about": "Source claims are not certified by the prototype. Review authority, effective date and document reference must be recorded; the linked revision stays stable.",
    "roles": [
      "admin",
      "cao",
      "senior"
    ],
    "duration": "5 min",
    "prereq": "Preloaded reviewed accounts; reference.manage and reference.review explicitly granted to both base role and named appointments. Isolated demo has fictional grants.",
    "steps": [
      {
        "t": "action",
        "text": "As administrator, open Settings > Developer and confirm the workspace seed data option is available."
      },
      {
        "t": "switch",
        "text": "Sign in as v03-cao@demo.invalid."
      },
      {
        "t": "action",
        "text": "Rules & Government Orders: register the synthetic order, effective date and external source. Submit for independent review."
      },
      {
        "t": "switch",
        "text": "Sign in as v03-chair@demo.invalid and approve with verification reference."
      },
      {
        "t": "switch",
        "text": "Sign in as v03-lead@demo.invalid, open Financial audit of minor irrigation works and Fieldwork → Checklist."
      },
      {
        "t": "action",
        "text": "Select the reviewed rule revision and Link exact revision; confirm the linked version."
      }
    ]
  }
]

export const GUIDE_ROLES = {
  "admin": "System Administrator",
  "director": "Audit Director",
  "cao": "Chief Audit Officer",
  "senior": "Senior Audit Officer",
  "junior": "Junior Audit Officer",
  "coordinator": "Department Coordinator"
}

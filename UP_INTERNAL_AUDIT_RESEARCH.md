# Uttar Pradesh Internal Accounts and Audit: research and prototype mapping

> **Implementation handoff, 3 December 2026.** Reviewed against `gap` at `a25608c19b67cc8bfb42e85a2d2700729d141d75`. This is a research and implementation plan, not a statement that the proposed features are already implemented or approved government procedure. Retain the existing research below. The current phase is React + browser-local IndexedDB only; no backend, live integration, actual government communication or real employee data. Before implementing any new feature or changed authority, ask the owner once for all decisions in the consolidated decision table; record the answers. Fix existing correctness/authorization defects separately. See PROJECT_GAP_REPORT.md and TENDER_REQUIREMENTS.md; do not reopen completed tickets merely because this report references them.

## V-0.3 implementation log

- Base: V-0.2.1, `d1e18bc1976652e3e89839441e8ff13ece68c920`. Working branch: V-0.3. Direct incremental commits as requested; no release or merge. Lead-only self-review, no subagents. GitHub connector and Actions are available; local git remote failed DNS resolution.
- Owner requested all report improvements for the browser-local prototype. DEC-01–11 are approved for development as proposals, not confirmed government orders; exact statutory powers, actual masters, deadlines, quorum and formats remain unverified and must stay configurable or pending. DEC-12 / G01–G03 deferred per scope. No production data or live integrations.
- Baseline: V-0.2.1 prior run 47087075607 failed at tender-check.mjs:28 (fill on district select); unit/build/guide/recovery/offline passed, workflow demos passed. New branch CI initially not configured.
- **UP-BASE01 (prerequisite)**: enable existing verification on V-0.3 and update district test to select the real option, preserving the assertion. Acceptance: existing CI suites execute on V-0.3; tender test continues past district selection. Status: Done (test baseline) at commits `44b1e3dd24657040c0e0b9efc70d62cec6213bd3` and `5fa86cc46e8bac5d67aedf599bcd37edf48a573b`. Run 47090185107: unit, build, guide, recovery and offline all passed; tender reached attachment deletion and failed at line 175 due to expected undefined vs actual null. DB get explicitly normalizes missing rows to null; no app defect in that assertion. Follow-up `5fa86cc46e8bac5d67aedf599bcd37edf48a573b` changes only the assertion to the actual contract. Frontend verification run 47090488287 passed every step, including tender and offline. All workflow demo jobs passed in run 47090488283. Baseline app unchanged. No app behavior changed.

## Primary sources
- [UP Finance Department, Vitt Path 2011, internal audit section, pp. 340–344](https://budget.up.nic.in/vittapath/pdfs/28P328-343.pdf). Historical government orders and internal audit committee model.
- [Directorate transfer circular, 31 May 2025](https://upidadv.up.gov.in/upload/PublicationRequest/169390/Adobe%20Scan%2031%20May%202025638843130590873394.pdf). Confirms Director, Additional Director, audit, accounts and assistant accounts officer cadres and district/office postings.
- [NIC district portals](https://uttarpradesh.s3waas.gov.in/) and [Government directory: districts](https://igod.gov.in/sg/UP/E042/organizations). 75 districts; [Sultanpur administrative chart](https://sultanpur.nic.in/organisation-chart/) confirms 18 divisions.
- [Government department directory](https://igod.gov.in/sg/UP/E003/organizations), [directorates](https://igod.gov.in/sg/UP/E004/organizations), [UP e-office dashboard](https://uplc.up.gov.in/en/eoffice-dashboard), [Nivesh Mitra departments](https://www.niveshmitra.up.gov.in/information/departments). Department existence, not a complete audit jurisdiction register.
- Directorate website: https://upiaad.up.gov.in (not accessible during research).

## Audit workflow
1. Departmental internal audit officer prepares risk-based annual calendar for Director approval.
2. Audit staff examine records under departmental audit supervision; check receipts, expenditure, cash, payroll, inventory and relevant financial controls.
3. Findings are communicated and reports issued. Audited offices provide record-based replies, corrective actions and recovery details where applicable.
4. Ordinary Part II(B) objections are monitored by a Head of Department-led subcommittee (monthly); serious Part II(A) objections are reviewed by a Secretary-led departmental internal audit committee (quarterly).
5. Directorate analyzes quarterly progress and irregularities and routes state-level reporting through the State Internal Auditor. State-level committee monitors compliance.
6. Government-directed special audits are also within the described remit.

The 2011 guidance cites orders dated 15 January 2003, 20 October 2003, 19 May 2003 and 3 November 2004. Verify current amendments, exact report templates, approval and disposal powers before implementing mandatory committee workflows. CAG external audit and Local Fund Audit are not interchangeable with this directorate.

## Prototype data and roles
The shared master holds 75 district names grouped into 18 divisions; custom districts are supported. Users have district, department, designation and office/posting. Department units can use the same master. Designations are not new RBAC roles; existing permissions are retained, and suggested role mappings in the synthetic directory are only illustrative. No authority is inferred from a designation string. The seed directory includes 20 example department/office groups, district treasury and district administration units, and fictional accounts for all districts. The additional directory is not an official staffing or jurisdiction list. No real employee names or contacts are copied. Existing local workspaces can add the fixtures via Users & Roles without resetting.

## Questions for requirements gathering
- Actual sanctioned office list, department-wise auditee register, district/division assignments and responsibility boundaries.
- Whether accounts cadre staff are app users and whether they submit or only review records.
- Who approves annual plans, signs reports, verifies replies, settles ordinary and serious paras and closes the audit.
- Exact Part II(A)/II(B) classification, committee agenda, minutes and disposal evidence.
- State, departmental, divisional, district and office-level data access rules; delegated broadcast authority.
- Quarterly return deadlines and current prescribed formats.


## 1. Evidence and confidence register (updated research)

The institution is **आन्तरिक लेखा एवं लेखा परीक्षा निदेशालय, उत्तर प्रदेश**, under the state Finance Department. Its oversight of audit and personnel postings should not be confused with the organizational ownership of every audited office. District geography is not an audit jurisdiction chart.

| ID | Evidence (date and location) | Application implication | Confidence and boundary |
|---|---|---|---|
| S1 | [Finance Department, Vitt Path 2011](https://budget.up.nic.in/vittapath/pdfs/28P328-343.pdf), printed pp. 340–345, PDF pages 13–18 (1-based). Images of pp. 341–345 inspected in this review. | Authority, risk/annual planning, inspection scope, quarterly returns, objection categories, committees and statewide monitoring. | Historical official guidance; not proof of latest delegated powers or prescribed forms. |
| S2 | [Directorate press notice, 31 May 2025](https://upidadv.up.gov.in/upload/PublicationRequest/169390/Adobe%20Scan%2031%20May%202025638843130590873394.pdf), PDF p. 4 inspected. | Accounts/audit/assistant accounts officer cadres have postings in departments and districts; transfer history matters. | Official recent notice; transfers occur on Manav Sampada, not a reason to build HRMS here. |
| S3 | [UP Government yearbook, Uttar Pradesh 2021](https://information.up.gov.in/admin/UploadDocument/OtherPress/compressed_18062025010259varshiki3.pdf#page=318), finance section around printed pp. 284–286; online copy uploaded 2025. | Directorate oversight, manuals, departmental supervision, special reviews, standards, returns, personnel functions. | Historical government text; screenshot retrieval failed, extracted text read. Exact quarterly due date and any inconsistent reference period need current confirmation. |
| S4 | [CAG Civil audit, year ended 31 March 2003, chapter V](https://saiindia.gov.in/uploads/old_reports/state/Uttar_Pradesh/rep_2003/civil_CHAP5.pdf), pp. 140 onward. | Evidence of weaknesses in departmental manuals, defined duties, coverage and follow-up. | Independent historical review of the internal audit function; not a current internal audit manual. Screenshot retrieval failed; extracted text used. |
| S5 | [UP Information and Public Relations Department, official functions](https://information.up.gov.in/hi-about-us.aspx), audit cell section. | Concrete example of district office records being audited and irregularities sent for quarterly review. | Department-specific example, not statewide universal reporting chain. |
| S6 | [NIC UP district portals](https://uttarpradesh.s3waas.gov.in/), [Government district directory](https://igod.gov.in/sg/UP/E042/organizations), [department directory](https://igod.gov.in/sg/UP/E003/organizations), [directorate directory](https://igod.gov.in/sg/UP/E004/organizations). | District, division, department and office masters. | Geography and organizational existence only; no complete directorate auditee roster. |
| S7 | [UP Financial Handbook, Vol. V Part I, section XIII](https://budget.up.nic.in/Fin_H_Book/volume5/part1/017.html). | Reference library candidate for audit objection/recovery handling. | Do not import provisions blindly across audit types; verify applicability and amendments with Finance. |
| S8 | [Directorate website](https://upiaad.up.gov.in), [Manav Sampada](https://ehrms.upsdc.gov.in/). | Potential official masters/postings reference. | Current comprehensive role orders, auditee roster, APIs and disposal forms not obtained; no integration assumed. |

S1 records a historical minimum 10% internal audit instruction (29 January 2001), annual calendar approval (20 October 2003), state oversight (15 January 2003), serious-para committee (19 May 2003) and ordinary-para subcommittee (3 November 2004). Configure coverage target and period definitions only after obtaining current orders and denominator. S3 supports departmental supervisors and directorate coordination; S2 confirms staff cadres, not audit-signing authority. S5 reinforces quarterly monitoring. The previous source list has a short page range; use the corrected full range above.

**Evidence labels used below:** H = historical official procedure; C = contemporary official evidence of organization/cadre; P = proposed software behavior (not government law); V = verified static code finding; Q = requires stakeholder confirmation. Any proposal about quorum, individual closure/signature power, review SLA, approval levels, scopes, or new role is P/Q until the applicable order is supplied. Avoid calling the model statutory. No live procurement, treasury, identity, HRMS or CAG data was accessed.

## 2. Architecture and current code audit

Source paths in the backlog are relative to `client/src/` unless otherwise stated; tests are under `client/test/` or `client/browser-tests/`. The code baseline is pinned above. Use `PROJECT_GAP_REPORT.md` for earlier generic defects and `TENDER_REQUIREMENTS.md` for tender coverage. This review examined relevant pages, shared components, rule modules, route and storage implementation; it is static analysis, not execution or exhaustive line-by-line testing of unrelated components.

| Area | Existing capability to preserve | Specific observed gap |
|---|---|---|
| Identity | permissions.js six roles, MODULES and editable ACTIONS; DataContext.can; planningRules.requireAction; Users.jsx permission matrix; account validation. | Roles/route modules are hard-coded; custom action checks do not express jurisdiction or acting appointments; notice permission is separate hard-coded list. |
| Scope | scopeRules.visibleWorkspace limits coordinator by department; private message and document checks. | Non-coordinators get all audits/findings/observations/reports/transactions; coordinator with same department but different office sees same records; usersNamed unscoped. No division, office or assignment enforcement. |
| Routes and dashboard | App.jsx hash routes; layout.jsx nav; Dashboard.jsx assigned-audit logic, role quick actions. | Several sidebar items lack module metadata (Compliance in particular); App route guard denies junior despite Compliance log-only fallback. Dashboard and global search must use same scope as direct links. |
| Directory | upDirectory.js 75 districts, 18 divisions, designations; DistrictSelect; DepartmentUnits; Users; upDemoDirectory. | District and office are text; no stable posting, auditee register, hierarchy/mandate or effective-dated scope. Existing dummy data grants statewide-like director/cao roles to some illustrative titles. |
| Planning | Planning.jsx Plan/Calendar/Risk/Resources; planFields validates; existing unit/study linkage; pre/post mode; Teams. | Individual audits created directly as Planned, no separately approved annual plan version, assignment order, coverage universe or official target policy. Teams save/toggle/delete uses generic CRUD. |
| Study | SystemStudy.jsx + studyRules: draft/review/return/approve, revision and reviewer separation. | Department-only boundary; no authorized manual version or approver per mandate. |
| Audit execution | AuditDetail tabs Overview, Checklist, Evidence, Findings, Observations, Work Papers, Review, Discussion; workflow.js readiness and locks; evidence attachments and GPS; checklist assignment. | Tabs show internal material to all users allowed into audit; mutation helper checks execute for checklist/evidence but not every operation against live role/scope; reviewer separation missing in auditTransition and workpaper transition. |
| Reports | Reports.jsx generate/revise/review/approve/final; reportWorkflow frozen v1 snapshot and different approver/issuer; reportWorkbook Excel; reportBody print/Word; signature helper. | Generation, templates, deletion use generic CRUD; transition uses captured grants and visible data; frozen snapshot includes broad collections; reportBody uses full snapshot for portfolio sections, workbook uses limited coordinator-only filter. No formal issue/receipt dispatch or scoped versions. |
| Closure | AuditDetail.ReviewTab can close Completed against matching Final report; eligibleIssuedReports; legacy closure labels. | Report eligibility checked from captured list outside transaction; no separate live permission check for finalisation in mutate; no complete audit-close/para-disposal distinction in registry metrics. |
| Paras/recovery | findings.js and paraRules.js; Finding category/severity, para/rule reference, responses, receipt references and amount; common categories. | No statutory-part field, committee decision relation, verified evidence workflow, distinct recoverable amount or reversal. findingNext allows Open directly to terminal; observation resolution can mark Non-Compliant as Resolved. |
| Compliance | Compliance.jsx & AuditDetail Observations, ParaFollowup; external references; reminder log and automatic engine. | No office-level ownership; parallel duplicate paths; hard-coded three/fourteen-day thresholds; generic escalation levels; arbitrary closure without verified corrective action. |
| Communication | Messages private membership, notice recipient filters, scheduled local delivery, read tracking and commsLogs. | First coordinator selected by department in multiple pages; broadcast authority ignores scoped appointments; no acknowledgment vs open distinction; notice schedule cannot run with browser closed. |
| Monitoring | Dashboard, Analytics/AI risk, CSV and structured Excel; local transaction feed; activity log. | No formal FY quarterly submission/freeze, consolidated bank of paras, distinct denominator/coverage, jurisdiction filters; recalculate action in Analytics is log/toast around derived scores, not governed risk assessment. |
| Persistence | db.STORES, guardedMutation, local restore and BroadcastChannel; backup file bytes and metadata. | No proposed new collections yet; backup v1 requires most stores; data provider generic write functions aren't security boundary. Browser-local RBAC cannot enforce real confidentiality. |

## 3. Proposed role and jurisdiction model

### 3.1 Principles

Do not create a separate global application role for every designation or rely on rank numbers to confer powers. A person's **cadre**, **designation**, **posting**, **functional role**, **scope**, **assigned audit**, and **committee membership** are distinct. The same account can have multiple time-bounded appointments only if specifically authorized. A person posted to a department for internal audit is not automatically its auditee, and an accountant assigned to audit duties is not automatically allowed to approve their own accounts. No access follows merely from a string like "Director", "DDO", or a district name. Confirm the current delegation order before enabling any approval.

Recommended new functional keys (P/Q): `state_oversight`, `director`, `delegated_director`, `department_audit_supervisor`, `audit_lead`, `auditor`, `auditee_head`, `ddo`, `accounts_preparer`, `committee_secretariat`, `committee_member`, `admin`. Chair/member/secretary powers are **committee appointment capabilities**, not globally privileged roles. Optional readonly observer can be an explicit grant, never implicit. Existing coordinator stays as restricted liaison; current six keys remain readable during migration. Mapping to target roles must be reviewed per person, not automatically inferred from dummy designation. The system administrator manages configuration and recovery; no automatic business approval in the target model. Preserve a local emergency recovery mechanism with separate logs and explicit authorization, not a hidden bypass.

### 3.2 Responsibilities and home experience by designation

Each row lists proposed app experience, permitted changes, view-only material and explicit denials. All actions additionally require the relevant scope and workflow state. Suggested roles are not verified government authority. Committee roles refer to assigned meetings only.

| Designation / actor | Functional assignment | Landing dashboard and pages | Create/edit/decide | View only / never |
|---|---|---|---|---|
| State Internal Auditor (राज्य आन्तरिक लेखापरीक्षक) | state_oversight | State dashboard, consolidated quarterly/annual returns, state committee, directives, notices | Return/forward reviewed state returns; issue approved directives under grant; record state decisions if appointed | Drill down authorized summaries; no routine fieldwork editing or unilateral departmental para closure |
| Director, Internal Accounts and Audit (निदेशक) | director | State audit universe, annual plans awaiting approval, review/report issue queue, quarterly consolidation, committee participation | Approve/return annual plan, assign delegated reviewers, issue reports if empowered, submit consolidated return, authorized broadcast | Approved fieldwork/history read-only; no own draft approval or direct edit of issued reports |
| Additional Director (अपर निदेशक) | delegated_director | Delegated portfolio, approval queue, exception/aging view | Review/return, approve or issue only explicit valid delegation, coordinate assigned departments | Other portfolios hidden; no unrestricted statewide notice/approval by title |
| Financial Controller (वित्त नियंत्रक) | department_audit_supervisor or finance review appointment | Own department risk, finance checks, work-paper/recovery verification, committee agenda | Review evidence, verify amounts, request corrections; vote/record concurrence under membership | Cannot alter audit findings silently or settle serious objections individually |
| Chief Accounts Officer (मुख्य लेखाधिकारी) | department_audit_supervisor or auditee head, depending on appointment | Department accounts/controls, assigned review queue, returns | Supervise/control review if auditor-side; approve departmental replies if auditee-side; no conflicting role on same case | Read issued items and scoped financial evidence; no automatic statewide audit powers |
| Chief Audit Officer (मुख्य लेखा परीक्षा अधिकारी) | department_audit_supervisor | Department plan/calendar, teams, audit review, para backlog, quarterly return | Draft departmental plan, nominate teams, return/approve fieldwork if assigned, review responses and draft return | Cannot approve own work or dispose a para without confirmed authority |
| Internal Audit Officer (आन्तरिक लेखा परीक्षा अधिकारी) | department_audit_supervisor or audit_lead | Department annual plan, audit assignments, risk, reporting and follow-up | Prepare plan, conduct/supervise assigned audits, classify draft paras, compile quarterly return | Director's plan approval, final issue and committee decisions read-only unless separately delegated |
| Assistant Accounts Officer (सहायक लेखाधिकारी) | audit_lead, auditor or accounts_preparer per appointment | My audits or my office records; task list and due dates | Draft/review workpapers when assigned; prepare returns/records according to side | No automatic approval or settlement; never review own work |
| Senior Auditor (ज्येष्ठ लेखा परीक्षक) | audit_lead or auditor | My audits, checklist, evidence, work papers, findings, draft report, discussion | Assign engagement tasks if lead, record evidence and draft paras, submit to independent reviewer | Other audit records hidden; cannot issue final report/settle para by default |
| Auditor (लेखा परीक्षक) | auditor | My assigned checks, document requests, evidence, work papers, draft paras, notices | Complete own assigned tasks, draft work papers/findings, submit to lead | Read authorized audit context; no team management, review approval, issue or closure |
| Accountant (लेखाकार) | accounts_preparer or auditor only on distinct appointment | Office document requests, reply drafts, receipt and recovery evidence; assigned audit tasks if auditor-side | Prepare records and replies, upload evidence, submit to DDO/head; audit draft tasks only under grant | Cannot certify own accounting or approve para disposal |
| Assistant Accountant (सहायक लेखाकार) | accounts_preparer | Assigned requests and drafts, own office documents | Enter supporting records and drafts, forward to accounts officer | No official reply approval, recovery verification or committee decision |
| Principal Secretary / Secretary (प्रमुख सचिव / सचिव) | departmental chair appointment | Department executive dashboard, Part II(A) agenda, quarterly committee, pending directives | Chair assigned committee, confirm minutes/decision under approved rules | Read issued reports/verified case dossier; no editing audit evidence or other departments |
| Head of Department (विभागाध्यक्ष) | auditee_head and ordinary committee chair appointment | Department compliance, Part II(B) monthly agenda, office reply queue, escalations | Review office replies, coordinate corrective action, chair assigned subcommittee | No unilateral audit alteration or Part II(A) disposal |
| Head of Office (कार्यालयाध्यक्ष) | auditee_head | Own office audits, issued paras, reply approvals, outstanding requests, receipts | Assign office responses, approve and submit departmental reply if authorized | No other office data or internal draft work papers |
| Drawing and Disbursing Officer (आहरण एवं वितरण अधिकारी) | ddo | Own DDO code/office, record requests, financial objections and recovery submissions | Prepare/submit or certify response per delegated rule, upload vouchers and receipts, request extension | No audit finding editing/verification, committee approval or cross-office view |
| Department Coordinator (existing generic app role) | liaison | Own granted office/department, response queue, notices, documents | Coordinate/draft/forward; official submission only explicit grant | No approval, issue, settlement or internal audit workspace by default |
| Chief Secretary (मुख्य सचिव) | state committee chair | State committee agenda and state monitoring | Confirm state committee proceedings when appointed | No automatic individual para closure or fieldwork edit |
| State committee members (Agriculture Production Commissioner; Principal Secretary Finance; designated Social Welfare and Tax/Registration authorities; Secretary Finance/Audit; Special Secretary Finance/State Internal Auditor) | committee_member or convenor as recorded | Assigned state meeting, briefing and directions | Comment/concur/record proceedings as appointment permits | No global power outside meeting/portfolio; current membership to verify |
| Nominated departmental officer / audit-connected officer acting as member-secretary | committee_member / committee_secretariat | Assigned committee, agenda preparation, case bundle, minutes draft | Draft agenda, record attendance, circulate minutes; confirm only if authorized | No unilateral decision or independent disposal unless explicitly delegated |
| System administrator (software role, not audit cadre) | admin | Users/Roles, scope registry, masters, diagnostics, backup, activity/security | Manage accounts, grants, reference data, recover demo | No business sign-off by default; read audit contents only separately granted or approved break-glass |

Notes: the historical committees in S1 are not a permanent user group with unlimited access. A secretary can be chair for one department and not another. For an auditee who is also a committee member, restrict access to the official case bundle and record conflict/recusal rather than allowing self-verification. Separate current demo roles from future roles in UI and documentation.

### 3.3 Proposed page-level access matrix

Legend: **M** = manage/create/edit within scope; **A** = authorized transition/approval, no unrestricted record edit; **R** = read-only; **T** = own assigned tasks/drafts; **S** = submitted/issued content only; **C** = committee case bundle only; **–** = hidden and direct route denied. Combined entries indicate allowed functions, not blanket rights. Scope for each column is stated below. All active users get their own Profile, authorized Guide, personal notifications and permitted messaging; no general access to other accounts' inboxes.

| Page / section (route) | State oversight | Director/delegate | Dept audit supervisor | Audit lead | Auditor | Auditee head/DDO | Accounts/liaison | Committee-only | Admin |
|---|---|---|---|---|---|---|---|---|---|
| Dashboard /dashboard | R/A | R/A | R/A | T | T | T/A | T | C | M (system) |
| Departments /departments, /department/:id | R | R | R | R | R | R own | R own | C | M masters |
| Auditee/office register, postings & grants (new admin subpages) | R summary | R/M proposed registry request | R/request changes | R | R own | R own/request | R own | – | M |
| System study /department/:id/study | R | R/A delegated | M/A | M/T | T | S/comment | T supplied records | C | – |
| Planning /planning annual plan | R | A | M | T propose | R assignment | S | – | C plan review | – |
| Calendar /planning?tab=calendar | R | R/A change | M | R/T | R assigned | S own schedule | S own schedule | C | – |
| Risk and resources /planning?tab=risk,resources | R | A/R | M | T/R | R task | S approved request | – | C | – |
| Teams /teams | R summary | R | M | R/T assign audit tasks | R own | – | – | – | R directory only |
| Audits /audits, /audit/:id | R | R/A | M/A | M/T | T | S | S/T | C | – |
| Findings /findings | R | R/A authorized | M/A review | T draft | T draft | S/M reply | S/T draft | C | – |
| Compliance /compliance | R/A | R/A | M/A | T verify | T evidence | M reply | T draft | C | – |
| Reports /reports | R consolidated | A issue | M/A review | M draft | T contributions | S | S own | C | – |
| Documents /documents | R authorized | R/M scoped | M scoped | M scoped | T | M own reply docs | T | C | M metadata, not contents |
| Analytics /analytics | R | R/A policy | R/M risk | R assigned | – | R own approved summary | – | C | R technical |
| Notices /notices | R/A delegated send | M authorized | M within grant | R | R | R, send only grant | R | R | M technical, official send only grant |
| Committee registers and meetings (new /committees) | R/C/A | C/A appointment | C/T secretary | C invitation | C invitation | C/A appointment | C invitation | C/A assigned | – |
| Quarterly returns (new /returns) | A forward | A consolidate | M submit | T inputs | T inputs | R own | T requested inputs | C | – |
| Users & Roles /users | – | R approved staff directory only | R own staff | R team | – | – | – | – | M |
| Activity /activity | R scoped business | R scoped business | R scoped business | R engagement timeline | R own task history | R reply history | R own | C minutes history | R system |
| Settings /settings | – | – | – | – | – | – | – | – | M |

For the target model: state oversight is statewide aggregate by default, director statewide when expressly granted, delegate assigned portfolio, supervisor assigned department(s) or unit subtree, lead/auditor assigned engagements and tasks, head/DDO authorized office subtree or DDO codes, accounts/liaison individual assigned office/tasks, committee member assigned case/meeting, admin technical access. No default scope should be statewide for newly created personnel. A role with no valid grant gets own profile/notice only and an explanatory empty state.

### 3.4 Audit workspace tab-level access

| Tab | Director/supervisor | Lead | Auditor | Auditee head/DDO & preparer | Committee |
|---|---|---|---|---|---|
| Overview | R, A scoped | M engagement metadata only if allowed | R assignment | S approved schedule/official status | C |
| Checklist | R; review/return | M own team | T assigned | Hidden | C excerpts |
| Evidence | R; review, no destructive editing | M during fieldwork | T assigned uploads | S shared requests/own uploads only | C redacted bundle |
| Findings | A quality/classification review | M draft/submit | T draft | S issued paras, replies | C and appointed decision |
| Observations | A verify/refer | T verification assignment | T evidence | S/M reply or T draft | C and appointed decision |
| Work Papers | A independent review | M draft/submit; no own review | T assigned | Hidden | C excerpts only |
| Review | A permitted transition | A submit | R status | S issued report receipt | C |
| Discussion | M internal | M internal | M internal | Separate auditee correspondence only | Meeting-specific discussion |
| New Record Requests | R/M oversight | M issue and accept | T request drafts | M assigned supply/submit | C supplied bundle |
| New Issue & Closure | A delegated issue/close | T prepare | R status | S acknowledge | C decisions only |

Internal discussion and work papers must not be exposed because an audited office has a report or evidence grant. Separate recipients, versions, export policies and redacted excerpts.

## 4. End-to-end target workflows and state separation

These are target state machines (P) derived from S1–S5 and existing code, not prescriptions of statutory authority.

| Object | Proposed sequence | Actor / invariant |
|---|---|---|
| Annual plan | Draft → Submitted → Returned or Approved → Active → Superseded/Archived | Dept audit supervisor submits, director/delegate approves independent of author. Amendment has parent version and reason; approved baseline stays immutable. |
| Engagement | Proposed → Planned (approved version) → Scheduled/Assigned → In Progress → Under Review → Returned/In Progress or Completed → Closed | Existing Completed = quality approval of fieldwork. Closed = engagement closed against issued report, not all paras disposed. Exceptions/withdrawal require reason. |
| Record request | Draft → Issued → Partially supplied → Submitted → Accepted/Deficient → Complete; overdue computed | Lead requests, office supplies, independent auditor verifies; deficiency preserves earlier files. |
| Work paper | Draft → Submitted → Returned or Reviewed → Approved | Existing reviewed/approved states retained; maker cannot approve own item. |
| Report | Draft → In Review → Returned/Draft or Approved → Final/Issued → Superseded by corrigendum | Freeze reviewed version; different maker/reviewer/issuer as configured. Receipt acknowledgment tracked separately. |
| Internal para | Draft → Quality reviewed/classified → Issued → Reply due → Reply submitted → Under verification → More information or Verified → Committee referral → Decision recorded → Disposed or Open/Deferred | Part II(A/B) routes to applicable body; decision and verification separate. No direct close on payment alone. |
| Recovery | Proposed/Claimed → Evidence submitted → Verified or Rejected → Adjusted/Reversed (new entry) | Track receipt allocation in paise; no terminal para by implication. |
| Meeting | Draft → Agenda published → Held → Minutes draft → Confirmed → Action follow-up/Closed | Appointed members, date, attendees, conflict/recusal, decision per case, confirmed signed/reference minutes. |
| Return | Draft → Submitted → Returned or Accepted → Consolidated → Forwarded → Superseded revision | Department IAO → Director → State Internal Auditor → government/state committee, as approved. Immutable submission snapshot with period and as-of date. |

External CAG/AG and Local Fund Audit references: source-specific namespace, report/para number, owner and external status; separate registers. Do not imply the internal committee can dispose an external objection merely by closing an internal follow-up. Reconcile related external references without duplicating financial amounts or overriding authoritative external status.

## 5. Implementation backlog (execute one ID at a time)

Every unchecked ticket is open. P0 = correctness and access foundations; P1 = core workflow; P2 = monitoring, operations and usability; P3 = deferred production dependencies. F = repair of existing behavior; N = new feature or policy change (owner approval needed before coding). Dependencies are prerequisites, not permission to implement all in one step. For a small model: fetch the named code and tests, reproduce the stated issue (or document baseline), implement only the listed scope, unit test pure rules, browser-test actual route/modal, run regression suite, check backup/reload, commit one ticket and update this report with commit/test evidence. Preserve visual design and existing data. Do not mark existing feature absent when it exists in partial form.

### Group A — authorization, role separation and scope (P0)

#### UP-A01 · P0 · F · Inventory and centralize current authorization
- Evidence V: permissions.js, App.jsx, layout.jsx, DataContext.can, planningRules.requireAction; Compliance.jsx log-only fallback conflicts with route guard; sidebar metadata incomplete.
- Implement single permission resolver for current six roles first; distinguish module visibility and action grants, current active user from fresh store. Route, nav, buttons and mutation use same rule. Unknown actions deny. Add explicit communication-log route/view if retained by owner; junior should never see a dead link.
- Acceptance: enumerate every existing route for six roles; direct hash navigation agrees with sidebar; revoke action in a second tab while dialog is open, then confirm write is rejected. Existing permission records and admin recovery preserved. Test permissions and browser route matrix.
- Depends: none. Related old I07/I10; no new roles in this repair.

#### Implementation record
- Status: Done. Application commit `f1ac6b9420e60c5c91879ce07cfd90ddf17b3327`; browser harness follow-up `c3a9dee15db53c02d81d282b5b441c5b93c54582`.
- Branch: V-0.3. Starting revision: `5fa86cc46e8bac5d67aedf599bcd37edf48a573b`.
- Revalidation: actual `/compliance` was intentionally open with junior log-only fallback, not denied. Keep URL and explicitly separate complianceLog from full compliance. Shared route policy, effective editable grants and guarded role-permission edits; existing admin recovery unchanged. Unknown actions and inactive/unknown users denied. Global search and planning links use route policy. Notice broadcast authority and full mutation coverage belong to F04/A04, not this ticket.
- Files: permissions.js, planningRules.js, DataContext.jsx, App.jsx, layout.jsx, Users.jsx, Audits.jsx, Dashboard.jsx, Compliance.jsx, permissions.test.js, permissions-check.mjs, frontend-verification.yml.
- Added unit tests and actual Playwright matrix (six roles, all routes, permission revocation/restoration in two tabs against open study editor). Candidate `f1ac6b9420e60c5c91879ce07cfd90ddf17b3327` run 47091107701: unit/build/guide/offline passed; six-role navigation loop completed, but test stopped at invisible checkbox interaction (CSS switch input is 0×0). Corrected browser test to click visible label and assert checkbox state, without weakening the revocation assertions. Recovery and tender skipped on failed run; rerun required. CI required; local clone unavailable (DNS). Self-review only. Final frontend verification run 47091412189 passed: 76/76 unit tests, guide synchronization, production build, six-role route/sidebar matrix and live cross-tab revocation/restoration, recovery, tender workflows and offline shell. Combined and independent workflow demos passed on application-identical commit f1ac6b9 (run 47091107704). Follow-up changed browser test only; its duplicate demo run was still executing at this checkpoint. All A01 acceptance checks passed; broader live authorization of generic writes remains A04. Next: UP-B01 (dependency for A02/A03).

#### UP-A02 · P0 · N · Role/appointment schema and safe migration
- Evidence H/C S1/S2/S3; upDirectory.DESIGNATIONS only suggestions; Users.jsx single role and rolePermissions keyed by role. Depends A01.
- Add roles/capabilities registry (or extend current records compatibly) and effective-dated appointments with stable id, userId, roleKey, sourceOrderRef, side (audit/auditee/technical), start/end, active status, grant scope IDs. Separate committee membership. Add admin role templates and assignment editor with preview of access, no custom code expressions. Record explicit review of legacy roles; retain legacy demo mappings as labelled compatibility mode until approved, migrate unmapped users to deny-by-default rather than silently elevating.
- Acceptance: editing designation never changes grants; expiry or deactivation removes write ability immediately; admin cannot assign business power through a hidden default; last active administrator remains. Old backups import and preserve original role metadata. Test migration fixtures and multi-role appointment selection.
- Q: confirm keys, delegators, acting appointment rules and technical emergency access.

#### Implementation record
- Status: Done for reviewed appointment schema and selection; A03 scope checks and A04 generic mutation authorization remain separate. Starting revision `34f6cad3dd7fae5a456f610f52c5af3512df5d0d`. B01 passed frontend and all demos.
- Reviewed appointments stored within existing account record (no destructive schema migration). Existing six roles are compatibility templates; reviewed business appointments require explicit scope, actions, source reference and effective dates; selected appointment determines effective role, revocation/expiry denies rather than falling back. Technical recovery administrators remain legacy and are deliberately excluded from the business appointment editor. Existing admin demo authority remains until A04/A05 separation. Selection is workspace-wide across tabs, not a per-tab identity.
- Files: appointmentRules.js, permissions.js, planningRules.js, DataContext.jsx, scopeRules.js, backup.js, accounts.js, AppointmentEditor.jsx, Users.jsx, Profile.jsx, App.jsx and appointmentRules.test.js. New grant scope enforcement is the next task A03; generic write coverage remains A04. Candidate `6d385a2`. Self-review identified legacy identity reference contract and unnecessary per-second user re-render; follow-up preserves legacy identity, uses actual canonical geography IDs, protects reviewed grants against old metadata import, locks historical role editing, and adds dedicated appointment browser test. Final frontend run 47096540268 passed 83 unit tests, production build, all role/office/appointment/recovery/tender and offline browser checks. Initial candidate run 47096393521 failed the existing strict identity assertion, corrected in `eaa1ffb`. Demo rerun tracked separately. Next: A03.

#### UP-A03 · P0 · N · Jurisdiction-aware scope rules
- Evidence V: scopeRules.inDepartmentScope only constrains coordinator; reports/documents/comms have their own predicates. Depends A02, B01.
- Define scope grants with scopeKind state/department/division/district/office/audit, target ID and action set; permit a department+district intersection, office subtree or specific audit rather than union of unrelated grants. One matching grant must cover requested action and record; evaluate relationship of child rows via parent audit/office. Deny missing scope and conflicting self-review. Introduce canAccess(user, action, record, workspace, asOf), scoped selectors and assertAccess for commands. Distinguish assigned audit from mere posting. Preserve historical attribution after transfer; access after transfer only explicit historical grant.
- Acceptance: two users in same department in different districts cannot access each other's records; district grant cannot escape department intersection; director delegated to one portfolio cannot open another; unknown/unassigned legacy records show only admin migration queue; committee membership only permits its case bundle. Unit tests plus direct URL, search and export negative E2E.

#### Implementation record
- Status: verified core scope implementation; later committee bundle and report signature checks remain E04/E05 and A06. Starting revision `8b7f5dcb693ff4729e39d277b9e296b3a4f39ef8`.
- Revalidation: reviewed appointments are stored on user rows and selected one at a time. Scope is derived from current canonical parent audit/department/office, not posting label; district/department intersections, office subtree, audit ID and statewide grant supported. Missing/conflicting parent denied; compatibility mode retains previous scope until reviewed. Scoped lists, nested office list, notifications and global search use projection. Sensitive CRUD now checks live selected appointment and old/new record scope within IndexedDB transaction. No authority inferred from title or posting.
- Files: scopeRules.js, permissions.js, DataContext.jsx, paraRules.js, communicationRules.js, studyRules.js, Reports.jsx, ReportSignature.jsx, App.jsx, noticeRules.js, jurisdiction.test.js. Reviewed notice broadcast disabled pending explicit F04 authority; report snapshot/export projection remains A06, typed action authorization A04, committee grants E04/E05. Candidate `e49c463` passed initial unit and build steps; follow-up adds exact browser fixtures for same-department cross-district direct route/search/CSV denial, restricts reviewed legacy report presentation to scoped rows without altering signature bytes, and enforces technical-admin backup export. Legacy full signing payload unavailable to reviewed viewers until A06. Initial application run 47097277415 passed all frontend checks; follow-up `cb7f3c6` run 47097550712 passed unit, build, six-role/office/appointment tests and the new cross-district search/direct route/CSV browser test. Cumulative recovery/tender/offline checks in progress at this checkpoint. A02 workflow demos also all passed in run 47096540359. Next A04.

#### UP-A04 · P0 · F · Make all sensitive writes atomic and live-authorized
- Evidence V: AuditDetail.mutate checks live execute only for checklist/evidence; ReviewTab captured booleans, report generate/template/delete generic save/remove; Findings response updateRecord, findings create and observations save; Teams generic writes; DataContext exposes raw CRUD. Depends A01, then A03 for scoped checks.
- Inventory mutation call sites by action and record type. Introduce typed command functions that read current user, rolePermissions/appointments, parent and referenced rows in idb.guardedMutation. Check revision and transition preconditions, atomically write history/notifications and reject stale role/status. Generic save remains only for non-sensitive data or private internal helper; no destructive mutation without reference check. Use audit review/closure, finding response, report issue and team changes as separate subtasks with corresponding tests; migrate repeated handlers, not visual rewrite.
- Acceptance: stale modal on inactive/revoked actor cannot write; simultaneous actions preserve revisions and notifications; injected unrelated parent ID rejected; interrupted transaction leaves all stores unchanged. Test existing guardedMutation and new commands in IndexedDB fixture.

#### Implementation record
- UP-A04a candidate (atomic command infrastructure and audit review/workpaper/team/discussion mutations). Starting revision `0560f3188b48c2f16cdf93effccdf8d7b5f1a4b5`. A03 final frontend run 47097550712 passed all steps.
- Revalidated actual audit mutator, ReviewTab and workpaper transition handlers. Guarded commands now obtain fresh actor/permissions and commit activity + optional notification outbox atomically; scoped writes still check parent/appointment. Review and closure evaluate latest audit/issued report, fresh actions and workpaper status. Discussion appends against current record; audit revision increments. Existing approval workflow preserved; business-rule segregation refinements belong D02/D05.
- Files: commandRules.js, DataContext.jsx, AuditDetail.jsx, commandRules.test.js. Run 47098043735: unit/build, role matrix, office, appointment, jurisdiction, recovery and offline passed; tender browser timed out locating a newly uploaded document. Follow-up preserves newest-first record order after atomic refresh and corrects explicit null team lead handling. Rerun pending. Continue A04b findings/observation handlers, A04c reports/templates, A04d teams and remaining generic writes after check.
- UP-A04b candidate: re-read FindingsTab, Findings registry, observation creation, permission keys, communicationRules and DataContext. Finding creation/edit/response/status and observation creation now use fresh command actors, live parent validation, revisions and atomic notifications. Finding reminders now use the same atomic communication transaction as observation and audit reminders. Observation resolution already guarded; remaining response/notification details tracked in E03/E07. Unit/build passed on run 47098695697; full browser pending.
- UP-A04c candidate: re-read Reports and reportWorkflow. Draft creation resolves current audit/template and actor; review/approval/issue resolves fresh permissions, current version/revision and full transaction input collections, commits notification/activity together. Template updates/deletion and draft deletion guarded with reference checks; scoped template editing requires state grant. Frozen report content remains A06/D03. CI pending.
- UP-A04d candidate: team creation/edit/deactivate/delete validates fresh actors, members and references; checklist template creation, personal preferences/password, messages and mock integration changes migrated to authorized commands. Generic save/delete fail explicitly, generic update restricted to participant read receipts. Existing team member-role compatibility remains until C04. A04a ordering fix run 47098528398, A04b run 47098695697, A04c run 47098869984 and A04d run 47099175444 passed all frontend checks. Report lifecycle demos 47098869739 passed. Generic write boundary migrated; specific remaining notification and recipient rules tracked E07. A04 core implemented and verified.

#### UP-A05 · P0 · N · Page/section access and role-specific home
- Evidence V: AuditDetail shows every tab, Dashboard role branching and layout search; scopeRules returns complete nested audit records. Depends A03, A04.
- Implement matrices §3.3–3.4 as data-driven capability checks. Project nested data per audience (auditee receives published paras and shared attachments, not internal discussions/draft work papers). Add dashboard queues with counts based on same selectors and role-specific empty states, dynamic navigation labels and action-disabled explanations. Scope user directory to authorized contacts; never expose passwords through UI state intended for rendering.
- Acceptance: each target functional role has at least one browser fixture; auditee cannot access internal tab via hash/query, file preview/download, search, CSV or browser UI; counts match visible records; role switch invalidates stale selection. New data scopes do not make old permitted assigned workflow unusable.

#### Implementation record
- A05 candidate: re-read §3.3/3.4 and live AuditDetail, Dashboard, DataContext, AuthContext, document preview and scope rules. Auditee projection strips internal audit fields, tabs and records; reviewed grants require explicit publication while original demo accounts preserve reply compatibility. Live file read/download uses current scoped projection. UI user rows and current user no longer contain password; quick sign-in is demo-only and credentials remain in IndexedDB for the simulated auth handler. Remaining functional-role granularity, committee bundles and report audience issuance depend on later tickets. Initial candidate 7260367 unit/build and A01–A03 browser checks passed. Follow-up scopes reviewed contact directory, reads authorized metadata and single blob in one readonly transaction, and adds direct-tab/draft-para negative browser test. CI pending. Full nine-role functional distinctions and task-specific controls remain linked to B02/C04/E04.

#### UP-A06 · P0 · F · Scope report snapshots and exports consistently
- Evidence V: reportWorkflow.transitionReport snapshots all five collections from supplied data; reportBody portfolio sections use frozen data unfiltered; reportWorkbook filters only coordinator and portfolio rows. Documents has explicit view grants but oversight broad. Depends A01; A03 for final scoped policy.
- Freeze report-specific projection rather than workspace snapshot; exclude unrelated departments, internal notes not intended for recipients and unrelated personal data. Define public-to-auditee vs internal report template classification. Use same authorized projection in report detail, HTML/Word/PDF/Excel, signature payload and export. Keep legacy signatures/snapshots immutable; render legacy with controlled projection and explicit legacy status, no re-signing in place. Restrict backup export to technical admin and label full backup sensitive.
- Acceptance: create issued report containing two departments in original workspace, export as allowed office user; other office names/paras absent across formats. Frozen content unaffected by later records. Test old signatures and snapshots, report-html/reportWorkbook/backup regressions.

### Group B — organization, postings and audit universe (P0/P1)

#### UP-B01 · P0 · N · Canonical department/office/district identity
- Evidence C S2, geography S6; upDirectory.js, DistrictSelect, DepartmentUnits.jsx, upDemoDirectory.js, accounts.js; unitId already used in planningContext. Depends A01.
- Retain all 75 districts and 18 divisions; introduce stable IDs and alias normalization while preserving manual Other (explicit custom record, no accidental district association). Add auditee office IDs, parentId, office type, departmentId, districtId, division derived, DDO/office code, active and valid-from/to. Department vs directorate vs district office vs treasury vs body are distinct; permit HQ/no-district only explicitly. Convert officeName text into optional reviewed link and historical label; do not infer by name. Provide searchable master with import preview, duplicates/references checks and inactive records.
- Acceptance: 75 unique official district entries; same-name offices in two districts distinct; manual custom district usable and clearly unverified; unit edit cannot orphan linked audits; migration doesn't reset existing data. Test upDirectory, studyRules and backups. Obtain authoritative auditee roster before production.

#### Implementation record
- Status: Done. Application commit `fc9848fbd738d1932bf0be0bd20cb92936f9e3e4`; follow-up `e137c9452c22a00405b2ce4468b16b57caafbf49`. Starting revision `a648fbc18614e679376f7b2705fae8281e14188c`.
- Revalidation: existing units already have stable IDs; use these rather than a second competing store. Add canonical district records with internal stable IDs and explicit aliases, unverified custom IDs, organization type, office codes, DDO, hierarchy, validity dates, and reviewed account office links. Legacy rows project missing metadata without rewriting or reseeding; manual posting text remains unlinked. New office import is per department, previewed and revalidated atomically; no external master or authority assumed. Existing linked offices cannot change district/parent. Backup user projection carries explicit office/district IDs.
- New office directory and unit fields preserve existing routes, unit IDs and controls. Added rule tests; final frontend run 47092949876 passed all steps including dedicated office-directory workflow, backup/recovery, tender, permission matrix and offline shell. No automatic scope enforcement before A03.

#### UP-B02 · P1 · N · Posting and delegation history, separation of duties
- Evidence S2/S3; accounts.js mutable departmentId/district/officeName, Users.jsx. Depends A02, B01, A03.
- Add posting timeline editor: effective date, department, unit, district, cadre/designation, appointing order/reference, status. Transfer closes prior grant, creates new grant after review; show affected open tasks with explicit handover, replacement and reason. Preserve old author labels and audit assignment snapshots. Add conflict-of-interest declaration for audit where preparer/financial responsibility overlaps. Do not implement transfers on behalf of Manav Sampada; local mirror only.
- Acceptance: transfer auditor from Lucknow to Hardoi; new posting doesn't automatically reveal old/new office beyond grants; previous signature and audit history unchanged; expired reviewer blocked; unfinished tasks reassigned with log.

#### UP-B03 · P1 · N · Audit universe and coverage register
- Evidence H S1 pp. 341–343; S5 example; Planning currently based on department and optional unit, no coverage roster. Depends B01, A03.
- Add auditee register fields mandate/reference, eligible FY, cycle/risk category, last audited period/date, next due, responsible IAO, exclusion reason and approving authority. Allow distinct audited object (office, scheme, treasury, institution) with link to owner office; support office without known mandate as pending verification. Coverage target rule stores numerator/denominator definition, period, order ref, effective date; historical 10% only example pending confirmation. Dashboard lists due/uncovered/overlap, not fabricated 100% from 75 districts.
- Acceptance: 10 audited of 100 eligible = 10%, duplicate visits do not double count; excluded/unverified entries show separately; denominator as-of immutable; department/division/district filters reconcile.

#### UP-B04 · P1 · N · Statewide synthetic scenarios and safe demo data
- Evidence V upDemoDirectory seeds 276 additional users and 20 groups; only original small audit fixture has linked workflow; dummy posting role suggestions can overgrant. Depends A02, B01, B03, A05.
- Extend additive demo pack with named fictional office IDs, grants, multiple offices within same department/district, assigned audits, draft/review/issued paras of both parts, verified and unverified recoveries, meetings and quarterly returns; seed deterministic IDs and label every new record synthetic. Give each new functional role one predictable login fixture using demo password. Avoid demo-wide superusers by designation. Expose one-click add, count preview, idempotence and no overwrite.
- Acceptance: all districts have example accounts, at least three cross-scope denial cases and full workflow per priority; add twice yields zero duplicate; old edited rows preserved; demo-disabled mode cannot add; no real employee/contact.

### Group C — annual programme, scheduling, system study (P1)

#### UP-C01 · P1 · N · Annual plan submission and Director approval
- Evidence H S1 p.343 and S3; Planning.jsx createAudit directly Planned, planningRules.planFields, no annualPlans store. Depends A03, B03, A04.
- Introduce annualPlans {id,FY,departmentId,revision,parentVersionId,author,reviewer,status,items,history}; items reference audited entity, audit type/method, period, risk rationale, estimated days, dates and intended lead. Department IAO draft, validate, submit; director/delegate return with remarks or approve independently. Approval atomically creates/links eligible engagements and locks plan version. Display Pending approvals queue, draft vs approved calendar, printable plan and revision diff. Prevent a draft plan item being started. Legacy audits remain explicitly legacy approved/unknown per migration decision, not fabricated.
- Acceptance: submit two office entries; unauthorized auditor and same author denied approval; approve once in two tabs creates exactly two linked audits; returned plan editable; approved version read-only.

#### UP-C02 · P1 · N · Risk-based plan and approved manual/checkpoint library
- Evidence S1 high-priority risk focus; S3 manuals/standards; Planning RiskTab, ai.js derived scores, seed templates, SystemStudy/studyRules. Depends B03, C01.
- Add auditee risk assessment version with factors (financial exposure, control weakness, prior irregularities, last audit, materiality, special instruction), sources, weights/version, reviewer and override reason. Reuse existing scoring as advisory, not official. Add manual/checkpoint version, source order/reference, applicable audit type/method, effective dates and approver; link exact approved study/manual version into plan/audit. UI risk review, reasoned priority and checklist preview.
- Acceptance: adjust one factor and document reason; previous plan score unchanged; unapproved study/manual not selectable as official; proposed AI anomaly cannot generate finding automatically.

#### UP-C03 · P1 · N · Audit programme amendment and special audit orders
- Evidence H S1 p.342 (audit modes); existing type Financial/Performance/Compliance/IT/Forensic and method Pre/Post. Depends C01, B03.
- Add programmeKind (regular, periodic, interim, surprise, partial, special, standards/system/performance/management as applicable), keep audit type and pre/post separate. Confirm taxonomy. Create special order intake with issuing authority, order ref/date, scope, confidentiality and due date; route for approval or explicit authorized exception. Amend approved programme by version, change reason and dates; don't overwrite prior plan or expose surprise audit date to auditee until release.
- Acceptance: change dates after plan approval requires amendment; old plan visible; duplicate special order prevented; unauthorized user cannot start unapproved exception; surprise schedule not present in recipient dashboard before release.

#### UP-C04 · P1 · F/N · Team assignments, tour programme and workload
- Evidence V Teams.jsx generic save, validateMembers requires active senior/cao lead, allows coordinator among member roles; Planning Calendar and Resources already exist. Depends A04, B02, C01.
- Repair guarded team mutations and references first. Then create scoped assignment order with lead/members, role on engagement, date range, duties, conflict checks, approved plan ID, travel/location schedule, active workload and handover. Validate eligible audit-side roles only, dedupe, detect overlapping assignments and require authorized reason for override. Existing monthly/year calendar reused; add scope filters, assignment acknowledgments and printable programme if approved.
- Acceptance: inactive/duplicate lead or auditee-side member rejected; double-booked staff warning; canceled assignment no longer actionable; assignment notification to actual participants only. Preserve existing year-view behavior.

#### UP-C05 · P1 · N · Audit preparation and record requisition
- Evidence H S1 p.345 record examination authority; no request store in db.STORES; existing docs and evidence. Depends C01, C04, A05.
- Add recordRequests with auditId/officeId, items, period, deadline, request authority, visibility, replies/attachments, status and history. Checklist templates may propose requests, not issue automatically. Lead creates/dispatches to office-specific DDO/head; preparer drafts, authorized office user submits; auditor verifies each item/requests correction. Version receipts and date extensions, overdue computed from deadline. Audit workspace Request tab and auditee inbox.
- Acceptance: two items supplied partially, one deficient; request stays open; reupload retains earlier version; outside office cannot access; notification deep-link exact request; no duplicate delivery on retry.

### Group D — execution, reporting and closure (P1)

#### UP-D01 · P1 · F/N · Task-level fieldwork and independent quality review
- Evidence V workflow.reviewReadiness, checklistFields, workpaperNext, AuditDetail.mutate; fieldworkEditable permits Planned/Scheduled/In Progress; no self-review check in workflow.js. Depends A04, C04, C05.
- First repair state/actor checks for checklist, work paper transitions, team edits and review. Add owner, assignee, due, reviewer, submission revision and return remarks to tasks/workpapers. Proposal: allow planning/preparation before start, but execution sign-off only after authorized start. Lead submits quality package only when required checklist/evidence/workpapers ready or recorded authorized exception (e.g. no evidence applicable); no blanket fake upload requirement. Independent reviewer returns specific items with history; approved work locked.
- Acceptance: own reviewer denied; non-assigned auditor cannot update another task without handover; missing checklist reason blocks submit; returned item editable, others protected; stale revision rejects; audit ready only on re-review.

#### UP-D02 · P1 · F/N · Evidence provenance and audience
- Evidence V EvidenceTab multi-file actions, evidenceFiles/evidenceMap; documentRules, filePreview and retention features exist. Depends A04, A05, D01.
- Preserve current preview, download, reupload, delete and map patterns. Add record request/checklist/workpaper/para link, source office, document date/reference, version lineage, uploader and hash for bytes if feasible; distinguish actual GPS from entered location and consent. No edits/removals after freeze except explicit superseding version. Validate file access for every open/download/map, attachments linked only to authorized audience. Add evidence classification and restricted sharing with history. No private keys or real GPS verification claim.
- Acceptance: two attachments stored/reloaded; later reupload retains historical version; exact file hash differs when changed; auditee sees own uploaded files but not internal evidence; backup restores bytes; map absent when no permission/location.

#### UP-D03 · P1 · N · Official inspection report and para issue
- Evidence H S1 report Parts II(A/B); reportWorkflow/reportBody/reportWorkbook; reports currently generic template sections and draft summary. Depends D01, E01, A06.
- Add report content schema and versioned departmental format library; editable actual methodology, period, office/DDO, scope and limitations, audit authority/order, verified paras by part, amounts and recommendations, annexures and signatures. Draft from approved fieldwork or approved exception, not auto-generated narrative as fact. Review and return by section, freeze **approved content version** at approval; issue same version after fresh checks. Generate office dispatch number/date, add recipient acknowledgment with separate read/received timestamps; link issued paras/response due dates atomically. Support corrections as linked corrigendum, not overwriting issued record.
- Acceptance: approve v1 then change unrelated record/template; issued v1 unchanged; edits before issue require re-review; duplicate issue impossible; recipient only sees their issued content; PDF/Word/XLSX data agrees; issue notification exact record.

#### UP-D04 · P1 · F/N · Close engagement against live issued report
- Evidence V ReviewTab already closes Completed via eligibleIssuedReports, legacy closures labelled; report eligibility outside transaction and captured canFinalise. Depends A04, D03.
- Repair closure transaction using fresh actor/scope/audit/report, verify matching auditId, approved issue/snapshot/version, mandatory closure remarks and no duplicate closure. Require signed report only if confirmed policy. Rename action label to "Close audit against issued report" to avoid double issue. On closure record completedAt/closedAt/closedBy/report ID/version/reason, show open follow-up count and "Compliance continues". Add explicit reopen/corrigendum request only if approved; no silent status rollback. Legacy closed records preserved with unknown fields.
- Acceptance: Completed cannot close without matching issued report; eligible issuer with fresh grant can close; revoked actor denied; other audit report rejected; open para remains visible after audit Closed; counts show Completed vs Closed separately.

#### UP-D05 · P1 · N · Digital signature and dispatch policy
- Evidence V ReportSignature and digitalSignature.js support detached RSA signature of frozen record, not trusted PDF signing. Depends A06, D03.
- Keep existing detached verification, issuer checks and no private keys. Add policy configuration for which document needs signature, signer designation/appointment, certificate fingerprint, verification status and explicit unsigned demo label; record dispatch and acknowledgment separately. Do not change signed v1 bytes or claim validity of certificate identity/revocation/time. Queue signed/unsigned exceptions for director. Actual DSC trust chain, OCSP, PAdES/eSign and remote service deferred G02.
- Acceptance: wrong signer, changed payload, tampered signature fail; unsigned demo not called legally signed; old signatures still verify; export clearly distinguishes detached record from signed PDF.

### Group E — objection lifecycle, recovery and committees (P1)

#### UP-E01 · P1 · N · Part II(A)/II(B) classification and unique para register
- Evidence H S1 pp.343–345; findings.js/tenderRules.paraMetadata currently category, severity and reference; no part field. Depends A03, A04, B01.
- Introduce stable internal para ID and official number unique within report/version; `part` = Unclassified/II(A)/II(B) (additional parts only approved), classification reason, rule ref, period, office, draft/issued timestamps, source. Preserve technical severity independently; no automatic mapping Critical to II(A). Draft by assigned auditor, classify/return by independent supervisor, changes after issue via authorized reclassification history/corrigendum. Registry view filters part, source, office, FY, age and status. Keep legacy rows Unclassified/legacy until review.
- Acceptance: two reports may share same displayed para number but not within same report; severe label alone doesn't route; classification required for new official issue if confirmed; history retained and count per part reconciles.

#### UP-E02 · P1 · N · Department replies, verification, corrective-action loop
- Evidence V findings.appendFindingResponse and paraRules.submitComplianceResponse simple text; resolveCompliance independent response author but permits Resolved with Non-Compliant; Finding & Compliance screens duplicate actions. Depends E01, C05, A04.
- Define one canonical internal para lifecycle, with observation records as linked corrective actions or external references (do not silently merge distinct historical records). Response draft, office approval/submit, attachments/receipt reference, corrective action owner/date, independent auditor verification (Compliant/Partial/Non-Compliant) and return for more info. History includes evidence and reviewer reason. Non/partial stays open; status only changes to Disposed after valid decision or approved authorized alternative. Reuse Finding and Compliance UI projections and shared command, don't duplicate state. Allow nil response, deadline extension request and decision, record non-response.
- Acceptance: DDO submit then reviewer reject with reason; amended reply retained; self-verification denied; Non-Compliant not terminal; linked actions remain consistent across pages; unrelated external para stays external.

#### UP-E03 · P1 · N · Recovery ledger with independent verification
- Evidence V paraRules.recordRecovery positive receipt/reference dedupe, generic finding.close grant, amountInvolved vs recoveries; no separate recoverable amount, evidence/verification or reversal. Depends E02.
- Add amountInvolved, confirmedRecoverable, amountWaived/adjusted, recovery submissions, verified amount and balance using integer paise; require official receipt/treasury ref, date, accounting head, attachment and verifier. Allocate receipt among paras without double-counting; corrections via reversal entries, not deletes; reject over-allocation, distinguish savings/irregularity from recoverable loss, no automatic disposition. Financial Controller/authorized independent verifier checks, DDO submits. Pending verification and recovery summary.
- Acceptance: ₹100 involved, ₹60 recoverable, two verified ₹20 receipts yields ₹20 balance; duplicate receipt allocation beyond amount blocked; rejection/reversal changes balance with audit trail; full recovery does not close serious para.

#### UP-E04 · P1 · N · Committee register, constitution and meeting calendar
- Evidence H S1 pp.344–345. No committee/meeting stores or routes in db/App. Depends A02, A03, B01, E01.
- Add committee definitions effective dates, jurisdiction, governing order/ref, kind department serious/department ordinary/state, members and chair/secretary role, named appointments and alternate/delegate. Historical model: serious committee chaired by Principal Secretary/Secretary, with HoD, State Internal Auditor/Director, FC and audit-connected member-secretary; ordinary chaired by HoD, FC, nominated officer and audit-connected member-secretary; state committee chaired by Chief Secretary with specified members/convenor. Confirm exact current membership, quorum, recusal, voting and cadence; don't hard-code unverified quorum. Schedule monthly ordinary, quarterly serious, state as approved; configurable policy not automatic decisions. Reuse calendar and notices for invites; per-member scope.
- Acceptance: create two departments with distinct committees; non-member denied agenda; expired appointment denied confirmation; recurrence uses FY/month and no duplicate meeting; conflict disclosed; missing quorum policy visibly pending, no binding decision.

#### Implementation record (E04 candidate)
- Branch V-0.3; starting revision 08eedcb. Added documented constitution register, membership against live reviewed appointment, secretary-only scheduling, FY-period duplicate prevention, local invitations, calendar and conflict history. Explicit committee participation is opt-in through the role editor and appointment; no legal quorum assumed. Admin configures register, not binding decisions.
- Unit tests passed in frontend run 47508304363; full run not yet confirmed. Follow-up handles empty date safely, snapshots member names and adds dedicated browser test for creation, invitation, outsider denial and conflict disclosure. Confirmed minutes and scoped case bundles belong to E05. No completion claim until checks run.

- Frontend 47508304363 completed successfully. Follow-up 47508459037 passed unit/build and preceding browser tests but the new committee browser test timed out locating the exact Department label before data entry. Explicit accessible names added to committee form fields; rerun pending.

#### UP-E05 · P1 · N · Agenda, case bundle, proceedings and minutes
- Evidence H S1 committee review and dispute resolution; current app only decisionReference text. Depends E02, E03, E04, A06.
- Secretary drafts agenda from eligible open paras, snapshots issued report/para version, replies, verified evidence, recovery balance and reviewer recommendation. II(A) serious → serious committee; II(B) ordinary → subcommittee. Subcommittee can refer serious financial/external issues with recommendation, not dispose them as ordinary. Publish agenda and invitation with scope; attendance, conflicts/recusal, per-item discussion, decision (dispose, defer, ask further evidence, escalate, other approved), reason, action owner/deadline. Confirm minutes with authorized chair/approval rule, immutable version and correction note; explicit record of external decision reference where meeting held offline. Provide case packet and minutes PDF/Excel only within assigned scope.
- Acceptance: wrong-part referral denied; one meeting with three paras can decide separately; unsigned draft minutes cannot dispose; user outside committee cannot see packet; amended agenda/minutes preserve original; decisions record actor and source order.

#### Implementation record (E05 candidate)
- E04 dedicated committee browser check passed in 47508675089 after accessible-label correction; preceding unit/build and browser checks passed. Both full E04 runs passed: frontend 47508675089 and workflow demos 47508675062.
- E05 adds versioned eligible case snapshots against the frozen official report, published agenda, scoped metadata projection, attendance and alternates, per-case decisions/recusals, independent chair confirmation against documented quorum/policy, correction versions, and live-authorized PDF/Excel exports. Restricted/internal evidence bytes are deliberately not copied into the shared packet; only frozen office-shareable version references and submitted replies are included. This is a local prototype, not a trusted signature. State directives cannot dispose individual paras. E06 must validate confirmed minutes and live para before disposal.
- Added targeted unit tests and extended the committee browser scenario to three issued serious cases, wrong-part omission, draft privacy, publication, attendance, chair confirmation and Excel download. CI and manual acceptance pending.

#### UP-E06 · P1 · N · Authorized disposal, reopening and audit objection bank
- Evidence H S1 disposal via committees and dept data bank; V findingNext Open→Closed/Resolved and resolveCompliance marks any assessment terminal. Depends E02, E05.
- Implement disposal command that checks latest issued para, verified reply/actions, independent verifier, correct confirmed decision/version or separately approved legal authority, recovery balance/approved reason and live scope. Keep status Disposed distinct from tracking/compliance assessment and audit Closed. Record disposal date, deciding body, minutes item, remarks and evidence; reject inconsistent state. Reopen via authorized request with reason, preserve disposal history and generate new action/version. Legacy resolved rows marked historical not invented decisions. Department/state outstanding register tracks opening, additions, disposed, reopened and closing count by as-of.
- Acceptance: no direct close of II(A) by senior auditor; II(B) decision can dispose only proper case; other department meeting ID denied; recovery alone insufficient; reopened para counts as outstanding without erasing prior settlement; audit remains Closed with open follow-up.

#### UP-E07 · P1 · F/N · Scoped reminders, escalations and cross-department referrals
- Evidence V communicationRules autoEligibility 3/14 days, coord matches department, generic levels including Executive Board; pages choose first coordinator; S1 monitoring chain. Depends A03, E02, E04.
- Fix recipient lookup to assigned office/liaison/reviewer and replace duplicated finding reminder handlers with transaction engine. Define policy table with period thresholds, grace, hierarchy/appointment, exception and effective order ref; use due date, current state, active recipient; do not invent official SLA. Allow approved parallel department request with explicit case grant and minimal disclosed data. Log manual vs automatic, reason, target, delivery and retry; schedule idempotently in active browser.
- Acceptance: same dept different district only assigned office notified; revoked/inactive excluded; two tabs one reminder; partial reply not closed automatically; escalation stops when disposed; no recipients yields clear pending/error, not fake success.

### Group F — returns, dashboards, communications and completeness (P2)

#### UP-F01 · P2 · N · Monthly/quarterly returns and FY boundaries
- Evidence H S1 pp.343–345, S3/S5 quarterly review. Reports only per audit; no returns store. Depends C01, E06, B03.
- Introduce returnPeriods with FY Apr–Mar, quarter/month start/end and approved due date/config (do not assume date of 20th is current rule). Return schema department/period/owner/status/version, approved plan vs executed/issued, opening/raised/disposed/reopened/outstanding by part, amounts/recovery, aging, exception narrative and supporting record IDs. Supervisor prepares from as-of event ledger, reviews anomalies, submits frozen snapshot, Director returns/accepts. Separate monthly committee review and quarterly reporting. Nil return explicitly recorded.
- Acceptance: Q4 ends 31 March; carry balances across FY; late/reopened events counted by effective date; draft changes do not modify submitted snapshot; revision and nil return not double counted; totals reconcile source rows.

#### UP-F02 · P2 · N · Directorate consolidation and state committee monitoring
- Evidence H S1 pp.343–345 Director analyses and State Internal Auditor forwards; S3 quarterly/annual report. Depends F01, E04, E06.
- Add return consolidation by period and hierarchy; expected/received/returned/accepted/missing departments, duplicate detection, accepted version only, gap reasons; director prepares signed/reference analysis of serious irregularities, delays, recommendations and exceptions; forward to State Internal Auditor, then government/state committee if authorized. State dashboard with meeting directives, action owner/date/status and linked department returns; no modification of underlying accepted return.
- Acceptance: two accepted, one missing department; totals use accepted only and show incomplete coverage; revise accepted department via new approved version; forwarded snapshot stable; state committee directive follow-up not unilateral para closure.

#### UP-F03 · P2 · F/N · Accurate dashboards, drilldown and coverage analytics
- Evidence V Dashboard, Analytics, ai.js, reportWorkbook, Audits table status aggregation; Analytics recalculate log/toast, no governed risk version. Depends A05, B03, E06, F01.
- Define pure metric functions with asOf, scope, cohort and denominator; separate fieldwork complete, issued, closed, para disposition, verified compliance, recoverable/recovered, risk and overdue. Show unclassified and legacy unknown explicitly. Dashboard by role: statewide/dept coverage, director pending plans/issue, IAO due audits/returns, auditors assigned tasks, office reply due, committee pending decisions. Filters FY, division, district, department, office, programme kind, part, source; route drilldown carries same filters. Add risk calculation history only with approved formula; label AI/anomaly suggestions advisory. CSV/XLSX use same selectors and currency units.
- Acceptance: cards equal filtered drilldown; missing denominator shows N/A not 0/100; report counts do not double count revised versions; anomaly flags not called fraud; chart totals and exports match fixture.

#### UP-F04 · P2 · F/N · Broadcast authority, acknowledgments and schedule management
- Evidence V Notices and noticeRules hard-code admin/director/cao; UserPicker has district/office/designation filters; local scheduler checks sender role/activity but not appointment. Depends A02, A03, A04.
- Replace canBroadcast with notice.compose/issue/schedule/cancel + scope. Show "All within my authorized scope" for scoped sender; statewide all requires separate grant. Persist recipient selection snapshot and scope metadata; validate again at delivery, record excluded transferred/inactive recipients (do not silently add newly matching users unless a distinct approved dynamic mode). Add scheduled edit/reschedule via revision, immutable sent record and optional corrigendum/withdrawal notice. Separate notification read, full notice opened and explicit acknowledgment if required; no fake delivery across devices. Add office/department recipient count and accessibility. Notice history filters and authorized audit log.
- Acceptance: delegated director cannot target statewide through UI or direct command; mixed district/role filters dedupe; revoke grant before due cancels/flags; no duplicate across tabs; read-all does not acknowledge official notice; stale scheduled edit rejected; due notice delivered on reopening with actual time.

#### UP-F05 · P2 · N · Work queues, task delegation and office correspondence
- Evidence V Dashboard quick actions, messages, audit internal discussion, generic notification links. Depends A05, C05, E02, E05, F01.
- Add derived unified task inbox (no duplicate authoritative state): task type, originating entity/version, assigned user/grant, due date, action permitted, priority, completion and link. Office correspondence distinct from private message/internal discussion; official outgoing/incoming ref, attachment, sender/recipient office and receipt status. Delegation and deadline changes audited; notifications deep-link to exact scoped record. Keep original messages separate.
- Acceptance: role dashboard/task count updates when underlying state changes; completed work removed, declined task reason preserved; unread and pending independent; cross-office links denied; no fake notifications.

#### UP-F06 · P2 · N · Rule/reference and audit manual management
- Evidence H S1/S3 standards, S7 candidate Financial Handbook; tenderRules examples and free-text ruleReference. Depends A02, B01.
- Create reference library for GO/manual, number/date, issuing authority, applicable department/type/period, version, status current/superseded/unverified, source URL/file and reviewer; link exact revision to checklist/para/recommendation. Allow Hindi/English labels and manual entry pending approval. Do not hard-code procurement thresholds or retention dates without confirmed source. Separate external links vs local attachments.
- Acceptance: superseding rule doesn't alter issued report; unverified source visible as such; old reference opens correct version; missing source not presented as certified rule.

#### UP-F07 · P2 · F/N · Migration, backups, retention and history for new stores
- Evidence V db.STORES auto-upgrade, backup v1 fixed expected stores except notices, DataContext data store list, seed/reset, Users adminStores, ActivityLog entity mapping. Depends A02/B01 and applies incrementally to every new store.
- Implement explicit versioned migration for new entities/fields, preserve unknown existing state, dry-run counts/references, no reseed on schema upgrade. Update STORES/DATA_STORES, seed/reset/clear/import/export, backup validation/ref checks, user projection (no credentials), activity filters, retention archive rules and referencesToUser/delete protection. New snapshots include required version and bytes; malformed imports roll back. Keep append-only history in UI and guarded transactions; browser storage not tamperproof.
- Acceptance: old v1 backup imports with defaults only known new stores; corrupt reference rejects transaction; clear stays empty; two-tab migration idempotent; signed legacy records unchanged; transfer and closed audit references survive.

#### UP-F08 · P2 · F/N · Accessible UX and real workflow regression suite
- Evidence V App/layout/ui shared components, Guide/demos, tests and Actions. Depends each ticket as implemented; not one giant final task.
- Reuse existing cards, tables, modals, picker and color/theme conventions. Add keyboard labels/focus, proper denial/empty/error, pagination/virtualization for 289+ users, long filters/mobile layouts, Hindi/English designation display and consistent IST/FY labels. Update guideContent and generated guides only when feature shipped, demoSteps and workflow demos with isolated fixtures. Add browser tests for every new role and workflow plus direct route/export negative checks; unit test state transitions. No placeholder approval buttons.
- Acceptance: full happy and denial paths in §7, keyboard/mobile check, reload persists, no browser console errors; current npm test and build, guide synchronization and CI browser suite pass.

### Group G — production boundaries (P3, explicitly deferred)

#### UP-G01 · P3 · N · Real central authorization, identity and cross-device storage
- Depends approved A–F model. Browser IndexedDB, local credentials and BroadcastChannel are demonstration only. Future backend must use authoritative identity, server-side grants/row-level controls, secure file access, immutable/tamper-evident logs, durable queues, database transactions, backups, incident response, and independent security testing. No actual government records in prototype. Acceptance in future production project: penetration test, identity integration, separate browser/device and revoked-token tests, backup/restore drill.

#### UP-G02 · P3 · N · Trusted digital signatures and integrations
- Depends D05 and approved government requirements. Obtain contracts for Manav Sampada, Kosh/DDO, PFMS, e-Office, official email/SMS and any DSC/eSign provider; only sandbox with explicit authorization. No scraping personnel data or pretending to send notices. Implement trusted certificate validation, timestamps and signed files in appropriate future service. Acceptance: official test endpoints and signed-artifact trust validation; no private key/PIN storage.

#### UP-G03 · P3 · N · Multi-device offline, mobile and records operations
- Depends G01. Actual native/mobile fieldwork, cross-device sync, conflict resolution, scanning, retention schedule/legal hold, physical record-room integration and disaster recovery require separate approved design. Existing offline app shell and file backup remain useful demo; no claim of background delivery while browser closed. Acceptance: approved pilot, interrupted sync/recovery and official data retention/security controls.

## 6. Implementation sequence and consolidated decisions

Do not start with committee UI before scopes and para model. These groups can be implemented only after the applicable decisions; fix P0 defects independently of pending new feature approvals.

| Phase | Exact order (dependencies override) | Deliverable/checkpoint |
|---|---|---|
| 0 | A01 → B01 (approved) → A02 → A03 → A04 → A05 → A06 | Consistent access, migration, scoped file/export, route and mutation checks |
| 1 | B02 → B03 → C01 → C02 → C03 → C04 → C05 | Approved annual plan, distinct offices, team and record requests |
| 2 | D01 → D02 → E01 → D03 → D04 → D05 | Reviewed fieldwork, classified issued report, accurate engagement closure |
| 3 | E02 → E03 → E04 → E05 → E06 → E07 | Replies, recovery, correct committee and disposal, scoped follow-up |
| 4 | F01 → F02 → F03 → F04 → F05 → F06 | Statewide returns, dashboards, notices and references |
| Throughout | F07 and F08 accompany every new store/workflow; B04 after scopes and again after committee/returns | Synthetic fixtures, backup compatibility, guides and actual regression tests |
| Deferred | G01 → G02/G03 after separate approval | Production system, outside this phase |

**Owner / department decisions to collect together once:** record each as approve/defer/reject plus the governing order or accepted prototype assumption. Ask all at once before new features. Never silently assume an answer.

| Decision ID | Affected tickets | Question / recommended prototype default pending approval |
|---|---|---|
| DEC-01 | A02–A05, B02 | What are actual role/designation and delegation powers? Approve functional roles separate from title; technical admin no business sign-off. Confirm multiple appointments and segregation. |
| DEC-02 | B01/B03, A03 | Obtain auditee master, department/directorate/office/DDO codes, district/division mapping, jurisdiction per officer. Permit verified custom names; no global default. |
| DEC-03 | C01–C03, F06 | Confirm annual calendar sign-off, audit kinds, coverage denominator/target and current manuals/orders; do not enforce historical 10% until confirmed. |
| DEC-04 | C04/C05, D01 | Confirm team authority, task approval and record requisition process, start date, overlap handling and exceptions. |
| DEC-05 | D03–D05 | Confirm inspection report form, reviewer/issuer/close authority, signature requirement, issue/receipt/corrigendum rules. Distinguish engagement close from para disposal. |
| DEC-06 | E01/E02/E06 | Confirm Part II(A/B) definitions, classification/reclassification, response deadline and formal disposal/reopen criteria, legacy unclassified handling and external objections. |
| DEC-07 | E03 | Confirm financial amount categories, receipt verification authority, waiver/adjustment and recovery reversal policy. |
| DEC-08 | E04/E05 | Obtain present committee composition, jurisdiction, member appointment, chair/secretariat, quorum/voting/recusal, agenda/minutes format, cadence, offline decision reference and final authority. |
| DEC-09 | E07/F04/F05 | Confirm escalation chain and SLA, scoped broadcast delegations, acknowledgment and scheduling/withdrawal policy. |
| DEC-10 | F01/F02/F03 | Obtain quarterly/monthly/annual return formats, due dates, consolidation method, expected department list and definitions of outstanding, disposed, verified compliance. |
| DEC-11 | F07/F08/B04 | Approve additive dummy data, migration defaults, no reset, backup/retention and UI language. |
| DEC-12 | G01–G03 | Backend/security, official integration, real DSC, mobile/offline, data hosting and legal retention only in separate phase. |

## 7. Acceptance test scenarios (cross-feature)

Unit tests: use Node test modules under client/test (existing planningRules, scopeRules under client/tests, workflow, studyRules, fieldwork, reportWorkflow, report-html, reportWorkbook, paraRules, communicationRules, noticeRules, upDirectory, backup and restore). Add new small pure-rule modules and tests named after each new feature. Browser: add isolated Playwright scenario(s) under client/browser-tests, wire into frontend-verification.yml. Run `npm test`, `npm --prefix client run build`; use existing browser-tests and workflow demo suites. Test on disposable profile, never reset a real workspace. CI evidence required before checking any ticket off.

| ID | Test path | Must prove |
|---|---|---|
| AT01 | Admin creates department offices A and B in two districts; appoints two DDOs, auditor, supervisor and delegated Director | Correct route/tab/action visibility; direct URL, query and exports reject wrong office; designation edit does not grant |
| AT02 | Supervisor drafts FY plan for two units; Director returns then approves | Version history and two linked engagements once; unauthorized start fails; audit calendar baseline persists |
| AT03 | Lead assigns auditor, creates record request, DDO sends partial records then correction | Office-specific notification, attachment lineage, assigned work and accepted status; cross-scope denial |
| AT04 | Auditor completes checklist, attaches evidence and drafts work paper; independent reviewer returns and approves | Self-review rejected, readiness locks correct, stale revisions fail |
| AT05 | Draft II(A) and II(B), quality review, report approval/issue, office receipt | Frozen version across exports; matching report; unrelated data absent; no duplicate dispatch |
| AT06 | Director closes completed audit against issued report | Completed vs Closed correct; open paras remain actionable; stale/revoked issuer and mismatched report denied |
| AT07 | Office replies to ordinary para; auditor returns partial then verifies; monthly subcommittee decides | No terminal status before authorized decision; minutes and disposal link; re-open retains history |
| AT08 | Serious para with recovery; DDO submits two receipts, FC verifies/rejects one; quarterly committee defers then disposes | Part II(A) cannot go ordinary route; no duplicate money; confirmed minutes required; recovery alone not closure |
| AT09 | External CAG reference linked to internal corrective action | Source/external status stays separate; internal disposal does not assert external closure |
| AT10 | Two accepted quarterly returns and one missing; consolidate and forward state view | Reconciled period counts, missing shown, frozen forwarding version; state directive tracked |
| AT11 | Scoped CAO sends scheduled district notice, changes posting/permission before due; two tabs | Revalidate audience and sender; no duplicate; explicit acknowledgment different from read; no premature delivery |
| AT12 | Export backup then restore in empty disposable workspace, including new stores/files/history | No credentials, valid bytes/refs, old backup supported, corrupt import rollback, clear stays empty |
| AT13 | Transfer officer while fieldwork pending, revoke grant in another tab | Historical attribution, explicit handover, stale edit denied, no arbitrary new access |
| AT14 | All functional role demo flows with mobile/keyboard and Hindi labels | Consistent nav, actionable home, accessible controls, no blank or misleading buttons |

## 8. Requirement-gathering material to request

Collect from Directorate / Finance: latest internal audit manual and applicable GOs (including amendments to S1); current organization chart and signed delegation matrix; department-wise list of auditable offices/DDOs/mandates and reporting officers; sample annual plan and tour programme; regular/special audit orders; record requisition and reply forms; redacted inspection report with Part II(A/B), issue/dispatch register and closure note; sample departmental reply, recovery receipt and verification; committee constitution orders, agendas, quorum/attendance, signed minutes and disposal examples; monthly/quarterly/annual proformas with deadlines, state consolidation and outstanding register; approved retention/record and signature policy. Request anonymized examples only. Ask specifically who may submit, verify, approve, issue, settle and reopen each record, and whether that authority is per office/department or statewide. Separate CAG/AG and Local Fund Audit handling. Confirm district/division-based access is administrative or audit jurisdiction; do not assume separate directorate offices in all 75 districts.

## 9. Documentation verification and limitations

- Static code audit of the branch named in header, including role definitions/routes/context/scope, account and district/office records, planning/studies/teams, audit workspace/review, findings/compliance/recovery, communications, reports/exports/signature, analytics, backup/storage and existing gap/tender documentation. Findings grounded in named code anchors, not runtime assertions. No source code changes in this report commit.
- Official guidance checked against S1 printed pp.341–345 images and S2 notice image; S3/S4 extracted text used where screenshot access failed. Government directory references retained. Current official delegation, exact complete jurisdiction, committee quorum and formats were not available; proposals and defaults explicitly require confirmation.
- All tasks are TODO, not implementation claims; earlier shipped partial features must remain. Cross-check any current code changes before implementing a task. Report-only change does not require a production build; actual tests required per future ticket.

- UP-B01 candidate `fc9848b`: 80/80 unit tests, build, permission matrix, recovery and tender browser checks passed ([run 47092333127](https://github.com/j1qwerty/AuditManagementSystem/actions/runs/47092333127)). Offline test exposed the newly required explicit HQ/district choice. Follow-up selects HQ in the offline test (no bypass), strengthens import validation and adds backup/office browser acceptance tests. Final verification passed in run 47092949876.

- V-0.3 A06 candidate: audit-specific frozen projection, shared PDF/Word/XLSX renderer input, template audience classification and restricted legacy presentation. Existing signed snapshots are not modified. A05 targeted browser verification 47099921140 passed. A06 verification pending.

- V-0.3 B02 candidate: effective-day transfer review, posting history and atomic handover of open audit assignments, explicit replacement authority and backup preservation. Existing completed attribution remains. Conflict-of-interest declaration remains to be implemented with team review. Tests pending.

- A06 run 47100567363: unit/build passed; repeat A05 browser fixture timed out at Office audit summary. Updated fixture to sign in with exact modified coordinator rather than whichever demo role shortcut is first; additional diagnostics retained. Cumulative verification required.

- V-0.3 B03 candidate: auditee register by registered office/FY, eligibility and mandate/exclusion, immutable department denominator, distinct completed coverage and plan linking. New stores initialize additively; older complete backups may omit them. Coverage percentage is not assumed from district count. Unit and cumulative checks pending.

- 4402f43 diagnostics confirm the fixture landed on Dashboard after the audit route was requested, with no browser error; the login redirect was still completing. Wait for the sign-in success toast before deep-link navigation. The same application code passed the full suite in 47100901477 (B02), including A05 and A06 changes.

- V-0.3 C01 candidate: draft/return/submit/independent approve annual programme, stable auditee links, risk rationale, atomic two-engagement creation and sequence, revision lock and legacy label. Reviewed appointments must use the programme approval workflow; existing direct legacy workflow remains for demo compatibility. Approved edits/deletes locked pending C03 amendment. Tests pending.

- C01 check 47101863744 failed because the new test fixture omitted the required audit title. Corrected fixture, not production validation; rerun pending.

- V-0.3 C02 candidate: reviewed versioned risk factors with sources and override justification, versioned manuals/checkpoints and exact programme snapshots for risk, manual and approved study references. Existing suggested scores remain advisory. Unit and cumulative CI pending; independent browser review not yet verified.

- V-0.3 C01 fixture fix passed frontend 47102413391; C03 candidate adds order intake within programme, approved schedule amendment versions and approval checks. Special orders require documentary references and duplicate checks. Surprise records remain hidden before release; release command and notification linkage still required in C04/C05. Taxonomy remains illustrative pending policy validation.

- C02 run 47102714886 caught an existing exact-shape assertion that did not expect the new studyVersion field. Updated expected legacy null version; added versioned references without changing existing study selection rules.

- V-0.3 C04 candidate: per-engagement assignment and tour orders, live audit-side eligibility, overlap warnings and authorized reasons, participant acknowledgements/conflict declarations, cancellation and surprise release, and start gating for new approved plans. B02 conflict declaration is now attached to the assignment. Existing legacy team paths retained for compatibility. CI pending.

- V-0.3 C05 candidate: scoped record requisition store with draft/dispatch, exact office recipient selection, partial receipt draft/submission, correction and acceptance, retained file versions, deadline extensions and notifications. Request links target audit Requests tab; dedicated browser verification and standalone office inbox remain outstanding. C02/C03 corrected cumulative frontend run 47103132058 passed.

- C05 regression: run 47103794956 failed parsing audienceRules.js (missing closing parenthesis); fixed expression and requested new cumulative checks. No task marked complete until checks pass.

- C05 follow-up: verified syntax-fix unit suite in 47148764620; revalidated exact live office scope for recipient projection, audit-side assignment check, draft ownership, attachment preview, office inbox in Audits and dashboard link. Full browser acceptance still required.

- C05: syntax repair passed full frontend 47148764620. Added dedicated browser acceptance covering draft, dispatch, two offices, draft receipt privacy, correction, retained attachment versions and partial acceptance. Fixed same-audit query tab navigation. Follow-up CI pending.

- C05 dedicated browser check 47149370367 timed out before form entry because its field selector incorrectly nested a modal-relative locator inside another modal locator. Corrected the test locator to match the established harness; production assertions unchanged. Unit/build/role/office/appointment/audience checks passed before that test.

- V-0.3 D01 candidate: assigned task ownership, due dates and lead-only handover; terminal checklist sign-off requires authorized start and assigned officer, independent task approval/return, work-paper revisions and maker-checker transitions, independent package review and selected-item return, approved evidence exception instead of fake uploads. Strict task controls apply to approved programme / assignment-order engagements; legacy demo records retain old preparation and readiness rules. Tests pending. C05 existing suite passed; dedicated locator-corrected run 47149875375 still being checked.

- C05 fully verified: 47149875375 frontend and 47149875287 workflow demos both passed, including dedicated requisition test. D01 self-review follow-up: permit only the authorized package-return transition through the locked fieldwork boundary, default template tasks to lead, check stale editor revisions and prevent lead from changing another assignee's work content. Added full quality workflow browser test; pending verification.

- D01 fully verified in 47150689501 including quality browser test and remaining regressions. D02a candidate: evidence document provenance and scope-checked links, SHA-256 per new version, consent-labelled manual/browser location and freeze/history validation. Exact office-sharing projection remains D02b; checks pending.

- D02a passed frontend verification 47151651661. D02b candidate: classification-scoped evidence projection, exact attachment-version grants to live office recipients, revocation, redacted office document panel and live file check for attachment maps. Unit and cumulative checks pending.

- E01 candidate: managed engagement drafts, independent classification/return, Part II(A)/II(B) separate from severity, legacy Unclassified label, stable existing IDs, report-version numbering validator, registry filters and managed draft audience guard. Issued numbering/actual dispatch depends on D03; reply/disposition commands depend on E02/E06. Unit and cumulative checks pending.

- D03 candidate: managed official inspection content, completed-fieldwork gate, reviewed Part II entries, approved version snapshot, atomic issue and para linkage with recipient/due-date/dispatch, read/receipt acknowledgments, linked corrigendum drafts and actual methodology in HTML/Word/Excel. Legacy report behavior retained. Checks pending; detailed section-level review and departmental format registry refinement remain follow-up.

- D02b and E01 passed frontend verification 47152483145 and 47152773841. D03 follow-up: enforce live exact-office report and para recipient projection, allow independent return of approved inspection drafts for re-review, prevent duplicate approval, preserve approved format when the live template changes. Full D03 CI pending.

- D04 candidate: dedicated closure command validates current permission, completed status, exact approved issued original version, reason and managed official inspection requirements. Records completion/closure timestamps and actor, displays unresolved follow-up, preserves legacy closure labels. Renamed action and aligned demo selectors. Checks pending.

- D05 candidate: template-level optional/required detached-signature policy with governing authority and optional certificate fingerprint; frozen issue policy with signer designation and appointment; v2 payload excludes only mutable acknowledgments, revision and explicitly recorded unsigned exception, preserving v1 verification. Director exception and closure gate, export warning. No trusted certificate or legally signed PDF claim. Checks pending.

- D03 through D05 cumulative frontend checks 47153128453, 47153282204, 47153452467 and 47153648457 passed. E02a candidate: canonical reply transition rules, independent assessment, extensions and overdue non-response, private draft attachment audience and backup validation. E02b UI to follow.

- E02b candidate: same response/extension/verification panel in finding register, audit finding and linked corrective-action views; local attachment previews/downloads; legacy observation commands reject direct mutation of managed linked paras. Checks pending.

- E03 candidate: integer-paise confirmed recoverable assessment separate from involvement/savings, receipt allocation against a common reference/head/date total across paras, required attachment, independent verification/rejection, adjustment order and append-only reversal; no automatic disposal. Legacy recoveries retained. Unit/cumulative checks pending.


### UP-E06 implementation candidate (5 December 2026)
- Added explicit opt-in scoped reviewed appointment permissions, exact issued report/confirmed departmental minutes validation, independent compliant reply and cleared recovery gates, separate legal authority request/independent decision, disposal history and independent reopening. Findings objection bank calculates dated flows by department and part; legacy closures excluded. Unit tests cover wrong scope, stale decision, recovery, reopening and legal authority. Candidate CI and manual acceptance pending.


### UP-E07 implementation candidate (5 December 2026)
- Official issued paras use the existing atomic communication transaction, live exact office recipients, assigned reviewed audit recipients, opt-in documented per-para policy, no invented SLA, deterministic browser scheduler and delivery/pending status. Canonical observations cannot dispatch duplicate legacy follow-up. Arbitrary cross-department notices blocked for official paras; explicit approved referral workflow remains outstanding. Legacy demonstration communications retained. Automated and manual acceptance pending.

- E06 full frontend and workflow-demo CI passed at b05956a; direct disposal browser acceptance remains manual. E07 follow-up adds limited cross-office referral request and independent approval, exact reviewed recipient appointment and minimal text-only incoming request projection. Local notices contain no source audit data. Corrected retry when all recipients disable notifications and blank policy numbers. Dedicated unit checks added; CI pending.


### UP-F01 implementation candidate (5 December 2026)
- Added return periods and department returns stores, April–March boundaries, explicit approved deadlines, dated audit and para flow/recovery selectors, aging and source IDs, nil eligibility, draft/source reconciliation, immutable submitted snapshots, independent Director acceptance and new amendment versions. Historical unknowns counted separately rather than manufactured. Candidate unit tests and CI pending; monthly committee linkage and manual review remain to verify.


### UP-F02 implementation candidate (5 December 2026)
- E07 frontend and demo verification passed at 307471a. F02 adds accepted-version-only statewide consolidation, explicit incomplete coverage, duplicate detection, documented Director analysis and gap reasons, independent forwarding, recorded government dispatch, frozen versions and state directive tracking linked to confirmed state minutes, forwarded consolidation and named scoped owner. No state directive can dispose a para. CI and manual acceptance pending.


### UP-F03 implementation candidate (5 December 2026)
- F01 frontend CI passed. Added dated official cohort selectors, scope/FY/geography/part/source filters, matching inline drilldown and CSV, distinct issue and fieldwork/closure, disposition, independently verified replies and recovery as-of; frozen denominator N/A; legacy unknown counts. Corrected return issue deduplication and approved programme amendments. Existing risk indicators advisory, no new unapproved formula. Full governed formula/role task refinements and candidate CI pending.

- F04 candidate: reviewed notice compose/issue/schedule/cancel/statewide grants, recipient snapshot and live eligibility revalidation, schedule revision, immutable sent notice with linked corrections, explicit acknowledgment distinct from open/read, recipient-only projection. Legacy demo issuer behavior retained. Unit tests and CI verification pending.

- F05 candidate: derived work inbox, dashboard task count, current scope/action checks, checklist handover and internal deadline history using source rules, separate immutable office letters with exact sender and receiver appointments, atomic attachment writes, live file authorization, receipt/decline history and local notification link. Direct task links for findings/reports/letters; other source pages retain section-level navigation. Dedicated unit test and cumulative CI pending.

- F06 candidate: scoped source library, Hindi/English titles, applicability/effective dates, external HTTPS or local file, independent review, superseding immutable versions and checklist/para/recommendation rule snapshots preserved by report projection. No verified statutory sources are fabricated. Unit and cumulative verification pending.

- B04 candidate: additive deterministic training pack with eleven named reviewed accounts, same-district office and other department denials, linked audit/para/recovery/committee/return fixtures, preview counts and no overwrite. No shared role grants changed; optional actions need explicit administrator grants. Existing statewide directory is retained. Unit and cumulative CI pending.

- F07 candidate: explicit workspace schema revision 3 with additive IndexedDB store creation, legacy-only known optional backup defaults and dry-run counts, new store/reference and file validation, protected referenced user/file deletion, activity mapping, policy-documented retention/archive metadata separate from original records, no automatic destruction. Unit and cumulative verification pending. No statutory retention schedule assumed.

- F08 candidate: shared dialog semantics/focus trap and focus restoration, keyboard cards/table sort/rows, named filters, responsive fixes, Hindi designation display, deep-link refinements and dedicated Playwright V-0.3 scenario spanning B04, F01, F05, F06 and F07. Existing cumulative workflow and permission tests retained; final guide update and CI pending.

## 7 December 2026 follow-up (B04 / F04 / F07 / F08)

- F04: All notices is the first and default tab. It sorts the authorized visible notice set newest first, retains priority/search filters, and preserves recipient scope, unread and explicit acknowledgment behavior.
- B04: Publicly sourced Uttar Pradesh institution and designation terminology, 33 directory departments plus 2 reviewed workflow departments, 75 districts and all 18 divisions. Existing original 12 departments and original records are retained. The 11 reviewed workflow accounts have plausible names and designations rather than synthetic labels. No real personal identities, appointment orders, audit figures or statutory decisions are asserted. Sources and coverage boundaries: [UP_WORKSPACE_DATA.md](UP_WORKSPACE_DATA.md).
- B04/F07: the original dataset, expanded UP directory, reviewed workflow fixture records, notices and files are initialized in one atomic first-launch transaction. Recognized earlier starter workspaces receive a one-time additive migration, preserving custom records, passwords and role grants; explicitly cleared/restored workspaces remain untouched. Both Users & Roles fixture buttons are removed. Settings > Developer > Reseed data replaces the full local workspace only after destructive confirmation, with backup option and session invalidation.
- F08: updated README, synchronized Word/Markdown guide, executable walkthrough steps, directory/seed tests, and browser checks. Manual acceptance remains separate; consult [V0.3_VERIFICATION_CHECKLIST.md](V0.3_VERIFICATION_CHECKLIST.md) for exact current verification revision and status.

/* Audit Management System V-0.3 — Interactive Visual Workflow Manual */
(() => {
  const ROLES = {
    director: { id: 'director', label: 'Audit Director', short: 'Director', theme: 'role-theme-director', account: 'v03-director@demo.invalid', starter: 'meena.sharma@auditms.in' },
    cao: { id: 'cao', label: 'Chief Audit Officer (CAO)', short: 'CAO', theme: 'role-theme-cao', account: 'v03-cao@demo.invalid', starter: 'rajesh.singh@auditms.in' },
    lead: { id: 'lead', label: 'Audit Lead (Senior)', short: 'Audit Lead', theme: 'role-theme-lead', account: 'v03-lead@demo.invalid', starter: 'priya.yadav@auditms.in' },
    junior: { id: 'junior', label: 'Junior Auditor', short: 'Junior', theme: 'role-theme-junior', account: 'v03-junior@demo.invalid', starter: 'amit.kumar@auditms.in' },
    ddo: { id: 'ddo', label: 'DDO / Accounts (Auditee)', short: 'DDO / Accounts', theme: 'role-theme-ddo', account: 'v03-ddo@demo.invalid', starter: 'sunita.devi@auditms.in' },
    committee: { id: 'committee', label: 'Committee Chair / Secretary', short: 'Committee', theme: 'role-theme-committee', account: 'v03-chair@demo.invalid / v03-secretary@demo.invalid', starter: 'N/A (Reviewed only)' },
    sia: { id: 'sia', label: 'State Internal Auditor', short: 'State Auditor', theme: 'role-theme-sia', account: 'v03-state-forwarder@demo.invalid', starter: 'N/A (Reviewed only)' },
    admin: { id: 'admin', label: 'System Administrator', short: 'Admin', theme: 'role-theme-admin', account: 'arjun.verma@auditms.in', starter: 'arjun.verma@auditms.in' },
    any: { id: 'any', label: 'Any / Dual User', short: 'Any User', theme: 'role-theme-any', account: 'Any active account', starter: 'Quick Access card' }
  };

  const DEMO_ACCOUNTS = [
    { group: 'Reviewed V-0.3 Workflow Accounts (Strict Permissions & Scope)', note: 'Use Email + Password login (password: demo123). Job title grants no power without an enabled Role Permission + Active Appointment.', rows: [
      { role: 'director', name: 'Sushil Chandra Joshi', email: 'v03-director@demo.invalid', scope: 'Statewide (UP)', owns: 'Freezes FY denominators, approves programmes, issues Final reports, closes audits, configures/accepts returns, consolidates returns.' },
      { role: 'sia', name: 'Manjari Saxena', email: 'v03-state-forwarder@demo.invalid', scope: 'Statewide (UP)', owns: 'Independent forwarding and government dispatch of submitted statewide consolidated returns.' },
      { role: 'cao', name: 'Pradeep Narayan Rai', email: 'v03-cao@demo.invalid', scope: 'Minor Irrigation Department', owns: 'Auditees, manuals/risk, annual programmes, assignment orders, reviews checklist/work papers/quality, classifies paras, verifies replies & recoveries.' },
      { role: 'lead', name: 'Nitin Prakash Pandey', email: 'v03-lead@demo.invalid', scope: 'Exec. Engineer Office, Minor Irrigation Div., Lucknow', owns: 'Acknowledges orders, starts fieldwork, requisitions, meetings, assigns checklist/work papers, raises findings, submits quality & draft report.' },
      { role: 'junior', name: 'Rashmi Tiwari', email: 'v03-junior@demo.invalid', scope: 'Exec. Engineer Office, Minor Irrigation Div., Lucknow', owns: 'Acknowledges orders, completes assigned checklist/work papers, uploads evidence, drafts findings (cannot self-approve or start audit).' },
      { role: 'ddo', name: 'Vijay Kumar Saini (DDO)', email: 'v03-ddo@demo.invalid', scope: 'Exec. Engineer Office, Minor Irrigation Div., Lucknow', owns: 'Supplies record request receipts, marks Final reports read/received, submits versioned para replies, uploads recovery receipts.' },
      { role: 'ddo', name: 'Poonam Chauhan (Accounts)', email: 'v03-accounts@demo.invalid', scope: 'Exec. Engineer Office, Minor Irrigation Div., Lucknow', owns: 'Second office preparer for receipts, para replies, and treasury recovery receipt entries.' },
      { role: 'committee', name: 'Shalini Srivastava (Chair)', email: 'v03-chair@demo.invalid', scope: 'Minor Irrigation Department', owns: 'Confirms committee minutes, disposes paras as Committee Chair, logs committee review on monthly returns.' },
      { role: 'committee', name: 'Hemant Kumar Verma (Secretary)', email: 'v03-secretary@demo.invalid', scope: 'Minor Irrigation Department', owns: 'Schedules meetings, curates agenda cases, publishes agendas, records attendance/recusals/decisions, submits minutes.' },
      { role: 'any', name: 'Wrong Office / Wrong Dept (Negative Checks)', email: 'v03-other-office@demo.invalid / v03-other-dept@demo.invalid', scope: 'Subdivision Lucknow / Horticulture Dept', owns: 'Use these to prove cross-office and cross-department isolation blocks visibility and actions.' }
    ]},
    { group: 'Quick-Access Starter Cards (Legacy Compatibility Mode)', note: 'One-click cards on #/login. Useful for standalone + Plan New Audit, Edit Team shortcuts, and Admin V-0.3 permission toggles.', rows: [
      { role: 'admin', name: 'Arjun Verma', email: 'arjun.verma@auditms.in', scope: 'System Administrator', owns: 'Toggles V-0.3 permissions in Users & Roles, manages appointments/transfers, backup/restore, retention register.' },
      { role: 'director', name: 'Dr. Meena Sharma', email: 'meena.sharma@auditms.in', scope: 'Audit Director (Starter)', owns: 'Legacy executive overview, templates, quick approvals.' },
      { role: 'cao', name: 'Rajesh Kumar Singh', email: 'rajesh.singh@auditms.in', scope: 'Chief Audit Officer (Starter)', owns: 'Standalone + Plan New Audit, Audit Teams, document sharing.' },
      { role: 'lead', name: 'Priya Yadav', email: 'priya.yadav@auditms.in', scope: 'Senior Audit Officer (Starter)', owns: 'Starter fieldwork execution and checklist template reuse.' },
      { role: 'junior', name: 'Amit Kumar', email: 'amit.kumar@auditms.in', scope: 'Junior Audit Officer (Starter)', owns: 'Starter task execution and evidence upload.' },
      { role: 'ddo', name: 'Sunita Devi', email: 'sunita.devi@auditms.in', scope: 'Department Coordinator (Health & FW)', owns: 'Starter compliance responses on Health & Family Welfare records.' }
    ]}
  ];

  const BRANCH_META = {
    prereq: { badge: 'Prerequisite Branch', cls: 'branch-kind-prereq', chip: 'bg-sky-100 text-sky-900 border-sky-300' },
    option: { badge: 'Optional / Shortcut', cls: 'branch-kind-option', chip: 'bg-amber-100 text-amber-900 border-amber-300' },
    decision: { badge: 'Decision / Return Loop', cls: 'branch-kind-decision', chip: 'bg-violet-100 text-violet-900 border-violet-300' },
    guard: { badge: 'Guardrail / Negative Check', cls: 'branch-kind-guard', chip: 'bg-rose-100 text-rose-900 border-rose-300' }
  };

  const TRACKS = [
    {
      id: 'phase-1-planning',
      group: 'CORE AUDIT SPINE',
      shortTitle: '1. Planning',
      title: 'Phase 1 · Audit Planning & Annual Programme',
      summary: 'Start every governed audit from risk scoring and an independently approved Annual Programme.',
      whyPhase: 'Prevents unauthorized or ad-hoc audits: the planner (CAO) and approver (Audit Director) must be two different officers.',
      outcome: 'Approved FY programme materializes Planned audits ready for team assignment.',
      steps: [
        {
          id: 'P1-S1',
          role: 'cao',
          title: 'Register auditee unit in Audit Universe (if missing)',
          why: 'An office cannot be audited unless it is registered in the Audit Universe with risk category and periodicity.',
          where: 'Sidebar → Audit Planning → Audit universe',
          actions: ['+ Register auditee', 'Select Department & Office / unit', 'Choose Category (A/B/C) & Periodicity', 'Save'],
          result: 'Office appears in Audit Universe with computed Last & Next audit dates.',
          details: {
            fields: 'Department = Minor Irrigation Department; Office = Executive Engineer Office, Minor Irrigation Division, Lucknow; Category = A; Periodicity = Annual.',
            auto: 'Validates office belongs to department; blocks duplicate unit registration.',
            guard: 'A wrong-department CAO cannot register units outside their appointed department.'
          },
          branches: [
            {
              kind: 'prereq',
              role: 'admin',
              title: 'Office or Department not in dropdown yet?',
              trigger: 'Branch if you need a brand-new Office Unit or Department before registering the auditee.',
              path: 'Sidebar → Departments → View/Manage Units → + Add office unit',
              outcome: 'Creates verified office record; jump to Phase 12 for full Directory & System Study steps.',
              jumpTo: 'phase-12-org'
            },
            {
              kind: 'prereq',
              role: 'cao',
              title: 'Risk score or Audit Manual not ready?',
              trigger: 'Branch if you need a fresh Risk Assessment score or published Manual Checkpoint.',
              path: 'Sidebar → Audit Planning → Risk & manuals → + New version (Publish)',
              outcome: 'Risk scores feed programme prioritization; published manual versions lock for audit linking.'
            }
          ]
        },
        {
          id: 'P1-S2',
          role: 'cao',
          title: 'Draft Annual Programme & add planned engagements',
          why: 'Bundles proposed audits for the Financial Year with rationale, budget, dates, and linked unit.',
          where: 'Sidebar → Audit Planning → Programme approval',
          actions: ['+ New annual programme', 'Enter FY (2026-27) & Title', 'Add proposed engagements', 'Submit Programme'],
          result: 'Programme moves Draft → Submitted and queues for Director review.',
          details: {
            fields: 'Link registered unit, Priority = High, Start/End dates inside FY 2026-27, Audit type = Financial, Method = Post-audit.',
            auto: 'Validates coverage baseline and links auditee risk scores.',
            guard: 'Only Reviewed CAO/Director with programme permission can submit; empty programmes cannot submit.'
          },
          branches: [
            {
              kind: 'option',
              role: 'cao',
              title: 'Quick Demo Shortcut: Standalone Planning (Starter Mode only)',
              trigger: 'Branch ONLY if using Starter card (rajesh.singh@auditms.in) instead of Reviewed v03 accounts.',
              path: 'Sidebar → Audit Planning → Annual Plan → + Plan New Audit → Add to Plan',
              outcome: 'Immediately creates a Legacy Planned audit without programme approval. Hidden in Reviewed v03 mode.'
            }
          ]
        },
        {
          id: 'P1-S3',
          role: 'director',
          handoffNote: 'CAO cannot approve their own programme. Switch to Statewide Audit Director.',
          title: 'Independently Approve Annual Programme',
          why: 'Separation of duties ensures the executive director validates coverage before audits begin.',
          where: 'Sidebar → Audit Planning → Programme approval',
          actions: ['Open Submitted Programme', 'Review engagements & coverage', 'Approve Programme'],
          result: 'Programme becomes Approved; Planned audits appear automatically in Annual Plan & Calendar.',
          details: {
            fields: 'Optional approval remarks; optionally Freeze Coverage Denominator for FY metrics.',
            auto: 'Creates real Planned audit records linked to the programme version.',
            guard: 'Submitter cannot click Approve on their own submission (enforced in programmeRules).'
          },
          branches: [
            {
              kind: 'decision',
              role: 'director',
              title: 'If coverage or dates need rework: Return Programme',
              trigger: 'Branch if Director rejects or sends back the submission.',
              path: 'Programme approval → Return for revision (enter mandatory reason)',
              outcome: 'Status returns to Returned so CAO edits proposals and re-submits as a clean revision.'
            },
            {
              kind: 'guard',
              role: 'cao',
              title: 'Negative Check: Self-approval blocked',
              trigger: 'Verify CAO sees no Approve button on the programme they submitted.',
              path: 'Sign back in as v03-cao@demo.invalid → check Submitted Programme',
              outcome: 'Only Director (distinct officer) can approve.'
            }
          ]
        }
      ]
    },
    {
      id: 'phase-2-launch',
      group: 'CORE AUDIT SPINE',
      shortTitle: '2. Team & Launch',
      title: 'Phase 2 · Team Assignment Order & Audit Start',
      summary: 'Formally appoint Lead & team members, confirm independence, and open fieldwork.',
      why: 'Auditors cannot walk into an office and demand records until an official Assignment Order is issued and every member declares No Conflict.',
      outcome: 'Audit moves Planned → In Progress and unlocks Fieldwork tabs.',
      steps: [
        {
          id: 'P2-S1',
          role: 'cao',
          handoffNote: 'Switch back to CAO (Minor Irrigation) to issue the team order.',
          title: 'Issue Assignment & Tour Programme Order',
          why: 'Legally designates the Audit Lead, team members, tour dates, and duties for this engagement.',
          where: 'Audits → Open Planned Audit → Overview → Assignment and tour programme',
          actions: ['Issue assignment order', 'Pick Lead (Nitin) & Member (Rashmi)', 'Order ref DEMO-ORD-01 & Tour dates', 'Issue order'],
          result: 'Order status becomes Active; participants show Acknowledgement pending.',
          details: {
            fields: 'Lead = Nitin Prakash Pandey; Members = Rashmi Tiwari; Order ref = DEMO-ORD-01; Tour dates within audit window.',
            auto: 'Checks date overlap across active audits (requires Overlap override reason if overlapping) and notifies all assigned officers.',
            guard: 'Junior cannot be assigned as Lead; tour dates outside audit window are rejected.'
          },
          branches: [
            {
              kind: 'option',
              role: 'cao',
              title: 'Optional: Create/reuse named Audit Teams or Assignment Word (.docx)',
              trigger: 'Branch if managing standing teams or printing the issued order.',
              path: 'Sidebar → Audit Teams → + Create Team  OR  Assignment card → Assignment Word (.docx)',
              outcome: 'Starter/statewide users manage reusable teams; legacy audits without orders use Overview → ✎ Edit Team.'
            },
            {
              kind: 'option',
              role: 'cao',
              title: 'Optional: Cancel unstarted Assignment Order',
              trigger: 'Branch if wrong dates or members were chosen before fieldwork starts.',
              path: 'Assignment card → Cancel assignment (reason)',
              outcome: 'Marks order Cancelled in history and unlocks issuing a corrected order. Blocked once In Progress.'
            }
          ]
        },
        {
          id: 'P2-S2',
          role: 'lead',
          handoffNote: 'Each named officer must sign in personally to sign their Conflict of Interest declaration.',
          title: 'Audit Lead acknowledges Order (No conflict)',
          why: 'Records personal independence declaration before accessing fieldwork controls.',
          where: 'Audit Workspace → Overview → Assignment and tour programme',
          actions: ['Acknowledge / disclose conflict', 'Select No conflict', 'Enter declaration text', 'Record decision'],
          result: 'Lead shows No conflict; waits for remaining team members.',
          details: {
            fields: 'Declaration = No personal or financial conflict with audited office.',
            auto: 'Stamps acknowledgedAt and user ID.',
            guard: 'Start Fieldwork stays locked until Junior member also acknowledges.'
          },
          branches: [
            {
              kind: 'decision',
              role: 'lead',
              title: 'If Conflict Disclosed',
              trigger: 'Branch if Lead or Junior selects Conflict disclosed + reason.',
              path: 'Record decision → Conflict disclosed',
              outcome: 'Audit start is blocked until CAO cancels the order and assigns an unconflicted officer.'
            }
          ]
        },
        {
          id: 'P2-S3',
          role: 'junior',
          handoffNote: 'Switch to Junior Auditor to complete team independence sign-off.',
          title: 'Junior Auditor acknowledges Order (No conflict)',
          why: 'Every participant on the order must clear conflict checks—not just the Lead.',
          where: 'Audit Workspace → Overview → Assignment and tour programme',
          actions: ['Acknowledge / disclose conflict', 'Select No conflict', 'Record decision'],
          result: '100% team acknowledged. Junior still cannot start fieldwork directly.',
          details: {
            fields: 'Declaration = No conflict.',
            auto: 'Unlocks Start Fieldwork exclusively for the assigned Lead.',
            guard: 'Sign in as Junior and verify Review tab does NOT allow Start Fieldwork.'
          }
        },
        {
          id: 'P2-S4',
          role: 'lead',
          handoffNote: 'Switch back to Audit Lead (only the acknowledged Lead can start a managed audit).',
          title: 'Start Fieldwork (Planned → In Progress)',
          why: 'Activates execution tabs (Requests, Checklist, Work Papers, Evidence, Findings) and logs start timestamp.',
          where: 'Audit Workspace → Review (or My Tasks → Start audit)',
          actions: ['Start Fieldwork', 'Optional remarks', 'Confirm'],
          result: 'Status badge shifts Planned → In Progress.',
          details: {
            fields: 'Remarks (optional).',
            auto: 'Logs startedAt, startedBy, Review History, and Action History.',
            guard: 'Blocked if any participant is pending or disclosed conflict, or if attempted by Junior/CAO.'
          },
          branches: [
            {
              kind: 'option',
              role: 'cao',
              title: 'Surprise Audit? Release Surprise Schedule',
              trigger: 'Branch only if this engagement was planned as a surprise audit.',
              path: 'Audit Workspace → Overview → Release surprise schedule (reason)',
              outcome: 'Unlocks office visibility so Requests can be dispatched to the auditee DDO.'
            }
          ]
        }
      ]
    },
    {
      id: 'phase-3-fieldwork',
      group: 'CORE AUDIT SPINE',
      shortTitle: '3. Fieldwork',
      title: 'Phase 3 · Fieldwork: Requisitions, Checklist, Work Papers & Evidence',
      summary: 'Request records from the office, run audit procedures, review work papers, and preserve evidence.',
      why: 'Creates an unalterable trail of what records were requested, submitted, rejected, tested, and verified.',
      outcome: 'All checklist items verified, work papers approved, and evidence linked to the engagement.',
      steps: [
        {
          id: 'P3-S1',
          role: 'lead',
          title: 'Draft & Dispatch Record Request to Auditee Office',
          why: 'Gives the audited office a clear deadline and item list to submit cashbooks, registers, and vouchers.',
          where: 'Audit Workspace → Fieldwork → Requests',
          actions: ['+ Draft request', 'Add Period, Deadline & Recipients', 'List items (one per line)', 'Save draft', 'Dispatch'],
          result: 'Status moves Draft → Open; only chosen active office coordinators can see it.',
          details: {
            fields: 'Record period = FY 2025-26; Order ref = DEMO-REQ-01; Recipient = Vijay Kumar Saini; Items = Cashbook FY 2025-26, Voucher register.',
            auto: 'Draft is invisible to DDO until Dispatch; notifies selected office coordinators.',
            guard: 'Cross-office user (v03-other-office@demo.invalid) sees nothing.'
          },
          branches: [
            {
              kind: 'option',
              role: 'lead',
              title: 'Optional: Edit Draft or Export Requisition Word (.docx)',
              trigger: 'Branch while in Draft (Edit) or after Dispatch (Export).',
              path: 'Requests card → Edit draft / Requisition Word (.docx)',
              outcome: 'Downloads formatted requisition sheet without altering saved request.'
            }
          ]
        },
        {
          id: 'P3-S2',
          role: 'ddo',
          handoffNote: 'Switch to Department Coordinator / DDO of the audited office.',
          title: 'DDO stages Draft Receipt & submits Requested Records',
          why: 'Separates internal office preparation (Draft reply) from formal delivery (Submitted).',
          where: 'Audits (or My Tasks) → Office record requests',
          actions: ['Open request', 'Prepare receipt (Item 1 & 2)', 'Attach sample file + Save decision', 'Submit receipt'],
          result: 'Items show Receipt v1 · Submitted; request status becomes Partially supplied / Submitted.',
          details: {
            fields: 'Remarks + file upload saved into IndexedDB files store.',
            auto: 'Draft reply stays private to preparer until Submit receipt is clicked.',
            guard: 'Another office user (v03-accounts) cannot submit a Draft reply staged by v03-ddo.'
          }
        },
        {
          id: 'P3-S3',
          role: 'lead',
          handoffNote: 'Switch back to Audit Lead to review and accept or return submitted records.',
          title: 'Accept complete records (or Request correction for deficient items)',
          why: 'Ensures missing vouchers are flagged with versioned resubmissions while keeping v1 permanently.',
          where: 'Audit Workspace → Fieldwork → Requests',
          actions: ['Item 1 → Accept', 'Item 2 → Request correction (or Accept all)'],
          result: 'Request turns Complete when every item is Accepted.',
          details: {
            fields: 'Acceptance or deficiency remarks.',
            auto: 'Logs full receipt timeline; clears pending task from DDO My Tasks once complete.',
            guard: 'Accepting/returning is blocked outside the audit team.'
          },
          branches: [
            {
              kind: 'decision',
              role: 'ddo',
              title: 'If marked Deficient: Resubmit v2 + Lead Extend Deadline',
              trigger: 'Branch when Lead clicks Request correction on Item 2.',
              path: 'Lead: Extend deadline (reason) → Switch DDO: Prepare receipt v2 + Submit → Lead: Accept',
              outcome: 'Receipt v1 remains preserved alongside Receipt v2 for full audit proof.'
            }
          ]
        },
        {
          id: 'P3-S4',
          role: 'lead',
          title: 'Set up Checklist, assign Tasks & Entry Meeting',
          why: 'Links verification steps to the published manual/checkpoint revision and logs formal entry meeting.',
          where: 'Audit Workspace → Fieldwork → Checklist & Work Papers / Overview → Entry & exit meetings',
          actions: ['+ Add Item / Link exact revision', 'Assign checklist item to Junior', '+ New Work Paper', '+ Record meeting (Entry)'],
          result: 'Junior has assigned checklist items & draft work paper; Entry meeting recorded.',
          details: {
            fields: 'Checklist item assigned to Rashmi Tiwari; Entry meeting attendees & summary notes.',
            auto: 'Snapshots linked manual rule/checkpoint revision onto the item.',
            guard: 'On managed audits, Replace Template is disabled once checklist items exist (Append still works).'
          },
          branches: [
            {
              kind: 'option',
              role: 'lead',
              title: 'Optional: Save / Apply Checklist Templates & Bulk Import',
              trigger: 'Branch to build reusable checklists across engagements.',
              path: 'Checklist → Save as Template  OR  Apply Template (Append)',
              outcome: 'Saves shared template with custom badge for future engagements.'
            }
          ]
        },
        {
          id: 'P3-S5',
          role: 'junior',
          handoffNote: 'Switch to Junior Auditor to execute assigned fieldwork.',
          title: 'Complete Checklist, Submit Work Paper & Upload Evidence',
          why: 'Documents test results and underlying vouchers before verification.',
          where: 'Audit Workspace → Fieldwork (Checklist / Work Papers) & Evidence',
          actions: ['Mark checklist item Done', 'Fill Work Paper & Submit', 'Evidence → + Upload Evidence'],
          result: 'Checklist item Pending verification; Work Paper Submitted; Evidence stored at v1.',
          details: {
            fields: 'Work Paper summary, conclusion, linked manual ref; Evidence category & file attachment.',
            auto: 'Tracks uploader, timestamp, and file SHA/metadata.',
            guard: 'Junior cannot click Verify (✓) on their own checklist item or Approve their own Work Paper.'
          }
        },
        {
          id: 'P3-S6',
          role: 'cao',
          handoffNote: 'Switch to CAO (or distinct Reviewer/Lead) to verify Junior work.',
          title: 'Verify Checklist & Approve Work Papers (Independent Review)',
          why: 'Independent verification ensures every audit step is backed by sufficient evidence.',
          where: 'Audit Workspace → Fieldwork → Checklist & Work Papers',
          actions: ['Click ✓ (Verify) on Checklist item', 'Open Submitted Work Paper', 'Approve (✓)'],
          result: 'Checklist shows Verified; Work Paper moves Submitted → Approved.',
          details: {
            fields: 'Reviewer remarks.',
            auto: 'Records independent verifier timestamp (must differ from preparer/submitter).',
            guard: 'Cannot verify/approve a task you yourself marked done/submitted.'
          },
          branches: [
            {
              kind: 'decision',
              role: 'cao',
              title: 'If working paper lacks proof: Return for Rework',
              trigger: 'Branch when Reviewer selects Request Changes on a submitted Work Paper.',
              path: 'Work Paper → Return / Request Changes (reason) → Switch Junior: Edit & Resubmit',
              outcome: 'Preserves review history and prevents unreviewed conclusions.'
            },
            {
              kind: 'option',
              role: 'lead',
              title: 'Optional: Version Evidence, Share with Office & Team Discussion',
              trigger: 'Branch for evidence updates, auditee visibility, or internal audit chat.',
              path: 'Evidence → Edit/Add files (v2) / Mark Office-shareable  OR  Activity → Team Discussion → Send',
              outcome: 'Only evidence marked Office-shareable becomes visible to the audited office DDO.'
            }
          ]
        }
      ]
    },
    {
      id: 'phase-4-review',
      group: 'CORE AUDIT SPINE',
      shortTitle: '4. Findings & Review',
      title: 'Phase 4 · Findings, Para Classification & Quality Review',
      summary: 'Record audit objections, classify official paras, and obtain formal Quality Approval.',
      why: 'Turns fieldwork exceptions into tracked statutory Paras and verifies the engagement file passes Quality Review before issuing a report.',
      outcome: 'Paras classified (II(A)/II(B)), Quality Package Approved, Audit status = Approved.',
      steps: [
        {
          id: 'P4-S1',
          role: 'lead',
          title: 'Raise Finding / Objection & Corrective Action',
          why: 'Captures monetary irregularity, rule violated, root cause, recommendation, and linked evidence.',
          where: 'Audit Workspace → Findings & Objections → Findings / Corrective Actions',
          actions: ['+ Raise Finding', 'Enter Title, Category, Severity, Amount (0.1 lakh)', 'Save', '+ Raise Observation (Corrective Action)'],
          result: 'Finding created as Open; linked observation tracked on timeline.',
          details: {
            fields: 'Example: Irregular voucher payment; Involved amount = 0.1 lakh (INR 10,000); Severity = High; Rule link.',
            auto: 'Appears in Audit Findings count and global Findings & Objections register.',
            guard: 'Closed/Completed audits block creating new findings.'
          }
        },
        {
          id: 'P4-S2',
          role: 'cao',
          handoffNote: 'Switch to CAO to assign official statutory Para Classification and recoverable amount.',
          title: 'Classify Official Para (II(A) / II(B)) & Confirm Recovery Ledger',
          why: 'Statutory Inspection Reports separate serious financial/fraud paras (II(A)) from procedural/regularity paras (II(B)).',
          where: 'Findings (/findings) → Open Finding Modal → Official para register',
          actions: ['Classify para', 'Choose Part II(A) or II(B) & Para No (e.g. A-1)', 'Save', 'Recovery ledger → Confirm recoverable amount (INR 1,000)'],
          result: 'Finding becomes classified official Para; initial recoverable ledger amount locked.',
          details: {
            fields: 'Para Part = II(A) or II(B); Para No = A-1 / B-1; Assessed recoverable = 1000.',
            auto: 'Creates official para tracking state and initializes recovery ledger math.',
            guard: 'Cannot confirm recoverable amount above involved amount or after disposal.'
          }
        },
        {
          id: 'P4-S3',
          role: 'lead',
          handoffNote: 'Switch to Audit Lead to record Exit Meeting and submit the audit for Quality Review.',
          title: 'Record Exit Meeting & Submit Audit Quality Package',
          why: 'Signals all fieldwork, evidence, and paras are complete for managerial quality sign-off.',
          where: 'Audit Workspace → Overview (Meetings) & Review tab',
          actions: ['Overview → + Record meeting (Exit)', 'Review tab → Submit for Review'],
          result: 'Audit status moves In Progress → Under Review.',
          details: {
            fields: 'Quality submission summary / review notes.',
            auto: 'Notifies CAO/Reviewer; blocks further checklist edits while under review.',
            guard: 'Requires prerequisites (checklist & work paper checks) before clean approval.'
          }
        },
        {
          id: 'P4-S4',
          role: 'cao',
          handoffNote: 'Switch to CAO (distinct from Lead submitter) for Quality Approval.',
          title: 'Review & Approve Audit Quality Package',
          why: 'Confirms fieldwork meets internal audit standards prior to issuing the official Inspection Report.',
          where: 'Audit Workspace → Review',
          actions: ['Inspect Review History & Current Status', 'Approve Audit'],
          result: 'Audit status moves Under Review → Completed/Approved quality state, unlocking Final Report issuance.',
          details: {
            fields: 'Quality approval remarks.',
            auto: 'Records quality approver identity so the Report Issuer must later be a third/distinct Director where governed.',
            guard: 'Lead who submitted for review cannot click Approve Audit on their own submission.'
          },
          branches: [
            {
              kind: 'decision',
              role: 'cao',
              title: 'If evidence or paras are incomplete: Request Changes',
              trigger: 'Branch if Reviewer finds gaps.',
              path: 'Review tab → Request Changes (enter mandatory defects note)  OR  🔔 Send Review Reminder',
              outcome: 'Audit returns In Progress to Lead so issues are fixed before resubmitting.'
            }
          ]
        }
      ]
    },
    {
      id: 'phase-5-reporting',
      group: 'CORE AUDIT SPINE',
      shortTitle: '5. Report & Sign',
      title: 'Phase 5 · Inspection Report Drafting, Final Issue & Signature',
      summary: 'Compile the Inspection Report, approve it, and issue an immutable Final snapshot with export & signature.',
      why: 'Once issued as Final, an Inspection Report is frozen forever—future template edits or live data edits never alter what was served to the office.',
      outcome: 'Inspection Report status = Final; frozen HTML/Word/Workbook snapshot & optional SHA-256 signature attached.',
      steps: [
        {
          id: 'P5-S1',
          role: 'lead',
          title: 'Draft & Submit Inspection Report',
          why: 'Assembles Executive Summary, Scope, Findings/Paras, and Recommendations into a structured report.',
          where: 'Audit Workspace → Reports (or Sidebar → Audit Reports → + Generate Report)',
          actions: ['+ Generate Report', 'Pick Audit & Template', 'Edit sections / Report ref DEMO-IR-01', 'Submit for Review'],
          result: 'Report moves Draft → In Review.',
          details: {
            fields: 'Report ref = DEMO-IR-01; include classified paras.',
            auto: 'Queues report for CAO approval.',
            guard: 'Cannot jump straight from Draft to Final in Reviewed workflow.'
          }
        },
        {
          id: 'P5-S2',
          role: 'cao',
          handoffNote: 'Switch to CAO to approve the submitted draft report.',
          title: 'Approve Inspection Report',
          why: 'Clears technical content before executive Final issuance.',
          where: 'Audit Reports → Open In Review Report',
          actions: ['Review sections & paras', 'Approve'],
          result: 'Report moves In Review → Approved.',
          details: {
            fields: 'Approval remarks.',
            auto: 'Stamps report.approvedBy so an independent issuer must issue Final.',
            guard: 'Same officer who submitted cannot approve.'
          }
        },
        {
          id: 'P5-S3',
          role: 'director',
          handoffNote: 'Switch to Audit Director (must be different from the report approver).',
          title: 'Issue Final Inspection Report & Freeze Snapshot',
          why: 'Locks the official record, generates printable exports (.docx / .xlsx / Print), and releases it to the audited office.',
          where: 'Audit Reports → Open Approved Report',
          actions: ['Issue Final Report', 'Export Word (.docx) / Workbook (.xlsx)', 'Optional: Attach Detached SHA-256 Signature'],
          result: 'Report moves Approved → Final (permanently immutable). Audited office DDO now sees the report.',
          details: {
            fields: 'Issued date, Final snapshot frozen on the report record; optional signature certificate metadata & detached SHA-256.',
            auto: 'Triggers notifications to audited office coordinators; report snapshot cannot be overwritten by template changes.',
            guard: 'Approver (CAO) cannot also click Issue Final Report (three-way separation).'
          },
          branches: [
            {
              kind: 'option',
              role: 'ddo',
              title: 'Auditee DDO Receipt & Report Read Acknowledgment',
              trigger: 'Branch right after Final issuance to verify office delivery.',
              path: 'Sign in as v03-ddo@demo.invalid → Audit Reports → Open Final Report → Mark Received / Read',
              outcome: 'Logs exact official receipt timestamp by the audited office.'
            },
            {
              kind: 'option',
              role: 'director',
              title: 'Need a post-issue correction? Issue Corrigendum / Edit Templates',
              trigger: 'Branch if a Final report contains a clerical typo requiring a formal addendum.',
              path: 'Final Report → Issue Corrigendum (v2)  OR  Audit Reports → Templates → + New Template',
              outcome: 'Original v1 Final snapshot remains untouched while formal corrigendum tracks the change.'
            }
          ]
        }
      ]
    },
    {
      id: 'phase-6-closure',
      group: 'CORE AUDIT SPINE',
      shortTitle: '6. Closure',
      title: 'Phase 6 · Engagement Closure & Working Paperwork',
      summary: 'Sign off working paperwork and formally close the engagement.',
      why: 'Prevents closing an audit cleanly until checklist, quality review, Final report, and paperwork gates are satisfied.',
      outcome: 'Audit status = Closed (read-only historical record; paras continue separately in Track 2).',
      steps: [
        {
          id: 'P6-S1',
          role: 'lead',
          title: 'Complete Audit Paperwork Checklist',
          why: 'Verifies physical/digital audit binder completeness (programme, order, requisitions, meetings, work papers, draft paras).',
          where: 'Audit Workspace → Overview / Review → Working Paperwork',
          actions: ['Check paperwork readiness items', 'Record Lead sign-off'],
          result: 'Paperwork gate satisfied for closure.',
          details: {
            fields: 'Checklist confirmation toggles & index ref.',
            auto: 'Checked by closureRules before allowing Director Close.'
          }
        },
        {
          id: 'P6-S2',
          role: 'director',
          handoffNote: 'Switch to Audit Director to formally close the engagement.',
          title: 'Close Audit Engagement',
          why: 'Seals the fieldwork phase while keeping issued Paras active in Findings & Compliance until disposed.',
          where: 'Audit Workspace → Review',
          actions: ['Verify Completed prerequisites', 'Close Audit (enter closure remarks)'],
          result: 'Audit status moves Completed → Closed.',
          details: {
            fields: 'Closure summary remarks.',
            auto: 'Locks Checklist, Work Papers, Evidence uploads, and Findings creation; preserves full history.',
            guard: 'Negative Check: Trying to close an audit with unverified checklist items or no Final report is blocked.'
          },
          branches: [
            {
              kind: 'decision',
              role: 'director',
              title: 'Need to reopen a Closed engagement?',
              trigger: 'Branch if new administrative direction requires unlocking a closed audit file.',
              path: 'Closed Audit → Review tab → Reopen Audit (mandatory reason)',
              outcome: 'Audited reopen event logged in Action History; follow-up on Paras happens in Phase 7 & 8 next without needing to reopen the whole audit.'
            }
          ]
        }
      ]
    },
    {
      id: 'phase-7-para-compliance',
      group: 'POST-AUDIT PARA LIFECYCLE',
      shortTitle: '7. Replies & Recovery',
      title: 'Phase 7 · Auditee Replies, Extensions & Recovery Verification',
      summary: 'Track official office Action Taken Reports (ATR), deadline extensions, and treasury challan recoveries.',
      why: 'Closing an audit does not settle its objections—every Part II(A)/II(B) para stays open until replied, recovered, and formally disposed.',
      outcome: 'Replies verified, treasury receipts verified/reconciled, recovery balance updated.',
      steps: [
        {
          id: 'P7-S1',
          role: 'ddo',
          handoffNote: 'Switch to Audited Office DDO / Accounts (v03-ddo@demo.invalid or sunita.devi@auditms.in).',
          title: 'Download Blank ATR, Prepare & Submit Official Para Reply',
          why: 'Captures official department justification and supporting documents with immutable version history.',
          where: 'Findings (/findings) → Open Para Modal → Official para response',
          actions: ['Download Blank ATR Word (.docx)', 'Draft / Prepare reply + attach file', 'Submit reply (v1)'],
          result: 'Para receives Reply v1 · Submitted; also downloadable as Submitted ATR Word (.docx).',
          details: {
            fields: 'Reply text + attachment saved in files store.',
            auto: 'Draft replies stay invisible to auditors until Submit reply.',
            guard: 'Wrong-office coordinators (v03-other-office) cannot view or reply to this para.'
          },
          branches: [
            {
              kind: 'option',
              role: 'ddo',
              title: 'Need more time? Request Para Extension',
              trigger: 'Branch if office needs a later due date before replying.',
              path: 'Para Modal → Official para follow-up → Request extension (new date + reason) → CAO Approves/Rejects',
              outcome: 'Updates tracked due date cleanly with extension history.'
            }
          ]
        },
        {
          id: 'P7-S2',
          role: 'ddo',
          title: 'Record Treasury Recovery Receipt / Challan',
          why: 'Proves actual money deposited back into the Government treasury against the confirmed recoverable amount.',
          where: 'Para Modal → Recovery ledger & Receipt and adjustment history',
          actions: ['+ Submit recovery receipt', 'Enter Challan/Ref DEMO-RCT-01, Date, Amount (INR 1,000)', 'Attach receipt file', 'Submit'],
          result: 'Receipt enters Pending verification; recovered balance does NOT drop until an auditor verifies it.',
          details: {
            fields: 'Challan ref = DEMO-RCT-01; Receipt amount = 1000; supporting receipt scan.',
            auto: 'Validates positive amount and receipt metadata.'
          }
        },
        {
          id: 'P7-S3',
          role: 'cao',
          handoffNote: 'Switch to CAO to verify the office reply and treasury receipt.',
          title: 'Verify Para Reply & Verify Treasury Receipt',
          why: 'Auditee cannot mark their own money recovered—an independent audit officer must verify the challan.',
          where: 'Findings → Open Para Modal',
          actions: ['Official para response → Verify reply', 'Receipt and adjustment history → Verify'],
          result: 'Reply becomes Verified; Pending recovery drops to INR 0 (Recovered).',
          details: {
            fields: 'Verification remarks.',
            auto: 'Recalculates live recovered/outstanding totals across Findings, Reports, and Periodic Returns.',
            guard: 'DDO cannot verify their own submitted reply or receipt.'
          },
          branches: [
            {
              kind: 'decision',
              role: 'cao',
              title: 'Invalid challan or mistake? Reject or Reverse Receipt',
              trigger: 'Branch if receipt scan is invalid or verified in error.',
              path: 'Receipt history → Reject (if pending)  OR  Reverse receipt (with reason, if already verified)',
              outcome: 'Restores outstanding recoverable balance without deleting the historical receipt entry.'
            }
          ]
        }
      ]
    },
    {
      id: 'phase-8-disposal',
      group: 'POST-AUDIT PARA LIFECYCLE',
      shortTitle: '8. Committee & Disposal',
      title: 'Phase 8 · Audit Committee Hearings, Para Disposal & Reopening',
      summary: 'Close individual audit paras through formal Audit Committee minutes or authorized sanction, with governed reopening.',
      why: 'Requires multi-officer accountability (Secretary drafts minutes → Chair confirms & disposes) so paras cannot be quietly dropped.',
      outcome: 'Para status becomes Settled / Dropped / Waived (or Reopened via governed workflow).',
      steps: [
        {
          id: 'P8-S1',
          role: 'committee',
          handoffNote: 'Switch to Committee Secretary (v03-secretary@demo.invalid).',
          title: 'Schedule Committee Meeting, Build Agenda & Submit Minutes',
          why: 'Places unresolved or partially complied paras before the formal Audit Committee.',
          where: 'Sidebar → Audit Committees (#/committees)',
          actions: ['Schedule / Open Committee Meeting', 'Add Para to Agenda & Publish Agenda', 'Record Attendance, Recusals & Decisions', 'Submit Minutes'],
          result: 'Meeting moves Scheduled → Agenda Published → Minutes Submitted.',
          details: {
            fields: 'Committee = Minor Irrigation Committee; Agenda items linked to Part II(A)/II(B) paras.',
            auto: 'Tracks conflicted/recused members and locks draft decisions for Chair confirmation.',
            guard: 'Committee role/permission + active committee membership required.'
          }
        },
        {
          id: 'P8-S2',
          role: 'committee',
          handoffNote: 'Switch to Committee Chair (v03-chair@demo.invalid) — distinct from Secretary.',
          title: 'Confirm Minutes & Dispose Para (Settled / Dropped)',
          why: 'Formally closes the para based on confirmed committee resolution.',
          where: 'Audit Committees (#/committees) & Para Modal → Official disposal and reopening',
          actions: ['Committees → Confirm Minutes (or Return)', 'Open Para Modal → Official disposal → Dispose as Settled / Dropped'],
          result: 'Para turns Settled / Dropped and closes out of active pending counts.',
          details: {
            fields: 'Disposal authority, committee minute ref, disposal reason.',
            auto: 'Freezes recovery edits on disposed para; preserves full audit trail.',
            guard: 'Cannot confirm minutes you submitted yourself.'
          },
          branches: [
            {
              kind: 'option',
              role: 'cao',
              title: 'Alternative Path: Direct Authority Approval (Without Committee)',
              trigger: 'Branch when CAO/Director holds para.authority.approve to settle/waive directly with legal sanction.',
              path: 'Para Modal → Official disposal → Record Authority Approval (Sanction ref & legal rule)',
              outcome: 'Disposes para via statutory authority rule while enforcing approval boundaries.'
            },
            {
              kind: 'decision',
              role: 'cao',
              title: 'Need to Reopen a Settled/Dropped Para?',
              trigger: 'Branch if subsequent audit/vigilance uncovers new facts.',
              path: 'Para Modal → Request Reopen (reason) → Switch Distinct Approver (Director) → Approve Reopen',
              outcome: 'Two-step Reopen request + independent approval restores Para back to Open without erasing prior history.'
            },
            {
              kind: 'option',
              role: 'cao',
              title: 'Correspondence & Register Export',
              trigger: 'Branch to log official letters or export statutory Objection Register.',
              path: 'Para Modal → Official para follow-up  OR  Findings → Open Audit Objection Register → Export',
              outcome: 'Maintains official letter numbers/dispatch dates and produces Part II(A)/II(B) register extract.'
            }
          ]
        }
      ]
    },
    {
      id: 'phase-9-returns',
      group: 'RETURNS & OVERSIGHT',
      shortTitle: '9. Returns & State',
      title: 'Phase 9 · Periodic Returns, Statewide Consolidation & Directives',
      summary: 'Aggregate monthly/quarterly para and recovery figures from department → committee → director → State Internal Auditor.',
      why: 'Prevents manual spreadsheet manipulation: return metrics derive directly from verified system paras and recoveries.',
      outcome: 'Department return Accepted, Statewide Consolidation Dispatched to Government.',
      steps: [
        {
          id: 'P9-S1',
          role: 'director',
          handoffNote: 'Switch to Audit Director to open the reporting period.',
          title: 'Configure / Open Periodic Return Window',
          why: 'Defines the official cut-off period for all departments to submit monthly returns.',
          where: 'Sidebar → Periodic Returns (#/returns)',
          actions: ['Create / Open Period (e.g. Monthly FY 2026-27)', 'Set Cutoff & Due Date'],
          result: 'Period appears in Configured Periods.',
          details: { fields: 'Period label, start/end cutoff dates.', auto: 'Unlocks department return drafting for active departments.' }
        },
        {
          id: 'P9-S2',
          role: 'cao',
          handoffNote: 'Switch to Department CAO (v03-cao@demo.invalid) to compile department figures.',
          title: 'Generate Draft Return & Submit Department Return',
          why: 'Snapshots live Opening, Added, Settled, Closing, and Recovery figures for the department.',
          where: 'Sidebar → Periodic Returns',
          actions: ['Generate / Open Draft Return', 'Review auto-computed figures', 'Submit Return'],
          result: 'Return moves Draft → Submitted.',
          details: { fields: 'Auto-calculated counts from Minor Irrigation paras & verified receipts.', guard: 'Reviewed CAO can only prepare returns for their appointed department.' }
        },
        {
          id: 'P9-S3',
          role: 'committee',
          handoffNote: 'Optional / Required governance step: Switch to Committee Chair, then Audit Director.',
          title: 'Committee Chair Logs Review → Director Accepts Return',
          why: 'Confirms committee oversight before statewide consolidation.',
          where: 'Sidebar → Periodic Returns',
          actions: ['Committee Chair: Record Committee Review', 'Switch Director → Accept Return (or Return for revision)'],
          result: 'Return status becomes Accepted.',
          details: { auto: 'Locked figures feed into Statewide Consolidation.', guard: 'Submitter cannot accept their own return.' }
        },
        {
          id: 'P9-S4',
          role: 'sia',
          handoffNote: 'Director prepares Consolidated Statewide Return → Switch to State Internal Auditor (v03-state-forwarder@demo.invalid).',
          title: 'Consolidate Statewide Return & Forward to Government',
          why: 'Two-person executive dispatch ensures Director cannot both compile and unilaterally transmit statewide returns.',
          where: 'Sidebar → Periodic Returns → Consolidation',
          actions: ['Director: Compile & Submit Consolidation', 'Switch State Internal Auditor → Forward & Dispatch to Government'],
          result: 'Consolidation status becomes Dispatched to Government.',
          details: { fields: 'Dispatch reference & government recipient.', guard: 'Director who compiled consolidation is blocked from clicking Forward/Dispatch.' },
          branches: [
            {
              kind: 'option',
              role: 'director',
              title: 'State Directives & Annual Coverage Overview',
              trigger: 'Branch to record Government/Finance Department directives or freeze coverage denominators.',
              path: 'Dashboard / Planning → State Directives & Coverage Baseline',
              outcome: 'Tracks directives issued to departments and freezes FY coverage denominator cleanly.'
            }
          ]
        }
      ]
    },
    {
      id: 'phase-10-analytics',
      group: 'RETURNS & OVERSIGHT',
      shortTitle: '10. Analytics',
      title: 'Phase 10 · Analytics, Flagged Payments & Transaction Screening',
      summary: 'Review continuous monitoring flags, escalate high-risk vouchers to findings, and screen imported CSV ledgers.',
      why: 'Lets auditors spot split payments, round-sum transfers, and duplicate vendor bills before or during audit fieldwork.',
      outcome: 'Flagged transactions cleared or escalated into Findings; local CSV batch screened.',
      steps: [
        {
          id: 'P10-S1',
          role: 'lead',
          title: 'Review Flagged Payments & Escalate Anomaly',
          why: 'Converts automated expenditure red flags into formal audit review or findings.',
          where: 'Sidebar → Risk Analytics (#/analytics)',
          actions: ['Inspect Flagged Payments table', 'Filter by risk/department', 'Mark Reviewed / Escalate to Audit Finding'],
          result: 'Flag updates status and creates linked finding/inquiry when escalated.',
          details: { auto: 'Updates analytics resolution counters and activity log.' }
        },
        {
          id: 'P10-S2',
          role: 'lead',
          title: 'Import & Screen Local Transactions (CSV / Feed)',
          why: 'Runs deterministic anomaly rules locally in-browser on any uploaded ledger extract.',
          where: 'Sidebar → Risk Analytics → Local Transaction Screening',
          actions: ['Import / Upload CSV or Sample Batch', 'Run Screening Rules', 'Inspect Flag Reasons & Export'],
          result: 'Displays risk score, matched rule triggers, and clear vs. flagged rows.',
          details: { auto: 'All screening runs client-side without external server calls.' }
        }
      ]
    },
    {
      id: 'phase-11-operations',
      group: 'DAILY OPS & ORG SETUP',
      shortTitle: '11. Tasks & Notices',
      title: 'Phase 11 · My Tasks, Notices, Reminders & Direct Messages',
      summary: 'Work through personal priority queues, send official notices, escalate overdue paras, and message teammates.',
      why: 'Gives every role one daily inbox (`My Tasks`) and formal notice delivery tracking.',
      outcome: 'Overdue items escalated with logged reminders; official notices acknowledged.',
      steps: [
        {
          id: 'P11-S1',
          role: 'any',
          title: 'Triage My Tasks & Update Handover / Deadline',
          why: 'Surfaces only items needing your current action (acknowledgments, pending receipts, reviews, paras).',
          where: 'Sidebar → My Tasks (#/inbox)',
          actions: ['Review Pending work & Official correspondence', 'Open work (deep link)', 'Handover / deadline (where eligible)', 'Export ▾'],
          result: 'Jumps directly into the target record; clears automatically once underlying task finishes.',
          details: { auto: 'Computed dynamically from live permissions, assignment, and status.' }
        },
        {
          id: 'P11-S2',
          role: 'cao',
          title: 'Publish Notices & Escalate Overdue Compliance Reminders',
          why: 'Broadcasts circulars with read tracking and enforces escalation reminder cooldowns/policies.',
          where: 'Sidebar → Notices & Circulars (#/notices) & Findings (🔔 Send Reminder)',
          actions: ['Notices → New notice (Immediate or Scheduled)', 'Switch Recipient → Received tab → Acknowledge / Mark Read', 'Findings → 🔔 Send Reminder'],
          result: 'Tracks Received/Sent/Scheduled/Cancelled tabs and logs escalation communication.',
          details: {
            fields: 'Notice priority = Important; recipient scope; Reminder escalation tier.',
            guard: 'Blocked recipients or wrong departments cannot see scoped notices; cancelled scheduled notices do not deliver.'
          },
          branches: [
            {
              kind: 'option',
              role: 'any',
              title: 'Direct Messaging between Active Officers',
              trigger: 'Branch for informal or cross-team coordination.',
              path: 'Sidebar → Messages (#/messages) → Select user → Send message',
              outcome: 'Real-time workspace message thread with unread badge updates.'
            }
          ]
        }
      ]
    },
    {
      id: 'phase-12-org',
      group: 'DAILY OPS & ORG SETUP',
      shortTitle: '12. Units & Studies',
      title: 'Phase 12 · Departments, Office Units & System Studies',
      summary: 'Maintain master auditee directory across 75 districts and complete pre-audit System Studies.',
      why: 'Accurate office/district mapping prevents posting errors and ensures requisitions route to the real DDO.',
      outcome: 'Office unit active under district master; System Study Approved and selectable in audits.',
      steps: [
        {
          id: 'P12-S1',
          role: 'admin',
          title: 'Manage Departments & Register Office Units',
          why: 'Every Reviewed appointment and Audit Universe unit ties back to a Department and Office ID.',
          where: 'Sidebar → Departments (#/departments)',
          actions: ['+ New Department (or Manage Units on existing dept)', '+ Add office unit', 'Select UP District & DDO Code', 'Save'],
          result: 'Department/Unit becomes active in Planning, Universe, and User Appointment pickers.',
          details: { guard: 'Cannot assign an officer to an Inactive office unit; district must match office district.' }
        },
        {
          id: 'P12-S2',
          role: 'cao',
          title: 'Draft, Submit & Approve a System Study',
          why: 'Documents internal controls and scheme rules before planning specialized performance/system audits.',
          where: 'Sidebar → System Studies (#/system-studies)',
          actions: ['+ New System Study', 'Enter Controls & Process Risks', 'Submit', 'Director: Approve'],
          result: 'System Study turns Approved and can be attached to new Audit Plans.',
          details: { guard: 'Only Approved system studies appear for linking on new audits.' }
        }
      ]
    },
    {
      id: 'phase-13-admin',
      group: 'ADMIN, SECURITY & DATA',
      shortTitle: '13. Roles & Auth',
      title: 'Phase 13 · Permissions, Reviewed Appointments & Officer Transfers',
      summary: 'Enable governed V-0.3 permissions, manage dual-layer officer appointments, and execute safe transfers.',
      why: 'Separates technical user administration from business authority—Admin sets permissions and appointments, not audit decisions.',
      outcome: 'Active Reviewed appointment grants exact scoped powers; transfers keep historical approvals intact.',
      steps: [
        {
          id: 'P13-S1',
          role: 'admin',
          title: 'Enable V-0.3 Permission Switches & Inspect Reviewed Appointments',
          why: 'In a fresh normal workspace, newer V-0.3 permissions start OFF until Admin explicitly enables them.',
          where: 'Sidebar → Users & Roles (#/admin/users)',
          actions: ['Roles & Permissions tab → enable V-0.3 switches', 'Users tab → Manage Appointments', 'Add/Edit Reviewed Appointment (Scope: UP / Dept / Office)', 'Save'],
          result: 'Buttons appear only where BOTH Role Permission AND Active Appointment allow it.',
          details: {
            fields: 'Appointment Mode = Reviewed; Scope = UP / Department / Office; effective start/end dates.',
            guard: 'A Reviewed business account cannot be assigned the technical Admin role.'
          }
        },
        {
          id: 'P13-S2',
          role: 'any',
          title: 'Switch Active Appointment in My Profile & Transfer Officer',
          why: 'Allows an officer holding dual charge to switch appointment context cleanly, and lets Admin transfer postings.',
          where: 'Top-right Menu → My Profile (#/profile) & Users & Roles → Transfer Posting',
          actions: ['Profile: Select Active Appointment & Save', 'Admin: Transfer officer to new Office/Dept (with effective date)'],
          result: 'New scope applies immediately to future actions while preserving past attribution.',
          details: { guard: 'Reviewed users cannot elevate scope on Profile—only switch among Admin-granted appointments.' }
        }
      ]
    },
    {
      id: 'phase-14-data',
      group: 'ADMIN, SECURITY & DATA',
      shortTitle: '14. Data & Demos',
      title: 'Phase 14 · Rules, Documents, Retention, Backups & Live Demos',
      summary: 'Maintain rule references, protect records under retention, verify logs, backup/restore JSON, and run isolated walkthroughs.',
      why: 'Safeguards legal evidence against accidental deletion and lets teams demonstrate workflows without altering live workspace state.',
      outcome: 'Full backup exported/validated; isolated demo database leaves normal workspace untouched.',
      steps: [
        {
          id: 'P14-S1',
          role: 'cao',
          title: 'Manage Rule References & Document Repository',
          why: 'Keeps statutory rule citations current and manages versioned shared office documents.',
          where: 'Sidebar → Rule References (#/rules) & Document Repository (#/documents)',
          actions: ['Rules: + Add Rule Reference', 'Documents: Upload v2 (⇧), Share (↗ View/Edit), Archive & Restore'],
          result: 'Rule links stay consistent; document versions preserve v1 history.',
          details: { guard: 'Retention-protected or referenced files cannot be deleted.' }
        },
        {
          id: 'P14-S2',
          role: 'admin',
          title: 'Record Retention Designation, Inspect Logs & Backup/Restore',
          why: 'Locks issued Final records under formal retention policy and creates portable full-workspace backups.',
          where: 'Sidebar → Activity Log (#/activity) & Settings → Data (#/admin/settings)',
          actions: ['Activity Log: Filter Trail & Login History', 'Settings → Data → Retention Register → Record policy / Designate archived', 'Download Backup (.json)', 'Test Restore (validates schema & checksums)'],
          result: 'Full IndexedDB + files backup downloads as JSON; invalid backups fail cleanly with zero partial writes.',
          details: { guard: 'Cannot delete retention-locked records or archive an unfinalized Draft report.' },
          branches: [
            {
              kind: 'option',
              role: 'any',
              title: 'Play Automated Isolated Demos (Project Guide)',
              trigger: 'Branch anytime to watch automated UI walkthroughs safely.',
              path: 'Sidebar → Project Guide (#/guide) → Workflows 18 → Demo / Demo all workflows',
              outcome: 'Runs inside an isolated temporary IndexedDB (?workflowDemo=...) so your real test workspace stays untouched.'
            }
          ]
        }
      ]
    }
  ];

  // State
  const STORAGE_KEY = 'ams_visual_workflow_progress_v03';
  let progressSet = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) progressSet = new Set(saved);
  } catch (_) {}

  let state = {
    roleFilter: 'all',
    search: '',
    showBranches: true,
    expandAllDetails: false
  };

  // DOM refs
  const els = {
    roleFilterBar: document.getElementById('roleFilterBar'),
    sidebarNav: document.getElementById('sidebarNav'),
    trackPillsStrip: document.getElementById('trackPillsStrip'),
    workflowsContainer: document.getElementById('workflowsContainer'),
    searchInput: document.getElementById('searchInput'),
    toggleBranchesBtn: document.getElementById('toggleBranchesBtn'),
    toggleDetailsBtn: document.getElementById('toggleDetailsBtn'),
    progressText: document.getElementById('progressText'),
    progressBar: document.getElementById('progressBar'),
    resetProgressBtn: document.getElementById('resetProgressBtn'),
    openAccountsBtn: document.getElementById('openAccountsBtn'),
    closeAccountsBtn: document.getElementById('closeAccountsBtn'),
    accountsModal: document.getElementById('accountsModal'),
    accountsModalBody: document.getElementById('accountsModalBody'),
    printBtn: document.getElementById('printBtn')
  };

  const escapeHtml = (str) => String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...progressSet]));
    } catch (_) {}
    updateProgressUI();
  }

  function updateProgressUI() {
    const total = TRACKS.reduce((sum, t) => sum + t.steps.length, 0);
    const done = TRACKS.reduce((sum, t) => sum + t.steps.filter((s) => progressSet.has(s.id)).length, 0);
    els.progressText.textContent = `${done} / ${total}`;
    const pct = total ? Math.round((done / total) * 100) : 0;
    els.progressBar.style.width = `${pct}%`;
  }

  function matchesSearch(step, track) {
    if (!state.search.trim()) return true;
    const q = state.search.trim().toLowerCase();
    const hay = [
      track.title, track.summary, step.title, step.why, step.where, step.result,
      ROLES[step.role]?.label, ROLES[step.role]?.account,
      ...(step.actions || []),
      step.details?.fields, step.details?.auto, step.details?.guard,
      ...(step.branches || []).map((b) => `${b.title} ${b.trigger} ${b.path} ${b.outcome}`)
    ].filter(Boolean).join(' ').toLowerCase();
    return hay.includes(q);
  }

  function matchesRole(step) {
    if (state.roleFilter === 'all') return true;
    if (step.role === state.roleFilter) return true;
    return (step.branches || []).some((b) => b.role === state.roleFilter);
  }

  function renderRoleFilterBar() {
    const counts = {};
    TRACKS.forEach((t) => t.steps.forEach((s) => {
      counts[s.role] = (counts[s.role] || 0) + 1;
    }));

    const items = [
      { id: 'all', label: 'All Roles', count: TRACKS.reduce((s, t) => s + t.steps.length, 0) },
      ...Object.values(ROLES).filter((r) => counts[r.id]).map((r) => ({ id: r.id, label: r.short, count: counts[r.id], theme: r.theme }))
    ];

    els.roleFilterBar.innerHTML = items.map((item) => {
      const active = state.roleFilter === item.id;
      const base = active
        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100';
      return `
        <button type="button" data-role-filter="${item.id}"
          class="px-2.5 py-1 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${base}">
          <span>${escapeHtml(item.label)}</span>
          <span class="px-1.5 py-0.2 rounded-full text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}">${item.count}</span>
        </button>
      `;
    }).join('');
  }

  function renderSidebarAndStrip() {
    // Strip: first 6 core audit phases prominently, plus quick summary for secondary tracks
    const core = TRACKS.slice(0, 6);
    els.trackPillsStrip.innerHTML = core.map((t, idx) => {
      const doneCount = t.steps.filter((s) => progressSet.has(s.id)).length;
      return `
        <a href="#${t.id}" class="group rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-sky-50 hover:border-sky-300 p-3 transition flex flex-col justify-between">
          <div class="flex items-center justify-between gap-1">
            <span class="text-[11px] font-bold text-sky-700 uppercase tracking-wide">Step Group ${idx + 1}</span>
            <span class="text-[11px] font-semibold ${doneCount === t.steps.length ? 'text-emerald-700' : 'text-slate-400'}">${doneCount}/${t.steps.length}</span>
          </div>
          <div class="text-sm font-bold text-slate-900 group-hover:text-sky-900 mt-1">${escapeHtml(t.shortTitle)}</div>
        </a>
      `;
    }).join('');

    let lastGroup = '';
    els.sidebarNav.innerHTML = TRACKS.map((t) => {
      const groupHeading = t.group !== lastGroup
        ? `<div class="pt-3 pb-1 px-2 text-[10px] font-extrabold tracking-wider uppercase text-slate-400">${escapeHtml(t.group)}</div>`
        : '';
      lastGroup = t.group;
      const done = t.steps.filter((s) => progressSet.has(s.id)).length;
      const complete = done === t.steps.length;
      return `
        ${groupHeading}
        <a href="#${t.id}" class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950 transition">
          <span class="truncate">${escapeHtml(t.shortTitle)}</span>
          <span class="text-[11px] font-semibold px-1.5 py-0.5 rounded-md ${complete ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}">${done}/${t.steps.length}</span>
        </a>
      `;
    }).join('');
  }

  function renderBranches(branches) {
    if (!branches || !branches.length || !state.showBranches) return '';
    return `
      <div class="branch-rail space-y-2.5">
        ${branches.map((b) => {
          const meta = BRANCH_META[b.kind] || BRANCH_META.option;
          const r = ROLES[b.role] || ROLES.any;
          const jumpLink = b.jumpTo
            ? `<a href="#${b.jumpTo}" class="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 hover:underline ml-2">Jump to full phase →</a>`
            : '';
          return `
            <div class="branch-card rounded-xl p-3 text-xs shadow-2xs ${meta.cls}">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.chip}">${meta.badge}</span>
                  <span class="font-bold text-slate-900">${escapeHtml(b.title)}</span>
                </div>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/80 text-slate-700 border border-slate-200">${escapeHtml(r.short)}</span>
              </div>
              <p class="text-slate-600 mt-1">${escapeHtml(b.trigger)}${jumpLink}</p>
              <div class="mt-2 flex flex-col sm:flex-row sm:items-center gap-2 text-[11px]">
                <span class="inline-flex items-center px-2 py-1 rounded-md bg-white/90 border border-slate-200 font-semibold text-slate-800">
                  ${escapeHtml(b.path)}
                </span>
                <span class="text-slate-700">→ ${escapeHtml(b.outcome)}</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderWorkflows() {
    let anyVisible = false;

    const html = TRACKS.map((track) => {
      const visibleSteps = track.steps.filter((s) => matchesSearch(s, track));
      if (!visibleSteps.length) return '';
      anyVisible = true;

      const involvedRoles = [...new Set(track.steps.map((s) => s.role))];
      let prevRole = null;

      const stepsHtml = visibleSteps.map((step, i) => {
        const r = ROLES[step.role] || ROLES.any;
        const checked = progressSet.has(step.id);
        const roleMatch = matchesRole(step);
        const dimCls = state.roleFilter !== 'all' ? (roleMatch ? 'step-highlighted' : 'step-dimmed') : '';
        const showSwitch = i > 0 && prevRole && prevRole !== step.role;
        prevRole = step.role;

        const switchHtml = (showSwitch || step.handoffNote) ? `
          <div class="role-handoff">
            <div class="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs shadow-xs">
              <span class="font-bold text-amber-300">⇄ Role Switch</span>
              <span>Sign out → Sign in as <strong>${escapeHtml(r.label)}</strong></span>
              <button type="button" data-copy="${escapeHtml(r.account)}" class="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 font-mono text-[11px] cursor-pointer" title="Click to copy account">
                ${escapeHtml(r.account)}
              </button>
              ${step.handoffNote ? `<span class="text-slate-300 text-[11px] hidden sm:inline">· ${escapeHtml(step.handoffNote)}</span>` : ''}
            </div>
          </div>
        ` : '';

        const actionsHtml = (step.actions || []).map((act, idx) => `
          <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-medium shadow-2xs">
            <span class="text-sky-300 text-[10px] font-bold">${idx + 1}</span>
            <span>${escapeHtml(act)}</span>
          </span>
        `).join('<span class="text-slate-400 text-xs font-bold">→</span>');

        const detailsOpen = state.expandAllDetails;

        return `
          ${switchHtml}
          <article class="step-node ${r.theme} ${dimCls}" data-step-id="${step.id}">
            <div class="step-marker step-marker-themed">${i + 1}</div>
            <div class="bg-white rounded-2xl border border-slate-200 step-card-accent p-4 sm:p-5 shadow-xs transition">
              <!-- Top metadata row -->
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="px-2.5 py-0.5 rounded-full text-xs font-bold role-pill-themed">${escapeHtml(r.label)}</span>
                    <button type="button" data-copy="${escapeHtml(r.account)}" class="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-[11px] cursor-pointer" title="Copy demo email">
                      ${escapeHtml(r.account)}
                    </button>
                    <span class="text-[11px] font-mono text-slate-400">${step.id}</span>
                  </div>
                  <h4 class="text-base font-bold text-slate-900">${escapeHtml(step.title)}</h4>
                </div>

                <label class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${checked ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-600'} text-xs font-semibold cursor-pointer select-none no-print">
                  <input type="checkbox" class="accent-emerald-600 cursor-pointer" data-step-check="${step.id}" ${checked ? 'checked' : ''} />
                  <span>${checked ? 'Tested' : 'Mark Done'}</span>
                </label>
              </div>

              <!-- Why -->
              <p class="mt-2 text-xs sm:text-sm text-slate-600">
                <span class="font-bold text-slate-700">Why:</span> ${escapeHtml(step.why)}
              </p>

              <!-- Where & Action click-path -->
              <div class="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div class="flex flex-wrap items-center gap-1.5 text-xs">
                  <span class="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold text-[10px] uppercase tracking-wider">Where</span>
                  <span class="font-semibold text-slate-800">${escapeHtml(step.where)}</span>
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                  ${actionsHtml}
                </div>
              </div>

              <!-- Outcome + Toggle Extra Details -->
              <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div class="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium">
                  <span class="font-bold text-emerald-700">Result:</span>
                  <span>${escapeHtml(step.result)}</span>
                </div>

                ${step.details ? `
                  <button type="button" data-toggle-detail="${step.id}" class="text-xs font-semibold text-slate-500 hover:text-slate-900 px-2 py-1 rounded-lg hover:bg-slate-100 transition cursor-pointer no-print">
                    ${detailsOpen ? 'Hide details ▲' : 'Fields, rules & negative checks ▼'}
                  </button>
                ` : ''}
              </div>

              ${step.details ? `
                <div id="detail-${step.id}" class="collapse-panel mt-3 pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs" ${detailsOpen ? '' : 'hidden'}>
                  ${step.details.fields ? `
                    <div class="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                      <div class="font-bold text-slate-700 mb-0.5">Sample Inputs / Fields</div>
                      <div class="text-slate-600">${escapeHtml(step.details.fields)}</div>
                    </div>` : ''}
                  ${step.details.auto ? `
                    <div class="p-2.5 rounded-lg bg-sky-50/70 border border-sky-200">
                      <div class="font-bold text-sky-900 mb-0.5">What System Does Automatically</div>
                      <div class="text-sky-900/80">${escapeHtml(step.details.auto)}</div>
                    </div>` : ''}
                  ${step.details.guard ? `
                    <div class="p-2.5 rounded-lg bg-rose-50/70 border border-rose-200">
                      <div class="font-bold text-rose-900 mb-0.5">Guardrail / Negative Check</div>
                      <div class="text-rose-900/80">${escapeHtml(step.details.guard)}</div>
                    </div>` : ''}
                </div>
              ` : ''}

              ${renderBranches(step.branches)}
            </div>
          </article>
        `;
      }).join('');

      return `
        <section id="${track.id}" class="scroll-mt-32 space-y-4">
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div class="text-[11px] font-extrabold uppercase tracking-wider text-sky-700">${escapeHtml(track.group)}</div>
                <h3 class="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">${escapeHtml(track.title)}</h3>
                <p class="text-sm text-slate-600 mt-1">${escapeHtml(track.summary)}</p>
              </div>
              <div class="flex flex-wrap gap-1.5">
                ${involvedRoles.map((rid) => {
                  const ro = ROLES[rid];
                  return `<span class="${ro.theme} role-pill-themed px-2.5 py-0.5 rounded-full text-[11px] font-bold">${escapeHtml(ro.short)}</span>`;
                }).join('')}
              </div>
            </div>
            <div class="mt-3 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div class="text-slate-600"><strong class="text-slate-800">Why this phase matters:</strong> ${escapeHtml(track.whyPhase)}</div>
              <div class="text-emerald-800"><strong>Phase Exit State:</strong> ${escapeHtml(track.outcome)}</div>
            </div>
          </div>

          <div class="workflow-spine space-y-5">
            ${stepsHtml}
          </div>
        </section>
      `;
    }).join('');

    els.workflowsContainer.innerHTML = anyVisible
      ? html
      : `<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">No steps matched "${escapeHtml(state.search)}". Clear the search box to show all workflows.</div>`;
  }

  function renderAccountsModal() {
    els.accountsModalBody.innerHTML = DEMO_ACCOUNTS.map((grp) => `
      <div class="space-y-2">
        <div>
          <h4 class="text-sm font-bold text-slate-900">${escapeHtml(grp.group)}</h4>
          <p class="text-xs text-slate-500">${escapeHtml(grp.note)}</p>
        </div>
        <div class="overflow-x-auto border border-slate-200 rounded-xl">
          <table class="w-full text-left text-xs">
            <thead class="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th class="px-3 py-2 font-bold">Role</th>
                <th class="px-3 py-2 font-bold">Name</th>
                <th class="px-3 py-2 font-bold">Email (click to copy)</th>
                <th class="px-3 py-2 font-bold">Scope</th>
                <th class="px-3 py-2 font-bold">What they own</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${grp.rows.map((row) => {
                const r = ROLES[row.role] || ROLES.any;
                const emails = row.email.split(' / ').map((em) => `
                  <button type="button" data-copy="${escapeHtml(em)}" class="px-2 py-0.5 rounded bg-slate-100 hover:bg-sky-100 text-slate-800 font-mono text-[11px] cursor-pointer">${escapeHtml(em)}</button>
                `).join('');
                return `
                  <tr class="hover:bg-slate-50/80 align-top">
                    <td class="px-3 py-2.5 whitespace-nowrap"><span class="${r.theme} role-pill-themed px-2 py-0.5 rounded-full text-[11px] font-bold">${escapeHtml(r.short)}</span></td>
                    <td class="px-3 py-2.5 font-semibold text-slate-800">${escapeHtml(row.name)}</td>
                    <td class="px-3 py-2.5">
                      <div class="flex flex-wrap gap-1">${emails}</div>
                    </td>
                    <td class="px-3 py-2.5 text-slate-600">${escapeHtml(row.scope)}</td>
                    <td class="px-3 py-2.5 text-slate-600 leading-relaxed">${escapeHtml(row.owns)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `).join('');
  }

  function showToast(msg) {
    const el = document.createElement('div');
    el.className = 'fixed bottom-5 right-5 z-50 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-lg';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1800);
  }

  // Event wiring
  document.addEventListener('click', async (e) => {
    const roleBtn = e.target.closest('[data-role-filter]');
    if (roleBtn) {
      state.roleFilter = roleBtn.dataset.roleFilter;
      renderRoleFilterBar();
      renderWorkflows();
      return;
    }

    const detailBtn = e.target.closest('[data-toggle-detail]');
    if (detailBtn) {
      const id = detailBtn.dataset.toggleDetail;
      const panel = document.getElementById(`detail-${id}`);
      if (panel) {
        const isHidden = panel.hasAttribute('hidden');
        if (isHidden) {
          panel.removeAttribute('hidden');
          detailBtn.textContent = 'Hide details ▲';
        } else {
          panel.setAttribute('hidden', '');
          detailBtn.textContent = 'Fields, rules & negative checks ▼';
        }
      }
      return;
    }

    const copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) {
      const val = copyBtn.dataset.copy.split(' / ')[0].trim();
      try {
        await navigator.clipboard.writeText(val);
        showToast(`Copied: ${val}`);
      } catch (_) {
        showToast(`Email: ${val}`);
      }
      return;
    }
  });

  document.addEventListener('change', (e) => {
    const chk = e.target.closest('[data-step-check]');
    if (chk) {
      const id = chk.dataset.stepCheck;
      if (chk.checked) progressSet.add(id);
      else progressSet.delete(id);
      saveProgress();
      renderSidebarAndStrip();
      renderWorkflows();
    }
  });

  els.searchInput.addEventListener('input', (e) => {
    state.search = e.target.value;
    renderWorkflows();
  });

  els.toggleBranchesBtn.addEventListener('click', () => {
    state.showBranches = !state.showBranches;
    els.toggleBranchesBtn.textContent = state.showBranches ? 'Hide Branches' : 'Show Branches';
    els.toggleBranchesBtn.className = state.showBranches
      ? 'px-3 py-1.5 text-xs font-semibold rounded-lg border border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 transition cursor-pointer'
      : 'px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition cursor-pointer';
    renderWorkflows();
  });

  els.toggleDetailsBtn.addEventListener('click', () => {
    state.expandAllDetails = !state.expandAllDetails;
    els.toggleDetailsBtn.textContent = state.expandAllDetails ? 'Compact View' : 'Expand Details';
    renderWorkflows();
  });

  els.resetProgressBtn.addEventListener('click', () => {
    progressSet.clear();
    saveProgress();
    renderSidebarAndStrip();
    renderWorkflows();
    showToast('Progress cleared');
  });

  els.openAccountsBtn.addEventListener('click', () => {
    els.accountsModal.classList.remove('hidden');
    els.accountsModal.classList.add('flex');
  });

  const closeModal = () => {
    els.accountsModal.classList.add('hidden');
    els.accountsModal.classList.remove('flex');
  };
  els.closeAccountsBtn.addEventListener('click', closeModal);
  els.accountsModal.addEventListener('click', (e) => {
    if (e.target === els.accountsModal) closeModal();
  });

  els.printBtn.addEventListener('click', () => window.print());

  // Initial render
  renderAccountsModal();
  renderRoleFilterBar();
  renderSidebarAndStrip();
  updateProgressUI();
  renderWorkflows();
})();

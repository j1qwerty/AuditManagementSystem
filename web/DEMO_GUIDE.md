# 10-Minute Demo Script — UP Audit Management System

Run `npm install && npm run dev`, open the app, and follow this script. Every step lists what to click and what to say.

---

## 0. Setup (before the audience arrives)
- Open http://localhost:5193 (or `npm run preview` after a build).
- You land on the login page. Leave it there — the six demo accounts are visible, which is your first talking point: **six roles, one platform, role-based access**.

## 1. Sign in — Audit Director (1 min)
- Click the **Audit Director** card (Dr. Meena Sharma), or use **Continue with UP Parichay SSO (SSO)** to show the simulated government single sign-on.
- Say: "One click per role — let's start with strategic oversight."
- **Dashboard**: point at the KPI row (active audits, open findings, financial exposure ₹18.79 Cr, compliance rate), then the donut charts (audit mix, findings by severity) and the **highest-risk departments** ranking from the AI risk model.

## 2. Planning (1.5 min)
- Sidebar → **Audit Planning**.
- **Audit Universe & Templates**: simplified auditees and reusable audit templates (all details except dates and budget) with one-click **Plan Audit**.
- **Plan New Audit**: choose a template or start fresh, pick audit frequency (**One-time**, **Monthly**, **Quarterly**, **Yearly**, or **Custom** every N months/years), optionally enable **Periodic Return**, and save — an **Audit Intimation Notice** is sent automatically to the concerned department.
- **Annual Calendar**, **Risk Assessment**, and **Resource Allocation**: view scheduled audits, explainable risk breakdowns, and team utilisation.

## 3. Audit execution — the core workflow (2.5 min)
- Sidebar → **Audits** → open **FA-2026-001** (Health & Family Welfare, In Progress).
- **Audit Intimation Notice Banner** (top of Overview): shows initial notice, 4 automated reminder milestones (+1 day after creation, 1 week before start, 1 day before start, day of audit), **Resend Notice**, **Send Reminder**, Notice History, and Department Read Receipts (**Mark Notice as Read** for department users).
- Walk the tabs left to right:
  - **Checklist** — digital checklist grouped by category; progress recalculates automatically.
  - **Evidence** — files stored as blobs in the browser's IndexedDB; click download or inline preview.
  - **Findings** — severity badges, amounts involved, due dates; open one to show the response thread.
  - **Corrective Actions** — compliance items with due dates, reminders, escalation and resolution.
  - **Work Papers** — Draft → Submitted → Reviewed → Approved states.
  - **Review** — the workflow stepper and CAO decision panel.
  - **Reports** — full inline report workbench with expanded & full-screen preview, review/approval, signing and exports (identical to the Audit Reports page).
  - **Discussion** — team chat; keep this tab open for step 4.

## 4. Real-time collaboration — the wow moment (1 min)
- Open a **second browser tab**, sign in as **Junior Audit Officer (Amit Kumar)**, open the same audit → Discussion.
- Post a comment in one tab — it appears **instantly** in the other. Say: "BroadcastChannel sync — field team and reviewer are on the same page live."

## 5. Department coordinator — the other side of the table (1 min)
- Sign in as **Department Coordinator (Sunita Devi)**.
- Point out the different sidebar (no planning, no analytics — RBAC).
- **Findings** → open the unspent-balance finding → type a short response → **Send response**. The finding moves to *Under Review*.
- **Compliance Tracking** → show the ageing column and overdue items.

## 6. Compliance tracking, reminders & escalation (1.5 min)
- Sign in as **Chief Audit Officer**.
- **Compliance Tracking** → stat cards (total / open / overdue / escalated / compliance rate) → open an overdue observation with the 👁 icon.
- Click **🔔 Send Reminder**: pick recipients (department coordinator, audit team, or roles above / same level / below your level), type the **mandatory remark**, send. Say: "every reminder is logged with who sent it, to whom, and why."
- Open the **bell**: the notification is colour-coded, quotes the remark, and links to the audit workspace.
- Switch to the **Communication Log** tab — the reminder is there with sender, recipients, remark and time. Filter by Reminder / Escalation and Manual / Automatic (the system also sends automatic reminders for overdue observations and auto-escalates 14+ day overdues).
- Back on the observation, click **↑ Escalate**: choose Level 1–4 (Department Director → Head of Department → Audit Director → Executive Board), optionally add a parallel notice to another department, add the remark, confirm. The observation moves to Escalated and the entry lands in the log and the Activity Log → **Reminders & Escalations** tab.
- Tip: the audit workspace **Review** tab and the **Findings Registry** have the same 🔔 reminder with remark + recipients.

## 7. Analytics & AI with governance (1 min)
- **Analytics & Risk** → **Trends & Prediction**: the dashed line is the 3-month compliance projection.
- **Fraud & Anomaly Screening**: the PFMS-screened transaction queue. Show the signal chips (duplicate payment, split purchase, vendor concentration, round-figure, weekend high-value).
- Click **Accept** on one flag and **Reject** on another. Say: "every AI flag needs a human decision, and the decision is logged — that's AI governance."

## 8. Reports (1 min)
- **Reports** → **+ Generate report** → template *Detailed Audit Report* → audit FA-2026-001 → **Generate draft report**.
- The content is auto-filled from live audit data. Show the export buttons: **PDF** (print dialog), **Word**, **Excel**.
- Submit for review → approve as CAO/Director → **Mark final & issue** (the department coordinator gets notified).

## 9. Administration wrap-up (0.5 min)
- Sign in as **System Administrator**:
  - **Users & Roles** → the module × role permission matrix.
  - **Integrations** → PFMS card → **⟳ Sync now** (simulated feed).
  - **Activity Log** — every action from this demo is already there.
  - **Settings** → Data & Storage: export full backup JSON, import, reset demo data.

## 10. Close
- **Project Guide** page (sidebar, Help group) — every page, section and tab explained, plus **Workflows**: ready-to-use workflow documents (short intro, roles, duration, typed steps with tips) that can be printed as PDF handouts.
- Say: "Everything you saw ran in the browser — IndexedDB for data and files, localStorage for session, zero servers. For production we'd put an auth provider, a database and the real PFMS/e-Office interfaces behind the same UI."

---

### Also worth showing
- **App-wide back button** — the ← arrow at the left of the topbar retraces the real visit order across pages (not just within one feature). Jump dashboard → audits → an audit → compliance, then click back three times.
- **Communication log visibility** — sign in as a junior team member: they see only the reminders/escalations on their audits and those addressed to them; the CAO/Director/Admin see everything.

---

### Quick answers for likely questions
- **"Is the data real?"** — It's realistic seeded demo data with dates relative to today, so it always looks live. Reset any time from Settings.
- **"Where are files stored?"** — As Blobs in IndexedDB, downloadable locally.
- **"What about the mobile app?"** — The requirement's mobile-specific features (FR-090…095) are out of scope for this demo by design; the web app itself is responsive.
- **"Is the AI real?"** — It's a transparent rule-based model (see the factor breakdown on every risk score). The integration point for a real model is isolated in `src/lib/ai.js`.
- **"How do I configure it?"** — Everything is in the `.env` file — app name, FY, seeding, AI toggle, endpoints, limits. Restart the dev server after editing.

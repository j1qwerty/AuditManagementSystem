# Audit Management System — Simplification & Feature Plan

This document tracks the architecture decisions, UX simplifications, new capabilities, and implementation checklist for streamlining the Audit Management System (AMS).

---

## 1. Key Product Decisions

| Area | Decision | Rationale |
|---|---|---|
| **Meetings (Whole App & Docs)** | **Remove completely** | Meetings add unnecessary clutter across Audit Committees, Audit Detail, Planning Calendar, Periodic Returns, Return Consolidation, and documentation. Removing them keeps focus on statutory audit execution, observations, reports, and returns. |
| **Audit Committees** | **Keep (simplified, no meetings) + icon-only Edit & Delete** | Departmental Part II(A) / Part II(B) committees and the State Oversight Committee represent real statutory governance bodies, seat compositions, and government order references. Keeping a clean registry without meetings preserves governance traceability. **Edit** (`Edit3`) and **Delete** (`Trash2`) icon-only actions are enabled for **Admin, Director, and CAO** (`committee.constitute`); all other roles have read-only visibility. |
| **Audit Reports Preview & Parity** | **Taller preview + Full-screen mode + Unified workbench in both places** | Report previews now expand to generous viewport height (`76vh`, `min-height: 680px`) with a full-screen preview toggle. A shared `ReportWorkbench` powers both the **Audit Reports** page and **Audit Detail → Reports** tab so users can generate, preview, edit, sign, download, advance stages, and view history inline without being redirected away. |
| **Audit Planning Tabs** | **Remove `Programme approval` and `Risk & manuals`** | Keeps Audit Planning focused on 5 intuitive tabs: **Annual Plan**, **Audit Universe & Templates**, **Calendar**, **Risk Assessment**, and **Resources**. Removes the `appointmentMode === 'Reviewed'` block on direct audit planning. |
| **Audit Universe + Audit Templates** | **Simplify Auditees & pair directly with reusable Audit Templates** | Auditees capture only essential fields (Name, Department, optional Office/Unit, Category, District, Risk Level, Contact Person, Default Frequency). **Audit Templates** select an Auditee to auto-fill details and pre-configure everything (type, method, priority, team, frequency, periodic return requirement, objectives, scope) **except Dates and Budget**. Clicking **Plan Audit** on a template opens Plan New Audit pre-filled so the planner only adds Start Date, Duration, and Budget (with every field still editable). |
| **Plan New Audit Modal** | **Remove `Approved system study (optional)` & `Registered auditee (optional)` + Add Recurrence & Periodic Returns** | Replaces cluttered optional dropdowns with a clean optional Template/Auditee selector, **Audit Frequency** (`One-time`, `Monthly`, `Quarterly`, `Yearly`, or `Custom` every *N* months/years), and an inline **Periodic Return** toggle so returns are configured and registered right when planning an audit. |
| **Periodic Returns** | **Configurable from Plan New Audit + Direct Assign button on Periodic Returns page** | Configuring a periodic return inside Plan New Audit automatically registers it in **Periodic Returns** linked to that audit and department. Users can also assign returns directly from the Periodic Returns page (`+ Assign Return`), and each card links directly back to its audit. |
| **Audit Intimation Notices & Reminders** | **Automatic dispatch on audit creation + 4 auto-reminders + Manual Resend/Remind + History + Dept Read Receipts** | Creating an audit automatically dispatches an **Audit Intimation Notice** to concerned department users and displays an **Audit Notice Banner** at the top of **Audit Detail → Overview**. Automated reminders fire idempotently at: **(1) +1 day after creation**, **(2) 1 week before start**, **(3) 1 day before start**, and **(4) Day of audit**. Auditors can manually **Resend Notice** or **Send Reminder** with a custom note, view full chronological **Notice History**, and see per-user **Department Read Receipts**. Concerned department users can click **Mark Notice as Read**, immediately updating status for auditors. |

---

## 2. File-by-File Implementation Plan

### A. Domain Rules & Storage (`src/lib/`, `src/context/`)
- [x] Create `src/lib/auditNoticeRules.js` — intimation notice creation, 4 automatic reminder milestones (`+1d`, `-7d`, `-1d`, `0d`), due-reminder evaluation, manual resend/reminder history logging, department recipient resolution, and read-receipt recording.
- [x] Create `src/lib/auditTemplateRules.js` — simplified auditee defaults, audit frequency definitions (`One-time`, `Monthly`, `Quarterly`, `Yearly`, `Custom` every N months/years), frequency label formatter, next cycle date computation, and template validation.
- [x] Update `src/lib/db.js`, `src/lib/backup.js`, `src/lib/seed.js`, `src/lib/permissions.js` — add `auditTemplates` store + starter templates, seed `intimationNotice` on starter audits, grant `committee.constitute` default to `['admin', 'director', 'cao']`.
- [x] Update `src/lib/planningRules.js` — support `frequency`, `customInterval`, `templateId`, `periodicReturn`, and simplified auditees.
- [x] Update `src/lib/committeeRules.js` — allow Admin, Director, and CAO to create/edit/delete committees; add `updateCommittee` and `deleteCommittee`; remove meeting-specific flows from UI usage.
- [x] Update `src/context/DataContext.jsx` — register `auditTemplates` in `DATA_STORES`, add automatic audit notice reminder scheduler loop (boot + focus + 60s), expose `dispatchAuditNotice` / `markAuditNoticeRead` actions so both auditors and department coordinators can act cleanly.

### B. Remove Meetings & Upgrade Audit Committees
- [x] Delete `src/components/AuditMeetingNotes.jsx` and `src/components/CommitteeProceedings.jsx`.
- [x] Update `src/pages/Committees.jsx` — remove all meeting counts, meeting scheduling/details, phase filters, and calendar views; add icon-only `Edit3` and `Trash2` actions (with `ConfirmDialog`) on Compact Card, Wide Card, and Table views for Admin, Director, and CAO.
- [x] Clean meeting references from `src/pages/AuditDetail.jsx`, `src/pages/Planning.jsx`, `src/pages/Returns.jsx`, `src/components/ReturnConsolidation.jsx`, `src/components/ParaDisposition.jsx`, and `src/components/RetentionRegister.jsx`.

### C. Audit Reports Preview Height & Full Feature Parity
- [x] Update `src/index.css` — increase `.report-preview-frame` height (`76vh; min-height: 680px; max-height: 1100px`) and add full-screen preview overlay styles.
- [x] Create `src/components/ReportWorkbench.jsx` — shared report generation modal, full detail panel (stage stepper, workflow buttons, edit draft, delete draft, official inspection panel, digital signature, tall preview + full-screen toggle, PDF/Word/Excel downloads, workflow history).
- [x] Update `src/pages/Reports.jsx` and `src/components/AuditPaperwork.jsx` — both pages embed `ReportWorkbench` so `Audit Detail → Reports` has 100% feature parity inline without redirecting away.

### D. Simplified Audit Planning, Audit Universe & Templates, Frequencies & Periodic Returns
- [x] Delete unused `src/components/AnnualProgramme.jsx` and `src/components/RiskManualLibrary.jsx`.
- [x] Rewrite `src/components/AuditUniverse.jsx` — unified **Audit Universe & Templates** workspace with simplified Auditees table/form and Audit Templates table/form (selecting Auditee auto-fills details; excludes Dates & Budget; includes Frequency & Periodic Return config; **Plan Audit** button launches Plan New Audit pre-filled).
- [x] Update `src/pages/Planning.jsx` — remove `Programme approval` and `Risk & manuals` tabs, remove `Reviewed` appointment blocker, clean up `AuditFormModal` (remove `Approved system study (optional)` and `Registered auditee (optional)`), add Frequency (`One-time`/`Monthly`/`Quarterly`/`Yearly`/`Custom`), add Periodic Return configuration (auto-registers return on save), auto-dispatch Audit Intimation Notice on save.
- [x] Update `src/pages/Returns.jsx` — remove meeting-review actions, add `+ Assign Return` modal for direct registration, display linked audit code/title + frequency + due date on return cards, support submitting/accepting plan-configured returns seamlessly.

### E. Audit Intimation Notices, Auto/Manual Reminders & Read Receipts
- [x] Create `src/components/AuditNoticeBanner.jsx` — placed at the top of `Audit Detail → Overview`; shows notice summary, 4 automated reminder milestones, manual **Resend Notice** / **Send Reminder**, expandable **History & Read Receipts** drawer/panel, and **Mark Notice as Read** button for concerned department users.
- [x] Mount `AuditNoticeBanner` at the top of `src/pages/AuditDetail.jsx` Overview tab and surface audit notice alerts in `src/pages/Notices.jsx`.

### F. Documentation, Tests & Verification
- [x] Update `src/lib/guideContent.js`, `DEMO_GUIDE.md`, and `README.md` to remove all meeting references and document the new features; regenerate `GUIDE.md` and `Guide.docx`.
- [x] Update existing tests (`tests/committees-returns-comms.test.js`, `tests/planning-directory.test.js`, `tests/storage-backup-integrations.test.js`) and add comprehensive unit tests for `auditNoticeRules.js` and `auditTemplateRules.js`.
- [x] Run `npm test`, `compile_applet`, `lint_applet`, and dev server verification (`curl` HTTP 200 checks).
- [x] Mark all items `[x]` in `/SIMPLIFICATION_PLAN.md`.

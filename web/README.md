# Audit Management System (AMS)

A centralized, web-based **audit management platform** covering the complete audit lifecycle — planning, execution, evidence, findings, compliance tracking, reporting and analytics.

Fully client-side: all data lives in the browser (**IndexedDB + localStorage**). No backend, no server, no API keys.

Built with **React + Vite**. Clean, minimal pastel UI. No chart libraries, no UI frameworks — only React as a runtime dependency.

---

## Version and branch status

| Branch / version | Status |
| --- | --- |
| [`gap`](https://github.com/j1qwerty/AuditManagementSystem/tree/gap) | Previous application branch; release baseline for `V-0.2.1`. |
| `V-0.2.1` | Release snapshot of the previous `gap` branch, including the research report (planning only). |
| `V-0.3` | Current implementation branch and [release](https://github.com/j1qwerty/AuditManagementSystem/releases/tag/V-0.3). Core frontend research backlog implemented; see [verification checklist](../V0.3_VERIFICATION_CHECKLIST.md) for remaining acceptance and production boundaries. |

The `V-0.3` backlog is not implemented in `V-0.2.1`. This is a frontend-only, browser-local prototype, not a production-certified government system.

## Quick start

```bash
# 1. install dependencies
npm ci

# 2. start the dev server
npm run dev
# → open http://localhost:5193

# production build (optional)
npm run build
npm run preview
```

On first launch the app seeds the original workspace, UP reference directory, named reviewed accounts, workflow records, notices and supporting files automatically. Settings > Developer > Reseed data restores the complete starter dataset after confirmation. Existing recognized starter workspaces receive a one-time additive update; custom records and existing permissions are retained. See [UP source and coverage notes](../UP_WORKSPACE_DATA.md).

> Requirements: Node.js 18+ and a modern browser with IndexedDB enabled.

---

## Accounts

Password for every account: **demo123** (configurable, see `.env`). The sign-in page also offers one-click access per role and an SSO button.

| Role | Name | Email | What to show with it |
| --- | --- | --- | --- |
| System Administrator | Arjun Verma | arjun.verma@auditms.in | Users & roles, permission matrix, activity log + login history, settings, project guide |
| Audit Director | Dr. Meena Sharma | meena.sharma@auditms.in | Executive dashboard, analytics, final report approval, escalations |
| Chief Audit Officer | Rajesh Kumar Singh | rajesh.singh@auditms.in | Planning, team assignment, audit review/approval, escalations |
| Senior Audit Officer | Priya Yadav | priya.yadav@auditms.in | Audit execution, findings, work papers, team coordination |
| Junior Audit Officer | Amit Kumar | amit.kumar@auditms.in | Field checklists, evidence upload, work paper preparation |
| Department Coordinator | Sunita Devi | sunita.devi@auditms.in | Department responses to findings, compliance follow-up |

## What's inside

| Module | Highlights |
| --- | --- |
| **Dashboard** | Role-aware KPIs, clickable charts and tables, deadlines, pending approvals |
| **Audit Planning** | Annual plan with CRUD, simplified Audit Universe & reusable Audit Templates (1-click Plan Audit), recurrence frequencies (One-time/Monthly/Quarterly/Yearly/Custom), Periodic Return auto-configuration, calendar, department risk scoring, and resource workload |
| **Audit Workspace** | Overview with Audit Intimation Notice banner (auto reminders at +1d/-7d/-1d/day-of-audit, manual resend/remind, history, and department Mark as Read receipts), Checklist, Evidence, Findings, Corrective Actions, Work Papers, Review, full inline Reports workbench, and Discussion |
| **Compliance Tracking** | Reminders & level 1–4 escalations — mandatory remarks, role-based recipient selection, automatic system reminders & auto-escalation for overdue items, full communication log with role/team-based visibility |
| **Analytics & Risk** | Trends & projection, risk heatmap, department benchmarking, flagged payment review |
| **Reports** | Template designer, tall & full-screen preview, draft → review → approve → final workflow, DSC signing, PDF/Word/Excel export — available both on Audit Reports and inline inside Audit Detail → Reports |
| **Audit Committees** | Simplified statutory committee registry (Part II(A), Part II(B), State Oversight) with icon-only Edit & Delete for Admin, Director, and CAO |
| **Periodic Returns** | Direct `+ Assign Return` and Plan New Audit auto-registration, submission, Director review, and consolidation |
| **Teams** | Reusable teams with lead + members, active/inactive, loadable into planning and audit templates |
| **Documents** | Version control, inline preview (PDF/image/text/CSV/Word), sharing with notifications |
| **Messages** | Direct + group conversations with search and role/department filters |
| **Notices** | Official broadcasts, immediate or scheduled local delivery, role/department/district/designation/office filters and read tracking |
| **Users & Roles** | User CRUD, editable permission matrix, 75-district directory, manual district entry and additive statewide demo data |
| **Activity Log** | Every tracked action, reminders & escalations communication log, login history with IP, browser and device |
| **Project Guide** | Per-page/section/tab reference + workflow documents (short intro, roles, duration, typed steps with tips, printable) |

**Everywhere:** app-wide back button in the topbar (retraces your real visit order across pages), colour-coded notifications with remarks that deep-link to their source, sort/search/filter on every table, hover states on every clickable element.

Every action across the app is recorded in the activity trail and audit timelines; notifications are colour-coded and carry the remarks of the action that triggered them.

## Configuration

All runtime configuration lives in **`.env`** (see `.env.example` for the full list): branding, fiscal year, SSO, seeding, storage, page size, uploads, email gateway and more. Adjust the file and restart the dev server.

## Data & privacy

- Everything is stored locally in the browser (IndexedDB for entities and file blobs, localStorage for the session and small settings).
- **Settings → Data** offers backup (JSON), restore, reset and clear.
- Multiple tabs stay in sync automatically (open two tabs as two users to see live updates).
- Nothing ever leaves the machine.

## Project structure

```
src/
  components/   ui.jsx (DataTable, UserPicker, FilePreview…), charts.jsx, layout.jsx
  context/      AuthContext (sessions, login events), DataContext (CRUD, activity, notify)
  lib/          config (.env), db (IndexedDB), seed, permissions (RBAC), ai (risk/anomalies), exporters
  pages/        one file per module + admin/ (Users, ActivityLog, Settings)
```

## Local offline and tender extensions

The production build includes a service worker that caches only the built static application shell. After the first successful HTTPS (or localhost) load, the same browser can reopen the app offline and work with its IndexedDB records. No personal or audit data is added to Cache Storage. Clearing site data or browser eviction can remove local content, so use complete backups. There is no cross-device synchronization or native mobile application. Development mode is not cached. See [tender traceability](../TENDER_REQUIREMENTS.md).

Settings → Developer includes local JSON transaction exchange. It validates the whole batch before committing, and does not contact government APIs. The demo's SSO and notification gateways are not production integrations.

## V-0.3 reviewed accounts and workflow records

The directory and reviewed workflow records are available automatically, without a Users & Roles setup action. The Developer reseed is destructive and signs out all tabs; download a backup first. Named fictional accounts use `v03-lead@demo.invalid`, `v03-junior@demo.invalid`, `v03-cao@demo.invalid`, `v03-director@demo.invalid`, `v03-state-forwarder@demo.invalid`, `v03-chair@demo.invalid`, `v03-secretary@demo.invalid`, `v03-ddo@demo.invalid`, `v03-accounts@demo.invalid`, `v03-other-office@demo.invalid` and `v03-other-dept@demo.invalid` with the configured demo password. In the normal workspace, grant new actions both to the role template and named reviewed appointment; the isolated workflow demo preconfigures fictional grants only within its private workspace. See [verification checklist](../V0.3_VERIFICATION_CHECKLIST.md) and [guide](GUIDE.md).

New pages: Committees, Returns, Work inbox, Rule references. Settings > Data includes a retention/archival designation register; no automatic destruction. Official follow-up and disposal are in Finding Details. All behavior remains local to the browser. No legal approval, remote delivery or production signature is implied.

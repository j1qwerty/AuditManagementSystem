# Audit Management System (AMS)

A centralized, web-based **audit management platform** covering the complete audit lifecycle — planning, execution, evidence, findings, compliance tracking, reporting and analytics.

Fully client-side: all data lives in the browser (**IndexedDB + localStorage**). No backend, no server, no API keys.

Built with **React + Vite**. Clean, minimal pastel UI. No chart libraries, no UI frameworks — only React as a runtime dependency.

---

## Quick start

```bash
# 1. install dependencies
npm install

# 2. start the dev server
npm run dev
# → open http://localhost:5193

# production build (optional)
npm run build
npm run preview
```

On first launch the app seeds a realistic workspace (departments, audits, findings, teams, documents, messages, activity history). No configuration needed.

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
| **Audit Planning** | Annual plan with full CRUD, quarterly calendar, department risk scoring, resource workload |
| **Audit Workspace** | 8 tabs — Overview, Checklist (template library + custom), Evidence (upload/preview/versions), Findings, Observations, Work Papers, Review (with remarks), Discussion |
| **Compliance Tracking** | Reminders & level 1–4 escalations — mandatory remarks, role-based recipient selection (audit team, coordinator, roles above/same/below), automatic system reminders & auto-escalation for overdue items, full communication log with role/team-based visibility |
| **Analytics & Risk** | Trends & projection, risk heatmap, department benchmarking, flagged payment review |
| **Reports** | Template designer (sections, colours, cover/TOC), draft → review → approve → final workflow, PDF/Word/CSV export |
| **Teams** | Reusable teams with lead + members, active/inactive, loadable into planning |
| **Documents** | Version control, inline preview (PDF/image/text/CSV/Word), sharing with notifications |
| **Messages** | Direct + group conversations with search and role/department filters |
| **Users & Roles** | User CRUD + an **editable permission matrix** per role |
| **Activity Log** | Every tracked action, reminders & escalations communication log, login history with IP, browser and device |
| **Project Guide** | Per-page/section/tab reference + 13 workflow documents (short intro, roles, duration, typed steps with tips, printable) |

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

## Audit Management System V-0.3

Release snapshot of the V-0.3 branch, following V-0.2.1. Includes the core frontend implementation of the Uttar Pradesh internal audit research backlog (35 of 35 in-scope tickets), expanded reference data and the latest UI improvements.

### Authorization, directory and planning
- Reviewed appointments, dated scope and transfer controls; department, district and office jurisdiction; scoped record, file and export access.
- Uttar Pradesh district and office directory, audit universe and frozen coverage, risk assessments, reviewed manuals, annual programme approval, amendments, assignment orders and record requisitions.
- Automatic starter workspace initialization with 47 department records, 289 reference-directory accounts, 11 reviewed workflow accounts, 75 districts and 18 divisions. Original data retained; additive upgrade for recognized older starter workspaces. Developer reseed and backup controls.

### Audit execution, reports and follow-up
- Assigned fieldwork, independent quality review, evidence versions and scoped sharing, official inspection report issue, corrigenda, report exports and audit closure against issued reports.
- Official para classification, office reply versions, extension and verification, recovery assessment and receipt ledger, committee constitution and proceedings, authorized disposal and reopening, objection register and scoped follow-up.
- Monthly and quarterly returns, directorate consolidation, state forwarding, governed metrics, scoped notices and acknowledgment, work inbox, correspondence and reviewed rule references.
- Versioned backups, retention metadata, accessibility improvements and synchronized application guides and workflow demonstrations.

### Latest UI improvements
- Notices opens on All notices, newest first. Directory and scenario setup buttons removed from Users & Roles.
- Original five dashboard KPI cards and charts restored to the top. Themed pending-work summary and actionable task preview; grouped official metrics, progress bars, financial recovery summary and expandable filtered drilldown.
- Wider finding-details modal with consistent pastel panels, recovery totals, receipt and reply history cards, themed attachment and action buttons, responsive forms and current-record refresh.

### Verification
Application revision `d2096376c2c92c4c7cf709f5588581c9eb20800f` passed 137/137 unit tests, production build, synchronized guides, full frontend browser regression (including dashboard and finding detail), and the workflow demo suite. This release adds only documentation and a branch-specific publication workflow to that verified application revision.

- [Frontend verification](https://github.com/j1qwerty/AuditManagementSystem/actions/runs/47781696613)
- [Workflow demo browser test](https://github.com/j1qwerty/AuditManagementSystem/actions/runs/47781696598)
- [Verification checklist](https://github.com/j1qwerty/AuditManagementSystem/blob/V-0.3/V0.3_VERIFICATION_CHECKLIST.md)
- [UP reference data sources and limitations](https://github.com/j1qwerty/AuditManagementSystem/blob/V-0.3/UP_WORKSPACE_DATA.md)

### Installation and limitations
Download the source archive or check out tag V-0.3. In the client directory run `npm ci` and `npm run dev`. For existing local workspaces, back up data before reseeding; a reset is not needed for the UI changes.

Browser-local React/Vite prototype using IndexedDB and localStorage. Institution and designation terminology is based on public sources; personnel, appointments, financial and audit records remain illustrative. Manual departmental acceptance, remaining cross-cutting subrequirements, statutory authority confirmation and production work G01–G03 remain outstanding. No production certification, government identity or multi-device integration, or legally trusted DSC is claimed.

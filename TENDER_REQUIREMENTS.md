# Tender requirements traceability and implementation notes

Base: PR #2 (`gap-implementation`). This follow-up is a frontend-only prototype, not certification of tender compliance. It uses the provided Hindi tender and supplementary audit workflow, record room, collaboration, pre/post-audit and common objection notes. No official rules, thresholds, retention periods, committee composition, or complete department master were supplied. Existing data and roles are retained.

| Requirement | Existing or added frontend coverage | Production boundary / acceptance |
|---|---|---|
| Six roles and hierarchy | Existing roles, editable action permissions, role dashboards. Study and follow-up mutations reuse those permissions. | Central authentication, authoritative authorization and approved role/scope matrix required. |
| State/district departments and units | Department registry and editable organizational units; district, type, head, staff, active/inactive; planning can target a unit. | Obtain verified state department/office master; no invented 84+ official entries. |
| System study report | Dedicated department study screen: process mapping, current/target, gap, control assessment, risk, recommendation, integration needs, reference; draft, correction, review and approval; PDF/Word export and linkage to planning. | Department must confirm required report format, fields, reviewer and sign-off authority. |
| Annual plan, scheduling, resource allocation | Existing calendar, teams and risk planning; pre/post audit method independent of financial/performance/compliance/IT/forensic types; optional approved study. | No payment authorization or binding pre-audit certification. |
| Field execution | Existing checklist, evidence, work papers, discussion and audit review; suggested pre/post checks, individual assignment, optional device location on evidence. | GPS is voluntary browser location, not verified proof. Native Android/iOS apps, signed location and offline cross-device sync deferred. |
| Audit objections (paras) | Common categories and examples, references, rule/evidence and corrective recommendation; recorded recovery receipts without automatic closure. | Finance authorities must confirm financial powers, procurement thresholds and recovery procedures. |
| Compliance and follow-up | Existing observations, reminders, escalations; department responses and references, independent assessment, committee decision reference, external CAG/AG para references, verified vs closed metrics. | Committee membership, quorum, escalation rules and formal response format need confirmation; no claim of external CAG integration. |
| Reporting | Existing draft/review/approval/issue lifecycle, actual draft edit/version increment, PDF/Word/Excel exports, recovery and compliance data. | Official formats and digital signatures require approved specifications and services. Excel is a readable table rendition, not a pixel-perfect PDF duplicate. |
| Document storage | Existing local version history, access grants, preview, download and backup; file index, physical location, retention date/permanent designation, archive/restore. | Physical racks, scanning hardware, fire protection, official retention schedule and secure server storage remain external; no automatic destruction. |
| Collaboration | Existing participant messages, notifications, discussion, BroadcastChannel same-origin/tab updates, version history, task assignment and attributable activity. | No remote multi-device collaboration, live co-authoring, video calling, secure central sharing or background notification guarantees. |
| Analytics | Existing deterministic risk scores, anomaly review and benchmark charts; corrected verified-compliance cohort metric and clearly illustrative projection. | No trained AI model, regulatory certification or claim of fraud. Policy thresholds and model validation required. |
| Government integration | Existing simulated SSO/settings and example payment data; explicit connector readiness, validated atomic local JSON feed import, anomaly review, and integration requirements recorded in system studies. | Actual PFMS, e-Office, Kosh, DDO, identity provider, API gateway, external email/push, legacy migration and security require approved endpoints/contracts and backend. |
| Browser-local/offline | IndexedDB persistence, local data and backups; production static shell cache after first successful secure load; offline status and same-browser edits. | Cross-device sync/conflict resolution, native mobile packaging, security and disaster recovery are separate acceptance tasks. |
| Efficiency claims | Not measured; no 75% reduction or cost saving asserted. | Conduct pilot and measure baseline vs actual. |

## Verification

- Node tests: `client/test/tenderRules.test.js`, `studyRules.test.js`, `paraRules.test.js`, `tenderIntegration.test.js`, `fieldTender.test.js`, `transactionFeed.test.js`.
- Browser: `client/browser-tests/tender-check.mjs` runs real UI against Vite, checks persistence in IndexedDB and multi-officer review using separate browser tabs.
- `client/browser-tests/offline-check.mjs` checks a built application over localhost with the network disconnected; verifies only static assets are cached.
- The workflow is triggered on PRs targeting `main` or `gap-implementation`.
- Existing gap report remains unchanged; incomplete items in PR #2 are not silently treated as resolved.

## Decisions to confirm during requirement gathering

Study approval authority; district/office master; applicable pre/post-audit scope; objection numbering and closure criteria; retention periods; recovery accounting and committee decisions; official report formats; central identity, audit logs and data classification; external interface schemas; offline and mobile delivery.

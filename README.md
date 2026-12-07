# Audit Management System

A React and Vite frontend prototype for audit planning, execution, evidence, findings, compliance, reporting, notices and analytics. Data is stored in the browser using IndexedDB and localStorage.

## Version and branch status

| Branch / version | Status |
| --- | --- |
| [`gap`](https://github.com/j1qwerty/AuditManagementSystem/tree/gap) | Previous application branch; release baseline for `V-0.2.1`. |
| `V-0.2.1` | Release snapshot of the previous `gap` branch, including the research report (planning only). |
| [`V-0.3`](https://github.com/j1qwerty/AuditManagementSystem/tree/V-0.3) | Current application branch; release `V-0.3` covers the implemented core UP research backlog and UI improvements. See [verification checklist](V0.3_VERIFICATION_CHECKLIST.md) for CI status and remaining acceptance criteria. |

The `V-0.3` backlog is not implemented in `V-0.2.1`. This is a frontend-only, browser-local prototype, not a production-certified government system.

## Run the current application

```bash
git clone --branch V-0.3 https://github.com/j1qwerty/AuditManagementSystem.git
cd AuditManagementSystem/client
npm ci
npm run dev
```

For a fixed release snapshot, download [V-0.3](https://github.com/j1qwerty/AuditManagementSystem/releases/tag/V-0.3) or check out `refs/tags/V-0.3` explicitly (the branch has the same name).

## Documentation

- [V-0.3 verification checklist](V0.3_VERIFICATION_CHECKLIST.md): status, manual verification and known limitations.
- [Application README](client/README.md): setup, demo accounts and modules.
- [Client demonstration and test scenarios (Word)](Audit_Management_System_Test_Scenarios_V0.3.docx) / [Markdown source](Audit_Management_System_Test_Scenarios_V0.3.md): 25 scenarios, 88 steps, role handoffs, automatic effects and local operations.
- [Updated Word guide](Guide.docx) / [Markdown guide](client/GUIDE.md): page reference and existing executable workflows. Regenerate both documents with `node client/scripts/generate-guide.mjs`.
- [UP internal audit research and V-0.3 implementation backlog](UP_INTERNAL_AUDIT_RESEARCH.md): proposed roles, permissions, jurisdiction, workflows and acceptance tests.
- [Project gap report](PROJECT_GAP_REPORT.md): earlier improvement backlog.
- [Tender requirements](TENDER_REQUIREMENTS.md): prototype coverage and production boundaries.
- [Releases](https://github.com/j1qwerty/AuditManagementSystem/releases).

## Post-release V-0.3 improvements

The current branch extends the fixed V-0.3 release with grouped audit navigation, a dedicated objection register, one official para follow-up path, historical rule and multi-para evidence references, internal meeting notes, editable audit-specific Word paperwork and a one-click DOCX bundle after authorized closure. Department recipients can download released ATR formats. Source-local Word copies are available for assignments, requisitions, correspondence, recorded disposition history and committee minutes. The original audit and issued report snapshots remain authoritative.

The [project guide](client/GUIDE.md) and [editable Word guide](Guide.docx) describe the current branch. The [verification checklist](V0.3_VERIFICATION_CHECKLIST.md) records intentionally deferred features, test status and departmental/manual acceptance requirements. No backend, new release tag or statutory certification is implied.

## Verification

From the repository root, run `npm test` and `npm --prefix client run build`. See [GitHub Actions](https://github.com/j1qwerty/AuditManagementSystem/actions) for browser and build verification. The release does not certify statutory compliance or production readiness.

## Workspace reference data

The complete starter workspace is initialized automatically, including the original records, researched Uttar Pradesh department/office nomenclature, reviewed workflow accounts and notices. **Settings > Developer > Reseed data** replaces all local records after confirmation. Existing recognized starter workspaces are upgraded additively without replacing custom data or permission settings. See [UP_WORKSPACE_DATA.md](UP_WORKSPACE_DATA.md) for sources and limitations. The local account identities and financial/workflow records remain illustrative, not official postings or actual audit records.


### V-0.3 UI refresh

The [verification checklist](V0.3_VERIFICATION_CHECKLIST.md#v-03-ui-refresh-and-demonstration-navigation) records the current navigation, role-gated rule registration, report revisions and template changes, office registers, returns and message/activity improvements. The existing demonstration Word documents retain their original wording; route URLs remain stable. Check the latest branch Actions results before client acceptance.

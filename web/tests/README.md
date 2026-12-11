# AMS Test Suite

All automated tests for the Audit Management System live inside `/tests/`, organized by domain.

## Unit & Domain Rule Tests (Node Test Runner)

Run the full unit test suite from the project root:

```bash
npm test
# or directly:
node --test tests/*.test.js
```

### Suite Organization
- `tests/auth-permissions.test.js` — Accounts, appointments, posting transfers, role/route permissions, command guards, jurisdiction scoping, and auditee isolation.
- `tests/planning-directory.test.js` — Annual programmes, planning rules, special orders, assignment orders, audit universe coverage, risk manuals, system studies, anomaly detection, and UP office directory.
- `tests/audit-fieldwork-evidence.test.js` — Audit lifecycle, managed fieldwork policy, workspace sections, inspection freezing, meeting notes, closure paperwork, record requisitions, evidence versioning/provenance/sharing, and document rules.
- `tests/findings-compliance.test.js` — Findings, official paras, replies, compliance cases, corrective actions, recovery ledger, para disposition, objection register, and audit closure.
- `tests/committees-returns-comms.test.js` — Committee constitution & proceedings, official returns, state consolidation, official metrics, notices, correspondence, and referrals.
- `tests/reports-exports-signatures.test.js` — Report templates, workflow & auditee projection, HTML escaping, CSV/XLSX/OOXML DOCX exports, RSA digital signatures, and rule reference library.
- `tests/storage-backup-integrations.test.js` — Workspace backup/restore, binary attachments, schema migrations, retention holds, starter seed upgrades, demo fixtures, transaction feed imports, and guide verification.

## Optional Browser E2E Verification (Playwright)

Install Playwright in `tests/` (only needed if running browser E2E checks):

```bash
npm --prefix tests install
npm --prefix tests exec playwright install chromium
node --test tests/e2e/workflow-e2e.mjs
```

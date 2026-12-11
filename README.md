# Audit Management System

## Active branches

| Branch | Purpose | External source |
| --- | --- | --- |
| [`web`](https://github.com/j1qwerty/AuditManagementSystem/tree/web) | Web application integration; successor to `V-0.3Z`. | [AuditManagement-g / main](https://github.com/j1qwerty/AuditManagement-g/tree/main) |
| [`mobile`](https://github.com/j1qwerty/AuditManagementSystem/tree/mobile) | Mobile integration; target folder `mobile/`. | [audit-app-g / main](https://github.com/j1qwerty/audit-app-g/tree/main) |
| [`main`](https://github.com/j1qwerty/AuditManagementSystem/tree/main) | Default branch and repository overview. | None |

The new `web` branch was created from `V-0.3Z`. The initial external imports are **pending**. Existing code and history are preserved. The old `V-0.3Z` reference remains until the migration is verified and it can be removed or renamed.

## Other branches

| Branch | Purpose |
| --- | --- |
| [`V-0.3Z`](https://github.com/j1qwerty/AuditManagementSystem/tree/V-0.3Z) | Previous web development branch; migration baseline. |
| [`V-0.3`](https://github.com/j1qwerty/AuditManagementSystem/tree/V-0.3) | Previous audit workflow and UI development. |
| [`gap`](https://github.com/j1qwerty/AuditManagementSystem/tree/gap) | Earlier gap improvements; V-0.2.1 release baseline. |

See [releases](https://github.com/j1qwerty/AuditManagementSystem/releases) for version tags. Do not move historical tags.

## Git remotes

| Remote | Repository | Use |
| --- | --- | --- |
| `origin` | https://github.com/j1qwerty/AuditManagementSystem.git | Fetch, pull and push integration branches. |
| `neon` | https://github.com/j1qwerty/AuditManagement-g.git | Fetch/pull web source only. |
| `mobile` | https://github.com/j1qwerty/audit-app-g.git | Fetch mobile source only; integrate using Git subtree. |

Local remote configuration is not stored in Git commits. Set it once per clone (skip either add command if the remote already exists):

```bash
git remote add neon https://github.com/j1qwerty/AuditManagement-g.git
git remote add mobile https://github.com/j1qwerty/audit-app-g.git
git remote set-url --push neon DISABLED
git remote set-url --push mobile DISABLED
git config remote.pushDefault origin
git fetch --all --prune
```

For an existing clone, use `git switch --track origin/web` if no local web branch exists, or `git switch web` otherwise. Set the upstream to `origin/web`. The local mobile branch tracks `origin/mobile`, not the remote named mobile.

```bash
git switch web
git branch --set-upstream-to=origin/web
git switch mobile
git branch --set-upstream-to=origin/mobile
```

## First import and recurring updates

Read the [migration and synchronization guide](https://github.com/j1qwerty/AuditManagementSystem/blob/main/docs/UPSTREAM_SYNC.md) before the first import. The web source has unrelated Git history and a different root layout. It is private while this repository is public: review the source **and its history** for secrets, confidential data and publication rights before pushing. The mobile source is a native Kotlin/Jetpack Compose project, not React Native; it also contains a nested older repository snapshot and a compiled APK.

After successful initial integration, use these commands to bring new changes in:

```bash
# Web updates
git switch web
git pull --ff-only origin web
git pull --no-rebase neon main
# Resolve conflicts, review and test before pushing.
git push origin web

# Mobile updates (all upstream files stay inside mobile/)
git switch mobile
git pull --ff-only origin mobile
git subtree pull --prefix=mobile mobile main
# Resolve conflicts, review and test before pushing.
git push origin mobile
```

For ordinary work on already integrated branches, `git pull` and `git push` use origin. They do not automatically synchronize the external repositories. Do not use a plain `git pull mobile main` on the integration branch because that merges at the repository root. No automatic synchronization or per-commit CI is enabled by this documentation.

## Previous prototype documentation

The following sections describe the older V-0.3 prototype, not the new external applications. For the historical files and setup, see the [V-0.3 branch](https://github.com/j1qwerty/AuditManagementSystem/tree/V-0.3).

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

### Run CI only when requested

On the current branch, the two verification workflows use opt-in CI. Normal commits and pushes do not start any of the five test jobs. GitHub may still display a skipped workflow entry because branch pushes are evaluated against the job condition.

- Add `[ci]` to the latest commit message and push to `V-0.3` or `gap` (where this configuration is present). A prefix or suffix works; a suffix is recommended. If pushing multiple commits, the marker must be in the newest commit, not an earlier commit.
- Push a new `ci-*` verification tag or a `V-*` version tag pointing at the commit you want to verify. A CI tag does not create a GitHub release.
- Alternatively, open [Actions](https://github.com/j1qwerty/AuditManagementSystem/actions), select **Frontend verification** and **Workflow demo browser test**, and use **Run workflow** with the desired branch where manual dispatch is available. Both must be dispatched to run all five jobs.
- Pull requests no longer automatically start these verification workflows. Trigger CI explicitly before merging or releasing.

Example after several ordinary commits:

```bash
git commit -m "fix: improve report preview"
git push origin HEAD
# No test runners are started for this push.

git commit --allow-empty -m "chore: verify current branch [ci]"
git push origin HEAD
# Runs the complete five-job verification suite.

# Alternative: verify the current commit without an extra commit.
git tag ci-v0.3-check-01
git push origin refs/tags/ci-v0.3-check-01
```

All test steps remain unchanged: frontend verification, the sequential demo suite and three independent demo groups. A skipped check is not a passing test. Existing release publishing workflows are separate and unchanged. Do not move existing version tags. Tags created automatically using the repository's built-in Actions token do not normally trigger another workflow; verify explicitly before publishing a release.

## Workspace reference data

The complete starter workspace is initialized automatically, including the original records, researched Uttar Pradesh department/office nomenclature, reviewed workflow accounts and notices. **Settings > Developer > Reseed data** replaces all local records after confirmation. Existing recognized starter workspaces are upgraded additively without replacing custom data or permission settings. See [UP_WORKSPACE_DATA.md](UP_WORKSPACE_DATA.md) for sources and limitations. The local account identities and financial/workflow records remain illustrative, not official postings or actual audit records.


### V-0.3 UI refresh

The [verification checklist](V0.3_VERIFICATION_CHECKLIST.md#v-03-ui-refresh-and-demonstration-navigation) records the current navigation, role-gated rule registration, report revisions and template changes, office registers, returns and message/activity improvements. The existing demonstration Word documents retain their original wording; route URLs remain stable. Check the latest branch Actions results before client acceptance.


### Administrator access

Active System Administrators have all registered application permissions, including new actions added in future versions. The admin permission list is read-only, and existing workspaces do not need reseeding. Administrators can manage rule sources, departmental and state returns, official para follow-up and disposition, and inspect correspondence and committee proceedings across the workspace. Workflow state, independent reviewer requirements and actual named official appointments for office dispatch/receipt and committee duties remain enforced. Administrator access is a prototype management privilege, not a statutory appointment.

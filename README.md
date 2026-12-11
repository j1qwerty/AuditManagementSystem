# Audit Management System

## Active branch and repository layout

[main](https://github.com/j1qwerty/AuditManagementSystem/tree/main) is the integration branch. Both apps will be imported as squash Git subtrees.

| Path | Source | Purpose |
| --- | --- | --- |
| `web/` | [AuditManagement-g / main](https://github.com/j1qwerty/AuditManagement-g/tree/main) | Web app |
| `mobile/` | [audit-app-g / main](https://github.com/j1qwerty/audit-app-g/tree/main) | Native Android app |
| `README.md` | origin/main | Central documentation |
| `sync-upstreams.sh` | origin/main | Interactive synchronization |

**Migration status:** script and documentation committed. The initial V-0.3Z merge and external subtree imports remain pending. Run the script locally. Existing legacy code, branches and tags are preserved.

## Other branches

| Branch | Purpose |
| --- | --- |
| [V-0.3Z](https://github.com/j1qwerty/AuditManagementSystem/tree/V-0.3Z) | Original web baseline |
| [web](https://github.com/j1qwerty/AuditManagementSystem/tree/web) | Superseded separate-branch plan; do not merge a root-level upstream import from here |
| [mobile](https://github.com/j1qwerty/AuditManagementSystem/tree/mobile) | Previous mobile scaffold |
| [V-0.3](https://github.com/j1qwerty/AuditManagementSystem/tree/V-0.3) | Previous version |
| [gap](https://github.com/j1qwerty/AuditManagementSystem/tree/gap) | Earlier gap improvements |

## Remotes

| Remote | URL | Purpose |
| --- | --- | --- |
| origin | https://github.com/j1qwerty/AuditManagementSystem.git | Pull and push main |
| neon | https://github.com/j1qwerty/AuditManagement-g.git | Fetch only, subtree web/ |
| mobile | https://github.com/j1qwerty/audit-app-g.git | Fetch only, subtree mobile/ |

## Synchronization

In Git Bash:

```bash
git switch main
git pull --ff-only origin main
bash ./sync-upstreams.sh
```

In PowerShell (default Git for Windows installation):

```powershell
git switch main
git pull --ff-only origin main
& "$env:ProgramFiles\Git\bin\bash.exe" ./sync-upstreams.sh
```

Stop if switching or pulling fails. The script checks the worktree and remotes, fetches all three remotes, fast-forwards main, offers to merge the original V-0.3Z baseline, checks upstream subtree metadata, asks before importing each app, then asks before pushing only to origin/main. It stops on errors and creates a local backup branch before merging. It does not run application builds/tests or enable CI.

**Publication warning:** neon is private while origin is public. Review code, data, credentials, commit message excerpts and rights to publish. Squash imports avoid publishing the entire original Git history but publish the imported snapshots and may include upstream commit summaries.

After someone publishes the combined repository, other clones only need `git pull` on main. The upstream README files remain inside their own folders. See [migration guide](docs/UPSTREAM_SYNC.md).

## Previous prototype documentation

The following historical sections describe the older prototype, not the new upstream apps. Paths and instructions may be obsolete.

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

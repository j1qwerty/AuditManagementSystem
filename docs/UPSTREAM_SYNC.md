# Single-main upstream synchronization

The previous separate web/mobile branch integration plan is superseded. The integration target is origin/main, with web/ from neon/main and mobile/ from mobile/main. The script at the repository root performs the initial migration and subsequent imports. Neither external repository is modified.

## First run after cloning

Use Git for Windows with Git subtree and access to all three repositories. If you began a merge on the old web branch, resolve or abort it there first. Do not merge that branch into main if it has a root-level neon import. Preserve any local commits separately.

In PowerShell:

```powershell
git status
git switch main
git pull --ff-only origin main
.\sync-upstreams.ps1
```

If PowerShell blocks local script execution, review the script and run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\sync-upstreams.ps1`. The original `bash ./sync-upstreams.sh` remains available for Git Bash/Linux. Stop immediately if any prerequisite fails.

The script verifies the expected origin and external fetch URLs, disables external pushes, sets origin as the default push remote, fetches all three remotes, fast-forwards main, and ensures upstream tracking. The initial migration has already been completed. The original V-0.3Z commit 62f53f5 is a parent of the migration merge; conflicting legacy application paths use the V-0.3Z snapshot while main-only root documentation and central README/script are retained. Both imported subtrees exactly match their source trees. The PowerShell script checks that the original baseline is already merged and stops if it is missing. A conflict in later updates stops the script; resolve it manually or use git merge --abort if a merge is pending.

It then offers to import each upstream at the fetched commit, or lists the new commits and diff summary for existing subtrees. Imports use git subtree add/merge --squash; do not mix this with the earlier full-history subtree instructions. The script checks recorded git-subtree-split metadata and verifies changes remain inside the intended folder. If an upstream has rewritten its history, a target folder already exists without subtree metadata, or a Git command fails, it stops without pushing. A local backup branch is created before the first subtree import.

## Manual equivalents (only if needed)

Initial import was completed on main. The following first-import commands are for reference only if rebuilding from a clean pre-import branch where both directories are absent:

```bash
git fetch neon
git fetch mobile
git subtree add --prefix=web --squash neon/main
git subtree add --prefix=mobile --squash mobile/main
```

Subsequent imports:

```bash
git subtree pull --prefix=web --squash neon main
git subtree pull --prefix=mobile --squash mobile main
```

Review and test before pushing origin/main. Never push to neon or mobile. Do not use a normal git pull from either external remote on main.

## Initial import record

| Upstream | Imported commit | Verified root tree |
| --- | --- | --- |
| neon/main | 84b3b4f7e112211ca5e22a2ff7ccaa0f0457f3f8 | 706ef77bda327e5bde609c02299e62fed26588a8 |
| mobile/main | a1901a9bef23871d5908c7521cd00dca872ef43d | a42b2613481ed0e997cf0015d6436ca613bf2f64 |

The mobile import used native git subtree in a one-time opt-in GitHub Actions job. The web import recreated the exact Git tree and standard squash subtree ancestry/metadata through GitHub's Git data API. No source files were edited. The temporary workflow was removed from the final tree.

## Publication and build review

Neon is private and origin is public. Approve publication only after reviewing imported content for secrets, confidential audit records and rights to publish. Squash commits avoid copying the original full commit graph, but expose snapshots and may include upstream commit message excerpts. This script does not scan for secrets or verify build readiness.

The mobile source is Kotlin/Jetpack Compose/Gradle, not React Native. It contains a compiled APK and nested older application snapshot. A subtree import includes all tracked files, including binaries and duplicates. Review future upstream changes before approving.

The script does not execute app code, install dependencies, build or test apps. Answer no to the final push question to retain local integration commits while you review and test. Rerun after testing to publish. Old CI workflows target the legacy client and do not verify these subtrees. No automatic CI is enabled by the script.

## Recovering from failures

Run git status. If a merge is in progress, resolve conflicts and commit or use git merge --abort. The script does not force-push, reset your worktree, or automatically resolve conflicts. A failed push leaves local commits intact; if origin/main has diverged, reconcile it manually without force-pushing. Keep backup branches and old remote branches until the migration is verified. Check dependencies, build scripts and application behavior before retiring legacy paths or branches.

Other clones only need git pull on main to receive the already-integrated apps. Run the sync script when you want to import external changes yourself. Remotes are local configuration, so a fresh clone normally has only origin until the script configures neon and mobile. The error 'neon does not appear to be a git repository' usually indicates that the remote has not been configured. Run the script or use `git remote add neon https://github.com/j1qwerty/AuditManagement-g.git` and `git remote add mobile https://github.com/j1qwerty/audit-app-g.git`, then disable their push URLs with `git remote set-url --push neon DISABLED` and `git remote set-url --push mobile DISABLED`.

# Upstream integration and migration

Status: branch web created at 62f53f5 (previous V-0.3Z). External imports have not been performed. The GitHub connector cannot transfer Git objects between independent repositories or rename branches. Use a Git terminal with access to all three repositories.

## Safety and prerequisites

- Start with a clean working tree and fetch origin and both external remotes. Follow the root README for remote setup and upstream tracking.
- The external web repository is private and origin is public. Do not publish its files or history until you have reviewed them for confidential audit data, credentials and permission to publish. Review future commits too. If publication of history is not permitted, stop and choose a separate private integration repository or a sanitized snapshot workflow instead.
- Review incoming workflows and dependencies before building. Do not trigger CI on every commit. Existing version tags must remain unchanged.
- The old mobile branch contains an incomplete React Native scaffold and Expo environment checks. The external project is Kotlin/Jetpack Compose with Gradle. It has an APK and a nested older application snapshot. A full subtree import includes these files, including binary assets. Review the size and contents first. Native build prerequisites and signing are separate from the import.

## First web integration

Run in the repository root with a clean worktree. If web does not exist locally, run `git switch --track origin/web` first. Do not proceed if you already have a merge in progress.

```bash
git switch web
git pull --ff-only origin web
git fetch neon main
git branch backup-web-before-neon
git log --oneline neon/main
git diff --stat HEAD neon/main
git merge-base HEAD neon/main
```

If the last command prints a common ancestor, use an ordinary reviewable merge (`git merge --no-commit --no-ff neon/main`) and resolve conflicts. If it returns no ancestor, the following deliberately adopts the new web application's root layout, retaining the previous commit history and repository README. The old client/, docs and CI configuration remain in the backup and historical branches rather than mixing two different app layouts. Review the entire result before committing.

```bash
git merge -s ours --allow-unrelated-histories --no-commit --no-ff neon/main
git restore --source=neon/main --staged --worktree -- .
git restore --source=HEAD --staged --worktree -- README.md
git status
git diff --cached --stat
```

The restore operation stages the complete upstream snapshot, including removal of obsolete tracked paths. It does not automatically create an ignore file: check upstream ignore rules before installing dependencies; do not commit node_modules, local .env, or build output. The upstream README remains accessible via neon/main and its source repository link. Update the central README status and web run instructions after verification. Resolve any remaining issues, then commit and push only after publication review and build/test verification:

```bash
git commit -m "Merge neon web application into web"
git push origin web
```

Use `git merge --abort` before committing if you need to cancel. Do not force-push. Future merges preserve both histories; conflicts, especially README conflicts, still require review. The new web package scripts are at the root; inspect package.json and use the appropriate lockfile/package manager. The old client/ commands are historical.

## First mobile integration

The target prefix already exists. Preserve it by moving the existing scaffold before creating the subtree. Do not run subtree add if mobile/ has already been imported with subtree metadata.

```bash
git switch mobile
git pull --ff-only origin mobile
git fetch mobile main
git branch backup-mobile-before-upstream
git mv mobile mobile-legacy
git commit -m "Preserve previous mobile scaffold before native import"
git subtree add --prefix=mobile mobile main
git status
git log -2 --oneline
git diff --stat backup-mobile-before-upstream HEAD
git ls-tree HEAD mobile
git rev-parse mobile/main^{tree}
```

The mobile subtree tree SHA should equal the source root tree SHA immediately after the add. This uses full-history subtree (no --squash), so future updates must use the same convention. Review the imported files and native Android build configuration in mobile/. The existing root web code is left unchanged. The legacy Expo environment workflow and docs do not verify this native Android application. Update or retire those checks before using them; keep CI opt-in. Update the root README status after the import. Push only after review:

```bash
git push origin mobile
```

## Regular synchronization

```bash
git switch web
git pull --ff-only origin web
git fetch neon
git log --oneline HEAD..neon/main
git merge neon/main
git push origin web

git switch mobile
git pull --ff-only origin mobile
git subtree pull --prefix=mobile mobile main
git push origin mobile
```

Review and test each merge before pushing. Do not push to neon or mobile. The remote mobile and local branch mobile are distinct; use the explicit origin/mobile upstream.

## Retiring the old branch

Once the web import is verified and all references, open PRs and CI branch filters are checked, retire V-0.3Z. Since web already exists, this is a branch migration, not a GitHub native rename. Keep the original ref until verification; do not delete it prematurely. After approval, deletion is `git push origin --delete V-0.3Z`. If you need GitHub's native rename redirects instead, resolve the existing web branch first and use the GitHub branch rename UI.

On another clone, fetch origin and switch to the desired branch. If it is not yet present locally use `git switch --track origin/web` or `git switch --track origin/mobile`. Subsequently `git pull` gets the latest published integration commits for the checked-out branch. It does not merge other branches or pull external sources automatically.

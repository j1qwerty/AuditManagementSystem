#!/usr/bin/env bash
# Run from Git Bash, or invoke Git for Windows bash.exe from PowerShell.
set -euo pipefail

fail() { printf '\n[ERROR] %s\n' "$*" >&2; exit 1; }
run() {
  printf '\n[RUN]'; printf ' %q' "$@"; printf '\n'
  if "$@"; then printf '[OK]\n'; else
    local code=$?
    printf '[FAILED %s] No further steps or pushes will run.\n' "$code" >&2
    exit "$code"
  fi
}
ask() {
  local answer
  read -r -p "$1 [y/N] " answer || return 1
  [[ "$answer" == y || "$answer" == Y || "$answer" == yes || "$answer" == YES ]]
}
clean() {
  local state p
  for p in MERGE_HEAD CHERRY_PICK_HEAD REVERT_HEAD rebase-merge rebase-apply sequencer; do
    state=$(git rev-parse --git-path "$p")
    [[ ! -e "$state" ]] || fail "Git operation in progress: $p. Resolve or abort it first."
  done
  state=$(git status --porcelain --untracked-files=all)
  [[ -z "$state" ]] || fail "Working tree is not clean. Commit or stash your changes first."
}
ancestor() {
  local code
  if git merge-base --is-ancestor "$1" "$2"; then return 0; else
    code=$?
    [[ "$code" == 1 ]] || fail "Cannot compare $1 and $2 (exit $code)."
    return 1
  fi
}
verify_remote() {
  local name=$1 url=$2 actual
  if git remote get-url "$name" >/dev/null 2>&1; then
    actual=$(git remote get-url "$name")
    [[ "$actual" == "$url" || "$actual" == "$url.git" ]] || fail "Unexpected URL for $name: $actual"
  else
    [[ "$name" != origin ]] || fail "origin is missing."
    run git remote add "$name" "$url.git"
  fi
}
backup() {
  if [[ -z "$backup_ref" ]]; then
    backup_ref="backup/sync-$(date +%Y%m%d-%H%M%S)-$$"
    run git branch "$backup_ref"
    printf 'Recovery branch: %s\n' "$backup_ref"
  fi
}
last_split() {
  local prefix=$1 commit body split
  commit=$(git log -1 --format=%H --grep="^git-subtree-dir: $prefix/*$" HEAD)
  [[ -n "$commit" ]] || return 0
  body=$(git show -s --format=%B "$commit")
  split=$(printf '%s\n' "$body" | sed -n 's/^git-subtree-split: \([0-9a-f]*\)$/\1/p')
  [[ "$split" =~ ^[0-9a-f]{40}$ ]] || fail "Invalid subtree metadata for $prefix."
  printf '%s\n' "$split"
}

command -v git >/dev/null || fail "Git is not installed."
root=$(git rev-parse --show-toplevel) || fail "Run inside AuditManagementSystem."
cd "$root"
clean
branch=$(git symbolic-ref --quiet --short HEAD) || fail "Detached HEAD."
[[ "$branch" == main ]] || fail "Switch to main first: git switch main"
# git subtree with no arguments returns usage with a nonzero status; check its executable.
exec_path=$(git --exec-path)
[[ -f "$exec_path/git-subtree" || -f "$exec_path/git-subtree.exe" ]] || fail "git subtree is unavailable. Install/update Git for Windows."

verify_remote origin https://github.com/j1qwerty/AuditManagementSystem
verify_remote neon https://github.com/j1qwerty/AuditManagement-g
verify_remote mobile https://github.com/j1qwerty/audit-app-g
push_url=$(git remote get-url --push --all origin)
[[ "$push_url" == https://github.com/j1qwerty/AuditManagementSystem || "$push_url" == https://github.com/j1qwerty/AuditManagementSystem.git ]] || fail "Unexpected origin push URL."
run git remote set-url --push neon DISABLED
run git remote set-url --push mobile DISABLED
[[ "$(git remote get-url --push --all neon)" == DISABLED && "$(git remote get-url --push --all mobile)" == DISABLED ]] || fail "Unexpected additional upstream push URL."
run git config remote.pushDefault origin
run git fetch --no-tags origin
run git fetch --no-tags neon
run git fetch --no-tags mobile
run git merge --ff-only refs/remotes/origin/main
run git branch --set-upstream-to=origin/main main
clean
backup_ref=""

# First-time consolidation of the original web branch. Never merge the
# previously proposed web branch (it may contain a root-level neon import).
legacy=$(git rev-parse --verify "62f53f5c9e9c1a0a1d7e741389b0b82531d7f214^{commit}") || fail "Original V-0.3Z baseline is missing. Fetch the historical branch before migration."
if ! ancestor "$legacy" HEAD; then
  printf '\nOriginal V-0.3Z is not yet merged into main.\n'
  run git log --oneline HEAD.."$legacy"
  if ! ask "Merge V-0.3Z into main before importing apps?"; then
    printf 'Migration postponed. No push.\n'; exit 0
  fi
  backup
  run git merge --no-ff -m "Merge original V-0.3Z into main" "$legacy"
  clean
fi

sync_one() {
  local remote=$1 prefix=$2 tip previous before changed
  tip=$(git rev-parse --verify "refs/remotes/$remote/main^{commit}")
  previous=$(last_split "$prefix")
  printf '\n=== %s -> %s/ ===\n' "$remote/main" "$prefix"
  if [[ -z "$previous" ]]; then
    [[ ! -e "$prefix" && ! -L "$prefix" ]] || fail "$prefix/ already exists without subtree metadata. Move/archive it manually before importing."
    printf 'First import at %s\n' "$tip"
    run git log -8 --oneline "$tip"
  else
    [[ -d "$prefix" ]] || fail "Missing subtree directory: $prefix"
    if [[ "$previous" == "$tip" ]]; then printf '[UP TO DATE]\n'; return 0; fi
    git cat-file -e "$previous^{commit}" || fail "Previously imported upstream commit is missing locally."
    ancestor "$previous" "$tip" || fail "$remote/main was rewritten or rolled back. Manual review required."
    printf 'New commits: '
    run git rev-list --count "$previous..$tip"
    run git log --oneline "$previous..$tip"
    run git diff --stat "$previous" "$tip"
  fi
  if [[ "$remote" == neon ]]; then
    printf '\nWARNING: neon is private and origin is public. Squash avoids importing full upstream history, but imported file contents will be published if pushed. Review contents, secrets and publication rights.\n'
  fi
  if ! ask "Import these changes into $prefix/?"; then printf '[SKIPPED]\n'; return 0; fi
  clean
  backup
  before=$(git rev-parse HEAD)
  if [[ -z "$previous" ]]; then
    run git subtree add --prefix="$prefix" --squash -m "Import $remote/main into $prefix/" "$tip"
  else
    run git subtree merge --prefix="$prefix" --squash -m "Sync $remote/main into $prefix/" "$tip"
  fi
  clean
  [[ "$(last_split "$prefix")" == "$tip" ]] || fail "Subtree metadata does not match fetched commit."
  changed=$(git diff --name-only "$before" HEAD)
  while IFS= read -r path; do
    [[ -z "$path" || "$path" == "$prefix/"* ]] || fail "Unexpected change outside $prefix/: $path"
  done <<< "$changed"
  printf '[IMPORTED] %s\n' "$tip"
}

sync_one neon web
sync_one mobile mobile
clean
if [[ "$(git rev-parse HEAD)" == "$(git rev-parse refs/remotes/origin/main)" ]]; then
  printf '\nNo local commits to publish.\n'; exit 0
fi
printf '\nReview ALL outgoing commits and changes before publishing.\n'
run git log --oneline refs/remotes/origin/main..HEAD
run git diff --stat refs/remotes/origin/main HEAD
printf 'App builds/tests are not run by this script. Review and test first; answer no to postpone publishing. No automatic CI marker is added.\n'
if ask "Push all local main commits to public origin/main?"; then
  clean
  run git push origin HEAD:refs/heads/main
  printf '\n[SUCCESS] Published origin/main.\n'
else
  printf '\nLocal commits retained. Run the script again when ready to push.\n'
fi

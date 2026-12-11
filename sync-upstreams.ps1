#requires -Version 5.1
[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$script:BackupRef = ''

function Invoke-Git {
    param([Parameter(Mandatory)][string[]]$Arguments)
    Write-Host ("[RUN] git " + ($Arguments -join ' ')) -ForegroundColor Cyan
    & git --no-pager @Arguments | Out-Host
    $code = $LASTEXITCODE
    if ($code -ne 0) { throw "Git failed (exit $code): git $($Arguments -join ' ')" }
    Write-Host '[OK]' -ForegroundColor Green
}

function Get-GitOutput {
    param([Parameter(Mandatory)][string[]]$Arguments)
    $lines = @(& git --no-pager @Arguments)
    $code = $LASTEXITCODE
    if ($code -ne 0) { throw "Git failed (exit $code): git $($Arguments -join ' ')" }
    return $lines
}

function Get-GitText {
    param([Parameter(Mandatory)][string[]]$Arguments)
    return ((@(Get-GitOutput -Arguments $Arguments)) -join [Environment]::NewLine).Trim()
}

function Confirm-Action {
    param([string]$Question)
    return ((Read-Host "$Question [y/N]") -match '^\s*(y|yes)\s*$')
}

function Assert-Clean {
    foreach ($operation in @('MERGE_HEAD','CHERRY_PICK_HEAD','REVERT_HEAD','rebase-merge','rebase-apply','sequencer','BISECT_LOG')) {
        $operationPath = Get-GitText -Arguments @('rev-parse','--git-path',$operation)
        if (Test-Path -LiteralPath $operationPath) {
            throw "Git operation in progress: $operation. Resolve or abort it first."
        }
    }
    $state = @(Get-GitOutput -Arguments @('status','--porcelain','--untracked-files=all'))
    if ($state.Count -ne 0) {
        $state | Out-Host
        throw 'Working tree is not clean. Commit or stash your changes first.'
    }
}

function Test-GitAncestor {
    param([string]$Older,[string]$Newer)
    & git merge-base --is-ancestor $Older $Newer
    $code = $LASTEXITCODE
    if ($code -eq 0) { return $true }
    if ($code -eq 1) { return $false }
    throw "Cannot compare $Older and $Newer (exit $code)."
}

function Assert-RemoteUrl {
    param([string]$Name,[string]$Url)
    $names = @(Get-GitOutput -Arguments @('remote'))
    if ($names -notcontains $Name) {
        if ($Name -eq 'origin') { throw 'origin is missing.' }
        Invoke-Git -Arguments @('remote','add',$Name,"$Url.git")
    }
    $actual = @(Get-GitOutput -Arguments @('remote','get-url','--all',$Name))
    if ($actual.Count -ne 1 -or $actual[0] -cnotin @($Url,"$Url.git")) {
        throw "Unexpected fetch URL(s) for $($Name): $($actual -join ', ')"
    }
}

function Assert-PushUrls {
    $originUrl = 'https://github.com/j1qwerty/AuditManagementSystem'
    $actual = @(Get-GitOutput -Arguments @('remote','get-url','--push','--all','origin'))
    if ($actual.Count -ne 1 -or $actual[0] -cnotin @($originUrl,"$originUrl.git")) {
        throw "Unexpected origin push URL(s): $($actual -join ', ')"
    }
    foreach ($remote in @('neon','mobile')) {
        $actual = @(Get-GitOutput -Arguments @('remote','get-url','--push','--all',$remote))
        if ($actual.Count -ne 1 -or $actual[0] -cne 'DISABLED') {
            throw "Unexpected push URL(s) for $remote. No push will run."
        }
    }
}

function New-Backup {
    if (-not $script:BackupRef) {
        $stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
        $script:BackupRef = "backup/sync-$stamp-$PID"
        Invoke-Git -Arguments @('branch',$script:BackupRef)
        Write-Host "Recovery branch: $script:BackupRef" -ForegroundColor Yellow
    }
}

function Get-LastSubtreeSplit {
    param([string]$Prefix)
    $commit = Get-GitText -Arguments @('log','-1','--topo-order','--format=%H',"--grep=^git-subtree-dir: $Prefix/*$",'HEAD')
    if (-not $commit) { return '' }
    $body = @(Get-GitOutput -Arguments @('show','-s','--format=%B',$commit))
    $matchesFound = @($body | Where-Object { $_ -match '^git-subtree-split: [0-9a-f]{40}$' })
    if ($matchesFound.Count -ne 1) { throw "Invalid subtree metadata for $Prefix." }
    return ($matchesFound[0] -replace '^git-subtree-split: ','')
}

function Sync-Upstream {
    param([string]$Remote,[string]$Prefix)
    $tip = Get-GitText -Arguments @('rev-parse','--verify',"refs/remotes/$Remote/main^{commit}")
    $previous = Get-LastSubtreeSplit -Prefix $Prefix
    Write-Host ""
    Write-Host "=== $Remote/main -> $Prefix/ ===" -ForegroundColor Cyan
    if (-not $previous) {
        if (Test-Path -LiteralPath $Prefix) { throw "$Prefix already exists without subtree metadata. Review manually." }
        Write-Host "First import at $tip"
        Invoke-Git -Arguments @('log','-8','--oneline',$tip)
    } else {
        if (-not (Test-Path -LiteralPath $Prefix -PathType Container)) { throw "Missing subtree directory: $Prefix" }
        if ($previous -eq $tip) {
            Write-Host '[UP TO DATE]' -ForegroundColor Green
            return
        }
        Invoke-Git -Arguments @('cat-file','-e',"$previous^{commit}")
        if (-not (Test-GitAncestor -Older $previous -Newer $tip)) {
            throw "$Remote/main was rewritten or rolled back. Manual review required."
        }
        $count = Get-GitText -Arguments @('rev-list','--count',"$previous..$tip")
        Write-Host "New commits: $count"
        Invoke-Git -Arguments @('log','--oneline',"$previous..$tip")
        Invoke-Git -Arguments @('diff','--stat',$previous,$tip)
    }
    if ($Remote -eq 'neon') {
        Write-Host 'WARNING: neon is private and origin is public. Imported snapshots and commit summaries may become public. Review credentials, confidential data and publication rights.' -ForegroundColor Yellow
    }
    if (-not (Confirm-Action "Import these changes into $Prefix/?")) {
        Write-Host '[SKIPPED]' -ForegroundColor Yellow
        return
    }
    Assert-Clean
    New-Backup
    $before = Get-GitText -Arguments @('rev-parse','HEAD')
    if (-not $previous) {
        Invoke-Git -Arguments @('subtree','add',"--prefix=$Prefix",'--squash','-m',"Import $Remote/main into $Prefix/",$tip)
    } else {
        Invoke-Git -Arguments @('subtree','merge',"--prefix=$Prefix",'--squash','-m',"Sync $Remote/main into $Prefix/",$tip)
    }
    Assert-Clean
    if ((Get-LastSubtreeSplit -Prefix $Prefix) -ne $tip) { throw "Subtree metadata does not match fetched commit for $Prefix." }
    $changed = @(Get-GitOutput -Arguments @('-c','core.quotepath=false','diff','--name-only','--no-renames',$before,'HEAD'))
    foreach ($path in $changed) {
        if ($path -and -not $path.StartsWith("$Prefix/",[StringComparison]::Ordinal)) {
            throw "Unexpected change outside $Prefix/: $path"
        }
    }
    Write-Host "[IMPORTED] $tip" -ForegroundColor Green
}

$exitCode = 0
$locationPushed = $false
try {
    if (-not (Get-Command git -CommandType Application -ErrorAction SilentlyContinue)) { throw 'Git is not installed or not on PATH.' }
    Push-Location -LiteralPath $PSScriptRoot
    $locationPushed = $true
    $root = Get-GitText -Arguments @('rev-parse','--show-toplevel')
    Set-Location -LiteralPath $root
    Assert-Clean
    $branch = Get-GitText -Arguments @('symbolic-ref','--quiet','--short','HEAD')
    if ($branch -ne 'main') { throw 'Switch to main first: git switch main' }
    $execPath = Get-GitText -Arguments @('--exec-path')
    if (-not (Test-Path -LiteralPath (Join-Path $execPath 'git-subtree')) -and -not (Test-Path -LiteralPath (Join-Path $execPath 'git-subtree.exe'))) {
        throw 'git subtree is unavailable. Install or update Git for Windows.'
    }

    Assert-RemoteUrl -Name origin -Url 'https://github.com/j1qwerty/AuditManagementSystem'
    Assert-RemoteUrl -Name neon -Url 'https://github.com/j1qwerty/AuditManagement-g'
    Assert-RemoteUrl -Name mobile -Url 'https://github.com/j1qwerty/audit-app-g'
    Invoke-Git -Arguments @('remote','set-url','--push','neon','DISABLED')
    Invoke-Git -Arguments @('remote','set-url','--push','mobile','DISABLED')
    Assert-PushUrls
    Invoke-Git -Arguments @('config','--local','remote.pushDefault','origin')

    foreach ($remote in @('origin','neon','mobile')) {
        Invoke-Git -Arguments @('fetch','--no-tags',$remote,"+refs/heads/main:refs/remotes/$remote/main")
    }
    Invoke-Git -Arguments @('merge','--ff-only','refs/remotes/origin/main')
    Invoke-Git -Arguments @('branch','--set-upstream-to=origin/main','main')
    Assert-Clean

    $legacy = '62f53f5c9e9c1a0a1d7e741389b0b82531d7f214'
    if (-not (Test-GitAncestor -Older $legacy -Newer 'HEAD')) {
        throw 'The initial integration is missing. Update main from origin before syncing.'
    }

    Sync-Upstream -Remote neon -Prefix web
    Sync-Upstream -Remote mobile -Prefix mobile
    Assert-Clean

    $localTip = Get-GitText -Arguments @('rev-parse','HEAD')
    $originTip = Get-GitText -Arguments @('rev-parse','refs/remotes/origin/main')
    if ($localTip -eq $originTip) {
        Write-Host 'No local commits to publish.' -ForegroundColor Green
    } else {
        if (-not (Test-GitAncestor -Older $originTip -Newer $localTip)) { throw 'Local main has diverged from origin/main.' }
        Write-Host 'Review ALL outgoing commits and changes before publishing.' -ForegroundColor Yellow
        Invoke-Git -Arguments @('log','--oneline','refs/remotes/origin/main..HEAD')
        Invoke-Git -Arguments @('diff','--stat','refs/remotes/origin/main','HEAD')
        Write-Host 'Builds/tests are not run. Review public disclosure and test first. No automatic CI marker is added.' -ForegroundColor Yellow
        if (Confirm-Action 'Push all local main commits to public origin/main?') {
            Assert-Clean
            Assert-PushUrls
            Invoke-Git -Arguments @('push','--no-follow-tags','--recurse-submodules=no','origin','HEAD:refs/heads/main')
            Write-Host '[SUCCESS] Published origin/main.' -ForegroundColor Green
        } else {
            Write-Host 'Local commits retained. Run this script again when ready to push.'
        }
    }
} catch {
    $exitCode = 1
    Write-Host "[ERROR] $($_.Exception.Message)" -ForegroundColor Red
    Write-Host 'Stopped. No further commands or pushes will run. Check git status.' -ForegroundColor Yellow
    if ($script:BackupRef) { Write-Host "Recovery branch: $script:BackupRef" -ForegroundColor Yellow }
} finally {
    if ($locationPushed) { Pop-Location }
}
exit $exitCode

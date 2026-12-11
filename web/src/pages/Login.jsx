// Sign-in screen: clean split layout - brand panel + sign-in card with quick
// role selection and office SSO.
import { useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { navigate } from '../lib/router'
import config from '../lib/config'
import { ROLES } from '../lib/permissions'
import { Avatar, ConfirmDialog } from '../components/ui'
import BackupRestoreDialog from '../components/BackupRestoreDialog'
import { X, RefreshCw, ArrowRight } from 'lucide-react'

export default function Login() {
  const { login, loginDemo, loginWithSSO, sessionNotice, clearSessionNotice } = useAuth()
  const { data, toast, ready, workspaceEmpty, loadError, resetWorkspaceData, importData } = useData()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [ssoBusy, setSsoBusy] = useState(false)
  const [picked, setPicked] = useState(null)
  const [restoreOpen,setRestoreOpen] = useState(false)
  const [initializeOpen,setInitializeOpen] = useState(false)
  const [recoveryBusy,setRecoveryBusy] = useState(false)

  // workspace could not load any accounts (database still initialising or a
  // schema that had to be healed). The page stays usable; reload heals it.
  const dbIssue = ready && data.users.length === 0
  const canRecover = ready && workspaceEmpty && !loadError

  const accounts = useMemo(
    () =>
      Object.keys(ROLES)
        .map((role) => ({ role, user: data.users.find(u=>u.role===role&&u.status==='Active'&&!u.demo)||data.users.find(u=>u.role===role&&u.status==='Active') }))
        .filter((x) => x.user),
    [data.users]
  )

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    const res = await login(email, password)
    setBusy(false)
    if (res.ok) {
      if(res.warning)toast(res.warning,'error')
      toast('Signed in successfully')
      navigate('/dashboard')
    } else setError(res.error)
  }

  const quickLogin = async (acc) => {
    setPicked(acc.user.id)
    setError('')
    setBusy(true)
    const res = await loginDemo(acc.user.id)
    setBusy(false)
    if (res.ok) {
      if(res.warning)toast(res.warning,'error')
      toast(`Signed in as ${acc.user.name}`)
      navigate('/dashboard')
    } else setError(res.error)
  }

  const sso = async () => {
    setSsoBusy(true)
    setError('')
    const res = await loginWithSSO()
    setSsoBusy(false)
    if (res.ok) {
      if(res.warning)toast(res.warning,'error')
      toast(`Signed in via ${config.ssoProviderName}`)
      navigate('/dashboard')
    } else setError(res.error)
  }

  return (
    <div className="login-wrap">
      <div className="login-left">
        <div className="brand">
          <div className="logo">A</div>
          <div>
            <div className="n">{config.appName}</div>
            <div className="o">{config.orgUnit}</div>
          </div>
        </div>
        <div className="tagline">
          Plan, execute and track <b>every audit</b> — from field checklists to final reports.
        </div>
        <div className="foot">
          FY {config.fiscalYear} · {config.orgName}
        </div>
      </div>

      <div className="login-right">
        <div className="login-card">
          <h2>Sign in</h2>
          <div className="sub">Use your workspace account to continue</div>

          {sessionNotice && (
            <div className="login-notice" role="status">
              <span>{sessionNotice}</span>
              <button type="button" onClick={clearSessionNotice} aria-label="Dismiss notice"><X size={14} /></button>
            </div>
          )}

          {dbIssue && !canRecover && (
            <div className="login-notice" role="alert">
              <span>No accounts are available. Reload to retry loading the local workspace. Existing records have not been cleared.</span>
              <button type="button" onClick={() => window.location.reload()} aria-label="Reload page"><RefreshCw size={14} /></button>
            </div>
          )}

          {canRecover && <div className="flex-col" style={{gap:10}}>
            <div className="login-notice" role="status">This browser workspace is empty. Choose how to recover it.</div>
            <button className="btn btn-primary btn-lg" disabled={recoveryBusy} onClick={()=>setInitializeOpen(true)}>Initialize demo workspace</button>
            <button className="btn btn-secondary btn-lg" disabled={recoveryBusy} onClick={()=>setRestoreOpen(true)}>Restore complete backup</button>
            <p className="muted small">Local demo accounts use the configured demo password. No server account or shared data is involved.</p>
          </div>}
          {!canRecover && <form onSubmit={submit} className="flex-col" style={{ gap: 12 }}>
            <div className="field">
              <label>Email</label>
              <input className="input" type="email" placeholder="name@auditms.in" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
            </div>
            <div className="field">
              <label>Password</label>
              <input className="input" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            {error && <div className="field"><span className="err">{error}</span></div>}
            <button className="btn btn-primary btn-lg" type="submit" disabled={busy || !email || !password}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>}

          {config.ssoEnabled && !dbIssue && ready && (
            <>
              <div className="flex mt-3 mb-3" style={{ gap: 12, color: 'var(--text-3)', fontSize: 11.5, fontWeight: 600 }}>
                <span style={{ flex: 1, borderTop: '1px solid var(--border-2)' }} />
                OR
                <span style={{ flex: 1, borderTop: '1px solid var(--border-2)' }} />
              </div>
              <button className="btn btn-secondary btn-lg" style={{ width: '100%' }} onClick={sso} disabled={ssoBusy}>
                {ssoBusy ? 'Connecting…' : `Continue with ${config.ssoProviderName}`}
              </button>
            </>
          )}

          {config.seedDemoData && !dbIssue && ready && (
            <div className="mt-3" style={{ marginTop: 20 }}>
              <div className="muted small bold" style={{ marginBottom: 8 }}>Quick access by role</div>
              <div className="role-chip-grid">
                {accounts.map((acc) => (
                  <button
                    key={acc.role}
                    type="button"
                    className={`role-chip ${picked === acc.user.id ? 'selected' : ''}`}
                    onClick={() => quickLogin(acc)}
                    disabled={busy}
                  >
                    <Avatar name={acc.user.name} color={acc.user.avatarColor} sm />
                    <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                      <div className="rc-name ellipsis">{acc.user.name}</div>
                      <div className="rc-role ellipsis">{ROLES[acc.role].label}</div>
                    </div>
                    <ArrowRight size={13} className="muted" style={{ flexShrink: 0 }} />
                  </button>
                ))}
              </div>
            </div>
          )}
          <ConfirmDialog open={initializeOpen} onClose={()=>setInitializeOpen(false)} title="Initialize demo workspace"
            message="Create the original demo data in this empty browser workspace?" confirmLabel="Initialize"
            onConfirm={async()=>{
              if(recoveryBusy)return
              setRecoveryBusy(true)
              try{await resetWorkspaceData();setInitializeOpen(false);toast('Demo workspace initialized')}
              catch(error){toast(error.message || 'Could not initialize workspace','error')}
              finally{setRecoveryBusy(false)}
            }}/>
          <BackupRestoreDialog open={restoreOpen} onClose={()=>setRestoreOpen(false)} allowLegacy={false}
            onRestore={async text=>{await importData(text);toast('Workspace restored. Please sign in.')}}/>
        </div>
      </div>
    </div>
  )
}

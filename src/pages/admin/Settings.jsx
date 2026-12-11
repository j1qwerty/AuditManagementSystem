import RetentionRegister from '../../components/RetentionRegister.jsx'
import TransactionFeedPanel from '../../components/TransactionFeedPanel'
// Settings - workspace preferences, notifications, data backup/restore and a
// developer section (integration + environment) as the last tab.
import { useMemo, useState, useEffect } from 'react'
import { useData } from '../../context/DataContext'
import { PageHead, Tabs, Modal, ConfirmDialog, Badge, SectionTitle, InfoTip, Empty, ExportMenu } from '../../components/ui'
import { fmtDateTime, fmtBytes, download } from '../../lib/utils'
import config from '../../lib/config'
import idb from '../../lib/db'
import { workspaceDiagnostics } from '../../lib/backup'
import BackupRestoreDialog from '../../components/BackupRestoreDialog'
import { useTabMemory } from '../../lib/router'
import { useUiFlags, setUiFlag } from '../../lib/uiFlags'
import { Download, Upload, RotateCcw, Trash2, Terminal, Link2 } from 'lucide-react'

export default function Settings() {
  const { data, exportData, importData, resetWorkspaceData, wipeAllData, toast, currentUser, guardedRecord } = useData()
  const [tab, setTab] = useTabMemory('general')
  const { demoWorkflows } = useUiFlags()
  const [confirm, setConfirm] = useState(null)
  const [restoreOpen, setRestoreOpen] = useState(false)
  const [backupBusy, setBackupBusy] = useState(false)
  const [reseedBusy,setReseedBusy]=useState(false)
  const [usage, setUsage] = useState({ usage: null, quota: null })
  const [savingPreference,setSavingPreference]=useState(false)
  const settings={notifyDeadlines:true,notifyFindings:true,notifyReviews:true,notifyMessages:true,notifyEscalations:true,...currentUser.notificationPreferences}

  useEffect(() => {
    idb.estimateUsage().then(setUsage)
  }, [data])

  const set = async (k,v) => {
    if(savingPreference)return
    setSavingPreference(true)
    try{await guardedRecord('users',currentUser.id,[],old=>({...old,notificationPreferences:{...old.notificationPreferences,[k]:v}}),{actions:['settings.manage'],logAction:'Changed notification preference',logDetail:k+' · '+(v?'Enabled':'Disabled')});toast('Notification preference saved')}
    catch(error){toast(error.message,'error')}finally{setSavingPreference(false)}
  }

  const storeStats = useMemo(() => {
    const keys = ['users', 'departments', 'audits', 'findings', 'observations', 'documents', 'messages', 'notifications', 'activity', 'transactions', 'reports', 'templates', 'teams', 'loginEvents', 'checklistTemplates', 'integrations', 'emailOutbox']
    return keys.map((k) => ({ store: k, count: (data[k] || []).length }))
  }, [data])

  const sso = (data.integrations || [])[0] || null

  const exportBackup = async () => {
    if (backupBusy) return
    setBackupBusy(true)
    try {
      const blob = new Blob([await exportData()], { type: 'application/json' })
      download(blob, `ams-backup-${new Date().toISOString().slice(0, 10)}.json`)
      toast('Backup downloaded')
    } catch {
      toast('Could not create a complete backup. No file was downloaded.', 'error')
    } finally { setBackupBusy(false) }
  }

  const activityRows = data.activity.map((a) => ({ time: a.timestamp, user: a.userName, action: a.action, entity: `${a.entityType}/${a.entityId}`, details: a.details, remarks: a.remarks || '', ip: a.ip || '' }))

  return (
    <div>
      <PageHead title="Settings" sub="Workspace configuration, notifications, data management and developer tools" />

      <Tabs
        tabs={[
          { key: 'general', label: 'General' },
          { key: 'notifications', label: 'Notifications' },
          { key: 'data', label: 'Data' },
          { key: 'developer', label: 'Developer' }
        ]}
        active={tab} onChange={setTab}
      />

      {tab === 'general' && (
        <div className="grid grid-2">
          <div className="card">
            <div className="card-head"><h3>Workspace</h3></div>
            <div className="card-pad">
              <div className="kv">
                <div><dt>Application</dt><dd>{config.appName}</dd></div>
                <div><dt>Organisation</dt><dd>{config.orgName} · {config.orgUnit}</dd></div>
                <div><dt>Financial year</dt><dd>FY {config.fiscalYear}</dd></div>
                <div><dt>Sign-in options</dt><dd>Password{config.ssoEnabled ? ` + ${config.ssoProviderName}` : ''}</dd></div>
                <div><dt>Session timeout</dt><dd>{config.sessionTimeoutMin > 0 ? `${config.sessionTimeoutMin} minutes` : 'Disabled'}</dd></div>
              </div>
              <p className="muted small mt-2">These values are read from the <span className="mono">.env</span> file at startup. Adjust the file and restart to change them.</p>
            </div>
          </div>
          <div className="card">
            <div className="card-head"><h3>Storage & Content</h3></div>
            <div className="card-pad">
              <div className="grid grid-2">
                <div className="muted small bold">STORES</div><div />
                {storeStats.map((s) => (
                  <div key={s.store} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, borderBottom: '1px dashed var(--border)', padding: '3px 0' }}>
                    <span className="muted">{s.store}</span><b className="num">{s.count}</b>
                  </div>
                ))}
              </div>
              {usage.usage != null && (
                <p className="muted small mt-2">Local storage used: <b>{fmtBytes(usage.usage)}</b>{usage.quota ? ` of ~${fmtBytes(usage.quota)} available` : ''}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="card" style={{ maxWidth: 620 }}>
          <div className="card-head"><h3>Notification Preferences</h3><span className="hint">applies to your account</span></div>
          <div className="card-pad flex-col" style={{ gap: 14 }}>
            {[
              ['notifyDeadlines', 'Deadlines & due dates', 'Audit end dates, finding and observation due dates'],
              ['notifyFindings', 'Findings', 'New findings raised on your audits or department'],
              ['notifyReviews', 'Reviews & approvals', 'Audits and reports awaiting your action'],
              ['notifyMessages', 'Messages', 'New direct and group conversations'],
              ['notifyEscalations', 'Escalations', 'Compliance escalations with remarks']
            ].map(([key, label, desc]) => (
              <div key={key} className="flex-between">
                <div>
                  <div className="bold small">{label}</div>
                  <div className="muted tiny">{desc}</div>
                </div>
                <label className="switch">
                  <input type="checkbox" checked={settings[key]!==false} disabled={savingPreference} aria-label={label} onChange={(e) => set(key, e.target.checked)} />
                  <span className="track" />
                </label>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'data' && (
        <div className="grid grid-2">
          <div className="card">
            <div className="card-head"><h3>Backup & Restore</h3></div>
            <div className="card-pad">
              <p className="muted small" style={{ marginBottom: 12 }}>Download a complete workspace backup including evidence and document versions. Passwords, sessions and browser preferences are excluded. Keep the JSON in a safe location.</p>
              <div className="action-row">
                <button className="btn btn-primary" onClick={exportBackup} disabled={backupBusy}><Download size={14} /> {backupBusy ? 'Preparing backup…' : 'Download Backup'}</button>
                <button className="btn btn-secondary" onClick={() => setRestoreOpen(true)}><Upload size={14} /> Restore from Backup</button>
                <ExportMenu
                  label="Export Activity Log"
                  title="Export the activity log — choose format"
                  name="activity-log"
                  rows={activityRows}
                />
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-head"><h3>Reset</h3></div>
            <div className="card-pad">
              <p className="muted small" style={{ marginBottom: 12 }}>Restore the workspace to its original content, or clear everything for a fresh start.</p>
              <div className="action-row">
                <button className="btn btn-secondary" onClick={() => setConfirm({ kind: 'reset' })}><RotateCcw size={14} /> Restore Original Content</button>
                <button className="btn btn-danger" onClick={() => setConfirm({ kind: 'wipe' })}><Trash2 size={14} /> Clear All Data</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'data' && <RetentionRegister/>}
      {tab === 'developer' && (
        <div className="flex-col" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head"><h3>Interface controls</h3><span className="hint">visibility only — no data or permissions are affected</span></div>
            <div className="card-pad flex-between" style={{ gap: 14, flexWrap: 'wrap' }}>
              <div style={{ maxWidth: 620 }}>
                <div className="bold small">Interactive workflow demos</div>
                <div className="muted small" style={{ marginTop: 3, lineHeight: 1.55 }}>Show the Demo buttons in the Project Guide. Each demo runs in an isolated sample workspace and never changes your data. When hidden, the Project Guide still shows every workflow document.</div>
                <div className="muted tiny mt-1">Enabled by default · switch takes effect immediately</div>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={demoWorkflows !== false}
                  aria-label="Show interactive workflow demos in the Project Guide"
                  onChange={(e) => { setUiFlag('demoWorkflows', e.target.checked); toast(e.target.checked ? 'Interactive demos enabled' : 'Interactive demos hidden') }}
                />
                <span className="track" />
              </label>
            </div>
          </div>
          {config.seedDemoData && (
            <div className="card">
              <div className="card-head"><h3>Workspace seed data</h3></div>
              <div className="card-pad">
                <p className="muted small">The complete Uttar Pradesh reference directory and all included audit workflow records are loaded automatically on first launch. Reseeding restores the full starter workspace, including the original records, accounts, permissions, notices and files.</p>
                <p className="muted small mt-2">Institution names and designations are based on public sources. Account identities, postings, budgets, orders and audit records are illustrative local data, not official government records.</p>
                <div className="action-row mt-3">
                  <button className="btn btn-danger" disabled={reseedBusy || backupBusy} onClick={() => setConfirm({ kind: 'reseed' })}><RotateCcw size={14} /> Reseed data</button>
                  <button className="btn btn-secondary" disabled={backupBusy || reseedBusy} onClick={exportBackup}><Download size={14} /> Download backup first</button>
                </div>
              </div>
            </div>
          )}
          <div className="card">
            <div className="card-head">
              <h3>Integration readiness</h3>
              <span className="hint">Local prototype; no live connections</span>
            </div>
            <div className="card-pad">
              {sso ? (
                <div className="sub-item">
                  <div className="flex-between wrap" style={{ gap: 10 }}>
                    <div>
                      <div className="bold">{sso.name} <span className="tag">Simulation</span></div>
                      <div className="muted small" style={{ margin: '4px 0' }}>Local demonstration of sign-in only. Not authenticated against an office identity provider.</div>
                      <div className="muted tiny">Endpoint: <span className="mono">{sso.endpoint}</span></div>
                    </div>
                    <span className="tag">{config.ssoEnabled ? 'Demo sign-in enabled' : 'Demo sign-in disabled'}</span>
                  </div>
                  <SectionTitle>Sample identity log (not live)</SectionTitle>
                  <div className="timeline">
                    {sso.logs.map((l, i) => (
                      <div key={i} className="tl-item">
                        <span className={`tl-dot ${l.status === 'OK' ? 'ok' : l.status === 'ERROR' ? 'bad' : ''}`} />
                        <div className="tl-title">{l.event}</div>
                        <div className="tl-meta">{fmtDateTime(l.time)} · {l.status}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : <Empty icon={<Link2 size={20} />} title="No integrations configured" />}
              <div className="mt-3"><SectionTitle>Government connector configuration</SectionTitle>{Object.entries(config.endpoints).map(([name,endpoint])=><div className="flex-between mt-2" key={name} style={{gap:8,flexWrap:'wrap'}}><div><b className="small">{name.toUpperCase()}</b><div className="muted tiny" style={{overflowWrap:'anywhere'}}>{endpoint}</div></div><span className="tag">Production not connected</span></div>)}<p className="muted tiny mt-2">Endpoint values are placeholders or configuration only. No connection tests, credentials or network sync are performed from the browser.</p></div>
            </div>
          </div>

          <TransactionFeedPanel/>
          <div className="card">
            <div className="card-head"><h3>Environment Configuration</h3><span className="hint">values from the .env file</span></div>
            <div className="card-pad grid grid-2" style={{ gap: 20 }}>
              <div>
                <SectionTitle>Application</SectionTitle>
                <div className="mono small" style={{ lineHeight: 2 }}>
                  <div className="flex-between"><span className="muted">APP_NAME</span><b>{config.appName}</b></div>
                  <div className="flex-between"><span className="muted">APP_SHORT_NAME</span><b>{config.appShortName}</b></div>
                  <div className="flex-between"><span className="muted">ORG_NAME</span><b>{config.orgName}</b></div>
                  <div className="flex-between"><span className="muted">ORG_UNIT</span><b>{config.orgUnit}</b></div>
                  <div className="flex-between"><span className="muted">FISCAL_YEAR</span><b>{config.fiscalYear}</b></div>
                  <div className="flex-between"><span className="muted">SSO_ENABLED</span><b>{String(config.ssoEnabled)}</b></div>
                  <div className="flex-between"><span className="muted">ENABLE_AI_FEATURES</span><b>{String(config.aiEnabled)}</b></div>
                </div>
              </div>
              <div>
                <SectionTitle>Storage & Services</SectionTitle>
                <div className="mono small" style={{ lineHeight: 2 }}>
                  <div className="flex-between"><span className="muted">DB_NAME</span><b>{config.dbName}</b></div>
                  <div className="flex-between"><span className="muted">DB_VERSION</span><b>{config.dbVersion}</b></div>
                  <div className="flex-between"><span className="muted">STORAGE_PREFIX</span><b>{config.storagePrefix}</b></div>
                  <div className="flex-between"><span className="muted">MAX_UPLOAD_MB</span><b>{config.maxUploadMb}</b></div>
                  <div className="flex-between"><span className="muted">EMAIL_SIMULATION</span><b>{String(config.emailSimulation)}</b></div>
                  <div className="flex-between"><span className="muted">EMAIL_DOMAIN</span><b>{config.emailDomain}</b></div>
                  <div className="flex-between"><span className="muted">SESSION_TIMEOUT_MIN</span><b>{config.sessionTimeoutMin}</b></div>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head"><h3>Email Gateway</h3><span className="hint">outbound messages</span></div>
            <div className="card-pad">
              {data.emailOutbox.length === 0 && <div className="muted small">No messages sent yet.</div>}
              <div className="timeline">
                {data.emailOutbox.slice(0, 8).map((e) => (
                  <div key={e.id} className="tl-item">
                    <span className="tl-dot" />
                    <div className="tl-title">{e.subject} → {e.to}</div>
                    <div className="tl-meta">{fmtDateTime(e.timestamp)} · {e.via}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head"><h3>Developer Tools</h3></div>
            <div className="card-pad flex" style={{ gap: 8, flexWrap: 'wrap' }}>
              <ExportMenu
                label="Export Transaction Feed"
                title="Export the transaction feed — choose format"
                name="transaction-feed"
                rows={data.transactions.map((t) => ({ ref: t.refNo, dept: t.departmentId, vendor: t.vendor, amount: t.amount, date: t.date, mode: t.mode }))}
              />
              <button className="btn btn-secondary" onClick={() => { console.log('[AMS] workspace counts', workspaceDiagnostics(data)); toast('Store counts printed to the browser console') }}><Terminal size={14} /> Log Store Counts to Console</button>
            </div>
          </div>
        </div>
      )}

      <BackupRestoreDialog open={restoreOpen} onClose={()=>setRestoreOpen(false)}
        onRestore={async text=>{const mode=await importData(text);toast(mode==='replace'?'Workspace restored. Please sign in again.':'Legacy metadata imported; local files retained.')}}/>

      <ConfirmDialog
        open={!!confirm} onClose={() => setConfirm(null)}
        title={confirm?.kind==='reseed'?'Reseed complete workspace':confirm?.kind==='reset'?'Restore original content':'Clear all data'}
        message={confirm?.kind==='reseed'?'All current browser data, custom records, account changes, permissions and files will be replaced by the complete starter dataset. Download a backup first. You will be signed out. Continue?':confirm?.kind==='reset'
          ? 'All changes will be replaced with the complete starter workspace content. Continue?'
          : 'This removes ALL data from this browser. The app will be empty afterwards. Continue?'}
        confirmLabel={confirm?.kind==='reseed'?'Reseed complete data':confirm?.kind==='reset'?'Restore':'Clear Everything'}
        danger={confirm?.kind==='wipe'||confirm?.kind==='reseed'}
        onConfirm={async () => {
          try {
            if (confirm.kind === 'reseed'||confirm.kind==='reset') {setReseedBusy(true); await resetWorkspaceData(); toast('Complete starter workspace restored') }
            else { await wipeAllData(); toast('All data cleared') }
            setConfirm(null)
          } catch {
            toast('Could not complete the storage operation. Please retry.', 'error')
          } finally {setReseedBusy(false)}
        }}
      />
    </div>
  )
}

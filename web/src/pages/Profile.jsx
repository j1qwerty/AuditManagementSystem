import { appointmentActive } from '../lib/appointmentRules.js'
// My Profile - personal details, password and preferences.
import { useState } from 'react'
import { useData } from '../context/DataContext'
import { PageHead, Avatar, Badge, KV } from '../components/ui'
import { fmtDate, fmtDateTime } from '../lib/utils'
import { ROLES } from '../lib/permissions'
import { KeyRound } from 'lucide-react'

const AVATAR_SWATCHES = [
  { hex: '#70428a', name: 'Thistle' },
  { hex: '#036dc9', name: 'Cerulean' },
  { hex: '#0f9d6e', name: 'Emerald' },
  { hex: '#d97706', name: 'Amber' },
  { hex: '#ff3381', name: 'Rose' },
  { hex: '#cc004e', name: 'Crimson' }
]

export default function Profile() {
  const { currentUser, data, guardedRecord, toast, selectAppointment } = useData()
  const [pwd, setPwd] = useState({ current: '', next: '', confirm: '' })
  const [color, setColor] = useState(currentUser.avatarColor)

  const myActivity = data.activity.filter((a) => a.userId === currentUser.id).slice(0, 12)
  const myLogins = data.loginEvents.filter((l) => l.userId === currentUser.id).slice(0, 8)
  const myAudits = data.audits.filter((a) => a.leadAuditorId === currentUser.id || a.team.some((t) => t.userId === currentUser.id))

  const changePassword = async () => {
    if (!pwd.next || pwd.next.length < 5) return toast('New password must be at least 5 characters', 'error')
    if (pwd.next !== pwd.confirm) return toast('Passwords do not match', 'error')
    try {
      await guardedRecord('users', currentUser.id, [], (latest) => {
        if (latest.status !== 'Active' || latest.password !== pwd.current) throw new Error('Current password is incorrect or account is inactive.')
        return { ...latest, password: pwd.next }
      }, { logAction: 'Changed password', logDetail: currentUser.name })
    } catch (error) {
      toast(error.message, 'error')
      return
    }
    setPwd({ current: '', next: '', confirm: '' })
    toast('Password updated')
  }

  const saveColor = async (c) => {
    try {
      await guardedRecord('users', currentUser.id, [], (latest) => {
        if (latest.status !== 'Active') throw new Error('Account is inactive.')
        return { ...latest, avatarColor: c }
      }, { logAction: 'Updated avatar colour', logDetail: currentUser.name })
    } catch (error) {
      toast(error.message, 'error')
      return
    }
    setColor(c)
    toast('Avatar colour updated')
  }

  return (
    <div>
      <PageHead
        title="My Profile"
        sub="Personal details, sign-in security and your recent activity"
      />

      <div className="detail-grid">
        <div className="flex-col" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head"><h3>Account Details</h3></div>
            <div className="card-pad">
              <KV rows={[
                ['Email', currentUser.email],
                ['Phone', currentUser.phone || '—'],
                ['Role', ROLES[currentUser.role]?.label || 'No active appointment'],
                ['District', currentUser.district || 'Not assigned'],
                ['Office / posting', currentUser.officeName || 'Not assigned'],
                ['Department', currentUser.departmentId ? (data.departments.find((d) => d.id === currentUser.departmentId) || {}).name : 'Not department-linked'],
                ['Member since', fmtDate(currentUser.joined)],
                ['Last sign-in', currentUser.lastLogin ? fmtDateTime(currentUser.lastLogin) : '—'],
                ['My audits', myAudits.length ? myAudits.map((a) => a.code).join(', ') : '—']
              ]} />
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h3>My Recent Activity</h3>
              <span className="hint">last {myActivity.length} actions</span>
            </div>
            <div className="card-pad">
              <div className="timeline">
                {myActivity.length === 0 && <span className="muted small">No recorded actions yet.</span>}
                {myActivity.map((a) => (
                  <div key={a.id} className="tl-item">
                    <span className="tl-dot" />
                    <div className="tl-title">{a.action}</div>
                    <div className="tl-meta">{a.details} · {fmtDateTime(a.timestamp)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h3>My Sign-in History</h3>
              <span className="hint">with IP and device</span>
            </div>
            <div className="card-pad">
              {myLogins.length === 0 && <span className="muted small">No sign-ins recorded yet.</span>}
              {myLogins.map((l) => (
                <div key={l.id} className="flex-between" style={{ padding: '8px 0', borderBottom: '1px dashed var(--border)', gap: 8, flexWrap: 'wrap' }}>
                  <span className="small">{fmtDateTime(l.timestamp)} · <span className="mono">{l.ip}</span></span>
                  <span className="flex" style={{ gap: 8 }}>
                    <span className="muted tiny">{l.browser} · {l.device}</span>
                    <Badge kind={l.status}>{l.status}</Badge>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex-col" style={{ gap: 16 }}>
          <div className="card card-pad center">
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <Avatar name={currentUser.name} color={color} lg />
            </div>
            <div className="bold" style={{ fontSize: 16, marginTop: 10 }}>{currentUser.name}</div>
            <div className="muted small">{currentUser.designation}</div>
            <div className="mt-2"><Badge kind="Active">{ROLES[currentUser.role]?.label || 'No active appointment'}</Badge></div>
            <p className="muted tiny mt-2">{ROLES[currentUser.role]?.description || 'Select an active reviewed appointment to resume access.'}</p>
            <div className="flex" style={{ gap: 8, justifyContent: 'center', marginTop: 12 }} role="group" aria-label="Avatar colour">
              {AVATAR_SWATCHES.map((s) => (
                <button
                  key={s.hex}
                  type="button"
                  aria-label={`Set avatar colour to ${s.name}`}
                  aria-pressed={color === s.hex}
                  onClick={() => saveColor(s.hex)}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 7,
                    border: 'none',
                    background: s.hex,
                    cursor: 'pointer',
                    outline: color === s.hex ? '2.5px solid var(--text)' : 'none',
                    outlineOffset: 2
                  }}
                />
              ))}
            </div>
          </div>

          {currentUser.appointmentMode === 'Reviewed' && (
            <div className="card">
              <div className="card-head"><h3>Active Appointment</h3></div>
              <div className="card-pad">
                <div className="field">
                  <label htmlFor="profile-appointment">Current appointment</label>
                  <select
                    className="select"
                    id="profile-appointment"
                    value={currentUser.appointment?.id || ''}
                    onChange={async (e) => {
                      try {
                        await selectAppointment(e.target.value, currentUser.appointmentRevision || 0)
                        toast('Appointment selected')
                      } catch (error) {
                        toast(error.message, 'error')
                      }
                    }}
                  >
                    <option value="" disabled>Choose current appointment</option>
                    {(currentUser.appointments || []).filter((a) => appointmentActive(a)).map((a) => (
                      <option key={a.id} value={a.id}>{ROLES[a.roleKey]?.label} · {a.scopeKind}: {a.scopeId}</option>
                    ))}
                  </select>
                  <span className="help">Selection applies across tabs in this local workspace.</span>
                </div>
              </div>
            </div>
          )}

          <div className="card">
            <div className="card-head"><h3>Change Password</h3></div>
            <div className="card-pad flex-col" style={{ gap: 10 }}>
              <div className="field">
                <label>Current password</label>
                <input className="input" type="password" value={pwd.current} onChange={(e) => setPwd({ ...pwd, current: e.target.value })} />
              </div>
              <div className="field">
                <label>New password</label>
                <input className="input" type="password" value={pwd.next} onChange={(e) => setPwd({ ...pwd, next: e.target.value })} />
              </div>
              <div className="field">
                <label>Confirm new password</label>
                <input className="input" type="password" value={pwd.confirm} onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} />
              </div>
              <button className="btn btn-primary" disabled={!pwd.current || !pwd.next || !pwd.confirm} onClick={changePassword}>
                <KeyRound size={14} /> Update Password
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}


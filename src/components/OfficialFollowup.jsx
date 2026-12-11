import { hasWorkflowAuthority } from '../lib/permissions.js'
import { useState } from 'react'
import { useData } from '../context/DataContext'
import { outstandingOfficial, policyCommand } from '../lib/officialCommunicationRules.js'
import { uid, fmtDateTime } from '../lib/utils'
import { Bell, Send } from 'lucide-react'

export default function OfficialFollowup({ id }) {
  const { data, currentUser, can, guardedRecord, commitCommunication, toast } = useData()
  const f = data.findings.find((x) => x.id === id)
  const [kind, setKind] = useState('Reminder')
  const [selected, setSelected] = useState([])
  const [remark, setRemark] = useState('')
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState(null)

  if (!f?.issuedAt || f.lifecycleVersion !== 1) return null

  const eligible = (data.officialRecipientOptions?.find((x) => x.id === id)?.recipients || []).filter(
    (x) => x.userId !== currentUser.id && (kind === 'Escalation' || x.group === 'office')
  )
  const p = f.reminderPolicy
  const logs = data.commsLogs.filter((x) => x.contextType === 'Finding' && x.contextId === id && x.official)
  const enabled = outstandingOfficial(f) && hasWorkflowAuthority(currentUser) && currentUser.role !== 'coordinator'

  const send = async () => {
    setBusy(true)
    try {
      await commitCommunication({
        kind,
        contextType: 'Finding',
        contextId: id,
        recipientIds: selected,
        remark,
        operationId: uid('official-followup')
      })
      setRemark('')
      setSelected([])
      toast('Local follow-up recorded.')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    setBusy(true)
    try {
      await guardedRecord(
        'findings',
        id,
        ['audits', 'departments'],
        (old, rows, write, actor) => policyCommand(old, { policy: form, revision: f.communicationRevision || 0 }, rows, actor),
        { logAction: 'Recorded official follow-up policy', logDetail: f.officialNumber }
      )
      setForm(null)
      toast('Policy recorded.')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card para-panel">
      <div className="para-panel-head">
        <div className="flex" style={{ gap: 8 }}>
          <Bell size={15} color="var(--brand)" />
          <h4>Official para follow-up</h4>
        </div>
        {p && <span className={'badge ' + (p.enabled ? 'success' : 'neutral')}>{p.enabled ? 'Auto active' : 'Paused'}</span>}
      </div>
      <div className="para-panel-body para-form">
        <div className="flex-between wrap" style={{ gap: 8 }}>
          <p className="small muted mb-0">
            {p
              ? `Policy ${p.orderRef} · v${p.version} · ${p.enabled ? 'Automatic in open browser' : 'Paused'}`
              : 'No approved policy recorded. No automatic official SLA is assumed.'}
          </p>
          {enabled && can('reminders.policy') && (
            <button
              className="btn btn-soft btn-sm"
              onClick={() =>
                setForm(
                  p
                    ? { ...p }
                    : { orderRef: '', effectiveFrom: '', graceDays: '', repeatDays: '', escalateDays: '', reason: '', enabled: false }
                )
              }
            >
              Record policy
            </button>
          )}
        </div>

        {form && (
          <div className="para-record para-form">
            <div className="form-grid">
              {[
                ['orderRef', 'Approved order reference', 'text'],
                ['effectiveFrom', 'Effective from', 'date'],
                ['graceDays', 'Grace after due (days)', 'number'],
                ['repeatDays', 'Repeat interval (days)', 'number'],
                ['escalateDays', 'Escalate after due (days)', 'number'],
                ['reason', 'Reason or exception', 'text']
              ].map(([key, label, type]) => (
                <label className="field" key={key}>
                  {label}
                  <input aria-label={label} type={type} className="input" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
                </label>
              ))}
            </div>
            <label className="checkbox-row">
              <input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />
              Enable browser scheduling
            </label>
            <div className="para-actions">
              <button className="btn btn-primary btn-sm" disabled={busy} onClick={save}>Save approved policy</button>
              <button className="btn btn-soft btn-sm" onClick={() => setForm(null)}>Cancel</button>
            </div>
          </div>
        )}

        {enabled && (can('reminders.send') || can('observation.escalate')) && (
          <>
            <label className="field">
              Follow-up kind
              <select className="select" value={kind} onChange={(e) => { setKind(e.target.value); setSelected([]) }}>
                {can('reminders.send') && <option>Reminder</option>}
                {can('observation.escalate') && <option>Escalation</option>}
              </select>
            </label>
            {eligible.length ? (
              <div className="sub-item-list">
                {eligible.map((u) => (
                  <label key={u.userId} className="sub-item checkbox-row" style={{ margin: 0 }}>
                    <input
                      type="checkbox"
                      checked={selected.includes(u.userId)}
                      onChange={(e) => setSelected(e.target.checked ? [...selected, u.userId] : selected.filter((uidVal) => uidVal !== u.userId))}
                    />
                    <span className="bold small">{u.name}</span>
                    <span className="tag">{u.group}</span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="small muted mb-0">No eligible active assigned recipient. Nothing can be sent.</p>
            )}
            <label className="field">
              Remarks
              <textarea className="textarea" value={remark} onChange={(e) => setRemark(e.target.value)} />
            </label>
            <div>
              <button
                className="btn btn-primary btn-sm"
                disabled={busy || !selected.length || !remark.trim() || !can(kind === 'Escalation' ? 'observation.escalate' : 'reminders.send')}
                onClick={send}
              >
                <Send size={13} /> Send scoped follow-up
              </button>
            </div>
          </>
        )}

        {logs.length > 0 && (
          <div className="sub-item-list mt-1">
            {logs.map((l) => (
              <div className="para-record small" key={l.id}>
                <span className="bold">{l.mode} {l.kind}</span> · {l.deliveryState} · {l.deliveredCount} notice(s)
                <div className="muted tiny">{fmtDateTime(l.timestamp)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

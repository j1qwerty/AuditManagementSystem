import { useState } from 'react'
import { useData } from '../context/DataContext'
import { referralCommand, outstandingOfficial } from '../lib/officialCommunicationRules.js'
import { uid, fmtDateTime } from '../lib/utils'
import { Badge } from './ui'

export function IncomingReferrals() {
  const { data } = useData()
  const rows = data.incomingReferrals || []
  if (!rows.length) return null

  return (
    <section className="card mb-3">
      <div className="card-head">
        <h3>Approved incoming cross-office requests</h3>
        <span className="hint">{rows.length} request(s)</span>
      </div>
      <div className="card-pad">
        <div className="sub-item-list">
          {rows.map((x) => (
            <div className="sub-item" key={x.id} id={'referral-' + x.id}>
              <p className="small mb-1">{x.requestText}</p>
              <p className="tiny muted mb-0">
                <span className="mono">{x.reference}</span> · {x.decisionReference} · {fmtDateTime(x.approvedAt)} · {x.unitName}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default function ReferralPanel({ id }) {
  const { data, currentUser, can, guardedRecord, toast } = useData()
  const f = data.findings.find((x) => x.id === id)
  const [target, setTarget] = useState('')
  const [requestText, setText] = useState('')
  const [reason, setReason] = useState('')
  const [reference, setReference] = useState('')
  const [busy, setBusy] = useState(false)

  if (
    !f ||
    !outstandingOfficial(f) ||
    currentUser.role === 'coordinator' ||
    currentUser.appointmentMode !== 'Reviewed' ||
    (!can('reminders.referral.request') && !can('reminders.referral.approve'))
  ) {
    return null
  }

  const targets = data.referralOptions?.find((x) => x.id === id)?.targets || []
  const t = targets.find((x) => x.appointmentId + ':' + x.unitId === target)

  const send = async (action, rid) => {
    setBusy(true)
    try {
      await guardedRecord(
        'findings',
        id,
        ['audits', 'departments', 'notifications'],
        (old, rows, write, actor) => {
          const p = referralCommand(
            old,
            {
              action,
              id: rid || uid('referral'),
              revision: f.communicationRevision || 0,
              reason,
              reference,
              requestText,
              targetUserId: t?.userId,
              targetUnitId: t?.unitId,
              targetAppointmentId: t?.appointmentId
            },
            rows,
            actor
          )
          if (p.notice) write('notifications', p.notice)
          return p.next
        },
        { logAction: 'Cross-office referral ' + action, logDetail: f.officialNumber, refreshStores: ['notifications'] }
      )
      setReason('')
      setReference('')
      setText('')
      setTarget('')
      toast('Referral action recorded.')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card para-panel">
      <div className="para-panel-head">
        <h4>Limited cross-office referral</h4>
      </div>
      <div className="para-panel-body para-form">
        <p className="small muted mb-0">
          Do not include internal evidence, personal information or the full para. The approved request text alone is shared with the exact recipient appointment; no originating audit access is granted.
        </p>

        {can('reminders.referral.request') && (
          <>
            <label className="field">
              Target appointment
              <select className="select" value={target} onChange={(e) => setTarget(e.target.value)}>
                <option value="">Select exact office recipient</option>
                {targets.map((x) => (
                  <option key={x.appointmentId + ':' + x.unitId} value={x.appointmentId + ':' + x.unitId}>
                    {x.departmentName} · {x.unitName} · {x.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Minimum necessary request
              <textarea maxLength={1000} className="textarea" value={requestText} onChange={(e) => setText(e.target.value)} />
            </label>
          </>
        )}

        <label className="field">
          Referral reason
          <textarea className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        <label className="field">
          Official reference
          <input className="input" value={reference} onChange={(e) => setReference(e.target.value)} />
        </label>

        {can('reminders.referral.request') && (
          <div>
            <button
              className="btn btn-primary btn-sm"
              disabled={busy || !t || !requestText.trim() || !reason.trim() || !reference.trim()}
              onClick={() => send('request')}
            >
              Request referral approval
            </button>
          </div>
        )}

        {(f.referrals || []).length > 0 && (
          <div className="sub-item-list">
            {(f.referrals || []).map((x) => (
              <div className="para-record" key={x.id}>
                <div className="flex-between wrap mb-1">
                  <span className="small bold">{x.target.unitName} · {x.target.name}</span>
                  <Badge kind={x.state}>{x.state}</Badge>
                </div>
                <div className="tiny muted mono mb-1">{x.reference}</div>
                <p className="small mb-1">{x.requestText}</p>
                {x.state === 'Pending' && x.requestedBy !== currentUser.id && can('reminders.referral.approve') && (
                  <div className="para-actions">
                    <button className="btn btn-success btn-sm" disabled={busy || !reason.trim() || !reference.trim()} onClick={() => send('approve', x.id)}>
                      Approve referral
                    </button>
                    <button className="btn btn-danger-soft btn-sm" disabled={busy || !reason.trim() || !reference.trim()} onClick={() => send('reject', x.id)}>
                      Reject referral
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

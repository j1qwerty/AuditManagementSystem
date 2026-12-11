import { hasWorkflowAuthority } from '../lib/permissions.js'
import WordRecordButton from './WordRecordButton.jsx'
import { disposalWord } from '../lib/supportingDocuments.js'
import { useState } from 'react'
import { useData } from '../context/DataContext'
import { dispositionCommand } from '../lib/dispositionRules.js'
import { fmtDateTime } from '../lib/utils.js'

export default function ParaDisposition({ id }) {
  const { data, currentUser, can, guardedRecord, toast } = useData()
  const f = data.findings.find((x) => x.id === id)
  const [reason, setReason] = useState('')
  const [reference, setReference] = useState('')
  const [busy, setBusy] = useState(false)

  if (!f || !f.issuedAt || f.lifecycleVersion !== 1) return null

  const p = data.paraDispositionOptions?.find((x) => x.id === id)
  const reviewed = hasWorkflowAuthority(currentUser) && currentUser.role !== 'coordinator'

  const send = async (action, extra = {}) => {
    setBusy(true)
    try {
      await guardedRecord(
        'findings',
        id,
        ['audits', 'departments', 'reports', 'committees', 'committeeMeetings'],
        (old, rows, write, actor) =>
          dispositionCommand(old, { action, revision: f.revision || 0, reason, reference, ...extra }, rows, actor),
        { logAction: 'Official para ' + action, logDetail: f.officialNumber, logRemarks: reason }
      )
      setReason('')
      setReference('')
      toast('Official para action recorded.')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const open = !['Disposed', 'Resolved', 'Closed'].includes(f.status)
  const a = f.disposalAuthority
  const rr = f.reopenRequest
  const able =
    reviewed &&
    ((open && (can('para.dispose') || can('para.authority.approve'))) ||
      (f.status === 'Disposed' && (can('para.reopen.request') || can('para.reopen.approve'))))

  return (
    <div className="card para-panel">
      <div className="para-panel-head">
        <h4>Official disposal and reopening</h4>
        <span className={'badge ' + (open ? 'purple' : 'success')}>{f.status}</span>
      </div>
      <div className="para-panel-body">
        <p className="small muted mb-2">Compliance: {f.complianceStatus || 'Pending'}</p>
        {(f.dispositionHistory || []).length > 0 && (
          <div className="sub-item-list mb-2">
            {(f.dispositionHistory || []).map((h, i) => (
              <div className="para-record small" key={i}>
                <strong>{h.type}</strong> · {fmtDateTime(h.at)} · {h.authority?.committeeName || h.authority?.reference || h.reference}
                {h.reason ? ` · ${h.reason}` : ''}
              </div>
            ))}
          </div>
        )}
        {reviewed && (f.dispositionHistory || []).some((x) => ['Disposed', 'Reopened'].includes(x.type)) && (
          <div className="mb-2">
            <WordRecordButton
              title={(f.officialNumber || f.id) + ' disposition history'}
              blocks={() => disposalWord(f)}
              label="Disposition Word (.docx)"
            />
          </div>
        )}
        {able && (
          <>
            <p className="small muted mb-2">
              {p?.blocker || 'Disposal requires independent compliance verification, cleared recovery and documented authority.'}
            </p>
            <div className="para-form">
              <label className="field">
                Reason
                <textarea className="textarea" aria-label="Disposal or reopening reason" value={reason} onChange={(e) => setReason(e.target.value)} />
              </label>
              <label className="field">
                Official reference
                <input className="input" aria-label="Disposal official reference" value={reference} onChange={(e) => setReference(e.target.value)} />
              </label>
            </div>
            <div className="para-actions">
              {open && can('para.dispose') && (
                <>
                  {a?.state !== 'Pending' && (
                    <button
                      className="btn btn-soft btn-sm"
                      disabled={busy || !reason.trim() || !reference.trim() || !!p?.blocker}
                      onClick={() => send('requestAuthority')}
                    >
                      Request separate legal authority
                    </button>
                  )}
                  {a?.state === 'Approved' && (
                    <button
                      className="btn btn-success btn-sm"
                      disabled={busy || !reason.trim() || !!p?.blocker}
                      onClick={() => send('dispose', { authority: 'legal' })}
                    >
                      Dispose by approved legal authority
                    </button>
                  )}
                </>
              )}
              {open && a?.state === 'Pending' && can('para.authority.approve') && a.by !== currentUser.id && (
                <>
                  <button className="btn btn-success btn-sm" disabled={busy || !reason.trim() || !reference.trim()} onClick={() => send('approveAuthority')}>
                    Approve legal authority
                  </button>
                  <button className="btn btn-danger-soft btn-sm" disabled={busy || !reason.trim() || !reference.trim()} onClick={() => send('rejectAuthority')}>
                    Reject legal authority
                  </button>
                </>
              )}
              {f.status === 'Disposed' && can('para.reopen.request') && rr?.state !== 'Pending' && (
                <button className="btn btn-soft btn-sm" disabled={busy || !reason.trim() || !reference.trim()} onClick={() => send('requestReopen')}>
                  Request reopening
                </button>
              )}
              {f.status === 'Disposed' && rr?.state === 'Pending' && can('para.reopen.approve') && rr.by !== currentUser.id && (
                <>
                  <button className="btn btn-success btn-sm" disabled={busy || !reason.trim() || !reference.trim()} onClick={() => send('approveReopen')}>
                    Approve reopening
                  </button>
                  <button className="btn btn-danger-soft btn-sm" disabled={busy || !reason.trim() || !reference.trim()} onClick={() => send('rejectReopen')}>
                    Reject reopening
                  </button>
                </>
              )}
            </div>
            {a && <p className="small muted mt-2 mb-0">Legal authority: <strong>{a.state}</strong> · {a.reference}</p>}
            {rr && <p className="small muted mt-1 mb-0">Reopening: <strong>{rr.state}</strong> · {rr.reference}</p>}
          </>
        )}
      </div>
    </div>
  )
}

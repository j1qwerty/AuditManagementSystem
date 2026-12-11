import RuleLink from './RuleLink.jsx'
import { useState } from 'react'
import { useData } from '../context/DataContext.jsx'
import { Modal } from './ui.jsx'
import { PARTS, partOf, classifyPara } from '../lib/officialParaRules.js'
import { fmtDate, fmtDateTime } from '../lib/utils.js'

export default function ParaClassification({ id }) {
  const { data, currentUser, can, guardedRecord, toast } = useData()
  const f = data.findings.find((x) => x.id === id)
  const [open, setOpen] = useState(null)
  const [part, setPart] = useState('II(B)')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  if (!f) return null

  const allowed =
    can('audit.approve') &&
    currentUser.id !== f.raisedBy &&
    !f.issuedAt &&
    !['Closed', 'Resolved', 'Disposed'].includes(f.status)

  const save = async () => {
    setBusy(true)
    try {
      await guardedRecord(
        'findings',
        f.id,
        ['audits', 'departments'],
        (old, rows, write, actor) =>
          classifyPara(old, rows.audits.find((a) => a.id === old.auditId), { action: open, part, reason, revision: f.revision }, actor, rows),
        { actions: ['audit.approve'], logAction: 'Para ' + open, logDetail: f.title, logRemarks: reason }
      )
      setOpen(null)
      toast('Para classification saved')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card para-panel">
      <div className="para-panel-head">
        <h4>Official para register</h4>
        <span className="badge purple">{partOf(f)}</span>
      </div>
      <div className="para-panel-body">
        <div className="para-status-line">
          <span className="badge neutral">{f.classificationState || 'Legacy / not classified'}</span>
          <span className="badge info">{f.source || 'Legacy'}</span>
        </div>
        <p className="small muted mb-2">
          {f.officialNumber ? `Official number ${f.officialNumber} · ` : ''}
          {f.issuedAt ? `Issued ${fmtDate(f.issuedAt)}` : 'Not officially issued'} · {f.period || 'Period not recorded'}
        </p>
        <RuleLink findingId={f.id} />
        {f.classificationReason && <p className="small mt-2 mb-2">{f.classificationReason}</p>}
        {allowed && (
          <div className="para-actions">
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setPart(partOf(f) === 'Unclassified' ? 'II(B)' : partOf(f))
                setReason('')
                setOpen('classify')
              }}
            >
              Classify para
            </button>
            {f.classificationState === 'Classified' && (
              <button className="btn btn-soft btn-sm" onClick={() => { setReason(''); setOpen('return') }}>
                Return para
              </button>
            )}
          </div>
        )}
        {currentUser.role !== 'coordinator' && (f.classificationHistory || []).length > 0 && (
          <div className="sub-item-list mt-2">
            {(f.classificationHistory || []).map((h, i) => (
              <div className="sub-item small muted" key={i}>
                <span className="bold" style={{ color: 'var(--text)' }}>{h.action}</span> · {h.to} · {fmtDateTime(h.at)}
                {h.reason ? ` · ${h.reason}` : ''}
              </div>
            ))}
          </div>
        )}
      </div>

      {open && (
        <Modal
          open
          title="Independent para classification"
          onClose={() => !busy && setOpen(null)}
          footer={
            <>
              <button className="btn btn-secondary" disabled={busy} onClick={() => setOpen(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={busy || !reason.trim()} onClick={save}>Confirm</button>
            </>
          }
        >
          <div className="para-form">
            {open === 'classify' && (
              <label className="field">
                Official part (independent of severity)
                <select className="select" value={part} onChange={(e) => setPart(e.target.value)}>
                  {PARTS.slice(1).map((p) => <option key={p}>{p}</option>)}
                </select>
              </label>
            )}
            <label className="field">
              Reason / applicable classification basis
              <textarea className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
          </div>
        </Modal>
      )}
    </div>
  )
}

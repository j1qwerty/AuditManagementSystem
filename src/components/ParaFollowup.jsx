import RecoveryLedger from './RecoveryLedger.jsx'
import ParaReply from './ParaReply.jsx'
import { useState } from 'react'
import { useData } from '../context/DataContext'
import { uid, fmtINR, fmtDateTime } from '../lib/utils'
import { Modal, SectionTitle } from './ui'
import { recordRecovery, submitComplianceResponse, COMPLIANCE_RESULTS } from '../lib/paraRules.js'
import { Plus } from 'lucide-react'

export function RecoveryPanel({ id }) {
  const { data, can, currentUser, guardedRecord, toast } = useData()
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)

  const finding = data.findings.find((f) => f.id === id)
  if (!finding) return null
  if (finding.lifecycleVersion === 1) return <RecoveryLedger id={id} />

  const items = finding.recoveries || []
  const save = async () => {
    if (busy) return
    setBusy(true)
    try {
      await guardedRecord(
        'findings',
        id,
        ['users', 'rolePermissions'],
        (old, rows) => recordRecovery(old, rows, currentUser.id, form),
        { logAction: 'Recorded recovery', logDetail: finding.title }
      )
      setForm(null)
      toast('Recovery recorded')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card para-panel">
      <div className="para-panel-head">
        <h4>Recovery records</h4>
        <span className="badge info num">{fmtINR(items.reduce((sum, r) => sum + r.amount, 0))}</span>
      </div>
      <div className="para-panel-body">
        <p className="small muted mb-2">
          Recorded recoveries: <strong className="num">{fmtINR(items.reduce((sum, r) => sum + r.amount, 0))}</strong>. Recovery does not automatically close an objection.
        </p>
        {items.length > 0 && (
          <div className="sub-item-list mb-2">
            {items.map((r) => (
              <div key={r.id} className="para-record">
                <div className="bold small num">{fmtINR(r.amount)} · <span className="mono">{r.reference}</span></div>
                <div className="muted tiny">{r.by} · {fmtDateTime(r.at)}</div>
                {r.note && <div className="small mt-1">{r.note}</div>}
              </div>
            ))}
          </div>
        )}
        {can('finding.close') && !['Closed', 'Resolved'].includes(finding.status) && (
          <button className="btn btn-primary btn-sm" onClick={() => setForm({ id: uid('rec'), amount: '', reference: '', note: '' })}>
            <Plus size={14} /> Record recovery
          </button>
        )}
      </div>

      {form && (
        <Modal
          open
          title="Record verified recovery"
          onClose={() => !busy && setForm(null)}
          footer={
            <>
              <button className="btn btn-secondary" disabled={busy} onClick={() => setForm(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={busy || Number(form.amount) <= 0 || !form.reference.trim()} onClick={save}>Record</button>
            </>
          }
        >
          <div className="flex-col" style={{ gap: 12 }}>
            <div className="field">
              <label htmlFor="recovery-amount">Amount recovered (₹)</label>
              <input id="recovery-amount" type="number" min="0.01" step="0.01" className="input" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} />
            </div>
            <div className="field">
              <label htmlFor="recovery-ref">Receipt / treasury reference</label>
              <input id="recovery-ref" className="input" value={form.reference} onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))} />
            </div>
            <div className="field">
              <label htmlFor="recovery-note">Remarks</label>
              <textarea id="recovery-note" className="textarea" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} />
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

export function ComplianceResponsePanel({ id }) {
  const { data, can, currentUser, guardedRecord, toast, notify } = useData()
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)

  const obs = data.observations.find((o) => o.id === id)
  if (!obs) return null
  if (obs.canonicalParaId) return <ParaReply id={obs.canonicalParaId} />

  const save = async () => {
    if (busy) return
    setBusy(true)
    try {
      await guardedRecord(
        'observations',
        id,
        ['users', 'rolePermissions', 'findings'],
        (old, rows) => submitComplianceResponse(old, rows, currentUser.id, form),
        { logAction: 'Submitted compliance response', logDetail: obs.title }
      )
      setForm(null)
      toast('Department response saved')
      await notify(
        data.users.filter((u) => u.role === 'cao' && u.id !== currentUser.id).map((u) => u.id),
        'Compliance',
        'Department response received — ' + obs.title,
        'Review the response in Compliance Tracking.',
        '#/compliance'
      )
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-3 mb-3">
      <SectionTitle>Department compliance responses</SectionTitle>
      {!(obs.departmentResponses || []).length ? (
        <p className="muted small mb-2">No response recorded yet.</p>
      ) : (
        <div className="sub-item-list mb-2">
          {(obs.departmentResponses || []).map((r, i) => (
            <div key={i} className="sub-item">
              <div className="muted tiny mb-1">{r.by} · {fmtDateTime(r.at)}</div>
              <p className="small mb-1" style={{ whiteSpace: 'pre-wrap' }}>{r.text}</p>
              {r.reference && <div className="tiny muted">Evidence reference: <span className="mono">{r.reference}</span></div>}
            </div>
          ))}
        </div>
      )}
      {obs.status !== 'Resolved' && can('observation.update') && ['admin', 'coordinator'].includes(currentUser.role) && (
        <button className="btn btn-secondary btn-sm" onClick={() => setForm({ text: '', reference: '' })}>
          Submit compliance response
        </button>
      )}
      {form && (
        <Modal
          open
          title="Department compliance response"
          onClose={() => !busy && setForm(null)}
          footer={
            <>
              <button className="btn btn-secondary" disabled={busy} onClick={() => setForm(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={busy || !form.text.trim()} onClick={save}>Submit</button>
            </>
          }
        >
          <div className="flex-col" style={{ gap: 12 }}>
            <div className="field">
              <label htmlFor="compliance-response">Action taken / response</label>
              <textarea id="compliance-response" className="textarea" rows={5} value={form.text} onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))} />
            </div>
            <div className="field">
              <label htmlFor="compliance-ref">Evidence / recovery receipt reference (optional)</label>
              <input id="compliance-ref" className="input" value={form.reference} onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))} />
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

export function ResolutionForm({ onResolve }) {
  const [result, setResult] = useState('')
  const [note, setNote] = useState('')
  const [reference, setReference] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (busy) return
    setBusy(true)
    try {
      await onResolve({ result, note, reference })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex-col mt-2" style={{ gap: 12 }}>
      <div className="field">
        <label htmlFor="resolution-result">Verified compliance position</label>
        <select id="resolution-result" className="select" value={result} onChange={(e) => setResult(e.target.value)}>
          <option value="">Select assessment</option>
          {COMPLIANCE_RESULTS.map((v) => <option key={v}>{v}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="resolution-note">Resolution remarks</label>
        <textarea id="resolution-note" className="textarea" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="resolution-ref">Committee decision / evidence reference (optional)</label>
        <input id="resolution-ref" className="input" value={reference} onChange={(e) => setReference(e.target.value)} />
      </div>
      <p className="muted small mb-0">
        Administrative closure and verified compliance are separate. Use the actual assessed position.
      </p>
      <div>
        <button className="btn btn-primary" disabled={busy || !result || !note.trim()} onClick={submit}>
          Confirm resolution
        </button>
      </div>
    </div>
  )
}

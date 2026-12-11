import { useState } from 'react'
import { useData } from '../context/DataContext.jsx'
import { Modal, FilePreviewModal } from './ui.jsx'
import { uid, fmtINR, fmtDate } from '../lib/utils.js'
import { officeRecipient } from '../lib/requestRules.js'
import { recoveryCommand, recoveryTotals } from '../lib/recoveryRules.js'
import { validateAttachment } from '../lib/documentRules.js'
import { FileText, ExternalLink } from 'lucide-react'

export default function RecoveryLedger({ id }) {
  const { data, currentUser, can, guardedRecord, readFile, toast } = useData()
  const f = data.findings.find((x) => x.id === id)
  const [form, setForm] = useState(null)
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(null)

  if (!f?.issuedAt) {
    return (
      <div className="para-panel para-panel-muted">
        <h4>Recovery ledger</h4>
        <p className="small muted mb-0">Recovery ledger opens after official issue.</p>
      </div>
    )
  }

  const a = data.audits.find((x) => x.id === f.auditId)
  const office = (f.recipientIds || []).includes(currentUser.id) && officeRecipient(currentUser, a || {}, data) && can('finding.respond')
  const reviewer = currentUser.role !== 'coordinator' && (can('finding.close') || can('audit.finalise'))
  const tot = recoveryTotals(f)
  const open = !['Disposed', 'Closed', 'Resolved'].includes(f.status)
  const ledger = f.recoveryLedger || []
  const money = (n) => (n === null ? 'Not confirmed' : fmtINR(n / 100))

  const start = (action, extra = {}) => {
    setForm({
      action,
      id: uid('recovery'),
      reason: '',
      amount: '',
      reference: '',
      category: 'Recoverable loss',
      receiptTotal: '',
      head: '',
      date: '',
      ...extra
    })
    setFiles([])
  }

  const input = (key, label, type = 'text') => (
    <label className="field">
      {label}
      <input className="input" type={type} value={form[key]} onChange={(e) => setForm((o) => ({ ...o, [key]: e.target.value }))} />
    </label>
  )

  const save = async () => {
    setBusy(true)
    try {
      const docs = files.map((blob) => {
        validateAttachment(blob, 20)
        return { id: uid('receipt'), blob, name: blob.name }
      })
      await guardedRecord(
        'findings',
        id,
        ['audits', 'departments', 'files'],
        (old, rows, write, actor) => {
          const next = recoveryCommand(
            old,
            { ...form, revision: f.revision, files: docs.map(({ id: fid, name }) => ({ id: fid, name })) },
            rows,
            actor
          )
          docs.forEach((d) => write('files', d))
          return next
        },
        { logAction: 'Recovery ' + form.action, logDetail: f.title, logRemarks: form.reason }
      )
      setForm(null)
      toast('Recovery ledger updated')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card para-panel recovery-panel">
      <div className="para-panel-head">
        <div>
          <h4>Recovery ledger</h4>
          <div className="small muted">Track confirmed amounts and supporting receipts</div>
        </div>
        <span className="badge purple">{f.recoveryCategory || 'Classification pending'}</span>
      </div>
      <div className="para-panel-body">
        <div className="recovery-involved">
          <span>Amount involved</span>
          <strong className="num">{fmtINR(f.amountInvolved || 0)}</strong>
        </div>
        <div className="recovery-totals">
          {[
            ['Confirmed recoverable', tot.confirmed, 'primary'],
            ['Verified', tot.verified, 'success'],
            ['Pending', tot.pending, 'warning'],
            ['Outstanding', tot.balance, 'danger']
          ].map(([k, n, tone]) => (
            <div key={k} className={'recovery-total recovery-' + tone}>
              <span>{k}</span>
              <strong className="num">{money(n)}</strong>
            </div>
          ))}
        </div>
        <p className="small muted">
          Waived / adjusted: <b className="num">{money(tot.adjusted)}</b>. Recovery does not dispose of a para.
        </p>
        {open && (
          <div className="para-actions">
            {reviewer && (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => start('confirm', { amount: tot.confirmed === null ? '' : String(tot.confirmed / 100) })}
              >
                Confirm recoverable amount
              </button>
            )}
            {office && tot.balance > tot.pending && (
              <button className="btn btn-primary btn-sm" onClick={() => start('submit')}>
                Submit receipt allocation
              </button>
            )}
            {reviewer && tot.balance > tot.pending && (
              <button className="btn btn-soft btn-sm" onClick={() => start('adjust')}>
                Record authorized adjustment
              </button>
            )}
          </div>
        )}
        <div className="para-records">
          <div className="flex-between wrap">
            <h4>Receipt and adjustment history</h4>
            <span className="small muted num">{ledger.length} records</span>
          </div>
          {!ledger.length && <div className="para-empty">No recovery transactions recorded.</div>}
          {ledger.map((r) => {
            const reversed = ledger.some((x) => x.reverses === r.id)
            return (
              <article className="para-record" key={r.id}>
                <div className="flex-between wrap">
                  <div>
                    <span className="small muted">{r.kind}</span>
                    <div className="para-record-amount num">{money(r.amountPaise)}</div>
                  </div>
                  <span className={'badge ' + (reversed || r.state === 'Rejected' ? 'danger' : r.state === 'Verified' ? 'success' : r.state === 'Pending' ? 'warning' : 'purple')}>
                    {reversed ? 'Reversed' : r.state || 'Recorded'}
                  </span>
                </div>
                <dl className="para-record-meta">
                  <div><dt>Reference</dt><dd className="mono">{r.reference || '—'}</dd></div>
                  <div><dt>Accounting head</dt><dd>{r.head || '—'}</dd></div>
                  <div><dt>Date</dt><dd>{r.date ? fmtDate(r.date) : '—'}</dd></div>
                </dl>
                {(r.reason || r.verificationReason) && (
                  <p className="para-record-note">{[r.reason, r.verificationReason].filter(Boolean).join(' · ')}</p>
                )}
                {!!r.files?.length && (
                  <div className="para-attachments">
                    {r.files.map((x) => (
                      <button type="button" className="btn btn-soft btn-sm para-file" key={x.id} title={'Preview ' + x.name} onClick={() => setPreview(x)}>
                        <FileText size={13} aria-hidden="true" />
                        <span>{x.name}</span>
                        <ExternalLink size={12} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
                {reviewer && open && r.kind === 'Receipt' && r.state === 'Pending' && (
                  <div className="para-actions para-record-actions">
                    <button className="btn btn-success btn-sm" onClick={() => start('verify', { id: r.id })}>Verify</button>
                    <button className="btn btn-danger-soft btn-sm" onClick={() => start('reject', { id: r.id })}>Reject</button>
                  </div>
                )}
                {reviewer && open && r.kind === 'Receipt' && r.state === 'Verified' && !reversed && (
                  <div className="para-actions para-record-actions">
                    <button className="btn btn-danger-soft btn-sm" onClick={() => start('reverse', { targetId: r.id })}>Reverse receipt</button>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </div>

      {form && (
        <Modal
          open
          title={
            {
              confirm: 'Confirm recoverable amount',
              submit: 'Submit receipt allocation',
              adjust: 'Record authorized adjustment',
              verify: 'Verify receipt',
              reject: 'Reject receipt',
              reverse: 'Reverse receipt'
            }[form.action] || 'Recovery ledger action'
          }
          onClose={() => !busy && setForm(null)}
          footer={
            <>
              <button className="btn btn-secondary" disabled={busy} onClick={() => setForm(null)}>Cancel</button>
              <button
                className={'btn ' + (['reject', 'reverse'].includes(form.action) ? 'btn-danger' : form.action === 'verify' ? 'btn-success' : 'btn-primary')}
                disabled={busy || !form.reason.trim()}
                onClick={save}
              >
                Confirm
              </button>
            </>
          }
        >
          <div className="para-form">
            {form.action === 'confirm' && (
              <label className="field">
                Recovery classification
                <select className="select" value={form.category} onChange={(e) => setForm((o) => ({ ...o, category: e.target.value }))}>
                  {['Recoverable loss', 'Irregularity', 'Savings', 'No recovery'].map((x) => <option key={x}>{x}</option>)}
                </select>
              </label>
            )}
            {['confirm', 'submit', 'adjust'].includes(form.action) && input('amount', 'Amount (₹)')}
            {['confirm', 'submit', 'adjust', 'reverse'].includes(form.action) && input('reference', 'Order / treasury receipt reference')}
            {form.action === 'submit' && (
              <>
                {input('receiptTotal', 'Total receipt amount (₹)')}
                {input('head', 'Accounting head')}
                {input('date', 'Receipt date', 'date')}
                <label className="field">
                  Receipt attachment
                  <input className="input para-file-input" type="file" multiple onChange={(e) => setFiles([...e.target.files])} />
                </label>
              </>
            )}
            <label className="field">
              Reason / verification remarks
              <textarea className="textarea" value={form.reason} onChange={(e) => setForm((o) => ({ ...o, reason: e.target.value }))} />
            </label>
          </div>
        </Modal>
      )}

      {preview && <FilePreviewModal open fileId={preview.id} name={preview.name} readFile={readFile} onClose={() => setPreview(null)} />}
    </section>
  )
}

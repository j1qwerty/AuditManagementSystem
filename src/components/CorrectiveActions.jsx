import { useState } from 'react'
import { useData } from '../context/DataContext.jsx'
import { Modal, Badge } from './ui.jsx'
import { uid, fmtDate } from '../lib/utils.js'
import { correctiveActionCommand } from '../lib/correctiveActionRules.js'
import { Plus, CheckCircle2 } from 'lucide-react'

export default function CorrectiveActions({ id }) {
  const { data, currentUser, can, guardedRecord, toast } = useData()
  const f = data.findings.find((x) => x.id === id)
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)

  if (!f || f.lifecycleVersion !== 1 || !f.issuedAt) return null

  const tasks = f.correctiveActions || []
  const reply = (f.replyVersions || []).at(-1)
  const editable = currentUser.role !== 'coordinator' && can('finding.close') && !['Disposed', 'Closed', 'Resolved'].includes(f.status)
  const verified = reply?.verifiedAt && ['Compliant', 'Partially Compliant'].includes(reply.state)

  const input = (key, label, type = 'text') => (
    <label className="field">
      {label}
      <input aria-label={label} className="input" type={type} value={form[key] || ''} onChange={(e) => setForm((x) => ({ ...x, [key]: e.target.value }))} />
    </label>
  )

  const save = async () => {
    if (busy) return
    setBusy(true)
    try {
      await guardedRecord(
        'findings',
        id,
        ['audits', 'departments'],
        (old, rows, write, actor) => correctiveActionCommand(old, { ...form, revision: f.revision || 0 }, rows, actor),
        { logAction: 'Corrective action ' + form.action, logDetail: f.title, logRemarks: form.reason }
      )
      toast('Corrective action recorded')
      setForm(null)
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card para-panel">
      <div className="para-panel-head">
        <h4>Corrective actions on this para</h4>
        <span className="small muted num">{tasks.filter((t) => t.state === 'Open').length} open</span>
      </div>
      <div className="para-panel-body">
        <p className="small muted mb-2">
          One official reply and verification workflow. Individual task verification does not settle the objection.
        </p>
        {!tasks.length ? (
          <p className="small muted mb-2">No individual actions recorded.</p>
        ) : (
          <div className="sub-item-list mb-2">
            {tasks.map((t) => (
              <div className="para-record" key={t.id}>
                <div className="flex-between wrap mb-1">
                  <b className="small">{t.title}</b>
                  <Badge kind={t.state}>{t.state}</Badge>
                </div>
                <p className="small muted mb-1">
                  Responsible: {t.owner || 'Not recorded'} · Due: {t.dueDate ? fmtDate(t.dueDate) : 'Not set'}
                </p>
                {t.verifiedReplyVersion && (
                  <p className="small mb-1">
                    Verified against reply v{t.verifiedReplyVersion}: {t.verificationNote}
                  </p>
                )}
                {editable && verified && t.state === 'Open' && (
                  <button
                    className="btn btn-secondary btn-sm mt-1"
                    onClick={() => setForm({ action: 'verify', id: t.id, replyVersion: reply.version, reason: '' })}
                  >
                    <CheckCircle2 size={13} /> Verify corrective action
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {editable && (
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setForm({ action: 'add', id: uid('task'), title: '', owner: '', dueDate: '' })}
          >
            <Plus size={14} /> Add corrective action
          </button>
        )}
      </div>

      {form && (
        <Modal
          open
          title={form.action === 'add' ? 'Add corrective action' : 'Verify corrective action'}
          onClose={() => !busy && setForm(null)}
          footer={
            <>
              <button className="btn btn-secondary" disabled={busy} onClick={() => setForm(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={busy} onClick={save}>Save action</button>
            </>
          }
        >
          <div className="flex-col" style={{ gap: 12 }}>
            {form.action === 'add' ? (
              <>
                {input('title', 'Required action')}
                {input('owner', 'Responsible officer')}
                {input('dueDate', 'Action deadline', 'date')}
              </>
            ) : (
              <>
                <p className="small bold mb-0">Official reply version {form.replyVersion}</p>
                {input('reason', 'Verification remarks')}
              </>
            )}
          </div>
        </Modal>
      )}
    </section>
  )
}

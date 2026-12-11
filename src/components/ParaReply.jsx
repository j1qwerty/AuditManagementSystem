import CorrectiveActions from './CorrectiveActions.jsx'
import { useState } from 'react'
import { useData } from '../context/DataContext.jsx'
import { Modal, FilePreviewModal } from './ui.jsx'
import { replyCommand } from '../lib/replyRules.js'
import { officeRecipient } from '../lib/requestRules.js'
import { uid, fmtDate } from '../lib/utils.js'
import { downloadEvidence } from '../lib/evidenceFiles.js'
import { validateAttachment } from '../lib/documentRules.js'
import { Eye, Download } from 'lucide-react'

export default function ParaReply({ id }) {
  const { data, currentUser, can, guardedRecord, readFile, toast } = useData()
  const f = data.findings.find((x) => x.id === id)
  const [action, setAction] = useState(null)
  const [form, setForm] = useState({})
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(null)

  if (!f || f.lifecycleVersion !== 1 || !f.issuedAt) return null

  const a = data.audits.find((x) => x.id === f.auditId)
  const office = (f.recipientIds || []).includes(currentUser.id) && officeRecipient(currentUser, a || {}, data) && can('finding.respond')
  const reviewer = currentUser.role !== 'coordinator' && can('finding.close')
  const versions = f.replyVersions || []
  const last = versions.at(-1)
  const open = !['Disposed', 'Closed', 'Resolved'].includes(f.status)

  const begin = (x) => {
    setAction(x)
    setForm({ text: '', reason: '', reference: '', owner: '', actionDue: '', dueDate: '', result: '', nil: false })
    setFiles([])
  }

  const save = async () => {
    setBusy(true)
    try {
      const documents = files.map((blob) => {
        validateAttachment(blob, 20)
        return { id: uid('reply'), name: blob.name, blob }
      })
      await guardedRecord(
        'findings',
        f.id,
        ['audits', 'departments', 'files'],
        (old, rows, write, actor) => {
          const next = replyCommand(old, { ...form, action, revision: f.revision, files: documents.map(({ id: fid, name }) => ({ id: fid, name })) }, rows, actor)
          documents.forEach((d) => write('files', d))
          return next
        },
        {
          logAction: 'Para ' + action,
          logDetail: f.title,
          logRemarks: form.reason,
          notifications: (next, old, rows) => [
            {
              userIds: action === 'draft' ? [] : office ? [next.raisedBy, ...rows.users.filter((u) => u.role === 'cao').map((u) => u.id)] : next.recipientIds,
              type: 'Finding',
              title: 'Para follow-up: ' + next.officialNumber,
              body: next.paraState,
              link: '#/audit/' + next.auditId + '?tab=findings'
            }
          ]
        }
      )
      setAction(null)
      toast('Para action recorded')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const input = (k, label, type = 'text') => (
    <label className="field">
      {label}
      <input className="input" type={type} value={form[k] || ''} onChange={(e) => setForm((o) => ({ ...o, [k]: e.target.value }))} />
    </label>
  )

  return (
    <>
      <section className="card para-panel">
        <div className="para-panel-head">
          <h4>Official para response</h4>
          <span className="badge purple">{f.complianceStatus || 'Pending'}</span>
        </div>
        <div className="para-panel-body">
          <div className="para-status-line">
            <span className="bold small">{f.paraState || 'Awaiting reply'}</span>
            <span className="small muted">Due {fmtDate(f.dueDate)}</span>
          </div>
          {!versions.length && <div className="para-empty">No official replies recorded yet.</div>}
          {versions.map((r) => (
            <div className="para-record" key={r.version}>
              <div className="flex-between wrap mb-1">
                <b>Reply {r.version}</b>
                <span className={'badge ' + (r.state === 'Compliant' ? 'success' : r.state === 'Submitted' ? 'info' : 'neutral')}>{r.state}</span>
              </div>
              <p className="small mb-1">{r.nil ? 'Nil response: ' + r.reason : r.text}</p>
              <p className="small muted mb-0">
                {[r.reference, r.owner, r.actionDue ? fmtDate(r.actionDue) : '', r.reviewReason].filter(Boolean).join(' · ')}
              </p>
              {(r.files || []).map((v) => (
                <div className="para-attachments mt-2" key={v.id}>
                  <span className="para-attachment-name">{v.name}</span>
                  <button className="btn btn-soft btn-sm" onClick={() => setPreview(v)}>
                    <Eye size={13} /> Preview
                  </button>
                  <button
                    className="btn btn-soft btn-sm"
                    onClick={async () => {
                      try {
                        await downloadEvidence(await readFile(v.id), v.name)
                      } catch (e) {
                        toast(e.message, 'error')
                      }
                    }}
                  >
                    <Download size={13} /> Download
                  </button>
                </div>
              ))}
            </div>
          ))}
          {f.extensionRequest && (
            <div className="sub-item small mt-2">
              <strong>Extension:</strong> {f.extensionRequest.state} · {fmtDate(f.extensionRequest.date)} · {f.extensionRequest.reason}
            </div>
          )}
          {open && (
            <div className="para-actions">
              {office && (!last || !['Draft', 'Submitted'].includes(last.state)) && (
                <button className="btn btn-primary btn-sm" onClick={() => begin('draft')}>Prepare reply</button>
              )}
              {office && last?.state === 'Draft' && (
                <button className="btn btn-primary btn-sm" onClick={() => begin('submit')}>Approve and submit office reply</button>
              )}
              {office && (
                <button className="btn btn-soft btn-sm" onClick={() => begin('requestExtension')}>Request extension</button>
              )}
              {reviewer && last?.state === 'Submitted' && (
                <button className="btn btn-success btn-sm" onClick={() => begin('verify')}>Verify reply</button>
              )}
              {reviewer && f.extensionRequest?.state === 'Pending' &&
                ['grantExtension', 'denyExtension'].map((x) => (
                  <button
                    className={'btn btn-sm ' + (x === 'denyExtension' ? 'btn-danger-soft' : 'btn-success')}
                    key={x}
                    onClick={() => begin(x)}
                  >
                    {x === 'grantExtension' ? 'Grant extension' : 'Deny extension'}
                  </button>
                ))}
              {reviewer && new Date().toISOString().slice(0, 10) > f.dueDate && (!last || last.state === 'Draft') && (
                <button className="btn btn-soft btn-sm" onClick={() => begin('nonResponse')}>Record non-response</button>
              )}
            </div>
          )}
        </div>

        {action && (
          <Modal
            open
            title="Official para follow-up"
            onClose={() => !busy && setAction(null)}
            footer={
              <>
                <button className="btn btn-secondary" disabled={busy} onClick={() => setAction(null)}>Cancel</button>
                <button className="btn btn-primary" disabled={busy} onClick={save}>Confirm</button>
              </>
            }
          >
            <div className="para-form">
              {action === 'draft' && (
                <>
                  <label className="checkbox-row">
                    <input type="checkbox" checked={form.nil} onChange={(e) => setForm((o) => ({ ...o, nil: e.target.checked }))} />
                    Nil response
                  </label>
                  <label className="field">
                    Reply / corrective action
                    <textarea className="textarea" value={form.text} onChange={(e) => setForm((o) => ({ ...o, text: e.target.value }))} />
                  </label>
                  {input('owner', 'Corrective-action owner')}
                  {input('actionDue', 'Action due date', 'date')}
                  <label className="field">
                    Supporting attachments
                    <input className="input para-file-input" type="file" multiple onChange={(e) => setFiles([...e.target.files])} />
                  </label>
                </>
              )}
              {['draft', 'submit'].includes(action) && input('reference', action === 'submit' ? 'Office approval reference' : 'Reply / receipt reference')}
              {action === 'verify' && (
                <label className="field">
                  Compliance assessment
                  <select className="select" value={form.result} onChange={(e) => setForm((o) => ({ ...o, result: e.target.value }))}>
                    <option value="">Assessment</option>
                    {['Compliant', 'Partially Compliant', 'Non-Compliant', 'Returned'].map((x) => <option key={x}>{x}</option>)}
                  </select>
                </label>
              )}
              {action === 'requestExtension' && input('dueDate', 'Requested date', 'date')}
              <label className="field">
                Reason / remarks
                <textarea className="textarea" value={form.reason} onChange={(e) => setForm((o) => ({ ...o, reason: e.target.value }))} />
              </label>
            </div>
          </Modal>
        )}

        {preview && <FilePreviewModal open fileId={preview.id} name={preview.name} readFile={readFile} onClose={() => setPreview(null)} />}
      </section>
      <CorrectiveActions id={id} />
    </>
  )
}

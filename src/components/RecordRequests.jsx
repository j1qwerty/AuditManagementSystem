import WordRecordButton from './WordRecordButton.jsx'
import { requisitionWord } from '../lib/supportingDocuments.js'
import { useState } from 'react'
import { useData } from '../context/DataContext'
import { Modal, Badge, FilePreviewModal, Empty } from './ui'
import { getQuery } from '../lib/router'
import { uid, fmtDate, fmtDateTime } from '../lib/utils'
import config from '../lib/config'
import { validateAttachment } from '../lib/documentRules'
import { officeRecipient, requestCommand } from '../lib/requestRules'
import { downloadEvidence } from '../lib/evidenceFiles'
import { Plus, FileText, Eye, Download } from 'lucide-react'

export default function RecordRequests({ audit }) {
  const { data, currentUser, can, guardedRecord, toast, readFile } = useData()
  const [form, setForm] = useState(null)
  const [decision, setDecision] = useState(null)
  const [remarks, setRemarks] = useState('')
  const [deadline, setDeadline] = useState('')
  const [blobs, setBlobs] = useState([])
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(null)

  const requests = data.recordRequests.filter((r) => r.auditId === audit.id)
  const lead = currentUser.id === audit.leadAuditorId || ['admin', 'cao'].includes(currentUser.role)
  const auditor = currentUser.role !== 'coordinator'
  const recipients = data.users.filter((u) => officeRecipient(u, audit, data))

  const run = async (cmd) => {
    setBusy(true)
    try {
      const files = (cmd.action === 'supply' ? blobs : []).map((blob) => {
        validateAttachment(blob, config.maxUploadMb)
        return { id: uid('request-file'), name: blob.name, blob }
      })
      await guardedRecord(
        'recordRequests',
        cmd.id,
        ['audits', 'departments', 'files'],
        (old, rows, write, actor) => {
          const next = requestCommand(old, { ...cmd, files }, rows, actor)
          files.forEach((file) => write('files', file))
          return next
        },
        {
          logAction: 'Record request ' + cmd.action,
          logDetail: audit.code,
          logRemarks: cmd.remarks,
          notifications: ['dispatch', 'submit', 'correct', 'extend'].includes(cmd.action)
            ? (next) => [
                {
                  userIds: cmd.action === 'submit'
                    ? [(data.audits.find((a) => a.id === next.auditId) || audit).leadAuditorId]
                    : next.recipientIds,
                  type: 'Assignment',
                  title: 'Record request · ' + audit.code,
                  body: cmd.action,
                  link: '#/audit/' + audit.id + '?tab=requests&request=' + encodeURIComponent(next.id)
                }
              ]
            : undefined
        }
      )
      setForm(null)
      setDecision(null)
      setRemarks('')
      setBlobs([])
      toast('Request ' + cmd.action + ' recorded')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const choose = (r, action, item) => {
    setDecision({ r, action, item })
    setRemarks('')
    setBlobs([])
    setDeadline(r.deadline)
  }

  return (
    <div className="flex-col" style={{ gap: 14 }}>
      <div className="card">
        <div className="card-head">
          <div>
            <h3>Record Requisitions</h3>
            <span className="hint">Prepare, dispatch, supply and verify records item by item</span>
          </div>
          {lead && auditor && can('audit.execute') && (
            <button
              className="btn btn-primary btn-sm"
              disabled={!audit.unitId}
              onClick={() =>
                setForm({
                  id: uid('request'),
                  revision: 0,
                  auditId: audit.id,
                  period: audit.auditPeriod || '',
                  deadline: '',
                  authority: '',
                  recipientIds: [],
                  itemsText: (audit.manualSnapshot?.checkpoints || []).join('\n')
                })
              }
            >
              <Plus size={14} /> Draft request
            </button>
          )}
        </div>
        <div className="card-pad">
          <p className="small muted mb-0">
            Receipt versions are retained for audit trail integrity. Suggested checkpoints do not automatically issue requests.
          </p>
          {!audit.unitId && (
            <div className="callout mt-2">
              Select a registered office during planning before issuing record requisitions.
            </div>
          )}
        </div>
      </div>

      {requests.map((r) => {
        const isOverdue = r.deadline < new Date().toISOString().slice(0, 10) && !['Complete', 'Draft'].includes(r.status)
        const highlighted = getQuery().get('request') === r.id
        return (
          <div
            className="card"
            key={r.id}
            style={highlighted ? { outline: '2px solid var(--primary)' } : undefined}
          >
            <div className="card-head">
              <div>
                <h3>{r.authority} · {r.period}</h3>
                <span className="hint">
                  Deadline {fmtDate(r.deadline)}
                  {isOverdue ? ' · Overdue' : ''}
                </span>
              </div>
              <div className="flex" style={{ gap: 6 }}>
                {isOverdue && <span className="badge danger">Overdue</span>}
                <Badge kind={r.status}>{r.status}</Badge>
              </div>
            </div>
            <div className="card-pad">
              <div className="sub-item-list">
                {r.items.map((i) => (
                  <div className="sub-item" key={i.id}>
                    <div className="flex-between wrap" style={{ gap: 8 }}>
                      <strong className="small">{i.name}</strong>
                      <Badge kind={i.status}>{i.status}</Badge>
                    </div>

                    {i.receipts
                      .filter((v) => !auditor || v.submittedAt)
                      .map((v) => (
                        <div key={v.version} className="sub-item-white mt-2">
                          <div className="small">
                            <strong>Receipt v{v.version}</strong> · {v.submittedAt ? 'Submitted' : 'Draft'}
                            {v.remarks ? ` · ${v.remarks}` : ''}
                          </div>
                          {v.fileIds.length > 0 && (
                            <div className="action-row mt-1">
                              {v.fileIds.map((id, n) => (
                                <span key={id} className="inline-flex" style={{ gap: 4 }}>
                                  <button className="btn btn-secondary btn-sm" onClick={() => setPreview({ fileId: id, name: v.names[n] })}>
                                    <Eye size={13} /> {v.names[n]} · Preview
                                  </button>
                                  <button
                                    className="btn btn-secondary btn-sm"
                                    onClick={async () => {
                                      try {
                                        await downloadEvidence(await readFile(id), v.names[n])
                                      } catch (e) {
                                        toast(e.message, 'error')
                                      }
                                    }}
                                  >
                                    <Download size={13} /> Download
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}

                    {i.reviewRemarks && (
                      <div className="small muted mt-1">
                        <strong>Review:</strong> {i.reviewRemarks}
                      </div>
                    )}

                    <div className="action-row mt-2">
                      {!auditor && r.recipientIds.includes(currentUser.id) && ['Open', 'Partially supplied'].includes(r.status) && ['Pending', 'Deficient', 'Draft reply'].includes(i.status) && (
                        <button className="btn btn-secondary btn-sm" onClick={() => choose(r, 'supply', i)}>Prepare receipt</button>
                      )}
                      {!auditor && i.status === 'Draft reply' && i.receipts.at(-1)?.by === currentUser.id && (
                        <button className="btn btn-primary btn-sm" onClick={() => run({ id: r.id, revision: r.revision, action: 'submit', itemId: i.id })}>Submit receipt</button>
                      )}
                      {auditor && can('audit.execute') && i.status === 'Supplied' && (
                        <>
                          <button className="btn btn-primary btn-sm" onClick={() => choose(r, 'accept', i)}>Accept</button>
                          <button className="btn btn-secondary btn-sm" onClick={() => choose(r, 'correct', i)}>Request correction</button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="action-row mt-3">
                {lead && auditor && r.status === 'Draft' && (
                  <>
                    <button className="btn btn-secondary btn-sm" onClick={() => setForm({ ...r, itemsText: r.items.map((i) => i.name).join('\n') })}>Edit draft</button>
                    <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => run({ id: r.id, revision: r.revision, action: 'dispatch' })}>Dispatch</button>
                  </>
                )}
                {lead && auditor && ['Open', 'Partially supplied'].includes(r.status) && (
                  <button className="btn btn-secondary btn-sm" onClick={() => choose(r, 'extend')}>Extend deadline</button>
                )}
                <WordRecordButton title={audit.code + ' requisition ' + r.id} blocks={() => requisitionWord(audit, r)} label="Requisition Word (.docx)" />
              </div>

              <details className="mt-3">
                <summary className="small muted" style={{ cursor: 'pointer' }}>Request history ({r.history.length})</summary>
                <div className="timeline mt-2">
                  {r.history.map((h, n) => (
                    <div className="tl-item" key={n}>
                      <span className="tl-dot" />
                      <div className="tl-title">{h.action}</div>
                      <div className="tl-meta">{fmtDateTime(h.at)}{h.remarks ? ` · ${h.remarks}` : ''}</div>
                    </div>
                  ))}
                </div>
              </details>
            </div>
          </div>
        )
      })}

      {!requests.length && (
        <div className="card">
          <Empty icon={<FileText size={20} />} title="No visible record requests" sub="Draft a requisition to request files and registers from the audited office." />
        </div>
      )}

      {form && (
        <Modal
          open
          title="Draft record requisition"
          size="lg"
          onClose={() => !busy && setForm(null)}
          footer={
            <>
              <button className="btn btn-secondary" disabled={busy} onClick={() => setForm(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={busy} onClick={() => run({ ...form, action: 'save' })}>Save draft</button>
            </>
          }
        >
          <div className="form-grid">
            {[
              ['period', 'Record period', 'text'],
              ['deadline', 'Deadline', 'date'],
              ['authority', 'Order / authority', 'text']
            ].map(([k, l, t]) => (
              <div className="field" key={k}>
                <label>{l}</label>
                <input className="input" type={t} value={form[k]} onChange={(e) => setForm((x) => ({ ...x, [k]: e.target.value }))} />
              </div>
            ))}
            <div className="field">
              <label>Authorized office recipients</label>
              <select
                className="select"
                multiple
                value={form.recipientIds}
                onChange={(e) => setForm((x) => ({ ...x, recipientIds: Array.from(e.target.selectedOptions, (o) => o.value) }))}
              >
                {recipients.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
              {!recipients.length && (
                <span className="help">No active coordinator explicitly linked to this office. Verify the posting / appointment first.</span>
              )}
            </div>
            <div className="field span-all">
              <label>Requested records (one per line)</label>
              <textarea className="textarea" rows={6} value={form.itemsText} onChange={(e) => setForm((x) => ({ ...x, itemsText: e.target.value }))} />
            </div>
          </div>
        </Modal>
      )}

      {preview && <FilePreviewModal open fileId={preview.fileId} name={preview.name} readFile={readFile} onClose={() => setPreview(null)} />}

      {decision && (
        <Modal
          open
          title={decision.action === 'supply' ? 'Prepare receipt' : decision.action === 'extend' ? 'Extend deadline' : 'Verify receipt'}
          onClose={() => !busy && setDecision(null)}
          footer={
            <>
              <button className="btn btn-secondary" disabled={busy} onClick={() => setDecision(null)}>Cancel</button>
              <button
                className="btn btn-primary"
                disabled={busy}
                onClick={() => run({ id: decision.r.id, revision: decision.r.revision, action: decision.action, itemId: decision.item?.id, remarks, deadline })}
              >
                Save decision
              </button>
            </>
          }
        >
          <div className="flex-col" style={{ gap: 12 }}>
            {decision.action === 'extend' && (
              <div className="field">
                <label>New deadline</label>
                <input type="date" className="input" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
              </div>
            )}
            <div className="field">
              <label>Remarks / correction reason</label>
              <textarea className="textarea wide" placeholder="Remarks / correction reason" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
            </div>
            {decision.action === 'supply' && (
              <div className="field">
                <label>Supporting files</label>
                <input type="file" className="input" multiple onChange={(e) => setBlobs(Array.from(e.target.files))} />
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}

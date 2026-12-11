import { useState } from 'react'
import { useData } from '../context/DataContext.jsx'
import { Modal, FilePreviewModal, Badge } from './ui.jsx'
import { officeRecipient } from '../lib/requestRules.js'
import { shareCommand } from '../lib/evidenceShareRules.js'
import { evidenceAttachments, evidenceVersions, downloadEvidence } from '../lib/evidenceFiles.js'
import { uid, fmtDate } from '../lib/utils.js'
import { Share2, Eye, Download } from 'lucide-react'

export default function EvidenceShares({ audit, evidence }) {
  const { data, can, guardedRecord, toast } = useData()
  const [open, setOpen] = useState(false)
  const [recipient, setRecipient] = useState('')
  const [ids, setIds] = useState([])
  const [reason, setReason] = useState('')
  const [revoke, setRevoke] = useState(null)
  const [busy, setBusy] = useState(false)

  const recipients = data.users.filter((u) => officeRecipient(u, audit, data))
  const versions = evidenceAttachments(evidence).flatMap(evidenceVersions).filter((v) => v.fileId && !v.missing)
  const shares = (audit.evidenceShares || []).filter((s) => s.evidenceId === evidence.id)

  if (!can('document.share')) return null

  const save = async () => {
    setBusy(true)
    try {
      const cmd = revoke
        ? { action: 'revoke', id: revoke.id, reason }
        : { action: 'share', id: uid('share'), evidenceId: evidence.id, recipientId: recipient, fileIds: ids, reason }
      await guardedRecord(
        'audits',
        audit.id,
        ['departments', 'files'],
        (old, rows, write, actor) => shareCommand(old, cmd, rows, actor),
        {
          actions: ['document.share'],
          logAction: revoke ? 'Revoked evidence share' : 'Shared evidence versions',
          logDetail: audit.code,
          logRemarks: reason,
          notifications: () => [
            {
              userIds: [revoke?.recipientId || recipient],
              type: 'Review',
              title: revoke ? 'Evidence access revoked' : 'Evidence shared with your office',
              body: audit.code,
              link: '#/audit/' + audit.id + '?tab=requests'
            }
          ]
        }
      )
      setOpen(false)
      toast('Evidence access updated')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="small mt-2">
      {evidence.classification === 'Office-shareable' && (
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => { setRevoke(null); setReason(''); setRecipient(''); setIds([]); setOpen(true) }}
        >
          <Share2 size={13} /> Share versions
        </button>
      )}
      {shares.length > 0 && (
        <div className="sub-item-list mt-2">
          {shares.map((s) => (
            <div key={s.id} className="sub-item flex-between" style={{ gap: 8 }}>
              <div>
                <span className="bold small">{data.users.find((u) => u.id === s.recipientId)?.name || s.recipientId}</span>
                <span className="muted tiny" style={{ marginLeft: 8 }}>{s.fileIds.length} version(s)</span>
              </div>
              <div className="flex" style={{ gap: 6 }}>
                <Badge kind={s.revokedAt ? 'Inactive' : 'Active'}>{s.revokedAt ? 'Revoked' : 'Shared'}</Badge>
                {!s.revokedAt && (
                  <button className="btn btn-secondary btn-sm" onClick={() => { setRevoke(s); setReason(''); setOpen(true) }}>
                    Revoke
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {open && (
        <Modal
          open
          title={revoke ? 'Revoke evidence access' : 'Share selected evidence versions'}
          onClose={() => !busy && setOpen(false)}
          footer={
            <>
              <button className="btn btn-secondary" disabled={busy} onClick={() => setOpen(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                disabled={busy || !reason.trim() || (!revoke && (!recipient || !ids.length))}
                onClick={save}
              >
                Confirm
              </button>
            </>
          }
        >
          <div className="flex-col" style={{ gap: 12 }}>
            {!revoke && (
              <>
                <div className="field">
                  <label>Office recipient</label>
                  <select className="select" value={recipient} onChange={(e) => setRecipient(e.target.value)}>
                    <option value="">Select</option>
                    {recipients.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
                <p className="small muted mb-0">
                  Only selected document versions are disclosed. Internal notes and coordinates are excluded.
                </p>
                <div className="sub-item-list">
                  {versions.map((v) => (
                    <label key={v.fileId} className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={ids.includes(v.fileId)}
                        onChange={(e) => setIds((old) => (e.target.checked ? [...old, v.fileId] : old.filter((id) => id !== v.fileId)))}
                      />
                      {v.name} · v{v.v}
                    </label>
                  ))}
                </div>
              </>
            )}
            <div className="field">
              <label>Reason <span className="req">*</span></label>
              <textarea className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

export function SharedEvidence({ audit }) {
  const { readFile, toast } = useData()
  const [preview, setPreview] = useState(null)
  const list = audit.sharedEvidence || []

  return (
    <section className="card mt-3">
      <div className="card-head">
        <h3>Shared evidence documents</h3>
        <span className="hint">{list.length} version(s)</span>
      </div>
      <div className="card-pad">
        {!list.length ? (
          <p className="muted small mb-0">No evidence versions shared with your current office appointment.</p>
        ) : (
          <div className="sub-item-list">
            {list.map((v) => (
              <div key={v.fileId} className="sub-item flex-between" style={{ gap: 12 }}>
                <div>
                  <div className="bold small">{v.name} · <span className="mono">v{v.version}</span></div>
                  <div className="small muted">
                    {v.documentReference || 'No reference'}{v.documentDate ? ` · ${fmtDate(v.documentDate)}` : ''}
                  </div>
                </div>
                <div className="action-row">
                  <button className="btn btn-secondary btn-sm" onClick={() => setPreview(v)}>
                    <Eye size={14} /> Preview
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={async () => {
                      try {
                        await downloadEvidence(await readFile(v.fileId), v.name)
                      } catch (e) {
                        toast(e.message, 'error')
                      }
                    }}
                  >
                    <Download size={14} /> Download
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {preview && list.some((v) => v.fileId === preview.fileId) && (
        <FilePreviewModal open readFile={readFile} fileId={preview.fileId} name={preview.name} onClose={() => setPreview(null)} />
      )}
    </section>
  )
}

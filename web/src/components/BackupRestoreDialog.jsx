import { useState, useEffect } from 'react'
import { Modal } from './ui'
import { STORES } from '../lib/db'
import { parseWorkspaceBackup } from '../lib/backup'

export default function BackupRestoreDialog({ open, onClose, onRestore, allowLegacy = true }) {
  const [text, setText] = useState('')
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) {
      setText('')
      setPreview(null)
      setError('')
      setConfirmed(false)
      setBusy(false)
    }
  }, [open])

  const choose = async (event) => {
    setPreview(null)
    setText('')
    setConfirmed(false)
    setError('')
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const content = await file.text()
      const plan = parseWorkspaceBackup(content, STORES)
      if (!allowLegacy && plan.metadataOnly) throw new Error('An empty workspace requires a complete versioned backup.')
      setText(content)
      setPreview({
        mode: plan.mode,
        counts: plan.counts,
        fileCount: plan.fileCount,
        schemaRevision: plan.schemaRevision,
        defaultedStores: plan.defaultedStores
      })
    } catch (e) {
      setError(e.message || 'Could not read this backup.')
    }
  }

  const restore = async () => {
    if (!preview || !confirmed || busy) return
    setBusy(true)
    setError('')
    try {
      await onRestore(text)
      onClose()
    } catch (e) {
      setError(e.message || 'Restore failed. Existing records were not replaced.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      title="Restore from Backup"
      size="lg"
      footer={
        <>
          <button className="btn btn-secondary" disabled={busy} onClick={onClose}>Cancel</button>
          <button
            className={preview?.mode === 'replace' ? 'btn btn-danger' : 'btn btn-primary'}
            disabled={!preview || !confirmed || busy}
            onClick={restore}
          >
            {busy ? 'Restoring…' : preview?.mode === 'replace' ? 'Replace Workspace' : 'Import Metadata'}
          </button>
        </>
      }
    >
      <div className="field mb-3">
        <label htmlFor="workspace-backup-input">Backup JSON</label>
        <input id="workspace-backup-input" className="input" type="file" accept=".json,application/json" disabled={busy} onChange={choose} />
      </div>
      {error && <p role="alert" className="err">{error}</p>}
      {preview && (
        <div className="sub-item">
          <h4 className="mb-1">{preview.mode === 'replace' ? 'Complete backup' : 'Legacy metadata-only backup'}</h4>
          <p className="small muted mb-2">
            {preview.mode === 'replace'
              ? 'All current records and files in this browser will be replaced. Restored accounts use the configured demo password and all open sessions will end. Browser preferences are not replaced.'
              : 'Existing records with matching IDs will be updated. Local attachments and existing account passwords are retained, but this backup cannot recover missing files. New accounts use the configured demo password.'}
          </p>
          <p className="small muted mb-3">
            Schema revision <span className="mono">{preview.schemaRevision || 'legacy metadata'}</span>.{' '}
            {preview.defaultedStores?.length ? 'Known new empty stores: ' + preview.defaultedStores.join(', ') : 'No new collection defaults required.'} Source references and file encodings were checked before applying.
          </p>
          <div className="kv" style={{ maxHeight: 220, overflowY: 'auto' }}>
            {Object.entries(preview.counts).map(([name, count]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd className="num">{count}</dd>
              </div>
            ))}
          </div>
          <label className="checkbox-row mt-3">
            <input type="checkbox" checked={confirmed} disabled={busy} onChange={(e) => setConfirmed(e.target.checked)} />
            I understand and want to apply this backup.
          </label>
        </div>
      )}
    </Modal>
  )
}

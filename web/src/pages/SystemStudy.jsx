import { useState } from 'react'
import { Plus, Printer, FileText, Edit3 } from 'lucide-react'
import { useData } from '../context/DataContext'
import { PageHead, Modal, Badge, Empty } from '../components/ui'
import { uid, fmtDateTime } from '../lib/utils'
import { escapeHtml, tableHTML, printDocument, exportWord } from '../lib/exporters'
import { STUDY_FIELDS, ASSESSMENTS, changeStudy } from '../lib/studyRules.js'

export default function SystemStudy({ id }) {
  const { data, currentUser, can, guardedRecord, toast } = useData()
  const dept = data.departments.find((d) => d.id === id)
  const [editor, setEditor] = useState(null)
  const [review, setReview] = useState(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')

  if (!dept) return <Empty title="Department not found" />

  const active = (dept.status || 'Active') === 'Active'
  const studies = dept.systemStudies || []
  const filtered = studies.filter(
    (s) =>
      (status === 'all' || s.status === status) &&
      [s.process, s.owner, s.gap].some((v) => String(v || '').toLowerCase().includes(query.toLowerCase()))
  )

  const start = (s) => setEditor(s ? { ...s } : { id: uid('study'), revision: 0, assessment: 'Not assessed', unitId: '' })

  const act = async (command) => {
    if (busy) return
    setBusy(true)
    try {
      await guardedRecord(
        'departments',
        id,
        ['users', 'rolePermissions'],
        (old, rows) => changeStudy(old, rows, currentUser.id, command),
        { logAction: 'System study ' + command.action, logDetail: dept.name, logRemarks: command.note }
      )
      setEditor(null)
      setReview(null)
      setNote('')
      toast('System study updated')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const output = (s) =>
    '<h1>' +
    escapeHtml(s.process) +
    '</h1>' +
    tableHTML(
      ['Field', 'Value'],
      [
        ['Department', dept.name],
        ['Unit', (dept.units || []).find((u) => u.id === s.unitId)?.name || 'Department-wide'],
        ['Status', s.status],
        ...STUDY_FIELDS.map(([k, label]) => [label, s[k] || '']),
        ['Updated', fmtDateTime(s.updatedAt)]
      ]
    ) +
    tableHTML(
      ['Action', 'Officer', 'Date', 'Remarks'],
      (s.history || []).map((h) => [h.action, h.by, fmtDateTime(h.at), h.note])
    )

  return (
    <div>
      <PageHead
        title="System study & analysis"
        sub={dept.name}
        backTo={'/department/' + id}
        actions={
          active && can('audit.execute') ? (
            <button className="btn btn-primary" onClick={() => start(null)}>
              <Plus size={15} /> New process study
            </button>
          ) : null
        }
      />

      <p className="small muted mb-3">
        Map existing processes, assess internal controls, and recommend changes before planning an audit. These are local study records, not issued audit reports.
      </p>

      <div className="filter-panel flex wrap" style={{ gap: 10 }}>
        <input
          className="input"
          style={{ flex: '1 1 240px', maxWidth: 340 }}
          aria-label="Search studies"
          placeholder="Search processes, owners, or control gaps…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="select"
          style={{ width: 'auto', minWidth: 160 }}
          aria-label="Study status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {['all', 'Draft', 'In Review', 'Approved'].map((s) => (
            <option key={s} value={s}>
              {s === 'all' ? 'All statuses' : s}
            </option>
          ))}
        </select>
        <div style={{ flex: 1 }} />
        <span className="table-count-pill">
          {filtered.length} stud{filtered.length === 1 ? 'y' : 'ies'}
        </span>
      </div>

      {filtered.map((s) => {
        const unitName = (dept.units || []).find((u) => u.id === s.unitId)?.name || 'Department-wide'
        return (
          <div className="card mb-3" key={s.id}>
            <div className="card-head">
              <div>
                <h3>{s.process}</h3>
                <span className="hint">
                  {s.owner || 'Owner not specified'} · {unitName}
                </span>
              </div>
              <Badge kind={s.status}>{s.status}</Badge>
            </div>
            <div className="card-pad">
              <div className="grid grid-2 mb-3">
                {STUDY_FIELDS.filter(([k]) => !['process', 'owner'].includes(k)).map(([k, label]) => (
                  <div key={k} className="sub-item">
                    <div className="tiny muted bold" style={{ textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>
                      {label}
                    </div>
                    <p className="small" style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                      {s[k] || 'Not recorded'}
                    </p>
                  </div>
                ))}
              </div>

              <details className="sub-item mb-3">
                <summary className="small bold clickable">Review history ({s.history?.length || 0})</summary>
                <div className="sub-item-list mt-2">
                  {(s.history || []).map((h, i) => (
                    <div key={i} className="small muted">
                      <b style={{ color: 'var(--text)' }}>{h.action}</b> · {h.by} · {fmtDateTime(h.at)}
                      {h.note ? ` · ${h.note}` : ''}
                    </div>
                  ))}
                </div>
              </details>

              <div className="action-row" style={{ paddingTop: 10, borderTop: '1px dashed var(--border)' }}>
                {active && s.status === 'Draft' && can('audit.execute') && (
                  <button className="btn btn-secondary btn-sm" onClick={() => start(s)}>
                    <Edit3 size={13} /> Edit
                  </button>
                )}
                {active && s.status === 'Draft' && can('audit.submitReview') && (
                  <button
                    className="btn btn-primary btn-sm"
                    disabled={busy}
                    onClick={() => act({ id: s.id, revision: s.revision, action: 'submit' })}
                  >
                    Submit for review
                  </button>
                )}
                {active &&
                  s.status === 'In Review' &&
                  can('audit.approve') &&
                  s.createdBy !== currentUser.id &&
                  s.submittedBy !== currentUser.id &&
                  s.lastEditorId !== currentUser.id && (
                    <>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setReview({ s, action: 'return' })
                          setNote('')
                        }}
                      >
                        Return for correction
                      </button>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setReview({ s, action: 'approve' })
                          setNote('')
                        }}
                      >
                        Approve
                      </button>
                    </>
                  )}
                <button className="btn btn-secondary btn-sm" onClick={() => printDocument(s.process, output(s))}>
                  <Printer size={13} /> Print / PDF
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => exportWord('system-study-' + s.id, s.process, output(s))}
                >
                  <FileText size={13} /> Word
                </button>
              </div>
            </div>
          </div>
        )
      })}

      {!filtered.length && (
        <Empty
          title={studies.length ? 'No matching system studies' : 'No system studies yet'}
          sub={
            studies.length
              ? 'Adjust your search or status filter.'
              : 'Add a process study to document the current and desired workflow.'
          }
        />
      )}

      {editor && (
        <Modal
          open
          size="lg"
          title="Process study"
          onClose={() => !busy && setEditor(null)}
          footer={
            <>
              <button className="btn btn-secondary" disabled={busy} onClick={() => setEditor(null)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                disabled={busy || !editor.process?.trim()}
                onClick={() => act({ id: editor.id, revision: editor.revision, action: 'save', form: editor })}
              >
                {busy ? 'Saving…' : 'Save draft'}
              </button>
            </>
          }
        >
          <div className="form-grid">
            <div className="field span-all">
              <label htmlFor="study-unit">Unit</label>
              <select
                id="study-unit"
                className="select"
                value={editor.unitId || ''}
                onChange={(e) => setEditor((v) => ({ ...v, unitId: e.target.value }))}
              >
                <option value="">Department-wide</option>
                {(dept.units || []).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            {STUDY_FIELDS.map(([k, label]) => (
              <div key={k} className={'field ' + (['process', 'owner', 'assessment'].includes(k) ? '' : 'span-all')}>
                <label htmlFor={'study-' + k}>{label}</label>
                {k === 'assessment' ? (
                  <select
                    id={'study-' + k}
                    className="select"
                    value={editor[k]}
                    onChange={(e) => setEditor((v) => ({ ...v, [k]: e.target.value }))}
                  >
                    {ASSESSMENTS.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                ) : ['process', 'owner'].includes(k) ? (
                  <input
                    id={'study-' + k}
                    className="input"
                    value={editor[k] || ''}
                    onChange={(e) => setEditor((v) => ({ ...v, [k]: e.target.value }))}
                  />
                ) : (
                  <textarea
                    id={'study-' + k}
                    rows={2}
                    className="textarea"
                    value={editor[k] || ''}
                    onChange={(e) => setEditor((v) => ({ ...v, [k]: e.target.value }))}
                  />
                )}
              </div>
            ))}
          </div>
        </Modal>
      )}

      {review && (
        <Modal
          open
          title={review.action === 'approve' ? 'Approve study' : 'Return for correction'}
          onClose={() => !busy && setReview(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setReview(null)} disabled={busy}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                disabled={busy || !note.trim()}
                onClick={() => act({ id: review.s.id, revision: review.s.revision, action: review.action, note })}
              >
                Confirm
              </button>
            </>
          }
        >
          <div className="field">
            <label htmlFor="study-note">
              Review remarks <span className="req">*</span>
            </label>
            <textarea
              id="study-note"
              className="textarea wide"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </Modal>
      )}
    </div>
  )
}

import { useState } from 'react'
import {
  Shield, BookOpen, CheckCircle2, Clock, AlertCircle, Eye, FileText, ExternalLink, Download, Plus, ArrowUpRight
} from 'lucide-react'
import { useData } from '../context/DataContext'
import { referenceCommand, referenceAuthority, referenceScopes } from '../lib/referenceRules.js'
import { uid, fmtDate, fmtDateTime } from '../lib/utils'
import { validateAttachment } from '../lib/documentRules.js'
import { downloadEvidence } from '../lib/evidenceFiles.js'
import {
  PageHead, Modal, Badge, FilePreviewModal, StatCard, Empty, ConfirmDialog, ViewSwitch,
  useLocalState, DataTable, SectionTitle, KV
} from '../components/ui'
import { indiaDay } from '../lib/appointmentRules.js'
import { getQuery, navigate } from '../lib/router'

/* Shared rule reference actions (register / edit / submit / review / remove) */
function useRuleActions() {
  const { data, currentUser, guardedRecord, readFile, toast } = useData()
  const [form, setForm] = useState(null)
  const [blob, setBlob] = useState(null)
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(null)
  const [removeDraft, setRemoveDraft] = useState(null)

  const scopes = referenceScopes(currentUser, data)
  const manage = (x) => referenceAuthority(currentUser, 'reference.manage', x, data)
  const review = (x) => referenceAuthority(currentUser, 'reference.review', x, data)
  const patch = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const create = (x, parent = false) => {
    setBlob(null)
    setForm({
      departmentId: scopes[0]?.departmentId || '',
      kind: 'Government order',
      auditType: 'Any',
      number: '',
      title: '',
      titleHi: '',
      issuer: '',
      orderDate: indiaDay(),
      effectiveFrom: indiaDay(),
      effectiveTo: '',
      category: '',
      sourceUrl: '',
      summary: '',
      ...x,
      id: parent || !x ? uid('rule') : x.id,
      parentId: parent ? x.id : x?.parentId || null,
      revision: parent || !x ? 0 : x.revision,
      action: 'save',
      reason: ''
    })
  }

  const save = async () => {
    setBusy(true)
    try {
      let file = null
      if (blob) {
        validateAttachment(blob, 20)
        file = { id: uid('rule-file'), name: blob.name, blob }
      }
      await guardedRecord(
        'ruleReferences',
        form.id,
        ['departments', 'audits', 'files'],
        (old, rows, write, actor) => {
          const next = referenceCommand(
            old,
            { ...form, sourceFile: file ? { id: file.id, name: file.name } : form.sourceFile },
            rows,
            actor
          )
          if (file) write('files', file)
          if (next.status === 'Current' && next.parentId) {
            const prior = rows.ruleReferences.find((x) => x.id === next.parentId)
            if (prior?.status !== 'Current') throw Error('Predecessor changed.')
            write('ruleReferences', {
              ...prior,
              status: 'Superseded',
              supersededBy: next.id,
              revision: prior.revision + 1,
              history: [...prior.history, { action: 'Superseded', by: actor.id, at: next.reviewedAt, reason: form.reason }]
            })
          }
          return next
        },
        { logAction: 'Rule reference ' + form.action, logDetail: form.id, logRemarks: form.reason }
      )
      setForm(null)
      setBlob(null)
      toast('Reference action recorded.')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const deleteDraft = async (reason) => {
    const target = removeDraft
    if (!target || !reason?.trim()) return
    setBusy(true)
    try {
      await guardedRecord(
        'ruleReferences',
        target.id,
        ['departments', 'audits'],
        (old, rows, write, actor) =>
          referenceCommand(old, { action: 'remove', revision: target.revision, reason: reason.trim() }, rows, actor),
        {
          logAction: 'Deleted draft rule reference',
          logDetail: `${target.number} · ${target.title}`,
          logRemarks: reason.trim()
        }
      )
      setRemoveDraft(null)
      toast('Draft removed and action logged.')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const modalTitle =
    form?.action === 'save'
      ? form.revision
        ? 'Edit rule draft'
        : form.parentId
          ? 'New rule revision'
          : 'Register rule reference'
      : 'Rule reference action'

  const modals = (
    <>
      {form && (
        <Modal
          open
          size="lg"
          title={modalTitle}
          onClose={() => !busy && setForm(null)}
          footer={
            <>
              <button className="btn btn-secondary" disabled={busy} onClick={() => setForm(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" disabled={busy || !form?.reason?.trim()} onClick={save}>
                {busy ? 'Recording…' : 'Record action'}
              </button>
            </>
          }
        >
          <div className="form-grid">
            {form.action === 'save' && (
              <>
                <div className="field">
                  <label>Department</label>
                  <select
                    className="select"
                    value={form.departmentId || ''}
                    disabled={!!form.parentId || form.revision > 0}
                    onChange={(e) => patch('departmentId', e.target.value)}
                  >
                    {scopes.map((s) => (
                      <option key={s.departmentId || 'state'} value={s.departmentId || ''}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                {[
                  ['kind', 'Source type', ['Government order', 'Manual', 'Rule', 'Circular', 'Other']],
                  ['auditType', 'Audit type', ['Any', 'Financial', 'Performance', 'Compliance', 'IT', 'Forensic']]
                ].map(([k, label, options]) => (
                  <div className="field" key={k}>
                    <label>{label}</label>
                    <select className="select" value={form[k]} onChange={(e) => patch(k, e.target.value)}>
                      {options.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </div>
                ))}

                {[
                  ['number', 'Order number', 'text'],
                  ['title', 'English title', 'text'],
                  ['titleHi', 'Hindi title', 'text'],
                  ['issuer', 'Issuing authority', 'text'],
                  ['orderDate', 'Order date', 'date'],
                  ['effectiveFrom', 'Effective from', 'date'],
                  ['effectiveTo', 'Effective to (optional)', 'date'],
                  ['sourceUrl', 'External HTTPS source', 'url'],
                  ['category', 'Category (optional)', 'text']
                ].map(([k, label, type]) => (
                  <div className="field" key={k}>
                    <label>{label}</label>
                    <input
                      aria-label={label}
                      className="input"
                      type={type}
                      value={form[k] || ''}
                      onChange={(e) => patch(k, e.target.value)}
                    />
                  </div>
                ))}

                <div className="field span-all">
                  <label>Applicability / summary</label>
                  <textarea
                    className="textarea"
                    aria-label="Applicability / summary"
                    rows={4}
                    value={form.summary || ''}
                    onChange={(e) => patch('summary', e.target.value)}
                  />
                </div>

                <div className="field span-all">
                  <label>Local source (optional)</label>
                  <input
                    type="file"
                    className="input para-file-input"
                    onChange={(e) => setBlob(e.target.files[0] || null)}
                  />
                </div>
              </>
            )}

            {form.action === 'approve' && (
              <div className="field span-all">
                <label>Verification reference</label>
                <input
                  className="input"
                  value={form.reviewReference || ''}
                  onChange={(e) => patch('reviewReference', e.target.value)}
                />
              </div>
            )}

            <div className="field span-all">
              <label>
                Reason <span className="req">*</span>
              </label>
              <textarea
                className="textarea"
                value={form.reason}
                onChange={(e) => patch('reason', e.target.value)}
                placeholder="Reason for registering, updating, or verifying this rule reference"
              />
            </div>
          </div>
        </Modal>
      )}
      {preview && (
        <FilePreviewModal
          open
          fileId={preview.id}
          name={preview.name}
          readFile={readFile}
          onClose={() => setPreview(null)}
        />
      )}
      <ConfirmDialog
        open={!!removeDraft}
        onClose={() => !busy && setRemoveDraft(null)}
        title="Remove rule source draft?"
        danger
        requireRemarks
        confirmLabel="Remove draft"
        message={`Remove ${removeDraft?.number || 'this draft'}? Only unsubmitted or returned drafts can be removed. The action will be recorded in Activity Log.`}
        onConfirm={deleteDraft}
      />
    </>
  )

  return { form, setForm, blob, setBlob, busy, preview, setPreview, removeDraft, setRemoveDraft, scopes, manage, review, create, save, deleteDraft, modals }
}

export default function RuleReferences() {
  const { data, currentUser, readFile, toast } = useData()
  const [q, setQ] = useState(getQuery().get('rule') || '')
  const [status, setStatus] = useState('all')
  const [kind, setKind] = useState('all')
  const [view, setView] = useLocalState('ams_rules_view', 'cards')
  const actions = useRuleActions()
  const { scopes, manage, review, create, setPreview, setRemoveDraft, setForm } = actions

  const all = data.ruleReferences || []
  const rows = all.filter(
    (x) =>
      (status === 'all' || (status === 'action' ? ['Unverified', 'Returned'].includes(x.status) : x.status === status)) &&
      (kind === 'all' || x.kind === kind) &&
      [x.id, x.number, x.title, x.titleHi, x.issuer, x.category, x.summary].some((v) =>
        String(v || '').toLowerCase().includes(q.toLowerCase())
      )
  )
  const deptName = (id) => data.departments.find((d) => d.id === id)?.name || 'Statewide'

  return (
    <div>
      <PageHead
        title="Rules & Government Orders"
        sub="Register sources, review applicability, and preserve each verified version"
        actions={
          <div className="action-row">
            <ViewSwitch value={view} onChange={setView} ariaLabel="Rules layout" />
            {scopes.length > 0 ? (
              <button className="btn btn-primary" onClick={() => create(null)}>
                <Plus size={15} /> Register reference
              </button>
            ) : (
              <button
                className="btn btn-secondary"
                onClick={() => navigate(currentUser.role === 'admin' ? '/users?tab=roles' : '/profile')}
              >
                {currentUser.role === 'admin' ? 'Configure rule permissions' : 'View my appointment'}
              </button>
            )}
          </div>
        }
      />

      {!scopes.length && (
        <div className="card card-pad mb-3 rule-access-card">
          <div className="rule-access-head">
            <span className="rule-access-ico" aria-hidden="true">
              <Shield size={18} />
            </span>
            <div>
              <b>Rule management is appointment-scoped</b>
              <p className="small muted" style={{ marginBottom: 0 }}>
                You can browse permitted sources now. Registering, editing, or removing rule references requires a reviewed officer appointment with the “Register and submit official rule references” action.
              </p>
            </div>
          </div>
          <div className="rule-access-steps">
            <div className="rule-access-step">
              <span className="step-num">1</span>
              <div>
                <b>Grant the action</b>
                <div className="small muted">
                  Users &amp; Roles → Roles &amp; Permissions → enable “Register and submit official rule references”.
                </div>
              </div>
            </div>
            <div className="rule-access-step">
              <span className="step-num">2</span>
              <div>
                <b>Record the appointment</b>
                <div className="small muted">
                  Users → select a business officer → reviewed appointment with department or statewide scope.
                </div>
              </div>
            </div>
            <div className="rule-access-step">
              <span className="step-num">3</span>
              <div>
                <b>Register as that officer</b>
                <div className="small muted">
                  Sign in as the officer, select the appointment in My Profile, then register sources for review.
                </div>
              </div>
            </div>
          </div>
          {currentUser.role === 'admin' && (
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/users?tab=roles')}>
              Open Roles &amp; Permissions <ArrowUpRight size={13} />
            </button>
          )}
        </div>
      )}

      <div className="grid grid-4 mb-3">
        <StatCard
          label="All Versions"
          icon={<BookOpen size={15} />}
          value={all.length}
          strip="#8b53ac"
          foot="Preserved in the register"
          onClick={() => setStatus('all')}
        />
        <StatCard
          label="Current"
          icon={<CheckCircle2 size={15} />}
          value={all.filter((x) => x.status === 'Current').length}
          strip="#0f9d6e"
          foot="Reviewed and applicable"
          onClick={() => setStatus('Current')}
        />
        <StatCard
          label="Awaiting Review"
          icon={<Clock size={15} />}
          value={all.filter((x) => x.status === 'Submitted').length}
          strip="#d97706"
          foot="Submitted for verification"
          onClick={() => setStatus('Submitted')}
        />
        <StatCard
          label="Needs Action"
          icon={<AlertCircle size={15} />}
          value={all.filter((x) => ['Unverified', 'Returned'].includes(x.status)).length}
          strip="#e0364f"
          foot="Draft or returned to author"
          onClick={() => setStatus('action')}
        />
      </div>

      <div className="filter-panel">
        <div className="grid grid-3">
          <div className="field">
            <label>Search</label>
            <input
              className="input"
              aria-label="Search rule references"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Number, title, authority or category…"
            />
          </div>
          <div className="field">
            <label>Review status</label>
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All statuses</option>
              <option value="action">Needs author action</option>
              {['Unverified', 'Submitted', 'Returned', 'Current', 'Superseded'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Source type</label>
            <select className="select" value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="all">All types</option>
              {['Government order', 'Manual', 'Rule', 'Circular', 'Other'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex-between wrap mt-2">
          <span className="small muted">
            Verified and superseded versions stay in the audit trail. Showing {rows.length} of {all.length} versions.
          </span>
          {(q || status !== 'all' || kind !== 'all') && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setQ('')
                setStatus('all')
                setKind('all')
              }}
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {view === 'cards' && rows.length > 0 && (
        <div className="rule-card-grid">
          {rows.map((x) => (
            <section className="card rule-card" key={x.id}>
              <div className="rule-card-head">
                <div className="rule-card-title">
                  <h3 title={x.title || x.titleHi}>
                    {x.title || x.titleHi} · v{x.version}
                  </h3>
                  <span className="muted tiny mono">
                    {x.number} · v{x.version}
                  </span>
                </div>
                <Badge kind={x.status}>{x.status}</Badge>
              </div>
              <p className="small muted rule-card-sub">
                {x.kind} · {deptName(x.departmentId)} · {fmtDate(x.orderDate)} · Effective {fmtDate(x.effectiveFrom)} to{' '}
                {x.effectiveTo ? fmtDate(x.effectiveTo) : 'Open end'}
              </p>
              {x.titleHi && (
                <p lang="hi" className="small muted rule-card-hi">
                  {x.titleHi}
                </p>
              )}
              <p className="small rule-card-summary">{x.summary || 'No applicability summary recorded.'}</p>
              <div className="rule-card-meta">
                {x.auditType && x.auditType !== 'Any' && <span className="tag">Audit: {x.auditType}</span>}
                {x.category && <span className="tag">{x.category}</span>}
                <span className="muted tiny">
                  {x.reviewReference ? 'Verified: ' + x.reviewReference : 'Source not certified / reviewed'}
                </span>
              </div>
              <div className="rule-card-actions">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => navigate('/rules/' + encodeURIComponent(x.id))}
                >
                  View details
                </button>
                {x.parentId && (
                  <button
                    className="btn btn-soft btn-sm"
                    onClick={() => {
                      setStatus('all')
                      setQ(x.parentId)
                    }}
                  >
                    Previous revision
                  </button>
                )}
                {x.supersededBy && (
                  <button
                    className="btn btn-soft btn-sm"
                    onClick={() => {
                      setStatus('all')
                      setQ(x.supersededBy)
                    }}
                  >
                    Successor revision
                  </button>
                )}
                {x.sourceUrl && (
                  <a className="btn btn-secondary btn-sm" href={x.sourceUrl} target="_blank" rel="noreferrer">
                    Open source <ExternalLink size={12} />
                  </a>
                )}
                {x.sourceFile && (
                  <button className="btn btn-secondary btn-sm" onClick={() => setPreview(x.sourceFile)}>
                    Preview source
                  </button>
                )}
                {x.sourceFile && (
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={async () => {
                      try {
                        await downloadEvidence(await readFile(x.sourceFile.id), x.sourceFile.name)
                      } catch (e) {
                        toast(e.message, 'error')
                      }
                    }}
                  >
                    <Download size={12} /> Download
                  </button>
                )}
                {manage(x) &&
                  x.authorId === currentUser.id &&
                  ['Unverified', 'Returned'].includes(x.status) && (
                    <>
                      <button className="btn btn-secondary btn-sm" onClick={() => create(x)}>
                        Edit draft
                      </button>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => setForm({ ...x, action: 'submit', reason: '' })}
                      >
                        Submit source for review
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setRemoveDraft(x)}>
                        Remove draft
                      </button>
                    </>
                  )}
                {review(x) &&
                  x.status === 'Submitted' &&
                  x.authorId !== currentUser.id &&
                  ['approve', 'return'].map((action) => (
                    <button
                      className={action === 'approve' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
                      key={action}
                      onClick={() => setForm({ ...x, action, reason: '', reviewReference: '' })}
                    >
                      {action === 'approve' ? 'Approve verified source' : 'Return source'}
                    </button>
                  ))}
                {manage(x) && x.status === 'Current' && (
                  <button className="btn btn-secondary btn-sm" onClick={() => create(x, true)}>
                    New revision
                  </button>
                )}
              </div>
            </section>
          ))}
        </div>
      )}

      {view === 'table' && (
        <RuleTable
          rows={rows}
          deptName={deptName}
          onOpen={(x) => navigate('/rules/' + encodeURIComponent(x.id))}
          onPreview={setPreview}
        />
      )}

      {!rows.length && (
        <Empty
          title="No matching references"
          sub="Adjust the search or status filters, or register a source if your appointment allows it."
        />
      )}
      {actions.modals}
    </div>
  )
}

function RuleTable({ rows, deptName, onOpen, onPreview }) {
  return (
    <DataTable
      rows={rows}
      columns={[
        {
          key: 'title',
          label: 'Reference',
          sortable: true,
          render: (x) => (
            <div style={{ maxWidth: 280 }}>
              <div className="cell-strong ellipsis" title={x.title || x.titleHi}>
                {x.title || x.titleHi}
              </div>
              <div className="cell-sub mono">
                {x.number} · {x.kind} · v{x.version}
              </div>
            </div>
          )
        },
        {
          key: 'departmentId',
          label: 'Department',
          sortable: true,
          sort: (x) => deptName(x.departmentId),
          render: (x) => <span className="small">{deptName(x.departmentId)}</span>
        },
        { key: 'status', label: 'Status', sortable: true, render: (x) => <Badge kind={x.status}>{x.status}</Badge> },
        {
          key: 'orderDate',
          label: 'Order date',
          sortable: true,
          render: (x) => <span className="small nowrap">{fmtDate(x.orderDate)}</span>
        },
        {
          key: 'effectiveFrom',
          label: 'Effective',
          sortable: true,
          render: (x) => (
            <span className="small nowrap">
              {fmtDate(x.effectiveFrom)} → {x.effectiveTo ? fmtDate(x.effectiveTo) : 'Open'}
            </span>
          )
        },
        {
          key: '__actions',
          label: '',
          render: (x) => (
            <div className="row-actions">
              <button className="btn-icon" title="View details" aria-label="View details" onClick={() => onOpen(x)}>
                <Eye size={14} />
              </button>
              {x.sourceFile && (
                <button
                  className="btn-icon"
                  title="Preview source"
                  aria-label="Preview source"
                  onClick={() => onPreview(x.sourceFile)}
                >
                  <FileText size={14} />
                </button>
              )}
            </div>
          )
        }
      ]}
      searchKeys={['number', 'title', 'titleHi', 'issuer', 'category', 'summary']}
      searchPlaceholder="Search references…"
      rowClick={onOpen}
      csvName="rule-references"
      emptyTitle="No matching references"
    />
  )
}

/* ==========================================================================
   Rule reference detail page (/rules/:id)
   ========================================================================== */
export function RuleReferenceDetail({ id }) {
  const { data, currentUser, readFile, toast } = useData()
  const actions = useRuleActions()
  const { manage, review, create, setPreview, setRemoveDraft, setForm } = actions
  const x = (data.ruleReferences || []).find((r) => r.id === id)

  if (!x) {
    return (
      <div>
        <PageHead
          backTo="/rules"
          title="Reference not found"
          sub="It may have been removed, or you followed a stale link."
        />
        <Empty
          title="Rule reference unavailable"
          sub="This reference is outside your current scope or no longer exists."
        >
          <button className="btn btn-secondary" onClick={() => navigate('/rules')}>
            Back to rules &amp; orders
          </button>
        </Empty>
      </div>
    )
  }

  const deptName = (depId) => data.departments.find((d) => d.id === depId)?.name || 'Statewide'

  return (
    <div>
      <PageHead
        backTo="/rules"
        backLabel="Back to rules & government orders"
        title={`${x.title || x.titleHi} · v${x.version}`}
        sub={`${x.number} · ${x.kind} · ${deptName(x.departmentId)}`}
        actions={<Badge kind={x.status}>{x.status}</Badge>}
      />

      <div className="detail-grid">
        <div className="flex-col" style={{ gap: 14 }}>
          <div className="card">
            <div className="card-head">
              <h3>Applicability &amp; summary</h3>
              <span className="hint">v{x.version}</span>
            </div>
            <div className="card-pad">
              {x.titleHi && (
                <p lang="hi" className="bold mb-2" style={{ fontSize: 14 }}>
                  {x.titleHi}
                </p>
              )}
              <p className="notice-text mb-3">{x.summary || 'No summary recorded.'}</p>

              <div className="action-row" style={{ paddingTop: 12, borderTop: '1px dashed var(--border)' }}>
                {x.parentId && (
                  <button
                    className="btn btn-soft btn-sm"
                    onClick={() => navigate('/rules/' + encodeURIComponent(x.parentId))}
                  >
                    Previous revision <ArrowUpRight size={13} />
                  </button>
                )}
                {x.supersededBy && (
                  <button
                    className="btn btn-soft btn-sm"
                    onClick={() => navigate('/rules/' + encodeURIComponent(x.supersededBy))}
                  >
                    Successor revision <ArrowUpRight size={13} />
                  </button>
                )}
                {x.sourceUrl && (
                  <a className="btn btn-secondary btn-sm" href={x.sourceUrl} target="_blank" rel="noreferrer">
                    Open external source <ExternalLink size={13} />
                  </a>
                )}
                {x.sourceFile && (
                  <button className="btn btn-secondary btn-sm" onClick={() => setPreview(x.sourceFile)}>
                    Preview local source
                  </button>
                )}
                {x.sourceFile && (
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={async () => {
                      try {
                        await downloadEvidence(await readFile(x.sourceFile.id), x.sourceFile.name)
                      } catch (e) {
                        toast(e.message, 'error')
                      }
                    }}
                  >
                    <Download size={13} /> Download local source
                  </button>
                )}
                {manage(x) &&
                  x.authorId === currentUser.id &&
                  ['Unverified', 'Returned'].includes(x.status) && (
                    <>
                      <button className="btn btn-secondary btn-sm" onClick={() => create(x)}>
                        Edit draft
                      </button>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => setForm({ ...x, action: 'submit', reason: '' })}
                      >
                        Submit source for review
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setRemoveDraft(x)}>
                        Remove draft
                      </button>
                    </>
                  )}
                {review(x) &&
                  x.status === 'Submitted' &&
                  x.authorId !== currentUser.id &&
                  ['approve', 'return'].map((action) => (
                    <button
                      className={action === 'approve' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
                      key={action}
                      onClick={() => setForm({ ...x, action, reason: '', reviewReference: '' })}
                    >
                      {action === 'approve' ? 'Approve verified source' : 'Return source'}
                    </button>
                  ))}
                {manage(x) && x.status === 'Current' && (
                  <button className="btn btn-secondary btn-sm" onClick={() => create(x, true)}>
                    New revision
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h3>Version activity</h3>
              <span className="hint">{(x.history || []).length} record(s)</span>
            </div>
            <div className="card-pad">
              {(x.history || []).length === 0 ? (
                <p className="small muted" style={{ margin: 0 }}>
                  No version history recorded.
                </p>
              ) : (
                <div className="sub-item-list">
                  {(x.history || []).slice().reverse().map((h, i) => (
                    <div className="sub-item" key={i}>
                      <div className="flex-between wrap">
                        <b className="small">{h.action}</b>
                        <span className="tiny muted">{fmtDateTime(h.at)}</span>
                      </div>
                      <div className="tiny muted mt-1">
                        {data.users.find((u) => u.id === h.by)?.name || h.by}
                      </div>
                      {h.reason && (
                        <p className="small" style={{ margin: '4px 0 0' }}>
                          {h.reason}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h3>Reference metadata</h3>
          </div>
          <div className="card-pad">
            <KV
              rows={[
                ['Order number', <span className="mono bold">{x.number || 'Not recorded'}</span>],
                ['Source type', x.kind || 'Not recorded'],
                ['Scope', deptName(x.departmentId)],
                ['Issuing authority', x.issuer || 'Not recorded'],
                ['Order date', fmtDate(x.orderDate)],
                ['Effective from', fmtDate(x.effectiveFrom)],
                ['Effective to', x.effectiveTo ? fmtDate(x.effectiveTo) : 'Open end'],
                ['Audit type', x.auditType || 'Any'],
                ['Category', x.category || '—'],
                ['Review reference', x.reviewReference || 'Not verified'],
                ['Version', `v${x.version}`]
              ]}
            />
          </div>
        </div>
      </div>

      {actions.modals}
    </div>
  )
}

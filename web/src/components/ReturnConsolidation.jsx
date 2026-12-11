import { useState } from 'react'
import { Plus } from 'lucide-react'
import { hasStateAuthority } from '../lib/permissions.js'
import { useData } from '../context/DataContext'
import { consolidateReturns, consolidationCommand, directiveCommand } from '../lib/consolidationRules.js'
import { uid, fmtDate } from '../lib/utils'
import { DataTable, SectionTitle, Modal, Badge, StatCard, Empty } from './ui'

const stores = [
  'returnPeriods', 'departmentReturns', 'returnConsolidations',
  'returnDirectives', 'departments', 'committeeMeetings', 'committees'
]

const COVERAGE_COLUMNS = [
  { key: 'name', label: 'Department', sortable: true, render: (x) => <span className="cell-strong">{x.name}</span> },
  {
    key: 'latestStatus',
    label: 'Latest Status',
    sortable: true,
    render: (x) => (x.latestStatus ? <Badge kind={x.latestStatus}>{x.latestStatus}</Badge> : <span className="muted">Missing</span>)
  },
  { key: 'latestVersion', label: 'Latest Version', num: true, sortable: true, render: (x) => x.latestVersion ?? '—' },
  { key: 'acceptedVersion', label: 'Accepted Version', num: true, sortable: true, render: (x) => x.acceptedVersion ?? '—' },
  { key: 'late', label: 'Late', render: (x) => (x.late ? <Badge kind="Overdue">Yes</Badge> : 'No') },
  { key: 'nil', label: 'Nil Return', render: (x) => (x.nil ? 'Yes' : 'No') },
  { key: 'duplicates', label: 'Duplicates', num: true, sortable: true, render: (x) => x.duplicates ?? 0 }
]

const PART_LABELS = {
  part: 'Part',
  opening: 'Opening',
  additions: 'Issued',
  disposed: 'Disposed',
  reopened: 'Reopened',
  closing: 'Outstanding',
  verifiedPaise: 'Verified (₹)',
  outstandingPaise: 'Outstanding (₹)'
}

function Summary({ s }) {
  if (!s) return null
  return (
    <div className="mt-2">
      <div className="grid grid-4 mb-3">
        <StatCard label="Accepted coverage" value={`${s.accepted}/${s.expected}`} strip="#0f9d6e" />
        <StatCard label="Received" value={s.received} strip="#0488fb" />
        <StatCard label="Missing" value={s.missing} strip="#e0364f" />
        <StatCard label="Returned" value={s.returned} strip="#d97706" />
      </div>
      <p className="small muted mb-2">
        <b className="num">{s.duplicates}</b> duplicate version(s) ·{' '}
        {s.incomplete ? 'Incomplete coverage' : 'All expected departments accepted'}
      </p>
      <div className="mb-3">
        <DataTable
          rows={s.departments.map((d) => ({ ...d, snapshot: undefined }))}
          columns={COVERAGE_COLUMNS}
          csvName="return-coverage"
          emptyTitle="No departments in scope"
        />
      </div>
      <DataTable
        rows={s.parts.map((p) => ({ ...p, id: p.part }))}
        columns={['part', 'opening', 'additions', 'disposed', 'reopened', 'closing', 'verifiedPaise', 'outstandingPaise'].map(
          (k) => ({
            key: k,
            label: PART_LABELS[k] || k,
            num: k !== 'part',
            render: (x) =>
              k.endsWith('Paise')
                ? ((x[k] || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                : x[k],
            exportValue: (x) => (k.endsWith('Paise') ? (x[k] || 0) / 100 : x[k])
          })
        )}
        csvName="consolidated-returns"
        emptyTitle="No consolidated figures"
      />
    </div>
  )
}

export default function ReturnConsolidation({ period }) {
  const { data, currentUser, can, guardedRecord, toast } = useData()
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [expanded, setExpanded] = useState({})
  const [showPreview, setShowPreview] = useState(false)

  const state = hasStateAuthority(currentUser)
  const records = (data.returnConsolidations || []).filter((x) => !period || x.periodId === period.id)
  const directives = data.returnDirectives || []

  const patch = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const draft = (x) =>
    setForm({
      type: 'consolidation',
      action: 'save',
      id: x?.id || uid('consolidation'),
      periodId: x?.periodId || period.id,
      revision: x?.revision || 0,
      analysis: x?.analysis || '',
      gapReasons: x?.gapReasons || '',
      amendmentReason: '',
      reference: '',
      reason: ''
    })

  const command = (x, action) =>
    setForm({ type: 'consolidation', action, id: x.id, revision: x.revision, reference: '', reason: '' })

  const save = async () => {
    setBusy(true)
    try {
      const isDirective = form.type === 'directive'
      await guardedRecord(
        isDirective ? 'returnDirectives' : 'returnConsolidations',
        form.id,
        stores,
        (old, rows, write, actor) =>
          isDirective ? directiveCommand(old, form, rows, actor) : consolidationCommand(old, form, rows, actor),
        { logAction: 'State return ' + form.action, logDetail: form.id, logRemarks: form.reason }
      )
      setForm(null)
      toast('State return action recorded.')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  if (!state && !directives.length) return null

  return (
    <section className="card card-pad mb-3">
      <SectionTitle
        right={
          state &&
          period &&
          can('returns.consolidate') && (
            <div className="action-row">
              <button className="btn btn-secondary btn-sm" onClick={() => setShowPreview((v) => !v)}>
                {showPreview ? 'Hide live coverage' : 'Preview live coverage'}
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => draft()}>
                <Plus size={14} /> Prepare consolidation
              </button>
            </div>
          )
        }
      >
        Directorate consolidation and state oversight
      </SectionTitle>

      {state && period && can('returns.consolidate') && showPreview && (
        <div className="mb-3">
          <Summary s={consolidateReturns(data, period)} />
        </div>
      )}

      {!period && state && (
        <p className="small muted mb-2">
          Select an approved period above to prepare a new consolidation. Existing records are listed below.
        </p>
      )}

      {!records.length && !directives.length && (
        <Empty
          title="No recorded consolidations"
          sub="Prepare a consolidation from accepted department returns."
        />
      )}

      {records.length > 0 && (
        <div className="sub-item-list mb-3">
          {records.map((x) => (
            <div className="sub-item" key={x.id}>
              <div className="flex-between wrap mb-1">
                <div className="action-row">
                  <b>
                    Consolidation v{x.version} · <span className="mono">{x.periodId}</span>
                  </b>
                  <Badge kind={x.status}>{x.status}</Badge>
                </div>
                <span className="tag">
                  {(x.snapshot || x.preview)?.accepted || 0}/{(x.snapshot || x.preview)?.expected || 0} accepted
                </span>
              </div>

              {x.analysis && <p className="small mt-1 mb-1">{x.analysis}</p>}
              {(x.gapReasons || x.forwardReference || x.submissionReference) && (
                <p className="small muted mb-2">
                  {[x.gapReasons, x.forwardReference || x.submissionReference].filter(Boolean).join(' · ')}
                </p>
              )}

              <div className="action-row">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setExpanded((v) => ({ ...v, [x.id]: !v[x.id] }))}
                >
                  {expanded[x.id] ? 'Hide details' : 'View consolidation'}
                </button>
                {x.status === 'Draft' && x.ownerId === currentUser.id && can('returns.consolidate') && (
                  <>
                    <button className="btn btn-secondary btn-sm" onClick={() => draft(x)}>
                      Refresh draft
                    </button>
                    <button className="btn btn-primary btn-sm" onClick={() => command(x, 'submit')}>
                      Submit Directorate analysis
                    </button>
                  </>
                )}
                {x.status === 'Submitted' && x.ownerId !== currentUser.id && can('returns.state.forward') && (
                  <button className="btn btn-primary btn-sm" onClick={() => command(x, 'forward')}>
                    Record State Internal Auditor forwarding
                  </button>
                )}
                {x.status === 'Forwarded' && x.forwardedBy === currentUser.id && can('returns.state.forward') && (
                  <button className="btn btn-primary btn-sm" onClick={() => command(x, 'sendGovernment')}>
                    Record government dispatch
                  </button>
                )}
              </div>

              {expanded[x.id] && <Summary s={x.snapshot || x.preview} />}
            </div>
          ))}
        </div>
      )}

      {directives.length > 0 && (
        <div>
          <SectionTitle hint={`${directives.length} directive${directives.length === 1 ? '' : 's'}`}>
            State committee directives
          </SectionTitle>
          <div className="sub-item-list">
            {directives.map((x) => (
              <div className="sub-item" key={x.id}>
                <div className="flex-between wrap mb-1">
                  <b className="mono">{x.reference}</b>
                  <Badge kind={x.status}>{x.status}</Badge>
                </div>
                <p className="small mb-1">{x.text}</p>
                <p className="small muted mb-2">
                  Due {fmtDate(x.dueDate)} · {x.minutesReference}
                  {x.response ? ` · Response: ${x.response}` : ''}
                </p>
                <div className="action-row">
                  {x.ownerId === currentUser.id &&
                    can('returns.directive.respond') &&
                    ['Pending', 'Returned'].includes(x.status) && (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() =>
                          setForm({
                            type: 'directive',
                            action: 'respond',
                            id: x.id,
                            revision: x.revision,
                            reference: '',
                            reason: ''
                          })
                        }
                      >
                        Submit directive response
                      </button>
                    )}
                  {state && x.status === 'Submitted' && can('returns.directive.manage') && (
                    <>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() =>
                          setForm({
                            type: 'directive',
                            action: 'close',
                            id: x.id,
                            revision: x.revision,
                            reference: '',
                            reason: ''
                          })
                        }
                      >
                        Complete directive
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          setForm({
                            type: 'directive',
                            action: 'return',
                            id: x.id,
                            revision: x.revision,
                            reference: '',
                            reason: ''
                          })
                        }
                      >
                        Return directive
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal
        open={!!form}
        onClose={() => !busy && setForm(null)}
        title="State return action"
        size="lg"
        footer={
          <>
            <button className="btn btn-secondary" disabled={busy} onClick={() => setForm(null)}>
              Cancel
            </button>
            <button className="btn btn-primary" disabled={busy} onClick={save}>
              {busy ? 'Recording…' : 'Record action'}
            </button>
          </>
        }
      >
        {form && (
          <div className="form-grid">
            {form.action === 'save' &&
              [
                ['analysis', 'Director analysis'],
                ['gapReasons', 'Coverage gaps and reasons'],
                ['amendmentReason', 'Amendment reason']
              ].map(([k, l]) => (
                <div className="field span-all" key={k}>
                  <label>{l}</label>
                  <textarea className="textarea" value={form[k]} onChange={(e) => patch(k, e.target.value)} />
                </div>
              ))}

            <div className="field span-all">
              <label>Official reference</label>
              <input className="input" value={form.reference} onChange={(e) => patch('reference', e.target.value)} />
            </div>

            <div className="field span-all">
              <label>Reason / response</label>
              <textarea className="textarea" value={form.reason} onChange={(e) => patch('reason', e.target.value)} />
            </div>
          </div>
        )}
      </Modal>
    </section>
  )
}

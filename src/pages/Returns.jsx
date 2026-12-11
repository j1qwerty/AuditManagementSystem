import { useState, useEffect } from 'react'
import { CalendarRange, FileEdit, Clock, CheckCircle2, Plus, ArrowUpRight } from 'lucide-react'
import { hasStateAuthority, hasWorkflowAuthority, isAdministrator } from '../lib/permissions.js'
import ReturnConsolidation from '../components/ReturnConsolidation.jsx'
import { useData } from '../context/DataContext'
import { returnPeriod, periodCommand, departmentReturnCommand, returnSnapshot } from '../lib/returnRules.js'
import {
  RETURN_FREQUENCIES, CUSTOM_INTERVAL_UNITS, formatFrequency, buildPlannedPeriodicReturn
} from '../lib/auditTemplateRules.js'
import { uid, fmtDate, fmtDateTime } from '../lib/utils'
import { getQuery, useRoute, navigate } from '../lib/router'
import { indiaDay } from '../lib/appointmentRules.js'
import { canAccess } from '../lib/scopeRules.js'
import { PageHead, DataTable, Modal, Badge, SectionTitle, StatCard, Empty, Tabs } from '../components/ui'
import { RefreshIcon } from '@solar-icons/react/linear/refresh'

const stores = [
  'returnPeriods', 'departmentReturns', 'departments', 'audits', 'findings', 'reports', 'annualPlans', 'committees'
]
const auditLabels = {
  planned: 'Planned',
  started: 'Started',
  fieldworkComplete: 'Fieldwork complete',
  issued: 'Officially issued',
  closed: 'Audit closed',
  unknownHistorical: 'Unknown historical dates'
}
const labels = {
  part: 'Part',
  opening: 'Opening',
  additions: 'Issued',
  disposed: 'Disposed',
  reopened: 'Reopened',
  closing: 'Outstanding',
  unassessed: 'Unassessed',
  amountInvolvedPaise: 'Amount involved (₹)',
  confirmedPaise: 'Recoverable (₹)',
  verifiedPaise: 'Verified (₹)',
  adjustedPaise: 'Adjusted (₹)',
  outstandingPaise: 'Balance (₹)'
}
const money = (n) => ((n || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function Snapshot({ s }) {
  if (!s) {
    return (
      <Empty
        title="No saved snapshot"
        sub="Prepare or refresh the draft to calculate its source records."
      />
    )
  }
  return (
    <div className="return-snapshot">
      <p className="small muted mb-2">
        Reporting period {fmtDate(s.period.from)} to {fmtDate(s.period.to)} · Due {fmtDate(s.period.dueDate)} ·{' '}
        <span className="mono">{s.period.reference}</span>
      </p>

      <div className="grid grid-3 mb-3">
        {Object.entries(s.auditMetrics).map(([k, v]) => (
          <StatCard
            key={k}
            label={auditLabels[k] || k}
            value={v}
            strip={k === 'unknownHistorical' ? '#8d7f9a' : k === 'closed' ? '#0f9d6e' : '#8b53ac'}
          />
        ))}
      </div>

      <SectionTitle>Official objection movement</SectionTitle>
      <DataTable
        rows={s.parts.map((x) => ({ ...x, id: x.part }))}
        columns={['part', 'opening', 'additions', 'disposed', 'reopened', 'closing', 'unassessed'].map((k) => ({
          key: k,
          label: labels[k],
          num: k !== 'part'
        }))}
        csvName="return-para-counts"
      />

      <SectionTitle>Financial recovery position</SectionTitle>
      <DataTable
        rows={s.parts.map((x) => ({ ...x, id: x.part }))}
        columns={['part', 'amountInvolvedPaise', 'confirmedPaise', 'verifiedPaise', 'adjustedPaise', 'outstandingPaise'].map((k) => ({
          key: k,
          label: labels[k],
          num: k !== 'part',
          render: (x) => (k === 'part' ? x[k] : money(x[k])),
          exportValue: (x) => (k === 'part' ? x[k] : x[k] / 100)
        }))}
        csvName="return-amounts-rupees"
      />

      <SectionTitle>Exceptions and aging</SectionTitle>
      <p className="small muted mb-2">
        Legacy unknown: <b className="num">{s.legacyUnknown}</b> · Unclassified: <b className="num">{s.unclassified}</b>
      </p>
      <DataTable
        rows={s.parts.map((x) => ({
          id: x.part,
          part: x.part,
          age0: x.aging[0],
          age1: x.aging[1],
          age2: x.aging[2],
          age3: x.aging[3]
        }))}
        columns={['part', 'age0', 'age1', 'age2', 'age3'].map((k, i) => ({
          key: k,
          label: ['Part', '0–30 days', '31–90 days', '91–365 days', '366+ days'][i],
          num: i > 0
        }))}
        compact
      />

      <details className="sub-item mt-2">
        <summary className="bold small clickable">Supporting record references</summary>
        <div className="mt-2">
          {Object.entries(s.support || {}).map(([k, v]) => (
            <p className="small muted mono" key={k} style={{ margin: '4px 0' }}>
              <b>{k}:</b> {v.join(', ') || 'None'}
            </p>
          ))}
        </div>
      </details>
    </div>
  )
}

/* Shared return form + command actions */
function useReturnActions(onSavedPeriod) {
  const { data, currentUser, can, guardedRecord, toast } = useData()
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)

  const change = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  const save = async () => {
    setBusy(true)
    try {
      if (form.type === 'period') {
        const p = returnPeriod(form.fy, form.kind, form.number)
        await guardedRecord(
          'returnPeriods',
          p.id,
          stores,
          (old, rows, write, actor) => periodCommand(old, { ...form, id: p.id }, rows, actor),
          { logAction: 'Configured return period', logDetail: p.id, logRemarks: form.reason }
        )
        onSavedPeriod && onSavedPeriod(p.id)
      } else if (form.type === 'assign') {
        const returnId = uid('return')
        const periodId = uid('period')
        await guardedRecord(
          'departmentReturns',
          returnId,
          stores,
          (old, rows, write, actor) => {
            const dept = rows.departments.find((d) => d.id === form.departmentId)
            if (!dept) throw new Error('Select a department.')
            const audit = form.auditId ? rows.audits.find((a) => a.id === form.auditId) : null
            const built = buildPlannedPeriodicReturn({
              returnId,
              periodId,
              audit,
              dept,
              config: form,
              existingPeriods: rows.returnPeriods || [],
              actor
            })
            if (built.period) write('returnPeriods', built.period)
            return built.departmentReturn
          },
          {
            logAction: 'Assigned periodic return',
            logDetail: form.title || form.departmentId,
            refreshStores: ['returnPeriods']
          }
        )
      } else if (form.type === 'simpleStatus') {
        await guardedRecord(
          'departmentReturns',
          form.id,
          stores,
          (old, rows, write, actor) => {
            if (!old) throw new Error('Return record no longer exists.')
            const now = new Date().toISOString()
            const nextStatus = form.action === 'submit' ? 'Submitted' : form.action === 'accept' ? 'Accepted' : 'Returned'
            return {
              ...old,
              status: nextStatus,
              narrative: form.narrative ?? old.narrative,
              decisionReference: form.reference || old.decisionReference || '',
              submittedAt: nextStatus === 'Submitted' ? now : old.submittedAt,
              ownerName: old.ownerName || actor.name,
              revision: (old.revision || 0) + 1,
              history: [
                ...(old.history || []),
                { at: now, by: actor.id, action: nextStatus, reference: form.reference || '', reason: form.reason || '' }
              ]
            }
          },
          { logAction: 'Periodic return ' + form.action, logDetail: form.id, logRemarks: form.reason }
        )
      } else {
        await guardedRecord(
          'departmentReturns',
          form.id,
          stores,
          (old, rows, write, actor) => departmentReturnCommand(old, form, rows, actor),
          { logAction: 'Department return ' + form.action, logDetail: form.id, logRemarks: form.reason }
        )
      }
      setForm(null)
      toast('Periodic return updated.')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const openPeriod = () =>
    setForm({
      type: 'period',
      fy: Number(indiaDay().slice(0, 4)) - (Number(indiaDay().slice(5, 7)) < 4 ? 1 : 0),
      kind: 'Monthly',
      number: 1,
      dueDate: '',
      reference: '',
      reason: '',
      revision: 0
    })

  const openAssign = () => {
    const firstAudit = data.audits[0] || null
    setForm({
      type: 'assign',
      auditId: firstAudit?.id || '',
      departmentId: firstAudit?.departmentId || data.departments[0]?.id || '',
      frequency: 'Quarterly',
      customInterval: { every: 6, unit: 'months' },
      dueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      title: firstAudit ? `${firstAudit.title} — Compliance Return` : '',
      notes: ''
    })
  }

  const editPeriod = (x) => setForm({ ...x, type: 'period', reason: '' })

  const draft = (x, periodId, departmentId) =>
    setForm({
      type: 'return',
      action: 'save',
      id: x?.id || uid('return'),
      revision: x?.revision || 0,
      periodId: x?.periodId || periodId,
      departmentId: x?.departmentId || departmentId || '',
      nil: !!x?.nil,
      narrative: x?.narrative || '',
      amendmentReason: '',
      reason: '',
      reference: ''
    })

  const decide = (x, action) =>
    setForm({
      type: x.assignedFromPlan ? 'simpleStatus' : 'return',
      action,
      id: x.id,
      revision: x.revision,
      narrative: x.narrative || x.remarks || '',
      reason: '',
      reference: ''
    })

  return { data, currentUser, can, form, setForm, busy, change, save, openPeriod, openAssign, editPeriod, draft, decide }
}

function ReturnFormModal({ actions }) {
  const { data, form, setForm, busy, change, save } = actions
  const title =
    form?.type === 'period'
      ? 'Approved return period'
      : form?.type === 'assign'
      ? 'Assign Periodic Return'
      : form?.action === 'save'
      ? 'Prepare department return'
      : `Return ${form?.action || ''}`

  return (
    <Modal
      open={!!form}
      size="lg"
      onClose={() => !busy && setForm(null)}
      title={title}
      footer={
        <>
          <button className="btn btn-secondary" disabled={busy} onClick={() => setForm(null)}>
            Cancel
          </button>
          <button className="btn btn-primary" disabled={busy} onClick={save}>
            {busy ? 'Saving…' : form?.type === 'assign' ? 'Assign Return' : 'Record'}
          </button>
        </>
      }
    >
      {form && (
        <div className="form-grid">
          {form.type === 'assign' && (
            <>
              <div className="field span-all">
                <label>Linked Audit (optional)</label>
                <select
                  className="select"
                  value={form.auditId}
                  onChange={(e) => {
                    const a = data.audits.find((x) => x.id === e.target.value)
                    setForm((f) => ({
                      ...f,
                      auditId: e.target.value,
                      departmentId: a ? a.departmentId : f.departmentId,
                      title: a ? `${a.title} — Compliance Return` : f.title
                    }))
                  }}
                >
                  <option value="">Not linked to a specific audit</option>
                  {data.audits.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} — {a.title} ({a.departmentName})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Department <span className="req">*</span></label>
                <select className="select" value={form.departmentId} onChange={(e) => change('departmentId', e.target.value)}>
                  {data.departments.filter((d) => d.status !== 'Inactive').map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Return Frequency</label>
                <select className="select" value={form.frequency} onChange={(e) => change('frequency', e.target.value)}>
                  {RETURN_FREQUENCIES.map((rf) => <option key={rf} value={rf}>{rf}</option>)}
                </select>
              </div>
              {form.frequency === 'Custom' && (
                <div className="field">
                  <label>Custom Interval</label>
                  <div className="flex" style={{ gap: 8 }}>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      className="input"
                      style={{ width: 84 }}
                      value={form.customInterval?.every || 6}
                      onChange={(e) => change('customInterval', { ...(form.customInterval || { unit: 'months' }), every: Number(e.target.value) })}
                    />
                    <select
                      className="select"
                      value={form.customInterval?.unit || 'months'}
                      onChange={(e) => change('customInterval', { ...(form.customInterval || { every: 6 }), unit: e.target.value })}
                    >
                      {CUSTOM_INTERVAL_UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
                    </select>
                  </div>
                </div>
              )}
              <div className="field">
                <label>Due Date <span className="req">*</span></label>
                <input type="date" className="input" value={form.dueDate} onChange={(e) => change('dueDate', e.target.value)} />
              </div>
              <div className="field span-all">
                <label>Return Title</label>
                <input className="input" value={form.title} onChange={(e) => change('title', e.target.value)} placeholder="e.g. Quarterly Expenditure Compliance Return" />
              </div>
              <div className="field span-all">
                <label>Instructions / Notes</label>
                <textarea className="textarea" rows={3} value={form.notes} onChange={(e) => change('notes', e.target.value)} placeholder="Specify what the department needs to report…" />
              </div>
            </>
          )}

          {form.type === 'period' && (
            <>
              <div className="field">
                <label>FY starting year</label>
                <input className="input" type="number" disabled={form.revision > 0} value={form.fy} onChange={(e) => change('fy', e.target.value)} />
              </div>
              <div className="field">
                <label>Period kind</label>
                <select className="select" disabled={form.revision > 0} value={form.kind} onChange={(e) => change('kind', e.target.value)}>
                  <option>Monthly</option>
                  <option>Quarterly</option>
                </select>
              </div>
              <div className="field">
                <label>Period number (April = 1 / Q1)</label>
                <input className="input" type="number" disabled={form.revision > 0} value={form.number} onChange={(e) => change('number', e.target.value)} />
              </div>
              <div className="field">
                <label>Approved due date</label>
                <input type="date" className="input" value={form.dueDate} onChange={(e) => change('dueDate', e.target.value)} />
              </div>
            </>
          )}

          {form.type === 'return' && form.action === 'save' && (
            <>
              <div className="span-all">
                <label className="checkbox-row">
                  <input type="checkbox" checked={form.nil} onChange={(e) => change('nil', e.target.checked)} />
                  <span>Explicit nil return</span>
                </label>
              </div>
              <div className="field span-all">
                <label>Exceptions / anomalies</label>
                <textarea className="textarea" value={form.narrative} onChange={(e) => change('narrative', e.target.value)} />
              </div>
              <div className="field span-all">
                <label>Amendment reason (if replacing accepted version)</label>
                <input className="input" value={form.amendmentReason} onChange={(e) => change('amendmentReason', e.target.value)} />
              </div>
            </>
          )}

          {form.type === 'simpleStatus' && (
            <div className="field span-all">
              <label>Return summary / compliance update</label>
              <textarea className="textarea" rows={3} value={form.narrative} onChange={(e) => change('narrative', e.target.value)} />
            </div>
          )}

          {form.type !== 'assign' && (
            <>
              <div className="field span-all">
                <label>Official reference</label>
                <input className="input" value={form.reference} onChange={(e) => change('reference', e.target.value)} />
              </div>
              <div className="field span-all">
                <label>Reason / remarks</label>
                <textarea className="textarea" value={form.reason} onChange={(e) => change('reason', e.target.value)} />
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  )
}

export default function Returns() {
  const { data, currentUser, can } = useData()
  const [period, setPeriod] = useState('')
  const [dept, setDept] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [tab, setTab] = useState('department')
  const [livePreview, setLivePreview] = useState(false)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('newest')

  const route = useRoute()
  const state = hasStateAuthority(currentUser)
  const showState = state || !!data.returnDirectives?.length
  const actions = useReturnActions((id) => setPeriod(id))
  const periods = data.returnPeriods || []
  const requested = getQuery().get('return')
  const canAssign = can('planning.manage') || can('returns.prepare') || ['admin', 'director', 'cao'].includes(currentUser?.role)

  const matching = (data.departmentReturns || []).filter((x) => (!period || x.periodId === period) && (!dept || x.departmentId === dept))
  const records = matching
    .filter((x) =>
      statusFilter === 'all'
        ? true
        : statusFilter === 'draft_or_returned'
        ? ['Draft', 'Returned'].includes(x.status)
        : x.status === statusFilter
    )
    .filter(
      (x) =>
        !query.trim() ||
        [
          data.departments.find((d) => d.id === x.departmentId)?.name,
          x.title,
          x.auditCode,
          x.ownerName,
          x.narrative,
          x.remarks,
          x.decisionReference,
          x.periodId
        ].some((v) => String(v || '').toLowerCase().includes(query.trim().toLowerCase()))
    )
    .sort(
      (a, b) =>
        Number(b.id === requested) - Number(a.id === requested) ||
        (sort === 'department'
          ? (data.departments.find((d) => d.id === a.departmentId)?.name || '').localeCompare(
              data.departments.find((d) => d.id === b.departmentId)?.name || ''
            )
          : String(b.submittedAt || b.createdAt || b.periodId).localeCompare(String(a.submittedAt || a.createdAt || a.periodId)) ||
            (b.version || 1) - (a.version || 1))
    )

  useEffect(() => {
    if (requested) {
      setTab('department')
      setPeriod('')
      setDept('')
      setStatusFilter('all')
      setQuery('')
      navigate('/returns/' + encodeURIComponent(requested))
    }
  }, [route, requested])

  const p = periods.find((x) => x.id === period)
  const d = data.departments.find((x) => x.id === dept)
  const prepare = !!(p && d && hasWorkflowAuthority(currentUser) && canAccess(currentUser, 'returns.prepare', { departmentId: d.id }, data))
  const { openPeriod, openAssign, draft, decide } = actions

  return (
    <div>
      <PageHead
        title="Periodic Returns"
        sub="Assign periodic returns directly here or while planning a new audit, and track department submissions"
        actions={
          <div className="action-row">
            {canAssign && (
              <button className="btn btn-primary" onClick={openAssign}>
                <Plus size={15} /> Assign Return
              </button>
            )}
            {state && can('returns.period.manage') && (
              <button className="btn btn-secondary" onClick={openPeriod}>
                <Plus size={15} /> Configure period
              </button>
            )}
          </div>
        }
      />

      <div className="grid grid-4 mb-3">
        <StatCard
          label="Total Returns"
          icon={<CalendarRange size={15} />}
          value={matching.length}
          strip="#8b53ac"
          foot={`${periods.length} reporting period${periods.length === 1 ? '' : 's'}`}
          onClick={() => {
            setTab('department')
            setPeriod('')
            setDept('')
            setStatusFilter('all')
            setQuery('')
          }}
        />
        <StatCard
          label="Draft / Returned"
          icon={<FileEdit size={15} />}
          value={matching.filter((x) => ['Draft', 'Returned'].includes(x.status)).length}
          strip="#8d7f9a"
          foot="In preparation"
          onClick={() => {
            setTab('department')
            setStatusFilter('draft_or_returned')
          }}
        />
        <StatCard
          label="Submitted"
          icon={<Clock size={15} />}
          value={matching.filter((x) => x.status === 'Submitted').length}
          strip="#d97706"
          foot="Awaiting acceptance"
          onClick={() => {
            setTab('department')
            setStatusFilter('Submitted')
          }}
        />
        <StatCard
          label="Accepted"
          icon={<CheckCircle2 size={15} />}
          value={matching.filter((x) => x.status === 'Accepted').length}
          strip="#0f9d6e"
          foot="Completed & verified"
          onClick={() => {
            setTab('department')
            setStatusFilter('Accepted')
          }}
        />
      </div>

      {showState && (
        <Tabs
          tabs={[
            { key: 'department', label: 'Department returns' },
            { key: 'state', label: 'Directorate & state' }
          ]}
          active={tab}
          onChange={setTab}
        />
      )}

      <div className="card returns-filters mb-3">
        <div className="returns-filters-row">
          {tab === 'department' && (
            <label className="rf-search">
              <span className="rf-cap">Search</span>
              <span className="rf-search-wrap">
                <input
                  className="input"
                  aria-label="Search returns"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Department, audit code, title or reference…"
                />
              </span>
            </label>
          )}

          <label className="rf-field rf-period">
            <span className="rf-cap">Period</span>
            <select className="select" aria-label="Reporting period" value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option value="">All periods</option>
              {periods.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label || `${x.fiscalYear} · ${x.kind || x.cadence} ${x.number || ''}`}
                </option>
              ))}
            </select>
          </label>

          {tab === 'department' && (
            <>
              <label className="rf-field rf-dept">
                <span className="rf-cap">Department</span>
                <select className="select" aria-label="Department" value={dept} onChange={(e) => setDept(e.target.value)}>
                  <option value="">All scoped departments</option>
                  {data.departments.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="rf-field rf-status">
                <span className="rf-cap">Status</span>
                <select className="select" aria-label="Submission status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="all">All statuses</option>
                  <option value="draft_or_returned">Draft / returned</option>
                  {['Draft', 'Returned', 'Submitted', 'Accepted'].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>

              <label className="rf-field rf-sort">
                <span className="rf-cap">Sort</span>
                <select className="select" aria-label="Sort returns" value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="newest">Most recent</option>
                  <option value="department">Department</option>
                </select>
              </label>
            </>
          )}

          <button
            className="rf-reset"
            type="button"
            title="Reset all filters"
            aria-label="Reset all filters"
            onClick={() => {
              setPeriod('')
              setDept('')
              setStatusFilter('all')
              setQuery('')
              setSort('newest')
            }}
          >
            <RefreshIcon size={16} />
          </button>

          <span className="rf-spacer" />

          {p && state && can('returns.period.manage') && (
            <button className="btn btn-secondary btn-sm" onClick={() => actions.editPeriod(p)}>
              Revise due date
            </button>
          )}
          {tab === 'department' && prepare && (
            <button className="btn btn-primary btn-sm" onClick={() => draft(null, period, dept)}>
              <Plus size={14} /> Prepare return
            </button>
          )}
        </div>

        <div className="returns-filters-foot">
          {p && (
            <span className="small muted">
              Due date {fmtDate(p.dueDate)} · <span className="mono">{p.reference || p.orderRef}</span>
            </span>
          )}
          {tab === 'department' && (
            <span className="small muted">
              {records.length} matching return{records.length === 1 ? '' : 's'} · Configure returns inside <b>Plan New Audit</b> or via <b>+ Assign Return</b>.
            </span>
          )}
          {tab === 'department' && prepare && (
            <button className="btn btn-ghost btn-sm rf-preview-btn" onClick={() => setLivePreview((v) => !v)}>
              {livePreview ? 'Hide live source preview' : 'Preview live source data'}
            </button>
          )}
        </div>

        {tab === 'department' && prepare && livePreview && (
          <div className="mt-3">
            <Snapshot s={returnSnapshot(data, dept, p)} />
          </div>
        )}
      </div>

      {tab === 'department' && (
        <>
          {records.map((x) => {
            const snap = x.snapshot || x.preview
            const periodRec = periods.find((pr) => pr.id === x.periodId)
            const deptLabel = data.departments.find((dep) => dep.id === x.departmentId)?.name || x.departmentName || x.departmentId
            const canSubmitPlan = x.assignedFromPlan && ['Draft', 'Returned'].includes(x.status)
            const canReviewPlan =
              x.assignedFromPlan && x.status === 'Submitted' && ['admin', 'director', 'cao'].includes(currentUser?.role)

            return (
              <section className="card card-pad mb-3" key={x.id} id={'return-' + x.id}>
                <div className="flex-between wrap mb-1">
                  <div>
                    <h3 style={{ fontSize: 15 }}>{x.title || deptLabel}</h3>
                    <p className="small muted" style={{ margin: '2px 0 0' }}>
                      {deptLabel}
                      {x.frequency ? ` · ${formatFrequency(x.frequency, x.customInterval)}` : periodRec?.kind ? ` · ${periodRec.kind}` : ''}
                      {x.dueDate || periodRec?.dueDate ? ` · Due ${fmtDate(x.dueDate || periodRec?.dueDate)}` : ''}
                      {` · Version ${x.version || 1}`}
                    </p>
                  </div>
                  <div className="action-row">
                    {x.auditId && (
                      <button className="btn btn-soft btn-sm" onClick={() => navigate(`/audit/${x.auditId}`)}>
                        {x.auditCode || 'Open audit'} <ArrowUpRight size={13} />
                      </button>
                    )}
                    <Badge kind={x.status}>{x.status}</Badge>
                    {x.nil && <Badge>Nil</Badge>}
                    {x.late && <Badge kind="Overdue">Late</Badge>}
                  </div>
                </div>

                {(x.remarks || x.narrative) && (
                  <p className="small muted mt-2 mb-2">{x.narrative || x.remarks}</p>
                )}

                {snap && (
                  <div className="return-mini-grid mb-3">
                    {[
                      ['Fieldwork complete', snap?.auditMetrics?.fieldworkComplete],
                      ['Issued paras', snap?.parts?.reduce((n, pt) => n + pt.additions, 0)],
                      ['Outstanding', snap?.parts?.reduce((n, pt) => n + pt.closing, 0)],
                      ['Recovery balance', '₹' + money(snap?.parts?.reduce((n, pt) => n + pt.outstandingPaise, 0))]
                    ].map(([label, value]) => (
                      <div className="return-mini" key={label}>
                        <span>{label}</span>
                        <b className="num">{value ?? '—'}</b>
                      </div>
                    ))}
                  </div>
                )}

                <div className="action-row" style={{ paddingTop: 10, borderTop: '1px dashed var(--border)' }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => navigate('/returns/' + encodeURIComponent(x.id))}>
                    View return
                  </button>
                  {canSubmitPlan && (
                    <button className="btn btn-primary btn-sm" onClick={() => decide(x, 'submit')}>
                      Submit return
                    </button>
                  )}
                  {canReviewPlan && (
                    <>
                      <button className="btn btn-primary btn-sm" onClick={() => decide(x, 'accept')}>
                        Accept return
                      </button>
                      <button className="btn btn-secondary btn-sm" onClick={() => decide(x, 'return')}>
                        Return for correction
                      </button>
                    </>
                  )}
                  {!x.assignedFromPlan &&
                    x.ownerId === currentUser.id &&
                    can('returns.prepare') &&
                    ['Draft', 'Returned'].includes(x.status) && (
                      <>
                        <button className="btn btn-secondary btn-sm" onClick={() => draft(x)}>
                          Refresh / edit draft
                        </button>
                        <button className="btn btn-primary btn-sm" onClick={() => decide(x, 'submit')}>
                          Submit frozen return
                        </button>
                      </>
                    )}
                  {!x.assignedFromPlan &&
                    x.status === 'Submitted' &&
                    x.ownerId !== currentUser.id &&
                    (currentUser.role === 'director' || isAdministrator(currentUser)) &&
                    can('returns.review') && (
                      <>
                        <button className="btn btn-primary btn-sm" onClick={() => decide(x, 'accept')}>
                          Accept return
                        </button>
                        <button className="btn btn-secondary btn-sm" onClick={() => decide(x, 'return')}>
                          Return for correction
                        </button>
                      </>
                    )}
                </div>
              </section>
            )
          })}
          {!records.length && (
            <Empty
              title="No matching returns"
              sub="Assign a periodic return using + Assign Return above, or configure one when planning a new audit."
            />
          )}
        </>
      )}

      {tab === 'state' && showState && <ReturnConsolidation period={p} />}
      <ReturnFormModal actions={actions} />
    </div>
  )
}

/* ==========================================================================
   Department return detail page (/returns/:id)
   ========================================================================== */
export function ReturnDetail({ id }) {
  const { data, currentUser, can } = useData()
  const actions = useReturnActions()
  const { draft, decide } = actions
  const viewed = (data.departmentReturns || []).find((x) => x.id === id)

  if (!viewed) {
    return (
      <div>
        <PageHead backTo="/returns" title="Return unavailable" sub="This record is outside your current scope or no longer exists." />
        <Empty title="Return unavailable" sub="This record is outside your current scope or no longer exists.">
          <button className="btn btn-secondary" onClick={() => navigate('/returns')}>
            Back to periodic returns
          </button>
        </Empty>
      </div>
    )
  }

  const canSubmitPlan = viewed.assignedFromPlan && ['Draft', 'Returned'].includes(viewed.status)
  const canReviewPlan =
    viewed.assignedFromPlan && viewed.status === 'Submitted' && ['admin', 'director', 'cao'].includes(currentUser?.role)

  return (
    <div>
      <PageHead
        backTo="/returns"
        backLabel="Back to periodic returns"
        title={viewed.title || `Department return · v${viewed.version || 1}`}
        sub={data.departments.find((dep) => dep.id === viewed.departmentId)?.name || viewed.departmentName || viewed.departmentId}
        actions={
          <div className="action-row">
            {viewed.auditId && (
              <button className="btn btn-soft" onClick={() => navigate(`/audit/${viewed.auditId}`)}>
                Open audit {viewed.auditCode || ''} <ArrowUpRight size={14} />
              </button>
            )}
            {canSubmitPlan && (
              <button className="btn btn-primary" onClick={() => decide(viewed, 'submit')}>
                Submit return
              </button>
            )}
            {canReviewPlan && (
              <>
                <button className="btn btn-secondary" onClick={() => decide(viewed, 'return')}>
                  Return for correction
                </button>
                <button className="btn btn-primary" onClick={() => decide(viewed, 'accept')}>
                  Accept return
                </button>
              </>
            )}
            {!viewed.assignedFromPlan &&
              viewed.ownerId === currentUser.id &&
              can('returns.prepare') &&
              ['Draft', 'Returned'].includes(viewed.status) && (
                <>
                  <button className="btn btn-secondary" onClick={() => draft(viewed)}>
                    Refresh / edit draft
                  </button>
                  <button className="btn btn-primary" onClick={() => decide(viewed, 'submit')}>
                    Submit frozen return
                  </button>
                </>
              )}
            {!viewed.assignedFromPlan &&
              viewed.status === 'Submitted' &&
              viewed.ownerId !== currentUser.id &&
              (currentUser.role === 'director' || isAdministrator(currentUser)) &&
              can('returns.review') && (
                <>
                  <button className="btn btn-secondary" onClick={() => decide(viewed, 'return')}>
                    Return for correction
                  </button>
                  <button className="btn btn-primary" onClick={() => decide(viewed, 'accept')}>
                    Accept return
                  </button>
                </>
              )}
          </div>
        }
      />

      <div className="card card-pad mb-3">
        <div className="action-row mb-2">
          <Badge kind={viewed.status}>{viewed.status}</Badge>
          {viewed.frequency && <span className="tag">{formatFrequency(viewed.frequency, viewed.customInterval)}</span>}
          {viewed.dueDate && <span className="tag">Due {fmtDate(viewed.dueDate)}</span>}
          {viewed.nil && <Badge>Nil</Badge>}
          {viewed.late && <Badge kind="Overdue">Late</Badge>}
        </div>
        <p className="small" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
          {viewed.narrative || viewed.remarks || 'No compliance narrative recorded yet.'}
        </p>
      </div>

      {(viewed.snapshot || viewed.preview) && <Snapshot s={viewed.snapshot || viewed.preview} />}

      <div className="card mt-3">
        <div className="card-head">
          <h3>History</h3>
          <span className="hint">{(viewed.history || []).length} event(s)</span>
        </div>
        <div className="card-pad">
          <div className="sub-item-list">
            {(viewed.history || []).slice().reverse().map((h, i) => (
              <div className="sub-item" key={i}>
                <div className="flex-between wrap">
                  <b className="small">{h.action}</b>
                  <span className="tiny muted">{fmtDateTime(h.at)}</span>
                </div>
                <p className="small muted" style={{ margin: '4px 0 0' }}>
                  {data.users.find((u) => u.id === h.by)?.name || h.by}
                  {h.reference ? ` · ${h.reference}` : ''}
                  {h.reason || h.remarks ? ` · ${h.reason || h.remarks}` : ''}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ReturnFormModal actions={actions} />
    </div>
  )
}

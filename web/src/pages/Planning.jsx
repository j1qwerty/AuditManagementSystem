import AuditUniverse from '../components/AuditUniverse.jsx'
import { AUDIT_MODES } from '../lib/tenderRules.js'
import { useMemo, useState, useEffect } from 'react'
import { useData } from '../context/DataContext'
import { navigate, useTabMemory } from '../lib/router'
import {
  Badge, DataTable, PageHead, Modal, TypeBadge, Progress,
  UserPicker, InfoTip, Tabs, Avatar, ConfirmDialog, PrintButton
} from '../components/ui'
import { fmtDate, fmtINR, uid, daysBetween } from '../lib/utils'
import { computeDepartmentRisk } from '../lib/ai'
import config from '../lib/config'
import { requireAction, references, planFields, nextAuditSequence } from '../lib/planningRules.js'
import {
  AUDIT_FREQUENCIES, CUSTOM_INTERVAL_UNITS, RETURN_FREQUENCIES,
  formatFrequency, nextAuditDate, riskScoreForLevel, buildPlannedPeriodicReturn
} from '../lib/auditTemplateRules.js'
import { createAuditNotice, noticeReadSummary } from '../lib/auditNoticeRules.js'
import { Plus, ArrowUpRight, Edit3, Trash2, RefreshCw, ChevronLeft, ChevronRight, X, Bell } from 'lucide-react'

const TYPES = ['Financial', 'Performance', 'Compliance', 'IT', 'Forensic']
const TYPE_PREFIX = { Financial: 'FA', Performance: 'PA', Compliance: 'CA', IT: 'IA', Forensic: 'FoA' }
const STATUSES = ['Planned', 'Scheduled', 'In Progress', 'Under Review', 'Completed', 'Closed']

export default function Planning() {
  const { data, guardedRecord, currentUser, notify, logActivity, toast, can } = useData()
  const [tab, setTab] = useTabMemory('plan')
  const [editing, setEditing] = useState(null) // audit object, { new: true }, { new: true, template }, or { new: true, auditee }
  const [confirmDel, setConfirmDel] = useState(null)

  const caoIds = data.users.filter((u) => u.role === 'cao').map((u) => u.id)
  const directorIds = data.users.filter((u) => u.role === 'director').map((u) => u.id)

  const planStores = [
    'auditees', 'auditTemplates', 'users', 'rolePermissions', 'departments',
    'findings', 'observations', 'reports', 'documents', 'workspaceMeta',
    'notifications', 'returnPeriods', 'departmentReturns'
  ]

  const createAudit = async (form) => {
    const id = uid('a')
    const returnId = uid('return')
    const periodId = uid('period')
    try {
      const rec = await guardedRecord(
        'audits',
        id,
        planStores,
        (old, rows, write, actor) => {
          requireAction(rows, currentUser.id, 'audit.create')
          requireAction(rows, currentUser.id, 'planning.manage')
          const fields = planFields(form, rows)
          const prefix = TYPE_PREFIX[fields.type]
          if (!prefix) throw new Error('Choose a valid audit type.')
          const { code, marker } = nextAuditSequence(rows.audits, rows.workspaceMeta, prefix, new Date().getFullYear())
          write('workspaceMeta', marker)
          const nowMs = Date.now()
          const nowIso = new Date(nowMs).toISOString()
          const baseAudit = {
            ...fields,
            id,
            code,
            fiscalYear: config.fiscalYear,
            status: 'Planned',
            progress: 0,
            checklist: [],
            evidence: [],
            workpapers: [],
            comments: [],
            reviewHistory: [],
            timeline: [
              { date: nowIso, event: 'Audit entry created in the annual plan', by: actor.name, userId: actor.id },
              { date: nowIso, event: `Audit intimation notice dispatched to ${fields.departmentName}`, by: actor.name, userId: actor.id }
            ],
            createdAt: nowIso
          }

          // Automatically dispatch Audit Intimation Notice to concerned department users
          const noticePlan = createAuditNotice(baseAudit, actor, rows.users, nowMs)
          baseAudit.intimationNotice = noticePlan.notice
          noticePlan.notifications.forEach((n) => write('notifications', n))

          // Automatically register linked Periodic Return if configured
          if (form.periodicReturn?.enabled) {
            const dept = rows.departments.find((d) => d.id === fields.departmentId)
            const built = buildPlannedPeriodicReturn({
              returnId,
              periodId,
              audit: baseAudit,
              dept,
              config: form.periodicReturn,
              existingPeriods: rows.returnPeriods || [],
              actor,
              now: nowIso
            })
            if (built.period) write('returnPeriods', built.period)
            write('departmentReturns', built.departmentReturn)
            baseAudit.periodicReturnId = built.departmentReturn.id
          }

          return baseAudit
        },
        {
          logAction: 'Created audit',
          logDetail: form.title,
          refreshStores: ['notifications', 'returnPeriods', 'departmentReturns']
        }
      )

      await notify(
        [...new Set([rec.leadAuditorId, ...rec.team.map((t) => t.userId), ...caoIds, ...directorIds].filter((x) => x && x !== currentUser.id))],
        'Assignment',
        'New audit planned — ' + rec.code,
        rec.title,
        '#/audit/' + rec.id
      )
      setEditing(null)
      toast(
        form.periodicReturn?.enabled
          ? 'Audit planned, intimation notice sent, and periodic return registered'
          : 'Audit added to plan & intimation notice sent to department'
      )
    } catch (error) {
      toast(error.message, 'error')
    }
  }

  const updateAudit = async (form) => {
    try {
      await guardedRecord(
        'audits',
        editing.id,
        planStores,
        (old, rows) => {
          requireAction(rows, currentUser.id, 'planning.manage')
          if (!old || !['Planned', 'Scheduled', 'In Progress'].includes(old.status)) {
            throw new Error('Only planned or in-progress audits can be edited.')
          }
          const fields = planFields(form, rows, old)
          if (
            (fields.departmentId !== old.departmentId || (fields.unitId || '') !== (old.unitId || '')) &&
            (references(rows, 'auditId', old.id).length || old.checklist?.length || old.evidence?.length || old.workpapers?.length)
          ) {
            throw new Error('Department or unit cannot change while linked records or fieldwork exist.')
          }
          return {
            ...old,
            ...fields,
            timeline: [
              ...(old.timeline || []),
              { date: new Date().toISOString(), event: 'Audit plan updated', by: currentUser.name, userId: currentUser.id }
            ]
          }
        },
        { logAction: 'Updated audit plan', logDetail: form.title }
      )
      setEditing(null)
      toast('Audit plan updated')
    } catch (error) {
      toast(error.message, 'error')
    }
  }

  const deleteAudit = async () => {
    try {
      await guardedRecord(
        'audits',
        confirmDel.id,
        planStores,
        (old, rows) => {
          requireAction(rows, currentUser.id, 'planning.manage')
          if (!old || !['Planned', 'Scheduled'].includes(old.status)) {
            throw new Error('Only unstarted audits can be removed.')
          }
          const refs = references(rows, 'auditId', old.id)
          if (refs.length || ['checklist', 'evidence', 'workpapers', 'comments', 'reviewHistory'].some((k) => old[k]?.length)) {
            throw new Error('Audit contains linked or historical records and cannot be removed: ' + refs.map(([name, n]) => name + ' (' + n + ')').join(', '))
          }
          return null
        },
        { logAction: 'Deleted audit', logDetail: confirmDel.code }
      )
      setConfirmDel(null)
      toast('Audit removed from the plan')
    } catch (error) {
      toast(error.message, 'error')
      setConfirmDel(null)
    }
  }

  const tabs = [
    { key: 'plan', label: 'Annual Plan', count: data.audits.length },
    { key: 'universe', label: 'Audit Universe & Templates', count: (data.auditTemplates || []).length },
    { key: 'calendar', label: 'Calendar' },
    { key: 'risk', label: 'Risk Assessment' },
    { key: 'resources', label: 'Resources' }
  ]

  const activeTab = tabs.some((t) => t.key === tab) ? tab : 'plan'

  return (
    <div>
      <PageHead
        title="Audit Planning"
        sub={`Annual plan FY ${config.fiscalYear} · templates, scheduling, recurrence, and resource allocation`}
        actions={
          <>
            {can('planning.manage') && can('audit.create') && (
              <button className="btn btn-primary" onClick={() => setEditing({ new: true })}>
                <Plus size={14} /> Plan New Audit
              </button>
            )}
            <PrintButton label="Print" title="Print this view (or save as PDF)" />
          </>
        }
      />
      <Tabs tabs={tabs} active={activeTab} onChange={setTab} />

      {activeTab === 'plan' && (
        <PlanTable
          data={data}
          canManage={can('planning.manage')}
          onEdit={(a) => setEditing(a)}
          onDelete={(a) => setConfirmDel(a)}
        />
      )}
      {activeTab === 'universe' && (
        <AuditUniverse
          onPlanFromTemplate={(template) => setEditing({ new: true, template })}
          onPlanFromAuditee={(auditee) => setEditing({ new: true, auditee })}
        />
      )}
      {activeTab === 'calendar' && <CalendarTab data={data} />}
      {activeTab === 'risk' && <RiskTab data={data} canRecalc={can('risk.recalculate')} logActivity={logActivity} toast={toast} />}
      {activeTab === 'resources' && <ResourcesTab data={data} />}

      {editing && (
        <AuditFormModal
          audit={editing.new ? null : editing}
          initialTemplate={editing.new ? editing.template || null : null}
          initialAuditee={editing.new ? editing.auditee || null : null}
          data={data}
          onClose={() => setEditing(null)}
          onSave={(form) => (editing.new ? createAudit(form) : updateAudit(form))}
        />
      )}
      <ConfirmDialog
        open={!!confirmDel}
        onClose={() => setConfirmDel(null)}
        title="Remove audit"
        danger
        confirmLabel="Remove"
        message={`Remove ${confirmDel ? confirmDel.code : ''} from the annual plan? Only unstarted audits without linked records can be removed.`}
        onConfirm={deleteAudit}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ plan table */
function PlanTable({ data, canManage, onEdit, onDelete }) {
  const [statusF, setStatusF] = useState('all')
  const [typeF, setTypeF] = useState('all')
  const [deptF, setDeptF] = useState('all')
  const deptName = (id) => (data.departments.find((d) => d.id === id) || {}).name || '—'

  const rows = data.audits
    .filter((a) => statusF === 'all' || a.status === statusF)
    .filter((a) => typeF === 'all' || a.type === typeF)
    .filter((a) => deptF === 'all' || a.departmentId === deptF)

  return (
    <DataTable
      rows={rows}
      columns={[
        {
          key: 'code',
          label: 'Audit',
          sortable: true,
          render: (a) => (
            <div style={{ maxWidth: 290 }}>
              <div className="cell-strong">{a.code}</div>
              <div className="cell-sub ellipsis" title={a.title}>
                {a.title}
              </div>
              <div className="cell-sub">
                {formatFrequency(a.frequency || 'One-time', a.customInterval)}
                {a.periodicReturn?.enabled ? ' · Periodic return' : ''}
              </div>
            </div>
          )
        },
        { key: 'type', label: 'Type', sortable: true, render: (a) => <TypeBadge t={a.type} /> },
        {
          key: 'departmentName',
          label: 'Department',
          sortable: true,
          sort: (a) => deptName(a.departmentId),
          render: (a) => (
            <>
              {deptName(a.departmentId)}
              {a.unitName && <div className="cell-sub">{a.unitName}</div>}
            </>
          )
        },
        {
          key: 'startDate',
          label: 'Window',
          sortable: true,
          sort: (a) => a.startDate,
          exportValue: (a) => fmtDate(a.startDate) + ' → ' + fmtDate(a.endDate),
          render: (a) => (
            <span className="nowrap small">
              {fmtDate(a.startDate)} → {fmtDate(a.endDate)}
            </span>
          )
        },
        {
          key: 'leadAuditorName',
          label: 'Lead',
          sortable: true,
          render: (a) => a.leadAuditorName || <span className="badge warning">assign</span>
        },
        {
          key: 'notice',
          label: 'Notice',
          sortable: false,
          render: (a) => {
            if (!a.intimationNotice) return <span className="small muted">—</span>
            const summary = noticeReadSummary(a, data.users)
            return (
              <span className="small nowrap" title="Department users who marked the audit notice as read">
                {summary.allRead ? (
                  <span style={{ color: 'var(--success)', fontWeight: 600 }}>Read ({summary.readCount}/{summary.total})</span>
                ) : (
                  <span className="muted">Sent ({summary.readCount}/{summary.total} read)</span>
                )}
              </span>
            )
          }
        },
        { key: 'priority', label: 'Priority', sortable: true, render: (a) => <Badge kind={a.priority}>{a.priority}</Badge> },
        { key: 'riskScore', label: 'Risk', num: true, sortable: true, render: (a) => <span className="bold num">{a.riskScore}</span> },
        { key: 'status', label: 'Status', sortable: true, render: (a) => <Badge kind={a.status}>{a.status}</Badge> },
        {
          key: '__actions',
          label: '',
          render: (a) => (
            <div className="row-actions">
              <button className="btn-icon" title="Open audit" aria-label="Open audit" onClick={() => navigate(`/audit/${a.id}`)}>
                <ArrowUpRight size={14} />
              </button>
              {canManage && ['Planned', 'Scheduled', 'In Progress'].includes(a.status) && (
                <button className="btn-icon" title="Edit plan entry" aria-label="Edit plan entry" onClick={() => onEdit(a)}>
                  <Edit3 size={14} />
                </button>
              )}
              {canManage && ['Planned', 'Scheduled'].includes(a.status) && (
                <button className="btn-icon danger" title="Remove from plan" aria-label="Remove from plan" onClick={() => onDelete(a)}>
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          )
        }
      ]}
      searchKeys={['code', 'title', 'leadAuditorName', (a) => deptName(a.departmentId)]}
      searchPlaceholder="Search the plan…"
      filters={[
        { value: statusF, onChange: setStatusF, options: [{ value: 'all', label: 'All statuses' }, ...STATUSES.map((s) => ({ value: s, label: s }))] },
        { value: typeF, onChange: setTypeF, options: [{ value: 'all', label: 'All types' }, ...TYPES.map((t) => ({ value: t, label: t }))] },
        { value: deptF, onChange: setDeptF, options: [{ value: 'all', label: 'All departments' }, ...data.departments.map((d) => ({ value: d.id, label: d.name }))] }
      ]}
      rowClick={(a) => navigate(`/audit/${a.id}`)}
      csvName="audit-plan"
      emptyTitle="No audits in the plan"
      emptySub="Plan a new audit or schedule one from Audit Universe & Templates."
    />
  )
}

/* ------------------------------------------------------------------ calendar */
const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const CAL_TYPE_COLOR = {
  Financial: '#8b53ac',
  Performance: '#0f9d6e',
  Compliance: '#d97706',
  IT: '#0488fb',
  Forensic: '#ff3381'
}

const startOfDay = (date) => {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
const inAuditWindow = (audit, date) => audit._start <= date && audit._end >= date
const dateLabel = (date) =>
  date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })

function calendarCells(year, month, fixedRows = false) {
  const offset = (new Date(year, month, 1).getDay() + 6) % 7
  const days = new Date(year, month + 1, 0).getDate()
  const length = fixedRows ? 42 : Math.ceil((offset + days) / 7) * 7
  return Array.from({ length }, (_, index) => {
    const date = new Date(year, month, index - offset + 1)
    return { date, outside: index < offset || index >= offset + days }
  })
}

function CalendarTab({ data }) {
  const fyStart = Number(config.fiscalYear.split('-')[0])
  const today = startOfDay(new Date())
  const initialFY = today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1

  const [viewDate, setViewDate] = useState(
    () => new Date(initialFY === fyStart ? today.getFullYear() : fyStart, initialFY === fyStart ? today.getMonth() : 3, 1)
  )
  const [selectedDate, setSelectedDate] = useState(() => (initialFY === fyStart ? today : new Date(fyStart, 3, 1)))
  const [mode, setMode] = useState('month')
  const [fullscreen, setFullscreen] = useState(false)
  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!fullscreen) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setFullscreen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [fullscreen])

  const audits = useMemo(
    () =>
      data.audits.flatMap((audit) => {
        const start = startOfDay(audit.startDate)
        const end = startOfDay(audit.endDate)
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return []
        return [{ ...audit, _start: start, _end: end, _color: CAL_TYPE_COLOR[audit.type] || '#64748b' }]
      }),
    [data.audits]
  )

  const filteredAudits = useMemo(() => {
    const term = search.trim().toLowerCase()
    return audits.filter(
      (a) =>
        (typeFilter === 'all' || a.type === typeFilter) &&
        (statusFilter === 'all' || a.status === statusFilter) &&
        (!term || [a.code, a.title, a.departmentName, a.leadAuditorName].some((v) => String(v || '').toLowerCase().includes(term)))
    )
  }, [audits, typeFilter, statusFilter, search])

  const viewFyStart = viewDate.getMonth() >= 3 ? viewDate.getFullYear() : viewDate.getFullYear() - 1
  const yearMonths = useMemo(
    () =>
      Array.from({ length: 12 }, (_, index) => {
        const absoluteMonth = 3 + index
        return { month: absoluteMonth % 12, year: viewFyStart + Math.floor(absoluteMonth / 12) }
      }),
    [viewFyStart]
  )

  const yearData = useMemo(
    () =>
      yearMonths.map(({ month, year }) => {
        const monthStart = new Date(year, month, 1)
        const monthEnd = new Date(year, month + 1, 0)
        const items = filteredAudits
          .filter((a) => a._start <= monthEnd && a._end >= monthStart)
          .sort(
            (a, b) =>
              Math.max(a._start.getTime(), monthStart.getTime()) - Math.max(b._start.getTime(), monthStart.getTime()) ||
              a._start - b._start ||
              a._end - b._end ||
              String(a.code || '').localeCompare(String(b.code || ''))
          )
        const startingCount = items.filter((a) => a._start >= monthStart && a._start <= monthEnd).length
        return { month, year, items, startingCount }
      }),
    [yearMonths, filteredAudits]
  )

  const fyFirst = new Date(viewFyStart, 3, 1)
  const fyLast = new Date(viewFyStart + 1, 2, 31)
  const fyAudits = useMemo(() => filteredAudits.filter((a) => a._start <= fyLast && a._end >= fyFirst), [filteredAudits, viewFyStart])
  const fyStarting = fyAudits.filter((a) => a._start >= fyFirst && a._start <= fyLast).length
  const departmentsCovered = new Set(fyAudits.map((a) => a.departmentId).filter(Boolean)).size

  const monthCells = useMemo(() => calendarCells(viewDate.getFullYear(), viewDate.getMonth()), [viewDate])
  const monthInfo = yearData.find((entry) => entry.month === viewDate.getMonth() && entry.year === viewDate.getFullYear())
  const monthAudits = monthInfo?.items || []
  const selectedAudits = filteredAudits.filter((a) => inAuditWindow(a, selectedDate)).sort((a, b) => a._start - b._start)

  const jumpTo = (month, year, day = 1) => {
    setViewDate(new Date(year, month, 1))
    setSelectedDate(new Date(year, month, day))
  }
  const shiftMonth = (delta) => {
    const next = new Date(viewDate.getFullYear(), viewDate.getMonth() + delta, 1)
    jumpTo(next.getMonth(), next.getFullYear())
  }
  const shiftYear = (delta) => jumpTo(viewDate.getMonth(), viewDate.getFullYear() + delta)
  const goToday = () => jumpTo(today.getMonth(), today.getFullYear(), today.getDate())
  const goThisFy = () => {
    const year = today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1
    jumpTo(3, year)
  }
  const switchMode = (nextMode) => {
    setMode(nextMode)
    setFullscreen(false)
  }
  const openMonth = (month, year, day = 1) => {
    jumpTo(month, year, day)
    setMode('month')
    setFullscreen(false)
  }

  return (
    <div className={`card cal-shell ${fullscreen ? 'cal-fullscreen' : ''}`}>
      <div className="cal-wrap">
        <div className="cal-toolbar">
          <div className="cal-navigation">
            <button
              type="button"
              className="cal-btn cal-btn-arrow"
              onClick={() => (mode === 'year' ? shiftYear(-1) : shiftMonth(-1))}
              aria-label={mode === 'year' ? 'Previous financial year' : 'Previous month'}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="cal-btn cal-btn-arrow"
              onClick={() => (mode === 'year' ? shiftYear(1) : shiftMonth(1))}
              aria-label={mode === 'year' ? 'Next financial year' : 'Next month'}
            >
              <ChevronRight size={16} />
            </button>
            <div className="cal-heading">
              <div className="cal-title">
                {mode === 'year'
                  ? `FY ${viewFyStart}–${String((viewFyStart + 1) % 100).padStart(2, '0')}`
                  : `${MONTH_FULL[viewDate.getMonth()]} ${viewDate.getFullYear()}`}
              </div>
              <div className="cal-subtitle">
                {mode === 'year' ? 'Annual audit schedule · April to March' : `${monthAudits.length} audits active this month`}
              </div>
            </div>
            <button type="button" className="cal-btn" onClick={mode === 'year' ? goThisFy : goToday}>
              {mode === 'year' ? 'This FY' : 'Today'}
            </button>
          </div>
          <div className="cal-actions">
            <div className="cal-toggle" role="group" aria-label="Calendar view">
              <button type="button" className={mode === 'month' ? 'active' : ''} onClick={() => switchMode('month')} aria-pressed={mode === 'month'}>
                Month
              </button>
              <button type="button" className={mode === 'year' ? 'active' : ''} onClick={() => switchMode('year')} aria-pressed={mode === 'year'}>
                Year
              </button>
            </div>
            {mode === 'year' && (
              <button type="button" className="cal-btn" onClick={() => setFullscreen((v) => !v)}>
                {fullscreen ? 'Exit full screen' : 'Full screen'}
              </button>
            )}
          </div>
        </div>

        <div className="cal-filters">
          <input
            className="cal-filter-search"
            aria-label="Search calendar audits"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search audits or departments…"
          />
          <select className="cal-filter-select" aria-label="Filter audit type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="all">All audit types</option>
            {TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          <select className="cal-filter-select" aria-label="Filter audit status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <span className="cal-filter-note">{filteredAudits.length} matching audits</span>
        </div>

        {mode === 'year' ? (
          <>
            <div className="cal-summary">
              <div className="cal-summary-item">
                <div className="cal-summary-label">Audits in this FY</div>
                <div className="cal-summary-number">{fyAudits.length}</div>
              </div>
              <div className="cal-summary-item">
                <div className="cal-summary-label">Starting this FY</div>
                <div className="cal-summary-number">{fyStarting}</div>
              </div>
              <div className="cal-summary-item">
                <div className="cal-summary-label">Departments covered</div>
                <div className="cal-summary-number">{departmentsCovered}</div>
              </div>
            </div>

            <div className="cal-year-grid">
              {yearData.map(({ month, year, items, startingCount }) => {
                const isCurrent = year === today.getFullYear() && month === today.getMonth()
                const monthStart = new Date(year, month, 1)
                return (
                  <section key={`${year}-${month}`} className={`cal-year-month ${isCurrent ? 'current' : ''}`}>
                    <button type="button" className="cal-year-head" onClick={() => openMonth(month, year)} title={`Open ${MONTH_FULL[month]} ${year}`}>
                      <span className="cal-year-name">
                        {MONTH_FULL[month]} <span className="cal-year-head-year">{year}</span>
                      </span>
                      <span className="cal-year-count">
                        <span className="cal-year-count-number">
                          {items.length} audit{items.length === 1 ? '' : 's'}
                        </span>
                        <span className="cal-year-chevron" aria-hidden="true">
                          ›
                        </span>
                      </span>
                    </button>
                    <div className="cal-year-subhead">
                      {items.length ? `${startingCount} starting · ${items.length - startingCount} continuing` : 'No scheduled work'}
                    </div>
                    <div className="cal-year-list">
                      {items.length === 0 ? (
                        <div className="cal-year-empty">No audits scheduled this month</div>
                      ) : (
                        items.map((audit) => {
                          const continuing = audit._start < monthStart
                          return (
                            <button
                              type="button"
                              key={audit.id}
                              className="cal-year-item"
                              onClick={() => navigate(`/audit/${audit.id}`)}
                              title={`${audit.code} — ${audit.title}\n${fmtDate(audit.startDate)} → ${fmtDate(audit.endDate)}`}
                            >
                              <span className="cal-year-date" style={{ borderTopColor: audit._color }}>
                                {continuing ? (
                                  <span className="cal-year-date-cont">Ongoing</span>
                                ) : (
                                  <>
                                    <span className="cal-year-date-day">{String(audit._start.getDate()).padStart(2, '0')}</span>
                                    <span className="cal-year-date-month">{MONTH_FULL[month].slice(0, 3)}</span>
                                  </>
                                )}
                              </span>
                              <span className="cal-year-details">
                                <span className="cal-year-row">
                                  <span className="cal-dot" style={{ background: audit._color }} />
                                  <span className="cal-year-code" style={{ color: audit._color }}>
                                    {audit.code}
                                  </span>
                                  <span className="cal-year-status">{audit.status}</span>
                                </span>
                                <span className="cal-year-title">{audit.title}</span>
                                <span className="cal-year-meta">{audit.departmentName || audit.type}</span>
                                <span className="cal-year-meta">
                                  {fmtDate(audit.startDate)} → {fmtDate(audit.endDate)}
                                </span>
                              </span>
                            </button>
                          )
                        })
                      )}
                    </div>
                  </section>
                )
              })}
            </div>
          </>
        ) : (
          <>
            <div className="cal-pills">
              {yearMonths.map(({ month, year }) => (
                <button
                  type="button"
                  key={`${year}-${month}`}
                  className={`cal-pill ${viewDate.getMonth() === month && viewDate.getFullYear() === year ? 'active' : ''}`}
                  onClick={() => jumpTo(month, year)}
                >
                  {MONTH_FULL[month].slice(0, 3)}
                </button>
              ))}
            </div>
            <div className="cal-month-layout">
              <div className="cal-month-board">
                <div className="cal-grid">
                  {WEEKDAYS.map((day) => (
                    <div className="cal-wd" key={day}>
                      {day}
                    </div>
                  ))}
                  {monthCells.map(({ date, outside }, index) => {
                    const starts = outside ? [] : monthAudits.filter((a) => sameDay(a._start, date))
                    const active = outside ? [] : monthAudits.filter((a) => inAuditWindow(a, date))
                    return (
                      <div
                        key={index}
                        className={`cal-cell ${outside ? 'outside' : ''} ${sameDay(date, today) ? 'today' : ''} ${
                          sameDay(date, selectedDate) && !outside ? 'selected' : ''
                        }`}
                      >
                        <button
                          type="button"
                          className="cal-day-button"
                          disabled={outside}
                          onClick={() => setSelectedDate(date)}
                          aria-label={`Select ${dateLabel(date)}`}
                        >
                          {date.getDate()}
                          {active.length > 0 && <span className="cal-day-active">{active.length} active</span>}
                        </button>
                        <div className="cal-events">
                          {starts.slice(0, 3).map((audit) => (
                            <button
                              type="button"
                              key={audit.id}
                              className="cal-chip"
                              style={{ background: `${audit._color}16`, borderLeftColor: audit._color, color: audit._color }}
                              title={`${audit.code} — ${audit.title}\n${fmtDate(audit.startDate)} → ${fmtDate(audit.endDate)}`}
                              onClick={() => navigate(`/audit/${audit.id}`)}
                            >
                              {audit.code}
                            </button>
                          ))}
                          {starts.length > 3 && <span className="cal-more">+{starts.length - 3} more</span>}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
              <aside className="cal-agenda">
                <div className="cal-agenda-head">
                  <div className="cal-title" style={{ fontSize: 14 }}>
                    Day details
                  </div>
                  <div className="cal-agenda-date">{dateLabel(selectedDate)}</div>
                  <div className="cal-subtitle">
                    {selectedAudits.length} active audit{selectedAudits.length === 1 ? '' : 's'}
                  </div>
                </div>
                <div className="cal-agenda-body">
                  {selectedAudits.length === 0 ? (
                    <div className="cal-empty">No audits scheduled for this date.</div>
                  ) : (
                    selectedAudits.map((audit) => (
                      <button
                        type="button"
                        key={audit.id}
                        className="cal-agenda-item"
                        style={{ borderLeftColor: audit._color }}
                        onClick={() => navigate(`/audit/${audit.id}`)}
                      >
                        <div className="cal-agenda-code" style={{ color: audit._color }}>
                          {audit.code}
                        </div>
                        <div className="cal-agenda-title">{audit.title}</div>
                        <div className="cal-agenda-meta">
                          {audit.departmentName || audit.type} · {audit.status}
                        </div>
                        <div className="cal-agenda-meta">
                          {fmtDate(audit.startDate)} → {fmtDate(audit.endDate)}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </aside>
            </div>
          </>
        )}

        <div className="cal-legend">
          {Object.entries(CAL_TYPE_COLOR).map(([type, color]) => (
            <span className="cal-legend-item" key={type}>
              <span className="cal-dot" style={{ background: color }} />
              {type}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ risk */
function RiskTab({ data, canRecalc, logActivity, toast }) {
  const [recalced, setRecalced] = useState(0)
  const rows = useMemo(() => {
    return data.departments
      .map((d) => {
        const r = computeDepartmentRisk(d, { findings: data.findings, observations: data.observations, audits: data.audits })
        return { dept: d, ...r }
      })
      .sort((a, b) => b.score - a.score)
  }, [data, recalced])

  const ratingBadge = (r) => (
    <span className={`badge ${r === 'Critical' ? 'danger' : r === 'High' ? 'warning' : r === 'Moderate' ? 'info' : 'success'}`}>{r}</span>
  )

  return (
    <div>
      <div className="flex-between mb-2">
        <div className="muted small">
          Risk-based selection score per department — drives the next audit cycle.{' '}
          <InfoTip text="Scores combine unresolved critical findings, open compliance observations, time since the last audit and budget exposure. Higher score = higher audit priority." />
        </div>
        {canRecalc && (
          <button
            className="btn btn-secondary"
            onClick={async () => {
              setRecalced((x) => x + 1)
              await logActivity('Recalculated risk scores', 'System', 'risk', 'Department risk scores recomputed for all departments')
              toast('Risk scores recalculated for all departments')
            }}
          >
            <RefreshCw size={14} /> Recalculate Scores
          </button>
        )}
      </div>
      <DataTable
        rows={rows}
        columns={[
          {
            key: 'name',
            label: 'Department',
            sortable: true,
            sort: (r) => r.dept.name,
            render: (r) => (
              <div>
                <div className="cell-strong">{r.dept.name}</div>
                <div className="cell-sub">
                  {r.dept.code} · {r.dept.headName}
                </div>
              </div>
            )
          },
          {
            key: 'score',
            label: 'Risk Score',
            num: true,
            sortable: true,
            render: (r) => (
              <div className="flex" style={{ gap: 8 }}>
                <span className="bold num" style={{ width: 26 }}>
                  {r.score}
                </span>
                <Progress value={r.score} className={r.score >= 75 ? 'bad' : r.score >= 55 ? 'warning' : 'success'} style={undefined} />
              </div>
            )
          },
          { key: 'rating', label: 'Rating', sortable: true, render: (r) => ratingBadge(r.rating) },
          {
            key: 'top',
            label: 'Top Risk Factor',
            sortable: false,
            exportValue: (r) => r.factors[0].key + ' — ' + r.factors[0].detail,
            render: (r) => (
              <span className="small muted">
                {r.factors[0].key} — {r.factors[0].detail}
              </span>
            )
          },
          {
            key: 'audits',
            label: 'Audits',
            num: true,
            sortable: true,
            sort: (r) => data.audits.filter((a) => a.departmentId === r.dept.id).length,
            exportValue: (r) => data.audits.filter((a) => a.departmentId === r.dept.id).length,
            render: (r) => data.audits.filter((a) => a.departmentId === r.dept.id).length
          },
          {
            key: '__actions',
            label: '',
            render: (r) => (
              <div className="row-actions">
                <button className="btn-icon" title="Open department" aria-label="Open department" onClick={() => navigate(`/department/${r.dept.id}`)}>
                  <ArrowUpRight size={14} />
                </button>
              </div>
            )
          }
        ]}
        searchKeys={[(r) => r.dept.name, (r) => r.rating, (r) => r.dept.code]}
        searchPlaceholder="Search departments…"
        rowClick={(r) => navigate(`/department/${r.dept.id}`)}
        csvName="department-risk"
        emptyTitle="No departments"
      />
    </div>
  )
}

/* ------------------------------------------------------------------ resources */
function ResourcesTab({ data }) {
  const officers = useMemo(() => {
    return data.users
      .filter((u) => ['senior', 'junior'].includes(u.role) && u.status === 'Active')
      .map((u) => {
        const lead = data.audits.filter((a) => a.leadAuditorId === u.id && ['Planned', 'Scheduled', 'In Progress', 'Under Review'].includes(a.status))
        const member = data.audits.filter(
          (a) => a.team.some((t) => t.userId === u.id) && ['Planned', 'Scheduled', 'In Progress', 'Under Review'].includes(a.status)
        )
        const fieldDays = [...lead, ...member].reduce((s, a) => s + (a.estimatedDays || 0), 0)
        return { u, leadCount: lead.length, memberCount: member.length, total: lead.length + member.length, fieldDays }
      })
      .sort((a, b) => b.total - a.total)
  }, [data])

  const maxLoad = Math.max(...officers.map((o) => o.total), 1)

  return (
    <div className="grid" style={{ gridTemplateColumns: '1.5fr 1fr', gap: 16 }}>
      <div className="card">
        <div className="card-head">
          <h3>Officer Workload</h3>
          <span className="hint">active &amp; upcoming engagements</span>
        </div>
        <div className="card-pad">
          <div className="flex-col" style={{ gap: 11 }}>
            {officers.map((o) => (
              <div key={o.u.id} className="flex" style={{ gap: 11 }}>
                <Avatar name={o.u.name} color={o.u.avatarColor} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="flex-between">
                    <span className="small bold">{o.u.name}</span>
                    <span className="muted tiny">
                      {o.leadCount} lead · {o.memberCount} team · ~{o.fieldDays} field days
                    </span>
                  </div>
                  <div className="progress mt-1" style={{ height: 8 }}>
                    <div style={{ width: `${(o.total / maxLoad) * 100}%`, background: o.total >= 4 ? '#cc004e' : o.total >= 3 ? '#d97706' : '#8b53ac' }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex-col" style={{ gap: 16 }}>
        <div className="card card-pad">
          <div className="muted small bold">PLANNED COVERAGE</div>
          <div className="bold" style={{ fontSize: 24 }}>
            {data.departments.filter((d) => data.audits.some((a) => a.departmentId === d.id)).length} / {data.departments.length}
          </div>
          <div className="muted tiny mt-1">departments with at least one audit this cycle</div>
        </div>
        <div className="card card-pad">
          <div className="muted small bold">TOTAL PLANNED BUDGET</div>
          <div className="bold" style={{ fontSize: 24 }}>{fmtINR(data.audits.reduce((s, a) => s + (a.allocatedBudget || 0), 0))}</div>
          <div className="muted tiny mt-1">across {data.audits.length} engagements</div>
        </div>
        <div className="card card-pad">
          <div className="muted small bold">AVERAGE DURATION</div>
          <div className="bold" style={{ fontSize: 24 }}>
            {Math.round(data.audits.reduce((s, a) => s + daysBetween(a.startDate, a.endDate), 0) / Math.max(data.audits.length, 1))} days
          </div>
          <div className="muted tiny mt-1">per engagement window</div>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ audit form */
function AuditFormModal({ audit, initialTemplate, initialAuditee, data, onClose, onSave }) {
  const isNew = !audit
  const defaultStart = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  const defaultDue = new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10)

  const [f, setF] = useState(() => {
    if (audit) {
      return {
        templateId: audit.templateId || '',
        auditeeId: audit.auditeeId || '',
        title: audit.title,
        type: audit.type,
        auditMode: audit.auditMode || '',
        unitId: audit.unitId || '',
        departmentId: audit.departmentId,
        priority: audit.priority,
        startDate: String(audit.startDate).slice(0, 10),
        duration: audit.estimatedDays,
        leadAuditorId: audit.leadAuditorId || '',
        teamIds: (audit.team || []).map((t) => t.userId),
        budgetLakh: audit.allocatedBudget / 100000,
        objectives: audit.objectives || '',
        scope: audit.scope || '',
        riskScore: audit.riskScore,
        auditPeriod: audit.auditPeriod || '',
        frequency: audit.frequency || 'One-time',
        customInterval: audit.customInterval || { every: 2, unit: 'years' },
        periodicReturn: audit.periodicReturn || { enabled: false, frequency: 'Quarterly', customInterval: { every: 6, unit: 'months' }, title: '', dueDate: defaultDue, notes: '' }
      }
    }
    if (initialTemplate) {
      return {
        templateId: initialTemplate.id,
        auditeeId: initialTemplate.auditeeId || '',
        title: initialTemplate.defaultTitle || initialTemplate.name,
        type: initialTemplate.type || 'Financial',
        auditMode: initialTemplate.auditMode || '',
        unitId: initialTemplate.unitId || '',
        departmentId: initialTemplate.departmentId,
        priority: initialTemplate.priority || 'Medium',
        startDate: defaultStart,
        duration: 45,
        leadAuditorId: initialTemplate.leadAuditorId || '',
        teamIds: [...(initialTemplate.teamIds || [])],
        budgetLakh: 8,
        objectives: initialTemplate.objectives || '',
        scope: initialTemplate.scope || '',
        riskScore: initialTemplate.riskScore ?? 50,
        auditPeriod: `FY ${config.fiscalYear}`,
        frequency: initialTemplate.frequency || 'Yearly',
        customInterval: initialTemplate.customInterval || { every: 2, unit: 'years' },
        periodicReturn: {
          enabled: !!initialTemplate.periodicReturn?.enabled,
          frequency: initialTemplate.periodicReturn?.frequency || 'Quarterly',
          customInterval: initialTemplate.periodicReturn?.customInterval || { every: 6, unit: 'months' },
          title: initialTemplate.periodicReturn?.title || '',
          dueDate: defaultDue,
          notes: initialTemplate.periodicReturn?.notes || ''
        }
      }
    }
    if (initialAuditee) {
      return {
        templateId: '',
        auditeeId: initialAuditee.id,
        title: `Audit of ${initialAuditee.name}`,
        type: 'Financial',
        auditMode: '',
        unitId: initialAuditee.unitId || '',
        departmentId: initialAuditee.departmentId,
        priority: initialAuditee.riskCategory === 'Critical' ? 'Critical' : initialAuditee.riskCategory === 'High' ? 'High' : 'Medium',
        startDate: defaultStart,
        duration: 45,
        leadAuditorId: '',
        teamIds: [],
        budgetLakh: 8,
        objectives: '',
        scope: '',
        riskScore: riskScoreForLevel(initialAuditee.riskCategory),
        auditPeriod: `FY ${config.fiscalYear}`,
        frequency: initialAuditee.defaultFrequency || 'Yearly',
        customInterval: initialAuditee.customInterval || { every: 2, unit: 'years' },
        periodicReturn: { enabled: false, frequency: 'Quarterly', customInterval: { every: 6, unit: 'months' }, title: '', dueDate: defaultDue, notes: '' }
      }
    }
    return {
      templateId: '',
      auditeeId: '',
      title: '',
      type: 'Financial',
      auditMode: '',
      unitId: '',
      departmentId: (data.departments[0] || {}).id || '',
      priority: 'Medium',
      startDate: defaultStart,
      duration: 45,
      leadAuditorId: '',
      teamIds: [],
      budgetLakh: 8,
      objectives: '',
      scope: '',
      riskScore: 50,
      auditPeriod: '',
      frequency: 'One-time',
      customInterval: { every: 2, unit: 'years' },
      periodicReturn: { enabled: false, frequency: 'Quarterly', customInterval: { every: 6, unit: 'months' }, title: '', dueDate: defaultDue, notes: '' }
    }
  })

  const [showTeamPicker, setShowTeamPicker] = useState(false)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const setReturn = (patch) => setF((x) => ({ ...x, periodicReturn: { ...(x.periodicReturn || {}), ...patch } }))

  const applyTemplate = (tplId) => {
    const tpl = (data.auditTemplates || []).find((t) => t.id === tplId)
    if (!tpl) {
      set('templateId', '')
      return
    }
    setF((x) => ({
      ...x,
      templateId: tpl.id,
      auditeeId: tpl.auditeeId || '',
      title: tpl.defaultTitle || tpl.name,
      type: tpl.type || x.type,
      auditMode: tpl.auditMode || '',
      departmentId: tpl.departmentId,
      unitId: tpl.unitId || '',
      priority: tpl.priority || x.priority,
      riskScore: tpl.riskScore ?? x.riskScore,
      leadAuditorId: tpl.leadAuditorId || '',
      teamIds: [...(tpl.teamIds || [])],
      frequency: tpl.frequency || 'Yearly',
      customInterval: tpl.customInterval || { every: 2, unit: 'years' },
      objectives: tpl.objectives || '',
      scope: tpl.scope || '',
      periodicReturn: {
        enabled: !!tpl.periodicReturn?.enabled,
        frequency: tpl.periodicReturn?.frequency || 'Quarterly',
        customInterval: tpl.periodicReturn?.customInterval || { every: 6, unit: 'months' },
        title: tpl.periodicReturn?.title || '',
        dueDate: x.periodicReturn?.dueDate || defaultDue,
        notes: tpl.periodicReturn?.notes || ''
      }
    }))
  }

  const loadTeam = (teamId) => {
    const team = data.teams.find((t) => t.id === teamId)
    if (!team) return
    set('leadAuditorId', team.leadId)
    set('teamIds', team.memberIds)
  }

  const seniors = data.users.filter((u) => ['senior', 'cao'].includes(u.role) && u.status === 'Active')
  const nextCycle = nextAuditDate(f.startDate, f.frequency, f.customInterval)

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? 'Plan New Audit' : `Edit Plan — ${audit.code}`}
      sub={
        isNew
          ? 'Creating an audit automatically dispatches an intimation notice with scheduled reminders to the department'
          : 'Changes are tracked in the audit timeline'
      }
      size="lg"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" disabled={!f.title.trim() || !f.departmentId} onClick={() => onSave(f)}>
            {isNew ? 'Add to Plan & Send Notice' : 'Save Changes'}
          </button>
        </>
      }
    >
      {isNew && (data.auditTemplates || []).length > 0 && (
        <div className="sub-item mb-3">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Load from Audit Template (optional)</label>
            <select className="select" value={f.templateId || ''} onChange={(e) => applyTemplate(e.target.value)}>
              <option value="">Start fresh or pick a saved template…</option>
              {(data.auditTemplates || []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} · {t.departmentName || ''} ({formatFrequency(t.frequency, t.customInterval)})
                </option>
              ))}
            </select>
            <span className="help">
              Pre-fills department, auditee, team, scope, and frequency. Just set your dates &amp; budget — all fields remain editable.
            </span>
          </div>
        </div>
      )}

      <div className="form-grid">
        <div className="field span-all">
          <label>
            Audit title <span className="req">*</span>
          </label>
          <input
            className="input"
            value={f.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="e.g. Financial Audit of Health & Family Welfare — FY expenditure"
          />
        </div>
        <div className="field">
          <label>Audit type</label>
          <select className="select" value={f.type} onChange={(e) => set('type', e.target.value)}>
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Audit method</label>
          <select className="select" value={f.auditMode} onChange={(e) => set('auditMode', e.target.value)}>
            <option value="">Not specified</option>
            {AUDIT_MODES.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>
            Department <span className="req">*</span>
          </label>
          <select className="select" value={f.departmentId} onChange={(e) => setF((x) => ({ ...x, departmentId: e.target.value, unitId: '', auditeeId: '' }))}>
            {data.departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Office / unit (optional)</label>
          <select className="select" value={f.unitId} onChange={(e) => set('unitId', e.target.value)}>
            <option value="">Department-wide</option>
            {(data.departments.find((d) => d.id === f.departmentId)?.units || [])
              .filter((u) => (u.status || 'Active') === 'Active' || u.id === audit?.unitId)
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                  {u.district ? ' · ' + u.district : ''}
                </option>
              ))}
          </select>
        </div>

        <div className="field">
          <label>Start date <span className="req">*</span></label>
          <input className="input" type="date" value={String(f.startDate).slice(0, 10)} onChange={(e) => set('startDate', e.target.value)} />
        </div>
        <div className="field">
          <label>Duration (field days)</label>
          <input className="input" type="number" min="1" max="365" value={f.duration} onChange={(e) => set('duration', e.target.value)} />
        </div>
        <div className="field">
          <label>Budget (₹ lakh)</label>
          <input className="input" type="number" min="0" step="0.1" value={f.budgetLakh} onChange={(e) => set('budgetLakh', e.target.value)} />
        </div>
        <div className="field">
          <label>Priority</label>
          <select className="select" value={f.priority} onChange={(e) => set('priority', e.target.value)}>
            {['Low', 'Medium', 'High', 'Critical'].map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Audit Frequency / Recurrence</label>
          <select className="select" value={f.frequency} onChange={(e) => set('frequency', e.target.value)}>
            {AUDIT_FREQUENCIES.map((freq) => (
              <option key={freq} value={freq}>
                {freq}
              </option>
            ))}
          </select>
          {nextCycle && <span className="help">Next scheduled cycle: {fmtDate(nextCycle)}</span>}
        </div>
        {f.frequency === 'Custom' ? (
          <div className="field">
            <label>Repeat Every</label>
            <div className="flex" style={{ gap: 8 }}>
              <input
                type="number"
                min="1"
                max="50"
                className="input"
                style={{ width: 84 }}
                value={f.customInterval?.every || 2}
                onChange={(e) => set('customInterval', { ...(f.customInterval || { unit: 'years' }), every: Number(e.target.value) })}
              />
              <select
                className="select"
                value={f.customInterval?.unit || 'years'}
                onChange={(e) => set('customInterval', { ...(f.customInterval || { every: 2 }), unit: e.target.value })}
              >
                {CUSTOM_INTERVAL_UNITS.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>
            <span className="help">e.g. Every 2 years, Every 6 months</span>
          </div>
        ) : (
          <div className="field">
            <label>Risk score (0–100)</label>
            <input className="input" type="number" min="0" max="100" value={f.riskScore} onChange={(e) => set('riskScore', e.target.value)} />
          </div>
        )}
        {f.frequency === 'Custom' && (
          <div className="field">
            <label>Risk score (0–100)</label>
            <input className="input" type="number" min="0" max="100" value={f.riskScore} onChange={(e) => set('riskScore', e.target.value)} />
          </div>
        )}

        <div className="field">
          <label>Lead auditor</label>
          <select className="select" value={f.leadAuditorId} onChange={(e) => set('leadAuditorId', e.target.value)}>
            <option value="">Not assigned</option>
            {seniors.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} — {u.designation}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Load from team</label>
          <select className="select" value="" onChange={(e) => loadTeam(e.target.value)}>
            <option value="">Choose a saved team…</option>
            {data.teams
              .filter((t) => t.status === 'Active')
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
          </select>
        </div>
        <div className="field span-all">
          <label>Team members ({f.teamIds.length} selected)</label>
          <div className="flex wrap" style={{ gap: 6, marginBottom: 6 }}>
            {f.teamIds.map((id) => {
              const u = data.users.find((x) => x.id === id)
              return (
                <span key={id} className="chip active" onClick={() => set('teamIds', f.teamIds.filter((x) => x !== id))}>
                  {u ? u.name : id} <X size={12} />
                </span>
              )
            })}
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowTeamPicker(true)}>
            + Choose members
          </button>
        </div>

        {/* Periodic Return Configuration */}
        <div className="sub-item span-all">
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={!!f.periodicReturn?.enabled}
              onChange={(e) => setReturn({ enabled: e.target.checked })}
            />
            <span className="bold small">Require Periodic Return from Department</span>
          </label>
          <p className="tiny muted mt-1 mb-0">
            Automatically registers this return on the Periodic Returns page linked to this audit and department.
          </p>
          {f.periodicReturn?.enabled && (
            <div className="form-grid mt-2">
              <div className="field">
                <label>Return Frequency</label>
                <select className="select" value={f.periodicReturn.frequency || 'Quarterly'} onChange={(e) => setReturn({ frequency: e.target.value })}>
                  {RETURN_FREQUENCIES.map((rf) => (
                    <option key={rf} value={rf}>
                      {rf}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>First Return Due Date</label>
                <input
                  type="date"
                  className="input"
                  value={f.periodicReturn.dueDate || defaultDue}
                  onChange={(e) => setReturn({ dueDate: e.target.value })}
                />
              </div>
              {f.periodicReturn.frequency === 'Custom' && (
                <div className="field span-all">
                  <label>Custom Return Interval</label>
                  <div className="flex" style={{ gap: 8 }}>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      className="input"
                      style={{ width: 84 }}
                      value={f.periodicReturn.customInterval?.every || 6}
                      onChange={(e) => setReturn({ customInterval: { ...(f.periodicReturn.customInterval || { unit: 'months' }), every: Number(e.target.value) } })}
                    />
                    <select
                      className="select"
                      value={f.periodicReturn.customInterval?.unit || 'months'}
                      onChange={(e) => setReturn({ customInterval: { ...(f.periodicReturn.customInterval || { every: 6 }), unit: e.target.value } })}
                    >
                      {CUSTOM_INTERVAL_UNITS.map((u) => (
                        <option key={u.value} value={u.value}>
                          {u.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
              <div className="field span-all">
                <label>Return Title</label>
                <input
                  className="input"
                  value={f.periodicReturn.title || ''}
                  onChange={(e) => setReturn({ title: e.target.value })}
                  placeholder={f.title ? `${f.title} — Compliance Return` : 'Quarterly Compliance Return'}
                />
              </div>
              <div className="field span-all">
                <label>Return Instructions (optional)</label>
                <input
                  className="input"
                  value={f.periodicReturn.notes || ''}
                  onChange={(e) => setReturn({ notes: e.target.value })}
                  placeholder="Records or compliance updates expected with each periodic return…"
                />
              </div>
            </div>
          )}
        </div>

        {isNew && (
          <div className="callout info span-all" style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <Bell size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <div className="small">
              <b>Automatic Department Notice &amp; Reminders:</b> Saving sends an Audit Intimation Notice to concerned department users immediately, followed by automatic reminders <b>1 day after creation</b>, <b>1 week before start</b>, <b>1 day before start</b>, and on the <b>day of audit</b>.
            </div>
          </div>
        )}

        <div className="field span-all">
          <label>Audit period (under examination)</label>
          <input className="input" value={f.auditPeriod} onChange={(e) => set('auditPeriod', e.target.value)} placeholder="e.g. April 2025 to March 2026" />
        </div>
        <div className="field span-all">
          <label>Objectives</label>
          <textarea className="textarea" value={f.objectives} onChange={(e) => set('objectives', e.target.value)} placeholder="What the audit aims to verify / evaluate…" />
        </div>
        <div className="field span-all">
          <label>Scope</label>
          <textarea className="textarea" value={f.scope} onChange={(e) => set('scope', e.target.value)} placeholder="Records, period, districts and sampling approach…" />
        </div>
      </div>

      <UserPicker
        open={showTeamPicker}
        onClose={() => setShowTeamPicker(false)}
        users={data.users.filter((u) => ['senior', 'junior', 'coordinator'].includes(u.role) && u.status === 'Active' && u.id !== f.leadAuditorId)}
        multi
        initialSelected={f.teamIds}
        title="Add team members"
        onDone={(ids) => set('teamIds', ids)}
      />
    </Modal>
  )
}
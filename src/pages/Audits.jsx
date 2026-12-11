import { canRoute } from '../lib/permissions'
import { AUDIT_MODES } from '../lib/tenderRules.js'
// Audits registry - searchable, filterable, sortable table of all engagements.
import { useMemo, useState } from 'react'
import { useData } from '../context/DataContext'
import { navigate, getQuery } from '../lib/router'
import { Badge, DataTable, PageHead, Progress, TypeBadge, StatCard, PrintButton } from '../components/ui'
import { fmtDate, daysFromNow, fmtINRCompact } from '../lib/utils'
import { suggestedProgress } from '../lib/ai'
import { PlayCircle, Clock, Calendar, CheckCircle2, Archive } from 'lucide-react'

export default function Audits() {
  const { data, currentUser } = useData()
  const q0 = getQuery()
  const [statusF, setStatusF] = useState(q0.get('status') || 'all')
  const [typeF, setTypeF] = useState(q0.get('type') || 'all')
  const [deptF, setDeptF] = useState(q0.get('dept')||'all')
  const [methodF, setMethodF] = useState('all')
  const [fyF,setFyF]=useState('all')
  const selectStatus=status=>{setStatusF(status);setTypeF('all');setDeptF('all');setMethodF('all');setFyF('all')}

  const deptName = (id) => (data.departments.find((d) => d.id === id) || {}).name || '—'

  const rows = useMemo(
    () =>
      data.audits
        .filter((a) => {
          if (statusF === 'all') return true
          if (statusF === 'Upcoming') return a.status === 'Planned' || a.status === 'Scheduled'
          if (statusF === 'Completed+Closed') return a.status === 'Completed' || a.status === 'Closed'
          return a.status === statusF
        })
        .filter((a) => typeF === 'all' || a.type === typeF)
        .filter((a) => deptF === 'all' || a.departmentId === deptF)
        .filter(a => methodF === 'all' || (a.auditMode || 'unspecified') === methodF)
        .filter(a=>fyF==='all'||a.fiscalYear===fyF),
    [data.audits, statusF, typeF, deptF, methodF,fyF]
  )

  const counts = useMemo(() => ({
    inProgress: data.audits.filter((a) => a.status === 'In Progress').length,
    review: data.audits.filter((a) => a.status === 'Under Review').length,
    upcoming: data.audits.filter((a) => ['Planned', 'Scheduled'].includes(a.status)).length,
    completed: data.audits.filter(a=>a.status==='Completed').length,
    closed:data.audits.filter(a=>a.status==='Closed').length
  }), [data.audits])

  const columns = [
    {
      key: 'code', label: 'Audit', sortable: true,
      render: (a) => (
        <div>
          <div className="cell-strong">{a.code}</div>
          <div className="cell-sub ellipsis" style={{ maxWidth: 300 }} title={a.title}>{a.title}</div>
        </div>
      )
    },
    { key: 'type', label: 'Type', sortable: true, render: (a) => <><TypeBadge t={a.type} /><div className="cell-sub">{a.auditMode || 'Not specified'}</div></> },
    {
      key: 'department', label: 'Department', sortable: true, sort: (a) => deptName(a.departmentId),
      render: (a) => <span style={{ color: 'var(--text-2)' }}>{deptName(a.departmentId)}{a.unitName&&<div className="cell-sub">{a.unitName}</div>}</span>
    },
    { key: 'leadAuditorName', label: 'Lead', sortable: true, render: (a) => a.leadAuditorName || <span className="muted">Unassigned</span> },
    {
      key: 'progress', label: 'Progress', num: true, sortable: true, sort: (a) => suggestedProgress(a),
      render: (a) => {
        const p = suggestedProgress(a)
        return (
          <div className="flex" style={{ gap: 7 }}>
            <Progress value={p} className={p >= 80 ? 'success' : p >= 40 ? 'warning' : 'bad'} />
            <span className="small bold num">{p}%</span>
          </div>
        )
      }
    },
    { key: 'status', label: 'Status', sortable: true, render: (a) => <Badge kind={a.status}>{a.status}</Badge> },
    {
      key: 'endDate', label: 'Ends', sortable: true, sort: (a) => a.endDate,
      render: (a) => {
        const d = daysFromNow(a.endDate)
        return (
          <span className="nowrap">
            {fmtDate(a.endDate)}
            {['In Progress', 'Under Review'].includes(a.status) && d < 0 && <span className="badge danger" style={{ marginLeft: 6 }}>late</span>}
          </span>
        )
      }
    },
    { key: 'allocatedBudget', label: 'Budget', num: true, sortable: true, render: (a) => <span className="num">{fmtINRCompact(a.allocatedBudget)}</span> }
  ]

  return (
    <div>
      <PageHead
        title="Audits"
        sub={`${data.audits.length} scoped engagements · Fieldwork completion and authorized closure are separate`}
        actions={<>
          {canRoute(currentUser, '/planning') && <button className="btn btn-secondary" onClick={() => navigate('/planning?tab=plan')}>Open in Planning</button>}
          <PrintButton label="Print" title="Print this registry (or save as PDF)" />
        </>}
      />
      <div className="grid grid-5 mb-3">
        <StatCard label="In Progress" icon={{ glyph: <PlayCircle size={16} />, color: '#b45f06' }} value={counts.inProgress} strip="#d97706" onClick={() => selectStatus('In Progress')} foot="field work ongoing" />
        <StatCard label="Under Review" icon={{ glyph: <Clock size={16} />, color: '#70428a' }} value={counts.review} strip="#8b53ac" onClick={() => selectStatus('Under Review')} foot="awaiting approval" />
        <StatCard label="Upcoming" icon={{ glyph: <Calendar size={16} />, color: '#036dc9' }} value={counts.upcoming} strip="#0488fb" onClick={() => selectStatus('Upcoming')} foot="planned & scheduled" />
        <StatCard label="Completed" icon={{ glyph: <CheckCircle2 size={16} />, color: '#0b7f58' }} value={counts.completed} strip="#0f9d6e" onClick={() => selectStatus('Completed')} foot="fieldwork approved; closure pending" />
        <StatCard label="Closed" icon={{ glyph: <Archive size={16} />, color: '#5d5266' }} value={counts.closed} strip="#8d7f9a" onClick={() => selectStatus('Closed')} foot="authorized closure recorded" />
      </div>

      {currentUser.role === 'coordinator' && (
        <div className="card mb-3">
          <div className="card-head">
            <h3>Office Record Requests</h3>
            <span className="hint">{(data.recordRequests || []).length} assigned</span>
          </div>
          <div className="card-pad">
            {(data.recordRequests || []).length === 0 ? (
              <p className="muted small mb-0">No requests assigned to your current office.</p>
            ) : (
              <div className="sub-item-list">
                {(data.recordRequests || []).map((r) => (
                  <div className="sub-item flex-between wrap" style={{ gap: 10 }} key={r.id}>
                    <div>
                      <div className="small bold">{data.audits.find((a) => a.id === r.auditId)?.code} · {r.authority}</div>
                      <div className="tiny muted">Due {fmtDate(r.deadline)} · {r.items.filter((i) => i.status === 'Accepted').length}/{r.items.length} accepted</div>
                    </div>
                    <div className="flex" style={{ gap: 8 }}>
                      <Badge kind={r.status}>{r.status}</Badge>
                      <button className="btn btn-secondary btn-sm" onClick={() => navigate('/audit/' + r.auditId + '?tab=requests&request=' + encodeURIComponent(r.id))}>Open request</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      <DataTable
        rows={rows}
        columns={columns}
        searchKeys={['code', 'title', 'leadAuditorName','unitName','studyProcess', (a) => deptName(a.departmentId)]}
        searchPlaceholder="Search audits by code, title, lead or department…"
        filters={[
          { value: statusF, onChange: setStatusF, options: [{ value: 'all', label: 'All statuses' }, ...['Planned', 'Scheduled', 'In Progress', 'Under Review', 'Completed', 'Closed'].map((s) => ({ value: s, label: s })), { value: 'Upcoming', label: 'Upcoming (planned & scheduled)' }, { value: 'Completed+Closed', label: 'Completed or Closed' }] },
          { value: typeF, onChange: setTypeF, options: [{ value: 'all', label: 'All types' }, ...['Financial', 'Performance', 'Compliance', 'IT', 'Forensic'].map((t) => ({ value: t, label: t }))] },
          { value: methodF, onChange: setMethodF, options: [{value:'all',label:'All methods'},...AUDIT_MODES.map(m=>({value:m,label:m})),{value:'unspecified',label:'Not specified'}] },
          { value: deptF, onChange: setDeptF, options: [{ value: 'all', label: 'All departments' }, ...data.departments.map((d) => ({ value: d.id, label: d.name }))] },
          {label:'Financial year',value:fyF,onChange:setFyF,options:[{value:'all',label:'All financial years'},...[...new Set(data.audits.map(a=>a.fiscalYear).filter(Boolean))].sort().reverse().map(value=>({value,label:value}))]}
        ]}
        onReset={() => selectStatus('all')}
        actions={a=><button className="btn btn-secondary btn-sm" onClick={()=>navigate('/audit/'+a.id)}>View</button>}
        rowClick={(a) => navigate(`/audit/${a.id}`)}
        csvName="audits"
        emptyTitle="No audits match"
        emptySub="Adjust the filters, or create a new audit from Audit Planning."
      />
    </div>
  )
}

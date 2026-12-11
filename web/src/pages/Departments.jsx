import OfficeDirectory from '../components/OfficeDirectory'
import {officeRows} from '../lib/officeDirectory.js'
import {complianceCases} from '../lib/complianceCases.js'
import {ORGANIZATION_TYPES} from '../lib/upDirectory.js'
import DepartmentUnits from '../components/DepartmentUnits'
// Departments - registry with full management (add / edit / deactivate /
// delete) and a detail profile with units, audits, findings and documents.
import { useMemo, useState } from 'react'
import { useData } from '../context/DataContext'
import { navigate } from '../lib/router'
import {
  Badge, DataTable, PageHead, Modal, ConfirmDialog, StatCard, KV, TypeBadge, Progress, SectionTitle, Avatar, Tabs
} from '../components/ui'
import { uid, fmtDate, fmtINRCompact } from '../lib/utils'
import { suggestedProgress } from '../lib/ai'
import { requireAction, references, departmentFields } from '../lib/planningRules.js'
import { Building2, CheckCircle2, XCircle, AlertCircle, Clock, FileText, Pause, Play, Edit3, Trash2, Plus } from 'lucide-react'

export default function Departments() {
  const { data, guardedRecord, currentUser, toast, can } = useData()
  const [statusF, setStatusF] = useState('all')
  const [typeF, setTypeF] = useState('all')
  const [showOffices,setShowOffices]=useState(false)
  const [findingF,setFindingF]=useState('all')
  const [districtF,setDistrictF]=useState('all')
  const [cityF,setCityF]=useState('all')
  const [activityF,setActivityF]=useState('all')
  const offices=useMemo(()=>officeRows(data.departments),[data.departments])
  const districtOptions=[...new Map(offices.filter(o=>o.districtId).map(o=>[o.districtId,o.district])).entries()].sort((a,b)=>a[1].localeCompare(b[1]))
  const openIds=useMemo(()=>new Set(data.findings.filter(f=>!['Resolved','Closed','Disposed'].includes(f.status)).map(f=>f.departmentId)),[data.findings])
  const [editing, setEditing] = useState(null)
  const [confirmDel, setConfirmDel] = useState(null)

  const cityOptions=[...new Set(data.departments.map(d=>d.city).filter(Boolean))].sort((a,b)=>a.localeCompare(b))
  const activeAuditIds=useMemo(()=>new Set(data.audits.filter(a=>['In Progress','Under Review'].includes(a.status)).map(a=>a.departmentId)),[data.audits])
  const rows = useMemo(
    () => data.departments.filter((d) =>
      (statusF === 'all' || (d.status || 'Active') === statusF) &&
      (typeF === 'all' || (d.organizationType || 'Unclassified') === typeF) &&
      (findingF==='all'||(findingF==='open'?openIds.has(d.id):!openIds.has(d.id))) &&
      (districtF==='all'||offices.some(o=>o.departmentId===d.id&&o.districtId===districtF)) &&
      (cityF==='all'||(d.city||'')===cityF) &&
      (activityF==='all'||(activityF==='active'?activeAuditIds.has(d.id):!activeAuditIds.has(d.id)))
    ),
    [data.departments, statusF, typeF, findingF, districtF, cityF, activityF, openIds, offices, activeAuditIds]
  )

  const stats = (d) => {
    const audits = data.audits.filter((a) => a.departmentId === d.id)
    const findings = data.findings.filter((f) => f.departmentId === d.id)
    const obs = complianceCases(data.observations,data.findings).filter((o) => o.departmentId === d.id)
    return {
      audits: audits.length,
      active: audits.filter((a) => ['In Progress', 'Under Review'].includes(a.status)).length,
      openFindings: findings.filter((f) => !['Resolved', 'Closed','Disposed'].includes(f.status)).length,
      openObs: obs.filter((o) => o.status !== 'Resolved').length
    }
  }

  const stores=['users','rolePermissions','audits','findings','observations','reports','documents','transactions']
  const saveDept=async form=>{
    const id=form.id||uid('d')
    try{await guardedRecord('departments',id,stores,(old,rows)=>{requireAction(rows,currentUser.id,'department.manage');if(form.id&&!old)throw new Error('Department no longer exists.');return departmentFields(form,old,rows,id)},{logAction:form.id?'Updated department':'Added department',logDetail:form.name});setEditing(null);toast(form.id?'Department updated':'Department added')}catch(error){toast(error.message,'error')}
  }
  const toggleStatus=async d=>{
    try{const updated=await guardedRecord('departments',d.id,stores,(old,rows)=>{requireAction(rows,currentUser.id,'department.manage');if(!old)throw new Error('Department no longer exists.');return {...old,status:(old.status||'Active')==='Active'?'Inactive':'Active'}},{logAction:'Changed department status',logDetail:d.name});toast(d.name+' marked '+updated.status)}catch(error){toast(error.message,'error')}
  }
  const deleteDept=async()=>{
    try{await guardedRecord('departments',confirmDel.id,stores,(old,rows)=>{requireAction(rows,currentUser.id,'department.manage');if(!old)throw new Error('Department no longer exists.');const refs=references(rows,'departmentId',old.id);if(refs.length||old.units?.length||old.systemStudies?.length)throw new Error('Department has linked records or units; deactivate instead. '+refs.map(([name,n])=>name+' ('+n+')').join(', '));return null},{logAction:'Deleted department',logDetail:confirmDel.name});setConfirmDel(null);toast('Department deleted')}catch(error){toast(error.message,'error');setConfirmDel(null)}
  }

  return (
    <div>
      <PageHead
        title="Departments & Offices"
        sub={`${data.departments.length} departments in the audit universe`}
        actions={can('department.manage') && <button className="btn btn-primary" onClick={() => setEditing({ new: true })}><Plus size={14} /> Add Department</button>}
      />

      <div className="grid grid-4 mb-3">
        <StatCard label="All Departments" icon={{ glyph: <Building2 size={16} />, color: '#70428a' }} value={data.departments.length} strip="#8b53ac" onClick={() => {setShowOffices(false);setStatusF('all');setTypeF('all');setFindingF('all');setDistrictF('all');setCityF('all');setActivityF('all')}} foot="in the audit universe" />
        <StatCard label="Active" icon={{ glyph: <CheckCircle2 size={16} />, color: '#0b7f58' }} value={data.departments.filter((d) => (d.status || 'Active') === 'Active').length} strip="#0f9d6e" onClick={() => {setShowOffices(false);setStatusF('Active');setTypeF('all');setFindingF('all');setDistrictF('all');setCityF('all');setActivityF('all')}} foot="auditable" />
        <StatCard label="Inactive" icon={{ glyph: <XCircle size={16} />, color: '#8d7f9a' }} value={data.departments.filter((d) => d.status === 'Inactive').length} strip="#8d7f9a" onClick={() => {setShowOffices(false);setStatusF('Inactive');setTypeF('all');setFindingF('all');setDistrictF('all');setCityF('all');setActivityF('all')}} foot="deactivated" />
        <StatCard label="With Open Findings" icon={{ glyph: <AlertCircle size={16} />, color: '#cc004e' }} value={data.departments.filter((d) => data.findings.some((f) => f.departmentId === d.id && !['Resolved', 'Closed','Disposed'].includes(f.status))).length} strip="#ff3381" foot="unresolved findings" onClick={()=>{setShowOffices(false);setStatusF('all');setTypeF('all');setDistrictF('all');setCityF('all');setActivityF('all');setFindingF('open')}} />
      </div>

      <Tabs tabs={[{key:'departments',label:'Department list'},{key:'offices',label:'Office directory'}]} active={showOffices?'offices':'departments'} onChange={key=>setShowOffices(key==='offices')}/>
      {showOffices ? <OfficeDirectory departments={data.departments}/> : <>

      <DataTable
        rows={rows}
        columns={[
          {
            key: 'name', label: 'Department', sortable: true,
            render: (d) => (
              <div>
                <div className="cell-strong">{d.name}</div>
                <div className="cell-sub">{d.code} · {d.organizationType||'Unclassified'} · {d.headDesignation}</div>
              </div>
            )
          },
          { key: 'headName', label: 'Head', sortable: true, render: (d) => <span className="small">{d.headName}</span> },
          { key: 'annualBudget', label: 'Annual Budget', num: true, sortable: true, render: (d) => <span className="num">{fmtINRCompact(d.annualBudget)}</span> },
          { key: 'employeeCount', label: 'Staff', num: true, sortable: true, render: (d) => <span className="num">{(d.employeeCount||0).toLocaleString('en-IN')}</span> },
          { key: 'units', label: 'Units', num: true, sortable: true, sort: (d) => (d.units || []).length, render: (d) => (d.units || []).length },
          { key: 'audits', label: 'Audits', num: true, sortable: true, sort: d=>stats(d).audits, exportValue: d=>stats(d).audits, render: (d) => stats(d).audits },
          { key: 'openFindings', label: 'Open Findings', num: true, sortable: true, sort: d=>stats(d).openFindings, exportValue: d=>stats(d).openFindings, render: (d) => stats(d).openFindings },
          { key: 'status', label: 'Status', sortable: true, exportValue: d=>d.status||'Active', render: (d) => <Badge kind={d.status || 'Active'}>{d.status || 'Active'}</Badge> },
          {
            key: '__actions', label: '', render: (d) => (
              <div className="row-actions">
                <button className="btn btn-secondary btn-sm" title="Open profile" onClick={() => navigate(`/department/${d.id}`)}>View</button>
                {can('department.manage') && (
                  <>
                    <button className="btn-icon" title={(d.status || 'Active') === 'Active' ? 'Deactivate' : 'Activate'} aria-label={(d.status || 'Active') === 'Active' ? 'Deactivate' : 'Activate'} onClick={() => toggleStatus(d)}>
                      {(d.status || 'Active') === 'Active' ? <Pause size={14} /> : <Play size={14} />}
                    </button>
                    <button className="btn-icon" title="Edit" aria-label="Edit" onClick={() => setEditing(d)}><Edit3 size={14} /></button>
                    <button className="btn-icon danger" title="Delete" aria-label="Delete" onClick={() => setConfirmDel(d)}><Trash2 size={14} /></button>
                  </>
                )}
              </div>
            )
          }
        ]}
        searchKeys={['name', 'code', 'headName', 'headDesignation']}
        searchPlaceholder="Search departments…"
        filters={[
          { value: statusF, onChange: setStatusF, options: [{ value: 'all', label: 'All statuses' }, { value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }] },
          { label:'Department type',value: typeF, onChange: setTypeF, options: [{ value: 'all', label: 'All department types' }, ...[...new Set([...ORGANIZATION_TYPES,'Unclassified'])].map(type => ({ value: type, label: type }))] },
          {label:'District with registered offices',value:districtF,onChange:setDistrictF,options:[{value:'all',label:'All districts'},...districtOptions.map(([value,label])=>({value,label}))]},
          {label:'Headquarters city',value:cityF,onChange:setCityF,options:[{value:'all',label:'All cities'},...cityOptions.map(value=>({value,label:value}))]},
          {label:'Finding position',value:findingF,onChange:setFindingF,options:[{value:'all',label:'All finding positions'},{value:'open',label:'With open findings'},{value:'none',label:'No open findings'}]},
          {label:'Audit activity',value:activityF,onChange:setActivityF,options:[{value:'all',label:'All departments'},{value:'active',label:'With active audits'},{value:'none',label:'No active audits'}]}
        ]}
        toolbarExtra={<button className="btn btn-secondary btn-sm" onClick={()=>{setStatusF('all');setTypeF('all');setDistrictF('all');setCityF('all');setFindingF('all');setActivityF('all')}}>Reset filters</button>}
        rowClick={(d) => navigate(`/department/${d.id}`)}
        csvName="departments"
        emptyTitle="No departments"
        emptySub="Add a department to the audit universe."
      /></>}

      {editing && (
        <DeptModal
          dept={editing.new ? null : editing}
          onClose={() => setEditing(null)}
          onSave={saveDept}
        />
      )}
      <ConfirmDialog
        open={!!confirmDel} onClose={() => setConfirmDel(null)}
        title="Delete department" danger confirmLabel="Delete"
        message={`Delete "${confirmDel ? confirmDel.name : ''}"? Historical audits and findings keep their records.`}
        onConfirm={deleteDept}
      />
    </div>
  )
}

function DeptModal({ dept, onClose, onSave }) {
  const isNew = !dept
  const [f, setF] = useState(() => ({
    id: dept ? dept.id : null,
    code: dept ? dept.code : '',
    name: dept ? dept.name : '',
    organizationType:dept?.organizationType||(dept?'Unclassified':'Department'),
    headName: dept ? dept.headName : '',
    headDesignation: dept ? dept.headDesignation : '',
    annualBudget: dept ? dept.annualBudget / 1e7 : '',
    employeeCount: dept ? dept.employeeCount : '',
    contactEmail: dept ? dept.contactEmail : '',
    contactPhone: dept ? dept.contactPhone : '',
    address: dept ? dept.address : '',
    city: dept ? dept.city : 'Lucknow',
    established: dept ? dept.established : new Date().getFullYear(),
    status: dept ? dept.status || 'Active' : 'Active'
  }))
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  return (
    <Modal
      open onClose={onClose} title={isNew ? 'Add Department' : `Edit — ${dept.name}`} size="md"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!f.name.trim() || !f.code.trim()} onClick={() => onSave({ ...f, annualBudget: Number(f.annualBudget) * 1e7 })}>
            {isNew ? 'Add Department' : 'Save Changes'}
          </button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field span-all">
          <label>Department name <span className="req">*</span></label>
          <input className="input" value={f.name} onChange={(e) => set('name', e.target.value)} />
        </div>
        <div className="field">
          <label>Code <span className="req">*</span></label>
          <input className="input" value={f.code} onChange={(e) => set('code', e.target.value)} placeholder="e.g. PWD" />
        </div>
        <div className="field"><label htmlFor="department-kind">Organization type</label><select id="department-kind" className="select" value={f.organizationType} onChange={e=>set('organizationType',e.target.value)}>{ORGANIZATION_TYPES.map(k=><option key={k}>{k}</option>)}</select></div>
        <div className="field">
          <label>Status</label>
          <select className="select" value={f.status} onChange={(e) => set('status', e.target.value)}>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
        <div className="field">
          <label>Head name</label>
          <input className="input" value={f.headName} onChange={(e) => set('headName', e.target.value)} />
        </div>
        <div className="field">
          <label>Head designation</label>
          <input className="input" value={f.headDesignation} onChange={(e) => set('headDesignation', e.target.value)} />
        </div>
        <div className="field">
          <label>Annual budget (₹ crore)</label>
          <input className="input" type="number" min="0" value={f.annualBudget} onChange={(e) => set('annualBudget', e.target.value)} />
        </div>
        <div className="field">
          <label>Employee count</label>
          <input className="input" type="number" min="0" value={f.employeeCount} onChange={(e) => set('employeeCount', e.target.value)} />
        </div>
        <div className="field">
          <label>Contact email</label>
          <input className="input" type="email" value={f.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} />
        </div>
        <div className="field">
          <label>Contact phone</label>
          <input className="input" value={f.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} />
        </div>
        <div className="field">
          <label>City</label>
          <input className="input" value={f.city} onChange={(e) => set('city', e.target.value)} />
        </div>
        <div className="field">
          <label>Established</label>
          <input className="input" type="number" min="1900" max="2100" value={f.established} onChange={(e) => set('established', e.target.value)} />
        </div>
        <div className="field span-all">
          <label>Address</label>
          <input className="input" value={f.address} onChange={(e) => set('address', e.target.value)} />
        </div>
      </div>
    </Modal>
  )
}

/* ======================================================================== */
/* Department detail                                                         */
/* ======================================================================== */
export function DepartmentDetail({ id }) {
  const { data } = useData()
  const dept = data.departments.find((d) => d.id === id)
  if (!dept) {
    return (
      <div className="card"><div className="empty"><div className="t">Department not found</div></div></div>
    )
  }
  const audits = data.audits.filter((a) => a.departmentId === id)
  const findings = data.findings.filter((f) => f.departmentId === id)
  const obs = complianceCases(data.observations,data.findings).filter((o) => o.departmentId === id)
  const docs = data.documents.filter((d) => d.departmentId === id)
  const coordinators = data.users.filter((u) => u.role === 'coordinator' && u.departmentId === id)

  return (
    <div>
      <PageHead
        backTo="/departments"
        title={dept.name}
        sub={`${dept.code} · ${dept.headDesignation} · ${dept.city || ''} · ${dept.status || 'Active'}`}
        actions={<Badge kind={dept.status || 'Active'}>{dept.status || 'Active'}</Badge>}
      />

      <div className="grid grid-4 mb-3">
        <StatCard label="Audits" icon={{ glyph: <Building2 size={16} />, color: '#70428a' }} value={audits.length} strip="#8b53ac" foot={`${audits.filter((a) => ['In Progress', 'Under Review'].includes(a.status)).length} active`} onClick={() => navigate('/audits')} />
        <StatCard label="Open Findings" icon={{ glyph: <AlertCircle size={16} />, color: '#cc004e' }} value={findings.filter((f) => !['Resolved', 'Closed','Disposed'].includes(f.status)).length} strip="#ff3381" foot={`${findings.length} total`} onClick={() => navigate('/findings')} />
        <StatCard label="Open Observations" icon={{ glyph: <Clock size={16} />, color: '#b45f06' }} value={obs.filter((o) => o.status !== 'Resolved').length} strip="#d97706" foot={`${obs.filter((o) => o.status === 'Resolved').length} resolved`} onClick={() => navigate('/compliance')} />
        <StatCard label="Documents" icon={{ glyph: <FileText size={16} />, color: '#036dc9' }} value={docs.length} strip="#0488fb" foot="in the repository" onClick={() => navigate('/documents')} />
      </div>

      <div className="detail-grid">
        <div className="flex-col" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head"><h3>Audit History</h3><span className="hint">all engagements with this department</span></div>
            <div className="table-scroll">
              <table className="table">
                <thead><tr><th>Audit</th><th>Type</th><th>Status</th><th style={{ width: 120 }}>Progress</th><th>Ends</th><th>View</th></tr></thead>
                <tbody>
                  {audits.length === 0 && <tr><td colSpan={6}><div className="empty"><div className="t">No audits yet</div></div></td></tr>}
                  {audits.map((a) => {
                    const p = suggestedProgress(a)
                    return (
                      <tr key={a.id} className="clickable" onClick={() => navigate(`/audit/${a.id}`)}>
                        <td><div className="cell-strong">{a.code}</div><div className="cell-sub ellipsis" style={{ maxWidth: 220 }}>{a.title}</div></td>
                        <td><TypeBadge t={a.type} /></td>
                        <td><Badge kind={a.status}>{a.status}</Badge></td>
                        <td><div className="flex" style={{ gap: 6 }}><Progress value={p} className={p >= 80 ? 'success' : p >= 40 ? 'warning' : 'bad'} /><span className="tiny num bold">{p}%</span></div></td>
                        <td className="nowrap small">{fmtDate(a.endDate)}</td><td><button className="btn btn-secondary btn-sm" onClick={e=>{e.stopPropagation();navigate('/audit/'+a.id)}}>View</button></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <DepartmentUnits key={dept.id} dept={dept}/>
          <div className="card"><div className="card-head"><h3>System study & analysis</h3></div><div className="card-pad"><p className="small muted">{(dept.systemStudies||[]).length} process studies · {(dept.systemStudies||[]).filter(s=>s.status==='Approved').length} approved</p><button className="btn btn-secondary" onClick={()=>navigate('/department/'+dept.id+'/study')}>Open system studies</button></div></div>
        </div>

        <div className="flex-col" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head"><h3>Profile</h3></div>
            <div className="card-pad">
              <KV rows={[
                ['Code', dept.code],
                ['Head', `${dept.headName}`],
                ['Designation', dept.headDesignation],
                ['Annual budget', fmtINRCompact(dept.annualBudget)],
                ['Employees', (dept.employeeCount || 0).toLocaleString('en-IN')],
                ['Established', dept.established],
                ['Contact', dept.contactEmail],
                ['Phone', dept.contactPhone],
                ['Address', `${dept.address}${dept.city ? `, ${dept.city}` : ''}`]
              ]} />
            </div>
          </div>
          <div className="card">
            <div className="card-head"><h3>Coordinators</h3></div>
            <div className="card-pad flex-col" style={{ gap: 10 }}>
              {coordinators.length === 0 && <span className="muted small">No coordinator assigned.</span>}
              {coordinators.map((u) => (
                <div key={u.id} className="flex" style={{ gap: 10 }}>
                  <Avatar name={u.name} color={u.avatarColor} />
                  <div>
                    <div className="bold small">{u.name}</div>
                    <div className="muted tiny">{u.email}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="card-head"><h3>Compliance Posture</h3></div>
            <div className="card-pad">
              <KV rows={[
                ['Observations raised', obs.length],
                ['Resolved', obs.filter((o) => o.status === 'Resolved').length],
                ['Escalated', obs.filter((o) => o.status === 'Escalated').length],
                ['Critical findings', findings.filter((f) => f.severity === 'Critical').length],
                ['Amount involved (not assessed recovery)', fmtINRCompact(findings.reduce((s, f) => s + (f.amountInvolved || 0), 0))]
              ]} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

import {hasStateAuthority,hasWorkflowAuthority,isAdministrator} from '../lib/permissions.js'
import ReturnConsolidation from '../components/ReturnConsolidation.jsx'
import {useState,useEffect} from 'react'
import {useData} from '../context/DataContext'
import {returnPeriod,periodCommand,departmentReturnCommand,returnSnapshot,monthlyReviewOptions} from '../lib/returnRules.js'
import {uid} from '../lib/utils'
import {getQuery,useRoute,navigate} from '../lib/router'
import {indiaDay} from '../lib/appointmentRules.js'
import {canAccess} from '../lib/scopeRules.js'
import {PageHead,DataTable,Modal,Badge,SectionTitle,StatCard,Empty,Tabs} from '../components/ui'
import { RefreshIcon } from '@solar-icons/react/linear/refresh'
const stores=['returnPeriods','departmentReturns','departments','audits','findings','reports','annualPlans','committees','committeeMeetings']
const auditLabels={planned:'Planned',started:'Started',fieldworkComplete:'Fieldwork complete',issued:'Officially issued',closed:'Audit closed',unknownHistorical:'Unknown historical dates'}
const labels={part:'Part',opening:'Opening',additions:'Issued',disposed:'Disposed',reopened:'Reopened',closing:'Outstanding',unassessed:'Unassessed',amountInvolvedPaise:'Amount involved (₹)',confirmedPaise:'Recoverable (₹)',verifiedPaise:'Verified (₹)',adjustedPaise:'Adjusted (₹)',outstandingPaise:'Balance (₹)'}
const money=n=>((n||0)/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})
function Snapshot({s}){
 if(!s)return <Empty title="No saved snapshot" sub="Prepare or refresh the draft to calculate its source records."/>
 return <div className="return-snapshot"><p className="small muted">Reporting period {s.period.from} to {s.period.to} · Due {s.period.dueDate} · {s.period.reference}</p>
 <div className="grid grid-3 mb-3">{Object.entries(s.auditMetrics).map(([k,v])=><StatCard key={k} label={auditLabels[k]||k} value={v} strip={k==='unknownHistorical'?'#8d7f9a':k==='closed'?'#0f9d6e':'#8b53ac'}/>)}</div>
 <SectionTitle>Official objection movement</SectionTitle><DataTable rows={s.parts.map(x=>({...x,id:x.part}))} columns={['part','opening','additions','disposed','reopened','closing','unassessed'].map(k=>({key:k,label:labels[k],num:k!=='part'}))} csvName="return-para-counts"/>
 <SectionTitle>Financial recovery position</SectionTitle><DataTable rows={s.parts.map(x=>({...x,id:x.part}))} columns={['part','amountInvolvedPaise','confirmedPaise','verifiedPaise','adjustedPaise','outstandingPaise'].map(k=>({key:k,label:labels[k],num:k!=='part',render:x=>k==='part'?x[k]:money(x[k]),exportValue:x=>k==='part'?x[k]:x[k]/100}))} csvName="return-amounts-rupees"/>
 <SectionTitle>Exceptions and aging</SectionTitle><p className="small">Legacy unknown {s.legacyUnknown} · Unclassified {s.unclassified}</p><DataTable rows={s.parts.map(x=>({id:x.part,part:x.part,age0:x.aging[0],age1:x.aging[1],age2:x.aging[2],age3:x.aging[3]}))} columns={['part','age0','age1','age2','age3'].map((k,i)=>({key:k,label:['Part','0–30 days','31–90 days','91–365 days','366+ days'][i],num:i>0}))} compact/>
 <details className="card card-pad mt-2"><summary className="bold small">Supporting record references</summary>{Object.entries(s.support||{}).map(([k,v])=><p className="small muted" key={k}>{k}: {v.join(', ')||'None'}</p>)}</details></div>
}

/* --------------------------------------------------------------------------
   Shared return form + command actions, used by the list page and the
   return detail page.
   -------------------------------------------------------------------------- */
function useReturnActions(onSavedPeriod){
 const {data,currentUser,can,guardedRecord,toast}=useData()
 const [form,setForm]=useState(null),[busy,setBusy]=useState(false)
 const change=(key,value)=>setForm(f=>({...f,[key]:value}))
 const save=async()=>{setBusy(true);try{if(form.type==='period'){const p=returnPeriod(form.fy,form.kind,form.number);await guardedRecord('returnPeriods',p.id,stores,(old,rows,write,actor)=>periodCommand(old,{...form,id:p.id},rows,actor),{logAction:'Configured return period',logDetail:p.id,logRemarks:form.reason});onSavedPeriod&&onSavedPeriod(p.id)}
 else await guardedRecord('departmentReturns',form.id,stores,(old,rows,write,actor)=>departmentReturnCommand(old,form,rows,actor),{logAction:'Department return '+form.action,logDetail:form.id,logRemarks:form.reason});setForm(null);toast('Return action recorded.')}catch(e){toast(e.message,'error')}finally{setBusy(false)}}
 const openPeriod=()=>setForm({type:'period',fy:Number(indiaDay().slice(0,4))-(Number(indiaDay().slice(5,7))<4?1:0),kind:'Monthly',number:1,dueDate:'',reference:'',reason:'',revision:0})
 const editPeriod=x=>setForm({...x,type:'period',reason:''})
 const draft=(x,periodId,departmentId)=>setForm({type:'return',action:'save',id:x?.id||uid('return'),revision:x?.revision||0,periodId:x?.periodId||periodId,departmentId:x?.departmentId||departmentId||'',nil:!!x?.nil,narrative:x?.narrative||'',amendmentReason:'',reason:'',reference:''})
 const decide=(x,action)=>setForm({type:'return',action,id:x.id,revision:x.revision,reason:'',reference:''})
 const committeeReview=x=>setForm({type:'return',action:'committeeReview',id:x.id,revision:x.revision,meetingId:'',minutesVersion:'',reference:'',reason:''})
 return {data,currentUser,can,form,setForm,busy,change,save,openPeriod,editPeriod,draft,decide,committeeReview}
}
function ReturnFormModal({actions,periods,records}){
 const {data,currentUser,form,setForm,busy,change,save}=actions
 return <Modal open={!!form} size="lg" onClose={()=>!busy&&setForm(null)} title={form?.type==='period'?'Approved return period':form?.action==='save'?'Prepare department return':'Return '+form?.action} footer={<button className="btn btn-primary" disabled={busy} onClick={save}>Record</button>}>{form&&<>{form.type==='period'&&<><label className="field">FY starting year<input className="input" type="number" disabled={form.revision>0} value={form.fy} onChange={e=>change('fy',e.target.value)}/></label><label className="field">Period kind<select className="input" disabled={form.revision>0} value={form.kind} onChange={e=>change('kind',e.target.value)}><option>Monthly</option><option>Quarterly</option></select></label><label className="field">Period number (April = 1 / Q1)<input className="input" type="number" disabled={form.revision>0} value={form.number} onChange={e=>change('number',e.target.value)}/></label><label className="field">Approved due date<input type="date" className="input" value={form.dueDate} onChange={e=>change('dueDate',e.target.value)}/></label></>}{form.type==='return'&&form.action==='save'&&<><label><input type="checkbox" checked={form.nil} onChange={e=>change('nil',e.target.checked)}/> Explicit nil return</label><label className="field">Exceptions / anomalies<textarea className="textarea" value={form.narrative} onChange={e=>change('narrative',e.target.value)}/></label><label className="field">Amendment reason (if replacing accepted version)<input className="input" value={form.amendmentReason} onChange={e=>change('amendmentReason',e.target.value)}/></label></>}{form.action==='committeeReview'&&<label className="field">Confirmed monthly committee minutes<select className="input" value={form.meetingId} onChange={e=>{const x=monthlyReviewOptions(records.find(x=>x.id===form.id),data,currentUser).find(m=>m.meetingId===e.target.value);setForm(f=>({...f,meetingId:e.target.value,minutesVersion:x?.minutesVersion||''}))}}><option value="">Choose minutes</option>{monthlyReviewOptions(records.find(x=>x.id===form.id),data,currentUser).map(m=><option key={m.meetingId} value={m.meetingId}>{m.date} · {m.reference} · v{m.minutesVersion}</option>)}</select></label>}<label className="field">Reason<textarea className="textarea" value={form.reason} onChange={e=>change('reason',e.target.value)}/></label><label className="field">Official reference<input className="input" value={form.reference} onChange={e=>change('reference',e.target.value)}/></label></>}</Modal>
}

export default function Returns(){
 const {data,currentUser,can}=useData()
 const [period,setPeriod]=useState(''),[dept,setDept]=useState(''),[statusFilter,setStatusFilter]=useState('all'),[tab,setTab]=useState('department'),[livePreview,setLivePreview]=useState(false),[query,setQuery]=useState(''),[sort,setSort]=useState('newest')
 const route=useRoute(),state=hasStateAuthority(currentUser),showState=state||!!data.returnDirectives?.length
 const actions=useReturnActions(id=>setPeriod(id))
 const periods=data.returnPeriods||[]
 const requested=getQuery().get('return')
 const matching=(data.departmentReturns||[]).filter(x=>(!period||x.periodId===period)&&(!dept||x.departmentId===dept)),records=matching.filter(x=>statusFilter==='all'||(statusFilter==='draft_or_returned'?['Draft','Returned'].includes(x.status):x.status===statusFilter)).filter(x=>!query.trim()||[data.departments.find(d=>d.id===x.departmentId)?.name,x.ownerName,x.narrative,x.decisionReference,x.periodId].some(v=>String(v||'').toLowerCase().includes(query.trim().toLowerCase()))).sort((a,b)=>Number(b.id===requested)-Number(a.id===requested)||(sort==='department'?(data.departments.find(d=>d.id===a.departmentId)?.name||'').localeCompare(data.departments.find(d=>d.id===b.departmentId)?.name||''):String(b.submittedAt||b.periodId).localeCompare(String(a.submittedAt||a.periodId))||b.version-a.version))
 // Legacy deep links (?return=<id>) keep working: they now redirect to the
 // dedicated return detail page.
 useEffect(()=>{if(requested){setTab('department');setPeriod('');setDept('');setStatusFilter('all');setQuery('');navigate('/returns/'+encodeURIComponent(requested))}},[route,requested])
 const p=periods.find(x=>x.id===period),d=data.departments.find(x=>x.id===dept)
 const prepare=!!(p&&d&&hasWorkflowAuthority(currentUser)&&canAccess(currentUser,'returns.prepare',{departmentId:d.id},data))
 const {openPeriod,draft,decide,committeeReview}=actions
 return <div><PageHead title="Periodic Returns" sub="Configure reporting periods, prepare frozen submissions and track decisions" actions={state&&can('returns.period.manage')&&<button className="btn btn-primary" onClick={openPeriod}>+ Configure period</button>}/>
 <div className="grid grid-4 mb-3"><StatCard label="Configured Periods" icon={{glyph:'☰',color:'#70428a'}} value={periods.length} strip="#8b53ac" foot="approved reporting windows" onClick={()=>{setTab('department');setPeriod('');setDept('');setStatusFilter('all');setQuery('')}}/><StatCard label="Draft / Returned" icon={{glyph:'✎',color:'#8d7f9a'}} value={matching.filter(x=>['Draft','Returned'].includes(x.status)).length} strip="#8d7f9a" foot="in preparation" onClick={()=>{setTab('department');setStatusFilter('draft_or_returned')}}/><StatCard label="Submitted" icon={{glyph:'⏰',color:'#b45f06'}} value={matching.filter(x=>x.status==='Submitted').length} strip="#d97706" foot="awaiting decision" onClick={()=>{setTab('department');setStatusFilter('Submitted')}}/><StatCard label="Accepted" icon={{glyph:'✓',color:'#0b7f58'}} value={matching.filter(x=>x.status==='Accepted').length} strip="#0f9d6e" foot="frozen and accepted" onClick={()=>{setTab('department');setStatusFilter('Accepted')}}/></div>
 {showState&&<Tabs tabs={[{key:"department",label:"Department returns"},{key:"state",label:"Directorate & state"}]} active={tab} onChange={setTab}/>}
 <div className="card returns-filters mb-3"><div className="returns-filters-row">{tab==='department'&&<label className="rf-search"><span className="rf-cap">Search</span><span className="rf-search-wrap"><input className="input" aria-label="Search returns" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Department, owner or reference"/></span></label>}<label className="rf-field rf-period"><span className="rf-cap">Period</span><select className="input" aria-label="Reporting period" value={period} onChange={e=>setPeriod(e.target.value)}><option value="">All periods</option>{periods.map(x=><option key={x.id} value={x.id}>{x.fiscalYear} · {x.kind} {x.number} · {x.from}–{x.to}</option>)}</select></label>{tab==='department'&&<><label className="rf-field rf-dept"><span className="rf-cap">Department</span><select className="input" aria-label="Department" value={dept} onChange={e=>setDept(e.target.value)}><option value="">All scoped departments</option>{data.departments.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label className="rf-field rf-status"><span className="rf-cap">Status</span><select className="input" aria-label="Submission status" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">All statuses</option><option value="draft_or_returned">Draft / returned</option>{['Draft','Returned','Submitted','Accepted'].map(v=><option key={v}>{v}</option>)}</select></label><label className="rf-field rf-sort"><span className="rf-cap">Sort</span><select className="input" aria-label="Sort returns" value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Most recent</option><option value="department">Department</option></select></label></>}<button className="rf-reset" type="button" title="Reset all filters" aria-label="Reset all filters" onClick={()=>{setPeriod('');setDept('');setStatusFilter('all');setQuery('');setSort('newest')}}><RefreshIcon size={16}/></button><span className="rf-spacer"/>{p&&state&&can('returns.period.manage')&&<button className="btn btn-secondary btn-sm" onClick={()=>actions.editPeriod(p)}>Revise due date</button>}{tab==='department'&&prepare&&<button className="btn btn-primary btn-sm" onClick={()=>draft(null,period,dept)}>+ Prepare return</button>}</div><div className="returns-filters-foot">{p&&<span className="small muted">Approved due date {p.dueDate} · {p.reference}</span>}{tab==='department'&&<span className="small muted">{records.length} matching returns · submitted and accepted records use frozen values.</span>}{tab==='department'&&prepare&&<button className="btn btn-ghost btn-sm rf-preview-btn" onClick={()=>setLivePreview(v=>!v)}>{livePreview?'Hide live source preview':'Preview live source data'}</button>}</div>{tab==='department'&&prepare&&livePreview&&<div className="mt-2"><Snapshot s={returnSnapshot(data,dept,p)}/></div>}</div>{tab==='department'&&<>{records.map(x=><section className="card card-pad mb-3" key={x.id} id={'return-'+x.id}><div className="flex-between wrap"><div><h3>{data.departments.find(d=>d.id===x.departmentId)?.name||x.departmentId}</h3><p className="small muted mb-0">{periods.find(p=>p.id===x.periodId)?.fiscalYear||x.periodId} · {periods.find(p=>p.id===x.periodId)?.kind} · Version {x.version}</p></div><div className="flex wrap" style={{gap:8}}><Badge kind={x.status}>{x.status}</Badge>{x.nil&&<Badge>Nil</Badge>}{x.late&&<Badge kind="Overdue">Late</Badge>}</div></div><p className="small muted mt-2">Prepared by {x.ownerName} · {x.decisionReference||'No decision reference yet'}</p><div className="return-mini-grid mb-3">{[['Fieldwork complete',(x.snapshot||x.preview)?.auditMetrics?.fieldworkComplete],['Issued paras',(x.snapshot||x.preview)?.parts?.reduce((n,p)=>n+p.additions,0)],['Outstanding',(x.snapshot||x.preview)?.parts?.reduce((n,p)=>n+p.closing,0)],['Recovery balance','₹'+money((x.snapshot||x.preview)?.parts?.reduce((n,p)=>n+p.outstandingPaise,0))]].map(([label,value])=><div className="return-mini" key={label}><span>{label}</span><b>{value??'—'}</b></div>)}</div><div className="flex wrap" style={{gap:8}}><button className="btn btn-secondary btn-sm" onClick={()=>navigate('/returns/'+encodeURIComponent(x.id))}>View return</button>{monthlyReviewOptions(x,data,currentUser).length>0&&<button className="btn btn-secondary" onClick={()=>committeeReview(x)}>Record monthly committee review</button>}{x.ownerId===currentUser.id&&can('returns.prepare')&&['Draft','Returned'].includes(x.status)&&<><button className="btn btn-secondary" onClick={()=>draft(x)}>Refresh / edit draft</button><button className="btn btn-primary" onClick={()=>decide(x,'submit')}>Submit frozen return</button></>}{x.status==='Submitted'&&x.ownerId!==currentUser.id&&(currentUser.role==='director'||isAdministrator(currentUser))&&can('returns.review')&&<><button className="btn btn-primary" onClick={()=>decide(x,'accept')}>Accept return</button><button className="btn btn-secondary" onClick={()=>decide(x,'return')}>Return for correction</button></>}</div></section>)}
 {!records.length&&<Empty title="No matching returns" sub="Change the reporting period, department or status, or prepare a return when an approved period is selected."/>}</>}
 {tab==='state'&&showState&&<ReturnConsolidation period={p}/>}
 <ReturnFormModal actions={actions} periods={periods} records={records}/>
 </div>
}

/* ==========================================================================
   Department return detail page (/returns/:id) — replaces the old view modal.
   ========================================================================== */
export function ReturnDetail({id}){
 const {data,currentUser,can}=useData()
 const actions=useReturnActions()
 const {draft,decide,committeeReview}=actions
 const viewed=(data.departmentReturns||[]).find(x=>x.id===id)
 const periods=data.returnPeriods||[]
 if(!viewed){
  return <div><PageHead backTo="/returns" title="Return unavailable" sub="This record is outside your current scope or no longer exists."/><Empty title="Return unavailable" sub="This record is outside your current scope or no longer exists."><button className="btn btn-secondary" onClick={()=>navigate('/returns')}>Back to periodic returns</button></Empty></div>
 }
 return <div>
  <PageHead backTo="/returns" backLabel="Back to periodic returns" title={'Department return · v'+viewed.version} sub={data.departments.find(d=>d.id===viewed.departmentId)?.name||viewed.departmentId} actions={<>
   {viewed.ownerId===currentUser.id&&can('returns.prepare')&&['Draft','Returned'].includes(viewed.status)&&<button className="btn btn-primary" onClick={()=>decide(viewed,'submit')}>Submit frozen return</button>}
   {viewed.status==='Submitted'&&viewed.ownerId!==currentUser.id&&(currentUser.role==='director'||isAdministrator(currentUser))&&can('returns.review')&&<button className="btn btn-primary" onClick={()=>decide(viewed,'accept')}>Accept return</button>}
  </>}/>
  <div className="flex wrap mb-2" style={{gap:8}}><Badge kind={viewed.status}>{viewed.status}</Badge><span className="tag">{viewed.snapshot?'Frozen submission':'Draft preview'}</span>{viewed.nil&&<Badge>Nil</Badge>}{viewed.late&&<Badge kind="Overdue">Late</Badge>}</div>
  <p>{viewed.narrative||'No exception narrative recorded.'}</p>
  <Snapshot s={viewed.snapshot||viewed.preview}/>
  <SectionTitle>Review history</SectionTitle>
  {(viewed.history||[]).slice().reverse().map((h,i)=><div className="card card-pad mb-2" key={i}><b>{h.action}</b><p className="small muted mb-0">{h.at} · {data.users.find(u=>u.id===h.by)?.name||h.by} · {h.reference||''} · {h.reason||''}</p></div>)}
  {(viewed.committeeReviews||[]).map((v,i)=><p key={i} className="small">Monthly committee review · {v.date} · minutes v{v.minutesVersion} · {v.reference} · {v.reason}</p>)}
  <div className="flex wrap mt-3" style={{gap:8}}>
   {monthlyReviewOptions(viewed,data,currentUser).length>0&&<button className="btn btn-secondary" onClick={()=>committeeReview(viewed)}>Record monthly committee review</button>}
   {viewed.ownerId===currentUser.id&&can('returns.prepare')&&['Draft','Returned'].includes(viewed.status)&&<button className="btn btn-secondary" onClick={()=>draft(viewed)}>Refresh / edit draft</button>}
   {viewed.status==='Submitted'&&viewed.ownerId!==currentUser.id&&(currentUser.role==='director'||isAdministrator(currentUser))&&can('returns.review')&&<button className="btn btn-secondary" onClick={()=>decide(viewed,'return')}>Return for correction</button>}
  </div>
  <ReturnFormModal actions={actions} periods={periods} records={[viewed]}/>
 </div>
}

import {useState,useMemo,useId} from 'react'
import {useData} from '../context/DataContext'
import {officialMetrics} from '../lib/officialMetrics.js'
import {indiaDay} from '../lib/appointmentRules.js'
import {officeRows} from '../lib/officeDirectory.js'
import {DataTable,Progress} from './ui'
import {navigate,Link} from '../lib/router'

const initialFilters=()=>({asOf:indiaDay(),fy:'all',departmentId:'all',unitId:'all',districtId:'all',divisionId:'all',programmeKind:'all',part:'all',source:'all'})
const groups=[
 {title:'Audit lifecycle',items:[['completed','Fieldwork complete','primary'],['issued','Officially issued','info'],['closed','Audit closed','success']]},
 {title:'Audit paras',items:[['open','Outstanding paras','primary'],['disposed','Disposed paras','success'],['verified','Verified compliant','success'],['overdue','Overdue paras','danger']]}
]
const legacy=[['legacy','Legacy unknown','neutral'],['unclassified','Unclassified issued','neutral'],['unknownAudits','Unknown audit dates','neutral']]
const keys=[...groups.flatMap(g=>g.items),...legacy]
const auditKeys=['completed','issued','closed','unknownAudits']
const money=n=>'₹'+(n/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})
const percent=n=>n===null?'N/A':n.toFixed(1)+'%'

/* --------------------------------------------------------------------------
   OfficialMetricsSummary - compact strip for the dashboard. The dashboard no
   longer hosts the full official metrics panel; only the most relevant
   figures are surfaced here, each linking to the full metrics view in
   Analytics.
   -------------------------------------------------------------------------- */
export function OfficialMetricsSummary(){
 const {data}=useData()
 const f={asOf:indiaDay(),fy:'all',departmentId:'all',unitId:'all',districtId:'all',divisionId:'all',programmeKind:'all',part:'all',source:'all'}
 const m=useMemo(()=>officialMetrics(data,f),[data])
 const tiles=[
  {label:'Outstanding paras',value:String(m.open.length),tone:'primary',hint:'dated paras still outstanding'},
  {label:'Overdue paras',value:String(m.overdue.length),tone:'danger',hint:'past their response window'},
  {label:'Disposed paras',value:String(m.disposed.length),tone:'success',hint:'disposed or settled to date'},
  {label:'Verified compliance',value:percent(m.complianceRate),tone:'success',hint:`${m.verified.length} of ${m.findings.length} issued paras`},
  {label:'Recovery balance',value:'₹'+(m.recovery.balance/100).toLocaleString('en-IN',{maximumFractionDigits:0}),tone:'primary',hint:`recoverable ₹${(m.recovery.confirmed/100).toLocaleString('en-IN',{maximumFractionDigits:0})} · verified ₹${(m.recovery.verified/100).toLocaleString('en-IN',{maximumFractionDigits:0})}`}
 ]
 return <section className="card official-metrics-strip mb-3" aria-labelledby="official-metrics-strip-heading">
  <div className="card-head wrap"><div><h3 id="official-metrics-strip-heading">Official para position</h3><span className="hint">Dated records as of {f.asOf} (IST)</span></div><Link className="link small no-print" to="/analytics?tab=official">Full official metrics →</Link></div>
  <div className="card-pad official-metrics-strip-grid">
   {tiles.map(t=><button type="button" key={t.label} className={'official-strip-tile tone-'+t.tone} onClick={()=>navigate('/analytics?tab=official')} title="Open the full official metrics in Analytics">
    <span className="official-strip-label">{t.label}</span>
    <span className="official-strip-value num">{t.value}</span>
    <span className="official-strip-hint">{t.hint}</span>
   </button>)}
  </div>
 </section>
}

export default function OfficialMetrics({compact=false}){
 const {data}=useData()
 const [f,setF]=useState(initialFilters),[metric,setMetric]=useState('open')
 const [filtersOpen,setFiltersOpen]=useState(!compact),[drillOpen,setDrillOpen]=useState(!compact)
 const id=useId(),filterId=id+'-filters',drillId=id+'-records'
 const m=useMemo(()=>officialMetrics(data,f),[data,f]),offices=useMemo(()=>officeRows(data.departments),[data.departments])
 const opts=(rows,key,name)=>[...new Map(rows.filter(x=>x[key]).map(x=>[x[key],x[name]||x[key]])).entries()].sort((a,b)=>String(a[1]).localeCompare(String(b[1]),undefined,{numeric:true}))
 const select=(key,label,choices)=><label key={key} className="field"><span>{label}</span><select aria-label={'Metrics '+label} className="select" value={f[key]} onChange={e=>setF(prev=>({...prev,[key]:e.target.value}))}><option value="all">All</option>{choices.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
 const activeFilters=Object.entries(f).filter(([k,v])=>k==='asOf'?v!==indiaDay():v!=='all').length
 const rows=m[metric]||[],isAudit=auditKeys.includes(metric),label=keys.find(([k])=>k===metric)?.[1]
 const choose=k=>{setMetric(k);setDrillOpen(true)}
 const tile=([k,title,tone],secondary=false)=><button type="button" key={k} className={'official-metric-tile metric-tone-'+tone+(secondary?' official-metric-secondary':'')} aria-pressed={metric===k} aria-controls={drillOpen?drillId:undefined} onClick={()=>choose(k)}>
   <span className="official-metric-label">{title}</span>
   <span className="official-metric-value num">{m[k].length}</span>
   <span className="official-metric-arrow" aria-hidden="true">›</span>
 </button>
 return <section className="card official-metrics mb-3" aria-labelledby={id+'-heading'}>
  <div className="card-head wrap"><div><h3 id={id+'-heading'}>Official audit metrics</h3><div className="hint">Dated records in your current scope</div></div><div className="flex wrap no-print">
   <button type="button" className="btn btn-secondary btn-sm" aria-expanded={filtersOpen} aria-controls={filterId} onClick={()=>setFiltersOpen(v=>!v)}>{filtersOpen?'Hide filters':'More filters'}{activeFilters>0?' ('+activeFilters+')':''}</button>
   {activeFilters>0&&<button type="button" className="btn btn-secondary btn-sm" onClick={()=>setF(initialFilters())}>Reset filters</button>}
  </div></div>
  <div className="card-pad">
   <div className="official-metrics-toolbar">
    <label className="field"><span>As of (IST)</span><input aria-label="Metrics as of date" className="input" type="date" value={f.asOf} max={indiaDay()} onChange={e=>setF(prev=>({...prev,asOf:e.target.value}))}/></label>
    {select('fy','FY',opts(data.audits,'fiscalYear','fiscalYear'))}
    <div className="official-metrics-context small muted">FY refers to the audit programme cohort. Counts and the matching records use the same filters.</div>
   </div>
   <div id={filterId} className="official-metrics-filters" hidden={!filtersOpen}>
    {select('departmentId','Department',opts(data.departments,'id','name'))}
    {select('unitId','Office',opts(offices,'id','name'))}
    {select('districtId','District',opts(offices,'districtId','district'))}
    {select('divisionId','Division',opts(offices,'divisionId','division'))}
    {select('programmeKind','Programme kind',opts(data.audits,'programmeKind','programmeKind'))}
    {select('part','Part',[['II(A)','II(A)'],['II(B)','II(B)'],['Unclassified','Unclassified']])}
    {select('source','Source',opts(data.findings,'source','source'))}
   </div>
   <div className="official-metric-groups">
    {groups.map(g=><div key={g.title} className="official-metric-group"><h4>{g.title}</h4><div className={'official-metric-grid metric-grid-'+g.items.length}>{g.items.map(k=>tile(k))}</div></div>)}
   </div>
   <div className="official-metric-summary">
    <div className="official-summary-block">
     <span className="official-summary-label">Frozen coverage</span><strong className="num">{percent(m.coverage.rate)}</strong>
     <Progress value={m.coverage.rate??0} color="var(--primary)"/><span className="small muted">{m.coverage.covered} / {m.coverage.eligible} eligible auditees</span>
    </div>
    <div className="official-summary-block">
     <span className="official-summary-label">Verified compliance</span><strong className="num">{percent(m.complianceRate)}</strong>
     <Progress value={m.complianceRate??0} className="success"/><span className="small muted">{m.verified.length} / {m.findings.length} issued paras</span>
    </div>
    <div className="official-summary-block official-recovery">
     <span className="official-summary-label">Recovery position</span>
     <div className="official-recovery-values">
      <div><span>Recoverable</span><b className="num">{money(m.recovery.confirmed)}</b></div>
      <div><span>Verified</span><b className="num recovery-verified">{money(m.recovery.verified)}</b></div>
      <div><span>Balance</span><b className="num">{money(m.recovery.balance)}</b></div>
     </div>
     <span className="small muted">{m.recovery.unassessed} unassessed paras</span>
    </div>
   </div>
   <div className="official-legacy"><span className="small muted">Legacy and unclassified records</span><div className="official-legacy-grid">{legacy.map(k=>tile(k,true))}</div></div>
  </div>
  <div className="official-drilldown">
   <div className="card-head wrap"><div><h3>Filtered drilldown</h3><span className="hint">{label} · {rows.length} matching records</span></div>
    <button type="button" className="btn btn-secondary btn-sm no-print" aria-expanded={drillOpen} aria-controls={drillOpen?drillId:undefined} onClick={()=>setDrillOpen(v=>!v)}>{drillOpen?'Hide matching records':'Show matching records'}</button>
   </div>
   {drillOpen&&<div id={drillId}><DataTable key={metric} rows={rows} columns={[{key:isAudit?'code':'officialNumber',label:isAudit?'Audit':'Para',render:x=>x[isAudit?'code':'officialNumber']||x.id,exportValue:x=>x[isAudit?'code':'officialNumber']||x.id},{key:'title',label:'Title'},{key:'departmentId',label:'Department',render:x=>data.departments.find(d=>d.id===x.departmentId)?.name||x.departmentId},{key:isAudit?'fiscalYear':'part',label:isAudit?'FY':'Part'},{key:'status',label:'Current status'},{key:'__actions',label:'Open',render:x=><button className="btn btn-secondary btn-sm" onClick={()=>navigate('/audit/'+(isAudit?x.id:x.auditId)+(isAudit?'':'?tab=findings'))}>Open record</button>}]} csvName={'official-metrics-'+metric+'-'+f.asOf} emptyTitle="No matching dated records" compact minWidth={620}/></div>}
  </div>
  <div className="official-metrics-note small muted">Legacy totals are separate. Unknown denominators are N/A. Risk scores and anomaly flags are advisory; official risk scoring requires an approved assessment and human review.</div>
 </section>
}

import {useState,useMemo} from 'react'
import {useData} from '../context/DataContext'
import {officialMetrics} from '../lib/officialMetrics.js'
import {indiaDay} from '../lib/appointmentRules.js'
import {officeRows} from '../lib/officeDirectory.js'
import {DataTable,SectionTitle,StatCard} from './ui'
import {navigate} from '../lib/router'
export default function OfficialMetrics(){
 const {data,currentUser}=useData(),[f,setF]=useState({asOf:indiaDay(),fy:'all',departmentId:'all',unitId:'all',districtId:'all',divisionId:'all',programmeKind:'all',part:'all',source:'all'}),[metric,setMetric]=useState('open')
 const m=useMemo(()=>officialMetrics(data,f),[data,f]),offices=officeRows(data.departments),opts=(rows,id,name)=>[...new Map(rows.filter(x=>x[id]).map(x=>[x[id],x[name]||x[id]])).entries()]
 const select=(key,label,choices)=><label key={key} className="field">{label}<select aria-label={'Metrics '+label} className="input" value={f[key]} onChange={e=>setF({...f,[key]:e.target.value})}><option value="all">All</option>{choices.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
 const keys=[['completed','Fieldwork complete'],['issued','Officially issued'],['closed','Audit closed'],['open','Outstanding paras'],['disposed','Disposed paras'],['verified','Verified compliant'],['overdue','Overdue paras'],['legacy','Legacy unknown'],['unclassified','Unclassified issued'],['unknownAudits','Unknown audit dates']]
 const auditKeys=['completed','issued','closed','unknownAudits'],rows=m[metric]||[],isAudit=auditKeys.includes(metric)
 const money=n=>'₹'+(n/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})
 return <section className="card card-pad mb-3"><SectionTitle>Official audit metrics and filtered drilldown</SectionTitle><p className="small muted">Dated official records only. The FY is the audit programme cohort, not the calendar month of the event. Legacy totals are shown separately. Scope follows the current appointment; unknown denominators are N/A.</p>
 <div className="grid grid-4"><label className="field">As of (IST)<input aria-label="Metrics as of date" className="input" type="date" value={f.asOf} max={indiaDay()} onChange={e=>setF({...f,asOf:e.target.value})}/></label>{select('fy','FY',opts(data.audits,'fiscalYear','fiscalYear'))}{select('departmentId','Department',opts(data.departments,'id','name'))}{select('unitId','Office',opts(offices,'id','name'))}{select('districtId','District',opts(offices,'districtId','district'))}{select('divisionId','Division',opts(offices,'divisionId','division'))}{select('programmeKind','Programme kind',opts(data.audits,'programmeKind','programmeKind'))}{select('part','Part',[['II(A)','II(A)'],['II(B)','II(B)'],['Unclassified','Unclassified']])}{select('source','Source',opts(data.findings,'source','source'))}</div>
 <div className="grid grid-4 mb-2">{keys.map(([k,label])=><StatCard key={k} label={label} value={m[k].length} onClick={()=>setMetric(k)} foot={metric===k?'Selected drilldown':'Show matching records'}/>)}</div>
 <div className="grid grid-3"><p>Frozen coverage <b>{m.coverage.rate===null?'N/A':m.coverage.rate.toFixed(1)+'%'}</b> ({m.coverage.covered}/{m.coverage.eligible})</p><p>Verified compliance <b>{m.complianceRate===null?'N/A':m.complianceRate.toFixed(1)+'%'}</b> ({m.verified.length}/{m.findings.length})</p><p>Recoverable {money(m.recovery.confirmed)} · Verified {money(m.recovery.verified)} · Balance {money(m.recovery.balance)} · Unassessed {m.recovery.unassessed}</p></div>
 <SectionTitle>{keys.find(([k])=>k===metric)?.[1]} · {rows.length} matching records</SectionTitle>
 <DataTable rows={rows} columns={[{key:isAudit?'code':'officialNumber',label:isAudit?'Audit':'Para',render:x=>x[isAudit?'code':'officialNumber']||x.id},{key:'title',label:'Title'},{key:'departmentId',label:'Department',render:x=>data.departments.find(d=>d.id===x.departmentId)?.name||x.departmentId},{key:isAudit?'fiscalYear':'part',label:isAudit?'FY':'Part'},{key:'status',label:'Current status'},{key:'__open',label:'Open',render:x=><button className="btn btn-secondary btn-sm" onClick={()=>navigate('/audit/'+(isAudit?x.id:x.auditId)+(isAudit?'':'?tab=findings'))}>Open record</button>}]} csvName={'official-metrics-'+metric+'-'+f.asOf} emptyTitle="No matching dated records"/>
 <p className="small muted">Existing risk scores and anomaly flags are advisory; official risk scoring requires an approved assessment/formula and human review.</p>
 </section>
}

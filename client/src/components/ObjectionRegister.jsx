import {useState,useMemo} from 'react'
import {useData} from '../context/DataContext'
import {objectionRegisterRows,OBJECTION_FLOW_KEYS} from '../lib/dispositionRules.js'
import {recoveryTotals} from '../lib/recoveryRules.js'
import {navigate} from '../lib/router'
import {DataTable,PageHead,SectionTitle,StatCard} from './ui'
const labels={opening:'Opening',additions:'Issued',disposed:'Disposed',reopened:'Reopened',closing:'Outstanding'}
const order=['opening','additions','reopened','disposed','closing']
const totals=rows=>Object.fromEntries(order.map(k=>[k,rows.reduce((n,r)=>n+r[k],0)]))
const options=(values)=>[...new Set(values.filter(Boolean))].sort().map(v=>({value:v,label:v}))
export default function ObjectionRegister(){
 const {data}=useData()
 const day=new Date(Date.now()+19800000).toISOString().slice(0,10),year=Number(day.slice(0,4))-(Number(day.slice(5,7))<4?1:0)
 const [from,setFrom]=useState(year+'-04-01'),[to,setTo]=useState(day),[filters,setFilters]=useState({}),[flow,setFlow]=useState('all'),[group,setGroup]=useState(null)
 const set=(key,value)=>{setFilters(f=>({...f,[key]:value}));setGroup(null)}
 const valid=from&&to&&from<=to
 const candidates=useMemo(()=>data.findings.map(f=>{
  const a=data.audits.find(a=>a.id===f.auditId),d=data.departments.find(d=>d.id===f.departmentId),officeId=f.unitId||a?.unitId||'',unit=d?.units?.find(u=>u.id===officeId)
  const recovery=f.lifecycleVersion===1?recoveryTotals(f):null
  return {f,department:d?.name||f.departmentId,officeId,office:unit?.name||a?.unitName||'',district:a?.district||unit?.district||'',fy:a?.fiscalYear||'',source:f.source||'Unspecified',recovery:!recovery||recovery.confirmed===null?'Not assessed':recovery.balance>0?'Outstanding':'No outstanding balance'}
 }),[data.findings,data.audits,data.departments])
 const match=r=>(!filters.department||r.f.departmentId===filters.department)&&(!filters.office||r.officeId===filters.office)&&(!filters.district||r.district===filters.district)&&(!filters.fy||r.fy===filters.fy)&&(!filters.part||r.f.part===filters.part)&&(!filters.source||r.source===filters.source)&&(!filters.severity||r.f.severity===filters.severity)&&(!filters.recovery||r.recovery===filters.recovery)
 const matching=candidates.filter(match)
 const source=new Map(matching.map(r=>[r.f.id,r]))
 const details=valid?objectionRegisterRows(matching.map(r=>r.f),from,to).map(r=>{const c=source.get(r.id),age=Math.max(0,Math.floor((Date.parse(to)-Date.parse(r.issuedDay))/86400000));return {...r,department:c.department,office:c.office,fy:c.fy,title:c.f.title,number:c.f.officialNumber||'',severity:c.f.severity,source:c.source,age,recovery:c.recovery}}).filter(r=>!filters.age||(filters.age==='under1'?r.age<365:filters.age==='1to3'?r.age>=365&&r.age<1095:filters.age==='3to5'?r.age>=1095&&r.age<1825:r.age>=1825)):[]
 const aggregate=totals(details),groups=new Map()
 for(const r of details){const key=r.departmentId+'|'+r.part,g=groups.get(key)||{id:key,department:r.department,part:r.part,...totals([])};for(const k of OBJECTION_FLOW_KEYS)g[k]+=r[k];groups.set(key,g)}
 const visible=details.filter(r=>(!group||r.departmentId+'|'+r.part===group)&&(flow==='all'||r[flow]>0))
 const legacy=matching.filter(({f})=>f.lifecycleVersion!==1&&['Resolved','Closed'].includes(f.status)).length
 const officeOptions=[...new Map(candidates.filter(r=>r.officeId&&(!filters.department||r.f.departmentId===filters.department)).map(r=>[r.officeId,{value:r.officeId,label:r.office||r.officeId}])).values()]
 const filter=(key,label,opts)=><label key={key} className="field">{label}<select className="select" value={filters[key]||''} onChange={e=>{if(key==='department')setFilters(f=>({...f,department:e.target.value,office:''}));else set(key,e.target.value);setGroup(null)}}><option value="">All</option>{opts.map(x=><option key={x.value} value={x.value}>{x.label}</option>)}</select></label>
 const columns=order.map(key=>({key,label:labels[key],num:true}))
 return <div>
  <PageHead title="Audit Objection Register" sub="Dated official para movements and outstanding objections within your permitted scope" actions={<button className="btn btn-secondary" onClick={()=>navigate('/findings')}>Findings & Objections</button>}/>
  <div className="card card-pad mb-3"><SectionTitle>Register filters</SectionTitle><div className="form-grid">
   <label className="field">Period start<input className="input" aria-label="Objection period start" type="date" value={from} onChange={e=>{setFrom(e.target.value);setGroup(null)}}/></label>
   <label className="field">As of<input className="input" aria-label="Objection period end" type="date" value={to} onChange={e=>{setTo(e.target.value);setGroup(null)}}/></label>
   {filter('department','Department',data.departments.map(d=>({value:d.id,label:d.name})))}
   {filter('office','Office',officeOptions)}
   {filter('district','District',options(candidates.map(r=>r.district)))}
   {filter('fy','Audited financial year',options(candidates.map(r=>r.fy)))}
   {filter('part','Official part',options(['II(A)','II(B)']))}
   {filter('source','Source',options(candidates.map(r=>r.source)))}
   {filter('severity','Current severity',options(candidates.map(r=>r.f.severity)))}
   {filter('recovery','Current recovery status',options(['Not assessed','Outstanding','No outstanding balance']))}
   {filter('age','Age since issue as of date',[{value:'under1',label:'Under 1 year'},{value:'1to3',label:'1–3 years'},{value:'3to5',label:'3–5 years'},{value:'over5',label:'5 years or more'}])}
  </div><button className="btn btn-secondary btn-sm" onClick={()=>{setFilters({});setFlow('all');setGroup(null);setFrom(year+'-04-01');setTo(day)}}>Reset filters</button>
  <p className="small muted mt-2">Only dated issued official paras count. Opening + issued + reopened − disposed = outstanding. {legacy} historical legacy closures excluded in the selected metadata scope; no disposal decisions invented. Severity and recovery filters use current recorded metadata, not a reconstructed historical financial balance. Aging groups are reporting aids, not statutory deadlines.</p></div>
  {!valid?<p role="alert">Choose a valid date range.</p>:<>
  <div className="grid grid-5 mb-3">{order.map(k=><StatCard key={k} label={labels[k]} value={aggregate[k]} onClick={()=>{setFlow(k);setGroup(null)}} foot="View contributing paras"/>)}</div>
  <div className="card card-pad mb-3"><SectionTitle>Department and part summary</SectionTitle><DataTable rows={[...groups.values()]} columns={[{key:'department',label:'Department'},{key:'part',label:'Part'},...columns]} rowClick={r=>setGroup(r.id)} csvName="official-objection-bank" emptyTitle="No issued official paras for this period"/></div>
  <div className="card card-pad"><SectionTitle right={<button className="btn btn-secondary btn-sm" onClick={()=>{setFlow('all');setGroup(null)}}>Clear drilldown</button>}>Contributing official paras</SectionTitle><p className="small muted">{flow==='all'?'All movements and closing balances':labels[flow]}{group?' · '+(groups.get(group)?.department||'Selected department')+' · '+(groups.get(group)?.part||''):''}. Click a row to open its authoritative finding.</p>
   <DataTable rows={visible} columns={[{key:'number',label:'Para'},{key:'title',label:'Finding'},{key:'department',label:'Department'},{key:'office',label:'Office'},{key:'part',label:'Part'},{key:'issuedDay',label:'Issued date'},...columns,{key:'age',label:'Age (days)',num:true}]} searchKeys={['number','title','department','office','part']} rowClick={r=>navigate('/findings?finding='+encodeURIComponent(r.id))} csvName="official-objection-register-detail" emptyTitle="No matching official paras"/>
  </div></>}
 </div>
}

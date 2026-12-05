import {useState} from 'react'
import {useData} from '../context/DataContext'
import {objectionRegister} from '../lib/dispositionRules.js'
import {DataTable,SectionTitle} from './ui'
export default function ObjectionRegister(){
 const {data}=useData()
 const day=new Date(Date.now()+19800000).toISOString().slice(0,10),year=Number(day.slice(0,4))-(Number(day.slice(5,7))<4?1:0)
 const [from,setFrom]=useState(year+'-04-01'),[to,setTo]=useState(day)
 const rows=objectionRegister(data.findings,from,to).map(r=>({...r,id:r.departmentId+'-'+r.part,department:data.departments.find(d=>d.id===r.departmentId)?.name||r.departmentId}))
 const legacy=data.findings.filter(f=>f.lifecycleVersion!==1&&['Resolved','Closed'].includes(f.status)).length
 return <section className="card card-pad mb-3"><SectionTitle>Official objection bank</SectionTitle><p className="small muted">Opening + issued + reopened − disposed = closing. Only issued official paras with dated history count. {legacy} historical legacy closures excluded; no disposal decisions invented.</p><div className="flex wrap mb-2" style={{gap:12}}><label>From <input className="input" aria-label="Objection period start" type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>As of <input className="input" aria-label="Objection period end" type="date" value={to} onChange={e=>setTo(e.target.value)}/></label></div>{from>to?<p>Choose a valid date range.</p>:<DataTable rows={rows} columns={[{key:'department',label:'Department'},{key:'part',label:'Part'},...['opening','additions','disposed','reopened','closing'].map(key=>({key,label:key[0].toUpperCase()+key.slice(1),num:true}))]} csvName="official-objection-bank" emptyTitle="No issued official paras for this period"/>}</section>
}

import {useState} from 'react'
import {useData} from '../context/DataContext.jsx'
import {Modal} from './ui.jsx'
import {uid} from '../lib/utils.js'
import {correctiveActionCommand} from '../lib/correctiveActionRules.js'
export default function CorrectiveActions({id}){
 const {data,currentUser,can,guardedRecord,toast}=useData()
 const f=data.findings.find(x=>x.id===id),[form,setForm]=useState(null),[busy,setBusy]=useState(false)
 if(!f||f.lifecycleVersion!==1||!f.issuedAt)return null
 const tasks=f.correctiveActions||[],reply=(f.replyVersions||[]).at(-1)
 const editable=currentUser.role!=='coordinator'&&can('finding.close')&&!['Disposed','Closed','Resolved'].includes(f.status)
 const verified=reply?.verifiedAt&&['Compliant','Partially Compliant'].includes(reply.state)
 const input=(key,label,type='text')=><label className="field">{label}<input aria-label={label} className="input" type={type} value={form[key]||''} onChange={e=>setForm(x=>({...x,[key]:e.target.value}))}/></label>
 const save=async()=>{if(busy)return;setBusy(true);try{await guardedRecord('findings',id,['audits','departments'],(old,rows,write,actor)=>correctiveActionCommand(old,{...form,revision:f.revision||0},rows,actor),{logAction:'Corrective action '+form.action,logDetail:f.title,logRemarks:form.reason});toast('Corrective action recorded');setForm(null)}catch(e){toast(e.message,'error')}finally{setBusy(false)}}
 return <section className="card para-panel"><div className="para-panel-head"><h4>Corrective actions on this para</h4><span className="small muted">{tasks.filter(t=>t.state==='Open').length} open</span></div><div className="para-panel-body"><p className="small muted">One official reply and verification workflow. Individual task verification does not settle the objection.</p>{!tasks.length&&<p className="small muted">No individual actions recorded.</p>}{tasks.map(t=><div className="para-record" key={t.id}><div className="flex-between"><b>{t.title}</b><span className="badge">{t.state}</span></div><p className="small">Responsible: {t.owner} · Due: {t.dueDate}</p>{t.verifiedReplyVersion&&<p className="small">Verified against reply v{t.verifiedReplyVersion}: {t.verificationNote}</p>}{editable&&verified&&t.state==='Open'&&<button className="btn btn-secondary btn-sm" onClick={()=>setForm({action:'verify',id:t.id,replyVersion:reply.version,reason:''})}>Verify corrective action</button>}</div>)}{editable&&<button className="btn btn-primary btn-sm" onClick={()=>setForm({action:'add',id:uid('task'),title:'',owner:'',dueDate:''})}>+ Add corrective action</button>}</div>{form&&<Modal open title={form.action==='add'?'Add corrective action':'Verify corrective action'} onClose={()=>!busy&&setForm(null)} footer={<button className="btn btn-primary" disabled={busy} onClick={save}>Save action</button>}>{form.action==='add'?<>{input('title','Required action')}{input('owner','Responsible officer')}{input('dueDate','Action deadline','date')}</>:<>{<p>Official reply version {form.replyVersion}</p>}{input('reason','Verification remarks')}</>}</Modal>}</section>
}

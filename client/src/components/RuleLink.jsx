import {useState} from 'react'
import {useData} from '../context/DataContext'
import {referenceApplicable,linkReference} from '../lib/referenceRules.js'
import {assertParaEdit} from '../lib/officialParaRules.js'
import {assertFieldworkEditable} from '../lib/workflow.js'
import {canAccess} from '../lib/scopeRules.js'
import {canEditTask} from '../lib/fieldworkRules.js'
import {indiaDay} from '../lib/appointmentRules.js'
import {navigate} from '../lib/router'
export default function RuleLink({findingId,auditId,itemId}){
 const {data,currentUser,can,guardedRecord,toast}=useData(),[selected,setSelected]=useState(''),[busy,setBusy]=useState(false)
 const f=findingId?data.findings.find(x=>x.id===findingId):null,a=data.audits.find(x=>x.id===(f?.auditId||auditId)),item=f||a?.checklist?.find(x=>x.id===itemId)
 if(!a||!item)return null
 const day=a.startDate?.slice(0,10)||indiaDay(),options=(data.ruleReferences||[]).filter(x=>referenceApplicable(x,a,day))
 const editable=['Planned','Scheduled','In Progress'].includes(a.status)&&(f?can('finding.create')&&f.raisedBy===currentUser.id&&!f.issuedAt&&f.classificationState!=='Classified':can('audit.execute')&&canEditTask(a,item,currentUser)&&!['Completed','N/A'].includes(item.status))
 const save=async()=>{setBusy(true);try{await guardedRecord(f?'findings':'audits',f?.id||a.id,['audits','departments','ruleReferences'],(old,rows,write,actor)=>{
  const audit=f?rows.audits.find(x=>x.id===old.auditId):old;assertFieldworkEditable(audit)
  const rule=rows.ruleReferences.find(x=>x.id===selected),date=audit.startDate?.slice(0,10)||indiaDay()
  if(f){assertParaEdit(old,actor);if(!canAccess(actor,'finding.create',old,rows)||old.revision!==f.revision)throw Error('Para changed or unavailable.');return {...linkReference(old,rule,audit,date),revision:(old.revision||0)+1}}
  const live=old.checklist.find(x=>x.id===itemId);if(!live||live.revision!==item.revision||!canAccess(actor,'audit.execute',old,rows)||!canEditTask(old,live,actor)||['Completed','N/A'].includes(live.status))throw Error('Checklist item changed or locked.')
  const next=linkReference(live,rule,old,date)
  return {...old,revision:(old.revision||0)+1,checklist:old.checklist.map(x=>x.id===itemId?{...next,revision:(live.revision||0)+1}:x)}
 },{logAction:'Linked exact reviewed rule revision',logDetail:selected});setSelected('');toast('Rule revision linked.')}catch(e){toast(e.message,'error')}finally{setBusy(false)}}
 const snap=item.ruleReferenceSnapshot
 return <div className="mt-2 small">{snap&&<p>Rule: <button className="btn btn-secondary btn-sm" onClick={()=>navigate('/rules?rule='+encodeURIComponent(snap.id))}>{snap.number} · v{snap.version}</button> {snap.title||snap.titleHi} · {snap.reviewReference}</p>}{editable&&!options.length&&<p className="muted">No reviewed applicable rule is available.</p>}{editable&&options.length>0&&<><label>Reviewed rule revision<select className="input" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Select applicable revision</option>{options.map(x=><option key={x.id} value={x.id}>{x.number} · {x.title||x.titleHi} · v{x.version}</option>)}</select></label><button className="btn btn-secondary btn-sm" disabled={!selected||busy} onClick={save}>Link exact revision</button></>}</div>
}

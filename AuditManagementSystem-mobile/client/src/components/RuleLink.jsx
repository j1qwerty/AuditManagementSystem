import {useState} from 'react'
import {useData} from '../context/DataContext'
import {referenceApplicable,linkReference,linkedReferences,referenceVisible} from '../lib/referenceRules.js'
import {assertParaEdit} from '../lib/officialParaRules.js'
import {assertFieldworkEditable} from '../lib/workflow.js'
import {canAccess} from '../lib/scopeRules.js'
import {canEditTask} from '../lib/fieldworkRules.js'
import {indiaDay} from '../lib/appointmentRules.js'
import {navigate} from '../lib/router'
export default function RuleLink({findingId,auditId,itemId}){
 const {data,currentUser,can,guardedRecord,toast}=useData(),[selected,setSelected]=useState(''),[busy,setBusy]=useState(false),[transactionDate,setTransactionDate]=useState(''),[clause,setClause]=useState('')
 const f=findingId?data.findings.find(x=>x.id===findingId):null,a=data.audits.find(x=>x.id===(f?.auditId||auditId)),item=f||a?.checklist?.find(x=>x.id===itemId)
 if(!a||!item)return null
 const day=transactionDate||item.ruleReferenceSnapshots?.at(-1)?.applicableDate||a.startDate?.slice(0,10)||indiaDay(),options=(data.ruleReferences||[]).filter(x=>referenceApplicable(x,a,day,data.ruleReferences))
 const editable=['Planned','Scheduled','In Progress'].includes(a.status)&&(f?can('finding.create')&&f.raisedBy===currentUser.id&&!f.issuedAt&&f.classificationState!=='Classified':can('audit.execute')&&canEditTask(a,item,currentUser)&&!['Completed','N/A'].includes(item.status))
 const save=async()=>{setBusy(true);try{await guardedRecord(f?'findings':'audits',f?.id||a.id,['audits','departments','ruleReferences'],(old,rows,write,actor)=>{
  const audit=f?rows.audits.find(x=>x.id===old.auditId):old;assertFieldworkEditable(audit)
  const rule=rows.ruleReferences.find(x=>x.id===selected),date=day
  if(!rule||!referenceVisible(rule,actor,rows))throw Error('Rule source is unavailable in your scope.')
  if(f){assertParaEdit(old,actor);if(!canAccess(actor,'finding.create',old,rows)||old.revision!==f.revision)throw Error('Para changed or unavailable.');return {...linkReference(old,rule,audit,date,rows.ruleReferences,clause),revision:(old.revision||0)+1}}
  const live=old.checklist.find(x=>x.id===itemId);if(!live||live.revision!==item.revision||!canAccess(actor,'audit.execute',old,rows)||!canEditTask(old,live,actor)||['Completed','N/A'].includes(live.status))throw Error('Checklist item changed or locked.')
  const next=linkReference(live,rule,old,date,rows.ruleReferences,clause)
  return {...old,revision:(old.revision||0)+1,checklist:old.checklist.map(x=>x.id===itemId?{...next,revision:(live.revision||0)+1}:x)}
 },{logAction:'Linked exact reviewed rule revision',logDetail:selected});setSelected('');setClause('');toast('Rule revision linked.')}catch(e){toast(e.message,'error')}finally{setBusy(false)}}
 const links=linkedReferences(item)
 return <div className="mt-2 small">{links.map((snap,i)=><p key={snap.id+'-'+i}>Rule: <button className="btn btn-soft btn-sm" onClick={()=>navigate('/rules?rule='+encodeURIComponent(snap.id))}>{snap.number} · v{snap.version}</button> {snap.title||snap.titleHi}{snap.clause&&' · '+snap.clause}{snap.applicableDate&&' · Applicable on '+snap.applicableDate} · {snap.reviewReference}</p>)}{editable&&<><label className="field">Transaction / applicable date<input aria-label="Rule applicable date" className="input" type="date" value={day} onChange={e=>{setTransactionDate(e.target.value);setSelected('')}}/></label>{!options.length?<p className="muted">No reviewed applicable rule is available for this date.</p>:<><label>Reviewed rule revision<select className="input" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Select applicable revision</option>{options.map(x=><option key={x.id} value={x.id}>{x.number} · {x.title||x.titleHi} · v{x.version}{x.status==='Superseded'?' (historical)':''}</option>)}</select></label><label className="field">Clause / section (optional)<input className="input" value={clause} onChange={e=>setClause(e.target.value)} placeholder="Paragraph, rule or page reference"/></label><button className="btn btn-soft btn-sm" disabled={!selected||busy} onClick={save}>Link exact revision</button></>}</>}</div>
}

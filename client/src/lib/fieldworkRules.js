import {canAction} from './permissions.js'
import {resolveActor} from './appointmentRules.js'
import {evidenceFileIds} from './evidenceFiles.js'
const list=v=>Array.isArray(v)?v:[]
const terminal=s=>['Completed','N/A'].includes(s)
const clean=v=>String(v??'').trim()
export const managedFieldwork=a=>!!(a?.annualPlanId||a?.assignmentOrder)
export const participants=a=>new Set([a?.leadAuditorId,...list(a?.team).map(t=>t.userId)].filter(Boolean))
export const fieldLead=(a,u)=>u?.id===a?.leadAuditorId||['cao','admin'].includes(u?.role)
export function fieldMember(a,u){return !!u&&participants(a).has(u.id)&&(!a.assignmentOrder||a.assignmentOrder.status==='Active'&&a.assignmentOrder.participants?.some(p=>p.userId===u.id&&p.acknowledgedAt&&p.declaration==='No conflict'))}
export function canPrepare(a,u){return !managedFieldwork(a)||fieldMember(a,u)||fieldLead(a,u)}
export function canEditTask(a,item,u){return !managedFieldwork(a)||canPrepare(a,u)&&!['Approved','Submitted'].includes(item?.qualityStatus)&&(!item?.assignedTo||item.assignedTo===u.id||fieldLead(a,u))}
export function canReviewTask(a,item,u){return !!u&&![item?.assignedTo,item?.ownerId,item?.completedById,item?.preparedById,item?.submittedById].includes(u.id)}
export function dateField(v){if(!v)return '';if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)throw Error('Choose a valid due date.');return v}
export function taskMetadata(a,old,next,actor,users,now=new Date().toISOString()){
 if(!managedFieldwork(a))return next
 if(!canEditTask(a,old,actor))throw Error('Only the assigned officer or lead may edit this unlocked task.')
 const assignee=next.assignedTo||old?.assignedTo||(participants(a).has(actor.id)?actor.id:a.leadAuditorId)
 const target=resolveActor(users.find(u=>u.id===assignee&&u.status==='Active'))
 if(!target||!participants(a).has(assignee)||!['cao','senior','junior'].includes(target.role))throw Error('Select an active assigned audit officer.')
 if(assignee!==actor.id&&(!old||old.assignedTo!==assignee)&&!fieldLead(a,actor))throw Error('Only the lead can assign or hand over a task.')
 if(old?.assignedTo&&old.assignedTo!==assignee&&(!fieldLead(a,actor)||!clean(next.handoverReason)))throw Error('Task handover needs lead authority and a reason.')
 if(old?.assignedTo&&old.assignedTo!==actor.id&&['item','category','notes','status'].some(k=>JSON.stringify(next[k])!==JSON.stringify(old[k])))throw Error('Only the assigned officer can change task contents or status; hand over first.')
 if(terminal(next.status)&&(a.status!=='In Progress'||assignee!==actor.id||!fieldMember(a,actor)))throw Error('Only the assigned officer can sign off after authorized fieldwork starts.')
 const changed=old?.assignedTo&&old.assignedTo!==assignee
 const dueDate=dateField(next.dueDate||old?.dueDate||a.endDate?.slice(0,10))
 if(!dueDate)throw Error('Record a task due date.')
 return {...next,ownerId:old?.ownerId||actor.id,assignedTo:assignee,assignedName:target.name,dueDate,revision:(old?.revision||0)+1,qualityStatus:terminal(next.status)?'Submitted':'Draft',submittedById:terminal(next.status)?actor.id:null,submittedAt:terminal(next.status)?now:null,reviewedById:null,reviewedAt:null,reviewRemarks:null,assignmentHistory:[...list(old?.assignmentHistory),...(changed?[{from:old.assignedTo,to:assignee,by:actor.id,at:now,reason:clean(next.handoverReason)}]:[])],handoverReason:undefined}
}
export function checklistDecision(a,item,actor,action,remarks,now=new Date().toISOString()){
 if(!managedFieldwork(a)||a.status!=='In Progress'||!item||item.qualityStatus!=='Submitted'||!terminal(item.status)||!canReviewTask(a,item,actor)||!clean(remarks)||!['approve','return'].includes(action))throw Error('An independent reviewer must review a submitted task with remarks.')
 const history=[...list(item.qualityHistory),{action,by:actor.id,at:now,remarks:clean(remarks),revision:item.revision||0}]
 return {...item,revision:(item.revision||0)+1,qualityStatus:action==='approve'?'Approved':'Returned',reviewedById:actor.id,reviewedAt:now,reviewRemarks:clean(remarks),qualityHistory:history,...(action==='return'?{status:'In Progress',completedBy:null,completedById:null,completedAt:null}:{})}
}
export function workpaperFields(a,old,form,actor,users,now=new Date().toISOString()){
 if(old&&!['Draft','Returned'].includes(old.status))throw Error('Only draft or returned work papers can be edited.')
 if(!clean(form.title)||!clean(form.ref))throw Error('Enter a work-paper reference and title.')
 if(managedFieldwork(a)&&old?.assignedTo&&old.assignedTo!==actor.id)throw Error('Only the assigned preparer may edit this work paper.')
 const base={...old,id:form.id,title:clean(form.title),ref:clean(form.ref),date:form.date,remarks:form.remarks||'',status:old?.status||'Draft',preparedBy:old?.preparedBy||actor.name,preparedById:old?.preparedById||actor.id,revision:(old?.revision||0)+1}
 if(!managedFieldwork(a))return base
 const meta=taskMetadata(a,old,{...base,assignedTo:form.assignedTo||old?.assignedTo||actor.id,dueDate:form.dueDate,handoverReason:form.handoverReason},actor,users,now)
 return {...meta,qualityStatus:undefined}
}
export function assertManagedPatch(a,changes,actor,rows,permission){
 if(!managedFieldwork(a))return
 if(['team','leadAuditorId'].some(k=>Object.hasOwn(changes,k)))throw Error('Use the assignment order or a reviewed handover.')
 if(Object.hasOwn(changes,'evidence')&&!fieldMember(a,actor))throw Error('Only acknowledged assigned officers can change evidence.')
 for(const key of ['checklist','workpapers']){
  if(!Object.hasOwn(changes,key))continue
  const before=list(a[key]),after=list(changes[key])
  if(new Set(after.map(i=>i.id)).size!==after.length)throw Error('Duplicate task identity.')
  for(const old of before){
   const next=after.find(i=>i.id===old.id)
   if(JSON.stringify(old)===JSON.stringify(next))continue
   if(permission==='audit.approve'){
    if(!canReviewTask(a,old,actor))throw Error('An independent reviewer is required.')
    continue
   }
   if(!canPrepare(a,actor)||!canEditTask(a,old,actor)||key==='workpapers'&&old.assignedTo&&old.assignedTo!==actor.id)throw Error('This task is locked or assigned to another officer.')
   if(!next&&(!fieldLead(a,actor)||terminal(old.status)||!['Draft','Pending','Returned'].includes(old.status)))throw Error('Only a lead may remove unfinished draft tasks.')
   if(next&&key==='checklist'&&terminal(next.status)&&(a.status!=='In Progress'||next.assignedTo!==actor.id||!fieldMember(a,actor)))throw Error('Only the assigned officer may sign off during fieldwork.')
   if(next&&key==='workpapers'&&next.status==='Submitted'&&(a.status!=='In Progress'||next.assignedTo!==actor.id||!fieldMember(a,actor)))throw Error('Only the assigned preparer can submit during fieldwork.')
  }
  for(const next of after.filter(i=>!before.some(o=>o.id===i.id))){
   if(!canPrepare(a,actor)||!next.assignedTo||!participants(a).has(next.assignedTo))throw Error('New tasks need an active assigned team member.')
   if(next.assignedTo!==actor.id&&!fieldLead(a,actor))throw Error('Only the lead may assign a new task to another officer.')
   if(terminal(next.status)&&(a.status!=='In Progress'||next.assignedTo!==actor.id||!fieldMember(a,actor)))throw Error('Cannot sign off another officer’s task.')
  }
 }
}
export function qualityEvidenceException(a,actor,action,reason,grants,now=new Date().toISOString()){
 if(!managedFieldwork(a)||a.status!=='In Progress'||!clean(reason))throw Error('Record an exception reason during fieldwork.')
 const previous=a.evidenceException
 if(action==='request'){
  if(!grants.execute||a.leadAuditorId!==actor.id)throw Error('Only the assigned lead may request an exception.')
  return {status:'Requested',reason:clean(reason),requestedBy:actor.id,requestedAt:now,history:[...list(previous?.history),{action,by:actor.id,at:now,reason:clean(reason)}]}
 }
 if(!['approve','return'].includes(action)||!grants.approve||previous?.status!=='Requested'||previous.requestedBy===actor.id||participants(a).has(actor.id))throw Error('Independent quality reviewer must decide the exception.')
 return {...previous,status:action==='approve'?'Approved':'Returned',reviewedBy:actor.id,reviewedAt:now,reviewRemarks:clean(reason),history:[...list(previous.history),{action,by:actor.id,at:now,reason:clean(reason)}]}
}
export function qualityPackage(a){
 return {checklist:list(a.checklist).map(i=>({id:i.id,revision:i.revision||0,status:i.status,qualityStatus:i.qualityStatus})),workpapers:list(a.workpapers).map(i=>({id:i.id,revision:i.revision||0,status:i.status})),evidence:list(a.evidence).map(e=>({id:e.id,files:evidenceFileIds(e)})),exception:a.evidenceException?.status==='Approved'?{requestedBy:a.evidenceException.requestedBy,reviewedBy:a.evidenceException.reviewedBy,reviewedAt:a.evidenceException.reviewedAt}:null}
}
export function returnQualityItems(a,selected,actor,remarks,now){
 const ids=new Set(selected||[]),choices=[...list(a.checklist).map(i=>'c:'+i.id),...list(a.workpapers).map(i=>'w:'+i.id),'evidence']
 if(!ids.size||[...ids].some(id=>!choices.includes(id)))throw Error('Select the specific tasks, work papers or evidence requiring changes.')
 const reason=clean(remarks)
 const returned=i=>({...i,revision:(i.revision||0)+1,reviewRemarks:reason,qualityHistory:[...list(i.qualityHistory),{action:'Returned from package',by:actor.id,at:now,remarks:reason}]})
 return {checklist:list(a.checklist).map(i=>ids.has('c:'+i.id)?{...returned(i),status:'In Progress',qualityStatus:'Returned',completedBy:null,completedById:null,completedAt:null}:i),workpapers:list(a.workpapers).map(i=>ids.has('w:'+i.id)?{...returned(i),status:'Returned'}:i),evidenceReturned:ids.has('evidence'),qualityPackage:null}
}

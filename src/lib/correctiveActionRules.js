import {canAccess} from './scopeRules.js'
const clean=v=>String(v??'').trim()
const day=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
// Tasks are supplementary tracking inside the one official para. They do not submit
// another reply, change compliance status, authorize recovery or dispose of the para.
export function correctiveActionCommand(f,cmd,rows,actor,now=new Date().toISOString()){
 if(!f||f.lifecycleVersion!==1||!f.issuedAt||!rows.audits.some(a=>a.id===f.auditId&&a.departmentId===f.departmentId)||['Disposed','Resolved','Closed'].includes(f.status)||(f.revision||0)!==cmd.revision)throw Error('Outstanding issued para and current revision required.')
 if(actor.role==='coordinator'||!canAccess(actor,'finding.close',f,rows))throw Error('Authorized scoped auditor required.')
 const tasks=f.correctiveActions||[],next={...f,revision:(f.revision||0)+1}
 if(cmd.action==='add'){
  if(!clean(cmd.id)||tasks.some(t=>t.id===cmd.id)||!clean(cmd.title)||!clean(cmd.owner)||!day(cmd.dueDate))throw Error('Enter a unique task, responsible officer and valid due date.')
  return {...next,correctiveActions:[...tasks,{id:cmd.id,title:clean(cmd.title),owner:clean(cmd.owner),dueDate:cmd.dueDate,state:'Open',history:[{action:'Added',at:now,by:actor.id}]}]}
 }
 if(cmd.action!=='verify')throw Error('Unsupported corrective action command.')
 const task=tasks.find(t=>t.id===cmd.id),reply=(f.replyVersions||[]).at(-1)
 if(!task||task.state!=='Open'||!reply||!reply.verifiedAt||!reply.verifiedBy||!reply.submittedBy||[reply.by,reply.submittedBy].includes(reply.verifiedBy)||[reply.by,reply.submittedBy].includes(actor.id)||!['Compliant','Partially Compliant'].includes(reply.state)||reply.version!==cmd.replyVersion||!clean(cmd.reason))throw Error('Current independently verified official reply and task-specific verification remarks required.')
 return {...next,correctiveActions:tasks.map(t=>t.id!==task.id?t:{...t,state:'Verified',verifiedReplyVersion:reply.version,verifiedBy:actor.id,verifiedAt:now,verificationNote:clean(cmd.reason),history:[...t.history,{action:'Verified',at:now,by:actor.id,replyVersion:reply.version,reason:clean(cmd.reason)}]})}
}
export function assertSeparateFollowup(rec,findings){
 if(!rec.findingId)return
 const f=findings.find(f=>f.id===rec.findingId&&f.auditId===rec.auditId&&f.departmentId===rec.departmentId)
 if(!f)throw Error('The finding belongs to another audit.')
 if(f.lifecycleVersion===1)throw Error('Use the official para response and corrective actions on the linked finding. Do not create a duplicate compliance observation.')
}

import {resolveActor} from './appointmentRules.js'
import {canAccess} from './scopeRules.js'
import {canAction} from './permissions.js'
const clean=v=>String(v||'').trim()
const active=a=>['Planned','Scheduled','In Progress','Under Review'].includes(a.status)
const validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v))
const ids=o=>(o?.participants||[]).map(p=>p.userId)
export function assignmentConflicts(audit,people,start,end,audits){
 return audits.filter(a=>a.id!==audit.id&&active(a)&&a.assignmentOrder?.status!=='Cancelled').filter(a=>{
 const order=a.assignmentOrder,from=(order?.startDate||a.startDate||'').slice(0,10),to=(order?.endDate||a.endDate||'').slice(0,10)
 return from&&to&&from<=end&&to>=start&&people.some(id=>(order?ids(order):[a.leadAuditorId,...(a.team||[]).map(t=>t.userId)]).includes(id))
 }).map(a=>({id:a.id,code:a.code}))
}
export function assignmentCommand(audit,cmd,rows,actor,now=new Date().toISOString()){
 if(!audit||!canAccess(actor,'view',audit,rows))throw Error('Engagement unavailable.')
 if((audit.revision||0)!==cmd.revision)throw Error('Assignment changed. Refresh and retry.')
 const previous=audit.assignmentOrder,history=[...(audit.assignmentHistory||[])]
 const base={...audit,revision:(audit.revision||0)+1}
 if(cmd.action==='acknowledge'){
  if(previous?.status!=='Active'||!ids(previous).includes(actor.id)||!canAccess(actor,'audit.execute',audit,rows))throw Error('Only a current assigned audit officer may acknowledge.')
  if(!['No conflict','Conflict disclosed'].includes(cmd.declaration)||cmd.declaration==='Conflict disclosed'&&!clean(cmd.reason))throw Error('Record the conflict declaration and reason.')
  return {...base,assignmentOrder:{...previous,participants:previous.participants.map(p=>p.userId===actor.id?{...p,acknowledgedAt:now,declaration:cmd.declaration,reason:clean(cmd.reason)}:p)},assignmentHistory:[...history,{action:'Acknowledged',by:actor.id,at:now,declaration:cmd.declaration}]}
 }
 if(!canAccess(actor,'audit.edit',audit,rows))throw Error('Assignment authority required.')
 if(cmd.action==='release'){
  if(audit.programmeKind!=='surprise'||audit.releasedAt||!['In Progress','Under Review','Completed'].includes(audit.status)||!clean(cmd.reason))throw Error('Release requires an active surprise audit and recorded reason.')
  return {...base,releasedAt:now,releasedBy:actor.id,releaseReason:clean(cmd.reason)}
 }
 if(cmd.action==='cancel'){
  if(previous?.status!=='Active'||!['Planned','Scheduled'].includes(audit.status)||!clean(cmd.reason))throw Error('Only an unstarted assignment can be cancelled with a reason.')
  return {...base,assignmentOrder:{...previous,status:'Cancelled',cancelledAt:now,cancelledBy:actor.id,reason:clean(cmd.reason)},assignmentHistory:[...history,{action:'Cancelled',by:actor.id,at:now,reason:clean(cmd.reason),order:previous}]}
 }
 if(cmd.action!=='issue'||!['Planned','Scheduled'].includes(audit.status)||audit.annualPlanId&&audit.planStatus!=='Approved')throw Error('Issue assignments for approved, unstarted engagements.')
 const {leadId,memberIds,startDate,endDate}=cmd
 const people=[leadId,...(memberIds||[])]
 if(!leadId||new Set(people).size!==people.length||!clean(cmd.reference)||!clean(cmd.duties)||!validDate(startDate)||!validDate(endDate)||startDate>endDate||startDate<(audit.startDate||'').slice(0,10)||endDate>(audit.endDate||'').slice(0,10))throw Error('Enter a unique lead and members, order reference, duties and dates within the engagement.')
 const users=people.map((id,i)=>{const u=resolveActor(rows.users.find(u=>u.id===id));if(!u||!['cao','senior','junior'].includes(u.role)||i===0&&u.role==='junior'||!canAccess(u,'audit.execute',audit,rows))throw Error('Participants must be active audit-side officers with scope; lead must be senior or CAO.');return u})
 const conflicts=assignmentConflicts(audit,people,startDate,endDate,rows.audits)
 if(conflicts.length&&(!clean(cmd.overrideReason)||!canAction(actor,'planning.manage',rows.rolePermissions)))throw Error('Overlapping assignments: '+conflicts.map(c=>c.code).join(', ')+'. Enter an authorized override reason.')
 const order={id:cmd.orderId,status:'Active',planId:audit.annualPlanId||null,reference:clean(cmd.reference),startDate,endDate,duties:clean(cmd.duties),travel:clean(cmd.travel),overrideReason:clean(cmd.overrideReason),conflicts,issuedBy:actor.id,issuedAt:now,participants:users.map((u,i)=>({userId:u.id,name:u.name,role:i?'Auditor':'Lead',acknowledgedAt:null,declaration:null}))}
 return {...base,assignmentOrder:order,leadAuditorId:users[0].id,leadAuditorName:users[0].name,team:users.slice(1).map(u=>({userId:u.id,name:u.name,role:'Auditor'})),assignmentHistory:[...history,{action:'Issued',by:actor.id,at:now,order:previous||null}]}
}

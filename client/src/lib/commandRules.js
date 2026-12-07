import {resolveActor,selectedAppointment} from './appointmentRules.js'
import {canAction} from './permissions.js'
import {canAccess,messageParticipant} from './scopeRules.js'
import {notificationAllowed} from './communicationRules.js'
export function liveCommandActor(rows,expected,actions=[]){
 const raw=rows.users.find(u=>u.id===expected?.id)
 if(!raw||raw.status!=='Active')throw Error('Your account is no longer active.')
 const actor=resolveActor(raw)
 if(raw.appointmentMode==='Reviewed'&&selectedAppointment(raw)?.id!==expected?.appointment?.id)throw Error('Your appointment changed. Reopen the form before saving.')
 if(actions.some(action=>!canAction(actor,action,rows.rolePermissions)))throw Error('You do not have permission for this action.')
 return actor
}
export function commandNotifications(specs,rows,actor,record,uid,now){
 return (specs||[]).flatMap(spec=>{
  const ids=[...new Set(spec.userIds||[])].filter(id=>id&&id!==actor.id)
  return ids.flatMap(id=>{
   const target=rows.users.find(u=>u.id===id&&u.status==='Active')
   if(!target||!notificationAllowed(target,spec.type))return []
   if(record&&spec.type==='Message'&&record.threadId&&record.from){if(!messageParticipant(id,record))return []}
   else if(record&&target.appointmentMode==='Reviewed'&&!canAccess(target,'view',record,rows))return []
   return [{id:uid('n'),userId:id,type:spec.type,title:spec.title,body:spec.body||'',remarks:spec.remarks||'',timestamp:now,readBy:[],link:spec.link||''}]
  })
 })
}
export function assertSameRevision(old,expected,fields){
 if(!old||fields.some(key=>JSON.stringify(old[key])!==JSON.stringify(expected[key])))throw Error('This record changed in another tab. Reopen the form and retry.')
}
export function assertAuditParent(rows,record,expectedAuditId){
 const parent=rows.audits.find(a=>a.id===record.auditId)
 if(!parent||record.departmentId!==parent.departmentId||expectedAuditId&&expectedAuditId!==parent.id)throw Error('The linked audit or department is no longer valid.')
 return parent
}

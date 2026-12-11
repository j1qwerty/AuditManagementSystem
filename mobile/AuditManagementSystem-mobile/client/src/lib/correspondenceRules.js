import {selectedAppointment,resolveActor} from './appointmentRules.js'
import {canAction,isAdministrator} from './permissions.js'
import {canAccess} from './scopeRules.js'
const list=v=>Array.isArray(v)?v:[]
const clean=v=>String(v??'').trim()
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
export function officeParty(user,rows,action,now=Date.now()){
 const a=selectedAppointment(user,now),actor=resolveActor(user,now)
 if(!a||actor?.status!=='Active'||!canAction(actor,action,rows.rolePermissions,now))return null
 const unitId=a.scopeKind==='office'?a.scopeId:actor.officeId
 const d=list(rows.departments).find(d=>d.status!=='Inactive'&&list(d.units).some(u=>u.id===unitId&&u.status!=='Inactive'))
 const unit=list(d?.units).find(u=>u.id===unitId)
 if(!unit||!canAccess(actor,action,{departmentId:d.id,unitId},rows,now))return null
 return {userId:actor.id,appointmentId:a.id,name:actor.name,departmentId:d.id,departmentName:d.name,unitId,unitName:unit.name}
}
export function correspondenceOptions(rows,actor,now=Date.now()){
 const sender=officeParty(actor,rows,'correspondence.issue',now)
 if(!sender)return []
 return list(rows.users).filter(u=>u.id!==actor.id).map(u=>officeParty(u,rows,'correspondence.receive',now)).filter(Boolean)
}
const same=(a,b)=>!!a&&!!b&&a.userId===b.userId&&a.appointmentId===b.appointmentId&&a.departmentId===b.departmentId&&a.unitId===b.unitId
export function correspondenceVisible(letter,actor,rows,now=Date.now()){
 return !!actor&&!!letter&&(isAdministrator(actor,now)||same(letter.sender,officeParty(actor,rows,'correspondence.issue',now))||letter.status!=='Draft'&&same(letter.recipient,officeParty(actor,rows,'correspondence.receive',now)))
}
export function correspondenceCommand(old,cmd,rows,actor,now=Date.now()){
 const at=new Date(now).toISOString(),reason=clean(cmd.reason)
 if(!reason||(old?.revision||0)!==cmd.revision)throw Error('Current revision and official reason required.')
 const event={action:cmd.action,by:actor.id,at,reason},next={...old,revision:(old?.revision||0)+1,history:[...list(old?.history),event]}
 if(cmd.action==='dispatch'){
  if(old||!cmd.id)throw Error('Sent correspondence is immutable; create a new linked letter.')
  const sender=officeParty(actor,rows,'correspondence.issue',now)
  const recipient=correspondenceOptions(rows,actor,now).find(u=>u.userId===cmd.recipientId&&u.appointmentId===cmd.recipientAppointmentId)
  const reference=clean(cmd.reference),subject=clean(cmd.subject),body=clean(cmd.body)
  if(!sender||!recipient||!reference||!subject||subject.length>200||!body||body.length>12000||cmd.dueDate&&!date(cmd.dueDate))throw Error('Choose current sender/recipient office appointments, reference, subject and official message.')
  if(list(rows.correspondence).some(c=>c.sender.unitId===sender.unitId&&c.reference.toLowerCase()===reference.toLowerCase()))throw Error('Outgoing reference already recorded for this office.')
  const attachments=list(cmd.attachments)
  if(attachments.some(f=>!f.id||!f.name)||new Set(attachments.map(f=>f.id)).size!==attachments.length)throw Error('Invalid attachment references.')
  const letter={...next,id:cmd.id,sender,recipient,reference,subject,body,dueDate:cmd.dueDate||'',attachments,status:'Dispatched',dispatchedAt:at}
  return {letter,notice:{id:letter.id+':dispatch',userId:recipient.userId,type:'Message',title:'Official correspondence received',body:'Open your official inbox to review the dispatched letter.',link:'#/inbox?letter='+encodeURIComponent(letter.id),timestamp:at,readBy:[]}}
 }
 if(!old||!correspondenceVisible(old,actor,rows,now)||old.status!=='Dispatched'||!same(old.recipient,officeParty(actor,rows,'correspondence.receive',now))||!['acknowledge','decline'].includes(cmd.action)||!clean(cmd.reference))throw Error('Current named receiving appointment, pending letter and incoming reference required.')
 return {letter:{...next,status:cmd.action==='acknowledge'?'Acknowledged':'Declined',receipt:{reference:clean(cmd.reference),by:actor.id,appointmentId:old.recipient.appointmentId,at,reason}}}
}

import {appointmentFields,indiaDay,resolveActor} from './appointmentRules.js'
import {validateAccount} from './accounts.js'
import {canAccess} from './scopeRules.js'
import {officeIdentity} from './officeDirectory.js'
const list=v=>Array.isArray(v)?v:[]
const open=a=>['Planned','Scheduled','In Progress','Under Review'].includes(a.status)
export const affectedAudits=(audits,userId)=>audits.filter(a=>open(a)&&(a.leadAuditorId===userId||list(a.team).some(t=>t.userId===userId)||list(a.checklist).some(t=>t.assignedTo===userId&&!['Completed','N/A'].includes(t.status))))
export function transferPosting(user,command,allowedActions,rows,actor,now=Date.now()){
 if(!user||user.role==='admin'||actor.role!=='admin')throw Error('Administrator review required.')
 if(command.revision!==(user.appointmentRevision||0))throw Error('Posting changed. Reopen and retry.')
 if(!command.reason?.trim())throw Error('Enter transfer and handover reason.')
 if(command.form.startDate!==indiaDay(now))throw Error('Record transfers on their effective day. Future grants can be added separately.')
 const dept=rows.departments.find(d=>d.id===command.postingDepartmentId&&d.status!=='Inactive')
 const unit=dept?.units?.find(u=>u.id===command.postingOfficeId&&u.status!=='Inactive')
 if(!unit)throw Error('Select the active registered posting office.')
 const office=officeIdentity(dept,unit)
 if(!office.districtId)throw Error('Verify the posting office geography first.')
 const appointment=appointmentFields(user,command.form,allowedActions,rows,now)
 if(list(user.appointments).some(a=>a.id===appointment.id))throw Error('Duplicate appointment ID.')
 const affected=affectedAudits(rows.audits,user.id)
 const expected=[...(command.expectedAuditIds||[])].sort()
 if(JSON.stringify(affected.map(a=>a.id).sort())!==JSON.stringify(expected))throw Error('Open assignments changed. Reopen the transfer and review handover.')
 const replacement=resolveActor(rows.users.find(u=>u.id===command.replacementId&&u.id!==user.id&&u.status==='Active'))
 const stamp=new Date(now).toISOString()
 const audits=affected.map(a=>{
  if(!replacement||!['cao','senior','junior'].includes(replacement.role)||!canAccess(replacement,'audit.execute',a,rows))throw Error('Replacement must have active fieldwork authority for every affected engagement.')
  if(a.leadAuditorId===user.id&&!['cao','senior'].includes(replacement.role))throw Error('Replacing an audit lead requires a senior auditor or CAO.')
  const lead=a.leadAuditorId===user.id?replacement.id:a.leadAuditorId
  const team=list(a.team).filter(t=>t.userId!==user.id&&t.userId!==lead)
  if(lead!==replacement.id&&!team.some(t=>t.userId===replacement.id))team.push({userId:replacement.id,name:replacement.name,role:'Auditor'})
  return {...a,leadAuditorId:lead,leadAuditorName:lead===replacement.id?replacement.name:a.leadAuditorName,team,checklist:list(a.checklist).map(t=>t.assignedTo===user.id&&!['Completed','N/A'].includes(t.status)?{...t,assignedTo:replacement.id,assignedName:replacement.name}:t),revision:(a.revision||0)+1,assignmentHistory:[...list(a.assignmentHistory),{from:user.id,to:replacement.id,by:actor.id,date:stamp,reason:command.reason,priorLead:a.leadAuditorId,priorTeam:list(a.team).map(t=>({...t}))}]}
 })
 const previous=list(user.appointments).map(a=>a.status==='Active'?{...a,status:'Revoked',revokedAt:stamp,revocationReason:'Transfer: '+command.reason}:a)
 const next=validateAccount({...user,departmentId:dept.id,officeId:unit.id,officeName:unit.name,district:office.district,districtId:office.districtId,designation:command.designation?.trim()||user.designation,appointmentMode:'Reviewed',activeAppointmentId:appointment.id,appointmentRevision:(user.appointmentRevision||0)+1,appointments:[...previous,appointment],postingHistory:[...list(user.postingHistory),{id:appointment.id,fromDepartmentId:user.departmentId||'',fromOfficeId:user.officeId||'',fromDistrict:user.district||'',departmentId:dept.id,officeId:unit.id,district:office.district,designation:command.designation?.trim()||user.designation,effectiveDate:appointment.startDate,sourceOrderRef:appointment.sourceOrderRef,reason:command.reason,approvedBy:actor.id,recordedAt:stamp,replacementId:replacement?.id||'',auditIds:affected.map(a=>a.id)}]},rows)
 return {user:next,audits}
}
export function projectPostingHistory(items){
 if(!Array.isArray(items))throw Error('Invalid posting history.')
 return items.map(x=>{if(!x||typeof x.id!=='string'||!Array.isArray(x.auditIds)||x.auditIds.some(v=>typeof v!=='string'))throw Error('Invalid posting history row.');return {...Object.fromEntries(['id','fromDepartmentId','fromOfficeId','fromDistrict','departmentId','officeId','district','designation','effectiveDate','sourceOrderRef','reason','approvedBy','recordedAt','replacementId'].filter(k=>typeof x[k]==='string').map(k=>[k,x[k]])),auditIds:[...x.auditIds]}})
}

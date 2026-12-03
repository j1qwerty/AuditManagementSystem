import {UP_DISTRICT_RECORDS} from './upDirectory.js'
// A reviewed appointment is separate from an account's historical role and designation.
export const APPOINTMENT_ROLES=['director','cao','senior','junior','coordinator']
export const APPOINTMENT_SIDES={director:'audit',cao:'audit',senior:'audit',junior:'audit',coordinator:'auditee'}
export const SCOPE_KINDS=['state','department','division','district','office','audit']
const clean=v=>String(v??'').trim()
export const indiaDay=(now=Date.now())=>new Date(Number(now)+19800000).toISOString().slice(0,10)
const dateValid=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
export function appointmentActive(a,now=Date.now()){
 const day=indiaDay(now)
 return !!a&&APPOINTMENT_ROLES.includes(a.roleKey)&&a.status==='Active'&&a.side===APPOINTMENT_SIDES[a.roleKey]&&dateValid(a.startDate)&&a.startDate<=day&&(!a.endDate||dateValid(a.endDate)&&a.endDate>=day)&&!!a.sourceOrderRef&&Array.isArray(a.actions)&&a.actions.length>0&&SCOPE_KINDS.includes(a.scopeKind)&&!!a.scopeId
}
export function selectedAppointment(user,now=Date.now()){
 if(user?.appointmentMode!=='Reviewed'||!Array.isArray(user.appointments))return null
 return user.appointments.find(a=>a.id===user.activeAppointmentId&&a.userId===user.id&&appointmentActive(a,now))||null
}
export function resolveActor(user,now=Date.now()){
 if(!user)return null
 const baseRole=user.baseRole||user.role
 if(user.appointmentMode!=='Reviewed')return user
 const a=selectedAppointment(user,now)
 return {...user,baseRole,role:a?.roleKey||'unassigned',appointment:a}
}
export function appointmentFields(user,form,allowedActions,workspace,now=Date.now()){
 if(!user||user.role==='admin'||user.baseRole==='admin')throw Error('Keep technical recovery administrators separate from reviewed business appointments.')
 const roleKey=form.roleKey,sourceOrderRef=clean(form.sourceOrderRef),startDate=clean(form.startDate),endDate=clean(form.endDate)
 if(!APPOINTMENT_ROLES.includes(roleKey)||!sourceOrderRef||!dateValid(startDate)||endDate&&(!dateValid(endDate)||endDate<startDate))throw Error('Choose a functional role, valid dates and appointment order/reference.')
 const actions=[...new Set(form.actions||[])]
 if(!actions.length||actions.some(a=>!allowedActions.includes(a)||['user.manage','settings.manage'].includes(a)))throw Error('Select explicit permitted business actions.')
 const scopeKind=form.scopeKind,scopeId=clean(form.scopeId),departmentId=clean(form.departmentId)||null
 if(!SCOPE_KINDS.includes(scopeKind)||!scopeId)throw Error('Select a scope explicitly.')
 const depts=workspace.departments||[],audits=workspace.audits||[]
 const dept=depts.find(d=>d.id===departmentId&&d.status!=='Inactive')
 if(departmentId&&!dept)throw Error('Select an active department intersection.')
 if(scopeKind==='state'&&(scopeId!=='UP'||roleKey==='coordinator'||departmentId))throw Error('Statewide scope must be explicitly selected for an audit-side appointment.')
 if(scopeKind==='department'&&(!depts.some(d=>d.id===scopeId&&d.status!=='Inactive')||departmentId&&departmentId!==scopeId))throw Error('Choose a valid department scope.')
 if(scopeKind==='office'&&!depts.some(d=>(!departmentId||d.id===departmentId)&&d.status!=='Inactive'&&(d.units||[]).some(u=>u.id===scopeId&&u.status!=='Inactive')))throw Error('Choose a valid registered office.')
 if(scopeKind==='audit'&&!audits.some(a=>a.id===scopeId&&(!departmentId||a.departmentId===departmentId)))throw Error('Choose a valid audit.')
 if(scopeKind==='district'&&!UP_DISTRICT_RECORDS.some(d=>d.id===scopeId)||scopeKind==='division'&&!UP_DISTRICT_RECORDS.some(d=>d.divisionId===scopeId))throw Error('Choose a canonical geography.')
 if(roleKey==='coordinator'&&!departmentId&&!['department','office','audit'].includes(scopeKind))throw Error('Auditee appointments require a department intersection.')
 return {id:form.id,userId:user.id,roleKey,side:APPOINTMENT_SIDES[roleKey],sourceOrderRef,startDate,endDate,scopeKind,scopeId,departmentId,actions,status:'Active',createdAt:new Date(now).toISOString()}
}
export function changeAppointments(user,command,allowedActions,workspace,now=Date.now()){
 if(!user||user.role==='admin'||user.baseRole==='admin')throw Error('Technical recovery administrator appointments cannot be edited here.')
 const old=user.appointments||[],revision=user.appointmentRevision||0
 if(command.revision!==revision)throw Error('Appointments changed in another tab. Reopen and retry.')
 let appointments=old,activeAppointmentId=user.activeAppointmentId||null
 if(command.action==='add'){
  if(!command.form?.id||old.some(a=>a.id===command.form.id))throw Error('Appointment ID already exists.')
  const a=appointmentFields(user,command.form,allowedActions,workspace,now)
  appointments=[...old,a]
  if(!activeAppointmentId&&appointmentActive(a,now))activeAppointmentId=a.id
 }else if(command.action==='revoke'){
  if(!old.some(a=>a.id===command.id&&a.status==='Active')||!clean(command.reason))throw Error('Select an active appointment and enter a revocation reason.')
  appointments=old.map(a=>a.id===command.id?{...a,status:'Revoked',revokedAt:new Date(now).toISOString(),revocationReason:clean(command.reason)}:a)
 }else if(command.action==='select'){
  if(!old.some(a=>a.id===command.id&&appointmentActive(a,now)))throw Error('Choose a current appointment.')
  activeAppointmentId=command.id
 }else throw Error('Unknown appointment action.')
 return {...user,appointmentMode:'Reviewed',appointments,activeAppointmentId,appointmentRevision:revision+1}
}
// Explicit allowlist for nested backup data; credentials and unknown fields excluded.
export function projectAppointments(items){
 if(!Array.isArray(items))throw Error('Invalid appointments collection.')
 const fields=['id','userId','roleKey','side','sourceOrderRef','startDate','endDate','scopeKind','scopeId','departmentId','status','createdAt','revokedAt','revocationReason']
 return items.map(a=>{
  if(!a||typeof a.id!=='string'||!a.id||!Array.isArray(a.actions)||a.actions.some(x=>typeof x!=='string'))throw Error('Invalid appointment record.')
  return {...Object.fromEntries(fields.filter(k=>Object.hasOwn(a,k)&&(a[k]===null||typeof a[k]==='string')).map(k=>[k,a[k]])),actions:[...new Set(a.actions)]}
 })
}

import {normalizeDistrict,districtRecord} from './upDirectory.js'
import {officeIdentity} from './officeDirectory.js'
// Ordinary edits retain the current credential; an explicit replacement or
// new account uses the password chosen by the administrator.
export function accountFields(form, existing, {id,defaultPassword,avatarColor,now=new Date().toISOString()}) {
  const password = form.password !== '' && form.password != null ? form.password : existing ? existing.password : defaultPassword
  return {
    ...(existing||{}),id:existing?.id||id,
    name:form.name,email:form.email,password,role:form.role,designation:form.designation,
    departmentId:form.departmentId||null,district:normalizeDistrict(form.district??existing?.district??'')||null,districtId:districtRecord(form.district??existing?.district)?.id||null,officeId:form.officeId!==undefined?form.officeId||null:existing?.officeId||null,officeName:String(form.officeName??existing?.officeName??'').trim()||null,phone:form.phone,status:form.status,
    avatarColor:existing?.avatarColor||avatarColor,joined:existing?.joined||now,lastLogin:existing?.lastLogin||null
  }
}

export function normalizeEmail(value){return String(value||'').trim().toLowerCase()}
export function validateAccount(next, rows) {
 if(!next.name?.trim())throw new Error('Enter a name.')
 next={...next,name:next.name.trim(),email:normalizeEmail(next.email)}
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.email))throw new Error('Enter a valid email address.')
 if(rows.users.some(u=>u.id!==next.id&&normalizeEmail(u.email)===next.email))throw new Error('This email is already used by another account.')
 if(next.role==='coordinator'&&!rows.departments.some(d=>d.id===next.departmentId))throw new Error('Select a valid department for the coordinator.')
 if(next.officeId){
  const dept=rows.departments.find(d=>d.id===next.departmentId),unit=dept?.units?.find(u=>u.id===next.officeId)
  const prior=rows.users.find(u=>u.id===next.id)
  if(!unit||((dept.status==='Inactive'||unit.status==='Inactive')&&(prior?.officeId!==next.officeId||prior?.departmentId!==next.departmentId)))throw new Error('Choose an active office in the selected department.')
  const office=officeIdentity(dept,unit),district=districtRecord(next.district)
  if(office.districtId&&district&&district.id!==office.districtId)throw new Error('Posting district does not match the selected office.')
  if(office.districtId&&!district)next={...next,district:office.district,districtId:office.districtId}
  if(prior?.officeId!==next.officeId||!next.officeName)next.officeName=office.name
 }
 assertActiveAdmin(rows.users,next.id,next)
 return next
}
export function assertActiveAdmin(users,id,next){
 if(next?.role==='admin'&&next.appointmentMode==='Reviewed')throw Error('Reviewed business accounts cannot become technical administrators.')
 const result=[...users.filter(u=>u.id!==id),...(next?[next]:[])]
 if(!result.some(u=>u.role==='admin'&&u.status==='Active'))throw new Error('At least one active administrator must remain.')
}
export function referencesToUser(rows,id){
 const contains=v=>v===id||(Array.isArray(v)?v.some(contains):v&&typeof v==='object'?Object.values(v).some(contains):false)
 return Object.entries(rows).filter(([name])=>!['users','departments','rolePermissions'].includes(name)).map(([name,records])=>[name,records.filter(contains).length]).filter(([,count])=>count>0)
}

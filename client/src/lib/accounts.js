import {normalizeDistrict} from './upDirectory.js'
// Ordinary edits retain the current credential; an explicit replacement or
// new account uses the password chosen by the administrator.
export function accountFields(form, existing, {id,defaultPassword,avatarColor,now=new Date().toISOString()}) {
  const password = form.password !== '' && form.password != null ? form.password : existing ? existing.password : defaultPassword
  return {
    ...(existing||{}),id:existing?.id||id,
    name:form.name,email:form.email,password,role:form.role,designation:form.designation,
    departmentId:form.departmentId||null,district:normalizeDistrict(form.district??existing?.district??'')||null,officeName:String(form.officeName??existing?.officeName??'').trim()||null,phone:form.phone,status:form.status,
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
 assertActiveAdmin(rows.users,next.id,next)
 return next
}
export function assertActiveAdmin(users,id,next){
 const result=[...users.filter(u=>u.id!==id),...(next?[next]:[])]
 if(!result.some(u=>u.role==='admin'&&u.status==='Active'))throw new Error('At least one active administrator must remain.')
}
export function referencesToUser(rows,id){
 const contains=v=>v===id||(Array.isArray(v)?v.some(contains):v&&typeof v==='object'?Object.values(v).some(contains):false)
 return Object.entries(rows).filter(([name])=>!['users','departments','rolePermissions'].includes(name)).map(([name,records])=>[name,records.filter(contains).length]).filter(([,count])=>count>0)
}

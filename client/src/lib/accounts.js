// Ordinary edits retain the current credential; an explicit replacement or
// new account uses the password chosen by the administrator.
export function accountFields(form, existing, {id,defaultPassword,avatarColor,now=new Date().toISOString()}) {
  const password = form.password !== '' && form.password != null ? form.password : existing ? existing.password : defaultPassword
  return {
    ...(existing||{}),id:existing?.id||id,
    name:form.name,email:form.email,password,role:form.role,designation:form.designation,
    departmentId:form.departmentId||null,phone:form.phone,status:form.status,
    avatarColor:existing?.avatarColor||avatarColor,joined:existing?.joined||now,lastLogin:existing?.lastLogin||null
  }
}

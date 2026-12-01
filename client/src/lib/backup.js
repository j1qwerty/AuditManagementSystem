// Account records exported from the browser are metadata, never credentials.
const USER_FIELDS = ['id','name','email','role','designation','departmentId','phone','status','avatarColor','joined','lastLogin']

export function projectUser(user) {
  return Object.fromEntries(USER_FIELDS.filter(key => Object.hasOwn(user,key) &&
    (user[key] === null || ['string','number','boolean'].includes(typeof user[key]))).map(key => [key,user[key]]))
}

// Legacy imports cannot change an existing password or supply credentials
// for a new account. New local demo accounts use the configured demo password.
export function restoreUser(user, existing, demoPassword) {
  return { ...projectUser(user), password: existing?.password ?? demoPassword }
}

export function workspaceDiagnostics(data) {
  return { stores: Object.fromEntries(Object.entries(data).filter(([,rows])=>Array.isArray(rows)).map(([key,rows])=>[key,rows.length])) }
}

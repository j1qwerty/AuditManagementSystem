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

export const BACKUP_FORMAT = 'ams-workspace'
export const BACKUP_VERSION = 1

// Chunk the conversion so large evidence files do not exceed call-stack limits.
export function bytesToBase64(bytes) {
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) binary += String.fromCharCode(...bytes.subarray(i,i+chunkSize))
  return btoa(binary)
}

export async function buildWorkspaceBackup(snapshot, appName) {
  const stores = {}
  for (const [store,rows] of Object.entries(snapshot)) {
    if (!Array.isArray(rows)) throw new Error('Could not read backup collection: ' + store)
    if (store === 'users') stores[store] = rows.map(projectUser)
    else if (store === 'files') {
      stores[store] = []
      for (const file of rows) {
        if (!(file.blob instanceof Blob)) throw new Error('Missing file contents for ' + file.id)
        const bytes = new Uint8Array(await file.blob.arrayBuffer())
        stores[store].push({ id:file.id,name:file.name,type:file.blob.type,size:bytes.length,encoding:'base64',bytes:bytesToBase64(bytes) })
      }
    } else stores[store] = rows
  }
  if (!Object.hasOwn(stores,'files')) throw new Error('File collection was not read')
  return { format:BACKUP_FORMAT,version:BACKUP_VERSION,exportedAt:new Date().toISOString(),app:appName,preferences:'excluded',stores }
}

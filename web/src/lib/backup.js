import {recoveryFileIds} from './recoveryRules.js'
import {replyFileIds} from './replyRules.js'
import {requestFiles} from './requestRules.js'
import {projectPostingHistory} from './postingRules.js'
import {projectAppointments} from './appointmentRules.js'
import {evidenceFileIds} from './evidenceFiles.js'
// Account records exported from the browser are metadata, never credentials.
const USER_FIELDS = ['id','name','email','role','designation','departmentId','district','districtId','officeId','officeName','appointmentMode','activeAppointmentId','appointmentRevision','demo','phone','status','avatarColor','joined','lastLogin']

export function projectUser(user) {
  const result=Object.fromEntries(USER_FIELDS.filter(key => Object.hasOwn(user,key) &&
    (user[key] === null || ['string','number','boolean'].includes(typeof user[key]))).map(key => [key,user[key]]))
  if(Object.hasOwn(user,'postingHistory'))result.postingHistory=projectPostingHistory(user.postingHistory)
  if(Object.hasOwn(user,'appointments'))result.appointments=projectAppointments(user.appointments)
  if(result.appointmentMode==='Reviewed'&&(!Array.isArray(result.appointments)||result.appointments.some(a=>a.userId!==user.id)||new Set(result.appointments.map(a=>a.id)).size!==result.appointments.length||result.activeAppointmentId&&!result.appointments.some(a=>a.id===result.activeAppointmentId)))throw Error('Invalid reviewed appointment links for '+user.id)
  return result
}

// Legacy imports cannot change an existing password or supply credentials
// for a new account. New local demo accounts use the configured demo password.
export function restoreUser(user, existing, demoPassword) {
  const incoming=projectUser(user)
  if(existing?.appointmentMode==='Reviewed'&&incoming.appointmentMode!=='Reviewed'){
    const previous=projectUser(existing)
    return {...incoming,role:previous.role,appointmentMode:previous.appointmentMode,appointments:previous.appointments,activeAppointmentId:previous.activeAppointmentId,appointmentRevision:previous.appointmentRevision,postingHistory:previous.postingHistory,password:existing.password??demoPassword}
  }
  return { ...incoming, password: existing?.password ?? demoPassword }
}

export function workspaceDiagnostics(data) {
  return { stores: Object.fromEntries(Object.entries(data).filter(([,rows])=>Array.isArray(rows)).map(([key,rows])=>[key,rows.length])) }
}

export const BACKUP_FORMAT = 'ams-workspace'
export const BACKUP_VERSION = 1
export const WORKSPACE_SCHEMA_REVISION = 3
export const LEGACY_OPTIONAL_STORES = ['notices','auditees','auditTemplates','coverageSnapshots','annualPlans','riskAssessments','auditManuals','recordRequests','committees','committeeMeetings','returnPeriods','departmentReturns','returnConsolidations','returnDirectives','correspondence','ruleReferences','retentionRecords']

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
  return { format:BACKUP_FORMAT,version:BACKUP_VERSION,schemaRevision:WORKSPACE_SCHEMA_REVISION,exportedAt:new Date().toISOString(),app:appName,preferences:'excluded',stores }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
function requireId(row, label) {
  if (!isRecord(row) || typeof row.id !== 'string' || !row.id.trim()) throw new Error(label + ' contains an invalid record ID.')
}
function decodeFile(file) {
  if (typeof file.name !== 'string' || typeof file.type !== 'string' || file.encoding !== 'base64' ||
      !Number.isSafeInteger(file.size) || file.size < 0 || typeof file.bytes !== 'string' ||
      file.bytes.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(file.bytes)) {
    throw new Error('Invalid file encoding for ' + file.id)
  }
  const binary = atob(file.bytes)
  if (binary.length !== file.size) throw new Error('File size mismatch for ' + file.id)
  const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0))
  if (bytesToBase64(bytes) !== file.bytes) throw new Error('Non-canonical file encoding for ' + file.id)
  return {id:file.id,name:file.name,blob:new Blob([bytes],{type:file.type})}
}
const ARRAY_FIELDS = {
  retentionRecords:['history'],ruleReferences:['history'],correspondence:['history','attachments'],returnPeriods:['history'],departmentReturns:['history'],returnConsolidations:['history'],returnDirectives:['history'],
  committees:['members'],committeeMeetings:['invited','conflicts','agendaVersions','minutesVersions','attendance','decisions'],
  recordRequests:['items','recipientIds','history'],
  audits:['team','checklist','evidence','workpapers','comments','timeline','reviewHistory','meetingNotes'],
  departments:['units','systemStudies'],documents:['versions','sharedWith','tags'],
  findings:['responses','recoveries','dispositionHistory','authorityHistory','reopenHistory','referrals','reminderPolicyHistory','correctiveActions','replyVersions','ruleReferenceSnapshots'],observations:['history','departmentResponses'],templates:['sections'],
  teams:['memberIds'],messages:['to','readBy'],notifications:['readBy'],notices:['recipientIds','readBy'],rolePermissions:['actions'],auditTemplates:['teamIds']
}
const REQUIRED_STRINGS = {
  users:['name','email','role','status'],departments:['name','code'],audits:['code','title','status'],
  documents:['name'],findings:['title'],observations:['title'],reports:['title','status'],templates:['name'],teams:['name']
}

export function parseWorkspaceBackup(input, storeNames) {
  const raw = typeof input === 'string' ? JSON.parse(input) : input
  if (!isRecord(raw)) throw new Error('Choose a valid workspace backup JSON object.')
  const versioned = Object.hasOwn(raw,'format') || Object.hasOwn(raw,'version') || Object.hasOwn(raw,'stores')
  if (versioned && (raw.format !== BACKUP_FORMAT || raw.version !== BACKUP_VERSION || !isRecord(raw.stores))) {
    throw new Error('Unsupported backup format or version.')
  }
  const schemaRevision=versioned?(raw.schemaRevision??1):0
  if(versioned&&(!Number.isInteger(schemaRevision)||schemaRevision<1||schemaRevision>WORKSPACE_SCHEMA_REVISION))throw Error('Unsupported workspace schema revision.')
  const source = versioned ? raw.stores : raw
  const defaultedStores=[]
  const rows = {}
  const names = versioned ? storeNames : storeNames.filter(name => name !== 'files' && Object.hasOwn(source,name))
  if (!names.length) throw new Error('No recognized workspace collections were found.')
  for (const name of names) {
    const optional=versioned&&schemaRevision<WORKSPACE_SCHEMA_REVISION&&LEGACY_OPTIONAL_STORES.includes(name)&&!Object.hasOwn(source,name)
    if(optional)defaultedStores.push(name)
    const records=optional?[]:source[name]
    if (!Array.isArray(records)) throw new Error('Missing or invalid backup collection: ' + name)
    const ids = new Set()
    rows[name] = records.map(row => {
      requireId(row,name)
      if (ids.has(row.id)) throw new Error('Duplicate record ID in ' + name + ': ' + row.id)
      ids.add(row.id)
      for (const key of ARRAY_FIELDS[name] || []) {
        if (row[key] != null && (!Array.isArray(row[key]) || row[key].some(value => value === null))) throw new Error('Invalid ' + name + '.' + key + ' in ' + row.id)
      }
      for (const key of REQUIRED_STRINGS[name] || []) {
        if (typeof row[key] !== 'string' || !row[key].trim()) throw new Error('Invalid ' + name + '.' + key + ' in ' + row.id)
      }
      return name === 'files' ? decodeFile(row) : name === 'users' ? projectUser(row) : row
    })
  }
  if (versioned) {
    const fileIds = new Set(rows.files.map(file=>file.id))
    const assertFile = (id, owner) => {
      if (id != null && (typeof id !== 'string' || !fileIds.has(id))) throw new Error('Missing referenced file ' + id + ' in ' + owner)
    }
    for (const document of rows.documents || []) {
      assertFile(document.fileId,document.id)
      for (const revision of document.versions || []) assertFile(revision.fileId,document.id)
    }
    for (const audit of rows.audits || []) for (const evidence of audit.evidence || []) {for(const fileId of evidenceFileIds(evidence))assertFile(fileId,audit.id)}
    for(const request of rows.recordRequests||[])for(const fileId of requestFiles(request))assertFile(fileId,request.id)
    for(const finding of rows.findings||[])for(const fileId of [...replyFileIds(finding),...recoveryFileIds(finding)])assertFile(fileId,finding.id)
    for(const x of rows.retentionRecords||[])if(!['documents','audits','findings','reports','committees','committeeMeetings','departmentReturns','returnConsolidations','returnDirectives','correspondence','ruleReferences'].includes(x.store)||x.id!==x.store+':'+x.recordId||!(rows[x.store]||[]).some(r=>r.id===x.recordId))throw Error('Missing retained record: '+x.id)
    for(const x of rows.ruleReferences||[]){assertFile(x.sourceFile?.id,x.id);if(x.parentId&&!(rows.ruleReferences||[]).some(p=>p.id===x.parentId&&p.familyId===x.familyId))throw Error('Missing rule predecessor: '+x.id)}
    for(const c of rows.correspondence||[]){for(const f of c.attachments||[])assertFile(f.id,c.id);for(const p of [c.sender,c.recipient])if(!p||!(rows.departments||[]).some(d=>d.id===p.departmentId&&d.units?.some(u=>u.id===p.unitId))||!(rows.users||[]).some(u=>u.id===p.userId&&u.appointments?.some(a=>a.id===p.appointmentId)))throw Error('Missing correspondence office or appointment: '+c.id)}
    for(const c of rows.returnConsolidations||[])if(!(rows.returnPeriods||[]).some(p=>p.id===c.periodId))throw Error('Missing consolidation period: '+c.id)
    for(const d of rows.returnDirectives||[])if(!(rows.returnConsolidations||[]).some(c=>c.id===d.consolidationId)||!(rows.committeeMeetings||[]).some(m=>m.id===d.meetingId))throw Error('Missing directive source: '+d.id)
    for(const ret of rows.departmentReturns||[])if(!(rows.returnPeriods||[]).some(p=>p.id===ret.periodId)||!(rows.departments||[]).some(d=>d.id===ret.departmentId))throw Error('Missing return period or department: '+ret.id)
    for(const c of rows.committees||[]){if(c.kind!=='state'&&!(rows.departments||[]).some(d=>d.id===c.departmentId))throw Error('Missing committee department: '+c.id);if(!Array.isArray(c.members)||c.members.some(m=>!(rows.users||[]).some(u=>u.id===m.userId&&u.appointments?.some(a=>a.id===m.appointmentId))))throw Error('Missing committee appointment: '+c.id)}
    for(const m of rows.committeeMeetings||[])if(!(rows.committees||[]).some(c=>c.id===m.committeeId))throw Error('Missing meeting constitution: '+m.id)
    for(const ret of rows.departmentReturns||[])if(ret.previousAcceptedId&&!(rows.departmentReturns||[]).some(x=>x.id===ret.previousAcceptedId&&x.departmentId===ret.departmentId&&x.periodId===ret.periodId))throw Error('Missing previous accepted return: '+ret.id)
    for(const c of rows.returnConsolidations||[])if(c.previousId&&!(rows.returnConsolidations||[]).some(x=>x.id===c.previousId&&x.periodId===c.periodId))throw Error('Missing previous consolidation: '+c.id)
    for(const f of rows.findings||[]){
      const links=[...(f.ruleReferenceSnapshot?.id?[f.ruleReferenceSnapshot]:[]),...(f.ruleReferenceSnapshots||[])]
      for(const ref of links)if(!isRecord(ref)||!ref.id||!(rows.ruleReferences||[]).some(x=>x.id===ref.id&&x.version===ref.version))throw Error('Missing linked rule revision: '+f.id)
      const ids=new Set();for(const t of f.correctiveActions||[]){requireId(t,'Corrective action');if(ids.has(t.id)||!['Open','Verified'].includes(t.state)||!t.title||!t.owner||!t.dueDate||!Array.isArray(t.history))throw Error('Invalid corrective action: '+f.id);ids.add(t.id)}
    }
    for(const a of rows.audits||[]){
      const ids=new Set();for(const n of a.meetingNotes||[]){requireId(n,'Audit meeting');if(ids.has(n.id)||!['Entry','Exit'].includes(n.type)||!n.date||!n.reference||!n.attendees||!n.discussion)throw Error('Invalid audit meeting: '+a.id);ids.add(n.id)}
      for(const e of a.evidence||[])if(e.paraIds!==undefined){if(!Array.isArray(e.paraIds)||new Set(e.paraIds).size!==e.paraIds.length||e.paraIds.some(id=>!(rows.findings||[]).some(f=>f.id===id&&f.auditId===a.id&&f.departmentId===a.departmentId)))throw Error('Invalid linked evidence para: '+a.id)}
      const s=a.closureSnapshot;if(s!==undefined&&s!==null){if(!isRecord(s)||s.version!==1||a.status!=='Closed'||s.audit?.id!==a.id||s.audit?.departmentId!==a.departmentId||s.audit?.closedAt!==a.closedAt||s.report?.id!==a.issuedReportId||s.report?.version!==a.issuedReportVersion||!Array.isArray(s.findings)||!s.capturedAt)throw Error('Invalid closure snapshot: '+a.id)}
    }
    // New explicit office links must refer to a real unit in the selected department.
    // Old backups with only officeName remain valid and are never auto-linked.
    for (const user of rows.users||[]) if(user.officeId && !(rows.departments||[]).some(d=>d.id===user.departmentId&&(d.units||[]).some(u=>u.id===user.officeId))) throw new Error('Missing referenced office for '+user.id)
    // Preserve historical identities and links even if an old workspace
    // already contains deleted records; don't manufacture missing entities.
    if (rows.users?.length && !rows.users.some(user=>user.role==='admin' && user.status==='Active')) throw new Error('The backup must contain an active administrator.')
  }
  const counts = Object.fromEntries(Object.entries(rows).map(([name,records])=>[name,records.length]))
  return { mode:versioned?'replace':'merge',rows,counts,fileCount:versioned?counts.files:0,metadataOnly:!versioned,schemaRevision,defaultedStores }
}

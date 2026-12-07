import {officeRecipient} from './requestRules.js'
import {canAccess} from './scopeRules.js'
import {evidenceAttachments,evidenceVersions} from './evidenceFiles.js'
export function evidenceVisible(e,a,u){
 if(!u||u.status!=='Active'||u.role==='coordinator')return false
 if(['admin','director','cao'].includes(u.role))return true
 if(!e.classification)return true
 const assigned=a.leadAuditorId===u.id||(a.team||[]).some(t=>t.userId===u.id)
 return assigned&&(e.classification!=='Restricted'||a.leadAuditorId===u.id||e.uploadedById===u.id)
}
export function assertEvidenceAudience(a,changes,actor){
 for(const e of a.evidence||[])if(!evidenceVisible(e,a,actor)&&JSON.stringify(e)!==JSON.stringify(changes.find(n=>n.id===e.id)))throw Error('You cannot change restricted evidence.')
}
export function shareCommand(a,cmd,rows,actor,now=new Date().toISOString()){
 if(!a||!canAccess(actor,'document.share',a,rows))throw Error('Sharing permission required.')
 const shares=a.evidenceShares||[]
 if(cmd.action==='revoke'){
  const old=shares.find(s=>s.id===cmd.id&&!s.revokedAt)
  if(!old||!cmd.reason?.trim())throw Error('Select an active share and record a reason.')
  return {...a,evidenceShares:shares.map(s=>s.id===old.id?{...s,revokedAt:now,revokedBy:actor.id,revocationReason:cmd.reason.trim()}:s),revision:(a.revision||0)+1}
 }
 const e=(a.evidence||[]).find(e=>e.id===cmd.evidenceId)
 if(!e||!evidenceVisible(e,a,actor)||e.classification!=='Office-shareable'||!officeRecipient(rows.users.find(u=>u.id===cmd.recipientId),a,rows)||!cmd.reason?.trim()||!cmd.id||shares.some(s=>s.id===cmd.id))throw Error('Select shareable evidence and an authorized office recipient, with a reason.')
 const versions=evidenceAttachments(e).flatMap(evidenceVersions)
 const ids=[...new Set(cmd.fileIds||[])]
 if(!ids.length||ids.some(id=>!versions.some(v=>v.fileId===id&&!v.missing)||!rows.files.includes(id)))throw Error('Select available attachment versions.')
 return {...a,revision:(a.revision||0)+1,evidenceShares:[...shares,{id:cmd.id,evidenceId:e.id,recipientId:cmd.recipientId,fileIds:ids,reason:cmd.reason.trim(),sharedBy:actor.id,sharedAt:now}]}
}
export function sharedEvidence(a,u,rows){
 if(!officeRecipient(u,a,rows)||a.programmeKind==='surprise'&&!a.releasedAt)return []
 const result=new Map()
 for(const s of a.evidenceShares||[]){
  if(s.revokedAt||s.recipientId!==u.id)continue
  const e=(a.evidence||[]).find(e=>e.id===s.evidenceId&&e.classification==='Office-shareable')
  if(!e)continue
  for(const v of evidenceAttachments(e).flatMap(evidenceVersions))if(v.fileId&&!v.missing&&s.fileIds.includes(v.fileId))result.set(v.fileId,{fileId:v.fileId,name:v.name,version:v.v,sha256:v.sha256||null,documentReference:e.documentReference,documentDate:e.documentDate,sharedAt:s.sharedAt})
 }
 return [...result.values()]
}

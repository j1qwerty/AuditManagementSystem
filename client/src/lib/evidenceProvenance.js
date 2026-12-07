import {evidenceAttachments,evidenceFileIds,evidenceVersions} from './evidenceFiles.js'
const list=v=>Array.isArray(v)?v:[]
const clean=v=>String(v??'').trim()
export const evidenceParaIds=e=>[...new Set((Array.isArray(e?.paraIds)?e.paraIds:[e?.paraId]).filter(Boolean))]
export function hasMatchingEvidenceBytes(audit,batch){
 const existing=new Set(list(audit.evidence).flatMap(e=>evidenceAttachments(e).flatMap(evidenceVersions)).map(v=>v.sha256).filter(Boolean))
 for(const {attachment} of batch){const hash=evidenceVersions(attachment).at(-1)?.sha256;if(!hash)continue;if(existing.has(hash))return true;existing.add(hash)}
 return false
}
// A compact metadata-only annexure; restricted sources, coordinates, file IDs
// and file contents are not copied into standard closure paperwork.
export function evidenceIndex(audit){
 return list(audit.evidence).filter(e=>e.classification!=='Restricted').map(e=>({
  id:e.id,name:e.name,classification:e.classification||'Internal',uploadedById:e.uploadedById,documentReference:e.documentReference||'',pageReference:e.pageReference||'',documentDate:e.documentDate||'',paraIds:evidenceParaIds(e),
  attachments:evidenceAttachments(e).map(a=>{const v=evidenceVersions(a).at(-1);return {name:a.fileName||a.name,version:v?.v||1,hashStatus:v?.hashStatus||'Not recorded',missing:!!v?.missing}})
 }))
}
export const EVIDENCE_CLASSES=['Internal','Restricted','Office-shareable']
export async function sha256Blob(blob){
 if(!(blob instanceof Blob))throw Error('Select a valid file.')
 if(!globalThis.crypto?.subtle)return null
 return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('')
}
export function manualLocation(latitude,longitude,consent,now=new Date().toISOString()){
 const lat=Number(latitude),lon=Number(longitude)
 if(!consent||!clean(latitude)||!clean(longitude)||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error('Enter valid coordinates and confirm consent.')
 return {latitude:lat,longitude:lon,accuracy:null,capturedAt:now,captureMethod:'Manual entry',consentRecordedAt:now}
}
export function provenanceFields(form,audit,rows,old,actor,now=new Date().toISOString()){
 const classification=form.classification||old?.classification||'Internal'
 if(!EVIDENCE_CLASSES.includes(classification))throw Error('Choose evidence classification.')
 const sourceOfficeId=form.sourceOfficeId||audit.unitId||''
 if(sourceOfficeId&&!rows.departments.find(d=>d.id===audit.departmentId)?.units?.some(u=>u.id===sourceOfficeId))throw Error('Select a registered source office in this department.')
 const documentDate=form.documentDate||''
 if(documentDate&&(!/^\d{4}-\d{2}-\d{2}$/.test(documentDate)||!Number.isFinite(Date.parse(documentDate))||new Date(documentDate).toISOString().slice(0,10)!==documentDate))throw Error('Enter a valid document date.')
 const links={}
 for(const [key,records] of [['requestId',list(rows.recordRequests).filter(r=>r.auditId===audit.id)],['checklistId',list(audit.checklist)],['workpaperId',list(audit.workpapers)]]){
  const id=form[key]||''
  if(id&&!records.some(r=>r.id===id))throw Error('Evidence link must belong to this engagement.')
  links[key]=id
 }
 const paraIds=evidenceParaIds(form),allowed=list(rows.findings).filter(f=>f.auditId===audit.id&&f.departmentId===audit.departmentId)
 if(paraIds.some(id=>!allowed.some(f=>f.id===id)))throw Error('Evidence link must belong to this engagement.')
 const fields={classification,sourceOfficeId,documentDate,documentReference:clean(form.documentReference),pageReference:clean(form.pageReference),paraId:paraIds[0]||'',paraIds,...links}
 return {...fields,uploadedById:old?.uploadedById||actor.id,provenanceRevision:(old?.provenanceRevision||0)+1,provenanceHistory:[...list(old?.provenanceHistory),{...fields,by:actor.id,at:now}]}
}
export function evidenceFreeze(a,now){
 return [...list(a.evidenceFreezeHistory),{at:now,records:list(a.evidence).map(e=>({id:e.id,provenanceRevision:e.provenanceRevision||0,attachments:evidenceAttachments(e).map(att=>({id:att.id,fileIds:evidenceVersions(att).map(v=>v.fileId).filter(Boolean)}))}))}]
}
export function assertEvidenceChanges(a,changed){
 const old=list(a.evidence),next=list(changed)
 if(new Set(next.map(e=>e.id)).size!==next.length)throw Error('Duplicate evidence identity.')
 if(list(a.evidenceFreezeHistory).length&&!a.evidenceReturned&&JSON.stringify(old)!==JSON.stringify(next))throw Error('Evidence package has not been returned for changes.')
 for(const e of old){
  const n=next.find(x=>x.id===e.id)
  if(JSON.stringify(e)===JSON.stringify(n))continue
  if(list(a.evidenceShares).some(s=>s.evidenceId===e.id&&!s.revokedAt&&(!n||n.classification!=='Office-shareable'||s.fileIds.some(id=>!evidenceFileIds(n).includes(id)))))throw Error('Revoke active shares before removing or reclassifying their versions.')
  if(!list(a.evidenceFreezeHistory).some(f=>f.records.some(r=>r.id===e.id)))continue
  if(!a.evidenceReturned||!n)throw Error('Frozen evidence cannot be removed or changed unless specifically returned.')
  for(const k of ['name','description','location','classification','sourceOfficeId','documentDate','documentReference','requestId','checklistId','workpaperId','paraId','paraIds','pageReference','provenanceRevision'])if(JSON.stringify(e[k])!==JSON.stringify(n[k]))throw Error('Frozen metadata is retained; add a superseding version with a reason.')
  for(const att of evidenceAttachments(e)){
   const replacement=evidenceAttachments(n).find(x=>x.id===att.id)
   if(!replacement||evidenceVersions(att).some(v=>!evidenceVersions(replacement).some(x=>x.v===v.v&&(x.fileId===v.fileId||x.missingFileId===v.fileId))))throw Error('Frozen attachment history cannot be removed.')
  }
 }
}

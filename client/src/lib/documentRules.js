import {replyFileIds} from './replyRules.js'
import {recoveryFileIds} from './recoveryRules.js'
import {requestFiles} from './requestRules.js'
import {evidenceFileIds} from './evidenceFiles.js'
import {canDefault} from './permissions.js'
export function validateAttachment(blob,maxMb){if(!(blob instanceof Blob))throw new Error('Choose a valid file.');if(blob.size>maxMb*1024*1024)throw new Error('File exceeds the '+maxMb+' MiB upload limit.');return blob}
export function documentAccess(user,doc,action='view',can=key=>canDefault(user,key)){
 if(!user||!doc||user.status!=='Active')return false
 const oversight=['admin','director','cao'].includes(user.role),owner=doc.ownerId===user.id,grant=(doc.sharedWith||[]).find(s=>s.userId===user.id)?.permission
 const legacy=!doc.accessPolicy&&!doc.sharedWith?.length&&(!doc.departmentId||doc.departmentId===user.departmentId)
 if(action==='view')return oversight||owner||['View','Edit'].includes(grant)||legacy
 if(action==='edit')return can('document.upload')&&(oversight||owner||grant==='Edit')
 if(action==='share')return can('document.share')&&(oversight||owner)
 if(action==='delete')return can('document.delete')&&(oversight||owner)
 return false
}
export function fileIds(doc){return [...new Set([doc.fileId,...(doc.versions||[]).map(v=>v.fileId)].filter(Boolean))]}
export function fileReferenced(id,docs,audits,rows={}){return docs.some(d=>fileIds(d).includes(id))||audits.some(a=>(a.evidence||[]).some(e=>evidenceFileIds(e).includes(id)))||(rows.findings||[]).some(f=>replyFileIds(f).includes(id)||recoveryFileIds(f).includes(id))||(rows.recordRequests||[]).some(r=>requestFiles(r).includes(id))||(rows.correspondence||[]).some(c=>(c.attachments||[]).some(f=>f.id===id))||(rows.ruleReferences||[]).some(x=>x.sourceFile?.id===id)}
export function appendVersion(old,expected,file,actor,fileId,note,now){if(!old||old.fileId!==expected)throw new Error('Another revision was saved. Review the latest version and retry; your selected file is retained.');const v=Math.max(0,...old.versions.map(x=>Number(x.v)||0))+1;return {...old,fileId,size:file.size,type:file.type,uploadedAt:now,versions:[...old.versions,{v,fileId,name:file.name||old.name,type:file.type,size:file.size,by:actor.name,uploadedAt:now,note:note||'Revision '+v}]}}

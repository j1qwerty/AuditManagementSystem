// Evidence metadata is independent of the attachment filename.
export function evidenceVersions(e){
 if(e.versions?.length)return e.versions
 return e.fileId||e.size>0?[{v:1,fileId:e.fileId||null,name:e.fileName||e.name,type:e.type,size:e.size||0,by:e.uploadedBy,uploadedAt:e.uploadedAt,note:e.remark||''}]:[]
}
export function attachmentFileIds(a){return [...new Set([a.fileId,...evidenceVersions(a).map(v=>v.fileId)].filter(Boolean))]}
export function evidenceFileIds(e){return [...new Set(evidenceAttachments(e).flatMap(attachmentFileIds))]}
export function reuploadEvidence(old,expected,file,actor,id,remark,availableIds,now,sha256=null){
 if(!old||old.fileId!==expected.fileId||JSON.stringify(evidenceVersions(old))!==JSON.stringify(evidenceVersions(expected)))throw Error('Evidence changed in another tab. Reopen the re-upload form.')
 const versions=evidenceVersions(old).map(v=>v.fileId&&!availableIds.includes(v.fileId)?{...v,missingFileId:v.fileId,fileId:null,missing:true}:v)
 const v=Math.max(0,...versions.map(x=>Number(x.v)||0))+1
 const entry={v,fileId:id,name:file.name,type:file.type,size:file.size,by:actor.name,userId:actor.id,uploadedAt:now,note:remark.trim(),sha256,hashStatus:sha256?'Computed':'Unavailable',supersedesFileId:old.fileId||null}
 if(!entry.note)throw Error('Enter a remark explaining the new upload.')
 return {...old,fileId:id,fileName:file.name,type:file.type,size:file.size,versions:[...versions,entry],remark:entry.note}
}
export async function downloadEvidence(record,fallback){
 if(!(record?.blob instanceof Blob))throw Error('Document missing from local storage.')
 const url=URL.createObjectURL(record.blob)
 const a=document.createElement('a');a.href=url;a.download=record.name||fallback||'evidence';document.body.appendChild(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}

 // Legacy evidence records become a single attachment on first edit, without
 // rewriting existing records or issued report snapshots.
export function evidenceAttachments(e){
 if(Array.isArray(e.attachments))return e.attachments
 if(!e.fileId&&!evidenceVersions(e).length)return []
 return [{id:'legacy-'+e.id,fileId:e.fileId||null,fileName:e.fileName||e.name,name:e.fileName||e.name,type:e.type,size:e.size||0,uploadedBy:e.uploadedBy,uploadedAt:e.uploadedAt,location:e.location||null,versions:evidenceVersions(e),remark:e.remark||''}]
}
export function makeEvidenceAttachment(file,actor,id,fileId,location,now,remark='',sha256=null){
 const name=file.name||'Attachment'
 return {id,fileId,name,fileName:name,type:file.type,size:file.size,uploadedBy:actor.name,uploadedAt:now,location:location||null,versions:[{v:1,fileId,name,type:file.type,size:file.size,by:actor.name,userId:actor.id,uploadedAt:now,note:remark.trim(),sha256,hashStatus:sha256?'Computed':'Unavailable',supersedesFileId:null}],remark:remark.trim()}
}
export function withEvidenceAttachments(e,attachments){
 const {fileId,fileName,type,versions,remark,...rest}=e
 return {...rest,attachments,size:attachments.reduce((n,a)=>n+(Number(a.size)||0),0)}
}
export function changeEvidenceAttachment(e,expected,update){
 if(!e)throw Error('Evidence no longer exists.')
 const list=evidenceAttachments(e),current=list.find(a=>a.id===expected.id)
 if(!current||JSON.stringify(current)!==JSON.stringify(expected))throw Error('Attachment changed in another tab. Refresh and retry.')
 const updated=update(current)
 return withEvidenceAttachments(e,list.flatMap(a=>a.id===current.id?(updated?[updated]:[]):[a]))
}
export function appendEvidenceAttachments(e,attachments){
 if(!e)throw Error('Evidence no longer exists.')
 return withEvidenceAttachments(e,[...evidenceAttachments(e),...attachments])
}

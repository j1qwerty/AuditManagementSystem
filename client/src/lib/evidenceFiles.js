// Evidence metadata is independent of the attachment filename.
export function evidenceVersions(e){
 if(e.versions?.length)return e.versions
 return e.fileId||e.size>0?[{v:1,fileId:e.fileId||null,name:e.fileName||e.name,type:e.type,size:e.size||0,by:e.uploadedBy,uploadedAt:e.uploadedAt,note:e.remark||''}]:[]
}
export function evidenceFileIds(e){return [...new Set([e.fileId,...evidenceVersions(e).map(v=>v.fileId)].filter(Boolean))]}
export function reuploadEvidence(old,expected,file,actor,id,remark,availableIds,now){
 if(!old||old.fileId!==expected.fileId||JSON.stringify(evidenceVersions(old))!==JSON.stringify(evidenceVersions(expected)))throw Error('Evidence changed in another tab. Reopen the re-upload form.')
 const versions=evidenceVersions(old).map(v=>v.fileId&&!availableIds.includes(v.fileId)?{...v,missingFileId:v.fileId,fileId:null,missing:true}:v)
 const v=Math.max(0,...versions.map(x=>Number(x.v)||0))+1
 const entry={v,fileId:id,name:file.name,type:file.type,size:file.size,by:actor.name,userId:actor.id,uploadedAt:now,note:remark.trim()}
 if(!entry.note)throw Error('Enter a remark explaining the new upload.')
 return {...old,fileId:id,fileName:file.name,type:file.type,size:file.size,versions:[...versions,entry],remark:entry.note}
}
export async function downloadEvidence(record,fallback){
 if(!(record?.blob instanceof Blob))throw Error('Document missing from local storage.')
 const url=URL.createObjectURL(record.blob)
 const a=document.createElement('a');a.href=url;a.download=record.name||fallback||'evidence';document.body.appendChild(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}

import test from 'node:test'
import assert from 'node:assert/strict'
import {evidenceVersions,evidenceFileIds,reuploadEvidence,evidenceAttachments,makeEvidenceAttachment,changeEvidenceAttachment,appendEvidenceAttachments,attachmentFileIds} from '../src/lib/evidenceFiles.js'
import {fileReferenced} from '../src/lib/documentRules.js'
const initial={id:'ev1',name:'Voucher',fileId:'original',size:12,type:'text/plain',uploadedBy:'Auditor',uploadedAt:'2026-01-01',description:'Original notes',location:{latitude:26,longitude:80}}
const actor={id:'u1',name:'Officer'}
const file={name:'voucher.pdf',size:30,type:'application/pdf'}
const now='2026-12-02'
test('re-upload preserves available original, location, name and remark history',()=>{
 const result=reuploadEvidence(initial,initial,file,actor,'new','  corrected copy  ',['original'],now)
 assert.deepEqual(evidenceFileIds(result),['new','original'])
 assert.equal(result.name,initial.name)
 assert.deepEqual(result.location,initial.location)
 assert.equal(result.description,initial.description)
 assert.equal(result.remark,'corrected copy')
 assert.equal(result.versions[1].v,2)
 assert.equal(result.versions[1].name,'voucher.pdf')
 assert.equal(result.versions[1].userId,'u1')
 assert.equal(result.versions[1].uploadedAt,now)
 assert.equal(result.versions[0].fileId,'original')
 assert.ok(fileReferenced('original',[],[{evidence:[result]}]))
 assert.throws(()=>reuploadEvidence(result,initial,file,actor,'other','remark',[],now),/changed/)
 assert.throws(()=>reuploadEvidence(initial,initial,file,actor,'other',' ',[],now),/remark/)
 assert.throws(()=>reuploadEvidence(null,initial,file,actor,'other','remark',[],now),/changed/)
})
test('lost original remains recorded without a dangling attachment reference',()=>{
 const result=reuploadEvidence(initial,initial,file,actor,'new','Original missing',[],now)
 assert.deepEqual(evidenceFileIds(result),['new'])
 assert.deepEqual(result.versions[0],{...evidenceVersions(initial)[0],fileId:null,missingFileId:'original',missing:true})
 const again=reuploadEvidence(result,result,file,actor,'third','New copy',['new'],now)
 assert.equal(again.versions.length,3)
 assert.equal(again.versions[2].v,3)
 assert.equal(again.versions[1].note,'Original missing')
 assert.deepEqual(evidenceFileIds(again),['third','new'])
})
test('note-only evidence gets its first version when attaching a document',()=>{
 const note={id:'note',name:'Notes',fileId:null,size:0,versions:[]}
 assert.deepEqual(evidenceVersions(note),[])
 const result=reuploadEvidence(note,note,file,actor,'one','Added supporting file',[],now)
 assert.equal(result.versions[0].v,1)
})

test('legacy attachment migrates on edit and additional documents retain independent histories',()=>{
 const old=evidenceAttachments(initial)[0]
 const extra=makeEvidenceAttachment(file,actor,'att2','file2',null,now)
 const group=appendEvidenceAttachments(initial,[extra])
 assert.equal(group.attachments.length,2)
 assert.equal(group.attachments[0].id,old.id)
 assert.equal(group.fileId,undefined)
 assert.deepEqual(evidenceFileIds(group),['original','file2'])
 const replaced=changeEvidenceAttachment(group,old,a=>reuploadEvidence(a,old,file,actor,'file3','New copy',['original','file2'],now))
 assert.deepEqual(attachmentFileIds(replaced.attachments[0]),['file3','original'])
 assert.deepEqual(replaced.attachments[1],extra)
 assert.throws(()=>changeEvidenceAttachment(replaced,old,()=>null),/changed/)
 const removed=changeEvidenceAttachment(replaced,extra,()=>null)
 assert.deepEqual(evidenceFileIds(removed),['file3','original'])
 assert.ok(fileReferenced('original',[],[{evidence:[removed]}]))
 assert.ok(!fileReferenced('file2',[],[{evidence:[removed]}]))
 assert.equal(removed.description,initial.description)
})

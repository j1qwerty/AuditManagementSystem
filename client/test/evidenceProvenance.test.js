import test from 'node:test'
import assert from 'node:assert/strict'
import {sha256Blob,manualLocation,provenanceFields,evidenceFreeze,assertEvidenceChanges} from '../src/lib/evidenceProvenance.js'
import {makeEvidenceAttachment,reuploadEvidence} from '../src/lib/evidenceFiles.js'
test('D02 content hashes distinguish bytes and manual location needs consent',async()=>{
 const x=await sha256Blob(new Blob(['original'])),y=await sha256Blob(new Blob(['replacement']))
 assert.match(x,/^[a-f0-9]{64}$/);assert.notEqual(x,y);assert.equal(x,await sha256Blob(new Blob(['original'])))
 assert.throws(()=>manualLocation('26','80',false),/consent/);assert.equal(manualLocation('26','80',true).captureMethod,'Manual entry')
})
test('D02 provenance links cannot escape audit and frozen evidence retains versions',()=>{
 const actor={id:'a',name:'Auditor'},rows={departments:[{id:'d',units:[{id:'u'}]}],recordRequests:[{id:'outside',auditId:'other'}],findings:[]},audit={id:'audit',departmentId:'d',unitId:'u'}
 assert.throws(()=>provenanceFields({requestId:'outside'},audit,rows,null,actor),/engagement/)
 const first=makeEvidenceAttachment({name:'a.txt',size:1,type:'text/plain'},actor,'att','file',null,'2026-12-01','', 'a'.repeat(64))
 const e={id:'e',name:'Voucher',attachments:[first],...provenanceFields({classification:'Internal',documentReference:'Ref'},audit,rows,null,actor)}
 audit.evidence=[e];audit.evidenceFreezeHistory=evidenceFreeze(audit,'2026-12-01')
 const replacement=reuploadEvidence(first,first,{name:'a2.txt',size:2,type:'text/plain'},actor,'file2','Revised',['file'],'2026-12-02','b'.repeat(64))
 assert.throws(()=>assertEvidenceChanges(audit,[]),/returned/)
 assert.doesNotThrow(()=>assertEvidenceChanges({...audit,evidenceReturned:true},[{...e,attachments:[replacement]}]))
 assert.throws(()=>assertEvidenceChanges({...audit,evidenceReturned:true},[{...e,name:'Changed'}]),/Frozen metadata/)
 assert.equal(replacement.versions[1].supersedesFileId,'file')
})

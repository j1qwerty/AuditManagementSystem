import test from 'node:test'
import assert from 'node:assert/strict'
import {sha256Blob,manualLocation,provenanceFields,evidenceFreeze,assertEvidenceChanges,evidenceParaIds,evidenceIndex,hasMatchingEvidenceBytes} from '../src/lib/evidenceProvenance.js'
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

test('IMP-14: multi-para evidence links preserve compatibility, scope, page reference and frozen metadata',()=>{
 const a={id:'a',departmentId:'d',unitId:'u'},actor={id:'auditor'},rows={departments:[{id:'d',units:[{id:'u'}]}],findings:[{id:'f1',auditId:'a',departmentId:'d'},{id:'f2',auditId:'a',departmentId:'d'},{id:'x',auditId:'other',departmentId:'d'}]}
 const fields=provenanceFields({paraIds:['f1','f2','f1'],pageReference:'12–14'},a,rows,null,actor)
 assert.deepEqual(fields.paraIds,['f1','f2']);assert.equal(fields.paraId,'f1');assert.equal(fields.pageReference,'12–14')
 assert.deepEqual(evidenceParaIds({paraId:'legacy'}),['legacy'])
 assert.throws(()=>provenanceFields({paraIds:['x']},a,rows,null,actor),/engagement/)
 const attachment={id:'att',fileId:'private-file-id',name:'voucher.pdf',versions:[{v:1,fileId:'private-file-id',sha256:'same'}]}
 const record={...fields,id:'e',name:'Voucher',location:{latitude:26},attachments:[attachment]}
 a.evidence=[record,{...record,id:'restricted',name:'RESTRICTED NAME',classification:'Restricted'}]
 assert.equal(hasMatchingEvidenceBytes(a,[{attachment}]),true)
 const index=evidenceIndex(a)
 assert.equal(index.length,1);assert.equal(index[0].pageReference,'12–14');assert.doesNotMatch(JSON.stringify(index),/private-file-id|latitude|RESTRICTED NAME/)
 a.evidenceFreezeHistory=evidenceFreeze(a,'2026-01-01')
 assert.throws(()=>assertEvidenceChanges({...a,evidenceReturned:true},[{...record,paraIds:['f2']},a.evidence[1]]),/Frozen metadata/)
})

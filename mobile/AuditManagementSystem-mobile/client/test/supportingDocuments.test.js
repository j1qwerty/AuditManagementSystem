import test from 'node:test'
import assert from 'node:assert/strict'
import {assignmentWord,requisitionWord,disposalWord,correspondenceWord} from '../src/lib/supportingDocuments.js'
import {buildDocx} from '../src/lib/auditDocx.js'
const a={id:'a',code:'A1',departmentId:'d',assignmentOrder:{reference:'ORD1',issuedAt:'2026-01-01',participants:[{name:'Auditor',role:'Lead'}]}}
test('supporting Word documents preserve real references and refuse missing source records',()=>{
 const r={id:'q',auditId:'a',departmentId:'d',items:[{name:'Vouchers',status:'Pending'}]}
 const f={issuedAt:'2026-01-01',officialNumber:'A1',status:'Open',dispositionHistory:[{type:'Disposed',reference:'MIN1'},{type:'Reopened',reference:'REOPEN1'}]}
 const c={reference:'L1',dispatchedAt:'2026-01-01',body:'Recorded letter',attachments:[{name:'copy.pdf',id:'private-file'}]}
 for(const blocks of [assignmentWord(a),requisitionWord(a,r),disposalWord(f),correspondenceWord(c)])assert.ok(buildDocx(blocks).size>1000)
 assert.throws(()=>assignmentWord({}),/order required/);assert.throws(()=>requisitionWord(a,{...r,auditId:'other'}),/Matching/);assert.throws(()=>disposalWord({issuedAt:'x'}),/history required/);assert.throws(()=>correspondenceWord({reference:'L1'}),/dispatched/)
 assert.match(JSON.stringify(disposalWord(f)),/REOPEN1/);assert.doesNotMatch(JSON.stringify(correspondenceWord(c)),/private-file/)
})

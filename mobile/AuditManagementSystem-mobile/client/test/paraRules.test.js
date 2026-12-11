import test from 'node:test'
import assert from 'node:assert/strict'
import {recordRecovery,submitComplianceResponse,resolveCompliance} from '../src/lib/paraRules.js'
import {reviseReport} from '../src/lib/reportWorkflow.js'
const rows={users:[{id:'a',role:'admin',name:'Admin',status:'Active'},{id:'c',role:'coordinator',name:'Coordinator',departmentId:'d',status:'Active'}],rolePermissions:[]}
test('recovery does not close finding, duplicate receipt rejected',()=>{
 const f={id:'f',departmentId:'d',status:'Open'}
 const next=recordRecovery(f,rows,'a',{id:'r',amount:'25.50',reference:'R1'})
 assert.equal(next.status,'Open')
 assert.equal(next.recoveries[0].amount,25.5)
 assert.throws(()=>recordRecovery(next,rows,'a',{id:'r2',amount:3,reference:'r1'}),/already exists/)
 assert.throws(()=>recordRecovery(f,rows,'c',{id:'r',amount:3,reference:'R'}))
})
test('compliance response and independent assessment preserve separate closure',()=>{
 const o={id:'o',departmentId:'d',status:'Open',complianceStatus:'Pending',history:[]}
 const response=submitComplianceResponse(o,rows,'c',{text:'Action taken',reference:'V-1'})
 assert.equal(response.status,'Open')
 assert.equal(response.complianceStatus,'Pending')
 const result=resolveCompliance(response,rows,'a',{note:'Insufficient',result:'Non-Compliant'})
 assert.equal(result.status,'Resolved')
 assert.equal(result.complianceStatus,'Non-Compliant')
 assert.equal(result.departmentResponses.length,1)
 assert.throws(()=>submitComplianceResponse({...o,departmentId:'elsewhere'},rows,'c',{text:'x'}))
})
test('draft revision increments version without changing status or identity',()=>{
 const report={id:'r',status:'Draft',version:1,history:[]}
 const revised=reviseReport(report,{version:1,title:'Corrected',summary:'Updated'},rows.users[0])
 assert.equal(revised.version,2);assert.equal(revised.id,'r');assert.equal(revised.status,'Draft')
 assert.throws(()=>reviseReport(revised,{version:1,title:'Stale'},rows.users[0]))
 assert.throws(()=>reviseReport({...revised,status:'Final'},{version:2,title:'Edit'},rows.users[0]))
})

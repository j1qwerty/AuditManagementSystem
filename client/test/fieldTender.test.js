import test from 'node:test'
import assert from 'node:assert/strict'
import {fieldAssignment,evidenceLocation,verifiedComplianceHistory} from '../src/lib/tenderRules.js'
test('task assignment requires active team membership',()=>{
 const audit={leadAuditorId:'a',team:[{userId:'b'}]},users=[{id:'a',name:'Lead',status:'Active'},{id:'b',name:'Inactive',status:'Inactive'},{id:'c',name:'Other',status:'Active'}]
 assert.equal(fieldAssignment(audit,{assignedTo:'a'},null,users).assignedName,'Lead')
 assert.throws(()=>fieldAssignment(audit,{assignedTo:'c'},null,users))
 assert.throws(()=>fieldAssignment(audit,{assignedTo:'b'},null,users))
})
test('geolocation is optional and validated',()=>{
 assert.equal(evidenceLocation(null),null)
 assert.equal(evidenceLocation({latitude:26,longitude:80,accuracy:25},'2026-11-01T10:00:00Z').accuracy,25)
 assert.throws(()=>evidenceLocation({latitude:91,longitude:80,accuracy:25},'2026-11-01'))
})
test('verified compliance history excludes noncompliant administrative closure',()=>{
 const observations=[{history:[{date:'2026-10-02'}],status:'Resolved',complianceStatus:'Compliant',resolvedAt:'2026-11-03'},{history:[{date:'2026-10-04'}],status:'Resolved',complianceStatus:'Non-Compliant',resolvedAt:'2026-10-10'}]
 assert.deepEqual(verifiedComplianceHistory(observations,new Date('2026-11-10'),2).map(m=>m.value),[0,50])
})

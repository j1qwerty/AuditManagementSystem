import test from 'node:test'
import assert from 'node:assert/strict'
import {complianceCases,independentComplianceCases} from '../src/lib/complianceCases.js'
import {linkedParaProjection} from '../src/lib/replyRules.js'
test('IMP-01/02: one official case with original linked observation history and independent external cases',()=>{
 const f={id:'f',auditId:'a',departmentId:'d',lifecycleVersion:1,issuedAt:'2026-01-01',part:'II(A)',officialNumber:'A-1',title:'Official',status:'Open',dueDate:'2026-02-01'}
 const o={id:'o',findingId:'f',auditId:'a',departmentId:'d',status:'Resolved',dueDate:'2025-12-01',history:[{event:'Old recorded action'}]}
 const external={id:'e',auditId:'a',departmentId:'d',source:'CAG / AG reference',title:'Independent'}
 const other={...o,id:'different',departmentId:'different'}
 const alias=linkedParaProjection(o,[f])
 assert.equal(alias.originalObservationStatus,'Resolved')
 assert.equal(alias.originalObservationDueDate,'2025-12-01')
 assert.deepEqual(alias.history,o.history)
 assert.deepEqual(independentComplianceCases([o,external,other],[f]).map(x=>x.id),['e','different'])
 const cases=complianceCases([o,external],[f])
 assert.equal(cases.length,2)
 assert.equal(cases[0].canonicalParaId,'f')
 assert.equal(cases[0].status,'Open')
 assert.equal(complianceCases([o],[{...f,status:'Disposed'}])[0].status,'Resolved')
 assert.equal(complianceCases([o],[{...f,issuedAt:null}]).length,0)
 assert.equal(o.status,'Resolved')
 assert.deepEqual(complianceCases([o,external],[f]),cases)
})

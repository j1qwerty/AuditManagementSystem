import test from 'node:test'
import assert from 'node:assert/strict'
import {planningContext,methodChecklist,observationSource,retentionProtected,validateRetentionChange} from '../src/lib/tenderRules.js'
test('approved study is selected only for its department and unit',()=>{
 const dept={units:[{id:'u',name:'Treasury'},{id:'v',name:'Other'}],systemStudies:[{id:'s',status:'Approved',unitId:'u',process:'Payments'},{id:'draft',status:'Draft'}]}
 assert.deepEqual(planningContext({unitId:'u',studyId:'s'},dept),{unitId:'u',unitName:'Treasury',studyId:'s',studyProcess:'Payments',studyVersion:null})
 assert.throws(()=>planningContext({unitId:'v',studyId:'s'},dept))
 assert.throws(()=>planningContext({studyId:'draft'},dept))
})
test('pre/post checklists and external references have explicit boundaries',()=>{
 assert.ok(methodChecklist('Pre-audit').items.length)
 assert.ok(methodChecklist('Post-audit').items.length>methodChecklist('Pre-audit').items.length)
 assert.equal(methodChecklist(undefined),null)
 assert.throws(()=>observationSource({source:'CAG / AG reference'}))
 assert.equal(observationSource({source:'CAG / AG reference',externalReference:'P-1'}).externalReference,'P-1')
})
test('retention cannot be shortened by ordinary editor',()=>{
 assert.equal(retentionProtected({retentionUntil:'2030-01-01'},'2026-01-01'),true)
 assert.equal(retentionProtected({permanentRetention:true},'2026-01-01'),true)
 assert.throws(()=>validateRetentionChange({permanentRetention:true},{permanentRetention:false},{role:'senior'}))
 assert.doesNotThrow(()=>validateRetentionChange({permanentRetention:true},{permanentRetention:false},{role:'admin'}))
})

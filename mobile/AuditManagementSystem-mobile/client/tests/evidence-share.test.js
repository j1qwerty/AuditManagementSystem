import test from 'node:test'
import assert from 'node:assert/strict'
import {evidenceVisible,assertEvidenceAudience,sharedEvidence} from '../src/lib/evidenceShareRules.js'
test('restricted evidence is visible only to assigned owner, lead or oversight',()=>{
 const a={leadAuditorId:'l',team:[{userId:'j'}]},e={id:'e',classification:'Restricted',uploadedById:'j'}
 assert.equal(evidenceVisible(e,a,{id:'j',role:'junior',status:'Active'}),true)
 assert.equal(evidenceVisible(e,a,{id:'x',role:'senior',status:'Active'}),false)
 assert.throws(()=>assertEvidenceAudience({...a,evidence:[e]},[],{id:'x',role:'senior',status:'Active'}))
 assert.equal(evidenceVisible(e,a,{id:'c',role:'coordinator',status:'Active'}),false)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {coverageStats,validFY,freezeCoverage} from '../src/lib/universeRules.js'
test('coverage counts distinct eligible entities; frozen denominator survives later register changes',()=>{
 const entries=Array.from({length:100},(_,i)=>({id:'e'+i,departmentId:'d',fiscalYear:'2026-27',eligibility:'Eligible'}))
 const snapshot=freezeCoverage('s','d','2026-27',{reference:'Demo order',target:12},{departments:[{id:'d'}],coverageSnapshots:[],auditees:entries},{id:'director'})
 const visits=Array.from({length:10},(_,i)=>({auditeeId:'e'+i,status:'Completed',fiscalYear:'2026-27'}))
 visits.push({...visits[0]},{auditeeId:'unknown',status:'Closed',fiscalYear:'2026-27'})
 entries.push({id:'late',eligibility:'Eligible'})
 const stats=coverageStats(snapshot.entries,visits,'2026-27')
 assert.equal(stats.eligible,100);assert.equal(stats.audited,10);assert.equal(stats.percentage,10);assert.equal(stats.duplicates,1)
 assert.equal(validFY('2026-27'),true);assert.equal(validFY('2026-28'),false)
})

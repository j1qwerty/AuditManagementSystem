import test from 'node:test'
import assert from 'node:assert/strict'
import {reviewReadiness,assertFieldworkEditable,checklistFields,auditTransition} from '../src/lib/workflow.js'
import {transitionFinding} from '../src/lib/findings.js'
const actor={id:'a',name:'Alice',role:'senior'}
test('W11-W13: readiness, fieldwork lock and checklist attribution',()=>{
 assert.equal(reviewReadiness({}).length,3);assert.throws(()=>assertFieldworkEditable({status:'Completed'}))
 const item=checklistFields(null,{id:'c',item:'Verify',category:'General',status:'Completed'},actor,'date1')
 assert.equal(item.completedById,'a')
 const reopened=checklistFields(item,{...item,status:'Pending'},actor,'date2')
 assert.equal(reopened.completedBy,null);assert.equal(reopened.statusHistory.length,2)
 const again=checklistFields(reopened,{...reopened,status:'Completed'},{id:'b',name:'Bob'},'date3')
 assert.equal(again.completedById,'b');assert.equal(again.statusHistory.length,3)
 assert.throws(()=>checklistFields(again,{...again,status:'N/A'},actor))
 const a={status:'In Progress',checklist:[again],evidence:[{fileId:'f'}],workpapers:[{status:'Reviewed'}]}
 assert.deepEqual(reviewReadiness(a),[]);assert.equal(auditTransition(a,'submit',actor,'','date',{submit:true}).status,'Under Review')
})
test('W14: same resolution reason and actor contract, no stale transitions',()=>{
 const old={status:'Open',responses:[]}
 assert.throws(()=>transitionFinding(old,'Resolved',actor,'','Open'))
 const next=transitionFinding(old,'Resolved',actor,'Verified','Open','date')
 assert.equal(next.responses[0].userId,'a');assert.equal(next.resolutionNote,'Verified')
 assert.throws(()=>transitionFinding(next,'Closed',actor,'test','Open'))
})

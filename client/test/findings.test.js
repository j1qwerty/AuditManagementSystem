import test from 'node:test'
import assert from 'node:assert/strict'
import { lakhToRupees, findingForm, editFindingFields, appendFindingResponse } from '../src/lib/findings.js'
test('F04: canonical amount roundtrip and unrelated history', () => {
 const old={id:'f',title:'Old',amount:99,amountInvolved:250000,responses:[{text:'existing'}]}
 const form=findingForm(old); assert.equal(form.amount,'2.5')
 const next=editFindingFields(old,{...form,amount:'3.25',title:'New'})
 assert.equal(next.amountInvolved,325000);assert.equal('amount' in next,false);assert.deepEqual(next.responses,old.responses)
 assert.equal(editFindingFields(next,{...findingForm(next),title:'Only title'}).amountInvolved,325000)
 for(const invalid of [-1,Infinity,'abc',1e20])assert.throws(()=>lakhToRupees(invalid))
})
test('F02/C09: append actual actor, preserve history and reject terminal response', () => {
 const old={status:'Open',responses:[]}
 const next=appendFindingResponse(old,{id:'a',name:'Admin',role:'admin'},'First','2026-12-01')
 const final=appendFindingResponse(next,{id:'c',name:'Coordinator',role:'coordinator'},'Second','2026-12-02')
 assert.equal(final.status,'Under Review');assert.deepEqual(final.responses.map(x=>[x.userId,x.role,x.text]),[['a','admin','First'],['c','coordinator','Second']])
 assert.throws(()=>appendFindingResponse({...final,status:'Closed'},{id:'c'},'Third'))
})

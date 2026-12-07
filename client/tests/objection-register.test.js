import test from 'node:test'
import assert from 'node:assert/strict'
import {objectionRegisterRows,objectionRegister,OBJECTION_FLOW_KEYS} from '../src/lib/dispositionRules.js'
import {canRoute} from '../src/lib/permissions.js'
const f={id:'a',departmentId:'d',part:'II(A)',lifecycleVersion:1,issuedAt:'2026-03-31T09:00:00Z',dispositionHistory:[{type:'Disposed',at:'2026-04-01T10:00:00Z'},{type:'Reopened',at:'2026-04-03T10:00:00Z'}]}
test('IMP-05: dated detail movements reconcile to grouped bank without legacy or future records',()=>{
 const values=[f,{...f,id:'b',issuedAt:'2026-04-05T10:00:00Z',dispositionHistory:[],status:'Disposed'},{...f,id:'future',issuedAt:'2026-05-01'},{...f,id:'legacy',lifecycleVersion:0},{...f,id:'wrongpart',part:'Unclassified'}]
 const rows=objectionRegisterRows(values,'2026-04-01','2026-04-30')
 assert.deepEqual(rows.map(r=>r.id),['a','b'])
 assert.deepEqual(rows.map(r=>[r.opening,r.additions,r.reopened,r.disposed,r.closing]),[[1,0,1,1,1],[0,1,0,0,1]])
 const [group]=objectionRegister(values,'2026-04-01','2026-04-30')
 for(const key of OBJECTION_FLOW_KEYS)assert.equal(group[key],rows.reduce((n,r)=>n+r[key],0))
 assert.equal(group.opening+group.additions+group.reopened-group.disposed,group.closing)
 assert.deepEqual(objectionRegisterRows(values,'2026-02-30','2026-04-01'),[])
 assert.equal(canRoute({role:'coordinator',status:'Active'},'/objections'),true)
 assert.equal(canRoute({role:'unassigned',status:'Active'},'/objections'),false)
})

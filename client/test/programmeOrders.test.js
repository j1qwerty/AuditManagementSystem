import test from 'node:test'
import assert from 'node:assert/strict'
import {programmeOrder,amendmentParent} from '../src/lib/programmeOrders.js'
test('special orders need documentary authority and cannot be duplicated',()=>{
 const i={id:'a',programmeKind:'surprise',scope:'Office visit',orderAuthority:'Director',orderReference:'GO-1',orderDate:'2026-01-01',orderDueDate:'2026-03-01'}
 assert.equal(programmeOrder(i,{id:'p'},{annualPlans:[]}).confidential,true)
 assert.throws(()=>programmeOrder({...i,orderReference:''},{id:'p'},{}),/authority/)
 assert.throws(()=>programmeOrder({...i,id:'b'},{id:'q'},{annualPlans:[{id:'p',items:[i]}]}),/already registered/)
})
test('approved schedule amendments preserve identity',()=>{
 const p={id:'p',status:'Approved',departmentId:'d',fiscalYear:'2026-27',items:[{id:'a',auditeeId:'e'}]}
 assert.equal(amendmentParent({...p,id:'p2',parentVersionId:'p',amendmentReason:'Dates changed'},null,{annualPlans:[p]}).id,'p')
 assert.throws(()=>amendmentParent({...p,id:'p2',parentVersionId:'p',amendmentReason:''},null,{annualPlans:[p]}),/reason/)
})

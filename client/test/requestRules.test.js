import test from 'node:test'
import assert from 'node:assert/strict'
import {requestCommand,requestVisible} from '../src/lib/requestRules.js'
const lead={id:'l',role:'senior',name:'Lead',status:'Active'},office={id:'o',role:'coordinator',departmentId:'d',officeId:'unit',status:'Active'},other={...office,id:'other',officeId:'outside'}
const audit={id:'a',departmentId:'d',unitId:'unit',leadAuditorId:'l',status:'In Progress'}
const rows={users:[lead,office,other],audits:[audit],departments:[{id:'d',units:[{id:'unit'}]}],rolePermissions:[]}
test('record receipt correction retains versions and requires all items accepted',()=>{
 let r=requestCommand(null,{id:'r',auditId:'a',action:'save',revision:0,period:'FY',authority:'Order',deadline:'2026-12-30',itemsText:'Ledger\nCashbook',recipientIds:['o']},rows,lead)
 assert.equal(requestVisible(r,office,[audit]),false)
 r=requestCommand(r,{action:'dispatch',revision:r.revision},rows,lead)
 assert.equal(requestVisible(r,other,[audit]),false)
 const id=r.items[0].id
 const supply={action:'supply',revision:r.revision,itemId:id,remarks:'First',files:[{id:'f1',name:'ledger.pdf'}]}
 assert.throws(()=>requestCommand(r,supply,rows,other),/authorized/)
 r=requestCommand(r,supply,rows,office)
 r=requestCommand(r,{action:'submit',revision:r.revision,itemId:id},rows,office)
 r=requestCommand(r,{action:'correct',revision:r.revision,itemId:id,remarks:'Missing pages'},rows,lead)
 r=requestCommand(r,{...supply,revision:r.revision,files:[{id:'f2',name:'ledger2.pdf'}]},rows,office)
 assert.equal(r.items[0].receipts.length,2)
 r=requestCommand(r,{action:'submit',revision:r.revision,itemId:id},rows,office)
 r=requestCommand(r,{action:'accept',revision:r.revision,itemId:id,remarks:'Complete'},rows,lead)
 assert.equal(r.status,'Partially supplied')
})

 test('request view follows live office posting and prevents another preparer replacing draft',()=>{
 let r=requestCommand(null,{id:'r2',auditId:'a',action:'save',revision:0,period:'FY',authority:'Order',deadline:'2026-12-30',itemsText:'Ledger',recipientIds:['o']},rows,lead)
 r=requestCommand(r,{action:'dispatch',revision:r.revision},rows,lead)
 assert.equal(requestVisible(r,office,[audit],rows),true)
 assert.equal(requestVisible(r,{...office,officeId:'outside'},[audit],rows),false)
 const unassigned={...lead,id:'stranger'}
 assert.throws(()=>requestCommand(r,{action:'extend',revision:r.revision,deadline:'2027-01-01',remarks:'Extension'},rows,unassigned),/later deadline/)
 assert.throws(()=>requestCommand(r,{action:'dispatch',revision:r.revision},rows,lead),/dispatchable/)
 })

import test from 'node:test'
import assert from 'node:assert/strict'
import {assignmentCommand} from '../src/lib/assignmentRules.js'
const author={id:'a',name:'CAO',role:'cao',status:'Active'},lead={id:'l',name:'Lead',role:'senior',status:'Active'},office={id:'o',role:'coordinator',status:'Active'}
const audit={id:'x',departmentId:'d',status:'Planned',startDate:'2026-12-01',endDate:'2026-12-30',revision:0}
const rows={users:[author,lead,office],audits:[audit],departments:[{id:'d'}],rolePermissions:[]}
const cmd={action:'issue',revision:0,leadId:'l',memberIds:[],reference:'ORDER',duties:'Check receipts',startDate:'2026-12-01',endDate:'2026-12-10',orderId:'order'}
test('assignment enforces audit-side eligibility, acknowledgements and cancellation',()=>{
 assert.throws(()=>assignmentCommand(audit,{...cmd,memberIds:['o']},rows,author),/audit-side/)
 assert.throws(()=>assignmentCommand(audit,{...cmd,memberIds:['l']},rows,author),/unique/)
 const a=assignmentCommand(audit,cmd,rows,author)
 assert.equal(a.assignmentOrder.status,'Active')
 const b=assignmentCommand(a,{action:'acknowledge',revision:a.revision,declaration:'No conflict'},rows,lead)
 assert.ok(b.assignmentOrder.participants[0].acknowledgedAt)
 assert.equal(assignmentCommand(b,{action:'cancel',revision:b.revision,reason:'Order withdrawn'},rows,author).assignmentOrder.status,'Cancelled')
})

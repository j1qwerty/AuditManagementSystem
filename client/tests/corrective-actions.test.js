import test from 'node:test'
import assert from 'node:assert/strict'
import {correctiveActionCommand,assertSeparateFollowup} from '../src/lib/correctiveActionRules.js'
const reviewer={id:'r',role:'admin',status:'Active'},office={id:'o',role:'coordinator',status:'Active',departmentId:'d'}
const rows={audits:[{id:'a',departmentId:'d'}],rolePermissions:[],departments:[{id:'d'}]}
const f={id:'f',auditId:'a',departmentId:'d',lifecycleVersion:1,issuedAt:'2026-01-01',status:'Open',revision:1,complianceStatus:'Partially Compliant',replyVersions:[{version:1,state:'Partially Compliant',by:'o',submittedBy:'o',verifiedBy:'r',verifiedAt:'2026-01-02'}]}
test('corrective tasks use a verified official reply without closing the para',()=>{
 const cmd={action:'add',id:'t',title:'Correct voucher register',owner:'Accounts officer',dueDate:'2026-04-01',revision:1}
 assert.throws(()=>correctiveActionCommand(f,cmd,rows,office))
 const next=correctiveActionCommand(f,cmd,rows,reviewer)
 assert.equal(next.correctiveActions[0].state,'Open')
 assert.throws(()=>correctiveActionCommand(next,{action:'verify',id:'t',revision:1,replyVersion:1,reason:'Checked'},rows,reviewer))
 assert.throws(()=>correctiveActionCommand(next,{action:'verify',id:'t',revision:2,replyVersion:2,reason:'Checked'},rows,reviewer))
 const done=correctiveActionCommand(next,{action:'verify',id:'t',revision:2,replyVersion:1,reason:'Checked register'},rows,reviewer)
 assert.equal(done.correctiveActions[0].state,'Verified')
 assert.equal(done.status,'Open')
 assert.equal(done.complianceStatus,'Partially Compliant')
 assert.deepEqual(done.replyVersions,f.replyVersions)
 assert.equal(f.correctiveActions,undefined)
 assert.throws(()=>assertSeparateFollowup({findingId:'f',auditId:'a',departmentId:'d'},[f]),/duplicate/)
 assert.doesNotThrow(()=>assertSeparateFollowup({findingId:'f',auditId:'a',departmentId:'d'},[{...f,lifecycleVersion:undefined}]))
 assert.doesNotThrow(()=>assertSeparateFollowup({auditId:'a',departmentId:'d'},[f]))
})

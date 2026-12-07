import test from 'node:test'
import assert from 'node:assert/strict'
import {closureReportReady} from '../src/lib/closureRules.js'
import {taskInbox} from '../src/lib/taskInbox.js'
const a={id:'a',departmentId:'d',title:'Audit',status:'Completed',annualPlanId:'p'},r={id:'r',auditId:'a',departmentId:'d',status:'Final',version:1,issuedAt:'2026-01-01',approvedAt:'2025-12-31',approvedBy:'Officer',snapshot:{version:1},officialInspection:true,dispatch:{number:'D1'},approvedInspection:{}}
test('closure task requires original issued matching report and signing policy',()=>{
 assert.equal(closureReportReady(a,r),true);for(const patch of [{departmentId:'other'},{status:'Approved'},{corrigendumOf:'prior'},{dispatch:null},{signaturePolicy:{mode:'required'}}])assert.equal(closureReportReady(a,{...r,...patch}),false)
 const actor={id:'admin',role:'admin',status:'Active'},data={audits:[a],reports:[r],departments:[{id:'d'}],rolePermissions:[]}
 assert.ok(taskInbox(data,actor).some(t=>t.type==='Close approved audit'));assert.ok(!taskInbox({...data,reports:[{...r,dispatch:null}]},actor).some(t=>t.type==='Close approved audit'));assert.ok(taskInbox({...data,reports:[]},actor).some(t=>t.type==='Prepare inspection report'))
})

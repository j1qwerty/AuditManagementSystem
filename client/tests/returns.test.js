import test from 'node:test'
import assert from 'node:assert/strict'
import {returnPeriod,periodCommand,departmentReturnCommand,returnSnapshot} from '../src/lib/returnRules.js'
const now=Date.parse('2027-04-05T10:00:00Z'),actions=['returns.period.manage','returns.prepare','returns.review']
const user=(id,role,scopeKind='state',scopeId='UP')=>({id,name:id,role,status:'Active',appointmentMode:'Reviewed',activeAppointmentId:id+'a',appointments:[{id:id+'a',userId:id,roleKey:role,side:'audit',scopeKind,scopeId,sourceOrderRef:'GO',startDate:'2026-01-01',status:'Active',actions}]})
const director=user('director','director'),owner=user('owner','cao','department','d')
const rows={users:[director,owner],rolePermissions:[{role:'director',actions},{role:'cao',actions}],departments:[{id:'d',name:'Dept',units:[]}],audits:[],findings:[],reports:[],annualPlans:[],returnPeriods:[],departmentReturns:[]}
test('UP-F01 FY boundaries, nil and immutable approved versions',()=>{
 const q4=returnPeriod(2026,'Quarterly',4)
 assert.equal(q4.from,'2027-01-01');assert.equal(q4.to,'2027-03-31');assert.equal(returnPeriod(2026,'Monthly',12).to,'2027-03-31')
 const p=periodCommand(null,{...q4,revision:0,dueDate:'2027-04-10',reference:'GO',reason:'Approved'},rows,director,now)
 const w={...rows,returnPeriods:[p]}
 const cmd={action:'save',id:'r',periodId:p.id,departmentId:'d',revision:0,nil:true,reason:'Nil'}
 const draft=departmentReturnCommand(null,cmd,w,owner,now)
 const submitted=departmentReturnCommand(draft,{action:'submit',revision:1,reason:'Submit'},w,owner,now)
 assert.equal(submitted.snapshot.nilEligible,true)
 assert.throws(()=>departmentReturnCommand(submitted,{action:'accept',revision:2,reason:'Accept',reference:'GO'},w,owner,now),/Independent/)
 const accepted=departmentReturnCommand(submitted,{action:'accept',revision:2,reason:'Accept',reference:'GO'},w,director,now)
 assert.equal(accepted.status,'Accepted')
 assert.throws(()=>departmentReturnCommand(null,{...cmd,id:'r2'},{...w,departmentReturns:[accepted]},owner,now),/new version/)
 const next=departmentReturnCommand(null,{...cmd,id:'r2',amendmentReason:'Correction'},{...w,departmentReturns:[accepted]},owner,now)
 assert.equal(next.version,2);assert.equal(accepted.snapshot.nilEligible,true)
})
test('UP-F01 carry-forward and dated issue/disposal/reopening reconcile',()=>{
 const p=returnPeriod(2026,'Quarterly',4)
 const f={id:'f',departmentId:'d',lifecycleVersion:1,part:'II(A)',issuedAt:'2026-12-01T00:00:00Z',amountInvolved:100,dispositionHistory:[{type:'Disposed',at:'2027-02-01T00:00:00Z'},{type:'Reopened',at:'2027-03-01T00:00:00Z'}]}
 const s=returnSnapshot({...rows,findings:[f]},'d',p)
 assert.deepEqual([s.parts[0].opening,s.parts[0].additions,s.parts[0].disposed,s.parts[0].reopened,s.parts[0].closing],[1,0,1,1,1])
 assert.equal(s.nilEligible,false)
})

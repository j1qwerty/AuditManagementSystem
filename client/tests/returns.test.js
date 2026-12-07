import test from 'node:test'
import assert from 'node:assert/strict'
import {returnPeriod,periodCommand,departmentReturnCommand,returnSnapshot,monthlyReviewOptions} from '../src/lib/returnRules.js'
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

test('F01 monthly committee review remains separate from return acceptance',()=>{
 const p={...returnPeriod(2026,'Monthly',12),dueDate:'2027-04-20'},chair={...owner,appointments:[{...owner.appointments[0],actions:[...actions,'committee.participate']}]},c={id:'c',kind:'ordinary',departmentId:'d',startDate:'2026-01-01',members:[{userId:chair.id,appointmentId:chair.activeAppointmentId,seat:'chair'}]},meeting={id:'m',committeeId:'c',date:'2027-04-04',phase:'Minutes confirmed',minutesVersions:[{version:1,confirmedAt:'2027-04-04T10:00:00Z',confirmationReference:'MIN'}]},ret={id:'r',periodId:p.id,departmentId:'d',version:1,revision:2,status:'Submitted',submittedAt:'2027-04-01T10:00:00Z',snapshot:{frozen:true}},w={...rows,users:[director,chair],rolePermissions:[{role:'director',actions},{role:'cao',actions:[...actions,'committee.participate']}],returnPeriods:[p],committees:[c],committeeMeetings:[meeting]}
 assert.equal(monthlyReviewOptions(ret,w,chair,now).length,1)
 assert.equal(monthlyReviewOptions(ret,w,director,now).length,0)
 const cmd={action:'committeeReview',revision:2,meetingId:'m',minutesVersion:1,reference:'REVIEW',reason:'Reviewed return'}
 const next=departmentReturnCommand(ret,cmd,w,chair,now);assert.equal(next.status,'Submitted');assert.deepEqual(next.snapshot,ret.snapshot);assert.equal(next.committeeReviews[0].returnVersion,1)
 assert.throws(()=>departmentReturnCommand(next,{...cmd,revision:3},w,chair,now),/current named/)
})


test('administrator can configure and manage returns statewide without self acceptance',()=>{
 const admin={id:'admin',name:'Administrator',role:'admin',status:'Active'},other={...admin,id:'admin2'}
 const p=periodCommand(null,{...returnPeriod(2026,'Quarterly',4),revision:0,dueDate:'2027-04-10',reference:'GO',reason:'Approved'},rows,admin,now)
 const w={...rows,returnPeriods:[p]}
 const draft=departmentReturnCommand(null,{action:'save',id:'admin-return',periodId:p.id,departmentId:'d',revision:0,nil:true,reason:'Nil'},w,admin,now)
 const submitted=departmentReturnCommand(draft,{action:'submit',revision:1,reason:'Submit'},w,admin,now)
 const approval={action:'accept',revision:2,reason:'Review',reference:'GO'}
 assert.throws(()=>departmentReturnCommand(submitted,approval,w,admin,now),/Independent/)
 assert.equal(departmentReturnCommand(submitted,approval,w,other,now).reviewerId,other.id)
})

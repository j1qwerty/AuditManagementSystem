import test from 'node:test'
import assert from 'node:assert/strict'
import {officialRecipients,policyCommand,officialAutoEligibility,prepareOfficialDispatch,referralCommand,referralProjection} from '../src/lib/officialCommunicationRules.js'
const now=Date.parse('2026-12-05T10:00:00Z'),actions=['reminders.send','reminders.policy','observation.escalate','document.upload','reminders.referral.request','reminders.referral.approve']
const actor={id:'a',name:'Officer',role:'cao',status:'Active',appointmentMode:'Reviewed',activeAppointmentId:'aa',appointments:[{id:'aa',userId:'a',roleKey:'cao',side:'audit',scopeKind:'department',scopeId:'d',sourceOrderRef:'ORDER',startDate:'2026-01-01',status:'Active',actions}]}
const office=(id,officeId,status='Active')=>({id,name:id,role:'coordinator',departmentId:'d',officeId,status})
const f={id:'f',auditId:'audit',departmentId:'d',unitId:'u',lifecycleVersion:1,issuedAt:'2026-11-01T00:00:00Z',officialNumber:'A-1',status:'Open',dueDate:'2026-12-01',recipientIds:['right','wrong','inactive']}
const rows={users:[actor,office('right','u'),office('wrong','other'),office('inactive','u','Inactive')],rolePermissions:[{role:'cao',actions},{role:'coordinator',actions}],departments:[{id:'d',units:[{id:'u'},{id:'other'}]}],audits:[{id:'audit',departmentId:'d',unitId:'u',leadAuditorId:'a'}],commsLogs:[]}
test('UP-E07 exact recipient, no assumed SLA, idempotent local policy, terminal stop',()=>{
 assert.deepEqual(officialRecipients(f,rows,now).map(x=>x.userId).sort(),['a','right'])
 assert.deepEqual(officialAutoEligibility(f,now),[])
 const updated=policyCommand(f,{revision:0,policy:{orderRef:'TEST',effectiveFrom:'2026-11-01',graceDays:1,repeatDays:2,escalateDays:5,reason:'Synthetic',enabled:true}},rows,actor,now)
 assert.deepEqual(officialAutoEligibility(updated,now),['Reminder'])
 const opt={kind:'Reminder',mode:'Automatic'}
 const sent=prepareOfficialDispatch(updated,rows,opt,now,()=>true)
 assert.equal(sent.notices.length,1);assert.equal(sent.notices[0].userId,'right')
 assert.equal(prepareOfficialDispatch(updated,{...rows,commsLogs:[sent.log]},opt,now,()=>true),null)
 assert.deepEqual(officialAutoEligibility({...updated,status:'Disposed'},now),[])
 assert.throws(()=>prepareOfficialDispatch(updated,rows,{kind:'Reminder',actorId:'a',operationId:'manual',remark:'test',recipientIds:['wrong']},now,()=>true),/eligible|assigned/)
 const pending=prepareOfficialDispatch(updated,{...rows,users:[actor]},opt,now,()=>true)
 assert.equal(pending.notices.length,0);assert.match(pending.log.deliveryState,/Pending/)
})

test('UP-E07 separate cross-office referral requires independent approval and exact target appointment',()=>{
 const receiver={id:'receiver',name:'Receiver',role:'coordinator',status:'Active',appointmentMode:'Reviewed',activeAppointmentId:'rx',officeId:'other-u',departmentId:'other',appointments:[{id:'rx',userId:'receiver',roleKey:'coordinator',side:'auditee',scopeKind:'office',scopeId:'other-u',departmentId:'other',sourceOrderRef:'GO',startDate:'2026-01-01',status:'Active',actions:['document.upload']}]}
 const reviewer={...actor,id:'reviewer',activeAppointmentId:'rr',appointments:[{...actor.appointments[0],id:'rr',userId:'reviewer'}]}
 const workspace={...rows,users:[...rows.users,receiver,reviewer],departments:[...rows.departments,{id:'other',name:'Other',units:[{id:'other-u',name:'Office'}]}]}
 const request=referralCommand(f,{action:'request',id:'ref',revision:0,reason:'Request records',reference:'GO',requestText:'Supply the requested register',targetUserId:'receiver',targetUnitId:'other-u',targetAppointmentId:'rx'},workspace,actor,now).next
 const approve={action:'approve',id:'ref',revision:1,reason:'Minimal text reviewed',reference:'APP'}
 assert.throws(()=>referralCommand(request,approve,workspace,actor,now),/Independent/)
 assert.equal(referralProjection({...workspace,findings:[request]},receiver,now).incomingReferrals.length,0)
 const approved=referralCommand(request,approve,workspace,reviewer,now)
 assert.equal(approved.notice.userId,'receiver')
 const incoming=referralProjection({...workspace,findings:[approved.next]},receiver,now).incomingReferrals
 assert.equal(incoming.length,1);assert.equal(incoming[0].requestText,'Supply the requested register');assert.equal(incoming[0].auditId,undefined)
 assert.equal(referralProjection({...workspace,findings:[approved.next]},{...receiver,activeAppointmentId:null},now).incomingReferrals.length,0)
})

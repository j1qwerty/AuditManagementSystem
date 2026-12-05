import test from 'node:test'
import assert from 'node:assert/strict'
import {constituteCommittee,committeeMemberEligible,committeePeriod,committeePolicyReady,scheduleCommitteeMeeting,committeeProjection,discloseCommitteeConflict} from '../src/lib/committeeRules.js'
const now=Date.parse('2026-12-05T10:00:00Z')
const user=(id,dept='d')=>({id,status:'Active',role:'cao',appointmentMode:'Reviewed',activeAppointmentId:'a'+id,appointments:[{id:'a'+id,userId:id,roleKey:'cao',side:'audit',scopeKind:'department',scopeId:dept,sourceOrderRef:'ORDER',startDate:'2026-01-01',status:'Active',actions:['committee.participate']}]})
const admin={id:'admin',role:'admin',status:'Active'},chair=user('chair'),secretary=user('secretary'),outsider=user('outsider','other')
const rows={users:[admin,chair,secretary,outsider],rolePermissions:[{role:'cao',actions:['committee.participate']}],departments:[{id:'d',status:'Active'},{id:'other',status:'Active'}],committees:[],committeeMeetings:[]}
const form={id:'c',name:'Ordinary committee',kind:'ordinary',departmentId:'d',orderRef:'GO-1',startDate:'2026-12-01',cadence:'Monthly',members:[{userId:'chair',appointmentId:'achair',seat:'chair'},{userId:'secretary',appointmentId:'asecretary',seat:'secretary'}]}
test('UP-E04: documented constitution, live named appointment and distinct jurisdiction',()=>{
 const c=constituteCommittee(form,rows,admin,now)
 assert.equal(committeePolicyReady(c),false)
 assert.throws(()=>constituteCommittee({...form,members:[form.members[0],{userId:'outsider',appointmentId:'aoutsider',seat:'secretary'}]},rows,admin,now),/eligible/)
 assert.throws(()=>constituteCommittee(form,rows,chair,now),/administrator/)
 assert.throws(()=>constituteCommittee({...form,id:'c2'}, {...rows,committees:[c]},admin,now),/overlapping/)
 const workspace={...rows,committees:[c]}
 assert.equal(committeeProjection(workspace,chair,now).committees.length,1)
 assert.equal(committeeProjection(workspace,outsider,now).committees.length,0)
 assert.equal(committeeProjection(workspace,{...chair,activeAppointmentId:'bad'},now).committees.length,0)
 assert.equal(committeeMemberEligible(c.members[0],c,{...rows,rolePermissions:[]},now),false)
})
test('UP-E04: FY cadence, duplicate prevention, conflict and expired appointment',()=>{
 const c=constituteCommittee(form,rows,admin,now)
 const request={id:'m',date:'2026-12-20',time:'10:00',venue:'Office'}
 const m=scheduleCommitteeMeeting(request,c,rows,secretary,now)
 assert.equal(m.period,'2026-M12')
 assert.equal(committeePeriod({...c,cadence:'Quarterly'},'2027-03-31'),'2026-Q4')
 assert.equal(committeePeriod({...c,cadence:'Quarterly'},'2027-04-01'),'2027-Q1')
 assert.throws(()=>scheduleCommitteeMeeting({...request,id:'m2',date:'2026-12-21'},c,{...rows,committeeMeetings:[m]},secretary,now),/already exists/)
 assert.throws(()=>scheduleCommitteeMeeting(request,c,rows,chair,now),/secretary/)
 const expired={...secretary,appointments:secretary.appointments.map(a=>({...a,endDate:'2026-12-04'}))}
 assert.throws(()=>scheduleCommitteeMeeting(request,c,{...rows,users:[admin,chair,expired]},expired,now),/secretary/)
 const next=discloseCommitteeConflict(m,c,{revision:1,reason:'Prior involvement'},rows,chair,now)
 assert.equal(next.conflicts[0].userId,'chair')
 assert.throws(()=>discloseCommitteeConflict(next,c,{revision:1,reason:'Other'},rows,chair,now),/changed/)
})

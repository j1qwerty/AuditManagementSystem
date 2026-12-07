import test from 'node:test'
import assert from 'node:assert/strict'
import {constituteCommittee,scheduleCommitteeMeeting,committeeProjection} from '../src/lib/committeeRules.js'
import {committeeProceedingCommand,latestConfirmedMinutes} from '../src/lib/committeeProceedings.js'
const now=Date.parse('2026-12-05T10:00:00Z'),stamp=new Date(now).toISOString()
const u=(id,dept='d')=>({id,name:id,role:'cao',status:'Active',appointmentMode:'Reviewed',activeAppointmentId:'a'+id,appointments:[{id:'a'+id,userId:id,roleKey:'cao',side:'audit',scopeKind:'department',scopeId:dept,sourceOrderRef:'GO',startDate:'2026-01-01',status:'Active',actions:['committee.participate']}]})
const chair=u('chair'),sec=u('sec'),outsider=u('outside','d2'),admin={id:'admin',status:'Active',role:'admin'}
const audit={id:'a',departmentId:'d',unitId:'u',title:'Audit',status:'Closed'}
const f=(id,part='II(B)')=>({id,part,title:id,departmentId:'d',unitId:'u',auditId:'a',status:'Open',issuedAt:stamp,issuedReportId:'r',issuedReportVersion:1,officialNumber:id,revision:1,lifecycleVersion:1,amountInvolved:100,confirmedRecoverablePaise:0})
const findings=[f('B1'),f('B2'),f('B3'),f('A1','II(A)')]
const rows={users:[chair,sec,outsider,admin],rolePermissions:[{role:'cao',actions:['committee.participate']}],departments:[{id:'d',status:'Active',units:[{id:'u'}]},{id:'d2',status:'Active'}],audits:[audit],findings,reports:[{id:'r',auditId:'a',departmentId:'d',version:1,status:'Final',officialInspection:true,dispatch:{number:'IR-1'},snapshot:{inputs:{findings}}}],committees:[],committeeMeetings:[]}
const c=constituteCommittee({id:'c',name:'Ordinary',kind:'ordinary',departmentId:'d',orderRef:'GO',startDate:'2026-01-01',cadence:'Monthly',quorum:2,policyRef:'Policy',recusalPolicy:'Declared',votingPolicy:'Recorded',members:[{userId:chair.id,appointmentId:'achair',seat:'chair'},{userId:sec.id,appointmentId:'asec',seat:'secretary'}]},rows,admin,now)
const command=(m,action,extra={},actor=sec,workspace=rows)=>committeeProceedingCommand(m,c,{action,revision:m.revision,reason:'Ref',...extra},workspace,actor,now)
test('UP-E05: wrong part, three separate decisions, confirmed minutes and amendment history',()=>{
 let m=scheduleCommitteeMeeting({id:'m',date:'2026-12-05',time:'10:00',venue:'Room'},c,rows,sec,now)
 assert.throws(()=>command(m,'addCase',{findingId:'A1',recommendation:'Review'}),/not eligible/)
 for(const findingId of ['B1','B2','B3'])m=command(m,'addCase',{findingId,recommendation:'Review'})
 let w={...rows,committees:[c],committeeMeetings:[m]}
 assert.equal(committeeProjection(w,chair,now).committeeMeetings[0].agendaVersions.length,0)
 assert.equal(committeeProjection(w,outsider,now).committeeMeetings.length,0)
 assert.equal(committeeProjection(w,admin,now).committeeMeetings[0].agendaVersions,undefined)
 m=command(m,'publish');m=command(m,'attendance',{attendance:['chair','sec']})
 for(const [findingId,decision] of [['B1','Dispose'],['B2','Defer'],['B3','Further evidence']])m=command(m,'decide',{findingId,decision,owner:'Office',dueDate:'2026-12-31',voteReference:'Vote'})
 m=command(m,'submitMinutes')
 assert.equal(latestConfirmedMinutes(m),undefined)
 assert.throws(()=>command(m,'confirmMinutes'),/Independent chair/)
 m=command(m,'confirmMinutes',{},chair)
 assert.equal(latestConfirmedMinutes(m).decisions.length,3)
 assert.equal(latestConfirmedMinutes(m).confirmedBy,'chair')
 m=command(m,'amendMinutes');m=command(m,'decide',{findingId:'B1',decision:'Defer',owner:'Office',dueDate:'2026-12-31',voteReference:'Corrected'})
 m=command(m,'submitMinutes');m=command(m,'confirmMinutes',{},chair)
 assert.equal(m.minutesVersions.length,2)
 assert.equal(m.minutesVersions[0].decisions.find(d=>d.findingId==='B1').decision,'Dispose')
 assert.equal(m.minutesVersions[1].decisions.find(d=>d.findingId==='B1').decision,'Defer')
})
test('UP-E05: stale agenda and recused quorum block confirmation',()=>{
 let m=scheduleCommitteeMeeting({id:'m',date:'2026-12-05',time:'10:00',venue:'Room'},c,rows,sec,now)
 m=command(m,'addCase',{findingId:'B1',recommendation:'Review'})
 assert.throws(()=>command(m,'publish',{},sec,{...rows,findings:findings.map(f=>f.id==='B1'?{...f,revision:2}:f)}),/changed/)
 m=command(m,'publish');m=command(m,'attendance',{attendance:['chair','sec']})
 m=command(m,'decide',{findingId:'B1',decision:'Dispose',owner:'Office',dueDate:'2026-12-31',voteReference:'Vote',recused:['sec']})
 m=command(m,'submitMinutes')
 assert.throws(()=>command(m,'confirmMinutes',{},chair),/quorum/)
})

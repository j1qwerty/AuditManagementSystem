import test from 'node:test'
import assert from 'node:assert/strict'
import {dispositionCommand,committeeDisposalChoices,objectionRegister} from '../src/lib/dispositionRules.js'
const now=Date.parse('2026-12-05T10:00:00Z'),stamp=new Date(now-86400000).toISOString()
const actions=['para.dispose','para.authority.approve','para.reopen.request','para.reopen.approve']
const user=(id,dept='d')=>({id,name:id,role:'cao',status:'Active',appointmentMode:'Reviewed',activeAppointmentId:'app-'+id,appointments:[{id:'app-'+id,userId:id,roleKey:'cao',side:'audit',scopeKind:'department',scopeId:dept,sourceOrderRef:'TEST-GO',startDate:'2026-01-01',status:'Active',actions}]})
const actor=user('officer'),reviewer=user('reviewer'),outsider=user('outsider','other')
const f={id:'f',auditId:'a',departmentId:'d',unitId:'u',lifecycleVersion:1,part:'II(A)',officialNumber:'A1',issuedAt:stamp,issuedReportId:'r',issuedReportVersion:1,revision:2,status:'Open',confirmedRecoverablePaise:0,replyVersions:[{version:1,state:'Compliant',by:'writer',submittedBy:'ddo',verifiedBy:'reviewer',verifiedAt:stamp}],recoveryLedger:[]}
const item={...f,reportId:'r',reportVersion:1}
const minutes={version:1,confirmedBy:'chair',submittedBy:'secretary',confirmedAt:stamp,confirmationReference:'MIN',cases:[item],decisions:[{findingId:'f',decision:'Dispose',reason:'Verified'}]}
const rows={users:[actor,reviewer,outsider],rolePermissions:[{role:'cao',actions}],departments:[{id:'d',units:[{id:'u'}]},{id:'other',units:[]}],audits:[{id:'a',departmentId:'d',unitId:'u',status:'Closed'}],reports:[{id:'r',version:1,auditId:'a',departmentId:'d',officialInspection:true,status:'Final',snapshot:{inputs:{findings:[f]}}}],committees:[{id:'c',name:'Serious',kind:'serious',departmentId:'d'}],committeeMeetings:[{id:'m',committeeId:'c',phase:'Minutes confirmed',minutesVersions:[minutes]}]}
const cmd=(f,action,extra={},who=actor,w=rows,t=now)=>dispositionCommand(f,{action,revision:f.revision,reason:'Reason',reference:'Order',...extra},w,who,t)
test('UP-E06 exact confirmed decision, scope, independent reply and recovery',()=>{
 assert.equal(committeeDisposalChoices(f,rows).length,1)
 const c={authority:'committee',meetingId:'m',minutesVersion:1}
 assert.throws(()=>cmd(f,'dispose',c,outsider),/authority/)
 assert.throws(()=>cmd({...f,replyVersions:[]},'dispose',c),/verification/)
 assert.throws(()=>cmd({...f,confirmedRecoverablePaise:100},'dispose',c),/balances/)
 assert.throws(()=>cmd(f,'dispose',{...c,minutesVersion:2}),/confirmed committee/)
 assert.throws(()=>cmd(f,'dispose',c,actor,{...rows,committees:[{...rows.committees[0],departmentId:'other'}]}),/confirmed committee/)
 const d=cmd(f,'dispose',c)
 assert.equal(d.status,'Disposed');assert.equal(rows.audits[0].status,'Closed')
 const req=cmd(d,'requestReopen')
 assert.throws(()=>cmd(req,'approveReopen'),/Independent/)
 const reopened=cmd(req,'approveReopen',{},reviewer,rows,now+1000)
 assert.equal(reopened.status,'Open');assert.equal(reopened.dispositionHistory.length,2)
 assert.deepEqual(objectionRegister([reopened],'2026-12-05','2026-12-05').map(({opening,additions,disposed,reopened,closing})=>[opening,additions,disposed,reopened,closing]),[[1,0,1,1,1]])
 assert.throws(()=>cmd(reopened,'dispose',c),/verification/)
})
test('UP-E06 independently approved legal authority is revision and evidence bound',()=>{
 const req=cmd(f,'requestAuthority')
 assert.throws(()=>cmd(req,'approveAuthority'),/Independent/)
 const approved=cmd(req,'approveAuthority',{},reviewer)
 assert.equal(cmd(approved,'dispose',{authority:'legal'}).status,'Disposed')
 assert.throws(()=>cmd({...approved,replyVersions:[{...f.replyVersions[0],verifiedAt:new Date(now).toISOString()}]},'dispose',{authority:'legal'}),/approved legal authority/)
})

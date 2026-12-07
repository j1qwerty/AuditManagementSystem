import test from 'node:test'
import assert from 'node:assert/strict'
import {prepareNotice,deliverNotice,editNotice,acknowledgeNotice,eligibleNoticeRecipients,noticeVisible} from '../src/lib/noticeRules.js'
const now=Date.parse('2026-12-05T06:00:00Z'),actions=['notice.compose','notice.issue','notice.schedule','notice.cancel','notice.statewide']
const d={id:'d',name:'Director',role:'director',status:'Active',appointmentMode:'Reviewed',activeAppointmentId:'p',appointments:[{id:'p',userId:'d',roleKey:'director',side:'audit',scopeKind:'department',scopeId:'a',status:'Active',startDate:'2026-01-01',sourceOrderRef:'Test order',actions}]}
const a={id:'a1',name:'A',role:'junior',status:'Active',departmentId:'a',officeId:'oa'},b={...a,id:'b1',departmentId:'b',officeId:'ob'}
const rows={users:[d,a,b],departments:[{id:'a',units:[{id:'oa'}]},{id:'b',units:[{id:'ob'}]}],rolePermissions:[{role:'director',actions}]}
const input={title:'Test',body:'Records',priority:'Important',recipientIds:['a1','a1'],scheduledAt:new Date(now+60000).toISOString(),acknowledgmentRequired:true}
test('reviewed scope, schedule revision, live delivery and separate acknowledgment',()=>{
 assert.deepEqual(eligibleNoticeRecipients(d,rows,now).map(u=>u.id),['a1'])
 assert.throws(()=>prepareNotice(rows,'d',{...input,recipientIds:['b1']},'n',now),/scope/)
 const n=prepareNotice(rows,'d',input,'n',now)
 assert.throws(()=>editNotice(n,rows,d,{...input,revision:0},now),/changed/)
 const edited=editNotice(n,rows,d,{...input,revision:1,title:'Revised'},now)
 assert.equal(edited.revision,2)
 const sent=deliverNotice(edited,rows,now+60001).notice
 assert.equal(sent.status,'Sent')
 assert.throws(()=>acknowledgeNotice(sent,a,now+60001),/Open/)
 const opened={...sent,readBy:['a1']}
 assert.equal(opened.acknowledgedBy.length,0)
 assert.equal(acknowledgeNotice(opened,a,now+60001).acknowledgedBy.length,1)
 assert.equal(noticeVisible(b,sent,now+60001),false)
 assert.equal(deliverNotice(sent,rows,now+60001),null)
 const moved={...rows,users:[d,{...a,departmentId:'b',officeId:'ob'},b]}
 assert.equal(deliverNotice(n,moved,now+60001).notice.status,'Cancelled')
 const revoked={...rows,users:[{...d,appointments:[{...d.appointments[0],status:'Revoked'}]},a,b]}
 assert.equal(deliverNotice(n,revoked,now+60001).notice.cancelReason,'Sender no longer authorized')
})
test('statewide selection requires distinct grant',()=>{
 const state={...d,appointments:[{...d.appointments[0],scopeKind:'state',scopeId:'UP',actions:actions.filter(x=>x!=='notice.statewide')}]}
 assert.equal(eligibleNoticeRecipients(state,{...rows,users:[state,a,b]},now).length,0)
})


test('All notices sorts newest first without mutating the scoped projection',async()=>{
 const {sortNoticesNewest}=await import('../src/lib/noticeRules.js')
 const rows=[{id:'old',createdAt:'2026-12-01'},{id:'sent',createdAt:'2026-11-01',sentAt:'2026-12-04'},{id:'scheduled',createdAt:'2026-12-03',scheduledAt:'2027-01-01'}]
 assert.deepEqual(sortNoticesNewest(rows).map(n=>n.id),['sent','scheduled','old'])
 assert.equal(rows[0].id,'old')
})

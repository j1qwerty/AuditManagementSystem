import test from 'node:test'
import assert from 'node:assert/strict'
import {correspondenceCommand,correspondenceVisible} from '../src/lib/correspondenceRules.js'
import {taskInbox} from '../src/lib/taskInbox.js'
const now=Date.parse('2026-12-05T10:00:00Z'),actions=['correspondence.issue','correspondence.receive']
const user=(id,unit)=>({id,name:id,role:'cao',status:'Active',appointmentMode:'Reviewed',activeAppointmentId:id+'a',appointments:[{id:id+'a',userId:id,roleKey:'cao',side:'audit',scopeKind:'office',scopeId:unit,sourceOrderRef:'GO',startDate:'2026-01-01',status:'Active',actions}]})
const sender=user('s','u1'),recipient=user('r','u2'),other=user('x','u3')
const rows={users:[sender,recipient,other],rolePermissions:[{role:'cao',actions}],departments:[{id:'d',name:'Dept',units:['u1','u2','u3'].map(id=>({id,name:id}))}],audits:[],correspondence:[]}
test('UP-F05 exact appointment correspondence and derived receipt task',()=>{
 const {letter,notice}=correspondenceCommand(null,{action:'dispatch',revision:0,id:'letter',recipientId:'r',recipientAppointmentId:'ra',reference:'OUT-1',subject:'Records',body:'Please supply register',reason:'Official request',attachments:[]},rows,sender,now)
 assert.equal(notice.userId,'r');assert.equal(correspondenceVisible(letter,other,rows,now),false)
 assert.equal(correspondenceVisible(letter,recipient,rows,now),true)
 assert.equal(taskInbox({...rows,correspondence:[letter]},recipient,now).length,1)
 assert.throws(()=>correspondenceCommand(letter,{action:'acknowledge',revision:1,reference:'IN-1',reason:'Received'},rows,other,now),/receiving/)
 const done=correspondenceCommand(letter,{action:'acknowledge',revision:1,reference:'IN-1',reason:'Received'},rows,recipient,now).letter
 assert.equal(done.status,'Acknowledged');assert.equal(taskInbox({...rows,correspondence:[done]},recipient,now).length,0)
 assert.equal(correspondenceVisible(letter,{...recipient,activeAppointmentId:null},rows,now),false)
})

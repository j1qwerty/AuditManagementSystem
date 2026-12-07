import test from 'node:test'
import assert from 'node:assert/strict'
import {liveCommandActor,commandNotifications,assertSameRevision,assertAuditParent} from '../src/lib/commandRules.js'
const actor={id:'a',name:'Actor',role:'senior',status:'Active'}
const rows={users:[actor,{id:'b',role:'junior',status:'Active'},{id:'c',role:'junior',status:'Inactive'}],rolePermissions:[],audits:[{id:'au',departmentId:'d'}]}
test('UP-A04: live grants and actor state checked at command time',()=>{
 assert.equal(liveCommandActor(rows,actor,['audit.execute']),actor)
 assert.throws(()=>liveCommandActor({...rows,users:[{...actor,status:'Inactive'}]},actor,['audit.execute']),/active/)
 assert.throws(()=>liveCommandActor({...rows,rolePermissions:[{role:'senior',actions:[]}]},actor,['audit.execute']),/permission/)
 assert.throws(()=>assertSameRevision({version:2},{version:1},['version']),/changed/)
 assert.throws(()=>assertAuditParent(rows,{auditId:'au',departmentId:'wrong'}),/valid/)
 assert.equal(assertAuditParent(rows,{auditId:'au',departmentId:'d'}).id,'au')
})
test('UP-A04: notification outbox deduplicates and excludes inactive or self',()=>{
 let n=0
 const records=commandNotifications([{userIds:['a','b','b','c','missing'],type:'Review',title:'Reviewed'}],rows,actor,null,()=>String(++n),'now')
 assert.deepEqual(records.map(r=>r.userId),['b'])
})

test('message notifications use participant membership instead of audit scope',()=>{
 const recipient={id:'b',role:'coordinator',status:'Active',appointmentMode:'Reviewed',appointments:[]}
 const outside={...recipient,id:'outside'},workspace={...rows,users:[actor,recipient,outside]}
 const records=commandNotifications([{userIds:['b','outside'],type:'Message',title:'Message'}],workspace,actor,{threadId:'t',from:'a',to:['b']},()=> 'n','now')
 assert.deepEqual(records.map(x=>x.userId),['b'])
})

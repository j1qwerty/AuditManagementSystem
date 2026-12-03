import test from 'node:test'
import assert from 'node:assert/strict'
import {prepareNotice,deliverNotice,cancelNotice,noticeVisible} from '../src/lib/noticeRules.js'
const users=[{id:'d',role:'director',name:'Director',status:'Active'},{id:'a',role:'junior',status:'Active'},{id:'b',role:'junior',status:'Inactive'},{id:'x',role:'junior',status:'Active'}]
const now=1700000000000
const input={title:'Circular',body:'Submit records',priority:'Important',recipientIds:['a','a','b','d']}
test('broadcast authority, active recipients and visibility',()=>{
 const n=prepareNotice({users},'d',input,'n',now)
 assert.deepEqual(n.recipientIds,['a'])
 assert.throws(()=>prepareNotice({users},'a',input,'n',now),/authorized/)
 assert.equal(noticeVisible(users[1],n),false)
 const p=deliverNotice(n,users,now)
 assert.equal(p.notice.status,'Sent')
 assert.equal(p.notifications.length,1)
 assert.equal(p.notifications[0].id,'n:notice:a')
 assert.equal(noticeVisible(users[1],p.notice),true)
 assert.equal(noticeVisible(users[3],p.notice),false)
 assert.equal(deliverNotice(p.notice,users,now),null)
})
test('schedule is future-only, cancel and revalidate at delivery',()=>{
 assert.throws(()=>prepareNotice({users},'d',{...input,scheduledAt:new Date(now).toISOString()},'n',now),/future/)
 const n=prepareNotice({users},'d',{...input,scheduledAt:new Date(now+1000).toISOString()},'n',now)
 assert.equal(deliverNotice(n,users,now),null)
 assert.throws(()=>cancelNotice(n,users[1],now))
 assert.equal(deliverNotice(cancelNotice(n,users[0],now),users,now+1000),null)
 assert.equal(deliverNotice(n,users,now+1000).notice.status,'Sent')
 assert.equal(deliverNotice(n,users.map(u=>u.id==='d'?{...u,status:'Inactive'}:u),now+1000).notice.status,'Cancelled')
})

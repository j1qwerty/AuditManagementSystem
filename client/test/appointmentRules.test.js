import test from 'node:test'
import assert from 'node:assert/strict'
import {appointmentFields,changeAppointments,resolveActor,appointmentActive} from '../src/lib/appointmentRules.js'
import {canAction,canRoute} from '../src/lib/permissions.js'
import {requireAction} from '../src/lib/planningRules.js'
import {projectUser} from '../src/lib/backup.js'
const now=Date.parse('2026-12-03T12:00:00Z')
const user={id:'u',role:'senior',status:'Active',designation:'Director',name:'Test',email:'u@example.test'}
const workspace={departments:[{id:'d',status:'Active'}],audits:[]}
const form={id:'a',roleKey:'senior',startDate:'2026-12-01',endDate:'2099-12-31',sourceOrderRef:'TEST',scopeKind:'department',scopeId:'d',actions:['audit.execute']}
const add=(u,f=form)=>changeAppointments(u,{action:'add',revision:u.appointmentRevision||0,form:f},['audit.execute'],workspace,now)
test('UP-A02 reviewed grant is explicit, dated and independent of designation',()=>{
 const u=add(user)
 assert.equal(resolveActor(u,now).role,'senior')
 assert.equal(canAction({...u,designation:'Secretary'},'audit.execute'),true)
 assert.equal(canAction(u,'report.create'),false)
 assert.equal(appointmentActive({...u.appointments[0],endDate:'2026-12-02'},now),false)
 const expired={...u,appointments:[{...u.appointments[0],endDate:'2026-12-02'}]}
 assert.equal(resolveActor(expired,now).role,'unassigned')
 assert.equal(canRoute(expired,'/audits'),false)
 assert.equal(canRoute(expired,'/profile'),true)
 assert.throws(()=>requireAction({users:[expired],rolePermissions:[]},'u','audit.execute'),/permission/)
 assert.equal(canAction({...u,status:'Inactive'},'audit.execute'),false)
 assert.equal(canAction({...user,role:'unknown'},'audit.execute'),false)
})
test('UP-A02 multi-role selection and revocation preserve history and no silent fallback',()=>{
 let u=add(user);u=add(u,{...form,id:'b',roleKey:'junior'})
 u=changeAppointments(u,{action:'select',id:'b',revision:2},[],workspace,now)
 assert.equal(resolveActor(u,now).role,'junior')
 u=changeAppointments(u,{action:'revoke',id:'b',revision:3,reason:'Transfer'},[],workspace,now)
 assert.equal(resolveActor(u,now).role,'unassigned')
 assert.equal(u.appointments.length,2)
 assert.equal(projectUser(u).appointments[1].revocationReason,'Transfer')
 assert.throws(()=>changeAppointments(u,{action:'select',id:'a',revision:2},[],workspace,now),/changed/)
 assert.throws(()=>appointmentFields({...user,role:'admin'},form,['audit.execute'],workspace,now),/administrator/)
 assert.throws(()=>appointmentFields(user,{...form,actions:['user.manage']},['user.manage'],workspace,now),/explicit/)
 assert.equal(canAction({...user,role:'admin'},'user.manage'),true)
})

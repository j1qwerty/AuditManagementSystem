import test from 'node:test'
import assert from 'node:assert/strict'
import {canAccess,grantMatches,visibleWorkspace,guardScopeWrite,scopeSubject} from '../src/lib/scopeRules.js'
import {resolveActor} from '../src/lib/appointmentRules.js'
const departments=[{id:'d',name:'Department',units:[{id:'h',district:'Hardoi'},{id:'hc',district:'Hardoi',parentId:'h'},{id:'l',district:'Lucknow'}]},{id:'x',name:'Other',units:[{id:'xh',district:'Hardoi'}]}]
const audits=[{id:'a',departmentId:'d',unitId:'hc'},{id:'b',departmentId:'d',unitId:'l'},{id:'c',departmentId:'x',unitId:'xh'},{id:'orphan',departmentId:'missing'}]
const findings=audits.map((a,i)=>({id:'f'+i,auditId:a.id,departmentId:a.departmentId}))
const data={departments,audits,findings,observations:[],reports:[],documents:[],messages:[],notices:[],notifications:[],transactions:[],teams:[],commsLogs:[],rolePermissions:[]}
const user=(scopeKind,scopeId,departmentId=null)=>({id:'u',role:'senior',status:'Active',appointmentMode:'Reviewed',activeAppointmentId:'p',appointments:[{id:'p',userId:'u',roleKey:'senior',side:'audit',sourceOrderRef:'TEST',status:'Active',startDate:'2020-01-01',actions:['audit.execute'],scopeKind,scopeId,departmentId}]})
test('UP-A03 intersection, office subtree, audit scope and parent references',()=>{
 const u=user('district','up-hardoi','d')
 assert.deepEqual(audits.filter(a=>canAccess(u,'view',a,data)).map(a=>a.id),['a'])
 assert.equal(canAccess(u,'audit.execute',findings[0],data),true)
 assert.equal(canAccess(u,'audit.execute',{...findings[0],departmentId:'x'},data),false)
 assert.equal(canAccess(u,'report.create',findings[0],data),false)
 assert.equal(canAccess(user('office','h'),'view',audits[0],data),true)
 assert.equal(canAccess(user('office','h'),'view',audits[1],data),false)
 assert.equal(canAccess(user('audit','a'),'view',audits[0],data),true)
 assert.equal(canAccess(user('audit','a'),'view',audits[1],data),false)
 assert.equal(canAccess(user('state','UP'),'view',audits[3],data),false)
 assert.equal(scopeSubject({auditId:'missing',departmentId:'d'},data),null)
 assert.equal(canAccess({...u,appointments:[{...u.appointments[0],endDate:'2020-01-02'}]},'view',audits[0],data),false)
})
test('UP-A03 projection and live scope checks deny same-department different district',()=>{
 const u=user('district','up-hardoi','d'),actor=resolveActor(u),projected=visibleWorkspace(data,actor)
 assert.deepEqual(projected.audits.map(a=>a.id),['a'])
 assert.deepEqual(projected.findings.map(a=>a.id),['f0'])
 assert.deepEqual(projected.departments.map(d=>d.id),['d'])
 assert.deepEqual(projected.departments[0].units.map(a=>a.id),['h','hc'])
 const rows={...data,users:[u]}
 assert.doesNotThrow(()=>guardScopeWrite(rows,actor,'audits',audits[0],audits[0]))
 assert.throws(()=>guardScopeWrite(rows,actor,'audits',audits[0],audits[1]),/scope/)
 assert.throws(()=>guardScopeWrite({...rows,users:[{...u,activeAppointmentId:'missing'}]},actor,'audits',audits[0],null),/changed/)
 assert.equal(visibleWorkspace(data,{...u,activeAppointmentId:'missing'}).audits.length,0)
})

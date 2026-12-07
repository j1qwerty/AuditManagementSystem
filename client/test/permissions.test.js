import test from 'node:test'
import assert from 'node:assert/strict'
import {ROLES, ACTIONS, canAction, canDefault, canModule, canRoute, effectiveActions, validatePermissionEdit} from '../src/lib/permissions.js'
import {requireAction} from '../src/lib/planningRules.js'
const actor = role => ({id:role,role,status:'Active'})
const admin = actor('admin'), senior = actor('senior')
test('UP-A01: route policy includes every existing module and junior log only',()=>{
 const common=['/dashboard','/departments','/department/d','/department/d/study','/audits','/audit/a','/findings','/compliance','/reports','/documents','/messages','/notices','/notices/n','/profile','/guide']
 for(const role of Object.keys(ROLES)){
  const u=actor(role)
  for(const path of common)assert.equal(canRoute(u,path),true,role+' '+path)
  for(const path of ['/planning','/analytics'])assert.equal(canRoute(u,path),['admin','director','cao','senior'].includes(role))
  assert.equal(canRoute(u,'/teams'),['admin','director','cao'].includes(role))
  assert.equal(canRoute(u,'/activity'),['admin','director'].includes(role))
  for(const path of ['/users','/settings'])assert.equal(canRoute(u,path),role==='admin')
  assert.equal(canModule(u,'compliance'),role!=='junior')
  assert.equal(canRoute(u,'/bad'),false)
  assert.equal(canRoute({...u,status:'Inactive'},'/dashboard'),false)
 }
 assert.equal(canRoute(actor('unknown'),'/dashboard'),false)
 assert.equal(canRoute(actor('junior'),'#/compliance?tab=all'),true)
})
test('UP-A01: UI and transaction permission resolver use same effective grants',()=>{
 const rows={users:[admin,senior],rolePermissions:[]}
 assert.equal(canDefault(senior,'audit.execute'),true)
 assert.equal(requireAction(rows,'senior','audit.execute'),senior)
 rows.rolePermissions=[{id:'perm_senior',role:'senior',actions:['unknown','constructor','report.create']}]
 assert.deepEqual(effectiveActions('senior',rows.rolePermissions),['report.create'])
 assert.equal(canAction(senior,'audit.execute',rows.rolePermissions),false)
 assert.throws(()=>requireAction(rows,'senior','audit.execute'),/permission/)
 assert.equal(canAction(senior,'unknown',rows.rolePermissions),false)
 assert.equal(canAction(admin,'constructor',rows.rolePermissions),false)
 assert.throws(()=>requireAction({...rows,users:[{...senior,status:'Inactive'}]},'senior','report.create'),/active/)
 assert.equal(canAction(admin,'user.manage',[{role:'admin',actions:[]}]),true)
 assert.equal(canAction(senior,'report.create',[{role:'senior',actions:null}]),false)
})
test('UP-A01: permission edits validate administrator, action IDs, and stale grants',()=>{
 const rows={users:[admin,senior],rolePermissions:[]}
 const expected=effectiveActions('senior')
 assert.deepEqual(validatePermissionEdit(rows,'admin','senior',['report.create','report.create'],expected),['report.create'])
 assert.throws(()=>validatePermissionEdit(rows,'senior','junior',[],effectiveActions('junior')),/Administrator/)
 assert.throws(()=>validatePermissionEdit(rows,'admin','admin',[],effectiveActions('admin')),/non-administrator/)
 assert.throws(()=>validatePermissionEdit(rows,'admin','senior',['fake'],expected),/Unknown/)
 assert.throws(()=>validatePermissionEdit({...rows,rolePermissions:[{role:'senior',actions:[]}]},'admin','senior',['report.create'],expected),/another tab/)
})


test('administrator has every current action, even with an outdated permission record',()=>{
 const keys=Object.keys(ACTIONS)
 assert.deepEqual(effectiveActions('admin',[{role:'admin',actions:[]}]),keys)
 for(const key of keys){assert.equal(canAction(admin,key,[{role:'admin',actions:[]}]),true,key);assert.equal(canAction({...admin,status:'Inactive'},key),false,key)}
 assert.equal(canAction(admin,'unknown.permission'),false)
 assert.equal(canAction(senior,'reference.manage'),false)
})

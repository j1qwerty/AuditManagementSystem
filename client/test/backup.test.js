import test from 'node:test'
import assert from 'node:assert/strict'
import { projectUser, restoreUser, workspaceDiagnostics } from '../src/lib/backup.js'

const original = { id:'user1',name:'Fixture',email:'fixture@example.test',role:'admin',password:'distinctive-secret-fixture',session:{token:'private'},refreshToken:'private-refresh',extra:{password:'nested'} }
test('I02: backup user projection is an allowlist without credentials',()=>{
  const exported=projectUser(original)
  assert.deepEqual(exported,{id:'user1',name:'Fixture',email:'fixture@example.test',role:'admin'})
  assert.ok(!JSON.stringify(exported).includes('secret-fixture'))
  assert.ok(!JSON.stringify(exported).includes('private'))
})
test('I02: legacy import ignores password and preserves local credential',()=>{
  const incoming={...original,name:'Updated',password:'untrusted-import'}
  assert.equal(restoreUser(incoming,original,'demo').password,original.password)
  assert.equal(restoreUser(incoming,null,'demo').password,'demo')
  assert.equal(restoreUser(incoming,original,'demo').name,'Updated')
})
test('I02: diagnostics contain only collection counts',()=>{
  assert.deepEqual(workspaceDiagnostics({users:[original],files:[{blob:'bytes'}],session:{token:'private'}}),{stores:{users:1,files:1}})
})

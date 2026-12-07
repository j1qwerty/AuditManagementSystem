import test from 'node:test'
import assert from 'node:assert/strict'
import { accountFields } from '../src/lib/accounts.js'
const form={name:'Fixture',email:'test@example.test',role:'junior',designation:'Updated',departmentId:'d',phone:'',status:'Active',password:''}
const defaults={id:'u',defaultPassword:'demo',avatarColor:'#123456',now:'2026-12-01'}
test('I03: ordinary edit preserves the stored password and unrelated fields',()=>{
  const existing={id:'u',password:'changed-password',avatarColor:'#654321',joined:'old',lastLogin:'recent',other:true}
  const next=accountFields(form,existing,defaults)
  assert.equal(next.password,'changed-password')
  assert.equal(next.designation,'Updated')
  assert.equal(next.avatarColor,'#654321')
  assert.equal(next.lastLogin,'recent')
  assert.equal(next.other,true)
})
test('I03: explicit replacement and new account defaults are separate',()=>{
  assert.equal(accountFields({...form,password:'replacement'},{id:'u',password:'old'},defaults).password,'replacement')
  assert.equal(accountFields(form,null,defaults).password,'demo')
})

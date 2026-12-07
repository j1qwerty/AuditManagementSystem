import test from 'node:test'
import assert from 'node:assert/strict'
import {validateAccount,assertActiveAdmin,referencesToUser} from '../src/lib/accounts.js'
const admin={id:'a',name:'Admin',email:'admin@x.test',role:'admin',status:'Active'}
test('I12/I13/I15: normalized unique identity, required coordinator department, last admin',()=>{
 const rows={users:[admin],departments:[{id:'d'}]}
 assert.throws(()=>validateAccount({id:'b',name:'New',email:' ADMIN@X.TEST ',role:'junior'},rows))
 assert.throws(()=>validateAccount({id:'b',name:'New',email:'not-email',role:'junior'},rows))
 assert.throws(()=>validateAccount({id:'b',name:'New',email:'new@x.test',role:'coordinator'},rows))
 assert.equal(validateAccount({id:'b',name:' New ',email:' NEW@X.TEST ',role:'coordinator',departmentId:'d'},rows).email,'new@x.test')
 assert.throws(()=>assertActiveAdmin([admin],'a',{...admin,status:'Inactive'}))
 assert.doesNotThrow(()=>assertActiveAdmin([admin,{...admin,id:'b'}],'a',null))
 assert.deepEqual(referencesToUser({users:[admin],audits:[{leadAuditorId:'a'}],documents:[{sharedWith:[{userId:'a'}]}]},'a'),[['audits',1],['documents',1]])
})

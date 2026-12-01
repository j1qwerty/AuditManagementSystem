import test from 'node:test'
import assert from 'node:assert/strict'
import { buildWorkspaceBackup, parseWorkspaceBackup } from '../src/lib/backup.js'

const names=['users','documents','audits','files','activity']
const source=async()=>buildWorkspaceBackup({
  users:[{id:'u',name:'Admin',email:'admin@example.test',role:'admin',status:'Active',password:'secret'}],
  documents:[{id:'doc',name:'Document',fileId:'v2',versions:[{fileId:'v1'},{fileId:'v2'}]}],
  audits:[{id:'a',code:'A',title:'Audit',status:'Planned',evidence:[{fileId:'ev'}]}],
  files:['v1','v2','ev'].map(id=>({id,name:id+'.txt',blob:new Blob([id],{type:'text/plain'})})),activity:[]
},'Fixture')
test('D03: complete backup decodes and validates all referenced blobs',async()=>{
  const plan=parseWorkspaceBackup(await source(),names)
  assert.equal(plan.mode,'replace')
  assert.equal(plan.fileCount,3)
  for(const row of plan.rows.files)assert.equal(await row.blob.text(),row.id)
  assert.equal(plan.rows.users[0].password,undefined)
})
test('D03: reject unsupported version, missing stores, duplicate IDs, bad bytes and broken file references',async()=>{
  for(const mutate of [
    b=>b.version=99,b=>delete b.stores.activity,b=>b.stores.files.push(b.stores.files[0]),
    b=>b.stores.files[2].bytes='???',b=>b.stores.files[2].size=100,
    b=>b.stores.documents[0].versions[0].fileId='absent',b=>b.stores.audits[0].evidence[0].fileId='absent'
  ]){
    const b=await source();mutate(b);assert.throws(()=>parseWorkspaceBackup(b,names))
  }
  assert.throws(()=>parseWorkspaceBackup({unrelated:[]},names),/No recognized/)
})
test('D03: legacy metadata is explicitly separate and credentials are removed',()=>{
  const plan=parseWorkspaceBackup({users:[{id:'u',name:'Admin',email:'admin@example.test',role:'admin',status:'Active',password:'bad'}]},names)
  assert.equal(plan.mode,'merge')
  assert.equal(plan.metadataOnly,true)
  assert.equal(plan.rows.users[0].password,undefined)
  assert.ok(!Object.hasOwn(plan.rows,'files'))
})

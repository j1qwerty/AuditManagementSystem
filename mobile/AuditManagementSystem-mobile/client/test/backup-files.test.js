import test from 'node:test'
import assert from 'node:assert/strict'
import { buildWorkspaceBackup, bytesToBase64 } from '../src/lib/backup.js'

test('D02: backup includes both document versions and attachment bytes',async()=>{
  const files=[
    {id:'v1',name:'one.txt',blob:new Blob(['version one'],{type:'text/plain'})},
    {id:'v2',name:'two.bin',blob:new Blob([new Uint8Array([0,255,127,10])],{type:'application/octet-stream'})},
    {id:'evidence',name:'evidence.txt',blob:new Blob(['audit attachment'],{type:'text/plain'})}
  ]
  const backup=await buildWorkspaceBackup({files,users:[{id:'user',name:'Fixture',password:'distinctive-secret'}],documents:[{id:'doc',fileId:'v2',versions:[{v:1,fileId:'v1'},{v:2,fileId:'v2'}]}],audits:[{id:'audit',evidence:[{fileId:'evidence'}]}]},'Fixture')
  assert.equal(backup.version,1)
  assert.equal(backup.format,'ams-workspace')
  assert.equal(backup.stores.files.length,3)
  for(const file of files){
    const saved=backup.stores.files.find(row=>row.id===file.id)
    assert.equal(saved.name,file.name)
    assert.equal(saved.type,file.blob.type)
    assert.deepEqual(Buffer.from(saved.bytes,'base64'),Buffer.from(await file.blob.arrayBuffer()))
  }
  assert.ok(!JSON.stringify(backup).includes('distinctive-secret'))
  assert.equal(backup.preferences,'excluded')
})
test('D02: incomplete file snapshots reject',async()=>{
  await assert.rejects(buildWorkspaceBackup({users:[]},'Fixture'),/File collection/)
  await assert.rejects(buildWorkspaceBackup({files:[{id:'broken'}]},'Fixture'),/Missing file contents/)
})
test('D02: base64 handles multi-chunk binary data',()=>{
  const input=Uint8Array.from({length:70000},(_,i)=>i%256)
  assert.deepEqual(Buffer.from(bytesToBase64(input),'base64'),Buffer.from(input))
})

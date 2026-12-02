import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {signingPayload,verifySignature,verifyStoredSignature,attachSignature,reportSigningState,canonical} from '../src/lib/digitalSignature.js'
import {evidenceMapUrls} from '../src/lib/evidenceMap.js'
test('real RSA signature from OpenSSL certificate, rejection of tampering and wrong issuer',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ams-sign-'))
 try{
  const run=(...args)=>execFileSync('openssl',args,{cwd:dir,stdio:'ignore'})
  run('req','-x509','-newkey','rsa:2048','-nodes','-keyout','key.pem','-out','cert.pem','-subj','/CN=Test DSC only','-days','1')
  const report={id:'r1',version:1,status:'Final',issuedById:'director',snapshot:{version:1,inputs:{audits:[{id:'a1',title:'Audit'}]}}}
  writeFileSync(join(dir,'payload'),await signingPayload(report))
  run('dgst','-sha256','-sign','key.pem','-out','report.sig','payload')
  const cert=readFileSync(join(dir,'cert.pem')),sig=readFileSync(join(dir,'report.sig'))
  const verified=await verifySignature(report,cert,sig)
  assert.equal(verified.valid,true)
  assert.equal((await verifySignature({...report,version:2},cert,sig)).valid,false)
  assert.equal((await verifySignature({...report,snapshot:{version:1,inputs:{audits:[]}}},cert,sig)).valid,false)
  const corrupted=Buffer.from(sig);corrupted[0]^=1
  assert.equal((await verifySignature(report,cert,corrupted)).valid,false)
  await assert.rejects(verifySignature(report,new Uint8Array([48,0]),sig))
  const {valid,...record}=verified
  assert.throws(()=>attachSignature(report,reportSigningState(report),record,{id:'admin'}),/issuing officer/)
  const saved=attachSignature(report,reportSigningState(report),record,{id:'director'})
  assert.equal((await verifyStoredSignature(saved)).valid,true)
  assert.throws(()=>attachSignature(saved,reportSigningState(report),record,{id:'director'}),/already signed/)
  assert.throws(()=>attachSignature({...report,version:2},reportSigningState(report),record,{id:'director'}),/changed/)
  await assert.rejects(signingPayload({...report,status:'Draft'}))
  assert.equal(canonical({b:1,a:2}),canonical({a:2,b:1}))
 }finally{rmSync(dir,{recursive:true,force:true})}
})
test('map links preserve coordinates and reject invalid inputs',()=>{
 const urls=evidenceMapUrls({latitude:26.85,longitude:80.95,accuracy:25})
 const map=new URL(urls.embed)
 assert.equal(map.hostname,'www.openstreetmap.org')
 assert.equal(map.searchParams.get('marker'),'26.85,80.95')
 assert.equal(map.searchParams.get('bbox').split(',').length,4)
 assert.equal(evidenceMapUrls({latitude:NaN,longitude:0}),null)
 assert.equal(evidenceMapUrls({latitude:91,longitude:0}),null)
 assert.ok(evidenceMapUrls({latitude:0,longitude:0}))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {buildAllSeedData} from '../src/lib/seed.js'
import {STORES} from '../src/lib/db.js'
import {buildWorkspaceBackup,parseWorkspaceBackup} from '../src/lib/backup.js'
import {isLegacySeedWorkspace,planWorkspaceSeedUpgrade,SEED_UPGRADE_STORES} from '../src/lib/workspaceSeedUpgrade.js'
import {DEMO_SCENARIO_STORES} from '../src/lib/demoScenarios.js'
const now=Date.parse('2026-12-07T10:00:00Z')
test('complete starter seed includes original and researched directory, scenarios, notices and valid backup',async()=>{
 const seed=buildAllSeedData()
 assert.deepEqual(Object.keys(seed).sort(),[...STORES].sort())
 for(const store of STORES){assert.ok(Array.isArray(seed[store]));assert.equal(new Set(seed[store].map(x=>x.id)).size,seed[store].length,store)}
 assert.equal(seed.departments.length,47)
 assert.equal(seed.users.filter(u=>u.id.startsWith('synthetic-v03-')).length,11)
 assert.ok(seed.users.some(u=>u.id==='u_admin'))
 assert.ok(seed.audits.some(a=>!a.demo))
 assert.ok(seed.findings.some(f=>f.issuedAt&&f.demo))
 assert.equal(seed.notices.length,3)
 assert.ok(seed.notifications.some(n=>n.id.startsWith('seed-notice-')))
 assert.equal(seed.departments.find(d=>d.id==='d_demo_treasury').units.length,75)
 assert.ok(seed.users.filter(u=>u.demo).every(u=>!/(demo|synthetic)/i.test(u.name+' '+u.designation)))
 const backup=await buildWorkspaceBackup(seed,'Audit Management System')
 const result=parseWorkspaceBackup(backup,STORES)
 assert.equal(result.rows.users.length,seed.users.length)
 assert.equal(result.rows.files.length,seed.files.length)
})
test('recognized starter upgrade is additive and keeps edits, permissions, and evidence',()=>{
 const seed=buildAllSeedData()
 const old=Object.fromEntries(SEED_UPGRADE_STORES.map(s=>[s,seed[s].filter(r=>!r.id.startsWith('synthetic-v03-')&&!r.id.startsWith('d_up_')&&!r.id.startsWith('seed-notice-')&&!(s==='users'&&r.departmentId?.startsWith('d_up_')))]))
 old.files=old.files.map(f=>f.id)
 old.departments=old.departments.map(d=>d.id==='d_demo_iaad'?{...d,name:'Directorate of Internal Accounts and Audit'}:d)
 const edited=old.users.find(u=>u.id.startsWith('u_up_demo_'))
 edited.name='Locally edited officer';edited.password='keep-this-password'
 old.audits.push({id:'local-audit',title:'Do not overwrite'})
 old.files.push('local-file')
 assert.equal(isLegacySeedWorkspace(old),true)
 assert.equal(isLegacySeedWorkspace({...old,users:[]}),false)
 const patch=planWorkspaceSeedUpgrade(old,'demo123',now)
 assert.ok(patch.departments.some(d=>d.id==='d_demo_iaad'&&d.name==='Directorate of Internal Accounts and Audit, Uttar Pradesh'))
 assert.ok(patch.departments.some(d=>d.id==='d_up_women'))
 assert.ok(patch.users.some(u=>u.id==='synthetic-v03-lead'))
 assert.ok(!patch.users.some(u=>u.id===edited.id))
 assert.ok(!patch.audits.some(a=>a.id==='local-audit'))
 assert.ok(!patch.files.some(f=>f.id==='local-file'))
 assert.equal(patch.rolePermissions,undefined)
 assert.equal(patch.notices.length,3)
 assert.ok(patch.notifications.length>0)
 const merged={...old}
 for(const [store,records] of Object.entries(patch)){
  const map=new Map(old[store].map(x=>[typeof x==='string'?x:x.id,x]))
  for(const r of records)map.set(r.id,store==='files'?r.id:r)
  merged[store]=[...map.values()]
 }
 assert.equal(merged.users.find(u=>u.id===edited.id).password,'keep-this-password')
 assert.deepEqual(merged.rolePermissions,old.rolePermissions)
 assert.ok(merged.audits.some(a=>a.id==='local-audit'))
 assert.ok(Object.values(planWorkspaceSeedUpgrade(merged,'demo123',now)).every(v=>v.length===0))
})

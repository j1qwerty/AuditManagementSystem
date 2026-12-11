import test from 'node:test'
import assert from 'node:assert/strict'
import {parseWorkspaceBackup,buildWorkspaceBackup,WORKSPACE_SCHEMA_REVISION,LEGACY_OPTIONAL_STORES} from '../src/lib/backup.js'
import {retentionCommand} from '../src/lib/retentionRegistry.js'
import {referencesToUser} from '../src/lib/accounts.js'
import {fileReferenced} from '../src/lib/documentRules.js'
const actor={id:'admin',name:'Admin',email:'admin@example.test',role:'admin',status:'Active'},report={id:'r',title:'Frozen report',status:'Final',snapshot:{version:1,inputs:{signed:'preserve'}}}
const rows={users:[actor],reports:[report],files:[],rolePermissions:[],retentionRecords:[]}
test('F07 migration defaults only known missing legacy stores, current missing collections fail',async()=>{
 const names=['users','reports','files','retentionRecords']
 const backup=await buildWorkspaceBackup(rows,'Test')
 assert.equal(backup.schemaRevision,WORKSPACE_SCHEMA_REVISION)
 assert.deepEqual(parseWorkspaceBackup(backup,names).rows.reports[0],report)
 const legacy={...backup,schemaRevision:undefined,stores:{...backup.stores}};delete legacy.stores.retentionRecords
 const p=parseWorkspaceBackup(legacy,names);assert.deepEqual(p.defaultedStores,['retentionRecords'])
 assert.throws(()=>parseWorkspaceBackup({...legacy,schemaRevision:WORKSPACE_SCHEMA_REVISION},names),/retentionRecords/)
 assert.throws(()=>parseWorkspaceBackup(legacy,[...names,'unexpectedRequired']),/unexpectedRequired/)
})
test('F07 archive metadata never mutates final report, shortening denied and linked file protected',()=>{
 const cmd={action:'designate',id:'reports:r',store:'reports',recordId:'r',revision:0,reference:'Verified order',reason:'Hold',retainUntil:'2030-01-01'}
 const x=retentionCommand(null,cmd,rows,actor)
 const a=retentionCommand(x,{...cmd,action:'archive',revision:1},rows,actor)
 assert.equal(a.archived,true);assert.deepEqual(report.snapshot,{version:1,inputs:{signed:'preserve'}})
 assert.throws(()=>retentionCommand(a,{...cmd,retainUntil:'2029-01-01',revision:2},rows,actor),/shortened/)
 assert.ok(referencesToUser({returnDirectives:[{id:'d',ownerId:'u'}]},'u').length)
 assert.equal(fileReferenced('a',[],[],{correspondence:[{attachments:[{id:'a'}]}]}),true)
})

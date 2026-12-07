import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'

const baseURL = 'http://127.0.0.1:4175'
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4175', '--strictPort'], { stdio: 'inherit' })
let browser
try {
  for (let i = 0; ; i++) {
    try {
      if ((await fetch(baseURL)).ok) break
    } catch {}
    if (i >= 100) throw new Error('Vite did not start')
    await new Promise(resolve => setTimeout(resolve, 200))
  }

  browser = await chromium.launch({ headless: true })
  const context = await browser.newContext()
  const first = await context.newPage()
  first.on('pageerror', error => console.error('First page error:', error.message))
  const second = await context.newPage()
  const ready = page => page.locator('.role-chip').first().waitFor()
  await Promise.all([first.goto(baseURL), second.goto(baseURL)])
  await Promise.all([ready(first), ready(second)])
  const counts = await first.evaluate(async () => {
    const { idb } = await import('/src/lib/db.js')
    const { buildAllSeedData } = await import('/src/lib/seed.js')
    const seed = buildAllSeedData()
    return Promise.all(['users', 'audits', 'files'].map(async store => [(await idb.getAll(store)).length, seed[store].length]))
  })
  for (const [actual, expected] of counts) {
    assert.ok(expected > 0)
    assert.equal(actual, expected)
  }
  await first.evaluate(async () => {
    const { idb } = await import('/src/lib/db.js')
    const original = (await idb.getAll('audits'))[0]
    await idb.put('audits', { ...original, id: 'd01-custom-audit', code: 'D01-FIXTURE', title: 'Preserved audit', evidence: [{ ...(original.evidence?.[0] || {}), id: 'd01-evidence', fileId: 'd01-custom-file', name: 'evidence.txt' }] })
    await idb.put('files', { id: 'd01-custom-file', name: 'evidence.txt', blob: new Blob(['original evidence bytes']) })
    localStorage.removeItem('ams_seeded_version')
    localStorage.removeItem('ams_seed_integrity')
  })
  const verifyEvidence = async page => {
    const actual = await page.evaluate(async () => {
      const { idb } = await import('/src/lib/db.js')
      const audit = await idb.get('audits', 'd01-custom-audit')
      const file = await idb.get('files', 'd01-custom-file')
      return [audit?.title, await file?.blob?.text()]
    })
    assert.deepEqual(actual, ['Preserved audit', 'original evidence bytes'])
  }
  // Simulate a previously initialized starter workspace, before scenario
  // initialization became automatic. Keep custom evidence and user changes.
  await first.evaluate(async()=>{
    const {idb,WORKSPACE_META}=await import('/src/lib/db.js')
    const {DEMO_SCENARIO_STORES}=await import('/src/lib/demoScenarios.js')
    const {default:config}=await import('/src/lib/config.js')
    for(const store of DEMO_SCENARIO_STORES)for(const row of await idb.getAll(store))if(row.id.startsWith('synthetic-v03-'))await idb.delete(store,row.id)
    for(const row of await idb.getAll('notices'))if(row.id.startsWith('seed-notice-'))await idb.delete('notices',row.id)
    const edited=(await idb.getAll('users')).find(u=>u.id.startsWith('u_up_demo_'))
    await idb.put('users',{...edited,name:'Local edited account',password:'local-edited-password'})
    await new Promise((resolve,reject)=>{
      const request=indexedDB.open(config.dbName)
      request.onsuccess=()=>{const db=request.result,t=db.transaction(WORKSPACE_META,'readwrite');t.objectStore(WORKSPACE_META).put({id:'state',status:'initialized',seedRevision:'8'});t.oncomplete=()=>{db.close();resolve()};t.onabort=()=>{db.close();reject(t.error)}}
      request.onerror=()=>reject(request.error)
    })
  })
  await Promise.all([first.reload(),second.reload()])
  await Promise.all([ready(first),ready(second)])
  await verifyEvidence(first)
  const upgraded=await first.evaluate(async()=>{
    const {idb}=await import('/src/lib/db.js')
    const users=await idb.getAll('users')
    return {scenarioCount:users.filter(u=>u.id.startsWith('synthetic-v03-')).length,notices:(await idb.getAll('notices')).length,editedPassword:users.find(u=>u.name==='Local edited account')?.password}
  })
  assert.deepEqual(upgraded,{scenarioCount:11,notices:3,editedPassword:'local-edited-password'})
  await second.reload()
  await ready(second)
  await verifyEvidence(second)

  const fault = await context.newPage()
  await fault.addInitScript(() => {
    const count = IDBObjectStore.prototype.count
    IDBObjectStore.prototype.count = function () {
      if (this.name === 'users') throw new Error('D01 simulated read failure')
      return count.call(this)
    }
  })
  await fault.goto(baseURL)
  await fault.getByText('Could not load the local workspace.', { exact: false }).waitFor()
  await fault.close()
  await verifyEvidence(first)

  // A fresh origin/profile also must not retain a partial seed if a write fails.
  const fresh = await browser.newContext()
  const page = await fresh.newPage()
  await page.route('**/d01-isolated', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Storage fixture</title>' }))
  await page.goto(baseURL + '/d01-isolated')
  const atomic = await page.evaluate(async () => {
    const { idb } = await import('/src/lib/db.js')
    let rejected = false
    try {
      await idb.seedIfEmpty(() => ({ users: [{ id: 'u' }], files: [{ id: 'duplicate' }, { id: 'duplicate' }] }))
    } catch { rejected = true }
    const usersAfterFailure = (await idb.getAll('users')).length
    const seed = () => ({ users: [{ id: 'u' }], files: [{ id: 'f', blob: new Blob(['test']) }] })
    const results = await Promise.all([idb.seedIfEmpty(seed), idb.seedIfEmpty(seed)])
    return { rejected, usersAfterFailure, results: results.sort(), usersAfterSuccess: (await idb.getAll('users')).length }
  })
  assert.deepEqual(atomic, { rejected: true, usersAfterFailure: 0, results: [false, true], usersAfterSuccess: 1 })
  console.log('D01 passed: actual app initialization, two tabs, seed-marker loss, reload, read failure and atomic seed rollback.')

  // D04: missing records, transaction aborts, failed clears and reconnects.
  const storage = await page.evaluate(async () => {
    const { idb } = await import('/src/lib/db.js')
    const { default: config } = await import('/src/lib/config.js')
    const absent = await idb.get('users', 'missing')
    const put = IDBObjectStore.prototype.put
    let aborted = false
    IDBObjectStore.prototype.put = function (row) {
      const request = put.call(this, row)
      this.transaction.abort()
      return request
    }
    try { await idb.put('users', { id: 'aborted' }) } catch { aborted = true }
    finally { IDBObjectStore.prototype.put = put }
    const abortedRecord = await idb.get('users', 'aborted')
    let bulkRejected = false
    try { await idb.bulkPut('users', [{ id: 'partial' }, {}]) } catch { bulkRejected = true }
    const partialRecord = await idb.get('users', 'partial')
    const clear = IDBObjectStore.prototype.clear
    let clearRejected = false
    IDBObjectStore.prototype.clear = function () {
      const request = clear.call(this)
      if (this.name === 'files') this.transaction.abort()
      return request
    }
    try { await idb.clearAll() } catch { clearRejected = true }
    finally { IDBObjectStore.prototype.clear = clear }
    const preserved = [(await idb.get('users', 'u'))?.id, await (await idb.get('files', 'f'))?.blob?.text()]
    // This upgrade forces the cached connection to close. The next read
    // must reopen the newer database, not use the closed handle.
    await new Promise((resolve, reject) => {
      const req = indexedDB.open(config.dbName, config.dbVersion + 1)
      req.onsuccess = () => { req.result.close(); resolve() }
      req.onerror = () => reject(req.error)
      req.onblocked = () => reject(new Error('Old connection did not close'))
    })
    const reconnected = (await idb.get('users', 'u'))?.id
    return { absent, aborted, abortedRecord, bulkRejected, partialRecord, clearRejected, preserved, reconnected }
  })
  assert.deepEqual(storage, { absent: null, aborted: true, abortedRecord: null, bulkRejected: true, partialRecord: null, clearRejected: true, preserved: ['u', 'test'], reconnected: 'u' })

  // Upgrade the same workspace again from another tab.
  const other = await fresh.newPage()
  await other.route('**/d04-isolated', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Upgrade fixture</title>' }))
  await other.goto(baseURL + '/d04-isolated')
  await other.evaluate(async () => {
    const { default: config } = await import('/src/lib/config.js')
    await new Promise((resolve, reject) => {
      const req = indexedDB.open(config.dbName, config.dbVersion + 2)
      req.onsuccess = () => { req.result.close(); resolve() }
      req.onerror = () => reject(req.error)
      req.onblocked = () => reject(new Error('Other tab could not upgrade'))
    })
  })
  assert.equal(await page.evaluate(async () => (await (await import('/src/lib/db.js')).idb.get('users', 'u')).id), 'u')

  // Exercise the real Settings action in the disposable seeded profile.
  await first.locator('.role-chip').filter({ hasText: 'System Administrator' }).click()
  await first.waitForURL('**/#/dashboard')
  await first.locator('a[href="#/settings"]').click()
  await first.waitForURL('**/#/settings')
  await first.getByRole('button', { name: 'Data', exact: true }).click()
  await first.evaluate(() => {
    const clear = IDBObjectStore.prototype.clear
    IDBObjectStore.prototype.clear = function () {
      const request = clear.call(this)
      if (this.name === 'files') this.transaction.abort()
      return request
    }
  })
  await first.getByRole('button', { name: /Clear All Data/ }).click()
  await first.getByRole('button', { name: 'Clear Everything' }).click()
  await first.getByText('Could not complete the storage operation. Please retry.').waitFor()
  assert.equal(await first.getByText('All data cleared', { exact: true }).count(), 0)
  await verifyEvidence(first)
  console.log('D04 passed: missing keys, aborts, atomic failed clear, cross-tab upgrade, reconnection, and real Settings error feedback.')

  // I01/F06: exercise the actual preview component with disposable file blobs.
  const previewPage = await fresh.newPage()
  const external = []
  await previewPage.route('https://preview.invalid/**', route => { external.push(route.request().url()); return route.abort() })
  await previewPage.goto(baseURL + '/browser-tests/preview-fixture.html')
  await previewPage.waitForFunction(() => typeof window.showPreview === 'function')
  await previewPage.evaluate(() => window.showPreview('word'))
  const frame = previewPage.frameLocator('iframe')
  await frame.getByText('Readable legacy report').waitFor()
  await frame.getByText('Bold text').waitFor()
  assert.equal(await previewPage.locator('iframe').getAttribute('sandbox'), '')
  assert.equal(await frame.locator('script,img,iframe,a[href]').count(), 0)
  assert.equal(await previewPage.evaluate(() => window.previewRan), undefined)
  assert.equal(external.length, 0)
  await previewPage.evaluate(() => window.showPreview('html'))
  await previewPage.getByText('HTML as text', {exact:false}).waitFor()
  assert.equal(await previewPage.locator('iframe').count(),0)
  for (const id of ['docx','xlsx']) {
    await previewPage.evaluate(id => window.showPreview(id),id)
    await previewPage.getByText('Preview not available for this format').waitFor()
    assert.equal(await previewPage.locator('table').count(),0)
  }
  await previewPage.evaluate(() => window.showPreview('csv'))
  await previewPage.getByRole('cell',{name:'Quoted, value'}).waitFor()
  await previewPage.evaluate(() => window.showPreview('text'))
  await previewPage.getByText('New selected content').waitFor()
  assert.equal(await previewPage.getByRole('cell',{name:'Quoted, value'}).count(),0)
  assert.equal(external.length,0)
  console.log('I01/F06 passed: inert Word formatting, no external requests, plain HTML, binary fallback, CSV and selection isolation.')

  // I02/D02/D03: real Settings download, preview and atomic restore.
  const backupContext = await browser.newContext({acceptDownloads:true})
  const backupPage = await backupContext.newPage()
  await backupPage.goto(baseURL)
  await ready(backupPage)
  await backupPage.locator('.role-chip').filter({hasText:'System Administrator'}).click()
  await backupPage.locator('a[href="#/settings"]').click()
  await backupPage.getByRole('button',{name:'Data',exact:true}).click()
  const fixture = await backupPage.evaluate(async()=>{
    const {idb}=await import('/src/lib/db.js')
    const admin=(await idb.getAll('users')).find(user=>user.role==='admin')
    await idb.put('users',{...admin,password:'unique-backup-test-password'})
    const document=(await idb.getAll('documents')).find(doc=>doc.versions.length>=2)
    const audit=(await idb.getAll('audits')).find(a=>a.evidence?.some(e=>e.fileId))
    const ids=[...document.versions.slice(0,2).map(v=>v.fileId),audit.evidence.find(e=>e.fileId).fileId]
    const expected=[]
    for(const id of ids){
      const file=await idb.get('files',id)
      expected.push({id,name:file.name,type:file.blob.type,bytes:Array.from(new Uint8Array(await file.blob.arrayBuffer()))})
    }
    return {adminId:admin.id,expected}
  })
  await backupPage.getByRole('button',{name:'Developer',exact:true}).click()
  const diagnostic=backupPage.waitForEvent('console',message=>message.text().includes('[AMS] workspace counts'))
  await backupPage.getByRole('button',{name:/Log Store Counts to Console/}).click()
  const diagnosticMessage=await diagnostic
  const args=await Promise.all(diagnosticMessage.args().map(arg=>arg.jsonValue()))
  assert.ok(!JSON.stringify(args).includes('unique-backup-test-password'))
  assert.ok(args[1].stores.users>0)
  await backupPage.getByRole('button',{name:'Data',exact:true}).click()
  const downloaded=backupPage.waitForEvent('download')
  await backupPage.getByRole('button',{name:/Download Backup/}).click()
  const file=await downloaded
  const rawBackup=await readFile(await file.path(),'utf8')
  const envelope=JSON.parse(rawBackup)
  assert.ok(!rawBackup.includes('unique-backup-test-password'))
  assert.equal(envelope.format,'ams-workspace')
  for(const expected of fixture.expected){
    const saved=envelope.stores.files.find(row=>row.id===expected.id)
    assert.equal(saved.name,expected.name);assert.equal(saved.type,expected.type)
    assert.deepEqual(Array.from(Buffer.from(saved.bytes,'base64')),expected.bytes)
  }
  // Read failure must not trigger a download.
  await backupPage.evaluate(()=>{
    const original=IDBObjectStore.prototype.getAll
    window.restoreGetAll=()=>{IDBObjectStore.prototype.getAll=original}
    IDBObjectStore.prototype.getAll=function(...args){if(this.name==='files')throw new Error('D02 injected read failure');return original.apply(this,args)}
  })
  let failedDownloads=0
  const onDownload=()=>failedDownloads++
  backupPage.on('download',onDownload)
  await backupPage.getByRole('button',{name:/Download Backup/}).click()
  await backupPage.getByText('Could not create a complete backup. No file was downloaded.').waitFor()
  assert.equal(failedDownloads,0)
  backupPage.off('download',onDownload)
  await backupPage.evaluate(()=>window.restoreGetAll())

  const destination=await browser.newContext()
  const target=await destination.newPage()
  await target.goto(baseURL);await ready(target)
  await target.locator('.role-chip').filter({hasText:'System Administrator'}).click()
  await target.locator('a[href="#/settings"]').click()
  await target.getByRole('button',{name:'Data',exact:true}).click()
  await target.evaluate(async(adminId)=>{
    const {idb}=await import('/src/lib/db.js')
    const admin=await idb.get('users',adminId)
    await idb.put('users',{...admin,password:'destination-kept-password'})
    await idb.put('files',{id:'destination-only',name:'extra.txt',blob:new Blob(['destination-only bytes'])})
  },fixture.adminId)
  // Legacy metadata merge is explicitly labeled, and cannot overwrite a password.
  const legacyUser={...envelope.stores.users.find(user=>user.id===fixture.adminId),password:'legacy-untrusted-password'}
  await target.getByRole('button',{name:/Restore from Backup/}).click()
  await target.locator('input[type=file]').setInputFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({users:[legacyUser]}))})
  await target.getByText('Legacy metadata-only backup').waitFor()
  await target.getByRole('checkbox',{name:/I understand/}).check()
  await target.getByRole('button',{name:'Import Metadata'}).click()
  await target.getByText('Legacy metadata imported; local files retained.').waitFor()
  assert.equal(await target.evaluate(async id=>(await (await import('/src/lib/db.js')).idb.get('users',id)).password,fixture.adminId),'destination-kept-password')

  // Unsupported versions fail before any writes.
  await target.getByRole('button',{name:/Restore from Backup/}).click()
  await target.locator('input[type=file]').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...envelope,version:999}))})
  await target.getByText('Unsupported backup format or version.').waitFor()
  await target.getByRole('button',{name:'Cancel',exact:true}).click()
  const aborted=await target.evaluate(async({raw,adminId})=>{
    const {idb,STORES}=await import('/src/lib/db.js')
    const {parseWorkspaceBackup}=await import('/src/lib/backup.js')
    const {default:config}=await import('/src/lib/config.js')
    const original=IDBObjectStore.prototype.put
    let rejected=false
    IDBObjectStore.prototype.put=function(row){if(this.name==='files')throw new Error('D03 injected late write failure');return original.call(this,row)}
    try{await idb.applyBackup(parseWorkspaceBackup(raw,STORES),adminId,config.defaultPassword)}catch{rejected=true}
    finally{IDBObjectStore.prototype.put=original}
    return {rejected,preserved:await (await idb.get('files','destination-only'))?.blob?.text(),password:(await idb.get('users',adminId))?.password}
  },{raw:rawBackup,adminId:fixture.adminId})
  assert.deepEqual(aborted,{rejected:true,preserved:'destination-only bytes',password:'destination-kept-password'})

  await target.getByRole('button',{name:/Restore from Backup/}).click()
  await target.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(rawBackup)})
  await target.getByText('Complete backup',{exact:true}).waitFor()
  assert.equal(await target.getByRole('button',{name:'Replace Workspace'}).isDisabled(),true)
  await target.getByRole('checkbox',{name:/I understand/}).check()
  await target.getByRole('button',{name:'Replace Workspace'}).click()
  await target.getByRole('heading',{name:'Sign in',exact:true}).waitFor()
  const restored=await target.evaluate(async({ids,adminId})=>{
    const {idb}=await import('/src/lib/db.js')
    const {default:config}=await import('/src/lib/config.js')
    const files=[]
    for(const id of ids){const file=await idb.get('files',id);files.push({id,name:file.name,type:file.blob.type,bytes:Array.from(new Uint8Array(await file.blob.arrayBuffer()))})}
    return {files,extra:await idb.get('files','destination-only'),passwordReset:(await idb.get('users',adminId)).password===config.defaultPassword}
  },{ids:fixture.expected.map(row=>row.id),adminId:fixture.adminId})
  assert.deepEqual(restored,{files:fixture.expected,extra:null,passwordReset:true})
  await target.locator('.role-chip').filter({hasText:'System Administrator'}).click()
  await target.waitForURL('**/#/dashboard')
  console.log('I02/D02/D03 passed: actual backup download, bytes, count-only diagnostics, failed export, legacy credentials, invalid/aborted restore, replacement and sign-in.')

  // D08/D05: reset rollback, cross-tab reset, confirmed clear, reload, and
  // both recovery options on the empty-workspace sign-in page.
  await target.locator('a[href="#/settings"]').click()
  await target.getByRole('button',{name:'Data',exact:true}).click()
  const resetFixture=await target.evaluate(async()=>{
    const {idb}=await import('/src/lib/db.js')
    const original=(await idb.getAll('audits'))[0]
    await idb.put('audits',{...original,id:'reset-fixture-audit',code:'RESET-FIXTURE',title:'Reset fixture',evidence:[{...(original.evidence?.[0]||{}),id:'reset-ev',fileId:'reset-fixture-file',name:'reset.txt'}]})
    await idb.put('files',{id:'reset-fixture-file',name:'reset.txt',blob:new Blob(['preserve me'])})
    const put=IDBObjectStore.prototype.put
    window.restorePut=()=>{IDBObjectStore.prototype.put=put}
    IDBObjectStore.prototype.put=function(row){if(this.name==='departments')throw new Error('Injected reset failure');return put.call(this,row)}
    return original.id
  })
  await target.getByRole('button',{name:/Restore Original Content/}).click()
  await target.getByRole('button',{name:'Restore',exact:true}).click()
  await target.getByText('Could not complete the storage operation. Please retry.').waitFor()
  assert.deepEqual(await target.evaluate(async()=>{
    const {idb}=await import('/src/lib/db.js')
    return [(await idb.get('audits','reset-fixture-audit'))?.title,await (await idb.get('files','reset-fixture-file'))?.blob?.text()]
  }),['Reset fixture','preserve me'])
  await target.evaluate(()=>window.restorePut())
  await target.getByRole('button',{name:'Cancel',exact:true}).click()

  const peer=await destination.newPage()
  await peer.goto(baseURL+'/#/dashboard')
  await ready(peer)
  await peer.locator('.role-chip').filter({hasText:'System Administrator'}).click()
  await peer.locator('a[href="#/settings"]').waitFor()
  await target.getByRole('button',{name:'Developer',exact:true}).click()
  await target.getByRole('button',{name:'Reseed data',exact:true}).click()
  await target.getByRole('button',{name:'Reseed complete data',exact:true}).click()
  await Promise.all([target.getByRole('heading',{name:'Sign in',exact:true}).waitFor(),peer.getByRole('heading',{name:'Sign in',exact:true}).waitFor()])
  const afterReset=await peer.evaluate(async originalId=>{
    const {idb}=await import('/src/lib/db.js')
    return {custom:await idb.get('audits','reset-fixture-audit'),file:await idb.get('files','reset-fixture-file'),original:!!await idb.get('audits',originalId)}
  },resetFixture)
  assert.deepEqual(afterReset,{custom:null,file:null,original:true})
  assert.deepEqual(await peer.evaluate(async()=>{const {idb}=await import('/src/lib/db.js');return [(await idb.getAll('users')).filter(u=>u.id.startsWith('synthetic-v03-')).length,(await idb.getAll('notices')).length,(await idb.get('departments','d_demo_treasury')).units.length]}),[11,3,75])
  await target.locator('.role-chip').filter({hasText:'System Administrator'}).click()
  await target.locator('a[href="#/settings"]').click()
  await target.getByRole('button',{name:'Data',exact:true}).click()
  const countsBefore=await target.evaluate(async()=>{const {idb}=await import('/src/lib/db.js');return [(await idb.getAll('users')).length,(await idb.getAll('audits')).length]})
  await target.getByRole('button',{name:/Clear All Data/}).click()
  await target.getByRole('button',{name:'Cancel',exact:true}).click()
  assert.deepEqual(await target.evaluate(async()=>{const {idb}=await import('/src/lib/db.js');return [(await idb.getAll('users')).length,(await idb.getAll('audits')).length]}),countsBefore)
  await target.getByRole('button',{name:/Clear All Data/}).click()
  await target.getByRole('button',{name:'Clear Everything'}).click()
  await Promise.all([target.getByRole('button',{name:'Initialize demo workspace'}).waitFor(),peer.getByRole('button',{name:'Initialize demo workspace'}).waitFor()])
  await target.reload()
  await target.getByRole('button',{name:'Restore complete backup'}).waitFor()
  assert.deepEqual(await target.evaluate(async()=>{const {idb,STORES}=await import('/src/lib/db.js');const snapshot=await idb.snapshot();return STORES.filter(name=>snapshot[name].length>0)}),[])
  await target.getByRole('button',{name:'Restore complete backup'}).click()
  await target.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(rawBackup)})
  await target.getByText('Complete backup',{exact:true}).waitFor()
  await target.getByRole('checkbox',{name:/I understand/}).check()
  await target.getByRole('button',{name:'Replace Workspace'}).click()
  await ready(target)
  assert.equal(await target.evaluate(async id=>!!await (await import('/src/lib/db.js')).idb.get('files',id),fixture.expected[0].id),true)
  await target.locator('.role-chip').filter({hasText:'System Administrator'}).click()
  await target.locator('a[href="#/settings"]').click()
  await target.getByRole('button',{name:'Data',exact:true}).click()
  await target.getByRole('button',{name:/Clear All Data/}).click()
  await target.getByRole('button',{name:'Clear Everything'}).click()
  await target.getByRole('button',{name:'Initialize demo workspace'}).click()
  await target.getByRole('button',{name:'Initialize',exact:true}).click()
  await ready(target)
  assert.deepEqual(await target.evaluate(async()=>{const {idb}=await import('/src/lib/db.js');return [(await idb.getAll('users')).length,(await idb.getAll('audits')).length]}),countsBefore)
  console.log('D05/D08 passed: reset failure rollback, cross-tab reset, cancelled clear, persistent empty state and both recovery options.')

  // A03/A04: actual filtered Departments CSV/XLSX and object-row export.
  await target.evaluate(async()=>{
    const {idb}=await import('/src/lib/db.js')
    const dept=(await idb.getAll('departments'))[0]
    const audit=(await idb.getAll('audits'))[0]
    const finding=(await idb.getAll('findings'))[0]
    await idb.put('departments',{...dept,id:'export-fixture-dept',code:'EXP-FIXTURE',name:'Export Fixture Department',employeeCount:42,units:[],status:'Active'})
    await idb.put('departments',{...dept,id:'export-zero-dept',code:'EXP-ZERO',name:'Export Fixture Zero',employeeCount:0,units:[],status:'Active'})
    for(const i of [1,2])await idb.put('audits',{...audit,id:'export-fixture-audit'+i,code:'EXP-A'+i,departmentId:'export-fixture-dept',departmentName:'Export Fixture Department'})
    await idb.put('findings',{...finding,id:'export-fixture-finding',auditId:'export-fixture-audit1',departmentId:'export-fixture-dept',status:'Open'})
  })
  await target.reload();await ready(target)
  await target.locator('.role-chip').filter({hasText:'System Administrator'}).click()
  await target.locator('a[href="#/departments"]').click()
  await target.getByPlaceholder('Search departments…').fill('Export Fixture')
  await target.getByText('Export Fixture Zero',{exact:true}).waitFor()
  const downloadTable=async name=>{
    const event=target.waitForEvent('download')
    await target.getByRole('button',{name:/^Export/}).click()
    await target.getByRole('menuitem',{name}).click()
    return readFile(await (await event).path())
  }
  const csvText=(await downloadTable('CSV (.csv)')).toString('utf8').replace(/^\ufeff/,'')
  const csvLines=csvText.split('\r\n')
  assert.equal(csvLines.length,3)
  assert.equal(csvLines[0],'Department,Head,Annual Budget,Staff,Units,Audits,Open Findings,Status')
  assert.ok(csvLines.some(line=>line.startsWith('Export Fixture Department,') && line.endsWith(',42,0,2,1,Active')))
  assert.ok(csvLines.some(line=>line.startsWith('Export Fixture Zero,') && line.endsWith(',0,0,0,0,Active')))
  const xlsxText=(await downloadTable('Excel (.xlsx)')).toString('utf8')
  assert.ok(xlsxText.includes('Export Fixture Department'))
  assert.ok(xlsxText.includes('Export Fixture Zero'))
  assert.ok(/<c r="F[23]"><v>2<\/v><\/c>/.test(xlsxText))
  assert.ok(/<c r="G[23]"><v>1<\/v><\/c>/.test(xlsxText))
  assert.ok(/<c r="F[23]"><v>0<\/v><\/c>/.test(xlsxText))
  await target.locator('a[href="#/settings"]').click()
  await target.getByRole('button',{name:'Data',exact:true}).click()
  const activity=target.waitForEvent('download')
  await target.getByRole('button',{name:/Export Activity Log/}).click()
  await target.getByRole('menuitem',{name:'CSV (.csv)'}).click()
  const activityCSV=(await readFile(await (await activity).path(),'utf8')).replace(/^\ufeff/,'')
  assert.ok(activityCSV.startsWith('time,user,action,entity,details,remarks,ip\r\n'))
  assert.ok(activityCSV.split('\r\n').length>1)
  console.log('A03/A04 passed: filtered department CSV and XLSX, numeric counts including zero, and object-row activity CSV.')
} finally {
  await browser?.close()
  server.kill()
}

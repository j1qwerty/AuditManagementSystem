import assert from 'node:assert/strict'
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
  await first.reload()
  await ready(first)
  await verifyEvidence(first)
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
  await previewPage.route('**/preview-fixture', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><div id="root"></div>' }))
  const external = []
  await previewPage.route('https://preview.invalid/**', route => { external.push(route.request().url()); return route.abort() })
  await previewPage.goto(baseURL + '/preview-fixture')
  await previewPage.evaluate(async () => {
    const { idb } = await import('/src/lib/db.js')
    const { default: React } = await import('/node_modules/.vite/deps/react.js')
    const { createRoot } = await import('/node_modules/.vite/deps/react-dom_client.js')
    const { FilePreviewModal } = await import('/src/components/ui.jsx')
    const files = [
      ['word', 'report.doc', '<html><body><h1>Readable legacy report</h1><p><b>Bold text</b></p><script>parent.previewRan=true</script><img src="https://preview.invalid/image"><iframe src="https://preview.invalid/frame"></iframe><a href="https://preview.invalid/link" onclick="parent.previewRan=true">Link text</a></body></html>', 'application/msword'],
      ['html', 'active.html', '<script>parent.previewRan=true</script><p>HTML as text</p>', 'text/html'],
      ['docx', 'report.docx', new Uint8Array([80,75,3,4,0,0]), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
      ['xlsx', 'table.xlsx', new Uint8Array([80,75,3,4,0,0]), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
      ['csv', 'table.csv', 'Name,Amount\r\n"Quoted, value",42', 'text/csv'],
      ['text', 'plain.txt', 'New selected content', 'text/plain']
    ]
    for (const [id,name,content,type] of files) await idb.put('files',{id,name,blob:new Blob([content],{type})})
    const root = createRoot(document.getElementById('root'))
    window.showPreview = id => {
      const [,name] = files.find(f => f[0] === id)
      root.render(React.createElement(FilePreviewModal,{open:true,onClose:()=>{},fileId:id,name}))
    }
    window.showPreview('word')
  })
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
} finally {
  await browser?.close()
  server.kill()
}

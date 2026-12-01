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
    await idb.put('audits', { id: 'd01-custom-audit', title: 'Preserved audit', evidence: [{ fileId: 'd01-custom-file' }] })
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
} finally {
  await browser?.close()
  server.kill()
}

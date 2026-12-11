import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'
import { DEMO_ORDER } from '../../src/lib/demoSteps.js'

const PORT = Number(process.env.E2E_PORT || 4179)
const BASE_URL = `http://127.0.0.1:${PORT}`
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function withAppServer(fn) {
  const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
    cwd: new URL('../..', import.meta.url),
    stdio: 'inherit'
  })
  let browser
  try {
    for (let i = 0; i < 100; i++) {
      try {
        if ((await fetch(BASE_URL)).ok) break
      } catch {}
      if (i === 99) throw new Error('Vite dev server failed to start')
      await sleep(200)
    }
    browser = await chromium.launch({ headless: true })
    await fn(browser)
  } finally {
    await browser?.close()
    vite.kill()
  }
}

describe('AMS End-to-End Browser Verification', () => {
  test('all interactive workflow demos execute cleanly without mutating the primary workspace', { timeout: 600000 }, async () => {
    await withAppServer(async (browser) => {
      const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 1440, height: 1000 } })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))

      await page.goto(`${BASE_URL}/?demoTest=1#/login`)
      await page.locator('.role-chip').filter({ hasText: 'Arjun Verma' }).click({ timeout: 30000 })
      await page.locator('.user-chip').waitFor()
      await page.waitForURL((url) => url.hash === '#/dashboard', { timeout: 30000 })

      await page.goto(`${BASE_URL}/?demoTest=1&guideTest=1#/guide?tab=flows`, { waitUntil: 'networkidle' })
      await page.locator('[data-demo-launch="all"]').waitFor({ timeout: 30000 })
      await page.locator('.flow-card').first().waitFor({ timeout: 15000 })

      for (const id of DEMO_ORDER) {
        await page.locator(`.flow-card[data-workflow-id="${id}"] button[data-demo-workflow="${id}"]`).waitFor({ timeout: 15000 })
      }
      assert.equal(await page.getByRole('button', { name: 'Demo', exact: true }).count(), DEMO_ORDER.length)
      assert.equal(await page.locator('.flow-card').filter({ hasText: 'Sign in and orient' }).locator('[data-demo-launch]').count(), 0)

      const originalRecords = await page.evaluate(async () => {
        const { idb } = await import('/src/lib/db.js')
        return Object.fromEntries(await Promise.all(['audits', 'findings', 'reports', 'documents', 'departments', 'users', 'transactions', 'teams', 'messages'].map(async (s) => [s, await idb.getAll(s)])))
      })
      const session = await page.evaluate(() => Object.entries(localStorage).filter(([k]) => k.endsWith('_session')))

      await page.locator('[data-demo-launch="all"]').click()
      const dialog = page.locator('[data-demo-status]')
      const frame = await (await page.locator('iframe[title="Isolated workflow demo workspace"]').elementHandle()).contentFrame()

      for (let i = 0; i < 570; i++) {
        const status = await dialog.getAttribute('data-demo-status')
        const message = await page.locator('[data-demo-message]').innerText()
        if (status === 'error') throw new Error(message)
        if (status === 'complete') break
        if (i === 569) throw new Error('Demo sequence timed out: ' + message)
        await sleep(1000)
      }

      assert.equal(await dialog.getAttribute('data-demo-status'), 'complete')
      assert.equal(await page.locator('[data-demo-completed]').getAttribute('data-demo-completed'), DEMO_ORDER.join(','))

      const sample = await frame.evaluate(async () => {
        const key = new URL(location.href).searchParams.get('workflowDemo')
        const dbs = await indexedDB.databases()
        const name = dbs.find((d) => d.name.endsWith('_' + key)).name
        const db = await new Promise((resolve, reject) => {
          const req = indexedDB.open(name)
          req.onsuccess = () => resolve(req.result)
          req.onerror = () => reject(req.error)
        })
        const read = (store) => new Promise((resolve, reject) => {
          const req = db.transaction(store).objectStore(store).getAll()
          req.onsuccess = () => resolve(req.result)
          req.onerror = () => reject(req.error)
        })
        const stores = ['audits', 'auditees', 'auditTemplates', 'committees', 'departmentReturns', 'returnPeriods', 'findings', 'observations', 'commsLogs', 'reports', 'transactions', 'teams', 'departments', 'users', 'documents', 'messages']
        const data = Object.fromEntries(await Promise.all(stores.map(async (s) => [s, await read(s)])))
        db.close()
        return data
      })

      assert(sample.auditees.some((a) => a.name === 'Demo District Hospital'))
      assert(sample.auditTemplates.some((t) => t.name === 'Demo Bi-Annual Hospital Template' && t.frequency === 'Custom'))
      assert(sample.audits.some((a) => a.title === 'Demo financial audit' && a.auditMode === 'Post-audit' && a.frequency === 'Custom' && a.intimationNotice))
      assert(sample.departmentReturns.some((r) => r.title === 'Demo Planned Audit Return'))
      const ehospitalAudit = sample.audits.find((a) => a.id === 'a14')
      assert(ehospitalAudit?.intimationNotice?.history?.length >= 3)
      assert(ehospitalAudit?.intimationNotice?.readReceipts?.some((r) => r.userName === 'Sunita Devi'))
      assert(sample.committees.some((c) => c.orderRef === 'DEMO-COMM-2026'))
      assert(sample.departmentReturns.some((r) => r.title === 'Demo Quarterly Compliance Return' && r.status === 'Accepted'))
      const linked = sample.audits.find((a) => a.title === 'Demo linked pre-audit')
      assert(linked?.unitId && linked.auditMode === 'Pre-audit')
      assert(sample.findings.some((f) => f.recoveries?.some((r) => r.reference === 'DEMO-REC-01' && r.amount === 25000)))
      assert(sample.observations.some((o) => o.complianceStatus === 'Partially Compliant' && o.decisionReference === 'DEMO-DEC-01'))
      assert.equal(sample.audits.find((a) => a.id === 'a12').status, 'Closed')
      assert(sample.reports.some((r) => r.title === 'Demo detailed audit report' && r.status === 'Final' && r.version === 2))

      await page.getByRole('button', { name: 'Close demo' }).click()
      await dialog.waitFor({ state: 'detached' })
      await page.waitForFunction(async () => !(await indexedDB.databases()).some((d) => d.name.includes('_demo-')), {}, { timeout: 10000 })

      const restoredRecords = await page.evaluate(async () => {
        const { idb } = await import('/src/lib/db.js')
        return Object.fromEntries(await Promise.all(['audits', 'findings', 'reports', 'documents', 'departments', 'users', 'transactions', 'teams', 'messages'].map(async (s) => [s, await idb.getAll(s)])))
      })
      assert.deepEqual(restoredRecords, originalRecords)
      assert.deepEqual(await page.evaluate(() => Object.entries(localStorage).filter(([k]) => k.endsWith('_session') && !k.includes('_demo-'))), session)

      // Verify pause, resume, and stop controls on an individual demo
      await page.locator('[data-demo-launch="single"]').first().click()
      await page.getByRole('button', { name: 'Pause', exact: true }).click()
      assert.equal(await dialog.getAttribute('data-demo-status'), 'paused')
      await page.getByRole('button', { name: 'Resume', exact: true }).click()
      await page.getByRole('button', { name: 'Stop demo', exact: true }).click()
      await dialog.waitFor({ state: 'detached' })
      assert.deepEqual(errors, [])
    })
  })
})

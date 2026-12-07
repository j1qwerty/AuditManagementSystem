import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'
import { DEMO_ORDER } from '../src/lib/demoSteps.js'
const base='http://127.0.0.1:4179'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
test('all workflow demos execute in order and do not modify the original workspace', {timeout:600000}, async()=>{
  const vite=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4179','--strictPort'],{cwd:new URL('..',import.meta.url),stdio:'inherit'})
  let browser
  try {
    for(let i=0;i<100;i++) {
      try { if((await fetch(base)).ok) break } catch {}
      if(i===99) throw Error('Vite failed to start')
      await sleep(200)
    }
    browser=await chromium.launch({headless:true})
    const page=await browser.newPage({acceptDownloads:true,viewport:{width:1440,height:1000}})
    page.on('pageerror',e=>console.error('Browser error:',e.message))
    await page.goto(base+'/?demoTest=1#/login')
    await page.locator('.role-chip').filter({hasText:'Arjun Verma'}).click({timeout:30000})
    await page.locator('.user-chip').waitFor()
    // Authentication sets the session before its asynchronous login-event write
    // finishes; wait for the sign-in page's final dashboard navigation first.
    await page.waitForURL(url=>url.hash==='#/dashboard',{timeout:30000})
    // Use a full document navigation, not a same-document hash transition,
    // so any outstanding login callback cannot redirect the guide afterward.
    await page.goto(base+'/?demoTest=1&guideTest=1#/guide?tab=flows',{waitUntil:'networkidle'})
    await page.locator('[data-demo-launch="all"]').waitFor({timeout:30000})
    await page.locator('.flow-card').first().waitFor({timeout:15000})
    console.log('Workflow cards:',await page.locator('.flow-card').count(), 'Demo controls:', await page.locator('[data-demo-launch]').evaluateAll(els=>els.map(el=>[el.textContent,el.getAttribute('data-demo-launch'),el.getAttribute('data-demo-workflow')])))
    for(const id of DEMO_ORDER) await page.locator('.flow-card[data-workflow-id="'+id+'"] button[data-demo-workflow="'+id+'"]').waitFor({timeout:15000})
    assert.equal(await page.getByRole('button',{name:'Demo',exact:true}).count(),DEMO_ORDER.length)
    assert.equal(await page.locator('.flow-card').filter({hasText:'Sign in and orient'}).locator('[data-demo-launch]').count(),0)
    const originalRecords=await page.evaluate(async()=>{const {idb}=await import('/src/lib/db.js');return Object.fromEntries(await Promise.all(['audits','findings','reports','documents','departments','users','transactions','teams','messages'].map(async s=>[s,await idb.getAll(s)])))})
    const session=await page.evaluate(()=>Object.entries(localStorage).filter(([k])=>k.endsWith('_session')))
    await page.locator('[data-demo-launch="all"]').click()
    const dialog=page.locator('[data-demo-status]')
    const frameEl=page.locator('iframe[title="Isolated workflow demo workspace"]')
    const frame=await frameEl.elementHandle().then(h=>h.contentFrame())
    let last=''
    for(let i=0;i<570;i++) {
      const status=await dialog.getAttribute('data-demo-status')
      const message=await page.locator('[data-demo-message]').innerText()
      if(message!==last) { console.log(message); last=message }
      if(status==='error') throw Error(message)
      if(status==='complete') break
      if(i===569) throw Error('Demo sequence did not finish: '+message)
      await sleep(1000)
    }
    assert.equal(await dialog.getAttribute('data-demo-status'),'complete')
    assert.equal(await page.locator('[data-demo-completed]').getAttribute('data-demo-completed'),DEMO_ORDER.join(','))
    const sample=await frame.evaluate(async()=>{
      const key=new URL(location.href).searchParams.get('workflowDemo')
      const dbs=await indexedDB.databases()
      const name=dbs.find(d=>d.name.endsWith('_'+key)).name
      const db=await new Promise((resolve,reject)=>{const req=indexedDB.open(name);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})
      const read=store=>new Promise((resolve,reject)=>{const req=db.transaction(store).objectStore(store).getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})
      const stores=['audits','findings','observations','commsLogs','reports','transactions','teams','departments','users','documents','messages']
      const data=Object.fromEntries(await Promise.all(stores.map(async s=>[s,await read(s)])))
      db.close()
      return data
    })
    assert(sample.audits.some(a=>a.title==='Demo financial audit'&&a.auditMode==='Post-audit'))
    const linked=sample.audits.find(a=>a.title==='Demo linked pre-audit'); assert(linked?.unitId&&linked?.studyId&&linked.auditMode==='Pre-audit')
    const hfw=sample.departments.find(d=>d.id==='d_hfw'); assert(hfw.systemStudies.some(s=>s.process==='Demo treasury verification study'&&s.status==='Approved'))
    assert(sample.findings.some(f=>f.recoveries?.some(r=>r.reference==='DEMO-REC-01'&&r.amount===25000)))
    assert(sample.observations.some(o=>o.complianceStatus==='Partially Compliant'&&o.decisionReference==='DEMO-DEC-01'))
    assert(sample.transactions.some(t=>t.refNo==='DEMO-FEED-01'))
    assert(sample.documents.some(d=>d.recordReference==='DEMO-RECORD-01'&&d.permanentRetention&&!d.archivedAt))
    assert(sample.audits.find(a=>a.id==='a1').checklist.some(c=>c.item==='Demo verification of supporting vouchers'&&c.status==='Completed'))
    assert(sample.audits.find(a=>a.id==='a1').evidence.some(e=>e.name==='demo-evidence.txt'))
    assert(sample.findings.some(f=>f.title.startsWith('Demo finding')&&f.status==='Under Review'&&f.responses.length))
    assert(sample.observations.some(o=>o.title.startsWith('Demo observation')&&o.externalReference==='DEMO-AG-01'))
    assert(sample.commsLogs.some(l=>l.kind==='Reminder'&&l.remark.includes('tender verification')))
    assert(sample.commsLogs.some(l=>l.kind==='Escalation'&&l.remark.includes('tender verification')))
    assert.equal(sample.audits.find(a=>a.id==='a12').status,'Closed')
    assert.ok(sample.audits.find(a=>a.id==='a12').issuedReportId)
    assert(sample.audits.find(a=>a.id==='a12').workpapers.some(w=>w.title==='Demo supporting working paper'&&w.status==='Approved'))
    assert(sample.reports.some(r=>r.title==='Demo detailed audit report'&&r.status==='Final'&&r.version===2))
    assert(sample.transactions.some(t=>t.anomalyReview?.note==='Sample payment requires further verification.'))
    assert(sample.teams.some(t=>t.name==='Demo financial audit team'&&t.status==='Inactive'))
    assert(sample.departments.some(d=>d.name==='Demo Records Department'&&d.status==='Inactive'))
    assert(sample.users.some(u=>u.name==='Demo Audit Officer'&&u.status==='Active'))
    assert(sample.documents.find(d=>d.id==='doc1').versions.some(v=>v.note==='Revised after demo review'))
    assert(sample.messages.some(m=>m.body==='Demo: please share the verification records.'))
    assert(sample.audits.find(a=>a.id==='a1').comments.some(c=>c.text==='Demo: supporting vouchers verified.'))
    await page.getByRole('button',{name:'Close demo'}).click()
    await dialog.waitFor({state:'detached'})
    await page.waitForFunction(async()=>!(await indexedDB.databases()).some(d=>d.name.includes('_demo-')),{},{timeout:10000})
    const restoredRecords=await page.evaluate(async()=>{const {idb}=await import('/src/lib/db.js');return Object.fromEntries(await Promise.all(['audits','findings','reports','documents','departments','users','transactions','teams','messages'].map(async s=>[s,await idb.getAll(s)])))})
    assert.deepEqual(restoredRecords,originalRecords)
    assert.deepEqual(await page.evaluate(()=>Object.entries(localStorage).filter(([k])=>k.endsWith('_session')&&!k.includes('_demo-'))),session)
    await page.locator('[data-demo-launch="single"]').first().click()
    await page.getByRole('button',{name:'Pause',exact:true}).click()
    assert.equal(await dialog.getAttribute('data-demo-status'),'paused')
    await page.getByRole('button',{name:'Resume',exact:true}).click()
    await page.getByRole('button',{name:'Stop demo',exact:true}).click()
    await dialog.waitFor({state:'detached'})
  } finally {
    await browser?.close()
    vite.kill()
  }
})

import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {chromium} from 'playwright'
const url='http://127.0.0.1:4195',server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4195','--strictPort'],{stdio:'inherit'})
let browser
try{
 for(let i=0;;i++){try{if((await fetch(url)).ok)break}catch{}if(i>=100)throw Error('Vite failed to start');await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({headless:true})
 const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(url)
 await page.locator('.role-chip').filter({hasText:'System Administrator'}).click()
 await page.waitForURL('**/#/dashboard')
 const kpis=page.locator('.dashboard-kpis'),charts=page.locator('.dashboard-charts'),work=page.locator('.dashboard-pending'),metrics=page.locator('.official-metrics')
 await kpis.waitFor();await metrics.waitFor()
 assert.equal(await kpis.locator('.stat-card').count(),5)
 const top=async x=>(await x.boundingBox()).y
 assert.ok(await top(kpis)<await top(charts))
 assert.ok(await top(charts)<await top(work))
 assert.ok(await top(work)<await top(metrics))
 const inbox=work.getByRole('link',{name:/Open work inbox/})
 assert.equal(await inbox.getAttribute('href'),'#/inbox')
 assert.equal(await work.locator('.dashboard-task-count').count(),2)
 assert.ok(await work.locator('.dashboard-task-row').count()<=3)
 assert.equal(await metrics.locator('.official-metric-tile').count(),10)
 assert.equal(await metrics.getByLabel('Metrics Department',{exact:true}).isVisible(),false)
 assert.equal(await metrics.locator('.table-wrap').count(),0)
 await metrics.getByRole('button',{name:'More filters',exact:true}).click()
 const dept=metrics.getByLabel('Metrics Department',{exact:true})
 await dept.selectOption('synthetic-v03-department')
 await metrics.getByRole('button',{name:/^Outstanding paras/}).click()
 const outstanding=metrics.getByRole('button',{name:/^Outstanding paras/})
 assert.equal(await outstanding.getAttribute('aria-pressed'),'true')
 const count=Number(await outstanding.locator('.official-metric-value').innerText())
 assert.equal(count,2)
 assert.match(await metrics.locator('.official-drilldown .hint').innerText(),/2 matching records/)
 assert.equal(await metrics.locator('tbody tr').count(),2)
 await metrics.getByRole('button',{name:/^Fieldwork complete/}).focus()
 await page.keyboard.press('Enter')
 assert.equal(await metrics.getByRole('button',{name:/^Fieldwork complete/}).getAttribute('aria-pressed'),'true')
 assert.equal(await outstanding.getAttribute('aria-pressed'),'false')
 await metrics.getByRole('button',{name:'Hide matching records',exact:true}).click()
 assert.equal(await metrics.locator('.table-wrap').count(),0)
 await metrics.getByRole('button',{name:'Reset filters',exact:true}).click()
 assert.equal(await dept.inputValue(),'all')
 for(const width of [1024,390]){
  await page.setViewportSize({width,height:900})
  for(const el of [work,metrics]){
   const overflow=await el.evaluate(e=>e.scrollWidth-e.clientWidth)
   assert.ok(overflow<=2,'dashboard panel horizontal overflow at '+width+': '+overflow)
  }
 }
 await page.setViewportSize({width:1440,height:900})
 await inbox.click();await page.getByRole('heading',{name:'My Tasks',exact:true}).waitFor()
 await page.goto(url+'/#/analytics')
 await page.locator('.dashboard-kpis').waitFor()
 assert.equal(await page.locator('.official-metrics').count(),0)
 await page.getByRole('button',{name:'Official audit metrics',exact:true}).click()
 await page.locator('.official-metrics').waitFor()
 assert.equal(await page.getByLabel('Metrics Department',{exact:true}).isVisible(),true)
 assert.equal(await page.locator('.official-drilldown .table-wrap').count(),1)
 assert.deepEqual(errors,[])
 console.log('Dashboard: original KPI order, workload links, compact official metrics, filter/drilldown, keyboard, responsive panels and analytics compatibility passed.')
}finally{await browser?.close();server.kill()}

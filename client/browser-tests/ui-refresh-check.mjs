import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {chromium} from 'playwright'
const url='http://127.0.0.1:4197'
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4197','--strictPort'],{stdio:'inherit'})
let browser
try{
 for(let n=0;;n++){try{if((await fetch(url)).ok)break}catch{}if(n>=100)throw Error('Vite failed');await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({headless:true})
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const route=async path=>{await page.goto(url+'/#'+path);await page.locator('.page-content').waitFor()}
 const button=(name)=>page.getByRole('button',{name,exact:true})
 const all=store=>page.evaluate(async s=>(await import('/src/lib/db.js')).idb.getAll(s),store)
 await page.goto(url)
 await page.locator('.role-chip').filter({hasText:'Chief Audit Officer'}).click()
 await page.waitForURL('**/#/dashboard')
 await route('/messages')
 await page.getByRole('heading',{name:'Messages',exact:true}).waitFor()
 await page.getByRole('button',{name:/^Unread/}).first().waitFor()
 assert.equal(await page.locator('.chat-head').count(),0,'No message is marked read until explicitly selected')
 await page.locator('.convo-item.unread').first().click()
 await page.locator('.chat-head').waitFor()
 await button('Details').click()
 await page.getByRole('heading',{name:'Conversation details',exact:true}).waitFor()
 await page.locator('.modal-close').click()
 await page.getByLabel('Message text',{exact:true}).fill('UI refresh test message')
 await button('Send').click()
 await page.locator('.cm-text').getByText('UI refresh test message',{exact:true}).waitFor()
 assert.ok((await all('activity')).some(a=>a.action==='Sent message'&&a.entityType==='messages'))
 assert.ok((await all('activity')).some(a=>a.action==='Read message'&&a.entityType==='messages'))
 await page.setViewportSize({width:390,height:844})
 await button('Back to conversations').click()
 await page.locator('.convo-list').waitFor()
 assert.equal(await page.locator('.chat-panel').isVisible(),false)
 await page.locator('.convo-item').first().click()
 await page.locator('.chat-head').waitFor()
 assert.equal(await page.locator('.convo-list').isVisible(),false)
 assert.ok(await page.locator('.chat-panel').evaluate(e=>e.scrollWidth-e.clientWidth)<=2)
 await page.setViewportSize({width:1440,height:900})
 await route('/audits')
 await page.locator('.stat-card').filter({hasText:'authorized closure recorded'}).waitFor()
 assert.ok(await page.getByRole('button',{name:'View',exact:true}).count()>0)
 await route('/reports')
 await page.getByRole('button',{name:/^Templates/}).click()
 await page.getByRole('button',{name:'View',exact:true}).first().click()
 await page.locator('.modal').waitFor()
 await page.locator('.modal-close').click()
 await route('/rules')
 await page.getByText('Rule management access',{exact:true}).waitFor()
 await button('View my appointment').waitFor()
 assert.deepEqual(errors,[])
 console.log('UI refresh passed: explicit read, send/log, responsive conversation navigation, audit status and details, report template view, scoped rule guidance.')
}finally{await browser?.close();server.kill()}

import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {chromium} from 'playwright'
const url='http://127.0.0.1:4177'
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4177','--strictPort'],{stdio:'inherit'})
let browser
try{
 for(let i=0;;i++){try{if((await fetch(url)).ok)break}catch{}if(i>=100)throw Error('Preview failed to start');await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({headless:true})
 const context=await browser.newContext()
 const page=await context.newPage()
 await page.goto(url)
 await page.locator('.role-chip').filter({hasText:'System Administrator'}).click()
 await page.waitForURL('**/#/dashboard')
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
 const cached=await page.evaluate(async()=>{const names=await caches.keys();const keys=await (await caches.open(names.find(n=>n.startsWith('ams-static-v1:')))).keys();return keys.map(k=>new URL(k.url).pathname)})
 assert.ok(cached.includes('/index.html'))
 assert.ok(cached.every(p=>p==='/index.html'||p==='/favicon.svg'||p.startsWith('/assets/')))
 await context.setOffline(true)
 await page.reload()
 await page.getByText('Offline workspace',{exact:true}).waitFor()
 await page.goto(url+'/#/department/d_hfw')
 await page.getByRole('button',{name:'+ Add unit',exact:true}).click()
 await page.getByLabel('Unit name',{exact:true}).fill('Offline test office')
 await page.getByLabel('Headquarters / no district',{exact:true}).check()
 await page.getByRole('button',{name:'Save unit',exact:true}).click()
 await page.locator('tr').filter({hasText:'Offline test office'}).waitFor()
 await page.reload()
 await page.locator('tr').filter({hasText:'Offline test office'}).waitFor()
 await context.setOffline(false)
 await page.reload()
 await page.locator('tr').filter({hasText:'Offline test office'}).waitFor()
 console.log('Offline UI passed: static-only cache, network loss, offline mutation and reload, then online reload.')
}finally{await browser?.close();server.kill()}

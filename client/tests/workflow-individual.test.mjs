import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {chromium} from 'playwright'
import {DEMO_ORDER} from '../src/lib/demoSteps.js'
const url='http://127.0.0.1:4180'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
test('each selected demo completes alone in a fresh browser workspace',{timeout:600000},async t=>{
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4180','--strictPort'],{cwd:new URL('..',import.meta.url),stdio:'inherit'})
 let browser
 try{
  for(let n=0;;n++){try{if((await fetch(url)).ok)break}catch{}if(n===100)throw Error('Vite failed to start');await sleep(200)}
  browser=await chromium.launch()
  const group=process.env.DEMO_GROUP
  const ids=DEMO_ORDER.filter((_,i)=>group===undefined||i%3===Number(group))
  for(const id of ids)await t.test(id,{timeout:120000},async()=>{
   const context=await browser.newContext({acceptDownloads:true,viewport:{width:1440,height:1000}})
   const page=await context.newPage()
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   try{
    await page.goto(url+'/?demoTest=1#/login')
    await page.locator('.role-chip').filter({hasText:'Arjun Verma'}).click()
    await page.waitForURL(u=>u.hash==='#/dashboard')
    await page.goto(url+'/?demoTest=1&guideTest=1#/guide?tab=flows',{waitUntil:'networkidle'})
    await page.locator('[data-demo-workflow="'+id+'"]').click()
    const dialog=page.locator('[data-demo-status]')
    let last=''
    for(let n=0;n<110;n++){
     const status=await dialog.getAttribute('data-demo-status')
     const msg=await page.locator('[data-demo-message]').innerText()
     if(msg!==last){console.log(id+': '+msg);last=msg}
     if(status==='error')throw Error(msg)
     if(status==='complete')break
     if(n===109)throw Error('Timed out: '+msg)
     await sleep(1000)
    }
    assert.equal(await dialog.getAttribute('data-demo-status'),'complete')
    assert.equal(await page.locator('[data-demo-completed]').getAttribute('data-demo-completed'),id)
    assert.deepEqual(errors,[])
    await page.getByRole('button',{name:'Close demo'}).click()
    await dialog.waitFor({state:'detached'})
   } finally {await context.close()}
  })
 } finally{await browser?.close();server.kill()}
})

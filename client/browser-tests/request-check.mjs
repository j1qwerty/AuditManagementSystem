import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {chromium} from 'playwright'
const url='http://127.0.0.1:4186',server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4186','--strictPort'],{stdio:'inherit'})
let browser
try{
 for(let i=0;;i++){try{if((await fetch(url)).ok)break}catch{}if(i>=100)throw Error('Vite failed');await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({headless:true})
 const ctx=await browser.newContext({acceptDownloads:true}),errors=[]
 const page=async()=>{const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(url);return p}
 const admin=await page()
 await admin.locator('.role-chip').filter({hasText:'System Administrator'}).click()
 await admin.waitForURL('**/#/dashboard')
 const credentials=await admin.evaluate(async()=>{
  const {idb}=await import('/src/lib/db.js')
  const users=await idb.getAll('users'),owner=users.find(u=>u.id==='u_coord1'),other=users.find(u=>u.id==='u_coord2'),dept=await idb.get('departments',owner.departmentId),base=await idb.get('audits','a1')
  await idb.put('departments',{...dept,units:[...(dept.units||[]),{id:'request-office',name:'Request fixture office',district:'Hardoi'},{id:'request-other',name:'Other fixture office',district:'Lucknow'}]})
  await idb.put('users',{...owner,officeId:'request-office',officeName:'Request fixture office',district:'Hardoi'})
  await idb.put('users',{...other,departmentId:dept.id,officeId:'request-other',officeName:'Other fixture office',district:'Lucknow'})
  await idb.put('audits',{...base,id:'request-audit',code:'REQ-FIXTURE',title:'Record request test',departmentId:dept.id,unitId:'request-office',unitName:'Request fixture office',status:'In Progress',team:[],leadAuditorId:'u_senior1',checklist:[],workpapers:[],evidence:[],comments:[],timeline:[],reviewHistory:[]})
  return [owner,other].map(u=>({email:u.email,password:u.password}))
 })
 await admin.reload()
 const login=async cred=>{const p=await page();await p.locator('input[type=email]').fill(cred.email);await p.locator('input[type=password]').fill(cred.password);await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.getByText('Signed in successfully',{exact:true}).waitFor();return p}
 const office=await login(credentials[0]),other=await login(credentials[1])
 const route=p=>p.goto(url+'/#/audit/request-audit?tab=requests')
 const get=()=>admin.evaluate(async()=> (await import('/src/lib/db.js')).idb.getAll('recordRequests'))
 const btn=(p,name)=>p.getByRole('button',{name,exact:true})
 const modal=p=>p.locator('.modal').last()
 const field=(p,label,tag='input')=>modal(p).locator('.field').filter({has:modal(p).locator('label').filter({hasText:label})}).locator(tag)
 await route(admin)
 await btn(admin,'+ Draft request').click()
 await field(admin,'Record period').fill('2026-27')
 await field(admin,'Deadline').fill('2099-12-31')
 await field(admin,'Order / authority').fill('Fixture order')
 await field(admin,'Authorized office recipients','select').selectOption('u_coord1')
 await field(admin,'Requested records','textarea').fill('Ledger\nCashbook')
 await btn(admin,'Save draft').click()
 await admin.getByText('Request save recorded',{exact:true}).waitFor()
 assert.equal((await get())[0].status,'Draft')
 await route(office);await office.getByText('No visible record requests.',{exact:true}).waitFor()
 await btn(admin,'Dispatch').click();await admin.getByText('Request dispatch recorded',{exact:true}).waitFor()
 await route(office);await office.getByText('Ledger',{exact:true}).waitFor()
 await route(other);await other.getByText('No visible record requests.',{exact:true}).waitFor()
 const ledger=p=>p.locator('.card').filter({has:p.getByText('Ledger',{exact:true})}).filter({has:p.getByRole('button',{name:'Prepare receipt',exact:true})}).last()
 const supply=async name=>{
  await ledger(office).getByRole('button',{name:'Prepare receipt',exact:true}).click()
  await modal(office).getByPlaceholder('Remarks / correction reason').fill('Ledger pages')
  await modal(office).locator('input[type=file]').setInputFiles({name,mimeType:'text/plain',buffer:Buffer.from(name)})
  await btn(office,'Save decision').click();await office.getByText('Request supply recorded',{exact:true}).waitFor()
 }
 await supply('ledger-v1.txt')
 await route(admin);assert.equal(await admin.getByRole('button',{name:'ledger-v1.txt · Preview',exact:true}).count(),0)
 await btn(office,'Submit receipt').click();await office.getByText('Request submit recorded',{exact:true}).waitFor()
 await route(admin);await btn(admin,'Request correction').click();await modal(admin).getByPlaceholder('Remarks / correction reason').fill('Missing page');await btn(admin,'Save decision').click();await admin.getByText('Request correct recorded',{exact:true}).waitFor()
 await route(office);await supply('ledger-v2.txt')
 await btn(office,'Submit receipt').click();await office.getByText('Request submit recorded',{exact:true}).waitFor()
 await route(admin);await btn(admin,'Accept').click();await modal(admin).getByPlaceholder('Remarks / correction reason').fill('Verified');await btn(admin,'Save decision').click();await admin.getByText('Request accept recorded',{exact:true}).waitFor()
 const r=(await get())[0];assert.equal(r.status,'Partially supplied');assert.equal(r.items[0].receipts.length,2);assert.equal(r.items[0].status,'Accepted');assert.equal(r.items[1].status,'Pending')
 await btn(admin,'ledger-v1.txt · Preview').click();await admin.getByText('ledger-v1.txt',{exact:true}).first().waitFor()
 assert.deepEqual(errors,[])
 console.log('UP-C05: draft/dispatch, exact office, draft receipt privacy, two versions, correction and partial acceptance passed.')
}finally{await browser?.close();server.kill()}

import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {chromium} from 'playwright'
const url='http://127.0.0.1:4183', server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4183','--strictPort'],{stdio:'inherit'})
let browser
try{
 for(let i=0;;i++){try{if((await fetch(url)).ok)break}catch{}if(i>=100)throw Error('Vite failed to start');await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({headless:true})
 const context=await browser.newContext(),errors=[]
 const login=async role=>{const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.locator('.role-chip').filter({hasText:role}).click();await p.waitForURL('**/#/dashboard');return p}
 const admin=await login('System Administrator'),senior=await login('Senior Audit Officer')
 const get=(p)=>p.evaluate(async()=> (await import('/src/lib/db.js')).idb.get('users','u_senior1'))
 await admin.goto(url+'/#/users')
 await admin.getByPlaceholder('Search users…').fill((await get(admin)).email)
 await admin.locator('tr').filter({hasText:(await get(admin)).email}).getByRole('button',{name:'Appointments',exact:true}).click()
 const add=async(role,scope,order)=>{
  await admin.getByLabel('Functional role',{exact:true}).selectOption(role)
  await admin.getByLabel('Order / reference',{exact:true}).fill(order)
  await admin.getByLabel('Scope kind',{exact:true}).selectOption('department')
  await admin.getByLabel('Scope target',{exact:true}).selectOption(scope)
  await admin.getByLabel('Execute audit (checklist, evidence, work papers)',{exact:true}).check()
  await admin.getByRole('button',{name:'Review appointment',exact:true}).click()
  await admin.getByRole('button',{name:'Confirm appointment',exact:true}).click()
  await admin.getByText('Appointment updated',{exact:true}).first().waitFor()
 }
 await add('senior','d_hfw','TEST-A02-1')
 await admin.getByText('TEST-A02-1',{exact:false}).first().waitFor()
 await add('junior','d_hfw','TEST-A02-2')
 await admin.getByText('TEST-A02-2',{exact:false}).first().waitFor()
 let u=await get(admin);assert.equal(u.appointments.length,2);assert.equal(u.role,'senior')
 await senior.goto(url+'/#/profile')
 const select=senior.getByLabel('Current appointment',{exact:true})
 await select.selectOption(u.appointments[1].id)
 await senior.getByText('Appointment selected',{exact:true}).waitFor()
 assert.equal((await get(senior)).activeAppointmentId,u.appointments[1].id)
 await senior.goto(url+'/#/planning')
 await senior.getByText('Access denied',{exact:true}).waitFor()
 await admin.locator('.card').filter({hasText:'TEST-A02-2'}).getByRole('button',{name:'Revoke',exact:true}).click()
 await admin.getByLabel('Revocation reason',{exact:true}).fill('Test revocation')
 await admin.getByRole('button',{name:'Confirm revocation',exact:true}).click()
 await admin.getByText('Revoked',{exact:true}).waitFor()
 await senior.goto(url+'/#/audits')
 await senior.getByText('Access denied',{exact:true}).waitFor()
 await senior.goto(url+'/#/profile')
 await select.selectOption(u.appointments[0].id)
 await senior.getByText('Appointment selected',{exact:true}).waitFor()
 await senior.goto(url+'/#/audits')
 await senior.getByRole('heading',{name:'Audits',exact:true}).waitFor()
 assert.equal((await get(senior)).appointments[1].status,'Revoked')
 assert.deepEqual(errors,[])
 console.log('UP-A02 browser: explicit grants, two appointments, selection, revocation and no silent fallback passed.')
}finally{await browser?.close();server.kill()}

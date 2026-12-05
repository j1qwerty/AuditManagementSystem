import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {chromium} from 'playwright'
const url='http://127.0.0.1:4187',server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4187','--strictPort'],{stdio:'inherit'})
let browser
try{
 for(let i=0;;i++){try{if((await fetch(url)).ok)break}catch{}if(i>=100)throw Error('Vite failed');await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({headless:true})
 const ctx=await browser.newContext(),errors=[]
 const login=async role=>{const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.locator('.role-chip').filter({hasText:role}).first().click();await p.waitForURL('**/#/dashboard');await p.getByText(/^Signed in as /).waitFor();return p}
 const admin=await login('System Administrator')
 await admin.evaluate(async()=>{
  const {idb}=await import('/src/lib/db.js'),base=await idb.get('audits','a1')
  await idb.put('audits',{...base,id:'quality-fixture',code:'QUALITY-FIXTURE',title:'Quality package test',status:'Planned',annualPlanId:'demo-programme',planStatus:'Approved',leadAuditorId:'u_senior1',leadAuditorName:'Priya Yadav',team:[{userId:'u_junior1',role:'Auditor'}],assignmentOrder:{id:'quality-order',status:'Active',reference:'ORDER',startDate:'2026-12-01',endDate:'2099-12-31',participants:['u_senior1','u_junior1'].map(userId=>({userId,acknowledgedAt:'2026-12-01',declaration:'No conflict'}))},startDate:'2026-12-01',endDate:'2099-12-31',checklist:[],workpapers:[],evidence:[],comments:[],reviewHistory:[],timeline:[],revision:0})
 })
 const lead=await login('Senior Audit Officer'),junior=await login('Junior Audit Officer'),reviewer=await login('Chief Audit Officer')
 const route=(p,tab)=>p.goto(url+'/#/audit/quality-fixture?tab='+tab)
 const b=(p,name)=>p.getByRole('button',{name,exact:true})
 const modal=p=>p.locator('.modal').last()
 const field=(p,label,tag='input')=>modal(p).locator('.field').filter({has:p.locator('label').filter({hasText:label})}).locator(tag)
 const get=()=>admin.evaluate(async()=> (await import('/src/lib/db.js')).idb.get('audits','quality-fixture'))
 const wait=async(p,phrase)=>p.getByText(phrase,{exact:true}).first().waitFor()
 await route(lead,'review');await b(lead,'Start Fieldwork').click();await b(lead,'Confirm').click();await wait(lead,'Review action recorded')
 await route(lead,'checklist');await b(lead,'+ Add Item').click()
 await field(lead,'Verification item','textarea').fill('Quality fixture task')
 await field(lead,'Assigned auditor','select').selectOption('u_junior1')
 await b(lead,'Save Item').click();await wait(lead,'Checklist saved')
 const task=p=>p.locator('.check-item').filter({hasText:'Quality fixture task'})
 await task(lead).locator('select.check-status-btn').selectOption('Completed')
 await lead.getByText(/Only the assigned officer/).first().waitFor()
 assert.equal((await get()).checklist[0].status,'Pending')
 await route(junior,'checklist');await task(junior).locator('select.check-status-btn').selectOption('Completed')
 await junior.getByText(/Quality Submitted/).waitFor()
 await route(reviewer,'checklist');await b(reviewer,'Return task').click();await modal(reviewer).getByPlaceholder('Review remarks').fill('Check voucher again');await b(reviewer,'Record review').click();await wait(reviewer,'Checklist review recorded')
 await route(junior,'checklist');await task(junior).locator('select.check-status-btn').selectOption('Completed');await junior.getByText(/Quality Submitted/).waitFor()
 await route(reviewer,'checklist');await b(reviewer,'Approve task').click();await modal(reviewer).getByPlaceholder('Review remarks').fill('Verified voucher');await b(reviewer,'Record review').click();await wait(reviewer,'Checklist review recorded')
 await route(junior,'workpapers');await b(junior,'+ New Work Paper').click();await field(junior,'Title').fill('Quality fixture paper');await b(junior,'Save').click();await wait(junior,'Work paper saved')
 const paper=p=>p.locator('tr').filter({hasText:'Quality fixture paper'})
 await paper(junior).getByTitle('Submit for review').click();await b(junior,'Confirm').click();await wait(junior,'Work paper marked Submitted')
 await route(reviewer,'workpapers');await paper(reviewer).getByTitle('Review',{exact:true}).click();await b(reviewer,'Confirm').click();await wait(reviewer,'Work paper marked Reviewed')
 await paper(reviewer).getByTitle('Approve',{exact:true}).click();await field(reviewer,'Remarks','textarea').fill('Approved');await b(reviewer,'Confirm').click();await wait(reviewer,'Work paper marked Approved')
 await route(lead,'review');await b(lead,'Request evidence exception').click();await modal(lead).getByPlaceholder('Reason / review remarks').fill('No separate evidence applicable');await b(lead,'Record exception').click();await wait(lead,'Exception recorded')
 await route(reviewer,'review');await b(reviewer,'Approve exception').click();await modal(reviewer).getByPlaceholder('Reason / review remarks').fill('Verified exception');await b(reviewer,'Record exception').click();await wait(reviewer,'Exception recorded')
 await route(lead,'review');await b(lead,'Submit for Review').click();await b(lead,'Confirm').click();await wait(lead,'Review action recorded')
 await route(reviewer,'review');await b(reviewer,'Request Changes').click();await modal(reviewer).getByLabel('Quality fixture paper').check();await field(reviewer,'Remarks','textarea').fill('Revise work paper only');await b(reviewer,'Confirm').click();await wait(reviewer,'Review action recorded')
 const result=await get();assert.equal(result.status,'In Progress');assert.equal(result.checklist[0].qualityStatus,'Approved');assert.equal(result.workpapers[0].status,'Returned')
 assert.deepEqual(errors,[])
 console.log('UP-D01 browser: lead start, assignee-only signoff, independent checklist and workpaper review, approved evidence exception and selected return passed.')
}finally{await browser?.close();server.kill()}

import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright'
const url='http://127.0.0.1:4184',server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4184','--strictPort'],{stdio:'inherit'})
let browser
try{
 for(let i=0;;i++){try{if((await fetch(url)).ok)break}catch{}if(i>=100)throw Error('Vite failed to start');await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({headless:true})
 const context=await browser.newContext({acceptDownloads:true}),errors=[]
 const login=async role=>{const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.locator('.role-chip').filter({hasText:role}).click();await p.waitForURL('**/#/dashboard');return p}
 const admin=await login('System Administrator')
 await admin.evaluate(async()=>{
  const {idb}=await import('/src/lib/db.js')
  const departments=await idb.getAll('departments'),dept=departments.find(d=>d.id==='d_hfw'),other=departments.find(d=>d.id!==dept.id)
  await idb.put('departments',{...dept,units:[...dept.units,{id:'scope-hardoi',name:'Hardoi fixture',district:'Hardoi'},{id:'scope-lucknow',name:'Lucknow fixture',district:'Lucknow'}]})
  await idb.put('departments',{...other,units:[...other.units,{id:'scope-other',name:'Other department fixture',district:'Hardoi'}]})
  const base=(await idb.getAll('audits'))[0]
  for(const [id,code,title,departmentId,unitId] of [['scope-a','SCOPE-H','Scope Hardoi Alpha',dept.id,'scope-hardoi'],['scope-b','SCOPE-L','Scope Lucknow Beta',dept.id,'scope-lucknow'],['scope-c','SCOPE-X','Scope Other Department',other.id,'scope-other']])await idb.put('audits',{...base,id,code,title,departmentId,unitId,team:[],leadAuditorId:null,leadAuditorName:null,checklist:[],evidence:[],workpapers:[],comments:[]})
  const users=await idb.getAll('users')
  for(const [role,scopeId] of [['senior','up-hardoi'],['junior','up-lucknow']]){
   const user=users.find(u=>u.role===role&&u.status==='Active'&&!u.demo),id='scope-appointment-'+role
   await idb.put('users',{...user,appointmentMode:'Reviewed',activeAppointmentId:id,appointmentRevision:1,appointments:[{id,userId:user.id,roleKey:role,side:'audit',status:'Active',startDate:'2020-01-01',sourceOrderRef:'TEST-A03',scopeKind:'district',scopeId,departmentId:dept.id,actions:['audit.execute']}]})
  }
 })
 const hardoi=await login('Senior Audit Officer'),lucknow=await login('Junior Audit Officer')
 for(const [page,own,denied,code,otherCode] of [[hardoi,'Scope Hardoi Alpha','Scope Lucknow Beta','SCOPE-H','SCOPE-L'],[lucknow,'Scope Lucknow Beta','Scope Hardoi Alpha','SCOPE-L','SCOPE-H']]){
  await page.goto(url+'/#/audits')
  await page.getByText(own,{exact:true}).waitFor()
  assert.equal(await page.getByText(denied,{exact:true}).count(),0)
  assert.equal(await page.getByText('Scope Other Department',{exact:true}).count(),0)
  const event=page.waitForEvent('download')
  await page.getByRole('button',{name:/^Export/}).click()
  await page.getByRole('menuitem',{name:'CSV (.csv)'}).click()
  const csv=await readFile(await (await event).path(),'utf8')
  assert.ok(csv.includes(code));assert.ok(!csv.includes(otherCode));assert.ok(!csv.includes('SCOPE-X'))
  const search=page.getByPlaceholder('Search audits, departments, findings…')
  await search.fill(own)
  await page.locator('.dropdown').getByText(code+' — '+own,{exact:true}).waitFor()
  await search.fill(denied)
  await page.locator('.dropdown').getByText(otherCode+' — '+denied,{exact:true}).waitFor({state:'detached'})
  await page.goto(url+'/#/audit/'+(code==='SCOPE-H'?'scope-b':'scope-a'))
  await page.getByText('Audit not found',{exact:true}).waitFor()
  await page.goto(url+'/#/audit/scope-c')
  await page.getByText('Audit not found',{exact:true}).waitFor()
 }
 assert.deepEqual(errors,[])
 console.log('UP-A03 browser: district/department intersection, opposite district denial, search and CSV scope passed.')
}finally{await browser?.close();server.kill()}

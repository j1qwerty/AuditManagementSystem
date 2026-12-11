import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {chromium} from 'playwright'
const url='http://127.0.0.1:4185',server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4185','--strictPort'],{stdio:'inherit'})
let browser
try{
 for(let i=0;;i++){try{if((await fetch(url)).ok)break}catch{}if(i>=100)throw Error('Vite failed');await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({headless:true})
 const context=await browser.newContext(),errors=[]
 const login=async role=>{const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.locator('.role-chip').filter({hasText:role}).click();await p.waitForURL('**/#/dashboard');return p}
 const admin=await login('System Administrator')
 const credentials=await admin.evaluate(async()=>{
  const {idb}=await import('/src/lib/db.js')
  const u=(await idb.getAll('users')).find(u=>u.role==='coordinator'&&u.status==='Active'),dept=(await idb.getAll('departments')).find(d=>d.id===u.departmentId)
  const base=(await idb.getAll('audits'))[0],id='audience-appointment'
  await idb.put('users',{...u,appointmentMode:'Reviewed',activeAppointmentId:id,appointmentRevision:1,appointments:[{id,userId:u.id,roleKey:'coordinator',side:'auditee',status:'Active',startDate:'2020-01-01',sourceOrderRef:'A05 test',scopeKind:'department',scopeId:dept.id,actions:['finding.respond','observation.update']}]})
  await idb.put('audits',{...base,id:'audience-audit',code:'AUDIENCE-A',title:'Released audit',departmentId:dept.id,unitId:null,team:[],leadAuditorId:null,checklist:[{id:'c',item:'INTERNAL-CHECKLIST'}],workpapers:[{id:'w',title:'INTERNAL-WORKPAPER'}],comments:[{text:'INTERNAL-DISCUSSION'}],evidence:[{id:'e',name:'INTERNAL-EVIDENCE',fileId:'private-file'}],timeline:[],reviewHistory:[]})
  const f=(await idb.getAll('findings'))[0]
  await idb.put('findings',{...f,id:'audience-draft',auditId:'audience-audit',departmentId:dept.id,title:'Hidden draft para',status:'Open',issuedAt:null,publishedToAuditee:false})
  await idb.put('findings',{...f,id:'audience-issued',auditId:'audience-audit',departmentId:dept.id,title:'Released para for reply',status:'Open',issuedAt:new Date().toISOString()})
  return {email:u.email,password:u.password}
 })
 const office=await context.newPage();office.on('pageerror',e=>errors.push(e.message));await office.goto(url);await office.locator('input[type=email]').fill(credentials.email);await office.locator('input[type=password]').fill(credentials.password);await office.getByRole('button',{name:'Sign in',exact:true}).click();await office.waitForURL('**/#/dashboard');await office.getByText('Signed in successfully',{exact:true}).waitFor()
 for(const tab of ['checklist','evidence','workpapers','discussion','review']){
  await office.goto(url+'/#/audit/audience-audit?tab='+tab)
  try{await office.getByText('Office audit summary',{exact:true}).waitFor({timeout:10000})}catch(e){throw Error('Audience route '+tab+' failed: '+(await office.locator('body').innerText()).slice(0,2000)+'; browser errors '+errors.join('; '))}
  assert.equal(await office.getByText('INTERNAL-DISCUSSION',{exact:true}).count(),0)
  assert.equal(await office.getByRole('button',{name:'Work Papers',exact:true}).count(),0)
 }
 await office.goto(url+'/#/findings')
 await office.getByText('Released para for reply',{exact:true}).waitFor()
 assert.equal(await office.getByText('Hidden draft para',{exact:true}).count(),0)
 assert.deepEqual(errors,[])
 console.log('UP-A05 browser: direct internal tabs denied and only released para visible.')
}finally{await browser?.close();server.kill()}

import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {chromium} from 'playwright'
const url='http://127.0.0.1:4191',server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4191','--strictPort'],{stdio:'inherit'})
let browser
try{
 for(let i=0;;i++){try{if((await fetch(url)).ok)break}catch{}if(i>=100)throw Error('Vite failed');await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({headless:true})
 const ctx=await browser.newContext(),errors=[]
 const page=async()=>{const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(url);return p}
 const admin=await page()
 await admin.locator('.role-chip').filter({hasText:'System Administrator'}).click()
 await admin.getByText(/^Signed in as /).waitFor()
 const credentials=await admin.evaluate(async()=>{
  const {idb}=await import('/src/lib/db.js')
  const {indiaDay}=await import('/src/lib/appointmentRules.js')
  const day=indiaDay(), users=await idb.getAll('users'),departments=await idb.getAll('departments'),dept=departments.find(d=>d.id==='d_hfw'),other=departments.find(d=>d.id!==dept.id&&d.status==='Active')
  const base=users.find(u=>u.id==='u_senior1'),accounts=[]
  const perm=await idb.get('rolePermissions','perm_senior')
  await idb.put('rolePermissions',{...perm,actions:[...new Set([...perm.actions,'committee.participate'])]})
  for(const [id,name,departmentId] of [['e04-chair','E04 Chair',dept.id],['e04-secretary','E04 Secretary',dept.id],['e04-outsider','E04 Outsider',other.id]]){
   const email=id+'@example.test',appointmentId='app-'+id
   await idb.put('users',{...base,id,name,email,departmentId,officeId:null,appointmentMode:'Reviewed',activeAppointmentId:appointmentId,appointments:[{id:appointmentId,userId:id,roleKey:'senior',side:'audit',scopeKind:'department',scopeId:departmentId,departmentId,sourceOrderRef:'TEST-'+id,startDate:day,status:'Active',actions:['committee.participate']}]})
   accounts.push({email,password:base.password})
  }
  return accounts
 })
 await admin.reload()
 await admin.goto(url+'/#/committees')
 const btn=(p,name)=>p.getByRole('button',{name,exact:true})
 await btn(admin,'+ Register committee').click()
 await admin.getByLabel('Committee name',{exact:true}).fill('E04 ordinary committee')
 await admin.getByLabel('Department',{exact:true}).selectOption('d_hfw')
 await admin.getByLabel('Constitution order reference',{exact:true}).fill('E04-TEST-ORDER')
 await admin.getByLabel(/E04 Chair · TEST-e04-chair/).first().check()
 await admin.getByLabel(/E04 Secretary · TEST-e04-secretary/).first().check()
 await admin.getByLabel('Seat for E04 Chair · TEST-e04-chair',{exact:true}).selectOption('chair')
 await admin.getByLabel('Seat for E04 Secretary · TEST-e04-secretary',{exact:true}).selectOption('secretary')
 await btn(admin,'Register constitution').click()
 await admin.getByText('Committee register updated',{exact:true}).waitFor()
 await admin.getByText('Decision policy pending',{exact:true}).waitFor()
 const login=async cred=>{const p=await page();await p.locator('input[type=email]').fill(cred.email);await p.locator('input[type=password]').fill(cred.password);await btn(p,'Sign in').click();await p.getByText('Signed in successfully',{exact:true}).waitFor();await p.goto(url+'/#/committees');return p}
 const chair=await login(credentials[0]),secretary=await login(credentials[1]),outsider=await login(credentials[2])
 await chair.getByRole('heading',{name:'E04 ordinary committee',exact:true}).waitFor()
 await outsider.getByText('No committees available',{exact:true}).waitFor()
 assert.equal(await btn(chair,'+ Schedule meeting').count(),0)
 await btn(secretary,'+ Schedule meeting').click()
 await secretary.getByLabel('Venue',{exact:true}).fill('Committee test room')
 await btn(secretary,'Schedule and invite').click()
 await secretary.getByText('Committee register updated',{exact:true}).waitFor()
 await chair.getByText(/Committee test room/).first().waitFor()
 await btn(chair,'Disclose conflict').click()
 await chair.getByLabel('Conflict and recusal reason',{exact:true}).fill('Prior audit involvement')
 await btn(chair,'Record disclosure').click()
 await chair.getByText(/Prior audit involvement/).waitFor()
 await secretary.goto(url+'/#/planning?tab=calendar')
 // The selected calendar starts at its configured FY; the register always shows the meeting.
 await secretary.getByRole('heading',{name:'Audit Planning',exact:true}).waitFor()
 const persisted=await admin.evaluate(async()=>{
  const {idb}=await import('/src/lib/db.js')
  return {meetings:await idb.getAll('committeeMeetings'),notifications:await idb.getAll('notifications')}
 })
 assert.equal(persisted.meetings.length,1)
 assert.equal(persisted.meetings[0].conflicts.length,1)
 assert.ok(persisted.notifications.some(n=>n.userId==='e04-chair'&&n.link==='/committees'))
 assert.ok(!persisted.notifications.some(n=>n.userId==='e04-outsider'&&n.link==='/committees'))
 assert.deepEqual(errors,[])
 console.log('UP-E04: constitution, named secretary, non-member denial, invitation and conflict disclosure passed.')
}finally{await browser?.close();server.kill()}

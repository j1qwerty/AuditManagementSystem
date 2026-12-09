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
 await btn(admin,'Wide card view').click() // the documented meeting flow runs in the wide card layout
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
 const createdMeetings=persisted.meetings.filter(m=>m.venue==='Committee test room')
 assert.equal(createdMeetings.length,1)
 assert.equal(createdMeetings[0].conflicts.length,1)
 assert.ok(persisted.notifications.some(n=>n.userId==='e04-chair'&&n.link==='/committees'))
 assert.ok(!persisted.notifications.some(n=>n.userId==='e04-outsider'&&n.link==='/committees'))
 console.log('UP-E04: constitution, named secretary, non-member denial, invitation and conflict disclosure passed.')
 // E05 uses a separate documented serious committee and synthetic issued report.
 await admin.evaluate(async()=>{
  const {idb}=await import('/src/lib/db.js')
  const a=await idb.get('audits','a1'),dept=await idb.get('departments','d_hfw'),unitId=dept.units[0].id,stamp=new Date().toISOString()
  const audit={...a,id:'e05-audit',departmentId:dept.id,unitId,code:'E05-AUDIT',title:'Committee fixture audit',status:'Closed',evidence:[],team:[],checklist:[],workpapers:[],comments:[]}
  await idb.put('audits',audit)
  const existing=(await idb.getAll('findings'))[0],findings=['A-1','A-2','A-3','B-1'].map(n=>({...existing,id:'e05-'+n,auditId:audit.id,departmentId:dept.id,unitId,title:'Fixture '+n,description:'Issued fixture '+n,part:n[0]==='A'?'II(A)':'II(B)',officialNumber:n,status:'Open',lifecycleVersion:1,issuedAt:stamp,issuedReportId:'e05-report',issuedReportVersion:1,revision:1,replyVersions:[],recoveryLedger:[],confirmedRecoverablePaise:0,recipientIds:[]}))
  for(const f of findings)await idb.put('findings',f)
  const report=(await idb.getAll('reports'))[0]
  await idb.put('reports',{...report,id:'e05-report',auditId:audit.id,departmentId:dept.id,title:'E05 issued inspection',version:1,status:'Final',officialInspection:true,dispatch:{number:'IR-E05',recipientIds:[],receipts:[]},snapshot:{version:1,inputs:{findings,audits:[audit],departments:[dept],templates:[],observations:[]}}})
 })
 await admin.reload()
 await admin.goto(url+'/#/committees')
 await btn(admin,'+ Register committee').click()
 await admin.getByLabel('Committee name',{exact:true}).fill('E05 serious committee')
 await admin.getByLabel('Committee kind',{exact:true}).selectOption('serious')
 await admin.getByLabel('Department',{exact:true}).selectOption('d_hfw')
 await admin.getByLabel('Constitution order reference',{exact:true}).fill('E05-TEST-ORDER')
 await admin.getByLabel('Policy order reference',{exact:true}).fill('E05-POLICY')
 await admin.getByLabel('Quorum (blank if unconfirmed)',{exact:true}).fill('2')
 await admin.getByLabel('Recusal policy',{exact:true}).fill('Disclosed members recuse')
 await admin.getByLabel('Voting policy',{exact:true}).fill('Recorded outcome')
 await admin.getByLabel(/E04 Chair · TEST-e04-chair/).first().check()
 await admin.getByLabel(/E04 Secretary · TEST-e04-secretary/).first().check()
 await admin.getByLabel('Seat for E04 Chair · TEST-e04-chair',{exact:true}).selectOption('chair')
 await admin.getByLabel('Seat for E04 Secretary · TEST-e04-secretary',{exact:true}).selectOption('secretary')
 await btn(admin,'Register constitution').click()
 await admin.getByRole('heading',{name:'E05 serious committee',exact:true}).waitFor()
 await Promise.all([chair.reload(),secretary.reload(),outsider.reload()])
 await Promise.all([chair.goto(url+'/#/committees'),secretary.goto(url+'/#/committees'),outsider.goto(url+'/#/committees')])
 const serious=p=>p.locator('section').filter({has:p.getByRole('heading',{name:'E05 serious committee',exact:true})}).first()
 const seriousBtn=(p,name)=>serious(p).getByRole('button',{name,exact:true})
 await seriousBtn(secretary,'+ Schedule meeting').click()
 await secretary.getByLabel('Venue',{exact:true}).fill('E05 proceedings room')
 await btn(secretary,'Schedule and invite').click()
 await serious(secretary).getByText(/E05 proceedings room/).waitFor()
 await serious(chair).getByText(/E05 proceedings room/).waitFor()
 const save=async(p)=>{await btn(p,'Save proceedings').click();await p.getByRole('button',{name:'Save proceedings',exact:true}).waitFor({state:'hidden'})}
 const reason=async(p,value)=>p.getByLabel('Reason / official reference',{exact:true}).fill(value)
 for(const n of ['A-1','A-2','A-3']){
  await seriousBtn(secretary,'Add agenda case').click()
  const choices=secretary.getByLabel('Issued para',{exact:true})
  assert.equal(await choices.locator('option[value="e05-B-1"]').count(),0)
  await choices.selectOption('e05-'+n)
  await secretary.getByLabel('Reviewer recommendation',{exact:true}).fill('Review '+n)
  await reason(secretary,'Agenda entry '+n)
  await save(secretary)
 }
 assert.equal(await serious(chair).getByText(/Fixture A-1/).count(),0)
 assert.equal(await outsider.getByText(/E05 serious committee/).count(),0)
 await seriousBtn(secretary,'Publish agenda').click();await reason(secretary,'AGENDA-E05');await save(secretary)
 await serious(chair).getByText(/A-1 · II\(A\) · Fixture A-1/).waitFor()
 await seriousBtn(secretary,'Record attendance').click()
 await secretary.getByRole('checkbox',{name:'E04 Chair',exact:true}).check()
 await secretary.getByRole('checkbox',{name:'E04 Secretary',exact:true}).check()
 await secretary.getByLabel('Offline proceedings reference (if applicable)',{exact:true}).fill('MEETING-E05')
 await save(secretary)
 for(const [n,decision] of [['A-1','Dispose'],['A-2','Defer'],['A-3','Further evidence']]){
  const card=serious(secretary).locator('.card').filter({has:secretary.getByText(n+' · II(A) · Fixture '+n,{exact:true})}).last()
  await card.getByRole('button',{name:'Record case decision',exact:true}).click()
  await secretary.getByLabel('Decision',{exact:true}).selectOption(decision)
  await secretary.getByLabel('Action owner',{exact:true}).fill('Fixture office')
  await secretary.getByLabel('Recorded voting outcome / reference',{exact:true}).fill('VOTE-'+n)
  await reason(secretary,'Decision on '+n)
  await save(secretary)
 }
 await seriousBtn(secretary,'Submit minutes').click();await reason(secretary,'MINUTES-E05');await save(secretary)
 await seriousBtn(chair,'Confirm minutes').click();await reason(chair,'CHAIR-E05');await save(chair)
 await serious(chair).getByText('Minutes v1 · Confirmed',{exact:true}).waitFor()
 const download=chair.waitForEvent('download')
 await serious(chair).locator('.card').filter({has:chair.getByText('Minutes v1 · Confirmed',{exact:true})}).last().getByRole('button',{name:'Excel',exact:true}).click()
 assert.match((await download).suggestedFilename(),/minutes-v1\.xlsx$/)
 const record=await admin.evaluate(async()=>{const {idb}=await import('/src/lib/db.js');return (await idb.getAll('committeeMeetings')).find(m=>m.venue==='E05 proceedings room')})
 assert.equal(record.minutesVersions[0].decisions.length,3)
 assert.equal(record.minutesVersions[0].confirmedBy,'e04-chair')
 assert.deepEqual(errors,[])
 console.log('UP-E05: three scoped cases, private draft, published agenda, attendance, independent confirmation and Excel export passed.')
}finally{await browser?.close();server.kill()}

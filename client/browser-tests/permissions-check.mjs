import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {chromium} from 'playwright'
const url='http://127.0.0.1:4181'
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4181','--strictPort'],{stdio:'inherit'})
let browser
try{
 for(let i=0;;i++){try{if((await fetch(url)).ok)break}catch{}if(i>=100)throw Error('Vite failed to start');await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({headless:true})
 const context=await browser.newContext()
 const errors=[]
 const login=async role=>{const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.locator('.role-chip').filter({hasText:role}).click();await page.waitForURL('**/#/dashboard');await page.getByText(/^Signed in as /).waitFor();return page}
 const roleNames={admin:'System Administrator',director:'Audit Director',cao:'Chief Audit Officer',senior:'Senior Audit Officer',junior:'Junior Audit Officer',coordinator:'Department Coordinator'}
 const pages={}
 const routes=[
 ['/departments','Departments & Offices'],['/department/unknown','Department not found'],['/department/unknown/study','Department not found'],
 ['/planning','Audit Planning',['admin','director','cao','senior']],['/audits','Audits'],['/audit/unknown','Audit not found'],['/findings','Findings'],['/objections','Audit Objection Register'],
 ['/compliance','Compliances'],['/analytics','Analytics',['admin','director','cao','senior']],['/reports','Audit Reports'],
 ['/documents','Document Repository'],['/notices','Notices & Circulars'],['/notices/unknown','Notice unavailable'],['/messages','Messages'],
 ['/teams','Audit Teams',['admin','director','cao']],['/users','Users & Roles',['admin']],['/activity','Activity Log',['admin','director']],['/settings','Settings',['admin']],['/profile','My Profile'],['/guide','Project Guide']]
 const navPaths=new Set(['/departments','/audits','/findings','/compliance','/analytics','/reports','/documents','/notices','/messages','/teams','/users','/activity','/settings','/guide'])
 for(const [role,name] of Object.entries(roleNames)){
  const page=pages[role]=await login(name)
  assert.equal(await page.locator('.sidebar-nav a[href="#/dashboard"]').count(),1)
  for(const [path,title,allowedRoles] of routes){
   const allowed=!allowedRoles||allowedRoles.includes(role)
   if(navPaths.has(path))assert.equal(await page.locator('.sidebar-nav a[href="#'+path+'"]').count(),allowed?1:0,role+' sidebar '+path)
   await page.goto(url+'/#'+path)
   const expected=allowed?(role==='junior'&&path==='/compliance'?'Communication Log':title):'Access denied'
   const content=page.locator('.page-content')
   // Analytics title is "Analytics". Match a heading or explicit empty state.
   if(expected==='Analytics')await content.getByRole('heading',{name:/Analytics/}).first().waitFor()
   else await content.getByText(expected,{exact:true}).first().waitFor()
   if(path==='/objections'&&allowed){assert.equal(await page.locator('.sidebar-nav a[href="#/objections"]').count(),0);assert.equal(await page.locator('.sidebar-nav a[href="#/findings"].active').count(),1)}
   if(role==='junior'&&path==='/compliance')assert.equal(await content.getByText('Total Observations',{exact:true}).count(),0)
  }
 }
 const senior=pages.senior,admin=pages.admin
 await admin.goto(url+'/#/users?tab=roles')
 await admin.locator('[data-demo-role="admin"]').click()
 await admin.getByText('Full access',{exact:true}).waitFor()
 const grants=admin.locator('[data-demo-permission] input')
 assert.ok(await grants.count()>40)
 assert.equal(await admin.locator('[data-demo-permission] input:not(:checked)').count(),0)
 assert.equal(await admin.locator('[data-demo-permission] input:not(:disabled)').count(),0)
 await admin.goto(url+'/#/rules')
 await admin.getByRole('button',{name:'+ Register reference',exact:true}).waitFor()
 await admin.goto(url+'/#/returns')
 await admin.getByRole('button',{name:'+ Configure period',exact:true}).waitFor()
 await admin.goto(url+'/#/committees')
 await admin.getByRole('heading',{name:'Audit Committees',exact:true}).waitFor()
 await senior.goto(url+'/#/department/d_hfw/study')
 await senior.getByRole('button',{name:'+ New process study',exact:true}).click()
 await senior.getByLabel('Process name',{exact:true}).fill('Revoked role study must not persist')
 await admin.goto(url+'/#/users?tab=roles')
 await admin.locator('[data-demo-role="senior"]').click()
 const toggle=admin.locator('[data-demo-permission="audit.execute"] input')
 assert.equal(await toggle.isChecked(),true)
 await admin.locator('[data-demo-permission="audit.execute"] label.switch').click()
 await admin.getByText(/Permission revoked/).waitFor()
 assert.equal(await toggle.isChecked(),false)
 await senior.getByRole('button',{name:'Save draft',exact:true}).click()
 await senior.getByText('You do not have permission for this action.',{exact:true}).waitFor()
 const stored=await senior.evaluate(async()=>{const {default:idb}=await import('/src/lib/db.js');return (await idb.get('departments','d_hfw')).systemStudies||[]})
 assert.ok(!stored.some(s=>s.process==='Revoked role study must not persist'))
 await admin.locator('[data-demo-permission="audit.execute"] label.switch').click()
 await admin.getByText(/Permission granted/).waitFor()
 assert.equal(await toggle.isChecked(),true)
 await senior.getByRole('button',{name:'Save draft',exact:true}).click()
 await senior.getByText('System study updated',{exact:true}).waitFor()
 assert.deepEqual(errors,[])
 console.log('UP-A01 six-role route/sidebar matrix and live cross-tab revocation passed.')
}finally{await browser?.close();server.kill()}

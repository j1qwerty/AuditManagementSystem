import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright'
const url='http://127.0.0.1:4197',server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4197','--strictPort'],{stdio:'inherit'})
let browser
function unpack(buf,binary=false){
 const files={};let offset=0
 while(buf.readUInt32LE(offset)===0x04034b50){
  assert.equal(buf.readUInt16LE(offset+8),0)
  const len=buf.readUInt32LE(offset+18),n=buf.readUInt16LE(offset+26),extra=buf.readUInt16LE(offset+28),name=buf.subarray(offset+30,offset+30+n).toString()
  const start=offset+30+n+extra;files[name]=binary?buf.subarray(start,start+len):buf.subarray(start,start+len).toString('utf8');offset=start+len
 }
 assert.equal(buf.readUInt32LE(offset),0x02014b50)
 return files
}
try{
 for(let i=0;;i++){try{if((await fetch(url)).ok)break}catch{}if(i>=100)throw Error('Vite failed to start');await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({headless:true})
 const page=await browser.newPage({acceptDownloads:true,viewport:{width:1440,height:900}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(url)
 await page.locator('.role-chip').filter({hasText:'System Administrator'}).click()
 await page.waitForURL('**/#/dashboard')
 await page.getByText(/Signed in as/).waitFor()
 await page.goto(url+'/#/audit/a16')
 await page.getByRole('button',{name:'Generate audit documents',exact:true}).click()
 await page.getByText('Historical closure: original closure snapshot unavailable.',{exact:false}).waitFor()
 const getAudit=()=>page.evaluate(async()=>{const {idb}=await import('/src/lib/db.js');return idb.get('audits','a16')})
 const before=await getAudit()
 await page.getByLabel('Language',{exact:true}).selectOption('both')
 await page.getByRole('button',{name:'Preview document content',exact:true}).click()
 await page.getByRole('heading',{name:'लेखा परीक्षा पूर्णता प्रतिवेदन / Audit Completion Report'}).waitFor()
 const downloaded=page.waitForEvent('download')
 await page.getByRole('button',{name:'Download Word (.docx)',exact:true}).click()
 const download=await downloaded
 assert.match(download.suggestedFilename(),/\.docx$/)
 const parts=unpack(await readFile(await download.path()))
 const xml=parts['word/document.xml']
 assert.match(xml,/लेखा परीक्षा पूर्णता प्रतिवेदन/)
 assert.match(xml,/Historical closure/)
 assert.match(xml,/Police Modernisation Fund Utilisation/)
 assert.doesNotMatch(xml,/Swachh Bharat Mission/)
 assert.match(xml,/<w:tbl>/)
 assert.match(parts['word/styles.xml'],/w:cs="Mangal"/)
 assert.deepEqual(await getAudit(),before,'Export must not mutate the closed audit')
 const zipWait=page.waitForEvent('download')
 await page.getByRole('button',{name:'Download all paperwork (.zip)',exact:true}).click()
 const zip=await zipWait
 assert.match(zip.suggestedFilename(),/\.zip$/)
 const entries=unpack(await readFile(await zip.path()),true)
 assert.ok(Object.keys(entries).length>=2)
 assert.ok(Object.keys(entries).every(name=>name.endsWith('.docx')))
 for(const bytes of Object.values(entries)){const p=unpack(bytes);assert.match(p['word/document.xml'],/Police Modernisation Fund Utilisation/);assert.doesNotMatch(p['word/document.xml'],/Swachh Bharat Mission/)}
 assert.deepEqual(await getAudit(),before,'Bundle must not mutate closure records')
 await page.getByLabel('Document type',{exact:true}).selectOption('recovery')
 await page.getByLabel('Data source',{exact:true}).selectOption('latest')
 await page.getByRole('button',{name:'Preview document content',exact:true}).click()
 await page.getByText('Source: latest recorded follow-up, not original closure',{exact:false}).waitFor()
 await page.goto(url+'/#/audit/a1?tab=reports')
 await page.getByText('Completion paperwork becomes available after authorized audit closure.').waitFor()
 assert.equal(await page.getByRole('button',{name:'Download Word (.docx)',exact:true}).count(),0)
 await page.goto(url+'/#/reports?tab=generate&audit=a16')
 await page.getByRole('heading',{name:'Generate Report',exact:true}).waitFor()
 assert.equal(await page.locator('.modal select').first().inputValue(),'a16','Selected audit is prefilled from task/Reports link')
 assert.deepEqual(errors,[])
 console.log('Audit paperwork: closed audit, bilingual editable OOXML, historical source, scoped data, current follow-up, active audit guard and no mutation passed.')
}finally{await browser?.close();server.kill()}

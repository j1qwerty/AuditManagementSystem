import test from 'node:test'
import assert from 'node:assert/strict'
import {buildReportWorkbook,reportSheets} from '../src/lib/reportWorkbook.js'
import {execFileSync} from 'node:child_process'
const now='2026-12-02T09:00:00Z'
const report={id:'r1',title:'Report & <test>',auditId:'a1',departmentId:'d1',templateId:'t1',status:'Draft',version:2,history:[{action:'Draft generated',by:'Auditor',date:now,notes:'=1+1'}]}
const data={audits:[{id:'a1',code:'0012',title:'Audit',departmentId:'d1',checklist:[{category:'Cash',item:'Verify ledger',status:'Done'}],allocatedBudget:1234},{id:'a2',code:'SECRET',departmentId:'d2'}],departments:[{id:'d1',name:'Health'},{id:'d2',name:'Other'}],templates:[{id:'t1',sections:['Findings & Analysis','Compliance Summary','Plan Overview']}],findings:[{auditId:'a1',departmentId:'d1',title:'=1+1',paraReference:'0012',amountInvolved:12500.5,recoveries:[{amount:2500.25,reference:'REC-1',at:now,note:'Recorded'}],responses:[{by:'Officer',date:now,text:'Reply'}]},{auditId:'a2',departmentId:'d2',title:'Secret',amountInvolved:999}],observations:[{auditId:'a1',departmentId:'d1',title:'Observation',status:'Open',dueDate:'2026-12-01',departmentResponses:[{text:'Action taken',at:now}]}]}
test('structured tabs, audit scope, totals, recovery dates and frozen issue data',()=>{
 const sheets=reportSheets(report,data,{role:'admin'},now)
 const get=name=>sheets.find(s=>s.name===name)
 assert.deepEqual(sheets.map(s=>s.name),['Summary','Findings','Recoveries','Department Responses','Compliance','Compliance Responses','Checklist','Audit Plan','Department Coverage','Resource Allocation','Workflow History'])
 assert.equal(get('Findings').rows.length,1)
 assert.equal(get('Findings').rows[0][5],12500.5)
 assert.equal(get('Recoveries').rows[0][4],now)
 assert.equal(get('Compliance').rows[0][5],1)
 assert.equal(get('Audit Plan').rows.length,1)
 assert.deepEqual(get('Summary').rows.find(r=>r[0]==='Recorded recovery (INR)')[1],{money:2500.25})
 const final={...report,status:'Final',snapshot:{version:1,renderedAt:now,inputs:structuredClone(data)}}
 const mutated=structuredClone(data);mutated.findings[0].amountInvolved=7
 assert.equal(reportSheets(final,mutated,{role:'admin'},'2027-01-01').find(s=>s.name==='Findings').rows[0][5],12500.5)
 assert.equal(reportSheets({...report,status:'Final'},data,{},now)[0].rows.find(r=>r[0]==='Data source')[1],'Legacy final — current data, original issue not retained')
})
test('valid XLSX package with named tabs, numeric amounts, literal user strings, and formatting',async()=>{
 const bytes=Buffer.from(await buildReportWorkbook(report,data,{role:'admin'},now).arrayBuffer())
 const raw=bytes.toString('utf8')
 assert.match(raw,/<sheet name="Findings" sheetId="2"/)
 assert.match(raw,/<c r="F5" s="8"><v>12500.5<\/v><\/c>/)
 assert.match(raw,/<c r="A5" s="4" t="inlineStr"><is><t xml:space="preserve">0012<\/t>/)
 assert.match(raw,/<t xml:space="preserve">=1\+1<\/t>/)
 assert.match(raw,/ySplit="4"/)
 assert.match(raw,/<autoFilter ref="A4:J5"/)
 assert.match(raw,/<mergeCell ref="A1:J1"/)
 assert.ok(!raw.includes('<f>'))
 assert.ok(!raw.includes('SECRET'))
 const py="import sys,io,zipfile,xml.etree.ElementTree as E\nz=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))\nassert z.testzip() is None\nfor n in z.namelist():\n if n.endswith(('.xml','.rels')): E.fromstring(z.read(n))\nassert 'xl/worksheets/sheet11.xml' in z.namelist()"
 execFileSync('python3',['-c',py],{input:bytes})
})

test('summary excludes presentation metadata, duplicate title and empty fields while retaining zero totals',()=>{
 const draft=reportSheets({...report,templateName:'Internal template'}, {...data,templates:[{...data.templates[0],footer:'Internal footer'}]}, {role:'admin'},now)[0]
 const labels=draft.rows.map(r=>r[0])
 for(const label of ['Footer','Template sections','Report template','Report ID','Report title','Approved by','Issued by','Issued (UTC)','Data source'])assert.ok(!labels.includes(label),label)
 assert.equal(draft.title,report.title)
 assert.equal(draft.rows.find(r=>r[0]==='Audit reference')[1],'0012')
 assert.equal(draft.rows.find(r=>r[0]==='Verified compliant')[1],0)
 assert.deepEqual(draft.rows.find(r=>r[0]==='Amount involved (INR)')[1],{money:12500.5})
 const final=reportSheets({...report,status:'Final',issuedBy:'Director',issuedAt:now,snapshot:{version:1,renderedAt:now,inputs:data}},data,{role:'admin'},now)[0]
 assert.equal(final.rows.find(r=>r[0]==='Data source')[1],'Frozen issued snapshot')
 assert.equal(final.rows.find(r=>r[0]==='Issued by')[1],'Director')
 assert.deepEqual(final.rows.find(r=>r[0]==='Issued (UTC)')[1],{date:now})
})

test('auditee projection excludes unrelated departments, checklist and workflow remarks',()=>{
 const final={...report,status:'Final',audience:'auditee',snapshot:{version:1,renderedAt:now,inputs:data}}
 const sheets=reportSheets(final,data,{role:'coordinator'},now)
 assert.ok(!sheets.some(s=>['Checklist','Audit Plan','Department Coverage','Resource Allocation'].includes(s.name)))
 assert.ok(!JSON.stringify(sheets).includes('SECRET'))
 assert.ok(!JSON.stringify(sheets.find(s=>s.name==='Workflow History')).includes('=1+1'))
})

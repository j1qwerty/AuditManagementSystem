import test from 'node:test'
import assert from 'node:assert/strict'
import { escapeHtml, tableHTML, exportWord, printDocument } from '../src/lib/exporters.js'
import { buildReportBody, safeAccent } from '../src/lib/reportBody.js'

const value = 'Research & Review <draft>'
const escaped = 'Research &amp; Review &lt;draft&gt;'

test('I09: tables escape headings and cells without losing zero', () => {
  assert.equal(tableHTML([value], [[value, 0, null]]), '<table><thead><tr><th>'+escaped+'</th></tr></thead><tbody><tr><td>'+escaped+'</td><td>0</td><td></td></tr></tbody></table>')
  assert.equal(escapeHtml('"\'&<>'), '&quot;&#39;&amp;&lt;&gt;')
})
test('I09: report body escapes titles, response text, headings and footer', () => {
  const malicious = '<img src=x onerror=alert(1)>'
  const data = {
    audits: [{id:'a', code:value, title:value, objectives:malicious, scope:value, fiscalYear:value, checklist:[]}],
    departments: [{id:'d',name:value}],
    templates: [{id:'t',accent:'red; background:url(https://example.test)',showTOC:true,footer:value,sections:['Header & Audit Reference','Objectives & Scope','Department Responses','Recommendations',value,'toString']}],
    findings:[{auditId:'a',title:value,category:value,responses:[{by:value,text:malicious}]}],
    observations:[]
  }
  const html = buildReportBody({auditId:'a',departmentId:'d',templateId:'t',title:value,status:value,version:1,generatedByName:value}, data, {name:value})
  assert.ok(html.includes('<h1 style="color:#8b53ac;margin:0">'+escaped+'</h1>'))
  assert.ok(html.includes('<b>'+escaped+'</b><br/>'))
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'))
  assert.ok(!html.includes('<img'))
  assert.ok(!html.includes('background:url'))
  assert.ok(!html.includes('&amp;amp;'))
  assert.ok(!html.includes('function toString'))
  assert.equal(safeAccent('#036dc9'), '#036dc9')
})
test('I09: Word and print document titles are literal text', async () => {
  const originalDocument=globalThis.document, originalWindow=globalThis.window
  const originalCreate=URL.createObjectURL, originalRevoke=URL.revokeObjectURL, originalTimeout=globalThis.setTimeout
  let blob, printed
  try {
    URL.createObjectURL = value => {blob=value;return 'blob:fixture'}
    URL.revokeObjectURL = () => {}
    globalThis.setTimeout = callback => {callback();return 0}
    globalThis.document = {createElement:()=>({click(){}}),body:{appendChild(){},removeChild(){}}}
    globalThis.window = {open:()=>({document:{write(html){printed=html},close(){}}})}
    exportWord('fixture', value, '<p>'+escaped+'</p>')
    printDocument(value, '<p>'+escaped+'</p>')
    assert.ok((await blob.text()).includes('<title>'+escaped+'</title>'))
    assert.ok(printed.includes('<title>'+escaped+'</title>'))
  } finally {
    globalThis.document=originalDocument;globalThis.window=originalWindow
    URL.createObjectURL=originalCreate;URL.revokeObjectURL=originalRevoke;globalThis.setTimeout=originalTimeout
  }
})

test('IMP-07: official inspection uses frozen Part I and para narratives, without invented financial findings',()=>{
 const data={audits:[{id:'a',departmentId:'d',code:'AUD-A',unitName:'Office',objectives:'Audit objectives'}],departments:[{id:'d',name:'Department'}],templates:[{id:'t',sections:[]}],findings:[{id:'f',auditId:'a',departmentId:'d',part:'II(A)',officialNumber:'A-1',title:'Frozen finding',description:'Voucher <missing>',ruleReference:'Rule 12',amountInvolved:500,recommendation:'Furnish voucher'},{id:'b',auditId:'a',departmentId:'d',part:'II(B)',officialNumber:'B-1',title:'Second para',description:'Register unavailable'},{id:'x',auditId:'other',departmentId:'d',title:'OTHER AUDIT'}],observations:[]}
 const r={id:'r',officialInspection:true,auditId:'a',departmentId:'d',templateId:'t',title:'Inspection',status:'Final',version:1,issuedAt:'2026-01-01',inspection:{authority:'Order 1',period:'FY',officeDDO:'DDO',methodology:'Sampling',scope:'Vouchers',limitations:'None',annexures:'Annexure 1',previousObjections:'Prior reply awaited'},snapshot:{version:1,scopeVersion:2,inputs:JSON.parse(JSON.stringify(data))}}
 data.findings[0].title='CHANGED LIVE'
 const html=buildReportBody(r,data,{role:'coordinator',name:'Officer'})
 for(const t of ['Part I','Part II(A)','Part II(B)','Frozen finding','Voucher &lt;missing&gt;','Rule 12','500.00','Furnish voucher','Prior reply awaited','Annexure 1','Issued snapshot'])assert.ok(html.includes(t),t)
 assert.doesNotMatch(html,/CHANGED LIVE|OTHER AUDIT|<missing>|₹500 loss/)
 assert.match(html,/Amount involved \(INR\).*Not recorded/)
})

test('seeded summary and header sections render actual audit context',()=>{
 const data={audits:[{id:'a',departmentId:'d',code:'AUD-1',title:'Sample audit',riskScore:72}],departments:[{id:'d',name:'Department'}],templates:[{id:'t',sections:['Header','Key Findings Summary','Risk Rating']}],findings:[{id:'f',auditId:'a',departmentId:'d',title:'Recorded finding',severity:'High',amountInvolved:500}],observations:[]}
 const html=buildReportBody({auditId:'a',departmentId:'d',templateId:'t',title:'Summary',status:'Draft',version:1},data,{name:'Officer'})
 for(const value of ['Sample audit','Recorded finding','High','72','500'])assert.ok(html.includes(value),value)
 assert.doesNotMatch(html,/Legacy section/)
})

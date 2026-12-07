import test from 'node:test'
import assert from 'node:assert/strict'
import { buildCSV, normalizeExportRows, buildXLSX, csvEscape } from '../src/lib/exporters.js'

test('A03: array rows retain positional values and objects use stable keys',()=>{
  assert.equal(buildCSV([['Department',42,'Active']],['Name','Staff','Status']),'\ufeffName,Staff,Status\r\nDepartment,42,Active')
  assert.equal(buildCSV([{b:2,a:'first'},{a:'next',b:0,c:'ignored'}],['a','b']),'\ufeffa,b\r\nfirst,2\r\nnext,0')
  assert.deepEqual(normalizeExportRows([{a:1,b:2},{b:3,a:4}],['a','b']).body,[[1,2],[4,3]])
})
test('A03: quotes commas carriage returns and line feeds are escaped',()=>{
  assert.equal(buildCSV([['a,"b"\r\nc',0]],['Title','Amount']),'\ufeffTitle,Amount\r\n"a,""b""\r\nc",0')
  assert.equal(csvEscape('line\rbreak'),'"line\rbreak"')
})
test('newc-A07: formula-looking strings are escaped while typed numbers remain numbers',()=>{
  for(const value of ['=1+1','+2+3','-1+2','@SUM(1)','  =1+1','\t=1+1','\uFEFF=1+1']) assert.ok(csvEscape(value).startsWith("'"))
  assert.equal(csvEscape(-42),'-42')
  assert.equal(csvEscape(0),'0')
})
test('A03/newc-A07: xlsx emits typed numbers and literal text rather than formulas',async()=>{
  const {heads,body}=normalizeExportRows([{name:'=1+1',amount:-42,code:'0012',zero:0}],['name','amount','code','zero'])
  const xml=Buffer.from(await buildXLSX('Fixture',heads,body).arrayBuffer()).toString('utf8')
  assert.match(xml,/<c r="A2" t="inlineStr"><is><t xml:space="preserve">=1\+1<\/t>/)
  assert.match(xml,/<c r="B2"><v>-42<\/v><\/c>/)
  assert.match(xml,/<c r="C2" t="inlineStr"><is><t xml:space="preserve">0012<\/t>/)
  assert.match(xml,/<c r="D2"><v>0<\/v><\/c>/)
  assert.ok(!xml.includes('<f>'))
})

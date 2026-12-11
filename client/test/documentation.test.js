import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PAGES, FLOWS, GUIDE_ROLES } from '../src/lib/guideContent.js'
import { generateGuide, generateScenarios } from '../scripts/docx-documents.mjs'
const read=(p)=>readFileSync(new URL(p,import.meta.url))
test('V-0.3 scenario document covers all declared routes and has valid sequential step tables',()=>{
  const source=read('../../docs/workflow_test_scenarios/Audit_Management_System_Test_Scenarios_V0.3.md').toString('utf8')
  const blocks=source.split(/\n(?=## )/).filter(x=>/^## S\d+ \|/.test(x))
  assert.equal(blocks.length,25)
  let count=0
  for(const [i,b] of blocks.entries()){
    assert.ok(b.startsWith('## S'+String(i+1).padStart(2,'0')+' |'))
    const rows=b.split('\n').filter(l=>/^\| \d+ \|/.test(l))
    assert.ok(rows.length>=3)
    rows.forEach((r,j)=>{const cells=r.trim().slice(1,-1).split(' | ').map(s=>s.trim());assert.equal(cells.length,6);assert.equal(cells[0],String(j+1));assert.ok(cells.every(Boolean))})
    count+=rows.length
    assert.match(b,/Expected:/)
    assert.match(b,/Sources:/)
  }
  assert.equal(count,116)
  const appendix=source.split('## Appendix |')[1]
  for(const m of read('../src/App.jsx').toString('utf8').matchAll(/\bpath:\s*'([^']+)'/g))assert.ok(appendix.includes(m[1]),'Missing route '+m[1])
  assert.deepEqual(Buffer.from(generateScenarios(source)),read('../../docs/workflow_test_scenarios/Audit_Management_System_Test_Scenarios_V0.3.docx'))
})
test('both Word guides and Markdown guide are regenerated from the in-app guide content',()=>{
  const guide=generateGuide(PAGES,FLOWS,GUIDE_ROLES)
  assert.deepEqual(Buffer.from(guide.bytes),read('../../docs/Guide.docx'))
  assert.deepEqual(Buffer.from(guide.bytes),read('../Guide.docx'))
  assert.equal(guide.md,read('../GUIDE.md').toString('utf8'))
})

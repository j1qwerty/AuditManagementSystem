import test from 'node:test'
import assert from 'node:assert/strict'
import { PAGES, FLOWS } from '../src/lib/guideContent.js'
import { DEMOS, DEMO_ORDER } from '../src/lib/demoSteps.js'
test('every actionable written workflow has exactly one executable demo in the same order',()=>{
 assert.equal(new Set(DEMO_ORDER).size,DEMO_ORDER.length)
 assert.deepEqual(FLOWS.filter(f=>f.id!=='orient').map(f=>f.id),DEMO_ORDER)
 assert.deepEqual(Object.keys(DEMOS),DEMO_ORDER)
 for(const flow of FLOWS){assert.ok(flow.steps.length);assert.ok(flow.roles.length)}
 for(const id of DEMO_ORDER){assert.ok(DEMOS[id]().length,id)}
 assert.ok(PAGES.some(g=>g.items.some(i=>i.name==='Project Guide and demos')))
})

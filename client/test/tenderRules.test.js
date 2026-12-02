import test from 'node:test'
import assert from 'node:assert/strict'
import { auditMode, recordMetadata, FINDING_CATEGORIES, PARA_EXAMPLES } from '../src/lib/tenderRules.js'
test('audit method is optional for legacy records and independent of audit type',()=>{
  assert.equal(auditMode(undefined),''); assert.equal(auditMode('Pre-audit'),'Pre-audit'); assert.equal(auditMode('Post-audit'),'Post-audit'); assert.throws(()=>auditMode('Financial'))
})
test('record references are normalized and invalid dates rejected',()=>{
  assert.deepEqual(recordMetadata({recordReference:' F-1 ',physicalReference:' Rack 2 ',retentionUntil:'2030-01-01',permanentRetention:true}),{recordReference:'F-1',physicalReference:'Rack 2',retentionUntil:'2030-01-01',permanentRetention:true})
  assert.throws(()=>recordMetadata({retentionUntil:'2026-02-30'}))
  assert.equal(recordMetadata({}).permanentRetention,false)
})
test('objection examples use available categories',()=>{for(const key of Object.keys(PARA_EXAMPLES))assert.ok(FINDING_CATEGORIES.includes(key))})

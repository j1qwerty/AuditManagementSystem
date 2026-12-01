import test from 'node:test'
import assert from 'node:assert/strict'
import { detectAnomalies } from '../src/lib/ai.js'

test('same vendor and amount seven days apart flag both transactions', () => {
  const transactions = [
    { id: 'a', departmentId: 'd1', vendor: 'Fixture vendor', amount: 12345, date: '2026-01-01' },
    { id: 'b', departmentId: 'd1', vendor: 'Fixture vendor', amount: 12345, date: '2026-01-08' }
  ]
  const flags = detectAnomalies(transactions)
  assert.deepEqual(flags.map(flag => flag.txn.id).sort(), ['a', 'b'])
  for (const flag of flags) {
    assert.equal(flag.score, 35)
    assert.match(flag.reasons.join(' '), /Duplicate payment/)
  }
})

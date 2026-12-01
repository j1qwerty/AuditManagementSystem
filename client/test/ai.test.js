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

const duplicateReason = 'Duplicate payment: same vendor and amount within 7 days'
const duplicateTxn = (id, day) => ({ id, departmentId: 'd1', vendor: 'Fixture vendor', amount: 12345, date: `2026-01-${String(day).padStart(2, '0')}` })
const duplicates = rows => detectAnomalies(rows).filter(flag => flag.reasons.includes(duplicateReason)).map(flag => [flag.txn.id, flag.score]).sort()

test('later qualifying duplicate pair is not hidden by an earlier isolated payment', () => {
  const rows = [duplicateTxn('a', 1), duplicateTxn('b', 20), duplicateTxn('c', 21)]
  const expected = [['b', 35], ['c', 35]]
  assert.deepEqual(duplicates(rows), expected)
  assert.deepEqual(duplicates([rows[2], rows[0], rows[1]]), expected)
})

test('eight days apart is outside the duplicate window', () => {
  assert.deepEqual(duplicates([duplicateTxn('a', 1), duplicateTxn('b', 9)]), [])
})

test('all qualifying pairs contribute under the existing per-pair scoring behavior', () => {
  const rows = [duplicateTxn('a', 1), duplicateTxn('b', 3), duplicateTxn('c', 7)]
  assert.deepEqual(duplicates(rows), [['a', 70], ['b', 70], ['c', 70]])
  assert.deepEqual(duplicates(rows.slice().reverse()), [['a', 70], ['b', 70], ['c', 70]])
})

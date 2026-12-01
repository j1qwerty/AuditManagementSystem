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

const concentrationFlags = (rows, departmentId) => detectAnomalies(rows, departmentId)
  .filter(flag => flag.reasons.some(reason => reason.startsWith('Vendor concentration:')))
  .map(flag => flag.txn.id).sort()
const payment = (id, departmentId, vendor, amount) => ({ id, departmentId, vendor, amount, date: '2026-01-05' })

test('concentration flags stay in the qualifying department', () => {
  const rows = [payment('a', 'A', 'Shared', 20000001), payment('b', 'B', 'Shared', 123)]
  assert.deepEqual(concentrationFlags(rows), ['a'])
  assert.deepEqual(concentrationFlags(rows, 'A'), ['a'])
  assert.deepEqual(concentrationFlags(rows, 'B'), [])
})

test('concentration requires above 40 percent and at least 2 crore of department spend', () => {
  const rows = [
    payment('a1', 'A', 'Exactly', 8000000), payment('a2', 'A', 'Above', 9000000), payment('a3', 'A', 'Other', 3000000),
    payment('b1', 'B', 'Above', 19999999)
  ]
  assert.deepEqual(concentrationFlags(rows), ['a2'])
  assert.deepEqual(concentrationFlags(rows), [...concentrationFlags(rows, 'A'), ...concentrationFlags(rows, 'B')].sort())
})

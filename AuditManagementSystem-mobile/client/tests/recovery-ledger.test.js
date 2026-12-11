import test from 'node:test'
import assert from 'node:assert/strict'
import {paise,recoveryTotals} from '../src/lib/recoveryRules.js'
test('recovery uses paise, verifies only accepted receipts and subtracts adjustments/reversals',()=>{assert.equal(paise('60.01'),6001);assert.throws(()=>paise('1.001'));const f={confirmedRecoverablePaise:6000,recoveryLedger:[{id:'a',kind:'Receipt',state:'Verified',amountPaise:2000},{id:'b',kind:'Receipt',state:'Verified',amountPaise:2000},{kind:'Receipt',state:'Pending',amountPaise:1000}]};assert.deepEqual(recoveryTotals(f),{confirmed:6000,verified:4000,pending:1000,adjusted:0,balance:2000});f.recoveryLedger.push({kind:'Reversal',reverses:'a'},{kind:'Adjustment',amountPaise:500});assert.equal(recoveryTotals(f).balance,3500)})

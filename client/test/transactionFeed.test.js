import test from 'node:test'
import assert from 'node:assert/strict'
import {parseTransactionFeed,prepareTransactionFeed} from '../src/lib/transactionFeed.js'
const rows={departments:[{id:'d',code:'HFW',status:'Active'}],transactions:[]}
const valid={departmentCode:'HFW',refNo:'P-1',vendor:'Example',amount:100,date:'2026-11-10'}
test('local import validates and normalizes feed rows',()=>{
 const input=parseTransactionFeed(JSON.stringify([valid]))
 const result=prepareTransactionFeed(input,rows,['a'],'2026-11-12')
 assert.equal(result[0].departmentId,'d');assert.equal(result[0].source,'Local file import');assert.equal(result[0].anomalyReview.status,'Pending review')
})
test('local feed rejects invalid, duplicate, missing or unknown references',()=>{
 assert.throws(()=>parseTransactionFeed('[]'))
 for(const patch of [{amount:'100'},{amount:0},{amount:0.001},{departmentCode:'unknown'},{date:'2026-02-30'},{refNo:''}])assert.throws(()=>prepareTransactionFeed([{...valid,...patch}],rows,['a'],'now'))
 assert.throws(()=>prepareTransactionFeed([valid,{...valid,refNo:'p-1'}],rows,['a','b'],'now'),/Duplicate/)
 assert.throws(()=>prepareTransactionFeed([valid],{...rows,transactions:[{id:'old',departmentId:'d',refNo:'P-1'}]},['a'],'now'),/Duplicate/)
})

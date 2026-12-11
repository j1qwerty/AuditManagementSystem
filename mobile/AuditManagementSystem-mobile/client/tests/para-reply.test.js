import test from 'node:test'
import assert from 'node:assert/strict'
import {replyCommand,linkedParaProjection} from '../src/lib/replyRules.js'
test('linked corrective action reflects canonical para rather than duplicate status',()=>{const o={id:'o',findingId:'f',status:'Resolved'},f={id:'f',lifecycleVersion:1,status:'Open',complianceStatus:'Non-Compliant',dueDate:'2026-01-01'};assert.equal(linkedParaProjection(o,[f]).status,'Open');assert.equal(linkedParaProjection(o,[{...f,status:'Disposed'}]).status,'Resolved');assert.equal(linkedParaProjection(o,[]),o);assert.throws(()=>replyCommand(f,{}, {audits:[]},{id:'u'}))})

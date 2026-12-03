import test from 'node:test'
import assert from 'node:assert/strict'
import {partOf,assertOfficialNumbers,draftParaFields,assertParaEdit} from '../src/lib/officialParaRules.js'
test('severity never assigns an official part; numbers are unique within a version',()=>{assert.equal(partOf({severity:'Critical'}),'Unclassified');assert.throws(()=>assertOfficialNumbers([{number:'1'},{number:' 1 '}]));assert.doesNotThrow(()=>assertOfficialNumbers([{number:'1'},{number:'2'}]));assert.doesNotThrow(()=>assertOfficialNumbers([{number:'1'}]))})
test('assigned managed draft is private and classified records locked',()=>{assert.throws(()=>draftParaFields({annualPlanId:'p',leadAuditorId:'a'},{id:'b'}));assert.equal(draftParaFields({annualPlanId:'p',leadAuditorId:'a'},{id:'a'}).part,'Unclassified');assert.throws(()=>assertParaEdit({lifecycleVersion:1,issuedAt:'date',raisedBy:'a'},{id:'a'}))})

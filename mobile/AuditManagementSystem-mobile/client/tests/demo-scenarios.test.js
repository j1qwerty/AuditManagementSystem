import test from 'node:test'
import assert from 'node:assert/strict'
import {buildDemoScenarios,planScenarioAdditions} from '../src/lib/demoScenarios.js'
import {canAccess} from '../src/lib/scopeRules.js'
import {officeRecipient} from '../src/lib/requestRules.js'
const now=Date.parse('2026-12-05T10:00:00Z')
test('B04 deterministic additive fixtures and three exact scope denials',()=>{
 const fixtures=buildDemoScenarios('demo123',[],now),rows={...fixtures,rolePermissions:[]}
 assert.equal(fixtures.users.length,11)
 assert.ok(fixtures.users.every(u=>u.demo&&u.email.endsWith('@demo.invalid')&&u.role!=='admin'))
 assert.ok(Object.values(planScenarioAdditions(rows,fixtures)).every(v=>v.length===0))
 const audit=fixtures.audits[0],u=key=>fixtures.users.find(x=>x.email==='v03-'+key+'@demo.invalid')
 assert.equal(canAccess(u('lead'),'view',audit,rows,now),true)
 assert.equal(canAccess(u('other-dept'),'view',audit,rows,now),false)
 assert.equal(canAccess(u('other-office'),'view',audit,rows,now),false)
 assert.equal(officeRecipient(u('other-office'),audit,rows),false)
 assert.equal(fixtures.findings.filter(f=>f.issuedAt).length,2)
})

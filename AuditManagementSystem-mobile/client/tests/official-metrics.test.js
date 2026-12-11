import test from 'node:test'
import assert from 'node:assert/strict'
import {officialMetrics} from '../src/lib/officialMetrics.js'
const asOf='2026-12-05',f={asOf,fy:'2026-27',departmentId:'d',part:'all'},date='2026-11-01T00:00:00Z'
const audit={id:'a',departmentId:'d',fiscalYear:'2026-27',auditeeId:'e',completedAt:date,closedAt:date},para={id:'p',auditId:'a',lifecycleVersion:1,part:'II(A)',issuedAt:date,dueDate:'2026-11-15',dispositionHistory:[{type:'Disposed',at:date},{type:'Reopened',at:'2026-12-01T00:00:00Z'}]}
const data={audits:[audit,{...audit,id:'other',departmentId:'other'}],findings:[para,{...para,id:'legacy',lifecycleVersion:0}],reports:[1,2].map(version=>({id:'r'+version,auditId:'a',status:'Final',officialInspection:true,issuedAt:date})),coverageSnapshots:[]}
test('UP-F03 dated cohort, distinct issue, reopen and unknown denominator',()=>{
 const m=officialMetrics(data,f)
 assert.equal(m.completed.length,1);assert.equal(m.issued.length,1);assert.equal(m.closed.length,1);assert.equal(m.open.length,1);assert.equal(m.disposed.length,0);assert.equal(m.overdue.length,1);assert.equal(m.legacy.length,1);assert.equal(m.coverage.rate,null)
 assert.equal(officialMetrics(data,{...f,departmentId:'other'}).findings.length,0)
 assert.equal(officialMetrics({...data,coverageSnapshots:[{departmentId:'d',fiscalYear:'2026-27',effectiveAt:date,entries:[{id:'e',eligibility:'Eligible'}]}]},f).coverage.rate,100)
})

test('F03 older audits resolve district and division from canonical office',()=>{
 const d={...data,departments:[{id:'d',units:[{id:'u',district:'Lucknow'}]}],audits:[{...audit,unitId:'u'}]}
 const filtered=officialMetrics(d,{...f,districtId:'up-lucknow',divisionId:'up-division-lucknow'})
 assert.equal(filtered.completed.length,1)
 assert.equal(officialMetrics(d,{...f,districtId:'up-kanpur-nagar'}).completed.length,0)
})

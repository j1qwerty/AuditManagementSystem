import test from 'node:test'
import assert from 'node:assert/strict'
import {annualPlanCommand} from '../src/lib/annualPlanRules.js'
const rows={departments:[{id:'d',name:'Dept',units:[{id:'o',name:'Office'}]}],auditees:[{id:'a',departmentId:'d',unitId:'o',fiscalYear:'2026-27',eligibility:'Eligible'},{id:'b',departmentId:'d',unitId:'o',fiscalYear:'2026-27',eligibility:'Eligible'}],audits:[],workspaceMeta:[],users:[],rolePermissions:[]}
const author={id:'cao',name:'Author',role:'cao',status:'Active'},director={id:'dir',name:'Director',role:'director',status:'Active'}
const item={title:'Fixture audit',type:'Financial',auditPeriod:'2025-26',riskRationale:'Risk',riskScore:50,priority:'Medium',startDate:'2026-12-10',duration:10,budgetLakh:0,teamIds:[]}
test('annual programme has independent return and approval, two exact engagements and stale rejection',()=>{
 let p=annualPlanCommand(null,{id:'p',action:'save',revision:0,departmentId:'d',fiscalYear:'2026-27',items:[{...item,id:'i1',auditeeId:'a'},{...item,id:'i2',auditeeId:'b'}]},rows,author).plan
 p=annualPlanCommand(p,{action:'submit',revision:p.revision},rows,author).plan
 assert.throws(()=>annualPlanCommand(p,{action:'approve',revision:p.revision,remarks:'ok'},rows,author),/Independent/)
 p=annualPlanCommand(p,{action:'return',revision:p.revision,remarks:'Revise'},rows,director).plan
 assert.equal(p.status,'Returned')
 p=annualPlanCommand(p,{action:'submit',revision:p.revision},rows,author).plan
 const result=annualPlanCommand(p,{action:'approve',revision:p.revision,remarks:'Approved'},rows,director)
 assert.equal(result.audits.length,2);assert.notEqual(result.audits[0].code,result.audits[1].code)
 assert.equal(result.plan.status,'Approved');assert.throws(()=>annualPlanCommand(result.plan,{action:'approve',revision:p.revision,remarks:'again'},rows,director),/changed/)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {RISK_FACTORS,riskManualCommand,programmeReferences} from '../src/lib/riskManualRules.js'
const a={id:'a',role:'cao',name:'Author',status:'Active'},d={id:'d',role:'director',name:'Reviewer',status:'Active'}
const rows={departments:[{id:'dept'}],auditees:[{id:'e',name:'Office',departmentId:'dept',unitId:'u'}],riskAssessments:[],auditManuals:[],rolePermissions:[],audits:[]}
test('risk versions require independent review and preserve score snapshot',()=>{
 let r=riskManualCommand('risk',null,{action:'save',id:'risk',revision:0,auditeeId:'e',factors:RISK_FACTORS.map(name=>({name,score:60,source:'File'}))},rows,a)
 r=riskManualCommand('risk',r,{action:'submit',revision:r.revision},rows,a)
 assert.throws(()=>riskManualCommand('risk',r,{action:'approve',revision:r.revision,remarks:'yes'},rows,a),/Independent/)
 r=riskManualCommand('risk',r,{action:'approve',revision:r.revision,remarks:'yes'},rows,d)
 rows.riskAssessments=[r]
 const fields={auditeeId:'e',departmentId:'dept',riskScore:60,startDate:'2026-12-01',type:'Financial'}
 assert.equal(programmeReferences({riskAssessmentId:'risk'},rows,fields).riskSnapshot.score,60)
 assert.throws(()=>programmeReferences({riskAssessmentId:'risk'},rows,{...fields,riskScore:90}),/departure/)
 assert.throws(()=>programmeReferences({manualId:'missing'},rows,fields),/approved manual/)
})

test('F03 approved formula weights and immutable assessment snapshot',()=>{
 const at='2026-12-05T10:00:00Z',workspace={...rows,riskAssessments:[],auditManuals:[]};const weights=Object.fromEntries(RISK_FACTORS.map((k,i)=>[k,i===0?100:0]));const cmd={action:'save',id:'m',revision:0,departmentId:'dept',title:'Test formula',reference:'SYN-GO',type:'Any',effectiveFrom:'2026-01-01',checkpointText:'Test',riskWeights:weights}
 assert.throws(()=>riskManualCommand('manual',null,{...cmd,riskWeights:{...weights,[RISK_FACTORS[0]]:99}},workspace,a,at),/100 percent/)
 let m=riskManualCommand('manual',null,cmd,workspace,a,at);m=riskManualCommand('manual',m,{action:'submit',revision:m.revision},workspace,a,at);m=riskManualCommand('manual',m,{action:'approve',revision:m.revision,remarks:'Reviewed'},workspace,d,at);workspace.auditManuals=[m]
 const r=riskManualCommand('risk',null,{action:'save',id:'r',revision:0,auditeeId:'e',formulaManualId:m.id,factors:RISK_FACTORS.map((name,i)=>({name,score:i===0?80:0,source:'File'}))},workspace,a,at)
 assert.equal(r.computed,80);assert.equal(r.formulaSnapshot.reference,'SYN-GO');assert.equal(r.formulaSnapshot.version,1)
 assert.throws(()=>riskManualCommand('risk',null,{action:'save',id:'r2',revision:0,auditeeId:'e',formulaManualId:'missing'},workspace,a,at),/reviewed effective/)
})

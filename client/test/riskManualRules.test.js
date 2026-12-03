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

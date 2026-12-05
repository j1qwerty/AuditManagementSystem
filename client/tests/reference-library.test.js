import test from 'node:test'
import assert from 'node:assert/strict'
import {referenceCommand,referenceVisible,linkReference} from '../src/lib/referenceRules.js'
import {projectReportInputs} from '../src/lib/reportProjection.js'
const now=Date.parse('2026-12-05T10:00:00Z'),actions=['reference.manage','reference.review']
const user=(id,scopeId='d')=>({id,name:id,role:'cao',status:'Active',appointmentMode:'Reviewed',activeAppointmentId:id+'a',appointments:[{id:id+'a',userId:id,roleKey:'cao',side:'audit',scopeKind:'department',scopeId,sourceOrderRef:'GO',startDate:'2026-01-01',status:'Active',actions}]})
const author=user('author'),reviewer=user('reviewer'),outsider=user('outside','other')
const audit={id:'a',departmentId:'d',type:'Financial'},rows={users:[author,reviewer,outsider],rolePermissions:[{role:'cao',actions}],departments:[{id:'d',units:[]},{id:'other',units:[]}],audits:[audit],ruleReferences:[]}
test('F06 unverified, scoped independent review, frozen exact source version',()=>{
 const draft=referenceCommand(null,{action:'save',revision:0,id:'r',departmentId:'d',number:'GO-1',title:'Test rule',issuer:'Synthetic',kind:'Rule',auditType:'Any',orderDate:'2026-01-01',effectiveFrom:'2026-01-01',sourceUrl:'https://example.test/rule',reason:'Test'},rows,author,now)
 assert.equal(draft.status,'Unverified')
 assert.equal(referenceVisible(draft,outsider,rows,now),false)
 assert.throws(()=>linkReference({},draft,audit,'2026-12-05'),/reviewed/)
 const sub=referenceCommand(draft,{action:'submit',revision:1,reason:'Submit'},rows,author,now)
 assert.throws(()=>referenceCommand(sub,{action:'approve',revision:2,reason:'Review',reviewReference:'Ref'},rows,author,now),/Independent/)
 const current=referenceCommand(sub,{action:'approve',revision:2,reason:'Review',reviewReference:'Ref'},rows,reviewer,now)
 const f=linkReference({id:'f',auditId:'a',departmentId:'d'},current,audit,'2026-12-05')
 const report=projectReportInputs({auditId:'a',departmentId:'d'},{...rows,findings:[f]})
 assert.equal(report.findings[0].ruleReferenceSnapshot.version,1)
 assert.equal(report.findings[0].ruleReferenceSnapshot.number,'GO-1')
 assert.equal(referenceVisible({...current,status:'Superseded'},reviewer,rows,now),true)
})

test('F06 approved department source visible to authorized office, not outsiders or drafts',()=>{
 const office={...user('office'),appointments:[{...user('office').appointments[0],scopeKind:'office',scopeId:'o',departmentId:'d'}]}
 const workspace={...rows,departments:[{id:'d',units:[{id:'o'}]},{id:'other',units:[]}]}
 const rule={id:'rule',departmentId:'d',status:'Current',authorId:author.id}
 assert.equal(referenceVisible(rule,office,workspace,now),true)
 assert.equal(referenceVisible({...rule,status:'Unverified'},office,workspace,now),false)
 assert.equal(referenceVisible(rule,outsider,workspace,now),false)
})

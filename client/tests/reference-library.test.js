import test from 'node:test'
import assert from 'node:assert/strict'
import {referenceCommand,referenceVisible,referenceAuthority,referenceScopes,linkReference,referenceApplicable,linkedReferences} from '../src/lib/referenceRules.js'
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

test('IMP-15 historical source applicability and multiple exact clause references',()=>{
 const old={id:'old',familyId:'family',version:1,status:'Superseded',supersededBy:'new',departmentId:'d',auditType:'Any',number:'GO-1',effectiveFrom:'2020-01-01',reviewReference:'Verified'}
 const next={...old,id:'new',parentId:'old',version:2,status:'Current',effectiveFrom:'2025-04-01',number:'GO-2'}
 const family=[old,next]
 assert.equal(referenceApplicable(old,audit,'2025-03-31',family),true)
 assert.equal(referenceApplicable(old,audit,'2025-04-01',family),false)
 assert.equal(referenceApplicable(old,audit,'2025-03-31'),false)
 assert.equal(referenceApplicable(next,audit,'2025-02-30',family),false)
 assert.equal(referenceApplicable(old,{...audit,departmentId:'other'},'2024-01-01',family),false)
 const f=linkReference({},old,audit,'2024-01-01',family,'Rule 12')
 const linked=linkReference(f,next,audit,'2026-01-01',family,'Rule 14')
 assert.equal(linkedReferences(linked).length,2)
 assert.equal(linked.ruleReferenceSnapshot.id,'old')
 assert.match(linked.ruleReference,/Rule 12.*Rule 14/)
 const same=linkReference(linked,next,audit,'2026-01-01',family,'Rule 14')
 assert.equal(linkedReferences(same).length,2)
 const projected=projectReportInputs({auditId:'a',departmentId:'d'},{...rows,findings:[{...linked,id:'f',auditId:'a',departmentId:'d'}]})
 assert.equal(projected.findings[0].ruleReferenceSnapshots[1].clause,'Rule 14')
})

test('rule create scopes and deletion require current scoped author and revision',()=>{
 assert.deepEqual(referenceScopes(author,rows,now).map(s=>s.departmentId),['d'])
 assert.equal(referenceAuthority(author,'reference.manage',{departmentId:null},rows,now),false)
 const draft={id:'r',revision:1,departmentId:'d',status:'Unverified',authorId:author.id,history:[]}
 const cmd={action:'remove',revision:1,reason:'Duplicate draft'}
 assert.equal(referenceCommand(draft,cmd,rows,author,now),null)
 assert.throws(()=>referenceCommand(draft,cmd,rows,reviewer,now),/scoped author/)
 assert.throws(()=>referenceCommand(draft,cmd,rows,outsider,now),/scoped author/)
 assert.throws(()=>referenceCommand(draft,{...cmd,revision:0},rows,author,now),/revision/)
 assert.throws(()=>referenceCommand({...draft,status:'Current'},cmd,rows,author,now),/editable draft/)
 assert.throws(()=>referenceCommand(draft,cmd,{...rows,ruleReferences:[{parentId:'r'}]},author,now),/predecessor/)
})


test('administrator can register and review statewide rules without an officer appointment; no self approval',()=>{
 const admin={id:'admin',name:'Administrator',role:'admin',status:'Active'}, second={...admin,id:'admin2'}
 assert.deepEqual(referenceScopes(admin,rows,now).map(s=>s.departmentId),[null,'d','other'])
 const draft=referenceCommand(null,{action:'save',revision:0,id:'r-admin',departmentId:null,number:'GO-ADMIN',title:'Test statewide rule',issuer:'Synthetic',kind:'Rule',auditType:'Any',orderDate:'2026-01-01',effectiveFrom:'2026-01-01',sourceUrl:'https://example.test/rule',reason:'Test'},rows,admin,now)
 assert.equal(draft.authorId,admin.id)
 const submitted=referenceCommand(draft,{action:'submit',revision:1,reason:'Submit'},rows,admin,now)
 const approval={action:'approve',revision:2,reason:'Review',reviewReference:'REF'}
 assert.throws(()=>referenceCommand(submitted,approval,rows,admin,now),/Independent/)
 assert.equal(referenceCommand(submitted,approval,rows,second,now).reviewerId,second.id)
 assert.equal(referenceVisible(draft,second,rows,now),true)
 assert.equal(referenceAuthority({...admin,status:'Inactive'},'reference.manage',draft,rows,now),false)
})

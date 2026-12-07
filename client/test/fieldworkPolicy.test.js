import test from 'node:test'
import assert from 'node:assert/strict'
import {taskMetadata,checklistDecision,workpaperFields,qualityEvidenceException,assertManagedPatch} from '../src/lib/fieldworkRules.js'
import {checklistFields,auditTransition,reviewReadiness,transitionWorkpaper} from '../src/lib/workflow.js'
const lead={id:'l',name:'Lead',role:'senior',status:'Active'},junior={id:'j',name:'Junior',role:'junior',status:'Active'},reviewer={id:'r',name:'Reviewer',role:'cao',status:'Active'}
const a={id:'a',annualPlanId:'p',planStatus:'Approved',status:'In Progress',endDate:'2099-12-31',leadAuditorId:'l',team:[{userId:'j'}],assignmentOrder:{status:'Active',participants:[{userId:'l',acknowledgedAt:'now',declaration:'No conflict'},{userId:'j',acknowledgedAt:'now',declaration:'No conflict'}]},checklist:[],workpapers:[],evidence:[],revision:0}
const users=[lead,junior,reviewer]
test('D01 task signoff and independent review apply only to assigned officer after start',()=>{
 const draft=taskMetadata(a,null,{id:'c',status:'Pending',assignedTo:'j',category:'General',item:'Verify'},lead,users)
 assert.throws(()=>taskMetadata(a,draft,{...draft,status:'Completed'},lead,users),/assigned officer/)
 assert.throws(()=>taskMetadata({...a,status:'Planned'},draft,{...draft,status:'Completed'},junior,users),/starts/)
 const done=taskMetadata(a,draft,checklistFields(draft,{...draft,status:'Completed'},junior),junior,users)
 assert.equal(done.qualityStatus,'Submitted')
 assert.throws(()=>checklistDecision(a,done,junior,'approve','done'),/independent/)
 const returned=checklistDecision(a,done,reviewer,'return','Verify another voucher')
 assert.equal(returned.qualityStatus,'Returned')
 const resubmitted=taskMetadata(a,returned,checklistFields(returned,{...returned,status:'Completed'},junior),junior,users)
 const approved=checklistDecision(a,resubmitted,reviewer,'approve','Verified')
 assert.throws(()=>assertManagedPatch({...a,checklist:[approved]},{checklist:[]},lead,{},null),/locked/)
 assert.equal(approved.qualityStatus,'Approved')
})
test('D01 quality package requires lead, approved task/paper and approved exception; targeted return locks others',()=>{
 let c=taskMetadata(a,null,checklistFields(null,{id:'c',category:'General',item:'Verify',status:'Completed'},junior),junior,users)
 c=checklistDecision(a,c,reviewer,'approve','Checked')
 let wp=workpaperFields(a,null,{id:'w',ref:'WP1',title:'Testing',date:'2099-01-01'},junior,users)
 wp=transitionWorkpaper(wp,'Submitted','Ready',junior,true,false)
 assert.throws(()=>transitionWorkpaper(wp,'Reviewed','Done',junior,true,true),/independent/)
 wp=transitionWorkpaper(wp,'Reviewed','Checked',reviewer,false,true)
 wp=transitionWorkpaper(wp,'Approved','Approved',reviewer,false,true)
 let base={...a,checklist:[c],workpapers:[wp]}
 assert.ok(reviewReadiness(base).length)
 base.evidenceException=qualityEvidenceException(base,lead,'request','No separate file needed',{execute:true})
 assert.throws(()=>qualityEvidenceException(base,lead,'approve','Approved',{approve:true}),/Independent/)
 base.evidenceException=qualityEvidenceException(base,reviewer,'approve','Reviewed',{approve:true})
 assert.equal(reviewReadiness(base).length,0)
 assert.throws(()=>auditTransition(base,'submit',junior,'','now',{submit:true}),/lead/)
 const submitted={...base,...auditTransition(base,'submit',lead,'Ready','now',{submit:true})}
 assert.throws(()=>auditTransition(submitted,'approve',lead,'','now',{approve:true}),/independent/)
 assert.equal(auditTransition(submitted,'approve',reviewer,'','now',{approve:true}).status,'Completed')
 const changes=auditTransition(submitted,'reject',reviewer,'Recheck workpaper','now',{approve:true},['w:w'])
 assert.equal(changes.workpapers[0].status,'Returned');assert.equal(changes.checklist[0].qualityStatus,'Approved')
})

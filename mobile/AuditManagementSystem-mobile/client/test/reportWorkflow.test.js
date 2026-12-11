import test from 'node:test'
import assert from 'node:assert/strict'
import {transitionReport,eligibleIssuedReports,reviseReport,reportDraftBlocker} from '../src/lib/reportWorkflow.js'
import {buildReportBody} from '../src/lib/reportBody.js'
test('W03/W04/W08/W18: separate roles, frozen issue and complete checklist',()=>{
 const data={audits:[{id:'a',code:'A1',checklist:Array.from({length:17},(_,i)=>({item:'Unique item '+i,status:'Pending'}))}],departments:[],templates:[{id:'t',sections:['Annexure: Checklist Status','Findings & Analysis']}],findings:[{auditId:'a',title:'Original finding'}],observations:[]}
 const creator={id:'c',name:'Creator'},reviewer={id:'r',name:'Reviewer'},issuer={id:'i',name:'Issuer'}
 let r={id:'r1',status:'Draft',auditId:'a',templateId:'t',generatedBy:'c',title:'Report',version:1}
 r=transitionReport(r,'In Review',creator,'',data,{create:true})
 assert.throws(()=>transitionReport(r,'Approved',creator,'ok',data,{approve:true}))
 r=transitionReport(r,'Draft',reviewer,'correct',data,{approve:true})
 r=transitionReport(r,'In Review',creator,'',data,{create:true})
 r=transitionReport(r,'Approved',reviewer,'ok',data,{approve:true},'2026-12-01T00:00:00Z')
 r=transitionReport(r,'Final',issuer,'issue',data,{issue:true},'2026-12-02T00:00:00Z')
 const before=buildReportBody(r,data,creator)
 data.findings[0].title='Changed';data.templates[0].sections=[]
 assert.equal(buildReportBody(r,data,reviewer),before)
 assert.match(before,/Original finding/);assert.match(before,/Unique item 16/);assert.match(before,/Reviewer/);assert.match(before,/Issuer/)
 assert.equal(eligibleIssuedReports([r],'other').length,0);assert.equal(eligibleIssuedReports([r],'a').length,1)
 assert.throws(()=>transitionReport(r,'Draft',reviewer,'x',data,{approve:true}))
})

test('draft eligibility and revision concurrency preserve issued records',()=>{
 const a={id:'a',status:'Completed',unitId:'u'},actor={id:'e',name:'Editor'}
 assert.equal(reportDraftBlocker(a,true,null,[]),'')
 assert.match(reportDraftBlocker({...a,status:'In Progress'},true,null,[]),/completed fieldwork/)
 assert.match(reportDraftBlocker(a,true,null,[{auditId:'a',officialInspection:true,status:'Final'}]),/corrigendum/)
 const draft={status:'Draft',version:2,revision:4,title:'Old',history:[]}
 const next=reviseReport(draft,{version:2,revision:4,title:'Revised',summary:'New',reason:'Correction'},actor)
 assert.equal(next.version,3);assert.equal(next.lastEditedBy,'e');assert.match(next.history[0].notes,/Correction/)
 assert.throws(()=>reviseReport(draft,{version:2,revision:3,title:'Stale'},actor),/changed/)
 assert.throws(()=>reviseReport({...draft,status:'Final'},{version:2,revision:4,title:'Invalid'},actor),/Only draft/)
})

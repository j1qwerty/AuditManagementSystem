import test from 'node:test'
import assert from 'node:assert/strict'
import {projectReportInputs,reportViewInputs} from '../src/lib/reportProjection.js'
import {transitionReport} from '../src/lib/reportWorkflow.js'
import {buildReportBody} from '../src/lib/reportBody.js'
import {reportSheets} from '../src/lib/reportWorkbook.js'
test('new issue freezes only the selected audit and recipient projection',()=>{
 const r={id:'r',auditId:'a',departmentId:'d',templateId:'t',status:'Approved',audience:'auditee',approvedBy:'Reviewer',approvedById:'reviewer',approvedAt:'2026-01-01',title:'Report',version:1}
 const data={audits:[{id:'a',departmentId:'d',code:'A',checklist:[{notes:'INTERNAL'}],comments:[{text:'INTERNAL'}]},{id:'b',departmentId:'other',code:'SECRET'}],departments:[{id:'d',name:'Office'},{id:'other',name:'SECRET'}],templates:[{id:'t',sections:['Findings & Analysis','Risk Ratings','Annexure: Checklist Status']}],findings:[{auditId:'a',departmentId:'d',title:'First',responses:[{role:'cao',text:'INTERNAL'}]},{auditId:'b',departmentId:'other',title:'SECRET'},{auditId:'a',departmentId:'other',title:'SECRET'}],observations:[]}
 const issued=transitionReport(r,'Final',{id:'issuer',name:'Issuer'},'Issue',data,{issue:true},'2026-02-01T00:00:00Z')
 assert.equal(issued.snapshot.scopeVersion,2)
 assert.equal(issued.snapshot.inputs.audits.length,1)
 assert.equal(issued.snapshot.inputs.findings.length,1)
 assert.equal(issued.snapshot.inputs.departments.length,1)
 assert.doesNotMatch(JSON.stringify(issued.snapshot),/SECRET|INTERNAL/)
 data.findings[0].title='Changed later'
 assert.equal(reportViewInputs(issued,data,{role:'coordinator'}).findings[0].title,'First')
 assert.doesNotMatch(buildReportBody(issued,data,{role:'coordinator',name:'Office'}),/SECRET|INTERNAL|Changed later/)
 assert.doesNotMatch(JSON.stringify(reportSheets(issued,data,{role:'coordinator'})),/SECRET|INTERNAL|Changed later/)
})

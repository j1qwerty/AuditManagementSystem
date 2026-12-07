import {projectReportInputs,reportAudience} from './reportProjection.js'
export function reportDraftBlocker(audit,official,corrigendumOf,reports=[]){
 if(!audit)return 'Select an audit.'
 if(official&&(!['Completed','Closed'].includes(audit.status)||!audit.unitId))return 'Official report requires completed fieldwork and a registered office.'
 if(official&&!corrigendumOf&&reports.some(r=>r.auditId===audit.id&&r.officialInspection&&r.status==='Final'))return 'An official report already exists. Prepare a corrigendum from that issued report.'
 return ''
}
export function reportTransitions(report, grants) {
 if(report.status==='Draft'&&grants.create)return ['In Review']
 if(report.status==='In Review'&&grants.approve)return ['Approved','Draft']
 if(report.status==='Approved')return [...(grants.issue?['Final']:[]),...(report.officialInspection&&grants.approve?['Draft']:[])]
 return []
}
export function transitionReport(report,next,actor,remarks,data,grants,now=new Date().toISOString()) {
 if(!reportTransitions(report,grants).includes(next))throw new Error('This report action is no longer available.')
 if(['Approved','Final','Draft'].includes(next)&&!remarks.trim())throw new Error('Remarks are required.')
 if(next==='Approved'&&(report.generatedBy===actor.id||report.lastEditedBy===actor.id))throw new Error('A different reviewer must approve this report.')
 const updated={...report,status:next,history:[...(report.history||[]),{action:next==='Draft'?'Returned for correction':'Marked '+next,by:actor.name,userId:actor.id,date:now,notes:remarks}]}
 if(next==='Approved')Object.assign(updated,{approvedBy:actor.name,approvedById:actor.id,approvedAt:now})
 if(next==='Draft')Object.assign(updated,{approvedBy:null,approvedById:null,approvedAt:null})
 if(next==='Final'){
  if(!report.approvedBy||!report.approvedAt)throw new Error('Approval attribution is missing. This report cannot be issued.')
  if(report.approvedById===actor.id || (!report.approvedById&&report.approvedBy===actor.name))throw new Error('A different issuer must issue this report.')
  if(!data.audits.some(a=>a.id===report.auditId)||(!report.officialInspection&&!data.templates.some(t=>t.id===report.templateId)))throw new Error('The audit or report template is missing.')
  Object.assign(updated,{issuedBy:actor.name,issuedById:actor.id,issuedAt:now,audience:reportAudience(report,data.templates.find(t=>t.id===report.templateId)),snapshot:{version:1,scopeVersion:2,renderedAt:now,inputs:projectReportInputs(report,data)}})
 }
 return updated
}
export function eligibleIssuedReports(reports,auditId) {
 return reports.filter(r=>r.auditId===auditId&&r.status==='Final'&&r.snapshot?.version===1&&r.issuedAt)
}

// Returned reports use the same record; no second draft or loss of history.
export function reviseReport(report, form, actor, now=new Date().toISOString()){
  if(report.status!=='Draft')throw new Error('Only draft reports can be revised.')
  if((report.version||1)!==form.version||form.revision!==undefined&&(report.revision||0)!==form.revision)throw new Error('Report changed. Reopen the draft.')
  const title=String(form.title||'').trim(),summary=String(form.summary||'').trim()
  if(!title)throw new Error('Enter a report title.')
  return {...report,title,summary,version:(report.version||1)+1,lastEditedBy:actor.id,history:[...(report.history||[]),{action:'Draft revised',by:actor.name,userId:actor.id,date:now,notes:'Revision '+((report.version||1)+1)+(form.reason?.trim()?' · '+form.reason.trim():'')}]}
}

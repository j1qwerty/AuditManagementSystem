// One audit, one template and one department. Never freeze the workspace.
const list=v=>Array.isArray(v)?v:[]
const pick=(r,keys)=>Object.fromEntries(keys.filter(k=>r?.[k]!==undefined).map(k=>[k,r[k]]))
const publicSections=new Set(['Header & Audit Reference','Header','Key Findings Summary','Introduction & Background','Objectives & Scope','Findings & Analysis','Department Responses','Recommendations','Compliance Summary','Observation-wise Status','Ageing Analysis'])
export const reportAudience=(report,template)=>report.audience==='auditee'||(!report.audience&&template?.audience==='auditee')?'auditee':'internal'
export function projectReportInputs(report,source,{auditee=false}={}){
 const audit=list(source.audits).find(a=>a.id===report.auditId&&(!report.departmentId||!a.departmentId||a.departmentId===report.departmentId))
 const departmentId=report.departmentId||audit?.departmentId
 const tpl=list(source.templates).find(t=>t.id===report.templateId)
 const outside=auditee||reportAudience(report,tpl)==='auditee'
 const matching=row=>row.auditId===report.auditId&&(!row.departmentId||!departmentId||row.departmentId===departmentId)
 const auditFields=['id','code','title','departmentId','unitId','unitName','fiscalYear','type','auditMode','studyProcess','objectives','scope','status','startDate','endDate','riskScore','allocatedBudget','estimatedDays','leadAuditorName']
 const a=audit?pick(audit,outside?auditFields.filter(k=>!['studyProcess','riskScore','allocatedBudget','estimatedDays','leadAuditorName'].includes(k)):auditFields):null
 if(a)a.checklist=outside?[]:list(audit.checklist).map(x=>pick(x,['category','item','status','assignedName','notes','ruleReference','ruleReferenceSnapshot','ruleReferenceSnapshots']))
 const findings=a?list(source.findings).filter(matching).map(x=>({...pick(x,['id','auditId','departmentId','paraReference','officialNumber','part','dueDate','issuedAt','title','category','severity','status','amountInvolved','ruleReference','recommendation','description','ruleReferenceSnapshot','ruleReferenceSnapshots']),recoveries:list(x.recoveries).map(y=>pick(y,outside?['amount','receiptReference','reference','receiptNo','at','date','recordedAt']:['amount','receiptReference','reference','receiptNo','at','date','recordedAt','by','recordedBy','remarks','note'])),responses:list(x.responses).filter(y=>!outside||y.role==='coordinator'||y.audience==='auditee').map(y=>pick(y,['by','role','date','text']))})): []
 const observations=a?list(source.observations).filter(matching).map(x=>({...pick(x,outside?['id','auditId','departmentId','title','requirement','status','complianceStatus','dueDate','source','externalReference','decisionReference','resolvedAt']:['id','auditId','departmentId','title','requirement','status','complianceStatus','dueDate','source','externalReference','decisionReference','resolvedAt','escalationLevel','escalatedTo','resolutionNote']),departmentResponses:list(x.departmentResponses).map(y=>pick(y,['by','at','date','reference','text']))})): []
 return JSON.parse(JSON.stringify({audits:a?[a]:[],departments:list(source.departments).filter(d=>d.id===departmentId).map(d=>pick(d,['id','code','name'])),templates:tpl?[{...pick(tpl,['id','name','type','accent','showCover','showTOC','audience']),footer:outside?'Issued audit report':tpl.footer,sections:list(tpl.sections).filter(s=>!outside||publicSections.has(s))}]:[],findings,observations}))
}
export function reportViewInputs(report,live,viewer={}){
 const frozen=report.status==='Final'&&report.snapshot?.version===1
 const approved=report.status==='Approved'&&report.approvedInspection
 return projectReportInputs(report,frozen?report.snapshot.inputs:approved?approved.inputs:live,{auditee:viewer.role==='coordinator'})
}
export function reportViewHistory(report,viewer={}){
 return list(report.history).map(x=>viewer.role==='coordinator'||report.audience==='auditee'?pick(x,['action','by','date']):pick(x,['action','by','date','notes']))
}

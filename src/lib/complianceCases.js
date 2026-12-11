// Non-destructive compatibility projection. Keep the stored observation and its
// original history; never copy its status into the official objection ledger.
const list=v=>Array.isArray(v)?v:[]
export function linkedOfficialFinding(o,findings){
 return list(findings).find(f=>f.id===o?.findingId&&f.lifecycleVersion===1&&f.auditId===o.auditId&&f.departmentId===o.departmentId)
}
export function independentComplianceCases(observations,findings){
 return list(observations).filter(o=>!linkedOfficialFinding(o,findings))
}
export function complianceCases(observations,findings){
 const official=list(findings).filter(f=>f.lifecycleVersion===1&&f.issuedAt&&['II(A)','II(B)'].includes(f.part)).map(f=>({
  id:'official:'+f.id,canonicalParaId:f.id,caseKind:'Official objection',title:(f.officialNumber?f.officialNumber+' · ':'')+f.title,requirement:f.recommendation||f.description||'',departmentId:f.departmentId,auditId:f.auditId,source:f.source||'Internal audit',status:f.status==='Disposed'?'Resolved':(f.escalationLevel>0?'Escalated':'Open'),complianceStatus:f.complianceStatus||'Pending',dueDate:f.dueDate,escalationLevel:f.escalationLevel||0,remindersSent:f.remindersSent||0
 }))
 return [...official,...independentComplianceCases(observations,findings).map(o=>({...o,caseKind:o.source&&o.source!=='Internal audit'?'External / independent case':'Legacy / independent case'}))]
}

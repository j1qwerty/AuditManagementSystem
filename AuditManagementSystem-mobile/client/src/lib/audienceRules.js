import {recoveryFileIds} from './recoveryRules.js'
import {replyFileIds,linkedParaProjection} from './replyRules.js'
import {evidenceVisible,sharedEvidence} from './evidenceShareRules.js'
import {requestVisible,requestFiles,officeRecipient} from './requestRules.js'
import {resolveActor} from './appointmentRules.js'
import {evidenceFileIds} from './evidenceFiles.js'
import {fileIds,documentAccess} from './documentRules.js'
export function isAuditee(user){return resolveActor(user)?.role==='coordinator'}
export function auditSections(user){
 return isAuditee(user)?['overview','requests','findings','observations']:['overview','requests','checklist','evidence','findings','observations','workpapers','review','reports','discussion']
}
export function publishedPara(row,user){
 if(!isAuditee(user))return true
 // Existing demo accounts retain their historic reply workflow. Reviewed grants
 // require an explicit release; a draft cannot become visible merely by severity.
 return row.lifecycleVersion===1?!!row.issuedAt:user.appointmentMode!=='Reviewed'||!!row.issuedAt||row.publishedToAuditee===true
}
export function publicAudit(a,user,workspace){
 if(!isAuditee(user))return {...a,...(a.closureSnapshot?{closureSnapshot:{...a.closureSnapshot,...(Array.isArray(a.closureSnapshot.evidenceIndex)?{evidenceIndex:a.closureSnapshot.evidenceIndex.filter(e=>evidenceVisible(e,a,user))}:{})}}:{}),evidence:(a.evidence||[]).filter(e=>evidenceVisible(e,a,user)),evidenceShares:(a.evidenceShares||[]).filter(s=>(a.evidence||[]).some(e=>e.id===s.evidenceId&&evidenceVisible(e,a,user)))}
 const fields=['id','code','title','type','departmentId','departmentName','unitId','unitName','fiscalYear','status','priority','startDate','endDate','auditPeriod','auditMode','objectives','scope','issuedReportId','closedAt']
 return {...Object.fromEntries(fields.map(k=>[k,a[k]])),team:[],checklist:[],evidence:[],sharedEvidence:workspace?sharedEvidence(a,user,workspace):[],workpapers:[],comments:[],timeline:[],reviewHistory:[],estimatedDays:null,allocatedBudget:0,riskScore:0,leadAuditorName:null,leadAuditorId:null}
}
export function publicUser(user){if(!user)return user;const {password,session,token,refreshToken,accessToken,credentials,...safe}=user;return safe}
export function fileVisible(fileId,workspace,user){
 if(!user||user.status!=='Active'||!fileId)return false
 if((workspace.ruleReferences||[]).some(x=>x.sourceFile?.id===fileId))return true
 if((workspace.correspondence||[]).some(c=>(c.attachments||[]).some(f=>f.id===fileId)))return true
 if((workspace.documents||[]).some(d=>documentAccess(user,d)&&fileIds(d).includes(fileId)))return true
 if((workspace.recordRequests||[]).some(r=>requestFiles(r).includes(fileId)))return true
 if((workspace.findings||[]).some(f=>(replyFileIds(f).includes(fileId)||recoveryFileIds(f).includes(fileId))))return true
 if(isAuditee(user))return (workspace.audits||[]).some(a=>(a.sharedEvidence||[]).some(v=>v.fileId===fileId))
 return (workspace.audits||[]).some(a=>(a.evidence||[]).some(e=>evidenceFileIds(e).includes(fileId)))
}
export function projectAudience(workspace,user){
 const clean={...workspace,users:(workspace.users||[]).map(publicUser)}
 if(!isAuditee(user))return {...clean,findings:(workspace.findings||[]).map(f=>({...f,replyVersions:(f.replyVersions||[]).filter(r=>r.state!=='Draft')})),observations:(workspace.observations||[]).map(o=>linkedParaProjection(o,workspace.findings||[])),audits:(workspace.audits||[]).map(a=>publicAudit(a,user,workspace)),recordRequests:(workspace.recordRequests||[]).map(r=>({...r,items:r.items.map(i=>({...i,receipts:i.receipts.filter(v=>v.submittedAt)}))}))}
 const recipient=(r,ids)=>{const a=(workspace.audits||[]).find(a=>a.id===r.auditId);return !!a&&(ids||[]).includes(user.id)&&officeRecipient(user,a,workspace)}
 const reports=(workspace.reports||[]).filter(r=>(!r.officialInspection||recipient(r,r.dispatch?.recipientIds))&&!(workspace.audits||[]).some(a=>a.id===r.auditId&&a.programmeKind==='surprise'&&!a.releasedAt)&&r.status==='Final'&&(user.appointmentMode!=='Reviewed'||r.audience==='auditee'))
 const hidden=new Set((workspace.audits||[]).filter(a=>a.programmeKind==='surprise'&&!a.releasedAt).map(a=>a.id))
 const findings=(workspace.findings||[]).filter(f=>!hidden.has(f.auditId)&&publishedPara(f,user)&&(!f.lifecycleVersion||recipient(f,f.recipientIds))).map(f=>({...f,referrals:undefined,disposalAuthority:undefined,authorityHistory:undefined,reopenRequest:undefined,reopenHistory:undefined,replyVersions:(f.replyVersions||[]).filter(r=>r.state!=='Draft'||r.by===user.id)}))
 const observations=(workspace.observations||[]).filter(o=>!hidden.has(o.auditId)&&(o.findingId?findings.some(f=>f.id===o.findingId):publishedPara(o,user))).map(o=>linkedParaProjection(o,findings))
 return {...clean,recordRequests:(workspace.recordRequests||[]).filter(r=>requestVisible(r,user,(workspace.audits||[]).filter(a=>!hidden.has(a.id)),workspace)).map(r=>({...r,items:r.items.map(i=>({...i,receipts:i.receipts.filter(v=>v.submittedAt||v.by===user.id)}))})),audits:(workspace.audits||[]).filter(a=>a.programmeKind!=='surprise'||a.releasedAt).map(a=>publicAudit(a,user,workspace)),findings,observations,reports,auditees:[],coverageSnapshots:[],annualPlans:[],riskAssessments:[],auditManuals:[],templates:[],checklistTemplates:[],teams:[],transactions:[],departments:(workspace.departments||[]).map(d=>({...d,systemStudies:(d.systemStudies||[]).filter(s=>s.publishedToAuditee===true)}))}
}

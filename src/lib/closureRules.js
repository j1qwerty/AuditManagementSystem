import {canAccess} from './scopeRules.js'
import {captureAuditPaperwork} from './auditPaperwork.js'
export function closureReportReady(a,r){
 return !!(a&&r&&r.auditId===a.id&&r.departmentId===a.departmentId&&r.status==='Final'&&r.issuedAt&&r.snapshot?.version===1&&r.approvedAt&&r.approvedBy&&!r.corrigendumOf&&(!(a.annualPlanId||a.assignmentOrder)||r.officialInspection&&r.dispatch&&r.approvedInspection)&&(r.signaturePolicy?.mode!=='required'||r.digitalSignature||r.signatureException))
}
export function closureCommand(a,selection,rows,actor,reason,now=new Date().toISOString()){
 if(!a||a.status!=='Completed'||a.closedAt||!canAccess(actor,'audit.finalise',a,rows)||!reason?.trim())throw Error('A completed audit, current closure authority and written reason are required.')
 const r=rows.reports.find(r=>r.id===selection.id&&r.version===selection.version&&r.auditId===a.id&&r.departmentId===a.departmentId&&r.status==='Final'&&r.issuedAt&&r.snapshot?.version===1&&r.approvedAt&&r.approvedBy)
 if(!r||!canAccess(actor,'view',r,rows)||r.corrigendumOf||(a.annualPlanId||a.assignmentOrder)&&(!r.officialInspection||!r.dispatch||!r.approvedInspection))throw Error('Select the matching issued, approved original report version.')
 if(r.signaturePolicy?.mode==='required'&&!r.digitalSignature&&!r.signatureException)throw Error('Required detached signature or documented unsigned exception is missing.')
 const patch={status:'Closed',completedAt:a.completedAt||null,closedAt:now,closedBy:actor.id,closedByName:actor.name,closureReason:reason.trim(),issuedReportId:r.id,issuedReportVersion:r.version,issuedAt:r.issuedAt,reviewHistory:[...(a.reviewHistory||[]),{action:'Closed against issued report '+r.title,by:actor.name,userId:actor.id,date:now,notes:reason.trim(),reportId:r.id,reportVersion:r.version,appointmentId:actor.appointment?.id||null}]}
 return {...patch,closureSnapshot:captureAuditPaperwork({...a,...patch},rows,now,r)}
}

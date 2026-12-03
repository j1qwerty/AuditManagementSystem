import {evidenceFreeze} from './evidenceProvenance.js'
import {managedFieldwork,fieldMember,participants,qualityPackage,returnQualityItems,canReviewTask} from './fieldworkRules.js'
import {evidenceAttachments} from './evidenceFiles.js'
export function auditTransition(audit, action, actor, remarks = '', now = new Date().toISOString(), grants = {}, returnItems = []) {
  const steps={start:[['Planned','Scheduled'],'In Progress','execute','Fieldwork started'],submit:[['In Progress'],'Under Review','submit','Submitted for review'],approve:[['Under Review'],'Completed','approve','Audit approved'],reject:[['Under Review'],'In Progress','approve','Changes requested']}
  const step=steps[action]
  if(!step||!step[0].includes(audit.status)||!grants[step[2]])throw new Error('This audit action is no longer available. Refresh and try again.')
  if(action==='start'&&(audit.annualPlanId||['special','surprise'].includes(audit.programmeKind))&&audit.planStatus!=='Approved')throw Error('An approved programme is required before fieldwork.')
  if(action==='start'&&audit.annualPlanId&&audit.assignmentOrder?.status!=='Active')throw Error('Issue an active assignment order before fieldwork.')
  if(action==='start'&&audit.assignmentOrder&&(audit.assignmentOrder.status!=='Active'||audit.assignmentOrder.participants.some(p=>p.declaration==='Conflict disclosed'||!p.acknowledgedAt)))throw Error('Resolve conflicts and obtain all assignment acknowledgements before fieldwork.')
  const managed=managedFieldwork(audit)
  if(managed&&['start','submit'].includes(action)&&(audit.leadAuditorId!==actor.id||!fieldMember(audit,actor)))throw Error('Only the acknowledged assigned lead may start or submit fieldwork.')
  if(['approve','reject'].includes(action)&&(audit.submittedBy===actor.id||managed&&participants(audit).has(actor.id)))throw Error('An independent reviewer must decide the quality package.')
  if(managed&&action==='approve'&&(!audit.qualityPackage||JSON.stringify(audit.qualityPackage)!==JSON.stringify(qualityPackage(audit))||reviewReadiness(audit).length))throw Error('Quality package changed or is incomplete. Return it for re-review.')
  if(action==='submit'&&reviewReadiness(audit).length)throw new Error(reviewReadiness(audit).join(' '))
  if(action==='reject'&&!remarks.trim())throw new Error('Enter the required remarks.')
  return {status:step[1],...(action==='start'?{startedAt:now,startedBy:actor.id}:{}),...(action==='submit'?{submittedBy:actor.id,submittedAt:now,qualityPackage:managed?qualityPackage(audit):null,...(managed?{evidenceFreezeHistory:evidenceFreeze(audit,now),evidenceReturned:false}:{})}:{}),...(action==='approve'?{completedAt:now,completedBy:actor.id}:{}),...(managed&&action==='reject'?returnQualityItems(audit,returnItems,actor,remarks,now):{}),reviewHistory:[...(audit.reviewHistory||[]),{action:step[3],by:actor.name,userId:actor.id,date:now,notes:remarks}]}
}
export function workpaperNext(status, execute, approve) {
  if(['Draft','Returned'].includes(status)&&execute)return ['Submitted']
  if(status==='Submitted'&&approve)return ['Reviewed','Returned']
  if(status==='Reviewed'&&approve)return ['Approved','Returned']
  return []
}
export function transitionWorkpaper(wp, next, remarks, actor, execute, approve) {
  if(!workpaperNext(wp.status,execute,approve).includes(next))throw new Error('This work-paper transition is no longer available.')
  if(['Approved','Returned'].includes(next)&&!remarks.trim())throw new Error('Approval or return remarks are required.')
  if(next!=='Submitted'&&!canReviewTask(null,wp,actor))throw Error('An independent reviewer must review this work paper.')
  return {...wp,status:next,revision:(wp.revision||0)+1,remarks,submittedById:next==='Submitted'?actor.id:wp.submittedById,submittedAt:next==='Submitted'?new Date().toISOString():wp.submittedAt,reviewedBy:next!=='Submitted'?actor.name:wp.reviewedBy,reviewedById:next!=='Submitted'?actor.id:wp.reviewedById,reviewRemarks:next!=='Submitted'?remarks:wp.reviewRemarks,qualityHistory:[...(wp.qualityHistory||[]),{action:next,by:actor.id,remarks,at:new Date().toISOString(),revision:wp.revision||0}]}
}

export function fieldworkEditable(audit){return ['Planned','Scheduled','In Progress'].includes(audit.status)}
export function assertFieldworkEditable(audit){if(!fieldworkEditable(audit))throw new Error('Fieldwork is locked while the audit is under review, approved or closed. Request changes before editing.')}
export function reviewReadiness(audit){
 const issues=[]
 if(!audit.checklist?.length)issues.push('Add at least one checklist item.')
 else if(audit.checklist.some(c=>!['Completed','N/A'].includes(c.status)||(c.status==='N/A'&&!c.notes?.trim())))issues.push('Complete all checklist items or record an N/A reason.')
 if(!audit.evidence?.some(e=>evidenceAttachments(e).some(a=>a.fileId))&&audit.evidenceException?.status!=='Approved')issues.push('Upload supporting evidence or obtain approval of a documented exception.')
 if(!audit.workpapers?.length||audit.workpapers.some(w=>!(managedFieldwork(audit)?['Approved']:['Reviewed','Approved']).includes(w.status)))issues.push('Add and review every work paper.')
 if(managedFieldwork(audit)&&audit.checklist?.some(c=>!c.assignedTo||c.qualityStatus!=='Approved'))issues.push('Obtain independent quality approval for each assigned checklist item.')
 return issues
}
export function checklistFields(old,form,actor,now=new Date().toISOString()){
 const statuses=['Pending','In Progress','Completed','N/A']
 if(!statuses.includes(form.status)||!form.item?.trim()||!form.category?.trim())throw new Error('Enter a valid checklist category, item and status.')
 if(form.status==='N/A'&&!form.notes?.trim())throw new Error('Enter a reason in Notes before marking this item N/A.')
 const terminal=['Completed','N/A'].includes(form.status), previous=old?.status||'Pending', changed=!old||previous!==form.status
 const result={...(old||{}),id:form.id,item:form.item.trim(),category:form.category.trim(),notes:form.notes||'',status:form.status}
 if(!terminal)Object.assign(result,{completedBy:null,completedById:null,completedAt:null})
 else if(changed||!old?.completedAt)Object.assign(result,{completedBy:actor.name,completedById:actor.id,completedAt:now})
 if(changed)result.statusHistory=[...(old?.statusHistory||[]),{from:previous,to:form.status,by:actor.name,userId:actor.id,date:now,notes:form.notes||''}]
 return result
}

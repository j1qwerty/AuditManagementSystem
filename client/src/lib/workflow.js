import {evidenceAttachments} from './evidenceFiles.js'
export function auditTransition(audit, action, actor, remarks = '', now = new Date().toISOString(), grants = {}) {
  const steps={start:[['Planned','Scheduled'],'In Progress','execute','Fieldwork started'],submit:[['In Progress'],'Under Review','submit','Submitted for review'],approve:[['Under Review'],'Completed','approve','Audit approved'],reject:[['Under Review'],'In Progress','approve','Changes requested']}
  const step=steps[action]
  if(!step||!step[0].includes(audit.status)||!grants[step[2]])throw new Error('This audit action is no longer available. Refresh and try again.')
  if(action==='start'&&(audit.annualPlanId||['special','surprise'].includes(audit.programmeKind))&&audit.planStatus!=='Approved')throw Error('An approved programme is required before fieldwork.')
  if(action==='start'&&audit.annualPlanId&&audit.assignmentOrder?.status!=='Active')throw Error('Issue an active assignment order before fieldwork.')
  if(action==='start'&&audit.assignmentOrder&&(audit.assignmentOrder.status!=='Active'||audit.assignmentOrder.participants.some(p=>p.declaration==='Conflict disclosed'||!p.acknowledgedAt)))throw Error('Resolve conflicts and obtain all assignment acknowledgements before fieldwork.')
  if(action==='submit'&&reviewReadiness(audit).length)throw new Error(reviewReadiness(audit).join(' '))
  if(action==='reject'&&!remarks.trim())throw new Error('Enter the required remarks.')
  return {status:step[1],...(action==='start'?{startedAt:now,startedBy:actor.id}:{}),reviewHistory:[...(audit.reviewHistory||[]),{action:step[3],by:actor.name,userId:actor.id,date:now,notes:remarks}]}
}
export function workpaperNext(status, execute, approve) {
  if(status==='Draft'&&execute)return ['Submitted']
  if(status==='Submitted'&&approve)return ['Reviewed']
  if(status==='Reviewed'&&approve)return ['Approved']
  return []
}
export function transitionWorkpaper(wp, next, remarks, actor, execute, approve) {
  if(!workpaperNext(wp.status,execute,approve).includes(next))throw new Error('This work-paper transition is no longer available.')
  if(next==='Approved'&&!remarks.trim())throw new Error('Approval remarks are required.')
  return {...wp,status:next,remarks,reviewedBy:next==='Reviewed'||next==='Approved'?actor.name:wp.reviewedBy,reviewedById:next==='Reviewed'||next==='Approved'?actor.id:wp.reviewedById}
}

export function fieldworkEditable(audit){return ['Planned','Scheduled','In Progress'].includes(audit.status)}
export function assertFieldworkEditable(audit){if(!fieldworkEditable(audit))throw new Error('Fieldwork is locked while the audit is under review, approved or closed. Request changes before editing.')}
export function reviewReadiness(audit){
 const issues=[]
 if(!audit.checklist?.length)issues.push('Add at least one checklist item.')
 else if(audit.checklist.some(c=>!['Completed','N/A'].includes(c.status)||(c.status==='N/A'&&!c.notes?.trim())))issues.push('Complete all checklist items or record an N/A reason.')
 if(!audit.evidence?.some(e=>evidenceAttachments(e).some(a=>a.fileId)))issues.push('Upload at least one evidence attachment.')
 if(!audit.workpapers?.length||audit.workpapers.some(w=>!['Reviewed','Approved'].includes(w.status)))issues.push('Add and review every work paper.')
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

export function auditTransition(audit, action, actor, remarks = '', now = new Date().toISOString(), grants = {}) {
  const steps={start:[['Planned','Scheduled'],'In Progress','execute','Fieldwork started'],submit:[['In Progress'],'Under Review','submit','Submitted for review'],approve:[['Under Review'],'Completed','approve','Audit approved'],reject:[['Under Review'],'In Progress','approve','Changes requested']}
  const step=steps[action]
  if(!step||!step[0].includes(audit.status)||!grants[step[2]])throw new Error('This audit action is no longer available. Refresh and try again.')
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

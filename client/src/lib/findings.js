import { paraMetadata } from './tenderRules.js'
// Shared amount and response rules; stored amounts are always rupees.
export function lakhToRupees(value) {
  const n = value === '' || value == null ? 0 : Number(value)
  const rupees = Math.round(n * 100000 * 100) / 100
  if (!Number.isFinite(n) || n < 0 || !Number.isSafeInteger(Math.round(rupees * 100))) throw new Error('Enter a valid non-negative amount in lakh.')
  return rupees
}
export function findingForm(record) {
  return {...record, amount: String((record.amountInvolved ?? lakhToRupees(record.amount)) / 100000)}
}
export function editFindingFields(record, form) {
  const {amount: obsolete, ...rest} = record
  return {...rest,...paraMetadata(form),title:form.title.trim(),category:form.category,severity:form.severity,description:form.description,dueDate:form.dueDate,amountInvolved:lakhToRupees(form.amount)}
}
export function appendFindingResponse(record, actor, text, date = new Date().toISOString()) {
  if(record.lifecycleVersion===1)throw Error('Use the official para response workflow.')
  if (['Closed','Resolved'].includes(record.status)) throw new Error('This finding is no longer open for responses. Refresh before continuing.')
  if (!text.trim()) throw new Error('Enter a response.')
  return {...record,status:record.status==='Open'?'Under Review':record.status,responses:[...(record.responses||[]),{userId:actor.id,by:actor.name,role:actor.role,type:'Response',text:text.trim(),date}]}
}

export function findingNext(status){
 return status==='Open'?['Under Review','Resolved','Closed']:['Under Review','Action Planned'].includes(status)?['Resolved','Closed']:[]
}
export function transitionFinding(record,next,actor,remarks,expected,now=new Date().toISOString()){
 if(record.lifecycleVersion===1)throw Error('Official paras require the authorized disposition workflow.')
 if(record.status!==expected||!findingNext(record.status).includes(next))throw new Error('The finding status has changed. Refresh before proceeding.')
 if(['Resolved','Closed'].includes(next)&&!remarks.trim())throw new Error('A resolution or closure reason is required.')
 return {...record,status:next,responses:[...(record.responses||[]),{type:'Status Change',from:record.status,to:next,by:actor.name,userId:actor.id,role:actor.role,date:now,text:remarks.trim()||'Marked '+next}],...(['Resolved','Closed'].includes(next)?{resolvedAt:now,resolutionNote:remarks.trim(),resolvedBy:actor.id}:{})}
}

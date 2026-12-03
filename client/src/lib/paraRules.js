import {requireAction} from './planningRules.js'
import {assertScope} from './scopeRules.js'
export const COMPLIANCE_RESULTS=['Compliant','Partially Compliant','Non-Compliant']
export function recordRecovery(finding,rows,actorId,form,now=new Date().toISOString()){
  const actor=requireAction(rows,actorId,'finding.close')
  if(!finding)throw new Error('Finding no longer exists.')
  if(finding.lifecycleVersion===1)throw Error('Use the official recovery ledger.')
  assertScope(actor,finding,rows)
  if(['Closed','Resolved'].includes(finding.status))throw new Error('Record recovery before closing the finding.')
  const amount=Number(form.amount),reference=String(form.reference||'').trim(),note=String(form.note||'').trim()
  if(!Number.isFinite(amount)||Math.round(amount*100)<=0||!Number.isSafeInteger(Math.round(amount*100))||!reference)throw new Error('Enter a positive recovery amount and receipt reference.')
  const recoveries=finding.recoveries||[]
  if(recoveries.some(r=>r.id===form.id||r.reference.toLowerCase()===reference.toLowerCase()))throw new Error('This recovery reference already exists.')
  return {...finding,recoveries:[...recoveries,{id:form.id,amount:Math.round(amount*100)/100,reference,note,by:actor.name,userId:actor.id,at:now}]}
}
export function submitComplianceResponse(observation,rows,actorId,form,now=new Date().toISOString()){
  const actor=requireAction(rows,actorId,'observation.update')
  if(!observation)throw new Error('Observation not found.')
  if((rows.findings||[]).some(f=>f.id===observation.findingId&&f.lifecycleVersion===1))throw Error('Use the linked official para response workflow.')
  assertScope(actor,observation,rows)
  if(!['admin','coordinator'].includes(actor.role))throw new Error('Only the department coordinator or administrator can submit a departmental response.')
  if(observation.status==='Resolved')throw new Error('This observation is already resolved.')
  const text=String(form.text||'').trim(),reference=String(form.reference||'').trim()
  if(!text)throw new Error('Enter the departmental response.')
  return {...observation,departmentResponses:[...(observation.departmentResponses||[]),{text,reference,by:actor.name,userId:actor.id,at:now}],history:[...(observation.history||[]),{date:now,event:'Department response submitted by '+actor.name}]}
}
export function resolveCompliance(observation,rows,actorId,form,now=new Date().toISOString()){
  const actor=requireAction(rows,actorId,'observation.resolve')
  if(!observation)throw new Error('Observation not found.')
  if((rows.findings||[]).some(f=>f.id===observation.findingId&&f.lifecycleVersion===1))throw Error('Use the linked official para response workflow.')
  assertScope(actor,observation,rows)
  if(observation.status==='Resolved')throw new Error('This observation is already resolved.')
  const note=String(form.note||'').trim(),reference=String(form.reference||'').trim()
  if(!note||!COMPLIANCE_RESULTS.includes(form.result))throw new Error('Select a compliance assessment and enter resolution remarks.')
  if((observation.departmentResponses||[]).some(r=>r.userId===actor.id))throw new Error('A different officer must verify the departmental response.')
  return {...observation,status:'Resolved',complianceStatus:form.result,resolvedAt:now,resolvedBy:actor.id,resolutionNote:note,decisionReference:reference,history:[...(observation.history||[]),{date:now,event:'Resolved by '+actor.name+' ('+form.result+') — '+note+(reference?' · '+reference:'')}]}
}

import {programmeOrder,amendmentParent} from './programmeOrders.js'
import {programmeReferences} from './riskManualRules.js'
import {planFields,nextAuditSequence} from './planningRules.js'
import {validFY} from './universeRules.js'
import {canAccess} from './scopeRules.js'
import {canAction} from './permissions.js'
const prefixes={Financial:'FA',Performance:'PA',Compliance:'CA',IT:'IA',Forensic:'FoA'}
const draft=s=>['Draft','Returned'].includes(s)
export function annualPlanCommand(old,command,rows,actor,now=new Date().toISOString()){
 const {id,action,revision}=command
 if(!canAction(actor,'planning.manage',rows.rolePermissions))throw Error('Plan authority required.')
 if((old?.revision||0)!==revision)throw Error('Programme changed. Refresh and retry.')
 if(action==='save'){
  const {departmentId,fiscalYear,items}=command
  if(old&&!draft(old.status))throw Error('Only draft or returned plans can be edited.')
  if(old&&old.authorId!==actor.id)throw Error('Only the plan author can edit.')
  if(!validFY(fiscalYear)||!rows.departments.some(d=>d.id===departmentId&&d.status!=='Inactive')||!Array.isArray(items)||!items.length)throw Error('Select FY, active department and at least one audit entry.')
  if(old&&(departmentId!==old.departmentId||fiscalYear!==old.fiscalYear))throw Error('Programme identity cannot change.')
  const parent=amendmentParent(command,old,rows)
  const normalized=items.map(raw=>{
   const item=parent?{...parent.items.find(i=>i.id===raw.id),startDate:raw.startDate,duration:raw.duration}:raw
   if(!item.id||!item.auditeeId||!item.riskRationale?.trim()||!item.auditPeriod?.trim()||!Object.hasOwn(prefixes,item.type))throw Error('Each item needs a registered auditee, type, period and risk rationale.')
   const a=rows.auditees.find(a=>a.id===item.auditeeId&&a.departmentId===departmentId&&a.fiscalYear===fiscalYear&&a.eligibility==='Eligible')
   if(!a)throw Error('Plan item must reference an eligible auditee for this FY.')
   const form={...item,departmentId,unitId:a.unitId,title:item.title||a.name,teamIds:item.teamIds||[]}
   const fields=planFields(form,rows)
   if(!canAccess(actor,'planning.manage',fields,rows))throw Error('Plan item is outside your current authority.')
   return {...form,...fields,...programmeReferences(item,rows,fields),...programmeOrder(item,{id,parentVersionId:parent?.id},rows),id:item.id,riskRationale:item.riskRationale.trim(),startDate:fields.startDate.slice(0,10),duration:fields.estimatedDays,budgetLakh:fields.allocatedBudget/100000,teamIds:fields.team.map(t=>t.userId)}
  })
  if(new Set(normalized.map(i=>i.id)).size!==normalized.length)throw Error('Duplicate plan item identity.')
  const orderKeys=normalized.filter(i=>['special','surprise'].includes(i.programmeKind)).map(i=>i.orderAuthority.toLowerCase()+'|'+i.orderReference.toLowerCase());if(new Set(orderKeys).size!==orderKeys.length)throw Error('Duplicate special order within programme.')
  return {plan:{...old,id,departmentId,fiscalYear,revision:revision+1,parentVersionId:parent?.id||null,amendmentReason:parent?command.amendmentReason.trim():'',authorId:old?.authorId||actor.id,authorName:old?.authorName||actor.name,status:old?.status||'Draft',items:normalized,history:[...(old?.history||[]),{action:'Saved',by:actor.id,at:now}]},audits:[],markers:[]}
 }
 if(!old)throw Error('Plan unavailable.')
 if(action==='submit'){
  if(!draft(old.status)||old.authorId!==actor.id)throw Error('Only the author may submit a draft.')
  for(const i of old.items){if(!rows.auditees.some(a=>a.id===i.auditeeId&&a.eligibility==='Eligible'&&a.fiscalYear===old.fiscalYear))throw Error('A plan auditee is no longer eligible.')}
  return {plan:{...old,status:'Submitted',revision:revision+1,submittedAt:now,history:[...old.history,{action:'Submitted',by:actor.id,at:now}]},audits:[],markers:[]}
 }
 if(!['approve','return'].includes(action)||old.status!=='Submitted'||!['director','admin'].includes(actor.role)||old.authorId===actor.id||!command.remarks?.trim())throw Error('Independent Director review with remarks is required.')
 if(action==='return')return {plan:{...old,status:'Returned',revision:revision+1,history:[...old.history,{action:'Returned',by:actor.id,at:now,remarks:command.remarks}]},audits:[],markers:[]}
 const parent=amendmentParent(old,old,rows)
 const audits=[],markers=[],meta=[...(rows.workspaceMeta||[])]
 for(const item of old.items){
  const entity=rows.auditees.find(a=>a.id===item.auditeeId&&a.fiscalYear===old.fiscalYear&&a.eligibility==='Eligible'&&a.departmentId===old.departmentId&&a.unitId===item.unitId)
  if(!entity)throw Error('A plan item is no longer eligible.')
  const fields=planFields(item,rows)
  programmeReferences(item,rows,fields)
  const order=programmeOrder(item,old,rows)
  if(!canAccess(actor,'planning.manage',fields,rows))throw Error('A plan item is outside your approval scope.')
  if(parent){
   const prior=parent.items.find(i=>i.id===item.id),live=rows.audits.find(a=>a.id===prior?.auditId)
   if(!live||live.annualPlanId!==parent.id||!['Planned','Scheduled'].includes(live.status))throw Error('Only unstarted engagements on the approved parent can be rescheduled.')
   if(fields.auditeeId!==live.auditeeId||fields.departmentId!==live.departmentId||fields.unitId!==live.unitId)throw Error('An amendment cannot change auditee identity.')
   if(!canAccess(actor,'planning.manage',live,rows))throw Error('Engagement outside approval scope.')
   const permitted=['startDate','endDate','estimatedDays'];const patch=Object.fromEntries(permitted.map(k=>[k,fields[k]]))
   audits.push({...live,...patch,annualPlanId:old.id,planApprovalRevision:revision+1,planHistory:[...(live.planHistory||[]),{planId:parent.id,startDate:live.startDate,endDate:live.endDate,reason:old.amendmentReason,by:actor.id,at:now}]});continue
  }
  const auditId='plan-audit:'+old.id+':'+item.id
  if(rows.audits.some(a=>a.id===auditId))throw Error('This item already has an engagement.')
  const seq=nextAuditSequence([...rows.audits,...audits],meta,prefixes[fields.type],new Date(now).getFullYear())
  meta.push(seq.marker);markers.push(seq.marker)
  audits.push({...fields,...order,riskAssessmentId:item.riskAssessmentId||'',riskAssessmentVersion:item.riskAssessmentVersion||null,riskSnapshot:item.riskSnapshot||null,riskOverrideReason:item.riskOverrideReason||'',manualId:item.manualId||'',manualVersion:item.manualVersion||null,manualSnapshot:item.manualSnapshot||null,id:auditId,code:seq.code,fiscalYear:old.fiscalYear,annualPlanId:old.id,annualPlanItemId:item.id,planApprovalRevision:revision+1,planStatus:'Approved',riskRationale:item.riskRationale,status:'Planned',progress:0,checklist:[],evidence:[],workpapers:[],comments:[],reviewHistory:[],timeline:[{date:now,event:'Engagement created from approved programme',by:actor.name,userId:actor.id}],createdAt:now})
 }
 return {plan:{...old,status:'Approved',revision:revision+1,reviewerId:actor.id,reviewerName:actor.name,approvedAt:now,items:old.items.map((i,n)=>({...i,auditId:audits[n].id})),history:[...old.history,{action:'Approved',by:actor.id,at:now,remarks:command.remarks}]},audits,markers}
}

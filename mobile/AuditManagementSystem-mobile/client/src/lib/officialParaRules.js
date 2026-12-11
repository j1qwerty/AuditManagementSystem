import {canAccess} from './scopeRules.js'
export const PARTS=['Unclassified','II(A)','II(B)']
export const partOf=f=>PARTS.includes(f.part)?f.part:'Unclassified'
export const managedPara=f=>f.lifecycleVersion===1
export function draftParaFields(a,actor,now=new Date().toISOString()){
 if(!a.annualPlanId&&!a.assignmentOrder&&actor.appointmentMode!=='Reviewed')return {}
 if(actor.id!==a.leadAuditorId&&!(a.team||[]).some(t=>t.userId===actor.id))throw Error('Only an assigned auditor may draft a para.')
 return {lifecycleVersion:1,part:'Unclassified',classificationState:'Draft',source:'Internal',unitId:a.unitId||'',period:a.auditPeriod||a.fiscalYear,draftedAt:now,issuedAt:null}
}
export function assertParaEdit(f,actor){
 if(!managedPara(f))return
 if(f.issuedAt||f.classificationState==='Classified')throw Error('Return the para before editing or use an issued corrigendum.')
 if(actor.id!==f.raisedBy)throw Error('Only the para author may edit its draft.')
}
export function classifyPara(f,a,cmd,actor,rows,now=new Date().toISOString()){
 if(!f||!a||a.id!==f.auditId||!canAccess(actor,'audit.approve',a,rows)||actor.id===f.raisedBy)throw Error('An independent authorized supervisor is required.')
 if(f.issuedAt||['Closed','Resolved','Disposed'].includes(f.status)||f.revision!==cmd.revision)throw Error('Para is issued, closed or changed. Refresh.')
 if(!cmd.reason?.trim()||cmd.action==='classify'&&!PARTS.slice(1).includes(cmd.part))throw Error('Record the classification or return reason.')
 if(!['classify','return'].includes(cmd.action))throw Error('Unsupported classification action.')
 return {...f,lifecycleVersion:1,source:f.source||'Internal',unitId:a.unitId||'',period:a.auditPeriod||a.fiscalYear,part:cmd.action==='classify'?cmd.part:'Unclassified',classificationState:cmd.action==='classify'?'Classified':'Returned',classificationReason:cmd.reason.trim(),classifiedBy:actor.id,classifiedAt:now,revision:(f.revision||0)+1,classificationHistory:[...(f.classificationHistory||[]),{action:cmd.action,from:partOf(f),to:cmd.action==='classify'?cmd.part:'Unclassified',reason:cmd.reason.trim(),by:actor.id,at:now}]}
}
export function assertOfficialNumbers(items){
 const seen=new Set()
 for(const item of items){
  const number=String(item.number||'').trim().toLowerCase()
  if(!number||seen.has(number))throw Error('Official para numbers must be present and unique within the report version.')
  seen.add(number)
 }
}

import {canAction} from './permissions.js'
import {canAccess} from './scopeRules.js'
import {selectedAppointment,indiaDay} from './appointmentRules.js'
const list=v=>Array.isArray(v)?v:[]
const clean=v=>String(v??'').trim()
export const stateAuthority=(actor,action,rows,now=Date.now())=>actor?.appointmentMode==='Reviewed'&&selectedAppointment(actor,now)?.scopeKind==='state'&&selectedAppointment(actor,now)?.scopeId==='UP'&&canAction(actor,action,rows.rolePermissions,now)
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
export function consolidateReturns(rows,period){
 const expected=list(rows.departments).filter(d=>d.status!=='Inactive').map(d=>({id:d.id,name:d.name}))
 const records=list(rows.departmentReturns).filter(r=>r.periodId===period.id)
 const departments=expected.map(d=>{
  const all=records.filter(r=>r.departmentId===d.id).sort((a,b)=>b.version-a.version),accepted=all.find(r=>r.status==='Accepted'&&r.snapshot),latest=all[0],duplicates=all.filter((r,i)=>all.findIndex(x=>x.version===r.version)!==i).length
  return {...d,acceptedId:accepted?.id||null,acceptedVersion:accepted?.version||null,latestStatus:latest?.status||'Missing',latestVersion:latest?.version||null,duplicates,late:!!accepted?.late,nil:!!accepted?.nil,narrative:accepted?.narrative||'',snapshot:accepted?.snapshot||null}
 })
 const accepted=departments.filter(d=>d.snapshot&&!d.duplicates),metrics={},parts=['II(A)','II(B)'].map(part=>({part,opening:0,additions:0,disposed:0,reopened:0,closing:0,confirmedPaise:0,verifiedPaise:0,adjustedPaise:0,outstandingPaise:0,unassessed:0}))
 for(const d of accepted){
  for(const [k,v] of Object.entries(d.snapshot.auditMetrics||{}))metrics[k]=(metrics[k]||0)+Number(v||0)
  for(const p of parts){const s=d.snapshot.parts.find(x=>x.part===p.part)||{};for(const k of Object.keys(p).filter(k=>k!=='part'))p[k]+=Number(s[k]||0)}
 }
 return {period:{...period},departments,metrics,parts,expected:expected.length,received:departments.filter(d=>d.latestStatus!=='Missing').length,accepted:accepted.length,missing:departments.filter(d=>d.latestStatus==='Missing').length,returned:departments.filter(d=>d.latestStatus==='Returned').length,duplicates:departments.reduce((n,d)=>n+d.duplicates,0),incomplete:accepted.length!==expected.length}
}
export function consolidationCommand(old,cmd,rows,actor,now=Date.now()){
 const period=list(rows.returnPeriods).find(p=>p.id===(old?.periodId||cmd.periodId)),action=cmd.action,at=new Date(now).toISOString()
 const permission=action==='forward'||action==='sendGovernment'?'returns.state.forward':'returns.consolidate'
 if(!period||!stateAuthority(actor,permission,rows,now)||actor.role!=='director'||(old?.revision||0)!==cmd.revision||!clean(cmd.reason)||!clean(cmd.reference))throw Error('Current statewide reviewed Director authority, period, revision, reason and reference required.')
 const history=[...list(old?.history),{action,at,by:actor.id,reason:clean(cmd.reason),reference:clean(cmd.reference)}]
 if(action==='save'){
  if(old&&(old.status!=='Draft'||old.ownerId!==actor.id))throw Error('Only the author may edit a draft consolidation.')
  const peers=list(rows.returnConsolidations).filter(x=>x.periodId===period.id)
  if(!old&&(!cmd.id||peers.some(x=>x.id===cmd.id||x.status==='Draft'||x.status==='Submitted')))throw Error('An active consolidation already exists.')
  const prior=peers.filter(x=>['Forwarded','Sent to government'].includes(x.status)).sort((a,b)=>b.version-a.version)[0]
  if(!old&&prior&&!clean(cmd.amendmentReason))throw Error('Document why a previously forwarded consolidation is being revised.')
  const snapshot=consolidateReturns(rows,period)
  if(snapshot.duplicates)throw Error('Duplicate department return versions must be resolved before consolidation.')
  if(snapshot.incomplete&&!clean(cmd.gapReasons))throw Error('Document missing/returned/unaccepted department coverage and gap reasons.')
  if(!clean(cmd.analysis))throw Error('Director analysis of serious irregularities, delays, recommendations and exceptions required.')
  return {...old,id:old?.id||cmd.id,periodId:period.id,version:old?.version||Math.max(0,...peers.map(x=>x.version))+1,previousId:old?.previousId||prior?.id||null,amendmentReason:old?.amendmentReason||clean(cmd.amendmentReason),ownerId:old?.ownerId||actor.id,status:'Draft',revision:(old?.revision||0)+1,analysis:clean(cmd.analysis),gapReasons:clean(cmd.gapReasons),preview:snapshot,history}
 }
 if(!old)throw Error('Consolidation unavailable.')
 if(action==='submit'){
  if(old.status!=='Draft'||old.ownerId!==actor.id||JSON.stringify(old.preview)!==JSON.stringify(consolidateReturns(rows,period)))throw Error('Source accepted returns changed or draft authority invalid. Refresh and reconcile before submission.')
  return {...old,status:'Submitted',revision:old.revision+1,snapshot:old.preview,submittedAt:at,submissionReference:clean(cmd.reference),history}
 }
 if(action==='forward'){
  if(old.status!=='Submitted'||old.ownerId===actor.id)throw Error('Independent State Internal Auditor forwarding required.')
  return {...old,status:'Forwarded',revision:old.revision+1,forwardedAt:at,forwardedBy:actor.id,forwardReference:clean(cmd.reference),history}
 }
 if(action==='sendGovernment'){
  if(old.status!=='Forwarded'||old.forwardedBy!==actor.id)throw Error('Only the named forwarding authority can record dispatch to government/state oversight.')
  return {...old,status:'Sent to government',revision:old.revision+1,governmentDispatch:{at,by:actor.id,reference:clean(cmd.reference),reason:clean(cmd.reason)},history}
 }
 throw Error('Unsupported consolidation action.')
}
export function directiveCommand(old,cmd,rows,actor,now=Date.now()){
 const c=list(rows.returnConsolidations).find(x=>x.id===cmd.consolidationId),meeting=list(rows.committeeMeetings).find(x=>x.id===cmd.meetingId),committee=list(rows.committees).find(x=>x.id===meeting?.committeeId),minutes=list(meeting?.minutesVersions).filter(x=>x.confirmedAt).at(-1)
 const at=new Date(now).toISOString(),reason=clean(cmd.reason)
 if(!reason||(old?.revision||0)!==cmd.revision)throw Error('Latest directive revision and reason required.')
 if(cmd.action==='register'){
  if(old||!stateAuthority(actor,'returns.directive.manage',rows,now)||!c||!['Forwarded','Sent to government'].includes(c.status)||committee?.kind!=='state'||meeting.phase!=='Minutes confirmed'||!minutes||minutes.version!==Number(cmd.minutesVersion)||!clean(cmd.reference)||!clean(cmd.text)||!date(cmd.dueDate))throw Error('Forwarded consolidation, confirmed state minutes, directive text, reference and due date required.')
  const department=c.snapshot.departments.find(x=>x.id===cmd.departmentId),owner=list(rows.users).find(u=>u.id===cmd.ownerId),a=selectedAppointment(owner,now)
  if(!department||!owner||owner.status!=='Active'||!a||!canAccess(owner,'returns.directive.respond',{departmentId:department.id},rows,now))throw Error('Select eligible appointed department owner.')
  return {id:cmd.id,consolidationId:c.id,departmentId:department.id,departmentReturnId:department.acceptedId,meetingId:meeting.id,minutesVersion:minutes.version,minutesReference:minutes.confirmationReference,reference:clean(cmd.reference),text:clean(cmd.text),dueDate:cmd.dueDate,ownerId:owner.id,ownerAppointmentId:a.id,status:'Pending',revision:1,createdAt:at,createdBy:actor.id,history:[{action:'Registered',by:actor.id,at,reason}]}
 }
 if(!old)throw Error('Directive unavailable.')
 const history=[...old.history,{action:cmd.action,by:actor.id,at,reason}]
 if(cmd.action==='respond'){
  if(old.status!=='Pending'&&old.status!=='Returned'||old.ownerId!==actor.id||selectedAppointment(actor,now)?.id!==old.ownerAppointmentId||!canAccess(actor,'returns.directive.respond',old,rows,now))throw Error('Current appointed owner required.')
  return {...old,status:'Submitted',response:reason,revision:old.revision+1,history}
 }
 if(['close','return'].includes(cmd.action)){
  if(!stateAuthority(actor,'returns.directive.manage',rows,now)||old.status!=='Submitted'||old.ownerId===actor.id||!clean(cmd.reference))throw Error('Independent state review and reference required.')
  return {...old,status:cmd.action==='close'?'Completed':'Returned',decisionReference:clean(cmd.reference),revision:old.revision+1,history}
 }
 throw Error('Unsupported directive action.')
}

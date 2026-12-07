import {currentCommitteeMember} from './committeeRules.js'
import {canAccess} from './scopeRules.js'
import {canAction,hasWorkflowAuthority,hasStateAuthority,isAdministrator} from './permissions.js'
import {selectedAppointment,indiaDay} from './appointmentRules.js'
import {objectionRegister} from './dispositionRules.js'
import {recoveryTotals} from './recoveryRules.js'
const list=v=>Array.isArray(v)?v:[]
const clean=v=>String(v??'').trim()
const DAY=86400000
export const eventDay=v=>{const t=Date.parse(v);return Number.isFinite(t)?indiaDay(t):''}
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
const fmt=(y,m,d)=>new Date(Date.UTC(y,m,d)).toISOString().slice(0,10)
export function returnPeriod(fy,kind,number){
 const y=Number(fy),n=Number(number)
 if(!Number.isInteger(y)||y<2000||y>2100||!['Monthly','Quarterly'].includes(kind)||!Number.isInteger(n)||n<1||n>(kind==='Monthly'?12:4))throw Error('Choose valid April–March FY and period.')
 const step=kind==='Monthly'?1:3,start=3+(n-1)*step
 return {id:'return-period:'+y+':'+kind+':'+n,fiscalYear:y+'-'+String(y+1).slice(-2),fy:y,kind,number:n,from:fmt(y,start,1),to:fmt(y,start+step,0)}
}
const reviewed=(actor,action,rows,now)=>hasWorkflowAuthority(actor,now)&&canAction(actor,action,rows.rolePermissions,now)
export function periodCommand(old,cmd,rows,actor,now=Date.now()){
 if(!reviewed(actor,'returns.period.manage',rows,now)||!hasStateAuthority(actor,now))throw Error('Statewide reviewed period authority required.')
 const p=returnPeriod(cmd.fy,cmd.kind,cmd.number)
 if(cmd.id!==p.id||(old?.revision||0)!==cmd.revision||!date(cmd.dueDate)||cmd.dueDate<p.to||!clean(cmd.reference)||!clean(cmd.reason))throw Error('Document approved due date, order and reason with latest revision.')
 return {...p,dueDate:cmd.dueDate,reference:clean(cmd.reference),reason:clean(cmd.reason),revision:(old?.revision||0)+1,history:[...list(old?.history),{by:actor.id,at:new Date(now).toISOString(),dueDate:cmd.dueDate,reference:clean(cmd.reference),reason:clean(cmd.reason)}]}
}
const between=(v,p)=>{const d=eventDay(v);return d&&d>=p.from&&d<=p.to}
const byEnd=(v,p)=>{const d=eventDay(v);return d&&d<=p.to}
export function recoveryAsOf(f,to){
 const assessments=list(f.recoveryAssessmentHistory).filter(a=>eventDay(a.at)&&eventDay(a.at)<=to).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at))
 const assessment=assessments.at(-1),ledger=list(f.recoveryLedger).flatMap(r=>{
  if(r.kind==='Receipt'){
   if(!eventDay(r.submittedAt)||eventDay(r.submittedAt)>to)return []
   return [{...r,state:eventDay(r.verifiedAt)&&eventDay(r.verifiedAt)<=to?r.state:'Pending'}]
  }
  return eventDay(r.at)&&eventDay(r.at)<=to?[r]:[]
 })
 return recoveryTotals({...f,confirmedRecoverablePaise:assessment?.amount??null,recoveryLedger:ledger})
}
export function outstandingAt(f,to){
 if(f.lifecycleVersion!==1||!eventDay(f.issuedAt)||eventDay(f.issuedAt)>to)return false
 return list(f.dispositionHistory).filter(h=>eventDay(h.at)&&eventDay(h.at)<=to).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)).at(-1)?.type!=='Disposed'
}
export function returnSnapshot(rows,departmentId,p){
 const audits=list(rows.audits).filter(a=>a.departmentId===departmentId),findings=list(rows.findings).filter(f=>f.departmentId===departmentId),official=findings.filter(f=>f.lifecycleVersion===1&&byEnd(f.issuedAt,p)&&['II(A)','II(B)'].includes(f.part))
 const plans=list(rows.annualPlans).filter(a=>a.departmentId===departmentId&&a.status==='Approved'&&byEnd(a.approvedAt,p))
 const latestPlanItems=new Map();for(const plan of [...plans].sort((a,b)=>Date.parse(a.approvedAt)-Date.parse(b.approvedAt)))for(const item of list(plan.items))if(item.auditId)latestPlanItems.set(item.auditId,item)
 const planIds=new Set([...latestPlanItems.values()].filter(i=>between(i.startDate,p)).map(i=>i.auditId))
 const officialReports=list(rows.reports).filter(r=>r.departmentId===departmentId&&r.status==='Final'&&r.officialInspection&&byEnd(r.issuedAt,p))
 const firstIssue=new Map();for(const report of [...officialReports].sort((a,b)=>Date.parse(a.issuedAt)-Date.parse(b.issuedAt)))if(!firstIssue.has(report.auditId))firstIssue.set(report.auditId,report)
 const issuedIds=[...firstIssue.values()].filter(r=>between(r.issuedAt,p)).map(r=>r.auditId)
 const auditMetrics={planned:planIds.size,started:audits.filter(a=>between(a.startedAt,p)).length,fieldworkComplete:audits.filter(a=>between(a.completedAt,p)).length,issued:issuedIds.length,closed:audits.filter(a=>between(a.closedAt,p)).length,unknownHistorical:audits.filter(a=>['Completed','Closed'].includes(a.status)&&!a.completedAt||a.status==='Closed'&&!a.closedAt).length}
 const groups=objectionRegister(official,p.from,p.to)
 const parts=['II(A)','II(B)'].map(part=>{const g=groups.find(g=>g.part===part)||{opening:0,additions:0,disposed:0,reopened:0,closing:0}
  const fs=official.filter(f=>f.part===part),open=fs.filter(f=>outstandingAt(f,p.to)),sums=fs.map(f=>recoveryAsOf(f,p.to))
  return {part,opening:g.opening,additions:g.additions,disposed:g.disposed,reopened:g.reopened,closing:g.closing,amountInvolvedPaise:fs.reduce((n,f)=>n+Math.round((f.amountInvolved||0)*100),0),confirmedPaise:sums.reduce((n,x)=>n+(x.confirmed||0),0),verifiedPaise:sums.reduce((n,x)=>n+x.verified,0),adjustedPaise:sums.reduce((n,x)=>n+x.adjusted,0),outstandingPaise:sums.reduce((n,x)=>n+(x.balance||0),0),unassessed:sums.filter(x=>x.confirmed===null).length,aging:[0,31,91,366].map((min,i)=>open.filter(f=>{const age=Math.floor((Date.parse(p.to)-Date.parse(eventDay(f.issuedAt)))/DAY);return age>=min&&age<([31,91,366,Infinity][i])}).length)}
 })
 const legacyUnknown=findings.filter(f=>f.lifecycleVersion!==1).length,unclassified=findings.filter(f=>f.lifecycleVersion===1&&byEnd(f.issuedAt,p)&&!['II(A)','II(B)'].includes(f.part)).length
 const nilEligible=!Object.entries(auditMetrics).some(([k,v])=>k!=='unknownHistorical'&&v)&&parts.every(x=>!x.opening&&!x.additions&&!x.disposed&&!x.reopened&&!x.closing)&&!legacyUnknown&&!unclassified&&!auditMetrics.unknownHistorical
 return {period:{id:p.id,kind:p.kind,from:p.from,to:p.to,fiscalYear:p.fiscalYear,dueDate:p.dueDate,reference:p.reference,revision:p.revision},departmentId,auditMetrics,parts,legacyUnknown,unclassified,nilEligible,support:{planIds:plans.map(a=>a.id),auditIds:audits.filter(a=>planIds.has(a.id)||[a.startedAt,a.completedAt,a.closedAt].some(v=>between(v,p))||issuedIds.includes(a.id)).map(a=>a.id),reportIds:officialReports.filter(r=>between(r.issuedAt,p)).map(r=>r.id),paraIds:official.map(f=>f.id)}}
}
export function monthlyReviewOptions(record,rows,actor,now=Date.now()){
 const p=list(rows.returnPeriods).find(p=>p.id===record?.periodId)
 if(p?.kind!=='Monthly'||!record?.snapshot||!['Submitted','Accepted'].includes(record.status)||!canAccess(actor,'view',record,rows,now))return []
 return list(rows.committeeMeetings).flatMap(m=>{
  const c=list(rows.committees).find(c=>c.id===m.committeeId),member=currentCommitteeMember(c,actor,rows,now),minutes=list(m.minutesVersions).filter(v=>v.confirmedAt).at(-1)
  return c?.kind==='ordinary'&&c.departmentId===record.departmentId&&['chair','secretary'].includes(member?.seat)&&m.phase==='Minutes confirmed'&&minutes&&m.date>=p.to&&Date.parse(minutes.confirmedAt)>=Date.parse(record.submittedAt)&&!list(record.committeeReviews).some(x=>x.meetingId===m.id&&x.minutesVersion===minutes.version)?[{meetingId:m.id,minutesVersion:minutes.version,date:m.date,reference:minutes.confirmationReference}]:[]
 })
}
export function departmentReturnCommand(old,cmd,rows,actor,now=Date.now()){
 if(cmd.action==='committeeReview'){
  const option=monthlyReviewOptions(old,rows,actor,now).find(x=>x.meetingId===cmd.meetingId&&x.minutesVersion===Number(cmd.minutesVersion))
  if(!option||old.revision!==cmd.revision||!clean(cmd.reason)||!clean(cmd.reference))throw Error('A current named committee chair or secretary, latest confirmed monthly review minutes, reference and reason required.')
  const entry={...option,reference:clean(cmd.reference),minutesReference:option.reference,reason:clean(cmd.reason),by:actor.id,at:new Date(now).toISOString(),returnVersion:old.version}
  return {...old,revision:old.revision+1,committeeReviews:[...list(old.committeeReviews),entry],history:[...list(old.history),{...entry,action:'committeeReview'}]}
 }
 const p=list(rows.returnPeriods).find(p=>p.id===(old?.periodId||cmd.periodId)),departmentId=old?.departmentId||cmd.departmentId,subject={departmentId}
 const action=cmd.action,review=['accept','return'].includes(action),permission=review?'returns.review':'returns.prepare'
 if(!p||!reviewed(actor,permission,rows,now)||!canAccess(actor,permission,subject,rows,now)||!list(rows.departments).some(d=>d.id===departmentId&&d.status!=='Inactive')||(old?.revision||0)!==cmd.revision||!clean(cmd.reason))throw Error('Current reviewed department authority, configured period, latest revision and reason required.')
 const at=new Date(now).toISOString(),event={action,by:actor.id,at,reason:clean(cmd.reason)},records=list(rows.departmentReturns).filter(x=>x.departmentId===departmentId&&x.periodId===p.id)
 if(action==='save'){
  if(old&&(!['Draft','Returned'].includes(old.status)||old.ownerId!==actor.id))throw Error('Only the owner may edit a draft or returned version.')
  const prior=records.filter(x=>x.status==='Accepted').sort((a,b)=>b.version-a.version)[0]
  if(!old&&records.some(x=>['Draft','Returned','Submitted'].includes(x.status)))throw Error('An active return already exists for this department and period.')
  if(!old&&prior&&!clean(cmd.amendmentReason))throw Error('Record why an accepted return needs a new version.')
  if(!old&&(!cmd.id||records.some(x=>x.id===cmd.id)))throw Error('Unique return ID required.')
  const snapshot=returnSnapshot(rows,departmentId,p)
  if(cmd.nil&&!snapshot.nilEligible)throw Error('Nil return is not supported by the dated source ledger.')
  return {...old,id:old?.id||cmd.id,periodId:p.id,departmentId,version:old?.version||Math.max(0,...records.map(x=>x.version))+1,ownerId:old?.ownerId||actor.id,ownerName:old?.ownerName||actor.name,status:'Draft',revision:(old?.revision||0)+1,nil:!!cmd.nil,narrative:clean(cmd.narrative),amendmentReason:old?.amendmentReason||clean(cmd.amendmentReason),previousAcceptedId:old?.previousAcceptedId||prior?.id||null,preview:snapshot,history:[...list(old?.history),event]}
 }
 if(!old)throw Error('Return unavailable.')
 if(action==='submit'){
  if(!['Draft','Returned'].includes(old.status)||old.ownerId!==actor.id||indiaDay(now)<=p.to)throw Error('Only the owner may submit after the period closes.')
  const snapshot=returnSnapshot(rows,departmentId,p)
  if(old.nil&&!snapshot.nilEligible)throw Error('Source ledger changed; nil return no longer valid.')
  if(JSON.stringify(snapshot)!==JSON.stringify(old.preview))throw Error('Source ledger or period configuration changed. Refresh draft and review before submission.')
  if((snapshot.legacyUnknown||snapshot.unclassified||snapshot.auditMetrics.unknownHistorical||snapshot.parts.some(x=>x.unassessed))&&!clean(old.narrative))throw Error('Explain unknown, unclassified or unassessed exceptions before submission.')
  return {...old,status:'Submitted',revision:old.revision+1,submittedAt:at,late:indiaDay(now)>p.dueDate,snapshot,history:[...old.history,event]}
 }
 if(review){
  if(old.status!=='Submitted'||actor.id===old.ownerId||(actor.role!=='director'&&!isAdministrator(actor,now))||!clean(cmd.reference))throw Error('Independent Director decision and official reference required.')
  return {...old,status:action==='accept'?'Accepted':'Returned',revision:old.revision+1,reviewerId:actor.id,reviewedAt:at,decisionReference:clean(cmd.reference),history:[...old.history,{...event,reference:clean(cmd.reference)}]}
 }
 throw Error('Unsupported return action.')
}

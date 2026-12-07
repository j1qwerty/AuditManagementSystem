import {referenceVisible} from './referenceRules.js'
import {correspondenceVisible,correspondenceOptions} from './correspondenceRules.js'
import {officialRecipients,referralProjection} from './officialCommunicationRules.js'
import {dispositionProjection} from './dispositionRules.js'
import {committeeProjection} from './committeeRules.js'
import {projectAudience,publicUser} from './audienceRules.js'
import {noticeVisible,noticeProjection,eligibleNoticeRecipients} from './noticeRules.js'
import {documentAccess} from './documentRules.js'
import {canAction,activeRole} from './permissions.js'
import {resolveActor,selectedAppointment} from './appointmentRules.js'
import {officeIdentity} from './officeDirectory.js'
export function messageParticipant(userId,m){return m.from===userId||(m.to||[]).includes(userId)}
const list=v=>Array.isArray(v)?v:[]
// Resolve from stable parent IDs, not display labels or the user's posting.
export function scopeSubject(record,workspace={}){
 if(!record)return null
 const audits=list(workspace.audits),departments=list(workspace.departments)
 const audit=record.auditId?audits.find(a=>a.id===record.auditId):audits.find(a=>a.id===record.id)
 if(record.auditId&&!audit)return null
 if(audit&&record.departmentId&&record.departmentId!==audit.departmentId)return null
 if(audit&&record.unitId&&record.unitId!==audit.unitId)return null
 const departmentId=audit?.departmentId||record.departmentId||(departments.some(d=>d.id===record.id)?record.id:null)
 const dept=departments.find(d=>d.id===departmentId)
 if(!dept)return null
 const unitId=audit?.unitId||record.unitId||record.officeId||null
 const unit=unitId?list(dept.units).find(u=>u.id===unitId):null
 if(unitId&&!unit)return null
 const office=unit?officeIdentity(dept,unit):null
 return {departmentId:dept.id,department:dept,auditId:audit?.id||(!record.auditId&&record.code&&record.title?record.id:null),unitId:unit?.id||null,districtId:office?.districtRecord?.verified?office.districtId:null,divisionId:office?.divisionId||null}
}
function withinOffice(subject,id){
 let u=list(subject.department.units).find(u=>u.id===subject.unitId)
 const seen=new Set()
 while(u&&!seen.has(u.id)){if(u.id===id)return true;seen.add(u.id);u=list(subject.department.units).find(p=>p.id===u.parentId)}
 return false
}
export function grantMatches(grant,record,workspace){
 if(!grant)return false
 const s=scopeSubject(record,workspace)
 if(!s||grant.departmentId&&grant.departmentId!==s.departmentId)return false
 switch(grant.scopeKind){
  case 'state':return grant.scopeId==='UP'
  case 'department':return s.departmentId===grant.scopeId
  case 'division':return s.divisionId===grant.scopeId
  case 'district':return s.districtId===grant.scopeId
  case 'office':return withinOffice(s,grant.scopeId)
  case 'audit':return s.auditId===grant.scopeId
  default:return false
 }
}
export function inDepartmentScope(user,record,workspace={},asOf=Date.now()){
 if(!user)return false
 if(user.appointmentMode==='Reviewed')return grantMatches(selectedAppointment(user,asOf),record,workspace)
 return user.role!=='coordinator'||!!user.departmentId&&record?.departmentId===user.departmentId
}
export function canAccess(user,action,record,workspace={},asOf=Date.now()){
 const actor=resolveActor(user,asOf)
 if(!activeRole(actor,asOf)||!record)return false
 if(action!=='view'&&!canAction(user,action,workspace.rolePermissions||[],asOf))return false
 if(!inDepartmentScope(actor,record,workspace,asOf))return false
 if(['audit.approve','report.approve'].includes(action)&&(record.generatedBy===actor.id||record.lastEditedBy===actor.id||record.submittedBy===actor.id))return false
 return true
}
export function assertAccess(user,action,record,workspace,asOf=Date.now()){
 if(!canAccess(user,action,record,workspace,asOf))throw Error('This action or record is outside your current appointment scope.')
}
export function assertScope(user,record,workspace={}){
 if(!inDepartmentScope(user,record,workspace))throw Error('This record is outside your department or appointment scope.')
}
export const SCOPED_STORES=['audits','findings','observations','reports','documents','transactions','departments','commsLogs','auditees','coverageSnapshots','annualPlans','riskAssessments','auditManuals','recordRequests','departmentReturns','returnDirectives']
export function scopedStores(store,readStores){
 return SCOPED_STORES.includes(store)?[...new Set([...readStores,'users','rolePermissions','audits','departments'])]:readStores
}
export function guardScopeWrite(rows,expected,store,old,next){
 if(!SCOPED_STORES.includes(store))return
 const live=rows.users.find(u=>u.id===expected?.id)
 if(!live||live.status!=='Active')throw Error('Your account is no longer active.')
 if(live.appointmentMode!=='Reviewed')return
 const a=selectedAppointment(live)
 if(!a||a.id!==expected?.appointment?.id)throw Error('Your appointment changed. Reopen the form before saving.')
 for(const record of [old,next].filter(Boolean))assertAccess(live,'view',record,rows)
}
const rowsOwn=(rows,fn)=>list(rows).filter(fn)
function reviewedWorkspace(data,user,messages,documents,notices){
 const view=r=>canAccess(user,'view',r,data)
 const audits=rowsOwn(data.audits,view),ids=new Set(audits.map(a=>a.id))
 const departments=list(data.departments).flatMap(d=>{
  if(view(d))return [d]
  const auditUnits=new Set(audits.filter(a=>a.departmentId===d.id).map(a=>a.unitId).filter(Boolean))
  const units=list(d.units).filter(u=>view({departmentId:d.id,unitId:u.id})||auditUnits.has(u.id))
  if(!units.length&&!audits.some(a=>a.departmentId===d.id))return []
  const unitIds=new Set(units.map(u=>u.id)),studyIds=new Set(audits.filter(a=>a.departmentId===d.id).map(a=>a.studyId).filter(Boolean))
  return [{...d,units,systemStudies:list(d.systemStudies).filter(s=>studyIds.has(s.id)||unitIds.has(s.unitId)&&view({departmentId:d.id,unitId:s.unitId}))}]
 })
 const departmentsById=new Set(departments.map(d=>d.id))
 const reports=rowsOwn(data.reports,view)
 const reportIds=new Set(reports.map(r=>r.id))
 const notificationVisible=n=>{
  if(n.userId!=='*'&&n.userId!==user.id)return false
  const link=String(n.link||'').replace(/^#/,'')
  if(link.startsWith('/audit/'))return ids.has(link.split(/[/?]/)[2])
  if(link.startsWith('/department/'))return departmentsById.has(link.split(/[/?]/)[2])
  if(link.startsWith('/findings?referral='))return (data.incomingReferrals||[]).some(x=>x.id===new URLSearchParams(link.split('?')[1]).get('referral'))
  if(link==='/committees')return committeeProjection(data,user).committeeMeetings.some(m=>n.id.startsWith(m.id+':')&&m.invited.some(i=>i.userId===user.id&&i.appointmentId===user.appointment?.id))
  if(link.startsWith('/inbox?letter='))return list(data.correspondence).some(x=>x.id===new URLSearchParams(link.split('?')[1]).get('letter')&&correspondenceVisible(x,user,data))
  if(link.startsWith('/notices/'))return notices.some(x=>x.id===link.split(/[/?]/)[2])
  if(link.startsWith('/reports?'))return reportIds.has(new URLSearchParams(link.split('?')[1]).get('report'))
  if(link.startsWith('/messages?'))return messages.some(m=>m.threadId===new URLSearchParams(link.split('?')[1]).get('thread'))
  return link==='/messages'||link==='/profile'
 }
 const state=selectedAppointment(user)?.scopeKind==='state'
 const contacts=new Set([user.id,...audits.flatMap(a=>[a.leadAuditorId,...list(a.team).map(t=>t.userId)]),...messages.flatMap(m=>[m.from,...list(m.to)])])
 const users=rowsOwn(data.users,u=>contacts.has(u.id)||u.status==='Active'&&(state||audits.some(a=>canAccess(u,'view',a,data)&&u.appointmentMode==='Reviewed')||departments.some(d=>u.departmentId===d.id&&(!u.officeId||d.units?.some(unit=>unit.id===u.officeId)))))
 return {...data,users,departments,audits,auditees:rowsOwn(data.auditees,view),coverageSnapshots:rowsOwn(data.coverageSnapshots,view),annualPlans:rowsOwn(data.annualPlans,view),riskAssessments:rowsOwn(data.riskAssessments,view),auditManuals:rowsOwn(data.auditManuals,view),recordRequests:rowsOwn(data.recordRequests,view),departmentReturns:rowsOwn(data.departmentReturns,view),findings:rowsOwn(data.findings,view),observations:rowsOwn(data.observations,view),reports,
  documents:documents.filter(view),transactions:rowsOwn(data.transactions,view),messages,notices,
  notifications:rowsOwn(data.notifications,notificationVisible),teams:state?data.teams:[],
  commsLogs:rowsOwn(data.commsLogs,r=>ids.has(r.auditId)),activity:[],emailOutbox:[],loginEvents:[]}
}
export function visibleWorkspace(data,user){
 if(!user)return {...data,committees:[],committeeMeetings:[],committeeCandidates:[],users:list(data.users).map(publicUser)}
 const actor=resolveActor(user)
 data={...data,returnConsolidations:actor.appointment?.scopeKind==='state'&&actor.appointment?.scopeId==='UP'?list(data.returnConsolidations).filter(x=>x.status!=='Draft'||x.ownerId===actor.id):[],returnDirectives:list(data.returnDirectives).filter(x=>actor.appointment?.scopeKind==='state'&&actor.appointment?.scopeId==='UP'||x.ownerId===actor.id&&actor.appointment?.id===x.ownerAppointmentId&&canAccess(actor,'view',x,data)),departmentReturns:list(data.departmentReturns).filter(x=>actor.role!=='coordinator'&&actor.role!=='junior'&&(actor.role==='admin'||canAccess(actor,'view',x,data))&&(x.status!=='Draft'&&x.status!=='Returned'||x.ownerId===actor.id||actor.role==='admin')),...referralProjection(data,actor),paraDispositionOptions:dispositionProjection(data,actor),officialRecipientOptions:list(data.findings).filter(f=>f.lifecycleVersion===1&&canAccess(actor,'view',f,data)&&actor.role!=='coordinator').map(f=>({id:f.id,recipients:officialRecipients(f,data)})),...committeeProjection(data,actor)}
 const messages=rowsOwn(data.messages,m=>messageParticipant(actor.id,m))
 const documents=rowsOwn(data.documents,d=>documentAccess(actor,d))
 const notices=rowsOwn(data.notices,n=>noticeVisible(actor,n)).map(n=>noticeProjection(n,actor))
 data={...data,retentionRecords:actor.role==='admin'?list(data.retentionRecords):[],ruleReferences:list(data.ruleReferences).filter(x=>referenceVisible(x,actor,data)),correspondence:list(data.correspondence).filter(c=>correspondenceVisible(c,actor,data)),correspondenceOptions:correspondenceOptions(data,actor),noticeRecipientOptions:eligibleNoticeRecipients(actor,data)}
 if(actor.appointmentMode==='Reviewed')return projectAudience(reviewedWorkspace(data,actor,messages,documents,notices),actor)
 if(actor.role!=='coordinator')return projectAudience({...data,messages,documents,notices},actor)
 const own=rows=>rowsOwn(rows,r=>inDepartmentScope(actor,r))
 const audits=own(data.audits),ids=new Set(audits.map(a=>a.id))
 return projectAudience({...data,messages,documents,notices,departments:rowsOwn(data.departments,d=>d.id===actor.departmentId),audits,findings:own(data.findings),observations:own(data.observations),reports:own(data.reports),transactions:own(data.transactions),commsLogs:rowsOwn(data.commsLogs,l=>ids.has(l.auditId)||(l.recipients||[]).some(r=>r.userId===actor.id)),activity:[],emailOutbox:[],loginEvents:[]},actor)
}
export function threadParticipants(messages,threadId,userId){const thread=messages.filter(m=>m.threadId===threadId);if(!thread.length||!thread.some(m=>messageParticipant(userId,m)))throw new Error('Conversation unavailable.');return [...new Set(thread.filter(m=>messageParticipant(userId,m)).flatMap(m=>[m.from,...(m.to||[])]))]}
export function mergeReader(record,userId){return {...record,readBy:[...new Set([...(record.readBy||[]),userId])]}}

 // Restrict a historical report's presentation to rows visible in the live scope.
 // Do not mutate the immutable stored signature payload. A06 narrows issuance itself.
export function scopedReportSource(source,live,user){
 if(user?.appointmentMode!=='Reviewed')return source
 const audits=new Set(list(live.audits).map(a=>a.id)),depts=new Set(list(live.departments).map(d=>d.id))
 return {...source,audits:list(source.audits).filter(a=>audits.has(a.id)),departments:list(source.departments).filter(d=>depts.has(d.id)),findings:list(source.findings).filter(f=>audits.has(f.auditId)),observations:list(source.observations).filter(o=>audits.has(o.auditId))}
}

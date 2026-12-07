import {evidenceParaIds} from './evidenceProvenance.js'
import {currentCommitteeMember,committeeMemberEligible,committeePolicyReady,eligibleCommitteePara} from './committeeRules.js'
import {indiaDay} from './appointmentRules.js'
import {canAccess} from './scopeRules.js'
import {recoveryTotals} from './recoveryRules.js'
import {evidenceAttachments,evidenceVersions} from './evidenceFiles.js'

const list=v=>Array.isArray(v)?v:[]
const clean=v=>String(v??'').trim()
const validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
export const DECISIONS=['Dispose','Defer','Further evidence','Escalate','Other']
export function latestAgenda(m){return list(m.agendaVersions).at(-1)}
export function latestConfirmedMinutes(m){return list(m.minutesVersions).filter(v=>v.confirmedAt).at(-1)}
export function caseSnapshot(c,f,rows,actor,recommendation,now){
 if(!eligibleCommitteePara(c,f)||!canAccess(actor,'view',f,rows,Date.parse(now)))throw Error('This issued para is not eligible for this committee or appointment.')
 const audit=list(rows.audits).find(a=>a.id===f.auditId&&a.departmentId===f.departmentId)
 const report=list(rows.reports).find(r=>r.id===f.issuedReportId&&r.auditId===f.auditId&&r.departmentId===f.departmentId&&r.status==='Final'&&r.version===f.issuedReportVersion&&r.officialInspection)
 const original=report?.snapshot?.inputs?.findings?.find(p=>p.id===f.id&&p.officialNumber===f.officialNumber&&p.part===f.part)
 if(!audit||!report||!original||!clean(recommendation))throw Error('Issued report snapshot and reviewer recommendation are required.')
 const replies=list(f.replyVersions).filter(v=>v.submittedAt).map(v=>({version:v.version,text:v.text,nil:v.nil,reference:v.reference,owner:v.owner,actionDue:v.actionDue,state:v.state,submittedBy:v.submittedBy,submittedAt:v.submittedAt,verifiedBy:v.verifiedBy,verifiedAt:v.verifiedAt,reviewReason:v.reviewReason,files:list(v.files).map(x=>({name:x.name}))}))
 const freeze=list(audit.evidenceFreezeHistory).at(-1)
 // Restricted/internal evidence and GPS are never copied into the shared case packet.
 // The case packet references frozen office-shareable evidence versions, not raw files.
 const evidence=list(audit.evidence).filter(e=>evidenceParaIds(e).includes(f.id)&&e.classification==='Office-shareable').flatMap(e=>{
  const record=freeze?.records?.find(x=>x.id===e.id&&x.provenanceRevision===(e.provenanceRevision||0))
  if(!record)return []
  return evidenceAttachments(e).flatMap(a=>evidenceVersions(a).filter(v=>v.fileId&&!v.missing&&record.attachments.some(x=>x.id===a.id&&x.fileIds.includes(v.fileId))).map(v=>({name:v.name,version:v.v,sha256:v.sha256||null,reference:e.documentReference||'',date:e.documentDate||''})))
 })
 return {id:f.id,revision:f.revision||0,auditId:f.auditId,departmentId:f.departmentId,unitId:f.unitId,reportId:report.id,reportVersion:report.version,dispatchReference:report.dispatch?.number||'',issuedAt:f.issuedAt,officialNumber:f.officialNumber,part:f.part,title:original.title||f.title,description:original.description||'',ruleReference:original.ruleReference||'',amountInvolved:original.amountInvolved??f.amountInvolved??0,replies,evidence,recovery:recoveryTotals(f),recommendation:clean(recommendation),preparedBy:actor.id,preparedAt:now}
}
function presentMembers(c,m,ids,rows,now){
 if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error('Record distinct attending members.')
 const meetingDay=Date.parse(m.date+'T12:00:00+05:30')
 const members=ids.map(id=>c.members.find(x=>x.userId===id))
 if(members.some(x=>!x||!m.invited.some(i=>i.userId===x.userId&&i.appointmentId===x.appointmentId)||!committeeMemberEligible(x,c,rows,now)||!committeeMemberEligible(x,c,rows,meetingDay)))throw Error('Attendance must use live invited appointments valid on the meeting date.')
 if(members.some(x=>x.seat==='alternate'&&ids.includes(x.alternateFor)))throw Error('A primary member and alternate cannot both occupy the same seat.')
 return members
}
export function committeeProceedingCommand(m,c,cmd,rows,actor,now=Date.now()){
 const member=currentCommitteeMember(c,actor,rows,now),stamp=new Date(now).toISOString()
 if(!m||m.committeeId!==c?.id||!member||m.revision!==cmd.revision)throw Error('Current named appointment and latest meeting revision required.')
 const secretary=member.seat==='secretary',chair=member.seat==='chair',phase=m.phase||'Draft agenda',agenda=latestAgenda(m),base={...m,revision:m.revision+1},reason=clean(cmd.reason)
 if(cmd.action==='addCase'||cmd.action==='removeCase'){
  if(!secretary||!['Draft agenda','Agenda published'].includes(phase)||!reason)throw Error('Only the named secretary may amend the pre-proceedings agenda with reason.')
  const previous=list(agenda?.cases)
  let cases
  if(cmd.action==='addCase'){
   const f=list(rows.findings).find(f=>f.id===cmd.findingId)
   if(previous.some(x=>x.id===cmd.findingId))throw Error('Para is already in this agenda.')
   cases=[...previous,caseSnapshot(c,f,rows,actor,cmd.recommendation,stamp)]
  }else{
   if(!previous.some(x=>x.id===cmd.findingId))throw Error('Agenda case unavailable.')
   cases=previous.filter(x=>x.id!==cmd.findingId)
  }
  return {...base,phase:'Draft agenda',agendaVersions:[...list(m.agendaVersions),{version:(agenda?.version||0)+1,cases,reason,by:actor.id,at:stamp}]}
 }
 if(cmd.action==='publish'){
  if(!secretary||phase!=='Draft agenda'||!agenda?.cases.length||!reason)throw Error('A non-empty draft agenda and publication reference are required.')
  for(const item of agenda.cases){const live=list(rows.findings).find(f=>f.id===item.id);if(!eligibleCommitteePara(c,live)||live.revision!==item.revision||live.issuedReportId!==item.reportId||live.issuedReportVersion!==item.reportVersion)throw Error('A para changed; remove and refresh the case before publication.')}
  return {...base,phase:'Agenda published',agendaVersions:[...m.agendaVersions.slice(0,-1),{...agenda,publishedAt:stamp,publishedBy:actor.id,publicationReference:reason}]}
 }
 if(cmd.action==='attendance'){
  if(!secretary||!['Agenda published','Proceedings'].includes(phase)||!agenda?.publishedAt||m.date>indiaDay(now))throw Error('Publish the agenda and wait until the scheduled meeting date.')
  const members=presentMembers(c,m,cmd.attendance,rows,now)
  if(!members.some(x=>x.userId===actor.id))throw Error('The recording secretary must attend.')
  return {...base,phase:'Proceedings',attendance:members.map(x=>({userId:x.userId,appointmentId:x.appointmentId,seat:x.seat,alternateFor:x.alternateFor||null})),attendanceRecordedBy:actor.id,attendanceAt:stamp,offlineReference:clean(cmd.offlineReference)}
 }
 if(cmd.action==='decide'){
  if(!secretary||phase!=='Proceedings'||!agenda?.cases.some(x=>x.id===cmd.findingId)||!DECISIONS.includes(cmd.decision)||!reason||!clean(cmd.owner)||!validDate(cmd.dueDate)||!clean(cmd.voteReference))throw Error('Record the case decision, reason, action owner, due date and recorded voting outcome.')
  if(c.kind==='state'&&cmd.decision==='Dispose')throw Error('State oversight directives do not dispose individual paras.')
  const recused=[...new Set(list(cmd.recused))]
  if(recused.some(id=>!list(m.attendance).some(a=>a.userId===id)))throw Error('Recusal must refer to an attendee.')
  const decision={findingId:cmd.findingId,decision:cmd.decision,reason,owner:clean(cmd.owner),dueDate:cmd.dueDate,voteReference:clean(cmd.voteReference),recused,by:actor.id,at:stamp,sourceOrderRef:c.orderRef}
  return {...base,decisions:[...list(m.decisions).filter(x=>x.findingId!==cmd.findingId),decision]}
 }
 if(cmd.action==='submitMinutes'){
  if(!secretary||phase!=='Proceedings'||!agenda?.cases.length||agenda.cases.some(x=>!list(m.decisions).some(d=>d.findingId===x.id))||!reason)throw Error('Record decisions for every case and a minutes reference.')
  const version=(list(m.minutesVersions).at(-1)?.version||0)+1
  return {...base,phase:'Minutes review',minutesVersions:[...list(m.minutesVersions),{version,agendaVersion:agenda.version,cases:agenda.cases,decisions:list(m.decisions),attendance:list(m.attendance),conflicts:list(m.conflicts),sourceOrderRef:c.orderRef,policyRef:c.policyRef,reference:reason,offlineReference:m.offlineReference||'',correctionReason:m.correctionReason||'',submittedBy:actor.id,submittedAt:stamp}]}
 }
 if(cmd.action==='returnMinutes'){
  const draft=list(m.minutesVersions).at(-1)
  if(!chair||phase!=='Minutes review'||!draft||draft.confirmedAt||!reason)throw Error('Only the current chair may return submitted minutes with reason.')
  return {...base,phase:'Proceedings',minutesVersions:[...m.minutesVersions.slice(0,-1),{...draft,returnedAt:stamp,returnedBy:actor.id,returnReason:reason}]}
 }
 if(cmd.action==='confirmMinutes'){
  const draft=list(m.minutesVersions).at(-1)
  if(!chair||phase!=='Minutes review'||!draft||draft.confirmedAt||draft.returnedAt||draft.submittedBy===actor.id||!committeePolicyReady(c)||!reason)throw Error('Independent chair confirmation, documented quorum/recusal/voting policy and confirmation reference required.')
  const members=presentMembers(c,m,draft.attendance.map(x=>x.userId),rows,now)
  if(!members.some(x=>x.userId===actor.id))throw Error('The confirming chair must have attended.')
  const conflicts=new Set(list(m.conflicts).map(x=>x.userId))
  for(const d of draft.decisions){
   const absent=new Set([...conflicts,...d.recused])
   if(absent.has(actor.id)||members.filter(x=>!absent.has(x.userId)).length<c.quorum)throw Error('Chair recusal or insufficient non-recused quorum for a case.')
  }
  return {...base,status:'Confirmed',phase:'Minutes confirmed',minutesVersions:[...m.minutesVersions.slice(0,-1),{...draft,confirmedAt:stamp,confirmedBy:actor.id,confirmedAppointmentId:member.appointmentId,confirmationReference:reason}]}
 }
 if(cmd.action==='amendMinutes'){
  if(!secretary||phase!=='Minutes confirmed'||!reason)throw Error('The secretary must record a correction reason for confirmed minutes.')
  return {...base,phase:'Proceedings',correctionReason:reason,status:'Scheduled'}
 }
 throw Error('Unsupported committee proceedings command.')
}

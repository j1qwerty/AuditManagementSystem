import {resolveActor,indiaDay,selectedAppointment} from './appointmentRules.js'
import {canAccess} from './scopeRules.js'
import {officeRecipient} from './requestRules.js'
const list=v=>Array.isArray(v)?v:[]
const clean=v=>String(v??'').trim()
const DAY=86400000
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
export const outstandingOfficial=f=>f?.lifecycleVersion===1&&!!f.issuedAt&&!['Disposed','Resolved','Closed'].includes(f.status)
export function officialRecipients(f,rows,now=Date.now()){
 const audit=list(rows.audits).find(a=>a.id===f.auditId)
 if(!audit||audit.programmeKind==='surprise'&&!audit.releasedAt)return []
 const assigned=new Set([audit.leadAuditorId,...list(audit.team).map(t=>t.userId),list(f.replyVersions).at(-1)?.verifiedBy])
 return list(rows.users).flatMap(raw=>{
  const u=resolveActor(raw,now)
  if(!u||u.status!=='Active'||!canAccess(u,'view',audit,rows,now))return []
  if(u.role==='coordinator'&&list(f.recipientIds).includes(u.id)&&officeRecipient(u,audit,rows))return [{userId:u.id,name:u.name,role:u.role,appointmentId:u.appointment?.id||null,group:'office'}]
  if(u.appointmentMode==='Reviewed'&&u.appointment&&assigned.has(u.id)&&u.role!=='coordinator')return [{userId:u.id,name:u.name,role:u.role,appointmentId:u.appointment.id,group:'reviewer'}]
  return []
 })
}
export function policyCommand(f,cmd,rows,actor,now=Date.now()){
 if(!outstandingOfficial(f)||actor?.appointmentMode!=='Reviewed'||!selectedAppointment(actor,now)||!canAccess(actor,'reminders.policy',f,rows,now)||cmd.revision!==(f.communicationRevision||0))throw Error('Current scoped policy authority, outstanding issued para and latest policy revision required.')
 const p=cmd.policy||{},integer=v=>clean(v)!==''&&Number.isInteger(Number(v))&&Number(v)>=0&&Number(v)<=365,ref=clean(p.orderRef)
 if(!ref||!date(p.effectiveFrom)||!integer(p.graceDays)||!integer(p.repeatDays)||Number(p.repeatDays)<1||!integer(p.escalateDays)||Number(p.escalateDays)<Number(p.graceDays)||!clean(p.reason))throw Error('Document order, effective date, grace, repeat, escalation thresholds and reason.')
 const next={orderRef:ref,effectiveFrom:p.effectiveFrom,graceDays:Number(p.graceDays),repeatDays:Number(p.repeatDays),escalateDays:Number(p.escalateDays),enabled:!!p.enabled,reason:clean(p.reason),by:actor.id,appointmentId:actor.appointment?.id||selectedAppointment(actor,now).id,at:new Date(now).toISOString(),version:(f.reminderPolicy?.version||0)+1}
 return {...f,communicationRevision:(f.communicationRevision||0)+1,reminderPolicy:next,reminderPolicyHistory:[...list(f.reminderPolicyHistory),next]}
}
export function officialAutoEligibility(f,now){
 const p=f?.reminderPolicy,day=indiaDay(now)
 if(!outstandingOfficial(f)||!p?.enabled||!date(f.dueDate)||!date(p.effectiveFrom)||day<p.effectiveFrom)return []
 const overdue=Math.floor((Date.parse(day)-Date.parse(f.dueDate))/DAY)
 if(overdue<p.graceDays)return []
 return ['Reminder',...(overdue>=p.escalateDays?['Escalation']:[])]
}
export function prepareOfficialDispatch(f,rows,options,now,notificationAllowed){
 const automatic=options.mode==='Automatic',kind=options.kind,actor=automatic?{id:'system',name:'Browser scheduler',role:'system'}:resolveActor(list(rows.users).find(u=>u.id===options.actorId),now)
 const action=kind==='Escalation'?'observation.escalate':'reminders.send'
 if(!outstandingOfficial(f)){if(automatic)return null;throw Error('Only an outstanding issued para can be followed up.')}
 if(!['Reminder','Escalation'].includes(kind))throw Error('Unsupported follow-up.')
 if(!automatic&&(!actor||actor.appointmentMode!=='Reviewed'||!canAccess(actor,action,f,rows,now)||!clean(options.remark)))throw Error('Current reviewed appointment, scoped action and remarks required.')
 if(options.altDeptId)throw Error('Cross-department requests require a separately approved referral; no para data can be broadcast to another department.')
 if(automatic&&!officialAutoEligibility(f,now).includes(kind))return null
 const p=f.reminderPolicy,day=indiaDay(now),overdue=Math.floor((Date.parse(day)-Date.parse(f.dueDate))/DAY)
 const cycle=automatic?(kind==='Reminder'?Math.floor((overdue-p.graceDays)/p.repeatDays):0):null
 const base=automatic?'official:'+f.id+':'+p.version+':'+f.dueDate+':'+kind+':'+cycle:clean(options.operationId)
 if(!base)throw Error('Operation reference required.')
 if(list(rows.commsLogs).some(l=>l.id===base))return null
 const eligible=officialRecipients(f,rows,now).filter(x=>x.userId!==actor.id&&(kind==='Escalation'||x.group==='office'))
 const ids=[...new Set(options.recipientIds||[])]
 if(!automatic&&(!ids.length||ids.some(id=>!eligible.some(x=>x.userId===id))))throw Error('Only current assigned office recipients and eligible reviewed audit recipients may be selected.')
 const selected=automatic?eligible:eligible.filter(x=>ids.includes(x.userId))
 if(!automatic&&!selected.length)throw Error('No eligible recipients remain; nothing sent.')
 const deliverable=selected.filter(r=>notificationAllowed(list(rows.users).find(u=>u.id===r.userId),kind))
 const timestamp=new Date(now).toISOString(),id=deliverable.length?base:base+':pending:'+day
 if(list(rows.commsLogs).some(l=>l.id===id))return null
 const remark=automatic?'Policy '+p.orderRef+' · '+kind+' · overdue '+overdue+' day(s)':clean(options.remark)
 const link='#/audit/'+f.auditId+'?tab=findings',title='Official para '+f.officialNumber
 const notices=deliverable.map(r=>({id:id+':notice:'+r.userId,userId:r.userId,type:kind,title:kind+': '+title,body:remark,remarks:remark,link,timestamp,readBy:[]}))
 if(!automatic&&!notices.length)throw Error('All selected recipients have disabled these notices; nothing delivered.')
 const log={id,kind,mode:automatic?'Automatic':'Manual',contextType:'Finding',contextId:f.id,auditId:f.auditId,title,fromUserId:actor.id,fromName:actor.name,fromRole:actor.role,recipients:selected,remark,policyRef:p?.orderRef||null,policyVersion:p?.version||null,deliveryState:notices.length?'Local notices recorded':'Pending — no deliverable recipient',deliveredCount:notices.length,timestamp,link,official:true}
 const next={...f,...(notices.length?{lastRemindedAt:timestamp,remindersSent:(f.remindersSent||0)+(kind==='Reminder'?1:0)}:{})}
 return {next,log,notices,emails:[],activity:{id:id+':activity',userId:actor.id,userName:actor.name,action:'Official '+kind+' '+log.deliveryState,entityType:'findings',entityId:f.id,details:remark,timestamp,remarks:remark,location:'Local browser',ip:'Not collected'}}
}

export function referralDirectory(f,rows,now=Date.now()){
 return list(rows.departments).filter(d=>d.id!==f.departmentId&&d.status!=='Inactive').flatMap(d=>list(d.units).filter(u=>u.status!=='Inactive').flatMap(u=>list(rows.users).flatMap(raw=>{
  const a=resolveActor(raw,now)
  if(a?.appointmentMode!=='Reviewed'||!a.appointment||!officeRecipient(a,{departmentId:d.id,unitId:u.id},rows))return []
  return [{departmentId:d.id,departmentName:d.name,unitId:u.id,unitName:u.name,userId:a.id,name:a.name,appointmentId:a.appointment.id}]
 })))
}
export function referralCommand(f,cmd,rows,actor,now=Date.now()){
 const action=cmd.action==='request'?'reminders.referral.request':'reminders.referral.approve'
 if(!outstandingOfficial(f)||actor?.appointmentMode!=='Reviewed'||!selectedAppointment(actor,now)||!canAccess(actor,action,f,rows,now)||cmd.revision!==(f.communicationRevision||0)||!clean(cmd.reason)||!clean(cmd.reference))throw Error('Scoped reviewed referral authority, current revision and documented reason/reference required.')
 const all=list(f.referrals),at=new Date(now).toISOString(),next={...f,communicationRevision:(f.communicationRevision||0)+1}
 if(cmd.action==='request'){
  const target=referralDirectory(f,rows,now).find(t=>t.userId===cmd.targetUserId&&t.unitId===cmd.targetUnitId&&t.appointmentId===cmd.targetAppointmentId)
  if(!target||!clean(cmd.id)||all.some(x=>x.id===cmd.id)||!clean(cmd.requestText)||clean(cmd.requestText).length>1000)throw Error('Choose a live exact office appointment and enter only the minimum necessary request.')
  return {next:{...next,referrals:[...all,{id:cmd.id,target,requestText:clean(cmd.requestText),reason:clean(cmd.reason),reference:clean(cmd.reference),requestedBy:actor.id,requestedAt:at,state:'Pending'}]}}
 }
 const old=all.find(x=>x.id===cmd.id)
 if(!['approve','reject'].includes(cmd.action)||old?.state!=='Pending'||old.requestedBy===actor.id)throw Error('Independent pending referral review required.')
 const t=old.target
 if(cmd.action==='approve'&&!referralDirectory(f,rows,now).some(x=>x.userId===t.userId&&x.unitId===t.unitId&&x.appointmentId===t.appointmentId))throw Error('Target appointment is no longer eligible.')
 const state=cmd.action==='approve'?'Approved':'Rejected',item={...old,state,decidedBy:actor.id,decidedAt:at,decisionReason:clean(cmd.reason),decisionReference:clean(cmd.reference)}
 const notice=state==='Approved'?{id:item.id+':referral',userId:t.userId,type:'Message',title:'Approved cross-office request',body:'Open Findings to read the approved request. No originating audit access is granted.',link:'#/findings?referral='+encodeURIComponent(item.id),timestamp:at,readBy:[]}:null
 return {next:{...next,referrals:all.map(x=>x.id===item.id?item:x)},notice}
}
export function referralProjection(rows,actor,now=Date.now()){
 if(!actor||actor.status!=='Active'||actor.appointmentMode!=='Reviewed'||!selectedAppointment(actor,now))return {referralOptions:[],incomingReferrals:[]}
 const findings=list(rows.findings)
 const referralOptions=findings.filter(f=>outstandingOfficial(f)&&canAccess(actor,'reminders.referral.request',f,rows,now)).map(f=>({id:f.id,targets:referralDirectory(f,rows,now)}))
 const incomingReferrals=findings.flatMap(f=>list(f.referrals).filter(x=>x.state==='Approved'&&x.target.userId===actor.id&&x.target.appointmentId===selectedAppointment(actor,now).id&&officeRecipient(actor,{departmentId:x.target.departmentId,unitId:x.target.unitId},rows)).map(x=>({id:x.id,requestText:x.requestText,reference:x.reference,decisionReference:x.decisionReference,approvedAt:x.decidedAt,departmentName:x.target.departmentName,unitName:x.target.unitName})))
 return {referralOptions,incomingReferrals}
}

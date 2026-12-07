import {closureReportReady} from './closureRules.js'
import {canAccess} from './scopeRules.js'
import {canAction,canRoute} from './permissions.js'
import {indiaDay,selectedAppointment,resolveActor} from './appointmentRules.js'
import {fieldMember,fieldLead,canReviewTask,managedFieldwork,taskMetadata,dateField} from './fieldworkRules.js'
import {officeRecipient} from './requestRules.js'
import {currentCommitteeMember} from './committeeRules.js'
const list=v=>Array.isArray(v)?v:[]
export function taskInbox(data,actor,now=Date.now()){
 if(!actor||actor.status!=='Active')return []
 const tasks=[],can=(action,record)=>canAccess(actor,action,record,data,now),global=action=>canAction(actor,action,data.rolePermissions,now)
 const add=(type,record,action,link,title,dueDate='',extra={})=>{
  if(!canRoute(actor,link))return
  tasks.push({id:type+':'+record.id,type,entityId:record.id,sourceRevision:record.revision||0,title,dueDate:dueDate?.slice(0,10)||'',action,link,ownerId:actor.id,appointmentId:selectedAppointment(actor,now)?.id||null,priority:record.priority||record.severity||'Normal',...extra})
 }
 for(const a of list(data.audits)){
  const link=tab=>'/audit/'+a.id+'?tab='+tab
  if(['Planned','Scheduled'].includes(a.status)&&a.leadAuditorId===actor.id&&can('audit.execute',a))add('Start audit',a,'audit.execute',link('overview'),a.title,a.startDate)
  if(a.status==='In Progress'&&managedFieldwork(a)){
   for(const [key,tab] of [['checklist','checklist'],['workpapers','workpapers']])for(const item of list(a[key])){
    const review=key==='checklist'?item.qualityStatus==='Submitted':['Submitted','Reviewed'].includes(item.status)
    const done=key==='checklist'?item.qualityStatus==='Approved':item.status==='Approved'
    if(done)continue
    if(review&&can('audit.approve',a)&&canReviewTask(a,item,actor))add('Quality review',item,'audit.approve',link(tab),item.item||item.title,item.dueDate,{auditId:a.id,collection:key})
    if(!review&&item.assignedTo===actor.id&&fieldMember(a,actor)&&can('audit.execute',a))add('Assigned '+(key==='checklist'?'checklist':'work paper'),item,'audit.execute',link(tab),item.item||item.title,item.dueDate,{auditId:a.id,collection:key,delegable:key==='checklist'&&fieldLead(a,actor)})
    else if(!review&&key==='checklist'&&fieldLead(a,actor)&&can('audit.execute',a))add('Manage checklist assignment',item,'audit.execute',link(tab),item.item,item.dueDate,{auditId:a.id,collection:key,delegable:true,ownerId:item.assignedTo})
   }
  }
  if(a.status==='Completed'&&!a.closedAt&&actor.role!=='coordinator'){
   const reports=list(data.reports).filter(r=>r.auditId===a.id&&r.departmentId===a.departmentId&&!r.corrigendumOf)
   if(can('audit.finalise',a)&&reports.some(r=>closureReportReady(a,r)&&can('view',r)))add('Close approved audit',a,'audit.finalise',link('review'),a.title)
   else if(can('report.create',a)&&!reports.some(r=>['Draft','Under Review','In Review','Approved','Final'].includes(r.status)))add('Prepare inspection report',a,'report.create','/reports?tab=generate&audit='+encodeURIComponent(a.id),a.title)
  }
  if(a.status==='Under Review'&&can('audit.approve',a)&&a.submittedBy!==actor.id&&(!managedFieldwork(a)||![a.leadAuditorId,...list(a.team).map(t=>t.userId)].includes(actor.id)))add('Audit quality approval',a,'audit.approve',link('review'),a.title,a.endDate)
 }
 for(const f of list(data.findings)){
  if(f.lifecycleVersion!==1||!f.issuedAt||['Disposed','Resolved','Closed'].includes(f.status))continue
  const a=list(data.audits).find(a=>a.id===f.auditId),last=list(f.replyVersions).at(-1),link='/findings?finding='+encodeURIComponent(f.id)
  if(a&&list(f.recipientIds).includes(actor.id)&&officeRecipient(actor,a,data)&&can('finding.respond',f)&&(!last||!['Submitted','Compliant'].includes(last.state)))add('Office para reply',f,'finding.respond',link,f.officialNumber+' · '+f.title,f.dueDate)
  if(actor.role!=='coordinator'&&can('finding.close',f)){
   if(last?.state==='Submitted'&&![last.by,last.submittedBy].includes(actor.id))add('Verify para reply',f,'finding.close',link,f.officialNumber+' · '+f.title,f.dueDate)
   if(f.extensionRequest?.state==='Pending')add('Decide extension',f,'finding.close',link,f.title,f.dueDate)
   if(last?.verifiedAt&&last.verifiedBy&&last.submittedBy&&['Compliant','Partially Compliant'].includes(last.state)&&![last.by,last.submittedBy].includes(last.verifiedBy)&&![last.by,last.submittedBy].includes(actor.id))for(const t of list(f.correctiveActions).filter(t=>t.state==='Open'))add('Verify corrective action',{...t,id:f.id+':'+t.id,severity:f.severity},'finding.close',link,f.officialNumber+' · '+t.title,t.dueDate)
   if(list(f.recoveryLedger).some(x=>x.state==='Pending'&&x.submittedBy!==actor.id))add('Verify recovery receipt',f,'finding.close',link,f.title,f.dueDate)
  }
 }
 for(const q of list(data.recordRequests)){
  if(!['Open','Partially supplied'].includes(q.status))continue
  const a=list(data.audits).find(a=>a.id===q.auditId),link='/audit/'+q.auditId+'?tab=requests'
  if(a&&list(q.recipientIds).includes(actor.id)&&officeRecipient(actor,a,data)&&list(q.items).some(x=>['Pending','Deficient','Draft reply'].includes(x.status)))add('Supply requested records',q,'document.upload',link,q.officeName||q.authority,q.deadline)
  if(a&&actor.role!=='coordinator'&&can('audit.execute',a)&&fieldLead(a,actor)&&list(q.items).some(x=>x.status==='Supplied'))add('Review supplied records',q,'audit.execute',link,q.officeName||q.authority,q.deadline)
 }
 for(const p of list(data.annualPlans))if(p.status==='Submitted'&&p.authorId!==actor.id&&['director','admin'].includes(actor.role)&&can('planning.manage',p))add('Review annual programme',p,'planning.manage','/planning?tab=programme',p.fiscalYear)
 for(const r of list(data.reports)){
  if(r.status==='In Review'&&can('report.approve',r))add('Approve report',r,'report.approve','/reports?report='+encodeURIComponent(r.id),r.title)
  if(r.status==='Approved'&&can('audit.finalise',r))add('Issue report',r,'audit.finalise','/reports?report='+encodeURIComponent(r.id),r.title)
 }
 for(const m of list(data.committeeMeetings)){
  const c=list(data.committees).find(c=>c.id===m.committeeId),member=c&&currentCommitteeMember(c,actor,data,now)
  if(member?.seat==='secretary'&&!['Minutes review','Minutes confirmed'].includes(m.phase))add('Prepare committee proceedings',m,'committee.participate','/committees?meeting='+encodeURIComponent(m.id),c.name,m.date)
  if(member?.seat==='chair'&&m.phase==='Minutes review')add('Confirm committee minutes',m,'committee.participate','/committees?meeting='+encodeURIComponent(m.id),c.name,m.date)
 }
 for(const r of list(data.departmentReturns)){
  if(['Draft','Returned'].includes(r.status)&&r.ownerId===actor.id&&can('returns.prepare',r))add('Submit department return',r,'returns.prepare','/returns?return='+encodeURIComponent(r.id),r.periodId,list(data.returnPeriods).find(p=>p.id===r.periodId)?.dueDate)
  if(r.status==='Submitted'&&r.ownerId!==actor.id&&actor.role==='director'&&can('returns.review',r))add('Review department return',r,'returns.review','/returns?return='+encodeURIComponent(r.id),r.periodId)
 }
 for(const d of list(data.returnDirectives))if(['Pending','Returned'].includes(d.status)&&d.ownerId===actor.id&&d.ownerAppointmentId===actor.appointment?.id&&can('returns.directive.respond',d))add('Respond to state directive',d,'returns.directive.respond','/returns?directive='+encodeURIComponent(d.id),d.reference,d.dueDate)
 for(const n of list(data.notices))if(n.status==='Sent'&&n.acknowledgmentRequired&&n.recipientIds.includes(actor.id)&&!list(n.acknowledgedBy).some(x=>x.userId===actor.id))add('Acknowledge notice',n,'acknowledge','/notices/'+n.id,n.title)
 for(const c of list(data.correspondence))if(c.status==='Dispatched'&&c.recipient.userId===actor.id&&global('correspondence.receive'))add('Acknowledge official correspondence',c,'correspondence.receive','/inbox?letter='+encodeURIComponent(c.id),c.subject,c.dueDate)
 const day=indiaDay(now)
 return tasks.map(t=>({...t,overdue:!!t.dueDate&&t.dueDate<day})).sort((a,b)=>Number(b.overdue)-Number(a.overdue)||(a.dueDate||'9999').localeCompare(b.dueDate||'9999')||a.id.localeCompare(b.id))
}
export function checklistHandover(a,cmd,rows,actor,now=Date.now()){
 const item=list(a?.checklist).find(x=>x.id===cmd.itemId),reason=String(cmd.reason||'').trim()
 const target=resolveActor(list(rows.users).find(u=>u.id===cmd.assignee),now)
 if(!item||!managedFieldwork(a)||a.status!=='In Progress'||!fieldLead(a,actor)||!canAccess(actor,'audit.execute',a,rows,now)||!target||!fieldMember(a,target)||!canAccess(target,'audit.execute',a,rows,now)||!reason||(item.revision||0)!==cmd.revision||['Completed','N/A'].includes(item.status)||['Approved','Submitted'].includes(item.qualityStatus))throw Error('Only the lead may hand over an unlocked checklist item to a currently eligible team member with reason.')
 const date=dateField(cmd.dueDate);if(!date)throw Error('Record an internal task deadline.')
 const next=taskMetadata(a,item,{...item,assignedTo:target.id,dueDate:date,handoverReason:reason},actor,rows.users,new Date(now).toISOString())
 return {...a,checklist:a.checklist.map(x=>x.id===item.id?{...next,deadlineHistory:[...list(item.deadlineHistory),{from:item.dueDate,to:date,by:actor.id,at:new Date(now).toISOString(),reason}]}:x)}
}

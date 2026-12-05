import {prepareOfficialDispatch} from './officialCommunicationRules.js'
import {requireAction} from './planningRules.js'
import {assertScope} from './scopeRules.js'
const DAY=86400000
export function autoEligibility(o,now){const due=Date.parse(o.dueDate),overdue=Math.floor((now-due)/DAY);if(!Number.isFinite(due)||['Resolved','Closed','Disposed'].includes(o.status)||overdue<3)return [];return [...(!o.lastAutoReminderAt||now-Date.parse(o.lastAutoReminderAt)>=3*DAY?['Reminder']:[]),...(overdue>=14&&!o.escalationLevel&&!o.autoEscalatedAt?['Escalation']:[])]}
export function recipientsFor(ids,users,self){return [...new Set(ids)].filter(id=>id!==self).map(id=>users.find(u=>u.id===id&&u.status==='Active')).filter(Boolean).map(u=>({userId:u.id,name:u.name,role:u.role,email:u.email}))}
export function preferenceKey(type){return ({Message:'notifyMessages',Finding:'notifyFindings',Review:'notifyReviews',Deadline:'notifyDeadlines',Reminder:'notifyDeadlines',Escalation:'notifyEscalations'})[type]}
export function notificationAllowed(user,type){const key=preferenceKey(type);return !key||user?.notificationPreferences?.[key]!==false}
export function prepareDispatch(record,rows,options,now){
 const {kind,contextType,mode='Manual',contextId,operationId,actorId,remark='',altDeptId,level=0}=options
 if(contextType==='Finding'&&record?.lifecycleVersion===1)return prepareOfficialDispatch(record,rows,options,now,notificationAllowed)
 if(contextType==='Observation'&&(rows.findings||[]).some(f=>f.id===record?.findingId&&f.lifecycleVersion===1)){if(mode==='Automatic')return null;throw Error('Use the linked official para follow-up.') }
 if(!record)return mode==='Automatic'?null:(()=>{throw new Error('Record no longer exists.')})()
 const automatic=mode==='Automatic'
 const actor=automatic?{id:'system',name:'System',role:'system'}:requireAction(rows,actorId,kind==='Escalation'?'observation.escalate':'reminders.send')
 if(!automatic){assertScope(actor,record,rows);if(!remark.trim())throw new Error('Enter remarks.')}
 if(['Resolved','Closed','Disposed'].includes(record.status))return automatic?null:(()=>{throw new Error('This record is already closed or resolved.')})()
 if(automatic&&!autoEligibility(record,now).includes(kind))return null
 const audit=contextType==='Audit'?record:rows.audits.find(a=>a.id===record.auditId)
 const coord=rows.users.filter(u=>u.role==='coordinator'&&u.departmentId===record.departmentId&&u.status==='Active').map(u=>u.id)
 const autoIds=kind==='Reminder'?[...coord,audit?.leadAuditorId]:[...coord,...rows.users.filter(u=>['cao','director'].includes(u.role)).map(u=>u.id)]
 const parallel=altDeptId?rows.users.filter(u=>u.role==='coordinator'&&u.departmentId===altDeptId&&u.status==='Active'&&u.id!==actor.id).map(u=>u.id):[]
 if(altDeptId&&!parallel.length)throw new Error('No active coordinator for the parallel department.')
 const recipients=recipientsFor([...(automatic?autoIds:options.recipientIds||[]),...parallel],rows.users,actor.id)
 if(!recipients.length)return automatic?null:(()=>{throw new Error('No active recipients remain.')})()
 const timestamp=new Date(now).toISOString(),id=operationId||'auto:'+contextId+':'+kind+':'+timestamp
 if(rows.commsLogs.some(l=>l.id===id))return null
 const actualLevel=automatic&&kind==='Escalation'?1:Number(level)||0,escalatedTo=['','Department Director','Head of Department','Audit Director','Executive Board'][actualLevel]||''
 const note=automatic?'Automatic '+kind.toLowerCase()+': response overdue by '+Math.floor((now-Date.parse(record.dueDate))/DAY)+' days.':remark.trim()
 const title=record.title||record.code,link=audit?'#/audit/'+audit.id:'#/compliance'
 const event=kind+' by '+actor.name+' to '+recipients.map(r=>r.name).join(', ')+' — '+note
 const next={...record}
 if(contextType==='Finding'){
 if(kind!=='Reminder')throw Error('Only reminders are supported for findings.')
 Object.assign(next,{revision:(record.revision||0)+1,remindersSent:(record.remindersSent||0)+1,lastRemindedAt:timestamp,responses:[...(record.responses||[]),{by:actor.name,userId:actor.id,role:actor.role,type:'Reminder',text:event,date:timestamp}]})
 }
 else if(contextType==='Audit')next.timeline=[...(record.timeline||[]),{date:timestamp,event,by:actor.name,userId:actor.id}]
 else{
 next.history=[...(record.history||[]),{date:timestamp,event,by:actor.name,userId:actor.id}]
 if(kind==='Reminder')Object.assign(next,{remindersSent:(record.remindersSent||0)+1,lastRemindedAt:timestamp,...(automatic?{lastAutoReminderAt:timestamp}:{})})
 else Object.assign(next,{status:'Escalated',escalationLevel:actualLevel,escalatedTo,escalatedAt:timestamp,escalationRemarks:note,...(automatic?{autoEscalatedAt:timestamp}:{})})
 }
 const log={id,kind,mode,contextType,contextId,auditId:audit?.id||null,title,fromUserId:actor.id,fromName:actor.name,fromRole:actor.role,recipients:recipients.map(({email,...r})=>r),remark:note,level:actualLevel,escalatedTo,parallelDepartmentId:altDeptId||null,link,timestamp}
 const notices=recipients.filter(r=>notificationAllowed(rows.users.find(u=>u.id===r.userId),kind)).map(r=>({id:id+':notice:'+r.userId,userId:r.userId,type:kind,title:kind+': '+title,body:event,remarks:note,link,timestamp,readBy:[]}))
 const emails=!automatic&&options.email?recipients.filter(r=>r.email).map(r=>({id:id+':email:'+r.userId,to:r.email,subject:kind+': '+title,body:event,timestamp,via:'Simulated email gateway'})):[]
 const activity={id:id+':activity',userId:actor.id,userName:actor.name,action:kind+' recorded',entityType:contextType==='Audit'?'audits':contextType==='Finding'?'findings':'observations',entityId:contextId,details:event,remarks:note,timestamp,ip:'',location:''}
 return {next,log,notices,emails,activity}
}

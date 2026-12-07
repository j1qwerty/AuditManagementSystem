import {selectedAppointment,resolveActor} from './appointmentRules.js'
import {canAction} from './permissions.js'
import {grantMatches} from './scopeRules.js'
import {UP_DISTRICT_RECORDS} from './upDirectory.js'
export const NOTICE_PRIORITIES=['Important','Urgent','General']
export const NOTICE_AUTHORITIES=['admin','director','cao']
export function noticeAuthority(user,action,rows={},now=Date.now()){
 if(!user||user.status!=='Active')return false
 if(user.appointmentMode!=='Reviewed')return NOTICE_AUTHORITIES.includes(user.role)
 return canAction(user,'notice.'+action,rows.rolePermissions||[],now)
}
export const canBroadcast=(user,records=[],now=Date.now())=>noticeAuthority(user,'compose',{rolePermissions:records},now)
function identity(u,now){
 const a=selectedAppointment(u,now)
 return {id:u.id,appointmentId:a?.id||null,role:a?.roleKey||u.role,scopeKind:a?.scopeKind||null,scopeId:a?.scopeId||null,departmentId:a?.departmentId||u.departmentId||null,officeId:u.officeId||null}
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function within(sender,target,rows,now){
 if(!target||target.status!=='Active'||target.id===sender.id)return false
 if(sender.appointmentMode!=='Reviewed')return true
 const a=selectedAppointment(sender,now),t=selectedAppointment(target,now)
 if(!a||target.appointmentMode==='Reviewed'&&!t)return false
 if(a.scopeKind==='state')return a.scopeId==='UP'&&noticeAuthority(sender,'statewide',rows,now)
 if(t?.scopeKind==='state')return false
 if(t&&['division','district'].includes(t.scopeKind)){
  if(a.departmentId&&t.departmentId!==a.departmentId)return false
  if(a.scopeKind===t.scopeKind&&a.scopeId===t.scopeId)return true
  if(a.scopeKind==='division'&&t.scopeKind==='district')return UP_DISTRICT_RECORDS.some(d=>d.id===t.scopeId&&d.divisionId===a.scopeId)
  return false
 }
 if(t?.scopeKind==='audit')return grantMatches(a,{auditId:t.scopeId},rows)
 if(t?.scopeKind==='office'){
  const d=(rows.departments||[]).find(d=>(d.units||[]).some(u=>u.id===t.scopeId))
  return !!d&&grantMatches(a,{departmentId:d.id,unitId:t.scopeId},rows)
 }
 if(t?.scopeKind==='department')return grantMatches(a,{departmentId:t.scopeId},rows)
 return grantMatches(a,{departmentId:target.departmentId,unitId:target.officeId||undefined},rows)
}
export function eligibleNoticeRecipients(user,rows,now=Date.now()){
 if(!noticeAuthority(user,'compose',rows,now))return []
 return (rows.users||[]).filter(u=>within(user,u,rows,now)).map(u=>{
  const a=selectedAppointment(u,now),dept=a?.scopeKind==='department'?a.scopeId:a?.departmentId||u.departmentId
  const office=a?.scopeKind==='office'?a.scopeId:u.officeId
  const d=(rows.departments||[]).find(d=>d.id===dept||(d.units||[]).some(x=>x.id===office))
  return {id:u.id,name:u.name,role:resolveActor(u,now).role,status:u.status,designation:u.designation,district:u.district,departmentId:d?.id||dept,departmentName:d?.name,officeId:office,officeName:d?.units?.find(x=>x.id===office)?.name}
 })
}
export function noticeVisible(user,n,now=Date.now()){
 if(!user||user.status!=='Active')return false
 if(user.id===n.senderId||user.role==='admin'&&user.appointmentMode!=='Reviewed')return true
 if(n.status!=='Sent'||!(n.recipientIds||[]).includes(user.id))return false
 const captured=n.recipientSnapshot?.find(x=>x.id===user.id)
 return !captured||same(captured,identity(user,now))
}
export function noticeProjection(n,user){
 if(user.id===n.senderId||user.role==='admin'&&user.appointmentMode!=='Reviewed')return n
 return {...n,recipientIds:[user.id],recipientSnapshot:undefined,excludedRecipients:undefined,readBy:(n.readBy||[]).filter(id=>id===user.id),acknowledgedBy:(n.acknowledgedBy||[]).filter(x=>x.userId===user.id)}
}
export function activeRecipients(users,ids,self){
 const set=new Set(ids||[])
 return users.filter(u=>u.id!==self&&u.status==='Active'&&set.has(u.id)).map(u=>u.id)
}
export function prepareNotice(rows,actorId,input,id,now=Date.now()){
 const actor=rows.users.find(u=>u.id===actorId)
 if(!noticeAuthority(actor,'compose',rows,now)||!noticeAuthority(actor,'issue',rows,now)||input.scheduledAt&&!noticeAuthority(actor,'schedule',rows,now))throw Error('Only authorized notice issuers may broadcast or schedule notices.')
 const title=String(input.title||'').trim(),body=String(input.body||'').trim()
 if(!title||title.length>160||!body||body.length>12000)throw Error('Enter a title (up to 160 characters) and a notice (up to 12,000 characters).')
 if(!NOTICE_PRIORITIES.includes(input.priority))throw Error('Choose a valid priority.')
 const ids=[...new Set(input.recipientIds||[])]
 const recipientIds=activeRecipients(rows.users,ids,actorId).filter(id=>within(actor,rows.users.find(u=>u.id===id),rows,now))
 if(actor.appointmentMode==='Reviewed'&&ids.some(id=>!recipientIds.includes(id)))throw Error('One or more recipients are outside your authorized scope.')
 if(!recipientIds.length)throw Error('Choose at least one active authorized recipient.')
 const schedule=input.scheduledAt?Date.parse(input.scheduledAt):null
 if(input.scheduledAt&&(!Number.isFinite(schedule)||schedule<=now))throw Error('Choose a future date and time.')
 const timestamp=new Date(now).toISOString(),a=selectedAppointment(actor,now)
 const related=input.relatedNoticeId?(rows.notices||[]).find(n=>n.id===input.relatedNoticeId&&n.status==='Sent'&&n.senderId===actorId):null
 if(input.relatedNoticeId&&(!related||!['Corrigendum','Withdrawal'].includes(input.correctionKind)||recipientIds.some(id=>!related.recipientIds.includes(id))))throw Error('Correction must reference your own sent notice and its original recipients.')
 return {id,title,body,priority:input.priority,senderId:actor.id,senderName:actor.name,senderRole:resolveActor(actor,now).role,issuerAppointmentId:a?.id||null,issuerScope:a?{kind:a.scopeKind,id:a.scopeId,departmentId:a.departmentId}:null,recipientIds,recipientSnapshot:recipientIds.map(id=>identity(rows.users.find(u=>u.id===id),now)),excludedRecipients:[],readBy:[],acknowledgmentRequired:!!input.acknowledgmentRequired,acknowledgedBy:[],revision:1,history:[{action:'Prepared',actorId,at:timestamp}],relatedNoticeId:related?.id||null,correctionKind:related?input.correctionKind:null,createdAt:timestamp,scheduledAt:schedule===null?null:new Date(schedule).toISOString(),sentAt:null,status:'Scheduled'}
}
export function deliverNotice(n,workspace,now=Date.now()){
 if(!n||n.status!=='Scheduled'||(n.scheduledAt&&Date.parse(n.scheduledAt)>now))return null
 const rows=Array.isArray(workspace)?{users:workspace}:workspace,users=rows.users,timestamp=new Date(now).toISOString(),sender=users.find(u=>u.id===n.senderId)
 const valid=noticeAuthority(sender,'issue',rows,now)&&(!n.scheduledAt||noticeAuthority(sender,'schedule',rows,now))&&(selectedAppointment(sender,now)?.id||null)===(n.issuerAppointmentId||null)
 const excludedRecipients=[],recipientIds=[]
 for(const id of n.recipientIds||[]){
  const u=users.find(x=>x.id===id),captured=n.recipientSnapshot?.find(x=>x.id===id)
  if(!u||u.status!=='Active'||!valid||!within(sender,u,rows,now)||captured&&!same(captured,identity(u,now)))excludedRecipients.push({id,reason:!valid?'Sender authorization changed':!u||u.status!=='Active'?'Account inactive or missing':'Recipient appointment/posting or scope changed'})
  else recipientIds.push(id)
 }
 if(!valid||!recipientIds.length)return {notice:{...n,excludedRecipients,status:'Cancelled',cancelledAt:timestamp,cancelReason:!valid?'Sender no longer authorized':'No eligible recipients'},notifications:[]}
 const next={...n,recipientIds,excludedRecipients,status:'Sent',sentAt:timestamp}
 return {notice:next,notifications:recipientIds.map(userId=>({id:n.id+':notice:'+userId,userId,type:'Notice',priority:n.priority,title:n.title,body:n.body.slice(0,150)+(n.body.length>150?'…':''),timestamp,readBy:[],link:'#/notices/'+n.id}))}
}
export function cancelNotice(n,actor,now=Date.now(),rows={},revision){
 if(!n||n.status!=='Scheduled'||!noticeAuthority(actor,'cancel',rows,now)||(actor.id!==n.senderId&&actor.role!=='admin')||actor.appointmentMode==='Reviewed'&&(selectedAppointment(actor,now)?.id!==n.issuerAppointmentId||revision!==n.revision))throw Error('This scheduled notice cannot be changed or its revision is stale.')
 return {...n,revision:(n.revision||0)+1,status:'Cancelled',cancelledAt:new Date(now).toISOString(),cancelReason:'Cancelled by '+actor.name}
}
export function editNotice(n,rows,actor,input,now=Date.now()){
 if(!n||n.status!=='Scheduled'||n.senderId!==actor?.id||input.revision!==(n.revision||0)||!noticeAuthority(actor,'schedule',rows,now)||(selectedAppointment(actor,now)?.id||null)!==(n.issuerAppointmentId||null))throw Error('Schedule changed or authorization unavailable. Reopen the notice.')
 const next=prepareNotice(rows,actor.id,{...input,relatedNoticeId:n.relatedNoticeId,correctionKind:n.correctionKind},n.id,now)
 if(!next.scheduledAt)throw Error('Choose a future time for the revised schedule.')
 return {...next,revision:(n.revision||0)+1,createdAt:n.createdAt,history:[...(n.history||[]),{action:'Revised schedule',actorId:actor.id,at:new Date(now).toISOString(),previousRevision:n.revision,previousScheduledAt:n.scheduledAt}]}
}
export function acknowledgeNotice(n,actor,now=Date.now()){
 if(!n?.acknowledgmentRequired||!noticeVisible(actor,n,now)||n.status!=='Sent'||!n.recipientIds.includes(actor.id)||!(n.readBy||[]).includes(actor.id))throw Error('Open the full notice before acknowledging.')
 if((n.acknowledgedBy||[]).some(x=>x.userId===actor.id))return n
 return {...n,acknowledgedBy:[...(n.acknowledgedBy||[]),{userId:actor.id,appointmentId:selectedAppointment(actor,now)?.id||null,at:new Date(now).toISOString()}]}
}

// All tabs operate on the already-authorized notice projection. Scheduled notices
// sort by creation time, not by their future planned delivery time.
export function sortNoticesNewest(notices){
 const time=n=>{const value=Date.parse(n.sentAt||n.createdAt||'');return Number.isFinite(value)?value:0}
 return [...notices].sort((a,b)=>time(b)-time(a)||String(a.id).localeCompare(String(b.id)))
}

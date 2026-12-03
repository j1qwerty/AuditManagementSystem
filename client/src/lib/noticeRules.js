// Official notices are one-way broadcasts, independent of direct messages.
export const NOTICE_PRIORITIES=['Important','Urgent','General']
export const NOTICE_AUTHORITIES=['admin','director','cao']
export function canBroadcast(user){return !!user&&user.status==='Active'&&user.appointmentMode!=='Reviewed'&&NOTICE_AUTHORITIES.includes(user.role)}
export function noticeVisible(user,notice){
  return !!user && (user.id===notice.senderId || user.role==='admin' || (notice.status==='Sent'&&(notice.recipientIds||[]).includes(user.id)))
}
export function activeRecipients(users,ids,self){
  const set=new Set(ids||[])
  return users.filter(u=>u.id!==self&&u.status==='Active'&&set.has(u.id)).map(u=>u.id)
}
export function prepareNotice(rows,actorId,input,id,now=Date.now()){
  const actor=rows.users.find(u=>u.id===actorId)
  if(!canBroadcast(actor))throw new Error('Only authorized higher authorities can broadcast notices.')
  const title=String(input.title||'').trim(),body=String(input.body||'').trim()
  if(!title||title.length>160||!body||body.length>12000)throw new Error('Enter a title (up to 160 characters) and a notice (up to 12,000 characters).')
  if(!NOTICE_PRIORITIES.includes(input.priority))throw new Error('Choose a valid priority.')
  const recipientIds=activeRecipients(rows.users,input.recipientIds,actorId)
  if(!recipientIds.length)throw new Error('Choose at least one active recipient.')
  const schedule=input.scheduledAt?Date.parse(input.scheduledAt):null
  if(input.scheduledAt&&(!Number.isFinite(schedule)||schedule<=now))throw new Error('Choose a future date and time.')
  const timestamp=new Date(now).toISOString()
  return {id,title,body,priority:input.priority,senderId:actor.id,senderName:actor.name,senderRole:actor.role,recipientIds,readBy:[],createdAt:timestamp,scheduledAt:schedule===null?null:new Date(schedule).toISOString(),sentAt:null,status:'Scheduled'}
}
export function deliverNotice(notice,users,now=Date.now()){
  if(!notice||notice.status!=='Scheduled'||(notice.scheduledAt&&Date.parse(notice.scheduledAt)>now))return null
  const timestamp=new Date(now).toISOString()
  const sender=users.find(u=>u.id===notice.senderId)
  const recipientIds=activeRecipients(users,notice.recipientIds,notice.senderId)
  if(!canBroadcast(sender)||!recipientIds.length)return {notice:{...notice,status:'Cancelled',cancelledAt:timestamp,cancelReason:!canBroadcast(sender)?'Sender no longer authorized':'No active recipients'},notifications:[]}
  const next={...notice,recipientIds,status:'Sent',sentAt:timestamp}
  return {notice:next,notifications:recipientIds.map(userId=>({id:notice.id+':notice:'+userId,userId,type:'Notice',priority:notice.priority,title:notice.title,body:notice.body.slice(0,150)+(notice.body.length>150?'…':''),timestamp,readBy:[],link:'#/notices/'+notice.id}))}
}
export function cancelNotice(notice,actor,now=Date.now()){
  if(!notice||notice.status!=='Scheduled'||!canBroadcast(actor)||(actor.id!==notice.senderId&&actor.role!=='admin'))throw new Error('This scheduled notice cannot be changed.')
  return {...notice,status:'Cancelled',cancelledAt:new Date(now).toISOString(),cancelReason:'Cancelled by '+actor.name}
}

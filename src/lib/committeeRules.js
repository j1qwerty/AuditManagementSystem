import { appointmentActive, indiaDay, resolveActor, selectedAppointment } from './appointmentRules.js'
import { canAction,isAdministrator } from './permissions.js'

export const COMMITTEE_KINDS = {'serious':'Department serious (II(A))','ordinary':'Department ordinary (II(B))','state':'State oversight'}
export const CADENCES = ['Monthly','Quarterly','As approved']
const clean = v => typeof v === 'string' ? v.trim() : ''
const list = v => Array.isArray(v) ? v : []
const dateValid = s => /^\d{4}-\d{2}-\d{2}$/.test(s||'') && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s
const dayTime = s => Date.parse(s+'T12:00:00+05:30')
const effective = (c,day) => !!c && c.startDate<=day && (!c.endDate||day<=c.endDate)
const authority = (a,c) => a && (c.kind==='state' ? a.scopeKind==='state' && a.scopeId==='UP' && !a.departmentId : (!a.departmentId||a.departmentId===c.departmentId) && ((a.scopeKind==='state'&&a.scopeId==='UP')||(a.scopeKind==='department'&&a.scopeId===c.departmentId)))
export function committeeMemberEligible(member,c,rows,now=Date.now()){
 if(!Number.isFinite(now)||!member||!c)return false
 const u=list(rows.users).find(x=>x.id===member.userId)
 if(u?.status!=='Active'||u.appointmentMode!=='Reviewed')return false
 const a=list(u.appointments).find(x=>x.id===member.appointmentId&&x.userId===u.id)
 return appointmentActive(a,now)&&authority(a,c)&&canAction({...u,activeAppointmentId:a.id},'committee.participate',rows.rolePermissions,now)
}
export function currentCommitteeMember(c,user,rows,now=Date.now()){
 const a=selectedAppointment(user,now)
 if(!a||!effective(c,indiaDay(now)))return null
 return list(c.members).find(m=>m.userId===user.id&&m.appointmentId===a.id&&committeeMemberEligible(m,c,rows,now))||null
}
export function canConstitute(user,rows,now=Date.now()){
 const actor=resolveActor(user,now)
 return ['admin','director','cao'].includes(actor?.role)&&canAction(user,'committee.constitute',rows.rolePermissions,now)
}
export function committeeVisible(c,user,rows,now=Date.now()){
 const actor=resolveActor(user,now)
 if(!actor||actor.status!=='Active')return false
 if(canConstitute(user,rows,now)||!!currentCommitteeMember(c,user,rows,now))return true
 if(actor.appointmentMode==='Reviewed')return false
 return actor.role!=='coordinator'||c.kind==='state'||c.departmentId===actor.departmentId
}
export function eligibleCommitteePara(c,f){return !!f&&f.lifecycleVersion===1&&!!f.issuedAt&&!['Disposed','Resolved','Closed'].includes(f.status)&&((c.kind==='ordinary'&&f.part==='II(B)'||c.kind==='serious'&&f.part==='II(A)')&&f.departmentId===c.departmentId||c.kind==='state'&&['II(A)','II(B)'].includes(f.part))}
export function committeeProjection(rows,user,now=Date.now()){
 const committees=list(rows.committees).filter(c=>committeeVisible(c,user,rows,now))
 const ids=new Set(committees.map(c=>c.id))
 const committeeCandidates=committees.flatMap(c=>currentCommitteeMember(c,user,rows,now)?.seat==='secretary'?list(rows.findings).filter(f=>eligibleCommitteePara(c,f)).map(f=>({committeeId:c.id,id:f.id,officialNumber:f.officialNumber,title:f.title,part:f.part,auditId:f.auditId})):[])
 const committeeMeetings=list(rows.committeeMeetings).filter(m=>ids.has(m.committeeId)).map(m=>{const c=committees.find(c=>c.id===m.committeeId),member=currentCommitteeMember(c,user,rows,now);const {agendaVersions,minutesVersions,decisions,attendance,correctionReason,offlineReference,...metadata}=m;if(isAdministrator(user,now))return metadata;if(!member)return metadata;const own=member.seat==='secretary';return {...metadata,agendaVersions:own?list(agendaVersions):list(agendaVersions).filter(a=>a.publishedAt),minutesVersions:own||member.seat==='chair'?list(minutesVersions):list(minutesVersions).filter(v=>v.confirmedAt),attendance:list(attendance),decisions:own?list(decisions):[],correctionReason:own?correctionReason:undefined,offlineReference:own?offlineReference:undefined}})
 return {committees,committeeMeetings,committeeCandidates}
}
function validateCommitteePayload(form,rows,actor,existingId=null,now=Date.now()){
 const c={id:clean(form.id),name:clean(form.name),kind:form.kind,departmentId:form.kind==='state'?null:clean(form.departmentId),orderRef:clean(form.orderRef),startDate:clean(form.startDate),endDate:clean(form.endDate),cadence:form.cadence,policyRef:clean(form.policyRef),quorum:form.quorum===''||form.quorum==null?null:Number(form.quorum),recusalPolicy:clean(form.recusalPolicy),votingPolicy:clean(form.votingPolicy),members:list(form.members).map(m=>({userId:clean(m.userId),appointmentId:clean(m.appointmentId),seat:m.seat,name:list(rows.users).find(u=>u.id===m.userId)?.name||m.userId,alternateFor:clean(m.alternateFor)||null}))}
 if(!c.id||!c.name||!Object.hasOwn(COMMITTEE_KINDS,c.kind)||!c.orderRef||!dateValid(c.startDate)||c.endDate&&(!dateValid(c.endDate)||c.endDate<c.startDate)||!CADENCES.includes(c.cadence))throw Error('Enter the constitution order, effective dates, name and cadence.')
 if(c.kind!=='state'&&!list(rows.departments).some(d=>d.id===c.departmentId&&d.status==='Active'))throw Error('Select an active department.')
 if(list(rows.committees).some(x=>x.id!==existingId&&(x.id===c.id||x.kind===c.kind&&x.departmentId===c.departmentId&&(!x.endDate||x.endDate>=c.startDate)&&(!c.endDate||c.endDate>=x.startDate))))throw Error('An overlapping constitution already exists for this jurisdiction and kind.')
 const members=c.members,primary=members.filter(m=>m.seat!=='alternate')
 if(primary.filter(m=>m.seat==='chair').length!==1||primary.filter(m=>m.seat==='secretary').length!==1||new Set(members.map(m=>m.userId)).size!==members.length||members.some(m=>!['chair','secretary','member','alternate'].includes(m.seat)))throw Error('Choose distinct members, exactly one chair and one secretary.')
 if(members.some(m=>m.seat==='alternate'&&(!primary.some(p=>p.userId===m.alternateFor)||members.filter(x=>x.seat==='alternate'&&x.alternateFor===m.alternateFor).length!==1)))throw Error('Each alternate must name one distinct primary member.')
 if(members.some(m=>!committeeMemberEligible(m,c,rows,dayTime(c.startDate))))throw Error('Every member needs an eligible reviewed appointment at the effective date, with committee participation permission and matching jurisdiction.')
 if(c.quorum!==null&&(!Number.isSafeInteger(c.quorum)||c.quorum<1||c.quorum>primary.length||!c.policyRef))throw Error('Enter a documented quorum within the primary seat count, or leave it pending.')
 return c
}
export function constituteCommittee(form,rows,actor,now=Date.now()){
 if(!canConstitute(actor,rows,now))throw Error('Only an authorized administrator, Director, or Chief Audit Officer may register a committee constitution.')
 const c=validateCommitteePayload(form,rows,actor,null,now)
 return {...c,createdBy:actor.id,createdAt:new Date(now).toISOString()}
}
export function updateCommittee(old,form,rows,actor,now=Date.now()){
 if(!canConstitute(actor,rows,now))throw Error('Only an authorized administrator, Director, or Chief Audit Officer may edit a committee constitution.')
 if(!old)throw Error('Committee constitution no longer exists.')
 const c=validateCommitteePayload({...form,id:old.id},rows,actor,old.id,now)
 return {...old,...c,updatedBy:actor.id,updatedAt:new Date(now).toISOString()}
}
export function deleteCommittee(old,rows,actor,now=Date.now()){
 if(!canConstitute(actor,rows,now))throw Error('Only an authorized administrator, Director, or Chief Audit Officer may delete a committee constitution.')
 if(!old)throw Error('Committee constitution no longer exists.')
 return null
}
export function committeePeriod(c,date){
 if(!dateValid(date))throw Error('Enter a valid meeting date.')
 const [year,month]=date.split('-').map(Number),fy=month>=4?year:year-1
 if(c.cadence==='Monthly')return fy+'-M'+String(month).padStart(2,'0')
 if(c.cadence==='Quarterly')return fy+'-Q'+(Math.floor(((month+8)%12)/3)+1)
 return date
}
export function committeePolicyReady(c){return !!(c?.policyRef&&Number.isSafeInteger(c.quorum)&&c.quorum>0&&c.recusalPolicy&&c.votingPolicy)}
export function scheduleCommitteeMeeting(form,c,rows,actor,now=Date.now()){
 const member=currentCommitteeMember(c,actor,rows,now)
 if(member?.seat!=='secretary')throw Error('A current named committee secretary must schedule the meeting.')
 const date=clean(form.date),time=clean(form.time),venue=clean(form.venue),id=clean(form.id)
 if(!id||!dateValid(date)||date<indiaDay(now)||!effective(c,date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!venue)throw Error('Enter a future/current date within the constitution, time and venue.')
 if(!committeeMemberEligible(member,c,rows,dayTime(date)))throw Error('Secretary appointment does not cover the meeting date.')
 const period=committeePeriod(c,date)
 if(list(rows.committeeMeetings).some(m=>m.id===id||m.committeeId===c.id&&m.period===period&&m.status!=='Cancelled'))throw Error('A meeting already exists for this committee and period.')
 const eligible=c.members.filter(m=>committeeMemberEligible(m,c,rows,now)&&committeeMemberEligible(m,c,rows,dayTime(date)))
 return {id,committeeId:c.id,period,date,time,venue,status:'Scheduled',orderRef:c.orderRef,createdAt:new Date(now).toISOString(),createdBy:actor.id,revision:1,invited:eligible.map(m=>({userId:m.userId,appointmentId:m.appointmentId})),conflicts:[]}
}
export function discloseCommitteeConflict(meeting,c,form,rows,actor,now=Date.now()){
 const member=currentCommitteeMember(c,actor,rows,now)
 if(!meeting||meeting.committeeId!==c?.id||!member||meeting.status!=='Scheduled')throw Error('A current committee member and scheduled meeting are required.')
 if(meeting.revision!==form.revision)throw Error('Meeting changed. Reload and retry.')
 const reason=clean(form.reason)
 if(!reason)throw Error('Enter the conflict and recusal reason.')
 return {...meeting,revision:meeting.revision+1,conflicts:[...list(meeting.conflicts),{userId:actor.id,appointmentId:member.appointmentId,reason,date:new Date(now).toISOString()}]}
}

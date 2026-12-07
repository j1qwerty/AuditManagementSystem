import {canAccess} from './scopeRules.js'
import {canPrepare,dateField} from './fieldworkRules.js'
import {indiaDay} from './appointmentRules.js'
const clean=v=>String(v??'').trim()
export function recordMeeting(a,form,rows,actor,now=new Date().toISOString()){
 if(!a||a.status!=='In Progress'||actor?.role==='coordinator'||!canAccess(actor,'audit.execute',a,rows)||!canPrepare(a,actor)||(a.revision||0)!==form.revision)throw Error('Current audit fieldwork permission and revision required.')
 const date=dateField(form.date),attendees=clean(form.attendees),discussion=clean(form.discussion),reference=clean(form.reference),type=form.type
 if(!['Entry','Exit'].includes(type)||!date||date>indiaDay(Date.parse(now))||!attendees||!discussion||!reference||!form.id||(a.meetingNotes||[]).some(x=>x.id===form.id))throw Error('Record the meeting type, actual date, attendees, reference and discussion.')
 const note={id:form.id,type,date,attendees,discussion,reference,disagreements:clean(form.disagreements),evidenceReference:clean(form.evidenceReference),recordedBy:actor.name,recordedAt:now}
 return {...a,revision:(a.revision||0)+1,meetingNotes:[...(a.meetingNotes||[]),note]}
}
export function meetingWord(a,n){
 if(!a||!n||!(a.meetingNotes||[]).some(x=>x.id===n.id))throw Error('Recorded audit meeting required.')
 const p=(text,style='Normal')=>({kind:'paragraph',style,text:String(text??'')})
 return [p(n.type+' meeting minutes','Title'),p('Editable recorded meeting notes. Not confirmed minutes or an official objection decision.'),{kind:'table',rows:[['Particular','Recorded value'],['Audit',a.code],['Office',a.unitName],['Reference',n.reference],['Meeting date',n.date],['Attendees',n.attendees],['Recorded by',n.recordedBy],['Recorded at',n.recordedAt]]},p('Discussion and agreed actions','Heading1'),p(n.discussion),p('Disagreements / matters outstanding','Heading1'),p(n.disagreements),p('Evidence references','Heading1'),p(n.evidenceReference),p('Officer / designation / signature: ____________________')]
}

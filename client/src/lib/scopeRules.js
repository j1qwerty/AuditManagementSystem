import {noticeVisible} from './noticeRules.js'
import {documentAccess} from './documentRules.js'
export function messageParticipant(userId,m){return m.from===userId||(m.to||[]).includes(userId)}
export function inDepartmentScope(user,record){return !!user&&(user.role!=='coordinator'||!!user.departmentId&&record?.departmentId===user.departmentId)}
export function visibleWorkspace(data,user){
 if(!user)return data
 const messages=data.messages.filter(m=>messageParticipant(user.id,m))
 const documents=data.documents.filter(d=>documentAccess(user,d))
 const notices=(data.notices||[]).filter(n=>noticeVisible(user,n))
 if(user.role==='unassigned')return {...data,messages:[],documents:[],notices:[],departments:[],audits:[],findings:[],observations:[],reports:[],transactions:[],commsLogs:[],activity:[],emailOutbox:[],loginEvents:[]}
 if(user.role!=='coordinator')return {...data,messages,documents,notices}
 const own=rows=>rows.filter(r=>inDepartmentScope(user,r))
 const audits=own(data.audits),ids=new Set(audits.map(a=>a.id))
 return {...data,messages,documents,notices,departments:data.departments.filter(d=>d.id===user.departmentId),audits,findings:own(data.findings),observations:own(data.observations),reports:own(data.reports),transactions:own(data.transactions),commsLogs:data.commsLogs.filter(l=>ids.has(l.auditId)||(l.recipients||[]).some(r=>r.userId===user.id)),activity:[],emailOutbox:[],loginEvents:[]}
}
export function assertScope(user,record){if(!inDepartmentScope(user,record))throw new Error('This record is outside your department.')}
export function threadParticipants(messages,threadId,userId){const thread=messages.filter(m=>m.threadId===threadId);if(!thread.length||!thread.some(m=>messageParticipant(userId,m)))throw new Error('Conversation unavailable.');return [...new Set(thread.filter(m=>messageParticipant(userId,m)).flatMap(m=>[m.from,...(m.to||[])]))]}
export function mergeReader(record,userId){return {...record,readBy:[...new Set([...(record.readBy||[]),userId])]}}

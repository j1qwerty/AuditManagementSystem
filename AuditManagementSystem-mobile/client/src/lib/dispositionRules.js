import {hasWorkflowAuthority} from './permissions.js'
import {canAccess} from './scopeRules.js'
import {recoveryTotals} from './recoveryRules.js'
import {selectedAppointment} from './appointmentRules.js'
const list=v=>Array.isArray(v)?v:[]
const clean=v=>String(v??'').trim()
const terminal=f=>['Closed','Resolved','Disposed'].includes(f.status)
const allowed=(actor,action,f,rows,now)=>hasWorkflowAuthority(actor,now)&&actor.role!=='coordinator'&&canAccess(actor,action,f,rows,now)
export function dispositionReadiness(f,rows){
 const report=list(rows.reports).find(r=>r.id===f.issuedReportId&&r.version===f.issuedReportVersion&&r.status==='Final'&&r.officialInspection&&r.auditId===f.auditId&&r.departmentId===f.departmentId)
 if(f.lifecycleVersion!==1||!f.issuedAt||!['II(A)','II(B)'].includes(f.part)||!report?.snapshot?.inputs?.findings?.some(p=>p.id===f.id&&p.officialNumber===f.officialNumber&&p.part===f.part))return 'Latest issued official para required.'
 const last=list(f.replyVersions).at(-1),reopened=list(f.dispositionHistory).filter(h=>h.type==='Reopened').at(-1)
 if(last?.state!=='Compliant'||!last.verifiedBy||!last.verifiedAt||!last.submittedBy||[last.by,last.submittedBy].includes(last.verifiedBy)||(reopened&&Date.parse(last.verifiedAt)<=Date.parse(reopened.at)))return 'Independent compliant verification of the current reply required.'
 const totals=recoveryTotals(f)
 if(totals.confirmed===null||totals.balance!==0||totals.pending!==0||list(f.recoveryLedger).some(x=>x.state==='Pending'))return 'Confirm recovery assessment and clear pending or outstanding balances by verified receipt or authorized adjustment.'
 return ''
}
export function committeeDisposalChoices(f,rows){
 if(!f||terminal(f))return []
 return list(rows.committeeMeetings).flatMap(m=>{
  const c=list(rows.committees).find(c=>c.id===m.committeeId)
  const v=list(m.minutesVersions).filter(v=>v.confirmedAt).at(-1)
  if(!c||m.phase!=='Minutes confirmed'||!v||!v.confirmedBy||v.confirmedBy===v.submittedBy||c.departmentId!==f.departmentId||c.kind!==(f.part==='II(A)'?'serious':'ordinary'))return []
  const item=list(v.cases).find(p=>p.id===f.id&&p.revision===(f.revision||0)&&p.auditId===f.auditId&&p.departmentId===f.departmentId&&p.unitId===f.unitId&&p.reportId===f.issuedReportId&&p.reportVersion===f.issuedReportVersion&&p.part===f.part&&p.officialNumber===f.officialNumber)
  const d=list(v.decisions).find(d=>d.findingId===f.id&&d.decision==='Dispose')
  if(!item||!d||!v.confirmationReference)return []
  return [{meetingId:m.id,minutesVersion:v.version,committeeId:c.id,committeeName:c.name,confirmedAt:v.confirmedAt,reference:v.confirmationReference,decision:d.decision,reason:d.reason}]
 })
}
export function dispositionProjection(rows,actor,now=Date.now()){
 return list(rows.findings).filter(f=>f.lifecycleVersion===1&&f.issuedAt&&allowed(actor,'para.dispose',f,rows,now)).map(f=>({id:f.id,choices:committeeDisposalChoices(f,rows),blocker:dispositionReadiness(f,rows)}))
}
const fingerprint=f=>JSON.stringify([f.issuedReportId,f.issuedReportVersion,list(f.replyVersions).at(-1),f.confirmedRecoverablePaise,f.recoveryLedger,list(f.dispositionHistory).at(-1)])
export function dispositionCommand(f,cmd,rows,actor,now=Date.now()){
 if(!f||f.lifecycleVersion!==1||!f.issuedAt||!['II(A)','II(B)'].includes(f.part)||!Number.isFinite(now)||cmd.revision!==(f.revision||0)||!clean(cmd.reason))throw Error('Issued para, current revision and reason required.')
 const at=new Date(now).toISOString(),appointmentId=selectedAppointment(actor,now)?.id
 const next={...f,revision:(f.revision||0)+1},history=list(f.dispositionHistory)
 const require=action=>{if(!allowed(actor,action,f,rows,now))throw Error('Current reviewed appointment and explicit scoped authority required.')}
 const entry={at,by:actor.id,appointmentId,reason:clean(cmd.reason),reference:clean(cmd.reference)}
 if(cmd.action==='requestAuthority'){
  require('para.dispose');if(terminal(f)||!clean(cmd.reference)||f.disposalAuthority?.state==='Pending')throw Error('Open para and legal authority reference required; no duplicate pending request.')
  const blocker=dispositionReadiness(f,rows);if(blocker)throw Error(blocker)
  return {...next,disposalAuthority:{...entry,state:'Pending',fingerprint:fingerprint(f)},authorityHistory:[...list(f.authorityHistory),{...entry,type:'Requested'}]}
 }
 if(cmd.action==='approveAuthority'||cmd.action==='rejectAuthority'){
  require('para.authority.approve');const a=f.disposalAuthority
  if(terminal(f)||a?.state!=='Pending'||a.by===actor.id||a.fingerprint!==fingerprint(f)||!clean(cmd.reference))throw Error('Independent current legal-authority decision with reference required.')
  const state=cmd.action==='approveAuthority'?'Approved':'Rejected'
  return {...next,disposalAuthority:{...a,state,approvedBy:actor.id,approvedAt:at,approvalReference:entry.reference,approvalReason:entry.reason},authorityHistory:[...list(f.authorityHistory),{...entry,type:state}]}
 }
 if(cmd.action==='dispose'){
  require('para.dispose');if(terminal(f))throw Error('Para is already terminal.')
  const blocker=dispositionReadiness(f,rows);if(blocker)throw Error(blocker)
  let authority
  if(cmd.authority==='committee'){
   authority=committeeDisposalChoices(f,rows).find(c=>c.meetingId===cmd.meetingId&&c.minutesVersion===Number(cmd.minutesVersion))
   if(!authority)throw Error('Current confirmed committee disposal decision for this exact para required.')
   authority={...authority,kind:'Committee'}
  }else if(cmd.authority==='legal'){
   const a=f.disposalAuthority
   if(a?.state!=='Approved'||a.by===a.approvedBy||a.fingerprint!==fingerprint(f))throw Error('Current independently approved legal authority required.')
   authority={kind:'Legal authority',reference:a.reference,approvalReference:a.approvalReference,approvedBy:a.approvedBy,approvedAt:a.approvedAt}
  }else throw Error('Choose a documented disposal authority.')
  const reply=list(f.replyVersions).at(-1)
  return {...next,status:'Disposed',paraState:'Disposed',disposedAt:at,reopenRequest:null,dispositionHistory:[...history,{...entry,type:'Disposed',authority,replyVersion:reply.version,verifiedBy:reply.verifiedBy,replyFileIds:list(reply.files).map(x=>x.id),recovery:recoveryTotals(f),recoveryReferenceIds:list(f.recoveryLedger).map(x=>x.id)}]}
 }
 if(cmd.action==='requestReopen'){
  require('para.reopen.request');if(f.status!=='Disposed'||!history.some(x=>x.type==='Disposed')||f.reopenRequest?.state==='Pending'||!clean(cmd.reference))throw Error('Disposed para and documented reopening request required.')
  return {...next,reopenRequest:{...entry,state:'Pending'},reopenHistory:[...list(f.reopenHistory),{...entry,type:'Requested'}]}
 }
 if(cmd.action==='approveReopen'||cmd.action==='rejectReopen'){
  require('para.reopen.approve');const a=f.reopenRequest
  if(f.status!=='Disposed'||a?.state!=='Pending'||a.by===actor.id||!clean(cmd.reference))throw Error('Independent reopening decision with reference required.')
  const state=cmd.action==='approveReopen'?'Approved':'Rejected'
  return {...next,reopenRequest:{...a,state,decidedBy:actor.id,decidedAt:at,decisionReference:entry.reference,decisionReason:entry.reason},reopenHistory:[...list(f.reopenHistory),{...entry,type:state}],...(state==='Approved'?{status:'Open',paraState:'Reopened',complianceStatus:'Pending',disposalAuthority:null,dispositionHistory:[...history,{...entry,type:'Reopened',request:a}]}:{})}
 }
 throw Error('Unknown disposition action.')
}
const day=v=>{const n=Date.parse(v);return Number.isFinite(n)?new Date(n+19800000).toISOString().slice(0,10):''}
const validDay=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
export const OBJECTION_FLOW_KEYS=['opening','additions','disposed','reopened','closing']
const emptyFlow=()=>Object.fromEntries(OBJECTION_FLOW_KEYS.map(key=>[key,0]))
export function objectionRegisterRows(findings,from,to){
 if(!validDay(from)||!validDay(to)||from>to)return []
 const rows=[]
 for(const f of list(findings)){
  const issued=day(f.issuedAt)
  if(f.lifecycleVersion!==1||!issued||issued>to||!['II(A)','II(B)'].includes(f.part))continue
  const row={id:f.id,departmentId:f.departmentId,part:f.part,issuedDay:issued,...emptyFlow()}
  let open=false
  const events=[{type:'Issued',at:f.issuedAt},...list(f.dispositionHistory).filter(e=>['Disposed','Reopened'].includes(e.type)&&Date.parse(e.at)>=Date.parse(f.issuedAt))].filter(e=>day(e.at)&&day(e.at)<=to).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at))
  for(const e of events.filter(e=>day(e.at)<from)){if(e.type==='Issued'||e.type==='Reopened')open=true;else if(e.type==='Disposed')open=false}
  if(open)row.opening++
  for(const e of events.filter(e=>day(e.at)>=from)){if(e.type==='Issued'&&!open){row.additions++;open=true}else if(e.type==='Reopened'&&!open){row.reopened++;open=true}else if(e.type==='Disposed'&&open){row.disposed++;open=false}}
  if(open)row.closing++
  rows.push(row)
 }
 return rows
}
export function objectionRegister(findings,from,to){
 const groups=new Map()
 for(const row of objectionRegisterRows(findings,from,to)){
  const key=row.departmentId+'|'+row.part,g=groups.get(key)||{departmentId:row.departmentId,part:row.part,...emptyFlow()}
  for(const k of OBJECTION_FLOW_KEYS)g[k]+=row[k]
  groups.set(key,g)
 }
 return [...groups.values()]
}

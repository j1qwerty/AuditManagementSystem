import {linkedOfficialFinding} from './complianceCases.js'
import {canAccess} from './scopeRules.js'
import {officeRecipient} from './requestRules.js'
const clean=v=>String(v??'').trim()
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
export const replyFileIds=f=>(f.replyVersions||[]).flatMap(r=>(r.files||[]).map(x=>x.id))
export function replyCommand(f,cmd,rows,actor,now=new Date().toISOString()){
 const a=rows.audits.find(a=>a.id===f?.auditId)
 if(!a||!f.issuedAt||f.lifecycleVersion!==1||['Disposed','Resolved','Closed'].includes(f.status)||f.revision!==cmd.revision)throw Error('Para is not an outstanding issued version. Refresh.')
 const office=(f.recipientIds||[]).includes(actor.id)&&officeRecipient(actor,a,rows)&&canAccess(actor,'finding.respond',f,rows)
 const reviewer=actor.role!=='coordinator'&&canAccess(actor,'finding.close',f,rows)
 const versions=f.replyVersions||[],last=versions.at(-1),history=[...(f.paraHistory||[]),{action:cmd.action,by:actor.id,at:now,reason:clean(cmd.reason)}],next={...f,revision:(f.revision||0)+1,paraHistory:history}
 if(cmd.action==='draft'){
  if(!office||last&&['Draft','Submitted'].includes(last.state)||(!cmd.nil&&!clean(cmd.text))||cmd.nil&&!clean(cmd.reason)||!clean(cmd.reference)||!cmd.nil&&(!clean(cmd.owner)||!date(cmd.actionDue)))throw Error('Prepare a reply with reference, action owner and date, or a reason for nil response.')
  return {...next,paraState:'Reply draft',replyVersions:[...versions,{version:versions.length+1,state:'Draft',by:actor.id,at:now,text:clean(cmd.text),nil:!!cmd.nil,reason:clean(cmd.reason),reference:clean(cmd.reference),owner:clean(cmd.owner),actionDue:cmd.actionDue||null,files:cmd.files||[]}]}
 }
 if(cmd.action==='submit'){
  if(!office||last?.state!=='Draft'||!clean(cmd.reference))throw Error('Authorized office submission and approval reference required.')
  return {...next,paraState:'Reply submitted',replyVersions:[...versions.slice(0,-1),{...last,state:'Submitted',submittedBy:actor.id,submittedAt:now,approvalReference:clean(cmd.reference)}]}
 }
 if(cmd.action==='verify'){
  if(!reviewer||last?.state!=='Submitted'||[last.by,last.submittedBy].includes(actor.id)||!['Compliant','Partially Compliant','Non-Compliant','Returned'].includes(cmd.result)||!clean(cmd.reason))throw Error('Independent verification with result and reason required.')
  return {...next,paraState:cmd.result==='Compliant'?'Verified compliant':'Further action required',complianceStatus:cmd.result==='Returned'?'Pending':cmd.result,replyVersions:[...versions.slice(0,-1),{...last,state:cmd.result,verifiedBy:actor.id,verifiedAt:now,reviewReason:clean(cmd.reason)}]}
 }
 if(cmd.action==='requestExtension'){
  if(!office||!date(cmd.dueDate)||cmd.dueDate<=f.dueDate||!clean(cmd.reason)||f.extensionRequest?.state==='Pending')throw Error('Request a later date and give a reason.')
  return {...next,extensionRequest:{state:'Pending',date:cmd.dueDate,reason:clean(cmd.reason),by:actor.id,at:now}}
 }
 if(['grantExtension','denyExtension'].includes(cmd.action)){
  const r=f.extensionRequest
  if(!reviewer||r?.state!=='Pending'||r.by===actor.id||!clean(cmd.reason))throw Error('Independent extension decision required.')
  return {...next,dueDate:cmd.action==='grantExtension'?r.date:f.dueDate,extensionRequest:{...r,state:cmd.action==='grantExtension'?'Granted':'Denied',decidedBy:actor.id,decidedAt:now,decisionReason:clean(cmd.reason)}}
 }
 if(cmd.action==='nonResponse'){
  if(!reviewer||now.slice(0,10)<=f.dueDate||last&&last.state!=='Draft'||!clean(cmd.reason))throw Error('An overdue para without a submitted response is required.')
  return {...next,paraState:'No response recorded'}
 }
 throw Error('Unsupported response command.')
}
export function linkedParaProjection(o,findings){
 const f=linkedOfficialFinding(o,findings)
 if(!f)return o
 return {...o,originalObservationStatus:o.originalObservationStatus||o.status,originalObservationDueDate:o.originalObservationDueDate||o.dueDate,status:f.status==='Disposed'?'Resolved':'Open',complianceStatus:f.complianceStatus||'Pending',dueDate:f.dueDate,canonicalParaId:f.id,paraState:f.paraState}
}

import {resolveActor} from './appointmentRules.js'
import {canAccess} from './scopeRules.js'
const clean=v=>String(v||'').trim()
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
export const requestFiles=r=>(r.items||[]).flatMap(i=>(i.receipts||[]).flatMap(v=>v.fileIds||[]))
export function officeRecipient(user,audit,rows){
 const u=resolveActor(user)
 return !!u&&u.role==='coordinator'&&u.status==='Active'&&!!audit.unitId&&canAccess(u,'document.upload',audit,rows)&&(u.officeId===audit.unitId||u.appointmentMode==='Reviewed'&&u.appointment?.scopeKind==='office'&&u.appointment.scopeId===audit.unitId)
}
export function requestVisible(r,actor,audits,rows){
 const audit=audits.find(a=>a.id===r.auditId)
 if(!actor||actor.status!=='Active'||!audit)return false
 return actor.role!=='coordinator'||r.status!=='Draft'&&(r.recipientIds||[]).includes(actor.id)&&(!rows||officeRecipient(actor,audit,rows))
}
export function requestCommand(old,cmd,rows,actor,now=new Date().toISOString()){
 const a=rows.audits.find(a=>a.id===(old?.auditId||cmd.auditId))
 if(!a||!a.unitId||!canAccess(actor,'view',a,rows)||a.programmeKind==='surprise'&&!a.releasedAt)throw Error('A visible registered office engagement is required.')
 if((old?.revision||0)!==cmd.revision)throw Error('Request changed. Refresh and retry.')
 const auditSide=canAccess(actor,'audit.execute',a,rows)&&(['admin','cao'].includes(actor.role)||a.leadAuditorId===actor.id||(a.team||[]).some(t=>t.userId===actor.id))
 const lead=auditSide&&(actor.id===a.leadAuditorId||['admin','cao'].includes(actor.role))
 const recipient=old&&(old.recipientIds||[]).includes(actor.id)&&officeRecipient(actor,a,rows)
 if(cmd.action==='save'){
  if(!lead||old&&(old.status!=='Draft'||old.createdBy!==actor.id))throw Error('Only the lead or authorized audit manager can prepare a request.')
  const names=String(cmd.itemsText||'').split('\n').map(clean).filter(Boolean)
  if(!clean(cmd.period)||!date(cmd.deadline)||!clean(cmd.authority)||!names.length||new Set(names).size!==names.length)throw Error('Enter unique record items, period, deadline and request authority.')
  const recipients=[...new Set(cmd.recipientIds||[])]
  if(!recipients.length||recipients.some(id=>!officeRecipient(rows.users.find(u=>u.id===id),a,rows)))throw Error('Select authorized recipients for this office.')
  return {...old,id:cmd.id,auditId:a.id,departmentId:a.departmentId,unitId:a.unitId,officeName:a.unitName,period:clean(cmd.period),deadline:cmd.deadline,authority:clean(cmd.authority),recipientIds:recipients,status:'Draft',createdBy:actor.id,revision:cmd.revision+1,items:names.map((name,i)=>({id:cmd.id+':'+i,name,status:'Pending',receipts:[]})),history:[...(old?.history||[]),{action:'Saved draft',by:actor.id,at:now}]}
 }
 if(!old)throw Error('Request unavailable.')
 const next={...old,revision:old.revision+1,history:[...old.history,{action:cmd.action,by:actor.id,at:now,remarks:clean(cmd.remarks)}]}
 if(cmd.action==='dispatch'){
  if(!lead||old.status!=='Draft'||old.recipientIds.some(id=>!officeRecipient(rows.users.find(u=>u.id===id),a,rows)))throw Error('Draft is not dispatchable to its current recipients.')
  return {...next,status:'Open',issuedAt:now,issuedBy:actor.id}
 }
 if(!['Open','Partially supplied'].includes(old.status))throw Error('Request is not open.')
 if(cmd.action==='extend'){
  if(!lead||!date(cmd.deadline)||cmd.deadline<=old.deadline||!clean(cmd.remarks))throw Error('A later deadline and extension reason are required.')
  return {...next,deadline:cmd.deadline,history:[...next.history.slice(0,-1),{...next.history.at(-1),previousDeadline:old.deadline,newDeadline:cmd.deadline}]}
 }
 const item=old.items.find(i=>i.id===cmd.itemId)
 if(!item)throw Error('Record item unavailable.')
 let changed
 if(cmd.action==='supply'){
  if(!recipient||item.status==='Draft reply'&&item.receipts.at(-1)?.by!==actor.id||!['Pending','Deficient','Draft reply'].includes(item.status)||!clean(cmd.remarks)||!Array.isArray(cmd.files)||!cmd.files.length)throw Error('Only an authorized office recipient can prepare an outstanding record item with attachments and remarks.')
  changed={...item,status:'Draft reply',receipts:[...item.receipts,{version:item.receipts.length+1,by:actor.id,at:now,remarks:clean(cmd.remarks),fileIds:cmd.files.map(f=>f.id),names:cmd.files.map(f=>f.name),submittedAt:null}]}
 }else if(cmd.action==='submit'){
  if(!recipient||item.status!=='Draft reply'||item.receipts.at(-1)?.by!==actor.id)throw Error('Only the authorized preparer can submit the staged reply.')
  changed={...item,status:'Supplied',receipts:item.receipts.map((r,i)=>i===item.receipts.length-1?{...r,submittedAt:now}:r)}
 }else if(['accept','correct'].includes(cmd.action)){
  if(!auditSide||item.status!=='Supplied'||!clean(cmd.remarks))throw Error('Verify a submitted receipt and record remarks.')
  changed={...item,status:cmd.action==='accept'?'Accepted':'Deficient',reviewedBy:actor.id,reviewedAt:now,reviewRemarks:clean(cmd.remarks)}
 }else throw Error('Unknown request action.')
 const items=old.items.map(i=>i.id===item.id?changed:i)
 return {...next,items,status:items.every(i=>i.status==='Accepted')?'Complete':items.some(i=>i.status!=='Pending')?'Partially supplied':'Open'}
}

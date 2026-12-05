import {canAction} from './permissions.js'
const list=v=>Array.isArray(v)?v:[]
const clean=v=>String(v??'').trim()
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
export const RETENTION_STORES=['documents','audits','findings','reports','committees','committeeMeetings','departmentReturns','returnConsolidations','returnDirectives','correspondence','ruleReferences']
export function eligibleArchive(store,record){
 if(!record)return false
 switch(store){
  case 'documents':return !!record.archivedAt
  case 'audits':return record.status==='Closed'
  case 'findings':return record.status==='Disposed'||record.lifecycleVersion!==1&&['Closed','Resolved'].includes(record.status)
  case 'reports':return record.status==='Final'
  case 'committees':return !!record.endDate&&record.endDate<new Date().toISOString().slice(0,10)
  case 'committeeMeetings':return record.phase==='Minutes confirmed'||record.status==='Cancelled'
  case 'departmentReturns':return record.status==='Accepted'
  case 'returnConsolidations':return ['Forwarded','Sent to government'].includes(record.status)
  case 'returnDirectives':return record.status==='Completed'
  case 'correspondence':return ['Acknowledged','Declined'].includes(record.status)
  case 'ruleReferences':return record.status==='Superseded'
  default:return false
 }
}
export function retentionCommand(old,cmd,rows,actor,now=Date.now()){
 if(actor?.role!=='admin'||actor.status!=='Active'||!canAction(actor,'settings.manage',rows.rolePermissions,now))throw Error('Technical records administrator required.')
 const record=list(rows[cmd.store||old?.store]).find(x=>x.id===(cmd.recordId||old?.recordId)),store=old?.store||cmd.store,recordId=old?.recordId||cmd.recordId,reason=clean(cmd.reason),reference=clean(cmd.reference)
 if(!RETENTION_STORES.includes(store)||!record||!reason||!reference||(old?.revision||0)!==cmd.revision||cmd.id!==store+':'+recordId)throw Error('Choose an existing record, documented authority and latest retention revision.')
 const at=new Date(now).toISOString(),event={action:cmd.action,at,by:actor.id,reason,reference}
 if(cmd.action==='designate'){
  if(!cmd.permanent&&!date(cmd.retainUntil))throw Error('Use a documented retention date or permanent designation.')
  if(old?.permanent&&!cmd.permanent||old?.retainUntil&&!cmd.permanent&&cmd.retainUntil<old.retainUntil)throw Error('Retention cannot be shortened here. Obtain separate approved records disposal review.')
  return {...old,id:cmd.id,store,recordId,permanent:!!cmd.permanent,retainUntil:cmd.permanent?'':cmd.retainUntil,policyReference:reference,archived:!!old?.archived,revision:(old?.revision||0)+1,history:[...list(old?.history),event]}
 }
 if(!old||!['archive','restore'].includes(cmd.action)||cmd.action==='archive'&&(!eligibleArchive(store,record)||old.archived)||cmd.action==='restore'&&!old.archived)throw Error('Only eligible terminal records can be designated archived, or restored.')
 return {...old,archived:cmd.action==='archive',revision:old.revision+1,history:[...old.history,event]}
}
// No automatic disposal of official records or evidence, even after the recorded date.
export const retentionRegistered=(rows,store,id)=>list(rows.retentionRecords).some(x=>x.store===store&&x.recordId===id)

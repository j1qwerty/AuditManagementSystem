import {canAction} from './permissions.js'
import {canAccess} from './scopeRules.js'
import {selectedAppointment,indiaDay} from './appointmentRules.js'
const list=v=>Array.isArray(v)?v:[]
const clean=v=>String(v??'').trim()
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
const authority=(u,action,record,rows,now)=>u?.appointmentMode==='Reviewed'&&!!selectedAppointment(u,now)&&canAction(u,action,rows.rolePermissions,now)&&(record.departmentId?canAccess(u,action,record,rows,now):selectedAppointment(u,now).scopeKind==='state'&&selectedAppointment(u,now).scopeId==='UP')
// Keep the list of allowed create/edit scopes identical to the transactional rule.
export function referenceAuthority(user,action,record,rows,now=Date.now()){
 return !!(user?.status==='Active'&&authority(user,action,record,rows,now))
}
export function referenceScopes(user,rows,now=Date.now()){
 return [{departmentId:null,label:'Statewide'},...list(rows.departments).filter(d=>d.status!=='Inactive').map(d=>({departmentId:d.id,label:d.name}))].filter(s=>referenceAuthority(user,'reference.manage',s,rows,now))
}
export function referenceVisible(rule,u,rows,now=Date.now()){
 if(!u||u.status!=='Active')return false
 if(rule.status==='Unverified'||rule.status==='Submitted'||rule.status==='Returned')return rule.authorId===u.id||authority(u,'reference.review',rule,rows,now)
 if(!rule.departmentId)return true
 // A reviewed departmental rule is applicable to every authorized office/audit in that department.
 // Draft and review authority remain department-wide; this only extends approved reference reading.
 return canAccess(u,'view',rule,rows,now)||list(rows.departments).filter(d=>d.id===rule.departmentId).some(d=>list(d.units).some(unit=>canAccess(u,'view',{departmentId:d.id,unitId:unit.id},rows,now)))||list(rows.audits).some(a=>a.departmentId===rule.departmentId&&canAccess(u,'view',a,rows,now))
}
export function referenceCommand(old,cmd,rows,actor,now=Date.now()){
 const at=new Date(now).toISOString(),reason=clean(cmd.reason)
 if(!reason||(old?.revision||0)!==cmd.revision)throw Error('Latest reference revision and reason required.')
 const history=[...list(old?.history),{action:cmd.action,by:actor.id,at,reason}]
 if(cmd.action==='save'){
  const departmentId=clean(cmd.departmentId)||null,scope={departmentId}
  if(!authority(actor,'reference.manage',scope,rows,now)||old&&(!['Unverified','Returned'].includes(old.status)||old.authorId!==actor.id||old.departmentId!==departmentId))throw Error('Current reference author and scoped authority required.')
  const number=clean(cmd.number),title=clean(cmd.title),titleHi=clean(cmd.titleHi),issuer=clean(cmd.issuer),sourceUrl=clean(cmd.sourceUrl),sourceFile=cmd.sourceFile||old?.sourceFile||null
  if(!cmd.id||!number||!title&&!titleHi||!issuer||!date(cmd.orderDate)||!date(cmd.effectiveFrom)||cmd.effectiveTo&&(!date(cmd.effectiveTo)||cmd.effectiveTo<cmd.effectiveFrom)||!['Government order','Manual','Rule','Circular','Other'].includes(cmd.kind)||!['Any','Financial','Performance','Compliance','IT','Forensic'].includes(cmd.auditType))throw Error('Enter order number/date, authority, bilingual or single-language title and applicable dates/type.')
  if(sourceUrl){let u;try{u=new URL(sourceUrl)}catch{}if(!u||u.protocol!=='https:'||u.username||u.password)throw Error('External source must be an HTTPS URL without credentials.')}
  const parent=cmd.parentId?list(rows.ruleReferences).find(x=>x.id===cmd.parentId):null
  if(cmd.parentId&&(!parent||parent.status!=='Current'||parent.departmentId!==departmentId))throw Error('Select a current predecessor in the same scope.')
  if(old&&old.parentId!==(parent?.id||null))throw Error('Version lineage cannot change.')
  const familyId=parent?.familyId||old?.familyId||cmd.id
  if(!old&&list(rows.ruleReferences).some(x=>x.familyId===familyId&&['Unverified','Submitted','Returned'].includes(x.status)))throw Error('A pending revision already exists.')
  return {...old,id:cmd.id,familyId,parentId:parent?.id||null,version:old?.version||(parent?.version||0)+1,revision:(old?.revision||0)+1,departmentId,number,title,titleHi,issuer,kind:cmd.kind,auditType:cmd.auditType,orderDate:cmd.orderDate,effectiveFrom:cmd.effectiveFrom,effectiveTo:cmd.effectiveTo||'',sourceUrl,sourceFile,summary:clean(cmd.summary),category:clean(cmd.category),status:'Unverified',authorId:actor.id,history}
 }
 if(!old)throw Error('Reference unavailable.')
 if(cmd.action==='remove'){
  if(!referenceAuthority(actor,'reference.manage',old,rows,now)||old.authorId!==actor.id||!['Unverified','Returned'].includes(old.status))throw Error('Only the current scoped author may remove an editable draft.')
  if(list(rows.ruleReferences).some(r=>r.parentId===old.id))throw Error('A referenced predecessor cannot be removed.')
  return null
 }
 if(cmd.action==='submit'&&authority(actor,'reference.manage',old,rows,now)&&old.authorId===actor.id&&['Unverified','Returned'].includes(old.status)){
  if(!old.sourceUrl&&!old.sourceFile)throw Error('Record the original external source or local source file before review.')
  return {...old,status:'Submitted',revision:old.revision+1,history}
 }
 if(!['approve','return'].includes(cmd.action)||!authority(actor,'reference.review',old,rows,now)||old.status!=='Submitted'||old.authorId===actor.id)throw Error('Independent source review required.')
 if(cmd.action==='approve'&&!clean(cmd.reviewReference))throw Error('Record the source verification reference.')
 return {...old,status:cmd.action==='approve'?'Current':'Returned',revision:old.revision+1,reviewerId:actor.id,reviewedAt:at,reviewReference:clean(cmd.reviewReference),history}
}
// A superseded revision is usable for the recorded transaction date only.
// A reviewed successor provides a conservative upper bound; never guess an
// end date when neither the successor nor an explicit effective end is known.
export function referenceApplicable(rule,audit,day,rules=[]){
 if(!rule||!date(day)||!date(rule.effectiveFrom)||!['Current','Superseded'].includes(rule.status)||rule.departmentId&&rule.departmentId!==audit.departmentId||rule.auditType!=='Any'&&rule.auditType!==audit.type||rule.effectiveFrom>day||rule.effectiveTo&&(!date(rule.effectiveTo)||rule.effectiveTo<day))return false
 if(rule.status==='Current')return true
 const successor=list(rules).find(x=>x.id===rule.supersededBy&&x.parentId===rule.id&&x.familyId===rule.familyId&&['Current','Superseded'].includes(x.status)&&date(x.effectiveFrom))
 if(successor)return day<successor.effectiveFrom
 return !!rule.effectiveTo&&day<=rule.effectiveTo
}
export function referenceSnapshot(rule,audit,day,rules=[],clause=''){
 if(!referenceApplicable(rule,audit,day,rules))throw Error('Choose a reviewed applicable rule revision.')
 return {...Object.fromEntries(['id','familyId','version','number','title','titleHi','issuer','kind','category','orderDate','effectiveFrom','effectiveTo','sourceUrl','reviewReference','reviewedAt'].map(k=>[k,rule[k]??''])),applicableDate:day,clause:clean(clause)}
}
export const linkedReferences=record=>Array.isArray(record?.ruleReferenceSnapshots)&&record.ruleReferenceSnapshots.length?record.ruleReferenceSnapshots:record?.ruleReferenceSnapshot?[record.ruleReferenceSnapshot]:[]
export function linkReference(record,rule,audit,day,rules=[],clause=''){
 const s=referenceSnapshot(rule,audit,day,rules,clause),prior=linkedReferences(record)
 const links=[...prior.filter(x=>!(x.id===s.id&&(x.clause||'')===s.clause&&(x.applicableDate||day)===day)),s]
 return {...record,ruleReferenceSnapshot:links[0],ruleReferenceSnapshots:links,ruleReference:links.map(x=>x.number+' · '+(x.title||x.titleHi)+' (v'+x.version+')'+(x.clause?' · '+x.clause:'')).join('; ')}
}

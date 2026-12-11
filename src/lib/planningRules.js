import {resolveActor} from './appointmentRules.js'
import {ORGANIZATION_TYPES} from './upDirectory.js'
import { auditMode, planningContext } from './tenderRules.js'
import {canAction} from './permissions.js'
import {normalizeFrequency} from './auditTemplateRules.js'
export function requireAction(rows,actorId,action){
 const actor=rows.users.find(u=>u.id===actorId&&u.status==='Active')
 if(!actor)throw new Error('Your account is no longer active.')
 if(!canAction(actor,action,rows.rolePermissions))throw new Error('You do not have permission for this action.')
 return resolveActor(actor)
}
export function references(rows,field,id){
 return Object.entries(rows).filter(([name])=>!['users','rolePermissions','workspaceMeta'].includes(name)||field==='departmentId'&&name==='users').map(([name,records])=>[name,records.filter(row=>row[field]===id).length]).filter(([,count])=>count)
}
export function validateMembers(users,leadId,memberIds,required=false){
 const lead=users.find(u=>u.id===leadId&&u.status==='Active'&&['senior','cao'].includes(u.role))
 if((required||leadId)&&!lead)throw new Error('Select an active senior auditor or CAO as lead.')
 if(new Set(memberIds).size!==memberIds.length||memberIds.includes(leadId))throw new Error('Team members must be unique and exclude the lead.')
 const members=memberIds.map(id=>users.find(u=>u.id===id&&u.status==='Active'&&['senior','junior','coordinator'].includes(u.role)))
 if(members.some(u=>!u))throw new Error('Remove inactive or invalid team members before saving.')
 return {lead,members}
}
export function planFields(form,rows,previous){
 if(!form.title?.trim())throw new Error('Enter the audit title.')
 const dept=rows.departments.find(d=>d.id===form.departmentId&&(d.status||'Active')==='Active')
 if(!dept)throw new Error('Select an active department.')
 const start=new Date(form.startDate), duration=Number(form.duration), budget=Number(form.budgetLakh), risk=Number(form.riskScore)
 if(!form.startDate||!Number.isFinite(start.getTime()))throw new Error('Enter a valid start date.')
 if(!Number.isInteger(duration)||duration<1||duration>3650)throw new Error('Enter a positive whole number of field days.')
 if(!Number.isFinite(budget)||budget<0||!Number.isSafeInteger(Math.round(budget*100000)))throw new Error('Enter a valid non-negative budget.')
 if(form.riskScore===''||!Number.isFinite(risk)||risk<0||risk>100)throw new Error('Enter a risk score between 0 and 100.')
 const {lead,members}=validateMembers(rows.users,form.leadAuditorId,form.teamIds||[])
 const auditee=form.auditeeId&&(rows.auditees||[]).find(a=>a.id===form.auditeeId&&a.departmentId===dept.id)
 if(form.auditeeId&&!auditee)throw Error('Choose a registered auditee in this department.')
 const freq=normalizeFrequency(form.frequency||previous?.frequency||'One-time',form.customInterval??previous?.customInterval)
 const periodicReturn=form.periodicReturn?.enabled?{enabled:true,frequency:form.periodicReturn.frequency||'Quarterly',customInterval:form.periodicReturn.frequency==='Custom'?normalizeFrequency('Custom',form.periodicReturn.customInterval).customInterval:null,title:String(form.periodicReturn.title||'').trim(),dueDate:String(form.periodicReturn.dueDate||'').trim(),notes:String(form.periodicReturn.notes||'').trim()}:(form.periodicReturn?{enabled:false}:previous?.periodicReturn||null)
 return {auditeeId:auditee?.id||'',auditeeName:auditee?.name||'',templateId:form.templateId||previous?.templateId||'',frequency:freq.frequency,customInterval:freq.customInterval,periodicReturn,title:form.title.trim(),type:form.type,auditMode:auditMode(form.auditMode),...planningContext(form,dept,previous),departmentId:dept.id,departmentName:dept.name,priority:form.priority,startDate:start.toISOString(),endDate:new Date(start.getTime()+duration*86400000).toISOString(),auditPeriod:form.auditPeriod?.trim()||'As per audit programme',leadAuditorId:lead?.id||null,leadAuditorName:lead?.name||null,team:members.map((u,i)=>({userId:u.id,name:u.name,role:i===0?'Co-lead':'Auditor'})),allocatedBudget:Math.round(budget*100000),estimatedDays:duration,riskScore:risk,objectives:form.objectives||'',scope:form.scope||''}
}
export function nextAuditSequence(audits,meta,prefix,year){
 const stem=prefix+'-'+year+'-',id='audit-sequence:'+stem
 let value=meta.find(r=>r.id===id)?.value||0
 for(const a of audits)if(a.code?.startsWith(stem)){const n=Number(a.code.slice(stem.length));if(Number.isSafeInteger(n))value=Math.max(value,n)}
 value++
 return {code:stem+String(value).padStart(3,'0'),marker:{id,value}}
}
export function departmentFields(form,old,rows,id){
 const code=String(form.code||'').trim().toUpperCase(),name=form.name.trim(),annualBudget=Number(form.annualBudget),employeeCount=Number(form.employeeCount)
 if(!name||!code||!/^[A-Z0-9_-]+$/.test(code))throw new Error('Enter a name and a valid department code (letters, numbers, dash or underscore).')
 if(rows.departments.some(d=>d.id!==id&&String(d.code).trim().toUpperCase()===code))throw new Error('This department code already exists.')
 if(!Number.isFinite(annualBudget)||annualBudget<0)throw new Error('Budget must be finite and non-negative.')
 if(!Number.isSafeInteger(employeeCount)||employeeCount<0)throw new Error('Employee count must be a non-negative whole number.')
 const organizationType=form.organizationType||old?.organizationType||'Unclassified'
 if(!ORGANIZATION_TYPES.includes(organizationType))throw new Error('Choose a valid organization type.')
 return {...(old||{units:[],lastAuditDate:null}),id,code,name,organizationType,headName:form.headName,headDesignation:form.headDesignation,annualBudget,employeeCount,contactEmail:form.contactEmail,contactPhone:form.contactPhone,address:form.address,city:form.city||'Lucknow',established:Number(form.established)||new Date().getFullYear(),status:form.status}
}

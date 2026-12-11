import {officeIdentity} from './officeDirectory.js'
import {resolveActor} from './appointmentRules.js'
export const AUDITEE_KINDS=['Office','Scheme','Treasury','Institution','Other']
export const FY_RE=/^\d{4}-\d{2}$/
export function validFY(fy){return FY_RE.test(fy)&&Number(fy.slice(5))===(Number(fy.slice(0,4))+1)%100}
export function auditeeFields(old,form,rows,id,actor,now=new Date().toISOString()){
 const name=String(form.name||'').trim(),d=rows.departments.find(d=>d.id===form.departmentId&&d.status!=='Inactive'),u=d?.units?.find(u=>u.id===form.unitId&&u.status!=='Inactive')
 if(!name||!u||!AUDITEE_KINDS.includes(form.kind)||!validFY(form.fiscalYear))throw Error('Choose a name, registered office, kind and financial year (YYYY-YY).')
 if(!['Pending verification','Eligible','Excluded'].includes(form.eligibility))throw Error('Choose eligibility.')
 if(form.eligibility==='Eligible'&&!form.mandateReference?.trim())throw Error('An eligible entity requires the verified mandate/reference.')
 if(form.eligibility==='Excluded'&&(!form.exclusionReason?.trim()||!form.exclusionReference?.trim()))throw Error('Record the exclusion reason and approving order.')
 if(!['Low','Medium','High','Critical','Unassessed'].includes(form.riskCategory))throw Error('Choose a risk category.')
 const responsible=rows.users.find(x=>x.id===form.responsibleId&&x.status==='Active')
 if(form.responsibleId&&(!responsible||!['senior','cao','director'].includes(resolveActor(responsible).role)))throw Error('Choose an active audit officer.')
 if(rows.auditees.some(x=>x.id!==id&&x.departmentId===d.id&&x.unitId===u.id&&x.fiscalYear===form.fiscalYear&&x.kind===form.kind&&x.name.toLowerCase()===name.toLowerCase()))throw Error('Duplicate auditee in this financial year.')
 if(old&&old.revision!==(form.revision||0))throw Error('This entry changed. Reopen the form.')
 if(old&&rows.audits.some(a=>a.auditeeId===id)&&[old.departmentId,old.unitId,old.fiscalYear].join('|')!==[d.id,u.id,form.fiscalYear].join('|'))throw Error('Linked auditee identity cannot be changed.')
 const office=officeIdentity(d,u)
 return {...old,id,name,kind:form.kind,departmentId:d.id,unitId:u.id,officeName:u.name,district:office.district,districtId:office.districtId,division:office.division,divisionId:office.divisionId,fiscalYear:form.fiscalYear,eligibility:form.eligibility,mandateReference:String(form.mandateReference||'').trim(),cycle:String(form.cycle||'').trim(),riskCategory:form.riskCategory,lastAuditedPeriod:String(form.lastAuditedPeriod||'').trim(),lastAuditedDate:form.lastAuditedDate||'',nextDue:form.nextDue||'',responsibleId:responsible?.id||'',responsibleName:responsible?.name||'',exclusionReason:form.eligibility==='Excluded'?form.exclusionReason:'',exclusionReference:form.eligibility==='Excluded'?form.exclusionReference:'',revision:(old?.revision||0)+1,history:[...(old?.history||[]),{by:actor.id,at:now,eligibility:form.eligibility,reference:form.mandateReference||form.exclusionReference||''}]}
}
export function freezeCoverage(id,departmentId,fiscalYear,form,rows,actor,now=new Date().toISOString()){
 if(!validFY(fiscalYear)||!rows.departments.some(d=>d.id===departmentId)||!form.reference?.trim())throw Error('Select department, FY and an approved coverage reference.')
 if(rows.coverageSnapshots.some(s=>s.departmentId===departmentId&&s.fiscalYear===fiscalYear))throw Error('The FY denominator is already frozen.')
 const target=Number(form.target)
 if(form.target===''||!Number.isFinite(target)||target<0||target>100)throw Error('Enter a target percentage between 0 and 100.')
 return {id,departmentId,fiscalYear,reference:form.reference,target,definition:'Distinct eligible audited entities with completed or closed audits in this FY / frozen eligible entities',effectiveAt:now,approvedBy:actor.id,entries:rows.auditees.filter(a=>a.departmentId===departmentId&&a.fiscalYear===fiscalYear).map(a=>({id:a.id,name:a.name,eligibility:a.eligibility,districtId:a.districtId,divisionId:a.divisionId,unitId:a.unitId}))}
}
export function coverageStats(entries,audits,fy){
 const eligible=entries.filter(a=>a.eligibility==='Eligible'),eligibleIds=new Set(eligible.map(a=>a.id))
 const completed=audits.filter(a=>a.fiscalYear===fy&&['Completed','Closed'].includes(a.status)&&eligibleIds.has(a.auditeeId))
 const distinct=new Set(completed.map(a=>a.auditeeId))
 return {eligible:eligible.length,audited:distinct.size,percentage:eligible.length?100*distinct.size/eligible.length:null,excluded:entries.filter(a=>a.eligibility==='Excluded').length,pending:entries.filter(a=>a.eligibility==='Pending verification').length,duplicates:completed.length-distinct.size,uncovered:eligible.filter(a=>!distinct.has(a.id))}
}

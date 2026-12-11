// Tender metadata, separate from audit type and existing finding workflow.
export const AUDIT_MODES = ['Pre-audit', 'Post-audit']
export function auditMode(value) {
  if (value == null || value === '') return ''
  if (!AUDIT_MODES.includes(value)) throw new Error('Select a valid audit method.')
  return value
}
export const FINDING_CATEGORIES = [
  'Procurement', 'Compliance', 'Financial Irregularity', 'Performance', 'Fraud', 'IT Security',
  'Cash & Bank', 'Bills & Vouchers', 'Advances', 'Payroll & Benefits', 'Tax Deductions', 'Stock & Inventory', 'Construction Works'
]
export const PARA_EXAMPLES = {
  'Cash & Bank': 'Unreconciled cash book, missing BRS, unsigned daily closing',
  'Bills & Vouchers': 'Missing voucher, unauthorized expenditure, duplicate payment',
  'Advances': 'Unadjusted or overdue advance',
  'Procurement': 'Purchase splitting, missing tender or quotation, GeM exception',
  'Payroll & Benefits': 'Incorrect pay fixation, ACP, pension or GPF calculation',
  'Tax Deductions': 'TDS or GST-TDS not deducted or deposited',
  'Stock & Inventory': 'Missing stock entry or physical verification',
  'Construction Works': 'Unsigned measurement book, unsupported payment, missing photographs'
}
export function recordMetadata(form) {
  const physicalReference = String(form.physicalReference ?? '').trim()
  const recordReference = String(form.recordReference ?? '').trim()
  const retentionUntil = String(form.retentionUntil ?? '').trim()
  if (retentionUntil && (!/^\d{4}-\d{2}-\d{2}$/.test(retentionUntil) || !Number.isFinite(Date.parse(retentionUntil)) || new Date(retentionUntil).toISOString().slice(0,10) !== retentionUntil)) throw new Error('Enter a valid retention date.')
  return {physicalReference, recordReference, retentionUntil, permanentRetention: form.permanentRetention === true}
}

export function planningContext(form,department,previous) {
  const unitId=form.unitId||'',studyId=form.studyId||''
  const unit=(department.units||[]).find(u=>u.id===unitId)
  if(unitId&&(!unit||((unit.status||'Active')!=='Active'&&previous?.unitId!==unitId)))throw new Error('Select an active unit in the selected department.')
  const study=(department.systemStudies||[]).find(s=>s.id===studyId)
  if(studyId&&(!study||study.status!=='Approved'||(study.unitId&&study.unitId!==unitId)))throw new Error('Select an approved study for the selected department and unit.')
  return {unitId,unitName:unit?.name||'',studyId,studyProcess:study?.process||'',studyVersion:study?.revision??null}
}
const preChecks=[
 ['Bills & Vouchers','Check the payment claim, supporting vouchers and competent sanction before payment.'],
 ['Payroll & Benefits','Verify applicable pay fixation, ACP, pension, GPF or retirement benefit calculations.'],
 ['Procurement','Check procurement records and applicable approval requirements.'],
 ['Tax Deductions','Check applicable deductions and supporting calculation.']
]
const postChecks=[
 ['Cash & Bank','Check cash book closing, signatures, bank reconciliation and unexplained differences.'],
 ['Bills & Vouchers','Reconcile vouchers, bills, competent approvals and possible duplicate payments.'],
 ['Advances','Review outstanding advances and adjustment evidence.'],
 ['Procurement','Review tenders, quotations, applicable GeM records and possible purchase splitting.'],
 ['Stock & Inventory','Check stock entries and physical verification records.'],
 ['Payroll & Benefits','Review pay fixation, increments, benefits and excess payments.'],
 ['Tax Deductions','Verify applicable TDS and GST-TDS deductions and deposits.'],
 ['Construction Works','Check measurement book, certification, payment progress and supporting photographs.']
]
export function methodChecklist(mode){
  if(!AUDIT_MODES.includes(mode))return null
  return {id:'method-checklist-'+mode, name:mode+' — suggested verification checklist',type:mode,description:'Illustrative checks. Apply the department-approved rules and limits; no legal conclusion is automated.',system:true,items:(mode==='Pre-audit'?preChecks:postChecks).map(([category,item])=>({category,item}))}
}
export function paraMetadata(form){
  return {paraReference:String(form.paraReference||'').trim(),ruleReference:String(form.ruleReference||'').trim(),recommendation:String(form.recommendation||'').trim()}
}
export function observationSource(form){
  const source=form.source||'Internal audit', externalReference=String(form.externalReference||'').trim()
  if(!['Internal audit','CAG / AG reference','Other external reference'].includes(source))throw new Error('Select a valid observation source.')
  if(source!=='Internal audit'&&!externalReference)throw new Error('Enter the external observation reference.')
  return {source,externalReference}
}
export function retentionProtected(doc,today=new Date().toISOString().slice(0,10)){
  return !!doc.permanentRetention||!!doc.retentionUntil&&doc.retentionUntil>=today
}
export function validateRetentionChange(old,next,actor){
  if(actor.role!=='admin'&&(old.permanentRetention&&!next.permanentRetention||old.retentionUntil&&(!next.retentionUntil||next.retentionUntil<old.retentionUntil)))throw new Error('Only an administrator may shorten or remove a retention designation.')
}

export function fieldAssignment(audit,form,old,users){
  const id=form.assignedTo||''
  if(!id)return {assignedTo:'',assignedName:''}
  const members=new Set([audit.leadAuditorId,...(audit.team||[]).map(t=>t.userId)])
  const user=users.find(u=>u.id===id&&u.status==='Active')
  if(id===old?.assignedTo&&(!members.has(id)||!user))return {assignedTo:id,assignedName:old.assignedName||''}
  if(!members.has(id)||!user)throw new Error('Select an active audit team member.')
  return {assignedTo:id,assignedName:user.name}
}
export function evidenceLocation(coords,at){
  if(!coords)return null
  const {latitude,longitude,accuracy}=coords
  if(!Number.isFinite(latitude)||Math.abs(latitude)>90||!Number.isFinite(longitude)||Math.abs(longitude)>180||!Number.isFinite(accuracy)||accuracy<0||!Number.isFinite(Date.parse(at)))throw new Error('Location could not be validated.')
  return {latitude,longitude,accuracy,capturedAt:at}
}
export function verifiedComplianceHistory(observations,now=new Date(),count=6){
  const result=[]
  for(let i=count-1;i>=0;i--){
    const start=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-i,1))
    const end=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+1,1))
    const cohort=observations.filter(o=>{const at=Date.parse(o.history?.[0]?.date||o.raisedDate);return Number.isFinite(at)&&at<end.getTime()})
    const verified=cohort.filter(o=>o.status==='Resolved'&&o.complianceStatus==='Compliant'&&Number.isFinite(Date.parse(o.resolvedAt))&&Date.parse(o.resolvedAt)<end.getTime()).length
    result.push({label:start.toLocaleString('en',{month:'short',timeZone:'UTC'}),value:cohort.length?Math.round(verified/cohort.length*100):null,verified,total:cohort.length})
  }
  return result
}

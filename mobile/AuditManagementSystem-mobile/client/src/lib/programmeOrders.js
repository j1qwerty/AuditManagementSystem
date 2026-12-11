export const PROGRAMME_KINDS=['regular','periodic','interim','surprise','partial','special','standards','system','performance','management']
const clean=v=>String(v||'').trim()
const validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
export function programmeOrder(item,plan,rows){
 const programmeKind=item.programmeKind||'regular'
 if(!PROGRAMME_KINDS.includes(programmeKind))throw Error('Invalid programme kind.')
 const orderReference=clean(item.orderReference),orderAuthority=clean(item.orderAuthority),orderDate=item.orderDate||'',orderDueDate=item.orderDueDate||''
 if(['special','surprise'].includes(programmeKind)){
  if(!orderReference||!orderAuthority||!validDate(orderDate)||!validDate(orderDueDate)||orderDueDate<orderDate||!clean(item.scope))throw Error('Special and surprise orders need authority, reference, order date, due date and scope.')
  const duplicate=(rows.annualPlans||[]).some(p=>p.id!==plan.id&&p.id!==plan.parentVersionId&&p.items?.some(i=>i.orderReference?.toLowerCase()===orderReference.toLowerCase()&&i.orderAuthority?.toLowerCase()===orderAuthority.toLowerCase()&&i.id!==item.id))
  if(duplicate)throw Error('This special order is already registered.')
 }
 return {programmeKind,orderReference,orderAuthority,orderDate,orderDueDate,confidential:programmeKind==='surprise'||!!item.confidential}
}
export function amendmentParent(cmd,old,rows){
 const parentVersionId=old?.parentVersionId||cmd.parentVersionId||null
 if(!parentVersionId)return null
 const p=(rows.annualPlans||[]).find(p=>p.id===parentVersionId&&p.status==='Approved')
 if(!p||p.departmentId!==cmd.departmentId||p.fiscalYear!==cmd.fiscalYear||!clean(cmd.amendmentReason))throw Error('Choose an approved parent programme and enter an amendment reason.')
 if((rows.annualPlans||[]).some(x=>x.id!==cmd.id&&x.parentVersionId===p.id&&x.status==='Approved'))throw Error('This programme already has an approved successor.')
 if(cmd.items.length!==p.items.length||cmd.items.some(i=>!p.items.some(x=>x.id===i.id&&x.auditeeId===i.auditeeId)))throw Error('Schedule amendments must retain the approved engagement identities.')
 return p
}

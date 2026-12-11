import {buildUPDemoDirectory,planUPDemoAdditions} from './upDemoDirectory.js'
import {buildDemoScenarios,planScenarioAdditions,DEMO_SCENARIO_STORES} from './demoScenarios.js'
import {prepareNotice,deliverNotice} from './noticeRules.js'

export const WORKSPACE_SEED_REVISION='9'
export const SEED_UPGRADE_STORES=[...new Set([...DEMO_SCENARIO_STORES,'rolePermissions','notices','notifications'])]
const oldScenarioNames={
 director:'Director (synthetic)','state-forwarder':'State forwarding officer (synthetic)',cao:'Independent reviewer (synthetic)',chair:'Committee chair (synthetic)',secretary:'Committee secretary (synthetic)',lead:'Audit lead (synthetic)',junior:'Assigned auditor (synthetic)',ddo:'DDO (synthetic)',accounts:'Accounts preparer (synthetic)','other-office':'Other office DDO (synthetic)','other-dept':'Other department reviewer (synthetic)'
}
const oldDepartments={'d_demo_iaad':'Directorate of Internal Accounts and Audit','d_demo_treasury':'Treasuries Directorate','d_demo_women':'Women and Child Development','synthetic-v03-department':'Synthetic audit training department','synthetic-v03-other-department':'Synthetic separate department'}
const oldOfficeNames={'synthetic-v03-office-one':'Synthetic Lucknow office A','synthetic-v03-office-two':'Synthetic Lucknow office B','synthetic-v03-office-three':'Synthetic other department office'}
export function buildWorkspaceNotices(rows,now=Date.now()){
 const specs=[
  ['seed-notice-reconciliation','u_director','Monthly expenditure reconciliation','Review the expenditure register and reconcile treasury statements before submitting the departmental return. Keep supporting vouchers available for audit.','Important',['u_cao','u_senior1','u_coord1','u_coord2','synthetic-v03-ddo','synthetic-v03-accounts'],true,1],
  ['seed-notice-records','u_cao','Field audit record requisitions','Review pending record requests and coordinate with the concerned drawing and disbursing officers. Attach the relevant sanction, bill and measurement records to each request.','General',['u_senior1','u_senior2','u_junior1','u_coord1','synthetic-v03-lead','synthetic-v03-junior'],false,3],
  ['seed-notice-paras','u_director','Review of outstanding audit paras','Check pending departmental replies, verified recovery receipts and items requiring committee review. Update the relevant records before the next review.','Important',['u_cao','u_senior1','u_coord1','synthetic-v03-cao','synthetic-v03-ddo'],false,6]
 ]
 const notices=[],notifications=[]
 for(const [id,sender,title,body,priority,recipients,acknowledgmentRequired,days] of specs){
  if(!rows.users.some(u=>u.id===sender&&u.status==='Active'&&u.appointmentMode!=='Reviewed'))continue
  const recipientIds=recipients.filter(id=>rows.users.some(u=>u.id===id&&u.status==='Active'))
  if(!recipientIds.length)continue
  const at=now-days*86400000
  // A changed role or appointment may legitimately prohibit an example notice.
  // Never undo permission edits or block the directory migration for that reason.
  try{
   const delivered=deliverNotice(prepareNotice(rows,sender,{title,body,priority,recipientIds,acknowledgmentRequired},id,at),rows,at)
   if(delivered?.notice?.status==='Sent'){notices.push({...delivered.notice,demo:true});notifications.push(...delivered.notifications)}
  }catch(error){if(!Array.isArray(rows.rolePermissions))throw error}
 }
 return {notices,notifications}
}
export function isLegacySeedWorkspace(rows){
 return rows.users.some(u=>u.id==='u_admin'&&u.email==='arjun.verma@auditms.in')&&rows.departments.some(d=>d.id==='d_demo_iaad'&&d.demo)
}
// One-time additive upgrade of a known seeded workspace. Preserve edits,
// passwords, appointments, existing business rows and issued snapshots.
export function planWorkspaceSeedUpgrade(rows,password,now=Date.now()){
 const directory=buildUPDemoDirectory(password,new Date(now).toISOString()),scenarios=buildDemoScenarios(password,rows.rolePermissions,now)
 const plan=Object.fromEntries(SEED_UPGRADE_STORES.filter(s=>s!=='rolePermissions').map(s=>[s,[]]))
 const patches=new Map()
 for(const fresh of [...directory.departments,...scenarios.departments]){
  const prior=rows.departments.find(d=>d.id===fresh.id&&d.demo)
  if(!prior)continue
  const next={...prior}
  if(prior.name===oldDepartments[prior.id])next.name=fresh.name
  if(['SYN03','SYN03X'].includes(prior.code)&&!rows.departments.some(d=>d.id!==prior.id&&d.code===fresh.code))next.code=fresh.code
  if(prior.headName==='Demo office head')next.headName=''
  if(prior.address==='Illustrative office')next.address=''
  if(prior.contactEmail===String(prior.code).toLowerCase()+'@demo.invalid')next.contactEmail=''
  if(prior.headDesignation==='Head of Department')next.headDesignation=fresh.headDesignation||prior.headDesignation
  const oldUnits=prior.units||[],freshUnits=fresh.units||[]
  next.units=oldUnits.map(unit=>{
   const replacement=freshUnits.find(u=>u.id===unit.id)
   if(!replacement)return unit
   const isOldDirectory=unit.head==='Demo office head'
   const wasPlaceholder=oldOfficeNames[unit.id]===unit.name
   if(!isOldDirectory&&!wasPlaceholder)return unit
   return {...unit,...(wasPlaceholder||isOldDirectory&&[prior.name+' - '+unit.district,prior.name+' - '+unit.division,'District Treasury, '+unit.district].includes(unit.name)?{name:replacement.name}:{}),...(isOldDirectory?{head:replacement.head}:{}),...(!unit.departmentId?{departmentId:prior.id}:{})}
  })
  if(directory.departments.some(d=>d.id===prior.id))next.units.push(...freshUnits.filter(u=>!oldUnits.some(o=>o.id===u.id||(o.districtId===u.districtId&&o.name?.toLowerCase()===u.name.toLowerCase()))))
  if(JSON.stringify(next)!==JSON.stringify(prior))patches.set(prior.id,next)
 }
 const mergedDepts=rows.departments.map(d=>patches.get(d.id)||d)
 const directoryPlan=planUPDemoAdditions({...rows,departments:mergedDepts},directory)
 directoryPlan.users=directoryPlan.users.filter(u=>!u.officeId||[...mergedDepts,...directoryPlan.departments].some(d=>d.id===u.departmentId&&d.units?.some(o=>o.id===u.officeId)))
 plan.departments.push(...patches.values(),...directoryPlan.departments)
 const allDepts=[...mergedDepts,...directoryPlan.departments]
 const userPatches=[]
 for(const fresh of [...directory.users,...scenarios.users]){
  const prior=rows.users.find(u=>u.id===fresh.id&&u.demo&&u.email===fresh.email)
  if(!prior)continue
  const next={...prior},oldName=oldScenarioNames[prior.id.replace('synthetic-v03-','')]
  if(oldName&&prior.name===oldName)next.name=fresh.name
  if(oldName&&prior.designation===oldName)next.designation=fresh.designation
  if(prior.id.startsWith('u_up_demo_')&&prior.name.endsWith(' (Demo)'))next.name=prior.name.slice(0,-7)
  const office=allDepts.find(d=>d.id===prior.departmentId)?.units?.find(u=>u.id===prior.officeId)
  if(office&&(prior.officeName===oldOfficeNames[office.id]||prior.officeName==='District Treasury, '+prior.district||prior.officeName==='District Administration - '+prior.district))next.officeName=office.name
  if(prior.id.startsWith('u_up_demo_')&&prior.name.endsWith(' (Demo)')&&!prior.officeId&&prior.departmentId===fresh.departmentId&&prior.district===fresh.district){
   const linked=allDepts.find(d=>d.id===fresh.departmentId)?.units?.find(u=>u.id===fresh.officeId)
   if(linked&&(!prior.officeName||/^(Departmental audit posting|Illustrative divisional posting|District Treasury|District Administration|Headquarters \/ departmental office)/.test(prior.officeName))){next.officeId=linked.id;next.officeName=linked.name}
  }
  if(JSON.stringify(next)!==JSON.stringify(prior))userPatches.push(next)
 }
 plan.users.push(...userPatches,...directoryPlan.users)
 const interim={...rows,departments:allDepts,users:[...rows.users.map(u=>userPatches.find(p=>p.id===u.id)||u),...directoryPlan.users]}
 const additions=planScenarioAdditions(interim,scenarios)
 for(const [store,records] of Object.entries(additions))plan[store].push(...records)
 const finalRows={...interim,users:[...interim.users,...additions.users],departments:[...allDepts,...additions.departments]}
 const noticeData=buildWorkspaceNotices(finalRows,now)
 plan.notices.push(...noticeData.notices.filter(n=>!(rows.notices||[]).some(o=>o.id===n.id)))
 const addedNoticeIds=new Set(plan.notices.map(n=>n.id))
 plan.notifications.push(...noticeData.notifications.filter(n=>addedNoticeIds.has(n.entityId)||addedNoticeIds.has(n.noticeId)||[...addedNoticeIds].some(id=>n.id.startsWith(id+':notice:'))).filter(n=>!(rows.notifications||[]).some(o=>o.id===n.id)))
 return plan
}

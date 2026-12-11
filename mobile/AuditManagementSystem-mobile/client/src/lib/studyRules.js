import {unitFields} from './officeDirectory.js'
import { requireAction } from './planningRules.js'
import { assertScope } from './scopeRules.js'

export const STUDY_FIELDS = [
  ['process','Process name'], ['owner','Process owner'],
  ['current','Current process'], ['target','Desired process'],
  ['gap','Gap / root cause'], ['risk','Risk description'],
  ['control','Existing controls'], ['assessment','Control assessment'],
  ['recommendation','Recommended workflow improvement'], ['integration','Integration requirement'],
  ['reference','Evidence / rule reference']
]
export const ASSESSMENTS = ['Not assessed','Effective','Partially effective','Ineffective']
const clean = v => String(v ?? '').trim()
function assertDepartment(dept,actor,rows) {
  if (!dept) throw new Error('Department no longer exists.')
  assertScope(actor,{departmentId:dept.id},rows)
  if ((dept.status || 'Active') !== 'Active') throw new Error('Inactive departments are read-only.')
}
export function changeStudy(dept, rows, actorId, command, now = new Date().toISOString()) {
  const {id,action,revision,form={}} = command
  if (!['save','submit','approve','return'].includes(action)) throw new Error('Unknown study action.')
  const actor = requireAction(rows,actorId,['approve','return'].includes(action)?'audit.approve':action==='submit'?'audit.submitReview':'audit.execute')
  assertDepartment(dept,actor,rows)
  const studies = dept.systemStudies || []
  const old = studies.find(s=>s.id===id)
  if ((old?.revision || 0) !== revision) throw new Error('Study changed. Reopen it before saving.')
  if (!old && action !== 'save') throw new Error('Study no longer exists.')
  let next
  const note = clean(command.note)
  if (action === 'save') {
    if (old && old.status !== 'Draft') throw new Error('Only a draft can be edited.')
    const fields = Object.fromEntries(STUDY_FIELDS.map(([key])=>[key,clean(form[key])]))
    if (!fields.process) throw new Error('Enter the process name.')
    if (!ASSESSMENTS.includes(fields.assessment)) throw new Error('Choose a control assessment.')
    const unitId = clean(form.unitId)
    if (unitId && !(dept.units || []).some(u=>u.id===unitId)) throw new Error('Choose an existing unit.')
    next = {...old,...fields,id,unitId,status:'Draft',createdBy:old?.createdBy||actor.id,createdAt:old?.createdAt||now}
  } else if (action==='submit') {
    if (old.status!=='Draft') throw new Error('Only drafts can be submitted.')
    if (!['current','target','gap','risk','control','recommendation'].every(k=>clean(old[k])) || old.assessment==='Not assessed') throw new Error('Complete the process, gap, risk, control assessment and recommendation before submission.')
    next = {...old,status:'In Review',submittedBy:actor.id}
  } else {
    if (old.status!=='In Review') throw new Error('Only submitted studies can be reviewed.')
    if (actor.id===old.createdBy || actor.id===old.submittedBy || actor.id===old.lastEditorId) throw new Error('A different officer must review the study.')
    if (!note) throw new Error('Review remarks are required.')
    next = {...old,status:action==='approve'?'Approved':'Draft',reviewedBy:actor.id,reviewedAt:now}
  }
  if(action==='save')next.lastEditorId=actor.id
  next={...next,revision:revision+1,updatedAt:now,history:[...(old?.history||[]),{action,by:actor.name,userId:actor.id,at:now,note}]}
  return {...dept,systemStudies:old?studies.map(s=>s.id===id?next:s):[next,...studies]}
}
export function changeUnit(dept, rows, actorId, command) {
  const actor=requireAction(rows,actorId,'department.manage')
  assertDepartment(dept,actor,rows)
  const units=dept.units||[],old=units.find(u=>u.id===command.id),form=command.form
  if ((old?.revision||0)!==command.revision) throw new Error('Unit changed. Reopen it and retry.')
  const next={...unitFields(dept,rows,command.id,old,form),revision:command.revision+1}
  return {...dept,units:old?units.map(u=>u.id===next.id?next:u):[...units,next]}
}

// Preview and commit use identical validation. The caller supplies stable IDs once.
export function applyOfficeImport(dept,rows,actorId,items,ids){
 if(!Array.isArray(items)||items.length<1||items.length>200||items.length!==ids.length||new Set(ids).size!==ids.length)throw new Error('Invalid office import batch.')
 return items.reduce((current,form,index)=>{
  if((current.units||[]).some(u=>u.id===ids[index]))throw new Error('Office import was already applied.')
  return changeUnit(current,rows,actorId,{id:ids[index],revision:0,form})
 },dept)
}

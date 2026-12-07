import {canAccess} from './scopeRules.js'
import {indiaDay} from './appointmentRules.js'
export const RISK_FACTORS=['Financial exposure','Control weakness','Prior irregularities','Last audit','Materiality','Special instruction']
const clean=v=>String(v||'').trim()
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
export function riskManualCommand(kind,old,cmd,rows,actor,now=new Date().toISOString()){
 const risk=kind==='risk',store=risk?'riskAssessments':'auditManuals'
 if(!['risk','manual'].includes(kind)||(old?.revision||0)!==cmd.revision)throw Error('Record changed. Refresh and retry.')
 if(cmd.action==='save'){
  if(old&&(!['Draft','Returned'].includes(old.status)||old.authorId!==actor.id))throw Error('Only the author can edit a draft or returned version.')
  const entity=risk?rows.auditees.find(a=>a.id===cmd.auditeeId):null
  const departmentId=risk?entity?.departmentId:cmd.departmentId,unitId=risk?entity?.unitId:''
  if(!departmentId||!rows.departments.some(d=>d.id===departmentId&&d.status!=='Inactive')||!canAccess(actor,'planning.manage',{departmentId,unitId},rows))throw Error('Select a record within your planning authority.')
  if(old&&(old.departmentId!==departmentId||old.auditeeId!==(entity?.id||'')))throw Error('Version identity cannot change.')
  const parent=cmd.parentVersionId&&rows[store].find(x=>x.id===cmd.parentVersionId&&x.status==='Approved'&&x.departmentId===departmentId&&x.auditeeId===(entity?.id||''))
  if(cmd.parentVersionId&&!parent)throw Error('Previous approved version unavailable.')
  let fields
  if(risk){
   const assessedOn=indiaDay(Date.parse(now)),formula=cmd.formulaManualId?(rows.auditManuals||[]).find(m=>m.id===cmd.formulaManualId&&m.status==='Approved'&&m.departmentId===departmentId&&m.effectiveFrom<=assessedOn&&(!m.effectiveTo||m.effectiveTo>=assessedOn)&&m.riskWeights):null
   if(cmd.formulaManualId&&!formula)throw Error('Choose a reviewed effective risk formula for this department.')
   const factors=RISK_FACTORS.map(name=>{const f=cmd.factors?.find(x=>x.name===name);if(!f||f.score===''||!Number.isFinite(Number(f.score))||Number(f.score)<0||Number(f.score)>100||!clean(f.source))throw Error('Enter a score and source for every risk factor.');return {name,score:Number(f.score),source:clean(f.source),weight:formula?formula.riskWeights[name]/100:1/6}})
   const computed=Math.round(factors.reduce((s,f)=>s+f.score*f.weight,0)),score=cmd.overrideScore===''||cmd.overrideScore==null?computed:Number(cmd.overrideScore)
   if(!Number.isFinite(score)||score<0||score>100||score!==computed&&!clean(cmd.overrideReason))throw Error('An override needs a valid score and reason.')
   fields={title:entity.name,auditeeId:entity.id,factors,computed,score,overrideReason:clean(cmd.overrideReason),weightVersion:formula?formula.title+' v'+formula.version:'Illustrative equal weights v1',formulaManualId:formula?.id||'',formulaSnapshot:formula?{id:formula.id,version:formula.version,title:formula.title,reference:formula.reference,weights:{...formula.riskWeights},reviewerId:formula.reviewerId,assessedOn}:null}
  }else{
   const checkpoints=String(cmd.checkpointText||'').split('\n').map(clean).filter(Boolean)
   if(!clean(cmd.title)||!clean(cmd.reference)||!date(cmd.effectiveFrom)||cmd.effectiveTo&&(!date(cmd.effectiveTo)||cmd.effectiveTo<cmd.effectiveFrom)||!checkpoints.length||!['Financial','Performance','Compliance','IT','Forensic','Any'].includes(cmd.type)||!['','Pre-audit','Post-audit'].includes(cmd.method||''))throw Error('Enter a manual title, source order, validity, applicable type and checkpoints.')
   const weights=cmd.riskWeights||null
   if(weights&&(Object.keys(weights).length!==RISK_FACTORS.length||RISK_FACTORS.some(k=>weights[k]===''||weights[k]==null||!Number.isFinite(Number(weights[k]))||Number(weights[k])<0||Number(weights[k])>100)||Math.abs(RISK_FACTORS.reduce((sum,k)=>sum+Number(weights[k]),0)-100)>1e-8))throw Error('Risk formula weights must total 100 percent.')
   fields={riskWeights:weights?Object.fromEntries(RISK_FACTORS.map(k=>[k,Number(weights[k])])):null,title:clean(cmd.title),auditeeId:'',reference:clean(cmd.reference),type:cmd.type,method:cmd.method||'',effectiveFrom:cmd.effectiveFrom,effectiveTo:cmd.effectiveTo||'',checkpoints,checkpointText:checkpoints.join('\n')}
  }
  return {...old,...fields,id:cmd.id,departmentId,unitId,parentVersionId:parent?.id||null,version:old?.version||(parent?.version||0)+1,revision:cmd.revision+1,status:old?.status||'Draft',authorId:actor.id,authorName:actor.name,history:[...(old?.history||[]),{action:'Saved',by:actor.id,at:now}]}
 }
 if(!old||!canAccess(actor,'planning.manage',old,rows))throw Error('Record unavailable or outside your authority.')
 if(cmd.action==='submit'&&old.authorId===actor.id&&['Draft','Returned'].includes(old.status))return {...old,status:'Submitted',revision:old.revision+1,history:[...old.history,{action:'Submitted',by:actor.id,at:now}]}
 if(!['approve','return'].includes(cmd.action)||old.status!=='Submitted'||old.authorId===actor.id||!['director','cao','admin'].includes(actor.role)||!clean(cmd.remarks))throw Error('Independent review with remarks required.')
 return {...old,status:cmd.action==='approve'?'Approved':'Returned',revision:old.revision+1,reviewerId:actor.id,reviewerName:actor.name,reviewedAt:now,history:[...old.history,{action:cmd.action,by:actor.id,at:now,remarks:clean(cmd.remarks)}]}
}
export function programmeReferences(item,rows,fields){
 const risk=item.riskAssessmentId?(rows.riskAssessments||[]).find(r=>r.id===item.riskAssessmentId&&r.status==='Approved'&&r.auditeeId===fields.auditeeId&&r.departmentId===fields.departmentId):null
 if(item.riskAssessmentId&&!risk)throw Error('Choose an approved risk assessment for this entity.')
 if(risk&&Number(fields.riskScore)!==risk.score&&!clean(item.riskOverrideReason))throw Error('Explain any departure from the approved risk score.')
 const manual=item.manualId?(rows.auditManuals||[]).find(m=>m.id===item.manualId&&m.status==='Approved'&&m.departmentId===fields.departmentId&&(m.type==='Any'||m.type===fields.type)&&(!m.method||m.method===fields.auditMode)&&m.effectiveFrom<=fields.startDate.slice(0,10)&&(!m.effectiveTo||m.effectiveTo>=fields.startDate.slice(0,10))):null
 if(item.manualId&&!manual)throw Error('Choose an approved manual effective for this audit type, method and date.')
 if(item.studyVersion!=null&&item.studyVersion!==fields.studyVersion)throw Error('Selected study version changed.')
 return {riskAssessmentId:risk?.id||'',riskAssessmentVersion:risk?.version||null,riskSnapshot:risk?{score:risk.score,computed:risk.computed,factors:risk.factors,weightVersion:risk.weightVersion,formulaSnapshot:risk.formulaSnapshot||null,reviewerId:risk.reviewerId}:null,riskOverrideReason:clean(item.riskOverrideReason),manualId:manual?.id||'',manualVersion:manual?.version||null,manualSnapshot:manual?{title:manual.title,reference:manual.reference,checkpoints:manual.checkpoints,reviewerId:manual.reviewerId}:null,studyVersion:fields.studyVersion??null}
}

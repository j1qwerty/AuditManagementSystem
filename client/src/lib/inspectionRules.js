import {assertOfficialNumbers,partOf} from './officialParaRules.js'
import {officeRecipient} from './requestRules.js'
import {projectReportInputs} from './reportProjection.js'
const clean=v=>String(v??'').trim()
export const inspectionFields=['authority','period','officeDDO','methodology','scope','limitations','annexures','previousObjections']
export function inspectionContent(form,audit){
 const fields=Object.fromEntries(inspectionFields.map(k=>[k,clean(form?.[k])]))
 if(inspectionFields.slice(0,6).some(k=>!fields[k]))throw Error('Complete actual audit authority, period, office/DDO, methodology, scope and limitations (or state none).')
 return {...fields,unitId:audit.unitId||''}
}
export function approveInspection(report,rows,now){
 const a=rows.audits.find(a=>a.id===report.auditId)
 if(!a||!['Completed','Closed'].includes(a.status)||!a.unitId)throw Error('Official inspection report requires approved fieldwork and a registered office.')
 const content=inspectionContent(report.inspection,a)
 const tpl=rows.templates.find(t=>t.id===report.templateId)
 if(!tpl)throw Error('Report format is missing.')
 const previous=report.corrigendumOf&&rows.reports.find(r=>r.id===report.corrigendumOf&&r.status==='Final'&&r.auditId===a.id)
 if(report.corrigendumOf&&!previous)throw Error('Original issued report is unavailable.')
 const paras=rows.findings.filter(f=>f.auditId===a.id&&f.lifecycleVersion===1&&!f.issuedAt)
 if(rows.findings.some(f=>f.auditId===a.id&&!f.issuedAt&&(f.lifecycleVersion!==1||f.classificationState!=='Classified'||partOf(f)==='Unclassified')))throw Error('Classify every unissued para before approval.')
 if(!report.corrigendumOf&&rows.reports.some(r=>r.id!==report.id&&r.auditId===a.id&&r.status==='Final'&&r.officialInspection))throw Error('An official report already exists. Prepare a corrigendum.')
 const selected=paras.map((f,i)=>({id:f.id,revision:f.revision,number:(partOf(f)==='II(A)'?'A':'B')+'-'+(i+1),part:partOf(f)}))
 assertOfficialNumbers(selected)
 const scoped={...rows,findings:paras.map(f=>({...f,officialNumber:selected.find(s=>s.id===f.id).number}))}
 return {version:report.version||1,approvedAt:now,templateRevision:tpl.revision||0,signaturePolicy:{mode:tpl.signatureMode==='required'?'required':'optional',fingerprint:String(tpl.signerFingerprint||'').toLowerCase(),authority:tpl.signatureAuthority||'Prototype policy'},content,paras:selected,inputs:projectReportInputs({...report,audience:'auditee'},scoped)}
}
export function issueInspection(report,rows,actor,write,now){
 const approved=report.approvedInspection,a=rows.audits.find(a=>a.id===report.auditId)
 if(!approved||approved.version!==(report.version||1)||!a||!['Completed','Closed'].includes(a.status))throw Error('Approved inspection content is missing or no longer eligible.')
 if(rows.reports.some(r=>r.id!==report.id&&r.auditId===a.id&&r.status==='Final'&&r.officialInspection&&!report.corrigendumOf))throw Error('An official report already exists. Use a linked corrigendum.')
 const recipients=rows.users.filter(u=>officeRecipient(u,a,rows)).map(u=>u.id)
 if(!recipients.length)throw Error('Assign an active recipient to the audited office before issue.')
 for(const p of approved.paras){
  const live=rows.findings.find(f=>f.id===p.id)
  if(!live||live.auditId!==a.id||live.issuedAt||live.revision!==p.revision||live.classificationState!=='Classified'||partOf(live)!==p.part)throw Error('Approved para changed; return the report for review before issue.')
 }
 const days=Number(report.responseDays)
 if(!Number.isInteger(days)||days<1||days>365)throw Error('Record an explicit response period of 1–365 days.')
 const due=new Date(Date.parse(now)+days*86400000).toISOString().slice(0,10)
 for(const p of approved.paras){
  const f=rows.findings.find(x=>x.id===p.id)
  write('findings',{...f,revision:(f.revision||0)+1,issuedAt:now,issuedReportId:report.id,issuedReportVersion:report.version,officialNumber:p.number,recipientIds:recipients,dueDate:due,classificationState:'Issued',paraState:'Awaiting reply',unitId:a.unitId})
 }
 const inputs={...approved.inputs,findings:approved.inputs.findings.map(f=>({...f,issuedAt:now,officialNumber:approved.paras.find(p=>p.id===f.id)?.number,dueDate:due}))}
 return {signingFormat:'AMS-report-signature-v2',signaturePolicy:{...approved.signaturePolicy,issuerAppointmentId:actor.appointment?.id||null,issuerDesignation:actor.designation||actor.role},snapshot:{version:1,scopeVersion:2,renderedAt:now,inputs},inspection:approved.content,dispatch:{number:'IR/'+a.code+'/'+report.id,date:now,by:actor.id,recipientIds:recipients,receipts:[],responseDue:due},audience:'auditee'}
}
export function acknowledgeInspection(report,actor,rows,kind,now=new Date().toISOString()){
 const a=rows.audits.find(a=>a.id===report.auditId),d=report.dispatch
 if(report.status!=='Final'||!d||!d.recipientIds.includes(actor.id)||!officeRecipient(actor,a||{},rows)||!['read','received'].includes(kind))throw Error('Current authorized office recipient required.')
 const old=d.receipts.find(r=>r.userId===actor.id)||{userId:actor.id}
 const receipt={...old,readAt:old.readAt||now,...(kind==='received'?{receivedAt:old.receivedAt||now}:{})}
 return {...report,revision:(report.revision||0)+1,dispatch:{...d,receipts:[...d.receipts.filter(r=>r.userId!==actor.id),receipt]}}
}

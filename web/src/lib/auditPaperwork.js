// Audit-specific, internal paperwork. Frozen closure data is independent of
// issue snapshots; subsequent para follow-up never changes a closure snapshot.
import {evidenceIndex} from './evidenceProvenance.js'
import {independentComplianceCases} from './complianceCases.js'
import {officeRecipient} from './requestRules.js'
import {canAccess} from './scopeRules.js'
import {resolveActor} from './appointmentRules.js'
import {recoveryTotals} from './recoveryRules.js'
const list=v=>Array.isArray(v)?v:[]
const pick=(v,keys)=>Object.fromEntries(keys.filter(k=>v?.[k]!==undefined).map(k=>[k,v[k]]))
const clone=v=>JSON.parse(JSON.stringify(v))
const auditKeys=['id','code','title','departmentId','unitId','unitName','fiscalYear','auditPeriod','type','auditMode','objectives','scope','startDate','endDate','leadAuditorName','status','completedAt','closedAt','closedByName','closureReason','issuedReportId','issuedReportVersion','issuedAt']
const matching=(a,row)=>row.auditId===a.id&&row.departmentId===a.departmentId
const official=f=>f.lifecycleVersion===1&&!!f.issuedAt&&['II(A)','II(B)'].includes(f.part)
const terminal=f=>['Disposed','Closed','Resolved'].includes(f.status)
function findingData(f){
 return {...pick(f,['id','title','description','category','severity','part','officialNumber','paraReference','lifecycleVersion','issuedAt','issuedReportId','issuedReportVersion','status','paraState','dueDate','recommendation','ruleReference','ruleReferenceSnapshot','ruleReferenceSnapshots','amountInvolved','complianceStatus','disposedAt']),
  correctiveActions:list(f.correctiveActions).map(t=>pick(t,['id','title','owner','dueDate','state','verifiedReplyVersion','verificationNote','verifiedAt'])),
  recovery:f.lifecycleVersion===1?recoveryTotals(f):null,
  recoveryLedger:list(f.recoveryLedger).map(x=>pick(x,['id','kind','state','amountPaise','reference','head','date','submittedAt','verifiedAt','reverses','at'])),
  replies:list(f.replyVersions).filter(x=>x.submittedAt&&x.state!=='Draft').map(x=>pick(x,['version','state','text','nil','reason','reference','owner','actionDue','submittedAt','approvalReference','verifiedAt','reviewReason'])),
  legacyReplies:list(f.responses).map(x=>pick(x,['by','date','text','role'])),
  dispositions:list(f.dispositionHistory).map(x=>pick(x,['type','at','reference','reason']))
 }
}
export function captureAuditPaperwork(a,rows,at,report){
 const r=report||list(rows.reports).find(r=>r.auditId===a.id&&r.departmentId===a.departmentId&&r.id===a.issuedReportId&&r.version===a.issuedReportVersion&&r.status==='Final')
 const d=list(rows.departments).find(d=>d.id===a.departmentId)
 return clone({version:1,capturedAt:at,audit:pick(a,auditKeys),department:d?.name||a.departmentName||'',
  assignment:pick(a.assignmentOrder,['reference','issuedAt','startDate','endDate','duties']),
  team:list(a.assignmentOrder?.participants).length?list(a.assignmentOrder.participants).map(t=>pick(t,['name','role'])):[...(a.leadAuditorName?[{name:a.leadAuditorName,role:'Lead'}]:[]),...list(a.team).map(t=>pick(t,['name','role']))],
  meetingNotes:list(a.meetingNotes).map(n=>pick(n,['id','type','date','attendees','discussion','reference','disagreements','evidenceReference','recordedBy','recordedAt'])),
  checklist:list(a.checklist).map(c=>pick(c,['category','item','status','qualityStatus'])),
  evidenceIndex:evidenceIndex(a),
  workpapers:list(a.workpapers).map(w=>pick(w,['ref','title','status'])),
  requests:list(rows.recordRequests).filter(r=>matching(a,r)).map(r=>({...pick(r,['id','authority','period','deadline','status','issuedAt']),items:list(r.items).map(i=>pick(i,['name','status']))})),
  findings:list(rows.findings).filter(f=>matching(a,f)).map(findingData),
  independentCases:independentComplianceCases(rows.observations,rows.findings).filter(o=>matching(a,o)).map(o=>pick(o,['title','requirement','source','externalReference','status','complianceStatus','dueDate'])),
  report:r?{...pick(r,['id','title','version','issuedAt','issuedBy','approvedAt','approvedBy','summary','inspection']),dispatch:pick(r.dispatch,['number','date','responseDue'])}:null
 })
}
export function paperworkSource(audit,scoped,mode='closure',at=new Date().toISOString()){
 const a=list(scoped.audits).find(x=>x.id===audit?.id&&x.departmentId===audit?.departmentId)
 if(!a||a.status!=='Closed')throw Error('Select an accessible closed audit.')
 if(!['closure','latest'].includes(mode))throw Error('Unsupported document source.')
 if(mode==='closure'&&a.closureSnapshot?.version===1){
  const s=a.closureSnapshot
  if(s.audit?.id!==a.id||s.audit?.departmentId!==a.departmentId||s.audit?.closedAt!==a.closedAt||s.report?.id!==a.issuedReportId||s.report?.version!==a.issuedReportVersion)throw Error('Closure snapshot does not match this audit.')
  return {...clone(s),source:'closure'}
 }
 return {...captureAuditPaperwork(a,scoped,at),source:mode==='latest'?'latest':'historical'}
}
// Office exports never use an internal closure snapshot. Only the released
// para numbers in the selected issued report, and submitted reply data.
export function officeAtrReports(audit,scoped,user){
 const a=list(scoped.audits).find(x=>x.id===audit?.id&&x.departmentId===audit?.departmentId),actor=resolveActor(user)
 if(!a||!officeRecipient(actor,a,scoped)||!canAccess(actor,'finding.respond',a,scoped))return []
 return list(scoped.reports).filter(r=>matching(a,r)&&r.officialInspection&&r.status==='Final'&&r.snapshot?.version===1&&r.issuedAt&&list(r.dispatch?.recipientIds).includes(actor.id)&&canAccess(actor,'view',r,scoped))
}
export function officeAtrSource(audit,scoped,user,reportId,at=new Date().toISOString()){
 const r=officeAtrReports(audit,scoped,user).find(x=>x.id===reportId)
 if(!r)throw Error('Choose a released report for your current office.')
 const a=list(scoped.audits).find(x=>x.id===audit.id),actor=resolveActor(user)
 const published=list(r.snapshot.inputs?.findings)
 const findings=list(scoped.findings).filter(f=>matching(a,f)&&official(f)&&f.issuedReportId===r.id&&f.issuedReportVersion===r.version&&list(f.recipientIds).includes(actor.id)&&canAccess(actor,'finding.respond',f,scoped)).flatMap(f=>{
  const issued=published.find(p=>p.id===f.id&&p.part===f.part&&p.officialNumber===f.officialNumber)
  if(!issued)return []
  return [{...pick(f,['id','part','officialNumber','issuedAt','lifecycleVersion','status','dueDate']),title:issued.title,description:issued.description,recommendation:issued.recommendation,replies:list(f.replyVersions).filter(x=>x.submittedAt&&x.state!=='Draft').map(x=>pick(x,['version','state','text','nil','reason','reference','owner','actionDue','submittedAt','approvalReference','reviewReason']))}]
 })
 if(!findings.length)throw Error('No released official objections are available in this report for your office.')
 return clone({source:'office',capturedAt:at,audit:pick(a,['id','code','title','departmentId','unitName','fiscalYear','auditPeriod','type','status','closedAt']),department:list(scoped.departments).find(d=>d.id===a.departmentId)?.name||'',report:pick(r,['id','title','version','issuedAt']),findings})
}

export const AUDIT_PAPERWORK_TYPES=[
 {id:'completion',en:'Audit Completion Report',hi:'लेखा परीक्षा पूर्णता प्रतिवेदन',closureOnly:true},
 {id:'detailed',en:'Detailed Internal Audit Report',hi:'विस्तृत आंतरिक लेखा परीक्षा प्रतिवेदन',closureOnly:true},
 {id:'objections',en:'Audit Objection Statement',hi:'लेखा परीक्षा आपत्ति विवरण'},
 {id:'pending',en:'Pending Objections Statement',hi:'लंबित लेखा परीक्षा आपत्तियों का विवरण'},
 {id:'atr',en:'Action Taken Report',hi:'कृत कार्रवाई आख्या'},
 {id:'atr-blank',en:'Action Taken Report (response format)',hi:'कृत कार्रवाई आख्या (उत्तर प्रारूप)'},
 {id:'recovery',en:'Financial Recovery Statement',hi:'वित्तीय वसूली विवरण'},
 {id:'forwarding',en:'Audit Report Forwarding Letter',hi:'लेखा परीक्षा प्रतिवेदन प्रेषण पत्र',closureOnly:true},
 {id:'evidence-index',en:'Audit Evidence Index',hi:'लेखा परीक्षा साक्ष्य सूची'},
 {id:'workpaper-index',en:'Audit Working Paper Index',hi:'लेखा परीक्षा कार्यपत्र सूची'}
]
export function documentTitle(kind,lang='en'){
 const t=AUDIT_PAPERWORK_TYPES.find(t=>t.id===kind)
 if(!t||!['en','hi','both'].includes(lang))throw Error('Unsupported document type or language.')
 return lang==='hi'?t.hi:lang==='both'?t.hi+' / '+t.en:t.en
}
const date=v=>v?String(v).slice(0,10):''
const money=v=>v===null||v===undefined||!Number.isFinite(v)?'':new Intl.NumberFormat('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2}).format(v)
const paiseMoney=v=>v===null||v===undefined?'':money(v/100)
export function auditPaperworkBlocks(kind,s,lang='en'){
 const title=documentTitle(kind,lang)
 if(!s?.audit||!(s.source==='office'?['atr','atr-blank'].includes(kind):s.audit.status==='Closed'&&['closure','latest','historical'].includes(s.source)))throw Error('Valid closed audit or released office ATR source required.')
 const type=AUDIT_PAPERWORK_TYPES.find(t=>t.id===kind)
 if(type.closureOnly&&s.source==='latest')throw Error('Use the closure source for this document.')
 if(kind==='forwarding'&&(!s.report?.dispatch?.number||!s.report?.issuedAt))throw Error('Recorded issued report dispatch required for forwarding letter.')
 const l=(en,hi)=>lang==='hi'?hi:lang==='both'?hi+' / '+en:en
 const p=(text,style='Normal')=>({kind:'paragraph',text:String(text??''),style})
 const table=(headers,rows)=>({kind:'table',rows:[headers,...rows]})
 const section=(en,hi)=>p(l(en,hi),'Heading1')
 const fields=rows=>table([l('Particular','विवरण'),l('Recorded value','अभिलिखित मूल्य')],rows)
 const a=s.audit,r=s.report,all=list(s.findings),paras=all.filter(official),pending=paras.filter(f=>!terminal(f))
 const out=[p(title,'Title'),p(l('Editable paperwork copy. Not a digitally signed or newly issued report.','संपादन योग्य कार्यालयी प्रति। यह डिजिटल हस्ताक्षरित या नया निर्गत प्रतिवेदन नहीं है।')),
 p(s.source==='office'?l('Source: released office report and submitted replies as of the date below','स्रोत: निर्गत कार्यालय प्रतिवेदन एवं नीचे दी गई तिथि तक प्रस्तुत उत्तर'):s.source==='closure'?l('Source: frozen audit closure records','स्रोत: लेखा परीक्षा समापन के समय सुरक्षित अभिलेख'):s.source==='historical'?l('Historical closure: original closure snapshot unavailable. This copy uses current recorded data, not original issued paperwork.','ऐतिहासिक समापन: मूल समापन अभिलेख उपलब्ध नहीं है। यह प्रति वर्तमान उपलब्ध अभिलेखों पर आधारित है।'):l('Source: latest recorded follow-up, not original closure','स्रोत: वर्तमान अनुपालन अभिलेख, मूल समापन नहीं')),
 p(l('Data recorded as of: ','अभिलेख की स्थिति: ')+date(s.capturedAt)),
 fields([[l('Audit reference','लेखा परीक्षा संदर्भ'),a.code],[l('Audit title','लेखा परीक्षा शीर्षक'),a.title],[l('Department','विभाग'),s.department],[l('Office','कार्यालय'),a.unitName],[l('Audit period','लेखा परीक्षा अवधि'),a.auditPeriod||a.fiscalYear],[l('Audit type','लेखा परीक्षा प्रकार'),a.type],[l('Report reference / version','प्रतिवेदन संदर्भ / संस्करण'),r?r.title+' · v'+r.version:''],[l('Closure date','समापन तिथि'),date(a.closedAt)]])]
 if(kind==='completion'||kind==='detailed'){
  out.push(section('Authority, objectives and scope','प्राधिकार, उद्देश्य एवं कार्यक्षेत्र'),fields([[l('Assignment order','लेखा परीक्षा आदेश'),s.assignment?.reference],[l('Audit authority','लेखा परीक्षा प्राधिकार'),r?.inspection?.authority],[l('Objectives','उद्देश्य'),a.objectives],[l('Scope','कार्यक्षेत्र'),r?.inspection?.scope||a.scope],[l('Methodology','पद्धति'),r?.inspection?.methodology],[l('Limitations','सीमाएँ'),r?.inspection?.limitations],[l('Fieldwork dates','लेखा परीक्षा तिथियाँ'),[date(a.startDate),date(a.endDate)].filter(Boolean).join(' – ')]]),
  section('Audit team','लेखा परीक्षा दल'),table([l('Name','नाम'),l('Role','भूमिका')],list(s.team).map(t=>[t.name,t.role])),
  section('Fieldwork and records examined','परीक्षण एवं अभिलेख'),table([l('Checklist item','जाँच बिंदु'),l('Status','स्थिति'),l('Review','समीक्षा')],list(s.checklist).map(c=>[c.item,c.status,c.qualityStatus])),
  table([l('Work paper reference','कार्यपत्र संदर्भ'),l('Title','शीर्षक'),l('Status','स्थिति')],list(s.workpapers).map(w=>[w.ref,w.title,w.status])),
  table([l('Requested record','माँगा गया अभिलेख'),l('Request reference','मांग संदर्भ'),l('Status','स्थिति')],list(s.requests).flatMap(r=>list(r.items).map(i=>[i.name,r.id,i.status]))),
  section('Summary of issued objections','निर्गत आपत्तियों का सार'),fields([[l('Issued official paras','निर्गत आधिकारिक प्रस्तर'),paras.length],[l('Outstanding official paras','लंबित आधिकारिक प्रस्तर'),pending.length],[l('Other / legacy findings (not counted as issued)','अन्य / ऐतिहासिक निष्कर्ष (निर्गत में शामिल नहीं)'),all.length-paras.length]]))
  if(r?.summary)out.push(p(r.summary))
  if(list(s.meetingNotes).length)out.push(section('Entry and exit meeting notes','प्रारंभिक एवं समापन बैठक विवरण'),table([l('Meeting / date','बैठक / तिथि'),l('Reference','संदर्भ'),l('Attendees','उपस्थित अधिकारी'),l('Discussion','चर्चा'),l('Outstanding matters','लंबित विषय')],s.meetingNotes.map(n=>[n.type+' · '+n.date,n.reference,n.attendees,n.discussion,n.disagreements])))
  for(const part of ['II(A)','II(B)']){
   out.push(p(l('Part ','भाग ')+part,'Heading2'))
   for(const f of paras.filter(f=>f.part===part)){
    out.push(p((f.officialNumber||'')+' '+(f.title||''),'Heading3'),p(l('Applicable rule: ','लागू नियम: ')+(f.ruleReference||'')),p(l('Finding: ','निष्कर्ष: ')+(f.description||'')),p(l('Amount involved (INR): ','संबंधित धनराशि (रु.): ')+money(f.amountInvolved)),p(l('Recommendation: ','संस्तुति: ')+(f.recommendation||'')),p(l('Status: ','स्थिति: ')+(f.paraState||f.status||'')))
   }
  }
  if(all.some(f=>!official(f)))out.push(section('Other / historical findings','अन्य / ऐतिहासिक निष्कर्ष'),table([l('Finding','निष्कर्ष'),l('Status','स्थिति'),l('Description','विवरण')],all.filter(f=>!official(f)).map(f=>[f.title,f.status,f.description])))
  if(paras.some(f=>list(f.correctiveActions).length))out.push(section('Corrective actions','सुधारात्मक कार्रवाई'),table([l('Para','प्रस्तर'),l('Action','कार्रवाई'),l('Responsible officer','उत्तरदायी अधिकारी'),l('Due','देय तिथि'),l('Status','स्थिति')],paras.flatMap(f=>list(f.correctiveActions).map(t=>[f.officialNumber,t.title,t.owner,t.dueDate,t.state]))))
  if(list(s.independentCases).length)out.push(section('Independent compliance cases','स्वतंत्र अनुपालन प्रकरण'),table([l('Case','प्रकरण'),l('Source','स्रोत'),l('Status','स्थिति')],s.independentCases.map(o=>[o.title,o.source,o.status])))
  out.push(section('Review, issue and closure','समीक्षा, निर्गमन एवं समापन'),fields([[l('Approved by','अनुमोदनकर्ता'),r?.approvedBy],[l('Approved date','अनुमोदन तिथि'),date(r?.approvedAt)],[l('Issued by','निर्गमनकर्ता'),r?.issuedBy],[l('Issue date','निर्गमन तिथि'),date(r?.issuedAt)],[l('Dispatch reference','प्रेषण संदर्भ'),r?.dispatch?.number],[l('Closed by','समापनकर्ता'),a.closedByName],[l('Closure reason','समापन का कारण'),a.closureReason]]),p(l('Audit closure does not establish settlement of outstanding objections.','लेखा परीक्षा समापन से लंबित आपत्तियों का निस्तारण स्वतः सिद्ध नहीं होता।')))
 }
 if(['objections','pending'].includes(kind))out.push(section('Official para details','आधिकारिक प्रस्तर विवरण'),table([l('Para','प्रस्तर'),l('Finding','निष्कर्ष'),l('Due','देय तिथि'),l('Status','स्थिति'),l('Amount involved (INR)','संबंधित राशि (रु.)')],(kind==='pending'?pending:paras).map(f=>[f.part+' '+(f.officialNumber||''),f.title,date(f.dueDate),f.status,money(f.amountInvolved)])))
 if(['atr','atr-blank'].includes(kind)){
  out.push(section('Para-wise response','प्रस्तरवार अनुपालन'),table([l('Para','प्रस्तर'),l('Objection / action required','आपत्ति / अपेक्षित कार्रवाई'),l('Action taken / reference','कृत कार्रवाई / संदर्भ'),l('Owner / date','उत्तरदायी / तिथि'),l('Verification','सत्यापन')],paras.map(f=>{
   const reply=kind==='atr'?list(f.replies).at(-1):null
   return [f.part+' '+(f.officialNumber||''),[f.title,f.recommendation,...list(f.correctiveActions).map(t=>[t.title,t.owner,t.dueDate].filter(Boolean).join(' · '))].filter(Boolean).join('\n'),reply?[reply.text,reply.reference,reply.nil?reply.reason:''].filter(Boolean).join('\n'):'',reply?[reply.owner,reply.actionDue].filter(Boolean).join('\n'):'',reply?[reply.state,reply.reviewReason].filter(Boolean).join('\n'):'']
  })))
 }
 if(kind==='recovery'){
  out.push(p(l('Blank assessment means no recoverable amount was recorded. Amount involved is not necessarily recoverable loss.','रिक्त निर्धारण का अर्थ है कि वसूली योग्य राशि अभिलिखित नहीं है। संबंधित धनराशि अनिवार्यतः वसूली योग्य हानि नहीं है।')),table([l('Para','प्रस्तर'),l('Involved INR','संबंधित रु.'),l('Confirmed INR','निर्धारित रु.'),l('Verified INR','सत्यापित रु.'),l('Pending receipt INR','लंबित रसीद रु.'),l('Adjusted INR','समायोजित रु.'),l('Balance INR','शेष रु.')],paras.map(f=>[f.part+' '+(f.officialNumber||''),money(f.amountInvolved),paiseMoney(f.recovery?.confirmed),paiseMoney(f.recovery?.verified),paiseMoney(f.recovery?.pending),paiseMoney(f.recovery?.adjusted),paiseMoney(f.recovery?.balance)])),
   section('Recovery ledger','वसूली अभिलेख'),table([l('Para','प्रस्तर'),l('Reference','संदर्भ'),l('Type / status','प्रकार / स्थिति'),l('Date','तिथि'),l('Amount INR','धनराशि रु.')],paras.flatMap(f=>list(f.recoveryLedger).map(x=>[f.officialNumber,x.reference,[x.kind,x.state].filter(Boolean).join(' / '),date(x.date||x.at),paiseMoney(x.amountPaise)]))))
 }
 if(kind==='forwarding'){
  out.push(fields([[l('Dispatch number','पत्रांक'),r.dispatch.number],[l('Dispatch date','दिनांक'),date(r.dispatch.date)],[l('Response due','अनुपालन की तिथि'),date(r.dispatch.responseDue)]]),
   p(l('To: [Authorized officer / designation]','सेवा में: [अधिकृत अधिकारी / पदनाम]')),p(l('Subject: Forwarding the internal audit inspection report','विषय: आंतरिक लेखा परीक्षा निरीक्षण प्रतिवेदन प्रेषण के संबंध में।'),'Heading2'),
   p(l('The recorded inspection report for the above office and audit period is enclosed. Please provide the departmental response by the recorded response due date.','उपर्युक्त कार्यालय एवं लेखा परीक्षा अवधि का निरीक्षण प्रतिवेदन संलग्न है। कृपया अभिलिखित देय तिथि तक विभागीय अनुपालन उपलब्ध कराएँ।')),p(l('Enclosure: Inspection report','संलग्नक: निरीक्षण प्रतिवेदन')))
 }
 const indexBlocks=()=>{
  if(!Array.isArray(s.evidenceIndex))return [section('Evidence index','साक्ष्य सूची'),p(l('Evidence metadata was not captured in this older closure snapshot. Select latest recorded data for a separate current index.','इस पुराने समापन अभिलेख में साक्ष्य विवरण सुरक्षित नहीं है। वर्तमान सूची के लिए नवीनतम अभिलेख चुनें।'))]
  return [section('Evidence index (restricted evidence excluded)','साक्ष्य सूची (प्रतिबंधित साक्ष्य शामिल नहीं)'),table([l('Reference / name','संदर्भ / नाम'),l('Document date','दस्तावेज तिथि'),l('Page / section','पृष्ठ / खंड'),l('Linked finding','संबद्ध निष्कर्ष'),l('Recorded attachments / version','संलग्नक / संस्करण')],s.evidenceIndex.map(e=>[[e.documentReference||e.id,e.name].filter(Boolean).join(' · '),e.documentDate,e.pageReference,list(e.paraIds).map(id=>all.find(f=>f.id===id)?.officialNumber||all.find(f=>f.id===id)?.title||'').filter(Boolean).join('; '),list(e.attachments).map(a=>[a.name,'v'+a.version,a.missing?'Missing in recorded version':''].filter(Boolean).join(' · ')).join('\n')]))]
 }
 if(kind==='evidence-index')out.push(...indexBlocks())
 if(kind==='workpaper-index')out.push(section('Working papers','कार्यपत्र'),table([l('Reference','संदर्भ'),l('Title','शीर्षक'),l('Status','स्थिति')],list(s.workpapers).map(w=>[w.ref,w.title,w.status])))
 if(kind==='detailed'&&Array.isArray(s.evidenceIndex)&&s.evidenceIndex.length)out.push(...indexBlocks())
 out.push(p(l('Prepared / reviewed by: ____________________','तैयार / परीक्षणकर्ता: ____________________')),p(l('Designation and signature: ____________________','पदनाम एवं हस्ताक्षर: ____________________')))
 return out
}

export function paperworkBundleTypes(s){
 if(!s?.audit||s.audit.status!=='Closed'||!['closure','historical'].includes(s.source))throw Error('A closed audit source is required.')
 const ids=['completion','detailed'],paras=list(s.findings).filter(official)
 if(paras.length)ids.push('objections','pending','atr','atr-blank','recovery')
 if(s.report?.dispatch?.number&&s.report?.issuedAt)ids.push('forwarding')
 if(list(s.evidenceIndex).length)ids.push('evidence-index')
 if(list(s.workpapers).length)ids.push('workpaper-index')
 return ids
}

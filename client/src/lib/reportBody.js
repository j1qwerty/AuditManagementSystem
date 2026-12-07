import {reportViewInputs} from './reportProjection.js'
import { fmtDate, fmtDateTime } from './utils.js'
import { escapeHtml, tableHTML } from './exporters.js'

export function safeAccent(value) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : '#8b53ac'
}

// Official inspection reports always contain the para sections, even if a
// generic template omits Findings & Analysis. Use the existing frozen
// projection, not current workspace findings or unapproved legal conclusions.
function inspectionBody(r,data,viewer){
 const a=data.audits.find(x=>x.id===r.auditId)||{},d=data.departments.find(x=>x.id===r.departmentId)
 const s=r.status==='Approved'&&r.approvedInspection?r.approvedInspection.content:r.inspection||{}
 const frozen=r.status==='Final'&&r.snapshot?.version===1
 const val=x=>x===null||x===undefined||x===''?'Not recorded':String(x)
 const e=x=>escapeHtml(val(x)),p=(label,x)=>'<p><b>'+escapeHtml(label)+'.</b> '+e(x).replace(/\r\n?|\n/g,'<br/>')+'</p>'
 const findings=data.findings.filter(f=>f.auditId===r.auditId)
 const para=f=>'<h3>'+e(f.officialNumber||f.paraReference||'Unnumbered para')+' · '+e(f.title)+'</h3>'+
  p('Applicable rule / criteria',f.ruleReference)+p('Facts, condition, cause and effect as recorded',f.description)+
  p('Amount involved (INR)',Number.isFinite(f.amountInvolved)?new Intl.NumberFormat('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2}).format(f.amountInvolved):null)+
  p('Recommendation / required action',f.recommendation)+p('Recorded departmental comments',(f.responses||[]).filter(x=>x.role==='coordinator'||x.audience==='auditee').map(x=>x.text).filter(Boolean).join('\n'))
 const part=(id,label)=>'<h2>'+escapeHtml(label)+'</h2>'+ (findings.filter(f=>f.part===id).map(para).join('')||'<p>No paras recorded in this part.</p>')
 let html='<h1>'+e(r.title)+'</h1>'+p('Report version and status','v'+(r.version||1)+' · '+r.status)
 if(r.status==='Final')html+=p('Record status',frozen?'Issued snapshot; exported copy is editable and is not digitally signed.':'Historical final report; original issued snapshot unavailable. This is a reconstruction.')
 else html+=p('Record status','Draft / review copy. Not an issued report.')
 if(r.digitalSignature)html+=p('Signature','Detached record signature attached; certificate trust not verified. The exported file is not digitally signed.')
 html+='<h2>Part I – General information</h2>'+tableHTML(['Particular','Recorded value'],[
 ['Audit reference',a.code],['Audited office',a.unitName||s.officeDDO],['Department',d?.name],['Audited period',s.period||a.fiscalYear],['Audit authority',s.authority],['Audit type',a.type],['Fieldwork dates',[a.startDate,a.endDate].filter(Boolean).map(fmtDate).join(' to ')],['Scope',s.scope||a.scope],['Methodology',s.methodology],['Limitations',s.limitations],['Office / DDO reference',s.officeDDO]
 ])+p('Introduction and objectives',a.objectives)+p('Previous audit objections / compliance',s.previousObjections)
 if(r.summary)html+='<h2>Executive summary</h2>'+p('Recorded summary',r.summary)
 html+=part('II(A)','Part II(A) – Serious objections')+part('II(B)','Part II(B) – General objections')
 const other=findings.filter(f=>!['II(A)','II(B)'].includes(f.part))
 if(other.length)html+='<h2>Other / unclassified findings</h2><p>These are not classified official paras.</p>'+other.map(para).join('')
 html+='<h2>Annexures and references</h2>'+p('Recorded annexures',s.annexures)
 if(r.corrigendumOf)html+=p('Original report reference',r.corrigendumOf)
 html+='<h2>Approval and issue</h2>'+tableHTML(['Particular','Recorded value'],[['Approved by',r.approvedBy],['Approved date',r.approvedAt?fmtDate(r.approvedAt):''],['Issued by',r.issuedBy],['Issued date',r.issuedAt?fmtDate(r.issuedAt):''],['Dispatch reference',r.dispatch?.number],['Response due',r.dispatch?.responseDue]])
 return html+'<p>Authorized officer / designation: ____________________</p>'
}

export function buildReportBody(r, data, currentUser) {
    const snapshot = r.status==='Final' && r.snapshot?.version===1 ? r.snapshot : null
    data=reportViewInputs(r,data,currentUser)
    if(r.officialInspection)return inspectionBody(r,data,currentUser)
    const renderedAt=snapshot?.renderedAt || new Date().toISOString()
    const attribution=snapshot?r.issuedBy:currentUser.name
    const deptName = id => data.departments.find(d => d.id === id)?.name || '—'
    const audit = data.audits.find((a) => a.id === r.auditId) || {}
    const tpl = data.templates.find((t) => t.id === r.templateId) || { sections: [] }
    const findings = data.findings.filter((f) => f.auditId === r.auditId)
    const obs = data.observations.filter((o) => o.auditId === r.auditId)
    const accent = safeAccent(tpl.accent)
    const head = `<div style="border-left:4px solid ${accent};padding-left:10px;margin-bottom:6px">
      <h1 style="color:${accent};margin:0">${escapeHtml(r.title)}</h1>
      <div class="meta">${escapeHtml(audit.code || '')} · ${escapeHtml(deptName(r.departmentId))} · FY ${escapeHtml(audit.fiscalYear || '')} · Status: ${escapeHtml(r.status)} · v${escapeHtml(r.version)}</div></div>`
    const referenceTable=tableHTML(['Field','Value'],[['Audit',audit.code],['Title',audit.title],['Department',deptName(r.departmentId)],['Office',audit.unitName],['Financial year',audit.fiscalYear],['Method',audit.auditMode]])
    const sectionHtml = {
      'Header': referenceTable,
      'Key Findings Summary': '<p>'+findings.length+' recorded findings.</p>'+tableHTML(['Severity','Count'],[...new Set(findings.map(f=>f.severity||'Unspecified'))].map(s=>[s,findings.filter(f=>(f.severity||'Unspecified')===s).length]))+tableHTML(['Finding','Status','Amount involved (INR)'],findings.map(f=>[f.title,f.status,f.amountInvolved??'Not recorded'])),
      'Risk Rating': tableHTML(['Audit','Recorded risk score'],[[audit.code,audit.riskScore??'Not assessed']])+'<p>Recorded advisory risk score for this audit; not an official finding.</p>',
      'Header & Audit Reference': tableHTML(['Field', 'Value'], [['Report', r.title], ['Audit', `${audit.code} — ${audit.title || ''}`], ['Department', deptName(r.departmentId)], ['Audit method', audit.auditMode || 'Not specified'], ['Office / unit',audit.unitName||'Department-wide'],['Approved study',audit.studyProcess||'Not linked'], ['Generated by', `${r.generatedByName} · ${fmtDate(r.generatedAt)}`]]),
      'Introduction & Background': `<p>${escapeHtml(audit.objectives || '')}</p>`,
      'Objectives & Scope': `<p><b>Objectives.</b> ${escapeHtml(audit.objectives || '')}</p><p><b>Scope.</b> ${escapeHtml(audit.scope || '')}</p>`,
      'Methodology': '<p>'+escapeHtml(r.inspection?.methodology||'Methodology not recorded.')+'</p>',
      'Findings & Analysis': tableHTML(['#', 'Finding / para', 'Category', 'Severity', 'Status', 'Amount involved (INR)', 'Recorded recovery (INR)'], findings.map((f, i) => [i + 1, f.title+((f.part||f.officialNumber)?' · '+(f.part||'')+' '+(f.officialNumber||''):f.paraReference?' · '+f.paraReference:''),f.category,f.severity,f.status,f.amountInvolved||0,(f.recoveries||[]).reduce((sum,x)=>sum+x.amount,0)])),
      'Department Responses': (findings.flatMap((f) => f.responses || []).map((x) => `<p><b>${escapeHtml(x.by)}${x.role?' ('+escapeHtml(x.role)+')':''}${x.date?' · '+escapeHtml(fmtDateTime(x.date)):''}:</b> ${escapeHtml(x.text)}</p>`).join('') || '<p>No responses received yet.</p>'),
      'Recommendations': tableHTML(['Finding','Rule / evidence','Recommendation'],findings.map(f=>[f.title,f.ruleReference||'Not specified',f.recommendation||'No recommendation recorded'])),
      'Annexure: Checklist Status': tableHTML(['Area', 'Item', 'Status', 'Assigned auditor', 'Notes'], (audit.checklist || []).map((c) => [c.category,c.item,c.status,c.assignedName||'',c.notes||''])),
      'Compliance Summary': `<p>${obs.filter(o=>o.status==='Resolved').length} of ${obs.length} observations closed; ${obs.filter(o=>o.status==='Resolved'&&o.complianceStatus==='Compliant').length} verified compliant.</p>`,
      'Observation-wise Status': tableHTML(['Observation', 'Requirement', 'Tracking', 'Compliance', 'Due', 'Source / reference'], obs.map((o) => [o.title,o.requirement,o.status,o.complianceStatus,fmtDate(o.dueDate),(o.source||'Internal audit')+(o.externalReference?' · '+o.externalReference:'')])),
      'Ageing Analysis': tableHTML(['Observation', 'Due', 'Days'], obs.filter((o) => o.status !== 'Resolved').map((o) => [o.title, fmtDate(o.dueDate), -daysFrom(o.dueDate,renderedAt)])),
      'Escalations': (obs.filter((o) => o.escalationLevel > 0).length ? tableHTML(['Observation', 'Level', 'Escalated to'], obs.filter((o) => o.escalationLevel > 0).map((o) => [o.title, `Level ${o.escalationLevel}`, o.escalatedTo || ''])) : '<p>No escalations.</p>'),
      'Benchmark Scores': tableHTML(['Department', 'Open findings', 'Resolved observations'], data.departments.map((d) => [d.name, data.findings.filter((f) => f.departmentId === d.id && !['Resolved', 'Closed'].includes(f.status)).length, data.observations.filter((o) => o.departmentId === d.id && o.status === 'Resolved').length])),
      'Trend Analysis': '<p>Findings density and compliance rates have been trending as per the analytics module; see the Analytics section for charts.</p>',
      'Risk Ratings': tableHTML(['Department', 'Risk score'], data.audits.map((a) => [a.code, a.riskScore])),
      'Recommended Audit Plan': '<p>High-risk departments identified in the risk assessment should be prioritised in the next annual plan.</p>',
      'Plan Overview': tableHTML(['Audit', 'Type', 'Department', 'Status'], data.audits.map((a) => [a.code, a.type, deptName(a.departmentId), a.status])),
      'Coverage by Department': tableHTML(['Department', 'Audits'], data.departments.map((d) => [d.name, data.audits.filter((a) => a.departmentId === d.id).length])),
      'Resource Allocation': tableHTML(['Lead', 'Active audits'], Array.from(new Set(data.audits.map((a) => a.leadAuditorName).filter(Boolean))).map((n) => [n, data.audits.filter((a) => a.leadAuditorName === n).length])),
      'Risk-Based Selection Rationale': '<p>Audits were selected using the department risk score — unresolved findings, compliance posture, budget exposure and time since last audit.</p>'
    }
    const toc = tpl.showTOC ? `<h2>Contents</h2><ul>${tpl.sections.map((s, i) => `<li>${i + 1}. ${escapeHtml(s)}</li>`).join('')}</ul>` : ''
    return head + (r.status==='Final'?'<p>'+escapeHtml(r.digitalSignature?'Detached record signature attached; certificate trust not verified. The exported file is not digitally signed.':'Unsigned prototype report; not a legally signed document.')+'</p>':'') + (r.officialInspection?'<h2>Inspection details</h2>'+tableHTML(['Field','Value'],Object.entries(r.inspection||{}).filter(([k])=>k!=='unitId'))+(r.dispatch?'<p>Dispatch '+escapeHtml(r.dispatch.number)+' · Response due '+escapeHtml(r.dispatch.responseDue)+'</p>':''):'') + (r.summary ? '<h2>Executive summary</h2><p>'+escapeHtml(r.summary)+'</p>' : '') + toc + tpl.sections.map((s, i) => `<h2>${i + 1}. ${escapeHtml(s)}</h2>${(Object.hasOwn(sectionHtml, s) ? sectionHtml[s] : '<p>Legacy section: no data renderer is configured.</p>')}`).join('') +
      `<div class="box"><b>${escapeHtml(tpl.footer || '')}</b><br/>${r.status==='Final'&&!snapshot?'Legacy final: original issued contents were not retained.<br/>':snapshot&&snapshot.scopeVersion!==2?'Legacy snapshot: rendered with restricted audit-specific projection.<br/>':''}${snapshot?'Issued':'Generated'} ${fmtDateTime(renderedAt)} by ${escapeHtml(attribution)}${snapshot?'<br/>Approved '+escapeHtml(r.approvedBy)+' · '+fmtDateTime(r.approvedAt):''}</div>`
  }

function daysFrom(d, now) {
  return Math.round((new Date(d) - new Date(now)) / 86400000)
}

import {officeRows} from './officeDirectory.js'
import {eventDay,outstandingAt,recoveryAsOf} from './returnRules.js'
const list=v=>Array.isArray(v)?v:[]
const match=(value,wanted)=>!wanted||wanted==='all'||value===wanted
const before=(value,asOf)=>!!eventDay(value)&&eventDay(value)<=asOf
export function officialMetrics(data,filters){
 const {asOf,fy,departmentId,unitId,districtId,divisionId,programmeKind,part,source}=filters
 const offices=new Map(officeRows(list(data.departments)).map(o=>[o.departmentId+':'+o.id,o]))
 const geo=x=>{const office=offices.get(x.departmentId+':'+x.unitId);return match(x.departmentId,departmentId)&&match(x.unitId,unitId)&&match(x.districtId||office?.districtId,districtId)&&match(x.divisionId||office?.divisionId,divisionId)}
 const audits=list(data.audits).filter(a=>geo(a)&&match(a.fiscalYear,fy)&&match(a.programmeKind,programmeKind)&&(!a.createdAt||before(a.createdAt,asOf)))
 const ids=new Set(audits.map(a=>a.id))
 const candidates=list(data.findings).filter(f=>ids.has(f.auditId)&&match(f.part,part)&&match(f.source,source))
 const findings=candidates.filter(f=>f.lifecycleVersion===1&&before(f.issuedAt,asOf)&&['II(A)','II(B)'].includes(f.part))
 const open=findings.filter(f=>outstandingAt(f,asOf)),disposed=findings.filter(f=>!outstandingAt(f,asOf))
 const issued=new Set(list(data.reports).filter(r=>ids.has(r.auditId)&&r.status==='Final'&&r.officialInspection&&before(r.issuedAt,asOf)).map(r=>r.auditId))
 const completed=audits.filter(a=>before(a.completedAt,asOf)),closed=audits.filter(a=>before(a.closedAt,asOf))
 const verified=findings.filter(f=>{const last=list(f.replyVersions).filter(x=>before(x.submittedAt,asOf)).at(-1),reopened=list(f.dispositionHistory).filter(h=>h.type==='Reopened'&&before(h.at,asOf)).at(-1);return last?.state==='Compliant'&&before(last.verifiedAt,asOf)&&(!reopened||Date.parse(last.verifiedAt)>Date.parse(reopened.at))})
 const frozen=list(data.coverageSnapshots).filter(s=>match(s.departmentId,departmentId)&&match(s.fiscalYear,fy)&&before(s.effectiveAt,asOf))
 const eligible=new Set(frozen.flatMap(s=>list(s.entries).filter(e=>e.eligibility==='Eligible'&&geo({...e,departmentId:s.departmentId})).map(e=>e.id)))
 const covered=new Set(completed.filter(a=>eligible.has(a.auditeeId)).map(a=>a.auditeeId))
 const assessed=findings.map(f=>({...f,recovery:recoveryAsOf(f,asOf)}))
 const recovery=assessed.reduce((m,f)=>({confirmed:m.confirmed+(f.recovery.confirmed||0),verified:m.verified+f.recovery.verified,balance:m.balance+(f.recovery.balance||0),unassessed:m.unassessed+(f.recovery.confirmed===null?1:0)}),{confirmed:0,verified:0,balance:0,unassessed:0})
 return {audits,findings,completed,closed,issued:audits.filter(a=>issued.has(a.id)),open,disposed,verified,overdue:open.filter(f=>f.dueDate&&eventDay(f.dueDate)<asOf&&eventDay(f.dueDate)),coverage:{eligible:eligible.size,covered:covered.size,rate:eligible.size?100*covered.size/eligible.size:null},complianceRate:findings.length?100*verified.length/findings.length:null,recovery,assessed,legacy:candidates.filter(f=>f.lifecycleVersion!==1),unclassified:candidates.filter(f=>f.lifecycleVersion===1&&before(f.issuedAt,asOf)&&!['II(A)','II(B)'].includes(f.part)),unknownAudits:audits.filter(a=>['Completed','Closed'].includes(a.status)&&!a.completedAt||a.status==='Closed'&&!a.closedAt)}
}

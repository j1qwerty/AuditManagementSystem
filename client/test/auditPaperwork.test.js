import test from 'node:test'
import assert from 'node:assert/strict'
import {captureAuditPaperwork,paperworkSource,auditPaperworkBlocks,officeAtrReports,officeAtrSource} from '../src/lib/auditPaperwork.js'
import {publicAudit} from '../src/lib/audienceRules.js'
import {buildDocx} from '../src/lib/auditDocx.js'
const a={id:'a',code:'A1',departmentId:'d',status:'Closed',closedAt:'2026-01-05',issuedReportId:'r',issuedReportVersion:2,checklist:[{item:'Check invoices',status:'Completed'}]}
const f={id:'f',auditId:'a',departmentId:'d',title:'Recorded finding',lifecycleVersion:1,part:'II(A)',officialNumber:'A-1',issuedAt:'2026-01-04',status:'Open',amountInvolved:100,confirmedRecoverablePaise:6000,recoveryLedger:[{kind:'Receipt',state:'Verified',amountPaise:1000}],replyVersions:[{state:'Draft',text:'PRIVATE DRAFT'},{state:'Submitted',submittedAt:'2026-01-04',text:'Recorded reply'}]}
const r={id:'r',auditId:'a',departmentId:'d',status:'Final',version:2,title:'Inspection',issuedAt:'2026-01-04',dispatch:{number:'IR-1',date:'2026-01-04',responseDue:'2026-02-04'}}
const fixture=()=>({audits:[{...a}],departments:[{id:'d',name:'Department'}],reports:[{...r}],findings:[{...f},{...f,id:'other',auditId:'other',title:'OTHER AUDIT'},{...f,id:'wrong',departmentId:'other',title:'OTHER OFFICE'},{id:'legacy',auditId:'a',departmentId:'d',title:'Historical',status:'Closed'}]})
test('IMP-08: closure snapshot only captures matching data and remains independent of later follow-up',()=>{
 const data=fixture(),audit=data.audits[0]
 audit.closureSnapshot=captureAuditPaperwork(audit,data,audit.closedAt,r)
 data.findings[0].status='Disposed';data.findings[0].title='Changed';data.departments[0].name='Renamed'
 const frozen=paperworkSource(audit,data),latest=paperworkSource(audit,data,'latest','2026-02-01')
 assert.equal(frozen.findings[0].status,'Open');assert.equal(latest.findings[0].status,'Disposed');assert.equal(frozen.department,'Department')
 assert.equal(frozen.findings.length,2);assert.equal(frozen.findings[0].replies.length,1)
 assert.doesNotMatch(JSON.stringify(frozen),/OTHER AUDIT|OTHER OFFICE|PRIVATE DRAFT/)
 assert.equal(publicAudit(audit,{role:'coordinator',status:'Active'}).closureSnapshot,undefined)
 assert.throws(()=>paperworkSource(audit,{...data,audits:[]}),/accessible closed audit/)
 assert.throws(()=>paperworkSource(audit,{...data,audits:[{...audit,issuedReportVersion:3}]}),/does not match/)
})
test('IMP-09: all eight templates create editable blocks without inventing closure history',async()=>{
 const data=fixture(),audit=data.audits[0],legacy=paperworkSource(audit,data,'closure','2026-02-01')
 assert.equal(legacy.source,'historical')
 for(const kind of ['completion','detailed','objections','pending','atr','atr-blank','recovery','forwarding']){
  const blocks=auditPaperworkBlocks(kind,legacy,'both')
  assert.match(JSON.stringify(blocks),/Historical closure/)
  assert.doesNotMatch(JSON.stringify(blocks),/OTHER AUDIT|OTHER OFFICE|PRIVATE DRAFT/)
  const blob=buildDocx(blocks);assert.ok(blob.size>1000)
 }
 const blank=JSON.stringify(auditPaperworkBlocks('atr-blank',legacy))
 assert.doesNotMatch(blank,/Recorded reply/)
 assert.match(JSON.stringify(auditPaperworkBlocks('atr',legacy)),/Recorded reply/)
 const recovery=JSON.stringify(auditPaperworkBlocks('recovery',legacy))
 assert.match(recovery,/"60.00","10.00","0.00","0.00","50.00"/)
 assert.throws(()=>auditPaperworkBlocks('forwarding',{...legacy,report:null}),/dispatch/)
 assert.throws(()=>auditPaperworkBlocks('completion',{...legacy,source:'latest'}),/closure source/)
})

test('department ATR uses only the exact released office report and submitted replies',()=>{
 const actor={id:'office',role:'coordinator',status:'Active',departmentId:'d',officeId:'u'}
 const data=fixture(),audit=data.audits[0]
 Object.assign(audit,{unitId:'u',status:'Completed',closureSnapshot:{private:'INTERNAL SNAPSHOT'}})
 data.departments[0].units=[{id:'u'}]
 Object.assign(data.reports[0],{officialInspection:true,dispatch:{...r.dispatch,recipientIds:[actor.id]},snapshot:{version:1,inputs:{findings:[{id:'f',part:'II(A)',officialNumber:'A-1',title:'Frozen finding',recommendation:'Furnish records'}]}}})
 Object.assign(data.findings[0],{unitId:'u',recipientIds:[actor.id],issuedReportId:'r',issuedReportVersion:2,correctiveActions:[{title:'PRIVATE TASK'}]})
 const s=officeAtrSource(audit,data,actor,'r')
 assert.equal(s.findings.length,1)
 assert.equal(s.findings[0].title,'Frozen finding')
 assert.doesNotMatch(JSON.stringify(s),/PRIVATE DRAFT|PRIVATE TASK|INTERNAL SNAPSHOT|OTHER AUDIT/)
 assert.match(JSON.stringify(auditPaperworkBlocks('atr',s)),/Recorded reply/)
 assert.doesNotMatch(JSON.stringify(auditPaperworkBlocks('atr-blank',s)),/Recorded reply/)
 assert.throws(()=>auditPaperworkBlocks('completion',s),/source required/)
 assert.equal(officeAtrReports(audit,data,{...actor,officeId:'wrong'}).length,0)
 assert.throws(()=>officeAtrSource(audit,data,{...actor,id:'other'},'r'),/released report/)
 assert.throws(()=>officeAtrSource(audit,data,{...actor,departmentId:'other'},'r'),/released report/)
})

test('evidence index uses captured metadata and does not expose restricted records or GPS',()=>{
 const data=fixture(),a=data.audits[0]
 a.evidence=[{id:'e',name:'Voucher',pageReference:'12',classification:'Internal',paraIds:['f'],location:{latitude:1}},{id:'x',name:'RESTRICTED',classification:'Restricted'}]
 a.closureSnapshot=captureAuditPaperwork(a,data,a.closedAt,r)
 const s=paperworkSource(a,data)
 assert.match(JSON.stringify(auditPaperworkBlocks('evidence-index',s)),/Voucher/)
 assert.doesNotMatch(JSON.stringify(s),/RESTRICTED|latitude/)
 const historical={...s};delete historical.evidenceIndex
 assert.match(JSON.stringify(auditPaperworkBlocks('evidence-index',historical)),/not captured/)
 assert.equal(publicAudit(a,{id:'unassigned',role:'senior',status:'Active'}).closureSnapshot.evidenceIndex.length,0)
})

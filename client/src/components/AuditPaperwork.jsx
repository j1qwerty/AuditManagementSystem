import {useState} from 'react'
import {useData} from '../context/DataContext'
import {AUDIT_PAPERWORK_TYPES,auditPaperworkBlocks,paperworkSource,documentTitle,paperworkBundleTypes} from '../lib/auditPaperwork.js'
import {downloadDocx,downloadReportDocx,buildDocxBundle,reportHtmlBlocks,docxFilename} from '../lib/auditDocx.js'
import {buildReportBody} from '../lib/reportBody.js'
import {download} from '../lib/utils.js'
import {navigate} from '../lib/router'
export default function AuditPaperwork({audit}){
 const {data,currentUser,can,toast}=useData()
 const [language,setLanguage]=useState('en'),[source,setSource]=useState('closure'),[kind,setKind]=useState('completion')
 const [preview,setPreview]=useState(null),[bundling,setBundling]=useState(false)
 const allowed=currentUser.role!=='coordinator'&&(can('report.create')||can('report.approve')||can('audit.finalise'))
 const reports=data.reports.filter(r=>r.auditId===audit.id&&r.departmentId===audit.departmentId)
 const issued=reports.filter(r=>r.status==='Final')
 const type=AUDIT_PAPERWORK_TYPES.find(t=>t.id===kind)
 const mode=type?.closureOnly?'closure':source
 const make=()=>auditPaperworkBlocks(kind,paperworkSource(audit,data,mode),language)
 const generate=()=>{try{if(!allowed)throw Error('Report permission required.');const blocks=make();downloadDocx(audit.code+' - '+documentTitle(kind,language),blocks);toast('Editable Word document generated.')}catch(error){toast(error.message,'error')}}
 const bundle=async()=>{if(bundling)return;setBundling(true);try{if(!allowed)throw Error('Report permission required.');const s=paperworkSource(audit,data,'closure'),documents=paperworkBundleTypes(s).map(id=>({title:documentTitle(id,language),blocks:auditPaperworkBlocks(id,s,language)}));const original=issued.find(r=>r.id===s.report?.id&&r.version===s.report?.version&&r.snapshot?.version===1);if(original)documents.push({title:'Issued inspection report - v'+original.version,blocks:reportHtmlBlocks(buildReportBody(original,data,currentUser))});download(await buildDocxBundle(documents),docxFilename(audit.code+' - audit paperwork').replace(/\.docx$/,'.zip'));toast('Audit paperwork bundle generated.')}catch(e){toast(e.message,'error')}finally{setBundling(false)}}
 const inspect=()=>{try{setPreview(make())}catch(error){toast(error.message,'error')}}
 return <div className="card card-pad"><h3>Audit documents</h3><p className="small muted">Inspection report issuance remains in the governed Reports workflow. These Word downloads do not change an official report or dispose of a para.</p>
  {reports.map(r=><div key={r.id} className="flex wrap" style={{gap:8,alignItems:'center',marginBottom:8}}><b>{r.title}</b><span className="small muted">{r.status} · v{r.version}</span><button className="btn btn-secondary btn-sm" onClick={()=>navigate('/reports?report='+encodeURIComponent(r.id))}>View report</button>{issued.includes(r)&&<button className="btn btn-secondary btn-sm" onClick={()=>{try{downloadReportDocx(r.title,buildReportBody(r,data,currentUser))}catch(e){toast(e.message,'error')}}}>{r.snapshot?.version===1?'Download issued Word (.docx)':'Download historical reconstruction (.docx)'}</button>}</div>)}
  {!reports.length&&<p className="small muted">No report records linked to this audit.</p>}
  {audit.status==='Completed'&&can('report.create')&&currentUser.role!=='coordinator'&&<button className="btn btn-primary btn-sm" onClick={()=>navigate('/reports?tab=generate&audit='+encodeURIComponent(audit.id))}>Prepare report draft</button>}
  {audit.status!=='Closed'?<p>Completion paperwork becomes available after authorized audit closure.</p>:!allowed?<p>Report generation permission required.</p>:<>
   <h3>Generate audit documents</h3><p className="small muted">{audit.closureSnapshot?.version===1?'Original closure snapshot available.':'Historical closure: original closure snapshot unavailable. Paperwork will be labeled as current-record reconstruction.'}</p>
   <div className="form-grid">
    <label className="field">Document type<select className="select" aria-label="Document type" value={kind} onChange={e=>{setKind(e.target.value);setPreview(null)}}>{AUDIT_PAPERWORK_TYPES.map(t=><option key={t.id} value={t.id}>{t.en}</option>)}</select></label>
    <label className="field">Language<select className="select" aria-label="Language" value={language} onChange={e=>{setLanguage(e.target.value);setPreview(null)}}><option value="en">English</option><option value="hi">Hindi</option><option value="both">Bilingual headings</option></select></label>
    <label className="field">Data source<select className="select" aria-label="Data source" value={mode} disabled={type?.closureOnly} onChange={e=>{setSource(e.target.value);setPreview(null)}}><option value="closure">At audit closure (or labeled historical)</option><option value="latest">Latest compliance status</option></select></label>
   </div><p className="small muted">Recorded narrative remains in its original language. Blank fields can be completed by the officer in Word.</p><div className="flex wrap" style={{gap:8}}><button className="btn btn-secondary" onClick={inspect}>Preview document content</button><button className="btn btn-primary" onClick={generate}>Download Word (.docx)</button><button className="btn btn-secondary" disabled={bundling} onClick={bundle}>{bundling?'Preparing bundle…':'Download all paperwork (.zip)'}</button></div><p className="small muted mt-2">The bundle uses closure records (or labeled historical reconstruction) and includes only applicable Word documents. It does not include evidence files.</p>
   {preview&&<div className="card card-pad mt-3" style={{maxHeight:420,overflow:'auto'}}><p className="small muted">Content preview (not print pagination)</p>{preview.map((b,i)=>b.kind==='table'?<div key={i} style={{overflowX:'auto'}}><table className="table"><tbody>{b.rows.map((row,j)=><tr key={j}>{row.map((cell,k)=>j===0?<th key={k}>{cell}</th>:<td key={k}>{cell}</td>)}</tr>)}</tbody></table></div>:b.style==='Title'||b.style==='Heading1'?<h3 key={i}>{b.text}</h3>:<p key={i} style={{whiteSpace:'pre-wrap'}}>{b.text}</p>)}</div>}
  </>}
 </div>
}

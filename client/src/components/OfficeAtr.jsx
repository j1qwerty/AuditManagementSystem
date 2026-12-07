import {useState} from 'react'
import {useData} from '../context/DataContext.jsx'
import {officeAtrReports,officeAtrSource,auditPaperworkBlocks,documentTitle} from '../lib/auditPaperwork.js'
import {downloadDocx} from '../lib/auditDocx.js'
export default function OfficeAtr({audit}){
 const {data,currentUser,toast}=useData(),[language,setLanguage]=useState('en'),[selected,setSelected]=useState('')
 const reports=officeAtrReports(audit,data,currentUser),report=reports.find(r=>r.id===selected)||reports[0]
 if(!report)return null
 const generate=kind=>{try{const source=officeAtrSource(audit,data,currentUser,report.id);downloadDocx(audit.code+' - '+documentTitle(kind,language),auditPaperworkBlocks(kind,source,language));toast('Editable action taken report generated.')}catch(e){toast(e.message,'error')}}
 return <section className="card card-pad mt-3"><h3>Action Taken Report (Word)</h3><p className="small muted">Use the prefilled format to prepare your reply, or download the submitted responses. This does not submit a reply in the system.</p><div className="form-grid">{reports.length>1?<label className="field">Issued report<select className="select" value={report.id} onChange={e=>setSelected(e.target.value)}>{reports.map(r=><option key={r.id} value={r.id}>{r.title} · v{r.version}</option>)}</select></label>:<p className="small">{report.title} · v{report.version}</p>}<label className="field">Language<select aria-label="ATR language" className="select" value={language} onChange={e=>setLanguage(e.target.value)}><option value="en">English</option><option value="hi">Hindi</option><option value="both">Bilingual headings</option></select></label></div><div className="flex wrap" style={{gap:8}}><button className="btn btn-primary" onClick={()=>generate('atr-blank')}>Download response format (.docx)</button><button className="btn btn-secondary" onClick={()=>generate('atr')}>Download submitted replies (.docx)</button></div></section>
}

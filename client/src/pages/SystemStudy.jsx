import { useState } from 'react'
import { useData } from '../context/DataContext'
import { navigate } from '../lib/router'
import { PageHead, Modal, Badge, Empty } from '../components/ui'
import { uid, fmtDateTime } from '../lib/utils'
import { escapeHtml, tableHTML, printDocument, exportWord } from '../lib/exporters'
import { STUDY_FIELDS, ASSESSMENTS, changeStudy } from '../lib/studyRules.js'

export default function SystemStudy({ id }) {
  const {data,currentUser,can,guardedRecord,toast}=useData()
  const dept=data.departments.find(d=>d.id===id)
  const [editor,setEditor]=useState(null)
  const [review,setReview]=useState(null)
  const [note,setNote]=useState('')
  const [busy,setBusy]=useState(false)
  const [query,setQuery]=useState('')
  const [status,setStatus]=useState('all')
  if(!dept)return <Empty title="Department not found"/>
  const active=(dept.status||'Active')==='Active'
  const studies=dept.systemStudies||[]
  const start=s=>setEditor(s?{...s}:{id:uid('study'),revision:0,assessment:'Not assessed',unitId:''})
  const act=async(command)=>{
    if(busy)return
    setBusy(true)
    try{
      await guardedRecord('departments',id,['users','rolePermissions'],(old,rows)=>changeStudy(old,rows,currentUser.id,command),{logAction:'System study '+command.action,logDetail:dept.name,logRemarks:command.note})
      setEditor(null);setReview(null);setNote('');toast('System study updated')
    }catch(e){toast(e.message,'error')}finally{setBusy(false)}
  }
  const output=s=>'<h1>'+escapeHtml(s.process)+'</h1>'+tableHTML(['Field','Value'],[['Department',dept.name],['Unit',(dept.units||[]).find(u=>u.id===s.unitId)?.name||'Department-wide'],['Status',s.status],...STUDY_FIELDS.map(([k,label])=>[label,s[k]||'']),['Updated',fmtDateTime(s.updatedAt)]])+tableHTML(['Action','Officer','Date','Remarks'],(s.history||[]).map(h=>[h.action,h.by,fmtDateTime(h.at),h.note]))
  return <div>
    <PageHead title="System study & analysis" sub={dept.name} backTo={'/department/'+id} actions={active&&can('audit.execute')?<button className="btn btn-primary" onClick={()=>start(null)}>+ New process study</button>:null}/>
    <p className="small muted">Map the existing process, assess controls and recommend changes before planning an audit. These are local study records, not issued audit reports.</p>
    <div className="flex mb-3" style={{gap:8,flexWrap:'wrap'}}><input className="input" style={{maxWidth:300}} aria-label="Search studies" placeholder="Search processes" value={query} onChange={e=>setQuery(e.target.value)}/><select className="select" style={{maxWidth:180}} aria-label="Study status" value={status} onChange={e=>setStatus(e.target.value)}>{['all','Draft','In Review','Approved'].map(s=><option key={s} value={s}>{s==='all'?'All statuses':s}</option>)}</select></div>
    {studies.filter(s=>(status==='all'||s.status===status)&&[s.process,s.owner,s.gap].some(v=>String(v||'').toLowerCase().includes(query.toLowerCase()))).map(s=><div className="card mb-3" key={s.id}>
      <div className="card-head"><div><h3>{s.process}</h3><span className="hint">{s.owner||'Owner not specified'}</span></div><Badge kind={s.status}>{s.status}</Badge></div>
      <div className="card-pad"><div className="grid grid-2">{STUDY_FIELDS.filter(([k])=>!['process','owner'].includes(k)).map(([k,label])=><div key={k} className="mb-2"><b className="small">{label}</b><p className="small" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{s[k]||'Not recorded'}</p></div>)}</div>
      <details><summary>Review history ({s.history?.length||0})</summary>{(s.history||[]).map((h,i)=><p key={i} className="small">{h.action} · {h.by} · {fmtDateTime(h.at)} {h.note&&' · '+h.note}</p>)}</details>
      <div className="flex mt-2" style={{gap:8,flexWrap:'wrap'}}>
        {active&&s.status==='Draft'&&can('audit.execute')&&<button className="btn btn-secondary" onClick={()=>start(s)}>Edit</button>}
        {active&&s.status==='Draft'&&can('audit.submitReview')&&<button className="btn btn-primary" disabled={busy} onClick={()=>act({id:s.id,revision:s.revision,action:'submit'})}>Submit for review</button>}
        {active&&s.status==='In Review'&&can('audit.approve')&&s.createdBy!==currentUser.id&&s.submittedBy!==currentUser.id&&s.lastEditorId!==currentUser.id&&<><button className="btn btn-secondary" onClick={()=>{setReview({s,action:'return'});setNote('')}}>Return for correction</button><button className="btn btn-primary" onClick={()=>{setReview({s,action:'approve'});setNote('')}}>Approve</button></>}
        <button className="btn btn-secondary" onClick={()=>printDocument(s.process,output(s))}>Print / PDF</button><button className="btn btn-secondary" onClick={()=>exportWord('system-study-'+s.id,s.process,output(s))}>Word</button>
      </div></div></div>)}
    {!studies.length&&<Empty title="No system studies yet" sub="Add a process study to document the current and desired workflow."/>}
    {editor&&<Modal open size="lg" title="Process study" onClose={()=>!busy&&setEditor(null)} footer={<><button className="btn btn-secondary" disabled={busy} onClick={()=>setEditor(null)}>Cancel</button><button className="btn btn-primary" disabled={busy||!editor.process?.trim()} onClick={()=>act({id:editor.id,revision:editor.revision,action:'save',form:editor})}>Save draft</button></>}><div className="form-grid">
      <div className="field span-all"><label htmlFor="study-unit">Unit</label><select id="study-unit" className="select" value={editor.unitId||''} onChange={e=>setEditor(v=>({...v,unitId:e.target.value}))}><option value="">Department-wide</option>{(dept.units||[]).map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
      {STUDY_FIELDS.map(([k,label])=><div key={k} className={'field '+(['process','owner','assessment'].includes(k)?'':'span-all')}><label htmlFor={'study-'+k}>{label}</label>{k==='assessment'?<select id={'study-'+k} className="select" value={editor[k]} onChange={e=>setEditor(v=>({...v,[k]:e.target.value}))}>{ASSESSMENTS.map(v=><option key={v}>{v}</option>)}</select>:['process','owner'].includes(k)?<input id={'study-'+k} className="input" value={editor[k]||''} onChange={e=>setEditor(v=>({...v,[k]:e.target.value}))}/>:<textarea id={'study-'+k} rows={2} className="textarea" value={editor[k]||''} onChange={e=>setEditor(v=>({...v,[k]:e.target.value}))}/>}</div>)}</div></Modal>}
    {review&&<Modal open title={review.action==='approve'?'Approve study':'Return for correction'} onClose={()=>!busy&&setReview(null)} footer={<><button className="btn btn-secondary" onClick={()=>setReview(null)} disabled={busy}>Cancel</button><button className="btn btn-primary" disabled={busy||!note.trim()} onClick={()=>act({id:review.s.id,revision:review.s.revision,action:review.action,note})}>Confirm</button></>}><div className="field"><label htmlFor="study-note">Review remarks</label><textarea id="study-note" className="textarea" value={note} onChange={e=>setNote(e.target.value)}/></div></Modal>}
  </div>
}

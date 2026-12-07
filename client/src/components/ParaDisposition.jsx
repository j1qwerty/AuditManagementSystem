import {hasWorkflowAuthority} from '../lib/permissions.js'
import WordRecordButton from './WordRecordButton.jsx'
import {disposalWord} from '../lib/supportingDocuments.js'
import {useState} from 'react'
import {useData} from '../context/DataContext'
import {dispositionCommand} from '../lib/dispositionRules.js'
export default function ParaDisposition({id}){
 const {data,currentUser,can,guardedRecord,toast}=useData()
 const f=data.findings.find(x=>x.id===id),[reason,setReason]=useState(''),[reference,setReference]=useState(''),[choice,setChoice]=useState(''),[busy,setBusy]=useState(false)
 if(!f||!f.issuedAt||f.lifecycleVersion!==1)return null
 const p=data.paraDispositionOptions?.find(x=>x.id===id),choices=p?.choices||[],selected=choices.find(c=>c.meetingId+':'+c.minutesVersion===choice)
 const reviewed=hasWorkflowAuthority(currentUser)&&currentUser.role!=='coordinator'
 const send=async(action,extra={})=>{
  setBusy(true)
  try{await guardedRecord('findings',id,['audits','departments','reports','committees','committeeMeetings'],(old,rows,write,actor)=>dispositionCommand(old,{action,revision:f.revision||0,reason,reference,...extra},rows,actor),{logAction:'Official para '+action,logDetail:f.officialNumber,logRemarks:reason});setReason('');setReference('');setChoice('');toast('Official para action recorded.')}catch(e){toast(e.message,'error')}finally{setBusy(false)}
 }
 const open=!['Disposed','Resolved','Closed'].includes(f.status),a=f.disposalAuthority,rr=f.reopenRequest
 const able=reviewed&&((open&&(can('para.dispose')||can('para.authority.approve')))||(f.status==='Disposed'&&(can('para.reopen.request')||can('para.reopen.approve'))))
 return <div className="card para-panel"><div className="para-panel-head"><h4>Official disposal and reopening</h4><span className={'badge '+(open?'purple':'success')}>{f.status}</span></div><div className="para-panel-body"><p className="small muted">Compliance: {f.complianceStatus||'Pending'}</p>
 {(f.dispositionHistory||[]).map((h,i)=><p className="para-record small" key={i}>{h.type} · {h.at} · {h.authority?.committeeName||h.authority?.reference||h.reference} · {h.reason}</p>)}
 {reviewed&&(f.dispositionHistory||[]).some(x=>['Disposed','Reopened'].includes(x.type))&&<WordRecordButton title={(f.officialNumber||f.id)+' disposition history'} blocks={()=>disposalWord(f)} label="Disposition Word (.docx)"/>}
 {able&&<><p className="small muted">{p?.blocker||'Disposal requires independent compliance verification, cleared recovery and documented authority.'}</p>
 <div className="para-form"><label className="field">Reason<textarea className="textarea" aria-label="Disposal or reopening reason" value={reason} onChange={e=>setReason(e.target.value)}/></label>
 <label className="field">Official reference<input className="input" aria-label="Disposal official reference" value={reference} onChange={e=>setReference(e.target.value)}/></label></div><div className="para-actions">
 {open&&can('para.dispose')&&<><label className="field">Confirmed committee decision<select className="input" aria-label="Confirmed committee decision" value={choice} onChange={e=>setChoice(e.target.value)}><option value="">Select decision</option>{choices.map(c=><option key={c.meetingId+':'+c.minutesVersion} value={c.meetingId+':'+c.minutesVersion}>{c.committeeName} · minutes v{c.minutesVersion} · {c.reference}</option>)}</select></label><button className="btn btn-success btn-sm" disabled={busy||!reason.trim()||!selected||!!p?.blocker} onClick={()=>send('dispose',{authority:'committee',meetingId:selected.meetingId,minutesVersion:selected.minutesVersion})}>Dispose by committee decision</button>{a?.state!=='Pending'&&<button className="btn btn-soft btn-sm" disabled={busy||!reason.trim()||!reference.trim()||!!p?.blocker} onClick={()=>send('requestAuthority')}>Request separate legal authority</button>}{a?.state==='Approved'&&<button className="btn btn-success btn-sm" disabled={busy||!reason.trim()||!!p?.blocker} onClick={()=>send('dispose',{authority:'legal'})}>Dispose by approved legal authority</button>}</>}
 {open&&a?.state==='Pending'&&can('para.authority.approve')&&a.by!==currentUser.id&&<><button className="btn btn-success btn-sm" disabled={busy||!reason.trim()||!reference.trim()} onClick={()=>send('approveAuthority')}>Approve legal authority</button><button className="btn btn-danger-soft btn-sm" disabled={busy||!reason.trim()||!reference.trim()} onClick={()=>send('rejectAuthority')}>Reject legal authority</button></>}
 {f.status==='Disposed'&&can('para.reopen.request')&&rr?.state!=='Pending'&&<button className="btn btn-soft btn-sm" disabled={busy||!reason.trim()||!reference.trim()} onClick={()=>send('requestReopen')}>Request reopening</button>}
 {f.status==='Disposed'&&rr?.state==='Pending'&&can('para.reopen.approve')&&rr.by!==currentUser.id&&<><button className="btn btn-success btn-sm" disabled={busy||!reason.trim()||!reference.trim()} onClick={()=>send('approveReopen')}>Approve reopening</button><button className="btn btn-danger-soft btn-sm" disabled={busy||!reason.trim()||!reference.trim()} onClick={()=>send('rejectReopen')}>Reject reopening</button></>}
 </div>{a&&<p className="small">Legal authority: {a.state} · {a.reference}</p>}{rr&&<p className="small">Reopening: {rr.state} · {rr.reference}</p>}</>}
 </div></div>
}

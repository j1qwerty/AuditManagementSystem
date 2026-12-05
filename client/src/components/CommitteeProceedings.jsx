import {useState} from 'react'
import {useData} from '../context/DataContext'
import {Modal,Badge} from './ui'
import {committeeProceedingCommand,DECISIONS,latestAgenda,latestConfirmedMinutes} from '../lib/committeeProceedings.js'
import {exportXLSX,printDocument,tableHTML,escapeHtml} from '../lib/exporters.js'
import {indiaDay} from '../lib/appointmentRules.js'
const stores=['committees','committeeMeetings','audits','departments','findings','reports']
function Field({name,value,onChange,type='text'}){return <label className="field"><span>{name}</span><input className="input" aria-label={name} type={type} value={value||''} onChange={e=>onChange(e.target.value)}/></label>}
const labels={addCase:'Add agenda case',removeCase:'Remove case',publish:'Publish agenda',attendance:'Record attendance',decide:'Record case decision',submitMinutes:'Submit minutes',confirmMinutes:'Confirm minutes',returnMinutes:'Return minutes',amendMinutes:'Correct confirmed minutes'}
export default function CommitteeProceedings({meeting:m,committee:c,member}){
 const {data,guardedRecord,readCommitteeMeeting,toast}=useData()
 const [form,setForm]=useState(null),[busy,setBusy]=useState(false)
 if(!member)return null
 const phase=m.phase||'Draft agenda',secretary=member.seat==='secretary',chair=member.seat==='chair',agenda=latestAgenda(m),minutes=m.minutesVersions||[],latest=minutes.at(-1)
 const candidates=(data.committeeCandidates||[]).filter(x=>x.committeeId===c.id&&!agenda?.cases.some(a=>a.id===x.id))
 const open=(action,extra={})=>setForm({action,revision:m.revision,reason:'',recommendation:'',findingId:'',decision:'Defer',owner:'',dueDate:indiaDay(),voteReference:'',attendance:(m.attendance||[]).map(x=>x.userId),recused:[],offlineReference:m.offlineReference||'',...extra})
 const patch=(key,value)=>setForm(f=>({...f,[key]:value}))
 const save=async()=>{setBusy(true);try{await guardedRecord('committeeMeetings',m.id,stores,(old,rows,write,actor)=>committeeProceedingCommand(old,rows.committees.find(x=>x.id===old?.committeeId),form,rows,actor),{logAction:'Committee '+form.action,logRemarks:form.reason});setForm(null);toast('Committee proceedings updated')}catch(e){toast(e.message,'error')}finally{setBusy(false)}}
 const exportPacket=async(kind,format,version)=>{try{const live=await readCommitteeMeeting(m.id),record=(kind==='agenda'?live.agendaVersions:live.minutesVersions)?.find(v=>v.version===version);if(!record)throw Error('This packet is no longer available in your current appointment.')
 const heads=['Para','Part','Title','Issued report','Recommendation','Verified recovery (paise)','Outstanding (paise)','Decision','Reason','Owner','Due date','Reply history','Frozen evidence references']
 const rows=record.cases.map(x=>{const d=record.decisions?.find(y=>y.findingId===x.id);return [x.officialNumber,x.part,x.title,x.dispatchReference+' v'+x.reportVersion,x.recommendation,x.recovery.verified,x.recovery.balance??'Unassessed',d?.decision||'',d?.reason||'',d?.owner||'',d?.dueDate||'',x.replies.map(v=>v.version+': '+v.state+' '+(v.text||'')).join('\n'),x.evidence.map(v=>v.name+' v'+v.version+' '+(v.sha256||'Hash unavailable')).join('\n')]})
 const title=c.name+' '+kind+' v'+record.version+' · '+(record.confirmedAt?'Confirmed':record.publishedAt?'Published':'Draft')
 if(format==='xlsx')exportXLSX('committee-'+m.id+'-'+kind+'-v'+record.version,rows,heads,kind)
 else printDocument(title,'<h1>'+escapeHtml(title)+'</h1><p>'+escapeHtml(record.confirmationReference||record.publicationReference||record.reference||'Draft only')+'</p>'+tableHTML(heads,rows))
 }catch(e){toast(e.message,'error')}}
 const buttons=<div className="flex" style={{flexWrap:'wrap',gap:6}}>
 {secretary&&['Draft agenda','Agenda published'].includes(phase)&&<button className="btn btn-secondary btn-sm" disabled={!candidates.length} onClick={()=>open('addCase')}>Add agenda case</button>}
 {secretary&&phase==='Draft agenda'&&agenda?.cases.length>0&&<button className="btn btn-primary btn-sm" onClick={()=>open('publish')}>Publish agenda</button>}
 {secretary&&['Agenda published','Proceedings'].includes(phase)&&<button className="btn btn-secondary btn-sm" onClick={()=>open('attendance')}>Record attendance</button>}
 {secretary&&phase==='Proceedings'&&<button className="btn btn-primary btn-sm" onClick={()=>open('submitMinutes')}>Submit minutes</button>}
 {chair&&phase==='Minutes review'&&<><button className="btn btn-primary btn-sm" onClick={()=>open('confirmMinutes')}>Confirm minutes</button><button className="btn btn-secondary btn-sm" onClick={()=>open('returnMinutes')}>Return minutes</button></>}
 {secretary&&phase==='Minutes confirmed'&&<button className="btn btn-secondary btn-sm" onClick={()=>open('amendMinutes')}>Correct confirmed minutes</button>}
 </div>
 return <section className="mt-2"><div className="flex-between"><h4>Agenda and proceedings</h4><Badge>{phase}</Badge></div>{buttons}
 {agenda&&<div className="mt-2"><p className="small">Agenda v{agenda.version} · {agenda.publishedAt?'Published':'Draft'} · {agenda.cases.length} case(s)</p>
 {agenda.cases.map(x=>{const d=(m.decisions||[]).find(y=>y.findingId===x.id)||latest?.decisions?.find(y=>y.findingId===x.id);return <div className="card card-pad mb-2" key={x.id}><b>{x.officialNumber} · {x.part} · {x.title}</b><p className="small">{x.dispatchReference} · Report v{x.reportVersion} · {x.replies.length} submitted reply version(s) · {x.evidence.length} frozen office-shareable evidence reference(s)</p><p>{x.description}</p><p>Recommendation: {x.recommendation}</p><p className="small">Verified recovery ₹{(x.recovery.verified/100).toFixed(2)} · Balance {x.recovery.balance==null?'Unassessed':'₹'+(x.recovery.balance/100).toFixed(2)}</p>
 {x.replies.map(v=><p key={v.version} className="small">Reply v{v.version} · {v.state} · {v.reference} · {v.text||v.reviewReason}</p>)}
 {x.evidence.map((v,i)=><p key={i} className="small">{v.name} v{v.version} · {v.reference} · {v.sha256||'Hash unavailable'}</p>)}
 {d&&<p><b>{d.decision}</b> · {d.reason} · {d.owner} · {d.dueDate}</p>}
 {secretary&&['Draft agenda','Agenda published'].includes(phase)&&<button className="btn btn-secondary btn-sm" onClick={()=>open('removeCase',{findingId:x.id})}>Remove case</button>}
 {secretary&&phase==='Proceedings'&&<button className="btn btn-secondary btn-sm" onClick={()=>open('decide',{findingId:x.id,...(d?{decision:d.decision,reason:d.reason,owner:d.owner,dueDate:d.dueDate,voteReference:d.voteReference,recused:d.recused}: {})})}>Record case decision</button>}
 </div>})}</div>}
 <div className="small muted">Attendance: {(m.attendance||[]).map(a=>c.members.find(x=>x.userId===a.userId)?.name||a.userId).join(', ')||'Not recorded'}</div>
 {(m.agendaVersions||[]).map(v=><div className="flex-between mt-2" key={v.version}><span className="small">Agenda v{v.version} · {v.publishedAt?'Published':'Draft'}</span><div><button className="btn btn-secondary btn-sm" onClick={()=>exportPacket('agenda','pdf',v.version)}>PDF</button> <button className="btn btn-secondary btn-sm" onClick={()=>exportPacket('agenda','xlsx',v.version)}>Excel</button></div></div>)}
 {minutes.map(v=><div key={v.version} className="card card-pad mt-2"><div className="flex-between"><b>Minutes v{v.version} · {v.confirmedAt?'Confirmed':v.returnedAt?'Returned':'Draft'}</b><div><button className="btn btn-secondary btn-sm" onClick={()=>exportPacket('minutes','pdf',v.version)}>PDF</button> <button className="btn btn-secondary btn-sm" onClick={()=>exportPacket('minutes','xlsx',v.version)}>Excel</button></div></div><p className="small">{v.reference} · {v.confirmationReference||v.returnReason||'Not confirmed'} {v.correctionReason?' · Correction: '+v.correctionReason:''}</p>{v.decisions.map(d=><p key={d.findingId} className="small">{v.cases.find(x=>x.id===d.findingId)?.officialNumber} · {d.decision} · {d.reason} · {d.owner} · {d.dueDate}</p>)}</div>)}
 {form&&<Modal open title={labels[form.action]} onClose={()=>setForm(null)} footer={<button className="btn btn-primary" disabled={busy} onClick={save}>Save proceedings</button>}>
 {form.action==='addCase'&&<><label className="field"><span>Issued para</span><select className="select" aria-label="Issued para" value={form.findingId} onChange={e=>patch('findingId',e.target.value)}><option value="">Choose para</option>{candidates.map(x=><option key={x.id} value={x.id}>{x.officialNumber} · {x.title}</option>)}</select></label><Field name="Reviewer recommendation" value={form.recommendation} onChange={v=>patch('recommendation',v)}/></>}
 {form.action==='attendance'&&<><p>Record attendance of invited members. A primary and their alternate cannot both count.</p>{m.invited.map(x=><label key={x.userId} className="field"><span><input type="checkbox" checked={form.attendance.includes(x.userId)} onChange={e=>patch('attendance',e.target.checked?[...form.attendance,x.userId]:form.attendance.filter(id=>id!==x.userId))}/> {c.members.find(a=>a.userId===x.userId)?.name||x.userId}</span></label>)}<Field name="Offline proceedings reference (if applicable)" value={form.offlineReference} onChange={v=>patch('offlineReference',v)}/></>}
 {form.action==='decide'&&<><label className="field"><span>Decision</span><select className="select" aria-label="Decision" value={form.decision} onChange={e=>patch('decision',e.target.value)}>{DECISIONS.filter(v=>c.kind!=='state'||v!=='Dispose').map(v=><option key={v}>{v}</option>)}</select></label><Field name="Action owner" value={form.owner} onChange={v=>patch('owner',v)}/><Field name="Action due date" type="date" value={form.dueDate} onChange={v=>patch('dueDate',v)}/><Field name="Recorded voting outcome / reference" value={form.voteReference} onChange={v=>patch('voteReference',v)}/><p>Case-specific recusals</p>{(m.attendance||[]).map(x=><label className="field" key={x.userId}><span><input type="checkbox" checked={form.recused.includes(x.userId)} onChange={e=>patch('recused',e.target.checked?[...form.recused,x.userId]:form.recused.filter(id=>id!==x.userId))}/> {c.members.find(a=>a.userId===x.userId)?.name||x.userId}</span></label>)}</>}
 {form.action!=='attendance'&&<Field name="Reason / official reference" value={form.reason} onChange={v=>patch('reason',v)}/>}
 </Modal>}
 </section>
}

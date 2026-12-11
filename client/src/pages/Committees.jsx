import { cloneElement, useState, useEffect } from 'react'
import { useData } from '../context/DataContext'
import { PageHead, Badge, Empty, Modal, StatCard, KV, SectionTitle, Avatar, DataTable, ViewSwitch, useLocalState } from '../components/ui'
import { navigate, getQuery, useRoute } from '../lib/router'
import CommitteeProceedings from '../components/CommitteeProceedings.jsx'
import { uid } from '../lib/utils'
import { indiaDay } from '../lib/appointmentRules.js'
import { COMMITTEE_KINDS, CADENCES, committeeMemberEligible, currentCommitteeMember, committeePolicyReady, constituteCommittee, scheduleCommitteeMeeting, discloseCommitteeConflict } from '../lib/committeeRules.js'

const stores=['committees','committeeMeetings','departments','users','rolePermissions','notifications']
const initial=()=>({name:'',kind:'ordinary',departmentId:'',orderRef:'',startDate:indiaDay(),endDate:'',cadence:'Monthly',policyRef:'',quorum:'',recusalPolicy:'',votingPolicy:'',members:[]})
function Field({label,children}){return <label className="field"><span>{label}</span>{cloneElement(children,{'aria-label':label})}</label>}
function Input({value,onChange,type='text',...props}){return <input {...props} className="input" type={type} value={value} onChange={e=>onChange(e.target.value)}/>}
export function CommitteeCalendar({committees=[],meetings=[],year,month}){
 const visible=meetings.filter(m=>{const [y,n]=m.date.split('-').map(Number);return month==null?(n>=4?y:y-1)===year:y===year&&n===month+1}).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time))
 if(!visible.length)return null
 return <section className="card card-pad mb-2"><h3>Committee meetings</h3>{visible.map(m=><div key={m.id} className="flex-between mb-2"><span>{m.date} · {m.time} · {committees.find(c=>c.id===m.committeeId)?.name} · {m.venue}</span><button className="btn btn-secondary btn-sm" onClick={()=>navigate('/committees?meeting='+encodeURIComponent(m.id))}>View meeting</button></div>)}</section>
}
export default function Committees(){
 const {data,currentUser,can,guardedRecord,toast}=useData()
 const [form,setForm]=useState(null),[meeting,setMeeting]=useState(null),[conflict,setConflict]=useState(null),[busy,setBusy]=useState(false),[kind,setKind]=useState('all'),[q,setQ]=useState(''),[detailId,setDetailId]=useState(null),[phase,setPhase]=useState('all')
 const [view,setView]=useLocalState('ams_committees_view','cards'),[expanded,setExpanded]=useState(null)
 const route=useRoute(),requested=getQuery().get('meeting'),detail=data.committees.find(x=>x.id===detailId)
 const visibleMeetings=m=>phase==='all'||(phase==='pending'?m.phase!=='Minutes confirmed':m.phase==='Minutes confirmed')
 const filtered=data.committees.filter(c=>(kind==='all'||c.kind===kind)&&(!q.trim()||[c.name,c.orderRef,COMMITTEE_KINDS[c.kind],data.departments.find(d=>d.id===c.departmentId)?.name].some(v=>String(v||'').toLowerCase().includes(q.trim().toLowerCase())))&&(phase==='all'||data.committeeMeetings.some(m=>m.committeeId===c.id&&visibleMeetings(m))))
 useEffect(()=>{if(requested){setKind('all');setQ('');setPhase('all');const mc=data.committees.find(c=>data.committeeMeetings.some(m=>m.id===requested&&m.committeeId===c.id));if(view!=='table'&&mc)setExpanded(mc.id);requestAnimationFrame(()=>document.getElementById('meeting-'+requested)?.scrollIntoView({block:'nearest'}))}},[route,requested])
 const patch=(k,v)=>setForm(f=>({...f,[k]:v,...(k==='kind'?{departmentId:'',members:[],cadence:v==='ordinary'?'Monthly':v==='serious'?'Quarterly':'As approved'}:k==='departmentId'||k==='startDate'?{members:[]}: {})}))
 const eligible=form?data.users.flatMap(u=>(u.appointments||[]).filter(a=>committeeMemberEligible({userId:u.id,appointmentId:a.id},form,data,Date.parse(form.startDate+'T12:00:00+05:30'))).map(a=>({userId:u.id,appointmentId:a.id,label:u.name+' · '+a.sourceOrderRef}))):[]
 const run=async(fn,close)=>{setBusy(true);try{await fn();close();toast('Committee register updated')}catch(e){toast(e.message,'error')}finally{setBusy(false)}}
 const save=()=>run(()=>{const id=uid('committee');return guardedRecord('committees',id,stores,(old,rows,write,actor)=>constituteCommittee({...form,id},rows,actor),{logAction:'Registered committee constitution',logDetail:form.name})},()=>setForm(null))
 const schedule=()=>run(()=>{const id=uid('meeting');return guardedRecord('committeeMeetings',id,stores,(old,rows,write,actor)=>{
 const c=rows.committees.find(x=>x.id===meeting.committeeId)
 const next=scheduleCommitteeMeeting({...meeting,id},c,rows,actor)
 for(const m of next.invited)if(m.userId!==actor.id)write('notifications',{id:id+':'+m.userId,userId:m.userId,type:'Committee',title:'Committee meeting invitation',body:c.name+' · '+next.date+' '+next.time,link:'/committees',timestamp:new Date().toISOString(),readBy:[]})
 return next
 },{logAction:'Scheduled committee meeting',refreshStores:['notifications']})},()=>setMeeting(null))
 const disclose=()=>run(()=>guardedRecord('committeeMeetings',conflict.id,stores,(old,rows,write,actor)=>discloseCommitteeConflict(old,rows.committees.find(c=>c.id===old?.committeeId),conflict,rows,actor),{logAction:'Disclosed committee conflict'}),()=>setConflict(null))
 const deptOf=c=>data.departments.find(d=>d.id===c.departmentId)?.name||(c.kind==='state'?'Uttar Pradesh':c.departmentId)
 const meetingsOf=c=>data.committeeMeetings.filter(m=>m.committeeId===c.id&&visibleMeetings(m)).sort((a,b)=>Number(b.id===requested)-Number(a.id===requested)||a.date.localeCompare(b.date))
 const meetingRows=(c,member)=>meetingsOf(c).map(m=><div className="card card-pad mb-2 committee-meeting" id={'meeting-'+m.id} key={m.id}><div className="flex-between wrap"><b>{m.date} · {m.time} · {m.venue}</b><Badge>{m.status}</Badge></div><p className="small">{m.period} · {m.invited.length} local invitations · {m.orderRef}</p>{m.conflicts.map((x,i)=><p className="small" key={i}>{data.users.find(u=>u.id===x.userId)?.name||x.userId}: {x.reason}</p>)}{member&&m.status==='Scheduled'&&<button className="btn btn-secondary btn-sm" onClick={()=>setConflict({id:m.id,revision:m.revision,reason:''})}>Disclose conflict</button>}<CommitteeProceedings meeting={m} committee={c} member={member}/></div>)
 return <div><PageHead title="Audit Committees" sub="Documented constitution, named appointments and meeting calendar. Local prototype only." actions={<div className="flex wrap" style={{gap:8}}>
  <ViewSwitch value={view} onChange={v=>{setView(v);setExpanded(null)}} ariaLabel="Committees layout" options={[
    {value:'cards',label:'Compact card view',glyph:'▦',title:'Compact card view'},
    {value:'wide',label:'Wide card view',glyph:'▭',title:'Wide card view'},
    {value:'table',label:'Table view',glyph:'☰',title:'Table view'}
  ]}/>
  {can('committee.constitute')&&<button className="btn btn-primary" onClick={()=>setForm(initial())}>+ Register committee</button>}
 </div>}/>
 <div className="grid grid-4 mb-3"><StatCard label="Committees" value={data.committees.length} strip="#8b53ac" onClick={()=>{setKind('all');setQ('');setPhase('all')}}/><StatCard label="Ordinary / serious" value={data.committees.filter(c=>c.kind==='ordinary'||c.kind==='serious').length} strip="#0488fb" foot="department committees"/><StatCard label="Pending proceedings" value={data.committeeMeetings.filter(m=>m.phase!=='Minutes confirmed').length} strip="#d97706" onClick={()=>{setKind('all');setQ('');setPhase('pending')}}/><StatCard label="Confirmed minutes" value={data.committeeMeetings.filter(m=>m.phase==='Minutes confirmed').length} strip="#0f9d6e" onClick={()=>{setKind('all');setQ('');setPhase('confirmed')}}/></div>
 <div className="card card-pad mb-3"><div className="grid grid-3"><label className="field">Search committees<input className="input" value={q} onChange={e=>setQ(e.target.value)} placeholder="Committee, department or order"/></label><label className="field">Committee type<select className="select" value={kind} onChange={e=>setKind(e.target.value)}><option value="all">All committee types</option>{Object.entries(COMMITTEE_KINDS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label className="field">Meeting phase<select className="select" value={phase} onChange={e=>setPhase(e.target.value)}><option value="all">All meeting phases</option><option value="pending">Pending proceedings</option><option value="confirmed">Confirmed minutes</option></select></label></div><div className="flex-between wrap mt-2"><span className="small muted">{filtered.length} matching committees</span><button className="btn btn-secondary btn-sm" onClick={()=>{setKind('all');setQ('');setPhase('all')}}>Reset filters</button></div></div>
 <p className="small muted">Committee participation requires an explicit role permission, a current reviewed appointment and named membership. A missing quorum, recusal or voting policy prevents binding decisions. Invitations are local to this browser workspace.</p>
 {!data.committees.length&&<Empty title="No committees available" sub="No constitution is registered or your current appointment is not a named member."/>}
 {data.committees.length>0&&!filtered.length&&<Empty title="No matching committees" sub="Clear the search or filters to see the register."/>}

 {/* ---------------- compact card grid ---------------- */}
 {view==='cards'&&filtered.length>0&&<div className="committee-card-grid">{filtered.map(c=>{const member=currentCommitteeMember(c,currentUser,data),ms=meetingsOf(c),pending=ms.filter(m=>m.phase!=='Minutes confirmed').length
  return <section key={c.id} className="card committee-card"><div className="committee-card-head"><div className="committee-card-title"><h3 title={c.name}>{c.name}</h3><span className="muted tiny">{COMMITTEE_KINDS[c.kind]}</span></div><Badge kind={committeePolicyReady(c)?'success':'warning'}>{committeePolicyReady(c)?'Policy recorded':'Policy pending'}</Badge></div>
  <p className="small muted committee-card-sub">{deptOf(c)} · {c.orderRef}</p>
  <div className="committee-card-meta">
   <span className="committee-meta-item"><span className="muted tiny">Cadence</span><b>{c.cadence}</b></span>
   <span className="committee-meta-item"><span className="muted tiny">Members</span><b>{c.members.length}</b></span>
   <span className="committee-meta-item"><span className="muted tiny">Quorum</span><b>{c.quorum??'Pending'}</b></span>
   <span className="committee-meta-item"><span className="muted tiny">Meetings</span><b>{ms.length}{pending?` · ${pending} pending`:''}</b></span>
  </div>
  <div className="committee-card-members">{c.members.filter(m=>m.seat==='chair'||m.seat==='secretary').map(m=><div className="flex" style={{gap:7,alignItems:'center'}} key={m.userId}><Avatar name={data.users.find(u=>u.id===m.userId)?.name||m.name||m.userId} sm/><div><div className="small bold">{data.users.find(u=>u.id===m.userId)?.name||m.name||m.userId}</div><span className="muted tiny">{m.seat==='chair'?'Chair':'Secretary'}</span></div></div>)}</div>
  <div className="committee-card-actions">
   <button className="btn btn-secondary btn-sm" onClick={()=>setDetailId(c.id)}>View constitution</button>
   {ms.length>0&&<button className="btn btn-secondary btn-sm" aria-expanded={expanded===c.id} onClick={()=>setExpanded(expanded===c.id?null:c.id)}>{expanded===c.id?'Hide meetings':`Meetings (${ms.length})`}</button>}
   {member?.seat==='secretary'&&<button className="btn btn-primary btn-sm" onClick={()=>setMeeting({committeeId:c.id,date:indiaDay(),time:'11:00',venue:''})}>+ Schedule</button>}
  </div>
  {expanded===c.id&&<div className="committee-card-meetings">{ms.length?meetingRows(c,member):<Empty icon="🗓" title="No meetings recorded" sub="Scheduled meetings appear here with proceedings."/>}</div>}
 </section>})}</div>}

 {/* ---------------- wide card view (full sections) ---------------- */}
 {view==='wide'&&filtered.map(c=>{const member=currentCommitteeMember(c,currentUser,data);return <section key={c.id} className="card card-pad mb-3"><div className="flex-between wrap"><h3>{c.name}</h3><div className="flex wrap" style={{gap:8}}><button className="btn btn-secondary btn-sm" onClick={()=>setDetailId(c.id)}>View constitution</button><Badge kind={committeePolicyReady(c)?'success':'warning'}>{committeePolicyReady(c)?'Policy recorded':'Decision policy pending'}</Badge></div></div>
 <p>{COMMITTEE_KINDS[c.kind]} · {deptOf(c)} · {c.orderRef}</p><p className="small muted">{c.startDate} to {c.endDate||'Open end'} · {c.cadence} · Quorum: {c.quorum??'Pending'} · Policy: {c.policyRef||'Pending'}</p>
 <div className="committee-members mb-3"><span className="tag">{c.members.length} named members</span>{c.members.filter(m=>m.seat==='chair'||m.seat==='secretary').map(m=><div className="flex" style={{gap:7,alignItems:'center'}} key={m.userId}><Avatar name={data.users.find(u=>u.id===m.userId)?.name||m.name||m.userId} sm/><div><div className="small bold">{data.users.find(u=>u.id===m.userId)?.name||m.name||m.userId}</div><span className="muted tiny">{m.seat==='chair'?'Chair':'Secretary'}</span></div></div>)}</div>
 <div className="flex-between"><h4>Meetings</h4>{member?.seat==='secretary'&&<button className="btn btn-secondary" onClick={()=>setMeeting({committeeId:c.id,date:indiaDay(),time:'11:00',venue:''})}>+ Schedule meeting</button>}</div>
 {meetingRows(c,member)}</section>})}

 {/* ---------------- table view ---------------- */}
 {view==='table'&&filtered.length>0&&<DataTable rows={filtered.map(c=>({...c,_members:c.members.length,_meetings:meetingsOf(c).length,_pending:meetingsOf(c).filter(m=>m.phase!=='Minutes confirmed').length}))} columns={[
  {key:'name',label:'Committee',sortable:true,render:c=><div style={{maxWidth:260}}><div className="cell-strong ellipsis" title={c.name}>{c.name}</div><div className="cell-sub ellipsis">{c.orderRef}</div></div>},
  {key:'kind',label:'Type',sortable:true,render:c=><span className="tag">{COMMITTEE_KINDS[c.kind]}</span>},
  {key:'departmentId',label:'Department',sortable:true,sort:c=>deptOf(c),render:c=><span className="small">{deptOf(c)}</span>},
  {key:'cadence',label:'Cadence',sortable:true,render:c=><span className="small">{c.cadence}</span>},
  {key:'_members',label:'Members',num:true,sortable:true,render:c=>c.members.length},
  {key:'_meetings',label:'Meetings',num:true,sortable:true,render:c=><span className="small">{c._meetings}{c._pending?` · ${c._pending} pending`:''}</span>},
  {key:'_policy',label:'Policy',sortable:true,sort:c=>committeePolicyReady(c)?1:0,render:c=><Badge kind={committeePolicyReady(c)?'success':'warning'}>{committeePolicyReady(c)?'Recorded':'Pending'}</Badge>},
  {key:'__actions',label:'',render:c=><div className="row-actions"><button className="btn-icon" title="View constitution" onClick={()=>setDetailId(c.id)}>👁</button>{(()=>{const member=currentCommitteeMember(c,currentUser,data);return member?.seat==='secretary'&&<button className="btn-icon" title="Schedule meeting" onClick={()=>setMeeting({committeeId:c.id,date:indiaDay(),time:'11:00',venue:''})}>📅</button>})()}</div>}
 ]} csvName="committees" searchKeys={['name','orderRef']} searchPlaceholder="Search committees…" emptyTitle="No committees"/>}

 {detail&&<Modal open size="lg" title="Committee constitution" sub={detail.name} onClose={()=>setDetailId(null)}><KV rows={ [['Committee type',COMMITTEE_KINDS[detail.kind]],['Department',data.departments.find(d=>d.id===detail.departmentId)?.name||'State oversight'],['Constitution order',detail.orderRef],['Effective from',detail.startDate],['Effective through',detail.endDate||'Open end'],['Cadence',detail.cadence],['Policy order',detail.policyRef],['Quorum',detail.quorum],['Recusal policy',detail.recusalPolicy],['Voting policy',detail.votingPolicy]] }/><SectionTitle>Named members and appointments</SectionTitle><div className="table-scroll"><table className="table"><thead><tr><th>Member</th><th>Seat</th><th>Appointment</th><th>Alternate for</th></tr></thead><tbody>{detail.members.map(m=><tr key={m.userId}><td>{data.users.find(u=>u.id===m.userId)?.name||m.name||m.userId}</td><td>{m.seat}</td><td>{m.appointmentId}</td><td>{m.alternateFor?(data.users.find(u=>u.id===m.alternateFor)?.name||m.alternateFor):'—'}</td></tr>)}</tbody></table></div></Modal>}
 {form&&<Modal open title="Register committee constitution" size="lg" onClose={()=>setForm(null)} footer={<button className="btn btn-primary" disabled={busy} onClick={save}>Register constitution</button>}>
 <div className="grid grid-2">
 <Field label="Committee name"><Input value={form.name} onChange={v=>patch('name',v)}/></Field>
 <Field label="Committee kind"><select className="select" value={form.kind} onChange={e=>patch('kind',e.target.value)}>{Object.entries(COMMITTEE_KINDS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></Field>
 {form.kind!=='state'&&<Field label="Department"><select className="select" value={form.departmentId} onChange={e=>patch('departmentId',e.target.value)}><option value="">Select department</option>{data.departments.filter(d=>d.status==='Active').map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>}
 <Field label="Constitution order reference"><Input value={form.orderRef} onChange={v=>patch('orderRef',v)}/></Field>
 <Field label="Effective from"><Input type="date" value={form.startDate} onChange={v=>patch('startDate',v)}/></Field><Field label="Effective through (optional)"><Input type="date" value={form.endDate} onChange={v=>patch('endDate',v)}/></Field>
 <Field label="Cadence (confirm against order)"><select className="select" value={form.cadence} onChange={e=>patch('cadence',e.target.value)}>{CADENCES.map(v=><option key={v}>{v}</option>)}</select></Field>
 <Field label="Policy order reference"><Input value={form.policyRef} onChange={v=>patch('policyRef',v)}/></Field><Field label="Quorum (blank if unconfirmed)"><Input type="number" value={form.quorum} onChange={v=>patch('quorum',v)}/></Field>
 <Field label="Recusal policy"><Input value={form.recusalPolicy} onChange={v=>patch('recusalPolicy',v)}/></Field><Field label="Voting policy"><Input value={form.votingPolicy} onChange={v=>patch('votingPolicy',v)}/></Field>
 </div><h4>Members and alternates</h4><p className="small muted">Grant committee.participate in Roles & Permissions, then include it in each member's reviewed appointment. Only eligible appointments appear.</p>
 {eligible.map(m=>{const selected=form.members.find(x=>x.appointmentId===m.appointmentId);return <div key={m.appointmentId} className="card card-pad mb-2"><label><input type="checkbox" checked={!!selected} disabled={!selected&&form.members.some(x=>x.userId===m.userId)} onChange={e=>patch('members',e.target.checked?[...form.members,{...m,seat:'member'}]:form.members.filter(x=>x.appointmentId!==m.appointmentId))}/> {m.label}</label>{selected&&<><Field label={'Seat for '+m.label}><select className="select" value={selected.seat} onChange={e=>patch('members',form.members.map(x=>x.appointmentId===m.appointmentId?{...x,seat:e.target.value,alternateFor:null}:x))}>{['chair','secretary','member','alternate'].map(v=><option key={v}>{v}</option>)}</select></Field>{selected.seat==='alternate'&&<Field label="Alternate for"><select className="select" value={selected.alternateFor||''} onChange={e=>patch('members',form.members.map(x=>x.appointmentId===m.appointmentId?{...x,alternateFor:e.target.value}:x))}><option value="">Select primary member</option>{form.members.filter(x=>x.seat!=='alternate').map(x=><option key={x.userId} value={x.userId}>{x.label}</option>)}</select></Field>}</>}</div>})}
 </Modal>}
 {meeting&&<Modal open title="Schedule committee meeting" onClose={()=>setMeeting(null)} footer={<button className="btn btn-primary" disabled={busy} onClick={schedule}>Schedule and invite</button>}><Field label="Date"><Input type="date" value={meeting.date} onChange={v=>setMeeting(m=>({...m,date:v}))}/></Field><Field label="Time (IST)"><Input type="time" value={meeting.time} onChange={v=>setMeeting(m=>({...m,time:v}))}/></Field><Field label="Venue"><Input value={meeting.venue} onChange={v=>setMeeting(m=>({...m,venue:v}))}/></Field></Modal>}
 {conflict&&<Modal open title="Disclose conflict" onClose={()=>setConflict(null)} footer={<button className="btn btn-primary" disabled={busy} onClick={disclose}>Record disclosure</button>}><Field label="Conflict and recusal reason"><textarea className="textarea" value={conflict.reason} onChange={e=>setConflict(c=>({...c,reason:e.target.value}))}/></Field></Modal>}
 </div>
}

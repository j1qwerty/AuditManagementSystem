import {useEffect,useState} from 'react'
import {useData} from '../context/DataContext'
import {PageHead,Modal,UserPicker,Tabs,Empty} from '../components/ui'
import {canBroadcast,noticeAuthority,NOTICE_PRIORITIES,sortNoticesNewest} from '../lib/noticeRules'
import {navigate} from '../lib/router'
import {uid,fmtDateTime} from '../lib/utils'
import {ROLES} from '../lib/permissions'
import {BellIcon} from '@solar-icons/react/linear/bell'

export default function Notices({noticeId}){
  const {data,currentUser,usersNamed,noticeMutation,toast}=useData()
  const [tab,setTab]=useState('all'),[q,setQ]=useState(''),[priority,setPriority]=useState('all'),[compose,setCompose]=useState(false),[cancel,setCancel]=useState(null),[busy,setBusy]=useState(false)
  const allowed=canBroadcast(currentUser,data.rolePermissions), canSchedule=noticeAuthority(currentUser,'schedule',data),canCancel=noticeAuthority(currentUser,'cancel',data)
  const eligible=data.noticeRecipientOptions||[]
  const notices=data.notices||[]
  const received=notices.filter(n=>n.status==='Sent'&&n.recipientIds.includes(currentUser.id))
  const managed=notices.filter(n=>n.senderId===currentUser.id||currentUser.role==='admin')
  const selected=notices.find(n=>n.id===noticeId)
  const unread=received.filter(n=>!(n.readBy||[]).includes(currentUser.id)).length
  useEffect(()=>{
    if(selected?.status==='Sent'&&selected.recipientIds.includes(currentUser.id)&&!(selected.readBy||[]).includes(currentUser.id)){
      noticeMutation(selected.id,'read').catch(e=>toast(e.message,'error'))
    }
  },[selected?.id,selected?.status,currentUser.id,noticeMutation])
  const lists={all:notices,received,sent:managed.filter(n=>n.status==='Sent'),scheduled:managed.filter(n=>n.status==='Scheduled'),cancelled:managed.filter(n=>n.status==='Cancelled')}
  const effectiveTab=allowed||['all','received'].includes(tab)?tab:'all'
  const rows=sortNoticesNewest((lists[effectiveTab]||[]).filter(n=>(priority==='all'||n.priority===priority)&&(!q.trim()||[n.title,n.body,n.senderName].some(t=>String(t||'').toLowerCase().includes(q.trim().toLowerCase())))))
  const closeDetail=()=>navigate('/notices')
  const cancelAction=async()=>{
    setBusy(true)
    try{await noticeMutation(cancel.id,'cancel',{revision:cancel.revision||0});setCancel(null);toast('Scheduled notice cancelled')}
    catch(e){toast(e.message,'error')}finally{setBusy(false)}
  }
  return <div>
    <PageHead title="Notices & Circulars" sub="Official announcements and broadcast messages" actions={allowed&&<button className="btn btn-primary" onClick={()=>setCompose(true)}><BellIcon size={16}/> New notice</button>}/>
    <Tabs tabs={[{key:'all',label:'All notices',count:lists.all.length},{key:'received',label:'Received',count:unread},...(allowed?[{key:'sent',label:'Sent',count:lists.sent.length},{key:'scheduled',label:'Scheduled',count:lists.scheduled.length},{key:'cancelled',label:'Cancelled',count:lists.cancelled.length}]:[])]} active={effectiveTab} onChange={setTab}/>
    <div className="flex wrap mb-3" style={{gap:8}}><input className="input" style={{maxWidth:320}} aria-label="Search notices" placeholder="Search notices…" value={q} onChange={e=>setQ(e.target.value)}/><select className="select" style={{width:'auto'}} aria-label="Priority" value={priority} onChange={e=>setPriority(e.target.value)}><option value="all">All priorities</option>{NOTICE_PRIORITIES.map(p=><option key={p}>{p}</option>)}</select></div>
    {!rows.length&&<Empty title="No notices" sub="Notices in this section will appear here."/>}
    <div className="flex-col" style={{gap:12}}>{rows.map(n=>{
      const isRecipient=n.status==='Sent'&&n.recipientIds.includes(currentUser.id)
      const isManaged=managed.some(item=>item.id===n.id)
      const unreadNotice=isRecipient&&!(n.readBy||[]).includes(currentUser.id)
      return <article key={n.id} className={'card card-pad notice-card '+(n.priority==='Urgent'?'urgent':'')}>
        <div className="flex-between wrap" style={{gap:8}}><div className="flex wrap" style={{gap:8}}><span className={'badge '+(n.priority==='Urgent'?'red':'amber')}>{n.priority}</span>{unreadNotice&&<span className="badge purple">Unread</span>}<span className="muted small">{n.status==='Sent'?fmtDateTime(n.sentAt):n.scheduledAt?fmtDateTime(n.scheduledAt):fmtDateTime(n.createdAt)}</span></div><span className="muted small">{n.status}</span></div>
        <h3 style={{margin:'10px 0 4px'}}>{n.title}</h3><div className="muted small">{n.senderName} · {ROLES[n.senderRole]?.label||n.senderRole}</div>
        <p className="notice-text notice-preview">{n.body}</p>{n.acknowledgmentRequired&&<div className="small muted">{(n.acknowledgedBy||[]).some(x=>x.userId===currentUser.id)?'Acknowledged':isRecipient?'Acknowledgment required':(n.acknowledgedBy||[]).length+' acknowledged'}</div>}
        <div className="flex-between wrap" style={{gap:8}}><span className="muted small">{isManaged&&n.recipientIds.length+' recipients'+(n.status==='Sent'?' · '+(n.readBy||[]).length+' opened':'')}</span><div className="flex wrap"><button className="btn btn-secondary btn-sm" onClick={()=>navigate('/notices/'+n.id)}>Read more</button>{n.status==='Scheduled'&&canCancel&&<button className="btn btn-ghost btn-sm" onClick={()=>setCancel(n)}>Cancel schedule</button>}{n.status==='Scheduled'&&canSchedule&&n.senderId===currentUser.id&&<button className="btn btn-secondary btn-sm" onClick={()=>setCompose({initial:n})}>Edit schedule</button>}</div></div>
      </article>
    })}</div>
    {noticeId&&<Modal open onClose={closeDetail} title={selected?.title||'Notice unavailable'} sub={selected?selected.senderName+' · '+(ROLES[selected.senderRole]?.label||selected.senderRole):'This notice is not available to your account.'} size="lg" footer={<button className="btn btn-secondary" onClick={closeDetail}>Close</button>}>
      {selected&&<><div className="flex wrap mb-2"><span className="badge amber">{selected.priority}</span><span className="muted small">{selected.status} · {fmtDateTime(selected.sentAt||selected.scheduledAt||selected.createdAt)}</span></div><div className="notice-text">{selected.body}</div>{selected.acknowledgmentRequired&&selected.recipientIds.includes(currentUser.id)&&<div className="mt-2">{(selected.acknowledgedBy||[]).some(x=>x.userId===currentUser.id)?'Acknowledged':<button className="btn btn-primary" onClick={()=>noticeMutation(selected.id,'acknowledge').then(()=>toast('Notice acknowledged')).catch(e=>toast(e.message,'error'))}>Acknowledge notice</button>}</div>}{selected.relatedNoticeId&&<p className="small">{selected.correctionKind} of <button className="btn btn-ghost btn-sm" onClick={()=>navigate('/notices/'+selected.relatedNoticeId)}>original notice</button></p>}{managed.some(n=>n.id===selected.id)&&<div className="card card-pad mt-3"><div className="bold small">Recipients ({selected.recipientIds.length})</div>{selected.recipientIds.map(id=><div key={id} className="flex-between small" style={{padding:'4px 0'}}><span>{usersNamed.find(u=>u.id===id)?.name||id}</span><span className="muted">{selected.status==='Sent'?((selected.readBy||[]).includes(id)?'Opened':'Not opened'):selected.status}</span></div>)}{(selected.excludedRecipients||[]).length>0&&<p className="muted small">Excluded at delivery: {selected.excludedRecipients.map(x=>x.id+' ('+x.reason+')').join(', ')}</p>}{selected.cancelReason&&<p className="muted small">{selected.cancelReason}</p>}</div>}{allowed&&selected.senderId===currentUser.id&&selected.status==='Sent'&&<div className="flex wrap mt-2">{['Corrigendum','Withdrawal'].map(kind=><button key={kind} className="btn btn-secondary btn-sm" onClick={()=>setCompose({related:selected,kind})}>Issue {kind.toLowerCase()}</button>)}</div>}</>}
    </Modal>}
    {compose&&allowed&&<Compose users={eligible.filter(u=>!compose.related||compose.related.recipientIds.includes(u.id))} initial={compose.initial} related={compose.related} correctionKind={compose.kind} canSchedule={canSchedule} onClose={()=>setCompose(false)} onSubmit={async input=>{await noticeMutation(compose.initial?.id||uid('notice'),compose.initial?'edit':'create',input);setCompose(false);setTab(input.scheduledAt?'scheduled':'sent');toast(input.scheduledAt?'Notice scheduled':'Notice broadcast')}}/>}
    {cancel&&<Modal open title="Cancel scheduled notice?" onClose={()=>!busy&&setCancel(null)} footer={<><button className="btn btn-secondary" disabled={busy} onClick={()=>setCancel(null)}>Keep schedule</button><button className="btn btn-primary" disabled={busy} onClick={cancelAction}>Cancel notice</button></>}>This notice will not be delivered. Its record will remain in history.</Modal>}
  </div>
}
function Compose({users,onClose,onSubmit,initial,related,correctionKind,canSchedule}){
  const [title,setTitle]=useState(initial?.title||(related?correctionKind+': '+related.title:'')),[body,setBody]=useState(initial?.body||''),[priority,setPriority]=useState(initial?.priority||'Important'),[ids,setIds]=useState(initial?.recipientIds||related?.recipientIds||[]),[picker,setPicker]=useState(false),[mode,setMode]=useState(initial?'later':'now'),[date,setDate]=useState(initial?.scheduledAt?new Date(Date.parse(initial.scheduledAt)-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16):''),[review,setReview]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('')
  const [ack,setAck]=useState(!!initial?.acknowledgmentRequired)
  const recipients=users.filter(u=>ids.includes(u.id))
  const submit=async()=>{
    setBusy(true);setError('')
    try{await onSubmit({title,body,priority,recipientIds:recipients.map(u=>u.id),acknowledgmentRequired:ack,revision:initial?.revision||0,relatedNoticeId:related?.id,correctionKind,scheduledAt:mode==='later'?new Date(date).toISOString():null})}
    catch(e){setError(e.message);setBusy(false)}
  }
  const valid=title.trim()&&body.trim()&&recipients.length&&(mode==='now'||(date&&new Date(date).getTime()>Date.now()))
  return <><Modal open title={review?'Review broadcast':'New notice'} sub={review?'Confirm the content and recipients before publishing.':'Send an official notice to selected people or groups.'} size="lg" onClose={()=>!busy&&onClose()} footer={<><button className="btn btn-secondary" disabled={busy} onClick={review?()=>setReview(false):onClose}>{review?'Back':'Cancel'}</button><button className="btn btn-primary" disabled={busy||!valid} onClick={review?submit:()=>setReview(true)}>{busy?'Saving…':review?(mode==='later'?'Schedule notice':'Broadcast now'):'Review notice'}</button></>}>
    {review?<><span className="badge amber">{priority}</span><h3>{title}</h3><p className="notice-text">{body}</p><p className="small bold">{recipients.length} recipients · {mode==='now'?'Send immediately':fmtDateTime(new Date(date).toISOString())}</p><div style={{maxHeight:160,overflow:'auto'}}>{recipients.map(u=><div className="small" key={u.id}>{u.name} · {ROLES[u.role]?.label||u.role}{u.district?' · '+u.district:''}</div>)}</div></>:<>
    <div className="field"><label>Notice title *</label><input className="input" aria-label="Notice title" maxLength={160} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Subject of the notice"/></div>
    <div className="field"><label>Notice message *</label><textarea className="textarea wide" aria-label="Notice message" rows={7} maxLength={12000} value={body} onChange={e=>setBody(e.target.value)} placeholder="Write the full official notice…"/></div>
    <div className="field"><label>Priority</label><select className="select" value={priority} onChange={e=>setPriority(e.target.value)}>{NOTICE_PRIORITIES.map(p=><option key={p}>{p}</option>)}</select></div>
    <div className="field"><label>Recipients * ({recipients.length} selected)</label><div className="flex wrap" style={{gap:8}}><button className="btn btn-secondary" onClick={()=>setPicker(true)}>Choose people / groups</button><button className="btn btn-secondary" onClick={()=>setIds(users.map(u=>u.id))}>All within my authorized scope ({users.length})</button><button className="btn btn-ghost" onClick={()=>setIds([])}>Clear</button></div><p className="muted small">Filter by role, department or district, then select matching people. Selections from different groups are combined without duplicates.</p><div className="flex wrap" style={{gap:6,maxHeight:120,overflow:'auto'}}>{recipients.map(u=><button key={u.id} className="chip active" onClick={()=>setIds(p=>p.filter(id=>id!==u.id))}>{u.name} ×</button>)}</div></div>
    <label className="field"><span><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/> Require explicit acknowledgment</span></label><p className="small muted">{new Set(recipients.map(u=>u.departmentId).filter(Boolean)).size} departments · {new Set(recipients.map(u=>u.officeId).filter(Boolean)).size} offices selected</p><div className="field"><label>Delivery</label><select className="select" value={mode} onChange={e=>setMode(e.target.value)}>{!initial&&<option value="now">Send immediately</option>}{canSchedule&&<option value="later">Schedule for later</option>}</select></div>
    {mode==='later'&&<div className="field"><label>Scheduled date and time (local time)</label><input className="input" type="datetime-local" value={date} onChange={e=>setDate(e.target.value)}/><p className="muted small">Scheduled notices are delivered while the local workspace is open, or when it is next opened. Only active recipients receive them.</p></div>}
    </>}{error&&<p role="alert" style={{color:'var(--danger)'}}>{error}</p>}
    </Modal>{picker&&<UserPicker open onClose={()=>setPicker(false)} users={users} multi broadcastSelection initialSelected={ids} onDone={setIds} title="Choose notice recipients" noteTo="Select individual people or select all people matching the role, department and district filters."/>}</>
}

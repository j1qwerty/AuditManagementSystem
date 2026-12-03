import {useState} from 'react'
import {useData} from '../context/DataContext'
import {Modal,Badge} from './ui'
import {uid} from '../lib/utils'
import {APPOINTMENT_ROLES,APPOINTMENT_SIDES,SCOPE_KINDS,appointmentActive,changeAppointments,indiaDay} from '../lib/appointmentRules.js'
import {UP_DISTRICT_RECORDS} from '../lib/upDirectory.js'
import {ACTIONS,ROLES,effectiveActions,canAction} from '../lib/permissions.js'
const initial=()=>({roleKey:'senior',scopeKind:'department',scopeId:'',departmentId:'',sourceOrderRef:'',startDate:indiaDay(),endDate:'',actions:[]})
export default function AppointmentEditor({userId,onClose}){
 const {data,currentUser,guardedRecord,toast}=useData()
 const user=data.users.find(u=>u.id===userId)
 const [form,setForm]=useState(initial),[busy,setBusy]=useState(false),[reason,setReason]=useState('')
 const [revoke,setRevoke]=useState(null),[review,setReview]=useState(false)
 if(!user)return null
 const options=effectiveActions(form.roleKey,data.rolePermissions).filter(a=>!['user.manage','settings.manage'].includes(a))
 const scopes=form.scopeKind==='state'?[['UP','Entire Uttar Pradesh']]:form.scopeKind==='department'?data.departments.filter(d=>d.status!=='Inactive').map(d=>[d.id,d.name]):form.scopeKind==='district'?UP_DISTRICT_RECORDS.map(d=>[d.id,d.name]):form.scopeKind==='division'?[...new Map(UP_DISTRICT_RECORDS.map(d=>[d.divisionId,d.division]))]:form.scopeKind==='office'?data.departments.flatMap(d=>(d.units||[]).filter(u=>u.status!=='Inactive').map(u=>[u.id,d.name+' / '+u.name+' / '+(u.district||'No district')])):data.audits.map(a=>[a.id,a.code+' '+a.title])
 const save=async command=>{if(busy)return;setBusy(true);try{
  await guardedRecord('users',user.id,['rolePermissions','departments','audits'],(old,rows)=>{
   const actor=rows.users.find(u=>u.id===currentUser.id)
   if(actor?.role!=='admin'||!canAction(actor,'user.manage',rows.rolePermissions))throw Error('Administrator access required.')
   return changeAppointments(old,{...command,revision:user.appointmentRevision||0},effectiveActions(command.form?.roleKey,rows.rolePermissions),rows)
  },{logAction:'Appointment '+command.action,logDetail:user.name,logRemarks:command.reason||command.form?.sourceOrderRef})
  setReview(false);setRevoke(null);setReason('');setForm(initial());toast('Appointment updated')
 }catch(e){toast(e.message,'error')}finally{setBusy(false)}}
 const patch=(k,v)=>{setReview(false);setForm(f=>({...f,[k]:v,...(k==='roleKey'?{actions:[]}:k==='scopeKind'?{scopeId:''}:{})}))}
 return <Modal open size="lg" title={'Appointments: '+user.name} onClose={()=>!busy&&onClose()} footer={<button className="btn btn-secondary" onClick={onClose} disabled={busy}>Close</button>}>
 <p className="small muted">{user.appointmentMode==='Reviewed'?'Reviewed access; only the selected current appointment grants business actions.':'Legacy compatibility role: '+(ROLES[user.role]?.label||user.role)+'. Adding a reviewed appointment replaces legacy grants. No designation grants access.'}</p>
 {(user.appointments||[]).map(a=><div key={a.id} className="card card-pad mb-2"><div className="flex-between"><b>{ROLES[a.roleKey]?.label} · {a.scopeKind}: {a.scopeId}</b><Badge kind={appointmentActive(a)?'Active':'Inactive'}>{a.status==='Revoked'?'Revoked':appointmentActive(a)?'Current':'Not current'}</Badge></div><p className="small">{a.sourceOrderRef} · {a.startDate} to {a.endDate||'Open end'} · {a.actions.length} actions</p>{user.activeAppointmentId===a.id&&<p className="small bold">Selected appointment</p>}{a.status==='Active'&&<button className="btn btn-secondary btn-sm" onClick={()=>setRevoke(a.id)}>Revoke</button>}</div>)}
 {revoke&&<div className="field"><label htmlFor="appointment-reason">Revocation reason</label><textarea id="appointment-reason" className="textarea" value={reason} onChange={e=>setReason(e.target.value)}/><button className="btn btn-danger" disabled={busy||!reason.trim()} onClick={()=>save({action:'revoke',id:revoke,reason})}>Confirm revocation</button></div>}
 <h3 className="mt-3">Add reviewed appointment</h3>
 <div className="form-grid">
 <div className="field"><label htmlFor="appointment-role">Functional role</label><select id="appointment-role" className="select" value={form.roleKey} onChange={e=>patch('roleKey',e.target.value)}>{APPOINTMENT_ROLES.map(k=><option key={k} value={k}>{ROLES[k].label} ({APPOINTMENT_SIDES[k]})</option>)}</select></div>
 <div className="field"><label htmlFor="appointment-order">Order / reference</label><input id="appointment-order" className="input" value={form.sourceOrderRef} onChange={e=>patch('sourceOrderRef',e.target.value)}/></div>
 {['startDate','endDate'].map(k=><div className="field" key={k}><label htmlFor={'appointment-'+k}>{k==='startDate'?'Effective from':'Effective through (optional)'}</label><input id={'appointment-'+k} type="date" className="input" value={form[k]} onChange={e=>patch(k,e.target.value)}/></div>)}
 <div className="field"><label htmlFor="appointment-scope">Scope kind</label><select id="appointment-scope" className="select" value={form.scopeKind} onChange={e=>patch('scopeKind',e.target.value)}>{SCOPE_KINDS.map(k=><option key={k}>{k}</option>)}</select></div>
 <div className="field"><label htmlFor="appointment-target">Scope target</label><select id="appointment-target" className="select" value={form.scopeId} onChange={e=>patch('scopeId',e.target.value)}><option value="">Choose target</option>{scopes.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></div>
 <div className="field span-all"><label htmlFor="appointment-department">Department intersection (optional)</label><select id="appointment-department" className="select" value={form.departmentId} onChange={e=>patch('departmentId',e.target.value)}><option value="">None</option>{data.departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
 </div><h4>Explicit action grants</h4><div className="grid grid-2">{options.map(k=><label className="small" key={k}><input type="checkbox" checked={form.actions.includes(k)} onChange={e=>patch('actions',e.target.checked?[...form.actions,k]:form.actions.filter(a=>a!==k))}/> {ACTIONS[k].label}</label>)}</div>
 {review?<div className="callout mt-2"><b>Review: {ROLES[form.roleKey].label}, {form.scopeKind}: {form.scopeId}, {form.actions.length} actions</b><p className="small">Local prototype approval only. Actual government delegation must be confirmed. This replaces legacy access.</p><button className="btn btn-primary" disabled={busy} onClick={()=>save({action:'add',form:{...form,id:uid('appointment')}})}>Confirm appointment</button></div>:<button className="btn btn-primary mt-2" disabled={!form.sourceOrderRef.trim()||!form.scopeId||!form.actions.length||busy} onClick={()=>setReview(true)}>Review appointment</button>}
 </Modal>
}

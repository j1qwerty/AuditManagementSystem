import {useState} from 'react'
import {useData} from '../context/DataContext'
import {referralCommand,outstandingOfficial} from '../lib/officialCommunicationRules.js'
import {uid} from '../lib/utils'
import {SectionTitle} from './ui'
export function IncomingReferrals(){
 const {data}=useData(),rows=data.incomingReferrals||[]
 if(!rows.length)return null
 return <section className="card card-pad mb-3"><SectionTitle>Approved incoming cross-office requests</SectionTitle>{rows.map(x=><div className="card-pad" key={x.id} id={'referral-'+x.id}><p>{x.requestText}</p><p className="small muted">{x.reference} · {x.decisionReference} · {x.approvedAt} · {x.unitName}</p></div>)}</section>
}
export default function ReferralPanel({id}){
 const {data,currentUser,can,guardedRecord,toast}=useData(),f=data.findings.find(x=>x.id===id)
 const [target,setTarget]=useState(''),[requestText,setText]=useState(''),[reason,setReason]=useState(''),[reference,setReference]=useState(''),[busy,setBusy]=useState(false)
 if(!f||!outstandingOfficial(f)||currentUser.role==='coordinator'||currentUser.appointmentMode!=='Reviewed'||!can('reminders.referral.request')&&!can('reminders.referral.approve'))return null
 const targets=data.referralOptions?.find(x=>x.id===id)?.targets||[],t=targets.find(x=>x.appointmentId+':'+x.unitId===target)
 const send=async(action,rid)=>{setBusy(true);try{await guardedRecord('findings',id,['audits','departments','notifications'],(old,rows,write,actor)=>{const p=referralCommand(old,{action,id:rid||uid('referral'),revision:f.communicationRevision||0,reason,reference,requestText,targetUserId:t?.userId,targetUnitId:t?.unitId,targetAppointmentId:t?.appointmentId},rows,actor);if(p.notice)write('notifications',p.notice);return p.next},{logAction:'Cross-office referral '+action,logDetail:f.officialNumber,refreshStores:['notifications']});setReason('');setReference('');setText('');setTarget('');toast('Referral action recorded.')}catch(e){toast(e.message,'error')}finally{setBusy(false)}}
 return <section className="card para-panel"><div className="para-panel-head"><h4>Limited cross-office referral</h4></div><div className="para-panel-body para-form"><p className="small muted">Do not include internal evidence, personal information or the full para. The approved request text alone is shared with the exact recipient appointment; no originating audit access is granted.</p>{can('reminders.referral.request')&&<><label className="field">Target appointment<select className="input" value={target} onChange={e=>setTarget(e.target.value)}><option value="">Select exact office recipient</option>{targets.map(x=><option key={x.appointmentId+':'+x.unitId} value={x.appointmentId+':'+x.unitId}>{x.departmentName} · {x.unitName} · {x.name}</option>)}</select></label><label className="field">Minimum necessary request<textarea maxLength={1000} className="textarea" value={requestText} onChange={e=>setText(e.target.value)}/></label></>}
 <label className="field">Referral reason<textarea className="textarea" value={reason} onChange={e=>setReason(e.target.value)}/></label><label className="field">Official reference<input className="input" value={reference} onChange={e=>setReference(e.target.value)}/></label>
 {can('reminders.referral.request')&&<button className="btn btn-primary btn-sm" disabled={busy||!t||!requestText.trim()||!reason.trim()||!reference.trim()} onClick={()=>send('request')}>Request referral approval</button>}
 {(f.referrals||[]).map(x=><div className="para-record" key={x.id}><p><span className="badge purple">{x.state}</span> · {x.target.unitName} · {x.target.name} · {x.reference}</p><p>{x.requestText}</p>{x.state==='Pending'&&x.requestedBy!==currentUser.id&&can('reminders.referral.approve')&&<div className="para-actions"><button className="btn btn-success btn-sm" disabled={busy||!reason.trim()||!reference.trim()} onClick={()=>send('approve',x.id)}>Approve referral</button><button className="btn btn-danger-soft btn-sm" disabled={busy||!reason.trim()||!reference.trim()} onClick={()=>send('reject',x.id)}>Reject referral</button></div>}</div>)}
 </div></section>
}

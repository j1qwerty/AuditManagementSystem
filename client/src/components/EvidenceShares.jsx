import {useState} from 'react'
import {useData} from '../context/DataContext.jsx'
import {Modal,FilePreviewModal} from './ui.jsx'
import {officeRecipient} from '../lib/requestRules.js'
import {shareCommand} from '../lib/evidenceShareRules.js'
import {evidenceAttachments,evidenceVersions,downloadEvidence} from '../lib/evidenceFiles.js'
import {uid} from '../lib/utils.js'
export default function EvidenceShares({audit,evidence}){
 const {data,can,guardedRecord,toast}=useData()
 const [open,setOpen]=useState(false),[recipient,setRecipient]=useState(''),[ids,setIds]=useState([]),[reason,setReason]=useState(''),[revoke,setRevoke]=useState(null)
 const [busy,setBusy]=useState(false)
 const recipients=data.users.filter(u=>officeRecipient(u,audit,data)),versions=evidenceAttachments(evidence).flatMap(evidenceVersions).filter(v=>v.fileId&&!v.missing)
 const shares=(audit.evidenceShares||[]).filter(s=>s.evidenceId===evidence.id)
 if(!can('document.share'))return null
 const save=async()=>{
  setBusy(true)
  try{
   const cmd=revoke?{action:'revoke',id:revoke.id,reason}:{action:'share',id:uid('share'),evidenceId:evidence.id,recipientId:recipient,fileIds:ids,reason}
   await guardedRecord('audits',audit.id,['departments','files'],(old,rows,write,actor)=>shareCommand(old,cmd,rows,actor),{actions:['document.share'],logAction:revoke?'Revoked evidence share':'Shared evidence versions',logDetail:audit.code,logRemarks:reason,notifications:()=>[{userIds:[revoke?.recipientId||recipient],type:'Review',title:revoke?'Evidence access revoked':'Evidence shared with your office',body:audit.code,link:'#/audit/'+audit.id+'?tab=requests'}]})
   setOpen(false);toast('Evidence access updated')
  }catch(e){toast(e.message,'error')}finally{setBusy(false)}
 }
 return <div className="small mt-1">
 {evidence.classification==='Office-shareable'&&<button className="btn btn-secondary btn-sm" onClick={()=>{setRevoke(null);setReason('');setRecipient('');setIds([]);setOpen(true)}}>Share versions</button>}
 {shares.map(s=><div key={s.id} className="mt-1">{data.users.find(u=>u.id===s.recipientId)?.name||s.recipientId} · {s.fileIds.length} version(s) · {s.revokedAt?'Revoked':'Shared'}{!s.revokedAt&&<button className="btn btn-secondary btn-sm" onClick={()=>{setRevoke(s);setReason('');setOpen(true)}}>Revoke</button>}</div>)}
 {open&&<Modal open title={revoke?'Revoke evidence access':'Share selected evidence versions'} onClose={()=>!busy&&setOpen(false)} footer={<button className="btn btn-primary" disabled={busy||!reason.trim()||!revoke&&(!recipient||!ids.length)} onClick={save}>Confirm</button>}>
 {!revoke&&<><label>Office recipient</label><select className="input" value={recipient} onChange={e=>setRecipient(e.target.value)}><option value="">Select</option>{recipients.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select><p>Only selected document versions are disclosed. Internal notes and coordinates are excluded.</p>{versions.map(v=><label key={v.fileId} style={{display:'block'}}><input type="checkbox" checked={ids.includes(v.fileId)} onChange={e=>setIds(old=>e.target.checked?[...old,v.fileId]:old.filter(id=>id!==v.fileId))}/> {v.name} · v{v.v}</label>)}</>}
 <label>Reason</label><textarea className="textarea" value={reason} onChange={e=>setReason(e.target.value)}/>
 </Modal>}
 </div>
}
export function SharedEvidence({audit}){
 const {readFile,toast}=useData(),[preview,setPreview]=useState(null)
 const list=audit.sharedEvidence||[]
 return <section className="card card-pad mt-2"><h3>Shared evidence documents</h3>{!list.length?<p className="muted small">No evidence versions shared with your current office appointment.</p>:list.map(v=><div key={v.fileId} className="flex-between mt-2"><div>{v.name} · v{v.version}<p className="small muted">{v.documentReference||''} {v.documentDate||''}</p></div><div><button className="btn btn-secondary btn-sm" onClick={()=>setPreview(v)}>Preview</button><button className="btn btn-secondary btn-sm" onClick={async()=>{try{await downloadEvidence(await readFile(v.fileId),v.name)}catch(e){toast(e.message,'error')}}}>Download</button></div></div>)}{preview&&list.some(v=>v.fileId===preview.fileId)&&<FilePreviewModal open readFile={readFile} fileId={preview.fileId} name={preview.name} onClose={()=>setPreview(null)}/>}</section>
}

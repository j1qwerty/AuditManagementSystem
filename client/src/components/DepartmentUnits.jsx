import DistrictSelect from './DistrictSelect'
import { useState } from 'react'
import { useData } from '../context/DataContext'
import { Badge, Modal } from './ui'
import { uid } from '../lib/utils'
import { changeUnit } from '../lib/studyRules.js'
export default function DepartmentUnits({dept}){
 const {currentUser,can,guardedRecord,toast}=useData()
 const [form,setForm]=useState(null),[busy,setBusy]=useState(false)
 const edit=can('department.manage')&&(dept.status||'Active')==='Active'
 const save=async()=>{if(busy)return;setBusy(true);try{await guardedRecord('departments',dept.id,['users','rolePermissions'],(old,rows)=>changeUnit(old,rows,currentUser.id,{id:form.id,revision:form.revision||0,form}),{logAction:'Saved department unit',logDetail:form.name});setForm(null);toast('Unit saved')}catch(e){toast(e.message,'error')}finally{setBusy(false)}}
 return <div className="card"><div className="card-head"><h3>Units / sub-organisations</h3>{edit&&<button className="btn btn-secondary btn-sm" onClick={()=>setForm({id:uid('unit'),name:'',head:'',staffCount:0,district:'',kind:'',status:'Active',revision:0})}>+ Add unit</button>}</div>
 <div className="table-scroll"><table className="table"><thead><tr><th>Unit</th><th>Head</th><th>Staff</th><th>Status</th>{edit&&<th>Actions</th>}</tr></thead><tbody>{(dept.units||[]).map(u=><tr key={u.id}><td>{u.name}<div className="cell-sub">{[u.kind,u.district].filter(Boolean).join(' · ')}</div></td><td>{u.head}</td><td>{(u.staffCount||0).toLocaleString('en-IN')}</td><td><Badge kind={u.status||'Active'}>{u.status||'Active'}</Badge></td>{edit&&<td><button className="btn btn-secondary btn-sm" onClick={()=>setForm({...u,status:u.status||'Active'})}>Edit</button></td>}</tr>)}{!dept.units?.length&&<tr><td colSpan={edit?5:4}>No units registered.</td></tr>}</tbody></table></div>
 {form&&<Modal open title="Department unit" onClose={()=>!busy&&setForm(null)} footer={<><button className="btn btn-secondary" disabled={busy} onClick={()=>setForm(null)}>Cancel</button><button className="btn btn-primary" disabled={busy||!form.name.trim()} onClick={save}>Save unit</button></>}><div className="form-grid">{[['name','Unit name'],['head','Head / officer'],['district','District'],['kind','Unit type (office, treasury, panchayat, etc.)'],['staffCount','Staff count']].map(([k,l])=><div className="field" key={k}><label htmlFor={'unit-'+k}>{l}</label>{k==='district'?<DistrictSelect id={'unit-'+k} value={form[k]||''} extra={(dept.units||[]).map(u=>u.district)} onChange={v=>setForm(f=>({...f,[k]:v}))}/>:<input id={'unit-'+k} type={k==='staffCount'?'number':'text'} min={k==='staffCount'?0:undefined} className="input" value={form[k]??''} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))}/>}</div>)}<div className="field"><label htmlFor="unit-status">Status</label><select id="unit-status" className="select" value={form.status} onChange={e=>setForm(f=>({...f,status:e.target.value}))}><option>Active</option><option>Inactive</option></select></div></div></Modal>}
 </div>
}

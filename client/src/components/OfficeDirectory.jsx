import {useMemo,useState} from 'react'
import {DataTable,Badge} from './ui'
import {officeRows} from '../lib/officeDirectory.js'
import {UP_DISTRICT_RECORDS,districtRecord} from '../lib/upDirectory.js'
import {navigate} from '../lib/router'
export default function OfficeDirectory({departments}){
 const [district,setDistrict]=useState('all'),[department,setDepartment]=useState('all'),[status,setStatus]=useState('all')
 const all=useMemo(()=>officeRows(departments),[departments])
 const districts=useMemo(()=>[...new Map([...UP_DISTRICT_RECORDS,...all.map(u=>u.districtRecord).filter(Boolean)].map(d=>[d.id,d])).values()].sort((a,b)=>a.name.localeCompare(b.name)),[all])
 const rows=all.filter(u=>(department==='all'||u.departmentId===department)&&(status==='all'||u.status===status)&&(district==='all'||district==='none'&&!u.districtId||u.districtId===district))
 return <div><p className="muted small">75 canonical UP districts; office and custom district records are local prototype data, not an official auditee register. Open a department to edit or preview an office import.</p>
 <DataTable rows={rows} columns={[
 {key:'name',label:'Office',sortable:true,render:u=><div><b>{u.name}</b><div className="cell-sub">{u.officeType} · {u.officeCode||'No office code'}</div></div>},
 {key:'departmentName',label:'Department',sortable:true},
 {key:'district',label:'District / division',sortable:true,render:u=><div>{u.district||u.locationKind}<div className="cell-sub">{u.division|| (u.districtId?'Unverified district':'No district')}</div></div>},
 {key:'ddoCode',label:'DDO code',sortable:true},
 {key:'status',label:'Status',sortable:true,render:u=><Badge kind={u.status}>{u.status}</Badge>},
 {key:'__actions',label:'',render:u=><button className="btn btn-secondary btn-sm" onClick={()=>navigate('/department/'+u.departmentId)}>Open department</button>}
 ]} searchKeys={['name','departmentName','departmentCode','officeType','officeCode','ddoCode','district','division','id']} searchPlaceholder="Search offices…" filters={[
 {value:department,onChange:setDepartment,options:[{value:'all',label:'All departments'},...departments.map(d=>({value:d.id,label:d.name}))]},
 {value:district,onChange:setDistrict,options:[{value:'all',label:'All districts'},{value:'none',label:'No district'},...districts.map(d=>({value:d.id,label:d.name+(d.verified?'':' (unverified)')}))]},
 {value:status,onChange:setStatus,options:[{value:'all',label:'All statuses'},{value:'Active',label:'Active'},{value:'Inactive',label:'Inactive'}]}
 ]} csvName="office-directory" emptyTitle="No offices match"/>
 </div>
}

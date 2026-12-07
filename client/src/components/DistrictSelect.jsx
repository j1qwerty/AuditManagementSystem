import {useState,useId} from 'react'
import {districtOptions,districtKey,districtRecord} from '../lib/upDirectory'
export default function DistrictSelect({id,value='',onChange,extra=[],emptyLabel='Not assigned',allowEmpty=true}){
 const generated=useId(),controlId=id||generated
 const options=districtOptions(extra)
 const known=options.find(d=>districtKey(d)===districtKey(value))
 const [custom,setCustom]=useState(!!value&&!known)
 const selected=custom||!!value&&!known?'__other':known||''
 return <>
  <select className="select" id={controlId} value={selected} onChange={e=>{
   if(e.target.value==='__other'){setCustom(true);onChange('')}
   else{setCustom(false);onChange(e.target.value)}
  }}>
   {allowEmpty&&<option value="">{emptyLabel}</option>}
   {options.map(d=><option key={d} value={d}>{d}{districtRecord(d)?.verified?'':' (unverified)'}</option>)}
   <option value="__other">Other (enter manually)</option>
  </select>
  {selected==='__other'&&<input className="input mt-1" aria-label="Other district" placeholder="Enter district name" value={value||''} onChange={e=>onChange(e.target.value)} maxLength={100}/>}
 </>
}

import {useState} from 'react'
import {evidenceMapUrls} from '../lib/evidenceMap.js'
export default function EvidenceLocationMap({location}){
 const [open,setOpen]=useState(false)
 const urls=evidenceMapUrls(location)
 if(!urls)return null
 return <div className="mb-2">
  <button type="button" className="btn btn-secondary btn-sm" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'Hide location map':'View location map'}</button>
  {!open&&<p className="help">Opening the map sends these coordinates to OpenStreetMap.</p>}
  {open&&<div className="mt-1">
   <iframe title="Evidence location on OpenStreetMap" src={urls.embed} loading="lazy" referrerPolicy="no-referrer" style={{width:'100%',height:240,border:'1px solid var(--border)',borderRadius:8}}/>
   <p className="small muted"><a href={urls.external} target="_blank" rel="noopener noreferrer">Open full map</a> · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>. Internet required. Recorded coordinates are not verified GPS proof.</p>
  </div>}
 </div>
}

import {useState} from 'react'
import {useData} from '../context/DataContext'
import {Modal} from './ui'
import {download} from '../lib/utils'
import {parseTransactionFeed} from '../lib/transactionFeed.js'
export default function TransactionFeedPanel(){
 const {data,importTransactionFeed,toast}=useData()
 const [open,setOpen]=useState(false),[file,setFile]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const example=[{departmentCode:data.departments.find(d=>(d.status||'Active')==='Active')?.code||'FIN',refNo:'EXAMPLE-001',vendor:'Example vendor',amount:12500,date:'2026-01-15',description:'Illustrative payment',mode:'NEFT'}]
 const submit=async()=>{if(busy||!file)return;setBusy(true);setError('');try{if(file.size>2*1024*1024)throw new Error('File exceeds 2 MiB.');const rows=parseTransactionFeed(await file.text());const count=await importTransactionFeed(rows);setOpen(false);setFile(null);toast(count+' transactions imported locally')}catch(e){setError(e.message||'Import failed. No rows imported.')}finally{setBusy(false)}}
 return <div className="card"><div className="card-head"><h3>Local transaction exchange</h3><span className="hint">No external connection</span></div><div className="card-pad">
 <p className="small">Import a JSON payment feed to run the existing anomaly-screening rules. Validated batches are added atomically; duplicate references never overwrite an earlier review.</p><p className="muted small">{data.transactions.filter(t=>t.source==='Local file import').length} locally imported records · amounts in rupees · illustrative format, not an approved government API schema.</p>
 <div className="flex" style={{gap:8,flexWrap:'wrap'}}><button className="btn btn-secondary" onClick={()=>download(new Blob([JSON.stringify(example,null,2)],{type:'application/json'}),'transaction-feed-example.json')}>Download sample JSON</button><button className="btn btn-primary" onClick={()=>{setFile(null);setError('');setOpen(true)}}>Import transaction JSON</button></div>
 </div>{open&&<Modal open title="Import local transaction feed" onClose={()=>!busy&&setOpen(false)} footer={<><button className="btn btn-secondary" disabled={busy} onClick={()=>setOpen(false)}>Cancel</button><button className="btn btn-primary" disabled={busy||!file} onClick={submit}>{busy?'Importing…':'Validate and import'}</button></>}><div className="field"><label htmlFor="feed-file">JSON file (up to 2 MiB / 2,000 rows)</label><input id="feed-file" type="file" className="input" accept=".json,application/json" onChange={e=>{setFile(e.target.files?.[0]||null);setError('')}}/></div><p className="small muted">Required fields: departmentCode or departmentId, refNo, vendor, amount and date. Optional: description and mode. Nothing is transmitted outside the browser.</p>{error&&<p className="err" role="alert">{error}</p>}</Modal>}</div>
}

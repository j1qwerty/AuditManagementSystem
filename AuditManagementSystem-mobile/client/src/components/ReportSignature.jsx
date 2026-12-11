import {useState} from 'react'
import {attachSignature,downloadBytes,reportSigningState,signingPayload,verifySignature,verifyStoredSignature} from '../lib/digitalSignature.js'
import {requireAction} from '../lib/planningRules.js'
import {assertScope,canAccess} from '../lib/scopeRules.js'

export default function ReportSignature({report,currentUser,can,guardedRecord,onSaved,toast}){
 const [certificate,setCertificate]=useState(null),[signature,setSignature]=useState(null)
 const [busy,setBusy]=useState(false),[result,setResult]=useState('')
 const existing=report.digitalSignature
 const [exception,setException]=useState('')
 const allowed=can('audit.finalise')&&report.issuedById===currentUser.id&&!existing
 const policy=report.signaturePolicy,canException=report.signingFormat==='AMS-report-signature-v2'&&policy?.mode==='required'&&!existing&&!report.signatureException&&currentUser.role==='director'&&can('audit.finalise')
 const name='report-'+report.id+'-v'+report.version
 const run=async fn=>{setBusy(true);setResult('');try{await fn()}catch(e){setResult(e.message||'Signature operation failed.')}finally{setBusy(false)}}
 const attach=()=>run(async()=>{
  const expected=reportSigningState(report)
  const verified=await verifySignature(report,await certificate.arrayBuffer(),await signature.arrayBuffer())
  if(!verified.valid)throw Error('Signature does not match this report and certificate. Nothing was saved.')
  const {valid,...record}=verified
  const updated=await guardedRecord('reports',report.id,['users','rolePermissions'],(latest,rows)=>{
   const actor=requireAction(rows,currentUser.id,'audit.finalise');assertScope(actor,latest,rows)
   return attachSignature(latest,expected,record,actor)
  },{logAction:'Attached detached report signature',logDetail:report.title})
  onSaved(updated);setCertificate(null);setSignature(null);setResult('Cryptographic signature matches. Certificate trust has not been established.');toast('Signature attached')
 })
 if(currentUser.role==='coordinator')return <section className="card card-pad"><h3>Signature status</h3><p>{existing?'Detached signature attached; certificate trust not verified.':'Unsigned prototype report.'}</p></section>
 if((currentUser.appointmentMode==='Reviewed'&&report.snapshot?.scopeVersion!==2))return <section className="card card-pad mt-2"><h3>Digital signature</h3><p className="small muted">Legacy frozen signing payload may contain records outside this appointment. A technical administrator can verify the original signature; scoped signing is not available for this legacy format.</p></section>
 return <section className="card card-pad mt-2">
  <h3>Digital signature</h3>
  <p className="small muted">Detached RSA / SHA-256 signature of the frozen report record. This does not digitally sign the PDF, Word or Excel file. Certificate issuer trust, revocation, identity and trusted time are not verified by this browser.</p>
  {report.snapshot?.version!==1||!report.issuedById?<p className="small">Legacy final report: no frozen issued record is available for signing.</p>:<>
   <p className="small bold">{existing?'Signature attached · trust not verified':'Not digitally signed'}</p>
   <div className="flex wrap" style={{gap:8}}>
    <button className="btn btn-secondary btn-sm" disabled={busy} onClick={()=>run(async()=>downloadBytes(name+'.payload.json',await signingPayload(report),'application/json'))}>Download signing payload</button>
    {existing&&<><button className="btn btn-primary btn-sm" disabled={busy} onClick={()=>run(async()=>{const v=await verifyStoredSignature(report);setResult(v.valid?'Cryptographic signature matches · certificate trust not verified.':'Invalid signature or changed report.')})}>Verify signature</button>
    <button className="btn btn-secondary btn-sm" disabled={busy} onClick={()=>downloadBytes(name+'.signature.json',JSON.stringify(existing,null,2),'application/json')}>Download signature record</button></>}
   </div>
   {existing&&<p className="small" style={{overflowWrap:'anywhere'}}>Certificate SHA-256: {existing.fingerprint}</p>}
   {allowed&&<div className="mt-2">
    <p className="small">1. Download the payload. 2. Sign the exact file using your RSA DSC token and its PKCS#11 driver. 3. Import the public certificate and raw signature below. Use the included local signing helper or the <a href="https://github.com/j1qwerty/AuditManagementSystem/pull/4/files" target="_blank" rel="noopener noreferrer">DSC setup guide (DSC_SETUP.md)</a>. Never upload a private key or PIN.</p>
    <div className="field"><label htmlFor="dsc-cert">Public X.509 certificate (PEM or DER)</label><input id="dsc-cert" type="file" accept=".cer,.crt,.der,.pem" disabled={busy} onChange={e=>setCertificate(e.target.files[0]||null)}/></div>
    <div className="field"><label htmlFor="dsc-signature">Raw signature (.sig)</label><input id="dsc-signature" type="file" accept=".sig,.bin" disabled={busy} onChange={e=>setSignature(e.target.files[0]||null)}/></div>
    <button className="btn btn-primary" disabled={busy||!certificate||!signature} onClick={attach}>Verify and attach signature</button>
   </div>}
   {!existing&&!allowed&&<p className="small muted">Only the issuing officer with finalise permission can attach a signature.</p>}
  </>}
  {policy&&<div className="small mt-2">Policy: {policy.mode} · {policy.authority} · Issuer designation {policy.issuerDesignation||'Not recorded'}{report.signatureException&&<p>Unsigned exception: {report.signatureException.reason}</p>}{canException&&<><label>Documented unsigned exception (Director)</label><textarea className="textarea" value={exception} onChange={e=>setException(e.target.value)}/><button className="btn btn-secondary btn-sm" disabled={busy||!exception.trim()} onClick={()=>run(async()=>{const next=await guardedRecord('reports',report.id,['audits','departments'],(old,rows,write,actor)=>{if(actor.role!=='director'||!canAccess(actor,'audit.finalise',old,rows)||old.signingFormat!=='AMS-report-signature-v2'||old.signaturePolicy?.mode!=='required'||old.digitalSignature||old.signatureException)throw Error('Exception is not available.');return {...old,signatureException:{reason:exception.trim(),by:actor.id,at:new Date().toISOString()},revision:(old.revision||0)+1}},{actions:['audit.finalise'],logAction:'Approved unsigned prototype exception',logDetail:report.title,logRemarks:exception});onSaved(next);setResult('Unsigned exception recorded; not legally signed.')})}>Record exception</button></>}</div>}
  {result&&<p role="status" className="small mt-2" style={{overflowWrap:'anywhere'}}>{result}</p>}
 </section>
}

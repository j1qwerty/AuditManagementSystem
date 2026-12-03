// Detached RSA/SHA-256 signature over a frozen issued report. No private keys enter the app.
const enc=new TextEncoder()
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')
const b64=b=>{let s='';for(const v of new Uint8Array(b))s+=String.fromCharCode(v);return btoa(s)}
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
export function canonical(value){
 if(value===null||typeof value!=='object')return JSON.stringify(value)
 if(Array.isArray(value))return '['+value.map(v=>canonical(v??null)).join(',')+']'
 return '{'+Object.keys(value).filter(k=>value[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}'
}
export function reportSigningState(report){
 if(report?.status!=='Final'||report.snapshot?.version!==1||!report.issuedById)throw Error('Only a frozen, issued report can be signed.')
 const {digitalSignature,...record}=report
 if(report.signingFormat==='AMS-report-signature-v2'){
  const {revision,signatureException,dispatch,...immutable}=record
  const {receipts,...issue}=dispatch||{}
  return canonical({...immutable,dispatch:issue})
 }
 return canonical(record)
}
async function digest(bytes){return hex(await crypto.subtle.digest('SHA-256',bytes))}
export async function signingPayload(report){
 return enc.encode(canonical({format:report.signingFormat==='AMS-report-signature-v2'?'AMS-report-signature-v2':'AMS-report-signature-v1',reportId:report.id,version:report.version,sha256:await digest(enc.encode(reportSigningState(report)))})+'\n')
}
// Read a definite-length DER element, rejecting malformed or truncated input.
function tlv(bytes,start){
 if(start+2>bytes.length)throw Error('Invalid certificate DER.')
 const tag=bytes[start],first=bytes[start+1];let pos=start+2,len=first
 if(first>=128){const count=first&127;if(!count||count>4||pos+count>bytes.length||bytes[pos]===0)throw Error('Invalid DER length.');len=0;for(let i=0;i<count;i++)len=len*256+bytes[pos++];if(len<128)throw Error('Invalid DER length.')}
 const end=pos+len;if(end>bytes.length)throw Error('Truncated certificate.')
 return {tag,start,pos,end}
}
function children(bytes,node){const result=[];let p=node.pos;while(p<node.end){const n=tlv(bytes,p);if(n.end>node.end)throw Error('Invalid certificate structure.');result.push(n);p=n.end}return result}
export function certificateBytes(input){
 const bytes=new Uint8Array(input);if(!bytes.length||bytes.length>65536)throw Error('Choose a certificate under 64 KB.')
 if(bytes[0]===48)return bytes
 const pem=new TextDecoder().decode(bytes).trim().match(/^-----BEGIN CERTIFICATE-----\s+([A-Za-z0-9+/=\s]+)-----END CERTIFICATE-----$/)
 if(!pem)throw Error('Choose a single X.509 certificate in PEM or DER format.')
 return unb64(pem[1].replace(/\s/g,''))
}
export function certificatePublicKey(bytes){
 const root=tlv(bytes,0);if(root.tag!==48||root.end!==bytes.length)throw Error('Invalid X.509 certificate.')
 const outer=children(bytes,root)
 if(outer.length!==3||outer[0].tag!==48||outer[1].tag!==48||outer[2].tag!==3)throw Error('Invalid X.509 certificate.')
 const fields=children(bytes,outer[0]);const offset=fields[0]?.tag===160?1:0
 const spki=fields[offset+5]
 if(!spki||spki.tag!==48)throw Error('Certificate public key is missing.')
 return bytes.slice(spki.start,spki.end)
}
export async function verifySignature(report,certificate,signature){
 const cert=certificateBytes(certificate),sig=new Uint8Array(signature)
 if(!sig.length||sig.length>1024)throw Error('Choose a raw RSA signature file (up to 1024 bytes).')
 const key=await crypto.subtle.importKey('spki',certificatePublicKey(cert),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify'])
 if(key.algorithm.modulusLength<2048)throw Error('RSA certificate must have a key of at least 2048 bits.')
 const valid=await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,sig,await signingPayload(report))
 return {valid,fingerprint:await digest(cert),certificate:b64(cert),signature:b64(sig)}
}
export async function verifyStoredSignature(report){
 const s=report.digitalSignature
 if(!s||!['AMS-report-signature-v1','AMS-report-signature-v2'].includes(s.format))throw Error('No supported signature attached.')
 const result=await verifySignature(report,unb64(s.certificate),unb64(s.signature))
 return {...result,valid:result.valid&&result.fingerprint===s.fingerprint}
}
export function attachSignature(latest,expected,signature,actor){
 if(reportSigningState(latest)!==expected||latest.digitalSignature)throw Error('Report changed or is already signed. Reopen it.')
 if(latest.issuedById!==actor.id||latest.signaturePolicy?.issuerAppointmentId&&latest.signaturePolicy.issuerAppointmentId!==actor.appointment?.id||latest.signaturePolicy?.fingerprint&&latest.signaturePolicy.fingerprint!==signature.fingerprint)throw Error('Only the issuing officer can attach the signature.')
 return {...latest,digitalSignature:{...signature,format:latest.signingFormat==='AMS-report-signature-v2'?'AMS-report-signature-v2':'AMS-report-signature-v1',signerAppointmentId:actor.appointment?.id||null,signerDesignation:actor.designation||actor.role,attachedBy:actor.id,attachedAt:new Date().toISOString()}}
}
export function downloadBytes(name,bytes,type='application/octet-stream'){
 const url=URL.createObjectURL(new Blob([bytes],{type})),a=document.createElement('a')
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}

// Local workstation utility. No network listener, API, PIN argument or private key export.
import {spawnSync} from 'node:child_process'
import {readFileSync,mkdirSync,rmSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {X509Certificate,verify} from 'node:crypto'

const [payload,modulePath,keyId,certId,outDir]=process.argv.slice(2)
if(!payload||!modulePath||!keyId||!certId||!outDir||process.argv.length!==7){
 console.error('Usage: node client/scripts/sign-dsc.mjs PAYLOAD VENDOR_PKCS11_MODULE KEY_ID CERT_ID NEW_OUTPUT_DIRECTORY')
 process.exit(2)
}
const input=resolve(payload),output=resolve(outDir)
let created=false
try{
 const bytes=readFileSync(input)
 const value=JSON.parse(bytes.toString('utf8'))
 if(value.format!=='AMS-report-signature-v1'||typeof value.reportId!=='string'||!/^[a-f0-9]{64}$/.test(value.sha256)||bytes.length>4096)throw Error('Choose a downloaded AMS signing payload.')
 if(!/^[a-f0-9]+$/i.test(keyId)||!/^[a-f0-9]+$/i.test(certId))throw Error('Use the hexadecimal token object IDs.')
 mkdirSync(output);created=true
 const certificate=join(output,'signer.der'),signature=join(output,'report.sig')
 function tool(args){
  const r=spawnSync('pkcs11-tool',['--module',resolve(modulePath),...args],{stdio:'inherit',shell:false})
  if(r.error)throw r.error
  if(r.status!==0)throw Error('PKCS#11 operation failed. Check the vendor driver, token and selected object.')
 }
 tool(['--read-object','--type','cert','--id',certId,'--output-file',certificate])
 const cert=new X509Certificate(readFileSync(certificate))
 if(cert.publicKey.asymmetricKeyType!=='rsa'||cert.publicKey.asymmetricKeyDetails.modulusLength<2048)throw Error('An RSA certificate with at least 2048 bits is required.')
 console.log('Signing with certificate:',cert.subject,'\nFingerprint:',cert.fingerprint256,'\nEnter the token PIN only at the tool prompt.')
 tool(['--login','--sign','--id',keyId,'--mechanism','SHA256-RSA-PKCS','--input-file',input,'--output-file',signature])
 if(!verify('sha256',bytes,cert.publicKey,readFileSync(signature)))throw Error('Signature failed verification. Check that the certificate and key IDs match.')
 console.log('Signature matches the certificate. Trust and revocation were not checked.')
 console.log('Import these two files into the report:\n'+certificate+'\n'+signature)
}catch(error){
 if(created)rmSync(output,{recursive:true,force:true})
 console.error(error.message)
 process.exitCode=1
}

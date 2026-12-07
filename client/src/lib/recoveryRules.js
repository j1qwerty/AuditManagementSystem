import {canAccess} from './scopeRules.js'
import {officeRecipient} from './requestRules.js'
const clean=v=>String(v??'').trim()
export function paise(v){
 const raw=String(v??'').trim()
 if(!/^\d+(\.\d{1,2})?$/.test(raw))throw Error('Enter rupees with no more than two decimal places.')
 const [whole,fraction='']=raw.split('.'),n=Number(whole)*100+Number(fraction.padEnd(2,'0'))
 if(!Number.isSafeInteger(n)||n<0)throw Error('Amount exceeds the supported range.')
 return n
}
export function recoveryTotals(f){
 const ledger=f.recoveryLedger||[],confirmed=f.confirmedRecoverablePaise??null
 const verified=ledger.filter(r=>r.kind==='Receipt'&&r.state==='Verified'&&!ledger.some(x=>x.kind==='Reversal'&&x.reverses===r.id)).reduce((n,r)=>n+r.amountPaise,0)
 const pending=ledger.filter(r=>r.kind==='Receipt'&&r.state==='Pending').reduce((n,r)=>n+r.amountPaise,0)
 const adjusted=ledger.filter(r=>r.kind==='Adjustment').reduce((n,r)=>n+r.amountPaise,0)
 return {confirmed,verified,pending,adjusted,balance:confirmed===null?null:confirmed-verified-adjusted}
}
export const recoveryFileIds=f=>(f.recoveryLedger||[]).flatMap(r=>(r.files||[]).map(x=>x.id))
export function recoveryCommand(f,cmd,rows,actor,now=new Date().toISOString()){
 const a=rows.audits.find(a=>a.id===f?.auditId)
 if(!a||f.lifecycleVersion!==1||!f.issuedAt||['Disposed','Resolved','Closed'].includes(f.status)||f.revision!==cmd.revision)throw Error('Select an outstanding issued para and refresh.')
 const office=(f.recipientIds||[]).includes(actor.id)&&officeRecipient(actor,a,rows)&&canAccess(actor,'finding.respond',f,rows)
 const reviewer=actor.role!=='coordinator'&&(canAccess(actor,'finding.close',f,rows)||canAccess(actor,'audit.finalise',f,rows))
 const ledger=f.recoveryLedger||[],tot=recoveryTotals(f),next={...f,revision:(f.revision||0)+1},reason=clean(cmd.reason)
 if(!reason)throw Error('Record a reason or verification remarks.')
 if(cmd.action==='confirm'){
  if(!reviewer||!['Recoverable loss','Irregularity','Savings','No recovery'].includes(cmd.category)||!clean(cmd.reference))throw Error('Authorized assessment and reference required.')
  const amount=paise(cmd.amount)
  if(amount>Math.round((f.amountInvolved||0)*100)||amount<tot.verified+tot.adjusted+tot.pending||cmd.category!=='Recoverable loss'&&amount!==0)throw Error('Confirmed amount must be within involvement and existing allocations; non-loss categories are not recoverable.')
  return {...next,confirmedRecoverablePaise:amount,recoveryCategory:cmd.category,recoveryAssessment:{reference:clean(cmd.reference),by:actor.id,at:now,reason},recoveryAssessmentHistory:[...(f.recoveryAssessmentHistory||[]),{previous:tot.confirmed,amount,category:cmd.category,by:actor.id,at:now,reason,reference:clean(cmd.reference)}]}
 }
 if(tot.confirmed===null)throw Error('Confirm the recoverable amount first.')
 const id=cmd.id
 if(cmd.action==='submit'){
  const amount=paise(cmd.amount),receiptTotal=paise(cmd.receiptTotal),reference=clean(cmd.reference),head=clean(cmd.head),date=cmd.date
  if(!office||!id||ledger.some(r=>r.id===id)||!reference||!head||!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||!Number.isFinite(Date.parse(date))||!cmd.files?.length||amount<=0||amount>receiptTotal||amount>tot.balance-tot.pending)throw Error('Valid office receipt allocation, accounting head, date, attachment and available balance required.')
  const key=reference.toLowerCase()+'|'+head.toLowerCase()+'|'+date
  const active=rows.findings.flatMap(x=>(x.recoveryLedger||[]).filter(r=>r.kind==='Receipt'&&r.receiptKey===key&&['Verified','Pending'].includes(r.state)&&!(x.recoveryLedger||[]).some(v=>v.kind==='Reversal'&&v.reverses===r.id)))
  if(active.some(r=>r.receiptTotalPaise!==receiptTotal)||active.reduce((n,r)=>n+r.amountPaise,0)+amount>receiptTotal)throw Error('Receipt allocation exceeds the common receipt total.')
  return {...next,recoveryLedger:[...ledger,{id,kind:'Receipt',state:'Pending',amountPaise:amount,receiptTotalPaise:receiptTotal,receiptKey:key,reference,head,date,files:cmd.files,reason,submittedBy:actor.id,submittedAt:now}]}
 }
 if(['verify','reject'].includes(cmd.action)){
  const r=ledger.find(r=>r.id===id&&r.kind==='Receipt'&&r.state==='Pending')
  if(!reviewer||!r||r.submittedBy===actor.id||cmd.action==='verify'&&r.amountPaise>tot.balance)throw Error('Independent receipt decision required and balance must cover allocation.')
  return {...next,recoveryLedger:ledger.map(x=>x.id===id?{...x,state:cmd.action==='verify'?'Verified':'Rejected',verifiedBy:actor.id,verifiedAt:now,verificationReason:reason}:x)}
 }
 if(cmd.action==='adjust'){
  const amount=paise(cmd.amount)
  if(!reviewer||!id||ledger.some(r=>r.id===id)||!clean(cmd.reference)||amount<=0||amount>tot.balance-tot.pending)throw Error('Authorized waiver or adjustment order and available balance required.')
  return {...next,recoveryLedger:[...ledger,{id,kind:'Adjustment',amountPaise:amount,reference:clean(cmd.reference),reason,by:actor.id,at:now}]}
 }
 if(cmd.action==='reverse'){
  const r=ledger.find(x=>x.id===cmd.targetId&&x.kind==='Receipt'&&x.state==='Verified')
  if(!reviewer||!r||r.submittedBy===actor.id||ledger.some(x=>x.kind==='Reversal'&&x.reverses===r.id)||!id||ledger.some(x=>x.id===id)||!clean(cmd.reference))throw Error('Independent reversal with reference required.')
  return {...next,recoveryLedger:[...ledger,{id,kind:'Reversal',reverses:r.id,amountPaise:r.amountPaise,reference:clean(cmd.reference),reason,by:actor.id,at:now}]}
 }
 throw Error('Unsupported recovery action.')
}

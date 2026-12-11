// Editable copies of recorded operational documents, never new decisions.
const list=v=>Array.isArray(v)?v:[]
const p=(text,style='Normal')=>({kind:'paragraph',text:String(text??''),style})
const fields=rows=>({kind:'table',rows:[['Particular','Recorded value'],...rows]})
const base=(title,a)=>[p(title,'Title'),p('Editable copy of recorded information. Not a signed or newly issued document.'),fields([['Audit reference',a.code],['Audit title',a.title],['Office',a.unitName],['Audit period',a.auditPeriod||a.fiscalYear]])]
const signature=p('Authorized officer / designation / signature: ____________________')
export function assignmentWord(a){
 const r=a?.assignmentOrder;if(!r?.reference||!r.issuedAt)throw Error('Recorded assignment order required.')
 return [...base('Audit assignment order and tour programme',a),fields([['Order reference',r.reference],['Issued at',r.issuedAt],['Status',r.status],['From',r.startDate],['To',r.endDate],['Duties',r.duties],['Travel',r.travel]]),{kind:'table',rows:[['Officer','Role'],...list(r.participants).map(x=>[x.name,x.role])]},signature]
}
export function requisitionWord(a,r){
 if(!r||r.auditId!==a?.id||r.departmentId!==a.departmentId)throw Error('Matching audit requisition required.')
 return [...base('Record requisition / supply statement',a),fields([['Request reference',r.id],['Authority',r.authority],['Period',r.period],['Status',r.status],['Issued at',r.issuedAt],['Recorded deadline',r.deadline]]),{kind:'table',rows:[['Requested record','Current status'],...list(r.items).map(x=>[x.name,x.status])]},signature]
}
export function disposalWord(f){
 const decisions=list(f?.dispositionHistory).filter(x=>['Disposed','Reopened'].includes(x.type));if(!f?.issuedAt||!decisions.length)throw Error('Recorded disposition history required.')
 return [p('Official para disposition history','Title'),p('Editable recorded history. This copy does not dispose or reopen an objection.'),fields([['Audit reference',f.auditCode],['Para',f.officialNumber],['Part',f.part],['Title',f.title],['Current status',f.status]]),{kind:'table',rows:[['Recorded decision','Date','Authority / reference','Reason'],...decisions.map(x=>[x.type,x.at,x.authority?.reference||x.authority?.committeeName||x.reference,x.reason])]},signature]
}
export function correspondenceWord(r){
 if(!r?.reference||!r.dispatchedAt)throw Error('Recorded dispatched correspondence required.')
 return [p('Official correspondence','Title'),p('Editable copy of recorded dispatch; not a new dispatch.'),fields([['Reference',r.reference],['Dispatched at',r.dispatchedAt],['Sender',[r.sender?.name,r.sender?.unitName].filter(Boolean).join(' · ')],['Recipient',[r.recipient?.name,r.recipient?.unitName].filter(Boolean).join(' · ')],['Response due',r.dueDate],['Status',r.status]]),p(r.subject,'Heading1'),p(r.body),p('Recorded attachments: '+list(r.attachments).map(x=>x.name).join('; ')),signature]
}

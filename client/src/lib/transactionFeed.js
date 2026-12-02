// A deliberately local interchange format, not an official PFMS contract.
export const FEED_LIMIT = 2000
export function parseTransactionFeed(text){
  const parsed=JSON.parse(text)
  if(!Array.isArray(parsed)||!parsed.length||parsed.length>FEED_LIMIT)throw new Error('Choose a JSON array containing 1 to '+FEED_LIMIT+' transactions.')
  return parsed
}
const trim=v=>typeof v==='string'?v.trim():''
const key=(dept,ref)=>JSON.stringify([dept,ref.toUpperCase()])
export function prepareTransactionFeed(payload,rows,ids,now){
  if(!Array.isArray(payload)||!payload.length||payload.length>FEED_LIMIT||ids.length!==payload.length||new Set(ids).size!==ids.length)throw new Error('Invalid transaction batch.')
  const existingIds=new Set(rows.transactions.map(t=>t.id))
  const seen=new Set(rows.transactions.filter(t=>typeof t.refNo==='string').map(t=>key(t.departmentId,t.refNo)))
  return payload.map((raw,i)=>{
    const fail=m=>{throw new Error('Row '+(i+1)+': '+m)}
    if(!raw||typeof raw!=='object'||Array.isArray(raw))fail('Expected a transaction object.')
    const department=trim(raw.departmentId||raw.departmentCode),refNo=trim(raw.refNo),vendor=trim(raw.vendor),date=trim(raw.date)
    const dept=rows.departments.find(d=>(d.id===department||String(d.code).toUpperCase()===department.toUpperCase())&&(d.status||'Active')==='Active')
    if(!department||!dept)fail('Choose an existing active department ID or code.')
    if(!refNo||refNo.length>200||!vendor||vendor.length>300)fail('Enter a reference and vendor.')
    if(typeof raw.amount!=='number'||!Number.isFinite(raw.amount)||Math.round(raw.amount*100)<=0||!Number.isSafeInteger(Math.round(raw.amount*100)))fail('Amount must be a positive rupee number.')
    if(!/^\d{4}-\d{2}-\d{2}(?:T.*(?:Z|[+-]\d{2}:\d{2}))?$/.test(date)||!Number.isFinite(Date.parse(date))||!Number.isFinite(Date.parse(date.slice(0,10)))||new Date(date.slice(0,10)).toISOString().slice(0,10)!==date.slice(0,10))fail('Use a valid ISO date or date-time with timezone.')
    const reference=key(dept.id,refNo)
    if(seen.has(reference))fail('Duplicate department and reference. No rows imported.')
    if(existingIds.has(ids[i]))fail('Record ID collision; retry.')
    seen.add(reference)
    return {id:ids[i],departmentId:dept.id,refNo,vendor,amount:Math.round(raw.amount*100)/100,date:new Date(date).toISOString(),description:trim(raw.description).slice(0,2000),mode:trim(raw.mode).slice(0,60)||'Not specified',source:'Local file import',importedAt:now,anomalyReview:{status:'Pending review',by:null,date:null,note:''}}
  })
}

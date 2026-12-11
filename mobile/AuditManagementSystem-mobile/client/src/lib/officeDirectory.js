import {districtRecord,OFFICE_TYPES,normalizeDistrict} from './upDirectory.js'
const clean=v=>String(v??'').trim()
const key=v=>clean(v).toLowerCase()
const code=v=>clean(v).toUpperCase()
const dateValid=value=>!value||(/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value)
// Existing unit IDs remain authoritative. Never resolve old postings by a name.
export function officeIdentity(dept,unit){
 const district=districtRecord(unit.district)
 return {...unit,departmentId:dept.id,district:district?.name||'',districtId:district?.id||null,
  districtRecord:district,divisionId:district?.divisionId||null,division:district?.division||'',
  locationKind:district?(district.verified?'District':'Unverified'):unit.locationKind==='HQ'?'HQ':'Unspecified',
  officeType:OFFICE_TYPES.includes(unit.officeType)?unit.officeType:OFFICE_TYPES.includes(unit.kind)?unit.kind:'Other',
  parentId:unit.parentId||null,officeCode:unit.officeCode||'',ddoCode:unit.ddoCode||'',
  validFrom:unit.validFrom||'',validTo:unit.validTo||'',status:unit.status||'Active'}
}
export function officeRows(departments){
 return departments.flatMap(dept=>(dept.units||[]).map(unit=>({...officeIdentity(dept,unit),departmentName:dept.name,departmentCode:dept.code,departmentStatus:dept.status||'Active'})))
}
export function unitFields(dept,rows,id,old,form){
 const units=dept.units||[],name=clean(form.name),staffCount=Number(form.staffCount)
 if(!name||!Number.isSafeInteger(staffCount)||staffCount<0)throw new Error('Enter a unit name and valid staff count.')
 const district=normalizeDistrict(form.district),districtInfo=districtRecord(district)
 const locationKind=districtInfo?(districtInfo.verified?'District':'Unverified'):form.locationKind==='HQ'?'HQ':'Unspecified'
 if(!districtInfo&&locationKind!=='HQ'&&(!old||old.district||old.locationKind==='HQ'))throw new Error('Select a district or explicitly choose headquarters / no district.')
 const kind=clean(form.kind),officeType=form.officeType|| (OFFICE_TYPES.includes(kind)?kind:'Other')
 if(![...OFFICE_TYPES,'Other'].includes(officeType))throw new Error('Choose a valid office type.')
 const officeCode=code(form.officeCode),ddoCode=code(form.ddoCode),parentId=clean(form.parentId)||null
 for(const value of [officeCode,ddoCode])if(value&&!/^[A-Z0-9_/-]{1,50}$/.test(value))throw new Error('Office and DDO codes may contain letters, numbers, slash, dash or underscore.')
 if(units.some(u=>u.id!==id&&key(u.name)===key(name)&&(officeIdentity(dept,u).districtId===districtInfo?.id||!officeIdentity(dept,u).districtId&&!districtInfo)))throw new Error('A unit with this name and district already exists.')
 if(officeCode&&units.some(u=>u.id!==id&&code(u.officeCode)===officeCode))throw new Error('This office code already exists in the department.')
 if((rows.departments||[]).some(d=>d.id!==dept.id&&(d.units||[]).some(u=>u.id===id)))throw new Error('Office ID is already used in another department.')
 if(parentId){
  const parent=units.find(u=>u.id===parentId)
  if(!parent||parentId===id||((parent.status||'Active')!=='Active'&&old?.parentId!==parentId))throw new Error('Choose a valid active parent office.')
  const seen=new Set([id]);let cursor=parent
  while(cursor){if(seen.has(cursor.id))throw new Error('Office hierarchy cannot contain a cycle.');seen.add(cursor.id);cursor=units.find(u=>u.id===cursor.parentId)}
 }
 const validFrom=clean(form.validFrom),validTo=clean(form.validTo)
 if(!dateValid(validFrom)||!dateValid(validTo)||validFrom&&validTo&&validFrom>validTo)throw new Error('Enter a valid effective date range.')
 if(!['Active','Inactive'].includes(form.status))throw new Error('Invalid unit status.')
 const before=old&&officeIdentity(dept,old)
 const linked=(rows.audits||[]).some(a=>a.departmentId===dept.id&&a.unitId===id)||(dept.systemStudies||[]).some(s=>s.unitId===id)||(rows.users||[]).some(u=>u.departmentId===dept.id&&u.officeId===id)
 if(before&&linked&&(before.districtId!==(districtInfo?.id||null)||before.parentId!==parentId||before.locationKind!==locationKind))throw new Error('Linked audits, studies or postings exist. Create a new office rather than moving this identity.')
 return {...old,id,departmentId:dept.id,name,head:clean(form.head),staffCount,district:districtInfo?.name||'',districtId:districtInfo?.id||null,
  districtRecord:districtInfo,divisionId:districtInfo?.divisionId||null,locationKind,kind:kind||officeType,officeType,parentId,officeCode,ddoCode,validFrom,validTo,status:form.status}
}
export function parseOfficeImport(text){
 let items
 try{items=JSON.parse(text)}catch{throw new Error('Enter a valid JSON array.')}
 if(!Array.isArray(items)||items.length<1||items.length>200)throw new Error('Import 1 to 200 offices at a time.')
 if(items.some(item=>!item||typeof item!=='object'||Array.isArray(item)))throw new Error('Each office must be an object.')
 const stringFields=['name','head','district','kind','officeType','locationKind','parentId','officeCode','ddoCode','validFrom','validTo','status']
 if(items.some(item=>typeof item.name!=='string'||!item.name.trim()||stringFields.some(k=>item[k]!=null&&typeof item[k]!=='string')||(item.staffCount!=null&&(!Number.isSafeInteger(item.staffCount)||item.staffCount<0))))throw new Error('Each office needs a text name, text metadata and a nonnegative integer staff count.')
 return items.map(item=>({name:item.name,head:item.head||'',district:item.district||'',kind:item.kind||'',officeType:item.officeType||'Other',locationKind:item.locationKind||'',parentId:item.parentId||null,officeCode:item.officeCode||'',ddoCode:item.ddoCode||'',staffCount:item.staffCount??0,validFrom:item.validFrom||'',validTo:item.validTo||'',status:item.status||'Active'}))
}

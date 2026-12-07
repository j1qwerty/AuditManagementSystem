import {officeIdentity} from './officeDirectory.js'
import {UP_DISTRICTS,UP_DIVISIONS,divisionOf,DESIGNATIONS,districtRecord} from './upDirectory.js'
import {ROLES} from './permissions.js'
// Public institution/designation names; local fictional account and posting fixtures.
// Sources and coverage limitations: UP_WORKSPACE_DATA.md. Stable IDs preserve old links.
export const ADDITIONAL_DEPARTMENTS=[
 ['d_demo_iaad','IAAD','Directorate of Internal Accounts and Audit, Uttar Pradesh','Directorate'],
 ['d_demo_treasury','TRY','Directorate of Treasuries, Uttar Pradesh','Treasury'],
 ['d_demo_district','DIST','District Administration','District office'],
 ['d_demo_tax','STAX','State Tax Department','District office'],
 ['d_demo_excise','EXC','Excise Department','District office'],
 ['d_demo_stamp','STAMP','Stamp and Registration','District office'],
 ['d_demo_food','FOOD','Food and Civil Supplies','District office'],
 ['d_demo_secondary','SECED','Secondary Education','District office'],
 ['d_demo_higher','HIGHED','Higher Education','Directorate'],
 ['d_demo_technical','TECHED','Technical Education','Directorate'],
 ['d_demo_labour','LAB','Labour Department','District office'],
 ['d_demo_transport','TRANS','Transport Department','Regional office'],
 ['d_demo_forest','FOREST','Forest Department','Divisional office'],
 ['d_demo_panchayat','PANCH','Panchayati Raj','District office'],
 ['d_demo_coop','COOP','Cooperation Department','District office'],
 ['d_demo_housing','HOUSE','Housing and Urban Planning','Authority / Corporation'],
 ['d_demo_fda','FSDA','Food Safety and Drug Administration','District office'],
 ['d_demo_info','INFO','Information and Public Relations','Directorate'],
 ['d_demo_it','ITEL','IT and Electronics','Directorate'],
 ['d_demo_women','WCD','Child Development Services and Nutrition','District office'],
 ['d_up_women','DW','Women Welfare Department','District office'],
 ['d_up_fisheries','FISH','Fisheries Department','District office'],
 ['d_up_minorities','MINW','Minority Welfare Department','District office'],
 ['d_up_backward','BCW','Backward Classes Welfare Department','District office'],
 ['d_up_disability','DEP','Empowerment of Persons with Disabilities Department','District office'],
 ['d_up_sugar','CANE','Sugarcane Development Department','District office'],
 ['d_up_tourism','TOUR','Tourism Department','District office'],
 ['d_up_economics','DES','Economics and Statistics Division, State Planning Institute','District office'],
 ['d_up_pension','PEN','Pension Directorate, Uttar Pradesh','Directorate'],
 ['d_up_budget','BUD','Financial Management and Budget Directorate','Directorate'],
 ['d_up_electrical','ES','Directorate of Electrical Safety','Regional office'],
 ['d_up_homeguards','HG','Home Guards Department','District office'],
 ['d_up_prisons','PRIS','Prisons Administration and Reform Services Department','Directorate']
]
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'_')
const first=['Aarav','Aditi','Ananya','Dev','Ishita','Kiran','Meera','Naman','Nisha','Pranav','Riya','Samar','Tanya','Varun','Vivek']
const last=['Sharma','Verma','Gupta','Singh','Mishra','Yadav','Tiwari','Srivastava','Saxena','Tripathi','Chauhan','Pandey','Kumar','Joshi','Rai']
// District office names follow documented UP office types; a generated entry is
// a local workspace configuration, not verification of a specific office or incumbent.
const officeHeads={
 DIST:'District Magistrate',TRY:'Treasury Officer',STAX:'Deputy Commissioner, State Tax',
 EXC:'District Excise Officer',STAMP:'Sub Registrar',FOOD:'District Supply Officer',
 SECED:'District Inspector of Schools',LAB:'Assistant Labour Commissioner',TRANS:'Regional Transport Officer',
 FOREST:'Divisional Forest Officer',PANCH:'District Panchayat Raj Officer',COOP:'Assistant Commissioner and Assistant Registrar, Cooperative Societies',
 WCD:'District Programme Officer',DW:'District Probation Officer',FISH:'Assistant Director of Fisheries',
 MINW:'District Minority Welfare Officer',BCW:'District Backward Classes Welfare Officer',
 DEP:'District Divyangjan Empowerment Officer',CANE:'District Cane Officer',TOUR:'District Tourism Officer',
 DES:'District Economics and Statistics Officer',HG:'District Commandant, Home Guards',
 IAAD:'Director, Internal Accounts and Audit',PEN:'Director, Pension',BUD:'Director, Financial Management and Budget',
 ES:'Assistant Director, Electrical Safety',FSDA:'Designated Officer, Food Safety',HOUSE:'Housing Commissioner',
 INFO:'Director, Information and Public Relations',ITEL:'Director, IT and Electronics'
}
const unitLabel=(code,name,kind,d)=>code==='TRY'?'District Treasury Office, '+d:code==='DIST'?'Collectorate, '+d:code==='IAAD'?'Internal audit coordination, '+d:kind==='Divisional office'?(officeHeads[code]||name)+' Office, '+divisionOf(d):kind==='District office'||kind==='Regional office'?(officeHeads[code]||name)+' Office, '+d:name+', Lucknow'
export function buildUPDemoDirectory(password='demo123',now=new Date().toISOString()){
 const sampleDistricts=[...new Set([...UP_DISTRICTS.filter((_,i)=>i%5===0),'Lucknow','Hardoi','Kanpur Nagar','Prayagraj'])]
 const departments=ADDITIONAL_DEPARTMENTS.map(([id,code,name,kind])=>{
  const districts=code==='TRY'||code==='DIST'||code==='IAAD'?UP_DISTRICTS:kind==='Divisional office'?Object.keys(UP_DIVISIONS).map(d=>UP_DIVISIONS[d][0]):kind==='District office'||kind==='Regional office'?sampleDistricts:['Lucknow']
  const headDesignation=code==='IAAD'?officeHeads.IAAD:code==='TRY'?'Director, Treasuries':code==='DIST'?'District Magistrate':kind==='Directorate'?(officeHeads[code]||'Director'):kind==='Authority / Corporation'?(officeHeads[code]||'Managing Director'):'Head of Department'
  return {id,code,name,organizationType:kind==='Authority / Corporation'?kind:['Directorate','Treasury'].includes(kind)?'Directorate':'Department',headName:'',headDesignation,annualBudget:0,employeeCount:0,units:districts.map(d=>officeIdentity({id},{id:id+'_'+slug(d),name:unitLabel(code,name,kind,d),head:officeHeads[code]||headDesignation,staffCount:0,district:d,kind:code==='IAAD'?'Field office':kind==='Regional office'?'Divisional office':kind,status:'Active',revision:0})),contactEmail:'',contactPhone:'',address:'',city:'Lucknow',established:0,lastAuditDate:null,status:'Active',demo:true}
 })
 const users=[]
 function add(id,designation,role,departmentId,district,officeName){
  const i=users.length,dept=departments.find(d=>d.id===departmentId),office=dept?.units.find(u=>u.district===district)
  users.push({id:'u_up_demo_'+id,name:first[i%first.length]+(i>=first.length*last.length?' Prakash':'')+' '+last[Math.floor(i/first.length)%last.length],email:id+'@demo.invalid',password,role,designation,departmentId,district,districtId:districtRecord(district)?.id||null,officeId:office?.id||null,officeName:office?.name||officeName,phone:'',status:'Active',avatarColor:ROLES[role].color,joined:now,lastLogin:null,demo:true})
 }
 for(const [i,d] of UP_DISTRICTS.entries()){
  const key=slug(d)
  add(key+'_auditor',i%2?'Auditor':'Senior Auditor',i%2?'junior':'senior','d_demo_iaad',d,'Internal audit coordination, '+d)
  add(key+'_ddo','Drawing and Disbursing Officer','coordinator','d_demo_district',d,'Collectorate, '+d)
  add(key+'_accounts',i%2?'Accountant':'Assistant Accountant','coordinator','d_demo_treasury',d,'District Treasury Office, '+d)
 }
 for(const [division,districts] of Object.entries(UP_DIVISIONS))add(slug(division)+'_iao','Internal Audit Officer','cao','d_demo_iaad',districts[0],'Internal audit coordination, '+division)
 for(const [i,[designation,,suggestedRole]] of DESIGNATIONS.entries()){
  const dept=suggestedRole==='coordinator'?'d_demo_district':'d_demo_iaad'
  add('hq_'+i,designation,suggestedRole,dept,'Lucknow','Headquarters / departmental office')
 }
 for(const dept of departments.filter(d=>!['d_demo_iaad','d_demo_district','d_demo_treasury'].includes(d.id))){
  const unit=dept.units[0];add(dept.code.toLowerCase()+'_liaison',officeHeads[dept.code]||'Head of Office','coordinator',dept.id,unit.district,unit.name)
 }
 return {departments,users}
}
export function planUPDemoAdditions(rows,fixtures){
 const departments=fixtures.departments.filter(d=>!rows.departments.some(old=>old.id===d.id||String(old.code).toLowerCase()===d.code.toLowerCase()))
 const validDepartments=new Set([...rows.departments,...departments].filter(d=>d.status!=='Inactive').map(d=>d.id))
 const emails=new Set(rows.users.map(u=>String(u.email).toLowerCase()))
 const ids=new Set(rows.users.map(u=>u.id))
 const users=fixtures.users.filter(u=>!ids.has(u.id)&&!emails.has(u.email.toLowerCase())&&validDepartments.has(u.departmentId))
 return {departments,users}
}

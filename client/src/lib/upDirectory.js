// District master: NIC district portal (https://uttarpradesh.s3waas.gov.in/).
// Divisional grouping is administrative geography, not audit jurisdiction.
export const UP_DIVISIONS = {
 Agra:['Agra','Firozabad','Mainpuri','Mathura'],
 Aligarh:['Aligarh','Etah','Hathras','Kasganj'],
 Ayodhya:['Amethi','Ambedkar Nagar','Ayodhya','Barabanki','Sultanpur'],
 Azamgarh:['Azamgarh','Ballia','Mau'],
 Bareilly:['Bareilly','Budaun','Pilibhit','Shahjahanpur'],
 Basti:['Basti','Sant Kabir Nagar','Siddharthnagar'],
 Chitrakoot:['Banda','Chitrakoot','Hamirpur','Mahoba'],
 Devipatan:['Bahraich','Balrampur','Gonda','Shravasti'],
 Gorakhpur:['Deoria','Gorakhpur','Kushinagar','Maharajganj'],
 Jhansi:['Jalaun','Jhansi','Lalitpur'],
 Kanpur:['Auraiya','Etawah','Farrukhabad','Kannauj','Kanpur Dehat','Kanpur Nagar'],
 Lucknow:['Hardoi','Lakhimpur Kheri','Lucknow','Raebareli','Sitapur','Unnao'],
 Meerut:['Bagpat','Bulandshahr','Gautam Buddha Nagar','Ghaziabad','Hapur','Meerut'],
 Mirzapur:['Bhadohi','Mirzapur','Sonbhadra'],
 Moradabad:['Amroha','Bijnor','Moradabad','Rampur','Sambhal'],
 Prayagraj:['Fatehpur','Kaushambi','Pratapgarh','Prayagraj'],
 Saharanpur:['Muzaffarnagar','Saharanpur','Shamli'],
 Varanasi:['Chandauli','Ghazipur','Jaunpur','Varanasi']
}
export const UP_DISTRICTS=Object.freeze(Object.values(UP_DIVISIONS).flat().sort((a,b)=>a.localeCompare(b)))
const rawDistrictKey=value=>String(value||'').trim().replace(/\s+/g,' ').toLowerCase()
 // Explicit aliases only; never fuzzy-match an unfamiliar district or office.
const DISTRICT_ALIASES=Object.freeze({
 allahabad:'prayagraj',faizabad:'ayodhya','jyotiba phule nagar':'amroha',
 'mahamaya nagar':'hathras','kanshiram nagar':'kasganj','sant ravidas nagar':'bhadohi',
 badaun:'budaun',baghpat:'bagpat','siddharth nagar':'siddharthnagar',
 shrawasti:'shravasti','rae bareli':'raebareli','gautam budh nagar':'gautam buddha nagar'
})
export const districtKey=value=>Object.hasOwn(DISTRICT_ALIASES,rawDistrictKey(value))?DISTRICT_ALIASES[rawDistrictKey(value)]:rawDistrictKey(value)
const slug=value=>rawDistrictKey(value).replace(/[^a-z0-9]+/g,'-')
export const UP_DISTRICT_RECORDS=Object.freeze(Object.entries(UP_DIVISIONS).flatMap(([division,districts])=>districts.map(name=>Object.freeze({
 id:'up-'+slug(name),name,division,divisionId:'up-division-'+slug(division),verified:true
}))))
export function districtRecord(value){
 const name=normalizeDistrict(value)
 if(!name)return null
 return UP_DISTRICT_RECORDS.find(d=>districtKey(d.name)===districtKey(name))||
  {id:'other-'+encodeURIComponent(rawDistrictKey(name)),name,division:'',divisionId:null,verified:false}
}
export function normalizeDistrict(value){
 const key=districtKey(value)
 return UP_DISTRICTS.find(d=>districtKey(d)===key)||String(value||'').trim().replace(/\s+/g,' ')
}
export function divisionOf(value){return Object.keys(UP_DIVISIONS).find(k=>UP_DIVISIONS[k].some(d=>districtKey(d)===districtKey(value)))||''}
export function districtOptions(extra=[]){
 const m=new Map(UP_DISTRICTS.map(d=>[districtKey(d),d]))
 for(const raw of extra){const d=normalizeDistrict(raw);if(d&&!m.has(districtKey(d)))m.set(districtKey(d),d)}
 return [...m.values()].sort((a,b)=>a.localeCompare(b))
}
export const DESIGNATIONS=[
 ['State Internal Auditor','राज्य आन्तरिक लेखापरीक्षक','director'],
 ['Director, Internal Accounts and Audit','निदेशक','director'],
 ['Additional Director','अपर निदेशक','director'],
 ['Financial Controller','वित्त नियंत्रक','cao'],
 ['Chief Accounts Officer','मुख्य लेखाधिकारी','cao'],
 ['Chief Audit Officer','मुख्य लेखा परीक्षा अधिकारी','cao'],
 ['Internal Audit Officer','आन्तरिक लेखा परीक्षा अधिकारी','cao'],
 ['Assistant Accounts Officer','सहायक लेखाधिकारी','senior'],
 ['Senior Auditor','ज्येष्ठ लेखा परीक्षक','senior'],
 ['Auditor','लेखा परीक्षक','junior'],
 ['Accountant','लेखाकार','coordinator'],
 ['Assistant Accountant','सहायक लेखाकार','coordinator'],
 ['Principal Secretary / Secretary','प्रमुख सचिव / सचिव','coordinator'],
 ['Head of Department','विभागाध्यक्ष','coordinator'],
 ['Head of Office','कार्यालयाध्यक्ष','coordinator'],
 ['Drawing and Disbursing Officer','आहरण एवं वितरण अधिकारी','coordinator']
]
// Role suggestions are for the demo only. Designation never grants permissions.
export const OFFICE_TYPES=['Headquarters','Directorate','Divisional office','District office','Treasury','Field office','Subordinate office','Authority / Corporation','Institution']

export const ORGANIZATION_TYPES=['Department','Directorate','Authority / Corporation','Institution','Other','Unclassified']

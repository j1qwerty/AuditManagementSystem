import {effectiveActions,ROLES} from './permissions.js'
import {districtRecord} from './upDirectory.js'
import {officeIdentity} from './officeDirectory.js'
import {indiaDay} from './appointmentRules.js'
import {returnPeriod,returnSnapshot} from './returnRules.js'
const prefix='synthetic-v03-'
const list=v=>Array.isArray(v)?v:[]
const day=(now,offset)=>indiaDay(now+offset*86400000)
const stamp=(now,offset)=>new Date(now+offset*86400000).toISOString()
export const DEMO_SCENARIO_STORES=['departments','users','auditees','audits','findings','reports','committees','committeeMeetings','returnPeriods','departmentReturns','files']
export const DEMO_LOGIN_ROLES=[
 ['director','director','Director, Internal Accounts and Audit','state','UP'],
 ['state-forwarder','director','State Internal Auditor','state','UP'],
 ['cao','cao','Chief Audit Officer','department','main'],
 ['chair','cao','Financial Controller','department','main'],
 ['secretary','senior','Assistant Accounts Officer','department','main'],
 ['lead','senior','Senior Auditor','office','one'],
 ['junior','junior','Auditor','office','one'],
 ['ddo','coordinator','Drawing and Disbursing Officer','office','one'],
 ['accounts','coordinator','Accountant','office','one'],
 ['other-office','coordinator','Drawing and Disbursing Officer','office','two'],
 ['other-dept','cao','Internal Audit Officer','department','other']
]
const roleActions={
 director:['audit.finalise','report.approve','planning.manage','returns.period.manage','returns.review','returns.consolidate','returns.state.forward','returns.directive.manage','committee.participate','reference.review','notice.compose','notice.issue','notice.schedule','notice.statewide'],
 cao:['audit.execute','audit.approve','audit.edit','audit.create','finding.close','report.approve','planning.manage','committee.participate','para.dispose','para.authority.approve','para.reopen.request','para.reopen.approve','returns.prepare','reference.manage','reference.review','notice.compose','notice.issue','notice.schedule','reminders.send','reminders.policy','observation.escalate','reminders.referral.request','reminders.referral.approve'],
 senior:['audit.execute','audit.submitReview','finding.create','finding.close','report.create','committee.participate','returns.prepare','reminders.send','correspondence.issue','correspondence.receive'],
 junior:['audit.execute','finding.create'],
 coordinator:['finding.respond','document.upload','observation.update','correspondence.receive','correspondence.issue','returns.directive.respond']
}
export function isolatedScenarioPermissions(records){return records.map(r=>({...r,actions:[...new Set([...r.actions,...(roleActions[r.role]||[]).filter(x=>x.startsWith('reference.')||x.startsWith('correspondence.')||x.startsWith('returns.')||x.startsWith('committee.')||x.startsWith('para.')||x.startsWith('notice.')||x.startsWith('reminders.'))])] }))}
export function buildDemoScenarios(password,permissions=[],now=Date.now()){
 const id=s=>prefix+s,main=id('department'),other=id('other-department'),one=id('office-one'),two=id('office-two'),three=id('office-three')
 const offices=[{id:one,district:'Lucknow',name:'Executive Engineer Office, Minor Irrigation Division, Lucknow'},{id:two,district:'Lucknow',name:'Assistant Engineer Office, Minor Irrigation Subdivision, Lucknow'}].map(o=>({...o,status:'Active',districtId:districtRecord(o.district).id,kind:'District office',staffCount:0,demo:true}))
 const departments=[{id:main,code:'MI',name:'Minor Irrigation Department',status:'Active',units:offices.map(o=>officeIdentity({id:main},o)),organizationType:'Department',headDesignation:'Chief Engineer',systemStudies:[],annualBudget:0,demo:true},{id:other,code:'HORT',name:'Horticulture and Food Processing Department',status:'Active',units:[officeIdentity({id:other},{...offices[0],id:three,name:'District Horticulture Officer Office, Lucknow'})],organizationType:'Department',headDesignation:'Director, Horticulture',systemStudies:[],annualBudget:0,demo:true}]
 const names={director:'Sushil Chandra Joshi','state-forwarder':'Manjari Saxena',cao:'Pradeep Narayan Rai',chair:'Shalini Srivastava',secretary:'Hemant Kumar Verma',lead:'Nitin Prakash Pandey',junior:'Rashmi Tiwari',ddo:'Vijay Kumar Saini',accounts:'Poonam Chauhan','other-office':'Ashok Kumar Dixit','other-dept':'Kavita Saxena'}
 const scopeMap={main,other,one,two},users=DEMO_LOGIN_ROLES.map(([key,role,designation,scopeKind,scope])=>{
  const name=names[key]
  const uid=id(key),departmentId=scope==='other'?other:scopeKind==='state'?null:main,officeId=scopeKind==='office'?scopeMap[scope]:null
  const actions=roleActions[role].filter(x=>effectiveActions(role,permissions).includes(x)),a={id:uid+'-appointment',userId:uid,roleKey:role,side:role==='coordinator'?'auditee':'audit',scopeKind,scopeId:scopeMap[scope]||scope,departmentId,sourceOrderRef:'LOCAL-APPOINTMENT-03 (illustrative)',startDate:'2020-01-01',status:'Active',actions}
  return {id:uid,name,email:'v03-'+key+'@demo.invalid',password,role,designation,departmentId,officeId,officeName:offices.find(x=>x.id===officeId)?.name||'',district:offices.find(x=>x.id===officeId)?.district||'Lucknow',districtId:districtRecord(offices.find(x=>x.id===officeId)?.district||'Lucknow').id,status:'Active',appointmentMode:'Reviewed',activeAppointmentId:a.id,appointments:[a],appointmentRevision:1,avatarColor:ROLES[role].color,phone:'',demo:true,joined:stamp(now,0)}
 })
 const fyStart=Number(day(now,0).slice(0,4))-(Number(day(now,0).slice(5,7))<4?1:0),fy=fyStart+'-'+String(fyStart+1).slice(-2)
 const auditee={id:id('entity'),name:'Minor Irrigation Division, Lucknow',departmentId:main,unitId:one,fiscalYear:fy,eligibility:'Eligible',mandateReference:'LOCAL-PROGRAMME-03 (illustrative)',kind:'Office',riskCategory:'Medium',demo:true}
 const audits=['fieldwork','review','issued'].map((key,i)=>({id:id(key),code:'MI-'+(i+1),title:['Financial audit of minor irrigation works','Review of expenditure and procurement controls','Inspection of minor irrigation accounts'][i],type:'Financial',departmentId:main,departmentName:departments[0].name,unitId:one,unitName:offices[0].name,auditeeId:auditee.id,fiscalYear:fy,programmeKind:'annual',planStatus:'Approved',status:['In Progress','Under Review','Closed'][i],priority:'Medium',startDate:day(now,-40),endDate:day(now,-10),auditPeriod:fy,leadAuditorId:id('lead'),leadAuditorName:users.find(u=>u.id===id('lead')).name,team:[{userId:id('junior'),name:names.junior,role:'Auditor'}],assignmentOrder:{status:'Active',participants:['lead','junior'].map(k=>({userId:id(k),acknowledgedAt:stamp(now,-41),declaration:'No conflict'}))},allocatedBudget:0,estimatedDays:30,objectives:'Local illustrative audit record',scope:'Sample records',riskScore:40,progress:i?100:30,checklist:i?[]:[{id:id('checklist'),item:'Verify expenditure vouchers against sanctioned estimates',category:'Financial controls',status:'Pending',assignedTo:id('junior'),ownerId:id('lead'),dueDate:day(now,4),qualityStatus:'Draft',revision:1,notes:''}],evidence:[],workpapers:[],comments:[],reviewHistory:[],timeline:[],createdAt:stamp(now,-50),startedAt:stamp(now,-40),...(i?{submittedAt:stamp(now,-10),submittedBy:id('lead')}:{}),...(i===2?{completedAt:stamp(now,-8),closedAt:stamp(now,-5)}:{}),demo:true}))
 const issued=audits[2],reportId=id('report')
 const findings=['draft','review','serious','ordinary'].map((key,i)=>{const a=audits[i<2?i:2],issuedFlag=i>=2;return {id:id(key+'-para'),auditId:a.id,auditCode:a.code,departmentId:main,unitId:one,title:['Measurement book entries require reconciliation','Supporting procurement records pending review','Excess payment against sanctioned estimate','Delay in adjustment of advances'][i],description:'Illustrative audit observation; verify supporting vouchers and reconcile the expenditure register.',category:'Financial',severity:i===2?'High':'Medium',status:'Open',amountInvolved:i>=2?1000:0,raisedBy:id('lead'),raisedByName:names.lead,raisedDate:stamp(now,-20),dueDate:day(now,3),lifecycleVersion:1,part:i===2?'II(A)':i===3?'II(B)':'Unclassified',classificationState:issuedFlag?'Issued':i?'Draft':'Draft',source:'Internal',period:fy,revision:1,responses:[],recoveries:[],replyVersions:issuedFlag?[{version:1,state:i===2?'Compliant':'Submitted',text:'Expenditure vouchers reconciled; supporting records submitted for verification.',by:id('accounts'),submittedBy:id('ddo'),submittedAt:stamp(now,-4),...(i===2?{verifiedBy:id('cao'),verifiedAt:stamp(now,-3)}:{})}]:[],confirmedRecoverablePaise:i>=2?100000:null,recoveryAssessmentHistory:i>=2?[{amount:100000,at:stamp(now,-4),by:id('cao'),category:'Recoverable loss'}]:[],recoveryLedger:issuedFlag?[{id:id(key+'-receipt'),kind:'Receipt',state:i===2?'Verified':'Pending',amountPaise:100000,receiptTotalPaise:100000,receiptKey:'synthetic-'+key,reference:'SYN-'+key,head:'2702 - Minor Irrigation',date:day(now,-3),submittedBy:id('ddo'),submittedAt:stamp(now,-3),files:[{id:id(key+'-receipt-file'),name:'recovery-receipt.txt'}],...(i===2?{verifiedBy:id('cao'),verifiedAt:stamp(now,-2)}:{})}]:[],...(issuedFlag?{issuedAt:stamp(now,-5),issuedReportId:reportId,issuedReportVersion:1,officialNumber:i===2?'A-1':'B-1',recipientIds:[id('ddo'),id('accounts')]}:{}),demo:true}})
 const reports=[{id:reportId,auditId:issued.id,departmentId:main,title:'Inspection report: minor irrigation expenditure and accounts',templateName:'Departmental inspection report',templateId:id('report-template'),generatedBy:id('lead'),generatedByName:names.lead,generatedAt:stamp(now,-10),approvedBy:id('cao'),approvedAt:stamp(now,-8),summary:'Local illustrative audit record',history:[],status:'Final',officialInspection:true,version:1,audience:'auditee',issuedAt:stamp(now,-5),issuedBy:id('director'),dispatch:{number:'SYN-IR-03',date:stamp(now,-5),recipientIds:[id('ddo'),id('accounts')],receipts:[]},snapshot:{version:1,scopeVersion:2,renderedAt:stamp(now,-5),inputs:{audits:[issued],departments:[departments[0]],findings:findings.filter(f=>f.issuedAt),observations:[],templates:[{id:id('report-template'),name:'Departmental inspection report',type:'Financial',audience:'auditee',sections:['Header & Audit Reference','Findings & Analysis','Recommendations'],footer:'Local illustrative audit record'}]}},demo:true}]
 const committees=['serious','ordinary'].map(kind=>({id:id(kind+'-committee'),name:kind==='serious'?'Departmental committee for Part II(A) paras':'Departmental committee for Part II(B) paras',kind,departmentId:main,orderRef:'LOCAL-COMMITTEE-03 (illustrative)',startDate:'2020-01-01',endDate:'',cadence:kind==='serious'?'Quarterly':'Monthly',quorum:2,policyRef:'LOCAL-POLICY-03 (illustrative)',recusalPolicy:'Record recusal',votingPolicy:'Record outcome',members:['chair','secretary'].map(key=>({userId:id(key),appointmentId:id(key)+'-appointment',seat:key,name:users.find(u=>u.id===id(key)).name})),demo:true}))
 const committeeMeetings=committees.map(c=>({id:c.id+'-meeting',committeeId:c.id,date:day(now,0),time:'11:00',venue:'Departmental conference room',status:'Scheduled',phase:'Draft agenda',period:c.cadence==='Quarterly'?fyStart+'-Q'+Math.floor(((Number(day(now,0).slice(5,7))+8)%12)/3+1):fyStart+'-M'+day(now,0).slice(5,7),orderRef:c.orderRef,invited:c.members.map(m=>({userId:m.userId,appointmentId:m.appointmentId})),conflicts:[],revision:1,demo:true}))
 const period={...returnPeriod(fyStart-1,'Quarterly',4),id:id('period'),dueDate:fyStart+'-04-15',reference:'LOCAL-RETURN-03 (illustrative)',revision:1,history:[],demo:true}
 const files=['serious','ordinary'].map(key=>({id:id(key+'-receipt-file'),name:'recovery-receipt.txt',blob:new Blob(['Illustrative recovery receipt. Not an official treasury document.'],{type:'text/plain'})}))
 const departmentReturns=[{id:id('return'),periodId:period.id,departmentId:main,version:1,ownerId:id('cao'),ownerName:names.cao,status:'Draft',revision:1,nil:false,narrative:'Review period expenditure, para balances and verified recoveries before submission.',preview:returnSnapshot({audits,findings,reports,annualPlans:[]},main,period),history:[],demo:true}]
 return {departments,users,auditees:[auditee],audits,findings,reports,committees,committeeMeetings,returnPeriods:[period],departmentReturns,files}
}
export function planScenarioAdditions(rows,fixtures){
 const ids=new Set(list(rows.users).map(u=>String(u.email).toLowerCase()))
 const conflicting=list(fixtures.users).some(u=>ids.has(u.email.toLowerCase())&&!list(rows.users).some(x=>x.id===u.id&&x.demo))
 if(conflicting)throw Error('A synthetic email conflicts with an existing account. Nothing was added.')
 for(const store of DEMO_SCENARIO_STORES.filter(x=>x!=='files'))for(const item of list(fixtures[store])){const prior=list(rows[store]).find(x=>x.id===item.id);if(prior&&!prior.demo)throw Error('A non-demo record occupies a scenario ID. Nothing was added.') }
 const result={}
 for(const store of DEMO_SCENARIO_STORES){
  const old=new Set(list(rows[store]).map(x=>typeof x==='string'?x:x.id))
  result[store]=list(fixtures[store]).filter(x=>!old.has(x.id))
 }
 return result
}

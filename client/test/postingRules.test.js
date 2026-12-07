import test from 'node:test'
import assert from 'node:assert/strict'
import {transferPosting,affectedAudits} from '../src/lib/postingRules.js'
import {selectedAppointment,indiaDay} from '../src/lib/appointmentRules.js'
const now=Date.parse('2026-01-20T10:00:00Z')
const old={id:'u',name:'Officer',email:'u@example.com',role:'senior',status:'Active',departmentId:'d',district:'Lucknow',appointmentRevision:0,appointments:[{id:'old',status:'Active'}]}
const admin={id:'admin',name:'Admin',role:'admin',status:'Active'}
const rows={users:[old,admin,{id:'r',name:'Replacement',role:'senior',status:'Active'}],departments:[{id:'d',name:'Dept',units:[{id:'office',name:'Hardoi office',district:'Hardoi'}]}],audits:[{id:'a',departmentId:'d',status:'In Progress',leadAuditorId:'u',team:[],checklist:[{id:'c',assignedTo:'u',status:'Pending'},{id:'done',assignedTo:'u',status:'Completed'}]}],rolePermissions:[]}
const command={revision:0,reason:'Transfer order',postingDepartmentId:'d',postingOfficeId:'office',replacementId:'r',expectedAuditIds:['a'],form:{id:'new',roleKey:'senior',scopeKind:'district',scopeId:'up-hardoi',departmentId:'d',sourceOrderRef:'TEST/1',startDate:indiaDay(now),endDate:'',actions:['audit.execute']}}
test('transfer closes old grants and hands over unfinished assignments without altering completed attribution',()=>{
 const result=transferPosting(old,command,['audit.execute'],rows,admin,now)
 assert.equal(result.user.appointments[0].status,'Revoked')
 assert.equal(selectedAppointment(result.user,now).id,'new')
 assert.equal(result.user.district,'Hardoi')
 assert.equal(result.audits[0].leadAuditorId,'r')
 assert.equal(result.audits[0].checklist[0].assignedTo,'r')
 assert.equal(result.audits[0].checklist[1].assignedTo,'u')
 assert.equal(result.audits[0].assignmentHistory[0].priorLead,'u')
 assert.throws(()=>transferPosting(old,{...command,expectedAuditIds:[]},['audit.execute'],rows,admin,now),/changed/)
})

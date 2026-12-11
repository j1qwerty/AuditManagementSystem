import test from 'node:test'
import assert from 'node:assert/strict'
import {consolidateReturns,consolidationCommand} from '../src/lib/consolidationRules.js'
const now=Date.parse('2027-04-05T10:00:00Z'),actions=['returns.consolidate','returns.state.forward']
const user=(id,scopeKind='state',scopeId='UP')=>({id,name:id,role:'director',status:'Active',appointmentMode:'Reviewed',activeAppointmentId:id+'a',appointments:[{id:id+'a',userId:id,roleKey:'director',side:'audit',scopeKind,scopeId,sourceOrderRef:'GO',startDate:'2026-01-01',status:'Active',actions}]})
const owner=user('owner'),state=user('state'),local=user('local','department','d1'),period={id:'p'}
const ret=(id,departmentId,version,status,closing)=>({id,periodId:'p',departmentId,version,status,snapshot:{auditMetrics:{planned:1},parts:[{part:'II(A)',closing}]}})
const rows={users:[owner,state,local],rolePermissions:[{role:'director',actions}],departments:['d1','d2','d3'].map(id=>({id,name:id})),returnPeriods:[period],departmentReturns:[ret('a','d1',1,'Accepted',1),ret('b','d2',1,'Accepted',2),ret('b2','d2',2,'Draft',99)],returnConsolidations:[]}
test('UP-F02 accepted-only totals, missing coverage, independent forwarding and frozen snapshot',()=>{
 const s=consolidateReturns(rows,period)
 assert.equal(s.accepted,2);assert.equal(s.missing,1);assert.equal(s.parts[0].closing,3);assert.equal(s.incomplete,true)
 const cmd={id:'c',periodId:'p',action:'save',revision:0,reason:'Review',reference:'REF',analysis:'Serious and delay analysis',gapReasons:'d3 missing'}
 assert.throws(()=>consolidationCommand(null,cmd,rows,local,now),/statewide/)
 const draft=consolidationCommand(null,cmd,rows,owner,now)
 const sub=consolidationCommand(draft,{action:'submit',revision:1,reason:'Submit',reference:'SUB'},rows,owner,now)
 assert.throws(()=>consolidationCommand(sub,{action:'forward',revision:2,reason:'Forward',reference:'FOR'},rows,owner,now),/Independent/)
 const forwarded=consolidationCommand(sub,{action:'forward',revision:2,reason:'Forward',reference:'FOR'},rows,state,now)
 assert.equal(forwarded.status,'Forwarded');assert.equal(forwarded.snapshot.parts[0].closing,3)
 const later={...rows,departmentReturns:[...rows.departmentReturns,ret('c','d3',1,'Accepted',7)]}
 assert.equal(consolidateReturns(later,period).parts[0].closing,10);assert.equal(forwarded.snapshot.parts[0].closing,3)
})

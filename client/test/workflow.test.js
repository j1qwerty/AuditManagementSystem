import test from 'node:test'
import assert from 'node:assert/strict'
import {auditTransition,workpaperNext,transitionWorkpaper} from '../src/lib/workflow.js'
const actor={id:'u',name:'Auditor'}
test('W01: planned audit starts and submits once',()=>{
 const a={status:'Planned',reviewHistory:[],checklist:[{status:'Completed'}],evidence:[{fileId:'f'}],workpapers:[{status:'Reviewed'}]}
 const start=auditTransition(a,'start',actor,'','date',{execute:true})
 assert.equal(start.status,'In Progress');assert.equal(start.startedBy,'u')
 assert.throws(()=>auditTransition({...a,...start},'start',actor,'','date',{execute:true}))
 assert.throws(()=>auditTransition(a,'start',actor))
 assert.equal(auditTransition({...a,...start},'submit',actor,'','date',{submit:true}).status,'Under Review')
})
test('W02: preparer and reviewer have separate valid transitions',()=>{
 let wp={status:'Draft'}
 wp=transitionWorkpaper(wp,'Submitted','',actor,true,false)
 assert.deepEqual(workpaperNext(wp.status,true,false),[])
 assert.throws(()=>transitionWorkpaper(wp,'Approved','ok',actor,false,true))
 wp=transitionWorkpaper(wp,'Reviewed','ok',actor,false,true)
 assert.throws(()=>transitionWorkpaper(wp,'Approved','',actor,false,true))
 wp=transitionWorkpaper(wp,'Approved','approved',actor,false,true)
 assert.equal(wp.reviewedById,'u');assert.deepEqual(workpaperNext(wp.status,true,true),[])
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {changeStudy,changeUnit} from '../src/lib/studyRules.js'
const users=[{id:'a',name:'Admin',role:'admin',status:'Active'},{id:'s',name:'Senior',role:'senior',status:'Active'},{id:'c',name:'Coordinator',role:'coordinator',departmentId:'elsewhere',status:'Active'}]
const rows={users,rolePermissions:[]}
const dept={id:'d',status:'Active',units:[]}
const form={process:'Payments',current:'Manual',target:'Digital',gap:'Delay',risk:'Duplicate',control:'Voucher check',assessment:'Effective',recommendation:'Review'}
test('study draft, correction, approval, stale revision and self-review',()=>{
 let d=changeStudy(dept,rows,'s',{id:'x',action:'save',revision:0,form})
 assert.throws(()=>changeStudy(d,rows,'s',{id:'x',action:'save',revision:0,form}),/changed/)
 d=changeStudy(d,rows,'s',{id:'x',action:'submit',revision:1})
 assert.throws(()=>changeStudy(d,rows,'s',{id:'x',action:'approve',revision:2,note:'ok'}))
 d=changeStudy(d,rows,'a',{id:'x',action:'return',revision:2,note:'Fix'})
 d=changeStudy(d,rows,'s',{id:'x',action:'save',revision:3,form})
 d=changeStudy(d,rows,'s',{id:'x',action:'submit',revision:4})
 d=changeStudy(d,rows,'a',{id:'x',action:'approve',revision:5,note:'Accepted'})
 assert.equal(d.systemStudies[0].status,'Approved')
 assert.equal(d.systemStudies[0].history.length,6)
 assert.throws(()=>changeStudy(d,rows,'a',{id:'x',action:'save',revision:6,form}),/draft/)
})
test('units preserve identity and reject duplicates and unauthorized actors',()=>{
 const form={name:'Treasury',district:'Lucknow',staffCount:2,status:'Active'}
 const d=changeUnit(dept,rows,'a',{id:'u',revision:0,form})
 assert.equal(d.units[0].staffCount,2)
 assert.throws(()=>changeUnit(d,rows,'a',{id:'v',revision:0,form}),/already exists/)
 assert.throws(()=>changeUnit(d,rows,'c',{id:'v',revision:0,form}),/permission/)
 assert.equal(changeUnit(d,rows,'a',{id:'u',revision:1,form:{...form,status:'Inactive'}}).units[0].id,'u')
})

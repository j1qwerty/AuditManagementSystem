import test from 'node:test'
import assert from 'node:assert/strict'
import {UP_DISTRICT_RECORDS,districtRecord} from '../src/lib/upDirectory.js'
import {officeIdentity,officeRows,parseOfficeImport} from '../src/lib/officeDirectory.js'
import {changeUnit,applyOfficeImport} from '../src/lib/studyRules.js'
import {validateAccount,accountFields} from '../src/lib/accounts.js'
import {projectUser,buildWorkspaceBackup,parseWorkspaceBackup} from '../src/lib/backup.js'
const admin={id:'a',role:'admin',status:'Active',name:'Admin',email:'a@example.test'}
const dept={id:'d',name:'Department',code:'DEP',status:'Active',units:[]}
const rows={users:[admin],rolePermissions:[],departments:[dept],audits:[]}
const form={name:'Treasury',district:'Lucknow',officeType:'Treasury',staffCount:1,status:'Active'}
const add=(d,id,f=form,r=rows)=>changeUnit(d,r,'a',{id,revision:0,form:f})
test('UP-B01: stable district IDs, explicit aliases and unverified custom records',()=>{
 assert.equal(UP_DISTRICT_RECORDS.length,75)
 assert.equal(new Set(UP_DISTRICT_RECORDS.map(d=>d.id)).size,75)
 assert.deepEqual(districtRecord('Allahabad'),districtRecord('Prayagraj'))
 assert.equal(districtRecord('Kanpur').verified,false)
 assert.notEqual(districtRecord('Kanpur').id,districtRecord('Kanpur Nagar').id)
 assert.equal(districtRecord('Custom Place').id,districtRecord(' custom place ').id)
 assert.equal(districtRecord('Custom Place').divisionId,null)
})
test('UP-B01: legacy projection, distinct office identities, parent cycle and linked geography',()=>{
 const old={id:'old',name:'Legacy'}
 const projected=officeIdentity(dept,old)
 assert.equal(projected.id,'old');assert.equal(projected.locationKind,'Unspecified');assert.equal(old.districtId,undefined)
 let d=add(dept,'u')
 d=add(d,'v',{...form,district:'Hardoi',parentId:'u',officeCode:'H01'})
 assert.equal(d.units[0].districtId,'up-lucknow')
 assert.equal(d.units[1].districtId,'up-hardoi')
 assert.throws(()=>add(d,'w',{...form}),/already exists/)
 assert.throws(()=>add(d,'w',{...form,district:'Unnao',officeCode:'h01'}),/office code/)
 assert.throws(()=>changeUnit(d,rows,'a',{id:'u',revision:1,form:{...form,parentId:'v'}}),/cycle/)
 assert.throws(()=>changeUnit(d,{...rows,audits:[{departmentId:'d',unitId:'u'}]},'a',{id:'u',revision:1,form:{...form,district:'Unnao'}}),/Linked/)
 assert.throws(()=>add(dept,'hq',{...form,district:''}),/headquarters/)
 assert.equal(add(dept,'hq',{...form,district:'',locationKind:'HQ'}).units[0].locationKind,'HQ')
 assert.equal(officeRows([d]).length,2)
})
test('UP-B01: import validates whole batch and old records are not changed',()=>{
 const input=parseOfficeImport(JSON.stringify([{name:'One',district:'Hardoi',officeCode:'1'},{name:'Two',district:'Other place',officeCode:'2'}]))
 const result=applyOfficeImport(dept,rows,'a',input,['u','v'])
 assert.equal(result.units[1].locationKind,'Unverified')
 assert.equal(dept.units.length,0)
 assert.throws(()=>applyOfficeImport(result,rows,'a',input,['u','v']),/already applied/)
 assert.throws(()=>applyOfficeImport(dept,rows,'a',[input[0],input[0]],['x','y']),/already exists/)
 assert.equal(dept.units.length,0)
})
test('UP-B01: registered office link explicitly validated and backed up',()=>{
 const d=add(dept,'u'),r={...rows,departments:[d]}
 const input={name:'Test',email:'u@example.test',role:'coordinator',departmentId:'d',officeName:'Manual',district:'Lucknow',officeId:'u',status:'Active'}
 const u=validateAccount(accountFields(input,null,{id:'u1',defaultPassword:'demo'}),r)
 assert.equal(u.officeName,'Treasury');assert.equal(u.officeId,'u');assert.equal(u.districtId,'up-lucknow')
 assert.equal(projectUser(u).officeId,'u');assert.ok(!Object.hasOwn(projectUser(u),'password'))
 assert.throws(()=>validateAccount({...u,district:'Hardoi'},r),/does not match/)
 assert.throws(()=>validateAccount({...u,officeId:'missing'},r),/active office/)
 const manual=validateAccount({...u,officeId:null,officeName:'Treasury'},r);assert.equal(manual.officeId,null)
})

test('UP-B01: reject malformed imported metadata and preserve explicit links across backup',async()=>{
 for(const item of [{name:1,district:'Hardoi'},{name:'A',district:{}},{name:'A',staffCount:'2'},{name:'A',staffCount:-1}])assert.throws(()=>parseOfficeImport(JSON.stringify([item])),/text name/)
 const d=add(dept,'u'),u={id:'u1',role:'coordinator',status:'Active',name:'Test',email:'u@example.test',departmentId:'d',officeId:'u',district:'Lucknow',districtId:'up-lucknow',password:'private'}
 const backup=await buildWorkspaceBackup({users:[admin,u],departments:[d],files:[]},'AMS')
 const restored=parseWorkspaceBackup(JSON.stringify(backup),['users','departments','files'])
 assert.equal(restored.rows.users[1].officeId,'u');assert.equal(restored.rows.users[1].districtId,'up-lucknow')
 assert.equal(restored.rows.departments[0].units[0].id,'u');assert.ok(!Object.hasOwn(restored.rows.users[1],'password'))
 backup.stores.users[1].officeId='missing'
 assert.throws(()=>parseWorkspaceBackup(backup,['users','departments','files']),/Missing referenced office/)
})

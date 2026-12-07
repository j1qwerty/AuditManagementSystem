import test from 'node:test'
import assert from 'node:assert/strict'
import {UP_DISTRICTS,UP_DIVISIONS,districtOptions,normalizeDistrict,divisionOf} from '../src/lib/upDirectory.js'
import {buildUPDemoDirectory,planUPDemoAdditions} from '../src/lib/upDemoDirectory.js'
test('75 unique districts, 18 divisions and custom choices',()=>{
 assert.equal(UP_DISTRICTS.length,75);assert.equal(new Set(UP_DISTRICTS).size,75)
 assert.equal(Object.keys(UP_DIVISIONS).length,18)
 assert.equal(divisionOf(' hardoi '),'Lucknow')
 assert.equal(normalizeDistrict(' kanpur  nagar '),'Kanpur Nagar')
 assert.equal(districtOptions(['lucknow','Other Place','other place']).length,76)
})
test('demo directory covers all districts, preserves valid references and is additive',()=>{
 const d=buildUPDemoDirectory()
 assert.equal(d.departments.length,33)
 assert.equal(d.users.length,289)
 assert.ok(d.users.every(u=>!/(demo|synthetic)/i.test(u.name+' '+u.designation)))
 assert.equal(d.departments.find(d=>d.id==='d_demo_treasury').units.length,75)
 for(const u of d.users)assert.ok(d.departments.find(dep=>dep.id===u.departmentId)?.units.some(unit=>unit.id===u.officeId))
 assert.equal(new Set(d.users.map(u=>u.id)).size,d.users.length)
 assert.equal(new Set(d.users.map(u=>u.email)).size,d.users.length)
 for(const district of UP_DISTRICTS)assert.equal(d.users.filter(u=>u.district===district).length>=3,true)
 for(const u of d.users)assert.ok(d.departments.some(dep=>dep.id===u.departmentId))
 assert.deepEqual(planUPDemoAdditions(d,d),{departments:[],users:[]})
 const existing={users:[{...d.users[0],name:'Edited'}],departments:[d.departments[0]]}
 const plan=planUPDemoAdditions(existing,d)
 assert.equal(plan.departments.length,32);assert.equal(plan.users.length,288)
 assert.ok(!plan.users.some(u=>u.id===existing.users[0].id))
})

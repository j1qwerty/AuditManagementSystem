import test from 'node:test'
import assert from 'node:assert/strict'
import {planFields,nextAuditSequence,departmentFields,requireAction,references} from '../src/lib/planningRules.js'
const rows={users:[{id:'a',role:'admin',status:'Active'},{id:'s',role:'senior',status:'Active'}],rolePermissions:[],departments:[{id:'d',code:'PWD',name:'Works',status:'Active'}]}
test('W06/F05: validated plan preserves zero and cleared scope',()=>{
 const f={title:'Test',departmentId:'d',startDate:'2026-12-01',duration:2,budgetLakh:0,riskScore:0,leadAuditorId:'s',teamIds:[],scope:''}
 const x=planFields(f,rows);assert.equal(x.riskScore,0);assert.equal(x.scope,'');assert.equal(x.endDate,'2026-12-03T00:00:00.000Z')
 for(const patch of [{startDate:''},{duration:-1},{budgetLakh:-1},{riskScore:101},{teamIds:['s']}])assert.throws(()=>planFields({...f,...patch},rows))
})
test('W07: sequence uses max and persists high-water mark',()=>{
 const a=nextAuditSequence([{code:'FA-2026-003'}],[],'FA',2026);assert.equal(a.code,'FA-2026-004')
 assert.equal(nextAuditSequence([],[a.marker],'FA',2026).code,'FA-2026-005')
})
test('I06/W21-W23: department guard, unique code, preserved metadata, numeric validity',()=>{
 assert.throws(()=>requireAction(rows,'s','department.manage'));assert.ok(requireAction(rows,'a','department.manage'))
 const old={id:'d',lastAuditDate:'2026-01-01',units:[{id:'unit'}]},form={name:'Works',code:' pwd ',annualBudget:0,employeeCount:0}
 const updated=departmentFields(form,old,rows,'d');assert.equal(updated.lastAuditDate,old.lastAuditDate);assert.deepEqual(updated.units,old.units);assert.equal(updated.code,'PWD')
 assert.throws(()=>departmentFields(form,null,rows,'new'));assert.throws(()=>departmentFields({...form,employeeCount:1.2},old,rows,'d'))
 assert.deepEqual(references({findings:[{auditId:'a'}]},'auditId','a'),[['findings',1]])
})

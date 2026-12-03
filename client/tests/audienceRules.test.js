import test from 'node:test'
import assert from 'node:assert/strict'
import {auditSections,projectAudience,fileVisible,publicUser} from '../src/lib/audienceRules.js'
const user={id:'u',role:'coordinator',status:'Active',departmentId:'d',password:'secret'}
const data={users:[user],audits:[{id:'a',departmentId:'d',title:'A',comments:[{text:'private'}],evidence:[{id:'e',fileId:'private'}],workpapers:[{}],checklist:[{}],timeline:[{}]}],findings:[{id:'f'}],observations:[],reports:[{status:'Draft'},{status:'Final'}],documents:[{ownerId:'u',fileId:'shared'}],departments:[]}
test('UP-A05: auditee audience hides internal records and credentials',()=>{const x=projectAudience(data,user);assert.deepEqual(auditSections(user),['overview','requests','findings','observations']);assert.deepEqual(x.audits[0].comments,[]);assert.deepEqual(x.audits[0].workpapers,[]);assert.equal(x.users[0].password,undefined);assert.equal(publicUser(user).password,undefined);assert.equal(fileVisible('private',x,user),false);assert.equal(fileVisible('shared',x,user),true);assert.equal(x.reports.length,1)})

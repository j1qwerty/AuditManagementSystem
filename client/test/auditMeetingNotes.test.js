import test from 'node:test'
import assert from 'node:assert/strict'
import {recordMeeting,meetingWord} from '../src/lib/auditMeetingNotes.js'
import {publicAudit} from '../src/lib/audienceRules.js'
const a={id:'a',code:'A1',status:'In Progress',departmentId:'d',revision:2},actor={id:'admin',name:'Auditor',role:'admin',status:'Active'},form={id:'n',revision:2,type:'Entry',date:'2026-01-01',reference:'M1',attendees:'Auditor and officer',discussion:'Records requested'},rows={audits:[a],departments:[{id:'d'}]},now='2026-01-02T12:00:00.000Z'
test('entry and exit meeting notes are append-only, scoped and frozen after fieldwork',()=>{
 const next=recordMeeting(a,form,rows,actor,now);assert.equal(next.revision,3);assert.equal(next.meetingNotes.length,1);assert.equal(a.meetingNotes,undefined)
 assert.match(JSON.stringify(meetingWord(next,next.meetingNotes[0])),/M1/);assert.throws(()=>meetingWord(a,next.meetingNotes[0]),/Recorded/)
 assert.throws(()=>recordMeeting(next,form,rows,actor,now),/revision/);assert.throws(()=>recordMeeting({...a,status:'Closed'},form,rows,actor,now),/permission/);assert.throws(()=>recordMeeting(a,{...form,date:'2026-01-03'},rows,actor,now),/actual date/);assert.throws(()=>recordMeeting(a,form,rows,{...actor,role:'coordinator'},now),/permission/)
 assert.equal(publicAudit(next,{role:'coordinator',status:'Active'}).meetingNotes,undefined)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {REPORT_SECTIONS,SECTION_PRESETS,validateTemplateSections} from '../src/lib/reportTemplates.js'
test('every template preset consists of distinct supported sections',()=>{
 for(const sections of Object.values(SECTION_PRESETS))assert.equal(validateTemplateSections(sections),sections)
 assert.throws(()=>validateTemplateSections(['Not a rendered section']),/supported/)
 assert.throws(()=>validateTemplateSections(['Header','Header']),/only once/)
 assert.deepEqual(validateTemplateSections(['Legacy'],['Legacy']),['Legacy'])
})

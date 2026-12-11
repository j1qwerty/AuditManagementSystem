// Regenerate both Word guides, the Markdown guide and the scenario manual from versioned sources.
import { readFileSync, writeFileSync } from 'node:fs'
import { PAGES, FLOWS, GUIDE_ROLES } from '../src/lib/guideContent.js'
import { generateGuide, generateScenarios } from './docx-documents.mjs'
const guide=generateGuide(PAGES,FLOWS,GUIDE_ROLES)
writeFileSync(new URL('../../docs/Guide.docx',import.meta.url),guide.bytes)
writeFileSync(new URL('../Guide.docx',import.meta.url),guide.bytes)
writeFileSync(new URL('../GUIDE.md',import.meta.url),guide.md)
const source=readFileSync(new URL('../../docs/workflow_test_scenarios/Audit_Management_System_Test_Scenarios_V0.3.md',import.meta.url),'utf8')
writeFileSync(new URL('../../docs/workflow_test_scenarios/Audit_Management_System_Test_Scenarios_V0.3.docx',import.meta.url),generateScenarios(source))

import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { SECTION_PRESETS, validateTemplateSections } from '../src/lib/reportTemplates.js'
import { transitionReport, eligibleIssuedReports, reviseReport, reportDraftBlocker } from '../src/lib/reportWorkflow.js'
import { projectReportInputs, reportViewInputs } from '../src/lib/reportProjection.js'
import { buildReportBody, safeAccent } from '../src/lib/reportBody.js'
import { buildReportWorkbook, reportSheets } from '../src/lib/reportWorkbook.js'
import { escapeHtml, tableHTML, exportWord, printDocument, buildCSV, normalizeExportRows, buildXLSX, csvEscape } from '../src/lib/exporters.js'
import { buildDocx, DOCX_MIME, docxFilename } from '../src/lib/auditDocx.js'
import { signingPayload, verifySignature, verifyStoredSignature, attachSignature, reportSigningState, canonical } from '../src/lib/digitalSignature.js'
import { evidenceMapUrls } from '../src/lib/evidenceMap.js'
import { referenceCommand, referenceVisible, referenceAuthority, referenceScopes, linkReference, referenceApplicable, linkedReferences } from '../src/lib/referenceRules.js'

describe('Report Templates, Workflow, Projection & Rendering', () => {
  test('template presets validate distinct supported sections', () => {
    for (const sections of Object.values(SECTION_PRESETS)) assert.equal(validateTemplateSections(sections), sections)
    assert.throws(() => validateTemplateSections(['Not a rendered section']), /supported/)
    assert.throws(() => validateTemplateSections(['Header', 'Header']), /only once/)
    assert.deepEqual(validateTemplateSections(['Legacy'], ['Legacy']), ['Legacy'])
  })

  test('report workflow enforces independent roles, frozen snapshots, draft blockers, and concurrency', () => {
    const data = {
      audits: [{ id: 'a', code: 'A1', checklist: Array.from({ length: 17 }, (_, i) => ({ item: 'Unique item ' + i, status: 'Pending' })) }],
      departments: [], templates: [{ id: 't', sections: ['Annexure: Checklist Status', 'Findings & Analysis'] }],
      findings: [{ auditId: 'a', title: 'Original finding' }], observations: []
    }
    const creator = { id: 'c', name: 'Creator' }
    const reviewer = { id: 'r', name: 'Reviewer' }
    const issuer = { id: 'i', name: 'Issuer' }
    let r = { id: 'r1', status: 'Draft', auditId: 'a', templateId: 't', generatedBy: 'c', title: 'Report', version: 1 }
    r = transitionReport(r, 'In Review', creator, '', data, { create: true })
    assert.throws(() => transitionReport(r, 'Approved', creator, 'ok', data, { approve: true }))
    r = transitionReport(r, 'Draft', reviewer, 'correct', data, { approve: true })
    r = transitionReport(r, 'In Review', creator, '', data, { create: true })
    r = transitionReport(r, 'Approved', reviewer, 'ok', data, { approve: true }, '2026-12-01T00:00:00Z')
    r = transitionReport(r, 'Final', issuer, 'issue', data, { issue: true }, '2026-12-02T00:00:00Z')
    const before = buildReportBody(r, data, creator)
    data.findings[0].title = 'Changed'
    data.templates[0].sections = []
    assert.equal(buildReportBody(r, data, reviewer), before)
    assert.match(before, /Original finding/)
    assert.match(before, /Unique item 16/)
    assert.match(before, /Reviewer/)
    assert.match(before, /Issuer/)
    assert.equal(eligibleIssuedReports([r], 'other').length, 0)
    assert.equal(eligibleIssuedReports([r], 'a').length, 1)
    assert.throws(() => transitionReport(r, 'Draft', reviewer, 'x', data, { approve: true }))

    const a = { id: 'a', status: 'Completed', unitId: 'u' }
    assert.equal(reportDraftBlocker(a, true, null, []), '')
    assert.match(reportDraftBlocker({ ...a, status: 'In Progress' }, true, null, []), /completed fieldwork/)
    assert.match(reportDraftBlocker(a, true, null, [{ auditId: 'a', officialInspection: true, status: 'Final' }]), /corrigendum/)

    const draft = { status: 'Draft', version: 2, revision: 4, title: 'Old', history: [] }
    const next = reviseReport(draft, { version: 2, revision: 4, title: 'Revised', summary: 'New', reason: 'Correction' }, { id: 'e', name: 'Editor' })
    assert.equal(next.version, 3)
    assert.equal(next.lastEditedBy, 'e')
    assert.match(next.history[0].notes, /Correction/)
    assert.throws(() => reviseReport(draft, { version: 2, revision: 3, title: 'Stale' }, { id: 'e', name: 'Editor' }), /changed/)
    assert.throws(() => reviseReport({ ...draft, status: 'Final' }, { version: 2, revision: 4, title: 'Invalid' }, { id: 'e', name: 'Editor' }), /Only draft/)
  })

  test('auditee report projection freezes only selected audit and excludes internal remarks', () => {
    const r = { id: 'r', auditId: 'a', departmentId: 'd', templateId: 't', status: 'Approved', audience: 'auditee', approvedBy: 'Reviewer', approvedById: 'reviewer', approvedAt: '2026-01-01', title: 'Report', version: 1 }
    const data = {
      audits: [{ id: 'a', departmentId: 'd', code: 'A', checklist: [{ notes: 'INTERNAL' }], comments: [{ text: 'INTERNAL' }] }, { id: 'b', departmentId: 'other', code: 'SECRET' }],
      departments: [{ id: 'd', name: 'Office' }, { id: 'other', name: 'SECRET' }],
      templates: [{ id: 't', sections: ['Findings & Analysis', 'Risk Ratings', 'Annexure: Checklist Status'] }],
      findings: [{ auditId: 'a', departmentId: 'd', title: 'First', responses: [{ role: 'cao', text: 'INTERNAL' }] }, { auditId: 'b', departmentId: 'other', title: 'SECRET' }, { auditId: 'a', departmentId: 'other', title: 'SECRET' }],
      observations: []
    }
    const issued = transitionReport(r, 'Final', { id: 'issuer', name: 'Issuer' }, 'Issue', data, { issue: true }, '2026-02-01T00:00:00Z')
    assert.equal(issued.snapshot.scopeVersion, 2)
    assert.equal(issued.snapshot.inputs.audits.length, 1)
    assert.equal(issued.snapshot.inputs.findings.length, 1)
    assert.equal(issued.snapshot.inputs.departments.length, 1)
    assert.doesNotMatch(JSON.stringify(issued.snapshot), /SECRET|INTERNAL/)
    data.findings[0].title = 'Changed later'
    assert.equal(reportViewInputs(issued, data, { role: 'coordinator' }).findings[0].title, 'First')
    assert.doesNotMatch(buildReportBody(issued, data, { role: 'coordinator', name: 'Office' }), /SECRET|INTERNAL|Changed later/)
    assert.doesNotMatch(JSON.stringify(reportSheets(issued, data, { role: 'coordinator' })), /SECRET|INTERNAL|Changed later/)
  })

  test('HTML escaping, official inspection narrative rendering, and Word/print literal titles', async () => {
    const value = 'Research & Review <draft>'
    const escaped = 'Research &amp; Review &lt;draft&gt;'
    assert.equal(tableHTML([value], [[value, 0, null]]), `<table><thead><tr><th>${escaped}</th></tr></thead><tbody><tr><td>${escaped}</td><td>0</td><td></td></tr></tbody></table>`)
    assert.equal(escapeHtml('"\'&<>'), '&quot;&#39;&amp;&lt;&gt;')

    const malicious = '<img src=x onerror=alert(1)>'
    const data = {
      audits: [{ id: 'a', code: value, title: value, objectives: malicious, scope: value, fiscalYear: value, checklist: [] }],
      departments: [{ id: 'd', name: value }],
      templates: [{ id: 't', accent: 'red; background:url(https://example.test)', showTOC: true, footer: value, sections: ['Header & Audit Reference', 'Objectives & Scope', 'Department Responses', 'Recommendations', value, 'toString'] }],
      findings: [{ auditId: 'a', title: value, category: value, responses: [{ by: value, text: malicious }] }],
      observations: []
    }
    const html = buildReportBody({ auditId: 'a', departmentId: 'd', templateId: 't', title: value, status: value, version: 1, generatedByName: value }, data, { name: value })
    assert.ok(html.includes(`<h1 style="color:#8b53ac;margin:0">${escaped}</h1>`))
    assert.ok(html.includes(`<b>${escaped}</b><br/>`))
    assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'))
    assert.ok(!html.includes('<img'))
    assert.ok(!html.includes('background:url'))
    assert.ok(!html.includes('&amp;amp;'))
    assert.equal(safeAccent('#036dc9'), '#036dc9')

    const originalDocument = globalThis.document
    const originalWindow = globalThis.window
    const originalCreate = URL.createObjectURL
    const originalRevoke = URL.revokeObjectURL
    const originalTimeout = globalThis.setTimeout
    let blob
    let printed
    try {
      URL.createObjectURL = (v) => { blob = v; return 'blob:fixture' }
      URL.revokeObjectURL = () => {}
      globalThis.setTimeout = (cb) => { cb(); return 0 }
      globalThis.document = { createElement: () => ({ click() {} }), body: { appendChild() {}, removeChild() {} } }
      globalThis.window = { open: () => ({ document: { write(h) { printed = h }, close() {} } }) }
      exportWord('fixture', value, `<p>${escaped}</p>`)
      printDocument(value, `<p>${escaped}</p>`)
      assert.ok((await blob.text()).includes(`<title>${escaped}</title>`))
      assert.ok(printed.includes(`<title>${escaped}</title>`))
    } finally {
      globalThis.document = originalDocument
      globalThis.window = originalWindow
      URL.createObjectURL = originalCreate
      URL.revokeObjectURL = originalRevoke
      globalThis.setTimeout = originalTimeout
    }

    const inspData = {
      audits: [{ id: 'a', departmentId: 'd', code: 'AUD-A', unitName: 'Office', objectives: 'Audit objectives' }],
      departments: [{ id: 'd', name: 'Department' }],
      templates: [{ id: 't', sections: [] }],
      findings: [
        { id: 'f', auditId: 'a', departmentId: 'd', part: 'II(A)', officialNumber: 'A-1', title: 'Frozen finding', description: 'Voucher <missing>', ruleReference: 'Rule 12', amountInvolved: 500, recommendation: 'Furnish voucher' },
        { id: 'b', auditId: 'a', departmentId: 'd', part: 'II(B)', officialNumber: 'B-1', title: 'Second para', description: 'Register unavailable' },
        { id: 'x', auditId: 'other', departmentId: 'd', title: 'OTHER AUDIT' }
      ],
      observations: []
    }
    const r = { id: 'r', officialInspection: true, auditId: 'a', departmentId: 'd', templateId: 't', title: 'Inspection', status: 'Final', version: 1, issuedAt: '2026-01-01', inspection: { authority: 'Order 1', period: 'FY', officeDDO: 'DDO', methodology: 'Sampling', scope: 'Vouchers', limitations: 'None', annexures: 'Annexure 1', previousObjections: 'Prior reply awaited' }, snapshot: { version: 1, scopeVersion: 2, inputs: JSON.parse(JSON.stringify(inspData)) } }
    inspData.findings[0].title = 'CHANGED LIVE'
    const inspHtml = buildReportBody(r, inspData, { role: 'coordinator', name: 'Officer' })
    for (const t of ['Part I', 'Part II(A)', 'Part II(B)', 'Frozen finding', 'Voucher &lt;missing&gt;', 'Rule 12', '500.00', 'Furnish voucher', 'Prior reply awaited', 'Annexure 1', 'Issued snapshot']) {
      assert.ok(inspHtml.includes(t), t)
    }
    assert.doesNotMatch(inspHtml, /CHANGED LIVE|OTHER AUDIT|<missing>|₹500 loss/)
    assert.match(inspHtml, /Amount involved \(INR\).*Not recorded/)

    const summaryHtml = buildReportBody({ auditId: 'a', departmentId: 'd', templateId: 't', title: 'Summary', status: 'Draft', version: 1 }, { audits: [{ id: 'a', departmentId: 'd', code: 'AUD-1', title: 'Sample audit', riskScore: 72 }], departments: [{ id: 'd', name: 'Department' }], templates: [{ id: 't', sections: ['Header', 'Key Findings Summary', 'Risk Rating'] }], findings: [{ id: 'f', auditId: 'a', departmentId: 'd', title: 'Recorded finding', severity: 'High', amountInvolved: 500 }], observations: [] }, { name: 'Officer' })
    for (const v of ['Sample audit', 'Recorded finding', 'High', '72', '500']) assert.ok(summaryHtml.includes(v), v)
    assert.doesNotMatch(summaryHtml, /Legacy section/)
  })
})

describe('Exporters, Workbooks & OOXML Word Packages', () => {
  test('CSV and XLSX exporters handle quoting, formula injection escaping, and typed numbers', async () => {
    assert.equal(buildCSV([['Department', 42, 'Active']], ['Name', 'Staff', 'Status']), '\ufeffName,Staff,Status\r\nDepartment,42,Active')
    assert.equal(buildCSV([{ b: 2, a: 'first' }, { a: 'next', b: 0, c: 'ignored' }], ['a', 'b']), '\ufeffa,b\r\nfirst,2\r\nnext,0')
    assert.deepEqual(normalizeExportRows([{ a: 1, b: 2 }, { b: 3, a: 4 }], ['a', 'b']).body, [[1, 2], [4, 3]])
    assert.equal(buildCSV([['a,"b"\r\nc', 0]], ['Title', 'Amount']), '\ufeffTitle,Amount\r\n"a,""b""\r\nc",0')
    assert.equal(csvEscape('line\rbreak'), '"line\rbreak"')
    for (const value of ['=1+1', '+2+3', '-1+2', '@SUM(1)', '  =1+1', '\t=1+1', '\uFEFF=1+1']) assert.ok(csvEscape(value).startsWith("'"))
    assert.equal(csvEscape(-42), '-42')
    assert.equal(csvEscape(0), '0')

    const { heads, body } = normalizeExportRows([{ name: '=1+1', amount: -42, code: '0012', zero: 0 }], ['name', 'amount', 'code', 'zero'])
    const xml = Buffer.from(await buildXLSX('Fixture', heads, body).arrayBuffer()).toString('utf8')
    assert.match(xml, /<c r="A2" t="inlineStr"><is><t xml:space="preserve">=1\+1<\/t>/)
    assert.match(xml, /<c r="B2"><v>-42<\/v><\/c>/)
    assert.match(xml, /<c r="C2" t="inlineStr"><is><t xml:space="preserve">0012<\/t>/)
    assert.match(xml, /<c r="D2"><v>0<\/v><\/c>/)
    assert.ok(!xml.includes('<f>'))
  })

  test('multi-sheet report workbook produces valid XLSX with frozen snapshots and auditee isolation', async () => {
    const now = '2026-12-02T09:00:00Z'
    const report = { id: 'r1', title: 'Report & <test>', auditId: 'a1', departmentId: 'd1', templateId: 't1', status: 'Draft', version: 2, history: [{ action: 'Draft generated', by: 'Auditor', date: now, notes: '=1+1' }] }
    const data = {
      audits: [{ id: 'a1', code: '0012', title: 'Audit', departmentId: 'd1', checklist: [{ category: 'Cash', item: 'Verify ledger', status: 'Done' }], allocatedBudget: 1234 }, { id: 'a2', code: 'SECRET', departmentId: 'd2' }],
      departments: [{ id: 'd1', name: 'Health' }, { id: 'd2', name: 'Other' }],
      templates: [{ id: 't1', sections: ['Findings & Analysis', 'Compliance Summary', 'Plan Overview'] }],
      findings: [{ auditId: 'a1', departmentId: 'd1', title: '=1+1', paraReference: '0012', amountInvolved: 12500.5, recoveries: [{ amount: 2500.25, reference: 'REC-1', at: now, note: 'Recorded' }], responses: [{ by: 'Officer', date: now, text: 'Reply' }] }, { auditId: 'a2', departmentId: 'd2', title: 'Secret', amountInvolved: 999 }],
      observations: [{ auditId: 'a1', departmentId: 'd1', title: 'Observation', status: 'Open', dueDate: '2026-12-01', departmentResponses: [{ text: 'Action taken', at: now }] }]
    }

    const sheets = reportSheets(report, data, { role: 'admin' }, now)
    const get = (name) => sheets.find((s) => s.name === name)
    assert.deepEqual(sheets.map((s) => s.name), ['Summary', 'Findings', 'Recoveries', 'Department Responses', 'Compliance', 'Compliance Responses', 'Checklist', 'Audit Plan', 'Department Coverage', 'Resource Allocation', 'Workflow History'])
    assert.equal(get('Findings').rows.length, 1)
    assert.equal(get('Findings').rows[0][5], 12500.5)
    assert.deepEqual(get('Summary').rows.find((r) => r[0] === 'Recorded recovery (INR)')[1], { money: 2500.25 })

    const final = { ...report, status: 'Final', issuedBy: 'Director', issuedAt: now, snapshot: { version: 1, renderedAt: now, inputs: structuredClone(data) } }
    const mutated = structuredClone(data)
    mutated.findings[0].amountInvolved = 7
    assert.equal(reportSheets(final, mutated, { role: 'admin' }, '2027-01-01').find((s) => s.name === 'Findings').rows[0][5], 12500.5)
    assert.equal(reportSheets({ ...report, status: 'Final' }, data, {}, now)[0].rows.find((r) => r[0] === 'Data source')[1], 'Legacy final — current data, original issue not retained')

    const bytes = Buffer.from(await buildReportWorkbook(report, data, { role: 'admin' }, now).arrayBuffer())
    const raw = bytes.toString('utf8')
    assert.match(raw, /<sheet name="Findings" sheetId="2"/)
    assert.match(raw, /<c r="F5" s="8"><v>12500.5<\/v><\/c>/)
    assert.match(raw, /<t xml:space="preserve">=1\+1<\/t>/)
    assert.ok(!raw.includes('<f>'))
    assert.ok(!raw.includes('SECRET'))
    const py = "import sys,io,zipfile,xml.etree.ElementTree as E\nz=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))\nassert z.testzip() is None\nfor n in z.namelist():\n if n.endswith(('.xml','.rels')): E.fromstring(z.read(n))\nassert 'xl/worksheets/sheet11.xml' in z.namelist()"
    execFileSync('python3', ['-c', py], { input: bytes })

    const auditeeSheets = reportSheets({ ...final, audience: 'auditee' }, data, { role: 'coordinator' }, now)
    assert.ok(!auditeeSheets.some((s) => ['Checklist', 'Audit Plan', 'Department Coverage', 'Resource Allocation'].includes(s.name)))
    assert.ok(!JSON.stringify(auditeeSheets).includes('SECRET'))
    assert.ok(!JSON.stringify(auditeeSheets.find((s) => s.name === 'Workflow History')).includes('=1+1'))
  })

  test('OOXML Word package emits valid Hindi/English headings, tables, footers, and escapes XML', async () => {
    const unpack = (bytes) => {
      const files = {}
      const buf = Buffer.from(bytes)
      let offset = 0
      while (buf.readUInt32LE(offset) === 0x04034b50) {
        assert.equal(buf.readUInt16LE(offset + 8), 0)
        const length = buf.readUInt32LE(offset + 18)
        const nameLength = buf.readUInt16LE(offset + 26)
        const extra = buf.readUInt16LE(offset + 28)
        const name = buf.subarray(offset + 30, offset + 30 + nameLength).toString()
        const start = offset + 30 + nameLength + extra
        files[name] = buf.subarray(start, start + length).toString('utf8')
        offset = start + length
      }
      assert.equal(buf.readUInt32LE(offset), 0x02014b50)
      return files
    }

    const blob = buildDocx([{ kind: 'paragraph', style: 'Title', text: 'लेखा परीक्षा & audit' }, { kind: 'paragraph', text: 'First\nSecond\tThird' }, { kind: 'table', rows: [['Para', 'Amount'], ['II(A)-1', 0], ['II(B)-2', '₹500']] }])
    assert.equal(blob.type, DOCX_MIME)
    const p = unpack(await blob.arrayBuffer())
    assert.deepEqual(Object.keys(p).sort(), ['[Content_Types].xml', '_rels/.rels', 'word/_rels/document.xml.rels', 'word/document.xml', 'word/footer1.xml', 'word/styles.xml'].sort())
    assert.match(p['word/document.xml'], /लेखा परीक्षा &amp; audit/)
    assert.match(p['word/document.xml'], /<w:tblHeader\/>/)
    assert.match(p['word/styles.xml'], /w:cs="Mangal"/)
    assert.match(p['word/footer1.xml'], /w:instr="PAGE"/)

    const safe = unpack(await buildDocx([{ kind: 'paragraph', text: '<script> & "\u0000\u0001\uD800' }, { kind: 'paragraph', text: 'Audit', style: '"><script>' }]).arrayBuffer())
    assert.match(safe['word/document.xml'], /&lt;script&gt; &amp; &quot;/)
    assert.doesNotMatch(safe['word/document.xml'], /[\u0000\u0001\uD800]|<script>/)
    assert.equal(docxFilename('लेखा/परीक्षा.doc'), 'लेखा_परीक्षा.docx')
    assert.equal(docxFilename(''), 'audit-document.docx')
    assert.throws(() => buildDocx([]), /no content/)
    assert.throws(() => buildDocx([{ kind: 'html', text: 'x' }]), /Unsupported/)
  })
})

describe('Digital Signatures, Evidence Maps & Rule Reference Library', () => {
  test('RSA digital signature verification, tampering rejection, v2 signing policy, and map URLs', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'ams-sign-'))
    try {
      const run = (...args) => execFileSync('openssl', args, { cwd: dir, stdio: 'ignore' })
      run('req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', 'key.pem', '-out', 'cert.pem', '-subj', '/CN=Test DSC only', '-days', '1')
      const report = { id: 'r1', version: 1, status: 'Final', issuedById: 'director', snapshot: { version: 1, inputs: { audits: [{ id: 'a1', title: 'Audit' }] } } }
      writeFileSync(join(dir, 'payload'), await signingPayload(report))
      run('dgst', '-sha256', '-sign', 'key.pem', '-out', 'report.sig', 'payload')
      const cert = readFileSync(join(dir, 'cert.pem'))
      const sig = readFileSync(join(dir, 'report.sig'))
      const verified = await verifySignature(report, cert, sig)
      assert.equal(verified.valid, true)
      assert.equal((await verifySignature({ ...report, version: 2 }, cert, sig)).valid, false)
      assert.equal((await verifySignature({ ...report, snapshot: { version: 1, inputs: { audits: [] } } }, cert, sig)).valid, false)
      const corrupted = Buffer.from(sig)
      corrupted[0] ^= 1
      assert.equal((await verifySignature(report, cert, corrupted)).valid, false)
      await assert.rejects(verifySignature(report, new Uint8Array([48, 0]), sig))

      const { valid, ...record } = verified
      assert.equal(valid, true)
      assert.throws(() => attachSignature(report, reportSigningState(report), record, { id: 'admin' }), /issuing officer/)
      const saved = attachSignature(report, reportSigningState(report), record, { id: 'director' })
      assert.equal((await verifyStoredSignature(saved)).valid, true)
      assert.throws(() => attachSignature(saved, reportSigningState(report), record, { id: 'director' }), /already signed/)
      assert.throws(() => attachSignature({ ...report, version: 2 }, reportSigningState(report), record, { id: 'director' }), /changed/)
      await assert.rejects(signingPayload({ ...report, status: 'Draft' }))
      assert.equal(canonical({ b: 1, a: 2 }), canonical({ a: 2, b: 1 }))
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }

    const rV2 = { id: 'r', version: 1, status: 'Final', issuedById: 'u', snapshot: { version: 1 }, signingFormat: 'AMS-report-signature-v2', revision: 1, dispatch: { number: '1', receipts: [] } }
    const s = reportSigningState(rV2)
    assert.equal(s, reportSigningState({ ...rV2, revision: 2, dispatch: { ...rV2.dispatch, receipts: [{ userId: 'o', receivedAt: 'date' }] } }))
    assert.notEqual(s, reportSigningState({ ...rV2, dispatch: { ...rV2.dispatch, number: '2' } }))
    const old = { ...rV2, signingFormat: undefined }
    assert.notEqual(reportSigningState(old), reportSigningState({ ...old, revision: 2 }))

    const urls = evidenceMapUrls({ latitude: 26.85, longitude: 80.95, accuracy: 25 })
    const map = new URL(urls.embed)
    assert.equal(map.hostname, 'www.openstreetmap.org')
    assert.equal(map.searchParams.get('marker'), '26.85,80.95')
    assert.equal(map.searchParams.get('bbox').split(',').length, 4)
    assert.equal(evidenceMapUrls({ latitude: NaN, longitude: 0 }), null)
    assert.equal(evidenceMapUrls({ latitude: 91, longitude: 0 }), null)
    assert.ok(evidenceMapUrls({ latitude: 0, longitude: 0 }))
  })

  test('rule reference library enforces independent review, historical applicability, clause snapshots, and admin statewide management', () => {
    const now = Date.parse('2026-12-05T10:00:00Z')
    const actions = ['reference.manage', 'reference.review']
    const makeU = (id, scopeId = 'd') => ({
      id, name: id, role: 'cao', status: 'Active', appointmentMode: 'Reviewed', activeAppointmentId: id + 'a',
      appointments: [{ id: id + 'a', userId: id, roleKey: 'cao', side: 'audit', scopeKind: 'department', scopeId, sourceOrderRef: 'GO', startDate: '2026-01-01', status: 'Active', actions }]
    })
    const author = makeU('author')
    const reviewer = makeU('reviewer')
    const outsider = makeU('outside', 'other')
    const audit = { id: 'a', departmentId: 'd', type: 'Financial' }
    const rows = { users: [author, reviewer, outsider], rolePermissions: [{ role: 'cao', actions }], departments: [{ id: 'd', units: [{ id: 'o' }] }, { id: 'other', units: [] }], audits: [audit], ruleReferences: [] }

    const draft = referenceCommand(null, { action: 'save', revision: 0, id: 'r', departmentId: 'd', number: 'GO-1', title: 'Test rule', issuer: 'Synthetic', kind: 'Rule', auditType: 'Any', orderDate: '2026-01-01', effectiveFrom: '2026-01-01', sourceUrl: 'https://example.test/rule', reason: 'Test' }, rows, author, now)
    assert.equal(draft.status, 'Unverified')
    assert.equal(referenceVisible(draft, outsider, rows, now), false)
    assert.throws(() => linkReference({}, draft, audit, '2026-12-05'), /reviewed/)
    const sub = referenceCommand(draft, { action: 'submit', revision: 1, reason: 'Submit' }, rows, author, now)
    assert.throws(() => referenceCommand(sub, { action: 'approve', revision: 2, reason: 'Review', reviewReference: 'Ref' }, rows, author, now), /Independent/)
    const current = referenceCommand(sub, { action: 'approve', revision: 2, reason: 'Review', reviewReference: 'Ref' }, rows, reviewer, now)
    const f = linkReference({ id: 'f', auditId: 'a', departmentId: 'd' }, current, audit, '2026-12-05')
    assert.equal(projectReportInputs({ auditId: 'a', departmentId: 'd' }, { ...rows, findings: [f] }).findings[0].ruleReferenceSnapshot.number, 'GO-1')

    const office = { ...makeU('office'), appointments: [{ ...makeU('office').appointments[0], scopeKind: 'office', scopeId: 'o', departmentId: 'd' }] }
    assert.equal(referenceVisible(current, office, rows, now), true)
    assert.equal(referenceVisible(draft, office, rows, now), false)
    assert.equal(referenceVisible(current, outsider, rows, now), false)

    const oldRule = { id: 'old', familyId: 'family', version: 1, status: 'Superseded', supersededBy: 'new', departmentId: 'd', auditType: 'Any', number: 'GO-1', effectiveFrom: '2020-01-01', reviewReference: 'Verified' }
    const nextRule = { ...oldRule, id: 'new', parentId: 'old', version: 2, status: 'Current', effectiveFrom: '2025-04-01', number: 'GO-2' }
    const family = [oldRule, nextRule]
    assert.equal(referenceApplicable(oldRule, audit, '2025-03-31', family), true)
    assert.equal(referenceApplicable(oldRule, audit, '2025-04-01', family), false)
    assert.equal(referenceApplicable(nextRule, audit, '2025-02-30', family), false)
    const linked = linkReference(linkReference({}, oldRule, audit, '2024-01-01', family, 'Rule 12'), nextRule, audit, '2026-01-01', family, 'Rule 14')
    assert.equal(linkedReferences(linked).length, 2)
    assert.equal(linked.ruleReferenceSnapshot.id, 'old')
    assert.match(linked.ruleReference, /Rule 12.*Rule 14/)

    assert.deepEqual(referenceScopes(author, rows, now).map((s) => s.departmentId), ['d'])
    assert.equal(referenceAuthority(author, 'reference.manage', { departmentId: null }, rows, now), false)
    assert.equal(referenceCommand(draft, { action: 'remove', revision: 1, reason: 'Duplicate draft' }, rows, author, now), null)
    assert.throws(() => referenceCommand(draft, { action: 'remove', revision: 1, reason: 'Duplicate' }, rows, reviewer, now), /scoped author/)

    const admin = { id: 'admin', name: 'Administrator', role: 'admin', status: 'Active' }
    const second = { ...admin, id: 'admin2' }
    assert.deepEqual(referenceScopes(admin, rows, now).map((s) => s.departmentId), [null, 'd', 'other'])
    const aDraft = referenceCommand(null, { action: 'save', revision: 0, id: 'r-admin', departmentId: null, number: 'GO-ADMIN', title: 'Test statewide rule', issuer: 'Synthetic', kind: 'Rule', auditType: 'Any', orderDate: '2026-01-01', effectiveFrom: '2026-01-01', sourceUrl: 'https://example.test/rule', reason: 'Test' }, rows, admin, now)
    const aSub = referenceCommand(aDraft, { action: 'submit', revision: 1, reason: 'Submit' }, rows, admin, now)
    assert.throws(() => referenceCommand(aSub, { action: 'approve', revision: 2, reason: 'Review', reviewReference: 'REF' }, rows, admin, now), /Independent/)
    assert.equal(referenceCommand(aSub, { action: 'approve', revision: 2, reason: 'Review', reviewReference: 'REF' }, rows, second, now).reviewerId, second.id)
    assert.equal(referenceAuthority({ ...admin, status: 'Inactive' }, 'reference.manage', aDraft, rows, now), false)
  })
})

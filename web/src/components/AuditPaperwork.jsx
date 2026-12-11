import { useState, useEffect } from 'react'
import { useData } from '../context/DataContext'
import { AUDIT_PAPERWORK_TYPES, auditPaperworkBlocks, paperworkSource, documentTitle, paperworkBundleTypes } from '../lib/auditPaperwork.js'
import { downloadDocx, buildDocxBundle, reportHtmlBlocks, docxFilename } from '../lib/auditDocx.js'
import { buildReportBody } from '../lib/reportBody.js'
import { download, fmtDate } from '../lib/utils.js'
import { Badge, Empty } from './ui'
import { useReportActions, GenerateReportModal, ReportDetailPanel } from './ReportWorkbench.jsx'
import { Eye, Download, Archive, Plus } from 'lucide-react'

export default function AuditPaperwork({ audit }) {
  const { data, currentUser, can, toast } = useData()
  const [language, setLanguage] = useState('en')
  const [source, setSource] = useState('closure')
  const [kind, setKind] = useState('completion')
  const [preview, setPreview] = useState(null)
  const [bundling, setBundling] = useState(false)
  const [generateOpen, setGenerateOpen] = useState(false)
  const [corrigendum, setCorrigendum] = useState(null)
  const [generating, setGenerating] = useState(false)

  const actions = useReportActions()
  const allowed = currentUser.role !== 'coordinator' && (can('report.create') || can('report.approve') || can('audit.finalise'))
  const reports = data.reports.filter((r) => r.auditId === audit.id && r.departmentId === audit.departmentId)
  const issued = reports.filter((r) => r.status === 'Final')

  const [selectedReportId, setSelectedReportId] = useState(() => reports[0]?.id || null)
  useEffect(() => {
    if (!reports.length) {
      setSelectedReportId(null)
    } else if (!reports.some((r) => r.id === selectedReportId)) {
      setSelectedReportId(reports[0].id)
    }
  }, [reports.length, audit.id])

  const selectedReport = reports.find((r) => r.id === selectedReportId) || reports[0] || null
  const type = AUDIT_PAPERWORK_TYPES.find((t) => t.id === kind)
  const mode = type?.closureOnly ? 'closure' : source

  const handleGenerate = async (form) => {
    if (generating) return
    setGenerating(true)
    try {
      const rec = await actions.generateReportRecord(form)
      setGenerateOpen(false)
      setCorrigendum(null)
      setSelectedReportId(rec.id)
      toast('Report generated as draft')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setGenerating(false)
    }
  }

  const make = () => auditPaperworkBlocks(kind, paperworkSource(audit, data, mode), language)

  const generatePaperwork = () => {
    try {
      if (!allowed) throw Error('Report permission required.')
      const blocks = make()
      downloadDocx(audit.code + ' - ' + documentTitle(kind, language), blocks)
      toast('Editable Word document generated.')
    } catch (error) {
      toast(error.message, 'error')
    }
  }

  const bundle = async () => {
    if (bundling) return
    setBundling(true)
    try {
      if (!allowed) throw Error('Report permission required.')
      const s = paperworkSource(audit, data, 'closure')
      const documents = paperworkBundleTypes(s).map((id) => ({
        title: documentTitle(id, language),
        blocks: auditPaperworkBlocks(id, s, language)
      }))
      const original = issued.find((r) => r.id === s.report?.id && r.version === s.report?.version && r.snapshot?.version === 1)
      if (original) {
        documents.push({
          title: 'Issued inspection report - v' + original.version,
          blocks: reportHtmlBlocks(buildReportBody(original, data, currentUser))
        })
      }
      download(await buildDocxBundle(documents), docxFilename(audit.code + ' - audit paperwork').replace(/\.docx$/, '.zip'))
      toast('Audit paperwork bundle generated.')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBundling(false)
    }
  }

  const inspect = () => {
    try {
      setPreview(make())
    } catch (error) {
      toast(error.message, 'error')
    }
  }

  return (
    <div className="flex-col" style={{ gap: 16 }}>
      <div className="card">
        <div className="card-head">
          <div>
            <h3>Audit Reports</h3>
            <span className="hint">Generate, preview, review, approve, sign, and download reports right inside this audit</span>
          </div>
          {can('report.create') && currentUser.role !== 'coordinator' && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setCorrigendum(null)
                setGenerateOpen(true)
              }}
            >
              <Plus size={14} /> Generate Report
            </button>
          )}
        </div>
        <div className="card-pad">
          {reports.length > 0 ? (
            <div className="sub-item-list">
              {reports.map((r) => {
                const active = selectedReport?.id === r.id
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedReportId(r.id)}
                    className="sub-item flex-between wrap"
                    style={{
                      gap: 10,
                      width: '100%',
                      textAlign: 'left',
                      cursor: 'pointer',
                      borderColor: active ? 'var(--primary)' : undefined,
                      background: active ? 'var(--primary-softer)' : undefined
                    }}
                  >
                    <div>
                      <div className="small bold">{r.title}</div>
                      <div className="tiny muted">
                        {r.templateName} · v{r.version} · {r.generatedByName} · {fmtDate(r.generatedAt)}
                      </div>
                    </div>
                    <div className="action-row">
                      <Badge kind={r.status}>{r.status}</Badge>
                      <span className="tiny bold" style={{ color: active ? 'var(--primary-strong)' : 'var(--text-3)' }}>
                        {active ? 'Selected' : 'Select'}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          ) : (
            <Empty
              title="No reports linked to this audit yet"
              sub="Use Generate Report above to prepare a draft directly from this audit without leaving the workspace."
            />
          )}
        </div>
      </div>

      {selectedReport && (
        <ReportDetailPanel
          key={selectedReport.id}
          report={selectedReport}
          showAuditLink={false}
          onPrepareCorrigendum={(r) => {
            setCorrigendum(r)
            setGenerateOpen(true)
          }}
          onDeleted={(deletedId) => {
            const next = reports.find((r) => r.id !== deletedId)
            setSelectedReportId(next?.id || null)
          }}
        />
      )}

      <div className="card">
        <div className="card-head">
          <h3>Completion Paperwork Generator</h3>
        </div>
        <div className="card-pad">
          {audit.status !== 'Closed' ? (
            <div className="callout info">Completion paperwork becomes available after authorized audit closure.</div>
          ) : !allowed ? (
            <div className="callout">Report generation permission required.</div>
          ) : (
            <>
              <p className="small muted mb-2">
                {audit.closureSnapshot?.version === 1
                  ? 'Original closure snapshot available.'
                  : 'Historical closure: original closure snapshot unavailable. Paperwork will be labeled as current-record reconstruction.'}
              </p>

              <div className="form-grid mb-2">
                <label className="field">
                  Document type
                  <select
                    className="select"
                    aria-label="Document type"
                    value={kind}
                    onChange={(e) => {
                      setKind(e.target.value)
                      setPreview(null)
                    }}
                  >
                    {AUDIT_PAPERWORK_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.en}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  Language
                  <select
                    className="select"
                    aria-label="Language"
                    value={language}
                    onChange={(e) => {
                      setLanguage(e.target.value)
                      setPreview(null)
                    }}
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi</option>
                    <option value="both">Bilingual headings</option>
                  </select>
                </label>
                <label className="field">
                  Data source
                  <select
                    className="select"
                    aria-label="Data source"
                    value={mode}
                    disabled={type?.closureOnly}
                    onChange={(e) => {
                      setSource(e.target.value)
                      setPreview(null)
                    }}
                  >
                    <option value="closure">At audit closure (or labeled historical)</option>
                    <option value="latest">Latest compliance status</option>
                  </select>
                </label>
              </div>

              <div className="action-row">
                <button className="btn btn-secondary" onClick={inspect}>
                  <Eye size={14} /> Preview document content
                </button>
                <button className="btn btn-primary" onClick={generatePaperwork}>
                  <Download size={14} /> Download Word (.docx)
                </button>
                <button className="btn btn-secondary" disabled={bundling} onClick={bundle}>
                  <Archive size={14} /> {bundling ? 'Preparing bundle…' : 'Download all paperwork (.zip)'}
                </button>
              </div>

              {preview && (
                <div className="sub-item-white mt-3" style={{ maxHeight: 540, overflow: 'auto', padding: 14 }}>
                  <p className="tiny muted mb-2">Content preview (not print pagination)</p>
                  {preview.map((b, i) =>
                    b.kind === 'table' ? (
                      <div key={i} className="table-scroll mb-2">
                        <table className="table">
                          <tbody>
                            {b.rows.map((row, j) => (
                              <tr key={j}>
                                {row.map((cell, k) => (j === 0 ? <th key={k}>{cell}</th> : <td key={k}>{cell}</td>))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : b.style === 'Title' || b.style === 'Heading1' ? (
                      <h3 key={i} className="mt-2 mb-1">
                        {b.text}
                      </h3>
                    ) : (
                      <p key={i} className="small" style={{ whiteSpace: 'pre-wrap' }}>
                        {b.text}
                      </p>
                    )
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {generateOpen && can('report.create') && (
        <GenerateReportModal
          data={data}
          original={corrigendum}
          lockedAuditId={audit.id}
          onClose={() => {
            setGenerateOpen(false)
            setCorrigendum(null)
          }}
          onSave={handleGenerate}
          busy={generating}
        />
      )}
    </div>
  )
}

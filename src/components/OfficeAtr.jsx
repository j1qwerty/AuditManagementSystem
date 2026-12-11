import { useState } from 'react'
import { useData } from '../context/DataContext.jsx'
import { officeAtrReports, officeAtrSource, auditPaperworkBlocks, documentTitle } from '../lib/auditPaperwork.js'
import { downloadDocx } from '../lib/auditDocx.js'
import { Download, FileText } from 'lucide-react'

export default function OfficeAtr({ audit }) {
  const { data, currentUser, toast } = useData()
  const [language, setLanguage] = useState('en')
  const [selected, setSelected] = useState('')

  const reports = officeAtrReports(audit, data, currentUser)
  const report = reports.find((r) => r.id === selected) || reports[0]
  if (!report) return null

  const generate = (kind) => {
    try {
      const source = officeAtrSource(audit, data, currentUser, report.id)
      downloadDocx(audit.code + ' - ' + documentTitle(kind, language), auditPaperworkBlocks(kind, source, language))
      toast('Editable action taken report generated.')
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  return (
    <section className="card mt-3">
      <div className="card-head">
        <div className="flex" style={{ gap: 8 }}>
          <FileText size={16} color="var(--brand)" />
          <h3>Action Taken Report (Word)</h3>
        </div>
        <span className="tag mono">v{report.version}</span>
      </div>
      <div className="card-pad">
        <p className="small muted mb-3">
          Use the prefilled format to prepare your reply, or download the submitted responses. This does not submit a reply in the system.
        </p>
        <div className="form-grid mb-3">
          {reports.length > 1 ? (
            <label className="field">
              Issued report
              <select className="select" value={report.id} onChange={(e) => setSelected(e.target.value)}>
                {reports.map((r) => <option key={r.id} value={r.id}>{r.title} · v{r.version}</option>)}
              </select>
            </label>
          ) : (
            <div className="field">
              <label>Issued report</label>
              <div className="small bold" style={{ paddingTop: 6 }}>{report.title} · v{report.version}</div>
            </div>
          )}
          <label className="field">
            Language
            <select aria-label="ATR language" className="select" value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="both">Bilingual headings</option>
            </select>
          </label>
        </div>
        <div className="action-row">
          <button className="btn btn-primary" onClick={() => generate('atr-blank')}>
            <Download size={14} /> Download response format (.docx)
          </button>
          <button className="btn btn-secondary" onClick={() => generate('atr')}>
            <Download size={14} /> Download submitted replies (.docx)
          </button>
        </div>
      </div>
    </section>
  )
}

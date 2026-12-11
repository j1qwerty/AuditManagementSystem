import { useState, useEffect } from 'react'
import { useData } from '../context/DataContext'
import { navigate, useTabMemory, getQuery, useRoute } from '../lib/router'
import { assertSameRevision } from '../lib/commandRules.js'
import {
  Badge, DataTable, PageHead, Modal, Tabs, StatCard, ConfirmDialog, Empty, SectionTitle, IconActionMenu, PrintButton
} from '../components/ui'
import { uid, fmtDate } from '../lib/utils'
import { REPORT_SECTIONS, SECTION_PRESETS, validateTemplateSections } from '../lib/reportTemplates.js'
import { STATUS_FLOW, useReportActions, GenerateReportModal, ReportDetailPanel } from '../components/ReportWorkbench.jsx'
import { DocumentTextIcon } from '@solar-icons/react/linear/document-text'
import { FileText, FileEdit, Clock, CheckCircle2, Send, Edit3, Check, Trash2, ArrowUp, ArrowDown, X, Plus } from 'lucide-react'

export default function Reports() {
  const { data, guardedRecord, currentUser, can, toast } = useData()
  const [tab, setTab] = useTabMemory('reports')
  const [reportStatus, setReportStatus] = useState('all')
  const [reportDept, setReportDept] = useState('all')
  const [reportKind, setReportKind] = useState('all')
  const route = useRoute()
  const [generating, setGenerating] = useState(false)
  const [generateOpen, setGenerateOpen] = useState(getQuery().get('tab') === 'generate')
  const [corrigendum, setCorrigendum] = useState(null)
  const [viewTemplate, setViewTemplate] = useState(null)
  const [editTemplate, setEditTemplate] = useState(null)
  const [confirmDelTemplate, setConfirmDelTemplate] = useState(null)

  const actions = useReportActions()

  useEffect(() => {
    const q = getQuery()
    if (q.get('report')) {
      navigate('/reports/' + encodeURIComponent(q.get('report')))
      return
    }
    const corr = q.get('corrigendum')
    if (corr) {
      const found = data.reports.find((r) => r.id === corr)
      if (found) {
        setCorrigendum(found)
        setGenerateOpen(true)
        setTab('reports')
      }
      return
    }
    if (q.get('tab') === 'generate') {
      setGenerateOpen(true)
      setTab('reports')
    }
  }, [route, data.reports])

  const closeGenerate = () => {
    setGenerateOpen(false)
    setCorrigendum(null)
    if (getQuery().get('tab') === 'generate') navigate('/reports')
  }

  const activeTab = tab === 'templates' ? 'templates' : 'reports'
  const templateManage =
    can('report.template') && (currentUser.appointmentMode !== 'Reviewed' || currentUser.appointment?.scopeKind === 'state')

  const deptName = (id) => (data.departments.find((d) => d.id === id) || {}).name || '—'
  const visibleReports = data.reports.filter(
    (r) =>
      (reportStatus === 'all' || r.status === reportStatus) &&
      (reportDept === 'all' || r.departmentId === reportDept) &&
      (reportKind === 'all' || (reportKind === 'official' ? r.officialInspection : !r.officialInspection))
  )

  const generate = async (form) => {
    if (generating) return
    setGenerating(true)
    try {
      const rec = await actions.generateReportRecord(form)
      closeGenerate()
      setTab('reports')
      setReportStatus('all')
      setReportDept('all')
      setReportKind('all')
      toast('Report generated as draft')
      navigate('/reports/' + encodeURIComponent(rec.id))
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setGenerating(false)
    }
  }

  const saveTemplate = async (form) => {
    const id = form.id || uid('tpl')
    const exists = !!form.id
    try {
      await guardedRecord(
        'templates',
        id,
        [],
        (old, rows, write, actor) => {
          if (actor.appointmentMode === 'Reviewed' && actor.appointment?.scopeKind !== 'state') {
            throw Error('Template changes require statewide authority.')
          }
          if (exists) {
            assertSameRevision(old, editTemplate, [
              'revision', 'name', 'sections', 'accent', 'footer', 'showCover', 'showTOC', 'audience', 'signatureMode', 'signatureAuthority', 'signerFingerprint'
            ])
          } else if (old) {
            throw Error('Template ID already exists.')
          }
          if (!String(form.name || '').trim()) throw Error('Enter a template name.')
          validateTemplateSections(form.sections, old?.sections || [])
          if (form.signatureMode === 'required' && !form.signatureAuthority?.trim()) {
            throw Error('Record the policy authority for required signatures.')
          }
          if (form.signerFingerprint && !/^[a-fA-F0-9]{64}$/.test(form.signerFingerprint.trim())) {
            throw Error('Use a SHA-256 certificate fingerprint (64 hex characters).')
          }
          return {
            ...old,
            id,
            name: form.name,
            description: form.description,
            type: form.type,
            audience: form.audience === 'auditee' ? 'auditee' : 'internal',
            signatureMode: form.signatureMode === 'required' ? 'required' : 'optional',
            signatureAuthority: form.signatureAuthority || '',
            signerFingerprint: String(form.signerFingerprint || '').trim().toLowerCase(),
            sections: form.sections,
            accent: form.accent,
            footer: form.footer,
            showCover: form.showCover,
            showTOC: form.showTOC,
            revision: (old?.revision || 0) + 1
          }
        },
        { actions: ['report.template'], logAction: exists ? 'Updated report template' : 'Created report template', logDetail: form.name }
      )
      setEditTemplate(null)
      toast(exists ? 'Template updated' : 'Template created')
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const tabs = [
    { key: 'reports', label: 'Reports', count: data.reports.length },
    { key: 'templates', label: 'Templates', count: data.templates.length }
  ]

  return (
    <div>
      <PageHead
        title="Audit Reports"
        sub="Prepare a draft, send it for independent review, approve and issue the final report"
        actions={
          can('report.create') ? (
            <button
              className="btn btn-primary"
              onClick={() => {
                setCorrigendum(null)
                setGenerateOpen(true)
              }}
            >
              <Plus size={14} /> Generate Report
            </button>
          ) : null
        }
      />
      <Tabs tabs={tabs} active={activeTab} onChange={setTab} />

      {activeTab === 'reports' && (
        <div>
          <div className="grid grid-5 mb-3">
            <StatCard
              label="All Reports"
              icon={{ glyph: <FileText size={16} />, color: '#70428a' }}
              value={data.reports.length}
              strip="#8b53ac"
              foot="in the registry"
              onClick={() => {
                setReportStatus('all')
                setReportDept('all')
                setReportKind('all')
              }}
            />
            <StatCard
              label="Drafts"
              icon={{ glyph: <FileEdit size={16} />, color: '#8d7f9a' }}
              value={data.reports.filter((r) => r.status === 'Draft').length}
              strip="#8d7f9a"
              foot="being prepared"
              onClick={() => setReportStatus('Draft')}
            />
            <StatCard
              label="In Review"
              icon={{ glyph: <Clock size={16} />, color: '#b45f06' }}
              value={data.reports.filter((r) => r.status === 'In Review').length}
              strip="#d97706"
              foot="awaiting review"
              onClick={() => setReportStatus('In Review')}
            />
            <StatCard
              label="Approved"
              icon={{ glyph: <Check size={16} />, color: '#036dc9' }}
              value={data.reports.filter((r) => r.status === 'Approved').length}
              strip="#0488fb"
              foot="ready for issue"
              onClick={() => setReportStatus('Approved')}
            />
            <StatCard
              label="Issued"
              icon={{ glyph: <CheckCircle2 size={16} />, color: '#0b7f58' }}
              value={data.reports.filter((r) => r.status === 'Final').length}
              strip="#0f9d6e"
              foot="final reports"
              onClick={() => setReportStatus('Final')}
            />
          </div>
          <DataTable
            rows={visibleReports}
            columns={[
              {
                key: 'title',
                label: 'Report',
                sortable: true,
                render: (r) => (
                  <div style={{ maxWidth: 320 }}>
                    <div className="cell-strong ellipsis" title={r.title}>
                      {r.title}
                    </div>
                    <div className="cell-sub">
                      {r.templateName} · v{r.version} · {deptName(r.departmentId)}
                    </div>
                    {r.status === 'Final' && (
                      <div className="cell-sub">{r.digitalSignature ? 'Detached signature attached' : 'Unsigned'}</div>
                    )}
                  </div>
                )
              },
              { key: 'status', label: 'Status', sortable: true, render: (r) => <Badge kind={r.status}>{r.status}</Badge> },
              { key: 'generatedByName', label: 'Generated By', sortable: true },
              {
                key: 'generatedAt',
                label: 'Generated',
                sortable: true,
                sort: (r) => r.generatedAt,
                render: (r) => <span className="small nowrap">{fmtDate(r.generatedAt)}</span>
              },
              { key: 'approvedBy', label: 'Approved By', sortable: true, render: (r) => r.approvedBy || '—' },
              {
                key: '__actions',
                label: '',
                render: (r) => (
                  <div className="row-actions">
                    <button className="btn btn-secondary btn-sm" title="Open report" onClick={() => navigate(`/reports/${r.id}`)}>
                      View
                    </button>
                    <IconActionMenu
                      title={`Download “${r.title}” — choose format`}
                      items={[
                        { label: 'PDF (print / save)', icon: <DocumentTextIcon size={15} />, onClick: () => actions.exportPdf(r) },
                        { label: 'Word (.docx)', icon: <DocumentTextIcon size={15} />, onClick: () => actions.exportDoc(r) },
                        { label: 'Excel (.xlsx)', icon: <DocumentTextIcon size={15} />, onClick: () => actions.exportExcel(r) }
                      ]}
                    />
                    {actions.may(r, 'report.create') && r.status === 'Draft' && (
                      <button className="btn-icon" title="Edit / revise draft" aria-label="Edit / revise draft" onClick={() => actions.beginRevision(r)}>
                        <Edit3 size={14} />
                      </button>
                    )}
                    {actions.available(r).includes('In Review') && (
                      <button
                        className="btn-icon"
                        title="Send for review"
                        aria-label="Send for review"
                        onClick={() => {
                          actions.setStatusChange({ report: r, newStatus: 'In Review' })
                          actions.setRemarks('')
                        }}
                      >
                        <Send size={14} />
                      </button>
                    )}
                    {actions.available(r).includes('Approved') && (
                      <button
                        className="btn-icon"
                        title="Approve"
                        aria-label="Approve"
                        onClick={() => {
                          actions.setStatusChange({ report: r, newStatus: 'Approved' })
                          actions.setRemarks('')
                        }}
                      >
                        <Check size={14} />
                      </button>
                    )}
                    {actions.available(r).includes('Final') && (
                      <button
                        className="btn-icon"
                        title="Mark final"
                        aria-label="Mark final"
                        onClick={() => {
                          actions.setStatusChange({ report: r, newStatus: 'Final' })
                          actions.setRemarks('')
                        }}
                      >
                        <CheckCircle2 size={14} />
                      </button>
                    )}
                    {actions.may(r, 'report.create') && ['Draft', 'In Review'].includes(r.status) && (
                      <button className="btn-icon danger" title="Delete" aria-label="Delete" onClick={() => actions.setDeleteTarget(r)}>
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                )
              }
            ]}
            searchKeys={['title', 'templateName', 'status', 'generatedByName', (r) => deptName(r.departmentId)]}
            searchPlaceholder="Search reports…"
            filters={[
              {
                label: 'Report status',
                value: reportStatus,
                onChange: setReportStatus,
                options: [{ value: 'all', label: 'All statuses' }, ...STATUS_FLOW.map((value) => ({ value, label: value }))]
              },
              {
                label: 'Report department',
                value: reportDept,
                onChange: setReportDept,
                options: [{ value: 'all', label: 'All departments' }, ...data.departments.map((d) => ({ value: d.id, label: d.name }))]
              },
              {
                label: 'Report kind',
                value: reportKind,
                onChange: setReportKind,
                options: [
                  { value: 'all', label: 'All report kinds' },
                  { value: 'official', label: 'Official inspection' },
                  { value: 'other', label: 'Other reports' }
                ]
              }
            ]}
            rowClick={(r) => navigate(`/reports/${r.id}`)}
            csvName="reports"
            emptyTitle="No reports yet"
            emptySub="Generate a report from any completed audit."
          />
        </div>
      )}

      {activeTab === 'templates' && (
        <div>
          <div className="flex-between mb-2">
            <span className="muted small">Templates define the sections, cover options, and styling used when generating reports.</span>
            {templateManage && (
              <button className="btn btn-primary" onClick={() => setEditTemplate({ new: true })}>
                <Plus size={14} /> New Template
              </button>
            )}
          </div>
          <div className="grid grid-3">
            {data.templates.map((t) => (
              <div
                key={t.id}
                className="card card-hover"
                style={{ cursor: 'pointer' }}
                onClick={() => setViewTemplate(t)}
                title="Open template preview"
              >
                <div style={{ height: 4, background: t.accent || '#8b53ac' }} />
                <div className="card-pad">
                  <div className="flex-between">
                    <h3 style={{ fontSize: 14.5 }}>{t.name}</h3>
                    <span className="tag">{t.type}</span>
                  </div>
                  <p className="muted small" style={{ minHeight: 34 }}>
                    {t.description}
                  </p>
                  <div className="flex wrap mb-2" style={{ gap: 5 }}>
                    {t.sections.slice(0, 4).map((s, i) => (
                      <span key={i} className="tag" style={{ background: 'var(--surface-2)', color: 'var(--text-3)', borderColor: 'var(--border)' }}>
                        {s}
                      </span>
                    ))}
                    {t.sections.length > 4 && (
                      <span className="muted tiny" style={{ alignSelf: 'center' }}>
                        +{t.sections.length - 4} more
                      </span>
                    )}
                  </div>
                  <div className="flex-between">
                    <span className="muted tiny">
                      {t.showCover ? 'Cover page' : 'No cover'} · {t.showTOC ? 'with contents' : 'no contents'}
                    </span>
                    <span className="flex" style={{ gap: 5 }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          setViewTemplate(t)
                        }}
                      >
                        View
                      </button>
                      {templateManage && (
                        <button
                          className="btn-icon"
                          title="Edit template"
                          aria-label="Edit template"
                          onClick={(e) => {
                            e.stopPropagation()
                            setEditTemplate(t)
                          }}
                        >
                          <Edit3 size={14} />
                        </button>
                      )}
                      {templateManage && (
                        <button
                          className="btn-icon danger"
                          title="Delete template"
                          aria-label="Delete template"
                          onClick={(e) => {
                            e.stopPropagation()
                            setConfirmDelTemplate(t)
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {generateOpen && can('report.create') && (
        <GenerateReportModal
          data={data}
          original={corrigendum}
          initialAuditId={getQuery().get('audit')}
          onClose={closeGenerate}
          onSave={generate}
          busy={generating}
        />
      )}

      {viewTemplate && (
        <TemplatePreviewModal
          template={viewTemplate}
          onClose={() => setViewTemplate(null)}
          onEdit={
            templateManage
              ? () => {
                  setViewTemplate(null)
                  setEditTemplate(viewTemplate)
                }
              : null
          }
        />
      )}

      {editTemplate && (
        <TemplateModal
          template={editTemplate.new ? null : editTemplate}
          onClose={() => setEditTemplate(null)}
          onSave={saveTemplate}
        />
      )}

      {actions.modals()}

      <ConfirmDialog
        open={!!confirmDelTemplate}
        onClose={() => setConfirmDelTemplate(null)}
        title="Delete template"
        danger
        confirmLabel="Delete"
        message={`Delete the "${confirmDelTemplate?.name || ''}" template? Templates used by reports without a snapshot cannot be deleted.`}
        onConfirm={async () => {
          try {
            await guardedRecord(
              'templates',
              confirmDelTemplate.id,
              ['reports'],
              (old, rows, write, actor) => {
                if (actor.appointmentMode === 'Reviewed' && actor.appointment?.scopeKind !== 'state') {
                  throw Error('Template changes require statewide authority.')
                }
                assertSameRevision(old, confirmDelTemplate, ['revision', 'name', 'sections'])
                if (rows.reports.some((r) => r.templateId === old.id && !r.snapshot)) {
                  throw Error('This template is still used by reports without a snapshot.')
                }
                return null
              },
              { actions: ['report.template'], logAction: 'Deleted report template', logDetail: confirmDelTemplate.name }
            )
            setConfirmDelTemplate(null)
            toast('Template deleted')
          } catch (e) {
            toast(e.message, 'error')
          }
        }}
      />
    </div>
  )
}

export function ReportDetail({ id }) {
  const { data } = useData()
  const viewReport = data.reports.find((r) => r.id === id) || null

  if (!viewReport) {
    return (
      <div>
        <PageHead backTo="/reports" title="Report not found" sub="It may have been deleted, or you followed a stale link." />
        <Empty icon="?" title="Report unavailable" sub="This report is outside your current scope or no longer exists.">
          <button className="btn btn-secondary" onClick={() => navigate('/reports')}>
            Back to audit reports
          </button>
        </Empty>
      </div>
    )
  }

  return (
    <div>
      <PageHead
        backTo="/reports"
        backLabel="Back to audit reports"
        title={viewReport.title}
        sub={`${viewReport.templateName} · v${viewReport.version} · ${viewReport.status}`}
        actions={<PrintButton label="Print" title="Print this report (or save as PDF)" />}
      />
      <ReportDetailPanel report={viewReport} showAuditLink onDeleted={() => navigate('/reports')} />
    </div>
  )
}

function TemplatePreviewModal({ template, onClose, onEdit }) {
  return (
    <Modal
      open
      onClose={onClose}
      title={template.name}
      sub={template.type}
      size="md"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
          {onEdit && (
            <button className="btn btn-primary" onClick={onEdit}>
              <Edit3 size={14} /> Edit template
            </button>
          )}
        </>
      }
    >
      <div style={{ height: 4, background: template.accent || '#8b53ac', borderRadius: 4, marginBottom: 12 }} />
      <p className="muted small" style={{ marginTop: 0 }}>
        {template.description}
      </p>
      <SectionTitle>Sections ({template.sections.length})</SectionTitle>
      <ol className="small" style={{ margin: '8px 0 14px', paddingLeft: 20, lineHeight: 1.6 }}>
        {template.sections.map((s, i) => (
          <li key={i}>
            {s}
            {!REPORT_SECTIONS.includes(s) && <span className="muted small"> (legacy section)</span>}
          </li>
        ))}
      </ol>
      <div className="flex wrap" style={{ gap: 6 }}>
        <span className="tag">{template.showCover ? 'Cover page' : 'No cover'}</span>
        <span className="tag">{template.showTOC ? 'With contents' : 'No contents'}</span>
        <span className="tag">Accent {template.accent || '#8b53ac'}</span>
      </div>
      <p className="small muted mt-2">
        Audience: {template.audience === 'auditee' ? 'Audited office' : 'Internal audit'} · Signature policy:{' '}
        {template.signatureMode === 'required' ? 'Required before closure' : 'Optional'}
      </p>
      {template.footer && (
        <p className="muted tiny mt-2">
          <b>Footer:</b> {template.footer}
        </p>
      )}
    </Modal>
  )
}

function TemplateModal({ template, onClose, onSave }) {
  const isNew = !template
  const [f, setF] = useState(() => ({
    id: template ? template.id : null,
    name: template ? template.name : '',
    description: template ? template.description : '',
    type: template ? template.type : 'Detailed',
    audience: template?.audience || 'internal',
    signatureMode: template?.signatureMode || 'optional',
    signatureAuthority: template?.signatureAuthority || '',
    signerFingerprint: template?.signerFingerprint || '',
    sections: template ? [...template.sections] : ['Header & Audit Reference', 'Objectives & Scope', 'Findings & Analysis', 'Recommendations'],
    accent: template ? template.accent : '#8b53ac',
    footer: template ? template.footer : 'Audit & Compliance Wing - Confidential',
    showCover: template ? template.showCover : true,
    showTOC: template ? template.showTOC : false
  }))
  const [newSection, setNewSection] = useState('')
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const move = (i, dir) => {
    const s = [...f.sections]
    const j = i + dir
    if (j < 0 || j >= s.length) return
    ;[s[i], s[j]] = [s[j], s[i]]
    set('sections', s)
  }
  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? 'New Report Template' : `Edit Template — ${template.name}`}
      size="lg"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" disabled={!f.name.trim() || f.sections.length === 0} onClick={() => onSave(f)}>
            Save Template
          </button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field span-all">
          <label>
            Template name <span className="req">*</span>
          </label>
          <input className="input" value={f.name} onChange={(e) => set('name', e.target.value)} />
        </div>
        <div className="field">
          <label>Type</label>
          <select className="select" value={f.type} onChange={(e) => set('type', e.target.value)}>
            {['Executive', 'Detailed', 'Compliance', 'Performance', 'Planning'].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Accent colour</label>
          <div className="flex" style={{ gap: 8 }}>
            {['#8b53ac', '#036dc9', '#0f9d6e', '#d97706', '#ff3381', '#70428a'].map((c) => (
              <span
                key={c}
                data-demo-accent={c}
                onClick={() => set('accent', c)}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 8,
                  background: c,
                  cursor: 'pointer',
                  outline: f.accent === c ? '2.5px solid var(--text)' : 'none',
                  outlineOffset: 2
                }}
              />
            ))}
          </div>
        </div>
        <div className="field span-all">
          <label>Report audience</label>
          <select className="select" value={f.audience} onChange={(e) => set('audience', e.target.value)}>
            <option value="internal">Internal audit</option>
            <option value="auditee">Audited office (issued only)</option>
          </select>
          <p className="small muted">Office reports omit internal work papers, portfolio sections and review remarks.</p>
        </div>
        <div className="field span-all">
          <label>Detached signature policy (inspection reports)</label>
          <select className="select" value={f.signatureMode} onChange={(e) => set('signatureMode', e.target.value)}>
            <option value="optional">Optional / unsigned prototype</option>
            <option value="required">Required before audit closure</option>
          </select>
          <label>Policy authority / order</label>
          <input className="input" value={f.signatureAuthority} onChange={(e) => set('signatureAuthority', e.target.value)} />
          <label>Authorized certificate SHA-256 (optional)</label>
          <input className="input" value={f.signerFingerprint} onChange={(e) => set('signerFingerprint', e.target.value)} />
          <p className="small muted">Local detached verification is not certificate trust validation.</p>
        </div>
        <div className="field span-all">
          <label>Description</label>
          <textarea className="textarea" value={f.description} onChange={(e) => set('description', e.target.value)} />
        </div>
        <div className="field span-all">
          <label>Sections ({f.sections.length})</label>
          <div className="flex-between wrap mb-2">
            <span className="muted small">Choose sections with real report content and arrange them in order.</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => set('sections', [...(SECTION_PRESETS[f.type] || SECTION_PRESETS.Detailed)])}>
              Use {f.type} preset
            </button>
          </div>
          <div className="flex-col" style={{ gap: 6 }}>
            {f.sections.map((s, i) => (
              <div key={i} className="flex-between" style={{ border: '1px solid var(--border)', borderRadius: 8, padding: '6px 10px' }}>
                <span className="small">
                  <span className="muted">{i + 1}.</span> {s}
                  {!REPORT_SECTIONS.includes(s) && <span className="cell-sub">Legacy section without renderer</span>}
                </span>
                <span className="flex" style={{ gap: 3 }}>
                  <button type="button" className="btn-icon" style={{ width: 24, height: 24 }} title="Move up" aria-label="Move up" onClick={() => move(i, -1)}>
                    <ArrowUp size={12} />
                  </button>
                  <button type="button" className="btn-icon" style={{ width: 24, height: 24 }} title="Move down" aria-label="Move down" onClick={() => move(i, 1)}>
                    <ArrowDown size={12} />
                  </button>
                  <button
                    type="button"
                    className="btn-icon danger"
                    style={{ width: 24, height: 24 }}
                    title="Remove"
                    aria-label="Remove"
                    onClick={() => set('sections', f.sections.filter((_, x) => x !== i))}
                  >
                    <X size={12} />
                  </button>
                </span>
              </div>
            ))}
          </div>
          <div className="flex mt-1" style={{ gap: 8 }}>
            <select className="select" aria-label="Report section" style={{ flex: 1 }} value={newSection} onChange={(e) => setNewSection(e.target.value)}>
              <option value="">Choose a report section</option>
              {REPORT_SECTIONS.filter((s) => !f.sections.includes(s)).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <button
              className="btn btn-secondary"
              disabled={!newSection || f.sections.includes(newSection)}
              onClick={() => {
                set('sections', [...f.sections, newSection])
                setNewSection('')
              }}
            >
              + Add
            </button>
          </div>
        </div>
        <div className="field">
          <label>Footer text</label>
          <input className="input" value={f.footer} onChange={(e) => set('footer', e.target.value)} />
        </div>
        <div className="field">
          <label>Options</label>
          <div className="flex-col" style={{ gap: 6 }}>
            <label className="checkbox-row">
              <input type="checkbox" checked={f.showCover} onChange={(e) => set('showCover', e.target.checked)} /> Include cover page
            </label>
            <label className="checkbox-row">
              <input type="checkbox" checked={f.showTOC} onChange={(e) => set('showTOC', e.target.checked)} /> Include table of contents
            </label>
          </div>
        </div>
      </div>
    </Modal>
  )
}

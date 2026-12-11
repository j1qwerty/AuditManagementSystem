import { useState } from 'react'
import { useData } from '../context/DataContext'
import { navigate } from '../lib/router'
import { inspectionFields, inspectionContent, approveInspection, issueInspection, acknowledgeInspection } from '../lib/inspectionRules.js'
import { assertAuditParent, assertSameRevision } from '../lib/commandRules.js'
import { canAction } from '../lib/permissions.js'
import { requireAction } from '../lib/planningRules.js'
import { assertScope, canAccess } from '../lib/scopeRules.js'
import { uid, fmtDate, fmtDateTime } from '../lib/utils'
import { printDocument } from '../lib/exporters'
import { downloadReportDocx } from '../lib/auditDocx.js'
import { downloadReportWorkbook } from '../lib/reportWorkbook.js'
import { buildReportBody } from '../lib/reportBody'
import { reportViewHistory } from '../lib/reportProjection.js'
import { transitionReport, reviseReport, reportDraftBlocker, reportTransitions } from '../lib/reportWorkflow.js'
import ReportSignature from './ReportSignature.jsx'
import { Badge, Modal, ConfirmDialog, SectionTitle, MenuButton } from './ui'
import { DocumentTextIcon } from '@solar-icons/react/linear/document-text'
import { Send, Edit3, Check, CheckCircle2, Trash2, ArrowUpRight, Eye, EyeOff, Maximize2, Minimize2 } from 'lucide-react'

export const STATUS_FLOW = ['Draft', 'In Review', 'Approved', 'Final']

export function InspectionFields({ f, set }) {
  return (
    <div className="form-grid">
      {inspectionFields.map((k) => (
        <div className="field span-all" key={k}>
          <label>
            {k === 'officeDDO'
              ? 'Office / DDO'
              : k === 'previousObjections'
              ? 'Previous audit objections / compliance (optional)'
              : k[0].toUpperCase() + k.slice(1)}
          </label>
          <textarea
            className="textarea"
            rows={2}
            value={f.inspection?.[k] || ''}
            onChange={(e) => set('inspection', { ...(f.inspection || {}), [k]: e.target.value })}
          />
        </div>
      ))}
      <div className="field">
        <label>Approved response period (days)</label>
        <input
          className="input"
          type="number"
          min="1"
          max="365"
          value={f.responseDays || ''}
          onChange={(e) => set('responseDays', e.target.value)}
        />
      </div>
    </div>
  )
}

export function useReportActions() {
  const { data, guardedRecord, currentUser, toast } = useData()
  const [statusChange, setStatusChange] = useState(null)
  const [remarks, setRemarks] = useState('')
  const [revision, setRevision] = useState(null)
  const [revisionBusy, setRevisionBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const may = (r, action) => canAccess(currentUser, action, r, data)
  const available = (r) =>
    reportTransitions(r, {
      create: may(r, 'report.create'),
      approve: may(r, 'report.approve'),
      issue: may(r, 'audit.finalise')
    }).filter((next) => next !== 'Final' || (r.approvedById ? r.approvedById !== currentUser.id : r.approvedBy !== currentUser.name))

  const beginRevision = (r) =>
    setRevision({
      id: r.id,
      title: r.title,
      summary: r.summary || '',
      templateId: r.templateId,
      version: r.version || 1,
      revision: r.revision || 0,
      inspection: r.inspection,
      responseDays: r.responseDays,
      reason: ''
    })

  const generateReportRecord = async (form) => {
    const id = uid('r')
    const rec = await guardedRecord(
      'reports',
      id,
      ['audits', 'templates', 'reports'],
      (old, rows, write, actor) => {
        if (old) throw Error('Report ID already exists.')
        const audit = rows.audits.find((a) => a.id === form.auditId)
        const tpl = rows.templates.find((t) => t.id === form.templateId)
        if (!audit || !tpl) throw Error('Audit or report template no longer exists.')
        const now = new Date().toISOString()
        const official = !!(audit.annualPlanId || audit.assignmentOrder || form.officialInspection || form.corrigendumOf)
        const blocker = reportDraftBlocker(audit, official, form.corrigendumOf, rows.reports)
        if (blocker) throw Error(blocker)
        if (official && (!Number.isInteger(Number(form.responseDays)) || Number(form.responseDays) < 1 || Number(form.responseDays) > 365)) {
          throw Error('Enter an approved response period of 1–365 days.')
        }
        if (
          form.corrigendumOf &&
          !rows.reports.some((r) => r.id === form.corrigendumOf && r.auditId === audit.id && r.status === 'Final' && r.officialInspection)
        ) {
          throw Error('Original inspection report not found.')
        }
        const extra = official
          ? {
              officialInspection: true,
              inspection: inspectionContent(form.inspection, audit),
              responseDays: Number(form.responseDays),
              corrigendumOf: form.corrigendumOf || null
            }
          : {}
        return {
          ...extra,
          id,
          title: String(form.title || '').trim() || tpl.type + ' Report · ' + audit.code,
          templateId: tpl.id,
          templateName: tpl.name,
          audience: official || tpl.audience === 'auditee' ? 'auditee' : 'internal',
          auditId: audit.id,
          departmentId: audit.departmentId,
          status: 'Draft',
          generatedBy: actor.id,
          generatedByName: actor.name,
          generatedAt: now,
          approvedBy: null,
          approvedAt: null,
          version: 1,
          revision: 1,
          summary: form.summary || '',
          history: [{ action: 'Draft generated', by: actor.name, userId: actor.id, date: now, notes: '' }]
        }
      },
      { actions: ['report.create'], logAction: 'Generated report', logDetail: form.title }
    )
    return rec
  }

  const applyStatus = async () => {
    const { report, newStatus } = statusChange
    const permission = newStatus === 'Final' ? 'audit.finalise' : newStatus === 'In Review' ? 'report.create' : 'report.approve'
    try {
      await guardedRecord(
        'reports',
        report.id,
        ['audits', 'departments', 'templates', 'findings', 'observations'],
        (old, rows, write, actor) => {
          assertSameRevision(old, report, ['version', 'revision', 'status'])
          assertAuditParent(rows, old)
          const grants = {
            create: canAction(actor, 'report.create', rows.rolePermissions),
            approve: canAction(actor, 'report.approve', rows.rolePermissions),
            issue: canAction(actor, 'audit.finalise', rows.rolePermissions)
          }
          const next = transitionReport(old, newStatus, actor, remarks, rows, grants)
          if (old.officialInspection && newStatus === 'Approved') next.approvedInspection = approveInspection(old, rows, new Date().toISOString())
          if (old.officialInspection && newStatus === 'Final') Object.assign(next, issueInspection(old, rows, actor, write, next.issuedAt))
          if (newStatus === 'Draft') delete next.approvedInspection
          return { ...next, revision: (old.revision || 0) + 1 }
        },
        {
          actions: [permission],
          logAction: 'Report marked ' + newStatus,
          logDetail: report.title,
          logRemarks: remarks,
          refreshStores: ['findings'],
          notifications: (next, old, rows) => [
            {
              userIds: [
                ...rows.users.filter((u) => ['cao', 'director'].includes(u.role)).map((u) => u.id),
                ...(newStatus === 'Final' ? next.dispatch?.recipientIds || [] : [])
              ],
              type: 'Report',
              title: 'Report ' + newStatus.toLowerCase() + ' · ' + next.title,
              body: remarks,
              remarks,
              link: '#/reports/' + next.id
            }
          ]
        }
      )
    } catch (e) {
      toast(e.message, 'error')
      return
    }
    setStatusChange(null)
    setRemarks('')
    toast('Report marked ' + newStatus)
  }

  const saveRevision = async () => {
    if (revisionBusy) return
    setRevisionBusy(true)
    try {
      await guardedRecord(
        'reports',
        revision.id,
        ['users', 'rolePermissions', 'templates'],
        (old, rows) => {
          const actor = requireAction(rows, currentUser.id, 'report.create')
          if (!old) throw new Error('Report not found.')
          assertScope(actor, old, rows)
          assertAuditParent(rows, old)
          const revised = reviseReport(old, revision, actor)
          const tpl = rows.templates.find((t) => t.id === revision.templateId)
          if (!tpl) throw Error('Select an existing report template.')
          if (old.officialInspection) {
            revised.inspection = inspectionContent(revision.inspection, rows.audits.find((a) => a.id === old.auditId))
            revised.responseDays = Number(revision.responseDays)
            if (!Number.isInteger(revised.responseDays) || revised.responseDays < 1 || revised.responseDays > 365) {
              throw Error('Enter an approved response period of 1–365 days.')
            }
          }
          return {
            ...revised,
            templateId: tpl.id,
            templateName: tpl.name,
            audience: old.officialInspection || tpl.audience === 'auditee' ? 'auditee' : 'internal',
            revision: (old.revision || 0) + 1
          }
        },
        { logAction: 'Revised report draft', logDetail: revision.title, logRemarks: revision.reason }
      )
      setRevision(null)
      toast('Draft revised')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setRevisionBusy(false)
    }
  }

  const deleteReport = async (onDeleted) => {
    if (!deleteTarget) return
    try {
      await guardedRecord(
        'reports',
        deleteTarget.id,
        ['audits'],
        (old, rows) => {
          assertSameRevision(old, deleteTarget, ['status', 'version', 'revision'])
          if (old.status === 'Final' || old.status === 'Approved' || rows.audits.some((a) => a.issuedReportId === old.id)) {
            throw Error('Approved, issued or linked reports cannot be deleted.')
          }
          return null
        },
        { actions: ['report.create'], logAction: 'Deleted report', logDetail: deleteTarget.title }
      )
      const deletedId = deleteTarget.id
      setDeleteTarget(null)
      toast('Report deleted')
      if (onDeleted) onDeleted(deletedId)
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const reportBody = (r) => buildReportBody(r, data, currentUser)
  const exportPdf = (r) => printDocument(r.title, reportBody(r))
  const exportDoc = (r) => {
    try {
      downloadReportDocx(r.title, reportBody(r))
    } catch (error) {
      toast(error.message, 'error')
    }
  }
  const exportExcel = (r) => {
    try {
      downloadReportWorkbook(r, data, currentUser)
    } catch (error) {
      toast(error.message, 'error')
    }
  }

  const modals = (onDeleted) => (
    <>
      {revision && (
        <Modal
          open
          size="lg"
          title="Revise draft report"
          onClose={() => !revisionBusy && setRevision(null)}
          footer={
            <>
              <button className="btn btn-secondary" disabled={revisionBusy} onClick={() => setRevision(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" disabled={revisionBusy || !revision.title.trim()} onClick={saveRevision}>
                Save revision
              </button>
            </>
          }
        >
          <div className="callout mb-3">
            <b>Editing a draft</b>
            <div className="small mt-1">
              Saving creates a new tracked revision of the draft (current v{revision.version} · revision {revision.revision}). Every change is recorded in the workflow history and the activity log; the report stays in Draft status until you send it for review.
            </div>
          </div>
          <div className="field">
            <label htmlFor="revision-title">Title</label>
            <input id="revision-title" className="input" value={revision.title} onChange={(e) => setRevision((v) => ({ ...v, title: e.target.value }))} />
          </div>
          <div className="field">
            <label htmlFor="revision-summary">Summary / corrections</label>
            <textarea id="revision-summary" className="textarea" rows={6} value={revision.summary} onChange={(e) => setRevision((v) => ({ ...v, summary: e.target.value }))} />
          </div>
          <div className="field">
            <label htmlFor="revision-template">Template</label>
            <select id="revision-template" className="select" value={revision.templateId} onChange={(e) => setRevision((v) => ({ ...v, templateId: e.target.value }))}>
              {data.templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="revision-reason">Revision remarks (optional)</label>
            <textarea id="revision-reason" className="textarea" rows={2} value={revision.reason} onChange={(e) => setRevision((v) => ({ ...v, reason: e.target.value }))} />
          </div>
          {revision.inspection && <InspectionFields f={revision} set={(k, v) => setRevision((o) => ({ ...o, [k]: v }))} />}
        </Modal>
      )}

      <Modal
        open={!!statusChange}
        onClose={() => setStatusChange(null)}
        title={statusChange ? `Mark as ${statusChange.newStatus}` : ''}
        sub={statusChange ? statusChange.report.title : ''}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setStatusChange(null)}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              disabled={statusChange && ['Approved', 'Final', 'Draft'].includes(statusChange.newStatus) && !remarks.trim()}
              onClick={applyStatus}
            >
              Confirm
            </button>
          </>
        }
      >
        <div className="field">
          <label>
            Remarks {statusChange && ['Approved', 'Final', 'Draft'].includes(statusChange.newStatus) ? <span className="req">*</span> : ''}
          </label>
          <textarea
            className="textarea wide"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Included in the workflow history and notifications"
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete report"
        danger
        confirmLabel="Delete"
        message={`Delete "${deleteTarget ? deleteTarget.title : ''}"? This cannot be undone.`}
        onConfirm={() => deleteReport(onDeleted)}
      />
    </>
  )

  return {
    may,
    available,
    beginRevision,
    setStatusChange,
    setRemarks,
    setDeleteTarget,
    generateReportRecord,
    reportBody,
    exportPdf,
    exportDoc,
    exportExcel,
    modals
  }
}

export function GenerateReportModal({ data, onClose, onSave, original, initialAuditId, lockedAuditId, busy }) {
  const fixedAuditId = original?.auditId || lockedAuditId || ''
  const [f, setF] = useState(() => ({
    auditId: fixedAuditId || data.audits.find((a) => a.id === initialAuditId)?.id || (data.audits[0] || {}).id || '',
    templateId: original?.templateId || (data.templates[0] || {}).id || '',
    title: original ? 'Corrigendum · ' + original.title : '',
    summary: '',
    officialInspection: !!original,
    corrigendumOf: original?.id || null,
    inspection: original?.inspection || {},
    responseDays: original?.responseDays || ''
  }))
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const audit = data.audits.find((a) => a.id === f.auditId)
  const tpl = data.templates.find((t) => t.id === f.templateId)
  const official = !!(f.officialInspection || audit?.annualPlanId || audit?.assignmentOrder)
  const blocker = reportDraftBlocker(audit, official, f.corrigendumOf, data.reports)
  const invalidInspection =
    official &&
    (inspectionFields.slice(0, 6).some((k) => !String(f.inspection?.[k] || '').trim()) ||
      !Number.isInteger(Number(f.responseDays)) ||
      Number(f.responseDays) < 1 ||
      Number(f.responseDays) > 365)

  return (
    <Modal
      open
      onClose={onClose}
      title={original ? 'Prepare report corrigendum' : 'Generate Report'}
      sub="Choose the audit and template. Generation creates a draft that passes through review, approval, and final issue."
      size="lg"
      footer={
        <>
          <button className="btn btn-secondary" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" disabled={busy || !!blocker || !tpl || invalidInspection} onClick={() => onSave(f)}>
            {busy ? 'Generating…' : 'Generate Draft'}
          </button>
        </>
      }
    >
      <div className="callout mb-3">
        <b>Report workflow</b>
        <div className="small mt-1">1. Generate draft → 2. Independent review → 3. Approval → 4. Final issue</div>
        {official && (
          <div className="small mt-1">
            Official inspection reports require completed fieldwork and a registered office. Final issue freezes the approved report and records dispatch.
          </div>
        )}
      </div>
      {blocker && (
        <div className="callout mb-3" role="status">
          {blocker}
        </div>
      )}
      {!data.templates.length && (
        <p className="small muted">No report templates are available. Ask an authorized template manager to add one in Audit Reports → Templates.</p>
      )}
      <div className="form-grid">
        <div className="field span-all">
          <label>
            Audit <span className="req">*</span>
          </label>
          <select disabled={!!fixedAuditId} className="select" value={f.auditId} onChange={(e) => set('auditId', e.target.value)}>
            {data.audits.map((a) => (
              <option key={a.id} value={a.id}>
                {a.code} — {a.title} · {a.status}
              </option>
            ))}
          </select>
        </div>
        <div className="field span-all">
          <label>
            Template <span className="req">*</span>
          </label>
          <select className="select" value={f.templateId} onChange={(e) => set('templateId', e.target.value)}>
            {data.templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.type})
              </option>
            ))}
          </select>
          {tpl && (
            <span className="help">
              {tpl.sections.length} sections · {tpl.showCover ? 'cover page · ' : ''}
              {tpl.footer}
            </span>
          )}
        </div>
        <div className="field span-all">
          <label>Report title (optional)</label>
          <input
            className="input"
            value={f.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder={audit && tpl ? `${tpl.type} Report — ${audit.code}` : ''}
          />
        </div>
        <div className="field span-all">
          <label>Summary note</label>
          <textarea
            className="textarea"
            value={f.summary}
            onChange={(e) => set('summary', e.target.value)}
            placeholder="One-paragraph summary shown in the registry…"
          />
        </div>
        <label className="checkbox-row span-all">
          <input
            type="checkbox"
            checked={official}
            disabled={!!(original || audit?.annualPlanId || audit?.assignmentOrder)}
            onChange={(e) => set('officialInspection', e.target.checked)}
          />{' '}
          Official inspection report
        </label>
      </div>
      {official && (
        <>
          <SectionTitle>Official inspection content</SectionTitle>
          <p className="small muted">Complete authority, period, office, methodology, scope, limitations and approved response days before generating.</p>
          <InspectionFields f={f} set={set} />
        </>
      )}
    </Modal>
  )
}

export function ReportDetailPanel({
  report,
  showAuditLink = true,
  defaultPreviewOpen = false,
  onPrepareCorrigendum = null,
  onDeleted = null
}) {
  const { data, guardedRecord, currentUser, can, toast } = useData()
  const [previewOpen, setPreviewOpen] = useState(defaultPreviewOpen)
  const [fullscreenPreview, setFullscreenPreview] = useState(false)
  const actions = useReportActions()

  if (!report) return null

  const previewHtml =
    '<!doctype html><html><head><meta charset="utf-8"><style>body{font:13.5px Arial,sans-serif;color:#1e1824;padding:24px 28px;line-height:1.58;max-width:920px;margin:0 auto}h1{font-size:22px}h2{font-size:16px;margin-top:20px}table{border-collapse:collapse;width:100%;font-size:12.5px;margin:10px 0}td,th{border:1px solid #ddd;padding:7px 8px;text-align:left;vertical-align:top}th{background:#f1edf5}p{overflow-wrap:anywhere}</style></head><body>' +
    actions.reportBody(report) +
    '</body></html>'

  return (
    <div className="flex-col" style={{ gap: 16 }}>
      <div className="card">
        <div className="card-head">
          <div className="flex wrap" style={{ gap: 8, alignItems: 'center' }}>
            <h3 style={{ margin: 0 }}>{report.title}</h3>
            <Badge kind={report.status}>{report.status}</Badge>
            <span className="tag">{report.templateName}</span>
          </div>
          {showAuditLink && (
            <button className="btn btn-soft btn-sm" onClick={() => navigate(`/audit/${report.auditId}`)}>
              Open audit <ArrowUpRight size={13} />
            </button>
          )}
        </div>
        <div className="card-pad">
          <div className="report-stage mb-3">
            {STATUS_FLOW.map((s, i) => (
              <div
                key={s}
                className={
                  'report-stage-step' +
                  (s === report.status ? ' current' : i < STATUS_FLOW.indexOf(report.status) ? ' done' : '')
                }
              >
                <span>{i + 1}</span>
                {s === 'Final' ? 'Issued' : s}
              </div>
            ))}
          </div>
          {report.summary && (
            <p className="small mb-3" style={{ color: 'var(--text-2)' }}>
              {report.summary}
            </p>
          )}
          <div className="grid grid-3 mb-2">
            <div className="sub-item">
              <span className="muted tiny">GENERATED</span>
              <div className="small bold">
                {report.generatedByName} · {fmtDate(report.generatedAt)}
              </div>
            </div>
            <div className="sub-item">
              <span className="muted tiny">APPROVED</span>
              <div className="small bold">{report.approvedBy || '—'}</div>
            </div>
            <div className="sub-item">
              <span className="muted tiny">VERSION</span>
              <div className="small bold">
                v{report.version}
                {report.revision ? ` · rev ${report.revision}` : ''}
              </div>
            </div>
          </div>
          {report.status === 'Final' && (
            <div className="callout info mt-2 mb-2">
              {report.snapshot
                ? `Issued by ${report.issuedBy} · ${fmtDateTime(report.issuedAt)} · frozen issue v${report.version}`
                : 'Legacy final: original issued contents were not retained. Downloads use current records.'}
            </div>
          )}
          <div className="action-row mt-3">
            <MenuButton
              label="Download"
              title="Download this report — choose format"
              className="btn-primary"
              drop="up"
              items={[
                { label: 'PDF (print / save)', icon: <DocumentTextIcon size={15} />, onClick: () => actions.exportPdf(report) },
                { label: 'Word (.docx)', icon: <DocumentTextIcon size={15} />, onClick: () => actions.exportDoc(report) },
                { label: 'Excel (.xlsx)', icon: <DocumentTextIcon size={15} />, onClick: () => actions.exportExcel(report) }
              ]}
            />
            {actions.may(report, 'report.create') && report.status === 'Draft' && (
              <button className="btn btn-secondary" onClick={() => actions.beginRevision(report)}>
                <Edit3 size={14} /> Edit / revise draft
              </button>
            )}
            {actions.available(report).includes('In Review') && (
              <button
                className="btn btn-secondary"
                onClick={() => {
                  actions.setStatusChange({ report, newStatus: 'In Review' })
                  actions.setRemarks('')
                }}
              >
                <Send size={14} /> Send for Review
              </button>
            )}
            {actions.available(report).includes('Draft') && report.status === 'In Review' && (
              <button
                className="btn btn-secondary"
                onClick={() => {
                  actions.setStatusChange({ report, newStatus: 'Draft' })
                  actions.setRemarks('')
                }}
              >
                Return for Correction
              </button>
            )}
            {actions.available(report).includes('Approved') && (
              <button
                className="btn btn-success"
                onClick={() => {
                  actions.setStatusChange({ report, newStatus: 'Approved' })
                  actions.setRemarks('')
                }}
              >
                <Check size={14} /> Approve
              </button>
            )}
            {report.officialInspection && can('report.approve') && report.status === 'Approved' && (
              <button
                className="btn btn-secondary"
                onClick={() => {
                  actions.setStatusChange({ report, newStatus: 'Draft' })
                  actions.setRemarks('')
                }}
              >
                Return approved report for correction
              </button>
            )}
            {actions.available(report).includes('Final') && (
              <button
                className="btn btn-success"
                onClick={() => {
                  actions.setStatusChange({ report, newStatus: 'Final' })
                  actions.setRemarks('')
                }}
              >
                <CheckCircle2 size={14} /> Mark Final & Issue
              </button>
            )}
            {actions.may(report, 'report.create') && ['Draft', 'In Review'].includes(report.status) && (
              <button
                className="btn btn-danger-soft"
                onClick={() => actions.setDeleteTarget(report)}
                title="Delete draft report"
              >
                <Trash2 size={14} /> Delete
              </button>
            )}
          </div>
        </div>
      </div>

      {report.officialInspection && (
        <div className="card">
          <div className="card-head">
            <h3>Official Inspection Report</h3>
            {report.status === 'Final' && can('report.create') && (
              <button
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  onPrepareCorrigendum
                    ? onPrepareCorrigendum(report)
                    : navigate('/reports?corrigendum=' + encodeURIComponent(report.id) + '&tab=generate')
                }
              >
                Prepare corrigendum
              </button>
            )}
          </div>
          <div className="card-pad">
            <div className="sub-item-list mb-2">
              {inspectionFields.map((k) => (
                <div className="sub-item" key={k}>
                  <div className="tiny muted bold" style={{ textTransform: 'uppercase' }}>
                    {k === 'officeDDO' ? 'Office / DDO' : k === 'previousObjections' ? 'Previous objections' : k}
                  </div>
                  <div className="small">{report.inspection?.[k] || '—'}</div>
                </div>
              ))}
            </div>
            {report.corrigendumOf && (
              <p className="small muted">
                Corrigendum to {data.reports.find((r) => r.id === report.corrigendumOf)?.title || report.corrigendumOf}
              </p>
            )}
            {report.dispatch && (
              <div className="callout info mt-2">
                <div className="small bold">
                  Dispatch {report.dispatch.number} · {fmtDate(report.dispatch.date)} · reply by {report.dispatch.responseDue}
                </div>
                <div className="small muted mt-1">
                  Receipts acknowledged: {report.dispatch.receipts.filter((r) => r.receivedAt).length}/{report.dispatch.recipientIds.length}
                </div>
                {currentUser.role === 'coordinator' && (
                  <div className="action-row mt-2">
                    {['read', 'received'].map((kind) => (
                      <button
                        key={kind}
                        className="btn btn-secondary btn-sm"
                        onClick={async () => {
                          try {
                            await guardedRecord(
                              'reports',
                              report.id,
                              ['audits', 'departments'],
                              (old, rows, write, actor) => acknowledgeInspection(old, actor, rows, kind),
                              { logAction: 'Inspection ' + kind, logDetail: report.title }
                            )
                            toast('Acknowledgment saved')
                          } catch (e) {
                            toast(e.message, 'error')
                          }
                        }}
                      >
                        {kind === 'read' ? 'Mark read' : 'Acknowledge receipt'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {report.status === 'Final' && (
        <ReportSignature
          key={report.id}
          report={report}
          currentUser={currentUser}
          can={can}
          guardedRecord={guardedRecord}
          onSaved={() => {}}
          toast={toast}
        />
      )}

      <div className="card">
        <div className="card-head">
          <div>
            <h3>Report Content</h3>
            <span className="hint">{report.status === 'Final' && report.snapshot ? 'Frozen issued version' : 'Current draft / review copy'}</span>
          </div>
          <div className="action-row">
            {previewOpen && (
              <button className="btn btn-secondary btn-sm" onClick={() => setFullscreenPreview(true)}>
                <Maximize2 size={14} /> Full-screen preview
              </button>
            )}
            <button className="btn btn-secondary btn-sm" onClick={() => setPreviewOpen((v) => !v)}>
              {previewOpen ? (
                <>
                  <EyeOff size={14} /> Hide preview
                </>
              ) : (
                <>
                  <Eye size={14} /> Preview report
                </>
              )}
            </button>
          </div>
        </div>
        {previewOpen && (
          <div className="card-pad">
            <iframe title="Report content preview" sandbox="" className="report-preview-frame" srcDoc={previewHtml} />
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-head">
          <h3>Workflow History</h3>
        </div>
        <div className="card-pad">
          <div className="timeline">
            {reportViewHistory(report, currentUser).map((h, i) => (
              <div key={i} className="tl-item">
                <span className="tl-dot" />
                <div className="tl-title">{h.action}</div>
                <div className="tl-meta">
                  {h.by} · {fmtDateTime(h.date)}
                  {h.notes ? ` — ${h.notes}` : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {fullscreenPreview && (
        <div className="report-preview-fullscreen" role="dialog" aria-modal="true" aria-label={`Full-screen preview: ${report.title}`}>
          <div className="report-preview-fullscreen-bar">
            <div>
              <strong className="small">{report.title}</strong>
              <span className="muted tiny" style={{ marginLeft: 8 }}>
                {report.templateName} · v{report.version} · {report.status}
              </span>
            </div>
            <div className="action-row">
              <button className="btn btn-secondary btn-sm" onClick={() => actions.exportPdf(report)}>
                Print / Save PDF
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => setFullscreenPreview(false)}>
                <Minimize2 size={14} /> Exit full screen
              </button>
            </div>
          </div>
          <iframe title="Report full-screen preview" sandbox="" className="report-preview-fullscreen-frame" srcDoc={previewHtml} />
        </div>
      )}

      {actions.modals(onDeleted)}
    </div>
  )
}

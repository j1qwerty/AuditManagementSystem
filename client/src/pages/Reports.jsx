import {inspectionFields,inspectionContent,approveInspection,issueInspection,acknowledgeInspection} from '../lib/inspectionRules.js'
import {assertAuditParent,assertSameRevision} from '../lib/commandRules.js'
import {canAction} from '../lib/permissions.js'
import ReportSignature from '../components/ReportSignature.jsx'
import { requireAction } from '../lib/planningRules.js'
import { assertScope, canAccess } from '../lib/scopeRules.js'
// Reports - report registry with draft → review → approve → final workflow,
// template management with basic customisation, and PDF/Word/CSV export.
// The report detail view is a dedicated page (/reports/:id) with back
// navigation instead of a modal; quick workflow actions stay available from
// the registry rows.
import { useMemo, useState, useEffect } from 'react'
import { useData } from '../context/DataContext'
import { navigate, useTabMemory, getQuery, useRoute } from '../lib/router'
import {
  Badge, DataTable, PageHead, Modal, Tabs, StatCard, ConfirmDialog, InfoTip, Empty, SectionTitle, IconActionMenu, MenuButton, PrintButton
} from '../components/ui'
import { uid, fmtDate, fmtDateTime } from '../lib/utils'
import { printDocument } from '../lib/exporters'
import { downloadReportDocx } from '../lib/auditDocx.js'
import { downloadReportWorkbook } from '../lib/reportWorkbook.js'
import { buildReportBody } from '../lib/reportBody'
import {REPORT_SECTIONS,SECTION_PRESETS,validateTemplateSections} from '../lib/reportTemplates.js'
import {reportViewHistory} from '../lib/reportProjection.js'
import { transitionReport, reviseReport, reportDraftBlocker, reportTransitions } from '../lib/reportWorkflow.js'
import { DocumentTextIcon } from '@solar-icons/react/linear/document-text'

const STATUS_FLOW = ['Draft', 'In Review', 'Approved', 'Final']

/* --------------------------------------------------------------------------
   Shared workflow actions (status change + draft revision), used by both the
   registry list page and the report detail page.
   -------------------------------------------------------------------------- */
function useReportActions(){
  const { data, guardedRecord, currentUser, can, toast } = useData()
  const [statusChange, setStatusChange] = useState(null)
  const [remarks, setRemarks] = useState('')
  const [revision, setRevision] = useState(null)
  const [revisionBusy, setRevisionBusy] = useState(false)

  const may=(r,action)=>canAccess(currentUser,action,r,data)
  const available=r=>reportTransitions(r,{create:may(r,'report.create'),approve:may(r,'report.approve'),issue:may(r,'audit.finalise')}).filter(next=>next!=='Final'||(r.approvedById?r.approvedById!==currentUser.id:r.approvedBy!==currentUser.name))
  const beginRevision=r=>setRevision({id:r.id,title:r.title,summary:r.summary||'',templateId:r.templateId,version:r.version||1,revision:r.revision||0,inspection:r.inspection,responseDays:r.responseDays,reason:''})

  const applyStatus=async()=>{
    const {report,newStatus}=statusChange
    const permission=newStatus==='Final'?'audit.finalise':newStatus==='In Review'?'report.create':'report.approve'
    try{await guardedRecord('reports',report.id,['audits','departments','templates','findings','observations'],(old,rows,write,actor)=>{
      assertSameRevision(old,report,['version','revision','status'])
      assertAuditParent(rows,old)
      const grants={create:canAction(actor,'report.create',rows.rolePermissions),approve:canAction(actor,'report.approve',rows.rolePermissions),issue:canAction(actor,'audit.finalise',rows.rolePermissions)}
      const next=transitionReport(old,newStatus,actor,remarks,rows,grants)
      if(old.officialInspection&&newStatus==='Approved')next.approvedInspection=approveInspection(old,rows,new Date().toISOString())
      if(old.officialInspection&&newStatus==='Final')Object.assign(next,issueInspection(old,rows,actor,write,next.issuedAt))
      if(newStatus==='Draft')delete next.approvedInspection
      return {...next,revision:(old.revision||0)+1}
    },{actions:[permission],logAction:'Report marked '+newStatus,logDetail:report.title,logRemarks:remarks,refreshStores:['findings'],notifications:(next,old,rows)=>[{userIds:[...rows.users.filter(u=>['cao','director'].includes(u.role)).map(u=>u.id),...(newStatus==='Final'?next.dispatch?.recipientIds||[]:[])],type:'Report',title:'Report '+newStatus.toLowerCase()+' · '+next.title,body:remarks,remarks,link:'#/reports/'+next.id}]})
    }catch(e){toast(e.message,'error');return}
    setStatusChange(null);setRemarks('')
    toast('Report marked '+newStatus)
  }

  const saveRevision=async()=>{
    if(revisionBusy)return;setRevisionBusy(true)
    try{
      await guardedRecord('reports',revision.id,['users','rolePermissions','templates'],(old,rows)=>{
        const actor=requireAction(rows,currentUser.id,'report.create')
        if(!old)throw new Error('Report not found.')
        assertScope(actor,old,rows);assertAuditParent(rows,old)
        const revised=reviseReport(old,revision,actor)
        const tpl=rows.templates.find(t=>t.id===revision.templateId)
        if(!tpl)throw Error('Select an existing report template.')
        if(old.officialInspection){revised.inspection=inspectionContent(revision.inspection,rows.audits.find(a=>a.id===old.auditId));revised.responseDays=Number(revision.responseDays);if(!Number.isInteger(revised.responseDays)||revised.responseDays<1||revised.responseDays>365)throw Error('Enter an approved response period of 1–365 days.')}
        return {...revised,templateId:tpl.id,templateName:tpl.name,audience:old.officialInspection||tpl.audience==='auditee'?'auditee':'internal',revision:(old.revision||0)+1}
      },{logAction:'Revised report draft',logDetail:revision.title,logRemarks:revision.reason})
      setRevision(null);toast('Draft revised')
    }catch(e){toast(e.message,'error')}finally{setRevisionBusy(false)}
  }

  const modals=<>
    {revision&&<Modal open size="lg" title="Revise draft report" onClose={()=>!revisionBusy&&setRevision(null)} footer={<><button className="btn btn-secondary" disabled={revisionBusy} onClick={()=>setRevision(null)}>Cancel</button><button className="btn btn-primary" disabled={revisionBusy||!revision.title.trim()} onClick={saveRevision}>Save revision</button></>}><div className="callout mb-3"><b>Editing a draft</b><div className="small mt-1">Saving creates a new tracked revision of the draft (current v{revision.version} · revision {revision.revision}). Every change is recorded in the workflow history and the activity log; the report stays in Draft status until you send it for review.</div></div><div className="field"><label htmlFor="revision-title">Title</label><input id="revision-title" className="input" value={revision.title} onChange={e=>setRevision(v=>({...v,title:e.target.value}))}/></div><div className="field"><label htmlFor="revision-summary">Summary / corrections</label><textarea id="revision-summary" className="textarea" rows={6} value={revision.summary} onChange={e=>setRevision(v=>({...v,summary:e.target.value}))}/></div><div className="field"><label htmlFor="revision-template">Template</label><select id="revision-template" className="select" value={revision.templateId} onChange={e=>setRevision(v=>({...v,templateId:e.target.value}))}>{data.templates.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></div><div className="field"><label htmlFor="revision-reason">Revision remarks (optional)</label><textarea id="revision-reason" className="textarea" rows={2} value={revision.reason} onChange={e=>setRevision(v=>({...v,reason:e.target.value}))}/></div>{revision.inspection&&<InspectionFields f={revision} set={(k,v)=>setRevision(o=>({...o,[k]:v}))}/>}</Modal>}

    {/* status change */}
    <Modal
      open={!!statusChange} onClose={() => setStatusChange(null)}
      title={statusChange ? `Mark as ${statusChange.newStatus}` : ''}
      sub={statusChange ? statusChange.report.title : ''}
      footer={
        <>
          <button className="btn btn-secondary" onClick={() => setStatusChange(null)}>Cancel</button>
          <button className="btn btn-primary" disabled={statusChange && ['Approved', 'Final', 'Draft'].includes(statusChange.newStatus) && !remarks.trim()} onClick={applyStatus}>Confirm</button>
        </>
      }
    >
      <div className="field">
        <label>Remarks {statusChange && ['Approved', 'Final', 'Draft'].includes(statusChange.newStatus) ? <span className="req">*</span> : ''}</label>
        <textarea className="textarea wide" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Included in the workflow history and notifications" />
      </div>
    </Modal>
  </>

  return {may,available,beginRevision,setStatusChange,setRemarks,modals}
}

export default function Reports() {
  const { data, guardedRecord, remove, currentUser, can, toast } = useData()
  const [tab, setTab] = useTabMemory('reports')
  const [reportStatus, setReportStatus] = useState('all')
  const [reportDept,setReportDept]=useState('all'),[reportKind,setReportKind]=useState('all')
  const route=useRoute()
  const [generating,setGenerating]=useState(false)
  const [generateOpen, setGenerateOpen] = useState(getQuery().get('tab') === 'generate')
  const [corrigendum,setCorrigendum]=useState(null)
  const [viewTemplate, setViewTemplate] = useState(null)
  const [editTemplate, setEditTemplate] = useState(null)
  const [confirmDel, setConfirmDel] = useState(null)
  const {may,available,beginRevision,setStatusChange,setRemarks,modals}=useReportActions()
  // Legacy deep links (?report=<id>) keep working: they now redirect to the
  // dedicated report detail page.
  useEffect(()=>{const q=getQuery();if(q.get('report')){navigate('/reports/'+encodeURIComponent(q.get('report')));return}const corr=q.get('corrigendum');if(corr){const found=data.reports.find(r=>r.id===corr);if(found){setCorrigendum(found);setGenerateOpen(true);setTab('reports')}return}if(q.get('tab')==='generate'){setGenerateOpen(true);setTab('reports')}},[route,data.reports])
  const closeGenerate=()=>{setGenerateOpen(false);setCorrigendum(null);if(getQuery().get('tab')==='generate')navigate('/reports')}
  const activeTab=tab==='templates'?'templates':'reports'
  const templateManage=can('report.template')&&(currentUser.appointmentMode!=='Reviewed'||currentUser.appointment?.scopeKind==='state')

  const caoIds = data.users.filter((u) => u.role === 'cao').map((u) => u.id)
  const directorIds = data.users.filter((u) => u.role === 'director').map((u) => u.id)
  const deptName = (id) => (data.departments.find((d) => d.id === id) || {}).name || '—'
  const visibleReports = data.reports.filter(r => (reportStatus === 'all' || r.status === reportStatus)&&(reportDept==='all'||r.departmentId===reportDept)&&(reportKind==='all'||(reportKind==='official'?r.officialInspection:!r.officialInspection)))

  const reportBody = (r) => buildReportBody(r, data, currentUser)

  const exportPdf = (r) => printDocument(r.title, reportBody(r))
  const exportDoc = (r) => {try{downloadReportDocx(r.title,reportBody(r))}catch(error){toast(error.message,'error')}}

  const exportExcel = r => {try{downloadReportWorkbook(r,data,currentUser)}catch(error){toast(error.message,'error')}}

  const generate=async form=>{
    if(generating)return
    setGenerating(true)
    const id=uid('r')
    try{
      const rec=await guardedRecord('reports',id,['audits','templates','reports'],(old,rows,write,actor)=>{
        if(old)throw Error('Report ID already exists.')
        const audit=rows.audits.find(a=>a.id===form.auditId),tpl=rows.templates.find(t=>t.id===form.templateId)
        if(!audit||!tpl)throw Error('Audit or report template no longer exists.')
        const now=new Date().toISOString(),official=!!(audit.annualPlanId||audit.assignmentOrder||form.officialInspection||form.corrigendumOf)
        const blocker=reportDraftBlocker(audit,official,form.corrigendumOf,rows.reports);if(blocker)throw Error(blocker)
        if(official&&(!Number.isInteger(Number(form.responseDays))||Number(form.responseDays)<1||Number(form.responseDays)>365))throw Error('Enter an approved response period of 1–365 days.')
        if(form.corrigendumOf&&!rows.reports.some(r=>r.id===form.corrigendumOf&&r.auditId===audit.id&&r.status==='Final'&&r.officialInspection))throw Error('Original inspection report not found.')
        const extra=official?{officialInspection:true,inspection:inspectionContent(form.inspection,audit),responseDays:Number(form.responseDays),corrigendumOf:form.corrigendumOf||null}:{}
        return {...extra,id,title:String(form.title||'').trim()||tpl.type+' Report · '+audit.code,templateId:tpl.id,templateName:tpl.name,audience:official||tpl.audience==='auditee'?'auditee':'internal',auditId:audit.id,departmentId:audit.departmentId,status:'Draft',generatedBy:actor.id,generatedByName:actor.name,generatedAt:now,approvedBy:null,approvedAt:null,version:1,revision:1,summary:form.summary||'',history:[{action:'Draft generated',by:actor.name,userId:actor.id,date:now,notes:''}]}
      },{actions:['report.create'],logAction:'Generated report',logDetail:form.title})
      closeGenerate();setTab('reports');setReportStatus('all');setReportDept('all');setReportKind('all');toast('Report generated as draft')
      navigate('/reports/'+encodeURIComponent(rec.id))
    }catch(e){toast(e.message,'error')}finally{setGenerating(false)}
  }
  const saveTemplate=async form=>{
    const id=form.id||uid('tpl'),exists=!!form.id
    try{await guardedRecord('templates',id,[],(old,rows,write,actor)=>{
      if(actor.appointmentMode==='Reviewed'&&actor.appointment?.scopeKind!=='state')throw Error('Template changes require statewide authority.')
      if(exists)assertSameRevision(old,editTemplate,['revision','name','sections','accent','footer','showCover','showTOC','audience','signatureMode','signatureAuthority','signerFingerprint'])
      else if(old)throw Error('Template ID already exists.')
      if(!String(form.name||'').trim())throw Error('Enter a template name.')
      validateTemplateSections(form.sections,old?.sections||[])
      if(form.signatureMode==='required'&&!form.signatureAuthority?.trim())throw Error('Record the policy authority for required signatures.')
      if(form.signerFingerprint&&!/^[a-fA-F0-9]{64}$/.test(form.signerFingerprint.trim()))throw Error('Use a SHA-256 certificate fingerprint (64 hex characters).')
      return {...old,id,name:form.name,description:form.description,type:form.type,audience:form.audience==='auditee'?'auditee':'internal',signatureMode:form.signatureMode==='required'?'required':'optional',signatureAuthority:form.signatureAuthority||'',signerFingerprint:String(form.signerFingerprint||'').trim().toLowerCase(),sections:form.sections,accent:form.accent,footer:form.footer,showCover:form.showCover,showTOC:form.showTOC,revision:(old?.revision||0)+1}
    },{actions:['report.template'],logAction:exists?'Updated report template':'Created report template',logDetail:form.name})
    setEditTemplate(null);toast(exists?'Template updated':'Template created')}catch(e){toast(e.message,'error')}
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
        actions={can('report.create') ? <button className="btn btn-primary" onClick={() => {setCorrigendum(null);setGenerateOpen(true)}}>+ Generate Report</button> : null}
      />
      <Tabs tabs={tabs} active={activeTab} onChange={setTab} />

      {activeTab === 'reports' && (
        <div>
          <div className="grid grid-5 mb-3">
            <StatCard label="All Reports" value={data.reports.length} strip="#8b53ac" foot="in the registry" onClick={() => {setReportStatus('all');setReportDept('all');setReportKind('all')}} />
            <StatCard label="Drafts" value={data.reports.filter((r) => r.status === 'Draft').length} strip="#8d7f9a" foot="being prepared" onClick={() => setReportStatus('Draft')} />
            <StatCard label="In Review" value={data.reports.filter((r) => r.status === 'In Review').length} strip="#d97706" foot="awaiting review" onClick={() => setReportStatus('In Review')} />
            <StatCard label="Approved" value={data.reports.filter((r) => r.status === 'Approved').length} strip="#0488fb" foot="ready for issue" onClick={() => setReportStatus('Approved')} />
            <StatCard label="Issued" value={data.reports.filter((r) => r.status === 'Final').length} strip="#0f9d6e" foot="final reports" onClick={() => setReportStatus('Final')} />
          </div>
          <DataTable
            rows={visibleReports}
            columns={[
              {
                key: 'title', label: 'Report', sortable: true,
                render: (r) => (
                  <div style={{ maxWidth: 320 }}>
                    <div className="cell-strong ellipsis" title={r.title}>{r.title}</div>
                    <div className="cell-sub">{r.templateName} · v{r.version} · {deptName(r.departmentId)}</div>
                    {r.status==='Final'&&<div className="cell-sub">{r.digitalSignature?'Detached signature attached (trust not checked)':'Unsigned'}</div>}
                  </div>
                )
              },
              { key: 'status', label: 'Status', sortable: true, render: (r) => <Badge kind={r.status}>{r.status}</Badge> },
              { key: 'generatedByName', label: 'Generated By', sortable: true },
              { key: 'generatedAt', label: 'Generated', sortable: true, sort: (r) => r.generatedAt, render: (r) => <span className="small nowrap">{fmtDate(r.generatedAt)}</span> },
              { key: 'approvedBy', label: 'Approved By', sortable: true, render: (r) => r.approvedBy || '—' },
              {
                key: '__actions', label: '', render: (r) => (
                  <div className="row-actions">
                    <button className="btn btn-secondary btn-sm" title="Open report" onClick={() => navigate(`/reports/${r.id}`)}>View</button>
                    <IconActionMenu
                      title={`Download “${r.title}” — choose format`}
                      items={[
                        { label: 'PDF (print / save)', icon: <DocumentTextIcon size={15} />, onClick: () => exportPdf(r) },
                        { label: 'Word (.docx)', icon: <DocumentTextIcon size={15} />, onClick: () => exportDoc(r) },
                        { label: 'Excel (.xlsx)', icon: <DocumentTextIcon size={15} />, onClick: () => exportExcel(r) }
                      ]}
                    />
                    {may(r,'report.create') && r.status === 'Draft' && <button className="btn-icon" title="Edit / revise draft" aria-label="Edit / revise draft" onClick={()=>beginRevision(r)}>✎</button>}
                    {available(r).includes('In Review') && <button className="btn-icon" title="Send for review" onClick={() => { setStatusChange({ report: r, newStatus: 'In Review' }); setRemarks('') }}>➤</button>}
                    {available(r).includes('Approved') && <button className="btn-icon" title="Approve" onClick={() => { setStatusChange({ report: r, newStatus: 'Approved' }); setRemarks('') }}>✓</button>}
                    {available(r).includes('Final') && <button className="btn-icon" title="Mark final" onClick={() => { setStatusChange({ report: r, newStatus: 'Final' }); setRemarks('') }}>✓</button>}
                    {may(r,'report.create') && ['Draft','In Review'].includes(r.status) && <button className="btn-icon danger" title="Delete" onClick={() => setConfirmDel(r)}>🗑</button>}
                  </div>
                )
              }
            ]}
            searchKeys={['title', 'templateName', 'status', 'generatedByName', (r) => deptName(r.departmentId)]}
            searchPlaceholder="Search reports…"
            filters={[{label:'Report status',value:reportStatus,onChange:setReportStatus,options:[{value:'all',label:'All statuses'},...STATUS_FLOW.map(value=>({value,label:value}))]},{label:'Report department',value:reportDept,onChange:setReportDept,options:[{value:'all',label:'All departments'},...data.departments.map(d=>({value:d.id,label:d.name}))]},{label:'Report kind',value:reportKind,onChange:setReportKind,options:[{value:'all',label:'All report kinds'},{value:'official',label:'Official inspection'},{value:'other',label:'Other reports'}]}]}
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
            {/* <div className="muted small">Templates define the sections and styling used when generating reports. <InfoTip text="Customise sections, accent colour, footer text and cover options. Changes apply to newly generated reports." /></div> */}
            {templateManage && <button className="btn btn-primary" onClick={() => setEditTemplate({ new: true })}>+ New Template</button>}
          </div>
          <div className="grid grid-3">
            {data.templates.map((t) => (
              <div key={t.id} className="card card-hover" style={{ cursor: 'pointer' }} onClick={() => setViewTemplate(t)} title="Open template preview">
                <div style={{ height: 4, background: t.accent || '#8b53ac' }} />
                <div className="card-pad">
                  <div className="flex-between">
                    <h3 style={{ fontSize: 14.5 }}>{t.name}</h3>
                    <span className="tag">{t.type}</span>
                  </div>
                  <p className="muted small" style={{ minHeight: 34 }}>{t.description}</p>
                  <div className="flex wrap mb-2" style={{ gap: 5 }}>
                    {t.sections.slice(0, 4).map((s, i) => <span key={i} className="tag" style={{ background: 'var(--surface-2)', color: 'var(--text-3)', borderColor: 'var(--border)' }}>{s}</span>)}
                    {t.sections.length > 4 && <span className="muted tiny" style={{ alignSelf: 'center' }}>+{t.sections.length - 4} more</span>}
                  </div>
                  <div className="flex-between">
                    <span className="muted tiny">{t.showCover ? 'Cover page' : 'No cover'} · {t.showTOC ? 'with contents' : 'no contents'}</span>
                    <span className="flex" style={{ gap: 5 }}>
                      <button className="btn btn-secondary btn-sm" onClick={e=>{e.stopPropagation();setViewTemplate(t)}}>View</button>{templateManage&&<button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); setEditTemplate(t) }}>✎ Edit</button>}
                      {templateManage && (
                        <button className="btn btn-danger btn-sm" onClick={(e) => { e.stopPropagation(); setConfirmDel({ ...t, isTemplate: true }) }}>Delete</button>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* generate modal */}
      {generateOpen && can('report.create') && (
        <GenerateModal
          data={data} original={corrigendum} initialAuditId={getQuery().get('audit')} onClose={closeGenerate} onSave={generate} busy={generating}
        />
      )}

      {/* template preview */}
      {viewTemplate && (
        <TemplatePreviewModal
          template={viewTemplate}
          onClose={() => setViewTemplate(null)}
          onEdit={templateManage?()=>{setViewTemplate(null);setEditTemplate(viewTemplate)}:null}
        />
      )}

      {/* template editor */}
      {editTemplate && (
        <TemplateModal
          template={editTemplate.new ? null : editTemplate}
          onClose={() => setEditTemplate(null)}
          onSave={saveTemplate}
        />
      )}

      {modals}

      <ConfirmDialog
        open={!!confirmDel} onClose={() => setConfirmDel(null)}
        title={confirmDel && confirmDel.isTemplate ? 'Delete template' : 'Delete report'}
        danger confirmLabel="Delete"
        message={confirmDel && confirmDel.isTemplate ? `Delete the "${confirmDel.name}" template? Templates used by reports without a snapshot cannot be deleted.` : `Delete "${confirmDel ? confirmDel.title : ''}"? This cannot be undone.`}
        onConfirm={async () => {
          try{
            if(confirmDel.isTemplate)await guardedRecord('templates',confirmDel.id,['reports'],(old,rows,write,actor)=>{
              if(actor.appointmentMode==='Reviewed'&&actor.appointment?.scopeKind!=='state')throw Error('Template changes require statewide authority.')
              assertSameRevision(old,confirmDel,['revision','name','sections'])
              if(rows.reports.some(r=>r.templateId===old.id&&!r.snapshot))throw Error('This template is still used by reports without a snapshot.')
              return null
            },{actions:['report.template'],logAction:'Deleted report template',logDetail:confirmDel.name})
            else await guardedRecord('reports',confirmDel.id,['audits'],(old,rows)=>{
              assertSameRevision(old,confirmDel,['status','version','revision'])
              if(old.status==='Final'||old.status==='Approved'||rows.audits.some(a=>a.issuedReportId===old.id))throw Error('Approved, issued or linked reports cannot be deleted.')
              return null
            },{actions:['report.create'],logAction:'Deleted report',logDetail:confirmDel.title})
          }catch(e){toast(e.message,'error');return}
          setConfirmDel(null)
          toast('Deleted')
        }}
      />
    </div>
  )
}

/* ==========================================================================
   Report detail page (/reports/:id) — replaces the old view modal.
   ========================================================================== */
export function ReportDetail({ id }) {
  const { data, guardedRecord, currentUser, can, toast } = useData()
  const viewReport = data.reports.find(r=>r.id===id) || null
  const [previewId,setPreviewId]=useState(null)
  const {may,available,beginRevision,setStatusChange,setRemarks,modals}=useReportActions()

  if (!viewReport) {
    return (
      <div>
        <PageHead backTo="/reports" title="Report not found" sub="It may have been deleted, or you followed a stale link." />
        <Empty icon="?" title="Report unavailable" sub="This report is outside your current scope or no longer exists.">
          <button className="btn btn-secondary" onClick={() => navigate('/reports')}>Back to audit reports</button>
        </Empty>
      </div>
    )
  }

  const reportBody=(r)=>buildReportBody(r,data,currentUser)
  const exportPdf=(r)=>printDocument(r.title,reportBody(r))
  const exportDoc=(r)=>{try{downloadReportDocx(r.title,reportBody(r))}catch(error){toast(error.message,'error')}}
  const exportExcel=(r)=>{try{downloadReportWorkbook(r,data,currentUser)}catch(error){toast(error.message,'error')}}

  return (
    <div>
      <PageHead
        backTo="/reports" backLabel="Back to audit reports"
        title={viewReport.title}
        sub={`${viewReport.templateName} · v${viewReport.version} · ${viewReport.status}`}
        actions={<PrintButton label="Print" title="Print this report (or save as PDF)" />}
      />
      <div>
        <div className="report-stage mb-3">{STATUS_FLOW.map((s,i)=><div key={s} className={"report-stage-step"+(s===viewReport.status?" current":i<STATUS_FLOW.indexOf(viewReport.status)?" done":"")}><span>{i+1}</span>{s==="Final"?"Issued":s}</div>)}</div><div className="flex mb-2" style={{ gap: 8 }}>
          <Badge kind={viewReport.status}>{viewReport.status}</Badge>
          <span className="tag">{viewReport.templateName}</span>
        </div>
        <p className="small" style={{ color: 'var(--text-2)' }}>{viewReport.summary}</p>
        <div className="grid grid-3 mb-2">
          <div><span className="muted tiny">GENERATED</span><div className="small bold">{viewReport.generatedByName} · {fmtDate(viewReport.generatedAt)}</div></div>
          <div><span className="muted tiny">APPROVED</span><div className="small bold">{viewReport.approvedBy || '—'}</div></div>
          <div><span className="muted tiny">AUDIT</span><div className="link small" onClick={() => navigate(`/audit/${viewReport.auditId}`)}>open audit ↗</div></div>
        </div>
        {viewReport.status==='Final' && <p className="small muted">{viewReport.snapshot ? 'Issued by '+viewReport.issuedBy+' · '+fmtDateTime(viewReport.issuedAt)+' · frozen issue v'+viewReport.version : 'Legacy final: original issued contents were not retained. Downloads use current records.'}</p>}
        {viewReport.officialInspection&&<div className="card card-pad mb-2"><h4>Inspection report</h4>{inspectionFields.map(k=><p className="small" key={k}><b>{k}:</b> {viewReport.inspection?.[k]}</p>)}{viewReport.corrigendumOf&&<p className="small">Corrigendum to {data.reports.find(r=>r.id===viewReport.corrigendumOf)?.title||viewReport.corrigendumOf}</p>}{viewReport.dispatch&&<><p>Dispatch {viewReport.dispatch.number} · {fmtDate(viewReport.dispatch.date)} · reply by {viewReport.dispatch.responseDue}</p>{currentUser.role==='coordinator'&&['read','received'].map(kind=><button key={kind} className="btn btn-secondary btn-sm" onClick={async()=>{try{await guardedRecord('reports',viewReport.id,['audits','departments'],(old,rows,write,actor)=>acknowledgeInspection(old,actor,rows,kind),{logAction:'Inspection '+kind,logDetail:viewReport.title});toast('Acknowledgment saved')}catch(e){toast(e.message,'error')}}}>{kind==='read'?'Mark read':'Acknowledge receipt'}</button>)}<p className="small">Receipts: {viewReport.dispatch.receipts.filter(r=>r.receivedAt).length}/{viewReport.dispatch.recipientIds.length}</p></>}{viewReport.status==='Final'&&can('report.create')&&<button className="btn btn-secondary btn-sm" onClick={()=>navigate('/reports?corrigendum='+encodeURIComponent(viewReport.id)+'&tab=generate')}>Prepare corrigendum</button>}</div>}        {viewReport.status==='Final'&&<ReportSignature key={viewReport.id} report={viewReport} currentUser={currentUser} can={can} guardedRecord={guardedRecord} onSaved={()=>{}} toast={toast}/>}
        <div className="card card-pad mb-3"><div className="flex-between wrap"><div><b>Report content</b><p className="small muted mb-0">{viewReport.status==="Final"&&viewReport.snapshot?"Frozen issued version":"Current draft / review copy"}</p></div><button className="btn btn-secondary" onClick={()=>setPreviewId(previewId===viewReport.id?null:viewReport.id)}>{previewId===viewReport.id?"Hide preview":"Preview report"}</button></div>{previewId===viewReport.id&&<iframe title="Report content preview" sandbox="" className="report-preview-frame" srcDoc={'<!doctype html><html><head><meta charset="utf-8"><style>body{font:13px Arial;color:#222;padding:20px;line-height:1.5}h1{font-size:21px}h2{font-size:16px}table{border-collapse:collapse;width:100%;font-size:12px}td,th{border:1px solid #ddd;padding:6px;text-align:left;vertical-align:top}th{background:#f1edf5}p{overflow-wrap:anywhere}</style></head><body>'+reportBody(viewReport)+'</body></html>'}/>}</div><SectionTitle>Workflow History</SectionTitle>
        <div className="timeline">
          {reportViewHistory(viewReport,currentUser).map((h, i) => (
            <div key={i} className="tl-item">
              <span className="tl-dot" />
              <div className="tl-title">{h.action}</div>
              <div className="tl-meta">{h.by} · {fmtDateTime(h.date)}{h.notes ? ` — ${h.notes}` : ''}</div>
            </div>
          ))}
        </div>
        <div className="flex mt-3" style={{ gap: 8, flexWrap: 'wrap' }}>
          <MenuButton
            label="Download"
            title="Download this report — choose format"
            className="btn-primary"
            drop="up"
            items={[
              { label: 'PDF (print / save)', icon: <DocumentTextIcon size={15} />, onClick: () => exportPdf(viewReport) },
              { label: 'Word (.docx)', icon: <DocumentTextIcon size={15} />, onClick: () => exportDoc(viewReport) },
              { label: 'Excel (.xlsx)', icon: <DocumentTextIcon size={15} />, onClick: () => exportExcel(viewReport) }
            ]}
          />
          {may(viewReport,'report.create')&&viewReport.status==='Draft'&&<button className="btn btn-secondary" onClick={()=>beginRevision(viewReport)}>Edit / revise draft</button>}
          {available(viewReport).includes('In Review') && <button className="btn btn-secondary" onClick={() => { setStatusChange({ report: viewReport, newStatus: 'In Review' }); setRemarks('') }}>➤ Send for Review</button>}
          {available(viewReport).includes('Draft') && viewReport.status === 'In Review' && <button className="btn btn-secondary" onClick={()=>{setStatusChange({report:viewReport,newStatus:'Draft'});setRemarks('')}}>Return for Correction</button>}
          {available(viewReport).includes('Approved') && <button className="btn btn-success" onClick={() => { setStatusChange({ report: viewReport, newStatus: 'Approved' }); setRemarks('') }}>✓ Approve</button>}
          {viewReport.officialInspection&&can('report.approve')&&viewReport.status==='Approved'&&<button className="btn btn-secondary" onClick={()=>{setStatusChange({report:viewReport,newStatus:'Draft'});setRemarks('')}}>Return approved report for correction</button>}
          {available(viewReport).includes('Final') && <button className="btn btn-success" onClick={() => { setStatusChange({ report: viewReport, newStatus: 'Final' }); setRemarks('') }}>✓ Mark Final & Issue</button>}
        </div>
      </div>
      {modals}
    </div>
  )
}

function InspectionFields({f,set}){return <div className="form-grid">{inspectionFields.map(k=><div className="field span-all" key={k}><label>{k==='officeDDO'?'Office / DDO':k==='previousObjections'?'Previous audit objections / compliance (optional)':k[0].toUpperCase()+k.slice(1)}</label><textarea className="textarea" rows={2} value={f.inspection?.[k]||''} onChange={e=>set('inspection',{...(f.inspection||{}),[k]:e.target.value})}/></div>)}<div className="field"><label>Approved response period (days)</label><input className="input" type="number" min="1" max="365" value={f.responseDays||''} onChange={e=>set('responseDays',e.target.value)}/></div></div>}
function GenerateModal({ data, onClose, onSave,original,initialAuditId,busy }) {
  const [f, setF] = useState(() => ({
    auditId: original?.auditId||data.audits.find(a=>a.id===initialAuditId)?.id||(data.audits[0] || {}).id || '',
    templateId: original?.templateId||(data.templates[0] || {}).id || '',
    title: original?'Corrigendum · '+original.title:'',
    summary: '',officialInspection:!!original,corrigendumOf:original?.id||null,inspection:original?.inspection||{},responseDays:original?.responseDays||''
  }))
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const audit = data.audits.find((a) => a.id === f.auditId)
  const tpl = data.templates.find((t) => t.id === f.templateId)
  const official=!!(f.officialInspection||audit?.annualPlanId||audit?.assignmentOrder)
  const blocker=reportDraftBlocker(audit,official,f.corrigendumOf,data.reports)
  const invalidInspection=official&&(inspectionFields.slice(0,6).some(k=>!String(f.inspection?.[k]||'').trim())||!Number.isInteger(Number(f.responseDays))||Number(f.responseDays)<1||Number(f.responseDays)>365)
  return (
    <Modal
      open onClose={onClose} title={original ? 'Prepare report corrigendum' : 'Generate Report'} sub="Choose the audit and template. Generation creates a draft that must pass the review and issue steps."
      size="lg"
      footer={
        <>
          <button className="btn btn-secondary" disabled={busy} onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy||!!blocker||!tpl||invalidInspection} onClick={() => onSave(f)}>Generate Draft</button>
        </>
      }
    >
      <div className="callout mb-3"><b>Report workflow</b><div className="small mt-1">1. Generate draft → 2. Independent review → 3. Approval → 4. Final issue</div>{(f.officialInspection||audit?.annualPlanId||audit?.assignmentOrder)&&<div className="small mt-1">Official inspection reports require completed fieldwork and a registered office. Final issue freezes the approved report and records dispatch.</div>}</div>
      {blocker&&<div className="callout mb-3" role="status">{blocker}</div>}{!data.templates.length&&<p className="small muted">No report templates are available. Ask an authorized template manager to add one in Templates.</p>}<div className="form-grid">
        <div className="field span-all">
          <label>Audit <span className="req">*</span></label>
          <select disabled={!!original} className="select" value={f.auditId} onChange={(e) => set('auditId', e.target.value)}>
            {data.audits.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.title} · {a.status}</option>)}
          </select>
        </div>
        <div className="field span-all">
          <label>Template <span className="req">*</span></label>
          <select className="select" value={f.templateId} onChange={(e) => set('templateId', e.target.value)}>
            {data.templates.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.type})</option>)}
          </select>
          {tpl && <span className="help">{tpl.sections.length} sections · {tpl.showCover ? 'cover page · ' : ''}{tpl.footer}</span>}
        </div>
        <div className="field span-all">
          <label>Report title (optional)</label>
          <input className="input" value={f.title} onChange={(e) => set('title', e.target.value)} placeholder={audit && tpl ? `${tpl.type} Report — ${audit.code}` : ''} />
        </div>
        <div className="field span-all">
          <label>Summary note</label>
          <textarea className="textarea" value={f.summary} onChange={(e) => set('summary', e.target.value)} placeholder="One-paragraph summary shown in the registry…" />
        </div>
        <label className="checkbox-row span-all"><input type="checkbox" checked={!!(f.officialInspection||audit?.annualPlanId||audit?.assignmentOrder)} disabled={!!(original||audit?.annualPlanId||audit?.assignmentOrder)} onChange={e=>set('officialInspection',e.target.checked)}/> Official inspection report</label>
      </div>{official&&<><SectionTitle>Official inspection content</SectionTitle><p className="small muted">Complete authority, period, office, methodology, scope, limitations and approved response days before generating.</p><InspectionFields f={f} set={set}/></>}
    </Modal>
  )
}

function TemplatePreviewModal({ template, onClose, onEdit }) {
  return (
    <Modal open onClose={onClose} title={template.name} sub={template.type} size="md"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
          {onEdit&&<button className="btn btn-primary" onClick={onEdit}>✎ Edit template</button>}
        </>
      }>
      <div style={{ height: 4, background: template.accent || '#8b53ac', borderRadius: 4, marginBottom: 12 }} />
      <p className="muted small" style={{ marginTop: 0 }}>{template.description}</p>
      <SectionTitle>Sections ({template.sections.length})</SectionTitle>
      <ol className="small" style={{ margin: '8px 0 14px', paddingLeft: 20, lineHeight: 1.6 }}>
        {template.sections.map((s, i) => <li key={i}>{s}{!REPORT_SECTIONS.includes(s)&&<span className="muted small"> (legacy section)</span>}</li>)}
      </ol>
      <div className="flex wrap" style={{ gap: 6 }}>
        <span className="tag">{template.showCover ? 'Cover page' : 'No cover'}</span>
        <span className="tag">{template.showTOC ? 'With contents' : 'No contents'}</span>
        <span className="tag">Accent {template.accent || '#8b53ac'}</span>
      </div>
      <p className="small muted mt-2">Audience: {template.audience==='auditee'?'Audited office':'Internal audit'} · Signature policy: {template.signatureMode==='required'?'Required before closure':'Optional'}</p>{template.footer && <p className="muted tiny mt-2"><b>Footer:</b> {template.footer}</p>}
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
    audience:template?.audience||'internal',signatureMode:template?.signatureMode||'optional',signatureAuthority:template?.signatureAuthority||'',signerFingerprint:template?.signerFingerprint||'',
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
      open onClose={onClose} title={isNew ? 'New Report Template' : `Edit Template — ${template.name}`} size="lg"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!f.name.trim() || f.sections.length === 0} onClick={() => onSave(f)}>Save Template</button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field span-all">
          <label>Template name <span className="req">*</span></label>
          <input className="input" value={f.name} onChange={(e) => set('name', e.target.value)} />
        </div>
        <div className="field">
          <label>Type</label>
          <select className="select" value={f.type} onChange={(e) => set('type', e.target.value)}>
            {['Executive', 'Detailed', 'Compliance', 'Performance', 'Planning'].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Accent colour</label>
          <div className="flex" style={{ gap: 8 }}>
            {['#8b53ac', '#036dc9', '#0f9d6e', '#d97706', '#ff3381', '#70428a'].map((c) => (
              <span key={c} data-demo-accent={c} onClick={() => set('accent', c)} style={{ width: 26, height: 26, borderRadius: 8, background: c, cursor: 'pointer', outline: f.accent === c ? '2.5px solid var(--text)' : 'none', outlineOffset: 2 }} />
            ))}
          </div>
        </div>
        <div className="field span-all"><label>Report audience</label><select className="select" value={f.audience} onChange={e=>set("audience",e.target.value)}><option value="internal">Internal audit</option><option value="auditee">Audited office (issued only)</option></select><p className="small muted">Office reports omit internal work papers, portfolio sections and review remarks.</p></div>
        <div className="field span-all">
          <label>Detached signature policy (inspection reports)</label><select className="select" value={f.signatureMode} onChange={e=>set('signatureMode',e.target.value)}><option value="optional">Optional / unsigned prototype</option><option value="required">Required before audit closure</option></select><label>Policy authority / order</label><input className="input" value={f.signatureAuthority} onChange={e=>set('signatureAuthority',e.target.value)}/><label>Authorized certificate SHA-256 (optional)</label><input className="input" value={f.signerFingerprint} onChange={e=>set('signerFingerprint',e.target.value)}/><p className="small muted">Local detached verification is not certificate trust validation.</p></div><div className="field span-all"><label>Description</label>
          <textarea className="textarea" value={f.description} onChange={(e) => set('description', e.target.value)} />
        </div>
        <div className="field span-all">
          <label>Sections ({f.sections.length})</label><div className="flex-between wrap mb-2"><span className="muted small">Choose sections with real report content and arrange them in order.</span><button type="button" className="btn btn-secondary btn-sm" onClick={()=>set('sections',[...(SECTION_PRESETS[f.type]||SECTION_PRESETS.Detailed)])}>Use {f.type} preset</button></div>
          <div className="flex-col" style={{ gap: 6 }}>
            {f.sections.map((s, i) => (
              <div key={i} className="flex-between" style={{ border: '1px solid var(--border)', borderRadius: 8, padding: '6px 10px' }}>
                <span className="small"><span className="muted">{i + 1}.</span> {s}{!REPORT_SECTIONS.includes(s)&&<span className="cell-sub">Legacy section without renderer</span>}</span>
                <span className="flex" style={{ gap: 3 }}>
                  <button className="btn-icon" style={{ width: 24, height: 24 }} title="Move up" onClick={() => move(i, -1)}>↑</button>
                  <button className="btn-icon" style={{ width: 24, height: 24 }} title="Move down" onClick={() => move(i, 1)}>↓</button>
                  <button className="btn-icon danger" style={{ width: 24, height: 24 }} title="Remove" onClick={() => set('sections', f.sections.filter((_, x) => x !== i))}>✕</button>
                </span>
              </div>
            ))}
          </div>
          <div className="flex mt-1" style={{ gap: 8 }}>
            <select className="select" aria-label="Report section" style={{flex:1}} value={newSection} onChange={e=>setNewSection(e.target.value)}><option value="">Choose a report section</option>{REPORT_SECTIONS.filter(s=>!f.sections.includes(s)).map(s=><option key={s}>{s}</option>)}</select>
            <button className="btn btn-secondary" disabled={!newSection||f.sections.includes(newSection)} onClick={() => { set('sections', [...f.sections, newSection]); setNewSection('') }}>+ Add</button>
          </div>
        </div>
        <div className="field">
          <label>Footer text</label>
          <input className="input" value={f.footer} onChange={(e) => set('footer', e.target.value)} />
        </div>
        <div className="field">
          <label>Options</label>
          <div className="flex-col" style={{ gap: 6 }}>
            <label className="checkbox-row"><input type="checkbox" checked={f.showCover} onChange={(e) => set('showCover', e.target.checked)} /> Include cover page</label>
            <label className="checkbox-row"><input type="checkbox" checked={f.showTOC} onChange={(e) => set('showTOC', e.target.checked)} /> Include table of contents</label>
          </div>
        </div>
      </div>
    </Modal>
  )
}

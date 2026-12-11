import {evidenceParaIds} from '../lib/evidenceProvenance.js'
import ReferralPanel,{IncomingReferrals} from '../components/ReferralPanel.jsx'
import OfficialFollowup from '../components/OfficialFollowup.jsx'
import ParaDisposition from '../components/ParaDisposition.jsx'
import ParaReply from '../components/ParaReply.jsx'
import ParaClassification from '../components/ParaClassification.jsx'
import {partOf,managedPara,PARTS} from '../lib/officialParaRules.js'
import {assertAuditParent} from '../lib/commandRules.js'
import { RecoveryPanel } from '../components/ParaFollowup'
import { FINDING_CATEGORIES } from '../lib/tenderRules.js'
// Findings registry - all findings across audits with full lifecycle actions.
// The detail view is a dedicated page (/findings/:id) with back navigation,
// not a modal.
import { useEffect, useMemo, useState } from 'react'
import { useData } from '../context/DataContext'
import { navigate, getQuery, useRoute } from '../lib/router'
import { appendFindingResponse, transitionFinding } from '../lib/findings.js'
import { Badge, DataTable, PageHead, Modal, SeverityBadge, StatCard, EscalationBadge, PrintButton, Empty } from '../components/ui'
import { CommsActionModal, CommsHistory } from '../components/comms'
import { fmtDate, fmtDateTime, fmtINR, daysFromNow } from '../lib/utils'
import { AlertTriangle, Flame, Clock, CheckCircle2, Eye, Bell, ArrowUpRight, SlidersHorizontal, ChevronDown, ChevronUp } from 'lucide-react'

const CATEGORIES = FINDING_CATEGORIES
const STATUSES = ['Open', 'Under Review', 'Action Planned', 'Resolved', 'Closed', 'Disposed']

export default function Findings() {
  const { data, currentUser, can, toast, commitCommunication } = useData()
  const route=useRoute()
  const q0 = getQuery()
  const [sevF, setSevF] = useState(q0.get('severity') || 'all')
  const [statusF, setStatusF] = useState(q0.get('status') || 'all')
  const [deptF, setDeptF] = useState(q0.get('dept') ? (data.departments.find((d) => d.code === q0.get('dept')) || {}).id || 'all' : 'all')
  const [catF, setCatF] = useState('all')
  const [partF, setPartF] = useState('all')
  const [sourceF, setSourceF] = useState('all')
  const [fyF, setFyF] = useState('all')
  const [officeF, setOfficeF] = useState('all')
  const [ageF, setAgeF] = useState('all')
  const [showMoreFilters, setShowMoreFilters] = useState(false)
  const [remindF, setRemindF] = useState(null) // finding being reminded
  const extraFilterCount = [partF, sourceF, fyF, officeF, ageF].filter((v) => v !== 'all').length
  const resetAllFilters = () => { setSevF('all'); setStatusF('all'); setDeptF('all'); setCatF('all'); setPartF('all'); setSourceF('all'); setFyF('all'); setOfficeF('all'); setAgeF('all') }

  // Legacy deep links (?finding=<id>) keep working: they now redirect to the
  // dedicated detail page.
  useEffect(()=>{const id=getQuery().get('finding');if(id)navigate('/findings/'+encodeURIComponent(id))},[route])

  const deptName = (id) => (data.departments.find((d) => d.id === id) || {}).name || '—'

  const rows = useMemo(
    () =>
      data.findings
        .filter((f) => sevF === 'all' || f.severity === sevF)
        .filter((f) => {
          if (statusF === 'all') return true
          if (statusF === '__open') return !['Resolved', 'Closed','Disposed'].includes(f.status)
          if (statusF === '__overdue') return !['Resolved', 'Closed','Disposed'].includes(f.status) && daysFromNow(f.dueDate) < 0
          if (statusF === 'Resolved+Closed') return f.status === 'Resolved' || f.status === 'Closed'
          return f.status === statusF
        })
        .filter((f) => deptF === 'all' || f.departmentId === deptF)
        .filter((f) => catF === 'all' || f.category === catF)
        .filter(f=>partF==='all'||partOf(f)===partF)
        .filter(f=>sourceF==='all'||(f.source||'Legacy')===sourceF)
        .filter(f=>fyF==='all'||data.audits.find(a=>a.id===f.auditId)?.fiscalYear===fyF)
        .filter(f=>officeF==='all'||(f.unitId||data.audits.find(a=>a.id===f.auditId)?.unitId||'')===officeF)
        .filter(f=>ageF==='all'||Date.now()-Date.parse(f.issuedAt||f.raisedDate)>=Number(ageF)*86400000),
    [data.findings,data.audits,sevF,statusF,deptF,catF,partF,sourceF,fyF,officeF,ageF]
  )

  const counts = useMemo(() => ({
    open: data.findings.filter((f) => !['Resolved', 'Closed','Disposed'].includes(f.status)).length,
    critical: data.findings.filter((f) => f.severity === 'Critical' && !['Resolved', 'Closed','Disposed'].includes(f.status)).length,
    overdue: data.findings.filter((f) => !['Resolved', 'Closed','Disposed'].includes(f.status) && daysFromNow(f.dueDate) < 0).length,
    resolved: data.findings.filter((f) => ['Resolved', 'Closed'].includes(f.status)).length
  }), [data.findings])

  const coordinatorFor = (f) => data.users.find((u) => u.role === 'coordinator' && u.departmentId === f.departmentId)
  const auditOf = (f) => data.audits.find((a) => a.id === f.auditId)

  // ---- manual reminder on a finding: remark + recipients, fully logged ----
  const sendFindingReminder=async({recipients,remark,operationId})=>{
    await commitCommunication({kind:'Reminder',contextType:'Finding',contextId:remindF.id,actorId:currentUser.id,recipientIds:recipients.map(r=>r.userId),remark,operationId})
    setRemindF(null);toast('Reminder recorded and notices delivered locally')
  }

  return (
    <div>
      <PageHead
        title="Findings"
        sub={`${data.findings.length} findings across all audits · full lifecycle tracking with department responses`}
        actions={<PrintButton label="Print" title="Print this view (or save as PDF)" />}
      />

      <div className="grid grid-4 mb-3">
        <StatCard label="Open Findings" icon={{ glyph: <AlertTriangle size={16} />, color: '#70428a' }} value={counts.open} strip="#8b53ac" onClick={() => { setStatusF('__open'); setSevF('all') }} foot="all severities" />
        <StatCard label="Critical" icon={{ glyph: <Flame size={16} />, color: '#cc004e' }} value={counts.critical} strip="#cc004e" onClick={() => { setSevF('Critical'); setStatusF('__open') }} foot="critical severity, unresolved" />
        <StatCard label="Overdue" icon={{ glyph: <Clock size={16} />, color: '#c21f38' }} value={counts.overdue} strip="#e0364f" onClick={() => { setStatusF('__overdue'); setSevF('all') }} foot="response window expired" />
        <StatCard label="Resolved / Closed" icon={{ glyph: <CheckCircle2 size={16} />, color: '#0b7f58' }} value={counts.resolved} strip="#0f9d6e" onClick={() => { setStatusF('Resolved+Closed'); setSevF('all') }} foot="closed after verification" />
      </div>

      <div className="flex-between wrap mb-3" style={{ gap: 10 }}>
        <div className="flex wrap" style={{ gap: 6 }}>
          <button type="button" className={`chip ${partF === 'all' ? 'active' : ''}`} onClick={() => setPartF('all')}>
            All parts ({data.findings.length})
          </button>
          {PARTS.map((p) => (
            <button key={p} type="button" className={`chip ${partF === p ? 'active' : ''}`} onClick={() => setPartF(partF === p ? 'all' : p)}>
              {p}: {data.findings.filter((f) => partOf(f) === p).length}
            </button>
          ))}
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/objections')}>
          Open Audit Objection Register <ArrowUpRight size={13} />
        </button>
      </div>

      <IncomingReferrals />

      {showMoreFilters && (
        <div className="filter-panel mb-3">
          <div className="filter-panel-extra">
            <div className="field">
              <label>Part</label>
              <select className="select" aria-label="Part" value={partF} onChange={(e) => setPartF(e.target.value)}>
                <option value="all">All parts</option>
                {PARTS.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Source</label>
              <select className="select" aria-label="Source" value={sourceF} onChange={(e) => setSourceF(e.target.value)}>
                <option value="all">All sources</option>
                {[...new Set(data.findings.map((f) => f.source || 'Legacy'))].map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Fiscal year</label>
              <select className="select" aria-label="Fiscal year" value={fyF} onChange={(e) => setFyF(e.target.value)}>
                <option value="all">All FYs</option>
                {[...new Set(data.audits.map((a) => a.fiscalYear).filter(Boolean))].map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Office / unit</label>
              <select className="select" aria-label="Office" value={officeF} onChange={(e) => setOfficeF(e.target.value)}>
                <option value="all">All offices</option>
                {data.departments.flatMap((d) => (d.units || []).map((u) => <option key={u.id} value={u.id}>{u.name}</option>))}
              </select>
            </div>
            <div className="field">
              <label>Minimum age (days)</label>
              <select className="select" aria-label="Minimum age" value={ageF} onChange={(e) => setAgeF(e.target.value)}>
                <option value="all">All ages</option>
                {['30', '90', '365'].map((v) => <option key={v} value={v}>{v}+ days</option>)}
              </select>
            </div>
          </div>
          {extraFilterCount > 0 && (
            <div className="flex mt-2" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={resetAllFilters}>Reset all filters</button>
            </div>
          )}
        </div>
      )}
      <DataTable
        rows={rows}
        columns={[
          {
            key: 'title', label: 'Finding', sortable: true,
            render: (f) => (
              <div style={{ maxWidth: 340 }}>
                <div className="cell-strong ellipsis" title={f.title}>{f.title}</div>
                <div className="cell-sub">{f.auditCode} · {f.category} · {deptName(f.departmentId)}</div>
              </div>
            )
          },
          {key:'part',label:'Part',render:f=>partOf(f)},
          { key: 'severity', label: 'Severity', sortable: true, render: (f) => <SeverityBadge s={f.severity} /> },
          { key: 'status', label: 'Status', sortable: true, render: (f) => <Badge kind={f.status}>{f.status}</Badge> },
          { key: 'amountInvolved', label: 'Amount', num: true, sortable: true, render: (f) => f.amountInvolved ? fmtINR(f.amountInvolved) : '—' },
          { key: 'raisedDate', label: 'Raised', sortable: true, render: (f) => <span className="nowrap small">{fmtDate(f.raisedDate)}</span> },
          {
            key: 'dueDate', label: 'Response Due', sortable: true,
            render: (f) => (
              <span className="nowrap small">
                {fmtDate(f.dueDate)}
                {daysFromNow(f.dueDate) < 0 && !['Resolved', 'Closed','Disposed'].includes(f.status) && <span className="badge danger" style={{ marginLeft: 5 }}>late</span>}
              </span>
            )
          },
          {
            key: 'responses', label: 'Responses', num: true, sortable: true, sort: (f) => (f.responses || []).length,
            render: (f) => (f.responses || []).length || <span className="muted">—</span>
          },
          {
            key: '__actions', label: '', render: (f) => (
              <div className="row-actions">
                <button className="btn-icon" title="View details" aria-label="View details" onClick={() => navigate(`/findings/${f.id}`)}><Eye size={14} /></button>
                {can('reminders.send') && !managedPara(f) && !['Resolved', 'Closed','Disposed'].includes(f.status) && (
                  <button className="btn-icon" title="Send reminder (with remark & recipients)" aria-label="Send reminder" onClick={() => setRemindF(f)}><Bell size={14} /></button>
                )}
                <button className="btn-icon" title="Open audit" aria-label="Open audit" onClick={() => navigate(`/audit/${f.auditId}`)}><ArrowUpRight size={14} /></button>
              </div>
            )
          }
        ]}
        searchKeys={['title', 'category','paraReference','ruleReference', 'auditCode', 'severity', 'status', (f) => deptName(f.departmentId)]}
        searchPlaceholder="Search findings…"
        filters={[
          { label: 'Severity', value: sevF, onChange: setSevF, options: [{ value: 'all', label: 'All severities' }, ...['Critical', 'High', 'Medium', 'Low'].map((s) => ({ value: s, label: s }))] },
          { label: 'Status', value: statusF, onChange: setStatusF, options: [{ value: 'all', label: 'All statuses' }, ...STATUSES.map((s) => ({ value: s, label: s })), { value: '__open', label: 'Open (unresolved)' }, { value: '__overdue', label: 'Overdue' }, { value: 'Resolved+Closed', label: 'Resolved or Closed' }] },
          { label: 'Category', value: catF, onChange: setCatF, options: [{ value: 'all', label: 'All categories' }, ...[...new Set([...CATEGORIES,...data.findings.map(f=>f.category).filter(Boolean)])].map((c) => ({ value: c, label: c }))] },
          { label: 'Department', value: deptF, onChange: setDeptF, options: [{ value: 'all', label: 'All departments' }, ...data.departments.map((d) => ({ value: d.id, label: d.name }))] }
        ]}
        toolbarExtra={
          <button type="button" className={`btn btn-secondary btn-sm`} onClick={() => setShowMoreFilters((v) => !v)}>
            <SlidersHorizontal size={13} />
            More filters{extraFilterCount > 0 ? ` (${extraFilterCount})` : ''}
            {showMoreFilters ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        }
        rowClick={(f) => navigate(`/findings/${f.id}`)}
        csvName="findings"
        emptyTitle="No findings match"
        emptySub="Adjust the filters to see more results."
      />

      {/* reminder modal — remark + role-based recipients */}
      <CommsActionModal
        open={!!remindF} onClose={() => setRemindF(null)}
        kind="Reminder" onSend={sendFindingReminder}
        currentUser={currentUser} users={data.users}
        audit={remindF ? auditOf(remindF) : null}
        coordinatorId={remindF ? ((coordinatorFor(remindF) || {}).id || null) : null}
        contextTitle={remindF ? remindF.title : ''}
        contextSub={remindF ? `${remindF.auditCode} · ${deptName(remindF.departmentId)}` : ''}
        dueLabel={remindF ? fmtDate(remindF.dueDate) : ''}
        initialGroups={['coord']}
      />
    </div>
  )
}

/* ==========================================================================
   Finding detail page (/findings/:id) — replaces the old detail modal.
   ========================================================================== */
export function FindingDetail({ id }) {
  const { data, guardedRecord, commitCommunication, currentUser, can, toast } = useData()
  const view = data.findings.find(f=>f.id===id)
  const [response, setResponse] = useState('')
  const [respondOpen, setRespondOpen] = useState(false)
  const [remarks, setRemarks] = useState('')
  const [statusChange, setStatusChange] = useState(null) // {finding, newStatus}
  const [remindF, setRemindF] = useState(null) // finding being reminded

  const deptName = (depId) => (data.departments.find((d) => d.id === depId) || {}).name || '—'
  const viewAudit=view&&data.audits.find(a=>a.id===view.auditId&&a.departmentId===view.departmentId)
  const linkedEvidence=currentUser.role==='coordinator'?[]:(viewAudit?.evidence||[]).filter(e=>evidenceParaIds(e).includes(id))
  const coordinatorFor = (f) => data.users.find((u) => u.role === 'coordinator' && u.departmentId === f.departmentId)
  const auditOf = (f) => data.audits.find((a) => a.id === f.auditId)

  if (!view) {
    return (
      <div>
        <PageHead backTo="/findings" title="Finding not found" sub="It may have been removed, or you followed a stale link." />
        <Empty icon="?" title="Finding unavailable" sub="This finding is outside your current scope or no longer exists.">
          <button className="btn btn-secondary" onClick={() => navigate('/findings')}>Back to findings</button>
        </Empty>
      </div>
    )
  }

  const sendFindingReminder=async({recipients,remark,operationId})=>{
    const updated=await commitCommunication({kind:'Reminder',contextType:'Finding',contextId:view.id,actorId:currentUser.id,recipientIds:recipients.map(r=>r.userId),remark,operationId})
    setRemindF(null);toast('Reminder recorded and notices delivered locally')
  }

  const submitResponse = async () => {
    let upd
    try {
      upd=await guardedRecord('findings',view.id,['audits'],(old,rows,write,actor)=>{assertAuditParent(rows,old);return {...appendFindingResponse(old,actor,response),revision:(old.revision||0)+1}},{actions:['finding.respond'],logAction:'Responded to finding',logDetail:view.title,notifications:(next,old,rows)=>[{userIds:[next.raisedBy,...rows.users.filter(u=>u.role==='cao').map(u=>u.id)],type:'Finding',title:'Department response received',body:next.title,link:'#/findings/'+next.id}]})
    } catch (error) { toast(error.message, 'error'); return }
    setRespondOpen(false); setResponse('')
    toast('Response submitted')
  }

  const applyStatus = async () => {
    const { finding, newStatus } = statusChange
    try{await guardedRecord('findings',finding.id,['audits'],(old,rows,write,actor)=>{assertAuditParent(rows,old);return {...transitionFinding(old,newStatus,actor,remarks,finding.status),revision:(old.revision||0)+1}},{actions:['finding.close'],logAction:'Finding marked '+newStatus,logDetail:finding.title,logRemarks:remarks,notifications:(next,old,rows)=>[{userIds:[next.raisedBy,...rows.users.filter(u=>u.role==='cao'||u.role==='coordinator'&&u.departmentId===next.departmentId).map(u=>u.id)],type:'Finding',title:'Finding marked '+newStatus,body:next.title,remarks,link:'#/findings/'+next.id}]})}catch(error){toast(error.message,'error');return}
    setStatusChange(null); setRemarks('')
    toast(`Finding marked ${newStatus}`)
  }

  return (
    <div>
      <PageHead
        backTo="/findings" backLabel="Back to findings"
        title={view.title}
        sub={`${view.auditCode} · raised by ${view.raisedByName} · ${deptName(view.departmentId)}`}
        actions={<PrintButton label="Print" title="Print this finding (or save as PDF)" />}
      />
      <div className="finding-detail">
        <div className="finding-summary">
          <div className="flex wrap mb-2" style={{ gap: 8 }}>
            <SeverityBadge s={view.severity} />
            <Badge kind={view.status}>{view.status}</Badge>
            <span className="tag">{view.category}</span>
            {view.amountInvolved > 0 && <span className="badge rose">{fmtINR(view.amountInvolved)}</span>}
          </div>
          <p style={{ color: 'var(--text-2)' }}>{view.description}</p>
          <div className="finding-meta grid grid-4 mt-2">
            <div><span className="muted tiny">RAISED</span><div className="small bold">{fmtDate(view.raisedDate)}</div></div>
            <div><span className="muted tiny">RESPONSE DUE</span><div className="small bold">{fmtDate(view.dueDate)}</div></div>
            <div><span className="muted tiny">LEGACY LINKED RECORD</span><div className="small bold">{(() => { const o = data.observations.find((x) => x.findingId === view.id); return o ? <EscalationBadge level={o.escalationLevel} /> : '—' })()}</div></div>
            <div><span className="muted tiny">AUDIT</span><button className="btn btn-soft btn-sm" onClick={() => navigate(`/audit/${view.auditId}`)}>{view.auditCode} <ArrowUpRight size={13} /></button></div>
          </div>
        </div>
        {(view.paraReference || view.ruleReference || view.recommendation) && (
          <div className="para-record">
            <p className="small"><strong>Para reference:</strong> {view.paraReference || '—'}</p>
            <p className="small"><strong>Rule / evidence:</strong> {view.ruleReference || '—'}</p>
            <p className="small mb-0"><strong>Recommendation:</strong> {view.recommendation || '—'}</p>
          </div>
        )}
        {currentUser.role !== 'coordinator' && viewAudit && (
          <div className="card mb-3">
            <div className="card-head">
              <h4>Linked evidence ({linkedEvidence.length})</h4>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/audit/' + viewAudit.id + '?tab=evidence')}>
                Open audit evidence <ArrowUpRight size={13} />
              </button>
            </div>
            <div className="card-pad">
              {linkedEvidence.length ? (
                <div className="sub-item-list">
                  {linkedEvidence.map((e) => (
                    <div className="sub-item" key={e.id}>
                      <div className="small bold">{e.name}</div>
                      <div className="tiny muted">{e.documentReference || 'Reference not recorded'}{e.pageReference ? ' · ' + e.pageReference : ''}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="small muted mb-0">No visible evidence linked to this finding.</p>
              )}
            </div>
          </div>
        )}
        <ParaClassification key={'class-'+view.id} id={view.id}/><ParaReply key={'reply-'+view.id} id={view.id}/><RecoveryPanel key={view.id} id={view.id}/><ParaDisposition key={'disp-'+view.id} id={view.id}/><OfficialFollowup key={'follow-'+view.id} id={view.id}/><ReferralPanel key={'ref-'+view.id} id={view.id}/>
        <section className="card para-panel"><div className="para-panel-head"><h4>Responses & History</h4></div><div className="para-panel-body">
          <div className="timeline">
            {(view.responses || []).length === 0 && <div className="muted small mb-2">No responses yet.</div>}
            {(view.responses || []).map((r, i) => (
              <div key={i} className="tl-item">
                <span className="tl-dot ok" />
                <div className="tl-title">{r.type} — {r.by}</div>
                <div className="tl-meta">{fmtDateTime(r.date)}</div>
                <div className="tl-body">{r.text}</div>
              </div>
            ))}
          </div>
        </div></section>
        <div className="mt-1 mb-1">
          <CommsHistory
            logs={data.commsLogs.filter((l) => l.contextType === 'Finding' && l.contextId === view.id)}
            users={data.users}
            title="Reminders & Escalations on this Finding"
          />
        </div>

        <div className="para-actions">
          {can('reminders.send') && !managedPara(view) && !['Resolved', 'Closed','Disposed'].includes(view.status) && (
            <button className="btn btn-soft" onClick={() => setRemindF(view)}><Bell size={14} /> Send Reminder</button>
          )}
          {can('finding.respond') && !managedPara(view) && !['Resolved', 'Closed','Disposed'].includes(view.status) && (
            <button className="btn btn-primary" onClick={() => { setRespondOpen(true); setResponse('') }}>Submit Department Response</button>
          )}
          {can('finding.close') && !managedPara(view) && !['Resolved', 'Closed','Disposed'].includes(view.status) && (
            <>
              <button className="btn btn-soft" onClick={() => setStatusChange({ finding: view, newStatus: 'Under Review' })}>Mark Under Review</button>
              <button className="btn btn-success" onClick={() => setStatusChange({ finding: view, newStatus: 'Resolved' })}>Mark Resolved</button>
              <button className="btn btn-soft" onClick={() => setStatusChange({ finding: view, newStatus: 'Closed' })}>Close</button>
            </>
          )}
        </div>
      </div>

      {/* respond */}
      <Modal
        open={respondOpen} onClose={() => setRespondOpen(false)} title="Department Response"
        sub={view.title}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setRespondOpen(false)}>Cancel</button>
            <button className="btn btn-primary" disabled={!response.trim()} onClick={submitResponse}>Submit Response</button>
          </>
        }
      >
        <div className="field">
          <label>Response <span className="req">*</span></label>
          <textarea className="textarea wide" style={{ minHeight: 130 }} value={response} onChange={(e) => setResponse(e.target.value)} placeholder="Action taken or clarification for the audit team…" />
        </div>
      </Modal>

      {/* reminder modal — remark + role-based recipients */}
      <CommsActionModal
        open={!!remindF} onClose={() => setRemindF(null)}
        kind="Reminder" onSend={sendFindingReminder}
        currentUser={currentUser} users={data.users}
        audit={remindF ? auditOf(remindF) : null}
        coordinatorId={remindF ? ((coordinatorFor(remindF) || {}).id || null) : null}
        contextTitle={remindF ? remindF.title : ''}
        contextSub={remindF ? `${remindF.auditCode} · ${deptName(remindF.departmentId)}` : ''}
        dueLabel={remindF ? fmtDate(remindF.dueDate) : ''}
        initialGroups={['coord']}
      />

      {/* status change with remarks */}
      <Modal
        open={!!statusChange} onClose={() => setStatusChange(null)}
        title={statusChange ? `Mark as ${statusChange.newStatus}` : ''}
        sub={statusChange ? statusChange.finding.title : ''}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setStatusChange(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={applyStatus} disabled={statusChange && ['Resolved','Closed'].includes(statusChange.newStatus) && !remarks.trim()}>Confirm</button>
          </>
        }
      >
        <div className="field">
          <label>Remarks {statusChange && ['Resolved','Closed'].includes(statusChange.newStatus) ? <span className="req">*</span> : ''}</label>
          <textarea className="textarea wide" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Included in the notification to stakeholders" />
        </div>
      </Modal>
    </div>
  )
}

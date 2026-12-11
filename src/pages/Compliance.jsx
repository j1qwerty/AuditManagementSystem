import {complianceCases} from '../lib/complianceCases.js'
import { ComplianceResponsePanel, ResolutionForm } from '../components/ParaFollowup'
import { resolveCompliance } from '../lib/paraRules.js'
// Compliance Tracking - observation follow-up with reminders, escalations
// (level selection) and resolution with remarks.
// Reminders & escalations require a remark and let the sender pick recipients
// (audit team, department coordinator, roles above / same level / below).
// Every manual and automatic action is recorded in the communication log,
// the observation history, the activity trail and notifications.
// The case detail view is a dedicated page (/compliance/:id) with back
// navigation; issued paras link to /findings/:id instead.
import { useMemo, useState } from 'react'
import { useData } from '../context/DataContext'
import { navigate, useTabMemory } from '../lib/router'
import {
  Badge, DataTable, PageHead, Modal, StatCard, Tabs, EscalationBadge, SectionTitle, PrintButton, Empty, KV
} from '../components/ui'
import { CommsActionModal, CommsLogTable, CommsHistory } from '../components/comms'
import { fmtDate, fmtDateTime, daysFromNow } from '../lib/utils'
import { visibleCommsLogs } from '../lib/comms'
import { canModule } from '../lib/permissions'
import { ShieldCheck, AlertCircle, Clock, ArrowUpCircle, CheckCircle2, Eye, Bell, Check, ArrowUpRight } from 'lucide-react'

/* --------------------------------------------------------------------------
   Shared reminder / escalation / resolution actions used by both the list
   page and the case detail page.
   -------------------------------------------------------------------------- */
function useComplianceActions(onUpdated) {
  const { data, guardedRecord, notify, commitCommunication, currentUser, toast } = useData()
  const [remindO, setRemindO] = useState(null)
  const [escalateO, setEscalateO] = useState(null)
  const [resolveO, setResolveO] = useState(null)
  const [escLevel, setEscLevel] = useState(1)
  const [altDept, setAltDept] = useState('')

  const caoIds = data.users.filter((u) => u.role === 'cao').map((u) => u.id)
  const auditOf = (o) => data.audits.find((a) => a.id === o.auditId)
  const coordinatorFor = (o) => data.users.find((u) => u.role === 'coordinator' && u.departmentId === o.departmentId)
  const deptName = (id) => (data.departments.find((d) => d.id === id) || {}).name || '—'

  // ---- send manual reminder (remark + selected recipients, all logged) ----
  const sendReminder = async ({ recipients, remark, operationId }) => {
    const updated = await commitCommunication({ kind: 'Reminder', contextType: 'Observation', contextId: remindO.id, actorId: currentUser.id, recipientIds: recipients.map(r => r.userId), remark, operationId })
    setRemindO(null); onUpdated && onUpdated(updated); toast('Reminder recorded and notices delivered locally')
  }

  // ---- manual escalation (level + remark + selected recipients) ----
  const doEscalate = async ({ recipients, remark, level, altDeptId, operationId }) => {
    const updated = await commitCommunication({ kind: 'Escalation', contextType: 'Observation', contextId: escalateO.id, actorId: currentUser.id, recipientIds: recipients.map(r => r.userId), remark, level, altDeptId, operationId })
    setEscalateO(null); setAltDept(''); onUpdated && onUpdated(updated); toast('Escalation recorded and notices delivered locally')
  }

  const doResolve = async (form) => {
    try {
      const upd = await guardedRecord('observations', resolveO.id, ['users', 'rolePermissions', 'findings'], (old, rows) => resolveCompliance(old, rows, currentUser.id, form), { logAction: 'Resolved observation', logDetail: resolveO.title, logRemarks: form.note })
      setResolveO(null); onUpdated && onUpdated(upd); toast('Observation resolved')
      await notify([...caoIds, coordinatorFor(upd)?.id].filter(Boolean), 'Compliance', 'Observation resolved — ' + upd.title, form.note, '#/compliance/' + upd.id, form.note)
    } catch (e) { toast(e.message, 'error') }
  }

  const openRemind = (o) => setRemindO(o)
  const openEscalate = (o) => { setEscalateO(o); setEscLevel(Math.min(4, (o.escalationLevel || 0) + 1)); setAltDept('') }
  const openResolve = (o) => setResolveO(o)

  const modals = (
    <>
      {/* reminder modal — remark + role-based recipients */}
      <CommsActionModal
        open={!!remindO} onClose={() => setRemindO(null)}
        kind="Reminder" onSend={sendReminder}
        currentUser={currentUser} users={data.users}
        audit={remindO ? auditOf(remindO) : null}
        coordinatorId={remindO ? ((coordinatorFor(remindO) || {}).id || null) : null}
        contextTitle={remindO ? remindO.title : ''}
        contextSub={remindO ? `${auditOf(remindO) ? auditOf(remindO).code + ' · ' : ''}${deptName(remindO.departmentId)}` : ''}
        dueLabel={remindO ? fmtDate(remindO.dueDate) : ''}
        initialGroups={['coord']}
      />

      {/* escalate modal — level + remark + role-based recipients */}
      <CommsActionModal
        open={!!escalateO} onClose={() => setEscalateO(null)}
        kind="Escalation" onSend={doEscalate}
        currentUser={currentUser} users={data.users}
        audit={escalateO ? auditOf(escalateO) : null}
        coordinatorId={escalateO ? ((coordinatorFor(escalateO) || {}).id || null) : null}
        contextTitle={escalateO ? escalateO.title : ''}
        contextSub={escalateO ? `${auditOf(escalateO) ? auditOf(escalateO).code + ' · ' : ''}${deptName(escalateO.departmentId)}` : ''}
        dueLabel={escalateO ? fmtDate(escalateO.dueDate) : ''}
        initialLevel={escLevel}
        initialGroups={['coord', 'role:cao']}
        levelDefaults={{
          1: ['coord', 'role:cao'],
          2: ['coord', 'role:cao'],
          3: ['role:director', 'role:cao'],
          4: ['role:director', 'role:admin', 'role:cao']
        }}
        altDeptOptions={data.departments.filter((d) => d.id !== ((escalateO || {}).departmentId)).map((d) => ({ id: d.id, name: d.name }))}
        altDeptValue={altDept}
        onAltDeptChange={setAltDept}
      />

      {/* resolve modal */}
      <Modal
        open={!!resolveO} onClose={() => setResolveO(null)} title="Resolve Observation" sub={resolveO ? resolveO.title : ''}
        footer={null}
      >
        {resolveO && <ResolutionForm key={resolveO.id} onResolve={doResolve} />}
      </Modal>
    </>
  )

  return { openRemind, openEscalate, openResolve, modals }
}

export default function Compliance() {
  const { data, currentUser, can } = useData()
  const [tab, setTab] = useTabMemory('open')
  const [deptF, setDeptF] = useState('all')
  const [statusF, setStatusF] = useState('all')
  const [overdueOnly, setOverdueOnly] = useState(false)

  // Roles without the compliance module may still open this page, but only to
  // read the communication log entries that concern them.
  const hasCompliance = canModule(currentUser, 'compliance')
  const activeTab = hasCompliance ? tab : 'log'
  const { openRemind, openEscalate, openResolve, modals } = useComplianceActions()

  const deptName = (id) => (data.departments.find((d) => d.id === id) || {}).name || '—'

  const cases = useMemo(() => complianceCases(data.observations, data.findings), [data.observations, data.findings])
  // Issued paras open on the finding detail page; independent cases get the
  // compliance case page.
  const openCase = o => o.canonicalParaId ? navigate('/findings/' + encodeURIComponent(o.canonicalParaId)) : navigate('/compliance/' + encodeURIComponent(o.id))
  const rows = useMemo(() => {
    let list = cases
    if (activeTab === 'open') list = list.filter((o) => !['Resolved'].includes(o.status))
    if (activeTab === 'escalated') list = list.filter((o) => o.status === 'Escalated')
    if (activeTab === 'resolved') list = list.filter((o) => o.status === 'Resolved')
    return list
      .filter((o) => deptF === 'all' || o.departmentId === deptF)
      .filter((o) => statusF === 'all' || o.complianceStatus === statusF)
      .filter((o) => !overdueOnly || (o.status !== 'Resolved' && daysFromNow(o.dueDate) < 0))
  }, [cases, activeTab, deptF, statusF, overdueOnly])

  const stats = useMemo(() => {
    const total = cases.length
    const resolved = cases.filter((o) => o.status === 'Resolved').length
    const verified = cases.filter(o => o.complianceStatus === 'Compliant' && o.status === 'Resolved').length
    const overdue = cases.filter((o) => o.status !== 'Resolved' && daysFromNow(o.dueDate) < 0).length
    const escalated = cases.filter((o) => o.status === 'Escalated').length
    return { total, resolved, overdue, escalated, rate: total ? Math.round((verified / total) * 100) : 0, verified }
  }, [cases])

  // communication log - every reminder / escalation the user may see (not just
  // observations), so manual reminders sent from findings or audits appear here
  const myLogs = useMemo(
    () => visibleCommsLogs(currentUser, data.commsLogs, data.audits),
    [currentUser, data.commsLogs, data.audits]
  )

  const tabs = hasCompliance
    ? [
        { key: 'open', label: 'Open', count: cases.filter((o) => o.status !== 'Resolved').length },
        { key: 'escalated', label: 'Escalated', count: stats.escalated },
        { key: 'resolved', label: 'Resolved', count: stats.resolved },
        { key: 'all', label: 'All', count: stats.total },
        { key: 'log', label: 'Communication Log', count: myLogs.length }
      ]
    : [{ key: 'log', label: 'Communication Log', count: myLogs.length }]

  return (
    <div>
      <PageHead
        title={hasCompliance ? "Compliance" : "Communication Log"}
        sub={hasCompliance
          ? 'Issued objections and independent compliance cases, without duplicate official follow-up'
          : 'Reminders and escalations that concern you or your audits'}
        actions={<PrintButton label="Print" title="Print this view (or save as PDF)" />}
      />

      {hasCompliance && (
        <div className="grid grid-5 mb-3">
          <StatCard label="Follow-up Cases" icon={{ glyph: <ShieldCheck size={16} />, color: '#70428a' }} value={stats.total} strip="#8b53ac" onClick={() => { setTab('all'); setOverdueOnly(false) }} foot="official and independent" />
          <StatCard label="Open" icon={{ glyph: <AlertCircle size={16} />, color: '#b45f06' }} value={stats.total - stats.resolved} strip="#d97706" onClick={() => { setTab('open'); setOverdueOnly(false) }} foot="awaiting compliance" />
          <StatCard label="Overdue" icon={{ glyph: <Clock size={16} />, color: '#c21f38' }} value={stats.overdue} strip="#e0364f" onClick={() => { setTab('open'); setOverdueOnly(true) }} foot="past due date" />
          <StatCard label="Escalated" icon={{ glyph: <ArrowUpCircle size={16} />, color: '#cc004e' }} value={stats.escalated} strip="#cc004e" onClick={() => { setTab('escalated'); setOverdueOnly(false) }} foot="at department / board level" />
          <StatCard label="Verified Compliance" icon={{ glyph: <CheckCircle2 size={16} />, color: '#0b7f58' }} value={`${stats.rate}%`} strip="#0f9d6e" foot={`${stats.verified} verified compliant and settled`} />
        </div>
      )}

      <Tabs tabs={tabs} active={activeTab} onChange={(t) => { setTab(t); setOverdueOnly(false) }} />

      {activeTab === 'log' ? (
        <CommsLogTable
          logs={myLogs}
          users={data.users}
          audits={data.audits}
          csvName="compliance-communication-log"
          emptySub="Reminders and escalations that concern you or your audits appear here."
          onRowClick={hasCompliance ? (l) => {
            const o = data.observations.find((x) => x.id === l.contextId)
            if (o) openCase(o)
          } : undefined}
        />
      ) : (
        <DataTable
          rows={rows}
          columns={[
            {
              key: 'title', label: 'Objection / case', sortable: true,
              render: (o) => (
                <div style={{ maxWidth: 300 }}>
                  <div className="cell-strong ellipsis" title={o.title}>{o.title}</div>
                  <div className="cell-sub ellipsis" title={o.requirement}>{o.requirement}</div>
                </div>
              )
            },
            { key: 'caseKind', label: 'Type', sortable: true },
            { key: 'departmentId', label: 'Department', sortable: true, sort: (o) => deptName(o.departmentId), render: (o) => <span className="small">{deptName(o.departmentId)}</span> },
            { key: 'complianceStatus', label: 'Compliance', sortable: true, render: (o) => <Badge kind={o.complianceStatus}>{o.complianceStatus}</Badge> },
            { key: 'status', label: 'Tracking', sortable: true, render: (o) => <Badge kind={o.status}>{o.status}</Badge> },
            { key: 'escalationLevel', label: 'Escalation', num: true, sortable: true, sort: (o) => o.escalationLevel || 0, render: (o) => <EscalationBadge level={o.escalationLevel} /> },
            {
              key: 'dueDate', label: 'Due Date', sortable: true,
              render: (o) => (
                <span className="nowrap small">
                  {fmtDate(o.dueDate)}
                  {daysFromNow(o.dueDate) < 0 && o.status !== 'Resolved' && <span className="badge danger" style={{ marginLeft: 5 }}>late</span>}
                </span>
              )
            },
            { key: 'remindersSent', label: 'Reminders', num: true, sortable: true, exportValue: o=>o.remindersSent||0, render: (o) => o.remindersSent || 0 },
            {
              key: '__actions', label: '', render: (o) => (
                <div className="row-actions">
                  <button className="btn-icon" title="View details" aria-label="View details" onClick={() => openCase(o)}><Eye size={14} /></button>
                  {can('reminders.send') && !o.canonicalParaId && o.status !== 'Resolved' && (
                    <button className="btn-icon" title="Send reminder (with remark & recipients)" aria-label="Send reminder" onClick={() => openRemind(o)}><Bell size={14} /></button>
                  )}
                  {can('observation.escalate') && !o.canonicalParaId && o.status !== 'Resolved' && (
                    <button className="btn-icon danger" title="Escalate" aria-label="Escalate" onClick={() => openEscalate(o)}><ArrowUpCircle size={14} /></button>
                  )}
                  {can('observation.resolve') && !o.canonicalParaId && o.status !== 'Resolved' && (
                    <button className="btn-icon" title="Resolve" aria-label="Resolve" onClick={() => openResolve(o)}><Check size={14} /></button>
                  )}
                </div>
              )
            }
          ]}
          searchKeys={['title', 'requirement','source','externalReference', 'complianceStatus', 'status', (o) => deptName(o.departmentId)]}
          searchPlaceholder="Search follow-up cases…"
          filters={[
            { value: deptF, onChange: setDeptF, options: [{ value: 'all', label: 'All departments' }, ...data.departments.map((d) => ({ value: d.id, label: d.name }))] },
            { value: statusF, onChange: setStatusF, options: [{ value: 'all', label: 'All compliance statuses' }, ...['Compliant', 'Partially Compliant', 'Non-Compliant', 'Pending'].map((s) => ({ value: s, label: s }))] }
          ]}
          rowClick={openCase}
          csvName="compliance-observations"
          emptyTitle="No follow-up cases here"
          emptySub="Issued paras and independent cases appear here for follow-up."
        />
      )}

      {modals}
    </div>
  )
}

/* ==========================================================================
   Compliance case detail page (/compliance/:id) — replaces the old modal.
   ========================================================================== */
export function ComplianceDetail({ id }) {
  const { data, currentUser, can } = useData()
  const { openRemind, openEscalate, openResolve, modals } = useComplianceActions()
  const view = (complianceCases(data.observations, data.findings).find(o => o.id === id)) || data.observations.find(o => o.id === id)

  const deptName = (depId) => (data.departments.find((d) => d.id === depId) || {}).name || '—'
  const obsLogs = (o) => data.commsLogs.filter((l) => l.contextType === 'Observation' && l.contextId === o.id)

  if (!view) {
    return (
      <div>
        <PageHead backTo="/compliance" title="Case not found" sub="It may have been removed, or you followed a stale link." />
        <Empty icon="?" title="Compliance case unavailable" sub="This case is outside your current scope or no longer exists.">
          <button className="btn btn-secondary" onClick={() => navigate('/compliance')}>Back to compliance</button>
        </Empty>
      </div>
    )
  }

  return (
    <div>
      <PageHead
        backTo="/compliance" backLabel="Back to compliance"
        title={view.title}
        sub={`${deptName(view.departmentId)} · ${view.requirement || ''}`}
        actions={<PrintButton label="Print" title="Print this case (or save as PDF)" />}
      />
      <div className="detail-grid">
        <div className="flex-col" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head">
              <h3>Case Overview</h3>
              <div className="flex wrap" style={{ gap: 6 }}>
                <Badge kind={view.complianceStatus}>{view.complianceStatus}</Badge>
                <Badge kind={view.status}>{view.status}</Badge>
                {view.escalationLevel > 0 && <EscalationBadge level={view.escalationLevel} />}
              </div>
            </div>
            <div className="card-pad">
              {view.requirement && <p className="small mb-2" style={{ color: 'var(--text-2)' }}>{view.requirement}</p>}
              <p className="small muted mb-2">
                Source: {view.source || 'Internal audit'}{view.externalReference ? ` · ${view.externalReference}` : ''}
              </p>
              {view.escalationRemarks && (
                <div className="callout mb-2">
                  <strong>Escalation remarks: </strong>{view.escalationRemarks}
                </div>
              )}
              {view.status === 'Resolved' && view.resolutionNote && (
                <div className="callout success mb-2">
                  <strong>Resolution: </strong>{view.resolutionNote}
                </div>
              )}
              {!view.canonicalParaId && view.status !== 'Resolved' && (can('reminders.send') || can('observation.escalate') || can('observation.resolve')) && (
                <div className="action-row mt-2">
                  {can('reminders.send') && (
                    <button className="btn btn-secondary" onClick={() => openRemind(view)}><Bell size={14} /> Send Reminder</button>
                  )}
                  {can('observation.escalate') && (
                    <button className="btn btn-danger" onClick={() => openEscalate(view)}><ArrowUpCircle size={14} /> Escalate</button>
                  )}
                  {can('observation.resolve') && (
                    <button className="btn btn-success" onClick={() => openResolve(view)}><Check size={14} /> Resolve</button>
                  )}
                </div>
              )}
            </div>
          </div>

          <ComplianceResponsePanel key={view.id} id={view.id} />

          <CommsHistory logs={obsLogs(view)} users={data.users} />
        </div>

        <div className="flex-col" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head"><h3>Tracking Details</h3></div>
            <div className="card-pad">
              <KV rows={[
                ['Department', deptName(view.departmentId)],
                ['Due date', fmtDate(view.dueDate)],
                ['Reminders sent', view.remindersSent || 0],
                ['Escalated to', view.escalatedTo || '—'],
                ['Linked audit', view.auditId ? (
                  <button className="btn btn-soft btn-sm" onClick={() => navigate(`/audit/${view.auditId}`)}>
                    Open audit <ArrowUpRight size={13} />
                  </button>
                ) : '—']
              ]} />
            </div>
          </div>

          <div className="card">
            <div className="card-head"><h3>Follow-up History</h3></div>
            <div className="card-pad">
              {(view.history || []).length === 0 ? (
                <p className="small muted mb-0">No follow-up events recorded yet.</p>
              ) : (
                <div className="timeline">
                  {(view.history || []).map((h, i) => (
                    <div key={i} className="tl-item">
                      <span className="tl-dot" />
                      <div className="tl-title">{h.event}</div>
                      <div className="tl-meta">{fmtDateTime(h.date)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      {modals}
    </div>
  )
}

import {assertSeparateFollowup} from '../lib/correctiveActionRules.js'
import RuleLink from '../components/RuleLink.jsx'
import ReferralPanel from '../components/ReferralPanel.jsx'
import OfficialFollowup from '../components/OfficialFollowup.jsx'
import ParaDisposition from '../components/ParaDisposition.jsx'
import ParaReply from '../components/ParaReply.jsx'
import {closureCommand,closureReportReady} from '../lib/closureRules.js'
import OfficeAtr from '../components/OfficeAtr.jsx'
import AuditPaperwork from '../components/AuditPaperwork.jsx'
import ParaClassification from '../components/ParaClassification.jsx'
import {draftParaFields,assertParaEdit,managedPara} from '../lib/officialParaRules.js'
import EvidenceShares,{SharedEvidence} from '../components/EvidenceShares.jsx'
import {assertEvidenceAudience} from '../lib/evidenceShareRules.js'
import {EVIDENCE_CLASSES,sha256Blob,manualLocation,provenanceFields,assertEvidenceChanges,evidenceParaIds,hasMatchingEvidenceBytes} from '../lib/evidenceProvenance.js'
import {managedFieldwork,fieldLead,fieldMember,canPrepare,canEditTask,canReviewTask,taskMetadata,checklistDecision,workpaperFields,assertManagedPatch,qualityEvidenceException} from '../lib/fieldworkRules.js'
import RecordRequests from '../components/RecordRequests.jsx'
import AuditNoticeBanner from '../components/AuditNoticeBanner.jsx'
import { formatFrequency } from '../lib/auditTemplateRules.js'
import AssignmentOrder from '../components/AssignmentOrder.jsx'
import {workspaceGroups,workspaceLeaf} from '../lib/auditWorkspace.js'
import {auditSections,isAuditee} from '../lib/audienceRules.js'
import {assertAuditParent,assertSameRevision} from '../lib/commandRules.js'
import { DownloadIcon } from '@solar-icons/react/linear/download'
import { EyeIcon } from '@solar-icons/react/linear/eye'
import idb from '../lib/db'
import {evidenceVersions,evidenceFileIds,attachmentFileIds,evidenceAttachments,makeEvidenceAttachment,withEvidenceAttachments,changeEvidenceAttachment,appendEvidenceAttachments,reuploadEvidence,downloadEvidence} from '../lib/evidenceFiles.js'
import EvidenceLocationMap from '../components/EvidenceLocationMap.jsx'
import { RecoveryPanel, ComplianceResponsePanel, ResolutionForm } from '../components/ParaFollowup'
import { resolveCompliance } from '../lib/paraRules.js'
import { FINDING_CATEGORIES, PARA_EXAMPLES, methodChecklist, paraMetadata, observationSource, fieldAssignment, evidenceLocation } from '../lib/tenderRules.js'
// Audit detail - the core workspace of the platform.
// Tabs: Overview, Checklist, Evidence, Findings, Observations, Work Papers,
// Review, Discussion. Every action is tracked in the audit timeline, the
// activity trail and notifications.
import { useMemo, useState, useEffect } from 'react'
import { useData } from '../context/DataContext'
import { navigate, useTabMemory } from '../lib/router'
import {
  Badge, DataTable, PageHead, Progress, TypeBadge, SeverityBadge, Modal, ConfirmDialog,
  Empty, KV, Tabs, Avatar, FilePreviewModal, EscalationBadge, SectionTitle, UserPicker
} from '../components/ui'
import {
  Pencil, Trash2, Eye, CornerUpLeft, Check, Bell, ArrowUp, Send, Users,
  CheckSquare, FolderOpen, MessageSquare, X, HelpCircle, ArrowRight
} from 'lucide-react'
import { fmtDate, fmtDateTime, fmtRelative, fmtBytes, fmtINR, daysFromNow, uid, fileKind } from '../lib/utils'
import { suggestedProgress } from '../lib/ai'
import { dispatchComms } from '../lib/comms'
import { CommsActionModal, CommsHistory } from '../components/comms'
import config from '../lib/config'
import {validateAttachment,fileReferenced} from '../lib/documentRules'
import { auditTransition, workpaperNext, transitionWorkpaper, fieldworkEditable, assertFieldworkEditable, reviewReadiness, checklistFields } from '../lib/workflow.js'
import { requireAction, validateMembers } from '../lib/planningRules.js'
import {canAction} from '../lib/permissions.js'
import {assertAccess} from '../lib/scopeRules.js'
import {resolveActor} from '../lib/appointmentRules.js'
import { independentComplianceCases } from '../lib/complianceCases.js'
import { lakhToRupees, findingForm, editFindingFields, appendFindingResponse, transitionFinding } from '../lib/findings.js'

// Escalation levels and default recipient groups per level are shared with
// the CommsActionModal (components/comms.jsx).
export const REVIEW_LEVEL_DEFAULTS = {
  1: ['coord', 'role:cao'],
  2: ['coord', 'role:cao'],
  3: ['role:director', 'role:cao'],
  4: ['role:director', 'role:admin', 'role:cao']
}

export default function AuditDetail({ id }) {
  const { data, save, updateRecord, guardedRecord, remove, saveFile, logActivity, notify, can, currentUser, sendEmail, commitCommunication, toast, readFile } = useData()
  const audit = data.audits.find((a) => a.id === id)
  const [requestedTab, setRequestedTab] = useTabMemory('overview')
  const allowedTabs=auditSections(currentUser), tab=workspaceLeaf(requestedTab,allowedTabs)
  const setTab=key=>{if(allowedTabs.includes(key))setRequestedTab(key)}
  const [previewFile, setPreviewFile] = useState(null)
  const [confirm, setConfirm] = useState(null)

  // ---------- helpers ----------
  const dept = useMemo(() => data.departments.find((d) => d.id === (audit || {}).departmentId), [data.departments, audit])
  const caoIds = useMemo(() => data.users.filter((u) => u.role === 'cao').map((u) => u.id), [data.users])
  const directorIds = useMemo(() => data.users.filter((u) => u.role === 'director').map((u) => u.id), [data.users])
  const coordinatorId = useMemo(
    () => (data.users.find((u) => u.role === 'coordinator' && u.departmentId === (audit || {}).departmentId) || {}).id,
    [data.users, audit]
  )

  const teamIds = useMemo(() => {
    if (!audit) return []
    return [...(audit.leadAuditorId ? [audit.leadAuditorId] : []), ...audit.team.map((t) => t.userId)].filter(Boolean)
  }, [audit])

  const notifyTeam = async (title, body, remarks, extra = []) => {
    const targets = Array.from(new Set([...teamIds, ...extra, ...caoIds])).filter((u) => u !== currentUser.id)
    if (targets.length) await notify(targets, 'Review', title, body, `#/audit/${id}`, remarks)
  }

  // central mutation helper - patches the audit, appends a timeline event,
  // logs to the activity trail.
  const mutate = async (patch, event, action, extraNotify, fileOps, permission) => {
    return guardedRecord('audits',audit.id,['reports','recordRequests','findings',...(permission==='audit.finalise'?['observations']:[]),...(fileOps?['files','documents','correspondence','ruleReferences']:[])],(latest,rows,write,actor)=>{
      if(!latest)throw Error('Audit no longer exists.')
      if(permission)assertAccess(actor,permission,latest,rows)
      const changes=typeof patch==='function'?patch(latest,rows,actor):patch
      const keys=Object.keys(changes)
      if(keys.some(k=>['checklist','evidence','workpapers','leadAuditorId','team'].includes(k))&&!(permission==='audit.approve'&&latest.status==='Under Review'&&changes.status==='In Progress'))assertFieldworkEditable(latest)
      if(!permission){
        const required=keys.some(k=>['leadAuditorId','team'].includes(k))?'audit.edit':keys.includes('comments')&&!canAction(actor,'audit.execute',rows.rolePermissions)?'audit.approve':'audit.execute'
        assertAccess(actor,required,latest,rows)
        if(keys.some(k=>!['checklist','evidence','workpapers','leadAuditorId','leadAuditorName','team','comments'].includes(k)))throw Error('Use the audit transition command for lifecycle changes.')
      }
      if(typeof patch!=='function'&&keys.some(k=>JSON.stringify(latest[k])!==JSON.stringify(audit[k])))throw Error('This audit changed in another tab. Refresh the form before saving.')
      if(keys.some(k=>['leadAuditorId','team'].includes(k)))validateMembers(rows.users,Object.hasOwn(changes,'leadAuditorId')?changes.leadAuditorId:latest.leadAuditorId,(changes.team||latest.team).map(t=>t.userId))
      if(!['audit.approve','audit.submitReview'].includes(permission)||!Object.hasOwn(changes,'status'))assertManagedPatch(latest,changes,actor,rows,permission)
      if(Object.hasOwn(changes,'evidence')){assertEvidenceChanges(latest,changes.evidence);assertEvidenceAudience(latest,changes.evidence,actor)}
      if(fileOps)fileOps(latest,changes,rows,write)
      return {...latest,...changes,revision:(latest.revision||0)+1,timeline:[...(latest.timeline||[]),{date:new Date().toISOString(),event,by:actor.name,userId:actor.id,appointmentId:actor.appointment?.id||null}]}
    },{logAction:action,logDetail:audit.code+' · '+event,logRemarks:extraNotify?.remarks,notifications:extraNotify?(next,old,rows,actor)=>[{userIds:[next.leadAuditorId,...(next.team||[]).map(t=>t.userId),...rows.users.filter(u=>resolveActor(u).role==='cao').map(u=>u.id),...(extraNotify.to||[])],type:'Review',title:next.code+': '+event,body:extraNotify.body||event,remarks:extraNotify.remarks,link:'#/audit/'+next.id}]:undefined})
  }

  useEffect(() => { window.scrollTo(0, 0) }, [tab])

  if (!audit) {
    return (
      <Empty icon={<HelpCircle size={22} />} title="Audit not found" sub="It may have been deleted.">
        <button className="btn btn-secondary" onClick={() => navigate('/audits')}>Back to audits</button>
      </Empty>
    )
  }

  const progress = suggestedProgress(audit)
  const auditFindings = data.findings.filter((f) => f.auditId === id)
  const auditObservations = data.observations.filter((o) => o.auditId === id)

  const tabs = [
    { key: 'overview', label: 'Overview' },
    {key:'requests',label:'Requests',count:data.recordRequests.filter(r=>r.auditId===id).length},
    { key: 'checklist', label: 'Checklist', count: (audit.checklist || []).length },
    { key: 'evidence', label: 'Evidence', count: (audit.evidence || []).length },
    { key: 'findings', label: 'Findings', count: auditFindings.length },
    { key: 'observations', label: 'Corrective Actions', count: independentComplianceCases(auditObservations,auditFindings).length+auditFindings.reduce((n,f)=>n+(f.correctiveActions||[]).length,0) },
    { key: 'workpapers', label: 'Work Papers', count: (audit.workpapers || []).length },
    { key: 'review', label: 'Review' },
    { key: 'reports', label: 'Reports' },
    { key: 'discussion', label: 'Discussion', count: (audit.comments || []).length }
  ].filter(t=>allowedTabs.includes(t.key))

  const groups=workspaceGroups(allowedTabs),activeGroup=groups.find(g=>g.leaves.includes(tab))
  const groupTabs=groups.map(({key,label})=>({key,label}))
  const secondaryTabs=tabs.filter(t=>activeGroup?.leaves.includes(t.key))

  return (
    <div>
      <PageHead
        backTo="/audits"
        title={`${audit.code} · ${audit.title}`}
        sub={`${audit.type} audit · ${dept ? dept.name : ''} · FY ${audit.fiscalYear} · Lead: ${audit.leadAuditorName || 'unassigned'}`}
        actions={
          <>
            <Badge kind={audit.status}>{audit.status}</Badge>
            <Badge kind={audit.priority}>Priority: {audit.priority}</Badge>
            {audit.status==='Closed'&&allowedTabs.includes('reports')&&(can('report.create')||can('report.approve')||can('audit.finalise'))&&<button className="btn btn-primary" onClick={()=>setTab('reports')}>Generate audit documents</button>}
          </>
        }
      />

      <Tabs tabs={groupTabs} active={activeGroup?.key} onChange={key=>{const group=groups.find(g=>g.key===key);if(group)setTab(group.leaves.includes(tab)?tab:group.leaves[0])}} />
      {secondaryTabs.length>1&&<div className="audit-secondary-tabs" aria-label="Workspace sections"><Tabs tabs={secondaryTabs} active={tab} onChange={setTab}/></div>}

      {tab==='overview'&&<AuditNoticeBanner audit={audit}/>}
      {tab==='overview'&&isAuditee(currentUser)&&<div className="card card-pad"><h3>Office audit summary</h3><KV rows={[["Audit status",audit.status],["Period",audit.auditPeriod],["Frequency",formatFrequency(audit.frequency,audit.customInterval)],["Office",audit.unitName||'Department-wide'],["Start",fmtDate(audit.startDate)],["End",fmtDate(audit.endDate)]]}/><p className="muted small">Internal audit preparation and working records are not shared. Use Findings & Objections to respond to released records and view corrective actions.</p></div>}
      {tab==='overview'&&isAuditee(currentUser)&&<OfficeAtr audit={audit}/>}
      {tab==='overview'&&!isAuditee(currentUser)&&<AssignmentOrder audit={audit}/>}
      {tab === 'overview' && !isAuditee(currentUser) && <Overview audit={audit} progress={progress} dept={dept} data={data} onGoto={setTab} canManage={!audit.annualPlanId&&!audit.assignmentOrder&&fieldworkEditable(audit)&&can('audit.edit')} mutate={mutate} toast={toast} currentUser={currentUser} />}
      {tab==='requests'&&<><RecordRequests audit={audit}/>{isAuditee(currentUser)&&<SharedEvidence audit={audit}/>}</>}
      {tab === 'checklist' && (
        <ChecklistTab
          audit={audit} canEdit={fieldworkEditable(audit)&&can('audit.execute')&&canPrepare(audit,currentUser)} canApprove={can('audit.approve')} data={data} mutate={mutate} toast={toast}
          currentUser={currentUser} onPreview={setPreviewFile} saveStore={guardedRecord}
        />
      )}
      {tab === 'evidence' && (
        <EvidenceTab
          audit={audit} canEdit={fieldworkEditable(audit)&&can('audit.execute')} mutate={mutate} saveFile={saveFile}
          currentUser={currentUser} onPreview={setPreviewFile} toast={toast} confirm={setConfirm}
        />
      )}
      {tab === 'findings' && (
        <FindingsTab
          audit={audit} findings={auditFindings} canCreate={fieldworkEditable(audit)&&can('finding.create')} canRespond={can('finding.respond')}
          canClose={can('finding.close')} data={data} save={save} updateRecord={updateRecord} guardedRecord={guardedRecord} remove={remove} notify={notify}
          currentUser={currentUser} coordinatorId={coordinatorId} caoIds={caoIds} toast={toast} logActivity={logActivity} confirm={setConfirm}
        />
      )}
      {tab === 'observations' && (
        <ObservationsTab
          audit={audit} observations={auditObservations} findings={auditFindings} data={data}
          canUpdate={!isAuditee(currentUser)&&can('observation.update')} canResolve={can('observation.resolve')} canEscalate={can('observation.escalate')}
          canRemind={can('reminders.send')} save={save} notify={notify} sendEmail={sendEmail} commitCommunication={commitCommunication} currentUser={currentUser}
          coordinatorId={coordinatorId} caoIds={caoIds} directorIds={directorIds} toast={toast} logActivity={logActivity}
          commsLogs={data.commsLogs}
        />
      )}
      {tab === 'workpapers' && (
        <WorkpapersTab
          audit={audit} canEdit={fieldworkEditable(audit)&&can('audit.execute')&&canPrepare(audit,currentUser)} canApprove={fieldworkEditable(audit)&&can('audit.approve')} data={data}
          mutate={mutate} currentUser={currentUser} toast={toast}
        />
      )}
      {tab === 'review' && (
        <ReviewTab
          audit={audit} reports={data.reports} canStart={can('audit.execute')} canSubmit={can('audit.submitReview')} canApprove={can('audit.approve')}
          canFinalise={can('audit.finalise')} canRemind={can('reminders.send')} mutate={mutate} currentUser={currentUser}
          directorIds={directorIds} caoIds={caoIds} notify={notify} toast={toast}
          users={data.users} save={save} sendEmail={sendEmail} commitCommunication={commitCommunication} coordinatorId={coordinatorId}
        />
      )}
      {tab==='reports'&&allowedTabs.includes('reports')&&<AuditPaperwork audit={audit}/>}
      {tab === 'discussion' && (
        <DiscussionTab
          audit={audit} mutate={mutate} currentUser={currentUser} canPost={can('audit.execute') || can('audit.approve')}
        />
      )}

      {previewFile && !isAuditee(currentUser) && <FilePreviewModal readFile={readFile} open onClose={() => setPreviewFile(null)} fileId={previewFile.fileId} name={previewFile.name} initialExpanded={previewFile.expanded} />}
      {confirm && <ConfirmDialog {...confirm} open onConfirm={async remarks=>{await confirm.onConfirm(remarks);setConfirm(null)}} onClose={() => setConfirm(null)} />}
    </div>
  )
}

/* ======================================================================== */
/* Overview                                                                  */
/* ======================================================================== */
function Overview({ audit, progress, dept, data, onGoto, canManage, mutate, toast, currentUser }) {
  const [teamEdit, setTeamEdit] = useState(false)
  const [teamForm, setTeamForm] = useState(null)
  const [showTeamPicker, setShowTeamPicker] = useState(false)

  const openTeamEdit = () => {
    setTeamForm({
      leadAuditorId: audit.leadAuditorId || '',
      teamIds: audit.team.map((t) => t.userId)
    })
    setTeamEdit(true)
  }

  const saveTeam = async () => {
    const lead = data.users.find((u) => u.id === teamForm.leadAuditorId)
    const team = teamForm.teamIds.map((tid, i) => {
      const u = data.users.find((x) => x.id === tid)
      return { userId: tid, name: u ? u.name : tid, role: i === 0 ? 'Co-lead' : 'Auditor' }
    })
    const leadChanged = teamForm.leadAuditorId !== (audit.leadAuditorId || '')
    await mutate(
      { leadAuditorId: teamForm.leadAuditorId || null, leadAuditorName: lead ? lead.name : null, team },
      `Team updated — lead: ${lead ? lead.name : 'unassigned'}, ${team.length} members`,
      'Assigned team'
    )
    setTeamEdit(false)
    toast('Team updated')
    void leadChanged
  }

  const openFindings = data.findings.filter((f) => f.auditId === audit.id && !['Resolved', 'Closed','Disposed'].includes(f.status))
  const openObs = [...independentComplianceCases(data.observations,data.findings).filter(o=>o.auditId===audit.id&&o.status!=='Resolved'),...openFindings.flatMap(f=>(f.correctiveActions||[]).filter(t=>t.state==='Open'))]
  const doneChecklist = (audit.checklist || []).filter((c) => ['Completed', 'N/A'].includes(c.status)).length

  const mergedTimeline = [
    ...(audit.timeline || []).map((t) => ({ date: t.date, event: t.event, by: t.by })),
    ...(audit.reviewHistory || []).map((r) => ({ date: r.date, event: `${r.action}${r.notes ? ` — ${r.notes}` : ''}`, by: r.by }))
  ].sort((a, b) => new Date(b.date) - new Date(a.date))

  return (
    <div className="detail-grid">
      <div className="flex-col" style={{ gap: 16 }}>
        <div className="grid grid-4">
          <div className="card card-pad card-hover" onClick={() => onGoto('checklist')}>
            <div className="muted tiny bold" style={{ letterSpacing: '.06em', textTransform: 'uppercase' }}>Checklist</div>
            <div className="bold num" style={{ fontSize: 22, marginTop: 4 }}>{doneChecklist}/{(audit.checklist || []).length}</div>
            <Progress value={progress} className="sky mt-1" />
            <div className="muted tiny mt-1 flex" style={{ gap: 4 }}>{progress}% complete <ArrowRight size={11} /></div>
          </div>
          <div className="card card-pad card-hover" onClick={() => onGoto('evidence')}>
            <div className="muted tiny bold" style={{ letterSpacing: '.06em', textTransform: 'uppercase' }}>Evidence</div>
            <div className="bold num" style={{ fontSize: 22, marginTop: 4 }}>{(audit.evidence || []).length}</div>
            <div className="muted tiny mt-1 flex" style={{ gap: 4 }}>items stored <ArrowRight size={11} /></div>
          </div>
          <div className="card card-pad card-hover" onClick={() => onGoto('findings')}>
            <div className="muted tiny bold" style={{ letterSpacing: '.06em', textTransform: 'uppercase' }}>Findings</div>
            <div className="bold num" style={{ fontSize: 22, marginTop: 4 }}>{openFindings.length}</div>
            <div className="muted tiny mt-1 flex" style={{ gap: 4 }}>{openFindings.filter((f) => f.severity === 'Critical').length} critical <ArrowRight size={11} /></div>
          </div>
          <div className="card card-pad card-hover" onClick={() => onGoto('observations')}>
            <div className="muted tiny bold" style={{ letterSpacing: '.06em', textTransform: 'uppercase' }}>Corrective Actions</div>
            <div className="bold num" style={{ fontSize: 22, marginTop: 4 }}>{openObs.length}</div>
            <div className="muted tiny mt-1 flex" style={{ gap: 4 }}>{openObs.filter((o) => daysFromNow(o.dueDate) < 0).length} overdue <ArrowRight size={11} /></div>
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h3>Objectives & Scope</h3></div>
          <div className="card-pad">
            <p style={{ marginBottom: 10 }}><span className="bold">Objectives. </span>{audit.objectives}</p>
            <p style={{ margin: 0 }}><span className="bold">Scope. </span>{audit.scope}</p>
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h3>Action History</h3><span className="hint">every tracked action on this audit</span></div>
          <div className="card-pad">
            <div className="timeline">
              {mergedTimeline.map((t, i) => (
                <div key={i} className="tl-item">
                  <span className="tl-dot" />
                  <div className="tl-title">{t.event}</div>
                  <div className="tl-meta">{t.by ? `${t.by} · ` : ''}{fmtDateTime(t.date)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-col" style={{ gap: 16 }}>
        <div className="card">
          <div className="card-head"><h3>Details</h3></div>
          <div className="card-pad">
            <KV rows={[
              ['Audit code', audit.code],
              ['Type', <TypeBadge t={audit.type} />],
              ['Status', <Badge kind={audit.status}>{audit.status}</Badge>],
              ['Department', dept ? dept.name : '—'],
              ['Audit period', audit.auditPeriod],
              ['Frequency', formatFrequency(audit.frequency, audit.customInterval)],
              ['Audit method', audit.auditMode || 'Not specified'],
              ['Office / unit',audit.unitName||'Department-wide'],
              ...(audit.studyId ? [['Approved study', <button className="btn btn-secondary btn-sm" onClick={()=>navigate('/department/'+audit.departmentId+'/study')}>{audit.studyProcess||'Open study'}</button>]] : []),
              ['Start date', fmtDate(audit.startDate)],
              ['End date', fmtDate(audit.endDate)],
              ['Risk score', <span className="bold num">{audit.riskScore}<span className="muted">/100</span></span>],
              ['Budget', fmtINR(audit.allocatedBudget)],
              ['Effort', `${audit.estimatedDays} field days`]
            ]} />
          </div>
        </div>
        <div className="card">
          <div className="card-head">
            <h3>Team</h3>
            <div className="flex" style={{ gap: 8 }}>
              <span className="hint">{audit.team.length + (audit.leadAuditorId ? 1 : 0)} members</span>
              {canManage && <button className="btn btn-secondary btn-sm" onClick={openTeamEdit}><Pencil size={13} /> Edit Team</button>}
            </div>
          </div>
          <div className="card-pad flex-col" style={{ gap: 10 }}>
            {audit.leadAuditorId && (
              <div className="flex" style={{ gap: 10 }}>
                <Avatar name={audit.leadAuditorName} color={(data.users.find((u) => u.id === audit.leadAuditorId) || {}).avatarColor} />
                <div>
                  <div className="bold small">{audit.leadAuditorName}</div>
                  <div className="muted tiny">Lead Auditor</div>
                </div>
              </div>
            )}
            {audit.team.map((t) => (
              <div key={t.userId} className="flex" style={{ gap: 10 }}>
                <Avatar name={t.name} color={(data.users.find((u) => u.id === t.userId) || {}).avatarColor} />
                <div>
                  <div className="bold small">{t.name}</div>
                  <div className="muted tiny">{t.role}</div>
                </div>
              </div>
            ))}
            {!audit.leadAuditorId && !audit.team.length && <Empty icon={<Users size={22} />} title="No team assigned" sub={canManage ? 'Use Edit Team to assign a lead and members.' : 'A team will be assigned by the planning team.'} />}
          </div>
        </div>
      </div>

      {/* team edit modal */}
      <Modal
        open={teamEdit} onClose={() => setTeamEdit(false)}
        title="Edit Audit Team" sub={`${audit.code} — changes are tracked and the team is notified`}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setTeamEdit(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={saveTeam}>Save Team</button>
          </>
        }
      >
        {teamForm && (
          <div className="flex-col" style={{ gap: 12 }}>
            <div className="field">
              <label>Lead auditor</label>
              <select className="select" value={teamForm.leadAuditorId} onChange={(e) => setTeamForm((f) => ({ ...f, leadAuditorId: e.target.value }))}>
                <option value="">Not assigned</option>
                {data.users.filter((u) => ['senior', 'cao'].includes(u.role) && u.status === 'Active').map((u) => (
                  <option key={u.id} value={u.id}>{u.name} — {u.designation}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Load from saved team</label>
              <select className="select" value="" onChange={(e) => {
                const t = data.teams.find((x) => x.id === e.target.value)
                if (t) setTeamForm((f) => ({ ...f, leadAuditorId: t.leadId, teamIds: t.memberIds }))
              }}>
                <option value="">Choose a saved team…</option>
                {data.teams.filter((t) => t.status === 'Active').map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <span className="help">Fills the lead and members from a reusable team.</span>
            </div>
            <div className="field">
              <label>Team members ({teamForm.teamIds.length} selected)</label>
              <div className="flex wrap mb-2" style={{ gap: 6 }}>
                {teamForm.teamIds.map((id) => {
                  const u = data.users.find((x) => x.id === id)
                  return <span key={id} className="chip active" onClick={() => setTeamForm((f) => ({ ...f, teamIds: f.teamIds.filter((x) => x !== id) }))}>{u ? u.name : id} <X size={12} /></span>
                })}
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowTeamPicker(true)}>+ Choose members</button>
            </div>
          </div>
        )}
        <UserPicker
          open={showTeamPicker} onClose={() => setShowTeamPicker(false)}
          users={data.users.filter((u) => ['senior', 'junior', 'coordinator'].includes(u.role))}
          multi initialSelected={teamForm ? teamForm.teamIds : []}
          title="Add team members"
          onDone={(ids) => setTeamForm((f) => ({ ...f, teamIds: ids }))}
        />
      </Modal>
    </div>
  )
}

/* ======================================================================== */
/* Checklist                                                                 */
/* ======================================================================== */
function ChecklistTab({ audit, canEdit, canApprove, data, mutate, toast, currentUser, saveStore }) {
  const [showTemplate, setShowTemplate] = useState(false)
  const [decision,setDecision]=useState(null),[reviewRemarks,setReviewRemarks]=useState('')
  const managed=managedFieldwork(audit)
  const [showItem, setShowItem] = useState(null) // {mode:'add'|'edit', item}
  const [showSaveTpl, setShowSaveTpl] = useState(false)
  const [catFilter, setCatFilter] = useState('all')
  const [statusF, setStatusF] = useState('all')
  const [assigneeF,setAssigneeF]=useState('all')
  const teamMembers=data.users.filter(u=>u.status==='Active'&&[audit.leadAuditorId,...(audit.team||[]).map(t=>t.userId)].includes(u.id))

  const items = (audit.checklist || [])
    .filter((c) => catFilter === 'all' || c.category === catFilter)
    .filter((c) => statusF === 'all' || c.status === statusF)
    .filter(c=>assigneeF==='all'||(c.assignedTo||'unassigned')===assigneeF)
  const categories = Array.from(new Set((audit.checklist || []).map((c) => c.category)))
  const methodTemplate=methodChecklist(audit.auditMode)
  const templates = [...(methodTemplate?[methodTemplate]:[]),...(data.checklistTemplates||[])]

  const applyTemplate=async(tpl,replace)=>{
    const newItems=tpl.items.map(it=>({id:uid('cl'),category:it.category,item:it.item,status:'Pending',notes:'',completedBy:null,completedAt:null}))
    try{await mutate((latest,rows,actor)=>{if(managedFieldwork(latest)&&(!fieldLead(latest,actor)||replace&&latest.checklist?.length))throw Error('Only the lead may append templates; existing tasks cannot be replaced.');const added=newItems.map(i=>taskMetadata(latest,null,{...i,assignedTo:managedFieldwork(latest)?latest.leadAuditorId:undefined},actor,rows.users));return {checklist:replace?added:[...(latest.checklist||[]),...added]}},'Applied checklist template '+tpl.name,'Applied checklist template')}catch(error){toast(error.message,'error');return}
    setShowTemplate(false);toast('Template applied')
  }
  const saveItem=async item=>{
    try{await mutate((latest,rows,actor)=>{
      const list=latest.checklist||[],old=list.find(c=>c.id===item.id),original=(audit.checklist||[]).find(c=>c.id===item.id)
      if(JSON.stringify(old)!==JSON.stringify(original)||old?.revision!==item.revision)throw new Error('Checklist item changed. Reopen the editor.')
      const next=taskMetadata(latest,old,{...checklistFields(old,item,actor),...fieldAssignment(latest,item,old,rows.users),dueDate:item.dueDate,handoverReason:item.handoverReason},actor,rows.users)
      return {checklist:old?list.map(c=>c.id===item.id?next:c):[...list,next]}
    },'Checklist item saved — '+item.item,'Saved checklist item')}catch(error){toast(error.message,'error');return}
    setShowItem(null);toast('Checklist saved')
  }
  const deleteItem=async item=>{
    try{await mutate({checklist:audit.checklist.filter(c=>c.id!==item.id)},'Checklist item removed — '+item.item,'Deleted checklist item');toast('Item removed')}catch(error){toast(error.message,'error')}
  }
  const setItemStatus=async(item,status)=>{
    if(status==='N/A'&&!item.notes?.trim()){setShowItem({mode:'edit',item:{...item,status}});return}
    try{await mutate((latest,rows,actor)=>{
      const old=latest.checklist.find(c=>c.id===item.id)
      if(!old||JSON.stringify(old)!==JSON.stringify(item))throw new Error('Checklist item status has changed.')
      return {checklist:latest.checklist.map(c=>c.id===item.id?taskMetadata(latest,old,checklistFields(old,{...old,status},actor),actor,rows.users):c)}
    },'Checklist item marked '+status+' — '+item.item,'Updated checklist item')}catch(error){toast(error.message,'error')}
  }

  const reviewItem=async()=>{try{await mutate((latest,rows,actor)=>{const old=latest.checklist.find(c=>c.id===decision.item.id);assertSameRevision(old,decision.item,['revision','status','qualityStatus']);return {checklist:latest.checklist.map(c=>c.id===old.id?checklistDecision(latest,old,actor,decision.action,reviewRemarks):c)}},'Checklist quality '+decision.action,'Reviewed checklist item',null,null,'audit.approve');setDecision(null);toast('Checklist review recorded')}catch(e){toast(e.message,'error')}}
  const saveAsTemplate = async (name) => {
    const tpl = {
      id: uid('ctpl'), name, type: audit.type, description: `Custom checklist saved from ${audit.code}.`,
      items: (audit.checklist || []).map((c) => ({ category: c.category, item: c.item })),
      createdBy: currentUser.name, createdAt: new Date().toISOString(), system: false
    }
    try{await saveStore('checklistTemplates',tpl.id,['audits','departments'],(old,rows,write,actor)=>{
      const live=rows.audits.find(a=>a.id===audit.id)
      if(!live||old)throw Error('Audit or template changed.')
      assertAccess(actor,'audit.execute',live,rows)
      return {...tpl,createdBy:actor.name,createdById:actor.id,items:(live.checklist||[]).map(c=>({category:c.category,item:c.item}))}
    },{actions:['audit.execute'],logAction:'Saved checklist template',logDetail:audit.code+' · '+name})}catch(e){toast(e.message,'error');return}
    setShowSaveTpl(false)
    toast('Template saved to the library')
  }

  return (
    <div>
      <div className="flex-between mb-2" style={{ flexWrap: 'wrap' }}>
        <div className="flex" style={{ gap: 8, flexWrap: 'wrap' }}>
          <select className="select" style={{ width: 'auto' }} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
            <option value="all">All areas</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="select" style={{ width: 'auto' }} value={statusF} onChange={(e) => setStatusF(e.target.value)}>
            <option value="all">All statuses</option>
            {['Pending', 'In Progress', 'Completed', 'N/A'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="select" aria-label="Checklist assignee" style={{width:'auto'}} value={assigneeF} onChange={e=>setAssigneeF(e.target.value)}><option value="all">All assignees</option><option value="unassigned">Unassigned</option>{teamMembers.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select>
        </div>
        {canEdit && (
          <div className="flex" style={{ gap: 8 }}>
            {(!managed||fieldLead(audit,currentUser))&&<button className="btn btn-secondary" onClick={() => setShowTemplate(true)}>Apply Template</button>}
            <button className="btn btn-secondary" onClick={() => setShowSaveTpl(true)}>Save as Template</button>
            <button className="btn btn-primary" onClick={() => setShowItem({ mode: 'add', item: { id: uid('cl'), category: categories[0] || 'General', item: '', status: 'Pending', notes: '' } })}>+ Add Item</button>
          </div>
        )}
      </div>

      <div className="flex-col" style={{ gap: 8 }}>
        {items.length === 0 && (
          <div className="card"><Empty icon={<CheckSquare size={22} />} title="No checklist items" sub={canEdit ? 'Add items manually or apply a standard template.' : 'The audit team has not added items yet.'} /></div>
        )}
        {items.map((c) => (
          <div key={c.id} className="check-item">
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="flex" style={{ gap: 8 }}>
                <span className="tag">{c.category}</span>
                <span style={{ fontWeight: 600, color: 'var(--text)' }}>{c.item}</span>
              </div>
              {c.notes && <div className="muted small mt-1">{c.notes}</div>}
              <RuleLink auditId={audit.id} itemId={c.id}/>{c.assignedTo&&<div className="muted tiny mt-1">Assigned to {c.assignedName||c.assignedTo}{!teamMembers.some(u=>u.id===c.assignedTo)&&' (former / inactive member)'}</div>}
               {c.completedBy && <div className="muted tiny mt-1">Completed by {c.completedBy} · {fmtRelative(c.completedAt)}</div>}{managed&&<div className="small muted">Due {fmtDate(c.dueDate)} · Quality {c.qualityStatus||'Not submitted'}{c.reviewRemarks?' · '+c.reviewRemarks:''}</div>}
            </div>
            <div className="flex" style={{ gap: 6, flexShrink: 0 }}>
              {canEdit && canEditTask(audit,c,currentUser) && (
                <>
                  <select
                    className={`check-status-btn ${c.status === 'Completed' ? 'done' : c.status === 'In Progress' ? 'doing' : c.status === 'N/A' ? 'na' : ''}`}
                    value={c.status}
                    onChange={(e) => setItemStatus(c, e.target.value)}
                    style={{ appearance: 'none', padding: '3px 22px 3px 9px', backgroundPosition: 'right 7px center' }}
                  >
                    {['Pending', 'In Progress', 'Completed', 'N/A'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <button className="btn-icon" title="Edit item" aria-label="Edit item" onClick={() => setShowItem({ mode: 'edit', item: c })}><Pencil size={15} /></button>
                  {(!managed||fieldLead(audit,currentUser)&&!['Completed','N/A'].includes(c.status))&&<button className="btn-icon danger" title="Delete item" aria-label="Delete item" onClick={() => deleteItem(c)}><Trash2 size={15} /></button>}
                </>
              )}
              {(!canEdit||!canEditTask(audit,c,currentUser)) && <span className={`badge ${c.status === 'Completed' ? 'success' : c.status === 'In Progress' ? 'warning' : 'neutral'}`}>{c.status}</span>}{managed&&canApprove&&audit.status==='In Progress'&&c.qualityStatus==='Submitted'&&canReviewTask(audit,c,currentUser)&&<><button className="btn btn-primary btn-sm" onClick={()=>{setDecision({item:c,action:'approve'});setReviewRemarks('')}}>Approve task</button><button className="btn btn-secondary btn-sm" onClick={()=>{setDecision({item:c,action:'return'});setReviewRemarks('')}}>Return task</button></>}
            </div>
          </div>
        ))}
      </div>

      {decision&&<Modal open title="Independent checklist review" onClose={()=>setDecision(null)} footer={<button className="btn btn-primary" disabled={!reviewRemarks.trim()} onClick={reviewItem}>Record review</button>}><p>{decision.item.item}</p><textarea className="textarea" placeholder="Review remarks" value={reviewRemarks} onChange={e=>setReviewRemarks(e.target.value)}/></Modal>}
      {/* template picker */}
      <Modal open={showTemplate} onClose={() => setShowTemplate(false)} title="Apply Checklist Template" sub="Standard and custom templates from the library" size="md">
        <div className="sub-item-list">
          {templates.length === 0 && <Empty icon={<CheckSquare size={22} />} title="No templates yet" sub="Save the current checklist as a template to reuse it." />}
          {templates.map((t) => (
            <div key={t.id} className="sub-item demo-template">
              <div className="flex-between" style={{ gap: 12 }}>
                <div>
                  <div className="bold small">{t.name} {!t.system && <span className="badge purple">custom</span>}</div>
                  <div className="muted tiny" style={{ margin: '3px 0' }}>{t.description}</div>
                  <div className="flex" style={{ gap: 6 }}>
                    <span className="tag">{t.type}</span>
                    <span className="muted tiny">{t.items.length} items · {new Set(t.items.map((i) => i.category)).size} areas</span>
                  </div>
                </div>
                <div className="flex" style={{ gap: 6, flexShrink: 0 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => applyTemplate(t, true)} title="Replace existing items">Replace</button>
                  <button className="btn btn-primary btn-sm" onClick={() => applyTemplate(t, false)} title="Append to existing items">Append</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Modal>

      {/* add / edit item */}
      <ItemModal
        open={!!showItem}
        onClose={() => setShowItem(null)}
        item={showItem && showItem.item}
        mode={showItem && showItem.mode}
        categories={categories}
        teamMembers={teamMembers}
        managed={managed}
        onSave={saveItem}
      />

      {/* save as template */}
      <SaveTemplateModal open={showSaveTpl} onClose={() => setShowSaveTpl(false)} onSave={saveAsTemplate} audit={audit} />
    </div>
  )
}

function ItemModal({ open, onClose, item, mode, categories, teamMembers, managed, onSave }) {
  const [form, setForm] = useState(null)
  useEffect(() => { if (item) setForm({ ...item }) }, [item])
  if (!open || !form) return null
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  return (
    <Modal
      open={open} onClose={onClose}
      title={mode === 'add' ? 'Add Checklist Item' : 'Edit Checklist Item'}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!form.item.trim()} onClick={() => onSave(form)}>Save Item</button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field">
          <label>Area / Category <span className="req">*</span></label>
          <input className="input" list="cl-cats" value={form.category} onChange={(e) => set('category', e.target.value)} placeholder="e.g. Expenditure Verification" />
          <datalist id="cl-cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        <div className="field">
          <label>Status</label>
          <select className="select" value={form.status} onChange={(e) => set('status', e.target.value)}>
            {['Pending', 'In Progress', 'Completed', 'N/A'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="field span-all">
          <label>Assigned auditor (optional)</label><select className="select" value={form.assignedTo||''} onChange={e=>set('assignedTo',e.target.value)}><option value="">Unassigned</option>{teamMembers.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}{form.assignedTo&&!teamMembers.some(u=>u.id===form.assignedTo)&&<option value={form.assignedTo}>{form.assignedName||form.assignedTo} (former member)</option>}</select>
        </div>{managed&&<><div className="field"><label>Due date</label><input type="date" className="input" value={form.dueDate||''} onChange={e=>set('dueDate',e.target.value)}/></div><div className="field"><label>Handover reason (if reassigned)</label><input className="input" value={form.handoverReason||''} onChange={e=>set('handoverReason',e.target.value)}/></div></>}<div className="field span-all">
          <label>Verification item <span className="req">*</span></label>
          <textarea className="textarea" value={form.item} onChange={(e) => set('item', e.target.value)} placeholder="What must be verified during the audit?" />
        </div>
        <div className="field span-all">
          <label>Notes</label>
          <textarea className="textarea wide" value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Working notes, references, exceptions found…" />
        </div>
      </div>
    </Modal>
  )
}

function SaveTemplateModal({ open, onClose, onSave, audit }) {
  const [name, setName] = useState('')
  useEffect(() => { if (open) setName(`${audit.type} Checklist — ${new Date().toLocaleDateString('en-IN')}`) }, [open])
  return (
    <Modal
      open={open} onClose={onClose} title="Save Checklist as Template"
      sub={`${(audit.checklist || []).length} items will be saved to the reusable template library`}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!name.trim()} onClick={() => onSave(name.trim())}>Save Template</button>
        </>
      }
    >
      <div className="field">
        <label>Template name <span className="req">*</span></label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        <span className="help">Anyone in your organisation can apply this template to future audits.</span>
      </div>
    </Modal>
  )
}

/* ======================================================================== */
/* Evidence                                                                  */
/* ======================================================================== */
function EvidenceTab({ audit, canEdit, mutate, currentUser, onPreview, toast, confirm }) {
  const {readFile,data}=useData()
  const frozen=!!audit.evidenceFreezeHistory?.length,editable=canEdit&&(!frozen||audit.evidenceReturned)
  const [showAdd,setShowAdd]=useState(false),[editEv,setEditEv]=useState(null)
  const [replacement,setReplacement]=useState(null),[history,setHistory]=useState(null),[map,setMap]=useState(null)
  const [addTo,setAddTo]=useState(null),[availability,setAvailability]=useState({})
  const [refresh,setRefresh]=useState(0),[busy,setBusy]=useState(false)
  useEffect(()=>{
    let active=true
    const ids=[...new Set((audit.evidence||[]).flatMap(evidenceFileIds))]
    const check=async()=>{
      const pairs=await Promise.all(ids.map(async id=>{try{const record=await readFile(id);return [id,record?.blob instanceof Blob?'present':'missing']}catch{return [id,'error']}}))
      if(active)setAvailability(Object.fromEntries(pairs))
    }
    check();window.addEventListener('focus',check)
    return()=>{active=false;window.removeEventListener('focus',check)}
  },[audit.evidence,refresh])
  const download=async(fileId,name)=>{try{await downloadEvidence(await readFile(fileId),name)}catch(e){toast(e.message,'error');setRefresh(v=>v+1)}}
  const makeBatch=async(blobs,location,remark='')=>{
    const now=new Date().toISOString()
    return Promise.all(blobs.map(async file=>{validateAttachment(file,config.maxUploadMb);return {file,attachment:makeEvidenceAttachment(file,currentUser,uid('eva'),uid('evf'),location,now,remark,await sha256Blob(file))}}))
  }
  const writeBatch=(batch,write)=>batch.forEach(({file,attachment})=>write('files',{id:attachment.fileId,name:file.name,blob:file}))
  const addEvidence=async({name,description,blobs,location,provenance})=>{
    if(busy)return false
    setBusy(true)
    try{
      const batch=await makeBatch(blobs,location)
      const ev=withEvidenceAttachments({id:uid('ev'),name,description,location,uploadedBy:currentUser.name,uploadedAt:new Date().toISOString()},batch.map(b=>b.attachment))
      await mutate((latest,rows,actor)=>({evidence:[...(latest.evidence||[]),{...ev,...provenanceFields(provenance,latest,rows,null,actor)}]}),'Evidence uploaded: '+name,'Uploaded evidence',{body:'New evidence "'+name+'" added to '+audit.code},batch.length?(_a,_b,_r,write)=>writeBatch(batch,write):null)
      setShowAdd(false);toast(hasMatchingEvidenceBytes(audit,batch)?'Evidence added. Matching file content already exists in this audit.':'Evidence added to the store');return true
    }catch(e){toast(e.message||'Upload failed. Retry.','error');return false}finally{setBusy(false)}
  }
  const appendFiles=async({blobs,location,description})=>{
    if(busy||!addTo||!blobs.length)return false
    setBusy(true)
    try{
      const batch=await makeBatch(blobs,location,description||'')
      await mutate(latest=>{
        const old=latest.evidence.find(e=>e.id===addTo.id)
        const updated=appendEvidenceAttachments(old,batch.map(b=>b.attachment))
        return {evidence:latest.evidence.map(e=>e.id===addTo.id?updated:e)}
      },'Added attachments: '+addTo.name,'Added evidence attachments',{body:batch.length+' document(s) added to '+addTo.name,remarks:description||''},(_a,_b,_r,write)=>writeBatch(batch,write))
      setAddTo(null);toast(hasMatchingEvidenceBytes(audit,batch)?'Attachments added. Matching file content already exists in this audit.':'Attachments added');return true
    }catch(e){toast(e.message,'error');return false}finally{setBusy(false)}
  }
  const replace=async()=>{
    if(busy||!replacement?.file)return
    setBusy(true)
    try{
      const {evidenceId,attachment,file,remark}=replacement
      validateAttachment(file,config.maxUploadMb)
      const id=uid('evf'),now=new Date().toISOString(),hash=await sha256Blob(file)
      await mutate((latest,rows,actor)=>{
        const old=latest.evidence.find(e=>e.id===evidenceId)
        const updated=changeEvidenceAttachment(old,attachment,a=>reuploadEvidence(a,attachment,file,actor,id,remark,rows.files,now,hash))
        return {evidence:latest.evidence.map(e=>e.id===evidenceId?updated:e)}
      },'Evidence re-uploaded: '+attachment.fileName,'Re-uploaded evidence',{body:'New attachment version',remarks:remark.trim()},(_a,_b,_r,write)=>write('files',{id,name:file.name,blob:file}))
      setReplacement(null);toast('Evidence version uploaded')
    }catch(e){toast(e.message,'error')}finally{setBusy(false)}
  }
  const updateEvidence=async()=>{
    try{await mutate((latest,rows,actor)=>{
      const old=latest.evidence.find(e=>e.id===editEv.id)
      if(!old||old.provenanceRevision!==editEv.provenanceRevision)throw Error('Evidence changed. Reopen the editor.')
      return {evidence:latest.evidence.map(e=>e.id===editEv.id?{...e,name:editEv.name.trim(),description:editEv.description,...provenanceFields(editEv,latest,rows,old,actor)}:e)}
    },'Evidence updated: '+editEv.name,'Updated evidence');setEditEv(null);toast('Evidence updated')}catch(e){toast(e.message,'error')}
  }
  const cleanFiles=(ids,latest,changes,rows,write)=>{
    const remaining=rows.audits.filter(a=>a.id!==latest.id).concat({...latest,...changes})
    for(const id of ids)if(!fileReferenced(id,rows.documents,remaining,rows))write('files',id,'delete')
  }
  const deleteAttachment=(ev,attachment)=>confirm({
    title:'Delete attachment',message:'Remove "'+(attachment.fileName||attachment.name)+'" and its version history? Other attachments will be retained.',confirmLabel:'Delete attachment',danger:true,
    onConfirm:async()=>{try{
      await mutate(latest=>{
        const updated=changeEvidenceAttachment(latest.evidence.find(e=>e.id===ev.id),attachment,()=>null)
        return {evidence:latest.evidence.map(e=>e.id===ev.id?updated:e)}
      },'Evidence attachment deleted: '+(attachment.fileName||attachment.name),'Deleted evidence attachment',null,(latest,changes,rows,write)=>cleanFiles(attachmentFileIds(attachment),latest,changes,rows,write))
      toast('Attachment deleted')
    }catch(e){toast(e.message,'error')}}
  })
  const deleteEvidence=ev=>confirm({
    title:'Delete evidence',message:'Remove "'+ev.name+'" and all its attachments and version history? This is recorded in the audit trail.',confirmLabel:'Delete',danger:true,
    onConfirm:async()=>{try{await mutate(latest=>({evidence:latest.evidence.filter(e=>e.id!==ev.id)}),'Evidence removed: '+ev.name,'Deleted evidence',null,(latest,changes,rows,write)=>cleanFiles(evidenceFileIds(latest.evidence.find(e=>e.id===ev.id)||ev),latest,changes,rows,write));toast('Evidence removed')}catch(e){toast(e.message,'error')}}
  })
  const historyAttachment=history&&evidenceAttachments(audit.evidence.find(e=>e.id===history.evidenceId)||{}).find(a=>a.id===history.attachmentId)
  const stateOf=a=>a.fileId?availability[a.fileId]:'missing'
  const preview=a=>onPreview({fileId:a.fileId,name:a.fileName||a.name})
  return <div>
    <div className="flex-between mb-2">
      <div className="muted small">{(audit.evidence||[]).length} evidence records · {(audit.evidence||[]).reduce((n,e)=>n+evidenceAttachments(e).length,0)} attachments</div>
      {editable&&<button className="btn btn-primary" onClick={()=>setShowAdd(true)}>+ Upload Evidence</button>}{frozen&&!audit.evidenceReturned&&<span className="small muted">Evidence frozen in submitted quality package.</span>}
    </div>
    {!(audit.evidence||[]).length?<div className="card"><Empty icon={<FolderOpen size={22} />} title="No evidence yet" sub="Upload vouchers, statements, registers and replies collected during field work."/></div>:<div className="evidence-card-list">
      {audit.evidence.map(ev=>{
        const attachments=evidenceAttachments(ev)
        return <section key={ev.id} className="card card-pad demo-evidence-row">
          <div className="flex-between evidence-card-header">
            <div><div className="bold">{ev.name}</div><div className="muted tiny">{attachments.length} {attachments.length===1?'attachment':'attachments'} · {fmtBytes(ev.size||0)} · {ev.uploadedBy} · {fmtRelative(ev.uploadedAt)}</div></div>
            {editable&&<div className="flex wrap" style={{gap:6}}><button className="btn btn-secondary btn-sm" onClick={()=>setAddTo(ev)}>+ Add files</button>{!frozen&&<><button className="btn btn-secondary btn-sm" onClick={()=>setEditEv(ev)}>Edit evidence</button><button className="btn btn-danger btn-sm" onClick={()=>deleteEvidence(ev)}>Delete evidence</button></>}</div>}
          </div>
          <EvidenceShares audit={audit} evidence={ev}/><div className="small muted mt-1">{ev.classification||'Internal (legacy)'} · {ev.documentReference||'No reference'}{ev.documentDate?' · '+ev.documentDate:''}{ev.pageReference?' · Pages / section: '+ev.pageReference:''}</div>{evidenceParaIds(ev).length>0&&<div className="small muted">Linked findings: {evidenceParaIds(ev).map(id=>data.findings.find(f=>f.id===id)?.title).filter(Boolean).join('; ')||'Recorded links'}</div>}<p className="small" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',color:'var(--text-2)'}}>{ev.description||'No description'}</p>
          {ev.location&&(!attachments.length||!attachments.some(att=>att.location?.capturedAt===ev.location.capturedAt))&&<EvidenceLocationMap location={ev.location} showDetails/>}
          {!attachments.length?<p className="muted small">No document attached.</p>:<div className="table-scroll evidence-files-table"><table className="table">
            <thead><tr><th>Document</th><th>Version / remark</th><th>Location</th><th>Actions</th></tr></thead>
            <tbody>{attachments.map(att=>{
              const state=stateOf(att),versions=evidenceVersions(att),v=versions.at(-1),name=att.fileName||att.name
              return <tr key={att.id} className="evidence-file-row">
                <td><div className="flex" style={{gap:7}}><span className="tag">{fileKind(name).toUpperCase()}</span><div><div className="bold small evidence-filename">{name}</div><div className="muted tiny">{fmtBytes(att.size||0)} · {v?.by||att.uploadedBy} · {fmtDateTime(v?.uploadedAt||att.uploadedAt)}</div></div></div>
                  {state==='missing'&&<p className="small" style={{color:'var(--danger-strong)'}} role="status">Document missing from local storage.</p>}
                  {state==='error'&&<p className="small" style={{color:'var(--danger-strong)'}}>Could not check document. <button className="btn btn-secondary btn-sm" onClick={()=>setRefresh(n=>n+1)}>Retry</button></p>}
                  {!state&&<p className="muted small">Checking document…</p>}
                </td>
                <td><button className="btn btn-secondary btn-sm" onClick={()=>setHistory({evidenceId:ev.id,attachmentId:att.id})}>Version history ({versions.length})</button>{v?.note&&<p className="small evidence-remark"><b>{versions.length>1?'Re-upload remark:':'Remark:'}</b> {v.note}</p>}</td>
                <td>{att.location?<><div className="small">{att.location.latitude.toFixed(5)}, {att.location.longitude.toFixed(5)}</div><div className="muted tiny">{Number.isFinite(att.location.accuracy)?'±'+Math.round(att.location.accuracy)+' m':''}</div><button className="btn btn-secondary btn-sm" title="Opening the map sends coordinates to OpenStreetMap" onClick={async()=>{try{await readFile(att.fileId);setMap({name,location:att.location})}catch(e){toast(e.message,'error')}}}>Open on map</button><div className="muted tiny">{att.location.capturedAt?fmtDateTime(att.location.capturedAt):""}</div><div className="muted tiny">Shares coordinates with OpenStreetMap</div></>:<span className="muted small">Not recorded</span>}</td>
                <td><div className="flex wrap" style={{gap:6}}>
                  {state==='present'&&<><button className="btn-icon" title="Preview" aria-label="Preview" onClick={()=>preview(att)}><EyeIcon size={16}/></button><button className="btn-icon" title="Download" aria-label="Download" onClick={()=>download(att.fileId,name)}><DownloadIcon size={16}/></button></>}
                  {editable&&<><button className="btn-icon" title="Re-upload document" aria-label="Re-upload document" onClick={()=>setReplacement({evidenceId:ev.id,attachment:att,file:null,remark:''})}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M4 15v3a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-3"/></svg></button>{!frozen&&<button className="btn-icon danger" title="Delete attachment" aria-label="Delete attachment" onClick={()=>deleteAttachment(ev,att)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 14h12l1-14M10 10v6m4-6v6"/></svg></button>}</>}
                  {!canEdit&&state==='missing'&&<span className="muted tiny">Re-upload requires editable fieldwork.</span>}
                </div></td>
              </tr>
            })}</tbody>
          </table></div>}
        </section>
      })}
    </div>}
    <EvidenceModal audit={audit} data={data} open={showAdd} busy={busy} onClose={()=>!busy&&setShowAdd(false)} onSave={addEvidence}/>
    {addTo&&<EvidenceModal audit={audit} data={data} key={addTo.id} open append busy={busy} evidenceName={addTo.name} onClose={()=>!busy&&setAddTo(null)} onSave={appendFiles}/>}
    {replacement&&<Modal open title="Re-upload evidence document" sub={replacement.attachment.fileName||replacement.attachment.name} onClose={()=>!busy&&setReplacement(null)} footer={<><button className="btn btn-secondary" disabled={busy} onClick={()=>setReplacement(null)}>Cancel</button><button className="btn btn-primary" disabled={busy||!replacement.file||!replacement.remark.trim()} onClick={replace}>{busy?'Uploading…':'Save new version'}</button></>}>
      <p className="small muted">This creates a new version of this attachment only. Previous available files and missing-file history are preserved.</p>
      <div className="field"><label htmlFor="evidence-replacement">Replacement document (max {config.maxUploadMb} MiB)</label><input id="evidence-replacement" type="file" className="input" disabled={busy} onChange={e=>setReplacement(v=>({...v,file:e.target.files[0]||null}))}/></div>
      <div className="field"><label htmlFor="evidence-replacement-remark">Re-upload remark <span className="req">*</span></label><textarea id="evidence-replacement-remark" className="textarea" rows={4} disabled={busy} value={replacement.remark} onChange={e=>setReplacement(v=>({...v,remark:e.target.value}))}/></div>
    </Modal>}
    {history&&<Modal open title="Evidence version history" sub={historyAttachment?.fileName} size="lg" onClose={()=>setHistory(null)}><div className="sub-item-list">{evidenceVersions(historyAttachment||{}).slice().reverse().map(v=><div key={v.v} className="sub-item">
      <div className="bold small">Version {v.v} · {v.name}</div><p className="small muted">{v.by} · {fmtDateTime(v.uploadedAt)} · {fmtBytes(v.size)}</p>
      {v.note&&<p className="small evidence-remark"><b>Remark:</b> {v.note}</p>}<p className="tiny muted mono" style={{overflowWrap:'anywhere'}}>SHA-256: {v.sha256||'Not recorded / unavailable'}</p>
      {v.missing||!v.fileId||availability[v.fileId]==='missing'?<p className="small" style={{color:'var(--danger-strong)'}}>Document missing from local storage.</p>:availability[v.fileId]==='present'?<div className="flex wrap mt-1" style={{gap:6}}><button className="btn-icon" title="Preview" aria-label="Preview" onClick={()=>{setHistory(null);preview({fileId:v.fileId,name:v.name})}}><EyeIcon size={16}/></button><button className="btn-icon" title="Download" aria-label="Download" onClick={()=>download(v.fileId,v.name)}><DownloadIcon size={16}/></button></div>:<p className="small muted">{availability[v.fileId]==='error'?'Could not check document.':'Checking document…'}</p>}
    </div>)}</div></Modal>}
    {map&&<Modal open title="Attachment location" sub={map.name} size="lg" onClose={()=>setMap(null)}><EvidenceLocationMap location={map.location} showDetails initialOpen/></Modal>}
    <Modal open={!!editEv} onClose={()=>setEditEv(null)} title="Edit Evidence" footer={<><button className="btn btn-secondary" onClick={()=>setEditEv(null)}>Cancel</button><button className="btn btn-primary" disabled={!editEv?.name.trim()} onClick={updateEvidence}>Save</button></>}>
      {editEv&&<div className="form-grid"><div className="field span-all"><label>Name</label><input className="input" value={editEv.name} onChange={e=>setEditEv({...editEv,name:e.target.value})}/></div><div className="field span-all"><label>Description</label><textarea className="textarea wide" value={editEv.description||''} onChange={e=>setEditEv({...editEv,description:e.target.value})}/></div><EvidenceProvenanceFields value={editEv} onChange={(k,v)=>setEditEv(x=>({...x,[k]:v}))} audit={audit} data={data}/></div>}
    </Modal>
  </div>
}

function EvidenceProvenanceFields({value,onChange,audit,data}){
 const dept=data.departments.find(d=>d.id===audit.departmentId)
 const options=[['sourceOfficeId','Source office',(dept?.units||[]).map(u=>[u.id,u.name])],['requestId','Record request',(data.recordRequests||[]).filter(r=>r.auditId===audit.id).map(r=>[r.id,r.authority])],['checklistId','Checklist item',(audit.checklist||[]).map(c=>[c.id,c.item])],['workpaperId','Work paper',(audit.workpapers||[]).map(w=>[w.id,w.title])]]
 const paras=(data.findings||[]).filter(f=>f.auditId===audit.id&&f.departmentId===audit.departmentId),linked=evidenceParaIds(value)
 return <><div className="field"><label>Classification</label><select className="select" value={value.classification||'Internal'} onChange={e=>onChange('classification',e.target.value)}>{EVIDENCE_CLASSES.map(c=><option key={c}>{c}</option>)}</select></div>{options.map(([k,l,opts])=><div className="field" key={k}><label>{l}</label><select className="select" value={value[k]||''} onChange={e=>onChange(k,e.target.value)}><option value="">Not specified</option>{opts.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></div>)}<div className="field"><label>Document date</label><input className="input" type="date" value={value.documentDate||''} onChange={e=>onChange('documentDate',e.target.value)}/></div><div className="field"><label>Document reference</label><input className="input" value={value.documentReference||''} onChange={e=>onChange('documentReference',e.target.value)}/></div><div className="field"><label>Page / section reference (optional)</label><input className="input" value={value.pageReference||''} onChange={e=>onChange('pageReference',e.target.value)} placeholder="e.g. Pages 12–14"/></div>{paras.length>0&&<details className="field span-all"><summary className="small bold">Linked findings / paras ({linked.length})</summary><div className="mt-2" style={{maxHeight:180,overflow:'auto'}}>{paras.map(f=><label key={f.id} className="checkbox-row"><input type="checkbox" checked={linked.includes(f.id)} onChange={e=>onChange('paraIds',e.target.checked?[...linked,f.id]:linked.filter(id=>id!==f.id))}/>{f.officialNumber?f.officialNumber+' · ':''}{f.title}</label>)}</div></details>}</>
}
function EvidenceModal({ open, onClose, onSave, busy=false, append=false, evidenceName,audit,data }) {
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [blobs, setBlobs] = useState([])
  const [location,setLocation]=useState(null),[locBusy,setLocBusy]=useState(false),[locError,setLocError]=useState('')
  const [provenance,setProvenance]=useState({classification:'Internal'}),[manual,setManual]=useState(false),[coords,setCoords]=useState({latitude:'',longitude:'',consent:false})
  const locationRequest=useMemo(()=>({generation:0}),[])
  useEffect(()=>{locationRequest.generation++;if(open){setName('');setDesc('');setBlobs([]);setLocation(null);setLocBusy(false);setLocError('');setProvenance({classification:'Internal'});setManual(false);setCoords({latitude:'',longitude:'',consent:false})}return()=>{locationRequest.generation++}},[open,locationRequest])
  const capture=()=>{if(!navigator.geolocation){setLocError('Location is unavailable in this browser.');return}const request=++locationRequest.generation;setLocBusy(true);setLocError('');navigator.geolocation.getCurrentPosition(p=>{if(request!==locationRequest.generation)return;try{setLocation({...evidenceLocation(p.coords,new Date(p.timestamp).toISOString()),captureMethod:'Browser location',consentRecordedAt:new Date().toISOString()})}catch(e){setLocError(e.message)}finally{setLocBusy(false)}},()=>{if(request!==locationRequest.generation)return;setLocError('Location could not be captured. You can still upload evidence.');setLocBusy(false)},{enableHighAccuracy:true,timeout:10000,maximumAge:0})}

  const pick = (e) => {
    const selected=Array.from(e.target.files||[])
    setBlobs(previous=>[...previous,...selected]);if(!name&&selected.length)setName(selected[0].name)
    e.target.value=''
  }

  return (
    <Modal
      open={open} onClose={onClose} title={append?"Add evidence files":"Upload Evidence"} sub={append?evidenceName:"Files are stored locally with a full audit trail"}
      size="md"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy||locBusy||(append?!blobs.length:!name.trim())} onClick={() => onSave({ name: name.trim(), description: desc, blobs,location,provenance })}>
            {busy?"Uploading…":append?"Add files":"Upload to Evidence Store"}
          </button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field span-all">
          <label htmlFor="evidence-files">Files {append?"":"(optional)"} · max {config.maxUploadMb} MiB per file</label>
          <input id="evidence-files" className="input" type="file" multiple disabled={busy} onChange={pick} />
          {blobs.map((file,index)=><div key={index} className="flex-between small"><span className="evidence-filename">{file.name} · {fmtBytes(file.size)}</span><button className="btn btn-secondary btn-sm" disabled={busy} onClick={()=>setBlobs(v=>v.filter((_,i)=>i!==index))}>Remove</button></div>)}
        </div>
        <div className="field span-all">
          <label>Field location (optional)</label><p className="help">Capture only with consent. The browser location is saved with the selected files locally; it is not independently verified.</p><div className="flex" style={{gap:8,flexWrap:'wrap'}}><button className="btn btn-secondary" disabled={locBusy} onClick={capture}>{locBusy?'Capturing…':'Capture current location'}</button><button className="btn btn-secondary" onClick={()=>setManual(v=>!v)}>Enter coordinates</button>{location&&<button className="btn btn-secondary" onClick={()=>setLocation(null)}>Remove location</button>}</div>{manual&&<div className="form-grid mt-2"><input className="input" placeholder="Latitude" value={coords.latitude} onChange={e=>setCoords(x=>({...x,latitude:e.target.value}))}/><input className="input" placeholder="Longitude" value={coords.longitude} onChange={e=>setCoords(x=>({...x,longitude:e.target.value}))}/><label className="small"><input type="checkbox" checked={coords.consent} onChange={e=>setCoords(x=>({...x,consent:e.target.checked}))}/> Consent to record manually entered coordinates</label><button className="btn btn-secondary" onClick={()=>{try{setLocation(manualLocation(coords.latitude,coords.longitude,coords.consent));setLocError('')}catch(e){setLocError(e.message)}}}>Save entered coordinates</button></div>}{location&&<p className="small">{location.latitude.toFixed(5)}, {location.longitude.toFixed(5)} · {Number.isFinite(location.accuracy)?'±'+Math.round(location.accuracy)+' m':location.captureMethod||'Manual entry'}</p>}{location&&<EvidenceLocationMap key={location.capturedAt} location={location}/>} {locError&&<p className="small" role="status">{locError}</p>}
        </div>{!append&&<div className="field span-all">
          <label>Evidence name <span className="req">*</span></label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Treasury reconciliation Q2 — Sitapur" />
        </div>}
        {!append&&<EvidenceProvenanceFields value={provenance} onChange={(k,v)=>setProvenance(x=>({...x,[k]:v}))} audit={audit} data={data}/>}
        <div className="field span-all">
          <label>{append?"Attachment remark (optional)":"Description"}</label>
          <textarea className="textarea wide" style={{ minHeight: 140 }} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Detailed description — what the evidence covers, source, period covered, sampling reference, verification notes and exceptions if any…" />
        </div>
      </div>
    </Modal>
  )
}

/* ======================================================================== */
/* Findings                                                                  */
/* ======================================================================== */
function FindingsTab({ audit, findings, canCreate, canRespond, canClose, data, save, updateRecord, guardedRecord, remove, notify, currentUser, coordinatorId, caoIds, toast, logActivity, confirm }) {
  const [showAdd, setShowAdd] = useState(false)
  const [editF, setEditF] = useState(null)
  const [viewF, setViewF] = useState(null)
  const [respondF, setRespondF] = useState(null)
  const [response, setResponse] = useState('')

  const createFinding = async (f) => {
    const rec = {
      id: uid('f'), auditId: audit.id, auditCode: audit.code, departmentId: audit.departmentId,
      title: f.title, category: f.category, severity: f.severity, status: 'Open', ...paraMetadata(f),
      amountInvolved: lakhToRupees(f.amount),
      description: f.description, raisedBy: currentUser.id, raisedByName: currentUser.name,
      raisedDate: new Date().toISOString(), dueDate: f.dueDate, responses: []
    }
    try{await guardedRecord('findings',rec.id,['audits'],(old,rows,write,actor)=>{
      if(old)throw Error('Finding ID already exists.')
      const parent=assertAuditParent(rows,rec,audit.id);assertFieldworkEditable(parent)
      if(!rec.title.trim())throw Error('Enter a finding title.')
      return {...rec,...draftParaFields(parent,actor),raisedBy:actor.id,raisedByName:actor.name,appointmentId:actor.appointment?.id||null,revision:1}
    },{actions:['finding.create'],logAction:'Raised finding',logDetail:audit.code+' · '+f.title,notifications:(next,old,rows)=>[{userIds:rows.users.filter(u=>u.role==='cao'||!managedPara(next)&&u.role==='coordinator'&&u.departmentId===next.departmentId).map(u=>u.id),type:'Finding',title:'New finding on '+audit.code,body:next.title,link:'#/findings'}]})}catch(e){toast(e.message,'error');return}
    setShowAdd(false)
    toast('Finding saved')
  }

  const updateFinding = async (f) => {
    try { await guardedRecord('findings',f.id,['audits'],(old,rows,write,actor)=>{assertParaEdit(old,actor);assertSameRevision(old,editF,['revision','title','description','status']);assertFieldworkEditable(assertAuditParent(rows,old,audit.id));if(['Resolved','Closed'].includes(old.status))throw Error('Finding is closed.');return {...editFindingFields(old,f),revision:(old.revision||0)+1}},{actions:['finding.create'],logAction:'Updated finding',logDetail:audit.code+' · '+f.title}) } catch (error) { toast(error.message, 'error'); return }
    setEditF(null)
    toast('Finding updated')
  }

  const [statusChange,setStatusChange]=useState(null)
  const [statusRemarks,setStatusRemarks]=useState('')
  const deleteFinding=f=>{
    confirm({
      title:'Delete finding',
      message:`Delete unreferenced open finding "${f.title}"? This action is recorded in the audit trail.`,
      confirmLabel:'Delete',
      danger:true,
      onConfirm:async()=>{
        try{await guardedRecord('findings',f.id,['audits','observations','reports','commsLogs','users','rolePermissions'],(old,rows)=>{
          requireAction(rows,currentUser.id,'finding.create')
          const parent=rows.audits.find(a=>a.id===old?.auditId);if(!parent)throw new Error('Audit not found.')
          assertFieldworkEditable(parent)
          if(managedPara(old)||old.status!=='Open'||old.responses?.length||(parent.evidence||[]).some(e=>evidenceParaIds(e).includes(old.id))||rows.observations.some(o=>o.findingId===old.id)||rows.commsLogs.some(c=>c.contextId===old.id)||rows.reports.some(r=>r.auditId===old.auditId&&r.status==='Final'))throw new Error('This finding has linked or historical records. Resolve it instead.')
          return null
        },{logAction:'Deleted finding',logDetail:f.title});toast('Finding removed')}catch(error){toast(error.message,'error')}
      }
    })
  }
  const changeStatus=async()=>{
    const {finding:f,status}=statusChange,remarks=statusRemarks
    try{await guardedRecord('findings',f.id,['audits'],(old,rows,write,actor)=>{assertAuditParent(rows,old,audit.id);return {...transitionFinding(old,status,actor,remarks,f.status),revision:(old.revision||0)+1}},{actions:['finding.close'],logAction:'Finding marked '+status,logDetail:f.title,logRemarks:remarks,notifications:(next,old,rows)=>[{userIds:[next.raisedBy,...rows.users.filter(u=>u.role==='cao'||u.role==='coordinator'&&u.departmentId===next.departmentId).map(u=>u.id)],type:'Finding',title:'Finding '+status.toLowerCase(),body:next.title,remarks,link:'#/findings'}]})}catch(error){toast(error.message,'error');return}
    setStatusChange(null);setStatusRemarks('');setViewF(null);toast('Finding marked '+status)
  }
  const requestStatus=(finding,status)=>{setStatusRemarks('');setStatusChange({finding,status})}

  const submitResponse = async () => {
    try {
      await guardedRecord('findings',respondF.id,['audits'],(old,rows,write,actor)=>{assertAuditParent(rows,old,audit.id);return {...appendFindingResponse(old,actor,response),revision:(old.revision||0)+1}},{actions:['finding.respond'],logAction:'Responded to finding',logDetail:respondF.title,notifications:(next,old,rows)=>[{userIds:[next.raisedBy,...rows.users.filter(u=>u.role==='cao').map(u=>u.id)],type:'Finding',title:'Department response received',body:next.title,link:'#/findings'}]})
    } catch (error) { toast(error.message, 'error'); return }
    setRespondF(null); setResponse('')
    toast('Response submitted to the audit team')
  }

  return (
    <div>
      <div className="flex-between mb-2">
        <div className="muted small">{findings.length} findings on this audit</div>
        {canCreate && <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ Raise Finding</button>}
      </div>

      <DataTable
        rows={findings}
        columns={[
          {
            key: 'title', label: 'Finding', sortable: true,
            render: (f) => (
              <div style={{ maxWidth: 320 }}>
                <div className="cell-strong ellipsis" title={f.title}>{f.title}</div>
                <div className="cell-sub">{f.category} · {f.part||'Unclassified'} · raised {fmtDate(f.raisedDate)}</div>
              </div>
            )
          },
          { key: 'severity', label: 'Severity', sortable: true, render: (f) => <SeverityBadge s={f.severity} /> },
          { key: 'status', label: 'Status', sortable: true, render: (f) => <Badge kind={f.status}>{f.status}</Badge> },
          { key: 'amount', label: 'Amount', num: true, sortable: true, sort: (f) => f.amountInvolved, render: (f) => f.amountInvolved ? fmtINR(f.amountInvolved) : '—' },
          {
            key: 'due', label: 'Due', sortable: true, sort: (f) => f.dueDate,
            render: (f) => <span className="nowrap">{fmtDate(f.dueDate)}{daysFromNow(f.dueDate) < 0 && !['Resolved', 'Closed','Disposed'].includes(f.status) && <span className="badge danger" style={{ marginLeft: 5 }}>late</span>}</span>
          },
          {
            key: '__actions', label: '', render: (f) => (
              <div className="row-actions">
                <button className="btn-icon" title="View details" aria-label="View details" onClick={() => setViewF(f)}><Eye size={15} /></button>
                {canCreate && (!managedPara(f)||!f.issuedAt&&f.classificationState!=='Classified'&&f.raisedBy===currentUser.id) && <button className="btn-icon" title="Edit" aria-label="Edit" onClick={() => setEditF(f)}><Pencil size={15} /></button>}
                {canRespond && !managedPara(f) && !['Resolved','Closed'].includes(f.status) && <button className="btn-icon" title="Respond" aria-label="Respond" onClick={() => { setRespondF(f); setResponse('') }}><CornerUpLeft size={15} /></button>}
                {canClose && !managedPara(f) && !['Resolved', 'Closed','Disposed'].includes(f.status) && (
                  <button className="btn-icon" title="Mark resolved" aria-label="Mark resolved" onClick={() => requestStatus(f, 'Resolved')}><Check size={15} /></button>
                )}
                {canCreate && <button className="btn-icon danger" title="Delete" aria-label="Delete" onClick={() => deleteFinding(f)}><Trash2 size={15} /></button>}
              </div>
            )
          }
        ]}
        searchKeys={['title', 'category', 'severity', 'status']}
        searchPlaceholder="Search findings…"
        rowClick={(f) => setViewF(f)}
        emptyTitle="No findings yet"
        emptySub="Findings raised during field work will appear here."
        pageSize={8}
      />

      {/* view finding */}
      <Modal open={!!viewF} onClose={() => setViewF(null)} title={viewF ? viewF.title : ''} sub={viewF ? `${viewF.auditCode} · raised by ${viewF.raisedByName}` : ''} size="lg">
        {viewF && (
          <div>
            <div className="flex mb-2" style={{ gap: 8 }}>
              <SeverityBadge s={viewF.severity} />
              <Badge kind={viewF.status}>{viewF.status}</Badge>
              <span className="tag">{viewF.category}</span>
              {viewF.amountInvolved > 0 && <span className="badge rose">{fmtINR(viewF.amountInvolved)}</span>}
            </div>
            <p style={{ color: 'var(--text-2)' }}>{viewF.description}</p>
            <div className="grid grid-3 mt-2 mb-2">
              <div><span className="muted tiny">RAISED</span><div className="small bold">{fmtDate(viewF.raisedDate)}</div></div>
              <div><span className="muted tiny">RESPONSE DUE</span><div className="small bold">{fmtDate(viewF.dueDate)}</div></div>
              <div><span className="muted tiny">DEPARTMENT</span><div className="small bold">{(data.departments.find((d) => d.id === viewF.departmentId) || {}).name || '—'}</div></div>
            </div>
            {(viewF.paraReference||viewF.ruleReference||viewF.recommendation)&&<KV rows={ [['Para reference',viewF.paraReference||'—'],['Rule / evidence',viewF.ruleReference||'—'],['Recommendation',viewF.recommendation||'—']] }/>}
            <ParaClassification id={viewF.id}/><ParaReply id={viewF.id}/><RecoveryPanel key={viewF.id} id={viewF.id}/><ParaDisposition key={'disp-'+viewF.id} id={viewF.id}/><OfficialFollowup key={'follow-'+viewF.id} id={viewF.id}/><ReferralPanel key={'ref-'+viewF.id} id={viewF.id}/>
            <SectionTitle>Department Responses & Action History</SectionTitle>
            {(viewF.responses || []).length === 0 && <div className="muted small">No responses yet.</div>}
            <div className="timeline">
              {(viewF.responses || []).map((r, i) => (
                <div key={i} className="tl-item">
                  <span className="tl-dot ok" />
                  <div className="tl-title">{r.type} — {r.by}</div>
                  <div className="tl-meta">{fmtDateTime(r.date)}</div>
                  <div className="tl-body">{r.text}</div>
                </div>
              ))}
            </div>
            {canClose && !managedPara(viewF) && !['Resolved', 'Closed','Disposed'].includes(viewF.status) && (
              <div className="flex mt-3" style={{ gap: 8 }}>
                <button className="btn btn-secondary" onClick={() => { const f = viewF; setViewF(null); requestStatus(f, 'Under Review') }}>Mark Under Review</button>
                <button className="btn btn-success" onClick={() => { const f = viewF; setViewF(null); requestStatus(f, 'Resolved') }}>Mark Resolved</button>
                <button className="btn btn-secondary" onClick={() => { const f = viewF; setViewF(null); requestStatus(f, 'Closed') }}>Close Finding</button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {statusChange&&<Modal open onClose={()=>setStatusChange(null)} title={'Mark as '+statusChange.status} footer={<><button className="btn btn-secondary" onClick={()=>setStatusChange(null)}>Cancel</button><button className="btn btn-primary" disabled={['Resolved','Closed'].includes(statusChange.status)&&!statusRemarks.trim()} onClick={changeStatus}>Confirm</button></>}><div className="field"><label>Remarks</label><textarea className="textarea" value={statusRemarks} onChange={e=>setStatusRemarks(e.target.value)}/></div></Modal>}
      {/* add finding */}
      <FindingModal open={showAdd} onClose={() => setShowAdd(false)} onSave={createFinding} audit={audit} />

      {/* edit finding */}
      <FindingModal open={!!editF} onClose={() => setEditF(null)} onSave={updateFinding} audit={audit} initial={editF} />

      {/* respond */}
      <Modal
        open={!!respondF} onClose={() => setRespondF(null)} title="Department Response"
        sub={respondF ? respondF.title : ''}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setRespondF(null)}>Cancel</button>
            <button className="btn btn-primary" disabled={!response.trim()} onClick={submitResponse}>Submit Response</button>
          </>
        }
      >
        <div className="field">
          <label>Response <span className="req">*</span></label>
          <textarea className="textarea wide" style={{ minHeight: 130 }} value={response} onChange={(e) => setResponse(e.target.value)} placeholder="Action taken / clarification for the audit team…" />
        </div>
      </Modal>
    </div>
  )
}

function FindingModal({ open, onClose, onSave, audit, initial }) {
  const [f, setF] = useState(null)
  useEffect(() => {
    if (open) {
      setF(initial ? findingForm(initial) : {
        title: '', category: 'Compliance', severity: 'Medium', amount: '', dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10), description: ''
      })
    }
  }, [open, initial])
  if (!open || !f) return null
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  return (
    <Modal
      open={open} onClose={onClose} title={initial ? 'Edit Finding' : 'Raise Finding'} sub={audit ? audit.code : ''}
      size="md"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!f.title.trim() || !Number.isFinite(Number(f.amount)) || Number(f.amount)<0 || Number(f.amount)>Number.MAX_SAFE_INTEGER/10000000} onClick={() => onSave(f)}>{initial ? 'Save' : 'Raise Finding'}</button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field span-all">
          <label>Finding title <span className="req">*</span></label>
          <input className="input" value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="Short, factual statement of the irregularity" />
        </div>
        <div className="field">
          <label>Category</label>
          <select className="select" value={f.category} onChange={(e) => set('category', e.target.value)}>
            {[...new Set([...FINDING_CATEGORIES,f.category])].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          {PARA_EXAMPLES[f.category] && <span className="help">{PARA_EXAMPLES[f.category]}</span>}
        </div>
        <div className="field">
          <label>Severity</label>
          <select className="select" value={f.severity} onChange={(e) => set('severity', e.target.value)}>
            {['Low', 'Medium', 'High', 'Critical'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Amount involved (₹ lakh)</label>
          <input className="input" type="number" min="0" step="any" value={f.amount} onChange={(e) => set('amount', e.target.value)} placeholder="0 if not quantifiable" />
        </div>
        <div className="field">
          <label>Response due date</label>
          <input className="input" type="date" value={String(f.dueDate).slice(0, 10)} onChange={(e) => set('dueDate', e.target.value)} />
        </div>
        <div className="field span-all">
          <label>Audit para / objection reference (optional)</label><input className="input" value={f.paraReference||''} onChange={e=>set('paraReference',e.target.value)} />
        </div><div className="field span-all"><label>Applicable rule / evidence reference</label><input className="input" value={f.ruleReference||''} onChange={e=>set('ruleReference',e.target.value)} />
        </div><div className="field span-all"><label>Recommendation / corrective action</label><textarea className="textarea" rows={2} value={f.recommendation||''} onChange={e=>set('recommendation',e.target.value)} />
        </div><div className="field span-all">
          <label>Description</label>
          <textarea className="textarea wide" style={{ minHeight: 130 }} value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="Condition, criteria, cause and effect — with reference to evidence items…" />
        </div>
      </div>
    </Modal>
  )
}

/* ======================================================================== */
/* Observations                                                              */
/* ======================================================================== */
function ObservationsTab({ audit, observations, findings, data, canUpdate, canResolve, canEscalate, canRemind, save, notify, sendEmail, commitCommunication, currentUser, coordinatorId, caoIds, directorIds, toast, logActivity, commsLogs }) {
  const {guardedRecord}=useData()
  const [showAdd, setShowAdd] = useState(false)
  const [viewO, setViewO] = useState(null)
  const [remindO, setRemindO] = useState(null)
  const [escalateO, setEscalateO] = useState(null)
  const [resolveO, setResolveO] = useState(null)
  const [escLevel, setEscLevel] = useState(1)
  const [altDept, setAltDept] = useState('')

  const createObs = async (o) => {
    const rec = {
      id: uid('o'), findingId: o.findingId || null, auditId: audit.id, title: o.title, requirement: o.requirement,
      departmentId: audit.departmentId, ...observationSource(o), complianceStatus: o.complianceStatus, status: 'Open',
      dueDate: o.dueDate, followUpDate: null, escalationLevel: 0, escalatedTo: null, escalatedAt: null,
      escalationRemarks: '', remindersSent: 0, resolvedAt: null, resolutionNote: '',
      history: [{ date: new Date().toISOString(), event: `Observation raised on ${audit.code} by ${currentUser.name}` }]
    }
    try{await guardedRecord('observations',rec.id,['audits','findings'],(old,rows,write,actor)=>{
      if(old)throw Error('Observation ID already exists.')
      assertAuditParent(rows,rec,audit.id)
      assertSeparateFollowup(rec,rows.findings)
      if(!rec.title.trim()||!rec.requirement.trim())throw Error('Enter the title and requirement.')
      return {...rec,revision:1,history:[{date:new Date().toISOString(),event:'Observation raised on '+audit.code+' by '+actor.name,userId:actor.id}]}
    },{actions:['observation.update'],logAction:'Raised observation',logDetail:audit.code+' · '+o.title,notifications:(next,old,rows)=>[{userIds:rows.users.filter(u=>u.role==='coordinator'&&u.departmentId===next.departmentId).map(u=>u.id),type:'Compliance',title:'New compliance observation on '+audit.code,body:next.title,link:'#/compliance'}]})}catch(e){toast(e.message,'error');return}
    setShowAdd(false)
    toast('Observation raised')
  }

  // ---- manual reminder: remark + selected recipients, fully logged ----
  const sendReminder=async({recipients,remark,operationId})=>{
    const updated=await commitCommunication({kind:'Reminder',contextType:'Observation',contextId:remindO.id,actorId:currentUser.id,recipientIds:recipients.map(r=>r.userId),remark,operationId})
    setRemindO(null);setViewO(updated);toast('Reminder recorded and notices delivered locally')
  }

  // ---- manual escalation: level + remark + selected recipients ----
  const doEscalate=async({recipients,remark,level,altDeptId,operationId})=>{
    const updated=await commitCommunication({kind:'Escalation',contextType:'Observation',contextId:escalateO.id,actorId:currentUser.id,recipientIds:recipients.map(r=>r.userId),remark,level,altDeptId,operationId})
    setEscalateO(null);setViewO(updated);setAltDept('');toast('Escalation recorded and notices delivered locally')
  }

  const doResolve=async(form)=>{
    try{const upd=await guardedRecord('observations',resolveO.id,['users','rolePermissions','findings'],(old,rows)=>resolveCompliance(old,rows,currentUser.id,form),{logAction:'Resolved observation',logDetail:resolveO.title,logRemarks:form.note});setResolveO(null);setViewO(upd);toast('Observation resolved');await notify([...caoIds,coordinatorId].filter(Boolean),'Compliance','Observation resolved — '+upd.title,form.note,'#/compliance',form.note)}catch(e){toast(e.message,'error')}
  }

  const [showHistory,setShowHistory]=useState(false)
  const independent=independentComplianceCases(observations,findings)
  const aliases=observations.filter(o=>!independent.some(x=>x.id===o.id))
  const actionRows=findings.filter(f=>f.issuedAt&&f.lifecycleVersion===1).flatMap(f=>(f.correctiveActions||[]).map(t=>({id:f.id+':'+t.id,finding:f,task:t})))
  const obsLogs = (o) => (commsLogs || []).filter((l) => l.contextType === 'Observation' && l.contextId === o.id)

  return (
    <div>
      <div className="flex-between mb-2">
        <div className="muted small">{independent.length} independent compliance records. Official corrective actions remain on their issued para.</div>
        {canUpdate && <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ Raise Observation</button>}
      </div>

      <div className="card mb-3">
        <div className="card-head">
          <h3>Official corrective actions</h3>
          <span className="hint">{actionRows.length} linked to issued paras</span>
        </div>
        <div className="card-pad">
          {!actionRows.length ? (
            <p className="small muted mb-0">No individual actions recorded on issued objections.</p>
          ) : (
            <div className="sub-item-list">
              {actionRows.map(({ id, finding, task }) => (
                <div key={id} className="sub-item flex-between" style={{ gap: 12 }}>
                  <div>
                    <div className="bold small">{task.title}</div>
                    <div className="small muted mt-1">
                      <span className="mono">{finding.officialNumber}</span> · {task.owner || 'Owner not recorded'} · {task.dueDate ? fmtDate(task.dueDate) : 'No due date'}
                    </div>
                  </div>
                  <div className="flex" style={{ gap: 8, flexShrink: 0 }}>
                    <Badge kind={task.state}>{task.state}</Badge>
                    <button className="btn btn-secondary btn-sm" onClick={() => navigate('/findings/' + encodeURIComponent(finding.id))}>Open para</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {aliases.length>0&&<label className="small"><input type="checkbox" checked={showHistory} onChange={e=>setShowHistory(e.target.checked)}/> Include linked historical records ({aliases.length})</label>}
      <DataTable
        rows={showHistory?observations:independent}
        columns={[
          {
            key: 'title', label: 'Observation', sortable: true,
            render: (o) => (
              <div style={{ maxWidth: 300 }}>
                <div className="cell-strong ellipsis" title={o.title}>{o.title}</div>
                <div className="cell-sub ellipsis" title={o.requirement}>{o.requirement}</div>
              </div>
            )
          },
          { key: 'complianceStatus', label: 'Compliance', sortable: true, render: (o) => <Badge kind={o.complianceStatus}>{o.complianceStatus}</Badge> },
          { key: 'status', label: 'Tracking', sortable: true, render: (o) => <Badge kind={o.status}>{o.status}</Badge> },
          { key: 'escalationLevel', label: 'Escalation', num: true, sortable: true, sort: (o) => o.escalationLevel || 0, render: (o) => <EscalationBadge level={o.escalationLevel} /> },
          {
            key: 'dueDate', label: 'Due', sortable: true,
            render: (o) => <span className="nowrap">{fmtDate(o.dueDate)}{daysFromNow(o.dueDate) < 0 && o.status !== 'Resolved' && <span className="badge danger" style={{ marginLeft: 5 }}>late</span>}</span>
          },
          { key: 'remindersSent', label: 'Reminders', num: true, sortable: true, render: (o) => o.remindersSent || 0 },
          {
            key: '__actions', label: '', render: (o) => (
              <div className="row-actions">
                <button className="btn-icon" title="View details" aria-label="View details" onClick={() => setViewO(o)}><Eye size={15} /></button>
                {canRemind && !o.canonicalParaId && o.status !== 'Resolved' && <button className="btn-icon" title="Send reminder (with remark & recipients)" aria-label="Send reminder" onClick={() => setRemindO(o)}><Bell size={15} /></button>}
                {canEscalate && !o.canonicalParaId && o.status !== 'Resolved' && <button className="btn-icon danger" title="Escalate" aria-label="Escalate" onClick={() => { setEscalateO(o); setEscLevel(Math.min(4, (o.escalationLevel || 0) + 1)); setAltDept('') }}><ArrowUp size={15} /></button>}
                {canResolve && !o.canonicalParaId && o.status !== 'Resolved' && <button className="btn-icon" title="Resolve" aria-label="Resolve" onClick={() => setResolveO(o)}><Check size={15} /></button>}
              </div>
            )
          }
        ]}
        searchKeys={['title', 'requirement', 'complianceStatus', 'status']}
        searchPlaceholder="Search observations…"
        rowClick={(o) => setViewO(o)}
        emptyTitle="No observations"
        emptySub="Compliance observations raised on this audit appear here."
        pageSize={8}
      />

      {/* view observation */}
      <Modal open={!!viewO} onClose={() => setViewO(null)} title={viewO ? viewO.title : ''} sub={viewO ? `${audit.code} · ${viewO.requirement}` : ''} size="lg">
        {viewO && (
          <div>
            <div className="flex mb-2" style={{ gap: 8 }}>
              <Badge kind={viewO.complianceStatus}>{viewO.complianceStatus}</Badge>
              <Badge kind={viewO.status}>{viewO.status}</Badge>
              {viewO.escalationLevel > 0 && <EscalationBadge level={viewO.escalationLevel} />}
            </div>
            <div className="grid grid-3 mb-2">
              <div><span className="muted tiny">DUE DATE</span><div className="small bold">{fmtDate(viewO.dueDate)}</div></div>
              <div><span className="muted tiny">REMINDERS SENT</span><div className="small bold">{viewO.remindersSent || 0}</div></div>
              <div><span className="muted tiny">LINKED FINDING</span><div className="small bold">{viewO.findingId ? (findings.find((f) => f.id === viewO.findingId) || {}).title || '—' : '—'}</div></div>
            </div>
            {viewO.escalationRemarks && (
              <div className="tl-body mb-2" style={{ background: 'var(--danger-soft)' }}>
                <span className="bold">Escalation remarks: </span>{viewO.escalationRemarks}
              </div>
            )}
            {viewO.status === 'Resolved' && viewO.resolutionNote && (
              <div className="tl-body mb-2" style={{ background: 'var(--success-soft)' }}>
                <span className="bold">Resolution: </span>{viewO.resolutionNote}
              </div>
            )}
            <div className="mb-3">
              <CommsHistory logs={obsLogs(viewO)} users={data.users} />
            </div>
            <p className="small muted">Source: {viewO.source||'Internal audit'} {viewO.externalReference&&' · '+viewO.externalReference}</p>
            <ComplianceResponsePanel key={viewO.id} id={viewO.id}/>
            <SectionTitle>Follow-up History</SectionTitle>
            <div className="timeline">
              {(viewO.history || []).map((h, i) => (
                <div key={i} className="tl-item">
                  <span className="tl-dot" />
                  <div className="tl-title">{h.event}</div>
                  <div className="tl-meta">{fmtDateTime(h.date)}</div>
                </div>
              ))}
            </div>
            <div className="action-row mt-3">
              {canRemind && !viewO.canonicalParaId && viewO.status !== 'Resolved' && <button className="btn btn-secondary" onClick={() => setRemindO(viewO)}><Bell size={14} /> Send Reminder</button>}
              {canEscalate && !viewO.canonicalParaId && viewO.status !== 'Resolved' && (
                <button className="btn btn-danger" onClick={() => { setEscalateO(viewO); setEscLevel(Math.min(4, (viewO.escalationLevel || 0) + 1)); setAltDept('') }}><ArrowUp size={14} /> Escalate</button>
              )}
              {canResolve && !viewO.canonicalParaId && viewO.status !== 'Resolved' && <button className="btn btn-success" onClick={() => setResolveO(viewO)}><Check size={14} /> Resolve</button>}
            </div>
          </div>
        )}
      </Modal>

      {/* add observation */}
      <ObsModal open={showAdd} onClose={() => setShowAdd(false)} onSave={createObs} findings={findings.filter(f=>f.lifecycleVersion!==1)} />

      {/* reminder modal — remark + role-based recipients */}
      <CommsActionModal
        open={!!remindO} onClose={() => setRemindO(null)}
        kind="Reminder" onSend={sendReminder}
        currentUser={currentUser} users={data.users}
        audit={audit}
        coordinatorId={coordinatorId || null}
        contextTitle={remindO ? remindO.title : ''}
        contextSub={remindO ? `${audit.code} · ${remindO.requirement}` : ''}
        dueLabel={remindO ? fmtDate(remindO.dueDate) : ''}
        initialGroups={['coord', 'team']}
      />

      {/* escalate modal — level + remark + recipients */}
      <CommsActionModal
        open={!!escalateO} onClose={() => setEscalateO(null)}
        kind="Escalation" onSend={doEscalate}
        currentUser={currentUser} users={data.users}
        audit={audit}
        coordinatorId={coordinatorId || null}
        contextTitle={escalateO ? escalateO.title : ''}
        contextSub={escalateO ? `${audit.code} · ${escalateO.requirement}` : ''}
        dueLabel={escalateO ? fmtDate(escalateO.dueDate) : ''}
        initialLevel={escLevel}
        initialGroups={['coord', 'role:cao']}
        levelDefaults={REVIEW_LEVEL_DEFAULTS}
        altDeptOptions={data.departments.filter((d) => d.id !== audit.departmentId).map((d) => ({ id: d.id, name: d.name }))}
        altDeptValue={altDept}
        onAltDeptChange={setAltDept}
      />

      {/* resolve */}
      <Modal
        open={!!resolveO} onClose={() => setResolveO(null)} title="Resolve Observation" sub={resolveO ? `${resolveO.title} — verified compliance position required` : ''}
        footer={null}
      >
        <p className="muted small" style={{ margin: 0 }}>
          The resolution note is recorded in the follow-up history, the activity trail and sent to reviewers with the notification.
        </p>
        {resolveO&&<ResolutionForm key={resolveO.id} onResolve={doResolve}/>}
      </Modal>
    </div>
  )
}

function ObsModal({ open, onClose, onSave, findings }) {
  const [o, setO] = useState(null)
  useEffect(() => {
    if (open) setO({ title: '', requirement: '', source:'Internal audit',externalReference:'',complianceStatus: 'Non-Compliant', dueDate: new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10), findingId: '' })
  }, [open])
  if (!open || !o) return null
  const set = (k, v) => setO((x) => ({ ...x, [k]: v }))
  return (
    <Modal
      open={open} onClose={onClose} title="Raise Compliance Observation" size="md"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!o.title.trim() || !o.requirement.trim() || (o.source!=='Internal audit'&&!o.externalReference.trim())} onClick={() => onSave(o)}>Raise Observation</button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field span-all">
          <label>Observation title <span className="req">*</span></label>
          <input className="input" value={o.title} onChange={(e) => set('title', e.target.value)} placeholder="Requirement not being complied with" />
        </div>
        <div className="field span-all">
          <label>Rule / requirement violated <span className="req">*</span></label>
          <input className="input" value={o.requirement} onChange={(e) => set('requirement', e.target.value)} placeholder="e.g. Financial Rules 2017 Rule 149" />
        </div>
        <div className="field">
          <label>Observation source</label><select className="select" value={o.source} onChange={e=>set('source',e.target.value)}>{['Internal audit','CAG / AG reference','Other external reference'].map(v=><option key={v}>{v}</option>)}</select>
        </div><div className="field"><label>External para / report reference</label><input className="input" value={o.externalReference} onChange={e=>set('externalReference',e.target.value)}/>
        </div><div className="field">
          <label>Compliance status</label>
          <select className="select" value={o.complianceStatus} onChange={(e) => set('complianceStatus', e.target.value)}>
            {['Compliant', 'Partially Compliant', 'Non-Compliant', 'Pending'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Compliance due date</label>
          <input className="input" type="date" value={String(o.dueDate).slice(0, 10)} onChange={(e) => set('dueDate', e.target.value)} />
        </div>
        <div className="field span-all">
          <label>Link to finding (optional)</label>
          <select className="select" value={o.findingId} onChange={(e) => set('findingId', e.target.value)}>
            <option value="">No linked finding</option>
            {findings.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}
          </select>
        </div>
      </div>
    </Modal>
  )
}

/* ======================================================================== */
/* Work Papers                                                               */
/* ======================================================================== */
function WorkpapersTab({ audit, canEdit, canApprove, data, mutate, currentUser, toast }) {
  const [showAdd, setShowAdd] = useState(false)
  const [editWp, setEditWp] = useState(null)
  const [statusWp, setStatusWp] = useState(null)
  const [statusForm, setStatusForm] = useState({ status: 'Submitted', remarks: '' })

  const saveWp = async (wp) => {
    if(!canEdit)return
    const exists=(audit.workpapers||[]).some(w=>w.id===wp.id)
    try {
      await mutate((latest,rows,actor)=>{
        const papers=latest.workpapers||[], old=papers.find(w=>w.id===wp.id)
        if(exists)assertSameRevision(old,wp,['revision','status']);else if(old)throw Error('Work paper identity already exists.')
        if(papers.some(w=>w.id!==wp.id&&w.ref===wp.ref.trim()))throw Error('Work paper reference already exists.')
        const next=workpaperFields(latest,old,wp,actor,rows.users)
        return {workpapers:exists?papers.map(w=>w.id===wp.id?next:w):[...papers,next]}
      },exists?'Work paper updated':'Work paper prepared',exists?'Updated work paper':'Prepared work paper')
    } catch(error){toast(error.message,'error');return}
    setShowAdd(false);setEditWp(null);toast('Work paper saved')
  }
  const deleteWp = async (wp) => {
    if(!canEdit)return
    try {await mutate(latest=>{
      const papers=latest.workpapers||[], old=papers.find(w=>w.id===wp.id)
      if(!old||!['Draft','Returned'].includes(old.status)||old.revision!==wp.revision)throw new Error('Only unchanged draft or returned work papers can be deleted.')
      return {workpapers:papers.filter(w=>w.id!==wp.id)}
    },'Work paper removed — '+wp.ref,'Deleted work paper')}catch(error){toast(error.message,'error');return}
    toast('Work paper removed')
  }
  const changeStatus = async () => {
    try {await mutate((latest,rows,actor)=>{
      const papers=latest.workpapers||[], old=papers.find(w=>w.id===statusWp.id)
      if(!old||old.status!==statusWp.status||old.revision!==statusWp.revision)throw Error('Work paper changed. Reopen the review.')
      return {workpapers:papers.map(w=>w.id===old.id?transitionWorkpaper(old,statusForm.status,statusForm.remarks,actor,canAction(actor,'audit.execute',rows.rolePermissions),canAction(actor,'audit.approve',rows.rolePermissions)):w)}
    },'Work paper '+statusWp.ref+' marked '+statusForm.status,'Work paper '+statusForm.status.toLowerCase(),null,null,statusForm.status==='Submitted'?'audit.execute':'audit.approve')}catch(error){toast(error.message,'error');return}
    setStatusWp(null);toast('Work paper marked '+statusForm.status)
  }

  return (
    <div>
      <div className="flex-between mb-2">
        <div className="muted small">{(audit.workpapers || []).length} work papers · Draft → Submitted → Reviewed → Approved</div>
        {canEdit && <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ New Work Paper</button>}
      </div>

      <DataTable
        rows={audit.workpapers || []}
        columns={[
          { key: 'ref', label: 'Ref', sortable: true, render: (w) => <span className="mono bold">{w.ref}</span> },
          {
            key: 'title', label: 'Work paper', sortable: true,
            render: (w) => <div><div className="cell-strong">{w.title}</div>{w.remarks && <div className="cell-sub ellipsis" style={{ maxWidth: 260 }}>{w.remarks}</div>}</div>
          },
          { key: 'preparedBy', label: 'Prepared by', sortable: true },
          { key: 'status', label: 'Status', sortable: true, render: (w) => <Badge kind={w.status}>{w.status}</Badge> },
          { key: 'reviewedBy', label: 'Reviewed by', sortable: true, render: (w) => w.reviewedBy || '—' },
          { key: 'date', label: 'Date', sortable: true, sort: (w) => w.date, render: (w) => fmtDate(w.date) },
          {
            key: '__actions', label: '', render: (w) => (
              <div className="row-actions">
                {canEdit && ['Draft','Returned'].includes(w.status)&&canEditTask(audit,w,currentUser) && <button className="btn-icon" title="Submit for review" aria-label="Submit for review" onClick={() => { setStatusWp(w); setStatusForm({ status: 'Submitted', remarks: '' }) }}><Send size={14} /></button>}
                {canApprove && w.status === 'Submitted' && canReviewTask(audit,w,currentUser) && <button className="btn-icon" title="Review" aria-label="Review" onClick={() => { setStatusWp(w); setStatusForm({ status: 'Reviewed', remarks: '' }) }}><Eye size={15} /></button>}
                {canApprove && w.status === 'Reviewed' && canReviewTask(audit,w,currentUser) && <button className="btn-icon" title="Approve" aria-label="Approve" onClick={() => { setStatusWp(w); setStatusForm({ status: 'Approved', remarks: '' }) }}><Check size={15} /></button>}
                {canEdit && ['Draft','Returned'].includes(w.status)&&canEditTask(audit,w,currentUser) && <button className="btn-icon" title="Edit" aria-label="Edit" onClick={() => setEditWp(w)}><Pencil size={15} /></button>}
                {canEdit && ['Draft','Returned'].includes(w.status)&&canEditTask(audit,w,currentUser)&&(!managedFieldwork(audit)||fieldLead(audit,currentUser)) && <button className="btn-icon danger" title="Delete" aria-label="Delete" onClick={() => deleteWp(w)}><Trash2 size={15} /></button>}
              </div>
            )
          }
        ]}
        searchKeys={['ref', 'title', 'preparedBy', 'status']}
        searchPlaceholder="Search work papers…"
        emptyTitle="No work papers"
        emptySub="Prepare audit programme, sampling plans and testing sheets here."
        pageSize={8}
      />

      <WpModal data={data} open={showAdd || !!editWp} onClose={() => { setShowAdd(false); setEditWp(null) }} onSave={saveWp} initial={editWp} audit={audit} currentUser={currentUser} />

      <Modal
        open={!!statusWp} onClose={() => setStatusWp(null)} title={`Work paper ${statusForm.status}`}
        sub={statusWp ? `${statusWp.ref} · ${statusWp.title}` : ''}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setStatusWp(null)}>Cancel</button>
            <button className="btn btn-primary" disabled={['Approved','Returned'].includes(statusForm.status) && !statusForm.remarks.trim()} onClick={changeStatus}>Confirm</button>
          </>
        }
      >
        <div className="field">
          <label>Status</label>
          <select className="select" value={statusForm.status} onChange={(e) => setStatusForm((f) => ({ ...f, status: e.target.value }))}>
            {workpaperNext(statusWp?.status,canEdit,canApprove).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="field mt-2">
          <label>Remarks {statusForm.status === 'Approved' ? <span className="req">*</span> : ''}</label>
          <textarea className="textarea wide" value={statusForm.remarks} onChange={(e) => setStatusForm((f) => ({ ...f, remarks: e.target.value }))} placeholder="Review remarks - recorded in the audit trail and notifications" />
        </div>
      </Modal>
    </div>
  )
}

function WpModal({ open, onClose, onSave, initial, audit, currentUser, data }) {
  const [w, setW] = useState(null)
  useEffect(() => {
    if (open) {
      setW(initial || {
        id: uid('wp'), ref: `WP-${String(((audit.workpapers || []).length + 1)).padStart(2, '0')}`,
        title: '', preparedBy: currentUser.name, status: 'Draft', reviewedBy: null,
        date: new Date().toISOString(), remarks: ''
      })
    }
  }, [open, initial])
  if (!open || !w) return null
  const set = (k, v) => setW((x) => ({ ...x, [k]: v }))
  return (
    <Modal
      open={open} onClose={onClose} title={initial ? 'Edit Work Paper' : 'New Work Paper'} sub={audit.code}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!w.title.trim() || !w.ref.trim()} onClick={() => onSave(w)}>Save</button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field">
          <label>Reference <span className="req">*</span></label>
          <input className="input" value={w.ref} onChange={(e) => set('ref', e.target.value)} placeholder="WP-A-01" />
        </div>
        <div className="field">
          <label>Date</label>
          <input className="input" type="date" value={String(w.date).slice(0, 10)} onChange={(e) => set('date', e.target.value)} />
        </div>
        <div className="field span-all">
          <label>Title <span className="req">*</span></label>
          <input className="input" value={w.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Sampling plan & sample list" />
        </div>
        {managedFieldwork(audit)&&<><div className="field"><label>Assigned preparer</label><select className="select" value={w.assignedTo||currentUser.id} onChange={e=>set('assignedTo',e.target.value)}>{data.users.filter(u=>u.status==='Active'&&[audit.leadAuditorId,...audit.team.map(t=>t.userId)].includes(u.id)).map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></div><div className="field"><label>Due date</label><input type="date" className="input" value={w.dueDate||audit.endDate?.slice(0,10)||''} onChange={e=>set('dueDate',e.target.value)}/></div></>}
        <div className="field span-all">
          <label>Remarks / contents note</label>
          <textarea className="textarea wide" value={w.remarks} onChange={(e) => set('remarks', e.target.value)} placeholder="What this work paper documents, cross-references to evidence…" />
        </div>
      </div>
    </Modal>
  )
}

/* ======================================================================== */
/* Review                                                                    */
/* ======================================================================== */
function ReviewTab({ audit, reports, canStart, canSubmit, canApprove, canFinalise, canRemind, mutate, currentUser, directorIds, caoIds, notify, toast, users, save, sendEmail, commitCommunication, coordinatorId }) {
  const [action, setAction] = useState(null) // {type, }
  const [remarks, setRemarks] = useState('')
  const [remindOpen, setRemindOpen] = useState(false)
  const [issuedReportId,setIssuedReportId]=useState('')
  const [returnItems,setReturnItems]=useState([]),[exception,setException]=useState(null)
  const managed=managedFieldwork(audit)
  const {data}=useData()
  const eligibleReports=reports.filter(r=>closureReportReady(audit,r))
  const followUp=data.findings.filter(f=>f.auditId===audit.id&&!['Resolved','Closed','Disposed'].includes(f.status)).length

  // ---- manual review reminder: remark + selected recipients, logged ----
  const sendReviewReminder=async({recipients,remark,operationId})=>{
    await commitCommunication({kind:'Reminder',contextType:'Audit',contextId:audit.id,actorId:currentUser.id,recipientIds:recipients.map(r=>r.userId),remark,operationId})
    setRemindOpen(false);toast('Review reminder recorded locally')
  }

  const doAction = async (type) => {
    try {
    if (['start','submit','approve','reject'].includes(type)) {
      const labels={start:'Fieldwork started',submit:'Submitted audit for review',approve:'Approved audit',reject:'Requested changes on audit'}
      const permission={start:'audit.execute',submit:'audit.submitReview',approve:'audit.approve',reject:'audit.approve'}[type]
      await mutate((latest,rows,actor)=>auditTransition(latest,type,actor,remarks,new Date().toISOString(),{execute:canAction(actor,'audit.execute',rows.rolePermissions),submit:canAction(actor,'audit.submitReview',rows.rolePermissions),approve:canAction(actor,'audit.approve',rows.rolePermissions)},returnItems),labels[type]+(remarks?' · '+remarks:''),labels[type],{body:audit.code+': '+labels[type],remarks},null,permission)
    }
    if (type === 'finalise') {
      const report=eligibleReports.find(r=>r.id===issuedReportId)
      if(!report||!canFinalise)throw new Error('Select a matching issued report before closing the audit.')
      await mutate((latest,rows,actor)=>{
        return closureCommand(latest,{id:report.id,version:report.version},rows,actor,remarks)
      },'Audit closed against issued report '+report.title,'Finalised audit',{body:audit.code+' closed against issued report '+report.title,remarks},null,'audit.finalise')
    }
    } catch(error) { toast(error.message,'error'); return }
    setAction(null); setRemarks('')
    toast('Review action recorded')
  }

  const decideException=async()=>{try{await mutate((latest,rows,actor)=>({evidenceException:qualityEvidenceException(latest,actor,exception,remarks,{execute:canAction(actor,'audit.execute',rows.rolePermissions),approve:canAction(actor,'audit.approve',rows.rolePermissions)})}),'Evidence exception '+exception,'Evidence exception',null,null,exception==='request'?'audit.execute':'audit.approve');setException(null);toast('Exception recorded')}catch(e){toast(e.message,'error')}}
  const nextAction = () => {
    if (['Planned','Scheduled'].includes(audit.status) && canStart&&(!managed||audit.leadAuditorId===currentUser.id)) return {type:'start',label:'Start Fieldwork',cls:'btn-primary',desc:'Begin fieldwork and record the start in the audit history.'}
    if (audit.status === 'In Progress' && canSubmit&&(!managed||audit.leadAuditorId===currentUser.id)) return { type: 'submit', label: 'Submit for Review', cls: 'btn-primary', desc: 'Submit the completed documentation for quality review.' }
    if (audit.status === 'Under Review' && canApprove&&audit.submittedBy!==currentUser.id&&(!managed||![audit.leadAuditorId,...audit.team.map(t=>t.userId)].includes(currentUser.id))) return { type: 'approve', label: 'Approve Audit', cls: 'btn-success', desc: 'Approve the audit documentation and findings.' }
    if (audit.status === 'Completed' && canFinalise) return { type: 'finalise', label: 'Close audit against issued report', cls: 'btn-primary', desc: 'Select the matching already-issued report and close this audit.' }
    return null
  }
  const na = nextAction()
  const readiness=reviewReadiness(audit)

  return (
    <div className="detail-grid">
      <div className="card">
        <div className="card-head"><h3>Review History</h3><span className="hint">all approvals with remarks</span></div>
        <div className="card-pad">
          {(audit.reviewHistory || []).length === 0 && <Empty icon={<Check size={22} />} title="No review activity yet" sub="Once the audit is submitted, review actions appear here." />}
          <div className="timeline">
            {(audit.reviewHistory || []).map((r, i) => (
              <div key={i} className={`tl-item ${r.action.includes('Approved') || r.action.includes('Finalised') ? 'ok' : ''}`}>
                <span className="tl-dot" />
                <div className="tl-title">{r.action}</div>
                <div className="tl-meta">{r.by} · {fmtDateTime(r.date)}</div>
                {r.notes && <div className="tl-body">{r.notes}</div>}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-col" style={{ gap: 16 }}>
        <div className="card">
          <div className="card-head"><h3>Current Status</h3></div>
          <div className="card-pad center">
            <Badge kind={audit.status}>{audit.status}</Badge>
            <div className="muted small mt-2">
              {audit.status === 'In Progress' && 'Field work in progress. Submit when documentation is complete.'}
              {audit.status === 'Under Review' && 'Awaiting quality review by the Chief Audit Officer.'}
              {audit.status === 'Completed' && 'Approved by CAO. Awaiting final issue by the Director.'}
              {audit.status === 'Closed' && (audit.issuedReportId ? 'Closed against issued report. Compliance tracking continues.' : 'Legacy closure: no issued report reference recorded. Compliance tracking continues.')}
              {audit.status==='Closed'&&<p className="small">{followUp} unresolved para(s). Compliance continues. {audit.closedAt?'Closed '+fmtDate(audit.closedAt)+' by '+(audit.closedByName||audit.closedBy):'Historical closure date not recorded.'}{audit.closureReason?' Reason: '+audit.closureReason:''}</p>}
              {audit.issuedReportId&&<button className="btn btn-secondary btn-sm mt-2" onClick={()=>navigate('/reports/'+encodeURIComponent(audit.issuedReportId))}>View issued report · v{audit.issuedReportVersion}</button>}
              {['Planned', 'Scheduled'].includes(audit.status) && 'Audit not yet started.'}
            </div>
          </div>
        </div>
        {managed&&audit.status==='In Progress'&&<div className="card card-pad"><h3>Evidence exception</h3><p className="small muted">{audit.evidenceException?.status||'No exception'} {audit.evidenceException?.reason||''}</p>{canStart&&audit.leadAuditorId===currentUser.id&&<button className="btn btn-secondary btn-sm" onClick={()=>{setException('request');setRemarks('')}}>Request evidence exception</button>}{canApprove&&audit.evidenceException?.status==='Requested'&&audit.evidenceException.requestedBy!==currentUser.id&&<div className="flex" style={{gap:8}}><button className="btn btn-primary btn-sm" onClick={()=>{setException('approve');setRemarks('')}}>Approve exception</button><button className="btn btn-secondary btn-sm" onClick={()=>{setException('return');setRemarks('')}}>Return exception</button></div>}</div>}
        {na && (
          <div className="card">
            <div className="card-head"><h3>Next Step</h3></div>
            <div className="card-pad">
              <p className="muted small" style={{ marginBottom: 12 }}>{na.desc}</p>
              <div className="flex-col" style={{ gap: 8 }}>
                {na.type==='submit'&&readiness.length>0&&<div className="small"><b>Before submitting:</b><ul>{readiness.map(issue=><li key={issue}>{issue}</li>)}</ul></div>}
                <button className={`btn ${na.cls}`} disabled={na.type==='submit'&&readiness.length>0} onClick={() => { setAction(na.type); setRemarks('') }}>{na.label}</button>
                {audit.status === 'Under Review' && canApprove && (
                  <button className="btn btn-danger" onClick={() => { setAction('reject'); setRemarks('');setReturnItems([]) }}>Request Changes</button>
                )}
                {canRemind && (
                  <button className="btn btn-secondary" onClick={() => setRemindOpen(true)}><Bell size={14} /> Send Review Reminder</button>
                )}
              </div>
            </div>
          </div>
        )}
        {canRemind && !na && (
          <div className="card">
            <div className="card-head"><h3>Follow-up</h3></div>
            <div className="card-pad">
              <p className="muted small" style={{ marginBottom: 12 }}>Nudge the people whose action is pending on this audit — with a remark, and recorded in the communication log.</p>
              <button className="btn btn-secondary" onClick={() => setRemindOpen(true)}><Bell size={14} /> Send Review Reminder</button>
            </div>
          </div>
        )}
      </div>

      {exception&&<Modal open title="Evidence exception" onClose={()=>setException(null)} footer={<button className="btn btn-primary" disabled={!remarks.trim()} onClick={decideException}>Record exception</button>}><textarea className="textarea" placeholder="Reason / review remarks" value={remarks} onChange={e=>setRemarks(e.target.value)}/></Modal>}
      <Modal
        open={!!action} onClose={() => setAction(null)}
        title={action === 'start' ? 'Start Fieldwork' : action === 'approve' ? 'Approve Audit' : action === 'reject' ? 'Request Changes' : action === 'finalise' ? 'Close audit against issued report' : 'Submit for Review'}
        sub={audit.code}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setAction(null)}>Cancel</button>
            <button
              className={`btn ${action === 'reject' ? 'btn-danger' : 'btn-primary'}`}
              disabled={(action === 'reject' && !remarks.trim()) || (action==='finalise'&&(!issuedReportId||!remarks.trim()))}
              onClick={() => doAction(action)}
            >
              Confirm
            </button>
          </>
        }
      >
        {managed&&action==='reject'&&<div className="field"><label>Return only selected items</label>{[...(audit.checklist||[]).map(i=>['c:'+i.id,i.item]),...(audit.workpapers||[]).map(i=>['w:'+i.id,i.title]),['evidence','Evidence']].map(([id,label])=><label key={id} className="small"><input type="checkbox" checked={returnItems.includes(id)} onChange={e=>setReturnItems(x=>e.target.checked?[...x,id]:x.filter(k=>k!==id))}/> {label}</label>)}</div>}
        {action==='finalise' && <div className="field"><label>Issued report</label><select className="select" value={issuedReportId} onChange={e=>setIssuedReportId(e.target.value)}><option value="">Select issued report</option>{eligibleReports.map(r=><option key={r.id} value={r.id}>{r.title} · v{r.version}</option>)}</select>{!eligibleReports.length&&<p className="small muted">No matching issued snapshot. Issue a report in Reports first.</p>}</div>}
        <div className="field">
          <label>Remarks {['reject','finalise'].includes(action) ? <span className="req">*</span> : ''}</label>
          <textarea className="textarea wide" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Recorded in the audit trail and sent with notifications" />
        </div>
      </Modal>

      {/* review reminder — remark + role-based recipients */}
      <CommsActionModal
        open={remindOpen} onClose={() => setRemindOpen(false)}
        kind="Reminder" onSend={sendReviewReminder}
        currentUser={currentUser} users={users || []}
        audit={audit}
        coordinatorId={coordinatorId || null}
        contextTitle={`${audit.code} · ${audit.title}`}
        contextSub={`Status: ${audit.status} — pending action`}
        initialGroups={audit.status === 'Completed' ? ['role:director'] : ['role:cao']}
      />
    </div>
  )
}

/* ======================================================================== */
/* Discussion                                                                */
/* ======================================================================== */
function DiscussionTab({ audit, mutate, currentUser, canPost }) {
  const [text, setText] = useState('')

  const post = async () => {
    if (!text.trim()) return
    const comment = {
      id: uid('cm'), userId: currentUser.id, userName: currentUser.name,
      text: text.trim(), timestamp: new Date().toISOString()
    }
    await mutate(
      latest=>({comments:[...(latest.comments||[]),comment]}),
      `Discussion: ${currentUser.name} commented on ${audit.code}`,
      'Commented on audit',
      { body: `${currentUser.name}: ${text.trim().slice(0, 80)}`, to: [] }
    )
    setText('')
  }

  return (
    <div className="card" style={{ maxHeight: 'calc(100vh - 230px)', display: 'flex', flexDirection: 'column' }}>
      <div className="card-head"><h3>Team Discussion</h3><span className="hint">{(audit.comments || []).length} messages · visible to the audit team</span></div>
      <div className="chat-body scroll-y">
        {(audit.comments || []).length === 0 && <Empty icon={<MessageSquare size={22} />} title="No messages yet" sub="Coordinate field work, share updates and flag blockers here." />}
        {(audit.comments || []).map((c) => {
          const mine = c.userId === currentUser.id
          return (
            <div key={c.id} className={`chat-msg ${mine ? 'mine' : ''}`}>
              <Avatar name={c.userName} color={(c.userId === currentUser.id) ? currentUser.avatarColor : undefined} />
              <div className="cm-body">
                {!mine && <div className="cm-sender">{c.userName}</div>}
                <div className="cm-text">{c.text}</div>
                <div className="cm-time">{fmtRelative(c.timestamp)}</div>
              </div>
            </div>
          )
        })}
      </div>
      {canPost && (
        <div className="chat-foot">
          <input
            className="input" style={{ flex: 1 }}
            placeholder="Write a message to the team…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && post()}
          />
          <button className="btn btn-primary" disabled={!text.trim()} onClick={post}>Send</button>
        </div>
      )}
    </div>
  )
}

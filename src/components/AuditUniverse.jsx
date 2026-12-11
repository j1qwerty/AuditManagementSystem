import { useState } from 'react'
import { useData } from '../context/DataContext'
import { uid } from '../lib/utils'
import {
  AUDIT_FREQUENCIES, CUSTOM_INTERVAL_UNITS, SIMPLE_AUDITEE_KINDS, SIMPLE_RISK_LEVELS,
  RETURN_FREQUENCIES, formatFrequency, validateSimpleAuditee, validateAuditTemplate, riskScoreForLevel
} from '../lib/auditTemplateRules.js'
import { AUDIT_MODES } from '../lib/tenderRules.js'
import { Badge, DataTable, Modal, StatCard, ConfirmDialog, UserPicker, TypeBadge } from './ui'
import { Plus, Edit3, Trash2, CalendarPlus, FileStack, Building2, Repeat, X } from 'lucide-react'

const AUDIT_TYPES = ['Financial', 'Performance', 'Compliance', 'IT', 'Forensic']

const emptyAuditee = (departments) => ({
  id: null,
  name: '',
  kind: 'Office',
  departmentId: departments[0]?.id || '',
  unitId: '',
  district: departments[0]?.city || 'Lucknow',
  contactPerson: departments[0]?.headName || '',
  riskCategory: 'Medium',
  defaultFrequency: 'Yearly',
  customInterval: { every: 2, unit: 'years' },
  notes: ''
})

const emptyTemplate = (departments, auditee = null) => {
  const deptId = auditee?.departmentId || departments[0]?.id || ''
  return {
    id: null,
    name: auditee ? `${auditee.name} Audit Template` : '',
    defaultTitle: auditee ? `Audit of ${auditee.name}` : '',
    auditeeId: auditee?.id || '',
    departmentId: deptId,
    unitId: auditee?.unitId || '',
    type: 'Financial',
    auditMode: 'Standard',
    priority: auditee?.riskCategory === 'Critical' ? 'Critical' : auditee?.riskCategory === 'High' ? 'High' : 'Medium',
    riskScore: riskScoreForLevel(auditee?.riskCategory || 'Medium'),
    leadAuditorId: '',
    teamIds: [],
    frequency: auditee?.defaultFrequency || 'Yearly',
    customInterval: auditee?.customInterval || { every: 2, unit: 'years' },
    periodicReturn: {
      enabled: false,
      frequency: 'Quarterly',
      customInterval: { every: 6, unit: 'months' },
      title: '',
      notes: ''
    },
    objectives: '',
    scope: ''
  }
}

export default function AuditUniverse({ onPlanFromTemplate, onPlanFromAuditee }) {
  const { data, can, guardedRecord, toast } = useData()
  const [section, setSection] = useState('templates')
  const [auditeeForm, setAuditeeForm] = useState(null)
  const [templateForm, setTemplateForm] = useState(null)
  const [deleteAuditee, setDeleteAuditee] = useState(null)
  const [deleteTemplate, setDeleteTemplate] = useState(null)
  const [busy, setBusy] = useState(false)

  const canManage = can('planning.manage') || can('audit.create')
  const auditees = data.auditees || []
  const templates = data.auditTemplates || []
  const deptName = (id) => data.departments.find((d) => d.id === id)?.name || '—'
  const userName = (id) => data.users.find((u) => u.id === id)?.name || '—'

  const saveAuditee = async () => {
    setBusy(true)
    try {
      const isEdit = !!auditeeForm.id
      const id = auditeeForm.id || uid('auditee')
      await guardedRecord(
        'auditees',
        id,
        ['departments', 'auditees'],
        (old, rows, write, actor) => validateSimpleAuditee(old, auditeeForm, rows, id, actor),
        {
          actions: ['planning.manage'],
          logAction: isEdit ? 'Updated auditee' : 'Added auditee',
          logDetail: auditeeForm.name
        }
      )
      setAuditeeForm(null)
      toast(isEdit ? 'Auditee updated' : 'Auditee added to universe')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const removeAuditee = async () => {
    setBusy(true)
    try {
      await guardedRecord(
        'auditees',
        deleteAuditee.id,
        ['auditees'],
        (old) => {
          if (!old) throw new Error('Auditee no longer exists.')
          return null
        },
        { actions: ['planning.manage'], logAction: 'Deleted auditee', logDetail: deleteAuditee.name }
      )
      setDeleteAuditee(null)
      toast('Auditee removed')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const saveTemplate = async () => {
    setBusy(true)
    try {
      const isEdit = !!templateForm.id
      const id = templateForm.id || uid('atpl')
      await guardedRecord(
        'auditTemplates',
        id,
        ['departments', 'auditees', 'auditTemplates', 'users'],
        (old, rows, write, actor) => validateAuditTemplate(old, templateForm, rows, id, actor),
        {
          actions: ['planning.manage'],
          logAction: isEdit ? 'Updated audit template' : 'Created audit template',
          logDetail: templateForm.name
        }
      )
      setTemplateForm(null)
      toast(isEdit ? 'Audit template updated' : 'Audit template created')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const removeTemplate = async () => {
    setBusy(true)
    try {
      await guardedRecord(
        'auditTemplates',
        deleteTemplate.id,
        ['auditTemplates'],
        (old) => {
          if (!old) throw new Error('Audit template no longer exists.')
          return null
        },
        { actions: ['planning.manage'], logAction: 'Deleted audit template', logDetail: deleteTemplate.name }
      )
      setDeleteTemplate(null)
      toast('Audit template deleted')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="grid grid-4 mb-3">
        <StatCard
          label="Audit Templates"
          icon={<FileStack size={15} />}
          value={templates.length}
          strip="#8b53ac"
          foot="Reusable plans (no dates/budget)"
          onClick={() => setSection('templates')}
        />
        <StatCard
          label="Auditees (Universe)"
          icon={<Building2 size={15} />}
          value={auditees.length}
          strip="#0488fb"
          foot="Registered offices & schemes"
          onClick={() => setSection('auditees')}
        />
        <StatCard
          label="Recurring Templates"
          icon={<Repeat size={15} />}
          value={templates.filter((t) => t.frequency && t.frequency !== 'One-time').length}
          strip="#0f9d6e"
          foot="Monthly, quarterly, yearly or custom"
        />
        <StatCard
          label="With Periodic Returns"
          icon={<CalendarPlus size={15} />}
          value={templates.filter((t) => t.periodicReturn?.enabled).length}
          strip="#d97706"
          foot="Auto-register returns on plan"
        />
      </div>

      <div className="flex-between wrap mb-3" style={{ gap: 10 }}>
        <div className="action-row">
          <button
            className={`btn btn-sm ${section === 'templates' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSection('templates')}
          >
            <FileStack size={14} /> Audit Templates ({templates.length})
          </button>
          <button
            className={`btn btn-sm ${section === 'auditees' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSection('auditees')}
          >
            <Building2 size={14} /> Auditees ({auditees.length})
          </button>
        </div>

        {canManage && (
          <div className="action-row">
            <button className="btn btn-secondary btn-sm" onClick={() => setAuditeeForm(emptyAuditee(data.departments))}>
              <Plus size={14} /> Add Auditee
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => setTemplateForm(emptyTemplate(data.departments))}>
              <Plus size={14} /> New Audit Template
            </button>
          </div>
        )}
      </div>

      {section === 'templates' && (
        <div>
          <p className="small muted mb-2">
            Configure reusable audit blueprints linked to an auditee — everything except start date, duration, and budget. Click <b>Plan Audit</b> to schedule an audit with all fields pre-filled and editable.
          </p>
          <DataTable
            rows={templates}
            columns={[
              {
                key: 'name',
                label: 'Template',
                sortable: true,
                render: (t) => (
                  <div style={{ maxWidth: 270 }}>
                    <div className="cell-strong ellipsis" title={t.name}>{t.name}</div>
                    <div className="cell-sub ellipsis" title={t.defaultTitle}>{t.defaultTitle}</div>
                  </div>
                )
              },
              {
                key: 'auditeeName',
                label: 'Auditee & Department',
                sortable: true,
                sort: (t) => t.auditeeName || deptName(t.departmentId),
                render: (t) => (
                  <div>
                    <div className="small bold">{t.auditeeName || 'Department-wide'}</div>
                    <div className="cell-sub">{deptName(t.departmentId)}{t.officeName ? ` · ${t.officeName}` : ''}</div>
                  </div>
                )
              },
              { key: 'type', label: 'Type', sortable: true, render: (t) => <TypeBadge t={t.type} /> },
              {
                key: 'frequency',
                label: 'Frequency',
                sortable: true,
                render: (t) => <span className="small bold">{formatFrequency(t.frequency, t.customInterval)}</span>
              },
              {
                key: 'leadAuditorId',
                label: 'Team',
                render: (t) => (
                  <div className="small">
                    <div>{t.leadAuditorId ? userName(t.leadAuditorId) : <span className="muted">Unassigned</span>}</div>
                    {(t.teamIds || []).length > 0 && <div className="cell-sub">+{t.teamIds.length} member{t.teamIds.length === 1 ? '' : 's'}</div>}
                  </div>
                )
              },
              {
                key: 'periodicReturn',
                label: 'Periodic Return',
                render: (t) =>
                  t.periodicReturn?.enabled ? (
                    <Badge kind="Active">{formatFrequency(t.periodicReturn.frequency, t.periodicReturn.customInterval)}</Badge>
                  ) : (
                    <span className="small muted">None</span>
                  )
              },
              {
                key: '__actions',
                label: '',
                render: (t) => (
                  <div className="row-actions">
                    {canManage && onPlanFromTemplate && (
                      <button
                        className="btn btn-primary btn-sm"
                        title="Plan audit using this template"
                        onClick={() => onPlanFromTemplate(t)}
                      >
                        <CalendarPlus size={13} /> Plan Audit
                      </button>
                    )}
                    {canManage && (
                      <>
                        <button
                          className="btn-icon"
                          title="Edit template"
                          aria-label={`Edit ${t.name}`}
                          onClick={() =>
                            setTemplateForm({
                              ...emptyTemplate(data.departments),
                              ...t,
                              customInterval: t.customInterval || { every: 2, unit: 'years' },
                              periodicReturn: {
                                enabled: !!t.periodicReturn?.enabled,
                                frequency: t.periodicReturn?.frequency || 'Quarterly',
                                customInterval: t.periodicReturn?.customInterval || { every: 6, unit: 'months' },
                                title: t.periodicReturn?.title || '',
                                notes: t.periodicReturn?.notes || ''
                              }
                            })
                          }
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          className="btn-icon danger"
                          title="Delete template"
                          aria-label={`Delete ${t.name}`}
                          onClick={() => setDeleteTemplate(t)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                )
              }
            ]}
            searchKeys={['name', 'defaultTitle', 'auditeeName', 'type', (t) => deptName(t.departmentId)]}
            searchPlaceholder="Search audit templates…"
            csvName="audit-templates"
            emptyTitle="No audit templates yet"
            emptySub="Create a template by picking an auditee, setting type, team, and frequency — then click Plan Audit whenever you need to schedule it."
          />
        </div>
      )}

      {section === 'auditees' && (
        <div>
          <p className="small muted mb-2">
            Keep a clean, practical directory of offices, schemes, treasuries, and institutions to audit. Selecting any auditee in a template or audit plan automatically fills its department, risk level, and default frequency.
          </p>
          <DataTable
            rows={auditees}
            columns={[
              {
                key: 'name',
                label: 'Auditee',
                sortable: true,
                render: (a) => (
                  <div>
                    <div className="cell-strong">{a.name}</div>
                    <div className="cell-sub">{a.kind || 'Office'}{a.district ? ` · ${a.district}` : ''}</div>
                  </div>
                )
              },
              {
                key: 'departmentId',
                label: 'Department',
                sortable: true,
                sort: (a) => deptName(a.departmentId),
                render: (a) => (
                  <div>
                    <div className="small">{deptName(a.departmentId)}</div>
                    {a.officeName && <div className="cell-sub">{a.officeName}</div>}
                  </div>
                )
              },
              {
                key: 'contactPerson',
                label: 'Contact / Head',
                render: (a) => <span className="small">{a.contactPerson || '—'}</span>
              },
              {
                key: 'riskCategory',
                label: 'Risk',
                sortable: true,
                render: (a) => <Badge kind={a.riskCategory || 'Medium'}>{a.riskCategory || 'Medium'}</Badge>
              },
              {
                key: 'defaultFrequency',
                label: 'Default Cycle',
                render: (a) => (
                  <span className="small bold">
                    {a.defaultFrequency ? formatFrequency(a.defaultFrequency, a.customInterval) : a.cycle || 'Yearly'}
                  </span>
                )
              },
              {
                key: '__actions',
                label: '',
                render: (a) => (
                  <div className="row-actions">
                    {canManage && (
                      <button
                        className="btn btn-secondary btn-sm"
                        title="Create audit template from this auditee"
                        onClick={() => {
                          setTemplateForm(emptyTemplate(data.departments, a))
                        }}
                      >
                        <FileStack size={13} /> Template
                      </button>
                    )}
                    {canManage && onPlanFromAuditee && (
                      <button
                        className="btn btn-primary btn-sm"
                        title="Plan audit for this auditee"
                        onClick={() => onPlanFromAuditee(a)}
                      >
                        <CalendarPlus size={13} /> Plan
                      </button>
                    )}
                    {canManage && (
                      <>
                        <button
                          className="btn-icon"
                          title="Edit auditee"
                          aria-label={`Edit ${a.name}`}
                          onClick={() =>
                            setAuditeeForm({
                              ...emptyAuditee(data.departments),
                              ...a,
                              defaultFrequency: a.defaultFrequency || 'Yearly',
                              customInterval: a.customInterval || { every: 2, unit: 'years' }
                            })
                          }
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          className="btn-icon danger"
                          title="Delete auditee"
                          aria-label={`Delete ${a.name}`}
                          onClick={() => setDeleteAuditee(a)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                )
              }
            ]}
            searchKeys={['name', 'kind', 'district', 'contactPerson', 'officeName', (a) => deptName(a.departmentId)]}
            searchPlaceholder="Search auditees…"
            csvName="audit-universe"
            emptyTitle="No auditees added yet"
            emptySub="Add the offices, schemes, or treasuries you audit regularly."
          />
        </div>
      )}

      {auditeeForm && (
        <AuditeeModal
          form={auditeeForm}
          setForm={setAuditeeForm}
          departments={data.departments}
          busy={busy}
          onClose={() => !busy && setAuditeeForm(null)}
          onSave={saveAuditee}
        />
      )}

      {templateForm && (
        <TemplateFormModal
          form={templateForm}
          setForm={setTemplateForm}
          data={data}
          busy={busy}
          onClose={() => !busy && setTemplateForm(null)}
          onSave={saveTemplate}
        />
      )}

      <ConfirmDialog
        open={!!deleteAuditee}
        onClose={() => setDeleteAuditee(null)}
        title="Delete auditee?"
        danger
        confirmLabel="Delete"
        message={`Remove "${deleteAuditee?.name || ''}" from the Audit Universe?`}
        onConfirm={removeAuditee}
      />

      <ConfirmDialog
        open={!!deleteTemplate}
        onClose={() => setDeleteTemplate(null)}
        title="Delete audit template?"
        danger
        confirmLabel="Delete"
        message={`Delete the template "${deleteTemplate?.name || ''}"? Audits already planned from it will not be affected.`}
        onConfirm={removeTemplate}
      />
    </div>
  )
}

function AuditeeModal({ form, setForm, departments, busy, onClose, onSave }) {
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const dept = departments.find((d) => d.id === form.departmentId)
  const units = (dept?.units || []).filter((u) => (u.status || 'Active') === 'Active')

  return (
    <Modal
      open
      onClose={onClose}
      title={form.id ? 'Edit Auditee' : 'Add Auditee to Universe'}
      sub="Capture only essential details used for templates and planning"
      size="md"
      footer={
        <>
          <button className="btn btn-secondary" disabled={busy} onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy || !form.name.trim() || !form.departmentId} onClick={onSave}>
            {busy ? 'Saving…' : form.id ? 'Save Changes' : 'Add Auditee'}
          </button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field span-all">
          <label>Auditee Name <span className="req">*</span></label>
          <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. CMO Office & District Hospitals" />
        </div>
        <div className="field">
          <label>Department <span className="req">*</span></label>
          <select
            className="select"
            value={form.departmentId}
            onChange={(e) => {
              const d = departments.find((x) => x.id === e.target.value)
              setForm((f) => ({
                ...f,
                departmentId: e.target.value,
                unitId: '',
                district: d?.city || f.district,
                contactPerson: d?.headName || f.contactPerson
              }))
            }}
          >
            {departments.filter((d) => d.status !== 'Inactive').map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Office / Unit (optional)</label>
          <select
            className="select"
            value={form.unitId}
            onChange={(e) => {
              const u = units.find((x) => x.id === e.target.value)
              setForm((f) => ({
                ...f,
                unitId: e.target.value,
                district: u?.district || f.district,
                contactPerson: u?.head || f.contactPerson
              }))
            }}
          >
            <option value="">Department-wide</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>{u.name}{u.district ? ` · ${u.district}` : ''}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Category</label>
          <select className="select" value={form.kind} onChange={(e) => set('kind', e.target.value)}>
            {SIMPLE_AUDITEE_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </div>
        <div className="field">
          <label>District / Location</label>
          <input className="input" value={form.district} onChange={(e) => set('district', e.target.value)} placeholder="e.g. Lucknow" />
        </div>
        <div className="field">
          <label>Contact Person / Head</label>
          <input className="input" value={form.contactPerson} onChange={(e) => set('contactPerson', e.target.value)} placeholder="Officer name" />
        </div>
        <div className="field">
          <label>Risk Level</label>
          <select className="select" value={form.riskCategory} onChange={(e) => set('riskCategory', e.target.value)}>
            {SIMPLE_RISK_LEVELS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Default Audit Frequency</label>
          <select className="select" value={form.defaultFrequency} onChange={(e) => set('defaultFrequency', e.target.value)}>
            {AUDIT_FREQUENCIES.map((freq) => <option key={freq} value={freq}>{freq}</option>)}
          </select>
        </div>
        {form.defaultFrequency === 'Custom' && (
          <div className="field">
            <label>Custom Interval</label>
            <div className="flex" style={{ gap: 8 }}>
              <input
                type="number"
                min="1"
                max="50"
                className="input"
                style={{ width: 84 }}
                value={form.customInterval?.every || 2}
                onChange={(e) => set('customInterval', { ...(form.customInterval || { unit: 'years' }), every: Number(e.target.value) })}
              />
              <select
                className="select"
                value={form.customInterval?.unit || 'years'}
                onChange={(e) => set('customInterval', { ...(form.customInterval || { every: 2 }), unit: e.target.value })}
              >
                {CUSTOM_INTERVAL_UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
              </select>
            </div>
          </div>
        )}
        <div className="field span-all">
          <label>Notes (optional)</label>
          <textarea className="textarea" rows={2} value={form.notes || ''} onChange={(e) => set('notes', e.target.value)} placeholder="Key schemes, coverage focus, or remarks…" />
        </div>
      </div>
    </Modal>
  )
}

function TemplateFormModal({ form, setForm, data, busy, onClose, onSave }) {
  const [showTeamPicker, setShowTeamPicker] = useState(false)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const setReturn = (patch) => setForm((f) => ({ ...f, periodicReturn: { ...(f.periodicReturn || {}), ...patch } }))

  const seniors = data.users.filter((u) => ['senior', 'cao'].includes(u.role) && u.status === 'Active')
  const dept = data.departments.find((d) => d.id === form.departmentId)
  const units = (dept?.units || []).filter((u) => (u.status || 'Active') === 'Active')

  const selectAuditee = (auditeeId) => {
    const a = (data.auditees || []).find((x) => x.id === auditeeId)
    if (!a) {
      set('auditeeId', '')
      return
    }
    setForm((f) => ({
      ...f,
      auditeeId: a.id,
      departmentId: a.departmentId,
      unitId: a.unitId || '',
      priority: a.riskCategory === 'Critical' ? 'Critical' : a.riskCategory === 'High' ? 'High' : f.priority,
      riskScore: riskScoreForLevel(a.riskCategory),
      frequency: a.defaultFrequency || f.frequency,
      customInterval: a.customInterval || f.customInterval,
      name: f.name || `${a.name} Audit Template`,
      defaultTitle: f.defaultTitle || `${f.type} Audit of ${a.name}`
    }))
  }

  const loadTeam = (teamId) => {
    const team = data.teams.find((t) => t.id === teamId)
    if (!team) return
    setForm((f) => ({ ...f, leadAuditorId: team.leadId, teamIds: team.memberIds }))
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={form.id ? 'Edit Audit Template' : 'New Audit Template'}
      sub="Pre-configure auditee, team, frequency, and scope — dates and budget are entered when planning"
      size="lg"
      footer={
        <>
          <button className="btn btn-secondary" disabled={busy} onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy || !form.name.trim() || !form.departmentId} onClick={onSave}>
            {busy ? 'Saving…' : form.id ? 'Save Template' : 'Create Template'}
          </button>
        </>
      }
    >
      <div className="callout info mb-3">
        <b>Reusable audit blueprint</b> — Select an auditee to auto-fill department, risk, and cycle. Start date, duration, and budget are intentionally left for the <b>Plan Audit</b> step.
      </div>
      <div className="form-grid">
        <div className="field span-all">
          <label>Select Auditee (auto-fills details)</label>
          <select className="select" value={form.auditeeId || ''} onChange={(e) => selectAuditee(e.target.value)}>
            <option value="">Choose an auditee from Audit Universe (optional)…</option>
            {(data.auditees || []).map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} · {data.departments.find((d) => d.id === a.departmentId)?.name || ''} ({a.riskCategory || 'Medium'})
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Template Name <span className="req">*</span></label>
          <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Annual Health Expenditure Audit" />
        </div>
        <div className="field">
          <label>Default Audit Title</label>
          <input className="input" value={form.defaultTitle} onChange={(e) => set('defaultTitle', e.target.value)} placeholder="Default title when planning" />
        </div>
        <div className="field">
          <label>Department <span className="req">*</span></label>
          <select className="select" value={form.departmentId} onChange={(e) => setForm((f) => ({ ...f, departmentId: e.target.value, unitId: '' }))}>
            {data.departments.filter((d) => d.status !== 'Inactive').map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Office / Unit (optional)</label>
          <select className="select" value={form.unitId || ''} onChange={(e) => set('unitId', e.target.value)}>
            <option value="">Department-wide</option>
            {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Audit Type</label>
          <select className="select" value={form.type} onChange={(e) => set('type', e.target.value)}>
            {AUDIT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Audit Method</label>
          <select className="select" value={form.auditMode || ''} onChange={(e) => set('auditMode', e.target.value)}>
            <option value="">Not specified</option>
            {AUDIT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Priority</label>
          <select className="select" value={form.priority} onChange={(e) => set('priority', e.target.value)}>
            {['Low', 'Medium', 'High', 'Critical'].map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Default Risk Score (0–100)</label>
          <input className="input" type="number" min="0" max="100" value={form.riskScore} onChange={(e) => set('riskScore', e.target.value)} />
        </div>
        <div className="field">
          <label>Audit Frequency</label>
          <select className="select" value={form.frequency} onChange={(e) => set('frequency', e.target.value)}>
            {AUDIT_FREQUENCIES.map((freq) => <option key={freq} value={freq}>{freq}</option>)}
          </select>
        </div>
        {form.frequency === 'Custom' && (
          <div className="field">
            <label>Repeat Every</label>
            <div className="flex" style={{ gap: 8 }}>
              <input
                type="number"
                min="1"
                max="50"
                className="input"
                style={{ width: 84 }}
                value={form.customInterval?.every || 2}
                onChange={(e) => set('customInterval', { ...(form.customInterval || { unit: 'years' }), every: Number(e.target.value) })}
              />
              <select
                className="select"
                value={form.customInterval?.unit || 'years'}
                onChange={(e) => set('customInterval', { ...(form.customInterval || { every: 2 }), unit: e.target.value })}
              >
                {CUSTOM_INTERVAL_UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
              </select>
            </div>
          </div>
        )}
        <div className="field">
          <label>Lead Auditor</label>
          <select className="select" value={form.leadAuditorId || ''} onChange={(e) => set('leadAuditorId', e.target.value)}>
            <option value="">Not assigned</option>
            {seniors.map((u) => <option key={u.id} value={u.id}>{u.name} — {u.designation}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Load from Saved Team</label>
          <select className="select" value="" onChange={(e) => loadTeam(e.target.value)}>
            <option value="">Choose a saved team…</option>
            {data.teams.filter((t) => t.status === 'Active').map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div className="field span-all">
          <label>Team Members ({(form.teamIds || []).length} selected)</label>
          <div className="flex wrap" style={{ gap: 6, marginBottom: 6 }}>
            {(form.teamIds || []).map((id) => {
              const u = data.users.find((x) => x.id === id)
              return (
                <span key={id} className="chip active" onClick={() => set('teamIds', form.teamIds.filter((x) => x !== id))}>
                  {u ? u.name : id} <X size={12} />
                </span>
              )
            })}
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowTeamPicker(true)}>+ Choose members</button>
        </div>

        <div className="sub-item span-all">
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={!!form.periodicReturn?.enabled}
              onChange={(e) => setReturn({ enabled: e.target.checked })}
            />
            <span className="bold small">Require Periodic Return from Department</span>
          </label>
          {form.periodicReturn?.enabled && (
            <div className="form-grid mt-2">
              <div className="field">
                <label>Return Frequency</label>
                <select className="select" value={form.periodicReturn.frequency || 'Quarterly'} onChange={(e) => setReturn({ frequency: e.target.value })}>
                  {RETURN_FREQUENCIES.map((rf) => <option key={rf} value={rf}>{rf}</option>)}
                </select>
              </div>
              {form.periodicReturn.frequency === 'Custom' && (
                <div className="field">
                  <label>Custom Return Interval</label>
                  <div className="flex" style={{ gap: 8 }}>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      className="input"
                      style={{ width: 84 }}
                      value={form.periodicReturn.customInterval?.every || 6}
                      onChange={(e) => setReturn({ customInterval: { ...(form.periodicReturn.customInterval || { unit: 'months' }), every: Number(e.target.value) } })}
                    />
                    <select
                      className="select"
                      value={form.periodicReturn.customInterval?.unit || 'months'}
                      onChange={(e) => setReturn({ customInterval: { ...(form.periodicReturn.customInterval || { every: 6 }), unit: e.target.value } })}
                    >
                      {CUSTOM_INTERVAL_UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
                    </select>
                  </div>
                </div>
              )}
              <div className="field">
                <label>Return Title</label>
                <input className="input" value={form.periodicReturn.title || ''} onChange={(e) => setReturn({ title: e.target.value })} placeholder="e.g. Quarterly Compliance Return" />
              </div>
              <div className="field span-all">
                <label>Return Instructions (optional)</label>
                <input className="input" value={form.periodicReturn.notes || ''} onChange={(e) => setReturn({ notes: e.target.value })} placeholder="What the department must report periodically…" />
              </div>
            </div>
          )}
        </div>

        <div className="field span-all">
          <label>Objectives</label>
          <textarea className="textarea" rows={2} value={form.objectives} onChange={(e) => set('objectives', e.target.value)} placeholder="Standard audit objectives…" />
        </div>
        <div className="field span-all">
          <label>Scope</label>
          <textarea className="textarea" rows={2} value={form.scope} onChange={(e) => set('scope', e.target.value)} placeholder="Records, sampling approach, and coverage…" />
        </div>
      </div>

      <UserPicker
        open={showTeamPicker}
        onClose={() => setShowTeamPicker(false)}
        users={data.users.filter((u) => ['senior', 'junior', 'coordinator'].includes(u.role) && u.status === 'Active' && u.id !== form.leadAuditorId)}
        multi
        initialSelected={form.teamIds || []}
        title="Add team members"
        onDone={(ids) => set('teamIds', ids)}
      />
    </Modal>
  )
}

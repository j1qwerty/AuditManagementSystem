import { affectedAudits, transferPosting } from '../lib/postingRules.js'
import { useState } from 'react'
import { useData } from '../context/DataContext'
import { Modal, Badge, SectionTitle } from './ui'
import { uid, fmtDate } from '../lib/utils'
import { APPOINTMENT_ROLES, APPOINTMENT_SIDES, SCOPE_KINDS, appointmentActive, changeAppointments, indiaDay } from '../lib/appointmentRules.js'
import { UP_DISTRICT_RECORDS } from '../lib/upDirectory.js'
import { ACTIONS, ROLES, effectiveActions, canAction } from '../lib/permissions.js'
import { ArrowRight } from 'lucide-react'

const initial = () => ({
  roleKey: 'senior',
  scopeKind: 'department',
  scopeId: '',
  departmentId: '',
  sourceOrderRef: '',
  startDate: indiaDay(),
  endDate: '',
  actions: []
})

export default function AppointmentEditor({ userId, onClose }) {
  const { data, currentUser, guardedRecord, toast } = useData()
  const user = data.users.find((u) => u.id === userId)
  const [form, setForm] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [reason, setReason] = useState('')
  const [revoke, setRevoke] = useState(null)
  const [review, setReview] = useState(false)
  const [transfer, setTransfer] = useState(false)
  const [posting, setPosting] = useState({ departmentId: '', officeId: '', designation: '', replacementId: '', reason: '' })

  if (!user) return null

  const affected = affectedAudits(data.audits, user.id)
  const options = effectiveActions(form.roleKey, data.rolePermissions).filter((a) => !['user.manage', 'settings.manage'].includes(a))
  const scopes =
    form.scopeKind === 'state'
      ? [['UP', 'Entire Uttar Pradesh']]
      : form.scopeKind === 'department'
      ? data.departments.filter((d) => d.status !== 'Inactive').map((d) => [d.id, d.name])
      : form.scopeKind === 'district'
      ? UP_DISTRICT_RECORDS.map((d) => [d.id, d.name])
      : form.scopeKind === 'division'
      ? [...new Map(UP_DISTRICT_RECORDS.map((d) => [d.divisionId, d.division]))]
      : form.scopeKind === 'office'
      ? data.departments.flatMap((d) => (d.units || []).filter((u) => u.status !== 'Inactive').map((u) => [u.id, d.name + ' / ' + u.name + ' / ' + (u.district || 'No district')]))
      : data.audits.map((a) => [a.id, a.code + ' ' + a.title])

  const save = async (command) => {
    if (busy) return
    setBusy(true)
    try {
      await guardedRecord(
        'users',
        user.id,
        ['rolePermissions', 'departments', 'audits'],
        (old, rows, write) => {
          const actor = rows.users.find((u) => u.id === currentUser.id)
          if (actor?.role !== 'admin' || !canAction(actor, 'user.manage', rows.rolePermissions)) {
            throw Error('Administrator access required.')
          }
          if (command.action === 'transfer') {
            const result = transferPosting(
              old,
              { ...command, revision: user.appointmentRevision || 0 },
              effectiveActions(command.form?.roleKey, rows.rolePermissions),
              rows,
              actor
            )
            result.audits.forEach((a) => write('audits', a))
            return result.user
          }
          return changeAppointments(
            old,
            { ...command, revision: user.appointmentRevision || 0 },
            effectiveActions(command.form?.roleKey, rows.rolePermissions),
            rows
          )
        },
        {
          logAction: 'Appointment ' + command.action,
          logDetail: user.name,
          logRemarks: command.reason || command.form?.sourceOrderRef,
          refreshStores: command.action === 'transfer' ? ['audits'] : []
        }
      )
      setReview(false)
      setRevoke(null)
      setReason('')
      setForm(initial())
      setTransfer(false)
      toast('Appointment updated')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const patch = (k, v) => {
    setReview(false)
    setForm((f) => ({
      ...f,
      [k]: v,
      ...(k === 'roleKey' ? { actions: [] } : k === 'scopeKind' ? { scopeId: '' } : {})
    }))
  }

  return (
    <Modal
      open
      size="lg"
      title={'Appointments: ' + user.name}
      onClose={() => !busy && onClose()}
      footer={<button className="btn btn-secondary" onClick={onClose} disabled={busy}>Close</button>}
    >
      <p className="small muted mb-3">
        {user.appointmentMode === 'Reviewed'
          ? 'Reviewed access; only the selected current appointment grants business actions.'
          : 'Legacy compatibility role: ' + (ROLES[user.role]?.label || user.role) + '. Adding a reviewed appointment replaces legacy grants. No designation grants access.'}
      </p>

      {(user.appointments || []).length > 0 && (
        <div className="sub-item-list mb-3">
          {(user.appointments || []).map((a) => (
            <div key={a.id} className="sub-item">
              <div className="flex-between wrap" style={{ gap: 8 }}>
                <b className="small">{ROLES[a.roleKey]?.label} · {a.scopeKind}: {a.scopeId}</b>
                <Badge kind={appointmentActive(a) ? 'Active' : 'Inactive'}>
                  {a.status === 'Revoked' ? 'Revoked' : appointmentActive(a) ? 'Current' : 'Not current'}
                </Badge>
              </div>
              <p className="small muted mt-1 mb-1">
                <span className="mono">{a.sourceOrderRef}</span> · {fmtDate(a.startDate)} to {a.endDate ? fmtDate(a.endDate) : 'Open end'} · {a.actions.length} actions
              </p>
              <div className="flex-between wrap" style={{ gap: 8 }}>
                {user.activeAppointmentId === a.id ? <span className="badge info">Selected appointment</span> : <span />}
                {a.status === 'Active' && (
                  <button className="btn btn-secondary btn-sm" onClick={() => setRevoke(a.id)}>Revoke</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {revoke && (
        <div className="sub-item mb-3">
          <div className="field">
            <label htmlFor="appointment-reason">Revocation reason</label>
            <textarea id="appointment-reason" className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          <div className="action-row mt-2">
            <button className="btn btn-secondary btn-sm" onClick={() => setRevoke(null)}>Cancel</button>
            <button className="btn btn-danger btn-sm" disabled={busy || !reason.trim()} onClick={() => save({ action: 'revoke', id: revoke, reason })}>
              Confirm revocation
            </button>
          </div>
        </div>
      )}

      <SectionTitle>Posting history</SectionTitle>
      {(user.postingHistory || []).length === 0 ? (
        <p className="small muted mb-2">No posting transfers recorded.</p>
      ) : (
        <div className="sub-item-list mb-3">
          {(user.postingHistory || []).map((p) => (
            <div className="sub-item" key={p.id}>
              <div className="bold small flex" style={{ gap: 6 }}>
                <span>{p.fromDistrict || 'Unrecorded'}</span>
                <ArrowRight size={13} color="var(--muted)" />
                <span>{p.district}</span>
              </div>
              <p className="small muted mt-1 mb-0">
                {fmtDate(p.effectiveDate)} · <span className="mono">{p.sourceOrderRef}</span> · {p.reason} · {p.auditIds.length} handovers
              </p>
            </div>
          ))}
        </div>
      )}

      <label className="checkbox-row mb-2">
        <input type="checkbox" checked={transfer} onChange={(e) => { setTransfer(e.target.checked); setReview(false) }} />
        Record an effective-day posting transfer (local mirror)
      </label>

      {transfer && (
        <div className="sub-item mb-3">
          <div className="form-grid">
            <div className="field">
              <label>Posting department</label>
              <select className="select" value={posting.departmentId} onChange={(e) => setPosting((p) => ({ ...p, departmentId: e.target.value, officeId: '' }))}>
                <option value="">Select</option>
                {data.departments.filter((d) => d.status !== 'Inactive').map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Posting office</label>
              <select className="select" value={posting.officeId} onChange={(e) => setPosting((p) => ({ ...p, officeId: e.target.value }))}>
                <option value="">Select</option>
                {(data.departments.find((d) => d.id === posting.departmentId)?.units || []).filter((u) => u.status !== 'Inactive').map((u) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Designation</label>
              <input className="input" value={posting.designation} onChange={(e) => setPosting((p) => ({ ...p, designation: e.target.value }))} />
            </div>
            <div className="field">
              <label>Handover reason</label>
              <input className="input" value={posting.reason} onChange={(e) => setPosting((p) => ({ ...p, reason: e.target.value }))} />
            </div>
            <div className="field span-all">
              <b className="small">{affected.length} open assignments to hand over</b>
              {affected.map((a) => <p key={a.id} className="small muted mb-0">{a.code} · {a.title}</p>)}
              {affected.length > 0 && (
                <div className="field mt-2">
                  <label>Replacement auditor for all listed assignments</label>
                  <select className="select" value={posting.replacementId} onChange={(e) => setPosting((p) => ({ ...p, replacementId: e.target.value }))}>
                    <option value="">Select</option>
                    {data.users.filter((u) => u.id !== user.id && u.status === 'Active' && ['senior', 'cao', 'junior'].includes(u.role)).map((u) => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <SectionTitle>Add reviewed appointment</SectionTitle>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="appointment-role">Functional role</label>
          <select id="appointment-role" className="select" value={form.roleKey} onChange={(e) => patch('roleKey', e.target.value)}>
            {APPOINTMENT_ROLES.map((k) => <option key={k} value={k}>{ROLES[k].label} ({APPOINTMENT_SIDES[k]})</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="appointment-order">Order / reference</label>
          <input id="appointment-order" className="input" value={form.sourceOrderRef} onChange={(e) => patch('sourceOrderRef', e.target.value)} />
        </div>
        {['startDate', 'endDate'].map((k) => (
          <div className="field" key={k}>
            <label htmlFor={'appointment-' + k}>{k === 'startDate' ? 'Effective from' : 'Effective through (optional)'}</label>
            <input id={'appointment-' + k} type="date" className="input" value={form[k]} onChange={(e) => patch(k, e.target.value)} />
          </div>
        ))}
        <div className="field">
          <label htmlFor="appointment-scope">Scope kind</label>
          <select id="appointment-scope" className="select" value={form.scopeKind} onChange={(e) => patch('scopeKind', e.target.value)}>
            {SCOPE_KINDS.map((k) => <option key={k}>{k}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="appointment-target">Scope target</label>
          <select id="appointment-target" className="select" value={form.scopeId} onChange={(e) => patch('scopeId', e.target.value)}>
            <option value="">Choose target</option>
            {scopes.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </div>
        <div className="field span-all">
          <label htmlFor="appointment-department">Department intersection (optional)</label>
          <select id="appointment-department" className="select" value={form.departmentId} onChange={(e) => patch('departmentId', e.target.value)}>
            <option value="">None</option>
            {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
      </div>

      <SectionTitle>Explicit action grants</SectionTitle>
      <div className="grid grid-2" style={{ gap: 6 }}>
        {options.map((k) => (
          <label className="checkbox-row small" key={k}>
            <input
              type="checkbox"
              checked={form.actions.includes(k)}
              onChange={(e) => patch('actions', e.target.checked ? [...form.actions, k] : form.actions.filter((a) => a !== k))}
            />
            {ACTIONS[k].label}
          </label>
        ))}
      </div>

      {review ? (
        <div className="callout info mt-3">
          <b className="small">Review: {ROLES[form.roleKey].label}, {form.scopeKind}: {form.scopeId}, {form.actions.length} actions</b>
          <p className="small mt-1 mb-2">
            Local prototype approval only. Actual government delegation must be confirmed. This replaces legacy access.{' '}
            {transfer && 'The transfer revokes prior grants and hands over the listed unfinished assignments.'}
          </p>
          <button
            className="btn btn-primary"
            disabled={busy}
            onClick={() =>
              save({
                action: transfer ? 'transfer' : 'add',
                form: { ...form, id: uid('appointment') },
                postingDepartmentId: posting.departmentId,
                postingOfficeId: posting.officeId,
                designation: posting.designation,
                reason: posting.reason,
                replacementId: posting.replacementId,
                expectedAuditIds: affected.map((a) => a.id)
              })
            }
          >
            Confirm appointment
          </button>
        </div>
      ) : (
        <button
          className="btn btn-primary mt-3"
          disabled={!form.sourceOrderRef.trim() || !form.scopeId || !form.actions.length || busy}
          onClick={() => setReview(true)}
        >
          Review appointment
        </button>
      )}
    </Modal>
  )
}

import { cloneElement, useState } from 'react'
import { LayoutGrid, Rows3, List, Eye, Plus, Users, ShieldCheck, Building2, Edit3, Trash2 } from 'lucide-react'
import { useData } from '../context/DataContext'
import {
  PageHead, Empty, Modal, StatCard, KV, SectionTitle, Avatar, DataTable, ViewSwitch, ConfirmDialog, useLocalState
} from '../components/ui'
import { uid, fmtDate } from '../lib/utils'
import { indiaDay } from '../lib/appointmentRules.js'
import {
  COMMITTEE_KINDS, CADENCES, committeeMemberEligible, canConstitute,
  committeePolicyReady, constituteCommittee, updateCommittee, deleteCommittee
} from '../lib/committeeRules.js'

const stores = ['committees', 'departments', 'users', 'rolePermissions']

const initial = () => ({
  id: null,
  name: '',
  kind: 'ordinary',
  departmentId: '',
  orderRef: '',
  startDate: indiaDay(),
  endDate: '',
  cadence: 'Monthly',
  policyRef: '',
  quorum: '',
  recusalPolicy: '',
  votingPolicy: '',
  members: []
})

function Field({ label, children, spanAll }) {
  return (
    <label className={`field ${spanAll ? 'span-all' : ''}`}>
      <span>{label}</span>
      {cloneElement(children, { 'aria-label': label })}
    </label>
  )
}

function Input({ value, onChange, type = 'text', ...props }) {
  return <input {...props} className="input" type={type} value={value} onChange={(e) => onChange(e.target.value)} />
}

export default function Committees() {
  const { data, currentUser, guardedRecord, toast } = useData()
  const [form, setForm] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [busy, setBusy] = useState(false)
  const [kind, setKind] = useState('all')
  const [q, setQ] = useState('')
  const [detailId, setDetailId] = useState(null)
  const [view, setView] = useLocalState('ams_committees_view', 'cards')

  const canManage = canConstitute(currentUser, data)
  const detail = data.committees.find((x) => x.id === detailId)

  const filtered = data.committees.filter(
    (c) =>
      (kind === 'all' || c.kind === kind) &&
      (!q.trim() ||
        [c.name, c.orderRef, COMMITTEE_KINDS[c.kind], data.departments.find((d) => d.id === c.departmentId)?.name].some(
          (v) => String(v || '').toLowerCase().includes(q.trim().toLowerCase())
        ))
  )

  const openEdit = (c) => {
    setForm({
      id: c.id,
      name: c.name || '',
      kind: c.kind || 'ordinary',
      departmentId: c.departmentId || '',
      orderRef: c.orderRef || '',
      startDate: c.startDate || indiaDay(),
      endDate: c.endDate || '',
      cadence: c.cadence || 'Monthly',
      policyRef: c.policyRef || '',
      quorum: c.quorum ?? '',
      recusalPolicy: c.recusalPolicy || '',
      votingPolicy: c.votingPolicy || '',
      members: (c.members || []).map((m) => ({
        userId: m.userId,
        appointmentId: m.appointmentId,
        seat: m.seat,
        alternateFor: m.alternateFor || null,
        label: data.users.find((u) => u.id === m.userId)?.name || m.name || m.userId
      }))
    })
  }

  const patch = (k, v) =>
    setForm((f) => ({
      ...f,
      [k]: v,
      ...(k === 'kind'
        ? {
            departmentId: '',
            members: [],
            cadence: v === 'ordinary' ? 'Monthly' : v === 'serious' ? 'Quarterly' : 'As approved'
          }
        : k === 'departmentId' || k === 'startDate'
          ? { members: [] }
          : {})
    }))

  const eligible = form
    ? data.users.flatMap((u) =>
        (u.appointments || [])
          .filter((a) =>
            committeeMemberEligible(
              { userId: u.id, appointmentId: a.id },
              form,
              data,
              Date.parse(form.startDate + 'T12:00:00+05:30')
            )
          )
          .map((a) => ({ userId: u.id, appointmentId: a.id, label: `${u.name} · ${a.sourceOrderRef}` }))
      )
    : []

  const run = async (fn, close, msg = 'Committee register updated') => {
    setBusy(true)
    try {
      await fn()
      close()
      toast(msg)
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const save = () =>
    run(
      () => {
        const isEdit = !!form.id
        const id = form.id || uid('committee')
        return guardedRecord(
          'committees',
          id,
          stores,
          (old, rows, write, actor) =>
            isEdit ? updateCommittee(old, form, rows, actor) : constituteCommittee({ ...form, id }, rows, actor),
          {
            logAction: isEdit ? 'Updated committee constitution' : 'Registered committee constitution',
            logDetail: form.name
          }
        )
      },
      () => setForm(null),
      form.id ? 'Committee constitution updated' : 'Committee constitution registered'
    )

  const confirmDelete = () =>
    run(
      () =>
        guardedRecord(
          'committees',
          deleteTarget.id,
          stores,
          (old, rows, write, actor) => deleteCommittee(old, rows, actor),
          {
            logAction: 'Deleted committee constitution',
            logDetail: deleteTarget.name
          }
        ),
      () => {
        if (detailId === deleteTarget.id) setDetailId(null)
        setDeleteTarget(null)
      },
      'Committee removed from register'
    )

  const deptOf = (c) =>
    data.departments.find((d) => d.id === c.departmentId)?.name || (c.kind === 'state' ? 'State Oversight' : c.departmentId)

  const seriousCount = data.committees.filter((c) => c.kind === 'serious').length
  const ordinaryCount = data.committees.filter((c) => c.kind === 'ordinary').length
  const readyCount = data.committees.filter((c) => committeePolicyReady(c)).length

  return (
    <div>
      <PageHead
        title="Audit Committees"
        sub="Statutory Part II(A), Part II(B), and State oversight committee constitutions"
        actions={
          <div className="action-row">
            <ViewSwitch
              value={view}
              onChange={setView}
              ariaLabel="Committees layout"
              options={[
                { value: 'cards', label: 'Compact card view', glyph: <LayoutGrid size={15} />, title: 'Compact card view' },
                { value: 'wide', label: 'Wide card view', glyph: <Rows3 size={15} />, title: 'Wide card view' },
                { value: 'table', label: 'Table view', glyph: <List size={15} />, title: 'Table view' }
              ]}
            />
            {canManage && (
              <button className="btn btn-primary" onClick={() => setForm(initial())}>
                <Plus size={15} /> Register committee
              </button>
            )}
          </div>
        }
      />

      <div className="grid grid-4 mb-3">
        <StatCard
          label="Total committees"
          icon={<Users size={15} />}
          value={data.committees.length}
          strip="#8b53ac"
          onClick={() => {
            setKind('all')
            setQ('')
          }}
        />
        <StatCard
          label="Part II(A) serious"
          icon={<Building2 size={15} />}
          value={seriousCount}
          strip="#e0364f"
          onClick={() => setKind('serious')}
        />
        <StatCard
          label="Part II(B) ordinary"
          icon={<Building2 size={15} />}
          value={ordinaryCount}
          strip="#0488fb"
          onClick={() => setKind('ordinary')}
        />
        <StatCard
          label="Policy recorded"
          icon={<ShieldCheck size={15} />}
          value={readyCount}
          strip="#0f9d6e"
          foot={`of ${data.committees.length} constitutions`}
        />
      </div>

      <div className="filter-panel">
        <div className="grid grid-2">
          <div className="field">
            <label>Search committees</label>
            <input
              className="input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Committee, department or government order…"
            />
          </div>
          <div className="field">
            <label>Committee type</label>
            <select className="select" value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="all">All committee types</option>
              {Object.entries(COMMITTEE_KINDS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex-between wrap mt-2">
          <span className="small muted">
            {filtered.length} matching committee{filtered.length === 1 ? '' : 's'}
            {canManage ? ' · Admin, Director & CAO can register, edit, or delete constitutions' : ' · Read-only registry'}
          </span>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setKind('all')
              setQ('')
            }}
          >
            Reset filters
          </button>
        </div>
      </div>

      {!data.committees.length && (
        <Empty
          title="No committees registered"
          sub="Registered departmental Part II(A)/II(B) and State oversight committee constitutions appear here."
        />
      )}
      {data.committees.length > 0 && !filtered.length && (
        <Empty title="No matching committees" sub="Clear the search or filters to see the register." />
      )}

      {/* Compact card grid */}
      {view === 'cards' && filtered.length > 0 && (
        <div className="committee-card-grid">
          {filtered.map((c) => {
            const policyReady = committeePolicyReady(c)
            return (
              <section key={c.id} className="card committee-card">
                <div className="committee-card-head">
                  <div className="committee-card-title">
                    <h3 title={c.name}>{c.name}</h3>
                    <span className="muted tiny">{COMMITTEE_KINDS[c.kind]}</span>
                  </div>
                  <span className={`badge ${policyReady ? 'success' : 'warning'}`}>
                    {policyReady ? 'Policy recorded' : 'Policy pending'}
                  </span>
                </div>
                <p className="small muted committee-card-sub">
                  {deptOf(c)} · <span className="mono">{c.orderRef}</span>
                </p>
                <div className="committee-card-meta">
                  <span className="committee-meta-item">
                    <span className="muted tiny">Cadence</span>
                    <b>{c.cadence}</b>
                  </span>
                  <span className="committee-meta-item">
                    <span className="muted tiny">Members</span>
                    <b className="num">{c.members.length}</b>
                  </span>
                  <span className="committee-meta-item">
                    <span className="muted tiny">Quorum</span>
                    <b className="num">{c.quorum ?? 'Pending'}</b>
                  </span>
                  <span className="committee-meta-item">
                    <span className="muted tiny">Effective</span>
                    <b>{fmtDate(c.startDate)}</b>
                  </span>
                </div>
                <div className="committee-card-members">
                  {c.members
                    .filter((m) => m.seat === 'chair' || m.seat === 'secretary')
                    .map((m) => {
                      const uName = data.users.find((u) => u.id === m.userId)?.name || m.name || m.userId
                      return (
                        <div className="flex" style={{ gap: 7, alignItems: 'center' }} key={m.userId}>
                          <Avatar name={uName} sm />
                          <div>
                            <div className="small bold">{uName}</div>
                            <span className="muted tiny">{m.seat === 'chair' ? 'Chair' : 'Secretary'}</span>
                          </div>
                        </div>
                      )
                    })}
                </div>
                <div className="committee-card-actions flex-between">
                  <button className="btn btn-secondary btn-sm" onClick={() => setDetailId(c.id)}>
                    View constitution
                  </button>
                  {canManage && (
                    <div className="row-actions">
                      <button
                        className="btn-icon"
                        title="Edit committee"
                        aria-label={`Edit ${c.name}`}
                        onClick={() => openEdit(c)}
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        className="btn-icon danger"
                        title="Delete committee"
                        aria-label={`Delete ${c.name}`}
                        onClick={() => setDeleteTarget(c)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </section>
            )
          })}
        </div>
      )}

      {/* Wide card view */}
      {view === 'wide' &&
        filtered.map((c) => {
          const policyReady = committeePolicyReady(c)
          return (
            <section key={c.id} className="card card-pad mb-3">
              <div className="flex-between wrap mb-1">
                <h3>{c.name}</h3>
                <div className="action-row">
                  <span className={`badge ${policyReady ? 'success' : 'warning'}`}>
                    {policyReady ? 'Policy recorded' : 'Decision policy pending'}
                  </span>
                  <button className="btn btn-secondary btn-sm" onClick={() => setDetailId(c.id)}>
                    View constitution
                  </button>
                  {canManage && (
                    <>
                      <button
                        className="btn-icon"
                        title="Edit committee"
                        aria-label={`Edit ${c.name}`}
                        onClick={() => openEdit(c)}
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        className="btn-icon danger"
                        title="Delete committee"
                        aria-label={`Delete ${c.name}`}
                        onClick={() => setDeleteTarget(c)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>
              <p className="small">
                {COMMITTEE_KINDS[c.kind]} · {deptOf(c)} · <span className="mono">{c.orderRef}</span>
              </p>
              <p className="small muted">
                {fmtDate(c.startDate)} to {c.endDate ? fmtDate(c.endDate) : 'Open end'} · {c.cadence} · Quorum:{' '}
                {c.quorum ?? 'Pending'} · Policy: {c.policyRef || 'Pending'}
              </p>
              <div className="committee-members">
                <span className="tag">{c.members.length} named members</span>
                {c.members
                  .filter((m) => m.seat === 'chair' || m.seat === 'secretary')
                  .map((m) => {
                    const uName = data.users.find((u) => u.id === m.userId)?.name || m.name || m.userId
                    return (
                      <div className="flex" style={{ gap: 7, alignItems: 'center' }} key={m.userId}>
                        <Avatar name={uName} sm />
                        <div>
                          <div className="small bold">{uName}</div>
                          <span className="muted tiny">{m.seat === 'chair' ? 'Chair' : 'Secretary'}</span>
                        </div>
                      </div>
                    )
                  })}
              </div>
            </section>
          )
        })}

      {/* Table view */}
      {view === 'table' && filtered.length > 0 && (
        <DataTable
          rows={filtered.map((c) => ({
            ...c,
            _members: c.members.length
          }))}
          columns={[
            {
              key: 'name',
              label: 'Committee',
              sortable: true,
              render: (c) => (
                <div style={{ maxWidth: 280 }}>
                  <div className="cell-strong ellipsis" title={c.name}>
                    {c.name}
                  </div>
                  <div className="cell-sub ellipsis mono">{c.orderRef}</div>
                </div>
              )
            },
            { key: 'kind', label: 'Type', sortable: true, render: (c) => <span className="tag">{COMMITTEE_KINDS[c.kind]}</span> },
            { key: 'departmentId', label: 'Department', sortable: true, sort: (c) => deptOf(c), render: (c) => <span className="small">{deptOf(c)}</span> },
            { key: 'cadence', label: 'Cadence', sortable: true, render: (c) => <span className="small">{c.cadence}</span> },
            { key: '_members', label: 'Members', num: true, sortable: true, render: (c) => c.members.length },
            { key: 'quorum', label: 'Quorum', num: true, render: (c) => c.quorum ?? '—' },
            {
              key: '_policy',
              label: 'Policy',
              sortable: true,
              sort: (c) => (committeePolicyReady(c) ? 1 : 0),
              render: (c) => (
                <span className={`badge ${committeePolicyReady(c) ? 'success' : 'warning'}`}>
                  {committeePolicyReady(c) ? 'Recorded' : 'Pending'}
                </span>
              )
            },
            {
              key: '__actions',
              label: '',
              render: (c) => (
                <div className="row-actions">
                  <button className="btn-icon" title="View constitution" aria-label="View constitution" onClick={() => setDetailId(c.id)}>
                    <Eye size={14} />
                  </button>
                  {canManage && (
                    <>
                      <button
                        className="btn-icon"
                        title="Edit committee"
                        aria-label={`Edit ${c.name}`}
                        onClick={() => openEdit(c)}
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        className="btn-icon danger"
                        title="Delete committee"
                        aria-label={`Delete ${c.name}`}
                        onClick={() => setDeleteTarget(c)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              )
            }
          ]}
          csvName="committees"
          searchKeys={['name', 'orderRef']}
          searchPlaceholder="Search committees…"
          emptyTitle="No committees"
        />
      )}

      {detail && (
        <Modal
          open
          size="lg"
          title="Committee constitution"
          sub={detail.name}
          onClose={() => setDetailId(null)}
          footer={
            <>
              {canManage && (
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    const target = detail
                    setDetailId(null)
                    openEdit(target)
                  }}
                >
                  <Edit3 size={14} /> Edit constitution
                </button>
              )}
              <button className="btn btn-secondary" onClick={() => setDetailId(null)}>
                Close
              </button>
            </>
          }
        >
          <div className="sub-item mb-3">
            <KV
              rows={[
                ['Committee type', COMMITTEE_KINDS[detail.kind]],
                ['Department', data.departments.find((d) => d.id === detail.departmentId)?.name || 'State oversight'],
                ['Constitution order', <span className="mono">{detail.orderRef}</span>],
                ['Effective from', fmtDate(detail.startDate)],
                ['Effective through', detail.endDate ? fmtDate(detail.endDate) : 'Open end'],
                ['Cadence', detail.cadence],
                ['Policy order', detail.policyRef || 'Pending'],
                ['Quorum', detail.quorum || 'Pending'],
                ['Recusal policy', detail.recusalPolicy || 'Pending'],
                ['Voting policy', detail.votingPolicy || 'Pending']
              ]}
            />
          </div>
          <SectionTitle>Named members and appointments</SectionTitle>
          <div className="table-wrap">
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Seat</th>
                    <th>Appointment</th>
                    <th>Alternate for</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.members.map((m) => (
                    <tr key={m.userId}>
                      <td className="cell-strong">
                        {data.users.find((u) => u.id === m.userId)?.name || m.name || m.userId}
                      </td>
                      <td>
                        <span className="tag">{m.seat}</span>
                      </td>
                      <td className="mono">{m.appointmentId}</td>
                      <td>
                        {m.alternateFor
                          ? data.users.find((u) => u.id === m.alternateFor)?.name || m.alternateFor
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Modal>
      )}

      {form && (
        <Modal
          open
          title={form.id ? 'Edit committee constitution' : 'Register committee constitution'}
          size="lg"
          onClose={() => !busy && setForm(null)}
          footer={
            <>
              <button className="btn btn-secondary" disabled={busy} onClick={() => setForm(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" disabled={busy} onClick={save}>
                {busy ? 'Saving…' : form.id ? 'Save changes' : 'Register constitution'}
              </button>
            </>
          }
        >
          <div className="form-grid mb-3">
            <Field label="Committee name">
              <Input value={form.name} onChange={(v) => patch('name', v)} />
            </Field>
            <Field label="Committee kind">
              <select className="select" value={form.kind} onChange={(e) => patch('kind', e.target.value)}>
                {Object.entries(COMMITTEE_KINDS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            {form.kind !== 'state' && (
              <Field label="Department">
                <select className="select" value={form.departmentId} onChange={(e) => patch('departmentId', e.target.value)}>
                  <option value="">Select department</option>
                  {data.departments
                    .filter((d) => d.status === 'Active')
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                </select>
              </Field>
            )}
            <Field label="Constitution order reference">
              <Input value={form.orderRef} onChange={(v) => patch('orderRef', v)} />
            </Field>
            <Field label="Effective from">
              <Input type="date" value={form.startDate} onChange={(v) => patch('startDate', v)} />
            </Field>
            <Field label="Effective through (optional)">
              <Input type="date" value={form.endDate} onChange={(v) => patch('endDate', v)} />
            </Field>
            <Field label="Cadence (confirm against order)">
              <select className="select" value={form.cadence} onChange={(e) => patch('cadence', e.target.value)}>
                {CADENCES.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </Field>
            <Field label="Policy order reference">
              <Input value={form.policyRef} onChange={(v) => patch('policyRef', v)} />
            </Field>
            <Field label="Quorum (blank if unconfirmed)">
              <Input type="number" value={form.quorum} onChange={(v) => patch('quorum', v)} />
            </Field>
            <Field label="Recusal policy">
              <Input value={form.recusalPolicy} onChange={(v) => patch('recusalPolicy', v)} />
            </Field>
            <Field label="Voting policy">
              <Input value={form.votingPolicy} onChange={(v) => patch('votingPolicy', v)} />
            </Field>
          </div>

          <SectionTitle>Members and alternates</SectionTitle>
          <p className="small muted mb-2">
            Grant committee.participate in Roles &amp; Permissions, then include it in each member&apos;s reviewed appointment. Only eligible appointments appear below.
          </p>
          <div className="sub-item-list">
            {eligible.map((m) => {
              const selected = form.members.find((x) => x.appointmentId === m.appointmentId)
              return (
                <div key={m.appointmentId} className="sub-item">
                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={!!selected}
                      disabled={!selected && form.members.some((x) => x.userId === m.userId)}
                      onChange={(e) =>
                        patch(
                          'members',
                          e.target.checked
                            ? [...form.members, { ...m, seat: 'member' }]
                            : form.members.filter((x) => x.appointmentId !== m.appointmentId)
                        )
                      }
                    />
                    <span className="bold">{m.label}</span>
                  </label>
                  {selected && (
                    <div className="form-grid mt-2">
                      <Field label={'Seat for ' + m.label}>
                        <select
                          className="select"
                          value={selected.seat}
                          onChange={(e) =>
                            patch(
                              'members',
                              form.members.map((x) =>
                                x.appointmentId === m.appointmentId
                                  ? { ...x, seat: e.target.value, alternateFor: null }
                                  : x
                              )
                            )
                          }
                        >
                          {['chair', 'secretary', 'member', 'alternate'].map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                        </select>
                      </Field>
                      {selected.seat === 'alternate' && (
                        <Field label="Alternate for">
                          <select
                            className="select"
                            value={selected.alternateFor || ''}
                            onChange={(e) =>
                              patch(
                                'members',
                                form.members.map((x) =>
                                  x.appointmentId === m.appointmentId ? { ...x, alternateFor: e.target.value } : x
                                )
                              )
                            }
                          >
                            <option value="">Select primary member</option>
                            {form.members
                              .filter((x) => x.seat !== 'alternate')
                              .map((x) => (
                                <option key={x.userId} value={x.userId}>
                                  {x.label}
                                </option>
                              ))}
                          </select>
                        </Field>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </Modal>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete committee constitution?"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.name}" (${deleteTarget.orderRef}) from the Audit Committees register? This action is recorded in the activity trail.`
            : ''
        }
        confirmLabel={busy ? 'Deleting…' : 'Delete committee'}
        danger
        onClose={() => !busy && setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  )
}

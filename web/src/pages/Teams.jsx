import {validateMembers} from '../lib/planningRules.js'
import {assertSameRevision} from '../lib/commandRules.js'
import {resolveActor} from '../lib/appointmentRules.js'
// Teams - create, edit, deactivate and delete audit teams with member
// management via the people picker.
// The list offers card and table layouts (switchable via the icon control);
// the read-only team view is a dedicated page (/teams/:id) with back
// navigation. Editing stays in the modal form.
import { useMemo, useState } from 'react'
import { useData } from '../context/DataContext'
import { Badge, DataTable, PageHead, Modal, ConfirmDialog, StatCard, UserPicker, Avatar, AvatarStack, KV, Empty, ViewSwitch, useLocalState } from '../components/ui'
import { navigate } from '../lib/router'
import { uid, fmtDate } from '../lib/utils'
import { Users, CheckCircle2, XCircle, UserCheck, Eye, Pause, Play, Edit3, Trash2, Plus, X } from 'lucide-react'

const SPECIALISATIONS = ['Financial', 'Performance', 'Compliance', 'IT', 'Forensic', 'General']

export default function Teams() {
  const { data, guardedRecord, currentUser, toast, can } = useData()
  const [editing, setEditing] = useState(null)   // team or {new:true}
  const [confirmDel, setConfirmDel] = useState(null)
  const [statusF, setStatusF] = useState('all')
  const [leadF, setLeadF] = useState('all')
  const [view, setView] = useLocalState('ams_teams_view', 'cards')

  const memberCount = (t) => (t.memberIds || []).length + 1
  const userName = (id) => (data.users.find((u) => u.id === id) || {}).name || '—'
  const userById = (id) => data.users.find((u) => u.id === id)

  const rows = useMemo(
    () =>
      data.teams
        .filter((t) => statusF === 'all' || t.status === statusF)
        .filter((t) => leadF === 'all' || t.leadId === leadF),
    [data.teams, statusF, leadF, view]
  )

  const statewide=actor=>{if(actor.appointmentMode==='Reviewed'&&actor.appointment?.scopeKind!=='state')throw Error('Reusable team templates require statewide authority.')}
  const saveTeam=async form=>{
    const id=form.id||uid('team')
    try{await guardedRecord('teams',id,[],(old,rows,write,actor)=>{
      statewide(actor)
      if(form.id)assertSameRevision(old,editing,['revision','name','leadId','memberIds','status'])
      else if(old)throw Error('Team ID already exists.')
      const {lead,members}=validateMembers(rows.users.map(u=>resolveActor(u)),form.leadId,form.memberIds,true)
      if(!form.name.trim()||!['Active','Inactive'].includes(form.status))throw Error('Enter a name and valid status.')
      return {...old,id,name:form.name.trim(),leadId:lead.id,leadName:lead.name,memberIds:members.map(u=>u.id),description:form.description,specialisation:form.specialisation,status:form.status,createdAt:old?.createdAt||new Date().toISOString(),revision:(old?.revision||0)+1}
    },{actions:['team.manage'],logAction:form.id?'Updated team':'Created team',logDetail:form.name,notifications:(next,old)=>[{userIds:[next.leadId,...next.memberIds].filter(id=>!old||![old.leadId,...old.memberIds].includes(id)),type:'Assignment',title:'Added to team '+next.name,body:next.description,link:'#/teams'}]})
    setEditing(null);toast(form.id?'Team updated':'Team created')}catch(e){toast(e.message,'error')}
  }
  const toggleStatus=async t=>{
    const status=t.status==='Active'?'Inactive':'Active'
    try{await guardedRecord('teams',t.id,[],(old,rows,write,actor)=>{
      statewide(actor);assertSameRevision(old,t,['revision','status'])
      if(status==='Active')validateMembers(rows.users.map(u=>resolveActor(u)),old.leadId,old.memberIds,true)
      return {...old,status,revision:(old.revision||0)+1}
    },{actions:['team.manage'],logAction:'Team marked '+status,logDetail:t.name});toast('Team marked '+status)}catch(e){toast(e.message,'error')}
  }
  const deleteTeam=async()=>{
    try{await guardedRecord('teams',confirmDel.id,['audits'],(old,rows,write,actor)=>{
      statewide(actor);assertSameRevision(old,confirmDel,['revision','status','memberIds','leadId'])
      if(rows.audits.some(a=>a.teamId===old.id||a.assignmentOrder?.teamId===old.id))throw Error('Team is referenced by an audit. Deactivate it instead.')
      return null
    },{actions:['team.manage'],logAction:'Deleted team',logDetail:confirmDel.name});setConfirmDel(null);toast('Team deleted')}catch(e){toast(e.message,'error')}
  }

  return (
    <div>
      <PageHead
        title="Audit Teams"
        sub={`${data.teams.length} audit teams · reusable units that can be assigned to audits from the planning calendar`}
        actions={<>
          <ViewSwitch value={view} onChange={setView} ariaLabel="Teams layout" />
          {can('team.manage') ? <button className="btn btn-primary" onClick={() => setEditing({ new: true })}><Plus size={14} /> Create Team</button> : null}
        </>}
      />

      <div className="grid grid-4 mb-3">
        <StatCard label="All Teams" icon={{ glyph: <Users size={16} />, color: '#70428a' }} value={data.teams.length} strip="#8b53ac" onClick={() => setStatusF('all')} foot="created in the workspace" />
        <StatCard label="Active" icon={{ glyph: <CheckCircle2 size={16} />, color: '#0b7f58' }} value={data.teams.filter((t) => t.status === 'Active').length} strip="#0f9d6e" onClick={() => setStatusF('Active')} foot="available for assignment" />
        <StatCard label="Inactive" icon={{ glyph: <XCircle size={16} />, color: '#8d7f9a' }} value={data.teams.filter((t) => t.status === 'Inactive').length} strip="#8d7f9a" onClick={() => setStatusF('Inactive')} foot="not assignable" />
        <StatCard label="People on Teams" icon={{ glyph: <UserCheck size={16} />, color: '#0488fb' }} value={new Set(data.teams.filter((t) => t.status === 'Active').flatMap((t) => [t.leadId, ...t.memberIds])).size} strip="#0488fb" foot="unique members" />
      </div>

      {view === 'table' ? (
        <DataTable
          rows={rows}
          columns={[
            {
              key: 'name', label: 'Team', sortable: true,
              render: (t) => (
                <div style={{ maxWidth: 260 }}>
                  <div className="cell-strong">{t.name}</div>
                  <div className="cell-sub ellipsis" title={t.description}>{t.description}</div>
                </div>
              )
            },
            { key: 'specialisation', label: 'Specialisation', sortable: true, render: (t) => <span className="tag">{t.specialisation}</span> },
            { key: 'leadName', label: 'Lead', sortable: true, render: (t) => <span className="small">{t.leadName}</span> },
            {
              key: 'members', label: 'Members', sortable: true, sort: (t) => memberCount(t),
              render: (t) => (
                <div className="flex" style={{ gap: 8 }}>
                  <AvatarStack people={[{ name: t.leadName, color: (userById(t.leadId) || {}).avatarColor }, ...t.memberIds.map((id) => ({ name: userName(id), color: (userById(id) || {}).avatarColor }))]} />
                  <span className="small muted" style={{ alignSelf: 'center' }}>{memberCount(t)}</span>
                </div>
              )
            },
            { key: 'status', label: 'Status', sortable: true, render: (t) => <Badge kind={t.status}>{t.status}</Badge> },
            { key: 'createdAt', label: 'Created', sortable: true, sort: (t) => t.createdAt, render: (t) => <span className="small nowrap">{fmtDate(t.createdAt)}</span> },
            {
              key: '__actions', label: '', render: (t) => (
                <div className="row-actions">
                  <button className="btn-icon" title="View team" aria-label="View team" onClick={() => navigate(`/teams/${t.id}`)}><Eye size={14} /></button>
                  {can('team.manage') && <button className="btn-icon" title={t.status === 'Active' ? 'Deactivate' : 'Activate'} aria-label={t.status === 'Active' ? 'Deactivate' : 'Activate'} onClick={() => toggleStatus(t)}>{t.status === 'Active' ? <Pause size={14} /> : <Play size={14} />}</button>}
                  {can('team.manage') && <button className="btn-icon" title="Edit team" aria-label="Edit team" onClick={() => setEditing(t)}><Edit3 size={14} /></button>}
                  {can('team.manage') && <button className="btn-icon danger" title="Delete team" aria-label="Delete team" onClick={() => setConfirmDel(t)}><Trash2 size={14} /></button>}
                </div>
              )
            }
          ]}
          searchKeys={['name', 'description', 'leadName', 'specialisation']}
          searchPlaceholder="Search teams…"
          filters={[
            { value: statusF, onChange: setStatusF, options: [{ value: 'all', label: 'All statuses' }, { value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }] },
            { value: leadF, onChange: setLeadF, options: [{ value: 'all', label: 'All leads' }, ...Array.from(new Set(data.teams.map((t) => t.leadId))).map((id) => ({ value: id, label: userName(id) }))] }
          ]}
          rowClick={(t) => navigate(`/teams/${t.id}`)}
          csvName="teams"
          emptyTitle="No teams yet"
          emptySub="Create a team to reuse member combinations across audits."
        />
      ) : (
        <div className="team-card-grid">
          {rows.map((t) => (
            <div key={t.id} className="card team-card card-hover" onClick={() => navigate(`/teams/${t.id}`)} title="Open team details">
              <div className="team-card-head">
                <div className="team-card-title">
                  <span className="tag">{t.specialisation}</span>
                  <h3>{t.name}</h3>
                </div>
                <Badge kind={t.status}>{t.status}</Badge>
              </div>
              <p className="muted small team-card-desc">{t.description || 'No description recorded.'}</p>
              <div className="team-card-lead">
                <Avatar name={t.leadName} color={(userById(t.leadId) || {}).avatarColor} sm />
                <div>
                  <div className="small bold">{t.leadName}</div>
                  <span className="muted tiny">Team lead</span>
                </div>
              </div>
              <div className="team-card-foot">
                <span className="flex" style={{ gap: 6 }}>
                  <AvatarStack people={[{ name: t.leadName, color: (userById(t.leadId) || {}).avatarColor }, ...t.memberIds.map((id) => ({ name: userName(id), color: (userById(id) || {}).avatarColor }))]} />
                  <span className="small muted" style={{ alignSelf: 'center' }}>{memberCount(t)} member{memberCount(t) === 1 ? '' : 's'}</span>
                </span>
                <span className="flex" style={{ gap: 5 }} onClick={(e) => e.stopPropagation()}>
                  {can('team.manage') && <button className="btn-icon" title={t.status === 'Active' ? 'Deactivate' : 'Activate'} aria-label={t.status === 'Active' ? 'Deactivate' : 'Activate'} onClick={() => toggleStatus(t)}>{t.status === 'Active' ? <Pause size={14} /> : <Play size={14} />}</button>}
                  {can('team.manage') && <button className="btn btn-secondary btn-sm" onClick={() => setEditing(t)}><Edit3 size={13} /> Edit</button>}
                  <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/teams/${t.id}`)}>View</button>
                </span>
              </div>
            </div>
          ))}
          {!rows.length && <div className="span-all"><Empty icon={<Users size={20} />} title="No teams yet" sub="Create a team to reuse member combinations across audits.">
            {can('team.manage') && <button className="btn btn-primary" onClick={() => setEditing({ new: true })}><Plus size={14} /> Create Team</button>}
          </Empty></div>}
        </div>
      )}

      {editing && (
        <TeamModal
          team={editing.new ? null : editing}
          data={data}
          onClose={() => setEditing(null)}
          onSave={saveTeam}
        />
      )}
      <ConfirmDialog
        open={!!confirmDel} onClose={() => setConfirmDel(null)}
        title="Delete team" danger confirmLabel="Delete"
        message={`Delete "${confirmDel ? confirmDel.name : ''}"? Audits already assigned keep their member lists.`}
        onConfirm={deleteTeam}
      />
    </div>
  )
}

function TeamModal({ team, data, onClose, onSave }) {
  const isNew = !team
  const [f, setF] = useState(() => ({
    id: team ? team.id : null,
    name: team ? team.name : '',
    leadId: team ? team.leadId : '',
    memberIds: team ? team.memberIds : [],
    description: team ? team.description : '',
    specialisation: team ? team.specialisation : 'General',
    status: team ? team.status : 'Active'
  }))
  const [showPicker, setShowPicker] = useState(false)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const userName = (id) => (data.users.find((u) => u.id === id) || {}).name

  return (
    <Modal
      open onClose={onClose}
      title={isNew ? 'Create Team' : `Edit Team — ${team.name}`}
      sub="Teams can be loaded directly when planning an audit"
      size="md"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!f.name.trim() || !f.leadId} onClick={() => onSave(f)}>
            {isNew ? 'Create Team' : 'Save Changes'}
          </button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field span-all">
          <label>Team name <span className="req">*</span></label>
          <input className="input" value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Financial Audit Team A" />
        </div>
        <div className="field">
          <label>Team lead <span className="req">*</span></label>
          <select className="select" value={f.leadId} onChange={(e) => set('leadId', e.target.value)}>
            <option value="">Choose lead…</option>
            {data.users.filter((u) => ['senior', 'cao'].includes(u.role) && u.status === 'Active').map((u) => (
              <option key={u.id} value={u.id}>{u.name} — {u.designation}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Specialisation</label>
          <select className="select" value={f.specialisation} onChange={(e) => set('specialisation', e.target.value)}>
            {SPECIALISATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Status</label>
          <select className="select" value={f.status} onChange={(e) => set('status', e.target.value)}>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
        <div className="field span-all">
          <label>Members ({f.memberIds.length} selected)</label>
          <div className="flex wrap" style={{ gap: 6, marginBottom: 6 }}>
            {f.memberIds.map((id) => (
              <span key={id} className="chip active" onClick={() => set('memberIds', f.memberIds.filter((x) => x !== id))}>
                {userName(id)} <X size={12} />
              </span>
            ))}
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowPicker(true)}>+ Choose members</button>
        </div>
        <div className="field span-all">
          <label>Description</label>
          <textarea className="textarea" value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="What this team handles…" />
        </div>
      </div>

      <UserPicker
        open={showPicker} onClose={() => setShowPicker(false)}
        users={data.users.filter((u) => ['senior', 'junior', 'coordinator'].includes(u.role))}
        multi initialSelected={f.memberIds}
        title="Add team members"
        onDone={(ids) => set('memberIds', ids)}
      />
    </Modal>
  )
}

/* ==========================================================================
   Team detail page (/teams/:id) — replaces the old read-only view modal.
   ========================================================================== */
export function TeamDetail({ id }) {
  const { data, currentUser, can } = useData()
  const [editing, setEditing] = useState(null)
  const team = data.teams.find((t) => t.id === id)

  if (!team) {
    return (
      <div>
        <PageHead backTo="/teams" title="Team not found" sub="It may have been deleted." />
        <Empty icon="?" title="Team unavailable" sub="This team is outside your current scope or no longer exists.">
          <button className="btn btn-secondary" onClick={() => navigate('/teams')}>Back to audit teams</button>
        </Empty>
      </div>
    )
  }

  const userOf = (id) => data.users.find((u) => u.id === id)
  const lead = userOf(team.leadId)
  const members = (team.memberIds || []).map((mid) => userOf(mid)).filter(Boolean).filter((u) => u.id !== team.leadId)
  const everyone = [lead, ...members].filter(Boolean)
  const auditsUsing = data.audits.filter(a => a.teamId === team.id || a.assignmentOrder?.teamId === team.id)

  return (
    <div>
      <PageHead
        backTo="/teams" backLabel="Back to audit teams"
        title={team.name}
        sub={`${team.specialisation || 'General'} team · ${everyone.length} member${everyone.length === 1 ? '' : 's'} · created ${team.createdAt ? fmtDate(team.createdAt) : '—'}`}
        actions={<>
          {can('team.manage') && <button className="btn btn-primary" onClick={() => setEditing(team)}><Edit3 size={14} /> Edit team</button>}
        </>}
      />

      <div className="grid grid-2 mb-3">
        <div className="card">
          <div className="card-head"><h3>Team profile</h3></div>
          <div className="card-pad">
            <KV rows={[
              ['Status', <Badge kind={team.status}>{team.status}</Badge>],
              ['Specialisation', team.specialisation || 'General'],
              ['Team lead', lead ? `${lead.name}${lead.designation ? ' · ' + lead.designation : ''}` : (team.leadName || 'Not assigned')],
              ['Members', everyone.length],
              ['Created', team.createdAt ? fmtDate(team.createdAt) : '—'],
              ['Referenced by audits', auditsUsing.length || 'None']
            ]} />
            {team.description && <p className="muted small mt-2 mb-0">{team.description}</p>}
            {auditsUsing.length > 0 && (
              <div className="mt-3">
                <div className="tiny muted bold mb-1" style={{ textTransform: 'uppercase', letterSpacing: '.06em' }}>Assigned Audits</div>
                {auditsUsing.slice(0, 5).map((a) => (
                  <div key={a.id} className="flex-between" style={{ padding: '7px 0', borderBottom: '1px dashed var(--border)' }}>
                    <span className="link small ellipsis" style={{ maxWidth: 280 }} onClick={() => navigate(`/audit/${a.id}`)}>{a.code} · {a.title}</span>
                    <Badge kind={a.status}>{a.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-head"><h3>Team members ({everyone.length})</h3></div>
          <div className="card-pad">
            <div className="picker-list">
              {everyone.length === 0 && <p className="muted small mb-0">No members on this team.</p>}
              {everyone.map((u, i) => (
                <div key={u.id || i} className="picker-row" style={{ cursor: 'default' }}>
                  <Avatar name={u.name} color={u.avatarColor} />
                  <div style={{ minWidth: 0 }}>
                    <div className="pr-name ellipsis">{u.name}{u.id === team.leadId ? ' · Lead' : ''}</div>
                    <div className="pr-meta ellipsis">{[u.designation || u.role, u.deptName, u.status && u.status !== 'Active' ? u.status : null].filter(Boolean).join(' · ')}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {editing && (
        <TeamEditModal
          team={editing}
          data={data}
          editing={editing}
          currentUser={currentUser}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

// The edit modal on the detail page performs the same guarded save as the
// list page, so both entry points stay consistent.
function TeamEditModal({ team, data, editing, currentUser, onClose }) {
  const { guardedRecord, toast } = useData()
  const saveTeam = async (form) => {
    try {
      await guardedRecord('teams', team.id, [], (old, rows, write, actor) => {
        if (actor.appointmentMode === 'Reviewed' && actor.appointment?.scopeKind !== 'state') throw Error('Reusable team templates require statewide authority.')
        assertSameRevision(old, team, ['revision', 'name', 'leadId', 'memberIds', 'status'])
        const { lead, members } = validateMembers(rows.users.map(u => resolveActor(u)), form.leadId, form.memberIds, true)
        if (!form.name.trim() || !['Active', 'Inactive'].includes(form.status)) throw Error('Enter a name and valid status.')
        return { ...old, id: team.id, name: form.name.trim(), leadId: lead.id, leadName: lead.name, memberIds: members.map(u => u.id), description: form.description, specialisation: form.specialisation, status: form.status, createdAt: old?.createdAt || new Date().toISOString(), revision: (old?.revision || 0) + 1 }
      }, { actions: ['team.manage'], logAction: 'Updated team', logDetail: form.name, notifications: (next, old) => [{ userIds: [next.leadId, ...next.memberIds].filter(id => !old || ![old.leadId, ...old.memberIds].includes(id)), type: 'Assignment', title: 'Added to team ' + next.name, body: next.description, link: '#/teams' }] })
      onClose(); toast('Team updated')
    } catch (e) { toast(e.message, 'error') }
  }
  return <TeamModal team={team} data={data} onClose={onClose} onSave={saveTeam} />
}

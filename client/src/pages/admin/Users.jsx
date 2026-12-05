import {STORES} from '../../lib/db.js'
import AppointmentEditor from '../../components/AppointmentEditor'
// Users & Roles - user management plus an editable role-permission matrix.
import DistrictSelect from '../../components/DistrictSelect'
import {districtOptions,districtKey,divisionOf,districtRecord,DESIGNATIONS} from '../../lib/upDirectory'
import { useMemo, useState } from 'react'
import { useData } from '../../context/DataContext'
import {
  Badge, DataTable, PageHead, Modal, ConfirmDialog, StatCard, Tabs, Avatar, InfoTip, SectionTitle
} from '../../components/ui'
import { uid, fmtDate, fmtRelative } from '../../lib/utils'
import { ROLES, ROLE_ORDER, ACTIONS, ACTION_GROUPS, effectiveActions } from '../../lib/permissions'
import config from '../../lib/config'
import { accountFields, validateAccount, assertActiveAdmin, referencesToUser } from '../../lib/accounts'
import { useTabMemory } from '../../lib/router'

export default function Users() {
  const { data, usersNamed, save, updateRecord, guardedRecord, remove, setRolePermissions, currentUser, toast, can, notify, addUPDemoDirectory, addDemoScenarios } = useData()
  const [tab, setTab] = useTabMemory('users')
  const [editing, setEditing] = useState(null)
  const [appointmentUser,setAppointmentUser]=useState(null)
  const [confirmDel, setConfirmDel] = useState(null)
  const [roleF, setRoleF] = useState('all')
  const [statusF, setStatusF] = useState('all')
  const [deptF, setDeptF] = useState('all')
  const [districtF,setDistrictF]=useState('all')
  const [demoConfirm,setDemoConfirm]=useState(false)
  const [scenarioPreview,setScenarioPreview]=useState(null)
  const [demoBusy,setDemoBusy]=useState(false)
  const [permTab, setPermTab] = useState(ROLE_ORDER[1])

  const deptName = (id) => (data.departments.find((d) => d.id === id) || {}).name || '—'
  const permFor = (role) => effectiveActions(role, data.rolePermissions)

  const rows = useMemo(
    () =>
      usersNamed
        .filter((u) => roleF === 'all' || (roleF === '__officer' ? ['senior', 'junior'].includes(u.role) : u.role === roleF))
        .filter((u) => statusF === 'all' || u.status === statusF)
        .filter((u) => deptF === 'all' || u.departmentId === deptF)
        .filter(u=>districtF==='all'||districtKey(u.district)===districtF),
    [usersNamed, roleF, statusF, deptF, districtF]
  )

  const adminStores=STORES.filter(name=>name!=='files')
  const guardActor=rows=>{if(!rows.users.some(u=>u.id===currentUser.id&&u.role==='admin'&&u.status==='Active'))throw new Error('Administrator access is required.')}
  const saveUser = async (form) => {
    const exists = !!form.id
    const options = {id:form.id||uid('u'),defaultPassword:config.defaultPassword,avatarColor:ROLES[form.role].color}
    const log = {logAction:exists?'Updated user':'Created user',logDetail:`${form.name} (${ROLES[form.role].label})`}
    try {
      const rec=await guardedRecord('users',options.id,['departments'],(old,rows)=>{
        guardActor(rows)
        if(exists&&!old)throw new Error('Account no longer exists.')
        return validateAccount(accountFields(form,old,options),rows)
      },log)
      if(!exists) await notify([rec.id],'Assignment','Your account has been created',`Welcome to the ${config.appName}.`,'#/profile')
      setEditing(null)
      toast(exists?'User updated':'User created')
    } catch(error) { toast(error.message||'Could not save user','error') }
  }

  const toggleStatus = async (u) => {
    try{
      const updated=await guardedRecord('users',u.id,['departments'],(old,rows)=>{
        guardActor(rows);if(!old||old.status!==u.status)throw new Error('Account status changed. Refresh and try again.')
        const next={...old,status:old.status==='Active'?'Inactive':'Active'}
        assertActiveAdmin(rows.users,u.id,next)
        return next
      },{logAction:'Changed account status',logDetail:u.name})
      toast(u.name+' marked '+updated.status)
    }catch(error){toast(error.message,'error')}
  }
  const resetPassword=async u=>{
    try{await guardedRecord('users',u.id,[],(old,rows)=>{guardActor(rows);if(!old)throw new Error('Account no longer exists.');return {...old,password:config.defaultPassword}},{logAction:'Reset password',logDetail:u.name});toast('Password reset to the default for '+u.name)}catch(error){toast(error.message,'error')}
  }
  const deleteUser=async()=>{
    try{await guardedRecord('users',confirmDel.id,adminStores,(old,rows)=>{
      guardActor(rows);if(!old)throw new Error('Account no longer exists.')
      assertActiveAdmin(rows.users,old.id,null)
      const refs=referencesToUser(rows,old.id)
      if(refs.length)throw new Error('Account has references: '+refs.map(([name,count])=>name+' ('+count+')').join(', ')+'. Deactivate instead.')
      return null
    },{logAction:'Deleted user',logDetail:confirmDel.name});setConfirmDel(null);toast('User deleted')}catch(error){toast(error.message,'error');setConfirmDel(null)}
  }

  const togglePerm = async (role, actionKey) => {
    const current = permFor(role)
    const actions = current.includes(actionKey) ? current.filter((a) => a !== actionKey) : [...current, actionKey]
    try {
      await setRolePermissions(role, actions, current)
      toast(`Permission ${actions.includes(actionKey) ? 'granted' : 'revoked'} — ${ACTIONS[actionKey].label} (${ROLES[role].label})`)
    } catch (error) { toast(error.message, 'error') }
  }

  return (
    <div>
      <PageHead title="Users & Roles" sub="Accounts, role assignment and the editable permission matrix" actions={tab === 'users' && can('user.manage')&&<>{config.seedDemoData&&<><button className="btn btn-secondary" onClick={()=>setDemoConfirm(true)}>Add UP demo directory</button><button className="btn btn-secondary" onClick={async()=>{try{setScenarioPreview(await addDemoScenarios(true))}catch(e){toast(e.message,'error')}}}>Add V-0.3 scenarios</button></>}<button className="btn btn-primary" onClick={()=>setEditing({new:true})}>+ Add User</button></>} />

      <Tabs
        tabs={[{ key: 'users', label: 'Users', count: data.users.length }, { key: 'roles', label: 'Roles & Permissions' }]}
        active={tab} onChange={setTab}
      />

      {tab === 'users' && (
        <div>
          <div className="grid grid-4 mb-3">
            <StatCard label="All Users" value={data.users.length} strip="#8b53ac" onClick={() => { setRoleF('all'); setStatusF('all') }} foot="workspace accounts" />
            <StatCard label="Active" value={data.users.filter((u) => u.status === 'Active').length} strip="#0f9d6e" onClick={() => setStatusF('Active')} />
            <StatCard label="Audit Officers" value={data.users.filter((u) => ['senior', 'junior'].includes(u.role)).length} strip="#0488fb" onClick={() => setRoleF('__officer')} foot="senior + junior" />
            <StatCard label="Coordinators" value={data.users.filter((u) => u.role === 'coordinator').length} strip="#ff3381" onClick={() => setRoleF('coordinator')} foot="department side" />
          </div>

          <DataTable
            rows={rows}
            columns={[
              {
                key: 'name', label: 'User', sortable: true,
                render: (u) => (
                  <div className="flex" style={{ gap: 10 }}>
                    <Avatar name={u.name} color={u.avatarColor} />
                    <div>
                      <div className="cell-strong">{u.name}</div>
                      <div className="cell-sub">{u.email}</div>
                    </div>
                  </div>
                )
              },
              {
                key: 'role', label: 'Role', sortable: true, exportValue: u=>ROLES[u.role]?.label||u.role,
                render: (u) => <div><span className="badge purple">{ROLES[u.role]?.label||u.role}</span><div className="cell-sub">{u.appointmentMode==='Reviewed'?'Reviewed appointments':'Legacy compatibility'}</div></div>
              },
              { key: 'designation', label: 'Designation', sortable: true, render: (u) => <span className="small">{u.designation}{DESIGNATIONS.find(([en])=>en===u.designation)?.[1]&&<span className="cell-sub" lang="hi">{DESIGNATIONS.find(([en])=>en===u.designation)[1]}</span>}</span> },
              { key: 'departmentId', label: 'Department', sortable: true, sort: (u) => deptName(u.departmentId), render: (u) => <span className="small">{u.departmentId ? deptName(u.departmentId) : '—'}</span> },
              { key: 'district', label: 'District', sortable: true, render: u=><div className="small">{u.district || '—'}<div className="cell-sub">{divisionOf(u.district)}</div></div> },
              {key:'officeName',label:'Office / posting',sortable:true,render:u=><div className="small">{u.officeName||'—'}{u.officeName&&<div className="cell-sub">{u.officeId?'Linked office':'Unverified posting label'}</div>}</div>},
              { key: 'status', label: 'Status', sortable: true, render: (u) => <Badge kind={u.status}>{u.status}</Badge> },
              { key: 'lastLogin', label: 'Last Login', sortable: true, sort: (u) => u.lastLogin || '', render: (u) => <span className="small nowrap">{u.lastLogin ? fmtRelative(u.lastLogin) : 'never'}</span> },
              {
                key: '__actions', label: '', render: (u) => (
                  <div className="row-actions">
                    <button className="btn-icon" title={u.status === 'Active' ? 'Deactivate' : 'Activate'} onClick={() => toggleStatus(u)}>{u.status === 'Active' ? '⏸' : '▶'}</button>
                    <button className="btn-icon" title="Reset password" onClick={() => resetPassword(u)}>🔑</button>
                    {u.role!=='admin'&&<button className="btn btn-secondary btn-sm" onClick={()=>setAppointmentUser(u.id)}>Appointments</button>}
                    <button className="btn-icon" title="Edit user" onClick={() => setEditing(u)}>✎</button>
                    <button className="btn-icon danger" title="Delete user" disabled={u.id === currentUser.id} onClick={() => setConfirmDel(u)}>🗑</button>
                  </div>
                )
              }
            ]}
            searchKeys={['name', 'email', 'designation', 'district', 'officeName', (u) => ROLES[u.role]?.label||'Unassigned', (u) => deptName(u.departmentId)]}
            searchPlaceholder="Search users…"
            filters={[
              { value: roleF, onChange: setRoleF, options: [{ value: 'all', label: 'All roles' }, ...ROLE_ORDER.map((r) => ({ value: r, label: ROLES[r].label })), { value: '__officer', label: 'Audit Officers (senior + junior)' }] },
              { value: statusF, onChange: setStatusF, options: [{ value: 'all', label: 'All statuses' }, { value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }] },
              {value:districtF,onChange:setDistrictF,options:[{value:'all',label:'All districts'},...districtOptions(data.users.map(u=>u.district)).map(d=>({value:districtKey(d),label:d}))]},
              { value: deptF, onChange: setDeptF, options: [{ value: 'all', label: 'All departments' }, ...data.departments.map((d) => ({ value: d.id, label: d.name }))] }
            ]}
            rowClick={(u) => setEditing(u)}
            csvName="users"
            emptyTitle="No users match"
            actionsLabel="Manage"
          />

          {scenarioPreview&&<Modal open title="Add fictional V-0.3 scenarios?" onClose={()=>!demoBusy&&setScenarioPreview(null)} footer={<button className="btn btn-primary" disabled={demoBusy} onClick={async()=>{setDemoBusy(true);try{const result=await addDemoScenarios();toast(Object.values(result).reduce((a,b)=>a+b,0)+' synthetic records added');setScenarioPreview(null)}catch(e){toast(e.message,'error')}finally{setDemoBusy(false)}}}>Add synthetic scenarios</button>}><p>Existing records and role permissions are not overwritten. New feature actions need explicit role and appointment grants.</p>{Object.entries(scenarioPreview).map(([k,v])=><p key={k}>{k}: {v}</p>)}<p>Sign in using v03-lead@demo.invalid, v03-cao@demo.invalid, v03-ddo@demo.invalid, v03-chair@demo.invalid or other named scenario accounts with the configured demo password.</p></Modal>}{demoConfirm&&<Modal open title="Add synthetic UP directory?" onClose={()=>!demoBusy&&setDemoConfirm(false)} footer={<><button className="btn btn-secondary" disabled={demoBusy} onClick={()=>setDemoConfirm(false)}>Cancel</button><button className="btn btn-primary" disabled={demoBusy} onClick={async()=>{setDemoBusy(true);try{const result=await addUPDemoDirectory();toast(result.users+' demo users and '+result.departments+' departments added');setDemoConfirm(false)}catch(e){toast(e.message,'error')}finally{setDemoBusy(false)}}}>Add demo data</button></>}>Adds fictional accounts and offices for all 75 districts without replacing existing records. These are local prototype accounts, not actual government postings.</Modal>}
          {appointmentUser&&<AppointmentEditor userId={appointmentUser} onClose={()=>setAppointmentUser(null)}/>}
          {editing && <UserModal user={editing.new ? null : editing} data={data} onClose={() => setEditing(null)} onSave={saveUser} />}
          <ConfirmDialog
            open={!!confirmDel} onClose={() => setConfirmDel(null)}
            title="Delete user" danger confirmLabel="Delete"
            message={`Delete ${confirmDel ? confirmDel.name : ''}? Their history remains in the activity trail.`}
            onConfirm={deleteUser}
          />
        </div>
      )}

      {tab === 'roles' && (
        <div className="flex-col" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head">
              <h3>Roles</h3>
              <span className="hint">select a role to edit its permissions</span>
            </div>
            <div className="card-pad grid grid-3">
              {ROLE_ORDER.map((r) => (
                <div
                  key={r}
                  className={`card card-hover card-pad ${permTab === r ? '' : ''}`}
                  style={{ cursor: 'pointer', borderColor: permTab === r ? 'var(--thistle-500)' : undefined, boxShadow: permTab === r ? '0 0 0 3px rgba(139,83,172,0.12)' : undefined }}
                  data-demo-role={r} onClick={() => setPermTab(r)}
                >
                  <div className="flex-between mb-1">
                    <span className="bold small">{ROLES[r].label}</span>
                    <span className="muted tiny">{data.users.filter((u) => u.role === r).length} users</span>
                  </div>
                  <div className="muted small">{ROLES[r].description}</div>
                  <div className="mt-1"><span className="badge purple">{permFor(r).length} permissions</span></div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h3>Permissions — {ROLES[permTab].label}</h3>
              <span className="hint flex" style={{ gap: 6 }}>
                changes apply instantly <InfoTip text="Toggling a permission immediately updates what this role can see and do across the app for everyone with the role." />
              </span>
            </div>
            <div className="card-pad">
              {ACTION_GROUPS.map((g) => (
                <div key={g.group} className="mb-3">
                  <SectionTitle>{g.group}</SectionTitle>
                  <div className="grid grid-2">
                    {g.keys.map((k) => {
                      const on = permFor(permTab).includes(k)
                      return (
                        <div key={k} data-demo-permission={k} className="flex-between" style={{ border: '1px solid var(--border)', borderRadius: 10, padding: '9px 12px' }}>
                          <div style={{ minWidth: 0, paddingRight: 10 }}>
                            <div className="small bold">{ACTIONS[k].label}</div>
                            <div className="muted tiny ellipsis">module: {k.split('.')[0]}</div>
                          </div>
                          <label className="switch" title={on ? 'Granted' : 'Revoked'}>
                            <input type="checkbox" checked={on} onChange={() => togglePerm(permTab, k)} disabled={permTab === 'admin'} />
                            <span className="track" />
                          </label>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
              {permTab === 'admin' && (
                <div className="tl-body" style={{ background: 'var(--warning-soft)' }}>
                  The System Administrator role always retains full permissions and cannot be restricted from this screen.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function UserModal({ user, data, onClose, onSave }) {
  const isNew = !user
  const [f, setF] = useState(() => ({
    id: user ? user.id : null,
    name: user ? user.name : '',
    email: user ? user.email : '',
    password: '',
    role: user ? user.role : 'junior',
    designation: user ? user.designation : 'Junior Audit Officer',
    departmentId: user ? user.departmentId || '' : '',
    district: user?.district || '',
    officeName:user?.officeName||'',
    officeId:user?.officeId||'',
    phone: user ? user.phone : '',
    status: user ? user.status : 'Active'
  }))
  const set = (k, v) => setF(x => ({ ...x, [k]: v, ...(['departmentId','district'].includes(k)&&x[k]!==v?{officeId:''}:{}) }))
  return (
    <Modal
      open onClose={onClose} title={isNew ? 'Add User' : `Edit — ${user.name}`} size="md"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!f.name.trim() || !f.email.trim() || (f.role==='coordinator'&&!f.departmentId)} onClick={() => onSave(f)}>{isNew ? 'Create User' : 'Save Changes'}</button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field">
          <label>Full name <span className="req">*</span></label>
          <input className="input" value={f.name} onChange={(e) => set('name', e.target.value)} />
        </div>
        <div className="field">
          <label>Email <span className="req">*</span></label>
          <input className="input" type="email" value={f.email} onChange={(e) => set('email', e.target.value)} />
        </div>
        <div className="field">
          <label>Role</label>
          <select className="select" value={f.role} disabled={user?.appointmentMode==='Reviewed'} onChange={(e) => { set('role', e.target.value); set('designation', ROLES[e.target.value].label) }}>
            {ROLE_ORDER.map((r) => <option key={r} value={r}>{ROLES[r].label}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Department {f.role === 'coordinator' && <span className="req">*</span>}</label>
          <select className="select" value={f.departmentId} onChange={(e) => set('departmentId', e.target.value)}>
            <option value="">Not department-linked</option>
            {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="account-district">District</label>
          <DistrictSelect id="account-district" value={f.district} onChange={v=>set('district',v)} extra={data.users.map(u=>u.district)}/>
          {f.district&&<div className="muted small">{districtRecord(f.district)?.verified?'Division: '+divisionOf(f.district):'Custom district (unverified)'}</div>}
        </div>
        <div className="field">
          <label>Designation</label>
          <input className="input" list="government-designations" value={f.designation} onChange={(e) => set('designation', e.target.value)} />
          <datalist id="government-designations">{DESIGNATIONS.map(([name,hindi])=><option key={name} value={name}>{hindi}</option>)}</datalist>
          <div className="muted small">Designation does not change application permissions.</div>
        </div>
        <div className="field"><label htmlFor="account-office">Registered office / posting</label>
          <select id="account-office" className="select" value={f.officeId} onChange={e=>{
            const unit=(data.departments.find(d=>d.id===f.departmentId)?.units||[]).find(u=>u.id===e.target.value)
            setF(old=>({...old,officeId:unit?.id||'',officeName:unit?.name||old.officeName,district:unit?.district||old.district}))
          }}><option value="">Not linked / manual posting</option>{(data.departments.find(d=>d.id===f.departmentId)?.units||[]).filter(u=>u.id===f.officeId||((u.status||'Active')==='Active'&&(!f.district||!u.district||districtKey(u.district)===districtKey(f.district)))).map(u=><option key={u.id} value={u.id}>{u.name}{u.district?' · '+u.district:''}{u.status==='Inactive'?' (inactive)':''}</option>)}</select>
          <label htmlFor="account-office-name">Office / posting label</label><input id="account-office-name" className="input" value={f.officeName} readOnly={!!f.officeId} onChange={e=>set('officeName',e.target.value)}/>
          <div className="muted tiny">Manual labels are unverified and do not grant access. Choose an office explicitly to link it.</div>
        </div>
        <div className="field">
          <label>Phone</label>
          <input className="input" value={f.phone} onChange={(e) => set('phone', e.target.value)} />
        </div>
        <div className="field">
          <label>Status</label>
          <select className="select" value={f.status} onChange={(e) => set('status', e.target.value)}>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
        <div className="field">
          <label>{isNew ? 'Password' : 'New password (optional)'}</label>
          <input className="input" type="password" autoComplete="new-password" value={f.password} onChange={(e) => set('password', e.target.value)} placeholder={isNew ? 'leave blank to use the standard initial password' : 'leave blank to keep current'} />
        </div>
      </div>
    </Modal>
  )
}

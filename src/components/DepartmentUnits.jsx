import DistrictSelect from './DistrictSelect'
import { useState } from 'react'
import { useData } from '../context/DataContext'
import { Badge, Modal, KV, SectionTitle } from './ui'
import { uid, fmtDate } from '../lib/utils'
import { changeUnit, applyOfficeImport } from '../lib/studyRules.js'
import { officeIdentity, parseOfficeImport } from '../lib/officeDirectory.js'
import { districtRecord, OFFICE_TYPES } from '../lib/upDirectory.js'
import { Plus, Upload } from 'lucide-react'

const blank = () => ({
  id: uid('unit'),
  name: '',
  head: '',
  staffCount: 0,
  district: '',
  kind: '',
  officeType: 'Other',
  locationKind: '',
  parentId: '',
  officeCode: '',
  ddoCode: '',
  validFrom: '',
  validTo: '',
  status: 'Active',
  revision: 0
})

export default function DepartmentUnits({ dept }) {
  const { data, currentUser, can, guardedRecord, toast } = useData()
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [viewId, setViewId] = useState(null)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('name')
  const [importOpen, setImportOpen] = useState(false)
  const [raw, setRaw] = useState('')
  const [preview, setPreview] = useState(null)
  const [importError, setImportError] = useState('')

  const units = (dept.units || []).map((r) => officeIdentity(dept, r))
  const viewed = units.find((x) => x.id === viewId)
  const filtered = units
    .filter(
      (x) =>
        (status === 'all' || x.status === status) &&
        (!q.trim() || [x.name, x.officeCode, x.ddoCode, x.district, x.head].some((v) => String(v || '').toLowerCase().includes(q.trim().toLowerCase())))
    )
    .sort((a, b) => (sort === 'staff' ? (b.staffCount || 0) - (a.staffCount || 0) : String(a[sort] || '').localeCompare(String(b[sort] || ''))))

  const edit = can('department.manage') && (dept.status || 'Active') === 'Active'
  const stores = ['users', 'rolePermissions', 'audits']
  const patch = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  const save = async () => {
    if (busy) return
    setBusy(true)
    try {
      await guardedRecord(
        'departments',
        dept.id,
        stores,
        (old, rows) => changeUnit(old, rows, currentUser.id, { id: form.id, revision: form.revision || 0, form }),
        { logAction: 'Saved department unit', logDetail: form.name }
      )
      setForm(null)
      toast('Unit saved')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const inspectImport = () => {
    try {
      const items = parseOfficeImport(raw)
      const ids = items.map(() => uid('unit'))
      const next = applyOfficeImport(dept, data, currentUser.id, items, ids)
      setPreview({ items, ids, units: next.units.filter((u) => ids.includes(u.id)) })
      setImportError('')
    } catch (e) {
      setPreview(null)
      setImportError(e.message)
    }
  }

  const commitImport = async () => {
    if (busy || !preview) return
    setBusy(true)
    try {
      await guardedRecord(
        'departments',
        dept.id,
        stores,
        (old, rows) => applyOfficeImport(old, rows, currentUser.id, preview.items, preview.ids),
        { logAction: 'Imported department offices', logDetail: preview.items.length + ' offices in ' + dept.name }
      )
      toast(preview.items.length + ' offices imported')
      setImportOpen(false)
      setRaw('')
      setPreview(null)
    } catch (e) {
      setImportError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h3>Units / sub-organisations</h3>
          <span className="hint">{filtered.length} of {units.length} registered offices</span>
        </div>
        {edit && (
          <div className="action-row">
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => { setRaw(''); setPreview(null); setImportError(''); setImportOpen(true) }}
            >
              <Upload size={14} /> Import offices
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => setForm(blank())}>
              <Plus size={14} /> Add unit
            </button>
          </div>
        )}
      </div>

      <div className="card-pad" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="grid grid-3" style={{ gap: 12 }}>
          <label className="field">
            Find an office
            <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Office, code, district or officer" />
          </label>
          <label className="field">
            Status
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All offices</option>
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </label>
          <label className="field">
            Sort offices
            <select className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="name">Office name</option>
              <option value="district">District</option>
              <option value="officeCode">Office code</option>
              <option value="staff">Staff (highest first)</option>
            </select>
          </label>
        </div>
      </div>

      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th>Unit</th>
              <th>Office / DDO code</th>
              <th>Head</th>
              <th className="num">Staff</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id}>
                <td>
                  <div className="cell-strong">{u.name}</div>
                  <div className="cell-sub">
                    {[
                      u.officeType,
                      u.district || (u.locationKind === 'HQ' ? 'Headquarters' : 'Unspecified location'),
                      u.districtRecord && !u.districtRecord.verified ? 'Unverified district' : '',
                      u.division
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                  {u.parentId && (
                    <div className="cell-sub">Parent: {(dept.units || []).find((p) => p.id === u.parentId)?.name || 'Unknown'}</div>
                  )}
                </td>
                <td>
                  <span className="mono">{u.officeCode || '—'}</span>
                  {u.ddoCode && <div className="cell-sub mono">{u.ddoCode}</div>}
                </td>
                <td>{u.head || '—'}</td>
                <td className="num">{(u.staffCount || 0).toLocaleString('en-IN')}</td>
                <td><Badge kind={u.status}>{u.status}</Badge></td>
                <td>
                  <div className="row-actions">
                    <button className="btn btn-secondary btn-sm" onClick={() => setViewId(u.id)}>View</button>
                    {edit && <button className="btn btn-secondary btn-sm" onClick={() => setForm(u)}>Edit</button>}
                  </div>
                </td>
              </tr>
            ))}
            {!filtered.length && (
              <tr>
                <td colSpan={6} className="muted small center" style={{ padding: 20 }}>
                  {units.length ? 'No matching offices.' : 'No units registered.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {viewed && (
        <Modal
          open
          size="lg"
          title={viewed.name}
          sub={dept.name}
          onClose={() => setViewId(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setViewId(null)}>Close</button>
              {edit && (
                <button className="btn btn-primary" onClick={() => { setViewId(null); setForm(viewed) }}>Edit office</button>
              )}
            </>
          }
        >
          <div className="mb-3"><Badge kind={viewed.status}>{viewed.status}</Badge></div>
          <KV
            rows={[
              ['Office type', viewed.officeType],
              ['District', viewed.district || viewed.locationKind || '—'],
              ['Division', viewed.division || '—'],
              ['Office code', viewed.officeCode || '—'],
              ['DDO code', viewed.ddoCode || '—'],
              ['Parent office', units.find((u) => u.id === viewed.parentId)?.name || 'Department root'],
              ['Head / officer', viewed.head || '—'],
              ['Staff count', <span className="num">{(viewed.staffCount || 0).toLocaleString('en-IN')}</span>],
              ['Valid from', viewed.validFrom ? fmtDate(viewed.validFrom) : '—'],
              ['Valid through', viewed.validTo ? fmtDate(viewed.validTo) : '—']
            ]}
          />
          <SectionTitle>Linked engagements</SectionTitle>
          <p className="small muted mb-0">
            <span className="bold num">{data.audits.filter((a) => a.departmentId === dept.id && a.unitId === viewed.id).length}</span> scoped audit records
          </p>
        </Modal>
      )}

      {form && (
        <Modal
          open
          size="lg"
          title="Department unit"
          onClose={() => !busy && setForm(null)}
          footer={
            <>
              <button className="btn btn-secondary" disabled={busy} onClick={() => setForm(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={busy || !form.name.trim()} onClick={save}>Save unit</button>
            </>
          }
        >
          <div className="form-grid">
            {[
              ['name', 'Unit name'],
              ['head', 'Head / officer'],
              ['officeCode', 'Office code'],
              ['ddoCode', 'DDO code'],
              ['staffCount', 'Staff count']
            ].map(([k, l]) => (
              <div className="field" key={k}>
                <label htmlFor={'unit-' + k}>{l}</label>
                <input
                  id={'unit-' + k}
                  type={k === 'staffCount' ? 'number' : 'text'}
                  min={k === 'staffCount' ? 0 : undefined}
                  className="input"
                  value={form[k] ?? ''}
                  onChange={(e) => patch(k, e.target.value)}
                />
              </div>
            ))}
            <div className="field">
              <label htmlFor="unit-district">District</label>
              <DistrictSelect
                id="unit-district"
                value={form.district || ''}
                extra={(dept.units || []).map((u) => u.district)}
                onChange={(v) => setForm((f) => ({ ...f, district: v, locationKind: v ? (districtRecord(v)?.verified ? 'District' : 'Unverified') : '' }))}
              />
              {form.district && (
                <div className="muted tiny">
                  {districtRecord(form.district)?.verified ? 'Division: ' + districtRecord(form.district).division : 'Custom district (unverified)'}
                </div>
              )}
              <label className="checkbox-row small mt-1">
                <input
                  type="checkbox"
                  checked={form.locationKind === 'HQ'}
                  onChange={(e) => setForm((f) => ({ ...f, locationKind: e.target.checked ? 'HQ' : '', district: e.target.checked ? '' : f.district }))}
                />
                Headquarters / no district
              </label>
            </div>
            <div className="field">
              <label htmlFor="unit-kind">Unit type</label>
              <select
                id="unit-kind"
                className="select"
                value={form.officeType}
                onChange={(e) => setForm((f) => ({ ...f, officeType: e.target.value, kind: e.target.value }))}
              >
                {[...OFFICE_TYPES, 'Other'].map((k) => <option key={k}>{k}</option>)}
              </select>
              {form.officeType === 'Other' && (
                <input
                  className="input mt-1"
                  aria-label="Other office type"
                  value={form.kind || ''}
                  onChange={(e) => patch('kind', e.target.value)}
                  placeholder="Custom office type (optional)"
                />
              )}
            </div>
            <div className="field">
              <label htmlFor="unit-parent">Parent office</label>
              <select id="unit-parent" className="select" value={form.parentId || ''} onChange={(e) => patch('parentId', e.target.value)}>
                <option value="">Department root</option>
                {(dept.units || [])
                  .filter((u) => u.id !== form.id && (u.status !== 'Inactive' || u.id === form.parentId))
                  .map((u) => <option key={u.id} value={u.id}>{u.name}{u.district ? ' · ' + u.district : ''}</option>)}
              </select>
            </div>
            {[
              ['validFrom', 'Valid from'],
              ['validTo', 'Valid to']
            ].map(([k, l]) => (
              <div className="field" key={k}>
                <label htmlFor={'unit-' + k}>{l}</label>
                <input id={'unit-' + k} type="date" className="input" value={form[k] || ''} onChange={(e) => patch(k, e.target.value)} />
              </div>
            ))}
            <div className="field">
              <label htmlFor="unit-status">Status</label>
              <select id="unit-status" className="select" value={form.status} onChange={(e) => patch('status', e.target.value)}>
                <option>Active</option>
                <option>Inactive</option>
              </select>
            </div>
          </div>
          <p className="muted small mt-3 mb-0">
            Office identities are stable. Linked offices cannot be moved to another district or parent; create a new office instead. Codes and postings are prototype data until verified.
          </p>
        </Modal>
      )}

      {importOpen && (
        <Modal
          open
          size="lg"
          title="Import offices"
          onClose={() => !busy && setImportOpen(false)}
          footer={
            <>
              <button className="btn btn-secondary" disabled={busy} onClick={() => setImportOpen(false)}>Cancel</button>
              <button className="btn btn-secondary" disabled={busy || !raw.trim()} onClick={inspectImport}>Preview import</button>
              <button className="btn btn-primary" disabled={busy || !preview} onClick={commitImport}>
                Import {preview?.items.length || ''} offices
              </button>
            </>
          }
        >
          <p className="small muted mb-2">
            Paste a JSON array of new offices for {dept.name}. Example:{' '}
            <code className="mono">{'[{"name":"Example office","district":"Hardoi","officeType":"District office","officeCode":"DEMO-01"}]'}</code>.
            Use locationKind "HQ" for offices without a district. Existing records are never overwritten.
          </p>
          <div className="field">
            <label htmlFor="office-import-json">Office JSON</label>
            <textarea
              id="office-import-json"
              className="textarea mono"
              rows={6}
              value={raw}
              onChange={(e) => { setRaw(e.target.value); setPreview(null); setImportError('') }}
            />
          </div>
          {importError && <p role="alert" className="small mt-2" style={{ color: 'var(--danger-strong)' }}>{importError}</p>}
          {preview && (
            <div className="mt-3">
              <p className="bold small mb-2">{preview.units.length} new offices ready to import</p>
              <div className="table-scroll">
                <table className="table">
                  <thead>
                    <tr><th>Office</th><th>District</th><th>Code</th></tr>
                  </thead>
                  <tbody>
                    {preview.units.map((u) => (
                      <tr key={u.id}>
                        <td>{u.name}</td>
                        <td>{u.district || u.locationKind}{u.locationKind === 'Unverified' ? ' (unverified)' : ''}</td>
                        <td className="mono">{u.officeCode || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}

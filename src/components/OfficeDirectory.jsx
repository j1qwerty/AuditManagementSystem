import { useMemo, useState } from 'react'
import { DataTable, Badge, Modal, KV, StatCard } from './ui'
import { officeRows } from '../lib/officeDirectory.js'
import { UP_DISTRICT_RECORDS } from '../lib/upDirectory.js'
import { navigate } from '../lib/router'
import { fmtDate } from '../lib/utils'
import { Building2, CheckCircle2, MapPin } from 'lucide-react'

export default function OfficeDirectory({ departments }) {
  const [district, setDistrict] = useState('all')
  const [department, setDepartment] = useState('all')
  const [status, setStatus] = useState('all')
  const [division, setDivision] = useState('all')
  const [type, setType] = useState('all')
  const [detailId, setDetailId] = useState(null)

  const all = useMemo(() => officeRows(departments), [departments])
  const districts = useMemo(
    () =>
      [...new Map([...UP_DISTRICT_RECORDS, ...all.map((u) => u.districtRecord).filter(Boolean)].map((d) => [d.id, d])).values()].sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    [all]
  )
  const detail = all.find((u) => u.id === detailId)
  const divisions = [...new Set(all.map((u) => u.division).filter(Boolean))].sort()
  const types = [...new Set(all.map((u) => u.officeType))].sort()

  const rows = all.filter(
    (u) =>
      (department === 'all' || u.departmentId === department) &&
      (division === 'all' || u.division === division) &&
      (type === 'all' || u.officeType === type) &&
      (status === 'all' || u.status === status) &&
      (district === 'all' || (district === 'none' && !u.districtId) || u.districtId === district)
  )

  return (
    <div>
      <div className="grid grid-3 mb-3">
        <StatCard label="Registered offices" icon={<Building2 size={18} color="#70428a" />} value={all.length} strip="#8b53ac" />
        <StatCard label="Active offices" icon={<CheckCircle2 size={18} color="#0f9d6e" />} value={all.filter((u) => u.status === 'Active').length} strip="#0f9d6e" onClick={() => setStatus('Active')} />
        <StatCard label="Districts represented" icon={<MapPin size={18} color="#036dc9" />} value={new Set(all.filter((u) => u.districtRecord?.verified).map((u) => u.districtId)).size} strip="#0488fb" />
      </div>

      <p className="muted small mb-3">
        75 canonical UP districts; office and custom district records are local prototype data, not an official auditee register. Open a department to edit or preview an office import.
      </p>

      <DataTable
        rows={rows}
        columns={[
          {
            key: 'name',
            label: 'Office',
            sortable: true,
            render: (u) => (
              <div>
                <div className="cell-strong">{u.name}</div>
                <div className="cell-sub">{u.officeType} · {u.officeCode || 'No office code'}</div>
              </div>
            )
          },
          { key: 'departmentName', label: 'Department', sortable: true },
          {
            key: 'district',
            label: 'District / division',
            sortable: true,
            render: (u) => (
              <div>
                <div>{u.district || u.locationKind}</div>
                <div className="cell-sub">{u.division || (u.districtId ? 'Unverified district' : 'No district')}</div>
              </div>
            )
          },
          { key: 'ddoCode', label: 'DDO code', sortable: true, render: (u) => <span className="mono">{u.ddoCode || '—'}</span> },
          { key: 'status', label: 'Status', sortable: true, render: (u) => <Badge kind={u.status}>{u.status}</Badge> },
          {
            key: '__actions',
            label: '',
            render: (u) => (
              <div className="row-actions">
                <button className="btn btn-secondary btn-sm" onClick={() => setDetailId(u.id)}>View office</button>
                <button className="btn btn-secondary btn-sm" onClick={() => navigate('/department/' + u.departmentId)}>Open department</button>
              </div>
            )
          }
        ]}
        searchKeys={['name', 'departmentName', 'departmentCode', 'officeType', 'officeCode', 'ddoCode', 'district', 'division', 'id']}
        searchPlaceholder="Search offices…"
        filters={[
          { value: department, onChange: setDepartment, options: [{ value: 'all', label: 'All departments' }, ...departments.map((d) => ({ value: d.id, label: d.name }))] },
          { value: district, onChange: setDistrict, options: [{ value: 'all', label: 'All districts' }, { value: 'none', label: 'No district' }, ...districts.map((d) => ({ value: d.id, label: d.name + (d.verified ? '' : ' (unverified)') }))] },
          { value: status, onChange: setStatus, options: [{ value: 'all', label: 'All statuses' }, { value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }] },
          { label: 'Division', value: division, onChange: setDivision, options: [{ value: 'all', label: 'All divisions' }, ...divisions.map((value) => ({ value, label: value }))] },
          { label: 'Office type', value: type, onChange: setType, options: [{ value: 'all', label: 'All office types' }, ...types.map((value) => ({ value, label: value }))] }
        ]}
        toolbarExtra={
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => { setDepartment('all'); setDistrict('all'); setDivision('all'); setStatus('all'); setType('all') }}
          >
            Reset filters
          </button>
        }
        csvName="office-directory"
        emptyTitle="No offices match"
      />

      {detail && (
        <Modal
          open
          title={detail.name}
          sub={detail.departmentName}
          size="md"
          onClose={() => setDetailId(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setDetailId(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => navigate('/department/' + detail.departmentId)}>Open department</button>
            </>
          }
        >
          <div className="mb-3"><Badge kind={detail.status}>{detail.status}</Badge></div>
          <KV
            rows={[
              ['Office type', detail.officeType],
              ['Office code', detail.officeCode || '—'],
              ['DDO code', detail.ddoCode || '—'],
              ['District', detail.district || detail.locationKind || '—'],
              ['Division', detail.division || '—'],
              ['Officer', detail.head || '—'],
              ['Staff', <span className="num">{(detail.staffCount || 0).toLocaleString('en-IN')}</span>],
              ['Valid from', detail.validFrom ? fmtDate(detail.validFrom) : '—'],
              ['Valid through', detail.validTo ? fmtDate(detail.validTo) : '—']
            ]}
          />
        </Modal>
      )}
    </div>
  )
}

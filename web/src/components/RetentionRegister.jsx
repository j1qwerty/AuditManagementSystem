import { useState } from 'react'
import { useData } from '../context/DataContext'
import { RETENTION_STORES, retentionCommand, eligibleArchive } from '../lib/retentionRegistry.js'
import { SectionTitle, Modal, StatCard, DataTable, Badge, KV } from './ui'
import { fmtDate, fmtDateTime } from '../lib/utils'
import { Archive, BookmarkCheck, Shield } from 'lucide-react'

const STORE_NAMES = {
  documents: 'Documents',
  audits: 'Audits',
  findings: 'Findings',
  reports: 'Audit reports',
  committees: 'Committees',
  committeeMeetings: 'Committee meetings',
  departmentReturns: 'Department returns',
  returnConsolidations: 'Consolidations',
  returnDirectives: 'State directives',
  correspondence: 'Correspondence',
  ruleReferences: 'Rule references'
}

export default function RetentionRegister() {
  const { data, guardedRecord, toast } = useData()
  const [store, setStore] = useState('reports')
  const [id, setId] = useState('')
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [viewId, setViewId] = useState(null)
  const [filter, setFilter] = useState('all')

  const all = data.retentionRecords || []
  const viewed = all.find((x) => x.id === viewId)
  const recordName = (x) => {
    const record = (data[x.store] || []).find((r) => r.id === x.recordId)
    return record?.title || record?.name || record?.subject || record?.reference || x.recordId
  }
  const records = data[store] || []
  const selected = records.find((x) => x.id === id)
  const entry = (data.retentionRecords || []).find((x) => x.id === store + ':' + id)

  const open = (action) =>
    setForm({
      id: store + ':' + id,
      store,
      recordId: id,
      revision: entry?.revision || 0,
      action,
      permanent: !!entry?.permanent,
      retainUntil: entry?.retainUntil || '',
      reason: '',
      reference: entry?.policyReference || ''
    })

  const patch = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const save = async () => {
    setBusy(true)
    try {
      await guardedRecord(
        'retentionRecords',
        form.id,
        [form.store],
        (old, rows, write, actor) => retentionCommand(old, form, rows, actor),
        { logAction: 'Retention ' + form.action, logDetail: form.id, logRemarks: form.reason }
      )
      setForm(null)
      toast('Retention history recorded.')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-3">
      <div className="grid grid-3 mb-3">
        <StatCard label="Retention designations" icon={<BookmarkCheck size={18} color="#70428a" />} value={all.length} strip="#8b53ac" onClick={() => setFilter('all')} />
        <StatCard label="Archived" icon={<Archive size={18} color="#036dc9" />} value={all.filter((x) => x.archived).length} strip="#0488fb" onClick={() => setFilter('archived')} />
        <StatCard label="Permanent" icon={<Shield size={18} color="#0f9d6e" />} value={all.filter((x) => x.permanent).length} strip="#0f9d6e" onClick={() => setFilter('permanent')} />
      </div>

      <section className="card mb-3">
        <div className="card-head">
          <div>
            <h3>Retention and archive register</h3>
            <span className="hint">Administrative designation only — no automatic destruction</span>
          </div>
        </div>
        <div className="card-pad">
          <p className="muted small mb-3">
            Record only a documented departmental policy. Archive is an administrative designation, not deletion or a change to the signed record. Existing source pages remain available.
          </p>
          <div className="grid grid-2 mb-3" style={{ gap: 12 }}>
            <label className="field">
              Collection
              <select className="select" value={store} onChange={(e) => { setStore(e.target.value); setId('') }}>
                {RETENTION_STORES.filter((s) => s !== 'committeeMeetings').map((s) => <option key={s} value={s}>{STORE_NAMES[s] || s}</option>)}
              </select>
            </label>
            <label className="field">
              Record
              <select className="select" value={id} onChange={(e) => setId(e.target.value)}>
                <option value="">Choose record</option>
                {records.map((r) => <option key={r.id} value={r.id}>{r.title || r.name || r.reference || r.id}</option>)}
              </select>
            </label>
          </div>

          {selected && (
            <div className="sub-item">
              <div className="action-row mb-2">
                <button className="btn btn-primary btn-sm" onClick={() => open('designate')}>Record retention policy</button>
                {entry && (entry.archived || eligibleArchive(store, selected)) && (
                  <button className="btn btn-secondary btn-sm" onClick={() => open(entry.archived ? 'restore' : 'archive')}>
                    {entry.archived ? 'Restore designation' : 'Designate archived'}
                  </button>
                )}
              </div>
              {entry && (
                <>
                  <p className="small bold mb-2">
                    {entry.permanent ? 'Permanent' : fmtDate(entry.retainUntil)} · <span className="mono">{entry.policyReference}</span> · {entry.archived ? 'Archive designated' : 'Active'}
                  </p>
                  <div className="sub-item-list">
                    {entry.history.map((h, i) => (
                      <div className="sub-item-white small muted" key={i}>
                        <strong style={{ color: 'var(--text)' }}>{h.action}</strong> · {fmtDateTime(h.at)} · {h.reference}
                        {h.reason ? ` · ${h.reason}` : ''}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </section>

      <DataTable
        rows={all.filter((x) => filter === 'all' || (filter === 'archived' ? x.archived : filter === 'permanent' ? x.permanent : !x.archived))}
        columns={[
          { key: 'recordId', label: 'Record', render: recordName, sort: recordName },
          { key: 'store', label: 'Collection', render: (x) => STORE_NAMES[x.store] || x.store },
          { key: 'retainUntil', label: 'Retention', render: (x) => (x.permanent ? 'Permanent' : fmtDate(x.retainUntil)) },
          { key: 'policyReference', label: 'Policy reference', render: (x) => <span className="mono">{x.policyReference}</span> },
          { key: 'archived', label: 'Designation', render: (x) => <Badge kind={x.archived ? 'Archived' : 'Active'}>{x.archived ? 'Archived' : 'Active'}</Badge> }
        ]}
        actions={(x) => <button className="btn btn-secondary btn-sm" onClick={() => setViewId(x.id)}>View</button>}
        rowClick={(x) => setViewId(x.id)}
        searchKeys={[recordName, 'policyReference', 'recordId']}
        filters={[
          {
            label: 'Retention designation',
            value: filter,
            onChange: setFilter,
            options: [
              { value: 'all', label: 'All designations' },
              { value: 'archived', label: 'Archived' },
              { value: 'active', label: 'Active' },
              { value: 'permanent', label: 'Permanent' }
            ]
          }
        ]}
        csvName="retention-register"
        emptyTitle="No recorded designations"
      />
      <p className="small muted mt-2 mb-0">Designations and their histories are included in backups.</p>

      {viewed && (
        <Modal
          open
          size="lg"
          title="Retention details"
          sub={recordName(viewed)}
          onClose={() => setViewId(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setViewId(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => { setStore(viewed.store); setId(viewed.recordId); setViewId(null) }}>
                Select this record
              </button>
            </>
          }
        >
          <KV
            rows={[
              ['Collection', STORE_NAMES[viewed.store] || viewed.store],
              ['Record reference', <span className="mono">{viewed.recordId}</span>],
              ['Retention', viewed.permanent ? 'Permanent' : fmtDate(viewed.retainUntil)],
              ['Policy', viewed.policyReference],
              ['Designation', <Badge kind={viewed.archived ? 'Archived' : 'Active'}>{viewed.archived ? 'Archived' : 'Active'}</Badge>],
              ['Revision', viewed.revision]
            ]}
          />
          <SectionTitle>History</SectionTitle>
          <div className="sub-item-list">
            {(viewed.history || []).slice().reverse().map((h, i) => (
              <div className="sub-item" key={i}>
                <div className="bold small">{h.action}</div>
                <p className="small muted mb-0 mt-1">
                  {fmtDateTime(h.at)} · {data.users.find((u) => u.id === h.by)?.name || h.by} · {h.reference}
                  {h.reason ? ` · ${h.reason}` : ''}
                </p>
              </div>
            ))}
          </div>
        </Modal>
      )}

      <Modal
        open={!!form}
        title="Documented retention action"
        onClose={() => !busy && setForm(null)}
        footer={
          <>
            <button className="btn btn-secondary" disabled={busy} onClick={() => setForm(null)}>Cancel</button>
            <button className="btn btn-primary" disabled={busy} onClick={save}>Record action</button>
          </>
        }
      >
        {form && (
          <div className="flex-col" style={{ gap: 12 }}>
            {form.action === 'designate' && (
              <>
                <label className="field">
                  Retain until
                  <input className="input" type="date" disabled={form.permanent} value={form.retainUntil} onChange={(e) => patch('retainUntil', e.target.value)} />
                </label>
                <label className="checkbox-row">
                  <input type="checkbox" checked={form.permanent} onChange={(e) => patch('permanent', e.target.checked)} />
                  Permanent retention
                </label>
              </>
            )}
            <label className="field">
              Approved policy reference
              <input className="input" value={form.reference} onChange={(e) => patch('reference', e.target.value)} />
            </label>
            <label className="field">
              Reason
              <textarea className="textarea" value={form.reason} onChange={(e) => patch('reason', e.target.value)} />
            </label>
          </div>
        )}
      </Modal>
    </div>
  )
}

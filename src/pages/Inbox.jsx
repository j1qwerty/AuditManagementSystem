import { useState } from 'react'
import { ClipboardList, Clock, Mail, Flag, Download, Plus } from 'lucide-react'
import WordRecordButton from '../components/WordRecordButton.jsx'
import { correspondenceWord } from '../lib/supportingDocuments.js'
import { useData } from '../context/DataContext'
import { taskInbox, checklistHandover } from '../lib/taskInbox.js'
import { correspondenceCommand, officeParty } from '../lib/correspondenceRules.js'
import { validateAttachment } from '../lib/documentRules.js'
import { getQuery, navigate, useRoute } from '../lib/router'
import { uid, fmtDate, fmtDateTime } from '../lib/utils'
import { PageHead, DataTable, SectionTitle, Modal, Badge, StatCard, KV } from '../components/ui'
import { downloadEvidence } from '../lib/evidenceFiles.js'

export default function Inbox() {
  const { data, currentUser, can, guardedRecord, readFile, toast } = useData()
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [files, setFiles] = useState([])
  const [filter, setFilter] = useState('all')
  const [letterFilter, setLetterFilter] = useState('all')

  const tasks = taskInbox(data, currentUser)
  const letters = data.correspondence || []
  const targets = data.correspondenceOptions || []
  useRoute()
  const selected = letters.find((c) => c.id === getQuery().get('letter'))

  const patch = (k, v) => setForm((x) => ({ ...x, [k]: v }))

  const openLetter = () => {
    setFiles([])
    setForm({
      action: 'dispatch',
      id: uid('letter'),
      revision: 0,
      target: '',
      reference: '',
      subject: '',
      body: '',
      dueDate: '',
      reason: ''
    })
  }

  const save = async () => {
    setBusy(true)
    try {
      if (form.action === 'handover') {
        await guardedRecord(
          'audits',
          form.auditId,
          ['departments'],
          (old, rows, write, actor) => checklistHandover(old, form, rows, actor),
          {
            logAction: 'Checklist handover / internal deadline',
            logDetail: form.itemId,
            logRemarks: form.reason
          }
        )
      } else {
        const blobs = files.map((blob) => {
          validateAttachment(blob, 20)
          return { id: uid('letter-file'), name: blob.name, blob }
        })
        const target = targets.find((t) => t.appointmentId === form.target)
        await guardedRecord(
          'correspondence',
          form.id,
          ['departments', 'audits', 'files', 'notifications'],
          (old, rows, write, actor) => {
            const result = correspondenceCommand(
              old,
              {
                ...form,
                recipientId: target?.userId,
                recipientAppointmentId: target?.appointmentId,
                attachments: blobs.map(({ id, name }) => ({ id, name }))
              },
              rows,
              actor
            )
            blobs.forEach((b) => write('files', b))
            if (result.notice) write('notifications', result.notice)
            return result.letter
          },
          {
            logAction: 'Official correspondence ' + form.action,
            logDetail: form.reference,
            logRemarks: form.reason,
            refreshStores: ['notifications']
          }
        )
      }
      setForm(null)
      setFiles([])
      toast('Official action recorded.')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const visibleTasks = tasks.filter((t) => filter === 'all' || t.overdue)
  const visibleLetters = letters.filter((c) =>
    letterFilter === 'all'
      ? true
      : letterFilter === 'incoming'
        ? c.recipient?.userId === currentUser.id
        : letterFilter === 'outgoing'
          ? c.sender?.userId === currentUser.id
          : c.status === letterFilter
  )

  const scrollToLetters = (nextFilter) => {
    setLetterFilter(nextFilter)
    document.getElementById('official-correspondence')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div>
      <PageHead
        title="My Tasks"
        sub="Live tasks derived from source records alongside official office correspondence"
        actions={
          officeParty(currentUser, data, 'correspondence.issue') && (
            <button className="btn btn-primary" onClick={openLetter}>
              <Plus size={15} /> Official correspondence
            </button>
          )
        }
      />

      <div className="grid grid-4 mb-3">
        <StatCard
          label="Pending work"
          icon={<ClipboardList size={15} />}
          value={tasks.length}
          strip="#8b53ac"
          onClick={() => setFilter('all')}
        />
        <StatCard
          label="Overdue tasks"
          icon={<Clock size={15} />}
          value={tasks.filter((t) => t.overdue).length}
          strip="#e0364f"
          onClick={() => setFilter('overdue')}
        />
        <StatCard
          label="Incoming letters"
          icon={<Mail size={15} />}
          value={letters.filter((c) => c.recipient?.userId === currentUser.id).length}
          strip="#0488fb"
          onClick={() => scrollToLetters('incoming')}
        />
        <StatCard
          label="Awaiting receipt"
          icon={<Flag size={15} />}
          value={letters.filter((c) => c.status === 'Dispatched').length}
          strip="#d97706"
          onClick={() => scrollToLetters('Dispatched')}
        />
      </div>

      <section className="mb-3">
        <SectionTitle hint={`${tasks.length} live item${tasks.length === 1 ? '' : 's'}`}>
          Pending work
        </SectionTitle>
        <p className="small muted mb-2">
          Tasks clear automatically once their source action is completed. Only authorized checklist assignments can be handed over here.
        </p>
        <DataTable
          rows={visibleTasks}
          columns={[
            {
              key: 'type',
              label: 'Task',
              sortable: true,
              render: (t) => <span className="cell-strong">{t.type}</span>
            },
            { key: 'title', label: 'Record', sortable: true },
            {
              key: 'dueDate',
              label: 'Due',
              sortable: true,
              render: (t) => (t.dueDate ? fmtDate(t.dueDate) : <span className="muted">Not specified</span>)
            },
            {
              key: 'priority',
              label: 'Priority',
              sortable: true,
              render: (t) => <Badge kind={t.priority}>{t.priority}</Badge>
            },
            {
              key: 'overdue',
              label: 'State',
              sortable: true,
              render: (t) => <Badge kind={t.overdue ? 'Overdue' : 'Pending'}>{t.overdue ? 'Overdue' : 'Pending'}</Badge>
            }
          ]}
          actions={(t) => (
            <div className="action-row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn btn-primary btn-sm" onClick={() => navigate(t.link)}>
                Open work
              </button>
              {t.delegable && (
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    setForm({
                      action: 'handover',
                      auditId: t.auditId,
                      itemId: t.entityId,
                      revision: t.sourceRevision,
                      assignee: t.ownerId,
                      dueDate: t.dueDate,
                      reason: ''
                    })
                  }
                >
                  Handover / deadline
                </button>
              )}
            </div>
          )}
          actionsLabel="Action"
          searchKeys={['type', 'title', 'priority', 'dueDate']}
          searchPlaceholder="Search pending tasks…"
          filters={[
            {
              label: 'Pending work filter',
              value: filter,
              onChange: setFilter,
              options: [
                { value: 'all', label: 'All pending' },
                { value: 'overdue', label: 'Overdue only' }
              ]
            }
          ]}
          onReset={() => setFilter('all')}
          csvName="pending-work"
          emptyTitle="No matching pending tasks"
          emptySub="You are all caught up for the selected filter."
        />
      </section>

      <section id="official-correspondence">
        <SectionTitle hint={`${letters.length} letter${letters.length === 1 ? '' : 's'}`}>
          Official correspondence
        </SectionTitle>
        {currentUser.role === 'admin' && (
          <div className="callout info mb-2">
            Administrator oversight includes every letter. Dispatch and receipt require a registered sender or receiving office appointment.
          </div>
        )}
        <p className="small muted mb-2">
          Local outgoing and incoming references, exact office appointments, attachments and explicit receipt records (separate from private messages).
        </p>
        <DataTable
          rows={visibleLetters}
          columns={[
            {
              key: 'reference',
              label: 'Outgoing ref',
              sortable: true,
              render: (c) => <span className="mono bold">{c.reference}</span>
            },
            {
              key: 'subject',
              label: 'Subject',
              sortable: true,
              render: (c) => <span className="cell-strong">{c.subject}</span>
            },
            { key: 'sender', label: 'From', sort: (c) => c.sender?.unitName || '', render: (c) => c.sender.unitName },
            { key: 'recipient', label: 'To', sort: (c) => c.recipient?.unitName || '', render: (c) => c.recipient.unitName },
            {
              key: 'status',
              label: 'Receipt status',
              sortable: true,
              render: (c) => <Badge kind={c.status}>{c.status}</Badge>
            }
          ]}
          actions={(c) => (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => navigate('/inbox?letter=' + encodeURIComponent(c.id))}
            >
              View letter
            </button>
          )}
          actionsLabel="Open"
          searchKeys={['reference', 'subject', (c) => c.sender?.unitName, (c) => c.recipient?.unitName]}
          searchPlaceholder="Search correspondence…"
          filters={[
            {
              label: 'Correspondence filter',
              value: letterFilter,
              onChange: setLetterFilter,
              options: [
                { value: 'all', label: 'All correspondence' },
                { value: 'incoming', label: 'Incoming' },
                { value: 'outgoing', label: 'Outgoing' },
                ...['Dispatched', 'Acknowledged', 'Declined'].map((value) => ({ value, label: value }))
              ]
            }
          ]}
          onReset={() => setLetterFilter('all')}
          rowClick={(c) => navigate('/inbox?letter=' + encodeURIComponent(c.id))}
          csvName="official-correspondence"
          emptyTitle="No correspondence records"
          emptySub="Dispatched and received official letters appear here."
        />
      </section>

      {selected && (
        <Modal
          open
          size="lg"
          title={selected.subject}
          sub={selected.reference}
          onClose={() => navigate('/inbox')}
          footer={
            <div className="action-row" style={{ width: '100%', justifyContent: 'space-between' }}>
              <div className="action-row">
                {selected.dispatchedAt && (
                  <WordRecordButton
                    title={selected.reference + ' ' + selected.subject}
                    blocks={() => correspondenceWord(selected)}
                    label="Correspondence Word (.docx)"
                  />
                )}
              </div>
              <div className="action-row">
                {selected.status === 'Dispatched' &&
                  selected.recipient.userId === currentUser.id &&
                  can('correspondence.receive') && (
                    <>
                      <button
                        className="btn btn-secondary"
                        onClick={() => {
                          navigate('/inbox')
                          setFiles([])
                          setForm({
                            action: 'decline',
                            id: selected.id,
                            revision: selected.revision,
                            reason: '',
                            reference: ''
                          })
                        }}
                      >
                        Decline with reason
                      </button>
                      <button
                        className="btn btn-primary"
                        onClick={() => {
                          navigate('/inbox')
                          setFiles([])
                          setForm({
                            action: 'acknowledge',
                            id: selected.id,
                            revision: selected.revision,
                            reason: '',
                            reference: ''
                          })
                        }}
                      >
                        Record receipt
                      </button>
                    </>
                  )}
                <button className="btn btn-secondary" onClick={() => navigate('/inbox')}>
                  Close
                </button>
              </div>
            </div>
          }
        >
          <div className="action-row mb-3">
            <Badge kind={selected.status}>{selected.status}</Badge>
            <span className="tag mono">{selected.reference}</span>
          </div>

          <div className="sub-item mb-3">
            <KV
              rows={[
                ['From', `${selected.sender.name} · ${selected.sender.unitName}`],
                ['To', `${selected.recipient.name} · ${selected.recipient.unitName}`],
                ['Dispatch date', fmtDateTime(selected.dispatchedAt)],
                ['Response due', selected.dueDate ? fmtDate(selected.dueDate) : 'Not specified']
              ]}
            />
          </div>

          <SectionTitle>Official communication</SectionTitle>
          <div className="sub-item-white mb-3">
            <p className="notice-text" style={{ margin: 0 }}>
              {selected.body}
            </p>
          </div>

          {(selected.attachments || []).length > 0 && (
            <div className="mb-3">
              <SectionTitle hint={`${selected.attachments.length} file${selected.attachments.length === 1 ? '' : 's'}`}>
                Attachments
              </SectionTitle>
              <div className="sub-item-list">
                {selected.attachments.map((f) => (
                  <div key={f.id} className="sub-item flex-between">
                    <span className="small bold ellipsis">{f.name}</span>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={async () => {
                        try {
                          await downloadEvidence(await readFile(f.id), f.name)
                        } catch (e) {
                          toast(e.message, 'error')
                        }
                      }}
                    >
                      <Download size={13} /> Download
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selected.receipt && (
            <div className="callout success">
              <strong>Receipt recorded:</strong> {selected.receipt.reference}
              {selected.receipt.reason ? ` · ${selected.receipt.reason}` : ''}
            </div>
          )}
        </Modal>
      )}

      <Modal
        open={!!form}
        size="lg"
        title={form?.action === 'handover' ? 'Checklist handover and internal deadline' : 'Official correspondence'}
        onClose={() => !busy && setForm(null)}
        footer={
          <>
            <button className="btn btn-secondary" disabled={busy} onClick={() => setForm(null)}>
              Cancel
            </button>
            <button className="btn btn-primary" disabled={busy} onClick={save}>
              {busy ? 'Recording…' : 'Record action'}
            </button>
          </>
        }
      >
        {form && (
          <div className="form-grid">
            {form.action === 'handover' ? (
              <>
                <div className="field">
                  <label>Assigned officer</label>
                  <select
                    className="select"
                    value={form.assignee || ''}
                    onChange={(e) => patch('assignee', e.target.value)}
                  >
                    {data.users
                      .filter(
                        (u) =>
                          [
                            data.audits.find((a) => a.id === form.auditId)?.leadAuditorId,
                            ...(data.audits.find((a) => a.id === form.auditId)?.team || []).map((t) => t.userId)
                          ].includes(u.id) && u.status === 'Active'
                      )
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="field">
                  <label>Internal deadline</label>
                  <input
                    type="date"
                    className="input"
                    value={form.dueDate}
                    onChange={(e) => patch('dueDate', e.target.value)}
                  />
                </div>
              </>
            ) : (
              <>
                <div className="field">
                  <label>Official reference</label>
                  <input
                    className="input"
                    value={form.reference}
                    onChange={(e) => patch('reference', e.target.value)}
                    placeholder="e.g. DIR/AUD/2025/041"
                  />
                </div>
                {form.action === 'dispatch' && (
                  <>
                    <div className="field">
                      <label>Requested reply date (optional)</label>
                      <input
                        type="date"
                        className="input"
                        value={form.dueDate}
                        onChange={(e) => patch('dueDate', e.target.value)}
                      />
                    </div>
                    <div className="field span-all">
                      <label>Receiving office appointment</label>
                      <select
                        className="select"
                        value={form.target}
                        onChange={(e) => patch('target', e.target.value)}
                      >
                        <option value="">Choose exact recipient</option>
                        {targets.map((t) => (
                          <option key={t.appointmentId} value={t.appointmentId}>
                            {t.departmentName} · {t.unitName} · {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field span-all">
                      <label>Subject</label>
                      <input
                        className="input"
                        value={form.subject}
                        onChange={(e) => patch('subject', e.target.value)}
                        placeholder="Concise subject of the official letter"
                      />
                    </div>
                    <div className="field span-all">
                      <label>Official message</label>
                      <textarea
                        className="textarea wide"
                        value={form.body}
                        onChange={(e) => patch('body', e.target.value)}
                        placeholder="Enter full communication text…"
                      />
                    </div>
                    <div className="field span-all">
                      <label>Attachments</label>
                      <input
                        type="file"
                        className="input para-file-input"
                        multiple
                        onChange={(e) => setFiles([...e.target.files])}
                      />
                      {files.length > 0 && (
                        <span className="help">{files.length} file{files.length === 1 ? '' : 's'} selected</span>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
            <div className="field span-all">
              <label>Reason / remarks</label>
              <textarea
                className="textarea"
                value={form.reason}
                onChange={(e) => patch('reason', e.target.value)}
                placeholder="Recorded in the activity log and official trail"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

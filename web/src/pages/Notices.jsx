import { useEffect, useState } from 'react'
import { CheckCircle2, Clock, Send, X } from 'lucide-react'
import { useData } from '../context/DataContext'
import { PageHead, Modal, UserPicker, Tabs, Empty, Badge } from '../components/ui'
import { canBroadcast, noticeAuthority, NOTICE_PRIORITIES, sortNoticesNewest } from '../lib/noticeRules'
import { navigate } from '../lib/router'
import { uid, fmtDateTime } from '../lib/utils'
import { ROLES } from '../lib/permissions'
import { BellIcon } from '@solar-icons/react/linear/bell'

const priorityTone = (p) => (p === 'Urgent' ? 'danger' : p === 'Important' ? 'warning' : 'info')

export default function Notices({ noticeId }) {
  const { data, currentUser, usersNamed, noticeMutation, toast } = useData()
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [priority, setPriority] = useState('all')
  const [compose, setCompose] = useState(false)
  const [cancel, setCancel] = useState(null)
  const [busy, setBusy] = useState(false)

  const allowed = canBroadcast(currentUser, data.rolePermissions)
  const canSchedule = noticeAuthority(currentUser, 'schedule', data)
  const canCancel = noticeAuthority(currentUser, 'cancel', data)
  const eligible = data.noticeRecipientOptions || []
  const notices = data.notices || []
  const received = notices.filter((n) => n.status === 'Sent' && n.recipientIds.includes(currentUser.id))
  const managed = notices.filter((n) => n.senderId === currentUser.id || currentUser.role === 'admin')
  const selected = notices.find((n) => n.id === noticeId)
  const unread = received.filter((n) => !(n.readBy || []).includes(currentUser.id)).length

  useEffect(() => {
    if (
      selected?.status === 'Sent' &&
      selected.recipientIds.includes(currentUser.id) &&
      !(selected.readBy || []).includes(currentUser.id)
    ) {
      noticeMutation(selected.id, 'read').catch((e) => toast(e.message, 'error'))
    }
  }, [selected?.id, selected?.status, currentUser.id, noticeMutation])

  const lists = {
    all: notices,
    received,
    sent: managed.filter((n) => n.status === 'Sent'),
    scheduled: managed.filter((n) => n.status === 'Scheduled'),
    cancelled: managed.filter((n) => n.status === 'Cancelled')
  }
  const effectiveTab = allowed || ['all', 'received'].includes(tab) ? tab : 'all'
  const rows = sortNoticesNewest(
    (lists[effectiveTab] || []).filter(
      (n) =>
        (priority === 'all' || n.priority === priority) &&
        (!q.trim() ||
          [n.title, n.body, n.senderName].some((t) =>
            String(t || '').toLowerCase().includes(q.trim().toLowerCase())
          ))
    )
  )

  const closeDetail = () => navigate('/notices')
  const cancelAction = async () => {
    setBusy(true)
    try {
      await noticeMutation(cancel.id, 'cancel', { revision: cancel.revision || 0 })
      setCancel(null)
      toast('Scheduled notice cancelled')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHead
        title="Notices & Circulars"
        sub="Official announcements, corrigenda, and broadcast directives"
        actions={
          allowed && (
            <button className="btn btn-primary" onClick={() => setCompose(true)}>
              <BellIcon size={16} /> New notice
            </button>
          )
        }
      />

      <Tabs
        tabs={[
          { key: 'all', label: 'All notices', count: lists.all.length },
          { key: 'received', label: 'Received', count: unread },
          ...(allowed
            ? [
                { key: 'sent', label: 'Sent', count: lists.sent.length },
                { key: 'scheduled', label: 'Scheduled', count: lists.scheduled.length },
                { key: 'cancelled', label: 'Cancelled', count: lists.cancelled.length }
              ]
            : [])
        ]}
        active={effectiveTab}
        onChange={setTab}
      />

      <div className="filter-panel flex wrap" style={{ gap: 10 }}>
        <input
          className="input"
          style={{ flex: '1 1 240px', maxWidth: 360 }}
          aria-label="Search notices"
          placeholder="Search notices by subject, sender, or body…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          className="select"
          style={{ width: 'auto', minWidth: 150 }}
          aria-label="Priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        >
          <option value="all">All priorities</option>
          {NOTICE_PRIORITIES.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <div style={{ flex: 1 }} />
        <span className="table-count-pill">
          {rows.length} notice{rows.length === 1 ? '' : 's'}
        </span>
      </div>

      {!rows.length && <Empty title="No notices" sub="Notices in this section will appear here." />}

      <div className="flex-col" style={{ gap: 12 }}>
        {rows.map((n) => {
          const isRecipient = n.status === 'Sent' && n.recipientIds.includes(currentUser.id)
          const isManaged = managed.some((item) => item.id === n.id)
          const unreadNotice = isRecipient && !(n.readBy || []).includes(currentUser.id)
          const acked = (n.acknowledgedBy || []).some((x) => x.userId === currentUser.id)

          return (
            <article key={n.id} className={'card card-pad notice-card ' + (n.priority === 'Urgent' ? 'urgent' : '')}>
              <div className="flex-between wrap" style={{ gap: 8 }}>
                <div className="action-row">
                  <span className={`badge ${priorityTone(n.priority)}`}>{n.priority}</span>
                  <Badge kind={n.status}>{n.status}</Badge>
                  {unreadNotice && <span className="badge purple">Unread</span>}
                </div>
                <span className="muted small">
                  {n.status === 'Sent'
                    ? fmtDateTime(n.sentAt)
                    : n.scheduledAt
                      ? `Scheduled: ${fmtDateTime(n.scheduledAt)}`
                      : fmtDateTime(n.createdAt)}
                </span>
              </div>

              <h3 style={{ margin: '10px 0 3px', fontSize: 15.5 }}>{n.title}</h3>
              <div className="muted small mb-2">
                {n.senderName} · {ROLES[n.senderRole]?.label || n.senderRole}
              </div>

              <p className="notice-text notice-preview" style={{ color: 'var(--text-2)', marginBottom: 10 }}>
                {n.body}
              </p>

              <div className="flex-between wrap" style={{ gap: 10, paddingTop: 10, borderTop: '1px dashed var(--border)' }}>
                <div className="action-row small muted">
                  {isManaged && (
                    <span>
                      {n.recipientIds.length} recipient{n.recipientIds.length === 1 ? '' : 's'}
                      {n.status === 'Sent' ? ` · ${(n.readBy || []).length} opened` : ''}
                    </span>
                  )}
                  {n.acknowledgmentRequired && (
                    <span className={acked ? 'badge success' : isRecipient ? 'badge warning' : 'badge neutral'}>
                      {acked
                        ? 'Acknowledged'
                        : isRecipient
                          ? 'Acknowledgment required'
                          : `${(n.acknowledgedBy || []).length} acknowledged`}
                    </span>
                  )}
                </div>
                <div className="action-row">
                  <button className="btn btn-secondary btn-sm" onClick={() => navigate('/notices/' + n.id)}>
                    Read more
                  </button>
                  {n.status === 'Scheduled' && canCancel && (
                    <button className="btn btn-ghost btn-sm" onClick={() => setCancel(n)}>
                      Cancel schedule
                    </button>
                  )}
                  {n.status === 'Scheduled' && canSchedule && n.senderId === currentUser.id && (
                    <button className="btn btn-secondary btn-sm" onClick={() => setCompose({ initial: n })}>
                      Edit schedule
                    </button>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>

      {noticeId && (
        <Modal
          open
          onClose={closeDetail}
          title={selected?.title || 'Notice unavailable'}
          sub={
            selected
              ? `${selected.senderName} · ${ROLES[selected.senderRole]?.label || selected.senderRole}`
              : 'This notice is not available to your account.'
          }
          size="lg"
          footer={
            <button className="btn btn-secondary" onClick={closeDetail}>
              Close
            </button>
          }
        >
          {selected && (
            <>
              <div className="action-row mb-3">
                <span className={`badge ${priorityTone(selected.priority)}`}>{selected.priority}</span>
                <Badge kind={selected.status}>{selected.status}</Badge>
                <span className="muted small">
                  {fmtDateTime(selected.sentAt || selected.scheduledAt || selected.createdAt)}
                </span>
              </div>

              <div className="sub-item-white notice-text mb-3">{selected.body}</div>

              {selected.acknowledgmentRequired && selected.recipientIds.includes(currentUser.id) && (
                <div className="mb-3">
                  {(selected.acknowledgedBy || []).some((x) => x.userId === currentUser.id) ? (
                    <span className="badge success">
                      <CheckCircle2 size={13} /> Acknowledged
                    </span>
                  ) : (
                    <button
                      className="btn btn-primary"
                      onClick={() =>
                        noticeMutation(selected.id, 'acknowledge')
                          .then(() => toast('Notice acknowledged'))
                          .catch((e) => toast(e.message, 'error'))
                      }
                    >
                      Acknowledge notice
                    </button>
                  )}
                </div>
              )}

              {selected.relatedNoticeId && (
                <div className="callout info mb-3 flex-between wrap">
                  <span>
                    {selected.correctionKind} linked to an earlier notice.
                  </span>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => navigate('/notices/' + selected.relatedNoticeId)}
                  >
                    View original notice
                  </button>
                </div>
              )}

              {managed.some((n) => n.id === selected.id) && (
                <div className="sub-item mt-2">
                  <div className="bold small mb-2">Recipients ({selected.recipientIds.length})</div>
                  <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                    {selected.recipientIds.map((id) => (
                      <div
                        key={id}
                        className="flex-between small"
                        style={{ padding: '5px 0', borderBottom: '1px solid var(--border)' }}
                      >
                        <span>{usersNamed.find((u) => u.id === id)?.name || id}</span>
                        <span className="muted">
                          {selected.status === 'Sent'
                            ? (selected.readBy || []).includes(id)
                              ? 'Opened'
                              : 'Not opened'
                            : selected.status}
                        </span>
                      </div>
                    ))}
                  </div>
                  {(selected.excludedRecipients || []).length > 0 && (
                    <p className="muted small mt-2" style={{ marginBottom: 0 }}>
                      Excluded at delivery:{' '}
                      {selected.excludedRecipients.map((x) => `${x.id} (${x.reason})`).join(', ')}
                    </p>
                  )}
                  {selected.cancelReason && (
                    <p className="muted small mt-1" style={{ marginBottom: 0 }}>
                      {selected.cancelReason}
                    </p>
                  )}
                </div>
              )}

              {allowed && selected.senderId === currentUser.id && selected.status === 'Sent' && (
                <div className="action-row mt-3">
                  {['Corrigendum', 'Withdrawal'].map((kind) => (
                    <button
                      key={kind}
                      className="btn btn-secondary btn-sm"
                      onClick={() => setCompose({ related: selected, kind })}
                    >
                      Issue {kind.toLowerCase()}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </Modal>
      )}

      {compose && allowed && (
        <Compose
          users={eligible.filter((u) => !compose.related || compose.related.recipientIds.includes(u.id))}
          initial={compose.initial}
          related={compose.related}
          correctionKind={compose.kind}
          canSchedule={canSchedule}
          onClose={() => setCompose(false)}
          onSubmit={async (input) => {
            await noticeMutation(compose.initial?.id || uid('notice'), compose.initial ? 'edit' : 'create', input)
            setCompose(false)
            setTab(input.scheduledAt ? 'scheduled' : 'sent')
            toast(input.scheduledAt ? 'Notice scheduled' : 'Notice broadcast')
          }}
        />
      )}

      {cancel && (
        <Modal
          open
          title="Cancel scheduled notice?"
          onClose={() => !busy && setCancel(null)}
          footer={
            <>
              <button className="btn btn-secondary" disabled={busy} onClick={() => setCancel(null)}>
                Keep schedule
              </button>
              <button className="btn btn-danger" disabled={busy} onClick={cancelAction}>
                Cancel notice
              </button>
            </>
          }
        >
          <p>This notice will not be delivered. Its record will remain in history.</p>
        </Modal>
      )}
    </div>
  )
}

function Compose({ users, onClose, onSubmit, initial, related, correctionKind, canSchedule }) {
  const [title, setTitle] = useState(initial?.title || (related ? `${correctionKind}: ${related.title}` : ''))
  const [body, setBody] = useState(initial?.body || '')
  const [priority, setPriority] = useState(initial?.priority || 'Important')
  const [ids, setIds] = useState(initial?.recipientIds || related?.recipientIds || [])
  const [picker, setPicker] = useState(false)
  const [mode, setMode] = useState(initial ? 'later' : 'now')
  const [date, setDate] = useState(
    initial?.scheduledAt
      ? new Date(Date.parse(initial.scheduledAt) - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)
      : ''
  )
  const [review, setReview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ack, setAck] = useState(!!initial?.acknowledgmentRequired)

  const recipients = users.filter((u) => ids.includes(u.id))
  const submit = async () => {
    setBusy(true)
    setError('')
    try {
      await onSubmit({
        title,
        body,
        priority,
        recipientIds: recipients.map((u) => u.id),
        acknowledgmentRequired: ack,
        revision: initial?.revision || 0,
        relatedNoticeId: related?.id,
        correctionKind,
        scheduledAt: mode === 'later' ? new Date(date).toISOString() : null
      })
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  const valid =
    title.trim() && body.trim() && recipients.length && (mode === 'now' || (date && new Date(date).getTime() > Date.now()))

  return (
    <>
      <Modal
        open
        title={review ? 'Review broadcast' : 'New notice'}
        sub={
          review
            ? 'Confirm the content and recipients before publishing.'
            : 'Send an official notice to selected people or groups.'
        }
        size="lg"
        onClose={() => !busy && onClose()}
        footer={
          <>
            <button className="btn btn-secondary" disabled={busy} onClick={review ? () => setReview(false) : onClose}>
              {review ? 'Back' : 'Cancel'}
            </button>
            <button
              className="btn btn-primary"
              disabled={busy || !valid}
              onClick={review ? submit : () => setReview(true)}
            >
              {busy ? (
                'Saving…'
              ) : review ? (
                mode === 'later' ? (
                  <>
                    <Clock size={14} /> Schedule notice
                  </>
                ) : (
                  <>
                    <Send size={14} /> Broadcast now
                  </>
                )
              ) : (
                'Review notice'
              )}
            </button>
          </>
        }
      >
        {review ? (
          <div>
            <div className="action-row mb-2">
              <span className={`badge ${priorityTone(priority)}`}>{priority}</span>
              <span className="small muted">
                {mode === 'now' ? 'Send immediately' : `Scheduled: ${fmtDateTime(new Date(date).toISOString())}`}
              </span>
            </div>
            <h3 className="mb-2">{title}</h3>
            <div className="sub-item-white notice-text mb-3">{body}</div>
            <div className="sub-item">
              <div className="small bold mb-1">
                {recipients.length} recipient{recipients.length === 1 ? '' : 's'}
                {ack ? ' · Explicit acknowledgment required' : ''}
              </div>
              <div style={{ maxHeight: 160, overflow: 'auto' }}>
                {recipients.map((u) => (
                  <div className="small muted" key={u.id} style={{ padding: '2px 0' }}>
                    <b style={{ color: 'var(--text)' }}>{u.name}</b> · {ROLES[u.role]?.label || u.role}
                    {u.district ? ` · ${u.district}` : ''}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="form-grid">
            <div className="field span-all">
              <label>
                Notice title <span className="req">*</span>
              </label>
              <input
                className="input"
                aria-label="Notice title"
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Subject of the notice"
              />
            </div>

            <div className="field span-all">
              <label>
                Notice message <span className="req">*</span>
              </label>
              <textarea
                className="textarea wide"
                aria-label="Notice message"
                rows={7}
                maxLength={12000}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write the full official notice…"
              />
            </div>

            <div className="field">
              <label>Priority</label>
              <select className="select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                {NOTICE_PRIORITIES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Delivery</label>
              <select className="select" value={mode} onChange={(e) => setMode(e.target.value)}>
                {!initial && <option value="now">Send immediately</option>}
                {canSchedule && <option value="later">Schedule for later</option>}
              </select>
            </div>

            {mode === 'later' && (
              <div className="field span-all">
                <label>Scheduled date and time (local time)</label>
                <input
                  className="input"
                  type="datetime-local"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
                <span className="help">
                  Scheduled notices are delivered while the local workspace is open, or when it is next opened. Only active recipients receive them.
                </span>
              </div>
            )}

            <div className="field span-all">
              <label>
                Recipients <span className="req">*</span> ({recipients.length} selected)
              </label>
              <div className="action-row">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPicker(true)}>
                  Choose people / groups
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setIds(users.map((u) => u.id))}
                >
                  All within my authorized scope ({users.length})
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setIds([])}>
                  Clear
                </button>
              </div>
              <span className="help">
                {new Set(recipients.map((u) => u.departmentId).filter(Boolean)).size} departments ·{' '}
                {new Set(recipients.map((u) => u.officeId).filter(Boolean)).size} offices selected
              </span>
              {recipients.length > 0 && (
                <div className="action-row mt-1" style={{ maxHeight: 110, overflow: 'auto' }}>
                  {recipients.map((u) => (
                    <button
                      type="button"
                      key={u.id}
                      className="chip active"
                      onClick={() => setIds((p) => p.filter((id) => id !== u.id))}
                    >
                      {u.name} <X size={12} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="span-all">
              <label className="checkbox-row">
                <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
                <span>Require explicit acknowledgment from recipients</span>
              </label>
            </div>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-2" style={{ color: 'var(--danger)', fontWeight: 600 }}>
            {error}
          </p>
        )}
      </Modal>

      {picker && (
        <UserPicker
          open
          onClose={() => setPicker(false)}
          users={users}
          multi
          broadcastSelection
          initialSelected={ids}
          onDone={setIds}
          title="Choose notice recipients"
          noteTo="Select individual people or select all people matching the role, department and district filters."
        />
      )}
    </>
  )
}

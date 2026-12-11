import { useMemo, useState } from 'react'
import { Bell, CheckCircle2, Clock, History, Mail, RefreshCw, Send, Users, ChevronDown, ChevronUp } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Modal } from './ui'
import {
  computeReminderMilestones,
  noticeReadSummary
} from '../lib/auditNoticeRules'
import { formatFrequency } from '../lib/auditTemplateRules'
import { fmtDate, fmtDateTime } from '../lib/utils'

export default function AuditNoticeBanner({ audit }) {
  const { data, currentUser, can, auditNoticeAction, toast } = useData()
  const [expanded, setExpanded] = useState(false)
  const [remindOpen, setRemindOpen] = useState(false)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState('')

  const notice = audit?.intimationNotice || null
  const dept = useMemo(
    () => data.departments.find((d) => d.id === audit?.departmentId),
    [data.departments, audit?.departmentId]
  )
  const milestones = useMemo(() => computeReminderMilestones(audit), [audit])
  const summary = useMemo(() => noticeReadSummary(audit, data.users), [audit, data.users])
  const history = useMemo(
    () => [...(notice?.history || [])].sort((a, b) => Date.parse(b.sentAt || 0) - Date.parse(a.sentAt || 0)),
    [notice?.history]
  )

  if (!audit) return null

  const isDeptUser =
    currentUser?.role === 'coordinator' ||
    (!!currentUser?.departmentId && currentUser.departmentId === audit.departmentId)
  const myReceipt = (notice?.readReceipts || []).find((r) => r.userId === currentUser?.id) || null
  const canManageNotice =
    currentUser?.role !== 'coordinator' &&
    (can('audit.edit') || can('reminders.send') || can('audit.execute') || can('audit.plan'))

  const freqLabel = formatFrequency(audit.frequency, audit.customInterval)

  const handleMarkRead = async () => {
    setBusy('read')
    try {
      await auditNoticeAction(audit.id, 'markRead')
      toast('Audit intimation notice marked as read')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy('')
    }
  }

  const handleResend = async () => {
    setBusy('resend')
    try {
      await auditNoticeAction(audit.id, 'resend', {
        note: `Notice resent to ${dept?.name || audit.departmentName || 'concerned department'}.`
      })
      toast('Audit notice resent to the concerned department')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy('')
    }
  }

  const handleManualRemind = async () => {
    setBusy('remind')
    try {
      await auditNoticeAction(audit.id, 'remind', {
        note: note.trim() || `Manual reminder sent ahead of audit start (${fmtDate(audit.startDate)}).`
      })
      setRemindOpen(false)
      setNote('')
      toast('Reminder sent to the concerned department')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy('')
    }
  }

  return (
    <div
      className="card mb-3"
      style={{
        borderLeft: `4px solid ${
          !notice
            ? 'var(--warning)'
            : summary.allRead
              ? 'var(--success)'
              : 'var(--primary)'
        }`
      }}
    >
      <div className="card-pad">
        {/* Top bar */}
        <div className="flex-between wrap" style={{ gap: 12, alignItems: 'flex-start' }}>
          <div style={{ flex: '1 1 320px', minWidth: 0 }}>
            <div className="flex wrap" style={{ gap: 8, alignItems: 'center' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: summary.allRead ? 'var(--success-soft, #ecfdf5)' : 'var(--primary-soft, #eef2ff)',
                  color: summary.allRead ? 'var(--success)' : 'var(--primary)'
                }}
              >
                <Mail size={15} />
              </span>
              <h3 style={{ margin: 0, fontSize: 15 }}>Audit Intimation Notice</h3>
              {!notice ? (
                <span className="badge warning">Not sent</span>
              ) : summary.total === 0 ? (
                <span className="badge info">Sent</span>
              ) : summary.allRead ? (
                <span className="badge success">
                  <CheckCircle2 size={12} /> All {summary.total} dept user{summary.total === 1 ? '' : 's'} read
                </span>
              ) : (
                <span className="badge warning">
                  Read by {summary.readCount}/{summary.total} dept user{summary.total === 1 ? '' : 's'}
                </span>
              )}
              {freqLabel !== 'One-time' && <span className="badge neutral">{freqLabel}</span>}
            </div>

            <div className="muted small mt-1" style={{ lineHeight: 1.5 }}>
              {notice ? (
                <>
                  Sent to <b style={{ color: 'var(--text)' }}>{dept?.name || audit.departmentName || 'Department'}</b>
                  {' · '}Initial notice {fmtDateTime(notice.createdAt)}
                  {notice.lastSentAt && notice.lastSentAt !== notice.createdAt
                    ? ` · Last reminder ${fmtDateTime(notice.lastSentAt)}`
                    : ''}
                </>
              ) : (
                <>
                  No intimation notice has been dispatched yet for{' '}
                  <b style={{ color: 'var(--text)' }}>{dept?.name || audit.departmentName || 'this department'}</b>.
                </>
              )}
            </div>

            {notice?.summary && (
              <p className="small mt-1" style={{ marginBottom: 0, color: 'var(--text-2)' }}>
                {notice.summary}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="action-row" style={{ flexShrink: 0, alignItems: 'center' }}>
            {isDeptUser && notice && (
              myReceipt ? (
                <span className="badge success" title={`Marked read on ${fmtDateTime(myReceipt.readAt)}`}>
                  <CheckCircle2 size={13} /> Read · {fmtDate(myReceipt.readAt)}
                </span>
              ) : (
                <button
                  className="btn btn-primary btn-sm"
                  disabled={!!busy}
                  onClick={handleMarkRead}
                >
                  <CheckCircle2 size={14} /> {busy === 'read' ? 'Marking…' : 'Mark Notice as Read'}
                </button>
              )
            )}

            {canManageNotice && (
              <>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={!!busy}
                  onClick={handleResend}
                >
                  <RefreshCw size={13} /> {busy === 'resend' ? 'Sending…' : notice ? 'Resend Notice' : 'Send Notice'}
                </button>
                {notice && (
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={!!busy}
                    onClick={() => { setNote(''); setRemindOpen(true) }}
                  >
                    <Bell size={13} /> Send Reminder
                  </button>
                )}
              </>
            )}

            {notice && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setExpanded((v) => !v)}
                aria-expanded={expanded}
              >
                <History size={13} />
                History &amp; Receipts ({history.length})
                {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            )}
          </div>
        </div>

        {/* 4 Automated Reminder Milestones Strip */}
        {notice && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: 8,
              marginTop: 12,
              paddingTop: 12,
              borderTop: '1px solid var(--border)'
            }}
          >
            {milestones.map((m) => (
              <div
                key={m.key}
                style={{
                  padding: '7px 10px',
                  borderRadius: 8,
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)'
                }}
              >
                <div className="flex-between" style={{ gap: 6 }}>
                  <span className="tiny bold" style={{ color: 'var(--text)' }}>{m.label}</span>
                  {m.sent ? (
                    <span className="badge success" style={{ fontSize: 10, padding: '1px 6px' }}>Sent</span>
                  ) : m.skipped ? (
                    <span className="badge neutral" style={{ fontSize: 10, padding: '1px 6px' }}>Skipped</span>
                  ) : (
                    <span className="badge info" style={{ fontSize: 10, padding: '1px 6px' }}>Scheduled</span>
                  )}
                </div>
                <div className="muted tiny mt-1 flex" style={{ gap: 4, alignItems: 'center' }}>
                  <Clock size={11} />
                  {m.sent
                    ? `Sent ${fmtDate(m.sentAt)}`
                    : m.scheduledAt
                      ? fmtDate(m.scheduledAt)
                      : 'Date pending'}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Expandable History & Department Read Receipts */}
        {notice && expanded && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 14,
              marginTop: 14,
              paddingTop: 14,
              borderTop: '1px dashed var(--border)'
            }}
          >
            {/* Department Read Receipts */}
            <div className="sub-item" style={{ margin: 0 }}>
              <div className="flex-between mb-2">
                <span className="bold small flex" style={{ gap: 6, alignItems: 'center' }}>
                  <Users size={14} /> Department Read Receipts
                </span>
                <span className="muted tiny num">
                  {summary.readCount}/{summary.total} read
                </span>
              </div>
              {summary.rows.length === 0 ? (
                <div className="muted small">
                  No active department users are assigned to {dept?.name || 'this department'} yet.
                </div>
              ) : (
                <div className="flex-col" style={{ gap: 6 }}>
                  {summary.rows.map((r) => (
                    <div
                      key={r.userId}
                      className="flex-between small"
                      style={{
                        padding: '6px 8px',
                        borderRadius: 6,
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        gap: 8
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div className="bold small">{r.userName}</div>
                        <div className="muted tiny">{r.designation || 'Department user'}</div>
                      </div>
                      {r.read ? (
                        <span className="badge success" title={fmtDateTime(r.readAt)}>
                          Read · {fmtDate(r.readAt)}
                        </span>
                      ) : (
                        <span className="badge warning">Unread</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Notice & Reminder History */}
            <div className="sub-item" style={{ margin: 0 }}>
              <div className="flex-between mb-2">
                <span className="bold small flex" style={{ gap: 6, alignItems: 'center' }}>
                  <History size={14} /> Notice &amp; Reminder History
                </span>
                <span className="muted tiny num">{history.length} event{history.length === 1 ? '' : 's'}</span>
              </div>
              <div className="flex-col" style={{ gap: 6, maxHeight: 240, overflowY: 'auto' }}>
                {history.map((h) => (
                  <div
                    key={h.id}
                    style={{
                      padding: '7px 9px',
                      borderRadius: 6,
                      background: 'var(--surface)',
                      border: '1px solid var(--border)'
                    }}
                  >
                    <div className="flex-between wrap" style={{ gap: 6 }}>
                      <div className="flex" style={{ gap: 6, alignItems: 'center' }}>
                        <span className="bold small">{h.kind}</span>
                        <span className={`badge ${h.trigger === 'Automatic' ? 'info' : 'purple'}`} style={{ fontSize: 10 }}>
                          {h.trigger}
                        </span>
                      </div>
                      <span className="muted tiny">{fmtDateTime(h.sentAt)}</span>
                    </div>
                    <div className="muted tiny mt-1">
                      By {h.sentByName || 'Audit Office'}
                      {h.recipientIds?.length ? ` · ${h.recipientIds.length} dept recipient${h.recipientIds.length === 1 ? '' : 's'}` : ''}
                    </div>
                    {h.note && <div className="small mt-1" style={{ color: 'var(--text-2)' }}>{h.note}</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Manual Reminder Modal */}
      <Modal
        open={remindOpen}
        onClose={() => !busy && setRemindOpen(false)}
        title="Send Audit Notice Reminder"
        sub={`${audit.code} · ${dept?.name || audit.departmentName || 'Concerned department'}`}
        footer={
          <>
            <button className="btn btn-secondary" disabled={!!busy} onClick={() => setRemindOpen(false)}>
              Cancel
            </button>
            <button className="btn btn-primary" disabled={!!busy} onClick={handleManualRemind}>
              <Send size={13} /> {busy === 'remind' ? 'Sending…' : 'Send Reminder'}
            </button>
          </>
        }
      >
        <div className="flex-col" style={{ gap: 10 }}>
          <div className="small muted">
            This reminder will be sent to all active users in <b style={{ color: 'var(--text)' }}>{dept?.name || audit.departmentName}</b> ({summary.total} recipient{summary.total === 1 ? '' : 's'}) and recorded in the notice history.
          </div>
          <div className="field">
            <label>Reminder note (optional)</label>
            <textarea
              className="textarea"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Please keep cash books, sanction files, and procurement registers ready ahead of the opening date."
            />
          </div>
        </div>
      </Modal>
    </div>
  )
}

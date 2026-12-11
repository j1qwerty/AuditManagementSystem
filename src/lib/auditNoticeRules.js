// Audit Intimation Notice & Automated/Manual Reminder Rules.
// When an audit is planned, an intimation notice is automatically dispatched to
// the concerned department. Four automatic reminder milestones fire once each
// becomes due:
//   1. +1 day after audit creation
//   2. 7 days (1 week) before audit start date
//   3. 1 day before audit start date
//   4. Day of audit start date
// Auditors may also resend the notice or trigger a manual reminder with a note.
// Department users can mark the notice as read, recording per-user read receipts.

const DAY_MS = 86400000

const list = (v) => (Array.isArray(v) ? v : [])
const clean = (v) => String(v ?? '').trim()

export const REMINDER_MILESTONES = [
  { key: 'after_creation_1d', label: '1 day after creation', shortLabel: '+1d created' },
  { key: 'before_start_7d', label: '1 week before audit', shortLabel: '-7d start' },
  { key: 'before_start_1d', label: '1 day before audit', shortLabel: '-1d start' },
  { key: 'day_of_audit', label: 'Day of audit', shortLabel: 'Audit day' }
]

const parseTime = (iso) => {
  const t = Date.parse(iso)
  return Number.isFinite(t) ? t : null
}

// Start of local/UTC calendar day for consistent day-based scheduling.
const dayStartMs = (iso) => {
  const t = parseTime(iso)
  if (t === null) return null
  const d = new Date(t)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
}

// Resolve active users belonging to the audited department (coordinators and
// any department-scoped staff assigned to that department).
export function departmentNoticeRecipients(audit, users = []) {
  if (!audit?.departmentId) return []
  return list(users).filter(
    (u) => u && u.status === 'Active' && u.departmentId === audit.departmentId
  )
}

// Compute the 4 automatic reminder milestones and their scheduled timestamps.
export function computeReminderMilestones(audit) {
  const createdMs = parseTime(audit?.intimationNotice?.createdAt || audit?.createdAt)
  const startDayMs = dayStartMs(audit?.startDate)
  const sentKeys = new Set(
    list(audit?.intimationNotice?.history)
      .filter((h) => h.milestone)
      .map((h) => h.milestone)
  )
  const historyByMilestone = new Map()
  for (const h of list(audit?.intimationNotice?.history)) {
    if (h.milestone && !historyByMilestone.has(h.milestone)) historyByMilestone.set(h.milestone, h)
  }

  return REMINDER_MILESTONES.map((def) => {
    let scheduledMs = null
    if (def.key === 'after_creation_1d' && createdMs !== null) {
      scheduledMs = createdMs + DAY_MS
    } else if (def.key === 'before_start_7d' && startDayMs !== null) {
      scheduledMs = startDayMs - 7 * DAY_MS
    } else if (def.key === 'before_start_1d' && startDayMs !== null) {
      scheduledMs = startDayMs - DAY_MS
    } else if (def.key === 'day_of_audit' && startDayMs !== null) {
      scheduledMs = startDayMs
    }
    const sentEvent = historyByMilestone.get(def.key) || null
    // Skip pre-start milestones that were already in the past before the notice was created
    // EXCEPT 'day_of_audit' if scheduled on the same day or later.
    const skipped =
      !sentEvent &&
      scheduledMs !== null &&
      createdMs !== null &&
      def.key !== 'after_creation_1d' &&
      scheduledMs + DAY_MS <= createdMs
    return {
      ...def,
      scheduledAt: scheduledMs !== null ? new Date(scheduledMs).toISOString() : null,
      sent: sentKeys.has(def.key),
      sentAt: sentEvent?.sentAt || null,
      skipped
    }
  })
}

// Return all automatic reminder milestones that are currently due and unsent.
export function dueAutoReminders(audit, now = Date.now()) {
  if (!audit?.intimationNotice) return []
  if (['Completed', 'Closed'].includes(audit.status)) return []
  const milestones = computeReminderMilestones(audit)
  return milestones.filter(
    (m) => !m.sent && !m.skipped && m.scheduledAt && parseTime(m.scheduledAt) <= now
  )
}

// Create initial intimation notice payload attached to an audit on creation.
export function createAuditNotice(audit, actor, users = [], now = Date.now()) {
  const sentAt = new Date(now).toISOString()
  const recipients = departmentNoticeRecipients(audit, users)
  const recipientIds = recipients.map((u) => u.id)
  const senderId = actor?.id || 'system'
  const senderName = actor?.name || 'Audit Office'
  const subject = `Audit Intimation Notice: ${audit.code} — ${audit.title}`
  const summary = `An audit (${audit.type || 'Audit'}) has been scheduled for ${audit.departmentName || 'your department'} starting ${audit.startDate ? audit.startDate.slice(0, 10) : 'shortly'}. Please review the scope, prepare required records, and mark this notice as read.`

  const notice = {
    status: 'Sent',
    subject,
    summary,
    departmentId: audit.departmentId,
    departmentName: audit.departmentName || '',
    createdAt: sentAt,
    lastSentAt: sentAt,
    recipientIds,
    history: [
      {
        id: `anh_${audit.id}_init`,
        kind: 'Initial Notice',
        trigger: 'Automatic',
        milestone: null,
        sentAt,
        sentBy: senderId,
        sentByName: senderName,
        recipientIds,
        note: 'Dispatched automatically when the audit was planned.'
      }
    ],
    readReceipts: []
  }

  return {
    notice,
    notifications: buildNoticeNotifications(audit, notice, notice.history[0], recipients)
  }
}

// Append a manual resend, manual reminder, or automatic reminder event.
export function appendNoticeEvent(audit, options, users = [], now = Date.now()) {
  const {
    kind = 'Reminder', // 'Resend' | 'Reminder' | 'Auto Reminder'
    trigger = 'Manual', // 'Manual' | 'Automatic'
    milestone = null,
    note = '',
    actor = null,
    eventId = null
  } = options || {}

  const sentAt = new Date(now).toISOString()
  const recipients = departmentNoticeRecipients(audit, users)
  const recipientIds = recipients.map((u) => u.id)
  const existing = audit.intimationNotice || createAuditNotice(audit, actor, users, now).notice

  if (milestone && list(existing.history).some((h) => h.milestone === milestone)) {
    return null
  }

  const event = {
    id: eventId || `anh_${audit.id}_${milestone || kind.toLowerCase().replace(/\s+/g, '_')}_${now}`,
    kind,
    trigger,
    milestone,
    sentAt,
    sentBy: trigger === 'Automatic' ? 'system' : actor?.id || 'system',
    sentByName: trigger === 'Automatic' ? 'Automated Reminder' : actor?.name || 'Audit Officer',
    recipientIds,
    note: clean(note)
  }

  const updatedNotice = {
    ...existing,
    status: 'Sent',
    lastSentAt: sentAt,
    recipientIds: [...new Set([...list(existing.recipientIds), ...recipientIds])],
    history: [...list(existing.history), event]
  }

  return {
    notice: updatedNotice,
    event,
    notifications: buildNoticeNotifications(audit, updatedNotice, event, recipients)
  }
}

// Record a department user marking the audit notice as read (idempotent).
export function markAuditNoticeRead(audit, user, now = Date.now()) {
  if (!audit?.intimationNotice) throw new Error('No audit intimation notice exists for this audit.')
  if (!user || user.status !== 'Active') throw new Error('An active user account is required.')
  const existingReceipts = list(audit.intimationNotice.readReceipts)
  const already = existingReceipts.find((r) => r.userId === user.id)
  if (already) return { notice: audit.intimationNotice, changed: false, receipt: already }

  const receipt = {
    userId: user.id,
    userName: user.name || user.email || user.id,
    designation: user.designation || '',
    departmentId: user.departmentId || null,
    readAt: new Date(now).toISOString()
  }

  return {
    notice: {
      ...audit.intimationNotice,
      readReceipts: [...existingReceipts, receipt]
    },
    changed: true,
    receipt
  }
}

// Compute read receipt summary against the concerned department's active users.
export function noticeReadSummary(audit, users = []) {
  const recipients = departmentNoticeRecipients(audit, users)
  const receipts = list(audit?.intimationNotice?.readReceipts)
  const byUser = new Map(receipts.map((r) => [r.userId, r]))

  const rows = recipients.map((u) => {
    const r = byUser.get(u.id) || null
    return {
      userId: u.id,
      userName: u.name,
      designation: u.designation || u.role,
      email: u.email,
      read: !!r,
      readAt: r?.readAt || null
    }
  })

  // Include any additional user who marked read even if their profile changed later
  for (const r of receipts) {
    if (!rows.some((x) => x.userId === r.userId)) {
      rows.push({
        userId: r.userId,
        userName: r.userName,
        designation: r.designation || 'Department user',
        email: '',
        read: true,
        readAt: r.readAt
      })
    }
  }

  const readCount = rows.filter((r) => r.read).length
  return {
    total: rows.length,
    readCount,
    unreadCount: Math.max(0, rows.length - readCount),
    allRead: rows.length > 0 && readCount === rows.length,
    rows
  }
}

function buildNoticeNotifications(audit, notice, event, recipients) {
  const milestoneDef = REMINDER_MILESTONES.find((m) => m.key === event.milestone)
  const prefix =
    event.kind === 'Initial Notice'
      ? 'Audit Notice'
      : event.kind === 'Resend'
      ? 'Audit Notice (Resent)'
      : milestoneDef
      ? `Audit Reminder (${milestoneDef.label})`
      : 'Audit Reminder'

  return recipients.map((u) => ({
    id: `n_an_${audit.id}_${event.id}_${u.id}`,
    userId: u.id,
    type: 'audit_notice',
    title: `${prefix}: ${audit.code} — ${audit.title}`,
    body:
      event.note ||
      `Audit scheduled for ${audit.departmentName || 'your department'} starting ${audit.startDate ? audit.startDate.slice(0, 10) : 'soon'}. Open the audit to review and mark this notice as read.`,
    remarks: event.trigger === 'Automatic' ? 'Automated notice schedule' : `Sent by ${event.sentByName}`,
    timestamp: event.sentAt,
    readBy: [],
    link: `/audit/${audit.id}`
  }))
}

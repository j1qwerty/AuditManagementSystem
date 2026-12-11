// Simplified Audit Universe (Auditees), Audit Templates, Audit Recurrence Frequencies,
// and Periodic Return configuration helpers.

const clean = (v) => String(v ?? '').trim()
const list = (v) => (Array.isArray(v) ? v : [])

export const AUDIT_FREQUENCIES = ['One-time', 'Monthly', 'Quarterly', 'Yearly', 'Custom']
export const CUSTOM_INTERVAL_UNITS = [
  { value: 'months', label: 'Months' },
  { value: 'years', label: 'Years' }
]

export const SIMPLE_AUDITEE_KINDS = ['Office', 'Scheme', 'Treasury', 'Institution', 'Other']
export const SIMPLE_RISK_LEVELS = ['Low', 'Medium', 'High', 'Critical']
export const RETURN_FREQUENCIES = ['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly', 'Custom']

export function normalizeFrequency(frequency, customInterval) {
  const freq = AUDIT_FREQUENCIES.includes(frequency) ? frequency : 'One-time'
  if (freq !== 'Custom') return { frequency: freq, customInterval: null }
  const every = Math.max(1, Math.min(50, Math.round(Number(customInterval?.every) || 2)))
  const unit = customInterval?.unit === 'months' ? 'months' : 'years'
  return { frequency: 'Custom', customInterval: { every, unit } }
}

export function formatFrequency(frequency, customInterval) {
  const norm = normalizeFrequency(frequency, customInterval)
  if (norm.frequency !== 'Custom') return norm.frequency
  const { every, unit } = norm.customInterval
  const singular = unit === 'months' ? 'month' : 'year'
  return every === 1 ? `Every ${singular}` : `Every ${every} ${unit}`
}

export function nextAuditDate(startDateIso, frequency, customInterval) {
  const norm = normalizeFrequency(frequency, customInterval)
  if (norm.frequency === 'One-time' || !startDateIso) return null
  const ms = Date.parse(startDateIso)
  if (!Number.isFinite(ms)) return null
  const d = new Date(ms)
  if (norm.frequency === 'Monthly') d.setUTCMonth(d.getUTCMonth() + 1)
  else if (norm.frequency === 'Quarterly') d.setUTCMonth(d.getUTCMonth() + 3)
  else if (norm.frequency === 'Yearly') d.setUTCFullYear(d.getUTCFullYear() + 1)
  else if (norm.frequency === 'Custom') {
    if (norm.customInterval.unit === 'months') d.setUTCMonth(d.getUTCMonth() + norm.customInterval.every)
    else d.setUTCFullYear(d.getUTCFullYear() + norm.customInterval.every)
  }
  return d.toISOString().slice(0, 10)
}

// Simplified auditee builder: keeps only practical, essential details.
export function validateSimpleAuditee(old, form, rows, id, actor, now = new Date().toISOString()) {
  const name = clean(form.name)
  if (!name) throw new Error('Enter the auditee name.')
  const dept = list(rows.departments).find((d) => d.id === form.departmentId && d.status !== 'Inactive')
  if (!dept) throw new Error('Select an active department.')
  const unit = form.unitId ? list(dept.units).find((u) => u.id === form.unitId) : null
  const kind = SIMPLE_AUDITEE_KINDS.includes(form.kind) ? form.kind : 'Office'
  const riskCategory = SIMPLE_RISK_LEVELS.includes(form.riskCategory) ? form.riskCategory : 'Medium'
  const freq = normalizeFrequency(form.defaultFrequency || form.frequency || 'Yearly', form.customInterval)
  const district = clean(form.district) || unit?.district || dept.city || 'Lucknow'
  const contactPerson = clean(form.contactPerson) || unit?.head || dept.headName || ''

  const duplicate = list(rows.auditees).some(
    (x) => x.id !== id && x.departmentId === dept.id && x.name.toLowerCase() === name.toLowerCase()
  )
  if (duplicate) throw new Error('An auditee with this name already exists in this department.')

  return {
    ...(old || {}),
    id,
    name,
    kind,
    departmentId: dept.id,
    departmentName: dept.name,
    unitId: unit?.id || '',
    officeName: unit?.name || '',
    district,
    contactPerson,
    riskCategory,
    defaultFrequency: freq.frequency,
    customInterval: freq.customInterval,
    cycle: formatFrequency(freq.frequency, freq.customInterval),
    eligibility: 'Eligible',
    notes: clean(form.notes),
    updatedAt: now,
    updatedBy: actor?.id || old?.updatedBy || 'system',
    revision: (old?.revision || 0) + 1
  }
}

// Audit template validation: stores all audit configuration EXCEPT dates and budget.
export function validateAuditTemplate(old, form, rows, id, actor, now = new Date().toISOString()) {
  const name = clean(form.name)
  if (!name) throw new Error('Enter a template name.')
  const dept = list(rows.departments).find((d) => d.id === form.departmentId && d.status !== 'Inactive')
  if (!dept) throw new Error('Select an active department.')
  const auditee = form.auditeeId ? list(rows.auditees).find((a) => a.id === form.auditeeId) : null
  const unit = form.unitId ? list(dept.units).find((u) => u.id === form.unitId) : null
  const riskScore = Number(form.riskScore ?? 50)
  if (!Number.isFinite(riskScore) || riskScore < 0 || riskScore > 100) {
    throw new Error('Risk score must be between 0 and 100.')
  }
  const freq = normalizeFrequency(form.frequency || 'Yearly', form.customInterval)
  const teamIds = [...new Set(list(form.teamIds).filter((uid) => uid && uid !== form.leadAuditorId))]

  const periodicReturn = form.periodicReturn?.enabled
    ? {
        enabled: true,
        frequency: RETURN_FREQUENCIES.includes(form.periodicReturn.frequency)
          ? form.periodicReturn.frequency
          : 'Quarterly',
        customInterval:
          form.periodicReturn.frequency === 'Custom'
            ? normalizeFrequency('Custom', form.periodicReturn.customInterval).customInterval
            : null,
        title: clean(form.periodicReturn.title) || `${clean(form.defaultTitle) || name} — Compliance Return`,
        notes: clean(form.periodicReturn.notes)
      }
    : { enabled: false, frequency: 'Quarterly', customInterval: null, title: '', notes: '' }

  return {
    ...(old || {}),
    id,
    name,
    defaultTitle: clean(form.defaultTitle) || name,
    auditeeId: auditee?.id || '',
    auditeeName: auditee?.name || '',
    departmentId: dept.id,
    departmentName: dept.name,
    unitId: unit?.id || auditee?.unitId || '',
    officeName: unit?.name || auditee?.officeName || '',
    type: form.type || 'Financial',
    auditMode: form.auditMode || 'Standard',
    priority: form.priority || 'Medium',
    riskScore,
    leadAuditorId: form.leadAuditorId || '',
    teamIds,
    frequency: freq.frequency,
    customInterval: freq.customInterval,
    periodicReturn,
    objectives: clean(form.objectives),
    scope: clean(form.scope),
    createdBy: old?.createdBy || actor?.id || 'system',
    createdAt: old?.createdAt || now,
    updatedAt: now
  }
}

// Compute risk score from simplified risk label when auto-filling from an auditee.
export function riskScoreForLevel(level) {
  if (level === 'Critical') return 85
  if (level === 'High') return 70
  if (level === 'Low') return 30
  return 50
}

// Build a valid returnPeriod + departmentReturn pair when a periodic return is
// configured inside Plan New Audit or + Assign Return.
export function buildPlannedPeriodicReturn({
  returnId,
  periodId,
  audit,
  dept,
  config,
  existingPeriods = [],
  actor,
  now = new Date().toISOString()
}) {
  const freq = RETURN_FREQUENCIES.includes(config?.frequency) ? config.frequency : 'Quarterly'
  const freqLabel =
    freq === 'Custom' ? formatFrequency('Custom', config?.customInterval) : freq
  const dueDate =
    config?.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(config.dueDate)
      ? config.dueDate
      : new Date(Date.parse(now) + 30 * 86400000).toISOString().slice(0, 10)
  const startDay = (audit?.startDate || now).slice(0, 10)
  const endDay = (audit?.endDate || dueDate).slice(0, 10)
  const year = Number(startDay.slice(0, 4)) || new Date().getUTCFullYear()
  const month = Number(startDay.slice(5, 7)) || 4
  const fy = month >= 4 ? `${year}-${String((year + 1) % 100).padStart(2, '0')}` : `${year - 1}-${String(year % 100).padStart(2, '0')}`
  const periodLabel = `${fy} · ${freqLabel} (${audit?.code || dept?.code || 'Return'})`

  const matchingPeriod =
    existingPeriods.find(
      (p) => p.fiscalYear === fy && p.label === periodLabel
    ) || null

  const period = matchingPeriod || {
    id: periodId,
    cadence: freq === 'Monthly' ? 'Monthly' : 'Quarterly',
    frequency: freq,
    customInterval: freq === 'Custom' ? normalizeFrequency('Custom', config?.customInterval).customInterval : null,
    fiscalYear: fy,
    label: periodLabel,
    from: startDay,
    to: endDay >= startDay ? endDay : startDay,
    dueDate,
    status: 'Open',
    orderRef: audit?.code || 'AUDIT-PLAN',
    createdBy: actor?.id || 'system',
    createdAt: now,
    revision: 1,
    history: [{ at: now, by: actor?.id || 'system', action: 'Created from audit plan', reference: audit?.code || '' }]
  }

  const record = {
    id: returnId,
    periodId: period.id,
    departmentId: dept.id,
    departmentName: dept.name,
    auditId: audit?.id || '',
    auditCode: audit?.code || '',
    auditTitle: audit?.title || '',
    title: clean(config?.title) || `${audit?.title || dept.name} — Periodic Return`,
    frequency: freq,
    customInterval: freq === 'Custom' ? normalizeFrequency('Custom', config?.customInterval).customInterval : null,
    dueDate,
    assignedFromPlan: !!audit?.id,
    version: 1,
    previousAcceptedId: null,
    status: 'Draft',
    revision: 1,
    registerFrom: period.from,
    registerTo: period.to,
    summary: { opening: 0, additions: 0, disposed: 0, reopened: 0, closing: 0 },
    figures: { parasIssued: 0, parasSettled: 0, recoveryAssessed: 0, recoveryCollected: 0 },
    remarks: clean(config?.notes) || `Periodic ${freqLabel.toLowerCase()} compliance return assigned for ${audit?.code || dept.name}.`,
    createdBy: actor?.id || 'system',
    createdAt: now,
    history: [
      {
        at: now,
        by: actor?.id || 'system',
        action: audit?.id ? 'Assigned from Audit Plan' : 'Assigned',
        remarks: clean(config?.notes) || `${freqLabel} return due ${dueDate}`
      }
    ]
  }

  return { period: matchingPeriod ? null : period, departmentReturn: record }
}

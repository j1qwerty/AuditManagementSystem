// Tender metadata, separate from audit type and existing finding workflow.
export const AUDIT_MODES = ['Pre-audit', 'Post-audit']
export function auditMode(value) {
  if (value == null || value === '') return ''
  if (!AUDIT_MODES.includes(value)) throw new Error('Select a valid audit method.')
  return value
}
export const FINDING_CATEGORIES = [
  'Procurement', 'Compliance', 'Financial Irregularity', 'Performance', 'Fraud', 'IT Security',
  'Cash & Bank', 'Bills & Vouchers', 'Advances', 'Payroll & Benefits', 'Tax Deductions', 'Stock & Inventory', 'Construction Works'
]
export const PARA_EXAMPLES = {
  'Cash & Bank': 'Unreconciled cash book, missing BRS, unsigned daily closing',
  'Bills & Vouchers': 'Missing voucher, unauthorized expenditure, duplicate payment',
  'Advances': 'Unadjusted or overdue advance',
  'Procurement': 'Purchase splitting, missing tender or quotation, GeM exception',
  'Payroll & Benefits': 'Incorrect pay fixation, ACP, pension or GPF calculation',
  'Tax Deductions': 'TDS or GST-TDS not deducted or deposited',
  'Stock & Inventory': 'Missing stock entry or physical verification',
  'Construction Works': 'Unsigned measurement book, unsupported payment, missing photographs'
}
export function recordMetadata(form) {
  const physicalReference = String(form.physicalReference ?? '').trim()
  const recordReference = String(form.recordReference ?? '').trim()
  const retentionUntil = String(form.retentionUntil ?? '').trim()
  if (retentionUntil && (!/^\d{4}-\d{2}-\d{2}$/.test(retentionUntil) || !Number.isFinite(Date.parse(retentionUntil)) || new Date(retentionUntil).toISOString().slice(0,10) !== retentionUntil)) throw new Error('Enter a valid retention date.')
  return {physicalReference, recordReference, retentionUntil, permanentRetention: form.permanentRetention === true}
}

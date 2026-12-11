import WordRecordButton from './WordRecordButton.jsx'
import { assignmentWord } from '../lib/supportingDocuments.js'
import { useState } from 'react'
import { useData } from '../context/DataContext'
import { Modal, Badge } from './ui'
import { uid, fmtDate } from '../lib/utils'
import { assignmentCommand, assignmentConflicts } from '../lib/assignmentRules'
import { ClipboardList, ShieldCheck } from 'lucide-react'

export default function AssignmentOrder({ audit }) {
  const { data, currentUser, can, guardedRecord, toast } = useData()
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [ack, setAck] = useState(false)
  const [reason, setReason] = useState('')
  const [declaration, setDeclaration] = useState('No conflict')

  const order = audit.assignmentOrder
  const unstarted = ['Planned', 'Scheduled'].includes(audit.status)

  const open = () =>
    setForm({
      leadId: audit.leadAuditorId || '',
      memberIds: audit.team.map((t) => t.userId),
      reference: order?.reference || '',
      startDate: audit.startDate?.slice(0, 10) || '',
      endDate: audit.endDate?.slice(0, 10) || '',
      duties: order?.duties || '',
      travel: order?.travel || '',
      overrideReason: ''
    })

  const run = async (cmd) => {
    setBusy(true)
    try {
      await guardedRecord(
        'audits',
        audit.id,
        ['audits', 'departments'],
        (old, rows, write, actor) => assignmentCommand(old, { ...cmd, revision: audit.revision || 0 }, rows, actor),
        {
          logAction: 'Assignment ' + cmd.action,
          logDetail: audit.code,
          logRemarks: cmd.reason || cmd.overrideReason,
          notifications:
            cmd.action === 'issue'
              ? (next) => [
                  {
                    userIds: next.assignmentOrder.participants.map((p) => p.userId),
                    type: 'Assignment',
                    title: 'Assignment order · ' + audit.code,
                    body: next.assignmentOrder.reference,
                    link: '#/audit/' + audit.id
                  }
                ]
              : undefined
        }
      )
      setForm(null)
      setAck(false)
      setReason('')
      toast('Assignment ' + cmd.action + ' recorded')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const people = data.users.filter((u) => u.status === 'Active' && ['cao', 'senior', 'junior'].includes(u.role))
  const participant = order?.participants.find((p) => p.userId === currentUser.id)
  const patch = (k, v) => setForm((x) => ({ ...x, [k]: v }))

  return (
    <div className="card mb-3">
      <div className="card-head">
        <div className="flex" style={{ gap: 8 }}>
          <ClipboardList size={16} color="var(--brand)" />
          <h3>Assignment and tour programme</h3>
        </div>
        {order && <Badge kind={order.status}>{order.status}</Badge>}
      </div>
      <div className="card-pad">
        {order ? (
          <>
            <div className="small bold mb-1">
              <span className="mono">{order.reference}</span> · {fmtDate(order.startDate)} to {fmtDate(order.endDate)}
            </div>
            <p className="small muted mb-2">
              {order.duties}{order.travel ? ` · ${order.travel}` : ' · Travel not specified'}
            </p>
            <div className="sub-item-list mb-3">
              {order.participants.map((p) => (
                <div key={p.userId} className="sub-item flex-between" style={{ gap: 8 }}>
                  <div>
                    <span className="bold small">{p.name}</span>
                    <span className="muted tiny" style={{ marginLeft: 8 }}>{p.role}</span>
                  </div>
                  <Badge kind={p.declaration ? 'Active' : 'Pending'}>
                    {p.declaration || 'Acknowledgement pending'}
                  </Badge>
                </div>
              ))}
            </div>
            {order.overrideReason && (
              <p className="small muted mb-2">Workload exception: {order.overrideReason}</p>
            )}
          </>
        ) : (
          <p className="muted small mb-2">No documented assignment order. Legacy team membership remains separate.</p>
        )}

        <div className="action-row">
          {order?.issuedAt && (
            <WordRecordButton
              title={audit.code + ' assignment order'}
              blocks={() => assignmentWord(audit)}
              label="Assignment Word (.docx)"
            />
          )}
          {can('audit.edit') && unstarted && (
            <button className="btn btn-primary btn-sm" onClick={open}>Issue assignment order</button>
          )}
          {participant && order.status === 'Active' && (
            <button className="btn btn-secondary btn-sm" onClick={() => { setAck(true); setReason('') }}>
              <ShieldCheck size={14} /> Acknowledge / disclose conflict
            </button>
          )}
          {can('audit.edit') && unstarted && order?.status === 'Active' && (
            <button className="btn btn-secondary btn-sm" onClick={() => { setAck('cancel'); setReason('') }}>
              Cancel assignment
            </button>
          )}
          {can('audit.edit') && audit.programmeKind === 'surprise' && !audit.releasedAt && ['In Progress', 'Under Review', 'Completed'].includes(audit.status) && (
            <button className="btn btn-secondary btn-sm" onClick={() => { setAck('release'); setReason('') }}>
              Release surprise schedule
            </button>
          )}
        </div>
      </div>

      {form && (
        <Modal
          open
          size="lg"
          title="Issue assignment order"
          onClose={() => !busy && setForm(null)}
          footer={
            <>
              <button className="btn btn-secondary" disabled={busy} onClick={() => setForm(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={busy} onClick={() => run({ ...form, orderId: uid('order'), action: 'issue' })}>Issue order</button>
            </>
          }
        >
          <div className="form-grid">
            <div className="field">
              <label>Lead</label>
              <select className="select" value={form.leadId} onChange={(e) => patch('leadId', e.target.value)}>
                <option value="">Select</option>
                {people.filter((u) => u.role !== 'junior').map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Members</label>
              <select
                className="select"
                multiple
                value={form.memberIds}
                onChange={(e) => patch('memberIds', Array.from(e.target.selectedOptions, (o) => o.value))}
              >
                {people.filter((u) => u.id !== form.leadId).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            {[
              ['reference', 'Order reference'],
              ['startDate', 'Tour start', 'date'],
              ['endDate', 'Tour end', 'date'],
              ['duties', 'Duties'],
              ['travel', 'Travel / location'],
              ['overrideReason', 'Overlap override reason']
            ].map(([k, l, t]) => (
              <div className="field" key={k}>
                <label>{l}</label>
                <input className="input" type={t || 'text'} value={form[k]} onChange={(e) => patch(k, e.target.value)} />
              </div>
            ))}
          </div>
          <p className="small muted mt-3 mb-0">
            Overlapping engagements: {assignmentConflicts(audit, [form.leadId, ...form.memberIds], form.startDate, form.endDate, data.audits).map((a) => a.code).join(', ') || 'None'}
          </p>
        </Modal>
      )}

      {ack && (
        <Modal
          open
          title={ack === 'cancel' ? 'Cancel assignment' : ack === 'release' ? 'Release schedule' : 'Assignment declaration'}
          onClose={() => !busy && setAck(false)}
          footer={
            <>
              <button className="btn btn-secondary" disabled={busy} onClick={() => setAck(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={busy} onClick={() => run({ action: ack === true ? 'acknowledge' : ack, reason, declaration })}>
                Record decision
              </button>
            </>
          }
        >
          <div className="flex-col" style={{ gap: 12 }}>
            {ack === true && (
              <div className="field">
                <label>Conflict of interest declaration</label>
                <select className="select" value={declaration} onChange={(e) => setDeclaration(e.target.value)}>
                  <option>No conflict</option>
                  <option>Conflict disclosed</option>
                </select>
              </div>
            )}
            <div className="field">
              <label>Reason / declaration details</label>
              <textarea className="textarea" placeholder="Reason / declaration details" value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

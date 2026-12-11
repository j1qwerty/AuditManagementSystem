import { useState } from 'react'
import { attachSignature, downloadBytes, reportSigningState, signingPayload, verifySignature, verifyStoredSignature } from '../lib/digitalSignature.js'
import { requireAction } from '../lib/planningRules.js'
import { assertScope, canAccess } from '../lib/scopeRules.js'
import { Badge } from './ui'
import { ShieldCheck, Download } from 'lucide-react'

export default function ReportSignature({ report, currentUser, can, guardedRecord, onSaved, toast }) {
  const [certificate, setCertificate] = useState(null)
  const [signature, setSignature] = useState(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('')
  const [exception, setException] = useState('')

  const existing = report.digitalSignature
  const allowed = can('audit.finalise') && report.issuedById === currentUser.id && !existing
  const policy = report.signaturePolicy
  const canException =
    report.signingFormat === 'AMS-report-signature-v2' &&
    policy?.mode === 'required' &&
    !existing &&
    !report.signatureException &&
    currentUser.role === 'director' &&
    can('audit.finalise')
  const name = 'report-' + report.id + '-v' + report.version

  const run = async (fn) => {
    setBusy(true)
    setResult('')
    try {
      await fn()
    } catch (e) {
      setResult(e.message || 'Signature operation failed.')
    } finally {
      setBusy(false)
    }
  }

  const attach = () =>
    run(async () => {
      const expected = reportSigningState(report)
      const verified = await verifySignature(report, await certificate.arrayBuffer(), await signature.arrayBuffer())
      if (!verified.valid) throw Error('Signature does not match this report and certificate. Nothing was saved.')
      const { valid, ...record } = verified
      void valid
      const updated = await guardedRecord(
        'reports',
        report.id,
        ['users', 'rolePermissions'],
        (latest, rows) => {
          const actor = requireAction(rows, currentUser.id, 'audit.finalise')
          assertScope(actor, latest, rows)
          return attachSignature(latest, expected, record, actor)
        },
        { logAction: 'Attached detached report signature', logDetail: report.title }
      )
      onSaved(updated)
      setCertificate(null)
      setSignature(null)
      setResult('Cryptographic signature matches. Certificate trust has not been established.')
      toast('Signature attached')
    })

  if (currentUser.role === 'coordinator') {
    return (
      <section className="card mt-3">
        <div className="card-head">
          <div className="flex" style={{ gap: 8 }}>
            <ShieldCheck size={16} color="var(--brand)" />
            <h3>Signature status</h3>
          </div>
          <Badge kind={existing ? 'Active' : 'Pending'}>{existing ? 'Signed' : 'Unsigned'}</Badge>
        </div>
        <div className="card-pad">
          <p className="small muted mb-0">
            {existing ? 'Detached signature attached; certificate trust not verified.' : 'Unsigned prototype report.'}
          </p>
        </div>
      </section>
    )
  }

  if (currentUser.appointmentMode === 'Reviewed' && report.snapshot?.scopeVersion !== 2) {
    return (
      <section className="card mt-3">
        <div className="card-head">
          <div className="flex" style={{ gap: 8 }}>
            <ShieldCheck size={16} color="var(--brand)" />
            <h3>Digital signature</h3>
          </div>
        </div>
        <div className="card-pad">
          <p className="small muted mb-0">
            Legacy frozen signing payload may contain records outside this appointment. A technical administrator can verify the original signature; scoped signing is not available for this legacy format.
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="card mt-3">
      <div className="card-head">
        <div className="flex" style={{ gap: 8 }}>
          <ShieldCheck size={16} color="var(--brand)" />
          <h3>Digital signature</h3>
        </div>
        <Badge kind={existing ? 'Active' : 'Pending'}>
          {existing ? 'Signature attached' : 'Not digitally signed'}
        </Badge>
      </div>
      <div className="card-pad">
        <p className="small muted mb-3">
          Detached RSA / SHA-256 signature of the frozen report record. This does not digitally sign the PDF, Word or Excel file. Certificate issuer trust, revocation, identity and trusted time are not verified by this browser.
        </p>

        {report.snapshot?.version !== 1 || !report.issuedById ? (
          <p className="small muted mb-0">Legacy final report: no frozen issued record is available for signing.</p>
        ) : (
          <>
            <p className="small bold mb-2">
              {existing ? 'Signature attached · trust not verified' : 'Not digitally signed'}
            </p>
            <div className="action-row mb-2">
              <button
                className="btn btn-secondary btn-sm"
                disabled={busy}
                onClick={() => run(async () => downloadBytes(name + '.payload.json', await signingPayload(report), 'application/json'))}
              >
                <Download size={13} /> Download signing payload
              </button>
              {existing && (
                <>
                  <button
                    className="btn btn-primary btn-sm"
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        const v = await verifyStoredSignature(report)
                        setResult(v.valid ? 'Cryptographic signature matches · certificate trust not verified.' : 'Invalid signature or changed report.')
                      })
                    }
                  >
                    <ShieldCheck size={13} /> Verify signature
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={busy}
                    onClick={() => downloadBytes(name + '.signature.json', JSON.stringify(existing, null, 2), 'application/json')}
                  >
                    <Download size={13} /> Download signature record
                  </button>
                </>
              )}
            </div>

            {existing && (
              <p className="tiny muted mono mt-2 mb-0" style={{ overflowWrap: 'anywhere' }}>
                Certificate SHA-256: {existing.fingerprint}
              </p>
            )}

            {allowed && (
              <div className="sub-item mt-3">
                <p className="small mb-2">
                  1. Download the payload. 2. Sign the exact file using your RSA DSC token and its PKCS#11 driver. 3. Import the public certificate and raw signature below. Use the included local signing helper or the{' '}
                  <a className="link" href="https://github.com/j1qwerty/AuditManagementSystem/pull/4/files" target="_blank" rel="noopener noreferrer">
                    DSC setup guide (DSC_SETUP.md)
                  </a>
                  . Never upload a private key or PIN.
                </p>
                <div className="form-grid mb-2">
                  <div className="field">
                    <label htmlFor="dsc-cert">Public X.509 certificate (PEM or DER)</label>
                    <input id="dsc-cert" className="input" type="file" accept=".cer,.crt,.der,.pem" disabled={busy} onChange={(e) => setCertificate(e.target.files[0] || null)} />
                  </div>
                  <div className="field">
                    <label htmlFor="dsc-signature">Raw signature (.sig)</label>
                    <input id="dsc-signature" className="input" type="file" accept=".sig,.bin" disabled={busy} onChange={(e) => setSignature(e.target.files[0] || null)} />
                  </div>
                </div>
                <button className="btn btn-primary btn-sm" disabled={busy || !certificate || !signature} onClick={attach}>
                  <ShieldCheck size={14} /> Verify and attach signature
                </button>
              </div>
            )}

            {!existing && !allowed && (
              <p className="small muted mt-2 mb-0">Only the issuing officer with finalise permission can attach a signature.</p>
            )}
          </>
        )}

        {policy && (
          <div className="sub-item mt-3 small">
            <div className="bold">
              Policy: {policy.mode} · {policy.authority} · Issuer designation: {policy.issuerDesignation || 'Not recorded'}
            </div>
            {report.signatureException && (
              <p className="small muted mt-1 mb-0">Unsigned exception: {report.signatureException.reason}</p>
            )}
            {canException && (
              <div className="mt-2 flex-col" style={{ gap: 8 }}>
                <div className="field">
                  <label>Documented unsigned exception (Director)</label>
                  <textarea className="textarea" value={exception} onChange={(e) => setException(e.target.value)} />
                </div>
                <div>
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={busy || !exception.trim()}
                    onClick={() =>
                      run(async () => {
                        const next = await guardedRecord(
                          'reports',
                          report.id,
                          ['audits', 'departments'],
                          (old, rows, write, actor) => {
                            if (
                              actor.role !== 'director' ||
                              !canAccess(actor, 'audit.finalise', old, rows) ||
                              old.signingFormat !== 'AMS-report-signature-v2' ||
                              old.signaturePolicy?.mode !== 'required' ||
                              old.digitalSignature ||
                              old.signatureException
                            ) {
                              throw Error('Exception is not available.')
                            }
                            return {
                              ...old,
                              signatureException: { reason: exception.trim(), by: actor.id, at: new Date().toISOString() },
                              revision: (old.revision || 0) + 1
                            }
                          },
                          { actions: ['audit.finalise'], logAction: 'Approved unsigned prototype exception', logDetail: report.title, logRemarks: exception }
                        )
                        onSaved(next)
                        setResult('Unsigned exception recorded; not legally signed.')
                      })
                    }
                  >
                    Record exception
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {result && (
          <p role="status" className="callout info small mt-3 mb-0" style={{ overflowWrap: 'anywhere' }}>
            {result}
          </p>
        )}
      </div>
    </section>
  )
}

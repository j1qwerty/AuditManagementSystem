import { useState } from 'react'
import { fmtDateTime } from '../lib/utils.js'
import { evidenceMapUrls } from '../lib/evidenceMap.js'
import { MapPin, ExternalLink } from 'lucide-react'

export default function EvidenceLocationMap({ location, showDetails = false, initialOpen = false }) {
  const [open, setOpen] = useState(initialOpen)
  const urls = evidenceMapUrls(location)
  if (!urls) return null

  return (
    <div className={showDetails ? 'evidence-location mb-2' : 'mb-2'}>
      {showDetails && (
        <div className="evidence-location-details">
          <div className="bold small">Recorded location · {location.captureMethod || 'Legacy capture'}</div>
          <div className="small mono">
            <span className="muted">Lat:</span> {location.latitude.toFixed(5)}{' '}
            <span className="muted">Lng:</span> {location.longitude.toFixed(5)}
          </div>
          <div className="small muted">
            {Number.isFinite(location.accuracy) ? `Accuracy ±${Math.round(location.accuracy)} m` : 'Accuracy not recorded'}
            {location.capturedAt ? ` · Captured ${fmtDateTime(location.capturedAt)}` : ''}
          </div>
        </div>
      )}
      <button type="button" className="btn btn-secondary btn-sm" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <MapPin size={13} /> {open ? 'Hide location map' : showDetails ? 'Open on map' : 'View location map'}
      </button>
      {!open && <p className="help mt-1 mb-0">Opening the map sends these coordinates to OpenStreetMap.</p>}
      {open && (
        <div className="mt-2">
          <iframe
            title="Evidence location on OpenStreetMap"
            src={urls.embed}
            loading="lazy"
            referrerPolicy="no-referrer"
            style={{ width: '100%', height: 240, border: '1px solid var(--border)', borderRadius: 8 }}
          />
          <p className="small muted mt-1 mb-0 flex wrap" style={{ gap: 4 }}>
            <a className="link" href={urls.external} target="_blank" rel="noopener noreferrer">
              Open full map <ExternalLink size={11} style={{ display: 'inline', verticalAlign: 'middle' }} />
            </a>
            <span>· © <a className="link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>. Internet required. Recorded coordinates are not verified GPS proof.</span>
          </p>
        </div>
      )}
    </div>
  )
}

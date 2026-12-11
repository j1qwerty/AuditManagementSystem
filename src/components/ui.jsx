import {districtOptions,districtKey} from '../lib/upDirectory'
// Shared UI primitives (no UI library - clean, dependency-free components).
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { initials, cx, fmtBytes } from '../lib/utils'
import idb from '../lib/db'
import { classifyPreview } from '../lib/filePreview'
import { navigate } from '../lib/router'
import { exportCSV, exportXLSX } from '../lib/exporters'
import { DownloadIcon } from '@solar-icons/react/linear/download'
import { PrinterIcon } from '@solar-icons/react/linear/printer'
import { FileTextIcon } from '@solar-icons/react/linear/file-text'
import { TableIcon } from '@solar-icons/react/linear/table'
import {
  LayoutGrid, List, Search, Inbox, FileText, Package, Users, RotateCcw,
  X, ArrowLeft, ChevronLeft, ChevronRight, Check, Info, AlertCircle, ChevronDown
} from 'lucide-react'

// ---------- localStorage-backed state (view preferences etc.) ----------
export function useLocalState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key)
      return stored === null ? initial : JSON.parse(stored)
    } catch { return initial }
  })
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* session-only */ }
  }, [key, value])
  return [value, setValue]
}

// ---------- view switcher (cards / table / wide-cards) ----------
// Icon toggle group used on list pages that offer more than one layout.
// `options` default to cards + table; pass extra entries (e.g. wide) as needed.
export function ViewSwitch({ value, onChange, options, ariaLabel = 'Choose layout' }) {
  const opts = options || [
    { value: 'cards', label: 'Card view', glyph: <LayoutGrid size={15} />, title: 'Card view' },
    { value: 'table', label: 'Table view', glyph: <List size={15} />, title: 'Table view' }
  ]
  return (
    <div className="view-switch" role="group" aria-label={ariaLabel}>
      {opts.map((o) => (
        <button
          key={o.value}
          type="button"
          className={cx('view-switch-btn', value === o.value && 'active')}
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          title={o.title || o.label}
          aria-label={o.label}
        >
          <span className="view-switch-ico" aria-hidden="true">{o.glyph || o.label}</span>
        </button>
      ))}
    </div>
  )
}

// ---------- dropdown menu on a small icon button ----------
// Used wherever several download/print formats share one trigger.
export function IconActionMenu({ title, items, size = 16, align = 'right' }) {
  const [open, setOpen] = useState(false)
  const ref = useClickOutside(() => setOpen(false))
  return (
    <div className="dropdown-wrap" ref={ref} style={{ display: 'inline-block' }}>
      <button
        className={cx('btn-icon', open && 'is-open')}
        title={title}
        aria-label={title}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <DownloadIcon size={size} />
      </button>
      {open && (
        <div className="dropdown" style={align === 'left' ? { left: 0 } : undefined} role="menu">
          {items.map((it, i) => (
            <button
              key={i}
              className="menu-item"
              role="menuitem"
              onClick={() => { setOpen(false); it.onClick && it.onClick() }}
            >
              {it.icon || <FileTextIcon size={15} />}
              <span>{it.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------- export menu (CSV / Excel) for any table or result set ----------
// rows: array of arrays with `headers`, or array of objects (keys = headers).
export function ExportMenu({ name, rows, headers, label, sheetName, className }) {
  return (
    <MenuButton
      label={label || 'Export'}
      className={className}
      items={[
        { label: 'CSV (.csv)', icon: <FileTextIcon size={15} />, onClick: () => exportCSV(name, rows, headers) },
        { label: 'Excel (.xlsx)', icon: <TableIcon size={15} />, onClick: () => exportXLSX(name, rows, headers, sheetName) }
      ]}
    />
  )
}

// ---------- generic labelled dropdown button (used for export menus) ----------
// drop="up" opens the menu above the button (e.g. near the bottom of a modal).
export function MenuButton({ label, items, className, size = 14, title, drop }) {
  const [open, setOpen] = useState(false)
  const ref = useClickOutside(() => setOpen(false))
  return (
    <div className="dropdown-wrap" ref={ref} style={{ display: 'inline-block' }}>
      <button
        className={cx('btn btn-secondary btn-sm', open && 'is-open', className)}
        title={title || 'Choose an option'}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <DownloadIcon size={size} /> {label} <ChevronDown size={13} className="muted" />
      </button>
      {open && (
        <div className={cx('dropdown', drop === 'up' && 'up')} role="menu">
          {items.map((it, i) => (
            <button key={i} className="menu-item" role="menuitem" onClick={() => { setOpen(false); it.onClick && it.onClick() }}>
              {it.icon} <span>{it.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------- print button ----------
export function PrintButton({ label = 'Print', title = 'Print this page (or save as PDF)', className, onClick }) {
  return (
    <button className={cx('btn btn-secondary btn-sm no-print', className)} title={title} onClick={onClick || (() => window.print())}>
      <PrinterIcon size={14} /> {label}
    </button>
  )
}

// ---------- status → badge class maps (single source of truth) ----------
export const STATUS_CLASS = {
  'Planned': 'neutral', 'Scheduled': 'info', 'In Progress': 'warning',
  'Under Review': 'purple', 'Completed': 'success', 'Closed': 'neutral',
  'Open': 'danger', 'Action Planned': 'warning',
  'Resolved': 'success', 'Disposed': 'success', 'Overdue': 'danger',
  'Draft': 'neutral', 'In Review': 'purple', 'Approved': 'info', 'Final': 'success',
  'Published': 'success', 'Issued': 'info', 'Dispatched': 'info', 'Acknowledged': 'success',
  'Active': 'success', 'Inactive': 'neutral', 'Constituted': 'info',
  'Connected': 'success', 'Disconnected': 'neutral', 'Error': 'danger',
  'Pending': 'warning', 'Escalated': 'danger', 'Returned': 'warning', 'Declined': 'danger', 'Rejected': 'danger',
  'Compliant': 'success', 'Partially Compliant': 'warning', 'Non-Compliant': 'danger',
  'Pending review': 'warning', 'Accepted': 'success', 'Rejected - false positive': 'neutral',
  'Low': 'info', 'Moderate': 'info', 'Medium': 'warning', 'High': 'danger', 'Critical': 'danger',
  'Normal': 'info', 'Important': 'warning', 'Urgent': 'danger',
  'Submitted': 'info', 'Reviewed': 'info', 'Verified': 'success', 'N/A': 'neutral',
  'Success': 'success', 'Failed': 'danger', 'Pending Response': 'warning',
  'Current': 'success', 'Unverified': 'warning', 'Superseded': 'neutral',
  'Sent': 'success', 'Cancelled': 'neutral',
  'Partially supplied': 'warning', 'Supplied': 'info', 'Complete': 'success', 'Deficient': 'danger',
  'Draft reply': 'neutral', 'Draft agenda': 'neutral', 'Agenda published': 'info',
  'Proceedings': 'warning', 'Minutes review': 'purple', 'Minutes confirmed': 'success',
  'Forwarded': 'info', 'Sent to government': 'success'
}
export const SEVERITY_CLASS = { Critical: 'danger', High: 'danger', Medium: 'warning', Low: 'info' }
export const TYPE_CLASS = { Financial: 'purple', Performance: 'success', Compliance: 'warning', IT: 'info', Forensic: 'danger' }
export const PROGRESS_CLASS = (p) => (p >= 100 ? 'success' : p >= 60 ? 'success' : p >= 30 ? 'warning' : 'bad')

export function Badge({ children, kind }) {
  const cls = STATUS_CLASS[kind || children] || 'neutral'
  return <span className={`badge ${cls}`}>{children}</span>
}
export function SeverityBadge({ s }) {
  return <span className={`badge ${SEVERITY_CLASS[s] || 'neutral'}`}>{s}</span>
}
export function TypeBadge({ t }) {
  return <span className={`badge ${TYPE_CLASS[t] || 'neutral'}`}>{t}</span>
}
export function EscalationBadge({ level }) {
  if (!level) return <span className="muted small">-</span>
  return <span className={`badge ${level >= 2 ? 'danger' : 'warning'}`}>Level {level}</span>
}

// ---------- modal ----------
export function Modal({ open, onClose, title, sub, children, footer, size }) {
  const dialogRef=useRef(null), closeRef=useRef(onClose),titleId=useId()
  closeRef.current=onClose
  useEffect(()=>{
    if(!open)return
    const dialog=dialogRef.current,previous=document.activeElement
    const focusables=()=>[...dialog.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]):not([type=hidden]),textarea:not([disabled]),select:not([disabled]),[tabindex="0"]')].filter(x=>x.getClientRects().length)
    const top=()=>[...document.querySelectorAll('.modal[role="dialog"]')].at(-1)===dialog
    const frame=requestAnimationFrame(()=>{if(top()&&!dialog.contains(document.activeElement))(focusables()[0]||dialog).focus()})
    const onKey=e=>{
      if(!top())return
      if(e.key==='Escape'&&closeRef.current){e.preventDefault();closeRef.current()}
      if(e.key==='Tab'){const nodes=focusables(),first=nodes[0],last=nodes.at(-1);if(!first){e.preventDefault();dialog.focus()}else if(e.shiftKey&&(!dialog.contains(document.activeElement)||document.activeElement===first)){e.preventDefault();last.focus()}else if(!e.shiftKey&&(!dialog.contains(document.activeElement)||document.activeElement===last)){e.preventDefault();first.focus()}}
    }
    window.addEventListener('keydown',onKey)
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',onKey);if(previous?.isConnected&&typeof previous.focus==='function')previous.focus()}
  },[open])
  if (!open) return null
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose && onClose()}>
      <div className={cx('modal', size)} ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <div className="modal-head">
          <div>
            <h3 id={titleId}>{title}</h3>
            {sub && <div className="sub">{sub}</div>}
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

// ---------- confirm dialog ----------
export function ConfirmDialog({ open, onClose, onConfirm, title = 'Please confirm', message, confirmLabel = 'Confirm', danger, requireRemarks }) {
  const [remarks, setRemarks] = useState('')
  useEffect(() => { if (open) setRemarks('') }, [open])
  const ok = () => { onConfirm(remarks.trim()); setRemarks('') }
  return (
    <Modal
      open={open} onClose={onClose} title={title}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className={cx('btn', danger ? 'btn-danger' : 'btn-primary')} onClick={ok} disabled={requireRemarks && !remarks.trim()}>
            {confirmLabel}
          </button>
        </>
      }
    >
      <p style={{ margin: '0 0 10px' }}>{message}</p>
      {requireRemarks && (
        <div className="field">
          <label>Remarks <span className="req">*</span></label>
          <textarea className="textarea" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Reason / remarks for this action (recorded in the activity trail and notifications)" />
        </div>
      )}
    </Modal>
  )
}

// ---------- tabs ----------
export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="tabs">
      {tabs.map((t) => (
        <button key={t.key} className={cx('tab', active === t.key && 'active')} aria-pressed={active===t.key} onClick={() => onChange(t.key)}>
          {t.label}
          {t.count !== undefined && <span className="n">{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

// ---------- page header with optional back button ----------
export function PageHead({ backTo, backLabel = 'Back', title, sub, actions, children }) {
  return (
    <div className="page-head">
      {backTo && (
        <button className="back-btn" title={backLabel} onClick={() => navigate(backTo)} aria-label={backLabel}>
          <ArrowLeft size={16} />
        </button>
      )}
      <div className="titles">
        <h1>{title}</h1>
        {sub && <div className="sub">{sub}</div>}
      </div>
      {actions && <div className="actions">{actions}</div>}
      {children}
    </div>
  )
}

// ---------- stat card ----------
// Clean single-elevation white surface with a subtle top accent line and tinted icon pill.
export function StatCard({ label, value, delta, icon, strip, onClick, foot }) {
  const iconIsObject = icon && typeof icon === 'object' && !('$$typeof' in icon)
  const accent = strip || (iconIsObject ? icon.color : null)
  const isHex = typeof accent === 'string' && /^#[0-9a-fA-F]{6}$/.test(accent)
  const iconBg = isHex ? accent + '16' : undefined
  const iconColor = accent || 'var(--primary-strong)'
  return (
    <div
      className={cx('stat-card', onClick && 'clickable')}
      style={accent ? { '--stat-accent': accent } : undefined}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick() } } : undefined}
      title={onClick ? 'Click to view details' : undefined}
    >
      <div className="label">
        {icon && (
          <span className="s-ico" style={{ color: iconColor, ...(iconBg ? { background: iconBg } : {}) }}>
            {iconIsObject ? icon.glyph : icon}
          </span>
        )}
        {label}
      </div>
      <div className="value">{value}</div>
      {delta && <div className={cx('delta', delta.dir || 'flat')}>{delta.text}</div>}
      {foot && <div className="foot">{foot}</div>}
    </div>
  )
}

// ---------- progress ----------
export function Progress({ value, className, color }) {
  return (
    <div className={cx('progress', className)} title={`${value}%`}>
      <div style={{ width: `${Math.min(100, Math.max(0, value))}%`, ...(color ? { background: color } : {}) }} />
    </div>
  )
}

// ---------- avatar ----------
export function Avatar({ name, color, lg, sm, title }) {
  return (
    <span className={cx('avatar', lg && 'lg', sm && 'sm')} style={{ background: color || '#543267' }} title={title || name}>
      {initials(name)}
    </span>
  )
}
export function AvatarStack({ people = [], max = 4 }) {
  const shown = people.slice(0, max)
  const rest = people.length - shown.length
  return (
    <span className="avatar-stack" title={people.map((p) => p.name).join(', ')}>
      {shown.map((p, i) => <Avatar key={i} name={p.name} color={p.color} sm title={p.name} />)}
      {rest > 0 && <span className="avatar sm" style={{ background: 'var(--text-3)' }}>+{rest}</span>}
    </span>
  )
}

// ---------- empty state ----------
export function Empty({ icon, title, sub, children }) {
  return (
    <div className="empty">
      <div className="big" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-3)' }}>
        {icon || <Inbox size={30} strokeWidth={1.6} />}
      </div>
      <div className="t">{title}</div>
      {sub && <div className="s">{sub}</div>}
      {children && <div className="mt-2">{children}</div>}
    </div>
  )
}

// ---------- key-value list ----------
export function KV({ rows }) {
  return (
    <dl className="kv">
      {rows.map(([k, v], i) => (
        <div key={i} style={{ display: 'contents' }}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

// ---------- segmented control ----------
export function Segmented({ options, value, onChange }) {
  return (
    <div className="segmented">
      {options.map((o) => (
        <button key={o.value} className={value === o.value ? 'active' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

// ---------- info tip ----------
export function InfoTip({ text, right }) {
  const [open, setOpen] = useState(false)
  return (
    <span className={cx('info-tip', right && 'right')} onClick={(e) => e.stopPropagation()}>
      <span className="q" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)} onClick={() => setOpen((o) => !o)}>?</span>
      {open && <span className="bubble">{text}</span>}
    </span>
  )
}

// ---------- pagination ----------
export function Pagination({ page, pages, onPage, total, pageSize, onPageSize }) {
  if (pages <= 1 && !onPageSize) return null
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)
  const pageBtns = []
  const start = Math.max(1, Math.min(page - 2, pages - 4))
  const end = Math.min(pages, start + 4)
  for (let i = start; i <= end; i++) pageBtns.push(i)
  return (
    <div className="table-foot">
      <span>Showing <b>{from}–{to}</b> of <b>{total}</b></span>
      <div className="pages">
        {onPageSize && (
          <select className="select" style={{ width: 'auto', padding: '3px 24px 3px 8px', fontSize: 11.5 }} value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))}>
            {[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n} / page</option>)}
          </select>
        )}
        <button className="btn-icon" disabled={page <= 1} onClick={() => onPage(page - 1)} title="Previous page" aria-label="Previous page"><ChevronLeft size={15} /></button>
        {start > 1 && <span className="muted small">…</span>}
        {pageBtns.map((p) => (
          <button key={p} className={cx('btn-icon', p === page && 'btn-primary')} onClick={() => onPage(p)}>{p}</button>
        ))}
        {end < pages && <span className="muted small">…</span>}
        <button className="btn-icon" disabled={page >= pages} onClick={() => onPage(page + 1)} title="Next page" aria-label="Next page"><ChevronRight size={15} /></button>
      </div>
    </div>
  )
}

// ==========================================================================
// DataTable - search + filters + sorting + pagination + row click + actions
// ==========================================================================
export function DataTable({
  rows,
  columns,               // [{key, label, render(row), sort(row), exportValue(row), num, width, className, hint}]
  searchKeys,            // array of keys searched by the toolbar search box
  searchPlaceholder = 'Search…',
  filters = [],          // [{label, value, onChange, options:[{value,label}]}] - controlled by parent
  pageSize: initialPageSize = 10,
  rowClick,              // (row) => void - makes rows clickable
  actions,               // (row) => node (rendered as last column)
  actionsLabel = 'Actions',
  toolbarExtra,          // node rendered right side of toolbar
  emptyTitle = 'Nothing here yet',
  emptySub,
  csvName,               // enable CSV export with this filename
  compact,
  fixed,                 // table-layout: fixed (column width hints are respected)
  minWidth,              // px - keeps columns readable on narrow screens (scrolls instead)
  onReset                // optional () => void - resets parent-controlled filters;
                         // the built-in reset also clears search + sorting
}) {
  const [query, setQuery] = useState('')
  const [sortKey, setSortKey] = useState(null)
  const [sortDir, setSortDir] = useState('asc')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(initialPageSize)

  useEffect(() => { setPage(1) }, [query, pageSize, filters.map((f) => f.value).join('|')])

  const filtered = useMemo(() => {
    let out = rows
    const q = query.trim().toLowerCase()
    if (q && searchKeys) {
      out = out.filter((r) =>
        searchKeys.some((k) => {
          const v = typeof k === 'function' ? k(r) : r[k]
          return String(v == null ? '' : v).toLowerCase().includes(q)
        })
      )
    }
    return out
  }, [rows, query, searchKeys])

  const sorted = useMemo(() => {
    if (!sortKey) return filtered
    const col = columns.find((c) => c.key === sortKey)
    if (!col) return filtered
    const val = (r) => {
      const v = col.sort ? col.sort(r) : r[sortKey]
      if (v === null || v === undefined) return ''
      if (col.num) return Number(v) || 0
      return String(v).toLowerCase()
    }
    return [...filtered].sort((a, b) => {
      const va = val(a); const vb = val(b)
      let cmp = 0
      if (typeof va === 'number' && typeof vb === 'number') cmp = va - vb
      else cmp = String(va).localeCompare(String(vb), undefined, { numeric: true })
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [filtered, sortKey, sortDir, columns])

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const currentPage=Math.min(page,totalPages)
  const pageRows = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const onSort = (col) => {
    if (!col.sortable && !col.sort && !columns.find((c) => c.key === col.key)) return
    if (sortKey === col.key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortKey(col.key); setSortDir(col.num ? 'desc' : 'asc') }
  }

  const allCols = [...columns]
  if (actions) allCols.push({ key: '__actions', label: actionsLabel, width: 10, className: 'right' })

  return (
    <div className="table-wrap">
      {(searchKeys || filters.length > 0 || toolbarExtra || csvName) && (
        <div className="table-toolbar">
          {searchKeys && (
            <div className="search-box">
              <input className="input" aria-label={searchPlaceholder} placeholder={searchPlaceholder} value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          )}
          {filters.map((f, i) => (
            <select key={i} aria-label={f.label||'Table filter '+(i+1)} className="select" style={{ width: 'auto', minWidth: 130 }} value={f.value} onChange={(e) => f.onChange(e.target.value)}>
              {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ))}
          <div style={{ flex: 1 }} />
          {(searchKeys || filters.length > 0) && (
            <span className="table-count-pill" aria-live="polite">
              {sorted.length} result{sorted.length === 1 ? '' : 's'}
            </span>
          )}
          {(query || sortKey || onReset) && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              title="Clear search, sorting and filters"
              onClick={() => { setQuery(''); setSortKey(null); setSortDir('asc'); onReset && onReset() }}
            >
              <RotateCcw size={13} /> Reset
            </button>
          )}
          {toolbarExtra}
          {csvName && (
            <ExportMenu
              label="Export"
              title="Download — choose format"
              name={csvName}
              rows={sorted.map((r) => columns.filter((c) => c.key !== '__actions').map((c) => {
                const v = c.exportValue ? c.exportValue(r) : c.sort ? c.sort(r) : r[c.key]
                return v === null || v === undefined ? '' : v
              }))}
              headers={columns.filter((c) => c.key !== '__actions').map((c) => c.label)}
            />
          )}
        </div>
      )}
      <div className="table-scroll">
        <table
          className="table"
          style={{
            ...(compact ? { fontSize: 12 } : {}),
            ...(fixed ? { tableLayout: 'fixed' } : {}),
            ...(minWidth ? { minWidth } : {})
          }}
        >
          <thead>
            <tr>
              {allCols.map((c) => (
                <th
                  key={c.key}
                  className={cx(c.num && 'num', c.key !== '__actions' && 'sortable', c.className)}
                  style={c.width ? { width: `${c.width}%` } : undefined}
                  onClick={() => c.key !== '__actions' && onSort(c)} tabIndex={c.key==='__actions'?undefined:0} aria-sort={sortKey===c.key?(sortDir==='asc'?'ascending':'descending'):undefined} onKeyDown={e=>{if(c.key!=='__actions'&&(e.key==='Enter'||e.key===' ')){e.preventDefault();onSort(c)}}}
                  title={c.hint}
                >
                  {c.label}
                  {sortKey === c.key && <span className="sort-ind">{sortDir === 'asc' ? '▲' : '▼'}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={allCols.length}>
                  <Empty icon={<Search size={28} strokeWidth={1.6} />} title={query || filters.some((f) => f.value && f.value !== 'all') ? 'No matching records' : emptyTitle} sub={query ? 'Try a different search or filter.' : emptySub} />
                </td>
              </tr>
            )}
            {pageRows.map((r, i) => (
              <tr key={r.id || i} className={cx(rowClick && 'clickable')} onClick={rowClick ? () => rowClick(r) : undefined} tabIndex={rowClick?0:undefined} onKeyDown={rowClick?e=>{if(e.target===e.currentTarget&&(e.key==='Enter'||e.key===' ')){e.preventDefault();rowClick(r)}}:undefined}>
                {allCols.map((c) => (
                  <td key={c.key} className={cx(c.className, c.num && 'num')}>
                    {c.key === '__actions'
                      ? <div className="row-actions" onClick={(e) => e.stopPropagation()}>{actions ? actions(r) : c.render ? c.render(r) : null}</div>
                      : c.render ? c.render(r) : (r[c.key] == null ? '-' : String(r[c.key]))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={currentPage} pages={totalPages} onPage={setPage} total={sorted.length} pageSize={pageSize} onPageSize={setPageSize} />
    </div>
  )
}

// ---------- click outside hook ----------
export function useClickOutside(onOutside) {
  const ref = useRef(null)
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onOutside()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onOutside])
  return ref
}

// ---------- toast stack ----------
export function ToastStack({ toasts }) {
  if (!toasts || !toasts.length) return null
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.type}`}>
          <span style={{ display: 'inline-flex', alignItems: 'center' }}>
            {t.type === 'error' ? <AlertCircle size={15} /> : t.type === 'info' ? <Info size={15} /> : <Check size={15} />}
          </span>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  )
}

// ---------- section title ----------
export function SectionTitle({ children, hint, right }) {
  return (
    <div className="flex-between mb-2">
      <h3 style={{ fontSize: 14.5 }}>{children}{hint && <span className="muted small" style={{ fontWeight: 500, marginLeft: 8 }}>{hint}</span>}</h3>
      {right}
    </div>
  )
}

// ==========================================================================
// UserPicker - select one or many users with search + role/team/department filters
// ==========================================================================
export function UserPicker({ open, onClose, users, onDone, multi = true, title = 'Select people', initialSelected = [], excludeIds = [], noteTo, teams = [], broadcastSelection = false }) {
  const [q, setQ] = useState('')
  const [roleF, setRoleF] = useState('all')
  const [deptF, setDeptF] = useState('all')
  const [teamF, setTeamF] = useState('all')
  const [districtF, setDistrictF] = useState('all')
  const [customDistrict,setCustomDistrict]=useState('')
  const [designationF,setDesignationF]=useState('all')
  const [officeF,setOfficeF]=useState('all')
  const [picked, setPicked] = useState([])
  const searchRef = useRef(null)

  useEffect(() => {
    if (open) {
      setPicked(initialSelected || [])
      setQ(''); setRoleF('all'); setDeptF('all'); setTeamF('all'); setDistrictF('all'); setCustomDistrict(''); setDesignationF('all'); setOfficeF('all')
      setTimeout(() => searchRef.current && searchRef.current.focus(), 50)
    }
  }, [open])

  const roles = useMemo(() => Array.from(new Set(users.map((u) => u.role))), [users])
  const depts = useMemo(() => Array.from(new Set(users.map((u) => u.departmentId).filter(Boolean))), [users])
  const districts = districtOptions(users.map(u=>u.district)).map(d=>[districtKey(d),d])
  const deptName = (id) => {
    const u = users.find((x) => x.departmentId === id)
    return u && u.deptName ? u.deptName : id
  }

  const inTeam = (teamId, userId) => {
    const t = (teams || []).find((x) => x.id === teamId)
    if (!t) return false
    return t.leadId === userId || (t.memberIds || []).includes(userId)
  }

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return users
      .filter((u) => u.status === 'Active')
      .filter((u) => !excludeIds.includes(u.id))
      .filter((u) => roleF === 'all' || u.role === roleF)
      .filter((u) => deptF === 'all' || u.departmentId === deptF)
      .filter((u) => teamF === 'all' || inTeam(teamF, u.id))
      .filter(u => !broadcastSelection || districtF==='all' || districtKey(u.district)===(districtF==='__other'?districtKey(customDistrict):districtF))
      .filter(u=>!broadcastSelection||designationF==='all'||u.designation===designationF)
      .filter(u=>!broadcastSelection||officeF==='all'||u.officeName===officeF)
      .filter((u) => !s || u.name.toLowerCase().includes(s) || u.email.toLowerCase().includes(s) || (u.designation || '').toLowerCase().includes(s))
  }, [users, q, roleF, deptF, teamF, excludeIds, teams, districtF, customDistrict, designationF, officeF, broadcastSelection])

  const toggle = (id) => {
    if (!multi) { onDone([id]); onClose(); return }
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  }

  const pickedUsers = users.filter((u) => picked.includes(u.id))

  return (
    <Modal
      open={open} onClose={onClose} title={title} size="md"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!multi && picked.length !== 1} onClick={() => { onDone(picked); onClose() }}>
            {multi ? `Add ${picked.length || ''} ${picked.length === 1 ? 'person' : 'people'}` : 'Select'}
          </button>
        </>
      }
    >
      {noteTo && <p className="muted small" style={{ margin: '0 0 10px' }}>{noteTo}</p>}
      {multi && pickedUsers.length > 0 && (
        <div className="flex wrap mb-2">
          {pickedUsers.map((u) => (
            <span key={u.id} className="chip active" onClick={() => toggle(u.id)} title="Remove">
              {u.name} <X size={12} />
            </span>
          ))}
        </div>
      )}
      <div className="flex mb-2" style={{ gap: 8 }}>
        <div className="search-box" style={{ flex: 1, position: 'relative' }}>
          <input ref={searchRef} className="input" placeholder="Search by name, email or designation…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="select" style={{ width: 'auto' }} value={roleF} onChange={(e) => setRoleF(e.target.value)}>
          <option value="all">All roles</option>
          {roles.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className="select" style={{ width: 'auto' }} value={deptF} onChange={(e) => setDeptF(e.target.value)}>
          <option value="all">All departments</option>
          {depts.map((d) => <option key={d} value={d}>{deptName(d)}</option>)}
        </select>
        {teams.length > 0 && (
          <select className="select" style={{ width: 'auto' }} value={teamF} onChange={(e) => setTeamF(e.target.value)}>
            <option value="all">All teams</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        )}
      </div>
      {broadcastSelection && <div className="flex wrap mb-2" style={{gap:8}}>
        <select aria-label="District filter" className="select" style={{width:'auto'}} value={districtF} onChange={e=>setDistrictF(e.target.value)}><option value="all">All districts</option>{districts.map(([key,label])=><option key={key} value={key}>{label}</option>)}<option value="__other">Other (manual)</option></select>
        {districtF==='__other'&&<input className="input" aria-label="Manual district filter" style={{width:160}} value={customDistrict} onChange={e=>setCustomDistrict(e.target.value)}/>}
        <select aria-label="Designation filter" className="select" style={{width:'auto',maxWidth:'100%'}} value={designationF} onChange={e=>setDesignationF(e.target.value)}><option value="all">All designations</option>{[...new Set(users.map(u=>u.designation).filter(Boolean))].sort().map(d=><option key={d}>{d}</option>)}</select>
        <select aria-label="Office filter" className="select" style={{width:'auto',maxWidth:'100%'}} value={officeF} onChange={e=>setOfficeF(e.target.value)}><option value="all">All offices</option>{[...new Set(users.map(u=>u.officeName).filter(Boolean))].sort().map(d=><option key={d}>{d}</option>)}</select>
        <button type="button" className="btn btn-secondary btn-sm" disabled={!list.length} onClick={()=>setPicked(p=>[...new Set([...p,...list.map(u=>u.id)])])}>Select all matching ({list.length})</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={()=>setPicked([])}>Clear selection</button>
      </div>}
      <div className="picker-list">
        {list.length === 0 && <Empty icon={<Users size={28} strokeWidth={1.6} />} title="No people match" sub="Adjust the search or filters." />}
        {list.map((u) => (
          <div key={u.id} className={cx('picker-row', picked.includes(u.id) && 'picked')} onClick={() => toggle(u.id)}>
            <Avatar name={u.name} color={u.avatarColor} />
            <div style={{ minWidth: 0 }}>
              <div className="pr-name ellipsis">{u.name}</div>
              <div className="pr-meta ellipsis">{u.designation || u.role}{u.deptName ? ` · ${u.deptName}` : ''}{broadcastSelection && u.district ? ` · ${u.district}` : ''}{broadcastSelection && u.officeName ? ` · ${u.officeName}` : ''}</div>
            </div>
            {picked.includes(u.id) && <span className="tick"><Check size={15} /></span>}
          </div>
        ))}
      </div>
    </Modal>
  )
}

// ==========================================================================
// FilePreview - preview a stored file (pdf / image / text / word / csv).
// FilePreviewPanel is the embedded (non-modal) renderer; FilePreviewModal is
// the classic modal wrapper around it.
// ==========================================================================
// FilePreviewPanel - embedded (non-modal) preview of a stored file.
// Shares the loading / classification logic with FilePreviewModal so pages
// can host previews directly (e.g. document detail pages).
// ==========================================================================
export function FilePreviewPanel({ fileId, name, readFile = null, compact = false }) {
  // The active selection owns both its object URL and its content. A slow
  // read from a previous selection must never replace the current preview.
  const [loaded, setLoaded] = useState(null)
  useEffect(() => {
    let objectUrl
    let cancelled = false
    setLoaded(null)
    if (fileId) {
      ;(async () => {
        try {
          const record = await (readFile ? readFile(fileId) : idb.get('files', fileId))
          if (cancelled) return
          if (!record?.blob) { setLoaded({ fileId, name, error: true }); return }
          const content = await classifyPreview(record.blob, record.name || name)
          if (cancelled) return
          objectUrl = URL.createObjectURL(record.blob)
          setLoaded({ fileId, name, downloadName: record.name || name, blob: record.blob, url: objectUrl, ...content })
        } catch {
          if (!cancelled) setLoaded({ fileId, name, error: true })
        }
      })()
    }
    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [fileId, name, readFile])

  const download = async () => {
    if (!loaded?.url) return
    const a = document.createElement('a')
    a.href = loaded.url
    a.download = loaded.downloadName || name || 'file'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }
  const dlButton = <button className="btn btn-secondary btn-sm" onClick={download} disabled={!loaded?.blob}><DownloadIcon size={15} /> Download ({loaded?.blob ? fmtBytes(loaded.blob.size) : '-'})</button>

  const csv = loaded?.kind === 'csv' ? parseCsv(loaded.text) : null
  return (
    <div className={cx('file-preview-panel', compact && 'compact')}>
      {!loaded && <div role="status" className="muted small">Loading preview…</div>}
      {loaded?.error && <Empty icon={<FileText size={28} strokeWidth={1.6} />} title="Preview unavailable" sub="The file could not be loaded from storage." />}
      {loaded?.kind === 'image' && <div className="preview-frame"><img src={loaded.url} alt={name} /></div>}
      {loaded?.kind === 'pdf' && <>
        <div className="preview-frame"><iframe sandbox="" src={loaded.url} title={name} /></div>
        <p className="muted small">If the browser cannot display this PDF, use Download.</p>
      </>}
      {loaded?.kind === 'word' && <div className="preview-frame"><iframe sandbox="" title={name} srcDoc={loaded.html} /></div>}
      {loaded?.kind === 'text' && <div className="preview-frame"><div className="preview-text">{loaded.text}</div></div>}
      {csv && (csv.rows.length ? <CsvTable csv={csv} /> : <Empty title="Empty CSV" sub="This file has no data rows." />)}
      {loaded?.kind === 'download' && <Empty icon={<Package size={28} strokeWidth={1.6} />} title="Preview not available for this format" sub="Download the original file to open it in its native application.">
        <button className="btn btn-primary btn-sm" onClick={download}><DownloadIcon size={16} /> Download file</button>
      </Empty>}
      {loaded?.blob && loaded?.kind !== 'download' && <div className="file-preview-panel-foot">{dlButton}</div>}
    </div>
  )
}

export function FilePreviewModal({ open, onClose, fileId, name, initialExpanded = false, readFile = null }) {
  const [expanded, setExpanded] = useState(initialExpanded)
  return (
    <Modal open={open} onClose={onClose} title={name || 'File preview'} size={expanded ? "preview-expanded" : "lg"}
      footer={<>
        <button className="btn btn-secondary" onClick={() => setExpanded(v => !v)}>{expanded ? "Normal size" : "Expand preview"}</button>
        <button className="btn btn-secondary" onClick={onClose}>Close</button>
      </>}
    >
      <FilePreviewPanel fileId={open ? fileId : null} name={name} readFile={readFile} />
    </Modal>
  )
}

// minimal CSV parser (handles quoted cells)
function parseCsv(text) {
  const rows = []
  let row = []
  let cell = ''
  let inQ = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQ) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') inQ = false
      else cell += c
    } else if (c === '"') inQ = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell); cell = ''
      rows.push(row); row = []
    } else cell += c
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row) }
  return { rows: rows.filter((r) => r.some((x) => x !== '')) }
}

function CsvTable({ csv }) {
  const [head, ...body] = csv.rows
  return (
    <div className="preview-frame" style={{ background: 'var(--surface)' }}>
      <div className="table-scroll" style={{ maxHeight: 420, overflowY: 'auto' }}>
        <table className="table" style={{ fontSize: 11.5 }}>
          <thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
          <tbody>
            {body.slice(0, 100).map((r, i) => (
              <tr key={i}>{head.map((_, j) => <td key={j}>{r[j] ?? ''}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      {body.length > 100 && <div className="muted tiny" style={{ padding: '6px 12px' }}>Showing first 100 of {body.length} rows — download for the full file.</div>}
    </div>
  )
}

// ---------- remarks input block (used by approve/reject/escalate dialogs) ----------
export function RemarksBlock({ value, onChange, label = 'Remarks', required, placeholder = 'Recorded in the activity trail and included in notifications' }) {
  return (
    <div className="field">
      <label>{label} {required && <span className="req">*</span>}</label>
      <textarea className="textarea wide" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  )
}

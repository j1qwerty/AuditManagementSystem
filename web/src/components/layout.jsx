// App shell: sidebar (role-filtered navigation), topbar with global search,
// notifications (color-coded, click-through) and user menu.
import {complianceCases} from '../lib/complianceCases.js'
import { useMemo, useState, useCallback, useEffect, useRef } from 'react'
import { Link, navigate, useRoute, useNavHistory, goBack, routeTitle } from '../lib/router'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { canModule, canRoute, ROLES } from '../lib/permissions'
import { Avatar, Badge, useClickOutside, ToastStack } from './ui'
import { fmtRelative } from '../lib/utils'
import config from '../lib/config'
import { Widget5Icon } from '@solar-icons/react/linear/widget-5'
import { CalendarDateIcon } from '@solar-icons/react/linear/calendar-date'
import { ClipboardListIcon } from '@solar-icons/react/linear/clipboard-list'
import { DangerTriangleIcon } from '@solar-icons/react/linear/danger-triangle'
import { ShieldCheckIcon } from '@solar-icons/react/linear/shield-check'
import { ChartIcon } from '@solar-icons/react/linear/chart'
import { DocumentTextIcon } from '@solar-icons/react/linear/document-text'
import { Buildings2Icon } from '@solar-icons/react/linear/buildings-2'
import { UsersGroupRoundedIcon } from '@solar-icons/react/linear/users-group-rounded'
import { DocumentsIcon } from '@solar-icons/react/linear/documents'
import { UsersGroupTwoRoundedIcon } from '@solar-icons/react/linear/users-group-two-rounded'
import { HistoryIcon } from '@solar-icons/react/linear/history'
import { SettingsIcon } from '@solar-icons/react/linear/settings'
import { QuestionCircleIcon } from '@solar-icons/react/linear/question-circle'
import { BellIcon } from '@solar-icons/react/linear/bell'
import { ChatRoundIcon } from '@solar-icons/react/linear/chat-round'
import { UserCircleIcon } from '@solar-icons/react/linear/user-circle'
import { LogoutIcon } from '@solar-icons/react/linear/logout'
import { ArrowLeftIcon } from '@solar-icons/react/linear/arrow-left'
import { Menu, X } from 'lucide-react'

const NAV = [
  { group: null, items: [{ key: 'dashboard', label: 'Dashboard', Icon: Widget5Icon, to: '/dashboard' }, { key: 'notices', label: 'Notices', Icon: BellIcon, to: '/notices' }, { key: 'inbox', label: 'My Tasks', Icon: ClipboardListIcon, to: '/inbox' }] },
  {
    group: 'Auditing',
    items: [
      { key: 'planning', label: 'Audit Planning', Icon: CalendarDateIcon, to: '/planning' },
      { key: 'audits', label: 'Audits', Icon: ClipboardListIcon, to: '/audits' },
      { key: 'findings', label: 'Findings', Icon: DangerTriangleIcon, to: '/findings' },
      { key: 'compliance', label: 'Compliance', Icon: ShieldCheckIcon, to: '/compliance' }
    ]
  },
  {
    group: 'Reporting',
    items: [
      { key: 'analytics', label: 'Analytics', Icon: ChartIcon, to: '/analytics' },
      { key: 'returns', label: 'Periodic Returns', Icon: DocumentTextIcon, to: '/returns' },
      { key: 'reports', label: 'Audit Reports', Icon: DocumentTextIcon, to: '/reports' }
    ]
  },
  {
    group: 'Workspace',
    items: [
      { key: 'departments', label: 'Departments & Offices', Icon: Buildings2Icon, to: '/departments' },
      { key: 'committees', label: 'Audit Committees', Icon: CalendarDateIcon, to: '/committees' },
      { key: 'teams', label: 'Teams', Icon: UsersGroupRoundedIcon, to: '/teams' },
      { key: 'rules', label: 'Rules & Government Orders', Icon: DocumentTextIcon, to: '/rules' },
      { key: 'documents', label: 'Documents', Icon: DocumentsIcon, to: '/documents' },
      { key: 'messages', label: 'Messages', Icon: ChatRoundIcon, to: '/messages' }
    ]
  },
  {
    group: 'Administration',
    items: [
      { key: 'users', label: 'Users & Roles', Icon: UsersGroupTwoRoundedIcon, to: '/users' },
      { key: 'activity', label: 'Activity Log', Icon: HistoryIcon, to: '/activity' },
      { key: 'settings', label: 'Settings', Icon: SettingsIcon, to: '/settings' }
    ]
  },
  {
    group: 'Help',
    items: [
      { key: 'guide', label: 'Project Guide', Icon: QuestionCircleIcon, to: '/guide' }
    ]
  }
]


const NAV_COLLAPSED_KEY = config.storagePrefix + '_nav_collapsed'
function readCollapsed() {
  try { return JSON.parse(localStorage.getItem(NAV_COLLAPSED_KEY) || '{}') || {} } catch { return {} }
}

export function AppLayout({ children }) {
  const { currentUser, data, unreadCount, unreadThreads, markNotificationRead, markAllNotificationsRead, toasts } = useData()
  const { logout } = useAuth()
  const path = useRoute()
  const [notifOpen, setNotifOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [searchFocus, setSearchFocus] = useState(false)
  const [navCollapsed, setNavCollapsed] = useState(readCollapsed)
  const searchInput = useRef(null)
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  // Close mobile drawer whenever route changes
  useEffect(() => {
    setMobileNavOpen(false)
  }, [path])

  const toggleGroup = (label) => {
    setNavCollapsed((prev) => {
      const next = { ...prev, [label]: !prev[label] }
      try { localStorage.setItem(NAV_COLLAPSED_KEY, JSON.stringify(next)) } catch { /* session-only */ }
      return next
    })
  }

  // Ctrl/Cmd-K jumps to the global search; Escape clears it or closes mobile drawer.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        const tag = (document.activeElement || {}).tagName
        if (tag === 'INPUT' && document.activeElement !== searchInput.current) return
        e.preventDefault()
        searchInput.current?.focus()
        setSearchFocus(true)
      }
      if (e.key === 'Escape') {
        if (document.activeElement === searchInput.current) {
          setSearch('')
          searchInput.current?.blur()
        }
        setMobileNavOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const notifRef = useClickOutside(() => setNotifOpen(false))
  const userRef = useClickOutside(() => setUserMenuOpen(false))
  const searchRef = useClickOutside(() => setSearchFocus(false))
  const { canBack, target } = useNavHistory()

  const activeModule = useMemo(() => '/' + path.split('?')[0].split('/')[1], [path])

  const myNotifications = useMemo(
    () =>
      currentUser
        ? data.notifications
            .filter((n) => n.userId === '*' || n.userId === currentUser.id)
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
            .slice(0, 30)
        : [],
    [data.notifications, currentUser]
  )

  const counts = useMemo(() => {
    const openFindings = data.findings.filter((f) => !['Resolved', 'Closed','Disposed'].includes(f.status)).length
    const activeAudits = data.audits.filter((a) => ['In Progress', 'Under Review'].includes(a.status)).length
    const overdue = complianceCases(data.observations,data.findings).filter((o) => o.status !== 'Resolved' && new Date(o.dueDate) < new Date()).length
    return { openFindings, activeAudits, overdue, unreadMsg: unreadThreads.size }
  }, [data, unreadThreads])

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q || q.length < 2) return []
    const out = []
    data.audits.filter((a) => (a.title + a.code).toLowerCase().includes(q)).slice(0, 4)
      .forEach((a) => out.push({ type: 'Audit', label: `${a.code} — ${a.title}`, to: `/audit/${a.id}` }))
    data.departments.filter((d) => d.name.toLowerCase().includes(q)).slice(0, 3)
      .forEach((d) => out.push({ type: 'Department', label: d.name, to: `/department/${d.id}` }))
    data.findings.filter((f) => f.title.toLowerCase().includes(q)).slice(0, 3)
      .forEach((f) => out.push({ type: 'Finding', label: f.title, to: '/findings/'+encodeURIComponent(f.id) }))
    data.teams.filter((t) => t.name.toLowerCase().includes(q)).slice(0, 2)
      .forEach((t) => out.push({ type: 'Team', label: t.name, to: '/teams' }))
    data.users.filter((u) => u.name.toLowerCase().includes(q)).slice(0, 3)
      .forEach((u) => out.push({ type: 'User', label: u.name, to: '/users' }))
    return out.filter(result => canRoute(currentUser, result.to))
  }, [search, data, currentUser])

  const onNotifClick = useCallback(
    (n) => {
      markNotificationRead(n)
      setNotifOpen(false)
      if (n.link) navigate(n.link.replace('#', ''))
    },
    [markNotificationRead]
  )

  const role = currentUser ? ROLES[currentUser.role] : null
  const crumb = path.startsWith('/audit/')
    ? 'Audits / Audit Detail'
    : path.startsWith('/department/')
      ? 'Departments & Offices / Department Profile'
      : routeTitle(activeModule) || 'Audit Management'

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${mobileNavOpen ? 'open' : ''}`}
        onClick={() => setMobileNavOpen(false)}
        aria-hidden={!mobileNavOpen}
      />
      <aside className={`sidebar ${mobileNavOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="logo">A</div>
          <div style={{ minWidth: 0 }}>
            <div className="name ellipsis">{config.appShortName} Platform</div>
            <div className="org ellipsis">{config.orgUnit}</div>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={16} />
          </button>
        </div>
        <nav className="sidebar-nav">
          {NAV.map((g, gi) => {
            const items = g.items.filter(it => canRoute(currentUser, it.to))
            if (!items.length) return null
            const collapsed = !!navCollapsed[g.group]
            return (
              <div key={gi} className={collapsed ? 'nav-group is-collapsed' : 'nav-group'}>
                {g.group && (
                  <button
                    type="button"
                    className="nav-group-toggle"
                    aria-expanded={!collapsed}
                    aria-label={(collapsed ? 'Expand ' : 'Collapse ') + g.group}
                    onClick={() => toggleGroup(g.group)}
                  >
                    <span className="nav-group-label">{g.group}</span>
                    <svg className="chev" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 3.5L5 6l2.5-2.5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </button>
                )}
                {!collapsed && items.map((it) => {
                  const isActive = activeModule === it.to || (it.to === '/findings' && activeModule === '/objections') || (it.to === '/audits' && path.startsWith('/audit/')) || (it.to === '/departments' && path.startsWith('/department/'))
                  const count = it.key === 'audits' ? counts.activeAudits : it.key === 'findings' ? counts.openFindings : it.key === 'compliance' ? (canModule(currentUser, 'compliance') ? counts.overdue : null) : it.key === 'messages' ? counts.unreadMsg : null
                  const Icon = it.Icon
                  return (
                    <Link key={it.key} to={it.to} className={`nav-item ${isActive ? 'active' : ''}`} onClick={() => setMobileNavOpen(false)}>
                      <span className="ico"><Icon size={18} /></span>
                      <span>{it.key === 'compliance' && !canModule(currentUser, 'compliance') ? 'Communication Log' : routeTitle(it.to)}</span>
                      {count > 0 && <span className="count">{count}</span>}
                    </Link>
                  )
                })}
              </div>
            )
          })}
        </nav>
        <div className="sidebar-footer">
          <div>{config.orgName}</div>
          <div>{config.orgUnit} · FY {config.fiscalYear}</div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <button
            type="button"
            className="topbar-icon-btn mobile-menu-btn"
            onClick={() => setMobileNavOpen((o) => !o)}
            title="Open navigation menu"
            aria-label="Open navigation menu"
            aria-expanded={mobileNavOpen}
          >
            <Menu size={18} />
          </button>
          <button
            className="topbar-icon-btn back-nav"
            disabled={!canBack}
            onClick={goBack}
            title={canBack ? `Back to ${routeTitle(target)}` : 'No previous page yet'}
            aria-label="Go back"
          >
            <ArrowLeftIcon size={18} />
          </button>
          <span className="crumb">{crumb}</span>
          <div className="topbar-spacer" />

          <div className="dropdown-wrap global-search" ref={searchRef} style={{ position: 'relative' }}>
            <input
              ref={searchInput}
              className="input"
              style={{ width: 250 }}
              placeholder="Search audits, departments, findings…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={() => setSearchFocus(true)}
              onKeyDown={(e) => { if (e.key === 'Enter' && searchResults[0]) { navigate(searchResults[0].to); setSearch(''); setSearchFocus(false) } }}
            />
            <span className="kbd-hint" aria-hidden="true">{/Mac|iP(hone|ad|od)/.test(navigator.userAgent) ? '⌘ K' : 'Ctrl K'}</span>
            {searchFocus && search.trim().length >= 2 && (
              <div className="dropdown" style={{ left: 0, right: 'auto', minWidth: 340 }}>
                <div className="dropdown-head">Results</div>
                <div className="dropdown-body">
                  {searchResults.length === 0 ? (
                    <div className="muted small" style={{ padding: '14px 16px' }}>
                      No matches for “{search.trim()}”.
                    </div>
                  ) : searchResults.map((r, i) => (
                    <div key={i} className="dropdown-item" onClick={() => { navigate(r.to); setSearch(''); setSearchFocus(false) }}>
                      <div>
                        <div className="t">{r.label}</div>
                        <div className="b muted">{r.type}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="dropdown-wrap" ref={notifRef}>
            <button className="topbar-icon-btn" onClick={() => setNotifOpen((o) => !o)} title="Notifications">
              <BellIcon size={19} />
              {unreadCount > 0 && <span className="dot">{unreadCount}</span>}
            </button>
            {notifOpen && (
              <div className="dropdown" style={{ minWidth: 370 }}>
                <div className="dropdown-head">
                  Notifications
                  <button className="btn btn-ghost btn-sm" onClick={markAllNotificationsRead}>Mark all read</button>
                </div>
                <div className="dropdown-body">
                  {myNotifications.length === 0 && <div className="empty" style={{ padding: 24 }}><div className="t">No notifications</div></div>}
                  {myNotifications.map((n) => {
                    const unread = !(n.readBy || []).includes(currentUser.id)
                    return (
                      <div key={n.id} className="dropdown-item" onClick={() => onNotifClick(n)} style={{ padding: 0, overflow: 'hidden' }}>
                        <span className={`notif-type nt-${n.type}`} title={n.type} />
                        <div style={{ flex: 1, padding: '10px 14px 10px 10px' }}>
                          <div className="t" style={unread ? { color: 'var(--text)' } : { color: 'var(--text-2)' }}>{n.title}</div>
                          {n.type === 'Notice' && (
                            <span className={'badge ' + (n.priority === 'Urgent' ? 'danger' : 'warning')} style={{ marginTop: 4 }}>
                              Official notice · {n.priority || 'Important'}
                            </span>
                          )}
                          <div className="b">{n.type==='Notice' ? (n.body||'').slice(0,150)+((n.body||'').length>150?'…':'') : n.body}</div>
                          {n.type==='Notice' && <button className="btn btn-ghost btn-sm" onClick={e=>{e.stopPropagation();onNotifClick(n)}}>Read more</button>}
                          {n.remarks && <div className="b" style={{ color: 'var(--thistle-700)', fontStyle: 'italic' }}>“{n.remarks}”</div>}
                          <div className="time">{n.type} · {fmtRelative(n.timestamp)}</div>
                        </div>
                        {unread && <span style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--thistle-500)', flexShrink: 0, marginTop: 5, marginRight: 10 }} />}
                      </div>
                    )
                  })}
                  <button className="btn btn-ghost btn-sm" style={{margin:8}} onClick={()=>{setNotifOpen(false);navigate('/notices')}}>View all notices</button>
                </div>
              </div>
            )}
          </div>

          <div className="dropdown-wrap">
            <button className="topbar-icon-btn" title="Messages" onClick={() => navigate('/messages')}>
              <ChatRoundIcon size={19} />
              {counts.unreadMsg > 0 && <span className="dot" style={{ background: 'var(--sky-500)' }}>{counts.unreadMsg}</span>}
            </button>
          </div>

          <div className="dropdown-wrap" ref={userRef}>
            <div className="user-chip" onClick={() => setUserMenuOpen((o) => !o)}>
              <div className="meta">
                <div className="n">{currentUser.name}</div>
                <div className="r">{role ? role.label : ''}</div>
              </div>
              <Avatar name={currentUser.name} color={currentUser.avatarColor} />
            </div>
            {userMenuOpen && (
              <div className="dropdown" style={{ minWidth: 210 }}>
                <div className="dropdown-head" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>{currentUser.name}</div>
                  <div style={{ fontSize: 11.5, fontWeight: 500 }}>{currentUser.email}</div>
                  <div style={{ marginTop: 3 }}><Badge kind={role ? role.label : ''}>{role ? role.label : ''}</Badge></div>
                </div>
                <Link className="menu-item" to="/profile" onClick={() => setUserMenuOpen(false)}>
                  <UserCircleIcon size={16} /> My Profile
                </Link>
                {canModule(currentUser, 'guide') && (
                  <Link className="menu-item" to="/guide" onClick={() => setUserMenuOpen(false)}>
                    <QuestionCircleIcon size={16} /> Project Guide
                  </Link>
                )}
                <button className="menu-item" style={{ width: '100%', textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer', color: 'var(--danger)', fontWeight: 600 }} onClick={logout}>
                  <LogoutIcon size={16} /> Sign out
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="page-content">{!online&&<div role="status" className="callout mb-3"><b>Offline workspace</b><div className="small">Changes are saved on this browser. No external synchronization is available.</div></div>}{children}</main>
      </div>
      <ToastStack toasts={toasts} />
    </div>
  )
}

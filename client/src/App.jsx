// App root: providers (auth → data) and the hash router with auth + RBAC guards.
import { useEffect } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { DataProvider, useData } from './context/DataContext'
import { useRoute, navigate, matchPath } from './lib/router'
import { canRoute, ROLES } from './lib/permissions'
import config from './lib/config'
import { AppLayout } from './components/layout'
import { ToastStack, Empty } from './components/ui'

import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import SystemStudy from './pages/SystemStudy'
import Departments, { DepartmentDetail } from './pages/Departments'
import Planning from './pages/Planning'
import Audits from './pages/Audits'
import AuditDetail from './pages/AuditDetail'
import Findings, { FindingDetail } from './pages/Findings'
import ObjectionRegister from './components/ObjectionRegister'
import Compliance, { ComplianceDetail } from './pages/Compliance'
import Analytics from './pages/Analytics'
import Reports, { ReportDetail } from './pages/Reports'
import Documents, { DocumentDetail } from './pages/Documents'
import Messages from './pages/Messages'
import Committees from './pages/Committees'
import Returns, { ReturnDetail } from './pages/Returns'
import Inbox from './pages/Inbox'
import RuleReferences, { RuleReferenceDetail } from './pages/RuleReferences'
import Notices from './pages/Notices'
import Teams, { TeamDetail } from './pages/Teams'
import Users from './pages/admin/Users'
import ActivityLog from './pages/admin/ActivityLog'
import Settings from './pages/admin/Settings'
import Profile from './pages/Profile'
import Guide from './pages/Guide'

export default function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <Router />
      </DataProvider>
    </AuthProvider>
  )
}

const ROUTES = [
  { path: '/dashboard', render: () => <Dashboard /> },
  { path: '/departments', render: () => <Departments /> },
  { path: '/department/:id', render: (p) => <DepartmentDetail id={p.id} /> },
  { path: '/department/:id/study', render: (p) => <SystemStudy key={p.id} id={p.id} /> },
  { path: '/planning', render: () => <Planning /> },
  { path: '/audits', render: () => <Audits /> },
  { path: '/audit/:id', render: (p) => <AuditDetail key={p.id} id={p.id} /> },
  { path: '/findings', render: () => <Findings /> },
  { path: '/findings/:id', render: (p) => <FindingDetail key={p.id} id={p.id} /> },
  { path: '/objections', render: () => <ObjectionRegister /> },
  { path: '/compliance', render: () => <Compliance /> },
  { path: '/compliance/:id', render: (p) => <ComplianceDetail key={p.id} id={p.id} /> },
  { path: '/analytics', render: () => <Analytics /> },
  { path: '/reports', render: () => <Reports /> },
  { path: '/reports/:id', render: (p) => <ReportDetail key={p.id} id={p.id} /> },
  { path: '/documents', render: () => <Documents /> },
  { path: '/documents/:id', render: (p) => <DocumentDetail key={p.id} id={p.id} /> },
  { path: '/rules', render: () => <RuleReferences /> },
  { path: '/rules/:id', render: (p) => <RuleReferenceDetail key={p.id} id={p.id} /> },
  { path: '/inbox', render: () => <Inbox /> },
  { path: '/returns', render: () => <Returns /> },
  { path: '/returns/:id', render: (p) => <ReturnDetail key={p.id} id={p.id} /> },
  { path: '/committees', render: () => <Committees /> },
  { path: '/notices', render: () => <Notices /> },
  { path: '/notices/:id', render: (p) => <Notices noticeId={p.id} /> },
  { path: '/messages', render: () => <Messages /> },
  { path: '/teams', render: () => <Teams /> },
  { path: '/teams/:id', render: (p) => <TeamDetail key={p.id} id={p.id} /> },
  { path: '/users', render: () => <Users /> },
  { path: '/activity', render: () => <ActivityLog /> },
  { path: '/settings', render: () => <Settings /> },
  { path: '/profile', render: () => <Profile /> },
  { path: '/guide', render: () => <Guide /> }
]

function Router() {
  const path = useRoute()
  const { session, booted, invalidateSession } = useAuth()
  const { ready, currentUser, toasts, data, workspaceEmpty, loadError } = useData()

  // default redirect
  useEffect(() => {
    if (path === '/' || path === '') {
      navigate(session ? '/dashboard' : '/login')
    }
    // a signed-in user never needs the sign-in screen
    if (path === '/login' && session && currentUser) navigate('/dashboard')
  }, [path, session, currentUser])

  // A session whose account no longer exists (the local database was reset,
  // or the user record was removed) is invalidated automatically: the user
  // lands on the real sign-in page with a notice instead of a dead-end screen.
  // If the workspace itself could not load any accounts, the sign-in page is
  // still shown (with a warning there) so the app never blocks on a database
  // problem - reload heals it.
  const workspaceLoaded = ready && !loadError && (data.users.length > 0 || workspaceEmpty || !config.seedDemoData)
  useEffect(() => {
    if (booted && ready && session && !currentUser && workspaceLoaded) {
      invalidateSession('Your session is no longer valid. Please sign in again.')
    }
  }, [booted, ready, session, currentUser, workspaceLoaded, invalidateSession])

  if (!booted || (session && !ready)) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-3)', fontSize: 14 }}>
        Preparing your workspace…
      </div>
    )
  }

  // The sign-in screen is always reachable - with a session whose account
  // cannot be resolved (stale or workspace without accounts) it stays the
  // landing view; the effect above turns a stale session into a notice.
  if (!session || !currentUser) {
    return (
      <>
        <Login />
        <ToastStack toasts={toasts} />
      </>
    )
  }

  // match route
  let matched = null
  let params = null
  for (const r of ROUTES) {
    const p = matchPath(r.path, path)
    if (p) { matched = r; params = p; break }
  }

  if (!matched) {
    return (
      <AppLayout key={currentUser.id+':'+(currentUser.appointment?.id||currentUser.role)}>
        <Empty icon="?" title="Page not found" sub={`No route matches "${path}".`}>
          <button className="btn btn-secondary" onClick={() => navigate('/dashboard')}>Back to dashboard</button>
        </Empty>
      </AppLayout>
    )
  }

  // Every matched route must also be present in the shared route policy.
  if (!canRoute(currentUser, path)) {
    return (
      <AppLayout key={currentUser.id+':'+(currentUser.appointment?.id||currentUser.role)}>
        <Empty icon="⛨" title="Access denied" sub={`The ${ROLES[currentUser.role] ? ROLES[currentUser.role].label : currentUser.role} role does not have access to this module.`}>
          <button className="btn btn-secondary" onClick={() => navigate(currentUser.role==='unassigned'?'/profile':'/dashboard')}>{currentUser.role==='unassigned'?'Choose appointment':'Back to dashboard'}</button>
        </Empty>
      </AppLayout>
    )
  }

  return (
    <AppLayout key={currentUser.id+':'+(currentUser.appointment?.id||currentUser.role)}>
      {matched.render(params || {})}
    </AppLayout>
  )
}

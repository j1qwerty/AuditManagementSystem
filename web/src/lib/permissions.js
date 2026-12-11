import {resolveActor,selectedAppointment} from './appointmentRules.js'
// Role-based access control (RBAC).
// MODULES decide which navigation entries each role sees.
// ACTIONS are fine-grained permissions that the administrator can edit
// at runtime (Users & Roles -> Roles & Permissions) - the defaults below
// are seeded into the rolePermissions store on first launch.

export const ROLES = {
  admin: {
    key: 'admin',
    label: 'System Administrator',
    description: 'Full application access and every registered permission. Official workflow decisions still require valid records and independent actors.',
    color: '#70428a'
  },
  director: {
    key: 'director',
    label: 'Audit Director',
    description: 'Strategic oversight and planning, high-level reporting, budget and resource audits, policy configuration.',
    color: '#b45309'
  },
  cao: {
    key: 'cao',
    label: 'Chief Audit Officer',
    description: 'Audit planning and scheduling, team management, quality review and approval, performance monitoring.',
    color: '#0f766e'
  },
  senior: {
    key: 'senior',
    label: 'Senior Audit Officer',
    description: 'Audit execution and documentation, findings analysis, team coordination, stakeholder communication.',
    color: '#036dc9'
  },
  junior: {
    key: 'junior',
    label: 'Junior Audit Officer',
    description: 'Field audit execution, data collection, evidence gathering and work-paper preparation.',
    color: '#0488fb'
  },
  coordinator: {
    key: 'coordinator',
    label: 'Department Coordinator',
    description: 'Department coordination, data provision and validation, responses to audit queries, compliance reporting.',
    color: '#ff3381'
  }
}

export const ROLE_ORDER = ['admin', 'director', 'cao', 'senior', 'junior', 'coordinator']

// Hierarchy levels for reminder / escalation targeting (1 = highest).
// Used to offer role-based recipient groups: above / same level / below.
export const ROLE_LEVEL = { admin: 1, director: 2, cao: 3, senior: 4, junior: 5, coordinator: 5 }

// Modules each role can open (sidebar is filtered by this map).
export const MODULES = {
  dashboard: ['admin', 'director', 'cao', 'senior', 'junior', 'coordinator'],
  departments: ['admin', 'director', 'cao', 'senior', 'junior', 'coordinator'],
  planning: ['admin', 'director', 'cao', 'senior'],
  audits: ['admin', 'director', 'cao', 'senior', 'junior', 'coordinator'],
  findings: ['admin', 'director', 'cao', 'senior', 'junior', 'coordinator'],
  compliance: ['admin', 'director', 'cao', 'senior', 'coordinator'],
  // All existing roles can see their permitted communication logs.
  complianceLog: ROLE_ORDER,
  notices: ROLE_ORDER,
  committees: ROLE_ORDER,
  inbox: ROLE_ORDER,
  rules: ROLE_ORDER,
  returns: ['admin','director','cao','senior'],
  analytics: ['admin', 'director', 'cao', 'senior'],
  reports: ['admin', 'director', 'cao', 'senior', 'junior', 'coordinator'],
  documents: ['admin', 'director', 'cao', 'senior', 'junior', 'coordinator'],
  messages: ['admin', 'director', 'cao', 'senior', 'junior', 'coordinator'],
  teams: ['admin', 'director', 'cao'],
  users: ['admin'],
  activity: ['admin', 'director'],
  settings: ['admin'],
  profile: ['admin', 'director', 'cao', 'senior', 'junior', 'coordinator'],
  guide: ['admin', 'director', 'cao', 'senior', 'junior', 'coordinator']
}

// Fine-grained action permissions. Labels are shown in the admin permission
// editor. Defaults are seeded into the rolePermissions store and can then be
// edited by the administrator.
export const ACTIONS = {
  'reference.manage':{label:'Register and submit official rule references',roles:['cao']},
  'reference.review':{label:'Independently verify rule sources',roles:['director','cao']},
  'correspondence.issue':{label:'Dispatch official office correspondence',roles:[]},
  'correspondence.receive':{label:'Receive official office correspondence',roles:[]},
  'notice.compose':{label:'Compose official notices',roles:[]},
  'notice.issue':{label:'Issue official notices',roles:[]},
  'notice.schedule':{label:'Schedule and revise notices',roles:[]},
  'notice.cancel':{label:'Cancel scheduled notices',roles:[]},
  'notice.statewide':{label:'Select statewide notice recipients',roles:[]},
  'returns.consolidate': {label:'Prepare statewide Directorate consolidation',roles:[]},
  'returns.state.forward': {label:'Record State Internal Auditor forwarding',roles:[]},
  'returns.directive.manage': {label:'Register and review state committee directives',roles:[]},
  'returns.directive.respond': {label:'Respond to assigned state directive',roles:[]},
  'returns.period.manage': {label:'Configure approved return periods',roles:[]},
  'returns.prepare': {label:'Prepare and submit department returns',roles:[]},
  'returns.review': {label:'Independently review department returns',roles:[]},
  'reminders.referral.request': {label:'Request a limited cross-office referral',roles:[]},
  'reminders.referral.approve': {label:'Independently approve cross-office referrals',roles:[]},
  'reminders.policy': {label:'Record approved official follow-up policy',roles:[]},
  'para.dispose': {label:'Record official para disposal / request legal authority',roles:[]},
  'para.authority.approve': {label:'Independently decide legal disposal authority',roles:[]},
  'para.reopen.request': {label:'Request official para reopening',roles:[]},
  'para.reopen.approve': {label:'Independently decide official para reopening',roles:[]},
  'committee.constitute': {label:'Manage committee constitutions (create, edit, delete)',roles:['admin','director','cao']},
  'committee.participate': {label:'Participate in named committee',roles:[]},
  'department.manage':{label:'Manage departments and units',roles:['admin']},
  'audit.create': { label: 'Create audits', roles: ['admin', 'cao'] },
  'audit.edit': { label: 'Edit audit details', roles: ['admin', 'cao'] },
  'audit.execute': { label: 'Execute audit (checklist, evidence, work papers)', roles: ['admin', 'cao', 'senior', 'junior'] },
  'audit.submitReview': { label: 'Submit audit for review', roles: ['admin', 'cao', 'senior'] },
  'audit.approve': { label: 'Approve / reject audits', roles: ['admin', 'cao'] },
  'audit.finalise': { label: 'Finalise and issue audit reports', roles: ['admin', 'director'] },
  'finding.create': { label: 'Raise findings', roles: ['admin', 'cao', 'senior', 'junior'] },
  'finding.respond': { label: 'Respond to findings (department)', roles: ['admin', 'coordinator'] },
  'finding.close': { label: 'Close findings', roles: ['admin', 'cao', 'senior'] },
  'observation.update': { label: 'Update compliance observations', roles: ['admin', 'cao', 'senior', 'coordinator'] },
  'observation.resolve': { label: 'Resolve compliance observations', roles: ['admin', 'cao', 'senior'] },
  'observation.escalate': { label: 'Escalate compliance observations', roles: ['admin', 'cao', 'senior'] },
  'planning.manage': { label: 'Manage audit plan and calendar', roles: ['admin', 'cao', 'director'] },
  'team.manage': { label: 'Create and manage teams', roles: ['admin', 'cao'] },
  'report.create': { label: 'Generate reports', roles: ['admin', 'cao', 'senior'] },
  'report.approve': { label: 'Approve reports', roles: ['admin', 'director', 'cao'] },
  'report.template': { label: 'Manage report templates', roles: ['admin', 'cao'] },
  'document.upload': { label: 'Upload documents', roles: ['admin', 'director', 'cao', 'senior', 'junior', 'coordinator'] },
  'document.share': { label: 'Share documents', roles: ['admin', 'cao', 'senior'] },
  'document.delete': { label: 'Delete documents', roles: ['admin', 'cao'] },
  'message.send': { label: 'Send messages', roles: ['admin', 'director', 'cao', 'senior', 'junior', 'coordinator'] },
  'user.manage': { label: 'Manage users and permissions', roles: ['admin'] },
  'settings.manage': { label: 'Manage system settings', roles: ['admin'] },
  'reminders.send': { label: 'Send reminders', roles: ['admin', 'cao', 'senior', 'director'] },
  'risk.recalculate': { label: 'Recalculate risk scores', roles: ['admin', 'cao', 'director'] },
  'anomaly.review': { label: 'Review flagged transactions', roles: ['admin', 'cao', 'senior'] }
}

export const ACTION_GROUPS = [
  {group:'Rule library',keys:['reference.manage','reference.review']},
  {group:'Office correspondence',keys:['correspondence.issue','correspondence.receive']},
  {group:'Notices',keys:['notice.compose','notice.issue','notice.schedule','notice.cancel','notice.statewide']},
  {group:'Returns',keys:['returns.period.manage','returns.prepare','returns.review','returns.consolidate','returns.state.forward','returns.directive.manage','returns.directive.respond']},
  {group:'Committees',keys:['committee.constitute','committee.participate']},
  { group: 'Audits', keys: ['audit.create', 'audit.edit', 'audit.execute', 'audit.submitReview', 'audit.approve', 'audit.finalise'] },
  { group: 'Findings', keys: ['finding.create', 'finding.respond', 'finding.close','para.dispose','para.authority.approve','para.reopen.request','para.reopen.approve'] },
  { group: 'Compliance', keys: ['observation.update', 'observation.resolve', 'observation.escalate', 'reminders.send','reminders.policy','reminders.referral.request','reminders.referral.approve'] },
  { group: 'Planning & Teams', keys: ['department.manage','planning.manage', 'team.manage', 'risk.recalculate'] },
  { group: 'Reports', keys: ['report.create', 'report.approve', 'report.template'] },
  { group: 'Documents & Messages', keys: ['document.upload', 'document.share', 'document.delete', 'message.send'] },
  { group: 'System', keys: ['user.manage', 'settings.manage', 'anomaly.review'] }
]

// Build the default rolePermissions records (one per role, list of action keys).
export function defaultRolePermissions() {
  return Object.keys(ROLES).map((role) => ({
    id: `perm_${role}`,
    role,
    actions: effectiveActions(role)
  }))
}

export function activeRole(user,asOf=Date.now()) {
  const actor=resolveActor(user,asOf)
  return !!actor && actor.status === 'Active' && Object.hasOwn(ROLES, actor.role)
}

export function canModule(user, moduleKey) {
  const actor=resolveActor(user)
  if(actor?.status==='Active' && actor.role==='unassigned')return ['profile','guide','notices'].includes(moduleKey)
  return activeRole(actor) && Object.hasOwn(MODULES, moduleKey) && (actor.role==='admin'||MODULES[moduleKey].includes(actor.role))
}

// One route policy for the router, sidebar and search. Compliance keeps its
// original URL: junior auditors see only their permitted communication log.
export const ROUTE_MODULES = Object.freeze({
  '/dashboard':'dashboard', '/departments':'departments', '/planning':'planning',
  '/audits':'audits', '/findings':'findings', '/objections':'findings', '/compliance':'complianceLog',
  '/analytics':'analytics', '/reports':'reports', '/documents':'documents',
  '/rules':'rules', '/inbox':'inbox', '/returns':'returns', '/committees':'committees', '/notices':'notices', '/messages':'messages', '/teams':'teams', '/users':'users',
  '/activity':'activity', '/settings':'settings', '/profile':'profile', '/guide':'guide'
})
export function moduleForPath(path) {
  const clean = String(path || '').replace(/^#/, '').split('?')[0].replace(/\/+$/, '')
  if (Object.hasOwn(ROUTE_MODULES, clean)) return ROUTE_MODULES[clean]
  if (/^\/audit\/[^/]+$/.test(clean)) return 'audits'
  if (/^\/department\/[^/]+(?:\/study)?$/.test(clean)) return 'departments'
  if (/^\/notices\/[^/]+$/.test(clean)) return 'notices'
  // detail routes inherit the module policy of their list page
  if (/^\/findings\/[^/]+$/.test(clean)) return 'findings'
  if (/^\/compliance\/[^/]+$/.test(clean)) return 'compliance'
  if (/^\/returns\/[^/]+$/.test(clean)) return 'returns'
  if (/^\/reports\/[^/]+$/.test(clean)) return 'reports'
  if (/^\/teams\/[^/]+$/.test(clean)) return 'teams'
  if (/^\/documents\/[^/]+$/.test(clean)) return 'documents'
  if (/^\/rules\/[^/]+$/.test(clean)) return 'rules'
  return null
}
export function canRoute(user, path) {
  const module = moduleForPath(path)
  return module !== null && canModule(user, module)
}

export function effectiveActions(role, records = []) {
  if (!Object.hasOwn(ROLES, role)) return []
  const defaults = Object.keys(ACTIONS).filter(key => ACTIONS[key].roles.includes(role))
  if (role === 'admin') return Object.keys(ACTIONS)
  const custom = records.find(record => record.role === role)
  if (!custom) return defaults
  return Array.isArray(custom.actions)
    ? [...new Set(custom.actions.filter(key => Object.hasOwn(ACTIONS, key)))]
    : []
}

export function canAction(user, action, records = [],asOf=Date.now()) {
  const actor=resolveActor(user,asOf)
  if(!activeRole(actor,asOf)||!Object.hasOwn(ACTIONS, action)||!effectiveActions(actor.role, records).includes(action))return false
  if(actor.role==='admin')return true
  if(actor.appointmentMode==='Reviewed')return !!selectedAppointment(actor,asOf)?.actions.includes(action)&&!['user.manage','settings.manage'].includes(action)
  return true
}

// Admin has every action; named official acts can still require a real appointment.
export const isAdministrator=(user,asOf=Date.now())=>{const actor=resolveActor(user,asOf);return actor?.status==='Active'&&actor.role==='admin'}
export const hasWorkflowAuthority=(user,asOf=Date.now())=>isAdministrator(user,asOf)||!!(user?.appointmentMode==='Reviewed'&&selectedAppointment(user,asOf))
export const hasStateAuthority=(user,asOf=Date.now())=>isAdministrator(user,asOf)||(hasWorkflowAuthority(user,asOf)&&selectedAppointment(user,asOf)?.scopeKind==='state'&&selectedAppointment(user,asOf)?.scopeId==='UP')

// Static fallback used before the editable permission store has loaded.
export function canDefault(user, action) {
  return canAction(user, action)
}

export function validatePermissionEdit(rows, actorId, role, actions, expectedActions) {
  const actor = rows.users.find(user => user.id === actorId)
  if (!canAction(actor, 'user.manage', rows.rolePermissions) || actor.role !== 'admin') throw new Error('Administrator access is required.')
  if (role === 'admin' || !Object.hasOwn(ROLES, role)) throw new Error('Choose a valid non-administrator role.')
  if (!Array.isArray(actions) || actions.some(key => !Object.hasOwn(ACTIONS, key))) throw new Error('Unknown action permission.')
  const latest = effectiveActions(role, rows.rolePermissions)
  if (!Array.isArray(expectedActions) || latest.length !== expectedActions.length || latest.some(key => !expectedActions.includes(key))) throw new Error('Permissions changed in another tab. Refresh and retry.')
  return [...new Set(actions)]
}

export function roleLabel(key) {
  return ROLES[key] ? ROLES[key].label : key
}

// Relation of one role to another ('above' | 'same' | 'below') from the
// perspective of `myRole`.
export function roleRelation(myRole, otherRole) {
  const a = ROLE_LEVEL[myRole]
  const b = ROLE_LEVEL[otherRole]
  if (a === undefined || b === undefined) return 'below'
  if (b < a) return 'above'
  if (b === a) return 'same'
  return 'below'
}

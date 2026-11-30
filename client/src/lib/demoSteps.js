// Executable walkthroughs, in the same order as the Project Guide.
// Every mutation uses the existing UI; selectors are scoped to the current
// modal, row or card rather than silently choosing a different record.
const target = (q, text, scope, index) => ({ q, text, scope, index })
const modal = { q: '.modal', last: true }
const main = { q: '.page-content' }
const c = (q, text, scope, index) => ({ kind: 'click', target: target(q, text, scope, index), message: 'Click ' + (text || q) })
const b = (text, scope = modal) => c('button', text, scope)
const show = (text, q = 'h1,h2,h3', scope = main) => ({ kind: 'observe', target: target(q, text, scope), message: text })
const field = (label, scope = modal) => ({ q: '.field', label, scope })
const f = (q, value, scope = modal, message) => ({ kind: 'fill', target: target(q, null, scope), value, message: message || 'Enter ' + value })
const input = (label, value, q = 'input', scope = modal) => ({ kind: 'fill', target: target(q, null, field(label, scope)), value, message: 'Enter ' + label + ': ' + value })
const sel = (label, value, scope = modal) => ({ kind: 'select', target: target('select', null, field(label, scope)), value, message: 'Choose ' + label + ': ' + value })
const select = (q, value, scope = modal) => ({ kind: 'select', target: target(q, null, scope), value, message: 'Choose ' + value })
const nav = (path, label) => ({ ...c('a[href="#' + path + '"]', null, { q: '.sidebar' }), message: 'Open ' + label + ' from the sidebar' })
const tab = (text) => c('.tab', text, main)
const role = (name) => ({ kind: 'role', value: name, message: 'Switch to ' + name + ' using the sign-in screen' })
const row = (text) => ({ q: 'tr', text, scope: main })
const card = (text) => ({ q: '.card', text, scope: main })
const action = (text, title) => ({...c('button[title="' + title + '"]', null, row(text)),message:title+' for '+text})
const find = (text) => f('input[placeholder^="Search"]', text, main, 'Search for ' + text)
const audit = (text = 'Financial Audit of Health & Family Welfare') => [nav('/audits', 'Audits'), find(text), c('tr', text, main), tab('Overview')]
const close = () => ({...c('.modal-close', null, modal),message:'Close the detail window'})
const recipient = (label, value = true) => ({kind:'check', target:target('input[type=checkbox]',null,{q:'.recipient-row',text:label,scope:modal}),value,message:'Select recipient group: '+label})
const filter = (value, option) => ({kind:'select',target:{q:'select',scope:main,hasOption:option},value,message:'Filter by '+value})
const remarks = (value) => f('textarea', value, modal, 'Record remarks: ' + value)
const file = (name) => ({ kind: 'file', target: target('input[type=file]', null, modal), value: name, message: 'Attach the sample file ' + name })
const checked = (q, value, scope = modal) => ({ kind: 'check', target: target(q, null, scope), value, message: (value ? 'Select ' : 'Clear ') + q })
const person = (name) => c('.picker-row', name, modal)
const due = () => new Date(Date.now() + 14 * 86400000).toISOString().slice(0,10)
const reminder = (message) => [remarks(message), b('Send to')]
const finding = 'Demo finding: missing verification register'
const obs = 'Demo observation: verification register'
const report = 'Demo detailed audit report'
const team = 'Demo financial audit team'
const dept = 'Demo Records Department'
const user = 'Demo Audit Officer'
const senior = 'Priya Yadav', cao = 'Rajesh Kumar Singh', coord = 'Sunita Devi', admin = 'Arjun Verma', director = 'Dr. Meena Sharma'
const hfw = 'Financial Audit of Health & Family Welfare', irrigation = 'Compliance Audit of Contractor Payments & Bank Guarantees'
export const DEMO_ORDER = ['plan-audit','execute-audit','finding-compliance','reminders-escalations','coordinator','review-approve','reports','flagged-payments','teams-departments','users-permissions','documents-messages','discussion']
export const DEMOS = {
  'plan-audit': () => [
    role(cao), nav('/planning','Audit Planning'), tab('Annual Plan'),
    show('Annual Plan', '.tab'), b('+ Plan New Audit', main),
    input('Audit title','Demo financial audit'), sel('Audit type','Financial'), sel('Department','Health & Family Welfare'), sel('Priority','High'),
    input('Start date',new Date().toISOString().slice(0,10)), input('Duration','30'), input('Budget','10'),
    sel('Load from team','Financial Audit Team A'), b('Add to Plan'),
    find('Demo financial audit'), show('Demo financial audit','tr'), tab('Calendar'),
    c('button','Year',main), f('.cal-filter-search','Demo financial audit',main), show('Demo financial audit','.cal-year-item'), tab('Risk Assessment'), b('Recalculate Scores',main), tab('Resources')
  ],
  'execute-audit': () => [
    role(senior), ...audit(), tab('Checklist'), b('Apply Template',main),
    c('button','Append',{q:'.demo-template',text:'Financial',scope:modal}),
    b('+ Add Item',main), f('textarea[placeholder^="What must"]','Demo verification of supporting vouchers'), b('Save Item'),
    select('.check-status-btn','Completed',{q:'.check-item',text:'Demo verification of supporting vouchers',scope:main}),
    select('.check-status-btn','In Progress',main), tab('Overview'), tab('Evidence'), b('+ Upload Evidence',main),
    file('demo-evidence.txt'), f('textarea','Sample verification of vouchers for the current period.'), b('Upload to Evidence Store'),
    c('button','Preview',{q:'.demo-evidence-row',text:'demo-evidence.txt',scope:main}), b('Download'), close(), tab('Work Papers'), tab('Discussion'), tab('Overview')
  ],
  'finding-compliance': () => [
    role(senior), ...audit(), tab('Findings'), b('+ Raise Finding',main),
    f('input[placeholder^="Short, factual"]',finding), sel('Severity','High'), sel('Category','Compliance'),
    f('input[type=number]','25'), f('input[type=date]',due()), remarks('Sample exception: the verification register was not produced.'), b('Raise Finding'),
    role(coord), nav('/findings','Findings Registry'), find(finding), c('tr',finding,main), b('Submit Department Response'), remarks('The register has been requested from the department.'), b('Submit Response'), close(),
    role(senior), nav('/findings','Findings Registry'), find(finding), c('tr',finding,main), b('Mark Under Review'), remarks('Response received; supporting records are awaited.'), b('Confirm'),
    ...audit(), tab('Observations'), b('+ Raise Observation',main), f('input[placeholder^="Requirement"]',obs), f('input[placeholder^="e.g. Financial Rules"]','Financial Rules 2017 Rule 149'), f('input[type=date]',due()),
    sel('Link to finding',finding), b('Raise Observation'), nav('/compliance','Compliance Tracking'), tab('Open'), find(obs), show(obs,'tr')
  ],
  'reminders-escalations': () => [
    role(cao), nav('/compliance','Compliance Tracking'), tab('Open'),
    find('Open tendering for works above'), action('Open tendering for works above','Send reminder (with remark & recipients)'),
    recipient('Department coordinator'), recipient('Audit team'), ...reminder('Please provide the tender verification records within seven days.'), close(),
    tab('Communication Log'), show('Please provide the tender verification records','tr'),
    role(senior), c('button[title="Notifications"]'), show('Reminder: Open tendering for works above','.dropdown',{q:'body'}), c('button[title="Notifications"]'),
    role(cao), nav('/compliance','Compliance Tracking'), tab('Open'), find('Open tendering for works above'), action('Open tendering for works above','Escalate'),
    {kind:'check',target:target('input[type=radio][name="comms-esc-level"]',null,modal,3),value:true,message:'Choose escalation Level 4 (Executive Board)'}, remarks('Escalating the pending tender verification.'), b('Escalate — notify'), close(),
    tab('Escalated'), tab('Communication Log'), show('Escalating the pending tender verification','tr'),
    role(admin), nav('/activity','Activity Log'), tab('Reminders & Escalations')
  ],
  'coordinator': () => [
    role(coord), show('Sunita','h1,h2,h3'), c('button[title="Notifications"]'), c('button[title="Notifications"]'),
    nav('/findings','Findings Registry'), find('Payments to medicine suppliers'), c('tr','Payments to medicine suppliers',main),
    b('Submit Department Response'), remarks('Quality testing reports are being collected for submission.'), b('Submit Response'), close(),
    nav('/compliance','Compliance Tracking'), tab('Open'), find('Quality testing before payment for medicines'), action('Quality testing before payment for medicines','View details'), close(), tab('Communication Log')
  ],
  'review-approve': () => [
    role(senior), ...audit(irrigation), tab('Work Papers'), b('+ New Work Paper',main), f('input[placeholder^="e.g. Sampling"]','Demo supporting working paper'), remarks('Verification notes prepared for quality review.'), b('Save'), find('Demo supporting working paper'), action('Demo supporting working paper','Submit for review'), remarks('Ready for review.'), b('Confirm'), tab('Review'), b('Send Review Reminder',main), ...reminder('Work papers are ready for quality review.'),
    role(cao), ...audit(irrigation), tab('Work Papers'), find('Demo supporting working paper'), action('Demo supporting working paper','Approve'), remarks('Reviewed the supporting working papers.'), b('Confirm'), tab('Review'), b('Approve Audit',main), remarks('Quality review complete.'), b('Confirm'),
    role(director), ...audit(irrigation), tab('Review'), b('Finalise & Issue',main), remarks('Approved for final issue.'), b('Confirm'), tab('Overview'), show('Closed','.badge',main)
  ],
  'reports': () => [
    role(cao), nav('/reports','Reports'), tab('Templates'), c('button','Edit',card('Detailed Audit Report')), c('button[title="Move down"]',null,modal),
    c('[data-demo-accent="#0f9d6e"]',null,modal), c('label.checkbox-row','Include table of contents',modal), b('Save Template'),
    tab('Reports'), b('+ Generate Report',main), select('select','a1',field('Audit')), select('select','tpl2',field('Template')), input('Report title',report), remarks('Demo audit report summarising findings and evidence.'), b('Generate Draft'),
    show(report,'h3',modal), c('button[title="Download this report — choose format"]',null,modal), c('[role=menuitem]','Word (.doc)',modal), close(), find(report),
    action(report,'Send for review'), remarks('Ready for quality review.'), b('Confirm'), action(report,'Approve'), remarks('Approved after review.'), b('Confirm'), action(report,'Mark final'), remarks('Final report issued.'), b('Confirm'), show('Final','tr',main)
  ],
  'flagged-payments': () => [
    role(cao), nav('/analytics','Analytics & Risk'), tab('Flagged Payments'), c('button[title="View details"]',null,main), b('Confirm Anomaly'), remarks('Sample payment requires further verification.'), b('Confirm'), tab('Overview'), tab('Risk Matrix'), c('.heat-cell.clickable',null,main)
  ],
  'teams-departments': () => [
    role(cao), nav('/teams','Teams'), filter('Active','All statuses'), b('+ Create Team',main), f('input[placeholder^="e.g. Financial"]',team), sel('Team lead','Priya Yadav'),
    b('+ Choose members'), person('Amit Kumar'), person('Neha Gupta'), b('Add 2 people'), b('Create Team'), filter('All statuses','All statuses'), find(team), action(team,'Deactivate'),
    nav('/departments','Departments'), b('+ Add Department',main), input('Department name',dept), input('Code','DEMO'), b('Add Department'), find(dept), action(dept,'Edit'), input('Head name','Demo Director'), input('Annual budget','25'), b('Save Changes'), action(dept,'Deactivate'), action(dept,'Open profile'), c('.back-btn',null,main)
  ],
  'users-permissions': () => [
    role(admin), nav('/users','Users & Roles'), tab('Users'), b('+ Add User',main), input('Full name',user), input('Email','demo.officer@example.invalid'), sel('Role','Junior Audit Officer'), b('Create User'), find(user), action(user,'Reset password'), action(user,'Deactivate'), action(user,'Activate'),
    tab('Roles & Permissions'), c('[data-demo-role="junior"]',null,main), {kind:'toggleTwice',target:target('[data-demo-permission="reminders.send"] input',null,main),message:'Toggle Send reminders and restore the original permission'},
    nav('/activity','Activity Log'), tab('Activity Trail'), c('button.chip','Audits',main), c('button.chip','All Activity',main), f('input[placeholder^="Search user"]','Demo',main), c('tr.clickable',null,main), close(), tab('Reminders & Escalations'), tab('Login History & Sessions'), nav('/settings','Settings'), tab('Developer')
  ],
  'documents-messages': () => [
    role(cao), nav('/documents','Documents'), filter('PDF','All file types'), find('National Audit Manual'), action('National Audit Manual','Preview'), close(),
    action('National Audit Manual','Upload new version'), file('demo-version.txt'), f('input[placeholder^="e.g. Revised"]','Revised after demo review'), b('Upload v'), filter('All file types','All file types'),
    action('National Audit Manual','Share'), person('Sunita Devi'), b('Add'), {...c('button[title="Messages"]'),message:'Open Messages using the topbar icon'}, tab('Direct'), tab('Groups'), b('+ New Message',main), person('Priya Yadav'), person('Sunita Devi'), b('Add 2 people'),
    f('input[placeholder^="e.g. HFW"]','Demo audit coordination'), b('Start Group'), f('input[placeholder^="Message"]','Demo: please share the verification records.',main), b('Send',main), show('Demo: please share the verification records.','.chat-body,.cm-text',main)
  ],
  'discussion': () => [
    role(senior), ...audit(), tab('Discussion'), f('[placeholder^="Write a message"]','Demo: supporting vouchers verified.',main), b('Send',main), show('Demo: supporting vouchers verified.','.chat-body',main), tab('Overview')
  ]
}

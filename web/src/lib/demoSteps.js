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
const byId = (id,value) => f('#'+id,value,modal)
const fileJSON = (name,value) => ({...file(name),content:JSON.stringify(value),mime:'application/json'})
const unitName = 'Demo District Office', studyName = 'Demo treasury verification study', retainedName = 'Demo retained audit record'
const auditeeName = 'Demo District Hospital', auditTemplateName = 'Demo Bi-Annual Hospital Template', demoReturnTitle = 'Demo Quarterly Compliance Return'
const reportClose = 'Demo issued irrigation report'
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
const ehospital = 'IT Audit of e-Hospital & HMIS Deployment', irrigation = 'Compliance Audit of Contractor Payments & Bank Guarantees'
const named=(key,name)=>({kind:'account',value:{email:'v03-'+key+'@demo.invalid',name},message:'Sign in as '+name})
const labelScope=(text,scope=modal)=>({q:'label.field',text,scope})
const lf=(label,value,q='input',scope=modal)=>f(q,value,labelScope(label,scope),'Enter '+label+': '+value)
const ls=(label,value,scope=modal)=>select('select',value,labelScope(label,scope))
const setupV03=()=>[role(admin),nav('/settings','Settings'),tab('Developer'),show('Workspace seed data','h3',main),show('Reseed data','button',main)]
export const DEMO_ORDER = ['system-study','plan-audit','audit-notices','execute-audit','finding-compliance','para-followup','reminders-escalations','coordinator','review-approve','reports','flagged-payments','transaction-import','teams-departments','users-permissions','documents-messages','discussion','committees-returns','v03-retention','v03-reviewed-source']
export const DEMOS = {
  'system-study': () => [
    role(admin), nav('/departments','Departments & Offices'), find('Health & Family Welfare'), action('Health & Family Welfare','Open profile'), b('Add unit',main), byId('unit-name',unitName), byId('unit-district','Lucknow'), byId('unit-staffCount','10'), b('Save unit'), show(unitName,'tr'), b('Open system studies',main),
    role(senior), nav('/departments','Departments & Offices'), find('Health & Family Welfare'), action('Health & Family Welfare','Open profile'), b('Open system studies',main), b('New process study',main), sel('Unit',unitName), byId('study-process',studyName), byId('study-owner','Treasury'), byId('study-current','Manual verification'), byId('study-target','Digital verification'), byId('study-gap','No shared status'), byId('study-risk','Duplicate payments'), byId('study-control','Voucher check'), byId('study-recommendation','Independent review'), byId('study-integration','Local exchange'), byId('study-reference','DEMO-STUDY'), sel('Control assessment','Partially effective'), b('Save draft'), b('Submit for review',main), show('In Review','.badge'),
    role(admin), nav('/departments','Departments & Offices'), find('Health & Family Welfare'), action('Health & Family Welfare','Open profile'), b('Open system studies',main), b('Return for correction',main), byId('study-note','Clarify the process owner.'), b('Confirm'), show('Draft','.badge'),
    role(senior), nav('/departments','Departments & Offices'), find('Health & Family Welfare'), action('Health & Family Welfare','Open profile'), b('Open system studies',main), b('Edit',main), byId('study-owner','District Treasury'), b('Save draft'), b('Submit for review',main), show('In Review','.badge'),
    role(admin), nav('/departments','Departments & Offices'), find('Health & Family Welfare'), action('Health & Family Welfare','Open profile'), b('Open system studies',main), b('Approve',main), byId('study-note','Accepted for planning.'), b('Confirm'), show('Approved','.badge'),
    nav('/planning','Audit Planning'), b('Plan New Audit',main), input('Audit title','Demo linked pre-audit'), sel('Audit method','Pre-audit'), sel('Department','Health & Family Welfare'), sel('Office / unit',unitName), sel('Lead auditor','Priya Yadav'), b('Add to Plan'), find('Demo linked pre-audit'), show('Demo linked pre-audit','tr')
  ],
  'plan-audit': () => [
    role(cao), nav('/planning','Audit Planning'), tab('Audit Universe & Templates'),
    b('Add Auditee', main), input('Auditee Name', auditeeName), sel('Department', 'Health & Family Welfare'), sel('Risk Level', 'High'), sel('Default Audit Frequency', 'Quarterly'), b('Add Auditee'),
    b('New Audit Template', main), sel('Select Auditee', auditeeName), input('Template Name', auditTemplateName), input('Default Audit Title', 'Demo financial audit'), sel('Audit Type', 'Financial'), sel('Audit Method', 'Post-audit'), sel('Audit Frequency', 'Custom'), sel('Load from Saved Team', 'Financial Audit Team A'), b('Create Template'),
    show(auditTemplateName, 'tr'), c('button[title="Plan audit using this template"]', null, row(auditTemplateName)),
    input('Start date', new Date().toISOString().slice(0,10)), input('Duration', '30'), input('Budget', '10'),
    checked('input[type=checkbox]', true), input('Return Title', 'Demo Planned Audit Return'),
    b('Add to Plan'),
    tab('Annual Plan'), find('Demo financial audit'), show('Demo financial audit', 'tr'), tab('Calendar'),
    c('button', 'Year', main), f('.cal-filter-search', 'Demo financial audit', main), show('Demo financial audit', '.cal-year-item'), tab('Risk Assessment'), b('Recalculate Scores', main), tab('Resources')
  ],
  'audit-notices': () => [
    role(cao), ...audit(ehospital), show('Audit Intimation Notice', 'h3', main),
    b('Resend Notice', main),
    b('Send Reminder', main), remarks('Please keep e-Hospital logs and HMIS registers ready for verification.'), b('Send Reminder'),
    b('History & Receipts', main), show('Department Read Receipts', 'span', main), show('Unread', '.badge', main),
    role(coord), ...audit(ehospital), b('Mark Notice as Read', main), show('Read', '.badge', main),
    role(cao), ...audit(ehospital), b('History & Receipts', main), show('Read', '.badge', main)
  ],
  'execute-audit': () => [
    role(senior), ...audit(), tab('Fieldwork'),tab('Checklist'), b('Apply Template',main),
    c('button','Append',{q:'.demo-template',text:'Financial',scope:modal}),
    b('+ Add Item',main), f('textarea[placeholder^="What must"]','Demo verification of supporting vouchers'), sel('Assigned auditor','Priya Yadav'), b('Save Item'),
    select('.check-status-btn','Completed',{q:'.check-item',text:'Demo verification of supporting vouchers',scope:main}),
    select('.check-status-btn','In Progress',main), tab('Overview'), tab('Evidence'), b('+ Upload Evidence',main),
    file('demo-evidence.txt'), f('textarea','Sample verification of vouchers for the current period.'), b('Upload to Evidence Store'),
    c('button[title="Preview"]',null,{q:'.evidence-file-row',text:'demo-evidence.txt',scope:main}), b('Download'), close(), tab('Fieldwork'),tab('Work Papers'), tab('Activity'), tab('Overview')
  ],
  'finding-compliance': () => [
    role(senior), ...audit(), tab('Findings & Objections'),c('.audit-secondary-tabs .tab','Findings',main), b('+ Raise Finding',main),
    f('input[placeholder^="Short, factual"]',finding), sel('Severity','High'), sel('Category','Compliance'),
    f('input[type=number]','25'), f('input[type=date]',due()), input('Audit para / objection reference','DEMO-PARA-01'), input('Applicable rule / evidence reference','Demo voucher reference'), input('Recommendation / corrective action','Maintain verification register','textarea'), input('Description','Sample exception: the verification register was not produced.','textarea'), b('Raise Finding'),
    role(coord), nav('/findings','Findings'), find(finding), c('tr',finding,main), b('Submit Department Response'), remarks('The register has been requested from the department.'), b('Submit Response'), close(),
    role(senior), nav('/findings','Findings'), find(finding), c('tr',finding,main), b('Mark Under Review'), remarks('Response received; supporting records are awaited.'), b('Confirm'),
    ...audit(), tab('Findings & Objections'),tab('Corrective Actions'), b('+ Raise Observation',main), f('input[placeholder^="Requirement"]',obs), f('input[placeholder^="e.g. Financial Rules"]','Financial Rules 2017 Rule 149'), sel('Observation source','CAG / AG reference'), input('External para / report reference','DEMO-AG-01'), f('input[type=date]',due()),
    sel('Link to finding',finding), b('Raise Observation'), nav('/compliance','Compliance'), tab('Open'), find(obs), show(obs,'tr')
  ],
  'para-followup': () => [
    role(senior), nav('/findings','Findings'), find('Unspent balance of'), c('tr','Unspent balance of',main), b('Record recovery'), byId('recovery-amount','25000'), byId('recovery-ref','DEMO-REC-01'), byId('recovery-note','Verified sample treasury receipt.'), b('Record'), show('DEMO-REC-01','div,td',modal), close(),
    role(coord), nav('/compliance','Compliance'), tab('Open'), find('Quality testing before payment for medicines'), action('Quality testing before payment for medicines','View details'), b('Submit compliance response'), byId('compliance-response','Verification report submitted by the department.'), byId('compliance-ref','DEMO-COMP-01'), b('Submit'), close(),
    role(cao), nav('/compliance','Compliance'), tab('Open'), find('Quality testing before payment for medicines'), action('Quality testing before payment for medicines','Resolve'), select('#resolution-result','Partially Compliant'), byId('resolution-note','Independent verification completed; remaining exceptions noted.'), byId('resolution-ref','DEMO-DEC-01'), b('Confirm resolution'), close(), tab('Resolved'), find('Quality testing before payment for medicines'), show('Quality testing before payment for medicines','tr')
  ],
  'reminders-escalations': () => [
    role(cao), nav('/compliance','Compliance'), tab('Open'),
    find('Open tendering for works above'), action('Open tendering for works above','Send reminder (with remark & recipients)'),
    recipient('Department coordinator'), recipient('Audit team'), ...reminder('Please provide the tender verification records within seven days.'), close(),
    tab('Communication Log'), show('Please provide the tender verification records','tr'),
    role(senior), c('button[title="Notifications"]'), show('Reminder: Open tendering for works above','.dropdown',{q:'body'}), c('button[title="Notifications"]'),
    role(cao), nav('/compliance','Compliance'), tab('Open'), find('Open tendering for works above'), action('Open tendering for works above','Escalate'),
    {kind:'check',target:target('input[type=radio][name="comms-esc-level"]',null,modal,3),value:true,message:'Choose escalation Level 4 (Executive Board)'}, remarks('Escalating the pending tender verification.'), b('Escalate — notify'), close(),
    tab('Escalated'), tab('Communication Log'), show('Escalating the pending tender verification','tr'),
    role(admin), nav('/activity','Activity Log'), tab('Reminders & Escalations')
  ],
  'coordinator': () => [
    role(coord), show('Sunita','h1,h2,h3'), c('button[title="Notifications"]'), c('button[title="Notifications"]'),
    nav('/findings','Findings'), find('Payments to medicine suppliers'), c('tr','Payments to medicine suppliers',main),
    b('Submit Department Response'), remarks('Quality testing reports are being collected for submission.'), b('Submit Response'), close(),
    nav('/compliance','Compliance'), tab('Open'), find('Physical verification of stores and equipment'), action('Physical verification of stores and equipment','View details'), close(), tab('Communication Log')
  ],
  'review-approve': () => [
    role(cao), ...audit(irrigation), tab('Review'), b('Request Changes',main), remarks('Add supporting working paper and verify evidence.'), b('Confirm'),
    role(senior), ...audit(irrigation), tab('Fieldwork'),tab('Checklist'), {kind:'completeChecklist',target:{q:'.check-status-btn:not(.done)',scope:main},message:'Complete remaining verification items after rechecking sample records'}, tab('Fieldwork'),tab('Work Papers'), b('+ New Work Paper',main), f('input[placeholder^="e.g. Sampling"]','Demo supporting working paper'), remarks('Verification notes prepared for quality review.'), b('Save'), find('Demo supporting working paper'), action('Demo supporting working paper','Submit for review'), remarks('Ready for review.'), b('Confirm'),
    tab('Evidence'), b('+ Upload Evidence',main), file('demo-review-evidence.txt'), input('Description','Supporting review documentation.','textarea'), b('Upload to Evidence Store'), tab('Review'), b('Send Review Reminder',main), ...reminder('Work papers are ready for quality review.'),
    role(cao), ...audit(irrigation), tab('Fieldwork'),tab('Work Papers'), find('Demo supporting working paper'), action('Demo supporting working paper','Review'), remarks('Reviewed supporting working paper.'), b('Confirm'), action('Demo supporting working paper','Approve'), remarks('Approved supporting working paper.'), b('Confirm'),
    find('Departmental replies & reconciliations'), action('Departmental replies & reconciliations','Review'), remarks('Existing departmental replies and reconciliations checked.'), b('Confirm'), show('Reviewed','.badge',row('Departmental replies & reconciliations')),
    role(senior), ...audit(irrigation), tab('Review'), b('Submit for Review',main), remarks('Corrections completed.'), b('Confirm'),
    role(cao), ...audit(irrigation), tab('Review'), b('Approve Audit',main), remarks('Quality review complete.'), b('Confirm'),
    nav('/reports','Audit Reports'), tab('Reports'), b('Generate Report',main), select('select','a12',field('Audit')), select('select','tpl2',field('Template')), input('Report title',reportClose), remarks('Final audit report for issue.'), b('Generate Draft'), b('Send for Review',main), remarks('Ready for independent review.'), b('Confirm'),
    role(admin), nav('/reports','Audit Reports'), tab('Reports'), find(reportClose), action(reportClose,'Approve'), remarks('Independent review complete.'), b('Confirm'),
    role(director), nav('/reports','Audit Reports'), tab('Reports'), find(reportClose), action(reportClose,'Mark final'), remarks('Issued by director.'), b('Confirm'), ...audit(irrigation), tab('Review'), b('Close audit against issued report',main), sel('Issued report',reportClose), remarks('Closed against issued report.'), b('Confirm'), tab('Overview'), show('Closed','.badge',main), b('Generate audit documents',main), b('Preview document content',main), show('Audit Completion Report','h3',main), b('Download Word (.docx)',main)
  ],
  'reports': () => [
    role(cao), nav('/reports','Audit Reports'), tab('Templates'), c('button[title="Edit template"]',null,card('Detailed Audit Report')), c('button[title="Move down"]',null,modal),
    c('[data-demo-accent="#0f9d6e"]',null,modal), c('label.checkbox-row','Include table of contents',modal), b('Save Template'),
    tab('Reports'), b('Generate Report',main), select('select','a1',field('Audit')), select('select','tpl2',field('Template')), input('Report title',report), remarks('Demo audit report summarising findings and evidence.'), b('Generate Draft'),
    b('Edit / revise draft',main), byId('revision-summary','Revised report after verification.'), b('Save revision'),
    show(report,'h3',main), b('Preview report',main), b('Full-screen preview',main), b('Exit full screen',{q:'.report-preview-fullscreen'}), b('Hide preview',main),
    c('button[title="Download this report — choose format"]',null,main), c('[role=menuitem]','Word (.docx)',main),
    b('Send for Review',main), remarks('Ready for quality review.'), b('Confirm'),
    role(admin), nav('/reports','Audit Reports'), tab('Reports'), find(report), action(report,'Approve'), remarks('Approved after independent review.'), b('Confirm'),
    role(director), nav('/reports','Audit Reports'), tab('Reports'), find(report), action(report,'Mark final'), remarks('Final report issued.'), b('Confirm'), show('Final','tr',main),
    ...audit(), tab('Reports'), c('button.sub-item',report,main), show(report,'h3',main), b('Preview report',main)
  ],
  'flagged-payments': () => [
    role(cao), nav('/analytics','Analytics'), tab('Flagged Payments'), c('button[title="View details"]',null,main), b('Confirm Anomaly'), remarks('Sample payment requires further verification.'), b('Confirm'), show('Sample payment requires further verification.','div',main), tab('Overview'), tab('Risk Matrix'), c('.heat-cell.clickable',null,main)
  ],
  'transaction-import': () => [
    role(admin), nav('/settings','Settings'), tab('Developer'), b('Import transaction JSON',main), fileJSON('demo-feed.json',[{departmentCode:'HFW',refNo:'DEMO-FEED-01',vendor:'Demo vendor',amount:10000,date:'2026-01-01'}]), b('Validate and import'), show('1 transactions imported locally','div',{q:'body'}), nav('/analytics','Analytics'), tab('Flagged Payments')
  ],
  'teams-departments': () => [
    role(cao), nav('/teams','Audit Teams'), filter('Active','All statuses'), b('Create Team',main), f('input[placeholder^="e.g. Financial"]',team), sel('Team lead','Priya Yadav'),
    b('+ Choose members'), person('Amit Kumar'), person('Neha Gupta'), b('Add 2 people'), b('Create Team'), filter('All statuses','All statuses'), find(team), action(team,'Deactivate'),
    role(admin), nav('/departments','Departments & Offices'), b('Add Department',main), input('Department name',dept), input('Code','DEMO'), b('Add Department'), find(dept), action(dept,'Edit'), input('Head name','Demo Director'), input('Annual budget','25'), b('Save Changes'), action(dept,'Deactivate'), action(dept,'Open profile'), c('.back-btn',null,main)
  ],
  'users-permissions': () => [
    role(admin), nav('/users','Users & Roles'), tab('Users'), b('Add User',main), input('Full name',user), input('Email','demo.officer@example.invalid'), sel('Role','Junior Audit Officer'), b('Create User'), find(user), action(user,'Reset password'), action(user,'Deactivate'), action(user,'Activate'),
    tab('Roles & Permissions'), c('[data-demo-role="junior"]',null,main), {kind:'toggleTwice',target:target('[data-demo-permission="reminders.send"] input',null,main),message:'Toggle Send reminders and restore the original permission'},
    nav('/activity','Activity Log'), tab('Activity Trail'), c('button.chip','Audits',main), c('button.chip','All Activity',main), f('input[aria-label="Search activity"]','Demo',main), c('tr.clickable',null,main), close(), tab('Reminders & Escalations'), tab('Login History & Sessions'), nav('/settings','Settings'), tab('Developer')
  ],
  'documents-messages': () => [
    role(cao), nav('/documents','Document Repository'), filter('PDF','All file types'), find('National Audit Manual'), action('National Audit Manual','Preview'), close(),
    action('National Audit Manual','Upload new version'), file('demo-version.txt'), f('input[placeholder^="e.g. Revised"]','Revised after demo review'), b('Upload v'), filter('All file types','All file types'),
    action('National Audit Manual','Share'), b('+ Add members'), person('Sunita Devi'), b('Add 3 people'), select('select[aria-label="Access for Sunita Devi"]','View'), b('Save access'), role(admin), nav('/documents','Document Repository'), b('Upload Document',main), file('demo-retained.txt'), input('Document name',retainedName), input('Record / file reference','DEMO-RECORD-01'), input('Physical record location','Room 1 / Rack 2'), checked('input[type=checkbox]',true), b('Upload'), find(retainedName), c('button','Archive',row(retainedName)), filter('Archived records','All records'), c('button','Restore',row(retainedName)), role(cao), {...c('button[title="Messages"]'),message:'Open Messages using the topbar icon'}, tab('Direct'), tab('Groups'), b('New Message',main), person('Priya Yadav'), person('Sunita Devi'), b('Add 2 people'),
    f('input[placeholder^="e.g. HFW"]','Demo audit coordination'), b('Start Group'), f('input[placeholder^="Message"]','Demo: please share the verification records.',main), b('Send',main), show('Demo: please share the verification records.','.chat-body,.cm-text',main)
  ],
  'discussion': () => [
    role(senior), ...audit(), tab('Activity'), f('[placeholder^="Write a message"]','Demo: supporting vouchers verified.',main), b('Send',main), show('Demo: supporting vouchers verified.','.chat-body',main), tab('Overview')
  ],
  'committees-returns': () => [
    role(cao), nav('/committees','Audit Committees'), show('Audit Committees','h1',main),
    c('button[title="Edit committee"]',null,main), f('input[aria-label="Constitution order reference"]','DEMO-COMM-2026'), b('Save changes'),
    b('View constitution',main), b('Close'),
    nav('/returns','Periodic Returns'), b('Assign Return',main), sel('Department','Health & Family Welfare'), sel('Return Frequency','Quarterly'), input('Return Title',demoReturnTitle), input('Instructions / Notes','Submit quarterly para compliance and expenditure status.','textarea'), b('Assign Return'),
    show(demoReturnTitle,'h3',main), b('Submit return',card(demoReturnTitle)), input('Return summary / compliance update','Quarterly compliance status compiled and verified.','textarea'), input('Reason / remarks','Submitted on schedule.','textarea'), b('Record'),
    b('Accept return',card(demoReturnTitle)), input('Reason / remarks','Verified and accepted by CAO.','textarea'), b('Record'), show('Accepted','.badge',card(demoReturnTitle))
  ],
  'v03-retention': () => [...setupV03(),nav('/settings','Settings'),tab('Data'),ls('Collection','reports',main),ls('Record','synthetic-v03-report',main),b('Record retention policy',main),checked('input[type=checkbox]',true),lf('Approved policy reference','SYNTHETIC-RETENTION'),lf('Reason','Training designation','textarea'),b('Record action'),b('Designate archived',main),lf('Reason','Training archive','textarea'),b('Record action'),show('Archive designated','p',main),b('Restore designation',main),lf('Reason','Training restore','textarea'),b('Record action')],
  'v03-reviewed-source': () => [...setupV03(),named('cao','Pradeep Narayan Rai'),nav('/rules','Rules & Government Orders'),b('Register reference',main),ls('Department','synthetic-v03-department'),f('input[aria-label="Order number"]','SYN-DEMO-GO'),f('input[aria-label="English title"]','Synthetic source walkthrough'),f('input[aria-label="Issuing authority"]','Training only'),f('input[aria-label="Order date"]','2020-01-01'),f('input[aria-label="Effective from"]','2020-01-01'),f('input[aria-label="External HTTPS source"]','https://example.invalid/source'),lf('Reason','Synthetic source','textarea'),b('Record action'),b('Submit source for review',main),lf('Reason','Review request','textarea'),b('Record action'),named('chair','Shalini Srivastava'),nav('/rules','Rules & Government Orders'),b('Approve verified source',main),lf('Verification reference','SYN-VERIFY'),lf('Reason','Independent training review','textarea'),b('Record action'),show('Current','.badge',main),named('lead','Nitin Prakash Pandey'),nav('/audits','Audits'),find('Financial audit of minor irrigation works'),c('tr','Financial audit of minor irrigation works',main),tab('Fieldwork'),tab('Checklist'),select('select.input','SYN-DEMO-GO · Synthetic source walkthrough · v1',{q:'.check-item',text:'Verify expenditure vouchers against sanctioned estimates',scope:main}),b('Link exact revision',main),show('SYN-DEMO-GO · v1','button',main)]
}

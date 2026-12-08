# Audit Management System improvement backlog
-  manual notice broadcasts, options for role based , teams , departments and all other options , comprehensive system
- digital signature support for remote approval :  It indicates that an authorized official does not need to be physically present in the office to sign a file; they can review and officially approve documents remotely using their digital signature. so for comprehensive signature management
- clear simple report workflow - if not present or current implementation needs updates. Implement a clear, simple report workflow that guides a file seamlessly through drafting, senior review, revision, and final approval for official record-keeping

## Implementation readiness and feature decisions · 1 December 2026

**Verdict — start the frontend fixes.** The report is detailed enough to give a small model one ticket at a time. Start with **T01**, then **D01** and **D04**. The highest-value new workflow is **W01, Start fieldwork**. Today a freshly created audit enters Planned, but the review workflow only accepts In Progress audits. The second feature I would fund is **W03, an issued-report snapshot**. Today a later template or finding edit can change what a reader receives when downloading an already-issued report.

**What was checked.** At local commit `8a827d5`, the backlog has **104 unique tickets**. Every ticket has dependencies, evidence, a change and acceptance criteria. All declared dependency IDs resolve and there are no cycles. The client production build passed on 1 December. Root `npm test` still exits 1 with its placeholder. I checked the new entries against representative storage, messaging, permissions, planning, team, report and compliance code paths. The browser results further down are the 30 November baseline. The acceptance cases in the tickets still need to be run as each fix lands.

### First implementation queue

| Order | Give the model this assignment | Evidence required before closing it |
| --- | --- | --- |
| 1 | **T01** only. Make root `npm test` delegate to one real client test using the existing pure analytics module. | Show a passing run and show that a deliberately incorrect expectation fails. This gives every subsequent change a repeatable check. |
| 2 | **D01**, then **D04**, one change at a time. Stop startup from clearing an existing workspace. Make a failed read distinguishable from a confirmed empty database. | In a disposable profile, keep a custom audit and its evidence through missing seed markers, a read failure and reload. Verify a missing key returns the documented empty value. |
| 3 | **I01** and **I09**. Take preview isolation and report text escaping as separate fixes. **I02** can independently remove sensitive console output. | Ordinary attachments open or offer a useful fallback. Exported audit text renders literally. Diagnostics contain no passwords. |
| 4 | **A03**, then **A04**. Repair the CSV row values before fixing computed columns. **I03** and **F04** are other small independent assignments. | Inspect one real download, including a department with a nonzero audit count. For I03, edit a designation and sign in with the existing password. For F04, edit a finding amount and verify its rupee value after reload. |
| 5 | After the owner selects the recovery behavior below, finish **I02 → D02 → D03**, then **newc-D08** after D01 and D04. After the fieldwork decision, implement **W01** and exercise it with **T02**. | Restore a two-version document and compare original bytes. A failed restore/reset must preserve existing work. Walk one newly planned audit through Start and Submit. |

### Corrections and sequencing notes for implementers

- **newc-W16 has one inaccurate premise.** `client/src/components/ui.jsx` already filters the shared `UserPicker` list to Active users. `TeamModal` can retain inactive IDs in `initialSelected`, and `saveTeam` accepts them. Test by opening a team with a previously assigned member who is now inactive. Also test a lead appearing in the member list. An edit-time notification is a separate feature decision below.
- **Take a decision before changing a risk score.** A01 has a proven missed-date pair that can be fixed while preserving the existing matching key. A01 also proposes one score contribution per rule, while **newc-A08** asks the owner to choose per-rule or per-pair weighting. Ship the date-window correction separately. Use the decision below before changing scores, thresholds or review-queue membership.
- **Use one owner for overlapping changes.** A03 owns array/object row normalization and CSV delimiters. **newc-A07** owns formula-safe text and typed-number tests. I05 owns session persistence and **newc-U07** owns per-user navigation memory. I10 and **newc-I13** should share one last-administrator check. **newc-C09** refers to “W14” in prose, meaning **newc-W14**.
- **Distinguish a prerequisite from a related screen.** The declared dependencies are consistent, but some are broader than the first fix requires. For **newc-I11**, ordinary private-thread membership is visible in `pages/Messages.jsx` and can be fixed and tested independently of department-wide visibility. An oversight exception still requires approval. Similarly, validating existing version writes in **newc-D09** can be tested before adding historical-version browsing in U05.
- **Use one backup contract.** D02 is listed with no dependency, but its public format must omit credentials under I02. Decide how a restored user signs in, how an empty workspace reaches recovery, and how a legacy partial backup is identified before releasing either download or restore. File presence alone is insufficient proof of recovery.

### Consolidated frontend feature decision

**Owner decision requested once for the table below.** Each row describes the **new or policy-changing portion** of the named tickets. All choices operate within the browser-local demo. Mark each row *approve*, *defer* or *reject* in one response and record any policy choice beside it. Recommendations are pending decisions. Clear repairs such as preserving an existing password, correcting a saved amount, isolating a preview or preventing a stale write can proceed when assigned.

| Priority and exact tickets | Proposed feature and who uses it | Value and recommendation | Decision needed |
| --- | --- | --- | --- |
| P0 D02, D03, I02, newc-D08 · P1 D05 | Administrators recover file versions and evidence from Settings, including after an explicit wipe. | **Approve first.** An inventory of filenames cannot recover audit evidence. Versioned backups and atomic replacement make disaster recovery testable locally. | Recommend full replacement with a preview, an explicitly labeled legacy metadata merge, and a deliberate local account recovery step. Confirm who may restore an empty workspace and how restored accounts sign in. |
| P1 W01 · P2 W06 | Assigned auditors start fieldwork from a Planned or Scheduled audit in Audit Detail. | **Approve first.** This unlocks the normal path from a new plan to review. | Choose who may start, whether a lead must be assigned, and whether Planned can move straight to In Progress. |
| P1 W02, W03, W04, newc-W11, newc-W18 · P2 newc-W19 | Preparers, reviewers and issuers submit, return, approve and issue reports. Final output and its signatories are preserved locally. | **Approve W03 first.** A frozen issue supports repeatable downloads. Returning a draft for correction is helpful once the reviewer matrix is agreed. | Name the issuer, decide self-approval, define which report closes an audit, what remains editable after approval, and whether reopening is allowed. For drafts, prefer blocking deletion of a referenced template as the small first step. |
| P1 newc-W12, newc-W13, newc-W14, newc-W15 | Auditors see missing prerequisites before submitting work. Reviewers get reasons for waivers, N/A items and finding resolution. | **Approve the explanation first.** Strict gates are helpful only when each mandatory item has a real business rule. | Specify checklist/evidence requirements, who can waive them, and what requires a reason. Preserve the ability to follow up an observation after audit closure. |
| P1 I06, I07, I08, I10, newc-I11, newc-I13, newc-I14, newc-I15 | Administrators define department rights. Coordinators see their permitted records, readers receive defined document grants, and messages are private to participants. | **Approve basic scope early.** Without a common rule a record can disappear from a list but remain visible in search, exports or detail. Current document sharing issues a View grant. | Define oversight roles, department boundaries, any editor grant, account-retirement exceptions and coordinator eligibility. Recommend participant-only messaging by default and preservation of historical identities. |
| P1 W05, newc-W17 · P2 W10, newc-W16, newc-W20 | Planners can distinguish the period audited from fieldwork dates. Department managers can maintain units and team leads can notify newly added members. Reassignment is a separate option. | **Approve the audit-period field if it appears on your reports.** Unit editing helps when administrators maintain the organization chart. Historical reassignment is higher risk and can wait. | Choose text or a date range for the audit period, who edits units, and whether team edits notify new members. Recommend blocking department changes on linked audits. Approve a transfer workflow separately only if needed. |
| P1 C01, C06, newc-C07, newc-C08 · P2 C02, C04 | Compliance staff get periodic in-app follow-up, explicit parallel-notice recipients and reliable delivery status. Users can mute optional alerts. Administrators get attributable activity. | **Approve accurate recipients and delivery history first.** An escalation claiming another department was notified is consequential. Preferences and periodic refresh can follow. | Specify the other department's recipient, mandatory alert types, which sign-in or audit events must be recorded, and the repeat interval. Browser-closed delivery is deferred. |
| P2 newc-C12, newc-F07 · P1 newc-W14 | A coordinator attaches a response to an observation and a reviewer records whether the evidence establishes compliance. | **Approve for a compliance pilot.** “Response received,” “case closed” and “compliance verified” answer different questions. Conflating them distorts the dashboard. | Choose who responds, who verifies, the required evidence and whether administrative closure may coexist with non-compliance. |
| P1 A01, newc-A08, newc-A09 · P2 A05, newc-A10 | Analytics users get agreed scoring, purchasing-entity boundaries, monthly KPI definitions and financial-year comparisons. | **Approve definitions first.** A low-value purchase in a different department should not inherit a concentrated vendor's risk unless cross-entity analysis is intentional. An FY selector helps when history spans several years. | Decide per-rule versus per-pair weighting, entity/vendor keys, KPI denominator, empty-month display, and fiscal-year inclusion. Preserve an explicit all-time view if adding the selector. |
| P2 U05, A06, W09 | Evidence readers retrieve earlier versions. Report authors can export one report to Excel and control its cover or custom sections. | **Prioritize U05.** Comparing submitted evidence with a replacement matters during review. Individual-report Excel is useful when recipients reconcile figures externally. Custom sections can wait until an owner supplies an example. | Confirm historical-version access, the workbook content, and whether custom sections use an approved catalogue or authored text. |
| P1 I05 · P2 newc-U07, newc-C10, newc-C11, newc-U09 | Two demo users retain separate identities across tab reloads. Each message draft stays with its thread and a notification opens the intended conversation. | **Approve tab isolation and thread-specific drafts for demos.** These prevent mistaken identity and sending text to the wrong conversation. Exact notification links are a smaller convenience. | Confirm per-tab sign-out, whether drafts survive refresh, and what the reader sees when search hides the selected thread. Recommend in-memory drafts cleared on sign-out. |
| P1 newc-T07, D06, newc-D09, newc-I16 · P2 D07, T05, newc-T08 | Users recover from page errors and stale edits with their work intact. Administrators see accurate config and sign-in outcomes. | **Approve simple recovery.** A retry that keeps input is valuable. A new merge editor, support portal or diagnostics dashboard is unnecessary for this phase. | Choose retry/discard behavior for stale edits, which login writes must succeed, and which advertised toggles have real effects. File cleanup follows the approved retention rule. |

**Two optional additions to the same decision.** These are new ideas beyond the 104-ticket backlog. Both reuse records the frontend already stores. I would schedule the first after the recovery and document-access fixes and defer the second until the team has used the review workflow.

| Candidate | Why it would help | Smallest useful version and acceptance check |
| --- | --- | --- |
| **Candidate 1 · P2 · Link a finding to its supporting evidence** | Today a finding records the allegation and amount, while attachments live in a separate Audit Detail tab. A reviewer has to infer which file supports which finding. This is distinct from attaching corrective evidence to a later observation under newc-C12. | Let an auditor select one existing evidence item from the same audit. Store its stable ID on the finding and show an authorized reviewer an Open evidence action. Renaming the evidence preserves the link. Removing it shows a clear unavailable state. No second copy of the file is needed. |
| **Candidate 2 · P3 · Show what changed after a report was returned** | After newc-W18 introduces returns for correction, a reviewer may receive a long report again with one section revised. A change summary can shorten the second review. Its value depends on how often reports actually come back. | After W03 and newc-W18, retain the locally submitted revision on return. On resubmission list changed section names, then let the reviewer open the two versions. Changing one section of a fixture should list exactly that section. Defer if returns are rare. |

**Engineering decisions.** T01 and T02 add regression checks. T03 chooses a package manager and CI workflow. T04 changes deployment verification and proposes rollback. T06 measures startup before any optimization. These are engineering assignments. The operator should choose the package manager and authorize deployment changes separately before that work is scheduled.

**Deferred service features.** G01 records decisions. G02 covers real identity, G03 shared cross-device records, G04 central evidence storage, G05 unattended delivery, G06 mobile offline sync/GPS/signatures, G07 PFMS exchange and G08 central disaster recovery. These become useful when separate devices, external systems or an authoritative shared record enter scope. The current release can demonstrate the workflow entirely within browser storage.

---

Reviewed 30 November 2026 against commit `eab6774` and the working copy, including the pre-existing edit to `client/src/pages/Analytics.jsx`.

## newc- Current implementation scope and mandatory approval gate

**Frontend only for the current phase.** Do not build, scaffold or introduce a backend, server API, external database, authentication provider, central file service, background server worker or live third-party integration. Keep the React/Vite application fully functional using browser-local persistence only. Retain the existing IndexedDB stores (including file blobs) and localStorage/sessionStorage for appropriate preferences, settings and sessions. "Local storage" here means browser-local persistence, not a requirement to move large files or all records into the localStorage API. Keep the demo usable after reload and support same-origin tabs where appropriate. Do not claim that simulated authentication, email, integrations or browser-local role checks provide production security or cross-device synchronization.

**Mandatory feature approval before implementation.** Before making any implementation changes, read this entire report (including original tickets and all `newc-` tickets). Distinguish fixes to behavior that already exists from additions of new functionality, new workflow steps, material policy changes, or expanded capabilities. Collect every proposed new feature in scope into ONE consolidated approval request to the project owner. For each feature, include its exact ticket ID(s), priority, a plain-language explanation, why it is proposed, affected roles/pages, browser-local behavior and any decision needed. Also list deferred backend-dependent features separately as out of scope, without proposing to implement them now. Ask for a single explicit decision on the complete feature list; the owner can approve, reject or defer individual items. Do not ask one feature at a time, infer approval from priority, or treat this report as authorization to implement a new feature. Wait for the owner's response before coding any new or uncertain functionality. Straightforward fixes to existing behavior may proceed within the assigned task once the feature review has been presented; any ambiguous fix that changes intended behavior belongs in the approval request. Do not silently convert a proposed feature into a bug fix to bypass approval.

**Backlog precedence.** This note overrides implementation instructions elsewhere in the report for the current phase. Preserve all prior entries, including the central service and proposal-dependent delivery group (G01–G08), as reference and future-phase work. G01 may inform frontend workflow decisions but does not authorize implementation; G02–G08 are deferred. Where other tickets refer to server enforcement or depend on a deferred G-ticket, implement only the approved browser-local portion and explicitly mark the server-dependent acceptance criteria deferred. Do not simulate a live integration as though it were connected. Reuse existing pages, components, stores and visual patterns; avoid unrelated redesign. Ask the owner when a policy decision is needed and no approved answer exists.

**Execution rule for small models.** After approval, pick one unblocked authorized ticket at a time, follow its dependencies, reproduce the problem with disposable local data, implement the smallest scoped change, check its acceptance cases and run the client build. Report the ticket ID, checks performed and any remaining blockers. Never clear a real workspace to test recovery.

## What to fix first

1. Protect existing work. Startup can erase an entire browser workspace, and the “full” backup omits the files needed to reopen evidence. Start D01, D02 and I02, then D03.
2. Protect people who open evidence and reports. I01 and I09 cover user-supplied content rendered by preview, print and Word paths.
3. Unblock an audit from planning through sign-off. W01 adds the missing transition into fieldwork, W02 fixes work-paper approval, and W03 preserves the actual issued report.
4. Fix outputs people rely on. Departments CSV downloads contain empty data rows (A03). Two transaction rules produce incorrect review results (A01 and A02). Each has a small regression fixture below.

## How the application fits together

The active application is `client/`, a React 18 single-page application built by Vite. `src/App.jsx` selects hash routes and checks module access. `lib/permissions.js` defines six roles and default actions, and administrators can edit action grants in the workspace. Planning creates the audit. Audit Detail owns checklist, evidence, work papers, review and discussion. Findings and observations are separate records linked by audit and department IDs. Compliance follows up observations. Reports are generated from audits and templates. Analytics computes deterministic rules locally over the same data.

`context/AuthContext.jsx` manages browser sign-in. `context/DataContext.jsx` seeds and loads domain collections, writes changes, emits notifications and reloads stores on same-origin BroadcastChannel events. `lib/db.js` defines 20 IndexedDB stores including file blobs. Local storage holds session, preferences and seed markers. Each browser profile has its own database. The deployment scripts publish static assets. The SSO and email paths simulate identity and delivery. This architecture works for a local demonstration. The preliminary SRS describes a centrally operated, multi-department service, which needs a separate delivery track.

`poc/` is an earlier static demonstration. `AuditMSytem.pdf` is the preliminary SRS. The English proposal in `docs-og/` adds departmental, mobile and integration context. `client/README.md`, `client/GUIDE.md` and `client/DEMO_GUIDE.md` describe the React application. Use the PoC traceability table as historical evidence of intent. Use current React code and tests to measure delivery.

## Verification baseline

| Check | Result |
| --- | --- |
| Clean client dependency install and production build | Node 22.23.2, npm 10.9.8. `npm --prefix client ci` succeeded. `npm --prefix client run build` with a temporary output directory succeeded using Vite 5.4.21. Initial JS was 613.92 kB, 175.19 kB gzipped. |
| Repository test command | Root `npm test` exited 1 with its placeholder message. The client manifest provides dev, build and preview scripts. No application test suite or CI workflow was found among repository files. |
| Production browser smoke check | In a fresh local headless Chrome profile, six role choices appeared. Administrator sign-in and 17 views rendered, including audit detail, planning, findings, compliance, reports, analytics, documents, messages, administration and guide. This was a rendering smoke check. Role-by-role mutation coverage remains open. |
| Downloads and planning | An actual Departments CSV had eight headings followed by an empty data row. Settings backup had 12 document metadata rows, no files collection and user password fields. A planned audit's Review view displayed “Audit not yet started.” |
| Analytics fixtures | Called the real `detectAnomalies` in Node. The January 1/20/21 same-amount fixture returned zero flags. A qualifying department's vendor-concentration reason also appeared on the other department's small transaction. |
| Scope of evidence | Remaining current-behavior findings below derive from reading the named paths. Validation scenarios are acceptance tests for future changes. This review used local fixtures and a temporary build. Production infrastructure, external providers, mobile devices and formal accessibility or load targets require separate validation. |

## Executing one ticket

**P0** means risk of data loss, exposure or an essential barrier to handling real records. **P1** means a core workflow, permission, accuracy or release-control defect. **P2** means reliability, usability or scope completion. **P3** means a measured optimization or later rollout improvement. Dependencies describe implementation order. A production prerequisite can have high priority and still require an owner decision before coding.

Pick one unblocked ID. Read its named symbol and callers. Within tickets, implement one named screen, operation or acceptance case at a time. Use a disposable database/profile for restore, reset and multi-user checks. Capture a failing fixture first, make the smallest change and run the acceptance check plus the client build. Preserve existing records and test old shapes where the ticket calls for migration. Record the result with the ticket ID and the command or UI steps used. A build alone establishes compilation.

Paths beginning with `lib/`, `context/`, `pages/` or `components/` are relative to `client/src/`. All other paths are repository-relative unless explicitly described as proposed files. Each ticket names the observed problem, a bounded implementation and an observable pass condition.

## Recovery and local storage

### D01 · P0 · Prevent startup from erasing an existing workspace

**Implementation status (1 December 2026):** Startup now uses a single all-store IndexedDB transaction to seed only a confirmed empty workspace; seed markers and revision changes cannot trigger clearing. Existing schema healing/default permission fallback remain intact. Added a browser regression for two-tab/StrictMode initialization, reloads, missing markers, preserved audit/evidence bytes, read failure and failed-seed rollback. GitHub Actions run 46632450594 passed clean install, six Node tests, Vite build and the full D01 Chromium regression on Ubuntu 24.04. D05 intentional-wipe behavior remains separate.

**Depends on** None.

**Evidence and impact.** `context/DataContext.jsx` • `needsSeed`, `runSeed`, `loadAll`. A missing integrity flag or a failed users read can reach `clearAll()`, including the files store. A changed seed revision can take this path even with reset-on-version-change disabled.

**Change.** Distinguish a successfully verified empty database from a read failure. Seed only a verified new workspace. On an existing database add missing schema/defaults non-destructively. Reserve replacement for the explicitly confirmed reset. Make initialization safe under StrictMode and two simultaneous opens.

**Accept when.** Create a custom audit plus an attachment in a disposable database. Remove only the seed markers, reload twice, then simulate a users read failure. Both records and attachment bytes survive. A fresh database gets one complete seed.

### D02 · P0 · Include file bytes in the workspace backup

**Implementation status (1 December 2026):** Single-transaction snapshot with versioned file-inclusive backup, names/MIME types/sizes/base64 bytes, no credentials or preferences. Actual Settings download verified two version blobs and audit evidence byte-for-byte; injected read failure displayed error and did not download. Run 46635961074 and final recovery suite 46636431132 passed.

**Depends on** None.

**Evidence and impact.** `context/DataContext.jsx` • `DATA_STORES`, `exportData`, `saveFile` and `pages/admin/Settings.jsx` • `exportBackup`. The downloaded backup contained 12 document records and no `files` key. Version and evidence metadata refer to blobs in that omitted store.

**Change.** Define a versioned backup envelope. Read a consistent snapshot including `files` from IndexedDB. Serialize each blob with its ID, original name, MIME type and bytes. Update the asynchronous download handler and inventory which preferences are included. Apply I02’s credential rules before distributing backups.

**Accept when.** Upload a two-version document and an audit attachment with different contents. Decode the exported entries and compare bytes, names and types for all three IDs. A failed file read shows an error and produces no success message.

### D03 · P0 · Validate and restore one complete backup atomically

**Implementation status (1 December 2026):** Complete replacement and separately labeled legacy metadata merge, validation before write, preview/confirmation, strict file encoding and references, atomic transaction including final state read, session invalidation, and local demo password recovery. Real UI download/restore, legacy password preservation, invalid version, late failure rollback, extra-record removal, and fresh-profile sign-in passed run 46635961074. Signed-out empty recovery passed 46636431132. Historical non-file references are retained rather than fabricating missing entities; additional domain relationship validation remains tied to workflow fixes.

**Depends on** D02.

**Evidence and impact.** `context/DataContext.jsx` • `importData` upserts one store at a time. Unrelated JSON can pass without importing anything. `pages/admin/Settings.jsx` reports success when the promise resolves. A late failure can leave earlier writes committed.

**Change.** Parse and validate version, required collections, IDs, references and file encodings before writing. Show the effect of replacement and confirm it. Apply all writes and removals in a single IndexedDB transaction, notify other tabs after commit, and handle errors in the dialog. Recognize legacy metadata-only backups and offer an explicitly labeled partial import which preserves available local files.

**Accept when.** Round-trip D02 into a fresh profile and open all three attachments. A valid full restore removes an extra destination-only row. Unknown version, invalid later record or forced transaction abort leaves existing data intact. A legacy backup reports missing file coverage.

### D04 · P1 · Fix missing-record, abort and reconnect behavior in IndexedDB

**Implementation status (1 December 2026):** Centralized request/transaction completion, absent keys return null, aborts reject, missing stores are errors, cached connections release on upgrade/close/failure, blocked upgrades report a retryable error, bulk writes and clearAll are atomic, and Settings displays an error instead of success when storage fails. Added browser regression checks for abort/rollback, absent records, cross-tab upgrades, and failed Settings clear. GitHub Actions run 46633202766 passed the clean install, six Node regression tests, build, D01 and D04 Chromium tests. A test-only correction supplied a complete audit fixture and used actual Settings navigation. Blocked-upgrade feedback is implemented; a separate forced blocked-upgrade fixture is still desirable.

**Depends on** None.

**Evidence and impact.** `lib/db.js` • `tx`, `openDB`, `openAtVersion`, `clear`, `bulkPut`. A missing key can return the request object. `dbPromise` can retain a rejected promise or closed connection. Clear failures become false values that callers ignore.

**Change.** Resolve request.result even when undefined and normalize `get` to null. Reject on abort. Clear the cached connection on close/version change or failed open, including the fallback open. Report a blocked upgrade and propagate failed writes to callers.

**Accept when.** Read an absent key and get null. Abort a write and observe rejection. Upgrade the database from another tab and perform a successful subsequent read in the first tab. Failed clear cannot produce a success toast.

### D05 · P1 · Make Clear All Data survive a reload

**Implementation status (1 December 2026):** Atomic internal cleared marker, verified empty sign-in recovery, session invalidation and tab sync. Real UI cancel/confirm/reload checks and both complete-backup restore and demo initialization passed in 46636431132.

**Depends on** D01, D04.

**Evidence and impact.** `context/DataContext.jsx` • `wipeAllData` removes `seeded_version`. The next launch qualifies for demo seeding. Settings promises an empty workspace.

**Change.** Persist an explicit cleared-workspace state. Provide a reachable recovery choice to initialize demo content or restore a backup after the last account is cleared. End stale sessions in all affected tabs after commit.

**Accept when.** Clear a disposable workspace, reload, and verify user and audit counts stay zero. Follow the visible recovery action and verify sign-in works again. Cancelling clear preserves the original counts.

### D06 · P1 · Detect concurrent audit edits before overwriting them

**Implementation candidate (1 December 2026):** Planning edits now also reject changed original fields in the write transaction.

**Implementation candidate (1 December 2026):** Central audit mutation now checks changed fields transactionally, preserves unrelated current fields and appends to latest timeline. Planning editor and full concurrency browser acceptance still pending.

**Depends on** D04.

**Evidence and impact.** `pages/AuditDetail.jsx` • `mutate` spreads the rendered `audit` and its timeline. `context/DataContext.jsx` • `save` writes that whole object. BroadcastChannel refresh happens after the write.

**Change.** Add a compare-and-write audit operation using a version checked in the same read/write transaction. Treat legacy rows as revision zero. Route audit-detail writes through it and retain the user's input on a stale save. Apply the same contract to planning edits of the same record.

**Accept when.** Two tabs open revision 0. Save a checklist change in one, then a team or evidence change from the stale tab. Both changes survive a retry and the history has one entry per successful save.

### D07 · P2 · Persist an upload and its owner together

**Implementation candidate (1 December 2026):** Document and evidence blob/owner writes and unreferenced-file cleanup share a guarded IndexedDB transaction.

**Depends on** D04.

**Evidence and impact.** `pages/Documents.jsx` • `upload`, `uploadVersion`, `deleteDoc` and `pages/AuditDetail.jsx` • `addEvidence`, `deleteEvidence`. Saving or unlinking metadata separately can strand file blobs and consume browser quota.

**Change.** Start with document uploads, then apply the same transaction to evidence. Commit blob and owner metadata together. When an approved deletion policy permits removal, remove all versions exclusively owned by that record and retain shared references.

**Accept when.** Inject failure after the blob request. Neither half persists. Deleting an eligible two-version test document reclaims its two unreferenced blobs, and a different document still opens.

### newc-D08 · P0 · Make explicit demo reset recoverable

**Implementation status (1 December 2026):** Demo reset uses the atomic replacement transaction. Chromium forced second-store failure preserved custom audit and original evidence bytes; successful reset removed fixture, refreshed peer tab and ended sessions. Run 46636431132 passed.

**Depends on** D01, D03, D04.

**Evidence and impact.** `context/DataContext.jsx` • `resetWorkspaceData` clears the database then writes seed stores sequentially. Unlike an atomic replacement, failure after clear can leave neither the old workspace nor a complete demo. Settings reports success after the helper resolves.

**Change.** Build the replacement seed before opening a single multi-store transaction. Clear and populate all stores in that transaction; publish seed markers and refresh tabs only after commit. Keep the destructive confirmation and surface failure in Settings.

**Accept when.** In a disposable workspace add an audit and file, inject a failure in the second seed store, and confirm both old records survive. Successful reset replaces the workspace once and all tabs see the same result.

### newc-D09 · P1 · Prevent concurrent document version uploads from losing revisions

**Implementation candidate (1 December 2026):** Expected current file ID validated at commit; next version allocated from committed history, stale upload keeps selected file and refreshes revision.

**Depends on** D04, D07, U05.

**Evidence and impact.** `pages/Documents.jsx` • `uploadVersion` uses the modal's captured document and `versions.length + 1`. Two tabs can both upload v2 and the second metadata write can discard the first version.

**Change.** Within the upload transaction, read the latest document, validate the expected revision, and allocate the next version from committed history. On conflict keep the selected file and offer reload/retry. Do not overwrite or unlink the winning version.

**Accept when.** Open v1 in two tabs, upload different files, and retry the rejected stale upload. History contains v1, v2 and v3 exactly once; each file opens with its own bytes.

### newc-D10 · P1 · Prevent profile edits overwriting account administration

**Implementation candidate (1 December 2026):** Profile password and color and login lastLogin updated via current-record transaction; password revalidated against latest active user.

**Depends on** D04, I03, I04.

**Evidence and impact.** `pages/Profile.jsx` • `saveColor` and `changePassword` spread the entire rendered currentUser. `pages/admin/Users.jsx` writes the same record for role, department and status changes. A stale profile write can restore old account privileges or status.

**Change.** Add a transactional user patch operation which reads the current row and applies only the permitted fields. Recheck current password against the current stored value inside the password-change operation. Route profile changes and login lastLogin updates through narrowly scoped patches.

**Accept when.** Open profile in one tab and deactivate or change its department in another. A stale avatar save must not restore old status or department. Two password changes using the same old password cannot both succeed.

## Identity, access and safe rendering

### I01 · P0 · Isolate active content in uploaded document previews

**Implementation status (1 December 2026):** Explicit format policy and sandboxed inert Word HTML with restrictive CSP; uploaded HTML renders as text, binary formats have download fallback, and selection state is cancellation-safe. Chromium suite passed in run 46635130896 and again in 46636431132. Verified legacy Word formatting, absence of executable nodes/external requests, binary fallback, CSV and switching. Native PDF rendering and a full OOXML DOCX fixture remain manual follow-up.

**Depends on** None.

**Evidence and impact.** `components/ui.jsx` • `FilePreviewModal`. Uploaded HTML gets an iframe pointing at a blob URL. Word-labelled content goes through `srcDoc`. Both frames lack sandbox restrictions.

**Change.** Default to text or download for active and unrecognized formats. For HTML-based Word previews, render a sanitized, inert document inside a restricted frame with external requests blocked. Keep PDF, raster image, plain text and CSV preview paths explicit. Clear prior preview state on file changes.

**Accept when.** An ordinary formatted legacy Word fixture preserves readable text. A real DOCX offers a supported preview or download fallback. Inspect any HTML preview frame for isolation and blocked external loads. Switching files shows only the selected content.

### I02 · P0 · Remove credentials from backups and diagnostic output

**Implementation status (1 December 2026):** User export allowlist, count-only diagnostics, legacy credential stripping and explicit local demo recovery. Node tests and real Settings export/console/legacy merge passed in run 46635961074; recovered accounts sign in again in run 46636431132. No production authentication claim.

**Depends on** None.

**Evidence and impact.** `pages/admin/Settings.jsx` • `Log Snapshot to Console` and `context/DataContext.jsx` • `exportData` serialize complete user records. The browser download contained password fields. `pages/Login.jsx` quick access reads the stored password.

**Change.** Create an explicit export projection for users, remove credentials and session material, and change the diagnostic output to counts and non-sensitive metadata. Define an account re-enrollment or demo-only reset path for restored users. Reject or discard credential fields in legacy backups during import.

**Accept when.** Set a distinctive disposable test password. Its value appears in neither the backup nor console output. A restored account has the documented sign-in recovery path. Existing local users keep their sign-in credentials during a legacy metadata merge.

### I03 · P1 · Preserve passwords on ordinary profile edits

**Implementation candidate (1 December 2026):** Ordinary administrative edits use a read-modify-write transaction and retain the current stored credential when the password input is blank. Explicit changes and new-account defaults remain distinct; password input is masked. Unit tests cover credential retention and explicit replacement. Browser sign-in check follows.

**Depends on** None.

**Evidence and impact.** `pages/admin/Users.jsx` • `UserModal` starts with an empty password, advertises 'leave blank to keep current', and `saveUser` substitutes `config.defaultPassword`. An unrelated edit can reset a changed password.

**Change.** When editing, start from the stored record and replace its password only when a replacement is entered. Keep the create and explicit reset paths separate. Mask the optional password field.

**Accept when.** Give a test user a non-default password, edit only their designation and sign in with the existing password. Explicit password change, reset and new-user creation still follow their documented behavior.

### I04 · P1 · End expired or inactive sessions while the app is open

**Implementation candidate (1 December 2026):** Active account lookup; timer and focus expiry; malformed timestamps rejected; simulated SSO requires an active account.

**Depends on** None.

**Evidence and impact.** `context/AuthContext.jsx` checks session age only on mount, and simulated SSO can fall back to `users[0]`. `App.jsx` invalidates a missing account but accepts an existing inactive one.

**Change.** Use the configured absolute lifetime to schedule expiration and recheck on focus. Resolve only active users during session validation and simulated SSO. On invalidation use the existing notice and navigation reset. Handle malformed timestamps.

**Accept when.** With a short test timeout, an open tab returns to sign-in without reload. Deactivating the signed-in account from another tab also ends access. All-inactive accounts cannot establish an SSO demo session.

### I05 · P1 · Keep the advertised two-user demo stable across reloads

**Implementation candidate (1 December 2026):** Session stored per tab in sessionStorage; legacy shared session expired; peer reset test updated. Multi-role reload acceptance pending.

**Depends on** None.

**Evidence and impact.** `context/AuthContext.jsx` stores both tabs' identities under the same localStorage session key. `client/README.md` recommends signing in as different users in different tabs.

**Change.** For the local demo, persist each tab's session in sessionStorage and keep shared workspace data in IndexedDB. Migrate or expire the old shared session deliberately. Clear per-user route memory on identity changes in `lib/router.jsx`.

**Accept when.** Sign in as a senior in tab A and a coordinator in tab B. Refresh both, verify each identity, and send a message between them. Signing out of A leaves B's own demo session usable.

### I06 · P1 · Enforce department administration permissions

**Implementation candidate (1 December 2026):** Added editable admin-default department.manage and transaction-level permission checks; controls hidden without permission.

**Depends on** None.

**Evidence and impact.** `pages/Departments.jsx` exposes add, edit, deactivate and delete to every role that can open Departments. `lib/permissions.js` defines module access for all six roles and lacks a department management action.

**Change.** Add an editable `department.manage` action and a default agreed with the owner (suggest admin for initial testing). Guard each mutation and control. Migrate existing permission records without replacing other overrides.

**Accept when.** A read-only role can still open a department profile. Grant the new action to an allowed module user, verify a permitted edit, revoke it and verify a later edit is refused and leaves the record unchanged.

### I07 · P1 · Apply the agreed department scope throughout audit navigation

**Implementation candidate (1 December 2026):** Shared coordinator scope projects workspace records, counts, search, detail and exports; mutation checks and snapshot sanitization need follow-up.

**Depends on** G01.

**Evidence and impact.** `pages/Findings.jsx` starts from all findings and filters by a user-selected department. `pages/AuditDetail.jsx` looks up an audit by ID and passes role-level respond/update capabilities. `components/layout.jsx` also searches workspace data.

**Change.** Encode the approved coordinator visibility rule once in `lib/permissions.js`. First apply it to findings and responses, then audit detail, compliance, dashboard, search, exports and department drill-downs. Check action plus record scope at each mutation. Preserve the junior's intentionally restricted communication-log view.

**Accept when.** Fixture with two departments, one coordinator per department and an oversight role. For each affected surface compare lists, counts, direct detail and exported rows to the signed-off matrix. A permitted response still reaches its audit team.

### I08 · P1 · Give document share levels an effect

**Implementation candidate (1 December 2026):** Local view/edit/share/delete predicates and explicit per-user grant editor; legacy unshared documents visible for matching department/global, oversight may view all. Scope propagation follow-up I07.

**Depends on** G01.

**Evidence and impact.** `pages/Documents.jsx` • `share` saves recipient and permission metadata. `rows` filters by category, kind and department, and edit/version controls use the global upload permission.

**Change.** Implement pure predicates for view, change version, share and delete using ownership, grant level, oversight and agreed defaults for existing unshared files. Apply them to list, preview, download, version history and department document links. Reuse them in the future service.

**Accept when.** Create owner, reader, editor and unrelated-user fixtures. Check their permitted actions before and after share revocation. Cover an old document with an empty share list and document its default.

### I09 · P0 · Render report and print fields as data

**Implementation status (1 December 2026):** Extracted and tested report HTML renderer, escaped dynamic fields and print/Word titles, validated accent colors. Three report HTML regressions passed in run 46634606030; full suite re-passed in 46636431132. Manual native Word/PDF rendering remains outstanding.

**Depends on** None.

**Evidence and impact.** `lib/exporters.js` • `tableHTML`, `printDocument`, `exportWord` and `pages/Reports.jsx` • `reportBody` interpolate user-entered names, remarks, titles and template settings into HTML.

**Change.** Escape each dynamic field at its output boundary, including the document title and table headers/cells. Keep trusted report structure separate. Validate accent colors against supported values. Review other callers of the print/Word helpers for the same contract.

**Accept when.** Export text such as `Research & Review <draft>` in a title, table cell and footer. Each appears literally once in print and Word, formatting remains intact and input cannot introduce active elements.

### I10 · P1 · Make the editable administrative permissions truthful

**Implementation candidate (1 December 2026):** Admin permissions fixed to defaults; role changes logged; account actions validate active admin in transaction. Settings/planning mapping and tests still pending.

**Depends on** G01.

**Evidence and impact.** `lib/permissions.js` defines `user.manage`, `settings.manage`, `planning.manage` and `audit.create`. Users and Settings rely on route roles. Dashboard checks `audit.create` for its shortcut while Planning checks `planning.manage` to create.

**Change.** Map each permission to the actions it actually controls. Implement user-management checks first, then settings and planning in separate changes using the approved matrix. Give legacy role records compatible defaults and guard against locking out the last administrator. Record each permission change with actor, role and changed action.

**Accept when.** For each change, toggle one action using the editor and verify both the visible control and mutation outcome. Existing custom actions survive migration. A permission change appears in the activity trail.

### newc-I11 · P1 · Restrict message threads to their actual participants

**Implementation candidate (1 December 2026):** Participant-only message projection for all roles; guarded send resolves authorized thread and active recipients in the write transaction.

**Depends on** I07, G01.

**Evidence and impact.** `pages/Messages.jsx` • `conversations` groups all `data.messages` and calculates others by removing currentUser.id, without requiring that ID in participants. A nonparticipant can see the thread, and `send` addresses its other participants.

**Change.** Derive visible threads only from messages the current user is allowed to see. Reject replies and direct-thread reuse unless the user is a participant; do not infer authorization from a selected thread. Define any oversight access separately with the owner, and enforce it server-side under G03.

**Accept when.** Seed a private A/B thread and sign in as C. C cannot see its subject, body, search result or reply action. A and B retain access and can reply; a group thread is visible only to its authorized members.

### newc-I12 · P1 · Prevent duplicate or unusable login identities

**Implementation candidate (1 December 2026):** Email normalized, validated and checked for duplicates inside same transaction; ambiguous existing login blocked.

**Depends on** I03, D04.

**Evidence and impact.** `pages/admin/Users.jsx` • `saveUser` and `UserModal` require only nonblank name and email; `context/AuthContext.jsx` • `login` finds the first case-insensitive email match. A second account with the same email can never reliably authenticate; the email input is not submitted through native form validation.

**Change.** Normalize email by trimming and lowercasing, validate its format, and reject a conflicting email belonging to another ID inside the write transaction. Trim the name. Report collisions in existing imported accounts without silently merging them.

**Accept when.** Create Alice@example.test then try alice@example.test with surrounding whitespace; the second account is refused. An ordinary edit retaining the same email succeeds. Invalid email leaves the dialog open and creates no record.

### newc-I13 · P1 · Prevent removal of the last active administrator

**Implementation candidate (1 December 2026):** Same-transaction active admin count protects all account edits, status changes and deletions.

**Depends on** I04, I10, D04.

**Evidence and impact.** `pages/admin/Users.jsx` disables only self-delete; `toggleStatus` and `saveUser` allow an administrator to deactivate or demote themselves. Another active administrator may not exist, leaving no route to Users or Settings.

**Change.** Before status, role or deletion writes, check the resulting active administrator count in the same transaction. Reject operations that leave zero; document a deliberate recovery procedure for already-invalid demo workspaces.

**Accept when.** With one active admin, self-deactivation and role change are refused. Add another active admin and transfer the role; the remaining admin can sign in. Two simultaneous attempts cannot remove both.

### newc-I14 · P1 · Preserve audit references when retiring accounts

**Implementation candidate (1 December 2026):** Conservative reference inventory blocks hard deletion and offers deactivation. Membership reassignment workflow remains pending.

**Depends on** G01, W05, D04.

**Evidence and impact.** `pages/admin/Users.jsx` • `deleteUser` removes the user row without checking audit leads, team members, document ownership or message recipients. Those references still exist. Team and messaging pickers also rely on current user records.

**Change.** Inventory references to user IDs, then block hard deletion of referenced users and offer deactivation with historical identity retained. Confirm with the owner which non-historical memberships require reassignment; show those before deactivation and do not silently alter signed records.

**Accept when.** Create a user linked to an audit, team, document and message. Deactivate them; historical actor names remain resolvable and new assignment is prevented. Hard deletion is refused with a reference summary.

### newc-I15 · P1 · Require a valid department for coordinator accounts

**Implementation candidate (1 December 2026):** Coordinator department existence checked inside account transaction; missing selection disabled.

**Depends on** newc-I12, I07, G01.

**Evidence and impact.** `pages/admin/Users.jsx` • `UserModal` marks Department required for coordinator but the save button and saveUser allow an empty department; `pages/Dashboard.jsx` matches coordinator scope against departmentId.

**Change.** Validate coordinator department existence and eligibility on save, including role changes and stale picker values. Decide with the owner whether inactive departments or multi-department coordinators are valid. Flag existing missing links for repair rather than assigning an arbitrary department.

**Accept when.** A coordinator cannot be saved with no department or an unknown department. Change an officer into a coordinator and verify a department must be chosen. The saved account sees only its approved scope.

### newc-I16 · P1 · Make login results consistent when persistence fails

**Implementation candidate (1 December 2026):** Required current user write and session persistence precede signed-in state. Optional sign-in event failure returned visibly as warning; common completion for password/SSO. Fault-injection acceptance pending.

**Depends on** D04, I04, C06.

**Evidence and impact.** `context/AuthContext.jsx` • `login` and `loginWithSSO` set local storage and React session before awaiting lastLogin and login-event writes. `recordLoginEvent` swallows errors. A persistence failure can leave the UI signed in despite the caller receiving an error.

**Change.** Define which demo writes are required for sign-in and which are optional diagnostics. Commit required writes before publishing the session; explicitly report optional logging failure without changing the authentication result. Add one shared helper for password and simulated SSO.

**Accept when.** Force the user update to reject and verify no half-created session remains. Force only an optional diagnostic failure and verify a consistent result plus a visible operational error; no duplicate success events on retry.

## Audit planning, execution and issued reports

### W01 · P1 · Allow a new planned audit to enter fieldwork

**Implementation candidate (1 December 2026):** Added transactional Start Fieldwork and validated review-state transitions with actor attribution. Unit tests added.

**Depends on** None.

**Evidence and impact.** `pages/Planning.jsx` • `createAudit` writes `Planned`. `pages/AuditDetail.jsx` • `ReviewTab` only submits `In Progress` audits. The planned fixture displayed “Audit not yet started.” Existing seeded in-progress audits mask this break.

**Change.** Add a Start fieldwork action for an authorized executor on Planned or Scheduled audits. Validate the stored source state, set In Progress once and use the existing audit timeline and activity logging. Record who started it.

**Accept when.** From Planning create a fresh audit, start it, submit it for review with an authorized account, and reload. The current state is Under Review. A repeated Start adds no second event.

### W02 · P1 · Restrict work-paper status choices to valid transitions

**Implementation candidate (1 December 2026):** Enforced sequential Draft → Submitted → Reviewed → Approved with permission and remarks checks on latest record. Only drafts editable/deletable. Unit tests added.

**Depends on** None.

**Evidence and impact.** `pages/AuditDetail.jsx` • `WorkpapersTab`, `changeStatus`, `WpModal`. Opening buttons are role-aware, but the shared status selector lists all four statuses and `changeStatus` trusts the selected value.

**Change.** Define allowed next states from the current state and the actor's execute/approve permissions. Use the same transition check in the selector and save path. Preserve the existing remarks requirement and the reviewer name. Check edit/delete controls on approved work papers.

**Accept when.** Exercise the draft → submit → review → approve sequence with preparer and reviewer accounts. A preparer sees permitted transitions only. A disallowed transition or a second confirmation writes nothing.

### W03 · P1 · Freeze the contents and attribution of an issued report

**Implementation candidate (1 December 2026):** Versioned issue snapshot captures renderer inputs and fixed attribution/time; final deletion hidden/guarded; legacy finals labeled. Unit regression added.

**Depends on** I09.

**Evidence and impact.** `pages/Reports.jsx` • `reportBody`, `applyStatus`, `generate`. Re-export reads today's audit, template, findings and current user/time. Finalization overwrites `approvedBy` and `approvedAt`. Final reports also expose Delete to report creators.

**Change.** At issue time persist a versioned snapshot of the inputs used for rendering, issuer/time and original approver/time. Render subsequent downloads from that snapshot and prevent ordinary deletion or editing of a final issue. Label historical finals lacking snapshots as legacy, since their original contents cannot be reconstructed.

**Accept when.** Approve as one user and issue as another. Change the live template and a finding, then export from a third account. Compare report text, ordering, approval and issue metadata to the original. Legacy finals remain readable with their provenance stated.

### W04 · P1 · Tie audit closure to the actual issued report

**Implementation candidate (1 December 2026):** Closure requires matching final snapshot and records report ID/version/issue timestamp. Legacy closures labeled. Browser navigation acceptance pending.

**Depends on** W01, W03, G01.

**Evidence and impact.** `pages/AuditDetail.jsx` • `ReviewTab.doAction('finalise')` closes the audit and announces issuance. `pages/Reports.jsx` maintains a separate report lifecycle. Closure can therefore claim a final report without identifying it.

**Change.** Use the approved sign-off rule to select a final report belonging to the audit. Persist its ID, version and issuance information in the closure event. If the release policy permits closure without a report, record the explicit exception and label it accurately.

**Accept when.** Fixture with two audits and one final report. Only the matching report is eligible for standard closure. The closed workspace links to the exact issued version and reminders on outstanding observations still work.

### W05 · P1 · Protect linked data when deleting an audit or department

**Implementation candidate (1 December 2026):** Audit and department deletion checks current dependencies atomically; unstarted and unused audits only, departments with units/links blocked.

**Depends on** None.

**Evidence and impact.** `pages/Planning.jsx` deletes the audit row. `pages/Departments.jsx` deletes the department row. Related findings, observations, reports, documents and assignments retain their IDs and lose a resolvable parent.

**Change.** Start with audit deletion. Count dependents at commit time, block deletion when records reference the parent, and explain the dependency. Apply the rule to departments and favor the existing deactivation action. Keep historical names and links readable.

**Accept when.** Create an audit with a finding and a report. Attempt removal and verify the records still open and counts agree. An eligible unused record can be removed. Repeat with a department referenced by a user or document.

### W06 · P2 · Validate dates, budget and assignments before planning writes

**Implementation candidate (1 December 2026):** Shared validation of date, duration, budget, risk, active department and unique active assignments; modal remains open on error.

**Depends on** None.

**Evidence and impact.** `pages/Planning.jsx` • `AuditFormModal`. Save is enabled by title and department alone. Date conversion uses `toISOString()` and duration arithmetic. Loading a reusable team copies IDs from its saved membership.

**Change.** Validate start date, positive integral duration, finite nonnegative budget, risk range and active assignees in the save path. Display field-level errors and keep entered values. Use the same checks for create and edit.

**Accept when.** Clear the date, enter a negative duration and select a saved team with an inactive member. Each case gives a specific correction without saving. A valid plan reloads with the expected end date and assignees.

### W07 · P2 · Allocate unique human-readable audit codes

**Implementation candidate (1 December 2026):** Atomic sequence uses matching max suffix and internal high-water marker; collision migration display pending.

**Depends on** D04.

**Evidence and impact.** `pages/Planning.jsx` • the new-audit code uses `data.audits.length + 1` alongside type and year. Deleting a row or creating from two tabs can reuse an existing display code even when row IDs differ.

**Change.** Allocate the type/year sequence transactionally. Initialize it from existing matching numeric suffixes. Preserve historical codes and keep record IDs stable. Handle pre-existing collisions as a reported migration issue.

**Accept when.** Seed suffixes 001 and 003. Create two audits of that type/year in parallel tabs. Both get distinct codes greater than 003, and a later deletion never rewinds the sequence.

### W08 · P1 · Include the complete checklist in detailed reports

**Implementation candidate (1 December 2026):** Removed report checklist and population caps; 17-item regression added.

**Depends on** I09.

**Evidence and impact.** `pages/Reports.jsx` • `reportBody` silently slices the checklist annex to 15 rows. Other sections cap department, audit or lead rows. A reviewer cannot see which records were omitted.

**Change.** Remove the checklist cap in the detailed report. For each remaining capped section either include the full eligible population or explicitly label its sample rule, total and omitted count. Keep short onscreen dashboard previews separate.

**Accept when.** Generate a detailed report with 17 uniquely labeled checklist items. All 17 occur exactly once in both output formats. Any explicitly sampled section states its population and rule.

### W09 · P2 · Give report templates predictable output

**Depends on** I09.

**Evidence and impact.** `pages/Reports.jsx` • `TemplateModal`, `reportBody`. A free-text section name can be saved and silently render a dash. `showCover` is stored while the output always builds a header. Methodology text asserts third-party confirmations for every applicable report.

**Change.** Provide a section catalogue of implemented renderers or a user-editable body for custom sections. Honor the cover toggle in print and Word. Replace unverified methodology claims with recorded audit data or an explicit missing-information label.

**Accept when.** Generate with cover on and off, and a custom section containing a unique sentence. The sentence is present, the cover follows the toggle and an audit without a recorded method makes no factual claim about evidence collection.

### W10 · P2 · Make department units editable

**Depends on** I06.

**Evidence and impact.** `pages/Departments.jsx` • `saveDept` creates an empty `units` array. `DepartmentDetail` displays units from existing records. FR-011 calls for organizational structure mapping.

**Change.** Add unit creation and editing to the department profile using the existing seeded unit shape. Validate a nonempty name and prevent duplicates within that department. Preserve existing units when editing department contact details.

**Accept when.** Create a new department, add two units, change one unit and reload. Both names persist, the registry count is two and a read-only user can inspect them.

### newc-W11 · P1 · Protect approved audit content from ordinary fieldwork edits

**Implementation candidate (1 December 2026):** Fieldwork controls locked outside planned/scheduled/in-progress; transaction guard blocks stale checklist/evidence/workpaper/team edits; planning edit lock also implemented. Finding create/edit handler guard still pending.

**Depends on** W01, W02, W03, W04, D06, G01.

**Evidence and impact.** `pages/AuditDetail.jsx` passes `can('audit.execute')` to Checklist, Evidence and Workpapers regardless of audit status. Planning can edit audit details separately. A reviewer can approve content which is subsequently changed without reopening the audit.

**Change.** Agree the allowed operations for Planned, In Progress, Under Review, Completed and Closed. Start with shared guards for checklist, evidence and workpaper writes, then planning edits. Keep legitimate post-closure compliance follow-up separate. Reopening must be explicit and logged.

**Accept when.** An approved or closed audit refuses fieldwork edits from both UI and mutation handler. Request changes or use an authorized reopen path and verify editing becomes available while prior approval history remains.

### newc-W12 · P1 · Check fieldwork readiness before submitting for quality review

**Implementation candidate (1 December 2026):** Provisional demo readiness: nonempty completed/justified N/A checklist, attachment and all work papers reviewed/approved. Reasons displayed and enforced; no waiver until owner-defined policy.

**Depends on** W01, W02, G01.

**Evidence and impact.** `pages/AuditDetail.jsx` • `ReviewTab.nextAction` and `doAction('submit')` check the audit status but no checklist, evidence or workpaper readiness. The history can default to 'Documentation complete.' for an empty audit.

**Change.** With the audit owner define required documents, checklist completion or justified N/A, workpaper review state and any permitted waiver. Implement a pure readiness evaluator returning unmet requirements. Render those reasons and enforce them at submit using the current revision.

**Accept when.** An in-progress audit missing the agreed required item cannot submit; completing it allows submission. An authorized waiver records its actual reason. Do not assert documentation is complete for an empty audit.

### newc-W13 · P1 · Keep checklist completion attribution correct through every edit path

**Implementation candidate (1 December 2026):** Shared checklist helper records actor/time and status history, clears terminal fields when reopened, requires N/A reason.

**Depends on** newc-W11, D06.

**Evidence and impact.** `pages/AuditDetail.jsx` • `ItemModal` offers a status selector and `saveItem` stores the object as supplied. `setItemStatus` sets completion fields for Completed/N/A but retains them when reverting to Pending/In Progress. The modal can bypass that logic entirely.

**Change.** Create one status-transition helper shared by quick controls and modal saves. Set actor ID/name and completion time when entering a terminal status; clear current completion fields on reopening, preserving the historical event. Require a reason for N/A if agreed under G01.

**Accept when.** Create a completed item through the modal and verify attribution. Reopen via quick action and verify current completion fields clear. Complete again as a different user; history retains both completion events.

### newc-W14 · P1 · Keep finding resolution and closure consistent across both screens

**Implementation candidate (1 December 2026):** Both screens use same transactional status transition and required terminal remarks with actor/time/history; response availability aligned.

**Depends on** F02, D04, G01.

**Evidence and impact.** `pages/Findings.jsx` requires remarks for resolution, but `pages/AuditDetail.jsx` • `FindingsTab.changeStatus` can resolve or close immediately with an empty remark. Both store only the new status, not a structured resolution event. The audit row response button also allows only Open while the registry accepts Under Review.

**Change.** Implement shared finding transition and response rules, including mandatory resolution evidence or reason as approved. Save actor, time, previous/new state and remarks on the record or immutable event, and use the same modal and validation on both pages. Preserve legacy response entries.

**Accept when.** Resolve the same fixture from each screen; empty required remarks are refused and saved histories have the same shape. An allowed follow-up response is available consistently; a terminal finding cannot be modified through a stale dialog.

### newc-W15 · P1 · Protect observations linked to a finding before deleting it

**Implementation candidate (1 December 2026):** Deletion confirmed and atomically blocked for linked observations/comms/final reports/response history or locked fieldwork.

**Depends on** W05, newc-W14, G01.

**Evidence and impact.** `pages/AuditDetail.jsx` • `ObservationsTab.createObs` stores findingId; `FindingsTab.deleteFinding` directly removes a finding, with no dependency check. An observation can lose its source finding while continuing through escalation.

**Change.** Check linked observations, communications and issued report references before deletion. Block deletion of referenced or historically significant findings and offer a documented archival or correction path. For unreferenced draft items, confirm deletion and enforce the same rule at write time.

**Accept when.** Create a finding and linked observation; deletion is refused and both remain accessible. An unreferenced eligible draft can be deleted after confirmation. Issued report history remains intact.

### newc-W16 · P2 · Validate reusable team membership at the team editor

**Depends on** W06, newc-I14.

**Evidence and impact.** `pages/Teams.jsx` • `TeamModal` restricts the lead to active senior/CAO users but member picker admits inactive users and does not exclude the lead. `saveTeam` copies membership directly, and memberCount adds one for the lead.

**Change.** Use one eligibility and deduplication helper for lead and members, excluding the current lead from selectable members. Validate against the latest user list before save and show invalid legacy members for repair; notify newly added members on edits rather than only on creation.

**Accept when.** Select a senior as lead and attempt to add the same person as member; the duplicate is rejected. An inactive member cannot be newly assigned. Editing adds a valid member once and sends one assignment notification.

### newc-W17 · P1 · Prevent a planning edit from separating an audit from its department records

**Implementation candidate (1 December 2026):** Department changes blocked while child records exist; no historical rewrite.

**Depends on** W05, W06, G01.

**Evidence and impact.** `pages/Planning.jsx` • `updateAudit` replaces departmentId while existing findings and observations still carry their previous departmentId. Different registries can then attribute the same audit to different departments.

**Change.** Restrict department changes once child records exist. If the owner approves a reassignment feature for eligible draft records, implement it as a separate atomic operation across the affected stores. Never rewrite issued history.

**Accept when.** Create a finding and observation, then attempt to move the parent to another department. The move is blocked with an explanation unless the owner-approved atomic reassignment is available. No partial reassignment is committed.

### newc-W18 · P1 · Separate report submission, approval and return-for-correction

**Implementation candidate (1 December 2026):** Creator submission, reviewer return with reason, separate approval and issuer, transactional transition checks; no self-approval or same reviewer/issuer in demo. Draft content revision UI still pending.

**Depends on** W03, W04, I10, G01.

**Evidence and impact.** `pages/Reports.jsx` gates Draft to In Review on `report.approve` rather than report creation/submission; senior report creators cannot submit their drafts. The available buttons have no return-for-correction path from In Review.

**Change.** Confirm the creator/reviewer/issuer matrix, including whether self-approval is allowed. Introduce a narrowly defined submit action if required, guard each transition against current state, and add a return-for-correction transition with required reason and history. Keep finalization under W04.

**Accept when.** A permitted creator submits a draft without gaining approval rights. A reviewer returns it with a reason; the creator revises and resubmits. Unauthorized approval and repeated stale transitions fail.

### newc-W19 · P2 · Prevent deletion of a template still needed by draft reports

**Implementation candidate (1 December 2026):** Template deletion blocked when any report lacks a snapshot; concurrent removal transaction and browser tests pending.

**Depends on** W03, W09.

**Evidence and impact.** `pages/Reports.jsx` • `reportBody` resolves the current template or falls back to empty sections, while the template delete confirmation promises existing reports keep their content. Existing drafts can lose report sections.

**Change.** Persist a template revision or snapshot at draft generation, or block removal while a dependent draft has no snapshot. Make deletion copy accurately describe behavior and preserve existing final snapshots from W03.

**Accept when.** Generate a draft with two sections and attempt to remove its template. Either deletion is blocked or the draft still renders the same two sections after reload. A template with no references can be removed.

### newc-W20 · P2 · Expose the existing audit-period field in planning (feature approval required)

**Implementation candidate (1 December 2026):** Added optional free-text audit period separate from fieldwork dates as provisional demo assumption.

**Depends on** W06, G01.

**Evidence and impact.** `pages/Planning.jsx` • `createAudit` reads form.auditPeriod and otherwise writes 'As per audit programme'; `AuditFormModal` never initializes or renders that field and updateAudit never saves it. The audit period cannot be selected independently of the scheduled fieldwork dates.

**Change.** First ask the owner whether the period under examination should be free text or a start/end range. If approved, add the agreed field to the existing form, initialize from the stored value and write it on create and edit. Preserve existing imported text.

**Accept when.** Create an audit with an approved period different from the fieldwork schedule, reload, edit the period and verify it persists without changing the fieldwork dates.

### newc-W21 · P1 · Preserve department audit metadata on ordinary edits

**Implementation candidate (1 December 2026):** Preserve stored department historical metadata and units while applying only form fields.

**Depends on** I06, D04.

**Evidence and impact.** `pages/Departments.jsx` • `saveDept` reconstructs the row and sets lastAuditDate to null even for an existing department. The same edit preserves units but discards the stored last-audit date.

**Change.** Read the current department inside the update transaction and patch only editable fields. Preserve lastAuditDate and other derived or historical fields. Set defaults only for genuinely new rows.

**Accept when.** Create a fixture department with lastAuditDate, edit its contact phone, reload and verify lastAuditDate, units and other untouched values are unchanged. A new department still receives its documented defaults.

### newc-W22 · P1 · Reject ambiguous department codes

**Implementation candidate (1 December 2026):** Normalized unique codes checked in transaction; existing collisions not auto-merged.

**Depends on** I06, D04.

**Evidence and impact.** `pages/Departments.jsx` • `saveDept` uppercases code but neither trims nor checks duplicates. `pages/Findings.jsx` resolves a department deep link using the first matching code, so duplicate codes can target the wrong registry filter.

**Change.** Normalize and validate codes on save, and enforce uniqueness among departments inside the same transaction. Keep the ID stable on rename. Surface existing collisions for manual correction; do not auto-merge departments.

**Accept when.** Save PWD, then attempt to create ' pwd ' and PWD under different IDs. Both are rejected. An edit retaining its own code succeeds; the findings deep link resolves the intended department.

### newc-W23 · P2 · Validate department budget and employee count before saving

**Implementation candidate (1 December 2026):** Reject invalid budget and staff count before transactional save.

**Depends on** I06, newc-W21.

**Evidence and impact.** `pages/Departments.jsx` • `DeptModal` has min=0 numeric inputs but the Save button only checks name and code; saveDept coerces invalid values to zero. Negative or fractional employee counts can be persisted.

**Change.** Validate finite nonnegative budget in rupees and a nonnegative integer employee count in the handler; allow legitimate zero. Distinguish blank optional values according to the existing form contract, show field errors and retain the draft.

**Accept when.** Try a negative budget, fractional employee count and invalid numeric data; each is refused without a write. Save a valid zero and a valid positive budget and confirm the stored rupee amount is correct.

## Compliance, communication and activity history

### C01 · P1 · Make automatic follow-up idempotent across tabs

**Implementation candidate (1 December 2026):** Atomic latest-record communication transaction commits counters/history, notice, log, email simulation and activity; automatic eligibility pure and rechecked.

**Depends on** D04.

**Evidence and impact.** `context/DataContext.jsx` • `autoRanRef` runs once per mounted provider. `lib/comms.js` • `dispatchComms` writes a log and notifications before the observation marker is saved. Two tabs or a partial retry can duplicate a reminder or escalation.

**Change.** Extract the eligibility calculation with an injected clock. Commit a unique per-observation dispatch claim together with the observation update, log and local notifications. Recheck the stored status immediately before commit. Supply the system actor explicitly.

**Accept when.** Open two workers on one due observation, with a fixed clock. Get one eligible reminder, one matching history entry and one notice per target. Retry after an injected failure. A resolved observation stays resolved.

### C02 · P2 · Recheck overdue observations while the workspace stays open

**Implementation candidate (1 December 2026):** Initial, foreground and 60-second checks while signed in, retry with visible administrator errors.

**Depends on** C01.

**Evidence and impact.** `context/DataContext.jsx` • `autoRanRef` prevents further evaluations after boot, including after a due date passes. The loop silently catches per-observation failures.

**Change.** Run the idempotent calculation on initial load, return to foreground and a bounded periodic timer while the demo is open. Validate due dates and make a failed run visible to admins. Preserve the three-day reminder interval and fourteen-day escalation threshold.

**Accept when.** Advance a controlled clock from day two to day three with the tab open and verify one reminder. Confirm eligibility at day fourteen and no repeat escalation. Closing and reopening the tab does not duplicate either event. Unattended delivery belongs to G05.

### C03 · P2 · Keep inactive recipients out of communication groups

**Implementation candidate (1 December 2026):** Recipient groups and final dispatch exclude inactive, missing, duplicate and sender.

**Depends on** None.

**Evidence and impact.** `lib/comms.js` • `buildRecipientGroups` filters active users for role groups, but constructs audit-team IDs directly. `resolveRecipients` filters missing users only. Old team assignments can include deactivated people.

**Change.** Intersect all candidate IDs with active users at dispatch time. Deduplicate overlaps and omit the sender. Show the actual recipient count after exclusions in `components/comms.jsx` and handle an empty result.

**Accept when.** Use an audit with an inactive lead and a member selected via both team and role. The preview and persisted log show the active member once and no inactive recipient. Zero recipients yields a useful message.

### C04 · P2 · Honor each user's notification preferences

**Depends on** None.

**Evidence and impact.** `pages/admin/Settings.jsx` labels the switches as account-specific. `lib/storage.js` writes one shared settings object. `context/DataContext.jsx` • `notify` never reads the five options.

**Change.** Store these preferences per account, map notification types to switches, and define how mandatory events and broadcasts appear. Apply preferences to the user-visible notification path while retaining required audit and communication entries.

**Accept when.** Give two recipients opposite message preferences and send the same group message. Both see the message in the thread, only the opted-in recipient sees the optional alert, and switches persist independently after reload.

### C05 · P2 · Update read receipts when a message arrives in the open thread

**Implementation candidate (1 December 2026):** Unread message IDs trigger read receipt updates; message and notification readers merge latest stored row transactionally.

**Depends on** D04.

**Evidence and impact.** `pages/Messages.jsx` marks read in an effect keyed on the thread IDs. An incoming message changes the list but leaves those IDs unchanged. `markAllNotificationsRead` in `DataContext.jsx` writes every rendered notification back to storage.

**Change.** First key message acknowledgement to the IDs of unread messages visible in the active thread. Merge each reader into the stored row transactionally. Apply the same merge contract to individual and bulk notification reads, updating only affected rows.

**Accept when.** With a thread already open, send another message from a second tab. The open thread's unread count returns to zero without switching away. Two readers marking the same broadcast preserve both reader IDs.

### C06 · P1 · Make audit trail entries accurate and attributable

**Depends on** D04.

**Evidence and impact.** `context/DataContext.jsx` • `save` commits the entity before calling `logActivity`. The log uses a fixed city and a generated IP. `context/AuthContext.jsx` writes login events outside the data context and `logout` writes none.

**Change.** Begin with one critical mutation, such as a role change. Commit entity and activity together, carrying actor, action, target and time. Mark simulated network/location values as demo data or omit them. Publish login-event updates to the current and other tabs, including sign-out.

**Accept when.** Change permissions and verify one entry naming actor and change. Simulate a failed log write and verify the critical mutation rolls back. New sign-in and sign-out events appear without reload and synthetic values are clearly identified.

### newc-C07 · P1 · Do not claim a parallel department notice that was never sent

**Implementation candidate (1 December 2026):** Parallel notice uses department ID, adds active coordinator recipients to preview and transaction, blocks missing recipient.

**Depends on** C03, C01, G01.

**Evidence and impact.** `components/comms.jsx` • `CommsActionModal` passes altDeptValue as a department name; `pages/Compliance.jsx` and `pages/AuditDetail.jsx` use it in history and message text only. The selected recipients do not automatically include anyone from that department.

**Change.** Store the selected department ID, resolve its approved active recipients, and show them explicitly in the recipient summary before confirmation. If no valid recipient exists, refuse that parallel notice. Record actual delivery recipients rather than the selected label alone.

**Accept when.** Choose an alternate department whose coordinator is not in the main recipient group. The coordinator is shown and receives the notice once, or the UI blocks it with a reason. History and commsLogs match actual recipients.

### newc-C08 · P1 · Preserve unsent reminder remarks and handle partial manual dispatch

**Implementation candidate (1 December 2026):** Awaited modal retains details and stable operation ID on failure; observation/audit and communication writes atomic.

**Depends on** C01, C06, D04.

**Evidence and impact.** `components/comms.jsx` • `send` calls onSend without awaiting and immediately clears remarks and selected groups. Manual callers in Compliance and AuditDetail save the observation before dispatchComms. Failure can leave a reminder counter incremented without notification and lose the user's input.

**Change.** Make the modal await the operation, prevent duplicate submit and close only after confirmed success. Reuse C01 dispatch keys and a transactional local outbox or explicit pending state for manual reminders. Keep input on failure and retry the same operation, not a fresh count.

**Accept when.** Inject a notification write failure after the observation step. Remark and recipients remain visible, status is pending/failed rather than sent, and retry produces one reminder count and one notification per recipient.

### newc-C09 · P1 · Prevent concurrent finding responses from overwriting each other

**Implementation candidate (1 December 2026):** Both response paths append transactionally and reject terminal findings; full browser concurrency and W14 workflow verification pending.

**Depends on** D04, newc-W14.

**Evidence and impact.** `pages/Findings.jsx` • `submitResponse` spreads the captured view and responses; `pages/AuditDetail.jsx` does the same with respondF. Concurrent responses and status changes can overwrite previous history.

**Change.** Use a transaction that reads the current finding and appends the response or rejects a stale incompatible status. Reuse the response helper from W14 across both views. Retain unsent input when a conflict requires review.

**Accept when.** Open the same finding in two tabs, submit different responses, and verify both are present exactly once. If one tab closes the finding, a stale response follows the agreed terminal-state policy without silently reopening it.

### newc-C10 · P2 · Keep message drafts attached to the intended conversation

**Implementation candidate (1 December 2026):** Reply drafts keyed by conversation and removed only after successful message commit.

**Depends on** newc-I11, C05.

**Evidence and impact.** `pages/Messages.jsx` keeps one reply state and selects a different active thread via setActiveThread. The composer placeholder changes but reply does not; sending after switching threads can disclose a draft to the wrong recipient.

**Change.** Maintain draft text keyed by authorized thread ID, or explicitly confirm discard on switch. Clear only the sent thread's draft after success. Reset private drafts on logout and refuse send if the thread is no longer accessible.

**Accept when.** Type a draft in A, switch to B, and verify A's text is not in B. Return to A to recover it. Send once and confirm only A receives it.

### newc-C11 · P2 · Open the exact message thread from notifications

**Implementation candidate (1 December 2026):** Encoded thread IDs in message alerts, hash-change selection and safe unavailable state.

**Depends on** newc-I11, U01.

**Evidence and impact.** `pages/Messages.jsx` • `send` and `startConversation` notify with `#/messages` only, while activeThread starts null and the page chooses the first conversation. The clicked notification may therefore open a different thread.

**Change.** Include an encoded thread ID in new notification links and read it on initial load and hash changes. Check participant access before selection and display a safe unavailable state for deleted or unauthorized threads. Preserve legacy generic links.

**Accept when.** Create two threads, receive a notification for the older one, and click it while Messages is open. The intended thread opens. An unauthorized ID reveals no thread content.

### newc-C12 · P2 · Provide an actual observation update and departmental response workflow

**Depends on** I07, G01, C06.

**Evidence and impact.** `lib/permissions.js` grants observation.update to coordinator. `pages/AuditDetail.jsx` uses canUpdate for Raise Observation; the Compliance screen exposes view/remind/escalate/resolve but no departmental response or evidence update action. `doResolve` leaves complianceStatus unchanged.

**Change.** Agree which roles raise observations, submit corrective evidence, verify compliance and resolve. Split permissions if required. Implement one response entry with actor, time and evidence reference, then add reviewer verification and an explicit complianceStatus change separate from tracking status.

**Accept when.** A scoped coordinator submits corrective action without granting themselves resolution or observation-creation privileges unless policy allows it. A reviewer records the verified status and reason; history and both screens agree.

## Analytics, exports and interpretation

### A01 · P1 · Compare all qualifying duplicate-payment dates

**Implementation status (1 December 2026):** Date-window correction implemented and verified with Node regression fixtures (Jan 1/20/21, shuffled input, seven- and eight-day boundaries, and three qualifying payments). Two new assertions failed on the original implementation; all four tests pass after the change. Existing matching key and per-pair scoring are retained; the separate newc-A08 weighting decision remains open. The clean Vite build subsequently passed in GitHub Actions run 46632450594.

**Depends on** None.

**Evidence and impact.** `lib/ai.js` • `detectAnomalies` retains only the first payment per vendor/amount. A Node fixture for January 1, 20 and 21 with the same vendor/amount returned no flags.

**Change.** Sort each vendor/amount group by booked date and use a seven-day rolling window. Give each qualifying transaction its duplicate reason and points once per rule. Preserve the business definition of the key unless the owner changes it.

**Accept when.** January 20 and 21 are flagged and January 1 is clear. Shuffling input produces the same result. Test gaps of exactly seven and eight days, plus three payments in one window.

### A02 · P1 · Scope concentration flags to the qualifying department

**Implementation status (1 December 2026):** Both new regression fixtures failed before the change and all six Node tests passed after. Concentration flags now apply only to the qualifying department/vendor, with the existing ₹2 crore minimum and strictly above 40% threshold retained. Checked all-department versus separate-department runs. The clean Vite build subsequently passed in GitHub Actions run 46632450594.

**Depends on** None.

**Evidence and impact.** `lib/ai.js` • `detectAnomalies` groups spend by department but assigns the result to every transaction of that vendor. A fixture with 20,000,001 in A and 123 in B flagged both payments.

**Change.** Retain the department ID during concentration evaluation. Select only that department's rows for the qualifying vendor and apply each reason once. Preserve the existing spend and percentage thresholds.

**Accept when.** Using those amounts for a shared vendor, only A receives the concentration reason. Test exactly 40%, above 40%, and a department below the minimum spend. Running the rule for all departments agrees with separate per-department runs for this reason.

### A03 · P1 · Repair blank rows in table CSV downloads

**Implementation candidate (1 December 2026):** Shared array/object normalization feeds both CSV and XLSX. CSV handles CR/LF, quotes and delimiters, and formula-like text is prefixed with an apostrophe; typed numbers remain numeric. DataTable no longer converts all values into strings. XLSX writes actual numbers as numbers and user strings as inline text. Added serialization regressions; browser export verification follows A04.

**Depends on** None.

**Evidence and impact.** `components/ui.jsx` • `DataTable` passes arrays of cells and human-readable headers to `ExportMenu`. `lib/exporters.js` • `exportCSV` looks up each header as an object property. A Departments download had eight headings followed by seven commas and no values.

**Change.** Normalize arrays by position and objects by an explicit ordered key list, as the XLSX path supports. Use one consistent header order for every row. Handle quotes, commas, carriage returns and line feeds. Preserve numeric values and make formula-like user text safe for spreadsheet opening.

**Accept when.** Download Departments as CSV through the normal menu. A visible department, staff count and status occur in the same row. Include a filtered dataset, a quoted field and an object-row export such as Activity Log. Compare row count and column order with XLSX.

### A04 · P2 · Export the same values the data table displays

**Implementation candidate (1 December 2026):** DataTable now supports explicit export values separate from render/sort. Department audit/open-finding counts, planning team/window and risk factors, compliance reminder totals, document department labels, user roles, browser/OS and communication recipients use meaningful values. Added real filtered Department CSV/XLSX and object-row activity download tests. Await CI.

**Depends on** A03.

**Evidence and impact.** `components/ui.jsx` • the export mapping uses `c.sort` or `r[c.key]`. Computed `audits` and `openFindings` columns in `pages/Departments.jsx` only supply a renderer. Their visible counts can still export as empty after A03.

**Change.** Allow columns to declare a plain export value independently from sort and React rendering. Start with department counts and expand to remaining computed exportable columns. Keep action columns out and preserve filtered/sorted order.

**Accept when.** Use a department with two audits and one open finding. Both CSV and XLSX show 2 and 1 under the visible headers, and zero remains numeric for an empty department.

### A05 · P2 · Calculate consistent monthly compliance and calendar periods

**Depends on** G01.

**Evidence and impact.** `pages/Analytics.jsx` divides monthly resolutions by raises plus resolutions, so one raised and resolved case yields 50%. `pages/Dashboard.jsx` uses resolved/total. Both monthly loops retain the current day in `setMonth`, which can skip a short month.

**Change.** Obtain the numerator, denominator, backlog rule, timezone and empty-month policy for each KPI. Build month keys from the first day of each period. Share the approved calculations with chart tooltips and forecasts. Label forecasts separately from observed values.

**Accept when.** With the clock on March 31, produce six unique consecutive month keys including February. Cover zero observations and a case raised and resolved in the same month. Values and sample sizes match the approved examples.

### A06 · P2 · Export an individual report as an Excel workbook

**Depends on** W03, A04.

**Evidence and impact.** FR-043 in `AuditMSytem.pdf` lists PDF, Excel and Word. `pages/Reports.jsx` offers PDF and Word on the report's download buttons. The shared table Excel button exports the registry, a different output.

**Change.** Add a report-specific Excel action to both download menus. Build workbook rows from the selected report's sections and approved snapshot when present. Reuse `lib/exporters.js`'s XLSX writer and label sections, report identity and version.

**Accept when.** Select one issued report from a registry containing two reports. Open its workbook and verify its title, section headings and figures match its printed report. A later amendment to the live audit does not change the issued workbook.

### newc-A07 · P1 · Neutralize spreadsheet formulas in CSV text values

**Implementation candidate:** Formula neutralization implemented with A03 at the shared serialization boundary. Native spreadsheet manual check remains outstanding; automated CSV and XLSX cell serialization tests added.

**Depends on** A03, A04.

**Evidence and impact.** `lib/exporters.js` • `csvEscape` quotes only comma, quote or newline. A user-entered title starting with spreadsheet formula syntax is exported verbatim; spreadsheet software can interpret it as an expression. XLSX inline text and CSV need separate checks.

**Change.** Treat untrusted textual cells as literal text at CSV serialization, including formula-leading characters after whitespace or control prefixes. Keep real typed numbers numeric and escape CR, LF, commas and quotes. Document the chosen spreadsheet-compatible encoding; prefer typed XLSX for fidelity.

**Accept when.** Export harmless formula-like text such as =1+1 and +2+3, a tab-prefixed value, a negative numeric amount and a quoted multiline title. Open in a spreadsheet and verify text is not evaluated, numbers remain numbers and rows align.

### newc-A08 · P1 · Avoid inflated anomaly scores from repeated matches of one rule

**Depends on** A01, A02, G01.

**Evidence and impact.** `lib/ai.js` • `addFlag` deduplicates displayed reasons but increments score every call. A middle transaction in a three-payment split sequence receives the same 30-point reason twice. Duplicate-rule changes under A01 can amplify this effect.

**Change.** Decide with the owner whether scores are per rule or per qualifying pair. For per-rule scoring, use a stable rule ID and add its points only once; retain matched transaction IDs separately. If frequency is intended, expose the count and explicit capped weighting.

**Accept when.** A three-payment split fixture gives each qualifying transaction the approved contribution and shows matching IDs. Reorder input and verify identical scores and reasons; distinct rules still combine.

### newc-A09 · P1 · Scope split-purchase matching to the approved purchasing entity

**Depends on** G01, newc-A08.

**Evidence and impact.** `lib/ai.js` • `vendorWindow` groups only by vendor name; two departments purchasing independently from one vendor can satisfy the same ten-day window. The same ambiguity exists for duplicate-payment keys under A01.

**Change.** Agree the purchasing entity (department/unit or explicit cross-entity investigation) and vendor identity key. Include entity and stable vendor identifier in the default split rule; distinguish any approved cross-entity signal by label. Review duplicate matching in A01 against the same contract.

**Accept when.** Two different departments paying the same vendor 460000 within ten days do not trigger a within-entity split flag. Two qualifying payments in one entity do; a same-name different vendor does not if IDs are available.

### newc-A10 · P2 · Distinguish financial-year totals from all-time analytics

**Depends on** G01, A05.

**Evidence and impact.** `pages/Analytics.jsx` labels an all-record count 'Audits This Cycle'; `pages/Planning.jsx` labels the annual plan with config.fiscalYear while storing FY on each audit. Data from a previous year can remain in the same workspace.

**Change.** Define fiscal-year boundaries and record inclusion by metric. Add an explicit selected FY to the relevant analytics and planning summary, using a pure filter and consistent count/export behavior. Keep an explicitly named all-time option; do not remove historical audits.

**Accept when.** Seed one audit and finding for each of two FYs. Selecting either year returns its agreed totals and list; all-time returns both. Test March/April boundary and an audit spanning two years.

## Navigation, accessibility and day-to-day usability

### U01 · P1 · Apply incoming deep links while the same page is open

**Depends on** None.

**Evidence and impact.** `lib/router.jsx` • `useTabMemory` reads the URL only in the state initializer. `pages/Audits.jsx` and `pages/Findings.jsx` do the same for status filters. The hash can change without remounting the page.

**Change.** On route/query change derive the tab or filter from the new URL. Fall back to the destination's remembered state only when no override exists. Retain Analytics' compatibility mapping for the old trends tab.

**Accept when.** Open Analytics Overview, follow a link to `#/analytics?tab=flagged` in that tab, and check both the active tab and displayed rows. Repeat with an Audits status link and with Back between two audit IDs.

### U02 · P2 · Make the shared modal usable from the keyboard

**Depends on** None.

**Evidence and impact.** `components/ui.jsx` • `Modal` listens for Escape on the window and renders plain containers. Nested open modals each receive Escape. Focus can remain in background content.

**Change.** Give the topmost modal a dialog role, modal state and title association. Move focus inside on open, contain Tab/Shift+Tab, close only the active layer on Escape, and restore focus to the opener.

**Accept when.** From Planning open an audit form and its nested people picker using the keyboard. Tab stays inside the picker. Escape returns to the form, another Escape returns to the launch button, and each dialog announces its title.

### U03 · P2 · Make table sorting and row navigation keyboard-accessible

**Depends on** None.

**Evidence and impact.** `components/ui.jsx` • `DataTable` attaches clicks to header cells and rows. `onSort`'s final lookup succeeds for every declared column, so columns marked `sortable: false` can still sort.

**Change.** Render buttons for sortable headers with an accessible sort direction, and leave explicitly unsortable headings inert. Provide a focusable primary detail action for clickable rows. Preserve separate action buttons without double navigation.

**Accept when.** Using only Tab, Enter and Space, sort a department column twice and open a profile. Sort direction is exposed, an unsortable column leaves the order alone, and pressing a row's Edit button opens only the edit form.

### U04 · P2 · Enforce the configured attachment size on every upload path

**Implementation candidate (1 December 2026):** Common inclusive MiB check on all upload paths, limit displayed, evidence notes allowed; error retains form.

**Depends on** None.

**Evidence and impact.** `lib/config.js` exposes `maxUploadMb` and Settings displays it. The document, replacement-version and audit evidence handlers write the selected file without checking that limit.

**Change.** Validate the byte size in the common file-save path before starting the transaction. Show the configured limit beside file inputs. Handle quota/write failure in each form, retaining inputs for retry. Keep evidence notes without an attachment supported.

**Accept when.** Configure a 1 MiB limit. A file at the limit succeeds on all three paths and a file one byte larger creates neither blob nor metadata. A simulated quota error leaves the modal open and gives an actionable message.

### U05 · P2 · Retrieve historical document versions from the repository

**Implementation candidate (1 December 2026):** Read-only version history with preview/download for each file, original names stored on new versions.

**Depends on** I01, I08.

**Evidence and impact.** `pages/Documents.jsx` • `uploadVersion`, version history and `FilePreviewModal` invocation. Historical entries keep `fileId`, but the regular preview uses the latest `doc.fileId`. The history lists prior revisions without a retrieval action.

**Change.** Add a read-only version list accessible to authorized readers. Preview or download using the selected version's file ID and original filename/type, with a fallback for legacy metadata. Keep the latest version selected by default.

**Accept when.** Upload distinct v1 and v2 test files. A permitted reader can open each version and see its original content, author and note. Selecting v1 leaves the current version and its history intact.

### U06 · P2 · Keep the current table page in range as rows change

**Depends on** None.

**Evidence and impact.** `components/ui.jsx` • `DataTable` resets page on filter, query or page-size changes. Removing records or receiving a tab update can shrink `totalPages` while the current page index stays higher.

**Change.** Clamp the effective page when the filtered result count changes. Synchronize the pager and the slice in the same render. Retain the chosen page when it is still in range.

**Accept when.** Display eleven rows at ten per page. Delete the sole row on page two in a disposable fixture, then repeat via another tab. Page one appears with ten rows and a valid count.

### newc-U07 · P2 · Keep navigation memory isolated between sign-ins

**Implementation candidate (1 December 2026):** Reset clears page state and cancels pending scroll restoration timers. Tab validation pending U08.

**Depends on** I05, U01.

**Evidence and impact.** `lib/router.jsx` • resetNavHistory clears backStack but not the module-level pageState map. `useTabMemory` reads the remembered tab after a different user signs in in the same tab.

**Change.** Clear or namespace pageState by session identity, cancel stale scroll restoration timers and retain the current user's back behavior. Validate stored tab values against the destination page's allowed tabs.

**Accept when.** User A opens a restricted tab on a page, signs out, and user B signs in using the same tab. B gets its own default or saved tab, never A's memory. A's within-session Back continues to restore valid state.

### newc-U08 · P2 · Prevent invalid deep-link tab names from rendering an empty workspace

**Depends on** U01.

**Evidence and impact.** `lib/router.jsx` • useTabMemory accepts any tab query value; AuditDetail renders sections only for named tabs. An outdated or mistyped link can leave page headings with no working section.

**Change.** Let callers provide allowed tab keys and validate URL and remembered values. Fall back to the module default or a clear unavailable message. Do not accept a tab solely because its string exists in the hash.

**Accept when.** Open an audit with an unknown tab query, then a valid evidence tab and an invalid query again while mounted. A usable valid section appears each time, and unknown keys are not persisted.

### newc-U09 · P2 · Make message filtering and selected conversation agree

**Implementation candidate (1 December 2026):** Active conversation is limited to current filtered results; unavailable requested thread does not fall back to private content.

**Depends on** newc-I11, newc-C10.

**Evidence and impact.** `pages/Messages.jsx` derives active from all conversations before falling back to filtered[0]. Changing search or Direct/Groups filter can keep a conversation open that is absent from the visible list.

**Change.** Choose and document a selection rule: preserve the current thread only if it remains in filtered results, otherwise select the first eligible result or show the empty state. Preserve thread-specific drafts from C10.

**Accept when.** Open a group, switch to Direct and search for a nonexistent name. The displayed panel agrees with the list; no hidden group composer remains active.

## Engineering checks and releases

### T01 · P1 · Replace the placeholder test command with a real first regression

**Implementation status (1 December 2026):** Implemented the root/client test commands and seven-day duplicate regression in a dependency-free Node 22.16.0 harness, using the exact Git blobs of `ai.js` and `utils.js` at the base commit. `npm test` passed; intentionally changing the expected score from 35 to 36 exited 1; restored expectation passed again. The local execution environment cannot resolve npm or clone GitHub; GitHub Actions run 46632450594 subsequently passed clean install, tests, build and the D01 browser regression. No browser workspace was modified.

**Depends on** None.

**Evidence and impact.** Root `package.json` has a deliberately failing test script. `client/package.json` has no test command. `lib/ai.js` already imports successfully in Node without a browser.

**Change.** Add a client test script using Node's built-in test runner for these pure modules and a root script that delegates to it. Start with an existing passing behavior, such as the seven-day duplicate pair, and land A01/A02 regressions with those fixes.

**Accept when.** From the repository root, `npm test` discovers the client test and passes. Change the test's expected value in a disposable checkout and confirm the root command exits nonzero.

### T02 · P1 · Turn the audit lifecycle into a repeatable browser test

**Depends on** T01, W01.

**Evidence and impact.** `client/DEMO_GUIDE.md` is a manual walkthrough. Browser rendering checks passed, but seeded in-progress audits skip the transition missing for new records.

**Change.** Add a client browser test entry point and a fresh-profile fixture. Begin with sign-in and create a plan through the UI. Extend one step per change through Start, Submit, reviewer approval and reload. Keep downloads and stores isolated per test run.

**Accept when.** One documented command starts a local build/preview, exercises the new audit flow, fails on an unexpected state and closes the browser/server. Running it twice yields the same result.

### T03 · P2 · Pin one reproducible install and run checks in CI

**Implementation status (1 December 2026):** Partial. Added a verification-only pull-request workflow using the existing client npm lockfile, Node 22 and `npm ci`, then root tests and client build. No deployment is performed. Exact package-manager pin, documentation, deployment-script alignment and failing-fixture CI verification remain open. GitHub Actions run 46632450594 verified clean install, tests, Vite build and the D01 browser check.

**Depends on** T01.

**Evidence and impact.** Root and client have pnpm locks, the client also has `package-lock.json`, and the root script selects pnpm or npm according to PATH. There is no tracked CI check.

**Change.** Choose the supported client package manager and pin its version. npm with the verified client lock is one working baseline. Use its frozen-install equivalent in CI, then run test and build from the documented directory. Update root commands, both deployment entry points and the README for the approved choice.

**Accept when.** On a clean checkout the documented command installs without modifying a lockfile. A pull request runs the same test/build pair. An intentionally broken fixture fails CI. Add T02 separately when its runner is ready.

### T04 · P1 · Make deployment verification control the release result

**Depends on** None.

**Evidence and impact.** `deploy-frontend.ps1` • `$verifyFailures` increments on failed public probes yet the script prints success. Remote directory creation happens before confirmation. Both deployment scripts use fixed remote archive names and sync into a live document root.

**Change.** First make explicit verification failures produce a nonzero status and distinguish skipped verification. Move remote mutations after confirmation. In a second change use a per-run archive/staging path, verify a candidate release and retain a previous release for rollback.

**Accept when.** With mocked SSH/HTTP in a local script test, a missing asset fails verification, cancellation causes no remote mutation, and two runs never share a staging path. Exercise rollback against a disposable target before adopting the new release layout.

### T05 · P2 · Document the demo boundary and make configuration match behavior

**Depends on** None.

**Evidence and impact.** `client/.env` is tracked, `lib/config.js` reads Vite build-time variables, `components/ui.jsx` hardcodes the default page size, and `aiEnabled` is displayed by Settings without controlling the Analytics page. SSO connection status in Settings also has no effect on `loginWithSSO`.

**Change.** First inventory each advertised setting, its reader, fallback and effective behavior. Implement one switch per change or explicitly label it informational. Keep `.env.example` reproducible and track only intentional public demo defaults. Document the build-time restart/rebuild behavior in `client/README.md`.

**Accept when.** Change page size and one feature toggle, rebuild, and observe the documented effects. Explicit per-table overrides still work. The README clearly labels quick login, SSO, email, local storage and same-browser sync for operators.

### T06 · P3 · Measure startup cost before splitting data loads or code

**Depends on** None.

**Evidence and impact.** `src/App.jsx` (under `client/`) eagerly imports every page, including the guide. `context/DataContext.jsx` loads all non-file stores, including transactions and activity, before the workspace is ready. The measured initial JS was 175.19 kB gzipped.

**Change.** Record startup time, transferred JS and rows read for Login, then Dashboard and Analytics, using fixed small and large synthetic datasets. If the agreed budget is exceeded, first lazy-load the guide and analytics routes, then profile individual store loads. Keep the session/role decision available at startup.

**Accept when.** Publish fixture sizes and repeatable before/after measurements on the same device. Cold Login does not fetch deferred route chunks after splitting. Direct links, route errors and the existing data migration path still work.

### newc-T07 · P1 · Add a recoverable render-error boundary

**Depends on** D01, D03.

**Evidence and impact.** `client/src/App.jsx` renders the matched page directly under AppLayout with no React error boundary. Invalid imported record shapes or a page render exception can blank the entire SPA, leaving no recovery action.

**Change.** Wrap route content in an error boundary that resets on route change and offers navigation to a safe view and non-destructive retry. Log only sanitized diagnostics. Never clear the database as error recovery. Add a deliberately throwing test route in test code only.

**Accept when.** A fixture page throws during render. The user sees an error state and can navigate to another page; records and files survive. A repeat throw is handled without a reset loop.

### newc-T08 · P2 · Test failures as well as successful form mutations

**Depends on** T01, T02, D04.

**Evidence and impact.** `pages/Messages.jsx` • NewMessageModal closes immediately after onStart; `components/comms.jsx` clears inputs before onSend settles. Many handlers await storage writes but have no common error/pending treatment.

**Change.** Start with NewMessageModal: await creation, disable duplicate actions while pending, catch failure and preserve fields. Add a reusable async-action pattern only after the first test passes; migrate one remaining modal per change. Coordinate reminder-specific behavior with C08.

**Accept when.** Force a message store rejection, confirm the modal remains open with recipients and subject, then retry successfully. Double click produces one conversation. A rejected action produces no unhandled rejection or false success toast.

### newc-T09 · P2 · Add a regression matrix for route and action permissions

**Depends on** T01, I07, I08, I10, newc-I11.

**Evidence and impact.** `lib/permissions.js`, `App.jsx` and page-level checks implement access in different places. The baseline verifies administrator rendering, not denied access or data scope for six roles.

**Change.** Create two-department fixtures and a small table of expected module and action access per role using approved rules. Start with direct URL navigation and one allowed/denied action; extend one module at a time. Test edited permissions separately from role defaults.

**Accept when.** Tests fail when a role opens a forbidden route or reads/modifies another department's restricted data. The suite includes all six roles, direct links and a permission revoked while a dialog is open.

## Additional correctness findings

### F01 · P1 · Handle imported transactions with no review record

**Depends on** None.

**Evidence and impact.** `pages/Analytics.jsx` treats an absent `anomalyReview.status` as previously reviewed, then reads `f.txn.anomalyReview.note` and `.by` directly. That contradicts `lib/ai.js`'s pending-review fallback and can break the flagged-payments view for older/imported rows.

**Change.** Normalize an absent review to a pending state once and reuse it in Analytics and Dashboard counters, queue rows and detail. Preserve explicit accept/reject remarks and dates.

**Accept when.** A flagged legacy transaction with no `anomalyReview` appears in the pending count and detail without a rendering error. Accept it and verify it appears in reviewed history with the real actor and remark.

### F02 · P2 · Record the actual role on finding responses

**Implementation candidate (1 December 2026):** Both response entry points now persist real actor ID, name and role; regression tests added.

**Depends on** None.

**Evidence and impact.** `pages/Findings.jsx` and `pages/AuditDetail.jsx` • `submitResponse` persist role `coordinator` even though `finding.respond` also admits an administrator and supports editable grants. The registry derives the display role from whether a coordinator exists.

**Change.** Use the current actor's ID, display name and role at submission in both screens. Share the response-construction logic and keep legacy response strings readable. Distinguish acting on behalf of someone only if the owner defines that workflow.

**Accept when.** Submit one response as an administrator and one as a coordinator through different entry points. Both views and the report preserve the respective authors, roles, text and timestamps.

### F03 · P2 · Match the benchmarking chart label to its plotted measure

**Depends on** None.

**Evidence and impact.** `pages/Analytics.jsx` • Department Benchmarking describes “compliance rate vs open findings,” but bar length is `r.score`, the department risk score. Findings and resolved observations are tooltip counts.

**Change.** For the current data, label bars as department risk score, show the scale and preserve the tooltip counts. If G01 specifies a separate compliance benchmark, implement it using A05 and a distinct label.

**Accept when.** Use two departments with different calculated risks. Bar labels, lengths and tooltips agree with the risk calculation, and selecting a bar opens the matching department.

## Record editing and evidence formats

### F04 · P1 · Persist the amount edited on a finding

**Implementation candidate (1 December 2026):** Implemented canonical lakh/rupee conversion and transactional field-only edit; regression tests added.

**Depends on** None.

**Evidence and impact.** `pages/AuditDetail.jsx` • `FindingModal`, `createFinding`, `updateFinding`. Creation converts lakh into `amountInvolved` in rupees. Editing initializes the form from the stored record, reads `f.amount`, then writes the form back verbatim. It can save a new `amount` while leaving the reported exposure unchanged.

**Change.** Initialize the edit field from `amountInvolved / 100000`. Use the same validated conversion on create and update, preserving unrelated fields and responses. If both fields exist on older data, take `amountInvolved` as the recorded amount until a user explicitly changes it.

**Accept when.** Create a finding for 2.5 lakh. Reopen it and see 2.5. Change the amount to 3.25, save and reload. The stored amount is 325000 rupees and displayed exposure agrees. Editing only the title leaves that amount intact.

### F05 · P2 · Save risk-score edits made in Planning

**Implementation candidate (1 December 2026):** Validated risk score accepts zero; objectives and scope may be cleared; unrelated fields retained.

**Depends on** None.

**Evidence and impact.** `pages/Planning.jsx` • `AuditFormModal` initializes and edits `riskScore`, but the existing-audit update object omits it. The same update uses the previous objectives/scope when an input is cleared.

**Change.** Include the validated risk score in the update, accepting zero. Preserve an intentional empty value for optional objectives or scope. Keep unrelated audit fields, timeline and team information on edit.

**Accept when.** Set an existing audit's risk score from 40 to 0, clear the scope and save. After reload both edits appear, its audit code is identical, and there is one edit event.

### F06 · P2 · Show an honest preview for spreadsheet uploads

**Implementation status (1 December 2026):** Shared preview classifier rejects binary XLS/XLSX and preserves quoted CSV. Actual app-generated XLSX and CSV preview test passed 46635130896 and 46636431132.

**Depends on** I01.

**Evidence and impact.** `components/ui.jsx` • `FilePreviewModal` treats `kind === 'excel'` as CSV and calls `blob.text()` on the upload. A binary XLSX file can consequently display ZIP bytes as text cells.

**Change.** Restrict the CSV parser to actual supported delimited text. For binary XLS/XLSX offer an explicit download fallback unless a proper workbook preview is implemented. Retain quoted-field and newline support in the CSV path.

**Accept when.** Open a real XLSX produced by the app and a UTF-8 CSV with quoted commas. The workbook offers a meaningful preview or download, the CSV shows the expected cells, and neither displays binary characters as a table.

### newc-F07 · P2 · Render resolved-observation status without implying verified compliance

**Depends on** newc-C12, G01.

**Evidence and impact.** `pages/Compliance.jsx` and `pages/AuditDetail.jsx` • `doResolve` update tracking status and resolutionNote but not complianceStatus. Both badges can consequently show Resolved and Non-Compliant. Dashboards count resolved items as compliance rate.

**Change.** Agree whether administrative resolution and substantive compliance are independent. If independent, label both clearly and separate closure and verification KPIs; if linked, require an explicit verified compliance value at resolve. Apply one shared calculation to summary and report sections.

**Accept when.** A resolved-but-noncompliant fixture either remains visibly distinct from verified compliance or is refused by the approved rule. Dashboard and reports use the same documented denominator and labels.

## Central service and proposal-dependent delivery

### G01 · P1 · Record the release decisions that change acceptance tests

**Depends on** None.

**Evidence and impact.** `AuditMSytem.pdf` §§4 and 6 and `poc/traceability.html` leave scope, role boundaries, approval stages, identity provider, exchange contracts, retention, languages, devices and measurable targets open. The English proposal also describes a system study.

**Change.** Create a decision sheet indexed by FR. Give each question an owner, an example, a decision state and the affected tickets. Start with two departments, cross-department reads, assignment rights and a final approval example. Add workload scale, KPI definitions, offline conflict ownership and recovery objectives. A ticket depending on G01 only waits for its relevant decision.

**Accept when.** Each agreed answer has an owner, date and testable example. Unknowns have an owner and a next input. Product, security and operations can tell which dependent ticket may proceed. Only the owner can turn an assumption into policy.

### G02 · P0 · Establish an authoritative production identity boundary

**Depends on** G01.

**Evidence and impact.** FR-003, FR-005 and FR-102. `pages/Login.jsx` uses locally stored credentials for quick access and `context/AuthContext.jsx` simulates SSO. The browser controls the identity used by `context/DataContext.jsx`. A centrally deployed client cannot protect real records on its own.

**Change.** First specify the approved provider, claims-to-role mapping, session lifetime and deprovisioning contract. Next implement a single authenticated session endpoint in a new service using a test identity provider. Then connect a production build of Login to it and keep quick roles and simulated SSO in the demo build. Each step is a separate change.

**Accept when.** The agreed fixture identity can sign in and out through the service. A disabled identity is refused. An unauthenticated request returns no workspace data. No reusable password or provider secret ships in frontend assets or API responses.

### G03 · P0 · Deliver one server-authorized cross-device audit operation

**Depends on** G02.

**Evidence and impact.** FR-001, FR-004 and FR-034. `lib/db.js` is a browser database and `context/DataContext.jsx` broadcasts only between local tabs. All domain stores are local. The current app cannot share a canonical audit between two independent profiles.

**Change.** Choose the service/database with the operator. Deliver a migration for one audit plus department, membership and revision references. Implement a scoped list/read, then one guarded audit update with revision check and an activity event in the same transaction. Wire the audit page to this small service contract. Expand by module after the slice passes.

**Accept when.** Two separate profiles with authorized identities see the same saved change and durable actor/time. An unrelated identity receives no restricted data and a stale write gets a conflict. Verify persistence after restarting the service.

### G04 · P1 · Store one versioned evidence file centrally

**Depends on** G03, G01.

**Evidence and impact.** FR-031 and FR-080–084. `saveFile` and `FilePreviewModal` address a local blob by ID. Retention and legal-hold rules await an owner decision.

**Change.** First introduce an authorized read/write contract for one evidence version. Next implement private blob storage and durable metadata including checksum, author and owning audit. Then enforce the approved retention/hold disposition on that version. Keep uploads and metadata recoverable if one fails.

**Accept when.** Upload a fixture in one profile and verify identical bytes from another authorized profile. Record access/versions and deny unapproved retrieval. A held version survives a deletion request, and its history still resolves.

### G05 · P1 · Deliver reminders when all browsers are closed

**Depends on** G03, C01.

**Evidence and impact.** FR-052, FR-062 and FR-065. `sendEmail` stores a simulated outbox entry, and automatic evaluation runs in a mounted React provider. There is no unattended scheduler or delivery receipt.

**Change.** First move one overdue-observation rule to a scheduled service job with a durable dispatch key. Next connect one outbox consumer to a test email sink with attempt count, retry date and terminal failure state. Reuse the same observation history contract as C01.

**Accept when.** With all browser sessions closed, advance a test clock and run the job. The test sink gets one message. Temporary delivery failure retries the same dispatch, and an operator can see its final state.

### G06 · P2 · Prove one offline field edit can synchronize

**Depends on** G03, G01.

**Evidence and impact.** FR-036 and FR-090–095. `poc/mobile.html` changes counters, emits fixed GPS text and offers a canvas signature. The active React app stores data locally, but has no cross-device sync protocol or offline cold-start mechanism.

**Change.** Confirm supported OS and delivery form. Start with a single checklist change carrying an operation ID and base revision. Persist the pending operation locally, show sync status and replay idempotently when online. Add the approved offline shell, GPS provenance and signature scheme as separate follow-ons with device-specific tests.

**Accept when.** On a supported field device open an assigned audit, disconnect, edit, close and reopen offline, then reconnect. A second device sees exactly one change. An intervening reviewer edit produces a visible conflict. GPS/signature acceptance requires the owner-approved provider and evidence format.

### G07 · P2 · Define and validate one PFMS exchange

**Depends on** G01, G03.

**Evidence and impact.** FR-100, FR-101 and FR-103. `lib/config.js` lists endpoint settings. `pages/admin/Integrations.jsx` contains simulated sync logic and is absent from the active `App.jsx` route table. Settings exposes the local SSO connection record.

**Change.** Obtain approved sample fields, direction, identifiers, authorization, reconciliation and retry behavior. Write a contract fixture for one supported transaction type. Implement a staging adapter and an import result with accepted/rejected counts. Extend to further systems individually.

**Accept when.** Run a provider-approved fixture twice against staging. Accepted records occur once, an invalid record has an attributable reason, and totals reconcile with the source fixture. Never label a mock ingest as a successful live exchange.

### G08 · P1 · Prove recovery of a shared workspace from backup

**Depends on** G03, G04, G01.

**Evidence and impact.** SRS §4 leaves availability and disaster recovery targets open. The repository's JSON export and static deploy scripts cannot recover a central database, file service or authoritative activity history.

**Change.** With operations, select recovery-time and permitted data-loss targets, retention and restore authority. Create a staging backup of one audit with two evidence versions and its event history. Restore to a separate environment and record measured recovery time and last recovered event.

**Accept when.** An authorized user opens the restored audit and both versions with matching checksums. The event history is present, access grants still apply, and measured recovery satisfies the owner-approved targets or records a specific remediation.

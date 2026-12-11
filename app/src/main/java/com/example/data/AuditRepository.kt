package com.example.data

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withContext
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID

class AuditRepository(context: Context) {
    private val db = AuditDatabase.getInstance(context)
    private val dao = db.auditDao()
    val preferences = PreferencesManager(context)
    val networkMonitor = NetworkMonitor(context)
    val docManager = OfflineDocumentManager(context)

    private val _isSyncing = MutableStateFlow(false)
    val isSyncing: StateFlow<Boolean> = _isSyncing.asStateFlow()

    private val _batchDownloadProgress = MutableStateFlow<DownloadProgress?>(null)
    val batchDownloadProgress: StateFlow<DownloadProgress?> = _batchDownloadProgress.asStateFlow()

    private val _downloadingDocIds = MutableStateFlow<Set<String>>(emptySet())
    val downloadingDocIds: StateFlow<Set<String>> = _downloadingDocIds.asStateFlow()

    val isSystemOnline: Flow<Boolean> = networkMonitor.observeIsNetworkConnected()

    val isEffectivelyOffline: Flow<Boolean> = combine(
        isSystemOnline,
        preferences.settingsFlow
    ) { systemOnline, settings ->
        !systemOnline || settings.manualOfflineMode
    }

    val users: Flow<List<UserEntity>> = dao.observeUsers()
    val departments: Flow<List<DepartmentEntity>> = dao.observeDepartments()
    val audits: Flow<List<AuditEntity>> = dao.observeAudits()
    val findings: Flow<List<FindingEntity>> = dao.observeFindings()
    val observations: Flow<List<ObservationEntity>> = dao.observeObservations()
    val documents: Flow<List<DocumentEntity>> = dao.observeDocuments()
    val ruleReferences: Flow<List<RuleReferenceEntity>> = dao.observeRuleReferences()
    val reports: Flow<List<ReportEntity>> = dao.observeReports()
    val notices: Flow<List<NoticeEntity>> = dao.observeNotices()
    val messages: Flow<List<MessageEntity>> = dao.observeMessages()
    val activityLogs: Flow<List<ActivityLogEntity>> = dao.observeActivityLogs()
    val pendingSyncQueue: Flow<List<SyncQueueEntity>> = dao.observePendingSyncQueue()
    val allSyncQueue: Flow<List<SyncQueueEntity>> = dao.observeAllSyncQueue()
    val pendingSyncCount: Flow<Int> = dao.observePendingSyncCount()

    val teams: Flow<List<TeamEntity>> = dao.observeTeams()
    val flaggedTransactions: Flow<List<FlaggedTransactionEntity>> = dao.observeFlaggedTransactions()
    val committees: Flow<List<CommitteeEntity>> = dao.observeCommittees()
    val periodicReturns: Flow<List<PeriodicReturnEntity>> = dao.observePeriodicReturns()
    val notifications: Flow<List<NotificationEntity>> = dao.observeNotifications()
    val loginEvents: Flow<List<LoginEventEntity>> = dao.observeLoginEvents()
    val rolePermissions: Flow<List<RolePermissionEntity>> = dao.observeRolePermissions()

    fun observeAudit(auditId: String): Flow<AuditEntity?> = dao.observeAudit(auditId)
    fun observeChecklist(auditId: String): Flow<List<ChecklistItemEntity>> = dao.observeChecklist(auditId)
    fun observeWorkpapers(auditId: String): Flow<List<WorkpaperEntity>> = dao.observeWorkpapers(auditId)
    fun observeEvidence(auditId: String): Flow<List<EvidenceEntity>> = dao.observeEvidence(auditId)
    fun observeComments(auditId: String): Flow<List<AuditCommentEntity>> = dao.observeComments(auditId)
    fun observeFindingsForAudit(auditId: String): Flow<List<FindingEntity>> = dao.observeFindingsForAudit(auditId)

    suspend fun ensureSeeded() = withContext(Dispatchers.IO) {
        if (dao.getUserCount() == 0) {
            seedWorkspaceInternal()
        }
    }

    suspend fun resetAndReseedWorkspace() = withContext(Dispatchers.IO) {
        docManager.clearAllOfflineDocuments()
        dao.clearUsers()
        dao.clearDepartments()
        dao.clearAudits()
        dao.clearChecklist()
        dao.clearWorkpapers()
        dao.clearEvidence()
        dao.clearComments()
        dao.clearFindings()
        dao.clearObservations()
        dao.clearDocuments()
        dao.clearRules()
        dao.clearReports()
        dao.clearNotices()
        dao.clearMessages()
        dao.clearActivityLogs()
        dao.clearSyncQueue()
        dao.clearTeams()
        dao.clearFlaggedTransactions()
        dao.clearCommittees()
        dao.clearPeriodicReturns()
        dao.clearNotifications()
        dao.clearLoginEvents()
        dao.clearRolePermissions()
        seedWorkspaceInternal()
        preferences.setLastSyncTimestamp(System.currentTimeMillis())
    }

    private suspend fun seedWorkspaceInternal() {
        dao.insertUsers(SeedData.users())
        dao.insertDepartments(SeedData.departments())
        dao.insertAudits(SeedData.audits())
        dao.insertChecklistItems(SeedData.checklists())
        dao.insertWorkpapers(SeedData.workpapers())
        dao.insertEvidence(SeedData.evidence())
        dao.insertComments(SeedData.comments())
        dao.insertFindings(SeedData.findings())
        dao.insertObservations(SeedData.observations())
        dao.insertDocuments(SeedData.documents())
        dao.insertRuleReferences(SeedData.ruleReferences())
        dao.insertReports(SeedData.reports())
        dao.insertNotices(SeedData.notices())
        dao.insertMessages(SeedData.messages())
        dao.insertActivityLogs(SeedData.activityLogs())
        dao.insertTeams(SeedData.teams())
        dao.insertFlaggedTransactions(SeedData.flaggedTransactions())
        dao.insertCommittees(SeedData.committees())
        dao.insertPeriodicReturns(SeedData.periodicReturns())
        dao.insertNotifications(SeedData.notifications())
        dao.insertLoginEvents(SeedData.loginEvents())
        dao.insertRolePermissions(SeedData.rolePermissions())
    }

    // ---- Sync Engine ----

    suspend fun syncPendingChanges(): Int = withContext(Dispatchers.IO) {
        val offline = isEffectivelyOffline.first()
        if (offline || _isSyncing.value) return@withContext 0

        _isSyncing.value = true
        try {
            val pending = dao.getPendingSyncItems()
            delay(450) // Realistic sync handshake feedback
            dao.markAllAuditsSynced()
            dao.markAllChecklistSynced()
            dao.markAllCommentsSynced()
            dao.markAllFindingsSynced()
            dao.markAllObservationsSynced()
            dao.markAllReportsSynced()
            dao.markAllMessagesSynced()
            dao.markAllTeamsSynced()
            dao.markAllTransactionsSynced()
            dao.markAllCommitteesSynced()
            dao.markAllReturnsSynced()
            dao.markAllRolePermissionsSynced()
            dao.markSyncQueueComplete()
            preferences.setLastSyncTimestamp(System.currentTimeMillis())

            if (pending.isNotEmpty()) {
                dao.insertActivityLog(
                    ActivityLogEntity(
                        userName = "Sync Engine",
                        action = "Synced offline changes",
                        entityType = "Sync",
                        entityId = "batch_${System.currentTimeMillis() % 10000}",
                        details = "Synchronised ${pending.size} queued change(s) to workspace store",
                        timestamp = nowFormatted()
                    )
                )
            }
            pending.size
        } finally {
            _isSyncing.value = false
        }
    }

    private suspend fun recordMutation(
        actorName: String,
        entityType: String,
        entityId: String,
        operation: String,
        summary: String,
        isOffline: Boolean
    ) {
        dao.insertActivityLog(
            ActivityLogEntity(
                userName = actorName,
                action = operation,
                entityType = entityType,
                entityId = entityId,
                details = if (isOffline) "$summary (queued offline)" else summary,
                timestamp = nowFormatted()
            )
        )
        if (isOffline) {
            dao.enqueueSync(
                SyncQueueEntity(
                    entityType = entityType,
                    entityId = entityId,
                    operation = operation,
                    summary = summary,
                    status = "PENDING"
                )
            )
        } else {
            preferences.setLastSyncTimestamp(System.currentTimeMillis())
        }
    }

    // ---- Audit Operations ----

    suspend fun createAudit(
        title: String,
        type: String,
        department: DepartmentEntity,
        priority: String,
        leadAuditor: UserEntity,
        budgetLakh: Double,
        actorName: String
    ) = withContext(Dispatchers.IO) {
        val offline = isEffectivelyOffline.first()
        val id = "a_${UUID.randomUUID().toString().take(6)}"
        val prefix = when (type) {
            "Financial" -> "FA"
            "Performance" -> "PA"
            "Compliance" -> "CA"
            "IT" -> "IA"
            else -> "FoA"
        }
        val code = "$prefix-2026-${(100..999).random()}"
        val audit = AuditEntity(
            id = id,
            code = code,
            title = title.trim(),
            type = type,
            departmentId = department.id,
            departmentName = department.name,
            fiscalYear = "2026-27",
            status = "Planned",
            priority = priority,
            startDate = todayShort(),
            endDate = "30 Jan 2027",
            auditPeriod = "FY 2025-26",
            leadAuditorId = leadAuditor.id,
            leadAuditorName = leadAuditor.name,
            teamSummary = "${leadAuditor.name} (Lead)",
            allocatedBudgetLakh = budgetLakh,
            estimatedDays = 45,
            objectives = "Verify compliance, financial controls and scheme performance for ${department.name}.",
            scope = "Sampled vouchers, registers and statutory records for ${department.name}.",
            riskScore = department.riskScore,
            progress = 0,
            syncState = if (offline) "PENDING" else "SYNCED",
            updatedAt = System.currentTimeMillis()
        )
        dao.upsertAudit(audit)
        // Seed starter checklist for the new audit
        val starterItems = listOf(
            ChecklistItemEntity("${id}_c1", id, "Planning", "Issue audit requisition and hold entry conference", "Pending"),
            ChecklistItemEntity("${id}_c2", id, "Fieldwork", "Verify sampled vouchers and supporting records", "Pending"),
            ChecklistItemEntity("${id}_c3", id, "Compliance", "Cross-check adherence to Financial Rules & GOs", "Pending"),
            ChecklistItemEntity("${id}_c4", id, "Reporting", "Draft observations and hold exit conference", "Pending")
        )
        dao.insertChecklistItems(starterItems)
        recordMutation(actorName, "Audit", code, "Created audit", "Added $code · $title", offline)
    }

    suspend fun cycleChecklistStatus(item: ChecklistItemEntity, actorName: String) =
        withContext(Dispatchers.IO) {
            val offline = isEffectivelyOffline.first()
            val nextStatus = when (item.status) {
                "Pending" -> "In Progress"
                "In Progress" -> "Completed"
                "Completed" -> "N/A"
                else -> "Pending"
            }
            val updated = item.copy(
                status = nextStatus,
                completedBy = if (nextStatus == "Completed") actorName else null,
                completedAt = if (nextStatus == "Completed") todayShort() else null,
                syncState = if (offline) "PENDING" else "SYNCED"
            )
            dao.updateChecklistItem(updated)

            // Recalculate parent audit progress immediately
            val allItems = dao.getChecklistForAudit(item.auditId)
            val applicable = allItems.filter { it.status != "N/A" }
            val completed = applicable.count { it.status == "Completed" }
            val inProg = applicable.count { it.status == "In Progress" }
            val newProgress = if (applicable.isEmpty()) 100
            else (((completed + inProg * 0.4) / applicable.size) * 100).toInt().coerceIn(0, 100)

            dao.getAuditById(item.auditId)?.let { audit ->
                val nextAuditStatus = when {
                    newProgress == 100 && audit.status == "In Progress" -> "Under Review"
                    newProgress > 0 && (audit.status == "Planned" || audit.status == "Scheduled") -> "In Progress"
                    else -> audit.status
                }
                dao.upsertAudit(
                    audit.copy(
                        progress = newProgress,
                        status = nextAuditStatus,
                        syncState = if (offline) "PENDING" else "SYNCED",
                        updatedAt = System.currentTimeMillis()
                    )
                )
            }
            recordMutation(
                actorName,
                "Checklist",
                item.auditId,
                "Updated checklist",
                "Marked '${item.item.take(42)}' as $nextStatus",
                offline
            )
        }

    suspend fun updateAuditStatus(audit: AuditEntity, newStatus: String, actorName: String) =
        withContext(Dispatchers.IO) {
            val offline = isEffectivelyOffline.first()
            val updated = audit.copy(
                status = newStatus,
                progress = if (newStatus == "Completed" || newStatus == "Closed") 100 else audit.progress,
                syncState = if (offline) "PENDING" else "SYNCED",
                updatedAt = System.currentTimeMillis()
            )
            dao.upsertAudit(updated)
            recordMutation(actorName, "Audit", audit.code, "Audit status → $newStatus", "${audit.code} moved to $newStatus", offline)
        }

    suspend fun addAuditComment(auditId: String, user: UserEntity, text: String) =
        withContext(Dispatchers.IO) {
            val offline = isEffectivelyOffline.first()
            val comment = AuditCommentEntity(
                id = "cm_${System.currentTimeMillis()}",
                auditId = auditId,
                userId = user.id,
                userName = user.name,
                text = text.trim(),
                timestamp = nowFormatted(),
                syncState = if (offline) "PENDING" else "SYNCED"
            )
            dao.insertComment(comment)
            recordMutation(user.name, "Discussion", auditId, "Posted audit note", text.trim().take(60), offline)
        }

    // ---- Finding & Compliance Operations ----

    suspend fun createFinding(
        audit: AuditEntity,
        title: String,
        category: String,
        severity: String,
        amountLakh: Double,
        description: String,
        actorName: String
    ) = withContext(Dispatchers.IO) {
        val offline = isEffectivelyOffline.first()
        val id = "f_${UUID.randomUUID().toString().take(5)}"
        val finding = FindingEntity(
            id = id,
            auditId = audit.id,
            auditCode = audit.code,
            departmentId = audit.departmentId,
            departmentName = audit.departmentName,
            title = title.trim(),
            category = category,
            severity = severity,
            status = "Open",
            amountLakh = amountLakh,
            description = description.trim(),
            raisedByName = actorName,
            raisedDate = todayShort(),
            dueDate = "31 Dec 2026",
            responsesSummary = "",
            syncState = if (offline) "PENDING" else "SYNCED"
        )
        dao.upsertFinding(finding)
        recordMutation(actorName, "Finding", id, "Raised finding ($severity)", "${audit.code}: ${title.take(50)}", offline)
    }

    suspend fun respondToFinding(
        finding: FindingEntity,
        responseText: String,
        newStatus: String,
        actorName: String
    ) = withContext(Dispatchers.IO) {
        val offline = isEffectivelyOffline.first()
        val appended = buildString {
            if (finding.responsesSummary.isNotBlank()) {
                appendLine(finding.responsesSummary)
                appendLine()
            }
            append("$actorName (${todayShort()}): ${responseText.trim()}")
        }
        dao.upsertFinding(
            finding.copy(
                status = newStatus,
                responsesSummary = appended,
                syncState = if (offline) "PENDING" else "SYNCED"
            )
        )
        recordMutation(actorName, "Finding", finding.id, "Finding updated → $newStatus", finding.title.take(55), offline)
    }

    suspend fun sendReminderOrEscalate(
        observation: ObservationEntity,
        escalate: Boolean,
        remarks: String,
        actorName: String
    ) = withContext(Dispatchers.IO) {
        val offline = isEffectivelyOffline.first()
        val nextLevel = if (escalate) (observation.escalationLevel + 1).coerceAtMost(4) else observation.escalationLevel
        val escalatedTarget = when (nextLevel) {
            1 -> "Department Director"
            2 -> "Head of Department"
            3 -> "Departmental Audit Committee"
            4 -> "State Oversight Committee"
            else -> observation.escalatedTo
        }
        val updated = observation.copy(
            remindersSent = if (!escalate) observation.remindersSent + 1 else observation.remindersSent,
            escalationLevel = nextLevel,
            escalatedTo = if (escalate) escalatedTarget else observation.escalatedTo,
            status = if (escalate) "Escalated" else if (observation.status == "Open") "In Progress" else observation.status,
            escalationRemarks = remarks.trim().ifBlank { observation.escalationRemarks },
            syncState = if (offline) "PENDING" else "SYNCED"
        )
        dao.upsertObservation(updated)
        val op = if (escalate) "Escalated to Level $nextLevel" else "Sent compliance reminder"
        recordMutation(actorName, "Compliance", observation.id, op, "${observation.title.take(45)} · ${remarks.take(40)}", offline)
    }

    suspend fun resolveObservation(observation: ObservationEntity, note: String, actorName: String) =
        withContext(Dispatchers.IO) {
            val offline = isEffectivelyOffline.first()
            dao.upsertObservation(
                observation.copy(
                    complianceStatus = "Compliant",
                    status = "Resolved",
                    resolutionNote = note.trim().ifBlank { "Compliance verified by audit team." },
                    syncState = if (offline) "PENDING" else "SYNCED"
                )
            )
            recordMutation(actorName, "Compliance", observation.id, "Resolved observation", observation.title.take(55), offline)
        }

    // ---- Reports, Notices, Messages ----

    suspend fun advanceReportStatus(report: ReportEntity, actorName: String) =
        withContext(Dispatchers.IO) {
            val offline = isEffectivelyOffline.first()
            val nextStatus = when (report.status) {
                "Draft" -> "In Review"
                "In Review" -> "Approved"
                "Approved" -> "Final"
                else -> "Final"
            }
            dao.upsertReport(
                report.copy(
                    status = nextStatus,
                    approvedBy = if (nextStatus == "Approved" || nextStatus == "Final") actorName else report.approvedBy,
                    syncState = if (offline) "PENDING" else "SYNCED"
                )
            )
            recordMutation(actorName, "Report", report.id, "Report → $nextStatus", report.title.take(55), offline)
        }

    suspend fun markNoticeRead(noticeId: String) = withContext(Dispatchers.IO) {
        dao.markNoticeRead(noticeId)
    }

    suspend fun sendMessage(
        threadId: String,
        subject: String,
        recipientsSummary: String,
        body: String,
        sender: UserEntity
    ) = withContext(Dispatchers.IO) {
        val offline = isEffectivelyOffline.first()
        val msg = MessageEntity(
            id = "m_${System.currentTimeMillis()}",
            threadId = threadId,
            subject = subject,
            senderId = sender.id,
            senderName = sender.name,
            recipientsSummary = recipientsSummary,
            body = body.trim(),
            timestamp = nowShortTime(),
            syncState = if (offline) "PENDING" else "SYNCED"
        )
        dao.insertMessage(msg)
        recordMutation(sender.name, "Message", threadId, "Sent message", "$subject: ${body.take(45)}", offline)
    }

    // ---- Offline Documents Operations ----

    suspend fun downloadDocumentForOffline(doc: DocumentEntity, actorName: String): Boolean =
        withContext(Dispatchers.IO) {
            val offline = isEffectivelyOffline.first()
            if (offline) return@withContext false

            _downloadingDocIds.value = _downloadingDocIds.value + doc.id
            try {
                val (path, bytes) = docManager.downloadDocument(doc)
                dao.updateDocumentOfflineState(
                    docId = doc.id,
                    downloaded = true,
                    path = path,
                    downloadedAt = System.currentTimeMillis(),
                    localSize = bytes
                )
                dao.insertActivityLog(
                    ActivityLogEntity(
                        userName = actorName,
                        action = "Downloaded offline doc",
                        entityType = "Document",
                        entityId = doc.id,
                        details = "${doc.name} saved locally for offline reading",
                        timestamp = nowFormatted()
                    )
                )
                true
            } finally {
                _downloadingDocIds.value = _downloadingDocIds.value - doc.id
            }
        }

    suspend fun removeOfflineDocument(doc: DocumentEntity) = withContext(Dispatchers.IO) {
        docManager.removeOfflineDocument(doc)
        dao.updateDocumentOfflineState(
            docId = doc.id,
            downloaded = false,
            path = null,
            downloadedAt = null,
            localSize = 0L
        )
    }

    suspend fun downloadDocumentsByPolicy(policy: String, actorName: String): Int =
        withContext(Dispatchers.IO) {
            val offline = isEffectivelyOffline.first()
            if (offline) return@withContext 0

            val allDocs = dao.getAllDocuments()
            val targets = allDocs.filter { doc ->
                !doc.isDownloadedOffline && when (policy) {
                    "GUIDELINES_POLICIES" -> doc.category in listOf("Guideline", "Policy", "Circular")
                    "REPORTS" -> doc.category == "Report"
                    else -> true
                }
            }
            if (targets.isEmpty()) return@withContext 0

            var count = 0
            try {
                targets.forEachIndexed { index, doc ->
                    _batchDownloadProgress.value = DownloadProgress(index, targets.size, doc.name)
                    _downloadingDocIds.value = _downloadingDocIds.value + doc.id
                    val (path, bytes) = docManager.downloadDocument(doc)
                    dao.updateDocumentOfflineState(
                        docId = doc.id,
                        downloaded = true,
                        path = path,
                        downloadedAt = System.currentTimeMillis(),
                        localSize = bytes
                    )
                    _downloadingDocIds.value = _downloadingDocIds.value - doc.id
                    count++
                }
                _batchDownloadProgress.value = DownloadProgress(targets.size, targets.size, "Completed")
                dao.insertActivityLog(
                    ActivityLogEntity(
                        userName = actorName,
                        action = "Offline docs downloaded",
                        entityType = "Document",
                        entityId = "offline_pack",
                        details = "Downloaded $count document(s) for offline access",
                        timestamp = nowFormatted()
                    )
                )
                delay(300)
                count
            } finally {
                _batchDownloadProgress.value = null
            }
        }

    suspend fun clearAllOfflineDocuments(actorName: String) = withContext(Dispatchers.IO) {
        docManager.clearAllOfflineDocuments()
        dao.clearAllDocumentOfflineStates()
        dao.insertActivityLog(
            ActivityLogEntity(
                userName = actorName,
                action = "Cleared offline docs",
                entityType = "Document",
                entityId = "cache",
                details = "Removed all locally cached documents from device storage",
                timestamp = nowFormatted()
            )
        )
    }

    suspend fun readDocument(doc: DocumentEntity): DocumentReadResult {
        val offline = isEffectivelyOffline.first()
        return docManager.readDocumentContent(doc, offline)
    }

    suspend fun addNewDocument(
        name: String,
        category: String,
        fileKind: String,
        department: DepartmentEntity?,
        description: String,
        tags: String,
        content: String,
        downloadImmediately: Boolean,
        actorName: String
    ) = withContext(Dispatchers.IO) {
        val id = "doc_${UUID.randomUUID().toString().take(6)}"
        val ext = when (fileKind) {
            "pdf" -> "pdf"
            "excel" -> "csv"
            "word" -> "doc"
            "image" -> "svg"
            else -> "txt"
        }
        val cleanName = if (name.contains('.')) name.trim() else "${name.trim()}.$ext"
        val doc = DocumentEntity(
            id = id,
            name = cleanName,
            category = category,
            fileKind = fileKind,
            departmentId = department?.id,
            departmentName = department?.name ?: "All Departments",
            ownerName = actorName,
            tags = tags.ifBlank { category.lowercase() },
            versionCount = 1,
            sizeBytes = maxOf(content.toByteArray().size.toLong(), 4_200L),
            uploadedAt = todayShort(),
            description = description.ifBlank { "$category uploaded from mobile workspace." },
            sharedSummary = "Audit Team",
            contentBody = content.ifBlank { "Audit workspace document: $cleanName\nUploaded by $actorName on ${todayShort()}." }
        )
        dao.upsertDocument(doc)
        if (downloadImmediately) {
            val (path, bytes) = docManager.downloadDocument(doc)
            dao.updateDocumentOfflineState(id, true, path, System.currentTimeMillis(), bytes)
        }
        val offline = isEffectivelyOffline.first()
        recordMutation(actorName, "Document", id, "Added document", cleanName, offline)
    }

    // ---- Extended AMS Module Operations ----

    suspend fun addWorkpaper(
        auditId: String,
        refCode: String,
        title: String,
        remarks: String,
        actorName: String
    ) = withContext(Dispatchers.IO) {
        val offline = isEffectivelyOffline.first()
        val id = "${auditId}_wp_${UUID.randomUUID().toString().take(4)}"
        val wp = WorkpaperEntity(
            id = id,
            auditId = auditId,
            refCode = refCode.trim().uppercase().ifBlank { "WP-G-07" },
            title = title.trim(),
            preparedBy = actorName,
            status = "Draft",
            reviewedBy = null,
            date = todayShort(),
            remarks = remarks.trim().ifBlank { "Filed from mobile audit workspace." }
        )
        dao.insertWorkpaper(wp)
        recordMutation(actorName, "Workpaper", wp.refCode, "Added workpaper", "${wp.refCode} · ${wp.title}", offline)
    }

    suspend fun addAuditEvidence(
        auditId: String,
        name: String,
        description: String,
        actorName: String
    ) = withContext(Dispatchers.IO) {
        val offline = isEffectivelyOffline.first()
        val id = "${auditId}_ev_${UUID.randomUUID().toString().take(4)}"
        val item = EvidenceEntity(
            id = id,
            auditId = auditId,
            name = name.trim(),
            uploadedBy = actorName,
            uploadedAt = todayShort(),
            description = description.trim().ifBlank { "Captured during field verification." },
            sizeBytes = 38_400L,
            isCachedOffline = true
        )
        dao.insertEvidenceItem(item)
        recordMutation(actorName, "Evidence", id, "Logged field evidence", item.name, offline)
    }

    suspend fun generateReport(
        audit: AuditEntity,
        templateName: String,
        summary: String,
        actorName: String
    ) = withContext(Dispatchers.IO) {
        val offline = isEffectivelyOffline.first()
        val id = "rep_${UUID.randomUUID().toString().take(5)}"
        val report = ReportEntity(
            id = id,
            title = "${audit.type} Audit Report - ${audit.departmentName} (${audit.code})",
            templateName = templateName,
            auditId = audit.id,
            departmentName = audit.departmentName,
            status = "Draft",
            generatedByName = actorName,
            generatedAt = todayShort(),
            approvedBy = null,
            version = 1,
            summary = summary.trim().ifBlank {
                "Auto-compiled $templateName for ${audit.code} (${audit.departmentName}) covering fieldwork progress (${audit.progress}%) and open audit findings."
            },
            syncState = if (offline) "PENDING" else "SYNCED"
        )
        dao.upsertReport(report)
        recordMutation(actorName, "Report", id, "Generated report", report.title.take(55), offline)
    }

    suspend fun toggleTeamStatus(team: TeamEntity, actorName: String) = withContext(Dispatchers.IO) {
        val offline = isEffectivelyOffline.first()
        val next = if (team.status == "Active") "Inactive" else "Active"
        dao.upsertTeam(team.copy(status = next, syncState = if (offline) "PENDING" else "SYNCED"))
        recordMutation(actorName, "Team", team.id, "Team → $next", "${team.name} set to $next", offline)
    }

    suspend fun createTeam(
        name: String,
        leadName: String,
        membersSummary: String,
        memberCount: Int,
        specialisation: String,
        description: String,
        actorName: String
    ) = withContext(Dispatchers.IO) {
        val offline = isEffectivelyOffline.first()
        val id = "tm_${UUID.randomUUID().toString().take(5)}"
        val team = TeamEntity(
            id = id,
            name = name.trim(),
            leadName = leadName.trim(),
            membersSummary = membersSummary.trim().ifBlank { "$leadName (Lead)" },
            memberCount = memberCount.coerceAtLeast(1),
            specialisation = specialisation.trim().ifBlank { "General Audit" },
            status = "Active",
            description = description.trim().ifBlank { "Field audit team created for FY 2026-27." },
            syncState = if (offline) "PENDING" else "SYNCED"
        )
        dao.upsertTeam(team)
        recordMutation(actorName, "Team", id, "Created audit team", team.name, offline)
    }

    suspend fun reviewFlaggedTransaction(
        txn: FlaggedTransactionEntity,
        accept: Boolean,
        note: String,
        actorName: String
    ) = withContext(Dispatchers.IO) {
        val offline = isEffectivelyOffline.first()
        val status = if (accept) "Accepted" else "Rejected - false positive"
        dao.upsertFlaggedTransaction(
            txn.copy(
                reviewStatus = status,
                reviewedBy = actorName,
                reviewNote = note.trim(),
                syncState = if (offline) "PENDING" else "SYNCED"
            )
        )
        recordMutation(
            actorName,
            "Analytics",
            txn.refNo,
            if (accept) "Accepted PFMS anomaly" else "Rejected false positive",
            "${txn.vendor} · ${note.take(48)}",
            offline
        )
    }

    suspend fun recordCommitteeProceedings(
        committee: CommitteeEntity,
        nextPhase: String,
        minutesText: String,
        actorName: String
    ) = withContext(Dispatchers.IO) {
        val offline = isEffectivelyOffline.first()
        dao.upsertCommittee(
            committee.copy(
                meetingPhase = nextPhase,
                latestMinutes = minutesText.trim().ifBlank { committee.latestMinutes },
                syncState = if (offline) "PENDING" else "SYNCED"
            )
        )
        recordMutation(
            actorName,
            "Committee",
            committee.id,
            "Committee → $nextPhase",
            "${committee.name}: ${minutesText.take(45)}",
            offline
        )
    }

    suspend fun createCommittee(
        name: String,
        kind: String,
        departmentName: String,
        chairName: String,
        secretaryName: String,
        cadence: String,
        actorName: String
    ) = withContext(Dispatchers.IO) {
        val offline = isEffectivelyOffline.first()
        val id = "com_${UUID.randomUUID().toString().take(5)}"
        val item = CommitteeEntity(
            id = id,
            name = name.trim(),
            kind = kind,
            departmentName = departmentName,
            orderRef = "G.O. ${(400..999).random()}/AMS/2026",
            cadence = cadence,
            quorum = 4,
            chairName = chairName.trim(),
            secretaryName = secretaryName.trim(),
            memberCount = 6,
            nextMeetingDate = "28 Dec 2026 · 11:00 AM",
            nextMeetingVenue = "Departmental Conference Hall",
            meetingPhase = "Scheduled",
            policyReady = true,
            latestMinutes = "Committee constituted on ${todayShort()}; inaugural agenda under preparation.",
            syncState = if (offline) "PENDING" else "SYNCED"
        )
        dao.upsertCommittee(item)
        recordMutation(actorName, "Committee", id, "Constituted committee", item.name, offline)
    }

    suspend fun advancePeriodicReturn(
        ret: PeriodicReturnEntity,
        nextStatus: String,
        narrative: String,
        actorName: String
    ) = withContext(Dispatchers.IO) {
        val offline = isEffectivelyOffline.first()
        dao.upsertPeriodicReturn(
            ret.copy(
                status = nextStatus,
                narrative = narrative.trim().ifBlank { ret.narrative },
                syncState = if (offline) "PENDING" else "SYNCED"
            )
        )
        recordMutation(
            actorName,
            "Return",
            ret.id,
            "Return → $nextStatus",
            "${ret.departmentName} (${ret.periodLabel}) marked $nextStatus",
            offline
        )
    }

    suspend fun markNotificationRead(id: String) = withContext(Dispatchers.IO) {
        dao.markNotificationRead(id)
    }

    suspend fun markAllNotificationsRead() = withContext(Dispatchers.IO) {
        dao.markAllNotificationsRead()
    }

    suspend fun toggleRolePermission(
        rolePerm: RolePermissionEntity,
        actionKey: String,
        actorName: String
    ) = withContext(Dispatchers.IO) {
        val offline = isEffectivelyOffline.first()
        val current = rolePerm.actionsCsv.split(",").map { it.trim() }.filter { it.isNotBlank() }.toMutableSet()
        val added = if (actionKey in current) {
            current.remove(actionKey)
            false
        } else {
            current.add(actionKey)
            true
        }
        dao.upsertRolePermission(
            rolePerm.copy(
                actionsCsv = current.sorted().joinToString(","),
                syncState = if (offline) "PENDING" else "SYNCED"
            )
        )
        recordMutation(
            actorName,
            "Permission",
            rolePerm.roleKey,
            if (added) "Granted $actionKey" else "Revoked $actionKey",
            "${rolePerm.roleLabel} permission updated",
            offline
        )
    }

    companion object {
        fun nowFormatted(): String =
            SimpleDateFormat("dd MMM yyyy · HH:mm", Locale.getDefault()).format(Date())

        fun todayShort(): String =
            SimpleDateFormat("dd MMM yyyy", Locale.getDefault()).format(Date())

        fun nowShortTime(): String =
            SimpleDateFormat("dd MMM · HH:mm", Locale.getDefault()).format(Date())
    }
}

package com.example.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.ActivityLogEntity
import com.example.data.AppSettingsState
import com.example.data.AuditCommentEntity
import com.example.data.AuditEntity
import com.example.data.AuditRepository
import com.example.data.ChecklistItemEntity
import com.example.data.CommitteeEntity
import com.example.data.DepartmentEntity
import com.example.data.DocumentEntity
import com.example.data.DocumentReadResult
import com.example.data.DownloadProgress
import com.example.data.EvidenceEntity
import com.example.data.FindingEntity
import com.example.data.FlaggedTransactionEntity
import com.example.data.LoginEventEntity
import com.example.data.MessageEntity
import com.example.data.NoticeEntity
import com.example.data.NotificationEntity
import com.example.data.ObservationEntity
import com.example.data.PeriodicReturnEntity
import com.example.data.ReportEntity
import com.example.data.RolePermissionEntity
import com.example.data.RuleReferenceEntity
import com.example.data.SyncQueueEntity
import com.example.data.TeamEntity
import com.example.data.UserEntity
import com.example.data.WorkpaperEntity
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class OpenedDocumentState(
    val document: DocumentEntity,
    val readResult: DocumentReadResult
)

class AuditViewModel(application: Application) : AndroidViewModel(application) {

    private val repository = AuditRepository(application.applicationContext)

    val settings: StateFlow<AppSettingsState> = repository.preferences.settingsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), AppSettingsState())

    val isSystemOnline: StateFlow<Boolean> = repository.isSystemOnline
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), true)

    val isEffectivelyOffline: StateFlow<Boolean> = repository.isEffectivelyOffline
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), false)

    val isSyncing: StateFlow<Boolean> = repository.isSyncing
    val batchDownloadProgress: StateFlow<DownloadProgress?> = repository.batchDownloadProgress
    val downloadingDocIds: StateFlow<Set<String>> = repository.downloadingDocIds

    val users: StateFlow<List<UserEntity>> = repository.users
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val currentUser: StateFlow<UserEntity?> = combine(users, settings) { list, prefs ->
        val id = prefs.loggedInUserId
        if (id != null) list.find { it.id == id } else null
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)

    val departments: StateFlow<List<DepartmentEntity>> = repository.departments
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val audits: StateFlow<List<AuditEntity>> = repository.audits
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val findings: StateFlow<List<FindingEntity>> = repository.findings
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val observations: StateFlow<List<ObservationEntity>> = repository.observations
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val documents: StateFlow<List<DocumentEntity>> = repository.documents
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val ruleReferences: StateFlow<List<RuleReferenceEntity>> = repository.ruleReferences
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val reports: StateFlow<List<ReportEntity>> = repository.reports
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val notices: StateFlow<List<NoticeEntity>> = repository.notices
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val messages: StateFlow<List<MessageEntity>> = repository.messages
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val activityLogs: StateFlow<List<ActivityLogEntity>> = repository.activityLogs
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val pendingSyncQueue: StateFlow<List<SyncQueueEntity>> = repository.pendingSyncQueue
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val allSyncQueue: StateFlow<List<SyncQueueEntity>> = repository.allSyncQueue
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val pendingSyncCount: StateFlow<Int> = repository.pendingSyncCount
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    val teams: StateFlow<List<TeamEntity>> = repository.teams
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val flaggedTransactions: StateFlow<List<FlaggedTransactionEntity>> = repository.flaggedTransactions
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val committees: StateFlow<List<CommitteeEntity>> = repository.committees
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val periodicReturns: StateFlow<List<PeriodicReturnEntity>> = repository.periodicReturns
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val notifications: StateFlow<List<NotificationEntity>> = repository.notifications
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val loginEvents: StateFlow<List<LoginEventEntity>> = repository.loginEvents
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val rolePermissions: StateFlow<List<RolePermissionEntity>> = repository.rolePermissions
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    private val _isBootReady = MutableStateFlow(false)
    val isBootReady: StateFlow<Boolean> = _isBootReady.asStateFlow()

    private val _snackbarMessage = MutableStateFlow<String?>(null)
    val snackbarMessage: StateFlow<String?> = _snackbarMessage.asStateFlow()

    private val _openedDocument = MutableStateFlow<OpenedDocumentState?>(null)
    val openedDocument: StateFlow<OpenedDocumentState?> = _openedDocument.asStateFlow()

    init {
        viewModelScope.launch {
            repository.ensureSeeded()
            _isBootReady.value = true
        }

        // Auto-sync queued changes whenever device returns online
        viewModelScope.launch {
            var wasOffline = false
            repository.isEffectivelyOffline.distinctUntilChanged().collect { offline ->
                if (wasOffline && !offline) {
                    val currentSettings = repository.preferences.settingsFlow.first()
                    val pending = repository.pendingSyncCount.first()
                    if (currentSettings.autoSyncOnReconnect && pending > 0) {
                        val synced = repository.syncPendingChanges()
                        if (synced > 0) {
                            showMessage("Back online · synced $synced pending change(s)")
                        }
                    }
                }
                wasOffline = offline
            }
        }
    }

    fun showMessage(msg: String) {
        _snackbarMessage.value = msg
    }

    fun consumeSnackbar() {
        _snackbarMessage.value = null
    }

    // ---- Session & Role Switching ----

    fun signIn(userId: String) {
        viewModelScope.launch {
            repository.preferences.setLoggedInUserId(userId)
            val user = users.value.find { it.id == userId }
            if (user != null) {
                showMessage("Signed in as ${user.name} (${user.roleLabel})")
            }
        }
    }

    fun signOut() {
        viewModelScope.launch {
            repository.preferences.setLoggedInUserId(null)
        }
    }

    fun canPerform(action: String): Boolean {
        val role = currentUser.value?.role ?: return false
        if (role == "admin") return true
        val livePerm = rolePermissions.value.find { it.roleKey == role }
        if (livePerm != null) {
            return livePerm.actionsCsv.split(",").map { it.trim() }.contains(action)
        }
        return when (action) {
            "audit.create" -> role in listOf("cao", "director")
            "audit.execute" -> role in listOf("cao", "senior", "junior")
            "audit.approve" -> role in listOf("cao", "director")
            "finding.create" -> role in listOf("cao", "senior", "junior")
            "finding.respond" -> role in listOf("coordinator", "cao", "senior")
            "observation.escalate" -> role in listOf("cao", "senior", "director")
            "report.approve" -> role in listOf("cao", "director")
            else -> true
        }
    }

    // ---- Audit Detail Observers ----

    fun observeAudit(auditId: String): Flow<AuditEntity?> = repository.observeAudit(auditId)
    fun observeChecklist(auditId: String): Flow<List<ChecklistItemEntity>> = repository.observeChecklist(auditId)
    fun observeWorkpapers(auditId: String): Flow<List<WorkpaperEntity>> = repository.observeWorkpapers(auditId)
    fun observeEvidence(auditId: String): Flow<List<EvidenceEntity>> = repository.observeEvidence(auditId)
    fun observeComments(auditId: String): Flow<List<AuditCommentEntity>> = repository.observeComments(auditId)
    fun observeFindingsForAudit(auditId: String): Flow<List<FindingEntity>> = repository.observeFindingsForAudit(auditId)

    // ---- Audit Actions ----

    fun createAudit(
        title: String,
        type: String,
        department: DepartmentEntity,
        priority: String,
        leadAuditor: UserEntity,
        budgetLakh: Double
    ) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            repository.createAudit(title, type, department, priority, leadAuditor, budgetLakh, actor)
            val suffix = if (isEffectivelyOffline.value) " (saved offline)" else ""
            showMessage("Audit created$suffix")
        }
    }

    fun toggleChecklistItem(item: ChecklistItemEntity) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            repository.cycleChecklistStatus(item, actor)
        }
    }

    fun demoToggleFirstChecklist(auditId: String) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            val items = repository.observeChecklist(auditId).first()
            val target = items.firstOrNull { it.status != "Completed" } ?: items.firstOrNull()
            if (target != null) {
                repository.cycleChecklistStatus(target, actor)
                showMessage("Demo: updated checklist item '${target.item.take(36)}'")
            }
        }
    }

    fun updateAuditStatus(audit: AuditEntity, newStatus: String) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            repository.updateAuditStatus(audit, newStatus, actor)
            val suffix = if (isEffectivelyOffline.value) " (queued offline)" else ""
            showMessage("${audit.code} marked $newStatus$suffix")
        }
    }

    fun addAuditComment(auditId: String, text: String) {
        val user = currentUser.value ?: return
        if (text.isBlank()) return
        viewModelScope.launch {
            repository.addAuditComment(auditId, user, text)
            if (isEffectivelyOffline.value) {
                showMessage("Note saved offline · will sync when online")
            }
        }
    }

    // ---- Findings & Compliance ----

    fun createFinding(
        audit: AuditEntity,
        title: String,
        category: String,
        severity: String,
        amountLakh: Double,
        description: String
    ) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            repository.createFinding(audit, title, category, severity, amountLakh, description, actor)
            val suffix = if (isEffectivelyOffline.value) " (queued offline)" else ""
            showMessage("Finding raised$suffix")
        }
    }

    fun respondToFinding(finding: FindingEntity, responseText: String, newStatus: String) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            repository.respondToFinding(finding, responseText, newStatus, actor)
            val suffix = if (isEffectivelyOffline.value) " (queued offline)" else ""
            showMessage("Finding updated to $newStatus$suffix")
        }
    }

    fun sendReminderOrEscalate(observation: ObservationEntity, escalate: Boolean, remarks: String) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            repository.sendReminderOrEscalate(observation, escalate, remarks, actor)
            val verb = if (escalate) "Escalated" else "Reminder recorded"
            val suffix = if (isEffectivelyOffline.value) " (queued offline)" else ""
            showMessage("$verb$suffix")
        }
    }

    fun resolveObservation(observation: ObservationEntity, note: String) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            repository.resolveObservation(observation, note, actor)
            showMessage("Observation marked Resolved")
        }
    }

    // ---- Reports, Notices & Messages ----

    fun advanceReportStatus(report: ReportEntity) {
        val actor = currentUser.value?.name ?: "Audit Director"
        viewModelScope.launch {
            repository.advanceReportStatus(report, actor)
            showMessage("Report workflow updated")
        }
    }

    fun markNoticeRead(noticeId: String) {
        viewModelScope.launch {
            repository.markNoticeRead(noticeId)
        }
    }

    fun sendMessage(threadId: String, subject: String, recipientsSummary: String, body: String) {
        val user = currentUser.value ?: return
        if (body.isBlank()) return
        viewModelScope.launch {
            repository.sendMessage(threadId, subject, recipientsSummary, body, user)
            if (isEffectivelyOffline.value) {
                showMessage("Reply saved offline · queued for sync")
            }
        }
    }

    // ---- Offline Sync Controls ----

    fun setManualOfflineMode(enabled: Boolean) {
        viewModelScope.launch {
            repository.preferences.setManualOfflineMode(enabled)
            if (enabled) {
                showMessage("Offline Mode ON · viewing local database & downloaded docs")
            } else {
                showMessage("Online Mode ON")
            }
        }
    }

    fun setAutoSyncOnReconnect(enabled: Boolean) {
        viewModelScope.launch {
            repository.preferences.setAutoSyncOnReconnect(enabled)
        }
    }

    fun setDarkThemeMode(mode: String) {
        viewModelScope.launch {
            repository.preferences.setDarkThemeMode(mode)
        }
    }

    fun toggleLightDarkTheme(isCurrentlyDark: Boolean) {
        val next = if (isCurrentlyDark) "LIGHT" else "DARK"
        setDarkThemeMode(next)
        showMessage(if (next == "DARK") "Switched to Dark theme" else "Switched to Light theme")
    }

    fun triggerManualSync() {
        viewModelScope.launch {
            if (isEffectivelyOffline.value) {
                showMessage("Cannot sync while offline. Turn off Offline Mode or reconnect.")
                return@launch
            }
            val synced = repository.syncPendingChanges()
            if (synced > 0) {
                showMessage("Synced $synced pending change(s) successfully")
            } else {
                showMessage("Workspace is already up to date")
            }
        }
    }

    // ---- Offline Documents Controls ----

    fun setOfflineDocsEnabled(enabled: Boolean) {
        val actor = currentUser.value?.name ?: "User"
        viewModelScope.launch {
            repository.preferences.setOfflineDocsEnabled(enabled)
            if (enabled) {
                if (!isEffectivelyOffline.value) {
                    val policy = settings.value.offlineDocsCategoryPolicy
                    val count = repository.downloadDocumentsByPolicy(policy, actor)
                    if (count > 0) {
                        showMessage("Offline docs enabled · downloaded $count document(s)")
                    } else {
                        showMessage("Offline docs enabled · matching files already cached")
                    }
                } else {
                    showMessage("Offline docs enabled · files will download once back online")
                }
            } else {
                showMessage("Automatic offline document downloads turned off")
            }
        }
    }

    fun setOfflineDocsWifiOnly(enabled: Boolean) {
        viewModelScope.launch {
            repository.preferences.setOfflineDocsWifiOnly(enabled)
        }
    }

    fun setOfflineDocsCategoryPolicy(policy: String) {
        viewModelScope.launch {
            repository.preferences.setOfflineDocsCategoryPolicy(policy)
        }
    }

    fun downloadSingleDocument(doc: DocumentEntity) {
        val actor = currentUser.value?.name ?: "User"
        viewModelScope.launch {
            if (isEffectivelyOffline.value) {
                showMessage("Connect online to download '${doc.name}' for offline access")
                return@launch
            }
            val ok = repository.downloadDocumentForOffline(doc, actor)
            if (ok) {
                showMessage("Saved offline: ${doc.name}")
                // Refresh opened viewer if this doc is open
                if (_openedDocument.value?.document?.id == doc.id) {
                    val refreshed = documents.value.find { it.id == doc.id } ?: doc.copy(isDownloadedOffline = true)
                    openDocument(refreshed)
                }
            }
        }
    }

    fun removeOfflineDocument(doc: DocumentEntity) {
        viewModelScope.launch {
            repository.removeOfflineDocument(doc)
            showMessage("Removed offline copy of ${doc.name}")
            if (_openedDocument.value?.document?.id == doc.id) {
                val refreshed = doc.copy(isDownloadedOffline = false, localFilePath = null, localSizeBytes = 0L)
                openDocument(refreshed)
            }
        }
    }

    fun downloadAllDocumentsNow() {
        val actor = currentUser.value?.name ?: "User"
        viewModelScope.launch {
            if (isEffectivelyOffline.value) {
                showMessage("Go online first to download documents for offline access")
                return@launch
            }
            val count = repository.downloadDocumentsByPolicy("ALL", actor)
            if (count > 0) {
                showMessage("Downloaded $count document(s) for offline access")
            } else {
                showMessage("All documents are already available offline")
            }
        }
    }

    fun clearAllOfflineDocuments() {
        val actor = currentUser.value?.name ?: "User"
        viewModelScope.launch {
            repository.clearAllOfflineDocuments(actor)
            showMessage("Cleared all offline document downloads")
        }
    }

    fun openDocument(doc: DocumentEntity) {
        viewModelScope.launch {
            val result = repository.readDocument(doc)
            _openedDocument.value = OpenedDocumentState(doc, result)
        }
    }

    fun closeDocumentViewer() {
        _openedDocument.value = null
    }

    fun addDocument(
        name: String,
        category: String,
        fileKind: String,
        department: DepartmentEntity?,
        description: String,
        tags: String,
        content: String,
        saveOffline: Boolean
    ) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            repository.addNewDocument(
                name = name,
                category = category,
                fileKind = fileKind,
                department = department,
                description = description,
                tags = tags,
                content = content,
                downloadImmediately = saveOffline || settings.value.offlineDocsEnabled,
                actorName = actor
            )
            showMessage("Document added to repository")
        }
    }

    // ---- Extended AMS Module Actions ----

    fun addWorkpaper(auditId: String, refCode: String, title: String, remarks: String) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            repository.addWorkpaper(auditId, refCode, title, remarks, actor)
            val suffix = if (isEffectivelyOffline.value) " (saved offline)" else ""
            showMessage("Workpaper added$suffix")
        }
    }

    fun addAuditEvidence(auditId: String, name: String, description: String) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            repository.addAuditEvidence(auditId, name, description, actor)
            val suffix = if (isEffectivelyOffline.value) " (cached offline)" else ""
            showMessage("Evidence logged$suffix")
        }
    }

    fun generateReport(audit: AuditEntity, templateName: String, summary: String) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            repository.generateReport(audit, templateName, summary, actor)
            val suffix = if (isEffectivelyOffline.value) " (queued offline)" else ""
            showMessage("Draft report generated$suffix")
        }
    }

    fun toggleTeamStatus(team: TeamEntity) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            repository.toggleTeamStatus(team, actor)
            showMessage("${team.name} status updated")
        }
    }

    fun createTeam(
        name: String,
        leadName: String,
        membersSummary: String,
        memberCount: Int,
        specialisation: String,
        description: String
    ) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            repository.createTeam(name, leadName, membersSummary, memberCount, specialisation, description, actor)
            val suffix = if (isEffectivelyOffline.value) " (queued offline)" else ""
            showMessage("Team '$name' created$suffix")
        }
    }

    fun reviewFlaggedTransaction(txn: FlaggedTransactionEntity, accept: Boolean, note: String) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            repository.reviewFlaggedTransaction(txn, accept, note, actor)
            val label = if (accept) "Anomaly accepted for audit action" else "Marked as false positive"
            val suffix = if (isEffectivelyOffline.value) " (queued offline)" else ""
            showMessage("$label$suffix")
        }
    }

    fun recordCommitteeProceedings(committee: CommitteeEntity, nextPhase: String, minutesText: String) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            repository.recordCommitteeProceedings(committee, nextPhase, minutesText, actor)
            val suffix = if (isEffectivelyOffline.value) " (queued offline)" else ""
            showMessage("Committee updated → $nextPhase$suffix")
        }
    }

    fun createCommittee(
        name: String,
        kind: String,
        departmentName: String,
        chairName: String,
        secretaryName: String,
        cadence: String
    ) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            repository.createCommittee(name, kind, departmentName, chairName, secretaryName, cadence, actor)
            val suffix = if (isEffectivelyOffline.value) " (queued offline)" else ""
            showMessage("Committee constituted$suffix")
        }
    }

    fun advancePeriodicReturn(ret: PeriodicReturnEntity, nextStatus: String, narrative: String) {
        val actor = currentUser.value?.name ?: "Audit Officer"
        viewModelScope.launch {
            repository.advancePeriodicReturn(ret, nextStatus, narrative, actor)
            val suffix = if (isEffectivelyOffline.value) " (queued offline)" else ""
            showMessage("${ret.departmentName} return → $nextStatus$suffix")
        }
    }

    fun markNotificationRead(id: String) {
        viewModelScope.launch {
            repository.markNotificationRead(id)
        }
    }

    fun markAllNotificationsRead() {
        viewModelScope.launch {
            repository.markAllNotificationsRead()
            showMessage("All notifications marked read")
        }
    }

    fun toggleRolePermission(rolePerm: RolePermissionEntity, actionKey: String) {
        val actor = currentUser.value?.name ?: "System Administrator"
        viewModelScope.launch {
            repository.toggleRolePermission(rolePerm, actionKey, actor)
            val suffix = if (isEffectivelyOffline.value) " (queued offline)" else ""
            showMessage("Updated ${rolePerm.roleLabel} permissions$suffix")
        }
    }

    fun resetWorkspace() {
        viewModelScope.launch {
            repository.resetAndReseedWorkspace()
            showMessage("Workspace restored to original seed data")
        }
    }
}

package com.example.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import kotlinx.coroutines.flow.Flow

@Dao
interface AuditDao {
    // Users
    @Query("SELECT * FROM users ORDER BY id ASC")
    fun observeUsers(): Flow<List<UserEntity>>

    @Query("SELECT COUNT(*) FROM users")
    suspend fun getUserCount(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertUsers(users: List<UserEntity>)

    // Departments
    @Query("SELECT * FROM departments ORDER BY riskScore DESC")
    fun observeDepartments(): Flow<List<DepartmentEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertDepartments(departments: List<DepartmentEntity>)

    // Audits
    @Query("SELECT * FROM audits ORDER BY updatedAt DESC")
    fun observeAudits(): Flow<List<AuditEntity>>

    @Query("SELECT * FROM audits WHERE id = :auditId LIMIT 1")
    fun observeAudit(auditId: String): Flow<AuditEntity?>

    @Query("SELECT * FROM audits WHERE id = :auditId LIMIT 1")
    suspend fun getAuditById(auditId: String): AuditEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAudits(audits: List<AuditEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAudit(audit: AuditEntity)

    @Query("UPDATE audits SET syncState = 'SYNCED' WHERE syncState = 'PENDING'")
    suspend fun markAllAuditsSynced()

    // Checklist
    @Query("SELECT * FROM checklist_items WHERE auditId = :auditId ORDER BY id ASC")
    fun observeChecklist(auditId: String): Flow<List<ChecklistItemEntity>>

    @Query("SELECT * FROM checklist_items WHERE auditId = :auditId")
    suspend fun getChecklistForAudit(auditId: String): List<ChecklistItemEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertChecklistItems(items: List<ChecklistItemEntity>)

    @Update
    suspend fun updateChecklistItem(item: ChecklistItemEntity)

    @Query("UPDATE checklist_items SET syncState = 'SYNCED' WHERE syncState = 'PENDING'")
    suspend fun markAllChecklistSynced()

    // Workpapers
    @Query("SELECT * FROM workpapers WHERE auditId = :auditId ORDER BY refCode ASC")
    fun observeWorkpapers(auditId: String): Flow<List<WorkpaperEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertWorkpapers(items: List<WorkpaperEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertWorkpaper(item: WorkpaperEntity)

    // Evidence
    @Query("SELECT * FROM evidence_items WHERE auditId = :auditId ORDER BY id ASC")
    fun observeEvidence(auditId: String): Flow<List<EvidenceEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertEvidence(items: List<EvidenceEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertEvidenceItem(item: EvidenceEntity)

    // Comments
    @Query("SELECT * FROM audit_comments WHERE auditId = :auditId ORDER BY id ASC")
    fun observeComments(auditId: String): Flow<List<AuditCommentEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertComments(items: List<AuditCommentEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertComment(comment: AuditCommentEntity)

    @Query("UPDATE audit_comments SET syncState = 'SYNCED' WHERE syncState = 'PENDING'")
    suspend fun markAllCommentsSynced()

    // Findings
    @Query("SELECT * FROM findings ORDER BY id ASC")
    fun observeFindings(): Flow<List<FindingEntity>>

    @Query("SELECT * FROM findings WHERE auditId = :auditId ORDER BY id ASC")
    fun observeFindingsForAudit(auditId: String): Flow<List<FindingEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertFindings(findings: List<FindingEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertFinding(finding: FindingEntity)

    @Query("UPDATE findings SET syncState = 'SYNCED' WHERE syncState = 'PENDING'")
    suspend fun markAllFindingsSynced()

    // Observations / Compliance
    @Query("SELECT * FROM observations ORDER BY escalationLevel DESC, id ASC")
    fun observeObservations(): Flow<List<ObservationEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertObservations(observations: List<ObservationEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertObservation(observation: ObservationEntity)

    @Query("UPDATE observations SET syncState = 'SYNCED' WHERE syncState = 'PENDING'")
    suspend fun markAllObservationsSynced()

    // Documents
    @Query("SELECT * FROM documents ORDER BY isDownloadedOffline DESC, name ASC")
    fun observeDocuments(): Flow<List<DocumentEntity>>

    @Query("SELECT * FROM documents")
    suspend fun getAllDocuments(): List<DocumentEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertDocuments(documents: List<DocumentEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertDocument(document: DocumentEntity)

    @Query(
        "UPDATE documents SET isDownloadedOffline = :downloaded, localFilePath = :path, " +
            "downloadedAt = :downloadedAt, localSizeBytes = :localSize WHERE id = :docId"
    )
    suspend fun updateDocumentOfflineState(
        docId: String,
        downloaded: Boolean,
        path: String?,
        downloadedAt: Long?,
        localSize: Long
    )

    @Query("UPDATE documents SET isDownloadedOffline = 0, localFilePath = NULL, downloadedAt = NULL, localSizeBytes = 0")
    suspend fun clearAllDocumentOfflineStates()

    // Rules
    @Query("SELECT * FROM rule_references ORDER BY status ASC, effectiveFrom DESC")
    fun observeRuleReferences(): Flow<List<RuleReferenceEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertRuleReferences(rules: List<RuleReferenceEntity>)

    // Reports
    @Query("SELECT * FROM reports ORDER BY id ASC")
    fun observeReports(): Flow<List<ReportEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertReports(reports: List<ReportEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertReport(report: ReportEntity)

    @Query("UPDATE reports SET syncState = 'SYNCED' WHERE syncState = 'PENDING'")
    suspend fun markAllReportsSynced()

    // Notices
    @Query("SELECT * FROM notices ORDER BY isRead ASC, issuedAt DESC")
    fun observeNotices(): Flow<List<NoticeEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertNotices(notices: List<NoticeEntity>)

    @Query("UPDATE notices SET isRead = 1 WHERE id = :noticeId")
    suspend fun markNoticeRead(noticeId: String)

    // Messages
    @Query("SELECT * FROM messages ORDER BY id ASC")
    fun observeMessages(): Flow<List<MessageEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertMessages(messages: List<MessageEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertMessage(message: MessageEntity)

    @Query("UPDATE messages SET syncState = 'SYNCED' WHERE syncState = 'PENDING'")
    suspend fun markAllMessagesSynced()

    // Activity Log
    @Query("SELECT * FROM activity_logs ORDER BY id DESC LIMIT 120")
    fun observeActivityLogs(): Flow<List<ActivityLogEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertActivityLogs(logs: List<ActivityLogEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertActivityLog(log: ActivityLogEntity)

    // Sync Queue
    @Query("SELECT * FROM sync_queue WHERE status = 'PENDING' ORDER BY createdAt DESC")
    fun observePendingSyncQueue(): Flow<List<SyncQueueEntity>>

    @Query("SELECT * FROM sync_queue ORDER BY createdAt DESC LIMIT 50")
    fun observeAllSyncQueue(): Flow<List<SyncQueueEntity>>

    @Query("SELECT COUNT(*) FROM sync_queue WHERE status = 'PENDING'")
    fun observePendingSyncCount(): Flow<Int>

    @Query("SELECT * FROM sync_queue WHERE status = 'PENDING'")
    suspend fun getPendingSyncItems(): List<SyncQueueEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun enqueueSync(item: SyncQueueEntity)

    @Query("UPDATE sync_queue SET status = 'SYNCED' WHERE status = 'PENDING'")
    suspend fun markSyncQueueComplete()

    // Teams
    @Query("SELECT * FROM teams ORDER BY status ASC, name ASC")
    fun observeTeams(): Flow<List<TeamEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTeams(teams: List<TeamEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertTeam(team: TeamEntity)

    @Query("UPDATE teams SET syncState = 'SYNCED' WHERE syncState = 'PENDING'")
    suspend fun markAllTeamsSynced()

    // Flagged Transactions
    @Query("SELECT * FROM flagged_transactions ORDER BY riskScore DESC, id ASC")
    fun observeFlaggedTransactions(): Flow<List<FlaggedTransactionEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertFlaggedTransactions(items: List<FlaggedTransactionEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertFlaggedTransaction(item: FlaggedTransactionEntity)

    @Query("UPDATE flagged_transactions SET syncState = 'SYNCED' WHERE syncState = 'PENDING'")
    suspend fun markAllTransactionsSynced()

    // Committees
    @Query("SELECT * FROM committees ORDER BY id ASC")
    fun observeCommittees(): Flow<List<CommitteeEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertCommittees(items: List<CommitteeEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertCommittee(item: CommitteeEntity)

    @Query("UPDATE committees SET syncState = 'SYNCED' WHERE syncState = 'PENDING'")
    suspend fun markAllCommitteesSynced()

    // Periodic Returns
    @Query("SELECT * FROM periodic_returns ORDER BY id ASC")
    fun observePeriodicReturns(): Flow<List<PeriodicReturnEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertPeriodicReturns(items: List<PeriodicReturnEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertPeriodicReturn(item: PeriodicReturnEntity)

    @Query("UPDATE periodic_returns SET syncState = 'SYNCED' WHERE syncState = 'PENDING'")
    suspend fun markAllReturnsSynced()

    // Notifications
    @Query("SELECT * FROM notifications ORDER BY isRead ASC, id ASC")
    fun observeNotifications(): Flow<List<NotificationEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertNotifications(items: List<NotificationEntity>)

    @Query("UPDATE notifications SET isRead = 1 WHERE id = :id")
    suspend fun markNotificationRead(id: String)

    @Query("UPDATE notifications SET isRead = 1")
    suspend fun markAllNotificationsRead()

    // Login Events
    @Query("SELECT * FROM login_events ORDER BY id ASC")
    fun observeLoginEvents(): Flow<List<LoginEventEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertLoginEvents(items: List<LoginEventEntity>)

    // Role Permissions
    @Query("SELECT * FROM role_permissions ORDER BY roleKey ASC")
    fun observeRolePermissions(): Flow<List<RolePermissionEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertRolePermissions(items: List<RolePermissionEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertRolePermission(item: RolePermissionEntity)

    @Query("UPDATE role_permissions SET syncState = 'SYNCED' WHERE syncState = 'PENDING'")
    suspend fun markAllRolePermissionsSynced()

    // Full reset helper
    @Query("DELETE FROM users") suspend fun clearUsers()
    @Query("DELETE FROM departments") suspend fun clearDepartments()
    @Query("DELETE FROM audits") suspend fun clearAudits()
    @Query("DELETE FROM checklist_items") suspend fun clearChecklist()
    @Query("DELETE FROM workpapers") suspend fun clearWorkpapers()
    @Query("DELETE FROM evidence_items") suspend fun clearEvidence()
    @Query("DELETE FROM audit_comments") suspend fun clearComments()
    @Query("DELETE FROM findings") suspend fun clearFindings()
    @Query("DELETE FROM observations") suspend fun clearObservations()
    @Query("DELETE FROM documents") suspend fun clearDocuments()
    @Query("DELETE FROM rule_references") suspend fun clearRules()
    @Query("DELETE FROM reports") suspend fun clearReports()
    @Query("DELETE FROM notices") suspend fun clearNotices()
    @Query("DELETE FROM messages") suspend fun clearMessages()
    @Query("DELETE FROM activity_logs") suspend fun clearActivityLogs()
    @Query("DELETE FROM sync_queue") suspend fun clearSyncQueue()
    @Query("DELETE FROM teams") suspend fun clearTeams()
    @Query("DELETE FROM flagged_transactions") suspend fun clearFlaggedTransactions()
    @Query("DELETE FROM committees") suspend fun clearCommittees()
    @Query("DELETE FROM periodic_returns") suspend fun clearPeriodicReturns()
    @Query("DELETE FROM notifications") suspend fun clearNotifications()
    @Query("DELETE FROM login_events") suspend fun clearLoginEvents()
    @Query("DELETE FROM role_permissions") suspend fun clearRolePermissions()
}

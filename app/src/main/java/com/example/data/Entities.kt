package com.example.data

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "users")
data class UserEntity(
    @PrimaryKey val id: String,
    val name: String,
    val email: String,
    val role: String, // admin, director, cao, senior, junior, coordinator
    val roleLabel: String,
    val designation: String,
    val departmentId: String?,
    val district: String,
    val avatarColorHex: Long,
    val status: String = "Active"
)

@Entity(tableName = "departments")
data class DepartmentEntity(
    @PrimaryKey val id: String,
    val code: String,
    val name: String,
    val headName: String,
    val headDesignation: String,
    val annualBudgetCrore: Double,
    val employeeCount: Int,
    val unitsSummary: String,
    val riskScore: Int
)

@Entity(tableName = "audits")
data class AuditEntity(
    @PrimaryKey val id: String,
    val code: String,
    val title: String,
    val type: String, // Financial, Performance, Compliance, IT, Forensic
    val departmentId: String,
    val departmentName: String,
    val fiscalYear: String,
    val status: String, // Planned, Scheduled, In Progress, Under Review, Completed, Closed
    val priority: String, // Critical, High, Medium, Low
    val startDate: String,
    val endDate: String,
    val auditPeriod: String,
    val leadAuditorId: String?,
    val leadAuditorName: String,
    val teamSummary: String,
    val allocatedBudgetLakh: Double,
    val estimatedDays: Int,
    val objectives: String,
    val scope: String,
    val riskScore: Int,
    val progress: Int,
    val syncState: String = "SYNCED", // SYNCED, PENDING
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "checklist_items")
data class ChecklistItemEntity(
    @PrimaryKey val id: String,
    val auditId: String,
    val category: String,
    val item: String,
    val status: String, // Pending, In Progress, Completed, N/A
    val notes: String = "",
    val completedBy: String? = null,
    val completedAt: String? = null,
    val syncState: String = "SYNCED"
)

@Entity(tableName = "workpapers")
data class WorkpaperEntity(
    @PrimaryKey val id: String,
    val auditId: String,
    val refCode: String,
    val title: String,
    val preparedBy: String,
    val status: String, // Draft, Submitted, Reviewed, Approved
    val reviewedBy: String?,
    val date: String,
    val remarks: String
)

@Entity(tableName = "evidence_items")
data class EvidenceEntity(
    @PrimaryKey val id: String,
    val auditId: String,
    val name: String,
    val uploadedBy: String,
    val uploadedAt: String,
    val description: String,
    val sizeBytes: Long,
    val isCachedOffline: Boolean = true
)

@Entity(tableName = "audit_comments")
data class AuditCommentEntity(
    @PrimaryKey val id: String,
    val auditId: String,
    val userId: String,
    val userName: String,
    val text: String,
    val timestamp: String,
    val syncState: String = "SYNCED"
)

@Entity(tableName = "findings")
data class FindingEntity(
    @PrimaryKey val id: String,
    val auditId: String,
    val auditCode: String,
    val departmentId: String,
    val departmentName: String,
    val title: String,
    val category: String,
    val severity: String, // Critical, High, Medium, Low
    val status: String, // Open, Action Planned, Under Review, Resolved, Closed
    val amountLakh: Double,
    val description: String,
    val raisedByName: String,
    val raisedDate: String,
    val dueDate: String,
    val responsesSummary: String,
    val syncState: String = "SYNCED"
)

@Entity(tableName = "observations")
data class ObservationEntity(
    @PrimaryKey val id: String,
    val findingId: String?,
    val auditId: String,
    val departmentId: String,
    val departmentName: String,
    val title: String,
    val requirement: String,
    val complianceStatus: String, // Non-Compliant, Partially Compliant, Compliant, Pending
    val status: String, // Open, In Progress, Escalated, Resolved
    val dueDate: String,
    val escalationLevel: Int,
    val escalatedTo: String?,
    val escalationRemarks: String,
    val remindersSent: Int,
    val resolutionNote: String,
    val syncState: String = "SYNCED"
)

@Entity(tableName = "documents")
data class DocumentEntity(
    @PrimaryKey val id: String,
    val name: String,
    val category: String, // Guideline, Policy, Template, Report, Circular
    val fileKind: String, // pdf, excel, word, image, text
    val departmentId: String?,
    val departmentName: String,
    val ownerName: String,
    val tags: String,
    val versionCount: Int,
    val sizeBytes: Long,
    val uploadedAt: String,
    val description: String,
    val sharedSummary: String,
    val isDownloadedOffline: Boolean = false,
    val localFilePath: String? = null,
    val downloadedAt: Long? = null,
    val localSizeBytes: Long = 0L,
    val contentBody: String
)

@Entity(tableName = "rule_references")
data class RuleReferenceEntity(
    @PrimaryKey val id: String,
    val number: String,
    val title: String,
    val titleHi: String,
    val issuer: String,
    val kind: String,
    val category: String,
    val effectiveFrom: String,
    val effectiveTo: String,
    val status: String, // Current, Superseded
    val version: Int,
    val summary: String
)

@Entity(tableName = "reports")
data class ReportEntity(
    @PrimaryKey val id: String,
    val title: String,
    val templateName: String,
    val auditId: String,
    val departmentName: String,
    val status: String, // Draft, In Review, Approved, Final
    val generatedByName: String,
    val generatedAt: String,
    val approvedBy: String?,
    val version: Int,
    val summary: String,
    val syncState: String = "SYNCED"
)

@Entity(tableName = "notices")
data class NoticeEntity(
    @PrimaryKey val id: String,
    val referenceNo: String,
    val title: String,
    val body: String,
    val category: String,
    val issuedBy: String,
    val issuedAt: String,
    val targetRoles: String,
    val isRead: Boolean = false
)

@Entity(tableName = "messages")
data class MessageEntity(
    @PrimaryKey val id: String,
    val threadId: String,
    val subject: String,
    val senderId: String,
    val senderName: String,
    val recipientsSummary: String,
    val body: String,
    val timestamp: String,
    val syncState: String = "SYNCED"
)

@Entity(tableName = "activity_logs")
data class ActivityLogEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val userName: String,
    val action: String,
    val entityType: String,
    val entityId: String,
    val details: String,
    val timestamp: String
)

@Entity(tableName = "sync_queue")
data class SyncQueueEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val entityType: String,
    val entityId: String,
    val operation: String,
    val summary: String,
    val createdAt: Long = System.currentTimeMillis(),
    val status: String = "PENDING" // PENDING, SYNCED
)

// ---- Extended AMS Domain Entities ----

@Entity(tableName = "teams")
data class TeamEntity(
    @PrimaryKey val id: String,
    val name: String,
    val leadName: String,
    val membersSummary: String,
    val memberCount: Int,
    val specialisation: String,
    val status: String, // Active, Inactive
    val description: String,
    val syncState: String = "SYNCED"
)

@Entity(tableName = "flagged_transactions")
data class FlaggedTransactionEntity(
    @PrimaryKey val id: String,
    val refNo: String,
    val departmentId: String,
    val departmentName: String,
    val vendor: String,
    val description: String,
    val amountLakh: Double,
    val mode: String, // PFMS, RTGS, NEFT
    val date: String,
    val riskScore: Int,
    val anomalyReason: String,
    val reviewStatus: String, // Pending review, Accepted, Rejected - false positive
    val reviewedBy: String? = null,
    val reviewNote: String = "",
    val syncState: String = "SYNCED"
)

@Entity(tableName = "committees")
data class CommitteeEntity(
    @PrimaryKey val id: String,
    val name: String,
    val kind: String, // Ordinary, Serious Irregularities, State Oversight
    val departmentName: String,
    val orderRef: String,
    val cadence: String,
    val quorum: Int,
    val chairName: String,
    val secretaryName: String,
    val memberCount: Int,
    val nextMeetingDate: String,
    val nextMeetingVenue: String,
    val meetingPhase: String, // Scheduled, Agenda Circulated, Minutes Confirmed
    val policyReady: Boolean,
    val latestMinutes: String,
    val syncState: String = "SYNCED"
)

@Entity(tableName = "periodic_returns")
data class PeriodicReturnEntity(
    @PrimaryKey val id: String,
    val periodLabel: String,
    val fiscalYear: String,
    val departmentId: String,
    val departmentName: String,
    val status: String, // Draft, Submitted, Accepted, Returned
    val ownerName: String,
    val dueDate: String,
    val issuedParas: Int,
    val disposedParas: Int,
    val outstandingParas: Int,
    val recoveryBalanceLakh: Double,
    val narrative: String,
    val syncState: String = "SYNCED"
)

@Entity(tableName = "notifications")
data class NotificationEntity(
    @PrimaryKey val id: String,
    val type: String, // Deadline, Finding, Review, Escalation, Report, Compliance, System
    val title: String,
    val body: String,
    val timestamp: String,
    val isRead: Boolean = false,
    val targetModule: String, // audits, findings, compliance, reports, settings, analytics
    val targetId: String? = null
)

@Entity(tableName = "login_events")
data class LoginEventEntity(
    @PrimaryKey val id: String,
    val userName: String,
    val roleLabel: String,
    val device: String,
    val os: String,
    val ip: String,
    val via: String,
    val status: String, // Success, Failed
    val timestamp: String
)

@Entity(tableName = "role_permissions")
data class RolePermissionEntity(
    @PrimaryKey val roleKey: String,
    val roleLabel: String,
    val description: String,
    val actionsCsv: String,
    val syncState: String = "SYNCED"
)

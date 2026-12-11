package com.example.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [
        UserEntity::class,
        DepartmentEntity::class,
        AuditEntity::class,
        ChecklistItemEntity::class,
        WorkpaperEntity::class,
        EvidenceEntity::class,
        AuditCommentEntity::class,
        FindingEntity::class,
        ObservationEntity::class,
        DocumentEntity::class,
        RuleReferenceEntity::class,
        ReportEntity::class,
        NoticeEntity::class,
        MessageEntity::class,
        ActivityLogEntity::class,
        SyncQueueEntity::class,
        TeamEntity::class,
        FlaggedTransactionEntity::class,
        CommitteeEntity::class,
        PeriodicReturnEntity::class,
        NotificationEntity::class,
        LoginEventEntity::class,
        RolePermissionEntity::class
    ],
    version = 2,
    exportSchema = false
)
abstract class AuditDatabase : RoomDatabase() {
    abstract fun auditDao(): AuditDao

    companion object {
        @Volatile
        private var INSTANCE: AuditDatabase? = null

        fun getInstance(context: Context): AuditDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    AuditDatabase::class.java,
                    "audit_manager_offline.db"
                )
                    .fallbackToDestructiveMigration(dropAllTables = true)
                    .build()
                    .also { INSTANCE = it }
            }
        }
    }
}

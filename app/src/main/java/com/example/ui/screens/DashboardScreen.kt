package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Assignment
import androidx.compose.material.icons.automirrored.rounded.Chat
import androidx.compose.material.icons.automirrored.rounded.MenuBook
import androidx.compose.material.icons.rounded.AccountBalance
import androidx.compose.material.icons.rounded.Analytics
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Campaign
import androidx.compose.material.icons.rounded.CloudDone
import androidx.compose.material.icons.rounded.CloudOff
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.DownloadForOffline
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Gavel
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.Inbox
import androidx.compose.material.icons.rounded.PlayCircle
import androidx.compose.material.icons.rounded.QueryStats
import androidx.compose.material.icons.rounded.ReceiptLong
import androidx.compose.material.icons.rounded.ReportProblem
import androidx.compose.material.icons.rounded.Security
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Sync
import androidx.compose.material.icons.rounded.TaskAlt
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.AuditEntity
import com.example.data.CommitteeEntity
import com.example.data.DepartmentEntity
import com.example.data.DocumentEntity
import com.example.data.FindingEntity
import com.example.data.FlaggedTransactionEntity
import com.example.data.NoticeEntity
import com.example.data.NotificationEntity
import com.example.data.ObservationEntity
import com.example.data.PeriodicReturnEntity
import com.example.data.UserEntity
import com.example.ui.components.AuditCard
import com.example.ui.components.AuditProgressBar
import com.example.ui.components.CircularGaugeRing
import com.example.ui.components.CodePill
import com.example.ui.components.FormatUtils
import com.example.ui.components.PastelFeatureStatCard
import com.example.ui.components.PastelStatCard
import com.example.ui.components.PastelTone
import com.example.ui.components.QuickActionPillCard
import com.example.ui.components.SectionHeader
import com.example.ui.components.StatusBadge
import com.example.ui.components.auditCardShadow
import com.example.ui.components.demoHighlight
import com.example.ui.components.isDarkSurface
import com.example.ui.theme.AuditStatusColors
import com.example.ui.theme.MonoCodeStyle
import com.example.ui.theme.Thistle600
import com.example.ui.theme.Thistle800
import com.example.ui.theme.Thistle900

@Composable
fun DashboardScreen(
    currentUser: UserEntity,
    audits: List<AuditEntity>,
    findings: List<FindingEntity>,
    observations: List<ObservationEntity>,
    documents: List<DocumentEntity>,
    departments: List<DepartmentEntity>,
    notices: List<NoticeEntity>,
    flaggedTransactions: List<FlaggedTransactionEntity>,
    notifications: List<NotificationEntity>,
    committees: List<CommitteeEntity>,
    periodicReturns: List<PeriodicReturnEntity>,
    isOffline: Boolean,
    pendingSyncCount: Int,
    lastSyncTimestamp: Long,
    onSyncNow: () -> Unit,
    onOpenAudits: () -> Unit,
    onOpenAuditDetail: (String) -> Unit,
    onOpenFindings: () -> Unit,
    onOpenDocs: () -> Unit,
    onOpenOfflineSettings: () -> Unit,
    onOpenSubModule: (String) -> Unit
) {
    val activeAudits = remember(audits) { audits.filter { it.status in listOf("In Progress", "Under Review") } }
    val avgProgress = remember(audits) {
        if (audits.isEmpty()) 0 else audits.map { it.progress }.average().toInt()
    }
    val criticalFindings = remember(findings) {
        findings.filter { it.severity == "Critical" && it.status !in listOf("Resolved", "Closed") }
    }
    val openFindings = remember(findings) {
        findings.filter { it.status !in listOf("Resolved", "Closed") }
    }
    val totalExposureLakh = remember(openFindings) { openFindings.sumOf { it.amountLakh } }
    val escalatedObs = remember(observations) { observations.filter { it.status == "Escalated" } }
    val resolvedObsRatio = remember(observations) {
        if (observations.isEmpty()) 0f
        else observations.count { it.status == "Resolved" }.toFloat() / observations.size
    }
    val offlineReadyDocs = remember(documents) { documents.count { it.isDownloadedOffline } }
    val offlineDocsRatio = remember(documents, offlineReadyDocs) {
        if (documents.isEmpty()) 0f else offlineReadyDocs.toFloat() / documents.size
    }
    val pendingAnomalies = remember(flaggedTransactions) {
        flaggedTransactions.filter { it.reviewStatus == "Pending review" }
    }
    val pendingAnomalyLakh = remember(pendingAnomalies) { pendingAnomalies.sumOf { it.amountLakh } }
    val unreadNotifs = remember(notifications) { notifications.count { !it.isRead } }
    val unreadNotices = remember(notices) { notices.count { !it.isRead } }
    val pendingReturnsCount = remember(periodicReturns) {
        periodicReturns.count { it.status in listOf("Draft", "Returned") }
    }

    val dark = isDarkSurface()

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        // Executive Hero Banner
        item {
            Box(
                modifier = Modifier
                    .padding(horizontal = 16.dp)
                    .fillMaxWidth()
                    .auditCardShadow(
                        elevation = 10.dp,
                        shape = RoundedCornerShape(22.dp),
                        shadowTint = if (dark) Color.Black else Thistle800
                    )
                    .clip(RoundedCornerShape(22.dp))
                    .background(
                        Brush.linearGradient(
                            if (dark) listOf(Thistle800, Thistle900)
                            else listOf(Thistle600, Thistle800)
                        )
                    )
                    .padding(18.dp)
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Top
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Namaste, ${currentUser.name.substringBefore(" ")}",
                                style = MaterialTheme.typography.headlineSmall,
                                color = Color.White,
                                fontWeight = FontWeight.Bold
                            )
                            Spacer(Modifier.height(2.dp))
                            Text(
                                text = "${currentUser.roleLabel} · FY 2026-27",
                                style = MaterialTheme.typography.bodySmall,
                                color = Color(0xFFE4D6EE)
                            )
                        }
                        Surface(
                            shape = RoundedCornerShape(999.dp),
                            color = if (isOffline) AuditStatusColors.OfflineAccent.copy(alpha = 0.25f)
                            else AuditStatusColors.Success.copy(alpha = 0.25f)
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(5.dp)
                            ) {
                                Icon(
                                    imageVector = if (isOffline) Icons.Rounded.CloudOff else Icons.Rounded.CloudDone,
                                    contentDescription = null,
                                    tint = if (isOffline) Color(0xFFFDE68A) else Color(0xFF6EE7B7),
                                    modifier = Modifier.size(14.dp)
                                )
                                Text(
                                    text = if (isOffline) "Offline Cache" else "Synced ${FormatUtils.formatTimestamp(lastSyncTimestamp)}",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = Color.White
                                )
                            }
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Button(
                            onClick = onSyncNow,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = Color.White.copy(alpha = 0.18f),
                                contentColor = Color.White
                            ),
                            shape = RoundedCornerShape(12.dp),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
                            modifier = Modifier
                                .weight(1f)
                                .testTag("dashboard_sync_btn")
                        ) {
                            Icon(Icons.Rounded.Sync, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text(
                                text = if (pendingSyncCount > 0) "Sync ($pendingSyncCount)" else "Sync Data",
                                style = MaterialTheme.typography.labelLarge
                            )
                        }
                        Button(
                            onClick = onOpenOfflineSettings,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = Color.White,
                                contentColor = Thistle900
                            ),
                            shape = RoundedCornerShape(12.dp),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
                            modifier = Modifier
                                .weight(1f)
                                .testTag("dashboard_offline_docs_btn")
                        ) {
                            Icon(Icons.Rounded.DownloadForOffline, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text(
                                text = "Offline Docs $offlineReadyDocs/${documents.size}",
                                style = MaterialTheme.typography.labelLarge,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }
        }

        // 2-Row Non-Scrolling Pastel Stat Grid (All 5 Stats Visible Immediately)
        item {
            Column(
                modifier = Modifier
                    .padding(horizontal = 16.dp)
                    .demoHighlight("dashboard_kpi_grid", RoundedCornerShape(20.dp)),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                SectionHeader(
                    title = "Live Assurance Pulse",
                    actionLabel = "Analytics",
                    onActionClick = { onOpenSubModule("analytics") }
                )

                // Row 1: Two Featured Pastel Cards (Active Audits + Open Findings)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("dashboard_kpi_row_1"),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    PastelFeatureStatCard(
                        title = "Active Audits",
                        value = "${activeAudits.size}/${audits.size}",
                        subtitle = "$avgProgress% avg plan progress",
                        badgeLabel = "$avgProgress% plan",
                        icon = Icons.Rounded.VerifiedUser,
                        tone = PastelTone.Lavender,
                        ringProgress = avgProgress / 100f,
                        ringLabel = "$avgProgress%",
                        onClick = onOpenAudits,
                        modifier = Modifier.weight(1f),
                        testTag = "home_stat_audits"
                    )
                    PastelFeatureStatCard(
                        title = "Open Findings",
                        value = "${openFindings.size}",
                        subtitle = FormatUtils.formatAmountLakh(totalExposureLakh) + " exposure",
                        badgeLabel = "${criticalFindings.size} Critical",
                        icon = Icons.Rounded.ReportProblem,
                        tone = PastelTone.Rose,
                        onClick = onOpenFindings,
                        modifier = Modifier.weight(1f),
                        testTag = "home_stat_findings"
                    )
                }

                // Row 2: Three Compact Pastel Cards (PFMS Alerts + Compliance + Offline Vault)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("dashboard_kpi_row_2"),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    PastelStatCard(
                        label = "PFMS Alerts",
                        value = "${pendingAnomalies.size}",
                        subtitle = FormatUtils.formatAmountLakh(pendingAnomalyLakh),
                        icon = Icons.Rounded.QueryStats,
                        tone = PastelTone.Apricot,
                        onClick = { onOpenSubModule("analytics") },
                        modifier = Modifier.weight(1f),
                        testTag = "home_stat_pfms"
                    )
                    PastelStatCard(
                        label = "Compliance",
                        value = "${(resolvedObsRatio * 100).toInt()}%",
                        subtitle = "${escalatedObs.size} escalated",
                        icon = Icons.Rounded.TaskAlt,
                        tone = PastelTone.Sky,
                        onClick = onOpenFindings,
                        modifier = Modifier.weight(1f),
                        testTag = "home_stat_compliance"
                    )
                    PastelStatCard(
                        label = "Offline Vault",
                        value = "$offlineReadyDocs/${documents.size}",
                        subtitle = if (offlineReadyDocs == documents.size && documents.isNotEmpty()) "All cached" else "Tap cache",
                        icon = Icons.Rounded.CloudDone,
                        tone = PastelTone.Mint,
                        onClick = onOpenDocs,
                        modifier = Modifier.weight(1f),
                        testTag = "home_stat_offline"
                    )
                }
            }
        }

        // Horizontal Scrollable Quick Modules Strip
        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = "Quick Modules · Swipe left edge for full menu",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(horizontal = 16.dp)
                )
                LazyRow(
                    contentPadding = PaddingValues(horizontal = 16.dp, vertical = 5.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.testTag("dashboard_quick_modules_row")
                ) {
                    item {
                        QuickActionPillCard(
                            label = "Inbox",
                            icon = Icons.Rounded.Inbox,
                            accentColor = if (dark) AuditStatusColors.DangerOnDark else AuditStatusColors.Danger,
                            badgeCount = unreadNotifs,
                            onClick = { onOpenSubModule("inbox") }
                        )
                    }
                    item {
                        QuickActionPillCard(
                            label = "Planning",
                            icon = Icons.Rounded.CalendarMonth,
                            accentColor = if (dark) AuditStatusColors.InfoOnDark else AuditStatusColors.Info,
                            onClick = { onOpenSubModule("planning") }
                        )
                    }
                    item {
                        QuickActionPillCard(
                            label = "Analytics",
                            icon = Icons.Rounded.Analytics,
                            accentColor = if (dark) AuditStatusColors.RoseOnDark else AuditStatusColors.Rose,
                            badgeCount = pendingAnomalies.size,
                            onClick = { onOpenSubModule("analytics") }
                        )
                    }
                    item {
                        QuickActionPillCard(
                            label = "Committees",
                            icon = Icons.Rounded.Gavel,
                            accentColor = if (dark) AuditStatusColors.PurpleOnDark else AuditStatusColors.Purple,
                            badgeCount = committees.size,
                            onClick = { onOpenSubModule("committees") }
                        )
                    }
                    item {
                        QuickActionPillCard(
                            label = "Returns",
                            icon = Icons.Rounded.ReceiptLong,
                            accentColor = if (dark) AuditStatusColors.WarningOnDark else AuditStatusColors.WarningDark,
                            badgeCount = pendingReturnsCount,
                            onClick = { onOpenSubModule("returns") }
                        )
                    }
                    item {
                        QuickActionPillCard(
                            label = "Teams",
                            icon = Icons.Rounded.Groups,
                            accentColor = if (dark) AuditStatusColors.SuccessOnDark else AuditStatusColors.SuccessDark,
                            onClick = { onOpenSubModule("teams") }
                        )
                    }
                    item {
                        QuickActionPillCard(
                            label = "Depts",
                            icon = Icons.Rounded.AccountBalance,
                            accentColor = if (dark) AuditStatusColors.InfoOnDark else AuditStatusColors.Info,
                            onClick = { onOpenSubModule("departments") }
                        )
                    }
                    item {
                        QuickActionPillCard(
                            label = "Notices",
                            icon = Icons.Rounded.Campaign,
                            accentColor = if (dark) AuditStatusColors.PurpleOnDark else AuditStatusColors.Purple,
                            badgeCount = unreadNotices,
                            onClick = { onOpenSubModule("notices") }
                        )
                    }
                    item {
                        QuickActionPillCard(
                            label = "Messages",
                            icon = Icons.AutoMirrored.Rounded.Chat,
                            accentColor = if (dark) AuditStatusColors.InfoOnDark else AuditStatusColors.Info,
                            onClick = { onOpenSubModule("messages") }
                        )
                    }
                    item {
                        QuickActionPillCard(
                            label = "Users & Roles",
                            icon = Icons.Rounded.Security,
                            accentColor = if (dark) AuditStatusColors.PurpleOnDark else AuditStatusColors.Purple,
                            onClick = { onOpenSubModule("users") }
                        )
                    }
                    item {
                        QuickActionPillCard(
                            label = "Audit Trail",
                            icon = Icons.Rounded.History,
                            accentColor = if (dark) AuditStatusColors.WarningOnDark else AuditStatusColors.WarningDark,
                            onClick = { onOpenSubModule("activity") }
                        )
                    }
                    item {
                        QuickActionPillCard(
                            label = "Live Demos",
                            icon = Icons.Rounded.PlayCircle,
                            accentColor = if (dark) AuditStatusColors.WarningOnDark else AuditStatusColors.WarningDark,
                            onClick = { onOpenSubModule("demos") }
                        )
                    }
                    item {
                        QuickActionPillCard(
                            label = "Guide",
                            icon = Icons.AutoMirrored.Rounded.MenuBook,
                            accentColor = if (dark) AuditStatusColors.SuccessOnDark else AuditStatusColors.SuccessDark,
                            onClick = { onOpenSubModule("guide") }
                        )
                    }
                }
            }
        }

        // Horizontal Scrollable Active Field Audits Carousel
        if (activeAudits.isNotEmpty()) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    SectionHeader(
                        title = "Active Field Audits",
                        actionLabel = "See all (${audits.size})",
                        onActionClick = onOpenAudits,
                        modifier = Modifier.padding(horizontal = 16.dp)
                    )
                    LazyRow(
                        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        modifier = Modifier.testTag("dashboard_active_audits_carousel")
                    ) {
                        items(activeAudits, key = { it.id }) { audit ->
                            val ringColor = when (audit.priority) {
                                "Critical" -> if (dark) AuditStatusColors.DangerOnDark else AuditStatusColors.Danger
                                "High" -> if (dark) AuditStatusColors.WarningOnDark else AuditStatusColors.Warning
                                else -> MaterialTheme.colorScheme.primary
                            }
                            AuditCard(
                                modifier = Modifier.width(284.dp),
                                shape = RoundedCornerShape(18.dp),
                                elevation = 7.dp,
                                onClick = { onOpenAuditDetail(audit.id) }
                            ) {
                                Column(
                                    modifier = Modifier.padding(15.dp),
                                    verticalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Column(
                                            modifier = Modifier.weight(1f),
                                            verticalArrangement = Arrangement.spacedBy(5.dp)
                                        ) {
                                            Row(
                                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                CodePill(audit.code)
                                                StatusBadge(label = audit.priority)
                                                if (audit.syncState == "PENDING") {
                                                    StatusBadge(label = "Queued")
                                                }
                                            }
                                            Text(
                                                text = audit.departmentName,
                                                style = MaterialTheme.typography.labelMedium,
                                                color = MaterialTheme.colorScheme.primary,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                        }
                                        Spacer(Modifier.width(8.dp))
                                        CircularGaugeRing(
                                            progress = audit.progress / 100f,
                                            color = ringColor,
                                            centerText = "${audit.progress}%",
                                            size = 48.dp,
                                            strokeWidth = 5.dp
                                        )
                                    }

                                    Text(
                                        text = audit.title,
                                        style = MaterialTheme.typography.titleSmall,
                                        color = MaterialTheme.colorScheme.onSurface,
                                        maxLines = 2,
                                        overflow = TextOverflow.Ellipsis,
                                        modifier = Modifier.height(40.dp)
                                    )

                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(
                                            text = "Lead: ${audit.leadAuditorName}",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                        StatusBadge(label = audit.status, showDot = true)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // Annual Plan Execution Chart Card
        item {
            Box(modifier = Modifier.padding(horizontal = 16.dp)) {
                AuditStatusChartCard(audits = audits)
            }
        }

        // High-Risk Departments Card
        item {
            Column(
                modifier = Modifier.padding(horizontal = 16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                SectionHeader(
                    title = "High-Risk Departments",
                    actionLabel = "All ${departments.size}",
                    onActionClick = { onOpenSubModule("departments") }
                )
                AuditCard(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(18.dp),
                    elevation = 6.dp
                ) {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        departments.take(4).forEach { dept ->
                            val riskColor = when {
                                dept.riskScore >= 80 -> if (dark) AuditStatusColors.DangerOnDark else AuditStatusColors.Danger
                                dept.riskScore >= 65 -> if (dark) AuditStatusColors.WarningOnDark else AuditStatusColors.Warning
                                else -> if (dark) AuditStatusColors.InfoOnDark else AuditStatusColors.Info
                            }
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { onOpenSubModule("departments") },
                                verticalArrangement = Arrangement.spacedBy(5.dp)
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        CodePill(dept.code)
                                        Text(
                                            text = dept.name,
                                            style = MaterialTheme.typography.titleSmall,
                                            color = MaterialTheme.colorScheme.onSurface
                                        )
                                    }
                                    Text(
                                        text = "${dept.riskScore}/100",
                                        style = MonoCodeStyle,
                                        color = riskColor,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                                AuditProgressBar(progressPercent = dept.riskScore, color = riskColor)
                            }
                        }
                    }
                }
            }
        }

        // Critical Findings Requiring Action
        if (criticalFindings.isNotEmpty()) {
            item {
                SectionHeader(
                    title = "Critical Findings Requiring Action",
                    actionLabel = "All findings",
                    onActionClick = onOpenFindings,
                    modifier = Modifier.padding(horizontal = 16.dp)
                )
            }
            items(criticalFindings.take(3), key = { it.id }) { finding ->
                AuditCard(
                    modifier = Modifier
                        .padding(horizontal = 16.dp)
                        .fillMaxWidth(),
                    shape = RoundedCornerShape(16.dp),
                    elevation = 6.dp,
                    borderColor = AuditStatusColors.Danger.copy(alpha = 0.32f),
                    shadowTint = if (dark) Color.Black else AuditStatusColors.Danger,
                    onClick = onOpenFindings
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalAlignment = Alignment.Top
                    ) {
                        Box(
                            modifier = Modifier
                                .size(38.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .background(if (dark) AuditStatusColors.DangerSoftDark else AuditStatusColors.DangerSoft),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Shield,
                                contentDescription = null,
                                tint = if (dark) AuditStatusColors.DangerOnDark else AuditStatusColors.DangerDark,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                CodePill(finding.auditCode)
                                StatusBadge(label = finding.severity)
                                if (finding.amountLakh > 0) {
                                    Text(
                                        text = FormatUtils.formatAmountLakh(finding.amountLakh),
                                        style = MonoCodeStyle,
                                        color = if (dark) AuditStatusColors.DangerOnDark else AuditStatusColors.DangerDark,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }
                            Spacer(Modifier.height(5.dp))
                            Text(
                                text = finding.title,
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.onSurface,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                            Spacer(Modifier.height(2.dp))
                            Text(
                                text = "${finding.departmentName} · Due: ${finding.dueDate}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun AuditStatusChartCard(audits: List<AuditEntity>) {
    val dark = isDarkSurface()
    val buckets = remember(audits, dark) {
        listOf(
            Triple("In Progress", audits.count { it.status == "In Progress" }, if (dark) AuditStatusColors.InfoOnDark else AuditStatusColors.Info),
            Triple("Review", audits.count { it.status == "Under Review" }, if (dark) AuditStatusColors.WarningOnDark else AuditStatusColors.Warning),
            Triple("Planned", audits.count { it.status in listOf("Planned", "Scheduled") }, if (dark) AuditStatusColors.PurpleOnDark else AuditStatusColors.Purple),
            Triple("Completed", audits.count { it.status in listOf("Completed", "Closed") }, if (dark) AuditStatusColors.SuccessOnDark else AuditStatusColors.Success)
        )
    }
    val maxCount = (buckets.maxOfOrNull { it.second } ?: 1).coerceAtLeast(1)

    AuditCard(
        shape = RoundedCornerShape(18.dp),
        elevation = 6.dp,
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(
                text = "Annual Plan Execution Mix",
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
            Text(
                text = "${audits.size} total audits cached locally · available offline",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(Modifier.height(14.dp))
            Canvas(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(92.dp)
            ) {
                val barCount = buckets.size
                val gap = 22.dp.toPx()
                val barWidth = (size.width - gap * (barCount - 1)) / barCount
                buckets.forEachIndexed { idx, (_, count, color) ->
                    val ratio = count.toFloat() / maxCount.toFloat()
                    val barHeight = (size.height * ratio).coerceAtLeast(10.dp.toPx())
                    val left = idx * (barWidth + gap)
                    drawRoundRect(
                        color = color.copy(alpha = if (dark) 0.20f else 0.13f),
                        topLeft = Offset(left, 0f),
                        size = Size(barWidth, size.height),
                        cornerRadius = CornerRadius(10.dp.toPx(), 10.dp.toPx())
                    )
                    drawRoundRect(
                        color = color,
                        topLeft = Offset(left, size.height - barHeight),
                        size = Size(barWidth, barHeight),
                        cornerRadius = CornerRadius(10.dp.toPx(), 10.dp.toPx())
                    )
                }
            }
            Spacer(Modifier.height(10.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                buckets.forEach { (label, count, color) ->
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier.weight(1f)
                    ) {
                        Text(
                            text = "$count",
                            style = MonoCodeStyle,
                            color = color,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = label,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            maxLines = 1
                        )
                    }
                }
            }
        }
    }
}

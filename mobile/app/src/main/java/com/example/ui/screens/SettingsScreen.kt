package com.example.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Chat
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.automirrored.rounded.MenuBook
import androidx.compose.material.icons.rounded.AccountBalance
import androidx.compose.material.icons.rounded.Analytics
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Campaign
import androidx.compose.material.icons.rounded.CloudDownload
import androidx.compose.material.icons.rounded.CloudOff
import androidx.compose.material.icons.rounded.DeleteSweep
import androidx.compose.material.icons.rounded.Gavel
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.Hub
import androidx.compose.material.icons.rounded.OfflinePin
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.ReceiptLong
import androidx.compose.material.icons.rounded.RestartAlt
import androidx.compose.material.icons.rounded.Security
import androidx.compose.material.icons.rounded.Storage
import androidx.compose.material.icons.rounded.Sync
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.AppSettingsState
import com.example.data.DocumentEntity
import com.example.data.DownloadProgress
import com.example.data.SyncQueueEntity
import com.example.data.UserEntity
import com.example.ui.components.AuditCard
import com.example.ui.components.CodePill
import com.example.ui.components.ExpandableSearchFilterSortBar
import com.example.ui.components.FilterGroupSpec
import com.example.ui.components.FormatUtils
import com.example.ui.components.ModuleTabSpec
import com.example.ui.components.ModuleTopTabs
import com.example.ui.components.StatusBadge
import com.example.ui.components.SwipeableTabContent
import com.example.ui.components.UserAvatar
import com.example.ui.components.auditFilterChipColors
import com.example.ui.theme.AuditStatusColors
import com.example.ui.theme.MonoCodeStyle

@Composable
fun SettingsScreen(
    currentUser: UserEntity,
    allUsers: List<UserEntity>,
    settings: AppSettingsState,
    isSystemOnline: Boolean,
    isOffline: Boolean,
    isSyncing: Boolean,
    pendingSyncQueue: List<SyncQueueEntity>,
    documents: List<DocumentEntity>,
    downloadingDocIds: Set<String>,
    batchDownloadProgress: DownloadProgress?,
    onToggleManualOffline: (Boolean) -> Unit,
    onToggleAutoSync: (Boolean) -> Unit,
    onSyncNow: () -> Unit,
    onToggleOfflineDocsEnabled: (Boolean) -> Unit,
    onToggleWifiOnly: (Boolean) -> Unit,
    onSelectOfflinePolicy: (String) -> Unit,
    onDownloadAllDocs: () -> Unit,
    onDownloadSingleDoc: (DocumentEntity) -> Unit,
    onRemoveSingleDoc: (DocumentEntity) -> Unit,
    onClearAllOfflineDocs: () -> Unit,
    onSetDarkThemeMode: (String) -> Unit,
    onSwitchUser: (String) -> Unit,
    onOpenSubModule: (String) -> Unit,
    onResetWorkspace: () -> Unit,
    onSignOut: () -> Unit
) {
    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    val downloadedDocs = remember(documents) { documents.filter { it.isDownloadedOffline } }
    val cachedBytes = remember(downloadedDocs) { downloadedDocs.sumOf { it.localSizeBytes } }
    var expandDocManager by remember { mutableStateOf(false) }
    var expandSyncQueue by remember { mutableStateOf(false) }

    // General & Notification & Retention & Integrations local settings
    var activeFy by rememberSaveable { mutableStateOf("FY 2025-26") }
    var notifOverdue by rememberSaveable { mutableStateOf(true) }
    var notifEscalations by rememberSaveable { mutableStateOf(true) }
    var notifPfms by rememberSaveable { mutableStateOf(true) }
    var notifCommittees by rememberSaveable { mutableStateOf(true) }
    var notifReturns by rememberSaveable { mutableStateOf(true) }
    var notifQuietHours by rememberSaveable { mutableStateOf(false) }
    var pfmsConnectorEnabled by rememberSaveable { mutableStateOf(true) }
    var eOfficeBridgeEnabled by rememberSaveable { mutableStateOf(true) }
    var gemApiEnabled by rememberSaveable { mutableStateOf(false) }
    var retentionQuery by rememberSaveable { mutableStateOf("") }
    var retentionTenureFilter by rememberSaveable { mutableStateOf("All") }

    val coreAccounts = remember(allUsers) {
        listOf("u_admin", "u_director", "u_cao", "u_senior1", "u_junior1", "u_coord1")
            .mapNotNull { id -> allUsers.find { it.id == id } }
    }

    val topTabs = remember(pendingSyncQueue.size, downloadedDocs.size) {
        listOf(
            ModuleTabSpec("offline_sync", "Offline & Sync", pendingSyncQueue.size.takeIf { it > 0 }),
            ModuleTabSpec("general", "General"),
            ModuleTabSpec("notifications", "Notifications"),
            ModuleTabSpec("data_retention", "Data & Retention"),
            ModuleTabSpec("developer_integrations", "Developer & Integrations")
        )
    }

    Column(modifier = Modifier.fillMaxSize()) {
        ModuleTopTabs(
            tabs = topTabs,
            selectedIndex = selectedTab,
            onSelect = { selectedTab = it }
        )

        SwipeableTabContent(
            tabCount = topTabs.size,
            selectedIndex = selectedTab,
            onSelectIndex = { selectedTab = it },
            screenKey = "settings",
            modifier = Modifier.weight(1f)
        ) { pageIndex ->
            when (pageIndex) {
            // =========================================================
            // TAB 0: OFFLINE & SYNC (Full Offline Sync + Offline Docs)
            // =========================================================
            0 -> {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    // Profile Header Card (taps to open My Profile)
                    item {
                        AuditCard(
                            shape = RoundedCornerShape(18.dp),
                            elevation = 6.dp,
                            modifier = Modifier.fillMaxWidth(),
                            onClick = { onOpenSubModule("profile") }
                        ) {
                            Row(
                                modifier = Modifier.padding(16.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(14.dp)
                            ) {
                                UserAvatar(name = currentUser.name, colorHex = currentUser.avatarColorHex, sizeDp = 48)
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(currentUser.name, style = MaterialTheme.typography.titleMedium)
                                    Text(currentUser.roleLabel, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
                                    Text("Tap to open My Profile · ${currentUser.email}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                }
                                StatusBadge(label = if (isOffline) "Offline" else "Online", showDot = true)
                            }
                        }
                    }

                    // Offline Data Sync Card
                    item {
                        SettingsCard(title = "Offline Data Sync", subtitle = "View & edit every audit record even without internet") {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("Work Offline Mode", style = MaterialTheme.typography.titleSmall)
                                    Text(
                                        text = if (settings.manualOfflineMode) "Simulated offline active — edits queue locally"
                                        else if (!isSystemOnline) "Device has no internet connection"
                                        else "Connected · toggle ON to test offline sync & docs",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                                Switch(
                                    checked = settings.manualOfflineMode,
                                    onCheckedChange = onToggleManualOffline,
                                    modifier = Modifier.testTag("settings_offline_mode_switch")
                                )
                            }

                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.6f))

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("Auto-sync when back online", style = MaterialTheme.typography.titleSmall)
                                    Text(
                                        text = "Automatically push queued edits once connection restores",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                                Switch(
                                    checked = settings.autoSyncOnReconnect,
                                    onCheckedChange = onToggleAutoSync,
                                    modifier = Modifier.testTag("settings_autosync_switch")
                                )
                            }

                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.6f))

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column {
                                    Text(
                                        text = "Last synced: ${FormatUtils.formatTimestamp(settings.lastSyncTimestamp)}",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    Text(
                                        text = if (pendingSyncQueue.isEmpty()) "All local records synchronized"
                                        else "${pendingSyncQueue.size} pending offline change(s)",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = if (pendingSyncQueue.isEmpty()) AuditStatusColors.SuccessDark else AuditStatusColors.WarningDark
                                    )
                                }
                                Button(
                                    onClick = onSyncNow,
                                    enabled = !isOffline && !isSyncing,
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.testTag("settings_sync_now_btn")
                                ) {
                                    if (isSyncing) {
                                        CircularProgressIndicator(modifier = Modifier.size(16.dp), strokeWidth = 2.dp, color = MaterialTheme.colorScheme.onPrimary)
                                        Spacer(Modifier.width(6.dp))
                                        Text("Syncing…")
                                    } else {
                                        Icon(Icons.Rounded.Sync, contentDescription = null, modifier = Modifier.size(16.dp))
                                        Spacer(Modifier.width(6.dp))
                                        Text("Sync Now")
                                    }
                                }
                            }

                            if (pendingSyncQueue.isNotEmpty()) {
                                TextButton(onClick = { expandSyncQueue = !expandSyncQueue }, contentPadding = PaddingValues(0.dp)) {
                                    Text(
                                        text = if (expandSyncQueue) "Hide Pending Sync Queue (${pendingSyncQueue.size})"
                                        else "Inspect Pending Sync Queue (${pendingSyncQueue.size})",
                                        style = MaterialTheme.typography.labelLarge
                                    )
                                }
                                AnimatedVisibility(visible = expandSyncQueue) {
                                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                        pendingSyncQueue.forEach { q ->
                                            Surface(shape = RoundedCornerShape(10.dp), color = AuditStatusColors.WarningSoft, modifier = Modifier.fillMaxWidth()) {
                                                Row(modifier = Modifier.padding(10.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                                    Column(modifier = Modifier.weight(1f)) {
                                                        Text("${q.entityType} · ${q.operation}", style = MaterialTheme.typography.labelMedium, color = AuditStatusColors.WarningDark)
                                                        Text(q.summary, style = MaterialTheme.typography.bodySmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                                    }
                                                    StatusBadge(label = "PENDING")
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // Offline Documents Card (PRIMARY USER REQUIREMENT)
                    item {
                        SettingsCard(
                            title = "Offline Documents",
                            subtitle = "Download audit manuals, GOs & reports to open without internet"
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("Make documents available offline", style = MaterialTheme.typography.titleSmall)
                                    Text(
                                        text = "Keep selected repository files saved on device storage",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                                Switch(
                                    checked = settings.offlineDocsEnabled,
                                    onCheckedChange = onToggleOfflineDocsEnabled,
                                    modifier = Modifier.testTag("settings_offline_docs_switch")
                                )
                            }

                            Text("Download Scope", style = MaterialTheme.typography.labelLarge)
                            Row(
                                modifier = Modifier.horizontalScroll(rememberScrollState()),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                listOf(
                                    "ALL" to "All Documents",
                                    "GUIDELINES_POLICIES" to "Guidelines & Policies",
                                    "REPORTS" to "Audit Reports"
                                ).forEach { (key, label) ->
                                    FilterChip(
                                        selected = settings.offlineDocsCategoryPolicy == key,
                                        onClick = { onSelectOfflinePolicy(key) },
                                        label = { Text(label) },
                                        colors = auditFilterChipColors()
                                    )
                                }
                            }

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("Download over Wi-Fi only", style = MaterialTheme.typography.bodyMedium)
                                Switch(checked = settings.offlineDocsWifiOnly, onCheckedChange = onToggleWifiOnly)
                            }

                            if (batchDownloadProgress != null) {
                                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    val fraction = if (batchDownloadProgress.total > 0) {
                                        batchDownloadProgress.completed.toFloat() / batchDownloadProgress.total.toFloat()
                                    } else 0f
                                    LinearProgressIndicator(
                                        progress = { fraction },
                                        modifier = Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(999.dp))
                                    )
                                    Text(
                                        text = "Downloading ${batchDownloadProgress.completed}/${batchDownloadProgress.total}: ${batchDownloadProgress.currentDocName}",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.primary,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }

                            Surface(shape = RoundedCornerShape(12.dp), color = MaterialTheme.colorScheme.surfaceVariant, modifier = Modifier.fillMaxWidth()) {
                                Row(
                                    modifier = Modifier.padding(12.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Icon(
                                            imageVector = if (downloadedDocs.isNotEmpty()) Icons.Rounded.OfflinePin else Icons.Rounded.CloudOff,
                                            contentDescription = null,
                                            tint = if (downloadedDocs.isNotEmpty()) AuditStatusColors.SuccessDark else MaterialTheme.colorScheme.onSurfaceVariant,
                                            modifier = Modifier.size(18.dp)
                                        )
                                        Text(text = "${downloadedDocs.size} of ${documents.size} documents downloaded", style = MaterialTheme.typography.labelLarge)
                                    }
                                    Text(text = FormatUtils.formatBytes(cachedBytes), style = MonoCodeStyle, color = MaterialTheme.colorScheme.primary)
                                }
                            }

                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                Button(
                                    onClick = onDownloadAllDocs,
                                    enabled = !isOffline && batchDownloadProgress == null && downloadedDocs.size < documents.size,
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.weight(1f).testTag("settings_download_all_docs_btn")
                                ) {
                                    Icon(Icons.Rounded.CloudDownload, contentDescription = null, modifier = Modifier.size(17.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("Download All", maxLines = 1)
                                }
                                OutlinedButton(
                                    onClick = onClearAllOfflineDocs,
                                    enabled = downloadedDocs.isNotEmpty(),
                                    colors = ButtonDefaults.outlinedButtonColors(contentColor = AuditStatusColors.Danger),
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.weight(1f).testTag("settings_clear_offline_docs_btn")
                                ) {
                                    Icon(Icons.Rounded.DeleteSweep, contentDescription = null, modifier = Modifier.size(17.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("Clear Cache", maxLines = 1)
                                }
                            }

                            TextButton(
                                onClick = { expandDocManager = !expandDocManager },
                                contentPadding = PaddingValues(0.dp),
                                modifier = Modifier.testTag("settings_manage_individual_docs_btn")
                            ) {
                                Text(
                                    text = if (expandDocManager) "Hide Individual Document Downloads"
                                    else "Choose Individual Documents (${downloadedDocs.size}/${documents.size})",
                                    style = MaterialTheme.typography.labelLarge
                                )
                            }

                            AnimatedVisibility(visible = expandDocManager) {
                                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    documents.forEach { doc ->
                                        val isBusy = doc.id in downloadingDocIds
                                        Row(
                                            modifier = Modifier.fillMaxWidth().padding(vertical = 2.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                                        ) {
                                            Column(modifier = Modifier.weight(1f)) {
                                                Text(text = doc.name, style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                                Text(
                                                    text = "${doc.category} · ${FormatUtils.formatBytes(doc.sizeBytes)}" +
                                                        if (doc.isDownloadedOffline) " · Offline Ready" else "",
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = if (doc.isDownloadedOffline) AuditStatusColors.SuccessDark else MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                            }
                                            if (isBusy) {
                                                CircularProgressIndicator(modifier = Modifier.size(20.dp), strokeWidth = 2.dp)
                                            } else {
                                                Switch(
                                                    checked = doc.isDownloadedOffline,
                                                    enabled = doc.isDownloadedOffline || !isOffline,
                                                    onCheckedChange = { wantOffline ->
                                                        if (wantOffline) onDownloadSingleDoc(doc) else onRemoveSingleDoc(doc)
                                                    }
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // =========================================================
            // TAB 1: GENERAL (Theme, Role Switch, FY, All AMS Modules, Sign Out)
            // =========================================================
            1 -> {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    item {
                        SettingsCard(title = "Appearance & Fiscal Year", subtitle = "Light mode is default · switch anytime") {
                            Text("Theme Mode", style = MaterialTheme.typography.labelLarge)
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                listOf("LIGHT" to "Light (Default)", "DARK" to "Dark", "SYSTEM" to "System").forEach { (key, label) ->
                                    FilterChip(
                                        selected = settings.darkThemeMode == key,
                                        onClick = { onSetDarkThemeMode(key) },
                                        label = { Text(label) },
                                        colors = auditFilterChipColors(),
                                        modifier = Modifier.testTag("theme_chip_${key.lowercase()}")
                                    )
                                }
                            }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            Text("Default Fiscal Year", style = MaterialTheme.typography.labelLarge)
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                listOf("FY 2024-25", "FY 2025-26", "FY 2026-27").forEach { fy ->
                                    FilterChip(selected = activeFy == fy, onClick = { activeFy = fy }, label = { Text(fy) }, colors = auditFilterChipColors())
                                }
                            }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            Text("Quick Role Workspace Switch", style = MaterialTheme.typography.labelLarge)
                            Row(
                                modifier = Modifier.horizontalScroll(rememberScrollState()),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                coreAccounts.forEach { acc ->
                                    FilterChip(
                                        selected = acc.id == currentUser.id,
                                        onClick = { onSwitchUser(acc.id) },
                                        label = { Text(acc.roleLabel.substringBefore(" ")) },
                                        colors = auditFilterChipColors()
                                    )
                                }
                            }
                        }
                    }

                    item {
                        SettingsCard(title = "All AMS Modules", subtitle = "Also accessible by swiping from the left edge") {
                            ModuleNavRow("My Profile", "Officer details, avatar & sign-in history", Icons.Rounded.Person) { onOpenSubModule("profile") }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            ModuleNavRow("Audit Planning & Calendar", "All 7 planning tabs & officer workload", Icons.Rounded.CalendarMonth) { onOpenSubModule("planning") }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            ModuleNavRow("Analytics & PFMS Risk", "Overview, Official Metrics, Risk Matrix & PFMS", Icons.Rounded.Analytics) { onOpenSubModule("analytics") }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            ModuleNavRow("Audit Committees", "Committees, Meetings & Proceedings", Icons.Rounded.Gavel) { onOpenSubModule("committees") }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            ModuleNavRow("Periodic Returns", "Department Returns & State Consolidation", Icons.Rounded.ReceiptLong) { onOpenSubModule("returns") }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            ModuleNavRow("Audit Teams", "Reusable specialist field audit teams", Icons.Rounded.Groups) { onOpenSubModule("teams") }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            ModuleNavRow("Departments & System Study", "Departments, Office Directory & System Study", Icons.Rounded.AccountBalance) { onOpenSubModule("departments") }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            ModuleNavRow("Users & Role Permissions", "Officer directory & live RBAC matrix", Icons.Rounded.Security) { onOpenSubModule("users") }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            ModuleNavRow("Official Notices", "Broadcasts & circulars by folder", Icons.Rounded.Campaign) { onOpenSubModule("notices") }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            ModuleNavRow("Team Messages", "Direct & group audit discussions", Icons.AutoMirrored.Rounded.Chat) { onOpenSubModule("messages") }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            ModuleNavRow("Activity & Login Trail", "Activity, Reminders & Login History", Icons.Rounded.History) { onOpenSubModule("activity") }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            ModuleNavRow("Project Guide & Handbook", "Pages, Workflows & Role reference", Icons.AutoMirrored.Rounded.MenuBook) { onOpenSubModule("guide") }
                        }
                    }

                    item {
                        OutlinedButton(
                            onClick = onSignOut,
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = AuditStatusColors.Danger),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth().height(48.dp).testTag("settings_sign_out_btn")
                        ) {
                            Icon(Icons.AutoMirrored.Rounded.Logout, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Sign Out of Workspace")
                        }
                    }
                }
            }

            // =========================================================
            // TAB 2: NOTIFICATIONS
            // =========================================================
            2 -> {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    item {
                        SettingsCard(title = "Alert & Escalation Channels", subtitle = "Control which governance alerts trigger notifications") {
                            SettingsToggleRow("Overdue Audit Paras", "Notify when finding ATR passes 30-day statutory deadline", notifOverdue) { notifOverdue = it }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            SettingsToggleRow("Compliance Escalations (L2–L4)", "Alert CAO & Director on automatic escalation events", notifEscalations) { notifEscalations = it }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            SettingsToggleRow("PFMS Flagged Payments", "High-risk treasury anomalies above ₹10 Lakh threshold", notifPfms) { notifPfms = it }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            SettingsToggleRow("Audit Committee Sittings", "Agenda circulation & quorum reminders", notifCommittees) { notifCommittees = it }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            SettingsToggleRow("Periodic Return Cutoffs", "Quarterly para-movement submission deadlines", notifReturns) { notifReturns = it }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            SettingsToggleRow("Quiet Hours (21:00 – 07:00)", "Mute non-critical alerts overnight", notifQuietHours) { notifQuietHours = it }
                        }
                    }
                }
            }

            // =========================================================
            // TAB 3: DATA & RETENTION (RetentionRegister.jsx + Backup/Reseed)
            // =========================================================
            3 -> {
                val retentionSchedule = remember {
                    listOf(
                        Triple("Final Audit Reports & PAC Paras", "Permanent", "Statutory archival under GO-114; immutable hash-locked."),
                        Triple("Forensic Evidence & Working Papers", "10 Years", "Retained until judicial / vigilance disposal + 3 years."),
                        Triple("Periodic Returns & Committee Minutes", "7 Years", "Quarterly directorate & state consolidation archives."),
                        Triple("Routine Checklists & Field Notes", "5 Years", "Retained post audit closure for quality peer review."),
                        Triple("Login & Session Security Logs", "3 Years", "CERT-In aligned audit trail retention policy.")
                    )
                }
                val filteredRetention = remember(retentionSchedule, retentionQuery, retentionTenureFilter) {
                    retentionSchedule.filter { (record, tenure, note) ->
                        (retentionTenureFilter == "All" || tenure == retentionTenureFilter) &&
                            (retentionQuery.isBlank() || record.contains(retentionQuery, true) || note.contains(retentionQuery, true))
                    }
                }
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        ExpandableSearchFilterSortBar(
                            summaryText = "${filteredRetention.size} policies",
                            searchQuery = retentionQuery,
                            onSearchChange = { retentionQuery = it },
                            searchPlaceholder = "Search retention categories & statutory rules…",
                            filterGroups = listOf(
                                FilterGroupSpec("Tenure", listOf("All", "Permanent", "10 Years", "7 Years", "5 Years", "3 Years"), retentionTenureFilter) { retentionTenureFilter = it }
                            ),
                            onResetAll = { retentionQuery = ""; retentionTenureFilter = "All" },
                            testTagPrefix = "settings_retention"
                        )
                    }
                    item {
                        SettingsCard(title = "Statutory Record Retention Register", subtitle = "Government archival designations enforced across local & synced records") {
                            filteredRetention.forEachIndexed { idx, (record, tenure, note) ->
                                if (idx > 0) HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.45f))
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.Top) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(record, style = MaterialTheme.typography.titleSmall)
                                        Text(note, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    }
                                    Spacer(Modifier.width(8.dp))
                                    CodePill(tenure)
                                }
                            }
                        }
                    }
                    item {
                        SettingsCard(title = "Local Database Maintenance", subtitle = "Reset local SQLite cache to initial Directorate seed data") {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                OutlinedButton(
                                    onClick = onResetWorkspace,
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Icon(Icons.Rounded.RestartAlt, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("Reseed Workspace Data")
                                }
                            }
                        }
                    }
                }
            }

            // =========================================================
            // TAB 4: DEVELOPER & INTEGRATIONS (Integrations.jsx)
            // =========================================================
            else -> {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    item {
                        SettingsCard(title = "Government System Connectors", subtitle = "Live state financial & e-Governance integrations") {
                            SettingsToggleRow("PFMS & e-Kuber Feed", "Streams flagged treasury vouchers & UC scrolls", pfmsConnectorEnabled) { pfmsConnectorEnabled = it }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            SettingsToggleRow("State e-Office & DSC Signing", "Digital Signature Certificate bridge for Audit Intimations", eOfficeBridgeEnabled) { eOfficeBridgeEnabled = it }
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
                            SettingsToggleRow("GeM Rate-Contract API", "Cross-checks procurement unit rates against GeM catalog", gemApiEnabled) { gemApiEnabled = it }
                        }
                    }
                    item {
                        SettingsCard(title = "Offline Engine Diagnostics", subtitle = "Room SQLite & Sync Outbox runtime telemetry") {
                            DiagRow("Storage Engine", "Room SQLite (Local-First)")
                            DiagRow("Cached Documents", "${downloadedDocs.size}/${documents.size} (${FormatUtils.formatBytes(cachedBytes)})")
                            DiagRow("Pending Sync Outbox", "${pendingSyncQueue.size} operations")
                            DiagRow("Connectivity State", if (isOffline) "Offline (Queued)" else "Online (Ready)")
                        }
                    }
                }
            }
        }
        }
    }
}

@Composable
private fun SettingsToggleRow(title: String, subtitle: String, checked: Boolean, onCheckedChange: (Boolean) -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleSmall)
            Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Spacer(Modifier.width(8.dp))
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}

@Composable
private fun DiagRow(label: String, value: String) {
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(value, style = MonoCodeStyle, color = MaterialTheme.colorScheme.primary)
    }
}

@Composable
private fun SettingsCard(
    title: String,
    subtitle: String,
    content: @Composable () -> Unit
) {
    AuditCard(
        shape = RoundedCornerShape(18.dp),
        elevation = 6.dp,
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Column {
                Text(title, style = MaterialTheme.typography.titleMedium)
                Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            content()
        }
    }
}

@Composable
private fun ModuleNavRow(
    title: String,
    subtitle: String,
    icon: ImageVector,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(10.dp))
            .clickable(onClick = onClick)
            .padding(vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Icon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(22.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleSmall)
            Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, contentDescription = null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

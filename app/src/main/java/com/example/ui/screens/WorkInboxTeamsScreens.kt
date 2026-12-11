package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Analytics
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.DoneAll
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.Inbox
import androidx.compose.material.icons.rounded.MailOutline
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.FindingEntity
import com.example.data.NotificationEntity
import com.example.data.ObservationEntity
import com.example.data.TeamEntity
import com.example.ui.components.AuditCard
import com.example.ui.components.CodePill
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.ExpandableSearchFilterSortBar
import com.example.ui.components.FilterGroupSpec
import com.example.ui.components.FormatUtils
import com.example.ui.components.ModuleTabSpec
import com.example.ui.components.ModuleTopTabs
import com.example.ui.components.StatusBadge
import com.example.ui.components.SwipeableTabContent
import com.example.ui.components.isDarkSurface
import com.example.ui.theme.AuditStatusColors
import com.example.ui.theme.MonoCodeStyle
import com.example.ui.theme.MonoMetricStyle

private data class OfficialCorrespondenceItem(
    val id: String,
    val letterNo: String,
    val subject: String,
    val department: String,
    val direction: String, // Received, Issued
    val category: String, // Requisition, ATR Follow-up, Committee Notice, Intimation
    val date: String,
    val status: String // Action Required, Replied, Noted
)

// =========================================================================
// 1. WORK INBOX SCREEN (3 Top Tabs: Pending Work | Correspondence | Notifications)
// =========================================================================

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun WorkInboxScreen(
    notifications: List<NotificationEntity>,
    findings: List<FindingEntity>,
    observations: List<ObservationEntity>,
    onMarkRead: (String) -> Unit,
    onMarkAllRead: () -> Unit,
    onNavigateTarget: (String) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    val dark = isDarkSurface()
    var selectedTab by rememberSaveable { mutableIntStateOf(0) }

    // Pending work filters
    var workQuery by rememberSaveable { mutableStateOf("") }
    var workKindFilter by rememberSaveable { mutableStateOf("All") }

    // Correspondence register & filters
    val correspondence = remember {
        mutableStateListOf(
            OfficialCorrespondenceItem("cor-1", "DIR/AUD/2026/114", "Requisition of Treasury Voucher Bundle & e-Kuber Reconciliation", "Finance Department", "Issued", "Requisition", "28 Feb 2026", "Action Required"),
            OfficialCorrespondenceItem("cor-2", "PWD/CE/ATR/2026/089", "Action Taken Report on NH-28 Mobilisation Advance Para", "Public Works Department", "Received", "ATR Follow-up", "25 Feb 2026", "Action Required"),
            OfficialCorrespondenceItem("cor-3", "HLT/NHM/2026/042", "Clarification on Rate-Contract Procurement Deviation", "Health & Family Welfare", "Received", "ATR Follow-up", "21 Feb 2026", "Replied"),
            OfficialCorrespondenceItem("cor-4", "DIR/COM/2026/019", "Notice of Q4 Serious Irregularities Audit Committee Sitting", "State Oversight Committee", "Issued", "Committee Notice", "19 Feb 2026", "Noted"),
            OfficialCorrespondenceItem("cor-5", "EDU/MDM/2026/063", "Audit Intimation & Entrance Conference Schedule", "Education Department", "Issued", "Intimation", "14 Feb 2026", "Replied")
        )
    }
    var corQuery by rememberSaveable { mutableStateOf("") }
    var corDirFilter by rememberSaveable { mutableStateOf("All") }
    var corStatusFilter by rememberSaveable { mutableStateOf("All") }

    // Notifications filters
    var notifQuery by rememberSaveable { mutableStateOf("") }
    var notifTypeFilter by rememberSaveable { mutableStateOf("All") }
    var notifReadFilter by rememberSaveable { mutableStateOf("All") }

    val unreadCount = remember(notifications) { notifications.count { !it.isRead } }
    val pendingFindings = remember(findings) { findings.filter { it.status !in listOf("Resolved", "Closed") } }
    val pendingObs = remember(observations) { observations.filter { it.status != "Resolved" } }
    val pendingWorkTotal = pendingFindings.size + pendingObs.size

    val topTabs = remember(pendingWorkTotal, correspondence.size, notifications.size) {
        listOf(
            ModuleTabSpec("pending_work", "Pending Work", pendingWorkTotal),
            ModuleTabSpec("correspondence", "Correspondence", correspondence.size),
            ModuleTabSpec("notifications", "Notifications", notifications.size)
        )
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            Surface(color = MaterialTheme.colorScheme.surface, shadowElevation = 4.dp, tonalElevation = 0.dp) {
                Column {
                    TopAppBar(
                        title = {
                            Column {
                                Text("Work Inbox", style = MaterialTheme.typography.titleLarge)
                                Text(
                                    "$pendingWorkTotal pending items · $unreadCount unread alerts",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        },
                        navigationIcon = {
                            IconButton(onClick = onBack, modifier = Modifier.testTag("inbox_back_btn")) {
                                Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back")
                            }
                        },
                        actions = {
                            if (unreadCount > 0 && selectedTab == 2) {
                                TextButton(onClick = onMarkAllRead, modifier = Modifier.testTag("inbox_mark_all_btn")) {
                                    Icon(Icons.Rounded.DoneAll, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("Read all")
                                }
                            }
                        },
                        colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface)
                    )
                    ModuleTopTabs(
                        tabs = topTabs,
                        selectedIndex = selectedTab,
                        onSelect = { selectedTab = it }
                    )
                }
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            SwipeableTabContent(
                tabCount = topTabs.size,
                selectedIndex = selectedTab,
                onSelectIndex = { selectedTab = it },
                screenKey = "inbox"
            ) { pageIndex ->
                when (pageIndex) {
                // TAB 0: PENDING WORK
                0 -> {
                    val overdueFindings = remember(findings) { findings.count { it.dueDate.contains("Overdue") } }
                    val escalatedObs = remember(observations) { observations.count { it.status == "Escalated" } }

                    val filteredFindings = remember(pendingFindings, workQuery, workKindFilter) {
                        if (workKindFilter == "Compliance Only") emptyList()
                        else pendingFindings.filter {
                            workQuery.isBlank() || it.title.contains(workQuery, true) || it.departmentName.contains(workQuery, true) || it.auditCode.contains(workQuery, true)
                        }
                    }
                    val filteredObs = remember(pendingObs, workQuery, workKindFilter) {
                        if (workKindFilter == "Findings Only") emptyList()
                        else pendingObs.filter {
                            workQuery.isBlank() || it.title.contains(workQuery, true) || it.departmentName.contains(workQuery, true)
                        }
                    }

                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                InboxCountChip("Open Findings", pendingFindings.size, AuditStatusColors.Purple, Modifier.weight(1f))
                                InboxCountChip("Overdue", overdueFindings, AuditStatusColors.Danger, Modifier.weight(1f))
                                InboxCountChip("Escalated", escalatedObs, AuditStatusColors.WarningDark, Modifier.weight(1f))
                            }
                        }
                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "${filteredFindings.size + filteredObs.size} actionable items",
                                searchQuery = workQuery,
                                onSearchChange = { workQuery = it },
                                searchPlaceholder = "Search finding, compliance case, department…",
                                filterGroups = listOf(
                                    FilterGroupSpec(
                                        label = "Queue Type",
                                        options = listOf("All", "Findings Only", "Compliance Only"),
                                        selected = workKindFilter,
                                        onSelect = { workKindFilter = it }
                                    )
                                ),
                                onResetAll = {
                                    workQuery = ""
                                    workKindFilter = "All"
                                },
                                testTagPrefix = "inbox_work"
                            )
                        }
                        if (filteredFindings.isNotEmpty()) {
                            item {
                                Text("Open Findings Requiring Response (${filteredFindings.size})", style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            items(filteredFindings, key = { "pw_f_${it.id}" }) { f ->
                                AuditCard(
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(16.dp),
                                    elevation = 5.dp,
                                    onClick = { onNavigateTarget("findings") }
                                ) {
                                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                                CodePill(f.auditCode)
                                                StatusBadge(f.severity)
                                            }
                                            StatusBadge(f.status)
                                        }
                                        Text(f.title, style = MaterialTheme.typography.titleSmall)
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                            Text("${f.departmentName} · Due ${f.dueDate}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                            Text(FormatUtils.formatAmountLakh(f.amountLakh), style = MonoCodeStyle, color = MaterialTheme.colorScheme.primary)
                                        }
                                    }
                                }
                            }
                        }
                        if (filteredObs.isNotEmpty()) {
                            item {
                                Text("Compliance & ATR Follow-ups (${filteredObs.size})", style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            items(filteredObs, key = { "pw_o_${it.id}" }) { obs ->
                                AuditCard(
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(16.dp),
                                    elevation = 5.dp,
                                    onClick = { onNavigateTarget("compliance") }
                                ) {
                                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                            CodePill("Level ${obs.escalationLevel}")
                                            StatusBadge(obs.status)
                                        }
                                        Text(obs.title, style = MaterialTheme.typography.titleSmall)
                                        Text("${obs.departmentName} · Due ${obs.dueDate} · ${obs.remindersSent} reminders sent", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    }
                                }
                            }
                        }
                        if (filteredFindings.isEmpty() && filteredObs.isEmpty()) {
                            item {
                                EmptyStateCard(icon = Icons.Rounded.Inbox, title = "No pending work items", subtitle = "All matching findings and compliance cases are resolved.")
                            }
                        }
                    }
                }

                // TAB 1: CORRESPONDENCE
                1 -> {
                    val filteredCor = remember(correspondence.toList(), corQuery, corDirFilter, corStatusFilter) {
                        correspondence.filter { c ->
                            val matchesQ = corQuery.isBlank() ||
                                c.letterNo.contains(corQuery, true) ||
                                c.subject.contains(corQuery, true) ||
                                c.department.contains(corQuery, true)
                            val matchesDir = corDirFilter == "All" || c.direction == corDirFilter
                            val matchesSt = corStatusFilter == "All" || c.status == corStatusFilter
                            matchesQ && matchesDir && matchesSt
                        }
                    }
                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "${filteredCor.size} official correspondence letters",
                                searchQuery = corQuery,
                                onSearchChange = { corQuery = it },
                                searchPlaceholder = "Search letter no., subject, department…",
                                filterGroups = listOf(
                                    FilterGroupSpec(
                                        label = "Direction",
                                        options = listOf("All", "Received", "Issued"),
                                        selected = corDirFilter,
                                        onSelect = { corDirFilter = it }
                                    ),
                                    FilterGroupSpec(
                                        label = "Status",
                                        options = listOf("All", "Action Required", "Replied", "Noted"),
                                        selected = corStatusFilter,
                                        onSelect = { corStatusFilter = it }
                                    )
                                ),
                                onResetAll = {
                                    corQuery = ""
                                    corDirFilter = "All"
                                    corStatusFilter = "All"
                                },
                                testTagPrefix = "inbox_correspondence"
                            )
                        }
                        items(filteredCor, key = { it.id }) { item ->
                            AuditCard(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp), elevation = 6.dp) {
                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                            Icon(Icons.Rounded.MailOutline, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                                            CodePill(item.letterNo)
                                            CodePill(item.direction)
                                        }
                                        StatusBadge(item.status)
                                    }
                                    Text(item.subject, style = MaterialTheme.typography.titleSmall)
                                    Text("${item.department} · ${item.category} · ${item.date}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    if (item.status == "Action Required") {
                                        OutlinedButton(
                                            onClick = {
                                                val idx = correspondence.indexOfFirst { it.id == item.id }
                                                if (idx >= 0) correspondence[idx] = item.copy(status = "Replied")
                                            },
                                            shape = RoundedCornerShape(10.dp)
                                        ) {
                                            Icon(Icons.Rounded.CheckCircle, contentDescription = null, modifier = Modifier.size(16.dp))
                                            Spacer(Modifier.width(6.dp))
                                            Text("Mark Replied / Actioned")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                // TAB 2: NOTIFICATIONS
                else -> {
                    val filteredNotifs = remember(notifications, notifQuery, notifTypeFilter, notifReadFilter) {
                        notifications.filter { n ->
                            val matchesQ = notifQuery.isBlank() ||
                                n.title.contains(notifQuery, true) ||
                                n.body.contains(notifQuery, true)
                            val matchesType = notifTypeFilter == "All" || n.type == notifTypeFilter
                            val matchesRead = when (notifReadFilter) {
                                "Unread" -> !n.isRead
                                "Read" -> n.isRead
                                else -> true
                            }
                            matchesQ && matchesType && matchesRead
                        }
                    }

                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "${filteredNotifs.size} of ${notifications.size} notifications",
                                searchQuery = notifQuery,
                                onSearchChange = { notifQuery = it },
                                searchPlaceholder = "Search alert title or details…",
                                filterGroups = listOf(
                                    FilterGroupSpec(
                                        label = "Read State",
                                        options = listOf("All", "Unread", "Read"),
                                        selected = notifReadFilter,
                                        onSelect = { notifReadFilter = it }
                                    ),
                                    FilterGroupSpec(
                                        label = "Alert Type",
                                        options = listOf("All", "Escalation", "Finding", "Deadline", "Review", "Report", "System"),
                                        selected = notifTypeFilter,
                                        onSelect = { notifTypeFilter = it }
                                    )
                                ),
                                onResetAll = {
                                    notifQuery = ""
                                    notifTypeFilter = "All"
                                    notifReadFilter = "All"
                                },
                                testTagPrefix = "inbox_notifications"
                            )
                        }
                        if (filteredNotifs.isEmpty()) {
                            item {
                                EmptyStateCard(icon = Icons.Rounded.Inbox, title = "No matching notifications", subtitle = "You're caught up on all alerts.")
                            }
                        } else {
                            items(filteredNotifs, key = { it.id }) { notif ->
                                val (accent, icon) = when (notif.type) {
                                    "Escalation" -> (if (dark) AuditStatusColors.DangerOnDark else AuditStatusColors.Danger) to Icons.Rounded.WarningAmber
                                    "Finding" -> (if (dark) AuditStatusColors.RoseOnDark else AuditStatusColors.Rose) to Icons.Rounded.ErrorOutline
                                    "Deadline" -> (if (dark) AuditStatusColors.WarningOnDark else AuditStatusColors.WarningDark) to Icons.Rounded.Schedule
                                    "Review" -> (if (dark) AuditStatusColors.InfoOnDark else AuditStatusColors.Info) to Icons.Rounded.Analytics
                                    else -> (if (dark) AuditStatusColors.PurpleOnDark else AuditStatusColors.Purple) to Icons.Rounded.NotificationsActive
                                }
                                AuditCard(
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(16.dp),
                                    elevation = if (!notif.isRead) 7.dp else 4.dp,
                                    containerColor = if (!notif.isRead) MaterialTheme.colorScheme.surface else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.72f),
                                    borderColor = if (!notif.isRead) accent.copy(alpha = 0.45f) else MaterialTheme.colorScheme.outline,
                                    onClick = {
                                        onMarkRead(notif.id)
                                        onNavigateTarget(notif.targetModule)
                                    }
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
                                                .background(accent.copy(alpha = if (dark) 0.24f else 0.13f)),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Icon(icon, contentDescription = null, tint = accent, modifier = Modifier.size(20.dp))
                                        }
                                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                            Row(
                                                modifier = Modifier.fillMaxWidth(),
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                                    if (!notif.isRead) {
                                                        Box(modifier = Modifier.size(8.dp).clip(CircleShape).background(accent))
                                                    }
                                                    Text(notif.type, style = MaterialTheme.typography.labelMedium, color = accent, fontWeight = FontWeight.Bold)
                                                }
                                                Text(notif.timestamp, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                            }
                                            Text(notif.title, style = MaterialTheme.typography.titleSmall, fontWeight = if (!notif.isRead) FontWeight.Bold else FontWeight.Medium)
                                            Text(notif.body, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            }
        }
    }
}

@Composable
private fun InboxCountChip(label: String, count: Int, accent: Color, modifier: Modifier = Modifier) {
    AuditCard(modifier = modifier, shape = RoundedCornerShape(14.dp), elevation = 5.dp) {
        Column(modifier = Modifier.fillMaxWidth().padding(12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text("$count", style = MonoMetricStyle.copy(fontSize = 20.sp), color = accent)
            Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1)
        }
    }
}

// =========================================================================
// 2. AUDIT TEAMS MANAGEMENT SCREEN (4 KPIs + Expandable Icon Search/Filter/Sort/Reset)
// =========================================================================

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TeamsScreen(
    teams: List<TeamEntity>,
    canManageTeams: Boolean,
    onToggleTeamStatus: (TeamEntity) -> Unit,
    onCreateTeam: (String, String, String, Int, String, String) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    var showCreateSheet by remember { mutableStateOf(false) }
    var searchQuery by rememberSaveable { mutableStateOf("") }
    var statusFilter by rememberSaveable { mutableStateOf("All") }
    var sortBy by rememberSaveable { mutableStateOf("Name (A-Z)") }

    val filteredTeams = remember(teams, searchQuery, statusFilter, sortBy) {
        val list = teams.filter { t ->
            val matchesQ = searchQuery.isBlank() ||
                t.name.contains(searchQuery, true) ||
                t.leadName.contains(searchQuery, true) ||
                t.specialisation.contains(searchQuery, true) ||
                t.membersSummary.contains(searchQuery, true)
            val matchesSt = statusFilter == "All" || t.status == statusFilter
            matchesQ && matchesSt
        }
        when (sortBy) {
            "Members (High-Low)" -> list.sortedByDescending { it.memberCount }
            "Status" -> list.sortedBy { it.status }
            else -> list.sortedBy { it.name }
        }
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            Surface(color = MaterialTheme.colorScheme.surface, shadowElevation = 4.dp, tonalElevation = 0.dp) {
                Column {
                    TopAppBar(
                        title = {
                            Column {
                                Text("Audit Teams", style = MaterialTheme.typography.titleLarge)
                                Text(
                                    "${teams.count { it.status == "Active" }} active · ${teams.sumOf { it.memberCount }} officer assignments",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        },
                        navigationIcon = {
                            IconButton(onClick = onBack, modifier = Modifier.testTag("teams_back_btn")) {
                                Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back")
                            }
                        },
                        colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface)
                    )
                }
            }
        },
        floatingActionButton = {
            if (canManageTeams) {
                FloatingActionButton(
                    onClick = { showCreateSheet = true },
                    containerColor = MaterialTheme.colorScheme.primary,
                    contentColor = MaterialTheme.colorScheme.onPrimary,
                    modifier = Modifier.testTag("teams_create_fab")
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = "Create Team")
                }
            }
        }
    ) { innerPadding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // 4 KPI Cards (2 rows of 2)
            item {
                val activeCount = teams.count { it.status == "Active" }
                val totalOfficers = teams.sumOf { it.memberCount }
                val specsCount = teams.map { it.specialisation }.distinct().size
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        InboxCountChip("Total Teams", teams.size, MaterialTheme.colorScheme.primary, Modifier.weight(1f))
                        InboxCountChip("Active Teams", activeCount, AuditStatusColors.Success, Modifier.weight(1f))
                    }
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        InboxCountChip("Officers Assigned", totalOfficers, AuditStatusColors.Info, Modifier.weight(1f))
                        InboxCountChip("Specialisations", specsCount, AuditStatusColors.Purple, Modifier.weight(1f))
                    }
                }
            }

            item {
                ExpandableSearchFilterSortBar(
                    summaryText = "${filteredTeams.size} of ${teams.size} audit teams",
                    searchQuery = searchQuery,
                    onSearchChange = { searchQuery = it },
                    searchPlaceholder = "Search team name, lead, specialisation…",
                    filterGroups = listOf(
                        FilterGroupSpec(
                            label = "Status",
                            options = listOf("All", "Active", "Inactive"),
                            selected = statusFilter,
                            onSelect = { statusFilter = it }
                        )
                    ),
                    sortOptions = listOf("Name (A-Z)", "Members (High-Low)", "Status"),
                    selectedSort = sortBy,
                    defaultSort = "Name (A-Z)",
                    onSortSelect = { sortBy = it },
                    onResetAll = {
                        searchQuery = ""
                        statusFilter = "All"
                        sortBy = "Name (A-Z)"
                    },
                    testTagPrefix = "teams"
                )
            }

            if (filteredTeams.isEmpty()) {
                item {
                    EmptyStateCard(icon = Icons.Rounded.Groups, title = "No matching audit teams", subtitle = "Reset filters or create a new reusable audit team.")
                }
            } else {
                items(filteredTeams, key = { it.id }) { team ->
                    AuditCard(
                        shape = RoundedCornerShape(18.dp),
                        elevation = 6.dp,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(
                                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(38.dp)
                                            .clip(RoundedCornerShape(12.dp))
                                            .background(MaterialTheme.colorScheme.primaryContainer),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Icon(
                                            Icons.Rounded.Groups,
                                            contentDescription = null,
                                            tint = MaterialTheme.colorScheme.primary,
                                            modifier = Modifier.size(20.dp)
                                        )
                                    }
                                    Column {
                                        Text(team.name, style = MaterialTheme.typography.titleMedium)
                                        Text(
                                            team.specialisation,
                                            style = MaterialTheme.typography.labelMedium,
                                            color = MaterialTheme.colorScheme.primary
                                        )
                                    }
                                }
                                if (canManageTeams) {
                                    Switch(
                                        checked = team.status == "Active",
                                        onCheckedChange = { onToggleTeamStatus(team) }
                                    )
                                } else {
                                    StatusBadge(team.status)
                                }
                            }
                            Text(team.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Surface(
                                shape = RoundedCornerShape(10.dp),
                                color = MaterialTheme.colorScheme.surfaceVariant,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(10.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(text = team.membersSummary, style = MaterialTheme.typography.bodySmall, modifier = Modifier.weight(1f))
                                    CodePill("${team.memberCount} officers")
                                }
                            }
                        }
                    }
                }
            }
            item { Spacer(Modifier.height(72.dp)) }
        }
    }

    if (showCreateSheet) {
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        var name by remember { mutableStateOf("") }
        var lead by remember { mutableStateOf("Priya Yadav") }
        var spec by remember { mutableStateOf("Special Compliance Audit") }
        var members by remember { mutableStateOf("Priya Yadav (Lead), Amit Kumar") }
        var desc by remember { mutableStateOf("") }

        ModalBottomSheet(onDismissRequest = { showCreateSheet = false }, sheetState = sheetState) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 28.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("Create Reusable Audit Team", style = MaterialTheme.typography.headlineSmall)
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Team Name") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = lead, onValueChange = { lead = it }, label = { Text("Team Lead") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = spec, onValueChange = { spec = it }, label = { Text("Specialisation") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = members, onValueChange = { members = it }, label = { Text("Members") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = desc, onValueChange = { desc = it }, label = { Text("Scope / Mandate") }, modifier = Modifier.fillMaxWidth())
                Button(
                    onClick = {
                        if (name.isNotBlank()) {
                            onCreateTeam(name, lead, members, members.split(",").size, spec, desc)
                            showCreateSheet = false
                        }
                    },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Text("Save Audit Team")
                }
            }
        }
    }
}

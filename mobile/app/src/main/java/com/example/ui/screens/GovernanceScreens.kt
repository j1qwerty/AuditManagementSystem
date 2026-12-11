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
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.MenuBook
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Event
import androidx.compose.material.icons.rounded.Gavel
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.ReceiptLong
import androidx.compose.material.icons.rounded.Security
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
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
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.rememberModalBottomSheetState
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.CommitteeEntity
import com.example.data.PeriodicReturnEntity
import com.example.data.RolePermissionEntity
import com.example.data.UserEntity
import com.example.ui.components.AuditCard
import com.example.ui.components.AuditProgressBar
import com.example.ui.components.CodePill
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.ExpandableSearchFilterSortBar
import com.example.ui.components.FilterGroupSpec
import com.example.ui.components.FormatUtils
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.PlayCircle
import androidx.compose.material.icons.rounded.PlaylistPlay
import com.example.ui.components.ModuleTabSpec
import com.example.ui.components.ModuleTopTabs
import com.example.ui.components.StatusBadge
import com.example.ui.components.SwipeableTabContent
import com.example.ui.components.UserAvatar
import com.example.ui.components.auditFilterChipColors
import com.example.ui.components.isDarkSurface
import com.example.ui.demo.WorkflowDemoCatalog
import com.example.ui.theme.AuditStatusColors
import com.example.ui.theme.MonoCodeStyle
import com.example.ui.theme.MonoMetricStyle

// =========================================================================
// 1. AUDIT COMMITTEES & PROCEEDINGS SCREEN (3 Top Tabs: Committees | Meetings | Proceedings)
// =========================================================================

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CommitteesScreen(
    committees: List<CommitteeEntity>,
    canManageCommittees: Boolean,
    onRecordProceedings: (CommitteeEntity, String, String) -> Unit,
    onCreateCommittee: (String, String, String, String, String, String) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    var searchQuery by rememberSaveable { mutableStateOf("") }
    var kindFilter by rememberSaveable { mutableStateOf("All") }
    var phaseFilter by rememberSaveable { mutableStateOf("All") }
    var sortBy by rememberSaveable { mutableStateOf("Name (A-Z)") }

    var selectedCommittee by remember { mutableStateOf<CommitteeEntity?>(null) }
    var showCreateSheet by remember { mutableStateOf(false) }

    val topTabs = remember(committees.size) {
        listOf(
            ModuleTabSpec("committees", "Committees", committees.size),
            ModuleTabSpec("meetings", "Meetings", committees.size),
            ModuleTabSpec("proceedings", "Proceedings", committees.count { it.latestMinutes.isNotBlank() })
        )
    }

    val filtered = remember(committees, searchQuery, kindFilter, phaseFilter, sortBy) {
        val list = committees.filter { c ->
            val matchesQ = searchQuery.isBlank() ||
                c.name.contains(searchQuery, true) ||
                c.departmentName.contains(searchQuery, true) ||
                c.chairName.contains(searchQuery, true) ||
                c.orderRef.contains(searchQuery, true) ||
                c.latestMinutes.contains(searchQuery, true)
            val matchesKind = kindFilter == "All" || c.kind == kindFilter
            val matchesPhase = phaseFilter == "All" || c.meetingPhase == phaseFilter
            matchesQ && matchesKind && matchesPhase
        }
        when (sortBy) {
            "Members (High-Low)" -> list.sortedByDescending { it.memberCount }
            "Meeting Phase" -> list.sortedBy { it.meetingPhase }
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
                                Text("Audit Committees", style = MaterialTheme.typography.titleLarge)
                                Text(
                                    "${committees.size} constituted committees · Quorum & proceedings",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        },
                        navigationIcon = {
                            IconButton(onClick = onBack, modifier = Modifier.testTag("committees_back_btn")) {
                                Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back")
                            }
                        },
                        colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface)
                    )
                    ModuleTopTabs(tabs = topTabs, selectedIndex = selectedTab, onSelect = { selectedTab = it })
                }
            }
        },
        floatingActionButton = {
            if (canManageCommittees && selectedTab == 0) {
                FloatingActionButton(
                    onClick = { showCreateSheet = true },
                    containerColor = MaterialTheme.colorScheme.primary,
                    contentColor = MaterialTheme.colorScheme.onPrimary,
                    modifier = Modifier.testTag("committees_create_fab")
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = "Constitute Committee")
                }
            }
        }
    ) { innerPadding ->
        SwipeableTabContent(
            tabCount = topTabs.size,
            selectedIndex = selectedTab,
            onSelectIndex = { selectedTab = it },
            screenKey = "committees",
            modifier = Modifier.padding(innerPadding)
        ) { pageIndex ->
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 84.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                ExpandableSearchFilterSortBar(
                    summaryText = "${filtered.size} of ${committees.size} committees",
                    searchQuery = searchQuery,
                    onSearchChange = { searchQuery = it },
                    searchPlaceholder = "Search committee, chair, order ref, minutes…",
                    filterGroups = listOf(
                        FilterGroupSpec(
                            label = "Committee Kind",
                            options = listOf("All", "Ordinary", "Serious Irregularities", "State Oversight"),
                            selected = kindFilter,
                            onSelect = { kindFilter = it }
                        ),
                        FilterGroupSpec(
                            label = "Meeting Phase",
                            options = listOf("All", "Scheduled", "Agenda Circulated", "Minutes Confirmed"),
                            selected = phaseFilter,
                            onSelect = { phaseFilter = it }
                        )
                    ),
                    sortOptions = listOf("Name (A-Z)", "Members (High-Low)", "Meeting Phase"),
                    selectedSort = sortBy,
                    defaultSort = "Name (A-Z)",
                    onSortSelect = { sortBy = it },
                    onResetAll = {
                        searchQuery = ""
                        kindFilter = "All"
                        phaseFilter = "All"
                        sortBy = "Name (A-Z)"
                    },
                    testTagPrefix = "committees"
                )
            }

            if (filtered.isEmpty()) {
                item {
                    EmptyStateCard(icon = Icons.Rounded.Gavel, title = "No matching committees", subtitle = "Reset filters to view all constituted committees.")
                }
            } else {
                when (pageIndex) {
                    // TAB 0: COMMITTEES DIRECTORY
                    0 -> items(filtered, key = { "c_${it.id}" }) { com ->
                        AuditCard(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(18.dp),
                            elevation = 6.dp,
                            onClick = { selectedCommittee = com }
                        ) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                        StatusBadge(com.kind)
                                        StatusBadge(com.meetingPhase, showDot = true)
                                        if (com.syncState == "PENDING") StatusBadge("Queued")
                                    }
                                    if (com.policyReady) {
                                        Icon(Icons.Rounded.Verified, contentDescription = "Quorum policy ready", tint = AuditStatusColors.Success, modifier = Modifier.size(18.dp))
                                    }
                                }
                                Text(com.name, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                                Text("${com.departmentName} · ${com.orderRef} · ${com.cadence}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Text("Chair: ${com.chairName}", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                                    CodePill("Quorum ${com.quorum}/${com.memberCount}")
                                }
                            }
                        }
                    }

                    // TAB 1: MEETINGS SCHEDULE
                    1 -> items(filtered, key = { "m_${it.id}" }) { com ->
                        AuditCard(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(16.dp),
                            elevation = 6.dp,
                            onClick = { selectedCommittee = com }
                        ) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                        Icon(Icons.Rounded.Event, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                                        Text(com.nextMeetingDate, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
                                    }
                                    StatusBadge(com.meetingPhase, showDot = true)
                                }
                                Text(com.name, style = MaterialTheme.typography.titleMedium)
                                Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Rounded.LocationOn, contentDescription = null, modifier = Modifier.size(15.dp), tint = MaterialTheme.colorScheme.onSurfaceVariant)
                                    Text(com.nextMeetingVenue, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                                Text("Secretary: ${com.secretaryName} · Quorum required: ${com.quorum} of ${com.memberCount}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                    }

                    // TAB 2: PROCEEDINGS & MINUTES REGISTER
                    else -> items(filtered, key = { "p_${it.id}" }) { com ->
                        AuditCard(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(16.dp),
                            elevation = 6.dp,
                            onClick = { selectedCommittee = com }
                        ) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    CodePill(com.orderRef)
                                    StatusBadge(com.meetingPhase)
                                }
                                Text(com.name, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                                Surface(shape = RoundedCornerShape(10.dp), color = MaterialTheme.colorScheme.surfaceVariant, modifier = Modifier.fillMaxWidth()) {
                                    Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Text("Recorded Minutes & Resolutions", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                                        Text(com.latestMinutes, style = MaterialTheme.typography.bodySmall)
                                    }
                                }
                                Text("Tap card to update stage, conflict disclosures, or minutes.", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                    }
                }
            }
        }
        }
    }

    selectedCommittee?.let { com ->
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        var phase by remember { mutableStateOf(com.meetingPhase) }
        var minutes by remember { mutableStateOf(com.latestMinutes) }

        ModalBottomSheet(onDismissRequest = { selectedCommittee = null }, sheetState = sheetState) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 28.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(com.name, style = MaterialTheme.typography.headlineSmall)
                Text("Constitution Order: ${com.orderRef} · Quorum ${com.quorum} of ${com.memberCount}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text("Meeting Stage", style = MaterialTheme.typography.labelLarge)
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(listOf("Scheduled", "Agenda Circulated", "Minutes Confirmed")) { st ->
                        FilterChip(selected = phase == st, onClick = { phase = st }, label = { Text(st) })
                    }
                }
                OutlinedTextField(
                    value = minutes,
                    onValueChange = { minutes = it },
                    label = { Text("Proceedings / Resolutions / Conflict Disclosures") },
                    minLines = 3,
                    modifier = Modifier.fillMaxWidth()
                )
                Button(
                    onClick = {
                        onRecordProceedings(com, phase, minutes)
                        selectedCommittee = null
                    },
                    enabled = canManageCommittees,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Text(if (canManageCommittees) "Record Proceedings & Sync" else "Read-Only Role")
                }
            }
        }
    }

    if (showCreateSheet) {
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        var name by remember { mutableStateOf("") }
        var kind by remember { mutableStateOf("Ordinary") }
        var dept by remember { mutableStateOf("Health & Family Welfare") }
        var chair by remember { mutableStateOf("Director (Department)") }
        var sec by remember { mutableStateOf("Department Coordinator") }

        ModalBottomSheet(onDismissRequest = { showCreateSheet = false }, sheetState = sheetState) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 28.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("Constitute Audit Committee", style = MaterialTheme.typography.headlineSmall)
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Committee Title") }, modifier = Modifier.fillMaxWidth())
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(listOf("Ordinary", "Serious Irregularities", "State Oversight")) { k ->
                        FilterChip(selected = kind == k, onClick = { kind = k }, label = { Text(k) })
                    }
                }
                OutlinedTextField(value = dept, onValueChange = { dept = it }, label = { Text("Department / Scope") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = chair, onValueChange = { chair = it }, label = { Text("Chairperson") }, modifier = Modifier.fillMaxWidth())
                OutlinedTextField(value = sec, onValueChange = { sec = it }, label = { Text("Member Secretary") }, modifier = Modifier.fillMaxWidth())
                Button(
                    onClick = {
                        if (name.isNotBlank()) {
                            onCreateCommittee(name, kind, dept, chair, sec, "Quarterly")
                            showCreateSheet = false
                        }
                    },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Text("Save Committee")
                }
            }
        }
    }
}

// =========================================================================
// 2. PERIODIC RETURNS SCREEN (2 Top Tabs: Department Returns | Directorate & State)
// =========================================================================

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ReturnsScreen(
    returns: List<PeriodicReturnEntity>,
    canApproveReturns: Boolean,
    onAdvanceReturn: (PeriodicReturnEntity, String, String) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    val dark = isDarkSurface()
    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    var searchQuery by rememberSaveable { mutableStateOf("") }
    var statusFilter by rememberSaveable { mutableStateOf("All") }
    var sortBy by rememberSaveable { mutableStateOf("Outstanding Paras") }
    var activeReturn by remember { mutableStateOf<PeriodicReturnEntity?>(null) }

    val filtered = remember(returns, searchQuery, statusFilter, sortBy) {
        val list = returns.filter { ret ->
            val matchesSt = statusFilter == "All" || ret.status == statusFilter
            val matchesQ = searchQuery.isBlank() ||
                ret.departmentName.contains(searchQuery, true) ||
                ret.periodLabel.contains(searchQuery, true) ||
                ret.ownerName.contains(searchQuery, true)
            matchesSt && matchesQ
        }
        when (sortBy) {
            "Recovery Balance" -> list.sortedByDescending { it.recoveryBalanceLakh }
            "Department (A-Z)" -> list.sortedBy { it.departmentName }
            else -> list.sortedByDescending { it.outstandingParas }
        }
    }

    val totalIssued = remember(returns) { returns.sumOf { it.issuedParas } }
    val totalDisposed = remember(returns) { returns.sumOf { it.disposedParas } }
    val totalOutstanding = remember(returns) { returns.sumOf { it.outstandingParas } }
    val totalRecoveryLakh = remember(returns) { returns.sumOf { it.recoveryBalanceLakh } }

    val topTabs = remember(returns.size) {
        listOf(
            ModuleTabSpec("dept_returns", "Department Returns", returns.size),
            ModuleTabSpec("state_consolidation", "Directorate & State")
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
                                Text("Periodic Returns", style = MaterialTheme.typography.titleLarge)
                                Text(
                                    "$totalOutstanding outstanding paras · ${FormatUtils.formatAmountLakh(totalRecoveryLakh)} recovery",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        },
                        navigationIcon = {
                            IconButton(onClick = onBack, modifier = Modifier.testTag("returns_back_btn")) {
                                Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back")
                            }
                        },
                        colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface)
                    )
                    ModuleTopTabs(tabs = topTabs, selectedIndex = selectedTab, onSelect = { selectedTab = it })
                }
            }
        }
    ) { innerPadding ->
        SwipeableTabContent(
            tabCount = topTabs.size,
            selectedIndex = selectedTab,
            onSelectIndex = { selectedTab = it },
            screenKey = "returns",
            modifier = Modifier.padding(innerPadding)
        ) { pageIndex ->
        when (pageIndex) {
            // TAB 0: DEPARTMENT RETURNS
            0 -> {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        ExpandableSearchFilterSortBar(
                            summaryText = "${filtered.size} of ${returns.size} returns",
                            searchQuery = searchQuery,
                            onSearchChange = { searchQuery = it },
                            searchPlaceholder = "Search department, period, owner…",
                            filterGroups = listOf(
                                FilterGroupSpec(
                                    label = "Status",
                                    options = listOf("All", "Draft", "Submitted", "Returned", "Accepted"),
                                    selected = statusFilter,
                                    onSelect = { statusFilter = it }
                                )
                            ),
                            sortOptions = listOf("Outstanding Paras", "Recovery Balance", "Department (A-Z)"),
                            selectedSort = sortBy,
                            defaultSort = "Outstanding Paras",
                            onSortSelect = { sortBy = it },
                            onResetAll = {
                                searchQuery = ""
                                statusFilter = "All"
                                sortBy = "Outstanding Paras"
                            },
                            testTagPrefix = "returns_dept"
                        )
                    }
                    items(filtered, key = { it.id }) { ret ->
                        val disposalPct = if (ret.issuedParas == 0) 100 else ((ret.disposedParas * 100) / ret.issuedParas).coerceIn(0, 100)
                        AuditCard(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(18.dp),
                            elevation = 6.dp,
                            onClick = { activeReturn = ret }
                        ) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                        CodePill(ret.periodLabel)
                                        StatusBadge(ret.status, showDot = true)
                                        if (ret.syncState == "PENDING") StatusBadge("Queued")
                                    }
                                    Text(
                                        text = FormatUtils.formatAmountLakh(ret.recoveryBalanceLakh),
                                        style = MonoCodeStyle,
                                        fontWeight = FontWeight.Bold,
                                        color = if (dark) AuditStatusColors.WarningOnDark else AuditStatusColors.WarningDark
                                    )
                                }
                                Text(ret.departmentName, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                                Text("Owner: ${ret.ownerName} · Due: ${ret.dueDate} · FY ${ret.fiscalYear}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    ReturnStatCell("Issued", "${ret.issuedParas}", MaterialTheme.colorScheme.onSurface)
                                    ReturnStatCell("Disposed", "${ret.disposedParas}", AuditStatusColors.Success)
                                    ReturnStatCell("Outstanding", "${ret.outstandingParas}", AuditStatusColors.Danger)
                                    ReturnStatCell("Disposal %", "$disposalPct%", MaterialTheme.colorScheme.primary)
                                }
                                AuditProgressBar(progressPercent = disposalPct, color = AuditStatusColors.Success)
                                Text(ret.narrative, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                    }
                }
            }

            // TAB 1: DIRECTORATE & STATE CONSOLIDATION (ReturnConsolidation.jsx)
            else -> {
                val stateDisposalPct = if (totalIssued == 0) 100 else (totalDisposed * 100 / totalIssued)
                val byPeriod = remember(returns) { returns.groupBy { it.periodLabel } }
                val acceptedCount = remember(returns) { returns.count { it.status == "Accepted" } }

                LazyColumn(
                    modifier = Modifier.fillMaxSize().padding(innerPadding),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        AuditCard(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(18.dp),
                            elevation = 6.dp,
                            containerColor = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.55f)
                        ) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                        Icon(Icons.Rounded.ReceiptLong, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                                        Text("State-Level Consolidated Position", style = MaterialTheme.typography.titleMedium)
                                    }
                                    CodePill("$acceptedCount/${returns.size} accepted")
                                }
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    ReturnStatCell("Issued", "$totalIssued", MaterialTheme.colorScheme.onSurface)
                                    ReturnStatCell("Disposed", "$totalDisposed", AuditStatusColors.Success)
                                    ReturnStatCell("Outstanding", "$totalOutstanding", AuditStatusColors.Danger)
                                    ReturnStatCell("Disposal %", "$stateDisposalPct%", MaterialTheme.colorScheme.primary)
                                }
                                AuditProgressBar(progressPercent = stateDisposalPct, color = MaterialTheme.colorScheme.primary)
                                Text("Consolidated Recovery Balance: ${FormatUtils.formatAmountLakh(totalRecoveryLakh)}", style = MonoCodeStyle, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                            }
                        }
                    }
                    byPeriod.forEach { (period, periodList) ->
                        item(key = "cons_$period") {
                            val pIssued = periodList.sumOf { it.issuedParas }
                            val pDisposed = periodList.sumOf { it.disposedParas }
                            val pOut = periodList.sumOf { it.outstandingParas }
                            val pRec = periodList.sumOf { it.recoveryBalanceLakh }
                            val pPct = if (pIssued == 0) 100 else (pDisposed * 100 / pIssued)
                            AuditCard(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp), elevation = 6.dp) {
                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                            CodePill(period)
                                            Text("${periodList.size} departments", style = MaterialTheme.typography.titleSmall)
                                        }
                                        Text(FormatUtils.formatAmountLakh(pRec), style = MonoCodeStyle, color = AuditStatusColors.WarningDark)
                                    }
                                    AuditProgressBar(progressPercent = pPct, color = AuditStatusColors.Success)
                                    Text("Issued $pIssued · Disposed $pDisposed · Outstanding $pOut ($pPct% settled)", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                            }
                        }
                    }
                }
            }
        }
        }
    }

    activeReturn?.let { ret ->
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        var narrative by remember { mutableStateOf(ret.narrative) }

        ModalBottomSheet(onDismissRequest = { activeReturn = null }, sheetState = sheetState) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 28.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    CodePill(ret.periodLabel)
                    StatusBadge(ret.status)
                }
                Text(ret.departmentName, style = MaterialTheme.typography.headlineSmall)
                OutlinedTextField(
                    value = narrative,
                    onValueChange = { narrative = it },
                    label = { Text("Submission / Review Narrative") },
                    minLines = 3,
                    modifier = Modifier.fillMaxWidth()
                )
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    if (ret.status in listOf("Draft", "Returned")) {
                        Button(
                            onClick = {
                                onAdvanceReturn(ret, "Submitted", narrative)
                                activeReturn = null
                            },
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Text("Submit Return")
                        }
                    } else if (ret.status == "Submitted" && canApproveReturns) {
                        OutlinedButton(
                            onClick = {
                                onAdvanceReturn(ret, "Returned", narrative)
                                activeReturn = null
                            },
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Text("Return for Revision")
                        }
                        Button(
                            onClick = {
                                onAdvanceReturn(ret, "Accepted", narrative)
                                activeReturn = null
                            },
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(12.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = AuditStatusColors.Success)
                        ) {
                            Text("Accept Return")
                        }
                    } else {
                        OutlinedButton(onClick = { activeReturn = null }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp)) {
                            Text("Close")
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ReturnStatCell(label: String, value: String, color: Color) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, style = MonoMetricStyle.copy(fontSize = 15.sp), color = color)
        Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

// =========================================================================
// 3. USERS & ROLE PERMISSIONS SCREEN (2 Top Tabs: Users | Roles & Permissions)
// =========================================================================

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun UsersPermissionsScreen(
    users: List<UserEntity>,
    rolePermissions: List<RolePermissionEntity>,
    currentUser: UserEntity,
    onTogglePermission: (RolePermissionEntity, String) -> Unit,
    onSwitchUser: (String) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    var userQuery by rememberSaveable { mutableStateOf("") }
    var roleFilter by rememberSaveable { mutableStateOf("All") }
    var userSort by rememberSaveable { mutableStateOf("Name (A-Z)") }
    var selectedRoleKey by rememberSaveable { mutableStateOf(rolePermissions.firstOrNull()?.roleKey ?: "director") }

    val isAdmin = currentUser.role == "admin"

    val allActions = remember {
        listOf(
            "audit.create" to "Create & schedule audits",
            "audit.execute" to "Execute fieldwork checklists",
            "audit.approve" to "Approve & close audits",
            "finding.create" to "Raise audit findings",
            "finding.respond" to "Submit ATR responses",
            "observation.escalate" to "Escalate compliance items",
            "report.approve" to "Approve & finalise reports",
            "team.manage" to "Manage audit teams",
            "committee.manage" to "Manage committees & minutes",
            "return.approve" to "Accept / return periodic returns",
            "analytics.review" to "Review PFMS flagged anomalies"
        )
    }

    val topTabs = remember(users.size, rolePermissions.size) {
        listOf(
            ModuleTabSpec("users", "Users", users.size),
            ModuleTabSpec("roles_permissions", "Roles & Permissions", rolePermissions.size)
        )
    }

    val filteredUsers = remember(users, userQuery, roleFilter, userSort) {
        val list = users.filter { u ->
            val matchesRole = roleFilter == "All" || u.roleLabel.contains(roleFilter, true) || u.role.equals(roleFilter, true)
            val matchesQ = userQuery.isBlank() ||
                u.name.contains(userQuery, true) ||
                u.designation.contains(userQuery, true) ||
                u.email.contains(userQuery, true) ||
                u.district.contains(userQuery, true)
            matchesRole && matchesQ
        }
        when (userSort) {
            "Role" -> list.sortedBy { it.roleLabel }
            "District" -> list.sortedBy { it.district }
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
                                Text("Users & Role Permissions", style = MaterialTheme.typography.titleLarge)
                                Text(
                                    "${users.size} officers · ${rolePermissions.size} RBAC roles",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        },
                        navigationIcon = {
                            IconButton(onClick = onBack, modifier = Modifier.testTag("users_back_btn")) {
                                Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back")
                            }
                        },
                        colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface)
                    )
                    ModuleTopTabs(tabs = topTabs, selectedIndex = selectedTab, onSelect = { selectedTab = it })
                }
            }
        }
    ) { innerPadding ->
        SwipeableTabContent(
            tabCount = topTabs.size,
            selectedIndex = selectedTab,
            onSelectIndex = { selectedTab = it },
            screenKey = "users",
            modifier = Modifier.padding(innerPadding)
        ) { pageIndex ->
        if (pageIndex == 0) {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                item {
                    ExpandableSearchFilterSortBar(
                        summaryText = "${filteredUsers.size} of ${users.size} officers",
                        searchQuery = userQuery,
                        onSearchChange = { userQuery = it },
                        searchPlaceholder = "Search officer name, email, designation, district…",
                        filterGroups = listOf(
                            FilterGroupSpec(
                                label = "Role",
                                options = listOf("All", "admin", "director", "cao", "senior", "junior", "coordinator"),
                                selected = roleFilter,
                                onSelect = { roleFilter = it }
                            )
                        ),
                        sortOptions = listOf("Name (A-Z)", "Role", "District"),
                        selectedSort = userSort,
                        defaultSort = "Name (A-Z)",
                        onSortSelect = { userSort = it },
                        onResetAll = {
                            userQuery = ""
                            roleFilter = "All"
                            userSort = "Name (A-Z)"
                        },
                        testTagPrefix = "users_directory"
                    )
                }
                items(filteredUsers, key = { it.id }) { u ->
                    val isCurrent = u.id == currentUser.id
                    AuditCard(
                        shape = RoundedCornerShape(16.dp),
                        elevation = if (isCurrent) 7.dp else 5.dp,
                        borderColor = if (isCurrent) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline,
                        modifier = Modifier.fillMaxWidth(),
                        onClick = if (!isCurrent) ({ onSwitchUser(u.id) }) else null
                    ) {
                        Row(
                            modifier = Modifier.padding(14.dp),
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            UserAvatar(name = u.name, colorHex = u.avatarColorHex, sizeDp = 42)
                            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Text(u.name, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                                    if (isCurrent) StatusBadge("Active")
                                }
                                Text(u.designation, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
                                Text(
                                    "${u.email} · ${u.district}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            if (!isCurrent) CodePill("Switch")
                        }
                    }
                }
            }
        } else {
            val activeRole = rolePermissions.find { it.roleKey == selectedRoleKey } ?: rolePermissions.firstOrNull()
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                if (!isAdmin) {
                    item {
                        Surface(shape = RoundedCornerShape(12.dp), color = MaterialTheme.colorScheme.primaryContainer, modifier = Modifier.fillMaxWidth()) {
                            Text(
                                "Switch to System Administrator (Arjun Verma) to edit role permissions live.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onPrimaryContainer,
                                modifier = Modifier.padding(12.dp)
                            )
                        }
                    }
                }
                item {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(rolePermissions, key = { it.roleKey }) { rp ->
                            FilterChip(
                                selected = activeRole?.roleKey == rp.roleKey,
                                onClick = { selectedRoleKey = rp.roleKey },
                                label = { Text(rp.roleLabel) },
                                colors = auditFilterChipColors()
                            )
                        }
                    }
                }
                activeRole?.let { rp ->
                    val granted = rp.actionsCsv.split(",").map { it.trim() }.filter { it.isNotBlank() }.toSet()
                    item(key = "card_${rp.roleKey}") {
                        AuditCard(shape = RoundedCornerShape(18.dp), elevation = 6.dp, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(15.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                        Icon(Icons.Rounded.Security, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                                        Text(rp.roleLabel, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                                    }
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                        if (rp.syncState == "PENDING") StatusBadge("Queued")
                                        CodePill("${granted.size}/${allActions.size}")
                                    }
                                }
                                Text(rp.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                allActions.forEach { (key, label) ->
                                    val enabled = key in granted
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                        Text(label, style = MaterialTheme.typography.bodySmall, modifier = Modifier.weight(1f))
                                        Switch(
                                            checked = enabled,
                                            enabled = isAdmin && rp.roleKey != "admin",
                                            onCheckedChange = { onTogglePermission(rp, key) }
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
    }
}

// =========================================================================
// 4. PROJECT GUIDE SCREEN (3 Top Tabs: Pages & Modules | Workflows | Roles)
// =========================================================================

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProjectGuideScreen(
    onNavigateModule: (String) -> Unit,
    onLaunchSingleDemo: (String) -> Unit = {},
    onLaunchAllDemos: () -> Unit = {},
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    var searchQuery by rememberSaveable { mutableStateOf("") }
    var areaFilter by rememberSaveable { mutableStateOf("All") }

    val pagesCatalog = remember {
        listOf(
            GuideModuleItem("Dashboard", "Core", "home", "Executive KPI carousel, PFMS alert spotlight, quick actions, and live offline sync card."),
            GuideModuleItem("Work Inbox", "Core", "inbox", "3 tabs: Pending Work queue, Official Correspondence register, and Notifications feed."),
            GuideModuleItem("Audit Planning", "Planning", "planning", "7 tabs: Annual Plan, Audit Universe, Programme Approval, Risk & Manuals, Calendar, Risk Assessment, and Resources."),
            GuideModuleItem("Audits & Workspace", "Execution", "audits", "6 lifecycle tabs + 10-tab Audit Detail (Overview, Requests, Checklist, Evidence, Findings, Corrective, Workpapers, Review, Paperwork, Discussion)."),
            GuideModuleItem("Findings & Compliance", "Assurance", "findings", "7 tabs: Findings, Objection Register, Open, Escalated, Resolved, All Cases, and Comms Log."),
            GuideModuleItem("Analytics & PFMS", "Assurance", "analytics", "4 tabs: Overview, Official Metrics, 5×5 Risk Matrix, and Flagged Payments triage."),
            GuideModuleItem("Documents, Rules & Reports", "Knowledge", "docs", "4 tabs: Offline-capable Documents Vault, Bilingual Rules & GOs, Reports workflow, and Templates."),
            GuideModuleItem("Departments & Units", "Governance", "departments", "3 tabs: Department List, Office Directory, and System Study reviews."),
            GuideModuleItem("Audit Committees", "Governance", "committees", "3 tabs: Committees, Meetings schedule, and Proceedings minutes."),
            GuideModuleItem("Periodic Returns", "Governance", "returns", "2 tabs: Department Returns and Directorate & State consolidation."),
            GuideModuleItem("Settings & Offline", "Admin", "settings", "5 tabs: Offline & Sync (with offline document downloads), General, Notifications, Data & Retention, Developer & Integrations.")
        )
    }

    val playbooks = remember {
        listOf(
            GuidePlaybook("01", "Offline-First Fieldwork & Sync", "settings", "Open Offline Settings", "Every audit, finding, compliance item, committee record, and return is stored locally in Room SQLite. Toggle Work Offline Mode in Settings to inspect or update records with zero network; edits queue in the Sync Outbox and sync automatically on reconnect."),
            GuidePlaybook("02", "Download Documents for Offline Reading", "docs", "Open Documents Vault", "Turn on 'Make Documents Available Offline' in Settings or tap the download icon on any Guideline, Policy, Circular, or Report. Downloaded files remain readable offline."),
            GuidePlaybook("03", "Annual Audit Planning & Risk Universe", "planning", "Open Audit Planning", "Manage the 7 Planning tabs: Annual Plan, Audit Universe DDO register, Programme Approval workflow, Risk & Manuals checkpoints, Month/FY Calendar, Risk Recalculation, and Officer Resources."),
            GuidePlaybook("04", "10-Tab Audit Field Execution", "audits", "Open Audits", "Open any audit to run Record Requests, interactive Checklists, frozen Evidence, Findings, Corrective Actions, Workpapers, Quality Review gates, bilingual Paperwork, and Field Discussion."),
            GuidePlaybook("05", "Analytics, Official Metrics & PFMS Triage", "analytics", "Open Analytics", "Inspect Directorate Official Metrics, tap any cell in the 5×5 Risk Matrix, and Accept or reject False Positives in Flagged Payments."),
            GuidePlaybook("06", "Committees, Periodic Returns & RBAC", "committees", "Open Committees", "Record Ordinary / SIC / Oversight committee proceedings, consolidate Q2/Q3 returns, and edit live RBAC switches as System Administrator.")
        )
    }

    val roleGuides = remember {
        listOf(
            Triple("System Administrator", "Full Platform Governance", "Manage users, customize live RBAC permission matrix, inspect activity & login audit trail, configure retention & integrations."),
            Triple("Director of Internal Audit", "Statutory Head", "Approve Annual Audit Programmes, oversee state-level Periodic Return consolidation, chair Oversight Committees, approve final reports."),
            Triple("Chief Audit Officer (CAO)", "Review & Quality Control", "Review Under-Review audits, approve Working Papers, triage PFMS payment anomalies, escalate overdue ATR compliance items."),
            Triple("Senior Auditor", "Field Team Lead", "Lead field engagements, issue Record Requisitions, execute Checklists, log frozen Evidence, raise quantified Findings, draft Reports."),
            Triple("Junior Auditor", "Field Execution Support", "Execute assigned checklist procedures, attach working papers & evidence, post field discussion updates—even offline."),
            Triple("Department Coordinator", "Auditee Liaison", "Fulfill Record Requests, submit Department ATR responses to findings, file quarterly Periodic Returns.")
        )
    }

    val topTabs = remember(pagesCatalog.size, playbooks.size, roleGuides.size) {
        listOf(
            ModuleTabSpec("pages", "Pages & Modules", pagesCatalog.size),
            ModuleTabSpec("workflows", "Workflows", playbooks.size),
            ModuleTabSpec("roles", "Roles", roleGuides.size)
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
                                Text("Project Guide & Handbook", style = MaterialTheme.typography.titleLarge)
                                Text(
                                    "Modules, end-to-end workflows & RBAC roles",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        },
                        navigationIcon = {
                            IconButton(onClick = onBack, modifier = Modifier.testTag("guide_back_btn")) {
                                Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back")
                            }
                        },
                        colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface)
                    )
                    ModuleTopTabs(tabs = topTabs, selectedIndex = selectedTab, onSelect = { selectedTab = it })
                }
            }
        }
    ) { innerPadding ->
        val allWorkflows = WorkflowDemoCatalog.allWorkflows
        val dark = isDarkSurface()
        SwipeableTabContent(
            tabCount = topTabs.size,
            selectedIndex = selectedTab,
            onSelectIndex = { selectedTab = it },
            screenKey = "guide",
            modifier = Modifier.padding(innerPadding)
        ) { pageIndex ->
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    ExpandableSearchFilterSortBar(
                        summaryText = when (pageIndex) {
                            0 -> "${pagesCatalog.size} AMS modules documented"
                            1 -> "${allWorkflows.size} interactive workflow demos"
                            else -> "${roleGuides.size} governance roles"
                        },
                        searchQuery = searchQuery,
                        onSearchChange = { searchQuery = it },
                        searchPlaceholder = "Search pages, workflows, offline sync, roles…",
                        filterGroups = if (pageIndex == 0) listOf(
                            FilterGroupSpec(
                                label = "Area",
                                options = listOf("All", "Core", "Planning", "Execution", "Assurance", "Knowledge", "Governance", "Admin"),
                                selected = areaFilter,
                                onSelect = { areaFilter = it }
                            )
                        ) else emptyList(),
                        onResetAll = {
                            searchQuery = ""
                            areaFilter = "All"
                        },
                        testTagPrefix = "guide"
                    )
                }
                when (pageIndex) {
                    0 -> {
                        val filteredPages = pagesCatalog.filter { p ->
                            val matchesArea = areaFilter == "All" || p.area == areaFilter
                            val matchesQ = searchQuery.isBlank() || p.name.contains(searchQuery, true) || p.summary.contains(searchQuery, true)
                            matchesArea && matchesQ
                        }
                        items(filteredPages, key = { it.name }) { mod ->
                            AuditCard(shape = RoundedCornerShape(16.dp), elevation = 6.dp, modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                        Text(mod.name, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                                        CodePill(mod.area)
                                    }
                                    Text(mod.summary, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    OutlinedButton(onClick = { onNavigateModule(mod.moduleKey) }, shape = RoundedCornerShape(10.dp)) {
                                        Icon(Icons.AutoMirrored.Rounded.MenuBook, contentDescription = null, modifier = Modifier.size(16.dp))
                                        Spacer(Modifier.width(6.dp))
                                        Text("Open ${mod.name}")
                                    }
                                }
                            }
                        }
                    }
                    1 -> {
                        item {
                            Button(
                                onClick = onLaunchAllDemos,
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(48.dp)
                                    .testTag("guide_demo_all_btn")
                            ) {
                                Icon(Icons.Rounded.PlaylistPlay, contentDescription = null, modifier = Modifier.size(20.dp))
                                Spacer(Modifier.width(8.dp))
                                Text("Demo All ${allWorkflows.size} Workflows (Live Auto-Play)", fontWeight = FontWeight.Bold)
                            }
                        }
                        val filteredWorkflows = allWorkflows.filter { wf ->
                            searchQuery.isBlank() ||
                                wf.title.contains(searchQuery, true) ||
                                wf.intro.contains(searchQuery, true) ||
                                wf.roles.any { it.contains(searchQuery, true) }
                        }
                        items(filteredWorkflows, key = { it.id }) { wf ->
                            val set = wf.tone.colors
                            val iconBg = if (dark) set.iconBgDark else set.iconBgLight
                            val ink = if (dark) set.inkDark else set.inkLight
                            AuditCard(shape = RoundedCornerShape(18.dp), elevation = 6.dp, modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(15.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Row(
                                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                            modifier = Modifier.weight(1f)
                                        ) {
                                            Box(
                                                modifier = Modifier
                                                    .size(34.dp)
                                                    .clip(RoundedCornerShape(10.dp))
                                                    .background(iconBg),
                                                contentAlignment = Alignment.Center
                                            ) {
                                                Icon(Icons.Rounded.PlayCircle, contentDescription = null, tint = ink, modifier = Modifier.size(20.dp))
                                            }
                                            Text(wf.title, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                                        }
                                        CodePill("${wf.steps.size} steps")
                                    }
                                    Text(wf.intro, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(
                                            text = "${wf.roles.joinToString(" · ")} · ${wf.duration}",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.primary,
                                            modifier = Modifier.weight(1f)
                                        )
                                        Button(
                                            onClick = { onLaunchSingleDemo(wf.id) },
                                            shape = RoundedCornerShape(10.dp),
                                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                                            modifier = Modifier.testTag("guide_run_demo_${wf.id}")
                                        ) {
                                            Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                                            Spacer(Modifier.width(4.dp))
                                            Text("Demo", style = MaterialTheme.typography.labelMedium)
                                        }
                                    }
                                }
                            }
                        }
                    }
                    else -> {
                        val filteredRoles = roleGuides.filter {
                            searchQuery.isBlank() || it.first.contains(searchQuery, true) || it.third.contains(searchQuery, true)
                        }
                        items(filteredRoles, key = { it.first }) { (roleName, scope, desc) ->
                            AuditCard(shape = RoundedCornerShape(16.dp), elevation = 6.dp, modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                        Text(roleName, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                                        StatusBadge(scope)
                                    }
                                    Text(desc, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

private data class GuideModuleItem(
    val name: String,
    val area: String,
    val moduleKey: String,
    val summary: String
)

private data class GuidePlaybook(
    val step: String,
    val title: String,
    val moduleKey: String,
    val actionLabel: String,
    val summary: String
)

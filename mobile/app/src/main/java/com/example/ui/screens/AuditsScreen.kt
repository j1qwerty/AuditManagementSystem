package com.example.ui.screens

import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Archive
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.CheckCircleOutline
import androidx.compose.material.icons.rounded.EventNote
import androidx.compose.material.icons.rounded.FolderCopy
import androidx.compose.material.icons.rounded.PendingActions
import androidx.compose.material.icons.rounded.PersonOutline
import androidx.compose.material.icons.rounded.RateReview
import androidx.compose.material.icons.rounded.SearchOff
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.AuditEntity
import com.example.data.DepartmentEntity
import com.example.data.UserEntity
import com.example.ui.components.AuditCard
import com.example.ui.components.AuditProgressBar
import com.example.ui.components.CodePill
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.ExpandableSearchFilterSortBar
import com.example.ui.components.FilterGroupSpec
import com.example.ui.components.ModuleTabSpec
import com.example.ui.components.ModuleTopTabs
import com.example.ui.components.PastelStatCard
import com.example.ui.components.PastelTone
import com.example.ui.components.StatusBadge
import com.example.ui.components.SwipeableTabContent
import com.example.ui.components.demoHighlight
import com.example.ui.theme.AuditStatusColors
import com.example.ui.theme.MonoCodeStyle
import com.example.ui.theme.MonoMetricStyle

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AuditsScreen(
    audits: List<AuditEntity>,
    departments: List<DepartmentEntity>,
    users: List<UserEntity>,
    canCreateAudit: Boolean,
    onOpenAudit: (String) -> Unit,
    onCreateAudit: (
        title: String,
        type: String,
        department: DepartmentEntity,
        priority: String,
        leadAuditor: UserEntity,
        budgetLakh: Double
    ) -> Unit
) {
    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    var query by rememberSaveable { mutableStateOf("") }
    var typeFilter by rememberSaveable { mutableStateOf("All") }
    var priorityFilter by rememberSaveable { mutableStateOf("All") }
    var deptFilter by rememberSaveable { mutableStateOf("All") }
    var sortBy by rememberSaveable { mutableStateOf("Risk Score (High-Low)") }
    var showCreateSheet by remember { mutableStateOf(false) }

    val inProgressCount = remember(audits) { audits.count { it.status == "In Progress" } }
    val underReviewCount = remember(audits) { audits.count { it.status == "Under Review" } }
    val upcomingCount = remember(audits) { audits.count { it.status == "Planned" || it.status == "Scheduled" } }
    val completedCount = remember(audits) { audits.count { it.status == "Completed" } }
    val closedCount = remember(audits) { audits.count { it.status == "Closed" } }

    val lifecycleTabs = remember(audits.size, inProgressCount, underReviewCount, upcomingCount, completedCount, closedCount) {
        listOf(
            ModuleTabSpec("all", "All", audits.size),
            ModuleTabSpec("in_progress", "In Progress", inProgressCount),
            ModuleTabSpec("under_review", "Under Review", underReviewCount),
            ModuleTabSpec("upcoming", "Upcoming", upcomingCount),
            ModuleTabSpec("completed", "Completed", completedCount),
            ModuleTabSpec("closed", "Closed", closedCount)
        )
    }

    val deptOptions = remember(departments) { listOf("All") + departments.map { it.name } }

    val filtered = remember(audits, selectedTab, query, typeFilter, priorityFilter, deptFilter, sortBy) {
        val list = audits.filter { audit ->
            val matchesTab = when (selectedTab) {
                1 -> audit.status == "In Progress"
                2 -> audit.status == "Under Review"
                3 -> audit.status == "Planned" || audit.status == "Scheduled"
                4 -> audit.status == "Completed"
                5 -> audit.status == "Closed"
                else -> true
            }
            val matchesType = typeFilter == "All" || audit.type == typeFilter
            val matchesPrio = priorityFilter == "All" || audit.priority == priorityFilter
            val matchesDept = deptFilter == "All" || audit.departmentName == deptFilter
            val matchesQuery = query.isBlank() ||
                audit.title.contains(query, ignoreCase = true) ||
                audit.code.contains(query, ignoreCase = true) ||
                audit.departmentName.contains(query, ignoreCase = true) ||
                audit.leadAuditorName.contains(query, ignoreCase = true)
            matchesTab && matchesType && matchesPrio && matchesDept && matchesQuery
        }
        when (sortBy) {
            "Progress (High-Low)" -> list.sortedByDescending { it.progress }
            "Budget (High-Low)" -> list.sortedByDescending { it.allocatedBudgetLakh }
            "Start Date" -> list.sortedBy { it.startDate }
            "Title (A-Z)" -> list.sortedBy { it.title }
            else -> list.sortedByDescending { it.riskScore }
        }
    }

    Box(modifier = Modifier.fillMaxSize()) {
        Column(modifier = Modifier.fillMaxSize()) {
            ModuleTopTabs(
                tabs = lifecycleTabs,
                selectedIndex = selectedTab,
                onSelect = { selectedTab = it }
            )

            SwipeableTabContent(
                tabCount = lifecycleTabs.size,
                selectedIndex = selectedTab,
                onSelectIndex = { selectedTab = it },
                screenKey = "audits",
                modifier = Modifier.weight(1f)
            ) { pageIndex ->
                val pageFiltered = remember(audits, pageIndex, query, typeFilter, priorityFilter, deptFilter, sortBy) {
                    val list = audits.filter { audit ->
                        val matchesTab = when (pageIndex) {
                            1 -> audit.status == "In Progress"
                            2 -> audit.status == "Under Review"
                            3 -> audit.status == "Planned" || audit.status == "Scheduled"
                            4 -> audit.status == "Completed"
                            5 -> audit.status == "Closed"
                            else -> true
                        }
                        val matchesType = typeFilter == "All" || audit.type == typeFilter
                        val matchesPrio = priorityFilter == "All" || audit.priority == priorityFilter
                        val matchesDept = deptFilter == "All" || audit.departmentName == deptFilter
                        val matchesQuery = query.isBlank() ||
                            audit.title.contains(query, ignoreCase = true) ||
                            audit.code.contains(query, ignoreCase = true) ||
                            audit.departmentName.contains(query, ignoreCase = true) ||
                            audit.leadAuditorName.contains(query, ignoreCase = true)
                        matchesTab && matchesType && matchesPrio && matchesDept && matchesQuery
                    }
                    when (sortBy) {
                        "Progress (High-Low)" -> list.sortedByDescending { it.progress }
                        "Budget (High-Low)" -> list.sortedByDescending { it.allocatedBudgetLakh }
                        "Start Date" -> list.sortedBy { it.startDate }
                        "Title (A-Z)" -> list.sortedBy { it.title }
                        else -> list.sortedByDescending { it.riskScore }
                    }
                }

                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 88.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    // 2-Row Non-Scrolling Pastel Stat Grid (All 6 Stats Visible At Once)
                    item {
                        val avgProgress = if (audits.isEmpty()) 0 else audits.map { it.progress }.average().toInt()
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .demoHighlight("audits_kpi_grid", RoundedCornerShape(18.dp)),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                PastelStatCard(
                                    label = "Total Audits",
                                    value = "${audits.size}",
                                    subtitle = "$avgProgress% avg",
                                    icon = Icons.Rounded.FolderCopy,
                                    tone = PastelTone.Lavender,
                                    selected = selectedTab == 0,
                                    onClick = { selectedTab = 0 },
                                    modifier = Modifier.weight(1f),
                                    testTag = "audits_stat_total"
                                )
                                PastelStatCard(
                                    label = "In Progress",
                                    value = "$inProgressCount",
                                    subtitle = "Fieldwork",
                                    icon = Icons.Rounded.PendingActions,
                                    tone = PastelTone.Sky,
                                    selected = selectedTab == 1,
                                    onClick = { selectedTab = 1 },
                                    modifier = Modifier.weight(1f),
                                    testTag = "audits_stat_progress"
                                )
                                PastelStatCard(
                                    label = "In Review",
                                    value = "$underReviewCount",
                                    subtitle = "QA Desk",
                                    icon = Icons.Rounded.RateReview,
                                    tone = PastelTone.Apricot,
                                    selected = selectedTab == 2,
                                    onClick = { selectedTab = 2 },
                                    modifier = Modifier.weight(1f),
                                    testTag = "audits_stat_review"
                                )
                            }
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                PastelStatCard(
                                    label = "Upcoming",
                                    value = "$upcomingCount",
                                    subtitle = "Planned",
                                    icon = Icons.Rounded.EventNote,
                                    tone = PastelTone.Periwinkle,
                                    selected = selectedTab == 3,
                                    onClick = { selectedTab = 3 },
                                    modifier = Modifier.weight(1f),
                                    testTag = "audits_stat_upcoming"
                                )
                                PastelStatCard(
                                    label = "Completed",
                                    value = "$completedCount",
                                    subtitle = "Approved",
                                    icon = Icons.Rounded.CheckCircleOutline,
                                    tone = PastelTone.Mint,
                                    selected = selectedTab == 4,
                                    onClick = { selectedTab = 4 },
                                    modifier = Modifier.weight(1f),
                                    testTag = "audits_stat_completed"
                                )
                                PastelStatCard(
                                    label = "Closed",
                                    value = "$closedCount",
                                    subtitle = "Archived",
                                    icon = Icons.Rounded.Archive,
                                    tone = PastelTone.Rose,
                                    selected = selectedTab == 5,
                                    onClick = { selectedTab = 5 },
                                    modifier = Modifier.weight(1f),
                                    testTag = "audits_stat_closed"
                                )
                            }
                        }
                    }

                    // Expandable Icon Search / Filter / Sort / Icon-Only Reset Bar
                    item {
                        ExpandableSearchFilterSortBar(
                            summaryText = "${pageFiltered.size} of ${audits.size} audits shown",
                            searchQuery = query,
                            onSearchChange = { query = it },
                            searchPlaceholder = "Search code, title, department, lead…",
                            filterGroups = listOf(
                                FilterGroupSpec(
                                    label = "Audit Type",
                                    options = listOf("All", "Financial", "Performance", "Compliance", "IT", "Forensic"),
                                    selected = typeFilter,
                                    onSelect = { typeFilter = it }
                                ),
                                FilterGroupSpec(
                                    label = "Priority",
                                    options = listOf("All", "Critical", "High", "Medium", "Low"),
                                    selected = priorityFilter,
                                    onSelect = { priorityFilter = it }
                                ),
                                FilterGroupSpec(
                                    label = "Department",
                                    options = deptOptions,
                                    selected = deptFilter,
                                    onSelect = { deptFilter = it }
                                )
                            ),
                            sortOptions = listOf("Risk Score (High-Low)", "Progress (High-Low)", "Budget (High-Low)", "Start Date", "Title (A-Z)"),
                            selectedSort = sortBy,
                            defaultSort = "Risk Score (High-Low)",
                            onSortSelect = { sortBy = it },
                            onResetAll = {
                                query = ""
                                typeFilter = "All"
                                priorityFilter = "All"
                                deptFilter = "All"
                                sortBy = "Risk Score (High-Low)"
                            },
                            testTagPrefix = "audits"
                        )
                    }

                    if (pageFiltered.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.SearchOff,
                                title = "No matching audits",
                                subtitle = "Adjust your search, lifecycle tab, or filters.",
                                actionLabel = "Reset filters",
                                onActionClick = {
                                    selectedTab = 0
                                    query = ""
                                    typeFilter = "All"
                                    priorityFilter = "All"
                                    deptFilter = "All"
                                    sortBy = "Risk Score (High-Low)"
                                }
                            )
                        }
                    } else {
                        items(pageFiltered, key = { it.id }) { audit ->
                            AuditItemCard(audit = audit, onClick = { onOpenAudit(audit.id) })
                        }
                    }
                }
            }
        }

        if (canCreateAudit && departments.isNotEmpty() && users.isNotEmpty()) {
            FloatingActionButton(
                onClick = { showCreateSheet = true },
                containerColor = MaterialTheme.colorScheme.primary,
                contentColor = MaterialTheme.colorScheme.onPrimary,
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .padding(18.dp)
                    .demoHighlight("audits_create_fab", RoundedCornerShape(16.dp))
                    .testTag("create_audit_fab")
            ) {
                Icon(Icons.Rounded.Add, contentDescription = "Create new audit")
            }
        }
    }

    if (showCreateSheet && departments.isNotEmpty() && users.isNotEmpty()) {
        CreateAuditBottomSheet(
            departments = departments,
            users = users.filter { it.role in listOf("senior", "cao", "admin") }.ifEmpty { users },
            onDismiss = { showCreateSheet = false },
            onCreate = { title, type, dept, priority, lead, budget ->
                onCreateAudit(title, type, dept, priority, lead, budget)
                showCreateSheet = false
            }
        )
    }
}

@Composable
private fun AuditKpiChip(label: String, value: String, accent: Color) {
    AuditCard(
        modifier = Modifier.width(106.dp),
        shape = RoundedCornerShape(14.dp),
        elevation = 5.dp
    ) {
        Column(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 10.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(value, style = MonoMetricStyle.copy(fontSize = 18.sp), color = accent)
            Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1)
        }
    }
}

@Composable
private fun AuditItemCard(audit: AuditEntity, onClick: () -> Unit) {
    AuditCard(
        modifier = Modifier
            .fillMaxWidth()
            .testTag("audit_card_${audit.id}"),
        shape = RoundedCornerShape(16.dp),
        elevation = 6.dp,
        onClick = onClick
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    CodePill(audit.code)
                    StatusBadge(label = audit.type)
                    StatusBadge(label = audit.status, showDot = true)
                }
                if (audit.syncState == "PENDING") {
                    StatusBadge(label = "Queued")
                }
            }

            Text(
                text = audit.title,
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onSurface,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis
            )

            Text(
                text = audit.departmentName,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.primary
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Icon(
                        Icons.Rounded.PersonOutline,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(14.dp)
                    )
                    Text(
                        text = audit.leadAuditorName,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Icon(
                        Icons.Rounded.CalendarMonth,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(14.dp)
                    )
                    Text(
                        text = "${audit.startDate} – ${audit.endDate}",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                AuditProgressBar(
                    progressPercent = audit.progress,
                    color = when (audit.status) {
                        "Completed", "Closed" -> AuditStatusColors.Success
                        "Under Review" -> AuditStatusColors.Warning
                        else -> MaterialTheme.colorScheme.primary
                    },
                    modifier = Modifier.weight(1f)
                )
                Text(
                    text = "${audit.progress}%",
                    style = MonoCodeStyle,
                    color = MaterialTheme.colorScheme.onSurface
                )
                StatusBadge(label = audit.priority)
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun CreateAuditBottomSheet(
    departments: List<DepartmentEntity>,
    users: List<UserEntity>,
    onDismiss: () -> Unit,
    onCreate: (String, String, DepartmentEntity, String, UserEntity, Double) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var selectedType by remember { mutableStateOf("Financial") }
    var selectedPriority by remember { mutableStateOf("High") }
    var selectedDept by remember { mutableStateOf(departments.first()) }
    var selectedLead by remember { mutableStateOf(users.first()) }
    var budgetText by remember { mutableStateOf("9.5") }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text("Schedule New Audit", style = MaterialTheme.typography.headlineSmall)
            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text("Audit Title") },
                placeholder = { Text("e.g., Compliance Audit of District Procurement") },
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp)
            )

            Text("Audit Type", style = MaterialTheme.typography.labelLarge)
            Row(
                modifier = Modifier.horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                listOf("Financial", "Performance", "Compliance", "IT", "Forensic").forEach { t ->
                    FilterChip(
                        selected = selectedType == t,
                        onClick = { selectedType = t },
                        label = { Text(t) }
                    )
                }
            }

            Text("Department", style = MaterialTheme.typography.labelLarge)
            Row(
                modifier = Modifier.horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                departments.forEach { d ->
                    FilterChip(
                        selected = selectedDept.id == d.id,
                        onClick = { selectedDept = d },
                        label = { Text(d.code) }
                    )
                }
            }

            Text("Priority", style = MaterialTheme.typography.labelLarge)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("Critical", "High", "Medium", "Low").forEach { p ->
                    FilterChip(
                        selected = selectedPriority == p,
                        onClick = { selectedPriority = p },
                        label = { Text(p) }
                    )
                }
            }

            Text("Lead Auditor", style = MaterialTheme.typography.labelLarge)
            Row(
                modifier = Modifier.horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                users.forEach { u ->
                    FilterChip(
                        selected = selectedLead.id == u.id,
                        onClick = { selectedLead = u },
                        label = { Text(u.name) }
                    )
                }
            }

            OutlinedTextField(
                value = budgetText,
                onValueChange = { budgetText = it },
                label = { Text("Allocated Budget (₹ Lakh)") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp)
            )

            Spacer(Modifier.height(4.dp))
            Button(
                onClick = {
                    onCreate(
                        title.trim(),
                        selectedType,
                        selectedDept,
                        selectedPriority,
                        selectedLead,
                        budgetText.toDoubleOrNull() ?: 8.0
                    )
                },
                enabled = title.isNotBlank(),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
                    .testTag("submit_new_audit_btn"),
                shape = RoundedCornerShape(14.dp)
            ) {
                Text("Add to Annual Plan")
            }
        }
    }
}

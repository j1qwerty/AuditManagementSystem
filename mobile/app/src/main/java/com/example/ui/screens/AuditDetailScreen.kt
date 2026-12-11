package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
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
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AssignmentTurnedIn
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.FolderOpen
import androidx.compose.material.icons.rounded.Gavel
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.MailOutline
import androidx.compose.material.icons.rounded.OfflinePin
import androidx.compose.material.icons.rounded.PendingActions
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.RemoveCircleOutline
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.AuditCommentEntity
import com.example.data.AuditEntity
import com.example.data.ChecklistItemEntity
import com.example.data.EvidenceEntity
import com.example.data.FindingEntity
import com.example.data.ObservationEntity
import com.example.data.WorkpaperEntity
import com.example.ui.components.AuditCard
import com.example.ui.components.AuditProgressBar
import com.example.ui.components.CodePill
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.ExpandableSearchFilterSortBar
import com.example.ui.components.FilterGroupSpec
import com.example.ui.components.FormatUtils
import com.example.ui.components.ModuleTabSpec
import com.example.ui.components.ModuleTopTabs
import com.example.ui.components.StatusBadge
import com.example.ui.components.SwipeableTabContent
import com.example.ui.components.auditFilterChipColors
import com.example.ui.components.auditSearchFieldColors
import com.example.ui.theme.AuditStatusColors
import com.example.ui.theme.MonoCodeStyle

private data class RecordRequestEntry(
    val id: String,
    val refNo: String,
    val itemTitle: String,
    val dueDate: String,
    val status: String, // Pending, Fulfilled, Partial
    val sharedDocsCount: Int
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AuditDetailScreen(
    audit: AuditEntity,
    checklist: List<ChecklistItemEntity>,
    findings: List<FindingEntity>,
    workpapers: List<WorkpaperEntity>,
    evidence: List<EvidenceEntity>,
    comments: List<AuditCommentEntity>,
    observations: List<ObservationEntity> = emptyList(),
    canExecute: Boolean,
    canApprove: Boolean,
    onBack: () -> Unit,
    onToggleChecklist: (ChecklistItemEntity) -> Unit,
    onUpdateAuditStatus: (String) -> Unit,
    onCreateFinding: (title: String, category: String, severity: String, amountLakh: Double, desc: String) -> Unit,
    onAddWorkpaper: (refCode: String, title: String, remarks: String) -> Unit,
    onAddEvidence: (name: String, desc: String) -> Unit,
    onAddComment: (String) -> Unit
) {
    BackHandler(onBack = onBack)

    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    var showNewFindingSheet by remember { mutableStateOf(false) }
    var showNewWorkpaperSheet by remember { mutableStateOf(false) }
    var showNewEvidenceSheet by remember { mutableStateOf(false) }
    var showNewRequestSheet by remember { mutableStateOf(false) }
    var commentDraft by remember { mutableStateOf("") }

    // Record Requests register for this audit
    val recordRequests = remember(audit.id) {
        mutableStateListOf(
            RecordRequestEntry("req-1", "REQ-${audit.code}-01", "Cash Book, Treasury Bill Register & Bank Reconciliation Statements", "08 Mar 2026", "Fulfilled", 4),
            RecordRequestEntry("req-2", "REQ-${audit.code}-02", "Procurement Tender Files & Comparative Statement Approvals (FY 25-26)", "12 Mar 2026", "Partial", 2),
            RecordRequestEntry("req-3", "REQ-${audit.code}-03", "Grant-in-Aid Utilisation Certificates (Rule 238) & PFMS Scrolls", "16 Mar 2026", "Pending", 0)
        )
    }

    val auditObservations = remember(observations, audit.id) {
        observations.filter { it.auditId == audit.id }
    }

    // All 10 tabs from AuditDetail.jsx
    val tabs = remember(
        recordRequests.size,
        checklist.size,
        evidence.size,
        findings.size,
        auditObservations.size,
        workpapers.size,
        comments.size
    ) {
        listOf(
            ModuleTabSpec("overview", "Overview"),
            ModuleTabSpec("requests", "Requests", recordRequests.size),
            ModuleTabSpec("checklist", "Checklist", checklist.size),
            ModuleTabSpec("evidence", "Evidence", evidence.size),
            ModuleTabSpec("findings", "Findings", findings.size),
            ModuleTabSpec("corrective", "Corrective", auditObservations.size),
            ModuleTabSpec("workpapers", "Workpapers", workpapers.size),
            ModuleTabSpec("review", "Review"),
            ModuleTabSpec("paperwork", "Paperwork"),
            ModuleTabSpec("discussion", "Discussion", comments.size)
        )
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        // Header strip
        Surface(
            color = MaterialTheme.colorScheme.surface,
            shadowElevation = 4.dp,
            tonalElevation = 0.dp,
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    IconButton(
                        onClick = onBack,
                        modifier = Modifier.testTag("audit_detail_back_btn")
                    ) {
                        Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back to audits")
                    }
                    Column(modifier = Modifier.weight(1f)) {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            CodePill(audit.code)
                            StatusBadge(label = audit.status, showDot = true)
                            if (audit.syncState == "PENDING") {
                                StatusBadge(label = "Queued")
                            }
                        }
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = audit.title,
                            style = MaterialTheme.typography.titleMedium,
                            maxLines = 2
                        )
                    }
                }
                Spacer(Modifier.height(8.dp))
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.padding(horizontal = 6.dp)
                ) {
                    AuditProgressBar(progressPercent = audit.progress, modifier = Modifier.weight(1f))
                    Text(
                        text = "${audit.progress}%",
                        style = MonoCodeStyle,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
        }

        // All 10 Top Tabs
        ModuleTopTabs(
            tabs = tabs,
            selectedIndex = selectedTab,
            onSelect = { selectedTab = it }
        )

        SwipeableTabContent(
            tabCount = tabs.size,
            selectedIndex = selectedTab,
            onSelectIndex = { selectedTab = it },
            screenKey = "audit_detail",
            modifier = Modifier.weight(1f)
        ) { pageIndex ->
            when (pageIndex) {
                0 -> OverviewTab(
                    audit = audit,
                    canApprove = canApprove,
                    canExecute = canExecute,
                    onUpdateStatus = onUpdateAuditStatus
                )
                1 -> RecordRequestsTab(
                    requests = recordRequests,
                    canExecute = canExecute,
                    onAddRequest = { showNewRequestSheet = true },
                    onMarkFulfilled = { req ->
                        val idx = recordRequests.indexOfFirst { it.id == req.id }
                        if (idx >= 0) {
                            recordRequests[idx] = req.copy(status = "Fulfilled", sharedDocsCount = req.sharedDocsCount + 1)
                        }
                    }
                )
                2 -> ChecklistTab(
                    items = checklist,
                    canExecute = canExecute,
                    onToggle = onToggleChecklist
                )
                3 -> EvidenceTab(
                    evidence = evidence,
                    canAdd = canExecute,
                    onAddEvidenceClick = { showNewEvidenceSheet = true }
                )
                4 -> AuditFindingsTab(
                    findings = findings,
                    canRaise = canExecute,
                    onRaiseClick = { showNewFindingSheet = true }
                )
                5 -> CorrectiveActionsTab(
                    observations = auditObservations,
                    findings = findings
                )
                6 -> WorkpapersTab(
                    workpapers = workpapers,
                    canAdd = canExecute,
                    onAddWorkpaperClick = { showNewWorkpaperSheet = true }
                )
                7 -> ReviewAndApprovalTab(
                    audit = audit,
                    checklist = checklist,
                    workpapers = workpapers,
                    findings = findings,
                    canExecute = canExecute,
                    canApprove = canApprove,
                    onUpdateStatus = onUpdateAuditStatus
                )
                8 -> AuditPaperworkTab(audit = audit)
                else -> DiscussionTab(
                    comments = comments,
                    draft = commentDraft,
                    onDraftChange = { commentDraft = it },
                    onSend = {
                        if (commentDraft.isNotBlank()) {
                            onAddComment(commentDraft)
                            commentDraft = ""
                        }
                    }
                )
            }
        }
    }

    if (showNewFindingSheet) {
        RaiseFindingSheet(
            auditCode = audit.code,
            onDismiss = { showNewFindingSheet = false },
            onSave = { title, cat, sev, amt, desc ->
                onCreateFinding(title, cat, sev, amt, desc)
                showNewFindingSheet = false
            }
        )
    }

    if (showNewWorkpaperSheet) {
        AddWorkpaperSheet(
            nextRef = "WP-G-0${workpapers.size + 1}",
            onDismiss = { showNewWorkpaperSheet = false },
            onSave = { ref, title, remarks ->
                onAddWorkpaper(ref, title, remarks)
                showNewWorkpaperSheet = false
            }
        )
    }

    if (showNewEvidenceSheet) {
        AddEvidenceSheet(
            onDismiss = { showNewEvidenceSheet = false },
            onSave = { name, desc ->
                onAddEvidence(name, desc)
                showNewEvidenceSheet = false
            }
        )
    }

    if (showNewRequestSheet) {
        var reqTitle by remember { mutableStateOf("") }
        var reqDue by remember { mutableStateOf("20 Mar 2026") }
        ModalBottomSheet(onDismissRequest = { showNewRequestSheet = false }) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 28.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("Issue Record Requisition", style = MaterialTheme.typography.headlineSmall)
                OutlinedTextField(
                    value = reqTitle,
                    onValueChange = { reqTitle = it },
                    label = { Text("Records / Registers Requested") },
                    placeholder = { Text("e.g., Certified copies of Work Order & MB p.1-45") },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp)
                )
                OutlinedTextField(
                    value = reqDue,
                    onValueChange = { reqDue = it },
                    label = { Text("Submission Due Date") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp)
                )
                Button(
                    onClick = {
                        if (reqTitle.isNotBlank()) {
                            recordRequests.add(
                                0,
                                RecordRequestEntry(
                                    id = "req-${System.currentTimeMillis()}",
                                    refNo = "REQ-${audit.code}-0${recordRequests.size + 1}",
                                    itemTitle = reqTitle.trim(),
                                    dueDate = reqDue.ifBlank { "25 Mar 2026" },
                                    status = "Pending",
                                    sharedDocsCount = 0
                                )
                            )
                            showNewRequestSheet = false
                        }
                    },
                    enabled = reqTitle.isNotBlank(),
                    modifier = Modifier.fillMaxWidth().height(50.dp),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Text("Issue Requisition")
                }
            }
        }
    }
}

// =========================================================================
// TAB 0: OVERVIEW (Particulars + Scope + Assignment Order + Meeting Notes + Timeline)
// =========================================================================

@Composable
private fun OverviewTab(
    audit: AuditEntity,
    canApprove: Boolean,
    canExecute: Boolean,
    onUpdateStatus: (String) -> Unit
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            AuditCard(shape = RoundedCornerShape(16.dp), elevation = 6.dp, modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Audit Particulars", style = MaterialTheme.typography.titleMedium)
                    KeyValueRow("Department", audit.departmentName)
                    KeyValueRow("Audit Type", audit.type)
                    KeyValueRow("Fiscal Year", audit.fiscalYear)
                    KeyValueRow("Audit Period", audit.auditPeriod)
                    KeyValueRow("Priority", audit.priority)
                    KeyValueRow("Lead Auditor", audit.leadAuditorName)
                    KeyValueRow("Team", audit.teamSummary)
                    KeyValueRow("Schedule", "${audit.startDate} → ${audit.endDate}")
                    KeyValueRow("Budget", "₹${audit.allocatedBudgetLakh} Lakh")
                    KeyValueRow("Risk Score", "${audit.riskScore} / 100")
                }
            }
        }
        item {
            AuditCard(shape = RoundedCornerShape(16.dp), elevation = 6.dp, modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Objectives", style = MaterialTheme.typography.titleSmall)
                    Text(audit.objectives, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(Modifier.height(4.dp))
                    Text("Audit Scope", style = MaterialTheme.typography.titleSmall)
                    Text(audit.scope, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        // Assignment Order Card (AssignmentOrder.jsx)
        item {
            AuditCard(shape = RoundedCornerShape(16.dp), elevation = 6.dp, modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text("Assignment Order", style = MaterialTheme.typography.titleMedium)
                        CodePill("AO/${audit.code}")
                    }
                    KeyValueRow("Issuing Authority", "Director of Internal Audit")
                    KeyValueRow("Mandated Days", "${audit.estimatedDays} working days")
                    KeyValueRow("Team Lead", audit.leadAuditorName)
                    KeyValueRow("Authority Clause", "GO-114/FIN/IA · Statutory Mandate")
                }
            }
        }
        // Entrance & Exit Meeting Notes (AuditMeetingNotes.jsx)
        item {
            AuditCard(shape = RoundedCornerShape(16.dp), elevation = 6.dp, modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Entrance & Exit Meeting Notes", style = MaterialTheme.typography.titleMedium)
                    Surface(shape = RoundedCornerShape(10.dp), color = MaterialTheme.colorScheme.surfaceVariant, modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                            Text("Entrance Conference · ${audit.startDate}", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
                            Text("Scope, DDO records list, and liaison officer contacts confirmed with ${audit.departmentName}.", style = MaterialTheme.typography.bodySmall)
                        }
                    }
                    Surface(shape = RoundedCornerShape(10.dp), color = MaterialTheme.colorScheme.surfaceVariant, modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                            Text("Exit Conference · Target ${audit.endDate}", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
                            Text("Draft audit observations & preliminary financial impact to be discussed prior to CAO sign-off.", style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
            }
        }
        item {
            val nextAction = when {
                audit.status in listOf("Planned", "Scheduled") && canExecute -> "Start Fieldwork" to "In Progress"
                audit.status == "In Progress" && canExecute -> "Submit for CAO Review" to "Under Review"
                audit.status == "Under Review" && canApprove -> "Approve Audit" to "Completed"
                audit.status == "Completed" && canApprove -> "Finalise & Close" to "Closed"
                else -> null
            }
            if (nextAction != null) {
                Button(
                    onClick = { onUpdateStatus(nextAction.second) },
                    modifier = Modifier.fillMaxWidth().height(50.dp).testTag("audit_workflow_action_btn"),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Text(nextAction.first)
                }
            }
        }
    }
}

@Composable
private fun KeyValueRow(label: String, value: String) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(label, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.width(12.dp))
        Text(value, style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.SemiBold)
    }
}

// =========================================================================
// TAB 1: RECORD REQUESTS & SHARED EVIDENCE (EvidenceShares.jsx)
// =========================================================================

@Composable
private fun RecordRequestsTab(
    requests: List<RecordRequestEntry>,
    canExecute: Boolean,
    onAddRequest: () -> Unit,
    onMarkFulfilled: (RecordRequestEntry) -> Unit
) {
    var query by rememberSaveable { mutableStateOf("") }
    var statusFilter by rememberSaveable { mutableStateOf("All") }

    val filtered = remember(requests.toList(), query, statusFilter) {
        requests.filter { r ->
            val matchesQ = query.isBlank() || r.itemTitle.contains(query, true) || r.refNo.contains(query, true)
            val matchesSt = statusFilter == "All" || r.status == statusFilter
            matchesQ && matchesSt
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        if (canExecute) {
            item {
                Button(
                    onClick = onAddRequest,
                    modifier = Modifier.fillMaxWidth().testTag("issue_record_req_btn"),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Issue Record Requisition")
                }
            }
        }
        item {
            ExpandableSearchFilterSortBar(
                summaryText = "${filtered.size} record requisitions",
                searchQuery = query,
                onSearchChange = { query = it },
                searchPlaceholder = "Search requisition ref or document…",
                filterGroups = listOf(
                    FilterGroupSpec(
                        label = "Status",
                        options = listOf("All", "Pending", "Partial", "Fulfilled"),
                        selected = statusFilter,
                        onSelect = { statusFilter = it }
                    )
                ),
                onResetAll = {
                    query = ""
                    statusFilter = "All"
                },
                testTagPrefix = "audit_requests"
            )
        }
        items(filtered, key = { it.id }) { req ->
            AuditCard(shape = RoundedCornerShape(14.dp), elevation = 5.dp, modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        CodePill(req.refNo)
                        StatusBadge(req.status)
                    }
                    Text(req.itemTitle, style = MaterialTheme.typography.titleSmall)
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text("Due ${req.dueDate} · ${req.sharedDocsCount} shared files", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        if (canExecute && req.status != "Fulfilled") {
                            OutlinedButton(onClick = { onMarkFulfilled(req) }, shape = RoundedCornerShape(10.dp)) {
                                Text("Log Receipt")
                            }
                        }
                    }
                }
            }
        }
    }
}

// =========================================================================
// TAB 2: CHECKLIST (With Expandable Icon Search/Filter/Sort/Reset)
// =========================================================================

@Composable
private fun ChecklistTab(
    items: List<ChecklistItemEntity>,
    canExecute: Boolean,
    onToggle: (ChecklistItemEntity) -> Unit
) {
    var query by rememberSaveable { mutableStateOf("") }
    var statusFilter by rememberSaveable { mutableStateOf("All") }
    var sortBy by rememberSaveable { mutableStateOf("Category") }

    val filtered = remember(items, query, statusFilter, sortBy) {
        val list = items.filter { it ->
            val matchesQ = query.isBlank() || it.item.contains(query, true) || it.category.contains(query, true)
            val matchesSt = statusFilter == "All" || it.status == statusFilter
            matchesQ && matchesSt
        }
        when (sortBy) {
            "Status" -> list.sortedBy { it.status }
            else -> list.sortedBy { it.category }
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            ExpandableSearchFilterSortBar(
                summaryText = "${items.count { it.status == "Completed" }}/${items.size} completed · ${filtered.size} shown",
                searchQuery = query,
                onSearchChange = { query = it },
                searchPlaceholder = "Search checklist step or category…",
                filterGroups = listOf(
                    FilterGroupSpec(
                        label = "Status",
                        options = listOf("All", "Pending", "In Progress", "Completed", "N/A"),
                        selected = statusFilter,
                        onSelect = { statusFilter = it }
                    )
                ),
                sortOptions = listOf("Category", "Status"),
                selectedSort = sortBy,
                defaultSort = "Category",
                onSortSelect = { sortBy = it },
                onResetAll = {
                    query = ""
                    statusFilter = "All"
                    sortBy = "Category"
                },
                testTagPrefix = "audit_checklist"
            )
        }
        items(filtered, key = { it.id }) { item ->
            val (icon, tint) = when (item.status) {
                "Completed" -> Icons.Rounded.CheckCircle to AuditStatusColors.Success
                "In Progress" -> Icons.Rounded.PendingActions to AuditStatusColors.Warning
                "N/A" -> Icons.Rounded.RemoveCircleOutline to MaterialTheme.colorScheme.onSurfaceVariant
                else -> Icons.Rounded.RadioButtonUnchecked to MaterialTheme.colorScheme.outline
            }
            AuditCard(
                modifier = Modifier.fillMaxWidth().testTag("checklist_item_${item.id}"),
                shape = RoundedCornerShape(14.dp),
                elevation = 5.dp,
                onClick = if (canExecute) ({ onToggle(item) }) else null
            ) {
                Row(
                    modifier = Modifier.padding(14.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalAlignment = Alignment.Top
                ) {
                    Icon(icon, contentDescription = item.status, tint = tint, modifier = Modifier.size(22.dp))
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                            Text(item.category, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                            StatusBadge(label = item.status)
                            if (item.syncState == "PENDING") StatusBadge(label = "Queued")
                        }
                        Text(item.item, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
                        if (!item.completedBy.isNullOrBlank()) {
                            Text(
                                text = "Verified by ${item.completedBy} · ${item.completedAt.orEmpty()}",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }
        }
    }
}

// =========================================================================
// TAB 3: EVIDENCE (Dedicated Tab with Provenance, Freeze Toggle & Search)
// =========================================================================

@Composable
private fun EvidenceTab(
    evidence: List<EvidenceEntity>,
    canAdd: Boolean,
    onAddEvidenceClick: () -> Unit
) {
    var query by rememberSaveable { mutableStateOf("") }
    var frozenIds by remember { mutableStateOf(setOf<String>()) }

    val filtered = remember(evidence, query) {
        evidence.filter { ev ->
            query.isBlank() || ev.name.contains(query, true) || ev.description.contains(query, true) || ev.uploadedBy.contains(query, true)
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        if (canAdd) {
            item {
                Button(
                    onClick = onAddEvidenceClick,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth().testTag("add_evidence_btn")
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Log Field Evidence (Offline Cached)")
                }
            }
        }
        item {
            ExpandableSearchFilterSortBar(
                summaryText = "${filtered.size} field evidence items",
                searchQuery = query,
                onSearchChange = { query = it },
                searchPlaceholder = "Search evidence filename, provenance, officer…",
                onResetAll = { query = "" },
                testTagPrefix = "audit_evidence"
            )
        }
        if (filtered.isEmpty()) {
            item {
                EmptyStateCard(icon = Icons.Rounded.FolderOpen, title = "No evidence logged yet", subtitle = "Capture field evidence with GPS & provenance notes—saved locally offline.")
            }
        } else {
            items(filtered, key = { it.id }) { ev ->
                val isFrozen = ev.id in frozenIds
                AuditCard(shape = RoundedCornerShape(14.dp), elevation = 5.dp, modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.Top) {
                            Icon(Icons.Rounded.FolderOpen, contentDescription = null, tint = AuditStatusColors.Info)
                            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Text(ev.name, style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                                    if (ev.isCachedOffline) {
                                        Icon(Icons.Rounded.OfflinePin, contentDescription = "Cached offline", tint = AuditStatusColors.Success, modifier = Modifier.size(16.dp))
                                    }
                                }
                                Text(ev.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                Text(
                                    text = "${ev.uploadedBy} · ${ev.uploadedAt} · ${FormatUtils.formatBytes(ev.sizeBytes)}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            StatusBadge(if (isFrozen) "Hash Locked" else "Working Copy")
                            if (canAdd) {
                                OutlinedButton(
                                    onClick = { frozenIds = if (isFrozen) frozenIds - ev.id else frozenIds + ev.id },
                                    shape = RoundedCornerShape(10.dp)
                                ) {
                                    Icon(Icons.Rounded.Lock, contentDescription = null, modifier = Modifier.size(14.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text(if (isFrozen) "Locked" else "Freeze Evidence")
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
// TAB 4: FINDINGS (With Expandable Icon Search/Filter/Sort/Reset)
// =========================================================================

@Composable
private fun AuditFindingsTab(
    findings: List<FindingEntity>,
    canRaise: Boolean,
    onRaiseClick: () -> Unit
) {
    var query by rememberSaveable { mutableStateOf("") }
    var sevFilter by rememberSaveable { mutableStateOf("All") }
    var sortBy by rememberSaveable { mutableStateOf("Amount (High-Low)") }

    val filtered = remember(findings, query, sevFilter, sortBy) {
        val list = findings.filter { f ->
            val matchesQ = query.isBlank() || f.title.contains(query, true) || f.category.contains(query, true)
            val matchesSev = sevFilter == "All" || f.severity == sevFilter
            matchesQ && matchesSev
        }
        when (sortBy) {
            "Title (A-Z)" -> list.sortedBy { it.title }
            else -> list.sortedByDescending { it.amountLakh }
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        if (canRaise) {
            item {
                Button(
                    onClick = onRaiseClick,
                    modifier = Modifier.fillMaxWidth().testTag("raise_finding_btn"),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Raise New Audit Finding")
                }
            }
        }
        item {
            ExpandableSearchFilterSortBar(
                summaryText = "${filtered.size} of ${findings.size} audit findings",
                searchQuery = query,
                onSearchChange = { query = it },
                searchPlaceholder = "Search finding title or category…",
                filterGroups = listOf(
                    FilterGroupSpec(
                        label = "Severity",
                        options = listOf("All", "Critical", "High", "Medium", "Low"),
                        selected = sevFilter,
                        onSelect = { sevFilter = it }
                    )
                ),
                sortOptions = listOf("Amount (High-Low)", "Title (A-Z)"),
                selectedSort = sortBy,
                defaultSort = "Amount (High-Low)",
                onSortSelect = { sortBy = it },
                onResetAll = {
                    query = ""
                    sevFilter = "All"
                    sortBy = "Amount (High-Low)"
                },
                testTagPrefix = "audit_findings"
            )
        }
        if (filtered.isEmpty()) {
            item {
                EmptyStateCard(
                    icon = Icons.Rounded.CheckCircle,
                    title = "No findings recorded",
                    subtitle = "Raise findings during fieldwork—they save locally even offline."
                )
            }
        } else {
            items(filtered, key = { it.id }) { finding ->
                AuditCard(shape = RoundedCornerShape(14.dp), elevation = 5.dp, modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            StatusBadge(label = finding.severity)
                            StatusBadge(label = finding.status)
                            if (finding.syncState == "PENDING") StatusBadge(label = "Queued")
                        }
                        Text(finding.title, style = MaterialTheme.typography.titleSmall)
                        Text(finding.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text(
                            text = "${finding.category} · Impact: ${FormatUtils.formatAmountLakh(finding.amountLakh)}",
                            style = MonoCodeStyle,
                            color = MaterialTheme.colorScheme.primary
                        )
                    }
                }
            }
        }
    }
}

// =========================================================================
// TAB 5: CORRECTIVE ACTIONS (CorrectiveActions.jsx)
// =========================================================================

@Composable
private fun CorrectiveActionsTab(
    observations: List<ObservationEntity>,
    findings: List<FindingEntity>
) {
    val totalImpact = remember(findings) { findings.sumOf { it.amountLakh } }
    val resolvedImpact = remember(findings) { findings.filter { it.status in listOf("Resolved", "Closed") }.sumOf { it.amountLakh } }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            AuditCard(shape = RoundedCornerShape(16.dp), elevation = 5.dp, modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("Recovery & Corrective Action Summary", style = MaterialTheme.typography.titleMedium)
                    KeyValueRow("Total Quantified Exposure", FormatUtils.formatAmountLakh(totalImpact))
                    KeyValueRow("Settled / Recovered", FormatUtils.formatAmountLakh(resolvedImpact))
                    KeyValueRow("Linked ATR Observations", "${observations.size} items")
                }
            }
        }
        if (observations.isEmpty()) {
            item {
                EmptyStateCard(
                    icon = Icons.Rounded.AssignmentTurnedIn,
                    title = "No corrective action plans linked yet",
                    subtitle = "As audit findings transition to ATR follow-up, corrective action milestones appear here."
                )
            }
        } else {
            items(observations, key = { it.id }) { obs ->
                AuditCard(shape = RoundedCornerShape(14.dp), elevation = 5.dp, modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            StatusBadge(obs.complianceStatus)
                            StatusBadge(obs.status)
                        }
                        Text(obs.title, style = MaterialTheme.typography.titleSmall)
                        Text(obs.requirement, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text("Due ${obs.dueDate} · Reminders: ${obs.remindersSent} · Level ${obs.escalationLevel}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                    }
                }
            }
        }
    }
}

// =========================================================================
// TAB 6: WORKPAPERS (Dedicated Tab with Expandable Search/Filter/Reset)
// =========================================================================

@Composable
private fun WorkpapersTab(
    workpapers: List<WorkpaperEntity>,
    canAdd: Boolean,
    onAddWorkpaperClick: () -> Unit
) {
    var query by rememberSaveable { mutableStateOf("") }
    var statusFilter by rememberSaveable { mutableStateOf("All") }

    val filtered = remember(workpapers, query, statusFilter) {
        workpapers.filter { wp ->
            val matchesQ = query.isBlank() || wp.title.contains(query, true) || wp.refCode.contains(query, true) || wp.preparedBy.contains(query, true)
            val matchesSt = statusFilter == "All" || wp.status == statusFilter
            matchesQ && matchesSt
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        if (canAdd) {
            item {
                Button(
                    onClick = onAddWorkpaperClick,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth().testTag("add_workpaper_btn")
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Add Working Paper")
                }
            }
        }
        item {
            ExpandableSearchFilterSortBar(
                summaryText = "${filtered.size} working papers",
                searchQuery = query,
                onSearchChange = { query = it },
                searchPlaceholder = "Search WP ref code, title, preparer…",
                filterGroups = listOf(
                    FilterGroupSpec(
                        label = "Sign-off Status",
                        options = listOf("All", "Draft", "Submitted", "Reviewed", "Approved"),
                        selected = statusFilter,
                        onSelect = { statusFilter = it }
                    )
                ),
                onResetAll = {
                    query = ""
                    statusFilter = "All"
                },
                testTagPrefix = "audit_workpapers"
            )
        }
        items(filtered, key = { it.id }) { wp ->
            AuditCard(shape = RoundedCornerShape(14.dp), elevation = 5.dp, modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.padding(14.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(Icons.Rounded.Description, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            CodePill(wp.refCode)
                            StatusBadge(label = wp.status)
                        }
                        Text(wp.title, style = MaterialTheme.typography.titleSmall)
                        Text("By ${wp.preparedBy} · ${wp.date}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        if (wp.remarks.isNotBlank()) {
                            Text(wp.remarks, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        }
    }
}

// =========================================================================
// TAB 7: REVIEW & APPROVAL (Quality Readiness Gates & Workflow Sign-off)
// =========================================================================

@Composable
private fun ReviewAndApprovalTab(
    audit: AuditEntity,
    checklist: List<ChecklistItemEntity>,
    workpapers: List<WorkpaperEntity>,
    findings: List<FindingEntity>,
    canExecute: Boolean,
    canApprove: Boolean,
    onUpdateStatus: (String) -> Unit
) {
    val checklistDone = checklist.isNotEmpty() && checklist.all { it.status == "Completed" || it.status == "N/A" }
    val wpReady = workpapers.isNotEmpty()
    val checks = listOf(
        Triple("Checklist Procedures Completed", checklistDone, "${checklist.count { it.status == "Completed" }}/${checklist.size} procedures verified"),
        Triple("Working Papers Indexed", wpReady, "${workpapers.size} working papers cross-referenced"),
        Triple("Findings Quantified & Classified", findings.isNotEmpty(), "${findings.size} paras documented with financial impact"),
        Triple("Quality Review Sign-off Gate", audit.status in listOf("Completed", "Closed"), "Current stage: ${audit.status}")
    )

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            AuditCard(shape = RoundedCornerShape(16.dp), elevation = 6.dp, modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Rounded.Verified, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                        Text("CAO / Director Review Readiness", style = MaterialTheme.typography.titleMedium)
                    }
                    checks.forEach { (title, ok, subtitle) ->
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = if (ok) Icons.Rounded.CheckCircle else Icons.Rounded.PendingActions,
                                contentDescription = null,
                                tint = if (ok) AuditStatusColors.Success else AuditStatusColors.WarningDark,
                                modifier = Modifier.size(20.dp)
                            )
                            Column {
                                Text(title, style = MaterialTheme.typography.titleSmall)
                                Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                    }
                }
            }
        }
        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                if (audit.status == "In Progress" && canExecute) {
                    Button(
                        onClick = { onUpdateStatus("Under Review") },
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text("Submit Engagement for CAO Review")
                    }
                }
                if (audit.status == "Under Review" && canApprove) {
                    Button(
                        onClick = { onUpdateStatus("Completed") },
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text("Approve & Mark Audit Completed")
                    }
                    OutlinedButton(
                        onClick = { onUpdateStatus("In Progress") },
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text("Return to Field Team for Clarification")
                    }
                }
                if (audit.status == "Completed" && canApprove) {
                    Button(
                        onClick = { onUpdateStatus("Closed") },
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text("Issue Final Closure Certificate")
                    }
                }
            }
        }
    }
}

// =========================================================================
// TAB 8: PAPERWORK (AuditPaperwork.jsx — Bilingual Official Letter Generator)
// =========================================================================

@Composable
private fun AuditPaperworkTab(audit: AuditEntity) {
    var selectedDoc by rememberSaveable { mutableStateOf("Audit Intimation") }
    var selectedLang by rememberSaveable { mutableStateOf("English") }

    val letterBody = remember(audit, selectedDoc, selectedLang) {
        if (selectedLang == "हिन्दी") {
            when (selectedDoc) {
                "Audit Intimation" -> "कार्यालय निदेशक, आंतरिक लेखा परीक्षा निदेशालय\nपत्रांक: IA/${audit.code}/2026\n\nविषय: ${audit.departmentName} के ${audit.auditPeriod} हेतु ${audit.type} लेखा परीक्षा की पूर्व सूचना।\n\nमहोदय,\nसूचित किया जाता है कि दल प्रभारी ${audit.leadAuditorName} के नेतृत्व में लेखा परीक्षा दिनांक ${audit.startDate} से ${audit.endDate} तक संपादित की जाएगी। कृपया समस्त अभिलेख एवं वाउचर उपलब्ध कराएँ।"
                "Record Requisition" -> "अभिलेख माँग-पत्र (Requisition)\nसंदर्भ: ${audit.code}\n\n${audit.departmentName} से अनुरोध है कि रोकड़ बही, PFMS वाउचर, निविदा अभिलेख एवं उपयोगिता प्रमाण-पत्र 3 कार्यदिवसों के भीतर लेखा परीक्षा दल को उपलब्ध कराएँ।"
                else -> "लेखा परीक्षा समापन एवं प्रतिवेदन प्रेषण पत्र\nसंदर्भ: ${audit.code}\n\n${audit.title} का क्षेत्रीय परीक्षण पूर्ण हो चुका है। अनुपालन आख्या (ATR) 30 दिवस के भीतर प्रेषित करने का कष्ट करें।"
            }
        } else {
            when (selectedDoc) {
                "Audit Intimation" -> "DIRECTORATE OF INTERNAL AUDIT\nRef No: IA/${audit.code}/2026\n\nSubject: Intimation of ${audit.type} Audit for ${audit.departmentName} (${audit.auditPeriod})\n\nSir / Madam,\nAn audit party led by ${audit.leadAuditorName} (${audit.teamSummary}) will conduct the scheduled engagement from ${audit.startDate} to ${audit.endDate}. Kindly nominate a liaison officer and keep all cash books, vouchers, and PFMS scrolls ready."
                "Record Requisition" -> "RECORD REQUISITION MEMO\nAudit Code: ${audit.code} · Department: ${audit.departmentName}\n\nYou are requested to furnish certified copies of Treasury Bill Registers, Rate Contracts, Measurement Books, and Utilisation Certificates within 3 working days for verification under GO-114."
                else -> "DRAFT AUDIT REPORT & EXIT MEMO\nAudit Code: ${audit.code}\n\nField verification for \"${audit.title}\" is ready for exit conference discussion. Action Taken Report (ATR) with documentary proof is requested within 30 days."
            }
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text("Official Document Template", style = MaterialTheme.typography.labelLarge)
            Spacer(Modifier.height(6.dp))
            Row(
                modifier = Modifier.horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                listOf("Audit Intimation", "Record Requisition", "Draft Report Memo").forEach { doc ->
                    FilterChip(
                        selected = selectedDoc == doc,
                        onClick = { selectedDoc = doc },
                        label = { Text(doc) },
                        colors = auditFilterChipColors()
                    )
                }
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("Language:", style = MaterialTheme.typography.labelLarge)
                listOf("English", "हिन्दी").forEach { lang ->
                    FilterChip(
                        selected = selectedLang == lang,
                        onClick = { selectedLang = lang },
                        label = { Text(lang) },
                        colors = auditFilterChipColors()
                    )
                }
            }
        }
        item {
            AuditCard(shape = RoundedCornerShape(16.dp), elevation = 6.dp, modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Rounded.MailOutline, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                            Text(selectedDoc, style = MaterialTheme.typography.titleMedium)
                        }
                        CodePill(selectedLang)
                    }
                    HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.6f))
                    Text(letterBody, style = MaterialTheme.typography.bodyMedium)
                }
            }
        }
    }
}

// =========================================================================
// TAB 9: DISCUSSION (Field Notes)
// =========================================================================

@Composable
private fun DiscussionTab(
    comments: List<AuditCommentEntity>,
    draft: String,
    onDraftChange: (String) -> Unit,
    onSend: () -> Unit
) {
    Column(modifier = Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.weight(1f),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (comments.isEmpty()) {
                item {
                    EmptyStateCard(
                        icon = Icons.AutoMirrored.Rounded.Send,
                        title = "No field notes yet",
                        subtitle = "Post an update for the audit team—notes queue offline automatically."
                    )
                }
            } else {
                items(comments, key = { it.id }) { cm ->
                    AuditCard(shape = RoundedCornerShape(14.dp), elevation = 5.dp, modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(cm.userName, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.primary)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    if (cm.syncState == "PENDING") StatusBadge(label = "Queued")
                                    Text(cm.timestamp, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                            }
                            Text(cm.text, style = MaterialTheme.typography.bodyMedium)
                        }
                    }
                }
            }
        }

        Surface(
            color = MaterialTheme.colorScheme.surface,
            shadowElevation = 8.dp,
            tonalElevation = 0.dp,
            modifier = Modifier.fillMaxWidth()
        ) {
            Column {
                HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.7f))
                Row(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedTextField(
                        value = draft,
                        onValueChange = onDraftChange,
                        placeholder = { Text("Add audit note…") },
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        colors = auditSearchFieldColors(),
                        modifier = Modifier.weight(1f)
                    )
                    IconButton(
                        onClick = onSend,
                        enabled = draft.isNotBlank(),
                        modifier = Modifier.testTag("send_audit_note_btn")
                    ) {
                        Icon(
                            Icons.AutoMirrored.Rounded.Send,
                            contentDescription = "Send note",
                            tint = MaterialTheme.colorScheme.primary
                        )
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun RaiseFindingSheet(
    auditCode: String,
    onDismiss: () -> Unit,
    onSave: (String, String, String, Double, String) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("Compliance") }
    var severity by remember { mutableStateOf("High") }
    var amount by remember { mutableStateOf("0") }
    var description by remember { mutableStateOf("") }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text("Raise Finding · $auditCode", style = MaterialTheme.typography.headlineSmall)
            OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Finding Title") }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp))
            Text("Severity", style = MaterialTheme.typography.labelLarge)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("Critical", "High", "Medium", "Low").forEach { sev ->
                    FilterChip(selected = severity == sev, onClick = { severity = sev }, label = { Text(sev) })
                }
            }
            Text("Category", style = MaterialTheme.typography.labelLarge)
            Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("Financial Irregularity", "Procurement", "Compliance", "Performance", "IT Security", "Fraud").forEach { c ->
                    FilterChip(selected = category == c, onClick = { category = c }, label = { Text(c) })
                }
            }
            OutlinedTextField(value = amount, onValueChange = { amount = it }, label = { Text("Financial Impact (₹ Lakh, 0 if non-monetary)") }, singleLine = true, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp))
            OutlinedTextField(value = description, onValueChange = { description = it }, label = { Text("Evidentiary Summary & Rule Violated") }, minLines = 3, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp))
            Button(
                onClick = { onSave(title, category, severity, amount.toDoubleOrNull() ?: 0.0, description) },
                enabled = title.isNotBlank() && description.isNotBlank(),
                modifier = Modifier.fillMaxWidth().height(50.dp),
                shape = RoundedCornerShape(14.dp)
            ) {
                Text("Save Finding")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AddWorkpaperSheet(
    nextRef: String,
    onDismiss: () -> Unit,
    onSave: (String, String, String) -> Unit
) {
    var refCode by remember { mutableStateOf(nextRef) }
    var title by remember { mutableStateOf("") }
    var remarks by remember { mutableStateOf("") }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text("Add Working Paper", style = MaterialTheme.typography.headlineSmall)
            OutlinedTextField(value = refCode, onValueChange = { refCode = it }, label = { Text("Reference Code") }, singleLine = true, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp))
            OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Working Paper Title") }, placeholder = { Text("e.g., Field Voucher Testing Sheet") }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp))
            OutlinedTextField(value = remarks, onValueChange = { remarks = it }, label = { Text("Verification Notes") }, minLines = 2, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp))
            Button(
                onClick = { onSave(refCode, title, remarks) },
                enabled = title.isNotBlank(),
                modifier = Modifier.fillMaxWidth().height(50.dp),
                shape = RoundedCornerShape(14.dp)
            ) {
                Text("Save Working Paper")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AddEvidenceSheet(
    onDismiss: () -> Unit,
    onSave: (String, String) -> Unit
) {
    var name by remember { mutableStateOf("") }
    var desc by remember { mutableStateOf("") }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text("Log Field Evidence", style = MaterialTheme.typography.headlineSmall)
            OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Evidence Artifact Name") }, placeholder = { Text("e.g., Scanned Measurement Book p.14-22") }, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp))
            OutlinedTextField(value = desc, onValueChange = { desc = it }, label = { Text("Source & Verification Provenance") }, minLines = 3, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp))
            Button(
                onClick = { onSave(name, desc) },
                enabled = name.isNotBlank(),
                modifier = Modifier.fillMaxWidth().height(50.dp),
                shape = RoundedCornerShape(14.dp)
            ) {
                Text("Cache Evidence Offline")
            }
        }
    }
}

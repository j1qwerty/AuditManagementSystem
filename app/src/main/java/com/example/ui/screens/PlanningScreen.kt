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
import androidx.compose.material.icons.rounded.AccountBalance
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Gavel
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.AuditEntity
import com.example.data.CommitteeEntity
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
import com.example.ui.components.StatusBadge
import com.example.ui.components.SwipeableTabContent
import com.example.ui.components.UserAvatar
import com.example.ui.components.auditFilterChipColors
import com.example.ui.components.demoHighlight
import com.example.ui.components.isDarkSurface
import com.example.ui.theme.AuditStatusColors
import com.example.ui.theme.MonoCodeStyle
import com.example.ui.theme.MonoMetricStyle

private data class AuditeeUnitRecord(
    val id: String,
    val code: String,
    val name: String,
    val departmentName: String,
    val category: String,
    val district: String,
    val riskBand: String,
    val riskScore: Int,
    val lastAudited: String,
    val nextDue: String,
    val overdue: Boolean,
    val annualOutlayCrore: Double
)

private data class AnnualProgrammeRecord(
    val id: String,
    val fiscalYear: String,
    val title: String,
    val status: String, // Draft, Submitted, Approved, Published
    val plannedAudits: Int,
    val highRiskUnits: Int,
    val manDays: Int,
    val submittedBy: String,
    val approvedBy: String,
    val updatedAt: String
)

private data class RiskManualItem(
    val id: String,
    val code: String,
    val title: String,
    val sector: String,
    val version: String,
    val checkpointsCount: Int,
    val summary: String,
    val mandatoryFor: String
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PlanningScreen(
    audits: List<AuditEntity>,
    departments: List<DepartmentEntity>,
    users: List<UserEntity>,
    committees: List<CommitteeEntity> = emptyList(),
    canCreateAudit: Boolean,
    onOpenAudit: (String) -> Unit,
    onCreateAudit: (String, String, DepartmentEntity, String, UserEntity, Double) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    var showCreateAuditSheet by remember { mutableStateOf(false) }
    var showAddAuditeeSheet by remember { mutableStateOf(false) }

    // Tab 1 (Annual Plan) filters
    var planQuery by rememberSaveable { mutableStateOf("") }
    var planStatusFilter by rememberSaveable { mutableStateOf("All") }
    var planDeptFilter by rememberSaveable { mutableStateOf("All") }
    var planPriorityFilter by rememberSaveable { mutableStateOf("All") }
    var planSort by rememberSaveable { mutableStateOf("Risk (High-Low)") }

    // Tab 2 (Audit Universe) state & filters
    val auditeeUnits = remember(departments) {
        mutableStateListOf(
            AuditeeUnitRecord("au-1", "DDO-FIN-01", "Directorate of Treasury & Accounts", "Finance Department", "DDO / Treasury", "Lucknow", "Critical", 88, "Feb 2024", "May 2026", true, 420.5),
            AuditeeUnitRecord("au-2", "DDO-PWD-04", "Chief Engineer Office — National Highways", "Public Works Department", "Works Division", "Varanasi", "Critical", 91, "Nov 2023", "Mar 2026", true, 685.0),
            AuditeeUnitRecord("au-3", "DDO-HLT-09", "District Medical Supplies Depot", "Health & Family Welfare", "Health Store", "Prayagraj", "High", 79, "Aug 2024", "Aug 2026", false, 248.4),
            AuditeeUnitRecord("au-4", "DDO-EDU-12", "State Mid-Day Meal Authority", "Education Department", "Autonomous Body", "Lucknow", "High", 74, "Jan 2025", "Jul 2026", false, 315.2),
            AuditeeUnitRecord("au-5", "DDO-AGR-07", "Seed & Fertilizer Subsidy Cell", "Agriculture Department", "Scheme Unit", "Meerut", "Medium", 61, "Sep 2024", "Nov 2026", false, 162.8),
            AuditeeUnitRecord("au-6", "DDO-REV-03", "District Land Acquisition Office", "Revenue Department", "Revenue Unit", "Kanpur Nagar", "High", 76, "Dec 2023", "Apr 2026", true, 210.0),
            AuditeeUnitRecord("au-7", "DDO-IT-02", "State e-Governance Data Centre", "IT & Electronics", "IT Infrastructure", "Noida", "Medium", 64, "Oct 2024", "Oct 2026", false, 145.6)
        )
    }
    var uniQuery by rememberSaveable { mutableStateOf("") }
    var uniRiskFilter by rememberSaveable { mutableStateOf("All") }
    var uniOverdueFilter by rememberSaveable { mutableStateOf("All") }
    var uniSort by rememberSaveable { mutableStateOf("Risk Score") }

    // Tab 3 (Programme Approval) state
    val programmes = remember {
        mutableStateListOf(
            AnnualProgrammeRecord("prog-26", "FY 2025-26", "Annual Risk-Based Audit Programme (FY 2025-26)", "Published", 28, 12, 640, "Dr. Rajesh Sharma (Director)", "Principal Secretary Finance", "12 Apr 2025"),
            AnnualProgrammeRecord("prog-27", "FY 2026-27", "Draft Annual Audit Programme (FY 2026-27)", "Submitted", 34, 15, 780, "Priya Yadav (CAO)", "Pending Director Approval", "02 Mar 2026"),
            AnnualProgrammeRecord("prog-sp", "FY 2025-26", "Supplementary PFMS & Treasury Special Programme", "Approved", 8, 6, 160, "Amit Kumar (Senior Auditor)", "Dr. Rajesh Sharma (Director)", "18 Jan 2026")
        )
    }
    var progQuery by rememberSaveable { mutableStateOf("") }
    var progStatusFilter by rememberSaveable { mutableStateOf("All") }
    var calQuery by rememberSaveable { mutableStateOf("") }
    var calStatusFilter by rememberSaveable { mutableStateOf("All") }

    // Tab 4 (Risk & Manuals) state
    var riskManualSubTab by rememberSaveable { mutableIntStateOf(0) } // 0 = Risk Assessments, 1 = Manuals & Checkpoints
    var manualQuery by rememberSaveable { mutableStateOf("") }
    var manualSectorFilter by rememberSaveable { mutableStateOf("All") }
    val riskManuals = remember {
        listOf(
            RiskManualItem("rm-1", "MAN-FIN-01", "Treasury & PFMS Voucher Verification Manual", "Finance", "v3.2", 42, "End-to-end audit checkpoints covering GFR 2017, split billing, rush-of-expenditure, and e-Kuber reconciliation.", "Financial & Forensic Audits"),
            RiskManualItem("rm-2", "MAN-PWD-02", "Public Works Measurement Book & Tender Audit Manual", "Works", "v2.8", 38, "Standardised checkpoints for BOQ deviations, mobilisation advance recovery, quality test logs, and e-Procurement trails.", "Performance & Compliance Audits"),
            RiskManualItem("rm-3", "MAN-HLT-03", "Medical Procurement & Drug Cold-Chain Audit Manual", "Health", "v2.4", 31, "Rate-contract validation, expiry stock controls, GeM compliance, and NHM grant utilisation checkpoints.", "Compliance & Value-for-Money Audits"),
            RiskManualItem("rm-4", "MAN-IT-04", "CERT-In & State Portal IT General Controls Manual", "IT & Cyber", "v1.9", 29, "Access control reviews, RBAC segregation of duties, backup drill verification, and Aadhaar vault compliance.", "IT & Systems Audits"),
            RiskManualItem("rm-5", "MAN-REV-05", "Grant-in-Aid & Utilisation Certificate Audit Manual", "Grants", "v4.0", 26, "Verification of Rule 238 UCs, unspent balance interest remittance, and beneficiary DBT deduplication.", "All Department Audits")
        )
    }

    // Tab 5 (Calendar) state
    var calendarMode by rememberSaveable { mutableStateOf("Month") } // Month, Year (FY)

    // Tab 6 (Risk Assessment) state
    var riskRecalcCount by remember { mutableIntStateOf(0) }
    var riskQuery by rememberSaveable { mutableStateOf("") }
    var riskBandFilter by rememberSaveable { mutableStateOf("All") }
    var riskSort by rememberSaveable { mutableStateOf("Risk Score (High-Low)") }

    // Tab 7 (Resources) state
    var resQuery by rememberSaveable { mutableStateOf("") }
    var resAvailFilter by rememberSaveable { mutableStateOf("All") }
    var resSort by rememberSaveable { mutableStateOf("Load (High-Low)") }

    val auditors = remember(users) {
        users.filter { it.role in listOf("director", "cao", "senior", "junior") }
    }

    val topTabs = remember(audits.size, auditeeUnits.size, programmes.size, riskManuals.size, departments.size, auditors.size) {
        listOf(
            ModuleTabSpec("annual_plan", "Annual Plan", audits.size),
            ModuleTabSpec("universe", "Audit Universe", auditeeUnits.size),
            ModuleTabSpec("programme", "Programme Approval", programmes.size),
            ModuleTabSpec("risk_manuals", "Risk & Manuals", riskManuals.size),
            ModuleTabSpec("calendar", "Calendar"),
            ModuleTabSpec("risk_assessment", "Risk Assessment", departments.size),
            ModuleTabSpec("resources", "Resources", auditors.size)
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
                                Text("Audit Planning", style = MaterialTheme.typography.titleLarge)
                                Text(
                                    "FY 2025-26 · ${audits.size} engagements · ${auditeeUnits.size} auditee units",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        },
                        navigationIcon = {
                            IconButton(onClick = onBack, modifier = Modifier.testTag("planning_back_btn")) {
                                Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back")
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
        },
        floatingActionButton = {
            if (canCreateAudit && (selectedTab == 0 || selectedTab == 1)) {
                FloatingActionButton(
                    onClick = {
                        if (selectedTab == 1) showAddAuditeeSheet = true else showCreateAuditSheet = true
                    },
                    containerColor = MaterialTheme.colorScheme.primary,
                    contentColor = MaterialTheme.colorScheme.onPrimary,
                    modifier = Modifier
                        .demoHighlight("planning_fab", RoundedCornerShape(16.dp))
                        .testTag("planning_primary_fab")
                ) {
                    Icon(
                        Icons.Rounded.Add,
                        contentDescription = if (selectedTab == 1) "Add Auditee Unit" else "Schedule Audit"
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
                screenKey = "planning"
            ) { pageIndex ->
                when (pageIndex) {
                // =========================================================
                // TAB 0: ANNUAL PLAN
                // =========================================================
                0 -> {
                    val deptNames = remember(departments) { listOf("All") + departments.map { it.name } }
                    val filteredPlan = remember(audits, planQuery, planStatusFilter, planDeptFilter, planPriorityFilter, planSort) {
                        val list = audits.filter { a ->
                            val matchesQ = planQuery.isBlank() ||
                                a.title.contains(planQuery, true) ||
                                a.code.contains(planQuery, true) ||
                                a.departmentName.contains(planQuery, true) ||
                                a.leadAuditorName.contains(planQuery, true)
                            val matchesSt = planStatusFilter == "All" || a.status == planStatusFilter
                            val matchesDept = planDeptFilter == "All" || a.departmentName == planDeptFilter
                            val matchesPrio = planPriorityFilter == "All" || a.priority == planPriorityFilter
                            matchesQ && matchesSt && matchesDept && matchesPrio
                        }
                        when (planSort) {
                            "Progress (High-Low)" -> list.sortedByDescending { it.progress }
                            "Start Date" -> list.sortedBy { it.startDate }
                            "Title (A-Z)" -> list.sortedBy { it.title }
                            else -> list.sortedByDescending { it.riskScore }
                        }
                    }

                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            val active = audits.count { it.status == "In Progress" || it.status == "Under Review" }
                            val planned = audits.count { it.status == "Planned" || it.status == "Scheduled" }
                            val completed = audits.count { it.status == "Completed" || it.status == "Closed" }
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                PlanningMetricPill("Active", "$active", AuditStatusColors.Info, Modifier.weight(1f))
                                PlanningMetricPill("Scheduled", "$planned", AuditStatusColors.Purple, Modifier.weight(1f))
                                PlanningMetricPill("Completed", "$completed", AuditStatusColors.Success, Modifier.weight(1f))
                            }
                        }
                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "${filteredPlan.size} of ${audits.size} planned audits",
                                searchQuery = planQuery,
                                onSearchChange = { planQuery = it },
                                searchPlaceholder = "Search audit code, title, department, lead…",
                                filterGroups = listOf(
                                    FilterGroupSpec(
                                        label = "Lifecycle Status",
                                        options = listOf("All", "Planned", "Scheduled", "In Progress", "Under Review", "Completed"),
                                        selected = planStatusFilter,
                                        onSelect = { planStatusFilter = it }
                                    ),
                                    FilterGroupSpec(
                                        label = "Priority",
                                        options = listOf("All", "Critical", "High", "Medium", "Low"),
                                        selected = planPriorityFilter,
                                        onSelect = { planPriorityFilter = it }
                                    ),
                                    FilterGroupSpec(
                                        label = "Department",
                                        options = deptNames,
                                        selected = planDeptFilter,
                                        onSelect = { planDeptFilter = it }
                                    )
                                ),
                                sortOptions = listOf("Risk (High-Low)", "Progress (High-Low)", "Start Date", "Title (A-Z)"),
                                selectedSort = planSort,
                                defaultSort = "Risk (High-Low)",
                                onSortSelect = { planSort = it },
                                onResetAll = {
                                    planQuery = ""
                                    planStatusFilter = "All"
                                    planDeptFilter = "All"
                                    planPriorityFilter = "All"
                                    planSort = "Risk (High-Low)"
                                },
                                testTagPrefix = "planning_plan"
                            )
                        }
                        if (filteredPlan.isEmpty()) {
                            item {
                                EmptyStateCard(
                                    icon = Icons.Rounded.CalendarMonth,
                                    title = "No matching audits in Annual Plan",
                                    subtitle = "Reset filters or schedule a new audit engagement."
                                )
                            }
                        } else {
                            items(filteredPlan, key = { it.id }) { audit ->
                                AuditCard(
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(16.dp),
                                    elevation = 6.dp,
                                    onClick = { onOpenAudit(audit.id) }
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
                                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                                CodePill(audit.code)
                                                StatusBadge(audit.status)
                                            }
                                            StatusBadge(audit.priority)
                                        }
                                        Text(audit.title, style = MaterialTheme.typography.titleMedium)
                                        Text(
                                            "${audit.departmentName} · ${audit.type} · ${audit.startDate} → ${audit.endDate}",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                        AuditProgressBar(
                                            progressPercent = audit.progress,
                                            color = if (audit.progress >= 80) AuditStatusColors.Success else MaterialTheme.colorScheme.primary
                                        )
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween
                                        ) {
                                            Text(
                                                "Lead: ${audit.leadAuditorName} · ${audit.estimatedDays}d",
                                                style = MaterialTheme.typography.labelSmall,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                            Text(
                                                "Risk ${audit.riskScore}/100 · ${audit.progress}%",
                                                style = MonoCodeStyle,
                                                color = if (audit.riskScore >= 80) AuditStatusColors.Danger else MaterialTheme.colorScheme.primary
                                            )
                                        }
                                    }
                                }
                            }
                        }
                        item { Spacer(Modifier.height(72.dp)) }
                    }
                }

                // =========================================================
                // TAB 1: AUDIT UNIVERSE
                // =========================================================
                1 -> {
                    val filteredUniverse = remember(auditeeUnits.toList(), uniQuery, uniRiskFilter, uniOverdueFilter, uniSort) {
                        val list = auditeeUnits.filter { u ->
                            val matchesQ = uniQuery.isBlank() ||
                                u.name.contains(uniQuery, true) ||
                                u.code.contains(uniQuery, true) ||
                                u.departmentName.contains(uniQuery, true) ||
                                u.district.contains(uniQuery, true)
                            val matchesRisk = uniRiskFilter == "All" || u.riskBand == uniRiskFilter
                            val matchesOverdue = when (uniOverdueFilter) {
                                "Overdue Only" -> u.overdue
                                "On Schedule" -> !u.overdue
                                else -> true
                            }
                            matchesQ && matchesRisk && matchesOverdue
                        }
                        when (uniSort) {
                            "Outlay (High-Low)" -> list.sortedByDescending { it.annualOutlayCrore }
                            "Name (A-Z)" -> list.sortedBy { it.name }
                            else -> list.sortedByDescending { it.riskScore }
                        }
                    }

                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            val overdueCnt = auditeeUnits.count { it.overdue }
                            val highRiskCnt = auditeeUnits.count { it.riskBand in listOf("Critical", "High") }
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                PlanningMetricPill("Auditee Units", "${auditeeUnits.size}", MaterialTheme.colorScheme.primary, Modifier.weight(1f))
                                PlanningMetricPill("High/Critical", "$highRiskCnt", AuditStatusColors.WarningDark, Modifier.weight(1f))
                                PlanningMetricPill("Overdue Cycle", "$overdueCnt", AuditStatusColors.Danger, Modifier.weight(1f))
                            }
                        }
                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "${filteredUniverse.size} auditable units in register",
                                searchQuery = uniQuery,
                                onSearchChange = { uniQuery = it },
                                searchPlaceholder = "Search DDO code, unit name, district…",
                                filterGroups = listOf(
                                    FilterGroupSpec(
                                        label = "Risk Band",
                                        options = listOf("All", "Critical", "High", "Medium", "Low"),
                                        selected = uniRiskFilter,
                                        onSelect = { uniRiskFilter = it }
                                    ),
                                    FilterGroupSpec(
                                        label = "Cycle Status",
                                        options = listOf("All", "Overdue Only", "On Schedule"),
                                        selected = uniOverdueFilter,
                                        onSelect = { uniOverdueFilter = it }
                                    )
                                ),
                                sortOptions = listOf("Risk Score", "Outlay (High-Low)", "Name (A-Z)"),
                                selectedSort = uniSort,
                                defaultSort = "Risk Score",
                                onSortSelect = { uniSort = it },
                                onResetAll = {
                                    uniQuery = ""
                                    uniRiskFilter = "All"
                                    uniOverdueFilter = "All"
                                    uniSort = "Risk Score"
                                },
                                testTagPrefix = "planning_universe"
                            )
                        }
                        items(filteredUniverse, key = { it.id }) { unit ->
                            AuditCard(
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(16.dp),
                                elevation = 6.dp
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
                                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                            CodePill(unit.code)
                                            StatusBadge(unit.riskBand)
                                        }
                                        StatusBadge(if (unit.overdue) "Overdue" else "On Schedule")
                                    }
                                    Text(unit.name, style = MaterialTheme.typography.titleMedium)
                                    Text(
                                        "${unit.departmentName} · ${unit.category} · ${unit.district}",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    AuditProgressBar(
                                        progressPercent = unit.riskScore,
                                        color = if (unit.riskScore >= 85) AuditStatusColors.Danger else if (unit.riskScore >= 70) AuditStatusColors.Warning else AuditStatusColors.Info
                                    )
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Text(
                                            "Last: ${unit.lastAudited} · Due: ${unit.nextDue}",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                        Text(
                                            "₹${unit.annualOutlayCrore} Cr · Risk ${unit.riskScore}",
                                            style = MonoCodeStyle,
                                            color = MaterialTheme.colorScheme.primary
                                        )
                                    }
                                }
                            }
                        }
                        item { Spacer(Modifier.height(72.dp)) }
                    }
                }

                // =========================================================
                // TAB 2: PROGRAMME APPROVAL
                // =========================================================
                2 -> {
                    val filteredProgrammes = programmes.filter { p ->
                        (progStatusFilter == "All" || p.status == progStatusFilter) &&
                            (progQuery.isBlank() || p.title.contains(progQuery, true) || p.fiscalYear.contains(progQuery, true) || p.submittedBy.contains(progQuery, true))
                    }
                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "${filteredProgrammes.size} programmes",
                                searchQuery = progQuery,
                                onSearchChange = { progQuery = it },
                                searchPlaceholder = "Search annual programmes, FY, officer…",
                                filterGroups = listOf(
                                    FilterGroupSpec("Stage", listOf("All", "Draft", "Submitted", "Approved", "Published"), progStatusFilter) { progStatusFilter = it }
                                ),
                                onResetAll = { progQuery = ""; progStatusFilter = "All" },
                                testTagPrefix = "planning_programmes"
                            )
                        }
                        item {
                            AuditCard(
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(16.dp),
                                elevation = 5.dp,
                                containerColor = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.55f)
                            ) {
                                Row(
                                    modifier = Modifier.padding(14.dp),
                                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(Icons.Rounded.Verified, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(26.dp))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("Annual Programme Governance", style = MaterialTheme.typography.titleSmall)
                                        Text(
                                            "Workflow: Draft → Submitted → Approved by Director → Published to Directorate",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                }
                            }
                        }
                        items(filteredProgrammes, key = { it.id }) { prog ->
                            val nextStage = when (prog.status) {
                                "Draft" -> "Submitted"
                                "Submitted" -> "Approved"
                                "Approved" -> "Published"
                                else -> null
                            }
                            AuditCard(
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(16.dp),
                                elevation = 6.dp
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
                                        CodePill(prog.fiscalYear)
                                        StatusBadge(prog.status)
                                    }
                                    Text(prog.title, style = MaterialTheme.typography.titleMedium)
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        PlanningMiniStat("Planned Audits", "${prog.plannedAudits}", Modifier.weight(1f))
                                        PlanningMiniStat("High Risk Units", "${prog.highRiskUnits}", Modifier.weight(1f))
                                        PlanningMiniStat("Man-Days", "${prog.manDays}d", Modifier.weight(1f))
                                    }
                                    Text(
                                        "Prepared by: ${prog.submittedBy}\nAuthority: ${prog.approvedBy} · Updated ${prog.updatedAt}",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    if (canCreateAudit && nextStage != null) {
                                        Button(
                                            onClick = {
                                                val idx = programmes.indexOfFirst { it.id == prog.id }
                                                if (idx >= 0) {
                                                    programmes[idx] = prog.copy(
                                                        status = nextStage,
                                                        approvedBy = if (nextStage == "Approved" || nextStage == "Published") "Director of Audit (Approved)" else prog.approvedBy
                                                    )
                                                }
                                            },
                                            modifier = Modifier.fillMaxWidth(),
                                            shape = RoundedCornerShape(10.dp)
                                        ) {
                                            Icon(Icons.Rounded.CheckCircle, contentDescription = null, modifier = Modifier.size(16.dp))
                                            Spacer(Modifier.width(6.dp))
                                            Text("Advance Programme to $nextStage")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                // =========================================================
                // TAB 3: RISK & MANUALS (Sub-tabs: Risk Assessments | Manuals & Checkpoints)
                // =========================================================
                3 -> {
                    val filteredManuals = remember(riskManuals, manualQuery, manualSectorFilter) {
                        riskManuals.filter { m ->
                            val matchesQ = manualQuery.isBlank() ||
                                m.title.contains(manualQuery, true) ||
                                m.code.contains(manualQuery, true) ||
                                m.summary.contains(manualQuery, true)
                            val matchesSec = manualSectorFilter == "All" || m.sector == manualSectorFilter
                            matchesQ && matchesSec
                        }
                    }
                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                FilterChip(
                                    selected = riskManualSubTab == 0,
                                    onClick = { riskManualSubTab = 0 },
                                    label = { Text("Risk Assessments (${departments.size})") },
                                    colors = auditFilterChipColors()
                                )
                                FilterChip(
                                    selected = riskManualSubTab == 1,
                                    onClick = { riskManualSubTab = 1 },
                                    label = { Text("Manuals & Checkpoints (${riskManuals.size})") },
                                    colors = auditFilterChipColors()
                                )
                            }
                        }
                        if (riskManualSubTab == 0) {
                            items(departments.sortedByDescending { it.riskScore }, key = { "rm_dept_${it.id}" }) { dept ->
                                val band = when {
                                    dept.riskScore >= 85 -> "Critical"
                                    dept.riskScore >= 70 -> "High"
                                    dept.riskScore >= 55 -> "Medium"
                                    else -> "Low"
                                }
                                AuditCard(
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(16.dp),
                                    elevation = 6.dp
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
                                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                                CodePill(dept.code)
                                                Text(dept.name, style = MaterialTheme.typography.titleSmall)
                                            }
                                            StatusBadge(band)
                                        }
                                        Text(
                                            "Inherent Risk: ${(dept.riskScore + 4).coerceAtMost(98)} · Control Effectiveness: ${100 - (dept.riskScore / 2)}% · Residual: ${dept.riskScore}/100",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                        AuditProgressBar(
                                            progressPercent = dept.riskScore,
                                            color = if (dept.riskScore >= 80) AuditStatusColors.Danger else if (dept.riskScore >= 65) AuditStatusColors.Warning else AuditStatusColors.Info
                                        )
                                    }
                                }
                            }
                        } else {
                            item {
                                ExpandableSearchFilterSortBar(
                                    summaryText = "${filteredManuals.size} statutory manuals & checkpoint packs",
                                    searchQuery = manualQuery,
                                    onSearchChange = { manualQuery = it },
                                    searchPlaceholder = "Search manual code, title, checkpoint focus…",
                                    filterGroups = listOf(
                                        FilterGroupSpec(
                                            label = "Sector",
                                            options = listOf("All", "Finance", "Works", "Health", "IT & Cyber", "Grants"),
                                            selected = manualSectorFilter,
                                            onSelect = { manualSectorFilter = it }
                                        )
                                    ),
                                    onResetAll = {
                                        manualQuery = ""
                                        manualSectorFilter = "All"
                                    },
                                    testTagPrefix = "planning_manuals"
                                )
                            }
                            items(filteredManuals, key = { it.id }) { manual ->
                                AuditCard(
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(16.dp),
                                    elevation = 6.dp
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
                                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                                Icon(Icons.AutoMirrored.Rounded.MenuBook, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                                                CodePill(manual.code)
                                                CodePill(manual.version)
                                            }
                                            StatusBadge("${manual.checkpointsCount} checkpoints")
                                        }
                                        Text(manual.title, style = MaterialTheme.typography.titleMedium)
                                        Text(manual.summary, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        Text(
                                            "Sector: ${manual.sector} · Applicable: ${manual.mandatoryFor}",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.primary
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                // =========================================================
                // TAB 4: CALENDAR (Month / Year FY View + Committee Meetings)
                // =========================================================
                4 -> {
                    val calAudits = remember(audits, calQuery, calStatusFilter) {
                        audits.filter { a ->
                            (calStatusFilter == "All" || a.status == calStatusFilter) &&
                                (calQuery.isBlank() || a.title.contains(calQuery, true) || a.departmentName.contains(calQuery, true) || a.code.contains(calQuery, true))
                        }
                    }
                    val quarters = listOf(
                        "Q1 (Apr – Jun)" to calAudits.take(2),
                        "Q2 (Jul – Sep)" to calAudits.drop(2).take(2),
                        "Q3 (Oct – Dec)" to calAudits.drop(4).take(2),
                        "Q4 (Jan – Mar)" to calAudits.drop(6)
                    )
                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "${calAudits.size} scheduled",
                                searchQuery = calQuery,
                                onSearchChange = { calQuery = it },
                                searchPlaceholder = "Search calendar audits, dept, code…",
                                filterGroups = listOf(
                                    FilterGroupSpec("Status", listOf("All", "Planned", "In Progress", "Under Review", "Completed"), calStatusFilter) { calStatusFilter = it }
                                ),
                                onResetAll = { calQuery = ""; calStatusFilter = "All" },
                                testTagPrefix = "planning_calendar"
                            )
                        }
                        item {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("Schedule Horizon", style = MaterialTheme.typography.titleMedium)
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    listOf("Month", "Year (FY)").forEach { mode ->
                                        FilterChip(
                                            selected = calendarMode == mode,
                                            onClick = { calendarMode = mode },
                                            label = { Text(mode) },
                                            colors = auditFilterChipColors()
                                        )
                                    }
                                }
                            }
                        }
                        if (calendarMode == "Month") {
                            item {
                                Text("Scheduled Fieldwork & Milestones", style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            items(calAudits.sortedBy { it.startDate }, key = { "cal_${it.id}" }) { audit ->
                                AuditCard(
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(16.dp),
                                    elevation = 5.dp,
                                    onClick = { onOpenAudit(audit.id) }
                                ) {
                                    Row(
                                        modifier = Modifier.padding(14.dp),
                                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Surface(
                                            shape = RoundedCornerShape(12.dp),
                                            color = MaterialTheme.colorScheme.primaryContainer
                                        ) {
                                            Column(
                                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
                                                horizontalAlignment = Alignment.CenterHorizontally
                                            ) {
                                                Icon(Icons.Rounded.CalendarMonth, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                                                Text(audit.startDate.take(6), style = MonoCodeStyle, color = MaterialTheme.colorScheme.onPrimaryContainer)
                                            }
                                        }
                                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                            Text(audit.title, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                            Text(
                                                "${audit.departmentName} · ${audit.startDate} to ${audit.endDate}",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                            Text(
                                                "Lead: ${audit.leadAuditorName} · ${audit.estimatedDays} days",
                                                style = MaterialTheme.typography.labelSmall,
                                                color = MaterialTheme.colorScheme.primary
                                            )
                                        }
                                        StatusBadge(audit.status)
                                    }
                                }
                            }
                            if (committees.isNotEmpty()) {
                                item {
                                    Spacer(Modifier.height(4.dp))
                                    Text("Committee Meetings on Calendar", style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                                items(committees, key = { "cal_com_${it.id}" }) { c ->
                                    AuditCard(
                                        modifier = Modifier.fillMaxWidth(),
                                        shape = RoundedCornerShape(14.dp),
                                        elevation = 5.dp
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(14.dp),
                                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Icon(Icons.Rounded.Gavel, contentDescription = null, tint = AuditStatusColors.Purple, modifier = Modifier.size(22.dp))
                                            Column(modifier = Modifier.weight(1f)) {
                                                Text(c.name, style = MaterialTheme.typography.titleSmall)
                                                Text(
                                                    "${c.nextMeetingDate} · ${c.nextMeetingVenue}",
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                            }
                                            StatusBadge(c.meetingPhase)
                                        }
                                    }
                                }
                            }
                        } else {
                            // Year (FY) quarterly matrix view
                            quarters.forEach { (qLabel, qAudits) ->
                                item(key = qLabel) {
                                    AuditCard(
                                        modifier = Modifier.fillMaxWidth(),
                                        shape = RoundedCornerShape(16.dp),
                                        elevation = 6.dp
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
                                                Text(qLabel, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
                                                CodePill("${qAudits.size} audits")
                                            }
                                            if (qAudits.isEmpty()) {
                                                Text("No fieldwork scheduled in this quarter.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                            } else {
                                                qAudits.forEach { a ->
                                                    Surface(
                                                        onClick = { onOpenAudit(a.id) },
                                                        shape = RoundedCornerShape(10.dp),
                                                        color = MaterialTheme.colorScheme.surfaceVariant,
                                                        modifier = Modifier.fillMaxWidth()
                                                    ) {
                                                        Row(
                                                            modifier = Modifier.padding(10.dp),
                                                            horizontalArrangement = Arrangement.SpaceBetween,
                                                            verticalAlignment = Alignment.CenterVertically
                                                        ) {
                                                            Column(modifier = Modifier.weight(1f)) {
                                                                Text("${a.code} · ${a.title}", style = MaterialTheme.typography.labelLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                                                Text("${a.departmentName} · ${a.startDate} → ${a.endDate}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                                            }
                                                            StatusBadge(a.status)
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

                // =========================================================
                // TAB 5: RISK ASSESSMENT (Department Risk Table + Recalculate)
                // =========================================================
                5 -> {
                    val dark = isDarkSurface()
                    val filteredDepts = remember(departments, riskQuery, riskBandFilter, riskSort, riskRecalcCount) {
                        val list = departments.filter { d ->
                            val score = (d.riskScore + (if (riskRecalcCount % 2 == 1) 1 else 0)).coerceAtMost(99)
                            val band = when {
                                score >= 85 -> "Critical"
                                score >= 70 -> "High"
                                score >= 55 -> "Medium"
                                else -> "Low"
                            }
                            val matchesQ = riskQuery.isBlank() ||
                                d.name.contains(riskQuery, true) ||
                                d.code.contains(riskQuery, true) ||
                                d.headName.contains(riskQuery, true)
                            val matchesBand = riskBandFilter == "All" || band == riskBandFilter
                            matchesQ && matchesBand
                        }
                        when (riskSort) {
                            "Budget (High-Low)" -> list.sortedByDescending { it.annualBudgetCrore }
                            "Department (A-Z)" -> list.sortedBy { it.name }
                            else -> list.sortedByDescending { it.riskScore }
                        }
                    }

                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            AuditCard(
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(16.dp),
                                elevation = 5.dp
                            ) {
                                Row(
                                    modifier = Modifier.padding(14.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("Composite Risk Scoring Engine", style = MaterialTheme.typography.titleSmall)
                                        Text(
                                            if (riskRecalcCount == 0) "Weighted across budget exposure, prior paras & overdue ATRs"
                                            else "Recalculated ($riskRecalcCount×) using latest PFMS & compliance signals",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                    OutlinedButton(
                                        onClick = { riskRecalcCount++ },
                                        shape = RoundedCornerShape(10.dp),
                                        modifier = Modifier.testTag("planning_recalc_risk_btn")
                                    ) {
                                        Icon(Icons.Rounded.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                                        Spacer(Modifier.width(4.dp))
                                        Text("Recalculate")
                                    }
                                }
                            }
                        }
                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "${filteredDepts.size} departments scored",
                                searchQuery = riskQuery,
                                onSearchChange = { riskQuery = it },
                                searchPlaceholder = "Search department, code, head…",
                                filterGroups = listOf(
                                    FilterGroupSpec(
                                        label = "Risk Band",
                                        options = listOf("All", "Critical", "High", "Medium", "Low"),
                                        selected = riskBandFilter,
                                        onSelect = { riskBandFilter = it }
                                    )
                                ),
                                sortOptions = listOf("Risk Score (High-Low)", "Budget (High-Low)", "Department (A-Z)"),
                                selectedSort = riskSort,
                                defaultSort = "Risk Score (High-Low)",
                                onSortSelect = { riskSort = it },
                                onResetAll = {
                                    riskQuery = ""
                                    riskBandFilter = "All"
                                    riskSort = "Risk Score (High-Low)"
                                },
                                testTagPrefix = "planning_risk"
                            )
                        }
                        items(filteredDepts, key = { "risk_${it.id}" }) { dept ->
                            val score = (dept.riskScore + (if (riskRecalcCount % 2 == 1) 1 else 0)).coerceAtMost(99)
                            val accent = when {
                                score >= 85 -> if (dark) AuditStatusColors.DangerOnDark else AuditStatusColors.Danger
                                score >= 70 -> if (dark) AuditStatusColors.WarningOnDark else AuditStatusColors.WarningDark
                                else -> if (dark) AuditStatusColors.InfoOnDark else AuditStatusColors.Info
                            }
                            val cadenceRec = when {
                                score >= 85 -> "Quarterly Full Audit"
                                score >= 70 -> "Bi-Annual Focused Audit"
                                else -> "Annual Compliance Audit"
                            }
                            AuditCard(
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(16.dp),
                                elevation = 6.dp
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
                                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                            CodePill(dept.code)
                                            Text(dept.name, style = MaterialTheme.typography.titleSmall)
                                        }
                                        Text(
                                            "$score/100",
                                            style = MonoCodeStyle.copy(fontSize = 14.sp),
                                            color = accent,
                                            fontWeight = FontWeight.Bold
                                        )
                                    }
                                    AuditProgressBar(progressPercent = score, color = accent)
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(
                                            "Outlay: ₹${dept.annualBudgetCrore.toInt()} Cr · ${dept.employeeCount} staff",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                        StatusBadge(cadenceRec)
                                    }
                                }
                            }
                        }
                    }
                }

                // =========================================================
                // TAB 6: RESOURCES (Officer Workload & Availability)
                // =========================================================
                else -> {
                    val resourceRows = remember(auditors, audits, resQuery, resAvailFilter, resSort) {
                        val mapped = auditors.map { officer ->
                            val assigned = audits.filter {
                                it.leadAuditorName == officer.name || it.teamSummary.contains(officer.name, ignoreCase = true)
                            }
                            val activeDays = assigned.filter { it.status !in listOf("Completed", "Closed") }.sumOf { it.estimatedDays }
                            val loadPct = ((activeDays / 45.0) * 100).toInt().coerceIn(15, 100)
                            val availability = when {
                                loadPct >= 85 -> "Overloaded"
                                loadPct >= 60 -> "Busy"
                                else -> "Available"
                            }
                            Triple(officer, assigned.size to loadPct, availability)
                        }.filter { (officer, _, avail) ->
                            val matchesQ = resQuery.isBlank() ||
                                officer.name.contains(resQuery, true) ||
                                officer.designation.contains(resQuery, true) ||
                                officer.district.contains(resQuery, true)
                            val matchesAv = resAvailFilter == "All" || avail == resAvailFilter
                            matchesQ && matchesAv
                        }
                        when (resSort) {
                            "Load (Low-High)" -> mapped.sortedBy { it.second.second }
                            "Name (A-Z)" -> mapped.sortedBy { it.first.name }
                            else -> mapped.sortedByDescending { it.second.second }
                        }
                    }

                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "${resourceRows.size} audit officers tracked",
                                searchQuery = resQuery,
                                onSearchChange = { resQuery = it },
                                searchPlaceholder = "Search officer name, designation, district…",
                                filterGroups = listOf(
                                    FilterGroupSpec(
                                        label = "Availability",
                                        options = listOf("All", "Available", "Busy", "Overloaded"),
                                        selected = resAvailFilter,
                                        onSelect = { resAvailFilter = it }
                                    )
                                ),
                                sortOptions = listOf("Load (High-Low)", "Load (Low-High)", "Name (A-Z)"),
                                selectedSort = resSort,
                                defaultSort = "Load (High-Low)",
                                onSortSelect = { resSort = it },
                                onResetAll = {
                                    resQuery = ""
                                    resAvailFilter = "All"
                                    resSort = "Load (High-Low)"
                                },
                                testTagPrefix = "planning_resources"
                            )
                        }
                        items(resourceRows, key = { it.first.id }) { (officer, countAndLoad, availability) ->
                            val (assignedCount, loadPct) = countAndLoad
                            val barColor = when {
                                loadPct >= 85 -> AuditStatusColors.Danger
                                loadPct >= 60 -> AuditStatusColors.Warning
                                else -> AuditStatusColors.Success
                            }
                            AuditCard(
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(16.dp),
                                elevation = 6.dp
                            ) {
                                Column(
                                    modifier = Modifier.padding(14.dp),
                                    verticalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        UserAvatar(name = officer.name, colorHex = officer.avatarColorHex, sizeDp = 42)
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(officer.name, style = MaterialTheme.typography.titleMedium)
                                            Text(
                                                "${officer.designation} · ${officer.district}",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                        }
                                        StatusBadge(availability)
                                    }
                                    AuditProgressBar(progressPercent = loadPct, color = barColor)
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Text(
                                            "$assignedCount active/assigned engagements",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                        Text(
                                            "$loadPct% utilised",
                                            style = MonoCodeStyle,
                                            color = barColor,
                                            fontWeight = FontWeight.Bold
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

    if (showCreateAuditSheet && departments.isNotEmpty() && users.isNotEmpty()) {
        CreateAuditBottomSheet(
            departments = departments,
            users = users.filter { it.role in listOf("senior", "cao", "admin") }.ifEmpty { users },
            onDismiss = { showCreateAuditSheet = false },
            onCreate = { title, type, dept, priority, lead, budget ->
                onCreateAudit(title, type, dept, priority, lead, budget)
                showCreateAuditSheet = false
            }
        )
    }

    if (showAddAuditeeSheet) {
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        var code by remember { mutableStateOf("DDO-NEW-${auditeeUnits.size + 1}") }
        var name by remember { mutableStateOf("") }
        var district by remember { mutableStateOf("Lucknow") }
        var selectedDept by remember { mutableStateOf(departments.firstOrNull()?.name ?: "Finance Department") }
        var selectedBand by remember { mutableStateOf("High") }

        ModalBottomSheet(onDismissRequest = { showAddAuditeeSheet = false }, sheetState = sheetState) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 28.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("Register Auditee Unit", style = MaterialTheme.typography.headlineSmall)
                OutlinedTextField(value = code, onValueChange = { code = it }, label = { Text("DDO / Unit Code") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Auditee Office / Unit Name") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                OutlinedTextField(value = district, onValueChange = { district = it }, label = { Text("District") }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                Text("Risk Band", style = MaterialTheme.typography.labelLarge)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("Critical", "High", "Medium", "Low").forEach { b ->
                        FilterChip(selected = selectedBand == b, onClick = { selectedBand = b }, label = { Text(b) }, colors = auditFilterChipColors())
                    }
                }
                Button(
                    onClick = {
                        if (name.isNotBlank()) {
                            auditeeUnits.add(
                                0,
                                AuditeeUnitRecord(
                                    id = "au-${System.currentTimeMillis()}",
                                    code = code.ifBlank { "DDO-NEW" },
                                    name = name.trim(),
                                    departmentName = selectedDept,
                                    category = "DDO / Field Unit",
                                    district = district.ifBlank { "Lucknow" },
                                    riskBand = selectedBand,
                                    riskScore = when (selectedBand) {
                                        "Critical" -> 89
                                        "High" -> 76
                                        "Medium" -> 60
                                        else -> 42
                                    },
                                    lastAudited = "Never",
                                    nextDue = "Q2 FY 2026-27",
                                    overdue = selectedBand == "Critical",
                                    annualOutlayCrore = 125.0
                                )
                            )
                            showAddAuditeeSheet = false
                        }
                    },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Text("Save to Audit Universe")
                }
            }
        }
    }
}

@Composable
private fun PlanningMetricPill(label: String, value: String, accent: Color, modifier: Modifier = Modifier) {
    AuditCard(modifier = modifier, shape = RoundedCornerShape(14.dp), elevation = 5.dp) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 10.dp, horizontal = 8.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(value, style = MonoMetricStyle.copy(fontSize = 20.sp), color = accent)
            Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1)
        }
    }
}

@Composable
private fun PlanningMiniStat(label: String, value: String, modifier: Modifier = Modifier) {
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(10.dp),
        color = MaterialTheme.colorScheme.surfaceVariant
    ) {
        Column(modifier = Modifier.padding(10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(value, style = MonoCodeStyle, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onSurface)
            Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1)
        }
    }
}

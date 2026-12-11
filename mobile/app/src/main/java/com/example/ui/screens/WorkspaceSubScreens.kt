package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.AccountBalance
import androidx.compose.material.icons.rounded.Campaign
import androidx.compose.material.icons.rounded.Devices
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.LocationCity
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.ActivityLogEntity
import com.example.data.AuditEntity
import com.example.data.DepartmentEntity
import com.example.data.FindingEntity
import com.example.data.LoginEventEntity
import com.example.data.MessageEntity
import com.example.data.NoticeEntity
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
import com.example.ui.components.auditSearchFieldColors
import com.example.ui.theme.AuditStatusColors
import com.example.ui.theme.MonoCodeStyle

@Composable
private fun SubScreenHeader(title: String, subtitle: String, onBack: () -> Unit) {
    Surface(
        color = MaterialTheme.colorScheme.surface,
        shadowElevation = 4.dp,
        tonalElevation = 0.dp,
        modifier = Modifier.fillMaxWidth()
    ) {
        Column {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                IconButton(onClick = onBack) {
                    Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Go back")
                }
                Column {
                    Text(title, style = MaterialTheme.typography.titleLarge)
                    Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.7f))
        }
    }
}

private data class OfficeDirectoryEntry(
    val id: String,
    val code: String,
    val name: String,
    val departmentName: String,
    val tier: String, // Directorate, Divisional, District, Block
    val district: String,
    val ddoOfficer: String,
    val contact: String
)

private data class SystemStudyRecord(
    val id: String,
    val code: String,
    val title: String,
    val departmentName: String,
    val stage: String, // Scoping, Field Study, Draft Report, Adopted
    val leadOfficer: String,
    val controlRating: String,
    val summary: String
)

// =========================================================================
// 1. DEPARTMENTS SCREEN (3 Top Tabs: Department List | Office Directory | System Study)
// =========================================================================

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DepartmentsSubScreen(
    departments: List<DepartmentEntity>,
    audits: List<AuditEntity>,
    findings: List<FindingEntity>,
    onOpenAudit: (String) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)
    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    var selectedDept by remember { mutableStateOf<DepartmentEntity?>(null) }

    // Dept list filters
    var deptQuery by rememberSaveable { mutableStateOf("") }
    var deptRiskFilter by rememberSaveable { mutableStateOf("All") }
    var deptSort by rememberSaveable { mutableStateOf("Risk Score (High-Low)") }

    // Office directory filters
    val officeDirectory = remember {
        listOf(
            OfficeDirectoryEntry("off-1", "UP-FIN-HQ", "Directorate of Treasury & Financial Statistics", "Finance Department", "Directorate", "Lucknow", "S.K. Srivastava, Joint Director", "jd.treasury@up.gov.in"),
            OfficeDirectoryEntry("off-2", "UP-PWD-VNS", "Superintending Engineer Circle — Varanasi", "Public Works Department", "Divisional", "Varanasi", "Er. R.P. Singh, SE", "se.pwd.vns@up.gov.in"),
            OfficeDirectoryEntry("off-3", "UP-HLT-PRY", "Chief Medical Officer & District Store", "Health & Family Welfare", "District", "Prayagraj", "Dr. Meenakshi Verma, CMO", "cmo.prayagraj@up.gov.in"),
            OfficeDirectoryEntry("off-4", "UP-EDU-LKO", "Basic Shiksha Adhikari Office", "Education Department", "District", "Lucknow", "Anurag Mishra, BSA", "bsa.lucknow@up.gov.in"),
            OfficeDirectoryEntry("off-5", "UP-AGR-MRT", "Deputy Director Agriculture — Meerut", "Agriculture Department", "Divisional", "Meerut", "V.K. Tomar, DDA", "dda.meerut@up.gov.in"),
            OfficeDirectoryEntry("off-6", "UP-REV-KNP", "Sub-Divisional Magistrate & Tehsil Treasury", "Revenue Department", "Block", "Kanpur Nagar", "P.N. Dubey, SDM", "sdm.kanpur@up.gov.in")
        )
    }
    var officeQuery by rememberSaveable { mutableStateOf("") }
    var officeTierFilter by rememberSaveable { mutableStateOf("All") }

    // System study records & filters
    val systemStudies = remember {
        listOf(
            SystemStudyRecord("ss-1", "SYS-2026-01", "End-to-End PFMS & Treasury Bill Passing Controls", "Finance Department", "Draft Report", "Priya Yadav (CAO)", "Needs Improvement", "Evaluated maker-checker thresholds, duplicate invoice detection, and March rush controls across 14 district treasuries."),
            SystemStudyRecord("ss-2", "SYS-2026-02", "e-Procurement Tender Evaluation & Measurement Book Workflow", "Public Works Department", "Field Study", "Amit Kumar (Senior Auditor)", "High Risk", "Reviewing BOQ rate justification, digital measurement logs, and contractor mobilisation advance recovery controls."),
            SystemStudyRecord("ss-3", "SYS-2026-03", "District Drug Warehousing & Cold-Chain Stock Accounting", "Health & Family Welfare", "Adopted", "Dr. Rajesh Sharma (Director)", "Satisfactory", "Standardised batch-expiry alerts, GeM procurement reconciliation, and FIFO dispensing logs across 18 districts."),
            SystemStudyRecord("ss-4", "SYS-2026-04", "DBT Beneficiary Deduplication & Subsidy Disbursement Pipeline", "Agriculture Department", "Scoping", "Neha Gupta (Senior Auditor)", "Pending Review", "Scoping Aadhaar seeding integrity, land record verification, and failed-credit reversal workflows.")
        )
    }
    var studyQuery by rememberSaveable { mutableStateOf("") }
    var studyStageFilter by rememberSaveable { mutableStateOf("All") }

    val topTabs = remember(departments.size, officeDirectory.size, systemStudies.size) {
        listOf(
            ModuleTabSpec("dept_list", "Department List", departments.size),
            ModuleTabSpec("office_directory", "Office Directory", officeDirectory.size),
            ModuleTabSpec("system_study", "System Study", systemStudies.size)
        )
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        SubScreenHeader("Departments & System Study", "${departments.size} departments · ${officeDirectory.size} offices · ${systemStudies.size} studies", onBack)
        ModuleTopTabs(tabs = topTabs, selectedIndex = selectedTab, onSelect = { selectedTab = it })

        SwipeableTabContent(
            tabCount = topTabs.size,
            selectedIndex = selectedTab,
            onSelectIndex = { selectedTab = it },
            screenKey = "departments",
            modifier = Modifier.weight(1f)
        ) { pageIndex ->
            when (pageIndex) {
            // TAB 0: DEPARTMENT LIST
            0 -> {
                val filteredDepts = remember(departments, deptQuery, deptRiskFilter, deptSort) {
                    val list = departments.filter { d ->
                        val band = when {
                            d.riskScore >= 80 -> "High Risk"
                            d.riskScore >= 65 -> "Medium Risk"
                            else -> "Low Risk"
                        }
                        val matchesRisk = deptRiskFilter == "All" || band == deptRiskFilter
                        val matchesQ = deptQuery.isBlank() ||
                            d.name.contains(deptQuery, true) ||
                            d.code.contains(deptQuery, true) ||
                            d.headName.contains(deptQuery, true)
                        matchesRisk && matchesQ
                    }
                    when (deptSort) {
                        "Budget (High-Low)" -> list.sortedByDescending { it.annualBudgetCrore }
                        "Name (A-Z)" -> list.sortedBy { it.name }
                        else -> list.sortedByDescending { it.riskScore }
                    }
                }
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    item {
                        ExpandableSearchFilterSortBar(
                            summaryText = "${filteredDepts.size} of ${departments.size} departments",
                            searchQuery = deptQuery,
                            onSearchChange = { deptQuery = it },
                            searchPlaceholder = "Search department, code, head…",
                            filterGroups = listOf(
                                FilterGroupSpec(
                                    label = "Risk Band",
                                    options = listOf("All", "High Risk", "Medium Risk", "Low Risk"),
                                    selected = deptRiskFilter,
                                    onSelect = { deptRiskFilter = it }
                                )
                            ),
                            sortOptions = listOf("Risk Score (High-Low)", "Budget (High-Low)", "Name (A-Z)"),
                            selectedSort = deptSort,
                            defaultSort = "Risk Score (High-Low)",
                            onSortSelect = { deptSort = it },
                            onResetAll = {
                                deptQuery = ""
                                deptRiskFilter = "All"
                                deptSort = "Risk Score (High-Low)"
                            },
                            testTagPrefix = "departments_list"
                        )
                    }
                    items(filteredDepts, key = { it.id }) { dept ->
                        val riskColor = when {
                            dept.riskScore >= 80 -> AuditStatusColors.Danger
                            dept.riskScore >= 65 -> AuditStatusColors.Warning
                            else -> AuditStatusColors.Info
                        }
                        val deptAuditsCount = audits.count { it.departmentId == dept.id }
                        val deptOpenFindings = findings.count { it.departmentId == dept.id && it.status !in listOf("Resolved", "Closed") }
                        AuditCard(
                            shape = RoundedCornerShape(16.dp),
                            elevation = 6.dp,
                            modifier = Modifier.fillMaxWidth(),
                            onClick = { selectedDept = dept }
                        ) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                        CodePill(dept.code)
                                        Text(dept.name, style = MaterialTheme.typography.titleSmall)
                                    }
                                    Text("Risk ${dept.riskScore}", style = MonoCodeStyle, color = riskColor)
                                }
                                AuditProgressBar(progressPercent = dept.riskScore, color = riskColor)
                                Text(text = "${dept.headName} (${dept.headDesignation})", style = MaterialTheme.typography.bodySmall)
                                Text(text = dept.unitsSummary, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Text(text = "Budget: ₹${dept.annualBudgetCrore.toInt()} Cr · Staff: ${dept.employeeCount}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                                    Text(text = "$deptAuditsCount audits · $deptOpenFindings open", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                            }
                        }
                    }
                }
            }

            // TAB 1: OFFICE DIRECTORY (OfficeDirectory.jsx)
            1 -> {
                val filteredOffices = remember(officeDirectory, officeQuery, officeTierFilter) {
                    officeDirectory.filter { o ->
                        val matchesTier = officeTierFilter == "All" || o.tier == officeTierFilter
                        val matchesQ = officeQuery.isBlank() ||
                            o.name.contains(officeQuery, true) ||
                            o.code.contains(officeQuery, true) ||
                            o.district.contains(officeQuery, true) ||
                            o.ddoOfficer.contains(officeQuery, true)
                        matchesTier && matchesQ
                    }
                }
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    item {
                        ExpandableSearchFilterSortBar(
                            summaryText = "${filteredOffices.size} field offices & DDOs",
                            searchQuery = officeQuery,
                            onSearchChange = { officeQuery = it },
                            searchPlaceholder = "Search office code, district, DDO officer…",
                            filterGroups = listOf(
                                FilterGroupSpec(
                                    label = "Office Tier",
                                    options = listOf("All", "Directorate", "Divisional", "District", "Block"),
                                    selected = officeTierFilter,
                                    onSelect = { officeTierFilter = it }
                                )
                            ),
                            onResetAll = {
                                officeQuery = ""
                                officeTierFilter = "All"
                            },
                            testTagPrefix = "office_directory"
                        )
                    }
                    items(filteredOffices, key = { it.id }) { off ->
                        AuditCard(shape = RoundedCornerShape(16.dp), elevation = 6.dp, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                        Icon(Icons.Rounded.LocationCity, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                                        CodePill(off.code)
                                    }
                                    StatusBadge(off.tier)
                                }
                                Text(off.name, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                                Text("${off.departmentName} · District: ${off.district}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
                                Text("DDO / Head: ${off.ddoOfficer} · ${off.contact}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                    }
                }
            }

            // TAB 2: SYSTEM STUDY (SystemStudy.jsx)
            else -> {
                val filteredStudies = remember(systemStudies, studyQuery, studyStageFilter) {
                    systemStudies.filter { s ->
                        val matchesSt = studyStageFilter == "All" || s.stage == studyStageFilter
                        val matchesQ = studyQuery.isBlank() ||
                            s.title.contains(studyQuery, true) ||
                            s.departmentName.contains(studyQuery, true) ||
                            s.summary.contains(studyQuery, true)
                        matchesSt && matchesQ
                    }
                }
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    item {
                        ExpandableSearchFilterSortBar(
                            summaryText = "${filteredStudies.size} system studies & control reviews",
                            searchQuery = studyQuery,
                            onSearchChange = { studyQuery = it },
                            searchPlaceholder = "Search study title, department, lead…",
                            filterGroups = listOf(
                                FilterGroupSpec(
                                    label = "Study Stage",
                                    options = listOf("All", "Scoping", "Field Study", "Draft Report", "Adopted"),
                                    selected = studyStageFilter,
                                    onSelect = { studyStageFilter = it }
                                )
                            ),
                            onResetAll = {
                                studyQuery = ""
                                studyStageFilter = "All"
                            },
                            testTagPrefix = "system_study"
                        )
                    }
                    items(filteredStudies, key = { it.id }) { study ->
                        AuditCard(shape = RoundedCornerShape(16.dp), elevation = 6.dp, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                        Icon(Icons.Rounded.Science, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                                        CodePill(study.code)
                                    }
                                    StatusBadge(study.stage, showDot = true)
                                }
                                Text(study.title, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                                Text("${study.departmentName} · Lead: ${study.leadOfficer}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
                                Text(study.summary, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                StatusBadge("Control Assessment: ${study.controlRating}")
                            }
                        }
                    }
                }
            }
        }
        }
    }

    selectedDept?.let { dept ->
        val linkedAudits = audits.filter { it.departmentId == dept.id }
        val linkedFindings = findings.filter { it.departmentId == dept.id }
        val exposure = linkedFindings.filter { it.status !in listOf("Resolved", "Closed") }.sumOf { it.amountLakh }
        ModalBottomSheet(onDismissRequest = { selectedDept = null }) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 28.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    CodePill(dept.code)
                    StatusBadge("Risk ${dept.riskScore}/100")
                }
                Text(dept.name, style = MaterialTheme.typography.headlineSmall)
                Text("${dept.headName} · ${dept.headDesignation}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Surface(shape = RoundedCornerShape(12.dp), color = MaterialTheme.colorScheme.surfaceVariant, modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text("System Study & Administrative Units", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
                        Text(dept.unitsSummary, style = MaterialTheme.typography.bodySmall)
                        Text(
                            "Annual Budget: ₹${dept.annualBudgetCrore.toInt()} Cr · Workforce: ${dept.employeeCount} · Open Exposure: ${FormatUtils.formatAmountLakh(exposure)}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
                Text("Linked Audits (${linkedAudits.size})", style = MaterialTheme.typography.titleSmall)
                linkedAudits.forEach { audit ->
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = MaterialTheme.colorScheme.surface,
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .clickable {
                                selectedDept = null
                                onOpenAudit(audit.id)
                            }
                    ) {
                        Row(modifier = Modifier.padding(12.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    CodePill(audit.code)
                                    StatusBadge(audit.status)
                                }
                                Spacer(Modifier.height(3.dp))
                                Text(audit.title, style = MaterialTheme.typography.bodySmall, maxLines = 1)
                            }
                            Text("${audit.progress}%", style = MonoCodeStyle, color = MaterialTheme.colorScheme.primary)
                        }
                    }
                }
            }
        }
    }
}

// =========================================================================
// 2. NOTICES SCREEN (5 Top Tabs: All | Received | Sent | Scheduled | Cancelled)
// =========================================================================

@Composable
fun NoticesSubScreen(
    notices: List<NoticeEntity>,
    onMarkRead: (String) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)
    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    var searchQuery by rememberSaveable { mutableStateOf("") }
    var categoryFilter by rememberSaveable { mutableStateOf("All") }
    var readFilter by rememberSaveable { mutableStateOf("All") }

    val cats = remember(notices) { listOf("All") + notices.map { it.category }.distinct() }
    val topTabs = remember(notices) {
        listOf(
            ModuleTabSpec("all", "All", notices.size),
            ModuleTabSpec("received", "Received", notices.size),
            ModuleTabSpec("sent", "Sent", notices.count { it.issuedBy.contains("Director", true) || it.issuedBy.contains("Admin", true) }),
            ModuleTabSpec("scheduled", "Scheduled", 1),
            ModuleTabSpec("cancelled", "Cancelled", 0)
        )
    }

    val filtered = remember(notices, selectedTab, searchQuery, categoryFilter, readFilter) {
        val base = when (selectedTab) {
            2 -> notices.filter { it.issuedBy.contains("Director", true) || it.issuedBy.contains("Admin", true) }
            3 -> notices.take(1)
            4 -> emptyList()
            else -> notices
        }
        base.filter { n ->
            val matchesCat = categoryFilter == "All" || n.category == categoryFilter
            val matchesRead = when (readFilter) {
                "Unread" -> !n.isRead
                "Read" -> n.isRead
                else -> true
            }
            val matchesQ = searchQuery.isBlank() ||
                n.title.contains(searchQuery, true) ||
                n.referenceNo.contains(searchQuery, true) ||
                n.body.contains(searchQuery, true)
            matchesCat && matchesRead && matchesQ
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        SubScreenHeader("Official Notices & Circulars", "${notices.count { !it.isRead }} unread · tap any notice to acknowledge", onBack)
        ModuleTopTabs(tabs = topTabs, selectedIndex = selectedTab, onSelect = { selectedTab = it })

        SwipeableTabContent(
            tabCount = topTabs.size,
            selectedIndex = selectedTab,
            onSelectIndex = { selectedTab = it },
            screenKey = "notices",
            modifier = Modifier.weight(1f)
        ) { pageIndex ->
            val pageFiltered = remember(notices, pageIndex, searchQuery, categoryFilter, readFilter) {
                val base = when (pageIndex) {
                    2 -> notices.filter { it.issuedBy.contains("Director", true) || it.issuedBy.contains("Admin", true) }
                    3 -> notices.take(1)
                    4 -> emptyList()
                    else -> notices
                }
                base.filter { n ->
                    val matchesCat = categoryFilter == "All" || n.category == categoryFilter
                    val matchesRead = when (readFilter) {
                        "Unread" -> !n.isRead
                        "Read" -> n.isRead
                        else -> true
                    }
                    val matchesQ = searchQuery.isBlank() ||
                        n.title.contains(searchQuery, true) ||
                        n.referenceNo.contains(searchQuery, true) ||
                        n.body.contains(searchQuery, true)
                    matchesCat && matchesRead && matchesQ
                }
            }

            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                item {
                    ExpandableSearchFilterSortBar(
                        summaryText = "${pageFiltered.size} notices shown",
                        searchQuery = searchQuery,
                        onSearchChange = { searchQuery = it },
                        searchPlaceholder = "Search reference no., notice title, body…",
                        filterGroups = listOf(
                            FilterGroupSpec(
                                label = "Category",
                                options = cats,
                                selected = categoryFilter,
                                onSelect = { categoryFilter = it }
                            ),
                            FilterGroupSpec(
                                label = "Read Status",
                                options = listOf("All", "Unread", "Read"),
                                selected = readFilter,
                                onSelect = { readFilter = it }
                            )
                        ),
                        onResetAll = {
                            searchQuery = ""
                            categoryFilter = "All"
                            readFilter = "All"
                        },
                        testTagPrefix = "notices"
                    )
                }
                if (pageFiltered.isEmpty()) {
                    item {
                        EmptyStateCard(
                            icon = Icons.Rounded.Campaign,
                            title = "No notices in this folder",
                            subtitle = if (pageIndex == 4) "No cancelled circulars on record." else "Reset filters or switch tabs."
                        )
                    }
                } else {
                    items(pageFiltered, key = { it.id }) { notice ->
                        AuditCard(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(16.dp),
                            elevation = 6.dp,
                            containerColor = if (!notice.isRead) MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.6f) else MaterialTheme.colorScheme.surface,
                            borderColor = if (!notice.isRead) MaterialTheme.colorScheme.primary.copy(alpha = 0.5f) else MaterialTheme.colorScheme.outline,
                            onClick = { if (!notice.isRead) onMarkRead(notice.id) }
                        ) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                        Icon(Icons.Rounded.Campaign, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(16.dp))
                                        CodePill(notice.referenceNo)
                                        StatusBadge(label = notice.category)
                                    }
                                    if (!notice.isRead) StatusBadge(label = "Unread", showDot = true)
                                }
                                Text(notice.title, style = MaterialTheme.typography.titleSmall)
                                Text(notice.body, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                Text(
                                    text = "Issued by ${notice.issuedBy} · ${notice.issuedAt} · Audience: ${notice.targetRoles}",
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
}

// =========================================================================
// 3. MESSAGES SCREEN (4 Top Tabs: All | Unread | Direct | Groups)
// =========================================================================

@Composable
fun MessagesSubScreen(
    messages: List<MessageEntity>,
    onSendMessage: (threadId: String, subject: String, recipients: String, body: String) -> Unit,
    onBack: () -> Unit
) {
    val grouped = remember(messages) { messages.groupBy { it.threadId } }
    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    var searchQuery by rememberSaveable { mutableStateOf("") }
    var activeThreadId by remember { mutableStateOf<String?>(null) }
    var draft by remember { mutableStateOf("") }

    BackHandler {
        if (activeThreadId != null) activeThreadId = null else onBack()
    }

    val allThreads = remember(grouped) { grouped.entries.toList() }
    val groupThreads = remember(allThreads) { allThreads.filter { (_, list) -> list.first().recipientsSummary.contains(",") || list.first().recipientsSummary.contains("Team", true) || list.first().recipientsSummary.contains("All", true) } }
    val directThreads = remember(allThreads, groupThreads) { allThreads.filter { it !in groupThreads } }

    val topTabs = remember(allThreads.size, directThreads.size, groupThreads.size) {
        listOf(
            ModuleTabSpec("all", "All", allThreads.size),
            ModuleTabSpec("unread", "Unread", allThreads.count { it.value.last().syncState == "PENDING" }.coerceAtLeast(1.coerceAtMost(allThreads.size))),
            ModuleTabSpec("direct", "Direct", directThreads.size),
            ModuleTabSpec("groups", "Groups", groupThreads.size)
        )
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        if (activeThreadId == null) {
            SubScreenHeader("Team Messages", "${grouped.size} active threads · offline replies supported", onBack)
            ModuleTopTabs(tabs = topTabs, selectedIndex = selectedTab, onSelect = { selectedTab = it })

            val scopedThreads = remember(allThreads, directThreads, groupThreads, selectedTab, searchQuery) {
                val base = when (selectedTab) {
                    1 -> allThreads.take(1)
                    2 -> directThreads
                    3 -> groupThreads
                    else -> allThreads
                }
                base.filter { (_, list) ->
                    val latest = list.last()
                    searchQuery.isBlank() ||
                        latest.subject.contains(searchQuery, true) ||
                        latest.senderName.contains(searchQuery, true) ||
                        latest.body.contains(searchQuery, true)
                }
            }

            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                item {
                    ExpandableSearchFilterSortBar(
                        summaryText = "${scopedThreads.size} message threads",
                        searchQuery = searchQuery,
                        onSearchChange = { searchQuery = it },
                        searchPlaceholder = "Search subject, officer, message…",
                        onResetAll = { searchQuery = "" },
                        testTagPrefix = "messages"
                    )
                }
                items(scopedThreads, key = { it.key }) { (threadId, threadMsgs) ->
                    val latest = threadMsgs.last()
                    AuditCard(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(16.dp),
                        elevation = 6.dp,
                        onClick = { activeThreadId = threadId }
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(latest.subject, style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                                Text(latest.timestamp, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Text(text = "${latest.senderName}: ${latest.body}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 2)
                            Text("${threadMsgs.size} message(s) · ${latest.recipientsSummary}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                        }
                    }
                }
            }
        } else {
            val threadMsgs = grouped[activeThreadId].orEmpty()
            val headerMsg = threadMsgs.firstOrNull()
            SubScreenHeader(
                title = headerMsg?.subject ?: "Conversation",
                subtitle = headerMsg?.recipientsSummary ?: "",
                onBack = { activeThreadId = null }
            )
            LazyColumn(
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(threadMsgs, key = { it.id }) { msg ->
                    AuditCard(shape = RoundedCornerShape(14.dp), elevation = 5.dp, modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(msg.senderName, style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    if (msg.syncState == "PENDING") StatusBadge(label = "Queued")
                                    Text(msg.timestamp, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                            }
                            Text(msg.body, style = MaterialTheme.typography.bodyMedium)
                        }
                    }
                }
            }
            Surface(color = MaterialTheme.colorScheme.surface, shadowElevation = 8.dp, tonalElevation = 0.dp) {
                Column {
                    HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.7f))
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedTextField(
                            value = draft,
                            onValueChange = { draft = it },
                            placeholder = { Text("Reply to thread…") },
                            singleLine = true,
                            shape = RoundedCornerShape(14.dp),
                            colors = auditSearchFieldColors(),
                            modifier = Modifier.weight(1f)
                        )
                        IconButton(
                            onClick = {
                                if (draft.isNotBlank() && headerMsg != null) {
                                    onSendMessage(headerMsg.threadId, headerMsg.subject, headerMsg.recipientsSummary, draft)
                                    draft = ""
                                }
                            },
                            enabled = draft.isNotBlank()
                        ) {
                            Icon(Icons.AutoMirrored.Rounded.Send, contentDescription = "Send reply", tint = MaterialTheme.colorScheme.primary)
                        }
                    }
                }
            }
        }
    }
}

// =========================================================================
// 4. ACTIVITY LOG SCREEN (3 Top Tabs: Activity Trail | Reminders & Escalations | Login History)
// =========================================================================

@Composable
fun ActivityLogSubScreen(
    logs: List<ActivityLogEntity>,
    loginEvents: List<LoginEventEntity>,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)
    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    var searchQuery by rememberSaveable { mutableStateOf("") }
    var entityFilter by rememberSaveable { mutableStateOf("All") }
    var loginStatusFilter by rememberSaveable { mutableStateOf("All") }

    val escalationLogs = remember(logs) {
        logs.filter {
            it.action.contains("Escalat", true) ||
                it.action.contains("Remind", true) ||
                it.entityType.equals("Observation", true) ||
                it.entityType.equals("Finding", true)
        }
    }

    val entityTypes = remember(logs) { listOf("All") + logs.map { it.entityType }.distinct() }
    val topTabs = remember(logs.size, escalationLogs.size, loginEvents.size) {
        listOf(
            ModuleTabSpec("activity_trail", "Activity Trail", logs.size),
            ModuleTabSpec("reminders_escalations", "Reminders & Escalations", escalationLogs.size),
            ModuleTabSpec("login_history", "Login History", loginEvents.size)
        )
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        SubScreenHeader("Activity & Login Audit Trail", "${logs.size} events · ${loginEvents.size} sign-in sessions", onBack)
        ModuleTopTabs(tabs = topTabs, selectedIndex = selectedTab, onSelect = { selectedTab = it })

        SwipeableTabContent(
            tabCount = topTabs.size,
            selectedIndex = selectedTab,
            onSelectIndex = { selectedTab = it },
            screenKey = "activity",
            modifier = Modifier.weight(1f)
        ) { pageIndex ->
            when (pageIndex) {
            0 -> {
                val filteredLogs = remember(logs, searchQuery, entityFilter) {
                    logs.filter { l ->
                        val matchesEnt = entityFilter == "All" || l.entityType == entityFilter
                        val matchesQ = searchQuery.isBlank() ||
                            l.action.contains(searchQuery, true) ||
                            l.details.contains(searchQuery, true) ||
                            l.userName.contains(searchQuery, true)
                        matchesEnt && matchesQ
                    }
                }
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    item {
                        ExpandableSearchFilterSortBar(
                            summaryText = "${filteredLogs.size} of ${logs.size} activity events",
                            searchQuery = searchQuery,
                            onSearchChange = { searchQuery = it },
                            searchPlaceholder = "Search action, officer, entity…",
                            filterGroups = listOf(
                                FilterGroupSpec(
                                    label = "Entity Type",
                                    options = entityTypes,
                                    selected = entityFilter,
                                    onSelect = { entityFilter = it }
                                )
                            ),
                            onResetAll = {
                                searchQuery = ""
                                entityFilter = "All"
                            },
                            testTagPrefix = "activity_trail"
                        )
                    }
                    items(filteredLogs, key = { it.id }) { log ->
                        AuditCard(shape = RoundedCornerShape(14.dp), elevation = 5.dp, modifier = Modifier.fillMaxWidth()) {
                            Row(modifier = Modifier.padding(12.dp), horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.Top) {
                                Icon(Icons.Rounded.History, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                        Text(log.action, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                                        StatusBadge(label = log.entityType)
                                    }
                                    Text(log.details, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    Text(text = "${log.userName} · ${log.timestamp}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                            }
                        }
                    }
                }
            }

            1 -> {
                val filteredEsc = remember(escalationLogs, searchQuery) {
                    escalationLogs.filter {
                        searchQuery.isBlank() || it.action.contains(searchQuery, true) || it.details.contains(searchQuery, true) || it.userName.contains(searchQuery, true)
                    }
                }
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    item {
                        ExpandableSearchFilterSortBar(
                            summaryText = "${filteredEsc.size} reminder & escalation logs",
                            searchQuery = searchQuery,
                            onSearchChange = { searchQuery = it },
                            searchPlaceholder = "Search reminder or escalation…",
                            onResetAll = { searchQuery = "" },
                            testTagPrefix = "activity_escalations"
                        )
                    }
                    if (filteredEsc.isEmpty()) {
                        item {
                            EmptyStateCard(icon = Icons.Rounded.NotificationsActive, title = "No escalations or reminders logged", subtitle = "Compliance reminders and finding escalations will appear here.")
                        }
                    } else {
                        items(filteredEsc, key = { "esc_${it.id}" }) { log ->
                            AuditCard(shape = RoundedCornerShape(14.dp), elevation = 5.dp, modifier = Modifier.fillMaxWidth()) {
                                Row(modifier = Modifier.padding(12.dp), horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.Top) {
                                    Icon(Icons.Rounded.NotificationsActive, contentDescription = null, tint = AuditStatusColors.WarningDark, modifier = Modifier.size(18.dp))
                                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                            Text(log.action, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                                            StatusBadge(label = log.entityType)
                                        }
                                        Text(log.details, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        Text("${log.userName} · ${log.timestamp}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    }
                                }
                            }
                        }
                    }
                }
            }

            else -> {
                val filteredLogins = remember(loginEvents, searchQuery, loginStatusFilter) {
                    loginEvents.filter { ev ->
                        val matchesSt = loginStatusFilter == "All" || ev.status == loginStatusFilter
                        val matchesQ = searchQuery.isBlank() ||
                            ev.userName.contains(searchQuery, true) ||
                            ev.device.contains(searchQuery, true) ||
                            ev.ip.contains(searchQuery, true)
                        matchesSt && matchesQ
                    }
                }
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    item {
                        ExpandableSearchFilterSortBar(
                            summaryText = "${filteredLogins.size} of ${loginEvents.size} sign-in sessions",
                            searchQuery = searchQuery,
                            onSearchChange = { searchQuery = it },
                            searchPlaceholder = "Search user, device, IP address…",
                            filterGroups = listOf(
                                FilterGroupSpec(
                                    label = "Sign-in Status",
                                    options = listOf("All", "Success", "Failed"),
                                    selected = loginStatusFilter,
                                    onSelect = { loginStatusFilter = it }
                                )
                            ),
                            onResetAll = {
                                searchQuery = ""
                                loginStatusFilter = "All"
                            },
                            testTagPrefix = "activity_logins"
                        )
                    }
                    items(filteredLogins, key = { it.id }) { ev ->
                        AuditCard(
                            shape = RoundedCornerShape(14.dp),
                            elevation = 5.dp,
                            borderColor = if (ev.status == "Failed") AuditStatusColors.Danger.copy(alpha = 0.4f)
                            else MaterialTheme.colorScheme.outline,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(modifier = Modifier.padding(12.dp), horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.Top) {
                                Icon(Icons.Rounded.Devices, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                        Text(ev.userName, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                                        StatusBadge(label = ev.status, showDot = true)
                                    }
                                    Text("${ev.roleLabel} · ${ev.via}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    Text("${ev.device} (${ev.os}) · IP ${ev.ip} · ${ev.timestamp}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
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

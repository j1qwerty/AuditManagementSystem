package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.AccountBalance
import androidx.compose.material.icons.rounded.Analytics
import androidx.compose.material.icons.rounded.Assessment
import androidx.compose.material.icons.rounded.Gavel
import androidx.compose.material.icons.rounded.Payments
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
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
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.AuditEntity
import com.example.data.DepartmentEntity
import com.example.data.FindingEntity
import com.example.data.FlaggedTransactionEntity
import com.example.data.ObservationEntity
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
import com.example.ui.components.isDarkSurface
import com.example.ui.components.FormatUtils
import com.example.ui.theme.AuditStatusColors
import com.example.ui.theme.MonoCodeStyle
import com.example.ui.theme.MonoMetricStyle

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AnalyticsScreen(
    departments: List<DepartmentEntity>,
    audits: List<AuditEntity>,
    findings: List<FindingEntity>,
    observations: List<ObservationEntity> = emptyList(),
    flaggedTransactions: List<FlaggedTransactionEntity>,
    canReviewAnomalies: Boolean,
    onReviewTransaction: (FlaggedTransactionEntity, Boolean, String) -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)

    val dark = isDarkSurface()
    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    var activeTxn by remember { mutableStateOf<FlaggedTransactionEntity?>(null) }

    // Overview filters
    var overviewQuery by rememberSaveable { mutableStateOf("") }
    var overviewDeptFilter by rememberSaveable { mutableStateOf("All") }
    var overviewSort by rememberSaveable { mutableStateOf("Exposure (High-Low)") }

    // Official Metrics filters
    var metricsQuery by rememberSaveable { mutableStateOf("") }
    var metricsDeptFilter by rememberSaveable { mutableStateOf("All") }
    var metricsFyFilter by rememberSaveable { mutableStateOf("All FY") }

    // Risk Matrix state
    var selectedCell by remember { mutableStateOf<Pair<Int, Int>?>(null) }
    var matrixQuery by rememberSaveable { mutableStateOf("") }
    var matrixSort by rememberSaveable { mutableStateOf("Risk Score (High-Low)") }

    // Flagged Payments filters
    var txnQuery by rememberSaveable { mutableStateOf("") }
    var txnStatusFilter by rememberSaveable { mutableStateOf("All") }
    var txnModeFilter by rememberSaveable { mutableStateOf("All") }
    var txnSort by rememberSaveable { mutableStateOf("Amount (High-Low)") }

    val pendingAnomalies = remember(flaggedTransactions) {
        flaggedTransactions.count { it.reviewStatus == "Pending review" }
    }

    val topTabs = remember(flaggedTransactions.size, pendingAnomalies) {
        listOf(
            ModuleTabSpec("overview", "Overview"),
            ModuleTabSpec("official_metrics", "Official Metrics"),
            ModuleTabSpec("risk_matrix", "Risk Matrix"),
            ModuleTabSpec("flagged_payments", "Flagged Payments", flaggedTransactions.size)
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
                                Text("Analytics & PFMS", style = MaterialTheme.typography.titleLarge)
                                Text(
                                    "$pendingAnomalies pending PFMS alerts · ${departments.size} departments",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        },
                        navigationIcon = {
                            IconButton(onClick = onBack, modifier = Modifier.testTag("analytics_back_btn")) {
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
                screenKey = "analytics"
            ) { pageIndex ->
                when (pageIndex) {
                // =========================================================
                // TAB 0: OVERVIEW
                // =========================================================
                0 -> {
                    val deptNames = remember(departments) { listOf("All") + departments.map { it.name } }
                    val scopedDepts = remember(departments, overviewQuery, overviewDeptFilter, overviewSort, findings) {
                        val list = departments.filter { d ->
                            val matchesQ = overviewQuery.isBlank() ||
                                d.name.contains(overviewQuery, true) ||
                                d.code.contains(overviewQuery, true)
                            val matchesDept = overviewDeptFilter == "All" || d.name == overviewDeptFilter
                            matchesQ && matchesDept
                        }
                        when (overviewSort) {
                            "Risk Score (High-Low)" -> list.sortedByDescending { it.riskScore }
                            "Budget (High-Low)" -> list.sortedByDescending { it.annualBudgetCrore }
                            else -> list.sortedByDescending { d ->
                                findings.filter { it.departmentId == d.id }.sumOf { it.amountLakh }
                            }
                        }
                    }

                    val totalExposure = remember(findings) { findings.sumOf { it.amountLakh } }
                    val openFindings = remember(findings) { findings.count { it.status !in listOf("Resolved", "Closed") } }
                    val resolvedFindings = remember(findings) { findings.count { it.status in listOf("Resolved", "Closed") } }
                    val completedAudits = remember(audits) { audits.count { it.status in listOf("Completed", "Closed") } }
                    val avgProgress = remember(audits) { if (audits.isEmpty()) 0 else audits.map { it.progress }.average().toInt() }
                    val escalatedCount = remember(observations) { observations.count { it.status == "Escalated" } }

                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        // 6 KPI Grid (2 rows of 3)
                        item {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                AnalyticsKpiMini("Total Audits", "${audits.size}", MaterialTheme.colorScheme.primary, Modifier.weight(1f))
                                AnalyticsKpiMini("Avg Progress", "$avgProgress%", AuditStatusColors.Info, Modifier.weight(1f))
                                AnalyticsKpiMini("Completed", "$completedAudits", AuditStatusColors.Success, Modifier.weight(1f))
                            }
                        }
                        item {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                AnalyticsKpiMini("Open Findings", "$openFindings", AuditStatusColors.WarningDark, Modifier.weight(1f))
                                AnalyticsKpiMini("Exposure", FormatUtils.formatAmountLakh(totalExposure), AuditStatusColors.Danger, Modifier.weight(1f))
                                AnalyticsKpiMini("Escalated", "$escalatedCount", AuditStatusColors.Rose, Modifier.weight(1f))
                            }
                        }

                        // Audit Status Breakdown Card
                        item {
                            AuditCard(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp), elevation = 6.dp) {
                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Text("Audit Lifecycle Distribution", style = MaterialTheme.typography.titleMedium)
                                    val statuses = listOf("In Progress", "Under Review", "Scheduled", "Planned", "Completed")
                                    statuses.forEach { st ->
                                        val cnt = audits.count { it.status == st }
                                        val pct = if (audits.isEmpty()) 0 else (cnt * 100 / audits.size)
                                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                                Text(st, style = MaterialTheme.typography.bodySmall)
                                                Text("$cnt ($pct%)", style = MonoCodeStyle, color = MaterialTheme.colorScheme.primary)
                                            }
                                            AuditProgressBar(
                                                progressPercent = pct,
                                                color = when (st) {
                                                    "Completed" -> AuditStatusColors.Success
                                                    "Under Review" -> AuditStatusColors.Purple
                                                    "In Progress" -> AuditStatusColors.Info
                                                    else -> AuditStatusColors.Warning
                                                }
                                            )
                                        }
                                    }
                                }
                            }
                        }

                        // Findings Severity Breakdown
                        item {
                            AuditCard(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp), elevation = 6.dp) {
                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                        Text("Findings by Severity", style = MaterialTheme.typography.titleMedium)
                                        Text("$resolvedFindings/${findings.size} disposed", style = MonoCodeStyle, color = AuditStatusColors.Success)
                                    }
                                    listOf(
                                        "Critical" to AuditStatusColors.Danger,
                                        "High" to AuditStatusColors.WarningDark,
                                        "Medium" to AuditStatusColors.Info,
                                        "Low" to AuditStatusColors.Success
                                    ).forEach { (sev, color) ->
                                        val cnt = findings.count { it.severity == sev }
                                        val amt = findings.filter { it.severity == sev }.sumOf { it.amountLakh }
                                        val pct = if (findings.isEmpty()) 0 else (cnt * 100 / findings.size)
                                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                                Text("$sev ($cnt)", style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.Medium)
                                                Text(FormatUtils.formatAmountLakh(amt), style = MonoCodeStyle, color = color)
                                            }
                                            AuditProgressBar(progressPercent = pct, color = color)
                                        }
                                    }
                                }
                            }
                        }

                        // Department Benchmarking with Expandable Toolbar
                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "Department exposure & benchmarking (${scopedDepts.size})",
                                searchQuery = overviewQuery,
                                onSearchChange = { overviewQuery = it },
                                searchPlaceholder = "Search department or code…",
                                filterGroups = listOf(
                                    FilterGroupSpec(
                                        label = "Department",
                                        options = deptNames,
                                        selected = overviewDeptFilter,
                                        onSelect = { overviewDeptFilter = it }
                                    )
                                ),
                                sortOptions = listOf("Exposure (High-Low)", "Risk Score (High-Low)", "Budget (High-Low)"),
                                selectedSort = overviewSort,
                                defaultSort = "Exposure (High-Low)",
                                onSortSelect = { overviewSort = it },
                                onResetAll = {
                                    overviewQuery = ""
                                    overviewDeptFilter = "All"
                                    overviewSort = "Exposure (High-Low)"
                                },
                                testTagPrefix = "analytics_overview"
                            )
                        }

                        items(scopedDepts, key = { "ov_dept_${it.id}" }) { dept ->
                            val deptFindings = findings.filter { it.departmentId == dept.id && it.status !in listOf("Resolved", "Closed") }
                            val deptAudits = audits.filter { it.departmentId == dept.id }
                            val exposure = findings.filter { it.departmentId == dept.id }.sumOf { it.amountLakh }
                            AuditCard(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp), elevation = 6.dp) {
                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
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
                                            "${dept.riskScore}/100",
                                            style = MonoCodeStyle,
                                            fontWeight = FontWeight.Bold,
                                            color = if (dept.riskScore >= 80) AuditStatusColors.Danger else AuditStatusColors.WarningDark
                                        )
                                    }
                                    AuditProgressBar(
                                        progressPercent = dept.riskScore,
                                        color = if (dept.riskScore >= 80) AuditStatusColors.Danger else if (dept.riskScore >= 65) AuditStatusColors.Warning else AuditStatusColors.Info
                                    )
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                        Text("${deptAudits.size} audits · ${deptFindings.size} open findings · ₹${dept.annualBudgetCrore.toInt()} Cr", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        Text(FormatUtils.formatAmountLakh(exposure), style = MonoCodeStyle, color = MaterialTheme.colorScheme.primary)
                                    }
                                }
                            }
                        }
                    }
                }

                // =========================================================
                // TAB 1: OFFICIAL METRICS (Statutory Directorate Scorecard)
                // =========================================================
                1 -> {
                    val scopedAudits = remember(audits, metricsDeptFilter, metricsQuery) {
                        audits.filter {
                            (metricsDeptFilter == "All" || it.departmentName == metricsDeptFilter) &&
                                (metricsQuery.isBlank() || it.title.contains(metricsQuery, true) || it.departmentName.contains(metricsQuery, true))
                        }
                    }
                    val scopedFindings = remember(findings, metricsDeptFilter, metricsQuery) {
                        findings.filter {
                            (metricsDeptFilter == "All" || it.departmentName == metricsDeptFilter) &&
                                (metricsQuery.isBlank() || it.title.contains(metricsQuery, true) || it.departmentName.contains(metricsQuery, true))
                        }
                    }
                    val scopedObs = remember(observations, metricsDeptFilter, metricsQuery) {
                        observations.filter {
                            (metricsDeptFilter == "All" || it.departmentName == metricsDeptFilter) &&
                                (metricsQuery.isBlank() || it.title.contains(metricsQuery, true) || it.departmentName.contains(metricsQuery, true))
                        }
                    }
                    val totalFindings = scopedFindings.size.coerceAtLeast(1)
                    val disposedCount = scopedFindings.count { it.status in listOf("Resolved", "Closed") }
                    val disposalRate = (disposedCount * 100 / totalFindings)
                    val totalObs = scopedObs.size.coerceAtLeast(1)
                    val compliantObs = scopedObs.count { it.complianceStatus == "Compliant" || it.status == "Resolved" }
                    val atrCompliancePct = (compliantObs * 100 / totalObs)
                    val planCoveragePct = if (scopedAudits.isEmpty()) 0 else (scopedAudits.count { it.status != "Planned" } * 100 / scopedAudits.size)
                    val totalExposure = scopedFindings.sumOf { it.amountLakh }
                    val recoveredLakh = scopedFindings.filter { it.status in listOf("Resolved", "Closed") }.sumOf { it.amountLakh }
                    val recoveryPct = if (totalExposure <= 0.0) 0 else ((recoveredLakh / totalExposure) * 100).toInt()
                    val metricsActiveFilters = (if (metricsDeptFilter != "All") 1 else 0) + (if (metricsFyFilter != "All FY") 1 else 0)
                    val deptNames = remember(departments) { listOf("All") + departments.map { it.name }.distinct() }

                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "${scopedAudits.size} audits · ${scopedFindings.size} paras",
                                searchQuery = metricsQuery,
                                onSearchChange = { metricsQuery = it },
                                searchPlaceholder = "Filter official metrics by department or para…",
                                filterGroups = listOf(
                                    FilterGroupSpec("Fiscal Year", listOf("All FY", "FY 2025-26", "FY 2026-27"), metricsFyFilter) { metricsFyFilter = it },
                                    FilterGroupSpec("Department", deptNames, metricsDeptFilter) { metricsDeptFilter = it }
                                ),
                                onResetAll = {
                                    metricsQuery = ""
                                    metricsDeptFilter = "All"
                                    metricsFyFilter = "All FY"
                                },
                                testTagPrefix = "analytics_metrics"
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
                                    Icon(Icons.Rounded.Verified, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(28.dp))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("Directorate Official Performance Metrics ($metricsFyFilter)", style = MaterialTheme.typography.titleMedium)
                                        Text(
                                            "Statutory KPIs aligned with Finance Dept GO-114 & PAC quarterly review standards",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                }
                            }
                        }

                        val statutoryKpis = listOf(
                            Triple("Audit Plan Execution Coverage", planCoveragePct, "Target ≥ 85% of annual risk-based plan initiated"),
                            Triple("Audit Para Disposal Rate", disposalRate, "$disposedCount of ${findings.size} audit paras settled / closed"),
                            Triple("ATR Compliance Settlement", atrCompliancePct, "$compliantObs of ${observations.size} observations verified compliant"),
                            Triple("Financial Recovery Realisation", recoveryPct, "${FormatUtils.formatAmountLakh(recoveredLakh)} recovered of ${FormatUtils.formatAmountLakh(totalExposure)}")
                        )

                        items(statutoryKpis) { (title, pct, note) ->
                            val barColor = when {
                                pct >= 75 -> AuditStatusColors.Success
                                pct >= 45 -> AuditStatusColors.Warning
                                else -> AuditStatusColors.Danger
                            }
                            AuditCard(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp), elevation = 6.dp) {
                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                        Text(title, style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                                        Text("$pct%", style = MonoMetricStyle.copy(fontSize = 18.sp), color = barColor)
                                    }
                                    AuditProgressBar(progressPercent = pct, color = barColor)
                                    Text(note, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                }
                            }
                        }

                        // Quarterly Statutory Summary Table
                        item {
                            AuditCard(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp), elevation = 6.dp) {
                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                    Text("Quarterly Disposal & Recovery Ledger (FY 2025-26)", style = MaterialTheme.typography.titleMedium)
                                    listOf(
                                        Triple("Q1 (Apr–Jun)", "18 issued · 12 settled", "₹42.5L recovered"),
                                        Triple("Q2 (Jul–Sep)", "24 issued · 17 settled", "₹68.2L recovered"),
                                        Triple("Q3 (Oct–Dec)", "21 issued · 15 settled", "₹54.8L recovered"),
                                        Triple("Q4 (Jan–Mar)", "16 issued · 11 settled", "₹39.4L recovered")
                                    ).forEachIndexed { i, (q, paras, rec) ->
                                        if (i > 0) HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.45f))
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                            Column {
                                                Text(q, style = MaterialTheme.typography.titleSmall)
                                                Text(paras, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                            }
                                            Text(rec, style = MonoCodeStyle, color = AuditStatusColors.Success, fontWeight = FontWeight.Bold)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                // =========================================================
                // TAB 2: RISK MATRIX (5x5 Interactive Heatmap + Dept Scores)
                // =========================================================
                2 -> {
                    val filteredMatrixDepts = remember(departments, matrixQuery, matrixSort) {
                        val list = departments.filter {
                            matrixQuery.isBlank() || it.name.contains(matrixQuery, true) || it.code.contains(matrixQuery, true)
                        }
                        when (matrixSort) {
                            "Department (A-Z)" -> list.sortedBy { it.name }
                            "Budget (High-Low)" -> list.sortedByDescending { it.annualBudgetCrore }
                            else -> list.sortedByDescending { it.riskScore }
                        }
                    }

                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            AuditCard(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(18.dp), elevation = 6.dp) {
                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Text("5 × 5 Likelihood vs Impact Risk Matrix", style = MaterialTheme.typography.titleMedium)
                                    Text(
                                        "Tap any cell to inspect departments positioned in that band.",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    Spacer(Modifier.height(4.dp))
                                    for (row in 5 downTo 1) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text("L$row", style = MonoCodeStyle, modifier = Modifier.width(24.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
                                            for (col in 1..5) {
                                                val score = row * col
                                                val cellColor = when {
                                                    score >= 16 -> AuditStatusColors.Danger
                                                    score >= 10 -> AuditStatusColors.Warning
                                                    score >= 5 -> AuditStatusColors.Info
                                                    else -> AuditStatusColors.Success
                                                }
                                                val deptsInCell = departments.filter { d ->
                                                    val lr = ((d.riskScore / 20) + 1).coerceIn(1, 5)
                                                    val ic = ((d.annualBudgetCrore / 1000.0).toInt() + 2).coerceIn(1, 5)
                                                    lr == row && ic == col
                                                }
                                                val isSelected = selectedCell == (row to col)
                                                Surface(
                                                    shape = RoundedCornerShape(10.dp),
                                                    color = cellColor.copy(alpha = if (deptsInCell.isNotEmpty()) 0.30f else 0.12f),
                                                    border = BorderStroke(
                                                        width = if (isSelected) 2.dp else 1.dp,
                                                        color = if (isSelected) MaterialTheme.colorScheme.primary else cellColor.copy(alpha = 0.45f)
                                                    ),
                                                    modifier = Modifier
                                                        .weight(1f)
                                                        .height(46.dp)
                                                        .clickable { selectedCell = row to col }
                                                ) {
                                                    Box(contentAlignment = Alignment.Center) {
                                                        Text(
                                                            text = if (deptsInCell.isEmpty()) "·" else "${deptsInCell.size}",
                                                            style = MonoCodeStyle.copy(fontWeight = FontWeight.Bold),
                                                            color = MaterialTheme.colorScheme.onSurface
                                                        )
                                                    }
                                                }
                                            }
                                        }
                                    }
                                    Row(
                                        modifier = Modifier.fillMaxWidth().padding(start = 30.dp),
                                        horizontalArrangement = Arrangement.SpaceAround
                                    ) {
                                        (1..5).forEach { col ->
                                            Text("I$col", style = MonoCodeStyle, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        }
                                    }
                                }
                            }
                        }

                        selectedCell?.let { (r, c) ->
                            val matched = departments.filter { d ->
                                val lr = ((d.riskScore / 20) + 1).coerceIn(1, 5)
                                val ic = ((d.annualBudgetCrore / 1000.0).toInt() + 2).coerceIn(1, 5)
                                lr == r && ic == c
                            }
                            item {
                                Surface(
                                    shape = RoundedCornerShape(16.dp),
                                    color = MaterialTheme.colorScheme.primaryContainer,
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                        Text("Selected Cell: Likelihood L$r × Impact I$c", style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.onPrimaryContainer)
                                        if (matched.isEmpty()) {
                                            Text("No departments currently sit in this exact risk band.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onPrimaryContainer)
                                        } else {
                                            matched.forEach { d ->
                                                Text("• ${d.name} (${d.code}) — Risk ${d.riskScore}/100 · Budget ₹${d.annualBudgetCrore.toInt()} Cr", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onPrimaryContainer)
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "${filteredMatrixDepts.size} department risk scores",
                                searchQuery = matrixQuery,
                                onSearchChange = { matrixQuery = it },
                                searchPlaceholder = "Search department…",
                                sortOptions = listOf("Risk Score (High-Low)", "Budget (High-Low)", "Department (A-Z)"),
                                selectedSort = matrixSort,
                                defaultSort = "Risk Score (High-Low)",
                                onSortSelect = { matrixSort = it },
                                onResetAll = {
                                    matrixQuery = ""
                                    matrixSort = "Risk Score (High-Low)"
                                    selectedCell = null
                                },
                                testTagPrefix = "analytics_matrix"
                            )
                        }

                        items(filteredMatrixDepts, key = { "mx_${it.id}" }) { dept ->
                            AuditCard(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(14.dp), elevation = 5.dp) {
                                Row(
                                    modifier = Modifier.padding(14.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                            CodePill(dept.code)
                                            Text(dept.name, style = MaterialTheme.typography.titleSmall)
                                        }
                                        Text("Budget ₹${dept.annualBudgetCrore.toInt()} Cr · ${dept.headName}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    }
                                    Text(
                                        "${dept.riskScore}/100",
                                        style = MonoCodeStyle.copy(fontSize = 15.sp),
                                        fontWeight = FontWeight.Bold,
                                        color = if (dept.riskScore >= 80) AuditStatusColors.Danger else AuditStatusColors.WarningDark
                                    )
                                }
                            }
                        }
                    }
                }

                // =========================================================
                // TAB 3: FLAGGED PAYMENTS (PFMS Anomaly Triage)
                // =========================================================
                else -> {
                    val filteredTxns = remember(flaggedTransactions, txnQuery, txnStatusFilter, txnModeFilter, txnSort) {
                        val list = flaggedTransactions.filter { txn ->
                            val matchesQ = txnQuery.isBlank() ||
                                txn.vendor.contains(txnQuery, true) ||
                                txn.refNo.contains(txnQuery, true) ||
                                txn.departmentName.contains(txnQuery, true) ||
                                txn.anomalyReason.contains(txnQuery, true)
                            val matchesStatus = when (txnStatusFilter) {
                                "Pending" -> txn.reviewStatus == "Pending review"
                                "Accepted" -> txn.reviewStatus == "Accepted"
                                "False Positive" -> txn.reviewStatus.contains("Rejected", true)
                                else -> true
                            }
                            val matchesMode = txnModeFilter == "All" || txn.mode == txnModeFilter
                            matchesQ && matchesStatus && matchesMode
                        }
                        when (txnSort) {
                            "Risk Score (High-Low)" -> list.sortedByDescending { it.riskScore }
                            "Date (Latest)" -> list.sortedByDescending { it.date }
                            else -> list.sortedByDescending { it.amountLakh }
                        }
                    }

                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            val totalFlaggedLakh = flaggedTransactions.sumOf { it.amountLakh }
                            val acceptedCnt = flaggedTransactions.count { it.reviewStatus == "Accepted" }
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                AnalyticsKpiMini("Pending", "$pendingAnomalies", AuditStatusColors.WarningDark, Modifier.weight(1f))
                                AnalyticsKpiMini("Accepted", "$acceptedCnt", AuditStatusColors.Danger, Modifier.weight(1f))
                                AnalyticsKpiMini("Flagged Vol.", FormatUtils.formatAmountLakh(totalFlaggedLakh), MaterialTheme.colorScheme.primary, Modifier.weight(1f))
                            }
                        }
                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "${filteredTxns.size} of ${flaggedTransactions.size} PFMS alerts",
                                searchQuery = txnQuery,
                                onSearchChange = { txnQuery = it },
                                searchPlaceholder = "Search vendor, PFMS ref, anomaly reason…",
                                filterGroups = listOf(
                                    FilterGroupSpec(
                                        label = "Review Status",
                                        options = listOf("All", "Pending", "Accepted", "False Positive"),
                                        selected = txnStatusFilter,
                                        onSelect = { txnStatusFilter = it }
                                    ),
                                    FilterGroupSpec(
                                        label = "Payment Mode",
                                        options = listOf("All", "PFMS", "RTGS", "NEFT"),
                                        selected = txnModeFilter,
                                        onSelect = { txnModeFilter = it }
                                    )
                                ),
                                sortOptions = listOf("Amount (High-Low)", "Risk Score (High-Low)", "Date (Latest)"),
                                selectedSort = txnSort,
                                defaultSort = "Amount (High-Low)",
                                onSortSelect = { txnSort = it },
                                onResetAll = {
                                    txnQuery = ""
                                    txnStatusFilter = "All"
                                    txnModeFilter = "All"
                                    txnSort = "Amount (High-Low)"
                                },
                                testTagPrefix = "analytics_pfms"
                            )
                        }
                        if (filteredTxns.isEmpty()) {
                            item {
                                EmptyStateCard(
                                    icon = Icons.Rounded.Payments,
                                    title = "No matching PFMS alerts",
                                    subtitle = "Reset your search or filters to view all flagged treasury payments."
                                )
                            }
                        } else {
                            items(filteredTxns, key = { it.id }) { txn ->
                                val riskAccent = when {
                                    txn.riskScore >= 85 -> if (dark) AuditStatusColors.DangerOnDark else AuditStatusColors.Danger
                                    txn.riskScore >= 70 -> if (dark) AuditStatusColors.WarningOnDark else AuditStatusColors.WarningDark
                                    else -> if (dark) AuditStatusColors.InfoOnDark else AuditStatusColors.Info
                                }
                                AuditCard(
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(16.dp),
                                    elevation = 6.dp,
                                    onClick = { activeTxn = txn }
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
                                                CodePill(txn.refNo)
                                                CodePill(txn.mode)
                                            }
                                            StatusBadge(txn.reviewStatus)
                                        }
                                        Text(txn.vendor, style = MaterialTheme.typography.titleMedium)
                                        Text(
                                            "${txn.departmentName} · ${txn.date} · ${txn.description}",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                        Surface(
                                            shape = RoundedCornerShape(10.dp),
                                            color = riskAccent.copy(alpha = if (dark) 0.18f else 0.09f),
                                            modifier = Modifier.fillMaxWidth()
                                        ) {
                                            Text(
                                                text = "Anomaly: ${txn.anomalyReason}",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = riskAccent,
                                                modifier = Modifier.padding(10.dp)
                                            )
                                        }
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text(
                                                FormatUtils.formatAmountLakh(txn.amountLakh),
                                                style = MonoMetricStyle.copy(fontSize = 18.sp),
                                                color = MaterialTheme.colorScheme.onSurface
                                            )
                                            Text(
                                                "Risk Score ${txn.riskScore}/100",
                                                style = MonoCodeStyle,
                                                color = riskAccent,
                                                fontWeight = FontWeight.Bold
                                            )
                                        }
                                        if (txn.reviewNote.isNotBlank()) {
                                            Text(
                                                "Reviewed by ${txn.reviewedBy ?: "Auditor"}: ${txn.reviewNote}",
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
            }
        }
    }

    activeTxn?.let { txn ->
        FlaggedTransactionReviewSheet(
            txn = txn,
            canReview = canReviewAnomalies,
            onDismiss = { activeTxn = null },
            onSubmit = { accept, note ->
                onReviewTransaction(txn, accept, note)
                activeTxn = null
            }
        )
    }
}

@Composable
private fun AnalyticsKpiMini(label: String, value: String, accent: Color, modifier: Modifier = Modifier) {
    AuditCard(modifier = modifier, shape = RoundedCornerShape(14.dp), elevation = 5.dp) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 10.dp, horizontal = 8.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(value, style = MonoMetricStyle.copy(fontSize = 17.sp), color = accent, maxLines = 1)
            Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1)
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun FlaggedTransactionReviewSheet(
    txn: FlaggedTransactionEntity,
    canReview: Boolean,
    onDismiss: () -> Unit,
    onSubmit: (Boolean, String) -> Unit
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    var note by remember { mutableStateOf(txn.reviewNote) }

    ModalBottomSheet(onDismissRequest = onDismiss, sheetState = sheetState) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                CodePill(txn.refNo)
                StatusBadge(txn.reviewStatus)
            }
            Text(txn.vendor, style = MaterialTheme.typography.titleLarge)
            Text(
                "${txn.departmentName} · ${FormatUtils.formatAmountLakh(txn.amountLakh)} via ${txn.mode} on ${txn.date}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surfaceVariant,
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("Automated Detection Reason", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                    Text(txn.anomalyReason, style = MaterialTheme.typography.bodySmall)
                }
            }

            if (canReview) {
                OutlinedTextField(
                    value = note,
                    onValueChange = { note = it },
                    label = { Text("Audit Reviewer Remarks") },
                    placeholder = { Text("Document verification basis or linked finding reference…") },
                    minLines = 3,
                    modifier = Modifier.fillMaxWidth()
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    OutlinedButton(
                        onClick = { onSubmit(false, note.ifBlank { "Verified genuine against voucher & rate contract." }) },
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text("False Positive")
                    }
                    Button(
                        onClick = { onSubmit(true, note.ifBlank { "Accepted anomaly for formal audit para / requisition." }) },
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = AuditStatusColors.Danger)
                    ) {
                        Text("Accept Alert")
                    }
                }
            } else {
                Text(
                    "Your current role has read-only access to PFMS anomaly reviews.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

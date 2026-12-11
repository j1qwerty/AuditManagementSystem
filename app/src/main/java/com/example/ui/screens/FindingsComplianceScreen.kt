package com.example.ui.screens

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
import androidx.compose.material.icons.rounded.CheckCircleOutline
import androidx.compose.material.icons.rounded.FactCheck
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.PriorityHigh
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.FindingEntity
import com.example.data.ObservationEntity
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
import com.example.ui.theme.AuditStatusColors
import com.example.ui.theme.MonoCodeStyle
import com.example.ui.theme.MonoMetricStyle

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FindingsComplianceScreen(
    findings: List<FindingEntity>,
    observations: List<ObservationEntity>,
    canEscalate: Boolean,
    onRespondToFinding: (FindingEntity, String, String) -> Unit,
    onReminderOrEscalate: (ObservationEntity, Boolean, String) -> Unit,
    onResolveObservation: (ObservationEntity, String) -> Unit
) {
    var selectedTab by rememberSaveable { mutableIntStateOf(0) }

    // Findings filters
    var findingQuery by rememberSaveable { mutableStateOf("") }
    var severityFilter by rememberSaveable { mutableStateOf("All") }
    var findingStatusFilter by rememberSaveable { mutableStateOf("All") }
    var findingSort by rememberSaveable { mutableStateOf("Amount (High-Low)") }

    // Objection register filters
    var objQuery by rememberSaveable { mutableStateOf("") }
    var objStatusFilter by rememberSaveable { mutableStateOf("All") }
    var objSort by rememberSaveable { mutableStateOf("Exposure (High-Low)") }

    // Compliance filters
    var obsQuery by rememberSaveable { mutableStateOf("") }
    var obsCompFilter by rememberSaveable { mutableStateOf("All") }
    var obsSort by rememberSaveable { mutableStateOf("Escalation Level") }

    // Comms log filter
    var commsQuery by rememberSaveable { mutableStateOf("") }

    var selectedFinding by remember { mutableStateOf<FindingEntity?>(null) }
    var actionObservation by remember { mutableStateOf<Pair<ObservationEntity, Boolean>?>(null) }

    val openObsCount = remember(observations) { observations.count { it.status == "Open" || it.status == "In Progress" } }
    val escalatedObsCount = remember(observations) { observations.count { it.status == "Escalated" } }
    val resolvedObsCount = remember(observations) { observations.count { it.status == "Resolved" } }
    val commsEntries = remember(observations) {
        observations.filter { it.remindersSent > 0 || it.escalationRemarks.isNotBlank() || it.resolutionNote.isNotBlank() }
    }

    // All 7 Top Tabs across Findings.jsx + ObjectionRegister.jsx + Compliance.jsx
    val topTabs = remember(findings.size, openObsCount, escalatedObsCount, resolvedObsCount, observations.size, commsEntries.size) {
        listOf(
            ModuleTabSpec("findings", "Findings", findings.size),
            ModuleTabSpec("objection_register", "Objection Register", findings.size),
            ModuleTabSpec("comp_open", "Open", openObsCount),
            ModuleTabSpec("comp_escalated", "Escalated", escalatedObsCount),
            ModuleTabSpec("comp_resolved", "Resolved", resolvedObsCount),
            ModuleTabSpec("comp_all", "All Cases", observations.size),
            ModuleTabSpec("comms_log", "Comms Log", commsEntries.size)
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
            screenKey = "findings",
            modifier = Modifier.weight(1f)
        ) { pageIndex ->
            when (pageIndex) {
            // =========================================================
            // TAB 0: FINDINGS REGISTER
            // =========================================================
            0 -> {
                val filteredFindings = remember(findings, findingQuery, severityFilter, findingStatusFilter, findingSort) {
                    val list = findings.filter { f ->
                        val matchesSev = when (severityFilter) {
                            "All" -> true
                            "Overdue" -> f.dueDate.contains("Overdue", ignoreCase = true)
                            "Monetary" -> f.amountLakh > 0.0
                            else -> f.severity == severityFilter
                        }
                        val matchesSt = findingStatusFilter == "All" || f.status == findingStatusFilter
                        val matchesQ = findingQuery.isBlank() ||
                            f.title.contains(findingQuery, true) ||
                            f.departmentName.contains(findingQuery, true) ||
                            f.auditCode.contains(findingQuery, true) ||
                            f.category.contains(findingQuery, true)
                        matchesSev && matchesSt && matchesQ
                    }
                    when (findingSort) {
                        "Severity" -> list.sortedBy {
                            when (it.severity) {
                                "Critical" -> 0
                                "High" -> 1
                                "Medium" -> 2
                                else -> 3
                            }
                        }
                        "Title (A-Z)" -> list.sortedBy { it.title }
                        else -> list.sortedByDescending { it.amountLakh }
                    }
                }

                val openExposure = remember(findings) {
                    findings.filter { it.status !in listOf("Resolved", "Closed") }.sumOf { it.amountLakh }
                }
                val openCount = remember(findings) { findings.count { it.status !in listOf("Resolved", "Closed") } }
                val disposedCount = remember(findings) { findings.count { it.status in listOf("Resolved", "Closed") } }

                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            FcMetricCard("Open Paras", "$openCount", MaterialTheme.colorScheme.primary, Modifier.weight(1f))
                            FcMetricCard("Disposed", "$disposedCount", AuditStatusColors.Success, Modifier.weight(1f))
                            FcMetricCard("Exposure", FormatUtils.formatAmountLakh(openExposure), AuditStatusColors.Danger, Modifier.weight(1f))
                        }
                    }
                    item {
                        ExpandableSearchFilterSortBar(
                            summaryText = "${filteredFindings.size} of ${findings.size} findings",
                            searchQuery = findingQuery,
                            onSearchChange = { findingQuery = it },
                            searchPlaceholder = "Search finding, audit code, department…",
                            filterGroups = listOf(
                                FilterGroupSpec(
                                    label = "Severity / Quick Filter",
                                    options = listOf("All", "Critical", "High", "Medium", "Low", "Overdue", "Monetary"),
                                    selected = severityFilter,
                                    onSelect = { severityFilter = it }
                                ),
                                FilterGroupSpec(
                                    label = "Lifecycle Status",
                                    options = listOf("All", "Open", "Action Planned", "Under Review", "Resolved", "Closed"),
                                    selected = findingStatusFilter,
                                    onSelect = { findingStatusFilter = it }
                                )
                            ),
                            sortOptions = listOf("Amount (High-Low)", "Severity", "Title (A-Z)"),
                            selectedSort = findingSort,
                            defaultSort = "Amount (High-Low)",
                            onSortSelect = { findingSort = it },
                            onResetAll = {
                                findingQuery = ""
                                severityFilter = "All"
                                findingStatusFilter = "All"
                                findingSort = "Amount (High-Low)"
                            },
                            testTagPrefix = "findings_list"
                        )
                    }
                    if (filteredFindings.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.FactCheck,
                                title = "No matching findings",
                                subtitle = "Reset filters or switch tabs to inspect all audit findings."
                            )
                        }
                    } else {
                        items(filteredFindings, key = { it.id }) { finding ->
                            FindingRowCard(finding = finding, onClick = { selectedFinding = finding })
                        }
                    }
                }
            }

            // =========================================================
            // TAB 1: OBJECTION REGISTER (Statutory Recovery & Disposal Ledger)
            // =========================================================
            1 -> {
                val groupedByDept = remember(findings, objQuery, objStatusFilter, objSort) {
                    val scoped = findings.filter { f ->
                        val matchesQ = objQuery.isBlank() ||
                            f.departmentName.contains(objQuery, true) ||
                            f.title.contains(objQuery, true) ||
                            f.auditCode.contains(objQuery, true)
                        val matchesSt = when (objStatusFilter) {
                            "Outstanding" -> f.status !in listOf("Resolved", "Closed")
                            "Disposed" -> f.status in listOf("Resolved", "Closed")
                            else -> true
                        }
                        matchesQ && matchesSt
                    }
                    val groups = scoped.groupBy { it.departmentName }.entries.map { (dept, list) ->
                        val gross = list.sumOf { it.amountLakh }
                        val settled = list.filter { it.status in listOf("Resolved", "Closed") }.sumOf { it.amountLakh }
                        val outstanding = (gross - settled).coerceAtLeast(0.0)
                        val disposalPct = if (list.isEmpty()) 0 else (list.count { it.status in listOf("Resolved", "Closed") } * 100 / list.size)
                        Triple(dept, list, Triple(gross, settled, outstanding to disposalPct))
                    }
                    when (objSort) {
                        "Disposal % (High-Low)" -> groups.sortedByDescending { it.third.third.second }
                        "Department (A-Z)" -> groups.sortedBy { it.first }
                        else -> groups.sortedByDescending { it.third.third.first }
                    }
                }

                val grossTotal = remember(findings) { findings.sumOf { it.amountLakh } }
                val settledTotal = remember(findings) { findings.filter { it.status in listOf("Resolved", "Closed") }.sumOf { it.amountLakh } }
                val balanceTotal = (grossTotal - settledTotal).coerceAtLeast(0.0)

                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            FcMetricCard("Gross Raised", FormatUtils.formatAmountLakh(grossTotal), MaterialTheme.colorScheme.primary, Modifier.weight(1f))
                            FcMetricCard("Settled", FormatUtils.formatAmountLakh(settledTotal), AuditStatusColors.Success, Modifier.weight(1f))
                            FcMetricCard("Balance Due", FormatUtils.formatAmountLakh(balanceTotal), AuditStatusColors.Danger, Modifier.weight(1f))
                        }
                    }
                    item {
                        ExpandableSearchFilterSortBar(
                            summaryText = "${groupedByDept.size} departments in Objection Register",
                            searchQuery = objQuery,
                            onSearchChange = { objQuery = it },
                            searchPlaceholder = "Search department, para code, objection…",
                            filterGroups = listOf(
                                FilterGroupSpec(
                                    label = "Ledger State",
                                    options = listOf("All", "Outstanding", "Disposed"),
                                    selected = objStatusFilter,
                                    onSelect = { objStatusFilter = it }
                                )
                            ),
                            sortOptions = listOf("Exposure (High-Low)", "Disposal % (High-Low)", "Department (A-Z)"),
                            selectedSort = objSort,
                            defaultSort = "Exposure (High-Low)",
                            onSortSelect = { objSort = it },
                            onResetAll = {
                                objQuery = ""
                                objStatusFilter = "All"
                                objSort = "Exposure (High-Low)"
                            },
                            testTagPrefix = "objection_register"
                        )
                    }
                    items(groupedByDept, key = { it.first }) { (dept, list, stats) ->
                        val (gross, settled, outPair) = stats
                        val (outstanding, disposalPct) = outPair
                        AuditCard(shape = RoundedCornerShape(16.dp), elevation = 6.dp, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Text(dept, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                                    CodePill("${list.size} paras")
                                }
                                AuditProgressBar(
                                    progressPercent = disposalPct,
                                    color = if (disposalPct >= 70) AuditStatusColors.Success else if (disposalPct >= 40) AuditStatusColors.Warning else AuditStatusColors.Danger
                                )
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Text("Gross: ${FormatUtils.formatAmountLakh(gross)} · Settled: ${FormatUtils.formatAmountLakh(settled)}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    Text("$disposalPct% disposed", style = MonoCodeStyle, color = MaterialTheme.colorScheme.primary)
                                }
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Text("Outstanding Balance", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    Text(FormatUtils.formatAmountLakh(outstanding), style = MonoCodeStyle, fontWeight = FontWeight.Bold, color = AuditStatusColors.DangerDark)
                                }
                            }
                        }
                    }
                }
            }

            // =========================================================
            // TABS 2..5: COMPLIANCE OBSERVATIONS (Open | Escalated | Resolved | All Cases)
            // =========================================================
            2, 3, 4, 5 -> {
                val filteredObs = remember(observations, pageIndex, obsQuery, obsCompFilter, obsSort) {
                    val list = observations.filter { o ->
                        val matchesTab = when (pageIndex) {
                            2 -> o.status == "Open" || o.status == "In Progress"
                            3 -> o.status == "Escalated"
                            4 -> o.status == "Resolved"
                            else -> true
                        }
                        val matchesComp = obsCompFilter == "All" || o.complianceStatus == obsCompFilter
                        val matchesQ = obsQuery.isBlank() ||
                            o.title.contains(obsQuery, true) ||
                            o.departmentName.contains(obsQuery, true) ||
                            o.requirement.contains(obsQuery, true)
                        matchesTab && matchesComp && matchesQ
                    }
                    when (obsSort) {
                        "Reminders Sent" -> list.sortedByDescending { it.remindersSent }
                        "Department (A-Z)" -> list.sortedBy { it.departmentName }
                        else -> list.sortedByDescending { it.escalationLevel }
                    }
                }

                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        ExpandableSearchFilterSortBar(
                            summaryText = "${filteredObs.size} compliance observations",
                            searchQuery = obsQuery,
                            onSearchChange = { obsQuery = it },
                            searchPlaceholder = "Search observation, department, rule…",
                            filterGroups = listOf(
                                FilterGroupSpec(
                                    label = "Compliance Rating",
                                    options = listOf("All", "Non-Compliant", "Partially Compliant", "Compliant", "Pending"),
                                    selected = obsCompFilter,
                                    onSelect = { obsCompFilter = it }
                                )
                            ),
                            sortOptions = listOf("Escalation Level", "Reminders Sent", "Department (A-Z)"),
                            selectedSort = obsSort,
                            defaultSort = "Escalation Level",
                            onSortSelect = { obsSort = it },
                            onResetAll = {
                                obsQuery = ""
                                obsCompFilter = "All"
                                obsSort = "Escalation Level"
                            },
                            testTagPrefix = "compliance_obs"
                        )
                    }
                    if (filteredObs.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.CheckCircleOutline,
                                title = "No observations in this tab",
                                subtitle = "Adjust filters or switch tabs to review other compliance cases."
                            )
                        }
                    } else {
                        items(filteredObs, key = { it.id }) { obs ->
                            ObservationRowCard(
                                obs = obs,
                                canEscalate = canEscalate,
                                onRemind = { actionObservation = obs to false },
                                onEscalate = { actionObservation = obs to true },
                                onResolve = { onResolveObservation(obs, "Compliance verified on mobile review.") }
                            )
                        }
                    }
                }
            }

            // =========================================================
            // TAB 6: COMMS LOG (Reminder & Escalation Communications)
            // =========================================================
            else -> {
                val filteredComms = remember(commsEntries, commsQuery) {
                    commsEntries.filter { o ->
                        commsQuery.isBlank() ||
                            o.title.contains(commsQuery, true) ||
                            o.departmentName.contains(commsQuery, true) ||
                            o.escalationRemarks.contains(commsQuery, true) ||
                            o.resolutionNote.contains(commsQuery, true)
                    }
                }
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        ExpandableSearchFilterSortBar(
                            summaryText = "${filteredComms.size} logged compliance notices & escalations",
                            searchQuery = commsQuery,
                            onSearchChange = { commsQuery = it },
                            searchPlaceholder = "Search notice remarks, department, officer…",
                            onResetAll = { commsQuery = "" },
                            testTagPrefix = "compliance_comms"
                        )
                    }
                    if (filteredComms.isEmpty()) {
                        item {
                            EmptyStateCard(
                                icon = Icons.Rounded.History,
                                title = "No communications recorded yet",
                                subtitle = "Reminders, escalations, and resolution notes appear here automatically."
                            )
                        }
                    } else {
                        items(filteredComms, key = { "comm_${it.id}" }) { obs ->
                            AuditCard(shape = RoundedCornerShape(16.dp), elevation = 5.dp, modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                            CodePill("${obs.remindersSent} reminder(s)")
                                            if (obs.escalationLevel > 0) StatusBadge("Escalated L${obs.escalationLevel}")
                                        }
                                        StatusBadge(obs.status)
                                    }
                                    Text(obs.title, style = MaterialTheme.typography.titleSmall)
                                    Text(
                                        "${obs.departmentName} · Due ${obs.dueDate}" + (obs.escalatedTo?.let { " · To $it" } ?: ""),
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    if (obs.escalationRemarks.isNotBlank()) {
                                        Text("Notice/Escalation: ${obs.escalationRemarks}", style = MaterialTheme.typography.bodySmall)
                                    }
                                    if (obs.resolutionNote.isNotBlank()) {
                                        Text("Resolution: ${obs.resolutionNote}", style = MaterialTheme.typography.bodySmall, color = AuditStatusColors.SuccessDark)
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

    selectedFinding?.let { finding ->
        FindingResponseSheet(
            finding = finding,
            onDismiss = { selectedFinding = null },
            onSubmit = { reply, nextStatus ->
                onRespondToFinding(finding, reply, nextStatus)
                selectedFinding = null
            }
        )
    }

    actionObservation?.let { (obs, isEscalation) ->
        ObservationActionSheet(
            observation = obs,
            isEscalation = isEscalation,
            onDismiss = { actionObservation = null },
            onConfirm = { remarks ->
                onReminderOrEscalate(obs, isEscalation, remarks)
                actionObservation = null
            }
        )
    }
}

@Composable
private fun FcMetricCard(label: String, value: String, accent: Color, modifier: Modifier = Modifier) {
    AuditCard(modifier = modifier, shape = RoundedCornerShape(14.dp), elevation = 5.dp) {
        Column(modifier = Modifier.fillMaxWidth().padding(vertical = 10.dp, horizontal = 8.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(value, style = MonoMetricStyle.copy(fontSize = 16.sp), color = accent, maxLines = 1)
            Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1)
        }
    }
}

@Composable
private fun FindingRowCard(finding: FindingEntity, onClick: () -> Unit) {
    AuditCard(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        elevation = 6.dp,
        onClick = onClick
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    CodePill(finding.auditCode)
                    StatusBadge(label = finding.severity)
                    StatusBadge(label = finding.status)
                    if (finding.syncState == "PENDING") StatusBadge(label = "Queued")
                }
            }
            Text(text = finding.title, style = MaterialTheme.typography.titleSmall, maxLines = 2, overflow = TextOverflow.Ellipsis)
            Text(text = finding.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 2, overflow = TextOverflow.Ellipsis)
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(text = "${finding.departmentName} · Due ${finding.dueDate}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                if (finding.amountLakh > 0) {
                    Text(text = FormatUtils.formatAmountLakh(finding.amountLakh), style = MonoCodeStyle, color = AuditStatusColors.DangerDark)
                }
            }
        }
    }
}

@Composable
private fun ObservationRowCard(
    obs: ObservationEntity,
    canEscalate: Boolean,
    onRemind: () -> Unit,
    onEscalate: () -> Unit,
    onResolve: () -> Unit
) {
    AuditCard(
        shape = RoundedCornerShape(16.dp),
        elevation = 6.dp,
        borderColor = if (obs.status == "Escalated") AuditStatusColors.Danger.copy(alpha = 0.4f)
        else MaterialTheme.colorScheme.outline,
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                StatusBadge(label = obs.status, showDot = true)
                StatusBadge(label = obs.complianceStatus)
                if (obs.escalationLevel > 0) StatusBadge(label = "L${obs.escalationLevel}")
                if (obs.syncState == "PENDING") StatusBadge(label = "Queued")
            }
            Text(obs.title, style = MaterialTheme.typography.titleSmall)
            Text(text = "${obs.departmentName} · ${obs.requirement}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(
                text = "Due: ${obs.dueDate} · Reminders sent: ${obs.remindersSent}" +
                    if (obs.escalatedTo != null) " · Escalated to ${obs.escalatedTo}" else "",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            if (obs.escalationRemarks.isNotBlank()) {
                Surface(shape = RoundedCornerShape(10.dp), color = MaterialTheme.colorScheme.surfaceVariant) {
                    Text(text = obs.escalationRemarks, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(10.dp))
                }
            }
            if (obs.status != "Resolved" && canEscalate) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = onRemind, contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp), modifier = Modifier.weight(1f)) {
                        Icon(Icons.Rounded.NotificationsActive, contentDescription = null, modifier = Modifier.size(15.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Remind", style = MaterialTheme.typography.labelMedium)
                    }
                    OutlinedButton(
                        onClick = onEscalate,
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = AuditStatusColors.Danger),
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Rounded.PriorityHigh, contentDescription = null, modifier = Modifier.size(15.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Escalate", style = MaterialTheme.typography.labelMedium)
                    }
                    Button(onClick = onResolve, contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp), modifier = Modifier.weight(1f)) {
                        Icon(Icons.Rounded.CheckCircleOutline, contentDescription = null, modifier = Modifier.size(15.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Resolve", style = MaterialTheme.typography.labelMedium)
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun FindingResponseSheet(
    finding: FindingEntity,
    onDismiss: () -> Unit,
    onSubmit: (String, String) -> Unit
) {
    var reply by remember { mutableStateOf("") }
    var targetStatus by remember { mutableStateOf(if (finding.status == "Open") "Action Planned" else "Under Review") }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                CodePill(finding.auditCode)
                StatusBadge(label = finding.severity)
                StatusBadge(label = finding.status)
            }
            Text(finding.title, style = MaterialTheme.typography.titleLarge)
            Text(finding.description, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            if (finding.responsesSummary.isNotBlank()) {
                Surface(shape = RoundedCornerShape(12.dp), color = MaterialTheme.colorScheme.surfaceVariant, modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text("Recorded Responses", style = MaterialTheme.typography.labelLarge)
                        Spacer(Modifier.height(4.dp))
                        Text(finding.responsesSummary, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
            Text("Update Status", style = MaterialTheme.typography.labelLarge)
            Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("Action Planned", "Under Review", "Resolved", "Closed").forEach { st ->
                    FilterChip(selected = targetStatus == st, onClick = { targetStatus = st }, label = { Text(st) })
                }
            }
            OutlinedTextField(
                value = reply,
                onValueChange = { reply = it },
                label = { Text("Department ATR / Review Remarks") },
                minLines = 3,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp)
            )
            Button(
                onClick = { onSubmit(reply, targetStatus) },
                enabled = reply.isNotBlank(),
                modifier = Modifier.fillMaxWidth().height(50.dp),
                shape = RoundedCornerShape(14.dp)
            ) {
                Text("Submit Update")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ObservationActionSheet(
    observation: ObservationEntity,
    isEscalation: Boolean,
    onDismiss: () -> Unit,
    onConfirm: (String) -> Unit
) {
    var remarks by remember { mutableStateOf("") }
    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text(
                text = if (isEscalation) "Escalate Observation (Level ${(observation.escalationLevel + 1).coerceAtMost(4)})" else "Send Compliance Reminder",
                style = MaterialTheme.typography.headlineSmall
            )
            Text(observation.title, style = MaterialTheme.typography.titleSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            OutlinedTextField(
                value = remarks,
                onValueChange = { remarks = it },
                label = { Text("Mandatory Remarks") },
                placeholder = { Text("State reason, deadline, or required action…") },
                minLines = 3,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp)
            )
            Button(
                onClick = { onConfirm(remarks) },
                enabled = remarks.isNotBlank(),
                colors = if (isEscalation) ButtonDefaults.buttonColors(containerColor = AuditStatusColors.Danger) else ButtonDefaults.buttonColors(),
                modifier = Modifier.fillMaxWidth().height(50.dp),
                shape = RoundedCornerShape(14.dp)
            ) {
                Text(if (isEscalation) "Confirm Escalation" else "Record Reminder")
            }
        }
    }
}

package com.example.ui.screens

import androidx.compose.foundation.background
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
import androidx.compose.material.icons.rounded.CloudOff
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.DownloadForOffline
import androidx.compose.material.icons.rounded.Gavel
import androidx.compose.material.icons.rounded.OfflinePin
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.AuditEntity
import com.example.data.DepartmentEntity
import com.example.data.DocumentEntity
import com.example.data.ReportEntity
import com.example.data.RuleReferenceEntity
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

private data class ReportTemplateSpec(
    val id: String,
    val code: String,
    val name: String,
    val format: String,
    val sections: List<String>,
    val description: String
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DocumentsHubScreen(
    documents: List<DocumentEntity>,
    rules: List<RuleReferenceEntity>,
    reports: List<ReportEntity>,
    audits: List<AuditEntity>,
    departments: List<DepartmentEntity>,
    isOffline: Boolean,
    downloadingDocIds: Set<String>,
    canApproveReports: Boolean,
    onOpenDocument: (DocumentEntity) -> Unit,
    onDownloadDocument: (DocumentEntity) -> Unit,
    onRemoveOfflineDocument: (DocumentEntity) -> Unit,
    onAddDocument: (String, String, String, DepartmentEntity?, String, String, String, Boolean) -> Unit,
    onAdvanceReport: (ReportEntity) -> Unit,
    onGenerateReport: (AuditEntity, String, String) -> Unit,
    onOpenOfflineSettings: () -> Unit
) {
    var selectedTab by rememberSaveable { mutableIntStateOf(0) } // 0=Documents, 1=Rules & GOs, 2=Reports, 3=Templates

    // Docs filters
    var docQuery by rememberSaveable { mutableStateOf("") }
    var docCatFilter by rememberSaveable { mutableStateOf("All") }
    var docOfflineFilter by rememberSaveable { mutableStateOf("All") }
    var docSort by rememberSaveable { mutableStateOf("Name (A-Z)") }

    // Rules filters
    var ruleQuery by rememberSaveable { mutableStateOf("") }
    var ruleStatusFilter by rememberSaveable { mutableStateOf("All") }
    var ruleCatFilter by rememberSaveable { mutableStateOf("All") }

    // Reports filters
    var reportQuery by rememberSaveable { mutableStateOf("") }
    var reportStatusFilter by rememberSaveable { mutableStateOf("All") }
    var reportSort by rememberSaveable { mutableStateOf("Newest") }

    // Templates state
    var templateQuery by rememberSaveable { mutableStateOf("") }
    var previewTemplate by remember { mutableStateOf<ReportTemplateSpec?>(null) }

    var showUploadSheet by remember { mutableStateOf(false) }
    var showGenerateReportSheet by remember { mutableStateOf(false) }
    val dark = isDarkSurface()

    val reportTemplates = remember {
        listOf(
            ReportTemplateSpec("tpl-1", "TPL-DAR-01", "Detailed Audit Report (Statutory)", "DOCX / PDF", listOf("Executive Summary", "Audit Mandate & Scope", "Financial Irregularities & Paras", "Compliance Gaps", "Recovery Schedule & Annexures"), "Full Directorate-approved statutory audit report template aligned with GO-114."),
            ReportTemplateSpec("tpl-2", "TPL-EXEC-02", "Executive Brief for Principal Secretary", "PDF", listOf("Key Risk Highlights", "Top 5 Quantified Paras", "Department Comparison", "Recommended Policy Actions"), "Concise 3-page management summary for Secretary / Director review."),
            ReportTemplateSpec("tpl-3", "TPL-ATR-03", "Compliance ATR Verification Pack", "DOCX / XLSX", listOf("Para-wise Department Reply", "Evidence Verification Status", "Outstanding Recovery Ledger", "Committee Disposal Recommendation"), "Structured template for Audit Committee ATR verification sittings."),
            ReportTemplateSpec("tpl-4", "TPL-FOR-04", "Forensic & PFMS Anomaly Brief", "PDF", listOf("PFMS Red-Flag Transactions", "Split-Billing / Vendor Pattern Analysis", "Control Failures", "Vigilance Referral Checklist"), "Specialised template for high-risk treasury & procurement anomaly engagements.")
        )
    }

    val offlineCount = remember(documents) { documents.count { it.isDownloadedOffline } }

    val topTabs = remember(documents.size, rules.size, reports.size, reportTemplates.size) {
        listOf(
            ModuleTabSpec("documents", "Documents", documents.size),
            ModuleTabSpec("rules", "Rules & GOs", rules.size),
            ModuleTabSpec("reports", "Reports", reports.size),
            ModuleTabSpec("templates", "Templates", reportTemplates.size)
        )
    }

    Box(modifier = Modifier.fillMaxSize()) {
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
                screenKey = "docs",
                modifier = Modifier.weight(1f)
            ) { pageIndex ->
                when (pageIndex) {
                // =========================================================
                // TAB 0: DOCUMENTS (Offline Downloads + Expandable Search/Filter/Sort/Reset)
                // =========================================================
                0 -> {
                    val filteredDocs = remember(documents, docQuery, docCatFilter, docOfflineFilter, docSort) {
                        val list = documents.filter { d ->
                            val matchesCat = docCatFilter == "All" || d.category == docCatFilter
                            val matchesOff = when (docOfflineFilter) {
                                "Offline Ready" -> d.isDownloadedOffline
                                "Online Only" -> !d.isDownloadedOffline
                                else -> true
                            }
                            val matchesQ = docQuery.isBlank() ||
                                d.name.contains(docQuery, true) ||
                                d.tags.contains(docQuery, true) ||
                                d.ownerName.contains(docQuery, true) ||
                                d.departmentName.contains(docQuery, true)
                            matchesCat && matchesOff && matchesQ
                        }
                        when (docSort) {
                            "Size (Largest)" -> list.sortedByDescending { it.sizeBytes }
                            "Offline First" -> list.sortedByDescending { it.isDownloadedOffline }
                            else -> list.sortedBy { it.name }
                        }
                    }

                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 88.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        // Offline availability summary card (kept intact!)
                        item {
                            AuditCard(
                                shape = RoundedCornerShape(14.dp),
                                elevation = 4.dp,
                                containerColor = if (offlineCount > 0) {
                                    if (dark) AuditStatusColors.SuccessSoftDark else AuditStatusColors.SuccessSoft
                                } else MaterialTheme.colorScheme.primaryContainer,
                                borderColor = if (offlineCount > 0) AuditStatusColors.Success.copy(alpha = 0.35f)
                                else MaterialTheme.colorScheme.outline,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        val accent = if (offlineCount > 0) {
                                            if (dark) AuditStatusColors.SuccessOnDark else AuditStatusColors.SuccessDark
                                        } else MaterialTheme.colorScheme.primary
                                        Icon(Icons.Rounded.OfflinePin, contentDescription = null, tint = accent, modifier = Modifier.size(18.dp))
                                        Text(
                                            text = "$offlineCount of ${documents.size} docs available offline",
                                            style = MaterialTheme.typography.labelLarge,
                                            color = if (offlineCount > 0) accent else MaterialTheme.colorScheme.onPrimaryContainer
                                        )
                                    }
                                    TextButton(
                                        onClick = onOpenOfflineSettings,
                                        contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp),
                                        modifier = Modifier.testTag("docs_manage_offline_btn")
                                    ) {
                                        Icon(Icons.Rounded.Settings, contentDescription = null, modifier = Modifier.size(15.dp))
                                        Spacer(Modifier.width(4.dp))
                                        Text("Settings", style = MaterialTheme.typography.labelMedium)
                                    }
                                }
                            }
                        }

                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "${filteredDocs.size} of ${documents.size} documents",
                                searchQuery = docQuery,
                                onSearchChange = { docQuery = it },
                                searchPlaceholder = "Search documents, tags, department, owner…",
                                filterGroups = listOf(
                                    FilterGroupSpec(
                                        label = "Offline Availability",
                                        options = listOf("All", "Offline Ready", "Online Only"),
                                        selected = docOfflineFilter,
                                        onSelect = { docOfflineFilter = it }
                                    ),
                                    FilterGroupSpec(
                                        label = "Category",
                                        options = listOf("All", "Guideline", "Policy", "Report", "Template", "Circular"),
                                        selected = docCatFilter,
                                        onSelect = { docCatFilter = it }
                                    )
                                ),
                                sortOptions = listOf("Name (A-Z)", "Offline First", "Size (Largest)"),
                                selectedSort = docSort,
                                defaultSort = "Name (A-Z)",
                                onSortSelect = { docSort = it },
                                onResetAll = {
                                    docQuery = ""
                                    docCatFilter = "All"
                                    docOfflineFilter = "All"
                                    docSort = "Name (A-Z)"
                                },
                                testTagPrefix = "docs_repo"
                            )
                        }

                        if (filteredDocs.isEmpty()) {
                            item {
                                EmptyStateCard(
                                    icon = Icons.Rounded.CloudOff,
                                    title = if (docOfflineFilter == "Offline Ready") "No offline documents downloaded yet" else "No matching documents",
                                    subtitle = if (docOfflineFilter == "Offline Ready")
                                        "Enable offline downloads in Settings or tap the download icon on any document while online."
                                    else "Reset filters or try another search term.",
                                    actionLabel = if (docOfflineFilter == "Offline Ready") "Open Offline Settings" else "Show All",
                                    onActionClick = {
                                        if (docOfflineFilter == "Offline Ready") onOpenOfflineSettings()
                                        else {
                                            docCatFilter = "All"
                                            docOfflineFilter = "All"
                                            docQuery = ""
                                        }
                                    }
                                )
                            }
                        } else {
                            items(filteredDocs, key = { it.id }) { doc ->
                                DocumentRowCard(
                                    doc = doc,
                                    isOffline = isOffline,
                                    isDownloading = doc.id in downloadingDocIds,
                                    onOpen = { onOpenDocument(doc) },
                                    onDownload = { onDownloadDocument(doc) },
                                    onRemove = { onRemoveOfflineDocument(doc) }
                                )
                            }
                        }
                    }
                }

                // =========================================================
                // TAB 1: RULES & GOs (Bilingual Statutory Reference Library)
                // =========================================================
                1 -> {
                    val ruleCats = remember(rules) { listOf("All") + rules.map { it.category }.distinct() }
                    val filteredRules = remember(rules, ruleQuery, ruleStatusFilter, ruleCatFilter) {
                        rules.filter { r ->
                            val matchesSt = ruleStatusFilter == "All" || r.status == ruleStatusFilter
                            val matchesCat = ruleCatFilter == "All" || r.category == ruleCatFilter
                            val matchesQ = ruleQuery.isBlank() ||
                                r.number.contains(ruleQuery, true) ||
                                r.title.contains(ruleQuery, true) ||
                                r.titleHi.contains(ruleQuery, true) ||
                                r.summary.contains(ruleQuery, true) ||
                                r.issuer.contains(ruleQuery, true)
                            matchesSt && matchesCat && matchesQ
                        }
                    }

                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "${filteredRules.size} of ${rules.size} statutory rules & GOs",
                                searchQuery = ruleQuery,
                                onSearchChange = { ruleQuery = it },
                                searchPlaceholder = "Search GO number, English/Hindi title, issuer…",
                                filterGroups = listOf(
                                    FilterGroupSpec(
                                        label = "Status",
                                        options = listOf("All", "Current", "Superseded"),
                                        selected = ruleStatusFilter,
                                        onSelect = { ruleStatusFilter = it }
                                    ),
                                    FilterGroupSpec(
                                        label = "Category",
                                        options = ruleCats,
                                        selected = ruleCatFilter,
                                        onSelect = { ruleCatFilter = it }
                                    )
                                ),
                                onResetAll = {
                                    ruleQuery = ""
                                    ruleStatusFilter = "All"
                                    ruleCatFilter = "All"
                                },
                                testTagPrefix = "docs_rules"
                            )
                        }
                        items(filteredRules, key = { it.id }) { rule ->
                            AuditCard(shape = RoundedCornerShape(16.dp), elevation = 6.dp, modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                        Icon(Icons.Rounded.Gavel, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(16.dp))
                                        StatusBadge(label = rule.status, showDot = true)
                                        StatusBadge(label = rule.category)
                                        StatusBadge(label = "v${rule.version}")
                                    }
                                    Text(rule.number, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                                    Text(rule.title, style = MaterialTheme.typography.titleSmall)
                                    Text(rule.titleHi, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    Text(rule.summary, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    Text(
                                        text = "${rule.issuer} · Effective: ${rule.effectiveFrom} → ${rule.effectiveTo}",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                            }
                        }
                    }
                }

                // =========================================================
                // TAB 2: REPORTS (Generated Audit Reports + Workflow)
                // =========================================================
                2 -> {
                    val filteredReports = remember(reports, reportQuery, reportStatusFilter, reportSort) {
                        val list = reports.filter { r ->
                            val matchesSt = reportStatusFilter == "All" || r.status == reportStatusFilter
                            val matchesQ = reportQuery.isBlank() ||
                                r.title.contains(reportQuery, true) ||
                                r.departmentName.contains(reportQuery, true) ||
                                r.templateName.contains(reportQuery, true)
                            matchesSt && matchesQ
                        }
                        when (reportSort) {
                            "Title (A-Z)" -> list.sortedBy { it.title }
                            "Status" -> list.sortedBy { it.status }
                            else -> list
                        }
                    }

                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 88.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "${filteredReports.size} of ${reports.size} audit reports",
                                searchQuery = reportQuery,
                                onSearchChange = { reportQuery = it },
                                searchPlaceholder = "Search report title, department, template…",
                                filterGroups = listOf(
                                    FilterGroupSpec(
                                        label = "Approval Stage",
                                        options = listOf("All", "Draft", "In Review", "Approved", "Final"),
                                        selected = reportStatusFilter,
                                        onSelect = { reportStatusFilter = it }
                                    )
                                ),
                                sortOptions = listOf("Newest", "Title (A-Z)", "Status"),
                                selectedSort = reportSort,
                                defaultSort = "Newest",
                                onSortSelect = { reportSort = it },
                                onResetAll = {
                                    reportQuery = ""
                                    reportStatusFilter = "All"
                                    reportSort = "Newest"
                                },
                                testTagPrefix = "docs_reports"
                            )
                        }
                        items(filteredReports, key = { it.id }) { report ->
                            AuditCard(shape = RoundedCornerShape(16.dp), elevation = 6.dp, modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                        StatusBadge(label = report.status, showDot = true)
                                        StatusBadge(label = "v${report.version}")
                                        if (report.syncState == "PENDING") StatusBadge(label = "Queued")
                                    }
                                    Text(report.title, style = MaterialTheme.typography.titleSmall)
                                    Text(text = "${report.departmentName} · ${report.templateName}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.primary)
                                    Text(report.summary, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    Text(
                                        text = "Prepared by ${report.generatedByName} (${report.generatedAt})" +
                                            if (report.approvedBy != null) " · Approved by ${report.approvedBy}" else "",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    if (canApproveReports && report.status != "Final") {
                                        val nextLabel = when (report.status) {
                                            "Draft" -> "Submit for Review"
                                            "In Review" -> "Approve Report"
                                            else -> "Issue Final Report"
                                        }
                                        Button(
                                            onClick = { onAdvanceReport(report) },
                                            shape = RoundedCornerShape(10.dp),
                                            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp)
                                        ) {
                                            Text(nextLabel, style = MaterialTheme.typography.labelLarge)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                // =========================================================
                // TAB 3: TEMPLATES (Standardised Audit Report Templates)
                // =========================================================
                else -> {
                    val filteredTemplates = remember(reportTemplates, templateQuery) {
                        reportTemplates.filter { t ->
                            templateQuery.isBlank() ||
                                t.name.contains(templateQuery, true) ||
                                t.code.contains(templateQuery, true) ||
                                t.description.contains(templateQuery, true)
                        }
                    }
                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "${filteredTemplates.size} official report templates",
                                searchQuery = templateQuery,
                                onSearchChange = { templateQuery = it },
                                searchPlaceholder = "Search template name or code…",
                                onResetAll = { templateQuery = "" },
                                testTagPrefix = "docs_templates"
                            )
                        }
                        items(filteredTemplates, key = { it.id }) { tpl ->
                            AuditCard(
                                shape = RoundedCornerShape(16.dp),
                                elevation = 6.dp,
                                modifier = Modifier.fillMaxWidth(),
                                onClick = { previewTemplate = tpl }
                            ) {
                                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                            Icon(Icons.Rounded.Description, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                                            CodePill(tpl.code)
                                        }
                                        StatusBadge(tpl.format)
                                    }
                                    Text(tpl.name, style = MaterialTheme.typography.titleMedium)
                                    Text(tpl.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    Text(
                                        "${tpl.sections.size} structured sections · Tap to preview outline",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                }
                            }
                        }
                    }
                }
            }
            }
        }

        if (selectedTab == 0 || selectedTab == 2) {
            FloatingActionButton(
                onClick = { if (selectedTab == 0) showUploadSheet = true else showGenerateReportSheet = true },
                containerColor = MaterialTheme.colorScheme.primary,
                contentColor = MaterialTheme.colorScheme.onPrimary,
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .padding(18.dp)
                    .testTag(if (selectedTab == 0) "upload_doc_fab" else "generate_report_fab")
            ) {
                Icon(Icons.Rounded.Add, contentDescription = if (selectedTab == 0) "Add document" else "Generate report")
            }
        }
    }

    if (showUploadSheet) {
        AddDocumentSheet(
            departments = departments,
            onDismiss = { showUploadSheet = false },
            onSave = { name, cat, kind, dept, desc, tags, body, saveOff ->
                onAddDocument(name, cat, kind, dept, desc, tags, body, saveOff)
                showUploadSheet = false
            }
        )
    }

    if (showGenerateReportSheet && audits.isNotEmpty()) {
        GenerateReportSheet(
            audits = audits,
            onDismiss = { showGenerateReportSheet = false },
            onGenerate = { audit, template, summary ->
                onGenerateReport(audit, template, summary)
                showGenerateReportSheet = false
            }
        )
    }

    previewTemplate?.let { tpl ->
        ModalBottomSheet(onDismissRequest = { previewTemplate = null }) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 28.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    CodePill(tpl.code)
                    StatusBadge(tpl.format)
                }
                Text(tpl.name, style = MaterialTheme.typography.titleLarge)
                Text(tpl.description, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text("Included Template Sections", style = MaterialTheme.typography.titleSmall)
                tpl.sections.forEachIndexed { idx, sec ->
                    Text("${idx + 1}. $sec", style = MaterialTheme.typography.bodyMedium)
                }
                Spacer(Modifier.height(6.dp))
                Button(
                    onClick = {
                        previewTemplate = null
                        selectedTab = 2
                        showGenerateReportSheet = true
                    },
                    modifier = Modifier.fillMaxWidth().height(48.dp),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Text("Use Template to Generate Report")
                }
            }
        }
    }
}

@Composable
private fun DocumentRowCard(
    doc: DocumentEntity,
    isOffline: Boolean,
    isDownloading: Boolean,
    onOpen: () -> Unit,
    onDownload: () -> Unit,
    onRemove: () -> Unit
) {
    val kindTag = when (doc.fileKind) {
        "pdf" -> "PDF"
        "excel" -> "CSV"
        "word" -> "DOC"
        "image" -> "IMG"
        else -> "TXT"
    }

    AuditCard(
        modifier = Modifier
            .fillMaxWidth()
            .testTag("doc_card_${doc.id}"),
        shape = RoundedCornerShape(16.dp),
        elevation = 6.dp,
        borderColor = if (doc.isDownloadedOffline) AuditStatusColors.Success.copy(alpha = 0.42f)
        else MaterialTheme.colorScheme.outline,
        onClick = onOpen
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(44.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(
                        when (doc.fileKind) {
                            "pdf" -> AuditStatusColors.RoseSoft
                            "excel" -> AuditStatusColors.SuccessSoft
                            "word" -> AuditStatusColors.InfoSoft
                            else -> AuditStatusColors.PurpleSoft
                        }
                    ),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = kindTag,
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.Bold,
                    color = when (doc.fileKind) {
                        "pdf" -> AuditStatusColors.Rose
                        "excel" -> AuditStatusColors.SuccessDark
                        "word" -> AuditStatusColors.Info
                        else -> AuditStatusColors.Purple
                    }
                )
            }

            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Text(
                    text = doc.name,
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.onSurface,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
                Row(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    CodePill("v${doc.versionCount}")
                    Text(
                        text = "${doc.category} · ${FormatUtils.formatBytes(doc.sizeBytes)}",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Row(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    if (doc.isDownloadedOffline) {
                        StatusBadge(label = "Offline Ready", showDot = true)
                    } else if (isOffline) {
                        StatusBadge(label = "Online Only")
                    } else {
                        Text(
                            text = "${doc.departmentName} · ${doc.ownerName}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }

            when {
                isDownloading -> CircularProgressIndicator(
                    modifier = Modifier.size(24.dp),
                    strokeWidth = 2.5.dp
                )
                doc.isDownloadedOffline -> IconButton(
                    onClick = onRemove,
                    modifier = Modifier.testTag("remove_offline_${doc.id}")
                ) {
                    Icon(
                        imageVector = Icons.Rounded.DeleteOutline,
                        contentDescription = "Remove offline copy",
                        tint = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                else -> IconButton(
                    onClick = onDownload,
                    enabled = !isOffline,
                    modifier = Modifier.testTag("download_offline_${doc.id}")
                ) {
                    Icon(
                        imageVector = if (isOffline) Icons.Rounded.CloudOff else Icons.Rounded.DownloadForOffline,
                        contentDescription = "Download for offline access",
                        tint = if (isOffline) MaterialTheme.colorScheme.outline else MaterialTheme.colorScheme.primary
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AddDocumentSheet(
    departments: List<DepartmentEntity>,
    onDismiss: () -> Unit,
    onSave: (String, String, String, DepartmentEntity?, String, String, String, Boolean) -> Unit
) {
    var name by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("Guideline") }
    var fileKind by remember { mutableStateOf("pdf") }
    var selectedDept by remember { mutableStateOf<DepartmentEntity?>(null) }
    var description by remember { mutableStateOf("") }
    var content by remember { mutableStateOf("") }
    var saveOffline by remember { mutableStateOf(true) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text("Add Repository Document", style = MaterialTheme.typography.headlineSmall)
            OutlinedTextField(
                value = name,
                onValueChange = { name = it },
                label = { Text("Document Title") },
                placeholder = { Text("e.g., Field Verification SOP 2026") },
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp)
            )
            Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("Guideline", "Policy", "Report", "Template", "Circular").forEach { c ->
                    FilterChip(selected = category == c, onClick = { category = c }, label = { Text(c) })
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("pdf" to "PDF", "excel" to "CSV", "word" to "Word", "text" to "Text").forEach { (k, lbl) ->
                    FilterChip(selected = fileKind == k, onClick = { fileKind = k }, label = { Text(lbl) })
                }
            }
            OutlinedTextField(value = description, onValueChange = { description = it }, label = { Text("Short Summary") }, singleLine = true, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp))
            OutlinedTextField(value = content, onValueChange = { content = it }, label = { Text("Document Content / Notes") }, minLines = 3, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp))
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Save copy for offline access", style = MaterialTheme.typography.bodyMedium)
                Switch(checked = saveOffline, onCheckedChange = { saveOffline = it })
            }
            Button(
                onClick = { onSave(name, category, fileKind, selectedDept, description, category.lowercase(), content, saveOffline) },
                enabled = name.isNotBlank(),
                modifier = Modifier.fillMaxWidth().height(50.dp),
                shape = RoundedCornerShape(14.dp)
            ) {
                Text("Save Document")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun GenerateReportSheet(
    audits: List<AuditEntity>,
    onDismiss: () -> Unit,
    onGenerate: (AuditEntity, String, String) -> Unit
) {
    var selectedAuditIdx by remember { mutableIntStateOf(0) }
    var template by remember { mutableStateOf("Detailed Audit Report") }
    var summary by remember { mutableStateOf("") }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text("Generate Draft Audit Report", style = MaterialTheme.typography.headlineSmall)
            Text("Select Audit", style = MaterialTheme.typography.labelLarge)
            Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                audits.take(10).forEachIndexed { idx, audit ->
                    FilterChip(selected = selectedAuditIdx == idx, onClick = { selectedAuditIdx = idx }, label = { Text(audit.code) })
                }
            }
            Text("Report Template", style = MaterialTheme.typography.labelLarge)
            Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("Detailed Audit Report", "Executive Summary", "Compliance ATR Pack", "Forensic Brief").forEach { t ->
                    FilterChip(selected = template == t, onClick = { template = t }, label = { Text(t) })
                }
            }
            OutlinedTextField(value = summary, onValueChange = { summary = it }, label = { Text("Executive Summary (optional)") }, minLines = 3, modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp))
            Button(
                onClick = {
                    val audit = audits[selectedAuditIdx.coerceIn(0, audits.lastIndex)]
                    onGenerate(audit, template, summary)
                },
                modifier = Modifier.fillMaxWidth().height(50.dp),
                shape = RoundedCornerShape(14.dp)
            ) {
                Text("Generate Draft Report")
            }
        }
    }
}

package com.example

import android.app.Activity
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.automirrored.rounded.Assignment
import androidx.compose.material.icons.automirrored.rounded.Chat
import androidx.compose.material.icons.automirrored.rounded.MenuBook
import androidx.compose.material.icons.outlined.Dashboard
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.FactCheck
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.rounded.AccountBalance
import androidx.compose.material.icons.rounded.Analytics
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Campaign
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.Dashboard
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.FactCheck
import androidx.compose.material.icons.rounded.Gavel
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.Inbox
import androidx.compose.material.icons.rounded.LightMode
import androidx.compose.material.icons.rounded.Menu
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.PlayCircle
import androidx.compose.material.icons.rounded.ReceiptLong
import androidx.compose.material.icons.rounded.Security
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationDrawerItem
import androidx.compose.material3.NavigationDrawerItemDefaults
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.VerticalDivider
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.data.UserEntity
import com.example.ui.components.LocalDemoHighlightTarget
import com.example.ui.components.LocalDemoTabCommand
import com.example.ui.components.OfflineModeBanner
import com.example.ui.components.SyncStatusPill
import com.example.ui.components.UserAvatar
import com.example.ui.components.demoHighlight
import com.example.ui.demo.ActiveDemoState
import com.example.ui.demo.DemoStepAction
import com.example.ui.demo.WorkflowDemoCatalog
import com.example.ui.demo.WorkflowDemoOverlay
import com.example.ui.demo.WorkflowDemosHubScreen
import com.example.ui.screens.ActivityLogSubScreen
import com.example.ui.screens.AnalyticsScreen
import com.example.ui.screens.AuditDetailScreen
import com.example.ui.screens.AuditsScreen
import com.example.ui.screens.ChatHubScreen
import com.example.ui.screens.CommitteesScreen
import com.example.ui.screens.DashboardScreen
import com.example.ui.screens.DepartmentsSubScreen
import com.example.ui.screens.DocumentViewerSheet
import com.example.ui.screens.DocumentsHubScreen
import com.example.ui.screens.FindingsComplianceScreen
import com.example.ui.screens.LoginScreen
import com.example.ui.screens.NoticesSubScreen
import com.example.ui.screens.NotificationDrawerOverlay
import com.example.ui.screens.PlanningScreen
import com.example.ui.screens.ProfileScreen
import com.example.ui.screens.ProjectGuideScreen
import com.example.ui.screens.ReturnsScreen
import com.example.ui.screens.SettingsScreen
import com.example.ui.screens.TeamsScreen
import com.example.ui.screens.UsersPermissionsScreen
import com.example.ui.screens.WorkInboxScreen
import com.example.ui.theme.AuditManagerTheme
import com.example.ui.theme.AuditStatusColors
import com.example.ui.theme.Thistle600
import com.example.ui.theme.Thistle800
import com.example.ui.theme.Thistle900
import com.example.viewmodel.AuditViewModel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.util.UUID

private data class NavTab(
    val label: String,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector,
    val tag: String
)

private data class DrawerNavItem(
    val key: String,
    val label: String,
    val icon: ImageVector,
    val badge: String? = null
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val viewModel: AuditViewModel = viewModel()
            val settings by viewModel.settings.collectAsStateWithLifecycle()
            val darkTheme = when (settings.darkThemeMode) {
                "DARK" -> true
                "SYSTEM" -> isSystemInDarkTheme()
                else -> false // LIGHT is default
            }
            AuditManagerTheme(darkTheme = darkTheme) {
                AuditManagerApp(
                    viewModel = viewModel,
                    isDarkTheme = darkTheme
                )
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AuditManagerApp(
    viewModel: AuditViewModel,
    isDarkTheme: Boolean
) {
    val isBootReady by viewModel.isBootReady.collectAsStateWithLifecycle()
    val users by viewModel.users.collectAsStateWithLifecycle()
    val currentUser by viewModel.currentUser.collectAsStateWithLifecycle()
    val settings by viewModel.settings.collectAsStateWithLifecycle()
    val isSystemOnline by viewModel.isSystemOnline.collectAsStateWithLifecycle()
    val isOffline by viewModel.isEffectivelyOffline.collectAsStateWithLifecycle()
    val isSyncing by viewModel.isSyncing.collectAsStateWithLifecycle()
    val pendingSyncCount by viewModel.pendingSyncCount.collectAsStateWithLifecycle()
    val pendingSyncQueue by viewModel.pendingSyncQueue.collectAsStateWithLifecycle()
    val batchDownloadProgress by viewModel.batchDownloadProgress.collectAsStateWithLifecycle()
    val downloadingDocIds by viewModel.downloadingDocIds.collectAsStateWithLifecycle()
    val departments by viewModel.departments.collectAsStateWithLifecycle()
    val audits by viewModel.audits.collectAsStateWithLifecycle()
    val findings by viewModel.findings.collectAsStateWithLifecycle()
    val observations by viewModel.observations.collectAsStateWithLifecycle()
    val documents by viewModel.documents.collectAsStateWithLifecycle()
    val rules by viewModel.ruleReferences.collectAsStateWithLifecycle()
    val reports by viewModel.reports.collectAsStateWithLifecycle()
    val notices by viewModel.notices.collectAsStateWithLifecycle()
    val messages by viewModel.messages.collectAsStateWithLifecycle()
    val activityLogs by viewModel.activityLogs.collectAsStateWithLifecycle()
    val teams by viewModel.teams.collectAsStateWithLifecycle()
    val flaggedTransactions by viewModel.flaggedTransactions.collectAsStateWithLifecycle()
    val committees by viewModel.committees.collectAsStateWithLifecycle()
    val periodicReturns by viewModel.periodicReturns.collectAsStateWithLifecycle()
    val notifications by viewModel.notifications.collectAsStateWithLifecycle()
    val loginEvents by viewModel.loginEvents.collectAsStateWithLifecycle()
    val rolePermissions by viewModel.rolePermissions.collectAsStateWithLifecycle()
    val snackbarMsg by viewModel.snackbarMessage.collectAsStateWithLifecycle()
    val openedDocument by viewModel.openedDocument.collectAsStateWithLifecycle()

    val snackbarHostState = remember { SnackbarHostState() }
    val drawerState = rememberDrawerState(initialValue = DrawerValue.Closed)
    val scope = rememberCoroutineScope()

    LaunchedEffect(snackbarMsg) {
        snackbarMsg?.let { msg ->
            snackbarHostState.showSnackbar(msg)
            viewModel.consumeSnackbar()
        }
    }

    if (!isBootReady) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator()
        }
        return
    }

    val user = currentUser
    if (user == null) {
        LoginScreen(users = users, onSignIn = viewModel::signIn)
        return
    }

    val context = LocalContext.current
    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    var activeAuditId by rememberSaveable { mutableStateOf<String?>(null) }
    var activeSubModule by rememberSaveable { mutableStateOf<String?>(null) }
    var showNotificationDrawer by remember { mutableStateOf(false) }
    var lastBackPressAt by remember { mutableLongStateOf(0L) }
    var demoState by remember { mutableStateOf(ActiveDemoState()) }
    val latestDemoState by rememberUpdatedState(demoState)

    val unreadNotifCount = remember(notifications) { notifications.count { !it.isRead } }
    val unreadChatCount = remember(messages, user.name) {
        messages.groupBy { it.threadId }.values.count { thread ->
            thread.lastOrNull()?.senderName != user.name
        }
    }
    val pendingAnomalyCount = remember(flaggedTransactions) { flaggedTransactions.count { it.reviewStatus == "Pending review" } }
    val offlineDocsCount = remember(documents) { documents.count { it.isDownloadedOffline } }

    fun navigateToModule(moduleKey: String) {
        activeAuditId = null
        when (moduleKey) {
            "home" -> {
                activeSubModule = null
                selectedTab = 0
            }
            "audits" -> {
                activeSubModule = null
                selectedTab = 1
            }
            "findings", "compliance" -> {
                activeSubModule = null
                selectedTab = 2
            }
            "docs", "reports" -> {
                activeSubModule = null
                selectedTab = 3
            }
            "settings" -> {
                activeSubModule = null
                selectedTab = 4
            }
            else -> {
                activeSubModule = moduleKey
            }
        }
    }

    fun startWorkflowDemoQueue(queue: List<com.example.ui.demo.WorkflowDemoDefinition>) {
        if (queue.isEmpty()) return
        showNotificationDrawer = false
        scope.launch { drawerState.close() }
        val firstFlow = queue.first()
        val firstStep = firstFlow.steps.firstOrNull()
        demoState = ActiveDemoState(
            queue = queue,
            currentFlowIndex = 0,
            currentStepIndex = 0,
            isPaused = false,
            speed = demoState.speed.takeIf { it > 0f } ?: 1f,
            isComplete = false,
            statusMessage = firstStep?.message ?: "Starting live demonstration…",
            actorRole = firstStep?.actorRole ?: "System",
            highlightTarget = null,
            tabCommand = null,
            loginRolePreviewKey = null,
            preDemoUserId = user.id,
            stepNonce = demoState.stepNonce + 1
        )
    }

    fun launchSingleDemo(workflowId: String) {
        WorkflowDemoCatalog.byId(workflowId)?.let { startWorkflowDemoQueue(listOf(it)) }
    }

    fun launchAllDemos() {
        startWorkflowDemoQueue(WorkflowDemoCatalog.allWorkflows)
    }

    fun stopDemo() {
        val restoreUserId = demoState.preDemoUserId
        showNotificationDrawer = false
        demoState = ActiveDemoState()
        if (restoreUserId != null && restoreUserId != currentUser?.id) {
            viewModel.signIn(restoreUserId)
        }
    }

    fun stepDemoBy(delta: Int) {
        val state = demoState
        if (!state.isActive || state.queue.isEmpty()) return
        var flowIdx = state.currentFlowIndex
        var stepIdx = state.currentStepIndex + delta
        if (delta > 0) {
            val flowSteps = state.queue.getOrNull(flowIdx)?.steps?.size ?: 0
            if (stepIdx >= flowSteps) {
                flowIdx += 1
                stepIdx = 0
            }
            if (flowIdx >= state.queue.size) {
                demoState = state.copy(
                    isComplete = true,
                    highlightTarget = null,
                    loginRolePreviewKey = null,
                    statusMessage = "All selected workflow demonstrations completed!"
                )
                return
            }
        } else if (delta < 0) {
            if (stepIdx < 0) {
                if (flowIdx > 0) {
                    flowIdx -= 1
                    stepIdx = (state.queue[flowIdx].steps.size - 1).coerceAtLeast(0)
                } else {
                    stepIdx = 0
                }
            }
        }
        val nextStep = state.queue.getOrNull(flowIdx)?.steps?.getOrNull(stepIdx)
        demoState = state.copy(
            currentFlowIndex = flowIdx,
            currentStepIndex = stepIdx,
            isComplete = false,
            loginRolePreviewKey = null,
            statusMessage = nextStep?.message ?: "",
            actorRole = nextStep?.actorRole ?: "System",
            stepNonce = state.stepNonce + 1
        )
    }

    fun executeDemoMutation(mutationKey: String) {
        val hfwDept = departments.firstOrNull { it.name.contains("Health", true) } ?: departments.firstOrNull()
        val seniorUser = users.firstOrNull { it.role == "senior" } ?: user
        val targetAudit = activeAuditId?.let { id -> audits.find { it.id == id } }
            ?: audits.firstOrNull { it.status == "In Progress" }
            ?: audits.firstOrNull()

        when (mutationKey) {
            "create_demo_preaudit" -> {
                if (hfwDept != null) {
                    viewModel.createAudit(
                        title = "Demo Linked Pre-Audit — Health & Family Welfare",
                        type = "Compliance",
                        department = hfwDept,
                        priority = "High",
                        leadAuditor = seniorUser,
                        budgetLakh = 14.5
                    )
                }
            }
            "create_demo_financial_audit" -> {
                if (hfwDept != null) {
                    viewModel.createAudit(
                        title = "Demo Financial Audit — District Treasury Vouchers",
                        type = "Financial",
                        department = hfwDept,
                        priority = "High",
                        leadAuditor = seniorUser,
                        budgetLakh = 18.0
                    )
                }
            }
            "toggle_first_checklist" -> {
                targetAudit?.let { viewModel.demoToggleFirstChecklist(it.id) }
            }
            "upload_demo_evidence" -> {
                targetAudit?.let {
                    viewModel.addAuditEvidence(
                        auditId = it.id,
                        name = "demo-evidence-vouchers.txt",
                        description = "Live Demo: Certified treasury voucher register extract verified during fieldwork."
                    )
                }
            }
            "add_demo_workpaper" -> {
                targetAudit?.let {
                    viewModel.addWorkpaper(
                        auditId = it.id,
                        refCode = "WP-DEMO-${(10..99).random()}",
                        title = "Demo QA Voucher Sample Cross-Check",
                        remarks = "Verified 25 high-value PFMS disbursements against cashbook entries."
                    )
                }
            }
            "raise_demo_finding" -> {
                targetAudit?.let {
                    viewModel.createFinding(
                        audit = it,
                        title = "Demo finding: missing verification register",
                        category = "Financial Control",
                        severity = "High",
                        amountLakh = 25.0,
                        description = "Physical asset and payment verification register was not produced during sample check."
                    )
                }
            }
            "submit_demo_finding_response" -> {
                val openFinding = findings.firstOrNull { it.status == "Open" } ?: findings.firstOrNull()
                openFinding?.let {
                    viewModel.respondToFinding(
                        finding = it,
                        responseText = "Demo ATR: Verification register requisitioned from DDO office and attached for verification.",
                        newStatus = "Action Planned"
                    )
                }
            }
            "resolve_demo_observation" -> {
                val openObs = observations.firstOrNull { it.status != "Resolved" } ?: observations.firstOrNull()
                openObs?.let {
                    viewModel.resolveObservation(
                        observation = it,
                        note = "Demo Verification: Recovery receipt and compliance certificate verified by CAO."
                    )
                }
            }
            "send_demo_reminder" -> {
                val obs = observations.firstOrNull { it.status != "Resolved" } ?: observations.firstOrNull()
                obs?.let {
                    viewModel.sendReminderOrEscalate(
                        observation = it,
                        escalate = false,
                        remarks = "Demo Reminder: Please furnish ATR and supporting vouchers within 7 days."
                    )
                }
            }
            "send_demo_escalation" -> {
                val obs = observations.firstOrNull { it.status != "Resolved" && it.status != "Escalated" }
                    ?: observations.firstOrNull { it.status != "Resolved" }
                obs?.let {
                    viewModel.sendReminderOrEscalate(
                        observation = it,
                        escalate = true,
                        remarks = "Demo Escalation: Escalated to Principal Secretary due to overdue compliance response."
                    )
                }
            }
            "generate_demo_report" -> {
                targetAudit?.let {
                    viewModel.generateReport(
                        audit = it,
                        templateName = "Detailed Audit Report (Bilingual)",
                        summary = "Demo automated draft consolidating verified fieldwork findings and PFMS observations."
                    )
                }
            }
            "advance_demo_report" -> {
                val rep = reports.firstOrNull { it.status != "Final" } ?: reports.firstOrNull()
                rep?.let { viewModel.advanceReportStatus(it) }
            }
            "review_demo_pfms" -> {
                val txn = flaggedTransactions.firstOrNull { it.reviewStatus == "Pending review" }
                    ?: flaggedTransactions.firstOrNull()
                txn?.let {
                    viewModel.reviewFlaggedTransaction(
                        txn = it,
                        accept = true,
                        note = "Demo Review: Confirmed split-billing threshold breach — queued for forensic audit para."
                    )
                }
            }
            "create_demo_team" -> {
                viewModel.createTeam(
                    name = "Demo Financial Audit Team",
                    leadName = seniorUser.name,
                    membersSummary = "${seniorUser.name}, Amit Tiwari, Kavita Joshi",
                    memberCount = 3,
                    specialisation = "Financial & PFMS",
                    description = "Specialised mobile audit squad assembled during live workflow demonstration."
                )
            }
            "toggle_demo_permission" -> {
                val jrPerm = rolePermissions.firstOrNull { it.roleKey == "junior" }
                    ?: rolePermissions.firstOrNull { it.roleKey != "admin" }
                jrPerm?.let { viewModel.toggleRolePermission(it, "finding.create") }
            }
            "download_demo_doc" -> {
                val doc = documents.firstOrNull { !it.isDownloadedOffline } ?: documents.firstOrNull()
                doc?.let { viewModel.downloadSingleDocument(it) }
            }
            "send_demo_chat" -> {
                viewModel.sendMessage(
                    threadId = "thr_demo_${UUID.randomUUID().toString().take(6)}",
                    subject = "Demo Audit Coordination",
                    recipientsSummary = "Priya Yadav, Sunita Devi, Audit Team",
                    body = "Demo Coordination: Please upload verified vouchers to the Evidence Store before exit conference."
                )
            }
            "add_demo_discussion" -> {
                targetAudit?.let {
                    viewModel.addAuditComment(
                        auditId = it.id,
                        text = "Demo: supporting vouchers verified against PFMS disbursement register."
                    )
                }
            }
        }
    }

    // Live pause-aware & speed-reactive Workflow Demo runner
    LaunchedEffect(
        demoState.isActive,
        demoState.currentFlowIndex,
        demoState.currentStepIndex,
        demoState.stepNonce
    ) {
        val state = demoState
        if (!state.isActive || state.isComplete) return@LaunchedEffect
        val flow = state.currentFlow ?: return@LaunchedEffect
        val step = state.currentStep ?: return@LaunchedEffect

        suspend fun demoDelay(baseMs: Long) {
            var elapsed = 0f
            while (elapsed < baseMs) {
                if (!latestDemoState.isActive) return
                if (latestDemoState.isPaused) {
                    delay(80L)
                } else {
                    val tick = 50L
                    delay(tick)
                    elapsed += tick * latestDemoState.speed.coerceIn(0.25f, 6f)
                }
            }
        }

        demoState = latestDemoState.copy(
            statusMessage = step.message,
            actorRole = step.actorRole
        )

        when (val action = step.action) {
            is DemoStepAction.ReloginAs -> {
                showNotificationDrawer = false
                demoState = latestDemoState.copy(
                    loginRolePreviewKey = action.roleKey,
                    highlightTarget = "login_role_${action.roleKey}"
                )
                demoDelay((step.durationMs * 58L) / 100L)
                if (!latestDemoState.isActive) return@LaunchedEffect
                val targetUser = users.find { it.role.equals(action.roleKey, ignoreCase = true) }
                if (targetUser != null) {
                    viewModel.signIn(targetUser.id)
                }
                demoDelay(450L)
                if (!latestDemoState.isActive) return@LaunchedEffect
                demoState = latestDemoState.copy(
                    loginRolePreviewKey = null,
                    highlightTarget = null
                )
            }

            is DemoStepAction.Navigate -> {
                showNotificationDrawer = false
                if (action.openFirstAudit || action.moduleKey == "audit_detail") {
                    val picked = audits.firstOrNull { it.status == "In Progress" }
                        ?: audits.getOrNull(action.openAuditIndex)
                        ?: audits.firstOrNull()
                    activeSubModule = null
                    activeAuditId = picked?.id
                } else {
                    navigateToModule(action.moduleKey)
                }
                if (action.screenKey != null && action.tabIndex != null) {
                    demoState = latestDemoState.copy(
                        tabCommand = action.screenKey to action.tabIndex,
                        highlightTarget = action.tabKey?.let { "tab:$it" }
                    )
                } else {
                    demoState = latestDemoState.copy(
                        highlightTarget = action.tabKey?.let { "tab:$it" }
                    )
                }
                demoDelay(step.durationMs)
            }

            is DemoStepAction.SwitchTab -> {
                demoState = latestDemoState.copy(highlightTarget = "tab:${action.tabKey}")
                demoDelay(420L)
                if (!latestDemoState.isActive) return@LaunchedEffect
                demoState = latestDemoState.copy(
                    tabCommand = action.screenKey to action.tabIndex,
                    highlightTarget = "tab:${action.tabKey}"
                )
                demoDelay((step.durationMs - 420L).coerceAtLeast(650L))
            }

            is DemoStepAction.Highlight -> {
                demoState = latestDemoState.copy(highlightTarget = action.targetKey)
                demoDelay(step.durationMs)
            }

            is DemoStepAction.ToggleNotificationDrawer -> {
                if (action.open) {
                    demoState = latestDemoState.copy(highlightTarget = "topbar_notifications")
                    demoDelay(420L)
                    if (!latestDemoState.isActive) return@LaunchedEffect
                    showNotificationDrawer = true
                    demoState = latestDemoState.copy(highlightTarget = "notification_drawer")
                    demoDelay((step.durationMs - 420L).coerceAtLeast(900L))
                } else {
                    showNotificationDrawer = false
                    demoState = latestDemoState.copy(highlightTarget = null)
                    demoDelay(step.durationMs)
                }
            }

            is DemoStepAction.PerformMutation -> {
                demoState = latestDemoState.copy(highlightTarget = action.targetKey)
                demoDelay(550L)
                if (!latestDemoState.isActive) return@LaunchedEffect
                executeDemoMutation(action.mutationKey)
                demoDelay((step.durationMs - 550L).coerceAtLeast(900L))
            }
        }

        if (!latestDemoState.isActive || latestDemoState.isComplete) return@LaunchedEffect

        // Advance to next step / next workflow
        val cur = latestDemoState
        val curFlowSteps = cur.queue.getOrNull(cur.currentFlowIndex)?.steps?.size ?: 0
        val nextStepIdx = cur.currentStepIndex + 1
        if (nextStepIdx < curFlowSteps) {
            val nextStep = cur.queue[cur.currentFlowIndex].steps[nextStepIdx]
            demoState = cur.copy(
                currentStepIndex = nextStepIdx,
                statusMessage = nextStep.message,
                actorRole = nextStep.actorRole
            )
        } else {
            val nextFlowIdx = cur.currentFlowIndex + 1
            if (nextFlowIdx < cur.queue.size) {
                val nextStep = cur.queue[nextFlowIdx].steps.firstOrNull()
                demoState = cur.copy(
                    currentFlowIndex = nextFlowIdx,
                    currentStepIndex = 0,
                    statusMessage = nextStep?.message ?: "",
                    actorRole = nextStep?.actorRole ?: "System"
                )
            } else {
                demoState = cur.copy(
                    isComplete = true,
                    highlightTarget = null,
                    loginRolePreviewKey = null,
                    statusMessage = "All selected workflow demonstrations completed!"
                )
            }
        }
    }

    val navTabs = remember {
        listOf(
            NavTab("Home", Icons.Rounded.Dashboard, Icons.Outlined.Dashboard, "nav_home"),
            NavTab("Audits", Icons.AutoMirrored.Rounded.Assignment, Icons.AutoMirrored.Outlined.Assignment, "nav_audits"),
            NavTab("Findings", Icons.Rounded.FactCheck, Icons.Outlined.FactCheck, "nav_findings"),
            NavTab("Docs", Icons.Rounded.Description, Icons.Outlined.Description, "nav_docs"),
            NavTab("Settings", Icons.Rounded.Settings, Icons.Outlined.Settings, "nav_settings")
        )
    }

    val topTitle = when {
        activeAuditId != null -> "Audit Workspace"
        activeSubModule != null -> activeSubModule!!.replaceFirstChar { it.uppercase() }
        else -> when (selectedTab) {
            0 -> "Audit Manager"
            1 -> "Audits"
            2 -> "Findings & Compliance"
            3 -> "Documents & Rules"
            else -> "Settings & Offline"
        }
    }

    val showMainChrome = activeAuditId == null && activeSubModule == null

    // Main bottom tabs Back behavior:
    // - Close side drawer if open
    // - Switch to Home tab when on Audits / Findings / Docs / Settings
    // - On Home tab, warn on first Back and exit cleanly on double-back within 2.2s
    BackHandler(enabled = showMainChrome) {
        when {
            drawerState.isOpen -> {
                scope.launch { drawerState.close() }
            }
            showNotificationDrawer -> {
                showNotificationDrawer = false
            }
            demoState.isActive -> {
                stopDemo()
            }
            selectedTab != 0 -> {
                selectedTab = 0
            }
            else -> {
                val now = System.currentTimeMillis()
                if (now - lastBackPressAt < 2200L) {
                    (context as? Activity)?.finish()
                } else {
                    lastBackPressAt = now
                    scope.launch {
                        snackbarHostState.currentSnackbarData?.dismiss()
                        snackbarHostState.showSnackbar(
                            message = "Press back again to exit Audit Manager",
                            duration = SnackbarDuration.Short
                        )
                    }
                }
            }
        }
    }

    CompositionLocalProvider(
        LocalDemoHighlightTarget provides demoState.highlightTarget,
        LocalDemoTabCommand provides demoState.tabCommand
    ) {
        Box(modifier = Modifier.fillMaxSize()) {
            ModalNavigationDrawer(
                drawerState = drawerState,
                gesturesEnabled = showMainChrome && !showNotificationDrawer,
        drawerContent = {
            AuditNavigationDrawerContent(
                user = user,
                isDarkTheme = isDarkTheme,
                isOffline = isOffline,
                selectedTab = selectedTab,
                activeSubModule = activeSubModule,
                unreadNotifCount = unreadNotifCount,
                pendingAnomalyCount = pendingAnomalyCount,
                offlineDocsBadge = "$offlineDocsCount/${documents.size}",
                onToggleTheme = { viewModel.toggleLightDarkTheme(isDarkTheme) },
                onSelectModule = { key ->
                    navigateToModule(key)
                    scope.launch { drawerState.close() }
                }
            )
        }
    ) {
        BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
            val useNavRail = maxWidth >= 680.dp

            Scaffold(
                containerColor = MaterialTheme.colorScheme.background,
                snackbarHost = { SnackbarHost(snackbarHostState) },
                topBar = {
                    if (showMainChrome) {
                        Surface(
                            color = MaterialTheme.colorScheme.surface,
                            shadowElevation = 4.dp,
                            tonalElevation = 0.dp
                        ) {
                            Column {
                                TopAppBar(
                                    navigationIcon = {
                                        IconButton(
                                            onClick = { scope.launch { drawerState.open() } },
                                            modifier = Modifier.testTag("open_drawer_btn")
                                        ) {
                                            Icon(
                                                imageVector = Icons.Rounded.Menu,
                                                contentDescription = "Open navigation menu"
                                            )
                                        }
                                    },
                                    title = {
                                        Text(
                                            text = topTitle,
                                            style = MaterialTheme.typography.titleLarge,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    },
                                    actions = {
                                        IconButton(
                                            onClick = { navigateToModule("messages") },
                                            modifier = Modifier
                                                .demoHighlight("topbar_chat", CircleShape)
                                                .testTag("topbar_chat_btn")
                                        ) {
                                            BadgedBox(
                                                badge = {
                                                    if (unreadChatCount > 0) {
                                                        Badge(containerColor = MaterialTheme.colorScheme.primary) {
                                                            Text("$unreadChatCount")
                                                        }
                                                    }
                                                }
                                            ) {
                                                Icon(
                                                    imageVector = Icons.AutoMirrored.Rounded.Chat,
                                                    contentDescription = "Team Chat"
                                                )
                                            }
                                        }
                                        IconButton(
                                            onClick = { showNotificationDrawer = true },
                                            modifier = Modifier
                                                .demoHighlight("topbar_notifications", CircleShape)
                                                .testTag("topbar_inbox_btn")
                                        ) {
                                            BadgedBox(
                                                badge = {
                                                    if (unreadNotifCount > 0) {
                                                        Badge(containerColor = AuditStatusColors.Danger) {
                                                            Text("$unreadNotifCount")
                                                        }
                                                    }
                                                }
                                            ) {
                                                Icon(
                                                    imageVector = Icons.Rounded.Notifications,
                                                    contentDescription = "Notifications"
                                                )
                                            }
                                        }
                                        IconButton(
                                            onClick = { viewModel.toggleLightDarkTheme(isDarkTheme) },
                                            modifier = Modifier.testTag("topbar_theme_toggle_btn")
                                        ) {
                                            Icon(
                                                imageVector = if (isDarkTheme) Icons.Rounded.LightMode else Icons.Rounded.DarkMode,
                                                contentDescription = if (isDarkTheme) "Switch to Light mode" else "Switch to Dark mode"
                                            )
                                        }
                                        SyncStatusPill(
                                            isOffline = isOffline,
                                            isSyncing = isSyncing,
                                            pendingCount = pendingSyncCount,
                                            onClick = {
                                                if (!isOffline && pendingSyncCount > 0) {
                                                    viewModel.triggerManualSync()
                                                } else {
                                                    selectedTab = 4
                                                }
                                            },
                                            modifier = Modifier.padding(end = 10.dp)
                                        )
                                    },
                                    colors = TopAppBarDefaults.topAppBarColors(
                                        containerColor = MaterialTheme.colorScheme.surface
                                    )
                                )
                                HorizontalDivider(
                                    thickness = 1.dp,
                                    color = MaterialTheme.colorScheme.outline.copy(alpha = 0.7f)
                                )
                            }
                        }
                    }
                },
                bottomBar = {
                    if (showMainChrome && !useNavRail) {
                        Surface(
                            color = MaterialTheme.colorScheme.surface,
                            shadowElevation = 10.dp,
                            tonalElevation = 0.dp
                        ) {
                            Column {
                                HorizontalDivider(
                                    thickness = 1.dp,
                                    color = MaterialTheme.colorScheme.outline.copy(alpha = 0.8f)
                                )
                                NavigationBar(
                                    containerColor = MaterialTheme.colorScheme.surface,
                                    tonalElevation = 0.dp
                                ) {
                                    navTabs.forEachIndexed { idx, tab ->
                                        NavigationBarItem(
                                            selected = selectedTab == idx,
                                            onClick = { selectedTab = idx },
                                            icon = {
                                                Icon(
                                                    imageVector = if (selectedTab == idx) tab.selectedIcon else tab.unselectedIcon,
                                                    contentDescription = tab.label
                                                )
                                            },
                                            label = { Text(tab.label, maxLines = 1) },
                                            modifier = Modifier.testTag(tab.tag)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            ) { innerPadding ->
                Row(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(MaterialTheme.colorScheme.background)
                        .padding(innerPadding)
                ) {
                    if (showMainChrome && useNavRail) {
                        NavigationRail(containerColor = MaterialTheme.colorScheme.surface) {
                            navTabs.forEachIndexed { idx, tab ->
                                NavigationRailItem(
                                    selected = selectedTab == idx,
                                    onClick = { selectedTab = idx },
                                    icon = {
                                        Icon(
                                            imageVector = if (selectedTab == idx) tab.selectedIcon else tab.unselectedIcon,
                                            contentDescription = tab.label
                                        )
                                    },
                                    label = { Text(tab.label) },
                                    modifier = Modifier.testTag(tab.tag)
                                )
                            }
                        }
                        VerticalDivider(
                            thickness = 1.dp,
                            color = MaterialTheme.colorScheme.outline.copy(alpha = 0.8f)
                        )
                    }

                    Box(
                        modifier = Modifier.fillMaxSize(),
                        contentAlignment = Alignment.TopCenter
                    ) {
                        Column(
                            modifier = Modifier
                                .fillMaxSize()
                                .widthIn(max = 860.dp)
                        ) {
                            OfflineModeBanner(
                                isOffline = isOffline,
                                isManualOffline = settings.manualOfflineMode,
                                pendingCount = pendingSyncCount,
                                onGoOnlineClick = { viewModel.setManualOfflineMode(false) }
                            )

                            Box(modifier = Modifier.weight(1f)) {
                                when {
                                    activeAuditId != null -> {
                                        val auditId = activeAuditId!!
                                        val audit by viewModel.observeAudit(auditId).collectAsStateWithLifecycle(initialValue = null)
                                        val checklist by viewModel.observeChecklist(auditId).collectAsStateWithLifecycle(initialValue = emptyList())
                                        val auditFindings by viewModel.observeFindingsForAudit(auditId).collectAsStateWithLifecycle(initialValue = emptyList())
                                        val workpapers by viewModel.observeWorkpapers(auditId).collectAsStateWithLifecycle(initialValue = emptyList())
                                        val evidence by viewModel.observeEvidence(auditId).collectAsStateWithLifecycle(initialValue = emptyList())
                                        val comments by viewModel.observeComments(auditId).collectAsStateWithLifecycle(initialValue = emptyList())

                                        audit?.let { currentAudit ->
                                            AuditDetailScreen(
                                                audit = currentAudit,
                                                checklist = checklist,
                                                findings = auditFindings,
                                                workpapers = workpapers,
                                                evidence = evidence,
                                                comments = comments,
                                                observations = observations,
                                                canExecute = viewModel.canPerform("audit.execute"),
                                                canApprove = viewModel.canPerform("audit.approve"),
                                                onBack = { activeAuditId = null },
                                                onToggleChecklist = viewModel::toggleChecklistItem,
                                                onUpdateAuditStatus = { st -> viewModel.updateAuditStatus(currentAudit, st) },
                                                onCreateFinding = { t, c, s, a, d ->
                                                    viewModel.createFinding(currentAudit, t, c, s, a, d)
                                                },
                                                onAddWorkpaper = { ref, title, remarks ->
                                                    viewModel.addWorkpaper(currentAudit.id, ref, title, remarks)
                                                },
                                                onAddEvidence = { name, desc ->
                                                    viewModel.addAuditEvidence(currentAudit.id, name, desc)
                                                },
                                                onAddComment = { text -> viewModel.addAuditComment(currentAudit.id, text) }
                                            )
                                        }
                                    }

                                    activeSubModule == "planning" -> {
                                        PlanningScreen(
                                            audits = audits,
                                            departments = departments,
                                            users = users,
                                            committees = committees,
                                            canCreateAudit = viewModel.canPerform("audit.create"),
                                            onOpenAudit = { id ->
                                                activeSubModule = null
                                                activeAuditId = id
                                            },
                                            onCreateAudit = viewModel::createAudit,
                                            onBack = { activeSubModule = null }
                                        )
                                    }

                                    activeSubModule == "analytics" -> {
                                        AnalyticsScreen(
                                            departments = departments,
                                            audits = audits,
                                            findings = findings,
                                            observations = observations,
                                            flaggedTransactions = flaggedTransactions,
                                            canReviewAnomalies = viewModel.canPerform("analytics.review"),
                                            onReviewTransaction = viewModel::reviewFlaggedTransaction,
                                            onBack = { activeSubModule = null }
                                        )
                                    }

                                    activeSubModule == "profile" -> {
                                        ProfileScreen(
                                            currentUser = user,
                                            audits = audits,
                                            activityLogs = activityLogs,
                                            loginEvents = loginEvents,
                                            onBack = { activeSubModule = null }
                                        )
                                    }

                                    activeSubModule == "inbox" -> {
                                        WorkInboxScreen(
                                            notifications = notifications,
                                            findings = findings,
                                            observations = observations,
                                            onMarkRead = viewModel::markNotificationRead,
                                            onMarkAllRead = viewModel::markAllNotificationsRead,
                                            onNavigateTarget = { target -> navigateToModule(target) },
                                            onBack = { activeSubModule = null }
                                        )
                                    }

                                    activeSubModule == "teams" -> {
                                        TeamsScreen(
                                            teams = teams,
                                            canManageTeams = viewModel.canPerform("team.manage"),
                                            onToggleTeamStatus = viewModel::toggleTeamStatus,
                                            onCreateTeam = viewModel::createTeam,
                                            onBack = { activeSubModule = null }
                                        )
                                    }

                                    activeSubModule == "committees" -> {
                                        CommitteesScreen(
                                            committees = committees,
                                            canManageCommittees = viewModel.canPerform("committee.manage"),
                                            onRecordProceedings = viewModel::recordCommitteeProceedings,
                                            onCreateCommittee = viewModel::createCommittee,
                                            onBack = { activeSubModule = null }
                                        )
                                    }

                                    activeSubModule == "returns" -> {
                                        ReturnsScreen(
                                            returns = periodicReturns,
                                            canApproveReturns = viewModel.canPerform("return.approve"),
                                            onAdvanceReturn = viewModel::advancePeriodicReturn,
                                            onBack = { activeSubModule = null }
                                        )
                                    }

                                    activeSubModule == "users" -> {
                                        UsersPermissionsScreen(
                                            users = users,
                                            rolePermissions = rolePermissions,
                                            currentUser = user,
                                            onTogglePermission = viewModel::toggleRolePermission,
                                            onSwitchUser = viewModel::signIn,
                                            onBack = { activeSubModule = null }
                                        )
                                    }

                                    activeSubModule == "guide" -> {
                                        ProjectGuideScreen(
                                            onNavigateModule = { mod -> navigateToModule(mod) },
                                            onLaunchSingleDemo = { wfId -> launchSingleDemo(wfId) },
                                            onLaunchAllDemos = { launchAllDemos() },
                                            onBack = { activeSubModule = null }
                                        )
                                    }

                                    activeSubModule == "demos" -> {
                                        WorkflowDemosHubScreen(
                                            onLaunchSingleDemo = { wfId -> launchSingleDemo(wfId) },
                                            onLaunchAllDemos = { launchAllDemos() },
                                            onBack = { activeSubModule = null }
                                        )
                                    }

                                    activeSubModule == "departments" -> {
                                        DepartmentsSubScreen(
                                            departments = departments,
                                            audits = audits,
                                            findings = findings,
                                            onOpenAudit = { id ->
                                                activeSubModule = null
                                                activeAuditId = id
                                            },
                                            onBack = { activeSubModule = null }
                                        )
                                    }

                                    activeSubModule == "notices" -> {
                                        NoticesSubScreen(
                                            notices = notices,
                                            onMarkRead = viewModel::markNoticeRead,
                                            onBack = { activeSubModule = null }
                                        )
                                    }

                                    activeSubModule == "messages" -> {
                                        ChatHubScreen(
                                            currentUser = user,
                                            allUsers = users,
                                            messages = messages,
                                            onSendMessage = viewModel::sendMessage,
                                            onBack = { activeSubModule = null }
                                        )
                                    }

                                    activeSubModule == "activity" -> {
                                        ActivityLogSubScreen(
                                            logs = activityLogs,
                                            loginEvents = loginEvents,
                                            onBack = { activeSubModule = null }
                                        )
                                    }

                                    else -> when (selectedTab) {
                                        0 -> DashboardScreen(
                                            currentUser = user,
                                            audits = audits,
                                            findings = findings,
                                            observations = observations,
                                            documents = documents,
                                            departments = departments,
                                            notices = notices,
                                            flaggedTransactions = flaggedTransactions,
                                            notifications = notifications,
                                            committees = committees,
                                            periodicReturns = periodicReturns,
                                            isOffline = isOffline,
                                            pendingSyncCount = pendingSyncCount,
                                            lastSyncTimestamp = settings.lastSyncTimestamp,
                                            onSyncNow = viewModel::triggerManualSync,
                                            onOpenAudits = { selectedTab = 1 },
                                            onOpenAuditDetail = { id -> activeAuditId = id },
                                            onOpenFindings = { selectedTab = 2 },
                                            onOpenDocs = { selectedTab = 3 },
                                            onOpenOfflineSettings = { selectedTab = 4 },
                                            onOpenSubModule = { mod -> activeSubModule = mod }
                                        )

                                        1 -> AuditsScreen(
                                            audits = audits,
                                            departments = departments,
                                            users = users,
                                            canCreateAudit = viewModel.canPerform("audit.create"),
                                            onOpenAudit = { id -> activeAuditId = id },
                                            onCreateAudit = viewModel::createAudit
                                        )

                                        2 -> FindingsComplianceScreen(
                                            findings = findings,
                                            observations = observations,
                                            canEscalate = viewModel.canPerform("observation.escalate"),
                                            onRespondToFinding = viewModel::respondToFinding,
                                            onReminderOrEscalate = viewModel::sendReminderOrEscalate,
                                            onResolveObservation = viewModel::resolveObservation
                                        )

                                        3 -> DocumentsHubScreen(
                                            documents = documents,
                                            rules = rules,
                                            reports = reports,
                                            audits = audits,
                                            departments = departments,
                                            isOffline = isOffline,
                                            downloadingDocIds = downloadingDocIds,
                                            canApproveReports = viewModel.canPerform("report.approve"),
                                            onOpenDocument = viewModel::openDocument,
                                            onDownloadDocument = viewModel::downloadSingleDocument,
                                            onRemoveOfflineDocument = viewModel::removeOfflineDocument,
                                            onAddDocument = viewModel::addDocument,
                                            onAdvanceReport = viewModel::advanceReportStatus,
                                            onGenerateReport = viewModel::generateReport,
                                            onOpenOfflineSettings = { selectedTab = 4 }
                                        )

                                        else -> SettingsScreen(
                                            currentUser = user,
                                            allUsers = users,
                                            settings = settings,
                                            isSystemOnline = isSystemOnline,
                                            isOffline = isOffline,
                                            isSyncing = isSyncing,
                                            pendingSyncQueue = pendingSyncQueue,
                                            documents = documents,
                                            downloadingDocIds = downloadingDocIds,
                                            batchDownloadProgress = batchDownloadProgress,
                                            onToggleManualOffline = viewModel::setManualOfflineMode,
                                            onToggleAutoSync = viewModel::setAutoSyncOnReconnect,
                                            onSyncNow = viewModel::triggerManualSync,
                                            onToggleOfflineDocsEnabled = viewModel::setOfflineDocsEnabled,
                                            onToggleWifiOnly = viewModel::setOfflineDocsWifiOnly,
                                            onSelectOfflinePolicy = viewModel::setOfflineDocsCategoryPolicy,
                                            onDownloadAllDocs = viewModel::downloadAllDocumentsNow,
                                            onDownloadSingleDoc = viewModel::downloadSingleDocument,
                                            onRemoveSingleDoc = viewModel::removeOfflineDocument,
                                            onClearAllOfflineDocs = viewModel::clearAllOfflineDocuments,
                                            onSetDarkThemeMode = viewModel::setDarkThemeMode,
                                            onSwitchUser = viewModel::signIn,
                                            onOpenSubModule = { mod -> activeSubModule = mod },
                                            onResetWorkspace = viewModel::resetWorkspace,
                                            onSignOut = viewModel::signOut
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

            // Slide-over Notification Drawer triggered from Top Bar bell icon
            NotificationDrawerOverlay(
                visible = showNotificationDrawer,
                notifications = notifications,
                onDismiss = { showNotificationDrawer = false },
                onMarkRead = viewModel::markNotificationRead,
                onMarkAllRead = viewModel::markAllNotificationsRead,
                onNavigateTarget = { target -> navigateToModule(target) },
                onOpenFullInbox = { navigateToModule("inbox") }
            )

            // Live Demo Visual Role-Switch Login Preview Overlay
            if (demoState.isActive && demoState.loginRolePreviewKey != null) {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    LoginScreen(
                        users = users,
                        onSignIn = {},
                        demoSelectedRoleKey = demoState.loginRolePreviewKey
                    )
                }
            }

            // Floating Live Workflow Demo HUD & Control Bar (Pause, Speed, Prev/Next, Stop)
            WorkflowDemoOverlay(
                state = demoState,
                onTogglePause = { demoState = demoState.copy(isPaused = !demoState.isPaused) },
                onSetSpeed = { newSpeed -> demoState = demoState.copy(speed = newSpeed) },
                onStepPrev = { stepDemoBy(-1) },
                onStepNext = { stepDemoBy(1) },
                onStop = { stopDemo() }
            )
        }
    }

    // Global Document Viewer Bottom Sheet
    openedDocument?.let { state ->
        DocumentViewerSheet(
            openedState = state,
            isOffline = isOffline,
            isDownloading = state.document.id in downloadingDocIds,
            onDismiss = viewModel::closeDocumentViewer,
            onDownloadOffline = viewModel::downloadSingleDocument,
            onRemoveOffline = viewModel::removeOfflineDocument,
            onOpenOfflineSettings = {
                activeAuditId = null
                activeSubModule = null
                selectedTab = 4
            }
        )
    }
}

@Composable
private fun AuditNavigationDrawerContent(
    user: UserEntity,
    isDarkTheme: Boolean,
    isOffline: Boolean,
    selectedTab: Int,
    activeSubModule: String?,
    unreadNotifCount: Int,
    pendingAnomalyCount: Int,
    offlineDocsBadge: String,
    onToggleTheme: () -> Unit,
    onSelectModule: (String) -> Unit
) {
    val sections = remember(unreadNotifCount, pendingAnomalyCount, offlineDocsBadge) {
        listOf(
            "Core Workspace" to listOf(
                DrawerNavItem("home", "Dashboard", Icons.Rounded.Dashboard),
                DrawerNavItem("inbox", "Work Inbox", Icons.Rounded.Inbox, if (unreadNotifCount > 0) "$unreadNotifCount" else null),
                DrawerNavItem("planning", "Audit Planning", Icons.Rounded.CalendarMonth),
                DrawerNavItem("audits", "Audits", Icons.AutoMirrored.Rounded.Assignment)
            ),
            "Assurance & Risk" to listOf(
                DrawerNavItem("findings", "Findings & Compliance", Icons.Rounded.FactCheck),
                DrawerNavItem("analytics", "Analytics & PFMS", Icons.Rounded.Analytics, if (pendingAnomalyCount > 0) "$pendingAnomalyCount" else null),
                DrawerNavItem("docs", "Documents, Rules & Reports", Icons.Rounded.Description, offlineDocsBadge)
            ),
            "Governance & Units" to listOf(
                DrawerNavItem("departments", "Departments", Icons.Rounded.AccountBalance),
                DrawerNavItem("committees", "Audit Committees", Icons.Rounded.Gavel),
                DrawerNavItem("returns", "Periodic Returns", Icons.Rounded.ReceiptLong),
                DrawerNavItem("teams", "Audit Teams", Icons.Rounded.Groups),
                DrawerNavItem("notices", "Notices & Circulars", Icons.Rounded.Campaign),
                DrawerNavItem("messages", "Messages", Icons.AutoMirrored.Rounded.Chat)
            ),
            "Administration" to listOf(
                DrawerNavItem("demos", "Live Workflow Demos", Icons.Rounded.PlayCircle, "${WorkflowDemoCatalog.allWorkflows.size}"),
                DrawerNavItem("profile", "My Profile", Icons.Rounded.Person),
                DrawerNavItem("users", "Users & Permissions", Icons.Rounded.Security),
                DrawerNavItem("activity", "Activity & Login Log", Icons.Rounded.History),
                DrawerNavItem("guide", "Project Guide", Icons.AutoMirrored.Rounded.MenuBook),
                DrawerNavItem("settings", "Settings & Offline", Icons.Rounded.Settings)
            )
        )
    }

    ModalDrawerSheet(
        modifier = Modifier
            .width(304.dp)
            .testTag("navigation_drawer_sheet"),
        drawerContainerColor = MaterialTheme.colorScheme.surface
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
        ) {
            // Drawer Header
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(
                        Brush.linearGradient(
                            if (isDarkTheme) listOf(Thistle800, Thistle900)
                            else listOf(Thistle600, Thistle800)
                        )
                    )
                    .padding(horizontal = 18.dp, vertical = 20.dp)
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        UserAvatar(name = user.name, colorHex = user.avatarColorHex, sizeDp = 46)
                        Surface(
                            onClick = onToggleTheme,
                            shape = RoundedCornerShape(999.dp),
                            color = Color.White.copy(alpha = 0.16f),
                            modifier = Modifier.testTag("drawer_theme_toggle_btn")
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(5.dp)
                            ) {
                                Icon(
                                    imageVector = if (isDarkTheme) Icons.Rounded.LightMode else Icons.Rounded.DarkMode,
                                    contentDescription = "Toggle theme",
                                    tint = Color.White,
                                    modifier = Modifier.size(16.dp)
                                )
                                Text(
                                    text = if (isDarkTheme) "Light" else "Dark",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = Color.White
                                )
                            }
                        }
                    }
                    Column {
                        Text(
                            text = user.name,
                            style = MaterialTheme.typography.titleMedium,
                            color = Color.White,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = "${user.roleLabel} · ${if (isOffline) "Offline Cache" else "Online"}",
                            style = MaterialTheme.typography.bodySmall,
                            color = Color(0xFFE4D6EE)
                        )
                    }
                }
            }

            Spacer(Modifier.height(8.dp))

            sections.forEachIndexed { sectionIndex, (sectionTitle, items) ->
                if (sectionIndex > 0) {
                    HorizontalDivider(
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 6.dp),
                        color = MaterialTheme.colorScheme.outline
                    )
                }
                Text(
                    text = sectionTitle.uppercase(),
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(horizontal = 20.dp, vertical = 6.dp)
                )
                items.forEach { item ->
                    val isSelected = when {
                        activeSubModule != null -> activeSubModule == item.key
                        item.key == "home" -> selectedTab == 0
                        item.key == "audits" -> selectedTab == 1
                        item.key == "findings" -> selectedTab == 2
                        item.key == "docs" -> selectedTab == 3
                        item.key == "settings" -> selectedTab == 4
                        else -> false
                    }
                    NavigationDrawerItem(
                        label = { Text(item.label, maxLines = 1, overflow = TextOverflow.Ellipsis) },
                        selected = isSelected,
                        onClick = { onSelectModule(item.key) },
                        icon = { Icon(item.icon, contentDescription = null) },
                        badge = item.badge?.let { countText ->
                            {
                                Surface(
                                    shape = RoundedCornerShape(999.dp),
                                    color = MaterialTheme.colorScheme.primaryContainer
                                ) {
                                    Text(
                                        text = countText,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.primary,
                                        fontWeight = FontWeight.Bold,
                                        modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp)
                                    )
                                }
                            }
                        },
                        modifier = Modifier
                            .padding(NavigationDrawerItemDefaults.ItemPadding)
                            .testTag("drawer_item_${item.key}")
                    )
                }
            }
            Spacer(Modifier.height(20.dp))
        }
    }
}

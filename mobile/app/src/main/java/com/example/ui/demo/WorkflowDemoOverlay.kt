package com.example.ui.demo

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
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
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.PlayCircle
import androidx.compose.material.icons.rounded.PlaylistPlay
import androidx.compose.material.icons.rounded.SkipNext
import androidx.compose.material.icons.rounded.SkipPrevious
import androidx.compose.material.icons.rounded.Speed
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.components.AuditCard
import com.example.ui.components.CodePill
import com.example.ui.components.ExpandableSearchFilterSortBar
import com.example.ui.components.FilterGroupSpec
import com.example.ui.components.PastelStatCard
import com.example.ui.components.PastelTone
import com.example.ui.components.isDarkSurface
import com.example.ui.theme.AuditStatusColors
import com.example.ui.theme.MonoCodeStyle
import com.example.ui.theme.Thistle600
import com.example.ui.theme.Thistle800
import com.example.ui.theme.Thistle900

private val DEMO_SPEEDS = listOf(
    0.5f to "0.5×",
    1.0f to "1×",
    1.5f to "1.5×",
    2.0f to "2×",
    4.0f to "4×"
)

/**
 * Floating live Demo Mode HUD + Control Dock rendered above the live app screens
 * while any Workflow Demo is running. Mirrors WorkflowDemo.jsx with speed presets,
 * Pause/Resume, Prev/Next step controls, live progress bar, and Stop/Close button.
 */
@Composable
fun WorkflowDemoOverlay(
    state: ActiveDemoState,
    onTogglePause: () -> Unit,
    onSetSpeed: (Float) -> Unit,
    onStepPrev: () -> Unit,
    onStepNext: () -> Unit,
    onStop: () -> Unit
) {
    if (!state.isActive) return

    val infinite = rememberInfiniteTransition(label = "live_demo_dot")
    val dotAlpha by infinite.animateFloat(
        initialValue = 0.35f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(600), RepeatMode.Reverse),
        label = "dot_alpha"
    )

    val progressFraction = if (state.isComplete) 1f
    else if (state.totalStepsInFlow > 0) ((state.currentStepIndex + 1).toFloat() / state.totalStepsInFlow.toFloat()).coerceIn(0f, 1f)
    else 0f

    Box(modifier = Modifier.fillMaxSize()) {
        // Subtle Top Live Demo Indicator Pill
        Surface(
            shape = RoundedCornerShape(999.dp),
            color = Thistle900.copy(alpha = 0.94f),
            border = BorderStroke(1.2.dp, AuditStatusColors.OfflineAccent.copy(alpha = 0.85f)),
            shadowElevation = 10.dp,
            modifier = Modifier
                .align(Alignment.TopCenter)
                .statusBarsPadding()
                .padding(top = 6.dp)
                .testTag("demo_top_status_pill")
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(7.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(8.dp)
                        .clip(CircleShape)
                        .background(
                            when {
                                state.isComplete -> AuditStatusColors.Success
                                state.isPaused -> AuditStatusColors.Warning
                                else -> AuditStatusColors.OfflineAccent.copy(alpha = dotAlpha)
                            }
                        )
                )
                Text(
                    text = when {
                        state.isComplete -> "DEMO COMPLETE"
                        state.isPaused -> "DEMO PAUSED"
                        else -> "LIVE DEMO · ${state.actorRole.uppercase()}"
                    },
                    style = MaterialTheme.typography.labelSmall,
                    color = Color.White,
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 0.6.sp
                )
            }
        }

        // Bottom Floating Demo Control Bar
        AnimatedVisibility(
            visible = state.isActive,
            enter = slideInVertically { it } + fadeIn(),
            exit = slideOutVertically { it } + fadeOut(),
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .navigationBarsPadding()
                .padding(horizontal = 12.dp, vertical = 10.dp)
        ) {
            Surface(
                shape = RoundedCornerShape(22.dp),
                color = Thistle900.copy(alpha = 0.97f),
                border = BorderStroke(1.2.dp, Color(0xFF6B4C86)),
                shadowElevation = 18.dp,
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("workflow_demo_control_bar")
            ) {
                Column(
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                    verticalArrangement = Arrangement.spacedBy(9.dp)
                ) {
                    // Title + Flow counter + Close button
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = state.currentFlow?.title ?: "Workflow Demonstration",
                                style = MaterialTheme.typography.titleSmall,
                                color = Color.White,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = "${state.completedFlowsCount}/${state.queue.size} workflows · Step ${(state.currentStepIndex + 1).coerceAtMost(state.totalStepsInFlow.coerceAtLeast(1))}/${state.totalStepsInFlow}",
                                style = MaterialTheme.typography.labelSmall,
                                color = Color(0xFFD6C2E8)
                            )
                        }
                        Surface(
                            onClick = onStop,
                            shape = RoundedCornerShape(10.dp),
                            color = AuditStatusColors.Danger.copy(alpha = 0.24f),
                            border = BorderStroke(1.dp, AuditStatusColors.Danger.copy(alpha = 0.55f)),
                            modifier = Modifier.testTag("demo_stop_btn")
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                Icon(Icons.Rounded.Close, contentDescription = "Stop demo", tint = Color(0xFFFFB3C0), modifier = Modifier.size(15.dp))
                                Text(
                                    text = if (state.isComplete) "Close" else "Stop",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = Color.White,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                    }

                    // Live Step Narration Box
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = Color.White.copy(alpha = 0.09f),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Icon(
                                imageVector = if (state.isComplete) Icons.Rounded.CheckCircle else Icons.Rounded.PlayCircle,
                                contentDescription = null,
                                tint = if (state.isComplete) AuditStatusColors.SuccessOnDark else AuditStatusColors.OfflineAccent,
                                modifier = Modifier.size(18.dp)
                            )
                            Text(
                                text = if (state.isComplete) "All selected workflow demonstrations completed!" else state.statusMessage,
                                style = MaterialTheme.typography.bodySmall,
                                color = Color.White,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }

                    // Progress Bar
                    LinearProgressIndicator(
                        progress = { progressFraction },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(5.dp)
                            .clip(RoundedCornerShape(999.dp)),
                        color = if (state.isComplete) AuditStatusColors.SuccessOnDark else AuditStatusColors.OfflineAccent,
                        trackColor = Color.White.copy(alpha = 0.16f)
                    )

                    // Playback Controls + Speed Selector Row
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        // Prev / Pause-Resume / Next
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Surface(
                                onClick = onStepPrev,
                                enabled = !state.isComplete && (state.currentStepIndex > 0 || state.currentFlowIndex > 0),
                                shape = CircleShape,
                                color = Color.White.copy(alpha = 0.12f),
                                modifier = Modifier.size(34.dp).testTag("demo_prev_btn")
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(Icons.Rounded.SkipPrevious, contentDescription = "Previous step", tint = Color.White, modifier = Modifier.size(18.dp))
                                }
                            }

                            if (!state.isComplete) {
                                Surface(
                                    onClick = onTogglePause,
                                    shape = RoundedCornerShape(12.dp),
                                    color = AuditStatusColors.OfflineAccent,
                                    modifier = Modifier.testTag("demo_pause_btn")
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        Icon(
                                            imageVector = if (state.isPaused) Icons.Rounded.PlayArrow else Icons.Rounded.Pause,
                                            contentDescription = if (state.isPaused) "Resume demo" else "Pause demo",
                                            tint = Thistle900,
                                            modifier = Modifier.size(17.dp)
                                        )
                                        Text(
                                            text = if (state.isPaused) "Resume" else "Pause",
                                            style = MaterialTheme.typography.labelMedium,
                                            color = Thistle900,
                                            fontWeight = FontWeight.Bold
                                        )
                                    }
                                }
                            }

                            Surface(
                                onClick = onStepNext,
                                enabled = !state.isComplete,
                                shape = CircleShape,
                                color = Color.White.copy(alpha = 0.12f),
                                modifier = Modifier.size(34.dp).testTag("demo_next_btn")
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(Icons.Rounded.SkipNext, contentDescription = "Next step", tint = Color.White, modifier = Modifier.size(18.dp))
                                }
                            }
                        }

                        // Speed Presets (0.5x, 1x, 1.5x, 2x, 4x)
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            DEMO_SPEEDS.forEach { (value, label) ->
                                val active = state.speed == value
                                Surface(
                                    onClick = { onSetSpeed(value) },
                                    shape = RoundedCornerShape(8.dp),
                                    color = if (active) Color.White else Color.White.copy(alpha = 0.10f),
                                    modifier = Modifier.testTag("demo_speed_$label")
                                ) {
                                    Text(
                                        text = label,
                                        style = MonoCodeStyle.copy(fontSize = 10.sp, fontWeight = FontWeight.Bold),
                                        color = if (active) Thistle900 else Color(0xFFE4D6EE),
                                        modifier = Modifier.padding(horizontal = 6.dp, vertical = 5.dp)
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

/**
 * Dedicated Workflow Demos Launcher screen accessible from Home Quick Modules & Navigation Drawer.
 * Lists all 17 interactive end-to-end workflows with individual Play buttons plus "Demo All Workflows".
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun WorkflowDemosHubScreen(
    onLaunchSingleDemo: (String) -> Unit,
    onLaunchAllDemos: () -> Unit,
    onBack: () -> Unit
) {
    BackHandler(onBack = onBack)
    val dark = isDarkSurface()
    var query by rememberSaveable { mutableStateOf("") }
    var roleFilter by rememberSaveable { mutableStateOf("All") }

    val workflows = WorkflowDemoCatalog.allWorkflows
    val filtered = remember(workflows, query, roleFilter) {
        workflows.filter { wf ->
            val matchesRole = roleFilter == "All" || wf.roles.any { it.contains(roleFilter, true) }
            val matchesQ = query.isBlank() ||
                wf.title.contains(query, true) ||
                wf.intro.contains(query, true) ||
                wf.id.contains(query, true)
            matchesRole && matchesQ
        }
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            Surface(color = MaterialTheme.colorScheme.surface, shadowElevation = 4.dp) {
                TopAppBar(
                    navigationIcon = {
                        IconButton(onClick = onBack, modifier = Modifier.testTag("demos_back_btn")) {
                            Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back")
                        }
                    },
                    title = {
                        Column {
                            Text("Interactive Workflow Demos", style = MaterialTheme.typography.titleLarge)
                            Text(
                                "${workflows.size} live walkthroughs · auto role switch, highlighting & speed controls",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface)
                )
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
            // Hero Banner with "Demo All Workflows" button
            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(20.dp))
                        .background(
                            Brush.linearGradient(
                                if (dark) listOf(Thistle800, Thistle900)
                                else listOf(Thistle600, Thistle800)
                            )
                        )
                        .padding(16.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Surface(shape = RoundedCornerShape(12.dp), color = Color.White.copy(alpha = 0.18f)) {
                                Box(modifier = Modifier.size(40.dp), contentAlignment = Alignment.Center) {
                                    Icon(Icons.Rounded.PlaylistPlay, contentDescription = null, tint = Color.White, modifier = Modifier.size(24.dp))
                                }
                            }
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    "Live Automated Walkthroughs",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = Color.White,
                                    fontWeight = FontWeight.Bold
                                )
                                Text(
                                    "Runs directly on the real app — signs into each role, highlights buttons & tabs, and performs live actions.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = Color(0xFFE5D7F0)
                                )
                            }
                        }
                        Button(
                            onClick = onLaunchAllDemos,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = AuditStatusColors.OfflineAccent,
                                contentColor = Thistle900
                            ),
                            shape = RoundedCornerShape(13.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(46.dp)
                                .testTag("demo_all_workflows_btn")
                        ) {
                            Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(20.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Demo All ${workflows.size} Workflows", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }

            // 3 Pastel Stats
            item {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    PastelStatCard("Workflows", "${workflows.size}", Icons.Rounded.PlayCircle, PastelTone.Lavender, Modifier.weight(1f))
                    PastelStatCard("Total Steps", "${workflows.sumOf { it.steps.size }}", Icons.Rounded.PlaylistPlay, PastelTone.Sky, Modifier.weight(1f))
                    PastelStatCard("Speeds", "0.5–4×", Icons.Rounded.Speed, PastelTone.Apricot, Modifier.weight(1f))
                }
            }

            item {
                ExpandableSearchFilterSortBar(
                    summaryText = "${filtered.size} of ${workflows.size} workflow demos",
                    searchQuery = query,
                    onSearchChange = { query = it },
                    searchPlaceholder = "Search workflow title, role, feature…",
                    filterGroups = listOf(
                        FilterGroupSpec(
                            label = "Role",
                            options = listOf("All", "Admin", "Director", "CAO", "Senior", "Coordinator"),
                            selected = roleFilter,
                            onSelect = { roleFilter = it }
                        )
                    ),
                    onResetAll = { query = ""; roleFilter = "All" },
                    testTagPrefix = "workflow_demos"
                )
            }

            items(filtered, key = { it.id }) { wf ->
                val set = wf.tone.colors
                val iconBg = if (dark) set.iconBgDark else set.iconBgLight
                val ink = if (dark) set.inkDark else set.inkLight

                AuditCard(
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("demo_card_${wf.id}"),
                    shape = RoundedCornerShape(18.dp),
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
                                Text(
                                    text = wf.title,
                                    style = MaterialTheme.typography.titleSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = MaterialTheme.colorScheme.onSurface
                                )
                            }
                            CodePill("${wf.steps.size} steps")
                        }

                        Text(
                            text = wf.intro,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                wf.roles.take(3).forEach { r ->
                                    Surface(
                                        shape = RoundedCornerShape(999.dp),
                                        color = iconBg
                                    ) {
                                        Text(
                                            text = r,
                                            style = MaterialTheme.typography.labelSmall,
                                            color = ink,
                                            fontWeight = FontWeight.SemiBold,
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                        )
                                    }
                                }
                            }
                            Button(
                                onClick = { onLaunchSingleDemo(wf.id) },
                                shape = RoundedCornerShape(11.dp),
                                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp),
                                modifier = Modifier.testTag("launch_demo_${wf.id}")
                            ) {
                                Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Run Demo", style = MaterialTheme.typography.labelMedium)
                            }
                        }
                    }
                }
            }
        }
    }
}

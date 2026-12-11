package com.example.ui.components

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.theme.AuditPastelPalette
import com.example.ui.theme.AuditStatusColors
import com.example.ui.theme.MonoMetricStyle
import com.example.ui.theme.PastelColorSet
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.launch

/**
 * Global CompositionLocal providing the currently highlighted UI element key
 * during an active live Workflow Demo. Any element decorated with
 * `Modifier.demoHighlight("key")` pulses with a vivid amber spotlight ring.
 */
val LocalDemoHighlightTarget = compositionLocalOf<String?> { null }

/**
 * Global CompositionLocal allowing the Workflow Demo engine to programmatically
 * switch the active tab index on a specific screen (Pair<screenKey, tabIndex>).
 */
val LocalDemoTabCommand = compositionLocalOf<Pair<String, Int>?> { null }

fun Modifier.demoHighlight(
    targetKey: String,
    shape: Shape = RoundedCornerShape(14.dp)
): Modifier = composed {
    val activeKey = LocalDemoHighlightTarget.current
    if (activeKey != targetKey) return@composed this

    val infinite = rememberInfiniteTransition(label = "demo_highlight_$targetKey")
    val pulse by infinite.animateFloat(
        initialValue = 0.45f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 520),
            repeatMode = RepeatMode.Reverse
        ),
        label = "demo_pulse"
    )
    val amber = AuditStatusColors.OfflineAccent
    this
        .drawBehind {
            val strokePx = 4.dp.toPx()
            drawRoundRect(
                color = amber.copy(alpha = 0.22f * pulse),
                cornerRadius = CornerRadius(16.dp.toPx(), 16.dp.toPx())
            )
            drawRoundRect(
                color = amber.copy(alpha = 0.55f + 0.45f * pulse),
                cornerRadius = CornerRadius(14.dp.toPx(), 14.dp.toPx()),
                style = Stroke(width = strokePx)
            )
        }
        .border(
            width = 2.5.dp,
            color = amber.copy(alpha = 0.7f + 0.3f * pulse),
            shape = shape
        )
}

enum class PastelTone(val colors: PastelColorSet) {
    Lavender(AuditPastelPalette.Lavender),
    Sky(AuditPastelPalette.Sky),
    Apricot(AuditPastelPalette.Apricot),
    Rose(AuditPastelPalette.Rose),
    Mint(AuditPastelPalette.Mint),
    Periwinkle(AuditPastelPalette.Periwinkle)
}

/**
 * Compact pastel stat card engineered for non-scrolling 2-column and 3-column mobile grids.
 * Displays icon badge, bold tabular value, label, and optional micro-badge cleanly without clipping.
 */
@Composable
fun PastelStatCard(
    label: String,
    value: String,
    icon: ImageVector,
    tone: PastelTone,
    modifier: Modifier = Modifier,
    subtitle: String? = null,
    selected: Boolean = false,
    onClick: (() -> Unit)? = null,
    testTag: String? = null
) {
    val dark = isDarkSurface()
    val set = tone.colors
    val container = if (dark) set.containerDark else set.containerLight
    val iconBg = if (dark) set.iconBgDark else set.iconBgLight
    val border = if (selected) (if (dark) set.inkDark else set.inkLight)
    else (if (dark) set.borderDark else set.borderLight)
    val ink = if (dark) set.inkDark else set.inkLight
    val shape = RoundedCornerShape(16.dp)

    val baseMod = modifier
        .let { if (testTag != null) it.testTag(testTag) else it }
        .auditCardShadow(
            elevation = if (selected) 8.dp else 5.dp,
            shape = shape,
            shadowTint = if (dark) Color.Black else ink.copy(alpha = 0.55f)
        )

    val cardContent: @Composable () -> Unit = {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(
                    Brush.verticalGradient(
                        listOf(
                            container,
                            if (dark) container.copy(alpha = 0.85f) else Color.White.copy(alpha = 0.55f)
                        )
                    )
                )
                .padding(horizontal = 11.dp, vertical = 11.dp),
            verticalArrangement = Arrangement.spacedBy(7.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    modifier = Modifier
                        .size(30.dp)
                        .clip(RoundedCornerShape(9.dp))
                        .background(iconBg),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        tint = ink,
                        modifier = Modifier.size(17.dp)
                    )
                }
                Text(
                    text = value,
                    style = MonoMetricStyle.copy(fontSize = 19.sp, fontWeight = FontWeight.ExtraBold),
                    color = ink,
                    maxLines = 1
                )
            }
            Column(verticalArrangement = Arrangement.spacedBy(1.dp)) {
                Text(
                    text = label,
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = MaterialTheme.colorScheme.onSurface,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                if (!subtitle.isNullOrBlank()) {
                    Text(
                        text = subtitle,
                        style = MaterialTheme.typography.labelSmall,
                        color = ink.copy(alpha = 0.88f),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
        }
    }

    if (onClick != null) {
        Surface(
            onClick = onClick,
            modifier = baseMod,
            shape = shape,
            color = container,
            border = BorderStroke(if (selected) 1.8.dp else 1.dp, border),
            tonalElevation = 0.dp,
            content = cardContent
        )
    } else {
        Surface(
            modifier = baseMod,
            shape = shape,
            color = container,
            border = BorderStroke(1.dp, border),
            tonalElevation = 0.dp,
            content = cardContent
        )
    }
}

/**
 * Larger 2-column feature pastel stat card for the Home Dashboard top row,
 * combining pastel icon pill, circular gauge or badge pill, tabular metric, and crisp subtitle.
 */
@Composable
fun PastelFeatureStatCard(
    title: String,
    value: String,
    subtitle: String,
    badgeLabel: String,
    icon: ImageVector,
    tone: PastelTone,
    modifier: Modifier = Modifier,
    ringProgress: Float? = null,
    ringLabel: String? = null,
    onClick: () -> Unit,
    testTag: String? = null
) {
    val dark = isDarkSurface()
    val set = tone.colors
    val container = if (dark) set.containerDark else set.containerLight
    val iconBg = if (dark) set.iconBgDark else set.iconBgLight
    val border = if (dark) set.borderDark else set.borderLight
    val ink = if (dark) set.inkDark else set.inkLight
    val shape = RoundedCornerShape(18.dp)

    Surface(
        onClick = onClick,
        modifier = modifier
            .let { if (testTag != null) it.testTag(testTag) else it }
            .auditCardShadow(
                elevation = 7.dp,
                shape = shape,
                shadowTint = if (dark) Color.Black else ink.copy(alpha = 0.5f)
            ),
        shape = shape,
        color = container,
        border = BorderStroke(1.dp, border),
        tonalElevation = 0.dp
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(
                    Brush.linearGradient(
                        listOf(
                            container,
                            if (dark) container.copy(alpha = 0.88f) else Color.White.copy(alpha = 0.6f)
                        )
                    )
                )
                .padding(13.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    modifier = Modifier
                        .size(34.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(iconBg),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        tint = ink,
                        modifier = Modifier.size(19.dp)
                    )
                }
                if (ringProgress != null) {
                    CircularGaugeRing(
                        progress = ringProgress,
                        color = ink,
                        centerText = ringLabel ?: "${(ringProgress * 100).toInt()}%",
                        size = 40.dp,
                        strokeWidth = 4.dp
                    )
                } else {
                    Surface(
                        shape = RoundedCornerShape(999.dp),
                        color = iconBg
                    ) {
                        Text(
                            text = badgeLabel,
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Bold,
                            color = ink,
                            maxLines = 1,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                        )
                    }
                }
            }

            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(
                    text = value,
                    style = MonoMetricStyle.copy(fontSize = 23.sp, fontWeight = FontWeight.ExtraBold),
                    color = ink,
                    maxLines = 1
                )
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.onSurface,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}

/**
 * Bidirectional swipe-enabled tab pager. Renders a [HorizontalPager] synced cleanly
 * with [ModuleTopTabs] so users can either tap any top tab OR swipe left/right anywhere
 * on the screen to switch tabs smoothly. Also honours live Workflow Demo tab commands.
 */
@Composable
fun SwipeableTabContent(
    tabCount: Int,
    selectedIndex: Int,
    onSelectIndex: (Int) -> Unit,
    modifier: Modifier = Modifier,
    screenKey: String? = null,
    content: @Composable (pageIndex: Int) -> Unit
) {
    val safeCount = tabCount.coerceAtLeast(1)
    val safeIndex = selectedIndex.coerceIn(0, safeCount - 1)
    val pagerState = rememberPagerState(initialPage = safeIndex, pageCount = { safeCount })
    val scope = rememberCoroutineScope()
    val demoTabCmd = LocalDemoTabCommand.current

    // Sync external tab clicks (ModuleTopTabs) -> HorizontalPager
    LaunchedEffect(safeIndex) {
        if (pagerState.currentPage != safeIndex) {
            pagerState.animateScrollToPage(safeIndex)
        }
    }

    // Sync live Workflow Demo tab commands -> both state and pager
    LaunchedEffect(demoTabCmd, screenKey) {
        if (screenKey != null && demoTabCmd != null && demoTabCmd.first == screenKey) {
            val target = demoTabCmd.second.coerceIn(0, safeCount - 1)
            if (selectedIndex != target) onSelectIndex(target)
            if (pagerState.currentPage != target) {
                scope.launch { pagerState.animateScrollToPage(target) }
            }
        }
    }

    // Sync horizontal user swipes -> selectedIndex
    LaunchedEffect(pagerState) {
        snapshotFlow { pagerState.settledPage }
            .distinctUntilChanged()
            .collect { page ->
                if (page != selectedIndex && page in 0 until safeCount) {
                    onSelectIndex(page)
                }
            }
    }

    HorizontalPager(
        state = pagerState,
        modifier = modifier.fillMaxSize(),
        beyondViewportPageCount = 1,
        verticalAlignment = Alignment.Top
    ) { page ->
        Box(modifier = Modifier.fillMaxSize()) {
            content(page)
        }
    }
}

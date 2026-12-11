package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Sort
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.CloudDone
import androidx.compose.material.icons.rounded.CloudOff
import androidx.compose.material.icons.rounded.FilterAltOff
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Sync
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material.icons.rounded.WifiOff
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.ScrollableTabRow
import androidx.compose.material3.SelectableChipColors
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRowDefaults
import androidx.compose.material3.TabRowDefaults.tabIndicatorOffset
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextFieldColors
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.theme.AuditStatusColors
import com.example.ui.theme.MonoCodeStyle
import com.example.ui.theme.MonoMetricStyle
import com.example.ui.theme.ShadowTintLight
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

object FormatUtils {
    fun formatBytes(bytes: Long): String {
        if (bytes < 1024L) return "$bytes B"
        val kb = bytes / 1024.0
        if (kb < 1024.0) return String.format(Locale.getDefault(), "%.1f KB", kb)
        val mb = kb / 1024.0
        return String.format(Locale.getDefault(), "%.2f MB", mb)
    }

    fun formatAmountLakh(amountLakh: Double): String {
        if (amountLakh <= 0.0) return "Non-monetary"
        return if (amountLakh >= 100.0) {
            String.format(Locale.getDefault(), "₹%.2f Cr", amountLakh / 100.0)
        } else {
            String.format(Locale.getDefault(), "₹%.2f L", amountLakh)
        }
    }

    fun formatTimestamp(millis: Long): String {
        val diffSec = (System.currentTimeMillis() - millis) / 1000L
        return when {
            diffSec < 45 -> "Just now"
            diffSec < 3600 -> "${diffSec / 60}m ago"
            else -> SimpleDateFormat("dd MMM · HH:mm", Locale.getDefault()).format(Date(millis))
        }
    }

    fun initials(name: String): String {
        val parts = name.trim().split(" ").filter { it.isNotBlank() && !it.endsWith(".") }
        return when {
            parts.size >= 2 -> "${parts.first().first()}${parts.last().first()}".uppercase()
            parts.isNotEmpty() -> parts.first().take(2).uppercase()
            else -> "AU"
        }
    }
}

@Composable
fun isDarkSurface(): Boolean = MaterialTheme.colorScheme.background.luminance() < 0.5f

@Composable
fun Modifier.auditCardShadow(
    elevation: Dp = 6.dp,
    shape: Shape = RoundedCornerShape(16.dp),
    shadowTint: Color? = null
): Modifier {
    val dark = isDarkSurface()
    val tint = shadowTint ?: if (dark) Color.Black else ShadowTintLight
    val effectiveElevation = if (dark) (elevation * 0.7f) else elevation
    return this.shadow(
        elevation = effectiveElevation,
        shape = shape,
        clip = false,
        ambientColor = tint.copy(alpha = if (dark) 0.75f else 0.34f),
        spotColor = tint.copy(alpha = if (dark) 0.9f else 0.42f)
    )
}

@Composable
fun AuditCard(
    modifier: Modifier = Modifier,
    shape: Shape = RoundedCornerShape(16.dp),
    elevation: Dp = 6.dp,
    containerColor: Color = MaterialTheme.colorScheme.surface,
    borderColor: Color = MaterialTheme.colorScheme.outline,
    shadowTint: Color? = null,
    onClick: (() -> Unit)? = null,
    content: @Composable () -> Unit
) {
    val shadowedModifier = modifier.auditCardShadow(
        elevation = elevation,
        shape = shape,
        shadowTint = shadowTint
    )
    if (onClick != null) {
        Surface(
            onClick = onClick,
            modifier = shadowedModifier,
            shape = shape,
            color = containerColor,
            border = BorderStroke(1.dp, borderColor),
            tonalElevation = 0.dp,
            shadowElevation = 0.dp,
            content = content
        )
    } else {
        Surface(
            modifier = shadowedModifier,
            shape = shape,
            color = containerColor,
            border = BorderStroke(1.dp, borderColor),
            tonalElevation = 0.dp,
            shadowElevation = 0.dp,
            content = content
        )
    }
}

@Composable
fun auditSearchFieldColors(): TextFieldColors = OutlinedTextFieldDefaults.colors(
    focusedContainerColor = MaterialTheme.colorScheme.surface,
    unfocusedContainerColor = MaterialTheme.colorScheme.surface,
    disabledContainerColor = MaterialTheme.colorScheme.surfaceVariant,
    focusedBorderColor = MaterialTheme.colorScheme.primary,
    unfocusedBorderColor = MaterialTheme.colorScheme.outline
)

@Composable
fun auditFilterChipColors(): SelectableChipColors = FilterChipDefaults.filterChipColors(
    containerColor = MaterialTheme.colorScheme.surface,
    labelColor = MaterialTheme.colorScheme.onSurfaceVariant,
    iconColor = MaterialTheme.colorScheme.onSurfaceVariant,
    selectedContainerColor = MaterialTheme.colorScheme.primaryContainer,
    selectedLabelColor = MaterialTheme.colorScheme.onPrimaryContainer,
    selectedLeadingIconColor = MaterialTheme.colorScheme.primary
)

@Composable
fun statusColorsFor(label: String): Pair<Color, Color> {
    val dark = isDarkSurface()
    return when (label) {
        "Critical", "Non-Compliant", "Escalated", "Failed", "Returned", "Serious Irregularities" ->
            if (dark) AuditStatusColors.DangerOnDark to AuditStatusColors.DangerSoftDark
            else AuditStatusColors.DangerDark to AuditStatusColors.DangerSoft
        "High", "Under Review", "In Review", "Partially Compliant", "Action Planned",
        "PENDING", "Queued", "Pending review", "Submitted", "Agenda Circulated" ->
            if (dark) AuditStatusColors.WarningOnDark to AuditStatusColors.WarningSoftDark
            else AuditStatusColors.WarningDark to AuditStatusColors.WarningSoft
        "Completed", "Resolved", "Compliant", "Approved", "Final", "Current",
        "Offline Ready", "SYNCED", "Active", "Accepted", "Success", "Minutes Confirmed" ->
            if (dark) AuditStatusColors.SuccessOnDark to AuditStatusColors.SuccessSoftDark
            else AuditStatusColors.SuccessDark to AuditStatusColors.SuccessSoft
        "In Progress", "Scheduled", "IT", "Performance", "Ordinary" ->
            if (dark) AuditStatusColors.InfoOnDark to AuditStatusColors.InfoSoftDark
            else AuditStatusColors.Info to AuditStatusColors.InfoSoft
        "Forensic", "Fraud", "PDF", "Rejected - false positive" ->
            if (dark) AuditStatusColors.RoseOnDark to AuditStatusColors.RoseSoftDark
            else AuditStatusColors.Rose to AuditStatusColors.RoseSoft
        else ->
            if (dark) AuditStatusColors.PurpleOnDark to AuditStatusColors.PurpleSoftDark
            else AuditStatusColors.Purple to AuditStatusColors.PurpleSoft
    }
}

@Composable
fun StatusBadge(
    label: String,
    modifier: Modifier = Modifier,
    showDot: Boolean = false
) {
    val (fg, bg) = statusColorsFor(label)
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(999.dp),
        color = bg,
        border = BorderStroke(0.75.dp, fg.copy(alpha = 0.25f))
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(5.dp)
        ) {
            if (showDot) {
                Box(
                    modifier = Modifier
                        .size(6.dp)
                        .clip(CircleShape)
                        .background(fg)
                )
            }
            Text(
                text = label,
                style = MaterialTheme.typography.labelMedium,
                color = fg,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

@Composable
fun SyncStatusPill(
    isOffline: Boolean,
    isSyncing: Boolean,
    pendingCount: Int,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val dark = isDarkSurface()
    val (bg, fg, label) = when {
        isSyncing -> Triple(
            if (dark) AuditStatusColors.InfoSoftDark else AuditStatusColors.InfoSoft,
            if (dark) AuditStatusColors.InfoOnDark else AuditStatusColors.Info,
            "Syncing…"
        )
        isOffline && pendingCount > 0 -> Triple(
            if (dark) AuditStatusColors.WarningSoftDark else AuditStatusColors.WarningSoft,
            if (dark) AuditStatusColors.WarningOnDark else AuditStatusColors.WarningDark,
            "Offline · $pendingCount"
        )
        isOffline -> Triple(
            if (dark) AuditStatusColors.WarningSoftDark else AuditStatusColors.WarningSoft,
            if (dark) AuditStatusColors.WarningOnDark else AuditStatusColors.WarningDark,
            "Offline"
        )
        pendingCount > 0 -> Triple(
            if (dark) AuditStatusColors.InfoSoftDark else AuditStatusColors.InfoSoft,
            if (dark) AuditStatusColors.InfoOnDark else AuditStatusColors.Info,
            "Sync $pendingCount"
        )
        else -> Triple(
            if (dark) AuditStatusColors.SuccessSoftDark else AuditStatusColors.SuccessSoft,
            if (dark) AuditStatusColors.SuccessOnDark else AuditStatusColors.SuccessDark,
            "Synced"
        )
    }

    Surface(
        modifier = modifier
            .testTag("sync_status_pill")
            .clip(RoundedCornerShape(999.dp))
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(999.dp),
        color = bg,
        border = BorderStroke(1.dp, fg.copy(alpha = 0.28f))
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            when {
                isSyncing -> CircularProgressIndicator(
                    modifier = Modifier.size(13.dp),
                    strokeWidth = 2.dp,
                    color = fg
                )
                isOffline -> Icon(
                    imageVector = Icons.Rounded.CloudOff,
                    contentDescription = "Offline status",
                    tint = fg,
                    modifier = Modifier.size(14.dp)
                )
                pendingCount > 0 -> Icon(
                    imageVector = Icons.Rounded.Sync,
                    contentDescription = "Sync pending changes",
                    tint = fg,
                    modifier = Modifier.size(14.dp)
                )
                else -> Icon(
                    imageVector = Icons.Rounded.CloudDone,
                    contentDescription = "Synced status",
                    tint = fg,
                    modifier = Modifier.size(14.dp)
                )
            }
            Text(
                text = label,
                style = MaterialTheme.typography.labelMedium,
                color = fg,
                fontWeight = FontWeight.Bold
            )
        }
    }
}

@Composable
fun OfflineModeBanner(
    isOffline: Boolean,
    isManualOffline: Boolean,
    pendingCount: Int,
    onGoOnlineClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    AnimatedVisibility(
        visible = isOffline,
        enter = expandVertically(spring(stiffness = Spring.StiffnessMediumLow)) + fadeIn(),
        exit = shrinkVertically() + fadeOut(),
        modifier = modifier
    ) {
        Surface(
            color = AuditStatusColors.OfflineSurface,
            contentColor = Color.White,
            modifier = Modifier.fillMaxWidth()
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Icon(
                    imageVector = Icons.Rounded.WifiOff,
                    contentDescription = "Offline mode active",
                    tint = AuditStatusColors.OfflineAccent,
                    modifier = Modifier.size(18.dp)
                )
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = if (pendingCount > 0) "Offline · $pendingCount change(s) queued for sync"
                        else "Offline Mode · All workspace records cached",
                        style = MaterialTheme.typography.labelLarge,
                        color = Color.White
                    )
                    Text(
                        text = "Downloaded docs open offline; new edits sync automatically.",
                        style = MaterialTheme.typography.bodySmall,
                        color = Color(0xFFD3C3DE),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                if (isManualOffline) {
                    TextButton(
                        onClick = onGoOnlineClick,
                        modifier = Modifier.testTag("banner_go_online_btn")
                    ) {
                        Text(
                            text = "Go Online",
                            color = AuditStatusColors.OfflineAccent,
                            fontWeight = FontWeight.Bold,
                            style = MaterialTheme.typography.labelLarge
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun KpiMetricCard(
    title: String,
    value: String,
    subtitle: String,
    icon: ImageVector,
    accentColor: Color,
    accentSoft: Color,
    onClick: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    AuditCard(
        modifier = modifier,
        shape = RoundedCornerShape(16.dp),
        elevation = 6.dp,
        onClick = onClick
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(30.dp)
                        .clip(RoundedCornerShape(9.dp))
                        .background(accentSoft),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = icon,
                        contentDescription = title,
                        tint = accentColor,
                        modifier = Modifier.size(17.dp)
                    )
                }
                Text(
                    text = title,
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
            Spacer(Modifier.height(10.dp))
            Text(
                text = value,
                style = MonoMetricStyle,
                color = MaterialTheme.colorScheme.onSurface
            )
            Spacer(Modifier.height(2.dp))
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

@Composable
fun AuditProgressBar(
    progressPercent: Int,
    color: Color = MaterialTheme.colorScheme.primary,
    modifier: Modifier = Modifier
) {
    val animated by animateFloatAsState(
        targetValue = (progressPercent.coerceIn(0, 100)) / 100f,
        animationSpec = spring(stiffness = Spring.StiffnessLow),
        label = "audit_progress"
    )
    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(7.dp)
            .clip(RoundedCornerShape(999.dp))
            .background(MaterialTheme.colorScheme.surfaceVariant)
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth(animated)
                .height(7.dp)
                .clip(RoundedCornerShape(999.dp))
                .background(color)
        )
    }
}

@Composable
fun UserAvatar(
    name: String,
    colorHex: Long,
    sizeDp: Int = 36,
    modifier: Modifier = Modifier
) {
    Box(
        modifier = modifier
            .size(sizeDp.dp)
            .clip(CircleShape)
            .background(Color(colorHex))
            .border(1.5.dp, Color.White.copy(alpha = 0.7f), CircleShape),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = FormatUtils.initials(name),
            color = Color.White,
            fontWeight = FontWeight.Bold,
            fontSize = (sizeDp * 0.34f).sp
        )
    }
}

@Composable
fun SectionHeader(
    title: String,
    actionLabel: String? = null,
    onActionClick: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    Row(
        modifier = modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(
            text = title,
            style = MaterialTheme.typography.titleMedium,
            color = MaterialTheme.colorScheme.onBackground
        )
        if (actionLabel != null && onActionClick != null) {
            TextButton(onClick = onActionClick) {
                Text(
                    text = actionLabel,
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.primary
                )
            }
        }
    }
}

@Composable
fun EmptyStateCard(
    icon: ImageVector,
    title: String,
    subtitle: String,
    actionLabel: String? = null,
    onActionClick: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    AuditCard(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        elevation = 5.dp
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Box(
                modifier = Modifier
                    .size(52.dp)
                    .clip(CircleShape)
                    .background(MaterialTheme.colorScheme.primaryContainer),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = title,
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(26.dp)
                )
            }
            Spacer(Modifier.height(12.dp))
            Text(
                text = title,
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            if (actionLabel != null && onActionClick != null) {
                Spacer(Modifier.height(12.dp))
                TextButton(onClick = onActionClick) {
                    Text(actionLabel, fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@Composable
fun CodePill(code: String, modifier: Modifier = Modifier) {
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(6.dp),
        color = MaterialTheme.colorScheme.primaryContainer
    ) {
        Text(
            text = code,
            style = MonoCodeStyle,
            color = MaterialTheme.colorScheme.onPrimaryContainer,
            modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp)
        )
    }
}

@Composable
fun CircularGaugeRing(
    progress: Float,
    color: Color,
    centerText: String,
    size: Dp = 54.dp,
    strokeWidth: Dp = 6.dp,
    modifier: Modifier = Modifier
) {
    val animated by animateFloatAsState(
        targetValue = progress.coerceIn(0f, 1f),
        animationSpec = spring(stiffness = Spring.StiffnessLow),
        label = "gauge_ring"
    )
    val trackColor = color.copy(alpha = if (isDarkSurface()) 0.22f else 0.14f)
    Box(
        modifier = modifier.size(size),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.size(size)) {
            val strokePx = strokeWidth.toPx()
            val inset = strokePx / 2f
            val arcSize = Size(this.size.width - strokePx, this.size.height - strokePx)
            drawArc(
                color = trackColor,
                startAngle = 0f,
                sweepAngle = 360f,
                useCenter = false,
                topLeft = Offset(inset, inset),
                size = arcSize,
                style = Stroke(width = strokePx, cap = StrokeCap.Round)
            )
            drawArc(
                color = color,
                startAngle = -90f,
                sweepAngle = 360f * animated,
                useCenter = false,
                topLeft = Offset(inset, inset),
                size = arcSize,
                style = Stroke(width = strokePx, cap = StrokeCap.Round)
            )
        }
        Text(
            text = centerText,
            style = MonoCodeStyle.copy(fontSize = 11.sp, fontWeight = FontWeight.Bold),
            color = MaterialTheme.colorScheme.onSurface
        )
    }
}

@Composable
fun MiniSparklineBars(
    values: List<Float>,
    color: Color,
    modifier: Modifier = Modifier
) {
    val maxVal = (values.maxOrNull() ?: 1f).coerceAtLeast(1f)
    Canvas(modifier = modifier.size(width = 58.dp, height = 34.dp)) {
        val count = values.size.coerceAtLeast(1)
        val gap = 4.dp.toPx()
        val barWidth = ((size.width - gap * (count - 1)) / count).coerceAtLeast(4f)
        values.forEachIndexed { index, v ->
            val ratio = (v / maxVal).coerceIn(0.18f, 1f)
            val barH = size.height * ratio
            val x = index * (barWidth + gap)
            val alpha = if (index == values.lastIndex) 1f else 0.42f + (index * 0.1f).coerceAtMost(0.4f)
            drawRoundRect(
                color = color.copy(alpha = alpha),
                topLeft = Offset(x, size.height - barH),
                size = Size(barWidth, barH),
                cornerRadius = CornerRadius(barWidth / 2f, barWidth / 2f)
            )
        }
    }
}

@Composable
fun SpotlightKpiCard(
    title: String,
    value: String,
    subtitle: String,
    badgeLabel: String,
    icon: ImageVector,
    accentColor: Color,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    ringProgress: Float? = null,
    ringLabel: String? = null,
    sparkline: List<Float>? = null
) {
    val dark = isDarkSurface()
    val softWash = accentColor.copy(alpha = if (dark) 0.16f else 0.08f)
    AuditCard(
        modifier = modifier.width(186.dp),
        shape = RoundedCornerShape(20.dp),
        elevation = 8.dp,
        borderColor = accentColor.copy(alpha = if (dark) 0.38f else 0.28f),
        shadowTint = if (dark) Color.Black else accentColor,
        onClick = onClick
    ) {
        Box(
            modifier = Modifier
                .background(
                    Brush.verticalGradient(
                        listOf(softWash, MaterialTheme.colorScheme.surface)
                    )
                )
        ) {
            Column(modifier = Modifier.padding(14.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = Modifier
                            .size(36.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(accentColor.copy(alpha = if (dark) 0.26f else 0.14f)),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = icon,
                            contentDescription = title,
                            tint = accentColor,
                            modifier = Modifier.size(20.dp)
                        )
                    }
                    when {
                        ringProgress != null -> CircularGaugeRing(
                            progress = ringProgress,
                            color = accentColor,
                            centerText = ringLabel ?: "${(ringProgress * 100).toInt()}%",
                            size = 44.dp,
                            strokeWidth = 5.dp
                        )
                        sparkline != null -> MiniSparklineBars(
                            values = sparkline,
                            color = accentColor
                        )
                    }
                }
                Spacer(Modifier.height(12.dp))
                Text(
                    text = value,
                    style = MonoMetricStyle.copy(fontSize = 23.sp),
                    color = MaterialTheme.colorScheme.onSurface,
                    maxLines = 1
                )
                Spacer(Modifier.height(2.dp))
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.onSurface,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(Modifier.height(6.dp))
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Surface(
                        shape = RoundedCornerShape(6.dp),
                        color = accentColor.copy(alpha = if (dark) 0.24f else 0.12f)
                    ) {
                        Text(
                            text = badgeLabel,
                            style = MaterialTheme.typography.labelSmall,
                            color = accentColor,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                            maxLines = 1
                        )
                    }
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
}

@Composable
fun QuickActionPillCard(
    label: String,
    icon: ImageVector,
    accentColor: Color,
    badgeCount: Int? = null,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val dark = isDarkSurface()
    AuditCard(
        modifier = modifier,
        shape = RoundedCornerShape(14.dp),
        elevation = 5.dp,
        onClick = onClick
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(28.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(accentColor.copy(alpha = if (dark) 0.24f else 0.13f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = label,
                    tint = accentColor,
                    modifier = Modifier.size(16.dp)
                )
            }
            Text(
                text = label,
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.onSurface
            )
            if (badgeCount != null && badgeCount > 0) {
                Box(
                    modifier = Modifier
                        .clip(CircleShape)
                        .background(accentColor)
                        .padding(horizontal = 6.dp, vertical = 1.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = badgeCount.toString(),
                        style = MaterialTheme.typography.labelSmall,
                        color = Color.White,
                        fontWeight = FontWeight.Bold
                    )
                }
            }
        }
    }
}

data class ModuleTabSpec(
    val key: String,
    val label: String,
    val count: Int? = null
)

@Composable
fun ModuleTopTabs(
    tabs: List<ModuleTabSpec>,
    selectedIndex: Int,
    onSelect: (Int) -> Unit,
    modifier: Modifier = Modifier
) {
    val safeIndex = selectedIndex.coerceIn(0, (tabs.size - 1).coerceAtLeast(0))
    Surface(
        modifier = modifier.fillMaxWidth(),
        color = MaterialTheme.colorScheme.surface,
        shadowElevation = 2.dp,
        tonalElevation = 0.dp
    ) {
        Column {
            ScrollableTabRow(
                selectedTabIndex = safeIndex,
                containerColor = MaterialTheme.colorScheme.surface,
                contentColor = MaterialTheme.colorScheme.primary,
                edgePadding = 12.dp,
                divider = {},
                indicator = { tabPositions ->
                    if (safeIndex < tabPositions.size) {
                        TabRowDefaults.SecondaryIndicator(
                            modifier = Modifier.tabIndicatorOffset(tabPositions[safeIndex]),
                            height = 3.dp,
                            color = MaterialTheme.colorScheme.primary
                        )
                    }
                }
            ) {
                tabs.forEachIndexed { index, spec ->
                    val selected = index == safeIndex
                    Tab(
                        selected = selected,
                        onClick = { onSelect(index) },
                        modifier = Modifier
                            .testTag("top_tab_${spec.key}")
                            .demoHighlight("tab:${spec.key}", RoundedCornerShape(10.dp)),
                        text = {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Text(
                                    text = spec.label,
                                    style = MaterialTheme.typography.labelLarge,
                                    fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                    color = if (selected) MaterialTheme.colorScheme.primary
                                    else MaterialTheme.colorScheme.onSurfaceVariant,
                                    maxLines = 1
                                )
                                if (spec.count != null) {
                                    Surface(
                                        shape = RoundedCornerShape(999.dp),
                                        color = if (selected) MaterialTheme.colorScheme.primaryContainer
                                        else MaterialTheme.colorScheme.surfaceVariant
                                    ) {
                                        Text(
                                            text = spec.count.toString(),
                                            style = MaterialTheme.typography.labelSmall,
                                            fontWeight = FontWeight.Bold,
                                            color = if (selected) MaterialTheme.colorScheme.onPrimaryContainer
                                            else MaterialTheme.colorScheme.onSurfaceVariant,
                                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 1.dp)
                                        )
                                    }
                                }
                            }
                        }
                    )
                }
            }
            HorizontalDivider(
                thickness = 1.dp,
                color = MaterialTheme.colorScheme.outline.copy(alpha = 0.7f)
            )
        }
    }
}

data class FilterGroupSpec(
    val label: String,
    val options: List<String>,
    val selected: String,
    val onSelect: (String) -> Unit
)

@Composable
fun ExpandableSearchFilterSortBar(
    summaryText: String,
    searchQuery: String,
    onSearchChange: (String) -> Unit,
    searchPlaceholder: String = "Search…",
    filterGroups: List<FilterGroupSpec> = emptyList(),
    sortOptions: List<String> = emptyList(),
    selectedSort: String = "",
    defaultSort: String = sortOptions.firstOrNull().orEmpty(),
    onSortSelect: ((String) -> Unit)? = null,
    onResetAll: () -> Unit,
    modifier: Modifier = Modifier,
    testTagPrefix: String = "toolbar",
    trailingExtra: (@Composable () -> Unit)? = null
) {
    var searchOpen by remember { mutableStateOf(false) }
    var filterOpen by remember { mutableStateOf(false) }
    var sortOpen by remember { mutableStateOf(false) }

    val activeFilterCount = filterGroups.count { grp ->
        grp.options.firstOrNull()?.let { first -> grp.selected != first } ?: false
    }
    val hasCustomSort = sortOptions.isNotEmpty() && selectedSort.isNotBlank() && selectedSort != defaultSort
    val hasAnyActive = searchQuery.isNotBlank() || activeFilterCount > 0 || hasCustomSort

    AuditCard(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(14.dp),
        elevation = 4.dp
    ) {
        Column(modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(start = 12.dp, end = 6.dp, top = 4.dp, bottom = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = summaryText,
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f)
                )

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(2.dp)
                ) {
                    // Search icon toggle
                    val searchHighlighted = searchOpen || searchQuery.isNotBlank()
                    IconButton(
                        onClick = { searchOpen = !searchOpen },
                        modifier = Modifier.testTag("${testTagPrefix}_search_icon")
                    ) {
                        Box(
                            modifier = Modifier
                                .size(34.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(
                                    if (searchHighlighted) MaterialTheme.colorScheme.primaryContainer
                                    else Color.Transparent
                                ),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Search,
                                contentDescription = "Toggle search",
                                tint = if (searchHighlighted) MaterialTheme.colorScheme.primary
                                else MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                    }

                    // Filter icon toggle
                    if (filterGroups.isNotEmpty()) {
                        val filterHighlighted = filterOpen || activeFilterCount > 0
                        IconButton(
                            onClick = { filterOpen = !filterOpen },
                            modifier = Modifier.testTag("${testTagPrefix}_filter_icon")
                        ) {
                            BadgedBox(
                                badge = {
                                    if (activeFilterCount > 0) {
                                        Badge(containerColor = MaterialTheme.colorScheme.primary) {
                                            Text(activeFilterCount.toString())
                                        }
                                    }
                                }
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(34.dp)
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(
                                            if (filterHighlighted) MaterialTheme.colorScheme.primaryContainer
                                            else Color.Transparent
                                        ),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(
                                        imageVector = Icons.Rounded.Tune,
                                        contentDescription = "Toggle filters",
                                        tint = if (filterHighlighted) MaterialTheme.colorScheme.primary
                                        else MaterialTheme.colorScheme.onSurfaceVariant,
                                        modifier = Modifier.size(20.dp)
                                    )
                                }
                            }
                        }
                    }

                    // Sort icon toggle
                    if (sortOptions.isNotEmpty() && onSortSelect != null) {
                        val sortHighlighted = sortOpen || hasCustomSort
                        IconButton(
                            onClick = { sortOpen = !sortOpen },
                            modifier = Modifier.testTag("${testTagPrefix}_sort_icon")
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(34.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(
                                        if (sortHighlighted) MaterialTheme.colorScheme.primaryContainer
                                        else Color.Transparent
                                    ),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    imageVector = Icons.AutoMirrored.Rounded.Sort,
                                    contentDescription = "Toggle sort options",
                                    tint = if (sortHighlighted) MaterialTheme.colorScheme.primary
                                    else MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(20.dp)
                                )
                            }
                        }
                    }

                    // Icon-only Reset / Clear Filters button
                    IconButton(
                        onClick = {
                            onResetAll()
                            searchOpen = false
                            filterOpen = false
                            sortOpen = false
                        },
                        enabled = hasAnyActive,
                        modifier = Modifier.testTag("${testTagPrefix}_reset_icon")
                    ) {
                        Box(
                            modifier = Modifier
                                .size(34.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(
                                    if (hasAnyActive) AuditStatusColors.Danger.copy(alpha = 0.12f)
                                    else Color.Transparent
                                ),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.FilterAltOff,
                                contentDescription = "Reset all filters",
                                tint = if (hasAnyActive) AuditStatusColors.Danger
                                else MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.4f),
                                modifier = Modifier.size(20.dp)
                            )
                        }
                    }

                    trailingExtra?.invoke()
                }
            }

            // Expandable Search Input
            AnimatedVisibility(
                visible = searchOpen,
                enter = expandVertically() + fadeIn(),
                exit = shrinkVertically() + fadeOut()
            ) {
                Column(modifier = Modifier.padding(start = 12.dp, end = 12.dp, bottom = 10.dp)) {
                    OutlinedTextField(
                        value = searchQuery,
                        onValueChange = onSearchChange,
                        placeholder = { Text(searchPlaceholder) },
                        leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                        trailingIcon = {
                            if (searchQuery.isNotBlank()) {
                                IconButton(onClick = { onSearchChange("") }) {
                                    Icon(Icons.Rounded.Close, contentDescription = "Clear search")
                                }
                            }
                        },
                        singleLine = true,
                        colors = auditSearchFieldColors(),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("${testTagPrefix}_search_input")
                    )
                }
            }

            // Expandable Filter Groups
            AnimatedVisibility(
                visible = filterOpen && filterGroups.isNotEmpty(),
                enter = expandVertically() + fadeIn(),
                exit = shrinkVertically() + fadeOut()
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(bottom = 10.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    HorizontalDivider(
                        thickness = 1.dp,
                        color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f)
                    )
                    filterGroups.forEach { group ->
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(
                                text = group.label,
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                fontWeight = FontWeight.SemiBold,
                                modifier = Modifier.padding(horizontal = 12.dp)
                            )
                            LazyRow(
                                contentPadding = PaddingValues(horizontal = 12.dp),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                items(group.options) { opt ->
                                    val sel = group.selected == opt
                                    FilterChip(
                                        selected = sel,
                                        onClick = { group.onSelect(opt) },
                                        label = { Text(opt, maxLines = 1) },
                                        colors = auditFilterChipColors(),
                                        leadingIcon = if (sel) {
                                            {
                                                Icon(
                                                    Icons.Rounded.Check,
                                                    contentDescription = null,
                                                    modifier = Modifier.size(16.dp)
                                                )
                                            }
                                        } else null
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Expandable Sort Options
            AnimatedVisibility(
                visible = sortOpen && sortOptions.isNotEmpty() && onSortSelect != null,
                enter = expandVertically() + fadeIn(),
                exit = shrinkVertically() + fadeOut()
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(bottom = 10.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    HorizontalDivider(
                        thickness = 1.dp,
                        color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f)
                    )
                    Text(
                        text = "Sort by",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.padding(horizontal = 12.dp)
                    )
                    LazyRow(
                        contentPadding = PaddingValues(horizontal = 12.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        items(sortOptions) { opt ->
                            val sel = selectedSort == opt
                            FilterChip(
                                selected = sel,
                                onClick = { onSortSelect?.invoke(opt) },
                                label = { Text(opt, maxLines = 1) },
                                colors = auditFilterChipColors(),
                                leadingIcon = if (sel) {
                                    {
                                        Icon(
                                            Icons.Rounded.Check,
                                            contentDescription = null,
                                            modifier = Modifier.size(16.dp)
                                        )
                                    }
                                } else null
                            )
                        }
                    }
                }
            }
        }
    }
}


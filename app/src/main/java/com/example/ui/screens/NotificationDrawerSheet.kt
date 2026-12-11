package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.Campaign
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DoneAll
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Inbox
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.NotificationsNone
import androidx.compose.material.icons.rounded.QueryStats
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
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
import com.example.data.NotificationEntity
import com.example.ui.components.AuditCard
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.PastelTone
import com.example.ui.components.auditFilterChipColors
import com.example.ui.components.demoHighlight
import com.example.ui.components.isDarkSurface
import com.example.ui.theme.AuditStatusColors
import com.example.ui.theme.Thistle600
import com.example.ui.theme.Thistle800
import com.example.ui.theme.Thistle900

/**
 * Slide-over right-hand Notification Drawer triggered directly from the Top Bar bell icon.
 * Allows instant triage, unread filtering, Mark All Read, and deep-linking to any module
 * without losing context.
 */
@Composable
fun NotificationDrawerOverlay(
    visible: Boolean,
    notifications: List<NotificationEntity>,
    onDismiss: () -> Unit,
    onMarkRead: (String) -> Unit,
    onMarkAllRead: () -> Unit,
    onNavigateTarget: (String) -> Unit,
    onOpenFullInbox: () -> Unit
) {
    if (visible) {
        BackHandler(onBack = onDismiss)
    }

    val dark = isDarkSurface()
    var unreadOnly by remember { mutableStateOf(false) }
    val unreadCount = remember(notifications) { notifications.count { !it.isRead } }
    val visibleItems = remember(notifications, unreadOnly) {
        if (unreadOnly) notifications.filter { !it.isRead } else notifications
    }

    Box(modifier = Modifier.fillMaxSize()) {
        AnimatedVisibility(
            visible = visible,
            enter = fadeIn(),
            exit = fadeOut()
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color.Black.copy(alpha = 0.45f))
                    .clickable(
                        indication = null,
                        interactionSource = remember { MutableInteractionSource() },
                        onClick = onDismiss
                    )
            )
        }

        AnimatedVisibility(
            visible = visible,
            enter = slideInHorizontally(initialOffsetX = { it }),
            exit = slideOutHorizontally(targetOffsetX = { it }),
            modifier = Modifier.align(Alignment.CenterEnd)
        ) {
            Surface(
                modifier = Modifier
                    .fillMaxHeight()
                    .fillMaxWidth(0.88f)
                    .widthIn(max = 390.dp)
                    .demoHighlight("notification_drawer", RoundedCornerShape(topStart = 24.dp, bottomStart = 24.dp))
                    .testTag("notification_drawer_panel"),
                shape = RoundedCornerShape(topStart = 24.dp, bottomStart = 24.dp),
                color = MaterialTheme.colorScheme.background,
                shadowElevation = 18.dp,
                tonalElevation = 0.dp
            ) {
                Column(modifier = Modifier.fillMaxSize()) {
                    // Header Banner
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(
                                Brush.linearGradient(
                                    if (dark) listOf(Thistle800, Thistle900)
                                    else listOf(Thistle600, Thistle800)
                                )
                            )
                            .statusBarsPadding()
                            .padding(horizontal = 16.dp, vertical = 14.dp)
                    ) {
                        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Surface(
                                        shape = RoundedCornerShape(12.dp),
                                        color = Color.White.copy(alpha = 0.18f)
                                    ) {
                                        Box(
                                            modifier = Modifier.size(36.dp),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Icon(
                                                imageVector = Icons.Rounded.NotificationsActive,
                                                contentDescription = null,
                                                tint = Color.White,
                                                modifier = Modifier.size(20.dp)
                                            )
                                        }
                                    }
                                    Column {
                                        Text(
                                            text = "Notifications",
                                            style = MaterialTheme.typography.titleLarge,
                                            color = Color.White,
                                            fontWeight = FontWeight.Bold
                                        )
                                        Text(
                                            text = if (unreadCount > 0) "$unreadCount unread alerts · ${notifications.size} total" else "All caught up · ${notifications.size} alerts",
                                            style = MaterialTheme.typography.labelMedium,
                                            color = Color(0xFFE7D9F2)
                                        )
                                    }
                                }
                                IconButton(
                                    onClick = onDismiss,
                                    modifier = Modifier.testTag("close_notification_drawer_btn")
                                ) {
                                    Icon(
                                        imageVector = Icons.Rounded.Close,
                                        contentDescription = "Close notifications",
                                        tint = Color.White
                                    )
                                }
                            }
                        }
                    }

                    // Filter & Mark All Read bar
                    Surface(
                        color = MaterialTheme.colorScheme.surface,
                        shadowElevation = 2.dp
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 14.dp, vertical = 8.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                FilterChip(
                                    selected = !unreadOnly,
                                    onClick = { unreadOnly = false },
                                    label = { Text("All (${notifications.size})") },
                                    colors = auditFilterChipColors()
                                )
                                FilterChip(
                                    selected = unreadOnly,
                                    onClick = { unreadOnly = true },
                                    label = { Text("Unread ($unreadCount)") },
                                    colors = auditFilterChipColors()
                                )
                            }
                            if (unreadCount > 0) {
                                TextButton(
                                    onClick = onMarkAllRead,
                                    modifier = Modifier.testTag("drawer_mark_all_read_btn")
                                ) {
                                    Icon(Icons.Rounded.DoneAll, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("Read all", style = MaterialTheme.typography.labelMedium)
                                }
                            }
                        }
                    }

                    // Notification Feed
                    LazyColumn(
                        modifier = Modifier.weight(1f),
                        contentPadding = PaddingValues(14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        if (visibleItems.isEmpty()) {
                            item {
                                EmptyStateCard(
                                    icon = Icons.Rounded.NotificationsNone,
                                    title = if (unreadOnly) "No unread alerts" else "Inbox is clear",
                                    subtitle = "New reminders, escalations, and audit updates will appear here."
                                )
                            }
                        } else {
                            items(visibleItems, key = { it.id }) { notif ->
                                val (tone, icon) = when (notif.type.lowercase()) {
                                    "escalation" -> PastelTone.Rose to Icons.Rounded.WarningAmber
                                    "deadline", "compliance" -> PastelTone.Apricot to Icons.Rounded.Schedule
                                    "finding", "review" -> PastelTone.Sky to Icons.Rounded.QueryStats
                                    "report", "system" -> PastelTone.Mint to Icons.Rounded.Campaign
                                    else -> PastelTone.Lavender to Icons.Rounded.ErrorOutline
                                }
                                val set = tone.colors
                                val iconBg = if (dark) set.iconBgDark else set.iconBgLight
                                val ink = if (dark) set.inkDark else set.inkLight
                                val cardBg = if (!notif.isRead) {
                                    if (dark) set.containerDark else set.containerLight
                                } else {
                                    MaterialTheme.colorScheme.surface
                                }

                                AuditCard(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .testTag("notif_drawer_item_${notif.id}"),
                                    shape = RoundedCornerShape(16.dp),
                                    elevation = if (!notif.isRead) 6.dp else 3.dp,
                                    containerColor = cardBg,
                                    borderColor = if (!notif.isRead) (if (dark) set.borderDark else set.borderLight) else MaterialTheme.colorScheme.outline,
                                    onClick = {
                                        onMarkRead(notif.id)
                                        onDismiss()
                                        onNavigateTarget(notif.targetModule)
                                    }
                                ) {
                                    Row(
                                        modifier = Modifier.padding(12.dp),
                                        horizontalArrangement = Arrangement.spacedBy(11.dp),
                                        verticalAlignment = Alignment.Top
                                    ) {
                                        Box(
                                            modifier = Modifier
                                                .size(36.dp)
                                                .clip(RoundedCornerShape(11.dp))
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
                                        Column(
                                            modifier = Modifier.weight(1f),
                                            verticalArrangement = Arrangement.spacedBy(3.dp)
                                        ) {
                                            Row(
                                                modifier = Modifier.fillMaxWidth(),
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Text(
                                                    text = notif.title,
                                                    style = MaterialTheme.typography.titleSmall,
                                                    fontWeight = if (!notif.isRead) FontWeight.Bold else FontWeight.SemiBold,
                                                    color = MaterialTheme.colorScheme.onSurface,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis,
                                                    modifier = Modifier.weight(1f)
                                                )
                                                if (!notif.isRead) {
                                                    Spacer(Modifier.width(6.dp))
                                                    Box(
                                                        modifier = Modifier
                                                            .size(8.dp)
                                                            .clip(CircleShape)
                                                            .background(AuditStatusColors.Danger)
                                                    )
                                                }
                                            }
                                            Text(
                                                text = notif.body,
                                                style = MaterialTheme.typography.bodySmall,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                                maxLines = 2,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                            Row(
                                                modifier = Modifier.fillMaxWidth(),
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Text(
                                                    text = notif.type.replaceFirstChar { it.uppercase() },
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = ink,
                                                    fontWeight = FontWeight.SemiBold
                                                )
                                                Text(
                                                    text = notif.timestamp,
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

                    // Footer Action
                    Surface(
                        color = MaterialTheme.colorScheme.surface,
                        shadowElevation = 8.dp
                    ) {
                        Column(modifier = Modifier.navigationBarsPadding()) {
                            HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.6f))
                            Button(
                                onClick = {
                                    onDismiss()
                                    onOpenFullInbox()
                                },
                                shape = RoundedCornerShape(13.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 14.dp, vertical = 12.dp)
                                    .height(46.dp)
                                    .testTag("drawer_open_full_inbox_btn")
                            ) {
                                Icon(Icons.Rounded.Inbox, contentDescription = null, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(8.dp))
                                Text("Open Full Work Inbox")
                                Spacer(Modifier.width(6.dp))
                                Icon(Icons.AutoMirrored.Rounded.ArrowForward, contentDescription = null, modifier = Modifier.size(16.dp))
                            }
                        }
                    }
                }
            }
        }
    }
}

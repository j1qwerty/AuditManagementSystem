package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.Chat
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.AddComment
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.DoneAll
import androidx.compose.material.icons.rounded.Forum
import androidx.compose.material.icons.rounded.Group
import androidx.compose.material.icons.rounded.MarkChatUnread
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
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
import com.example.data.MessageEntity
import com.example.data.UserEntity
import com.example.ui.components.AuditCard
import com.example.ui.components.EmptyStateCard
import com.example.ui.components.ExpandableSearchFilterSortBar
import com.example.ui.components.ModuleTabSpec
import com.example.ui.components.ModuleTopTabs
import com.example.ui.components.PastelStatCard
import com.example.ui.components.PastelTone
import com.example.ui.components.StatusBadge
import com.example.ui.components.SwipeableTabContent
import com.example.ui.components.UserAvatar
import com.example.ui.components.auditFilterChipColors
import com.example.ui.components.auditSearchFieldColors
import com.example.ui.components.demoHighlight
import com.example.ui.components.isDarkSurface
import com.example.ui.theme.AuditStatusColors
import com.example.ui.theme.Thistle600
import com.example.ui.theme.Thistle700
import java.util.UUID

/**
 * Completely redesigned Team Chat & Messaging Screen featuring:
 * - Pastel 3-card overview strip (Unread, Direct, Groups)
 * - Swipeable top tabs (All, Unread, Direct, Groups)
 * - Prominent Floating Action Button ("New Chat") to start Direct or Group conversations
 * - Modern chat thread UI with incoming/outgoing bubbles, avatars, quick reply pills, and offline sync status
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ChatHubScreen(
    currentUser: UserEntity,
    allUsers: List<UserEntity>,
    messages: List<MessageEntity>,
    onSendMessage: (threadId: String, subject: String, recipientsSummary: String, body: String) -> Unit,
    onBack: () -> Unit
) {
    val grouped = remember(messages) { messages.groupBy { it.threadId } }
    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    var searchQuery by rememberSaveable { mutableStateOf("") }
    var activeThreadId by rememberSaveable { mutableStateOf<String?>(null) }
    var showNewChatSheet by remember { mutableStateOf(false) }
    var draft by remember { mutableStateOf("") }
    val dark = isDarkSurface()

    BackHandler {
        if (activeThreadId != null) activeThreadId = null else onBack()
    }

    val allThreads = remember(grouped) {
        grouped.entries.sortedByDescending { it.value.size }
    }
    val groupThreads = remember(allThreads) {
        allThreads.filter { (_, list) ->
            val r = list.first().recipientsSummary
            r.contains(",") || r.contains("Team", true) || r.contains("All", true) || r.contains("Group", true)
        }
    }
    val directThreads = remember(allThreads, groupThreads) {
        allThreads.filter { it !in groupThreads }
    }
    val unreadThreads = remember(allThreads, currentUser.name) {
        allThreads.filter { (_, list) ->
            list.last().senderName != currentUser.name || list.last().syncState == "PENDING"
        }
    }

    val topTabs = remember(allThreads.size, unreadThreads.size, directThreads.size, groupThreads.size) {
        listOf(
            ModuleTabSpec("all", "All", allThreads.size),
            ModuleTabSpec("unread", "Unread", unreadThreads.size),
            ModuleTabSpec("direct", "Direct", directThreads.size),
            ModuleTabSpec("groups", "Groups", groupThreads.size)
        )
    }

    if (activeThreadId == null) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(MaterialTheme.colorScheme.background)
        ) {
            Column(modifier = Modifier.fillMaxSize()) {
                // Header Top Bar
                Surface(color = MaterialTheme.colorScheme.surface, shadowElevation = 4.dp) {
                    Column {
                        TopAppBar(
                            navigationIcon = {
                                IconButton(onClick = onBack, modifier = Modifier.testTag("chat_back_btn")) {
                                    Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back")
                                }
                            },
                            title = {
                                Column {
                                    Text("Messages & Team Chat", style = MaterialTheme.typography.titleLarge)
                                    Text(
                                        "${allThreads.size} active threads · offline replies queued automatically",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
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

                SwipeableTabContent(
                    tabCount = topTabs.size,
                    selectedIndex = selectedTab,
                    onSelectIndex = { selectedTab = it },
                    screenKey = "messages",
                    modifier = Modifier.weight(1f)
                ) { pageIndex ->
                    val scopedThreads = remember(allThreads, unreadThreads, directThreads, groupThreads, pageIndex, searchQuery) {
                        val base = when (pageIndex) {
                            1 -> unreadThreads
                            2 -> directThreads
                            3 -> groupThreads
                            else -> allThreads
                        }
                        base.filter { (_, list) ->
                            val latest = list.last()
                            searchQuery.isBlank() ||
                                latest.subject.contains(searchQuery, true) ||
                                latest.senderName.contains(searchQuery, true) ||
                                latest.recipientsSummary.contains(searchQuery, true) ||
                                latest.body.contains(searchQuery, true)
                        }
                    }

                    LazyColumn(
                        modifier = Modifier.fillMaxSize(),
                        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 14.dp, bottom = 92.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        // 3-Column Non-Scrolling Pastel Stat Summary
                        item {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                PastelStatCard(
                                    label = "Unread",
                                    value = "${unreadThreads.size}",
                                    icon = Icons.Rounded.MarkChatUnread,
                                    tone = PastelTone.Rose,
                                    selected = selectedTab == 1,
                                    onClick = { selectedTab = 1 },
                                    modifier = Modifier.weight(1f)
                                )
                                PastelStatCard(
                                    label = "Direct",
                                    value = "${directThreads.size}",
                                    icon = Icons.Rounded.Person,
                                    tone = PastelTone.Sky,
                                    selected = selectedTab == 2,
                                    onClick = { selectedTab = 2 },
                                    modifier = Modifier.weight(1f)
                                )
                                PastelStatCard(
                                    label = "Groups",
                                    value = "${groupThreads.size}",
                                    icon = Icons.Rounded.Group,
                                    tone = PastelTone.Lavender,
                                    selected = selectedTab == 3,
                                    onClick = { selectedTab = 3 },
                                    modifier = Modifier.weight(1f)
                                )
                            }
                        }

                        item {
                            ExpandableSearchFilterSortBar(
                                summaryText = "${scopedThreads.size} conversation(s)",
                                searchQuery = searchQuery,
                                onSearchChange = { searchQuery = it },
                                searchPlaceholder = "Search topic, officer, message…",
                                onResetAll = { searchQuery = "" },
                                testTagPrefix = "chat"
                            )
                        }

                        if (scopedThreads.isEmpty()) {
                            item {
                                EmptyStateCard(
                                    icon = Icons.Rounded.Forum,
                                    title = "No conversations here",
                                    subtitle = "Tap New Chat below to start a direct or group audit discussion.",
                                    actionLabel = "Start New Chat",
                                    onActionClick = { showNewChatSheet = true }
                                )
                            }
                        } else {
                            items(scopedThreads, key = { it.key }) { (threadId, threadMsgs) ->
                                val latest = threadMsgs.last()
                                val isGroup = threadMsgs.first().recipientsSummary.let {
                                    it.contains(",") || it.contains("Team", true) || it.contains("All", true) || it.contains("Group", true)
                                }
                                val isUnread = latest.senderName != currentUser.name
                                val avatarHex = allUsers.find { it.name.equals(latest.senderName, true) }?.avatarColorHex
                                    ?: if (isGroup) 0xFF70428AL else 0xFF036DC9L

                                AuditCard(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .testTag("chat_thread_$threadId"),
                                    shape = RoundedCornerShape(18.dp),
                                    elevation = if (isUnread) 7.dp else 4.dp,
                                    borderColor = if (isUnread) MaterialTheme.colorScheme.primary.copy(alpha = 0.35f) else MaterialTheme.colorScheme.outline,
                                    onClick = { activeThreadId = threadId }
                                ) {
                                    Row(
                                        modifier = Modifier.padding(14.dp),
                                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Box {
                                            if (isGroup) {
                                                Box(
                                                    modifier = Modifier
                                                        .size(46.dp)
                                                        .clip(RoundedCornerShape(15.dp))
                                                        .background(
                                                            if (dark) PastelTone.Lavender.colors.iconBgDark
                                                            else PastelTone.Lavender.colors.iconBgLight
                                                        ),
                                                    contentAlignment = Alignment.Center
                                                ) {
                                                    Icon(
                                                        imageVector = Icons.Rounded.Group,
                                                        contentDescription = null,
                                                        tint = if (dark) PastelTone.Lavender.colors.inkDark
                                                        else PastelTone.Lavender.colors.inkLight,
                                                        modifier = Modifier.size(24.dp)
                                                    )
                                                }
                                            } else {
                                                UserAvatar(
                                                    name = latest.senderName,
                                                    colorHex = avatarHex,
                                                    sizeDp = 46
                                                )
                                            }
                                            if (isUnread) {
                                                Box(
                                                    modifier = Modifier
                                                        .align(Alignment.TopEnd)
                                                        .size(12.dp)
                                                        .clip(CircleShape)
                                                        .background(MaterialTheme.colorScheme.surface)
                                                        .padding(2.dp)
                                                        .clip(CircleShape)
                                                        .background(AuditStatusColors.Danger)
                                                )
                                            }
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
                                                    text = latest.subject,
                                                    style = MaterialTheme.typography.titleSmall,
                                                    fontWeight = if (isUnread) FontWeight.Bold else FontWeight.SemiBold,
                                                    color = MaterialTheme.colorScheme.onSurface,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis,
                                                    modifier = Modifier.weight(1f)
                                                )
                                                Spacer(Modifier.width(8.dp))
                                                Text(
                                                    text = latest.timestamp,
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = if (isUnread) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                            }
                                            Text(
                                                text = "${latest.senderName}: ${latest.body}",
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
                                                    text = latest.recipientsSummary,
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = MaterialTheme.colorScheme.primary,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis,
                                                    modifier = Modifier.weight(1f)
                                                )
                                                Surface(
                                                    shape = RoundedCornerShape(999.dp),
                                                    color = if (dark) PastelTone.Lavender.colors.iconBgDark else PastelTone.Lavender.colors.iconBgLight
                                                ) {
                                                    Text(
                                                        text = "${threadMsgs.size} msg",
                                                        style = MaterialTheme.typography.labelSmall,
                                                        fontWeight = FontWeight.Bold,
                                                        color = if (dark) PastelTone.Lavender.colors.inkDark else PastelTone.Lavender.colors.inkLight,
                                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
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

            // Floating Action Button for New Chat
            ExtendedFloatingActionButton(
                onClick = { showNewChatSheet = true },
                icon = { Icon(Icons.Rounded.AddComment, contentDescription = "Start new chat") },
                text = { Text("New Chat", fontWeight = FontWeight.SemiBold) },
                containerColor = MaterialTheme.colorScheme.primary,
                contentColor = MaterialTheme.colorScheme.onPrimary,
                shape = RoundedCornerShape(18.dp),
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .navigationBarsPadding()
                    .padding(18.dp)
                    .demoHighlight("new_chat_fab", RoundedCornerShape(18.dp))
                    .testTag("new_chat_fab")
            )
        }
    } else {
        // Redesigned Active Conversation Thread Screen
        val threadMsgs = grouped[activeThreadId].orEmpty()
        val headerMsg = threadMsgs.firstOrNull()
        val listState = rememberLazyListState()

        LaunchedEffect(threadMsgs.size) {
            if (threadMsgs.isNotEmpty()) {
                listState.animateScrollToItem(threadMsgs.size - 1)
            }
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(MaterialTheme.colorScheme.background)
                .imePadding()
        ) {
            Surface(color = MaterialTheme.colorScheme.surface, shadowElevation = 4.dp) {
                Column {
                    TopAppBar(
                        navigationIcon = {
                            IconButton(onClick = { activeThreadId = null }) {
                                Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back to chats")
                            }
                        },
                        title = {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(36.dp)
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(if (dark) PastelTone.Lavender.colors.iconBgDark else PastelTone.Lavender.colors.iconBgLight),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(
                                        imageVector = Icons.AutoMirrored.Rounded.Chat,
                                        contentDescription = null,
                                        tint = if (dark) PastelTone.Lavender.colors.inkDark else PastelTone.Lavender.colors.inkLight,
                                        modifier = Modifier.size(19.dp)
                                    )
                                }
                                Column {
                                    Text(
                                        text = headerMsg?.subject ?: "Conversation",
                                        style = MaterialTheme.typography.titleMedium,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = headerMsg?.recipientsSummary ?: "Audit Team",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.primary,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                            }
                        },
                        colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.surface)
                    )
                    HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.65f))
                }
            }

            LazyColumn(
                state = listState,
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(threadMsgs, key = { it.id }) { msg ->
                    val isMine = msg.senderName.equals(currentUser.name, ignoreCase = true)
                    val senderColorHex = allUsers.find { it.name.equals(msg.senderName, true) }?.avatarColorHex ?: 0xFF70428AL

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = if (isMine) Arrangement.End else Arrangement.Start,
                        verticalAlignment = Alignment.Bottom
                    ) {
                        if (!isMine) {
                            UserAvatar(name = msg.senderName, colorHex = senderColorHex, sizeDp = 30)
                            Spacer(Modifier.width(8.dp))
                        }
                        Surface(
                            shape = RoundedCornerShape(
                                topStart = 18.dp,
                                topEnd = 18.dp,
                                bottomStart = if (isMine) 18.dp else 4.dp,
                                bottomEnd = if (isMine) 4.dp else 18.dp
                            ),
                            color = if (isMine) {
                                if (dark) Thistle700 else Thistle600
                            } else {
                                MaterialTheme.colorScheme.surface
                            },
                            border = if (isMine) null else BorderStroke(1.dp, MaterialTheme.colorScheme.outline.copy(alpha = 0.6f)),
                            shadowElevation = 3.dp,
                            modifier = Modifier.widthIn(max = 290.dp)
                        ) {
                            Column(
                                modifier = Modifier.padding(horizontal = 13.dp, vertical = 10.dp),
                                verticalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                if (!isMine) {
                                    Text(
                                        text = msg.senderName,
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.Bold,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                }
                                Text(
                                    text = msg.body,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = if (isMine) Color.White else MaterialTheme.colorScheme.onSurface
                                )
                                Row(
                                    modifier = Modifier.align(Alignment.End),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                                ) {
                                    Text(
                                        text = msg.timestamp,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = if (isMine) Color(0xFFE6D6F4) else MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                    if (isMine) {
                                        Icon(
                                            imageVector = if (msg.syncState == "PENDING") Icons.Rounded.Schedule else Icons.Rounded.DoneAll,
                                            contentDescription = if (msg.syncState == "PENDING") "Queued offline" else "Sent",
                                            tint = if (msg.syncState == "PENDING") Color(0xFFFDE68A) else Color(0xFFA7F3D0),
                                            modifier = Modifier.size(14.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // Quick Reply Chips + Modern Composer
            Surface(
                color = MaterialTheme.colorScheme.surface,
                shadowElevation = 10.dp
            ) {
                Column(modifier = Modifier.navigationBarsPadding()) {
                    HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.65f))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState())
                            .padding(horizontal = 12.dp, vertical = 6.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        listOf(
                            "Acknowledged, reviewing now",
                            "Uploaded to Evidence Store",
                            "Please share ATR by Friday"
                        ).forEach { quick ->
                            Surface(
                                onClick = { draft = quick },
                                shape = RoundedCornerShape(999.dp),
                                color = if (dark) PastelTone.Lavender.colors.containerDark else PastelTone.Lavender.colors.containerLight,
                                border = BorderStroke(1.dp, if (dark) PastelTone.Lavender.colors.borderDark else PastelTone.Lavender.colors.borderLight)
                            ) {
                                Text(
                                    text = quick,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (dark) PastelTone.Lavender.colors.inkDark else PastelTone.Lavender.colors.inkLight,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                                )
                            }
                        }
                    }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(start = 12.dp, end = 12.dp, bottom = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedTextField(
                            value = draft,
                            onValueChange = { draft = it },
                            placeholder = { Text("Write a message…") },
                            maxLines = 3,
                            shape = RoundedCornerShape(22.dp),
                            colors = auditSearchFieldColors(),
                            modifier = Modifier
                                .weight(1f)
                                .testTag("chat_reply_input")
                        )
                        Surface(
                            onClick = {
                                if (draft.isNotBlank() && headerMsg != null) {
                                    onSendMessage(headerMsg.threadId, headerMsg.subject, headerMsg.recipientsSummary, draft.trim())
                                    draft = ""
                                }
                            },
                            enabled = draft.isNotBlank(),
                            shape = CircleShape,
                            color = if (draft.isNotBlank()) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceVariant,
                            modifier = Modifier
                                .size(48.dp)
                                .testTag("chat_send_btn")
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(
                                    imageVector = Icons.AutoMirrored.Rounded.Send,
                                    contentDescription = "Send message",
                                    tint = if (draft.isNotBlank()) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(20.dp)
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    // Start New Chat Bottom Sheet
    if (showNewChatSheet) {
        NewChatBottomSheet(
            currentUser = currentUser,
            allUsers = allUsers,
            onDismiss = { showNewChatSheet = false },
            onCreateThread = { subject, recipients, body ->
                val newThreadId = "thr_${UUID.randomUUID().toString().take(8)}"
                onSendMessage(newThreadId, subject, recipients, body)
                showNewChatSheet = false
                activeThreadId = newThreadId
            }
        )
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun NewChatBottomSheet(
    currentUser: UserEntity,
    allUsers: List<UserEntity>,
    onDismiss: () -> Unit,
    onCreateThread: (subject: String, recipientsSummary: String, body: String) -> Unit
) {
    var isGroupMode by remember { mutableStateOf(false) }
    var subject by remember { mutableStateOf("") }
    var messageBody by remember { mutableStateOf("") }
    val selectedUserIds = remember { mutableStateListOf<String>() }
    val peers = remember(allUsers, currentUser.id) {
        allUsers.filter { it.id != currentUser.id }
    }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = MaterialTheme.colorScheme.surface
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text("Start New Conversation", style = MaterialTheme.typography.titleLarge)

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(
                    selected = !isGroupMode,
                    onClick = {
                        isGroupMode = false
                        if (selectedUserIds.size > 1) {
                            val first = selectedUserIds.first()
                            selectedUserIds.clear()
                            selectedUserIds.add(first)
                        }
                    },
                    label = { Text("Direct Message") },
                    leadingIcon = { Icon(Icons.Rounded.Person, contentDescription = null, modifier = Modifier.size(16.dp)) },
                    colors = auditFilterChipColors()
                )
                FilterChip(
                    selected = isGroupMode,
                    onClick = { isGroupMode = true },
                    label = { Text("Group Chat") },
                    leadingIcon = { Icon(Icons.Rounded.Group, contentDescription = null, modifier = Modifier.size(16.dp)) },
                    colors = auditFilterChipColors()
                )
            }

            Text(
                text = if (isGroupMode) "Select officers (${selectedUserIds.size} chosen)" else "Choose recipient officer",
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )

            LazyColumn(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(165.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                items(peers, key = { it.id }) { peer ->
                    val chosen = peer.id in selectedUserIds
                    Surface(
                        onClick = {
                            if (isGroupMode) {
                                if (chosen) selectedUserIds.remove(peer.id) else selectedUserIds.add(peer.id)
                            } else {
                                selectedUserIds.clear()
                                selectedUserIds.add(peer.id)
                            }
                        },
                        shape = RoundedCornerShape(12.dp),
                        color = if (chosen) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceVariant,
                        border = if (chosen) BorderStroke(1.2.dp, MaterialTheme.colorScheme.primary) else null
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 10.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            UserAvatar(name = peer.name, colorHex = peer.avatarColorHex, sizeDp = 32)
                            Column(modifier = Modifier.weight(1f)) {
                                Text(peer.name, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                Text(peer.roleLabel, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            if (chosen) {
                                Icon(Icons.Rounded.CheckCircle, contentDescription = "Selected", tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
                            }
                        }
                    }
                }
            }

            OutlinedTextField(
                value = subject,
                onValueChange = { subject = it },
                label = { Text(if (isGroupMode) "Group / Topic Name" else "Subject (optional)") },
                placeholder = { Text(if (isGroupMode) "e.g., HFW Audit Coordination" else "e.g., Voucher verification query") },
                singleLine = true,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
            )

            OutlinedTextField(
                value = messageBody,
                onValueChange = { messageBody = it },
                label = { Text("Message") },
                placeholder = { Text("Type your opening message…") },
                minLines = 2,
                maxLines = 4,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
            )

            val selectedUsers = peers.filter { it.id in selectedUserIds }
            val canStart = selectedUsers.isNotEmpty() && messageBody.isNotBlank() && (!isGroupMode || subject.isNotBlank())
            Button(
                onClick = {
                    val recipients = selectedUsers.joinToString(", ") { it.name }
                    val finalSubject = subject.trim().ifBlank {
                        if (selectedUsers.size == 1) "Direct: ${selectedUsers.first().name}" else "Audit Coordination Group"
                    }
                    onCreateThread(finalSubject, recipients, messageBody.trim())
                },
                enabled = canStart,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
                    .testTag("start_new_chat_submit_btn")
            ) {
                Icon(Icons.AutoMirrored.Rounded.Send, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text(if (isGroupMode) "Start Group Chat" else "Send Direct Message")
            }
        }
    }
}

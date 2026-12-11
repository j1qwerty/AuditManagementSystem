package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.CloudOff
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.DownloadForOffline
import androidx.compose.material.icons.rounded.OfflinePin
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.DocumentEntity
import com.example.data.DocumentReadResult
import com.example.ui.components.FormatUtils
import com.example.ui.components.StatusBadge
import com.example.ui.theme.AuditStatusColors
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.viewmodel.OpenedDocumentState

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DocumentViewerSheet(
    openedState: OpenedDocumentState,
    isOffline: Boolean,
    isDownloading: Boolean,
    onDismiss: () -> Unit,
    onDownloadOffline: (DocumentEntity) -> Unit,
    onRemoveOffline: (DocumentEntity) -> Unit,
    onOpenOfflineSettings: () -> Unit
) {
    val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val doc = openedState.document

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = sheetState,
        containerColor = MaterialTheme.colorScheme.surface
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp)
                .verticalScroll(rememberScrollState())
        ) {
            // Header
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.Top,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        StatusBadge(label = doc.fileKind.uppercase())
                        StatusBadge(label = "v${doc.versionCount}")
                        if (doc.isDownloadedOffline) {
                            StatusBadge(label = "Offline Ready", showDot = true)
                        }
                    }
                    Spacer(Modifier.height(8.dp))
                    Text(
                        text = doc.name,
                        style = MaterialTheme.typography.titleLarge,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "${doc.category} · ${doc.departmentName} · ${FormatUtils.formatBytes(doc.sizeBytes)}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                IconButton(onClick = onDismiss) {
                    Icon(Icons.Rounded.Close, contentDescription = "Close document viewer")
                }
            }

            Spacer(Modifier.height(14.dp))

            when (val result = openedState.readResult) {
                is DocumentReadResult.UnavailableOffline -> {
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = AuditStatusColors.WarningSoft,
                        border = BorderStroke(1.dp, AuditStatusColors.Warning.copy(alpha = 0.35f)),
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("doc_unavailable_offline_card")
                    ) {
                        Column(
                            modifier = Modifier.padding(22.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(56.dp)
                                    .clip(CircleShape)
                                    .background(AuditStatusColors.Warning.copy(alpha = 0.16f)),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.CloudOff,
                                    contentDescription = "Unavailable offline",
                                    tint = AuditStatusColors.WarningDark,
                                    modifier = Modifier.size(28.dp)
                                )
                            }
                            Spacer(Modifier.height(12.dp))
                            Text(
                                text = "Not downloaded for offline access",
                                style = MaterialTheme.typography.titleMedium,
                                color = AuditStatusColors.WarningDark
                            )
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = "You are currently offline and this document has not been downloaded to device storage yet. Reconnect or turn off Offline Mode, then enable Offline Documents in Settings to read files anywhere.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                            Spacer(Modifier.height(16.dp))
                            Button(
                                onClick = {
                                    onDismiss()
                                    onOpenOfflineSettings()
                                },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("open_offline_settings_from_doc_btn")
                            ) {
                                Icon(Icons.Rounded.Settings, contentDescription = null, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(8.dp))
                                Text("Manage Offline Docs in Settings")
                            }
                        }
                    }
                }

                is DocumentReadResult.Available -> {
                    // Cache source pill
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = if (result.fromOfflineCache) AuditStatusColors.SuccessSoft else MaterialTheme.colorScheme.surfaceVariant,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Icon(
                                imageVector = if (result.fromOfflineCache) Icons.Rounded.OfflinePin else Icons.Rounded.DownloadForOffline,
                                contentDescription = null,
                                tint = if (result.fromOfflineCache) AuditStatusColors.SuccessDark else MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(18.dp)
                            )
                            Text(
                                text = if (result.fromOfflineCache) {
                                    "Loaded directly from local offline storage"
                                } else {
                                    "Viewing online copy · Download to access without internet"
                                },
                                style = MaterialTheme.typography.labelMedium,
                                color = if (result.fromOfflineCache) AuditStatusColors.SuccessDark else MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }

                    Spacer(Modifier.height(14.dp))

                    // Action row: Download / Remove Offline
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        if (!doc.isDownloadedOffline) {
                            Button(
                                onClick = { onDownloadOffline(doc) },
                                enabled = !isOffline && !isDownloading,
                                modifier = Modifier
                                    .weight(1f)
                                    .testTag("viewer_download_offline_btn")
                            ) {
                                if (isDownloading) {
                                    CircularProgressIndicator(
                                        modifier = Modifier.size(16.dp),
                                        strokeWidth = 2.dp,
                                        color = MaterialTheme.colorScheme.onPrimary
                                    )
                                    Spacer(Modifier.width(8.dp))
                                    Text("Downloading…")
                                } else {
                                    Icon(Icons.Rounded.DownloadForOffline, contentDescription = null, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(8.dp))
                                    Text("Make Available Offline")
                                }
                            }
                        } else {
                            OutlinedButton(
                                onClick = { onRemoveOffline(doc) },
                                colors = ButtonDefaults.outlinedButtonColors(contentColor = AuditStatusColors.Danger),
                                modifier = Modifier
                                    .weight(1f)
                                    .testTag("viewer_remove_offline_btn")
                            ) {
                                Icon(Icons.Rounded.DeleteOutline, contentDescription = null, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(8.dp))
                                Text("Remove Offline Copy")
                            }
                        }
                    }

                    Spacer(Modifier.height(16.dp))

                    // Document Body Renderer
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        if (doc.fileKind == "excel") {
                            CsvContentTable(rawContent = result.content)
                        } else {
                            Text(
                                text = result.content,
                                style = MaterialTheme.typography.bodyMedium.copy(
                                    fontFamily = JetBrainsMonoFamily
                                ),
                                color = MaterialTheme.colorScheme.onSurface,
                                modifier = Modifier.padding(16.dp)
                            )
                        }
                    }

                    Spacer(Modifier.height(14.dp))

                    // Metadata footer
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.6f),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            modifier = Modifier.padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Text("Document Metadata", style = MaterialTheme.typography.titleSmall)
                            Text("Owner: ${doc.ownerName}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text("Shared with: ${doc.sharedSummary}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text("Tags: ${doc.tags}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text("Last updated: ${doc.uploadedAt}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun CsvContentTable(rawContent: String) {
    val lines = rawContent.lines()
        .filter { it.contains(',') && !it.startsWith("DOCUMENT:") && !it.startsWith("CATEGORY:") && !it.startsWith("OWNER:") && !it.startsWith("TAGS:") }

    if (lines.isEmpty()) {
        Text(
            text = rawContent,
            style = MaterialTheme.typography.bodySmall.copy(fontFamily = JetBrainsMonoFamily),
            modifier = Modifier.padding(16.dp)
        )
        return
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .horizontalScroll(rememberScrollState())
            .padding(12.dp)
    ) {
        lines.forEachIndexed { idx, line ->
            val cells = line.split(",")
            val isHeader = idx == 0
            Row(
                modifier = Modifier
                    .background(
                        if (isHeader) MaterialTheme.colorScheme.primaryContainer
                        else if (idx % 2 == 0) MaterialTheme.colorScheme.surface
                        else MaterialTheme.colorScheme.surfaceContainerLow
                    )
                    .padding(vertical = 8.dp, horizontal = 6.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                cells.forEach { cell ->
                    Text(
                        text = cell.trim(),
                        style = if (isHeader) MaterialTheme.typography.labelMedium else MaterialTheme.typography.bodySmall,
                        fontWeight = if (isHeader) FontWeight.Bold else FontWeight.Normal,
                        color = if (isHeader) MaterialTheme.colorScheme.onPrimaryContainer else MaterialTheme.colorScheme.onSurface,
                        modifier = Modifier.width(140.dp)
                    )
                }
            }
            if (idx < lines.lastIndex) {
                HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f))
            }
        }
    }
}

package com.example.data

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import java.io.File

sealed interface DocumentReadResult {
    data class Available(
        val content: String,
        val fromOfflineCache: Boolean,
        val localPath: String?
    ) : DocumentReadResult

    data object UnavailableOffline : DocumentReadResult
}

data class DownloadProgress(
    val completed: Int,
    val total: Int,
    val currentDocName: String
)

class OfflineDocumentManager(private val context: Context) {

    private val offlineDir: File
        get() = File(context.filesDir, "offline_docs").apply {
            if (!exists()) mkdirs()
        }

    suspend fun downloadDocument(doc: DocumentEntity): Pair<String, Long> = withContext(Dispatchers.IO) {
        // Brief realistic IO pacing so users see crisp download feedback
        delay(180)
        val ext = when (doc.fileKind) {
            "excel" -> "csv"
            "word" -> "txt"
            "image" -> "txt"
            else -> "txt"
        }
        val targetFile = File(offlineDir, "${doc.id}_v${doc.versionCount}.$ext")
        val header = buildString {
            appendLine("DOCUMENT: ${doc.name}")
            appendLine("CATEGORY: ${doc.category} · DEPT: ${doc.departmentName}")
            appendLine("OWNER: ${doc.ownerName} · VERSION: v${doc.versionCount} · UPDATED: ${doc.uploadedAt}")
            appendLine("TAGS: ${doc.tags}")
            appendLine("------------------------------------------------------------")
            appendLine()
            append(doc.contentBody)
        }
        targetFile.writeText(header, Charsets.UTF_8)
        val actualBytes = maxOf(targetFile.length(), doc.sizeBytes)
        targetFile.absolutePath to actualBytes
    }

    suspend fun removeOfflineDocument(doc: DocumentEntity) = withContext(Dispatchers.IO) {
        doc.localFilePath?.let { path ->
            runCatching { File(path).delete() }
        }
        offlineDir.listFiles()?.filter { it.name.startsWith("${doc.id}_") }?.forEach {
            runCatching { it.delete() }
        }
    }

    suspend fun clearAllOfflineDocuments() = withContext(Dispatchers.IO) {
        offlineDir.listFiles()?.forEach { file ->
            runCatching { file.delete() }
        }
    }

    suspend fun readDocumentContent(
        doc: DocumentEntity,
        isOffline: Boolean
    ): DocumentReadResult = withContext(Dispatchers.IO) {
        val localFile = doc.localFilePath?.let { File(it) }
        val hasValidLocalFile = doc.isDownloadedOffline && localFile != null && localFile.exists()

        if (hasValidLocalFile && localFile != null) {
            val text = runCatching { localFile.readText(Charsets.UTF_8) }.getOrDefault(doc.contentBody)
            DocumentReadResult.Available(
                content = text,
                fromOfflineCache = true,
                localPath = localFile.absolutePath
            )
        } else if (isOffline) {
            DocumentReadResult.UnavailableOffline
        } else {
            DocumentReadResult.Available(
                content = doc.contentBody,
                fromOfflineCache = false,
                localPath = null
            )
        }
    }

    suspend fun calculateDiskUsageBytes(): Long = withContext(Dispatchers.IO) {
        offlineDir.listFiles()?.sumOf { it.length() } ?: 0L
    }
}

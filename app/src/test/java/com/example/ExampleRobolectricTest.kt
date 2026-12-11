package com.example

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import com.example.data.DocumentReadResult
import com.example.data.OfflineDocumentManager
import com.example.data.SeedData
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class ExampleRobolectricTest {

    @Test
    fun `read app name from context`() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        val appName = context.getString(R.string.app_name)
        assertEquals("Audit Manager", appName)
    }

    @Test
    fun `offline document manager enforces download before offline access`() = runTest {
        val context = ApplicationProvider.getApplicationContext<Context>()
        val manager = OfflineDocumentManager(context)
        val doc = SeedData.documents().first()

        // Not downloaded yet -> blocked when offline
        val blocked = manager.readDocumentContent(doc, isOffline = true)
        assertTrue(blocked is DocumentReadResult.UnavailableOffline)

        // Download to local storage -> readable when offline
        val (path, bytes) = manager.downloadDocument(doc)
        assertTrue(bytes > 0L)
        val cachedDoc = doc.copy(isDownloadedOffline = true, localFilePath = path, localSizeBytes = bytes)
        val available = manager.readDocumentContent(cachedDoc, isOffline = true)
        assertTrue(available is DocumentReadResult.Available && available.fromOfflineCache)

        // Remove offline copy -> blocked again when offline
        manager.removeOfflineDocument(cachedDoc)
        val cleared = manager.readDocumentContent(doc, isOffline = true)
        assertTrue(cleared is DocumentReadResult.UnavailableOffline)
    }
}

package com.example.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.auditDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "audit_manager_prefs"
)

data class AppSettingsState(
    val loggedInUserId: String? = null,
    val manualOfflineMode: Boolean = false,
    val autoSyncOnReconnect: Boolean = true,
    val offlineDocsEnabled: Boolean = false,
    val offlineDocsWifiOnly: Boolean = false,
    val offlineDocsCategoryPolicy: String = "ALL", // ALL, GUIDELINES_POLICIES, REPORTS
    val lastSyncTimestamp: Long = System.currentTimeMillis(),
    val darkThemeMode: String = "LIGHT" // LIGHT (default), DARK, SYSTEM
)

class PreferencesManager(private val context: Context) {

    private object Keys {
        val LOGGED_IN_USER_ID = stringPreferencesKey("logged_in_user_id")
        val MANUAL_OFFLINE_MODE = booleanPreferencesKey("manual_offline_mode")
        val AUTO_SYNC_ON_RECONNECT = booleanPreferencesKey("auto_sync_on_reconnect")
        val OFFLINE_DOCS_ENABLED = booleanPreferencesKey("offline_docs_enabled")
        val OFFLINE_DOCS_WIFI_ONLY = booleanPreferencesKey("offline_docs_wifi_only")
        val OFFLINE_DOCS_CATEGORY_POLICY = stringPreferencesKey("offline_docs_category_policy")
        val LAST_SYNC_TIMESTAMP = longPreferencesKey("last_sync_timestamp")
        val DARK_THEME_MODE = stringPreferencesKey("dark_theme_mode")
    }

    val settingsFlow: Flow<AppSettingsState> = context.auditDataStore.data.map { prefs ->
        AppSettingsState(
            loggedInUserId = prefs[Keys.LOGGED_IN_USER_ID],
            manualOfflineMode = prefs[Keys.MANUAL_OFFLINE_MODE] ?: false,
            autoSyncOnReconnect = prefs[Keys.AUTO_SYNC_ON_RECONNECT] ?: true,
            offlineDocsEnabled = prefs[Keys.OFFLINE_DOCS_ENABLED] ?: false,
            offlineDocsWifiOnly = prefs[Keys.OFFLINE_DOCS_WIFI_ONLY] ?: false,
            offlineDocsCategoryPolicy = prefs[Keys.OFFLINE_DOCS_CATEGORY_POLICY] ?: "ALL",
            lastSyncTimestamp = prefs[Keys.LAST_SYNC_TIMESTAMP] ?: System.currentTimeMillis(),
            darkThemeMode = prefs[Keys.DARK_THEME_MODE] ?: "LIGHT"
        )
    }

    suspend fun setLoggedInUserId(userId: String?) {
        context.auditDataStore.edit { prefs ->
            if (userId == null) prefs.remove(Keys.LOGGED_IN_USER_ID)
            else prefs[Keys.LOGGED_IN_USER_ID] = userId
        }
    }

    suspend fun setManualOfflineMode(enabled: Boolean) {
        context.auditDataStore.edit { it[Keys.MANUAL_OFFLINE_MODE] = enabled }
    }

    suspend fun setAutoSyncOnReconnect(enabled: Boolean) {
        context.auditDataStore.edit { it[Keys.AUTO_SYNC_ON_RECONNECT] = enabled }
    }

    suspend fun setOfflineDocsEnabled(enabled: Boolean) {
        context.auditDataStore.edit { it[Keys.OFFLINE_DOCS_ENABLED] = enabled }
    }

    suspend fun setOfflineDocsWifiOnly(enabled: Boolean) {
        context.auditDataStore.edit { it[Keys.OFFLINE_DOCS_WIFI_ONLY] = enabled }
    }

    suspend fun setOfflineDocsCategoryPolicy(policy: String) {
        context.auditDataStore.edit { it[Keys.OFFLINE_DOCS_CATEGORY_POLICY] = policy }
    }

    suspend fun setLastSyncTimestamp(timestamp: Long) {
        context.auditDataStore.edit { it[Keys.LAST_SYNC_TIMESTAMP] = timestamp }
    }

    suspend fun setDarkThemeMode(mode: String) {
        context.auditDataStore.edit { it[Keys.DARK_THEME_MODE] = mode }
    }
}

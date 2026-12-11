package com.example

import com.example.data.AppSettingsState
import com.example.data.SeedData
import com.example.ui.components.FormatUtils
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ExampleUnitTest {
    @Test
    fun seedDataIntegrity() {
        assertTrue(SeedData.users().size >= 6)
        assertTrue(SeedData.departments().size == 12)
        assertTrue(SeedData.audits().size >= 15)
        assertTrue(SeedData.findings().isNotEmpty())
        assertTrue(SeedData.observations().isNotEmpty())
        assertTrue(SeedData.documents().size == 12)
        assertTrue(SeedData.ruleReferences().size == 3)
        assertTrue(SeedData.teams().size == 5)
        assertTrue(SeedData.flaggedTransactions().size == 8)
        assertTrue(SeedData.committees().size == 3)
        assertTrue(SeedData.periodicReturns().size == 4)
        assertTrue(SeedData.notifications().size >= 6)
        assertTrue(SeedData.loginEvents().size >= 6)
        assertTrue(SeedData.rolePermissions().size == 6)
    }

    @Test
    fun lightModeIsDefault() {
        assertEquals("LIGHT", AppSettingsState().darkThemeMode)
    }

    @Test
    fun formattingHelpersWork() {
        assertEquals("₹12.30 Cr", FormatUtils.formatAmountLakh(1230.0))
        assertEquals("₹86.50 L", FormatUtils.formatAmountLakh(86.5))
        assertEquals("Non-monetary", FormatUtils.formatAmountLakh(0.0))
        assertEquals("AV", FormatUtils.initials("Arjun Verma"))
        assertEquals("MS", FormatUtils.initials("Dr. Meena Sharma"))
    }
}

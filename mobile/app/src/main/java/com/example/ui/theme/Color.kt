package com.example.ui.theme

import androidx.compose.ui.graphics.Color

// Audit Management System Signature Palette (Thistle Plum / Icy Blue / Petal Rose)
val Thistle50 = Color(0xFFF3EEF7)
val Thistle100 = Color(0xFFE8DDEE)
val Thistle200 = Color(0xFFD1BADE)
val Thistle300 = Color(0xFFBA98CD)
val Thistle400 = Color(0xFFA375BD)
val Thistle500 = Color(0xFF8B53AC)
val Thistle600 = Color(0xFF70428A)
val Thistle700 = Color(0xFF543267)
val Thistle800 = Color(0xFF382145)
val Thistle900 = Color(0xFF2A1836)
val Thistle950 = Color(0xFF140C18)

val Icy50 = Color(0xFFE6F3FF)
val Icy100 = Color(0xFFCDE7FE)
val Icy500 = Color(0xFF0488FB)
val Icy600 = Color(0xFF036DC9)
val Icy700 = Color(0xFF025197)

val Petal50 = Color(0xFFFFE5EF)
val Petal100 = Color(0xFFFFCCE0)
val Petal400 = Color(0xFFFF3381)
val Petal500 = Color(0xFFFF0062)
val Petal600 = Color(0xFFCC004E)

val CanvasLight = Color(0xFFEBE6F3)
val SurfaceLight = Color(0xFFFFFFFF)
val SurfaceSubtleLight = Color(0xFFF3EFFA)
val BorderLight = Color(0xFFD6CBE6)
val ShadowTintLight = Color(0xFF382145)
val TextPrimaryLight = Color(0xFF1E1329)
val TextSecondaryLight = Color(0xFF544363)
val TextMutedLight = Color(0xFF7B6C8A)

val CanvasDark = Color(0xFF100916)
val SurfaceDark = Color(0xFF21152C)
val SurfaceSubtleDark = Color(0xFF2D1E3B)
val BorderDark = Color(0xFF47315D)
val TextPrimaryDark = Color(0xFFF6F0FB)
val TextSecondaryDark = Color(0xFFCBBCD8)
val TextMutedDark = Color(0xFF9A87AA)

object AuditStatusColors {
    val Success = Color(0xFF0F9D6E)
    val SuccessSoft = Color(0xFFE7F6EF)
    val SuccessDark = Color(0xFF0B7F58)
    val SuccessOnDark = Color(0xFF5EEAD4)
    val SuccessSoftDark = Color(0xFF0F2E26)

    val Warning = Color(0xFFD97706)
    val WarningSoft = Color(0xFFFDF3E3)
    val WarningDark = Color(0xFFB45F06)
    val WarningOnDark = Color(0xFFFBBF24)
    val WarningSoftDark = Color(0xFF33220B)

    val Danger = Color(0xFFE0364F)
    val DangerSoft = Color(0xFFFFE9ED)
    val DangerDark = Color(0xFFC21F38)
    val DangerOnDark = Color(0xFFFF7A90)
    val DangerSoftDark = Color(0xFF3B121B)

    val Info = Color(0xFF036DC9)
    val InfoSoft = Color(0xFFE6F3FF)
    val InfoOnDark = Color(0xFF60B5FF)
    val InfoSoftDark = Color(0xFF0B253E)

    val Purple = Color(0xFF70428A)
    val PurpleSoft = Color(0xFFF3EEF7)
    val PurpleOnDark = Color(0xFFD1BADE)
    val PurpleSoftDark = Color(0xFF2E1B3D)

    val Rose = Color(0xFFCC004E)
    val RoseSoft = Color(0xFFFFE5EF)
    val RoseOnDark = Color(0xFFFF7EB0)
    val RoseSoftDark = Color(0xFF3A1024)

    val OfflineAccent = Color(0xFFF59E0B)
    val OfflineSurface = Color(0xFF2A1836)
}

data class PastelColorSet(
    val containerLight: Color,
    val iconBgLight: Color,
    val borderLight: Color,
    val inkLight: Color,
    val containerDark: Color,
    val iconBgDark: Color,
    val borderDark: Color,
    val inkDark: Color
)

object AuditPastelPalette {
    val Lavender = PastelColorSet(
        containerLight = Color(0xFFF4EEFB),
        iconBgLight = Color(0xFFE5D4F7),
        borderLight = Color(0xFFD9C3F0),
        inkLight = Color(0xFF663399),
        containerDark = Color(0xFF2A1C3C),
        iconBgDark = Color(0xFF3E2958),
        borderDark = Color(0xFF533975),
        inkDark = Color(0xFFD9B8FF)
    )
    val Sky = PastelColorSet(
        containerLight = Color(0xFFECF6FF),
        iconBgLight = Color(0xFFD2E9FF),
        borderLight = Color(0xFFBEDDFC),
        inkLight = Color(0xFF0A5CA8),
        containerDark = Color(0xFF13273E),
        iconBgDark = Color(0xFF1C3B5E),
        borderDark = Color(0xFF2A517D),
        inkDark = Color(0xFF7EC1FF)
    )
    val Apricot = PastelColorSet(
        containerLight = Color(0xFFFFF4E6),
        iconBgLight = Color(0xFFFFE4C4),
        borderLight = Color(0xFFF8D6AC),
        inkLight = Color(0xFFB35600),
        containerDark = Color(0xFF332211),
        iconBgDark = Color(0xFF4F3419),
        borderDark = Color(0xFF6A4622),
        inkDark = Color(0xFFFFC478)
    )
    val Rose = PastelColorSet(
        containerLight = Color(0xFFFFEDF3),
        iconBgLight = Color(0xFFFFD6E4),
        borderLight = Color(0xFFF8BFD3),
        inkLight = Color(0xFFB5174B),
        containerDark = Color(0xFF381624),
        iconBgDark = Color(0xFF542236),
        borderDark = Color(0xFF702E49),
        inkDark = Color(0xFFFF8BB2)
    )
    val Mint = PastelColorSet(
        containerLight = Color(0xFFEBF9F2),
        iconBgLight = Color(0xFFCFF3E2),
        borderLight = Color(0xFFB6E8D0),
        inkLight = Color(0xFF0A7551),
        containerDark = Color(0xFF112C23),
        iconBgDark = Color(0xFF1A4335),
        borderDark = Color(0xFF255B48),
        inkDark = Color(0xFF68E8B7)
    )
    val Periwinkle = PastelColorSet(
        containerLight = Color(0xFFEFF1FF),
        iconBgLight = Color(0xFFDBE0FF),
        borderLight = Color(0xFFC5CEFC),
        inkLight = Color(0xFF3D45B2),
        containerDark = Color(0xFF1B1F3F),
        iconBgDark = Color(0xFF2B3161),
        borderDark = Color(0xFF3C4482),
        inkDark = Color(0xFFA7B0FF)
    )
}


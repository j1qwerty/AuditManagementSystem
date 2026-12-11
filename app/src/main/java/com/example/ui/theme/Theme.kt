package com.example.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

private val LightColors = lightColorScheme(
    primary = Thistle600,
    onPrimary = Color.White,
    primaryContainer = Thistle50,
    onPrimaryContainer = Thistle800,
    secondary = Icy600,
    onSecondary = Color.White,
    secondaryContainer = Icy50,
    onSecondaryContainer = Icy700,
    tertiary = Petal600,
    onTertiary = Color.White,
    tertiaryContainer = Petal50,
    onTertiaryContainer = Petal600,
    background = CanvasLight,
    onBackground = TextPrimaryLight,
    surface = SurfaceLight,
    onSurface = TextPrimaryLight,
    surfaceVariant = SurfaceSubtleLight,
    onSurfaceVariant = TextSecondaryLight,
    surfaceContainerLowest = Color.White,
    surfaceContainerLow = Color(0xFFF7F4FC),
    surfaceContainer = SurfaceSubtleLight,
    surfaceContainerHigh = Color(0xFFE5DCF1),
    surfaceContainerHighest = Thistle100,
    outline = BorderLight,
    outlineVariant = Color(0xFFDFD5EC),
    error = AuditStatusColors.Danger,
    onError = Color.White,
    errorContainer = AuditStatusColors.DangerSoft,
    onErrorContainer = AuditStatusColors.DangerDark
)

private val DarkColors = darkColorScheme(
    primary = Thistle300,
    onPrimary = Thistle950,
    primaryContainer = Thistle800,
    onPrimaryContainer = Thistle50,
    secondary = Icy500,
    onSecondary = Color.White,
    secondaryContainer = Color(0xFF0A2A4A),
    onSecondaryContainer = Icy100,
    tertiary = Petal400,
    onTertiary = Color.White,
    tertiaryContainer = Color(0xFF4B0A25),
    onTertiaryContainer = Petal100,
    background = CanvasDark,
    onBackground = TextPrimaryDark,
    surface = SurfaceDark,
    onSurface = TextPrimaryDark,
    surfaceVariant = SurfaceSubtleDark,
    onSurfaceVariant = TextSecondaryDark,
    surfaceContainerLowest = Color(0xFF0D0712),
    surfaceContainerLow = SurfaceDark,
    surfaceContainer = SurfaceSubtleDark,
    surfaceContainerHigh = Color(0xFF352344),
    surfaceContainerHighest = Color(0xFF432D56),
    outline = BorderDark,
    outlineVariant = Color(0xFF523B6A),
    error = Color(0xFFFF6B81),
    onError = Color(0xFF3B0610),
    errorContainer = Color(0xFF56101F),
    onErrorContainer = Color(0xFFFFD9DF)
)

val AuditShapes = Shapes(
    extraSmall = RoundedCornerShape(6.dp),
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(14.dp),
    large = RoundedCornerShape(18.dp),
    extraLarge = RoundedCornerShape(24.dp)
)

@Composable
fun AuditManagerTheme(
    darkTheme: Boolean = false,
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        typography = Typography,
        shapes = AuditShapes,
        content = content
    )
}

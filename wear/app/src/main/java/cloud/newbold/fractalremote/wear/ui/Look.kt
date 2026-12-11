package cloud.newbold.fractalremote.wear.ui

import android.os.Build
import android.view.HapticFeedbackConstants
import android.view.View
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalViewConfiguration
import androidx.compose.ui.platform.ViewConfiguration
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import cloud.newbold.fractalremote.wear.model.rgb

/*
 * THE WATCH'S LOOK: the Apple Watch's colours, the sizes a round screen
 * leaves room for, and the tap a finger feels. Every page draws from here, so
 * the two watches read as one app.
 */

/** The app's own green: lit, in tune (Pages.swift `signal`). */
val Signal = Color(0xFF5CD978)
/** Quick edit's amber (#F5A623): the outline of the knob the crown turns, and its value. */
val Amber = Color(0xFFF5A623)
/** A tile that is not lit: white at 14%, as on the Apple Watch. */
val Unlit = Color.White.copy(alpha = 0.14f)
/** Words that say what something is rather than what to tap: the Apple Watch's secondary grey. */
val Quiet = Color(0xFFAEAEB2)
/** Start tuning's words on the green, and Stop tuning's red words on a red-tinted fill (Pages.swift). */
val StartInk = Color(0xFF06210E)
val StopInk = Color(0xFFFF6961)
val StopFill = Color(0xFFFF453A).copy(alpha = 0.28f)

/** A colour the phone sends ("#c0392b"), or `fallback` for anything that is not one. */
fun phoneColour(hex: String, fallback: Color): Color =
    rgb(hex)?.let { Color(it.r.toFloat(), it.g.toFloat(), it.b.toFloat()) } ?: fallback

/** A tile's corners, the Apple Watch's 8 points. */
val TileShape = RoundedCornerShape(8.dp)

/*
 * HOW LONG A HOLD IS: 450 ms, the phone's own (Tile.js delayLongPress) and
 * the Apple Watch's (Pages.swift, 0.45 s). test/wear-link.mjs holds the three
 * to one another.
 */
const val WEAR_HOLD_MS = 450L

/*
 * THE ROOM A ROUND SCREEN LEAVES. A round watch's corners are not there, so a
 * page keeps what matters inside the square drawn in the circle (its side
 * about 0.707 of the width), and lays only a heading or a short line in the
 * curved bands above and below it, where a narrow line still fits. A square
 * watch keeps a small margin all round.
 */
data class Room(
    /** The whole screen's width, in dp. */
    val width: Dp,
    val height: Dp,
    val round: Boolean
) {
    /** How far in from each side the square inside the circle starts. */
    val inset: Dp get() = if (round) width * ((1f - 0.7071f) / 2f) else 8.dp
    /** The square inside the circle (the whole screen, less a margin, on a square watch). */
    val square: Dp get() = width - inset * 2
    /** Padding that keeps a page inside the square. */
    val padding: PaddingValues get() = PaddingValues(horizontal = inset, vertical = inset)
}

@Composable
fun room(): Room {
    val c = LocalConfiguration.current
    return Room(c.screenWidthDp.dp, c.screenHeightDp.dp, c.isScreenRound)
}

/** The tap a finger feels on every button: the system's own confirm, as the Apple Watch plays its click. */
fun View.tapFelt() {
    performHapticFeedback(if (Build.VERSION.SDK_INT >= 30) HapticFeedbackConstants.CONFIRM else HapticFeedbackConstants.VIRTUAL_KEY)
}

/** One tick of a knob turned by the crown or bezel: the finest the watch has. */
fun View.tickFelt() {
    performHapticFeedback(if (Build.VERSION.SDK_INT >= 34) HapticFeedbackConstants.SEGMENT_FREQUENT_TICK else HapticFeedbackConstants.CLOCK_TICK)
}

/** Everything under it takes a hold after WEAR_HOLD_MS, not the system's own time. */
@Composable
fun HoldTime(content: @Composable () -> Unit) {
    val base = LocalViewConfiguration.current
    val ours = object : ViewConfiguration by base {
        override val longPressTimeoutMillis: Long get() = WEAR_HOLD_MS
    }
    CompositionLocalProvider(LocalViewConfiguration provides ours) { content() }
}

/*
 * ONE TILE: a scene, a pedal, a channel. Drawn by hand rather than with the
 * system's Button, whose least height (52 dp) and padding would not let three
 * pedals sit in a row on a small round watch, as they do on the Apple Watch.
 * The whole tile takes the tap and the hold, off as well as on: a tile that
 * answered only where something is drawn left most of an off pedal dead.
 */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun Tile(
    modifier: Modifier = Modifier,
    fill: Color,
    outline: Color? = null,
    enabled: Boolean = true,
    onClick: () -> Unit,
    onLongClick: (() -> Unit)? = null,
    onLongClickLabel: String? = null,
    shape: Shape = TileShape,
    content: @Composable BoxScope.() -> Unit
) {
    Box(
        modifier = modifier
            .clip(shape)
            .background(fill, shape)
            .let { if (outline != null) it.border(2.dp, outline, shape) else it }
            .combinedClickable(
                enabled = enabled,
                role = Role.Button,
                onClick = onClick,
                onLongClick = onLongClick,
                onLongClickLabel = onLongClickLabel
            ),
        contentAlignment = Alignment.Center,
        content = content
    )
}

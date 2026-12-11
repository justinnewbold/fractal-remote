package cloud.newbold.fractalremote.wear.ui

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.dp
import cloud.newbold.fractalremote.wear.model.watchEdgeRadius
import kotlinx.coroutines.delay

/*
 * THE BEAT, ON THE EDGE OF THE WATCH (FractalWatchApp.swift, EdgeBeat).
 *
 * "Same thing if we can have the watch outside edge flash with the same as the
 * tempo" (Justin, 12 November 2026): a green line round the edge of the
 * screen, lit on every beat the wrist's metronome taps and gone before the
 * next. On a round watch it is a circle; on a square one a rectangle with the
 * screen's own corners, as nearly as its width tells (watchEdgeRadius). It is
 * drawn over every page and takes no touch, so it never comes between a thumb
 * and a button, and a screen reader is told nothing of it.
 *
 * `beat` counts the beats: each new one lights it at once, holds it EDGE_HELD_MS
 * and fades it over EDGE_FADE_MS (on and fading in one breath would be drawn
 * as never lit). `held` keeps it lit, for the screenshot of it.
 */
const val EDGE_HELD_MS = 40L
const val EDGE_FADE_MS = 160

@Composable
fun EdgeLight(beat: Int, round: Boolean, held: Boolean = false) {
    val lit = remember { Animatable(if (held) 1f else 0f) }
    LaunchedEffect(beat, held) {
        if (held) {
            lit.snapTo(1f)
            return@LaunchedEffect
        }
        if (beat == 0) return@LaunchedEffect
        lit.snapTo(1f)
        delay(EDGE_HELD_MS)
        lit.animateTo(0f, tween(EDGE_FADE_MS, easing = LinearOutSlowInEasing))
    }
    Canvas(Modifier.fillMaxSize().clearAndSetSemantics { }) {
        val a = lit.value
        if (a <= 0f) return@Canvas
        val line = 6.dp.toPx()
        val colour = Color(0xFF34C759).copy(alpha = a)
        if (round) {
            drawCircle(colour, radius = size.minDimension / 2 - line / 2, style = Stroke(width = line))
        } else {
            val r = watchEdgeRadius(size.width.toDouble() / density).toFloat() * density
            drawRoundRect(
                colour,
                topLeft = Offset(line / 2, line / 2),
                size = Size(size.width - line, size.height - line),
                cornerRadius = CornerRadius(r),
                style = Stroke(width = line)
            )
        }
    }
}

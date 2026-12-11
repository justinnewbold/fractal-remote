package cloud.newbold.fractalremote.wear.ui

import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke

/*
 * THE FEW SMALL DRAWINGS THE PAGES NEED, drawn here in lines rather than
 * taken from an icon set: a chevron for Previous and Next, a metronome for
 * Tap, a tuning fork for Start tuning, and a phone for the waiting page. The
 * app's own drawings, and no extra library in the watch app for four
 * pictures. None of them is anybody's logo.
 */

/** A chevron pointing left (`left`) or right, for Previous and Next preset. */
@Composable
fun Chevron(left: Boolean, color: Color, modifier: Modifier) {
    Canvas(modifier) {
        val w = size.width
        val h = size.height
        val p = Path().apply {
            if (left) {
                moveTo(w * 0.62f, h * 0.2f); lineTo(w * 0.32f, h * 0.5f); lineTo(w * 0.62f, h * 0.8f)
            } else {
                moveTo(w * 0.38f, h * 0.2f); lineTo(w * 0.68f, h * 0.5f); lineTo(w * 0.38f, h * 0.8f)
            }
        }
        drawPath(p, color, style = Stroke(width = w * 0.12f, cap = StrokeCap.Round, join = StrokeJoin.Round))
    }
}

/** A metronome: its body, a triangle, and its arm leaning to one side. */
@Composable
fun MetronomeMark(color: Color, modifier: Modifier) {
    Canvas(modifier) {
        val w = size.width
        val h = size.height
        val line = w * 0.1f
        val body = Path().apply {
            moveTo(w * 0.35f, h * 0.1f); lineTo(w * 0.65f, h * 0.1f); lineTo(w * 0.85f, h * 0.9f); lineTo(w * 0.15f, h * 0.9f); close()
        }
        drawPath(body, color, style = Stroke(width = line, join = StrokeJoin.Round))
        drawLine(color, Offset(w * 0.5f, h * 0.75f), Offset(w * 0.8f, h * 0.2f), strokeWidth = line, cap = StrokeCap.Round)
    }
}

/** A tuning fork: two tines over a stem. */
@Composable
fun TuningFork(color: Color, modifier: Modifier) {
    Canvas(modifier) {
        val w = size.width
        val h = size.height
        val line = w * 0.11f
        val fork = Path().apply {
            moveTo(w * 0.32f, h * 0.08f); lineTo(w * 0.32f, h * 0.45f)
            quadraticTo(w * 0.32f, h * 0.62f, w * 0.5f, h * 0.62f)
            quadraticTo(w * 0.68f, h * 0.62f, w * 0.68f, h * 0.45f)
            lineTo(w * 0.68f, h * 0.08f)
        }
        drawPath(fork, color, style = Stroke(width = line, cap = StrokeCap.Round, join = StrokeJoin.Round))
        drawLine(color, Offset(w * 0.5f, h * 0.62f), Offset(w * 0.5f, h * 0.94f), strokeWidth = line, cap = StrokeCap.Round)
    }
}

/** A phone, standing: what the waiting page is waiting for. */
@Composable
fun PhoneMark(color: Color, modifier: Modifier) {
    Canvas(modifier) {
        val w = size.width
        val h = size.height
        val line = w * 0.08f
        drawRoundRect(
            color,
            topLeft = Offset(w * 0.25f, h * 0.06f),
            size = Size(w * 0.5f, h * 0.88f),
            cornerRadius = CornerRadius(w * 0.1f),
            style = Stroke(width = line)
        )
        drawLine(color, Offset(w * 0.42f, h * 0.84f), Offset(w * 0.58f, h * 0.84f), strokeWidth = line, cap = StrokeCap.Round)
    }
}

/** An arrow into a tray: "update this watch". */
@Composable
fun UpdateMark(color: Color, modifier: Modifier) {
    Canvas(modifier) {
        val w = size.width
        val h = size.height
        val line = w * 0.08f
        drawCircle(color, radius = w * 0.44f, style = Stroke(width = line))
        drawLine(color, Offset(w * 0.5f, h * 0.24f), Offset(w * 0.5f, h * 0.7f), strokeWidth = line, cap = StrokeCap.Round)
        val head = Path().apply { moveTo(w * 0.32f, h * 0.53f); lineTo(w * 0.5f, h * 0.72f); lineTo(w * 0.68f, h * 0.53f) }
        drawPath(head, color, style = Stroke(width = line, cap = StrokeCap.Round, join = StrokeJoin.Round))
    }
}

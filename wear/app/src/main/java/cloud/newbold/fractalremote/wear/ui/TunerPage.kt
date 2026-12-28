package cloud.newbold.fractalremote.wear.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.keepScreenOn
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.invisibleToUser
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material3.Text
import cloud.newbold.fractalremote.wear.model.WatchCommand
import cloud.newbold.fractalremote.wear.model.WatchState
import cloud.newbold.fractalremote.wear.model.Words
import cloud.newbold.fractalremote.wear.model.needleOffset

/*
 * THE TUNER (Pages.swift TunerPage, the Apple Watch's option B).
 *
 * THE SCREEN SAYS WHAT THE TUNER IS; THE BUTTONS SAY WHAT A TAP WILL DO.
 * Off: TUNER, small, then "Off", big and grey, then one large green button,
 * "Start tuning". On: the note, the needle, the cents, and a red "Stop
 * tuning". Never "Tuner on" or "Tuner off" as a button's words: those read as
 * the state.
 *
 * And on the unit alone (`tuner.onUnit`): "On the unit" and the same red Stop.
 *
 * Off until tapped, never started by being swiped to: a unit set to mute
 * while it tunes is not muted by a swipe past. Leaving the page turns it off
 * again unless the phone says it stays on (Root, watchTunerStopsOnLeaving).
 *
 * THE SCREEN IS KEPT ON WHILE THE TUNER IS ON AND ITS PAGE IS SHOWING
 * (`showing`): a guitarist tuning does not touch the watch, and a screen gone
 * to the watch face mid-string is no tuner. Anywhere else the watch sleeps as
 * it always does.
 */
@Composable
fun TunerPage(state: WatchState, send: (WatchCommand) -> Unit, reachable: Boolean, showing: Boolean) {
    val view = LocalView.current
    val tuner = state.tuner
    fun ask(on: Boolean) {
        view.tapFelt()
        send(WatchCommand.Tuner(on))
    }
    FixedPage(if (tuner.on && tuner.onUnit != true) null else Words.TUNER) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .then(if (tuner.on && tuner.onUnit != true && showing) Modifier.keepScreenOn() else Modifier),
            verticalArrangement = Arrangement.SpaceEvenly,
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            if (tuner.on && tuner.onUnit == true) {
                /* Shown on the unit alone, by the phone's choice: where it is, and the way to stop it. No needle: nothing here is reading the string. */
                Text(
                    text = Words.TUNER_ON_UNIT,
                    color = Color.White,
                    fontSize = 24.sp,
                    fontWeight = FontWeight.Bold,
                    textAlign = TextAlign.Center
                )
                Capsule(fill = StopFill, enabled = reachable, tall = 44, onClick = { ask(false) }) {
                    Text(Words.STOP_TUNING, color = StopInk, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                }
            } else if (tuner.on) {
                val live = tuner.note.isNotEmpty()
                Text(
                    text = if (live) tuner.note else Words.NO_NUMBER,
                    color = if (tuner.inTune) Signal else Color.White,
                    fontSize = 46.sp,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1
                )
                Needle(cents = tuner.cents, live = live, inTune = tuner.inTune, modifier = Modifier.fillMaxWidth().height(14.dp))
                Text(
                    text = if (live) Words.cents(tuner.cents) else Words.PLAY_A_STRING,
                    color = Quiet,
                    fontSize = 13.sp
                )
                Capsule(fill = StopFill, enabled = reachable, tall = 44, onClick = { ask(false) }) {
                    Text(Words.STOP_TUNING, color = StopInk, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                }
            } else {
                Text(
                    text = Words.TUNER_OFF,
                    modifier = Modifier.semantics { contentDescription = Words.TUNER_OFF_SPOKEN },
                    color = Quiet,
                    fontSize = 26.sp,
                    fontWeight = FontWeight.ExtraBold
                )
                Capsule(fill = Signal, enabled = reachable, tall = 52, onClick = { ask(true) }) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        TuningFork(StartInk, Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text(Words.START_TUNING, color = StartInk, fontSize = 15.sp, fontWeight = FontWeight.Bold, maxLines = 1)
                    }
                }
            }
        }
    }
}

/** A full-width button with round ends: how a button that starts or ends something reads on a watch. */
@Composable
private fun Capsule(fill: Color, enabled: Boolean, tall: Int, onClick: () -> Unit, content: @Composable () -> Unit) {
    Tile(
        modifier = Modifier.fillMaxWidth().height(tall.dp),
        fill = if (enabled) fill else fill.copy(alpha = fill.alpha * 0.5f),
        enabled = enabled,
        onClick = onClick,
        shape = CircleShape
    ) { content() }
}

/** How far off the note is: a line, a mark at its middle, and the needle, green in tune and orange out. */
@Composable
private fun Needle(cents: Int, live: Boolean, inTune: Boolean, modifier: Modifier) {
    Canvas(modifier.clearAndSetSemantics { invisibleToUser() }) {
        val w = size.width
        val h = size.height
        val track = 4.dp.toPx()
        drawRoundRect(Color.White.copy(alpha = 0.15f), Offset(0f, (h - track) / 2), Size(w, track), CornerRadius(track / 2))
        val mark = 2.dp.toPx()
        drawRect(Color.White.copy(alpha = 0.5f), Offset(w / 2 - mark / 2, 0f), Size(mark, h))
        if (live) {
            val needle = 6.dp.toPx()
            val x = w / 2 + needleOffset(cents).toFloat() * (w / 2 - needle / 2)
            drawRoundRect(if (inTune) Signal else Color(0xFFFF9F0A), Offset(x - needle / 2, 0f), Size(needle, h), CornerRadius(needle / 2))
        }
    }
}

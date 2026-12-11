package cloud.newbold.fractalremote.wear.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.clickable
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.rotary.onRotaryScrollEvent
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material3.Text
import cloud.newbold.fractalremote.wear.model.WATCH_KNOBS_ASKS
import cloud.newbold.fractalremote.wear.model.WATCH_KNOBS_ASK_MS
import cloud.newbold.fractalremote.wear.model.WATCH_KNOB_SETTLE_MS
import cloud.newbold.fractalremote.wear.model.WatchCommand
import cloud.newbold.fractalremote.wear.model.WatchKnob
import cloud.newbold.fractalremote.wear.model.WatchPedal
import cloud.newbold.fractalremote.wear.model.WatchQuick
import cloud.newbold.fractalremote.wear.model.Words
import cloud.newbold.fractalremote.wear.model.watchKnobAt
import cloud.newbold.fractalremote.wear.model.watchKnobPicked
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/*
 * QUICK EDIT: a pedal held, where the phone offers it (Pages.swift
 * QuickSheet, the Apple Watch's mockup B). The block's name, its channels in
 * ONE row (the one it is on lit green), then a list of its knobs, a name and
 * a value to a row. A tap picks a row (an amber outline, its value amber) and
 * THE CROWN OR THE BEZEL TURNS THE PICKED KNOB, with a tick felt at every
 * hundredth of its travel; the first is picked when the screen opens. The
 * list moves with a finger, since the crown is the knob's.
 *
 * THE KNOBS ARE THE PHONE'S. The screen asks for them as it opens and says
 * when it closes; until they come it says it is reading. The first ask may be
 * the one that woke the phone and was lost, so it asks again every
 * WATCH_KNOBS_ASK_MS, WATCH_KNOBS_ASKS times in all, and once more whenever
 * the app comes back to the front (`resumes`). A block with none is its
 * channels alone.
 *
 * A turn is shown at once and sent at most ten times a second, the last
 * always, and the phone's own words come back a second and a half after the
 * last turn (KnobTurns). A channel picked closes the screen, as on the Apple
 * Watch: each channel has its own settings, and the knobs read were the old
 * channel's.
 */
@Composable
fun QuickScreen(
    pedal: WatchPedal,
    lit: String?,
    quick: WatchQuick?,
    reachable: Boolean,
    send: (WatchCommand) -> Unit,
    pick: (String) -> Unit,
    resumes: Int = 0,
    clock: () -> Long = { System.currentTimeMillis() }
) {
    val view = LocalView.current
    val scope = rememberCoroutineScope()
    val turns = remember { KnobTurns(clock) }
    val dial = remember { KnobDial() }
    /* Counts every change to `turns`, which is a plain map: the screen is drawn again from it. */
    var changed by remember { mutableIntStateOf(0) }
    var chosen by remember { mutableStateOf<String?>(null) }
    var waiting by remember { mutableStateOf(true) }
    /* What the dial was last put at, so a move from anything but the crown puts it there again. */
    var dialAt by remember { mutableStateOf<Pair<String, Double>?>(null) }
    var settling by remember { mutableStateOf<Job?>(null) }
    val focus = remember { FocusRequester() }
    val latestQuick by rememberUpdatedState(quick)
    val latestSend by rememberUpdatedState(send)

    val knobs = quick?.knobs.orEmpty()
    changed.let { }
    val picked = watchKnobPicked(knobs, chosen)

    fun place(knob: WatchKnob): Double = knob.place(turns.turned[knob.key])

    fun sendKnob(key: String) {
        val at = turns.turned[key] ?: return
        turns.sent(key, at)
        latestSend(WatchCommand.Knob(pedal.id, key, at))
    }

    fun sendUnsent() {
        for (key in turns.unsent().keys) sendKnob(key)
    }

    fun move(knob: WatchKnob, to: Double) {
        val at = watchKnobAt(to)
        if (at == place(knob)) return
        val now = turns.move(knob.key, at)
        changed++
        if (now != null) {
            sendKnob(now)
        } else {
            scope.launch {
                delay(turns.owedWait())
                turns.owedDue()?.let { sendKnob(it) }
            }
        }
        settling?.cancel()
        settling = scope.launch {
            delay(WATCH_KNOB_SETTLE_MS)
            if (turns.settled()) {
                sendUnsent()
                turns.handBack()
                changed++
            }
        }
    }

    fun turnBy(px: Float) {
        val knob = picked ?: return
        val shown = place(knob)
        if (dialAt != knob.key to shown) dial.set(shown)
        val turn = dial.turn(px)
        if (turn.ticks > 0) view.tickFelt()
        dialAt = knob.key to turn.at
        move(knob, turn.at)
    }

    fun choose(knob: WatchKnob) {
        view.tapFelt()
        sendUnsent()
        chosen = knob.key
        focus.requestFocus()
    }

    /* Ask for the knobs as it opens, and again while they have not come, and afresh each time the app comes back. */
    LaunchedEffect(resumes) {
        waiting = true
        var left = WATCH_KNOBS_ASKS
        while (latestQuick == null && left > 0) {
            left -= 1
            latestSend(WatchCommand.Knobs(pedal.id))
            delay(WATCH_KNOBS_ASK_MS)
        }
        if (latestQuick == null) waiting = false
    }
    /* Closing: whatever the last turn left unsent goes, and the phone is told the screen is shut. */
    DisposableEffect(Unit) {
        onDispose {
            sendUnsent()
            latestSend(WatchCommand.Knobs(null))
        }
    }
    LaunchedEffect(Unit) { focus.requestFocus() }

    ScrollPage(
        modifier = Modifier
            .onRotaryScrollEvent { e ->
                turnBy(e.verticalScrollPixels)
                true
            }
            .focusRequester(focus)
            .focusable()
    ) {
        Text(
            text = pedal.name,
            modifier = Modifier.fillMaxWidth(),
            color = Color.White,
            fontSize = 15.sp,
            fontWeight = FontWeight.SemiBold,
            textAlign = TextAlign.Center,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
        Row(Modifier.fillMaxWidth().height(40.dp), horizontalArrangement = Arrangement.spacedBy(GAP)) {
            for (name in pedal.channels.orEmpty()) {
                ChannelTile(name, name == lit, reachable, 17, Modifier.weight(1f).fillMaxSize()) { pick(name) }
            }
        }
        if (knobs.isNotEmpty()) {
            for (knob in knobs) {
                KnobRow(
                    knob = knob,
                    value = knob.shown(turns.turned[knob.key]),
                    place = place(knob),
                    on = knob.key == picked?.key,
                    enabled = reachable,
                    tap = { choose(knob) },
                    step = { by -> move(knob, place(knob) + by) }
                )
            }
        } else if (waiting && quick == null) {
            Footnote(Words.reading(pedal.name))
        }
    }
}

/*
 * One knob's row: its name on the left, its value on the right; picked, an
 * amber outline and an amber value. A screen reader hears the name and the
 * value, and can move it a hundredth at a time (the crown is the screen
 * reader's while it is on).
 */
@Composable
private fun KnobRow(
    knob: WatchKnob,
    value: String,
    place: Double,
    on: Boolean,
    enabled: Boolean,
    tap: () -> Unit,
    step: (Double) -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .height(ROW_TALL)
            .clip(TileShape)
            .background(if (on) Amber.copy(alpha = 0.2f) else Color.White.copy(alpha = 0.1f), TileShape)
            .border(if (on) 1.5.dp else 0.dp, if (on) Amber else Color.Transparent, TileShape)
            .clickable(enabled = enabled, onClick = tap)
            .semantics(mergeDescendants = true) {
                contentDescription = knob.name ?: ""
                stateDescription = value
                selected = on
                progressBarRangeInfo = ProgressBarRangeInfo(place.toFloat(), 0f..1f, steps = 99)
                setProgress { target ->
                    step(target - place)
                    true
                }
            }
            .padding(horizontal = 8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = knob.name ?: "",
            modifier = Modifier.weight(1f),
            color = Color.White,
            fontSize = 14.sp,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
        Spacer(Modifier.width(4.dp))
        Text(
            text = value,
            color = if (on) Amber else Color.White.copy(alpha = 0.8f),
            fontSize = 13.sp,
            fontWeight = FontWeight.SemiBold,
            fontFamily = FontFamily.Monospace,
            maxLines = 1
        )
    }
}

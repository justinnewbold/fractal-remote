package cloud.newbold.fractalremote.wear.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material3.Text
import cloud.newbold.fractalremote.wear.model.WatchCommand
import cloud.newbold.fractalremote.wear.model.WatchPedal
import cloud.newbold.fractalremote.wear.model.WatchState
import cloud.newbold.fractalremote.wear.model.Words
import cloud.newbold.fractalremote.wear.model.fewTiles
import cloud.newbold.fractalremote.wear.model.grownSize
import cloud.newbold.fractalremote.wear.model.pedalColumns
import cloud.newbold.fractalremote.wear.model.pedalHoldLine
import cloud.newbold.fractalremote.wear.model.tileRows

/*
 * PEDALS (Pages.swift PedalsPage). Play's own pedals: lit in the block's
 * colour when on, an outline in it when off. A tap switches it at once on the
 * wrist, and the phone's answer confirms it (Pending).
 *
 * A HOLD (450 ms, the phone's and the Apple Watch's) opens the pedal's
 * channels, or quick edit where the phone offers it (the picture's
 * `quickEdit`): `onHold`, which the app answers by opening that screen over
 * the pages. Only a pedal with a choice to make (two channels or more) has a
 * hold at all. The line under the pedals says which a hold does
 * (pedalHoldLine).
 *
 * An AM4's amp says its boost under its name, in Play's own words; the word
 * waits for the phone's answer after a tap or a channel picked, rather than
 * saying the old boost under the new light.
 *
 * Four or fewer share the square inside the circle, two across, their letters
 * growing with them; five or more are three across, a fingertip tall, on a
 * page that scrolls.
 */
@Composable
fun PedalsPage(
    state: WatchState,
    send: (WatchCommand) -> Unit,
    reachable: Boolean,
    channels: Pending<Int, String>,
    onHold: (Int) -> Unit,
    clock: () -> Long = { System.currentTimeMillis() }
) {
    val onOff = remember { Pending<Int, Boolean>(clock) }
    /* A new picture of the pedals: what the wrist was showing ahead of the phone goes. */
    LaunchedEffect(state.pedals) {
        onOff.forget()
        channels.forget()
    }
    val view = LocalView.current

    fun press(pedal: WatchPedal) {
        val on = onOff.get(pedal.id) ?: pedal.on
        view.tapFelt()
        val stamp = onOff.hold(pedal.id, !on)
        send(WatchCommand.Pedal(pedal.id, !on))
        view.postDelayed({ onOff.release(pedal.id, stamp) }, WATCH_PENDING_MS)
    }

    fun hold(pedal: WatchPedal) {
        if (!pedal.canPickChannel) return
        view.tapFelt()
        onHold(pedal.id)
    }

    /** What the tile shows: the phone's word, or none while the wrist is ahead of it. */
    fun wordNow(pedal: WatchPedal): String? {
        if (onOff.get(pedal.id) != null) return null
        val picked = channels.get(pedal.id)
        if (picked != null && picked != pedal.channel) return null
        return pedal.wordLine
    }

    @Composable
    fun tile(pedal: WatchPedal, tall: Dp, modifier: Modifier) = PedalTile(
        pedal = pedal,
        on = onOff.get(pedal.id) ?: pedal.on,
        channel = channels.get(pedal.id) ?: pedal.channel,
        word = wordNow(pedal),
        tall = tall,
        enabled = reachable,
        modifier = modifier,
        press = { press(pedal) },
        hold = { hold(pedal) }
    )

    val count = state.pedals.size
    /* The line under the pedals is drawn only where a hold does something, or where there are none to say so. */
    val footed = count == 0 || state.pedals.any { it.canPickChannel }
    if (fewTiles(count)) {
        FixedPage(Words.PEDALS) {
            val columns = pedalColumns(count)
            val rows = tileRows(count, columns)
            /* Two lines of the footnote, which a 192 dp watch needs for "Hold a pedal for its channels." */
            val foot = if (footed) 44.dp else 0.dp
            val tall = (maxHeight - foot - GAP * (rows.size - 1)) / rows.size
            Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.spacedBy(GAP)) {
                for (row in rows) {
                    Row(Modifier.fillMaxWidth().weight(1f), horizontalArrangement = Arrangement.spacedBy(GAP)) {
                        for (index in row) {
                            if (index == null) Spacer(Modifier.weight(1f))
                            else tile(state.pedals[index], tall, Modifier.weight(1f).fillMaxSize())
                        }
                    }
                }
                if (footed) Footnote(pedalHoldLine(state.quickEdit), Modifier.height(foot - GAP))
            }
        }
    } else {
        ScrollPage {
            Heading(Words.PEDALS)
            if (count == 0) Footnote(Words.NO_PEDALS)
            for (row in tileRows(count, 3)) {
                Row(Modifier.fillMaxWidth().height(ROW_TALL), horizontalArrangement = Arrangement.spacedBy(GAP)) {
                    for (index in row) {
                        if (index == null) Spacer(Modifier.weight(1f))
                        else tile(state.pedals[index], ROW_TALL, Modifier.weight(1f).fillMaxSize())
                    }
                }
            }
            if (count > 0 && footed) Footnote(pedalHoldLine(state.quickEdit))
        }
    }
}

/*
 * One pedal: its short name in monospace, its word (an AM4 amp's boost) under
 * it, the channel it is on in the top corner. A screen reader hears it as the
 * phone says it ("Drive 1, on, channel B") and is offered Channels as an
 * action where a hold would open them.
 */
@Composable
private fun PedalTile(
    pedal: WatchPedal,
    on: Boolean,
    channel: String?,
    word: String?,
    tall: Dp,
    enabled: Boolean,
    modifier: Modifier,
    press: () -> Unit,
    hold: () -> Unit
) {
    val hue = phoneColour(pedal.fill, Color.Gray)
    val ink = if (on) phoneColour(pedal.ink, Color.White) else hue
    /* The phone says "" for a channel the unit has not told it: no letter, rather than an empty one. */
    val letter = channel?.takeIf { it.isNotEmpty() }
    val t = tall.value.toDouble()
    val spoken = Words.pedalSpoken(pedal.name, on, word, letter)
    Tile(
        modifier = modifier.clearAndSetSemantics {
            contentDescription = spoken
            role = Role.Button
            onClick { press(); true }
            if (pedal.canPickChannel) customActions = listOf(CustomAccessibilityAction(Words.CHANNELS_ACTION) { hold(); true })
        },
        fill = if (on) hue else Color.Transparent,
        outline = if (on) null else hue,
        enabled = enabled,
        onClick = press,
        onLongClick = if (pedal.canPickChannel) hold else null,
        onLongClickLabel = if (pedal.canPickChannel) Words.CHANNELS_ACTION else null
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                text = pedal.short,
                color = ink,
                fontSize = grownSize(t, share = 0.3, least = 13.0, most = 24.0).sp,
                fontWeight = FontWeight.Bold,
                fontFamily = FontFamily.Monospace,
                maxLines = 1
            )
            if (word != null) {
                Text(
                    text = word,
                    modifier = Modifier.padding(horizontal = 3.dp),
                    color = ink,
                    fontSize = grownSize(t, share = 0.17, least = SMALLEST_TEXT.value.toDouble(), most = 15.0).sp,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
        if (letter != null) {
            Box(Modifier.fillMaxSize().padding(top = 2.dp, end = 5.dp), contentAlignment = Alignment.TopEnd) {
                Text(
                    text = letter,
                    color = ink,
                    fontSize = grownSize(t, share = 0.14, least = SMALLEST_TEXT.value.toDouble(), most = 14.0).sp,
                    fontWeight = FontWeight.Bold
                )
            }
        }
    }
}

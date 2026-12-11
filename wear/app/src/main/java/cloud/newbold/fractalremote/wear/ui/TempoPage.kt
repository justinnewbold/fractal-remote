package cloud.newbold.fractalremote.wear.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material3.SwitchButton
import androidx.wear.compose.material3.Text
import cloud.newbold.fractalremote.wear.model.WatchCommand
import cloud.newbold.fractalremote.wear.model.WatchState
import cloud.newbold.fractalremote.wear.model.Words
import cloud.newbold.fractalremote.wear.model.tempoNumber

/*
 * TEMPO (Pages.swift TempoPage): the tempo as a big number, one Tap button,
 * and the metronome's tap on the wrist.
 *
 * TAP IS THE PHONE'S OWN TAP BUTTON: each press asks the phone for one tap of
 * it, and the number that comes back is the one its Tap button shows. With no
 * tempo known the number is a dash and the button still taps. Where the
 * phone's Tap sends nothing for this unit or this connection, the picture
 * says so (`tap` false, with the phone's own sentence in `why`): the button
 * is dimmed and the sentence is under it. The watch never decides that.
 *
 * THE SWITCH is the metronome's "Tap on the watch" from the phone's Settings,
 * and only that: it does not start the metronome, which is the phone's to
 * start. With the switch on and the metronome off nothing taps, and the page
 * says which.
 *
 * It scrolls, because the phone's sentence can run to four lines on a small
 * watch.
 */
@Composable
fun TempoPage(state: WatchState, send: (WatchCommand) -> Unit, reachable: Boolean) {
    val view = LocalView.current
    val tempo = state.tempo
    val canTap = tempo?.tap == true
    val why = tempo?.why.orEmpty()
    val number = tempoNumber(tempo?.bpm)
    val spoken = if (number == Words.NO_NUMBER) Words.NO_TEMPO_SPOKEN else Words.bpmSpoken(number)
    ScrollPage {
        Row(
            modifier = Modifier.clearAndSetSemantics { contentDescription = spoken },
            verticalAlignment = Alignment.Bottom
        ) {
            Text(text = number, color = Color.White, fontSize = 40.sp, fontWeight = FontWeight.Bold, maxLines = 1)
            Spacer(Modifier.width(4.dp))
            Text(text = Words.BPM, color = Quiet, fontSize = SMALLEST_TEXT, modifier = Modifier.padding(bottom = 8.dp))
        }
        Tile(
            modifier = Modifier.fillMaxWidth().height(56.dp).semantics { contentDescription = Words.TAP_SPOKEN },
            fill = if (canTap && reachable) Color.White.copy(alpha = 0.2f) else Color.White.copy(alpha = 0.07f),
            enabled = canTap && reachable,
            onClick = {
                view.tapFelt()
                send(WatchCommand.Tap)
            }
        ) {
            val ink = if (canTap) Color.White else Color.White.copy(alpha = 0.35f)
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
                MetronomeMark(ink, Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text(text = Words.TAP, color = ink, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
            }
        }
        if (!canTap && why.isNotEmpty()) Footnote(why)
        SwitchButton(
            checked = tempo?.wrist == true,
            onCheckedChange = { on -> send(WatchCommand.Wrist(on)) },
            modifier = Modifier.fillMaxWidth(),
            enabled = tempo != null && reachable,
            label = { Text(Words.WRIST_METRONOME, fontSize = 14.sp, maxLines = 2) }
        )
        if (tempo?.wrist == true && tempo.running != true) Footnote(Words.METRONOME_OFF)
    }
}

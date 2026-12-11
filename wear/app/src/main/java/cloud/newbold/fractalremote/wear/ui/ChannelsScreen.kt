package cloud.newbold.fractalremote.wear.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material3.Text
import cloud.newbold.fractalremote.wear.model.WatchPedal
import cloud.newbold.fractalremote.wear.model.Words
import cloud.newbold.fractalremote.wear.model.tileRows

/*
 * A PEDAL'S CHANNELS, opened by holding it where the phone does not offer
 * quick edit (Pages.swift ChannelsSheet). The one it is on lit green, as the
 * scenes are; a tap on another switches it, and the screen closes, as the
 * phone's own sheet does. Each channel keeps its own settings.
 *
 * It opens over the pages, so a swipe from the left edge closes it, as every
 * screen over another does on Wear OS. And it closes itself when the pedal or
 * its channels leave the picture, or another preset is loaded (Root).
 */
@Composable
fun ChannelsScreen(pedal: WatchPedal, lit: String?, reachable: Boolean, pick: (String) -> Unit) {
    val names = pedal.channels.orEmpty()
    FixedPage(Words.CHANNEL) {
        Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.spacedBy(GAP)) {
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
            for (row in tileRows(names.size, 2)) {
                Row(Modifier.fillMaxWidth().weight(1f), horizontalArrangement = Arrangement.spacedBy(GAP)) {
                    for (index in row) {
                        if (index == null) {
                            Spacer(Modifier.weight(1f))
                        } else {
                            val name = names[index]
                            ChannelTile(name, name == lit, reachable, 22, Modifier.weight(1f).fillMaxSize()) { pick(name) }
                        }
                    }
                }
            }
        }
    }
}

/** One channel's button: its letter, lit green when it is the one the pedal is on. */
@Composable
fun ChannelTile(name: String, lit: Boolean, enabled: Boolean, size: Int, modifier: Modifier, onClick: () -> Unit) {
    Tile(
        modifier = modifier.semantics {
            contentDescription = Words.channelSpoken(name)
            selected = lit
        },
        fill = if (lit) Signal else Unlit,
        enabled = enabled,
        onClick = onClick
    ) {
        Text(
            text = name,
            color = if (lit) Color.Black else Color.White,
            fontSize = size.sp,
            fontWeight = FontWeight.Bold
        )
    }
}

package cloud.newbold.fractalremote.wear.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material3.Text
import cloud.newbold.fractalremote.wear.model.WatchCommand
import cloud.newbold.fractalremote.wear.model.WatchState
import cloud.newbold.fractalremote.wear.model.Words

/*
 * THE PRESET (Pages.swift PresetsPage): the slot and the name of the preset
 * the unit is on, the scene it is on in green, and Previous and Next: the
 * phone's own, so they walk the setlist or the stars when one is chosen
 * there, and stop at the ends (the picture's canPrevious and canNext).
 */
@Composable
fun PresetsPage(state: WatchState, send: (WatchCommand) -> Unit, reachable: Boolean) {
    val view = LocalView.current
    fun step(by: Int) {
        view.tapFelt()
        send(WatchCommand.Preset(by))
    }
    FixedPage(Words.presetHeading(state.slotLine)) {
        Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.SpaceBetween, horizontalAlignment = Alignment.CenterHorizontally) {
            Box(Modifier.fillMaxWidth().weight(1f), contentAlignment = Alignment.Center) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = state.nameLine,
                        color = Color.White,
                        fontSize = 18.sp,
                        lineHeight = 20.sp,
                        fontWeight = FontWeight.Bold,
                        textAlign = TextAlign.Center,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis
                    )
                    val scene = state.scenes.getOrNull(state.scene)
                    if (scene != null) {
                        Text(
                            text = scene,
                            color = Signal,
                            fontSize = 13.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }
            Row(Modifier.fillMaxWidth().height(52.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                StepButton(left = true, enabled = reachable && state.canPrevious, spoken = Words.PREVIOUS_PRESET, modifier = Modifier.weight(1f)) { step(-1) }
                StepButton(left = false, enabled = reachable && state.canNext, spoken = Words.NEXT_PRESET, modifier = Modifier.weight(1f)) { step(1) }
            }
        }
    }
}

/** Previous or Next: a chevron on a round-cornered button, dimmed at the end of the list. */
@Composable
private fun StepButton(left: Boolean, enabled: Boolean, spoken: String, modifier: Modifier, onClick: () -> Unit) {
    Tile(
        modifier = modifier.fillMaxSize().semantics { contentDescription = spoken },
        fill = if (enabled) Color.White.copy(alpha = 0.2f) else Color.White.copy(alpha = 0.07f),
        enabled = enabled,
        onClick = onClick
    ) {
        Chevron(left = left, color = if (enabled) Color.White else Color.White.copy(alpha = 0.35f), modifier = Modifier.size(22.dp))
    }
}

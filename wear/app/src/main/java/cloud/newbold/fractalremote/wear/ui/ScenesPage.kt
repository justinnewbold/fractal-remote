package cloud.newbold.fractalremote.wear.ui

import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material3.Text
import cloud.newbold.fractalremote.wear.model.WatchCommand
import cloud.newbold.fractalremote.wear.model.WatchState
import cloud.newbold.fractalremote.wear.model.Words
import cloud.newbold.fractalremote.wear.model.fewTiles
import cloud.newbold.fractalremote.wear.model.sceneColumns
import cloud.newbold.fractalremote.wear.model.sceneNameSize
import cloud.newbold.fractalremote.wear.model.wordFitSize
import cloud.newbold.fractalremote.wear.model.tileRows
import kotlinx.coroutines.delay

/*
 * SCENES (Pages.swift ScenesPage). Eight buttons, two to a row, the one that
 * is on lit green. A tap lights the new one at once and the phone's answer
 * confirms it; if the phone says otherwise within two seconds, its answer
 * wins (Pending).
 *
 * Four or fewer (an AM4's, a VP4's) share the square inside the circle, and
 * their names grow with them, never so big that a word breaks in two
 * (sceneNameSize, the Apple Watch's rule). Five or more scroll, a fingertip
 * tall each.
 */
@Composable
fun ScenesPage(state: WatchState, send: (WatchCommand) -> Unit, reachable: Boolean, clock: () -> Long = { System.currentTimeMillis() }) {
    val pending = remember { Pending<Int, Int>(clock) }
    /* The phone has moved the scene: whatever the wrist was showing ahead of it goes. */
    LaunchedEffect(state.scene) { pending.forget() }
    val lit = pending.get(0) ?: state.scene
    val view = LocalView.current

    fun press(index: Int) {
        view.tapFelt()
        val stamp = pending.hold(0, index)
        send(WatchCommand.Scene(index))
        /* Two seconds on, a tap the phone never took goes back to what it said. */
        view.postDelayed({ pending.release(0, stamp) }, WATCH_PENDING_MS)
    }

    val count = state.scenes.size
    if (fewTiles(count)) {
        FixedPage(Words.SCENES) {
            val columns = sceneColumns(count)
            val rows = tileRows(count, columns)
            val tall = (maxHeight - GAP * (rows.size - 1)) / rows.size
            val wide = (maxWidth - GAP * (columns - 1)) / columns
            Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.spacedBy(GAP)) {
                for (row in rows) {
                    Row(Modifier.fillMaxWidth().weight(1f), horizontalArrangement = Arrangement.spacedBy(GAP)) {
                        for (index in row) {
                            if (index == null) Spacer(Modifier.weight(1f))
                            else SceneTile(state.scenes[index], index == lit, reachable, tall, wide, true, Modifier.weight(1f).fillMaxSize()) { press(index) }
                        }
                    }
                }
            }
        }
    } else {
        ScrollPage {
            Heading(Words.SCENES)
            if (count == 0) Footnote(Words.NO_SCENES)
            for (row in tileRows(count, 2)) {
                Row(Modifier.fillMaxWidth().height(ROW_TALL), horizontalArrangement = Arrangement.spacedBy(GAP)) {
                    for (index in row) {
                        if (index == null) Spacer(Modifier.weight(1f))
                        else SceneTile(state.scenes[index], index == lit, reachable, ROW_TALL, 0.dp, false, Modifier.weight(1f).fillMaxSize()) { press(index) }
                    }
                }
            }
        }
    }
}

/*
 * One scene's button: a fingertip tall and one line when the page scrolls,
 * or (`fill`) as big as its share of the square, where a name of two words
 * may take two lines and its type is sized to the tile (sceneNameSize). One
 * word stays on one line: a second would only break it ("Overdriv", "e").
 */
/*
 * Two lines only where the name has two words and its longest word still
 * fits across the tile at the smallest size. A word wider than the tile
 * would otherwise be broken in the middle ("Overdrive", "n" on a 192 dp
 * watch); one line with a "…" reads better than half a word.
 */
fun sceneLines(name: String, wide: Dp, fill: Boolean): Int =
    if (fill && name.trim().contains(' ') &&
        wordFitSize(name, (wide.value - 8).toDouble()) >= SMALLEST_TEXT.value
    ) 2 else 1

@Composable
private fun SceneTile(
    name: String,
    lit: Boolean,
    enabled: Boolean,
    tall: Dp,
    wide: Dp,
    fill: Boolean,
    modifier: Modifier,
    onClick: () -> Unit
) {
    val size = if (fill) {
        /* The rule measures in points; a watch's dp is the same idea, and the type is set in sp from it, never under the smallest. */
        val pts = sceneNameSize(name, tall.value.toDouble(), (wide.value - 8).toDouble())
        maxOf(pts.toFloat(), SMALLEST_TEXT.value).sp
    } else 14.sp
    val density = LocalDensity.current
    Tile(
        modifier = modifier.semantics { selected = lit },
        fill = if (lit) Signal else Unlit,
        enabled = enabled,
        onClick = onClick
    ) {
        Text(
            text = name,
            modifier = Modifier.padding(horizontal = if (fill) 4.dp else 2.dp),
            color = if (lit) Color.Black else Color.White,
            fontSize = size,
            fontWeight = FontWeight.SemiBold,
            textAlign = TextAlign.Center,
            maxLines = sceneLines(name, wide, fill),
            overflow = TextOverflow.Ellipsis,
            lineHeight = with(density) { (size.toPx() * 1.1f).toSp() }
        )
    }
}

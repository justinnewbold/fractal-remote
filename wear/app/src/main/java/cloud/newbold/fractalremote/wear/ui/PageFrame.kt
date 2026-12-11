package cloud.newbold.fractalremote.wear.ui

import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.BoxWithConstraintsScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.runtime.remember
import androidx.compose.ui.focus.FocusRequester
import androidx.wear.compose.foundation.requestFocusOnHierarchyActive
import androidx.wear.compose.foundation.rotary.RotaryScrollableDefaults
import androidx.wear.compose.foundation.rotary.rotaryScrollable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material3.ScreenScaffold
import androidx.wear.compose.material3.Text

/*
 * THE TWO SHAPES A PAGE TAKES ON A ROUND SCREEN.
 *
 * FIXED: a few tiles (an AM4's four scenes, a VP4's), the preset, the tuner.
 * The heading sits in the curved band at the top, where a short word fits,
 * and everything else fills the square inside the circle, so nothing reaches
 * the curve. Nothing scrolls, so there is no scroll indicator.
 *
 * SCROLLING: eight scenes, six pedals, quick edit's knobs. The rows are a
 * little wider than the square (a tenth of the screen in from each side),
 * since a row in the middle of a circle has room to spare, and start low
 * enough and end high enough that the first and last rows at rest are clear
 * of the curve. The system's scroll indicator is drawn on the right while it
 * scrolls (ScreenScaffold), as Wear OS asks of any page that scrolls.
 *
 * Every word on either is 12 sp or more: the smallest the watch's own pages
 * use, and what a glance mid-song can still read.
 */

/** The smallest text the watch draws. */
val SMALLEST_TEXT = 12.sp

/*
 * True while "Reconnecting…" is drawn over the pages (Screens). The word sits
 * where a page's heading sits, in the band at the top, so the heading is not
 * drawn under it: it keeps its room, so nothing on the page moves, and says
 * nothing to TalkBack, which reads the word over it instead.
 */
val LocalHeadingHidden = compositionLocalOf { false }

/** A page's heading ("SCENES"), small and quiet, as the Apple Watch's caption. */
@Composable
fun Heading(text: String, modifier: Modifier = Modifier) {
    val hidden = LocalHeadingHidden.current
    Text(
        text = text,
        modifier = if (hidden) modifier.alpha(0f).clearAndSetSemantics { } else modifier,
        fontSize = SMALLEST_TEXT,
        fontWeight = FontWeight.Medium,
        color = Quiet,
        textAlign = TextAlign.Center,
        maxLines = 1
    )
}

/** A line under the tiles, or a sentence on its own: footnote size, quiet, centred. */
@Composable
fun Footnote(text: String, modifier: Modifier = Modifier) {
    Text(
        text = text,
        modifier = modifier.fillMaxWidth(),
        fontSize = 13.sp,
        color = Quiet,
        textAlign = TextAlign.Center
    )
}

/*
 * A fixed page: the heading in the band over the square (null for none), and
 * the content given the square's own size, so tiles can share it exactly.
 */
@Composable
fun FixedPage(heading: String?, content: @Composable BoxWithConstraintsScope.() -> Unit) {
    val room = room()
    ScreenScaffold(scrollIndicator = null) { _ ->
        Box(Modifier.fillMaxSize()) {
            if (heading != null) {
                Heading(
                    heading,
                    Modifier
                        .align(Alignment.TopCenter)
                        .padding(top = (room.inset - 18.dp).coerceAtLeast(4.dp))
                )
            }
            // On a square watch there is no curved band over the square, so
            // a heading takes a strip of its own and the tiles start under it
            // (drawn over them, the heading was lost under the first row).
            val band = if (heading != null && !room.round) HEADING_BAND else 0.dp
            BoxWithConstraints(
                Modifier
                    .align(if (band > 0.dp) Alignment.TopCenter else Alignment.Center)
                    .padding(top = if (band > 0.dp) band else 0.dp)
                    .size(room.square, room.square - band),
                content = content
            )
        }
    }
}

/** The strip a heading takes over the tiles on a square watch. */
val HEADING_BAND = 24.dp

/* How far in from each side a scrolling page's rows are, and how far down the first starts and up the last ends. */
private const val LIST_SIDE = 0.10f
private const val LIST_TOP = 0.13f
private const val LIST_BOTTOM = 0.20f

/*
 * A scrolling page, its rows wider than the square and its ends clear of the
 * curve, with the scroll indicator.
 *
 * `rotary`: the crown or the bezel scrolls it. A plain scrolling column takes
 * no crown at all (Compose's scrolling answers keys, not the crown), so a
 * page that wants it asks. Only the waiting page does: inside the pager the
 * crown turns pages (the pager's own snap), and quick edit's crown turns its
 * knob, so there a page past one screen is scrolled with a finger.
 */
@Composable
fun ScrollPage(
    scroll: ScrollState = rememberScrollState(),
    modifier: Modifier = Modifier,
    rotary: Boolean = false,
    content: @Composable ColumnScope.() -> Unit
) {
    val room = room()
    val side = if (room.round) room.width * LIST_SIDE else 8.dp
    val focus = remember { FocusRequester() }
    val crown = if (rotary) {
        /* The crown goes to the page that is on show: focus is asked for whenever it becomes the active one. */
        Modifier.requestFocusOnHierarchyActive().rotaryScrollable(RotaryScrollableDefaults.behavior(scroll), focus)
    } else {
        Modifier
    }
    ScreenScaffold(scrollState = scroll) { _ ->
        Column(
            modifier = modifier
                .fillMaxSize()
                .then(crown)
                .verticalScroll(scroll)
                .padding(
                    start = side,
                    end = side,
                    top = if (room.round) room.height * LIST_TOP else 8.dp,
                    bottom = if (room.round) room.height * LIST_BOTTOM else 8.dp
                ),
            verticalArrangement = Arrangement.spacedBy(4.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            content = content
        )
    }
}

/** The height a scrolling page's tile is: a fingertip, Wear OS's 48 dp. */
val ROW_TALL = 48.dp

/** A gap of the tiles' own spacing, for a fixed page's rows. */
val GAP = 4.dp

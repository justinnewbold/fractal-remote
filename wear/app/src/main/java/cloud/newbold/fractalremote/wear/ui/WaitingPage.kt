package cloud.newbold.fractalremote.wear.ui

import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material3.Text
import cloud.newbold.fractalremote.wear.link.Opening
import cloud.newbold.fractalremote.wear.link.Waiting
import cloud.newbold.fractalremote.wear.model.Words

/*
 * WHAT THE WATCH SAYS WHILE IT HAS NO PAGES TO DRAW (Pages.swift WaitingPage,
 * and the Wear OS watch's own cases). Which it says is the link's word
 * (LinkView.waiting), and the words are Words.kt's:
 *
 *   OPEN_ON_PHONE        the usual one: open Fractal Remote on the phone, on
 *                        Play, and keep it open there (an Android phone's app
 *                        is not woken by the watch, as an iPhone's is).
 *   NOT_ANSWERING        the phone counts as in reach, and the last things the
 *                        watch asked had no answer: say so, and what mends it.
 *   PHONE_NOT_CONNECTED  the phone is there, the unit is not linked to it yet.
 *   UPDATE_WATCH         the phone is newer than this watch.
 *   GET_PHONE_APP        a phone with no Fractal Remote, or one too old to
 *                        talk to a Wear OS watch: Open on phone puts its page
 *                        in Play up on the phone, and when that did not reach
 *                        the phone, says how to find it there by hand.
 *   NEEDS_ANDROID        a Wear OS watch paired with an iPhone: Google's link
 *                        does not reach one, so there is nothing to wait for
 *                        and nothing to press.
 *
 * It scrolls, with a finger or the crown, so a large font set on the watch
 * never cuts a sentence off.
 */
@Composable
fun WaitingPage(waiting: Waiting, opening: Opening, openOnPhone: () -> Unit) {
    val view = LocalView.current
    ScrollPage(rotary = true) {
        Spacer(Modifier.height(6.dp))
        val mark = Modifier.size(30.dp).clearAndSetSemantics { }
        if (waiting == Waiting.UPDATE_WATCH) UpdateMark(Quiet, mark) else PhoneMark(Quiet, mark)
        val (first, second) = when (waiting) {
            Waiting.OPEN_ON_PHONE -> Words.OPEN_ON_PHONE to Words.KEEP_PLAY_OPEN
            Waiting.NOT_ANSWERING -> Words.NOT_ANSWERING to Words.NOT_ANSWERING_DO
            Waiting.PHONE_NOT_CONNECTED -> Words.PHONE_NOT_CONNECTED to null
            Waiting.UPDATE_WATCH -> Words.UPDATE_WATCH to null
            Waiting.GET_PHONE_APP -> Words.GET_PHONE_APP to null
            Waiting.NEEDS_ANDROID -> Words.NEEDS_ANDROID to null
        }
        Text(
            text = first,
            modifier = Modifier.fillMaxWidth(),
            color = Color.White,
            fontSize = 14.sp,
            textAlign = TextAlign.Center
        )
        if (second != null) Footnote(second)
        if (waiting == Waiting.GET_PHONE_APP) {
            if (opening == Opening.OPENED) {
                Footnote(Words.OPENED_ON_PHONE)
            } else {
                Tile(
                    modifier = Modifier.fillMaxWidth().height(ROW_TALL),
                    fill = Signal,
                    enabled = opening != Opening.OPENING,
                    onClick = {
                        view.tapFelt()
                        openOnPhone()
                    },
                    shape = androidx.compose.foundation.shape.CircleShape
                ) {
                    Text(Words.OPEN_ON_PHONE_BUTTON, color = StartInk, fontSize = 15.sp, fontWeight = FontWeight.Bold)
                }
                /* The button comes back to be tried again, with the way by hand under it. */
                if (opening == Opening.FAILED) Footnote(Words.OPEN_ON_PHONE_FAILED)
            }
        }
    }
}

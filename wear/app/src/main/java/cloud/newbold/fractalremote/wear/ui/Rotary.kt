package cloud.newbold.fractalremote.wear.ui

import cloud.newbold.fractalremote.wear.model.WATCH_KNOB_MS
import cloud.newbold.fractalremote.wear.model.WATCH_KNOB_SETTLE_MS
import cloud.newbold.fractalremote.wear.model.watchKnobAt
import cloud.newbold.fractalremote.wear.model.watchKnobWait
import kotlin.math.abs
import kotlin.math.floor

/*
 * THE CROWN OR THE BEZEL TURNING A KNOB, on quick edit (QuickScreen).
 *
 * A Wear OS watch says how far its crown or bezel has turned in pixels of
 * scrolling, not in clicks, and how many pixels a turn is differs from watch
 * to watch. So a knob's whole travel, nought to full, is KNOB_PX_PER_FULL of
 * them: about three turns of a Pixel Watch's crown, near the Apple Watch's
 * own feel for the Digital Crown at its low sensitivity. It is a first
 * guess, tuned on a wrist (design §7: only a real watch can say).
 *
 * The dial keeps the place exactly as turned and sends it to three figures
 * (watchKnobAt), so many small turns add up as one big one would, rather
 * than each being rounded away. And it says how many hundredths of the
 * travel each turn crossed, so the watch can tick once for each: a knob you
 * can feel move, as the Apple Watch's crown clicks.
 */
const val KNOB_PX_PER_FULL = 2_400f

/** What one turn came to: the knob's new place, to three figures, and how many hundredths of its travel it crossed. */
data class Turn(val at: Double, val ticks: Int)

class KnobDial(private val perFull: Float = KNOB_PX_PER_FULL) {
    private var exact = 0.0

    /** The knob is shown at `at` for a reason that is not the crown (another row picked, the phone's answer): the dial starts from there. */
    fun set(at: Double) {
        exact = at.coerceIn(0.0, 1.0)
    }

    /** The crown turned by `px` (up or clockwise is more). */
    fun turn(px: Float): Turn {
        val was = exact
        /* In doubles: a Float's 24 / 2400 is a hair under a hundredth, and the tick for it would be lost. */
        exact = (exact + px.toDouble() / perFull.toDouble()).coerceIn(0.0, 1.0)
        val ticks = abs(hundredth(exact) - hundredth(was))
        return Turn(watchKnobAt(exact), ticks)
    }

    private fun hundredth(x: Double): Int = floor(x * 100 + 1e-9).toInt()
}

/*
 * WHEN A TURN GOES TO THE PHONE (Pages.swift QuickSheet, rule for rule).
 *
 *   - Shown at once, on the wrist, with the number worked out by the phone's
 *     own rule.
 *   - Sent now if WATCH_KNOB_MS have gone since the last send, and otherwise
 *     when they have: one knob waits at a time ("owed"), and it is always
 *     its NEWEST place that goes, so the last turn is never left unsent.
 *   - WATCH_KNOB_SETTLE_MS after the last turn, whatever is still unsent
 *     goes, and the phone's own words are shown again: what the unit holds
 *     is the last word.
 *   - Before another knob is picked, and before the screen closes, every
 *     knob whose last place has not gone, goes.
 *
 * Nothing here sends: it says what to send and when, and QuickScreen does it.
 * The clock is handed in, so the tests run it by hand.
 */
class KnobTurns(private val clock: () -> Long) {
    /** Where the crown has put each knob, ahead of the phone, by key. */
    val turned = mutableMapOf<String, Double>()
    private val went = mutableMapOf<String, Double>()
    private var lastSent: Long? = null

    /** The knob waiting its tenth of a second, and when it may go. */
    var owed: String? = null
        private set
    var owedAt: Long = 0
        private set

    /** When the last turn was, for the settling. */
    var lastTurn: Long? = null
        private set

    /**
     * A knob turned to `at`: the key to send now, or null when it has to wait
     * (it is then `owed`, due at `owedAt`), or nothing changed.
     */
    fun move(key: String, at: Double): String? {
        val now = clock()
        turned[key] = at
        lastTurn = now
        val wait = watchKnobWait(lastSent, now)
        if (wait <= 0) {
            /* Its newest place goes now: whatever of it was waiting is spent by this. */
            if (owed == key) owed = null
            return key
        }
        if (owed == null || owed == key) {
            owed = key
            owedAt = now + wait
        } else {
            /* Another knob is already waiting its turn: this one goes at the settling, or when it is picked away from. */
        }
        return null
    }

    /** The owed knob, once its time has come; null otherwise. */
    fun owedDue(): String? {
        val key = owed ?: return null
        if (clock() < owedAt) return null
        owed = null
        return key
    }

    /** Whether the last turn was WATCH_KNOB_SETTLE_MS ago or more: time to hand the numbers back to the phone. */
    fun settled(): Boolean {
        val last = lastTurn ?: return false
        return clock() - last >= WATCH_KNOB_SETTLE_MS
    }

    /** Every knob whose last place has not gone yet, as key to place. */
    fun unsent(): Map<String, Double> {
        owed = null
        return turned.filter { (key, at) -> went[key] != at }
    }

    /** A knob's place has gone to the phone. */
    fun sent(key: String, at: Double) {
        lastSent = clock()
        went[key] = at
    }

    /** The phone's numbers are the ones shown again. */
    fun handBack() {
        turned.clear()
        went.clear()
        lastTurn = null
        owed = null
    }

    /** How long before the owed knob may go, for the screen's timer: never less than nothing, never more than WATCH_KNOB_MS. */
    fun owedWait(): Long = (owedAt - clock()).coerceIn(0L, WATCH_KNOB_MS)
}

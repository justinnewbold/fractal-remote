package cloud.newbold.fractalremote.wear.ui

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/*
 * A TAP SHOWN AHEAD OF THE PHONE (Pending): shown at once, given up after
 * two seconds whatever the phone says, let go of when the picture moves, and
 * a timer for an older tap never lets go of a newer one.
 */
class PendingTest {
    private var now = 1_000L
    private val pending = Pending<Int, Int>({ now })

    @Test fun aTapIsShownAtOnce() {
        pending.hold(0, 3)
        assertEquals(3, pending.get(0))
        assertNull(pending.get(1))
    }

    @Test fun nothingIsHeldForTwoSecondsOrMore() {
        pending.hold(0, 3)
        now += WATCH_PENDING_MS - 1
        assertEquals(3, pending.get(0))
        now += 1
        assertNull("a tap the phone never took goes back to what the phone said", pending.get(0))
    }

    @Test fun theOlderTapsTimerLeavesTheNewerTapAlone() {
        val first = pending.hold(0, 3)
        now += 1_500
        pending.hold(0, 5)
        pending.release(0, first)
        assertEquals(5, pending.get(0))
    }

    @Test fun itsOwnTimerLetsGo() {
        val stamp = pending.hold(0, 3)
        pending.release(0, stamp)
        assertNull(pending.get(0))
    }

    @Test fun aNewPictureLetsGoOfEverything() {
        pending.hold(46, 1)
        pending.hold(50, 0)
        pending.forget()
        assertNull(pending.get(46))
        assertNull(pending.get(50))
    }

    @Test fun twoSecondsIsTheAppleWatchsTwoSeconds() {
        assertEquals(2_000L, WATCH_PENDING_MS)
    }
}

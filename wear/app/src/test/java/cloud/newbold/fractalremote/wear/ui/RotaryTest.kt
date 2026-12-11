package cloud.newbold.fractalremote.wear.ui

import cloud.newbold.fractalremote.wear.model.WATCH_KNOB_MS
import cloud.newbold.fractalremote.wear.model.WATCH_KNOB_SETTLE_MS
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/*
 * THE CROWN TURNING A KNOB (KnobDial), and WHEN A TURN GOES TO THE PHONE
 * (KnobTurns): the Apple Watch's QuickSheet rules, run on a clock moved by
 * hand.
 */
class RotaryTest {
    @Test fun aWholeTravelIsKnobPxPerFull() {
        val dial = KnobDial()
        dial.set(0.0)
        assertEquals(1.0, dial.turn(KNOB_PX_PER_FULL).at, 0.0)
        dial.set(0.5)
        assertEquals(0.25, dial.turn(-KNOB_PX_PER_FULL / 4).at, 1e-9)
    }

    @Test fun itStopsAtTheEnds() {
        val dial = KnobDial()
        dial.set(0.98)
        assertEquals(1.0, dial.turn(1_000f).at, 0.0)
        assertEquals(1.0, dial.turn(1_000f).at, 0.0)
        dial.set(0.01)
        assertEquals(0.0, dial.turn(-1_000f).at, 0.0)
    }

    @Test fun smallTurnsAddUpAsOneBigOneWould() {
        /* Two hundred turns of 3 px each: 600 px, a quarter of the travel. Rounded each time, each would be lost. */
        val dial = KnobDial()
        dial.set(0.0)
        var last = 0.0
        repeat(200) { last = dial.turn(3f).at }
        assertEquals(0.25, last, 1e-9)
    }

    @Test fun itTicksOnceForEachHundredthCrossed() {
        val dial = KnobDial()
        dial.set(0.5)
        assertEquals("a hair's turn crosses nothing", 0, dial.turn(1f).ticks)
        dial.set(0.5)
        assertEquals(1, dial.turn(KNOB_PX_PER_FULL / 100).ticks)
        dial.set(0.5)
        assertEquals(10, dial.turn(-KNOB_PX_PER_FULL / 10).ticks)
        dial.set(0.999)
        assertEquals("nothing to cross past the end", 1, dial.turn(KNOB_PX_PER_FULL).ticks)
    }

    @Test fun thePlaceSentIsToThreeFigures() {
        val dial = KnobDial()
        dial.set(0.0)
        assertEquals(0.001, dial.turn(KNOB_PX_PER_FULL / 1000 * 1.4f).at, 0.0)
    }

    private var now = 10_000L
    private val turns = KnobTurns({ now })

    @Test fun theFirstTurnGoesAtOnce() {
        assertEquals("1", turns.move("1", 0.5))
    }

    @Test fun aTurnWithinATenthOfASecondWaitsAndItsNewestPlaceGoes() {
        assertEquals("1", turns.move("1", 0.5))
        turns.sent("1", 0.5)
        now += 30
        assertNull(turns.move("1", 0.52))
        now += 30
        assertNull(turns.move("1", 0.55))
        assertEquals("the owed turn waits out the rest of the tenth", WATCH_KNOB_MS - 60, turns.owedWait())
        now += 39
        assertNull(turns.owedDue())
        now += 1
        assertEquals("1", turns.owedDue())
        assertEquals("the newest place, not the first that waited", 0.55, turns.turned["1"]!!, 0.0)
        assertNull("owed once only", turns.owedDue())
    }

    @Test fun neverMoreThanTenASecond() {
        var sends = 0
        var t = 0
        while (t < 1_000) {
            val key = turns.move("1", t / 1000.0)
            if (key != null) {
                turns.sent(key, turns.turned[key]!!)
                sends++
            }
            turns.owedDue()?.let {
                turns.sent(it, turns.turned[it]!!)
                sends++
            }
            now += 10
            t += 10
        }
        assertTrue("$sends sends in a second of turning", sends in 9..11)
    }

    @Test fun theLastTurnIsNeverLeftUnsent() {
        turns.move("1", 0.5)
        turns.sent("1", 0.5)
        now += 20
        turns.move("1", 0.6)
        assertEquals(mapOf("1" to 0.6), turns.unsent())
        assertNull("what is flushed is no longer owed", turns.owedDue())
    }

    @Test fun anotherKnobsTurnIsKeptForTheFlush() {
        turns.move("1", 0.5)
        turns.sent("1", 0.5)
        now += 20
        turns.move("1", 0.6)
        turns.move("2", 0.3)
        assertEquals(mapOf("1" to 0.6, "2" to 0.3), turns.unsent())
    }

    @Test fun thePhonesWordsComeBackASecondAndAHalfAfterTheLastTurn() {
        turns.move("1", 0.5)
        now += WATCH_KNOB_SETTLE_MS - 1
        assertFalse(turns.settled())
        now += 1
        assertTrue(turns.settled())
        turns.handBack()
        assertTrue(turns.turned.isEmpty())
        assertFalse(turns.settled())
    }

    @Test fun aTurnInTheMeantimePutsTheSettlingOff() {
        turns.move("1", 0.5)
        now += 1_000
        turns.move("1", 0.6)
        now += 1_000
        assertFalse(turns.settled())
    }
}

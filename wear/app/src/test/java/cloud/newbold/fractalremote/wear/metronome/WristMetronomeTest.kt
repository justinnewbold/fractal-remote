package cloud.newbold.fractalremote.wear.metronome

import cloud.newbold.fractalremote.wear.model.WatchMetronome
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.abs

/*
 * THE WRIST METRONOME'S BEATS, on a clock moved by hand: counted from when it
 * started, so a late timer does not push the rest, and a thousand beats end
 * where they should.
 */
class WristMetronomeTest {
    /* A pretend main thread: timers kept in order and run as the clock reaches them. */
    private var now = 0L
    private val timers = mutableListOf<Pair<Long, () -> Unit>>()
    private val taps = mutableListOf<Long>()
    private var late = 0L

    private val metronome = WristMetronome(
        now = { now },
        later = { delay, run ->
            val t = now + delay to run
            timers += t
            Stop { timers.remove(t) }
        },
        tap = { taps += now }
    )

    /** Run the clock to `until`, firing each timer when it is due (`late` ms after, to try a slow thread). */
    private fun runTo(until: Long) {
        while (true) {
            val next = timers.minByOrNull { it.first } ?: break
            val at = next.first + late
            if (at > until) break
            timers.remove(next)
            now = at
            next.second()
        }
        now = until
    }

    @Test fun theNextBeatIsCountedFromTheStart() {
        assertEquals(500.0, nextBeatIn(0.0, 120.0), 1e-9)
        assertEquals(100.0, nextBeatIn(400.0, 120.0), 1e-9)
        assertEquals("on a beat, the next is a whole beat on", 500.0, nextBeatIn(500.0, 120.0), 1e-9)
        assertEquals(350.0, nextBeatIn(650.0, 120.0), 1e-9)
    }

    @Test fun itTapsOnTheFirstBeatAndEveryBeatAfter() {
        metronome.follow(WatchMetronome(on = true, bpm = 120.0))
        runTo(2_000)
        assertEquals(listOf(0L, 500L, 1_000L, 1_500L, 2_000L), taps)
    }

    @Test fun aThousandBeatsDoNotDrift() {
        /* 7 ms late on every timer, and a tempo whose beat is not a whole number of milliseconds. */
        late = 7
        metronome.follow(WatchMetronome(on = true, bpm = 133.0))
        val step = 60_000.0 / 133.0
        runTo((step * 1_000).toLong() + 100)
        assertTrue("${taps.size} beats", taps.size >= 1_000)
        val drift = taps.withIndex().maxOf { (i, at) -> abs(at - i * step) }
        assertTrue("the worst beat is $drift ms off its place", drift <= 9.0)
        assertTrue("the thousandth beat is where it should be", abs(taps[1_000] - 1_000 * step) <= 9.0)
    }

    @Test fun offIsOff() {
        metronome.follow(WatchMetronome(on = true, bpm = 120.0))
        metronome.follow(WatchMetronome(on = false, bpm = 120.0))
        runTo(3_000)
        assertEquals(listOf(0L), taps)
        assertFalse(metronome.running)
        metronome.follow(null)
        assertFalse(metronome.running)
    }

    @Test fun outsideTheTempoRangeItDoesNotTap() {
        metronome.follow(WatchMetronome(on = true, bpm = 19.9))
        assertFalse(metronome.running)
        metronome.follow(WatchMetronome(on = true, bpm = 400.1))
        assertFalse(metronome.running)
        metronome.follow(WatchMetronome(on = true, bpm = Double.NaN))
        assertFalse(metronome.running)
        metronome.follow(WatchMetronome(on = true, bpm = 400.0))
        assertTrue(metronome.running)
    }

    @Test fun theSameTempoAgainDoesNotStartItOver() {
        metronome.follow(WatchMetronome(on = true, bpm = 120.0))
        runTo(300)
        metronome.follow(WatchMetronome(on = true, bpm = 120.0))
        runTo(1_000)
        assertEquals(listOf(0L, 500L, 1_000L), taps)
    }

    @Test fun aNewTempoStartsItFromNow() {
        metronome.follow(WatchMetronome(on = true, bpm = 120.0))
        runTo(300)
        metronome.follow(WatchMetronome(on = true, bpm = 60.0))
        runTo(2_400)
        assertEquals(listOf(0L, 300L, 1_300L, 2_300L), taps)
    }

    @Test fun everyBeatLightsTheEdge() {
        var lit = 0
        metronome.onBeat = { lit++ }
        metronome.follow(WatchMetronome(on = true, bpm = 240.0))
        runTo(1_000)
        assertEquals(taps.size, lit)
        assertEquals(5, lit)
    }

    @Test fun stoppedNoTimerIsLeftBehind() {
        metronome.follow(WatchMetronome(on = true, bpm = 120.0))
        metronome.stop()
        assertTrue(timers.isEmpty())
    }
}

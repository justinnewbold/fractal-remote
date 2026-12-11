package cloud.newbold.fractalremote.wear.metronome

import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import cloud.newbold.fractalremote.wear.model.WatchMetronome
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor

/*
 * THE METRONOME, ON THE WRIST (Metronome.swift, the Apple Watch's, rule for
 * rule).
 *
 * The phone says whether the watch should keep time and at what tempo (the
 * picture's `metronome`, from the metronome's "Tap on the watch" switch on
 * the phone), and this taps the wrist on every beat: a short tick you feel.
 * And it hands every beat to the light on the edge of the screen (EdgeLight),
 * so the light and the tap are one beat, never two clocks.
 *
 * COUNTED FROM WHEN IT STARTED, not from the last beat (nextBeat in
 * shared/metronome.mjs, and the Apple Watch's): a timer that fires late once
 * does not push every beat after it, so a set of a thousand beats ends where
 * it should.
 *
 * It runs only while the app is in front: Wear OS gives an app nothing to run
 * a beat on once its screen goes to the watch face, and one that kept going
 * would need a service with a notification of its own. The screen is kept on
 * while it runs (Root), so it does not stop at the screen's timeout.
 *
 * The clock, the timer and the tap are handed in, so the tests run all three
 * by hand (`forAndroid` makes the real ones).
 */

/** The slowest and fastest tempo the wrist taps: the phone's own range. */
const val WRIST_BPM_LOW = 20.0
const val WRIST_BPM_HIGH = 400.0

/** Milliseconds from `elapsed` (since the start) to the next beat at `bpm`: always ahead, never now. */
fun nextBeatIn(elapsedMs: Double, bpm: Double): Double {
    val step = 60_000.0 / bpm
    return (floor(elapsedMs / step) + 1) * step - elapsedMs
}

/** A timer the metronome can stop. */
fun interface Stop {
    fun stop()
}

class WristMetronome(
    private val now: () -> Long,
    private val later: (delayMs: Long, run: () -> Unit) -> Stop,
    private val tap: () -> Unit
) {
    /** Handed every beat, as it is tapped: the edge of the screen lights on it. */
    var onBeat: (() -> Unit)? = null

    private var bpm = 0.0
    private var started = 0L
    private var timer: Stop? = null

    /** Whether it is tapping: the screen is kept on while it is. */
    val running: Boolean get() = timer != null

    /** The tempo it taps at, or nothing while it is stopped. */
    val tempo: Double get() = if (running) bpm else 0.0

    /** Follow the phone's word: on at this tempo, or off. Started again only when the tempo moves. */
    fun follow(metronome: WatchMetronome?) {
        val want = if (metronome?.on == true) metronome.bpm else 0.0
        if (!want.isFinite() || want < WRIST_BPM_LOW || want > WRIST_BPM_HIGH) {
            stop()
            return
        }
        if (timer != null && abs(want - bpm) < 0.01) return
        stop()
        bpm = want
        started = now()
        beat()
    }

    fun stop() {
        timer?.stop()
        timer = null
        bpm = 0.0
    }

    private fun beat() {
        tap()
        onBeat?.invoke()
        val elapsed = (now() - started).toDouble()
        /* Never less than 10 ms, the Apple Watch's floor: a beat is never tapped twice in one breath. */
        val wait = ceil(nextBeatIn(elapsed, bpm)).toLong().coerceAtLeast(10L)
        timer = later(wait) {
            if (timer != null && bpm > 0) beat()
        }
    }

    companion object {
        /*
         * The real clock (time since the watch started, which a change of the
         * clock's time or time zone never moves), a timer on the screen's own
         * thread, and the system's tick: the shortest tap the watch has, so
         * one beat is not still felt when the next comes at a fast tempo. A
         * watch without a tick of its own gets the click; one that can do
         * neither, nothing (the light still keeps time).
         */
        fun forAndroid(context: Context): WristMetronome {
            val vibrator: Vibrator? = if (Build.VERSION.SDK_INT >= 31) {
                context.getSystemService(VibratorManager::class.java)?.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                context.getSystemService(Vibrator::class.java)
            }
            val effect = when {
                vibrator == null || !vibrator.hasVibrator() -> null
                vibrator.areAllEffectsSupported(VibrationEffect.EFFECT_TICK) == Vibrator.VIBRATION_EFFECT_SUPPORT_NO ->
                    VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK)
                else -> VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK)
            }
            val main = Handler(Looper.getMainLooper())
            return WristMetronome(
                now = { SystemClock.elapsedRealtime() },
                later = { delay, run ->
                    val r = Runnable(run)
                    main.postDelayed(r, delay)
                    Stop { main.removeCallbacks(r) }
                },
                tap = { if (effect != null) vibrator?.vibrate(effect) }
            )
        }
    }
}

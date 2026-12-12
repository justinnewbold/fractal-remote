package cloud.newbold.fractalremote.wearlink

/*
 * THE RULES OF THE PHONE'S END, WITH NO ANDROID IN THEM, so they can be run
 * on a computer with a pretend clock (the probe's tests) and read by
 * test/wear-native.mjs. WearLink does the talking; this says when.
 *
 * Every time here is in milliseconds on the clock the caller hands in, so
 * nothing below reads a clock of its own.
 */

/* A command that came while no JavaScript listened is kept this long, and at most this many (FractalWatchModule.swift's HOLD_SECONDS and its eight). */
internal const val WEAR_HELD_MS = 15_000L
internal const val WEAR_HELD_MAX = 8

/* At most one kept picture (the DataItem) every two seconds, the last always written. */
internal const val WEAR_PICTURE_EVERY_MS = 2_000L

/*
 * HOW LONG A WATCH COUNTS AS OPEN after it last asked anything. The watch
 * checks in every twenty seconds while it is on its screen (watch-link
 * WATCH_HERE_MS, `here`, counted on its two-second tick), and says hello
 * the moment it finds the phone. A message to a watch whose app is shut
 * still starts its listener there, four times a second, for nothing; so the
 * live picture goes only to a watch heard from in this long. A check-in is
 * never tried a second later (it is sent once or not at all), but one that
 * fails is due again at the watch's next two-second tick, which this leaves
 * room for.
 * The kept picture is not held to it: that is what a watch opened cold
 * draws first.
 */
internal const val WEAR_HEARD_MS = 25_000L

/*
 * What a command from the watch is answered with when the JavaScript is
 * listening (Play open); nothing at all when it is not. The watch reads the
 * one byte as "Play heard it" (shared/wear-link.mjs WEAR_REPLY_LISTENING).
 */
internal const val WEAR_REPLY_LISTENING: Byte = 1

/* Commands held for a JavaScript listener not there yet, oldest first, each with when it came. */
internal class Held(private val max: Int = WEAR_HELD_MAX, private val keepMs: Long = WEAR_HELD_MS) {
  private val items = ArrayDeque<Pair<String, Double>>()

  fun add(json: String, at: Double) {
    items.addLast(json to at)
    while (items.size > max) items.removeFirst()
  }

  /* Everything still fresh, in the order it came; the rest is dropped, and nothing is kept. */
  fun take(now: Double): List<Pair<String, Double>> {
    val fresh = items.filter { now - it.second < keepMs }
    items.clear()
    return fresh
  }

  val size: Int get() = items.size
}

/* Which watches have asked anything lately, by their node id. */
internal class Heard(private val windowMs: Long = WEAR_HEARD_MS) {
  private val last = HashMap<String, Long>()

  fun mark(node: String, now: Long) {
    last[node] = now
  }

  /* The watches to send the live picture to; one not heard from in the window is forgotten. */
  fun open(now: Long): List<String> {
    last.entries.removeAll { now - it.value >= windowMs }
    return last.keys.sorted()
  }
}

/*
 * THE KEPT PICTURE'S PACE. `offer` says what to do with a new picture: write
 * it now, write the newest one later (after `later` ms, once), or nothing,
 * because a later write is already waiting and will take this one. `due` is
 * that later write: the newest picture offered meanwhile, or null.
 */
internal class Kept(private val everyMs: Long = WEAR_PICTURE_EVERY_MS) {
  sealed class Step {
    data class Now(val json: String) : Step()
    data class Later(val ms: Long) : Step()
    object Wait : Step()
  }

  private var lastAt: Long? = null
  private var waiting: String? = null
  private var timer = false

  fun offer(json: String, now: Long): Step {
    val since = lastAt?.let { now - it }
    if (!timer && (since == null || since >= everyMs)) {
      lastAt = now
      return Step.Now(json)
    }
    waiting = json
    if (timer) return Step.Wait
    timer = true
    return Step.Later(everyMs - (since ?: 0L))
  }

  fun due(now: Long): String? {
    timer = false
    val json = waiting ?: return null
    waiting = null
    lastAt = now
    return json
  }
}

package cloud.newbold.fractalremote.wear.ui

import androidx.compose.runtime.mutableStateMapOf

/*
 * A TAP SHOWN BEFORE THE PHONE HAS ANSWERED IT.
 *
 * A scene tapped lights at once, a pedal tapped goes on or off at once, a
 * channel picked shows its letter at once: the wrist does not wait for the
 * phone, as the Apple Watch's pages do not (Pages.swift, `pending`). The
 * phone's next picture says what really happened, and wins:
 *
 *   - the page lets go of what it is holding when the picture moves under it
 *     (`forget`: a new scene for the scenes, new pedals for the pedals);
 *   - and whatever the phone says or does not say, nothing is held for more
 *     than WATCH_PENDING_MS, so a tap the phone never took goes back to what
 *     the phone last said, rather than lying on the wrist for good.
 *
 * Held by key (a pedal's id; a single key for the scenes). Each hold is
 * stamped, so a timer let go for an older tap never lets go of a newer one
 * (`release`). The clock is handed in, so the tests run it by hand; the map
 * is Compose's own, so a page drawn from it is drawn again when it changes.
 */

/** How long a tap is shown ahead of the phone at most: the Apple Watch's two seconds. */
const val WATCH_PENDING_MS = 2_000L

class Pending<K : Any, V : Any>(private val clock: () -> Long) {
    private data class Held<V>(val value: V, val at: Long, val stamp: Long)

    private val held = mutableStateMapOf<K, Held<V>>()
    private var stamps = 0L

    /** Hold `value` for `key` from now; the stamp to let go of exactly this hold with. */
    fun hold(key: K, value: V): Long {
        stamps += 1
        held[key] = Held(value, clock(), stamps)
        return stamps
    }

    /** What is held for `key`, or null for nothing, or for a hold older than WATCH_PENDING_MS. */
    fun get(key: K): V? {
        val h = held[key] ?: return null
        return if (clock() - h.at < WATCH_PENDING_MS) h.value else null
    }

    /** Let go of the hold made with `stamp`, and only that one: a newer tap of the same key stays. */
    fun release(key: K, stamp: Long) {
        if (held[key]?.stamp == stamp) held.remove(key)
    }

    /** Let go of one key's hold, whichever it was. */
    fun drop(key: K) {
        held.remove(key)
    }

    /** The picture has moved under the page: let go of everything. */
    fun forget() {
        held.clear()
    }
}

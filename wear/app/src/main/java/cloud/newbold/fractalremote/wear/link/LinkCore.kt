package cloud.newbold.fractalremote.wear.link

import cloud.newbold.fractalremote.wear.model.WatchCommand
import cloud.newbold.fractalremote.wear.model.WatchState
import cloud.newbold.fractalremote.wear.model.WATCH_HERE_TICK_MS
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/*
 * THE LINK'S RULES, the Apple Watch's PhoneLink.swift one by one, over any
 * Transport and any Ticker. Everything here runs on the main thread (the
 * transport hands every answer back there), so nothing is locked.
 */
class LinkCore(
    private val transport: Transport,
    private val ticker: Ticker,
    private val store: PhoneStore = PhoneStore.Unavailable
) : Link {
    private val shown = MutableStateFlow(LinkView())
    override val view: StateFlow<LinkView> = shown.asStateFlow()

    private var started = false
    /* The phone requests go to: the one pickPhone chose at the last look, or none. */
    private var phone: PhoneNode? = null
    private var looking = false
    private var lookAgain = false
    private var lookTimer: Cancel? = null
    /* Whether a phone Google's list left out is being asked itself (probe, below): one at a time. */
    private var probing = false
    /* The phone that answered when asked itself, for as long as it is connected: the list may go on leaving it out. */
    private var proven: String? = null
    /* When the watch last looked, or asked a phone whose Play was shut, by itself (askSoon). */
    private var askedAt: Long? = null
    private var awayTimer: Cancel? = null
    private var hereTimer: Cancel? = null
    private var screenOn = false
    /* When a request last really went: the check-in is counted from here, so somebody tapping away sends none. */
    private var lastSent: Long? = null
    /* Requests in a row with no answer at all, and nothing live heard between them (missed, below). */
    private var unanswered = 0
    /* The clocks of the requests still waiting for one. */
    private val waits = mutableSetOf<Cancel>()
    /* The newest picture drawn, by the phone's own clock (the picture's `at`), and the newest live one. */
    private var newestAt: Double? = null
    private var newestLiveAt: Double? = null

    private fun update(change: (LinkView) -> LinkView) {
        shown.value = change(shown.value)
    }

    override fun start() {
        if (started) return
        started = true
        transport.listen(object : TransportEvents {
            override fun picture(json: String, kept: Boolean) {
                if (started) take(json, if (kept) Source.KEPT else Source.LIVE)
            }

            override fun phonesChanged() {
                if (started) look()
            }
        })
        /* Before anything has been heard, the picture the phone last left. */
        transport.kept { json -> if (started && json != null) take(json, Source.KEPT_AT_START) }
        reach(false)
        look()
    }

    override fun stop() {
        if (!started) return
        started = false
        awayTimer?.invoke()
        awayTimer = null
        hereTimer?.invoke()
        hereTimer = null
        lookTimer?.invoke()
        lookTimer = null
        waits.toList().forEach { it() }
        waits.clear()
        transport.quiet()
    }

    /*
     * Where a picture came from decides whether it is too old to draw.
     *
     *   LIVE           a message, sent as the picture changed. Messages can
     *                  arrive out of order, so one older than the newest live
     *                  one is dropped; but one older by more than WEAR_AWAY_MS
     *                  is not a late message, it is a phone whose clock was
     *                  put back (or a phone app started afresh), and is drawn,
     *                  or the watch would stand still until that clock caught
     *                  up.
     *   KEPT           the DataItem changed. The phone writes it at most every
     *                  two seconds, so it trails the live pictures: drawn only
     *                  if it is newer than everything drawn so far.
     *   KEPT_AT_START  the DataItem as the watch app opened. Read in the
     *                  background, it can come back after a live picture has
     *                  arrived, and it may be hours old: drawn only if nothing
     *                  has been drawn yet.
     */
    internal enum class Source { LIVE, KEPT, KEPT_AT_START }

    internal fun take(json: String, source: Source) {
        val fresh = WatchState.decode(json) ?: return
        if (stale(fresh.at, source)) return
        newestAt = maxOf(newestAt ?: fresh.at, fresh.at)
        if (source == Source.LIVE) newestLiveAt = fresh.at
        /* A live picture is sent by Play itself, so Play is open: whatever an earlier answer said. */
        if (source == Source.LIVE) unanswered = 0
        update { if (source == Source.LIVE) it.copy(picture = fresh, playClosed = false, silent = false) else it.copy(picture = fresh) }
        /* A live picture proves the phone is there, whatever the last look said: look again so requests have somewhere to go. */
        if (source == Source.LIVE && phone == null) look()
        /*
         * A kept picture that has just changed was written by Play a moment
         * ago, or a while ago and only now delivered: it cannot say which. So
         * it draws no conclusion, it asks: a phone not found is looked for,
         * and one that said Play was shut is asked again, now rather than at
         * the next check-in twenty seconds off.
         */
        if (source == Source.KEPT) {
            if (phone == null) look() else if (shown.value.playClosed || shown.value.silent) send(WatchCommand.Hello)
        }
    }

    private fun stale(at: Double, source: Source): Boolean = when (source) {
        Source.KEPT_AT_START -> newestAt != null
        Source.KEPT -> newestAt?.let { at <= it } ?: false
        Source.LIVE -> newestLiveAt?.let { at < it && it - at <= WEAR_AWAY_MS } ?: false
    }

    /* Ask which phones are about. Never two at once: one asked while another is out is asked again when it answers. */
    private fun look() {
        if (!started) return
        if (looking) {
            lookAgain = true
            return
        }
        looking = true
        askedAt = ticker.now()
        var answered = false
        fun finish(result: PhoneLook) {
            if (answered) return
            answered = true
            looking = false
            lookTimer?.invoke()
            lookTimer = null
            if (!started) return
            heard(result)
            if (lookAgain) {
                lookAgain = false
                look()
            }
        }
        /* Google's answer is waited for only so long: one that never came would have been the last look this app ever made. */
        lookTimer = ticker.after(WEAR_LOOK_MS) {
            lookTimer = null
            finish(PhoneLook(app = emptyList(), anyPhone = false, failed = true))
        }
        transport.look { result -> finish(result) }
    }

    private fun heard(look: PhoneLook) {
        val iphone = store.paired() == PairedPhone.IPHONE
        if (look.near.none { it.id == proven }) proven = null
        phone = if (iphone) null else pickPhone(look.app) ?: look.near.firstOrNull { it.id == proven }
        val side = when {
            iphone -> PhoneSide.IPHONE
            phone != null -> PhoneSide.FOUND
            look.failed -> PhoneSide.LOOKING
            look.anyPhone -> PhoneSide.NO_APP
            else -> PhoneSide.NONE
        }
        update { it.copy(phone = side) }
        reach(phone != null)
        if (phone == null && !iphone) probe(look.near)
    }

    /*
     * A PHONE THAT IS CONNECTED AND NOT ON GOOGLE'S LIST IS ASKED ITSELF. The
     * list (the capability) is Play services' own note of which phone has
     * Fractal Remote, and it can be late or empty after an app is updated or
     * a watch is paired again; the watch then said to install an app that
     * was there, and sent nothing. So the phone is asked a check-in, which
     * means nothing to it: Fractal Remote's listener answers one whether the
     * app is open or not, and nothing else does. An answer is the phone
     * found; none, and it is as the list said.
     */
    private fun probe(near: List<PhoneNode>) {
        val ask = pickPhone(near) ?: return
        if (probing) return
        probing = true
        ask(ask, WatchCommand.Here.json.toByteArray(Charsets.UTF_8), counts = false) { reply ->
            probing = false
            if (reply == null || phone != null) return@ask
            proven = ask.id
            phone = ask
            update { it.copy(phone = PhoneSide.FOUND) }
            /* Says hello as it comes into reach, and that answer says whether Play is open. */
            reach(true)
        }
    }

    private fun reach(now: Boolean) {
        val was = shown.value.reachable
        update { it.copy(reachable = now) }
        if (now) {
            awayTimer?.invoke()
            awayTimer = null
            update { it.copy(away = false) }
            /* Just come into reach: ask for the picture rather than wait for a change. */
            if (!was) send(WatchCommand.Hello)
        } else if (awayTimer == null && !shown.value.away) {
            /*
             * The eight seconds count from when the phone was first missed. A
             * clock already running is kept: every look while no phone is
             * found (each raise of the wrist, each change Play services
             * reports) would otherwise start it again, and the waiting page
             * could be put off for as long as they kept coming.
             */
            awayTimer = ticker.after(WEAR_AWAY_MS) {
                awayTimer = null
                if (started && !shown.value.reachable) update { it.copy(away = true) }
            }
        }
    }

    override fun send(command: WatchCommand) {
        if (!started) return
        val to = phone ?: return
        if (!shown.value.reachable) return
        lastSent = ticker.now()
        val body = command.json.toByteArray(Charsets.UTF_8)
        ask(to, body) { reply ->
            if (reply != null) return@ask answered(reply)
            /*
             * A check-in that did not go is due again at the next tick, two
             * seconds on, rather than twenty: it is never tried a second
             * later as other commands are (it is in WEAR_ONCE), and the phone
             * sends live pictures only to a watch heard from in its last 25
             * seconds, so one lost check-in would otherwise leave the pages
             * without them until the next.
             */
            if (command == WatchCommand.Here) lastSent = null
            /* Not answered: the phone may have gone, so ask again which phones are about. */
            look()
            /*
             * One more try a second later, as the Apple Watch does: a phone
             * app just woken can miss the first. Never for a command sent
             * once or not at all (WatchCommand.once): a second, late tap is a
             * beat that was never played, a late knob would land over a newer
             * one, and the next check-in is two seconds off.
             */
            if (command.once) return@ask
            ticker.after(WEAR_RETRY_MS) {
                /* Only to a phone still in reach (there is a phone exactly when it is): the look above may have found it gone. */
                val again = phone
                if (started && again != null) {
                    ask(again, body) { reply2 ->
                        if (reply2 != null) answered(reply2) else look()
                    }
                }
            }
        }
    }

    /*
     * ONE REQUEST, AND ONE ANSWER TO IT: the phone's, or null when it did not
     * go or nothing came back in WEAR_ANSWER_MS. Google's own word can be
     * half a minute coming, or never come, and a tap somebody is waiting on
     * is long lost by then. An answer that comes after that still says the
     * phone is there.
     */
    private fun ask(to: PhoneNode, body: ByteArray, counts: Boolean = true, done: (ByteArray?) -> Unit) {
        var over = false
        var clock: Cancel = {}
        fun finish(reply: ByteArray?) {
            clock()
            waits.remove(clock)
            if (!started) return
            if (over) {
                if (counts && reply != null) answered(reply)
                return
            }
            over = true
            if (counts && reply == null) missed()
            done(reply)
        }
        clock = ticker.after(WEAR_ANSWER_MS) { finish(null) }
        waits += clock
        transport.request(to.id, WEAR_PATH_CMD, body) { reply -> finish(reply) }
    }

    /*
     * NOTHING CAME BACK. The phone is "in reach" by Google's list alone, and
     * that list says it of a phone that answers nothing, so the pages stayed
     * up, lit as if live, over taps that went nowhere: "It just shows like
     * it's connected, but then isn't responsive at all" (Justin, 28 December
     * 2026). One lost request is a lost request; the second in a row, with
     * nothing heard between, is a phone that is not answering, and the watch
     * says so and goes on asking (askSoon) until it hears one word.
     */
    private fun missed() {
        unanswered += 1
        if (unanswered >= WEAR_SILENT_AFTER) update { it.copy(silent = true) }
    }

    /*
     * The phone's answer to anything the watch asked: Play heard it
     * (WEAR_REPLY_LISTENING), or the app is shut there (nothing). Play just
     * opened is said hello to, so the phone sends the picture at once rather
     * than at its next change.
     */
    private fun answered(reply: ByteArray) {
        val listening = reply.isNotEmpty() && reply[0] == WEAR_REPLY_LISTENING
        val was = shown.value.playClosed || shown.value.silent
        unanswered = 0
        update { it.copy(playClosed = !listening, silent = false) }
        if (was && listening) send(WatchCommand.Hello)
    }

    /*
     * On: a hello if the phone is in reach, and the clock that checks in
     * from then on. Off: the clock gone, and nothing more sent until the
     * wrist is raised (PhoneLink.swift onScreen).
     *
     * A hello, not a check-in, on the way back: the phone answers "here" by
     * marking the watch heard and nothing more, and a picture that changed
     * while the watch was off its screen (out of the phone's 25 seconds)
     * would not be sent again until something changed. A hello makes the
     * phone send the picture as it is now. Unlike the Apple Watch, nothing
     * else would: the phone stays "in reach" by Play services' word while the
     * watch app is off the screen, so coming back is no new reach.
     */
    override fun onScreen(on: Boolean) {
        screenOn = on
        hereTimer?.invoke()
        hereTimer = null
        if (!on || !started) return
        if (shown.value.reachable) send(WatchCommand.Hello) else checkIn()
        tick()
    }

    private fun tick() {
        hereTimer = ticker.after(WATCH_HERE_TICK_MS) {
            hereTimer = null
            /* onScreen(false) and stop() cancel this clock, so it only ever runs on the screen. */
            if (!askSoon()) checkIn()
            tick()
        }
    }

    /*
     * ON THE WAITING PAGE THE WATCH ASKS EVERY FOUR SECONDS, not every
     * twenty: somebody is looking at it, wondering. No phone found is looked
     * for again; one whose Play was shut, or that answered nothing, is asked
     * again, so the pages come up within a few seconds of Play being opened
     * there. Only while the app is
     * on the watch's screen, and never once the pages are up.
     */
    private fun askSoon(): Boolean {
        val found = shown.value.reachable
        if (found && !shown.value.playClosed && !shown.value.silent) return false
        val last = askedAt
        if (last != null && ticker.now() - last < WEAR_ASK_MS) return true
        askedAt = ticker.now()
        if (found) send(WatchCommand.Here) else look()
        return true
    }

    private fun checkIn() {
        if (wearHereDue(screenOn, shown.value.reachable, lastSent, ticker.now())) send(WatchCommand.Here)
    }

    /* Asked again whenever the app comes back to the front: the wrist raised. */
    override fun woke() = look()

    override fun openOnPhone() {
        if (!started || shown.value.opening == Opening.OPENING) return
        update { it.copy(opening = Opening.OPENING) }
        store.openListing { ok -> update { it.copy(opening = if (ok) Opening.OPENED else Opening.FAILED) } }
    }
}

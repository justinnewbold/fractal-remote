package cloud.newbold.fractalremote.wear.link

import cloud.newbold.fractalremote.wear.model.WatchCommand
import cloud.newbold.fractalremote.wear.model.WatchState
import cloud.newbold.fractalremote.wear.model.watchHereDue
import kotlinx.coroutines.flow.StateFlow

/*
 * THE WATCH'S END OF THE LINK TO THE PHONE (the Apple Watch's PhoneLink.swift,
 * on Google's Data Layer in place of Apple's watch link).
 *
 * The watch never talks to the unit or the computer: it talks to Fractal
 * Remote on the phone, and the phone does the rest. Three things cross:
 *
 *   the live picture   phone → watch, a message on WEAR_PATH_STATE, as often
 *                      as the phone's sender sends it (four times a second at
 *                      most), heard by PhoneListener.
 *   the kept picture   phone → watch, a DataItem on WEAR_PATH_PICTURE: the
 *                      last picture the phone left, there to draw from the
 *                      moment the watch app opens (the Apple Watch's
 *                      application context).
 *   a command          watch → phone, a request on WEAR_PATH_CMD, the exact
 *                      JSON Commands.kt writes and the phone's watchCommand
 *                      reads. The phone answers at once, and a request that
 *                      is not answered is tried once more a second later,
 *                      except the ones that must go once or not at all.
 *
 * Every name below is spelt the same on the phone's side. shared/wear-link.mjs
 * is where they are written down, and test/wear-link.mjs holds this Kotlin to
 * it: a path misspelt here is a message nobody ever hears, with nothing on
 * either side to say why.
 *
 * The rules (when the phone counts as in reach, when the waiting page comes
 * up, the hello, the check-in, the second try, which picture is too old to
 * draw) are LinkCore's, written against `Transport` and `Ticker` so the JVM
 * tests can run every one with a pretend phone and a pretend clock.
 * DataLayerLink is the same rules over Google's Data Layer; DemoLink answers
 * on the watch itself, for the screenshots and for Play's reviewers.
 */

/* The phone's capability: what Fractal Remote on an Android phone advertises (its res/values/wear.xml), and what this watch looks for. */
const val WEAR_CAPABILITY_PHONE = "fractal_remote_phone"

const val WEAR_PATH_PREFIX = "/fractal/"
const val WEAR_PATH_STATE = "/fractal/state"
const val WEAR_PATH_PICTURE = "/fractal/picture"
const val WEAR_PATH_CMD = "/fractal/cmd"

/* The kept picture's DataItem: the picture's JSON under one key, and when the phone put it there under the other. */
const val WEAR_PICTURE_KEY = "state"
const val WEAR_PICTURE_AT_KEY = "at"

/* A request the phone did not answer is tried once more after this (PhoneLink.swift: one more try a second later). */
const val WEAR_RETRY_MS = 1_000L

/*
 * WHAT THE PHONE ANSWERS A COMMAND WITH. Play services on the phone answers
 * a request whether or not Fractal Remote's JavaScript is running there: the
 * listener service is started for it either way. So the answer says which:
 * one byte, WEAR_REPLY_LISTENING, when Play is open and the command went to
 * it; nothing at all when the app is shut and the command was only held for a
 * moment (it is dropped unless the app is opened within fifteen seconds).
 * An answer of nothing to anything the watch asks brings up the waiting page
 * (LinkView.playClosed), which says to open the app on Play, rather than a
 * page of tiles whose taps go nowhere.
 */
const val WEAR_REPLY_LISTENING: Byte = 1

/*
 * The phone out of reach this long, and the waiting page comes up. Raising
 * the wrist wakes the watch app before the link is back, and the link
 * flickers off and on for a moment while it comes; each flicker used to swap
 * the whole screen on the Apple Watch for "Open Fractal Remote on your
 * phone". The last picture stays up, marked as reconnecting, and only a
 * phone gone this long gets the waiting page (PhoneLink.swift `grace`).
 */
const val WEAR_AWAY_MS = 8_000L

/* How long Google's answer to "which phones are about?" is waited for. One that never comes counts as no answer, and the watch asks again. */
const val WEAR_LOOK_MS = 10_000L

/* How long the phone's answer to one request is waited for. A phone that is there answers in a fraction of a second. */
const val WEAR_ANSWER_MS = 4_000L

/* This many requests in a row with no answer, and the watch stops drawing the pages as if they were live (LinkCore missed). */
const val WEAR_SILENT_AFTER = 2

/* On the waiting page, with the app on the watch's screen: how often the watch looks for the phone again, or asks again whether Play is open there (LinkCore askSoon). */
const val WEAR_ASK_MS = 4_000L

/** Which phone the watch has found, as far as it can tell. */
enum class PhoneSide {
    /** Not asked yet, or Google's watch link did not answer the question: nothing is said about the phone. */
    LOOKING,
    /** A phone in reach with Fractal Remote on it that talks to a Wear OS watch. */
    FOUND,
    /** A phone in reach with no Fractal Remote on it, or one too old to talk to this watch: the waiting page offers to open its page in Play on the phone. */
    NO_APP,
    /** No phone in reach at all. */
    NONE,
    /** The watch is paired with an iPhone, which Google's watch link does not reach. Nothing to wait for. */
    IPHONE
}

/** The "Open on phone" button's progress. */
enum class Opening { NOT_ASKED, OPENING, OPENED, FAILED }

/** Which sentence the waiting page leads with (the words are Words.kt's, picked by the screen). */
enum class Waiting {
    /** Paired with an iPhone: Words.NEEDS_ANDROID, and nothing to press. */
    NEEDS_ANDROID,
    /** A phone with no Fractal Remote, or an old one: Words.GET_PHONE_APP, with Open on phone. */
    GET_PHONE_APP,
    /** A phone newer than this watch: Words.UPDATE_WATCH. */
    UPDATE_WATCH,
    /** The phone is there, and not linked to the unit yet: Words.PHONE_NOT_CONNECTED. */
    PHONE_NOT_CONNECTED,
    /** The phone is in reach by Google's list, and answers nothing: Words.NOT_ANSWERING. */
    NOT_ANSWERING,
    /** Anything else: Words.OPEN_ON_PHONE, with Words.KEEP_PLAY_OPEN. */
    OPEN_ON_PHONE
}

/** What the screen draws from: the picture, and what is known about the phone. */
data class LinkView(
    /** The newest picture the phone sent or left, or null before any. */
    val picture: WatchState? = null,
    /** Whether the phone can be asked anything right now. */
    val reachable: Boolean = false,
    /** Whether it has been out of reach for WEAR_AWAY_MS: then the waiting page, else the last picture marked as reconnecting. */
    val away: Boolean = false,
    val phone: PhoneSide = PhoneSide.LOOKING,
    val opening: Opening = Opening.NOT_ASKED,
    /*
     * The phone answered, and nothing on it was listening: Fractal Remote is
     * shut there, or not on Play. The kept picture may still say linked, so
     * without this the pages would come up live and every tap would vanish.
     * A live picture, or an answer that says Play heard it, clears it.
     */
    val playClosed: Boolean = false,
    /** The last requests had no answer at all, though the phone counts as in reach (LinkCore missed). Any answer, or a live picture, clears it. */
    val silent: Boolean = false,
    /** The demo: every request is answered on the watch, nothing goes to a phone. */
    val demo: Boolean = false
) {
    /** The pages are up rather than the waiting page (the Apple Watch's root view, word for word). */
    val pagesUp: Boolean get() = picture != null && picture.linked && !picture.tooNew && !away && !playClosed && !silent

    /** Out of reach for a moment, the pages still up: the screen says Words.RECONNECTING over them. */
    val reconnecting: Boolean get() = pagesUp && !reachable

    /** What the waiting page says first, when it is up. */
    val waiting: Waiting
        get() = when {
            phone == PhoneSide.IPHONE -> Waiting.NEEDS_ANDROID
            phone == PhoneSide.NO_APP -> Waiting.GET_PHONE_APP
            picture?.tooNew == true -> Waiting.UPDATE_WATCH
            playClosed -> Waiting.OPEN_ON_PHONE
            silent -> Waiting.NOT_ANSWERING
            reachable && !away && picture != null && !picture.linked -> Waiting.PHONE_NOT_CONNECTED
            else -> Waiting.OPEN_ON_PHONE
        }
}

/** The watch's link to the phone. Every call is made on the main thread, and `view` says everything the screen draws. */
interface Link {
    val view: StateFlow<LinkView>

    /** Start listening and looking for the phone: when the activity is created. */
    fun start()

    /** Stop listening, cancel every clock: when the activity is destroyed. */
    fun stop()

    /** Ask the phone something. Dropped, as on the Apple Watch, when the phone is out of reach. */
    fun send(command: WatchCommand)

    /** The app came on the screen (true: resumed) or left it (false: paused). The check-in runs only between the two. */
    fun onScreen(on: Boolean)

    /** The app came back to the front: look for the phone again rather than wait to be told. */
    fun woke()

    /** Open Fractal Remote's page in Play on the phone (the waiting page's button for a phone without the app). */
    fun openOnPhone()
}

/*
 * THE CHECK-IN, ON A WEAR OS WATCH. The Apple Watch says "here" every
 * twenty seconds while its pages are up (watchHereDue, held to the phone's
 * own answers by pages.json). This watch says it whenever it is on its
 * screen and the phone is in reach, waiting page or not, by the same rule
 * with "the phone in reach" in place of "the pages are up".
 *
 * Why the difference: an iPhone knows by itself when the Apple Watch app is
 * awake (Apple's isReachable) and sends it pictures then. An Android phone
 * cannot tell whether the watch app is on the wrist or closed, so the phone's
 * half sends live pictures only to a watch that has asked for something
 * lately, and a watch on its waiting page ("your phone isn't connected to the
 * unit yet") that went quiet would never hear that the unit had connected.
 * The phone takes "here" as nothing but that, on both watches.
 */
fun wearHereDue(onScreen: Boolean, reachable: Boolean, lastSent: Long?, now: Long): Boolean =
    watchHereDue(onScreen = onScreen, pagesUp = reachable, demo = false, lastSent = lastSent, now = now)

/** A phone the watch can talk to: Google's node id, and whether it is near (connected directly rather than through the cloud). */
data class PhoneNode(val id: String, val nearby: Boolean)

/** What one look for the phone found. */
data class PhoneLook(
    /** The phones in reach that advertise WEAR_CAPABILITY_PHONE. */
    val app: List<PhoneNode>,
    /** Whether any phone at all is connected to the watch, with the app or without. */
    val anyPhone: Boolean,
    /** Google's watch link did not answer the question (Play services missing, or busy). */
    val failed: Boolean = false,
    /** Every phone connected to the watch, with the app or without: asked itself when the list above is empty (LinkCore probe). */
    val near: List<PhoneNode> = emptyList()
)

/** The phone to talk to: a near one before one reached through the cloud, then the first, as Google advises. */
fun pickPhone(app: List<PhoneNode>): PhoneNode? = app.firstOrNull { it.nearby } ?: app.firstOrNull()

/** What the link hears, handed to LinkCore on the main thread. */
interface TransportEvents {
    /** A picture's JSON: a live one (kept = false), or the kept one changed (kept = true). */
    fun picture(json: String, kept: Boolean)

    /** The phones in reach have changed: look again. */
    fun phonesChanged()
}

/*
 * THE DATA LAYER, AS LITTLE OF IT AS THE RULES NEED. GmsTransport (in
 * DataLayerLink.kt) is Google's; the tests' is a pretend phone. Each `done`
 * is called once, on the main thread.
 */
interface Transport {
    fun look(done: (PhoneLook) -> Unit)

    /** Send a request; done(the phone's answer) once it has answered, done(null) if it was not delivered or not answered. */
    fun request(nodeId: String, path: String, body: ByteArray, done: (ByteArray?) -> Unit)

    /** The kept picture's JSON, the newest if several phones left one, or null with none. */
    fun kept(done: (String?) -> Unit)

    fun listen(events: TransportEvents)

    /** Stop hearing anything: no more events after this. */
    fun quiet()
}

/** Cancels what `Ticker.after` set going. Calling it twice, or after it ran, does nothing. */
typealias Cancel = () -> Unit

/** The clock: the main thread's in the app, a pretend one in the tests. */
interface Ticker {
    /** Milliseconds from some fixed moment, never going back (the time of day can be changed; this cannot). */
    fun now(): Long

    /** Run `run` on the main thread after `ms`. */
    fun after(ms: Long, run: () -> Unit): Cancel
}

/** Which phone the watch is paired with, as the watch itself says. */
enum class PairedPhone { ANDROID, IPHONE, UNKNOWN }

/*
 * WHAT THE WATCH ITSELF KNOWS OF ITS PHONE: whether it is an iPhone, and the
 * way to open a page of Play on it. Both are androidx's (PhoneTypeHelper and
 * RemoteActivityHelper, from wear-phone-interactions and
 * wear-remote-interactions), kept behind this so the rules can be run
 * without them and the screen can be shown in the demo.
 */
interface PhoneStore {
    fun paired(): PairedPhone

    /** Open Fractal Remote's page in Play on the phone. done(true) once the phone has been asked, done(false) if it could not be. */
    fun openListing(done: (Boolean) -> Unit)

    /*
     * For the tests and nowhere else: the app's is RemotePhoneStore. With
     * this, the watch cannot tell an iPhone from an Android phone, and Open
     * on phone ends Opening.FAILED, which the waiting page says in words
     * (Words.OPEN_ON_PHONE_FAILED).
     */
    object Unavailable : PhoneStore {
        override fun paired() = PairedPhone.UNKNOWN
        override fun openListing(done: (Boolean) -> Unit) = done(false)
    }
}

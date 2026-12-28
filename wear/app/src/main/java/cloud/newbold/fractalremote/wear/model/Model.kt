/*
 * Every true-or-false, whole number, number and text in the picture is read
 * by the strict readers at the foot of this file, not kotlinx's own, which
 * take "true" in quotes for true and "1" in quotes for 1. Swift's decoder
 * takes neither, and the two watches must read one picture one way.
 */
@file:UseSerializers(StrictBoolean::class, StrictInt::class, StrictDouble::class, StrictString::class)

package cloud.newbold.fractalremote.wear.model

import java.math.BigDecimal
import java.math.RoundingMode
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.ln
import kotlin.math.roundToLong
import kotlinx.serialization.KSerializer
import kotlinx.serialization.Serializable
import kotlinx.serialization.UseSerializers
import kotlinx.serialization.descriptors.PrimitiveKind
import kotlinx.serialization.descriptors.PrimitiveSerialDescriptor
import kotlinx.serialization.encoding.Decoder
import kotlinx.serialization.encoding.Encoder
import kotlinx.serialization.json.JsonDecoder
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json

/*
 * WHAT THE PHONE SENDS.
 *
 * The Kotlin reading of shared/watch-link.mjs, field for field, and the
 * Apple Watch's Model.swift rule for rule: the Wear OS watch speaks the very
 * protocol the Apple Watch speaks, so a phone has one picture to build and
 * one set of commands to take, whichever watch is on the wrist. The phone
 * sends the whole picture each time (watchState there), so a watch that
 * missed a message is right again on the next.
 *
 * No Android and no Data Layer in this file, on purpose: it is the part that
 * is tested on its own, on the build machine, against the JSON the phone's
 * own code writes (mobile/watch-ci/Tests/WatchModelTests, the files the
 * Swift tests read too). A field renamed on the phone fails there, never on a
 * wrist.
 */

/** WATCH_LINK_VERSION in shared/watch-link.mjs: a picture with a higher `v` is from a phone newer than this watch. */
const val WATCH_LINK_VERSION = 1
/** At most this many pedals in a picture (the phone sends no more). */
const val WATCH_PEDALS_MAX = 12
/** A pedal offers at most four channels, A to D. */
const val WATCH_CHANNELS_MAX = 4
/** The tuner says in tune within this many cents of the note. */
const val WATCH_IN_TUNE_CENTS = 3
/** At most this many knobs on a quick edit sheet. */
const val WATCH_QUICK_MAX = 8
/** How often a turn of a knob may cross to the phone: about ten a second. */
const val WATCH_KNOB_MS = 100L
/** How long after the last turn the watch shows its own number before the phone's words. */
const val WATCH_KNOB_SETTLE_MS = 1_500L
/** How long a quick edit sheet waits for its knobs before it asks again, */
const val WATCH_KNOBS_ASK_MS = 2_500L
/** and how many times it asks: the first ask may be the one that woke the phone. */
const val WATCH_KNOBS_ASKS = 4
/** The check-in: "here" once this long has gone by with nothing sent, while the watch app is on screen. */
const val WATCH_HERE_MS = 20_000L
/** How often the watch asks itself whether a check-in is due. */
const val WATCH_HERE_TICK_MS = 2_000L

/*
 * Reading a picture: a field this watch does not know is left alone (a newer
 * phone may send more, by an update, than a watch on a wrist knows to read),
 * and a field it does know, of the wrong kind or missing where it is needed,
 * loses the picture, as Swift's decoder does. Every field a phone of an
 * older update may leave out is nullable with nothing in its place, never
 * given a default it would then be read as.
 */
private val pictureJson = Json {
    ignoreUnknownKeys = true
    isLenient = false
    explicitNulls = false
}

@Serializable
data class WatchPreset(
    val number: Int,
    val label: String,
    val name: String
)

@Serializable
data class WatchPedal(
    val id: Int,
    val short: String,
    val name: String,
    val on: Boolean,
    val fill: String,
    val ink: String,
    /*
     * The channel it is on ("B"), and the ones a hold may switch it to (A to
     * D). Nullable, like the metronome: a phone that has not had the update
     * that sends them sends neither, and that is "none to choose", so a hold
     * does nothing.
     */
    val channel: String? = null,
    val channels: List<String>? = null,
    /*
     * What Play's tile says for it, drawn under its name: on an AM4's amp,
     * "Boost on", "Boost off" or "Amp off", and "" for every other pedal. The
     * phone's own word, never worked out here.
     */
    val word: String? = null
) {
    /** Whether a hold offers a choice: two channels or more, as on the phone. */
    val canPickChannel: Boolean get() = (channels?.size ?: 0) > 1

    /** The word to draw under the name, or null for none: "" is none, as the channel's is. */
    val wordLine: String? get() = word?.takeIf { it.isNotEmpty() }
}

@Serializable
data class WatchTuner(
    val on: Boolean,
    val note: String,
    val octave: Int,
    val cents: Int,
    val inTune: Boolean,
    /*
     * The tuner is shown on the unit alone, as chosen on the phone
     * (shared/watch-link.mjs tunerOnUnit); none for a tuner the phone and the
     * watch show too, and from a phone that never says.
     */
    val onUnit: Boolean? = null
)

/** The metronome's word to the watch: tap on every beat at this tempo, or not. */
@Serializable
data class WatchMetronome(
    val on: Boolean,
    val bpm: Double
)

/*
 * THE TEMPO PAGE'S PICTURE (tempoForWatch in shared/watch-link.mjs). All of
 * it is the phone's word; the watch never guesses.
 *
 *   bpm      the unit's tempo as the phone's Tap button shows it; none where
 *            none is known (a dash, and Tap still taps).
 *   tap      whether the phone's own Tap sends anything for this unit on
 *            this connection. Where it does not, the button is switched off
 *            and `why` is said under it.
 *   why      the phone's sentence for that, word for word.
 *   wrist    the metronome's "Tap on the watch" switch.
 *   running  whether the metronome is on at all: the wrist taps only while
 *            it is.
 */
@Serializable
data class WatchTempo(
    val bpm: Double? = null,
    val tap: Boolean,
    val why: String? = null,
    val wrist: Boolean? = null,
    val running: Boolean? = null
)

/** The tempo as the page writes it: the whole number the phone's Tap button shows, or a dash for none. */
fun tempoNumber(bpm: Double?): String {
    if (bpm == null || !bpm.isFinite() || bpm <= 0) return Words.NO_NUMBER
    return bpm.roundToLong().toString()
}

/*
 * THE WATCH'S PAGES: WHICH ARE DRAWN, AND IN WHAT ORDER. Both are chosen on
 * the phone (Settings, Watch pages) and sent in the picture: `pages`, every
 * page's name in the order chosen, and `hidden`, the names of those not to
 * draw. The watch draws the ones shown in that order and opens on the first.
 * The names are WATCH_PAGES in shared/watch-link.mjs, and `usual` is its
 * order: what the watch draws when the phone says none.
 */
enum class WatchPage(val key: String) {
    SCENES("scenes"), PEDALS("pedals"), PRESETS("presets"), TEMPO("tempo"), TUNER("tuner");

    companion object {
        /** The usual order: Scenes, Pedals, Presets, Tempo, Tuner. */
        val usual: List<WatchPage> = listOf(SCENES, PEDALS, PRESETS, TEMPO, TUNER)

        /*
         * THE PAGES BY THE NUMBERS THE APPLE WATCH'S SCREENSHOTS HAVE ALWAYS
         * CALLED THEM: 0 Scenes, 1 Pedals, 2 Presets, 3 Tuner, and Tempo,
         * which came later, 4. By name, never by place, so a picture asked
         * for by number is of the same page wherever the order puts it.
         */
        val numbers: List<WatchPage> = listOf(SCENES, PEDALS, PRESETS, TUNER, TEMPO)

        /** The page a screenshot's number asks for; null for a number that is no page. */
        fun numbered(n: Int): WatchPage? = numbers.getOrNull(n)

        /** A page by the name the phone sends, exactly as it sends it; null for any other word. */
        fun named(name: String): WatchPage? = entries.firstOrNull { it.key == name }
    }
}

/*
 * THREE RULES, each its namesake in shared/watch-link.mjs word for word, and
 * held to the same answers (pages.json, written by that file's rules).
 *
 * watchPageOrder: a full order of the pages out of anything the phone sent:
 * the names it knows, each once, in the order given, then whatever is
 * missing in the usual order. Always every page.
 */
fun watchPageOrder(names: List<String>?): List<WatchPage> {
    val out = mutableListOf<WatchPage>()
    for (name in names.orEmpty()) {
        val page = WatchPage.named(name)
        if (page != null && page !in out) out += page
    }
    for (page in WatchPage.usual) if (page !in out) out += page
    return out
}

/*
 * watchPagesHidden: the hidden pages out of anything: the names it knows,
 * each once, told in the usual order. EVERY PAGE IS NONE: a watch always
 * has a page. So is no list, an empty one, or one of names nobody knows.
 */
fun watchPagesHidden(names: List<String>?): List<WatchPage> {
    val said = names.orEmpty()
    val out = WatchPage.usual.filter { it.key in said }
    return if (out.size < WatchPage.usual.size) out else emptyList()
}

/** watchPagesShown: what the watch draws, the order with the hidden pages left out. Never empty; the first is the page it opens on. */
fun watchPagesShown(pages: List<String>?, hidden: List<String>?): List<WatchPage> {
    val off = watchPagesHidden(hidden)
    return watchPageOrder(pages).filter { it !in off }
}

/*
 * THE PAGE ON SHOW: the one the wearer swiped to while it is still drawn, and
 * the first drawn page otherwise: before any swipe, and when the page they
 * were on has just been hidden.
 */
fun watchPageOnShow(swiped: WatchPage?, shown: List<WatchPage>): WatchPage =
    if (swiped != null && swiped in shown) swiped else shown.firstOrNull() ?: WatchPage.SCENES

/*
 * THE TUNER, AND LEAVING ITS PAGE (each its namesake in shared/watch-link.mjs).
 *
 * watchTunerStopsOnLeaving: leaving the tuner's page turns the tuner off (a
 * unit set to mute while it tunes must not be left muted by a swipe), unless
 * the phone has said it stays (its "Stays on when you swipe away" switch, the
 * picture's `tunerStays`). Absent is off.
 */
fun watchTunerStopsOnLeaving(tunerOn: Boolean, stays: Boolean?): Boolean = tunerOn && stays != true

/*
 * watchTunerStopsOnHiding: the tuner's page hidden in the phone's list while
 * the tuner is on turns it off WHATEVER THE SWITCH SAYS: there would be no
 * page left on the watch to stop it from.
 */
fun watchTunerStopsOnHiding(was: List<WatchPage>, now: List<WatchPage>, tunerOn: Boolean): Boolean =
    tunerOn && WatchPage.TUNER in was && WatchPage.TUNER !in now

/*
 * QUICK EDIT. A pedal held, where the phone offers it, opens its channels in
 * one row and, under them, a list of the block's knobs; a tap picks one and
 * the crown or bezel turns it. The knobs are the phone's: the ones its own
 * Edit page draws first for that block, read and written by the phone. The
 * watch never decides what is a knob.
 *
 * ONE KNOB, as the picture carries it:
 *
 *   key      which knob, in the phone's own word, sent back with a turn.
 *   at       where it sits in its range, 0 to 1.
 *   name     what the row calls it.
 *   text     its value as the phone's Edit page writes it ("6.20").
 *   min, max, log, unit
 *            its range, whether its scale is logarithmic (a frequency), and
 *            its unit: enough for the watch to write the number as the crown
 *            turns, without waiting for the phone to answer.
 *
 * Only the key and the place are needed to read one; every other field is
 * nullable, so one missing never loses the whole picture.
 */
@Serializable
data class WatchKnob(
    val key: String,
    val at: Double,
    val name: String? = null,
    val text: String? = null,
    val min: Double? = null,
    val max: Double? = null,
    val log: Boolean? = null,
    val unit: String? = null
) {
    /*
     * What its row says for its value: the phone's own words while the crown
     * has not moved it (`turned` null), and, while the crown is ahead of the
     * phone, the number worked out here by the phone's own rule. With no range
     * to work it out from, the phone's words stay until it answers.
     */
    fun shown(turned: Double?): String {
        if (turned == null) return text ?: ""
        val value = watchKnobValue(turned, min, max, log) ?: return text ?: ""
        return watchKnobText(value, unit)
    }

    /** Where it sits, 0 to 1: where the crown has put it, or where the phone says it is. */
    fun place(turned: Double?): Double = watchKnobAt(turned ?: at)
}

/** The open sheet's knobs: the pedal they are for, and up to eight of them. None is a block with no knobs to show: its sheet is its channels. */
@Serializable
data class WatchQuick(
    val id: Int,
    val knobs: List<WatchKnob>? = null
)

/*
 * FIVE RULES, each its namesake in shared/watch-link.mjs word for word, and
 * held to the same answers by pages.json.
 *
 * watchKnobAt: a place in a knob's range, 0 to 1, to three places: what the
 * watch sends and the phone takes.
 */
fun watchKnobAt(x: Double): Double {
    if (!x.isFinite()) return 0.0
    return floor(x.coerceIn(0.0, 1.0) * 1000 + 0.5) / 1000
}

/*
 * watchKnobValue: the value a place in a knob's range comes to, by the scale
 * the phone's Edit page uses (a straight line, or a logarithmic one for a
 * frequency), to three places. Null for a knob with no range.
 */
fun watchKnobValue(at: Double, low: Double?, high: Double?, curved: Boolean?): Double? {
    if (!at.isFinite() || low == null || high == null || !low.isFinite() || !high.isFinite() || high <= low) return null
    val t = at.coerceIn(0.0, 1.0)
    val v = if (curved == true && low > 0) exp(ln(low) + t * (ln(high) - ln(low))) else low + t * (high - low)
    return floor(v * 1000 + 0.5) / 1000
}

/*
 * watchKnobText: a value as the phone's Edit page writes it under a knob: two
 * places, or a whole number from a thousand up, then the unit after a space.
 * A dash for no number.
 *
 * The two places are JavaScript's toFixed(2), which rounds the number's exact
 * value, a tie away from nought, and keeps the sign of a small negative
 * ("-0.00"). Java's own String.format rounds the shortest decimal instead
 * (1.005 is "1.01" there and "1.00" on the phone), so it is not used.
 */
fun watchKnobText(value: Double?, unit: String?): String {
    var number = Words.NO_NUMBER
    if (value != null && value.isFinite() && abs(value) < 1e15) {
        number = if (abs(value) >= 1000) {
            floor(value + 0.5).toLong().toString()
        } else {
            val fixed = BigDecimal(value).setScale(2, RoundingMode.HALF_UP).toPlainString()
            if (value < 0 && !fixed.startsWith("-")) "-$fixed" else fixed
        }
    }
    return if (!unit.isNullOrEmpty()) "$number $unit" else number
}

/** watchKnobWait: how long before a turn may go, in milliseconds: nothing when the last went WATCH_KNOB_MS ago or more, or none has gone. */
fun watchKnobWait(lastSent: Long?, now: Long): Long {
    if (lastSent == null) return 0
    return maxOf(0L, minOf(WATCH_KNOB_MS, lastSent + WATCH_KNOB_MS - now))
}

/** The line under the pedals (watchHoldLine in shared/watch-link.mjs): quick edit only where the phone's picture offers it. */
fun pedalHoldLine(quickEdit: Boolean?): String = if (quickEdit == true) Words.HOLD_QUICK else Words.HOLD_CHANNELS

/** The open sheet's knobs for this pedal as the phone last said them: null while it has not (still reading, or another pedal's). */
fun watchQuickFor(quick: WatchQuick?, pedal: Int): WatchQuick? = quick?.takeIf { it.id == pedal }

/** The knob the crown turns: the one tapped while it is still listed, and the first otherwise. Null with none. */
fun watchKnobPicked(knobs: List<WatchKnob>, key: String?): WatchKnob? =
    knobs.firstOrNull { key != null && it.key == key } ?: knobs.firstOrNull()

@Serializable
data class WatchState(
    val v: Int,
    val at: Double,
    val linked: Boolean,
    val preset: WatchPreset,
    val canPrevious: Boolean,
    val canNext: Boolean,
    val scene: Int,
    val scenes: List<String>,
    val pedals: List<WatchPedal>,
    val tuner: WatchTuner,
    /** Null: a phone older than the metronome sends none, and that is "off". */
    val metronome: WatchMetronome? = null,
    /** The Tempo page's picture. Only a phone that has heard this watch say it has that page sends one. */
    val tempo: WatchTempo? = null,
    /** The phone's "stays on when you swipe away" switch for the tuner. None is off. */
    val tunerStays: Boolean? = null,
    /** The pages in the order chosen on the phone, by name, and those of them not to draw. Neither is every page in the usual order. */
    val pages: List<String>? = null,
    val hidden: List<String>? = null,
    /** Whether a pedal held offers quick edit, and the open sheet's knobs once the phone has read them. */
    val quickEdit: Boolean? = null,
    val quick: WatchQuick? = null
) {
    /** The pages in the order chosen: `pages` repaired, or the usual order. */
    val order: List<WatchPage> get() = watchPageOrder(pages)

    /** The pages to draw, in order: `order` with the hidden ones left out. Never empty. */
    val shown: List<WatchPage> get() = watchPagesShown(pages, hidden)

    /** A phone newer than this watch: the watch says so rather than misreading it. */
    val tooNew: Boolean get() = v > WATCH_LINK_VERSION

    /** What the preset page says on its top line: the slot, "012". */
    val slotLine: String get() = if (preset.number >= 0 && preset.label.isNotEmpty()) preset.label else Words.NO_NUMBER

    /** And its big line: the name, or a word for none. */
    val nameLine: String
        get() {
            if (preset.number < 0) return Words.NO_PRESET
            /* Swift's .whitespaces: spaces of every kind and tabs, never a line's end. */
            val name = preset.name.trim { it == '\t' || Character.getType(it) == Character.SPACE_SEPARATOR.toInt() }
            return name.ifEmpty { Words.UNTITLED }
        }

    companion object {
        /** A picture as the phone sends it, or null for one this watch cannot read (then nothing is drawn from it). */
        fun decode(json: String): WatchState? = try {
            pictureJson.decodeFromString(serializer(), json)
        } catch (_: SerializationException) {
            null
        } catch (_: IllegalArgumentException) {
            null
        }

        private val abcd = listOf("A", "B", "C", "D")

        /** The picture the demo and the screenshots draw: the Apple Watch's own sample. */
        val sample = WatchState(
            v = 1,
            at = 0.0,
            linked = true,
            preset = WatchPreset(number = 12, label = "012", name = "Crunch Rhythm"),
            canPrevious = true,
            canNext = true,
            scene = 1,
            scenes = listOf("Clean", "Crunch", "Lead", "Solo", "Ambient", "Scene 6", "Scene 7", "Scene 8"),
            pedals = listOf(
                WatchPedal(46, "CMP", "Compressor 1", true, "#3f7fbf", "#ffffff", "A", abcd),
                WatchPedal(50, "DRV", "Drive 1", true, "#c0392b", "#ffffff", "B", abcd),
                WatchPedal(58, "AMP", "Amp 1", true, "#b8860b", "#ffffff", "A", abcd),
                WatchPedal(62, "CAB", "Cab 1", true, "#5a8a5f", "#ffffff", "A", abcd),
                WatchPedal(70, "DLY", "Delay 1", false, "#2e86ab", "#ffffff", "C", abcd),
                WatchPedal(66, "REV", "Reverb 1", true, "#8e44ad", "#ffffff", "A", abcd)
            ),
            tuner = WatchTuner(on = false, note = "", octave = -1, cents = 0, inTune = false),
            tempo = WatchTempo(bpm = 120.0, tap = true, why = "", wrist = false, running = false)
        )

        /** The demo's knobs for a held pedal: four of a drive's, one of them a frequency, as a phone would list them. */
        fun demoQuick(id: Int) = WatchQuick(
            id = id,
            knobs = listOf(
                WatchKnob("1", 0.62, "Drive", "6.20", 0.0, 10.0, false, ""),
                WatchKnob("2", 0.5, "Tone", "5.00", 0.0, 10.0, false, ""),
                WatchKnob("3", 1.0, "Mix", "100.00 %", 0.0, 100.0, false, "%"),
                WatchKnob("4", 0.5, "Low Cut", "632.46 Hz", 20.0, 20000.0, true, "Hz")
            )
        )
    }

    /*
     * THE DEMO'S PICTURES, for the screenshots and for trying the pages with
     * no phone in reach: the Apple Watch's own, so the two watches' pictures
     * are of the same rig.
     *
     * am4Demo: an AM4's four scenes and four pedals, the shape that fills the
     * page, with the amp saying its boost as an AM4's phone sends it.
     */
    val am4Demo: WatchState
        get() = copy(
            scenes = listOf("Clean", "Overdrive", "Lead Bright", "Lead Cranked"),
            scene = 2,
            pedals = listOf(
                WatchPedal(46, "CMP", "Compressor", false, "#b8a03a", "#000000", "A", abcd),
                WatchPedal(50, "DRV", "Drive", true, "#e8402a", "#000000", "A", abcd),
                WatchPedal(58, "AMP", "Amp", false, "#8a8f99", "#ffffff", "C", abcd, word = "Boost off"),
                WatchPedal(70, "DLY", "Delay", true, "#2f6ff0", "#ffffff", "A", abcd)
            )
        )

    /** The sample with its AMP pedal dark and "Boost off" under its name, as the phone sends it for an AM4. */
    val boostDemo: WatchState
        get() = copy(pedals = pedals.map { if (it.id == 58) it.copy(on = false, word = "Boost off") else it })

    /** The sample with quick edit offered, as a phone that offers it would say. */
    val quickDemo: WatchState
        get() = copy(quickEdit = true)

    /*
     * THE DEMO ANSWERS each request here, the way the phone would: only what
     * the phone takes is changed (a scene that is there, a channel the pedal
     * offers, a knob the open sheet lists), and nothing else moves.
     */
    fun answering(command: WatchCommand): WatchState = when (command) {
        WatchCommand.Hello, WatchCommand.Here -> this
        /* The demo has no unit to count a tap, so the number stays. */
        WatchCommand.Tap -> this
        is WatchCommand.Wrist -> copy(tempo = tempo?.copy(wrist = command.on))
        is WatchCommand.Scene -> if (command.index in scenes.indices) copy(scene = command.index) else this
        /* Changed in place, so a pedal switched on or off keeps its channels. */
        is WatchCommand.Pedal -> copy(pedals = pedals.map { if (it.id == command.id) it.copy(on = command.on) else it })
        /* Only a channel that pedal offers, as the phone takes only those. */
        is WatchCommand.Channel -> copy(pedals = pedals.map {
            if (it.id == command.id && it.channels?.contains(command.channel) == true) it.copy(channel = command.channel) else it
        })
        is WatchCommand.Preset -> {
            val number = maxOf(0, preset.number + if (command.step < 0) -1 else 1)
            copy(preset = preset.copy(number = number, label = number.toString().padStart(3, '0')))
        }
        is WatchCommand.Tuner -> copy(
            tuner = if (command.on) WatchTuner(true, "E", 2, -6, false) else WatchTuner(false, "", -1, 0, false)
        )
        /* Only where quick edit is offered, and only a pedal a hold opens; closing lets them go. */
        is WatchCommand.Knobs -> {
            val id = command.id
            if (id != null && quickEdit == true && pedals.any { it.id == id && it.canPickChannel }) copy(quick = demoQuick(id))
            else copy(quick = null)
        }
        /* Only a knob the open sheet lists for that pedal: put there, and its words written by the watch's own rule. */
        is WatchCommand.Knob -> {
            val open = quick
            if (open == null || open.id != command.id) this
            else copy(quick = open.copy(knobs = open.knobs.orEmpty().map {
                if (it.key == command.key) {
                    val at = watchKnobAt(command.at)
                    it.copy(at = at, text = it.copy(at = at).shown(at))
                } else it
            }))
        }
    }
}

/*
 * THE CHECK-IN (watchHereDue in shared/watch-link.mjs, held to the same
 * answers by pages.json). While the watch app is ON ITS SCREEN with its pages
 * up, it says "here" whenever WATCH_HERE_MS have gone by since it last sent
 * the phone anything. Never from the waiting page, never in the demo, and
 * never with the app off the screen. The rule takes the clock, so the tests
 * hand it one.
 */
fun watchHereDue(onScreen: Boolean, pagesUp: Boolean, demo: Boolean, lastSent: Long?, now: Long): Boolean {
    if (!onScreen || !pagesUp || demo) return false
    if (lastSent == null) return true
    return now - lastSent >= WATCH_HERE_MS
}

/*
 * HOW TALL A TILE IS WHEN THERE ARE FEW (Model.swift, fillHeight). When there
 * are four or fewer (an AM4's, a VP4's), the rows share the page between
 * them; more than that and a tile is the height it always had, on a page that
 * scrolls. `fillHeight` is what one tile comes to when they share it, and
 * never less than `least`.
 */
fun fillHeight(count: Int, columns: Int, room: Double, least: Double, spacing: Double = 4.0): Double {
    if (!fewTiles(count) || columns <= 0 || room <= 0) return least
    val rows = (count + columns - 1) / columns
    val each = floor((room - spacing * (rows - 1)) / rows)
    return maxOf(least, each)
}

/** Whether a page's tiles are few enough to share it: one to four. */
fun fewTiles(count: Int): Boolean = count in 1..4

/** The tiles' places, row by row, `columns` to a row; a short last row is filled out with null, so its tiles keep their width. */
fun tileRows(count: Int, columns: Int): List<List<Int?>> {
    if (count <= 0 || columns <= 0) return emptyList()
    return (0 until count step columns).map { start -> (start until start + columns).map { if (it < count) it else null } }
}

/** Scenes two across; one alone across the whole page. */
fun sceneColumns(count: Int): Int = if (count <= 1) 1 else 2

/** Pedals two across when there are four or fewer, one alone across the whole page, three across otherwise. */
fun pedalColumns(count: Int): Int = when {
    count <= 1 -> 1
    count <= 4 -> 2
    else -> 3
}

/*
 * HOW ROUND THE CORNERS OF A SQUARE SCREEN ARE, near enough, from how wide it
 * is: about a fifth of the width. The metronome's light on the edge of a
 * square watch follows them; a round watch's is a circle. Never less than a
 * line's own roundness, and nothing for a width that is not one.
 */
fun watchEdgeRadius(width: Double): Double {
    if (!width.isFinite() || width <= 0) return 0.0
    /* Swift's rounded(): to the nearest, a half up (the width is never below nought here). */
    return maxOf(12.0, floor(width * 0.2 + 0.5))
}

/*
 * THE BIGGEST SIZE AT WHICH A NAME'S LONGEST WORD FITS ITS TILE'S WIDTH, so
 * that a grown name never breaks a word in two: a name's words wrap between
 * them, never inside one. `perChar` is a letter's width as a share of the
 * size, a little over the average, so the estimate errs small.
 */
fun wordFitSize(name: String, width: Double, perChar: Double = 0.62): Double {
    val longest = name.split(' ').filter { it.isNotEmpty() }.maxOfOrNull { it.length } ?: 0
    if (longest <= 0 || width <= 0 || perChar <= 0) return Double.POSITIVE_INFINITY
    return floor(width / (longest * perChar))
}

/** A shared page's scene name: grown with its tile, no bigger than lets its longest word fit, and never under 11. */
fun sceneNameSize(name: String, tall: Double, wide: Double): Double =
    maxOf(11.0, minOf(grownSize(tall, share = 0.28, least = 14.0, most = 24.0), wordFitSize(name, wide)))

/** A size that grows with its tile, from `least` (the size it always had) to `most`. */
fun grownSize(tall: Double, share: Double, least: Double, most: Double): Double =
    maxOf(least, minOf(most, floor(tall * share)))

/** Where the tuner's needle sits, -1 (50 cents flat) to 1 (50 sharp). */
fun needleOffset(cents: Int): Double = cents.coerceIn(-50, 50) / 50.0

/** A colour the phone sends ("#c0392b") as three numbers from 0 to 1, or null for anything that is not one. */
data class Rgb(val r: Double, val g: Double, val b: Double)

fun rgb(hex: String): Rgb? {
    val s = hex.removePrefix("#")
    if (s.length != 6 || !s.all { it in '0'..'9' || it in 'a'..'f' || it in 'A'..'F' }) return null
    val n = s.toInt(16)
    return Rgb(((n shr 16) and 0xff) / 255.0, ((n shr 8) and 0xff) / 255.0, (n and 0xff) / 255.0)
}

/*
 * THE STRICT READERS. A value is read only as what it is: true or false
 * unquoted, a number unquoted (a whole number for a whole number, as Swift's
 * Int takes 12 and 12.0 and nothing with a fraction), text in quotes. Anything
 * else is a picture this watch cannot read, and is not drawn, as on the Apple
 * Watch. Writing goes through as kotlinx would write it (only the tests write
 * a picture).
 */
private fun primitive(decoder: Decoder): JsonPrimitive {
    val json = decoder as? JsonDecoder ?: throw SerializationException("the picture is read from JSON only")
    return json.decodeJsonElement() as? JsonPrimitive ?: throw SerializationException("a list or an object where one value was expected")
}

private fun unquotedNumber(p: JsonPrimitive): Double {
    if (p.isString || p.booleanOrNull != null) throw SerializationException("${p} is not a number")
    return p.doubleOrNull?.takeIf { it.isFinite() } ?: throw SerializationException("${p} is not a number")
}

internal object StrictBoolean : KSerializer<Boolean> {
    override val descriptor = PrimitiveSerialDescriptor("fractal.Boolean", PrimitiveKind.BOOLEAN)
    override fun deserialize(decoder: Decoder): Boolean {
        val p = primitive(decoder)
        if (p.isString) throw SerializationException("${p} in quotes is not true or false")
        return p.booleanOrNull ?: throw SerializationException("${p} is not true or false")
    }
    override fun serialize(encoder: Encoder, value: Boolean) = encoder.encodeBoolean(value)
}

internal object StrictInt : KSerializer<Int> {
    override val descriptor = PrimitiveSerialDescriptor("fractal.Int", PrimitiveKind.INT)
    override fun deserialize(decoder: Decoder): Int {
        val n = unquotedNumber(primitive(decoder))
        if (n != floor(n) || n < Int.MIN_VALUE || n > Int.MAX_VALUE) throw SerializationException("$n is not a whole number")
        return n.toInt()
    }
    override fun serialize(encoder: Encoder, value: Int) = encoder.encodeInt(value)
}

internal object StrictDouble : KSerializer<Double> {
    override val descriptor = PrimitiveSerialDescriptor("fractal.Double", PrimitiveKind.DOUBLE)
    override fun deserialize(decoder: Decoder): Double = unquotedNumber(primitive(decoder))
    override fun serialize(encoder: Encoder, value: Double) = encoder.encodeDouble(value)
}

internal object StrictString : KSerializer<String> {
    override val descriptor = PrimitiveSerialDescriptor("fractal.String", PrimitiveKind.STRING)
    override fun deserialize(decoder: Decoder): String {
        val p = primitive(decoder)
        if (!p.isString) throw SerializationException("${p} is not text in quotes")
        return p.content
    }
    override fun serialize(encoder: Encoder, value: String) = encoder.encodeString(value)
}

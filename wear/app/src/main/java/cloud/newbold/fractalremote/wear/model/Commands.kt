package cloud.newbold.fractalremote.wear.model

import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.doubleOrNull

/*
 * WHAT THE WATCH MAY ASK.
 *
 * The eleven things, each written exactly as the Apple Watch writes it
 * (Model.swift, WatchCommand.json): the same keys in the same order, no
 * spaces, a knob's place to three figures. The phone reads them with
 * watchCommand in shared/watch-link.mjs and drops anything else, so a watch
 * that wrote one differently would simply never be heard, with nothing on
 * either side to say why. commands.json (mobile/watch-ci/Tests/WatchModelTests,
 * written from the phone's own rules) is every command as the Apple Watch
 * sends it, and the tests here write each one and compare the text.
 *
 * Each command's JSON is written on ONE line on purpose: test/wear-link.mjs
 * reads this file and checks the keys after each "do" against the fixture.
 */

/** What this watch knows, said in its hello (WATCH_KNOWS in shared/watch-link.mjs): the Apple Watch's list, so the phone treats the two alike. */
val WATCH_KNOWS: List<String> = listOf("pages", "tempo", "stay", "here", "quick")

sealed class WatchCommand {
    /** Said when the phone comes into reach: who this watch is, by what it knows. */
    data object Hello : WatchCommand()
    /** The check-in: the watch app is on screen. Nothing for the phone to do but stay awake. */
    data object Here : WatchCommand()
    /** One tap of the phone's own Tap button: the Tempo page's button. */
    data object Tap : WatchCommand()
    /** The metronome's tap on the wrist, on or off: the Tempo page's switch. */
    data class Wrist(val on: Boolean) : WatchCommand()
    data class Scene(val index: Int) : WatchCommand()
    data class Pedal(val id: Int, val on: Boolean) : WatchCommand()
    /** One preset back or on: any step is sent as one, which is all the phone takes. */
    data class Preset(val step: Int) : WatchCommand()
    data class Tuner(val on: Boolean) : WatchCommand()
    /** That block onto that channel, by the letter the phone sent ("B"). */
    data class Channel(val id: Int, val channel: String) : WatchCommand()
    /** Quick edit: a held pedal's sheet opened, so its knobs are wanted; null when it closes. */
    data class Knobs(val id: Int?) : WatchCommand()
    /** Quick edit: that knob of that pedal to that place in its range, 0 to 1. */
    data class Knob(val id: Int, val key: String, val at: Double) : WatchCommand()

    /*
     * SENT ONCE OR NOT AT ALL (shared/wear-link.mjs WEAR_ONCE). A request that
     * did not go is tried once more a second later, which is right for a
     * scene and wrong for a tap: a tap is a beat, and one that lands a second
     * late is a beat that was never played. A check-in has the next one two
     * seconds off. And quick edit's two: a turn a second late would land over
     * a newer one, and a sheet that has not been answered asks again by itself.
     */
    val once: Boolean
        get() = this == Tap || this == Here || this is Knobs || this is Knob

    /** The command as the phone reads it, written by hand so the order of the keys never changes under the tests. */
    val json: String
        get() = when (this) {
            Hello -> "{\"do\":\"hello\",\"knows\":[\"pages\",\"tempo\",\"stay\",\"here\",\"quick\"]}"
            Here -> "{\"do\":\"here\"}"
            Tap -> "{\"do\":\"tap\"}"
            is Wrist -> "{\"do\":\"wrist\",\"on\":$on}"
            is Scene -> "{\"do\":\"scene\",\"index\":$index}"
            is Pedal -> "{\"do\":\"pedal\",\"id\":$id,\"on\":$on}"
            is Preset -> "{\"do\":\"preset\",\"step\":${if (step < 0) -1 else 1}}"
            is Tuner -> "{\"do\":\"tuner\",\"on\":$on}"
            is Channel -> "{\"do\":\"channel\",\"id\":$id,\"channel\":${jsonText(channel)}}"
            is Knobs -> "{\"do\":\"knobs\",\"id\":${id?.toString() ?: "null"}}"
            is Knob -> "{\"do\":\"knob\",\"id\":$id,\"key\":${jsonText(key)},\"at\":${watchKnobAt(at)}}"
        }

    companion object {
        /*
         * A command read back from its JSON, or null for anything that is not
         * one of the eleven in the shape the phone reads: a number where a
         * number is, true or false where they are. Never sent by the watch;
         * the demo and the tests read commands with it, and the tests hold it
         * to what the phone itself takes (commands.json).
         */
        fun parse(json: String): WatchCommand? {
            val o = try {
                Json.parseToJsonElement(json) as? JsonObject
            } catch (_: SerializationException) {
                null
            } ?: return null
            return when (text(o["do"])) {
                "hello" -> Hello
                "here" -> Here
                "tap" -> Tap
                "wrist" -> flag(o["on"])?.let { Wrist(it) }
                "scene" -> whole(o["index"])?.let { Scene(it) }
                "pedal" -> {
                    val id = whole(o["id"]) ?: return null
                    flag(o["on"])?.let { Pedal(id, it) }
                }
                "preset" -> whole(o["step"])?.let { Preset(it) }
                "tuner" -> flag(o["on"])?.let { Tuner(it) }
                "channel" -> {
                    val id = whole(o["id"]) ?: return null
                    text(o["channel"])?.let { Channel(id, it) }
                }
                "knobs" -> if (o["id"] is JsonNull) Knobs(null) else whole(o["id"])?.let { Knobs(it) }
                "knob" -> {
                    val id = whole(o["id"]) ?: return null
                    val key = text(o["key"]) ?: return null
                    number(o["at"])?.let { Knob(id, key, it) }
                }
                else -> null
            }
        }

        private fun text(e: JsonElement?): String? = (e as? JsonPrimitive)?.takeIf { it.isString }?.content
        private fun flag(e: JsonElement?): Boolean? = (e as? JsonPrimitive)?.takeIf { !it.isString }?.booleanOrNull
        private fun number(e: JsonElement?): Double? =
            (e as? JsonPrimitive)?.takeIf { !it.isString && it.booleanOrNull == null }?.doubleOrNull?.takeIf { it.isFinite() }
        private fun whole(e: JsonElement?): Int? {
            val n = number(e) ?: return null
            return if (n == Math.floor(n) && n >= Int.MIN_VALUE && n <= Int.MAX_VALUE) n.toInt() else null
        }
    }
}

/*
 * WHETHER THE PHONE TAKES IT, for the picture it last sent: watchCommand in
 * shared/watch-link.mjs, rule for rule. The watch's pages offer only what the
 * picture shows, so this is what a page asks before it offers a button (a
 * scene that is there, a channel the pedal has, a knob the open sheet
 * lists), and the tests hold it to the phone's own answers in commands.json.
 * It never sends anything and never changes what is sent; the phone checks
 * again for itself.
 */
fun phoneTakes(command: WatchCommand, state: WatchState?): Boolean = when (command) {
    WatchCommand.Hello, WatchCommand.Here -> true
    is WatchCommand.Scene -> command.index >= 0 && command.index < (state?.scenes?.size ?: 0)
    is WatchCommand.Pedal -> state?.pedals?.any { it.id == command.id } == true
    is WatchCommand.Channel -> state?.pedals?.firstOrNull { it.id == command.id }?.channels?.contains(command.channel) == true
    is WatchCommand.Preset -> command.step == 1 || command.step == -1
    is WatchCommand.Tuner -> true
    WatchCommand.Tap -> state?.tempo?.tap == true
    is WatchCommand.Wrist -> state?.tempo != null
    is WatchCommand.Knobs -> when {
        state?.quickEdit != true -> false
        command.id == null -> true
        else -> state.pedals.firstOrNull { it.id == command.id }?.canPickChannel == true
    }
    is WatchCommand.Knob -> {
        val open = state?.quick?.takeIf { state.quickEdit == true }
        open != null && open.id == command.id && open.knobs.orEmpty().any { it.key == command.key } &&
            command.at.isFinite() && command.at >= 0 && command.at <= 1
    }
}

/*
 * A string as JSON, in its quotes, escaped. The channel and a knob's key are
 * the phone's own words sent back, a letter or a number today; written
 * through the encoder rather than pasted between quotes, so whatever the
 * phone ever sends, what goes back is still one piece of JSON the phone can
 * read, and refuse.
 */
fun jsonText(s: String): String = JsonPrimitive(s).toString()


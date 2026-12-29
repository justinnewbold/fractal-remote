package cloud.newbold.fractalremote.wear.model

/*
 * EVERY SENTENCE THE WATCH SHOWS OR SAYS, IN ONE PLACE.
 *
 * Most are the Apple Watch's own words (mobile/targets/watch, Pages.swift,
 * FractalWatchApp.swift and Model.swift), with "iPhone" made "phone": the
 * same player may own either watch, and a page that says one thing on one
 * wrist and another on the other is two apps to learn. WordsTest reads the
 * Swift and fails when one of these no longer matches the Apple Watch's, so a
 * change of words is made on both watches or neither.
 *
 * A few are the Wear OS watch's alone, because only it meets the case (a
 * phone without the app, a watch paired with an iPhone). They are marked
 * WEAR ONLY, and say what a guitarist does next, in plain words.
 *
 * The dash for no number is the phone's own (watchKnobText and the tempo in
 * shared/watch-link.mjs write it), held to the phone's fixtures; it is a
 * placeholder where a number goes, never punctuation in a sentence.
 */
object Words {
    /** No number to show: a tempo, a slot or a knob's value not known. The phone's own mark. */
    const val NO_NUMBER = "—"

    // The pages' headings.
    const val SCENES = "SCENES"
    const val PEDALS = "PEDALS"
    const val CHANNEL = "CHANNEL"
    const val TUNER = "TUNER"
    const val BPM = "BPM"
    fun presetHeading(slot: String) = "PRESET $slot"

    // Scenes and pedals.
    const val NO_SCENES = "This preset has no scenes."
    const val NO_PEDALS = "No pedals to show yet."
    /** Under the pedals (watchHoldLine in shared/watch-link.mjs): what a hold does. */
    const val HOLD_CHANNELS = "Hold a pedal for its channels."
    const val HOLD_QUICK = "Hold a pedal for quick edit."
    /** The action a screen reader offers on a pedal with channels to choose. */
    const val CHANNELS_ACTION = "Channels"
    fun channelSpoken(name: String) = "Channel $name"
    /** What a screen reader says for a pedal: "Drive 1, on, channel B", and for an AM4's amp its word: "Amp 1, Boost off, channel A". */
    fun pedalSpoken(name: String, on: Boolean, word: String?, channel: String?): String {
        val base = "$name, ${word ?: if (on) "on" else "off"}"
        return if (channel.isNullOrEmpty()) base else "$base, channel $channel"
    }
    /** A quick edit sheet still waiting for the phone to read the block's knobs. */
    fun reading(pedal: String) = "Reading $pedal…"

    // The preset page.
    const val NO_PRESET = "No preset"
    const val UNTITLED = "Untitled"
    const val PREVIOUS_PRESET = "Previous preset"
    const val NEXT_PRESET = "Next preset"

    // The tempo page.
    const val NO_TEMPO_SPOKEN = "No tempo yet"
    fun bpmSpoken(number: String) = "$number beats per minute"
    const val TAP = "Tap"
    const val TAP_SPOKEN = "Tap tempo"
    const val WRIST_METRONOME = "Wrist metronome"
    const val METRONOME_OFF = "The metronome is off on your phone."

    // The tuner page (Model.swift TunerWords): the screen says what the tuner IS, the buttons what a tap will DO.
    const val TUNER_OFF = "Off"
    const val TUNER_OFF_SPOKEN = "Tuner is off"
    const val START_TUNING = "Start tuning"
    const val STOP_TUNING = "Stop tuning"
    const val PLAY_A_STRING = "Play a string"
    /** The tuner shown on the unit alone, as chosen on the phone. */
    const val TUNER_ON_UNIT = "On the unit"
    fun cents(cents: Int) = "${if (cents > 0) "+" else ""}$cents cents"

    // While the phone is out of reach, and the waiting page.
    const val RECONNECTING = "Reconnecting…"
    const val UPDATE_WATCH = "Update Fractal Remote on this watch."
    const val PHONE_NOT_CONNECTED = "Your phone isn’t connected to the unit yet."
    /** The Apple Watch says "gig screen"; the phone app has called it Play for a long time, and so does this watch. */
    const val OPEN_ON_PHONE = "Open Fractal Remote on your phone, on the Play screen."

    /*
     * WEAR ONLY. Under OPEN_ON_PHONE: an Android phone's app is not woken by
     * the watch (an Apple Watch's tap wakes an iPhone app that is asleep), so
     * it has to stay open on Play, the phone unlocked, while the watch is
     * used: Android stops the app on a locked phone. The Apple Watch's
     * "If it was swiped closed, open it again." would promise more than this
     * watch does.
     */
    const val KEEP_PLAY_OPEN = "Keep it open on the Play screen, with the phone unlocked, while you use the watch."

    /* WEAR ONLY. The phone counts as in reach, and has answered nothing the watch asked: what it is, and the two things that mend it. */
    const val NOT_ANSWERING = "Your phone isn’t answering."
    const val NOT_ANSWERING_DO = "Open Fractal Remote on it, on the Play screen, and keep the phone near the watch."

    /* WEAR ONLY. A phone in reach with no Fractal Remote on it, or one too old to talk to a Wear OS watch, and the button that opens its page in Play on the phone. */
    const val GET_PHONE_APP = "Install or update Fractal Remote on your phone."
    const val OPEN_ON_PHONE_BUTTON = "Open on phone"
    const val OPENED_ON_PHONE = "Look at your phone to finish."
    /* WEAR ONLY. Open on phone did not reach the phone (an older watch, or the phone did not answer): the way to the same page by hand. */
    const val OPEN_ON_PHONE_FAILED = "That didn’t reach your phone. Find Fractal Remote in Google Play on the phone."

    /* WEAR ONLY. A Wear OS watch paired with an iPhone: Google's watch link does not reach an iPhone, so there is nothing to wait for. */
    const val NEEDS_ANDROID = "Fractal Remote on a Wear OS watch works with an Android phone."
}

package cloud.newbold.fractalremote.wear.model

import java.lang.reflect.Modifier
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/*
 * THE WATCH SAYS WHAT THE APPLE WATCH SAYS, with "iPhone" made "phone".
 *
 * Each pair below is a sentence of Words.kt and the Swift it comes from, read
 * out of the Apple Watch's own files (mobile/targets/watch). A sentence changed
 * on one watch and not the other fails here, so the two cannot drift into two
 * ways of saying one thing.
 */
class WordsTest {
    private val swift: String by lazy {
        listOf("Pages.swift", "FractalWatchApp.swift", "Model.swift")
            .joinToString("\n") { Fixtures.text("mobile/targets/watch/$it") }
    }

    private fun phone(s: String) = s.replace("iPhone", "phone")

    /* Kotlin's words, and the Swift literal each is (its \(…) parts given the same samples). */
    private val pairs: List<Pair<String, String>> = listOf(
        Words.SCENES to "\"SCENES\"",
        Words.PEDALS to "\"PEDALS\"",
        Words.CHANNEL to "\"CHANNEL\"",
        Words.TUNER to "\"TUNER\"",
        Words.BPM to "\"BPM\"",
        Words.presetHeading("012") to "\"PRESET \\(state.slotLine)\"",
        Words.NO_SCENES to "\"This preset has no scenes.\"",
        Words.NO_PEDALS to "\"No pedals to show yet.\"",
        Words.HOLD_CHANNELS to "\"Hold a pedal for its channels.\"",
        Words.HOLD_QUICK to "\"Hold a pedal for quick edit.\"",
        Words.CHANNELS_ACTION to "Button(\"Channels\"",
        Words.channelSpoken("B") to "\"Channel \\(name)\"",
        Words.reading("Drive 1") to "\"Reading \\(pedal.name)…\"",
        Words.NO_PRESET to "\"No preset\"",
        Words.UNTITLED to "\"Untitled\"",
        Words.PREVIOUS_PRESET to "\"Previous preset\"",
        Words.NEXT_PRESET to "\"Next preset\"",
        Words.NO_TEMPO_SPOKEN to "\"No tempo yet\"",
        Words.bpmSpoken("120") to "\"\\(number) beats per minute\"",
        Words.TAP to "Label(\"Tap\"",
        Words.TAP_SPOKEN to "\"Tap tempo\"",
        Words.WRIST_METRONOME to "\"Wrist metronome\"",
        Words.METRONOME_OFF to "\"The metronome is off on your iPhone.\"",
        Words.TUNER_OFF to "static let off = \"Off\"",
        Words.TUNER_OFF_SPOKEN to "\"Tuner is off\"",
        Words.START_TUNING to "\"Start tuning\"",
        Words.STOP_TUNING to "\"Stop tuning\"",
        Words.PLAY_A_STRING to "\"Play a string\"",
        Words.RECONNECTING to "\"Reconnecting…\"",
        Words.UPDATE_WATCH to "\"Update Fractal Remote on this watch.\"",
        Words.PHONE_NOT_CONNECTED to "\"Your iPhone isn’t connected to the unit yet.\""
    )

    /* The Swift literal with its samples put in, as the words would be drawn. */
    private fun drawn(literal: String) = literal
        .substringAfter('"').substringBeforeLast('"')
        .replace("\\(state.slotLine)", "012").replace("\\(name)", "B").replace("\\(pedal.name)", "Drive 1").replace("\\(number)", "120")

    @Test fun theWordsAreTheAppleWatchsWithPhoneForIphone() {
        for ((kotlin, literal) in pairs) {
            assertTrue("the Apple Watch no longer says $literal: change Words.kt with it, or the pair here", swift.contains(literal))
            assertEquals("Words.kt does not say what the Apple Watch says ($literal)", phone(drawn(literal)), kotlin)
        }
    }

    /* The one sentence that is not word for word: the Apple Watch's "gig screen" is the phone app's Play screen. */
    @Test fun thePlayScreenIsCalledPlay() {
        val apple = "\"Open Fractal Remote on your iPhone, on the gig screen.\""
        assertTrue(swift.contains(apple))
        assertEquals(phone(drawn(apple)).replace("gig screen", "Play screen"), Words.OPEN_ON_PHONE)
    }

    @Test fun theCentsAreWrittenAsTheAppleWatchWritesThem() {
        assertTrue(swift.contains("\"\\(tuner.cents > 0 ? \"+\" : \"\")\\(tuner.cents) cents\""))
        assertEquals("+3 cents", Words.cents(3))
        assertEquals("-2 cents", Words.cents(-2))
        assertEquals("0 cents", Words.cents(0))
    }

    @Test fun aPedalIsSpokenAsTheAppleWatchSpeaksIt() {
        assertTrue(swift.contains("\"\\(pedal.name), \\(word ?? (on ? \"on\" : \"off\"))\""))
        assertEquals("Drive 1, on, channel B", Words.pedalSpoken("Drive 1", true, null, "B"))
        assertEquals("Amp 1, Boost off, channel A", Words.pedalSpoken("Amp 1", false, "Boost off", "A"))
        assertEquals("Delay 1, off", Words.pedalSpoken("Delay 1", false, null, ""))
        assertEquals("Delay 1, off", Words.pedalSpoken("Delay 1", false, null, null))
    }

    /* Every word the watch shows, the WEAR ONLY ones included. */
    private fun everyWord(): List<String> {
        val fields = Words::class.java.declaredFields
            .filter { Modifier.isStatic(it.modifiers) && it.type == String::class.java }
            .map { it.isAccessible = true; it.get(null) as String }
        val made = listOf(
            Words.presetHeading("012"), Words.channelSpoken("B"), Words.reading("Drive 1"), Words.bpmSpoken("120"),
            Words.cents(3), Words.pedalSpoken("Drive 1", true, null, "B")
        )
        return fields + made
    }

    @Test fun noWordIsTheAppleWatchsOrADevelopersOrForbidden() {
        val words = everyWord()
        assertTrue("the words were not all found", words.size >= 40)
        for (w in words) {
            for (no in listOf("iPhone", "Apple", "Digital Crown", "beta", "Beta", "this phone", "gig screen", "Android Wear")) {
                assertFalse("\"$w\" says $no", w.contains(no))
            }
            /* The dash is the phone's own mark for no number, alone; never punctuation in a sentence. */
            if (w != Words.NO_NUMBER) assertFalse("\"$w\" has a long dash in it", w.contains('—') || w.contains('–'))
        }
    }

    @Test fun theWearOnlyWordsSayWhatToDo() {
        assertEquals("Install or update Fractal Remote on your phone.", Words.GET_PHONE_APP)
        assertEquals("Fractal Remote on a Wear OS watch works with an Android phone.", Words.NEEDS_ANDROID)
        assertTrue(Words.KEEP_PLAY_OPEN.contains("Play screen"))
        /* Android stops the app on a locked phone, and nothing the watch asks can be done there: said, not left to be found out. */
        assertTrue(Words.KEEP_PLAY_OPEN.contains("unlocked"))
        assertEquals("Your phone isn’t answering.", Words.NOT_ANSWERING)
    }
}

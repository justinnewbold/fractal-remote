package cloud.newbold.fractalremote.wear.model

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.double
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.longOrNull
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/*
 * The watch reads what the phone sends, by the phone's own answers. Every
 * test here is one of the Apple Watch's (mobile/watch-ci, WatchModelTests),
 * run on the same fixtures, so the two watches cannot read one picture two
 * ways.
 */
class ModelTest {
    private fun state(): WatchState = WatchState.decode(Fixtures.stateText) ?: error("state.json was not read at all")

    /* The fixture's picture with `edit` made to it, back as the JSON a phone would send. */
    private fun picture(from: String = Fixtures.stateText, edit: (MutableMap<String, JsonElement>) -> Unit): String {
        val map = kotlinx.serialization.json.Json.parseToJsonElement(from).jsonObject.toMutableMap()
        edit(map)
        return JsonObject(map).toString()
    }

    private fun pedalsWithout(map: MutableMap<String, JsonElement>, vararg keys: String) {
        map["pedals"] = JsonArray(map.getValue("pedals").jsonArray.map { p -> JsonObject(p.jsonObject - keys.toSet()) })
    }

    private fun names(pages: List<WatchPage>) = pages.map { it.key }
    private fun strings(e: JsonElement?): List<String>? = if (e == null || e is JsonNull) null else e.jsonArray.map { it.jsonPrimitive.content }

    @Test fun readsThePhonesPicture() {
        val s = state()
        assertEquals(WATCH_LINK_VERSION, s.v)
        assertFalse(s.tooNew)
        assertTrue(s.linked)
        assertEquals("012", s.slotLine)
        assertEquals("Crunch Rhythm", s.nameLine)
        assertEquals(1, s.scene)
        assertEquals(8, s.scenes.size)
        assertEquals("Scene 4", s.scenes[3])
        assertTrue(s.canPrevious)
        assertFalse(s.canNext)
        assertEquals(listOf("DRV", "DLY", "AMP"), s.pedals.map { it.short })
        assertEquals("a colour the phone could not read is sent as grey", "#7d8591", s.pedals[1].fill)
        assertTrue(s.tuner.on)
        assertEquals("E", s.tuner.note)
        assertEquals(-2, s.tuner.cents)
        assertTrue(s.tuner.inTune)
        assertEquals(WatchMetronome(on = true, bpm = 120.0), s.metronome)
        /* A pedal held: Drive's four channels, and Delay's none, which is nothing to choose. */
        assertEquals("B", s.pedals[0].channel)
        assertEquals(listOf("A", "B", "C", "D"), s.pedals[0].channels)
        assertTrue(s.pedals[0].canPickChannel)
        assertEquals("A", s.pedals[1].channel)
        assertEquals(emptyList<String>(), s.pedals[1].channels)
        assertFalse("one channel was offered as a choice", s.pedals[1].canPickChannel)
        /* An AM4's amp says its boost in Play's words; every other pedal says nothing. */
        assertEquals(listOf("", "", "Boost off"), s.pedals.map { it.word })
        assertEquals("an empty word was drawn", listOf(null, null, "Boost off"), s.pedals.map { it.wordLine })
        assertFalse("Boost off was lit", s.pedals[2].on)
        /* Every field the Apple Watch reads is read here too, and nothing optional was given a value the phone did not send. */
        assertNull(s.tempo)
        assertNull(s.pages)
        assertNull(s.quickEdit)
    }

    @Test fun everyFieldOfTheFullestPictureIsRead() {
        /* pages.json's picture carries every optional field the phone can send. */
        val s = WatchState.decode(Fixtures.pagesStateText) ?: error("pages.json's picture was not read")
        val raw = Fixtures.pages.getValue("state").jsonObject
        assertEquals(WatchTempo(bpm = 121.4, tap = true, why = "", wrist = true, running = false), s.tempo)
        assertEquals(true, s.tunerStays)
        assertEquals(strings(raw["pages"]), s.pages)
        assertEquals(strings(raw["hidden"]), s.hidden)
        assertEquals(true, s.quickEdit)
        assertEquals(WatchMetronome(on = false, bpm = 0.0), s.metronome)
        assertEquals(raw.getValue("at").jsonPrimitive.double, s.at, 0.0)
    }

    @Test fun aPhoneWithNoMetronomeIsReadAsOff() {
        val s = WatchState.decode(picture { it.remove("metronome") }) ?: error("a picture with no metronome was not read")
        assertNull(s.metronome)
    }

    /* A phone that has not had the update that sends channels: the pedals are still drawn, and a hold offers nothing. */
    @Test fun aPhoneWithNoChannelsIsReadAsNoneToChoose() {
        val s = WatchState.decode(picture { pedalsWithout(it, "channel", "channels") }) ?: error("a picture with no channels was not drawn at all")
        assertEquals(3, s.pedals.size)
        assertNull(s.pedals[0].channel)
        assertNull(s.pedals[0].channels)
        assertFalse(s.pedals[0].canPickChannel)
    }

    @Test fun aPhoneWithNoWordIsDrawnAsBefore() {
        val s = WatchState.decode(picture { pedalsWithout(it, "word") }) ?: error("a picture with no words was not drawn at all")
        assertEquals(3, s.pedals.size)
        assertNull(s.pedals[2].word)
        assertNull(s.pedals[2].wordLine)
        assertEquals("a picture with no words lost its channels", "B", s.pedals[0].channel)
    }

    /* What lets the phone send more, by an update, than a watch already on a wrist knows to read. */
    @Test fun aFieldTheWatchDoesNotKnowIsLeftAlone() {
        val raw = picture {
            it["somethingNewer"] = JsonObject(mapOf("x" to JsonPrimitive(1)))
            val pedals = it.getValue("pedals").jsonArray.toMutableList()
            pedals[0] = JsonObject(pedals[0].jsonObject + ("somethingNewer" to JsonPrimitive("x")))
            it["pedals"] = JsonArray(pedals)
        }
        assertNotNull(WatchState.decode(raw))
    }

    @Test fun aPictureItCannotReadIsNotDrawn() {
        assertNull(WatchState.decode("not json"))
        assertNull(WatchState.decode("""{"v":1}"""))
        assertNull(WatchState.decode("[]"))
        /* A field it knows, of the wrong kind, as Swift's decoder refuses it: never a guess at what was meant. */
        assertNull("true as text was read as a switch", WatchState.decode(picture { it["linked"] = JsonPrimitive("true") }))
        assertNull("a scene as text was read as a number", WatchState.decode(picture { it["scene"] = JsonPrimitive("1") }))
        assertNull("a needed field sent as null was read", WatchState.decode(picture { it["preset"] = JsonNull }))
        /* A field it may go without, sent as null, is simply not there. */
        assertNull(WatchState.decode(picture { it["metronome"] = JsonNull })?.metronome)
        assertNotNull(WatchState.decode(picture { it["metronome"] = JsonNull }))
    }

    @Test fun aNewerPhoneIsSaidRatherThanMisread() {
        val s = state().copy(v = WATCH_LINK_VERSION + 1)
        assertTrue(s.tooNew)
    }

    @Test fun thePresetPagesLines() {
        val s = state()
        assertEquals(Words.NO_PRESET, s.copy(preset = s.preset.copy(number = -1)).nameLine)
        assertEquals(Words.NO_NUMBER, s.copy(preset = s.preset.copy(number = -1)).slotLine)
        assertEquals(Words.NO_NUMBER, s.copy(preset = s.preset.copy(label = "")).slotLine)
        assertEquals(Words.UNTITLED, s.copy(preset = s.preset.copy(name = " \t ")).nameLine)
        assertEquals("Lead", s.copy(preset = s.preset.copy(name = "  Lead ")).nameLine)
    }

    // The watch's pages: which are shown, and in what order (pages.json, the phone's own answers).

    @Test fun thePagesAreDrawnInTheOrderThePhoneSends() {
        val cases = Fixtures.pages.getValue("cases").jsonArray
        assertTrue("the fixture lost its cases", cases.size >= 15)
        for (c in cases.map { it.jsonObject }) {
            val pages = strings(c["pages"])
            val hidden = strings(c["hidden"])
            val said = "pages $pages, hidden $hidden"
            assertEquals("the order for $said", strings(c["order"]), names(watchPageOrder(pages)))
            assertEquals("the hidden for $said", strings(c["off"]), names(watchPagesHidden(hidden)))
            assertEquals("the shown for $said", strings(c["shown"]), names(watchPagesShown(pages, hidden)))
            assertTrue("no page shown for $said", watchPagesShown(pages, hidden).isNotEmpty())
        }
        val s = WatchState.decode(Fixtures.pagesStateText)!!
        assertEquals(listOf("tuner", "scenes", "tempo", "pedals"), names(s.shown))
        assertEquals(listOf("tuner", "scenes", "presets", "tempo", "pedals"), names(s.order))
    }

    @Test fun aPageHiddenUnderTheWatchGoesToTheFirstShown() {
        val shown = listOf(WatchPage.TUNER, WatchPage.SCENES)
        assertEquals(WatchPage.SCENES, watchPageOnShow(WatchPage.SCENES, shown))
        assertEquals(WatchPage.TUNER, watchPageOnShow(WatchPage.PEDALS, shown))
        assertEquals(WatchPage.TUNER, watchPageOnShow(null, shown))
        assertEquals(WatchPage.SCENES, watchPageOnShow(null, emptyList()))
        /* By the numbers the Apple Watch's screenshots have always used: 3 is the tuner, wherever it is drawn. */
        assertEquals(WatchPage.TUNER, WatchPage.numbered(3))
        assertEquals(WatchPage.TEMPO, WatchPage.numbered(4))
        assertNull(WatchPage.numbered(5))
        assertNull(WatchPage.numbered(-1))
        assertEquals(listOf("scenes", "pedals", "presets", "tempo", "tuner"), names(WatchPage.usual))
    }

    @Test fun theTunerStopsAsThePhoneSays() {
        val tuner = Fixtures.pages.getValue("tuner").jsonObject
        for (c in tuner.getValue("leaving").jsonArray.map { it.jsonObject }) {
            val stays = c["stays"]?.jsonPrimitive?.booleanOrNull
            assertEquals("leaving, on ${c["on"]}, stays $stays", c.getValue("stops").jsonPrimitive.boolean, watchTunerStopsOnLeaving(c.getValue("on").jsonPrimitive.boolean, stays))
        }
        for (c in tuner.getValue("hiding").jsonArray.map { it.jsonObject }) {
            val was = strings(c["was"])!!.mapNotNull { WatchPage.named(it) }
            val now = strings(c["now"])!!.mapNotNull { WatchPage.named(it) }
            assertEquals("hiding, $was to $now", c.getValue("stops").jsonPrimitive.boolean, watchTunerStopsOnHiding(was, now, c.getValue("on").jsonPrimitive.boolean))
        }
    }

    @Test fun aCheckInIsDueOnlyOnScreenWithThePagesUp() {
        val here = Fixtures.pages.getValue("here").jsonObject
        assertEquals(WATCH_HERE_MS, here.getValue("everyMs").jsonPrimitive.double.toLong())
        assertEquals(WATCH_HERE_TICK_MS, here.getValue("tickMs").jsonPrimitive.double.toLong())
        val cases = here.getValue("cases").jsonArray.map { it.jsonObject }
        assertTrue(cases.size >= 10)
        for (c in cases) {
            val due = watchHereDue(
                onScreen = c.getValue("onScreen").jsonPrimitive.boolean,
                pagesUp = c.getValue("pages").jsonPrimitive.boolean,
                demo = c.getValue("demo").jsonPrimitive.boolean,
                lastSent = c["lastSent"]?.jsonPrimitive?.longOrNull,
                now = c.getValue("now").jsonPrimitive.longOrNull!!
            )
            assertEquals("the check-in for $c", c.getValue("due").jsonPrimitive.boolean, due)
        }
    }

    // Quick edit.

    @Test fun theQuickEditSheetReadsThePhonesKnobs() {
        val s = WatchState.decode(Fixtures.pagesStateText) ?: error("a picture with quick edit in it was not read at all")
        assertEquals(true, s.quickEdit)
        val open = s.quick!!
        assertEquals(50, open.id)
        assertEquals(listOf("11", "12"), open.knobs?.map { it.key })
        assertEquals(listOf("Drive", "Low Cut"), open.knobs?.map { it.name })
        assertEquals(listOf("6.20", "632.46 Hz"), open.knobs?.map { it.text })
        assertEquals(WatchKnob("11", 0.62, "Drive", "6.20", 0.0, 10.0, false, ""), open.knobs?.first())
        assertEquals(true, open.knobs?.last()?.log)
        /* Only for the pedal it is for: another pedal's sheet is still reading. */
        assertEquals(open, watchQuickFor(s.quick, 50))
        assertNull(watchQuickFor(s.quick, 70))
        assertNull(watchQuickFor(null, 50))
        /* A phone that says nothing of it: no quick edit, and nothing lost. */
        assertNull(state().quickEdit)
        assertNull(state().quick)
        assertNull(WatchState.sample.quickEdit)
        /* Fields a later phone leaves out, and ones the watch has not heard of: still read, never the whole picture lost. */
        val bare = WatchState.decode(picture {
            it["quickEdit"] = JsonPrimitive(true)
            it["quick"] = JsonObject(mapOf(
                "id" to JsonPrimitive(50),
                "somethingNewer" to JsonPrimitive(1),
                "knobs" to JsonArray(listOf(JsonObject(mapOf("key" to JsonPrimitive("3"), "at" to JsonPrimitive(0.25), "somethingNewer" to JsonPrimitive("x")))))
            ))
        }) ?: error("a knob with fields missing lost the whole picture")
        assertEquals(listOf(WatchKnob("3", 0.25)), bare.quick?.knobs)
        assertEquals("a knob with no words was given some", "", bare.quick?.knobs?.first()?.shown(null))
        assertEquals("a knob with no range was given a number the watch made up", "", bare.quick?.knobs?.first()?.shown(0.5))
        val none = WatchState.decode(picture { it["quickEdit"] = JsonPrimitive(true); it["quick"] = JsonObject(mapOf("id" to JsonPrimitive(50))) })
        assertNull(none!!.quick!!.knobs)
        val empty = WatchState.decode(picture { it["quickEdit"] = JsonPrimitive(false); it["quick"] = JsonObject(mapOf("id" to JsonPrimitive(50), "knobs" to JsonArray(emptyList()))) })
        assertEquals(emptyList<WatchKnob>(), empty!!.quick!!.knobs)
    }

    /* The number beside a knob while the crown is ahead of the phone is worked out by the phone's own rule. */
    @Test fun aKnobsNumberIsWrittenAsThePhoneWritesIt() {
        val quick = Fixtures.pages.getValue("quick").jsonObject
        val cases = quick.getValue("knobs").jsonArray.map { it.jsonObject }
        assertTrue("the fixture lost its cases", cases.size >= 14)
        for (c in cases) {
            val at = c.getValue("at").jsonPrimitive.double
            val min = c["min"]?.jsonPrimitive?.doubleOrNull
            val max = c["max"]?.jsonPrimitive?.doubleOrNull
            val log = c["log"]?.jsonPrimitive?.booleanOrNull
            val unit = c["unit"]?.takeIf { it !is JsonNull }?.jsonPrimitive?.content
            val want = c["value"]?.jsonPrimitive?.doubleOrNull
            val said = "at $at in $min to $max, log $log, unit $unit"
            assertEquals("the place of $said", c.getValue("place").jsonPrimitive.double, watchKnobAt(at), 1e-7)
            val value = watchKnobValue(at, min, max, log)
            if (want != null) assertEquals("the value of $said", want, value!!, 1e-7) else assertNull("a value for $said, which has no range", value)
            assertEquals("the words for $said", c.getValue("text").jsonPrimitive.content, watchKnobText(value, unit))
            val knob = WatchKnob("k", 0.0, "Knob", "as the phone said", min, max, log, unit)
            assertEquals("the row for $said", if (want == null) "as the phone said" else c.getValue("text").jsonPrimitive.content, knob.shown(at))
            assertEquals("as the phone said", knob.shown(null))
            assertEquals(c.getValue("place").jsonPrimitive.double, knob.place(at), 1e-7)
        }
        assertEquals(Words.HOLD_CHANNELS, quick.getValue("hold").jsonObject.getValue("channels").jsonPrimitive.content)
        assertEquals(Words.HOLD_QUICK, quick.getValue("hold").jsonObject.getValue("quick").jsonPrimitive.content)
        assertEquals(Words.HOLD_QUICK, pedalHoldLine(true))
        assertEquals(Words.HOLD_CHANNELS, pedalHoldLine(false))
        assertEquals(Words.HOLD_CHANNELS, pedalHoldLine(null))
        /* Said here as well. */
        assertEquals("6.20", watchKnobText(6.2, ""))
        assertEquals("-3.00 dB", watchKnobText(-3.0, "dB"))
        assertEquals("100.00 %", watchKnobText(100.0, "%"))
        assertEquals("20000 Hz", watchKnobText(20000.0, "Hz"))
        assertEquals("—", watchKnobText(null, null))
        assertEquals("— dB", watchKnobText(Double.NaN, "dB"))
        assertEquals(0.0, watchKnobAt(-4.0), 0.0)
        assertEquals(1.0, watchKnobAt(4.0), 0.0)
        assertEquals(0.0, watchKnobAt(Double.NaN), 0.0)
        assertNull("a knob with no room in its range was given a value", watchKnobValue(0.5, 3.0, 3.0, false))
        assertNull(watchKnobValue(0.5, null, 10.0, null))
        assertEquals("a logarithmic scale from nought is a straight line, as on the phone", 5.0, watchKnobValue(0.5, 0.0, 10.0, true)!!, 0.0)
    }

    /*
     * TWO PLACES, AS JAVASCRIPT'S toFixed(2) WRITES THEM. Java's own
     * String.format writes 1.005 as "1.01" (it rounds the shortest decimal,
     * which is 1.005), where the phone writes "1.00" (the number's exact
     * value is 1.00499…). The cases are JavaScript's own answers, checked in
     * node: (1.005).toFixed(2), (0.125).toFixed(2), (-0.125).toFixed(2),
     * (-0.001).toFixed(2), (2.675).toFixed(2), (999.995).toFixed(2), (999.9999).toFixed(2).
     */
    @Test fun twoPlacesAreRoundedAsThePhoneRoundsThem() {
        assertEquals("1.00", watchKnobText(1.005, ""))
        assertEquals("0.13", watchKnobText(0.125, ""))
        assertEquals("-0.13", watchKnobText(-0.125, ""))
        assertEquals("-0.00", watchKnobText(-0.001, ""))
        assertEquals("2.67", watchKnobText(2.675, ""))
        assertEquals("1000.00", watchKnobText(999.995, ""))
        assertEquals("under a thousand is two places, even where they round up to it", "1000.00", watchKnobText(999.9999, ""))
    }

    @Test fun aTurnGoesAtMostTenTimesASecond() {
        val quick = Fixtures.pages.getValue("quick").jsonObject
        assertEquals("the watch and the phone pace a turn differently", WATCH_KNOB_MS, quick.getValue("everyMs").jsonPrimitive.double.toLong())
        assertEquals(WATCH_KNOB_SETTLE_MS, quick.getValue("settleMs").jsonPrimitive.double.toLong())
        assertEquals(WATCH_KNOBS_ASK_MS, quick.getValue("askMs").jsonPrimitive.double.toLong())
        assertEquals(WATCH_KNOBS_ASKS, quick.getValue("asks").jsonPrimitive.int)
        val waits = quick.getValue("waits").jsonArray.map { it.jsonObject }
        assertTrue(waits.size >= 6)
        for (c in waits) {
            val last = c["lastSent"]?.jsonPrimitive?.longOrNull
            val now = c.getValue("now").jsonPrimitive.longOrNull!!
            assertEquals("last sent $last, now $now", c.getValue("wait").jsonPrimitive.double.toLong(), watchKnobWait(last, now))
        }
        /* THE PICKED KNOB: the first when the sheet opens, the one tapped while it is still listed, and the first again when it is not. */
        val knobs = WatchState.demoQuick(50).knobs!!
        assertEquals(listOf("Drive", "Tone", "Mix", "Low Cut"), knobs.map { it.name })
        assertEquals("1", watchKnobPicked(knobs, null)?.key)
        assertEquals("Mix", watchKnobPicked(knobs, "3")?.name)
        assertEquals("1", watchKnobPicked(knobs, "99")?.key)
        assertNull(watchKnobPicked(emptyList(), "1"))
        /* The demo's own words are what the rule writes, so a screenshot is of numbers a real phone would send. */
        for (knob in knobs) assertEquals("the demo's ${knob.name} says a number the rule would not write", knob.text, knob.shown(knob.at))
    }

    // The demo.

    @Test fun theDemoAnswersQuickEditAsThePhoneWould() {
        val s = WatchState.sample
        assertNull(s.answering(WatchCommand.Knobs(50)).quick)
        val q = s.quickDemo
        assertEquals(true, q.quickEdit)
        assertNull("the knobs are there before any pedal is held", q.quick)
        val open = q.answering(WatchCommand.Knobs(50))
        assertEquals(50, open.quick?.id)
        assertEquals(4, open.quick?.knobs?.size)
        assertNull("a pedal that is not there", q.answering(WatchCommand.Knobs(99)).quick)
        assertNull(open.answering(WatchCommand.Knobs(null)).quick)
        val turned = open.answering(WatchCommand.Knob(50, "1", 0.8))
        assertEquals(0.8, turned.quick!!.knobs!!.first().at, 0.0)
        assertEquals("8.00", turned.quick!!.knobs!!.first().text)
        assertEquals("a turn moved another knob", listOf("5.00", "100.00 %", "632.46 Hz"), turned.quick!!.knobs!!.drop(1).map { it.text })
        assertEquals("20000 Hz", open.answering(WatchCommand.Knob(50, "4", 1.0)).quick?.knobs?.last()?.text)
        assertEquals("a knob the sheet does not list", open, open.answering(WatchCommand.Knob(50, "99", 0.1)))
        assertEquals("a knob of a pedal whose sheet is not open", open, open.answering(WatchCommand.Knob(70, "1", 0.1)))
        assertEquals("a turn with no sheet open", q, q.answering(WatchCommand.Knob(50, "1", 0.1)))
        assertEquals(s.pedals, turned.pedals)
        assertEquals(s.scene, turned.scene)
    }

    @Test fun theDemoAnswersAsThePhoneWould() {
        val s = WatchState.sample
        assertEquals(3, s.answering(WatchCommand.Scene(3)).scene)
        assertEquals(s.scene, s.answering(WatchCommand.Scene(99)).scene)
        assertEquals(true, s.answering(WatchCommand.Pedal(70, true)).pedals.first { it.id == 70 }.on)
        assertEquals("013", s.answering(WatchCommand.Preset(1)).preset.label)
        assertEquals("011", s.answering(WatchCommand.Preset(-7)).preset.label)
        assertTrue(s.answering(WatchCommand.Tuner(true)).tuner.on)
        assertEquals(true, s.answering(WatchCommand.Wrist(true)).tempo?.wrist)
        val drive = { st: WatchState -> st.pedals.first { it.id == 50 } }
        assertEquals("B", drive(s).channel)
        assertTrue(drive(s).canPickChannel)
        assertEquals("C", drive(s.answering(WatchCommand.Channel(50, "C"))).channel)
        assertEquals("a channel the pedal does not have", "B", drive(s.answering(WatchCommand.Channel(50, "Z"))).channel)
        assertEquals("a pedal that is not there", s, s.answering(WatchCommand.Channel(99, "C")))
        assertEquals("switching a pedal lost its channels", drive(s).channels, drive(s.answering(WatchCommand.Pedal(50, false))).channels)
        assertEquals("B", drive(s.answering(WatchCommand.Pedal(50, false))).channel)
        assertTrue(s.pedals.all { it.wordLine == null })
        val boosted = s.boostDemo
        assertEquals("Boost off", boosted.pedals.first { it.id == 58 }.wordLine)
        assertEquals(false, boosted.pedals.first { it.id == 58 }.on)
        assertEquals("a pedal other than the amp was given a word", 1, boosted.pedals.count { it.wordLine != null })
    }

    @Test fun theNeedleAndTheColours() {
        assertEquals(0.0, needleOffset(0), 0.0)
        assertEquals(0.5, needleOffset(25), 0.0)
        assertEquals(-1.0, needleOffset(-80), 0.0)
        assertNull(rgb("nope"))
        assertNull(rgb("#12345g"))
        val red = rgb("#ff0000")!!
        assertEquals(1.0, red.r, 0.0)
        assertEquals(0.0, red.g, 0.0)
        assertEquals(Rgb(192 / 255.0, 57 / 255.0, 43 / 255.0), rgb("#c0392b"))
    }

    @Test fun theTempoIsWrittenAsThePhonesTapButtonShowsIt() {
        assertEquals("121", tempoNumber(121.4))
        assertEquals("122", tempoNumber(121.5))
        assertEquals(Words.NO_NUMBER, tempoNumber(null))
        assertEquals(Words.NO_NUMBER, tempoNumber(0.0))
        assertEquals(Words.NO_NUMBER, tempoNumber(Double.NaN))
    }

    @Test fun theBeatsLightFollowsTheScreensCorners() {
        assertEquals(32.0, watchEdgeRadius(162.0), 0.0)
        assertEquals(40.0, watchEdgeRadius(198.0), 0.0)
        assertEquals(41.0, watchEdgeRadius(205.0), 0.0)
        assertEquals("a half is rounded up, as Swift's rounded()", 13.0, watchEdgeRadius(62.5), 0.0)
        assertEquals(12.0, watchEdgeRadius(20.0), 0.0)
        assertEquals(0.0, watchEdgeRadius(0.0), 0.0)
        assertEquals(0.0, watchEdgeRadius(Double.NaN), 0.0)
    }

    @Test fun fewTilesShareThePage() {
        assertEquals(88.0, fillHeight(4, 2, 180.0, 36.0), 0.0)
        assertEquals(88.0, fillHeight(3, 2, 180.0, 36.0), 0.0)
        assertEquals(36.0, fillHeight(8, 2, 180.0, 36.0), 0.0)
        assertEquals(40.0, fillHeight(6, 3, 180.0, 40.0), 0.0)
        assertEquals(180.0, fillHeight(2, 2, 180.0, 36.0), 0.0)
        assertEquals(36.0, fillHeight(4, 2, 60.0, 36.0), 0.0)
        assertEquals(36.0, fillHeight(0, 2, 180.0, 36.0), 0.0)
        assertEquals(36.0, fillHeight(4, 2, -5.0, 36.0), 0.0)
        assertTrue(fewTiles(4))
        assertTrue(fewTiles(1))
        assertFalse(fewTiles(0))
        assertFalse(fewTiles(5))
        assertEquals(listOf(listOf(0, 1), listOf(2, 3)), tileRows(4, 2))
        assertEquals(listOf(listOf(0, 1), listOf(2, null)), tileRows(3, 2))
        assertEquals(listOf(listOf(0, null)), tileRows(1, 2))
        assertEquals(emptyList<List<Int?>>(), tileRows(0, 2))
        assertEquals(2, pedalColumns(4))
        assertEquals(2, pedalColumns(2))
        assertEquals(1, pedalColumns(1))
        assertEquals(3, pedalColumns(5))
        assertEquals(2, sceneColumns(8))
        assertEquals(1, sceneColumns(1))
        assertEquals(14.0, grownSize(36.0, 0.28, 14.0, 24.0), 0.0)
        assertEquals(13.0, grownSize(40.0, 0.3, 13.0, 24.0), 0.0)
        assertEquals(18.0, grownSize(60.0, 0.3, 13.0, 24.0), 0.0)
        assertEquals(24.0, grownSize(200.0, 0.3, 13.0, 24.0), 0.0)
        assertEquals(15.0, wordFitSize("Overdrive", 85.0), 0.0)
        assertEquals(13.0, wordFitSize("Big Distortion", 85.0), 0.0)
        assertEquals(Double.POSITIVE_INFINITY, wordFitSize("", 85.0), 0.0)
        assertEquals(23.0, sceneNameSize("Lead", 85.0, 85.0), 0.0)
        assertEquals(15.0, sceneNameSize("Overdrive", 85.0, 85.0), 0.0)
        assertEquals(11.0, sceneNameSize("Supercalifragilistic", 85.0, 85.0), 0.0)
        val am4 = WatchState.sample.am4Demo
        assertEquals(4, am4.scenes.size)
        assertEquals(4, am4.pedals.size)
        assertTrue(am4.pedals.all { it.canPickChannel })
        assertEquals(3, am4.answering(WatchCommand.Scene(3)).scene)
        assertEquals("an AM4 has no fifth scene", am4.scene, am4.answering(WatchCommand.Scene(4)).scene)
    }
}

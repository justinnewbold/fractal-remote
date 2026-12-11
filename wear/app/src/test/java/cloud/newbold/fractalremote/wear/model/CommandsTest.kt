package cloud.newbold.fractalremote.wear.model

import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

/*
 * EVERY COMMAND, BYTE FOR BYTE AS THE APPLE WATCH SENDS IT.
 *
 * commands.json is written from the phone's own rules (scripts/wear-commands.mjs,
 * shared/watch-link.mjs): each command as Model.swift writes it, with the
 * phone's answer for the fixture's picture, and the commands the phone refuses
 * for that picture. The phone compares nothing as text, but the Apple Watch's
 * text is the one known to be heard, so this watch writes the same.
 */
class CommandsTest {
    private val fixture = Fixtures.commands
    private val picture = WatchState.decode(fixture.getValue("state").toString()) ?: error("commands.json's picture was not read")

    @Test fun eachCommandIsWrittenAsTheAppleWatchWritesIt() {
        val send = fixture.getValue("send").jsonArray.map { it.jsonObject }
        assertTrue("the fixture lost its commands", send.size >= 18)
        val seen = mutableSetOf<String>()
        for (c in send) {
            val json = c.getValue("json").jsonPrimitive.content
            val command = WatchCommand.parse(json) ?: error("$json was not read as a command")
            assertEquals("written back", json, command.json)
            assertEquals("sent once or not for $json", c.getValue("once").jsonPrimitive.boolean, command.once)
            /* The phone took it, as it reads it; so does the watch's own check, and they read the same command. */
            assertFalse("the phone refused $json in the fixture", c.getValue("phone") is JsonNull)
            assertTrue("the watch thinks the phone refuses $json", phoneTakes(command, picture))
            assertEquals("the phone read $json as another command", command, WatchCommand.parse(c.getValue("phone").toString()))
            seen += json.substringAfter("\"do\":\"").substringBefore('"')
        }
        assertEquals("the fixture does not cover all eleven commands", setOf("hello", "here", "tap", "wrist", "scene", "pedal", "preset", "tuner", "channel", "knobs", "knob"), seen)
    }

    @Test fun nothingThePhoneRefusesPassesTheWatchsOwnCheck() {
        val refuse = fixture.getValue("refuse").jsonArray.map { it.jsonObject }
        assertTrue(refuse.size >= 15)
        for (c in refuse) {
            val json = c.getValue("json").jsonPrimitive.content
            val why = c.getValue("why").jsonPrimitive.content
            val command = WatchCommand.parse(json) ?: continue
            assertFalse("$json ($why) passes the watch's check", phoneTakes(command, picture))
        }
    }

    @Test fun theWatchsOwnWritingCannotMakeWhatThePhoneRefusesForItsShape() {
        /* A step of more than one, or of none, is written as one; a place past its travel is written at its end. */
        assertEquals("""{"do":"preset","step":1}""", WatchCommand.Preset(5).json)
        assertEquals("""{"do":"preset","step":1}""", WatchCommand.Preset(0).json)
        assertEquals("""{"do":"preset","step":-1}""", WatchCommand.Preset(-3).json)
        assertEquals("""{"do":"knob","id":50,"key":"11","at":1.0}""", WatchCommand.Knob(50, "11", 1.5).json)
    }

    @Test fun theRequestsAreThePhonesWords() {
        assertEquals("""{"do":"hello","knows":["pages","tempo","stay","here","quick"]}""", WatchCommand.Hello.json)
        assertEquals("the hello says something other than WATCH_KNOWS", WATCH_KNOWS.joinToString(",", "[", "]") { "\"$it\"" }, WatchCommand.Hello.json.substringAfter("\"knows\":").removeSuffix("}"))
        assertEquals("""{"do":"here"}""", WatchCommand.Here.json)
        assertEquals("""{"do":"tap"}""", WatchCommand.Tap.json)
        assertEquals("""{"do":"wrist","on":true}""", WatchCommand.Wrist(true).json)
        assertEquals("""{"do":"wrist","on":false}""", WatchCommand.Wrist(false).json)
        assertEquals("""{"do":"scene","index":2}""", WatchCommand.Scene(2).json)
        assertEquals("""{"do":"pedal","id":50,"on":false}""", WatchCommand.Pedal(50, false).json)
        assertEquals("""{"do":"tuner","on":true}""", WatchCommand.Tuner(true).json)
        assertEquals("""{"do":"channel","id":50,"channel":"B"}""", WatchCommand.Channel(50, "B").json)
        assertEquals("a channel is sent as JSON, not pasted in", """{"do":"channel","id":50,"channel":"a\"b"}""", WatchCommand.Channel(50, "a\"b").json)
        assertEquals("""{"do":"knobs","id":50}""", WatchCommand.Knobs(50).json)
        assertEquals("""{"do":"knobs","id":null}""", WatchCommand.Knobs(null).json)
        assertEquals("""{"do":"knob","id":50,"key":"12","at":0.62}""", WatchCommand.Knob(50, "12", 0.62).json)
        assertEquals("""{"do":"knob","id":50,"key":"12","at":0.123}""", WatchCommand.Knob(50, "12", 0.12345).json)
        assertEquals("a place past the end of the range was sent, or a key pasted in", """{"do":"knob","id":50,"key":"a\"b","at":1.0}""", WatchCommand.Knob(50, "a\"b", 7.0).json)
        assertEquals("""{"do":"knob","id":50,"key":"12","at":0.0}""", WatchCommand.Knob(50, "12", Double.NaN).json)
        assertEquals("""{"do":"knob","id":50,"key":"12","at":0.001}""", WatchCommand.Knob(50, "12", 0.001).json)
    }

    /* The commands sent once or not at all are the ones shared/wear-link.mjs names, read from the file itself. */
    @Test fun theOnceCommandsAreTheSharedList() {
        val shared = Fixtures.text("shared/wear-link.mjs")
        val list = Regex("""export const WEAR_ONCE = \[([^\]]*)\]""").find(shared)?.groupValues?.get(1) ?: error("WEAR_ONCE is not in shared/wear-link.mjs")
        val once = Regex("'(\\w+)'").findAll(list).map { it.groupValues[1] }.toSet()
        val all = listOf(
            WatchCommand.Hello, WatchCommand.Here, WatchCommand.Tap, WatchCommand.Wrist(true), WatchCommand.Scene(0),
            WatchCommand.Pedal(1, true), WatchCommand.Preset(1), WatchCommand.Tuner(true), WatchCommand.Channel(1, "A"),
            WatchCommand.Knobs(1), WatchCommand.Knob(1, "1", 0.5)
        )
        val doOf = { c: WatchCommand -> c.json.substringAfter("\"do\":\"").substringBefore('"') }
        assertEquals(once, all.filter { it.once }.map(doOf).toSet())
    }

    @Test fun whatIsNotACommandIsNotRead() {
        for (json in listOf("", "not json", "[]", "{}", """{"do":"save"}""", """{"do":"scene","index":1.5}""", """{"do":"scene","index":true}""",
            """{"do":"pedal","id":"50","on":true}""", """{"do":"tuner","on":"true"}""", """{"do":"knob","id":50,"key":11,"at":0.5}""",
            """{"do":"knob","id":50,"key":"11","at":"0.5"}""", """{"do":"knobs","id":"50"}""")) {
            assertEquals("$json was read as a command", null, WatchCommand.parse(json))
        }
        assertNotNull(WatchCommand.parse("""{"do":"scene","index":2.0}"""))
    }
}

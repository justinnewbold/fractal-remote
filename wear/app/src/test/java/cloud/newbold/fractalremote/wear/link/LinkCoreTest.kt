package cloud.newbold.fractalremote.wear.link

import cloud.newbold.fractalremote.wear.model.Fixtures
import cloud.newbold.fractalremote.wear.model.WATCH_HERE_MS
import cloud.newbold.fractalremote.wear.model.WATCH_HERE_TICK_MS
import cloud.newbold.fractalremote.wear.model.WatchCommand
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.boolean
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/*
 * THE LINK'S RULES, against a pretend phone and a pretend clock: the hello
 * as the phone comes into reach, the eight seconds before the waiting page,
 * the one second try again and the commands that never get one, the
 * check-in, which picture is too old to draw, and what is said of a phone
 * with no app or an iPhone.
 */
class LinkCoreTest {
    private val hello = WatchCommand.Hello.json
    private val here = WatchCommand.Here.json

    private fun link(look: PhoneLook = WITH_APP, store: PhoneStore = FakeStore()): Triple<LinkCore, FakeTransport, FakeTicker> {
        val transport = FakeTransport().apply { this.look = look }
        val ticker = FakeTicker()
        return Triple(LinkCore(transport, ticker, store), transport, ticker)
    }

    // THE HELLO

    @Test fun aPhoneInReachIsSaidHelloOnceWithWhatThisWatchKnows() {
        val (l, t, _) = link()
        l.start()
        assertTrue(l.view.value.reachable)
        assertEquals(PhoneSide.FOUND, l.view.value.phone)
        assertEquals(listOf(PHONE.id to hello), t.requests)
        /* Held to the phone's own fixture: the very hello the Apple Watch sends. */
        assertEquals(Fixtures.commands.getValue("send").jsonArray.first().jsonObject.getValue("json").jsonPrimitive.content, hello)
        /* Still in reach at the next look: no second hello. */
        l.woke()
        assertEquals(1, t.sent.count { it == hello })
    }

    @Test fun comingBackIntoReachSaysHelloAgain() {
        val (l, t, _) = link()
        l.start()
        t.look = NOTHING
        t.events!!.phonesChanged()
        assertFalse(l.view.value.reachable)
        t.look = WITH_APP
        t.events!!.phonesChanged()
        assertEquals(2, t.sent.count { it == hello })
    }

    @Test fun noHelloWhileNoPhoneIsInReach() {
        val (l, t, _) = link(look = NO_APP)
        l.start()
        assertTrue(t.requests.isEmpty())
    }

    @Test fun aNearPhoneIsPickedBeforeOneThroughTheCloud() {
        val far = PhoneNode("far", nearby = false)
        assertEquals(PHONE, pickPhone(listOf(far, PHONE)))
        assertEquals(far, pickPhone(listOf(far)))
        assertNull(pickPhone(emptyList()))
    }

    // THE WAITING PAGE

    @Test fun thePhoneGoneFor8SecondsBringsUpTheWaitingPageAndNotBefore() {
        val (l, t, k) = link()
        l.start()
        t.events!!.picture(picture(1.0), kept = false)
        t.look = NOTHING
        t.events!!.phonesChanged()
        assertTrue(l.view.value.reconnecting)
        k.advance(WEAR_AWAY_MS - 1)
        assertFalse(l.view.value.away)
        assertTrue(l.view.value.pagesUp)
        k.advance(1)
        assertTrue(l.view.value.away)
        assertFalse(l.view.value.pagesUp)
    }

    @Test fun backInReachWithinTheGraceNeverShowsTheWaitingPage() {
        val (l, t, k) = link()
        l.start()
        t.look = NOTHING
        t.events!!.phonesChanged()
        k.advance(5_000)
        t.look = WITH_APP
        t.events!!.phonesChanged()
        k.advance(20_000)
        assertFalse(l.view.value.away)
    }

    /* The eight seconds count from when the phone was first missed: looks while none is found do not start them again. */
    @Test fun looksWhileThePhoneIsGoneDoNotPutTheWaitingPageOff() {
        val (l, t, k) = link()
        l.start()
        t.events!!.picture(picture(1.0), kept = false)
        t.look = NOTHING
        t.events!!.phonesChanged()
        k.advance(5_000)
        l.woke()
        t.events!!.phonesChanged()
        k.advance(WEAR_AWAY_MS - 5_000)
        assertTrue("a look while the phone was gone started the eight seconds again", l.view.value.away)
        /* Found again, and gone again: a fresh eight seconds from then. */
        t.look = WITH_APP
        t.events!!.phonesChanged()
        assertFalse(l.view.value.away)
        t.look = NOTHING
        t.events!!.phonesChanged()
        k.advance(WEAR_AWAY_MS - 1)
        assertFalse(l.view.value.away)
        k.advance(1)
        assertTrue(l.view.value.away)
    }

    @Test fun aWatchThatNeverFindsThePhoneSaysSoAfterTheGrace() {
        val (l, _, k) = link(look = NOTHING)
        l.start()
        assertEquals(PhoneSide.NONE, l.view.value.phone)
        assertFalse(l.view.value.away)
        k.advance(WEAR_AWAY_MS)
        assertTrue(l.view.value.away)
        assertEquals(Waiting.OPEN_ON_PHONE, l.view.value.waiting)
    }

    @Test fun aPhoneWithoutTheAppIsToldApartFromNoPhone() {
        val (l, _, k) = link(look = NO_APP)
        l.start()
        k.advance(WEAR_AWAY_MS)
        assertEquals(PhoneSide.NO_APP, l.view.value.phone)
        assertEquals(Waiting.GET_PHONE_APP, l.view.value.waiting)
    }

    @Test fun aWatchPairedWithAnIphoneTalksToNobodyAndSaysWhy() {
        val (l, t, k) = link(look = WITH_APP, store = FakeStore(PairedPhone.IPHONE))
        l.start()
        k.advance(WEAR_AWAY_MS)
        assertEquals(PhoneSide.IPHONE, l.view.value.phone)
        assertEquals(Waiting.NEEDS_ANDROID, l.view.value.waiting)
        assertTrue(t.requests.isEmpty())
    }

    @Test fun aLookGoogleCouldNotAnswerSaysNothingAboutThePhone() {
        val (l, _, _) = link(look = PhoneLook(emptyList(), anyPhone = false, failed = true))
        l.start()
        assertEquals(PhoneSide.LOOKING, l.view.value.phone)
    }

    @Test fun thePhoneNotLinkedToTheUnitIsSaidSo() {
        val (l, t, _) = link()
        l.start()
        t.events!!.picture(picture(1.0, linked = false), kept = false)
        assertFalse(l.view.value.pagesUp)
        assertEquals(Waiting.PHONE_NOT_CONNECTED, l.view.value.waiting)
    }

    // PLAY SHUT ON THE PHONE

    /*
     * The phone answers whether Fractal Remote is open there or not (Play
     * services starts its listener either way); an answer of nothing means
     * shut. The kept picture still says linked, and without this the pages
     * would come up live and every tap would vanish.
     */
    @Test fun aPhoneThatAnswersWithNothingBringsUpOpenOnPhone() {
        val (l, t, _) = link()
        t.keptPicture = picture(1.0)
        t.listening = false
        l.start()
        assertTrue(l.view.value.playClosed)
        assertFalse("the kept picture came up as live with Play shut on the phone", l.view.value.pagesUp)
        assertEquals(Waiting.OPEN_ON_PHONE, l.view.value.waiting)
        /* Even with a kept picture of a phone not linked to the unit: what to do first is open the app. */
        t.events!!.picture(picture(5.0, linked = false), kept = true)
        assertEquals(Waiting.OPEN_ON_PHONE, l.view.value.waiting)
    }

    @Test fun playOpenedIsFoundAtTheNextCheckInAndSaidHelloTo() {
        val (l, t, k) = link()
        t.keptPicture = picture(1.0)
        t.listening = false
        l.start()
        l.onScreen(true)
        t.listening = true
        k.advance(WATCH_HERE_MS)
        assertEquals(1, t.sent.count { it == here })
        assertFalse(l.view.value.playClosed)
        assertTrue(l.view.value.pagesUp)
        /* The hello that asks for the picture as it is now: one at start, one back on the screen, and this one. */
        assertEquals(3, t.sent.count { it == hello })
    }

    @Test fun aLivePictureSaysPlayIsOpen() {
        val (l, t, _) = link()
        t.listening = false
        l.start()
        assertTrue(l.view.value.playClosed)
        t.events!!.picture(picture(2.0), kept = true)
        assertTrue("a kept picture is not Play speaking", l.view.value.playClosed)
        t.events!!.picture(picture(3.0), kept = false)
        assertFalse(l.view.value.playClosed)
        assertTrue(l.view.value.pagesUp)
    }

    @Test fun anUnansweredRequestSaysNothingAboutPlay() {
        val (l, t, _) = link()
        l.start()
        t.answers = { false }
        l.send(WatchCommand.Scene(1))
        assertFalse(l.view.value.playClosed)
    }

    /* The phone locked, or another app over Play: it answers with nothing from then on, and the first tap brings the page that says so, not a tile that lights and goes back. */
    @Test fun aTapOnAPhoneWhosePlayHasGoneSaysSoAtOnce() {
        val (l, t, _) = link()
        l.start()
        t.events!!.picture(picture(1.0), kept = false)
        assertTrue(l.view.value.pagesUp)
        t.listening = false
        l.send(WatchCommand.Pedal(58, true))
        assertFalse("the pages stayed up over taps nobody hears", l.view.value.pagesUp)
        assertEquals(Waiting.OPEN_ON_PHONE, l.view.value.waiting)
    }

    // A PHONE IN REACH THAT ANSWERS NOTHING

    /* "It just shows like it's connected, but then isn't responsive at all" (28 December 2026): Google's list says the phone is there, and nothing comes back. */
    @Test fun aPhoneThatAnswersNothingTwiceIsNotDrawnAsLive() {
        val (l, t, k) = link()
        l.start()
        l.onScreen(true)
        t.events!!.picture(picture(1.0), kept = false)
        t.answers = { false }
        l.send(WatchCommand.Pedal(58, true))
        assertTrue("one lost request took the pages away", l.view.value.pagesUp)
        k.advance(WEAR_RETRY_MS)
        assertFalse("the pages stayed up, live, over a phone that answers nothing", l.view.value.pagesUp)
        assertEquals(Waiting.NOT_ANSWERING, l.view.value.waiting)
        assertTrue("Google's list still has the phone: only its answers are missing", l.view.value.reachable)
        /* It goes on asking, and the first word brings the pages back, with a hello for the picture as it is now. */
        val asked = t.sent.count { it == here }
        k.advance(3 * WEAR_ASK_MS)
        assertTrue(t.sent.count { it == here } >= asked + 2)
        t.answers = { true }
        val hellos = t.sent.count { it == hello }
        k.advance(WEAR_ASK_MS + WATCH_HERE_TICK_MS)
        assertTrue(l.view.value.pagesUp)
        assertEquals(hellos + 1, t.sent.count { it == hello })
    }

    @Test fun oneLostRequestBetweenAnswersIsOnlyALostRequest() {
        val (l, t, k) = link()
        l.start()
        t.events!!.picture(picture(1.0), kept = false)
        for (n in 0..5) {
            t.answers = { false }
            l.send(WatchCommand.Tap)
            assertTrue(l.view.value.pagesUp)
            t.answers = { true }
            l.send(WatchCommand.Tap)
        }
        k.advance(10_000)
        assertTrue(l.view.value.pagesUp)
        /* And a live picture between two lost ones is the phone, there. */
        t.answers = { false }
        l.send(WatchCommand.Tap)
        t.events!!.picture(picture(20_000.0), kept = false)
        l.send(WatchCommand.Tap)
        assertTrue(l.view.value.pagesUp)
    }

    @Test fun aRequestGoogleNeverSpeaksOfIsGivenUpOn() {
        val (l, t, k) = link()
        l.start()
        t.events!!.picture(picture(1.0), kept = false)
        t.hangs = { true }
        l.send(WatchCommand.Scene(2))
        l.send(WatchCommand.Scene(3))
        k.advance(WEAR_ANSWER_MS - 1)
        assertTrue(l.view.value.pagesUp)
        k.advance(1)
        assertFalse("a tap that is never spoken of again left the pages up", l.view.value.pagesUp)
        /* Its answer, come late, is still the phone speaking; a failure come late is counted once and not again. */
        t.answerHeld(byteArrayOf(WEAR_REPLY_LISTENING))
        assertTrue(l.view.value.pagesUp)
        val (l2, t2, k2) = link()
        l2.start()
        t2.events!!.picture(picture(1.0), kept = false)
        t2.hangs = { true }
        l2.send(WatchCommand.Tap)
        k2.advance(WEAR_ANSWER_MS)
        t2.answerHeld(null)
        assertTrue("one request was counted lost twice", l2.view.value.pagesUp)
        /* Stopped, nothing is left waiting. */
        l2.send(WatchCommand.Tap)
        l2.stop()
        assertEquals(0, k2.pending)
    }

    @Test fun aLivePictureOrAKeptOneThatChangesEndsTheSilence() {
        fun silent(): Pair<LinkCore, FakeTransport> {
            val (l, t, k) = link()
            l.start()
            t.events!!.picture(picture(1.0), kept = false)
            t.answers = { false }
            l.send(WatchCommand.Scene(1))
            k.advance(WEAR_RETRY_MS)
            assertTrue(l.view.value.silent)
            return l to t
        }
        val (l, t) = silent()
        t.events!!.picture(picture(20_000.0), kept = false)
        assertTrue(l.view.value.pagesUp)
        val (l2, t2) = silent()
        t2.answers = { true }
        t2.events!!.picture(picture(20_000.0), kept = true)
        assertTrue("Play had just written a picture and was not asked", l2.view.value.pagesUp)
    }

    /* A phone without the app answers nothing because there is nothing to answer: that is "get the app", never "not answering". */
    @Test fun askingAPhoneForTheAppIsNotCountedAsSilence() {
        val (l, t, k) = link(look = left)
        t.answers = { false }
        l.start()
        l.onScreen(true)
        k.advance(60_000)
        assertFalse(l.view.value.silent)
        assertEquals(Waiting.GET_PHONE_APP, l.view.value.waiting)
        /* And one Google never speaks of does not stop the next being asked. */
        val (l2, t2, k2) = link(look = left)
        t2.hangs = { true }
        l2.start()
        l2.onScreen(true)
        k2.advance(3 * (WEAR_ASK_MS + WATCH_HERE_TICK_MS))
        assertTrue("the first probe's silence was the last", t2.sent.size >= 2)
    }

    // A SECOND TRY, AND THE ONES THAT NEVER GET ONE

    @Test fun anUnansweredCommandIsTriedOnceMoreASecondLater() {
        val (l, t, k) = link()
        l.start()
        t.answers = { it != WatchCommand.Scene(2).json }
        l.send(WatchCommand.Scene(2))
        assertEquals(1, t.sent.count { it == WatchCommand.Scene(2).json })
        k.advance(WEAR_RETRY_MS - 1)
        assertEquals(1, t.sent.count { it == WatchCommand.Scene(2).json })
        k.advance(1)
        assertEquals(2, t.sent.count { it == WatchCommand.Scene(2).json })
        /* Unanswered again: that is the end of it. */
        k.advance(10_000)
        assertEquals(2, t.sent.count { it == WatchCommand.Scene(2).json })
    }

    @Test fun aCommandSentOnceOrNotAtAllIsNeverTriedAgain() {
        val once = listOf(WatchCommand.Tap, WatchCommand.Here, WatchCommand.Knobs(50), WatchCommand.Knob(50, "11", 0.437))
        for (command in once) {
            val (l, t, k) = link()
            l.start()
            t.answers = { false }
            l.send(command)
            k.advance(5_000)
            assertEquals(command.json, 1, t.sent.count { it == command.json })
        }
        /* And the list is the phone's own (shared/wear-link.mjs WEAR_ONCE, as commands.json marks each). */
        /* (Every command but the hello, which the link itself has already sent once by then.) */
        for (c in Fixtures.commands.getValue("send").jsonArray.map { it.jsonObject }) {
            val json = c.getValue("json").jsonPrimitive.content
            if (json == hello) continue
            val shouldOnce = c.getValue("once").jsonPrimitive.boolean
            val (l, t, k) = link()
            l.start()
            t.answers = { it == hello }
            l.send(WatchCommand.parse(json)!!)
            k.advance(5_000)
            assertEquals(json, if (shouldOnce) 1 else 2, t.sent.count { it == json })
        }
    }

    @Test fun noSecondTryOnceThePhoneHasGoneOutOfReach() {
        val (l, t, k) = link()
        l.start()
        t.answers = { it == hello }
        t.look = NOTHING
        l.send(WatchCommand.Preset(1))
        k.advance(WEAR_RETRY_MS)
        assertEquals(1, t.sent.count { it == WatchCommand.Preset(1).json })
    }

    @Test fun nothingIsSentToAPhoneOutOfReach() {
        val (l, t, _) = link(look = NOTHING)
        l.start()
        l.send(WatchCommand.Scene(1))
        assertTrue(t.requests.isEmpty())
    }

    @Test fun aFailedRequestLooksForThePhoneAgain() {
        val (l, t, _) = link()
        l.start()
        val before = t.looks
        t.answers = { false }
        l.send(WatchCommand.Tap)
        assertEquals(before + 1, t.looks)
    }

    // THE CHECK-IN

    @Test fun onTheScreenTheWatchChecksInEvery20SecondsAndStopsWhenItLeaves() {
        val (l, t, k) = link()
        l.start() /* the hello counts as sent */
        l.onScreen(true)
        assertEquals(0, t.sent.count { it == here })
        k.advance(WATCH_HERE_MS - 1)
        assertEquals(0, t.sent.count { it == here })
        k.advance(2_000) /* the next tick after twenty seconds */
        assertEquals(1, t.sent.count { it == here })
        k.advance(WATCH_HERE_MS)
        assertEquals(2, t.sent.count { it == here })
        l.onScreen(false)
        k.advance(10 * WATCH_HERE_MS)
        assertEquals(2, t.sent.count { it == here })
        assertEquals(0, k.pending)
    }

    @Test fun anythingSentPutsTheNextCheckInOff() {
        val (l, t, k) = link()
        l.start()
        l.onScreen(true)
        k.advance(15_000)
        l.send(WatchCommand.Tap)
        k.advance(15_000)
        assertEquals(0, t.sent.count { it == here })
        k.advance(6_000)
        assertEquals(1, t.sent.count { it == here })
    }

    /*
     * Back on the screen with the phone still in reach, the watch says hello,
     * not "here": the phone answers "here" with nothing, and a picture that
     * changed while the watch was off its screen would never be sent again
     * until something changed. Play services keeps the phone "in reach"
     * while the app is off the screen, so no new reach brings a hello.
     */
    @Test fun backOnTheScreenSaysHelloSoThePhoneSendsThePictureAsItIsNow() {
        val (l, t, k) = link()
        l.start()
        l.onScreen(true)
        l.onScreen(false)
        k.advance(30_000)
        val before = t.sent.count { it == hello }
        l.onScreen(true)
        l.woke()
        assertEquals(before + 1, t.sent.count { it == hello })
        assertEquals(0, t.sent.count { it == here })
    }

    @Test fun backOnTheScreenWithNoPhoneInReachSendsNothing() {
        val (l, t, _) = link(look = NOTHING)
        l.start()
        l.onScreen(true)
        assertTrue(t.requests.isEmpty())
    }

    /*
     * A check-in is never tried a second later (it is in WEAR_ONCE), so one
     * that did not go is due again at the next tick: the phone sends live
     * pictures only to a watch heard from in its last 25 seconds.
     */
    @Test fun aLostCheckInIsDueAgainAtTheNextTick() {
        val (l, t, k) = link()
        l.start()
        l.onScreen(true)
        t.answers = { it != here }
        k.advance(WATCH_HERE_MS)
        assertEquals(1, t.sent.count { it == here })
        t.answers = { true }
        k.advance(WATCH_HERE_TICK_MS)
        assertEquals("the lost check-in was not asked again two seconds on", 2, t.sent.count { it == here })
        /* Answered, the next is twenty seconds off again. */
        k.advance(WATCH_HERE_MS - WATCH_HERE_TICK_MS)
        assertEquals(2, t.sent.count { it == here })
    }

    /*
     * Unlike the Apple Watch, the waiting page checks in too while the phone
     * is in reach (wearHereDue): the phone cannot tell otherwise that the
     * watch app is open, and would never send the picture that takes the
     * waiting page away.
     */
    @Test fun theWaitingPageChecksInWhileThePhoneIsInReach() {
        val (l, t, k) = link()
        l.start()
        t.events!!.picture(picture(1.0, linked = false), kept = false)
        l.onScreen(true)
        k.advance(WATCH_HERE_MS + 2_000)
        assertFalse(l.view.value.pagesUp)
        assertEquals(1, t.sent.count { it == here })
    }

    @Test fun noCheckInWithNoPhoneInReach() {
        val (l, t, k) = link(look = NOTHING)
        l.start()
        l.onScreen(true)
        k.advance(5 * WATCH_HERE_MS)
        assertTrue(t.requests.isEmpty())
    }

    @Test fun theCheckInRuleIsTheAppleWatchsWithReachInPlaceOfPagesUp() {
        assertTrue(wearHereDue(onScreen = true, reachable = true, lastSent = null, now = 0))
        assertFalse(wearHereDue(onScreen = false, reachable = true, lastSent = null, now = 0))
        assertFalse(wearHereDue(onScreen = true, reachable = false, lastSent = null, now = 0))
        assertFalse(wearHereDue(onScreen = true, reachable = true, lastSent = 0, now = WATCH_HERE_MS - 1))
        assertTrue(wearHereDue(onScreen = true, reachable = true, lastSent = 0, now = WATCH_HERE_MS))
    }

    // WHICH PICTURE IS DRAWN

    @Test fun aLivePictureIsDrawnAndALateOneIsDropped() {
        val (l, t, _) = link()
        l.start()
        t.events!!.picture(picture(10_000.0, scene = 2), kept = false)
        t.events!!.picture(picture(9_000.0, scene = 5), kept = false)
        assertEquals(2, l.view.value.picture!!.scene)
        t.events!!.picture(picture(11_000.0, scene = 3), kept = false)
        assertEquals(3, l.view.value.picture!!.scene)
    }

    @Test fun aLivePictureFromAPhoneWhoseClockWentBackIsStillDrawn() {
        val (l, t, _) = link()
        l.start()
        t.events!!.picture(picture(100_000.0, scene = 2), kept = false)
        t.events!!.picture(picture(100_000.0 - WEAR_AWAY_MS - 1, scene = 4), kept = false)
        assertEquals(4, l.view.value.picture!!.scene)
    }

    @Test fun theKeptPictureIsDrawnFirstAndNeverOverALiveOne() {
        val (l, t, _) = link()
        t.keptPicture = picture(5_000.0, scene = 6)
        l.start()
        assertEquals(6, l.view.value.picture!!.scene)

        val (l2, t2, _) = link()
        t2.keptPicture = picture(1.0, scene = 6)
        t2.holdKept = true
        l2.start()
        t2.events!!.picture(picture(90_000_000.0, scene = 2), kept = false)
        t2.answerKept()
        assertEquals("a kept picture read late, hours old, over the live one", 2, l2.view.value.picture!!.scene)
    }

    @Test fun aKeptPictureThatChangesIsDrawnOnlyIfNewer() {
        val (l, t, _) = link()
        l.start()
        t.events!!.picture(picture(10_000.0, scene = 2), kept = false)
        t.events!!.picture(picture(8_000.0, scene = 7), kept = true)
        assertEquals(2, l.view.value.picture!!.scene)
        t.events!!.picture(picture(12_000.0, scene = 7), kept = true)
        assertEquals(7, l.view.value.picture!!.scene)
    }

    @Test fun aPictureThisWatchCannotReadIsLeftAlone() {
        val (l, t, _) = link()
        l.start()
        t.events!!.picture(picture(1.0, scene = 3), kept = false)
        t.events!!.picture("{\"v\":\"one\"}", kept = false)
        t.events!!.picture("not a picture", kept = false)
        assertEquals(3, l.view.value.picture!!.scene)
    }

    @Test fun aLivePictureWithNoPhoneKnownLooksForIt() {
        val (l, t, _) = link(look = NOTHING)
        l.start()
        t.look = WITH_APP
        t.events!!.picture(picture(1.0), kept = false)
        assertTrue(l.view.value.reachable)
        assertEquals(1, t.sent.count { it == hello })
    }

    // A PHONE GOOGLE'S LIST LEAVES OUT, AN ANSWER THAT NEVER COMES, AND ASKING SOONER

    private val left = PhoneLook(app = emptyList(), anyPhone = true, near = listOf(PHONE))

    /* Google's list of which phones have the app can be empty with the app there: the connected phone is asked itself. */
    @Test fun aPhoneMissingFromTheListIsAskedItselfAndUsed() {
        val (l, t, _) = link(look = left)
        l.start()
        assertEquals(listOf(PHONE.id to here, PHONE.id to hello), t.requests)
        assertEquals(PhoneSide.FOUND, l.view.value.phone)
        assertTrue(l.view.value.reachable)
        /* The list still leaves it out at the next look: it is kept, and not asked again. */
        l.woke()
        assertTrue(l.view.value.reachable)
        assertEquals(1, t.sent.count { it == here })
        l.send(WatchCommand.Scene(1))
        assertEquals(PHONE.id to WatchCommand.Scene(1).json, t.requests.last())
        /* Disconnected, it is gone like any other. */
        t.look = NOTHING
        t.events!!.phonesChanged()
        assertFalse(l.view.value.reachable)
    }

    @Test fun aPhoneThatDoesNotAnswerIsStillOneWithoutTheApp() {
        val (l, t, k) = link(look = left)
        t.answers = { false }
        l.start()
        k.advance(WEAR_AWAY_MS)
        assertEquals(PhoneSide.NO_APP, l.view.value.phone)
        assertEquals(Waiting.GET_PHONE_APP, l.view.value.waiting)
        assertEquals("only ever asked the check-in, which means nothing", listOf(here), t.sent.distinct())
    }

    @Test fun anIphoneIsNeverAsked() {
        val (l, t, _) = link(look = left, store = FakeStore(PairedPhone.IPHONE))
        l.start()
        assertTrue(t.requests.isEmpty())
    }

    @Test fun aLookThatIsNeverAnsweredIsGivenUpAndAskedAgain() {
        val (l, t, k) = link()
        t.holdLooks = true
        l.start()
        l.onScreen(true)
        assertEquals(1, t.looks)
        t.holdLooks = false
        k.advance(WEAR_LOOK_MS + WEAR_ASK_MS)
        assertTrue("the first look's silence was the end of looking", l.view.value.reachable)
        /* The lost answer, come at last: nothing it says is taken over the newer one. */
        val was = l.view.value
        t.look = NOTHING
        t.answerLooks()
        assertEquals(was, l.view.value)
    }

    @Test fun onTheWaitingPageThePhoneIsLookedForEveryFewSeconds() {
        val (l, t, k) = link(look = NOTHING)
        l.start()
        l.onScreen(true)
        t.look = WITH_APP
        k.advance(WEAR_ASK_MS + WATCH_HERE_TICK_MS)
        assertTrue(l.view.value.reachable)
        /* Found: no more looking by the clock. */
        val looks = t.looks
        k.advance(60_000)
        assertEquals(looks, t.looks)
        /* And off the watch's screen, none at all. */
        t.look = NOTHING
        t.events!!.phonesChanged()
        l.onScreen(false)
        val then = t.looks
        k.advance(60_000)
        assertEquals(then, t.looks)
    }

    @Test fun playShutOnThePhoneIsAskedAgainWithinSeconds() {
        val (l, t, k) = link()
        t.keptPicture = picture(1.0)
        t.listening = false
        l.start()
        l.onScreen(true)
        assertFalse(l.view.value.pagesUp)
        t.listening = true
        k.advance(WEAR_ASK_MS + WATCH_HERE_TICK_MS)
        assertTrue("Play had been open for six seconds and the watch still said to open it", l.view.value.pagesUp)
    }

    @Test fun aKeptPictureThatChangesAsksWhetherPlayIsOpen() {
        val (l, t, _) = link()
        t.keptPicture = picture(1.0)
        t.listening = false
        l.start()
        assertTrue(l.view.value.playClosed)
        t.listening = true
        t.events!!.picture(picture(2.0), kept = true)
        assertFalse(l.view.value.playClosed)
        /* And with no phone found, it looks for one. */
        val (l2, t2, _) = link(look = NOTHING)
        l2.start()
        t2.look = WITH_APP
        t2.events!!.picture(picture(2.0), kept = true)
        assertTrue(l2.view.value.reachable)
    }

    // LOOKING, STOPPING, OPENING

    @Test fun neverTwoLooksAtOnceAndAMissedOneIsAskedAfter() {
        val (l, t, _) = link()
        t.holdLooks = true
        l.start()
        l.woke()
        l.woke()
        assertEquals(1, t.looksOut)
        t.answerLooks()
        assertEquals("the looks asked meanwhile come to one more", 1, t.looksOut)
        t.answerLooks()
        assertEquals(0, t.looksOut)
        assertEquals(2, t.looks)
    }

    @Test fun stoppedNothingMoreIsSentHeardOrTimed() {
        val (l, t, k) = link()
        t.holdLooks = true
        l.start()
        l.onScreen(true)
        l.stop()
        assertTrue(t.quieted)
        t.answerLooks()
        assertFalse("a look answered after the stop changed nothing", l.view.value.reachable)
        l.send(WatchCommand.Tap)
        k.advance(60_000)
        assertTrue(t.requests.isEmpty())
        assertEquals(0, k.pending)
    }

    @Test fun openOnPhoneSaysHowItWent() {
        val store = FakeStore(opens = true)
        val (l, _, _) = link(look = NO_APP, store = store)
        l.start()
        l.openOnPhone()
        assertEquals(Opening.OPENED, l.view.value.opening)
        val failing = FakeStore(opens = false)
        val (l2, _, _) = link(look = NO_APP, store = failing)
        l2.start()
        l2.openOnPhone()
        assertEquals(Opening.FAILED, l2.view.value.opening)
        /* Without the androidx libraries the watch cannot open it, and says so by the button's state. */
        val (l3, _, _) = link(look = NO_APP, store = PhoneStore.Unavailable)
        l3.start()
        l3.openOnPhone()
        assertEquals(Opening.FAILED, l3.view.value.opening)
    }
}

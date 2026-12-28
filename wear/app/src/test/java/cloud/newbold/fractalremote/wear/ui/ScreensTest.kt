package cloud.newbold.fractalremote.wear.ui

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.click
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasScrollAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipeDown
import androidx.compose.ui.test.swipeRight
import androidx.compose.ui.test.swipeUp
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performRotaryScrollInput
import cloud.newbold.fractalremote.wear.model.Words
import androidx.test.core.app.ApplicationProvider
import androidx.wear.compose.material3.AppScaffold
import androidx.wear.compose.material3.MaterialTheme
import cloud.newbold.fractalremote.wear.link.LinkView
import cloud.newbold.fractalremote.wear.link.Opening
import cloud.newbold.fractalremote.wear.link.PhoneSide
import cloud.newbold.fractalremote.wear.model.WatchCommand
import cloud.newbold.fractalremote.wear.model.WatchPage
import cloud.newbold.fractalremote.wear.model.WatchState
import cloud.newbold.fractalremote.wear.model.WatchTempo
import cloud.newbold.fractalremote.wear.model.WatchTuner
import com.github.takahirom.roborazzi.RobolectricDeviceQualifiers
import com.github.takahirom.roborazzi.RoborazziOptions
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import kotlin.math.hypot

/*
 * EVERY PAGE AND EVERY STATE, DRAWN ON A SMALL ROUND WATCH (192 dp, the
 * smallest Wear OS sells) AND A LARGE ONE (227 dp), and on a square one.
 *
 * Each picture is written to app/build/outputs/roborazzi/<watch>/<name>.png
 * by `gradle :app:recordRoborazziDebug` (a plain test run draws them and
 * writes nothing). They are for looking at: wear.yml keeps them as the
 * wear-screens artifact. None is kept in git yet; once the look is agreed
 * the goldens go in and the job compares against them.
 *
 * Besides the picture, every page is held to one rule a picture can only show
 * and not say: NOTHING THAT TAKES A TAP REACHES PAST THE ROUND EDGE. Each
 * button on the screen at rest has its four corners, less a tile's own
 * rounded corner, inside the circle (a button half scrolled off the top or
 * the bottom is a list being scrolled, and is left out).
 */
abstract class ScreenPictures {
    @get:Rule val compose = createComposeRule()

    /** Which watch, for the folder the pictures go in. */
    abstract val watch: String

    private val sample = WatchState.sample

    private fun shot(name: String, content: @Composable () -> Unit) {
        compose.setContent(content)
        compose.waitForIdle()
        compose.onRoot().captureRoboImage(
            "build/outputs/roborazzi/$watch/$name.png",
            roborazziOptions = RoborazziOptions(recordOptions = RoborazziOptions.RecordOptions(applyDeviceCrop = true))
        )
        nothingPastTheEdge(name)
    }

    private fun screen(view: LinkView, page: WatchPage, beatHeld: Boolean = false) = @Composable {
        Screens(view = view, send = {}, openOnPhone = {}, startPage = page, beatHeld = beatHeld, clock = { 0L })
    }

    private fun linked(state: WatchState) = LinkView(picture = state, reachable = true, phone = PhoneSide.FOUND, demo = true)

    /** A screen over the pages, drawn as the app draws it. */
    private fun over(content: @Composable () -> Unit) = @Composable {
        MaterialTheme { AppScaffold(timeText = {}, containerColor = Color.Black) { HoldTime { content() } } }
    }

    /*
     * Checked twice: at rest, the buttons in the top half (they cannot be
     * scrolled any lower); then with the page scrolled to its end, the
     * buttons in the bottom half (they cannot be scrolled any higher). A
     * button in the middle of a long list can always be brought to the
     * middle, where the circle is widest. A page that does not scroll is
     * checked whole at rest.
     */
    private fun nothingPastTheEdge(name: String) {
        val config = ApplicationProvider.getApplicationContext<Context>().resources.configuration
        if (!config.isScreenRound) return
        val out = mutableListOf<String>()
        out += pastTheEdge(top = true)
        val list = deepest(compose.onRoot().fetchSemanticsNode())
        if (list != null) {
            compose.runOnUiThread { list.config[SemanticsActions.ScrollBy].action?.invoke(0f, 100_000f) }
            compose.waitForIdle()
        }
        out += pastTheEdge(top = false)
        assertTrue("$name on the $watch watch: buttons reach past the round edge: $out", out.isEmpty())
    }

    /* The innermost thing that scrolls: the page's own list, never the pager round it. */
    private fun deepest(node: SemanticsNode): SemanticsNode? {
        for (child in node.children) deepest(child)?.let { return it }
        return node.takeIf { it.config.getOrNull(SemanticsActions.ScrollBy) != null }
    }

    private fun pastTheEdge(top: Boolean): List<String> {
        val density = ApplicationProvider.getApplicationContext<Context>().resources.displayMetrics.density
        val root = compose.onRoot().fetchSemanticsNode()
        val w = root.size.width.toFloat()
        val h = root.size.height.toFloat()
        val r = w / 2
        /* A tile's corner is rounded by 8 dp, so its true edge is that far in, less what a quarter circle leaves: 8 x (1 - 0.707). */
        val slack = 8 * (1 - 0.7071f) * density + 1
        val out = mutableListOf<String>()
        fun walk(node: SemanticsNode) {
            if (node.config.getOrNull(SemanticsActions.OnClick) != null) {
                /* Where it really is, not where the screen clips it: a button half off the screen is being scrolled. */
                val y0 = node.positionInRoot.y
                val y1 = y0 + node.size.height
                val x0 = node.positionInRoot.x
                val x1 = x0 + node.size.width
                val mid = (y0 + y1) / 2
                if (y0 >= 0 && y1 <= h && node.size.width > 0 && (mid < h / 2) == top) {
                    for ((x, y) in listOf(x0 to y0, x1 to y0, x0 to y1, x1 to y1)) {
                        if (hypot(x - r, y - h / 2) > r + slack) {
                            out += "[$x0, $y0, $x1, $y1]"
                            break
                        }
                    }
                }
            }
            node.children.forEach(::walk)
        }
        walk(root)
        return out
    }

    /*
     * A FINGER REACHES EVERY PAGE, AND GETS BACK. Three of the five pages
     * scroll inside the pager that holds them (eight scenes, six pedals, the
     * tempo page), so going on from one of those is two things in a row: the
     * page's own list comes to its end, and then the pager takes the swipe.
     * Nothing checked that the second ever happens until the first run on a
     * Wear OS emulator (11 December 2026) came back with four swipes and the
     * Scenes page still on the screen. Each page is known by something on it
     * at rest; a page may take a swipe or two of its own list first, never
     * more than five in all.
     */
    private fun onShow(mark: SemanticsMatcher): Boolean =
        compose.onAllNodes(mark).fetchSemanticsNodes().any { it.boundsInRoot.height > 0f && it.boundsInRoot.width > 0f }

    private fun swipeTo(mark: SemanticsMatcher, up: Boolean, what: String) {
        var swipes = 0
        while (!onShow(mark) && swipes < 5) {
            compose.onRoot().performTouchInput {
                if (up) swipeUp(startY = height * 0.78f, endY = height * 0.18f, durationMillis = 120)
                else swipeDown(startY = height * 0.22f, endY = height * 0.82f, durationMillis = 120)
            }
            compose.waitForIdle()
            swipes += 1
        }
        assertTrue("on the $watch watch a finger never got to $what (five swipes ${if (up) "up" else "down"})", onShow(mark))
    }

    @Test fun aFingerReachesEveryPageAndGetsBack() {
        compose.setContent(screen(linked(sample), WatchPage.SCENES))
        compose.waitForIdle()
        val scenes = hasText(Words.SCENES)
        val pedals = hasText(Words.PEDALS)
        val presets = hasText(Words.presetHeading(sample.slotLine))
        val tempo = hasContentDescription(Words.TAP_SPOKEN)
        val tuner = hasText(Words.TUNER)
        assertTrue("the Scenes page is not the first on show", onShow(scenes))
        swipeTo(pedals, up = true, what = "Pedals from Scenes")
        swipeTo(presets, up = true, what = "Presets from Pedals")
        swipeTo(tempo, up = true, what = "Tempo from Presets")
        swipeTo(tuner, up = true, what = "the Tuner from Tempo")
        swipeTo(tempo, up = false, what = "Tempo from the Tuner")
        swipeTo(presets, up = false, what = "Presets from Tempo")
        swipeTo(pedals, up = false, what = "Pedals from Presets")
        swipeTo(scenes, up = false, what = "Scenes from Pedals")
    }

    /*
     * A FINGER ON A TILE ASKS THE PHONE, on every page as it is drawn in the
     * app: inside the pager, whose own hold on the finger comes first. "It
     * will let you actually switch screens, but still will not respond to any
     * touches" (Justin, 28 December 2026): swipes had a test and taps had
     * none.
     */
    private fun tapped(page: WatchPage, on: SemanticsMatcher, state: WatchState = sample): List<WatchCommand> {
        val sent = mutableListOf<WatchCommand>()
        compose.setContent { Screens(view = linked(state), send = { sent += it }, openOnPhone = {}, startPage = page, clock = { 0L }) }
        compose.waitForIdle()
        compose.onNode(on).performTouchInput { click() }
        compose.waitForIdle()
        return sent
    }

    @Test fun aFingerOnASceneAsksForIt() {
        val to = sample.scenes.indices.first { it != sample.scene }
        assertEquals(listOf<WatchCommand>(WatchCommand.Scene(to)), tapped(WatchPage.SCENES, hasText(sample.scenes[to])))
    }

    @Test fun aFingerOnAPedalThatIsOnTurnsItOff() {
        val pedal = sample.pedals.first { it.on }
        assertEquals(listOf<WatchCommand>(WatchCommand.Pedal(pedal.id, false)), tapped(WatchPage.PEDALS, spokenOf(pedal.name)))
    }

    @Test fun aFingerOnAPedalThatIsOffTurnsItOn() {
        val pedal = sample.pedals.first { !it.on }
        assertEquals(listOf<WatchCommand>(WatchCommand.Pedal(pedal.id, true)), tapped(WatchPage.PEDALS, spokenOf(pedal.name)))
    }

    @Test fun aFingerOnAnAm4sTilesAsksThePhone() {
        val state = sample.am4Demo
        val pedal = state.pedals.first()
        assertEquals(listOf<WatchCommand>(WatchCommand.Pedal(pedal.id, !pedal.on)), tapped(WatchPage.PEDALS, spokenOf(pedal.name), state))
    }

    @Test fun aFingerOnNextAsksForThePreset() =
        assertEquals(listOf<WatchCommand>(WatchCommand.Preset(1)), tapped(WatchPage.PRESETS, hasContentDescription(Words.NEXT_PRESET)))

    @Test fun aFingerOnTapIsOneTap() =
        assertEquals(listOf<WatchCommand>(WatchCommand.Tap), tapped(WatchPage.TEMPO, hasContentDescription(Words.TAP_SPOKEN)))

    @Test fun aFingerOnStartTuningStartsTheTuner() =
        assertEquals(listOf<WatchCommand>(WatchCommand.Tuner(true)), tapped(WatchPage.TUNER, hasText(Words.START_TUNING)))

    private fun spokenOf(name: String) = hasContentDescription("$name, ", substring = true)

    /*
     * A SWIPE TO THE RIGHT CLOSES WHAT A HOLD OPENED, and lands on the Pedals
     * page it was opened from: a held pedal's channels, and its quick edit.
     * On the first emulator run the picture taken after that swipe still
     * showed quick edit, and nothing here said whether the app or the
     * emulator's injected swipe was at fault.
     */
    private fun aSwipeCloses(state: WatchState, what: String) {
        compose.setContent {
            Screens(view = linked(state), send = {}, openOnPhone = {}, startPage = WatchPage.PEDALS, pick = 58, clock = { 0L })
        }
        compose.waitForIdle()
        val pedals = hasText(Words.PEDALS)
        val a = hasContentDescription(Words.channelSpoken("A"))
        assertTrue("$what did not open over the pages on the $watch watch", onShow(a))
        compose.onRoot().performTouchInput { swipeRight(startX = width * 0.08f, endX = width * 0.92f, durationMillis = 200) }
        compose.waitForIdle()
        assertTrue("a swipe to the right did not close $what on the $watch watch", !onShow(a))
        assertTrue("closing $what did not land on the Pedals page on the $watch watch", onShow(pedals))
    }

    @Test fun aSwipeClosesAHeldPedalsChannels() = aSwipeCloses(sample, "a held pedal's channels")
    @Test fun aSwipeClosesQuickEdit() = aSwipeCloses(sample.quickDemo, "quick edit")

    @Test fun scenes() = shot("scenes", screen(linked(sample), WatchPage.SCENES))
    @Test fun scenesOfAnAm4() = shot("scenes-am4", screen(linked(sample.am4Demo), WatchPage.SCENES))
    @Test fun aSceneWithALongName() = shot(
        "scenes-long",
        screen(linked(sample.copy(scenes = listOf("Clean", "Overdriven Lead Tone", "Ambient", "Solo"), scene = 1)), WatchPage.SCENES)
    )
    @Test fun oneScene() = shot("scenes-one", screen(linked(sample.copy(scenes = listOf("Clean"), scene = 0)), WatchPage.SCENES))
    @Test fun noScenes() = shot("scenes-none", screen(linked(sample.copy(scenes = emptyList(), scene = -1)), WatchPage.SCENES))
    @Test fun pedals() = shot("pedals", screen(linked(sample), WatchPage.PEDALS))
    @Test fun pedalsOfAnAm4() = shot("pedals-am4", screen(linked(sample.am4Demo), WatchPage.PEDALS))
    @Test fun pedalsWithQuickEdit() = shot("pedals-quick", screen(linked(sample.quickDemo), WatchPage.PEDALS))
    @Test fun twelvePedals() = shot(
        "pedals-twelve",
        screen(linked(sample.copy(pedals = (sample.pedals + sample.pedals).mapIndexed { i, p -> p.copy(id = 100 + i) })), WatchPage.PEDALS)
    )
    @Test fun noPedals() = shot("pedals-none", screen(linked(sample.copy(pedals = emptyList())), WatchPage.PEDALS))
    @Test fun presets() = shot("presets", screen(linked(sample), WatchPage.PRESETS))
    @Test fun presetsAtTheEnd() = shot(
        "presets-end",
        screen(linked(sample.copy(canNext = false, preset = sample.preset.copy(name = "A Very Long Preset Name For Big Gigs"))), WatchPage.PRESETS)
    )
    @Test fun tempo() = shot("tempo", screen(linked(sample), WatchPage.TEMPO))
    @Test fun tempoThatCannotTap() = shot(
        "tempo-no-tap",
        screen(
            linked(sample.copy(tempo = WatchTempo(bpm = null, tap = false, why = "Tap tempo isn’t sent to this unit over Bluetooth.", wrist = true, running = false))),
            WatchPage.TEMPO
        )
    )
    @Test fun tunerOff() = shot("tuner-off", screen(linked(sample), WatchPage.TUNER))
    @Test fun tunerOn() = shot("tuner-on", screen(linked(sample.answering(WatchCommand.Tuner(true))), WatchPage.TUNER))
    @Test fun tunerInTune() = shot("tuner-in-tune", screen(linked(sample.copy(tuner = WatchTuner(true, "A", 2, 1, true))), WatchPage.TUNER))
    @Test fun tunerOnTheUnitAlone() = shot("tuner-on-unit", screen(linked(sample.copy(tuner = WatchTuner(true, "", -1, 0, false, onUnit = true))), WatchPage.TUNER))
    @Test fun tunerWaitingForAString() = shot("tuner-no-note", screen(linked(sample.copy(tuner = WatchTuner(true, "", -1, 0, false))), WatchPage.TUNER))
    @Test fun reconnecting() = shot("reconnecting", screen(LinkView(picture = sample, reachable = false, phone = PhoneSide.FOUND), WatchPage.SCENES))
    /* The word takes the heading's band: the heading is not drawn under it. */
    @Test fun theHeadingIsNotDrawnUnderReconnecting() {
        compose.setContent(screen(LinkView(picture = sample, reachable = false, phone = PhoneSide.FOUND), WatchPage.SCENES))
        compose.onNodeWithText(Words.RECONNECTING).assertExists()
        compose.onNodeWithText(Words.SCENES).assertDoesNotExist()
    }
    @Test fun theHeadingIsThereWhenNotReconnecting() {
        compose.setContent(screen(linked(sample), WatchPage.SCENES))
        compose.onNodeWithText(Words.SCENES).assertExists()
    }
    @Test fun edgeLit() = shot("edge-lit", screen(linked(sample), WatchPage.SCENES, beatHeld = true))

    @Test fun channels() {
        val pedal = sample.pedals.first { it.id == 50 }
        shot("channels", over { ChannelsScreen(pedal, "B", true) {} })
    }

    @Test fun quickEditReading() {
        val pedal = sample.pedals.first { it.id == 50 }
        shot("quick-reading", over { QuickScreen(pedal, "B", null, true, {}, {}, clock = { 0L }) })
    }

    @Test fun quickEdit() {
        val pedal = sample.pedals.first { it.id == 50 }
        shot("quick", over { QuickScreen(pedal, "B", WatchState.demoQuick(50), true, {}, {}, clock = { 0L }) })
    }

    @Test fun waitingToOpen() = shot("waiting-open", screen(LinkView(phone = PhoneSide.LOOKING), WatchPage.SCENES))
    @Test fun waitingForTheUnit() = shot(
        "waiting-not-connected",
        screen(LinkView(picture = sample.copy(linked = false), reachable = true, phone = PhoneSide.FOUND), WatchPage.SCENES)
    )
    @Test fun waitingOnAPhoneThatDoesNotAnswer() {
        shot("waiting-not-answering", screen(linked(sample).copy(silent = true), WatchPage.SCENES))
        compose.onNodeWithText(Words.NOT_ANSWERING).assertExists()
        compose.onNodeWithText(Words.NOT_ANSWERING_DO).assertExists()
    }
    @Test fun waitingToUpdate() = shot("waiting-update", screen(LinkView(picture = sample.copy(v = 99), reachable = true, phone = PhoneSide.FOUND), WatchPage.SCENES))
    @Test fun waitingForTheApp() = shot("waiting-get-app", screen(LinkView(phone = PhoneSide.NO_APP), WatchPage.SCENES))
    @Test fun waitingAfterOpening() = shot("waiting-opened", screen(LinkView(phone = PhoneSide.NO_APP, opening = Opening.OPENED), WatchPage.SCENES))
    @Test fun waitingAfterOpeningFailed() {
        shot("waiting-open-failed", screen(LinkView(phone = PhoneSide.NO_APP, opening = Opening.FAILED), WatchPage.SCENES))
        /* The button back, to try again, and the way by hand under it. */
        compose.onNodeWithText(Words.OPEN_ON_PHONE_BUTTON).assertExists()
        compose.onNodeWithText(Words.OPEN_ON_PHONE_FAILED).assertExists()
    }
    @Test fun anIphone() = shot("waiting-iphone", screen(LinkView(phone = PhoneSide.IPHONE), WatchPage.SCENES))
}

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = RobolectricDeviceQualifiers.WearOSSmallRound)
@OptIn(ExperimentalTestApi::class)
class SmallRoundScreensTest : ScreenPictures() {
    override val watch = "small-round"

    /* The waiting page is outside the pager, so the crown is all that scrolls it without a finger. */
    @Test fun theCrownScrollsTheWaitingPage() {
        compose.setContent {
            Screens(view = LinkView(phone = PhoneSide.NO_APP, opening = Opening.FAILED), send = {}, openOnPhone = {}, clock = { 0L })
        }
        compose.waitForIdle()
        val list = compose.onNode(hasScrollAction())
        val range = list.fetchSemanticsNode().config[SemanticsProperties.VerticalScrollAxisRange]
        assertTrue("the waiting page does not reach past the screen here, so this proves nothing", range.maxValue() > 0f)
        assertEquals(0f, range.value(), 0f)
        list.performRotaryScrollInput { rotateToScrollVertically(400f) }
        compose.waitForIdle()
        val after = list.fetchSemanticsNode().config[SemanticsProperties.VerticalScrollAxisRange]
        assertTrue("the crown did not scroll the waiting page", after.value() > 0f)
    }

    @Test fun theScreenIsASmallRoundWatch() {
        val c = ApplicationProvider.getApplicationContext<Context>().resources.configuration
        assertTrue(c.isScreenRound)
        assertEquals(192, c.screenWidthDp)
    }
}

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = RobolectricDeviceQualifiers.WearOSLargeRound)
class LargeRoundScreensTest : ScreenPictures() {
    override val watch = "large-round"

    @Test fun theScreenIsALargeRoundWatch() {
        val c = ApplicationProvider.getApplicationContext<Context>().resources.configuration
        assertTrue(c.isScreenRound)
        assertEquals(227, c.screenWidthDp)
    }
}

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = RobolectricDeviceQualifiers.WearOSSquare)
class SquareScreensTest : ScreenPictures() {
    override val watch = "square"
}

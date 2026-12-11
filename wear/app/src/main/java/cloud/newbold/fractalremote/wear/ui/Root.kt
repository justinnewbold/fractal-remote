package cloud.newbold.fractalremote.wear.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.foundation.pager.VerticalPager
import androidx.wear.compose.foundation.pager.rememberPagerState
import androidx.wear.compose.material3.AppScaffold
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.Text
import androidx.wear.compose.material3.VerticalPagerScaffold
import androidx.wear.compose.navigation.SwipeDismissableNavHost
import androidx.wear.compose.navigation.composable
import androidx.wear.compose.navigation.rememberSwipeDismissableNavController
import cloud.newbold.fractalremote.wear.link.LinkView
import cloud.newbold.fractalremote.wear.model.WatchCommand
import cloud.newbold.fractalremote.wear.model.WatchPage
import cloud.newbold.fractalremote.wear.model.WatchState
import cloud.newbold.fractalremote.wear.model.Words
import cloud.newbold.fractalremote.wear.model.watchPageOnShow
import cloud.newbold.fractalremote.wear.model.watchTunerStopsOnHiding
import cloud.newbold.fractalremote.wear.model.watchTunerStopsOnLeaving

/*
 * THE WATCH APP'S SCREEN (FractalWatchApp.swift's RootView).
 *
 * UP TO FIVE PAGES, SWIPED UP AND DOWN (or turned with the crown or the
 * bezel): Scenes, Pedals, Presets, Tempo, Tuner. THE ONES SHOWN, IN THE ORDER
 * CHOSEN ON THE PHONE (Settings, Watch pages), which the phone sends in the
 * picture (WatchState.shown), and all five in the usual order when it sends
 * nothing. A hidden page is not drawn, so it cannot be swiped to. It opens on
 * the first shown.
 *
 * `swiped` is the page the wearer has swiped to, by name, and null until they
 * have: until then the first shown page is the one on show, so a new order
 * sent while the app is open never moves the page under the thumb, and a page
 * hidden while the watch is on it puts it back on the first shown page
 * (watchPageOnShow).
 *
 * The tuner is never started by being swiped to; leaving its page turns it
 * off unless the phone says it stays on (watchTunerStopsOnLeaving), and its
 * page hidden on the phone turns it off whatever the phone says
 * (watchTunerStopsOnHiding).
 *
 * A held pedal's channels, or its quick edit, open OVER the pages as screens
 * of their own, so a swipe from the left edge closes them, as on every Wear
 * OS app; on the pages themselves that swipe leaves the app, as the system
 * does by itself.
 *
 * While the phone is out of reach for a moment the pages stay, dimmed and
 * taking no taps, with "Reconnecting…" over them; gone longer, the waiting
 * page (LinkView, the link's word). And over everything, taking no touch, the
 * light on the edge of the screen for the wrist metronome's beat.
 *
 * Everything here is drawn from `view` and sends through `send`: the tests
 * draw it with any picture they like.
 */
@Composable
fun Screens(
    view: LinkView,
    send: (WatchCommand) -> Unit,
    openOnPhone: () -> Unit,
    startPage: WatchPage? = null,
    pick: Int? = null,
    beat: Int = 0,
    beatHeld: Boolean = false,
    resumes: Int = 0,
    clock: () -> Long = { System.currentTimeMillis() }
) {
    val round = LocalConfiguration.current.isScreenRound
    MaterialTheme {
        /* No clock at the top: the heading of every page sits there, as on the Apple Watch's pages. */
        AppScaffold(timeText = {}, containerColor = Color.Black) {
            HoldTime {
                Box(Modifier.fillMaxSize()) {
                    val picture = view.picture
                    if (view.pagesUp && picture != null) {
                        Box(Modifier.fillMaxSize().alpha(if (view.reachable) 1f else 0.55f)) {
                            /* "Reconnecting…" takes the headings' band: they are not drawn under it. */
                            CompositionLocalProvider(LocalHeadingHidden provides view.reconnecting) {
                                Pages(picture, view.reachable, send, startPage, pick, resumes, clock)
                            }
                        }
                        if (view.reconnecting) Reconnecting(Modifier.align(Alignment.TopCenter))
                    } else {
                        WaitingPage(view.waiting, view.opening, openOnPhone)
                    }
                    EdgeLight(beat = beat, round = round, held = beatHeld)
                }
            }
        }
    }
}

/** The word over the pages while the phone is out of reach for a moment. */
@Composable
private fun Reconnecting(modifier: Modifier) {
    val room = room()
    Text(
        text = Words.RECONNECTING,
        modifier = modifier
            .padding(top = (room.inset - 20.dp).coerceAtLeast(6.dp))
            .background(Color(0xFF2C2C2E), CircleShape)
            .padding(horizontal = 8.dp, vertical = 2.dp),
        color = Color.White,
        fontSize = SMALLEST_TEXT
    )
}

private const val HOME = "home"
private const val CHANNELS = "channels"
private const val QUICK = "quick"

@Composable
private fun Pages(
    state: WatchState,
    reachable: Boolean,
    send: (WatchCommand) -> Unit,
    startPage: WatchPage?,
    pick: Int?,
    resumes: Int,
    clock: () -> Long
) {
    val nav = rememberSwipeDismissableNavController()
    val latest by rememberUpdatedState(state)
    val viewForTaps = LocalView.current
    /* A channel picked shows its letter at once on the pedal, over the pages and on them alike. */
    val channels = remember { Pending<Int, String>(clock) }

    fun offered(id: Int) = latest.pedals.firstOrNull { it.id == id && it.canPickChannel }

    fun open(id: Int) {
        if (offered(id) == null) return
        nav.navigate(if (latest.quickEdit == true) "$QUICK/$id" else "$CHANNELS/$id")
    }

    fun choose(id: Int, name: String) {
        viewForTaps.tapFelt()
        val stamp = channels.hold(id, name)
        send(WatchCommand.Channel(id, name))
        viewForTaps.postDelayed({ channels.release(id, stamp) }, WATCH_PENDING_MS)
        nav.popBackStack()
    }

    /* The demo held open on a pedal, for the emulator's picture of it. */
    LaunchedEffect(pick) { if (pick != null) open(pick) }

    SwipeDismissableNavHost(navController = nav, startDestination = HOME) {
        composable(HOME) {
            Home(state, reachable, send, startPage, channels, ::open, clock)
        }
        composable("$CHANNELS/{id}") { entry ->
            val id = entry.arguments?.getString("id")?.toIntOrNull()
            val pedal = id?.let { offered(it) }
            Closes(pedal == null, state.preset.number) { nav.popBackStack() }
            if (pedal != null) ChannelsScreen(pedal, channels.get(pedal.id) ?: pedal.channel, reachable) { choose(pedal.id, it) }
        }
        composable("$QUICK/{id}") { entry ->
            val id = entry.arguments?.getString("id")?.toIntOrNull()
            val pedal = id?.let { offered(it) }
            Closes(pedal == null || state.quickEdit != true, state.preset.number) { nav.popBackStack() }
            if (pedal != null) {
                QuickScreen(
                    pedal = pedal,
                    lit = channels.get(pedal.id) ?: pedal.channel,
                    quick = cloud.newbold.fractalremote.wear.model.watchQuickFor(state.quick, pedal.id),
                    reachable = reachable,
                    send = send,
                    pick = { choose(pedal.id, it) },
                    resumes = resumes,
                    clock = clock
                )
            }
        }
    }
}

/*
 * A screen over the pages closes itself when what it is for has gone from the
 * picture (the pedal, its channels, quick edit no longer offered), or another
 * preset is loaded: its block of the same number is not the one that was
 * held.
 */
@Composable
private fun Closes(gone: Boolean, preset: Int, close: () -> Unit) {
    val opened = remember { preset }
    val latestClose by rememberUpdatedState(close)
    LaunchedEffect(gone, preset) {
        if (gone || preset != opened) latestClose()
    }
}

@Composable
private fun Home(
    state: WatchState,
    reachable: Boolean,
    send: (WatchCommand) -> Unit,
    startPage: WatchPage?,
    channels: Pending<Int, String>,
    open: (Int) -> Unit,
    clock: () -> Long
) {
    val shown = state.shown
    var swiped by remember { mutableStateOf(startPage) }
    val onShow = watchPageOnShow(swiped, shown)
    val pager = rememberPagerState(initialPage = shown.indexOf(onShow).coerceAtLeast(0)) { shown.size }
    val latest by rememberUpdatedState(state)
    val latestShown by rememberUpdatedState(shown)
    /* While the app itself moves the pager (below), the page it lands on is not a swipe. */
    var moving by remember { mutableStateOf(false) }

    /* The pages shown changed under the watch: a tuner whose page has just gone is turned off, and the pager is put on the page that is on show. */
    var was by remember { mutableStateOf(shown) }
    LaunchedEffect(shown) {
        if (watchTunerStopsOnHiding(was, shown, latest.tuner.on)) send(WatchCommand.Tuner(false))
        was = shown
        if (swiped != null && swiped !in shown) swiped = null
        val at = shown.indexOf(watchPageOnShow(swiped, shown))
        if (at >= 0 && pager.currentPage != at) {
            moving = true
            pager.scrollToPage(at)
            moving = false
        }
    }
    /* A swipe: that page is the one on show from now; and a swipe away from the tuner turns it off, unless the phone says it stays. */
    LaunchedEffect(pager) {
        var before: WatchPage? = null
        snapshotFlow { pager.settledPage }.collect { index ->
            val now = latestShown.getOrNull(index) ?: return@collect
            if (before == WatchPage.TUNER && now != WatchPage.TUNER &&
                watchTunerStopsOnLeaving(latest.tuner.on, latest.tunerStays)
            ) send(WatchCommand.Tuner(false))
            if (before != null && !moving) swiped = now
            before = now
        }
    }

    VerticalPagerScaffold(pagerState = pager) {
        VerticalPager(state = pager, key = { shown.getOrNull(it)?.key ?: it }) { index ->
            when (shown.getOrNull(index)) {
                WatchPage.SCENES -> ScenesPage(state, send, reachable, clock)
                WatchPage.PEDALS -> PedalsPage(state, send, reachable, channels, open, clock)
                WatchPage.PRESETS -> PresetsPage(state, send, reachable)
                WatchPage.TEMPO -> TempoPage(state, send, reachable)
                WatchPage.TUNER -> TunerPage(state, send, reachable, showing = pager.currentPage == index)
                null -> Unit
            }
        }
    }
}

package cloud.newbold.fractalremote.wear

import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.collectAsState
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import cloud.newbold.fractalremote.wear.link.DataLayerLink
import cloud.newbold.fractalremote.wear.link.DemoLink
import cloud.newbold.fractalremote.wear.link.Link
import cloud.newbold.fractalremote.wear.link.RemotePhoneStore
import cloud.newbold.fractalremote.wear.metronome.WristMetronome
import cloud.newbold.fractalremote.wear.ui.Launch
import cloud.newbold.fractalremote.wear.ui.Screens
import kotlinx.coroutines.launch

/*
 * THE WATCH APP: one screen, the pages, and the link to the phone under them.
 *
 * The link is the phone's (DataLayerLink, over Google's watch link), or the
 * demo's when the app was started with the demo's switches (Launch), which
 * only the screenshots and the emulator's pictures for Google Play pass.
 *
 * WHILE THE APP IS IN FRONT (resumed): the link knows it is on the screen
 * (the check-in runs only then), it looks for the phone again each time it
 * comes back, and the wrist metronome follows the phone's word. Gone to the
 * watch face, the metronome stops: Wear OS gives an app nothing to tap a beat
 * on from behind the watch face.
 *
 * THE SCREEN IS KEPT ON WHILE THE WRIST METRONOME TAPS, and only then (and
 * for the tuner, while it is on and its page is showing, TunerPage): a
 * metronome that stops at the screen's timeout is no metronome. That is the
 * one cost to the battery, and it ends when the metronome does.
 */
class MainActivity : ComponentActivity() {
    private lateinit var link: Link
    private lateinit var metronome: WristMetronome
    private var beat by mutableIntStateOf(0)
    private var resumes by mutableIntStateOf(0)

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        val launch = Launch.from(intent?.extras)
        link = if (launch.demo) DemoLink(launch.flags) else DataLayerLink(this, RemotePhoneStore(this))
        metronome = WristMetronome.forAndroid(this)
        metronome.onBeat = { beat += 1 }
        link.start()

        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.RESUMED) {
                try {
                    link.view.collect { view ->
                        metronome.follow(view.picture?.metronome)
                        keepOn(metronome.running)
                    }
                } finally {
                    metronome.stop()
                    keepOn(false)
                }
            }
        }

        setContent {
            val view by link.view.collectAsState()
            Screens(
                view = view,
                send = link::send,
                openOnPhone = link::openOnPhone,
                startPage = launch.page,
                pick = launch.pick,
                beat = beat,
                beatHeld = launch.beatDemo,
                resumes = resumes
            )
        }
    }

    override fun onResume() {
        super.onResume()
        resumes += 1
        link.onScreen(true)
        link.woke()
    }

    override fun onPause() {
        link.onScreen(false)
        super.onPause()
    }

    override fun onDestroy() {
        link.stop()
        super.onDestroy()
    }

    private fun keepOn(on: Boolean) {
        if (on) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }
}

package cloud.newbold.fractalremote.wear.link

import cloud.newbold.fractalremote.wear.model.WatchCommand
import cloud.newbold.fractalremote.wear.model.WatchState
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/*
 * THE DEMO: a link with no phone behind it. Every request is answered on the
 * watch, the way the phone would answer it (WatchState.answering, the Apple
 * Watch's own demo), so the pages can be tried, screenshot by CI and shown to
 * Play's reviewers with no phone and no unit in reach.
 *
 * The flags are the Apple Watch's launch flags (-demo, -tunerDemo, ...), here
 * the intent extras MainActivity reads. `phone` other than FOUND draws the
 * waiting page for that case, so each of its sentences can be screenshot too.
 */
data class DemoFlags(
    val tuner: Boolean = false,
    val boost: Boolean = false,
    val am4: Boolean = false,
    val quick: Boolean = false,
    val phone: PhoneSide = PhoneSide.FOUND
)

class DemoLink(flags: DemoFlags = DemoFlags()) : Link {
    private val shown = MutableStateFlow(demoView(flags))
    override val view: StateFlow<LinkView> = shown.asStateFlow()

    override fun start() = Unit
    override fun stop() = Unit
    override fun onScreen(on: Boolean) = Unit
    override fun woke() = Unit

    override fun send(command: WatchCommand) {
        val now = shown.value
        if (!now.reachable) return
        shown.value = now.copy(picture = now.picture?.answering(command))
    }

    /* There is no phone to open Play on: the button says it was done, so the screen shows what follows a tap. */
    override fun openOnPhone() {
        shown.value = shown.value.copy(opening = Opening.OPENED)
    }

    companion object {
        /** The demo's picture for these flags: the Apple Watch's sample, changed as its launch flags change it. */
        fun picture(flags: DemoFlags): WatchState {
            var sample = WatchState.sample
            if (flags.tuner) sample = sample.answering(WatchCommand.Tuner(on = true))
            if (flags.boost) sample = sample.boostDemo
            if (flags.am4) sample = sample.am4Demo
            if (flags.quick) sample = sample.quickDemo
            return sample
        }

        fun demoView(flags: DemoFlags): LinkView {
            val found = flags.phone == PhoneSide.FOUND
            return LinkView(
                picture = if (found) picture(flags) else null,
                reachable = found,
                away = !found,
                phone = flags.phone,
                demo = true
            )
        }
    }
}

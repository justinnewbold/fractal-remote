package cloud.newbold.fractalremote.wear.ui

import android.os.Bundle
import cloud.newbold.fractalremote.wear.link.DemoFlags
import cloud.newbold.fractalremote.wear.link.PhoneSide
import cloud.newbold.fractalremote.wear.model.WatchPage

/*
 * HOW THE APP WAS STARTED: the demo's switches, which the screenshots and the
 * emulator's pictures for Google Play pass, and nothing else ever does.
 *
 *   adb shell am start -n cloud.newbold.fractalremote/cloud.newbold.fractalremote.wear.MainActivity \
 *     --ez demo true --es page tuner --ez tunerDemo true
 *
 * The same names as the Apple Watch's launch arguments (PhoneLink.swift,
 * Launch), so one list of pictures asks both watches for the same screens.
 * `page` takes a page's name ("tuner") or the number the Apple Watch's
 * pictures have always called it by ("3": WatchPage.numbered). `pick` is a
 * pedal's id, held open as if the wearer had held it. `phone` (looking, none,
 * no_app, iphone) draws the waiting page for that case instead of the pages.
 *
 * Read from the launch only: none of it is kept, and an ordinary start (from
 * the watch's list of apps) has none of it, so it is the real link.
 */
data class Launch(
    val demo: Boolean = false,
    val page: WatchPage? = null,
    val flags: DemoFlags = DemoFlags(),
    val beatDemo: Boolean = false,
    val pick: Int? = null
) {
    companion object {
        /** A page by its name or by its number; null for anything else. */
        fun pageNamed(word: String?): WatchPage? {
            if (word.isNullOrEmpty()) return null
            return WatchPage.named(word) ?: word.toIntOrNull()?.let { WatchPage.numbered(it) }
        }

        /** The phone the demo pretends to have found, by its name in any case; the usual one for anything else. */
        fun phoneNamed(word: String?): PhoneSide =
            PhoneSide.entries.firstOrNull { it.name.equals(word, ignoreCase = true) } ?: PhoneSide.FOUND

        /** Read from the launch's extras, as `am start` passes them (a page as text or a number, true or false as such). */
        @Suppress("DEPRECATION")
        fun from(extras: Bundle?): Launch {
            if (extras == null) return Launch()
            fun flag(name: String) = extras.getBoolean(name, false)
            return Launch(
                demo = flag("demo"),
                page = pageNamed(extras.get("page")?.toString()),
                flags = DemoFlags(
                    tuner = flag("tunerDemo"),
                    boost = flag("boostDemo"),
                    am4 = flag("am4Demo"),
                    quick = flag("quickDemo"),
                    phone = phoneNamed(extras.getString("phone"))
                ),
                beatDemo = flag("beatDemo"),
                pick = extras.get("pick")?.toString()?.toIntOrNull()
            )
        }
    }
}

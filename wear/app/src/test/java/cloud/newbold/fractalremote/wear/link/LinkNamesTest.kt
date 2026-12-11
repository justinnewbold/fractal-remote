package cloud.newbold.fractalremote.wear.link

import cloud.newbold.fractalremote.wear.model.Fixtures
import cloud.newbold.fractalremote.wear.model.WatchCommand
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/*
 * THE NAMES AND CLOCKS, held to shared/wear-link.mjs from this side too
 * (test/wear-link.mjs holds them from the node side), and the demo.
 */
class LinkNamesTest {
    private val shared by lazy { Fixtures.text("shared/wear-link.mjs") }

    private fun sharedString(name: String): String =
        Regex("""export const $name = '([^']*)'""").find(shared)?.groupValues?.get(1) ?: error("no $name in shared/wear-link.mjs")

    private fun sharedNumber(name: String): Long =
        Regex("""export const $name = ([0-9_]+)""").find(shared)?.groupValues?.get(1)?.replace("_", "")?.toLong() ?: error("no $name in shared/wear-link.mjs")

    @Test fun everyNameIsSpeltAsTheSharedFileSpellsIt() {
        assertEquals(sharedString("WEAR_CAPABILITY_PHONE"), WEAR_CAPABILITY_PHONE)
        assertEquals(sharedString("WEAR_PATH_PREFIX"), WEAR_PATH_PREFIX)
        assertEquals(sharedString("WEAR_PATH_STATE"), WEAR_PATH_STATE)
        assertEquals(sharedString("WEAR_PATH_PICTURE"), WEAR_PATH_PICTURE)
        assertEquals(sharedString("WEAR_PATH_CMD"), WEAR_PATH_CMD)
        assertEquals(sharedString("WEAR_PICTURE_KEY"), WEAR_PICTURE_KEY)
        assertEquals(sharedString("WEAR_PICTURE_AT_KEY"), WEAR_PICTURE_AT_KEY)
        assertEquals(sharedNumber("WEAR_RETRY_MS"), WEAR_RETRY_MS)
        assertEquals(sharedNumber("WEAR_AWAY_MS"), WEAR_AWAY_MS)
        for (p in listOf(WEAR_PATH_STATE, WEAR_PATH_PICTURE, WEAR_PATH_CMD)) assertTrue(p.startsWith(WEAR_PATH_PREFIX))
    }

    @Test fun theWatchAdvertisesItsOwnCapabilityAndTheManifestListensUnderThePrefix() {
        val xml = Fixtures.text("wear/app/src/main/res/values/wear.xml")
        assertTrue(xml.contains("<item>${sharedString("WEAR_CAPABILITY_WATCH")}</item>"))
        assertFalse(xml.contains(WEAR_CAPABILITY_PHONE))
        assertTrue(Fixtures.text("wear/app/src/main/res/raw/keep_wear.xml").contains("""tools:keep="@array/android_wear_capabilities""""))
        val manifest = Fixtures.text("wear/app/src/main/AndroidManifest.xml")
        assertTrue(manifest.contains("""android:name=".link.PhoneListener""""))
        assertTrue(manifest.contains("""android:pathPrefix="$WEAR_PATH_PREFIX""""))
        assertTrue(manifest.contains("com.google.android.gms.wearable.MESSAGE_RECEIVED"))
    }

    @Test fun theDemoAnswersAsThePhoneWouldAndShowsEachWaitingPage() {
        val demo = DemoLink()
        assertTrue(demo.view.value.pagesUp)
        assertTrue(demo.view.value.demo)
        demo.send(WatchCommand.Scene(4))
        assertEquals(4, demo.view.value.picture!!.scene)
        demo.send(WatchCommand.Scene(99))
        assertEquals("a scene that is not there is not taken", 4, demo.view.value.picture!!.scene)

        assertTrue(DemoLink(DemoFlags(tuner = true)).view.value.picture!!.tuner.on)
        assertEquals(4, DemoLink(DemoFlags(am4 = true)).view.value.picture!!.scenes.size)
        assertEquals(true, DemoLink(DemoFlags(quick = true)).view.value.picture!!.quickEdit)

        assertEquals(Waiting.GET_PHONE_APP, DemoLink(DemoFlags(phone = PhoneSide.NO_APP)).view.value.waiting)
        assertEquals(Waiting.NEEDS_ANDROID, DemoLink(DemoFlags(phone = PhoneSide.IPHONE)).view.value.waiting)
        val none = DemoLink(DemoFlags(phone = PhoneSide.NONE))
        assertFalse(none.view.value.pagesUp)
        assertEquals(Waiting.OPEN_ON_PHONE, none.view.value.waiting)
    }
}

package cloud.newbold.fractalremote.wear.model

import cloud.newbold.fractalremote.wear.BuildConfig
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/*
 * THE CODE PLAY GOES BY IS THE RULE'S, worked out here on its own and held to
 * what the build really made (app/build.gradle.kts works it out from
 * wear/version.json). A slip in the build's sum is a code that collides with
 * the phone's, or goes backwards, and Play says so only after an upload.
 */
class VersionTest {
    @Test fun theVersionCodeIsTheRulesAndNothingElse() {
        val v = Fixtures.json("wear/version.json").jsonObject
        assertEquals(v.getValue("version").jsonPrimitive.content, BuildConfig.VERSION_NAME)
        assertEquals(v["rebuild"]?.jsonPrimitive?.int ?: 0, BuildConfig.WEAR_REBUILD)
        /* Worked out from what the build says it made, so a sum that drops a place fails at any version. */
        val name = BuildConfig.VERSION_NAME
        val rebuild = BuildConfig.WEAR_REBUILD
        val toml = Fixtures.text("wear/gradle/libs.versions.toml")
        val target = Regex("""(?m)^targetSdk = "(\d+)"""").find(toml)!!.groupValues[1].toInt()
        val (major, minor, patch) = name.split('.').map { it.toInt() }
        val code = target * 10_000_000L + major * 100_000L + minor * 1_000L + patch * 10L + rebuild
        assertEquals(code, BuildConfig.VERSION_CODE.toLong())
        assertEquals("cloud.newbold.fractalremote", BuildConfig.APPLICATION_ID)
        /* Far above any phone code (Expo's counter: 2.0.0 was 17), and under Play's ceiling. */
        assertTrue(BuildConfig.VERSION_CODE > 300_000_000)
        assertTrue(BuildConfig.VERSION_CODE < 2_100_000_000)
    }

    @Test fun theWatchIsThePhonesOwnPackage() {
        val app = Fixtures.json("mobile/app.json").jsonObject
        val pkg = app.getValue("expo").jsonObject.getValue("android").jsonObject.getValue("package").jsonPrimitive.content
        assertEquals("the Data Layer only lets two apps of one package talk", pkg, BuildConfig.APPLICATION_ID)
    }
}

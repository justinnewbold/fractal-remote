import groovy.json.JsonSlurper

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.roborazzi)
}

/*
 * THE WATCH'S VERSION, from wear/version.json and nowhere else.
 *
 * `version` is what Play shows for the watch, three numbers, starting at the
 * phone's store version it ships with (3.0.0) and moving one step in its last
 * place for each watch release: the house rule, 0 to 99 in the last place,
 * never a leading nought. `rebuild` (0 to 9, nought when left out) is for a
 * bundle that has to be sent again with nothing changed in it, since Play
 * never takes the same code twice.
 *
 * The code Play goes by is worked out from it, never typed in:
 *
 *   targetSdk x 10,000,000 + major x 100,000 + minor x 1,000 + patch x 10 + rebuild
 *
 * so 3.0.0 on targetSdk 35 is 350,300,000. Google asks for a watch's code to
 * be unique across the phone's and the watch's bundles of one listing, and
 * suggests the target first: the phone's codes come from Expo's counter and
 * are small (2.0.0 was 17), so the two can never meet, and a watch moved to a
 * newer target is always a higher code than any before it. The largest it can
 * be (targetSdk 99, 99.99.99, rebuild 9) is still under Play's ceiling of
 * 2,100,000,000. A version that does not fit the rule stops the build here, in
 * words, rather than making a code that collides or goes backwards.
 */
val wearVersionFile = rootProject.file("version.json")

data class WearVersion(val name: String, val rebuild: Int, val code: Int)

fun wearVersion(targetSdk: Int): WearVersion {
    @Suppress("UNCHECKED_CAST")
    val json = JsonSlurper().parse(wearVersionFile) as Map<String, Any?>
    val name = json["version"] as? String
        ?: throw GradleException("wear/version.json has no \"version\" (three numbers, such as \"3.0.0\").")
    val parts = Regex("""^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$""").matchEntire(name)
        ?: throw GradleException("wear/version.json's version \"$name\" is not three numbers with no leading nought, such as \"3.0.0\".")
    val (major, minor, patch) = parts.destructured.toList().map { it.toInt() }
    if (major > 99 || minor > 99 || patch > 99) {
        throw GradleException("wear/version.json's version \"$name\" has a place past 99, which the watch's code has no room for.")
    }
    val rebuild = when (val r = json["rebuild"]) {
        null -> 0
        is Number -> r.toInt().takeIf { it.toDouble() == r.toDouble() && it in 0..9 }
            ?: throw GradleException("wear/version.json's rebuild is $r; it is a whole number from 0 to 9.")
        else -> throw GradleException("wear/version.json's rebuild is \"$r\"; it is a whole number from 0 to 9.")
    }
    val code = targetSdk.toLong() * 10_000_000L + major * 100_000L + minor * 1_000L + patch * 10L + rebuild
    if (code > 2_100_000_000L) throw GradleException("The watch's version code $code is past Play's ceiling of 2,100,000,000.")
    return WearVersion(name, rebuild, code.toInt())
}

/*
 * THE KEY A RELEASE IS SIGNED WITH.
 *
 * The watch has to be signed with the phone app's own upload key: the Data
 * Layer only lets two apps talk when their package and their signature are
 * the same, and Play only takes a watch bundle into the phone's listing when
 * it is signed with the listing's upload key. wear.yml writes that key to a
 * file and hands it over in four environment variables.
 *
 * With none of them set (a pull request, a fork, a build on somebody's own
 * computer) a release is signed with Android's own debug key instead. That
 * builds and checks everything a real release does, and it can never be sent
 * anywhere: Play refuses a bundle signed with a debug key. Some set and some
 * not is a mistake, never a fallback, so it stops the build and says which.
 */
val signingNames = listOf("WEAR_KEYSTORE", "WEAR_KEYSTORE_PASSWORD", "WEAR_KEY_ALIAS", "WEAR_KEY_PASSWORD")
val signingEnv = signingNames.associateWith { System.getenv(it)?.takeIf { v -> v.isNotEmpty() } }
val signedForReal = signingEnv.values.all { it != null }
if (!signedForReal && signingEnv.values.any { it != null }) {
    val missing = signingNames.filter { signingEnv[it] == null }
    throw GradleException("The watch's signing key is only half given: ${missing.joinToString()} not set. Set all four, or none to sign with the throwaway debug key.")
}
if (signedForReal && !file(signingEnv.getValue("WEAR_KEYSTORE")!!).isFile) {
    throw GradleException("WEAR_KEYSTORE says the key is at ${signingEnv["WEAR_KEYSTORE"]}, and there is no file there.")
}

android {
    namespace = "cloud.newbold.fractalremote.wear"
    compileSdk = libs.versions.compileSdk.get().toInt()
    buildToolsVersion = libs.versions.buildTools.get()

    defaultConfig {
        /* The phone app's own package (mobile/app.json, expo.android.package): see THE KEY, above, for why it has to be. */
        applicationId = "cloud.newbold.fractalremote"
        minSdk = libs.versions.minSdk.get().toInt()
        targetSdk = libs.versions.targetSdk.get().toInt()
        val v = wearVersion(targetSdk!!)
        versionCode = v.code
        versionName = v.name
        buildConfigField("int", "WEAR_REBUILD", v.rebuild.toString())
    }

    signingConfigs {
        if (signedForReal) {
            create("upload") {
                storeFile = file(signingEnv.getValue("WEAR_KEYSTORE")!!)
                storePassword = signingEnv["WEAR_KEYSTORE_PASSWORD"]
                keyAlias = signingEnv["WEAR_KEY_ALIAS"]
                keyPassword = signingEnv["WEAR_KEY_PASSWORD"]
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.getByName(if (signedForReal) "upload" else "debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }

    buildFeatures {
        compose = true
        /* BuildConfig carries the version code, so a test can hold the rule above to what the build really made. */
        buildConfig = true
    }

    testOptions {
        unitTests {
            isIncludeAndroidResources = true
            all {
                /* The tests read the phone's own fixtures where they live (mobile/watch-ci/Tests/WatchModelTests), never a copy. */
                it.systemProperty("fractal.repo", rootProject.projectDir.parentFile.absolutePath)
                it.systemProperty("fractal.wear", rootProject.projectDir.absolutePath)
            }
        }
    }
}

dependencies {
    implementation(libs.wear.compose.material3)
    implementation(libs.wear.compose.foundation)
    implementation(libs.wear.compose.navigation)
    implementation(libs.wear.tooling.preview)
    implementation(libs.activity.compose)
    implementation(libs.core.splashscreen)
    implementation(libs.play.services.wearable)
    implementation(libs.wear.phone.interactions)
    implementation(libs.wear.remote.interactions)
    implementation(libs.kotlinx.serialization.json)
    debugImplementation(libs.wear.compose.ui.tooling)
    debugImplementation(libs.compose.ui.test.manifest)

    testImplementation(libs.junit)
    testImplementation(libs.robolectric)
    testImplementation(libs.androidx.test.core)
    testImplementation(libs.compose.ui.test.junit4)
    testImplementation(libs.roborazzi)
    testImplementation(libs.roborazzi.compose)
    testImplementation(libs.roborazzi.rule)
}

package cloud.newbold.fractalremote.wear.model

import java.io.File
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonObject

/*
 * THE PHONE'S OWN FIXTURES, read where they live. state.json, pages.json and
 * commands.json are written by the phone's code (shared/watch-link.mjs, by
 * test/run.mjs, test/watch-pages.mjs and test/wear-link.mjs), and the Apple
 * Watch's Swift tests read the very same files. Never a copy here: a copy is
 * a second truth that goes stale, and the point is that the phone, the Apple
 * Watch and this watch are held to ONE picture.
 *
 * The build hands the repository's place in (app/build.gradle.kts,
 * fractal.repo); run another way, the folder above wear/ is found from here.
 */
object Fixtures {
    val repo: File by lazy {
        System.getProperty("fractal.repo")?.let { File(it) }
            ?: generateSequence(File("").absoluteFile) { it.parentFile }.first { File(it, "wear/version.json").isFile }
    }

    fun file(path: String): File = File(repo, path).also { check(it.isFile) { "no file at $it" } }
    fun text(path: String): String = file(path).readText()
    fun json(path: String): JsonElement = Json.parseToJsonElement(text(path))

    private const val AT = "mobile/watch-ci/Tests/WatchModelTests"
    val stateText: String get() = text("$AT/state.json")
    val pages: JsonObject get() = json("$AT/pages.json").jsonObject
    val commands: JsonObject get() = json("$AT/commands.json").jsonObject
    /** pages.json's picture as text, as a phone would send it: it carries every optional field. */
    val pagesStateText: String get() = pages.getValue("state").toString()
}

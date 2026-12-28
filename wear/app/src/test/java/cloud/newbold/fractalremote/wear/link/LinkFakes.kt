package cloud.newbold.fractalremote.wear.link

import cloud.newbold.fractalremote.wear.model.Fixtures
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject

/*
 * A PRETEND PHONE AND A PRETEND CLOCK, so every rule of LinkCore runs on the
 * JVM in a few milliseconds: what a look finds, whether a request is
 * answered, and time moved by hand.
 */

/** A clock moved only by `advance`, running what falls due in order, as the main thread would. */
class FakeTicker : Ticker {
    var time = 0L
    private class Job(val at: Long, val seq: Int, val run: () -> Unit, var cancelled: Boolean = false)
    private val jobs = mutableListOf<Job>()
    private var seq = 0

    override fun now() = time

    override fun after(ms: Long, run: () -> Unit): Cancel {
        val job = Job(time + ms, seq++, run)
        jobs += job
        return { job.cancelled = true }
    }

    fun advance(ms: Long) {
        val until = time + ms
        while (true) {
            val next = jobs.filter { !it.cancelled && it.at <= until }.minWithOrNull(compareBy({ it.at }, { it.seq })) ?: break
            jobs.remove(next)
            time = next.at
            next.run()
        }
        time = until
    }

    val pending: Int get() = jobs.count { !it.cancelled }
}

class FakeTransport : Transport {
    /** What the next look finds. */
    var look = PhoneLook(app = emptyList(), anyPhone = false)
    /** Whether a request is answered; asked at each request. */
    var answers: (String) -> Boolean = { true }
    /** Whether Play is open on the phone: what an answered request says (WEAR_REPLY_LISTENING, or nothing). */
    var listening = true
    /** A request Google says nothing of at all, neither answered nor failed, until `answerHeld`. */
    var hangs: (String) -> Boolean = { false }
    /** Hold look answers until `answerLooks` (to see that two looks are never out at once). */
    var holdLooks = false
    var keptPicture: String? = null
    var holdKept = false

    val requests = mutableListOf<Pair<String, String>>()
    var looks = 0
    var events: TransportEvents? = null
    var quieted = false
    private val heldLooks = mutableListOf<(PhoneLook) -> Unit>()
    private var heldKept: ((String?) -> Unit)? = null
    private val hung = mutableListOf<(ByteArray?) -> Unit>()

    val sent: List<String> get() = requests.map { it.second }

    override fun look(done: (PhoneLook) -> Unit) {
        looks++
        if (holdLooks) heldLooks += done else done(look)
    }

    fun answerLooks() {
        val now = heldLooks.toList()
        heldLooks.clear()
        now.forEach { it(look) }
    }

    val looksOut: Int get() = heldLooks.size

    override fun request(nodeId: String, path: String, body: ByteArray, done: (ByteArray?) -> Unit) {
        check(path == WEAR_PATH_CMD) { "a command went to $path" }
        val json = String(body, Charsets.UTF_8)
        requests += nodeId to json
        if (hangs(json)) {
            hung += done
            return
        }
        done(if (!answers(json)) null else if (listening) byteArrayOf(WEAR_REPLY_LISTENING) else ByteArray(0))
    }

    fun answerHeld(reply: ByteArray?) {
        val now = hung.toList()
        hung.clear()
        now.forEach { it(reply) }
    }

    override fun kept(done: (String?) -> Unit) {
        if (holdKept) heldKept = done else done(keptPicture)
    }

    fun answerKept() {
        heldKept?.invoke(keptPicture)
        heldKept = null
    }

    override fun listen(events: TransportEvents) {
        this.events = events
        quieted = false
    }

    override fun quiet() {
        events = null
        quieted = true
    }
}

class FakeStore(var phone: PairedPhone = PairedPhone.ANDROID, var opens: Boolean = true) : PhoneStore {
    var asked = 0
    override fun paired() = phone
    override fun openListing(done: (Boolean) -> Unit) {
        asked++
        done(opens)
    }
}

val PHONE = PhoneNode("phone-1", nearby = true)
val WITH_APP = PhoneLook(app = listOf(PHONE), anyPhone = true)
val NO_APP = PhoneLook(app = emptyList(), anyPhone = true)
val NOTHING = PhoneLook(app = emptyList(), anyPhone = false)

/** The phone's own picture (pages.json's, every field in it), with its `at` and `linked` set as a test needs. */
fun picture(at: Double, linked: Boolean = true, scene: Int? = null): String {
    val base = Fixtures.pages.getValue("state").jsonObject
    val changed = base.toMutableMap()
    changed["at"] = JsonPrimitive(at)
    changed["linked"] = JsonPrimitive(linked)
    if (scene != null) changed["scene"] = JsonPrimitive(scene)
    return JsonObject(changed).toString()
}

package cloud.newbold.fractalremote.wear.link

import android.content.Context
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import com.google.android.gms.wearable.CapabilityClient
import com.google.android.gms.wearable.DataClient
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataItem
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.MessageClient
import com.google.android.gms.wearable.Wearable

/*
 * THE LINK OVER GOOGLE'S DATA LAYER: LinkCore's rules, Google's transport,
 * the main thread's clock. MainActivity makes one, starts it when it is
 * created and stops it when it is destroyed.
 */
class DataLayerLink(context: Context, store: PhoneStore = RemotePhoneStore(context)) :
    Link by LinkCore(GmsTransport(context.applicationContext), MainTicker(), store)

/* The main thread's clock: elapsedRealtime, which keeps going through sleep and never goes back. */
class MainTicker : Ticker {
    private val main = Handler(Looper.getMainLooper())
    override fun now(): Long = SystemClock.elapsedRealtime()
    override fun after(ms: Long, run: () -> Unit): Cancel {
        val r = Runnable(run)
        main.postDelayed(r, ms)
        return { main.removeCallbacks(r) }
    }
}

/*
 * GOOGLE'S DATA LAYER, as Transport. Every answer comes back on the main
 * thread (a Task's listener runs there unless told otherwise, and so do the
 * capability and data listeners), which is where LinkCore lives.
 *
 * Where Play services are missing or too old the clients still come, and
 * every Task they hand back fails: a look then says `failed`, a request
 * done(false), and the watch shows its waiting page. Nothing throws into
 * the screen; a call that throws at once is taken as a failure the same way.
 */
class GmsTransport(private val context: Context) : Transport {
    private val capabilities by lazy { Wearable.getCapabilityClient(context) }
    private val nodes by lazy { Wearable.getNodeClient(context) }
    private val messages by lazy { Wearable.getMessageClient(context) }
    private val data by lazy { Wearable.getDataClient(context) }

    /* The kept picture's address, on any phone: "*" stands for every node. Built from its parts, never written out whole. */
    private val pictureUri: Uri = Uri.Builder().scheme("wear").authority("*").path(WEAR_PATH_PICTURE).build()

    private var events: TransportEvents? = null

    private val capabilityListener = CapabilityClient.OnCapabilityChangedListener { events?.phonesChanged() }

    private val dataListener = DataClient.OnDataChangedListener { buffer ->
        try {
            for (event in buffer) {
                if (event.type != DataEvent.TYPE_CHANGED) continue
                val json = pictureOf(event.dataItem) ?: continue
                events?.picture(json, kept = true)
            }
        } finally {
            buffer.release()
        }
    }

    /* What PhoneListener hands over. This link's own, so a link let go of late never takes a newer one's away (quiet). */
    private val taker: (String) -> Unit = { json -> events?.picture(json, kept = false) }

    /*
     * AND THE LIVE PICTURE HEARD HERE AS WELL, while the app is open. Google
     * has two ways to hear a message: a service the system starts
     * (PhoneListener) and a listener an open app adds. The first asks the
     * watch to start something for each message, which a watch saving its
     * battery may not do: "It turns on the tuner on the phone, but it doesn't
     * show it on the watch at all" (Justin, 17 December 2026) was live
     * pictures that never came. The same picture heard both ways is drawn
     * twice, and looks like once.
     */
    private val messageListener = MessageClient.OnMessageReceivedListener { event ->
        if (event.path == WEAR_PATH_STATE) events?.picture(String(event.data, Charsets.UTF_8), kept = false)
    }

    private fun pictureOf(item: DataItem): String? {
        if (item.uri.path != WEAR_PATH_PICTURE) return null
        return DataMapItem.fromDataItem(item).dataMap.getString(WEAR_PICTURE_KEY)
    }

    override fun look(done: (PhoneLook) -> Unit) {
        try {
            capabilities.getCapability(WEAR_CAPABILITY_PHONE, CapabilityClient.FILTER_REACHABLE).addOnCompleteListener { cap ->
                val app = if (cap.isSuccessful) cap.result.nodes.map { PhoneNode(it.id, it.isNearby) } else emptyList()
                /* Any phone at all, the app or not: which tells "no phone near" from "a phone without Fractal Remote". */
                nodes.connectedNodes.addOnCompleteListener { all ->
                    val near = if (all.isSuccessful) all.result.map { PhoneNode(it.id, it.isNearby) } else emptyList()
                    done(PhoneLook(app = app, anyPhone = near.isNotEmpty(), failed = !cap.isSuccessful, near = near))
                }
            }
        } catch (_: RuntimeException) {
            done(PhoneLook(app = emptyList(), anyPhone = false, failed = true))
        }
    }

    override fun request(nodeId: String, path: String, body: ByteArray, done: (ByteArray?) -> Unit) {
        try {
            messages.sendRequest(nodeId, path, body).addOnCompleteListener {
                done(if (it.isSuccessful) it.result ?: ByteArray(0) else null)
            }
        } catch (_: RuntimeException) {
            done(null)
        }
    }

    override fun kept(done: (String?) -> Unit) {
        try {
            data.getDataItems(pictureUri).addOnCompleteListener { task ->
                if (!task.isSuccessful) return@addOnCompleteListener done(null)
                val buffer = task.result
                try {
                    /* Several phones may each have left one: the newest, by when its phone put it there. */
                    val newest = buffer.mapNotNull { item ->
                        val map = DataMapItem.fromDataItem(item).dataMap
                        map.getString(WEAR_PICTURE_KEY)?.let { it to map.getLong(WEAR_PICTURE_AT_KEY) }
                    }.maxByOrNull { it.second }
                    done(newest?.first)
                } finally {
                    buffer.release()
                }
            }
        } catch (_: RuntimeException) {
            done(null)
        }
    }

    override fun listen(events: TransportEvents) {
        this.events = events
        PhoneInbox.taker = taker
        try {
            messages.addListener(messageListener)
            capabilities.addListener(capabilityListener, WEAR_CAPABILITY_PHONE)
            data.addListener(dataListener, pictureUri, DataClient.FILTER_LITERAL)
        } catch (_: RuntimeException) {
            /* No Play services: no news, and every look says so. */
        }
    }

    override fun quiet() {
        events = null
        /* Android may destroy the last screen after it has made the next one: only this link's own is taken back. */
        if (PhoneInbox.taker === taker) PhoneInbox.taker = null
        try {
            messages.removeListener(messageListener)
            capabilities.removeListener(capabilityListener, WEAR_CAPABILITY_PHONE)
            data.removeListener(dataListener)
        } catch (_: RuntimeException) {
        }
    }
}

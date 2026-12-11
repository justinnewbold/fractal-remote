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
                    done(PhoneLook(app = app, anyPhone = all.isSuccessful && all.result.isNotEmpty(), failed = !cap.isSuccessful))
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
        PhoneInbox.taker = { json -> this.events?.picture(json, kept = false) }
        try {
            capabilities.addListener(capabilityListener, WEAR_CAPABILITY_PHONE)
            data.addListener(dataListener, pictureUri, DataClient.FILTER_LITERAL)
        } catch (_: RuntimeException) {
            /* No Play services: no news, and every look says so. */
        }
    }

    override fun quiet() {
        events = null
        PhoneInbox.taker = null
        try {
            capabilities.removeListener(capabilityListener, WEAR_CAPABILITY_PHONE)
            data.removeListener(dataListener)
        } catch (_: RuntimeException) {
        }
    }
}

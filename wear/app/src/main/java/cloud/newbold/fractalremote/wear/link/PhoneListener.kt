package cloud.newbold.fractalremote.wear.link

import android.os.Handler
import android.os.Looper
import com.google.android.gms.wearable.MessageEvent
import com.google.android.gms.wearable.WearableListenerService

/*
 * WHERE THE PHONE'S LIVE PICTURE ARRIVES. The system starts this service for
 * a message under WEAR_PATH_PREFIX (the manifest's pathPrefix) and hands it
 * here, on a thread of its own; the picture goes on to the link on the main
 * thread through PhoneInbox.
 *
 * With the watch app closed nobody takes it, and it is dropped at once: the
 * watch draws only while it is open, and the kept picture (the DataItem) is
 * read afresh when it opens. The check-in (every twenty seconds while the
 * watch app is on its screen, LinkCore) is what tells the phone the watch
 * app is open: a phone that sends live pictures only to a watch it has heard
 * from lately never wakes a closed watch app four times a second.
 */
class PhoneListener : WearableListenerService() {
    override fun onMessageReceived(event: MessageEvent) {
        if (event.path != WEAR_PATH_STATE) return
        PhoneInbox.deliver(String(event.data, Charsets.UTF_8))
    }
}

/* The hand-off between the service and the link: one taker at a time, the running link's, or nobody. */
object PhoneInbox {
    @Volatile
    var taker: ((String) -> Unit)? = null

    private val main by lazy { Handler(Looper.getMainLooper()) }

    fun deliver(json: String) {
        if (taker == null) return
        main.post { taker?.invoke(json) }
    }
}

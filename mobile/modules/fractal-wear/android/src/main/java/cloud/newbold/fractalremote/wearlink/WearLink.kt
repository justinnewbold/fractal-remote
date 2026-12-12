package cloud.newbold.fractalremote.wearlink

import android.annotation.SuppressLint
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.wearable.CapabilityClient
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable

/*
 * THE PHONE'S END OF THE WEAR OS WATCH LINK, for the app's whole life.
 *
 * One of these for the process, not one per module: the listener service
 * (WearListener) hands it the watch's commands whether or not the
 * JavaScript, and with it FractalWearModule, is running. When it is not (the
 * app shut, the service started by the watch in a fresh process), a command
 * is held for a moment, as the iPhone's module holds one, and handed over if
 * the app is opened in time.
 *
 * What it does, the Apple Watch's link on Google's Data Layer:
 *
 *   send(json, urgent)  the live picture as a message to /fractal/state, to
 *                       each watch heard from lately (WEAR_HEARD_MS); and,
 *                       when urgent, as the kept picture, a DataItem at
 *                       /fractal/picture ("state" the picture, "at" when),
 *                       at most every WEAR_PICTURE_EVERY_MS, the last always
 *                       written. Nothing at all while no watch with the app
 *                       is paired (or has just asked anything).
 *   paired()            a watch is paired with the app on it ("the watch's
 *                       capability", fractal_remote_watch, on any node,
 *                       reachable or not, as the iPhone's isPaired is paired
 *                       and installed, not "near"). Answered from what was
 *                       last found, so the JavaScript can ask it at once.
 *   received(node, json) a command from the watch.
 *
 * NOTHING THROWS INTO THE APP. A phone without Google Play services, or
 * without the Wear OS app (so no Data Layer), says no watch is paired and
 * sends nothing: the emulators the app is tried on have neither.
 *
 * It keeps the APPLICATION's context, never an activity's, which lives as
 * long as the process does: so lint's warning about a context in a static
 * field is switched off for it.
 */
@SuppressLint("StaticFieldLeak")
internal object WearLink {
  const val PATH_STATE = "/fractal/state"
  const val PATH_PICTURE = "/fractal/picture"
  const val PATH_CMD = "/fractal/cmd"
  const val PICTURE_KEY = "state"
  const val PICTURE_AT_KEY = "at"
  const val WATCH_CAPABILITY = "fractal_remote_watch"
  private const val TAG = "FractalWear"

  private val lock = Any()
  private val main = Handler(Looper.getMainLooper())
  private val held = Held()
  private val heard = Heard()
  private val kept = Kept()

  private var app: Context? = null
  @Volatile private var usable = false
  @Volatile private var watches: Set<String> = emptySet()
  private var owner: Any? = null
  private var listener: ((String, Double) -> Unit)? = null

  /* Started once for the process; a second start (the JavaScript reloaded for an update) changes nothing. */
  fun start(context: Context) {
    val ctx = synchronized(lock) {
      if (app != null) return
      context.applicationContext.also { app = it }
    }
    try {
      if (GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(ctx) != ConnectionResult.SUCCESS) {
        Log.i(TAG, "no Google Play services: no Wear OS watch")
        return
      }
      val capabilities = Wearable.getCapabilityClient(ctx)
      GoogleApiAvailability.getInstance()
        .checkApiAvailability(capabilities)
        .addOnSuccessListener {
          usable = true
          capabilities.addListener({ look(ctx) }, WATCH_CAPABILITY)
          look(ctx)
        }
        .addOnFailureListener { Log.i(TAG, "no Wear OS on this phone: ${it.message}") }
    } catch (e: Exception) {
      Log.w(TAG, "the Wear OS link could not start", e)
    }
  }

  /* Which watches have the app, paired near or not; asked at start and at every change Play services reports. */
  private fun look(ctx: Context) {
    try {
      Wearable.getCapabilityClient(ctx)
        .getCapability(WATCH_CAPABILITY, CapabilityClient.FILTER_ALL)
        .addOnSuccessListener { info -> watches = info.nodes.map { it.id }.toSet() }
        .addOnFailureListener { watches = emptySet() }
    } catch (e: Exception) {
      watches = emptySet()
    }
  }

  fun paired(): Boolean = usable && watches.isNotEmpty()

  /* Whether the JavaScript is listening for commands now: what the watch's request is answered with (WearListener). */
  fun listening(): Boolean = synchronized(lock) { listener != null }

  fun send(json: String, urgent: Boolean) {
    val ctx = app ?: return
    if (!usable) return
    val open = synchronized(lock) { heard.open(SystemClock.elapsedRealtime()) }
    /* A watch that has just asked is one with the app, even before Play services has said so. */
    if (watches.isEmpty() && open.isEmpty()) return
    val bytes = json.toByteArray(Charsets.UTF_8)
    try {
      val messages = Wearable.getMessageClient(ctx)
      /* Fire and forget: a watch gone out of reach since it last asked is not a fault on the phone. */
      for (node in open) messages.sendMessage(node, PATH_STATE, bytes)
    } catch (e: Exception) {
      Log.w(TAG, "a picture did not go to the watch", e)
    }
    if (!urgent) return
    val step = synchronized(lock) { kept.offer(json, SystemClock.elapsedRealtime()) }
    when (step) {
      is Kept.Step.Now -> keep(ctx, step.json)
      is Kept.Step.Later -> main.postDelayed({
        val due = synchronized(lock) { kept.due(SystemClock.elapsedRealtime()) }
        if (due != null) keep(ctx, due)
      }, step.ms)
      Kept.Step.Wait -> Unit
    }
  }

  private fun keep(ctx: Context, json: String) {
    try {
      val request = PutDataMapRequest.create(PATH_PICTURE).apply {
        dataMap.putString(PICTURE_KEY, json)
        dataMap.putLong(PICTURE_AT_KEY, System.currentTimeMillis())
      }.asPutDataRequest().setUrgent()
      Wearable.getDataClient(ctx).putDataItem(request)
    } catch (e: Exception) {
      Log.w(TAG, "the kept picture was not written", e)
    }
  }

  /*
   * A command from the watch, from WearListener's thread. `at` is when the
   * phone took it, in milliseconds since 1970 (the clock Date.now() reads),
   * so the JavaScript counts its 1.5-second tap deadline from here and not
   * from when Play came to listen, exactly as the iPhone's module stamps it.
   */
  fun received(node: String, json: String) {
    val at = System.currentTimeMillis().toDouble()
    val deliver = synchronized(lock) {
      heard.mark(node, SystemClock.elapsedRealtime())
      val now = listener
      if (now == null) held.add(json, at)
      now
    }
    if (deliver != null) main.post { deliver(json, at) }
  }

  /* The JavaScript is listening: what came while it was not, and is still fresh, is handed over first, in order. */
  fun listen(by: Any, to: (String, Double) -> Unit) {
    val fresh = synchronized(lock) {
      owner = by
      listener = to
      held.take(System.currentTimeMillis().toDouble())
    }
    if (fresh.isNotEmpty()) main.post { for ((json, at) in fresh) to(json, at) }
  }

  /* Only the module that listens stops the listening: after a reload the old one is let go after the new one has started. */
  fun unlisten(by: Any) {
    synchronized(lock) {
      if (owner !== by) return
      owner = null
      listener = null
    }
  }
}

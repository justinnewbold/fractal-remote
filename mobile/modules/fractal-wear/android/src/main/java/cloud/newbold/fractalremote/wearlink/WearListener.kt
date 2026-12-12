package cloud.newbold.fractalremote.wearlink

import com.google.android.gms.tasks.Task
import com.google.android.gms.tasks.Tasks
import com.google.android.gms.wearable.MessageEvent
import com.google.android.gms.wearable.WearableListenerService

/*
 * WHAT THE WATCH SAYS, HEARD. Play services starts this for a message or a
 * request under /fractal/ (the manifest's filter), whether or not the app is
 * running, and calls it on a thread of its own.
 *
 * A command comes as a request to /fractal/cmd and is answered at once: an
 * unanswered request is a failure to the watch, which would send the command
 * again a second later (PhoneLink.swift's rule, kept on the watch). The
 * answer says whether the JavaScript heard it: one byte,
 * WEAR_REPLY_LISTENING, when Play is open and the command went to it;
 * nothing when the app is shut and the command was only held (it is dropped
 * unless the app opens within WEAR_HELD_MS). This service is started either
 * way, so without that byte the watch could not tell a phone with Play open
 * from one with the app shut, and would draw live tiles whose taps went
 * nowhere. On nothing it says to open Fractal Remote on Play. What the
 * command does is the JavaScript's to decide (watch-link's watchCommand), as
 * on the iPhone.
 *
 * A plain message to the same path is taken the same way, so a watch that
 * sends one rather than a request is heard too.
 */
class WearListener : WearableListenerService() {
  override fun onRequest(nodeId: String, path: String, request: ByteArray): Task<ByteArray>? {
    if (path == WearLink.PATH_CMD) WearLink.received(nodeId, String(request, Charsets.UTF_8))
    return Tasks.forResult(if (WearLink.listening()) byteArrayOf(WEAR_REPLY_LISTENING) else ByteArray(0))
  }

  override fun onMessageReceived(event: MessageEvent) {
    if (event.path == WearLink.PATH_CMD) WearLink.received(event.sourceNodeId, String(event.data, Charsets.UTF_8))
  }
}

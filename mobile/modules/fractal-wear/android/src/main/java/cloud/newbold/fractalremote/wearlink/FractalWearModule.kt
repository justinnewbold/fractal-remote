package cloud.newbold.fractalremote.wearlink

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/*
 * THE ANDROID PHONE'S END OF THE WATCH LINK, FOR A WEAR OS WATCH.
 *
 * It takes the iPhone's module's own name and calls (mobile/modules/
 * fractal-watch, FractalWatchModule.swift), so src/lib/watchBridge.js asks
 * for "FractalWatch" and gets whichever one the phone was built with, and
 * not one line of the bridge, watch-link or the watch's pages knows which
 * phone it is on. Each platform links only its own (this module is Android's
 * alone, expo-module.config.json), so the two never meet.
 *
 *   sendState(json, urgent) the Play screen's picture, to the watch
 *                           (WearLink.send says how).
 *   isPaired()              a Wear OS watch paired with the app on it.
 *   wakes()                 false: a command from the watch reaches the
 *                           JavaScript only while the app is running, so the
 *                           help says to keep the Play screen open. Android
 *                           lets an app start nothing on the screen from the
 *                           background, and a service kept running for the
 *                           watch would be a notification and a battery cost:
 *                           a later build, if it is wanted.
 *   onCommand { json, at }  a request from the watch, in watch-link's words,
 *                           with when the phone took it. The phone does
 *                           nothing with it here: the JavaScript checks it
 *                           against the last picture sent (watchCommand)
 *                           before anything reaches the unit.
 */
class FractalWearModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("FractalWatch")

    Events("onCommand")

    OnCreate {
      appContext.reactContext?.let { WearLink.start(it) }
    }

    OnStartObserving {
      WearLink.listen(this@FractalWearModule) { json, at ->
        sendEvent("onCommand", mapOf("json" to json, "at" to at))
      }
    }

    OnStopObserving {
      WearLink.unlisten(this@FractalWearModule)
    }

    OnDestroy {
      WearLink.unlisten(this@FractalWearModule)
    }

    Function("sendState") { json: String, urgent: Boolean ->
      WearLink.send(json, urgent)
    }

    Function("isPaired") {
      WearLink.paired()
    }

    Function("wakes") {
      false
    }
  }
}

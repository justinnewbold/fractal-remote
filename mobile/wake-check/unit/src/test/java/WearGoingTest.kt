package cloud.newbold.fractalremote.wearlink

import android.app.AlarmManager
import android.app.Application
import android.app.Service
import android.content.Context
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.os.Looper
import android.os.PowerManager
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.android.controller.ServiceController
import org.robolectric.annotation.Config
import java.time.Duration

/*
 * THE APP KEPT GOING FOR ITS WATCH, on a pretend Android with its own clock.
 *
 * The real WearLink, WearGoing, WearListener and WearStay, with a listener in
 * the JavaScript's place. What a pretend Android cannot say (whether a real
 * one lets the service start, whether React Native's timers really run off
 * the screen) is the emulator's to say: ../run-emu.sh.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35], application = Application::class)
class WearGoingTest {
  private val app: Application get() = RuntimeEnvironment.getApplication()
  private val main get() = shadowOf(Looper.getMainLooper())
  private val heard = ArrayList<String>()
  private val said = ArrayList<String>()
  private val js = Any()
  private var running: ServiceController<WearStay>? = null

  @Before fun begin() {
    /* One of these for the process, so each test starts it as a fresh process would. */
    of("lock").set(WearGoing, null)
    for (clock in listOf("used", "asked")) Going::class.java.getDeclaredField(clock).run {
      isAccessible = true
      set(of("going").get(WearGoing), null)
    }
    WearGoing.start(app)
    WearGoing.onScreen()
    /* A watch with the app is paired, as Play services would have said. */
    pair("watch-1")
    WearLink.listen(js, { said += it }) { json, _ -> heard += json }
    WearGoing.want(true)
    main.idle()
  }

  @After fun end() {
    WearGoing.onScreen()
    main.idle()
    WearLink.unlisten(js)
    running?.destroy()
  }

  private fun set(name: String, value: Any?) = WearLink::class.java.getDeclaredField(name).run {
    isAccessible = true
    set(WearLink, value)
  }

  private fun pair(vararg ids: String) {
    set("usable", true)
    set("watches", ids.toSet())
  }

  /* What Android does with a startService: makes the service and starts it, or nothing if none was asked for. */
  private fun android(): WearStay? {
    val asked = shadowOf(app).nextStartedService ?: return null
    assertEquals(WearStay::class.java.name, asked.component?.className)
    val made = Robolectric.buildService(WearStay::class.java, asked).create()
    running = made
    made.startCommand(0, 1)
    main.idle()
    return made.get()
  }

  private fun ask(json: String): () -> Boolean? {
    var answer: Boolean? = null
    WearLink.received("watch-1", json) { answer = it }
    main.idle()
    return { answer }
  }

  private fun of(name: String) = WearGoing::class.java.getDeclaredField(name).apply { isAccessible = true }
  private fun awake() = (of("lock").get(WearGoing) as? PowerManager.WakeLock)?.isHeld == true
  private fun away(): WearStay? {
    WearGoing.offScreen()
    return android()
  }

  private fun foreground(s: Service) = shadowOf(s).lastForegroundNotification != null && !shadowOf(s).isForegroundStopped

  @Test fun `the phone locked starts the service, in the foreground, as a connected device`() {
    val service = away()
    assertNotNull(service)
    assertTrue(foreground(service!!))
    assertEquals(ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE, service.foregroundServiceType)
    val note = shadowOf(service).lastForegroundNotification
    assertEquals("Ready for your watch", note.extras.getString("android.title"))
    assertNotNull("a tap on the note opens nothing", note.smallIcon)
    assertTrue(said.any { it.startsWith("the app is kept going") })
    assertFalse("the phone is kept awake with nobody using the watch", awake())
  }

  @Test fun `nothing starts with no watch, with Play not there, or not wanted`() {
    pair()
    assertNull(away())
    WearGoing.onScreen()
    pair("watch-1")
    WearGoing.want(false)
    main.idle()
    assertNull(away())
    WearGoing.onScreen()
    WearGoing.want(true)
    WearLink.unlisten(js)
    main.idle()
    assertNull(away())
  }

  @Test fun `a tap on the watch is heard with the phone locked, and wakes it`() {
    away()
    val answer = ask("scene 3")
    assertEquals(true, answer())
    assertEquals(listOf("scene 3"), heard)
    assertTrue("the phone was left to sleep under a tap", awake())
  }

  @Test fun `the phone sleeps ten minutes after the watch was last used, and is still there after half an hour`() {
    away()
    ask("hello")
    main.idleFor(Duration.ofMinutes(9))
    assertTrue(awake())
    ask("here")
    main.idleFor(Duration.ofMinutes(9))
    assertTrue("a check-in did not keep the phone awake", awake())
    main.idleFor(Duration.ofMinutes(2))
    assertFalse("the phone is kept awake for good", awake())
    main.idleFor(Duration.ofMinutes(20))
    assertEquals(true, ask("scene 1")())
    assertTrue(awake())
  }

  @Test fun `a phone locked while the watch is in use never sleeps in between`() {
    ask("scene 2")
    away()
    assertTrue(awake())
  }

  private fun alarmGoesOff() {
    val alarm = shadowOf(app.getSystemService(Context.ALARM_SERVICE) as AlarmManager).nextScheduledAlarm
    assertNotNull("nothing ends the hour", alarm)
    assertEquals("a sleeping phone would not come to the end of the hour", AlarmManager.ELAPSED_REALTIME_WAKEUP, alarm!!.type)
    assertEquals(WEAR_END_WINDOW_MS, alarm.windowLengthMs)
    main.idleFor(Duration.ofMillis(alarm.triggerAtMs - android.os.SystemClock.elapsedRealtime()))
    (of("over").get(WearGoing) as AlarmManager.OnAlarmListener).onAlarm()
    main.idle()
  }

  @Test fun `an hour with the watch unused ends it, and the watch is then told nobody is listening`() {
    val service = away()!!
    main.idleFor(Duration.ofMinutes(40))
    ask("scene 1")
    alarmGoesOff()
    assertFalse("the hour did not start again at the watch's last request", shadowOf(service).isStoppedBySelf)
    alarmGoesOff()
    assertTrue(shadowOf(service).isStoppedBySelf)
    assertFalse(awake())
    heard.clear()
    /* Android will not have it back: nothing comes of the asking. */
    val answer = ask("scene 4")
    main.idleFor(Duration.ofMillis(WEAR_START_MS))
    assertEquals(false, answer())
    assertEquals("a tap was handed to an app Android has stopped", emptyList<String>(), heard)
  }

  @Test fun `where Android does start it at a tap, the tap is heard`() {
    WearGoing.offScreen()
    shadowOf(app).clearStartedServices()
    val answer = ask("scene 5")
    assertNull("answered before Android had said", answer())
    android()
    assertEquals(true, answer())
    assertEquals(listOf("scene 5"), heard)
    main.idleFor(Duration.ofMillis(WEAR_START_MS * 2))
    assertEquals(1, heard.size)
  }

  @Test fun `the phone unlocked ends it, and what came meanwhile is handed over`() {
    WearGoing.offScreen()
    shadowOf(app).clearStartedServices()
    val answer = ask("hello")
    main.idleFor(Duration.ofMillis(WEAR_START_MS))
    assertEquals(false, answer())
    WearGoing.onScreen()
    main.idle()
    assertEquals(listOf("hello"), heard)
  }

  @Test fun `unlocked again before Android has made the service, it never goes into the foreground`() {
    WearGoing.offScreen()
    WearGoing.onScreen()
    val service = android()!!
    assertFalse(foreground(service))
    assertTrue(shadowOf(service).isStoppedBySelf)
  }

  @Test fun `locked and unlocked over and over, each lock has its own service`() {
    repeat(4) {
      val service = away()!!
      assertTrue(foreground(service))
      assertEquals(true, ask("scene $it")())
      WearGoing.onScreen()
      main.idle()
      assertTrue(shadowOf(service).isStoppedBySelf)
      assertFalse(awake())
      running!!.destroy()
      running = null
    }
  }

  @Test fun `ended by the player from the phone's own list, a tap is not answered yes`() {
    away()
    running!!.destroy()
    running = null
    main.idle()
    val answer = ask("scene 1")
    main.idleFor(Duration.ofMillis(WEAR_START_MS))
    assertEquals(false, answer())
    assertFalse(awake())
  }

  @Test fun `switched off, or Play gone, while the phone is locked`() {
    val service = away()!!
    WearGoing.want(false)
    main.idle()
    assertTrue(shadowOf(service).isStoppedBySelf)
    assertEquals(false, ask("scene 1")())
  }

  @Test fun `on the screen a request is answered at once, and starts nothing`() {
    var answer: Boolean? = null
    WearLink.received("watch-1", "scene 1") { answer = it }
    assertEquals(true, answer)
    main.idle()
    assertEquals(listOf("scene 1"), heard)
    assertNull(shadowOf(app).nextStartedService)
    WearLink.unlisten(js)
    WearLink.received("watch-1", "scene 2") { answer = it }
    assertEquals(false, answer)
  }

  @Test fun `the manifest asks for what Android wants of this kind of service, and nothing the player is asked`() {
    val info = app.packageManager.getPackageInfo(app.packageName, PackageManager.GET_PERMISSIONS or PackageManager.GET_SERVICES)
    val asked = info.requestedPermissions?.toSet() ?: emptySet()
    for (p in listOf("FOREGROUND_SERVICE", "FOREGROUND_SERVICE_CONNECTED_DEVICE", "CHANGE_NETWORK_STATE", "WAKE_LOCK")) assertTrue("no $p", "android.permission.$p" in asked)
    assertFalse("the player would be asked to allow notifications", "android.permission.POST_NOTIFICATIONS" in asked)
    val stay = info.services!!.single { it.name == WearStay::class.java.name }
    assertFalse("another app could start it", stay.exported)
    assertTrue("it outlives an app swiped away", stay.flags and ServiceInfo.FLAG_STOP_WITH_TASK != 0)
  }

  @Test fun `the clocks count from the later of leaving and the watch's last request`() {
    val g = Going(stayMs = 100, awakeMs = 10)
    assertEquals(0L, g.stayLeft(5))
    assertEquals(0L, g.awakeLeft(5))
    g.left(1_000)
    assertEquals(100L, g.stayLeft(1_000))
    assertEquals(0L, g.awakeLeft(1_000))
    g.heard(1_050)
    assertEquals(80L, g.stayLeft(1_070))
    assertEquals(5L, g.awakeLeft(1_055))
    assertEquals(0L, g.awakeLeft(1_060))
    assertEquals(0L, g.stayLeft(1_150))
  }
}

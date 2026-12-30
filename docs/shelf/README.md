# Finished work put aside

A patch here is done and tested and is in no build: something outside the
code has to happen first. Nothing applies it (scripts/apply-pending.sh and
every workflow read docs/pending and its table), so it moves no fingerprint
and is in no update. test/mobile.mjs still tries each one against the tree
with every patch of docs/pending in, so it cannot go stale unseen.

To bring one back for the next build: move the file to docs/pending, give it
its row in that README's table and its section, and take it out of here. It
is another build, so Justin's yes.

| Patch | What it does | Moves | Waits for |
|---|---|---|---|
| `wear-wakes.patch` | An Android phone keeps the app going for its Wear OS watch while it is locked or another app is open | **android only** | A video for Google Play, which Justin makes |

"Yeah, let's skip the video for now. Just put it on the back burner for later
on. I don't wanna make a video yet, so go ahead and send the android build
without that." (Justin, 30 December 2026.) It was in the first Android build
of 3.0.80 (version code 19, 29 December, never sent to anybody); the build
that goes to Google Play is made without it. The JavaScript stays merged and
asleep. When it comes back: Google's form opens from the error on the
release's own preview, and the sheet that filled it in for GrokBot is
docs/play-console/sheet-4-release.txt as it was in commit 1b560092.

**wear-wakes** (28 December 2026). "Why does the phone app have to stay open?
There's lots of iPhone apps that let you operate the watch without having the
actual app open on the phone" (Justin), and "Yes, do that". An iPhone is
woken by each tap on its watch; the Android half was built without it, so a
phone locked or with another app in front lost every tap (and since 3.0.76
says so on the wrist). The patch is the phone's half, Kotlin only
(mobile/modules/fractal-wear, WearGoing.kt has every reason):

- As the app leaves the screen with Play up, a unit reached once and a watch
  paired, a foreground service of Android's `connectedDevice` type starts.
  Then, and not at the watch's tap: since Android 12 an app off the screen
  may not start one, and Google's list of exceptions has no word of a watch.
  Plain `startService`, never `startForegroundService`, whose broken promise
  crashes an app (a quick lock and unlock would break it).
- It lasts an hour from the later of leaving the screen and the watch's last
  request, ending up to ten minutes late (Android allows an app no closer), and in a
  phone's deepest sleep at Android's next pause in it.
  For ten minutes after each request the phone is kept awake (a wake
  lock with its own limit) and React Native's timers are kept running (a
  headless task, lib/wearAwake), so the connection stays up and a tap goes at
  once. After that the phone may sleep; the next request wakes it.
- `wakes` answers true, so Play goes on listening off the screen, and each
  request is answered by whether the app really is being kept going. Where it
  is not, the watch says to open it on the phone, as now.
- No permission is asked of the player. Android 13 and later list the app
  among the active ones; 12 and older show a small silent notification.

The JavaScript is merged and asleep on every copy without it: lib/wearAwake
(the task), lib/wearStays (the asking, and the switch, on unless switched
off), components/WearStays (Settings → Help → Wear OS watch) and the help's
words. It moves the android line only and brings no package.

GOOGLE PLAY WANTS A VIDEO BEFORE A BUILD WITH IT CAN BE RELEASED, and it is
Justin's: the service's type declared in Play Console, with a link to a short
film of it. docs/wear/README.md, *Before the phone build that wakes for the
watch*, has what to film and how to get such a build onto the phone first.

mobile/wake-check runs it: on a pretend Android with a pretend clock (unit),
and the real app on emulators of Android 12, 14 and 16
(.github/workflows/wake-check.yml), locked, in Android's deepest sleep, and
tapped from a pretend watch. NOT SEEN ON A PHONE WITH A WATCH. What only that
can show: Google's delivery of a tap to a phone long asleep, a maker's own
battery rules (Samsung's above all), and what an hour costs.

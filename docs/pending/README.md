# Finished work waiting for a build

Changes here are done and tested, but they touch the built-in part of the app
(native code), so merging them stops over-the-air updates reaching phones
until a new Expo build is installed. They wait here, as patches against main,
until Justin agrees to the next build.

When the build is agreed:

    git apply docs/pending/<name>.patch      # in the order of the table below
    (cd mobile && npm ci)                     # when a patch adds a package: the patch carries the lock, and npm install may write it again
    npm run notices                           # when a patch adds a package: NOTICES.md and public/notices.txt list every package the app ships
    npm run sync:rules
    npm run fingerprint -- --write
    npm test

then bump the version, delete the patch file in the same change, and build.

Or, to put a store version in testers' hands first with main and its updates
left as they are, build with mobile.yml's "Build the next store version" box,
which applies every patch here in the table's order in the build's own
checkout (scripts/apply-pending.sh), and write next-store.json here in the
pull request after the build, so every update is also published with these
patches in for those testers. CLAUDE.md, "Or build them for testers first",
has the whole of it, release day included (which deletes next-store.json
along with the patch files).
test/mobile.mjs tries every patch alone against the tree and all of them one
after another in the table's order (in a copy), so a patch remade for one of
those must still pass the other.

| Patch | What it does | Moves |
|---|---|---|
| `store-review.patch` | Adds expo-store-review, so each store's own review stars can come up after a save | **android and ios** (the watch line does not move) |
| `android-midi-ready.patch` | Two crashes on Android while a Bluetooth adapter connects or goes away | **android only** |
| `watch-tuner-on-unit.patch` | The Apple Watch says “On the unit” while the tuner shows on the unit alone | **the watch only** (neither phone's line moves) |
| `wear-wakes.patch` | An Android phone keeps the app going for its Wear OS watch while it is locked or another app is open | **android only** |

**store-review** (23 December 2026). "Seems like we're hardly getting any
reviews", and, offered a button now and the stars pop-up in the next build,
"Yes, let's set those up please" (Justin). One package, expo-store-review
57.0.3 (Expo's own; no plugin, nothing in app.json, no permission, collects
nothing). The code that uses it is already in the app and asks nothing on a
copy without it (mobile/src/lib/reviews.js; when it asks is
lib/review-rules.js). It is not worth a build of its own: it rides with the
next one. Only a real phone from a store can show it: TestFlight never does,
by Apple's rule, and each store decides whether the stars come up at all.
The build's review notes should say the app asks for a review with Apple's
own pop-up, after a save.

**android-midi-ready** (25 December 2026). "Look into the Android Bluetooth
crashes" (Justin). Google Play had two, one report each, both on version code
17 (store version 2.0.0): a NullPointerException in FractalBleMidiModule.adopt
and one in removed. The module's code is the same in 3.0.0. Google gave no
trace, so the cause is read from Android's own source: its MIDI service tells
a new device what it is with a call nobody waits for (IMidiDeviceServer
`oneway void setDeviceInfo`), and openBluetoothDevice can hand the device over
first. Opening a port then throws, and a MidiDevice handed over that early has
no `info` for good, which removed read. The patch asks for the ports again
every 200 ms within the attempt's own time limit, and knows such a device by
its Bluetooth address when it goes. Kotlin only; no update can carry it. NOT
SEEN ON A PHONE: the moment is a few milliseconds long and cannot be made to
happen on purpose.

The last three before these: midi-on-main, purpose-strings and wear-link (11
December 2026) were applied on 12 December 2026, in that order, in the
release-day pull request for store version 3.0.0, and their files and
next-store.json deleted in the same change. That build pair (12 December
2026: TestFlight build 35, and Android version code 18, which Expo uploaded
to Google Play's internal testing track, paused that day and not used: the
phone app has no testing track since) was built from main with these three
put in in the build's own checkout, so main and its updates stayed as they
were. On release day main took the same three, and the fingerprint recorded
in mobile/fingerprint.json is the build's own, the three values
next-store.json had held (ios 51fc6f1b, android d0ced8b5, watch 34149f04),
written from Expo's record of the build and never from a measure made here
(a fingerprint measured in a working copy is not GitHub's): web.yml's
`testers` job said "the 3.0.0 build's own" for all three on the pull
request before this one, and mobile.yml's check job holds main to the
recorded file. So updates made on main from that merge on reach only 3.0.0
copies, and the 2.0.0 Android copies and the iPhone's 2.3.5 TestFlight
copies keep the last update made before it. The three sections follow, as
they were written while they waited.

**midi-on-main, and why it waited** (11 December 2026, for the 3.0
build pair). "Yes, I want to do a new build" (Justin, told that every new
App Store customer could meet the Bluetooth-stuck-after-a-refresh problem
in their first session). The cause and the fix by update are in CLAUDE.md
("Why an iPhone could not find its adapter after the app restarted
itself", 2.7.9): CoreMIDI keeps a process's list of devices up to date
through the run loop of the thread that first made a MIDI client, the
module's `devices()` ran on React Native's JavaScript thread, and a restart
from inside the app ends that thread. The update makes the JavaScript ask
the main thread first; it cannot mend the copy built into a store build
made before it, and it leans on an order of calls and a four-second
give-up. This is the lasting cure, in the module itself:

- `ensure()` makes the MIDI client ONLY on the main thread. Asked off it
  with no client yet (the JavaScript thread's `devices()`), it answers "not
  yet", has the main thread make it, and the list is sent round when it has
  (`onDevices`). The guard is inside the lock, straight before the one
  place a client is made.
- `scan` and `connect` run on the main queue (they were on the module's
  own). Only `devices` is left off it.
- `mainFirst()` says the build has this; the log's "MIDI was not made…"
  line says so where the JavaScript's own first asking failed.
- The module's own connector (`Rejoiner`) calls
  `MIDIBluetoothDriverActivateAllConnections()` (iOS 16) when its
  CoreBluetooth connection is up, which Apple's header gives as the step
  that turns such a connection into a MIDI port; its answer is in the log
  ("connected with no screen, MIDI asked to take it (0)").

It carries its own test changes (test/bluetooth.mjs, the test that reads
the Swift). It moves the ios line only. IT COMPILED ON GITHUB on 11
December 2026 (duo.yml by hand on main at 2.7.17, run 48858585942: the app
built with Xcode 27.1, opened and stayed open, and built for a real iPhone
and watch), and the patch has not changed since. NOT SEEN ON A PHONE. What only a phone can show: that a copy which
"began with a restart from inside the app" lists an adapter that was not
connected at the restart; that the port is listed after the Rejoiner's
connect; and how long the first client takes on the main thread.

**purpose-strings, and why it waited** (11 December 2026, for the 3.0
build pair; the 3.0.0 review, REVIEW.md 2.6, Apple's 5.1.1(ii)). The words
the system shows when the app first asks for the photos and for Bluetooth
are built into the app, so they change only with a build. Two things in
them were no longer the whole truth:

- Photos (`photosPermission`, the expo-image-picker plugin's own setting in
  mobile/app.json): the same picker chooses the account's profile photo
  (lib/accountPhoto) as well as a bug report's screenshots (lib/shots), and
  the sentence named only the screenshots. Now: "…only when you choose a
  screenshot or video for a bug report, or a profile photo, and sends only
  the ones you pick." (The video went in at the final review, 11 December:
  a report can carry one, lib/shots `pickMedia`, and the first wording of
  this patch left it out.)
- Bluetooth (`NSBluetoothAlwaysUsageDescription`, ios.infoPlist): it said
  "change presets and scenes from your phone". Over Bluetooth the app also
  edits and saves the unit, and it asks on an iPad too. Now: "…so you can
  control and edit it from this device without a computer."

It moves BOTH lines, though both sentences are the iPhone's: the
fingerprint hashes the app's whole config (mobile/fingerprint.config.js
leaves out only the version numbers), so any word of mobile/app.json moves
android as well as ios (measured: with it in, each line moves on its own
from what the tree gives without it). So it goes in only with a build pair,
never in an ordinary update. The patch itself changes no code or tests.
The two sentences are pinned in test/bluetooth.mjs, beside each other in
"Android asks only for what a Bluetooth MIDI adapter needs": each holds the
new wording when `PENDING_APPLIED` is set and the old one otherwise, so on
release day both keep the new wording only. test/reports.mjs only checks
that the photos sentence names no device.

## wear-link (11 December 2026)

The Wear OS watch app (wear/, built and released on GitHub, never by Expo)
talks to the phone over Google's Data Layer, and an Android phone has no
end for it until a build carries one. This patch is that end:
mobile/modules/fractal-wear, a local Expo module for Android alone, whose
JavaScript name is the iPhone's own, `FractalWatch`, with the iPhone
module's calls (`sendState(json, urgent)`, `isPaired()`, `wakes()`) and
event (`onCommand { json, at }`). So src/lib/watchBridge.js, watch-link,
the watch's pages and quick edit run on Android as they are; the
JavaScript half (lib/wearHere, the Settings rows, Play's tip) is merged
and inert, and waits for this module. It is open to every account since
2.7.23 (`WEAR_WATCH_FOR_EVERYONE` in mobile/src/lib/features.js, true
since 12 December 2026, on his word, before the build was started).

What it does (WearLink.kt, the rules in WearRules.kt):

- The live picture goes as a message to `/fractal/state`, only to a watch
  that has asked anything in the last 25 seconds (the watch checks in
  every 20 while it is on its screen and says hello the moment it finds
  the phone), so a watch whose app is shut is not woken four times a
  second for nothing.
- The kept picture, the one a watch opened cold draws first, is a
  DataItem at `/fractal/picture` ("state" and "at"), written only for a
  picture that is not just the tuner moving, at most every two seconds,
  the last always written.
- `isPaired()` is a watch paired with the watch app on it, near or not
  (the capability `fractal_remote_watch`), answered from what was last
  found. A phone without Google Play services, or without Wear OS, says
  no and sends nothing; nothing throws into the app.
- The watch's commands come as requests to `/fractal/cmd` and are
  answered at once (an unanswered one is a failure the watch sends again
  a second later), with one byte while the JavaScript listens and nothing
  while it does not: Play services starts the listener either way, and on
  nothing the watch says to open Fractal Remote on Play rather than draw
  live tiles whose taps go nowhere. WearListener, a WearableListenerService the manifest
  names under `/fractal/`, hands each to the JavaScript with the moment
  it came (`at`), or holds up to eight for fifteen seconds while nothing
  listens, as the iPhone's module does.
- `wakes()` is false: Android lets an app start nothing on the screen
  from the background, so the help says to keep Play open on the phone.
  A service kept running for the watch (a notification, and battery) is
  a later build, if it is wanted.
- The phone advertises `fractal_remote_phone` (res/values/wear.xml), kept
  from the resource shrinker by name (res/raw/keep_fractal_wear.xml).

It adds one library, play-services-wearable 20.0.1 (the watch's own
version), and nothing to mobile/package.json, app.json or eas.json. It
brings test/wear-native.mjs and its line in test/run.mjs, which run in
web.yml's second pass; test/wear-link.mjs already holds the module's
names to shared/wear-link.mjs from the patch itself.
android-minified.yml (on main) checks the built app still has the
listener and the capability after R8.

It moves the android line of `npm run fingerprint` (a new native module).
By the house rule the build is still both phones together; it rides the
3.0 build pair.

NOT SEEN ON A DEVICE, and what only one can show: a watch finding the
phone and the phone the watch; a command reaching Play and its 1.5
second tap deadline met over Bluetooth; how fast a picture reaches the
wrist, four a second; the kept picture drawn on a watch opened cold; the
listener started in a fresh process with the app shut (a command then is
held fifteen seconds and is of use only if the app is opened); the app
starting on a phone with no Google Play services (the emulators
android-minified runs) with no crash. The Kotlin was compiled, linted
and its rules run with a pretend clock against Google's own library
outside the repository, with a stand-in for Expo's module builder; the
real compile is android-minified's. Phone and watch talk only when both
are signed with the same key, so the check on his wrist is the Play
internal test tracks for both, never a phone APK beside a watch built
here.

Before these three, nothing was waiting. rejoin-adapter (22 November 2026: on an iPhone or
iPad the app connects the Bluetooth adapter itself, and makes its view of
MIDI afresh when Apple's screen closes with nothing it can see) was applied
on 25 November 2026, in the release-day pull request for the iPhone's store
version 2.3.5, and its file and next-store.json deleted in the same change.
That build (22 November 2026, TestFlight build 34) was made from main with
the patch put in in the build's own checkout. It moved the ios line only, so
there was no Android build and Android's 2.0.0 copies keep taking updates.

Before that, nothing was waiting. phone-turns (10 November 2026), watch-page-order (11
November 2026), bluetooth-done (14 November 2026), tone3000-in-app (14
November 2026) and play-internal (16 November 2026) were applied on 17
November 2026, in that order, in the release-day pull request for store
version 2.0.0, and their files and next-store.json deleted in the same
change. That build pair (16 November 2026: TestFlight build 33, and Google
Play's internal testing track) was not made from a merge: it was built from
main with these five put in in the build's own checkout, so testers had it
first while main and its updates stayed as they were ("Or build them for
testers first", CLAUDE.md). On release day main took the same five, and the
fingerprint recorded in mobile/fingerprint.json was the build's own, the
three values next-store.json had held (ios 9d75d6bd, android e44134a7, watch
34149f04), checked with `node scripts/next-store.mjs --strict` before that
file went. So updates made on main from that merge on reach only 2.0.0
copies, and the 1.90.0 copies in the stores keep the last update made
before it. Their sections follow the next paragraph, in that order.

Before them, android-usb-midi was applied on 4 November 2026 in the
build pull request for the Android build 1.89.36 (an Android build on its
own, Justin's "You are good to do the android build on expo go as soon as
it's ready", since it moves the android line alone), and its file deleted
in the same change. Before it, watch-fill, tablet-turns,
logbox-android and shrink-resources were applied on 26 October 2026, in that order, in the
build pull request for the 1.89.0 build pair (the one that opens Bluetooth
(beta) to customers), and their files deleted in the same change. With
tablet-turns and shrink-resources in, 1.89.0 moves the android and ios
lines of `npm run fingerprint` as well as the watch's, so updates made on
main from that merge on reach only 1.89.0 copies. ble-pair-ios27 was applied
on 24 October 2026 for the iPhone build after 1.88.0 (1.88.3), and its file
deleted in the same change. The four before it
(watch-name, r8, watch-channels and photo-picker) were applied on 23 October
2026 for the build pair after 1.87.52 (1.88.0). What each one carried, and
what goes with it that was not in it, is in its section below.

**phone-turns.patch, and why it waited** (applied for 2.0.0). Justin, 10 November 2026, with two
screenshots of his iPhone held on its side and the app still upright:
"Landscape mode on iPhone is not working." It could not: the split for a
phone on its side (lib/twoSides `phoneSidewaysOn`, lib/sidewaysPlay, merged
that day in #850) was drawn for a window no phone could ever give it. An
iPhone was held upright by app.json's `"orientation": "portrait"`, and an
Android phone by plugins/withTabletTurns, which put it back upright at
every configuration change, and a phone turning is one. (His first
landscape screenshot, the one the layout was drawn from, was the website in
the phone's browser.) Asked whether to make the build or do the website
only, he said: "Do both." Letting a phone turn is in the built-in part of
the app on both phones, so it waits here for his yes to the build.

**One thing about the patch file itself.** Its first change to
mobile/app.json starts on the `"orientation"` line with no lines of context
before it, by hand: the line before it is the app's version, and a patch
that quotes the version stops applying at the next version number. If the
patch is ever remade with `git diff`, take those leading lines out again
(the hunk's header is then `@@ -7,4 +7,4 @@`).

**What it does, in the app.** A phone starts upright and stays upright,
except that on Play, on what opens beside Play (Edit, Setlists, All
presets, the tuner in a side, Notes, a held block's knobs) and in Stage
view it may be held on either side as well as upright, never upside down.
The startup card, the walkthrough, the sign-in, the purchase page, Settings
and every page in it, Bluetooth, Troubleshooting, the reports, Gear, How do
you connect to your unit? and the sharing card stay upright: opening
Settings from Play on its side turns the screen upright, and going back
lets it turn again. Only for an account the sideways layout is open to
(App.js `sidewaysAllowed`: his, until `PHONE_SIDEWAYS_FOR_EVERYONE`), so
for every customer the app is exactly as it was until that switch opens.
Only on a phone long enough to split (720 points across on its side: not an
iPhone SE or a 13 mini), which otherwise stays upright rather than show
Play stretched. A tablet (an iPad, or a short side of 600 or more) is asked
for nothing and turns every way, as before. The rule is
mobile/src/lib/phoneTurns.js, and test/phone-turns.mjs runs it over phones,
tablets, every screen and both kinds of account.

**What is in it.**

- **The package**, expo-screen-orientation `~57.0.3` (what `npx expo
  install` gives for Expo 57), in mobile/package.json and
  mobile/package-lock.json. It is the only way the app's own code can say
  which way up the screen may be.
- **The iPhone** (mobile/app.json). `"orientation"` goes from `"portrait"`
  to `"default"`, and `ios.infoPlist` lists the iPhone's ways itself:
  `UISupportedInterfaceOrientations` is Portrait, LandscapeLeft and
  LandscapeRight, with no upside down (Expo's own "default" would add it).
  The package's plugin, with `initialOrientation: "PORTRAIT_UP"`, writes
  `EXDefaultScreenOrientationMask` = `UIInterfaceOrientationMaskPortrait`,
  so an iPhone opens upright before any of the app's code runs. An iPad
  keeps `UISupportedInterfaceOrientations~ipad` with all four, which Expo
  writes for `supportsTablet` as it did, and `UIRequiresFullScreen` stays
  false, which is what makes iPadOS ignore an app's orientation locks
  altogether. `EXDefaultScreenOrientationMask~ipad` =
  `UIInterfaceOrientationMaskAll` is a second guard for the iPad: if that
  start-upright key were ever honoured on one, its own key says every way.
- **Android phones** (mobile/plugins/withTabletTurns.js). The Kotlin it
  writes into MainActivity no longer puts a phone upright at every
  configuration change. A tablet is as before: whatever was asked is set
  back to "unspecified", which is what Google Play asked for in October
  2026 and is unchanged. A phone is put upright only while nothing has been
  asked ("unspecified": every launch, every new MainActivity), and left
  alone once the app has asked. The app asks "portrait" for upright and
  "user" where it may turn (the phone's own choice: it follows the phone's
  auto-rotate switch and is never upside down), and never "unspecified"
  from a phone, which the Kotlin would take for nothing asked. The manifest
  is as it was: no `android:screenOrientation` on MainActivity.
- **The app's own code.** lib/phoneTurns.js (the rule, pure),
  lib/turnScreen.js (the one file that asks the phone, through expo's
  `requireOptionalNativeModule`, so a copy without the package logs one
  line and carries on) and components/PhoneTurns.js (draws nothing; mounted
  once in App.js over every screen; asks only when the answer changes, asks
  nothing on a tablet, and asks Android again when the app comes back to
  the front, since a new MainActivity starts upright).
- **Two corrections to the sideways layout** that real phones need. An
  Android phone on its side keeps its camera clear down ONE side; the rule
  and the line between the sides were worked out as for a fold (the middle
  of the whole screen), which cut one side short and kept a 780-point
  phone, 748 across, from splitting at all. `phoneSidewaysOn` now asks for
  each half of the frame, and App.js puts the line in the middle of the
  frame there (`sidesFrame`); an iPhone, which keeps the same down both
  sides, is unchanged. And lib/screenShape's note on pop-ups says what is
  true now: they were already let turn every way (`ANY_WAY_UP`), and the
  package answers iOS for the whole app, so a pop-up over Settings stays
  upright and one over Play turns with Play.
- **Its tests**: test/phone-turns.mjs (new, in test/run.mjs), and the
  lines of test/duo.mjs and test/two-sides.mjs that pinned the old lock and
  the old Kotlin.

**What it moves, and what that costs.** `npm run fingerprint` with the
patch applied: the android line and the ios line move, and the watch line
does not (checked 10 November 2026, on main at 1.90.26). So it is a build
pair, one iOS slot and one Android. From the merge that applies it, updates
made on main reach only the new copies: the App Store's 1.90.0 and Google
Play's copies keep the last update made before that merge until their
owners take the new version. Nothing about it is one phone alone.

**What was checked for free.**

- `npx expo prebuild --no-install --clean` for both phones, in a scratch
  copy of the tree with the patch in (it runs on Linux; nothing native was
  left in the repository). Info.plist came out with
  `UISupportedInterfaceOrientations` Portrait, LandscapeLeft,
  LandscapeRight; `UISupportedInterfaceOrientations~ipad` all four;
  `EXDefaultScreenOrientationMask` `UIInterfaceOrientationMaskPortrait`;
  `UIRequiresFullScreen` false. AndroidManifest's MainActivity has no
  `android:screenOrientation` and still takes `orientation`, `screenSize`
  and `smallestScreenSize` itself; MainActivity.kt has `holdPhonesUpright()`
  before `super.onCreate` and in `onConfigurationChanged`, with the new
  rule. (Expo says while it runs that it is ignoring `"orientation":
  default` for iOS because the Info.plist list is given. That is the
  intent.)
- `npx expo export` for ios and android with the patch in: both bundle.
- The whole suite with the patch in, and on main with only the patch file
  added (test/mobile.mjs tries it against the tree on every change, and
  web.yml runs the suite a second time with it applied).
- android-minified.yml runs on any pull request that touches
  docs/pending/**: it applies the patch and compiles a real minified
  Android build, so the Kotlin and the package's Android half are compiled
  at no Expo cost, and it starts the app on a phone emulator held sideways,
  which must still be drawn upright, past the startup card and into the
  demo (upright by the rule: the demo has no account the sideways layout is
  open to). The day `PHONE_SIDEWAYS_FOR_EVERYONE` opens, that check has to
  change with it, since Play in the demo will then turn.
- The iPhone's half has one free compile to ask for: duo.yml, started by
  hand on the branch that carries this file, applies the waiting patches
  and builds and opens the iPhone app on Xcode 27.1's simulator, the
  package's Swift with it. It has not been run for this patch yet.
  watch.yml's `iphone` job builds the iPhone project too, on the build pull
  request (it runs when mobile/app.json or the package files change).

**The first look, 17 November 2026: his iPhone did not turn.** An iPhone 17
Pro Max on iOS 27.2.1 with the 2.0.0 test build, his account, on Play: "It
does not turn it all." (He can turn other apps; whether the phone's own
Portrait Orientation Lock was off was not asked, and an app that forces
landscape turns with it on.) Later the same day it did turn ("I just tried
the landscape view again and now it's working"), and he sent a picture of
Play on its side on 1.92.6: item 1 below, seen. Why it would not turn before
is not known. CLAUDE.md, "His iPhone would not turn on its side on the 2.0.0
test build", has what is known,
what a simulator showed, and how to read the line the log has for it since
1.92.6 ("turning: after "turns" — the phone holds lock 0, ways 1,3,4, way up
1", written by lib/turnScreen `sayTurn` after every ask the phone takes; it
only reads). That line and the three moments components/PhoneTurns writes it
at are JavaScript inside this patch, so they go to the 2.0.0 testers by
update and move no fingerprint (web.yml's testers job holds every pull
request to that). The simulator check itself is kept:
.github/workflows/turn-check.yml with mobile/turn-check, started by hand from
Actions (free, no Expo build); it works only while phone-turns.patch is here
or in main, since it stands in for the file that patch makes.

**What only a real phone can show**, most likely first:

1. An iPhone on Play, turned on its side: the screen turns, and the two
   halves appear (his account). This is the whole point, and nothing here
   can see it. SEEN, 17 November 2026, on his iPhone 17 Pro Max (iOS
   27.2.1, build 33, the app on 1.92.6): his picture of Play on its side,
   the scenes on the left and the chain on the right, both ends clear of
   the island.
2. From Play on its side, open Settings: the screen turns upright. Back to
   Play with the phone still on its side: it should turn back by itself. If
   it waits until the phone is moved, that is iOS, and the fix is in the
   app's code (an update), not another build.
3. The same two on an Android phone, with its auto-rotate on; and with
   auto-rotate off, where Play stays as the phone is locked.
4. An iPad and an Android tablet: every way up on every page, exactly as
   before. The iPad is the one to look at first, since `initialOrientation`
   is new to it.
5. Opening the app with an iPhone already on its side: the splash may show
   sideways for a blink before the app is upright, as an Android phone's
   has since October 2026. iOS draws the splash from Info.plist before any
   code runs, and Info.plist now lists the two sides.
6. The heights. #850's layout measures its own room (the frame under the
   top bar, the top of the tiles), so nothing in it was a fixed guess, but
   its tests' frames were: 108 points off the height, 832 by 332 on a Pro
   Max. The first look says whether the squares, the five buttons along the
   bottom and the bar's buttons sit as the six pictures show.
7. A pop-up over Play on its side (hold a block, the tempo box): it should
   open turned with Play, not upright.

**What goes with it in the build pull request, outside the patch:**

- `(cd mobile && npm install)` after applying it, since it adds a package;
  if the build job then stops at expo-doctor on Expo's package versions,
  run it again with keep_packages ticked (CLAUDE.md says why);
- the review notes for that version (docs/app-store.md), which need one
  plain sentence on turning, since the layout is in the build whoever it is
  open to: on an iPhone held on its side, Play and the pages that open
  beside it turn and show two halves side by side, every other page stays
  upright, and iPads turn every way as before. Google's notes the same;
- no What's new line while it is his account only; the line goes in with
  the pull request that sets `PHONE_SIDEWAYS_FOR_EVERYONE` true, which is
  an update and needs no build once this one is out;
- CLAUDE.md's section on a phone held on its side, which says nothing has
  run on a phone: after the build it should say phones turn only from this
  version, and that older copies show Play upright whatever the switch
  says;
- docs/expo-builds.md's row for the pair.

No store-version key: the code that turns a phone exists only in the new
build, and a copy built before it has no package to ask (lib/turnScreen
finds none and says so once in the log), so no update can turn an older
copy.

**watch-page-order.patch, and why it waited** (applied for 2.0.0). Justin, 11 November 2026: "On
the watch, can we add a way for a user to select which order their pages
show up in on the Watch app?" And, asked whether a page could be hidden as
well: "Yes, add hiding pages." The watch app is Swift built into the iPhone
app, so it reaches a wrist only with the next iPhone build; it rides the
next build pair and costs nothing of its own. It moves the watch line of
`npm run fingerprint` and neither phone's, and the watch's line is not what
updates are matched on, so on its own it would strand nobody; it waits here
all the same, because main is what the next build is made from and a watch
app nobody has should not be in it by accident.

**It is in two halves, and the phone's is already merged.** The phone's
half is ordinary JavaScript and went to main with this file: the rules
(shared/watch-link.mjs `watchPageOrder`, `watchPagesHidden`,
`watchPagesShown`), the pages as chosen kept on the iPhone
(mobile/src/lib/watchPages.js), the rows on Settings → Apple Watch
(mobile/src/components/WatchPageOrder.js) and two optional fields in the
picture the phone sends, `pages` and `hidden`. All of it is INERT until a
watch says it can do this: a watch from before this patch draws all four
pages in the usual order whatever it is sent, and a setting that does
nothing is worse than none. So the watch says what it knows in its hello
(`"knows":["pages","tempo","stay","here","quick"]`, new in this patch; a hello from an
older watch has no `knows`), the phone keeps the last answer on the device,
and until it has heard `pages` it draws no rows in Settings and sends
neither field, until it has heard `tempo` it sends no tempo and refuses both
of the Tempo page's requests, until it has heard `stay` it neither shows
nor sends the tuner's switch, until it has heard `here` its tips say
what they always said about a locked iPhone, and until it has heard `quick`
it says nothing of quick edit and refuses both of its requests. For every watch out today the phone's picture is byte for
byte what it was.

**What the patch does, on the watch.**

- Draws the pages the phone says are shown, in the order it says, and opens
  on the first of them. `pages` is every page's name in order; `hidden` is
  the names not to draw. With neither (an older phone, the demo, CI) it is
  every page in the usual order, Scenes first.
- A hidden page is not drawn, so it cannot be swiped to. At least one page
  is always drawn: a list that hides every page hides none (the phone refuses
  to hide the last one as well, and its Hide button is switched off).
- A page hidden while the watch is on it: the watch goes to the first shown
  page. And the tuner's page hidden while the tuner is on turns the tuner
  off, whichever page the watch is on and whatever the switch below says:
  there would be no page left on the watch to stop it from. (With the
  switch off, the page's own leave rule sends the same request, so the
  phone may get "tuner off" twice; the second finds it off and does
  nothing.)
- The tuner still does nothing until tapped, wherever its page sits.
- A new order sent while the app is open never moves the page under the
  thumb: the watch stays on the page it was swiped to for as long as that
  page is shown.
- CI's `-page N` still opens the same page, by name, whatever order is
  chosen: Scenes 0, Pedals 1, Presets 2, Tuner 3, and Tempo, which came
  later, 4 (Model.swift `WatchPage.numbers`). mobile/watch-ci/screens.sh
  takes the pictures it always took, and one more, tempo.png.
- The rules for a list that is not quite right (a name the watch does not
  know, one twice, a short list, none) are the phone's word for word, and
  both are held to one fixture, mobile/watch-ci/Tests/WatchModelTests/
  pages.json, which the patch adds: test/watch-pages.mjs writes it from the
  phone's rules (`pagesFixture`; the command is in its comment) and the
  watch's Swift tests read it. While the patch waits, that test checks the
  copy inside the patch is still what the rules give; change a rule and it
  says to make the patch again:

      git apply docs/pending/watch-page-order.patch
      node -e "import('./test/watch-pages.mjs').then(async (m) => console.log(JSON.stringify(await m.pagesFixture(), null, 2)))" > mobile/watch-ci/Tests/WatchModelTests/pages.json
      git add -N mobile/watch-ci/Tests/WatchModelTests/pages.json
      git diff -- mobile/targets/watch mobile/watch-ci > docs/pending/watch-page-order.patch
      git reset -q mobile/watch-ci/Tests/WatchModelTests/pages.json
      git checkout -- mobile/targets/watch mobile/watch-ci
      rm mobile/watch-ci/Tests/WatchModelTests/pages.json

**The metronome's light on the edge of the watch (12 November 2026).** "I
also wanna make it so the watch can do a light up type function as well on
the metronome and make a metronome for the watch. Same thing if we can have
the watch outside edge flash with the same as the tempo." The iPhone has
always lit a frame round its screen on its own click; this is the watch's.
The wrist's metronome (Metronome.swift) hands every beat it taps to the app
(`onBeat`), and the app lights a soft green line round the edge of the
screen on it and lets it go before the next (FractalWatchApp.swift
`EdgeBeat`, `lightTheEdge`): the same beat as the tap and the tick, never a
clock of its own, over every page, taking no touch, and nothing for
VoiceOver. Its corners follow the screen's by its width (Model.swift
`watchEdgeRadius`, in the watch's own tests). There is no switch for it:
it is part of the wrist's metronome, which is the Tempo page's switch and
the iPhone's "Tap on the watch", and it runs when that runs: while the
metronome is on on the iPhone and the watch app is on the watch's screen.
CI's pictures gain tempo-beat.png, the Tempo page with the light held lit
(`-beatDemo YES`). Nothing in the phone's JavaScript changed for it.

**Quick edit on a held pedal (12 November 2026).** "On the watch, we have
pushed to hold on the channels to switch amps. Can we set up quick edits on
that as well? And change the name to hold to quick edit? give me some
mockups of that." He was shown three and chose the second: "For the watch,
mock up B." The picture is docs/watch/quick-edit-list.png (docs/watch/
README.md says what the other two were).

- **What the wearer sees.** Under the pedals the line reads "Hold a pedal
  for quick edit." A hold opens a sheet: the block's name, its channels A
  to D in ONE row (the one it is on lit green, as ever), then a list of the
  block's knobs, a name on the left and a value on the right. A tap picks a
  row (an amber outline, its value amber) and the Digital Crown turns the
  picked knob; the first is picked when the sheet opens. The list is moved
  with a finger, since the Crown is the knob's. A channel picked still
  closes the sheet.
- **Only where the iPhone offers it**, which it says in the picture
  (`quickEdit`). Not offered, the line is "Hold a pedal for its channels."
  and the sheet is the channel picker exactly as it was (Pages.swift keeps
  ChannelsSheet untouched and adds QuickSheet beside it). The iPhone offers
  it where its own hold pop-up on Play carries knobs (lib/holdPop
  `popKnobsOn`: Edit's door open for this account, unit and connection,
  never a VP4) AND the account is one the watch's is open to: his, until
  `WATCH_QUICK_EDIT_FOR_EVERYONE` in mobile/src/lib/features.js (false).
- **The knobs are Edit's own.** The phone lists the first eight knobs its
  Edit panel would draw for the block (lib/watchQuick `quickParams`: Edit's
  pages, Edit's names, and Edit's rule for what is never a knob, so a
  block's Level is not on the wrist, though the mockup drew one). It reads
  them with Edit's read (lib/device `blockParams`) and writes a turn with
  Edit's checked write (`setParamConfirmed`), from lib/watchQuickEdit and
  nowhere else. Both are marked as Edit's inside lib/device, so over
  Bluetooth or a USB cable every frame is held by the guards that hold a
  knob turned on the screen. No model, no on or off of its own, no saving.
- **The protocol** (shared/watch-link.mjs, QUICK EDIT ON THE WRIST). The
  picture gains `quickEdit` (true or false) and, while a sheet is open and
  read, `quick`: `{ id, knobs: [{ key, name, text, at, min, max, log, unit }] }`,
  `text` the value as Edit writes it and `at` its place in its range, 0 to
  1. The watch may ask two things more, eleven in all: `{"do":"knobs","id":50}`
  when the sheet opens (`"id":null` when it closes), and
  `{"do":"knob","id":50,"key":"11","at":0.62}` for a turn. Each is refused
  unless the last picture offered quick edit, and a turn unless that
  picture listed that knob for that pedal.
- **A turn never lands on another channel's settings.** The phone keeps
  what the block was when it heard the turn (preset, scene, channel, a
  reload) and drops the turn if the block is something else when its write
  would go. When the block moves under an open sheet the phone reads it
  again and shows nothing of the old one meanwhile. A sheet the watch has
  said nothing about for a minute is let go.
- **The number moves with the Crown.** The range, the scale and the unit
  ride in the picture so the watch can write the value as it turns, by the
  phone's own rule (Model.swift `watchKnobValue`, `watchKnobText`; held to
  the phone's answers by pages.json). It sends a turn at most ten times a
  second and always the last one, never a second time, and shows the
  iPhone's own numbers again a second and a half after the last turn.
- **CI's pictures** gain quick-line.png and quick.png (`-quickDemo YES`):
  the line under the pedals, and Drive 1 held with four demo knobs.

**What only a real watch can show for quick edit**, most likely first:

1. Whether the Crown turns the picked knob at all, or scrolls the list
   instead. The sheet gives the list of knobs the focus when it opens and at
   every tap on a row (`.focusable`, `.focused`, `.digitalCrownRotation`
   inside a ScrollView); if the Crown scrolls the page, the focus is not
   being taken, and the fix is in Pages.swift (QuickSheet).
2. How far one turn of the Crown moves a knob. It runs the whole range,
   nought to one, at the system's low sensitivity with no detents. If it is
   too fast or too slow to land on a number, the sensitivity or a step is
   one line.
3. How quickly the unit follows, through a computer and over Bluetooth. A
   turn is Edit's checked write (written, read back) and then a read of the
   block, one at a time with only the newest waiting, so the wrist's number
   is ahead of the unit by that much.
4. With the iPhone locked: the first hold after the wrist has been down may
   find the phone asleep. The sheet asks for its knobs again every two and
   a half seconds, four times; until they come it says "Reading Drive 1…",
   and after that it is the channels alone until it is opened again.
5. Whether the rows fit a small watch, and whether four channels in one
   row are easy enough to hit.

**The fifth page, Tempo.** "OK, well let's add that as well then" (Justin,
the same day). Fourth in the usual order (Scenes, Pedals, Presets, Tempo,
Tuner), and in the list on the iPhone like the rest: it can be moved and
hidden. An order kept from before it existed names four pages, and the rule
puts whatever is missing after them, so Tempo simply appears, shown.

- It shows the tempo as a big number with BPM beside it (a dash where the
  phone knows none), one big **Tap** button, and a switch, **Wrist
  metronome**.
- **Tap** asks the phone for one press of Play's own Tap button (`{"do":
  "tap"}`): the phone calls the very function that button calls
  (lib/rig `tapTempo`), so the count, the range and the limits are Play's,
  and there is no other way from the wrist to the unit's tempo. A tap is a
  beat, so it is never sent twice by the watch, and the phone does not count
  one it comes to more than 400 ms after it heard it; one that finds the
  link to the unit down is refused, as Play's own is.
- Where Play's Tap sends nothing (a VP4, or a unit that has already said
  the app cannot set its tempo: lib/rig `noTapTempo`, the test Play's Tap
  makes itself) the phone says so in the picture, the button is switched
  off, and Play's own sentence is under it. The watch never decides that.
- **Wrist metronome** is the "Tap on the watch" switch from Settings →
  Metronome, from the wrist (`{"do":"wrist","on":true}`, lib/metronome
  `setWatchTap`): that one setting. It does not start the metronome and
  never touches the unit's click. So with the switch on and the phone's
  metronome off nothing taps, and the page says "The metronome is off on
  your iPhone."
- The phone sends the page its picture as `tempo` (`bpm`, `tap`, `why`,
  `wrist`, `running`), only to a watch that has said `tempo`.
- With these two and the check-in below, the watch may now ask for nine
  things, not six.

**The tuner page says what the tuner is, and its buttons say what a tap
does.** The off screen was one button that said "Tuner on" while the tuner
was off, and Justin read it as the state: "where it says tuner on I feel
like that means it on." Of three mockups he picked the second, "Go with
option B for the watch I like that one" (11 November 2026;
docs/watch/tuner-start-stop.png, with docs/watch/README.md beside it).

- Off: TUNER, small; "Off", big and grey; one large green button with the
  tuning fork, "Start tuning". No "Tap to tune.", and nothing on the screen
  says "on".
- On: the note, the needle and the cents as they were, then "Stop tuning",
  red, where "Tuner off" was.
- Never "Tuner on" or "Tuner off" as a button's words again. VoiceOver reads
  the buttons by their words and "Off" as "Tuner is off".
- What it does is unchanged: the same two requests, nothing until tapped.
- CI's pictures of this page change with it (watch.yml's page-3.png and
  tuner-on.png). Nothing compares them with an older picture, so nothing
  has to be updated for the check to pass; but the same run, started by
  hand without the patch box, is what makes the Apple Watch screenshots for
  App Store Connect (the watch-screenshots release), and after the build
  those two are of a page the app no longer has. See "What goes with it".

**A switch for whether the tuner stays on when its page is left.** Justin,
11 November 2026: "Can we make a setting in the Watch app settings, where a
user can decide whether or not the tuner stays on when they exit or was it
turned off some people wanna play while their tuner stays up on their
screen ... Could we make out a setting? That they turn on and off?"

- On the iPhone, Settings → Apple Watch, under the pages: **Tuner on your
  watch**, one switch, "Stays on when you swipe away: off". OFF unless it is
  turned on, and off is what the watch has always done.
- ON: swiping away from the watch's Tuner page no longer sends the tuner
  off. It is stopped by Stop tuning on the watch (the page shows it on when
  it is come back to), from the iPhone, or at the unit.
- Whatever the switch says, hiding the Tuner page in the list while the
  tuner is on turns it off.
- The words under it say the catch with the phone's own sentence for it
  (lib/twoSides `TUNER_MUTES`, the line under Stop tuner beside Play): "Your
  unit's own Tuner setting decides if the sound mutes. If it does, your
  sound stays muted until the tuner is stopped."
- It is the picture's `tunerStays`, optional, absent meaning off, sent only
  to a watch that has said `stay`. The two rules (leaving, hiding) are in
  shared/watch-link.mjs and Model.swift word for word, held to the same
  answers by pages.json.

**What the phone does about a tuner the watch turned on, today, and so what
the switch does not promise.** Looked for, 11 November 2026, so the words
would not say more than happens:

- Nothing on the phone turns the tuner off on the watch's behalf by a
  timer: not the watch going out of reach (the watch dims its pages and
  says Reconnecting…, and sends nothing), and not the end of the 25 seconds
  the iPhone is held awake after a watch request (FractalWatchModule
  `WAKE_SECONDS`). When that ends with the iPhone locked, the app sleeps:
  the tuner stays as it is at the unit, and no more readings reach the
  watch, so its note and needle stop where they were until the iPhone is
  awake again. The tips on the Apple Watch page already say "The live
  tuner needs the phone open."
- One unit lets go by itself: an AM4 through a computer holds its own tuner
  screen on a lease the phone renews only while the app is on screen
  (lib/rig `keepUnitTuner`). With the iPhone locked the renewing stops, and
  the AM4 leaves its tuner about 15 seconds after the lease runs out.
- A Stop tuning that wakes a locked iPhone is the one request that is
  never dropped: it waits for the connection and is tried once more (within
  20 seconds, `WATCH_CLOSE_WINDOW_MS`).
- On the iPhone itself the tuner goes off with Play's own Stop tuner, when
  Stage view is left, and when the tuner's side beside Play is closed.

So the words say a swipe "doesn't stop the tuner" and how to stop it. They
do not say it stays on for good, and they do not say the watch keeps
showing the note. The wake window is not changed by this switch.

**The check-in, which keeps a locked iPhone awake while the watch is
looked at.** A request from the watch wakes the iPhone app with the phone
locked, and the phone holds itself awake for 25 seconds
(FractalWatchModule `WAKE_SECONDS`) and then sleeps, so the watch's picture
goes stale until the next tap. Justin, 11 November 2026: "Yes, add that to
the build."

- While the watch app is ON ITS SCREEN with its pages up, it sends
  `{"do":"here"}` whenever 20 seconds have gone by since it last sent the
  phone anything (a tap counts, so somebody tapping away sends none). A
  timer asks every 2 seconds whether one is due, so it goes 20 to 22
  seconds after the last message: inside the phone's 25, with three to
  spare (a test holds the three numbers to each other).
- It starts when the watch app comes on screen (the wrist raised, or the
  app opened): one goes at once if 20 seconds have passed. It stops the
  moment the app leaves the screen (the wrist down, the clock face, another
  app), on the waiting page, and in the demo. The iPhone then sleeps 25
  seconds after the last one.
- It reaches the unit as nothing. On the phone it is a word in
  watchCommand's allow-list that does nothing on a phone that is awake; one
  it finds asleep is set to rejoin its connection, as the hello does today
  (a rejoin reads the unit, as any rejoin does; the check-in itself sends
  nothing).
- No new background mode on the iPhone, no silent audio, no workout or
  extended session on the watch: only the wake a message already gives,
  renewed.

**The iPhone's native half is not changed, so the ios line does not move.**
Read for this, 11 November 2026 (mobile/modules/fractal-watch/ios):

- `arrived` calls `stayAwake()` for ANY message from the watch, before the
  JavaScript sees it, so a check-in renews the window exactly as a tap
  does. Nothing to add.
- It holds ONE background task and renews by cancelling its own timer and
  setting a new one for 25 seconds on; it does not start a task per
  message. That is right: iOS does not give more time for more tasks. iOS
  allows an app a short stretch in the background (about half a minute in
  recent versions; Apple gives no fixed number, only
  `backgroundTimeRemaining`) and then calls the task's expiration handler,
  which here ends the task (`sleep()`), as it must: a task not ended has
  iOS close the app. The next message from the watch finds no task and
  starts a fresh one. The reload case in that file's comments (OnDestroy
  ends the task, `gone` stops a new one) is untouched.
- What that means, and what only a real watch and a locked iPhone can
  show: if iOS counts that half minute afresh each time a watch message
  wakes the app, the iPhone stays awake unbroken while the watch is looked
  at. If it does not, iOS ends the task after about half a minute, the app
  naps, and the next check-in (20 seconds at most) wakes it again: awake
  in stretches rather than unbroken, with the connection to the computer
  having to come back each time. Nothing here can tell which.

**What the phone's JavaScript does while it is awake in the background.**
Looked for, so as not to guess:

- The picture: nothing stops it. lib/watchBridge sends the watch a new
  picture every time Play draws again, in the background as in front, for
  as long as Play is mounted (and awake, with two sides up).
- What feeds it is thinner off screen, on purpose, and this patch does not
  change it. Through a computer, what the unit does by itself (a scene by
  footswitch, a tempo, the tuner's readings) is pushed to the phone and
  still arrives while the connection is up (lib/rig `handleEvent`). The
  phone's own timed look at the unit (every 30 seconds, lib/rig
  `watchUnit`) stops when the app leaves the screen (lib/link's AppState
  handler: "a phone in a pocket has no screen to be wrong on"). Over
  Bluetooth there is nothing pushed, and its polls stop in the background
  too (lib/bleLink `screen`, bleWire `screenOff`): so over Bluetooth a
  locked iPhone kept awake by the check-in still does not notice a scene
  changed at the unit. An AM4's own tuner lease is not renewed off screen
  either (above).
- So the check-in's gain is: taps from the wrist land without the first one
  being lost to a sleeping phone, and through a computer the watch follows
  what the unit does. Making the phone look at the unit while a watch is
  checking in (the timed look, the Bluetooth polls) would be JavaScript, an
  update, and is a choice about how much a locked phone should talk to the
  unit, an FM3's adapter among them. Not made here.

**What it costs, in plain words.** While the watch app is on the watch's
screen, the iPhone app stays awake with the phone locked, which uses more
of the iPhone's battery than a locked phone does; it goes back to sleep 25
seconds after the watch's screen goes off. The tips on Settings → Apple
Watch say so for a watch that checks in (lib/watchBridge
`WATCH_HOW_LOCKED_HERE`), with the rest: the first tap after the wrist has
been down may not go through, the live tuner needs the phone open, and an
app that has been swiped closed has to be opened again. The watch's
waiting page says that last one too, under "Open Fractal Remote on your
iPhone": "If it was swiped closed, open it again." (Whether iOS will start
a swiped-closed app for a watch message at all is not something this
could check; either way it would not be on Play, which is where the watch
is answered from, so the words say only what to do.)

**It has not been compiled.** Nothing on a Linux box compiles Swift, and
watch.yml runs on the tree, which does not have the patch (it does run on
the pull request that brought this file, because that changes
shared/watch-link.mjs, and all it proves there is that the watch as it is
still reads the phone's picture). The free check is watch.yml started by
hand on a branch that carries this file, with **Apply the watch patches
waiting in docs/pending first** ticked: it applies this patch, runs the
watch's own tests (the new ones among them), builds the watch app for
a simulated watch and takes its pictures, which should be the same pages as
ever, with tempo.png new. It has not been run yet. duo.yml, also started by hand, applies every
waiting patch and builds the iPhone and watch apps for a real device on
Xcode 27.1, compile only. Both are GitHub's Macs and spend no Expo build.

**What only a real watch can show**, most likely first:

1. That the rows appear at all. Settings → Apple Watch on the iPhone shows
   Watch pages only after the watch app from the new build has been opened
   once within reach of the phone with Play open (that is when its hello
   says `knows`). If they never appear, the hello's `knows` is not arriving
   (the phone's log says "the watch says it knows pages" when it does).
2. Move a page, hide one, and look at the watch: the pages are the shown
   ones, in order, and swiping or the Digital Crown stops at the last. A
   SwiftUI page view whose pages change under it is the part no test here
   can see: whether it redraws cleanly, keeps the page under the thumb, and
   lands on the first shown page when the one on show is hidden.
3. Close the watch app and open it: it opens on the first shown page. For
   a blink it may show Scenes first if the phone's picture arrives after
   the app is drawn from its last one; the last picture is kept, so
   usually not.
4. On the watch's tuner page with the tuner on, hide Tuner on the iPhone:
   the watch leaves for the first shown page and the tuner goes off on the
   unit.
5. When a change lands. The phone sends the watch its picture from the
   Play screen, so a change made in Settings reaches the watch when Play is
   next open (the rows say so). If it should be at once, that is the
   phone's half, an update.
6. Hide all but one page: the last one's Hide is switched off, with "Your
   watch always keeps one page, so the last one stays." under the list.
7. Tap on the Tempo page, in time. The phone counts each tap when it hears
   it, and how evenly taps cross from the wrist to the phone is something
   only the real link shows. If the number wanders more than it does on the
   phone's own button, the fix is for the watch to send the time of each
   tap and the phone to count by those (the watch's half is Swift, so that
   would be another build). And with the iPhone locked, the first taps wake
   it and are refused until the link to the unit is back.
8. The tuner's switch: on, start tuning on the watch, swipe to Scenes, and
   the tuner should still be on at the unit; swipe back and the page shows
   the note with Stop tuning. Then hide Tuner on the iPhone with it on: it
   should go off. Whether SwiftUI tells the page it has "disappeared" at
   any moment other than a swipe away (the wrist dropping, the page list
   being redrawn) is the part only a watch shows: with the switch off that
   would stop a tuner early, as it would today.
9. The check-in, with the iPhone locked in a pocket and through a
   computer: keep the watch app on the wrist's screen for a minute or two
   and change scene at the unit. Does the watch follow, all the way
   through, or in stretches with gaps? (The phone's log says "here: the
   watch is on screen (kept the phone awake)" each time one finds it
   asleep.) Lower the wrist for a minute, raise it: the first tap. And
   what it does to the iPhone's battery over a rehearsal.
10. Whether the Tempo page fits a small watch without scrolling, and how the
   phone's sentence reads under a switched-off Tap (a VP4 is the way to see
   it).

**What goes with it in the build pull request, outside the patch:**

- nothing to install: it adds no package and no permission;
- the review notes for that version (docs/app-store.md), one plain
  sentence: "On an iPhone paired with an Apple Watch, Settings → Apple
  Watch → Watch pages chooses which of the watch app's pages (Scenes,
  Pedals, Presets, Tempo, Tuner) are shown and their order; one page is
  always shown." And one for the new page: "The watch app has a new Tempo
  page: it shows the unit's tempo, its Tap button does what the Tap button
  on the iPhone's Play screen does, and a switch turns the metronome's tap
  on the wrist on or off." And for the tuner: "The watch's tuner page now
  says Off with a Start tuning button, and Stop tuning while it is on; a
  switch in Settings → Apple Watch on the iPhone chooses whether the tuner
  stays on when its page is left." And for the check-in: "While the watch
  app is on the watch's screen it sends the iPhone app a short message
  about every 20 seconds, which keeps the iPhone app awake in the
  background so taps from the watch go through with the iPhone locked; it
  stops when the watch's screen turns off, and the app uses no background
  mode." And for quick edit: "On the Apple Watch, holding a pedal opens
  its channels and a short list of that block's knobs; tapping a knob and
  turning the Digital Crown changes it, the same change the iPhone's own
  Edit page makes. It is offered only where editing is available on the
  iPhone for that unit and connection." (Only once
  `WATCH_QUICK_EDIT_FOR_EVERYONE` is true; while it is his account alone
  the notes still describe it, since it is in the build.) What's New may
  say the same in fewer words;
- a What's new line (`only: 'ios'`) in that pull request, since from that
  build on a wearer can see it: "Apple Watch: choose which pages your watch
  shows, and their order, in Settings → Apple Watch. And a new Tempo page,
  with Tap and the metronome on your wrist.";
- the App Store's Apple Watch screenshots: once the patch is in main, start
  watch.yml by hand on main (patch box unticked) so the watch-screenshots
  release has the new tuner page, and tell Justin the two tuner pictures in
  App Store Connect are his to replace (he sets the listing himself);
- docs/expo-builds.md's row for the pair.

No store-version key: the rows wait for the watch's own word, and only a
watch from the new build says it.

**bluetooth-done.patch, and why it waited** (applied for 2.0.0). Justin, 14 November 2026, with a
picture of Apple's Bluetooth MIDI Devices sheet on his iPhone (iOS 27.2.1),
its title and Edit and nothing else: "Can we have this screen have a button
that says done? All it says now is edit, which is confusing to people." The
build has always put a Done on that screen (the left of its bar, since
Apple's own spinner pushes a Done off the right), and every sentence in the
app said "then Done". On iOS 27 Apple's screen takes the button off again:
by the time the sheet is up, Edit is the only button on it. Swiping the
sheet down closes it, as it always has, and nothing said so.

**It is in two halves, and the words are already merged.** By update, on
iOS 26 and later (where the system's Done became a tick) the app says
"then swipe that screen down" wherever it said "then Done" (lib/bluetooth `appleDoneGone`, `appleScreenOpens()`,
`appleScreenHint()`), until a build answers `pairHasDone`. The device is
asked when those words are drawn, never at launch. The button itself is
native, so it waits here.

**What the patch does.** Apple's screen is no longer the screen the sheet
shows: it is a child of one of the app's own (`PairingHost`, in
FractalBleMidiModule.swift), whose bar is not Apple's own navigation
item, which is the one its code rewrites. That bar has Apple's own title,
Done on the right (it closes the sheet, as the old Done did, and settles
the same promise once), and Edit on the left, which does what Apple's Edit
does (the list's own editing: how an adapter is forgotten there). While
the list is being edited there is one button, Done on the left, which ends
the editing (or closes the sheet, if Apple's screen ended the editing by
itself): never two Dones that do different things.

**Done is a button with the word on it, not the system's Done item.**
Since iOS 26 the system's Done item is drawn as a tick, and this app is
built with the new SDK and no compatibility flag, so the first version of
this patch (the system item) would have put a tick on the right while the
app's words went back to "then Done": the same trouble again, after a
build. Both reviewers of the patch caught it (14 November 2026). So both
Dones are titled actions (`UIAction(title: "Done")`), which are drawn as
their word on every iOS, and a test fails on `systemItem: .done`. Edit
stays the system's own, which is still a word. And however the sheet goes
(Done, a swipe, or anything else that closes it), the host tells the
module, so the promise always settles (`PairingHost.gone`). Apple's iOS
27 workaround (the table handed over first, `viewDidLoad` run once by
hand) is untouched and still comes before the host is made. And
`pairHasDone` answers true, which is what turns the words back to "then
Done" in that build.

**What it moves, and what that costs.** FractalBleMidiModule.swift only.
`npm run fingerprint` with the patch applied moves the ios line and
nothing else (checked 14 November 2026: android and the watch read the
same with and without it), so it could be built for the iPhone alone, but
it rides the next build pair, which is both phones together.

**What was checked for free.** The suite runs with the patch applied
(web.yml's second pass). duo.yml, started by hand on the branch, applies
every waiting patch and builds the app for a real iPhone with Xcode 27.1,
which is the one compile this Swift gets before a build: the screen is
device code only, since the simulator has no Bluetooth MIDI screen at all.
Run 43540853860 (14 November 2026, on b41424d0, the patch as it is here,
with the titled Done) went green. The first version, with the system's
Done item, had compiled too (43538197057): a compile says nothing about how
a button is drawn.

**What only a real iPhone can show**, most likely first:

- That Done is there, top right, on iOS 27, as the word Done, and stays
  while the screen looks for adapters and after one connects. This is the
  point of it. Why iOS 27 drops the old one is not known for certain (the
  likeliest reason: with Apple's workaround, its `viewDidLoad` now runs
  before the old Done was put on, and its later redraws keep only what was
  there then); the host's bar is another object, so it does not depend on
  the reason.
- That the list is not hidden under the bar, and scrolls under it as it
  did (the host tells the bar which list it sits over).
- That Edit on the left still lets an adapter be forgotten. Apple's own
  Edit is taken to be the list's standard editing, which is what ours
  starts; if Apple's does something of its own, ours shows Edit and
  changes nothing, and the way that has always worked is still there
  (the iPhone's Settings → Bluetooth, ⓘ, Forget This Device).
- The same on an iPad, where the sheet is a card in the middle of the
  screen, and on iOS 26 (where the old Done, the system's item, was most
  likely already a tick).

**What goes with it in the build pull request, outside the patch:**
nothing has to. The words follow the build by themselves. Say in that
build's What's new (`only: 'ios'`) that Apple's Bluetooth screen has a
Done button again.

**tone3000-in-app.patch, and why it waited** (applied for 2.0.0). Justin, 14 November 2026:
"Have you built out the built-in tone 3000 into our app so you don't have
to go to Safari?" It had not been. The Developer card's Browse TONE3000
opens the device's browser, and TONE3000 sends the device back by the
app's own link. A page inside the app is a web view, which is native, and
TONE3000's own examples for a phone use two more native pieces beside it.

**It is TONE3000's own way, from its examples, not ours.**
github.com/tone-3000/api (read at cc37a11, 14 November 2026) has the same
demo for an iPhone, for Android and for React Native, and the React Native
one is this app's own stack to the number (Expo 57, React Native 0.86.3).
All three show TONE3000's page in a web view, in a sheet with its name and
a Close button, "rather than `ASWebAuthenticationSession`. That avoids the
system "Wants to Use … to Sign In" prompt, and the TONE3000 session
persists so later flows skip sign-in" (their ios/README.md). The address
TONE3000 sends the player back to is caught inside the web view before it
loads, so nothing leaves the app and comes back. The pass is kept in the
Keychain or the Android Keystore, and the one-time word of a sign-in is
made from the platform's random numbers. So the phone's in-app browser and
its sign-in sheet (expo-web-browser, expo-auth-session) are NOT how this is
done, and a test keeps both out of the app.

**What the patch does: three packages, and nothing else.** Nothing in
app.json, and none of the app's own code.

- `react-native-webview` 13.16.1, the version Expo 57 pairs with and the
  one in TONE3000's example: the page.
- `expo-secure-store` ~57.0.4: the Keychain, or the Android Keystore.
- `expo-crypto` ~57.0.4: secure random numbers.

**The secure storage's plugin is NOT listed in app.json, and must not
be.** The package works without it, and listed it does two things by
default that are both wrong here. It writes a Face ID sentence into the
iPhone app, which never asks for Face ID (a sentence for something an app
does not do is a question from App Review). And it gives the Android app
backup rules that say "back up the app's settings file", and from the
moment a rule names something to include, Android backs up ONLY what is
named. This app keeps its own sign-in, its setlists and its settings in a
database, which those rules do not name: every Android customer moving to
a new phone, or restoring one, would have opened the app signed out and
empty. The first cut of this patch listed the plugin, with the Face ID
half switched off and the backup half described here as a good thing. One
of the four reviewers of the change read the plugin's two rule files and
found it, before a build was spent (14 November 2026). TONE3000's own
example lists the plugin bare; that is its app's business. So Android
backs up everything, as it always has. The secure storage's file may ride
in a backup, locked with a key that never leaves the phone it was made on;
another phone cannot open it, the package answers "nothing kept" and
throws the entry away, and the app asks for a sign-in to TONE3000 again.
test/tone3000-page.mjs fails if the plugin, or any backup rule, is in
app.json.

**Everything that uses them is already in the tree**, merged with this
patch by update (1.90.64), and does on every copy built without them
exactly what it did before. mobile/src/lib/tone3000Parts.js asks for each
package inside a `try` of its own and answers `null` for one that is not
there: Expo's bundler lets a missing package through when it is asked for
that way, and the app's loader throws "Cannot find module" where it is
reached, which is caught. Checked both ways on 14 November 2026: the app
bundles for both phones with none of the three installed, and with all
three (the web view, the secure storage and the random numbers are in both
bundles then, and in neither without). components/Tone3000Page.js is the
page; lib/tone3000Page.js is what it may load and when it is over;
lib/tone3000Keep.js moves a pass from the app's ordinary storage to the
secure one the first time it is read, so the build signs nobody out, and
makes the one-time word. So this patch does not have to be remade because
the card changed, and the build needs no code with it.

**What it moves, and what that costs.** mobile/package.json and
mobile/package-lock.json. `npm run fingerprint` with the patch applied and
the packages installed moves the android and ios lines and not the watch's
(checked 14 November 2026: android 27d15e4d to a8ad2a25, ios c16f1c0d to
e0f97f60, the watch the same). So it is a build pair: one iPhone slot and
one Android slot.

**How the patch is written, for whoever remakes it.** Two things were
done by hand, and test/tone3000-page.mjs fails on each if it is undone:

- The lock file's `"hasInstallScript": true` line, which npm writes into
  the lock's first entry whenever it installs here, is left out.
  phone-turns adds that same line in that same place, and two patches that
  add one line cannot both apply.
- `expo-secure-store` is NOT in its place by the alphabet. That place is
  the line under `expo-keep-awake` in package.json and in the lock's own
  list, and just before `expo-server`'s block in the lock: exactly where
  phone-turns puts `expo-screen-orientation`. The first cut of this patch
  put it there. It applied alone, and it applied after the other three,
  and it would still have turned web.yml's second run red: with both
  patches in, phone-turns' lines no longer sat together, so the suite's
  question "is this patch in the tree?" (asked by taking it back out)
  answered no for phone-turns. A later patch may add beside an earlier
  one's lines, never between them; test/mobile.mjs now asks that of every
  waiting patch on the first run too. So the secure storage's three
  entries ride directly under `expo-crypto`'s. npm reads those lists by
  name, so the order means nothing to it (`npm ci` installs from this lock
  as it is: android-minified.yml does exactly that), and it writes them
  back by the alphabet the next time it installs, which the build day's
  `npm install` is.

**What was checked for free.** The suite runs with the patch applied
(web.yml's second pass). The app was bundled for both phones with the
three packages installed. android-minified.yml runs on any pull request
that touches docs/pending: it applies every waiting patch, installs, and
builds the Android app the way Google Play gets it, shrunk, and starts it
on a phone and a tablet. duo.yml, started by hand on the branch, applies
every waiting patch and builds the iPhone app with Xcode 27.1. Neither
opens TONE3000's page (that needs his account), so what they show is that
the three pieces compile and link into the app on both phones, the lock
file installs clean, and the app still starts with them in.

**What only a real phone can show**, most likely first:

- That signing in to TONE3000 works inside the page. Their example signs
  in there, so it is expected to. A sign-in that goes through another
  company's page may not (Google's refuses to run inside an app's web
  view). The card has "Open TONE3000 in the browser instead" under Browse
  for exactly that, on every copy that has the page, so the old way is one
  tap away and needs no update.
- That TONE3000's players play in the page, on one tap, with the phone's
  silent switch either way.
- That picking a tone closes the page and the card has the tone, and that
  Close closes it with nothing changed.
- On Android: that the keyboard does not cover TONE3000's sign-in boxes
  (the page is a pop-up, and Android 15 draws to the screen's edges), and
  that the phone's Back goes back a page and closes from the first.
- That a sign-in made before the build is still there after it (the pass
  moving to the secure storage), and that Sign out of TONE3000 still signs
  out.
- An iPad, and a phone on its side: the pop-up turns every way up, as the
  app's others do.

**What goes with it in the build pull request, outside the patch:**
`npm run notices`, after the packages are installed. The app ships a list
of every package in it with its licence (NOTICES.md, and
public/notices.txt, which the apps link to), made from what is installed,
and react-native-webview's licence asks that its notice travel with it.
Nothing regenerates that list by itself and no test compares it with
mobile/package.json, so a build made without this step would carry three
packages its notices do not name. (phone-turns adds a package too, and
needs the same step; it is in the steps at the top of this file now.)
Nothing else has to go with it. It stays on the Developer card, his
account's, until the TONE3000 screen is built where a player meets it.
That screen, and the privacy page and App Store notes that go with showing
another company's page and keeping a sign-in to it, are a store version's
work and not this patch's.

**play-internal.patch, and why it waited** (applied for 2.0.0). Justin, 16 November 2026: "Can
you do the iphone and android builds as version. 2.0, but leave the over the
air updates at the intervals we are doing now? I want to test it all on test
flight first before a public release". The iPhone's testers are TestFlight,
which every build already goes to. Android's have to be Google Play's
internal testing track, since `production` in eas.json sends a build to
every Play customer once Google's review passes ("It's all production now",
10 October 2026). So a second submit profile, `testing`, the same as
`production` but for Android's track. It could not simply go into main:
@expo/fingerprint hashes the whole of mobile/eas.json, so the profile
alone moved both phones' lines (measured: android 27d15e4d to e68219f9, ios
c16f1c0d to 45bce9d1), and from that merge on no update would have reached
a copy in the stores. Here it is applied with the rest of this folder, in
the build's checkout and in the testers' updates, so they carry the same
fingerprint as each other, and on release day it goes into main with the
others. Nothing else goes with it.

**android-usb-midi.patch, and why it waited** (applied for the Android build 1.89.36). Justin, 3 November 2026:
"let's build out the direct plug to the USB for android. I tried it and it
doesn't work." And of the iPhone, the same day: "I've already used my
iPhone and it does connect. It just says it's a Bluetooth connection and
not USB, even though it is USB." The two phones are not the same here. The
iPhone's half of the module has always listed every two-way MIDI port,
cable or Bluetooth, and since 1.87.32 it says which driver each one is on
(Apple's USB MIDI driver for the AM4's own USB-C and for a C2MIDI Pro
plugged straight into the iPhone, in his reports of 27 October 2026), so
the iPhone needs no build: an update (1.89.35) names a cable for what it
is, and Connect no longer opens Apple's Bluetooth screen when one is
plugged in and nothing else could be meant. Android's half opens Bluetooth MIDI devices only, found by a
scan, so a cable never lists, and listing it is native code: a build.

**What it moves, and what that costs.** FractalBleMidiModule.kt only, so
only the android line of `npm run fingerprint` moves; the iPhone and the
watch take the same updates before and after (`npm run fingerprint` with
the patch applied is the check: the android line alone). From the merge that applies it
on, an update made on main is made for the new Android build: Android
phones on Google Play's 1.89.3 (version code 14) keep the last update made
before that merge until they take the new build from Google Play. Because
only Android moves, it can ride the next build pair, or be an Android build
alone if Justin asks for one (the way 1.88.3 was an iPhone build alone);
it gives an iPhone build nothing.

**What the JavaScript expects of it, and why today's builds ignore it.** A
USB entry in the list is `{ id: 'usb:<vvvv>:<pppp>', name, transport:
'usb' }` (the vendor and product numbers in four lowercase hex digits,
with `#2`, `#3` for twins, in the order Android numbered them, so two of
one unit can swap ids after one is replugged; and `usb:name:<product>`
when Android gives no numbers; never Android's own device number, which
changes at every replug), and every Bluetooth entry gains `transport:
'bluetooth'`. `listsUsb()` answers true (the module's way of saying it
lists cables, as `pairsOnIOS27()` says Apple's fix is in); today's builds
have no such function, so `cablesHere()` in mobile/src/lib/bluetooth.js is
false on them and nothing on an Android copy mentions a cable.
`connect('usb:…')` opens the device with no Bluetooth check and no
permission, and says `connected` once its first port is open both ways;
pulling the cable says `disconnected` with reason `removed`, and a plug or
a pull sends the whole list again. Today's Android builds send `{ id:
<Bluetooth address>, name, rssi }`, with no transport and no `usb:` id, so
`isCable` in mobile/src/lib/bleAdapters.js never fires on them: the
JavaScript that uses the patch is on main from 1.89.35 and does nothing on
a copy without it.

**What was checked for free.** android-minified.yml runs on any pull
request that touches docs/pending/**: it applies every waiting patch in
this table's order and compiles a real minified Android build (R8 on), then
starts it on emulators, so the Kotlin is compiled at no Expo cost. web.yml
runs the whole suite a second time with the patch in, and test/mobile.mjs
tries it against the tree on every change. An emulator cannot plug a unit
in, so the cable itself first runs on Justin's phone, from the build.

**What goes with it in the build pull request, outside the patch:**

- the Android words, which an iPhone never shows: "or plug the unit in by
  USB cable" on No adapter found, and a hint for phones that need USB OTG
  switched on in their settings, both behind `Platform.OS` and on
  test/mobile.mjs's KNOWN list (no store text or screen an iPhone reads
  may name Android);
- Google's release notes and App access note (docs/app-store.md, *Later: a
  USB cable*), with nothing new in the Data safety form: no permission and
  no data;
- a What's new line with `only: 'android'`;
- and, if a cable has run on an FM9, Axe-Fx III or VP4 by then, that
  unit's line in shared/bluetooth-gear.mjs's TRIED_NOTES. No text names a
  unit as working by cable before it has.

No store-version key: the code exists only in the new build, so no update
can open it on an older copy. The FM3 stays out of it: its USB port is
serial (FM3-Edit's kind), not MIDI, so Android's MIDI service never lists
it, and a serial driver for Android is a project of its own (docs/later.md).

**watch-fill.patch, and why it waited** (applied for 1.89.0). Justin, 25 October 2026, with a
photo of the watch on an AM4: "On the VP4 and the AM4, can we make the watch
buttons bigger somehow to maximize the watch space? It's already pretty
small and we're only using about half the space.. on the FM3 and other
devices, it seems like it's good." The watch app is built into the iPhone
app, so it reaches a wrist only with the next iPhone build; it rides the
build that opens Bluetooth to customers, and costs nothing of its own. It
was compiled, its tests run and its pictures taken on GitHub's Mac before
it was parked here (watch.yml, dispatched on the branch, four rounds, the
last on 25 October 2026 after an independent review whose findings it
carries: the whole tile tappable, a lone tile full width, no word broken,
the FM3's page untouched). A watch that has not had the build keeps the old
page, which works as it always did.

Nothing goes with it outside the patch: it adds no feature (the same
buttons, bigger), so the Notes for App Review need no line for it. What's
New may say "On the Apple Watch, an AM4's or VP4's scenes and pedals fill
the screen."

**tablet-turns, logbox-android and shrink-resources, and why they waited**
(applied for 1.89.0, after Justin's yes to the build pair on 25 October
2026: "I approve all that"). Google Play Console's four suggestions for 1.88.0, which Justin
pasted on 25 October 2026 with: "R8 and the image fix are quick wins at
build time. The large-screen change is the one most worth doing for reach,
since a lot of guitarists keep a tablet on a music stand." They are meant to
ride the 1.89.0 build pair, which is being made anyway, so they cost no build
of their own. But they move the phones' fingerprints, which 1.89.0's would
otherwise leave alone (only the watch's moves, from watch-fill.patch), and
that is his to decide. Each is its own patch, so any one can be dropped by
deleting its file and its row. What goes with all three that is not in them:

- **Updates stop reaching the store copies already out there until they take
  1.89.0.** From the merge that applies any of them (the 1.89.0 build pull
  request) on, an update made on main is made for 1.89.0's fingerprint.
  Android phones on Google Play's 1.88.0 (version code 12) keep the last
  update made before that merge until they install 1.89.0 from Google Play,
  and that is longer than the build. All of them wait through Google's
  review and then Apple's (docs/app-store.md, *Submission day for 1.89.0*,
  step 15). Four in five then wait three quiet days or more at 20% (steps
  14 and 17). If the rollout is halted (*After it is out*, item 2), they get
  no fix by update until another build reaches them, where without these
  patches a halted 1.88.0 still takes updates. iPhones on TestFlight's
  1.88.3 (build 29) wait too, until build 30 is on TestFlight, except with
  logbox-android.patch alone, which moves Android only. Everything merged
  before that day still reaches them. iPhones on the App Store's 1.87.11
  lose nothing: they are held on update 1.87.60 until 1.89.0 anyway.
- **What said 1.89.0's phones stay "Unchanged" was reworded the day they were
  applied** (26 October 2026, in the build pull request), because it was no
  longer so: CLAUDE.md, the paragraph "And say
  so BEFORE a change that would need a build instead of an update" (and the
  same words under "Merge it yourself" and "THAT PULL REQUEST NEEDS JUSTIN'S
  YES"), and its "It is switched on for customers", whose copies on the
  current runtime (TestFlight 1.88.3 and Play 1.88.0) no update after that
  merge reaches; docs/expo-builds.md, the paragraph on the build pull
  request ("its phones' fingerprint says Unchanged"); docs/app-store.md,
  *Submission day for 1.89.0*, step 6, and the *After it is out* table's
  "Android halted | Nothing" row (halted, 1.88.0 no longer takes updates);
  mobile/src/lib/ble-rule.js, the comment's paragraphs WHY THE STORE
  VERSION ("moves the watch's line alone, so the phones' fingerprints stay
  where they are") and AND THAT PULL REQUEST WAITS FOR JUSTIN'S YES ("Its
  phones' fingerprint says Unchanged"); and the watch-fill row, which
  left the table with its patch ("every update keeps reaching every phone,
  before and after the build").
  The build pull request waits for Justin's yes either way; with these in,
  its fingerprint says it is a build too.
- **Google Play's release notes** (docs/app-store.md, *Google Play release
  notes, 1.89.0*) got one bullet for the three, last: "• Android tablets and
  foldables now turn sideways." The block had grown to 498 of Play's 500
  characters by then, so the Bluetooth and sign-in lines were made shorter
  to fit it (496), and the count over the block says so. Nothing goes in
  Apple's notes, because the iPhone app comes out the same.

**tablet-turns.patch, and why it waited** (applied for 1.89.0). Play's "Remove resizability and
orientation restrictions in your app to support large screen devices" quotes
one line of 1.88.0's manifest: MainActivity locked upright
(`android:screenOrientation="1"`), which app.json's "orientation": "portrait"
puts there. On an Android tablet, foldable or Chromebook on Android 12 to 15,
the app held sideways is an upright strip with black bars at its sides; a
tablet on 7 to 11 turns its whole screen upright instead. Android 16 and newer
already ignore the lock on a big screen, and iPads already turn every way. The
patch takes the lock out of the Android manifest and holds the app upright
from MainActivity when the screen is a phone's: a short side under 600 points,
the app's own TABLET_SIDE (shared/device-word.mjs), so the device the app
calls a tablet is the device that turns. It is measured on the whole screen,
never the window, so a tablet with the app beside another one is still a
tablet, and asked again at every fold and unfold. The plugin's comment says
why the screen and not the window, and why the lock leaves the manifest rather
than being lifted once the app starts.

Sideways, Play shapes itself by its own width, as it already does on an iPad
and an Android 16 tablet (mobile/src/lib/playShape.js: whole names and fixed
buttons from 621, four scenes and six pedals from 700, eight pedals from
936). The other pages stretch edge to edge, and work; centering them is an
update for later, and helps iPads too. The one thing a phone can see: held
sideways with auto-rotate on, the splash screen may show sideways for a
blink at launch before the app turns upright. A phone held upright, or with
auto-rotate off, sees nothing different.

What was checked for free, 25 October 2026: its test runs the plugin against
stand-ins for Expo's config plugins and the template's MainActivity, and
holds its line to TABLET_SIDE. `expo prebuild` in a copy of the app wrote a
manifest with no lock and a MainActivity with the rule, and a second
prebuild left it as it was. That MainActivity.kt, word for word, compiled
with no warning, with the Kotlin and Android Gradle plugin this React Native
uses (2.1.20 and 8.12.0), against React Native 0.86.3's own Android library
and Android 16 (API 36), with stand-ins for the two Expo classes it imports.
The iPhone settings `expo config --type introspect` reads (Info.plist:
upright on an iPhone, all four ways on an iPad) are the same as main's, and
both platforms bundle. What only a run shows is android-minified's, on this
patch's pull request: a phone emulator held sideways keeps the app upright,
and an Android 15 tablet shows it filling the screen sideways, upright, and
sideways again. Each look reads the hold back first, and the tablet is told
first to show an upright app as a strip, as a real Android 12 to 15 tablet
does: its emulator image would otherwise turn the whole screen for the app,
and a turned screen the app fills passes whatever the patch does.

**logbox-android.patch, and why it waited** (applied for 1.89.0). Play's "Your app uses deprecated
APIs or parameters for edge-to-edge" reads, by other apps' reports, every line
of the app's code, code that never runs included. Read the same way, 1.88.0's
code has six such places, none of them the app's own (a forecast: Play
Console's own list for 1.88.0 has not been seen here, and is what to check
this against): React Native's WindowUtil (enableEdgeToEdge, and its old
statusBarHide and statusBarShow), React Native's StatusBarModule, AndroidX's
splash screen 1.2.0, Material Components 1.13.0 (MaterialDatePicker), and
expo-image-picker's crop screen. The app already draws edge to edge correctly
(target 36 forces it, and App.js keeps clear of all four edges), and nothing
clears the notice today: React Native 0.88 still makes most of those calls,
and the splash library has no newer version. Material is the one the app can
take out. It is in the Android app only because Expo's developer error screen,
@expo/log-box 57.0.4, asks for it (its android/build.gradle). This leaves
log-box out of Android's autolinking (`expo.autolinking.android.exclude` in
mobile/package.json, which expo-modules-autolinking 57.0.16 reads for Android
alone), and Material goes with it, from Play's list and from the download. The
notice stays, for the other five.

What a store build loses: nothing. log-box's one Android class,
ExpoLogBoxPackage, gives React Native nothing unless the build is a debug
one made with EXPO_UNSTABLE_LOG_BOX switched on, so in a store build it was
already doing nothing. What a developer's build loses: on Android, a debug
build made with EXPO_UNSTABLE_LOG_BOX=1 shows React Native's own red error
screen instead of Expo's newer one; one made without it already did. The
iPhone keeps log-box, so its fingerprint stays where it is.

What was checked for free, 25 October 2026: Android's autolinking finds 24
modules with the patch and 25 on main, log-box the only one gone, and the
iPhone's still 28, log-box among them. expo-doctor passes (20 of 20), and both
platforms bundle. Nothing else among the app's Android libraries asks for
Material: not their build files and code under mobile/node_modules, nor the
published dependency lists of the image cropper
(com.vanniktech:android-image-cropper 4.7.0), RevenueCat (purchases 10.21.1
and purchases-hybrid-common 19.0.0) and React Native's own Android library;
the app's theme is AppCompat's. android-minified, on its pull request, builds
it, fails if a Material class is left in the built app, and lists what Play's
edge-to-edge notice will find, to read beside the six above and Play Console's
own list. Its test is in test/mobile.mjs: package.json takes no comment, so
the reason lives there and here.

**shrink-resources.patch, and why it waited** (applied for 1.89.0). 1.88.0 already has R8 fully on:
about 83% on each of Play's three measures (Play's line is 25%), and its code
9.0 MB, under Play's 10 MB line. Since September 2026 Play's R8 card has asked
other apps for two things more (quoted from another app's console,
github.com/Selftend/selftend/issues/2335, 11 September 2026; if Justin's card
says something different, this patch's reason changes): optimized resource
shrinking, which this turns on, and an Android Gradle plugin of 9.0 or newer,
which only Expo SDK 58 brings (its React Native, 0.88, uses 9.2.1), a bigger
upgrade for a build pair of its own. `enableShrinkResourcesInReleaseBuilds` in
mobile/app.json turns resource shrinking on, and
mobile/plugins/withR8Optimize.js writes
`android.r8.optimizedResourceShrinking=true` into gradle.properties, which
makes it R8's own: pictures and layouts that only unused library code asked
for go. The gain is small (all the pictures together are 0.58 MB of a download
of about 14 MB), and it takes one line off Play's card.

What it must not drop is anything looked up by name, which no shrinker can
see. The app's own pictures and sounds are found by name (by React Native,
expo-asset, expo-audio and expo-updates), and Expo's bundling writes a keep
list naming every one (res/raw/keep.xml: 61 names in 1.88.0's bundle, 59
pictures and 2 sounds). Three files Google Play's billing library carries for
Google's own services to read are named by nothing in the app, so the plugin
writes a keep file of the app's own for them. Everything else the app needs by
name is named in its manifest or theme (the launcher icon, the splash picture,
the runtime version), which counts as used.

What was checked for free, 25 October 2026: its test runs the plugin against
stand-ins, and `expo prebuild` in a copy wrote the line into gradle.properties
beside the two expo-build-properties writes, and the keep file. A small app
built with the Android Gradle plugin 8.12.0, R8's resource shrinking and Play
Billing 8.3.0 showed why both keep lists matter: without the app's keep file
the billing library's three files were gone from the APK, and with it all
three were there; and a picture named in a keep list stayed while one named
nowhere went, even though the code looked up a name made at runtime that
began the same way. android-minified, on its pull request, builds the real
app and fails if any name in either keep list is missing from it (tried on
itself with a name planted to be missing), and reads each emulator's minute
for crashes and for any missing resource a library reports, with the demo's
Play in the pictures (a picture React Native cannot find is drawn as
nothing without a word, so the keep-list check is the one that counts).
Drop this patch if that run shows a picture gone.

**ble-pair-ios27.patch, and why it waited** (applied for 1.88.3). Justin, 24 October 2026, with a
TestFlight crash report from 1.88.0 (28) on iOS 27.0.1: "iPhone App crashed
when trying to enable Bluetooth." The crash is inside Apple's screen, not
ours: `-[CABTMIDICentralViewController loadView]` builds its list from the
status bar's height, which iOS 27 no longer answers, so the table is NaN
points tall and Core Animation throws (CALayerInvalidGeometry, "CALayer
bounds contains NaN"). It is iOS 27's bug in every app that opens that
screen, however it is presented (so 1.87.11 on iOS 27 most likely has it
too: the forum's reports do not say which Xcode built them); Apple's
engineers confirmed it and posted the workaround
this patch uses (developer.apple.com/forums/thread/850584, FB25301268): hand
the screen a table before it loads, so its loadView never runs, then run its
viewDidLoad once by hand, which starts the search. Apple tested it with a
Bluetooth LE MIDI adapter, and other apps have shipped it.

The simulator has no CoreAudioKit Bluetooth screen, so nothing free can open
it. What is checked for free: the patch still applies (test/mobile.mjs), and
duo.yml applies every waiting patch before it builds, so the device build
with Xcode 27.1 compiles this one.

What goes with it that is not in it: until a build carries it, an update on
main keeps Apple's screen shut on iOS 27 (mobile/src/lib/bluetooth.js
pairScreenCrashes), with a line on the Bluetooth page saying why, and lists
any adapter that is already connected. The patch adds `pairsOnIOS27()`,
which reopens it. Bluetooth is the developer's alone, so nothing in the
store texts changes.

**photo-picker.patch, and why it waits.** Justin, 22 October 2026: "Where's
the space to enter a message and upload photos?" The note and the screenshots
go out by an update, with Paste a screenshot on the phone, because the phone
has no photo picker built in and expo-clipboard can read a copied picture. A copied screenshot is easy on an iPhone (Copy and Delete)
and awkward on Android, which has no Copy on its screenshot preview. The
picker is the one-tap way, and it is native, so it waits for the next build
pair. Checked against expo-image-picker 57.0.20's own plugin and manifest:
its manifest asks for CAMERA (blocked by the plugin's `cameraPermission:
false`) and READ and WRITE_EXTERNAL_STORAGE up to Android 12 (already
blocked in app.json); the picker it opens is the system's own (Android's
photo picker, or Google Play's copy of it on older phones), which needs
neither, and on iOS 14 and later PHPicker hands over only what was picked.
No permission is asked before it opens. test/bluetooth.mjs holds the camera
and microphone to off whenever the package is in the app.

What goes with it that is not in the patch: the next version's Notes for App
Review and What's New say that a bug report can carry screenshots chosen
from the phone's photos (Apple's 2.3.1(a)), and the App Store privacy label's
Photos or Videos row (docs/app-store.md, added 22 October 2026) is already
the answer for it. Google Play needs no new permission declaration.

**r8.patch, and why it waits.** Google Play, October 2026, on 1.87.11:
"DEX code optimization is below our threshold … Obfuscation (3%) … Fix by Feb
2027." Google: "From February 2027 … You will need to achieve a minimum of 25%
optimization, obfuscation and shrinking for any app uploads to Play Console"
(support.google.com/googleplay/android-developer/answer/17492799), and a title
below it "may see reduced app visibility and publishing capabilities". Only a
new store build carries it, because R8 runs when the app is compiled; an
over-the-air update cannot change the score either way (the JavaScript is not
DEX). The app's DEX is about 41 MB, four times Play's 10 MB line, so the rule
applies.

What android-minified showed on 16 October 2026 (#717): obfuscation 82.8%,
optimization 82.4% and shrinking 82.7% in the bundle's own r8.json (Play
wants 25%); the DEX down from about 41 MB to 8.7 MB; the deobfuscation map
inside the bundle; the app started on a phone and on a sideways tablet, still
running a minute later with nothing in the log about missing code. And one
surprise: a build without the database rule came out byte for byte the same
as the build with it, because R8 8.12 (the one this React Native's Android
tooling brings) keeps that constructor anyway, and expo-modules-core's own
rules already keep Records whole. The three rules are kept all the same:
they are what Expo 58 ships, and they cost nothing. The fourth rule came
out of a read of everything a minute cannot reach (buying and restoring, an
over-the-air update arriving and launching, Bluetooth, sound, the server and
the relay link, checked against the build's mapping.txt and DEX): nothing
there breaks, but an Expo error code is made from its class's name, and R8
renames the class, so a failed native call would say ERR_A or ERR_F. Nothing
in the app checks those codes; the rule is for the logs. Before applying the
patch, read the latest run of android-minified on its pull request again:
the scores, the minute on each emulator, and the check catching the crash it
makes on purpose. After the Play release, check App
bundle explorer for the three percentages; the deobfuscation map rides inside
the .aab, so nothing is uploaded by hand. Expo SDK 58 does all of this by
default, so an upgrade to 58 replaces this patch (drop the plugin and the
rules then).

**watch-channels.patch, and why it waits.** Justin, 13 October 2026: "Can
I add the tap to hold on the effects switches on the watch where you can
switch through the channels?" — and, before agreeing to it, "as long as it's
not gonna make it so it holds off on future over-the-air updates". It does
not: the watch app is native, so the hold reaches a wrist only with the next
iPhone build, but nothing in this patch moves the Android or iOS
fingerprint, so a build carrying it takes the same updates as the copies
already on phones, and so do they. It was compiled and its pictures taken on
GitHub's Mac before it was parked here (draft pull request #702, closed
unmerged): the watch app, the iPhone app with the watch inside it for the
simulator and for a real device, the watch's own tests, and a picture of a
pedal's channels open (mobile/watch-ci/screens.sh, channels.png).

**The two patches together move the phones.** watch-name.patch changes the
watch's displayName in mobile/targets/watch/expo-target.config.js, which both
phones' fingerprints include. A build with both is a build whose updates no
longer reach the copies already on phones until they take the store update.
A build with only this one keeps every phone on the same updates. They share
no file and apply in either order.

One thing goes with it that is not in the patch: the next version's Notes
for App Review and What's New say that holding a pedal on the watch opens
its channels (Apple's 2.3.1(a): a new feature is described in the notes).

Written again on 13 October 2026 over the tap deadline ("a scene tap that
can't get through is dropped"): a channel picked on the wrist goes with the
moment the phone heard it, `writeChannel(cmd.id, cmd.channel, receivedAt)`,
and is dropped like any other tap that cannot land in time. Nothing else in
it moved.

**watch-name.patch, and why it waits.** Justin, 12 October 2026, about "the
Fractal app": "a fractal app is probably gonna confuse people to think it's
made by fractal, which would be like the FM3 edit." The phone, the browser
and the computer were renamed by an update that day; the watch could not
be, because its name is built into the iPhone app. Because the change moves
the fingerprint, the new tips reach only the build that carries the new
name, and the copies already on phones keep "tap Fractal", which is what
their watch still says. Settings' metronome line already says "while the
Fractal Remote app is open on the watch", so it needs nothing.

One thing goes with it that is not in the patch, because the text it would
change is a record of what was sent: the next version's Notes for App Review
start from the 1.87.11 block in docs/app-store.md, which says "open Fractal
on the watch" (as the 1.86.83 block does). The new notes say **open Fractal
Remote on the watch**.

test/mobile.mjs fails while the watch is called anything but Fractal Remote
and this patch is not here, and holds the tip's "tap …" to the watch's name
either way.

The last patch before this one, `bluetooth-beta.patch`, went into
1.87.1 on 10 October 2026, when Justin said "If Bluetooth is ready, let's get
it submitted": Bluetooth (beta) for everyone who has unlocked the app, with a
beta note, the parts and how they plug in, and the setup guide at
fractal.newbold.cloud/bluetooth.html. What it carried, and why each part is
the way it is, is in that change's pull request and in the comments of the
files themselves (mobile/src/lib/bluetooth.js, bleWire.js, bleLink.js,
mobile/src/screens/Bluetooth.js, shared/bluetooth-gear.mjs). The next day,
11 October, it went back to Justin's account alone, by an update ("I just
feel like it's not ready to have public"); the guide moved to
bluetooth-guide.html, and CLAUDE.md says how it is gated.

Still true from the work it carried:

- **Decided, 9 Oct: the unlock check over Bluetooth stays as it is for now.**
  It fails open, like the rest of the app: a phone may drive a unit over
  Bluetooth when it has paid OR when the store cannot answer (no signal, the
  store not reached yet, nothing to sell, or a copy that cannot take
  payments, such as the APK on GitHub). Justin chose this ("Leave it as is
  for now") over requiring a remembered "paid" answer. Ask again only if he
  raises it.
- Left alone, with the reason: the FM9's and Axe-Fx III's extra blocks
  (Amp 2, Cab 2, Drive 3 and so on) do not show as pedals over Bluetooth.
  The fix needs their block numbers, which are not in this repository and
  nobody here has either unit to check them against; a wrong guess could put
  an output block on the pedal board.

**And the app's view of MIDI made afresh (added the same day).** Justin's own
log: a copy open since the day before listed no adapter through six trips to
Apple's screen, and the copy opened after a force close listed it at once.
The patch adds `renews` and `renew(hard)` to the module: a new MIDI client and
ports, and with `hard` a `MIDIRestart()` too. The phone's half (lib/bluetooth
`renewMidi`, merged and inert) asks for it when Apple's screen closes with
nothing connected that the app can see. Whether either brings a port back in
a process whose view has gone stale is not known; the log line "MIDI made
afresh" says what each did.

**watch-tuner-on-unit** (28 December 2026). The app can show the tuner on the
unit alone (mobile/src/lib/tunerWhere.js, open to everyone since 3.0.74), and
then sends the watch no note. The Wear OS app has the words since its 3.0.1;
the Apple Watch says "—" and "Play a string" over a tuner that is on, with
Stop tuning under it, until a build carries this. Swift only: one optional
field in the tuner's picture (`onUnit`, which the iPhone sends already), one
sentence and a test. NOT SEEN ON A WATCH.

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

GOOGLE PLAY WANTS SOMETHING FOR IT BEFORE THE BUILD CAN BE RELEASED, and it is
Justin's: the service's type declared in Play Console, with a short video.
docs/wear/README.md, *Before the phone build that wakes for the watch*, has
the words and what to film. If Google refuses it, the build goes without this
patch and nothing else changes.

mobile/wake-check runs it: on a pretend Android with a pretend clock (unit),
and the real app on emulators of Android 12, 14 and 16
(.github/workflows/wake-check.yml), locked, in Android's deepest sleep, and
tapped from a pretend watch. NOT SEEN ON A PHONE WITH A WATCH. What only that
can show: Google's delivery of a tap to a phone long asleep, a maker's own
battery rules (Samsung's above all), and what an hour costs.

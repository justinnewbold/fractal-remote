# The Wear OS watch app: what it is, and what Justin does to get it out

The Android watch's Fractal Remote. It does what the Apple Watch app does,
on a Wear OS watch (a Pixel Watch, or a Samsung Galaxy Watch4 or newer)
paired with an Android phone that has Fractal Remote 3.0 or later. It goes
out with 3.0.

The first half of this page says what it is and how it gets to Google Play.
The second half, *What Justin does*, is every step that is his, in order,
as clicks in Play Console and GitHub. Nothing in it asks for a key, a
password, a file on his computer or a new Google robot.

## What it is

- **Its own app on Google Play, under the same listing.** Unlike the Apple
  Watch's, it is not carried inside the phone app. It is a second bundle on
  the same Fractal Remote listing, on a Wear OS track of its own. Play offers
  it on a watch paired with a phone that has Fractal Remote.
- **It works through the phone.** The watch talks to the Fractal Remote app
  on the phone over Google's watch link, and the phone talks to the unit as
  it always does (Bluetooth, a USB cable or a computer). The watch never
  talks to the unit, and has no sign-in of its own.
- **Keep the Play screen open on the phone, and the phone unlocked.** The
  watch works while the phone app is open on Play. Closed, locked, or with
  another app in front, the watch says to open it: Android stops the app
  then, cuts its connection to the computer and holds its clocks, so
  nothing the watch asks can be done. (Until phone app 3.0.76 the phone
  still answered "Play is listening" there, so the watch drew live tiles
  and lost every tap: 28 December 2026.) An Android phone is not woken by
  the watch the way an iPhone is, until the build that carries
  docs/pending/wear-wakes.patch: from it on the phone keeps the app going for
  the watch while it is locked or another app is open, for an hour after
  either was last used, with a switch on the watch's page in Settings
  (docs/pending/README.md, *wear-wakes*, says how).
- **Android phones only.** A Wear OS watch paired with an iPhone cannot use
  Google's watch link, and the watch says so. And phones, not tablets: a
  Wear OS watch pairs with a phone, so an Android tablet shows none of the
  watch's rows.
- **Every account, since 2.7.23 (12 December 2026).** "Yes switch the watch
  on for all users" (Justin). The switch `WEAR_WATCH_FOR_EVERYONE` in
  mobile/src/lib/features.js is true, merged BEFORE the 3.0 build was
  started (step 11), so the build carries it switched on. Until then the
  watch's rows on the phone, its tip on Play and the link itself opened
  only for his account (the sign-in kept on the phone). That switch going
  back to false in an update is the way to shut it again in a hurry, and
  it is his account's only that day. What the wrist shows then, for every
  account but his: "Open Fractal Remote on your phone, on the Play
  screen", even while the phone is on Play. The watch has no sentence of
  its own for a shut account yet; that would be a later watch release.
- **No Expo build is spent on the watch.** The watch is built and sent by
  GitHub (.github/workflows/wear.yml), for free, from the wear/ folder. The
  phone's half rode the 3.0 Android build pair, which happened anyway (it
  waited as docs/pending/wear-link.patch, which moved the Android line
  only, and is mobile/modules/fractal-wear in main since release day for
  3.0.0, 12 December 2026).

## What it does, page by page

Swipe up or down, or turn the crown or the bezel, to move between pages.
Their order, and which are hidden, follow the phone's choice (Settings →
Help → Wear OS watch → Watch pages), as on the Apple Watch. A swipe from the left
edge closes a sheet, and on the pages goes back to the watch face.

- **Scenes.** Four or fewer fill the screen; more scroll. The lit one is
  green. A tap changes the scene.
- **Pedals.** The preset's blocks, up to twelve, on or off at a tap.
  Holding a pedal opens its channels, A to D. Where the phone offers quick
  edit, holding opens quick edit instead: the channels in a row and the
  block's knobs in a list under them. Tap a knob, then turn the crown or
  the bezel to turn it. The line under the pedals says which a hold does.
- **Presets.** The preset's number and name, the scene in green, and
  Previous and Next.
- **Tempo.** The tempo, Tap (where Play has Tap), and Wrist metronome: a
  buzz on every beat and the edge of the screen lit, while the metronome is
  on on the phone and the watch app is open.
- **Tuner.** "Off" and Start tuning; then the note, a needle, how far off,
  and Stop tuning. It never starts by being swiped to, and stops when its
  page is left unless the phone says to keep it on.
- **The waiting page**, when there is nothing to show: open Fractal Remote
  on the phone, on the Play screen; the phone is not connected to the unit
  yet; update the watch app; install or update Fractal Remote on the phone
  (with Open on phone); or that it works with an Android phone.

The screen stays on by itself only while the tuner is on or the wrist
metronome runs. Everything else follows the watch's own screen timeout.

On the phone (Android only, and only where the watch is open to the
account): Settings → Help → Wear OS watch (what it does, how to get it on
the watch, Watch pages), and Settings → Metronome → Tap on the watch.

## How it is built and sent

- **Every pull request** that touches the watch runs wear.yml: the watch's
  own tests, a picture of every page on a small round, a large round and a
  square watch (the `wear-screens` artifact), the release bundle checked
  (a watch app, the phone's companion, 64-bit, signed), and the app run on
  a Wear OS emulator, whose pictures are the ones for Google Play (the
  `wear-play-screens` artifact). A pull request is signed with a throwaway
  key and can send nothing.
- **Sending a release** is Run workflow on wear.yml from main with **send**
  ticked. The run takes the phone app's own Android signing key from Expo
  with the EXPO_SECRET token the other workflows already use, signs the
  watch with it, keeps the signed bundle in the run (the
  `wear-release-bundle` artifact, for 30 days), and sends it to Google
  Play's **Wear OS internal testing** track. It never sends to production:
  that stays Justin's click in Play Console.
- **Which Google robot.** The listing robot that play-text already uses
  (the GOOGLE_PLAY_KEY secret), once it has one more tick in Play Console
  (step 1 below). That tick is for the whole app: it lets the listing
  robot release to the phone's testing tracks too (never production). If
  Google says a tick is missing, the run says which, and where, and that
  the bundle is in the run's artifacts to upload by hand.
- **The same key as the phone matters.** The watch and the phone only talk
  to each other when both come from Play with the listing's one signing
  key. So a watch app put on by hand will not find a phone app from Play,
  and the internal testing tracks are the way to try it.
- **Its version** is wear/version.json (3.0.2 since 28 December 2026: a phone that
  answers nothing is said so, in place of pages that look live; 3.0.1 the
  same day, which finds its phone by itself when Google's list is late;
  3.0.0 to start), and it moves one
  step in the last place for each watch release (Claude does that in the
  pull request). Its version code is worked out from it so it never meets
  a phone's: 3.0.0 is 350300000.

## What Justin does

### Once, before the first send

(These three are Jobs 1, 4 and 5 of docs/play-console/sheet-1-setup.txt,
the sheet of clicks written for GrokBot on 12 December 2026.
**ALL THREE WERE DONE THAT DAY**, by the assistant, and what it found is
written into the steps: the tick is called "Release apps to testing
tracks"; adding Wear OS applies at once, with no Manage button and no
choice of track (Wear OS gets its own tracks by itself now); and with
"Wear OS only" chosen, the internal testing page was already there, with
no Create track to press. His list "Testers" (one tester) is ticked on
the phone's internal track and on the watch's. Still his: the join link
in step 3, which the assistant could not read.)

**The PHONE app does not use a testing track.** "I don't want to do an
internal testing track. Why are we doing that?" (Justin, 12 December
2026.) The phone's own internal testing track read "This track is paused"
(Inactive, with 2.0.0 on it) that day, and it stays as it is: he does not
start it again, and he joins no tester link for the phone. Android 3.0
goes to Google Play itself (production) on release day, and his phone
takes it from there like any customer's. What follows is about the
WATCH's track only, which Google's own list for Wear OS asks for (step 2),
with only his own account on it.

1. **Give the listing robot one more tick.** Play Console → Users and
   permissions → fractal-remote-listing@fractal-remote.iam.gserviceaccount.com
   → App permissions → Fractal Remote → tick **Release apps to testing tracks**
   → Apply → Save changes. That lets GitHub put the watch on a test track. Know what the
   tick covers: it is for the whole app, so the listing robot could then
   also put a release on the PHONE's internal, closed and open testing
   tracks, not only the watch's. It still cannot put anything into
   production, and nothing GitHub runs sends it anywhere but the watch's
   track. If you would rather it could not, say so and a robot of the
   watch's own is set up instead (see *For whoever works on it*). (Skip this and
   every send stops there, with the bundle in the run to upload by hand:
   step 5.)
2. **Add Wear OS to the app.** Play Console → Fractal Remote → Test and
   release → Advanced settings → **Form factors** → Add form factor →
   **Wear OS**. It applies at once, and Wear OS gets testing tracks of
   its own by itself (the "Wear OS only" choice on each testing page;
   Play no longer offers a choice of track, though one of Google's help
   pages still describes one). The Wear OS row then lists three things to
   do: pictures (step 9), a release on a testing track (step 4), and the
   opt-in, which is locked until the first two are done. Do not opt in to
   the Wear OS review when it unlocks (step 12 says when).
3. **Put himself on the watch's testers.** Test and release → Testing →
   Internal testing → choose **Wear OS only** in the list at the top
   right → Testers → tick his testers list (or make one with the Google
   account his watch uses) → Save. Copy the **join link** on that page
   (Copy link). Google says the link shows only once the app is
   published (it is), and that it can take some hours after a track's
   first release, so it may not work before the first send.

### Each time the watch goes to testers

4. **Send it**, once Android 3.0 is live on Google Play (a watch with no
   3.0 phone beside it only says to update the phone, and while Google is
   reviewing the Android build the watch is not sent: step 5).
   GitHub → the fractal-remote repository → Actions → **wear**
   → Run workflow → Branch: **main** → tick **send** → (What testers read,
   optional) → Run workflow. It takes about a quarter of an hour. Green
   means it is on Wear OS internal testing; testers get it once Google has
   made it ready, which can take a few hours.
5. **If the run goes red,** its summary says why in plain words. The ones
   that need him:
   - *A tick is missing*: do step 1, then step 4 again. Or upload it by
     hand: open the run, scroll to **Artifacts**, download
     **wear-release-bundle**, unzip it, then Play Console → Test and release
     → Testing → Internal testing → choose **Wear OS only** at the top
     right → Create new release → drop the .aab in → Next → Save → Start
     rollout.
   - *Play has no Wear OS track*: Wear OS is not among the form factors
     (step 2), or Google has named the track otherwise; the run lists the
     names Play has.
   - *Google is reviewing something else*: the watch was not sent, and
     that review goes on. Run step 4 again once it is over (Play Console →
     Publishing overview, under Changes in review). Or tick **Send it
     even while Google is reviewing something else** with **send**:
     Google then cancels that review and sends it again together with
     the watch (if the run then says the watch is waiting to be sent,
     both go only once Send changes for review is pressed). Fine for a
     form (Data safety); not while an Android build is in review, which
     would go back to the start of the queue.
   - *Waiting to be sent*: Play Console → Publishing overview → **Send
     changes for review**.
   - *Expo would not hand over the signing key*: tell Claude. It is fixed
     on GitHub's side without him touching a key.

### Trying it on the wrist

6. **The phone needs 3.0 too**, from Google Play itself once Google has
   approved it (no testing track for the phone: the note over step 1),
   signed in with his own account. A phone app from an APK file will not
   talk to a watch app from Play.
7. **Join and install.** On the phone, open the watch's join link (step
   3), signed in to Play with the same Google account as the watch, and
   Accept. There is no link to join for the phone.
   Then on the watch: Play Store → search Fractal Remote → Install. Or on
   the phone: Google Play → Fractal Remote → the arrow beside Install →
   choose the watch.
8. **Use it.** Open Play on the phone and leave it open, then open Fractal
   Remote on the watch.

### The pictures for Google Play

9. **Pick the watch screenshots.** From a green wear.yml run: Artifacts →
   **wear-play-screens** (square pictures of the real app on a Wear OS
   emulator: Scenes, Pedals, Presets, Tempo, Tuner and Quick edit). Say
   which to use. They go in Play Console → Grow users → Store presence →
   Main store listing → **Wear OS** screenshots → Add assets (or Claude
   adds them from GitHub once that is built, on his word, never in place
   of one already there). Play needs at least one before the watch can go
   past testing. If the emulator run had no pictures, say so: they can be
   taken from his own watch instead.
10. **Say yes or no to the Description sentence and the review note**
    (store/google-play/wear-drafts.md). The Description changes only when
    he asks.

### Before the 3.0 build is started

11. **Say the word, and the watch is switched on for every account.** DONE
    12 December 2026 (2.7.23): "Yes switch the watch on for all users".
    Claude turned `WEAR_WATCH_FOR_EVERYONE` to true, with its What's new
    line, in a pull request merged before the 3.0 build pair was started. It has to be
    in the build: Google's reviewer is not on his account, and a freshly
    installed app runs the copy built into it on its first launch, so with
    the switch off in the build the reviewer's phone sends the watch nothing
    and the watch only waits. Turning it on later by an update, on a build
    Google has already reviewed, is what Google forbids. It changes nothing
    on any phone without 3.0: no phone out today has the watch's half.

### Release day for the watch (after Android 3.0 is live on Google Play)

12. **Never before Android 3.0 is live.** Until then a phone from Google
    Play lacks the watch's half, the reviewer's too, and the watch would
    only ever say "Install or update Fractal Remote on your phone". The
    pictures (step 9) have to be in first. Then, in this order:
    1. Play Console → Advanced settings → Form factors → Wear OS →
       **opt in** and agree to the Wear OS review.
    2. Paste the review note (wear-drafts.md) into App content → App
       access → Any other information, if it did not go in with the phone's
       own 3.0.
    3. Test and release → Testing → Internal testing → **Wear OS** → the
       release → **Promote release** → Production → Start rollout. Google
       reviews it; the result shows under the Wear OS form factor, with an
       email if it is refused.
13. **If Play insists on a closed test first** (one of Google's pages says
    so, another does not; Play Console's own list under Wear OS, read on
    12 December 2026, asks only for "a testing track", which the internal
    one may be), that is his to decide: it would be the one
    exception to "no closed testing", for the watch only. On his yes, make
    a closed Wear OS track with just his email, upload the same bundle
    there by hand (step 5's way), and promote from it. Claude's send only
    ever writes internal testing.
14. **If Google refuses the watch,** the phone can be held up by it: a
    refused Wear OS bundle can block listing changes. Tell Claude; the cure
    is a fixed watch release, or replacing the watch's release with an
    empty one.

### Before the phone build that wakes for the watch

The next Android build carries docs/pending/wear-wakes.patch, which keeps the
app going for the watch with the phone locked. It uses a kind of service that
Google Play wants declared before a build with it can be released: Play
Console → Policy and programs → App content → Foreground service permissions.
No tool here can do it (Google has no interface for that page), so it is
Justin's or GrokBot's, once the build is in Play's library:

- **Type:** Connected device.
- **Use case:** Continuous data transfer to an external device.
- **What it does:** "Fractal Remote is a remote control for guitar amp
  modelers. The player connects their unit to the phone inside the app, over
  Bluetooth or through a computer. When they lock the phone or open another
  app, this service keeps that connection open so their Wear OS watch can
  switch scenes and pedals on the unit. It runs only while a watch with the
  app is paired, ends an hour after either was last used, ends when the app
  is opened or swiped away, and can be switched off in Settings."
- **If it is delayed or stopped:** "The player is on stage with the phone in a
  pocket. A tap on the watch would not reach the unit, so the sound would not
  change when it has to."
- **The video,** about half a minute, filmed with another phone, in one take:
  1. Fractal Remote open on the Bluetooth page. Tap Connect, and Play comes up
     with the unit's scenes. (Google wants the connecting shown inside the
     app, never in the phone's own settings.)
  2. Lock the phone and put it face up on the table.
  3. Tap two scenes on the watch, with the unit's own screen changing in the
     picture.
  4. Unlock the phone: Play shows the same scene.
  5. Settings → Help → Wear OS watch, and the switch, Watch works with the
     phone locked.
  Put it on YouTube as Unlisted and paste the link. The unit is seen only in
  this private video, as in the one for Apple.

**Getting that build onto the phone to film it,** before anything is public
(29 December 2026; Google's own help page, answer 9844279, *Latest releases
and bundles*, "Download a signed, universal APK": it is "signed with the same
app signing key used by Play App Signing for your app", which is what the
watch app from Google Play needs to talk to it). GrokBot's or Justin's; the
first two steps are docs/play-console/sheet-3-film-build.txt, handed to him
for GrokBot on 29 December 2026:

1. Play Console → Test and release → Production → Create new release →
   Upload, and choose the build's .aab file (downloaded from the build's own
   page on expo.dev, signed in; its id is in docs/expo-builds.md's row, and
   Expo keeps the file 30 days). Save it as a draft and go no further.
   Nothing goes to anybody from a draft.
2. Test and release → Latest releases and bundles → the new version →
   Downloads → Signed, universal APK.
3. Open that file on the Android phone and install it. It goes over the copy
   from Google Play, which has the same key, and keeps the sign-in.
4. Film, then fill in the declaration above and carry on with the release.

NOT KNOWN: the page does not say whether that download is offered for a
bundle that is only in a draft. If it is not there after step 1, say so here
and stop: never publish to get at it. Not internal app sharing, which signs
the app with a key of its own (answer 9844679), so the watch would not find
it. And if Google refuses the declaration, the build goes again without
wear-wakes.patch, which is another Android build and Justin's yes.

And with the watch's next release after that build is live: its waiting page
says "with the phone unlocked" (Words.kt KEEP_PLAY_OPEN), which is then only
true of an older phone app.

## What only a real watch can show

None of this has run on a watch. On GitHub the app itself has run on a
Wear OS emulator (wear.yml's emulator job: every page opened and seen to be
on the screen, flicked through by a finger's swipe, quick edit opened and
closed again), and the watch's own tests swipe through every page and swipe
each sheet shut on three watch shapes. In the emulator's third run (11
December 2026, its animations left on as a watch has them) a swipe to the
right closed quick edit and landed on Pedals, and a swipe to the right from
the pages left the app; the back button was not needed for either. One
thing to feel on a real wrist: on the emulator quick edit closed on a slow
swipe (0.7 s) and not on a quick one (0.2 s) sent by the test machine,
where the pages took the quick one. The job says which closed each, every
run. An emulator has no phone beside it
and no wrist, so these are still checked on his watch, paired with his
Android phone: the phone's app from Google Play itself, the watch's from
its Wear OS internal testing track:

- The watch finds the phone, and "Install or update Fractal Remote on your
  phone" with Open on phone, on a phone without 3.0.
- How quickly the watch follows Play, and whether four pictures a second
  keep up over Bluetooth.
- A tap on the watch landing on the unit within about a second and a half;
  and with the phone locked, or another app in front, the first tap
  bringing up "Open Fractal Remote on your phone" rather than lighting a
  tile that goes back. From the build that wakes for the watch: a tap landing
  with the phone locked for a minute, for a quarter of an hour (the first may
  not; the next should) and past the hour; and the phone's battery over a set.
- The crown or the bezel turning a knob in quick edit: how far one full
  turn of the knob takes (about three turns of the crown, a guess), the tick
  felt each step, and a Samsung watch's turning bezel.
- The buzz on every beat at 60, 120 and 240 BPM, and the edge light, on a
  round and a square watch.
- A swipe from the left edge closing every sheet, and leaving the app from
  the pages.
- The splash, the hold on a pedal (450 ms, as on the phone), the long names
  on a small watch, TalkBack reading the knobs.
- The battery over a set with the tuner or the metronome keeping the screen
  on.
- Out of the phone's reach, and on an account the watch is shut for, the
  watch says "Open Fractal Remote on your phone, on the Play screen": the
  same sentence as for a phone app that is closed. It has no sentence of
  its own for either yet.
- Google's Wear OS review itself, with the reviewer on the demo.

## For whoever works on it

- The design is the 11 December 2026 Wear OS work; the code says the rest:
  wear/ (the watch, Kotlin and Compose for Wear OS), shared/wear-link.mjs
  (the names both sides share), mobile/modules/fractal-wear (the phone's
  native half, in main since release day for 3.0.0), mobile/src/lib/wearHere.js (the phone's switch and words),
  scripts/wear-keystore.mjs and scripts/wear-release.mjs (the key and the
  send).
- **The signing key's override**: if Expo's way to hand over the key ever
  stops working, the four repository secrets WEAR_KEYSTORE_B64,
  WEAR_KEYSTORE_PASSWORD, WEAR_KEY_ALIAS and WEAR_KEY_PASSWORD win when set.
  Never ask Justin for them while Expo's way works.
- **The robot's override, and the narrower way**: a WEAR_PLAY_KEY secret
  wins over GOOGLE_PLAY_KEY when set. A robot of the watch's own, given
  only "Release apps to testing tracks" on Fractal Remote, keeps the listing
  robot from ever being able to release to the phone's testing tracks. It
  is a robot to make and a key to put in a secret, so it is not in his
  steps; set it up only if he asks for it.
- **The crown scrolls the waiting page, and turns pages everywhere else.**
  On the pages themselves the crown and the bezel move from page to page
  (the pager's own snap), so the rows of a page that scrolls past one screen
  (eight scenes, six pedals, a long Tempo page) are reached with a finger.
  Quick edit's crown turns its knob. The waiting page, which is not in the
  pager, scrolls with the crown.
- **Known gap when this page was written**: the Wear OS screenshots mode
  for play-text is not built. (The watch's two Settings rows, Watch pages
  and Tuner on your watch, say "your watch" and "your phone" on Android:
  lib/wearHere `wearWords`.)

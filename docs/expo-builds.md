# Expo builds used, month by month

Justin gets **15 iOS and 15 Android** Expo builds a month. A build is only
started when he says yes (CLAUDE.md), and iPhone and Android are always
built together.

Add a row every time a build is started, including one that fails after
being queued: it still used a slot.

The one exception so far: 1.88.3 on 24 October 2026, iPhone only, because
only the iPhone's fingerprint moved and Justin asked for "the iPhone
build". When Android's fingerprint has not moved, an Android build would be
the same as the one already in the store, and Android keeps taking updates.

**The build that opens Bluetooth (beta) to customers says so in its row**,
in these words in What it was for: "Bluetooth (beta) for customers". Write
them in that row alone, the build whose review notes describe it, and only
for a build that opens it on every phone the row built. It is one build
pair, one row built on both phones, and the threshold is set on both
phones together: the test refuses an opening marked on one phone alone, a
split row (one phone's build marked, the other's of the same version not),
and a threshold set on one phone only. If a one-phone opening is ever
wanted, the rule in test/ledger.mjs is changed first, on purpose, and says
why. test/bluetooth.mjs
reads every row against the rule in mobile/src/lib/ble-rule.js: until a row
says it, every build here has to stay closed to a customer on both phones;
once one does, `BLUETOOTH_FROM_STORE` has to be set for each phone that row
built and has to open on that row's version, so no later update can set it
back and take Bluetooth away from the copies that were reviewed with it.
The opening build's row is written in the first pull request after the
build is started, before any other merge. A ledger-test failure that names
the threshold and this app's version in the meantime means one of two
things: if a build was started from that threshold, the row is missing, and
the fix is the row, never moving the threshold; only if no build was ever
made from it is the threshold set back to null, or moved with the version.
The pull request that writes the row also sets `OPENED_AT` in
test/ledger.mjs to that build (its version, and the threshold on each
phone), and the test fails until it does. From then on the row, the
threshold and the pin each hold the others, so a later change cannot take
the row out and set the threshold back together without undoing all
three.

The pull request that sets the threshold, the build pull request, is merged
only after Justin's yes to the build and right before the pair is started,
never on green alone: its fingerprint moves on both phones and the watch
(the waiting patches applied in it, 26 October 2026), and its merge puts a
public APK that opens Bluetooth on the Releases page (CLAUDE.md says why).
From that merge on, updates made on main reach only 1.89.0 copies: phones
on TestFlight's 1.88.3 and Play's 1.88.0 keep the last update made before
it until they take 1.89.0 from the store.

**A build that opens Edit over Bluetooth to customers says so too, and
names its units**, in these words in What it was for: "Editing over
Bluetooth for customers: " and the units that build opened, by the names
the Bluetooth page gives them, as
"Editing over Bluetooth for customers: AM4, FM3".
Each unit opens on its own row, the build whose store version opens that
unit: the AM4 and the FM3 can open in one version, and the FM9 and the
Axe-Fx III stay closed and open in a later one of their own, with a row of
their own then. The list is the names alone (AM4, FM3, FM9, Axe-Fx III),
parted by commas or "and", and ends at the next full stop or bracket; the
words with no list after them, or a name that is not one of those (the VP4
has no Edit over Bluetooth), fail the test. The same rules as Bluetooth's
hold each unit, with its own switch and its own pin: its entry in
`EDIT_FROM_STORE` in mobile/src/lib/ble-rule.js, null until the build pull
request sets that unit to the build's version on both phones, and its entry
in `EDIT_OPENED_AT` in test/ledger.mjs, set in the pull request that writes
the row, for every unit the row names and no other. A unit the row does not
name stays null, or keyed to a later store version of its own. Until a row
names it, Edit over Bluetooth on a unit is Justin's account's alone, on
every copy, by update.

**That pair, 1.89.0, is started with the Send box unticked**, the one build
where it is: platform `all`, profile `production`, and "Send it to
TestFlight, and to Google Play production" left off. Ticked, Android would
go straight to Google's review before its release notes and App access note
are in. The iPhone then goes to TestFlight with a second run
(platform `ios`, "Skip building; send the last build that succeeded"),
which spends no slot, and Android is uploaded by hand in Play Console.
docs/app-store.md, *Submission day for 1.89.0*, has the steps; the row says
how each phone was sent.

**And on the day a build goes live in a store, move its number in
`public/store-versions.json`** (`ios` for the App Store, `android` for Google
Play), in its own pull request, that day and not before: live means
"Ready for Distribution" on the App Store, and rolled out on Google Play's
production track, not just sent for review. The phone app reads that file
once a day and tells a phone whose store copy is older that a newer one is
in the store (mobile/src/lib/store-rule.js). A number moved early sends
people to a store that does not have it yet; one never moved leaves the old
copies, which stop getting updates once the new build changes what an update
needs, with nothing telling them. It said 1.87.11 for both from 13 October
2026, and says 1.90.0 for both since 10 November 2026: the App Store's
number moved on 9 November, and Google Play's on the 10th, the day its own
listing showed 1.90.0 (Justin: "Google's 1.9 0.0 is already live").

## October 2026

| Date | Version | iOS | Android | What it was for |
|---|---|---|---|---|
| 3 Oct | 1.86.47 | 1 | — | The first build with the Apple Watch app inside (TestFlight build 22) |
| 3 Oct | 1.86.47 | — | 1 | The Play closed-testing build, so testers took updates again |
| 3 Oct | 1.86.53 | 1 | 1 | Delete account (Apple 5.1.1(v)), privacy manifests, the watch note, and the resubmission |
| 6 Oct | 1.86.83 | 1 | 1 | Apple refused build 23 (guideline 4: the watch icon's black background). The light-ground watch icon, plus the two pieces waiting for a build: watch taps with the phone locked, and the metronome's sound and wrist tap |
| 8 Oct | 1.87.0 | 1 (TestFlight, build 25) | 1 (errored on Expo's side: "temporary network issue", CREDENTIALS_TEMPORARY_NETWORK_ERROR, a minute in; counted, as every started build is) | Bluetooth (beta), a TEST build: made from branch claude/fractal-remote-continue-ljfqcd (draft PR #671, never merged; the work now waits in docs/pending/bluetooth-beta.patch), never sent as an update, takes none of main's. Not the store build: the cells say so in words, so the What's live page keeps 1.86.83 as the store copy |
| 10 Oct | 1.87.1 | 1 | 1 | Bluetooth (beta) for everyone who has unlocked the app ("If Bluetooth is ready, let's get it submitted"): the native Bluetooth MIDI module, the beta note, What you need and the setup guide, the iPhone Bluetooth permission check, Auto appearance on iPhone, three unused Android permissions dropped. iOS to TestFlight, Android straight to Google Play production. Started from main right after PR #680 merged |
| 11 Oct | 1.87.11 | 1 | 1 | The App Store's iPhones get every fix since 1.86.83: the pay-once fix (nobody is sold the full version twice), account help (the Confirm button, and look-in-Spam lines), the metronome on and off in the volume pop-up with its flash and click on the same beat, the AM4's own tuner, and Bluetooth (beta) kept to the developer's account. And the 1.87.1 builds' first-launch BLUETOOTH (BETA) card is gone, because this build carries the hidden version inside it. iOS to TestFlight (then the App Store submission, in place of build 26), Android straight to Google Play production. Started from main 3e7ffbf, mobile.yml run 38162666072 ("Yes spend the builds") |
| 24 Oct | 1.88.0 | 1 | 1 | The build pair after 1.87.11: Siri (nine App Shortcuts and Settings → Siri), the wider Play on iPad and an opened iPhone Duo with the fold sensor, screenshots picked from Photos in reports (the camera never used, and blocked on Android), the watch's hold-for-channel and Boost words and its name Fractal Remote, R8 code shrinking for Google Play, the fractalremote:// links for everyone, and the startup card built in, which closes the 1.87.11 first-launch gap. iOS to TestFlight (build 28), Android straight to Google Play production (version code 12). Started from main 8e6042d, mobile.yml run 40109325503 ("Go ahead and do the iPhone build and android build"). Phones on 1.87.11 and 1.87.1 keep 1.87.60, the last update made for them (main 45f9927), until they take 1.88.0 from the store |
| 24 Oct | 1.88.3 | 1 | — | iPhone only, TestFlight build 29: Apple's own fix for its Bluetooth MIDI pairing screen, which crashes the app on iOS 27 (TestFlight 1.88.0 (28) on iOS 27.0.1; developer.apple.com/forums/thread/850584), and Bluetooth (beta)'s page with Connect at the top. The one time the two phones were not built together, and why: only the iPhone's fingerprint moved (ios e56f74b8…; Android 5205f144… and the watch stayed where 1.88.0 left them), so an Android build would have been 1.88.0 again, and Android's 1.88.0 (version code 12, in Google's review) keeps taking updates. Started from main fc9ed4e, mobile.yml run 40117469824 ("Yeah, go ahead and do the iPhone build now"); Expo build 56246296, submitted to TestFlight. Phones on 1.88.0 (28) keep the last update made for it (main d58abf0, which keeps Apple's screen shut on iOS 27 so it cannot crash) until they take build 29 |
| 26 Oct | 1.89.0 | 1 | 1 | Bluetooth (beta) for customers, on all five units (AM4, FM3, FM9, Axe-Fx III, VP4), from store version 1.89.0 on both phones; with the watch's fuller AM4/VP4 page and Android tablets turning sideways. Started 02:10 UTC from main d734540, mobile.yml run 40257649461 (platform all, profile production), after Justin's "Just get it built and pushed to Apple" and "I approve all that". Send was TICKED, not left off as planned: Justin's call, "I don't want managed publishing on in Android. Just do it.", so Managed publishing stays off and Android goes live as soon as Google approves it. iOS Expo build f0af201b-65d6-4a74-a5e5-168ab7f38386 (TestFlight build 30, runtime c16f1c0d…) sent to TestFlight, and still to be added to the 1.89.0 version for review in App Store Connect by Justin; Android Expo build ac2f6f31-5423-4f77-9cd8-67f782aa858e (version code 13, runtime 25ad57fe…) sent straight to Google Play production. Phones on TestFlight's 1.88.3 and Play's 1.88.0 keep the last update made before d734540 until they take 1.89.0 from the store |
| 26 Oct | 1.89.3 | 1 | 1 | The 1.89.0 version for the App Store brought up to date before Justin submits it ("i havent submitted the 1.89.0 build yet so i want it all up to date as of now"): Bluetooth out of beta, the FM3 tried with the U2MIDI Pro, the streamlined Bluetooth page with every way to hook up each unit, Bluetooth from the Live pill. Built in, so its first launch never shows the old beta words. No native change (the fingerprint is 1.89.0's), so 1.89.0 copies keep taking the same updates. Started 17:03 UTC from main f55dac7, mobile.yml run 40365078785 (platform all, profile production, Send ticked: iOS to TestFlight, Android straight to Google Play production). iOS Expo build a6b564e6-a376-422e-b2e9-de4c5c0290d8 (TestFlight build 31, runtime c16f1c0d…, the same as 1.89.0's), to be put in the 1.89.0 version's place for review in App Store Connect by Justin; Android Expo build 18060505-b4c4-4d28-960d-7fbe29ff262c (version code 14, runtime 25ad57fe…) |

**Left this month: 5 iOS, 6 Android.** The count starts again on 1 November.

## November 2026

Before the Android build of 4 November, none had been started from this
project in November: Expo's build list, checked 3 November 2026, showed the
1.89.3 pair of 26 October as the newest. The month still started short: "I actually have 12 iOS builds left
and 13 android builds left. for November" (Justin, 3 November 2026), so 3
iOS and 2 Android slots went outside this ledger, by his own count. The
first this month is Android's cable, below.

| Date | Version | iOS | Android | What it was for |
|---|---|---|---|---|
| 4 Nov | 1.89.36 | — | 1 | Android plugs into the unit by USB cable: an AM4, FM9, Axe-Fx III or VP4 on its own USB cable, or a USB MIDI cable on a unit's MIDI jacks, opened through Android's own MIDI service (docs/pending/android-usb-midi.patch, applied in #789). An Android build on its own, the one exception CLAUDE.md allows: only the android line of the fingerprint moved (25ad57fe… to 27d15e4d…; iOS c16f1c0d… and the watch unchanged), and Justin asked for it ("You are good to do the android build on expo go as soon as it's ready", 4 November 2026). Started 02:01 UTC from main 4866839, mobile.yml run 41757997891 (platform android, profile production, Send ticked: straight to Google Play production). Android phones on Google Play's 1.89.3 (version code 14) keep the last update made before 4866839 until they take 1.89.36 from Google Play; iPhones keep taking the same updates. Google's release notes and the App access paragraph (docs/app-store.md) go in by hand once Justin has run the cable on this build |
| 8 Nov | 1.90.0 | 1 | 1 | Editing over Bluetooth for customers: AM4, FM3, FM9 and Axe-Fx III. Edit opens over Bluetooth and on a USB cable to every customer on these four units from store version 1.90.0 on both phones (EDIT_FROM_STORE set in #832; never the VP4), by the version built into the copy, so the App Store's 1.89.3 and Google Play's 1.89.36 take the update and stay closed. Justin's yes: "once everything native is done for the 1.90.0 build go ahead and submit it to Expo for both iPhone and Android" and, on the FM9 and the Axe-Fx III, untried with Edit, "I'm fine with turning them on for those devices" (8 November 2026). Nothing native was waiting in docs/pending, and the fingerprint is 1.89.36's on Android and 1.89.3's on iOS (android 27d15e4d…, ios c16f1c0d…, watch d6b9e9a5…), so these copies keep taking the same updates as the ones before them. First started 20:12 UTC from main e959653 (run 42518954998), which stopped at expo-doctor before anything was queued, no slot spent: Expo had published patches (expo 57.0.31 to 57.0.32, expo-updates 57.0.26 to 57.0.27, five more), and lining them up would have moved the fingerprint and left the store copies without updates until they took 1.90.0. So started again 20:18 UTC from ab40a88, main e959653's app with the build workflow's new keep_packages box (the packages as tested and bundled), mobile.yml run 42519460891 (platform all, profile production, keep_packages and Send ticked: iOS to TestFlight, Android straight to Google Play production, Managed publishing off as since 26 October). iOS Expo build aba1b353-f12c-45a2-8ea5-78ff82ec1995 (TestFlight build 32, runtime c16f1c0d…, the same as 1.89.3's); Android Expo build 454c99c0-35f9-48a6-a6d8-f0c5764760ed (version code 16, runtime 27d15e4d…, the same as 1.89.36's). The iPhone version is added to App Store Connect for review by Justin, after video 5 |
| 16 Nov | 2.0.0 | 1 | 1 | The next store version, for testers first: "Can you do the iphone and android builds as version. 2.0, but leave the over the air updates at the intervals we are doing now? I want to test it all on test flight first before a public release but i still want OTA updates going out in the meantime" (Justin, 16 November 2026). Main is left as it is (1.91.0, its fingerprint the store copies' own: android 27d15e4d…, ios c16f1c0d…, watch d6b9e9a5…), so the App Store's and Google Play's 1.90.0 copies keep taking every update. The five waiting patches were put into the build's checkout on the runner, in the README's order (phone-turns, watch-page-order, bluetooth-done, tone3000-in-app, play-internal), and its version set to 2.0.0 there; nothing of it is committed. With them in, the fingerprint is ios 9d75d6bd…, android e44134a7…, and the watch's hash 34149f04… (docs/pending/next-store.json), so from this row on every merge also publishes for these testers. Started 17:57 UTC from main 0226152 (#919), mobile.yml run 43923755904 (platform all, profile production, Send, keep_packages, Build the next store version and Send Android to Google Play's internal testing track ticked, store version 2.0.0). iOS Expo build fd7c9e7f-c44a-4886-972e-0a077d2799e5 (build 33, runtime 9d75d6bd…, by Expo's own record) to TestFlight; Android Expo build 4452eb50-2b92-4fff-a001-4d52b6b4a6a4 (version code 17) to Google Play's internal testing track, testers only. Release day is Justin's word (CLAUDE.md, "Or build them for testers first"): the patches go into main then, and these same builds are the ones sent for review |
| 22 Nov | 2.3.5 | 1 | — | An iPhone that connects its adapter by itself, and mends its own view of MIDI, for testers first: docs/pending/rejoin-adapter.patch put into the build's checkout on the runner (nothing of it committed), main left as it is. "They should connect automatically every time", then "The first thing to try should be force closing the app ... Which leads me to believe it's the app not the Bluetooth", and "Ok do the iPhone build" (Justin, 22 November 2026). An iPhone build on its own, the one exception CLAUDE.md allows: with the patch in only the ios line moves (9d75d6bd… to f368eee1…; android e44134a7… and the watch 34149f04… unchanged; "Android has never had the issue"), so Android keeps taking the same updates and no Android slot is spent. Started 15:08 UTC from main caffbc2 (#962), mobile.yml run 45036615300 (platform ios, profile production, Send, keep_packages and Build the next store version ticked, store version left as the app's own, 2.3.5) to TestFlight. From this row on every merge also publishes for these testers (docs/pending/next-store.json). Release day is Justin's word |

**Left this month: 7 iOS, 10 Android**, by Justin's own count on 13 November
2026: "Update I actually have 7 iPhone builds and 10 android builds left this
month". That is 4 iOS and 1 Android fewer than this table's rows leave (11
and 11): the allowance is the Expo account's, not this project's, and his
other app's builds come out of it too, so his count is the one to plan by.
Nothing was built from this project between the 1.90.0 pair and the 2.0.0
pair of 16 November, which spends one of each:

**Left this month: 6 iOS, 9 Android**, his count of 13 November less the
2.0.0 pair.

**Release day for 2.0.0 was 17 November 2026, and it spent no build.** "I'm
gonna go ahead and submit the build to Apple. Go ahead and submit the
android build now. for 2.0.0." (Justin.) The five patches went into main in
the release-day pull request, in the README's order, with their files and
docs/pending/next-store.json deleted in the same change, and the fingerprint
recorded there is the 16 November pair's own (ios 9d75d6bd…, android
e44134a7…, watch 34149f04…; `node scripts/next-store.mjs --strict` said so
before the file went). So from that merge on main's updates reach the 2.0.0
copies only, and the App Store's and Google Play's 1.90.0 copies keep the
last update made before it (1.92.7) until their owners take 2.0.0 from the
store. He sends the builds the testers already have: TestFlight build 33
for review in App Store Connect, and Android with Promote release from
internal testing to production in Play Console.

Release day for the iPhone's 2.3.5 was 25 November 2026 ("push out the
2.3.5 build to apple for production"): rejoin-adapter went into main, the
recorded ios fingerprint is the build's own (f368eee1…; android e44134a7…
and the watch 34149f04… as they were), and the patch file and
next-store.json went in the same change. No new build: TestFlight build 34
is the one sent for review. From that merge main's updates reach iPhones on
2.3.5 only, and the App Store's 2.0.0 iPhone copies keep update 2.4.6 until
their owners take 2.3.5; Android is unchanged, on 2.0.0.

**Left this month: 5 iOS, 9 Android**, his count of 13 November less the
2.0.0 pair and the iPhone build of 22 November.

## December 2026

No build had been started from this project in December before the 3.0.0
pair: Expo's build list, checked 12 December 2026, showed the iPhone's of
22 November and the 2.0.0 pair of 16 November as the newest. "I have 14
android build and 14 iOS build left in December" (Justin, 12 December
2026), so one of each went outside this ledger, by his own count.

| Date | Version | iOS | Android | What it was for |
|---|---|---|---|---|
| 12 Dec | 3.0.0 | 1 | 1 | The next store version, for testers first, as 2.0.0 was: the iPhone's Bluetooth fix built into the app, the two sentences the phone shows when it asks for the photos and for Bluetooth, and the Android phone's half of the Wear OS watch. "Yes switch the watch on for all users. I have 14 android build and 14 iOS build left in December. So good to go with the expo builds as soon as your ready." (Justin, 12 December 2026.) Main is left as it is (2.7.23, its fingerprint the store copies' own: android e44134a7…, ios f368eee1…, watch 34149f04…), so Google Play's 2.0.0 copies and the iPhone's 2.3.5 copies keep taking every update. The three waiting patches were put into the build's checkout on the runner, in the README's order (midi-on-main, purpose-strings, wear-link), and its version set to 3.0.0 there; nothing of it is committed. With them in, the fingerprint is ios 51fc6f1b…, android d0ced8b5…, and the watch's hash 34149f04… (docs/pending/next-store.json), so from this row on every merge also publishes for these testers. The same tree was compiled free on GitHub first, all green: the iPhone app with the patches in (duo.yml run 48933483689), the Android app shrunk with the patches in (android-minified, on #1021), and the Wear OS watch (wear.yml). Started 05:44 UTC from main 7d130d4 (#1021), mobile.yml run 48937835410 (platform all, profile production, Send, keep_packages, Build the next store version and Send Android to Google Play's internal testing track ticked, store version 3.0.0). iOS Expo build 1647094b-d6e2-4daf-bd49-444fe76ab42e (build 35, runtime 51fc6f1b…, by Expo's own record) to TestFlight; Android Expo build 4c28950e-8cab-43f8-8c68-c7e35b85a64a (version code 18, runtime d0ced8b5…) to Google Play's internal testing track, testers only. Those two runtime versions are the first measure of the patched tree by GitHub: the figures written down before the build (ios 6976f477…, android 14143ee7…) were measured in a working copy here, where the fingerprint does not come out as GitHub's, and are not the build's. That track read "This track is paused" in Play Console the same day (docs/app-store.md, *What sheet 1 found*): a paused track sends its testers no updates, so the Android build reaches his phone once he has started the track again, and if Play refuses the upload it is sent again with Skip building and the testing box, with no second build. Release day is Justin's word (CLAUDE.md, "Or build them for testers first"): the patches go into main then, and these same builds are the ones sent for review |
| 29 Dec | 3.0.80 | 1 | 1 | The next store version, for testers first: the store's own review pop-up, two Android Bluetooth crash fixes, the Apple Watch's "On the unit" while the tuner shows there alone, and an Android phone that keeps going for its Wear OS watch while locked. "I do wanna do the android and iPhone builds today with those options that you suggested", then "Yes, do the iPhone build and android build and also build the suggestions that Guido had" (Justin, 29 December 2026). Made from main 4a8a8057 (3.0.80, #1105), which stays on the 3.0.0 copies' fingerprint, with the four waiting patches put in on the runner in the README's order (store-review, android-midi-ready, watch-tuner-on-unit, wear-wakes), keep_packages and Build the next store version ticked. The iPhone: mobile.yml run 52579514175, Expo build 47401260-5f30-476f-8d99-1c34260ac2cb, build 36, runtime fd10e15a…, sent to TestFlight. Android: run 52579517164, Expo build 49eb2fbd-c9ec-4cea-9bd7-fb26a6a5db71, version code 19, runtime e03f4818…, NOT sent anywhere: Google wants the watch service declared, with a video, before a build with it can go out (docs/wear/README.md). The free compiles with the same patches in were green first: the iPhone's (duo.yml 52571917243, a real device build included), Android's shrunk (android-minified on #1105), the wake-up on three Androids (wake-check 52571924902) and the watch (52571928537). |
| 30 Dec | 3.0.80 | — | 1 | Android alone, and the one that goes to Google Play: 29 December's without the part that keeps the app going for a Wear OS watch while the phone is locked, which Google will not take without a video. "Yeah, let's skip the video for now. Just put it on the back burner for later on. I don't wanna make a video yet, so go ahead and send the android build without that" (Justin, 30 December 2026). The iPhone's build 36 was already with Apple and carries nothing of it (its fingerprint did not move), so no iPhone build. Made from main 310f8732 (3.0.86, #1111) with the three patches left in docs/pending put in on the runner (store-review, android-midi-ready, watch-tuner-on-unit), store version 3.0.80, keep_packages and Build the next store version ticked, Send unticked: mobile.yml run 52809162969, Expo build ad52de4e-34e7-4be3-914e-77774382248e, version code 20, runtime a838af21… (docs/pending/next-store.json, GitHub's own measure). The same tree was compiled free first (android-minified on #1111). It goes in by hand, docs/play-console/sheet-5-release.txt, for the release notes and the reviewers' note, which only Play Console takes. Version code 19 goes to nobody and takes no more updates. |

Release day for 3.0.0 was 12 December 2026, the day of the build ("Yes,
release 3.0 now on both Android and Apple"): midi-on-main, purpose-strings
and wear-link went into main in the README's order, the app's own number
went to 3.0.0, and the recorded fingerprint is the build's own (ios
51fc6f1b…, android d0ced8b5…, the watch 34149f04… as it was), written from
Expo's record of the two builds and held by the check job on GitHub, never
from a measure made here. The patch files and next-store.json went in the
same change. No new build. The iPhone: build 35 is on version 3.0.0 in App
Store Connect with its What's New and review notes (the store-text job,
run 48946243773, read back the same), and Add for Review is his. Android:
Expo's own record of the build (read that day) says its upload FINISHED
with no error, to the internal track, so version code 18 is in Google
Play's library, on the paused internal testing track, which he does not
use ("I don't want to do an internal testing track"). Play will not take
that version code a second time, so the production release is made inside
Play Console from the library (docs/play-console, sheet 2), with no second
upload and no second build. From that merge main's updates reach 3.0.0
copies only: Google Play's 2.0.0 copies keep update 2.7.27 until their
owners take 3.0.0, and the iPhone's 2.3.5 TestFlight copies the same (the
App Store's own 2.0.0 iPhone copies have been on update 2.4.6 since 25
November).

**Left this month: 12 iOS, 11 Android**, his count of 12 December less the
3.0.0 and 3.0.80 pairs and Android's second 3.0.80 (his other app's builds
since then are not known here).

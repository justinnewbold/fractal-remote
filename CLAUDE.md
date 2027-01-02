# Working on Fractal Remote

## How to talk to Justin

**Ask him for something only when you actually need it.** This started as
"put what you need from him at the end of the reply" and turned into a
numbered block of questions on every single reply, most of them asking him
to go and test the app. He does not want that:

> "Also remove the 123 questions at the end. Only ask things that you
> absolutely need of me, not just tell me to test the app. I'm obviously
> going to test the app. I'll let you know if something's wrong."

So: most replies should ask him nothing. Never ask him to test — he tests
everything and reports back on his own. Never ask him to confirm a fix
worked; ship it and wait. Only genuinely blocked work gets a question —
something only he can decide, or something only he can see (his rig, his
account, a screen you cannot reach).

When there IS such a question, it goes at the END of the reply, on its own,
in plain words. One question, not a numbered list. If there are somehow two,
two lines will do — the numbering was never the point.

What he asked for originally was that questions be *readable*, not that they
be *collected*: "I don't want a bunch of developer jargon, it's hard for me
to read and understand, so I just need crystal clear questions when you ask
them, that's all."

**When he is firing things off, hold every question to the end.**

> "I'm gonna fire them off, so if you ask questions in between, I'm not gonna
> see them. I'll let you know when I'm completely done, and then you can put
> all questions that you have to clarify into one section at the bottom of the
> chat, cause in the past you'll just keep asking questions and I'm not
> reading those because all I'm doing is sending screenshots and telling you
> what I want fixed quickly before you even have a chance to respond."

This is the rule above under load, and it changes what to do rather than only
how much to ask. In a run like that he is not in a conversation — he is
emptying his head onto the screen, and a question asked mid-run is not
answered late, it is never read at all. So a reply that ends in a question has
spent its last line on nothing.

Which means: do the work on what is unambiguous, make the call yourself where
a sensible default exists, and keep a list of what genuinely could not be
settled. He says when he is done. THEN the list goes out, once, at the bottom,
in plain words — and it should be short, because most of what looked like a
question at the time will have been answered by the screenshot after it.

The failure this guards against is not asking too much. It is stopping: a
question mid-run reads as waiting, and he is not there to unblock anything.
Never hold work for an answer that cannot arrive until the run is over.

**A message for a customer is short and just the facts.** "A lot of times when you explain stuff, it makes it sound like they don't know what they're doing. So let's just leave out that fluff, moving forward" (26 December 2026). No steps they plainly know, no hand-holding; he often types it himself, so give him the facts to put in.

**Do everything you can yourself; hand him only what you truly cannot.**

> "Next time I want you to do everything that you can do." (13 December
> 2026, after being told the Android 3.0 release needed his browser
> assistant.) And: "only give me instructions for stuff that you cannot do
> on your own."

So before handing him anything, try every way you have: GitHub Actions,
the store robots, Expo, Supabase, the APIs. What is left for him or his
assistant GrokBot (his Grok bot, which works on a computer of its own,
not in his browser: "Why are you calling grok bot browser assistant. It
also has its own computer", 13 December 2026; call it GrokBot) is only what no tool here can reach, and you say in one
line why each piece is not yours. Give him a sheet he can paste whole into
GrokBot, never steps to retype. What no tool can do on Google Play today:
the App access note for reviewers (no API at all), and a Production
release, because the listing robot (GOOGLE_PLAY_KEY) has no "Release to
production" permission and the robot that has it lives inside Expo, which
can only upload a new build (Play refuses a version code twice). He was
offered that permission for the listing robot on 13 December 2026 and
chose GrokBot that time; ask once more only when a release is next due.
GrokBot improvises (it offered to promote from the paused internal track):
the sheet says what never to press, and a reply to him should say to
follow the sheet as written.

**"AX3" is the Axe-Fx III.**

> "Also moving forward, I'm gonna call AXe-fx III the AX3. So when I say
> AX3, know that's what I mean." (12 November 2026)

His own short word for it, in what he writes and in replies to him. The
app, the website, the store texts and the logs still say "Axe-Fx III",
which is the unit's name. He has one since that day, with an FC, as well as
the FM3 and the AM4. It is an Axe-Fx III Mark II on firmware 33.01 (Axe-Edit
III said so, 13 November 2026).

**Write it for a guitarist, not a developer.** Justin is not a programmer.
Say what a change does to the app in front of him, not what it does to the
code. Name the file only when he needs to find it. "The buttons move up next
to PLAY" beats "the control is lifted into the tab row". If a question needs
jargon to make sense, the question is not finished yet.

Give options as plain choices with the consequence attached, and say which
one you would pick.

**He takes Android through the over-the-air updates, not the APK.**

> "No, I don't install direct on Android. I just use the over-the-air
> updates that you've been doing."

So don't paste the APK link after an ordinary merge. It is only for the
case where an update can't reach the phone — a native change, a fresh
phone, a build that had to be redone — and then it goes in the reply,
never left for him to find. The shape is fixed and the version is the only
part that moves:

```
https://github.com/justinnewbold/fractal-remote/releases/download/apk-v<VERSION>/fractal-remote-v<VERSION>.apk
```

**Never start an Expo build without asking him first.**

> "I have a very limited amount of free expo builds for iOS so I need to make
> sure that everything is actually correct before we push a build. We can't
> just do it every little tiny change."

This is the one place in the project where being wrong costs him something
that does not come back. A test suite can be run a hundred times; an iOS
build slot is spent. Three went on one evening, and only the first had to.

So: say what the build is for and wait. It is not covered by "he said keep
going" earlier in a session, because the cost is per build rather than per
task.

**When there is a build, it is both phones, together.**

> "Moving forward, let's always do android build and iOS build at the same
> time if there's any changes because I have the exact same amount available
> for each in Expo each month, which is 15."

A build is needed because the fingerprint moved (or, once, to open
Bluetooth (beta) to customers, below), and the two platforms share almost
everything that moves it — an iOS-only change (the watch) still moved
Android's. A build on one platform alone strands the
other: its testers keep a store copy that the next update no longer
matches, and nobody notices until they ask why nothing has changed. That
happened after the watch build, to the Play closed testers on 1.86.8.

The one exception is a change that moves only one platform's fingerprint,
and only when he asks for that platform's build. On 24 October 2026 Apple's
iOS 27 fix for the Bluetooth pairing screen moved the iPhone's and nothing
else, and he said "do the iPhone build now": an Android build would have
been the 1.88.0 already in Google's review, and Android kept taking updates
on it. `npm run fingerprint` says which platforms moved.

**Native work that is finished but waiting for a build lives in docs/pending/**,
as patches against main, so it is on GitHub rather than only in a container.
When a build is agreed, apply them first (docs/pending/README.md says how) so
the build carries them.

**Or build them for testers first, and leave main alone (since 16 November
2026).**

> "Can you do the iphone and android builds as version. 2.0, but leave the
> over the air updates at the intervals we are doing now? I want to test it
> all on test flight first before a public release but i still want OTA
> updates going out in the meantime." Then: "dont change the build number
> to 2.0.0 on the updartes currently going. only after we do the native
> builds"

Merging docs/pending into main moves main's fingerprint, and from that
merge on no update reaches a copy in the stores until its owner installs
the new one. So a test line, with nothing committed for the build:

- *The build*: mobile.yml by hand with platform `all`, profile
  `production`, Send ticked, and three boxes. "Build the next store
  version" (`next_store`) puts every patch in docs/pending into the build's
  checkout, in the README's order (scripts/apply-pending.sh, which stops on
  a patch that neither applies nor is in, and on a patch file with no row).
  "The version number the stores show for this build" (`store_version`,
  2.0.0) sets mobile/app.json's version in that checkout only
  (scripts/store-version.mjs, which refuses anything that is not three
  numbers, a last place past 99 or with a leading nought, a number below a store's,
  or the App Store's own, a version Apple has closed). "Send
  Android to Google Play's internal testing track" (`android_testing`)
  submits with the `testing` profile: the iPhone to TestFlight as ever,
  Android to Play's internal track, testers only (HOW 2.0.0 AND 3.0.0 WERE
  SENT; since 12 December 2026 the Android half is not sent to a testing
  track at all: *No internal testing track for the phone app*, below).
  That profile is itself a
  waiting patch (docs/pending/play-internal.patch), because @expo/fingerprint
  hashes the whole of mobile/eas.json: added to main, it alone moved both
  phones' fingerprints. So the box wants "Build the next store version" too,
  and refuses a build without it. And the other way round: with Send
  ticked, a build of the next store version (or one given a store version
  number) is refused on Android without the testing box, and so is a Skip
  building resend while next-store.json is there (mobile.yml "A next store
  version goes to testers, never to everyone"), since either would go to
  Google Play production, everyone. keep_packages as the build before it
  needed. NOTHING IN mobile/eas.json CHANGES ON MAIN between store
  versions, not even a submit profile. (Since release day for 2.0.0, 17
  November 2026, the `testing` profile IS on main: play-internal went in
  with the other four. It is part of the fingerprint like everything else
  in that file, so it is not a stray to tidy away, and the next build for
  testers first needs no patch for it.)
- *Its ledger*: the first pull request after it is started writes its row
  in docs/expo-builds.md and docs/pending/next-store.json, `{ "version",
  "ios", "android", "watch" }`: the two fingerprints the build carries (its
  runtime version on expo.dev, and what `npm run fingerprint` says with the
  patches in) and the watch's own hash with the patches in.
- *Every merge after that publishes twice*: main's own update, for the
  copies in the stores, then the same commit with docs/pending applied, for
  the testers (the update job's "Publish for the next store version's
  testers", which runs only while next-store.json is there, and only to the
  production branch, which a store build listens on). scripts/next-store.mjs
  says in the log whether that second update still matches the build; it
  stops matching when a patch, a package or anything native changes after
  the build, and then the testers take nothing until another build. Such an
  update is published all the same (it reaches nobody) and THEN the step
  goes red (`NOT_THE_BUILD`, exit 3), so the day it starts is seen; one
  whose fingerprint would be the store copies' own is never published.
- *Release day*, on Justin's word: the pull request that applies
  docs/pending to main the usual way (README steps, the version to the
  store build's or past it), deletes the patch files AND next-store.json,
  and records the new fingerprint, which has to BE next-store.json's on
  both phones (and the watch's hash its own) before that file goes: if not,
  the build he sends for review takes no update from the merge on, and
  that is another build, not a release. He then sends the builds the testers
  already have: the iPhone's from TestFlight for review in App Store
  Connect, Android's with Promote release from internal testing to
  production in Play Console (2.0.0's way; since 12 December 2026 Android
  goes to production from GitHub with Skip building after the merge, or
  from Play's library where it was already uploaded: *No internal testing
  track for the phone app*, below). No new build, and from that merge on main's
  updates reach only the new store version, as at every store version.
- *RELEASE DAY FOR 2.0.0 WAS 17 NOVEMBER 2026.* "I'm gonna go ahead and
  submit the build to Apple. Go ahead and submit the android build now. for
  2.0.0. Enable all new features for all users that were on my account.
  Except for the scroll wheel for presets, I wanna just get rid of that
  altogether." In two pull requests, in this order, so that a red check on
  the first could only ever be about the build matching. ONE, release day
  itself and nothing else: the five patches into main in the README's order
  (scripts/apply-pending.sh, then `npm ci` in mobile from the patched lock,
  never `npm install`, which may write the lock again), `npm run notices`
  for the four packages they bring (which also brought the list level with
  the lock: it had gone stale, and still showed the camera's packages, out
  since the picker took their place), the app's number to 2.0.0, and the
  fingerprint recorded, which IS the build's (ios 9d75d6bd…, android
  e44134a7…, watch 34149f04…: `node scripts/next-store.mjs --strict` said
  "the 2.0.0 build's own" three times BEFORE next-store.json was deleted;
  once it is gone web.yml's `testers` job passes without checking anything,
  and the only proof left on GitHub is mobile.yml's fingerprint step
  against the recorded file, so read that file's diff against the three
  values by eye). The patch files and next-store.json went in that same
  change, and three tests that read the watch's patch read the watch's own
  files now. From that merge on main's updates reach the 2.0.0 copies only
  (TestFlight build 33, Play's internal testing, the stores' once approved,
  and the public apk-v2.0.x files), every merge publishes once again, and
  the App Store's and Google Play's 1.90.0 copies keep update 1.92.7 until
  their owners take 2.0.0. TWO, straight after and BEFORE he presses
  Submit: the pull request that opens what was his account's to everyone
  (below, each feature's own section). It could not go first: merged before
  release day, an update reaches the 1.90.0 copies, which were reviewed
  with notes that say there is no saving and no moving blocks over
  Bluetooth. And not after Submit: an update then reaches the copy Apple is
  reviewing. NOTHING IS WAITING in docs/pending now. Still his: build 33
  into a 2.0.0 version in App Store Connect with its notes (docs/app-store.md),
  Promote release in Play Console, and public/store-versions.json moves on
  each store's live day, not before. STILL OPEN from the test line, both
  below: no Android phone on the 2.0.0 build has been seen connecting
  through a computer, and why his iPhone once would not turn.
- A patch changed after the test build means the testers' copy no longer
  matches it, so that change waits for release day or for another build.
  web.yml's `testers` job holds every pull request to that while
  next-store.json is there: the patches in, the app's packages, and
  `node scripts/next-store.mjs --strict`, which fails unless both phones'
  fingerprints and the watch's hash are the build's. A pull request that
  only touches docs/pending says Unchanged everywhere else, so without it
  one would go green and be merged, and the testers would quietly take no
  more updates (an independent read, before the 2.0.0 pair). Wanted all
  the same, it is another build: his yes, the new values written into
  next-store.json on purpose in that pull request, the build right after.
- *The number the app shows on a test copy is the update's*, 1.92.x, not
  2.0.0: he asked for that ("dont change the build number to 2.0.0 on the
  updartes currently going"), and then asked about it (17 November 2026:
  "even though I've downloaded the 2.0.0 build on iPhone, it still says
  1.92.5. Is that what it should say?"). Yes. 2.0.0 is the build's number,
  which TestFlight and Google Play show for it, and a report's head says
  it as "store copy: 2.0.0". The app's own number becomes the store
  build's, or past it, with the release-day pull request. On an iPhone a
  phone turning on its side on Play is itself a sign of the 2.0.0 copy:
  the 1.90.0 one has no package to turn it.
- *Google's own test machines sent a report from the 2.0.0 Android build,
  and it is NOT SETTLED* (report a345130c, 16 November 2026, 20:37 UTC: a
  OnePlus 8 Pro on Android 11, its message nothing but the sign-in's
  address, typed by a robot). When a build reaches a Play track, Google
  runs it on machines of its own, signed in with the review login; six to
  eight of them that evening, from Google's own network. On every one the
  relay never joined: the connection to the server was made each time (the
  server's log has every upgrade answered), and a fraction of a second
  later the socket itself errored, for as long as the robot stayed. The log
  said only "channel error: transport failure", the one sentence the
  relay's library has for any error of the socket, so it could not say
  why. WHAT IS KNOWN: the account was entitled; real Android phones joined
  the relay on the 1.90.0 store build on 14, 15 and 16 November (What
  works, and the server's log); nothing in the waiting patches touches the
  network. WHAT IS NOT: whether it was Google's network or the 2.0.0
  Android build, because no Android copy of 2.0.0 has been seen joining
  from an ordinary network. Before release day, one Android phone on the
  2.0.0 test build has to be seen connecting through a computer. Since
  1.92.5 the log has a line of its own for it, for every account, one for
  each connection that errors and then closes: "[relay] socket closed
  after an error — 1006 (Connection reset)"
  (mobile/src/lib/socketWatch.js). On a phone the system says why in the
  CLOSE that follows the socket's error (React Native: an error with no
  words, then a close, code 1006, whose reason is the system's sentence
  where it has one), and the relay's library tells the channel about the
  error only, so the reason is heard through the library's own socket log
  (`realtime: { logger }` in lib/relay.js) and nowhere else. A first cut
  read the channel's error for it, and an independent read showed no phone
  puts it there; test/socket-watch.mjs drives the real library with the
  events in a phone's order, and a second read checked that order against
  React Native's own source for both phones. "1006 (no reason given)" IS
  AN ANSWER, NOT THE LINE FAILING: Android hands up the failure's message
  and nothing else, and a connection dropped with no close (OkHttp's end
  of stream) has none, which is one possible shape of Google's report. The
  kind of failure behind it would need a native change, so a build. The
  reason is the system's own words put on one line (no control or
  direction characters), cut at 200 characters with a mark, with the
  device's own address left out where Android writes it; it can name the
  server and its address and what a server or a network in between
  answered, and nothing in it comes from the sign-in. A close with no
  error before it is not this line's: the library hands it to the channel
  where the channel has not errored already, and relay.js writes the
  channel's code and reason during a join and when a joined channel drops
  (not for the library's own rejoins in the seconds before the app's next
  join), so the same close is not said twice. READ THAT LINE FIRST in any
  report where the link stays on "joining". NOT SEEN ON A PHONE YET: the
  first report with one is the check.
- *His iPhone would not turn on its side on the 2.0.0 test build, then did
  the same day, and WHY IS NOT SETTLED* (17 November 2026: "It's not
  working on my account on the 2.0.0 build", then "It does not turn it
  all. And I've confirmed that I can turn landscape in other apps on my
  phone"; an iPhone 17 Pro Max on iOS 27.2.1, TestFlight build 33, his
  account, on Play). It is the first look at phone-turns on a real phone,
  one of the five waiting patches the build carries. LATER THAT DAY IT
  TURNED: "OK, I just tried the landscape view again and now it's
  working." The app said 1.92.5 on that phone then, so 1.92.6's line
  (below) had not reached it, and 1.92.6 only reads: nothing sent for this
  made it turn. He had just been asked whether the phone's own Portrait
  Orientation Lock was on, and did not say; which update the phone was on
  when it would not turn was not said either. So there is no log from a
  try that failed and none from the one that worked, and what follows is
  what was known and tried while it would not. AND THE SIDEWAYS LAYOUT HAS
  NOW BEEN SEEN ON A REAL iPHONE: minutes later he sent a picture of Play
  on its side ("That's on 1.92.6"; the same phone, his Axe-Fx III through
  the Raspberry Pi): the eight scenes on the left in two rows of four, the
  chain on the right, twelve blocks in three rows of four, the top bar
  over both and the five buttons under them, and both ends kept clear of
  the island. The scenes' two rows end about two thirds of the way down,
  with nothing under them, where the chain's three rows fill the height:
  that is how the layout draws square tiles, he has not said anything of
  it, and he was offered taller scenes. Seen once, on Play alone, with
  nothing open beside it; not yet with a tool beside Play, in Stage view,
  or on Android. IF IT STICKS UPRIGHT AGAIN, the report he sends then has
  the line, and that line is the first thing to read. WHAT IS KNOWN: the
  package is in the build and the app asks, and the package takes it (his
  log of 16 November, report 8be38966: "turning: upright" at launch and
  "turning: turns" a moment later, twice); build 33's own Info.plist, read
  out of the build file itself that day (the .ipa on expo.dev: 2.0.0 (33),
  built with Xcode 27.1), is the one a prebuild of the same config and
  patches makes: it lists upright and the two sides and starts upright,
  and the package is in its binary; nothing else in the app answers iOS
  about ways up (no react-native-screens, in that file either: its one
  "RNSScreen" is the package's own look for it; every pop-up passes all
  four ways); no crash has been sent from that build through TestFlight.
  WHAT IS NOT: what iOS was holding after the ask, since the log could not
  say; there is no log from a run in which he tried to turn it; and
  whether the phone's own Portrait Orientation Lock was off (he turned
  other apps, and an app that forces landscape, a full-screen video say,
  turns with that lock on; which apps was not asked). SINCE 1.92.6 THE LOG
  SAYS IT, after every ask the phone takes: "[app] turning: after "turns"
  — the phone holds lock 0, ways 1,3,4, way up 1" (lib/turnScreen
  `sayTurn`, which only reads; the numbers are the package's own, and the
  file's note says each). READ THE LAST SUCH LINE FIRST in his next
  report: "lock 0, ways 1,3,4" on a phone that still does not turn is iOS
  not acting on what the app told it, which is also exactly how the
  phone's own Portrait Orientation Lock looks from inside the app, so ASK
  HIM THAT FIRST, in plain words, if that is the line; "lock 3, ways 1" is
  the app held upright all the same (something else asked, or the package
  holds nothing of this app's and fell back to how it starts); "lock 8,
  ways none" is no key window found when it was asked, so at that moment
  the app would have answered iOS with no way up (iOS asks again on its
  own, and may get another answer). The same line is written when the app
  goes onto its side or back ("the app is on its side now, 956×440"), when
  a phone on its side measures too narrow (it is upright for the rest of
  that run after that, by the rule), and when the iPhone comes back to the
  front. ON A SIMULATOR, free, on GitHub's Macs, THE 2.0.0 BUILD TURNS, ON
  iOS 27 TOO (17 November 2026; .github/workflows/turn-check.yml with
  mobile/turn-check, kept in the repository since 1.92.7 and started by
  hand from Actions, or by a push to the working branch that changes its
  files: the next store version's native side with a small stand-in for
  the component, put in PhoneTurns.js's place in the runner's copy only,
  which asks as the app does at launch, upright and then "turns", for
  every account, over the first screen). Built with Xcode 26.6 on an
  iPhone 17 Pro Max with iOS 26.5, the app followed the simulated phone
  onto its side and back in all four ways it was tried (the app's own
  order; "turns" alone; with no starting way up in Info.plist; a landscape
  lock asked outright). Built with Xcode 27.1, the store build's own
  (mobile/eas.json), on an iPhone 18 Pro Max with iOS 27.2, it did the
  same in those four and in a fifth with expo-updates left on as the store
  build has it, so started the way a store copy starts: the window went to
  956×440 and back each time, reading "lock 0, ways 1,3,4" after "turns".
  (On that image the Simulator has to be opened by its path, and with no
  window to click the simulated phone is told which way up it is held:
  notifyutil on com.apple.backboardd.rawOrientation, 4 and then 1. A round
  before that proved nothing there, because the simulated phone was never
  turned.) A FOURTH ROUND THE SAME DAY, on that Xcode 27.1 build and
  simulator, tried what a phone in use does and the first three never did.
  ONE, THE APP RESTARTING ITSELF FOR A NEW VERSION, as lib/updates
  applyNow does (expo-updates reloadAsync), with upright the last thing
  asked before it and, as a control, with "turns". His log of 16 November
  reads as one (his second run began 16 s after the first one's last line,
  with 38 ms between "upright" and "turns" where the run before it had 1.3
  s; the log itself does not say how either began). The package keeps one
  mask for each module, allows only what every mask allows, and lets go of
  a module's mask when the module is destroyed, so an upright that
  outlived a restart would have held the app upright whatever was asked
  after. IT DOES NOT OUTLIVE IT: the second run read "lock 3, ways 1"
  before it had asked anything and after "upright", "lock 0, ways 1,3,4"
  after "turns", and followed the simulated phone onto its side and back.
  TWO, LEAVING THE APP AND COMING BACK (another app opened over it, then
  the app brought to the front again). In the background the package holds
  nothing of the app's and read "lock 3, ways 1", which is how the app
  starts; back at the front it read "lock 0, ways 1,3,4" by itself, with
  nothing asked, and where the phone was upright it turned again. That
  round ran five ways (the app's own order with expo-updates off and on,
  the two restarts, and a restart by expo's own reload with expo-updates
  off, whose first seconds were not in the kept log), and every one
  turned; after coming back four turned again, and in the fifth (the app's
  own order, expo-updates off) the simulator's own command to turn the
  phone back had timed out, so the app left on its side and came back on
  its side, still 956×440 and "lock 0, ways 1,3,4". SO NEITHER THE BUILD
  AND ITS SETTINGS, NOR A RESTART, NOR A TRIP AWAY FROM THE APP IS WHAT
  STOPS IT, on a simulator. So in his log a "back at the front" line on
  Play should read "lock 0, ways 1,3,4"; "lock 3, ways 1" there would mean
  his phone's package did not ask again by itself as a simulator's does,
  and the fix is to ask again from the app when it comes back, as
  components/PhoneTurns already does on Android: an update. WHAT IS LEFT,
  on his phone: the app's real component and screens with his account
  signed in on Play (the stand-in is not the real rule, and nothing was
  signed in); iOS on a real phone; or the phone's own Portrait Orientation
  Lock. His next report says which. A fix in the app's JavaScript is an
  update; one in the native side is another build pair, and his yes.

**A VP4 is driven as an AM4 for EVERY account since 3.0.23 (17 December
2026).** "Turn on the VP4 features for everyone and update the wording", and
before it, "without saying VP4 is limited". `VP4_LIKE_AM4_FOR_EVERYONE` is
true (the phone, lib/bleWire vp4AsAm4Wire), and the computer app tells its
device server to swap the model byte for every account (desktop/main.js
`VP4_FOR_EVERYONE`, a computer release). The words that sell or explain a VP4
now say it works as an AM4 does (shared/vp4-safety `VP4_SO_FAR`, `VP4_DEMO`,
the website, the README, Google Play's text file), and its Bluetooth steps are
the AM4's: both plugs, MIDI Thru off (shared/bluetooth-gear). The plain VP4
wire's own refusals (VP4_NO_KNOBS and the rest) are untouched: they are what a
computer app older than 3.0.23 still does. Store records in docs/app-store.md
keep their words, and no VP4 goes to Apple. NOT SEEN: a customer's VP4, a
capture loaded into a VP4, the VP4's tuner, and whether a VP4's menu calls the
setting MIDI Thru (the steps say it does, as an AM4's). If it has to be shut
again, both switches go back to false: tell him first.

**Everything customer-facing that was his account's, but the layouts, is
open to every account since 2.6.8 (3 December 2026).**

> "Let's turn on all the customer facing features that are on my account
> except for the layouts. That one's not ready yet" (Justin, 3 December
> 2026)

Seven switches went to true in mobile/src/lib/features.js, each with its own
section below (its heading now says OPEN TO EVERY ACCOUNT SINCE 2.6.8):
`SWAP_BLOCK_FOR_EVERYONE` (Swap for another pedal, NAM pinned over its list
with it), `BACKUPS_FOR_EVERYONE` and `BACKUPS_OVER_BLUETOOTH_FOR_EVERYONE`
(Settings → My rig → Backups, through a computer and kept on the device
over Bluetooth or the cable; the second needs the first's page, so the two
go together), `AUTO_BACKUP_FOR_EVERYONE` (a copy kept before a save through
a computer, and Restore preset at the foot of Edit), `AX3_NAME_COLORS_FOR_EVERYONE`,
`POP_NOW_PLAYING_FOR_EVERYONE` and `AMP_ON_OFF_FOR_EVERYONE`. Six What's new
lines, one day. No computer release, no build: all of it is the phone's
JavaScript, and none had a second gate (an inventory and its critic, 3
December 2026, read every switch, every account check in mobile/, src/,
shared/ and desktop/, and the tests that pinned them).

- **"The layouts" is read as Play's views (`PLAY_VIEWS_FOR_EVERYONE`) AND
  the iPhone Duo's extras** (lib/duoExtras, gated by `sidesAdmin` in App.js
  and `duoMine` in Settings, with no switch in features.js: their on and
  off in Settings is drawn on his account only): both rearrange
  the screen, he built the Duo's so he could switch them on and off to
  compare, neither has been seen on a device, and the Duo's Preset tiles
  side reads Play's views' own settings, which only Play's views' sheet
  sets. Both stay his. He was told, in one line, that the Duo's could be
  opened too; opening them is new code (a switch at those two places, and
  Settings' rows shown only on a Duo, not every iPhone).
- **Still his, as meant:** the Developer pages, the Block reader,
  Developer → TONE3000, the Axiom switch, and the settings measured before
  and after a block move (log only).
- **Fixed on the way, because customers would now meet them** (an
  independent read of the change, each finding checked by two more, and a
  test for each). The Axe-Fx III's name on the LIGHT theme fell to about
  1:1 on white at yellow, so it is drawn in deep colours there
  (lib/logoCycle `DEEP`), and a picked (lit) Axe-Fx III tab there keeps its
  own ink, since no turning colour reads on that theme's dark amber. The
  name's colour is moved five times a second on the wall clock and stops
  while the app is not in front (components/CycleName `useTurnClock`): it
  was drawn every frame from JavaScript, for as long as an Axe-Fx III was
  linked. A channel tap kept a pop-up up that drew no knobs for the block
  held (a `knobs: false` block, such as an FM9's Vocoder over Bluetooth),
  with no line in it: Stage asks popKnobsFor for the held block, as
  ChannelSheet does. And Backups says "Backups aren’t available for this
  unit." on an Axe-Fx II, AX8, FX8, Standard or Ultra through a computer
  (lib/backups `keepsUnit`): the computer cannot snapshot those (ForgeFX has
  no dumpRaw for them), so Back up this preset could only ever fail.
- **Left, known:** the copy kept before a save gives up WAITING after 8
  seconds (src/lib/restoreViaComputer `keepBeforeSave`) but does not stop
  the snapshot, so on an AM4 whose dump needs a second or third try (his Pi
  3 once needed three) the save can go first and the snapshot then reads the
  slot with the NEW preset in it: Restore preset's newest copy is then what
  was just saved, and the version written over is not kept. Older than this
  change, rare, and a fix is in the computer app's save path (wait for the
  snapshot to end, or throw away one that ends after the store), which is a
  computer release; not done.
- **No store review was under way.** The App Store's 2.3.5 was PREPARE_FOR_SUBMISSION
  that day (store-text, Show the texts), so the update reached no reviewer.
  Its texts (store/app-store/2.3.5.json, written to App Store Connect by the
  store-text workflow's A new version's texts box) were brought up to date
  the same day: What's New and the review notes name what opened, and the
  notes say that Play's views and the Duo's extras show on the developer's
  account only. They STILL tell the reviewer to tap OK on the
  independent-app card and say it shows on the first launch only: it is
  gone from main since 2.4.5, but build 34 was made on 22 November, and a
  fresh install runs the copy built into it first (`fallbackToCacheTimeout`
  0), card and all (an independent read caught a first cut that took the
  step out). Android's 2.0.0 is live and was not in review.
- **What customers have now and nobody has seen on a unit:** Swap for
  another pedal on an FM3, FM9 or Axe-Fx III, or over Bluetooth or the cable
  at all (once on his AM4 through the Pi 3); backups kept on the device and
  sent back over Bluetooth (no preset has ever been sent back from a phone);
  the copy kept before a save and Restore preset; Put back on an AM4; Amp on
  / Amp off. The pop-up's line and the name's colours have not been seen on
  a phone. If one has to be shut again, its switch goes back to false in an
  update: tell him first, in plain words, and say which.

**Everything that was his account's is open to every account since 2.0.1
(17 November 2026), on a 2.0.0 copy. The preset wheel is gone.**

> "Enable all new features for all users that were on my account. Except
> for the scroll wheel for presets, I wanna just get rid of that
> altogether." (17 November 2026, release day for 2.0.0)

Eighteen switches went to true in one pull request, the one straight after
release day's and before he sent the builds for review:

- in mobile/src/lib/features.js: `SAVE_OVER_BLUETOOTH`, `CHAIN_OVER_BLUETOOTH`,
  `QUICK_BUILD`, `BLOCK_ORDER_FROM_GRID`, `LIVE_KNOBS`,
  `OUTPUT_AND_SCENE_LEVELS`, `EDIT_SETTINGS`, `OWN_BLOCKS_THROUGH_COMPUTER`,
  `NAM_PICKER`, `TONE3000_QUICK`, `PHONE_SIDEWAYS`, `WATCH_QUICK_EDIT`,
  `METRONOME_FLASH_CHOICE`, `METRONOME_LINE_UP`, `BEAT_LOCK` and
  `COMPUTER_UPDATE`, each `_FOR_EVERYONE`;
- for the browser and the computer's own window, which made a computer
  release: `OWN_BLOCKS_ON_THE_WEB_FOR_EVERYONE` (shared/own-blocks.mjs) and
  `PHONE_SIDEWAYS_ON_THE_WEB_FOR_EVERYONE` (src/lib/sidewaysPlay.js). Both
  are open to a visitor who is not signed in and to the demo as well.

Each feature's own section, below, still says what it is, and its heading
says when it opened. What matters across all of them:

- **A plain switch was enough, and only because of the order.** Several of
  these sections say "opening it to customers is a store version, never the
  switch alone", and asked for a key to the store version as Edit has
  (`EDIT_FROM_STORE`). No key was made. Release day's merge moved main's
  fingerprint to the 2.0.0 build's, so from it on an update reaches a 2.0.0
  copy and no other: TestFlight build 33, Play's 2.0.0, and the public
  apk-v2.0.x files, which are 2.0.0 copies too. The 1.90.0 copies, reviewed
  with notes that say no saving and no moving blocks over Bluetooth, are
  frozen on update 1.92.7 and can never be handed any of this. And the
  2.0.0 notes describe every one of them (docs/app-store.md, *2.0.0*). SO
  THE RULE FOR THE NEXT ONE IS UNCHANGED: something new for customers that
  a copy's review notes do not describe still waits for a store version, or
  is keyed to one. This day does not make switches a way round that.
- **Build 33's own copy has every one of them off.** A copy runs what is
  built into it on its first launch and has the update by the next, so a
  fresh install shows none of this for one launch. The review notes say so.
- **More than the switch, in three places.** (1) The capture tools' wire
  gate, lib/bluetooth `capturesOverBluetooth` (his account, or either of
  `NAM_PICKER` and `TONE3000_QUICK`), handed to the wire as `captures`:
  until then the list, the pick and the send answered his account alone
  over Bluetooth or the cable, so the switches by themselves would have
  drawn buttons that did nothing there. `reader` (the Block reader) beside
  it is still his alone, and a test holds that opening the one does not
  open the other. Through the computer there was never an account gate on
  the capture routes, only the phone's own hooks. (2) Words that did not
  follow a switch: Edit's line under More and the Bluetooth page's list say
  that Quick build fills an empty preset and that moving, adding or
  removing a block in a chain that has blocks still needs the computer;
  the "save it on the unit" notes are not drawn where the app saves. (3)
  The computer update's two sentences are by whose computer it is
  (lib/hostUpdate `owner`, from the device's own sign-in): a customer's
  waits a day after a release and is told so in both; his own does not, and
  is not told of a wait it does not make.
- **TONE3000 was made fit for a customer the same day**, by what the
  guideline pass found:
  - *A way to sign out* (Apple's 5.1.1(v)). Settings → My rig → TONE3000,
    drawn only while a TONE3000 sign-in is kept on the device, for any
    account: "Signed in as @name · tap to sign out", a confirm, and the
    pass is removed. The held-block pop-up still has none, on purpose (an
    earlier read took it out). And the app's own goodbyes end it too:
    `forgetTone3000()` right after each of the five
    `allowBluetooth(null, { signedOut: true })` calls in App.js (the
    sign-in form, the purchase page's three, and Settings' Sign out, which
    Delete account goes through).
  - *The page forgets too, where there is something to forget.* The web
    view keeps TONE3000's own website login, which the app cannot empty, so
    a sign-out on a device where TONE3000's page has been shown
    (`fractal.tone3000.shown`), or where a pass is kept, makes the page
    private from then on (`fractal.tone3000.private`, the web view's
    `incognito`; lib/tone3000Keep `signOutKeeper`), and the next person is
    not handed the last one's TONE3000 account. A device that never opened
    the page is left as it was (a first cut made every device private the
    first time anybody went to the sign-in form; an independent read found
    it). The cost where it applies: each later TONE3000 sign-in on that
    device asks for the email and the code again, and going to the app's
    sign-in form and back ends the TONE3000 sign-in. That reverses the
    older "never a private window" test on purpose. ON ANDROID A PRIVATE
    PAGE IS LESS THAN ON AN iPHONE: the package empties cookies, the cache
    and form data each time the page opens, not the page's local storage,
    where an iPhone gives it a separate store. TONE3000's site keeps its
    sign-in in cookies, so that is believed enough and has not been seen on
    an Android device; the privacy page promises only what the code does.
  - *Only TONE3000's pages load inside the app* (2.3.6, the age rating's
    "no unrestricted web access"). lib/tone3000Page `pageRule`: the return
    address; https on www.tone3000.com or tone3000.com; any other https
    page is handed to the device's own browser; everything else (http,
    mailto, intent, javascript and the rest) is refused. The web view's own
    list is `['*']` so that every address reaches the rule: with a narrower
    list the package itself opens whatever is not on it in the browser.
    One tap opens the browser once (the same address again within two
    seconds is not opened twice), and Android, which cannot say whether a
    question is the whole page's or a frame's, keeps a frame's inline
    pages (data: and blob:).
  - *The privacy page* has a TONE3000 section and names it among the
    services (5.1.1(i)). It is inside the computer app, which opens it from
    The small print, so it made a computer release.
  - NOT KNOWN, because nobody can run TONE3000's live sign-in here: whether
    it ever moves the whole page through another host (that step would
    open in the browser and the sign-in would not come back to the app),
    what Android does with a frame on another host, and whether a private
    page disturbs the sign-in. THE FIRST SIGN-IN ON A 2.0.1 COPY IS THE
    CHECK: if the page will not finish, `pageRule` is the first thing to
    read, and loosening it is an update.
  - Not built, and Apple's or TONE3000's to raise: a "Report on TONE3000"
    link on each tone (Apple's 1.2), TONE3000's logo, its Favorites,
    Created and Downloaded lists, and the catalogue page.
- **What customers have now and nobody has seen on a unit.** He chose to
  open it all; no screen, store text or email says any of it was tried.
  When a report comes in, this is the list to read first:
  - *Save from the phone*: nothing has ever been saved from the phone to a
    unit, on any of the four. A save writes over the preset the unit is on.
  - *A chain built over Bluetooth*: once, his Axe-Fx III through a WIDI
    Master, on row 3. Never another row, an FM3, FM9 or AM4, another
    adapter, an Undo, a cell emptied or a cable parted.
  - *Quick build*: his Axe-Fx III has joined row 3 four times (once over
    Bluetooth, three through the Pi). Through a computer app older than
    1.90.82, a six-row preset whose ends are on row 2, 5 or 6 is built and
    not joined, and nothing tells that player to update (`COMPUTER_NEEDED`
    was left at 1.87.23 on purpose: the card says the row is not joined).
  - *Blocks in the unit's own order over Bluetooth*: no unit has answered
    that read from a phone, and an Axe-Fx III's answer has never been seen.
  - *Knobs that follow the unit*: never watched, and nobody has listened
    for whether a read every few seconds is heard. The cost left when it
    was built stands: a Play tap that lands just after such a read has
    started waits for it, 0.3 to 0.9 s.
  - *The Output block's and the scenes' levels, IN and OUT, the volume
    button over Bluetooth*: none of it seen on a unit.
  - *A block's list settings in Edit*: no setting tapped on a unit.
  - *The capture picker*: no list read and no capture picked from Edit on
    a unit. *TONE3000*: two captures kept through the Pi on computer app
    1.90.90; over Bluetooth, no search for an empty slot and no whole send
    has been seen since the fixes; its sign-in page inside the app has been
    seen once, on his Android phone on the 2.0.0 copy (17 November 2026,
    signed in, then a Preview kept in slot 050 through the Pi), never on an
    iPhone; and the block switched on for a preview (1.92.7) has not been
    run. Every Preview and every Get fills a slot on the unit
    for good.
  - *Own blocks through a computer*: NAM placed and switched on his
    Axe-Fx III through the Pi; the other five never switched that way, and
    never from the browser or the computer's window.
  - *The metronome*: the flash and sound choices never seen on a phone;
    line-up and Tap along never against a unit's click; whether any unit
    sends its beat at all is not known (with none heard, nothing changes).
  - *A phone on its side*: seen once, on his iPhone, on Play alone. Never
    beside a tool, in Stage view, on an Android phone or in a phone's
    browser; and why his iPhone once would not turn is not settled.
  - *The watch's quick edit*: compiled on GitHub, never run on a watch.
  - *Update now*: never pressed on a real Raspberry Pi.
- **Still his alone**, and meant to be: the Developer pages (messages,
  customers, sales, trials, access, app health, testing tools), the Block
  reader, Developer → TONE3000 (the card with the sender), the Axiom
  switch, and settings that are measured and never written back.
- **If one has to be shut again**, its switch goes back to false in an
  update, and the feature is his account's again that day. That is the
  emergency way and it is allowed (shutting is not switching on), but it
  takes from customers something their copy was reviewed with: tell him
  first, in plain words, and say which.
- **Left for each store's live day**, as at 1.90.0, because a merge
  publishes the website before either store has approved 2.0.0:
  public/store-versions.json; public/bluetooth.html and public/support.html,
  which still say there is no saving over Bluetooth (true of 1.90.0, which
  is what the stores offer until then); the setup email's "with no saving"
  (his yes and a redeploy); the Google Play description (when he asks).

**No internal testing track for the phone app (12 December 2026).**

> "I don't want to do an internal testing track. Why are we doing that?"
> (Justin, 12 December 2026, after being told to resume the paused track)

It was there because the 2.0.0 line sent Android to Play's internal
testing as Google's nearest thing to TestFlight, and the 3.0.0 pair was
started the same way (`android_testing`). It was never Google's rule for
the phone app, and it is his 10 October rule again ("I don't do any close
testing anymore. Android. It's all production now"). So:

- Never tell him to start, resume or join a testing track for the PHONE
  app, and never send an Android phone build to one unless he asks for it.
  The phone's internal track in Play Console is paused and stays so.
- *Android 3.0.0* (version code 18, Expo build 4c28950e…) goes straight to
  production on release day, his word, with no second build. WHETHER
  EXPO'S UPLOAD OF 12 DECEMBER LANDED ON THE PAUSED TRACK IS KNOWN SINCE
  RELEASE DAY, AND IT DID: Expo's own record of the build has one
  submission, FINISHED, no error, track internal, release status COMPLETED
  (its GraphQL API at api.expo.dev/graphql, `builds.byId(buildId)
  { submissions { status error { message } androidConfig { track
  releaseStatus } } }`, with the session's EXPO_ROBOT_TOKEN: THAT IS HOW A
  SUBMISSION'S STATE IS READ FROM HERE, which the Expo tools do not give).
  So version code 18 is in Play's library and the release is made inside
  Play Console (the "If it did" way, below). If it had not: mobile.yml, platform
  `android`, profile `production` (the box starts on `preview`, which has
  no submit profile), Skip building ticked, the testing box UNTICKED,
  after release day's merge (the job's "A next store version goes to
  testers, never to everyone" refuses it while
  docs/pending/next-store.json is there, which is right: before release
  day it must not reach everyone). If it did, Play will not take the same
  version code twice, and the release is made inside Play Console:
  Production → Create new release → Add from library, choosing version
  code 18, which is Google's documented way to reuse an uploaded bundle.
  NEVER Promote release from the paused internal track (Google's help
  does not say a paused track can be promoted from, and sheet 2 forbids
  the button): Add from library only. It is sheet 2 for his assistant
  (docs/play-console/sheet-2-release.txt).
- *The next build for testers first*: the iPhone to TestFlight as ever;
  the Android half is built and NOT sent (run mobile.yml with Send
  unticked, then send the iPhone alone with platform `ios`, profile
  `production` and Skip building), and goes to production with platform
  `android`, profile `production` and Skip building on release day, after
  that day's merge has deleted docs/pending/next-store.json. The bullets
  under *Or build them for testers first*, above, are how 2.0.0 was done
  (the testing box ticked, then Promote release); this replaces their
  Android half.
  The `android_testing` box and the `testing` profile stay in the files
  (mobile/eas.json is in the fingerprint, and nothing in it changes
  between store versions); they are simply not ticked.
- *What he gives up, and was told*: nobody opens that exact Android build
  on a phone before customers have it, as with every Android build before
  2.0.0.
- *THE WATCH IS THE ONE EXCEPTION, and it is Google's*: Play Console's own
  list for Wear OS asks for a Wear OS bundle on a testing track before the
  opt-in unlocks (docs/wear/README.md). wear.yml sends it to the Wear OS
  internal track, with only his own account on it, and there he only
  joins the watch's link to try it. One of Google's pages says the track
  has to be a CLOSED one: if Play insists, that is a closed Wear OS track
  with just his account, made and uploaded to by hand on his yes
  (docs/wear/README.md step 13). Sent once Android 3.0 is LIVE on Google
  Play, never while the Android build is in Google's review.

**Reviews: a row in Settings since 3.0.50 (23 December 2026), and the stores' own stars waiting for the next build.** "Seems like we're hardly getting any reviews" (five ratings in the US App Store that day, none showing on Google Play; nothing had ever asked), then "Yes, let's set those up please". Settings → About → Rate Fractal Remote opens the review page of this device's store. The pop-up is expo-store-review, docs/pending/store-review.patch (android and ios lines move): it rides with the next build pair, never one of its own. Its JavaScript is merged and asleep without the package (lib/reviews, lib/review-rules): after a save lands, with a real unit connected on four different days and nothing tapped for four seconds, and not again for 120 days. NEVER A CARD OF THE APP'S OWN that asks for a review, or "are you enjoying it?" first (Apple 5.6.1), and nothing given for one. TestFlight never shows it.

**A computer that drops off: since 3.0.49 (23 December 2026) it says how it has been doing.** His VP4 on the Pi 3: a minute of two to twelve second answers, a file write among them, then nothing for half a minute, and the Pi's own socket made again (the server's log, 15:20:46 UTC); the phone's never broke. WHY IS NOT KNOWN: the Pi out of breath or its Wi-Fi. ForgeFX a3ae6ca keeps a quarter of an hour of health and answers GET /pulse; the phone asks after a bad spell (lib/pulse, lib/pulse-rules) and logs "[computer] raspberry pi 3: it struggled: …". READ THAT LINE FIRST in his next log. The relay's heartbeat on a computer is 12 s, not 25. It needs the computer app from 3.0.49; an older one says it cannot say.

**Done is at the outer edge of every tool on the left of Split View, Edit too since 3.0.60 (25 December 2026).** "Move Done to the left in Edit too" (lib/doneSide; first in Edit's row, so lib/editHead's rule 1 stands). Scenes four across on the folded Duo: shown a picture, "I think we're good the way it is". Do not offer it again.

**Two Android Bluetooth crashes are mended in docs/pending/android-midi-ready.patch (25 December 2026), and wait for the next build.** Google Play, version code 17: one report each, NullPointerException in FractalBleMidiModule adopt and removed. Android can hand a MIDI device over before it has told it what it is. docs/pending/README.md has the whole of it. Not seen on a phone. Expo's Play tool lists such crashes but gave no trace, and drops them from the list after some days.

**Apple signing was renewed on 22 December 2026.** The Apple Distribution
Certificate this app shares with Rig Remote (BXRC693K8J) ran out that day at
22:24 UTC. Rig Remote's ios-credentials run went first and made the new one,
XDXFWUZ5CT (serial AB4019FC761499AE94C5826894231B8, runs to 22 December 2027
22:37 UTC); this repository's ios-credentials.yml (run 51190390962, from
main) then reused it and remade the app's and the watch's App Store profiles,
both to 22 December 2027. Nothing was revoked and no Expo build was run. The
next iPhone build can be signed as it is. The next renewal is due on that
date: run Rig Remote's first, then this one, never both at once, and never
revoke from a script (the certificate is shared).

**Keep count in docs/expo-builds.md.** "Keep track, that should leave us with
13 builds left for this month." Every build started gets a row there with
what it was for, and the line under each month says how many are left.

So once he says yes to a build, run mobile.yml with platform `all`
(production, submit), so iOS goes to TestFlight and Android to Google Play's
production track in the same run. The yes still has to come first.

Except 1.89.0, the build pair that opens Bluetooth (beta) to customers: run
it with platform `all`, profile `production` and the Send box UNTICKED. Once
expo.dev shows the iOS build finished, send the iPhone with a second run:
platform `ios`, Skip building ticked (the Submit only box; never `all` or
`android`, which would send Android to Google's review just the same).
Android is uploaded by hand in Play Console after Managed publishing is on
and its release notes and App access note are in. docs/app-store.md,
"Submission day for 1.89.0", steps 3, 7, 9 and 14, says it in order.
What was done instead, on 26 October 2026: run 40257649461 had the Send box
ticked, Justin's call ("I don't want managed publishing on in Android. Just
do it."), so the iPhone went to TestFlight and Android straight to Google
Play production with Managed publishing off, and the iPhone build (30) still
has to be added to the 1.89.0 version for review in App Store Connect by
Justin.

> "I don't do any close testing anymore. Android. It's all production now"

That is from 10 October 2026, and it replaces the Play closed-testing track
that Android builds used to go to. The track a build is sent to is
`submit.production.android.track` in mobile/eas.json, which has to say
`production`.

If the build job stops at expo-doctor on Expo's package versions (Expo has
published patches since the last build), run it again with keep_packages
ticked, unless lining the packages up is the point of the build: lining
them up moves expo-updates, so the fingerprint, and every store copy before
the build then takes no update until its owner installs the new one. The
1.90.0 pair (8 November 2026) was the first to need it; the stop spent no
slot, since it comes before anything is queued.

**And say so BEFORE a change that would need a build instead of an update.**

> "You're supposed to let me know if anything you do would make it so that
> we have to do a new expo build versus an expo update before you make the
> changes."

`npm run fingerprint` is the test: "Unchanged" is an update, anything else
is a build. The 1.89.0 pull request that sets `BLUETOOTH_FROM_STORE` is a
build twice over: it opens Bluetooth (beta) by the version built into the
copy (see "It is switched on for customers", below), and the waiting
patches it applies move all three lines (the watch's from watch-fill, and
both phones' from tablet-turns and shrink-resources, 26 October 2026).
Run it before pushing, and if a change would move it — a new package, a
plugin, an Expo package version — stop and tell him before making it, in plain words, with what it costs (an iOS slot) and what it
buys. Android APKs from apk.yml are free; iOS slots are not.

**And while the phone is being brought up to the browser, the answer is no.**

> "You can do it in passes but don't push to expo until it's all done."

The port of the browser's screens onto the phone lands in several pieces,
each one merged and each one useless to look at on a handset until the last
of them is in. Building after every pass would spend a slot to show him a
third of a screen. Work, merge, and let the builds wait for the end of it.

What does NOT need asking, because none of it spends anything:

- `npm test`, and `npx expo export` for either platform, which is the real
  check that the app still bundles
- the `check` job in `.github/workflows/mobile.yml`, which runs on every pull
  request and does exactly that
- anything on GitHub Actions at all

Which means the honest sequence is: bundle both platforms locally, get CI
green, and only then ask whether it is worth a build.

And when a build has already succeeded, a failed SUBMISSION does not need
another one. The workflow has a Submit only box for exactly that: it sends
the build sitting on Expo's servers rather than making a byte-identical
replacement. Reach for it before reaching for Build.

**Merge it yourself once it is fixed and green.**

> "Go ahead and always merge after you fix something, and everything is
> green. Update the notes to state that."

This replaces the older "ask me before each merge". The whole job is now
one run: write it, test it, bundle both platforms, run the fingerprint,
push, open the pull request, get every check green — then merge it and say
so, with the link. No waiting on a yes.

**Supabase needs no permission prompt.** "Can you please set it up so you can always use my supabase without having to do a pop up?" (2 December 2026.) .claude/settings.json allows the whole Supabase connector (`mcp__Supabase`), the Supabase command line and curl to the project's own address; test/structure.mjs holds them. What needs his yes (a redeploy, an email switched on) is still asked in words.

**Only ever merge a pull request this project's own work opened.** The
repository has been public since 8 October 2026, so anybody can open one,
and every merge to main goes straight to customers' phones and computers.
A stranger's pull request is never merged, however green it is: say what
it does and leave it for Justin.

"Green" means every check on the pull request passed, not most of them,
and the fingerprint said Unchanged. Anything that would need an Expo build
still stops for him first (see above): the merge rule does not cover a
build, and a change that moves the fingerprint is not "green" for this
purpose. Nor is the pull request that sets `BLUETOOTH_FROM_STORE`, whose
fingerprint moves on both phones and the watch (the patches applied in it):
it is a build pull request, and waits for his yes like one (see "It is
switched on for customers", below).

**Before anything goes to Apple, check it against the guidelines as they
are that day.**

> "So I'm curious of why you didn't catch that there needs to be a delete
> account in the first place."

1.86.8 was rejected for two things a line-by-line read would have found:
5.1.1(v), an app that makes accounts must delete them in the app (a rule
since 2022), and 2.1, a hardware app needs a video of the hardware. The
listing work covered the privacy label, the age rating and the review notes,
and never went guideline by guideline. A one-time pass against the June 2026
guidelines found more: wording that wasn't true, a privacy policy missing
three things 5.1.1(i) requires, and the brand questions under 4.1(c) and
5.2.1.

So before a build is submitted for review:

- Fetch https://developer.apple.com/app-store/review/guidelines/ and note its
  "Last Updated" date. Read Apple's news posts since the last submission.
- Go through it against the app as built: purchases (3.1.x), accounts and
  deletion (5.1.1), data and third parties (5.1.2), privacy policy contents
  (5.1.1(i)), names, icons and trademarks (4.1(c), 5.2.1), metadata
  (2.3.x), and completeness and hardware (2.1).
- Check that docs/app-store.md's review notes match what the build actually
  does, and that every URL in the app and the listing still answers.
- Tell him what was found in plain words before he submits, not after Apple
  does.

Build 23 was then refused under guideline 4 for something no guideline names
outright: the Apple Watch app reused the phone icon, and a black background
does not read as a circle on the watch. The watch has its own light-ground
icon now (mobile/assets/watch-icon.png); keep it light.

**No VP4 in anything that goes to Apple.**

SINCE 17 DECEMBER 2026 THE VP4 IS NAMED TO APPLE AS A SUPPORTED UNIT, LIKE
EVERY OTHER, AND NEVER AS LIMITED: "you can add the VP4 into the Apple
stuff. That's fine. I just didn't want the VP4 listing as limited with Apple.
Definitely add that it's a supported device, just like everything else."
(A VP4 is driven as an AM4 for every account since 3.0.23.) So the next
version's Description says `FM3, FM9, Axe-Fx III, AM4 and VP4.` under
SUPPORTED UNITS and names the VP4 in the trademark line (docs/app-store.md,
*Description, the next App Store version*), and no Apple text says "in
part", "presets and scenes only" or any other limit of a VP4. What follows is
the older rule, which still forbids exactly those limits:


> "Leave out all the stuff on the VP4. ... Seriously remove it. It's getting
> frustrating. I have to keep deleting it every time I submit it to Apple
> and they approve it just fine so stop." (9 November 2026)

So the review notes, What's New, the Description and every other text
drafted for App Store Connect name the VP4 nowhere: no "never on a VP4",
no "presets and scenes only", no VP4 in a list of units, the trademark
line or the units Bluetooth is offered on. The 1.90.0 texts were the
first sent without it, and docs/app-store.md keeps them as submitted
(the Apple trademark line is shared/affiliation-apple.mjs, outside the
computer app so it makes no computer release). The keywords are the one
exception: they are his own, carried from 1.89.3 with "vp4" in them, and
are left to him. Start the next version's texts from what is live
(Show the texts), and keep them short: "We really don't need that much"
(the review notes went from about 3,900 to 2,350 characters). The app
itself is unchanged: its own VP4 words (shared/vp4-safety.mjs and the
rest) stay where a VP4 owner meets them.

**The app is live on both stores** (Google Play 4 October 2026, the App Store
8 October 2026). Two things follow:

- "Ready for Distribution" is released, but the listing takes a few hours to
  appear: on 8 October 2026 apps.apple.com answered 404 for some hours after
  approval with Pricing and Availability already set, then came up on its
  own. Wait before suspecting anything. Pricing and Availability (price and
  countries) still has to be set on any new app record, or it never appears.
- Every merge to main sends an over-the-air update on the production channel,
  and that now reaches paying customers on both stores (and a reviewer
  holding a build under review). Fixes go out as before; a big new phone
  feature waits until any review in progress is over.

**3.0.80 is live in both stores since 31 December 2026**: the App Store at 00:11 UTC, by Apple's own listing, and Google Play the same day (its listing, read at 19:57 UTC: "Updated on Dec 31, 2026", with 3.0.80's release notes, in the five countries looked at; it shows no version number, most likely because the listing holds the watch's build too). public/store-versions.json says 3.0.80 for both, so an older copy in either store is told to update. What follows is 3.0.0's.

**3.0.0 is live on the App Store** (Justin, 13 December 2026: "Apple accepted fractal remote 3.0 is now live"). public/store-versions.json says 3.0.0 for both: Android's 3.0.0 is live on Google Play too (its listing showed version 3.0.0, updated 13 December 2026, when read on 18 December), so an older copy in either store is told to update. The Wear OS watch 3.0.0 went to Wear OS internal testing on 16 December (wear.yml run 49868032662); whether it was promoted to production is Play Console's to say, and the public listing does not show it.

**2.0.0 is live in both stores** (Justin, 25 November 2026: "2.0.0 are live
in both stores so please update that"; Apple approved it on 18 November).
public/store-versions.json says 2.0.0 on both, so a 1.90.0 copy is told to
update, and public/bluetooth.html and public/support.html say saving, Quick
build, the chain editor and renaming work over Bluetooth from 2.0.0. STILL
AS THEY WERE: the setup email's "with no saving (save on the unit itself)"
(his yes and a redeploy) and the Google Play Description (when he asks).

**1.90.0 is live in both stores** (the App Store on 9 November 2026, 17:12
UTC by Apple's own listing; Google Play on 10 November 2026, by its own
listing and Justin's "Google's 1.9 0.0 is already live"), so Edit over
Bluetooth is open to every customer on a 1.90.0 copy, iPhone, iPad and
Android, and public/store-versions.json says 1.90.0 on both. The website's
editing words went out that day (bluetooth.html and support.html; the
guide, short since 9 November, says nothing of editing). `EDIT_IN_EMAILS`
is true, and THE DEPLOYED FUNCTION CARRIES IT SINCE 11 NOVEMBER 2026:
setup-reminder version 3, put up with the Supabase deploy tool on his word
("Also, you're good to complete the email set up like you suggested"), read
back from the server and the same as main's file byte for byte. Nothing
deploys it on a merge, so a later change to its words still needs his yes
and a redeploy (supabase/README.md; Send me a sample of both emails, in
Developer → Paid but no computer yet, is how he reads what goes out). He
had said the sentence was right the same day, shown it: "Yeah, that's fine. You probably just leave out the version
numbers though." So the email's Bluetooth paragraph names no version: it
says Bluetooth "is offered on" the five units and "You can also edit over
it" on the four, and "Update the app" before them covers an older copy
(`BLUETOOTH_FROM` and `EDIT_FROM` stay in the function as what the
switches are checked against, not as words). That is about the EMAIL: the
website's pages and What's new keep "From version 1.90.0".

**1.89.3 is live in both stores** (the App Store's listing and Google
Play both show it, 30 October 2026), so Bluetooth is open to customers, and
public/store-versions.json says 1.89.3 on both. What follows about waiting
for 1.89.0 is how it got there.

**The next App Store version is the Bluetooth one.** "Wait till the
Bluetooth version" (25 October 2026, when asked whether to send 1.88.3 to
the App Store with Bluetooth still hidden). So 1.88.3 stays on TestFlight,
and the iPhones that have the App Store's 1.87.11 stay on update 1.87.60,
with nothing merged since reaching them, until 1.89.0 is approved. Its
notes and What's New are the first Apple sees since 1.87.11, so they carry
everything new since then (the 1.88.3 block's paragraphs included), and
the listing changes held for 1.88.3 (Description, Keywords, Subtitle) go
in with it. The privacy label rows do not wait: the copies on the App Store
already send what they describe (screenshots and words in a report, the
update check's install number), and Apple wants the label to say what the
live version collects, so they are published any day.

And Bluetooth (beta) is for every unit, not the AM4 alone: "I also dont
want to only turn Bluetooth on only for the AM4 I want it built out for all
users. The only unit that might be more difficult to manage figure out is
the FM3 but luckily I have one of those ... I just want to submit with notes
for users that Bluetooth is in beta and some features might not work as
expected. And make it super easy for all users to submit bugs and
feedback." (25 October 2026.) And the same day: "I don't wanna wait for the
FM3 test. Just get it built and pushed to Apple. as long as there's warnings
for user that it's in beta and they're free to test it and submit feedback,
but it might not work properly", and "I'm curious why the VP4 is not listed?
... it uses the same architecture as the AM4." So 1.89.0 opens it on all
five units the page offers, AM4, FM3, FM9, Axe-Fx III and VP4, with no FM3
test first, and under these rules:

- **Not a beta any more, since 26 October 2026:** "I also think we're ready
  to get the Bluetooth out of beta so remove anything that says beta on it
  for Bluetooth." So nothing a person reads calls it Bluetooth (beta) or
  says it is in beta: the Settings row and the page are "Bluetooth", the
  note at the foot of the page points at Report a Bluetooth problem
  (`REPORT_NOTE`), and the store texts, the guide, the support, privacy
  and /bluetooth pages and the setup email say no beta either. Nor is Edit
  a beta since 3.0.68 ("we can take it out of beta", 27 December 2026):
  no (Beta) in its title and no note under More. The ledger's "Bluetooth (beta)
  for customers" marker stays, as a record, not words on a screen.
- **What has been tried is ours, not the customer's.** "We don't need to
  mention really whether or not something has been tested or not, we just
  need to keep track of it ourselves in the developer menu so that we can
  confirm it or if someone leaves us a note saying it doesn't work then we
  can investigate" (31 October 2026). So no screen, store text, web page
  or email says tried, untried or "not tried yet". The record is
  `TESTED`, `TRIED_WAYS` and `TRIED_NOTES` in shared/bluetooth-gear.mjs,
  drawn on Developer → App health → Tried (his account only), and the
  head of every log says "VP4 (not tried yet)" (`unitForReport`). Update
  it there when a unit or adapter is confirmed. So far: the AM4 and the
  FM3 from an iPhone and an Android phone (26 October 2026), the AM4
  through the WIDI Uhost with the C2MIDI Pro, a WIDI Master and a WIDI
  Jack, the FM3 through the WIDI Uhost with a CME U2MIDI Pro, and, a
  customer's, through a Yamaha MD-BT01 and a WIDI Jack, which gets hot
  (Justin, 15 November 2026; which phone was not said); the Axe-Fx
  III from an iPhone (31 October 2026, adapter not said, "It just works
  probably with all the connectors"); the FM9 ("FM9 has already been tested
  and works", 1 November 2026, phone and adapter not said). Not the VP4.
  Still never
  a sentence that says it works on a unit it has not run on.

  **And the app's own notes can be read for it.** "We have the data to tell
  what units have been used recently and what Bluetooth devices have been
  connected correct? Can we go through the logs to find what has worked
  with what devices so far and update our list?" (15 November 2026.) What
  works (public.gear_reports) is anonymous notes from the people who said
  yes: the unit, through a computer, Bluetooth or a USB cable, the
  adapter's or the cable's name, whether the unit answered, the kind of
  phone. When he asks, read it as counts only (group by unit, way, adapter,
  outcome and phone; docs/bluetooth-midi.md has the query and the count of
  15 November) and update `TRIED_WAYS` and `TRIED_NOTES` from it. That read
  added an FM9 through a WIDI Master and an Axe-Fx III through a WIDI
  Uhost, each from an iPhone. Mind what a note is not: it has no name on
  it, so many are his own rig; it has the adapter's name and never the
  cable on a Uhost; and "not answering" is one try, often the same person
  a minute before it answered. He sees the same notes on Developer → What
  works.
- **The FM3 is the only unit with a heat warning.** "The FM three is the
  only one that ever has overheating issues so we don't need to worry
  about it for any other devices" (31 October 2026). So no heat check for
  any other unit. The FM3's stays red and in front of it, and since 15
  November 2026 it is a warning, not a never:

  > "In addition to what we already confirmed works, I have now confirmed
  > that from a user that The Yamaha B101 works also in addition to the
  > WIDIJack that works but gets hot. So On the FM3 Instead of saying NEVER
  > use a different Bluetooth device, just have a warning that devices on
  > the FM3 may overheat and to use at their own risk."

  ("B101" is read as Yamaha's MD-BT01, and both reports as on an FM3.) So
  one sentence, `FM3_WARNING` in shared/bluetooth-gear.mjs (`FM3_SHORT` on
  the website): an adapter may overheat on an FM3, use one at your own
  risk, unplug it if it gets hot; the Uhost with the U2MIDI Pro runs on USB
  power only and stays cool; the WIDI Master and the C2MIDI Pro got very
  hot and did not work. No screen or page tells an FM3's owner "never",
  and the app refuses no adapter for an FM3 by its name (it used to: never
  chosen, offered or switched to). The FM3's adapters on How to connect are
  the Uhost with the U2MIDI Pro first, then the Yamaha MD-BT01 and the WIDI
  Jack, each with a yellow line to feel it in the first few minutes; never
  steps for the WIDI Master or the C2MIDI Pro on an FM3, which did not
  work. Still never a sentence that says an adapter stays cool or works on
  an FM3 but the U2MIDI Pro. The setup email's FM3 sentence is the
  server's, and changes only with his yes and a redeploy; it said "never
  the C2MIDI Pro or a WIDI Master" until 16 November 2026, when he gave
  that yes ("You're good to update the email that we talked about"), and
  says the same warning now (`FM3_HEAT` in the function). The Google Play
  description still said "Never plug the C2MIDI Pro or a WIDI Master into
  an FM3" that day: it changes only when he asks for it on Google Play.
- **Setup and Troubleshooting are by unit and by adapter, in tabs.** "With
  tabs so we don't have to sort through so much information not relevant
  to the unit and device they are using" (15 November 2026). How to connect
  my Bluetooth device and Troubleshooting Bluetooth show the unit's chips
  (the real pick, shut while Bluetooth is on), then that unit's adapters as
  tabs (components/Tabs; `adapterTabsFor`, and which opens, `adapterTabFor`:
  the kept adapter's own, by its name), and under them one adapter's parts
  and steps (`waysFor`) or its fixes (`troubleFor`). A tab is looking only:
  it never changes what the app connects to. A new adapter is a way in
  `waysFor`, a name in `ADAPTER_NAMES`, a tab in `ADAPTER_TABS` and its
  lines in `troubleFor`; test/bluetooth-tabs.mjs fails on lines under one
  tab that name another adapter or another unit. The website's guide stays
  short and has no tabs.
- **The VP4 does only what the computer path does for it, and less:** a
  Program Change for a preset and the player's Scene Select for a scene
  (mobile/src/lib/bleVp4.js, the computer's own bytes from ForgeFX
  drivers/vp4.ts), and not one byte of SysEx: nothing it has not been
  proven on. Its one way out (`vp4BleAllowed`) is held by a test over every
  two- and three-byte message there is. It reads nothing back, so the page
  says "sending to the VP4", never "answering", and names, effects and the
  tuner say they are not available over Bluetooth. Every rule in
  shared/vp4-safety.mjs holds over it as over the computer (device.js
  takes it for a VP4).

**Bluetooth (beta) is the developer's only on every copy out today, since 11
October 2026, and opens to customers in the next store version (1.89.0).**

> "Is there any way to just get the Bluetooth on the developers mode for my
> own phone? I just feel like it's not ready to have public."

The day before, it had gone out as a public beta in the 1.87.1 builds, which
went to TestFlight and to Google Play production on 10 October, never to the
App Store. The native module stays in those builds, with the iPhone's
Bluetooth permission text (a module that asks for Bluetooth without it gets
the build refused), and an update hides it from everybody but him:

- The Settings row and the page wait for `useBluetoothAllowed()` in
  mobile/src/lib/bluetooth.js, which asks `bluetoothOpen()` in
  mobile/src/lib/ble-rule.js: his account (`isAdmin` of the sign-in kept on
  the phone, `haveSession()`, never `currentAccount()`, which asks the server
  and would take his own Bluetooth away at a gig with no signal) on every
  copy, and anybody else only on a copy whose BUILT-IN store version is at or
  above `BLUETOOTH_FROM_STORE` (see the next rule). Customers are offered
  every unit keyed in `UNITS_FROM_STORE` on such a copy: all five, each
  keyed to `BLUETOOTH_FROM_STORE` itself (see the next rule for a unit added
  later). And a customer needs the purchase itself
  (`mayDriveBluetooth` in mobile/src/lib/unlock-rule.js, on the row, the
  page, Connect, the waiting screen and bleLink): never the computer's
  "the store cannot be reached" yes, which with no signal, and a sign-in
  kept offline, would be a free rig for good. His account keeps that yes.
- App.js asks it at launch, before the link starts, and at every change of
  who is signed in. Anybody it is not open to (or on a unit they are not
  offered) found on Bluetooth goes back to the computer
  (`setBluetooth(false)`, unit and adapter kept, except a unit the account
  is not offered, which is cleared where Bluetooth is open to it: a unit
  keyed to a later store version, say, on a 1.89.0 copy), and
  `setBluetooth(true)` refuses them.
- A sign-in that ran out at a gig with no signal still answers with its
  account (mobile/src/lib/relay.js `keptSession`, since 25 October 2026, for
  every customer: before, the launch waited 25 seconds and opened on the
  sign-in screen), so his Bluetooth stays on. No session at all is still not
  a no: Bluetooth goes off for now in memory and stays on on the phone's
  storage, and the next launch that knows it is his starts on Bluetooth.
  Only another real account's id, or a sign-out somebody asked for
  (`allowBluetooth(null, { signedOut: true })` from Sign out, Delete account,
  the paywall and `toSignIn`), writes the off down.
- Nothing touches the phone's Bluetooth before Connect is tapped on the
  Bluetooth page, so nobody who is not shown that page is asked for the
  permission.
- One gap an update cannot close: the 1.87.1 builds run the copy of the app
  built into them on their first launch after an install OR a store update
  (`fallbackToCacheTimeout` is 0 in mobile/app.json, and a new store build
  drops the updates made for the old one), and that copy shows a
  BLUETOOTH (BETA) card under Settings → Phone & computer to any account
  with the full version, until its first update has downloaded, usually by
  the next launch. The 1.87.11 builds closed it (11 October, one iOS and one Android, made from
  main after 1.87.8 was merged): they carry the hidden version inside them.
  Apple approved 1.87.11 for the App Store on 12 October, and the App Store
  never had 1.87.1, so no App Store copy shows the card. It is left only in
  build 26 on TestFlight, which is never sent for review, and in the 1.87.1
  Android copies from Google Play that have not yet taken the 1.87.11 store
  update. The privacy page says the gap as it is, and Google's 1.87.11 App
  access note leaves it out, because that build does not have it.
- /bluetooth on the website said it isn't in the app until the live day.
  Since 30 October 2026 (1.89.3 live in both stores) it is the real page:
  in the app from 1.89.0, the two ways (Bluetooth first since 7 November
  2026, below), what it does, the units it is offered on, the FM3's
  warning, and a link to the guide (bluetooth-guide.html), which search
  engines may list now. support.html says the two ways, Bluetooth first.
- The store listing no longer opens on REQUIRES A COMPUTER: "It doesn't
  require a computer anymore if people are using Bluetooth instead. So we
  can drop that now." (30 October 2026.) The promotional text and the Play
  summary say the two ways now; the Description and the subtitle follow
  with the next version (docs/app-store.md). And no VP4 warnings in the
  listing: "Don't give any warnings about VP4 I removed all those." (30
  October 2026.) It still promises a VP4 nothing it does not do. And
  nothing puts text live on the App Store: "No don't put any text live on
  the App Store. I already updated it the way I want it." He sets the
  listing himself, so the store-text workflow is never run with Write it.
  THE ONE EXCEPTION, ON HIS WORD, FOR ONE VERSION AT A TIME (17 November
  2026): "Are you sure you can't edit those lines for me? I believe you
  can", of the 2.0.0 review notes, What's New and one sentence of the
  Description. The same workflow's "A new version's texts" box
  (scripts/store-release.mjs, from store/app-store/<version>.json) makes
  the version in App Store Connect, attaches the build, writes What's New
  and the Description's sentence swaps, and changes the review notes in
  place inside the job, never printing them (they hold his private links
  and the review login). It never presses Add for Review (since 29 December
  2026 store-submit does, for a version he asks for: *THE iPHONE'S 3.0.80
  GOES FIRST*, below), which stays his otherwise,
  with the questions Apple asks there. Run it unticked first, and with
  Write it only for a version he has asked for; the promotional text and
  everything on a live version are still his alone. 2.0.0 was written that
  way that day (run 44194040313: version made, build 33 attached, texts
  read back the same). Apple's key answered 401 once earlier that day and
  was fine on the next try: try again before calling a key dead.
  AND SCREENSHOTS THE SAME WAY (17 November 2026): "Add these iPhone
  screenshots to App Store Connect", then "Same with Google, if you can.
  You might need to crop them so it doesn't look like Apple". His own
  pictures are kept in store/app-store/screenshots/<version>/iphone/ as
  they came off his phone, and in store/google-play/screenshots/<version>/
  phone/ cropped of the iPhone's clock row and home bar (1320x2640, which
  is also Play's limit: the long side no more than twice the short). The
  store-text workflow's Screenshots box (scripts/store-shots.mjs) and
  play-text's `screenshots` mode ADD them after the ones already there,
  never twice, never in place of one, and stop at Apple's ten or Play's
  eight: which old one goes is his to say. An iPhone picture is never
  stretched or padded into an iPad one (Apple refuses listings for it);
  the iPad's pictures are real iPad screenshots.
  Its Show the texts box (scripts/store-read.mjs, 9 November 2026) only
  reads: the newest versions' texts, the subtitle and the review notes, so
  a new version's texts start from what he left there ("Also, can you read
  what's there on your own? I changed it last time and it was fine").
  Google Play has its own job, play-text (4 November 2026, the listing-only
  robot fractal-remote-listing and its GOOGLE_PLAY_KEY): it may be run
  unticked any time, to read the listing, its pictures or Android's crash
  numbers, and is run with Write it only when Justin has asked for that
  change on Google Play. Its key never goes to the other robot,
  fractal-remote-play, which holds the purchase and upload permissions.

**It is switched on for customers only in a new store version whose review
notes say so, never by an over-the-air update.** Apple's guideline 2.5.19
(part of 2.3.1(a) until 16 October 2026) bans hidden features, 2.3.1(a)
wants every new one described in the Notes for Review, its licence (3.3.1(C))
keeps a change to what an app does for a version it has reviewed, and Google
forbids features activated remotely after review. An update is exactly that:
every merge to main reaches every copy on the current runtime, whose review
notes say customers are not shown it. Until the 1.89.0 build pull request
that was TestFlight 1.88.3 and Play 1.88.0 (the App Store's 1.87.11, like
every 1.87.x copy, is frozen on update 1.87.60). That merge moves both
phones' fingerprints (tablet-turns and shrink-resources, applied in it), so
from it on no update reaches 1.88.3 or 1.88.0 either: they keep the last
update made before it until they take 1.89.0 from the store, and the
current runtime is 1.89.0's own.

So it opens by a fact about the copy itself, which no update can change: the
version BUILT INTO it (`installedStoreVersion()` in
mobile/src/lib/storeVersion.js), at or above `BLUETOOTH_FROM_STORE` in
mobile/src/lib/ble-rule.js. Moving the fingerprint is NOT the lock: the
version number is left out of it, and the watch's own hash is not what
updates are matched on. The rule's own comment and test/bluetooth.mjs hold
the rest:

- `BLUETOOTH_FROM_STORE` stays null on both phones until the build pull
  request that moves the version to 1.89.0, the last merge before the build
  pair, which sets both phones together: a test refuses one phone alone,
  since the pair builds both and the other would be reviewed with notes
  that say Bluetooth is there on a copy that keeps it closed. apk.yml makes
  a public APK at every version, and a number set early opens on it. The
  tests ask the threshold the ledger test's own question (test/ledger.mjs),
  so that pull request goes green with no assertion rewritten.
- THAT PULL REQUEST NEEDS JUSTIN'S YES, GREEN OR NOT. Its fingerprint
  moves on both phones and the watch (the version is left out of it, but
  tablet-turns and shrink-resources, applied in it, move both phones), so
  it is a build by the fingerprint too; and even if it were not, the merge
  puts out apk-v1.89.0, a public APK that opens Bluetooth, and website pages
  that say so, before Apple or Google has reviewed it. So: say what the build is for,
  wait for the yes, apply docs/pending's patches in that same pull request,
  and merge it only right before starting the build pair.
- It is set only after Justin's logs from iPhone 1.88.3 and Android 1.88.0
  show "store copy: 1.88.3" and "store copy: 1.88.0" in their head
  (lib/logHead.js), proving the built-in number is read, not the update's.
- The build's row in docs/expo-builds.md says "Bluetooth (beta) for
  customers", written in the first pull request after the build is started.
  From then on the threshold is never moved or set back to null by an
  update, which would take Bluetooth away from the copies reviewed with it;
  a test fails if it is. The pull request that writes the row also sets
  `OPENED_AT` in test/ledger.mjs to that build (its version, and the
  threshold on each phone), and cannot go green without it: then the row,
  the threshold and the pin hold each other, and taking Bluetooth back out
  takes three deliberate edits, never one slip. Only if no build was ever
  started from the threshold is it set back.
- Every unit opens to customers keyed the way Bluetooth is, by a store
  version for that unit against the copy's built-in one (`UNITS_FROM_STORE`
  in ble-rule.js; `CUSTOMER_UNITS` is its keys). The five open together in
  1.89.0, so all five are keyed to `BLUETOOTH_FROM_STORE`. A unit added to
  the page later is keyed to a later store version of its own, never to
  that threshold, which would reach every 1.89.0 copy by update, reviewed
  without it; the tests fail on a unit the page offers that is not keyed,
  and once the opening row is written `OPENED_AT.units` in test/ledger.mjs
  pins the five (`unitProblems`): none closed by update, and no other
  opened on 1.89.0. Closing one unit in an emergency is the deliberate
  edits docs/app-store.md describes, never one slip.
- The review notes, What's New, the descriptions, the setup guide the app
  opens (bluetooth-guide.html), the privacy page, support.html and /bluetooth
  all say so, and the build is asked for like any other. The setup emails'
  Bluetooth paragraph (supabase/functions/setup-reminder) is switched on, and
  the function redeployed, only on the day 1.89.0 is live (supabase/README.md
  says how, with Justin reading the sample first).

**How it is presented: Bluetooth first, and short.**

> "Make sure that it's simple, quick and easy for people to sign up, and
> it's crystal clear how to get started quickly using Bluetooth or a
> computer. I think most people are gonna opt for Bluetooth, probably 90%.
> So we need to make that the most prominent thing, we also need to
> eliminate so much of the text that it tells people, while we want to give
> them full information they need if they can't connect or they're having
> trouble, we don't need to put it all upfront that kind of stuff can come
> into troubleshooting guides. So we need to go through the whole app and
> make sure it's Bluetooth first as far as connection options go. It says no
> Bluetooth connects through a computer instead." (7 November 2026)

This replaces his 25 October rule ("make it clear that the computer is the
preferred method and that Bluetooth will have more lag and not have as many
features"), which made every wording say "The computer is the best one" and
put the computer first on every screen. Now Bluetooth is named first
wherever the two ways are set side by side, with no ranking either way.

The FULL wordings (`BLUETOOTH_WAYS`, `BLUETOOTH_PAYWALL`,
`NO_COMPUTER_BLUETOOTH`, the setup email's openings, /bluetooth and
support.html) say three things: Bluetooth first; that it needs no computer;
and what a computer adds, "A computer has less lag and more features".
That clause is our wording of his 25 October point, not his words, which
were "Bluetooth will have more lag and not have as many features". The
features half is true on every unit, the VP4 too: through a computer a VP4 also gets its
effects turned on and off, the name of the preset it is on, and a check
that a preset or scene landed, which Bluetooth cannot give it
(`VP4_OVER_BLUETOOTH`). Never the tuner, which a VP4 does not get from the
app either way (`VP4_NO_TUNER`). Never "plus editing and saving", which it
said for a day: through the computer a VP4 is not edited or saved either
(`VP4_SO_FAR`), and the purchase page names the VP4. So the clause does
not depend on `EDIT_FROM_STORE`, and no test ties it to that switch.

The SHORT lines leave the computer's clause out on purpose: the
walkthrough's (`WALKTHROUGH_TWO_WAYS`, the box before Unlock among them),
the sign-in screen's Get connected, How do you connect to your unit?
(`HOW_CONNECT`) and the website's `BLUETOOTH_IN_APPS` say the two ways,
Bluetooth first, and nothing more ("eliminate so much of the text"); a
test fails if one grows the clause back. Everything else (what to buy, the
FM3's warning, what Bluetooth can't do) goes where the adapter is chosen or
one tap away, not up front. The browser has no Bluetooth: it says in one
line that Bluetooth is in the iPhone, iPad and Android apps and that a web
browser connects through a computer only (`BLUETOOTH_IN_APPS` in
shared/stores.mjs, src/components/BluetoothInApps.jsx), on every screen of
its connect page and wherever it explains connecting, never in the
computer app's own window. Its walkthrough's How it works opens on the
phone's two ways, Bluetooth first and picked ("The initial walkthrough on
the website is the one that's not showing the Bluetooth stuff at first",
8 November 2026): the Bluetooth way's second box is the free app on a phone
or tablet, never the browser, and under it, "It's still confusing, even for
me, so let's add that Bluetooth will work if they download the app" (the
same day), "Bluetooth works in the app, not in a web browser. Download it
free:" over a button for each open store, the visitor's phone first
(`BROWSER_HOW_BLUETOOTH` in shared/stores.mjs, its labels the phone's
HOW_TWO_WAYS word for word). The one line says the same, plainer since that
day: "For Bluetooth, with no computer, download the free app for iPhone,
iPad or Android."

It is said in several wordings, each in one place:

- `BLUETOOTH_WAYS` in shared/bluetooth-gear.mjs, the full sentence: the
  foot of the Bluetooth page and What Bluetooth can't do, /bluetooth and
  support.html.
- `BLUETOOTH_PAYWALL` (same file): the purchase page's one line, with the
  parts one tap under it (`BLUETOOTH_PARTS`, every part by name and the
  FM3's two never). `VP4_SO_FAR` is one tap away there too, word for word.
- `BLUETOOTH_WAYS_SHORT` (same file), "No computer needed": under Connect
  over Bluetooth, the first thing on the waiting screen from its first
  second (also with a computer on another account on the wifi), on Phone &
  computer, the Which unit sheet and How do you connect to your unit?
- `BLUETOOTH_ROW_OFF` (same file): the Settings row, first in My rig, which
  has one line, so it says what it is for.
- `HOW_CONNECT` (same file): "How do you connect to your unit?", once per
  device and never again, in Play's place after an account is made, a trial
  started or the full version bought there (lib/howConnect.js: settled for
  good by either answer, by the walkthrough's choice of way after a found
  purchase, by a real link answering, the computer with or without a unit
  or an adapter, never the demo's, or by 'done' on disk; a device with a
  record of connecting from before the card existed counts as connected),
  drawn only while Play is the screen and never over a rig that is
  connected or reconnecting (`howConnectShown`). Bluetooth adapter first
  and biggest, then his "No Bluetooth adapter? Connect through a computer
  instead", which lands on Finding your computer…. The sharing card waits
  for a launch after a unit has connected.
- `WALKTHROUGH_TWO_WAYS` and `HOW_TWO_WAYS` (same file): the walkthrough
  (How it works opens on Bluetooth), the box before Unlock, and the sign-in
  screen's Get connected, which is one line where Bluetooth is open; there
  the computer's three steps are in Troubleshooting → It will not connect
  at all, and Connect a computer has its setup (the desktop app, the same
  account on both, the link by email).
- `NO_COMPUTER_BLUETOOTH` in shared/no-computer.mjs: over the no-computer
  words on Phone & computer, and first on the Fixes page. Not on the
  waiting screen, which has its own button for it.
- the first email's opening in supabase/functions/setup-reminder/index.ts:
  the setup email, which since 1 November 2026 says both ways under their
  own headings ("Having trouble getting connected? Here's how to set up the
  computer or connect with Bluetooth"), Bluetooth first since 7 November
  2026 in the repository (the deployed function changes only when it is
  redeployed, with Justin reading the sample first, supabase/README.md),
  and goes only to a buyer who has connected neither
  (20261101_bluetooth_seen.sql, told once by the phone, lib/bluetoothSeen.js).

A change to the wording changes all of them; a test holds the full wordings
(`BLUETOOTH_WAYS`, `BLUETOOTH_PAYWALL`, `NO_COMPUTER_BLUETOOTH`, the email's
opening) to the same three things (Bluetooth named first, no computer
needed, "less lag and more features"), no ranking and no editing or saving
promised, and the short lines to Bluetooth first, no ranking, thirty words
at most and no computer clause.
Each is shown only where this copy offers Bluetooth, except the purchase
page, the walkthrough and the sign-in screen, which show theirs only on a
copy that opens Bluetooth to customers (`openForCustomersHere()`), since
somebody who has not paid is not past the row's gate. Store records
(docs/app-store.md's past version blocks, store/google-play/*) keep the
words they were submitted with: a test pins the 1.89.0 Description to its
own literal, never to the live sentence.

**The Bluetooth symbol is allowed.**

> "Well, we're connecting official Bluetooth devices to our app, so I think
> it would be fine. So please make a note that we are allowed to use the
> Bluetooth icon, or I guess me telling you to use it." (6 November 2026)

So the Bluetooth symbol (the Runic B, mobile/assets/icons/bluetooth.png) is
back, after it was taken out on 25 October 2026 because the Bluetooth group's
brand guide gives its marks to members only. It is on the top bar's lamp over
Bluetooth, the Bluetooth adapter's card, Connect over Bluetooth on Phone &
computer, and the Bluetooth page's Connect, and never on a unit on a USB
cable, which is not Bluetooth (test/independent.mjs holds both). Justin made
this call knowing the brand guide; do not raise it again. If the Bluetooth
group or Apple ever asks, it comes out by update: the plain aerial
(icons/wireless.png) is kept for that. This is about Bluetooth's mark only;
the rules about Fractal's logos, and Apple's, Microsoft's and Linux's, are
unchanged.

**Edit over Bluetooth and USB: the AM4, FM3, FM9 and Axe-Fx III, his
account on every copy, and every customer from store version 1.90.0.**

> "I have an FM3 and AM4 I can test on. But I wanna make it an easy switch
> if it works to be able to get it out to everyone"

> "Push the edit over Bluetooth and USB to FM9 and AxeFX 3 as the over the
> air update asap." (8 November 2026)

> "I'm fine with turning them on for those devices that we haven't actually
> turned on Bluetooth yet. It says it's in beta, so if there's problems,
> they can notify us." (8 November 2026)

So the 1.90.0 build pull request sets all four entries of `EDIT_FROM_STORE`
to 1.90.0 on both phones, with no hardware check first on the FM9 and the
Axe-Fx III, and its texts (docs/app-store.md, *1.90.0: Editing over
Bluetooth for customers*) say Edit opens over Bluetooth on those four, the
cable said once as doing what Bluetooth does, Edit included. Copies built
before 1.90.0 (the App Store's 1.89.3, Google Play's 1.89.36) take that
update and stay closed. Never the VP4. The ledger's row and
`EDIT_OPENED_AT` come in the first pull request after the build is
started, and from then on no entry is moved or set back by an update. The
website's editing words (bluetooth.html and support.html) and the setup
email's editing sentence (`EDIT_IN_EMAILS`) waited for the live day in
both stores, since a merge publishes them before review, and went in on 10
November 2026 with the pull request that brought Google Play to 1.90.0
(test/limits.mjs refused them before, and holds them now). The What's new line is the one
exception, by the house rule: it goes in with the build pull request and
reaches every copy and whats-new.html on that merge, so it says "From
version 1.90.0 of the app" and never tells a player to update from the
store, which has no 1.90.0 to give until the live day (the same test).

Since 29 October 2026 Edit opens over Bluetooth on an AM4 and an FM3 for
his account (by update, on every copy), and since 8 November 2026 on an
FM9 and an Axe-Fx III the same way: knobs, models and on/off, read and
written by the phone the way the computer app does it
(mobile/src/lib/am4-edit.js for the AM4; mobile/src/lib/gen3-edit.js for
the three gen-3 units, bound to each unit's own catalog by fm3-edit.js,
fm9-edit.js and axefx3-edit.js; the bytes and the decoding checked against
the pinned codec, and the gen-3 units' against ForgeFX's own gen-3 driver,
run on the same answers). A unit on a USB cable into the phone (its own
USB port, or a USB MIDI cable on its MIDI jacks, such as the U2MIDI Pro on
an FM3) is the same wire as an adapter (`isCable`), so Edit opens there on
the same rule on all four, and its note says the USB cable instead of
Bluetooth (lib/cableWords `CABLE_EDIT_NOTE`); on
Android that needs the 1.89.36 build or later, the first with USB MIDI.
No saving, moving blocks, modifiers or names over Bluetooth or a cable
yet, and Edit says so; no cab picking on a gen-3 unit (that needs the
computer's cab state). Edit on an FM9 or an Axe-Fx III has not run on a
unit yet, so the first one edited through the phone is the first check
that ForgeFX's tables for them (an amp's Gain is setting 7 on an FM3, 11 on
an FM9 and 1 on a III) are what the unit takes; the phone sends exactly
what the computer sends for the same edit, and a test holds it there.

- **The NAM block has its knobs in Edit for EVERY account since 1.90.51,
  written by hand from what his AX3 said. He turned them on his unit
  ("Knobs all work over Bluetooth correctly") and, asked whether to open
  them or keep them on his account, said "Open them to everyone"** (13 November 2026). Over Bluetooth, or the unit's USB cable
  into the phone, Play draws and switches NAM 1 and NAM 2 (206 and 207, off
  a customer's log) for everybody. The codec's catalog has no NAM
  (axefx3-knobs.js is generated and never hand-edited), so its settings are
  in a file of their own, mobile/src/lib/axefx3-own-knobs.js, laid beside
  the catalog in axefx3-edit.js as a second Edit of the III's (`withNam`).
  - *Two switches in mobile/src/lib/features.js, and one level.*
    `NAM_KNOBS_FOR_EVERYONE` is true; `OWN_KNOBS_FOR_EVERYONE`, for the
    other five blocks in the list (below), is true since 16 November 2026
    (1.91.2, "Yes, open the knobs for everyone now"). lib/bluetooth turns
    them into one answer (`ownKnobsLevel`), asked by the wire at each
    request and each send: `true`, the whole list (axefx3-edit `withNam`,
    named from when NAM was alone in it), his account's and, since
    `OWN_KNOBS_FOR_EVERYONE` is on, everybody's; `'nam'`, the NAM block
    alone (`namOnly`), which every other account had until 16 November
    2026; false, the codec's catalog as it was. `OWN_KNOBS_FOR_EVERYONE`
    is asked first, so WHILE IT IS ON THE NAM SWITCH DECIDES NOTHING:
    turning `NAM_KNOBS_FOR_EVERYONE` off alone closes nothing, and taking
    the NAM block's knobs back to his account means turning both off.
    Where a block is not in the account's Edit it is
    marked `knobs: false`, Edit says "This block's knobs aren't in the app
    yet", and a read or write of Edit's at its id is refused at the way
    out (bleWire gen3Sender, `ownEditOf`). Edit's own door
    (`EDIT_FROM_STORE`) still decides whether a copy edits at all.
  - *What is in it: only what is certain.* Eight knobs: Input Gain
    (setting 5), Bass, Mid and Treble (10, 11, 12), Bright (14) and Bright
    Cap (15, in pF, along a logarithmic travel), and the block's Level (1)
    and Balance (2) entered as every block's are, so Edit treats them as it
    treats any (the Level a box to type in, never below the floor; Balance
    no knob on the phone). And six switches, numbered as the UNIT numbers
    them (Axe-Edit sorts its menus by the alphabet): Bypass Mode (3: 0
    THRU, 1 MUTE), Phase Invert (6: 0 NORMAL, 1 INVERT), Scene Ignore (7:
    0 OFF, 1 ON, in the list since 1.90.51), Tone Stack
    Location (8: 0 PRE, 1 POST, 2 OFF), Tone Stack Type (9, twelve names)
    and Input Mode (13: 0 LEFT, 1 RIGHT, 2 SUM L+R). Every number was read
    off his unit but two, PRE and RIGHT, which are the one choice left in a
    list of three; the file's own comment says which is which. A test holds
    the rows to two reads of channel A, before and after he set four of
    the switches in Axe-Edit, coming out as Axe-Edit showed them.
  - *The switches are drawn since 1.90.52, for his account* (a block's
    params read carries them in `enums`): see "A block's list settings in
    Edit", below. Before that the six were read, guarded and could be
    written through the wire, and had nothing on screen.
  - *What is left out, so no frame can be built for it:* Type, the capture
    (0: 257 slots named by whatever is loaded on that unit, numbered from 0
    where Axe-Edit counts from 001, so the block has no model picker and
    no model write, `typeId: null`); the block's own bypass (4), which
    Play's on and off does; and values 16 and 17 of each channel, which
    follow the capture and are never written. Edit says the
    capture is chosen on the unit (lib/gen3Catalog `NAM_ON_THE_UNIT`),
    except where the capture picker is drawn (his account, below, under
    TONE3000): the capture still has no row in Edit's list, and is picked
    by the captures' own write, never Edit's.
  - *The same list and the same switch carry the III's other own blocks
    since 1.90.49* ("Want to get it all done", 13 November 2026): the IR
    Player, the Vocoder, the Crossover, Tone Match and Dynamic Distortion,
    his account only. A knob is in the list when Axe-Edit names it, the
    unit gave its range, and the number in the block's whole read comes
    out as what the unit showed (a test holds every row to its read). A
    number part-way along the travel also proves how the travel runs;
    where it sat at an end the row says "end only" (a cut frequency takes
    its type code's travel, which other settings proved logarithmic; a
    percentage is a straight line). A switch is in only when the unit
    listed its choices itself. LEFT OUT: what read the same as its
    neighbours (the Crossover's four levels and four pans, the IR Player's
    two IR levels and pans, the Vocoder's 48 band knobs), anything with no
    name on Axe-Edit's page, every bank, number and length of an impulse
    response, and Tone Match's start, match and export controls. Dynamic
    Distortion's Type is a switch, not a model. One way only for all of
    them. TURNED ON HIS AX3 AND RIGHT, 16 November 2026: "I verified knobs
    are working correctly on the 5 AX3 blocks" (Justin; which connection
    he used, over Bluetooth or through the Pi, was not said, and no log
    came with it). OPEN TO EVERY ACCOUNT SINCE 1.91.2, the same day: "Yes,
    open the knobs for everyone now" (`OWN_KNOBS_FOR_EVERYONE`, true). Over
    Bluetooth or the unit's USB cable only, where Play already draws these
    blocks for everybody; through the computer they are still New blocks
    to every account but his (`OWN_BLOCKS_THROUGH_COMPUTER_FOR_EVERYONE`),
    and their list settings are his (`EDIT_SETTINGS_FOR_EVERYONE`). An FM9 has no hand-written
    list: there these blocks keep their on and off and no knobs.
  - *THE CODEC HAS A MINED TABLE FOR FIVE OF THE SIX, AND IT PUT TWO
    NAMES RIGHT* (found 13 November 2026). forgefx-midi's AXE3_PARAMS
    carries VOCODER, CROSSOVER, TONEMATCH, IRPLAYER and DYNDIST, from the
    editor's own definitions, with the same record counts as his unit's
    reads; nothing reached them because the codec has no effect id for
    those blocks. The Vocoder's Frequency Shift is setting 5 (0.5 to 2)
    and its Filter Resonance setting 9 (0.2 to 5): the hand-written list
    had the two names the other way round, since both read 1.000, and is
    corrected in 1.90.51. The mined table also names what a read could not
    settle (the Crossover's levels are 2 Low Left, 3 Hi Left, 4 Low Right,
    5 Hi Right, its pans 6 to 9 the same order; Tone Match 4 is Match, 13
    Reference Solo; the Vocoder's 17 is its global mix), but its ranges
    are not all what the unit shows (Dynamic Distortion's Drive is 1 to
    1000 there and 0 to 10 on the unit's screen), so the hand-written rows
    stay what both ends serve. Check a name against it before guessing.
  - *THROUGH THE COMPUTER THE SAME LIST IS SERVED BY THE COMPUTER APP,
    from the release that carries ForgeFX 0488f11* (1.90.51: "let's get
    the computer out built ... right now I have no knobs showing when I'm
    connected over raspberry pie"). ForgeFX's server/src/ownBlocks.ts is
    this list, for an Axe-Fx III only (its ids mapped to their families in
    the III's profile, the rows served in the mined table's place, no
    editor layout, no walk laid over them). THE TWO ARE CHANGED TOGETHER:
    a row added or renamed in mobile/src/lib/axefx3-own-knobs.js goes into
    ownBlocks.ts, a new pin and a computer release. The chain read still
    passes these blocks on with no slug, so the phone still names them
    (lib/ownBlocks, below) and marks one whose knobs the computer answers
    `turns: true` in place of `knobs: false` (`turnsThroughComputer`: a
    III only, by the same level as over Bluetooth). Edit's own list and
    the hold pop-up take a `turns` block (lib/device `editBlocks`,
    `knobBlocks`); it is still `unknown` to the chain editor and never
    offered to Modifiers. On an older computer app its read answers no
    knobs and Edit says "Update the computer app to turn this block's
    knobs." (`OWN_KNOBS_NEED_COMPUTER`), so COMPUTER_NEEDED did not move.
    NOTHING HAS BEEN TURNED THROUGH THE COMPUTER ON THESE BLOCKS YET: his
    Raspberry Pi is the first check. The browser and the computer's own
    window name them on Play since 1.90.56, his account only (below); their
    Edit still says New block.
  - *THE NAM BLOCK'S KNOBS HAVE BEEN TURNED ON A REAL UNIT, AND THEY
    WORK.* "Knobs all work over Bluetooth correctly" (Justin, 13 November
    2026, his AX3 from his iPhone, app 1.90.48). That is the first write
    of Edit's to go to a NAM block, and the first knob of Edit's turned on
    any Axe-Fx III: the knob write every gen-3 knob gets (fn 0x01, 52 00
    for its place) is taken there. A NAM's knob was never sent the typed
    way, and since 16 November 2026 no gen-3 knob is (gen3-edit "ONE WAY
    ONLY", below under "What made knobs not take"). NOT TURNED YET: the NAM
    block's six switches (Edit draws none, so there is nothing to tap).
    The knobs of the other five blocks in the list, which have a switch
    of their own (`OWN_KNOBS_FOR_EVERYONE`) and did not open with the NAM
    block's, were turned on his AX3 on 16 November 2026 and opened to
    every account the same day (above).
- **A block's list settings in Edit, under its knobs: built 13 November
  2026, OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then)** ("Yes, I like B for the edit screen" and "Menu
  style B", of three ways shown on a NAM block; the picture is in the
  session's scratchpad, not the repository). Edit drew knobs and nothing
  else; every setting that is one of a list (Bypass Mode, Tone Stack Type,
  Input Mode) came with each block's read, in `enums`, and had nowhere to
  go. Now, under the knobs and the Level of the page showing, a SETTINGS
  heading and one entry a setting (mobile/src/lib/editSettings.js,
  components/BlockSettings.js): two or three choices are buttons, one tap
  (`SHORT_MOST`); more is one button with its name over the choice it is
  on, which opens a list (with a find box from thirteen choices).
  - *The switch* is `EDIT_SETTINGS_FOR_EVERYONE` in features.js, true since 2.0.1 (false until 17 November 2026):
    his account only (lib/useEditSettings). It opens when he says so, with
    its What's new line then. NO SWITCH OF ANY BLOCK HAS BEEN TAPPED FROM
    THE APP ON A UNIT: his first tap is the first check.
  - *Every unit and connection Edit opens on*, since the settings come
    with the block's own read and go out by the write Edit already had for
    one (lib/device `setEnum`: through the computer its route, over
    Bluetooth the wire's typed write, held to the unit's catalog as ever).
    After a choice the block is read again (a choice can change what other
    settings read, and which pages there are), and what the read says is
    what the buttons show.
  - *Which page a setting is on* is the one Fractal's editor has it on,
    as the knobs are (`settingsByPage`, which reads lib/editPages and does
    not change it: that file is the browser's too). Mixer-row settings go
    with the Mix page; what the editor places nowhere, or on a page with
    no knobs of ours, goes on the last page (Extras); with no pages from
    the unit, the last page (a NAM block's only one).
  - *Words are the unit's own* ("THRU", "SUM L+R"): nothing is renamed.
  - *They are short buttons.* "Make these buttons a little bit smaller
    they're kind of big" (14 November 2026, of a NAM block's page): a
    choice is 44 points tall, as Copy channel under it, and the button
    that opens a list 48 (`SETTING_TALL`, `SETTING_LIST_TALL` in
    lib/editSettings). Not the full button height again.
  - *Left out:* a list with one choice, one the unit gave only numbers
    for, the block's own bypass, EVERY SETTING OF A CAB (its lists are
    impulse responses and mics, the cab picker's), and the hold pop-up,
    which stays knobs over channels. The browser draws none: that is a
    computer release nobody has asked for.
- **The block reader is how a block is asked what is in it** (12 November
  2026: "Yes build the NAM reader now"). No catalog named what is inside
  the NAM block, and through the computer it is still a New block. So
  Developer → Testing → Block reader (mobile/src/components/BlockReader,
  lib/gen3-describe, bleWire `gen3Describe`), his account only, over
  Bluetooth or the unit's USB cable into the phone, on an FM3, FM9 or
  Axe-Fx III: a block the unit has just listed is read whole and then asked
  to describe each of its settings (function 0x01 with a view: its range,
  its value as the unit writes it, the names in its lists), and what comes
  back is text he copies and pastes here.
  - *It only asks.* One way out (`describeAllowed`), and the wire answers
    it for nobody else and only for a request that says it is the reader's.
  - *It asks less than the computer's own walk* (forgefx-midi liveWalk,
    which this is a port of for one block): settings 0 to 127, a label only
    of a setting that is plainly a list, 48 labels at most, a pause before
    every question, and it stops at the second in a row with no answer. A
    label asked of a setting with no list froze an FM3 once (FORGEFX-32 in
    the codec's notes; switching it off and on cured it). Never loosen
    these to get more out of a unit.
  - *The unit does not say a setting's NAME.* Those are matched by hand
    from what he reads off the AX3's own screen or Axe-Edit III (never a
    picture of theirs committed). That is how NAM got its list (above);
    opening it to customers is a store version if it is new for them.
  - *It ran on his AX3 on 13 November 2026, and docs/ax3-readings.md is
    what it read.* It agreed with the app's own table on the block it was
    checked against (Input 1). NAM 1 and NAM 2 are the same: 16 settings,
    18 values a channel. The names came from Axe-Edit III's NAM page the
    same day, and a second read after he set four switches there gave
    their numbering; both are in that file, with a third read that named
    setting 7 (Scene Ignore). STILL NOT KNOWN: what values 16 and 17 mean
    (they follow the capture).
  - *Block 201, in every III preset, is the preset's Performance page*
    (ten controls: a label, the block it points at, the setting it turns),
    so it is in `NOT_BLOCKS` and no longer in the log's line of unnamed
    blocks. Its ten settings named the app's Axe-Fx III table right, ten
    for ten: the first check of ForgeFX's III tables against a unit, and
    Axe-Edit III's Perform page showed the same ten the same day. Edit
    itself was first turned on one that day too, on the NAM block (above). Reading that page into the
    app (his ten controls, his labels, per preset) was offered and not
    asked for.
  - *The blocks the app had no name for* ("double check we have all those
    blocks already set up", 13 November 2026). He put one of each in a
    preset, read them, and sent Axe-Edit III's page for each; the numbers
    and names are in docs/ax3-readings.md. Since 1.90.47 Play over
    Bluetooth draws and switches the Vocoder (134), Crossover 1 and 2
    (142, 143) and Tone Match (170) on an FM9 and an Axe-Fx III, and the
    III's Dynamic Distortion 1 and 2 (202, 203), for everybody
    (lib/gen3Catalog `OWN`). The III's were read off his unit (143 and 203
    are the next id of each pair, not read); the FM9's stand on Fractal's
    enum and Blocks Guide, not on a unit. The RTA (174) has no on and off,
    so it is in `NOT_BLOCKS` and never drawn. On the III they have knobs
    for his account since 1.90.49 (above); for everybody else, and on an
    FM9, Edit gives each its on and off. The switches (1.90.52) and the
    NAM capture picker (1.90.63) are both built since, his account only.
    Which of the Crossover's four levels and four pans is which was
    settled by the codec's mined table (above), not by a read.
  - *Through the computer the phone names them itself, OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then)*
    (1.90.48). "NAM shows up on Bluetooth but not when connected through
    my raspberry pie" and "I would rather use the pi if that's possible"
    (13 November 2026). The engine passes each of these on with its place,
    its on and off, its channel and its effect id, and no slug, and its
    on/off and channel routes take whatever id they are handed (ForgeFX at
    the pin: placedBlocks, setBypass). So no engine change and no computer
    release: lib/ownBlocks names a block the computer sent with no slug
    from the list the phone uses over Bluetooth (by the unit's name, an
    FM9 or a III only), lib/device takes it as a namer (`setChainNamer`,
    set once in lib/ownBlocksHere), and Play draws and switches it. IT
    STAYS `unknown: true`, so everything that moves or edits the chain
    still treats it as a New block (its cell held, never replaced, not
    opened in Edit): only `stageBlocks` lets it through, on `onPlay`. A
    hold on it opens its channels (`knobs: false`). The switch is
    `OWN_BLOCKS_THROUGH_COMPUTER_FOR_EVERYONE` in features.js, true since 2.0.1 (false until 17 November 2026);
    nobody has switched one through a computer yet, and his Raspberry Pi
    is the first check. Edit through the computer for these blocks came in
    1.90.51 (above): the engine serves their knobs, and the phone still
    names them.
  - *The browser and the computer's own window name them on Play too, OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then)* (1.90.56). "Nam blocks are showing in the APP but not
    computer" (13 November 2026, a picture of the computer app's window on
    his Raspberry Pi: an Axe-Fx III on a preset called NAM, no NAM tile).
    That end drew only blocks with a slug. shared/own-blocks.mjs is the
    phone's list for this end (the same ids, names and borrowed pictures,
    held equal to the phone's by test/own-blocks.mjs), and ONLY PLAY ASKS
    IT (src/components/Gig.jsx names a copy of the chain it draws): a tile
    with its on and off and, on a hold, its channels, switched by the id
    as Edit's strip has always switched a New block. The chain the page
    keeps is untouched, so Edit there, the chain editor and the report
    still say New block, and no knobs of theirs are drawn in the browser.
    The switch is `OWN_BLOCKS_ON_THE_WEB_FOR_EVERYONE` in that file, true since 2.0.1 (false until 17 November 2026)
    (`ownBlocksOpenTo(link.account?.id)`). It is inside the computer app,
    so it came with a computer release, and a change to the list is one
    too: KEEP IT IN STEP WITH mobile/src/lib/gen3Catalog.js `OWN`.
  - *AND THE CHAIN EDITOR CAN ADD, MOVE AND REMOVE THEM, OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then)
    (1.90.75).* "Looks like NAM blocks and some others are missing from
    the chain editor when adding new blocks not currently in the chain"
    (15 November 2026). The editor works through the computer only, and
    its list of blocks to add is the computer's (GET /blocks), which the
    engine builds from a codec table that stops before these blocks
    (forgefx-midi `EFFECT_BASES`: no NAM, IR Player, Vocoder, Crossover,
    Tone Match or Dynamic Distortion). The engine's route that PUTS a
    block in a cell takes any effect id, so nothing changed on the
    computer: the phone adds its own names to the list
    (mobile/src/lib/ownBlocks.js `ownInPalette`) and the browser the same
    (shared/own-blocks.mjs), held equal by a test, and a block of theirs
    that is in the chain is the editor's own to move and remove
    (`ownInChainEditor`; it was held as a "New block" with nothing to
    press, which would have left a NAM just added with no way out). Only
    the editor is handed that copy: Edit, the report and the rest still
    see the block as they did. NOT PROVEN ON A UNIT: nobody has seen an
    editor place one of these with that message, and the second of each
    kind (NAM 2, IR Player 2 to 4, and so on) is the id after the first,
    never read off a unit. The editor re-reads the chain after every add
    and says when the unit did not take it, which is how his first try
    will tell. Same switches as the names
    (`OWN_BLOCKS_THROUGH_COMPUTER_FOR_EVERYONE`,
    `OWN_BLOCKS_ON_THE_WEB_FOR_EVERYONE`), both true since 2.0.1 (false until 17 November 2026). Not over Bluetooth
    or a USB cable: the chain EDITOR is not there (the Bluetooth blocks
    read carries no positions). The messages that place a block and join
    a cable are, since 1.90.76, for Quick build (see "The chain over
    Bluetooth", below).
  - *AND THEY HAVE COLOURS IN THE DEFAULT LOOK, since 1.90.73.* "We need
    to build out those block colors because the new ones you added are
    just all gray" (14 November 2026, Play on his Axe-Fx III: DYN, TON,
    NAM, NAM 2, VOC and IRP grey in a row of eleven). Match my unit had
    always had a colour for each, read from Axe-Edit III's own block
    pictures (src/lib/blockPalettes.js `PALETTES.gen3`, which says where
    each came from); the Fractal Remote look, which is the default and
    the one he wears, is the old table kept as it was, and anything it
    never knew was the unknown block's grey. `LEARNED_ON_PLAY` in that
    file gives the five the gen-3 colour there too, one source for both
    looks, by the spelling Play's own names come with (an Axe-Fx II's
    "NAM Player" is still unknown in that look, like every other name
    learned since). HE ASKED FOR "the screenshot I sent that shows all
    the blocks from the quick edit screen off the Axe-edit": IT IS NOT
    IN THIS CONVERSATION (every picture in the record was looked at; the
    only Axe-Edit one is the NAM tile crop of 14 November). The colours
    used are the ones already on file from the editor's pictures. If he
    sends it again, check the five against it and move the gen-3 values,
    which moves both looks.
  - *THE NAM BLOCK HAS ITS OWN PICTURE, since 1.90.72: a small neural
    network in a rainbow.* "Make the NAM block look similar to this. but
    with the same aesthetics that we use in our app now. But like with the
    rainbow type color in that same type of glyph" (14 November 2026, with
    a picture of the block as his editor draws it). It wore the amp's.
    OUR OWN DRAWING, AND IT STAYS SO: scripts/nam-icon.mjs draws both
    files from nothing (a textbook network, three, four and three dots,
    a plain rainbow), test/nam-icon.mjs holds the files to the script dot
    for dot, and the picture he sent is in no commit: the rule about
    artwork from Fractal's editors (above) is why it is made this way.
    Two files in mobile/assets/icons: `nam.png`, white like every other
    block's, and `nam-rainbow.png`, in its own colours with a thin dark
    edge (without it the blue end vanished on the lit purple tile). The
    tile keeps the app's grammar: the fill still says on, the rainbow is
    drawn as it is lit or not, and where a tile is one colour by rule
    (grey when off, the quiet outline) the white one is tinted like every
    other. The phone has no gradient and no SVG, which is why the rainbow
    is baked into a file; a drawing package would have been a build.
    Both ends: `blockIconOwn` (mobile/src/lib/blockIcons.js, and
    src/lib/blockIcons.js with `pictureWears`), the lists held equal. In
    the browser it is inside the computer app, so it came with a computer
    release. To change the drawing, change the script, run it, and the
    test follows; never drop a picture file in by hand. AN INDEPENDENT
    READ before it went out found three things, all fixed: the violet
    end faded into the lit purple tile at the smallest picture (the dark
    edge is wider and darker now, and under the lines too, which had let
    a fifth of the tile through); the edge's blend was worked out wrong
    where it met the colour; and on an iPhone, a grey tile switched on
    would have shown the old white picture in the system's blue for a
    frame (the two pictures are two image views now, by `key`). The
    script also spells its square roots out, because Math.hypot is only
    promised to be close and the test draws the files again on GitHub.
  - *A value's text is a C string in a 32-byte buffer*: the text, a NUL,
    and old bytes from earlier answers after it. The codec's decodeReply
    trims noughts off the end and wants the rest printable, so every value
    with a unit read "?" on his AX3. The reader takes the bytes up to the
    FIRST NUL (gen3-describe decodeDescribe), on purpose unlike the pinned
    codec, which has the same blind spot. What still is not text is
    printed as it came, never a bare "?".
- **The chain editor through the computer, on his Axe-Fx III: it works,
  NAM blocks included.** "Chain editing and adding a NAM block to empty
  preset works." (15 November 2026, the phone on 1.90.76 through the
  Raspberry Pi 5 on computer app 1.90.63, with his log.) What the log
  shows: two blocks swapped in a row and landed (Cab 1 and NAM 2), Chorus 1
  put into an empty row, NAM 1 (block 206) and NAM 2 (207) each put into
  preset 386 and found there on the read after, the preset saved each
  time, and NAM 1 switched off from Play. docs/ax3-readings.md has the
  lines. Quick build and the starter chains are not in that log (they are
  in the next one, the same day: below).
- **Quick build and starter chains: built 15 November 2026 (1.90.76),
  OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then).** "Let's also look into building out a way to build a
  preset quickly from an empty preset. Maybe a "quick build" to build what
  blocks go in them (including NAM blocks) and a quick default starter
  chain option as well with settings a user where A user can create their
  own custom starter chains with what blocks they want in their starter
  chain." Then, of the four pictures (in the session's scratchpad, not the
  repository): "The four screens are good. I need everything with the
  chain builder to work over Bluetooth also" (15 November 2026).
  - *What an independent read found before it went out, all fixed, each
    with a test seen to fail without its fix (15 November 2026).* THE UNDO
    LEFT A PRESET SILENT: the usual empty preset is an Input, a row of bare
    wires joined end to end, and an Output; the build sends its cables over
    those joins, and the Undo cut every cable the build had sent. It now
    cuts only the cables the build ADDED, gives each cell its bare wire
    back, and joins the preset's own cables again (`plan.prior`,
    `undoSteps`), and its read back asks after the wiring too
    (`undoUnjoined`). A PRESET CHANGED BY A FOOTSWITCH PART-WAY got the
    rest of the build. THE UNIT ITSELF IS ASKED WHICH PRESET IT IS ON
    BEFORE EVERY STEP (rig `unitOnPreset`: same, moved, or unknown), and
    nothing else is gone by: the preset on the screen stands still while
    the chain is written, and the news does not always come (through a
    computer a preset changed at the unit is a scene, or nothing; over
    Bluetooth a gen-3 unit says nothing of its own footswitch). Moved, or
    a unit that will not say, and the run stops; the number the steps are
    held to is taken BEFORE the chain is read; and the words say whether a
    run was stopped, never began, or had finished (`PRESET_MOVED`,
    `PRESET_MOVED_BEFORE`, `PRESET_MOVED_AFTER`, `UNIT_QUIET`), with nothing
    read back as this preset's once the unit is on another. A first cut
    asked only when preset news had come in, which a second read showed
    never comes through a computer. An Undo is not run over a block swapped into one of
    its cells since (`undoStale`, read fresh first). A block the unit
    refused in the middle of the row is said as a row with no sound; a
    missing Input or Output has its own words, never the CPU sentence;
    "0 blocks" is never said. A preset with its Input and Output on
    different rows says so in place of a greyed-out picker
    (`buildBlocked`). A list of blocks that could not be read says the
    unit did not answer, with Try again, never "This unit has no Drive…".
    Chains made in Settings with no unit linked go to the first unit that
    links (`adoptStarters`); they were kept and never seen again. Save the
    preset only ever ARMS the save (`saveTo.arm`). Where the app has no
    Save on the connection the sheet says to save on the unit. No words
    name Edit chain, which is not there over Bluetooth.
  - *And a second read, of those fixes, found more, fixed the same way.*
    "Connected" was still said over a row whose Output the unit had refused
    (its cell was a bare wire, fed from the row): `joinBreak` now wants the
    Input and the Output to BE there. Where a chain read shows no wiring at
    all (an older computer app), the Undo cut every cable in the row: it
    cuts none now (`wiringKnown`) and says it left them. Out of a six-row
    unit's top row the app can make half the cables, and the Undo left all
    of them out. "Nothing was added" stood over an Input the app had added.
    A count nobody confirmed ("Took the 5 blocks back out" after a read
    that never came) is not said. Couch-made chains were moved on the rig's
    unit name alone, which the demo leaves behind and a VP4 sets too: they
    move only when Quick build has just read a real unit's blocks. THE
    LESSON AGAIN: the fix for "a preset change slips through" had its own
    way for one to slip through. And a third read, of THOSE fixes, found
    the edges of the new "will not say" answer: a -1 on the screen (a unit
    gone quiet) taken for another preset; "after the build was sent" said
    of a run that had stopped; a result card, "the chain has been read
    again" and all, for a build of which nothing was sent or read; a chain
    read on a new connection, before the wire knew the unit's preset, with
    nothing for its closing question to be compared with; and the live
    read's proof settled by a read that straddled two presets.
  - *What it is.* On a preset with nothing in it but its Input and Output,
    Edit shows Quick build and the starter chains in place of "This preset
    is empty." (components/QuickBuild), and Play one Quick build button
    under its empty-chain line, which opens Edit with the sheet up. The
    player taps blocks in order (NAM and the III's other own blocks are in
    the list, through lib/ownBlocks `ownInPalette`), the app reads the grid
    fresh, refuses if the preset is no longer bare, places them in one row
    (the Input's row, else the second) and joins them from the Input to
    the Output, reads the chain back and says what landed, with one Undo
    and Save the preset. WHAT THE CARD SAYS IS WHAT THE READ BACK SHOWS,
    never what was sent: "Built and connected" only where every cell from
    the one after the Input's to the Output's is fed from that row
    (`joinBreak`); otherwise "Built, but not joined all the way", with the
    column where the signal stops. A read back that failed is said as not
    read (`NOT_READ`, and `UNDO_NOT_READ` for an Undo), never as an empty
    chain or as everything taken back out. A starter chain is such an order, named and kept
    on the device, one drawer per unit (`fractal.starterChains`); "Classic
    rig" (drive, amp, cab, delay, reverb) comes with the app and can stop
    being the default but never be changed. Settings → My rig → Starter
    chains makes, renames, orders (Move up / Move down) and removes them,
    with no unit linked if need be (the unit's list as last read, else
    every family by name).
  - *The rules, the words and the plan are one file*, shared/starter-chains.mjs
    (the phone's copy generated). NOTHING UNDER src/ IMPORTS IT YET: the
    browser's half is a later change and a computer release. The plan is
    split-chain's own steps (every place, then a cable out of each column
    up to the one before the last, never out of the last), run by
    `runPlan`, and its Undo is the exact inverse, taken back only as far as
    a stopped run got.
  - *The switch* is `QUICK_BUILD_FOR_EVERYONE` in features.js, true since 2.0.1 (false until 17 November 2026)
    (lib/useQuickBuild). Where it is drawn is lib/quickBuild
    `quickBuildHere`: never a VP4, only where the unit's capabilities say
    `gridEdit === true`, and only on this preset's own chain. It opens to
    everyone when he says so, with its What's new line then.
  - *THE COMPUTER NEVER SENT `gridEdit`.* ForgeFX's drivers carry it, but
    the capabilities it serves are a curated subset that leaves it out, so
    the phone says it itself from what is there (lib/chainShape
    `withGridEdit`, asked in lib/device `detect`): `gridRouting` (the
    gen-3 units) or a linear unit of FOUR slots that is not a VP4 (the
    AM4); the demo every unit but its VP4. NOT an Axe-Fx II (its driver
    places blocks and lays no cables, so a row could not be joined: a no
    until the plan can build a grid row with no cables) and NOT an Axe-Fx
    Standard or Ultra (linear, 48 slots, no placing at all). A wire that
    says `gridEdit` itself is believed as it is.
  - *OVER BLUETOOTH IT IS THE SAME SCREENS.* They reach the unit through
    five calls of lib/device and nothing else (blockCatalog, gridCells,
    placeBlock, clearCell, setCable) and never ask which wire is under
    them (a test holds both). The Bluetooth wire answers those four routes
    and says `gridEdit: true` for his account since the same change ("The
    chain over Bluetooth", below), so Quick build opens there too, and on
    the unit's USB cable into the phone.
  - *AN AM4'S CHAIN READ COUNTED FROM ONE ON THE PHONE, AND IS PUT BACK TO
    ZERO SINCE 1.90.76, FOR EVERY ACCOUNT* (lib/chainShape `chainFromZero`,
    in lib/device `presetBlocks`, as the browser has done since September;
    the one part of this change a customer sees, and its What's new line). ForgeFX's
    am4.ts placedBlocks answers slots 1 to 4 and the Bluetooth wire the
    same, so through the computer the phone's chain editor called slot 1
    "slot 2", and taking out the block in the first slot cleared the
    second. Not the demo, whose AM4 counts from zero. ITS ROW IS PUT TO
    ZERO TOO: both answer `row: 1`, a linear unit's one row is row 0, and
    left at 1 the chain editor drew a second, empty lane over a full AM4,
    where an Add went over the block already in that slot. The browser's
    zeroBasedChain moves the column only: check it for the same lane the
    next time the browser's chain editor is opened (a computer release).
  - *HIS FIRST TWO BUILDS, 15 NOVEMBER 2026: EVERY BLOCK IN, AND THE
    SECOND KNOWN TO BE NOT JOINED.* "I'm confused by the built but not
    joined? Can't build an auto joined rig? Or make sure the user selects
    what's needed to build a playable starter rig?" His Axe-Fx III through
    the Raspberry Pi (computer app 1.90.63): two empty presets (388, then
    389), the app put an Input, the picks and an Output on ROW 2 and sent
    the cables, every message was taken, and BOTH were read back with
    every block in ("6 in, 0 not", "4 in, 0 not": that line is only
    written from a read back). 389's showed the first cable not there, by
    the card he saw (whether the others took, it did not say). Whether
    388's row read as joined is NOT KNOWN: the log line did not yet say,
    and its card is not in the log. One row seen not joined, then, not
    two. The player had nothing more to
    pick: the app adds the Input and Output and joins the row itself. THE
    MESSAGE THAT JOINS TWO CELLS WAS WRONG for a six-row unit's row 2
    ("The chain over Bluetooth", below, has the whole of it;
    docs/ax3-readings.md has his log and the bytes). Since 1.90.82:
    - *A six-row chain goes on the THIRD row* where the preset has no
      Input or Output to say (`homeRow` in shared/starter-chains.mjs; an
      FM3 keeps the second, and a preset that has an end keeps its row).
      Along rows 3 and 4 the old message and the corrected one are the
      same bytes, so that row does not depend on which computer app is
      sending. HIS AXE-FX III HAS JOINED IT THREE TIMES, 16 November 2026:
      from the phone over a WIDI Master (report 913f344a, "6 in, 0 not;
      connected"), and through his Raspberry Pi on computer app 1.90.63,
      older than 1.90.82 and so sending the law's bytes, which are the
      corrected ones along this row (report adc7d553, "9 in, 0 not;
      connected", every column "fed from row 3"), and through the Pi on
      1.90.63 again (his capture log: 4 blocks, "6 in, 0 not; connected
      from the input to the output", 4.4 s from the tap). Those two bear
      out why the row was chosen. And a fourth time, 17 November 2026,
      through the Pi now on computer app 1.90.90, the first build through
      one that sends the corrected bytes (the same along this row): a
      preset he had emptied in the chain editor (seven Removes, each read
      back empty), 4 blocks, "6 in, 0 not; connected from the input to
      the output", 3.7 s from the tap, and the log's row names NAM 1.
      Not seen on an FM3 or FM9, or on any other row. Do not move it back
      to row 2 while computer apps older than 1.90.82 are about.
    - *The log says the whole row as the unit read it back*
      (`rowAsRead`: "row 3 as read: column 1 Input 1, column 2 Drive 1
      (fed from row 3), …") and whether it read as connected. The card
      says only where the row FIRST stops, and his log could not tell one
      cable lost from three. READ THAT LINE FIRST in his next log. Since
      1.91.8 it names the III's own blocks as the phone does (lib/ownBlocks
      `ownCellName`, handed in as `nameOf`): through the computer the grid
      read called NAM 1 "eid_206" (16 November 2026). Log only; the card
      and what is sent are as they were.
    - The card's words are as they were. Preset 389 was saved unjoined
      (and 388's build was never saved): no sound path, build again on
      another empty preset.
  - *STILL NOT PROVEN ON A UNIT:* a row other than row 3 that reads back
    joined (row 3 has, three times, on his Axe-Fx III: over Bluetooth and twice through
    the Pi, above); the Undo; on a six-row unit with the Input on the top
    row it builds there but lays no cables (that row's cable from an even column
    is still refused) and says so; and whether the unit keeps a bare
    wire's joins under a block placed over it is not known, so the plan
    joins every cell it places into again.
  - *WHILE IT BUILDS, A CARD THAT MOVES (1.91.4).* "Looks like everything
    worked. We need better feedback. Let him know the chain is building
    correctly, like a spinning circle or dots that are moving or
    something, as sometimes it feels like it's just frozen" (report
    913f344a: 56 seconds from the tap to the card, 51 of them the two
    whole-preset reads under one line of text that did not move). In the
    sheet's head, which never scrolls: three steps (Check the preset is
    empty, Put in the blocks and join them, Check what landed; an Undo's
    are Check nothing has changed, Take the blocks back out, Check what is
    left), React Native's own turning circle on the one going (no package,
    so no build), a tick on each done, a bar on each whole-preset read
    counted from the frames the wire keeps against the size known for the
    unit (gen3-grid `DUMP_CHUNKS`, `dumpBytes`; held at 99% until the foot
    has come), and a count of the steps sent. The words and the rules are
    shared/starter-chains `buildPanel`. The picker is hidden and kept, so
    no chip is tapped mid-build and More… is still open after one that
    failed; the ✕ is faded (Sheet `locked`, false everywhere else). Where
    the preset is read down a Bluetooth adapter from a gen-3 unit
    (lib/bleSwitch `gridReadTakesLong`: never an AM4, the unit's USB
    cable or the computer) it says "Over Bluetooth this takes about half a
    minute to a minute." before the tap and under the card, and "Keep the
    app open until it's done.": switched away, the phone stops the app,
    the read gives up part-way and the build fails. Through the computer
    it is the same card with no read bars (its read tells nothing, and
    the word never leaves the phone: lib/device `gridCells`). The unit is
    named from the rig's `deviceName`, never the capabilities, which carry
    no name. Nothing was made faster: both reads are needed (the wire
    refuses a write before a read, and the card says only what the read
    back shows) and the live read is not believed.
  - *The browser's Starter chain* (src/components/GridEditor.jsx, every
    account, its fixed five) is another piece of code, with its own row
    rule since 1.90.82 (`starterRow`): on a six-row unit, the row the
    preset's own Input is on, else its Output's, and the third where it
    has neither; on every other unit row index 1, wherever the ends are,
    as it always was. An independent read found the first cut of it sent
    every six-row preset that HAD an end to row index 1, so a preset with
    its ends on the third row (which Quick build and this button now
    make) got a second Input and Output beside them. IT STILL DOES NOT
    READ THE ROW BACK: it says "Built a starter chain" on the unit's
    not refusing, so through a computer app older than 1.90.82, on a
    six-row preset whose ends are on row 2, it reports a row built that
    is not joined, as it always has. Two more things it does not mend: a
    six-row preset with its ends on the TOP row is built there, where
    every other cable is refused (it says how many, afterwards), and one
    with its Input and Output on DIFFERENT rows is built on the Input's
    with an Output asked for there too, where the phone's Quick build
    refuses in words.
  - *Next:* the browser's half of Quick build, and the chain EDITOR over
    Bluetooth.
  - *A preset whose scenes have no names is not asked for them again,
    since 17 November 2026, for every account.* His log that day (his AX3
    through the Raspberry Pi) had five "GET /store/config/scene-names-…
    failed — not found" lines for every unnamed preset: the computer files
    a preset's scene names only when one exists. The two asks at the
    preset change stay; the follow-ups at 4, 9 and 18 seconds (rig.js
    `followComputerNames`, for an AM4 whose names the computer files a few
    seconds after its own read) are not made once the unit's own read of
    that preset has said every scene is blank (`unnamedAt`). Where no read
    answered (a stale copy, an AM4's failed read, an older computer app)
    the follow runs as before, and a test holds it. And a "not found" from
    the computer's store is no longer logged as a failure (relay.js, as the
    browser already did); every other failure still is. Nothing on screen
    changes. Seen on the bench only: his next log is the check.
- **Saving over Bluetooth is built, OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then), since 1.90.52 (13
  November 2026).** He had thought it existed ("I think we can actually
  save on Bluetooth now", 12 November, and was told it did not), and then
  asked for it: "It still says we can't save in Bluetooth when you pull up
  the quick edit menus and stuff. Please enable that and remove the
  warning."
  - *What is sent* is the computer app's own save, byte for byte
    (mobile/src/lib/bleSave.js, held to forgefx-midi's frames by a test):
    on an FM3, FM9 or Axe-Fx III, function 0x01 with 26 00 and the slot
    (buildStorePreset); on an AM4, action 0x1B with the location
    (buildSaveToLocation, which ForgeFX calls hardware-confirmed). NEVER A
    VP4, whose wire has no save.
  - *Only over the preset the unit is on.* There is no "save to another
    slot" anywhere in it. The Save button asks the unit where it is
    (shared save-wait `stillOnPreset`), and the wire asks again itself
    straight before the frame (bleWire `storePreset`: a gen-3 unit's
    preset, an AM4's structure read afresh); a unit that has moved, or
    does not say, is sent nothing. The way out (gen3Sender, am4Sender)
    passes a frame of a save's shape only while that one save is being
    sent, and only as the save over that slot (`saveAllowed`).
  - *The switch* is `SAVE_OVER_BLUETOOTH_FOR_EVERYONE` in features.js,
    true since 2.0.1 (false until 17 November 2026). lib/bluetooth `saveOverBluetooth()` (his account, or the
    switch) is handed to the wire as `save`, which also wants Edit open;
    the wire's capabilities then say `supportsSave`, a change counts as
    unsaved (rig.noteEdited), and Edit's Save and Play's appear as they do
    through a computer (components/SaveToSlot, whose Bluetooth path calls
    lib/device `saveOnWire`).
  - *The note is gone where the app saves*: Edit's one-time line that a
    change is lost unless it is saved on the unit (BLE_NOTE, and the
    cable's) is not drawn in Edit, the panel or the hold pop-up
    (lib/editWords `editNoteUp`), and the Bluetooth page says Save among
    what Edit does and drops its sentence about saving (`editingLine` and
    `limitsLine`, with `saves`). Every other account reads every word as
    before.
  - *NOTHING HAS BEEN SAVED FROM THE PHONE TO A UNIT YET.* His first save
    is the first check, on each unit: an AM4, an FM3 and an Axe-Fx III are
    his to try; an FM9 he does not have.
  - *OPENING IT TO CUSTOMERS IS A STORE VERSION, not the switch alone.*
    Every copy out was reviewed with notes, and a listing, that say there
    is no saving over Bluetooth, exactly as Edit over Bluetooth was until
    1.90.0. So it goes in a build pair's pull request, keyed to that store
    version as `EDIT_FROM_STORE` keys Edit, with the review notes, What's
    New and the website's pages saying so, and never by an update.
    (IT OPENED ON 17 NOVEMBER 2026, in 2.0.1, by the switch, on 2.0.0 copies
    only: *Everything that was his account's is open*, above, says why a switch was
    enough that day.)
  - Bluetooth → What Bluetooth can't do (lib/editWords, screens/Bluetooth
    `DIFFERENT`) still says, for everybody: no moving, adding or removing
    blocks (true for every account but his since 1.90.76: "The chain over
    Bluetooth", below), no modifiers, renaming or copying a channel, a cab chosen with
    the computer on the three gen-3 units, and no looper, volume button,
    unit metronome click or Footswitches page (his account has the volume
    button on an FM3, FM9 or Axe-Fx III since 16 November 2026, and the
    line drops it for him there: "The Output block's levels", below). Keep
    that page true whenever one of these is built.
- **The switch is one line**: `EDIT_FROM_STORE` in
  mobile/src/lib/ble-rule.js, one entry per unit whose knobs are built,
  null until a store version opens it. To get it out to everyone, set the
  unit to that store version on both phones in that build's pull request
  (`am4: { ios: '1.90.0', android: '1.90.0' }`), with the review notes and
  What's New saying editing works over Bluetooth on that unit. Never by an
  update: the listing and every copy's review notes say editing does not
  work over Bluetooth (the same rules as Bluetooth itself, below). The
  ledger holds each unit the same way, on its own: the build's row names
  the units it opened ("Editing over Bluetooth for customers: AM4, FM3",
  the Bluetooth page's names and nothing else in the list), and
  `EDIT_OPENED_AT` in test/ledger.mjs pins each of those units on its own
  entry, in the first pull request after the build. A unit the row does
  not name stays null, or is keyed to a later store version of its own and
  gets its own row and pin with that build.
- **The catalogs are generated**, mobile/src/lib/am4-knobs.js by
  scripts/am4-knobs.mjs, and fm3-knobs.js, fm9-knobs.js and
  axefx3-knobs.js by scripts/gen3-knobs.mjs, from forgefx-midi at the
  commit desktop/forgefx.lock.json pins (tests hold each to it). A new
  codec pin means running both scripts on it. Each gen-3 catalog comes
  from that unit's static tables through ForgeFX's own profile for it
  (server/src/devices.ts PROFILES: the FM9's family-shaped rosters, the
  III's ranges merged over its table and its read rosters); the computer
  may lay a walk of the unit over them, the phone cannot.
- **Every frame of Edit's is held** before it goes (am4EditAllowed;
  gen3Sender with the unit's own fm3EditAllowed, fm9EditAllowed or
  axefx3EditAllowed, picked by the frame's model byte): a read only of a
  block the unit has just said is in its preset, a write only to a setting
  the unit's catalog names on such a block, within its range. AM4_ALLOWED
  stays as it was for everything else, and everything a gen-3 unit was
  sent before Edit goes as it went. A request is Edit's only when it says
  so (device.js `EDITING`), so Play's own read of the amp, for its boost,
  stays refused over Bluetooth.
- **What made knobs not take over Bluetooth, and the rules since (16
  November 2026).** His logs showed four faults, all fixed with a test seen
  to fail without each fix:
  - *A block's read was cut in the wrong place.* His Axe-Fx III sent a NAM
    block as four channels of 27 values where the list says 18; 18 divides
    108, so the app took six channels of 18 and read every channel but A
    from the middle of another (Bass showed 8, Bright Cap 10 pF, and every
    knob on B or D "didn't take"). A block has four channels at most. A
    read is cut by the block's own channel count where its list says it
    (`channels` in lib/axefx3-own-knobs.js, from docs/ax3-readings.md),
    else by the stride only where that makes four or fewer, else in four
    (gen3-edit `sliceOf`); the log's read line says the count, the stride
    and where the channel starts. ForgeFX cuts the same way since 426fc0c
    (gen3.ts #channelSlice, ownBlocks.ts `channels`, the same counts as the
    phone's, held equal by test/run.mjs), pinned in 1.90.87, so a NAM block
    read through the computer or the Raspberry Pi has the same channels
    once the computer app has taken that release. Not seen on a unit
    through the computer yet.
  - *The backup write broke settings.* When a knob's check did not read
    back as asked, the app sent it again as a typed write of its 0-to-1
    place, and a gen-3 unit takes a typed write in the setting's OWN
    units: Look-Ahead Time went to its maximum and Bit Reduce to nought on
    his FM3, after a check that had read nothing at all. Now a check that
    heard nothing sends nothing more and Edit says "Couldn't check that …
    took: the unit didn't answer. It may have." (device.js `unverified`,
    the browser's rule; with nothing read after it either, the asked value
    stands on the knob, which had jumped back to the old number and then
    sent nothing when turned back there), and EVERY GEN-3 KNOB IS ONE WAY ONLY: its place
    (52 00), never the typed way (gen3-edit; asked for, the wire answers
    `{ok: false, unsent: true}` and nothing goes). THROUGH THE COMPUTER TOO,
    since 1.90.87: on a unit whose driver lays cables (`gridRouting`: the
    FM3, FM9 and Axe-Fx III) the phone (device.js `oneWayKnobs`) and the
    browser (forgefx.js setParamConfirmed) send a knob its place alone,
    whatever encoding was remembered for it, and a miss the check heard is
    answered with what the unit holds, never a second write. ForgeFX's
    setParam still sends the typed 0-to-1 place when asked `continuous:
    false` (an older app asks it), and setEnum's typed ordinals are right
    and stay; an AM4 and an Axe-Fx II keep the second way.
  - *Whole numbers were drawn as knobs.* What the codec lists as a whole
    number (forgefx-midi FM3_FAMILY_JOIN_DISCRETE, FM9_ROUNDTRIP_DISCRETE,
    III_ROUNDTRIP_DISCRETE: Bit Reduce, Number of Taps, a cab's Type) is
    marked by scripts/gen3-knobs.mjs (a 1 in a seventh place, its range cut
    to what the list allows), read as the number itself and written as that
    number, typed, the codec's own frame; the way out passes only a whole
    number in range there. Bit Reduce at 10 read 0.004 before. Through the
    computer it still does: ForgeFX does not read those lists. ITS RANGE IS
    THE UNIT'S OWN, never the list's figure (the most one sweep read back):
    a cab's Type, the IR's number in its bank, is 0 to 1023, and a first cut
    drawn to the list's 188 (15 on an FM9) could neither show nor reach a
    Factory cab past it (an independent read, before it went out).
  - *Slower than it had to be.* Edit's read of a block gives up 1 s after
    it went if nothing came back (it waited 2.5 s and held the line; a
    healthy read is 0.3 to 0.7 s), and bytes that are not its answer (the
    unit's tempo beat with Send Realtime Sysex on, the phone's own message
    come back) do not stretch that second (they put it on the 2.5 s gap,
    and a beat every half second ran it to its 10 s cap); once a frame of
    the answer has come, its bytes keep it waiting as before (and a beat
    still starts the gap again then, as on every long answer, and the grid's
    preset read has no first wait of its own: both are left as they were). A read with fewer values than its head
    said is damaged, and a channel switch drops the 400 ms list of what is
    in the preset, so the next read is on the new channel. Two checks of
    one block asked together still make two reads.
- **Edit's knobs follow the unit: built 16 November 2026, HIS ACCOUNT
  ONLY.** "Changing a parameter on the unit itself doesn't reflect on the
  Amp" (a customer's FM9 over Bluetooth through a WIDI Master): Edit read a
  block once as its panel opened. Now, on an FM3, FM9 or Axe-Fx III (never
  an AM4, never a VP4, never the demo), the open block's knobs in Edit, the
  hold pop-up and the big screen's panel are read again (the rules are
  mobile/src/lib/liveKnobs.js, the panel's side lib/liveKnobsHere.js, run
  by test/live-knobs.mjs): every few seconds over Bluetooth or the unit's
  cable (the larger of 4 s and five times the last read after it ends; 12 s
  after two minutes with no touch; 15 s once the unit has sent its own
  report on that connection), only when nothing else is waiting for the
  line or on it, and never while a finger is on a knob, a value waits to
  go, a write is out or for 2.5 s after its check, for 3 s after a Play
  tap, a scene or a preset, with the tuner open, a capture going or the
  app away; at once as the app comes back to the front and as a panel
  opens (never from the five-second copy); when the unit sends its own
  block report (the 0x74 burst, bleWire heardReport, which nothing heard
  before); and through a computer when the computer app passes on a knob
  it saw move ('param', which the phone threw away; rig `onKnobNews`). A
  read changes only knobs whose value differs, never one still waiting to
  go, and nothing from a read sent before a write began. The switch is
  `LIVE_KNOBS_FOR_EVERYONE` in features.js, true since 2.0.1 (false until 17 November 2026) (lib/useLiveKnobs for
  the screens, lib/bluetooth `liveKnobsOverBluetooth` for the wire);
  closed, Edit reads and sends exactly what it did. THE UNIT'S REPORT IS
  WRITTEN IN THE LOG FOR EVERY ACCOUNT ("the unit reported a change to
  block 58 (Amp): …, Gain 1 5 → 6.2 on channel A"), and nothing is sent for
  it, so a customer's log says whether their unit sends one: its first
  line in full, the rest folded into a count every 30 s where the knobs do
  not follow (`REPORT_QUIET_SAY_MS`; every second where they do). An
  independent read before it went out found four more things, each fixed
  with a test seen to fail without its fix: the late answer to the app's
  OWN read of a block (given up after its 1 s) was taken as the unit's
  report, which would have said an FM3 sends one, and slowed the reads to
  every 15 s for the connection (a head within the read's late window is
  that answer now, said once); a value set down that sends nothing (a knob
  pushed past its end, a level typed past it, a write that failed) held
  every read for as long as the panel stayed open (Edit `settledAt`);
  through the computer, a read the computer could not finish (every knob at
  nought, no ranges, no model: ForgeFX gen3 blockParams' catch) blanked the
  panel, and is not used now; and a read already out when a finger landed
  was laid over the knob under it (dropped, and a news or front read owed
  again for after the finger lifts). A SECOND READ, of those fixes, found
  three more, fixed the same way: the late window caught the unit's real
  reports on any block for two seconds after any read gave up (it is the
  given-up block's own now, and taken once: `lateReads`); the first
  damaged report of a connection took the log's one line for 30 s, so a
  log could say only "came damaged" over twenty whole reports (it is said
  on its own now); and where the knobs follow, a write the unit took and
  checked jumped back to the old number when the read after it failed
  (the checked value stands, and is let go of). A THIRD READ, after the
  work was carried onto that day's main (17 November 2026), found the carry-over
  word for word and one cost, LEFT: a read the panel's clock sends holds
  the line like any read of a block, so a Play tap that lands just after
  one has started waits for it, up to the read's own time (0.3 to 0.7 s on
  his units; about 0.9 s on a link as slow as 2,000 bytes a second). The
  tap is still sent: its 1.5 s limit is passed only on a link slower than
  any measured, and there the panel's own read on opening does the same
  without this. The clock keeps the line busy a sixth of the time at
  most. Look at it again before the switch opens to everyone (give the
  clock's read up for a tap, or stand it back while Play is beside Edit).
  NOT PROVEN ON
  A UNIT: whether an FM9 or an Axe-Fx III sends that report out of its MIDI
  jacks to an adapter (seen only with an editor on USB; READ THAT LINE
  FIRST in the next log with Edit open while a knob is turned on the unit),
  and whether a block read every five seconds or so is heard as a glitch on
  any of the three (the computer app's every-few-seconds reads of all an
  AM4's blocks were, which is why the AM4 is left out). The browser and the
  computer's window do not follow yet: that is a computer release.
- **Each unit opens on its own entry** in `EDIT_FROM_STORE` (`am4`,
  `fm3`, `fm9`, `axefx3`), so any one can go out to everyone without the
  others: test/ledger.mjs `editProblems` asks each unit on the rows that
  name it, its own entry and its own pin. 1.90.0 opens all four together
  (Justin's call, 8 November 2026, above).
- **Where Edit is closed over Bluetooth or a cable, Play's Edit says why.**
  "Why isn't the edit buttons working on iPad?" (8 November 2026): it was
  never the iPad, the button was simply not drawn. On the four units whose
  Edit is built, the button stays and a tap says "Editing works through a
  computer" and what Play does over Bluetooth (or on the USB cable), from
  mobile/src/lib/editWords.js and nowhere else; never on a VP4, and never a
  "yet", a "coming" or a unit named as editing over Bluetooth. The rule is
  mobile/src/lib/editDoor.js, which also takes Edit back to Play when its
  door shuts while it is open (the link down past LINK_DOWN_HOLD_MS, or a
  move to Bluetooth where Edit is closed). The Bluetooth page's editing
  lines follow the same switch (`editingLine`, `limitsLine`): closed, its
  words are exactly what every customer copy has always shown.

**The chain over Bluetooth: a block placed, a cable joined, the grid read.
Built 15 November 2026, OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then). Run from a phone once, 16
November 2026: one Quick build on his Axe-Fx III over a WIDI Master, on row
3 (report 913f344a, below under NOT PROVEN); nothing else of it yet.**

> "The four screens are good. I need everything with the chain builder to
> work over Bluetooth also" (15 November 2026, of Quick build and the
> starter chains, above)

Until then the chain could only be changed through the computer: the phone
had no message that places a block, and its Bluetooth read of the chain
(the status read) carries no positions. Since 1.90.76 the wire answers the
computer app's own four routes over Bluetooth, or the unit's USB cable into
the phone, for his account (bleWire `chainOn`): GET /blocks, GET
/preset/grid, PUT /preset/grid/cell and POST /preset/grid/cable. Anything
that changes the chain through lib/device's `blockCatalog`, `gridCells`,
`placeBlock`, `clearCell` and `setCable` therefore works on either
connection with no code of its own for Bluetooth; `caps.gridEdit` says
whether it may (the computer app's own word, true over Bluetooth only
where the chain is open).

- **What is sent is the computer's own, byte for byte.** On an FM3, FM9 or
  Axe-Fx III, mobile/src/lib/gen3-grid.js: "select the cell" (01 30 00)
  then "put the block in it" (01 32 00, block id 0 empties it), and a
  cable into the next column (01 35 00, joined or parted). On an AM4,
  mobile/src/lib/am4-chain.js: the block's code written to one of its four
  slots. scripts/grid-frames.mjs walks every cell, a spread of block ids
  and every cable WHOSE BYTES ARE THE CODEC'S through the PINNED codec and
  writes the digests (test/gen3-grid-codec.json); test/gen3-grid.mjs walks
  the phone's builders the same way and holds them to it. A NEW CODEC PIN
  MEANS RUNNING THAT SCRIPT ON IT, as the knob tables' scripts.
- **WHERE A SIX-ROW CABLE GOES IS NOT THE CODEC'S, SINCE 1.90.82: THE
  CODEC'S WAS WRONG.** The last three bytes of a cable say which two
  cells. On an FM3 the codec's rule, which FM3-Edit's own messages bear
  out, is the two cells' numbers packed seven bits to a byte. For six rows
  (FM9, Axe-Fx III) the codec has a fitted "law" instead, and it is that
  packing only for a cable into row 3 or 4, or out of an odd column into
  row 1, 5 or 6 (270 of the 432 it builds on a unit). For the other 162
  its bytes name ANOTHER CELL: into row 2 from any column, row 6 of the
  source's own column; out of an even column into row 1, row 3 of the
  source's own column; out of an even column into row 5 or 6, row 1 or 2
  of the next column. His Quick build of 15 November sent three of those
  along row 2, and the read back showed the row not joined at its first
  cable. The codec's notes hold no recording for any of the 162, and two
  of its row-2 examples are an FM3's bytes.
  - *So a six-row cable is the packing at both ends*: the computer app
    builds it itself (ForgeFX 07bc01a, server/src/gridCable.ts, over the
    codec's own frame, so the codec still says what is a cable at all),
    and the phone's Bluetooth builder is the same (`cableWhere`). The two
    are held to the same three frames by each side's own test, and
    scripts/grid-frames.mjs stops if a later codec builds the packing
    itself (then both can go back to the codec's bytes). gridCable.ts AND
    gen3-grid.js ARE CHANGED TOGETHER.
  - *NOT SEEN ON A UNIT in the 162 that changed.* The packing is an
    inference (the FM3's proven rule, every six-row case the law gets
    right, the row that failed), not a recording. Three independent reads
    found nothing against it and no other cause for his unjoined row. A
    MIDI Monitor recording of Axe-Edit III drawing one cable into row 2
    would settle it; so will a row-2 build read back.
  - *AN OLDER COMPUTER APP STILL SENDS THE LAW'S BYTES*, for every
    customer feature that joins cells on an FM9 or an Axe-Fx III (the rows
    editor, the looper at the end, putting a block back, the browser's
    Starter chain): another cell named for a cable into row 2 (row 6 of
    the source's own column), out of an even column into row 1 (row 3 of
    the source's own column), and out of an even column into row 5 or 6 a
    real cable into the wrong row (row 1 or 2 of the next column).
    `cableAsTheLaw` (gen3-grid.js; nothing in the app asks it yet) says
    for which cables such a computer's bytes name the cells asked for.
    Nothing tells a player to update for it, and COMPUTER_NEEDED did not
    move: Quick build goes where the two sets of bytes are the same WHEN
    THE PRESET HAS NO INPUT OR OUTPUT of its own. A preset whose ends are
    on row 2 (389 as he saved it is one), or on row 5 or 6, is built on
    that row with whatever bytes the computer app sends, so through one
    older than 1.90.82 it is not joined (every cable along row 2; the
    cables out of even columns along rows 5 and 6). If a
    customer reports a silent row on an FM9 or a III, the computer app's
    version is the first thing to ask.
- **Every frame is held at the way out to the one job in hand** (gen3Sender
  `gridShaped`/`gridAllowed`, am4Sender `am4SlotAllowed`): a frame of the
  grid's shapes goes only if it is, byte for byte, one the wire is sending
  for the grid at that moment, and never for an account the chain is not
  open to. An AM4's slot write is held to four slots and the seventeen
  blocks it names itself, or nought: never a fifth slot (one address
  further answered wrongly on a real AM4 and disturbed another slot), and
  never a second copy of a block. The AM4's own notes said placing blocks
  was "deliberately NOT here, ever, over Bluetooth"; this is that, opened
  on his word, as tightly as anything it is sent.
- **One cable is still refused: out of a six-row grid's TOP row from an
  even column** (FM9, Axe-Fx III). The codec calls it "not decoded" and
  refuses to build it, the computer app still goes by that, and so does
  the phone (`cableKnown`), in words. It is very likely just the packing
  (out of an even column the law is wrong into four of the six rows, so
  recordings of those cables could not have been made to fit it), and
  the rows editor looks for a free row for a parallel path from the top
  row down (`freeRowFor`), so on a six-row unit its paths are the ones
  that meet this refusal. OPEN IT, at both ends and in Quick build's
  `top` and `unmakeable` rules together, once a row-2 build has been seen
  to join; not before.
- **An FM3 is held to its own twelve columns**, which the codec is not (it
  lets an FM3 ask for columns 13 and 14).
- **A refusal is answered, not thrown** ({ok: false, refused}), as the
  computer answers one, so a plan of several steps goes on (a unit with no
  room for the fifth block still gets four joined up) and whoever asked
  reads the chain back. An AM4 answers a slot write with nothing, so the
  wire reads the preset back and the slot itself says.
- **A write asked before a scene or preset change is never sent after it**
  (`movedSince`, and `moved()` drops the ones waiting), and grid jobs go
  one at a time (`inGrid`).
- **A write is taken only for the chain as it was last read** (bleWire
  `chainSeen`): the grid has to have been read since the last scene or
  preset change, or a place or a cable is refused with nothing sent. A
  plan is many requests, each its own, and a footswitch can step the unit
  to another preset between any two; without this the rest of a build
  went into that preset. And the block is asked about again between its
  two messages (select, then put), and an AM4's slots read back after a
  move are not taken as the write's answer. A CHAIN READ ENDS BY ASKING
  THE UNIT WHICH PRESET IT IS ON (`gen3StillHere`): a gen-3 unit stepped
  on while its preset was being read says nothing, and the clock that
  would have asked is held off while the line is busy, so the read is
  refused if the unit has moved or will not say. An AM4's answer names its
  own preset, and that is heeded (`am4SlotsNow`). A wire is new with each
  connection, and a write before any read says that, not that the preset
  changed.
- **TWO WAYS TO READ THE GRID, AND THE FAST ONE IS NOT BELIEVED YET.** The
  preset whole (the edit buffer, the read the computer app uses, proven on
  all three units through a computer) is 24,680 bytes from an FM3 or FM9
  and 49,336 from an Axe-Fx III, a moment on a USB cable. Down an adapter
  on the MIDI jacks the jack's own pace would make that eight seconds and
  sixteen; MEASURED on his Axe-Fx III through a WIDI Master (report
  913f344a, 16 November 2026) it took 25.0 s and 25.9 s, about 2,000 bytes
  a second, so a Quick build there spends about 50 of its 56 seconds on
  its two reads. Whether the adapter or the unit set that pace the log
  cannot say, and an FM3's or FM9's has not been timed over an adapter.
  EVERY GRID THE APP ACTS ON IS THAT ONE. The live read (01 2E 00, one answer of 755 bytes) is taken
  beside it and laid against it in the log, and nothing more, until a
  unit's log has shown what it says: its layout is the codec's reading of
  two recordings, an Axe-Fx III's has never been captured, and the rule it
  would be believed by (gen3-grid `gridProof`, kept and tested behind the
  wire's `liveGrid`, which nothing in the app hands it) can be satisfied
  by one chain on one row. gen3-grid's own comment lists what that rule
  needs before it is switched on. So a build over an adapter on the MIDI
  jacks reads the whole preset before and after: slow, and the unit's own
  answer. The log has the live answer itself once a connection (written
  BEFORE the preset is asked for, so it is there even from a unit that
  does not send its preset down that wire) and what the two agreed on,
  with the preset's own grid beside it ("the live grid read agrees with
  the preset: … (the preset has: r2c1 37, …)", or "DISAGREES … at row r,
  column c"): READ THOSE LINES FIRST in his first log from each unit.
  WHERE THE LIVE READ'S CABLES SIT IS KNOWN SINCE 3.1.1 (2 January 2027,
  below): row 1 is bit 4 of a sixteen-bit word on all three units, so a
  six-row unit's log can say they agree now; before that it never could,
  which is the "its cables did not" of report 913f344a. Believing it for
  Edit chain would make that read a quarter of a second in place of half a
  minute: not done, and offered to nobody yet.
- **The switch** is `CHAIN_OVER_BLUETOOTH_FOR_EVERYONE` in features.js,
  true since 2.0.1 (false until 17 November 2026) (lib/bluetooth `chainOverBluetooth`, handed to the wire as
  `chain`, which also wants Edit open). OPENING IT TO CUSTOMERS IS A STORE
  VERSION, not the switch alone, as Edit and saving over Bluetooth: every
  copy out was reviewed with notes that say blocks are not moved, added
  or removed over Bluetooth, and Bluetooth → What Bluetooth can't do
  still says so to everybody (true for every account but his until then).
  (It opened on 17 November 2026, in 2.0.1, by the switch, on 2.0.0 copies
  only, and that page says Quick build now: *Everything that was his
  account's is open*, above.)
- **SEEN ON A UNIT ONCE, AND NO MORE (report 913f344a, 16 November
  2026).** "Looks like everything worked." His first Quick build over
  Bluetooth, his Axe-Fx III through a WIDI Master, on empty preset 390:
  the phone placed six blocks on row 3 (Input 1, Drive 1, Amp 1, Cab 1,
  Chorus 1, Output 1) and joined the five cables along it, and the read
  back said "6 in, 0 not; connected" (every column after the Input "fed
  from row 3"). So a block placed from the phone over Bluetooth, cables
  joined from the phone along ROW 3, and the whole-preset read over an
  adapter (the unit does send its edit buffer down its MIDI jack when
  asked: 25.0 s and 25.9 s for 49,336 bytes) are no longer NOT PROVEN:
  on an AXE-FX III ONLY, through THAT ADAPTER ONLY, on THAT ROW ONLY.
- **NOT PROVEN ON ANY UNIT:** anything of the above on another row, on an
  FM3, an FM9 or an AM4, or through another adapter (or how long the
  read takes on them); a cell emptied or a cable parted from the phone (no
  Undo has run over Bluetooth); the live read (in that log its blocks
  agreed with the preset's and its cables did not); slot 1's address on an
  AM4 from here; whether a cable into an EMPTY cell makes the unit carry
  the signal across it (the browser's Starter chain has always assumed
  so; every cell of his row held a block). His AM4 and FM3 are the next checks,
  each one's first build. (Through the COMPUTER his Axe-Fx III has taken
  blocks from Quick build and from the chain editor, 15 November 2026; of
  the cables sent along its row 2 that day, the first was not there on
  the read back, above.)
- **Not built:** the chain EDITOR (move, add or remove one block) over
  Bluetooth. It draws from the blocks read, which over Bluetooth still
  has no positions; Edit still says so there (BLE_NO_CHAIN). The grid
  read it needs exists now.

**Play's and Edit's blocks in the unit's own order over Bluetooth: built
16 November 2026, OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then).** A customer (an FM9 through a WIDI
Master, an iPhone): "the order of the Effects doesn't correspond to the
real order of the FM9". Over Bluetooth or the unit's USB cable the one
block read is the status read, in effect-id order with no positions, and
Play and Edit drew outlineChain's usual-order guess; through the computer
they come column by column off the grid. Now, on an FM3, FM9 or Axe-Fx
III, after Play's status read the wire asks the grid's live read (01 2E
00) ONCE per preset and block list on a connection, and uses it to ORDER
the list and nothing else (bleWire `gridOrder`): column by column, top row
first, the computer's walk. No row or column is handed on, so no other
screen sees anything new. It is believed only where its blocks are
exactly the status read's (NOT_BLOCKS left out of both: a III lists 200
and 201 in every status answer), no preset changed between the two reads,
and the unit, asked after the grid's answer, says it is still on that
preset; within `ORDER_QUIET_MS` of a preset change it waits out the rest
of that time first (a rig that sends Program Changes back), and it is not
asked before the unit has said which preset it is on. No answer, a
refusal, one it cannot read or other blocks: the usual order and a line
saying why; two reads in a row with nothing usable and it is not asked
again that connection. A scene change
or a preset seen again asks nothing; a chain changed from the phone is
read again. Never an AM4 (its slots come in order) or a VP4. The way out
lets that one frame through, byte for byte, only while the order is open
to the account at that moment (`orderHand`, `orderOr`); the grid's writes
and the preset whole stay the chain's. The switch is
`BLOCK_ORDER_FROM_GRID_FOR_EVERYONE` in features.js, true since 2.0.1 (false until 17 November 2026) (lib/bluetooth
`blockOrderFromGrid`, handed to the wire as `blockOrder`, not behind
Edit's door); every other account gets today's order and today's bytes,
which a test holds. READ "block order from the unit's grid, preset n: …"
or "the grid's blocks don't match the status read: …" FIRST in his next
log from each unit, beside "the grid's answer for the block order, as it
came" (once a connection). NOT PROVEN ON A UNIT: an FM3, FM9 or Axe-Fx III
answering the live read down its MIDI jack through an adapter (every
answer on record came over USB to a computer), how long it takes there,
and what an Axe-Fx III's answer looks like (never captured; read as an
FM9's, and the check against the status read is what keeps a wrong
reading off the screen). Not known either: a block moved on the unit's
own front panel with the same blocks in the preset keeps the old order
until the next connection. It opens to everyone when his log shows it
agreeing, with its line in What's new then.

*What an independent read found before it went out, all fixed, each with
a test seen to fail without its fix (16 November 2026).* A block moved
from the phone and not saved stayed where Play drew it after the unit had
dropped the move (another preset and back, the same one chosen again, the
footswitch away and back): now the next preset change lets go of what was
kept, and the stored layout is read again. A footswitch step while the
grid was being read went unnoticed, so one preset could be drawn in the
next one's order: the unit is now asked which preset it is on after the
grid answers (one small read more, once a preset), and a step it finds is
news, so Play reads the new preset. An answer that came after its read had
given up could be taken by the next preset's read: for two seconds after a
read comes back with nothing the grid is not asked (the usual order that
once, Play not kept waiting). A read straight after a preset change gave
up, and the rig's own preset read comes just before Play's, so a preset
could stay in the usual order for good: it now waits out the rest of the
0.4 s and asks. A grid that never agrees with the status read is given up
on after two in a row, as the rule always said. And the log says "the
connection went while the grid read … was out" where it used to say the
read was not sent. THE LESSON AGAIN: a footswitch says nothing, so a read
kept for a preset asks the unit where it is at the end, as the chain's
read does.

*And a second read, of those fixes, found two more, fixed the same way (16
November 2026).* Edit's own live grid read is the same question, byte for
byte, as the order's, and its answer can come after it has given up: a
footswitch step meanwhile, and the next preset was drawn in the last one's
order and kept for the connection. Now an Edit read that gives up opens
the same two-second window as one of the order's (bleWire gen3LiveGrid,
`gridLateUntil`). And a "which preset?" question that went unanswered
(Play's own, or the watch's) held the order's closing question for the
rest of its late window, and Play's tiles with it, up to two seconds: in
that window the grid is not asked (the usual order that once, no miss).

*And a third read, of THOSE fixes, found the rest of the same two (16
November 2026), fixed the same way.* The window went one way only: Edit's
own live grid read did not wait out the ORDER's late window, so on the
next preset it could take the order's late answer for its own, which as
the app ships says DISAGREES and turns the live read off for the
connection, and with the live read believed would hand Edit the last
preset's layout. Now Edit reads the preset whole inside that window (bleWire
gen3Grid; judged when Edit asked, which the fourth read found was not
enough, below). And the check for a missed "which preset?" ran once, before
the grid read: a question already on the line then (Play's own, the
watch's, or a stored slot's name from Presets beside Play) kept the grid
read waiting behind it and went unanswered just before it left, so its
late window was open by the time the grid answered, and the closing
question was held again. It is looked at again before the closing
question, and both checks skip only where more of the window is left than
ORDER_QUIET_MS, so a moment left of it no longer loses the order for the
whole visit. That did NOT close the hold for a question put on the line
WHILE the grid read was out (the fourth read, below). The tests were
tightened for Edit's window (its length, to about 90 ms, and none opened
by a read answered in time) and for the FIRST check's skip (not a miss,
not kept); the order's own window, the second check's skip and where the
ORDER_QUIET_MS line falls were not held until the fourth read.

*And a fourth read, of THOSE fixes, found the hold still open one exchange
later, and the tests still looser than they said (16 November 2026), all
fixed, each test seen to fail with its fix taken out.* A "which preset?"
kind of question put on the line WHILE the grid read was out (the Presets
list beside Play naming a stored slot, Play's own preset read) went out
the moment the grid answered, before the order could look, so neither
check saw a window; with its answer lost, the closing question waited
behind it and then through its whole late window, and Play's tiles with
it, about three and a half seconds. Looking for windows cannot see that
one, so the closing question itself now has a deadline, `ORDER_CLOSE_MS`
(ORDER_QUIET_MS and 50 ms, so a hold the checks let through goes before
it): not sent by then, the usual order that once, no miss, nothing kept,
the grid asked again at the next read once that question's window has
passed, with its own line in the log. The
cost is that a question ahead of it that is slow but does answer loses
the order for that one read. (As built it fired on the player's own taps
too: the fifth read, below.) Edit's live grid read is judged when its
turn comes, not when Edit asked for it (`unless` in the send queue,
gen3LiveGrid `held`): it waited in line behind Play, the order's
read could give up meanwhile, and it then left inside that read's window,
took its late answer, and left its own answer unguarded for the next
preset's order read to take, so a preset was drawn in the last one's
order and kept. The log says when the connection went while the closing
question was out, or the adapter would not take it (both were said as the
unit not answering), and a skip names
whose read left the window open, Edit's or the order's (`gridLateBy`; it
blamed the order's read for Edit's). The tests were then said to hold
where the ORDER_QUIET_MS line falls at both checks (about 370 and 300 ms
left: asked and believed; 440 left at the first: not asked; 540 left at
the second: not closed), the second check's skip (not a miss, not kept),
the order's own window and Edit's to within a few milliseconds of their
end, and Edit's skip near the end of the order's window, as shipped and
with the live read believed; and a question ahead of the closing one was
said to cost Play's tiles ORDER_CLOSE_MS at most. The fifth read found
three of those looser than said (the second check's line held only
between about 300 and 540 ms, Edit's window from below only, the order's
half of `gridLateBy` not at all) and the grid read's own wait behind such
a question not bounded at all (below).

*And a fifth read, of THOSE fixes, found the deadline given too widely and
the hold still open one exchange EARLIER (16 November 2026), all fixed,
each fix and each tightened test seen to fail with it taken out.* The
closing question's deadline fired on the player's own taps too: taps go
ahead of Play's reads, a scene whose answer is lost holds the line half a
second and four block taps as long, so a healthy unit lost the order for
the visit and the log blamed "another question" for the tap. Now the
deadline is given only where a question of its own kind (a "which
preset?", function 0x0D: Play's own, the watch's, a stored slot's name)
is on the line, or waiting ahead at Play's read priority or above, when
it is asked (bleWire `presetAhead`), so "(another question was ahead of
it)" is said only then; anything else ahead is waited for, as before the
fourth read. And the grid read itself waited behind such a question: the
status answer starts one waiting the moment it lands, before the order
looks, so with its answer lost the grid read waited a second and a half,
and the check after the grid's answer then threw the order away, Play's
tiles 1.6 to 3 s for nothing (two tests that said "does not hold Play's
tiles" allowed two seconds). The grid read now has the same deadline on
the same condition: dropped, it is the usual order that once with its own
line ("the grid could not be read for the block order in time …"), no
miss, nothing kept, and asked again once that question's window has
passed. The cost is the one already taken: a question ahead that answers,
but slower than ORDER_CLOSE_MS, loses the order for that read. The log
says "the connection went before the unit could be asked" where the
closing question never left. The one way still to the second check is a
"which preset?" that goes ahead of the grid read AFTER the order looked:
only a save's own question does (asked at a write's place in the line),
and with its answer lost it holds the grid read a second and a half, and
the closing question waits without a deadline (a fifth-read gap, left:
his account, a save made during Play's read, its answer lost; the same as
before the fourth read). The tests now hold a tap ahead of the grid read
and of the closing question waited for, the grid read's drop (a question
on the line, one still waiting its turn, a stored name, one lost from the
Presets list beside Play), the deadline's value at both places (a question
ahead answered about 400 ms after it went is waited for, about 480 not),
the second check's line from both sides through a save's question (about
380 ms left: believed; 420: not closed) and its skip twice (no miss,
nothing kept), the order's half of `gridLateBy`, an Edit read held back
never counted as unanswered, Edit's window from above too (to a few
milliseconds), and two refusals of the closing question at the way out
counted as no miss. What a lost "which preset?" ahead costs Play's tiles
now is ORDER_CLOSE_MS at the grid read or at the closing question (at
both only where a second one goes on the line while the grid is read),
except behind a save's question.

*And a sixth read, of THOSE fixes, found the deadline still spent on the
player's taps (16 November 2026), fixed, each fix and test seen to fail
with it taken out.* The deadline counted the whole line, and taps go ahead
of every read: with a "which preset?" in the line that DOES answer (Play's
own, or the Presets list beside Play naming slots, which always has one
out), four block taps or a scene whose answer is lost used it up before
that question had even gone, so a healthy unit lost the order for the
visit, at the grid read as well as at the closing question. Now it gives
up only on a "which preset?" on the line that has gone unanswered for
ORDER_CLOSE_MS from when IT went (bleWire `presetHolds`, handed to the
send queue as `stillFor`); taps, scene and tempo reads, a read held for a
late answer to its own kind, and a "which preset?" that answers in time
are all waited for. A drop is still the usual order that once, no miss,
nothing kept and no late window opened. The tests now also hold the
priority half of `presetAhead` (a save's question waiting at a write's
place gives the deadline, the watch's on the line gives it, Edit's waiting
behind Play's reads does not) and a dropped grid read leaving the next
visit free to ask. Left, as the fifth read said: a save's own question
that goes ahead AFTER the order looked gets no deadline, so with its
answer lost Play's tiles wait about one and a half to four seconds; and a
lost question of another kind ahead costs its own wait (about 0.7 s for a
scene or tempo read), with the order kept.

**The computer's tools over Bluetooth: started 18 November 2026 (2.0.5),
OPEN TO EVERY ACCOUNT THE SAME DAY, AND NONE OF IT HAS BEEN SEEN ON A UNIT.**

> "I want to enable all of the items currently available to computer bridge
> users to Bluetooth like chain editing and live tuner on phone and Apple
> Watch." (18 November 2026)

What the computer did and Bluetooth (or the unit's USB cable into the
phone) did not, that day: the chain editor, modifiers, Rename, Copy
channel, a cab picked on a gen-3 unit, the looper, the unit's own metronome
click, the Footswitches page, an AM4's volume button, and a tuner on an FM9
or Axe-Fx III that needs nothing set on the unit. Brought over in passes.
Each piece has its own switch in mobile/src/lib/features.js, false, so it
is his account's until he says, as every new thing is, and it is new for
customers: a copy's review notes have to describe it, or it is keyed to a
store version (the rule under *Everything that was his account's is open*).
The watch is the phone's: whatever the phone can do with the unit, the
watch's pages do through it, and nothing here needed the watch's own code.

HE OPENED THE FIRST PASS TO EVERYONE THE DAY IT WAS BUILT: "Open it up to
everyone" (18 November 2026, before the pull request had merged and before
any of it had run on a unit). So the three switches below are TRUE since
2.0.5, with three lines in What's new, on 2.0.0 copies (the only copies
main's updates reach). The 2.0.0 review notes as written on 17 November do
not describe them; whether Apple's 2.0.0 had been sent for review by then
was not known, and he was asked. If one has to be shut again, its switch
goes back to false in an update: tell him first. The next pass's pieces
(below) were his account first, and opened in 2.0.8.

THE FIRST PASS, three switches:

- **The tuner asks the unit** (`TUNER_ASKS_FOR_EVERYONE`; bleWire `asksOn`,
  gen3TunerOn; the wire's `tunerAsks`). The tuner was already there over
  Bluetooth on the phone and the watch. But on an FM9 or an Axe-Fx III it
  sent Fractal's switch alone, whose readings come only with Send Realtime
  Sysex on at the unit (off as a unit comes), where the computer app opens
  the tuner page and asks for the frequency on every gen-3 unit (ForgeFX
  registryCore #setTuner, #pollTuner) and needs no setting. Open: a switch
  that brings no reading in 1.2 s is followed by those two messages, which
  this wire already sent an FM3, and the next open on that connection goes
  straight to them (`pushQuiet`). Close sends the switch off and the page
  closed, each only if it went. Closed, the switch alone, as before; an FM3
  and an AM4 are untouched. The same bytes the computer sends over USB;
  never seen down a MIDI jack on those two units.
- **The chain editor** (`CHAIN_EDITOR_OVER_BLUETOOTH_FOR_EVERYONE`, which
  also wants `CHAIN_OVER_BLUETOOTH_FOR_EVERYONE`; the wire's `chainEditor`,
  capabilities `chainEditor`). The editor is the one Edit always had: it
  reaches a unit through lib/device and never asks which wire is under it,
  and the messages that place a block and join a cable went out with Quick
  build. What it lacked was every block's place.
  - *The read.* While the editor is open (Edit's `chainOnWire`, lib/device
    `wantPlacedChain`), the chain is asked for with `{ editing, placed }`
    and the wire answers it as the computer answers GET /preset/blocks
    (bleWire `gen3PlacedBlocks`): the grid's cells less its bare wires, each
    with its row, column and `fromRows`, and its on and off and channel
    from the status read. THE PLACES ARE THE PRESET READ WHOLE, never the
    live read, so it is as slow as that read: half a minute from an Axe-Fx
    III over a WIDI Master, after every change. The editor says so
    (components/ChainReading, lib/chainOnWire: a turning circle, how far
    the read has got, "about half a minute to a minute"). A moment on the
    unit's USB cable. An AM4's own read has its slots already and is not
    touched.
  - *Kept fifteen seconds* (`PLACED_FRESH_MS`, the computer's own figure
    for its copy), only for a read that asks (`placed`, or `kept` on GET
    /preset/grid, which lib/device sends only with the editor open), and
    let go of at any write to the chain and any scene or preset change.
    Every other grid read is the moment's copy, as before (a mutant that
    kept it for everybody fails two tests).
  - *Drawn only from a chain with every block's place*
    (lib/chainOnWire `placedReady`): until the read lands the editor's
    place holds the reading line, or The chain couldn't be read with Try
    again. A block drawn in the wrong space is a block written over.
  - *The looper* comes in that read marked `noControls`, so its cell is
    held and Play draws no looper tile for it (its buttons are not sent
    over Bluetooth yet). The looper-at-the-end button is not drawn there.
    Modifiers do not ride in with the editor (`modsHere` wants a computer).
  - A whole drag was run through shared/chain-move's own plan against the
    wire and a pretend FM3 and Axe-Fx III (test/bluetooth.mjs): the blocks
    land, the row is joined again, and nothing but the grid's own messages
    went. ON A UNIT, NOTHING: his first Add, Remove and drag are the check,
    on each of the AM4, the FM3 and the Axe-Fx III. Row 2, 5 and 6 cables
    on a six-row unit are still the packing nobody has seen join.
- **Rename, and Copy channel** (`EDIT_TOOLS_OVER_BLUETOOTH_FOR_EVERYONE`;
  the wire's `editTools`, capabilities `namesWritable` and `channelCopy`).
  Rename preset and scenes is the computer's own two messages into the
  edit buffer (mobile/src/lib/bleNames.js, held to the pinned codec's
  frames: on a gen-3 unit function 0x01, 28 00 for the preset and 2B 00
  for a scene; on an AM4 action 0x0C at CE 01, the preset's with the
  location the AM4 has just said it is on). The codec calls the gen-3 pair
  decoded from Axe-Edit III and hardware-unverified; the computer app has
  sent them to customers' units since rename was built. A name is cleaned
  as the computer cleans it (printable ASCII, 32 places). The way out
  passes a name only as the one being written, byte for byte; a refusal is
  THROWN, because the rename screen believes a write it is not told failed;
  a name asked before a scene or preset change is never sent after it.
  Copy channel is un-hidden where the wire says so: it is reads and writes
  Edit already made there. Copy a scene onto another, under Rename, is
  Play's own messages.
- **The words** follow what is here (lib/editWords `noChainLine`,
  `editingLine`, `limitsLine`, each handed `{ editor, tools }`): with
  neither, word for word as every customer reads them.

WHAT AN INDEPENDENT READ FOUND before it went out, all fixed, each with a
test (test/bluetooth.mjs, under "WHAT AN INDEPENDENT READ FOUND"):

- *An Add in the editor was refused for good after a scene change, and on
  an AM4 always.* The wire takes a place or a cable only for the chain as
  read since the last scene or preset change (`chainSeen`); the editor's
  Add, written for the computer, reads no grid first, and an AM4's chain
  read is not its grid read. lib/device `chainReadFirst` reads the grid
  before a place or a cable where the wire says it has not been read
  (`chainRead()`), only over the wire with the editor open.
- *A name could land on the wrong preset.* A gen-3 name frame names no
  preset, and a footswitch step says nothing: the unit is now asked which
  preset it is on before every name, as a save asks (`nameHere`); on
  another, the move is counted and nothing is sent; one that will not say
  is sent nothing. An AM4 the same, by its location.
- *The editor's read could pair one preset's places with another's on and
  off* (a grid kept up to fifteen seconds, then a footswitch). The unit is
  asked which preset it is on after the status read, every time, and every
  block the status read lists has to be on the grid, or nothing is drawn
  and the copy is let go of. A block on the grid the status read does not
  list is still handed on, its on and off not known (an FM9 may not list
  its Input and Output).
- *Two names asked together refused each other* at the way out: one at a
  time now (`inNames`).
- *"The chain couldn't be read" flashed up* while the read with the places
  was still out, when a read without them was already on its way: waited
  through (Edit `readPlaced`, twice at most). And the editor never draws
  from places left on the chain by an earlier visit (`placedRead`).
- *The chain kept its places, and a looper nobody can drive, after the
  editor closed*: Play's own read is made again as it closes.
- *The tuner fell back to asking with the switch picked by hand* in the
  testing tools: Auto's alone now.

It ruled out the one that mattered most: no message the wire sent before
has a name's shape (gen-3 subs in use are none of 28 or 2B; an AM4's
writes at CE 01 are never action 0C), so the new guard refuses nothing
that went before. THE PRETEND AM4 IN THE TESTS FREEZES ON ANY MESSAGE NOT
ON ITS LIST, as the real one once did; the name message was added to what
it knows, with the eighteen-byte answer the codec has from AM4-Edit.

THE SECOND PASS, 2.0.6, THE SAME DAY, FIVE SWITCHES, ALL TRUE SINCE 2.0.8
(every account). "Yes the 2.0 version Apple app is already in review. Let's
get the rest of the computer only items implemented for over Bluetooth." (18
November 2026.) So everything that was still the computer's is built for an
FM3, FM9 and Axe-Fx III, and NONE OF IT HAS BEEN SEEN ON A UNIT. It was his
account's for two releases, because Apple's 2.0.0 was in review. Then, the
same day: "Apple approved the 2.0.0", and "Enable the 5 new Bluetooth items
to all accounts, not just mine". So the five went to true in 2.0.8, with two
lines in What's new, on 2.0.0 copies (the only copies main's updates reach).
The 2.0.0 review notes do not describe them; the review was over. If one has
to be shut again, its switch goes back to false in an update: tell him
first. When a report comes in about any of the five, it has never run on a
unit: read the log first.

- **The looper's buttons** (`LOOPER_OVER_BLUETOOTH_FOR_EVERYONE`; lib/bleTools,
  bleWire gen3LooperButton and gen3LooperTelemetry; the wire's `looper`,
  capabilities `looper`). Open, the wire hands the Looper block on in Play's
  chain (it left it out: `OFF_STAGE`), so Play draws its looper pedal and
  the panel works as through the computer. Each button is the computer's
  one message (function 0x01, 10 00, the block, the button's setting, 1.0
  or 0.0), to a block the catalog calls a looper and one of its eight
  buttons only; never sent twice. The panel's read is the playhead each
  time (23 bytes) and the loop's picture (some 600 bytes) no more than once
  in six seconds, both at the lowest place in the line: with anything else
  waiting, nothing is asked and the last picture stands. The looper's level
  is not asked for (the panel does not draw it). The chain editor's read
  marks the looper `noControls` only while this is closed.
- **The unit's own metronome click** (`UNIT_CLICK_OVER_BLUETOOTH_FOR_EVERYONE`;
  bleWire gen3WriteClick and gen3ReadClick; the wire's `unitClick`). The
  Metronome switch at the unit's Global block (block 1), its number the
  unit's own from shared/metronome.mjs, written typed 1 or 0 as the
  computer writes it, and read back (1A 00) for the metronome's own follow.
  NOTHING ELSE AT BLOCK 1 IS EVER WRITTEN FROM HERE: any other number is
  refused before a frame is built. shared/metronome.mjs is untouched (it is
  inside the computer app). What changed is what its `bluetooth` flag is
  handed: every place that asked "is this Bluetooth?" for the click
  (MetronomeSwitch, Settings → Metronome, lib/metronome useUnitCan, App's
  useUnitMetronome) asks lib/bluetooth `useBluetoothNoClick` now: Bluetooth
  AND the click not switchable over it. Closed, that is `useBluetoothOn`
  exactly. Never an AM4.
- **Modifiers** (`MODIFIERS_OVER_BLUETOOTH_FOR_EVERYONE`; bleWire
  gen3BindModifier and gen3RawSlot; the wire's `modifiers`, capabilities
  `modifiers.overWire`, which is what Edit's `modsHere` reads over the
  wire). GET /mod/model is ForgeFX's own answer; a slot's stored numbers
  are the slot's block (3 to 34) read whole; an attach is the computer's
  three typed writes on the slot's block (the target block, the target
  control, the source), refused for a slot past the 32nd and never sent
  after a scene or preset change. AS THROUGH THE COMPUTER, ONLY AN FM3
  LISTS ITS SOURCES: an FM9's and an Axe-Fx III's are not known to the
  engine, and the panel says so. Edit's requests for these say they are
  Edit's (lib/device `EDITING`), and want Edit's door open.
- **A cab picked by name** (`CAB_PICKER_OVER_BLUETOOTH_FOR_EVERYONE`; bleWire
  gen3CabState; the wire's `cabs`, capabilities `cabIrs`). The cab state is
  ForgeFX's cabState line for line, out of the block's own read (kept from
  Edit's read of the block just before, so nothing more is asked of the
  unit); the IR names are the engine's lists (about 100 KB in the app; a
  player's own User IRs show as numbers, as at the computer); a cab's model
  list is the engine's own for the unit (an FM3's 45 DynaCabs; empty for an
  FM9 and an Axe-Fx III there too). The picks are Edit's own typed writes,
  which the way out already took. ONE NEW ROAD: an IR's number written
  typed as the number itself (`continuous: false`), which Edit's rule
  answers "not sent" for a whole-number setting; with the picker open the
  wire builds the same typed frame the rule builds from a place.
- **The Footswitches page** (`FOOTSWITCHES_OVER_BLUETOOTH_FOR_EVERYONE`;
  bleWire gen3FcState, gen3FcCurrent, gen3FcNames; the wire's
  `footswitches`). AN FM3 ONLY, the one unit whose switches the engine
  reads live. Reads only, each one question (function 0x01, 1B 00, block
  199 and a setting) answered with one number; some thirty to a switch, so
  a view of three is a few seconds over an adapter. Nothing is ever written
  to block 199, from here or at the computer.
- **The tables are the engine's own, generated** by scripts/gen3-tools.mjs
  into mobile/src/lib/gen3-tools.js: it bundles ForgeFX's devices.ts and
  gen3.ts as they are (esbuild) and RUNS them, so the modifier model, the
  footswitch model, the cab picker's settings and lists and the IR names
  are the driver's own answers, re-derived nowhere. A NEW PIN OF EITHER
  MEANS RUNNING IT (`node scripts/gen3-tools.mjs <forgefx> <forgefx-midi,
  built>`); a test holds the commits in the file to desktop/forgefx.lock.json.
- **AND THE PHONE IS HELD TO THE ENGINE'S OWN DRIVER.** The same script runs
  that driver against a pretend unit with fixed contents and writes every
  message it sent and every answer it gave to test/gen3-tools-engine.json.
  test/bluetooth.mjs puts the same contents in its own pretend unit, makes
  the same calls of the wire (a cab's state, a slot read, an attach, and on
  an FM3 a footswitch, the layout and view on now, the layout names), and
  fails on a message or an answer that differs, on all three units. The
  looper's and the click's frames are held to the codec's by hex.
- **The way out** (gen3Sender, `tooling`, `looperAt`, `setupAt`; lib/bleTools
  `toolShaped`): a looper button (10 00), a looper's picture (23 00), a
  range read (1A 00), a footswitch read (1B 00), a monitor read at a looper
  (19 00; the tuner's own is the same read at block 35 and is not held), and
  any write, typed or a knob's, at block 1, a modifier's slot or block 199,
  goes only as, byte for byte, the one message in hand. A modifier's slot
  read whole is one of Edit's shapes and passes only as the one in hand.
  "A capture is coming" is a typed write at block 1 too, and is asked about
  first (namShaped), as before.
- **A reading of nought is the question's own bytes** (the read has noughts
  where the answer has its value), which the echo guard drops as the
  phone's own message come back: each of these reads says what that means
  (`same`), as the blocks' question does.
- **The words** follow what is here: Bluetooth → What Bluetooth can't do's
  last line names only what is still missing (lib/editWords
  `notOverBluetoothLine(volume, here)`; null where nothing is), its line
  about choosing a cab with the computer is left out where the picker is
  here, and `noChainLine`, `editingLine` and `limitsLine` take `mods`. With
  none of the five, every sentence is word for word what it was.
- **What an independent read found before it went out, fixed, each with a
  test.** A looper press waited behind the panel's own reads and lost its
  tap deadline (it was sent a third of a second late): a press has its own
  turn on the line and its own hand at the way out now, with the deadline
  taken before request() lets go of it. One lane held a whole page of
  footswitch questions (a hundred and more), so the metronome's switch
  asked meanwhile went seconds late: the lane is taken a question at a
  time. And the click's read back no longer takes its own bytes for an
  answer of nought (an echo would have read as "off"). It found no frame
  the wire sent before that the new guard refuses. LEFT, AS AT THE
  COMPUTER: a scene changed between an attach's three writes leaves it
  part-written, and the 32 slot reads are not stopped by a preset change
  (the panel's own `stillHere` is). NOT HELD BY A TEST: the wire's own
  `setupAt` wiring (no route can build such a frame to try it with).
- **AN AM4'S VOLUME WAS NEVER THE COMPUTER'S.** The first pass's list had it.
  Through the computer an AM4 lists no Output block either (ForgeFX am4.ts),
  so it has no volume button on any connection. Nothing to bring over.
  (Since 2.7.1, 5 December 2026, an AM4 has a volume of its own over
  Bluetooth or the cable, and since 2.7.2 through a computer too, his
  account only, by another road: its Preset Level register, not an Output
  block. *An AM4's volume*, below.)
- **Not brought over, and why:** the engine's meters, CPU and block monitors
  (no screen of the phone draws them); the looper-at-the-end button in the
  chain editor (hidden over the wire); a player's own User IR names (the
  engine cannot read them either). A VP4 gets none of it: its wire sends no
  SysEx.

**NAM on an FM9: built 10 December 2026 (2.7.11), the day Fractal put it in the FM9's 13.00 beta, OPEN TO EVERY ACCOUNT, and NOTHING OF IT HAS BEEN SEEN ON A UNIT. He has no FM9; Derek (a customer he talks with) has one and can run a test and send a log if asked.**

> "OK, they just released the FM9 NAM" (Justin, 10 December 2026, with Fractal's "FM9 Firmware V13.00 Beta 3" thread), after "will we still be able to code that in without having me own an FM9?" (told yes, and that it would go to FM9 owners unproven).

- *What is known* (the forum refuses a cloud session; from search results of that post): two NAM blocks a preset, NAM 1 on Amp 1's core and NAM 2 on Amp 2's, A2 captures only, loaded in FM9-Edit's Manage NAM window or dropped on the block's Type field, bundled Amalgam Audio captures, Erase All NAM Models under Setup, Utilities, Reset. The Axe-Fx III's design. NOT KNOWN: how many capture slots, which FM9-Edit, and every number below.
- *EVERYTHING IS THE AXE-FX III'S AT THE FM9'S MODEL BYTE (0x12), ASSUMED.* The block ids (206, 207), its settings (the III's hand-written rows, lib/axefx3-own-knobs.js NAM: capture at setting 0, four channels), 257 slots, the upload (0x54/0x55/0x56, name byte 0x60), the slot question (01, 08 01) and the pick. Why it is likely: Fractal gave the FM9 the III's block, and a block both units have is numbered the same on both in every family but the amp (the codec's tables). ONE THING IS NOT THE III'S, AND THE CODEC SAYS SO: "a transfer is under way" is the III's Global 114 (its Remote Mute); AN FM9'S GLOBAL 114 IS ITS TUNER'S SOURCE and its Remote Mute is 128. So an FM9 is sent 128 and never 114 (lib/nam-install `namBusySetting`, ForgeFX namCaptures.ts the same; a test at each end holds that 114 is never written on an FM9). 128 is the codec's ("unverified"), not a recording.
- *AN FM9 ON OLDER FIRMWARE IS SHOWN AND SENT NOTHING NEW.* The app cannot read an FM9's firmware. So NAM is OFFERED on an FM9 (in the list of blocks to add over Bluetooth and through a computer, as a block a cell may be given, Swap for a NAM block on a held amp and its pin over the pedal swap list, and every question of the capture tools) only once an FM9 has LISTED a NAM block on that device: lib/bluetooth `fm9NamSeen`, `noteFm9Nam` (kept under `fractal.fm9.nam`), told by the wire's status read (bleWire `noteNam`, `namOffered`, the options `fm9Nam` and `sawFm9Nam`) and by the chain through a computer, on a SECOND sighting three seconds or more after the first (lib/ownBlocksHere `noteNamOnFm9`, lib/ownBlocks `fm9NamSighting`: one chain alone can be another computer's Axe-Fx III in a link's first seconds). Until then the capture tools answer `FM9_NAM_NOT_YET` in words with nothing sent: the wire itself over Bluetooth, and through a computer THE COMPUTER'S OWN DEVICE SERVER, which answers an FM9's capture routes only once a preset's status has listed NAM 1 or NAM 2 on that run (ForgeFX a4e50c6, gen3.ts `#namModel`, a 409 in those words). A NAM block the unit lists is named and switched whatever that says. The cost: the first NAM block is added on the FM9 or in FM9-Edit, and the help page's FM9 tab says so. The browser names an FM9's NAM and never adds it to its add-list (shared/own-blocks.mjs `listed: false`).
- *What an FM9 owner on 13.00 gets:* NAM on Play with its on and off and channels; its knobs and switches in Edit and the hold pop-up (lib/fm9-edit `withNam`, the III's rows); the Capture button and list in Edit; TONE3000 from a held block and from Edit; Preview and Get; the amp swap. The capture screens say FM9 (lib/captureUnit `unitOfNam(id, deviceName)`: the ids are the III's, so the unit is told by the name the rig has for it), and an FM9's capture list is its own (`fractal.captures.fm9`).
- *Through a computer* it needs the computer release that came with 2.7.11 (ForgeFX 8b9ef0c and a4e50c6: the FM9 profile's NAM family, `capture` in the block's read, the capture routes for model 0x12). On an older one the block is named by the phone, Edit says to update the computer app for its knobs, and a capture job says "Captures go to an Axe-Fx III, an FM9 or an AM4. If yours is one of those, update the computer app.", or, where the computer has said a version older than 2.7.11, that sending a capture to an FM9 needs 2.7.11 or later (lib/captureComputer `FM9_CAPTURES_FROM`) COMPUTER_NEEDED did not move. ownBlocks.ts / namCaptures.ts AND the phone's fm9-edit.js / nam-install.js ARE CHANGED TOGETHER.
- *READ FIRST in the first FM9 log on 13.00:* "blocks this app has no name for yet" (the FM9's NAM is another number than 206/207); "this FM9 lists a NAM block" (it is 206/207); the NAM block's read line, "the unit said N values" (the III sends four channels of 27: another count means the settings are not the III's, and a knob may be landing on another setting); a capture send's lines (the name byte, the closing message's time, what the slot read as); and whether its tuner source changed (it must not).
- *IF A SEND IS NOT KEPT, OR THE BLOCK'S KNOBS ARE WRONG,* the thing to ask Derek for is a MIDI Monitor recording of FM9-Edit loading one capture into an empty slot and pointing NAM 1 at it, as the III's and the AM4's were worked out; and a paste of the block's read from his log.
- *What an independent read found before it went out (four readers, each finding checked by a skeptic), fixed, each with a test.* The app's record was told to its listeners with a bare call, which threw in the link's own listener and left every screen after it untold (it goes through `announce` now). Through a computer one chain alone marked an FM9, and on an account with two computers that chain can be the other one's Axe-Fx III (the second sighting, above). A newer computer app would have answered an FM9's capture routes for a phone still on an older update, with no gate (the device server's own, above). And the too-old-computer note named the Axe-Fx III and version 1.90.70 to an FM9 owner. LEFT, known: the record is per device, not per unit, so a second FM9 on older firmware driven by the same device is offered NAM too; lib/capturePlaced keys what the app put on a unit by TONE3000's capture id alone, so a player with an Axe-Fx III and an FM9 can be shown "On the unit" for a capture that is on the other (older than this change: the AM4 has the same); and Settings → TONE3000 with an FM9 linked names the FM9 before it has shown a NAM block (a tap is then refused in words).
- *No store review was asked about.* Android's 2.0.0 is live; the iPhone's 2.3.5 texts do not name an FM9's NAM. It is one more unit for a feature both stores have reviewed.

**NAM on an AM4: asked for 18 November 2026. Named and switched on Play
over Bluetooth, with TONE3000 and the Capture button on a held block. OPEN
TO EVERY ACCOUNT SINCE 2.1.3 (18 November 2026; his account's from 2.0.9).
Its knobs, and all of it through the computer, are not built.**

> "It works. Go ahead and put it out to everybody.." (18 November 2026,
> with his log: an AM4 on the 3.00 beta through a WIDI Jack, an iPhone,
> app 2.1.2)

- *OPEN SINCE 2.1.3, and what his log showed first.* `AM4_NAM_FOR_EVERYONE`
  is true, with a What's new line. That one switch opens the name and the
  on and off, and, through `captureOn`, the capture tools for an AM4 (the
  TONE3000 door and the Capture button were already everybody's by their
  own switches). The paragraphs below were written while it was his
  account's and say so; read "HIS ACCOUNT ONLY" in them as "until 2.1.3".
  SEEN ON HIS AM4: the block's channel set (block 209); hold NAM,
  TONE3000, a search for an empty slot (two slots answered in 0.4 s, 003
  empty); a capture sent over Bluetooth in 35.4 s, 130 messages, the
  closing one answered in 660 ms, the slot read back by name, KEPT ON THE
  FIRST TRY (name byte 0x60 with the file's hash); NAM 1 pointed at slot
  003 and named back; Get. NOT IN THAT LOG: a pick from the Capture list,
  the block switched off and on at 2.1.2, a second NAM block (0xD2), the
  unit's USB cable, an Android phone. One AM4, one adapter, one capture.
  If it has to be shut again, the switch goes back to false in an update
  and it is his account's that day: tell him first. Google's 2.0.0 review
  was not known to be over when it opened; Apple's was.

> "Fractal just announced NAM support for AM4, so please research that and
> let's get the support built in as well." (18 November 2026, the day Apple
> approved 2.0.0)

- *ITS KNOBS IN EDIT, AND ALL OF IT THROUGH THE COMPUTER: built 18 November
  2026 (2.1.4), OPEN TO EVERY ACCOUNT SINCE 2.1.5 THE SAME DAY ("open them up
  to everyone"; both switches true, one What's new line), and NONE OF IT
  HAD RUN ON A UNIT WHEN IT OPENED. Read "false" and "his account" below as
  "until 2.1.5". If one has to be shut again, its switch goes back to false
  in an update: tell him first. Through a computer it needs computer app
  2.1.4 or later; on an older one the block is the number it was.* "And go
  ahead and build it out for the computer and the raspberry pie and do the
  knobs and edit" (the same day).
  - *The knobs* (mobile/src/lib/am4-own-knobs.js, hand-written as the III's
    own are; the codec's catalog has no NAM): Level (setting 0), Input Gain
    (11), Bass, Mid, Treble (15, 16, 17), Bright (19), and three switches,
    Phase Invert (12), Tone Stack Location (13), Tone Stack Type (14). FROM
    HIS RECORDING: AM4-Edit read those settings of block 0xD1 one at a time
    (action 0x0D), and each answer has the value and the AM4's own words
    ("0.0 dB" at 0.8 of the travel, "0.00 dB" at half, "POST" as 1, "ACTIVE"
    as 0, "5.00" at half). THE NAMES AND RANGES ARE THE AXE-FX III'S NAM
    BLOCK'S, which fit every one of those; the AM4 does not say a name and
    one point does not prove a range. So EVERY READ LOGS THE AM4'S WORDS
    BESIDE THE APP'S NUMBER ("read the nam’s settings one at a time …, as
    the AM4 words them: Level “0.0 dB”, …"), and "THE APP’S RANGE IS WRONG
    for …" where they differ. READ THOSE LINES FIRST in his first log. The
    switches' other choices (INVERT, PRE, OFF, eleven tone stacks) are the
    III's numbering, never seen on an AM4. Left out: 10 (the capture, the
    pick's alone), 3 (the on and off), 18 and 20 (not read by AM4-Edit),
    42 ("8 Band", not understood).
  - *READ ONE SETTING AT A TIME, never whole.* Every other AM4 block is
    read as a register (fn 0x1F). Nobody has seen this block answer that,
    so it is asked AM4-Edit's own question for each setting on the list
    (am4-edit `readEach`, `buildAm4ReadOne`, bleWire `am4EachParams`), and
    the way out refuses the whole-register read of it. Nine short reads;
    the capture it plays is read with them, so Edit draws the Capture
    button over the knobs. A knob is written as every AM4 knob is (its
    place along the travel), a switch as its number; never a setting not
    on the list.
  - *The switch* is `AM4_NAM_EDIT_FOR_EVERYONE` in features.js, false
    (lib/bluetooth `am4NamKnobsOverBluetooth`, the wire's `am4NamKnobs`,
    bleWire `am4KnobsShut`). Shut, the block is what it is for everybody
    since 2.1.3: its on and off and channels, TONE3000 and Capture on a
    hold, and no read or write of Edit's reaches it. With the knobs up the
    hold pop-up has them and TONE3000; the Capture button is then Edit's.
  - *Through the computer or a Raspberry Pi* (ForgeFX 68a7ffb,
    server/src/am4Nam.ts, in the computer release that came with 2.1.4).
    The engine sends the block with NO SLUG (it sent "0xd1"), reads its on
    and off from it, writes its channel, answers its knobs the same one at
    a time, and answers the captures' routes for an AM4, with GET
    /nam/blocks/:eid/slot. The phone names it (lib/ownBlocks `nameAm4Nam`,
    by its two codes, on an AM4 only), `fixed` so the chain editor never
    moves or removes it, `turns` where his account has the knobs. The
    switch is `AM4_NAM_THROUGH_COMPUTER_FOR_EVERYONE`, false. FOR EVERY
    OTHER ACCOUNT, through that computer app, the block is a held "New
    block" (it was a tile called 0xd1). am4Nam.ts AND THE PHONE'S
    am4-nam.js / am4-own-knobs.js ARE CHANGED TOGETHER; each is held to the
    recording's frames by its own test. COMPUTER_NEEDED did not move. His
    Pis take the release by themselves (his account skips the day's wait)
    once nobody has used them for half an hour, or Check for updates.
  - *To open either:* its switch to true and a What's new line, on his
    word, after his log shows the AM4's words agreeing with the app's.
- *What is known* (Fractal's forum, read through search results only: its
  pages and the wiki refuse a cloud session). AM4 firmware 3.00 is in beta
  ("AM4 Firmware V3.00 Beta 4" is pinned in the AM4 forum) and brings a NAM
  Player block. As on the Axe-Fx III it plays NAM A2 captures only, runs on
  the amp's core, and has a Full and a Lite algorithm (Full about six times
  the Lite's load); forum members report two NAM blocks a preset, the second
  dropping to Lite beside an amp on a non-Turbo unit. NOT KNOWN: its release
  notes word for word, how many capture slots an AM4 has, and which AM4-Edit
  loads them.
- *Why nothing is built from that.* An AM4's blocks are known to the phone
  and to the computer app by a fixed list of seventeen codes
  (fractal-sysex `AM4_BLOCKS`; the codec's own tables at the pin), and
  neither has one for NAM. The codes are the gen-3 units' block numbers,
  but the III's NAM is 206, which on an AM4 is where the NAMES are written
  (0xCE), so it cannot simply be assumed. AND AN AM4 FROZE ON A MESSAGE IT
  DID NOT EXPECT: nothing is sent to a guessed address, ever.
- *What an AM4 on 3.00 does in the app today.* A slot holding a block the
  app has no name for is drawn by its number ("0xNN"), with no on and off,
  and is asked nothing (bleWire am4Placed). Everything else is as it was,
  IF firmware 3.00 left the AM4's other messages alone, which nobody here
  has seen.
- *Since 2.0.7 the log says the number*: "blocks this app has no name for
  yet on the AM4, preset A01: slot 2 holds 0xNN (n). Nothing was asked of
  them." (once for each set of them on a connection). THAT LINE, from his
  AM4 on the 3.00 beta with a NAM block in a preset, over Bluetooth, is the
  first thing needed. Through the computer the engine's own log has it.
- *HIS AM4 SAID IT, 18 November 2026: the NAM Player is block 0xD1 (209).*
  His log, an AM4 on the 3.00 beta through a WIDI Jack, app 2.0.8: "blocks
  this app has no name for yet on the AM4, preset Y04: slot 2 holds 0xd1
  (209)". Everything else on that preset answered as before, so 3.00 left
  the AM4's other messages alone there.
- *Since 2.0.9, HIS ACCOUNT ONLY, over Bluetooth or the unit's USB cable:*
  the block is named NAM on Play, with its on and off and its channel read
  and written by the messages every AM4 block gets (lib/fractal-sysex
  `AM4_NEW_BLOCKS`, kept apart from `AM4_BLOCKS` so it is never a block a
  slot is GIVEN and never one Edit has knobs for; `am4Block` says
  `own: true`). The switch is `AM4_NAM_FOR_EVERYONE` in features.js, false
  (lib/bluetooth `am4NamOverBluetooth`, the wire's `am4Nam`, bleWire
  `am4Known`): closed, it is a number asked nothing, as before, and the way
  out (am4Sender `newBlocks`) refuses any frame at that block. Edit opens
  it on its on and off alone (`knobs: false`). A second NAM block is taken
  to be 0xD2. NOTHING HAS BEEN SENT TO THAT BLOCK ON A UNIT: his first
  tap is the check, and if the AM4 freezes, switching it off and on cured
  it before. No TONE3000 door and no capture picker there (those are the
  III's two block ids). Through the computer it is still unnamed: that is
  ForgeFX, a new pin and a computer release.
- *HIS RECORDING OF AM4-EDIT LOADING A CAPTURE CAME THE SAME DAY, AND IT IS
  THE III'S UPLOAD AT MODEL 0x15* (docs/am4-nam.md has all of it; the
  recording is not in the repository). The same record, word for word in
  its layout, and the phone's own `namUploadFrames(0x15, 1, words)`
  rebuilds all 130 recorded messages byte for byte. Round it the AM4
  writes setting 0x5C of block 1 (the III: setting 114). Slots 0 to 127 and one more, asked
  with action 0x45; each 327-byte answer is the III's slot head, packed the
  same way. A block
  is pointed at a slot by writing its setting 10 (the III: setting 0). A
  second NAM block IS 0xD2: AM4-Edit read it.
- *Since 2.1.0 the Bluetooth wire answers the capture tools' four routes
  for an AM4, HIS ACCOUNT ONLY* (GET /nam/empty, GET /nam/heads/a/n, POST
  /nam/slots/n, POST /nam/blocks/id/slot): one piece of code for an Axe-Fx
  III and an AM4, with each unit's own four messages handed in (bleWire
  `NX`; lib/am4-nam.js for the AM4's, held to the recording's own frames by
  test/am4-nam.mjs). Open only where `AM4_NAM_FOR_EVERYONE` or his account
  AND the captures' own gate say so (`captureOn`). Every frame of a capture
  job's shape is held at the AM4's way out to the one job in hand
  (`am4NamShaped`, `am4NamAllowed`), and nothing of them is on the AM4's
  allow-list. The pretend AM4 in the tests answers them only as "firmware
  3.00" (`nam: true`); without it, it freezes on each, as on any message it
  does not know. NOTHING OF IT HAS BEEN SENT TO AN AM4.
- *Since 2.1.1 TONE3000 is on a held AM4 NAM block, HIS ACCOUNT ONLY* (the
  block is only named NAM where `AM4_NAM_FOR_EVERYONE` or his account opens
  it). An AM4's NAM block has no knobs in the app, so its pop-up is its
  channels alone: the TONE3000 button is drawn over them
  (lib/tone3000Quick `doorBlock`: with no knobs up, only an AM4's NAM
  block; an Axe-Fx III's pop-up without knobs is word for word what it
  was), the page takes the channels' place, and Get goes "back to its
  channels". Which unit is told by the block's id alone
  (lib/captureUnit: 206/207 an Axe-Fx III's, 0xD1/0xD2 an AM4's), and
  every sentence of the page is the Axe-Fx III's with the unit's name put
  in at the one place it is drawn (`forUnit`; the page's `u`), so there is
  one set of words. Developer → TONE3000 plays in the linked unit's own NAM
  1 (`firstNamOf`, by the rig's name for the unit). NOT SEEN ON AN AM4:
  the pop-up, a search for an empty slot, a send, a pick.
- *Since 2.1.2 the Capture button is there too, HIS ACCOUNT ONLY*
  (components/HeldCapture): under TONE3000 on a held AM4 NAM block, the
  capture the block is on and the list of the AM4's captures to choose
  from, the Axe-Fx III's own picker (components/CapturePicker). It is in
  the pop-up because the block has no knobs in Edit to sit over. Which
  capture is asked of the unit (the wire's GET /nam/blocks/<id>/slot,
  AM4-Edit's own question, an AM4 only; lib/device `namWhichHere`), when
  the pop-up opens and when the preset, scene or channel moves. The AM4's
  list is its own, 128 slots, kept under `fractal.captures.am4`
  (lib/captureListHere: the unit linked says which list is on show;
  lib/captureList `listed`). A pick marks the preset changed. NOT SEEN ON
  AN AM4, and the picker's sheet opens over the pop-up's sheet, which has
  not been seen on a phone.
- *Then, in order:* the same through the computer (ForgeFX's list, a new
  pin and a computer release);
  its knobs (the AM4's settings are not the III's by number: read off the
  unit, as the III's were, or from a newer codec); the capture list and
  pick; and sending a capture from TONE3000, which needs a recording of
  AM4-Edit loading one (the III's was 130 messages worked out from his
  MIDI Monitor recording; an AM4's upload has never been seen).

TO OPEN ANY OF THESE TO EVERYONE: its switch to true, its What's new line,
Bluetooth → What Bluetooth can't do read again, and the review notes (or a
store version) saying so. NOT WHILE A STORE REVIEW IS UNDER WAY, unless he
says so knowing an update reaches the reviewer's copy: tell him that first.
The first pass's three went out that way on his word, and the second
pass's five in 2.0.8, after Apple had approved 2.0.0.

**An AM4's volume is OPEN TO EVERY ACCOUNT SINCE 2.7.14 (11 December 2026).** "Yes, let's open up the AM4 volume to everybody." (Justin, asked after his AM4 answered every read, press and drag over Bluetooth on 9 December.) `AM4_VOLUME_FOR_EVERYONE` is true, with a What's new line; the Bluetooth page's AM4 lines follow the switch by themselves. Read "HIS ACCOUNT ONLY", "his account" and "false" in the section below as "until 2.7.14". WHAT CUSTOMERS HAVE NOW AND NOBODY HAS SEEN: any of it through a computer or a Raspberry Pi (needs computer app 2.7.2 or later; an older one that says its version keeps the speaker and says to update), THIS SCENE's row written, the unit's USB cable, an Android phone, a level under −20, a preset stepped at the unit with the pop-up open. An AM4 also has the volume pop-up's Metronome section for the first time. If it has to be shut again, the switch goes back to false in an update: tell him first.

**An AM4's volume: the speaker moves the AM4's Preset Level, and THIS SCENE the level of the scene it is on. Built 5 December 2026 (2.7.1), HIS ACCOUNT ONLY, over Bluetooth or the unit's USB cable into the phone, and since 2.7.2 (the same day) through a computer or a Raspberry Pi whose computer app is 2.7.2 or later. SEEN ON HIS AM4 OVER BLUETOOTH ON 9 DECEMBER 2026 (the bullet *Seen on his AM4*, below: every read, press and drag agreed with the unit). THROUGH A COMPUTER, NOT SEEN: his Pis were on computer apps older than 2.7.2 that day.** An AM4 lists no Output block (its four slots are effects), so it never had the top bar's speaker. Its whole-preset volume is a register of its own, 42, which no slot holds: setting 0 is the Preset Level and settings 24 to 27 the four scenes' levels (the codec's reading, from AM4-Edit 2.00 on firmware 2.00; his AM4 is on the 3.00 beta, and nobody has seen it answer there).
- *The switch* is `AM4_VOLUME_FOR_EVERYONE` in mobile/src/lib/features.js, false, with no What's new line. lib/bluetooth `am4VolumeHere` (his account, or the switch) is handed to the wire as `am4Level` and asked at every request and as every frame leaves (bleWire `levelOn`, which also wants Edit open over the wire). For the screens it is lib/useAm4Volume `useAm4VolumeWay`: an AM4, not the demo, and either over Bluetooth or the cable with Edit open there ('wire'), or through a computer ('computer', below). Every other account and every other unit draws and sends exactly what it did; a closed account's block 42 answers what it always answered and not one byte goes (test/am4-level.mjs holds it by literal frames).
- *The speaker is handed a stand-in Output* (lib/am4Volume `AM4_OUTPUT`, `volumeTarget`), in components/TopBar and components/Volume and nowhere else. It never enters the chain: Play, Edit, the chain editor and the report still see an AM4's four slots. The wire's capabilities are unchanged.
- *Read one setting at a time* (mobile/src/lib/am4-level.js; bleWire `am4LevelParams`): the AM4 is asked which preset it is on, then the five settings by AM4-Edit's own long read, the Level first, then which preset again. THE LEVEL IS THE AM4'S OWN WORDS ("3.0 dB"), never a number worked out along a travel: the codec's travel for the Preset Level (-80 to +20) is used for the log's own check only. Words that are not dB are no level. A scene's level that says nothing is left out and the rest asked; a Level that says nothing is a failed read, with nothing made up, and after two with never an answer it is not asked again on that connection.
- *Written as the dB itself* (action 1, the codec's own typed write), NEVER the place write and never a second way: lib/device sends an AM4's level by its address (`am4LevelHere`: an AM4's caps at block 42, settings 0 and 24 to 27), one way only, never remembered, and block 42 on an FM3, FM9 or Axe-Fx III (their Output 1) is untouched. The place lib/device hands the wire is the app's own, along -20 to +20 (`am4LevelPlace`), never the range of the row it was given.
- *-20 to +20 dB, a tenth of a dB, and nothing outside it has a frame.* A level the AM4 holds under -20 is shown as it is with a line saying so, and only + moves it (to -20); a drag or a − from there sends nothing. Never stepped or dragged from a level that is not known.
- *Every row carries the preset it was read on* (`at`), and a write goes only where the row's word, the wire's own record of its last read (`levelSeen`) and the AM4's answer to "which preset?", ASKED AFRESH BEFORE EVERY WRITE, are all the same preset. Anything else: nothing is sent, the pop-up drops the level and says to tap Done and the speaker again. A preset chosen from the app (the same one too) lets go of what was read.
- *A scene's level is written only for the scene the AM4 is on* (unlike a gen-3 unit's row, which writes any scene's): the same fresh answer says the scene.
- *The level routes never answer "unsupported"* (501), which lib/device would remember and stop asking: a failure is a 504 (said nothing), a 409 (another preset or scene, or given up on this connection) or a 400.
- *THROUGH A COMPUTER OR A RASPBERRY PI, since 2.7.2 (ForgeFX 6673b1f and fd7577e, server/src/am4Levels.ts; the computer release that came with 2.7.2), his account only, by the same switch.* The engine does at register 42 what the phone's wire does: the five read one setting at a time by the long read, between two askings of "which preset?" (the closing one fresh; moved once, it reads again from there; twice, a 409), each row the AM4's own words in dB with the preset it was read on (`at`), the answer marked `levels: 'am4'`; never a scene's level without the Level; a setting that said nothing left alone for two seconds (the Level in its quiet: nothing sent). A level is written as the dB itself, from the place along -20 to +20 the body carries, to a tenth; nothing is sent for a setting off the list, a value that is no number from 0 to 1, or `continuous: false`; the AM4 is asked which preset it is on afresh before every write, which has to be the preset of the engine's last read and the body's own `at` (one optional pass-through in router.ts, app.ts and handlers.ts); a scene's level only for the scene the AM4 is on; `ok` is never judged from the write's answer (waited for 250 ms, 400 on a slow port, for the log). Both under the driver's reader lock. PUT /device/param holds the same five keys to -20..+20 and a tenth (the phone never uses that door). am4Levels.ts AND mobile/src/lib/am4-level.js ARE CHANGED TOGETHER; each is held to the same literal frames by its own test (ForgeFX test/drivers/am4-levels.test.ts, test/am4-level.mjs).
- *What the phone does on that road.* lib/am4Volume `AM4_VOLUME_FROM` is '2.7.2'. The speaker is drawn through a computer unless its app has SAID a version older than that (lib/useAm4Volume reads the link's `hostVersion`, redrawn when it changes); one that has said no version is let try. EVERY COMPUTER APP BEFORE 2.7.2 answers an empty list at the register and would send another write there (the place write, or the raw number, any setting, no floor), so lib/device writes a level through a computer ONLY after a read of the register came back marked `levels: 'am4'`, from the computer driven now (`am4LevelShut`, `am4LevelsRead`, noted by the seam's computer road and nowhere else, forgotten at every detect and at any later read there that is not marked). An unmarked answer is said in the pop-up: "The computer app on raspberry pi 3 didn’t give the AM4’s level. Update the computer app to version 2.7.2 or later, then open this again." (`am4NoneComputer`; the new engine's own empty answer, a Level that is not dB, keeps the AM4's sentence). The engine's `moved` and `scene` answers are thrown by lib/device as the wire throws its own, in the wire's words (lib/am4-level `AM4_LEVEL_UNREAD`, `AM4_LEVEL_OTHER_SCENE`, which bleWire uses too), so the pop-up drops the level on the first and keeps it on the second by either road. The body is the wire's: `{ value: (dB + 20) / 40, continuous: true, at }`. COMPUTER_NEEDED did not move, and there is no What's new line.
- *An older computer app keeps its speaker and says which computer and version since 2.7.9* (one that says its version: the bullet *Through a computer app that has SAID it is too old*, below; from 2.7.2 to 2.7.8 it showed no speaker), or the sentence above (one that does not). HIS PIS HAVE TO TAKE THE 2.7.2 COMPUTER RELEASE FIRST: by themselves once nobody has used them for half an hour, or Check for updates.
- *What the engine's failed read looks like on the phone:* since ForgeFX fd7577e the route says the level read's own status (never 501; every other block's failed read is the 404 it was): a Level that said nothing (504) shows as "The AM4 didn’t say its level … Tap Done, then the speaker, to ask again.", and a preset that moved twice under the read (409) as "The AM4 changed preset while its level was being read." (lib/device `am4LevelsMissed`). A write the AM4 would not vouch for (`silent`: it did not say which preset it is on) is said as "The AM4 didn’t answer, so the level wasn’t sent. Try again in a moment." (`AM4_LEVEL_SILENT`), with the level kept. The engine never gives up for a connection as the wire does, so 'gone' and 'refused' are the wire's alone.
- *WHAT AN INDEPENDENT READ OF THE COMPUTER ROAD FOUND before it went out (5 December 2026), fixed, each with a test seen to fail without its fix (ForgeFX fd7577e, 24 cases in test/drivers/am4-levels.test.ts; test/mobile.mjs and test/volume-drag.mjs here).* IN THE ENGINE: (1) register 42 had other doors (POST …/42/bypass sent a typed write at setting 3; PUT /device/param sent `preset.balance` unheld and the five level keys with no "which preset?", no scene check and no lock): every other writer refuses the register now with nothing sent (`#levelsOnly`), and the five keys go by the levels' own rules (`writeDb`). (2) A "which preset?" left unanswered could be answered late and vouch for a write after a footswitch: for two seconds after one (`#structLateUntil`) a level's write is refused with nothing sent and its read fails. (3) The same preset chosen again, one stored, or one sent back did not let go of the level read (`forget`). (4) An `at` that was there and no whole number was dropped, and the write went unheld by it: refused, a 400. (5) Every failed read was a 404 (above). (6) A unit that did not say where it is was answered `moved`: it is `silent`, and the level read stands. ON THE PHONE: (7) through a computer the pop-up's level is keyed to the rig's count of loads too (`bufferRev`, components/Volume `ofReloads`), so the same preset loaded again drops the level and reads it afresh; over the wire the key is as it was. (8) The mark that opens a write is made only where the computer the read was SENT to (taken before it goes) is still the one driven as its answer comes, and is keyed by the pick and by the computer's own name where the relay has heard one (lib/device `am4Computer`: the pick, or the one computer heard; two heard and none picked is nobody's); a failed read there, a unit detected afresh, and the rig's `computerChanged` and `startClean` let go of it (`forgetAm4Levels`). LEFT: with no pick and no name heard yet at both the read and the write (the first second or two of a link), the mark is still matched on nothing; the rig's two calls and detect are what clear it there.
- *The Bluetooth page* (lib/bluetooth): `volumeOverBluetooth` and `computerHas` take an AM4's volume together, by `am4VolumeHere`, so for his account an AM4's page names the volume button as missing only where Edit is shut over the wire (a computer would bring it); every other account's AM4 page is word for word what it was (test/bluetooth.mjs runs the two lines).
- *READ FIRST in the COMPUTER's own log* (the engine's, not the phone's; the read line and the faults are held past its ring, recent.ts `logHeld`): "[level] the AM4's preset level and scene levels, one at a time, as the AM4 words them: Level "0.0 dB" (worked out 0.0), Scene 1 Level "…" …; on preset location N, scene M; not answered: …"; "[level] THE RANGE IS WRONG for …"; "[level] NOT A LEVEL IN dB: setting 0 of block 42 reads "…""; after a press "[level] Level to 3.0 dB (place 0.575 of -20 to 20): the AM4 answered "3.0 dB" in N ms" or "…did not answer in 250 ms (sent, not confirmed)" or "THE AM4 SAYS "…" after a write of …"; and "[level] not sent: the AM4 is on preset location 6, the level was read on 5", "… is on scene 2, and that is scene 1's level", "refused, nothing sent: …".
- *NOT KNOWN on that road, besides everything below:* whether a turn that ends at the AM4's own answer to a write (250 ms at most) is right on a unit, or holds the line for every write of a drag if the AM4 answers none over USB; how long one confirmed press takes through his Pi 3 (a fresh "which preset?" and the reader lock before every write, then up to ten long reads and two more "which preset?" for the check); what a drag feels like with those in front of every move; and whether two computers on one account can still cross in the first seconds with no pick (answers are not signed; the chosen-host guard does not close that).
- *Nothing is saved by it.* A level moved plays, and is lost at the next preset change unless the preset is saved (Save lights, as for any change).
- *A side effect, his account:* an AM4 now has the volume pop-up, and with it the pop-up's Metronome section, for the first time.
- *Seen on his AM4, 9 December 2026* (his log: an AM4 on the 3.00 beta through a WIDI Jack, his iPhone Duo, app 2.7.8, preset W02). The raw answer to the Level's read came in the layout assumed ("F0 00 01 74 15 01 2A 00 00 00 0D 00 00 00 28 00 65 73 …"). "read the AM4’s level one setting at a time in 0.6 s, preset W02, as the AM4 words them: Level “0.0 dB”, Scene 1 Level “0.00 dB”, Scene 2 Level “0.00 dB”, Scene 3 Level “1.59 dB”, Scene 4 Level “0.00 dB”": so a 3.00 beta answers the long read at register 42, the Level is worded to one decimal and a scene's level to two, and settings 24 to 27 are still the scenes' levels (scene 3's was not nought). A write of −2.6 dB was "answered … with “-2.6 dB”, 79 ms after it went": a write is answered over an adapter and keeps a tenth. Three drags and seven presses each read back as sent (−14.5, +6.2, +2.7, +0.5, −0.5, +3.5), 0.4 to 0.6 s a read. No "THE APP’S RANGE IS WRONG" line. STILL NOT SEEN: a scene's level written (THIS SCENE's row), the unit's USB cable, an Android phone, a level under −20, a preset stepped at the unit with the pop-up open, and whether the Preset Level and a scene's level add.
- *Through a computer app that has SAID it is too old, the speaker stays and the pop-up says so (2.7.9, 9 December 2026).* "This is what it says when I click the volume on my AM4" (his picture: "This unit’s output block has no level this app can move. Use the knob on the unit.", through raspberry pi 3 on computer app 2.5.5). The driven computer's version arrives some seconds after its unit does (his log: unit at 12:28:23.1, "the computer is raspberry pi 3, v2.5.5" at 12:28:27.0). Until then the way is 'computer' and the speaker was drawn; once the version said older, the way went to null, the speaker went, and a pop-up opened in between fell through to the other units' line. Now lib/am4Volume `am4VolumeShut` says why there is no way ('old': an AM4, an account it is open to, not the demo, through a computer whose app has said a version older than `AM4_VOLUME_FROM`; null everywhere else, and never together with a way), the top bar keeps its speaker for it (`speakerHere`, lib/useAm4Volume `useAm4VolumeShut`), and the pop-up says, before anything else in the slider's place, "The computer app on raspberry pi 3 is version 2.5.5. The AM4’s volume needs version 2.7.2 or later. Update the computer app, then open this again. Settings → Phone & computer shows how its update is going." (`am4OldComputer`; the page is named as the device names it, "iPad & computer" on an iPad, `am4VolumePage`). It says what that page SHOWS, never that it "has how": for a computer that says it is up to date (his MacBook said so at 2.1.4 on 22 November) or says nothing, that page has no steps, and the Updating the computer app page is reached from it only for a computer older than 1.92.0 or the red line's 1.87.23 (an independent read; LEFT: offering How to update it there whenever the driven computer is older than something this device has just asked of it). Nothing is read and nothing is sent there. The other units' line can no longer be reached on an AM4 for an account the volume is open to; for every other account an AM4 has no speaker, as before.
- *A check on a level the thumb has left is not judged (2.7.9).* His log, three presses of − in a second: "[set] Level on block 42: asked 1.5, read 0.5 … read -0.5 … did not take — asked 1.5, unit holds -0.5", on an AM4 that had taken every press. The pop-up sends each press at once and checks once they stop; a press made while the check reads back is what the check then reads. Nothing was said on screen (the pop-up already dropped a miss against a value nobody wants), but two reads were wasted and the log lied, and ON A UNIT WITH TWO WAYS the check went on to write the OLD value the other way (an Axe-Fx II's Output level through a computer: the volume would have jumped back for a moment). lib/device `setParamConfirmed` takes `{ still }` now, which the pop-up hands in for the level and for a scene's level (the value still the one wanted, and the level's turn unchanged): a check that finds its value superseded stops, with no second read, no "did not take" and no second write, and logs "a newer value was asked for while 1.5 was being checked". A caller that hands in nothing (Edit, the watch, the chain's Undo) is exactly as it was: Edit sends one checked write per control at a time, so it has no such race.
- *What an independent read of that change found before it went out (9 December 2026), fixed, each with a test seen to fail without its fix.* (1) A press made while the landing waits for the writer was followed by the OLD level: the landing took its level before the wait and sent it after the writer had sent the newer one, so the unit went 1, 2, 1, 2 on two presses (older than the change; the change moved the next landing into that window in his own log's timings). The landing now stops if the level has moved on by the end of the wait (components/Volume `land`); the newer level lands by its own timer or release. (2) A check let go of because the level was READ AGAIN (a preset number that flickered: the watch's Next that the unit refuses; an AM4's reload count through a computer) and came back as the SAME number was said as "The volume didn’t take", over a unit that had taken it: the pop-up asked only whether the number differed. It asks the answer (`superseded`) and the turn now. (3) Save was told when a check came back on another preset (a footswitch during the check), lighting Save on a preset nobody changed, for the level and a scene's: told only on the turn it was sent on. (4) The log line blamed "a newer value" for a footswitch and dropped the number read: it says "1.5 is no longer wanted (a newer value was asked for, or what it was for has gone)" with "the last read said 0.5" where there was one, and the answer says `retried: true` where the other way had gone. THE TESTS HAD TWO HOLES, closed: every case of the `still` test was a unit with two ways, so ignoring `still` for a one-way unit or an AM4's own level (the units his log was about) passed the whole suite (cases for both now, flipped by what has happened on the bench, not by counting calls); and the pop-up's bench stood in a check that always agreed and never looked at `still`, so nothing ran what the pop-up does with a let-go answer. test/volume-drag.mjs `bench(source, { real: true })` now runs device.js's OWN setParamConfirmed, cut out of the file's text, against the bench's unit, and his three presses, the press during the writer's wait, the flicker (three ways), Save on another preset and the scene row are tests on it. LEFT, as it was: a press's own first send is not held by `still` inside setParamConfirmed (the pop-up's landing no longer reaches it with an old level).
- *READ FIRST in his first log from the AM4 with the speaker tapped:* "the AM4’s answer to its Level’s read, as it came: …" (once a connection: the raw answer, which says whether the layout assumed is right); "read the AM4’s level one setting at a time in N s, preset A01, as the AM4 words them: Level “…”, Scene 1 Level “…”, …"; and "THE APP’S RANGE IS WRONG for …" where the place and the words disagree (expected for a scene's level or the Level if the codec's travel is not the unit's; it changes nothing on screen). After a press: "sent the AM4’s Level to +3.0 dB: …", then "the AM4 answered that level write with “…”, N ms after it went" or "the first level write had no answer from the AM4 in 300 ms" (the first write of a connection only; logged, never judged: the read after decides). Refusals: "not sent, the level was read on A01 and the AM4 is on A02", "not sent, the AM4 is on scene 2 and that is scene 3’s level", "Scene 2 Level did not answer: left out, the rest asked", "the AM4 has not answered its Level’s read on this connection: not asked again".
- *NOT KNOWN still (what 9 December settled is in Seen on his AM4, above: the read, its layout, the wording, the write, its answer, the tenth, settings 24 to 27):* what the bottom of the range is called; whether the Preset Level and a scene's level add or one replaces the other (no word in the app claims either); and whether a "which preset?" before every write is felt in a drag over an adapter (a drag sends a write at each move, each with that question first). A level changed on the unit itself is not seen until the pop-up is opened again.
- *WHAT AN INDEPENDENT READ FOUND before it went out (5 December 2026), fixed, each with a test seen to fail without its fix.* (1) A "which preset?" the AM4 left unanswered can be answered late, and the answer does not say which asking it is for: an adapter stalled with the AM4 on one preset, a footswitch to the next, a press of +, and the stalled answer vouched for the old preset while the level landed on the new one. Now any unanswered "which preset?" lets go of the level read (`levelSeen`) and, for two seconds (LATE_MS, bleWire `structureLateUntil`), a level's write is refused and a level's read waits. (2) The pop-up took ANY 409 for "another preset" and dropped the level: a scene chosen before a write was sent, another scene's level, a capture going. The wire now says which kind a refusal is (`am4Level`: 'unread', 'moved', 'gone', 'refused'), the pop-up drops the level only on 'unread', 'gone' or 'refused' (lib/am4Volume `am4Refusal`), never on another unit, and any other 409 is said as any failure is with the level kept. (3) An AM4 given up on for the connection answered an empty read, and the pop-up said "The AM4 answered, but not with a level this app can read", which was untrue: the empty answer carries `gone`, and the words are that it didn't answer, or refused, when asked for its level (`AM4_GONE`, `AM4_REFUSED`). Left: a stalled answer that comes more than two seconds after its question was given up on is outside the wire's window, as everywhere else on the wire.
- test/am4-level.mjs (the frames by literal bytes, the wire against a pretend AM4 that knows those two messages and freezes on anything else at register 42), test/am4-volume.mjs (the rules and words), test/volume-drag.mjs (the real pop-up, both roads) and the device bench in test/mobile.mjs (the computer road's mark, its two refusals thrown, and the body). To open it: the switch, a What's new line, and Bluetooth → What Bluetooth can't do read again, on his word, after his log.

**A tap on a song in a setlist sets it up, as Next does (2.7.0, 5 December 2026), the phone only.** "Yes make a tap on a song switch to its scene too." A tap in Setlists loaded the preset alone; the scene and tempo from Set up each song went out only when Next or Previous (or a preset tile) landed on it. screens/Setlists `playSong` is Stage `goTo`'s rule: once the preset has landed, the newest tap only, never late (rig.songLate). The browser's Setlists still loads the preset alone (a change there is a computer release; not asked). STILL SO: a preset is in a setlist once, so one preset cannot be two songs on two scenes. Not seen on a unit.

**In the chain editor, what a tap did is said under the card that was
tapped, and a tap that sends nothing is in the log.**

> "Not sure if it added the block it was trying to add here. No
> confirmation after I clicked add. Check the logs" (15 November 2026, an
> Axe-Fx III through the Raspberry Pi, a row of thirteen blocks)

His log had three taps on a block to add (Wah 1, Drive 1, Formant 1) and
nothing after any of them: nothing had gone to the unit. Add on a card
puts the new block in the first free space AFTER that card in its row, the
row was full from there to its Output, and the editor said "No free space
after…" in its one line over the chain, a dozen cards up and off the
screen, and wrote nothing down. Since 1.90.78 (mobile/src/lib/chainAdd.js,
run by test/chain-add.mjs), for every account:

- Where there is no room after a card, Add shows the words IN THE LIST'S
  PLACE (why, and what to do: remove a block after it, or use Put a block
  in an empty space under the chain), so no block can be tapped that would
  not be added. Where there is room, the line under the list says where
  the block will go: "right after" only when that is the next space.
- What an Add did is said under the card it was tapped on ("✓ Added Wah 1
  at row 3, column 12.", or what the unit did instead), and a block the
  unit would not take out the same way. The line over the chain is still
  written too; it is not where the finger is.
- An Add opened with nowhere to put a block, and a block tapped that was
  not sent, each leave a `[chain]` line that says "not sent".
- AN INDEPENDENT READ before it went out found the words wrong on an AM4:
  "Remove a block first" was said after its last slot, where taking a
  block out makes no room after it. So what to do is worked out, not
  fixed: removing is offered only where a block after the card can be
  removed, and Put a block in an empty space only where the chain has a
  free space (`removableAfter`, `roomAnywhere`). From the same read, not
  defects by its own count and cheap to put right: a block the unit would
  not put in an EMPTY SPACE is said under that space; the tick is for the
  block that was asked for (the cell holds a block AND the unit has that
  block's id there, where the read carries ids), a cell that holds some
  other block is said as that, and a block that was in the chain already
  is said as MOVED, since a unit has one of each.
- A SECOND READ, of those extras, found the tick's own rule wrong twice:
  it asked where the unit had the block and took the first place it
  found, so with a block listed in two places (the demo lists a moved
  block in both) "holds another block. Nothing was added there" was said
  under the new block's own card; and a block moved from its OWN card had
  its line filed under the cell it had just left, where nothing draws it.
  The rule is one function now, `addOutcome` in lib/chainAdd, run whole
  by the test: the cell is asked first; "moved" only where the block is
  gone from where it was; a line for a cell that has become part of a run
  of empty spaces is drawn under that run (`saidInRun`), and a block that
  left its card has its line under it where it is now. THE LESSON AGAIN:
  what was added on top of the fix, unasked, is where the next faults were.

So when a log shows a tap in the chain editor and no `[chain]` line after
it, that is a bug in the editor, not something the unit did. Not built:
making room (moving the blocks after the card along one) when the free
space is further down the row. The browser's editor is another design and
was not looked at for this.

**Moving blocks in the chain editor joins the row again after the move and
checks it, since 1.91.9, for every account, at both ends.** NOT SEEN ON A
UNIT YET: his next drag's log is the first check.

> "Editing the chain, moving compressor after the NAM block caused the
> sound to stop completely." (16 November 2026, his AX3 through the
> Raspberry Pi, computer app 1.90.63)

- *What his log showed.* The drag (Comp 1 from column 2 to after Flanger 1)
  cleared columns 2 to 5 of row 3 and put four blocks back, eight writes
  and not one join, then wrote "landed" four times: the check asked only
  where each block was. On a gen-3 unit a join lives in the cell it FEEDS
  (the rows of the column before), and a block put into a cell joins
  nothing on his unit, so the row most likely read "fed from nothing" from
  column 2 on. Moving Comp back was the same clear and put again. He saved
  it so twice: preset 390 is very likely stored cut. The app said nothing:
  the same read carried every block's feeds, and nobody looked at them.
- *What a drag does now* (shared/chain-move.mjs, one plan for the phone's
  Edit.js and the browser's GridEditor.jsx; the phone's copy is generated).
  The grid is read first (GET /preset/grid, which has the bare wires the
  chain read leaves out; the tests move blocks with a bare wire before
  them, and with one after them) and the joins into and out of every moved
  column kept, each once, cross-row ones too (the tests hold a split and a
  merge). NEVER A JOIN OUT OF AN OUTPUT OR INTO AN INPUT: joins belong to
  the columns, and an Input or Output dragged along the row (or past by
  another block) would otherwise get a cable Fractal's editors never draw.
  A move whose joins could not be made again is refused BEFORE anything is
  cleared, in words under the row: out of a six-row unit's top row from an
  even column, or, through a computer app older than 1.90.82 (or one that
  does not say), a six-row join that computer sends to the wrong cell
  (lib/gen3-grid `cableAsTheLaw`). A join along row 3 or 4 is the same
  bytes either way, so his drag on row 3 goes through his Pi; a move on row
  3 whose blocks also join another row may be refused through it. A move
  refused because the chain on the unit is not the one on screen reads the
  chain again, as its words say: in the browser a plain re-read
  (GridEditor `onReread`, App's read() alone at both of its places), never
  `onChanged`, whose record('grid') writes a history line, hands the
  assistant a hand edit and marks the preset unsaved (Save and Revert over
  a preset nothing was written to). WHERE THE APP MAKES THE JOINS (a gen-3
  unit, the demo's grid units) AND THE SCREEN CAN NAME THE PRESET, the unit
  is asked which preset it is on before every write of the move
  (`presetHold`, Quick build's rig unitOnPreset; the browser's GET
  /preset): a footswitch mid-move stops it there, and nothing more, the old
  row's joins least of all, goes into the other preset. The first clear
  goes on the ask made just before it, unless his account's settings were
  read in between (below), when it is asked again; on another preset then,
  or not saying, nothing is sent and the move is answered as one refused
  before anything ("Nothing was moved: the unit is on another preset now."
  or "…didn’t say which preset it’s on."), with no failure, no history line,
  the Undo kept and nothing marked unsaved (the screens' `starting` is
  called only just before the first write). A move a preset change stops
  part-way keeps its history line in the browser, but does not mark the
  preset the unit stepped to unsaved (App's record `stepped`). An AM4 or Axe-Fx II
  move is not held. What it costs: a customer's four-block drag on his row
  makes 12 preset asks and 3 grid reads besides its 12 writes. Then the
  clear and put as before, the grid read again and THE ROW WRITTEN TO THE
  LOG BEFORE ANYTHING IS MENDED ("move: row 3 straight after the move:
  column 2 Drive 1 (fed from nothing), …"), only the joins now missing
  sent, and the row read again and checked. Still cut, it says so under
  the row ("The blocks moved, but row 3 isn’t joined at column 2, so
  there’s no sound past it.") with Join the row. The row is then asked on
  that last read as a cut row is (`rowCuts`, empty spaces counted, with
  the move's own rows, computer app and chain read), so a cut the plan did
  not cover is said too, with Join the row only where the app can make
  that join: a block brought up from after the Output, whose column
  nothing fed, leaves the Output joined to nothing, and the plan itself
  still joins only the columns it moved. Through a computer app older than
  1.90.82, a join into row 5 that app sends to the wrong cell is said with
  its reason and no button, and so is the top row's out of an even column
  (the tests hold both, and the same row through 1.90.82 offered the
  join). A moved block the unit did not put in its new cell is named, and
  Join the row is never offered a join into or out of a cell the move left
  empty (it could only answer that the cell is empty): between the row's
  Input and Output on the last read as an empty space with no sound past
  it, with no button ("The unit didn’t take NAM 1 at column 3, so row 3
  has an empty space there…"); a moved Output or Input that read has
  nowhere on the row as a row with no sound, with no button ("The unit
  didn’t take Output 1 at column 3, so row 3 has no Output now, and no
  sound. Add it again, or move one back."); past the Output or before the
  Input, where the sound does not stop, as a block no longer in the preset
  ("…so it isn’t in this preset now. Add it again, or move one back."),
  only where that read has it nowhere. The empty space and the row with no
  Output or Input are said alone, with no button; a block gone from the
  preset comes after whatever else the row's read says (its cut, with Join
  the row for the joins that touch no empty cell, first). A write that throws puts the blocks back
  and joins them again the same way, and where the unit has joins to make
  the words (`afterMoveSaid`, `putBackSaid`) say "were put back" only where
  the read after shows every block in its own cell; otherwise they name the
  blocks that are not, or say the app tried and could not read to check. On
  a unit with none (an AM4, an Axe-Fx II) nothing is read back, and the
  browser's history line says "its blocks were put back" when no put-back
  threw. A move refused before anything is sent keeps the Undo of the last
  change. The "landed" line counts columns from one (it counted from
  nought).
- *A row already cut is offered Join the row* whenever the chain editor
  reads the chain (`rowCuts`, the grid read only when the chain read shows
  a block fed from nothing): a block on an Input's row, before its Output,
  fed from NOTHING, is joined from the cell before it on that row. ONLY
  WHERE THE APP CAN JOIN THE WHOLE CUT: a join it cannot make (the top
  row's, an older computer app's, or one into a cell with an empty cell
  before it) is said with its reason and the row gets no button. The one
  exception is where empty spaces are counted (the browser's tap-to-move,
  an Add that moved a block, a move's own ask after, Join the row's
  answer): there a cell after an empty space is said with the space and is
  neither joined nor counted as blocked, so the button is offered for the
  cut cells the app can join, and the space is still said after. Never on
  a row with a parallel path, never on an AM4, VP4 or Axe-Fx II, never
  over Bluetooth (no chain editor there). After it the row is asked again
  (its rows and the computer app's bytes as it was found, and its empty
  spaces ALWAYS counted), and "Row 3 is joined again." is said only of a
  row that reads whole with no empty space between its Input and Output,
  and never of a row that HAD its Input and its Output and reads back
  without one: with one gone (rowCuts skips such a row, so it alone finds
  nothing) the answer is "Row 3 has no Output now, and no sound. Add one,
  or move one back." (or Input), not green, with no button. "Had" is asked
  twice: of the read just before the press, and of the MOVE that left the
  note. A move says whether its row had both before anything was written
  (moveBlocks' `hadEnds`), and every join its note hands to Join the row
  carries that (`had: true`, afterMoveSaid); the screens pass the joins back
  as they are, so neither screen changed. The read before the press alone
  cannot tell: after a move that failed part-way and did not bring the
  Output back, the Output is already gone on it. A parallel branch, or a
  row whose Output is on another row, never had both, and is "joined again"
  when its joins read back. (The sixth round asked every row for both, and
  refused the green on a branch that played; the seventh asked only the
  read before the press, and called a row a failed move had left with no
  Output joined again; the eighth is this.) Only the pressed row is said;
  and never "sent" of joins nothing sent. A
  press that sends nothing (every join already there, the unit on another
  preset or not saying, the read failing, a join into an empty cell) is no
  edit: the phone marks the chain written from joinRow's `starting`, called
  just before the first join, and the browser writes a history line only
  where a join was sent, and otherwise reads the chain again. It
  should mend 390 and any customer's preset cut the same way: NOT YET
  PRESSED ON A UNIT. The browser's tap-to-move and Replace read the rows
  they touched after, and say a row left cut (or with an empty space
  mid-row, which nothing joins across) the same way; an Add of a block
  already in the chain (a unit has one of each, so it moves) reads the row
  it left the same way, at both ends.
- *What is said under a row is the newest truth about it* (`rowNote`): a
  move, an Add (and, for an Add that moves a block, the row it left), a
  Remove or an Undo clears what was said under that row first; Join the
  row replaces its note with its own answer after. A green "joined again"
  gives way to a read that finds the row cut since, a refusal keeps its
  words with the found cut's Join the row under them, and a note about
  another preset is not drawn.
- *Settings are measured, never written back, ON HIS ACCOUNT ONLY.* Before
  and after a move, each moved block is read once (its params read): a NAM
  block's capture slot and one knob of each, in the log only ("move: NAM 1
  after: capture 001, Level 0 (was capture 040, …)"). Nothing on screen
  says whether they were kept. Two reads a block (eight for his four-block
  drag) would slow every drag, so only his account's are measured (the
  phone's kept sign-in, `bluetoothAdmin`; the browser's account, `admin`
  from App.jsx), and the first clear after them asks the preset again (a
  unit on another preset then, or not saying, gets nothing: above).
  Through the computer the capture comes with no name.
- *STILL NOT KNOWN, AND HIS NEXT LOG SETTLES BOTH:* whether his unit keeps
  a join through a clear and a put ("straight after the move" says "fed
  from row 3" for keep, "fed from nothing" for drop; the "move: joins"
  line says how many were missing), and whether a block's settings survive
  being cleared and put back (the before and after lines). Which of the
  unit's messages drops the join (the clear, the select, the put, or the
  next cell's too) is not known either; the plan is written for all of
  them, and the tests hold it on the two below. A MIDI Monitor recording of
  Axe-Edit III dragging one block in a row would settle the true move (its
  own message, or clear and put, and whether it sends joins after). No
  join the move sends has been seen to take on a unit; the along-row-3
  bytes are the ones Quick build's joined there.
- *THE DEMO JOINS EVERY BLOCK IT PLACES*, so no test of a drag against it
  could see this. Both mocks (mobile/src/lib/mockDevice.js and
  src/lib/mockDevice.js) take `createMockDevice(unit, { joinsAsOnUnit:
  true })`, which only the tests pass: a placed block joins nothing and an
  emptied cell takes the join INTO it with it (not the joins out of it into
  the next column). test/chain-move.mjs runs his drag on it. The other
  rule, a clear that also drops the joins OUT of the cell, is a plain grid
  in the test file (`dropsOut`, tests only, never the mocks): his drag, a
  bare wire after the moved blocks, and a split out of the first of two
  moved columns are held on it. The demo itself is unchanged.
- *The screens are not run by the tests.* What they hand the plan is
  pinned by patterns on the calls (moveBlocks' and joinRow's arguments),
  not whole. The preset hold is pinned whole at both ends, and the phone's
  is also built from the screen's own text and run against a stubbed rig. What they read and draw for a cut row is pinned WHOLE, token
  for token, in test/chain-move.mjs (the flattened code, comments out): the
  cut-row read (its busy and stop guards included), RowCut on each screen
  (its words, `canJoin` before the button, the button sending the joins
  with their row, `disabled`), the place each draws RowCut, the browser's
  read after a write (`checkRows`, every row it touched) and the phone's
  read of the row a block left (`sayRowLeft`); Join the row's guard by its
  first line. The third round's pins were first lines only, and the
  review's one-token switch-offs next to them passed every test. In the
  fourth round (16 November 2026) the review's 25 mutants (SP10 to SP19,
  SB7 to SB16 on the screens; L5c, L7, L8, L8b and L9 on the after-move
  and Join the row reads' arguments) and 24 of that round's own (the
  measured stop, the browser's re-read, the not-taken words, What's new,
  the watch pictures' retry) were each run against the tests: all 49
  failed them. In the fifth round (17 November 2026) its 23 mutants (the
  empty-cell joins, the moved Output or Input, the two halves of
  "between", the phone's hold, Join the row's `starting` at both ends, the
  browser's part-way stop, What's new) each failed them too. In the sixth
  round (17 November 2026) its 5 mutants (a moved Output or Input the unit
  did not take offered Join the row again, and Join the row's end check
  taken out, never set, asking only for the Output, or asking the read
  before the press) each failed them too. In the seventh (the same day) its
  8 mutants, each in each copy of the library (the sixth round's rule put
  back, the end check never set, not heeded, asking only for the Output,
  asking the read before the press, asking that read whether the row had
  both ends, taking any row with cells for one that had, and the button
  back beside a refused Output) each failed them too. In the eighth (the
  same day) its 20, each in each copy (the note not marking its joins, or
  marking every row's; Join the row not heeding the mark, or heeding it
  alone; a move saying every row, or no row, had both ends, or asking the
  read after the move; the seventh round's eight again; the button beside
  a refused end heeding only the Output, or only the Input; another row's
  Input taken for this row's) each failed them too. The ninth is tests
  only, for two slips the eighth's review found nothing would catch: a
  row whose Input and Output only the chain read names (asked without the
  chain read's words, by the move or by the press, the same failed move
  was "joined again"), and a move with no joins to keep, which has no grid
  read to ask (without its guard every AM4 and Axe-Fx II move threw after
  its writes); its 5 mutants in each copy each failed them. A change to a
  pinned piece is a change to that test.
- *Left as they are:* Join the row goes by grid positions, so a layout
  someone made on purpose and then lost its proof (a merge cell's feed) can
  be read as a cut; a move keeps a split's joins with the column, as
  Fractal's grid does, so a block dragged into the split column feeds the
  branch; and the plan joins only the columns it moved (a cut it leaves is
  said after, not mended by itself). A move's note keeps saying its row
  had its Input and Output for as long as it is drawn, so if the Output is
  then moved to another row OFF the app (the unit's front panel, Axe-Edit)
  while the note is showing, Join the row from that note answers "Row 3
  has no Output now, and no sound" over a row that plays through the other
  row's (the eighth round's review, minor: it takes an edit off the app
  between the move and the press). The browser goes by the version of
  the computer app that builds its joins (`builtElsewhere`): through the
  relay, or the hosted website open on the computer that runs the app
  (that app's version read from its own host.name, link.js `readMac`), one
  older than 1.90.82 or not saying is held to the old bytes; the
  computer's own window and Wi-Fi page are this release.
- The browser's half is inside the computer app, so this made a computer
  release; COMPUTER_NEEDED did not move.

**The Output block's levels: IN and OUT in Edit over Bluetooth, the volume
button there, and each scene's own level. Built 16 November 2026, OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then), and NONE OF IT HAS BEEN SEEN ON A UNIT.**

> "Scenes levels and IN and OUT blocks" (a customer, an FM9 over Bluetooth
> through a WIDI Master on an iPhone, 16 November 2026)

Over Bluetooth the wire threw the Input and Output blocks away (bleWire
`OFF_STAGE`, from when Bluetooth was Play only), so Edit had no IN or OUT
there and the top bar no volume button; and on every connection a scene's
level (the Output block's Scene 1 to 8 Level, -20 to +20 dB, ids 18 to 25
on the FM3, FM9 and Axe-Fx III alike, each by its own catalog) came with
every read of the block and was never drawn, since Edit keeps every
"...Level" off its knobs. One switch now, `OUTPUT_AND_SCENE_LEVELS_FOR_EVERYONE`
in features.js, true since 2.0.1 (false until 17 November 2026), asked through lib/bluetooth `outputAndSceneLevels`
(his account, or the switch) and handed to the wire as `io`, which also
wants Edit open (bleWire `ioOn`). For his account:

- *Over Bluetooth or a USB cable* (FM3, FM9, Axe-Fx III; an AM4 lists no
  Output block) the chain answer hands the Input and Output on, so Edit
  draws them as the chain's ends, as through the computer, and the speaker
  appears on the top bar. Play still never shows them (`stageBlocks`), and
  the looper stays out. The Bluetooth page's last line drops "volume
  button" only where the button is there (lib/editWords
  `notOverBluetoothLine`, lib/bluetooth `volumeOverBluetooth`).
- *The volume moves Output 1* (lib/sceneLevel `volumeOutput`: the lowest
  Output id, 42), whatever order the chain lists them in; the speaker and
  the pop-up ask the same helper.
- *The volume pop-up has a THIS SCENE row*: the level of the scene the unit
  is on, read out of the same Output read (nothing more is asked), − and +
  a whole dB, written as any knob (setParam, then one checked write once
  the presses stop, one check at a time). Never under -20 dB or over +20,
  never stepped from a level not read, a press on one preset never
  confirmed on another, and a footswitch to another scene shows that
  scene's own level.
- *Edit's Output block has SCENE LEVELS*: the eight as typed boxes under
  its Level (`sceneRowsFor`), held to the floor, written as a knob is. Not
  in the hold pop-up.
- *A value that sends nothing is let go of* (an independent read, 16
  November 2026): a scene's level, or the Level, typed past its end while
  already there left its value waiting with nothing to send it, and the
  knobs following the unit stood still behind it (Edit `settledAt`).
- *Every other account sees and sends exactly what it did*: the wire leaves
  both blocks out of its answer, a read or write of either is refused
  before it goes ("The app can't open/change block N from here yet") and
  again at the way out (`editHeld`), the volume moves the first Output
  listed, and there is no row. test/bluetooth.mjs, test/volume-drag.mjs and
  test/mobile.mjs hold it, each rule seen to fail by a mutation.

NOT PROVEN ON A UNIT, and what to read first in his log: whether an FM9
lists its Input and Output (37 to 40, 42 to 44) in its status answer over
Bluetooth (if not, Edit gets no IN or OUT and every read of them is refused
as not in the preset); how many values its Output block's read carries
(the codec says one set of 26; the read line "the unit said N values"
settles it); and whether a Scene N Level write lands where asked (set +3.0
dB from the app and read it on the unit's screen), and whether a level
written for a scene the unit is not on is the one heard when that scene is
called. A level changed on the unit itself shows only at the pop-up's next
open. A change plays and is lost at the next preset change unless the
preset is saved. OPENING IT TO CUSTOMERS is his call once he has moved a
scene level himself over Bluetooth and through the computer: by update, or
in a store version whose texts say so, since the Bluetooth page every
customer reads says there is no volume button. The browser and the
computer's window have none of it (a computer release).

**TONE3000 for the AX3's NAM block: started 13 November 2026, HIS ACCOUNT
ONLY. A capture can be sent to the unit from the Developer card since
1.90.58, and through the computer or the Raspberry Pi since 1.90.59. HIS UNIT HAS KEPT TWO CAPTURES
SENT FROM THE APP AND DROPPED THREE (14 November 2026, through the Raspberry
Pi); 1.90.70 sends one it drops again another way. THROUGH THE PI ON
COMPUTER APP 1.90.90 IT KEPT TWO OF TWO, EACH ON THE FIRST TRY (17 November
2026, his log: name byte 0x60 with the file's hash, in 0.5 and 0.6 s, slots
043 and 044, each named back by the unit and played in NAM 1; the same Pi
on 1.90.63 had dropped four that afternoon). IT WENT TO THE PUBLIC WITH
STORE VERSION 2.0.0: open to every account since 2.0.1 (17 November 2026),
from a held NAM block and from Edit's Capture screen; the Developer card
with the sender stays his.**

> "Next I want to add TONE3000 so users can search, preview and download
> tones for the NAM block directly in the app. ... I already set up in
> another app I made called HeadRush remote." Then: "I already have approval
> from TONE3000 so you can skip that", and of the unit: "I'm not worried
> about damaging anything as I literally bought this just to test
> everything out ... it's a test unit." (13 November 2026)

His HeadRush app (justinnewbold/headrush) has it because that board is on
Wi-Fi and talks to TONE3000 itself; the app only asks the board. A Fractal
unit has no internet, so here the app talks to TONE3000 and then has to put
the capture on the unit, which is the hard half.

- **TONE3000's side is settled.** He has their approval (a paid app needs a
  commercial agreement and their sign-off before it is published; do not
  raise it again) and the key for Fractal Remote, made in tone3000.com →
  Settings → API Keys: the PUBLISHABLE one (`t3k_pub_…`, the client id,
  made to be shipped in apps) is in mobile/src/lib/tone3000.js, with
  `fractalremote://tone3000` on its list of return addresses. The secret
  one (`t3k_cs_…`) is never in the app, the repository or the chat. Their
  terms, which the code keeps: TONE3000's name on everything of its that
  is shown ("Powered by TONE3000"), the creator on every row and on a
  tone's own view, the licence on a tone's view, a capture fetched only
  when a player asks for it, nothing cached or fetched ahead. (Until 1.90.65 everything browsed was TONE3000's own
  page; since then the app draws a list of its own too, below, which
  their Design Requirements allow and say how.)
- **Use TONE3000's own example, never memory.** github.com/tone-3000/api
  has the same three demo apps in six stacks; web/src/tone3000-client.ts
  is where every address, field and answer in lib/tone3000.js came from
  (the pick-a-tone page is `prompt=select_tone` with `format=nam`,
  `architecture=2`, `preview=true`; leaving `architecture` out returns the
  older kind only). Its ios/, android/ and react-native/ examples are the
  in-app version, and all three do it the same way: TONE3000's page in a
  WEB VIEW in a sheet with a Close button, the return address caught inside
  the web view, the pass in the Keychain or Keystore, the one-time word
  from the platform's random numbers. Their ios/README.md says why a web
  view and not the phone's sign-in sheet: "That avoids the system "Wants to
  Use … to Sign In" prompt, and the TONE3000 session persists so later
  flows skip sign-in." TWO DIFFERENT PLAYERS, not to be mixed up: the
  players on TONE3000's own page ("the hosted catalog's preview players",
  `preview=true`) are for listening BEFORE a tone is picked, and are all
  this app uses; and every one of their demos, the pick-a-tone one
  included, ALSO previews the picked tone's captures afterwards with a
  native C++ player (the open NAM engine run on the phone). This app has
  no such player: after the pick, hearing a capture means sending it to
  the unit. Whether a player on the phone is wanted is a decision still to
  make, and it would be a native piece of its own (another build). READ THE
  PHONE EXAMPLES BEFORE CHOOSING A NATIVE PIECE: on 14 November 2026 the
  phone's in-app browser (expo-web-browser) had been mapped in full, with
  its three unknowns that only a device could settle, before their
  examples were opened and showed a web view with none of them.
- **THE LIST IS DRAWN IN THE APP SINCE 1.90.65 (14 November 2026), on a
  page of its own: Developer → TONE3000, HIS ACCOUNT ONLY.** "Do you want
  me to resend you the screenshot I sent you from the headrush Remote app
  I created. It to look like that and function like that. Not just going
  off a built-in web browser in our app but actually native in our app
  using the API ... Make it look just like this and function like that."
  He had been shown the web-view page and a picture of it; what he wanted
  was the Tones tab of his HeadRush app (headrush mobile/src/t3k.tsx,
  read, never changed). So, by update and with no build:
  - *What it is.* A search box and a Search button; one row of chips that
    slides sideways, the order (Trending, Newest, Most downloaded) and then
    the kind of gear (All, Amps, Amp + Cab, Pedals); a row a tone with its
    picture, its title, and "maker · kind · NAM · 44,988 downloads" with
    the maker's picture; More under the last. A tap on a tone shows it on
    the same page, laid out as his HeadRush tone view is (1.90.66, below):
    the title with ‹ Back beside it, its picture with the maker, the gear,
    the description and the licence, then a line a capture with Preview
    and Get. The steps are behind the ⓘ, as on his HeadRush tab.
    components/Tone3000Browser draws the list, lib/tone3000Browse holds
    what is asked and when, lib/tone3000 `search`, `feed` and `me` do the
    asking, components/Tone3000Test is the page.
  - *PREVIEW AND GET ON EACH CAPTURE (1.90.66).* "And then, after clicking
    on one, it has a preview and a get button" (the same day, with a
    picture of the HeadRush app's tone view: title and Back, picture,
    "amalgamaudio · amp-cab", the gear, the description, "A2 models", and
    a capture's name with Preview and Get beside it). The look is copied.
    WHAT THE BUTTONS DO IS NOT THE HEADRUSH'S, and the steps behind the ⓘ
    say so: that board is on the internet and plays a capture without
    keeping it; an AX3 plays only what is in one of its capture slots. So
    BOTH put the capture in the unit's first empty slot (the one send
    there has always been). **Preview** then points NAM 1 at it, so it is
    heard through his rig; **Get** leaves what is playing alone. The view
    says so itself, under the heading, not only behind the ⓘ ("Preview and
    Get both put the capture in an empty slot on the unit, and it stays
    there. Preview also plays it in NAM 1."). The old single button (Send
    it and play it in NAM 1) and Check the file only are gone. NEVER A
    SENTENCE THAT SAYS A PREVIEW IS NOT KEPT (a test scans what the view
    shows and reads aloud for the usual ways of saying it).
  - *What the app has put on the unit is remembered for as long as the app
    runs* (`placed`, outside the component, by TONE3000's capture id): the
    line says "On the unit · slot 030", has Play it in NAM 1 / NAM 2 under
    it, and has no Preview or Get, on this view and after Back and the
    same tone again. A second copy would take a second slot, which
    nothing in the app can give back. "On the unit" only where the unit
    said the slot holds it; a send it took and said nothing of is "Sent
    to slot 030" until a NAM block pointed at it names what is there. It
    is forgotten only when the unit names the slot <EMPTY> (and when the
    app is closed: the unit is not asked what it holds when a tone opens).
  - *"✓ Playing in NAM 1" (17 November 2026, his account only, as the
    whole page is; on the Developer page only since later that day, when a
    held block's page lost its Play button: below).* A tap on Play it in
    NAM 1 when NAM 1 already played
    that capture looked as if it did nothing. Now, where the unit itself
    has said on this page that a block is on a capture's slot (by Preview,
    Get and play, or Play it in), that block's button under it says "✓
    Playing in NAM 1"; a tap still asks the unit, and the line then says
    "Asked the unit again: NAM 1 is playing “…”. Save the preset to keep
    it there." The tick goes the moment it cannot be vouched for: another
    preset or scene, the same preset loaded again where the app hears of
    it as a reload (the rig's `bufferRev`: the preset tapped again in the
    app, or, through a computer, a Revert or a select from another
    editor), the link down, a pick in that block that failed or named an
    empty slot, another capture played in that block, the page left. The
    tick is what the unit said after this page's own last pick, on this
    visit, and a change made to the block at the unit or in another editor
    is not seen until the preset or scene moves or the button is tapped.
    LEFT, found by the second read: over Bluetooth, the same preset loaded
    again AT THE UNIT (its own footswitch) reaches the phone as a Program
    Change for the number it is already on, which the rig does not count
    as a reload there (rig.js followPresetNews: `reloaded` only where the
    computer keeps a copy), so the tick stays over a pick the unit has
    thrown away, until a tap asks again. Counting that Program Change as a
    reload would change what every Bluetooth player's Edit does when an
    adapter sends the app's own preset change back, so it was not done for
    a tick; it is the same question as whether Edit's knobs should be read
    again there, and wants a log first. The rule and its words are
    lib/namPlaying, run whole by test/nam-playing.mjs. Not seen on a unit
    yet.
  - *Two readers and a skeptic each went through it before it went out.*
    What they found, each fixed with a test seen to fail without the fix
    (15): Back and the same tone again offered both buttons on a capture
    already sent; a tone picked on TONE3000's page while a capture's FILE
    was still coming opened over it, and the capture then went to the
    unit, and into NAM 1, with no line on the screen (the "a send is
    going" mark went up after the fetch; it goes up before it now); "On
    the unit" over a slot the unit had not named; a Play under one capture
    took away another's Send it again (a stopped send is kept by capture
    now); a file that read as A2 and that the packer refuses kept its
    buttons under two lines that contradicted each other; nothing on the
    view said a preview stays in its slot.
  - *FROM A HELD NAM BLOCK, ON PLAY (1.90.67, OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then)).* "I want
    it in the app in a few places. One is if they hold a nam block it pulls
    up the quick edit screen on top of it have it say tone 3000 where they
    can click on it and browse tones preview them and then download them
    directly and then it'll take them back to that screen so it's very
    streamlined." (14 November 2026, with a picture of NAM 2's quick edit.
    The second is the capture list in Edit, below; any other is his to
    name.) This is also where
    TONE3000 wants an app's way in: "associated with adding a tone to a
    signal block".
    - *What it is.* Hold NAM 1 or NAM 2 on Play: over the knobs, a button,
      TONE3000 ("Browse captures, preview them, and get one for NAM 2"). A
      tap puts TONE3000's list in the knobs' place IN THE SAME POP-UP (its
      title and its way out stay; the channels at its foot are put away
      while the list is up), with "‹ Back to NAM 2’s knobs" over it.
      **Preview** puts the capture on the unit and plays it in THAT block,
      and the page stays. **Get** does the same and gives the pop-up back
      to the knobs, with what the block said it is playing over them. A
      capture already on the unit keeps the same two buttons (below). The
      page is the Developer page's own (components/Tone3000Test with
      `block`, `held`, `onDone`); what each button says it does is
      lib/tone3000Words, for the place it is in.
    - *THE SAME TWO BUTTONS ON EVERY CAPTURE, AND A BLOCK THAT IS OFF IS
      SWITCHED ON (17 November 2026).* "On this screen, what's the
      difference between get it and use it and go back? Little confusing.
      If I click each of those, would it do the same thing? Also ... if
      the NAM block is off when you hold it to browse tone 3000, does it
      turn it on so you can listen to it, or does it leave it off? need to
      make sure that it turns it on automatically to listen" (with a
      picture of NAM 2's page: one capture with Preview and Get, and one
      already on the unit with "✓ Playing in NAM 2" and "Use it and go
      back" under its card). They did the same thing: a capture already on
      the unit had traded its two buttons for two of another name. So from
      a held block, and from the capture list in Edit, EVERY capture has
      Preview and Get: one already on the unit is played where it is
      (Preview), or played and the page handed back (Get), with nothing
      sent again, and the button tapped says "Changing…" while the pick is
      out. "Use it and go back" and its words are gone. The Developer page
      is as it was (there Get leaves what is playing alone, so a capture on
      the unit has a Play button for each NAM block). AND THE BLOCK IS
      SWITCHED ON: a pick only chooses the capture, so a preview in a block
      that was off made no sound while the line said "is playing". Now,
      once the unit has NAMED a capture in the block, a block the chain on
      screen shows as off is switched on, from every button of the page
      that plays one, the Developer page's too (lib/namPlaying
      `switchOnToHear`; lib/namOnHere sends it, by the rig's own switch,
      the one Edit's block page uses, read by rig `blockIsOff`). The line
      then says "NAM 2 was off, so it is switched on now, and it is playing
      …"; where the switch did not land it says the app couldn't switch it
      on and to switch it on if nothing is heard (claiming nothing of the
      block's state: an answer that was lost may have landed), as a note
      under the card and never as "is playing". ONLY THEN: nothing is sent
      for a block that is on, for one the chain on screen does not hold,
      after a pick that failed or named an empty slot, or once the preset
      or the scene has moved since the TAP; and it is on only, for the
      scene the unit is on (lib/namOnHere cannot switch a block off; a test
      holds it). The card now reaches a unit by the captures' three calls
      and that one switch.
      THREE READERS AND A SKEPTIC EACH WENT THROUGH IT FIRST, and four
      things were fixed, each with a test seen to fail without it: (1) a
      capture that is SENT first (half a minute over Bluetooth) was held
      to where the unit was when the block was pointed, not when the
      button was tapped, so a scene stepped to during the send had the
      block switched on in it; the moment is taken at the tap now
      (`tappedAt`), and a block that is off where the unit has moved to is
      LEFT off and said so ("… the app left it off, because the scene, the
      preset or the connection changed after your tap"); (2) the Developer
      page ticked "✓ Playing in NAM 1" over a block that had stayed off
      (not ticked now: `saysPlaying`, heardPick's `off`); (3) right after
      a scene change whose status read missed, the on and off on screen is
      the last scene's for about 0.6 s, and was answered as this scene's
      (rig `blockIsOff` answers nothing while that read is owed); (4) the
      check on what the card can reach skipped files with a hyphen in
      their name. Left as it is, and known: where both tries at a scene's
      status read miss, the last scene's on and off stays on screen until
      the next read, here as on Play's own tiles.
      NOT SEEN ON A UNIT: his next preview into a block that is off is the
      check, and its log line is "NAM 2 was off: switched on, so the
      capture is heard". Not covered: a block switched off at the unit's
      own front panel since the app last read it still reads as on here,
      as its tile on Play does.
    - *Get goes back only when the block has NAMED what it is playing.* A
      slot the unit calls empty, a pick it refused and one that never came
      back leave the page up with the reason on it.
    - *Where.* lib/tone3000Quick: a block filed as NAM whose effect id is
      one of the capture tools' two, in the pop-up that has the knobs. The
      pop-up with the channels alone is word for word what it was, and so
      is every other account's: the switch is
      `TONE3000_QUICK_FOR_EVERYONE` in features.js, true since 2.0.1 (false until 17 November 2026)
      (lib/useTone3000Quick). Play's own file holds the door's three names
      (components/Tone3000Quick) and nothing else of TONE3000's; a test
      holds that.
    - *ON THE CAPTURE LIST IN EDIT TOO (1.90.68).* "Also want it on the
      capture screen when I can they see the ones they've already
      downloaded but then they can also click tone 3000 from that and it
      pulls up and they can browse preview and do it that way as well"
      (the same day, with a picture of the Capture sheet). Over the
      captures on the unit, the same TONE3000 button; a tap puts the same
      page in the list's place IN THAT SHEET, with "‹ Back to the captures
      on the unit" over it. Preview and Get play in the block the picker
      is drawn for; Get then gives the sheet back to the list, with what
      the block is playing over it. When the list comes back it is read
      again if a capture was sent, and Edit reads the block again
      (components/CapturePicker `onChanged`, Edit `captureChanged`): the
      page points the block by its own pick, not Edit's, so the Capture
      button would otherwise still name the old one. The picker itself
      still writes nothing to the unit, and Edit's file holds nothing of
      TONE3000's. Same gate: his account, `TONE3000_QUICK_FOR_EVERYONE`,
      and it is inside the capture picker, which is his account's too.
      Two readers and a skeptic each went through it first. Fixed, each
      with a test seen to fail without it (31): Edit's read after the
      page was dropped if another was still out, and went by what was so
      when Get was tapped, half a minute before (lib/captureReread, which
      a test runs whole: one more read after the one out, and everything
      asked for when it runs); a read that failed left the button on the
      old capture and no Save offered, after the page had said to save
      (the page says which slot the unit named, `onPointed`, and that is
      believed where the read says nothing); a pick still out when the
      sheet was closed tells Edit when it lands; the tone's Back says
      "Back to the tones", since "the list" is also what the captures on
      the unit are; and the TONE3000 button's words are in the live
      colour, in both places, because in plain ink over the captures it
      read as one more capture.
      And the fixes were read too, which found two more: an earlier slot
      stayed vouched for after a later pick answered <EMPTY> or failed
      (the page says the empty slot, and says none after a failure), and
      a pick of Edit's own with its read still out let the outside read
      run over it (the outside one stands back and reads once the pick
      is over, `after()`).
    - *Two readers and a skeptic each went through it first.* Fixed, each
      with a test seen to fail without it (18): a send that landed after
      the page had gone (the pop-up closed, a preset changed on the unit)
      was forgotten, so the capture was offered again and took a second
      slot (it is written down before anything asks whether the page is
      still up); the way back to the knobs waits while a capture is going;
      Get said it always goes back (it says "once NAM 2 is playing it"
      now); the wrong button said Sending; two Backs one over the other
      (the tone's says "Back to the list" there); Sign out is not drawn in
      the pop-up; and the sheet's two pages each start at their own top
      (Sheet `scrollKey`).
    - RUN ON HIS PHONE, 16 November 2026 (his log, through the Pi): hold
      NAM 1, TONE3000, a tone picked, Preview, then Back to NAM 1's knobs
      and the same again with another tone. The list inside the pop-up's
      sheet (a sheet in a sheet) worked; its search box was not seen used
      (the log has the pick, not how it was found). NOT SEEN YET:
      TONE3000's own page coming up over that sheet, and a half-minute
      send over Bluetooth with the pop-up open (both of his went through
      the Pi, about 2.3 s a try, two tries each).
      OPENING IT TO CUSTOMERS IS A STORE VERSION (new for them, the capture
      tools answer his account alone on the wire, and TONE3000 signs the
      screen off first), never the switch alone. IT OPENED WITH 2.0.0 (17
      November 2026, in 2.0.1): the wire's gate opened with it
      (`capturesOverBluetooth`), and what a customer needed besides is in
      *Everything that was his account's is open*, above.
  - *A PREVIEW THAT DOES NOT FILL A SLOT IS NOT BUILT, AND CANNOT BE FROM
    WHAT IS KNOWN.* Ten previews are ten slots. Reusing one slot means
    writing over a capture or clearing one, and the only upload ever
    recorded went into an EMPTY slot: what Axe-Edit sends to replace or
    remove a capture is not known, and a byte Axe-Edit has not been seen
    to send is not sent (the name's check byte was that lesson). A MIDI
    Monitor recording of Axe-Edit III removing one capture, and of it
    loading one over a slot in use, is what would settle it. And no send
    from the app has been KEPT by his unit yet at all (above): that comes
    first.
  - *TONE3000 IS ASKED ONLY WHEN THE LIST OPENS, ON SEARCH, ON A CHIP AND
    FOR MORE.* Never on a keystroke or a clock: its search is "heavily
    rate-limited by default". A test fails on a clock in either file and
    on a second `onChangeText`. Always `format=nam` and `architecture=2`
    (25 to a page, the most it gives), so only tones the AX3's NAM block
    plays are listed. A chip asks with the words in the box, as Search
    does and as his HeadRush tab's chips do. An answer to anything but the
    newest question is thrown away. The list lives while the page is up,
    so Back from a tone asks nothing; nothing is written down.
  - *ITS SEARCH IS OPEN TO HIS KEY, AND THE LIST HAS RUN ON HIS PHONE.*
    "The search features work great in the app, so that API is working"
    (14 November 2026). What follows is for a key it is NOT open to, which
    is no longer his case. If TONE3000 answers
    403 the page shows its own short trending list for Trending and its
    newest for Newest (ten at most, which every key may ask for, cut down
    here to what the NAM block plays, so the note gives no number), says
    "TONE3000 hasn’t opened its search to this app yet", and does not ask
    search again while it is up. If he sees that sentence, the key's
    agreement is what to raise with TONE3000; nothing in the app is wrong.
  - *Before a sign-in* the page is TONE3000's own "partnership splash" (its
    Design Requirements' words, with the app's name in and the impulse
    responses out) and Continue, which opens TONE3000's SIGN-IN ALONE
    (`start({ pick: false })`: its "prompt omitted: standard authorization
    only") and comes straight back to the list. Their requirements say the
    sign-in is "via the TONE3000 Select flow" and also that "a tone list
    view is the first view they should see" after it; the pick-a-tone page
    would put their catalog first, so the plain sign-in was chosen. NOT
    TRIED ON A PHONE: if Continue does not come back signed in, Browse
    TONE3000 (the pick-a-tone page, which his phone has run) signs in too.
  - *NO WEB PAGE OF TONE3000'S TO BROWSE ON, since 1.90.70.* "I don't want
    it to access their web browser directly through our app. I wanna use
    the API." (14 November 2026.) Browse TONE3000 (their pick-a-tone page)
    and "Open TONE3000 in the browser instead" are not drawn on any
    signed-in view, and no sentence names them (`T3K_CATALOG_PAGE` in
    lib/tone3000Words, false). Their written rule asks for "a clear,
    persistent path to browse the full TONE3000 catalog via the Select
    flow"; if they hold him to it at sign-off, that one word brings the
    button and its sentences back. THE SIGN-IN IS STILL TONE3000'S OWN
    PAGE (an email, then a code), once: their API has no other way to sign
    somebody in (authorization code and refresh, nothing else, in all six
    of their examples). In the browser on every copy out today; inside the
    app, in a sheet, from the build that carries the web view. The app has
    no player, so a capture is heard by sending it to the unit.
  - *WHOSE NAME IS ON THE PAGE.* "@justinnewbold" beside TONE3000 is the
    TONE3000 account signed in on that device, his own on his phone. A
    customer signs in to theirs and sees theirs. Nothing on his account
    needs changing for it.
  - *A sign-in TONE3000 no longer takes* (401, to any request the page
    makes: the list, whose sign-in it is, a tone, its captures, a
    capture's file) puts the page back on its sign-in view with "Your
    TONE3000 sign-in has run out", in place of a list that can only fail.
  - *A RETURN OF TONE3000'S IS TAKEN UP ONCE FOR AS LONG AS THE APP RUNS*
    (`taken`, outside the component). The phone hands the link that
    started the app back every time it is asked, and the page asks at
    each drawing; finishing an old return throws away the sign-in under
    way. And a tone picked on TONE3000's page while a capture is going to
    the unit is not opened over it.
  - *NOT YET, and wanted before TONE3000 signs off anything a customer
    sees* (their Design Requirements, tone3000.com/api): their Favorites,
    Created and Downloaded tabs; their logo in place of their name in type
    (they give the files); the way in from Edit's NAM block, beside the
    capture picker (the one from Play's hold pop-up is built, above, his
    account); the tone's picture and TONE3000's mark on the NAM block that
    plays a capture sent from it; and the splash's wording, and the plain
    sign-in in place of the pick-a-tone page, agreed with them.
  - IT HAS RUN ON HIS PHONE AGAINST TONE3000 (14 November 2026, 1.90.66
    and 1.90.67, his picture of a tone's view and his log): the sign-in,
    the search, a tone's captures, and sends to his unit through the
    Raspberry Pi.
  - Four readers and a skeptic each went through a frozen copy before it
    went out, and found sixteen things, none of them in what is sent to a
    unit: a More button left up after TONE3000 refused a further page,
    which then asked nothing for ever; Continue greyed for good when the
    sign-in ran out during a tone's fetch; the old return above; whose
    sign-in it is going stale; "its own top ten" over the ten NEWEST or
    over nothing; "has everything" of a page opened for the NAM block's
    captures alone; "Tap Browse TONE3000 again" on a view that has no such
    button. Each has a test that was run with its fix taken out and seen
    to fail (22 of them). WORDS THAT NAME A BUTTON ARE CHECKED AGAINST
    EVERY VIEW THEY CAN APPEAR ON.
- **What was built first (1.90.55): Developer → Testing → TONE3000, now
  Developer → TONE3000.** Browse
  opens TONE3000's page in the device's browser (sign in, search, audition
  on its own players, pick), TONE3000 sends the device back by the app's
  link, and the card shows the tone, its creator and licence and its A2
  captures; a capture can be fetched and counted (lib/nam-file.js). No new
  package and no build: SHA-256 is written out (lib/sha256.js), the pass is
  in the app's ordinary storage (secure storage is native), and the
  one-time word uses the engine's secure random numbers where it has them.
  On a page only his account has, so it has no switch yet; it gets one in
  lib/features when it moves to where a player meets it.
- **INSIDE THE APP: WRITTEN, WAITING FOR A BUILD (1.90.64, 14 November
  2026).** "Have you built out the built-in tone 3000 into our app so you
  don't have to go to Safari?" It had not been, and a web view is native.
  So it is in two halves, and the half that is code is already merged:
  - *The patch*, docs/pending/tone3000-in-app.patch: react-native-webview
    13.16.1, expo-secure-store ~57.0.4 and expo-crypto ~57.0.4. Three
    packages and nothing else: nothing in app.json, nothing of the app's
    own. It moves the android and ios lines, so it is a build pair he has
    to say yes to.
  - *THE SECURE STORAGE'S PLUGIN IS NEVER LISTED IN app.json.* The first
    cut listed it (with its Face ID sentence switched off) and called its
    Android half good practice. Its Android half is two backup rule files
    that name the app's settings file to include, and once a rule names
    something Android backs up ONLY that: the app's own sign-in, setlists
    and settings, which are in a database, would have stopped going to a
    customer's new phone, for every Android customer, from a patch meant
    for one Developer card. A reviewer read the two files; a build would
    have shipped it. So: A PACKAGE'S PLUGIN IS READ BEFORE IT IS LISTED,
    down to the files it puts in the app, and what it does to an app that
    listed nothing before is asked for the whole app, not for the
    feature. The package works without its plugin. A test fails on the
    plugin and on any backup rule in app.json.
  - *The code*, in the tree and doing nothing new on any copy out today:
    lib/tone3000Parts asks for each package with `require` inside a `try`
    of its own and gives `null` for one that is not there (Expo's bundler
    lets a missing package through when it is asked for that way; a plain
    `import` of a package that is not installed stops the app bundling,
    and a test fails on one). lib/tone3000Here uses each where it came:
    the page inside the app (components/Tone3000Page, whose rules are
    lib/tone3000Page), the pass in the secure storage on that phone only,
    moved there from the ordinary storage the first time it is read so
    the build signs nobody out (lib/tone3000Keep `movingStore`), and the
    one-time word from the phone's secure random numbers (`sureRandom`).
    Where a piece did not come, exactly what it did before: the browser,
    the ordinary storage, `randomBytes`.
  - *The browser stays one tap away*: "Open TONE3000 in the browser
    instead", under Browse, only on a copy that has the page. A sign-in
    that will not run inside a web view (Google's does not) then needs no
    update. And the app's own link is still listened for on every copy.
  - *The app never reaches into TONE3000's page*: no code put into it,
    nothing read out of it, no name given to it (a test holds the web
    view to that). Only the address it is sent back to is read.
  - NOT SEEN ON A PHONE: nothing of this has run on one. The two free
    builds (android-minified.yml on the pull request, duo.yml by hand)
    show the pieces compile and the app starts with them in, not the
    page. docs/pending/README.md has what only a real phone can show.
- **What a capture is, measured** (the open NAM engine's own A2 example):
  666 KB of text holding 14,017 numbers, 1,871 in the lite network and
  12,146 in the full one, about 56 KB at four bytes a number and about 64
  KB as MIDI. So through a computer or a USB cable it is a second or two,
  and over a Bluetooth adapter on the MIDI jacks (3,125 bytes a second)
  about half a minute. An estimate until the packing is known: he was
  first told Bluetooth could not carry one, which was wrong.
- **HOW AXE-EDIT PUTS A CAPTURE ON THE UNIT IS KNOWN, from his recording
  (13 November 2026; docs/nam-install.md has all of it).** MIDI Monitor on
  his Mac while Axe-Edit III loaded one TONE3000 capture into slot 29,
  read the list back, pointed NAM 1 at it and saved. A capture on the unit
  is one record of 16,384 words: seven 32-byte lines of text (name, maker,
  gear make, model, gear kind, tone kind, a spare), thirty-two bytes
  Axe-Edit fills and Fractal's own captures leave at nought, four numbers
  (loudness, gain, two levels), then the file's 14,017 numbers as floats,
  lite network first. It goes as function 0x54 (slot and size), 128 of
  0x55 (128 words each) and 0x56 (every word XORed), the unit answering
  each; 0.4 seconds on USB, about 83 KB, so about 27 seconds over a
  Bluetooth adapter. The 257 slot names are read with function 0x01,
  08 01, and a NAM block is pointed at a slot by an ordinary typed write
  of its setting 0. mobile/src/lib/nam-install.js builds and reads all of
  it, and rebuilt the recorded upload byte for byte.
  - *THE PACKING IS PROVEN* (`NAM_PACKING_PROVEN`, 13 November 2026). He
    sent the three .nam files he had for that tone ("theses are the files i
    could find"); the one loaded is "Orange Amp: Flat EQ, Gain 6, AKG 414 +
    sm57". All 14,017 numbers are the recording's bit for bit, its loudness
    and gain are the two numbers before them, and the thirty-two bytes are
    the file's own `weights_hash`. `namRecord` packs that file to the
    record Axe-Edit sent, word for word, the name's check byte included
    (below). The files are not in the repository.
  - *TWO CAPTURES KEPT AND THREE DROPPED, AND WHAT TOLD THEM APART (14
    November 2026, through his Raspberry Pi, his log).* THE FIRST CAPTURES
    SENT FROM THE APP THAT HIS UNIT KEPT: "Jcm800" (slot 034, a short name,
    as it was) and "MES DRECF RD Gain2 BAL O808 CAB" (slot 035), each
    picked in Edit afterwards and saved in a preset. DROPPED, every
    message "taken": "FNDR BFSR VB Edge WRM2 CAB FREE" (three times, two
    slots), "CL Gain 1 Bright" and "CL Gain 3" (each also with its name
    filled out). The 32nd byte of the name, which the app filled with the
    name XORed, was 0x7C and 0x78 in the two kept and 0x02, 0x1D, 0x3D
    and 0x1D in the dropped; Axe-Edit's own was 0x60. EVERY BYTE KEPT HAS
    0x60'S TWO BITS SET AND NONE DROPPED HAS. So the likelier reading is
    that the byte is no check of the name and Axe-Edit sends 0x60 every
    time (its one recorded name happens to XOR to 0x60, which is how the
    XOR was believed). SETTLED AND DONE, 16 NOVEMBER 2026 (his log):
    "FNDR BFSR VB Edge WRM2 CAB FREE" (XORs to 0x02) was dropped every
    time it went with its name XORed, four more times through the Pi on a
    computer app that put the XOR in, and KEPT the first time it went with
    0x60 (over Bluetooth, slot 038); "EVH 5150III 100S stealth green" was
    kept with 0x60 (slot 037). 0X60 IS THE ONLY BYTE, AT BOTH ENDS, since
    1.90.88: `namRecord` packs nothing else (no `check` any more; the name
    XORed is worked out only for the log's "XORs to"), and the computer
    (ForgeFX acdd38d) puts 0x60, never the XOR, into a record that came
    with a nought.
    - *A capture the unit takes and does not keep is sent once more*
      (lib/captureSend `CAPTURE_WAYS`, run whole by a test): 0x60 with the
      file's hash, then 0x60 with no hash. From 1.90.70 to 1.90.87 the
      name XORed was tried too; those ways are gone. A way that would send
      the same record twice is left out (a file with no hash has one), the
      way the unit last kept one by goes first for the next capture
      (`keptWay`), and the filling out of short names is gone (one was
      kept as it was).
    - *The log is written to settle it in one session*: the file's own
      notes once (its texts, loudness, gain, levels, whether it has a
      hash), then for each try the byte that went, with or without the
      hash, how long the unit took over the closing message, and what the
      slot read as. READ THOSE LINES FIRST when he sends a log.
    - *The computer no longer writes its own byte in* (ForgeFX 64c44a7,
      the computer release that carries it): it sent the name XORed
      whatever the phone packed, so through the Pi the phone could not
      try 0x60. It sends what it is given and answers `nameByte` and
      `closing`. Through an older computer app the answer has neither,
      the phone knows the XOR went (the unit drops most of those) and its
      log says to update the computer app. HIS PI HAS TO TAKE THAT UPDATE
      before a send through it carries 0x60.
    - *SEEN AGAIN, 16 November 2026, and now said on the screen.* Two
      Previews from the held NAM block went through "raspberry pi 5" on
      computer app 1.90.63 and were dropped, name bytes 0x02 ("FNDR BFSR
      VB Edge WRM2 CAB FREE") and 0x17 ("MRSH JC800 Hi Lead2 BAL2 CAB"):
      two more for "every byte dropped lacks 0x60's two bits". The card
      said only "… so it did not keep it. The app's log has what the unit
      answered each time." Since 1.91.8 (lib/captureComputer, run whole
      by test/capture-computer.mjs, which drives the card itself): THROUGH
      A COMPUTER WHOSE APP SAYS A VERSION OLDER THAN 1.90.70 NOTHING IS
      SENT. 1.90.70 is the computer release that pinned ForgeFX 64c44a7
      (the byte as packed, and `nameByte`); this phone packs 0x60, so from
      it on 0x60 goes. The tone's view says once, up top, "The computer
      app on raspberry pi 5 is version 1.90.63. The Axe-Fx III drops most
      captures sent through one that old. Update the computer app to
      1.90.70 or later, then send it again. Or connect over Bluetooth,
      which sends it from this phone." (the device's own word), and a
      Preview, Get or Send it again sends and fetches nothing and puts
      the same words on that capture's card in place of the one up top.
      Never over Bluetooth, the unit's USB cable or the demo, never on a
      version not said, and playing a capture already on the unit (Play
      it in NAM 1, a held block's Preview and Get on one that is there,
      the capture picker) is not a send.
      Where the version was not said and the answer had no `nameByte`
      (lib/captureSend `old`), a capture not kept says the same reason
      and remedy in place of the log sentence; every other not-kept case
      keeps its words. The log line is as it was. His Pis (both on
      1.90.63) and anybody else's older computer app: update to 1.90.70
      or later; COMPUTER_NEEDED did not move (captures are his account's).
      THE REFUSAL IS FOR EVERY CAPTURE, ON PURPOSE: it also turns away a
      name whose XOR has 0x60's two bits (0x7C and 0x78 were kept through
      such a computer app on 14 November), which by that reading an old
      computer app would have got kept. One rule and the remedy that
      mends all of them, in place of a guess per name.
    - *0x60 was kept every time, so it is the only byte and the XOR ways
      are dropped* (done 16 November 2026, 1.90.88, above).
    - *Two readers and a skeptic each went through it before it went
      out.* Fixed, each with a test seen to fail without it (33 in all):
      through an older computer app the same record went twice when the
      way tried first was the name XORed (any answer with no byte in it
      is an older computer app, whichever way went); a later try was sent
      "over what is there", which would have written over a capture the
      unit had filed late; a send the unit took and said nothing of was
      drawn as a green tick with its own sentence hidden (the card is
      green and ticked only where the unit named the slot, and the phone
      taps only then); and a search that is not open ended in a sentence
      with nowhere to go.
  - *ON THE UNIT IS A GREEN CARD, since 1.90.70.* "Need better
    confirmation that a tone was sent. It doesn't do much after a tone
    does send successfully." A capture on the unit has a card under its
    name (components/SentCard): a tick and "On your Axe-Fx III" in the
    green that means done, the slot and the capture's name, and what the
    block says it is playing; the phone taps once. The same card is over
    the knobs, or the captures on the unit, when a Get hands them back.
    "On" only where the unit named the slot; else "Sent to".
  - *AND FROM THE TAP ON, since 1.90.71.* "This is the screen that shows
    up after hitting send.." (the same day, with a picture of a tone's
    view at 1.90.66 that had nothing on it to say a tap had been taken).
    Under a capture's name there is now always a card: "Getting it from
    TONE3000…", then "Sending to your Axe-Fx III…" with how far it has
    got, then the green one, or "Not on your Axe-Fx III" in amber with
    the reason. Which, for every state, is lib/captureLine, run whole by
    a test; the page draws what it answers. A file that could not be
    fetched is said under the capture that was tapped (it was a note at
    the top of the page, out of sight) and is logged, and a tap on
    Preview or Get is in the log like every other button (it left no
    line, so his log could not say whether one had been made).
    AND WHAT AN INDEPENDENT READ FOUND before it went out, both fixed:
    a fetch tried again showed the LAST try's failure under "Getting it
    from TONE3000…" (the line comes down as the fetch starts); and "a
    capture is still going, tap again when it has finished" was drawn as
    the amber "Not on your Axe-Fx III" card (it is a plain line now,
    `wait`). Behind that one was a tap that did NOTHING: a send goes on
    after its page is left, and the page opened after it had taken what
    was on the unit once, as it was drawn, so a capture that landed a
    moment later still showed Preview and Get, and a tap on either
    returned without a word. What is on the unit lives in
    lib/capturePlaced now, run by a test, and every drawing of the page
    hears of a capture as it lands. A SECOND READ, OF THOSE FIXES, found
    two more, fixed too: the "still going" line came down only when the
    other send LANDED, so one that failed left it up for good (whoever
    does the work now says when it is over, kept or not: `settled`, and
    the line comes down only once nothing is going); and "In slot 035."
    was said under a card that already read "Slot 035" (a Play tapped on
    a capture with no send of its own has no line now). A THIRD, of
    those: a send that had been nothing but the "still going" line was
    kept as an empty shell once it cleared, still "the one in hand",
    which hid why an earlier send of that capture had stopped (it is let
    go of now: `waitOver` in lib/captureLine, run by the test). AND THE SMALL
    RUNNER USED FOR MUTATION CHECKS HAD BEEN SKIPPING A GROUP OF TESTS:
    test/tone3000-browse.mjs has two exported groups (`run` and
    `runPreviewAndGet`) and the runner called only `run`, so seven broken
    versions went "uncaught" by pins that were never run. A runner calls
    every exported run* of a file. The lesson above again, one level up:
    the thing that proves a guard fails has to be seen to run the guard.
  - *THE FIRST SEND WAS TAKEN AND NOT KEPT, AND THE NAME HAS A CHECK BYTE
    (14 November 2026).* His first send from the card, over Bluetooth: all
    130 messages answered "taken", and then "NAM 1 is playing “<EMPTY>”
    now". The app's record differed from Axe-Edit's by ONE byte, the name's
    32nd: Axe-Edit sent 0x60, the unit's list answers a NUL there, and the
    first build took that for the unit's own ending and sent a NUL. 0x60 is
    the name's other 31 bytes XORed together, so the name field XORs to
    nought (`namCheck`); `namRecord` sends it since 1.90.60. LIKELY, NOT
    PROVEN: it is the best reading of the bytes, and it stays "likely"
    until a send from the app is kept by his unit. (It was not: the byte
    is 0x60 for every name, settled 16 November 2026, above.) The lesson either way:
    A BYTE AXE-EDIT SENDS IS SENT, even one the unit seems to throw away;
    "the unit overwrote it" was a guess from one sample.
  - *The card after that send*: "this whole screen is confusing to me. What
    am I supposed to be doing?" It now says its steps in order, each
    capture has ONE button (Send it and play it in NAM 1: fetch, send,
    point NAM 1 at it), what became of the send and what the block said
    keep a line each, and a slot that still reads <EMPTY> after a send is
    said as "took the capture and ... did not keep it" with no Play button
    (the wire's log says the same, with the check byte it sent). What he
    hears on TONE3000's page is TONE3000's own demo, never his rig: the
    card says so.
  - *I cannot read his phone's log from here* (the read-only door for
    reports still waits on his key). He pastes a log when one is needed;
    the [tone3000] lines and "a capture went to slot" say what the unit
    answered.
  - *THE SENDER IS BUILT (1.90.58), HIS ACCOUNT ONLY: Developer → Testing →
    TONE3000.* A fetched capture has Send to the Axe-Fx III: the phone
    reads the unit's slots from the first up to the first that says
    <EMPTY>, sends Axe-Edit's own sequence into it (the slot read, "a
    transfer is under way", 130 messages each sent when the one before is
    answered, "it is over", the slot read back) with a count as it goes,
    and then offers Play it in NAM 1 / NAM 2 (the typed write of setting
    0). Over Bluetooth or the unit's USB cable into the device, on an
    Axe-Fx III only (bleWire `namEmptySlot`, `namInstall`, `namPick`;
    lib/device `namEmptySlotHere` and the two beside it). A slot in use is
    never written, except the one a stopped send of the card's own left
    half-filled. While it goes the watch asks nothing and any other write
    is refused. Every frame of these shapes is held at the way out
    (`namShaped`, `namAllowed`). The switch is the wire's `captures`
    option (lib/bluetooth: his account). His first send (above) was taken
    and not kept; his first pick was answered, with the slot it asked for.
    Nothing is saved on the unit by it: the preset is saved the usual way.
  - *WHILE A CAPTURE GOES, NOTHING ELSE LEAVES THE PHONE* (1.90.60, bleWire
    `pump`). Axe-Edit sent nothing between "a transfer is under way" and
    the unit's answer to the last message; the first build let reads
    through (the rig's half-minute "which preset are you on?" lands inside
    a half-minute upload nine times in ten). A read asked meanwhile waits
    and goes after; anything that would change the unit is refused up
    front (`request`), since a route that reads before it writes would
    otherwise write half a minute late. The hold runs from the slot's own
    first read to the slot read back after "it is over" (1.90.61), and the
    rests are Axe-Edit's (`NAM_REST`: 30 ms before the opening message,
    150 before "it is over", 350 of quiet before the slot is read back,
    each held by the clock in a test); a slot that reads <EMPTY> is read
    once more before it is called not kept. THE COMPUTER HOLDS THEM TOO,
    from the release that carries ForgeFX 14e2c4f (1.90.61): the whole send
    is one turn on its queue (`Transport.exclusive`), with the same rests
    and second look, and it puts the name's check byte into a record that
    came without it. A computer app from before that lets other requests
    in between a capture's messages: update the computer (or the Pi)
    before a send through it is judged.
  - *The log says how long the unit took over the closing message* (both
    senders, 1.90.61). In the recording: under 3 ms on average for every
    message before it, 272 ms for the last, most likely the unit filing
    the capture. A closing message answered as fast as the rest, and a
    slot that reads <EMPTY>, says the unit judged the record and dropped
    it; a slow one that still reads <EMPTY> says the trouble is later.
  - *A SHORT NAME IS SENT AS IT IS, THEN FILLED OUT IF THE UNIT DROPS IT*
    (1.90.61, the card and `namRecord`'s `fill`). The check byte is proven
    only for a name that fills all 31 places; for a shorter one its place
    is a guess. A short-named capture taken and not kept is sent once more
    into the same slot with its name filled out to 31 places with spaces
    (the proven shape), and names are read back without the spaces. The
    log says which was kept ("KEPT WITH THE NAME FILLED OUT, not as it
    was"). Kept as it is: the fill is never used. Only the filled one
    kept: fill every name until the short rule is understood. Neither
    kept: the check byte was not the reason.
  - *The send and its second try are lib/captureSend's, not the card's*
    (1.90.62), so a test runs every path of them against the stand-in
    unit. They went out inside the card, read only as text, and an
    independent read the same day found three things, fixed there: A UNIT
    SLOW TO FILE (the slot reads <EMPTY> at both looks, then holds it) had
    its second try refused "already holds", which the card said as a
    failure with no Play button, and the next tap sent a second copy; a
    second try refused because the slot holds THIS capture is the first
    send kept (`heldAlready`, "KEPT AS IT WAS" in the log). A second try
    that stopped part-way was sent again short name first; the failure
    now says what was going (`err.filled`) and "Send it again" sends
    that. And the wire's "(filled out with spaces)" is what the request
    says (`filled`), not the name's last place, where a long name cut at
    a space said it too. WHAT SHIPS UNREAD GETS READ: the reviewers'
    copy was frozen before these went in.
  - *Axe-Edit sends no "store it" message* (checked 14 November 2026,
    docs/nam-install.md): the 30 messages it sent between the unit's last
    answer and "it is over" are its own screen refreshing, the same reads
    it sent thousands of times before the upload. Not a missing step.
  - *One send at a time, whoever draws the card* (`atWork` in the card):
    a send goes on after the card is left, and the computer refuses no
    second one. A capture is named by the file's own word where any of it
    survives as plain ASCII, else TONE3000's name, else "Capture <id>",
    and never "<EMPTY>". What the card says a send takes is the record's
    real size (`RECORD_SEND` in lib/nam-file, 83,227 bytes, held to the
    130 messages by a test), not the old estimate.
  - *TONE3000 is waited for only so long* (1.90.61, lib/tone3000
    `exchange`): 30 seconds for an answer, 60 for a capture's file, the
    request and the reading of its body together. Before, a file that
    stopped half-way left the card on "Fetching" for good, and a renewal
    of the sign-in that stalled held every request after it until the app
    was closed. Every request the client makes goes through that one
    place (a test counts them).
  - *The recording is not in the repository* (a creator's capture, and the
    names of Fractal's own). He has it as NAM.mmon. Never ask for his
    Fractal-Bot backup either: it holds Fractal's own captures.
  - *Slots over 127 are not named by an upload yet*: the 0x54 message was
    only seen for slot 29, so which bytes hold a bigger number is a guess.
    His unit had 31 captures (0 to 28 and 256) and Axe-Edit took the first
    empty one.
  - *THROUGH THE COMPUTER OR THE RASPBERRY PI SINCE 1.90.59, the same
    card, HIS ACCOUNT ONLY.* "But this will only work over Bluetooth or
    plugged in directly? Why not over a raspberry pi?" (14 November 2026.)
    The computer app sends Axe-Edit's messages itself from the release that
    carries ForgeFX 4e6f05b (server/src/namCaptures.ts, three routes:
    GET /nam/empty, POST /nam/slots/<n>, POST /nam/blocks/<id>/slot). The
    device packs the record (the one packer) and hands it over in one
    message (lib/nam-travel), so there is no count as it goes; on USB the
    unit takes a capture in about a second. THE COMPUTER NEVER REPLACES: it
    writes a slot only when it reads <EMPTY>, which is why a device may ask
    for these through the relay (shared/relay-rules `hostAllows`, in step
    with ForgeFX `remoteAllowed`). lib/device sends by whichever way the
    device is connected (`captureAsks`); only the Developer card calls it
    (a test holds that), which is what keeps it his. An older computer app
    is answered "Update the computer app to send a capture through it.";
    COMPUTER_NEEDED did not move. namCaptures.ts and nam-install.js ARE
    CHANGED TOGETHER. NOTHING HAS BEEN SENT TO A REAL UNIT THROUGH THE
    COMPUTER: his Raspberry Pi is the first check.
- **The capture picker in Edit: built 14 November 2026 (1.90.63), OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then).** On a NAM block, first, over the knobs: a button, Capture,
  with the slot's number as the unit and Axe-Edit count it and the
  capture's name ("029 Orange Amp…"). A tap opens the captures on the unit
  with a box to find one; a pick points the block's channel at it and the
  block is read again, and what that read says is what the button shows
  (mobile/src/components/CapturePicker.js, lib/captureList.js for the
  list's rules, lib/captureListHere.js for the device's, screens/Edit
  `pickCapture`). Nothing is saved by a pick; the preset is saved the
  usual way.
  - *The switch* is `NAM_PICKER_FOR_EVERYONE` in features.js, true since 2.0.1 (false until 17 November 2026)
    (lib/useCapturePicker). OPENING IT IS MORE THAN THE SWITCH: the list
    and the pick go through the captures' routes, which the wire answers
    only for his account (`captures`, lib/bluetooth), and that same gate
    is the sender's. To open the picker and keep the sender his, the wire
    needs a gate of its own for the list and the pick. Its What's new line
    goes in then. (Both opened together on 17 November 2026, so the one
    gate opened for every account, `capturesOverBluetooth`; nothing keeps
    the sender his but the Developer card it sits on.)
  - *The pick is the captures' own write* (`namPickHere`, the typed write
    of setting 0 the card's Play it in NAM 1 sends), held by their guard.
    The capture has no row in Edit's list and must not get one: Edit's
    write for a list setting would be a second way to send it.
  - *The list is read as Axe-Edit reads it*, one question a slot, IN
    PIECES (`GET /nam/heads/<from>/<count>`, 32 slots at most a request:
    8 a piece on the device's own wire with a moment between two, 32
    through the computer), shown as it comes, and KEPT: in memory, and on
    the device under `fractal.captures`. About half a minute over a
    Bluetooth adapter the first time, a few seconds through a computer,
    and simply there after that. It is read again on Read the list again,
    after a capture is sent from the card (`onCaptureSent`), and when the
    slot a block is on reads as something other than the list has for it
    (that slot is asked by itself, fresh, each time a NAM block is opened,
    so the button never says a name the unit no longer has there).
  - *A slot that says nothing ends the piece* (`stopped`), AND NO SLOT IS
    ASKED UNTIL ITS ANSWER CAN NO LONGER COME. A slot's answer does not say
    which slot it is, so the next question asked, of any slot and by
    anyone (the list, a block's button, the card's search for an empty
    slot, an upload's own looks), would be handed the late one and file a
    name under the wrong slot. Both senders hold it themselves (bleWire
    `namQuietUntil`, two seconds as after a stored name on an AM4; ForgeFX
    `#namQuietUntil`, `NAM_LATE_MS`), and the list waits 2.5 seconds on
    top before any of its own slot questions (`again`). The list's wait is
    taken OUTSIDE its lane, so a pick tapped meanwhile goes straight in
    (it is no slot question), and an upload waits the quiet out BEFORE it
    takes its hold on the line, so a tap is not refused for a capture that
    has not begun. On the computer the wait is taken before a question
    joins the queue, and two lists can be read at once there (two phones,
    a request the relay sent twice), so a slot's answer is believed only
    if no slot went unanswered between its asking and its answer
    (`#namSilences`), and a quiet begun again while a question waits is
    waited out to its end. No wait is ever longer than the quiet itself,
    whatever the clock does.
  - *When the list gives up.* A slot that says nothing is asked once more;
    twice silent, it is left out. A unit that has NEVER answered a slot (a
    firmware older than the NAM block) is said so after two questions, not
    257 (`NO_CAPTURE_LIST`). One that has answered and then stops (its
    MIDI cable pulled, with the adapter still there) is said so when two
    slots running have each said nothing twice (`CAPTURES_STOPPED`, four
    questions). One slot of its own that will not say, with a lost answer
    from the one after it, is not that: the read goes on. "Has answered"
    is of the last ten minutes, not for ever: there is one list for the
    app, and nothing says when another unit is on the line.
  - *A read that fails leaves the list as it was*: nothing is taken out,
    nothing is written down, and the next open reads again. A slot is
    taken out only when the read has ended whole, and not if it has
    answered since (asked by itself, for a block's button). The first
    version asked every slot left twice (some twenty minutes of it), called
    the read whole, and wrote the cut-down list over the good one.
  - *One capture job at a time from the device* (lib/device
    `inCaptureLane`): the list's pieces, a pick and the card's send each
    wait for the one before, since the capture tools refuse a second job.
    Before, a send asked while a piece of the list was out was refused,
    and the list gave up during a send. EXCEPT A PICK DURING A SEND, which
    is refused at once in words (`CAPTURE_BEING_SENT`): a send takes half
    a minute over Bluetooth, and a pick that waited it out would move the
    block long after the tap.
  - *After a pick, the block is read again, and after a pick that FAILED
    too*: its answer may have been lost with the pick taken. A pick the
    unit ANSWERED is believed at once, whatever the read after it does.
    The read is drawn only where it says which capture the block is on:
    THROUGH THE COMPUTER A READ THAT FAILED IS NOT A FAILURE, it comes
    back with every knob at nought and no capture, and drawn it would
    blank the knobs. And where the unit says the slot holds something
    other than the row that was tapped (`captureNotAsListed`), Edit says
    so and the list is read again the next time it is opened.
  - *The button says what is known of its slot* (`captureHead`), an empty
    one ("041 (empty)") and the 257th too; the rows leave those out.
  - ALL OF THE ABOVE FROM "A slot that says nothing" DOWN IS WHAT TWO
    INDEPENDENT READS FOUND before it went out: five readers and a skeptic
    for each on a frozen copy of the first version, then three more on the
    fixes, which had six smaller faults of their own (the quiet taken with
    the lane in hand, so a pick waited it out; a slot left out counted
    toward "the unit has stopped"; the computer's wait only at the queue's
    door; a failed read drawn as noughts), and a third, shorter read of
    those fixes found five small ones more (the quiet has to begin with
    the lane still in hand, since the lane starts its next job before the
    asker hears the answer; a test that did not fail without what it was
    for). test/capture-picker.mjs and test/bluetooth.mjs hold each, and
    every one of the last round's is a test that was run with its fix
    taken out and seen to fail. FIXES GET READ TOO, and a test is not a
    guard until it has been seen to fail.
  - *THE SHEET DRAWS THEM NEWEST FIRST, since 1.90.77.* "Change it so the
    newest added captures are at the top of the list, and go from newest
    to oldest" (15 November 2026, with a picture of the sheet opening on
    001 Archean LD Gain BAL2: what he had just sent was under some thirty
    of Fractal's own). THE UNIT SAYS NOTHING OF WHEN A CAPTURE WAS ADDED,
    so two things stand in for it (lib/captureList `newestFirst`): a
    capture the list SAW ARRIVE (its slot was empty, unheard of, or held
    another name, on a list already read whole once) carries when
    (`added`, kept on the device with the list) and those come first, the
    latest on top; everything else goes by slot, highest first, since a
    capture is loaded into the first empty slot. On the first read ever
    nothing is stamped (every capture is new to the app, none to the
    unit). THE LIST ITSELF STAYS IN SLOT ORDER, as it is read and kept;
    only the sheet's drawing is turned, and the sheet's note says "newest
    first". "Out of date" is written down with the list now too, so a
    capture sent and the app closed straight after is read in at the next
    launch. AN INDEPENDENT READ before it went out found three things,
    each fixed with a test seen to fail without the fix: a slot that said
    nothing for one read is taken out of the list, and when it answered
    again it was "unheard of", so one of Fractal's own captures went to
    the top as the newest for good (what a left-out slot held is kept
    aside now, `gone`, written down with the list, and a slot that comes
    back is judged against it; one that had never answered is not
    stamped); a capture the app sent during the FIRST read was never
    stamped (the send says its slot, `list.stale(slot)`, and that one is
    stamped with when it was sent, whatever else is known); and during a
    first read, which comes in by slot over half a minute, every piece
    went in ABOVE the rows on show, so the row under a finger was another
    capture a second later. So THE SHEET'S ORDER IS SETTLED AS THE LIST
    COMES UP (when the sheet opens, and when the list comes back from
    TONE3000's page), never while it is on show: a list never read whole
    comes up in slot order with the old note, and newest first every time
    after. A SECOND READ, OF THOSE FIXES, found two more, fixed the same
    way: a send the unit did not keep (it has dropped three of his) left
    its time standing, and whatever was loaded into that slot later took
    it and sat under captures sent before it (any answer from the slot,
    an empty one too, ends the send now); and the list that came back
    from TONE3000's page did not have the capture just sent until the
    read reached its slot, seconds later, when it went in over the rows
    on show (the send's answer says what the slot holds, and that is in
    the list at once: `list.stale(slot, name)`). A capture changed on the
    unit by other means still goes to the top when a read finds it, with
    the list on show: that is what the read was asked for. AND THE
    BREAK-IT SCRIPT SAID "ALL CAUGHT" OVER A TEST THAT WAS ALREADY
    FAILING: a runner that proves guards fail checks first that they pass.
    A THIRD, of those: a capture sent into a slot the list had under an
    old one (cleared on the unit first) wore the old capture's maker and
    gear until a read reached it (`note` carries those over only for the
    same capture now). Left as it is, knowingly: a capture the unit files
    LATE, after reading back empty, on a list never read whole, is in
    slot order and not on top (one install's first read, his unit's
    occasional habit, and nothing lost).
  - *Slots 001 to 256 are listed; the 257th is not offered.* In the
    recording the last slot listed the same capture as the one just
    loaded, so it may be no slot of its own. A block that is on it still
    says so.
  - *Drawn only where the block's read says which capture it is on*
    (`capture: { slot }` beside the knobs in the block's params read: the
    wire's own since 1.90.63, the computer's from the release that carries
    ForgeFX d44528e). Through a computer app from before that, Edit says
    "The capture is chosen on the unit itself." as it always did, so
    COMPUTER_NEEDED did not move. ForgeFX's half (`namHeads`, the route,
    `capture` in `blockParams`) and the phone's (bleWire `namHeads`,
    gen3-edit `captureId`) ARE CHANGED TOGETHER.
  - *One thing at a time.* The pieces, the one-slot question and a pick go
    one after another through the list's own lane (`turn`), so the capture
    tools, which take one job at a time and refuse a second, are never
    asked for two; a pick asked while the list is being read goes between
    two pieces. A list read holds nothing else back (only an upload does).
  - *The wire keeps a block's read for five seconds*, so a pick makes it
    forget that block's, answered or not: Edit's read after a pick is the
    unit's.
  - *A unit that is not a III is asked once.* The device remembers a
    refusal ("unsupported") by the kind of request, numbers out of the
    path, so the rest of the list is not asked of it slot after slot.
  - THE LIST HAS BEEN READ FROM HIS AX3 (his picture of the Capture sheet,
    14 November 2026: 001 Archean LD Gain BAL2, 002 Bad Kitty ER30 Edge
    BAL and on, each "by amalgamaudio" with its gear, which are the unit's
    own factory captures). Whether a PICK from it has been made on the
    unit he has not said. Not built: the browser's (a computer release
    nobody has asked for), and anything that renames or removes a capture.
- **Over Bluetooth, the search for an empty slot asks a silent slot
  again, and carries on from where it got to (1.90.83, 15 November
  2026).** His picture of a held NAM 1's TONE3000 sheet ("Not on your
  Axe-Fx III — The Axe-Fx III didn't say what is in capture slot 024.")
  and his log, an iPhone on 1.90.81 through a WIDI Uhost: four taps on
  Preview and Get, each stopped at one slot that said nothing in 2.5
  seconds (014, 031, 028, 024, a different one each time), and nothing
  was ever sent. The search asked the slots one at a time from 001, gave
  up at the first silence, kept nothing, and started from 001 at the next
  tap; his unit has thirty-odd captures in a row, and four questions of
  ninety-seven went unanswered (93 answered, 4 not), so it almost never
  reached an empty slot.
  - *A slot that says nothing is asked again, up to three times*
    (bleWire `namSlotSure`, `NAM_SLOT_ASKS`), with the quiet kept before
    each asking (a slot's answer does not say which slot it is, above)
    AND AFTER THE ONE THAT ANSWERS, so an answer to an earlier asking that
    comes late is never taken for the next slot's. That second quiet runs
    until the last asking's own answer can no longer come (the wait and
    the quiet, 4.5 seconds, counted from when that question LEFT THE
    PHONE, `namAskedAt`, which pump tells: a search's question waits for
    Play after a scene or preset change, two seconds and more), which is
    how long an answer is allowed everywhere else on the wire. The same for an
    upload's first look at its slot, which lets go of its hold on the
    line during each quiet, so a tap is not refused while nothing is
    going to the unit. Three silences running and the words say so:
    "…asked 3 times. Nothing was sent. Tap again to keep looking."
  - *The search goes on from where this connection has read every slot
    full* (`namFullTo`): only "full" is remembered, only upward from the
    first slot a slot at a time, and only for that connection (so the
    words promise no slot: an adapter that drops answers drops
    connections too). An upload still reads its own slot before it
    writes, so the mark can make a search pass over a slot emptied since
    and never make one write over a capture. "ALL TAKEN" IS ONLY SAID OF
    SLOTS READ IN THAT SEARCH: where nothing is empty above the mark, the
    slots under it are read again first, since the card then tells the
    player to clear one on the unit. The answer says where it began
    (`from`).
  - *The card says which slot it is at* ("Looking for an empty slot on
    the unit… checking slot 014", and "…slot 014 didn’t answer, asking it
    again"; lib/tone3000Words `lookingForSlot`). Before, a search of
    thirty slots was eight seconds of one unchanging line.
  - *THE LIST'S OWN READ IS AS IT WAS* (`namHeads`: lib/captureList asks
    again by its own rule), and AN UPLOAD'S MESSAGES ARE NEVER SENT AGAIN:
    a 0x55 carries no place of its own, so one the unit took and whose
    answer was lost would be filed twice, and the closing XOR would still
    come out right. A send that stops part-way stops (a test counts the
    messages).
  - *WHY AN ANSWER GOES MISSING IS NOT KNOWN.* The app's own reading of
    what comes in was run against a unit that answers as his did and lost
    none, so it is most likely between the adapter and the phone: an
    answer of 334 bytes damaged or cut, a question that never left, or an
    answer that came late. THE LOG NOW SAYS WHICH, on every question that
    goes unanswered, of any kind, on any unit: after "no answer to
    capture slot 014 in 2500 ms" it says what came in meanwhile, each
    thing as what it was. "nothing came in meanwhile": the question or
    the whole answer was lost. "N bytes came in meanwhile and made no
    whole SysEx message": an answer cut short. "…1 whole message that was
    not its answer (the last 334 bytes, function 0x01, ITS CHECKSUM
    WRONG)": an answer damaged on the way. "…1 copy of what was sent":
    the phone's own message come back (MIDI Thru), which is no answer.
    "…1 message that was part of its answer": a long answer that
    stalled. "…1 short MIDI message": a controller or a footswitch's
    Program Change, no part of any answer. "…7 bytes that made no whole
    message", after any of those: the start of an answer beside them. A
    timing clock's bytes are not counted. A slot's answer that
    comes when no slot's question is waiting is said too ("a capture
    slot’s answer came with no question waiting, 2610 ms after a slot was
    last asked: dropped": only late), and each search ends in one line
    (how many answered, how many were asked again, where it stopped).
    READ THOSE LINES FIRST in his next log from a Bluetooth send.
  - *WHAT AN INDEPENDENT READ FOUND before it went out* (four readers
    and a skeptic for each, on a frozen copy), all fixed, each with a
    test seen to fail without its fix (44 deliberate breaks): the quiet
    after a slot asked again was counted from the answer, not the asking,
    so a second answer slower than two seconds was handed to the next
    slot, which read an empty slot as full for the rest of the
    connection; once all 128 slots had read full the search asked the
    unit nothing again, so "Clear one on the unit, then send again" could
    not come true; an upload held the line through its re-asks' quiets,
    refusing every tap for eleven seconds; "Tap again: the search carries
    on from that slot" was untrue after a reconnect; the new log line
    called an echo, another unit's message and the first frame of a
    stalled answer "no whole message", and counted a timing clock's
    bytes; and these notes had 96 for 93. THE LESSON AGAIN: every one of
    them was in what the fix added (the second quiet, the mark, the log
    line), not in what it mended. AND A SECOND READ, OF THOSE FIXES, found
    two more, fixed the same way: the second quiet was counted from when
    the question was asked for, not from when it left (a scene tapped in
    the quiet holds the question back two seconds, and the next slot took
    its answer); and a footswitch's Program Change read in the log as an
    answer cut short. A third read, of those two, found the short
    messages counted by the length the joiner rebuilds (a status byte for
    each of a run sent with one), which hid an answer cut short beside a
    swept controller: counted by the bytes that came now, and tested
    through the joiner itself.
  - NOT SEEN ON HIS UNIT: a search that finishes over Bluetooth, and a
    whole send over the WIDI Uhost since (the 130 messages each need an
    answer, of ten bytes or so, where a slot's is 334; the one Bluetooth
    send on record, 14 November, had every one answered). Through a
    computer or the Raspberry Pi the search is one request and none of
    this is in it. Not done: looking at the unit's list for a capture of
    the same name before sending a second copy (his "Jcm800" was already
    in slot 034), and asking the phone's own Bluetooth whether a question
    really left (native: a build).
- **IT GOES TO THE PUBLIC IN THE NEXT STORE VERSION, AND NO BUILD UNTIL
  HE SAYS. (It did: 2.0.0, opened on 17 November 2026 in 2.0.1. What
  follows is how it was planned.)** "After you have the screenshots built, let me know and show
  me those and then I'll let you know where to move forward and we'll do a
  new expo build where I can test it on TestFlight and on android. ...
  Don't push out a build until I tell you it's OK and we get it all built
  first. This will be one that's not just for my account only either. It
  will be one that will be released to the public when we release it
  through Apple and Android." (14 November 2026.) Six pictures of it went
  to him that day (drawn from the app's own screens, in the session's
  scratchpad, not the repository): hold a NAM block, the first-time
  sign-in, the list, a tone with Preview and Get, the confirmation, the
  Capture screen in Edit. His word on them comes before anything else.
  WHAT "ALL BUILT" STILL NEEDS before that build's pull request:
  - a capture KEPT by the unit every time (below: the name byte), over
    Bluetooth as well as through the computer;
  - the switches keyed to that store version, as Edit over Bluetooth is
    (`EDIT_FROM_STORE`), never an update: the two doors
    (`TONE3000_QUICK_FOR_EVERYONE`), the capture picker
    (`NAM_PICKER_FOR_EVERYONE`), and the wire's gate for the capture
    tools, which answers his account alone today (`captures`,
    lib/bluetooth);
  - the waiting patch applied (tone3000-in-app: the sign-in inside the
    app), the review notes, What's New, the website's words and a What's
    new line, none of them naming a VP4 for Apple;
  - TONE3000's sign-off on the screens (he has their approval; their
    logo, and the catalog-page rule above, are theirs to raise).
  Only an Axe-Fx III has a NAM block. A slot is only ever written when it
  reads <EMPTY>, unless the player says to replace what is there (over the
  device's own wire only). He has 7 iPhone and 10 Android builds left in
  November, by his own count.

**Two sides on a big screen: open to everyone since 9 November 2026; the
plan is docs/two-sides/README.md.**

> "How do I put these side by side on the iPad?" and "Check the side by
> side stuff is optimized for iPhone Duo also." (9 November 2026)

> "Go ahead and flip the switch though to turn this on for all users"
> (9 November 2026, the day Apple put 1.90.0 live)

The plan (8 November 2026) and its nine mockups are in docs/two-sides/.
On a window wide enough and wider than tall (mobile/src/lib/twoSides.js:
an iPad on its side, the opened iPhone Duo held sideways, Android tablets
and folds sideways; every phone upright, an iPad upright and the Duo
closed or opened upright stay one screen) Play keeps one half and Edit,
Setlists or All presets opens in the other (mobile/src/components/
Sides.js), each half with a bar: its name (tap for the list), Swap, Full
screen; Two sides brings the other back. With two sides up the tuner
borrows a side (a narrow column on an iPad, half on the Duo) instead of
the big pop-up (#840). The Duo's divider sits on the fold, the side away
from its strip wider. A Play hidden under a full-screen tool is asleep
(`picture.awake`).

- **The switch** is `SIDES_FOR_EVERYONE` in mobile/src/lib/features.js,
  true since his word above. Off, it is his account only again (the kept
  sign-in, as the Bluetooth gate).
- **Hold a block for its knobs** (step 4, Derek's panel:
  components/BlockSide.js, lib/twoSides `holdGoes`) is open to everyone
  the sides are open to since 10 November 2026: "Activate the other hold
  for knobs i checked it." Its switch is `HOLD_KNOBS_FOR_EVERYONE`, true.
  Where the panel does not open (every phone, anything upright), a hold is
  the channel pop-up, which can carry knobs too (below).
- **The sides' buttons are in the app's top bar on every window, since 10
  November 2026.** "The play and two sides buttons take up a whole row on
  iPad. What other options for those?" ... "Yes do that now." So no side
  has a bar of its own any more: components/SidesLead draws the names,
  Swap (on the line between the sides) and Full screen or Two sides in the
  top bar, after the version on a big screen (TopBar `leadKeepsVersion`,
  `leadWide`). Play alone on a big screen has one button there, Two sides,
  which brings the last tool back or opens the list. Play has no Full
  screen of its own: the Done of what is beside it does that.
- **Left:** step 5 (the Save / Don't save / Stay question before a preset
  change, icons on the bars in place of the words, pop-ups over their own
  side, VoiceOver), and the tidier Edit beside Play he asked for the same
  day ("it just feels a little clunky still ... more like the real ax edit
  software": how it works, never how it looks; mockups first).
- Nobody here has a Duo: its numbers come from the plan and are held by
  test/two-sides.mjs, and his first look is the real check.

**A phone held on its side splits in two as well: built 10 November 2026,
OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then), on a copy that can turn: the 2.0.0 build is the first whose phones do.**

THE PHONE APP IS HELD UPRIGHT ON A PHONE, NATIVELY. iPhones by
`"orientation": "portrait"` in mobile/app.json (iPads turn through
`supportsTablet`), Android phones by `holdPhonesUpright()` in
mobile/plugins/withTabletTurns.js (a short side under 600 dp). No update
can change that. The picture this started from ("This is the landscape
view on iPhone") was the WEBSITE in his iPhone's browser: the faint PLAY
and EDIT tabs behind the version are the browser's, and its buttons were
two rows of three. It was taken for the app, the split was built in the
app (#850), and "Landscape mode on iPhone is not working" (the same day,
on 1.90.26, his own account) was the first anybody knew. Check that a
screen can be reached before building for it, and say before building
when it needs a build. His answer to the two ways forward was "Do both":

- **The app:** the native work that lets a phone turn waits as a patch in
  docs/pending (phone-turns), for a build pair he has to say yes to. In
  it a phone turns only on Play, on what opens beside Play and in Stage
  view, for an account the sideways layout is open to, and is upright
  everywhere else; tablets are as they are.
- **The website:** the browser's Play on a phone held on its side
  (src/lib/sidewaysPlay.js, components/SideHead.jsx, Gig.jsx, the last
  section of styles.css behind `data-sideways`): two halves of square
  tiles, five buttons in one row, the preset and Setlists over the halves
  or up in the top bar by the same rule as the app's. A window wider than
  tall, 720 or more across, 250 to under 500 tall, in a browser that
  calls itself a phone; never the computer app's window, a laptop or a
  tablet. Its switch is `PHONE_SIDEWAYS_ON_THE_WEB_FOR_EVERYONE` in
  src/lib/sidewaysPlay.js, true since 2.0.1 (false until 17 November 2026,
  when it was his account's only, `isAdmin(link.account?.id)`). The browser
  has its own copy of the
  squares' rule, held equal to the phone's by a test, and nothing under
  mobile/ imports it. It is in the web app the computer serves, so a
  change to it makes a computer release.

What follows is what #850 built in the app, which is right and waiting.

> "This is the landscape view on iPhone ... let's split the screen in half
> kind of like the iPhone duo even though things will be smaller. It'll
> still look better instead of just stretching everything give me some
> mock ups." Then: "Can you make the icons more square looking instead of
> stretched?", "What would the screens look like on an AM4?", and "Yes
> build them." (10 November 2026)

The six pictures he approved are docs/two-sides/phone-sideways-01…06.png
(FM3 and AM4), and docs/two-sides/README.md has "A phone on its side".

- **The rule** is `phoneSidewaysOn` in mobile/src/lib/twoSides.js: a frame
  wider than tall, at least 720 across (each half 360 or more: an iPhone
  17 on its side is 734, a Pro Max 832), and UNDER `SIDES_TALL`, which is
  what keeps every tablet and the Duo on `twoSidesOn`, untouched. App.js
  asks it only where the big-screen rule said no (`low`).
- **The switch** is `PHONE_SIDEWAYS_FOR_EVERYONE` in
  mobile/src/lib/features.js, true since 2.0.1 (false until 17 November
  2026, when it was his account's only, by the kept sign-in). It opened to
  everyone the two sides are open to on his word that day, with its What's
  new line. PHONES TURN ONLY FROM THE 2.0.0 COPY: a copy built before it
  has no package to ask (lib/turnScreen finds none and says so once in the
  log), so it shows Play upright whatever this switch says.
- **Squares win over filling here**, the opposite of a tablet's `tilePlan`:
  mobile/src/lib/sidewaysPlay.js (`sidewaysPlan`). Play alone is two
  halves, scenes left and chain right, each grid centred in its half (an
  FM3's 8 and 8 are four across by two; an AM4's 4 and 4 are two by two),
  with Previous, Tuner, Edit, Tap and Next in one row along the bottom.
  No square under 64 points: past that the page scrolls.
- **The preset and Setlists go up into the top bar when that buys bigger
  squares** (`headUp`: 15% or more, or a scroll saved; the AM4's picture),
  and sit over the halves otherwise (the FM3's). By the size it buys,
  never by the unit's name. Play says the words (lib/playHead), the bar
  draws them (components/PlayHead), App owns what they open.
- **Beside a tool there is no second row of bars**: each side's name, Swap
  and Full or Two sides are in the app's top bar (components/SidesLead;
  TopBar `lead` and `slim`). The tools keep their own headers and their
  own Done. Play in a half has its preset row with Setlists at the end,
  the scenes as squares, the chain under them, and five short buttons
  (Prev, Tuner, Edit, Tap, Next).
- **A held block is today's channel pop-up there** (`holdAsks` gets
  `wide: big`): the knobs panel needs room this window does not have.
- **Not built yet:** the tidier Edit of picture 03 (ten knobs, five
  across). Edit in a half is today's Edit, as on the Duo. And nothing has
  run on a phone: the top bar's room with a tool beside Play on a small
  iPhone, Swap landing on the divider, and the real heights are the first
  things his look will settle.

**The hold pop-up carries the block's knobs: built 10 November 2026, open
to everyone the same day.**

> "Also when not in landscape mode on all devices and screens instead of
> just having channels pop up to change have the knobs only pop up above
> the channels so some one can quick change a setting." (10 November 2026)

Wherever a hold opens the channel pop-up (`holdGoes` answers null), and
Edit's door opens for this account, unit and connection (`editOpens`;
never a VP4), the pop-up shows the block's knobs and pages over the A to
D channels, which stay fixed at its foot (mobile/src/lib/holdPop.js
`popKnobsOn`, components/PopKnobs.js; the knobs are Edit's own
`BlockPanel`, drawn `bare`). The switch is
`HOLD_POPUP_KNOBS_FOR_EVERYONE` in features.js, true since his word below
(off, it is his account only again). Where Edit's door is shut (a VP4, or
Bluetooth on a copy older than 1.90.0), the pop-up is exactly the channels
it always was. A preset change still closes it, and so does picking a
channel, except where it drew knobs for the block and the line that says
what the channel plays (lib/popNow, every account's since 2.6.8): then it
stays up and changes to the channel tapped.

Beside CHAIN, where the hold opens that pop-up with knobs, Play says "Hold
for quick edit" (`HOLD_FOR_QUICK_EDIT` in lib/holdPop.js): "On the gig
screen where it says, hold the switch channels, have it say hold for quick
edit" (12 November 2026). Where the pop-up is the channels alone it still
says "Hold to switch channels", because there a hold edits nothing, and so
does the browser, whose words (shared/play-words.mjs) were not touched: a
change there is a computer release. Where the hold opens the panel beside
Play it says "Hold for its knobs", as before.

**Built on 10 November 2026** ("yes to all your other non build suggestions
as well"), on his account first, **and open to everyone since that
evening:**

> "Activate all of the features that were just on my account to all the
> other accounts obviously besides the developer portal" (10 November 2026)

So the six switches for what he had in the app are true in
mobile/src/lib/features.js: the hold pop-up's knobs (above), and the five
below. Each still has its own switch, so one can be closed again (his
account only) without the others. The Developer pages are not behind these
switches: they are his account's (`isAdmin`), and stay so. NOT opened: a
phone on its side, in the app (`PHONE_SIDEWAYS_FOR_EVERYONE`), which no
account can see until a build lets a phone turn, and on the website
(`PHONE_SIDEWAYS_ON_THE_WEB_FOR_EVERYONE`), which was merged after he said
this and which he has not seen. The rule
for the next new thing is unchanged: his account first, behind its own
switch, and open when he says.

- **The tidier Edit and the handle on the line between the sides**
  (`TIDY_EDIT_FOR_EVERYONE`; lib/tidyEdit, lib/sidesSplit,
  components/SidesHandle). Edit's open block is one row (name, A to D,
  On/Off, and the model where the panel is 520 points or wider), the tabs
  one short row, and the knobs as many across as the measured width takes
  (three on a phone upright, five in half an 11-inch iPad, eight full
  screen). Beside Play, Edit's title drops the preset's name. On a big
  screen the handle swaps on a tap, resizes on a drag (neither side under
  360; past that the side closes), and two taps or turning the device put
  the line back; no resize on the Duo's fold or beside the tuner's column.
  The top bar's Swap is not drawn where the handle is. No More button: the
  rows it would hold are under the knobs. How an editor works, never how
  one looks.
- **Stage view** (`STAGE_VIEW_FOR_EVERYONE`; lib/stageView,
  components/StageView): the preset, the scene and what is next, sized
  from the room, with Previous and Next as the screen's edges on a wide
  window, the scenes as one row of big buttons, and the tuner as a strip.
  It sends only what Play sends. Ways in: a button in the top bar before
  Two sides on a big screen with Play alone, and a row in Settings → Play
  screen on every device.
- **Song notes** (`SONG_NOTES_FOR_EVERYONE`; lib/songNotes, lib/notesHere,
  components/SongNotes): each setlist song can carry up to 4,000
  characters of lyrics, chords or cues, written from Setlists → Set up
  each song, shown as the Notes tool beside Play (only while a setlist is
  on) and over the lower part of Stage view. KEPT ON THE DEVICE ONLY,
  under their own key: the setlist's own songs are cleaned by the file the
  browser and the computer app share, which would drop a notes field, and
  nothing here changes that file. No log or report can reach them (a test
  holds the list of files that can).

- **Three across** (`THREE_SIDES_FOR_EVERYONE`; lib/threeSides): on a
  frame 1290 points or more across (a 13-inch iPad Pro on its side, 1366;
  never an 11-inch, at most 1210, and never a fold), with a tool beside
  Play the top bar offers Add a side, and Play has two tools beside it in
  three even columns. The first tool's state is untouched: the third is an
  addition (App.js `third`) that closes first when the window narrows and
  comes back with the room. The tuner and a held block's knobs borrow the
  FIRST side, as always. No handle with three up; Swap is in the top bar.
- **Add to setlist from All presets** (`ADD_TO_SETLIST_FOR_EVERYONE`;
  lib/addToSetlist): a hold on a preset opens one sheet with his setlists,
  Starred, New setlist, and Give it a color… last (the hold was the colour
  tag's, which is still what it is for every other account). It adds
  through the Setlists page's own calls (lib/lists `addTo`, `updateList`),
  and says "Added" only of a save that reads back. THE REAL DRAG WAS LEFT
  OUT: a row dragged out of a scrolling list and across the line could not
  be made dependable without a device to try it on, and a half-working
  drag is worse than none. He was told (he had been offered "drag a
  preset ... across the two halves", which two sides cannot show: one is
  always Play).

That is everything from that yes. The three ideas that need a build
(keyboard and foot-pedal keys, a second screen, widgets) were offered,
not asked for.

**Six small things from his 9 December log are mended (2.7.17, 11 December 2026), for every account, the phone only. NOT SEEN ON A PHONE.** A reader went through that log (the AM4 over a WIDI Jack and through two Pis, his iPhone Duo) and a second agent checked the reader; these are what was real. Each has a test seen to fail without it (test/log-fixes-relay.mjs, test/log-fixes-screen.mjs); two reviewers and a skeptic read the change.
- *Which unit opened while the computers are still being counted* said "It didn't say which unit in time" and logged "did not say its unit, asked again for 4 s" with nothing asked. Now it says "Asking it which unit…", asks nothing and logs nothing until the count is done (15 s at most), then asks as before (mobile/src/lib/link.js `askUnknownUnits`). THE BROWSER'S COPY (src/lib/link.js) HAS THE SAME FAULT and was left: a change there is a computer release.
- *A join after the phone slept past its sign-in's life* went with the old token, was refused once and got in 3 s later. Now the sign-in is asked first (`getSession`, which renews a token that has run out) and the token handed to the socket before the join (mobile/src/lib/relay.js `freshTokenForJoin`, 4 s at most, `JOIN_TOKEN_WAIT_MS`). With no token to give (offline), `setAuth` is NOT called (called with nothing, the relay's library falls back to the public key), the join goes with what there is and the old retry follows. Nobody is signed out by it.
- *A tap in Which unit on the computer already driven* proved the pick again for 1.5 s and read the unit afresh, about 3 s for no change. Now it answers at once (relay.js `stillProved`, `PICK_ALREADY`; link.js `chooseHost` logs "… is the computer driven already, proved on this connection: not asked again"), ONLY where that computer is the remembered pick, was proved on this very connection with no drop since, no count or proof is running or owed, two or more computers answered, and its unit is the one it said then. A computer driven 'first', or in place of a pick that does not answer, is still proved and made the pick by the tap (the review caught the first cut skipping that). Anything else is proved as it always was.
- *The iPhone Duo opened and upright* (669×951) was judged "a phone on its side, too narrow to split" at every launch: components/PhoneTurns went by React Native's 'screen', which on the Duo opened is not the window. Now a window whose short side is 600 or more is a tablet for that rule, and a window taller than wide is never "on its side". It cost nothing seen on screen; the false log line is gone. With the Duo opened the app now asks iOS for nothing about turning, as on any tablet.
- *"[update] WIDI Jack Bluetooth says nothing about its update"* named the adapter as a computer on every Bluetooth connection. A computer's update is logged only through a computer whose version has been read (lib/hostUpdate `noteNameToLog`); nothing on screen changed.
- *The speaker, the unit pill, Refresh names and the pull down on Play* wrote no tap line, so a log could not show the volume pop-up or Which unit opening. Each writes one now through the app's own tap logger ("press Volume", "press the unit (…)", "press Refresh names", "pull down on Play").
- *Read in that log and left, on purpose:* "connected" to "the computer is … v…" is about 4.6 s every time (three fixed 1.5 s listening windows: names, units, proof; taps no longer wait for it since 3.0.99); the 9-second requests and "join failed after 11325.8s" were iOS holding the app asleep, not a slow computer.

**The first pass of the 3.0 store review (11 December 2026), and what was put right in 2.7.19.** Four readers (Apple's rules, Google's rules, every public page and link, the store texts), each finding checked by a skeptic; then three builders, two reviewers and a skeptic on the fixes. THE FINAL REVIEW STARTS FROM THIS LIST AND FROM docs/app-store.md "## 3.0.0", which has six [CHECK AT THE FINAL REVIEW] marks at its top.
- *The dates:* Apple's guidelines still say "Last Updated: October 16, 2026" (the same as at the 2.0.0 pass). Still to answer at submission: the two age-rating questions (Shared Location, Dating and Relationships: both No). Google: a phone app targets API 36 and a Wear OS app API 35 (since 31 August 2026); 16 KB pages from 1 February 2027.
- *The privacy page* (public/privacy.html, inside the computer app, so a computer release) says up to two trial emails and who gets a week (never added by itself to an iPhone or iPad trial), TONE3000 on an Axe-Fx III, FM9 or AM4 with its three ways in, and that backups are kept on the device they were made on or on the player's own computer. Dated 11 December 2026. test/privacy-walk.mjs holds each sentence to the code. STILL TO ADD, with the watch's own merge: a Wear OS paragraph (the phone sends Play's state to the watch and the watch sends taps; nothing reaches the app's servers).
- *The website's walkthrough* no longer tells a phone's browser the app "works with a computer connected … by USB" (src/components/PhoneWalkthrough.jsx: that line only where `computer`; a phone's browser reads `BLUETOOTH_IN_APPS`).
- *TONE3000 with no unit to take a capture* (the demo, no unit, an FM3 or VP4): Preview and Get say what they need and fetch and send nothing. An App Store reviewer can open Settings → TONE3000 in the demo since 2.7.7, which is why.
- *scripts/store-release.mjs* treated a swap that deletes or trims as "already done" (the empty string is always "included"); mended, with tests in test/limits.mjs. None of 3.0.0's swaps deletes or trims.
- *THREE SERVER EMAILS HAVE NEW WORDS IN THE REPOSITORY, NOT DEPLOYED* (his yes first; supabase/README.md has the order): the setup email's editing sentence ("…and save the preset from the app", in place of "with no saving (save on the unit itself)"); the full-access email (grant-access: Bluetooth or a USB cable first, the computer app optional, where it said "you also need the free computer app"; and a reply address); the download-link email (a reply address, and why it came: it is sent only from the phone app's Send link). SO THE DEPLOYED grant-access (version 21, 11 December, from f11bb3f) IS NOT main's FILE any more: its trial half is, its full-access email is the old words.
- *docs/pending/purpose-strings.patch* (waits for the 3.0 build; it moves BOTH phones' fingerprints, since app.json is hashed whole): the photo sentence names both uses (a screenshot for a report, or a profile photo) and the iPhone's Bluetooth sentence says "this device" and covers editing. Both are pinned in test/bluetooth.mjs, the new wording under PENDING_APPLIED and the old otherwise; on release day both pins keep only the new.
- *The 3.0.0 texts are drafted:* store/app-store/3.0.0.json (the review notes: 2,382 characters; no independent-app card step, since the build is made from main; what TONE3000 does in the demo; what is new since 2.0.0; what shows on the developer's account only) and docs/app-store.md "## 3.0.0" (the guideline pass, Google Play's release notes and a fresh App access note, the watch's words, submission and live-day steps). The Description is left to him. test/store-3.mjs holds the file to the docs. APP STORE CONNECT HAS ONE VERSION IN PREPARATION, 2.3.5: IT IS RENUMBERED TO 3.0.0 THERE, NOT DELETED, before the texts job runs (deleted, the job starts from 2.0.0's notes).
- *His own, found by the review, told to him at the final review:* Play's App access note is out of date today (it still has the independent-app card step and says Edit over Bluetooth moves no blocks); Play's Data safety (TONE3000 search words; the Device IDs purpose); whether the email address gets a marketing purpose on both stores' privacy forms before the trial email is switched on; a closed Wear OS track with only his email for the watch's opt-in; the watch sent apart from phone and listing changes.
- *Left for release day:* shared/whats-new.json's "From version 2.3.5 of the app" line (2.3.5 was never a store version: it becomes 3.0.0 in release day's pull request).

**An Android watch app (Wear OS): built 11 December 2026 (2.7.20) for 3.0, OPEN TO EVERY ACCOUNT SINCE 2.7.23 (12 December 2026: "Yes switch the watch on for all users"; `WEAR_WATCH_FOR_EVERYONE` in mobile/src/lib/features.js, true, merged before the 3.0 build pair was started; his account only until then). NOTHING OF IT HAS RUN ON A WATCH, A PHONE OR GOOGLE PLAY. docs/wear/README.md is the whole of it, his steps included. Read "his account" and "false" below as "until 2.7.23". If it has to be shut again, the switch goes back to false in an update: tell him first.**

> "One last thing I want to build out the android watch support. and I would like that released in the 3.0 version as well." (Justin, 11 December 2026)

- *What it is.* Its own app, wear/ at the top of the repository (Kotlin, Compose for Wear OS; a Gradle project of its own, NEVER built by Expo, so no build slot is spent on it): a second bundle on the same Google Play listing, on a Wear OS track of its own. It does what the Apple Watch app does, page for page (Scenes, Pedals with a hold for channels or quick edit, Presets, Tempo with Tap and the wrist metronome and its edge light, Tuner, the waiting page; the pages' order and which are hidden come from the phone). It works THROUGH THE PHONE over Google's watch link (the Data Layer): the watch never talks to a unit and has no sign-in. Android phones only: a Wear OS watch paired with an iPhone says so.
- *THE PHONE APP HAS TO BE OPEN ON PLAY.* An Android phone cannot be woken by its watch as an iPhone can (the module's `wakes()` is false), so the watch says to open Fractal Remote on the phone, and the help says to keep Play open. A service kept running for the watch (a notification, and battery) would be a later phone build, if he wants it.
- *Three halves.* (1) wear/, on main. (2) The phone's JavaScript, merged and ASLEEP: lib/wearHere (the Android gate and every Android word), one guard at the top of lib/watchBridge's first effect, a Wear OS watch row in Settings → Help and Tap on the watch on the metronome page (both `Platform.OS === 'android' && wearOpen()`), Play's tip. Asleep on every copy out today (no native module on Android) and for every account but his where the module is. The Apple Watch's own gates and words are untouched and still pinned byte for byte. (3) The phone's native half as a WAITING PATCH, docs/pending/wear-link.patch: mobile/modules/fractal-wear, Android alone, whose JavaScript name is the iPhone module's own, `FractalWatch`, with the same calls and event, so watchBridge, watch-link, the pages and quick edit run on Android as they are. It moves the android line only and rides the 3.0 build pair.
- *The names both sides share are one file,* shared/wear-link.mjs (the paths /fractal/state, /fractal/picture and /fractal/cmd, the capabilities fractal_remote_phone and fractal_remote_watch, the clocks, each read out of the Apple Watch's own Swift by a test). mobile/watch-ci/Tests/WatchModelTests/commands.json is every command a watch sends, as the exact JSON the Apple Watch writes (scripts/wear-commands.mjs makes it); test/wear-link.mjs holds the Kotlin on both sides to both. A CHANGE TO WHAT THE APPLE WATCH SENDS IS A CHANGE TO THE WEAR OS WATCH TOO: run that script and the tests say what moved. Nothing under src/ imports shared/wear-link.mjs, so it makes no computer release.
- *Free checks on GitHub,* .github/workflows/wear.yml, on any pull request that touches the watch: its own tests (Java 21), a picture of every page on a small round, a large round and a square watch (the `wear-screens` artifact), the release bundle checked (a watch app, 64-bit, 16 KB aligned, signed), and the app run on a Wear OS emulator (`wear-play-screens`: the square pictures Google Play wants; the one job allowed to fail). android-minified.yml also checks that the phone app built with the patch still has the watch's listener and capability after shrinking.
- *Sending it* is wear.yml by hand from main with **send** ticked: it signs the watch with the phone app's own Android upload key, taken from Expo with the EXPO_SECRET token the other workflows use (scripts/wear-keystore.mjs: never printed, never kept past the job; four WEAR_KEYSTORE_* secrets win if ever set), and sends it to Google Play's WEAR OS INTERNAL TESTING track and nowhere else (scripts/wear-release.mjs, track `wear:internal`), with the listing robot's key (GOOGLE_PLAY_KEY; a WEAR_PLAY_KEY secret wins). NEVER PRODUCTION: promoting is his click in Play Console. Watch and phone only talk when both come from Play signed with the listing's key, so internal testing is the way to try it; an APK put on by hand will not find the phone.
- *His, before the first send* (docs/wear/README.md has each as clicks): one more tick for the listing robot in Play Console ("Release apps to testing tracks", ticked 12 December 2026, which also covers the phone's testing tracks, never production: he is told); Wear OS added as a form factor (it gets its own tracks by itself; Play no longer offers a choice); himself on the watch's internal testers. ALL THREE WERE DONE ON 12 DECEMBER 2026, by GrokBot (docs/app-store.md, *What sheet 1 found*); the join links are still his to copy. The send refuses while Google is reviewing something else for the app, unless its `over_review` box is ticked (below, *What only Google Play Console can do*). Then on release day, in this order: Android 3.0 live, the switch on, the Wear OS opt-in and review note, Promote.
- *THE SWITCH GOES ON BEFORE THE ANDROID 3.0 BUILD IS STARTED, ON HIS WORD (settled at the final review; the guide, the drafts, docs/app-store.md and the switch's own comment said three different days until then).* Google's reviewer is not on his account, and a fresh install's first launch runs the copy built into it: with the switch false in the build the reviewer's phone sends the watch nothing and the watch only waits; turned on by update after the review it is a feature switched on behind Google's back. It does nothing on any copy without the module (every copy out today). So: one pull request, on his word, merged before mobile.yml is started for the pair: `WEAR_WATCH_FOR_EVERYONE` true, the pin in test/wear-phone.mjs, docs/wear/README.md's "It is false." (test/wear-docs.mjs ties the two), and its What's new line, `only: 'android'`, worded "From version 3.0.0 of the app" and never telling a player to update (it reaches every Android 2.0.0 copy, which cannot use a watch yet). THE WATCH ITSELF IS OPTED IN ONLY AFTER ANDROID 3.0 IS LIVE on Google Play: before that the reviewer's phone from Play is a 2.0.0, and the watch can only say to update it. For the days between, an Android 3.0 phone shows a Wear OS row for a watch app nobody can install yet: accepted, and the phone's public release notes say nothing of a watch for that reason.
- *What builds* (found by building it here; the design's first choices did not): AGP 8.12.3, Kotlin 2.1.20, compileSdk 36, targetSdk 35, minSdk 30, Wear Compose Material 3 1.6.2 (1.7 wants AGP 9.1), Roborazzi 1.60.0 (1.61 wants Kotlin 2.3), Java 21. Its version is wear/version.json, 3.0.0 to start; the version code is worked out from it (350300000) so it never meets a phone's.
- *Fifteen agents built and read it* (toolchain, fixtures, model, link, screens, the phone's module, the checks and the release, the guide; then three reviewers and a skeptic: eleven findings, all fixed, each with a test seen to fail without it). What the review caught that matters: with the phone app closed the watch drew its last picture as live and taps vanished (the phone now answers a command with one byte only while it is listening, and on nothing the watch says to open Play on the phone); raising the wrist never said hello again; a lost check-in stopped live pictures for up to 17 seconds; Open on phone could never work.
- *On Android the watch's two Settings rows* (Watch pages, Tuner on your watch) say "your watch" and "your phone" (lib/wearHere `wearWords`); an iPhone's sentences are word for word as they were.
- *NOT PROVED, all of it hardware or Google:* a watch finding the phone; a tap reaching the unit inside Play's deadline; four pictures a second over Bluetooth; the crown turning a knob; the buzz on the beat; Expo handing the key over to a script; Google accepting the bundle, the track's name and the robot's tick; the emulator job. docs/wear/README.md, "What only a real watch can show", is the list for his first look. WHETHER HE HAS A WEAR OS WATCH WAS NOT KNOWN when this was written: he was asked.
- *The privacy page said nothing of a watch until release day (12 December 2026), on purpose* (it had never named the Apple Watch either); its watch paragraph went in that day ("A watch talks only to your phone.", the release-day paragraph above has what it says and what an independent read changed in it). What was asked of it beforehand: its watch paragraph goes in with release day's pull request, before he presses Promote (it is inside the computer app, so it makes a computer release), and covers BOTH watches: the phone sends the watch what Play shows (the preset's number and name, the scene names, the pedals and whether each is on, the tempo, the tuner's note), the watch sends back the taps, nothing of the account or the sign-in goes to a watch, it travels over Bluetooth or Wi-Fi or, with the two apart, through Apple's or Google's own servers for watches, never the app's. NEVER "nothing is kept": the phone and the watch each keep the last picture until the next replaces it (Google's Data Layer item, the Apple Watch's application context). "Encrypted end to end" is not said unless Google's page says so that day. Then Google Play's Data safety answers are read again. The drafted paragraph is in the final review's record (W6).
- *IT HAS RUN ON A WEAR OS EMULATOR ON GITHUB (the first run of wear.yml on the pull request, 11 December 2026), and that run found three slips, none in the app.* The app installed, started and drew the Tuner, the tuner on, and quick edit on a large round Wear OS 4 emulator (API 34). What went wrong was the checks: (1) the pictures job asked Gradle for a test by its FILE's name ('*.ui.ScreensTest'; the classes are SmallRound…, LargeRound… and SquareScreensTest), so it found nothing and failed: test/wear-release.mjs now holds every `--tests` filter in wear.yml to a class the watch really declares. (2) A test of the keystore's file mode cannot hold on Windows, where the whole suite also runs (skipped there; the job that writes the key is Linux only). (3) The emulator's steps took each picture four seconds after starting the app, and the first three were the emulator's own "Starting…" and the fourth its watch face (a watch that has just booted is still bringing its home screen up, and takes the front back); its swipes were a slow half-screen drag, which scrolled the scenes and let the page spring back; and its swipe to close quick edit began on the very edge of the glass (2 px) and nothing took it. The steps now open a page and WAIT for a word that is only on that page (read from the watch's accessibility tree, `uiautomator dump`), flick as a finger does, swipe from a tenth of the way in, and say what was on the screen when a step fails. AND TWO THINGS NOTHING HAD EVER CHECKED ARE TESTS NOW (wear's own, on all three watch shapes, each seen to fail with the pager's or the host's swiping switched off): a finger reaches every page and gets back, from the pages that scroll too (three of the five scroll inside the pager); and a swipe to the right closes a held pedal's channels and quick edit and lands on Pedals. THE SECOND RUN (the same day, the rewritten steps): every page opened and was read off the emulator's screen by its own words, and a finger's flick went Scenes, Pedals, Presets, Tempo, Tuner. IN THOSE TWO RUNS, with the emulator's animations switched off, a swipe to the right injected by the test machine closed nothing (not quick edit, not the app). THE THIRD RUN (the same day, animations left on as a watch has them; the job tries a quick swipe, a slow one, then the back button, and SAYS WHICH CLOSED IT) SETTLED IT: quick edit closed on a swipe to the right and landed on Pedals, and a swipe to the right from the pages left the app, the back button needed for neither. So the swipe Google's watch rules ask for works on a Wear OS 4 emulator. ONE THING LEFT FOR A WRIST: quick edit closed on the SLOW swipe (0.7 s), not on the quick one (0.2 s), where the pages (the system's own swipe) took the quick one; the watch's own tests close quick edit with a 0.2 s swipe, and why an injected quick one did nothing on the emulator is not known (it may be the emulator handing the app too few moves). It is a notice in the job, not a failure, and the swipe is on docs/wear/README.md's list for a real watch. Only "nothing closes it" fails the job.
- *The phone's half compiled inside the phone app on GitHub the same day* (android-minified's r8 job on the pull request, with all three waiting patches in: the first real Gradle build of mobile/modules/fractal-wear, shrunk, with the watch's listener and capability still in it afterwards).
- *An Android TABLET is offered none of it* (lib/wearHere `wearAllowedFor`, `tablet`): a Wear OS watch pairs with a phone, and the rows would only have led with a red "no watch is connected to your phone" on a tablet. The Apple Watch's rows leave an iPad out the same way.
- *What the wrist says for a shut account* (every account but his while the switch is false in a 3.0 copy, and everybody after an emergency off): "Open Fractal Remote on your phone, on the Play screen", even while the phone is on Play. The watch has no sentence of its own for it; one would change the link's answer byte at both ends, so it is a later watch release. And out of Bluetooth range it says the same, not "bring your phone closer". Both are in docs/wear/README.md.
- *A phone app from the public APK and a watch from Google Play never talk* (the APK is signed with another key), and after release day the APK carries the watch's rows all the same. No sentence promises otherwise; docs/wear/README.md says it.
- *The pictures of its screens* (from the watch's own tests, not a watch) were sent to him on 11 December.

**HE SAID GO ON THE 3.0 BUILD PAIR ON 12 DECEMBER 2026, with 14 iOS and 14 Android builds left in December by his own count.** "Yes switch the watch on for all users. I have 14 android build and 14 iOS build left in December. So good to go with the expo builds as soon as your ready." That yes is for ONE pair (the 3.0 testers-first build); a second build is asked for again. In order: the watch's switch (2.7.23) merged first; then the free compiles on main with the three patches in (duo.yml, android-minified, wear.yml); then mobile.yml by hand (docs/app-store.md, *Submission day for 3.0.0*, step 1); then the ledger pull request (docs/expo-builds.md's December section and docs/pending/next-store.json).

- *A last read before the build* (12 December 2026: five checkers and a skeptic, read only) found NO BLOCKER in the patches, the workflow, Android's and Google's rules or Apple's. What it did find: (1) the hold menus on Play (2.7.22, his account's) were in no review text: they are in both stores' developer-only sentences now (store/app-store/3.0.0.json's third swap, App access's last paragraph), and IF HE WANTS CUSTOMERS TO HAVE THEM DURING 3.0'S LIFE they are opened by update before he sends 3.0 for review, with the texts changed then (docs/app-store.md, *Settled at the final review*); (2) android-minified's compile with the patches had never run on main, only on the pull request that made them, so it is run by hand before the build; (3) Google's own page says a Wear OS app needs a CLOSED testing release before its opt-in; (4) Apple's label has no Search History row while Google's form will declare TONE3000's search words: his to look at once before submitting, not a build matter.
- *Checked and right, so not asked again:* the phone targets API 36 and the watch 35 (Google's rule since 31 August 2026); 16 KB pages by the sources (the phone's bundle has no alignment check of its own, the watch's has); no permission needs a Play declaration; a run with those boxes can reach only TestFlight and Play's internal track; store-version.mjs takes 3.0.0; keep_packages is still needed (seven Expo packages behind) and nothing else stops expo-doctor; Apple's guidelines are still dated 16 October 2026, and the two age-rating questions are due by 12 January 2027; no build from this project in December before this one.
- *NOT KNOWN until the build and the test copies:* the fingerprints with the patches in (measured at 2.7.20, never by GitHub: the build's runtime version on expo.dev says); an iPhone's adapter reconnecting by itself and still listed after the app restarts itself (the log's "connected with no screen" line); a real Wear OS watch with an Android phone; whether Apple takes 2.3.5 renumbered to 3.0.0 through the API.

**An Axe-Fx III Mark II's 1,024 presets (3.0.3, 13 December 2026), for every account, at both ends. NOT SEEN ON A UNIT.**

> "The app only displays presets from 0 to 511. The Axe-Fx III Mark II supports 1,024 presets, and many of my custom presets are stored above slot 511." (a customer on a Mark II, firmware 34.00 beta, 12 December 2026, sent on by Justin: "Another person said that the AX3 isn't showing all the presets.")

- *Why it was 512.* The original Axe-Fx III holds 512 presets and the Mark II and Turbo 1,024, and both answer as an Axe-Fx III: one model byte (0x10), one firmware file, and Fractal's third-party MIDI document has no question for the model or the preset count. So the Bluetooth wire (bleWire `capabilities`, `EVERY_GEN3_HOLDS`) and the computer's engine (ForgeFX gen3.ts `presetLocations`) both said 512 for every Axe-Fx III, and every screen goes by that count (`slotCount`). On a Mark II sitting on preset 700 the bar read "PRESET 700 OF 512", Previous and Next were both dead, and the list, the tiles, setlists, stars, Siri and the song picker stopped at 511. Every message already carried a number up to 1023 (14 bits; Program Change with bank 4 to 7); only the count was short.
- *THE ONE SIGN THAT CANNOT BE WRONG: the unit itself saying it is ON a preset from 512 up.* An original can never say that. So the answer to the app's own "which preset are you on?" (GET /preset, nothing else) is the proof (src/lib/slots.js `provesMarkTwo`): from then on that device offers 1,024 and remembers it. On the phone lib/rig `takePreset` → `seenOnPreset` (every caller hands it the answer of lib/device `currentPreset()` and nothing else); in the browser lib/forgefx `currentPreset` → `seenOnPreset` → `onMarkTwo`, which App.jsx follows. NEVER a Program Change heard on the line (a controller can send any number to any unit), never a preset the app asked for, never the demo's unit, never another unit (the rule goes by the slug `axefxiii`; an Axe-Fx II's is another), and only an Axe-Fx III that says 512 numbered presets (`couldBeMarkTwo`): a computer app that states 1,024 itself one day is believed as it is.
- *AND A BOX, at both ends:* Settings → My rig → **Axe-Fx III presets** (`MARK_TWO_ROW`; "512 presets · tap if yours is a Mark II or Turbo" / "1,024 presets · Mark II or Turbo"), with one box, "My Axe-Fx III is a Mark II or Turbo" (`MARK_TWO_LABEL`, `MARK_TWO_SUB`). Drawn only while an Axe-Fx III is the unit linked, never for the demo's. It reshapes the unit on screen there and then and sends nothing (lib/rig `setMarkTwo`; lib/forgefx `setMarkTwo`). The unit's word outranks it: switched off on a unit that is on preset 600, the next read of where it is switches it on again. The words never say the app finds out by itself, except that it switches on when the unit is on one of those presets.
- *And where the customer looked:* the phone's preset list, on an Axe-Fx III offered 512, ends with "Mark II or Turbo? Presets 512 to 1023 are switched on in Settings → My rig → Axe-Fx III presets." under preset 511 (`MARK_TWO_LIST_LINE`; screens/Presets `upperLine`, never the demo's), and says it under "Nothing matches that." when a search finds nothing (`upperHere`). The browser's list has no such line.
- *The quick preset numbers* go 0 to 384 on an original and 0 to 896 on a Mark II (lib/presetJumps, by its count; 3.0.2).
- *Where it is kept:* one flag for the device, `fractal.axefx3.markTwo` ('1' or '0'): the phone's own storage (lib/markTwo, read after the storage has loaded: `markTwoSettled`), the browser's localStorage (another tab of the same browser is told: lib/forgefx's `storage` listener). Not one for each unit, and NOT shared between the phone and the computer: each end keeps its own word. Which is why no store goes by it (above): a wrong flag costs list rows, never a preset.
- *The proof is taken only from the unit being read:* on the phone only while `unitSettled` (never between a change of computer and the next whole read), in the browser only from a preset read asked after the last detect (`detectGen`). Both found by the same read: a second computer's unit on 600 could otherwise prove this Axe-Fx III a Mark II for good.
- *Where it is applied:* where the unit is read. The phone's lib/device `detect()` (`withMarkTwo`, by either road, never the demo), so the wire and the computer both go on saying 512 and the screens get 1,024; the browser's lib/forgefx `detect()`, with `lastCaps` kept as the computer said it. `presets.markTwo: true` marks a count that is the app's own.
- *NOTHING NEW IS ASKED OF A UNIT, and it is not found out by asking.* What an original Axe-Fx III answers when asked about a preset it does not have is NOT KNOWN (a refusal, another preset's name, nothing). So no probe of preset 512.
- *An original with the box ticked by mistake* (or a device that once saw a Mark II: the flag is one for the device). It is offered presets it does not have. Over Bluetooth a name asked for one of them is that one preset's failure (a 404, never "unsupported", which the phone would remember for every preset); a refusal or an answer for another preset, or two silences with none from 512 up ever named, and no more of them are asked about on that connection (`upperOff`), and the names of its 512 go on being read (it was never `numberedOff`: bleWire `gen3StoredName`). Through a computer, an answer for another preset is that preset missing (lib/device `presetName`, a 404), and the phone's list does not call it the unit gone quiet (lib/presetNames: a 404 from 512 up is not `failed`). The browser and the computer's window ask an upper name with no dump behind it, and an answer for another preset or none stops the upper half until the next detect (lib/forgefx `storedName`, `upperNamesOff`), so nothing is filed or published for it. A select of one goes out as for a Mark II and what the unit does with it is not known; the rig asks where it landed, as after any select. A STORE CAN NEVER GO PAST 511 ON AN ORIGINAL, WHATEVER THE DEVICE WAS TOLD: over Bluetooth a save is only ever over the preset the unit says it is on, and everywhere else a save or a Put back from 512 up on an Axe-Fx III asks the unit where it is straight before, every time, and goes on only if the unit says it is on a preset from 512 up (lib/slots `markTwoAsks`, `onUpperPreset`; next).
- *A save, and a Put back, through a computer or at its window.* The window's own Save (App.jsx `save`, before the relay's branch, so a browser away from the computer asks too), the carry-out of a phone's save, and a Put back (lib/restoreViaComputer `upperRefused`, before anything is read or written) each ask the unit, whatever the window's own flag says. On a preset from 512 up it is a Mark II and the store goes on; otherwise it is refused as "Preset 600 is one only an Axe-Fx III Mark II or Turbo has, and the unit didn’t say it is one. Nothing was saved. Load any preset from 512 up on the unit, then save again." (`markTwoNotShown`; `markTwoNotShownPut` for a Put back, "Nothing was changed … then try again."). A Mark II's owner saving over the preset he is on, from 512 up, is never asked anything he has to do. A COMPUTER APP FROM BEFORE 3.0.2 refuses every such save in its old words ("Slot 600 isn't on this unit — it holds 512…"); the phone says "Update the computer app to save to a Mark II’s presets from 512 up." after them (`markTwoSaveSaid`, components/SaveToSlot), and only after exactly those words. COMPUTER_NEEDED did not move: everything but that save works through an older computer app (its routes bound nothing: the select and the store carry 14 bits, the name read goes to 1023).
- *Back up every slot* (the browser's Backups) reaches 1023 where that browser knows the unit is a Mark II (lib/forgefx `lastSlotToBackUp`); 511 for everything else, as it was.
- *The engine is unchanged* (ForgeFX still says 512; no new pin). src/ changed, so it made a computer release.
- *A LEAD FOR FINDING OUT BY ITSELF, NOT USED:* Axe-Edit III sends an undocumented question at every start (function 0x47) whose answer is five 14-bit numbers; a third-party project reads them as 336, 2048, 2048, 16 and 512 on an original, and takes the fifth for the preset count. Never seen from a Mark II, and never sent by this app. A MIDI Monitor recording of Axe-Edit III starting up on his own Mark II would show whether the fifth says 1024 there; then the box could tick itself on the first connection. Until then a byte Axe-Edit has not been seen to send to a Mark II is not sent. (Other apps that drive an Axe-Fx III have the player choose the model too.)
- *Also different between the two, not acted on:* an original has 128 NAM capture slots and a Mark II 256 (forum reading, not seen on a unit); the capture list asks slot by slot and stops where the unit stops answering.
- *His own AX3 is a Mark II*, so he can see it without the box: load any preset from 512 up on the unit, and the phone and the computer's window each switch over at their next read of where the unit is (the phone's is at once on a preset change it notices, else within its half-minute check).
- *What the customer is told:* update the app (and the computer app, if he saves through a computer), then either tick the box in Settings → My rig → Axe-Fx III presets or load one of his upper presets on the unit once.
- *WHAT AN INDEPENDENT READ FOUND before it went out (12 December 2026: three readers, each checked by a skeptic), all fixed with a test, each seen to fail without its fix where it could be run:* the window's own Save, the carry-out with the window's flag already on, and Put back all sent a store from 512 up to an original with nothing asked; Back up every slot is still 0 to 1023 where the flag is on, which only READS, and a snapshot of 600 can no longer be put back without the unit's word; the window's name scan walked 512 upper presets on an original, a dump each, and filed whatever came back; a Bluetooth original that said nothing was asked again for every row; the list said "The unit stopped answering" for a preset the unit has not got; the proof could come from another computer's unit during a change of computer, or from a read asked before the last detect; another tab kept the old count; the list's line was missing exactly when a search for an upper preset found nothing; and What's new did not say the unit has to be connected for the row. LEFT, by its own count not worth code: the engine takes any "which preset" answer with no late window, so a late answer to a stored-name question could in principle be taken for "the unit is on 600" (needs a ticked box, an original that answers late with a number from 512 up, and another device's read in that moment; all unknown).
- *AND A SECOND READ, OF THOSE FIXES (13 December 2026), found five more, fixed with a test each:* THE ENGINE NEVER FAILS ON SILENCE (ForgeFX gen3 storedPresetName and presetNameH answer { number, name: '' } for a unit that says nothing), so the browser took a dropped answer for an empty slot and filed and published a real Mark II preset as Empty, and walked an original's 512 anyway: now only the unit's own "<EMPTY>" is empty, a blank is no answer, and two with none ever named stop the upper half (lib/forgefx `upperSilent`, `upperHeard`); a Mark II on preset 100 could not save to 700, since the unit only says the preset it is on: this unit's own word since the last detect now carries a save or a Put back (`markTwoProvedHere`, never the stored flag); a Put back to 700 was refused by the computer's 512 before the unit was asked (asked first now: `upperRefused` answers true where the unit vouched); a read that failed was worded as "the unit didn't say it is one" (`markTwoNoAnswer`, `markTwoRefusal`); and the phone's list called an upper slot's first silence "stopped answering" (no upper slot does now). The test benches now model the engine's real silence and a Mark II's dropped answers after a name.
- *Held by* test/mark-two.mjs (the rule, the words, and where each end asks it), test/mobile.mjs (the real rig and device layer over a pretend computer: the proof, the kept flag from the first read, only an Axe-Fx III and never the demo, the box), test/bluetooth.mjs (the real wire against a pretend Mark II and a pretend original, each way an original might answer) and test/link-now.mjs (the browser's reader against a pretend computer, the whole-unit backup's range).

**A unit that answers and then goes dead over Bluetooth is said within seconds, with the resets offered (3.0.1, 12 December 2026), for every account, on an FM3, FM9 or Axe-Fx III. NOT SEEN ON A PHONE.** A customer's report Justin pointed at the day it came (report 7031138a, 12 December 2026: an iPad on iPadOS 27.3, the App Store's 2.0.0 copy on update 2.4.6, an FM9 through a Yamaha MD-BT01 he had given a name of his own in Apple's screen; its message was "Unknown"), and then: "He's still on an old version".
- *What the log shows.* A run opened at 05:44:46 his time; the adapter was not there; Look for the adapter again; connected 05:44:52.7 with Apple's screen still up, the screen gone 1.1 s later, and NOT ONE BYTE came back: the app's own re-hook once, the "nothing at all came back" card at 05:45:11.8, and the adapter went offline by itself 34.7 s after connecting. A second look at 05:46:26: connected 05:46:29.6, THE FM9 ANSWERED THREE QUESTIONS in 120 ms, and from the fourth (which blocks?) nothing came back again. Play said "The unit did not answer in time."; Try again at 05:46:43; the wire went quiet at 05:46:46.8; Report this one second later. The evening before, the same adapter had connected with no Apple screen and answered in 30 ms.
- *THE CAUSE IS NOT KNOWN, and nothing in the log puts it in the app.* Three readers and a skeptic for each went through this log, the 36 other iPhone and iPad logs on file and the native module (12 December 2026). The adapter, the FM9 or iPadOS is the likelier place: an MD-BT01 is powered from the unit's MIDI OUT, Yamaha's own steps are to plug it in with the instrument off and then switch on, and a unit just switched on fits the first connection. A stale pairing fits the first and poorly the second. Another device holding the adapter: unlikely (it connected).
- *A LEAD THAT DID NOT HOLD, so do not repeat it:* that closing Apple's screen within a second of the adapter connecting kills the link. Of 58 trips through Apple's screen in 17 logs only this customer's four hooked an adapter while the screen was open (two worked, two did not); in both failures the silence most likely began while the screen was still up; at the close the app does nothing to the link (chooseAdapter returns early for the same id, and the module's pairingDone only reads the list again); and 5 of 14 connections made AFTER a close in other logs got nothing back either. He was told the lead, and then that it did not hold.
- *WHAT THE APP GOT WRONG, ON MAIN TOO.* A unit that answers and then goes dead was "answering" on every screen until the rig's own check had missed twice, at one a half minute: up to a minute. And the reset card (*Zero bytes is ALSO a stuck link*, below) was only ever raised for a connection that never heard a byte, so here it was never offered: Play had Try again and nothing else.
- *The rule now.* The wire's footswitch watch already knew: three of its questions in a row unanswered put it quiet (bleWire `missedPoll`, an FM3, FM9 or Axe-Fx III; never an AM4). It now says so to whoever listens, once, `{ type: 'quiet', since, ms }`: `since` is how many bytes of any kind came in from the moment the FIRST of those unanswered questions was asked (`missedFrom`), so nought is a line gone dead and anything else is bytes still coming with no answer among them (the phone's own messages back through a THRU plug, other gear, a unit that sends its clock and cannot hear), and `ms` is how long the wire sends nothing (QUIET_MS, 30 s). And `{ type: 'answers' }` once when the unit says anything again. NOTHING IS SENT FOR EITHER. lib/rig `handleEvent`: 'quiet' while the word is 'present' makes it 'silent' at once; 'answers' while 'silent' makes the timed check at once (`watchHand.now`), and its answer reads the unit again as it always did. lib/bleLink `wentQuiet`: with `since` nought, on a connection the unit has answered on, the page is told nothing is coming back BEFORE the rig hears (the one `tellNothingBack`), so Play's note leads with "Nothing is coming back from …" and Fix it step by step, and the Bluetooth page draws the reset card, whose first words are to check the unit is on and has finished starting up. Never for bytes still coming (the plugs line stays), a VP4, a unit on a USB cable or a footswitch picked as the adapter. It comes down when the rig's word goes back to 'present' on that connection (`rigMoved`), on the next connection the unit answers on, or at a new round.
- *A UNIT THAT MAY BE STARTING UP IS LEFT IN PEACE AS BEFORE.* The wire's half minute of sending nothing is for a unit switched off and on (older firmware loses settings with MIDI at its jack while it starts), and the rig's own timed question was never the wire's to hold: it fell once in that half minute, wherever the half-minute check happened to be. It is asked once still, ten seconds on (`watchHand.soon`), or by the timed check that was already out when the wire spoke, so a unit that was only slow is back then; unanswered, not again until the wire's time is up (`quietHold`, `nextWatch`), then a silent unit's ten-second pace as ever. Once whatever the check's own count had reached (the count starts again at the wire's word, so that one check is never the second miss that asks a second time). An independent read found the first cut asking three times in that half minute. THE HOLD IS THAT WATCH'S ONLY: a watch started afresh (the screen back, a new connection, another link) asks at a silent unit's ten-second pace, and no wait for it is longer than the wire said (`quietFor`), whatever the device's clock does.
- *What it costs, known.* A unit that goes quiet and comes back by itself is now "isn't answering", with the card where nothing at all came in, for those seconds, where nothing used to show (report e34c0de0: an FM9 quiet for 8.5 s and back). Back within ten seconds, it is found at the one check; later than that, when the wire's half minute is up, or at once if it says anything. Each such return reads the whole rig again (refreshAll, as a unit back from silence always did), so an adapter that drops answers for a few seconds every minute now costs a flip of the words and a whole read each time: NOT SEEN on a device. A unit switched off on purpose, its adapter on its own power, gets the card within seconds. An anonymous What works note still wants the word held for fifteen seconds.
- *Left, known:* if the unit comes back while the screen is off (the watch stopped), the word stays 'silent' for up to ten seconds after the screen returns, as it did for any silent unit (the hold is not kept across a watch started afresh, so it is ten and not the rest of the half minute); a unit that comes back unasked more than ten seconds into the wire's half minute, with the screen on, is found when that half minute is up, or at any tap that reaches it; and a rig that sends bytes of any kind while its questions go unanswered gets the plugs line and no card, which is the plugs' case.
- *WHAT A SECOND INDEPENDENT READ FOUND, of the first read's fixes (12 December 2026), all fixed, each with a test seen to fail without it.* The hold outlived the watch that set it: the screen off and on inside the half minute, or a new connection made by the card's own "restart the adapter" step, waited out the rest of it before asking, where it had been ten seconds (the one real fault; the wire sends nothing meanwhile, so nothing else would have found a unit that was back). A timed check that had just missed left the rig's count at one, so the check ten seconds on was the second miss and asked again a second and a half later. A device clock set back while the unit was silent could park the watch for the size of the step. Two misses just before the screen went off and one as it came back were "three in a row" (the wire's count starts again with each spell of watching now: `startPolls`). And the tests did not hold two things they claimed: that bytes arriving while the FIRST unanswered question is still out are counted, and that the hold is the wire's own figure and not thirty seconds written twice. THE LESSON AGAIN: every one was in what the fix for the first read added.
- *Held by* test/bluetooth.mjs (the wire's two words on the real wire against a pretend unit; the link's card on its bench: told once, before the rig hears, not for bytes that were no answer, a cable or a footswitch, down on the same connection) and test/mobile.mjs (the real rig: 'silent' at once with nothing asked, one check ten seconds on and none again inside the wire's half minute, a unit back read at once, only from 'present', never a second check beside one out). Thirty-eight deliberate breaks, each seen to fail; three readers and a skeptic for each went through the first cut, two more and their skeptics through its fixes, and what they found is above.
- *Found on the way, NOT CHANGED:* Play's "The unit did not answer in time." is also shown for a read the wire never sent (held while quiet); "[link] up — Play is live again" is logged over a connection that has heard nothing; the wire's quiet line says "nothing is sent for 30 s" while the rig's own preset check still goes; "[update] … says nothing about its update" is logged about a Bluetooth adapter's name on 2.4.6 (not looked for on main).
- *NOT KNOWN, AND FIRST TO READ IN HIS NEXT LOG, which will be from a 3.0.0 copy:* whether 3.0.0's own connector (`Rejoiner`) finds an adapter the player has RENAMED. It looks for the kept adapter by name with CoreBluetooth, and the name kept is CoreMIDI's, which is the one he gave it; CoreBluetooth may still call it MD-BT01. Read "connecting the adapter with no screen" and what follows it. If it never connects by itself there, the cure is native (match by the kept identifier first, or by either name): a build, his yes.
- *No update reaches that customer* until the App Store has 3.0.0 and he installs it: the App Store's 2.0.0 copies stopped at update 2.4.6. What he can try meanwhile, said to Justin: pull the adapter's two plugs out of the FM9 for a few seconds and put them back with the FM9 already on, then Look for the adapter again; and forget it in the iPad's Settings, Bluetooth, if it stays dead.

**RELEASE DAY FOR 3.0.0 WAS 12 DECEMBER 2026, the day of the build.** "Yes, release 3.0 now on both Android and Apple" (Justin, about an hour and a half after the builds finished, having run the iPhone build on his iPhone 17 Pro Max, iPhone Duo and Apple Watch Ultra 2, all on 27.2.1; asked first, in plain words, that it sends Android to Google's review for all customers and points over-the-air updates at 3.0 copies only). ONE pull request, as docs/app-store.md's *Submission day for 3.0.0* step 4 lists it: the three patches into main in the README's order (scripts/apply-pending.sh; no patch brings a package, so no `npm ci` and no notices change), the app's number to 3.0.0, the patch files and next-store.json deleted, the README's table emptied, test/bluetooth.mjs holding only the new permission sentences, What's new's 2.3.5 line worded "From version 3.0.0 of the app (2.3.5 on TestFlight)" with one new line for the iPhone, and the privacy page's first words about a watch (below). THE RECORDED FINGERPRINT WAS WRITTEN BY HAND FROM THE BUILD'S OWN RECORD (mobile/fingerprint.json: ios 51fc6f1b…, android d0ced8b5…, watch 34149f04…), NEVER BY `npm run fingerprint -- --write`: a fingerprint measured in this session's working copy is not GitHub's (it said both phones "moved" against the build's own values, with the same tree the testers job on GitHub had just called the build's own). The proof is on GitHub in two places: web.yml's `testers` job on the pull request BEFORE release day's (#1025: "the 3.0.0 build's own" for ios, android and the watch, measured there with the patches in), and mobile.yml's `check` job on release day's own pull request, which measures the patched main and has to say Unchanged against the recorded file. No step TWO this time: nothing that was his account's opens with 3.0.0 (Play's views, the hold menus and the Duo's extras stay his, and the review notes say so). From that merge main's updates reach 3.0.0 copies only (TestFlight build 35, Play's version code 18 once it is in production, and the public apk-v3.0.x files); every merge publishes once again; Google Play's 2.0.0 copies and the iPhone's 2.3.5 TestFlight copies keep update 2.7.27 until their owners take 3.0.0. NOTHING IS WAITING in docs/pending. STILL HIS: Add for Review in App Store Connect (the age rating's two new questions both No); the Android release in Play Console from the library, with App access and the release notes (docs/play-console/sheet-2-release.txt, for GrokBot); public/store-versions.json on each store's live day, not before; then the watch (docs/wear/README.md).

- *What the merge did* (#1026, main f9f2ed2, 12 December 2026, 08:4x UTC): the update published ONCE, at the build's own runtimes (ios 51fc6f1b…, android d0ced8b5…), to production and preview; computer release v3.0.0 (it carries the privacy page); apk-v3.0.0; wear.yml's push run only builds (its `send` job runs by hand with Send ticked). Sheet 2 went to him the same hour. STILL HIS: Add for Review on 3.0.0 in App Store Connect, and sheet 2 handed to GrokBot, whose report says what Google holds.
- *The privacy page names a watch since release day* (public/privacy.html, "A watch talks only to your phone.", under What is never collected; inside the computer app, so it made a computer release): both watches, what the phone sends (the preset's number and name, the scene names and which is on, the pedals and whether each is on, with their channels and colours, the tempo, the tuner's note while the tuner is open, a held pedal's knobs; and, since a second read found them sent and not said, the metronome with where its beats fall and the watch settings chosen on the phone), that the watch sends back taps and turns and, by itself, a note that it is open and which features its version has (its hello and its 20-second check-in), nothing of the account, the road between the two (Bluetooth, or Wi-Fi or a cellular connection when they are apart, on a Wear OS watch through Google's own servers), never the app's servers, that a report's log notes what the watch asked for, and that each keeps the last picture until the next replaces it. NEVER "nothing is kept", never "encrypted", NEVER "the builder never sees it" (lib/watchBridge writes every watch command into the debug log, which goes with a report: the first cut said it, and an independent read caught it before it went out), and NO APPLE SERVICE NAMED for the road (Google's Data Layer page says its servers carry it when Bluetooth is not there; Apple's pages say only Wi-Fi or cellular). test/privacy-walk.mjs holds it to shared/watch-link.mjs `watchState`, by every field of a full picture and by the names of everything it can be handed: A NEW FIELD IN THE PICTURE FAILS THAT TEST until the page's sentence has been read again. Google Play's Data safety answers are read again with the watch's own release (sheet 3).

**THE 3.0 BUILD PAIR WAS STARTED ON 12 DECEMBER 2026, 05:44 UTC (mobile.yml run 48937835410, from main 7d130d4 at 2.7.23), FOR TESTERS FIRST.** iPhone build 35 (Expo build 1647094b…, to TestFlight) and Android version code 18 (Expo build 4c28950e…, to Google Play's internal testing track), store version 3.0.0, with the three waiting patches put in on the runner and nothing committed. The same tree had been compiled free on GitHub first, all green (duo.yml's `launch`, android-minified's `r8`, wear.yml, watch.yml's `iphone`). UNTIL RELEASE DAY, THE SAME DAY (the paragraph above), docs/pending/next-store.json was there again, so every merge published twice (main's own update for the store copies, then the testers') and web.yml's `testers` job held every pull request to the build's fingerprints; and the app's own number on a test copy was the update's (2.7.x), where TestFlight and Google Play showed 3.0.0. December's count: 13 iOS and 13 Android left (docs/expo-builds.md). THE PHONE'S INTERNAL TESTING TRACK IS NOT USED, on his word the same day ("I don't want to do an internal testing track": *No internal testing track for the phone app*, near the top). It was paused in Play Console and stays so; Android 3.0.0 goes to production on release day, with no second build. BOTH BUILDS FINISHED ON EXPO THAT MORNING (the iPhone's at 05:48 UTC, Android's at 05:58), each sent on by Expo itself when it finished (auto-submit). WHETHER EACH SUBMISSION WENT IS NOT IN EXPO'S TOOLS, which give a build's state and not its submission's (it is read through Expo's GraphQL API instead: *No internal testing track for the phone app*, near the top, has the query). The iPhone's also shows in the store-text workflow's unticked "A new version's texts" run for 3.0.0, which looks build 35 up in App Store Connect: "build 3.0.0 (35) is VALID" (run 48942144977, 06:33 UTC the same morning), SO THE iPHONE BUILD REACHED TESTFLIGHT. That run also said 2.3.5 (PREPARE_FOR_SUBMISSION) would be renumbered to 3.0.0, and that the third note swap was missing: the notes Apple holds on 2.3.5 have the developer sentence in its short form (ending "checked by the server."), so that swap's left side is the short sentence since 2.7.26 (docs/app-store.md, Submission day, step 5). THE 3 DECEMBER ADDITIONS TO store/app-store/2.3.5.json NEVER REACHED APP STORE CONNECT (its notes there are the 25 November ones; that file's note pair is taken out again so the record is what was written). With that, the 3.0.0 changes were run here against the notes exactly as Apple holds them (2,385 bytes, links put back at their own length): all five apply and the result is 2,445 bytes, the size docs/app-store.md gives. store/app-store/3.0.0.json's build is 35, and its Tested on line is his since the same day ("I tested on an iPhone 17 pro max, iPhone Duo and watch ultra 2 all on 27.2.1": "Tested on: iPhone 17 Pro Max and iPhone Duo, iOS 27.2.1; Apple Watch Ultra 2, watchOS 27.2.1."), so no placeholder is left in the file. THE UNTICKED RUN FROM MAIN at 2.7.26 (run 48945200733) said every note change "changed", build 35 VALID, 2,445 bytes of 4,000, no placeholder. WRITTEN TO APPLE THE SAME DAY, on his go-ahead for that one run (run 48946243773: the version renumbered from 2.3.5 to 3.0.0 keeping its notes, build 35 attached, What's New and the notes written and read back the same; a Show run after it, 48946305595, has 3.0.0 in preparation with them). Never Add for Review, which is his, with the age rating's two new questions both No. Android's submission is read from Expo's own record (*No internal testing track for the phone app*, near the top: it finished, on the internal track). RELEASE DAY FOLLOWED THE SAME DAY, on his word (the paragraph above; Android into a Production release from Play's library, by sheet 2). Still to come: the watch's send (wear.yml, `send`) once Android 3.0 is live on Google Play.

**3.0 WAS COLLECTED from 11 December 2026: the next store version on both phones, with an Android (Wear OS) watch app. Nothing was built until the final review was done and he said go (12 December, above).**

> "Yes, I want to do a new build, but I wanted to release it as 3.0 with the the NAM for FM9 updates and then, yes, let's do the 3 fixes and things that you said you could do on your own. Let's get all that done and then let's do a final review before we release the 3.0 version to both android and iPhone." And: "One last thing I want to build out the android watch support. and I would like that released in the 3.0 version as well." (Justin, 11 December 2026)

- *3.0.0 has his word as the STORE version of the next build pair*, the way 2.0.0 was done: mobile.yml by hand, platform `all`, profile `production`, Send ticked, "Build the next store version", the store version box at 3.0.0 and Android's testing box (testers first), then release day on his word. THE UPDATES KEEP THEIR OWN NUMBERS (2.7.x, 2.8.x) until release day's pull request: main is not bumped to 3.0.0 before it.
- *His order:* everything built first, then a final review (Apple's guidelines as they are that day, the store texts, every waiting patch applied and compiled, the app read whole), then the builds. "I want to do a new build" is the plan, NOT the go: the yes for the build pair is asked for after the review, in words, as for every build.
- *docs/pending held three patches until release day (12 December 2026, when they went into main and their files were deleted), applied in this order*: `midi-on-main.patch`, `purpose-strings.patch` (the two permission sentences, 2.7.19) and `wear-link.patch` (the Android phone's half of the watch, 2.7.20). `midi-on-main.patch` first (the iPhone's MIDI made on the main thread by the module itself, and the module's own connector handing its connection to iOS's Bluetooth MIDI driver: docs/pending/README.md has the whole of it). It is the lasting cure for *Why an iPhone could not find its adapter after the app restarted itself*; the fix by update (2.7.9) stays under it. IT COMPILED ON GITHUB on 11 December (duo.yml by hand on main at 2.7.17, run 48858585942, and the patch has not changed since); not seen on a phone. AND AGAIN WITH ALL THREE PATCHES IN, on main at 2.7.20 (abdc8d3, run 48886407503, 11 December 23:01 UTC, green): the iPhone app compiled with Xcode 27.1, started on the simulator and passed its checks with midi-on-main and purpose-strings in (wear-link is Android's, and compiled in android-minified's r8 job on #1018). If a patch changes before the build, run duo.yml by hand once more.
- *What he listed for it:* NAM on the FM9 (out by update already), the backup-before-save race (2.7.16, a computer release), the six small fixes from the 9 December log, more of Play's views for the Duo, the Fold and iPads (his account's), the AM4's volume for everybody (2.7.14), the second trial email (2.7.15), and the Wear OS watch app.
- *THE FINAL REVIEW WAS 11 DECEMBER 2026, against main at 2.7.20* (four readers, each checked by a second: the build's own steps, every store text, the watch as a customer and as Google's reviewer meet it, and what a 3.0 copy is on its first launch). What it settled: the three patches apply in the README's order with no file touched by two, and move what they should (midi-on-main the ios line, purpose-strings both, wear-link android; none the Apple Watch's hash); 3.0.0 passes the store-version script and opens every gate keyed to a store version; nothing in the described run reaches Google Play production; the watch's version code (350300000) cannot meet a phone's; every claim in the review notes and What's New is true for an account that is not his; no VP4 and no other platform in anything for Apple; the demo feeds the watch once the switch is on (read from the code). What it changed, in 2.7.20: the photos permission sentence names a video too (a report can carry one); the store job refuses a text with a bracketed placeholder left in it (the Tested on line would have gone to Apple as "[iPhone model]") and, where the new version is not there yet and another is still in preparation, gives THAT one the new number and keeps the notes on it (App Store Connect holds one version in preparation at a time, and 2.3.5 was never sent: he no longer has to renumber it by hand, though he can); What's New says the looper, modifiers, cab picker and the unit's click are on an FM3, FM9 or Axe-Fx III; the watch's words for Google Play are in one file (store/google-play/wear-drafts.md; a second App access draft had a demo path no reviewer could follow); Google Play's public release notes for the phone say nothing of a watch; the Play description's path to Colors is Settings → Play screen → Colors (in the repository; sent only on his word). docs/app-store.md, *3.0.0*, has what is left under its three marks and its steps.
- *FOR THE BUILD ITSELF:* tick keep_packages (seven Expo packages are behind Expo's newest patches, and without the box the run stops at expo-doctor with no slot spent; never line them up in this build). The first pull request after it writes a December section in docs/expo-builds.md (with a "Left this month" line from his own count) and docs/pending/next-store.json; measured on main at 2.7.20 with the three patches in, and good only while nothing native moves before the build: ios 6976f477a905ba0657fe8816750b23c06306412e, android 14143ee77e37c1cb1d0dc7bf0e2c4e06476b20c3, watch 34149f047fb13102c37a1ab690c8a43303dc8cf5. (In these worktrees `npm run fingerprint` gives wrong hashes because node_modules is a link; the reader measured in a real copy.) THOSE TWO PHONE FIGURES WERE NOT THE BUILD'S (12 December 2026): Expo's own record of the pair is ios 51fc6f1baf65d5a5a3402298158c2fa4b4d55daa and android d0ced8b502f76355cfd0259f580916939f907907, which is what docs/pending/next-store.json holds. So a fingerprint measured here is not GitHub's even in a real copy: believe only a build's runtime version on expo.dev, mobile.yml's `check` job and web.yml's `testers` job.
- *RELEASE DAY'S MERGE WAS HIS TO TIME, AND HE TIMED IT: merged on the day of submission, 12 December 2026 ("Yes, release 3.0 now on both Android and Apple"), so Google Play's 2.0.0 copies and TestFlight's 2.3.5 copies keep update 2.7.27 until their owners take 3.0.0.* The choice as it was put to him: merged the day he submits, as at 2.0.0, every Android 2.0.0 copy and TestFlight's 2.3.5 stop taking updates for as long as the reviews take; merged once both stores have approved, they keep taking fixes until then, and the 3.0 builds (the reviewers' included) take the testers' second update either way. The second is the kinder one. Its checklist is docs/app-store.md's step 4.
- *The iPhone's 2.3.5 was never sent for review*: on 11 December the App Store still showed 2.0.0 (so its iPhones are still on update 2.4.6, as since 25 November), and build 34 is on TestFlight. 3.0.0 takes its place; its texts start from store/app-store/2.3.5.json and what is live.
- *December's builds:* no row from this project yet in docs/expo-builds.md when this was written. The allowance (15 for each phone a month) is the Expo account's, and his other app's builds come out of it too, so his own count is the one to plan by: ask it with the build.

**The next build pair is being collected, and NOTHING IS BUILT until he
says so.**

> "Before doing another build, let's make sure we have any native change
> set up that we want done first." (10 November 2026) And, the next day:
> "Don't build anything yet. I'm still going through the Watch to see if
> there's any other tweaks I want you to make before we do another build.
> And if there's any other native changes to make to the iPhone app."

So native work goes into docs/pending as it is finished, and the build is
asked for once, when he says the list is whole. NOTHING WAITS THERE NOW:
these four, and play-internal, went into main on release day for 2.0.0 (17
November 2026) and are in the 2.0.0 builds. What each one is, as it was
written while it waited:

- **phone-turns** (above): a phone may be turned on its side on Play.
- **watch-page-order** (11 November 2026), everything he asked of the
  Apple Watch that day, in one patch that moves the watch line only:
  - *Which pages, and their order.* "Can we add a way for a user to select
    which order their pages show up in on the Watch app?" and "Yes, add
    hiding pages." Chosen on the iPhone (Settings → Apple Watch → Watch
    pages: Move up, Move down, Hide, Show; one page always stays), sent in
    the picture as `pages` and `hidden`, repaired by one rule on both
    sides (shared/watch-link.mjs). The watch opens on the first shown.
  - *A fifth page, Tempo*: the BPM, Tap, and a switch for the wrist's
    metronome. He thought the watch had tap tempo already; it only tapped
    the beat. "OK, well let's add that as well then." Tap is Play's own
    `tapTempo()` and nothing else; where Play has no Tap, the watch says
    Play's sentence.
  - *The metronome lights the edge of the watch* (12 November 2026): "I
    also wanna make it so the watch can do a light up type function as
    well on the metronome ... have the watch outside edge flash with the
    same as the tempo." A soft green line round the edge of the screen on
    every beat the wrist's metronome taps, over every page, taking no
    touch. No switch of its own: it is part of the wrist's metronome,
    which still runs only while the metronome is on on the iPhone.
  - *The tuner page says what it is and what a tap does.* "Where it says
    tuner on I feel like that means it on." He picked mockup B
    (docs/watch/tuner-start-stop.png): "Off" with Start tuning, then Stop
    tuning. Never "Tuner on" / "Tuner off" as a button's words again.
  - *Tuner stays on when you swipe away*, a switch on the iPhone, off by
    default: "Some people wanna play while their tuner stays up on their
    screen." Hiding the Tuner page still stops it.
  - *A check-in* (`here`, about every 20 seconds while the watch app is on
    the watch's screen) that keeps a locked iPhone's app awake by renewing
    the existing 25-second wake: "Yes, add that to the build." No
    background mode, no native iPhone change. Over Bluetooth a phone kept
    awake this way still does not see a scene changed at the unit.
  - *Quick edit on a held pedal* (12 November 2026): "On the watch, we
    have pushed to hold on the channels to switch amps. Can we set up quick
    edits on that as well? And change the name to hold to quick edit?" and,
    of three mockups, "For the watch, mock up B"
    (docs/watch/quick-edit-list.png). Where the iPhone offers it, the line
    under the pedals reads "Hold a pedal for quick edit." and a hold opens
    the channels in one row over a list of the block's knobs; a tap picks
    one and the Digital Crown turns it. OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then)
    (`WATCH_QUICK_EDIT_FOR_EVERYONE` in features.js, true), and only
    where Play's own hold pop-up carries knobs (`popKnobsOn`: Edit's door,
    never a VP4). The knobs are Edit's: listed by lib/watchQuick, read and
    written by lib/watchQuickEdit through `blockParams` and
    `setParamConfirmed` and nothing else, so a block's Level is never on
    the wrist and nothing is saved. Where it is not offered the watch says
    "Hold a pedal for its channels." and opens the channel picker it
    always did. It opens to everyone when he says so, with its What's new
    line (`only: 'ios'`) in that pull request.
  The iPhone's half is merged and inert: its Settings rows and the new
  picture fields show only once the paired watch's hello says what it
  knows (mobile/src/lib/watchPages.js), which no watch does before the
  build. The Swift has never been compiled; watch.yml, started by hand
  with "Apply the watch patches waiting in docs/pending first", compiles
  and tests it for free.
- **bluetooth-done** (14 November 2026): a Done button on Apple's
  Bluetooth MIDI Devices screen. "Can we have this screen have a button
  that says done? All it says now is edit, which is confusing to people"
  (his picture, iOS 27.2.1). The build has always put a Done there; on
  iOS 27 Apple's screen takes it off again, so the sheet showed only Edit
  while every sentence in the app said "then Done". The patch draws
  Apple's screen inside a screen whose bar is the app's own (`PairingHost`
  in FractalBleMidiModule.swift): Done top right (the word, not the
  system's tick), Edit on the left. It moves the ios line only. THE WORDS WENT OUT BY UPDATE (1.90.60): on iOS
  26 and later (26, since that is where the system's Done became a tick),
  in a build that does not answer `pairHasDone`, the app
  says "then swipe that screen down" (lib/bluetooth `appleDoneGone`),
  which has always closed that sheet. The line under a button is two lines
  at most, so that sentence is kept to 88 characters (a test holds it). Never write "then Done" about
  Apple's screen in a sentence of its own again: use `appleScreenOpens()`
  or `appleScreenHint()`, which know (and which ask the device only when
  they are drawn: a customer Bluetooth is not open to is asked nothing).
  AND A BAR BUTTON THAT MUST SAY A WORD IS NEVER A SYSTEM ITEM: since iOS
  26 the system's Done, Cancel and Close items are drawn as symbols (a
  tick, a cross). The patch's Done is a titled action for that reason;
  its first version was the system item, and the two reviewers of the
  patch caught it before a build was spent.
- **tone3000-in-app** (14 November 2026): TONE3000's page inside the app
  instead of in the browser. "Have you built out the built-in tone 3000
  into our app so you don't have to go to Safari?" Three packages and
  none of the app's own code, which is already in the tree and waits for
  them (the TONE3000 notes above have what each piece is for, and why the
  secure storage's plugin is never listed).
  It moves the android and ios lines. His account only, as the card is.
- **Not in, by his word:** a second screen and home-screen widgets ("go
  ahead and skip the second screen and the widgets for now").
- **Offered, not yet answered:** keyboard and foot-pedal keys, lining the
  Expo packages up, the photo permission sentence naming the profile
  photo.

**The metronome's flash round the edge of the screen is a choice: built
12 November 2026, OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then).**

> "Also on the metronome, can we set it where it can run the metronome on
> the device and the phone at the same time or either one? And then on the
> phone have an option for the screen to flash somewhere like the outside
> edge of the screen." (12 November 2026)

The first half was there already and he was told so: Settings → Metronome
→ Where it clicks is Unit, the device, or Both (shared/metronome.mjs;
only the device over Bluetooth, on an AM4 or in the demo, where the app
cannot switch the unit's click). The edge of the screen had always flashed
with the device's own click (components/MetronomeBeat). What is new is the
choice (mobile/src/lib/edgeFlash.js, which imports nothing): a switch on
that page, Flash the edge of the screen. Off, the click and the tap carry
on unlit. On with the click on the unit alone, the edge lights on every
beat and the device makes no sound and no tap, and opens no audio.

- **The switch** is `METRONOME_FLASH_CHOICE_FOR_EVERYONE` in
  mobile/src/lib/features.js, true since 2.0.1 (false until 17 November
  2026): until then the choice was drawn for his account only, and for
  every other account the edge flashed with the device's own click and
  never without it, whatever the device had kept. It opened on his word
  that day, with its What's new line.
- **The light keeps the unit's tempo, and its beat only where the unit
  sends one.** A unit does not answer "where is your beat": the app can
  read its tempo and nothing more. So the light and the unit's click can
  be part of a beat apart, and the page and the volume pop-up say so where
  the unit clicks ("The light keeps the unit's tempo, not its exact
  beat"). Never say a press of Tap starts them together: the words said
  that until 16 November 2026 and it was never true. Tap works the tempo
  out on the device and sends the unit a NUMBER (lib/tempo), so the unit's
  beat stays where it was.

  > "The metronome is not matching up properly into the sound coming out
  > of speakers. There's a delay." (16 November 2026, the light on his
  > account against his Axe-Fx III's own click, through the Pi)

- **The device's beat on the unit's own beat: built 16 November 2026, OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then)** (`BEAT_LOCK_FOR_EVERYONE` in mobile/src/lib/features.js,
  true since 2.0.1 (false until 17 November 2026)). A gen-3 unit with Send Realtime Sysex on (Setup → MIDI/Remote)
  sends one short message on its tempo's beat. Where the player has the
  unit's click picked (Unit or Both: over Bluetooth the app cannot switch
  the unit's click, and it may be clicking all the same, switched on at the
  unit) on an FM3, FM9 or Axe-Fx III, the device listens for that beat and
  moves its own onto it:

  - **Through the computer** the computer app notes the moment each beat
    arrives and answers GET /tempo/beat with how long ago the last one was
    (ForgeFX server/src/unitBeat.ts, pinned at a32e129). The phone times
    its own question, so the beat fell in a WINDOW between "asked − age"
    and "answered − age" on the phone's clock: always true however lopsided
    the road, and as narrow as the round trip was quick. Every window is
    joined with the ones before (mobile/src/lib/beatLock.js `joined`), so
    the belief narrows. A few questions quickly, then one every six
    seconds. A computer app from before the answer existed answers with
    its WEB PAGE, not an error (its not-found handler sends the page for
    any address it does not know): that, a 404 or a 501 is said once
    ("Update the computer app") and asked again in ten minutes.
  - **THROUGH THE COMPUTER IT IS RARELY SURE ENOUGH TO SAY "IN STEP".** The
    relay is the internet, and a window is half the round trip wide each
    side (plus 10 ms for the computer hearing the beat): two clocks cannot
    be told apart better than that, whatever is done. The beat is still
    moved to the window's middle, which is where it most likely is (out of
    step only by how lopsided the road is); the words go on saying "can be
    apart" unless it is known to within 20 ms (`inStepMs`). Over Bluetooth
    or the cable it is (about 14 ms).
  - **Over Bluetooth or the USB cable** the beat reaches the device itself:
    bleWire hands it on (`{ type: 'beat', at }`), the store passes it to
    lib/beatBus, and lib/unitBeat weighs one every two seconds. Never for
    400 ms after a tap the device sent (the same message comes back as its
    answer), and never from an AM4 or a VP4. (The first cut gated the
    follower on the app being able to switch the unit's click, which over
    Bluetooth it never is, so this road was never reached.)
  - **NO ONE WINDOW IS BELIEVED ALONE** (lib/unitBeat `take`). The first is
    believed when a second agrees with it; one that disagrees with what is
    believed is kept aside, asked about again at once, and believed only
    when another agrees with it (the unit's beat moved: a tempo tapped at
    the unit) or forgotten when another agrees with what was believed (a
    beat the computer heard late). Two windows that miss by any amount are
    a disagreement: the drift of two clocks is in a kept window's doubt
    already. Two wide windows can overlap in two places a beat apart; then
    the narrower stands alone (`joined`; the first cut narrowed onto the
    wrong one, half a beat off, under "In step"). No window wider than a
    quarter of a beat each side is used (`widestOfBeat`).
  - **The move** (lib/metronome `usePhoneClick`): what the device's beats
    are counted from shifts by the least that puts the click HEARD (its
    lead after the beat, shared `flashLead`), or in silence the light, on
    the unit's beat. Before the first click, at once; after, A LITTLE EACH
    BEAT, a tenth of a beat at most (`slewOfBeat`, lib/beatLock `slewPart`),
    so no beat is ever dropped, doubled or jumped: a few beats a little long
    or short. (The first cut moved the count at once, and a small move just
    before a click dropped that click.) A move under 8 ms is not made.
    "In step with the unit's beat" is said in place of the "can be apart"
    sentence (lib/edgeFlash `apartOrInStep`) only while a window has come
    in the last twenty seconds (timed from that window, not from when the
    light caught up), it is known to within 20 ms, no more than 20 ms of
    the move is left, and the belief is SURE: a window at least two seconds
    after it was formed has agreed with it without moving it
    (`sureAfterMs`, `inStepWith`). Two answers that only agree with each
    other are what a device keeping a tempo a little off the unit's looks
    like (the unit tapped to 122 at its footswitch, the phone still on 120
    through the computer): the light is pulled back every six seconds and
    drifts up to a tenth of a second between, and the words never say in
    step (an independent read caught the first cut saying it). A belief or
    a window aside older than twenty seconds is forgotten, so a single late
    answer after a long silence is never believed alone.
  - **Nothing is sent to the unit for any of it.** A unit that sends no
    beat changes nothing, and the log says why once ("the unit has sent no
    beat (Send Realtime Sysex may be off on it: Setup → MIDI/Remote)").
  - **NOT SEEN ON A UNIT.** Whether his Axe-Fx III sends the message down
    its USB port at all, on every beat or only a bar's first (the note of
    Fractal's third-party MIDI document in test/bluetooth.mjs has it sent
    on each down beat; either lines up), and how near its own click, are all unknown until his log says "the unit's beat is heard
    through the computer". So no word in the app promises it: "in step" is
    said only while it is so. If no beat ever comes through the computer,
    the next thing to try is not more listening: it is a way to line them
    up by hand.
  - **It opens with the switch**, in a pull request with its What's new
    line, when he has seen it line up. The computer half needs nothing
    switched: it only answers what it has heard.
  - Held by test/beat-lock.mjs (the rules and the follower, run), the click
    bench in test/mobile.mjs (the real click moved by the real follower),
    test/bluetooth.mjs (the wire handing the beat on) and ForgeFX
    test/drivers/unit-beat.test.ts.
- **The sound is a choice of four, with Off among them: built 16 November
  2026, OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then), behind the same switch.**

  > "Additionally, add a feature where you can either have sound on,
  > sound off, or you can have it flash on the phone with sound or flash
  > on the phone without sound on the phone only with sound playing on
  > the phone, or on the device only playing with sound." (16 November
  > 2026, with the volume pop-up's Metronome section on screen)

  Every one of those was there but one: the flash with no click
  ANYWHERE. With the metronome on something always made a sound. So the
  volume pop-up, under Metronome on, has one row for the sound (Off, the
  device, Unit, Both: only Off and the device where the unit's click
  cannot be switched) and the flash's own switch, and Settings →
  Metronome has No sound as the first of Where it clicks. Each of his is
  a pair of those two.
  - Off is kept on the DEVICE (`fractal.metronome.sound`, lib/edgeFlash
    `QUIET_KEY`), never in shared/metronome.mjs, which is inside the
    computer app: no new place, no computer release, and the watch is
    told what it always was. Picking it does three things: the device is
    held silent (`deviceSounds`), the place is set to the device, so the
    shared rule tells the unit to stop clicking by the road it has always
    used, and the flash is switched on, being all that is left.
  - **Off is only ever kept with the place on the device.** Off sets the
    place there everywhere, so it REPLACES a saved Unit, also over
    Bluetooth or on an AM4; and any place picked lets go of Off, whoever
    picks it and from whichever page (`setMetronome` does it for a
    `where`; the picker goes past it through `change`). So the setting
    never asks the unit to click under a lit Off, and nothing else has to
    ask whether it is quiet: the unit's half is the shared rule's alone.
    (What the unit DOES is another matter where it refused, or cannot be
    switched: see the two points below.)
  - Both pages go through `setMetronomeSound` (lib/metronome.js), so they
    cannot disagree. Off is read only for an account offered the choice
    (`useEdgeFlash().quiet`): a device handed to another account clicks.
  - **A unit that did not take its switch is asked again** when the same
    pick is pressed again: Off again, the same place again (`untold`,
    lib/metronome.js, for every account). The setting is kept before the
    unit is written, so a second press changed nothing and used to send
    nothing: Off lit, the unit clicking, and "the unit didn't take it"
    gone. ONLY a pick, a press that names the place: the switch and "Tap
    on the watch" ask nothing of the unit while its half does not change,
    and writing it from them would undo a click somebody had since
    switched at the unit by hand (the first version of this did exactly
    that, and the second review caught it). And it is forgotten as soon
    as the unit takes a switch from anywhere, its arriving included.
    A unit that refused Off and is not picked again keeps clicking under
    a lit Off, and the words "the unit didn't take it" go at the next
    press of anything on that page (a press of the switch included, which
    sends nothing) or when the page is left: the retry is the player's to
    press, on the same pick.
  - **Where the unit's own click is out of the app's hands** (over
    Bluetooth, on an AM4, a unit with no switch) Off silences the device
    and nothing else, so the line says "No sound from this phone" and how
    to switch the unit's own click off, never a bare "No sound" over a
    click in the speakers. Not in the demo, whose unit makes none.
  - The words are one rule for both pages (`soundLine`, `placeNote`):
    the light is called apart from the unit's click wherever the unit
    clicks with the edge lit, under Both as under Unit; the device is not
    said to click "with a flash" with the flash switched off; and with no
    sound and no flash it says nothing keeps time. Settings' hint lower
    down leaves out why the unit is not offered while No sound is lit:
    "so the phone keeps time" is not so under a phone that is silent.
  - The pop-up has no scrolling round it (the slider is why), so the
    metronome's part alone scrolls, in what the window leaves
    (`metronomeRoom`, components/Volume): Done can always be reached. On
    a window under 600 tall the row and the flash are not drawn there at
    all and the pop-up is on and off only, as it is for every other
    account. The tempo box keeps to its one switch.
  - It opens to everyone with the flash, by the same switch.
  - Not seen on a phone: the row's fit on a narrow screen, the heights
    and the scrolling are worked out from the theme's numbers, not drawn.
- **Axiom** (justinnewbold/Axiom-Fractal-Grok, which he pointed at) has
  the same three places, Phone / Pedal / Both, and a green light by Tap,
  and no flash round the screen: the edge flash is this app's own.
  Nothing in Axiom was changed.
- **The watch's light** is native, and is in the 2.0.0 build (it waited
  in watch-page-order, above, until release day).
- **Line up the light and click: built 16 and 17 November 2026, OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then)** (`METRONOME_LINE_UP_FOR_EVERYONE` in
  mobile/src/lib/features.js, true since 2.0.1 (false until 17 November 2026)).

  > "Will you make sure everything's in sync properly somehow or have a
  > way for a user to calibrate" (16 November 2026)

  Settings → Metronome has two nudges kept on the device, the light and
  the device's own click (with the tap felt with it), each Earlier or
  Later by 10 ms, up to 200 either way, and Reset (mobile/src/lib/lineUp.js
  has the rules, components/LineUp.js draws them). Nothing is written to
  the unit. A third, the watch's, is kept and drawn nowhere until a watch
  build reads it.
  - **Tap along is offered while the device's beat is HELD ON the unit's**
    (`useBeatHeld()` in lib/metronome, `heldOnWith` in lib/beatLock: a
    sure belief about the unit's beat and the move onto it made, however
    wide the window, AND the unit's beat at the device's own tempo, let go
    of twenty seconds after the unit's beat was last heard), as well as
    Unit or Both picked where the app can switch
    the unit's click, the metronome on and the device keeping its beat.
    NOT "in step" (`inStepWith`, the beat known to within 20 ms), which
    the first cut waited for: through a computer the window is half the
    round trip plus 10 ms each side, so on a road slower than about 20 ms
    there and back it is never in step (40 ms steady gives 30), and Tap
    along was almost never offered, his Pi least of all (an independent
    read, 17 November 2026). The device's beat is moved onto the window's
    middle whenever the belief is sure, and stays there across a stop and
    a start, off only by how lopsided the road is: what a line-up by ear
    is for. Only the words "In step" still wait for 20 ms. THE SAME TEMPO
    IS ASKED OF THE COMPUTER'S OWN GAP, since a sure belief on a wide
    window does not prove it (an independent read, 17 November 2026: a
    device at 121 against the unit's 120, a road 100 ms there and back,
    drifts 4 ms a beat and still lands in the next window, so Tap along
    was offered with the light 50 to 170 ms off and a run saved 50 to 110
    ms where 30 was right). The beat answer carries `gap`, the computer's
    median of its last few gaps between the unit's beats, to a tenth of a
    millisecond and good to about one; the window keeps it, and held needs
    two things of it (`sameTempo`): a whole number of the device's beats
    (one, or up to a bar of eight) fits it within 2 ms
    (`BEAT_LOCK.sameTempoMs`), AND the tempo it says is within half a BPM
    of the device's (`BEAT_LOCK.sameTempoBpm`). The second came after a
    third read (17 November 2026): from about 174 BPM up a whole BPM is
    less than 2 ms a beat, so 201 against 200 got Tap along and a run
    saved a nudge 50 to 80 ms wrong. Half, because both tempos are whole
    BPM as the app reads them. Its cost, measured on the bench at the
    unit's own tempo through a road 50 ms each way: with the computer's
    gap off by about 0.3 ms, Tap along closes about once in ten minutes
    at 200 BPM and about once a minute at 250 (about 16% of the time);
    off by about 0.7 ms, about twice a minute at either, a third to a half
    of the time. Closed, never a wrong nudge. 121, 120.5 and 119 against
    120, and 201, 199, 176 and 249 against 200, 175 and 250 are closed;
    120, 97.4, 200 and 250 on both open, and a unit that sends one beat a
    bar too. Closed for that, the line is the tempo one, though a window
    came, and it stays so while the newest answer's gap is another tempo,
    a window set aside or not (lib/unitBeat take, lib/metronome align). A
    window with no gap (heard over Bluetooth or the cable) is never held;
    Tap along is closed there anyway. The beat lock itself, `sure`, the
    move and "In step" are as they were.
    What made a
    nudge meaningless was NO belief: off the unit's beat the device's beat
    starts wherever it happens to each time the metronome starts, so a
    Tap along there measured one start's gap (saved 170 ms on his Pi's old
    computer app, then +170, -193 and +140 on three restarts). A run sets
    nothing unless every tap came while the beat was held, on one and the
    same beat (`finishTapAlong`, 'moved':
    "nothing was set. Tap along again."). Over Bluetooth it stays closed:
    the app cannot switch the unit's click there and tells the player to
    switch it off at the unit.
  - **Where it is closed, the line says the cause that is so**
    (`tapAlongClosedWords` in lib/lineUp, from what the beat follower last
    learned, `useBeatWhy()`, lib/unitBeat `onWhy`): a computer app too old
    to answer, "Update the computer app to tap along: this one doesn't say
    where the unit's beat falls."; a unit sending no beat, "Switch Send
    Realtime Sysex on at the unit to tap along: Setup → MIDI/Remote."; its
    beats stopped; another tempo; "The connection to the computer is too
    slow to place the unit's beat, so Tap along can't be used." (a round
    trip over about 230 ms at 120 BPM); the computer not answering; the
    device not following the unit's beat at all; and in the first seconds
    "Still finding where the unit's beat falls, so Tap along waits." Only
    the old computer app is told to update, only a unit sending no beat to
    switch Send Realtime Sysex on: an answer whose count is nought, a unit
    that has never sent one. An answer with a count and no age or gap yet
    (the computer forgets the beat for a moment after a tempo tapped from
    the app, and on a new connection) is 'finding', and says still
    finding, never Send Realtime Sysex, which is on. But the computer keeps
    its count, so a unit whose Send Realtime Sysex was switched off after
    beats were heard answers that way for good: after ten seconds of such
    answers with no age (`BEAT_LOCK.findingMs`; one beat a bar at 30 BPM
    gives an age within eight) it is 'none' again and the Send Realtime
    Sysex line shows. The hint says a nudge lines them up
    while the device follows the unit's beat, and with no beat to follow
    the light keeps the tempo, starts wherever it falls, and a nudge just
    moves it that much. While his Pi runs a computer app older than
    1.90.86 (no beat answer), Tap along is never offered there.
  - **What the log says of the tempo, and what a fourth read left (17
    November 2026).** When Tap along starts waiting for the tempo the log
    says so once, with the numbers ("tap along waits: the computer
    measures the unit's beats 300.6 ms apart, and 1 of this device's come
    to 300.0 ms"), and once when they match again (lib/unitBeat take).
    READ THOSE LINES FIRST if he says the tempo line shows at a tempo that
    matches: they say how far the computer's gap wavers on his rig, which
    nothing has measured. If it wavers too much for fast tempos, the cure
    is a gap measured over a longer span on the computer, which is a
    computer release. The fourth read found no fault in the code and one
    gap in the tests: nothing held what starts the ten seconds over. They
    do now (an answer with an age starts them over, and an answer with no
    count never starts them). Left, by that read's own count not worth
    code: a unit that sent one beat in eight at 36 BPM or slower would be
    told to switch Send Realtime Sysex on for one ask after a tapped tempo
    (no unit is known to send so few); exactly one beat heard after a
    forget, and then silence, says "Still finding" for as long as it
    lasts; and at 250 BPM a move of under 8 ms still to make when a new
    answer comes is dropped (`BEAT_LOCK.ignoreMs`, the lock's own rule),
    so a run there can save a nudge one step, 10 ms, off.
  - **Not seen on a phone or a unit:** the page, the pad, the closed
    lines, whether the beat is held through his Pi on 1.90.86 or newer,
    and how a nudge sounds against the unit's click.
  - It opens to everyone with the switch, with its own What's new line;
    the beat lock it needs is `BEAT_LOCK_FOR_EVERYONE`, which has to open
    first or with it, or Tap along is offered to nobody else.

**The preset wheel is gone (17 November 2026). All presets is the list,
and only the list.**

> "Except for the scroll wheel for presets, I wanna just get rid of that
> altogether. That still doesn't work better on the new build. So let's
> just keep the original way that we've been scrolling to select presets"
> (Justin, 17 November 2026, on release day for 2.0.0)

From 11 to 17 November 2026 there was a click wheel beside the list, a
choice in Settings → Play screen → Tiles & scenes, on his account only
(#864 to #870: a ring to run a thumb round, a bar that moved one preset a
notch with a click and a tap, a middle button that loaded it; four
versions in two days, the last one gliding and coasting). No customer ever
saw it, so it has no line in What's new. It is taken out whole: its switch
(`PRESET_WHEEL_FOR_EVERYONE`), its component and rules
(components/PresetWheel, lib/presetWheel, lib/usePresetWheel,
lib/wheelClick), its rows in Settings, its test file, and lib/audioMode,
which existed only so its click and the metronome's did not undo each
other's sound mode. The list's own row was never bent for it ("let's make
sure we don't touch the other ones", 11 November), and screens/Presets.js
keeps the small tidy it brought (one `rowOf`, `emptyRows`, `lastLine`).
The device may still hold `fractal.presetWheel` from his own tries: nothing
reads it. The metronome's two click sounds (mobile/assets/click.wav,
click-pad.wav) were the wheel's too and stay, being the metronome's first.
Do not offer the wheel again; if he asks for another way through the
presets, start from what he says then, not from this.

**Another unit's adapter, the only one connected, is the FIRST thing on
the Bluetooth page (2.1.8, 19 November 2026), for every account.** "I can't
switch over Bluetooth either. See log I just submitted" (report bf90bfd6,
his iPhone on 2.1.6). He stopped Bluetooth on his AX3 (WIDI Master), picked
the AM4 and then the FM3, and tapped Connect eight times. Each time Apple's
screen showed the one adapter connected, the app would not take another
unit's adapter without a tap (the 7 November rule, which stands), wrote
"WIDI Master Bluetooth is offered for the FM3, on a tap", and the tap that
moves it was a smaller button UNDER Connect and its hint, never pressed. A
customer the same morning, one adapter and two units: "couldn't find an
option to change device". Now, with such an offer up, the page says it in a
sentence (mobile/src/lib/offerWords.js `offerNote`), the offer is Connect's
size with the Bluetooth mark and comes first, and Connect under it is
smaller, unlit and says Look for a different adapter (`OFFER_LOOK`). Still
never taken by itself. The words are the phone's own, not shared/bluetooth-gear's,
so no computer release. NOT SEEN ON A PHONE. In that log the FM3's own
adapter (WIDI Uhost) was not connected to the iPhone at all, so if the WIDI
Master was still on the AX3, using it for the FM3 connects to nothing: the
page's "isn't answering" and Use a different adapter are what follow.
AND REPORTS CAN BE READ FROM A CLOUD SESSION NOW: the read-only door answers
(`curl https://biznwrqeckviawjuhvyg.supabase.co/functions/v1/read-reports?latest=5`,
and `?id=<first 8>`; the proxy adds the key). It gives the message, details
and log, not the screenshots.

**A held amp can be swapped for a NAM block: built 19 November 2026
(2.2.6), OPEN TO EVERY ACCOUNT SINCE 2.2.8 (20 November 2026; his account
only until then), on an Axe-Fx III and an AM4. NOT SEEN ON A
UNIT.** "Let's make it so holding the amp button down shows TONE3000 just
like the NAM block when you hold it down. and you can switch out the amp
block out directly to a NAM block. Build that for AX3 and AM4."
- *What it is.* Hold the Amp on Play: over its knobs (or its channels), a
  button, Swap for a NAM block (components/AmpToNam; rules and words
  lib/ampToNam, the unit's side lib/ampToNamHere). It asks first ("Amp 1 and
  its settings leave this preset ... Nothing is saved until you save"), puts
  the NAM block in the amp's own cell or slot, and the pop-up becomes that
  NAM block's with TONE3000's page already open (Stage `openOn`,
  `onSwapped`), where Preview and Get do what they always do.
- *What is sent* is the chain editor's own: the grid read, one block put in
  a cell (lib/device placeBlock), and on an Axe-Fx III the cables into and
  out of that cell again, only those the read after shows gone (chain-move
  `missingJoins`). An AM4 has no cables. The cell is read back before it is
  called in; a NAM block the unit did not take is said, with "load the
  preset again to bring the amp back".
- *Which NAM block:* an Axe-Fx III's first the preset does not hold (206,
  then 207); an AM4's first only (0xD1), and a preset that has one already
  is told to hold that.
- *The switch* is `AMP_TO_NAM_FOR_EVERYONE` in features.js, true since 2.2.8 (false until 20 November 2026). On an AM4
  over Bluetooth the wire places a NAM block only where
  `AM4_NAM_ADD_FOR_EVERYONE` is open too: open the two together. Over
  Bluetooth it needs the chain open there (it is, for everyone) and, on a
  gen-3 unit, reads the preset whole twice or three times: about a minute
  and more over an adapter, with nothing on screen but "Swapping…".
- *NOT KNOWN:* whether an Axe-Fx III keeps the cell's cables when one block
  is put over another (the log's "amp to NAM: cables" line says), and
  everything else about it on a unit. The amp's settings are gone from the
  edit buffer once swapped; nothing puts them back but loading the preset
  again.
- test/amp-to-nam.mjs holds the rules, the order of the calls and the pins
  in Stage; the screens are not run.

**What each knob does is answered over Bluetooth too (2.2.9, 21 November 2026), for every account, on an FM3, FM9 and Axe-Fx III.** Asked what the computer still had that Bluetooth did not, then "yes start those" of two: the "?" under a knob in Edit, and modifiers on an AM4.
- *The "?"* is ForgeFX's answer to GET /help/blocks/<slug> (server/src/help.ts, the codec's curated help, by the unit's own setting numbers). Over Bluetooth or a cable the wire answered "not over Bluetooth", so there was no "?". The phone carries the engine's own answers now: mobile/src/lib/gen3-help.js, GENERATED by scripts/gen3-help.mjs, which bundles ForgeFX's help.ts and devices.ts and RUNS them (`helpIndex` for each profile), as gen3-tools does. A NEW PIN OF THE ENGINE OR THE CODEC MEANS RUNNING IT (`node scripts/gen3-help.mjs <forgefx> <forgefx-midi, built>`); a test holds the commits in the file to the lock. bleWire answers the route for a gen-3 unit with words only: nothing is sent to the unit, so it has no switch. A block the engine has no help for (NAM, the III's other own blocks) is its own 404, and Edit draws no "?".
- *AN AM4 HAS NO SUCH HELP ON EITHER CONNECTION*: the engine's help is the three gen-3 units' only (his AM4 log through the Pi: "GET /help/blocks/nam failed").
- *MODIFIERS ON AN AM4 WERE NEVER THE COMPUTER'S EITHER, so there was nothing to bring over.* ForgeFX's am4.ts says `modBind: false`: its modifier model is data only, and the message that attaches one (CONNECT_MODIFIER) has never been captured. He was told it was a gap, which was wrong. Building it needs a MIDI Monitor recording of AM4-Edit attaching one modifier, then ForgeFX, a pin and a computer release, and the phone's wire.
- STILL THE COMPUTER'S ALONE after this: the looper-at-the-end button in the chain editor, the metronome's Tap along, and a VP4's effects, preset name and landed check. Through the computer whole-number settings still read as fractions (ForgeFX does not read those lists).

**A capture being sent has a bar, a count and how long is left, and What Bluetooth can't do names only what a computer would bring on the unit picked (2.3.8, 22 November 2026), for every account. NOT SEEN ON A PHONE.** "Let's make it more clear when it's sending the NAM file what's happening. Right now it does send it 10 things at a time or something, but it needs to be more prominent on the screen", and "check that what Bluetooth can do and can't do is updated, as it should be able to do everything that the Raspberry Pi can", with his AM4's log over a WIDI Jack (2.3.7; a capture, 130 messages in 32.4 s, kept first try) and two pictures.
- *The card*: components/SentCard takes `sent`, `of` and `left` and, on the busy card with a count, draws the head larger, "53 of 130 parts sent", the percent, a 14 pt bar and "About 19 seconds left"; the old line stays under it with its count cut off. lib/captureLine carries the three through and has `secondsLeft`, `percentSent`, `sentWords` and `leftWords` (pure, run by a test). Tone3000Test's onProgress tells the card every message now, no more than one redraw in 120 ms and always the last (it was every tenth, which over an adapter is a count that sits still for two or three seconds). Through a computer a send is under a second and the card is hardly seen.
- *The page*: lib/bluetooth `computerHas(unit)` says what a COMPUTER has on each unit (volume, looper, click, mods, cabs on an FM3, FM9 and Axe-Fx III only, and since 2.7.2 an AM4's volume for an account it is open to; the Footswitches page on an FM3 only; and the two it still has alone there, `tapAlong` and `looperAtEnd`). BluetoothLimits takes whatever a computer has not got as not missing (`lacks`), draws a line only where `said(line)` (not "Modifiers need the computer." where a computer attaches none; not the cab line on a unit that is not one of the three; an AM4's scene-names line on an AM4 alone), and adds one line on the three gen-3 units: "The metronome’s Tap along, and adding a looper at the end of the chain in one tap, need the computer." His AM4's page had five things on it that no connection has on an AM4; it now lists the speed, the range, the one adapter, and its scene names. THE PURE WORDS IN lib/editWords ARE UNTOUCHED, and so is every switch: this is what the page says, never what the wire does.
- *What his log showed besides, NOT CHANGED (asked nothing of it):* (1) Connect with no adapter kept for the unit waits about ten seconds before the list of two adapters comes up, and he pressed Connect twice (12:52:19 and 12:52:31; 12:54:39): a wait with nothing on the screen to say a search is going. (2) His FM3 through a WIDI Uhost at "weak signal" took 27 s to join, dropped twice in ten seconds ("the adapter went away", once after 0 bytes), and each time the first question went unanswered for 1.2 s ("nothing at all has come back … 0 bytes") and was answered on the second ask, about 3 s after connecting: the Uhost seems to pass nothing for a moment after it connects. A grid read then timed out with 582 bytes and no whole message, and Edit kept "the usual order". (3) After Turn off Bluetooth the first line names the computer that answered first with the unit of the one picked ("the computer is MacBook Pro SG 566 … the computer has a unit — AM4", four seconds before "driving raspberry pi 3"; the same at 12:42 with the Axe-Fx III): a wrong pairing of name and unit in the log, and perhaps in the pill, for those seconds. (4) The MacBook says "update: current" at v2.1.4 while the Pi 3 is at 2.3.7 and the Pi 5 says "ready 2.3.7". (5) One log says "capture slot 007" and the block's read after it "capture slot 6": the same slot, counted from one and from nought. (6) "reading 98 again now the computer's copy has run out", over Bluetooth, where there is no computer. (7) 18 of a capture's 130 messages (112 to 129) are all noughts: the slot's fixed size, sent as Axe-Edit sends it; five seconds of every send over an adapter.

**An iPhone that connects its adapter by itself: WRITTEN 22 November 2026, WAITING FOR A BUILD (docs/pending/rejoin-adapter.patch). NOT COMPILED, NOT SEEN ON A PHONE.** "Listen, we need to do better than just telling people to restart their phone and look for connectors and things like that. They should connect automatically every time." (Justin, the same day, of report 934e02be.) NO UPDATE CAN DO THIS: on every copy out, an adapter reaches an iPhone only through Apple's Bluetooth screen, by hand, and again after every drop. The patch adds `Rejoiner` to FractalBleMidiModule.swift: the adapter kept for the unit is connected with CoreBluetooth (by name, then by the identifier kept from last time), a connect that waits with no time limit, asked again at every drop; iOS's Bluetooth MIDI driver then gives it its CoreMIDI port and the rest is as it was. The phone's half is merged and inert (lib/bluetooth `rejoinsHere`, `rejoinAdapter`, `stopRejoin`; bleLink asks each time it looks and the adapter is not there; only a build that answers `rejoins` is asked). It moves the ios line only; A BUILD PAIR, HIS YES FIRST. NOT KNOWN until a phone runs it: that a CoreBluetooth connection alone makes CoreMIDI list the port (every account of it says so), two adapters of one name, and the first-time Bluetooth question. Nothing connects in the background (no background mode asked for). Android already connects its adapter itself.

**Backups kept ON THE PHONE over Bluetooth or the unit's USB cable: built 22 November 2026 (2.3.9), OPEN TO EVERY ACCOUNT SINCE 2.6.8 (3 December 2026; his account only until then). NOT SEEN ON A UNIT, and NO PRESET HAS EVER BEEN SENT BACK FROM A PHONE.** "OK now go ahead and build the Bluetooth back up for the phones". An FM3, FM9 or Axe-Fx III only (the phone has no whole-preset read for an AM4; its page says to use a computer). On the same Settings → My rig → Backups page, where the device is on Bluetooth or the cable (components/PhoneBackups; rules and every word mobile/src/lib/presetDump.js; storage lib/phoneBackups.js; test/preset-dump.mjs and three tests in test/bluetooth.mjs). *Back up this preset* is the chain's own whole-preset read (bleWire `presetDump`, gen3DumpGrid with `into`), the frames kept as they came: about half a minute on an Axe-Fx III over an adapter. IT IS THE PRESET AS LOADED, unsaved changes included, unlike the computer's keep (as saved). *Play it* (bleWire `presetLoad`) sends those frames back as the computer does (ForgeFX loadPresetBytes): the unit is asked which preset it is on first (silent: nothing sent), THE HEAD IS POINTED AT THE EDIT BUFFER (`toEditBuffer`: a head that names a slot is a STORE to that slot), nothing else leaves the phone meanwhile (the capture's hold, `captureBusy`, with its own words, `busyWith`), and each frame is given the MIDI jack's time to leave (`paceFor`: about a second a chunk over an adapter, 40 ms on a cable). NOTHING IS SAVED BY IT: the page marks the preset changed and the player uses the app's own Save, which writes over the preset the unit is on (the confirm says so when the backup came from another preset). There is no Put back here. THE WAY OUT (gen3Sender `loading`, `dumpShaped`, `loadAllowed`) passes a frame of functions 0x77 to 0x79 only as, byte for byte, one of the frames in hand, and never a head that is not the edit buffer's; both guards were taken out and seen to fail their tests. Kept in the device's storage under `frbackups.*`, NOT `fractal.*` (lib/store reads every `fractal.` key into memory at launch; an Axe-Fx III's backup is some 66,000 characters): five of one preset on one unit, twenty in all, the oldest going. Removing the app removes them. The switch is `BACKUPS_OVER_BLUETOOTH_FOR_EVERYONE` in features.js, true since 2.6.8 (false until 3 December 2026) (lib/bluetooth `backupsOverBluetooth`, the wire's `backups`; lib/useBackups `usePhoneBackups`), and the page itself is behind `BACKUPS_FOR_EVERYONE` (open with it). NOT KNOWN: what a unit answers to each frame (the log's "sent a backup, part n of N" lines and whatever follows them), whether an adapter carries sixteen 3,082-byte messages a second apart, and whether the unit loads it. READ "a backup read:" and "a backup sent to the edit buffer:" FIRST in his log. A send the unit refuses part-way says the loaded preset may be damaged and to choose the preset again on the unit.

**Backups on the phone, through the computer: built 22 November 2026 (2.3.7), OPEN TO EVERY ACCOUNT SINCE 2.6.8 (3 December 2026; his account only until then). SEEN ON A UNIT ONCE (his Axe-Fx III through the Pi 5: a keep, a Play it and a Put back, 26 November).** "Yes, build the backups screen through the computer so both computer and over Bluetooth I can test whatever is needed. And would presets be backed up to the phone or database over Bluetooth?" Settings → My rig → Backups (mobile/src/lib/backups.js for the rules and every word, components/Backups.js, lib/useBackups, test/backups.mjs): the computer's snapshots of the preset the unit is on, or of every slot, newest first (GET /versions, which travels the relay); Back up this preset; and on each row Play it and Put back. NOTHING IS WRITTEN FROM THE PHONE: each ask is a document left in the computer's store (`fractal.pendingRestore.<slug>`), carried out by the computer app's WINDOW and answered there, exactly as the browser on a phone has asked for a Put back for months (src/lib/restoreViaComputer.js; a test holds the phone's document names, times and request shape to it). A Put back always asks first, and the computer keeps what is in the slot as a snapshot before it writes. ONE NEW ASK, `keep` (`{ id, mode: 'keep', slot }`, no version in it): a copy of a slot taken now, AS IT IS SAVED ON THE UNIT, not the unsaved edits (the page says so). It is inside the computer app (restoreViaComputer `keepNow`, `carryOutRestore`, App.jsx's look), so it made a computer release; a computer app from before it passes a keep over and the phone says after 45 s that the computer may need updating. COMPUTER_NEEDED did not move. Backups are kept ON THE COMPUTER'S DISK (thirty a slot), never on the phone or a server. The switch is `BACKUPS_FOR_EVERYONE` in features.js, true since 2.6.8 (false until 3 December 2026). OVER BLUETOOTH OR THE CABLE the backups are kept on the phone instead since 2.3.9 (the section above); what follows was written before that. What it would be: the preset read whole (the phone already reads a gen-3 unit's edit buffer for the chain) and kept on the phone, since there is no computer to keep it; putting one back means sending that dump to the unit, which the computer does (ForgeFX /preset/load) and the phone's wire has never sent. Back up every slot is not on the phone (the relay refuses it, and it is hundreds of reads).

**With a block's knobs open on a big screen, the scenes stay up: the column beside the panel is the scenes over the pedals (2.5.9, 29 November 2026), for every account. NOT SEEN ON A DEVICE.** "This is Split View on an iPhone Duo. The pedals and scenes should be shown on the right side just like in how the normal phone is viewed, so we can still access the scenes not just the pedals the would just be more square" (his Duo opened, 2.5.8, an AM4: Reverb's knobs on the left, four huge pedals on the right and no scenes; and the same preset on the Duo closed). The panel took the scenes' place (Derek's panel, `knobsLane`) and the pedals alone were beside it. Now Stage plans the column beside the panel for both (`laneStack`: lib/squarePlay tilePlan with `stacked`, one over the other only, and `least` 56 in place of 72, `LANE_LEAST`; even counts across first, any count where no even one fits), and draws the scenes over the pedals there in a column of their own (`LaneStack`). Where even that does not fit without scrolling, the pedals alone, as before. On every screen the panel opens on (an iPad, a fold opened), not the Duo alone. The tiles are remounted as the panel opens and closes. tilePlan with neither word said is what it was (a test holds it).

**Every sheet's way out says Done, and its grabber pulls it down (2.5.9, 29 November 2026), for every account. NOT SEEN ON A PHONE.** "Cange the X to "Done" and make it so the screen can be swiped down from the top of the window where the horizontals line is, like a grabber" (with the hold pop-up of an AM4's delay). components/Sheet, so EVERY sheet in the app: the round ✕ is a pill that says Done (44 tall, as it was; faded while a sheet is `locked`), and the grabber takes a pull: the sheet follows the finger down and closes past 90 points or on a flick (`pullCloses`), else springs back; a locked sheet takes none. The pull's handler is made once and reads `onClose` and `locked` from a ref. Only the grabber drags (with a little room under it), never the title row or the page, so knobs and lists are as they were. On Android a sheet inside a Modal has not been seen taking a drag. The Done pill is a change in Classic too, on purpose, so its line was taken out of test/glass-classic.json by hand (the record's `--write` wants the old commit fetched and stops on every file new since; edit the one entry).

**Why an iPhone could not find its adapter after the app restarted itself: the best explanation, PROVEN OFF THE PHONE (two of GitHub's Macs and an iOS 27 simulator), and a fix by update since 2.7.9 (9 December 2026), for every account. NOT YET SEEN ON A PHONE, and one old log does not fit it: the cause is not settled until a phone log shows it.**

> "It did work this time. I had to force close the app and and was having trouble connecting with Bluetooth, AGAIN" (Justin, 9 December 2026, with a log)

- *What the log showed.* Its `began:` line, for the third time: the copy opened from closed at 12:27:45 was on a computer for 34 seconds and has no Bluetooth line at all; it restarted itself for update 2.7.8 at 12:28:21 ("began with a restart from inside the app (1 since it was opened from closed)"); in THAT copy three Connects each ended "nothing was listed after Apple’s screen: MIDI made afresh — a new client, made, 1 ports; then still none", "… a new client, MIDIRestart 0, made, 1 ports; then still none", "ports after Apple’s Bluetooth screen — none". Force closed, the next copy listed WIDI Jack Bluetooth 3.4 s after Connect. THE "1 ports" IS NOT THE ADAPTER: it counts every MIDI destination, and the app's own line, which prints offline adapters too, said none. It is a destination the app's list drops, most likely Apple's network MIDI session; no log names it.
- *THE EXPLANATION.* CoreMIDI keeps a PROCESS's list of devices up to date through the run loop of the thread that FIRST touched CoreMIDI in that process (Apple's header, of MIDIClientCreate: notifications come "on the run loop which was current when MIDIClientCreate was first called"; the module uses the block form, MIDIClientCreateWithBlock, which the check below ran). The module's `devices()` is a synchronous Expo function, so it runs on React Native's JavaScript thread, and BY THE CODE it is the first to touch CoreMIDI: lib/cablePlugIn reads the list as the app starts, for a signed-in account the Bluetooth row is offered to. No log line shows that read (the 12:27:45 run has no [ble] line). A restart from inside the app (expo-updates reloadAsync) ends that JavaScript thread and starts another (React Native 0.86 does so on every reload). From then on the SET of devices that process knows is frozen: an adapter Apple's screen connects never appears, a new client changes nothing and neither does MIDIRestart (the native `renew`, both ways, in three logs), and only a new process mends it. The devices' own properties still change (an offline flag moved inside restarted processes on 13 November), so it is the set, not everything. Apple's own screen showing stale Offline rows, Forget removing nothing (his picture of 22 November) and "it had been connected while the old run could not see it" (19 November) fit a stale view per process, from whatever cause.
- *WHAT THE RECORD SAYS, read by a skeptic set to refute it (35 iPhone and iPad reports, 9 December 2026): WEAKENED, NOT REFUTED.* FOR IT: every stuck copy that could be classified began with a restart from inside the app, and no copy opened from closed was ever stuck (one such run made three MIDI clients, disposed of its ports and ran a MIDIRestart in one process, and still gained its adapter). The customer's report 934e02be (22 November) was restart-begun too: the run before it lasted from 15:53:18 to 15:53:40 with "a new version has downloaded" at 15:53:24, and the stuck run began at 15:53:42.9; the 2.3.4 section's "IT WAS NOT THE UPDATE" is not what that log shows. Two more customer cases (8 and 16 November, store copies 1.89.3 and 1.90.0) have the same shape and cannot be classified; the 19 November process most likely began with a restart at about 20:59:40 the evening before (its start is trimmed from the report). Ruled out as enough by themselves, each by a log: several MIDI clients, the old module's teardown, MIDIRestart, the module's own connector, the 2.0.0 native change, iOS dropping Bluetooth MIDI in the background. AGAINST IT, ONE RUN: 7 November 2026, his iPhone on v1.89.59 (store copy 1.89.3): a run that began 0.3 s after an update downloaded (a restart, inferred: logs had no `began:` then) listed a brand-new adapter twenty minutes later, and the AM4 answered. Either that process had not touched CoreMIDI on its JavaScript thread before the restart (the cable watch came in 1.89.55 by What's new; what it read at launch on that copy is not shown, and this checkout's history does not reach back that far), or a restart is necessary and not enough. Four more restart-begun runs connected to an adapter already in the list at the restart, which fits "the set is frozen". NOT EXCLUDED: an iOS-side stale Bluetooth MIDI session that a new process clears. The lines "connecting the adapter with no screen" at 15:00:12 on 9 December say only that iOS was ASKED: they show nothing about the list.
- *THE PROOF OFF THE PHONE* (mobile/midi-thread-check/probe.swift, .github/workflows/midi-thread-check.yml, run 48390774897, macOS 15.8 and macOS 26.7): one process plays the app, and other processes each publish a virtual MIDI port. With CoreMIDI first touched on a side thread with a run loop, which then ends: a port published while the thread lived was seen; one published after it ended was NEVER seen, not by a new client made on the main thread, not by a new client on a new side thread, not after MIDIRestart: "VERDICT side-first: the list WENT STALE after the first thread ended". With the first touch on the main thread: every port was seen whatever side threads came and went, every client's notifications arrived on the main thread, and with the main run loop not run for five seconds a new port was not seen until it ran again: "VERDICT main-first: the list STAYED FRESH". The same on both Macs, AND THE SAME IN A SIMULATED iPHONE ON iOS 27.2 (run 48393513173, Xcode 27.1, the store build's own; the helpers there need the audio background mode linked into the program, or iOS refuses their ports, -10844, and the check says nothing: the first simulator run did exactly that). NOT SHOWN: the same on a real iPhone, with a Bluetooth MIDI adapter, inside the app.
- *THE FIX, BY UPDATE* (mobile/src/lib/bluetooth.js `midiReady`, `midiIsReady`): on an iPhone or iPad, in a build that answers `renews` (2.3.5 and later: every iPhone copy an update reaches), the first thing asked of the module that reaches CoreMIDI is `renew(false)`, which the module runs on the MAIN queue and which ends by making its MIDI client there. Until it has answered, `adapterDevices()` reads as an empty list and `connectAdapter()` waits; lib/bleLink `tryConnect` waits for it ahead of its guards, and so does Connect (`findAdaptersOnce`). It is asked for by the first reader of the list, not as the file loads, so a signed-out copy or the demo makes no MIDI client, as before. However it ends, everything listening for the list here (the cable watch, which reads it once as it starts; the link; the Bluetooth page) is handed the real one at once, and the page's snapshot is told (`listNow`): the module sends its own list 0.3 s after a renew that ran, and none at all after one that failed, which would have left a unit already on a USB cable unseen (an independent read, before it went out). Android, and a build without `renews`, are untouched. The log says "[ble] MIDI made on the main thread, before anything else asked for it" with what the module said and how long it took. THE MODULE'S ANSWER IS JUDGED: its renew resolves with what it did, and "a new client, NOT made, 0 ports" is logged as "MIDI was not made on the main thread first", never as made (the line read first in a stuck log said "made" over "NOT made": a second independent read). `midiReady()` answers true only where a client was made there; asked again later, it answers how the first asking ended.
- *THE FOUR-SECOND GIVE-UP, AND A RENEW THAT RUNS AFTER IT.* A renew that fails, or does not answer in four seconds (`MIDI_READY_MS`), is given up on and the list read as it always was, so nothing is ever left waiting. THAT READ IS THE OLD FIRST TOUCH: where the main thread had not started the renew by then, the JavaScript thread makes the first client after all, and that process is as it was before the fix. "[ble] MIDI was not made on the main thread first" IS THE FIRST LINE TO LOOK FOR IN ANY STUCK LOG. And the queued renew still runs when the main thread gets to it: the module's renew BEGINS by letting go of whatever is connected and says nothing when it does, so a link that had connected meanwhile was left saying connected over nothing, every tap refused, nobody looking again (an independent read found it on a bench of the two real files, before it went out). Now a renew that answers after the give-up is said as the drop it is (`ranLate`): a log line ("MIDI was made afresh after the app had stopped waiting for it"), `{ state: 'disconnected' }` to everything listening for the adapter's state, so the link looks again at once, and the list handed round afresh. One that is REJECTED late is not a drop; one that answers late with "NOT made" still is, since its letting go ran. The four seconds are held under the cable watch's five (`CABLE_GONE_MS`) by a test: while the wait is out the list reads as empty, and a cable "not in the list" for five seconds is let go of. Rare: it takes a main thread that does not START a queued block for four seconds.
- *WHAT IT DOES NOT MEND.* (1) The copy this update arrives in by a restart: that process first touched CoreMIDI under the old code, on a thread the restart has just ended, so it wants one close and open. (2) THE SAME, ONCE FOR EVERY INSTALL OF A STORE BUILD MADE BEFORE THE FIX: build 34 (2.3.5) runs the copy built into it on the first launch after an install or a store update, that copy reads the list on the JavaScript thread, and the newest update's Restart now in that same run lands in a stuck copy. So each iPhone's first refresh after installing 2.3.5 from TestFlight or the App Store may want one close and open, until an iPhone build carries the fix inside it. A copy that takes its update when opened from closed never meets either. (3) Whatever the 7 November run means. The old guidance stays exactly as it is for all of them (SEEN_NOT_HERE, the waiting screen's steps).
- *THE CHECK ON A PHONE:* a run whose `began:` is "opened from closed" on 2.7.9 or later with the "MIDI made on the main thread" line, then a run that "began with a restart from inside the app" in which an adapter that was NOT connected at the restart is listed after Apple's screen and the unit answers. READ THOSE TWO FIRST in his next log. If the restart-begun copy again ends "ports after Apple’s Bluetooth screen — none" AND the run before it (opened from closed) has the "MIDI made on the main thread" line, the explanation is wrong, or not the whole of it, and this section says so then.
- *THE LOG IS WRITTEN DOWN BEFORE THE APP RESTARTS ITSELF, since 2.7.9* (lib/logKeep `writeLogNow`, lib/updates `applyNow`). The log is kept on a two-second timer and the restart came 0.4 s after the lines before it, so the run the next copy kept ended before the tap on Restart now and before "let go of the adapter before the app restarts for a new version": his 9 December log's run before ends at "press Done", 4.6 s before the restarted copy began, and NO LOG SO FAR COULD SAY WHETHER THE LETTING GO RAN before a restart that left Bluetooth stuck. Now `applyNow` logs "restarting into the new version now" and writes the log at once, half a second at most (`LOG_BEFORE_RESTART_MS`), never in the restart's way. So a stuck copy's "the run before" now ends with those lines.
- *The tests* (test/bluetooth.mjs, each seen to fail with its part of the fix taken out): the wrapper on its bench (renew(false) before the list or a connect, once; a failure, a silence, a module that throws at once and a "NOT made" answer all fall back, said once; a late renew said as a drop, a late rejection not; an answer that is no promise taken; a build without `renews`, one whose `renews` says no, and Android never asked; an iPad asked as an iPhone is; Connect tapped in that first moment sends nothing but the renew until it answers); the link's first look RUN AS AN iPHONE (the link's bench takes `bench.os = 'ios'` now: several real tries started while the first waits, a poke, the list arriving, come out as one connect; a link stopped during the wait connects nothing; and a drop said with no adapter id, as `ranLate` says it, with the unit already answering, lets go of the wire and looks again), which a first cut ran as Android with one try and so proved nothing (the same read); and one that reads the Swift: every exported function, whether it runs on the main queue and whether it reaches CoreMIDI, so A NEW NATIVE FUNCTION THAT REACHES COREMIDI OFF THE MAIN QUEUE FAILS IT until it waits for `midiReady` in lib/bluetooth. Until 3.0.0 those were `scan` (never reached on an iPhone), `devices` and `connect`; SINCE 3.0.0 (midi-on-main, in main since release day, 12 December 2026) only `devices` is off the main queue, and the module itself makes its client on the main thread whoever asks. NOT HELD BY A TEST: the real lib/bluetooth and the real lib/bleLink run together (the link's bench stands in for `midiReady`; the reviewer's own bench of both is in the session's scratchpad, not the repository).
- *What it may cost:* the first MIDI client of a process is now made on the main thread, where it used to hold up the JavaScript. On a simulator somebody else measured that first call at about 0.6 s when the MIDI service had to be started (a later one in his own log took 17 ms there and back), so the first screen may stand still for a moment at launch. The log's line says how long it took: READ ITS MILLISECONDS in his next log.
- *DONE IN 3.0.0 (in main since release day, 12 December 2026; compiled on GitHub; NOT SEEN ON A PHONE). As it was written while it waited, "not done, for the next iPhone build":* (1) the module itself should make its client on the main queue whatever the JavaScript does (`ensure()` hopping to main when it is not there). It is the lasting cure: no order of calls, no give-up and no built-in copy can then put the first touch elsewhere. (2) The module's own connector (`Rejoiner`) connects the adapter with CoreBluetooth and never calls `MIDIBluetoothDriverActivateAllConnections()`, which Apple's header (MIDIBluetoothConnection.h) gives as the step that turns such a connection into a MIDI port (a reader's find, 9 December 2026, from Apple's header; whether iOS 27 lists the port without it is NOT KNOWN). Both were written on 11 December 2026 as docs/pending/midi-on-main.patch, compiled on GitHub that day (duo.yml), built into the 3.0.0 pair and put into main on release day.
- *The app's own `renewMidi` and `letGoBeforeRestart` stay:* neither was the cure (a new client in a frozen process sees nothing), and neither does harm.

**Restart now refreshes the app on an iPhone or iPad again, since 2.6.9 (5 December 2026), for every account, and nothing asks for a close to take a new version. NOT SEEN ON A PHONE.** SINCE 2.7.9 THERE IS AN EXPLANATION FOR WHAT A RESTART LEAVES BEHIND, PROVEN OFF THE PHONE, AND A FIX BY UPDATE (the section above): where this one says NOT KNOWN, a lead only, or that the cure is native, read that one first.

> "I must not have been paying attention when you said what you were gonna do here. This is weird. I've never seen an app tell me how to close itself. We just need to set it up so that when we hit close, it refreshes the app and everything works like normal. They shouldn't have to force close it unless there's a problem" (Justin, 5 December 2026, with the 2.6.5 card and its "How to close the app" alert on his iPhone)

So DO NOT TAKE RESTART NOW AWAY FROM AN iPHONE AGAIN, or tell a player to close the app to take a new version, without his word. From 2.6.5 to 2.6.8 (#992) an iPhone or iPad with Bluetooth MIDI did not restart itself for a new version, by a button or after a break, and its card said "A new version is ready. Close the app completely and open it again." with How to close the app. WHY THAT WAS TRIED, and it still stands as evidence, NOT PROOF: two copies that could not find their Bluetooth adapter had both begun with the app's own restart (expo-updates reloadAsync: the same process, the app's side made afresh in it), his iPhone Duo on 1 December (report 5562f04d: Restart now, most likely, then four Connects with "ports after Apple’s Bluetooth screen — none", cured by a close; the copy opened from closed connected at its first Connect, the AX3 answering 47 ms later) and his iPhone on 22 November (it had "restarted ITSELF for an update at 07:07"). No copy opened from closed has been seen stuck. What a restart leaves behind is NOT KNOWN (a lead only: the module's OnDestroy lets go of its ports and keeps its MIDI client, so the process then has two; the native patch's renew, soft and hard, did not cure that stuck copy, four times each). WHAT THE APP DOES NOW: lib/updates and components/UpdateReady are what they were before 2.6.5 (Restart now in the card's two places, Settings → About → Updates "Ready — tap to restart into it", the switch after two hours away off the rig, and nothing asked again while a version waits), plus three things. (1) *It lets go of the adapter first* (lib/bluetooth `letGoBeforeRestart`, called by `applyNow` before reloadAsync, on an iPhone or iPad with Bluetooth MIDI only): the native `stopRejoin` and `disconnect` (the app's MIDI port unhooked, a connect still waiting given up, the adapter left connected to the device), a log line "let go of the adapter before the app restarts for a new version", and 400 ms for CoreMIDI to settle. A throw never stops the restart. WHETHER THIS IS ENOUGH IS NOT KNOWN. (2) *A restart that fails mends what it let go of*: the adapter is hooked up again (lib/bleLink `connectBluetoothAgain`, which does nothing without a live connection), and Settings → About → Updates says "Couldn’t restart — tap to try again, or close the app and open it again" (the error is cleared at the next try). Before, a failed restart said nothing anywhere. (3) *How the copy began is in every log's head* (`began:`, lib/howItBegan, read by lib/logHead; lib/updates `noteHowItBegan` from expo-updates' `latestContext.restartCount`) and a line in the run: READ `began:` FIRST in the next log from an iPhone that will not connect; in a report sent from the copy AFTER a stuck one, the stuck one is "the run before", whose first line is the only place it says how it began. WHERE THERE IS A PROBLEM, closing the app is asked for by what was already there, and only after Apple's Bluetooth screen has closed with nothing listed, which is what both stuck copies showed: the Bluetooth page's SEEN_NOT_HERE (after one such look, Bluetooth off, an iPhone) and the waiting screen's AdapterStillAway steps (lib/offerWords stillAwaySteps, after each "Look for the adapter again" that misses). A CARD OF ITS OWN FOR A STUCK RESTART WAS BUILT AND TAKEN OUT BEFORE IT WENT OUT (an independent read, 5 December 2026): it came up after twenty seconds of Bluetooth not connecting in a copy that began with a restart, and that is also every refresh made with the rig switched off, which is exactly when the app refreshes itself (the switch after a break, or Restart now tapped at home), so it would have told him to close the app with nothing wrong. Do not bring such a card back on a timer: the only sign that tells a stuck copy from a switched-off rig is Apple's screen closing with nothing listed while the player is at the rig. GONE with 2.6.9: components/UpdateByClosing and UpdateDue, `restartsInApp`, `restartsHere`, `due`, `refreshWaiting`, `NOT_BY_ITSELF`, the CLOSE_TO_UPDATE words, `saysAfterRestart` and its card, `restarted` and `afterDismissed` in lib/updates, and lib/bluetoothPage. KEPT FROM 2.6.5: the frame the two sides are measured in is over the cards, not under them (one box under the top bar holds the Arrived note, the new-version card, the wrong-account card and the screens, SidesFrame first in it; A NEW CARD GOES INSIDE THAT BOX, test/two-sides.mjs). THE FIRST TIME 2.6.9 ARRIVES ON AN iPHONE ON 2.6.5 TO 2.6.8 it needs one close and open (those copies do not restart themselves); from then on Restart now. IF A STUCK COPY IS SEEN AGAIN, its `began:` says whether the restart is the cause; if it is, the cure that does not ask the player to close the app is native (a build), and his to say yes to. Store review notes may say Restart now again. Android was never changed. Held by test/restart-rule.mjs and the bench in test/mobile.mjs (`updatesOnTheBench`, which counts each letting go with the restarts made by then, and each reconnect after a restart that failed). The same report had the first "block order from the unit’s grid, preset 389: Input 1 r2c1, Drive 1 r2c2, NAM 1 r2c3, Amp 1 r2c4, Cab 1 r2c5, Flanger 1 r2c6, Output 1 r2c7", an Axe-Fx III answering the live grid read down its MIDI jack through a WIDI Master, 0.7 s after the status read, agreeing with it.

**The iPhone Duo's Gig side: its two buttons were blank slivers, and it said "No setlist is on" with Starred on (2.6.5, 2 December 2026), HIS ACCOUNT ONLY, as the side is.** "how does this gig view work. It's empty" (his Duo opened, Gig beside Play on his AX3: the notes' "No setlist is on…" line, a NEXT card, and two narrow pills with no words where Previous and Next should be). WHAT IT IS: the song's notes (lyrics, chords or cues, written per song of a SETLIST), what Next will load, and Previous and Next as big as a foot would want. He had Starred on, and a star has no song to hold notes. THE BUTTONS: `<Press style={{ flex: 1 }}>` draws a button with NO WIDTH: Press says its own `flexGrow: 0` and `flexBasis: 'auto'`, which win over a flex handed in, and Yoga still takes the basis from the flex, nought. `grow` is the button's own word for sharing a row, and a test (test/restart-rule.mjs) fails on a button handed a flex as its style: any flex that is not nought, written in place, in an array, picked by a condition, behind a constant of the same file (const, let or var) or in a spread of one, on Press and on the app's own buttons whose names end in Press (SetlistsPress, RoomPress), with quoted words read as words. NOT a style built by a function, nor one behind a constant of another file. THE WORDS: components/SongNotes `GigNotes` (the notes page with a setlist on; otherwise lib/songNotes `gigEmpty`, which knows the stars from nothing at all, and HIS SETLISTS UNDER IT, ONE BUTTON EACH: a tap switches that setlist on there and then, by the call a tap on one in Setlists makes, lib/lists `setSource`, and the notes take the words' place). The first cut's words said to tap Setlists on Play, and Setlists opens in the Gig side's place and its Done does not bring Gig back (an independent read). With no setlist at all the words say where one is made and to choose Gig again from the side's name in the top bar. In the notes' own file, because the Duo's sides do not read the rig themselves (test/duo-extras). THE GUARD READS EACH BUTTON WHOLE, braces counted and quoted words skipped (test/restart-rule.mjs `pressElements`): a pattern that stopped at the first `>` missed a button whose onPress came before its style, and the first brace-counter stopped at a `>` inside a quoted label. Not seen on a device.

**A save made in the hold pop-up goes back to Play (2.6.4, 1 December 2026), for every account. NOT SEEN ON A PHONE.** "After hitting save on this screen, have it go back to the play screen automatically" (a NAM block's pop-up on his AM4 through the Pi 3, after a Get: Save, Confirm changes, "save to slot 101 — saved", and the pop-up still up). mobile/src/lib/popSaved.js (the rule and a small store; test/pop-saved.mjs), Stage ChannelSheet, components/SaveAfterGet, TopBar. Once the save has LANDED (the Save's answer marked `done`: the demo's, the wire's and the computer's "Saved to slot"; never one that failed, was cancelled, was refused or is a VP4's) the pop-up closes itself and "Saved to slot 101." is said under the top bar (TopBar's own `Saved` strip, `usePopSaved`, ten seconds or its ✕), since the pop-up's line went with the pop-up. ONLY THE POP-UP THE SAVE WAS CONFIRMED IN CLOSES (`popSavedDoes`): by the pedal Play is holding (`held={picking}`), never by the block drawn, which can be nothing for a moment while the chain is read again as a save lands; closed by hand meanwhile, Play just says Saved; another pedal held meanwhile, its pop-up stays with its own Saved line. AND NEVER A POP-UP IN USE AS THE SAVE LANDS (`busy`, which answers 'stay': the pop-up keeps its own Saved line, as before this change). The plain case is Save, Confirm changes, and wait: nothing touched, and it goes back. In use is any of (Stage ChannelSheet, the `keep.landed` effect): its page TOUCHED since the save was confirmed (`touches` against `touchesAtSave`, counted as each touch on the page ends by the sheet's own `onTouchesOver`, on both pop-ups; the Save button is in the title's row, not the page, so the Confirm tap is never one), a finger on a knob (`heldNow`; a knob writes when it is let go, so shutting it mid-turn loses the turn), a channel picked in the knobs pop-up's foot (not on the page, so it calls `touchOver` itself: a pop-up with knobs and the now-playing line stays open through a pick, every account's since 2.6.8, POP_NOW_PLAYING_FOR_EVERYONE), a number box still open (`TextInput.State.currentlyFocusedInput()`: a box writes when it is finished, and one typed in before Save and never finished is dropped if the pop-up goes), a list or a swap over the pop-up (mobile/src/lib/sheetsUp.js, which every components/Sheet counts itself into while open, and the two swap doors while their swap is under way: more than one means something is over the pop-up), or the pop-up on its captures' library. THAT PAGE says a save that landed in the small line under its title, which reads "Saved" in place of "Captures" for the line's ten seconds (lib/popSaved `SAVED_NOTE`, `CAPTURES_NOTE`): ONE WORD NO LONGER THAN THE ONE IT REPLACES, so it adds no height at any text size. A line in the page's head moved the captures under a thumb as it came and went, and a wrong Get fills a slot for good; and the first wording, "Captures · Saved to slot 101.", wrapped from about one and a half times the system text size and moved them all the same (the fourth read). The whole line, with the slot, is on the knobs' page. Its head is kept for a save that failed (`keep.answer` when not landed; it stays until tapped) and for one running late with its Cancel, never the warning with no Confirm under it. A POP-UP CLOSED WHILE THE SAVE IS OUT lets go of where the save began (`here === null`), so the same pedal held again is a pop-up opened since, left up like another pedal's. AND THE TWO SWAPS MARK THE PRESET CHANGED AGAIN AS THEIR WRITES END (lib/ampToNamHere, lib/swapBlockHere, on the preset they were made on): a save that landed part-way through a swap cleared the mark with the rest of the swap not stored, and Save was no longer offered (older than this change; the third read found it). SO SCROLLING THE POP-UP WHILE A SLOW SAVE IS OUT KEEPS IT UP: that is the rule, not a fault. IN THE TOP BAR the pop-up's line is the newer answer: it puts an older line of the bar's own Save away as it arrives (a failure or a cancel stays until tapped, and hid it), and it is drawn whether or not the bar's own Save is offered (`popSaved && !(saveTo.said && saveHere)`), so with Edit beside Play on a phone held on its side it sits over the top of Edit's head for its ten seconds. All of that is what four independent reads found before it went out (four readers, then three on the fixes, then two on those, then two on the last small commit, each finding checked by a second; the third ran the real pop-up on a bench and saw his own flow, a knob then Save, a typed number then Save and the channels-alone pop-up all go back to Play), each fix with a test seen to fail without it (deliberate breaks, all caught: scratch, not in the repository). THE LESSON AGAIN: the first fix's narrower rule (a knob, a list, the library) left three more ways in (an alert, a number box, a page with no line), which is why the rule is now "touched since". LEFT, known: on the captures' page a save running more than fifteen seconds late (through a computer) still brings its "Still saving" line and Cancel into the head by itself, and they go by themselves as the save answers, so the captures move once as they come and once as they go (older than this change; a wrong tap needs a thumb in flight at one of those two instants); ON ANDROID a number box whose keyboard was put down with Back stays focused (the phone's own behaviour, and what was typed is not sent until the box is left), so every save after it in that visit leaves the pop-up up with its Saved line, until the box is finished with the keyboard's tick or the pop-up closed: the cure the third read gave is for Edit's number box to leave itself when its keyboard goes down on Android, which changes what a typed number does on every Android screen and was not done here (never count a box by `Keyboard.isVisible()` instead: a keyboard event missed inside a pop-up would shut it mid-typing); on a phone held upright, a pop-up closed by hand AND Play left for another screen before a slow save lands says Saved nowhere (Stage is gone, and with it the pop-up's Save; nothing was said there before this change either, and the lit Save goes out); a list left open over the pop-up for more than ten seconds hides its Saved line for good; and the number typed before Save without its Done is still not in the save (as before: the pop-up stays with the box open). Both pop-ups (with knobs, and the channels alone). The log says "[play] the hold pop-up closed itself — its save landed: back to Play". NOT CHANGED: the big screen's knobs panel (components/BlockSide), which is beside Play already and stays up after its Save; Edit's and the top bar's own Save. IN THAT LOG, his iPhone was on the copy built into TestFlight 2.3.5 ("app: v2.3.5", the pop-up still with its ✕): the newest update had downloaded and not gone in ("it goes in when the app is next opened after two hours away from the rig, or with Restart now"), so nothing newer than what that build carries was on that screen.

**The hold pop-up says what the channel is playing, and stays up through a channel tap: built 30 November 2026 (2.6.3), OPEN TO EVERY ACCOUNT SINCE 2.6.8 (3 December 2026; his account only until then). NOT SEEN ON A PHONE.** "Is there a way to have this show what the current capture is on the quick edits when you're switching channels, so you know which amp you're switching to or NAM you're switching to?" (NAM 1's pop-up on his AX3 through the Pi 5, channel D lit, nothing naming the capture.) One line over the pop-up's knobs (lib/popNow for the words, components/PopNow, drawn by Edit's BlockPanel only when `bare`): "Channel D · 044 Jcm800" for a NAM block, from the slot its own read names and the captures' list (one question for the name where it is not known), and "Channel A · <model>" for any other block whose read names a model (`type.name`). And where that line is, a channel tap no longer closes the pop-up (Stage `popStaysOpen`): the knobs and the line are read again on the channel tapped (PopKnobs is keyed by the channel), so each can be tapped through in turn. Where it is not drawn (the switch off, or a block with no knobs in the pop-up, `knobs: false`: Stage asks popKnobsFor for the held block since 2.6.8) a tap still closes it, as the 10 November note says. The switch is `POP_NOW_PLAYING_FOR_EVERYONE` in features.js, true since 2.6.8 (false until 3 December 2026) (lib/usePopNow). NOT BUILT: the name on each of the four buttons BEFORE a tap. A block's read is the channel it is on; the other three would have to come with it (over Bluetooth the phone already reads all four of a gen-3 block and cuts one out; through the computer it is ForgeFX, a pin and a computer release). An AM4 NAM block with no knobs already had its Capture button there (HeldCapture). AND THE SAME DAY: a password-reset email came to the Google Play review login's address at 21:55 UTC. The server's log has one request for it, from a script (curl), not from the app, the website or this project's workflows; nothing in the repository asks for one and the address is not in it. A reset link only works from his inbox; the password is unchanged unless the link is used. Who sent it is not known.

**An iPhone or iPad's last-day trial email offers 7 more days for a reply (3.0.55, 24 December 2026).** "Does the final day email ask them if they want 7 more days to reply? Since Apple can't be automatic?" (it did not), then "Yes add that to the email." One line more in the asking email, "Want 7 more days to keep trying it? Just reply and I'll add them.", only where the trial started on an iPhone or iPad (shared/trial-rule.mjs `nudgeOffers`): every other trial still gets its week by itself without asking, and an iPhone's still never does (Apple's 3.1.1). He gives it with Give 7 more days on the Trials page. The sample he can send himself shows it on the asking one. Read "no email offers more time for a reply" in the 11 December paragraph as "until 3.0.55".

**Trials shows who it is and what they are trying it with (3.0.54, 24 December 2026).** "Yes build the trial to show the unit and Bluetooth adapter. Also add their names if they have them entered on their profile." A trial's reply said Bluetooth was slow and nothing could say which unit or adapter it was about. Developer → Trials, both ends: the account's name, then each unit with how it is connected and the adapter ("FM9 over Bluetooth, WIDI Master"), the latest first, three at most (shared/admin.mjs `trialWho`). The phone says it itself (lib/trialGear, the rule lib/trial-gear-rule, test/trial-gear.mjs) while a trial is running on the account signed in: once it has held five seconds, once a day, by `note_trial_gear` (supabase/migrations/20261224_trial_gear.sql), which keeps nothing for an account with no trial running or with the full version. A trial from before 3.0.54, or whose app has not been opened since, says only "Connected a unit." The website and the computer's window do not say it (four web trials ever). LINKED TO THE ACCOUNT, and the privacy page says so under The free trial. THE GEAR AND PROBLEM NOTES STAY ANONYMOUS: asked to find a customer's unit in them (the same day) the answer was no, since that page promises they are never used to find whose they were. Never match one to a person, and never put them beside this.

**An Orange Pi is set up, named and kept up to date like a Raspberry Pi (3.0.58, 24 December 2026), for every account. NOBODY HERE HAS SET ONE UP.** "The orange pie should work just like the raspberry pi. We provide specific instructions for that one? Also update the app to provide orange pie instructions as well, not just raspberry pie. They should be almost identical" (Justin; a customer has one coming). It runs the same arm64 AppImage. test/orange-pi.mjs holds all of it.
- *The computer app knows it by name* (desktop/lib/board.mjs, computer app 3.0.58 on): "Orange Pi 5 Plus", "Xunlong Orange Pi 5 Plus", "RK3588 OPi 5 Max", "OrangePi Zero3" and the rest are what their own systems call them, and one that names only its chip is read from /etc/armbian-release. So it puts its own updates in (selfUpdatingBox) and the phones are told "Orange Pi 5 · Debian 13 (64-bit)".
- *Its guide is public/orange-pi.html* (fractal.newbold.cloud/orange-pi), section for section the Raspberry Pi's, with the same anchors; a test holds the two together. WHERE IT DIFFERS: a screen, keyboard and mouse once (there is no Raspberry Pi Connect); Armbian's desktop image by Armbian Imager, since Orange Pi's own systems are on Google Drive, which refused every one that day for too many downloads; AUTOMATIC LOGIN SWITCHED ON BY HAND, because Armbian signs itself in at its first start only and the app starts when somebody is signed in: without it it works at the desk and never at a gig; and the AM4 setting written in two files, because that part of Linux is built in on most of them. Read off the makers' own pages and Armbian's own system image, never on a board.
- *In the app*, Connect your unit and Troubleshooting have one row, Raspberry Pi or Orange Pi, and a tab for each inside (lib/setupWays, components/SetupWays), opening on the board the driven computer says it is.
- *The AM4 setting on a Pi 3 or 4 is for whole presets, which backups need, not for scene names* any more (they come another way since computer app 1.87.47): put right on both guides and the support page. And one line of packages for every Debian and Ubuntu where double-clicking the app does nothing: `sudo apt update; sudo apt install fuse3 libfuse2 zlib1g-dev`.
- *No Amazon link on it*: none has been picked. The day he picks one it carries his tag, and Amazon's sentence goes at the page's foot, as on the Raspberry Pi's.
- READ FIRST in the first log from one: what the phone says the computer is, and in the Orange Pi's own log "[updates] … waits: …".

**The AM4's and VP4's own tuner can be set up from the app's tuner (3.0.63, 26 December 2026), for every account. NOT SEEN ON A UNIT.** "On the VP4, it shows the tuner here, but it doesn't open the tuner on the device" (his Duo upright, the VP4 on the Pi 3; the second time he said it). The cause is the unit's: SETUP > MIDI/Remote > Tuner is NONE, and the tuner opens from outside only by the number there. The old line said so in words nobody would act on, and called the VP4 an AM4.
- *Now* the line names the unit and has a button, Open it on the VP4 too: the other functions' numbers are read (seventeen settings of block 1, the codec's global.*_cc), a free one is written (15 first), and THE UNIT'S OWN WORDS AFTER IT are the number, since the tables disagree whether the list counts from 0. A number another function is on goes back to NONE; a volume that will not say its number means nothing is written. lib/am4-tuner-set and bleWire giveUnitTuner; ForgeFX am4TunerSet.ts: CHANGED TOGETHER. Only on the tap, never by itself.
- *Through a computer it needs its app from 3.0.63*: an older one answers with no `assigned`, and the tuner says to update it or do it by hand.
- *The Duo upright:* the tuner's pane was taller than its half and ran under Play's buttons. It has a smaller note where the side is short, and scrolls.
- READ FIRST in the next log: "the player asked for it, so the AM4's Tuner setting …", or "was written to CC … and reads …". NOT KNOWN: that the write takes on a real unit (the shape is AM4-Edit's own for this block, at setting 0x5C), or that the number is kept when it is switched off.

**The models newer firmware brought, and an AM4's boost level by its own top (3.0.62, 26 December 2026), for every account. NOT SEEN ON A UNIT.** "Will you look up the newest firmware for all of the devices that we currently support and see if there's anything we need to update". THE NEWEST THAT DAY, off Fractal's own download pages: AM4 3.00 (10 December), FM3 13.0, FM9 12.0 (13.00 in beta 8), Axe-Fx III 33.02 (34.00 in beta 1), VP4 4.04 (5.00 in beta 2), Axe-Fx II Ares 2.0, AX8 10.01, FX8 5.03.
- *HOW TO DO THIS AGAIN:* www.fractalaudio.com/<unit>-downloads/ answers a cloud session (the forum refuses it), and each firmware .zip there holds its release notes as a PDF. The DynaCab .syx holds every cab's name in the unit's own order (messages of function 0x5E, their payload one stream of bits). No file of theirs is ever committed.
- *DYNACABS, THE QUESTION LEFT OPEN SINCE NOVEMBER, SETTLED:* the 45 the app had stand first and in order in Fractal's 1.11 file, and the new ones come after (45 to 57 are 1.10's, 58 to 65 are 1.11's). Only the pickers on the units are alphabetical.
- *AM4 choruses 18 to 26* are from the codec's own snapshot of a real AM4 (test/cache/fixtures/am4-66p1.walk.json), so 18 and 19 are renamed and seven are new. INFERRED, NOT READ OFF A UNIT: the AM4's three Brit JVM Crunch amps (250 to 252), both units' Ladder filters (18, 19), the FM3's (the FM9's and the III's own numbers).
- *The boost level* went to +4 dB and goes to +10 from 3.00, and travels as a place, so the app said 4 over a unit giving 10. The unit's words over the place say which (lib/am4-edit OUT_BOOST, ForgeFX am4BoostTop.ts, CHANGED TOGETHER); with the knob at nought it cannot tell and says 10, never louder than the screen.
- *Not done:* the new speaker impedance curves and diode types (their numbers are not known), an FM9's 13.00, a III's 34.00 (eight more cabs, 58 to 65) and a VP4's 5.00 until each is final: THE BETAS' MODELS ARE IN SINCE 3.0.64, below.
- The codec is on `claude/intelligent-keller-854qlw` now, d7a1255.

**A VP4 has knobs on every block, and an AM4's small settings stay put (3.0.65, 26 December 2026), for every account. NOT SEEN ON A UNIT.** #1063 was WRONG: a VP4's knobs are exactly the AM4's. His Compressor had taken Attack 0.525, Look-Ahead 0.385 and Q 2.129; the codec's whole-number rounding read them as 1, 0 and 2, the app said "did not take" and sent each again the typed way, which put it at its top. EVERY AM4 CUSTOMER HAD THE SAME. His VP4-Edit recording (scratch copy: every setting VP4-Edit read, with the VP4's words) agrees with the AM4's table on all nine effects in it.
- *Decimals:* lib/am4-edit placesOf and ForgeFX am4Rates.ts (65bdce6), CHANGED TOGETHER: what the codec rounds whole keeps two places under 10, one under 1000.
- *One way only* on an AM4 or VP4 too (device.js oneWayKnobs, src/lib/forgefx.js): a miss is said, never followed by a typed write.
- *Ranges:* 28 in the codec were not the unit's (its own editor cache, test/cache/fixtures/am4-66p1.walk.json): Compressor Level is -20 to +20, Pre-Delay 0 to 1000 ms, the Gate's times run along a log. LEFT, their scale not understood: drive slew, a flanger's Drive and Bass Focus, wah and filter Resonance.
- *Through an older computer app* small values still read whole, so "did not take" can still be said there; nothing is pushed any more.
- THE LESSON: "asked 0.525, read 1" is rounding until shown otherwise. And a codec pin moved means the engine's own stack.lock.json names the new codec tag too, in the engine commit pinned: the computer build compares the two (`npm run vendor:forgefx -- --fetch-only` runs that check here).

**The betas' models, and a DynaCab picked by name on an FM9 and an Axe-Fx III (3.0.64, 26 December 2026), for every account. NOT SEEN ON A UNIT.** "For Fractal, we need to add what's available now in the beta versions." FM9 13.00 (in step with the III's 33.02): cabs 45 to 65, filters 18 and 19. Axe-Fx III 34.00: cabs 58 to 65. VP4 5.00: NAM and its filters were in already, since a VP4 goes by the AM4's lists. By the order in Fractal's DynaCab 1.11 file; the FM9's filters are the III's numbers, inferred. THE LIST TO PICK FROM WAS MISSING ON BOTH: GET /blocks/cab/types answered nothing for an FM9 or a III (only the FM3's profile carried it), so 3.0.62's "to pick" was untrue there; ForgeFX b51518e. A cab the unit's firmware lacks is still in the list: the read back says what the unit is on. NOT KNOWN, NOT IN: the NAM block's graphic EQ (III 33.02, FM9, AM4 3.00) and its built-in IR loader (AM4, VP4), whose settings nobody has read off a unit.

**A held pedal's model can be changed in its pop-up (3.0.67, 26 December 2026), for every account. NOT SEEN ON A PHONE.** "It lets you swap it, but doesn't let you change what type of effects pedal ... like a different drive pedal I mean, if I'm on drive". The line that names the model ("Channel A · Micro Boost") is a button over the knobs: a tap opens the models of that kind with a find box (components/PopModel, lib/popNow popModelFor), and a pick is Edit's own, with its Undo under the knobs (kept by components/PopKnobs). The list is asked for after the knobs are in. Not a cab (its model goes by the cab state, which the pop-up does not read) and not NAM (captures). The big screen's panel had Edit's model picker already.

**A customer's AM4 flips a pedal by itself after one tap, and WHY IS NOT KNOWN; the log now counts who sent what (3.0.66, 26 December 2026).** The video the next section speaks of, read frame by frame in another of Justin's chats (the app's version could not be read off it): Reverb tapped ON in the app while the AM4 had it off, twice, and each time the AM4's OWN SCREEN flipped it on and off (about eleven times in 5.5 s, then for 16 s) and ended OFF, the app still saying On. Footswitch 4's light did not follow: dim nearly all the way through. Tapped on while the AM4 already had it on, and tapped off, both times: no flipping.
- *What the code rules out:* one tap sends "on" six times at the most (two into a silence since 3.0.61) and nothing in the app sends "off" without a tap. So not the app alone: another program or controller changing it, or the AM4's 64-byte answers finding their way back to it (they begin as a change does), or the AM4 itself. None proven. The 3.0.61 cure for a stalled link would not explain eleven flips.
- *READ FIRST in the customer's next log:* "the AM4 answered N changes to block 42's on and off in … ms, and this app sent M" (bleWire `tallyHeard`: on and off, and channels, only those go nowhere but through `sure`). There with a big N: something else is sending, or a loop. Not there while the screen flipped: the AM4 flips by itself. Then "is echoing what it receives" and "switched at the AM4 itself". He was asked whether a USB cable, Fractal Studio, AM4-Edit or a MIDI pedal was on it.

**An AM4's own footswitches show in the app, and a stalled link is not fed copies (3.0.61, 26 December 2026), a VP4 driven as one too, for every account. NOT SEEN ON A UNIT.** The same customer, by email, with a video (a Drive file over the connector's 10 MB, so NOT WATCHED from here when this was written): "the app doesn't reflect the latest state if you're pressing on a footswitch", and "The app and device go into a death spiral of communications ... You can see the reverb block going on/off/on/off".
- *The footswitches.* The AM4 says nothing of them, and bleWire am4Poll asked only which preset and scene it is on (a gen-3 unit has had its pedals asked since 17 December). `am4PedalWatch`: every 2 s each placed block's on and off, every fourth time its channel, against what Play was last told (`told`); a difference is the news 'changed' that has Play read the pedals. It gives way to every press, asks nothing twice, and leaves the link alone for five turns after an answer that did not come. The amp's boost cannot be read over Bluetooth, so that one still does not follow.
- *Through a computer* only the FIRST press after a save was ever said (the edited bit goes on once and stays): ForgeFX am4.ts `#switchedAtUnit`, in the computer release that came with 3.0.61.
- *The spiral, REPRODUCED ON THE BENCH, NOT PROVEN TO BE HIS.* A stalled Bluetooth link loses nothing, it hands everything over late. 3.0.57's sending again put up to six copies of each press into the silence, and each new press after them: ten presses in six seconds were 27 messages, played one after another when it came back. Now two copies at most go while not one byte has come back; then the AM4 is ASKED how it stands (a question switches nothing), and a newer press of the same pedal is held (`held`), only the newest ever sent. On the lossy bench nothing got worse (1,800 taps, all right).
- READ FIRST in the next AM4 log: "nothing has come back since the last one to it went … ms ago" (the link stalls: how often, how long) and "switched at the AM4 itself (…)". If that second one comes with nobody pressing anything, the watch reads something wrong.

**THE 3.0.80 BUILD PAIR WAS STARTED ON 29 DECEMBER 2026, FOR TESTERS FIRST, and is the next store version.** iPhone build 36 to TestFlight; Android version code 19 (Expo build 49eb2fbd…), built and NOT sent, since it carries wear-wakes and Google wants that service declared with a video first (docs/wear/README.md, *Before the phone build that wakes for the watch*, has how the build gets onto his phone to film it). Main is left on the 3.0.0 copies' fingerprint with the patches still in docs/pending, so every merge publishes twice again and web.yml's `testers` job holds each pull request to docs/pending/next-store.json. The stores' texts are drafted (docs/app-store.md, *3.0.80*; store/app-store/3.0.80.json).
- *THE ANDROID THAT GOES TO GOOGLE IS A SECOND BUILD, WITHOUT THE VIDEO PART.* "Yeah, let's skip the video for now. Just put it on the back burner for later on. I don't wanna make a video yet, so go ahead and send the android build without that" (30 December 2026). wear-wakes is on the shelf, docs/shelf (nothing builds or publishes from there; bringing it back is a move, a build and his yes), so docs/pending has three patches, and next-store.json's `android` is the second build's fingerprint (Expo build ad52de4e…, version code 20): version code 19 takes no more updates and goes to nobody. The iPhone's build is untouched by it. DO NOT ASK HIM FOR THE VIDEO AGAIN until he brings it up. docs/play-console/sheet-5-release.txt puts the new build in Play Console's draft in place of 19 and sends it.
- *RELEASE DAY'S MERGE IS ONCE 3.0.80 IS LIVE IN BOTH STORES*, not before: until then both kinds of copy take every update. IT IS LIVE IN BOTH SINCE 31 DECEMBER 2026, AND THE MERGE WAITS ABOUT A WEEK, to 7 January 2027 or so: the day it went live only about half the iPhones seen using the app had taken it, and every merge until then still reaches the 3.0.0 copies at no cost. From that merge on they take nothing until their owners install 3.0.80, so Justin is told in one line the day it is done.

**THE iPHONE'S 3.0.80 GOES FIRST, BY ITSELF, AND RELEASES ITSELF ONCE APPROVED (29 December 2026).** "Also, can you submit the iOS to review so that will release automatically once it's done being checked by Apple?" Add for Review was his to press until that day.
- *How:* store-text's *A new version's texts* writes the version, then .github/workflows/store-submit.yml (scripts/store-submit.mjs, test/store-submit.mjs) sends it. Unticked it only reads and says what is in the way; ticked, and only with nothing in the way, it sets release after approval and sends that one version. ONLY FOR A VERSION HE HAS ASKED FOR BY NAME: his word for 3.0.80 is not one for the next.
- *MAIN STAYS AS IT IS UNTIL ANDROID GOES TOO.* The patches and next-store.json stay in docs/pending: the second update of every merge is what a store's 3.0.80 copy takes, and the first keeps the 3.0.0 copies going. Release day's pull request comes about a week after both are live (above).
- *Sent 29 December 2026* (run 52588974920: WAITING_FOR_REVIEW). TestFlight had build 36 on no device then: nobody had opened it on a real iPhone.
- *Android's went to GrokBot the same day, with no video* ("send without video"; docs/play-console/sheet-4-release.txt). THE FORM WILL NOT SAVE WITHOUT A VIDEO LINK, and the release will not save without the form ("You must let us know whether your app uses any Foreground Service permissions"), so nothing was sent, and he said yes to a build without wear-wakes the next day (above). The form is reached from the release's own error, never from App content.
- *LIVE ON THE APP STORE SINCE 31 DECEMBER 2026, 00:11 UTC* (Apple's own listing; released by itself). Android's the same day (below).
- *ANDROID'S WENT TO GOOGLE'S REVIEW ON 31 DECEMBER 2026* (GrokBot, sheet 5: version code 20, nothing about a foreground service). The reviewer note was not changed: three sets of sign-in instructions are listed, and the one to edit is "Full version (review account)". APPROVED AND LIVE THE SAME DAY, within hours, while the review login did not work (below). So docs/play-console/sheet-6-reviewer-note.txt, for GrokBot, is what is left: its first version stopped at a web link the note has never held (31 December), and the second puts the note in with no video sentence.
- *GOOGLE'S REVIEW LOGIN HAD BEEN DELETED FROM INSIDE THE APP since 12 December 2026*, most likely by one of Google's own test machines, which try every build signed in as it; found on 31 December, when they failed to sign in thirty-five times, and made again that day by GrokBot (docs/app-store.md, *Google has its own review account*). delete-account and grant-access refuse both stores' logins since then. Google signed in with it at 20:54 UTC the same day, with the full version. AFTER EVERY ANDROID SUBMISSION look in Supabase's edge_logs for /auth/v1/token from Google's network: a 200 says the login works.
- *The Tested on line is what TestFlight says*, never a guess: Show the texts prints which devices the newest build is on, by model and system.

**The scenes hold still on an iPad, scene levels are knobs, and a knob shows where it started (3.0.80, 29 December 2026), for every account, the phone app only. NOT SEEN ON A DEVICE.** A customer's three suggestions, an FM9 on a 9.7-inch iPad: "the buttons sizes are always changing which looks very confusing", "change the scene levels to knobs", "It would be great if the original value is marked so you can always return to it". Justin: "build the suggestions".
- *The scenes* (lib/squarePlay steadyPlan, in tilePlan's place on an iPad or a tablet): sized from the screen alone, the same for every preset and before the chain is read; the pedals fill what is left. Over four scenes: over the pedals, four to a row, or all eight in one row on its side. An AM4's four stay where its full preset has them. NOT on a screen with a fold, nor in half of one (STEADY_LEAST): his Duo and Fold are as they were. If he asks for the same there, it is his approved halves that would change: a picture first.
- *Scene levels in Edit's Output block* are KnobCells through sceneActs, held at the floor (-20 dB) by sceneLevelToSend. The block's own Level stays a typed box, on purpose: its bottom is silence.
- *The dot* (lib/knobStart, lib/knobStartHere, Knob `start`): the first value read of a block since the preset was loaded or last saved, by channel and model, kept while the preset is up. Drawn only once the value has moved. Two quick taps go back, sent as any turn is; a tap that slid up to four points now writes nothing (it used to nudge). Nothing is asked of the unit for it. A save made on the unit itself is not known, so there the dot stays on the older value.

**What an AM4 or a VP4 counts in whole steps, a write looked after through a computer, dead knobs, and a turn that draws one knob (3.0.79, 29 December 2026), for every account.** Four reports in one morning: "Hi cut and low cut didn't take on AM4", "Mix didn't take on VP4", "Mode and another one didn't take", "Base type and density didn't take".
- *Thirty-five settings were misread, and had taken.* The unit answers a setting it counts (type 16 in its own cache, test/cache/fixtures/am4-66p1.walk.json in the codec) with the number itself; the app read it as a place along a travel, so it always read its lowest. The codec (50642de) says `whole` for twelve, and has the unit's own names as lists for the other twenty-three. Phone am4-edit isWholeAm4, ForgeFX drivers/am4.ts wholeRow: CHANGED TOGETHER. SEEN ON HIS VP4: seven of them, by name, in the logs, each on its lowest. An older computer app still misreads them. The browser draws no lists, so those twenty-three are the phone's alone now.
- *A knob's write to an AM4 through a computer went once and nothing looked* (his High Cut, asked 11663, read 4300 twice, on a MacBook with 65 MB free whose AM4 also left questions unanswered; that the write was lost is the reading that fits, not proven). ForgeFX f7659b6, src/am4Receipt.ts: sent again until the receipt, four at most, held to the preset and scene; the phone's am4-receipt.js over USB. "refused" in older logs of an AM4 through a computer meant only that. READ FIRST: "got through at send 2", "no receipt at send 4".
- *Dead knobs are not drawn* (shared/param-fixes DEAD_SETTINGS): only what a real unit was seen to hold still, and Mix on the blocks the unit's own cache marks. An FM9's and an Axe-Fx III's Dynamic Presence, Dynamic Depth and RESOLUTION are most likely dead too: add them when one is seen.
- *"It disables scrolling on the screen for a moment"*: every move of a knob drew the whole page, so the app was still catching up, with the page held, after the thumb had gone. A turn is kept in its own cell now (Edit KnobCell). In a browser, nineteen knobs: 19 ms a move to under 4. NOT SEEN ON A PHONE; if he says it again, the hold itself (Stage holdStill) is what is left.

**What counts as a problem, and an unnamed AM4 preset read twice (3.0.78, 29 December 2026), for every account, the phone only.** The daily check had two devices "with trouble" and there was none.
- *Not problems any more* (lib/problem-rules createAway, lib/relay): a connection lost while the app was off the screen, until 15 seconds after it is back (every phone put in a pocket counted, and sent its log); and "no help for this block", which on an AM4 or a VP4 is every block held. A connection that stays down still counts. So daily numbers from before this are too high: compare by app version.
- *Through a computer* an AM4's or VP4's four blank scene names are the unit saying they have none, and are believed: a computer app from before 1.87.47 answered an EMPTY list, not four blanks. Until now the whole stored slot was read as well, over a second at each such preset, and a Raspberry Pi with the small MIDI input failed it every time ("the computer's MIDI buffer is 4096 bytes", seldom seen now but for a backup or Refresh names, which still reads the slot). Nothing is asked about preset -1 (a unit that does not answer its computer). The browser still reads the slot too: changing it is a computer release.

**An Android phone keeps the app going for its Wear OS watch, locked or with another app open: WRITTEN 28 December 2026, ON THE SHELF SINCE 30 DECEMBER, UNTIL HE WANTS TO MAKE GOOGLE'S VIDEO (docs/shelf/wear-wakes.patch, android only; the JavaScript is merged and asleep since 3.0.77). NOT SEEN ON A PHONE WITH A WATCH.** "Why does the phone app have to stay open? There's lots of iPhone apps that let you operate the watch without having the actual app open on the phone", then "Yes, do that". An iPhone was always woken by its watch; the Android half was built without it.
- *What it is* (WearGoing.kt in the patch has every reason; docs/shelf/README.md): a foreground service of the connected-device type, started AS THE APP LEAVES THE SCREEN with Play up, a unit reached once and a watch paired, since Android 12 and later refuse one started by a tap; an hour from leaving or from the watch's last request; for ten minutes after each request the phone awake and React Native's timers running (a headless task, lib/wearAwake). `wakes` answers true, and each request is answered by whether the app IS being kept going, so an app Android has stopped still says "open it on the phone". NEVER startForegroundService: its broken promise is a crash at a quick lock and unlock.
- *The switch*, Settings → Help → Wear OS watch → Watch works with the phone locked, on unless switched off (lib/wearStays, components/WearStays), drawn only where the module wakes.
- *GOOGLE PLAY WANTS IT DECLARED, WITH A VIDEO, before a build with it can be released* (docs/wear/README.md, *Before the phone build that wakes for the watch*: the words and what to film). Justin's or GrokBot's: no tool here reaches that page.
- *mobile/wake-check* runs it, on a pretend Android and on emulators (wake-check.yml, free, on any pull request that touches it). SEEN THERE on Android 12, 14 and 16, the day it was written, the real app minified: locked and in Android's deepest sleep the timers and the connection went on; unused, the phone was let sleep, and a tap then was heard with the connection back at once; the hour's end; locked and unlocked quickly, no crash; and with the switch off none of it, so it was the service's doing. An emulator has no watch: the tap was a stand-in's. In a phone's deepest sleep Android holds back the alarm that ends the hour until its next pause in it, so there the app is let go later, asleep.
- READ FIRST in the first log from that build: "[watch] the app is kept going for the watch while it is off the screen", "the phone did not let the app …" (a maker's own battery rule, Samsung's above all) and "no longer kept going for the watch: …".

**A Wear OS watch no longer looks live over a locked phone (3.0.76, and watch app 3.0.2, 28 December 2026), for every account. NOT SEEN ON A WATCH.** "The watch screen doesn't say anything when it's not connecting. It just shows like it's connected, but then isn't responsive at all and will let you actually switch screens, but still will not respond to any touches." FOUND IN THE CODE, AND NOT YET KNOWN TO BE HIS CASE: with an Android phone locked, or another app in front, Android stops the app, its connection to the computer is cut within seconds, and React Native holds every timer (JavaTimerManager onHostPause), so the link cannot rejoin and Play cannot even say NOT CONNECTED (a two-second timer). Play went on listening for the watch, so the phone's half answered every tap "taken".
- *The phone* (lib/wearScreen, watchBridge `offScreen`): Play stops listening while the app is off an Android phone's screen, and the watch app, 3.0.0 on, says to open Fractal Remote at the first tap or raise of the wrist. It listens again, and sends the whole picture, as the app comes back. Never on an iPhone, nor on a build whose `wakes` says true. And a request the picture does not offer is in the log now ("not taken, the picture does not offer it"); it was dropped in silence.
- *The watch, 3.0.2* (LinkCore ask, missed): "in reach" was Google's list and nothing else, so a phone that answered nothing kept the pages up. A request is given four seconds; two in a row unanswered and it says "Your phone isn’t answering", and goes on asking every four seconds.
- *The touches themselves work*: a finger on a scene, a pedal on and off, Next, Tap and Start tuning each send their request, on all three watch shapes (ScreensTest `tapped`; only swipes had been tested).
- *WORKING WITH THE PHONE LOCKED IS A BUILD*, as an iPhone does it: the module holding the phone awake some seconds at each request (docs/wear/README.md). Offered, his to say.
- READ FIRST in his next log from the Android phone: "[watch] the app is off the phone’s screen: the watch is told to open it", then the watch's own lines. If the taps are lost with Play open and the phone unlocked, it is something else.
- *Running the watch's own tests here when Maven answers 429:* Google's mirror, https://maven-central.storage-download.googleapis.com/maven2, by a Gradle init script, and Robolectric's android-all jar put in ~/.m2 by hand. All 257 in about a minute.

**Screen test: can the app move an AM4's own screen? (3.0.75, 28 December 2026), HIS ACCOUNT ONLY (Developer → Testing), over Bluetooth or the cable, on an AM4 or a VP4. NOT RUN ON A UNIT.** A customer: "it would be great if, when you start to change parameters, it switches to the detailed view on the AM4", and Justin said yes to a page that finds out. WHAT HIS RECORDING OF VP4-EDIT SAYS, read again that day: turning a knob there sends nothing that moves the unit's screen, so Fractal's own editor does not do this either. It did send the page message (function 0x12, as an FM3's tuner page) five times, each answered `64 12 00`: 72 two seconds before he switched pedals, 73 two seconds before he changed scenes, 74 twice, 24 once. That reads like the footswitches' modes, not a pedal's page: AN INFERENCE FROM THE ORDER, no more. The page (lib/screenTest, components/ScreenTest, bleWire am4Page) sends one number a tap and has him say what the screen did; the log has "the screen test, VP4: 72 (0x48): the unit took it · screen: …". NEVER A RUN THROUGH ALL 128: the unit's own Save and Enter may be among them. READ THOSE LINES FIRST. If a number shows a pedal's settings, the option goes in off by default; if none does, tell the customer the AM4 does not let an app do it.

**The tuner can show on the unit alone (3.0.74, 28 December 2026), for every account, the phone app only. NOT SEEN ON A UNIT.** Another customer: "should come up on the AM4 ... the app doesn't need to be the tuner as well", and Justin: "I like the tuner on the phone as well ... maybe we should have an option to turn it off on the phone and the watch". Asked first, in words, and he said yes. **Show the tuner on**, two buttons on the tuner itself and in Settings → Appearance (lib/tunerWhere, pure and run by test/tuner-where.mjs; lib/tunerWhereHere; components/TunerWhere): App and AM4 (as it was, and the default) or AM4 only, kept on the device (`fractal.tuner.unitOnly`).
- *On the unit alone* nothing is drawn over Play, no side is borrowed, Stage view and Laptop mode have no strip, and Play's button stays lit as Stop tuner. On any screen without Play a line says the unit's tuner is on, with Stop tuner (components/TunerOnUnit). NOTHING NEW IS SENT: the readings still come, since they are what keeps an AM4's own tuner up.
- *Never no tuner at all.* An AM4 or VP4 says in the open's answer whether its own came up (rig `unitTuner`, and `tunerAnswered` since this); not 'opened', and it shows here with the way to set it up. The three gen-3 units open theirs with no setting. The demo always shows it here.
- *An AM4 lets go of its own tuner about 15 s after the app leaves the screen*, so coming back later than that turns the tuner off here too (`unitLetGo`).
- *The watch* gets no needle then, and `tuner.onUnit`. The Wear OS app says "On the unit" from its 3.0.1; the Apple Watch still says "Play a string" until a build carries docs/pending/watch-tuner-on-unit.patch.
- *HOLD THE TUNER BUTTON AND IT IS BACK (3.1.0, 1 January 2027).* "How do I get the tuner to show back on the screen? ... Maybe we need to do a tap and hold on the tuner button to switch that. It needs to be an easy setting somewhere, and right now it's confusing" (his VP4, his Fold). With the unit alone chosen, Play's button says "Hold to show here" under its word, lit or not (Stage view's while it is lit), and a hold puts the choice back to both and opens the tuner if it was off (lib/tunerWhereHere useTunerHold, showTunerHere). Nobody else's button has a hold: a slow press there is still a press. Tuner picked in Split View's list shows it here too. In Settings the shut Appearance row had never named the tuner; it does now (APPEARANCE_HINT, the phone's own line).
- *A HOLD THAT TAKES ITSELF AWAY WAS A PRESS AS WELL.* As the finger lifts, React Native asks only whether the button STILL has a hold, so that button's lift would have turned the tuner straight off again. components/Press remembers the hold now. The picture tool cannot show it (its browser has another rule); the finger in test/tuner-where.mjs follows React Native's.

**Which unit has a card for each unit reached over Bluetooth (3.0.74, 28 December 2026), for every account. NOT SEEN ON A PHONE.** "Is there a way to set this up so it shows Bluetooth connections from multiple devices as well?" (his Which unit sheet: three computers' units, and Connect over Bluetooth). A phone can hold several adapters at once and the app has kept one for each unit since November, so each kept one is a card (lib/unitSwitch bluetoothCards, components/BluetoothUnits), on the sheet and on Phone & computer: CONNECTED on the one in use, READY where its adapter is connected to the device now, never a word of what it is on, and never one on a USB cable. These cards are blue, the computers' green (UnitCard `hue`; "Make it so the Bluetooth things that say ready and online are blue instead of green", 29 December 2026, 3.0.82). A tap is Switch unit's own road (lib/bluetooth `goToUnitOverBluetooth`): Bluetooth stops first, then comes on through THAT unit's adapter. `switchPlan` no longer needs the adapter connected already where the app connects one it knows by itself (`finds`: Android, and an iPhone from 3.0.0); elsewhere the tap opens the Bluetooth page with that unit picked. Over Bluetooth the computers are not on the sheet (nobody asks them then); Use the computer instead is, and the note under CONNECTED has Switch unit where two or more are kept. THE APP STILL DRIVES ONE UNIT AT A TIME.

**Check the watch, and a Wear OS watch that finds its phone by itself (3.0.73, 28 December 2026), for every account. NOT SEEN ON A WATCH.** "I'm having trouble on the Watch app on Android, Wear OS, where it's not working correctly, not connecting, not responding to touches. How can we diagnose this?" WHAT WAS WRONG ON HIS WATCH IS NOT KNOWN: his phone's log of the day before (report 21c7ebe3) has not one line from the watch, which is also what a watch app never opened looks like.
- *The check* (lib/watchCheck, components/WatchCheck, watchBridge startWatchCheck): Settings → Help → the watch's page. Pretend scenes go to the watch (Test 1 to Test 4), and three steps tick as it gets through: found, heard, a tap arrived. Play's own bridge neither sends nor hears while it runs, so nothing reaches the unit. Both watches. The log has every message, and "the watch check is over: …".
- *READ FIRST in his next log from an Android phone:* "[watch] a Wear OS watch with Fractal Remote on it is paired" or "no Wear OS watch … has been found" (new, once each time it changes), then "[watch] hello".
- *The watch app, 3.0.1* (wear/, sent by its own workflow, never by an update), five faults found by reading it: Google's list of which phone has the app can be empty with the app there, and the watch then said to install it and sent nothing (the phone is asked itself now, LinkCore probe); a look Google never answered was the last one ever made; Play opened on the phone was noticed only at the next check-in, up to twenty seconds later (every four on the waiting page now); live pictures came by a service the watch has to start for each, which may be why the tuner did not show on 17 December (an open app hears them itself as well); and a screen destroyed late took the new one's live pictures away.
- *`tuner.onUnit`* in the watch's picture is for the tuner shown on the unit alone: the watch says "On the unit" and Stop tuning. Not the unit's name: the privacy page lists what a watch is sent, and covers a choice made on the phone.

**Scene names kept on the device are checked against the unit over Bluetooth (3.0.72, 28 December 2026), for every account, on an FM3, FM9 and Axe-Fx III. NOT SEEN ON A UNIT.** A customer's report (95371870, an FM9 through a WIDI Master, an iPhone on iOS 16.7): "The App doesn't show the own scenes names". Names once kept were never asked for again, so a scene renamed on the unit or in FM9-Edit kept its old name until Refresh names. LIKELY THE CAUSE, NOT PROVEN: his log says nothing of names, but on none of five presets was there time for the eight questions between the chain and the end of the load (some 190 ms, where they take 330), which happens only where the names are kept. Now the kept ones still go up at once and lib/rig checkKeptNames asks after the preset has loaded, not within a minute for the same preset, and only a whole read replaces them; a lost answer is asked for once more. READ FIRST in the next such log: "the scene names kept for 397 were out of date …", "… are the unit's (4 named)" or "… could not be checked". If the last names it says are the unit's and he still sees others, the fault is elsewhere. Through a computer the same kept names are not checked (its own store is asked, as before). An AM4's come with every scene. test/scene-names-checked.mjs.

**The app sends its log by itself when something goes wrong, for people who said Yes (3.0.71, 27 December 2026).** "We already have the yes no question that says help make fractal remote better", and of its promise that the log never goes, "Why would it say that? That's the whole point". So the same card, in words that say the log goes and goes with the account; a Yes from before is asked once more and sends no log until then (SHARE_LOGS_KEY, `logsOn`). When: two minutes after a problem (lib/problem-rules' list), as the app leaves the screen, or at the next launch after a crash; once an hour, six a day (lib/auto-log-rules, lib/autoLog, test/auto-log.mjs). Signed in only, never in the demo, the phone's own log and not the computer's. It lands in public.auto_logs, linked to the account, 30 days: WHEN A CUSTOMER WRITES IN, LOOK THERE FIRST (join auth.users by the email they wrote from). The gear and problem notes still name nobody: never use a log to find whose one was. The website and the computer app send none.

**Feedback is on the front of Settings, and is the one place to send a log (3.0.70, 27 December 2026).** "Can we make it easier to send logs? ... Should be simple like send feedback. Type a message and optionally a screen shot. Just seems buried in a lot of menus." Its row is a card of its own over My rig, at both ends (out of Help; Troubleshooting keeps its Feedback row, which the fixed help sentence names). The phone's form (screens/Report) is the box, a picture, Send, and one line saying what goes; the two ticks, See what is sent and the small print are under Change. Send works with nothing written while the log is ticked, and the computer's own log goes too (computerPart). The Log page is as it was. Logs sent by themselves came next (above).

**A Pitch block's Shift reads right, and a VP4's own blocks have names (3.0.69, 27 December 2026), for every account. NOT SEEN ON A UNIT SINCE.** His report 21c7ebe3 ("VP4 errors", his Pixel Fold over a WIDI Jack).
- *Shift is answered as the signed whole number itself* (12 as 12, -12 as 65524), not a place: the app drew 12 as -24 and said every turn "did not take", though it had. Written as a place just past the number (am4-edit wholePlace, ForgeFX am4Nam.ts, CHANGED TOGETHER). Every other Pitch setting in that log is worded as the app names it, so the rule for its numbers is right.
- *Block 0x4A is the Multitap Delay*: a pedal called "0X4" that would not go off. It and six more only a VP4 has are named by their gen-3 numbers (fractal-sysex AM4_NEW_BLOCKS, ownBlocks VP4_OWN, ForgeFX VP4_BLOCKS), with on and off and channels. Only Multitap has knobs, by the same rule: READ ITS LINE FIRST ("read the multitap's settings one at a time … as the AM4 words them"). They cannot be added from the app yet.
- *The rest of that log is not new faults*: "did not take" on small values at 14:23 was the day before, on an older computer app; a capture refused at message 29 was sent again and kept.
- *A customer's Orange Pi Zero 2W is on an AM4 and "works well"* (27 December 2026, the first anybody has told us of; which steps they followed is not known).

**Nothing is sent to an AM4 once and forgotten any more (3.0.57, 24 December 2026): Bluetooth, or its USB cable into the phone, a VP4 driven as one too, for every account. NOT SEEN ON A UNIT.** "It seems a little more responsive than before over wireless MIDI, but 50% of the time you still get non-response ("didn't answer in time"; "refused"). It gets confusing ... It's not gig-reliable yet - which would be my goal" (the same customer on 3.0.56, an AM4 through a WIDI Jack, two pictures and no log: Edit with the amp open over "The unit did not answer in time.", and the chain editor's "slot 2 is still empty, and the unit answered “refused”" for a Pitch block). Every question was asked once and every change sent once, with nothing looking whether it arrived, so ONE message lost or held up on the way was an error, a dropped tap or a pedal lit the wrong way. "Refused" was the app's own word for a slot that read back empty.
- *AN AM4 ANSWERS EVERY CHANGE IT TAKES* (lib/am4-receipt): 64 bytes in the shape of the message sent, 18 for a save or a name, in turn with its answers to questions. Off his recording of VP4-Edit, 99 of 99. Over an adapter only a level's has been seen (his AM4 through a WIDI Jack, 9 December, 79 ms); a save's or a name's only over USB. It says the message ARRIVED, not that it was done: a slot is still read back.
- *So each change is followed until its receipt is in* (bleWire `sure`): none in its time (RECEIPT_MS), or an answer to something asked after it comes first, and it goes again, six times at most and never past a tap's own deadline. A newer press on the same setting takes it over. A preset, a knob, a level, a slot, a save and a name are NEVER sent again without asking the AM4 first where it is (`blind: false`, `look`): a preset loaded twice cuts the sound twice, and the rest could land in the next preset. Only a change the AM4 says is not there is said to have failed ("That didn’t get through to the AM4. Tap it again."), and a save says Saved only once the AM4 has.
- *A UNIT THAT SENDS NO RECEIPT IS FOUND OUT, never assumed* (`noReceiptFrom`, `VOUCHED`): after two changes seen to have landed without one, or four sends of a save each with an answer after it, each is sent once from there on that connection, as all were before. Values and saves are counted apart.
- *A press no longer waits for a question's answer* (`aside`): it goes out beside the one on the line. It waited, up to a second and a half behind one that was lost, and then was past its deadline and never sent. A pedal pressed while a scene is still on its way goes after the scene.
- *An answer never says which asking it is for*, so it is dated by the oldest asking it could still be for (lib/am4-askings), and one from before a scene, a preset or a press is not believed for after it. The same file measures the link, and a slow one is given longer.
- *Reading:* "which preset?" is asked up to four times; a lost one in a run is asked again; a block's settings that come back short or damaged (a lost piece used to put every value after it on the wrong knob) are read again, and then ONE SETTING AT A TIME; a panel's read is made again by itself (lib/askAgain) and then Edit draws **Try again**; a chain that could not be read is asked for again after 1, 2.5, 5, 10 and 20 s, with the first miss not said (lib/rig `chainMissed`); a pedal that never said is asked about up to four times more.
- *A block that would not go in* says which it was (lib/chainAdd `notAddedWords`): it never got there (tap again), or the AM4 had the message and left the slot. PITCH AND NAM NEED AM4 FIRMWARE 3.00, which was released for everybody on 10 December 2026 (V2.02 before it), and the app says so there.
- *On the bench* (a pretend AM4 over a link that loses one message in ten each way, 150 taps): 3.0.56 lost 22 taps, still showed the wrong thing 6.5 s after 37 of them, could not open the amp 14 times in 30 or add a block 11 in 30; now none of any. One in five lost: one pedal of 94, and nothing wrong 6.5 s later. Frozen for up to three seconds at a time: nothing lost. An amp takes over three seconds to open on a link that poor.
- *HIS PICTURES WERE TAKEN ON A MAC WITH THE iPHONE SHOWN ON IT* (iPhone Mirroring), which uses the phone's own radio the whole time, and Fractal Studio had been on the same adapter. Neither is proven to be the cause.
- READ FIRST in the next AM4 log: "no receipt for … sent again, 2 of 6" (how often says how poor the link is), "never got through", "arrived after all", "this AM4 sends no receipt for …" (then the resending is off, and why has to be found), "this AM4 answers some questions ahead of a change’s receipt", "this link is slow: …", "…’s settings came … values short", "asked one at a time: … of … answered".
- *Left:* an amp can still fail to open where the link is both 0.6 s there and back and losing one in twenty (3 of 30); the first save on a connection whose AM4 never confirms one takes about four seconds; and AN FM3, FM9 AND AXE-FX III ARE AS THEY WERE: a lost message there is still a lost tap or an error, and the same cure needs their receipts looked at first. Through a computer nothing changed.
- test/am4-sure.mjs runs it all, the whole phone over the real wire included (its lossy run is the customer's link as near as anyone can say); 67 deliberate breaks, each seen to fail a test. AN OLD TEST CAUGHT THE WORST SLIP OF THE FIRST CUT: Play waited for a question of Edit's that was itself waiting for Play, ten seconds of it (`onItsWay` never hands anybody a question that stands behind them).

**An AM4, and a VP4 driven as one, is quicker over Bluetooth or its USB cable into the phone (3.0.56, 24 December 2026), for every account. NOT SEEN ON A UNIT.** "That's the set up I use for my AM4": the customer whose email said Bluetooth was slow (below) has an AM4 through a CME WIDI Jack. No AM4 log was to hand. The timings are from two logs of his own VP4 over a WIDI Jack (18 December) and his MIDI Monitor recording of VP4-Edit, which is the AM4's messages.
- *What was slow:* eight questions after every scene, each waited for across the Bluetooth hop (785 ms a scene in his log); a new preset's pedals 0.9 to 1.5 s; and the scene names, read out of the stored preset whole: four seconds with nothing else sent, some nine seconds after landing on a preset. A PEDAL TAPPED IN THAT TIME WAS HELD, OR NEVER SENT.
- *The scene names come with the answer that says which preset the AM4 is on* (bleWire am4Scene, am4SceneNames; ForgeFX had read them there since 1.87.47). The stored preset is read whole only after Refresh names, and only where those four are blank.
- *Questions go close together* (bleWire askEach): the next goes once the last one's answer has had its time on the MIDI cable, four out at most, a tap always first, a lost one asked again by itself, and after three bad runs running that connection asks one at a time. VP4-Edit NEVER DOES THIS (26,711 questions, never two at once); what says a unit takes it is that his VP4 answered a question that reached it while it was still sending.
- *And:* the slots are not asked for again after a scene (the watch hears them every two seconds); the pedals are read 300 ms after a preset, not 800 (rig AM4_SETTLE_MS: in the recording every one was right from 209 ms); the tuner asks three readings together, not four one after another; a pedal tapped while the pedals are being read is asked about again (it could end lit the wrong way: 16 taps of 81 on the bench).
- *A SECOND LOOK, SINCE NOBODY HAS SEEN AN AM4 ASKED THAT SOON* (bleWire lookAgain): the first three scenes and presets on a connection are asked about again a moment later. READ THESE LINES FIRST in the next AM4 log: "the pedals asked 40 ms after the scene was chosen were the same 600 ms after it, 1 of 3" is as it should be; "had changed" is an AM4 slower than a VP4, whose pedals the app has read again and which it gives the old time after a second one; "asked close together went unanswered" is one that misses questions.
- *On the bench* (a pretend AM4, 24 ms each way, which gives the old app his log's own 0.8 s): a scene's pedals 815 to 305 ms, a new preset's 1425 to 565, its scene names 9 s to 0.3, the tuner 2.6 to 7 readings a second, a NAM block's knobs in Edit 1038 to 526 ms. test/am4-quick.mjs runs it all, the whole phone over the real wire included; 35 deliberate breaks each failed a test.
- *Not changed:* an FM3, FM9 or Axe-Fx III, and an AM4 or VP4 through a computer. The comment in shared/bluetooth-gear.mjs that an AM4's scene names take seconds is out of date and left: that file is inside the computer app, and a change to it is a computer release.

**A block's on and off and its channel are done when the unit answers, over Bluetooth (3.0.53, 24 December 2026), for every account, on an FM3, FM9 and Axe-Fx III. NOT TIMED ON A UNIT SINCE.** A customer by email: over a WIDI the app's performance "is pretty weak", another app does "much better" there, and a cable is fine. Which unit, which phone and which part felt slow were not said. What the logs on hand show (report 7031138a, an FM9 through a Yamaha adapter, not a WIDI): every on/off and channel tap took 124 ms, because `fire` held the line for the whole of WAIT.watch (120 ms) in case of a refusal, though the unit answers such a set with the set itself (46 ms in the one time on record). That answer ends the wait now (bleWire `ownAnswer`, in `heard`), never where a question has been echoed on the connection (MIDI Thru).
- *What else is slow in that log, NOT CHANGED:* a preset change took 0.9 to 2.3 s (the 0.4 s settle, then the status, the grid read for the block order the first time a preset is seen, and the names); a block's settings 0.4 to 0.9 s, the whole block each time, and read again to check every knob let go of; a knob's own write still holds the 120 ms, since no answer to one has been seen. A log from a WIDI with taps, a preset change and a knob drag in it says which to do next.
- *The "crash" in the first problem notes* ("unhandled promise in look < next < step", 3.0.50) fits lib/reviews asking lib/rig for `rigState`, a name it never had: fixed in 3.0.52, with test/imports-exist.mjs. One on 3.0.52 or later is something else.

**The top half of the Duo held upright is an iPad's Play, and Laptop mode's words fit (3.0.52, 23 December 2026), HIS ACCOUNT ONLY as the Duo's extras are.** Laptop mode came up on his Duo (his picture, the first look on one) and a tap on the top screen opened All presets on the bottom with Play in the top half: "It did take over, but when you tap the top screen, then it swaps to that second one", and "Need to make it more like an iPad view on the top type screen". That Play had two rows of buttons, a scene row and its pedals cut off, and Swap under the Live pill. Now (Stage `stacked`, App `stackSides`, lib/squarePlay halfPlan; test/duo-half.mjs): scenes left, pedals right, filling the half with nothing to scroll (his eight and twelve are three level rows of one size; sixteen pedals go under one row of scenes), six buttons in one short row, the preset's name up in the top bar (components/PlayHead), and the sides' words there round icons (RailIcon `bar`). HIS DUO'S TEXT SIZE IS A NOTCH OVER STANDARD (about 1.12), which is why "Next: TEST 3" was cut by the fold: words sized to their room (LaptopView, StageView) say `allowFontScaling={false}`. In Stage view that was every customer's fault with bigger text. NOT SEEN ON THE DUO since.

**DRAW THE SCREEN BEFORE IT GOES OUT: `node scripts/phone-in-browser/picture.mjs` runs the whole phone app in the demo in a browser at any window and text size and takes a picture** (its head says how; a work folder outside the repository). It drew both of the faults above as his phone had them. Use it for any change to how a screen looks, at scale=1 and scale=1.12 at least, and with customer=1 for what everybody else sees. Bundling it also found `rigState` in lib/reviews (3.0.50), a name lib/rig never had: the days a unit was connected were never counted, and its test had stood in a rig that had one. test/imports-exist.mjs asks that of every import now.

**Laptop mode: the Duo half folded and standing up. Built 23 December 2026 (3.0.51), HIS ACCOUNT ONLY, a Duo extra of its own ('laptop'), on until switched off. NOT SEEN ON A DUO.** "I know if you fold your screen halfway like a laptop, you can set it up to do something cool. Any other ideas for the duo", then "Yes" to a picture and building it (docs/two-sides/duo-laptop-mode.png, drawn from the app's own component). Half folded with the fold across the middle, the top screen has the preset, scene, what's next, the tuner and the song's notes; the bottom one Play's own scenes, pedals and row of buttons. IT IS STAGE VIEW, opened by the fold and drawn another way (components/LaptopView; rules lib/duoLaptop, run by test/duo-laptop.mjs), so the tuner, back and a link that is down follow Stage view's rules. What is beside Play is put away while it stands and comes back when flat; Edit or All presets opened from it goes on the bottom screen as ever, and closing it is Laptop mode again; Done leaves Play until the phone is opened flat and propped up again, or Stage view is opened by hand. THE HINGE IS THE PHONE'S OWN SENSOR (lib/foldSensor onFoldReading, lib/duoLaptopHere), right in his logs at 91, 105 and 117 degrees: up from 55 to 145, kept from 40 to 160, after half a second there. Play's tiles are made once (screens/Stage `sceneTiles`, `pedalTiles`, `looperPedal`) and drawn in either place. OFFERED, NOT ASKED FOR: Edit as a mixing desk, a book mode with the notes on one page, and the fold as an expression pedal. NOT POSSIBLE, by Apple's own answer: showing the preset on the outside screen while the inside one is in use (cameras and alarms only).

**The Duo's other three: top and bottom, Edit across the fold, Stage view across the fold. Built 17 December 2026 (3.0.26), HIS ACCOUNT ONLY, each a Duo extra of its own, on until switched off. NOT SEEN ON A DUO.** "What suggestions do you have to improve the iPhone duo layout?", then, of three pictures (in the session's scratchpad, not the repository), "Yes, build all three". The rules are mobile/src/lib/duoStack.js (pure; test/duo-extras.mjs). (1) `stack`: an iPhone, not an iPad, with a window taller than wide and at least 600 across (`duoUpright`) is the Duo opened with its fold ACROSS the middle; App counts it as two sides (`big`), and components/Sides lays them one over the other (`column-reverse`, so Play is on top where it is on the right side by side, and Swap turns them over), each side's height from where the frame starts down the screen (components/SidesStack StackTop, lib/duoHere stackHere, `stackSplit`), clear of the fold by FOLD_BAND. No handle there; the top bar's buttons are one short row (SidesLead `stacked`). Play in the top half lays itself out from its own size. (2) `editSpread`: Edit filling the Duo opened (Full screen with Edit beside Play) draws its page on the first screen and the open block's knobs on the second (Edit `spread`, SidesStack EditSpread), from the fold App already knows (splitSides). (3) `stageSpread`: Stage view where Play says its screen has a fold (Stage `viewFold`, lib/foldSeam) puts the short row, the tuner and the words on the first screen and the scenes, two across, and Previous and Next on the second (StageView `spread`, `foldColumns` from its own place on the screen). Off, or anywhere else, each screen is what it was. NOT KNOWN: whether the Duo's window upright is 669 by 951 as the plan's numbers have it, and whether iOS keeps any points clear at the fold when held that way.

**The rest of the Duo's extras, each with its own switch: built 30 November 2026 (2.6.2), HIS ACCOUNT ONLY. NOT SEEN ON A DEVICE.** "I want all of them built. I already 2.35 on my phone duo. And then I wanna be able to test them and turn them on and off while testing so I can see the differences on my phone only." Five switches now, in Settings → Play screen → Tiles & scenes, drawn for his account on an iPhone, each on until switched off (lib/duoExtras `DUO_EXTRAS`, `loadDuoExtra`; 'open' is the 2.6.1 switch under its old key), and each asked only on the Duo OPENED (App.js `duoHas`). (1) *Pop-ups on one half* (`sheets`): App tells lib/duoHalf where the halves are and where the last touch landed (the root's onTouchStart); components/Sheet asks as it opens (`halfForSheet`) and is drawn over that half alone, the second by default. A SHEET IS STILL A MODAL OVER THE WHOLE WINDOW: the other half is seen, not touched, and a tap on it closes the sheet. Touches inside a sheet are not heard by the root, so a sheet opened from a sheet comes up where the first did. (2) *Settings side by side* (`settings`): components/DuoSettings draws two of the Settings screen, the first held on the list (`pane="list"`: a layout effect hands each page to `onPick` and goes back to the list), the second made afresh at the pick. Two copies of one screen, so each keeps its own state; a page that changes what the list shows may need the list redrawn. (3) *Gig* and (4) *Preset tiles* (`gig`, `tiles`): two more tools beside Play (lib/twoSides `TOOLS`, off unless `gigOffered` / `tilesOffered`, which only App's Duo flags say), drawn by components/DuoSides: Gig is the song's notes over a NEXT card and big Previous and Next; Preset tiles is Play's views' own tiles two across. They reach the unit through Play alone: Stage hands its `step`, `goTo` and what it knows to lib/playHands each draw, and the sides call those, so they send only what Play's own buttons send. Either as a screen without its switch, or off the Duo opened, is Play. The first extra keeps them as it keeps any tool. To open any to everyone: his word, and a What's new line marked `only: 'ios'`.

**The iPhone Duo's own extras, behind a switch: started 30 November 2026 (2.6.1), HIS ACCOUNT ONLY. NOT SEEN ON A DEVICE.** "What other features can we add to the iPhone duo?? ... just what we can do with the iPhone duo specifically", then, shown six pictures (in the session's scratchpad, not the repository), "doing it on my account only, can I have a way to turn it on and off so that I can compare the two?" mobile/src/lib/duoExtras.js (pure, test/duo-extras.mjs): the Duo opened is an iPhone whose frame keeps one side clear by 40 points more than the other (lib/foldSeam's number) on a window showing two sides; nothing else answers so. THE SWITCH is Settings → Play screen → Tiles & scenes → iPhone Duo extras, drawn for his account on an iPhone only, on until switched off (`fractal.duo.extras`); every Duo extra asks it. THE FIRST EXTRA: as the Duo opens with Play alone, the tool last beside Play there (Edit, Setlists, All presets or Notes; never the tuner or a held block's knobs) opens in the second half, kept across launches (`fractal.duo.tool`); a tool closed with Done while it is open is forgotten. THE SIX PICTURES: 1 this; 2 pop-ups on their own half; 3 Settings, Setlists and Edit as list and detail; 4 a gig layout (scenes, song notes, next); 5 presets as their own half; 6 the tuner in a half, WHICH THE APP ALREADY DID (lib/twoSides tunerGoes: with Play alone on a big screen the tuner opens beside it). 2 to 5 are NOT BUILT; he has not said which he wants. A sheet is a Modal over the whole window, so for 2 the other half can be SEEN beside a sheet kept to one half but not touched without a non-modal sheet. To open any to everyone: his word, and a What's new line marked `only: 'ios'`.

**And in the top bar's pill, beside Live (2.6.0, 30 November 2026), the same switch: OPEN TO EVERY ACCOUNT SINCE 2.6.8 (3 December 2026; his account only until then). NOT SEEN ON A PHONE.** "Make the ax3 text in the top next to live rotate through the colors like the others we did." components/TopBar draws the pill's unit name with CycleName (which passes `numberOfLines` and the rest on to its Text now): an Axe-Fx III's turns through the colours, every other name is plain. The pill is on every screen, so this one is always in view while an Axe-Fx III is linked.

**And on the Bluetooth page's unit tabs (2.5.9, 29 November 2026), the same switch: OPEN TO EVERY ACCOUNT SINCE 2.6.8 (3 December 2026; his account only until then). NOT SEEN ON A PHONE.** "Have the rotating colors on the AC3 do the same thing on the Bluetooth. Connection screen" (AC3 is the AX3). The Axe-Fx III's tab wherever the units are tabs (components/Tabs: Your unit on the Bluetooth page, How to connect and Troubleshooting, and Switch unit) has its name in the same turning colour. A button's words take no animated colour, so the colour is held in state and stepped every 200 ms (components/CycleName `useCycleInk`, lib/logoCycle `colorAt`, `STEP_MS`), only while such a tab is drawn; bright on an unlit tab on the dark theme and deep on the light one (Press `inkColor`), deep on the lit, picked one on the dark theme so it reads on the amber (Press's new `inkOn`) and the lit tab's own ink on the light theme, whose amber is dark, and the button's own grey while the tabs are shut. Since 2.6.8 every name and tab is on the wall clock, so they are in step (they were not: each started its own turn).

**The Axe-Fx III's name goes slowly round the colours on its card in Which unit: built 28 November 2026 (2.5.8), OPEN TO EVERY ACCOUNT SINCE 2.6.8 (3 December 2026; his account only until then). NOT SEEN ON A PHONE.** "On the screen for the words Axe-FX lll the real unit, it's words light up in like a rainbow slow pattern that changes colors. Can you research that pattern and let's make the words on this one do the same thing, just like on the real unit" (with the Which unit sheet). WHAT THE UNIT DOES, from owners' posts on Fractal's forum as search results quote them (the forum refuses a cloud session): the lit name on an Axe-Fx III Mark II is ONE colour at a time; its Logo Color setting (Setup, Utilities, Display) is "cycle" as it comes, which moves slowly through all the colours at a pace that cannot be set, or one fixed colour. HOW LONG ONE TURN TAKES IS NOT KNOWN; 24 seconds was chosen (`CYCLE_MS`) and is his to change. mobile/src/lib/logoCycle.js (pure: which names, the colours, the stops; test/logo-cycle.mjs) and components/CycleName.js, drawn by UnitCard for the unit's name: an Axe-Fx III's only, one colour for the whole name, round the wheel and back with no jump; plain where the device asks for less motion. The app's own type in colour, no logo or artwork of Fractal's. On Which unit's cards (Settings and the sheet) first; since 2.5.9 and 2.6.0 the unit tabs and the top bar's pill too (the two sections above), never Play's tiles. The switch is `AX3_NAME_COLORS_FOR_EVERYONE` in features.js, true since 2.6.8 (false until 3 December 2026). ON THE LIGHT THEME THE NAME IS DRAWN DEEP since 2.6.8 (lib/logoCycle `DEEP`, the lit tab's colours): the bright ones fell to about 1:1 on white at yellow, so the name vanished for a few seconds of every turn; the deep ones read at 4.5:1 or better on the light card, page and pressed row at every hue (test/logo-cycle.mjs measures it). The dark theme's are as they were.

**Which unit's cards carry the computer app's version, and nothing of its update (2.5.7, 28 November 2026), for every account.** "Move the part that says what version it's on up into the other card that's green and then get rid of the rest of the card that talks about the version and when it's gonna be updated on the next computer. We don't need to know all that that way we can fit most of the stuff on the screen easier" (with the Which unit sheet: under each unit's card a second card, "v2.5.0 · Version 2.5.5 is ready. It goes in…"). components/HostUpdate `HostUnitCard` is UnitCard with `version` ("v2.5.0", lib/hostUpdate `hostCardVersion`) after the computer's name; `HostCardLine`, `hostCardLine` and "Pick it to update it." are gone, in Settings and in the sheet off the unit's name. How the update is going, and Update now, are still under the computer's card on Settings → Phone & computer (components/HostUpdate), for the computer driven only. Read every "Which unit … gives each computer's version and that line too" above as the version alone. Not seen on a phone.

**On a screen with a fold, Play's two halves are equal and the fold is the gap between them (2.5.6, 28 November 2026), for every account. NOT SEEN ON A DEVICE.** "I just got my iPhone duo. Here is a screenshot in landscape mode with the iPhone duo open into dual screen and remember I now have the android version, the pixel fold as well, so we gotta make sure that they look good on both of those devices." HE HAS A DUO AND A PIXEL FOLD NOW. His picture (Play alone on his AX3, 2.4.6): 951 by 669 points with the 84-point strip down the right, the plan's own numbers, so docs/two-sides's Duo sums are right. Play filled the screen (lib/squarePlay) with eight scenes three across and twelve pedals four across, every tile one width, so the line between the halves was 53 points left of the fold and THE FOLD RAN DOWN THE FIRST COLUMN OF PEDALS. Now mobile/src/lib/foldSeam.js says whether Play's screen has a fold (an iPhone with one side kept clear by 40 points more than the other: the Duo's strip; on Android, Play wider than tall, 600 to 1000 across and no more than one and a half times as wide as tall: a Pixel Fold opened is about 841 by 673), only with Play alone and opened up. There Play is centred on the screen whatever the size step (Stage `seam`, `fillEdge`, `centre`), tilePlan's `seam` makes the two halves equal with each half's tiles as wide as their own half allows (`half`), and one over the other every row is an even count. With a block's knobs open in the scenes' place the pedals are as they were. A small 4:3 Android tablet reads as a fold and gets equal halves, which costs it nothing. NOT DONE: the fold sensor is still only logged; the Stage view, Edit and the other pages were not looked at on a fold; the Pixel Fold's real numbers are not known (no picture or log from it since 2.4.4). HIS DUO AND HIS iPHONE WERE ON THE APP STORE'S 2.0.0 COPY, WHICH STOPPED AT UPDATE 2.4.6 on release day for 2.3.5 (his picture and his 26 November log both say v2.4.6): nothing merged since reaches them until they take 2.3.5 (TestFlight build 34, or the App Store once he has sent it for review and Apple approves it). He was told.

**An AM4's presets can be backed up and put back through a computer: built 26 November 2026 (2.5.5), OPEN TO EVERY ACCOUNT SINCE 2.6.8 (3 December 2026; his account only until then) (the Backups page's and the automatic copy's own switches). NOT SEEN ON A UNIT.** What 2.5.4 left out, built the same day because his log's failure was on the AM4.
- *The engine* (ForgeFX 355e079, the computer release that came with 2.5.5): am4.ts has `dumpRaw`, the same whole-preset read as its backupPreset, so POST /backup/preset/:n keeps an AM4 slot in the version store (named an AM4's, an empty slot nothing to keep). The AM4's raw bytes differ export to export, so the store's "same preset twice" check may not catch a repeat: each save's copy can be a new one (thirty a slot, oldest going).
- *THERE IS NO PLAY IT FOR AN AM4.* The computer has no way to load a preset into an AM4's edit buffer. A snapshot goes back by being sent again as it came, which WRITES THE SLOT its header names (POST /preset/restore, the engine's restorePreset; the codec calls same-slot replay hardware-verified). So src/lib/restoreViaComputer.js `VERBATIM_UNITS`: a Put back keeps its copy of the slot first as ever, sends the dump (`api.restoreDump`), and asks the unit to load the slot again where it is the one playing (`api.reload`, App.jsx: selectPreset); a Play it is refused in words (`AM4_NO_PLAY`). The phone draws no Play it on an AM4's rows (lib/backups `playsHere`) and says why.
- *An older computer app* (known to be older than 2.5.5, `AM4_BACKUPS_FROM`) is told to update in place of a button that fails (`am4TooOld`); one whose version is not known is let try. COMPUTER_NEEDED did not move. His Pi 3 was on 2.3.7 in the log with 2.4.3 waiting: it has to take this release first.
- *NOT KNOWN:* that an AM4 files a re-sent dump (the claim is the codec's), whether the unit loads the slot again by itself, how long the copy before a save adds on a Pi 3 (the dump is 12 KB; its read once needed three tries there), and whether firmware 3.00's dump is the size the codec expects.

**A save keeps a copy of the slot first, and Edit has Restore preset: built 26 November 2026 (2.5.4), OPEN TO EVERY ACCOUNT SINCE 2.6.8 (3 December 2026; his account only until then), through a computer, on an FM3, FM9 or Axe-Fx III. NOT SEEN ON A UNIT.** "It was trying to save a FM3 preset or something when I was on an AM4", and "let's make it back it up automatically when someone changes a preset or adds a NAM block ... after they save there's a button somewhere, probably the bottom of the page ... Restore preset. And that only needs to be there if they've changed that preset ... a drop down menu where they can select previous presets and it shows the date ... play it from there, or click restore." (his log: an AM4 on the Raspberry Pi 3, computer app 2.3.7.)
- *What his log showed.* Back up this preset on the AM4 answered "Couldn't back up slot 92" twice: THE ENGINE HAS NO SNAPSHOT OF AN AM4 (ForgeFX's /backup/preset and /version routes want the driver's dumpRaw and loadPresetBytes, which am4.ts has not; it has backupPreset and restorePreset, another road). And All listed an FM3's backups, kept on that Pi from when an FM3 was on it; Play it and Put back on one were refused by the computer ("That snapshot is from an FM3"). Nothing was written. On the Axe-Fx III (Pi 5, computer app 2.5.0) a keep, a Play it and a Put back all worked: THE FIRST BACKUP, PLAY AND PUT BACK FROM THE PHONE SEEN ON A UNIT.
- *Fixed for the page (his account's):* a backup the computer says is another unit's is left out of the list (lib/backups `otherUnits`, `backupRows({ unit })`; one whose unit is not known is kept), and an AM4 was told backups aren't available for it yet (until 2.5.5, above).
- *The automatic copy.* A save from the phone through a computer says `keepFirst: true` in its request (components/SaveToSlot, lib/saveViaComputer), and the computer app's window takes a snapshot of the slot AS IT IS SAVED before it stores over it (src/lib/restoreViaComputer.js `keepBeforeSave`, in App.jsx carryOutSave, after "still wanted" and before the name is written). So the newest backup of a slot is the version the last save replaced; the engine keeps thirty a slot and does not keep the same preset twice. NEVER IN THE SAVE'S WAY: refused, failed or slower than 8 seconds (`KEEP_FIRST_MS`), the save goes on, and the answer says `kept: false`. A save that does not ask is the save it always was, and an older computer app ignores the word. It made a computer release (the window's code and shared/save-wait.mjs, which passes `kept` through); COMPUTER_NEEDED did not move.
- *Restore preset* (components/RestorePreset, at the foot of Edit under the knobs): drawn only where the computer holds a backup of the preset the unit is on, with how many; a tap opens them in a sheet, newest first, each with when it was taken, Play it and Restore (the Backups page's own list and asks, `<Backups only />`). The save's answer says "The version before it is backed up: Restore preset is at the bottom of Edit." where the computer kept one (`savedWords`). Read again when the preset changes, when a save lands and when the sheet closes.
- *The switch* is `AUTO_BACKUP_FOR_EVERYONE` in features.js, true since 2.6.8 (false until 3 December 2026) (lib/useBackups `useAutoBackup`). It does not need the Backups page's own switch.
- *NOT BUILT:* over Bluetooth or the cable (a save there goes straight to the unit, and reading the preset whole first is half a minute over an adapter: the phone's own backups page is the way there for now); a save made at the computer's own window or in the browser (no copy is taken first there); a button on Play. What a snapshot before a save adds to the save's time on his units is not measured (the log's "kept a copy of the slot first" step has the milliseconds, in the COMPUTER's log).

**The knobs panel of a big screen has the pop-up's doors (2.5.3, 26 November 2026), for every account. NOT SEEN ON A DEVICE.** "I'm not seeing the Tone 3000 on the AM4 on the Raspberry Pi." (Play on a fold opened up, 2.5.2, his AM4 through the Pi 3: he had held the amp, and its knobs were in the panel beside the chain with nothing over them.) On a big screen a hold opens the panel (components/BlockSide, lib/twoSides holdGoes), not the pop-up, and Swap for a NAM block, TONE3000 and Swap for another pedal were only ever drawn in the pop-up (Stage ChannelSheet): on an iPad, a fold opened or any wide window there was no way to them from Play. components/PanelDoors `usePanelDoors` is those three by the pop-up's own hooks (so the same switches: the pedal swap is every account's since 2.6.8), drawn by BlockSide over and under Edit's block view, with TONE3000's page in the knobs' place while it is up. A swap hands the new block to the app's own hold (`onMove`, App `holdBlock`, Stage `onHoldBlock`), since the panel closes when its block goes (KnobsFollow); after an amp's swap it opens on the NAM block's captures (`straight`). A Get marks the preset changed, so the panel's Save comes up. The panel's title gives a name in small letters its capital ("amp" from an AM4 through a computer). NOT IN THE PANEL: an AM4 NAM block's Capture button where the block has no knobs (the pop-up's HeldCapture); with knobs it is Edit's own. WHEN A DOOR IS ADDED TO THE POP-UP, ADD IT TO PanelDoors TOO: test/panel-doors.mjs only holds the three there are. HE ALSO ASKED what "Around this one" means over Play's preset tiles (his account's Play views): the tiles are the presets numbered around the one playing; the View button changes it to the setlist that is on, starred, or the same colour tag. If the words are unclear to him they are lib/playView's.

**Fit to screen squeezes the page when the tiles alone cannot fit it (2.5.2, 25 November 2026), for every account, the phone only. NOT SEEN ON A PHONE.** "When fit to screen is selected (which I believe should be the default setting) we should have everything actually fit on the screen so that you don't have to scroll up or down" (Play on his AX3 through the Pi 5, an iPhone 17 Pro Max: eight scenes, twelve pedals, and Tuner, Edit and Tap cut off). Fit IS the default (loadFit's fallback), and it shrank the tiles alone: a scene tile is never shorter than its number over its name (68 in his picture) nor a pedal than its picture over its letters (52), so with Fit's tile at its 44 floor the page was still some fifty points over. Now (mobile/src/lib/fitSqueeze.js, test/fit-squeeze.mjs; Stage `squeezed`): with Fit on, on a phone's plain page (never wide, in a side or on its side), once Fit's tile is at the floor and the page is still over, Play is drawn `tight`, exactly what the Smallest size already gives up (section gaps 16 to 12, the preset button 68 to 56, the bottom buttons 56 to 48, the padding under them 32 to 16: about sixty points), and Fit's correction starts again in that room. Kept for as long as the screen and the tile counts stand (`squeezeKey`, which leaves out the chain loading, so the buttons do not jump between presets of one size). THE FIFTY POINTS ARE MEASURED OFF HIS PICTURE, and the test's page is a model of Stage's sums, not Stage: if his preset still scrolls, the next things to give are the scene tiles' own least height (the number beside the name in place of over it) and the two headings. A preset too big even for that still scrolls, as before. The browser has none of this.

**A computer's events say which computer sent them, and the app uses only the driven one's (2.5.0, 25 November 2026; ForgeFX 8154957, a computer release). NOT SEEN ON A UNIT.** "Tuner is tripping out going back and forth like 20 times a second" (his pictures: "C#2 −36 cents" and "A#2 −9.249712944030762 cents"). TWO COMPUTERS' TUNERS, INTERLEAVED: every computer on an account forwards its live events (tuner, scene, tempo, param, changed) to the one relay channel with nothing saying whose they are, and the phone and the browser handed all of them on. The long decimal was an AM4 driver's unrounded cents; the whole one a gen-3 unit's on another computer. Now the engine puts its name on each event (remote.ts, `host`, the name addressed requests are matched by), and with a computer chosen the phone (lib/relay.js) and the browser (src/lib/remote.js) drop an event that names another, once in the log: "an event (tuner) from …, which is not the computer driven (…): not used". Cents are whole at both drivers and wherever a reading enters a store. FOR A COMPUTER APP OLDER THAN THIS RELEASE (events with no name), one stopgap on the phone only: a reading with part of a cent while the driven unit is not an AM4 is another computer's AM4 and is dropped (rig `anotherUnitsTuner`); the other way round (an AM4 driven, an old gen-3 computer beside it) stays mixed until that computer updates. WHY BOTH TUNERS WERE RUNNING, from the code, not proven: a tuner's readings on the engine have no lease, so one opened on a computer keeps polling until a close reaches THAT computer; picking another computer with the tuner open, the app killed or a close dropped leaves it on. NOT DONE: a lease on the engine's readings (both ends, a computer release), and a close sent to the computer being left when the pick changes. A stale tuner no longer shows, but still polls its unit.

**An AM4's slow rates read with two places through the computer too (2.4.9, 25 November 2026; ForgeFX 219fbc6, a computer release). NOT SEEN ON A UNIT.** The rounding is the codec's (forgefx-midi DISPLAY_PRECISION.hz = 0), left alone; the engine (server/src/am4Rates.ts, am4.ts blockParams `#slowRates`) reads the block's register once more (fn 0x1F) where it has a Hz setting whose top is 20 or less, and takes that number unless it disagrees with the whole one by more than 0.5 or does not answer. am4Rates.ts AND mobile/src/lib/am4-edit.js `placesOf` ARE CHANGED TOGETHER. Fifteen settings (chorus, tremolo, flanger, phaser, filter, rotary and delay rates among them). NOT KNOWN: that an AM4 answers the second read of the same block, and whether one more read a block is heard. A computer app older than this release still reads them whole.

**Connect says it is looking, and a computer is named only once it is the one driven (2.4.9, 25 November 2026), for every account. NOT SEEN ON A PHONE.** The two left from his 22 November log. (1) From the tap on Connect the Bluetooth page shows a turning circle and "Looking for your adapter…" (Android adds "this can take about ten seconds"), the button reads Looking… and a second tap starts nothing (lib/bluetooth `searching`, lib/searchWords; the page was only told once the scan had begun, after Android's permission question). Why the list itself took ten seconds is NOT explained: adapters are listed as the scan finds them. (2) THE CAUSE OF THE WRONG NAME: the read of the computer's name is the one read never held back while the app counts which computer it drives (relay.js `neverHeld`), so the quicker computer answered it while the unit and blocks came from the one picked. lib/hostName now uses a name only once the driven computer is settled, and never another computer's after that; the log says "a computer said its name before the count has said which one is driven: not used yet". LEFT, and it needs the computer app to sign its answers (a computer release): on an account with no pick recorded yet, reads in the first 1.5 seconds can be answered by different computers.

**The trial email is two emails now, and nobody is approved by hand: built 11 December 2026 (2.7.15). ON THE SERVER SINCE 11 DECEMBER 2026, EACH STEP ON HIS APPROVAL OF THAT ONE COMMAND, AND THE EMAIL IS STILL OFF: the migration (the file as it is on main, through the management API), then `trial-nudge` version 3 (verify JWT off) and `grant-access` version 21, deployed from main's files at f11bb3f with `npx supabase functions deploy <name> --use-api --yes --remote=biznwrqeckviawjuhvyg` (SUPABASE_ACCESS_TOKEN from the session's SUPABASE_TOKEN; `--no-verify-jwt` for trial-nudge). THE DEPLOY TOOL REFUSES AN AGENT'S RUN WITHOUT ITS OWN `--yes` ("ask the user before re-running with --yes"), and the session's own guard wants his approval of the exact command, so a deploy is always asked for with the whole command, `--yes` in it. Checked after: the switch false, nobody emailed, no extension made, and the 19:41 UTC hourly run of the new function answered 200 with "switched off, nothing sent and nobody given more time; 0 with a week added, 0 asking and 10 follow-ups with a week added would go". The privacy page says two emails since 2.7.19. LEFT, HIS: Send me a sample (three emails), then the switch.**

> "I wanna update the trial email first. I don't wanna have to manually approve people. So maybe on the second email for people that have connected a unit, wait one week to see if they purchase, and then if not send an email automatically, giving them the trial extended?" (Justin, 11 December 2026)

- *The follow-up* (shared/trial-rule.mjs `followPlan`, `FOLLOW_AFTER_MS` 7 days, `FOLLOW_UNTIL_MS` 30 days): an account that HAS connected a unit, whose trial ended at least 7 and less than 30 days ago, that has not bought and has never had an automatic week, is given 7 more days by itself (the same `extend_trial(…, 'auto')`: one automatic week an account, ever) and one email says so ("7 more days of Fractal Remote, on me": "Your free trial of Fractal Remote ended a little while ago, and I didn't want that to be the end of it…"). The 30 days are what lets the switch pick up the recent backlog the first time it is turned on, 25 an hour.
- *The last-day email is as it was*, except that 'ask' no longer offers more time for a reply (nobody is approved by hand), its footer says "I'll send one more at most", and a trial that has had the follow-up never gets it afterwards (`nudgePlan`'s `followed`; `trial_nudge_due` has `t.followed_at is null`). Somebody who never connected still gets the week with the last-day email, and no follow-up.
- *AN iPHONE OR iPAD'S TRIAL STILL GETS NO WEEK BY ITSELF* (`FOLLOW_ON_IOS` false, and `trial_follow_due`'s platform list, WHICH CHANGE TOGETHER): Apple's 3.1.1 trial item is "7-Day Trial". On 11 December 16 of the 29 connected, ended, not-bought trials were iPhone ones, so this leaves out more than half; he was asked whether to include them. Including them is that constant, the SQL's list, and a redeploy.
- *The database* (supabase/migrations/20261211_trial_follow.sql): `trials.followed_at` and `follow_kind` ('extend', 'owed', 'refused'), `trial_follow_due`, `trial_follows_due` (owed rows first), `claim_trial_follow`, `note_trial_follow_kind`, `release_trial_follow`, and `owner_trials` passing the two new fields. Service role only, as the first file.
- *A week added is never added in silence, and never twice.* Claimed first; the week before the email; if the mail service turns the email away, or the database throws while adding, the row is marked 'owed' (never released), and the next hour says the week as added and adds nothing, for two days from when the week was added. A refused address is 'refused' and never tried again. A refusal in the last-day loop stops the run before the follow-ups.
- *Send me a sample is three emails now.* The same switch governs both; Developer → Trials' card and the turn-on question say both (shared/admin.mjs, so this made a computer release). The pages do not draw `followed_at` yet: the extension itself shows on the row as an automatic week with its date.
- An independent read (three lenses, each finding checked) found fifteen things before it went out, all fixed with a test seen to fail without its fix: iPhone rows that are never claimed held the front of the 25-row list for weeks; an owed email sorted behind every ended trial and could miss its two days, and with a refused mail key a fresh week was added every hour; a database throw could leave a week with no claim.
- STILL HIS: read the three samples, then the switch. NOT SEEN: a real run with the switch on.

**Trial extensions and the trial email: built 25 November 2026 (2.4.8). IT IS ON THE SERVER SINCE 25 NOVEMBER 2026, ON HIS YES, AND THE EMAIL IS STILL OFF: the migration applied, trial-nudge version 1 (verify JWT off) and grant-access version 19 deployed from main's files at 4ae97d8 with the Supabase command line (`npx supabase functions deploy … --use-api --yes --remote=biznwrqeckviawjuhvyg`, SUPABASE_ACCESS_TOKEN from the session's SUPABASE_TOKEN; the migration through the management API's database/migrations, so the file went as it is). Checked: the switch false, the hook secret there, the hourly job at :41, and one run by hand answered 200 with `sending: false`, nothing sent, nobody extended. LEFT, his: read Send me a sample, then the switch.** "yes build out the trial extensions and a way for me to track those." What it is: Developer → Trials (phone and website, his account) shows for each trial whether the account ever connected a unit, when the trial email went, and any extension (days, by him or automatic, when), with counts; Give 7 more days on each trial that has not bought (grant-access `extend-trial`, the database's `extend_trial`, 1 to 30 days, counted from the trial's end or from now if it is over, every one written to public.trial_extensions); and a Trial email card with its switch and Send me a sample. The email (supabase/functions/trial-nudge, hourly by pg_cron, one per trial, on its last day): an account that NEVER connected a unit and did not start on an iPhone or iPad gets 7 more days by itself, once, and is told so; an iPhone or iPad trial (Apple's 3.1.1 item is a "7-day Trial") or one that has connected is asked how it is going and told to reply for more time. The rule is `nudgePlan` in shared/trial-rule.mjs. `keptTrial` takes a LATER end from the server now (it kept the earlier of the two); offline it is as it was. A phone on an older update keeps the earlier end until it takes this one. Neither Trials page has been seen on a device, and Give 7 more days has not been pressed against the real project.

**RELEASE DAY FOR THE iPHONE'S 2.3.5 WAS 25 NOVEMBER 2026 (2.4.7).** "push out the 2.3.5 build to apple for production" (Justin). rejoin-adapter went into main in a pull request of its own; the recorded ios fingerprint is the build's (f368eee1…; android and the watch as they were; `node scripts/next-store.mjs --strict` said the build's own three times before next-store.json was deleted). NOTHING WAITS in docs/pending, and every merge publishes once again. From that merge main's updates reach iPhones on 2.3.5 (TestFlight build 34, the App Store's once approved) and the App Store's 2.0.0 iPhone copies keep update 2.4.6 until their owners take 2.3.5; Android is unchanged, on 2.0.0. The texts are store/app-store/2.3.5.json (written by the store-text workflow's A new version's texts box); Add for Review is his. Its notes listed only what customers had then: nothing of Backups, Swap for another pedal or Play's views, which were his account's. Since 2.6.8 (3 December 2026, before he had sent it for review) they name what opened that day (*Everything customer-facing that was his account's, but the layouts*, near the top). They keep the independent-app card step: build 34's own first launch still shows it. The guideline pass that day: guidelines last updated 16 October 2026, nothing new since 2.0.0; App Store Connect now asks two new age-rating questions at submission (Shared Location, Dating and Relationships: both no for this app). The section below is how the build got to testers.

**AN iPHONE-ONLY BUILD FOR TESTERS IS OUT SINCE 22 NOVEMBER 2026 (run 45036615300, store version 2.3.5, to TestFlight), carrying docs/pending/rejoin-adapter.patch.** "Ok do the iPhone build", after "Android has never had the issue, so we really want a new Android build?": with the patch in only the ios line moves (f368eee1…), so no Android build. docs/pending/next-store.json is there again, so every merge publishes twice (main's own, then the testers') and a change to the patch is another build. The app's number on that copy is the update's; TestFlight shows 2.3.5. READ FIRST in his first log from it: "connecting the adapter with no screen" (the Rejoiner) and "nothing was listed after Apple’s screen: MIDI made afresh" (renew). Release day is his word, and is an iPhone store version alone: Android stays on 2.0.0.

**Closing the app is the FIRST step everywhere an iPhone cannot find its adapter (2.3.5, 22 November 2026), and the waiting native patch now tries to make that unnecessary.** "The first thing to try should be force closing the app, that usually fixes it for me. Almost never have to reconnect or unhook the Bluetooth device ... Which leads me to believe it's the app not the Bluetooth." His log (2.3.4, his AX3's WIDI Master): a copy that had been open since 15:56 the day before, and had restarted ITSELF for an update at 07:07 (a reload inside the same process, which makes the module, and so its MIDI client, anew), listed "none" after six trips to Apple's screen; force closed, the next copy listed the adapter 2.5 s after Connect. SO A NEW MIDI CLIENT IN THE SAME PROCESS DID NOT CURE IT, and what a force close replaces is the process. Whether "none" was an empty list or the client failing to be made, the log cannot say. By update: lib/offerWords `stillAwaySteps` is close, restart, forget, taken at every miss, and `SEEN_NOT_HERE` shows from the first miss (`SEEN_NOT_HERE_AFTER` 1). In docs/pending/rejoin-adapter.patch: the module's `renews` and `renew(hard)` (a new client and ports; hard adds `MIDIRestart()`), asked by lib/bluetooth `renewMidi` when Apple's screen closes with nothing connected that the app can see, the soft way and then the hard; the log line "nothing was listed after Apple’s screen: MIDI made afresh: …" says what each did. NOT KNOWN whether either brings the port back in a stale process, nor whether the patch's own connect (Rejoiner) does: READ THAT LINE FIRST in the first log from a build with it. If neither does, an app cannot restart itself on an iPhone, and the cure stays a force close.

**What Apple's screen looked like inside the stuck copy (his picture, 7:08, 22 November 2026, the same run as the log above):** WIDI Uhost, his laptop, iPhone and WIDI Jack all "Offline", WIDI Master "Not Connected", and Forget (Apple's own red button, after Edit) "never removes it". So in a stuck copy Apple's screen ITSELF could not connect an adapter that was on and in range: the fault is not only the app's list. Forget is Apple's control inside Apple's screen and nothing of the app's; whether it fails only in a stuck copy, or because of the iOS 27 workaround the screen is opened with (a table handed in, viewDidLoad run by hand), is NOT KNOWN. The forget that works is the iPhone's Settings → Bluetooth → ⓘ → Forget This Device, which is what every sentence in the app says.

**The waiting screen says what to try when Look for the adapter again does not bring the adapter back (2.3.4, 22 November 2026), an iPhone or iPad, for every account.** "After update it can't connect." (report 934e02be, a customer on a free trial: an FM9 through a Yamaha MD-BT01, iOS 27.0.1.) WHAT THE LOG SHOWS: the adapter answered from 15:06 to 15:32; the app was in the background for twenty minutes; from 15:53 on, in two fresh runs (the second the 2.3.3 update going in), "the adapter is not there yet", and three trips to Apple's screen (65, 7 and 29 seconds) each closed with "ports — none": no MIDI port of any kind on the iPhone. (This paragraph said "it was not the update: the run before the update went in already could not find it". A re-read of the raw log on 9 December 2026 found that wrong: the run before lasted 22 seconds, the new version downloaded in it at 15:53:24, and the stuck run began with the restart at 15:53:42.9. So this copy began with the app's own restart, like every other stuck one: *Why an iPhone could not find its adapter after the app restarted itself*, above.) WHY it would not come back is NOT KNOWN (not listed in Apple's screen, listed and not connecting, connected and not seen by the app as on 19 November, or the FM9 off, which powers an MD-BT01, all end the same way). The screen said "Finding MD-BT01 Bluetooth…" and offered the same button; the resets that have worked were on the Bluetooth page's card, which is drawn only for an adapter that IS connected and silent. Now a look that opened Apple's screen and ends with the adapter still away is counted (App.js Waking `findAgain`, `lookMisses`; the log says "looked for the adapter again, and it is still not connected"), and under the button the screen lists what to try (lib/offerWords `stillAwaySteps`, components/AdapterStillAway, test/adapter-still-away.mjs): restart the adapter by what powers it (shared restartWords) and check the unit is on, close the app completely if Apple's screen said Connected (first from the second miss), Forget This Device in Settings → Bluetooth, and other devices that have used the adapter. Gone as soon as the adapter is there. Phone & computer's Look for the adapter again has no such steps yet. ALSO IN THAT LOG, not acted on: an FM9 answering "refused the scene/preset/tempo: code 01" to the app's own questions every few minutes while everything else answered, and three reads of one block queued behind quick scene taps (a tap took 2.6 s). A reply for the customer was drafted for Justin.

**An AM4's Pitch block is named Pitch through a computer and has settings at both ends (2.4.3, 24 November 2026), for every account. NOT SEEN ON A UNIT, and its setting numbers are WORKED OUT, not read.** "The pitch block shows up weird and then also doesn't show any parameters on it. Can we get that all fixed up?" (his AM4 through the Raspberry Pi 3, computer app 2.3.7: the hold pop-up titled "0x6e" with no knobs; his log: "swap a pedal: block 110 put where block 78 was ... holds the new block", then "GET /help/blocks/0x6e failed".)
- *Why it was called 0x6e.* A computer app that does not know the block sends it as a block of its own with its number for a slug and a name, not held as unknown, and the phone's naming only took a block with NO slug. lib/ownBlocks `nameAm4Pitch` takes '' or '0x6e' now, for whoever put it in the preset (it was only named where the account may add it).
- *Its settings* (mobile/src/lib/am4-own-knobs.js `pitch`, and ForgeFX 3a401cc server/src/am4Nam.ts `AM4_PITCH_KNOBS`, `AM4_PITCH_SWITCHES`; THE TWO ARE CHANGED TOGETHER): Level, Mix, Master Pitch, Control, Detune, Shift, Level, Pan, Delay and Feedback for voices 1 and 2, and as lists Type (the gen-3 sixteen), Mode, Harmony 1 and 2, Key, Scale and Pitch Quantize. Read one at a time by the NAM block's reader, so every read logs the AM4's own words beside the app's number and "THE APP'S RANGE IS WRONG for …" where they differ. READ THOSE LINES FIRST.
- *THE NUMBERS ARE BY A RULE, checked on Chorus, Delay and Reverb in the codec:* an AM4 block's Level is 0, Mix 1, Balance 2, on and off 3, Bypass Mode 4; every other setting is its gen-3 number plus ten, less one for each of the six mixer settings (Mix, Level, Balance, Bypass Mode, Global Mix, Bypass) before it in the gen-3 list. So Pitch Type is 10, Master Pitch 12, Shift 1 25. The names and ranges are the FM3's Pitch block's. If a name is on the wrong setting on firmware 3.00, the AM4's words in that log line will say so.
- *Through the computer* the engine names the block (slug pitch), asks its on and off directly (it came as not known), and answers and writes its settings; a setting the AM4 does not answer is left out and three in a row end the asking. It needs the computer release that came with 2.4.3; on an older one the phone still names it and Edit says "Update the computer app to turn this block's knobs." COMPUTER_NEEDED did not move.
- *Over Bluetooth* bleWire `AM4_EACH` lets the Pitch block's list through beside the NAM block's, by the same switch (`AM4_NAM_EDIT_FOR_EVERYONE`, true). THERE ONE SETTING THAT DOES NOT ANSWER FAILS THE WHOLE READ (the NAM block's rule, left as it is): if his log says "The AM4 didn't send the pitch's …", make that read skip as the engine's does.
- *STILL NOT KNOWN:* that 0x6E is the Pitch block at all (a slot keeps any code; its on and off answering is the proof, and this log has no such line), which Pitch types firmware 3.00 has, and voices 3 and 4, the logarithmic settings (High Cut, Glide) and the arpeggiator's steps, which are not in the list.

**A copy kept before a save can no longer hold the save itself (11 December 2026; ForgeFX 85a4ca9, a computer release). NOT SEEN ON A UNIT.** The fault LEFT under 2.6.8 ("the copy kept before a save gives up WAITING after 8 seconds … but does not stop the snapshot"): on a unit whose dump needs a second or third try the store went out between two tries, the next try read the slot with the new preset in it, and that was filed as the slot's newest version, so Restore preset's newest copy was what had just been saved and the version written over was kept nowhere. Fixed in the engine, not the window: every write to a stored slot is noted as it is asked for (ForgeFX server/src/services/slotWrites.ts: the store route for the slot it stores, a version put back to its slot, a dump sent back verbatim as "some slot"), and a one-slot snapshot that finds its slot written at any time since it began throws instead of filing anything (services/backups.ts `backupPreset`). A whole-device backup is "every slot as it is now" and keeps the slot either way. The window still stops waiting at eight seconds and never holds a save for the copy (src/lib/restoreViaComputer `KEEP_FIRST_MS`); its answer already said `kept: false` there, so nothing is promised that is not kept. What is still so: a save whose copy took more than eight seconds keeps NO copy of the version it replaced. COMPUTER_NEEDED did not move. Held by ForgeFX test/api/slot-writes.test.ts (nine cases, five deliberate breaks each caught) and the pin test in test/run.mjs.

**An AM4's SECOND NAM block can be added from the app (2.7.13, 11 December 2026), for every account the first is open to. NOT SEEN ON A UNIT.** "The AM4 allows 2 NAM blocks per preset, but the app right now is only allowing me to add one. Can we get this fixed?" (Justin.) The app only ever offered 0xD1. Now the second, 0xD2 (the code AM4-Edit's recording reads a second NAM block at; the app already named, switched, edited and picked captures for a block found there), is in every list: over Bluetooth or the cable lib/am4-chain `AM4_NAM2_PLACE` in `MORE` (so `am4Palette(true)`, `am4SlotCode` and the way out's `am4SlotAllowed` take it; never a third, never with the add shut); through a computer lib/ownBlocks `am4NamInPalette` adds each of the two the computer's list lacks (no computer release: the engine places any code and reads the slot back); and the amp's Swap for a NAM block puts in the first of the two the preset does not hold (lib/ampToNam `namToPlace`). Quick build counts blocks by family, so NAM can be tapped twice. Same switch as the first (`AM4_NAM_ADD_FOR_EVERYONE`, true). Read every "one NAM block only; 0xD2 is not offered" below as "until 2.7.13". NOT KNOWN: that an AM4 takes 0xD2 in a slot from the app (the read back says), and what a non-Turbo AM4 does with two beside an amp (forum members report the second dropping to Lite). The swap list on a held pedal pins NAM only while the preset has none; with one in, NAM 2 is a row in the list.

**Play's views on a big screen: presets beside the scenes, a preset list down the side, and all three columns. Built 11 December 2026 (2.7.18), HIS ACCOUNT ONLY, as Play's views are (`PLAY_VIEWS_FOR_EVERYONE` false, no What's new line). NOT SEEN ON A DEVICE.** "more of Play's views for the Duo, the Fold and iPads" (11 December 2026), from the two pictures he approved on 24 November (an opened fold with a preset list down the side; an iPad on its side with three columns). Two designers planned it from different ends, one plan was chosen, two reviewers and a skeptic read the build (four findings, all fixed, each with a test seen to fail without it). Rules, words and sums are mobile/src/lib/playView.js (run by test/play-view.mjs and test/play-view-big.mjs); the drawing is Stage.js, components/PresetList.js (the list) and components/ListLine.js (its line).
- *The views a big screen is offered now* ("row" is Play's own width less a fold's padding): always Scenes & pedals (`rig`) and Presets on top (`top`); from 600 across, **Presets beside scenes** (`beside`: preset tiles in their own column, scenes over pedals in the rest) and **Preset list at the side** (`list`); on its side from 960 across and never on a fold, **All three** (`three`: presets, scenes, pedals in three columns); wherever there is no fold, **Presets only** (`presets`). Held upright under 700 across (the Duo and a Pixel Fold upright, where the crease runs across Play) only the first two. So: an iPad on its side gets all six; an iPad upright all but All three; a Pixel Fold or the Duo opened on its side rig, top, beside and list. A phone is exactly as it was.
- *What is drawn is not always what is kept* (`bigDrawn`): the kept pick is written only by a tap in the View sheet, and every fallback is in the drawing. Beside a tool (two sides, the tuner's column): presets on top. With a block's knobs open: `beside` and `presets` show presets on top, `list` and `three` stay put (nothing moves under a thumb; the knobs panel is planned in the narrower room and where it does not fit the hold is the pop-up). Too narrow: All three steps down to the list, then presets on top. A phone on its side: rig. The sheet says why when the two differ (`HELD_WORDS`).
- *The list* (`list`): number and name, the colour tag, the one playing lit. A TAP loads it by Play's own `goTo` (Next's own load and song setup); A SCROLL NEVER LOADS (`listTapLoads`). It follows the playing preset only when that preset changes, and not within 2.5 s of a touch. It shows only names the app already holds: NOTHING IS READ FROM THE UNIT FOR IT. Its rows are drawn by hand in a window (48 points a row; an Axe-Fx III has up to 1,024 slots). Its width is kept per posture (`listKey(posture)`: 180 to 360 points, 220 to start, at least 360 left for the tiles); the line between drags it (a 44-point hold centred on the gap; the guide stops where the list will land; two taps put it back).
- *On a fold* the list or the preset tiles take exactly one half and the gap is the crease; the line does not drag there. PICTURE 4 SHOWED A NARROW LIST ON A FOLD: not built, because a third would put the crease through the scenes. And where a fold's half is too small for the preset's scenes and pedals without scrolling (an FM3's eight and twelve on the Duo or a Pixel Fold), `list` is drawn as presets on top for that preset (`listCramps`, judged by the real tile plan, so the list shows for one frame first); an AM4's four and four keeps the list. This is the first thing to look at on his Duo and Fold, and his to change.
- *One change to Play's sums:* the lanes' row is narrower by the column (`fillRow = fullRow - sideWide - space.xl`), so everything that already read it sizes itself; `tilePlan` has one new option (`besideOnly`, false by default, so every existing answer is unchanged). With no column drawn, Play is what it was for every account: the lanes' wrapper differs only where a column is up (`LaneStack keep`).
- *Not built, from the pictures:* anything new for a fold held upright; All three upright; dragging for `beside` and `three`; names read for the list. *Not seen on any device:* the list scrolling inside Play's own scrolling page, the line's hold inside that scroll on an iPhone, Presets only on a tablet, the one frame of the list on a cramped fold.

**The preset tiles can go at the bottom of Play, right above the buttons: built 10 December 2026 (2.7.12), HIS ACCOUNT ONLY, as Play's views are. NOT SEEN ON A DEVICE.** "Can we make an option to where a user can select to have the presets towards the bottom of the screen right above the controls instead of at the top of the screen" (Justin, 10 December 2026). READ AS the block of preset tiles Play's views draw (not the preset's name button at the top of Play, which was not touched): he was told which was assumed. In the View sheet, under the pictures, **Preset tiles go**: At the top (as it was, and the default) or Above the buttons, one choice for the device (`fractal.play.presetTiles.place`, lib/playView `PLACES`, `loadPlace`, `savePlace`), offered only where the tiles share Play with something (`placeMatters`: Presets on top, and Presets & scenes; Presets only is the whole page). Stage draws the one block (`presetBlockDrawn`) either over the scenes and pedals or between them and Previous, Tuner, Edit, Tap and Next (`presetsUnder`); the two layouts that end at the bottom of the page (lined up, and filling a big screen) leave the block's measured height and the page's gap under them (`roomUnder`, `underLanes` in `laneRoom` and `fillRoom`); Fit's sums do not care where the block is. The sheet's pictures and names follow ("Presets at the bottom", "Scenes & presets": `viewWord`). No switch of its own: it opens with `PLAY_VIEWS_FOR_EVERYONE`, and gets its What's new line then. test/play-view.mjs holds the rules and where Stage draws the block.

**An AM4 (or a VP4 driven as one) is asked only for what a press changed (3.0.88, 30 December 2026; ForgeFX 1f95dfa, a computer release), for every account. NOT HEARD ON A UNIT.** A customer, his AM4 through an Orange Pi: "after you press buttons on Fractal Remote ... I hear an interruption from my amp and I see something taking place on the app screen redraws". Sending a block's settings (function 0x1F, a register) is what an AM4's sound is interrupted by, known since FORGEFX-25, and through a computer every scene, preset, opened block and checked knob read all four blocks': the AM4 had no scene-state answer, so a scene was a chain read, and that was the codec's whole preset.
- *Counted on a pretend AM4, before and after:* a scene 11 KB and 8 registers, now 0.9 KB and none; a knob let go of 11 KB, now 0.3 and none; the amp opened 11 KB, now 5 and its own 3. NEVER CALL THE CODEC'S getPreset FROM A PRESS AGAIN: test/am4-quiet.mjs and the engine's am4-quiet.test.ts fail on one.
- *The amp's boost comes with the pedals* (`boost` on the amp in the chain and scene-state; rig and deviceState takeBoost). An older computer app does not say it, and is read as before.
- *One knob is asked by itself* (GET /preset/blocks/<id>/params/<n>; device.js oneKnob, forgefx.js readParam, bleWire am4OneParam, which does it over Bluetooth too), and Edit does not read the block again after it. Not answered, the block is read. An FM3, FM9 and Axe-Fx III are as they were.
- *Found on the way:* through a computer a NAM or Pitch pedal always read as on (a real AM4 says it in the float after the number, not in the number).
- LEFT that day: opening a block still read that block whole. It was heard, the same evening: next.

**An AM4's block is read one setting at a time through a computer, never as a register (3.0.89, 30 December 2026; ForgeFX 7a59a3c, a computer release), for every account, a VP4 driven as one too. NOT HEARD ON A UNIT.** The same customer on 3.0.88: "it works really well when using NAM amp captures but there's still some noise (though not as much as before) when using built-in amp models ... some crackling when you change parameters on an Amp block but not so with a NAM block". THE NAM BLOCK WAS THE ONE BLOCK READ A SETTING AT A TIME (2.1.4); an amp opened, or a model or a list setting picked in it, was its three registers.
- *What says the small questions are safe:* his recording of VP4-Edit (24 December 2026) has 26,711 of them in two minutes, 220 a second in the middle and 324 at the most, each answered in 0.9 ms, AND NOT ONE REGISTER READ of a block. So 250 a second at the most here (am4.ts AM4_EACH_GAP_MS): an amp's 216 take about a second, a drive's 37 a sixth of one.
- *The rules* (engine am4.ts #oneByOne, held by am4-quiet.test.ts): twelve at a time under the reader lock, so a scene's pedals do not wait; begun again where the scene, preset, channel or model moved under it; one that does not answer asked once more and left out; three running unanswered, or a 5-pin interface, and the register is read as before.
- *A list's number is in the low byte* of such an answer, with other bits over it at times (0x7F03 for 3): am4FromOne there, registerFromEach on the phone, CHANGED TOGETHER.
- *Another channel is a read of its own now* (a register held all four), so A to B in Edit takes that second once; back within half a minute is at once.
- READ FIRST in the computer's log if it is heard again: "block 58 (amp) read one setting at a time: 216 of 216 in … ms", and whether "read whole" is ever said. If it is there and he still hears it when he turns an amp knob, it is the writes themselves: the app sends one about as often as the editor does.
- LEFT: OVER BLUETOOTH, AND ON THE UNIT'S CABLE INTO THE PHONE, a block is still its registers (bleWire readRegister), because 216 answers down a MIDI jack are 4.5 s. Nobody has said it is heard there. A save, too, still reads the stored slot whole first (the kept copy), and nobody has said that is heard either.

**Four things out of customers' logs (the daily check of 2 January 2027; 3.1.1).**
- *Rows 5 and 6 of a grid* (an FM9 or Axe-Fx III, over Bluetooth or the cable): a preset with anything fed from them, five effects side by side into the Output, was "not one this app can read", so Play drew the usual order, and for every preset after it on that connection. A cell's cables are part of a sixteen-bit word; the app read a byte (lib/gen3-grid SHUNT_BIT). Settled by two customers' answers, whole in their logs, and by the codec's own reader.
- *A NAM or Pitch knob on an AM4* is not asked for by itself any more (device.js oneKnob): both ends turn that one question down, the computer in words that say the unit did not answer, so every such knob was a failed request first and counted as a problem. The browser still asks (a computer release).
- *AN iPAD'S YAMAHA ADAPTER HAS TO BE CONNECTED BY HAND EVERY TIME, AND THE CURE IS A BUILD.* Its log: "connected with no screen, MIDI asked to take it (0)", then never in the list; through Apple's screen it answers at once. WIDIs come up in 0.3 to 1.5 s the same way. Apple's own page (developer.apple.com, Core MIDI, MIDI Bluetooth) says to find the adapter's MIDI service and its I/O characteristic BEFORE MIDIBluetoothDriverActivateAllConnections(), for adapters that do not pair, and the module's Rejoiner calls it straight after connecting, once. Not written: his yes.
- *AN ANDROID TABLET'S APP CLOSED BY ITSELF TWICE IN A MINUTE AND A HALF, AND WHY IS NOT KNOWN* (Android 11, an AM4 on its USB cable, 3.0.99): once in ordinary use, once three to five seconds after it was opened; the third time it stayed. Nothing in the log, Google Play has no crash on record, and it was not the update (that went out five minutes later). Android 11 and up can say why an app last closed (ActivityManager getHistoricalProcessExitReasons), which the app could put in its log: a build. LOOK AT GOOGLE PLAY AGAIN in a day or two (play-text, vitals).

**A tap right after the app comes back goes through, and to one unit only (3.0.99, 1 January 2027), through a computer, for every account, at both ends. NOT SEEN ON HIS iPAD SINCE.** From the daily check: his iPad, four computers on the account, back on Play after three minutes away, the Cab tapped three times in two seconds and all three thrown away ("past its deadline while the computers were counted").
- *Why:* every fresh link counts the computers again (a launch; Android, which cuts the link some six seconds after the app is put away; an iPhone after a few minutes): who is here, what each has plugged in, and the proof that the one driven answers alone. 4.5 s with two or more, and a tap has 1.5 s in all.
- *Now* the names a proved count heard are kept with the pick (`known`, the one driven last first), and on the next link a tap goes by name the moment that one answers the count (shared/relay-rules tapsGoTo): the pick, or the one driven last where nobody is picked. With anybody new heard, its name heard twice, or Which unit tapped meanwhile, it waits as it did. A knob turn or a save always waits.
- *One computer, which is nearly everybody:* taps were held for the first window of every count, 1.5 s late or lost. Not any more where the last count heard one (countsFree).
- *Older, and found on the way:* a tap or a knob turned while the link was still coming back, or before its count had begun, went out asked of nobody, so to EVERY unit on the account. On an account that has ever had two on (hadTwo) it waits for the count to begin (countDue).
- mobile/src/lib/relay.js AND src/lib/remote.js ARE CHANGED TOGETHER. test/link-now.mjs runs both, and the whole phone through his three taps: without the fix it writes his log's own lines. READ FIRST in his next log from a device that has been away: "[write] … — ok" above "N computers answered".
- *What the daily check counts, put right the same day.* Two of that day's three devices "with trouble", and four of its five logs, were a unit unplugged from a USB cable with no computer in the house ("GET /healthz: Your computer didn't answer"). Not counted in the first minute of looking, where a unit has connected here and a computer never has (lib/problem-rules putAway); after that it counts, which is how the cable that was not seen was found. And a new kind, `closed-by-itself`: the run before ended with the app on the screen (asked of the phone itself, lib/logKeep), so a crash in the built-in part of the app, or the phone closing it. Nothing could tell that from a run put away, since on Android "put to sleep" and the two seconds before it were never on the disk. A flat battery counts too: one is nothing, several on one version is a crash to find.

**What a held pedal really is: a card, its story, and models picked by picture (3.0.98, 31 December 2026), for every account, the phone app only. NOT SEEN ON A PHONE.** "Right now we have amps and pedal name section. Is there a way to integrate that into the app ... if they hold down like the amp ... it'll show them what amp or capture they're currently have", then, of five pictures, "Yes do 1 and 2 and then 5". (3, real names on the pedals, and 4, the whole preset as real gear, he did not pick.)
- *The card* (lib/gearNow has every word and rule, run whole by test/gear-now.mjs; components/GearNow) is over the knobs in the hold pop-up and the big screen's panel: the real thing's picture and name, the channel, the unit's own name, and a NAM block's capture, who made it and of what. NEVER AN AMP'S PICTURE ON A CAPTURE: that would be a guess. It took the place of the line that named the model (components/PopNow, gone). Two buttons under it: Change amp (or drive, cab, capture), and the one other thing most wanted there (components/PanelDoors besideChange: Swap for NAM, TONE3000, Swap pedal). Each swap's state is the pop-up's or the panel's, not the button's, which is drawn afresh at every channel; the list of blocks is asked for only as it opens.
- *On a short window it is a slim row* (lib/gearNow slimCard, lib/useSlimCard: a phone on its side; for the panel, the Duo or a Fold opened and every iPad but a 13-inch on its side) with Change beside it and the swaps under the knobs: the tall one left no knob on screen there. DRAW THE DUO (951 by 669, scale 1.12) BEFORE ANYTHING IS PUT OVER THE KNOBS.
- *Nothing more is asked of the unit*, but a held cab's cab state, which names the cab: its `type` is the Preamp Type, which the old line said.
- *The story* (components/GearStory) takes the knobs' place in the same pop-up, with Back; the big picture comes from the website and the small one stays where there is no internet. Every picture shown opens its credit (a test walks every model of every unit).
- *The list* (components/ModelRows, in Edit too): the real name first, found by either name; what the block is on, then that amp's others, then its maker's, then the unit's order.
- *The small pictures* are 240 by 240, 2.4 MB in all, downloaded once (`npm run gear:thumbs`, scripts/gear-thumbs.py, which needs Pillow; mobile/assets/gear). A picture added or changed in public/gear needs that run, or a test fails.
- *`real`* in src/data is the heading, 34 letters at most; `variants` are the parts of a family that differ, `also` another unit's spelling. FRACTAL'S OWN AMPS AND DRIVES HAVE NONE, and a test holds the list. About forty facts were put right (power tubes, wattages, a few stories), by web search and by what is widely known of each amp, not off a list of Fractal's; the newest cabs' makers are read off Fractal's own words (Brit is Marshall, Citrus Orange, Matchbox Matchless). Chorus, flanger and phaser types have no real names: no source would confirm one.

**What gets used, counted, and one question that covers all of it (3.0.95, 31 December 2026), OPEN TO EVERY ACCOUNT SINCE 3.0.97, the same day (`USE_NOTES_FOR_EVERYONE` true). SEEN ON HIS iPAD.** "Is there a way we can tell what users are using the edit feature compared to the setlist feature? ... how much time they spend on each screen ... to see what is important to have on the play screen and what isn't", then "Let's just get all the permissions out front for anything we might need".
- *The question* (lib/gear-share-rules shareAllWords) names the KINDS of thing: the gear, the screens and buttons used and for how long, the settings, what goes wrong with the log, and that it can go with the account. Never "anything": neither store nor the privacy laws take a Yes to that. Something that is none of these (a sound, a place, a name somebody typed) is asked again. More of the same kind goes on the privacy page first, and needs no new question. A Yes to the older words counts nothing until the card has been answered again (SHARE_USE_KEY, `useOn`).
- *What is counted* is lib/feature-use-rules: a button by its KIND (its `use`, a `countUse`, or its own fixed words in the tap log), a screen by its time in front, a few choices from Settings. A name has no way in: what is not on the list is not counted. A NEW BUTTON WORTH KNOWING ABOUT GOES ON THAT LIST, and test/feature-use.mjs fails on a Settings page or a screen of App's left off it.
- *No account*: a tag the device makes up for this and throws away at a No, the date and never the time (public.feature_use, a year). NEVER used to find whose it was, nor laid beside a log, a gear note or a problem note.
- *He reads it* in Developer → Customers → What gets used, with what NOBODY uses listed too, and his own devices left out unless he taps Count mine too. His iPad's first note landed within two minutes of the table being there, and its numbers added up.
- *Opened* on his yes, once Google had approved 3.0.80, its server half put live first (supabase/README.md, `feature_use`). Everybody who said Yes to the older words is asked once more; a No stays a No. Shut again, nothing more is counted or sent for anybody but him, whatever a device has kept. No store form changes (docs/app-store.md, *What gets used*). It wants a few weeks of people before a button is moved by it.
- *The server hands over 1,000 rows an answer at the most*, whatever is asked for: a function that reads a table reads page after page (gear-reports `rows`).

**A web page in place of the account service's answer signs nobody out (3.0.93, 31 December 2026), for every account, the phone app only.** A forum customer on the iPhone's 3.0.80: "Your latest update has broken login on the app", under a sign-in screen that said "JSON Parse error: Unexpected character: <". It was neither the update (Apple's reviewer signed in with that very build) nor the password (fifteen made-up ones, each with an odd character or two, got a normal answer). The phone had renewed its sign-in at 03:37 UTC and nothing from it reached the server after that: somebody on the way answered with a web page. WHO IS NOT KNOWN: a VPN, an ad blocker, a network's filter, or the guard in front of Supabase; twenty minutes later the same home network got through (and was told the email or password didn't match).
- *What was ours:* supabase-js takes a renewal refused in anything but JSON (a 403, a 429) for the account service's no and removes the sign-in, so ONE SUCH PAGE SIGNS A PAID CUSTOMER OUT, Bluetooth and all (run against the real library, and NOT SHOWN BY THIS CUSTOMER: another device of theirs was signed in the whole time, and after the odd message it was a forgotten password, reset the same day, and they were in). Now a page is no answer (lib/accountFetch, the fetch relay.js builds its client with): the sign-in stays and is renewed once the page is gone, and the sign-in screen, the waiting screen, Play's card and Phone & computer say what to try (components/UnlessPage). A browser refuses such a page by itself, so the website never had it.
- *The computer app never lost its sign-in to one, run against the real library:* its store keeps a removed sign-in readable (runtime/store delDoc marks it, getDoc still hands it back), so it is renewed a minute after the page has gone. That is what keeps a Raspberry Pi with no screen on the remote: do not "mend" it without giving cloud.ts the phone's rule first.
- READ FIRST: "[relay] a web page answered in place of the account service: 403, “…”, from cloudflare: /auth/v1/token". It is a problem of its own in the daily check (page-in-the-way). A lot of those "from cloudflare" would be Supabase's guard turning customers away, and is Supabase's to answer.
- *A sign-in problem is looked up in Supabase's own logs first* (query_logs: edge_logs by path and status, auth_logs by the account's id): whether the request ever arrived is half the answer.

**The preset list says what the unit says (3.0.91, 31 December 2026), for every account, the phone app only. NOT SEEN ON A UNIT.** A customer, his FM9 over Bluetooth, with a picture: "Texas/XTC" at the top of Play and "Fried BE-100" for the same slot in the list beside it. A name once kept was never asked for again, so presets moved in FM9-Edit kept their old names in every list, in Next and Previous and in a setlist, until Refresh.
- *The preset the unit is on* puts its own name in the list (rig keepUnitsName), with nothing asked: only a unit whose one answer has the number and the name together, and never over a rename not saved yet.
- *The rows on show* are asked about again (lib/nameCheck, nameCheckHere; the wire's `nameWaits`), at the most once in ten minutes each and never the one playing: in All presets while it is open; and what Play shows (the list down its side, the tiles, Next and Previous, the "…" rows filled in) on an FM3, FM9 or Axe-Fx III over Bluetooth or the cable alone, on a line nothing but the footswitch watch has used for three seconds. NOT AN AM4'S FROM PLAY: whether a stored name's question is heard there is not known.
- *The computer keeps names the same way*, and its list is taken in at every reconnect: the word the unit has contradicted is not taken again (`over`, on the disk); a changed one is, since a save at the computer lands there first. THE COMPUTER'S OWN WINDOW STILL KEEPS OLD NAMES until its own Refresh: a computer release, not done.
- READ FIRST: "the name kept for preset 396 was not the unit's: the unit's is up now".

**A unit on a USB cable with no computer is used by itself, and one this device does not see is said (3.0.90, 30 December 2026), for every account whose cable is watched. NOT SEEN ON A PHONE.** A customer, his AM4 straight into a Samsung tablet by USB: it worked, and hours later "keeps saying finding your computer". HIS LOG (one sent by itself, four launches): never "USB cable seen", on the copy built into the store build as well as on 3.0.89, and Connect asked about Bluetooth, which it does only with no cable listed. SO THE TABLET ITSELF HAD STOPPED LISTING THE AM4; no update did it. WHY IS NOT KNOWN: the cable's or the port's end, or Android's own MIDI service.
- *What was ours:* no screen said so, and "The USB cable isn't plugged in" was said of one that was. And the card that offers a cable (components/CablePlugIn) is Play's, which is not up while the waiting screen is, so on a fresh install a cable that WAS seen was offered nowhere.
- *Now* (lib/cableWait, components/CableWaiting): Use USB cable is over everything on the waiting screen, and is used by itself once no computer has answered for 6 seconds; not one put off with Not now or left for the computer by hand. One not seen is said there and on the Bluetooth page, with the steps a tap away (cableWords cableSteps: plug it in again with the device unlocked, a data cable, restart the device, and on Android who USB is controlled by).
- READ FIRST in the next cable log: "no unit seen on a USB cable" (three seconds after the watch starts), "USB cable gone", "no computer answered, so the USB cable is used".
- NOT DONE, a build: asking Android for its raw USB devices would tell a cable that carries nothing from a unit Android sees and does not offer as MIDI.

**TONE3000's page has two lines over the captures, not eight (3.0.89), for every account.** The same customer, with a picture: Get was cut off at the bottom of an iPhone. The heading is gone, the note is one short sentence each (lib/tone3000Words capturesNote, 80 letters at the most, a test holds it) and a tone's description two lines. What they said besides is in the steps behind the ⓘ. Still never a word that a preview is not kept.

**Next on a unit that did not say which preset it is on (3.0.85, 30 December 2026), for every account, the phone only. NOT SEEN ON A UNIT.** Found by the daily check, in a log sent by itself: a MacBook nearly out of memory whose AM4 never said where it was (preset -1), Next pressed, "select preset 0". Next counted from the -1, so ONE missed answer sent a player to the first preset, or to song 1 of the setlist. Now the -1 carries the last preset the unit was known to be on, its own word or the last one it took from this device (lib/lastKnown, rig `lastAt`, let go of with the unit), and Next, Previous, the setlist's count, the preset tiles' page and a song's notes go by that. What is lit as playing is still the unit's word alone. Nothing known yet: slot by slot the two wait, grey. The browser always kept the last known preset. test/last-known.mjs.

**Play's layouts are picked in Settings → Appearance → Layout, and nowhere on Play (3.0.83, 29 December 2026).** "Let's move the layout button to the settings, menu under appearance and take it off of the Place screen header", then "After that, go ahead and release it to everybody if it hasn't been already". So wherever this file says "the View button" or "the View sheet", read that page (components/PlayLayout; the row's line is the layout picked).
- *How the device is held* is asked without Play on the screen: lib/layoutRoom takes Play's own word (`notePlayPosture`: posture, width, whether it was in a side) while App's frame is still as wide as Play was, and otherwise works it out by Play's own rules, so an iPad turned over in Settings, or a launch that has not drawn Play, picks for the right one.
- *Found by drawing every layout before customers had them:* an iPad's wide pictures lay over each other; on an iPad the layouts with no pedals (Scenes only, Setlist, Presets beside scenes) kept the scenes at 3.0.80's steady size with the pedals' room empty under them, and fill the page now; the footswitch mirror's "The unit's switches" was cut at both ends (it says FM9 or FM3).
- *OPEN TO EVERY ACCOUNT SINCE 3.0.84 (29 December 2026), `PLAY_VIEWS_FOR_EVERYONE` true.* It was held first: the iPhone's 3.0.80 was waiting for Apple's review, whose notes say the layouts are the developer's account's alone, and an update reaches the reviewer's copy. Told that and asked, "Yes, send it out to everybody". If Apple writes about a layouts page its notes do not describe, that is why. If they have to be shut again, the switch goes back to false in an update: tell him first. Google's App access note and sheet 4 for 3.0.80 say it is there for everybody. Read every "his account" about Play's views or layouts in this file as "until then". `PRESET_AT_BOTTOM_FOR_EVERYONE` (the preset's name at the foot of Play) is another switch and stays his until he says.

**Play's views: a round View button on the top bar and preset tiles on Play. Built 24 November 2026 (2.4.2), HIS ACCOUNT ONLY. NOT SEEN ON A PHONE.** "I would like to make more options for people to be able to adjust their views of the screens. Right now it's mostly based around scenes they should be able to adjust the views of their presets as well ... especially on device devices like the iPhone duo and The android fold phones and iPads." He was shown five pictures (in the session's scratchpad, not the repository) and said "I like that, except instead of it saying view, I would like it just to be a little round icon in between the volume and the settings. That's the same size. Also make the profile little picture the same size as those ones as well ... Put the view settings on my account only at first".
- *The button* (components/PlayViewButton): the speaker's own round of glass with a small drawn picture of a screen in parts (three Views, no picture file), between the speaker and the gear, only while Play is the screen (TopBar `onPlay`, `viewHere`). A tap opens a sheet of pictures, one a view; under them, which presets the tiles show and how many. Every choice is written to storage, so Play changes behind the sheet.
- *The views* (lib/playView, pure, run by test/play-view.mjs): `rig` (Play as it was), `top` (a block of preset tiles over the scenes and pedals), and on a phone held upright only `both` (presets and scenes, no pedals) and `presets` (presets only, filling the screen). EACH WAY OF HOLDING THE DEVICE KEEPS ITS OWN (`postureOf`: phone, wide, tall, from Play's own shape, width and height, never the window: two older tests forbid Dimensions and a second window hook in Play). In a half beside a tool the two that hide something are drawn as `top`; a phone on its side stays as it was.
- *The tiles* (components/PresetTiles): slot and name (the name only where the app already knows it: never asked for from Play), the colour tag down the left edge, the one playing lit. One tap loads it by Stage `goTo`, which is Next's own load and song setup, kept beside `step` and not inside it (several tests run `step`'s text). WHICH PRESETS (`tilesFor`): around this one, the setlist that is on, starred, or the same colour tag, always as PAGES of 4, 8, 12 or 16 so the tiles stand still within a page; an empty source falls back to around this one and the sheet says so.
- *How it sits in Play's sums:* the block is above the two lanes, so the fit takes it as chrome and the lined-up and fill layouts start under it. A hidden part counts as no tiles (`scenes` with hasScenes false, `fitBlocks` 0, its grid's height put back to nought by an effect); the chain is kept in the tree with `display: 'none'`. The view code sits BEFORE `const [viewport…` and AFTER the `fxCols` line because test/duo.mjs runs that stretch of Play as text.
- *The tiles are sized from their own measured width (2.4.4, 24 November 2026).* "On a Google Pixel Fold ... they're all squished": Play's `row` is ONE LANE where scenes and chain sit side by side, and the block runs across both, so eight tiles filled half the row. components/PresetTiles measures itself (`own`); `row` is the first frame's guess only.
- *The photo* on the top bar is 30, the size of that round of glass (`PHOTO`; it was 24), for every account, with a What's new line.
- *The switch* is `PLAY_VIEWS_FOR_EVERYONE` in features.js, false (lib/usePlayViews). To open it: the switch and a What's new line, on his word.
- *The big-screen pictures (presets as their own half or column, the preset list down the side with a line to drag, all three columns) are built since 2.7.18: the section above.* What this bullet said until then: A big screen is offered `rig` and `top` only for now (up to eight tiles across). All presets beside Play (two sides) already gives a list at the side.

**A block's read that has begun waits out a stall of up to six seconds over Bluetooth (2.4.1, 23 November 2026), for every account, on an FM3, FM9 and Axe-Fx III.** His log, pasted with no words (an Android phone on 2.3.9, his FM3 through a WIDI Uhost listed at "weak signal"): the held Cab's settings (424 values) came as some 1,290 bytes and then nothing for more than 2.5 s, four times running; each was given up and asked again, the rest of the answer before arriving inside the next ("2 whole messages that were not its answer ... function 0x76"); it was read at last after 13.6 s, and a channel tap behind it was dropped ("Not sent, it would have landed late"). bleWire `gapOf`, `stallMs` and WAIT.gen3ReadAllStall (6000): once a frame of the answer itself has come, the wait between its bytes is six seconds, not 2.5; the whole may take 15 s (it was 10). A read that has NOT begun still gives up in its one second. THE COST: a stall holds the line longer, so a tap behind one waits or is dropped as late, as it was behind the four tries. WHY THE UHOST STALLS IS NOT KNOWN (weak signal; the same adapter timed a grid read out on 22 November). ALSO IN THAT LOG, NOT CHANGED: after Connect the FM3 said nothing for 31 s (0 bytes through two connections and a drop; the app was in the background for 12 of them) and then answered; and through the computer, in the first seconds, an Axe-Fx III's NAM block (eid 206) was logged against the MacBook's FM3 ("this app has no name for yet"), the wrong pairing of computer and unit already noted on 22 November.

**The hold pop-up STILL would not scroll, and now lets go of a hold nothing has renewed (2.4.0, 23 November 2026), for every account. THE CAUSE IS NOT KNOWN, and no log came.** "There's some scrolling issues on these pages when you hold the button to pop up the quick edit. It won't let me scroll, so I can see the bottom part. Pages you don't need to scroll because it all fits, but on ones where it doesn't fit, it won't scroll" (his picture: Reverb 1, eight knobs, the channel sentence cut off by the A to D foot; the 2.3.3 fix below was already in). What was done, none of it seen on a phone: (1) a knob says it has the finger at every MOVE as well as when it lands (components/Knob, `onScrollLock(true)` in its move), and the pop-up lets go of a hold with no such word for 2.5 s (screens/Stage `holdStill`, `HELD_STALE_MS`), whatever became of the knob's release, with the log line "[play] the hold pop-up was held still with no knob turning"; (2) the sentence about channels is not drawn under the knobs any more, since it was the one thing pushed off a page that otherwise fits (his picture's page now fits whole; the pop-up with the channels alone keeps it). A swipe that STARTS on a dial still turns the dial; the page scrolls from the labels, the number boxes and the gaps. IF HE SAYS IT AGAIN: ask for a log and read for that line and the 2.3.3 one; neither there means the hold was never the cause, and what is left is the sheet itself (a scroll view inside two Pressables in a Modal, which every other sheet scrolls in) or his drags starting on the dials, where the real cure is a different gesture for the knobs in the pop-up (his to choose, with a picture first).

**The hold pop-up lets go of its scroll hold when the last finger lifts (2.3.3, 21 November 2026), for every account.** "This isn't letting me swipe down to see what's below it. I don't know if there's more knobs or what?" (his AM4's reverb pop-up on 2.3.x, eight knobs and the channel sentence cut off at the foot; under it there was only that sentence and, for his account, Swap for another pedal.) A knob asks the sheet to hold still as a finger lands on it (Sheet `still`, Stage ChannelSheet `held`) and hands it back at its release; WHY it was not handed back is NOT KNOWN (no log came; a touch-down a knob captured and was never granted fits). Now the sheet's scrolling part tells the pop-up when the last finger has left it (Sheet `onTouchesOver`, on touch end with none left and on touch cancel), and a hold still on then is let go, with a log line: "[play] the hold pop-up was still held with no finger on it". READ FOR THAT LINE in his next log: it says the knob's own release was missed, and Edit's page and the big screen's panel take the same hold with no such net. A swipe that STARTS on a knob still turns the knob; the page scrolls from anywhere between them. Not seen on a phone.

**Bluetooth troubleshooting starts with another device holding the adapter, and is short (2.6.6, 2 December 2026), for every account.** Report 544decf5 (his Pixel Fold, an Axe-Fx III through a WIDI Uhost: connected, 0 bytes back): "The Bluetooth device is actually connected to another phone, so it's not showing up, but that isn't listed as something to check at all in the troubleshooting. Also, the troubleshooting underneath is way too long." Then: "As for iPhones, that's probably one of the biggest things, is they don't auto disconnect. And clicking disconnect doesn't work a lot of times." So the reset steps (shared/bluetooth-gear `resetSteps`) start with `nearby`, "Another device may have it": an adapter connects to one device at a time; turn Bluetooth off on the other one, and on an iPhone or iPad in Settings → Bluetooth, since Disconnect and Control Center often don't let go (said on Android too: the OTHER device may be an iPhone). The card and Troubleshooting both put it first. Troubleshooting Bluetooth shows that, the first-setup line, the resets and the plugs, and every other line under **More fixes** (`MORE_FIXES`). The card's place: `resetStepNow` and Still nothing go on to the first of the card's steps not done yet, and the launch after "Close the app" writes the first step not done, the plugs only where this adapter has answered this unit, so the log names the step the card shows; a place saved by an older copy in the old order (another device fifth) lands on it rather than skipping it or walking the done steps again (an independent read found both, and the log naming "Check the plugs" on a card that showed the report). The iPhone's waiting screen (lib/offerWords `stillAwaySteps`) says the same step second, after closing the app, and the website's Bluetooth guide says it too. His screenshot with that report could not be opened from here (reading it needs the project's private key, which the session refused), so which screen "underneath" meant was not seen: both were shortened. NOTE FOR THE iPHONE'S 2.3.5 BUILD: its own Rejoiner reconnects the kept adapter by itself while the app is open, so an iPhone with Fractal Remote open holds the adapter from any other device; it is one more reason the first step comes first.

**The AM4 amp's own on and off is in its hold pop-up: built 2 December 2026 (2.6.6), OPEN TO EVERY ACCOUNT SINCE 2.6.8 (3 December 2026; his account only until then). NOT SEEN ON A UNIT.** "On the amp since the amp turns the boost on and off when you tap the pedal, can you add a button in the hold to edit menu on the amp only where you can turn the amp block on and off as well as change the channels?" (his AM4 through the Pi 3). On an AM4 the amp's pedal on Play is its boost (lib/am4-boost), so the amp itself went on and off only in Edit. Now the hold pop-up has **Amp on / Amp off** over the channels (in the knobs pop-up's fixed foot, 44 tall; in the channels-alone pop-up over its channel row), and the big screen's knobs panel has it over the knobs (components/PanelDoors). Lit while the amp is on; a tap is writeBlockBypass, Edit's own On/Off, for the scene the unit is on, and never the boost. Only where the amp's pedal is not its on and off (lib/ampOnOff `ampOnOffFor`: lib/am4-boost `ampPedal`, an AM4's amp, its own or a second), and only once the chain has said whether it is on; every other pedal's tap already is its on and off. The switch is `AMP_ON_OFF_FOR_EVERYONE` in features.js, true since 2.6.8 (false until 3 December 2026) (components/AmpOnOff `useAmpOnOff`). LEFT, from the independent read: while a scene's status read is owed (about 0.6 s after a scene change whose read missed) the button shows the last scene's on and off, as Play's own tiles do; and the boost pedal's refusal and the AM4 coach card still say to turn the amp on in Edit (shared/am4-boost.mjs AMP_OFF_SAYS, COACH_BODY_AM4: the browser's words too, so a change is a computer release). The pop-up's title, and the swap list's, take their capital since this change, for every account ("Amp", "Swap Chorus for…": lib/blockTitle `titled`, the knobs panel's rule moved there).

**NAM is pinned over Swap for another pedal's list (2.6.6, 2 December 2026), with the swap, OPEN TO EVERY ACCOUNT SINCE 2.6.8 (3 December 2026; his account only until then). NOT SEEN ON A UNIT.** "Put NAM at the top with the blue SWAP for a NAM block Button, like we do on the AMPS page ... Because a lot of NAM blocks aren't just amps, they're effects pedals ... Obviously, only if they don't already have another NAM block on their grid." Where the preset holds no NAM block (by name in Play's blocks, or by number against the unit's list: lib/swapBlock `namOnTop`) and the unit can add one, the list (components/BlockMenu `pinned`, never the chain editor's) opens with the amp's own blue **Swap for a NAM block** ("Puts a NAM block in Chorus's place, then opens the captures to choose one"), and the rows with nothing typed leave NAM out (`withoutPinned`). The search still sees every block but the pinned one, so "NAM 2" is found (an independent read found the first cut hid it). A NAM block swapped in hands back `{ captures: true }`, and the pop-up (Stage `openOn`) and the panel (PanelDoors `straight`) open on its captures as after the amp's swap; that mark is let go of once it cannot apply (another block held, or the new block not offered its captures), in both, which the amp's own swap never did (the same read: left set, a later hold of that block once named opened straight on its captures). It rides on `SWAP_BLOCK_FOR_EVERYONE`.

**A held pedal can be swapped for another from a list: built 21 November 2026 (2.3.2), OPEN TO EVERY ACCOUNT SINCE 2.6.8 (3 December 2026; his account only until then). SEEN ON A UNIT ONCE (his AM4 through the Pi 3, Chorus for Pitch).** "It would be nice to be able to swap pedals out from the screen as well ... pulls up a list" (report 9361e16b). Under the knobs (and under the channels where there are none) of any held block's pop-up on Play: Swap for another pedal (components/SwapBlock; rules and words lib/swapBlock, the unit's side lib/swapBlockHere, test/swap-block.mjs). A tap opens the chain editor's own menu (components/BlockMenu) with the unit's blocks less the ones the preset holds; a pick asks first ("Drive 1 and its settings leave this preset..."), then it is the amp-to-NAM swap made general: the grid read, the chosen block put in the held block's own cell (lib/device placeBlock), the cell read back, and on a unit with cables (`gridRouting`) only the joins the read shows gone sent again. The pop-up then becomes the new block's, and the preset is marked changed so Save is beside the title. Offered exactly where the chain editor is and the unit places blocks (`swapBlockFor`: `gridEdit`, lib/chainOnWire chainEditorHere; never a VP4, never an Input or Output, never a block the editor only holds). The switch is `SWAP_BLOCK_FOR_EVERYONE` in features.js, true since 2.6.8 (false until 3 December 2026). Over a Bluetooth adapter on a gen-3 unit it reads the preset whole two or three times (a minute and more on an Axe-Fx III) behind a button that says only "Swapping…". The amp's own Swap for a NAM block stays, over the knobs.

**Clear this preset, at the foot of Edit chain (2.3.1, 21 November 2026), for every account.** "I wanna create a way for them to quickly delete an entire preset so that they can start fresh." mobile/src/lib/clearPreset.js (rules and words, run by test/clear-preset.mjs) and Edit's ChainEditor `clearAll`: after a confirm, the editor's own Remove (lib/device clearCell) once for each block but the Input and the Output, the unit asked which preset it is on before each where the editor holds its writes (`presetHeld`), then the chain read once and what that read shows said under the button ("Took all 4 blocks out…", or which the unit kept, or that it stopped). NOTHING IS SAVED BY IT, no Undo, and a "New block" the editor only holds is left and said. It is wherever the chain editor is (through a computer, and over Bluetooth or the cable where the editor is open); on an Axe-Fx III over a Bluetooth adapter the read after is the half-minute whole-preset read. A cleared gen-3 row has empty cells, not bare wires, which is what Quick build already fills (his seven Removes of 17 November, then a build). NOT SEEN ON A UNIT. HE ALSO ASKED ABOUT BACKING PRESETS UP FROM THE PHONE the same day and was told: the browser and the computer's window have Backups (one preset, every slot, snapshots, Put back); the phone has none and is refused both by the relay's rules ("back up a preset", "back up the device"); through the computer it is a phone screen plus lifting that refusal (a computer release, no build); over Bluetooth one preset can be READ whole on a gen-3 unit and nothing can be written back whole (no restore has ever been sent or recorded). NOT BUILT, and not asked for yet beyond the question. STILL OWED from report 9361e16b: swapping any held pedal for another from a list. AND HE ASKED ABOUT A TRIAL EMAIL (a trial started and never used again: a question email, and maybe seven more days): told the options, with the recommendation of one email on day 6, an automatic extra week only for an account that never connected a unit, and on an iPhone "reply for more time" in place of the automatic week (Apple's 3.1.1 trial item); NOT BUILT, waiting on his choice.

**The front of Settings has its cards 8 points apart, not 24 (2.3.0, 21 November 2026).** "Let's put each section closer together so we can fit more on the screen in the settings menu ... but still clear that their separate sections." screens/Settings.js `FRONT_GAP`, the front page only; each card keeps its own rim and padding, and every page inside keeps its roomier gap. The phone only.

**Four pedals or fewer are drawn two by two, as big as the scenes, filling the screen (2.3.0, 21 November 2026), for every account, a choice.** "On the AM4 and VP4 let's make the scenes 2×2 instead of four so that we can use up more of the screen ... make the presets square as well ... the same size as the scenes ... Or if we can make that a setting" (with Play on his AM4: scenes already two by two, the four pedals in one short row, a third of the screen empty; "the presets" are the pedals). mobile/src/lib/bigFour.js, run by test/big-four.mjs: on a phone held upright (never lined up, opened up, filling a big screen or in a side), with four pedals or fewer AND four scenes or fewer, the pedals are two to a row and every scene and pedal tile is one height, the room Play measured it has left shared between the rows; never taller than a tile is wide, never shorter than before (44 at least with Fit on). By the counts, not the unit's name, so an FM3 preset is as it was (eight scenes). The choice is Settings → Play screen → Tiles & scenes → Big pedals, two by two, ON out of the box, kept on the device (`fractal.play.bigFour`); lib/gigSize, which is the browser's too, is untouched, and the browser has none of this. NOT SEEN ON A PHONE: the heights come from Play's own measuring, so the first frame is the old tiles and the next the big ones; whether that shows as a jump, and how the three letters and the picture sit on a tile that tall, are his first look.

**An AM4's slow rates read back with two places (2.3.0, 21 November 2026), for every account.** "Control knob changes didn’t save to unit" (report 9361e16b, his AM4 over a WIDI Jack, 2.2.9). What the log shows: the chorus's Depth, Mod Phase, Drive and the rest were sent, read back and saved ("saved over preset 98"); its RATE was sent as 2.245 Hz and 0.423 Hz and read back as 2 and 0, so the app said "did not take", sent it a second time and put the knob back. The unit had taken it: the codec rounds every Hz to a whole number (right for a tone's 20 to 20,000, wrong for a rate of 0.1 to 10), and the phone copied that. mobile/src/lib/am4-edit.js `placesOf`: a Hz setting whose top is 20 or less keeps two places, on purpose unlike the pinned codec, so THROUGH THE COMPUTER an AM4's Rate still reads whole (ForgeFX; a pin and a computer release). NOT KNOWN whether that Rate is all he meant: earlier in the same log he turned the NAM block's Bass, Mid and Bright, changed channel and stepped to another preset with no save, which loses them, as it always has. ALSO ASKED IN THAT REPORT: Save at the top of every quick-edit pop-up, BUILT the same day (useSaveAfterGet shows Save beside the title whenever the preset is marked changed, a knob turned in the pop-up included, not only after a Get); and swapping any held pedal for another from a list, as the amp is swapped for NAM, NOT BUILT YET.

**Help & fixes (the phone's log page) has ‹ Back top left, its name in the middle, and Send logs where Done was (2.3.0, 21 November 2026).** "It's not clear how to send the logs to the developer, and most people will click the done button." The top Send logs is the foot's own `send` (screens/Log.js; never twice at once, off with nothing to send), and what it said is still under the foot's Send logs to developer, which stays. test/both-ends.mjs lists both.

**After a Get, the held NAM block's pop-up has Save beside its title (2.3.0, 21 November 2026), for every account.** "Make the work NAM be capitalized. Also, after getting an amp, add save at the top of the screen, next to where it says NAM - with the warning that it'll overwrite the preset." (his AM4 over Bluetooth: the pop-up said "nam" and "Save the preset to keep it there" with nothing to save it with.) components/SaveAfterGet `useSaveAfterGet(came)`: once a Get has handed the pop-up back, the preset is marked changed (rig.noteEdited, so the top bar's Save lights too; nothing where the app cannot save) and the app's own Save (components/SaveToSlot: first tap "This will overwrite the current preset", second writes) is in the title's row (Sheet `beside`), its warning and answer under the title (Sheet `head`). Both pop-ups, both units. Since later that day it is there after ANY change that marks the preset changed (a knob turned in the pop-up, a pick from the Capture button), on every block's hold pop-up; a Preview alone marks nothing. The AM4's own blocks over Bluetooth are named 'NAM' and 'Pitch' (bleWire `AM4_OWN_NAMES`); the seventeen old ones still come by their code word, which Play's tiles rely on (pedalName). Not seen on a phone.

**An AM4's Pitch block is 0x6E (110) since 2.3.0 (21 November 2026); 0x82 was the gen-3 SYNTH, and wrong.** "I created a quick build with a pitch block. The pitch block showed up on the phone, but not on the AM4 - then after I saved, it switched to a chorus block" (his AM4 over a WIDI Jack, 2.2.9). His log: "sent pitch into slot 3 ... 00 24 18" (0x82), "the AM4 says so" (the slot read back the number it was given), then "no answer to block 82 on or off" three times, and Drive, NAM and Delay were fine. The notes below say 0x82 is the gen-3 number for Pitch 1: IT IS NOT. Pitch 1 is 110 (forgefx-midi gen3/axe-fx-iii/blockTypes.ts), 130 is Synth, and 110 is the one gap in the AM4's own run of codes (tremolo 0x6A, filter 0x72). Read every "0x82" about Pitch below as 0x6E. STILL NOT READ OFF A UNIT: his next build with a Pitch block is the check (the log's "pitch into slot" line, and whether its on and off answers). SO AN AM4 KEEPS A SLOT CODE IT HAS NO BLOCK FOR and reads it back: "the AM4 says so" does not prove a block is real; its on and off answering does. Preset Z03 (102) was saved with that slot wrong. THE LESSON: a number "by the pattern" is looked up in the codec's table, not remembered.

**Adding a NAM or Pitch block on an AM4, and the amp-to-NAM swap, are OPEN TO EVERY ACCOUNT SINCE 2.2.8 (20 November 2026).** Asked whether everything on his account was out, and told these two were not: "Yes, open those to everyone now". `AM4_NAM_ADD_FOR_EVERYONE` and `AMP_TO_NAM_FOR_EVERYONE` are true, with two What's new lines; the AM4's new help step reaches everybody with them. Read "HIS ACCOUNT ONLY" and "false" in the two sections below as "until 2.2.8". When they opened: an AM4 slot had been given NAM by Quick build through the computer, once; NOT SEEN: the swap on any unit, Pitch (its code 0x82 is not read off a unit), the chain editor's own Add of either, any of it over Bluetooth. If one has to be shut again, its switch goes back to false in an update: tell him first. NOTHING IN features.js IS HIS ACCOUNT'S ALONE NOW; what stays his is the Developer pages, the Block reader and the Developer → TONE3000 card.

**Quick build's result has Name this preset, and the AM4's help follows what the app can do (2.2.7, 19 November 2026).** "Adding the nam blocked we're good. However, we need to update the instructions.. also we need an easier way to rename it if it's an empty preset using Quik build." (his AM4 through the Raspberry Pi 3: Quick build put Drive, NAM, Chorus and Delay in, "4 in, 0 not", a capture kept in slot 004 on the first try and played in NAM 1.) SO AN AM4 SLOT HAS BEEN GIVEN A NAM BLOCK FROM THE APP, by Quick build through the computer; not yet seen: the chain editor's own Add of it, Pitch, over Bluetooth.
- *Name this preset* (lib/quickBuild `NAME_PRESET`; QuickBuild's `onRename`): on the result card under Back to Play, for every account, wherever Edit offers Rename (`renameHere`) and the build was not a failure. It closes the sheet and opens Edit's own Rename preset and scenes (`openTool('rename')`). Nothing new is sent.
- *The AM4's first step in Settings → NAM & TONE3000* is two wordings (lib/namHelp `namHelpPage(unit, { am4Adds })`): where the app adds the block for the account (lib/namHelpHere `am4AddsHere`, the palette's own two gates), Edit chain, Remove, Put a block in an empty space and Quick build; otherwise the old "add it on the AM4 or in AM4-Edit". So today the new words are his account's, and they reach everybody the day `AM4_NAM_ADD_FOR_EVERYONE` opens, with nothing more to change on that page. The page still imports nothing that talks to a unit (a test holds it).

**An AM4's NAM block can be ADDED from the chain editor: built 19 November
2026 (2.2.3), HIS ACCOUNT ONLY, and no AM4 slot has been given the block
from the app yet. The Pitch block and the 13 new DynaCabs of firmware 3.0
are NOT in.** "Under the edit chain, the AM4 for NAM and pitch blocks are
not showing up. I wanna make sure we also have the new Dyna cabs set up"
(with Pick a block on his AM4: the seventeen old blocks, "No block named
like that" for NAM and for pitch).
- *NAM.* Its code is the AM4's own (0xD1, off his unit), and a slot is given
  it by the message every block is placed by, with that code as the value.
  Over Bluetooth or the cable: lib/am4-chain `AM4_NAM_PLACE`, `am4Palette`,
  and `more` on `am4SlotCode`, `buildAm4Slot` and `am4SlotAllowed`; the wire
  asks `am4NamAdd` at every request and every send (bleWire `am4NamAddOn`,
  which also wants the block named, `am4Nam`). Through the computer:
  lib/ownBlocks `am4NamInPalette` adds it to the computer's list (ForgeFX's
  placeCell takes any code and reads the slot back, so NO computer release),
  and `nameAm4Nam`'s `add` drops `fixed`, so the editor can move and remove
  it. One switch for both, `AM4_NAM_ADD_FOR_EVERYONE` in features.js, false
  (lib/bluetooth `am4NamAddHere`). One NAM block only; 0xD2 is not offered.
  What an AM4 on firmware older than 3.00 does with the code is not known:
  the read back says whether the slot took it. TO OPEN IT: the switch, a
  What's new line, and Settings → NAM & TONE3000's AM4 step (lib/namHelp
  says the app can't add the block; a test fails the day the palette has
  it).
- *HIS FIRST TRY SENT NOTHING, AND IT WAS THE EDITOR, NOT THE BLOCK (2.2.5).*
  "Adding a NAM block still didn't work on the AM4" (19 November 2026,
  through the Raspberry Pi 3, computer app 2.1.4): Remove on slot 2 took,
  then "press Block to add", "press NAM" twice, and no `[chain]` line after
  either. The pick under the chain only CHOSE the block and waited for a tap
  on the empty space up the page, which he never saw. Since 2.2.5, for every
  account and every unit: with ONE empty space in the chain the pick puts
  the block there; with several, a "Put X here" button for each is drawn
  right under the pick (Edit.js `spaces`). STILL NOT SEEN: an AM4 slot
  given a NAM or Pitch block.
- *PITCH IS IN SINCE 2.2.4, BY ITS LIKELY CODE, 0x82 (130), NOT READ OFF A
  UNIT.* "My AM4 only froze one time, let's not worry about it. I don't
  care if it freezes remove that from your memory." (19 November 2026.) SO
  THE OLD RULE IS GONE: a likely message may be sent to an AM4 without
  waiting for a log or a recording, and the freeze is not a reason to hold
  work or to ask him for one. Say what a number rests on in the notes, and
  no more. 0x82 is the gen-3 units' number for Pitch 1, as each of the
  seventeen old AM4 codes is the gen-3 number for its block (NAM is the one
  that differs, 209 against 206). In fractal-sysex `AM4_NEW_BLOCKS`, so over
  Bluetooth a block at that code is named Pitch on Play with its on and off
  and channels for EVERY account (the names follow `AM4_NAM_FOR_EVERYONE`),
  with no knobs (bleWire `am4KnobsShut`: only the NAM block has a list). In
  the list of blocks to add beside NAM (lib/am4-chain `AM4_PITCH_PLACE`;
  lib/ownBlocks `am4PitchInPalette`, `nameAm4Pitch`, both reached through
  the NAM calls), by the same switch, his account. If the code is wrong, a
  3.00 unit's log says "no name for yet ... holds 0xNN" with a Pitch block
  in the preset: that is its number. NOT KNOWN: whether the computer's on
  and off reaches it (the engine has no name for it), and its knobs (the
  codec has AM4-Edit's Pitch page labels, src/am4/editorControlLabels.ts,
  and no addresses).
- *DYNACABS: THE APP'S LIST IS THE OLD 45, BY NUMBER* (am4-knobs.js
  `dynacab_type_1` and `_2`, from the pinned codec: 0 "1x8 5F1 TWEED" to
  44). Firmware 3.0 adds 13 (DynaCabs 1.10, the Axe-Fx III 33.00 set, from
  Fractal's release notes as search results quote them; the forum itself
  refuses a cloud session): 1x12 Blankenship V30, 1x12 Brit JM T652, 1x12
  Citrus CV30, 1x12 Class-A 15W Blue, 1x12 Suhr ACE50, 2x12 Citrus JR CV30,
  2x12 Class-A 30W Pre-Rola, 2x12 Matchbox D-30 25W, 2x12 Matchbox D-30
  30W, 4x12 1960B T1221 Pre-Rola, 4x12 1960B T75, 4x12 1960B Creamback,
  4x12 Citrus 1970s. The notes also say updating "does not affect the cab
  selections in existing presets", which fits either numbering. NOT KNOWN:
  WHETHER THE OLD ONES KEPT THEIR NUMBERS, and the app cannot tell a 2.02
  unit from a 3.00 one. The list is in alphabetical order, so if the new
  ones were slotted in, every name after the first new one is off on a 3.0
  unit: the app would show, and pick, the wrong cab. What settles it: the
  DynaCab list as AM4-Edit 3.0 shows it (his screenshots, whole list), or a
  newer codec. Until then nothing was changed. ASKED 19 November 2026.

**"Close the app completely" says how, for the device in hand (2.2.2, 19
November 2026).** "We need to make it clear how to do that on both Android
and iPhone ... it might be different per device." mobile/src/lib/closeApp.js
`howToClose(os)`: an iPhone or iPad swipes up from the bottom edge and stops
halfway, then swipes the app up (a Home button pressed twice in place of the
first swipe); Android shows the open apps by a swipe up and hold OR the
square or three-lines button, then swipes it off. Each is told its own way
only. It is one more line UNDER the sentences that say "close the app" on
the Bluetooth page (the close-and-reopen hint, the reset card's step, the
note for an adapter the app cannot see), which are in files the computer app
shares and are left word for word. Not yet under Troubleshooting's list of
the same steps, nor the purchase and update pages' "close the app fully".

**ON AN iPHONE THE APP CAN FAIL TO SEE AN ADAPTER THAT IS CONNECTED, UNTIL
IT IS CLOSED AND OPENED AGAIN (19 November 2026, his third log that
morning, pasted). NOT FIXED: the fix is native.** (SINCE 2.7.9, 9 December 2026: THE CAUSE IS KNOWN AND IT IS MENDED BY UPDATE, with no build. *Why an iPhone could not find its adapter after the app restarted itself*, above, has it; what follows is how it looked before.) "Force closing the app and
restarting fixed it." What the log shows: in the old run, six trips through
Apple's screen (26, 5, 6, 29, 2.5 and 3.4 seconds) each ended "ports after
Apple's Bluetooth screen — WIDI Master Bluetooth [offline]" and nothing
else. The new run, 30 seconds after the old one's last line, listed "WIDI
Uhost Bluetooth" 2.4 seconds after Connect, with no ", new" beside it: it
was connected BEFORE that screen opened, so it had been connected while the
old run could not see it. The app's list is read live from the module
(lib/bluetooth adapterDevices calls `devices()` each time; the module walks
MIDIGetNumberOfDestinations), so the stale view was CoreMIDI's in that
process, not a copy the app kept. The same reading fits reports bf90bfd6
and d9a2f5fe (only the Master ever listed), and may be what 16 November's
"stuck link" on his FM3 was. WHY the process's view goes stale is NOT KNOWN
(the process had been alive, mostly in the background, since the evening
before).
- *What an update does (2.2.0):* after Apple's screen has closed twice in a
  row with nothing connected that the app can see, the page says
  `SEEN_NOT_HERE` (lib/offerWords): close the app completely, open it
  again, tap Connect. An iPhone or iPad only.
- *What would mend it, and is a BUILD:* in FractalBleMidiModule.swift, when
  Apple's screen closes and the list has nothing new, make CoreMIDI look
  again (`MIDIRestart()`, or a fresh client and ports) before the list is
  read. Not written, not tried; it moves the ios line (the android one only
  if anything shared moves). His yes first.
- *A FRESH RUN IS IN THE LOG:* a run starts with "[fold] Fold sensor" and
  "[app] kept from the run before — N lines, last written …", and the runs
  before it are under "THE RUN BEFORE THIS ONE". The log cannot tell a
  force close from iOS ending the app in the background; half a minute
  between the last line and the new run, with him at the phone, is a force
  close.

**Switch unit in one tap while Bluetooth is on, and a unit's own adapter
that is only away is named (2.1.9, 19 November 2026), for every account.**
"Users need to be able to switch almost immediately from Bluetooth device to
a new Bluetooth device" (report d9a2f5fe, minutes after bf90bfd6). WHAT THAT
LOG SHOWED: every list after Apple's screen held ONE port, WIDI Master
Bluetooth, the AX3's. The FM3's own WIDI Uhost was never a port on the
iPhone, though he wrote "I'm also connected to the WIDI UHost" (where he saw
that was not said; WHY the iPhone did not have it is NOT KNOWN: switched
off, held by his iPad or Mac, or two WIDIs paired to each other all fit).
Connect lets go of a kept adapter that is not connected so it can be looked
for again (forgetAdapter `forgot`), which made the FM3 look like a unit with
no adapter, so the Master was offered to it; he forgot the AX3's keeping by
hand, the Master was then "the only one here" and was taken, and the app
asked an Axe-Fx III to be an FM3 ("The WIDI Master is on an Axe-Fx III, not
your FM3", which was true). Two changes:
- *A unit's own adapter, away, is named* (lib/bluetooth offerFromOther
  `own`, lib/offerWords `ownAwayNote`): "WIDI Uhost Bluetooth, your FM3's
  adapter, isn't connected to this iPhone. Tap Connect and choose it. If it
  isn't there, it is switched off, or another phone, tablet or computer is
  connected to it." in red over Connect, which stays the big button; the
  other unit's adapter is offered small under it. The big offer (2.1.8,
  below) is only for a unit with no adapter of its own.
- *Switch unit* on the page that is up while Bluetooth is on (lib/unitSwitch,
  lib/bluetooth `switchUnitNow`, test/unit-switch.mjs): the units as tabs,
  and a tap on another STOPS BLUETOOTH FIRST, always (the reason step 1's
  chips are shut while it is on stands: a new unit's messages to whatever is
  on the adapter froze an AM4), switches, and turns it straight back on only
  through that unit's OWN adapter where it is another adapter than the one
  just used, a Bluetooth one, and connected now (`switchPlan`). Anything
  else lands on Connect with the unit picked. Never carried: the last
  unit's adapter stays the last unit's.
- NOT SEEN ON A PHONE, either of them, and the stop-then-on in one tap has
  not run against a real link (it is what Stop and Connect do, back to back).
- WHAT AN UPDATE CANNOT DO: on an iPhone an adapter becomes usable only once
  it is connected in Apple's Bluetooth MIDI screen, which no app can do for
  the player. With both adapters connected there, switching is the one tap
  above. An app connecting an adapter itself (its own Bluetooth code, as on
  Android) would be native work and a build pair: offered, not asked for.

**A report's details say which way the app was connected (2.1.7, 19
November 2026).** "Can't tell if this was on a computer or Bluetooth." (of a
customer's report whose details said "role: connected" and no more.) `role`
is the link's state, not its road. So the phone's details carry
`connection`: computer, Bluetooth, USB cable or demo (mobile/src/lib/linkWay.js,
added in lib/reports `context` beside what shared/report-rules `contextFrom`
makes, so the shared file, and the computer app with it, did not change).
THE WAY ONLY, NEVER THE ADAPTER'S OR THE CABLE'S NAME: the privacy page's
list for a report says "how the app is connected" and keeps names to the
log. The report's email prints every detail, so nothing on the server
changed. The browser's reports do not say it (a browser is always through a
computer).

**Settings → NAM & TONE3000 says how to use them (2.1.6, 19 November
2026), for every account. ITS OWN BUTTON ON THE FRONT OF SETTINGS, under
Amp & pedal names, since 2.2.1: "Move the NAM and tone 3000 help section to
the main settings screen" (the same day; it was a row inside Help).** "Can we put something in the app that
explains people how to use tone 3000 and NAM? Some people might not know
how to add a block for NAM. or to access the tone 3000 section to add a NAM
block." TONE3000's two ways in are both on a NAM block already in the
preset, so somebody without one saw neither. The page (mobile/src/lib/namHelp.js
for every word, components/NamHelp.js, test/nam-help.mjs) is the steps in
order, in a tab for each unit, opening on the linked unit's: put a NAM
block in, open TONE3000 from it (hold the pedal on Play, or Capture in
Edit), Preview and Get, the captures already on the unit, and what to check
when something is missing. AN AM4 IS TOLD TO ADD THE BLOCK ON THE UNIT OR IN
AM4-EDIT, because the app has no message that gives an AM4 slot a NAM block
(a test fails the day it has one, so the words get changed then). It is the
phone's only (`ONE_END` in test/both-ends.mjs), reads and sends nothing,
and KEEP IT TRUE whenever a button it names is renamed or moved.

**Amp & pedal names is its own button on the front of Settings, right
under the profile, at both ends** (12 November 2026): "Let's move the amp
and pedal button out of the Help menu and make it its own button in the
settings menu. Put it right below the profile menu." It was the third row
inside Help. Now it is the same row in a card of its own, in no section,
between the account card and My rig, on the phone (screens/Settings) and
on the website and the computer's window (src/App.jsx, `.setup-door`),
because a test holds the two ends' lists to each other. The website's half
is inside the computer app, so this made a computer release.

**A tap on "Chain", on Play, opens the chain editor (2.7.21, 11 December 2026), for every account, the phone only. NOT SEEN ON A PHONE.**

> "On the play screen where it says chains, make it so that if you tap that, it brings up the actual chain and edit. So you can edit the chain directly from that." (Justin, 11 December 2026)

The heading over Play's pedals is a button with a small chevron after the word: one tap, and Edit comes up with Edit chain already open (it was More, then Edit chain, or the + tile at the end of Edit's strip). mobile/src/lib/chainTap.js has the rule, the ask and every reason (pure; test/chain-tap.mjs runs it), lib/chainTapHere.js asks it of the device, Stage `ChainHead` draws it, App's `onEditChain` leaves the ask and opens Edit, and Edit takes it in an effect.

- *Where it is a button:* exactly where Edit offers Edit chain (lib/chainOnWire `chainEditorHere`, asked with Edit's own VP4, connection, capabilities and "another preset's", which in Edit also counts a chain drawn from memory before its read lands: components/ChainWait `editing`), only where Edit opens (`editOpens`, never the button that says why Edit is shut), and only while the heading is the plain word (`chain === 'ok'`: while it says Reading the chain… or Chain — out of date it is news, with no chevron and no tap). So never a VP4. Everywhere else it is the bare heading in exactly the tree it had.
- *The hand-off is Quick build's* (an ask left, then `setScreen('edit')`), with one more thing: the ask tells whoever is listening, because on a window showing two sides Edit is already open beside Play and is never mounted again (Edit `useSyncExternalStore(onChainAsk, chainAsks, …)`). The ask lives three seconds (`CHAIN_ASK_FOR_MS`) and is taken once.
- *What Edit does with it is `chainAskDoes`:* nothing where the editor is already open or Rename is open at all (whatever is typed there is written only by its own button, and Edit cannot see whether anything is; the log says "left as it is" after the tap's own line); open it, as More's row does; or, WHERE THE EDITOR'S READ IS THE SLOW ONE (a gen-3 unit's whole preset down a Bluetooth adapter, lib/bleSwitch `gridReadTakesLong`), open it HELD: the words ("Over Bluetooth the Axe-Fx III’s chain is read first, which takes about half a minute to a minute. Scene and pedal taps may not get through while it reads.") and a Read the chain button in the editor's place, and not one byte asked until that is tapped (Edit `chainHeld`; the read's effect returns before anything while it is on; `openTool` lets go of it, so More's row and the + tile read at once as ever; and it is let go by itself once the unit's USB cable is plugged in or the link is through a computer, `chainHoldOver`, by what IS so and never by the capabilities going missing for a moment, when the read would otherwise start by itself). WHY: Play is a stage screen, the editor's read cannot be stopped once it is on the wire, and while it holds the line Play's own taps are dropped as late. A thumb that lands on the heading mid-song now costs one Done. Through a computer, on a USB cable and on an AM4 it opens at once. He was told, and can ask for it to read by itself.
- *The tap is small on purpose* (`CHAIN_TAP_SLOP`: 8 over the word, 2 under it): the pedals are 8 points below and the scenes 12 above at the least. Read out as the heading's own word with "Opens Edit chain" as its hint; the header role is lost where it is a button.
- *The words beside it* ("Hold for quick edit") are one line and shrink before they push the row off the screen (`flexShrink`, `numberOfLines`): the chevron took 13 points of a row that cannot wrap.
- *An independent read before it went out* (three readers, each checked by a second) found all of the above but the first cut: a button while the heading said it was reading; Play asking by its own notion of the chain where Edit has a stricter one, so Edit could open with no editor and the ask then open one ten seconds later under a finger; the half-minute read started by one stray tap; a rename lost from the other side of the screen; VoiceOver told "Edit chain" in place of the heading. A second read, of those fixes, found the hold outliving a move to the USB cable ("Over Bluetooth… half a minute" said over a cable), and three gaps in the tests. Thirty-nine deliberate breaks each failed a test.
- *LEFT, known:* an ask Edit never took (the door shutting as the tap lands) opens the editor if Edit is opened by its own button inside the three seconds (clearing it there means rewording three older tests that pin that line; the held read makes it harmless); with Edit as the THIRD side of three across, whichever Edit takes the ask first has it; the browser's Play has none of this (a computer release, not asked).

**What only Google Play Console can do goes to him as a sheet of clicks for GrokBot (12 December 2026).** "Give me the instructions on what to do in Google play console for grok bot to submit whatever you can't yourself." He pastes the sheet to an assistant that drives his browser. Sheet 1, the set-up, is docs/play-console/sheet-1-setup.txt (the listing robot's testing-tracks tick, Data safety's two changes sent for review alone, the Wear OS form factor with its own track and NOT opted in, the Wear OS internal track and its testers); it releases nothing. IT WAS RUN THE SAME DAY, and his assistant's report is in docs/app-store.md, *What sheet 1 found*: the robot's tick is in ("Release apps to testing tracks"; a new permission can take a day to reach Google's interface, which is Google's general caution and not from the report), Data safety's two changes were made and SENT FOR REVIEW, Wear OS is a form factor (not opted in; Play gave no choice of track, Wear OS has its own by itself now, shown as "Wear OS only" on each testing page), and his list "Testers" is ticked on the watch's internal track. TWO THINGS IT FOUND THAT MATTER: (1) THE PHONE'S INTERNAL TESTING TRACK IS PAUSED ("This track is paused", Inactive, 2.0.0 on it), and a paused track sends its testers no updates (Google: "After ending a test, testers do not receive updates"), so a 3.0 Android build on it would reach nobody. He was told to start it again (the button where Pause track was, likely called Resume track: Google's help describes only pausing), asked how, and then said he does not want an internal testing track at all: it stays paused (*No internal testing track for the phone app*, near the top); (2) with Data safety in Google's review, a watch send would have CANCELLED that review: Google's default for a commit while something is in review is to cancel it and send everything again. Since 2.7.24 scripts/wear-release.mjs says ERROR_IF_IN_REVIEW on every commit, as play-text does (the run says "Google is reviewing something else…" and nothing is sent or cancelled; the answer is known by Google's own marks, "You already have changes in review" and the reason CHANGES_ALREADY_IN_REVIEW, from its reference for edits.commit, NEVER by the word "review" alone, which other refusals carry: an independent read caught a first cut that did), and wear.yml's `over_review` box is the one way to send anyway (right for a form, wrong while an Android build is in review; where Google also wants the commit held, the cancelled review goes back only with Send changes for review, and the run says so). scripts/play-text.mjs still knows that answer by the word "review" alone at a commit: the same looseness, left as it was. Expo's own submit is not ours to set, and whether it cancels a review in progress is not known: ON A RELEASE DAY, NOTHING GOES TO GOOGLE PLAY FROM GITHUB WHILE A BUILD IS IN ITS REVIEW without thinking of that first. SHEET 2 IS WRITTEN SINCE RELEASE DAY, 12 December 2026 (docs/play-console/sheet-2-release.txt): Android 3.0.0 into a Production release from Play's library (Create new release → Add from library, version code 18; never Promote from the paused track), saved with a plain Save, then the App access note replaced, then ONE send of exactly those two. test/store-3.mjs holds the sheet's two pasted texts to docs/app-store.md's own blocks word for word (a sheet that drifts puts words nobody reviewed in front of Google), and its list of buttons never to click, every one. A SECOND READ, OF THE CORRECTED SHEET (release day), found one thing more that mattered: Job 1 only wrote down what was waiting under "Changes not yet sent for review", so with something already there Jobs 2 and 3 would have saved a release and a note that Job 4 then refuses to send, half-done beside it (Play sends that list whole). The sheet stops at Job 1 now when that list is not empty. Smaller: what to do at the browser's own "Leave site?" box, and no example that quotes a word out of the private note. Sheet 3 (the watch, after Android 3.0.0 is live) is not written. WHAT AN INDEPENDENT READ FOUND IN SHEET 2'S DRAFT, for the next sheet: Google's help says "Clicking Publish pushes changes live immediately. Clicking Save adds your changes to … Publishing overview", so a sheet names the plain Save and forbids every button with Publish or rollout in it, and "Save as draft" and "Save for later" too (the draft had allowed "Save and publish"); a STOP's "write down what you see, word for word" must except a page that shows the private link and the sign-in; a confirm box at Send is confirmed only where it is the expected one (the back-of-the-queue warning while other changes are in review); and headings have other names ("Changes ready to send for review", "Sign-in details", "Any other instructions"). docs/app-store.md, *Google Play Console by GrokBot*, has what two skeptics found in the first draft and how the next sheet is written: a STOP ends one job and leaves without saving; nothing private rides on the clipboard; Send for review only for what the sheet's own jobs made, never a Wear OS item; no email typed, nothing uploaded. THE APP ACCESS NOTE GOES IN ON RELEASE DAY, NOT BEFORE: a fresh install of Android's live 2.0.0 still shows the independent-app card on its first launch, which the 3.0.0 note leaves out (the docs said "any day" until that read). And Google's own page says a Wear OS app needs a release in a CLOSED track before the opt-in is offered: expect to need his yes for a closed Wear OS track with just his account.

**Hold a scene, and hold the preset's name, on Play: built 12 December 2026 (2.7.22), HIS ACCOUNT ONLY, the phone only. NOT SEEN ON A PHONE OR A UNIT.**

> "We still have a lot of buttons that don't really have a have to hold feature, like scene names and the preset name. Is there anything you think that would be helpful on those" (Justin, 12 December 2026), then "Yes" to the two offered first, on his account first.

- *Hold a scene* (components/SceneHold): that scene's menu, WITHOUT switching to it. Rename this scene (a box up high, components/RenameBox, since a sheet does not move for the keyboard); its Level, − and + a whole dB, on an FM3, FM9 or Axe-Fx III (the Output block's own "Scene N Level", one checked write a press, lib/sceneLevelHold; an AM4 is told its scene level is under the speaker while that scene plays); Copy another scene onto this one (components/SceneCopy with `onto`); and Save beside the title once any of those changed the preset.
- *Hold the preset's name* (components/PresetHold), in both of Play's layouts and on the top bar's preset button on a phone held on its side (lib/playHead `setPlayHeadHold`, components/PlayHead): Rename this preset (only where a scene's menu would be offered), Star it, add to a setlist or New setlist, Give it a color, Restore preset where the computer keeps an earlier version, and Save. A tap still opens All presets.
- *Nothing new is sent to a unit.* Every row is a shortcut to what the app already did a few taps deep (Edit's Rename and Copy a scene, the Output block's scene level, All presets' held sheet, the app's one Save, Edit's Restore preset). The rules and every word are mobile/src/lib/playHolds.js (pure); test/play-holds.mjs runs them, the level and the guarded copy whole.
- *The switch* is `PLAY_HOLDS_FOR_EVERYONE` in features.js, false (lib/usePlayHolds). A scene's hold is offered where Edit would offer Rename (`renameOnPlay`, Edit's own `renameHere` asked from Play: Edit opens here, never a VP4, over Bluetooth only where the wire says names can be written, never over a chain that is another preset's or unread); the preset's wherever the unit and its preset are known and the preset's button is live. Never in Stage view. To open it: the switch and a What's new line, on his word.
- *THIS REVERSES AN OLDER RULE, and its cost is real.* Until now a scene tile took no hold on purpose ("on the stage a scene tile is a footswitch", test/mobile.mjs). With this open, a finger that rests on a scene for about half a second opens its menu and the scene is NOT switched, exactly as a pedal held that long opens its quick edit. He was told. And Copy does change what is heard (it goes to the other scene to read it, then to this one): it asks first and says so.
- *Everything asked for is held to the preset it was asked on* (lib/playHolds `holdKey`: the unit, the preset's number and the rig's count of loads; read from the rig's store at the moment it is asked, lib/playHoldsHere `holdKeyHere`, never from a menu's own draw, which is a frame behind at exactly the moment a preset has just changed). Play closes both menus when the unit goes to another preset, but an answer already on its way, and the phone's own confirm alert, outlive the menu. So: a name the unit took is noted only if that preset is still loaded when it answers (the rig notes a name on whichever preset it is on when told); a level is never stepped from another preset's read, and a check still out is not judged; and a copy's confirm tapped after the unit moved sends nothing (lib/sceneCopyHeld: the key taken when the confirm opens, the menu still up, and THE UNIT ITSELF ASKED WHICH PRESET IT IS ON BEFORE EVERY WRITE of the copy, as Quick build asks before every step, so a copy stopped part-way sends nothing into the next preset; moved, or a unit that will not say, and nothing more goes). What the menu says afterwards is one rule (lib/playHolds `heldCopySaid`): after a copy that stopped for its own reasons, which scene the unit is on; "Tap Save" only where the preset now counts as changed; "already matches, so nothing was changed" where nothing differed; nothing at all where the menu has gone. The menu does not close by hand under a copy that is going. THE COST: one "which preset?" before each write, so a copy over Bluetooth or through a computer takes a little longer than Edit's own.
- *A name is cleaned before it is sent, noted or said* (`nameCleaned`): both roads keep printable ASCII only (lib/bleNames cleanName, the computer's rule), so the menu never says "is called X now" of letters the unit dropped; a phone's curly quotes become straight ones; nothing typed says "Type a name first.", and something typed of which a unit keeps nothing says so in its own sentence (never a rule the app does not apply: signs alone are a name a unit keeps). Edit's own Rename (components/RenamePreset) still believes what was typed: left as it is.
- *The menus are always mounted by Play* (only their sheet opens and closes), so anything kept in their state outlives a closing. components/HoldSave puts Save's warning and answer away when the menu goes, and logs a save that fails with the menu away (the preset stays marked changed, so Save stays lit on Play's top bar). Each menu clears its own lines at every opening and closing.
- *The name box* (components/RenameBox): the name is in the field's state before the field is drawn (set as `open` turns true, in the same draw; a new field each opening), with the whole name selected and held by Edit's number box's rule (lib/value-field), so typing replaces it on both phones; nothing closes it while a rename is on its way, Android's back button included; an answer that comes back to a box closed under it never closes a newer one, and "closed" is said by a cleanup as well as by a draw (what a typed name does is lib/playHolds `nameCommitted`, which the tests run).
- *What the first independent read found before it went out (12 December 2026), all fixed, each with a test:* the copy confirmed after a footswitch ran on the next preset (the one serious find); Save told of a level after its answer, which could mark the next preset unsaved (told as the press goes now); a level that did not take, with nothing read, shown as if it had (the unit is asked again, and after a send that failed too); "then stays on scene N" said of a copy that can stop part-way; Save's warning and a failed save's line showing in the next menu; a rename noted on the next preset; New setlist making a list at every tap (once an opening now); the preset's hold hinted while its button was shut; letters a unit drops said as its name; Android's back closing the box under a rename.
- *And a second read, of those fixes, found more, fixed the same way.* THE UNIT WAS ASKED ONCE, before the first write: over Bluetooth a footswitch during the copy says nothing, the screen's number stands still, and the rest of the copy went into the next preset (asked before every write now). What is loaded was taken from the menu's own draw, a frame behind the store (`holdKeyHere`). The name box's "this opening has gone" was written only in a draw, and a sheet that closes takes its children away without drawing them shut, so a late answer could close the box opened since (the cleanup). "Tap Save to keep it" was said after a copy that changed nothing, and where there is no Save to tap. The empty-name sentence stated a rule nobody applies. And the tests: the held copy's own lines in SceneCopy were pinned one at a time, so four of its switch-offs passed (pinned whole now, its `finally` and its VP4 guard included); the copy's bench used numbers for channels, so a channel was never written and its guard never run (letters now); and a trim and the "scene last held" line had nothing holding them. THE LESSON AGAIN: the fix for "a preset change slips through" had its own way for one to slip through. 38 deliberate breaks of the second round's fixes, each in a scratch copy, each failed the tests.
- *LEFT, known:* Stage view's own scene buttons take no hold. A scene tile has no spoken hint for the hold (components/Tile has none to give). An AM4's scene level is not in the menu (it is written only for the scene playing, by the speaker's pop-up). The hold buzzes like a tap. Edit's own Copy a scene still runs its confirm wherever the unit then is, for every account, as it always has (the held menu's guard is not handed to it). A save that fails with the menu away is said only in the log. And the app hears of a footswitch a moment after the unit has stepped, so a level press or a name sent inside that moment has already gone to the new preset: the unit is asked only before a copy's writes. A copy orphaned by its menu leaving the screen stops at its next write, with nothing said (there is nowhere to say it); the log has it.

**In Edit the knobs come first.** "In edit move search bar and amp and
pedal names to the bottom. Have the Bluetooth warning also move to the
bottom. We want as many knobs visible in edit." (10 November 2026.) Then,
the same evening: "I kind of want this to mainly be to edit knob presets
quickly, and I feel like that these four other buttons are just taking up
space on the screen", and, shown docs/edit-more/: "Yes, I like those. Go
ahead and implement that." So (mobile/src/lib/editMore.js):

- Edit opens on a block, its knobs already showing: the one last open in
  that preset, else the amp, else the first that is not an end
  (`firstOpen`). Never on a VP4, which has no knobs to read.
- Amp & pedal names, Edit chain, Modifiers and Rename preset and scenes are
  in More (••• beside Done; ⋮ on Android), by the rules the buttons had,
  with the beta note and, on a VP4 or over Bluetooth, what Edit cannot do
  there. A tool opened from More draws under the chain in the open block's
  place until its Close.
- Find a control is the magnifier beside More: the box opens at the top of
  the page with the keyboard, and goes when a result is tapped.
- The shortcuts: the preset's name renames, the + tile at the end of the
  chain opens Edit chain, the i beside a model opens Amp & pedal names on
  that model, and a knob held still (`HOLD_MS`) opens Modifiers on it. The
  number box under every knob is where a value is typed.

**A tap on the number under a knob selects all of it** (13 November 2026):
"in tapping on one of the numbers it highlights it so that you can just
quickly type -3 or whatever number without having to go to the back and
delete it and then retype." An iPhone ignores `selectTextOnFocus` on a
thumb's tap, and the box swaps its text as it opens, so the box hands
TextInput the selection itself (mobile/src/lib/value-field.js, the tempo
box's rule with a clock in place of its pop-up; Edit's `ValueBox`, which is
the Level's box too). An emptied box, or one tapped and left as it opened,
writes nothing to the unit: it used to write 0, or its own rounding.

The Bluetooth note (and its USB-cable twin) stays at the foot of the page.
Nothing new goes above the knobs: over the chain there is only the title
row, Save's own lines, a fault, what the chain's read says, and the search
box while the magnifier has asked for it (test/mobile.mjs and
test/edit-more.mjs hold the order).

**A block's Level in Edit is typed, not read-only (phone, 10 November
2026).** A player on the Fractal forum (SASouth): "I'm interested in
knowing why levels in the output blocks are marked read-only. I often want
to tweak the volume of a preset without changing the amps gain." Justin:
"Yes, do an update for that right now, please." So the phone has the
browser's rule (mobile/src/lib/blockLevel.js): the level stays out of the
knobs (a level under a thumb dragged to the bottom is a silent preset), and
the number under them is a box to type into, decibels only, never below
-20 dB (`LEVEL_FLOOR_DB`, lib/guardrails' own number) and never over the
level's own top. On the Output block it is the setting called exactly
"Level", not a row's or a scene's. A level in anything but decibels still
says read-only. Over Bluetooth the Output block is in Edit's chain, and
the speaker is on the top bar, only for an account that
`OUTPUT_AND_SCENE_LEVELS_FOR_EVERYONE` opens (his, on an FM3, FM9 or
Axe-Fx III with Edit open: "The Output block's levels", below). For every
other account the wire still leaves it out (bleWire `OFF_STAGE`), so there
the Level box reaches the amp's and the other blocks' levels, not the
preset's own, and the speaker is the computer's.

**On a big screen Play's tiles take the whole screen.** "It would be
better if they looked like square boxes as much as possible" (9 November
2026, #841, mobile/src/lib/squarePlay.js), and then, shown an AM4's four
scenes and four pedals as two thin towers on an iPad upright: "it should
be taking full advantage of the iPad screen and all scenarios." So the
tiles fill all the room Play has, width and height, and the arrangement
chosen is the one whose tiles are closest to square (`tilePlan`; no tile
more than twice as long as it is wide or tall, none under 72 points, past
which the page scrolls). Filling wins over squareness where the two pull
apart: an AM4 on an iPad upright is its four scenes two by two over its
four pedals in a row. A phone held upright is never asked.

**On a tablet, a new screen takes its sizes from the room.** "These
screens are not using the space very efficiently. Very small." (9
November 2026, iPad.) mobile/src/lib/tabletScale.js is the rule (a window
whose short side is 600 points or more; 1.2 at the line, 1.4 on the
12.9-inch iPad Pro; a centred column up to 840) and useRoom.js reads the
window; the walkthrough and the Unlock page use it (#836), through the
Press and Note wrappers in components/Roomy.js. Phones are untouched, and
test/tablet-room.mjs holds them so.

**A plugged-in USB cable is offered by name.** Report 8519c338 (9 November
2026): the FM3's line said its USB port cannot plug in and sent him to an
adapter, and the U2MIDI Pro straight into the iPad was reachable only
through Apple's Bluetooth screen. Since #837 the Bluetooth page draws Use
the USB cable, named after the cable, for any cable Connect is not using
(lib/bluetooth cablesToOffer, chooseCableHere), the FM3's step-1 line
names that button (lib/cableWords fm3CableLine), and the page listens for
a cable plugged in while it is open. The FM3's two silences on the cable
in that log had no app-side cause.

**The App Store header and search artwork** ("Control your Fractal from
your iPhone", on a real Play screen under stage lights) is rendered from
docs/store-art/stage.html by docs/store-art/render.js (Playwright; it
needs a clean Play screenshot at ../shots/play-scene2-clean.png, captured
from the live demo with the demo and Unlock pills hidden, never
committed). Nothing uploads it: Justin puts the files in App Store
Connect → Product Page Information → Header and Search Results himself.
"iPhone" keeps its casing inside the capitals; no price, "free", URL or
logo, ever.

**Every Amazon link carries his Associates tag, and says so.**

> "Replace all the links for the devices with these ... with your tag
> added" and "Put this line near 'What to buy': 'As an Amazon Associate I
> earn from qualifying purchases.'" (9 November 2026)

His Amazon Associates Store ID is justinnewbold, and the tag on a link is
`?tag=justinnewbold-20` (`AMAZON_TAG` in shared/bluetooth-gear.mjs); it
follows him, not the app's name. Every amazon.com link the app or the
website shows has it and nothing else on the end: the nine parts in
`PARTS` (the five he listed and the WIDI Master, the two WIDI Jacks and
the Master's adapters, on the same tag, since an untagged link beside
tagged ones only earns nothing), the Bluetooth guide and the Raspberry Pi
guide. Amazon's sentence, word for word (`AMAZON_DISCLOSURE`), is on
every page that has those links, once, at the bottom:

> "Just put this in one section at the bottom of the page- not next to
> every link" (10 November 2026)

So it is a line of its own in the footer of both guides and the last line
of the app's How to connect page, never under What to buy or beside a
link (where it sat for a day). A new Amazon link gets the tag, and a new
page with one gets the sentence at its foot; tests hold both. The next store version's review notes
must not repeat the old "plain amazon.com pages with no tracking" line
(docs/app-store.md keeps it in the past blocks, as submitted). His
Associates account still needs payment and tax details, three sales
within 180 days, and the app and the website on its list of sites; those
are his to do in Associates Central.

**A computer is never said to be required, anywhere (9 December 2026).**

> "Looks like we still need to clean up some of the wording in the apps and different various places. to say a computer is required. That should be optional for faster speeds and more reliable connections, but not required. And you should not say that." (Justin, with an audit of his Facebook posts, the forum thread, Google Play, GitHub and the downloads page)

So wherever the ways to connect are said: no computer needed (Bluetooth, or a USB cable into the phone), and a computer is OPTIONAL, for less lag and a steadier connection. Done in 2.7.8: public/downloads.html ("Want it on your phone too?"), README.md (its top and How it works: three ways, only the last a computer), the GitHub repository's description, and store/google-play/en-US, which is now PLAY'S OWN TEXT as read on 9 December (he had rewritten it in Play Console: Bluetooth first) with the stale lines put right (no "(with a computer)" on the knobs, no "No editing or saving, and no looper", the FM3's "never" now the warning, the "gets nothing from the app's links" claim gone, a USB cable said); UNCHECKED.txt is deleted, so play-text with Write it would send it, WHICH STILL WAITS FOR HIS YES. Left as they are: shared/onboarding.mjs P3.real.agree and P9.demo.sub ("requires a computer", "works with a computer"), which are drawn in the computer app's own window and on a phone copy that does not open Bluetooth (none out today); changing them is a computer release. (THAT WAS WRONG ABOUT P9.demo.sub: the website's walkthrough drew it to every phone's browser too, until 2.7.19, when a phone's browser got the browser's own one line there, `BLUETOOTH_IN_APPS`. The literal is unchanged.) His Facebook posts and the forum thread's first post are his to edit: replacement words were drafted for him in the chat. APKPure and other mirrors copy Play and follow it by themselves.

**TONE3000's own page is on the front of Settings for EVERY ACCOUNT, and NAM & TONE3000's help is a row in Help again (2.7.7, 9 December 2026). NOT SEEN ON A PHONE as a customer's.**

> "Can you move the NAM and Tone 3000 card to the help menu. Then take the tone 3000 card out of my developer list and put that in the main settings menu in place of where the NAM and tone 3000 card was ... Also, this should be live for all customers in the menus" (Justin, 9 December 2026)

So read every "Developer → TONE3000, his account only" and "the Developer card with the sender stays his" above as "until 2.7.7". screens/Settings: a card of its own under Amp & pedal names (lib/tone3000Words `T3K_FRONT_TITLE`, `T3K_FRONT_LINE`) opens the page (`page === 'tone3000'`, no account check; components/Tone3000Test with no `block`); the Developer group has no TONE3000 row; NAM & TONE3000 (the how-to, lib/namHelp) is the last row of Help. No switch in features.js: it was gated by the Developer rows alone, so to shut it again the page's `isAdmin(account?.id)` and the row's go back, in an update, and he is told first. What a customer gets there that the held block's page does not: Get LEAVES what is playing alone (a capture then has Play it in NAM 1 / NAM 2), Preview plays in the linked unit's FIRST NAM block (`firstNamOf`: an AM4's by its name, otherwise an Axe-Fx III's), and the way to sign out of TONE3000 on the page. LEFT, known (until 2.7.19): with an FM3, FM9 or VP4 linked, or no unit, the page still browses and its words name an Axe-Fx III; a send there failed in the wire's own words, and in the demo it first downloaded the capture and then failed under "Not on your Axe-Fx III". SINCE 2.7.19, in the demo, with no unit, or on a unit with no NAM block, Preview and Get fetch nothing and send nothing and say why in a plain line (lib/tone3000Words `noUnitForCaptures`, by the unit's short name: only an Axe-Fx III, FM9 or AM4 goes on; test/tone3000-no-unit.mjs runs the real card). The page's fixed words still name an Axe-Fx III with an FM3 or VP4 linked. The help page (lib/namHelp) does not yet say TONE3000 is on the front of Settings. The review notes for the iPhone's 2.3.5 and Android's 2.0.0 describe TONE3000 from a held NAM block and Edit's Capture screen, not this row: said to him that day.

**No Amazon link is behind the purchase (2.7.4, 7 December 2026).** Amazon's Associates review refused the app: "users need to pay in order to download your app ... all Amazon links must be accessible without paying for access" (its example was the App Store page, where the app is free with an in-app purchase). The app IS free to download; but the View on Amazon buttons were only on the Bluetooth page's How to connect, which is behind the full version or a trial. So the purchase page's "Which adapter do I need?" lists every part with its link and Amazon's sentence at the foot (components/PartsLinks, from `PARTS`), and the signed-out screens already open the website's guide, which is free. A new Amazon link in the app must also be reachable from a screen somebody who has not paid can open; test/bluetooth.mjs holds the purchase page's.

**And every Amazon link is reachable without paying (7 December 2026).**
Amazon's Associates review, which Justin pasted: "We noticed that users need
to pay in order to download your app. Your app must be free to download and
all Amazon links must be accessible without paying for access", with this
app's App Store page (id6812916461) as its example. The app is free to
download, but its only in-app Amazon links, How to connect's View on Amazon
buttons, opened only off the Bluetooth page, behind the purchase or a
running trial, and four of the nine tagged parts (the WIDI Master, its
Type-A adapters and the two WIDI Jack bundles) were on no free page. Since
2.7.4 the purchase page lists every part (above); since 2.7.5 My rig has
a Bluetooth adapters row where the Bluetooth row is not,
opening the same page look-only where Settings is open and the Bluetooth
page is not, on a copy that opens Bluetooth to customers and a device that
has it (Settings `buyHelpHere`; BluetoothWays `lookOnly`, whose unit chips
pick what is read and never the unit kept). In practice that is the demo: a
signed-in account with no purchase or trial is put on the purchase page and
never reaches Settings, which is why the purchase page's links matter. THE ROW REACHES ANDROID'S 2.0.0 COPIES AND
iPHONES ON 2.3.5 ONLY (TestFlight build 34, the App Store's once Apple
approves it): the App Store's 2.0.0 iPhone and iPad copies stay on update
2.4.6, where the buttons are still behind the purchase or a trial, so until
2.3.5 is live there the only free place for them, Amazon's reviewer
included, is the website. The free guide (bluetooth-guide.html)
links every part the app links (test/limits.mjs holds it to PARTS). So a new
tagged link goes on the guide too, and never anywhere only a buyer reaches.
The guides' lines about the full version say the app's feature is part of
it, never "You need the full version" above the links. Still his to do:
Rig Remote (paid) must not be on his Associates site list, and Amazon says a
rejected application is not reassessed. The app's line under the parts
(SELLERS_LINE) said the app "gets nothing from these links" right above
Amazon's own sentence until 2.7.5; never say that again of a tagged link.
The Google Play description still says it ("gets nothing from the app's
links to them"), and changes only when he asks.

A bare `link.amazon/…` link from him is his own Associates short link for
a product he wants linked. It redirects to an amazon.com/dp/ address with
his tag; read the ten-character product number from there, find what it is
by search (Amazon's own pages do not open from a cloud session), and write
it the house way, `/dp/<number>?tag=justinnewbold-20`, never the short
link, which the tests would refuse. The first, on 10 November 2026, was
the Raspberry Pi guide's kit: the CanaKit Raspberry Pi 5 Essentials
Starter Kit, 4 GB (B0CVQTWGBX).

**Fractal Audio wrote on 18 October 2026, and the app does what it asked,
except the name.** Their letter on Approved Vendor status asked for a clear
statement at startup, no logos or product artwork, products named in plain
text only, and support through Justin's own channels, and for a new name
before vendor status goes ahead.

> "I wanna comply as much as I can. I'm just not gonna change the app name
> unless Fractal pushes back on it right now ... if they sent me like a cease
> and desist, I'd probably remove it then, but until then, I'm gonna keep the
> app name."

So the name stays "Fractal Remote" unless Fractal sends a formal demand. Do
not suggest renaming. Everything else is held, and is not to regress:

- **The sentence is fixed, word for word**, and lives in
  shared/affiliation.mjs: "Fractal Remote is independently developed and is
  not affiliated with, endorsed by, or supported by Fractal Audio Systems,
  LLC." "Supported by", never "sponsored by" in its place, and "LLC", never
  "Inc." (the one "Inc." left is inside the codec's own upstream NOTICE,
  carried as its author wrote it). Every copy (the website's pages, the store
  text, NOTICES, licences/MODIFICATIONS.md, the computer app's tray) is held
  to that file by a test.
- **THE STARTUP CARD IS GONE SINCE 2.4.5 (25 November 2026), ON HIS WORD.**
  "Remove this initial screen from the app, website and computers. It's all
  over the app in other places already." (with the website's "An independent
  app" card on his iPhone.) Both components, the browser's styles and
  `STARTUP_NOTICE_TITLE` are out, and a test fails if the card comes back.
  The sentence is still at startup, where it always was beside the card:
  under the phone's spinner, under "Finding your computer…", on the
  walkthrough's first screen, and in About. Fractal's letter asked for a
  statement at startup; he was told that is now those lines and not a card.
  Do not put the card back or raise it again. THE NEXT REVIEW NOTES' DEMO
  STEPS MUST NOT START "Tap OK on the card that says the app is
  independent" (the past blocks in docs/app-store.md keep it, as submitted).
  The bullet below is how it was.
- **It was shown at startup**: a card, "An independent app", once on every
  device under its own storage key (the phone's launch gate, and the
  browser and computer window over everything, with the rest of the page
  inert so the keyboard cannot reach Play under it), and the sentence
  under the spinner and "Finding your computer…". A new key if the words
  ever change enough to be shown again. One gap an update cannot close: a store build
  made before 18 October 2026 (1.87.1 or 1.87.11) runs the copy built into
  it on the first launch after a fresh install or a store update (see the
  Bluetooth gap above). After a fresh install that is the old first screen,
  FM3 photograph and all, with no card, once; after a store update, where
  the walkthrough was seen long ago, it is only no card on that one launch.
  The card comes from the next launch, once the update has downloaded. The
  next build pair closes it.
- **Never a Fractal logo, an official product photo, or artwork taken from
  Fractal's editors, manuals or website**, in the app, on the website, or in
  a screenshot, store video or feature graphic. Colour VALUES sampled from
  their editors are fine (the colours work did that); the image files they
  came from are never committed. Their own models' gear cards show words
  only. The private review videos for Apple are the one place a real unit is
  seen, and they are never made public.
- **Never call the app official, certified, approved or endorsed**, anywhere.
  If Approved Vendor status ever comes, it is forum participation only (the
  letter says it "does not constitute certification or endorsement"), and
  no badge or line presents it as more. And the letter is never "written
  permission" for the app: it says plain-text product names are fine, and it
  does not approve the name.
- **Help with the app is Justin's own channels only**: Settings →
  Troubleshooting → Feedback, the support page, his email. Nothing sends a
  player to Fractal for help with the app (their own downloads, for the
  unit's USB driver and firmware, are not help with the app).

**A VP4 is driven as an AM4: over Bluetooth or its USB cable since 3.0.16, through a computer or a Raspberry Pi since 3.0.17 (16 December 2026), HIS ACCOUNT AND HIS COMPUTERS ONLY. NOT SEEN ON HIS VP4 FROM THE APP.**

> "I also just got the VP4 so I wanna add them to that. Add all the other stuff that we haven't done yet to get it up to speed with the AM4", "Fractal already added NAM to the VP4", and of a third recording: "it seems like everything on the AM4 is exactly like AM4. But I'll do it if needed" (16 December 2026)

- *What proved it.* His MIDI Monitor recording of VP4-Edit with both sides (VP4_midi_test_2, e8d6c35c; the first two had "Spy on output" unticked). Every frame VP4-Edit sent was one the AM4's wire sends, byte for byte, with the model byte 0x14 where an AM4's says 0x15: block on/off (setting 3, action 1), channel (0x07D2), knobs (action 2, NAM's Input Gain, Bass and Mid among them), scene and preset (0xCE 0x0D, 0x0A), the preset's name and two scene names (action 0x0C at 0xCE), save (0x1B), the Preset Level at register 42, tempo (2 / 0x1C), the structure read (0xCE / 0x1F, 238 bytes). The VP4's NAM block is 0xD1 (209), as the AM4's. All 434 kinds of frame in it have a right check byte after the swap, and the AM4's own reader reads his preset ("Vintage EHFX >", slots Flanger, Phaser, NAM, Delay). The recording is not in the repository; the structure answer and one on/off frame are literals in test/vp4-as-am4.mjs.
- *How.* lib/bleWire `vp4AsAm4Wire`: the AM4's wire, unchanged, with every Fractal frame of model 0x15 it sends made 0x14 (`swapModel`, the check byte XORed by the same bit), and every 0x14 frame heard made 0x15. Its detect answers as an AM4 (so every AM4 screen and gate opens) with `capabilities.shownAs: 'VP4'` and `likeAm4: true`; the top bar's unit name reads `shownAs` (TopBar `ofDeviceName`). lib/bluetooth `wireUnit` answers 'am4' for a VP4 where `vp4LikeAm4()` (his account, or `VP4_LIKE_AM4_FOR_EVERYONE` in features.js, false), and every gate that took `saved.unit` by default takes `wireUnit()`; openWire hands the wire `vp4AsAm4` and the AM4's catalog, methods and Edit gate. The Bluetooth page reads such a VP4 as an AM4 (its status line, What Bluetooth can't do, the check panel). Closed, a VP4 is the plain-MIDI wire it always was (bleVp4.js), and shared/vp4-safety.mjs is untouched.
- *What a VP4 gets that way:* everything an AM4 has over Bluetooth for his account: names, blocks and on/off on Play, channels, Edit's knobs, save, rename, the volume button (Preset Level and scene levels), the chain's four slots, tempo, the tuner, NAM's knobs, the capture list, pick and upload, TONE3000.
- *NOT KNOWN:* a capture LOADED into a VP4 (the AM4's upload, model byte swapped, by inference: the recording had none, and he said a recording was not needed); the VP4's capture slot count; whether its tuner, Program Changes and its own blocks the AM4 has no name for answer as an AM4's; how many preset locations it has (the AM4's 104 are assumed). Through a computer or a Raspberry Pi the same since 3.0.17 (below). Places outside the top bar still say AM4 for it (Settings' unit cards, the log's unit). READ FIRST in his first log from his VP4: the wire's own lines, which say "AM4" for it.
- *THROUGH A COMPUTER OR A RASPBERRY PI, since 3.0.17 (16 December 2026): "Go ahead and build it out for the raspberry pie and computer also".* ForgeFX 3fa8ee1, server/src/drivers/modelSwap.ts: the device server runs the AM4 driver for a VP4 over a transport that swaps the model byte each way (`vp4AsAm4Transport`), and its detect answers model 0x15, named AM4, with `shownAs: 'VP4'` and `likeAm4`, so the phone and the browser treat it as an AM4 (the phone's top bar says VP4; the browser and the rest still say AM4). OFF in the device server by default: POST /vp4/as-am4 {on} (never reachable from the relay) or FORGEFX_VP4_AS_AM4=1. The computer app (desktop/main.js `tellVp4AsAm4`, with the look for a phone asking, every 10 to 60 s) sends it true while its owner's account is signed in (lib/updates isOwnerAccount) and false otherwise, again after the device server starts again; a change identifies a VP4 attached now again at once. So it is his computers only, whoever's phone; for everyone it wants the device server's default, or the computer app's answer, to change, with a computer release. HIS PIS TAKE IT WITH THE COMPUTER RELEASE THAT CARRIES 3.0.17 (by themselves after half an hour unused, or Update now). Read "[forgefx] a VP4 is driven as an AM4" and "[vp4] the device server drives a VP4 as an AM4" in the computer's log. NOT SEEN ON A VP4 THROUGH A COMPUTER.
- *ITS OWN DRAWER AND ITS OWN NAME, since 3.0.18 (16 December 2026): "The app keeps confusing my AM4 and my VP4".* Reported as an AM4, it was filed as 'am4': the real AM4's preset names, scene names, setlists, stars and captures came up on the VP4, Which unit said "AM4 on raspberry pi 3", and Quick build offered (and put in) an amp, which a VP4 has not, so the amp pedal's boost could never be read. Now shared/device-slug `deviceSlug` files a detect answer that says `likeAm4` as 'vp4am4' (`VP4_LIKE_AM4`): never 'am4', never 'vp4', so isVp4 and every plain VP4 limit pass it by, and the AM4's boost (am4-boost isAm4, its amp) does not apply. Where the AM4's MESSAGES are meant it is let in by name (`isAm4Like`, or 'vp4am4' listed beside 'am4'): rig `bluetoothAm4` and the tuner's whole-cent rule, lib/ownBlocks (NAM at 0xD1), lib/backups am4TooOld, lib/am4Volume, lib/footswitchMirror. The rig names it by `shownAs` (VP4); captures have their own list (`fractal.captures.vp4`) and say "a VP4" (lib/captureUnit); lib/device `blockCatalog` leaves the amp out of its list; the browser files it the same way (forgefx.js deviceSlug(res)). The device server names it VP4 in /device (ForgeFX 8b521a2), which the roll call and Which unit read. A NEW 'am4' CHECK BY SLUG asks itself whether a VP4 driven as an AM4 belongs in it. The preset its Quick build made with an amp in it (103 "Nam test 2", on the VP4) still holds that amp: take it out in the chain editor.
- *To open it:* the switch, a What's new line, and the review notes (a VP4 owner's copy was reviewed with "presets and scenes" over Bluetooth): never name the VP4 in anything sent to Apple.

## Things that cost real time to learn here

**Where a knob points is one rule, shared/knob-dial.mjs, and a test asks
it.** "The design of the parameter knob does not match the actual one ...
So min on left side and max on right." (a customer on an FM9, 16 November
2026.) Both knobs, the phone's (mobile/src/components/Knob.js) and the
browser's (src/components/Knob.jsx), had the right start and sweep and
each turned its drawing a further quarter turn: the lowest setting pointed
to half past ten and the highest to half past seven, gap on the left, for
every account on every connection. Nothing asked where a knob points, so
two copies drifted the same way unseen. Now angles are degrees clockwise
from twelve, the sweep is half past seven to half past four, a setting the
same either side of nought (Balance, Pan; not a log one) is lit from
twelve, and test/knob-dial.mjs draws the browser's knob and reads where its
dot and arcs land. The phone turns its marks and pointer by the rule and by
nothing else (the test pins each turn and the pointer's angle). Any new
dial draws from this file.

**The app's own Program Change can come back, on every channel, and is not
news.** The same customer's log: each preset stepped to from the app wrote
"the unit sent Program Change 12: its preset changed" sixteen times, a few
hundred milliseconds after the app sent 12 (his rig sends what it hears
back out on all sixteen channels; a WIDI Master on an FM9). Each copy was
taken as the unit changing preset: Edit's kept chain dropped, a knob turn
waiting refused, sixteen of the log's 400 lines a step. bleWire heardShort
now keeps every Program Change the app sent in the last 1.5 s with its
bank (`OWN_PC_MS`); a copy of one is the app's own, an EARLIER send only
within 600 ms of going (`OWN_OLDER_PC_MS`) and only until its copies, or a
later send's, have come back (a controller taking the unit back to it is a
real change). Nor is any send the app's own once a Program Change has been
taken as news after it (`passed`): the unit has moved off it, so the same
number again is a change, except the rest of a burst of its copies still
coming (within 300 ms of its last copy, `lastCopy`), and, for a send not
heard back yet, 600 ms from going. Never a window from the send for one
heard back: a lone copy after its burst is byte for byte a controller
taking the unit back, and a missed change is the dangerous direction (a
learned echo lag was tried and put back: one slow wave widened it for the
connection and a controller's return was swallowed again). Copies of one number within 300 ms are one burst and one log
line (`PC_BURST_MS`), split only by a bank select heard on that channel
since the burst began. The app's own bank selects coming back are not the
unit answering either, so a quiet unit stays quiet. Four independent reads
went through it before it went out and found eight ways a real change was
swallowed or a copy was news; each has a test seen to fail without its fix. THE LESSON AGAIN: "remember more" swallowed a real
change the first time; ask what a controller sending the same number would
be taken for. Left as they are, by the third read's own verdict: on a rig
that sends nothing back, a controller's change to a preset the app sent
under 600 ms before is taken for the app's own (nothing can tell the two
apart there, and the poll puts it right within two seconds); and the same
preset sent twice inside 300 ms logs one burst for both. And, from the
fourth read: a controller's change before the app's copies come, on a rig
that sends them back later than 600 ms, makes them news (a second
"changed": the safe direction, and on an in-order path the unit really did
take the controller's preset first and the app's after it).

**A red iPhone check can be Maven, not the app.** On 2 December 2026
watch.yml's `iphone` job failed twice running in its Pods step: pod install
downloads React Native's core and dependencies and Hermes's engine from
Maven Central with one plain curl each, Maven served GitHub's Macs at about
18 KB a second, and the stream broke ("curl: (92) HTTP/2 stream 1 was not
closed cleanly"). Since 2.6.6 every Mac job that runs pod install (watch.yml,
duo.yml, turn-check.yml) runs .github/actions/rn-prebuilt first:
scripts/rn-prebuilt.sh puts the six tarballs where React Native's own scripts
look first (~/Library/Caches/ReactNative), each checked against Maven's
SHA-1, resuming a broken or crawling try and keeping what it has through a
429 or a 5xx; a whole, checked set goes into the Actions cache, keyed by
React Native's and Hermes's versions; and pod install's own curls get
retries through a .curlrc (CURL_HOME). It never fails the job. A cache made
on a pull request is that pull request's alone, so watch.yml's `prebuilt`
job fills it from main on a push that changes mobile/package-lock.json or
the step. So when the iPhone check goes red, read its Pods step first; a
download there is not this pull request's, and one re-run is the answer. A
React Native upgrade that renames its parts fails test/structure.mjs, which
reads React Native's own scripts.

**A squash merge carries every commit message on the branch, and one
`[skip ci]` in them stops everything on main.** On 6 November 2026 four
merges (#800 to #803) went to main and nothing ran: no update to the
phones, no computer release. The work-in-progress saves were pushed with
`[skip ci]` so they would not email Justin a failure each, and because the
branch keeps its history with `merge -s ours`, those saves stay among the
pull request's commits; GitHub's squash message lists them all, and GitHub
skips every workflow for a push whose message holds `[skip ci]` anywhere.
So every squash merge passes its own `commit_title` and `commit_message`
(the pull request's title and a short summary), never GitHub's default
body. After a merge, check that main's runs started (the Actions list for
the merge commit is not empty); if one ever did not, `mobile.yml` run by
hand with `update` ticked publishes the phones' update without a build.

**Every change needs a new version number.** The `version` job in
`.github/workflows/web.yml` compares this branch's `package.json` against the
base branch and fails if they match. `desktop/package.json` has to move with
it — a test holds the two to each other.

**And it moves one step in the last place, which runs to 99 since 2.7.3 (6 December 2026).**

> "Once we get closer to 3.0 software release, I wanna change the format
> that we're doing the release numbers in, so instead of doing it by just
> .1.2, I wanna change it to .01.02.03 increments." Then, told the two
> things below: "Yes make the switch" (6 December 2026)

Each change is still the next number, but after x.y.9 comes x.y.10, and
only after x.y.99 comes x.(y+1).0. Two things he was told: with one digit
the numbers would have rolled into 3.0.0 by themselves within a couple of
weeks, and this keeps 3.0 for a release he calls; and a number is never
written with a leading nought (2.7.03 is 2.7.3 to the App Store, Google
Play, npm and the updates), so it reads 2.7.3 … 2.7.9, 2.7.10. DO NOT GO
TO 3.0.0 WITHOUT HIS WORD. test/limits.mjs and scripts/store-version.mjs
hold the last place to 0 to 99 with no leading nought. What follows is the
one-digit rule it replaced (16 November to 5 December 2026); read "one
digit" there as history.

> "I want to eliminate the second digit from the builds anyway. so instead
> of 1.9.89 and going up by .01 each change would go up by .1 so 1.90.9 to
> 1.91.0 and so on." (16 November 2026)

Since 1.91.0, which came after 1.90.90: each change is the next number,
and after x.y.9 comes x.(y+1).0, so 1.91.9 is followed by 1.92.0. A test
fails on a last place of two digits. Three numbers always: the app compares
a copy's built-in version with the store versions things opened in, and
anything but three numbers compares as nothing (shared/versions.mjs
`isOlder`), so a build called "2.0" would keep Bluetooth and Edit shut for
every customer on it.

**A store build can carry a number the updates do not.**

> "dont change the build number to 2.0.0 on the updartes currently going.
> only after we do the native builds" (16 November 2026)

The 2.0.0 pair is built from main at 1.91.x with "The version number the
stores show for this build" set to 2.0.0 (mobile.yml `store_version`,
scripts/store-version.mjs): app.json says 2.0.0 in that build's copy only,
which is the number the stores, TestFlight and the copy's own
`installedStoreVersion()` read. Nothing is committed, so the updates keep
main's own numbers, and About on a 2.0.0 copy shows the update's number,
as it does on every copy. The version is left out of the fingerprint
(mobile/fingerprint.config.js), so the number decides nothing about which
updates a copy takes.

**And every change a player would notice gets a line in What's new.**

> "Under the about menu can we make a change log that shows what each
> update change was made? Needs to be user friendly." (1 November 2026)

shared/whats-new.json is the list, newest day first: Settings → About →
What's new on the phone shows the newest `shownInApp` days (10), and the
website's public/whats-new.html, which the phone's All updates and the
browser's About row open, keeps every one. Both are rendered from the list
by `npm run sync:rules` (scripts/whats-new.mjs). So in the same pull
request: add the line under today's date (or a new day on top), in plain
words for a guitarist, and move that day's version to this one. Internal
work (tests, store bookkeeping, the Developer pages, anything only his
account has) gets no line. A line naming the iPhone, iPad, Apple Watch or
Siri is `only: 'ios'`, one naming Android is `only: 'android'`.
test/whats-new.mjs holds the rest. The browser imports only the page's
address (`WHATS_NEW_URL`), never the list, so a new line is never a new
computer release.

**But a new number is not a new computer app.**

> "Fewer, smaller computer updates … a new computer version only when its
> own part changed, small Mac updates, and the red line only when it really
> matters."

Every merge runs desktop.yml, and its `decide` job compares a fingerprint
of what is inside the computer app (scripts/computer-fingerprint.mjs:
desktop/, the ForgeFX pin, and the web app it serves, import by import, with
the version number taken out) with the record on the newest computer
release. The same, and no release is made. So the computer is usually a few
numbers behind the phone, and that is normal. To put one out anyway (for
what the fingerprint cannot see, such as the newer Electron 33.x that
desktop/ has no lock file to pin), it needs a number with no computer
release yet, because a computer only takes a higher one: merge a change
first (one that changes nothing inside the computer app makes no release
of its own), then tick Publish on a hand-started desktop run on main, or
push a desktop-v tag on that commit. A forced run whose version is already
out stops red in the release job; it used to go green and put nothing on
any computer.

**How a computer takes its update, and a Raspberry Pi's.**

> "I thought the pi apps auto update?" and "You're telling me I need to
> update it myself?" (16 November 2026, his Pi 5 on 1.90.63 with 1.90.82
> out.)

Every computer app downloads its update by itself and puts it in when the
app is QUIT, never mid-set (desktop/lib/updates.mjs). A box nobody quits
(a Pi on a pedalboard is switched off at the wall) also puts a waiting
update in during the first three minutes after it is switched on, before
anybody is playing (`unattendedInstall` in desktop/lib/autostart.mjs).
That used to be only for a start with NO window, and his Pi opens the app
with its window (the guide's way), so it waited for a quit that never
came. Since 1.90.86 an ARM board on Linux (`pedalboardBox`: a Pi) is
treated as nobody there whether or not its window is open. Still only the
AppImage (the .deb asks for a password), never once a phone has used the
box since it started (`phoneSeen`: a download that lands a minute or two
in would otherwise restart it mid-song), and a box that started its own
install comes back by itself if the install does not take, with its window
if one was showing (`installedUnattended` in installNow). An independent
read found all three missing from the first cut. Usually the first
power-on after a release downloads it and the next one puts it in. A Pi on a version older than 1.90.86 is still the old rule
until it is quit once from its menu (Quit puts the waiting update in).
(Since 1.92.0 the power-on rule is the one below: `phoneSeen` became
"anybody used it", and it waits three watched minutes first.)

**A Raspberry Pi puts in its own updates, since computer app 1.92.0 (17
November 2026).**

> "I will update the pis but we need to figure out how to have them auto
> update" (16 November 2026)

Until then a Pi took a waiting update only at power-on, and a Pi left on
never updated. Now (`unattendedInstall`, `startupInstall`, `selfUpdatingBox`
and `quietFor` in desktop/lib/autostart.mjs; `heldStanding`, `heldGoes` and
`heldAskDue` in desktop/lib/updates.mjs; the looks in desktop/main.js):

- *A Pi puts a ready update in once NOBODY HAS USED IT FOR HALF AN HOUR*
  (`IDLE_INSTALL_MS`, equal to the computer's own "nobody is here" half
  hour, `AWAKE_FOR_MS`). Used is six signs, each a way somebody can be
  playing: a phone app's note (phone.seen), a phone's browser on the
  Wi-Fi, the window touched (desktop/preload.js says so, at most every ten
  seconds), the unit changing a preset, scene, setting or the tuner (the
  device server's /events, `unitUse`; never its meters or tempo), another
  program on the Pi using the device server (Axiom: `otherLocalClients`,
  from /proc/net/tcp, the app's own sockets left out), and the computer
  waking from sleep. It is decided only at the end of a look, once a
  minute, and only when that look could read every sign; never when the
  update turns ready.
- *It waits a day after a release comes out* (`RELEASE_SETTLE_MS`, from
  GitHub's published time, `releaseSettled` in updates.mjs), so a bad one
  can be pulled first. EXCEPT A COMPUTER SIGNED IN TO HIS OWN ACCOUNT
  (`OWNER_ACCOUNTS` in updates.mjs, held equal to shared/admin.mjs ADMINS):
  his Pis take a release after the half hour alone, a day before anybody
  else's, so they are the first to meet a bad one. Nothing on any screen
  says so (the window and the phone's entry say the day, which is the rule
  for everybody else).
- *And a release pulled after the download never goes in by itself.* Once
  a download is held, the six-hourly look never asks GitHub again that run,
  so a Pi left on had it long before anybody could pull it. Before ANY
  install nobody pressed for (the idle route, the power-on route, a phone's
  Update now) the app asks GitHub about the HELD version's own release, by
  its tag (`releaseTagUrl`, the same repository as the look, through
  `askGitHub`, never the update library), never whether it is still the
  newest: several computer releases come out a day, and a Pi holding the
  one before the newest must still put it in and then take the newer one.
  There, not a draft, not a pre-release: on as before. A pre-release, a
  draft or gone (404): PULLED, remembered for the run, said once in the
  log; no route puts it in, a phone's request is refused `pulled`, the
  phones are not offered it (`canNow` false) and the menu and window word
  it as one that goes in at a quit. No answer (offline, GitHub erroring,
  rate-limited): the idle route waits for a later look, the power-on route
  goes on (GitHub's own API erroring or rate-limited while the download
  itself worked; NOT a Pi with no internet at all, which these notes said
  until 9 December 2026: with no internet the look for updates fails,
  nothing turns ready in that run and no route is asked, so that Pi takes
  its update at the first power-on that has internet), a phone's request
  goes on (a person asked). Asked only when an install would otherwise go, and at
  most once in ten minutes whatever the answer (`HELD_LOOK_MS`: GitHub
  allows 60 unsigned asks an hour per address). The answer has 15 seconds
  (`HELD_ASK_TIMEOUT_MS`) for its header AND its body together: a 200
  whose body never comes, a body that is not JSON, or a throw is no
  answer, and the ask is cleared (`heldAsking`) and the install's wait let
  go (`heldWaiting`) whatever happens inside it. And somebody can arrive
  while GitHub is asked, so once the answer is back the verdict is made
  again from scratch on everything read fresh (`unattendedVerdict`, the
  same call before the ask and after it), and the install goes only if it
  still says install BY THE SAME ROUTE; otherwise it says why it waits, as
  on any look. A phone's Update now has its busy check (`askBusy`) made
  again after the answer, and is refused `screen` or `busy` if somebody
  arrived. A Mac or PC whose answer comes after its three minutes does not
  install at that login. Restart to update or Quit at the computer is a
  person's choice and still puts it in.
- *Which computers.* Only the Linux AppImage, and then ANY Raspberry Pi by
  its board's name (/proc/device-tree/model), window or not, a Pi 400 or
  500 at a desk included (it puts its own in once nobody has touched the
  Fractal Remote window, the unit and the rest for half an hour, even
  while somebody works in another program on it); and any other Linux
  box running the AppImage that was started with no window (start at
  login passes --hidden, on x64 or ARM) and whose window nobody has opened
  this run. Never a Mac or a Windows PC, never the .deb (it asks for a
  password), never a Linux box whose window has been opened that run
  unless it is a Pi.
- *The power-on rule on Linux stays, with three watched minutes first*
  (`POWER_ON_QUIET_MS`, in the first six, `POWER_ON_WINDOW_MS`), never once
  anybody has used the box that run, and on a box started hidden only while
  its window has not been opened (a Pi, `pedalboardBox`, is a power-on box
  window or not: its window is its touch screen). It does not wait a day:
  a Pi somebody switches on takes a waiting update after the three
  minutes (design decision D5), after the pulled check above. EXCEPT THE
  COPY AN INSTALL NOBODY PRESSED FOR RESTARTED (`restartedByItself`: the
  marker the install leaves says `byItself`, and only a copy the updater
  started reads it): on a box that puts in its own, that copy takes a
  newer release by the power-on route only once it has had its day, or on
  the owner's own; otherwise it waits for the idle route like any Pi left
  on (an independent read: it was a fresh power-on box, and could take a
  release minutes old whose Linux build had not been tried on CI yet).
- *A Mac and a Windows PC are as they were before 1.92.0* (`startupInstall`):
  started hidden, a waiting update goes in the moment it turns ready (and
  at each look for phones), in the first three minutes
  (`INSTALL_WINDOW_MS`), never once a phone has used it; no complete look,
  no unit stream. One thing added: a window opened that run is somebody
  there, so it waits for a quit. (An independent read found the first cut
  restarting a Mac started at login four to six minutes in, under somebody
  who had just opened its window.) The pulled check above runs before it
  too. The unit's /events stream is opened only on Linux, on a box that may
  put one in by itself (`watchesUnit`); on a Pi with no phone it keeps the
  device server reading the unit (its scene and meter watch) for as long
  as the app runs, where nothing did before.
- *Guards.* `installNow` runs once however many ask (the button, the box,
  a phone), and one that threw before the install can be asked again. An
  install that does not take is not tried again in that run or the next
  (the marker reads stuck). The 20-second safety restart starts the
  AppImage's new file when the swap took the old one away (`relaunchPath`).
  And desktop.yml's Linux job has "A Linux build that does not start is
  held back": when a publishing run's Linux build fails, the release is
  marked a pre-release, and the run is red. A computer that has not
  downloaded it never finds it; one that has finds it pulled at the check
  above. So no computer that gets an answer from GitHub puts a pre-release
  in by itself; one that gets none (a GitHub error or a rate limit, with
  the download itself still working) still does at power-on or a phone's word,
  and any computer at a quit or Restart to update.
- *The words.* The Pi's menu says "Update … goes in when nobody is using
  it"; its window says "Version … is ready. Restart to update, or leave
  it: it goes in by itself once it has been out for a day and nobody has
  used this computer for half an hour."; the phone's Updating the computer
  app page has an entry keyed to that menu line, "It goes in by itself once
  it has been out for a day and nobody has used the computer for half an
  hour. To put it in now, tap Restart to update on its screen.";
  public/raspberry-pi.html has an Updates paragraph, which also says a Pi
  switched on with an update waiting puts it in after a few minutes with
  nobody using it (D5: power-on does not wait the day). The window's
  sentence and the phone's entry describe a computer that is left on and
  say the day; they are left as they are, and so is the What's new line.
  No sentence anywhere says the sound keeps playing or how long the
  restart takes: not seen yet.
- *THE INDEPENDENT READ (17 November 2026), and what it changed.* Three
  real faults, all fixed with a test in test/pi-update.mjs seen to fail
  with its fix taken out: a release pulled after the download still went
  in (the pulled check); the copy an unattended install restarted could
  take an unsettled release at its power-on (`restartedByItself`); a Mac or
  PC started hidden restarted itself four to six minutes after login (the
  old rule back, the window counted). And the gaps its mutants slipped
  through, each a test now: start()'s own wiring of the looks
  (`startWatching`), a look whose note, Wi-Fi or other-programs read comes
  back null, a Linux PC that is not a Pi, `published` carried to 'ready', a
  phone's request refused while a Wi-Fi browser or Axiom was seen, and
  installNow tried again after it threw. Refuted, and left: Update now
  needing a complete look, and an unreadable /proc/<pid>/fd stranding a Pi
  (a sandboxed Electron 33 renderer's can be read by the same user).
- *THE SECOND INDEPENDENT READ (17 November 2026), of the fixes above.*
  Two real faults, both in the wait the GitHub ask added between deciding
  and installing, both fixed with tests in test/pi-update.mjs seen to fail
  with the fix taken out: somebody who arrived while GitHub was asked (a
  scene changed, the screen touched, a phone seen, a Mac's window opened)
  still got the restart, and a phone's Update now still installed under a
  touch made in that time (the verdict and the busy check made again on
  the answer, by the same route); and the 15-second limit covered only the
  answer's header, so a 200 whose body never came left the ask pending for
  the rest of the run, nothing installed by itself again and a phone's
  request was never answered (header and body now under the one limit).
  And a gap in the tests: nothing held what a person sees for a pulled
  release (the menu's quit words, the open window told again, the phones
  told at once); the pulled test holds all three now. The CI step's
  sentence and this file's now say "gets an answer from GitHub", since a
  rate limit or a GitHub error is no answer, and the Pi page says a Pi
  switched on puts a waiting update in after a few quiet minutes. Refuted,
  and left as it is: a release found pulled still goes in when a person
  quits, as any held update always has, and a held download is still the
  end of that run's updating (the `held` rule in lib/updates.mjs).
- *NOT SEEN ON A PI YET:* how long from going in to the remote answering;
  whether electron-updater's AppImage swap and restart work mid-run on his
  Pis; whether the safety restart ever fires and starts the new file;
  whether touches on his small screen reach the page under Pi OS's Wayland;
  that the sound carries on; that an idle unit never sends a scene,
  changed, param or tuner event by itself (if one does, a Pi never goes
  quiet, and its log's "is ready; …" line says why it waits); that the
  device server lets main.js's own /events stream in; that /proc/<pid>/fd
  of the app's processes is readable; whether Axiom keeps a connection open
  while it is open; that GitHub's tag answer reaches a Pi and reads as
  'there' (its log says "… has been pulled from GitHub" or "GitHub could
  not be asked" if not); and that the restarted copy reads its marker
  (`byItself`). His first logs settle these.
- *HIS PIS ON 1.90.63 NEED ONE UPDATE BY HAND*, since that version has none
  of this and does not even take a waiting update at power-on with its
  window: on the Pi, Settings → About → Updates → Check for updates, wait
  for Restart to update, and tap it. Once an update is held the app does
  not fetch a newer one in the same run, so a Pi holding an older one
  installs that first and has to be done once more.
- *THE PHONE'S HALF: built 17 November 2026, OPEN TO EVERY ACCOUNT SINCE 2.0.1 (17 November 2026; his account only until then).* Under the
  computer's card on Settings → Phone & computer, a line says how the
  computer app's own update is going, as the computer says it (the
  `update` note in host.name, read with its name and version every couple
  of minutes): "Up to date", "Downloading version …", "Version … is ready.
  It goes in by itself once it has been out for a day and nobody has used
  pedalboard for half an hour." (the computer's own window's words: a Pi
  not on his account waits the day too), the quit and the password ones
  for a Mac, a PC and the .deb, and an older computer app's "v…, an older
  computer app." with How to update it (a Pi on 1.90.86 to 1.91.x is told
  to switch it off and on instead, with How to update it too, since a Pi
  on the .deb never puts it in at power-on and the phone cannot tell). On
  a Pi with one ready, Update now: a confirm ("The remote stops while …
  restarts, then comes back by itself. Don't save or send a capture until
  it's back."), then "Asking … to update…", "Updating … The remote comes
  back by itself.", and "… is on version …" or the computer's own no in
  words. ("… is on version …" gives way to the computer's own line where
  it is already saying a NEWER version is ready, so the next one is never
  hidden: with Update now where it can go in from here, and its own
  warning where it did not go in last time. A newer version still on its
  way down does not replace it.) How a tap ended (and a "not asked" note under the button) is said
  only while it still describes the computer it was written against: the
  same computer driven, the same version, the same note (hostUpdate
  `stillSo`, `runSays`). It goes for good when any of those moves, and on
  a sign-out (the switch going off here). One Update now at a time, for
  any computer: no button while one is out, and a second tap does nothing.
  Which unit (Settings, and the sheet off the unit's name) gives
  each computer's version and that line too, read only, and "Pick it to
  update it." on one not driven. The rules and every word are one file,
  mobile/src/lib/hostUpdate.js (pure, so test/host-update.mjs runs it
  whole and hands the computer's own `updateNote` and `updateAsk` what it
  builds); the wiring is lib/hostUpdateHere.js and the card
  components/HostUpdate.js.
  - *The switch* is `COMPUTER_UPDATE_FOR_EVERYONE` in features.js, true since 2.0.1 (false until 17 November 2026)
    (lib/hostUpdateHere `useComputerUpdate`, his kept sign-in). Every other
    account sees the card as it was and nothing is written for it; its log
    gets no new line either. It opens when he says so, with its What's new
    line then and the restart time he measured.
  - *The request* is what the computer as built reads, and nothing more:
    `{ host, version, account, at }` in host.update, through the relay, to
    the computer driven. Written at most twice a tap: once, and once more
    at 30 seconds if neither has been answered and the update is still
    offered (a computer that had only just started learns the first
    without acting on it). Never while two computers answer to the driven
    one's name (a write reaches both), never while this device has a write
    to the computer out or finished in the last ten seconds (relay.js
    `sendingHere`: a save, a capture, a chain change; the phone's own note
    is not counted), and never for an account the switch is off for, asked
    again at each write. The second write goes only between 30 and 60
    seconds after the tap (`RETRY_UNTIL_MS`): a look the device held back
    (the app in the background) never writes long after it, under a
    request nobody is waiting on. The phone gives up after three minutes:
    "… didn't update. It stays on version …".
  - *Only the computer asked is read.* The relay reads whichever computer
    is driven now (another picked, or the relay's own fallback while a Pi
    restarts), so a read under another name is no read. A run whose last
    read was another computer's ends 'left': the log says whether it
    updated is not known, and no card says anything about either.
  - *The log* ('update') says what the computer said about its update when
    it changed, each request written, the answer, and the give-up.
  - *Two limits, LEFT, neither fixed.* The ready line ("Version … is
    ready. It goes in by itself once it has been out for a day and nobody
    has used … for half an hour.") is the computer window's own sentence,
    held to it by a test, and is true of a customer's computer. A computer
    signed in to his own account skips the day's wait (desktop/lib/updates.mjs
    `OWNER_ACCOUNTS`, autostart's `ownerBox`) and no screen says so, so
    while only his account sees the line it names a wait his own Pis do not
    make. The give-up line ("… didn't update. It stays on version …. It
    tries again by itself once nobody has used it for half an hour.") leaves
    the day out, the other way round. Look at both again before
    `COMPUTER_UPDATE_FOR_EVERYONE` is turned on. And the second request
    goes only between 30 and 60 seconds after the tap (`RETRY_AFTER_MS`,
    `RETRY_UNTIL_MS`). A Pi that had only just started needs it (its first
    look learns a request without acting on it), so two failed reads in a
    row inside that half minute lose it: the card says the Pi did not
    update, and a second tap works. An independent check judged it too
    unlikely to change: it takes a Pi in the first minute of its app and
    two reads lost back to back in the same half minute.
  - *NOT SEEN ON A PI YET:* no Update now has been pressed on a real Pi.
    Not known: how long from the tap to the remote answering again, that
    the remote does come back by itself, and whether the unit's sound
    carries on through the restart. No sentence says a time or the sound.
    Nor whether a computer signed in to an account other than the phone's
    answers at all (it ignores such a request, so the phone gives up after
    three minutes with no reason given).

**Why a Raspberry Pi's update is waiting is said on the phone, and Update anyway puts it in (2.7.10, 9 December 2026), for every account. NOT SEEN ON A PI, AND WHY HIS PIS DO NOT KEEP UP IS NOT PROVEN.**

> "Yeah, the apps aren't updating for Raspberry Pi like they're supposed to either" (Justin, 9 December 2026)

- *What was known.* His Pi 3 said computer app 2.5.5 that day with 2.7.x out, and on 28 November his Pi 5 was on 2.5.0 with 2.5.5 "ready". They HAVE moved (2.3.7 in November), by what route nobody knows. The rules a ready update waits on (the section above) wrote their reason in the Pi's own log, which nobody at a phone can read, so nothing could say WHICH rule held a Pi.
- *THE READING THAT FITS BEST, NOT PROVEN.* A Pi that is switched on to play and switched off after never gets its chance. At power-on a waiting update goes in only after three watched minutes with nobody there, and a phone that connects in those minutes ends that route for the run (`everUsed`). After that it needs half an hour with nothing using it, and a phone with the app open and connected writes its note every two minutes. LOOKING AT THE PI FROM THE APP IS ITSELF USE: the card on Phone & computer is drawn for the computer driven, so the device reading it is connected to it. So a Pi updates itself only when it is left switched on with no app connected for half an hour, or left alone for about five minutes after it is switched on. If that is his case, the new line says so the first time he looks. Update now on the phone has been there since 2.0.1 and nobody has said it was tried on his Pis.
- *THE COMPUTER SAYS WHY* (desktop/lib/updates.mjs `updateNote`'s `waits`, `waitsNote`, `newestUse`; desktop/lib/autostart.mjs `WAITS`, `waitCode`; desktop/main.js `waitsBecause`, `waitsNow`, `usesNow`). Beside a ready update that can be put in from a phone, what the phones are told carries `{ why, sign?, what?, mins?, blind? }`: `why` is used, look, day, starting, github or changed; for used, `sign` is the newest sign of use (phone, wifi, screen, unit, program, woke, watch, start), `what` is what the unit did (scene, param, tuner, preset, grid), `mins` how long ago, floored to five; for look, `blind` is the reads that failed (note, wifi, programs, unit). Worked out afresh at every tell. The Pi's own log gets a second line, "[updates] 2.7.10 waits: the newest sign of use is the unit (param, 12 since the app started), 1 min ago." or "… the last look could not read the phone’s note."
- *SAID AT MOST ONCE IN FIVE MINUTES after the first saying for a version* (`WAITS_SAY_MS`). On a Pi in use two signs take turns (the app's note at one look, the unit at the next), so the newest sign is another one at every look; a first cut told the phones and wrote a line every minute for as long as somebody played (an independent read found it). The regular tell, every five minutes, carries the newest in between.
- *THE PHONE SHOWS IT* (mobile/src/lib/hostUpdate.js `waitsOf`, `waitsWords`; components/HostUpdate.js): one more line under the ready line, each starting "Not in yet:". "… the app, or the website signed in to your account, was connected to pedalboard in the last few minutes. It needs half an hour with nothing connected to it, this app included." (the note is written by the website in its remote role too, on any device, a laptop's browser included). "… a setting changed on the unit …", "… another program on pedalboard was using it …, such as a web page left open there.", "… the screen on pedalboard was touched …", "… pedalboard can't tell whether anybody is using it right now (it couldn't read …), so it waits.", "… was just switched on. It goes in after a few minutes with nothing using it." The day's wait is said only for his own computer (a customer's ready line already says the day). The phone's log says "[update] pedalboard says its update: ready 2.7.10, goes in: idle, Update now offered, waits: used (phone, 0 min ago or a little more)", at once when the note itself changes and at most every ten minutes for a reason that only changed its sign (`logNote`, `WAITS_LOG_MS`).
- *UPDATE ANYWAY.* A plain Update now is refused while the computer sees somebody at it: its window touched in the last two minutes ('screen'), or the unit changing something, another program on it, or a browser on the Wi-Fi ('busy'). Never for the app's own note: the device asking writes that itself. After such a refusal, and only then, the card's line ends "Or tap Update anyway." and draws that button under Update now; its own question says somebody may be playing through the computer. The request then carries `force: true`, and the computer goes past busy and screen and nothing else (desktop `updateAsk`; lookAtAsk skips its second busy check for it and logs "a phone asked, and said to go ahead though somebody may be using this computer"). NEVER PAST: a release found pulled, an install that did not take, another account's request, this computer not knowing its account, a version that is not the one held, a computer that cannot put its own update in.
- *OFFERED ON THE COMPUTER'S OWN WORD, NEVER ITS VERSION NUMBER.* The computer's note says `anyway: true` beside `canNow` (updateNote), and the phone offers Update anyway only on that (`anywayAfter`). A first cut went by a number written on the phone ('2.7.10'); several changes are merged a day by more than one session, each taking the next number, so that number could have named a computer release without the word, which would ignore it, answer busy again and be offered the same button again (an independent read). An older computer app says nothing and is never offered it, whatever its number. And not where two computers answer to the name: the card draws no button there, so the line names none (`twice`).
- *HOLES CLOSED, each real and none proven to be his.* (1) One of Electron's helper processes that ended between the list and the read (ENOENT or ESRCH) made the whole look for other programs unreadable, so that look could not install; a helper that has gone now holds nothing, and the app itself and its device server are still never "gone" (awake.mjs `ownSocketInodes`, `helpers`). (2) A connection counted as another program using the device server by its PORT alone, so a browser on the Pi with another computer's page open on the same port number was "use" at every look; now only where the far end is this machine (`otherLocalClients`). (3) The account the computer is signed in to went to nothing whenever the device server answered "nobody" for a moment (the network down), and until the next answer his Pi waited a day like anybody's and a phone's request met silence; it is kept now, and let go of only on a sign-out that is believed (main.js `accountAfter`, armAnswered's `unseen`). (4) A release whose look for updates gave no publish time waited "a day" for the rest of the run on a customer's Pi; the time is read off the release's own page at the pulled check (`publishedByTag`). (5) A request from another account, or with the computer not knowing its account, met silence and the phone gave up after three minutes with no reason; it is answered now ('other-account', 'no-account'), and the phone has words for both.
- *WHO IS SIGNED IN IS ASKED AFRESH FOR A REQUEST* (main.js `signedInNow`, in `lookAtAsk`). Nothing arms again when somebody signs out in the computer's window and signs in as another account, so the app held the old account for the rest of the run: the new account's phone would have been told "signed in to another account", and a request naming the old one obeyed. A request that would be put in, or refused for its account, has the device server asked once (GET /cloud/status, five seconds at most, `WHO_ASK_MS`); an account it names is kept, "nobody" is that request's answer only, and no answer leaves what the last arm said. The request is TAKEN (its mark moved) before that wait, so a look that begins meanwhile does not act on it twice.
- *THE BUSY REFUSAL'S LOG LINE NAMES THE SIGN THAT REFUSED IT* (`busySign`, which `askBusy` is built on): "[updates] a phone asked; not now (busy: the unit (param, 3 since the app started), 1 min ago)". A first cut named the newest sign of ALL, which is very often the asking phone's own note, the one sign that can never refuse a request.
- *CHECKED AND NOT THE CAUSE.* The unit's event stream timing out (the device server sends a heartbeat every 15 seconds); the Pi's own window writing the note (only a page in the remote role writes it, and never a hidden one); the helpers' /proc/<pid>/fd being unreadable under Chromium's sandbox (run here with a real sandboxed Chromium as a plain user: every helper's was readable); requests through the relay counting as local connections (they are injected, not sockets).
- *READ FIRST.* In his phone's log, the "[update] … says its update: …, waits: …" lines: they say which sign holds each Pi. In the Pi's own log, "[updates] X waits: …" and "[updates] a phone asked; not now (…)". If the line names the unit with a count that climbs while nobody plays, the unit or the engine is sending changes by itself, and that is the next thing to find.
- *HIS PIS NEED THIS RELEASE PUT IN BY HAND ONCE* (Restart to update on each Pi's own screen once it has downloaded, or Update now from the phone): the versions they are on say none of this. From then on the line is under each Pi's card on Settings → Phone & computer.
- *What two independent reads found before it went out* (the first by four readers before their allowance ran out, its findings checked by hand; the second on the fixes): every point above marked "an independent read", and test gaps closed (a process named in both lists, ESRCH, the Wi-Fi and rejoin signs, the phone's own cleaning of the minutes, the sweep of every sentence, which had not looked at the new ones and now reads every answer, every reason and the question's words). Each fix has a test seen to fail without it (forty-odd deliberate breaks, in the session's scratchpad).
- *LEFT.* A Pi in use still tells the phones about once in five minutes that its reason changed. The minutes on the phone are the computer's at its last tell, so up to about seven minutes old. `accountId` can still be the old account's after a sign-out in the window for everything but a request (whether the Pi skips the day). And NOT BUILT, asked of him: putting a waiting update in the moment a Pi is switched on, whoever connects, which is the one change that would make a Pi that is only on while he plays keep up by itself; the cost is the remote dropping for about half a minute in the first minute after switch-on on days with an update.
- *AND A THIRD READ ASKED WHY A PI NEVER GOES QUIET, and found two real causes, both fixed here.* (1) AN AM4'S ENGINE SAID "SCENE" AND "CHANGED" BY ITSELF: its edit watch took a structure read with no answer for scene 0 and an empty chain, and a channel read with no answer for a changed channel, and each such event is "somebody using the unit", so the Pi's half hour started again with nobody touching anything (reproduced on ForgeFX fd7577e; fixed in 856d3e4, pinned here: a missed read changes nothing). (2) A TUNER LEFT OPEN: the engine's tuner has no lease on a gen-3 unit, so a phone that opened it and was swiped away leaves a reading every 55 to 100 ms for as long as the app runs; every reading was use, so that Pi never updated and a phone's Update now was refused busy for good (both his Pis were found with one running on 25 November). Now an unbroken run of tuner readings counts as use for ten minutes and no longer (desktop/lib/awake.mjs `tunerUse`, `TUNER_USE_MS`, a gap of five seconds ends a run; said once in the Pi's log). NOT DONE: a lease on the engine's gen-3 tuner, which is the real cure (it still polls the unit). And the log's own sentence was untrue where nobody had used the Pi at all that run ("somebody used it in the last half hour"): it says "nobody has used it, but it has not been watched for half an hour yet" there (`WAITS.watching`; the phones are told 'used' with the sign, as before).
- *WHAT THE RULES THEMSELVES MEAN FOR HOW A PI IS USED, not faults:* a Pi switched on, played through with the app connected from the first minutes, and switched off NEVER puts an update in by itself (the power-on route wants three quiet minutes before anybody connects; the idle route wants half an hour with nothing connected), and a newer release coming out meanwhile throws the older download away. A Pi left on with the app open on Play is never idle (the app's note every two minutes). Those players have Update anyway now, and Restart to update on the Pi's screen.
- COMPUTER_NEEDED did not move. The change is inside the computer app (desktop/), so it made a computer release.

**The red "Update the computer app" line means the phone needs it.**

> "The red line only shows when the phone really needs something the
> computer doesn't have yet."

It is measured against `COMPUTER_NEEDED` in shared/versions.mjs, never the
phone's own number. Raise it only in the change that gives a phone feature
something it cannot work without on the computer (a route, an answer, a
behaviour), to the version of the computer release that carries that
thing. Something the phone merely does better with (the AM4 tuner opening
on the unit) does not raise it. Raised above the newest computer release,
the next merge makes one even with nothing changed inside, so no computer
is told to update to a version that does not exist. A test holds it to
three numbers and to no higher than the app's own version; the comment
over it says what each version brought.

**CI runs Node 24, and the Mac app does not — yet.** The runners moved off
Node 20 in 7.334.0. What did NOT move is the Node the packaged Mac app runs
the device server on: that one comes from Electron (`desktop/main.js` spawns
`process.execPath` with `ELECTRON_RUN_AS_NODE`), so it is whatever the
pinned Electron bundles. Electron 33 carries Node 20.18; Node 24 first
appears in Electron 40.

The watching brief that used to live here is discharged. Both of its
triggers had fired — GitHub forces the build actions onto Node 24 now, and
eas-cli 24.6.0 refuses to install on Node 20 at all, which is why
`mobile.yml`'s build job went to 22 ahead of everything else.

The fear it was written around turned out to be smaller than it read. The
two compiled addons are `serialport` (`@serialport/bindings-cpp`) and
`@julusian/midi`, and BOTH declare N-API: `napi_versions` 8 and 7. N-API is
ABI-stable by design — it is the whole reason those packages publish it — so
a module built for one Node loads under another, and under Electron, without
being rebuilt. Node 24 offers N-API 10 and everything below it.

And half of what the note called unprovable is already automated.
`.github/workflows/desktop.yml` has a step, "The native modules load under
Electron", that loads both addons under Electron-as-Node on every desktop
build. A move that broke them goes red there, before it reaches his machine.
What that step still cannot answer is whether the app FINDS the FM3 — that
needs the unit plugged in, and that is the one part to ask him about.

So an Electron bump is an ordinary change with one hardware check at the end,
not a change to be avoided. Nothing forces it today: nothing is broken on
Electron 33.

**A test that a Node version can hide.** Two `test(...)` calls once sat
inside another test's body, so they registered while the queue was draining
rather than while the file was read — which put one of them past the point
`settle()` counts the score. The tally printed "808 passed" on a run whose
809th test had FAILED, and the count moved with the runtime (809 on Node 22,
808 on Node 20 and 24). `settle()` now re-awaits until the chain stops
growing, and a structural check fails on any `test(` registered inside
another test's callback. If the count ever disagrees with itself across two
Node versions again, that is the shape of the bug to look for.

**A row of buttons that wraps can put the dangerous one where the safe one
was.** Edit's title came out one letter to a line on a 375-point window
with Confirm changes showing (15 November 2026), and the first fix let the
four buttons wrap. An independent read found what that did: a wrapped row
fills from the left, so on a small phone "Confirm changes" took the top
right corner, where Done had been the moment before, and a thumb going for
Done would have written over the preset. The second fix wrapped them
upwards, so Done kept the corner, and a second read found the same thing
by another road: at a larger system text size the wrapped block, centred
in its row, brought Confirm changes up under Done's old place. THE LESSON
IS THE THIRD FIX: it is not left to arithmetic. Done is not in the group
that wraps at all (Edit.js `HEAD_SIDE` holds that group, and then Done, in
a row that does not wrap), so no width, text size or state can stand
anything else where Done is. The other two rules, in
mobile/src/lib/editHead.js: while a save is asked about or going, on a row
measured and found narrow, the magnifier and More step aside
(`headTucked`), so Confirm changes grows leftwards from where Save stood;
and the title's side never has less than 72 points, which its two words
need at the standard text size (NOT at large ones: see below). Laid out in
Yoga itself (the engine React Native uses) at sixteen widths, nine text
sizes and seven title heights, every move a save makes left only Done, or
nothing, where Done had been. Before a button is let move, ask what the
thumb that was aimed at its old place now lands on, and prefer a
structure that cannot get it wrong to a number that usually gets it
right. And a share of a shared flex shrink is a point or two: enough to
wrap a button on a phone where everything fitted, which is why the
title's side is `flex: 1` with a floor and not a shrink factor.

What the third read found that is NOT mended, because every mend of it
is a trade and none is unsafe: a row cannot hold the title, Confirm
changes and Done at a large system text size (a 375-point iPhone from
about the second size up from standard), or on a 320-point window at any.
Then the button's label is cut short ("Confirm chan…", the warning line
under the head still whole) and the title keeps its 72 points, which
"(Beta)" no longer fits from about one and a half times the text size.
`HEAD_ROOM` does not look at the text size either, so on an iPad at
those sizes the magnifier and More stay and the group wraps. And while a
save is asked about the magnifier and More are away for as long as it is
(until it is confirmed, or the warning is put down): a search box that
was open stays open with nothing to close it but picking a result. The
real answer at large text is a head of two lines (title over buttons),
which is his to see first. The author's own model of the head gave every
button a fixed width, which is how it missed the cut label: MODEL A
BUTTON WITH A MEASURED WORD IN IT.

**The checks run the tests in two ways a run here does not.** Each failed
a pull request on 17 November 2026, with nothing wrong in the app either
time:

- *A second time with every patch in docs/pending put in* (web.yml, "The
  tests again, with every patch waiting for a build in", which sets
  `PENDING_APPLIED=1`). A test that puts a waiting patch in for itself has
  to allow for it being in already (test/line-up.mjs took it back out
  then, until the patch it read went into main on release day for 2.0.0),
  and a test that reads a file a patch changes has to hold both
  ways. To run it that way before pushing: make a copy of the working
  tree, apply each patch named in docs/pending/README.md the way that step
  does, and run `PENDING_APPLIED=1 npm test`.
- *On Windows* (desktop.yml's windows job runs the whole suite), where
  node:path joins with backslashes. The stood-in disk the computer app's
  tests use is keyed the Linux way, so a test that reads a file off it by
  a '/'-joined path hands the app Linux path rules (test/pi-update.mjs
  `LINUX_PATHS`). To see it here, hand the stood-in app
  `require('node:path').win32` in test/run.mjs loadDesktopMain's `stand`
  and run the file. And a test that walks the real disk and names a file
  by cutting its path at '/mobile/' gets the whole Windows path back, so
  its list never matches (that failed a third pull request the same day,
  test/mobile.mjs, the Output levels' switch): turn the backslashes first,
  `full.replaceAll('\\', '/').split('/mobile/')[1]`, as test/glass.mjs and
  the rest do.

**`test/structure.mjs` reads App.jsx as text, not as code.** It finds screens
by searching for the literal conditional that opens them and takes the first
hit — so writing that same conditional higher up the file, *including inside
a comment*, hands the test the wrong block. Both of those have happened. Give
the condition a name instead.

**On the phone, a touch handler made once keeps the render it was made
in.** The volume pop-up is drawn by the top bar when the app opens, before
any chain is read, and its slider's handler (`useRef(PanResponder.create(…))
.current`) is that first render's for the life of the screen. Whatever it
calls at the end of a drag read the Output block from that render: nothing.
So a drag moved the level and then said "No output level to move yet — the
chain is still loading", with 0.0 dB on screen, and the value the thumb
came off on was never confirmed (16 November 2026; the writer had been
fixed for the same thing and the landing had not). Anything such a handler
reaches reads what it needs from a ref (`live.current`), never from the
render. Reading the file as text could not see it: every line was right,
and what was wrong was which render's line ran. test/volume-drag.mjs runs
the real pop-up over several renders with stand-in hooks, and its last
check puts the fault back to prove the bench catches it. Reach for that
shape whenever a phone component's fault is about WHEN something was made.

And a ref that every draw writes again is not a safe place for what a
thumb sets. The first fix put the dragged level on that same ref, which an
effect rewrites after every draw from what was drawn; the draw a touch-move
asks for leaves its effect for later, and the next move can run first. So
the draw of +10 could put +10 back over the +15 the thumb had moved to, and
a thumb that came off then had +10 confirmed on a unit at +15 (found by the
review, in the React Native renderer's own code, the same day). The level
has its own ref now (`level`, set only by `show`), and the bench has
`render` (draw, effects left waiting) and `flush` beside `draw`, because a
bench that runs every effect at once cannot see this at all.

Two more were in the pop-up before any of this, found on the lines the fix
touched (the second review, the same day), and both are closed:

- A press of − or + waits 350 ms to be confirmed, and the read of the level
  at each open is held back while one waits, so a quick close and open does
  not show an older level over the press. It was held back for ANY press:
  a press, then a preset whose Output is another block inside that second,
  and the new block's level was never shown. The slider read "—", and the
  next + stepped from the bottom of the range: −79 dB, the sound all but
  gone. The wait says which block it is for now (`settle.current.eid`), a
  block that goes takes its waiting press with it, and no press or drag is
  ever counted from a level that is not known.
- **The level is the preset's, not the block's.** The Output block is the
  same id in every preset of an FM3, FM9 or Axe-Fx III, and on all three,
  so the id never said the level under the slider was another preset's: a
  footswitch to the next preset left the last one's level on the slider,
  and a press still waiting was confirmed on the new preset, with Save
  lit. The pop-up keys the level to the unit and the preset number as well
  (`ofSounding`), drops it and reads it again when either changes, and
  counts each change (`settle.current.turn`) so that nothing still going
  out lands on a level that has gone, a block that went and came back
  under the same id included. What it cannot do: the app hears of a
  footswitch a moment after the unit has stepped, and a press confirmed
  inside that moment has already gone to the new preset.
- **Save is told as the level is sent**, not only once it is confirmed.
  The key changes for a preset change that did not happen too: the
  watch's Next puts the new number up at once and a unit that refuses it
  puts the old one back, and a unit that stops answering for a moment
  has no number. The level is dropped and read again each time, and a
  press's wait goes with it; told only at the confirm, Save never heard
  of a level the unit was left holding (the fourth read of that day).
- A drag's landing was not marked as landing at all, so a quick close and
  open while it was still going out showed the level the unit held when
  the open asked, and the landing then said nothing (it only speaks for
  the level on screen). A drag lands through the same door as a burst of
  presses now (`landDrag`).

Neither has been seen on a phone; both were run on the bench, which has a
slow wire for the second (`unit.slow`).

**Never write "this phone" into a sentence the app shows.**

> "The app pretty much always uses the word phone instead of device. This
> app will work on phones, iPads, tablets … a sound guy might just want to
> use another computer to be able to control things remotely."

Since 16 October 2026 the app names the device it is on:
`deviceNoun()` and its kin in shared/device-word.mjs (phone, iPad, tablet,
browser, or "phone or tablet" on the computer app). The phone app says which
device it is in mobile/src/lib/thisDevice.js, the first import in App.js, and
the website says it by its role in src/lib/link.js. So a new sentence about
the device in hand says `this ${deviceNoun()}`, and one on the computer about
the remote says "phone or tablet". A shared sentence that names it must be
read when it is shown (a getter or a function), because the website changes
role after its files load.

Left as they are on purpose: the Bluetooth note's "from an iPhone"
(where it was tried, not the device in hand), the Apple Watch words (a watch pairs only with an iPhone, and an
iPad is not offered one), the feature names "Phone remote" and the computer's
"Phone & computer" page, the paywall's "Phone Remote", log lines, and the VP4
sentences in shared/vp4-safety.mjs, which are the computer's own word for
word.

**Over Bluetooth, an answer can be the question's own bytes.** A customer's
FM3 log (13 November 2026) had "no answer to the blocks in 1500 ms" and
Play's "The unit did not answer in time." on one preset, twice, with
everything around it answered. "Which blocks?" is the status frame with
nothing in it, and a preset with no blocks answers with the same frame, so
the echo guard (bleWire, for MIDI Thru) dropped the unit's answer as the
phone's own message coming back. A question may now say what its own bytes
coming back mean (`opts.same`; only the blocks question does): taken at once
where nothing has echoed on that connection, on the second copy where
something has, and never from a unit that has answered nothing else. That
the customer's preset was empty is the reading that fits, not something the
log proves. The same log's "the unit refused the tuner page: the message
arrived damaged" was 64 12 00 after every open and close of an FM3's tuner
page, with every checksum right: it is written down as what it is now, not
as a refusal. And on an iPhone whose adapter has gone, the waiting screen
offers Look for the adapter again from the first try that misses it
(lib/bluetooth `useAdapterGone`), not after fifteen seconds.

**And a unit answers a SET with the SET itself, which is no echo
(1.90.84).** Justin's Axe-Fx III through a WIDI Uhost, 15 November 2026: a
block's channel changed and two blocks switched off from Play, and at the
third the log said "the unit is echoing what it receives: the white plug
may be in the Axe-Fx III's MIDI THRU, not OUT". His plug was in OUT. On an
FM3, FM9 or Axe-Fx III a block's on and off (0A), its channel (0B), the
scene (0C) and the tempo (14) are one message each way: sent with a value
it sets, and the unit answers in the same shape with the value it is now
on. So the answer to a SET it took is the phone's own bytes, and the echo
guard counted each as an echo. Three and the log
named a THRU plug; and ONE was enough to undo the paragraph above, since an
empty preset's answer was taken at its first copy only where nothing had
echoed on that connection: after any block switched on or off, a preset
with no blocks read as the unit not answering again.

- The first copy of such a SET to come back is the unit's answer and is
  not counted (bleWire `answersItself`, and `lastSent.copies`, which counts
  each sent message's copies whoever takes them). A second copy of the same
  message is an echo and is still counted in `echoes` (counts(), the Echo
  test), but since 1.91.4 it no longer rings the alarm or holds an empty
  preset's read: a rig wired wrong is named by the copies of its QUESTIONS,
  which a plug in THRU echoes too (the 1.91.4 bullet, below). Never a question (7F in the value's place): the echo of "which
  scene?" is what the guard exists for. Not on an AM4, whose messages are
  another shape.
- A plug that only loops, with nothing behind it, gives one copy of a SET,
  which cannot be told from the unit's answer and is not counted; its
  copies of the questions are, and they name it.
- WHAT EACH RESTS ON. On and off and the channel: seen on a unit (that
  log, three of three; only the third has a time, 46 ms). The tempo: NOT
  SEEN, and the codec's notes quote Fractal's document for the scene's
  "Returns" line only; it is in the list on the pattern of the others, and
  if a unit does not answer a tempo so, all that is lost is the count of
  one copy of a tempo set through a THRU plug. The scene's set is not in
  the list: it waits for exactly that answer and takes it itself, as it
  always has (`allowEcho`). Do not write that the document says this of
  on and off, the channel or the tempo until somebody has read it there.
- THE PRETEND UNIT IN THE TESTS TOOK THESE SETS IN SILENCE, which is
  kinder than a unit, so no test ever saw the answer. It answers a set it
  takes with the set now (`setsAnswered`, on by default): on and off and
  the channel in every wire test, the tempo only where a test says the
  unit takes the published tempo (`publishedTempo`). A set it does not
  take it still meets with silence; what a unit says then is not known.
- So "the unit is echoing what it receives" in a log from before 1.90.84,
  from an FM3, FM9 or Axe-Fx III, says nothing about the plug unless Thru
  is known to be on. From 1.90.84 until 1.91.4 it took three copies of
  anything sent but a set's first copy (a write's as much as a
  question's), and a Quick build over Bluetooth could ring it (below).
- AND QUICK BUILD'S "SELECT A CELL" (01 30) CAME BACK TOO. Report
  913f344a, 16 November 2026, his Axe-Fx III through a WIDI Master, his
  first Quick build over Bluetooth: the third select came back byte for
  byte 104 ms after it went, and the alarm rang there over a rig wired
  right. That the other two counts were the first two selects is
  inferred, not shown (a copy that lands after the next message has gone
  is not counted at all). Whether a cable (01 35) or an Undo's put of
  block 0 comes back so is NOT KNOWN: every cable in that log went after
  the alarm, which is said once a connection, and no Undo was run. With
  the count off nought, the Undo's own read of the preset it had just
  emptied would have read as the unit not answering.
- SO SINCE 1.91.4 THE ALARM AND THE EMPTY-PRESET RULE COUNT COPIES OF
  QUESTIONS ONLY (bleWire `questionEchoes`): anything the app asked of the
  unit, of any kind, its own or another unit's (askAround), never a write,
  whichever write a unit answers with itself. A unit never answers a
  question with the question itself (the one that does, "which blocks?"
  of an empty preset, says so with `opts.same`), so a copy of one is an
  echo however the rest is wired, and a plug in THRU or one that loops is
  still named by them: an FM3 or FM9 with MIDI Thru on during a build
  (Quick build asks which preset the unit is on before every step), and an
  Axe-Fx III with its plug in THRU, which never answers at all (its
  answers leave by OUT) and is named by its probes. `echoes` (counts(),
  the Echo test) still counts every copy but a set's first, as before.
- THE LOG SAYS WHICH COPIES SET IT GOING: "the first copy of a question to
  come back on this connection: …" and, after the alarm, "the copy that
  made it three: …", each with the message, which copy of it, and how many
  milliseconds after it went. Read those first when the alarm is in a log.

**The adapter kept for a unit is not always the adapter it is on today.**
Justin, 14 November 2026: "For some reason I can't get the aX3 to connect
over Bluetooth, I restarted the Bluetooth device and I turned Bluetooth on
and off on my phone, and I forced close the app and restarted it." His log
said, again and again, "nothing at all has come back from WIDI Master
Bluetooth since it connected (0 bytes)". The phone kept the WIDI Master for
the Axe-Fx III from the day before; the Axe-Fx III was on the WIDI Uhost
that day, and the WIDI Master was powered and connected to the phone, on
nothing that answered. Six minutes later he reached the WIDI Uhost and the
unit answered in 47 ms. Nothing in the wire was wrong (checked both ways
against 1.90.48, the version it last worked on: the same bytes out, and
every byte in is counted before anything looks at it). What was wrong was
what the page offered:

- **Zero bytes on a connected adapter means "is this the right adapter?"
  as much as "check the plugs".** With Bluetooth on, Use a different
  adapter was drawn only when the adapter was gone; connected and silent,
  the way to another one was Stop first. Now it is drawn there too
  (screens/Bluetooth `silentAdapter`), saying "If WIDI Master Bluetooth
  isn't on your Axe-Fx III" (the adapter first: "If your Axe-Fx III isn't
  on" read as the unit being switched off), and on an iPhone another
  adapter connected to it is offered by name, unless it is kept for
  another unit: that one is in Use a different adapter's list, marked as
  that unit's (the list is only read; never a search on Android under a
  live connection). Never for a VP4, which never answers.
- **Use a different adapter never goes straight back to the one let go
  of.** Apple's screen closed with the WIDI Master still the only one
  connected, and the phone chose it again as "the only one here". The pick
  now leaves it in the list for a tap (bleAdapters `pickAdapter`
  `letGoOf`, lib/bluetooth `letGoOf`, in memory until an adapter is chosen
  or another unit picked; a USB cable chosen does not end it) and the page
  says how to get the other one and how to keep this one after all
  (`sameAdapterWords`; the note goes when another unit is picked). One he
  connects in Apple's screen himself is still taken, and "just connected"
  there means connected now and not before the screen, whatever its ids:
  CoreMIDI keeps the ids of an adapter it already knows, so "an id that is
  new" missed the commonest case (the review of this fix found it).
- **The log says why the phone chose nothing** (`whyNotPicked`): his first
  two Connects that day ended with an adapter listed and nothing chosen,
  and nothing said why (the page was on another unit, and the adapter was
  one kept for the Axe-Fx III).
- **A throw in the wire's send step is a failed send**, said in the log,
  and no longer leaves every later request waiting for ever (bleWire
  `pump`).
- **A new connection starts as a unit being asked** (bleLink `connected`,
  from the review of the above). The rig's "missing" or "silent" outlived
  the connection it was said of, so the page redrew "isn't answering" the
  moment another adapter came up, with the adapter just left offered in
  the button's place. It is taken back to "unknown" as the connection is
  announced; and if that connection's first read fails before it says
  anything, the old word goes back (`askedOver`), because the rig's own
  watch reads a unit whole again only when one called missing or silent
  starts answering. A unit that was answering keeps its word across a
  drop, so nothing flashes mid-song.
- **The way to another adapter is on Play too**: the note under the pill
  has Use a different adapter beside Connect again (which only reconnects
  to the same adapter), opening the Bluetooth page. After each restart
  that morning he landed on Play, not on that page.
- **The few seconds after Apple's screen** (`tookAfterScreen`) never take
  an adapter kept for another unit: with "just connected" meaning
  connected now and not before, one that only came online by itself would
  otherwise be moved to this unit with no tap.

On an iPhone "connected" means CoreMIDI took the port, and "sent" that it
took the bytes: neither says a byte left the phone or reached a unit. When
a report shows 0 bytes, ask which adapter is on the unit before anything
else, then whether this adapter has ever answered this unit (below: a stuck
link looks exactly like swapped plugs).

**With ONE adapter, zero bytes was read as the plugs: a customer's report of
14 November 2026. Not proven, and since 16 November (below) known not to be
the only reading** (an Axe-Fx III, an iPhone on iOS 27.3, a WIDI Master, the
app at 1.90.69 on store copy 1.90.0, a first setup: one adapter listed, the
same one every time). Connected, and "nothing at all has come back (0
bytes)" through four runs and twenty minutes of Connect again, Use a
different adapter and restarts. Not even the phone's own bytes came back,
which rules out the white plug in the III's THRU (that echoes). Nothing in
the wire is new since the versions that answer on Justin's own III. THE
READING THAT FITS, NOT PROVEN: a WIDI Master is two pieces, a larger plug
with the light that powers it from MIDI OUT (so it connects to the phone
with only that one in) and a small one on a thin cable for MIDI IN, which
CME calls optional. With the small one out, or its cable not seated, the
unit never hears the phone and nothing ever comes back. What the app got
wrong, fixed in 1.90.74:

- **The hint named a cable the customer did not have.** "Check both MIDI
  plugs: the white one goes in MIDI OUT" is the C2MIDI Pro's colours. A
  WIDI Master's line names its own two plugs now (shared/bluetooth-gear
  `notAnsweringLine`, `isWidiMaster` by the adapter's name; on every unit,
  the FM3 too since 15 November 2026, when no adapter was ruled out for one
  any more), and the chain card in Settings the same
  (shared/link-chain).
- **Play said "Connected over Bluetooth, through WIDI Master Bluetooth."
  the whole time.** The note under the pill, where Connect again is, said
  nothing about the unit; what to check was on the Bluetooth page. With
  the adapter connected and the unit silent it is that page's line now
  (components/TopBar `Which`, `quiet`).

A reply was drafted for Justin to send (the two plugs, then unplug the
adapter for a few seconds, then forget it in the iPhone's Bluetooth
settings and connect again from the app). If the customer writes back that
both plugs were in, the next thing to ask for is a log after doing exactly
that, and whether Axe-Edit reaches the unit over USB at the same time.

**Zero bytes is ALSO a stuck link, and then the plugs are the wrong first
step: Justin's FM3, 16 November 2026.** His WIDI Uhost with a CME U2MIDI Pro
on the FM3's MIDI jacks, an iPhone on iOS 27.2.1: Connected, and not one
byte back from 17:07 to 17:22, through about a dozen of the app's
reconnects, a full restart of the app (new MIDI ports), three drops and
returns, and a brand-new connection made in Apple's screen. What cured it:
Forget This Device in the iPhone's Settings → Bluetooth, the Uhost
unplugged and plugged back in, paired again; the FM3 answered 42 ms after
that connection, on the same CoreMIDI ids and the same code. The plugs were
never touched. It had hit two paying customers too.

> "Most people aren't stupid and don't have them plugged in backwards ...
> your number one thing is to make sure they're plugged in correctly with
> MIDI out and MIDI in, and that's not the problem." And: "if we need to
> build something in the app to disconnect it automatically or to pull up
> the Apple thing to un-pair and re-pair, whatever we have to do, we need to
> get this fixed."

- **KNOWN.** The fault was below the app. On an iPhone the Bluetooth link is
  iOS's: Connect again and the link's own "let go and connect again" only
  unhook and hook the app's MIDI port on it (FractalBleMidiModule.swift
  connect and disconnect), never the link (on Android they do drop it, the
  7 November cure). No app can forget an iPhone's pairing or open Settings →
  Bluetooth (App Review 2.5.1). And zero bytes is what swapped plugs, a WIDI
  Master's small plug left out, and a stuck link all look like; only a plug
  in THRU brings bytes back.
- **NOT KNOWN.** Which half of his cure mattered: he forgot the pairing and
  unplugged the Uhost at once. A Uhost hung after its move from the Axe-Fx
  III fits as well as a stale pairing. Whether the 17:18 drops were him
  unplugging it, whether the MacBook still had the FM3 on USB, the Uhost's
  firmware, and whether other WIDIs, the iPad or the Mac had hold of it. So
  the 14 November customer's case may have been either.
- **WHAT THE APP DOES NOW (an update, no build).** bleLink tells the page
  (lib/bluetooth `nothingBack`) once its own first questions on a connection
  brought back not one byte, past the connection's first eight seconds
  (`NOTHING_BACK_MS`), on a connection after the round's first was made
  afresh; never for a VP4 or a USB cable; down when the unit answers on a
  connection, never on bytes that are no answer, not at a drop (the reset's
  first step), and at a new round. The Bluetooth page then draws the reset
  card (screens/Bluetooth `ResetCard`, words in shared/bluetooth-gear
  `resetSteps`), one step at a time with Still nothing: restart the adapter
  by what powers it (`restartWords`: a Uhost's USB power; a WIDI Master's or
  MD-BT01's plugs, which are its power, each back in its own jack, never
  "unplug its power"), Bluetooth off and on in Settings, Forget This Device
  and pair again (only "if it is listed there"; never where Apple's screen
  is kept shut), close the app, other gear nearby (CME's WIDI app only under
  a WIDI), the plugs, and a report whose first line says the steps done. Its
  place is kept on the phone (closing the app is a step), and the log says
  which step it was on when the unit answered: over a few cases that tells
  the pairing from the adapter. Play's note leads with "Nothing is coming
  back from WIDI Uhost, so the app can't hear the FM3." and Fix it step by
  step. Troubleshooting has the same resets in the same words before the
  plugs. Connect again's line on an iPhone says it asks the unit again over
  the same link.
- **WHAT AN INDEPENDENT READ FOUND, FIXED BEFORE IT WENT OUT (16 November
  2026, 23 findings, each with a test seen to fail without its fix).** THE
  CARD VANISHED ON THE RESETS THAT WORK: on an iPhone the same adapter comes
  back from a restart or a fresh pairing under new CoreMIDI ids, the link
  took that for a new round and dropped nothingBack, and the page fell back
  to the plugs advice this card replaces; "answering again" was never said.
  Now lib/bluetooth decides ONCE, in chooseAdapter, whether an adapter is
  the same one back (an iPhone, the same name, its old id no longer
  connected, not kept for another unit), and bleLink asks it
  (`adapterCameBack`) and keeps nothingBack up; the answered record and the
  card's place carry WHEREVER it is chosen again (Reconnect through Apple's
  screen, Stop then Connect: forgetAdapter remembers what it forgot). A
  footswitch connected as the adapter never gets nothingBack or Fix it step
  by step. "The FM3 is answering again." lives 8 s (`RESET_BACK_MS`, a
  timer in lib, whichever screen is up). A place saved on Close the app
  comes back on the next step. The words never claim an adapter "hasn't
  answered before" (nothing is seeded, so that was false for every
  customer): "First time with the WIDI Uhost on your FM3? Check its plugs
  first."
  A SECOND READ, OF THOSE FIXES, found six more, fixed the same way: a
  place left on Close the app and never finished logged "the app was opened
  again" at every launch for good (a place past `RESET_KEEP_MS` now goes
  from the phone, and the step after Close the app is saved, not only
  held); a Connect tapped on the page before the card came up still sent
  the page to Play the moment a reset worked, so "answering again" was
  never seen (the card disarms that jump; a Connect after it arms it
  again); and four tests that did not yet hold what they named (the card
  with no Reconnect yet, the moved place written to the phone, `forgot`
  being one unit's and gone at the next choice, and the same name in other
  capitals). A THIRD READ, of those, found the disarm undone on Android by
  the page's own Turn on Bluetooth, drawn over the card on its Turn
  Bluetooth off and on step: it armed the jump again, so the page still
  left for Play the moment that step worked. It does not arm while the card
  is up now. THE LESSON AGAIN: the fixes were read, and that read found
  the next faults.
- **THE PLUGS BY WHAT IS KNOWN, never dropped on bytes alone.** lib/bluetooth
  keeps, per unit and adapter, the day the adapter last answered that unit
  (`adapterHeard`, under its own key `fractal.bluetooth.heard`: keptAdapter
  keeps four fields and drops anything more), and notes an adapter taken
  from another unit's keeping as just moved until it answers there. The
  card puts the plugs last only where this adapter has answered this unit;
  first, inside the restart, where it never has (every customer today:
  nothing is seeded); and one plug line beside the restart where it was just
  moved, its cables plugged in again. Troubleshooting cannot know, so it
  says "First time with this adapter on your FM3, or just moved it here?
  Check its plugs first" at the top.
- **ANOTHER UNIT'S ADAPTER IS OFFERED, NEVER TAKEN.** At a Connect for a unit
  with no adapter of its own, with another unit's the only one here, the
  page offers "Use WIDI Uhost for your FM3? It was your Axe-Fx III's." under
  Connect (lib/bluetooth `offer`, `takeOffered`), one tap that moves it. The
  7 November rule stands (bleAdapters pickAdapter): it cost him ninety
  seconds and three trips through Apple's screen that day, but taking it
  silently is how the AM4's WIDI Jack once went to the FM3.

**The phone and the browser share one relay allowlist.** `shared/relay-rules.mjs`
is the source; `mobile/src/lib/relay-rules.js` is generated from it by
`npm run sync:rules` and a test fails if it is stale. Never hand-edit the
generated copy.

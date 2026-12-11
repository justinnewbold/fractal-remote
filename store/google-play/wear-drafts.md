# Google Play texts for the Wear OS watch app: drafts, not live

Drafted 11 December 2026 for the watch app that goes out with 3.0
(docs/wear/README.md). Nothing here is on Google Play. The listing's own
words are store/google-play/en-US, which play-text sends only with Write it,
and only when Justin has asked for that change on Google Play. This file is
not a language folder, so play-text never reads it.

Each block below is what would be pasted, word for word. test/wear-docs.mjs
holds them: Wear OS named and never Google’s old name for it, the Description still
within Google's 4000 characters with the line in it, and the watch's pages
named as the watch names them.

### Description: one line for WHAT IT DOES

The last line of the WHAT IT DOES list in en-US/full_description.txt. Only
once the watch itself is live on Google Play (before that, nobody can
install it), and only when he asks for the Description to change. This is
the only Description line for the watch; docs/app-store.md points here.

```
• On a Wear OS watch paired with your Android phone: scenes, pedals, presets, tempo and the tuner on your wrist
```

### App access: a paragraph for the review

Play Console → App content → App access → the instruction with the review
login → Any other information, after what is there. Pasted with the phone's
own 3.0 (it is true before the watch is opted in as well as after), or at
the latest when the watch is opted in to Google's Wear OS review. It holds
only for a 3.0 build made with the watch switched on for every account
(`WEAR_WATCH_FOR_EVERYONE`, which goes to true before the build is started:
docs/wear/README.md, step 11): with the switch off in the build, the
reviewer's phone sends the watch nothing. This is the only App access
paragraph for the watch; docs/app-store.md points here.

```
Wear OS watch, new in 3.0: the watch app works through the phone app and has no sign-in of its own. Pair the watch with an Android phone that has Fractal Remote 3.0. On the phone, sign in with this account, or use the demo (Get started, Got it, Start free demo, pick any unit, Play with ..., then Let’s go), open Play and keep it open. Then open Fractal Remote on the watch and swipe up or down between Scenes, Pedals, Presets, Tempo and Tuner. A scene or a pedal tapped on the watch changes on the phone's Play screen too; hold a pedal for its channels and quick edit. With the phone app closed, the watch asks for it to be opened on Play. A Wear OS watch paired with an iPhone cannot use Google's watch link, and the watch app says so.
```

### Release notes for the Wear OS track

What testers and, on release day, everyone reads with the watch release.
Within Play's 500 characters. wear.yml's send uses its own sentence when
"What testers read" is left empty; this one is for Promote release.

```
Fractal Remote is on your Wear OS watch: scenes, pedals with their channels and quick edit, presets, tempo with a wrist metronome, and the tuner. It works with Fractal Remote 3.0 or later open on the Play screen of your Android phone.
```

### Screenshots

At least one is needed before the watch can go past testing: square, the
app's screen only, no frame, no words added. wear.yml's emulator job makes
them (the wear-play-screens artifact: Scenes, Pedals, Presets, Tempo, Tuner
and Quick edit, 454 by 454). The ones he picks are kept in
store/google-play/screenshots/3.0.0/wear/, as the phone's are kept under
phone/, and added in Play Console (or by play-text once its Wear OS mode is
built), never in place of one already there.

# Getting onto the App Store

**Live on the App Store since 8 October 2026**, first as 1.86.83 (build 24),
and as 1.87.11 (build 27) since Apple approved it on 12 October 2026:
https://apps.apple.com/app/id6812916461. Everything below still applies to
every new version sent for review.

**When a new version goes live in either store**, its number goes into
`public/store-versions.json` that day, and not before (docs/expo-builds.md
says how). It is what tells a phone on an older store copy that a newer one
is in the store, and it is a change to the website, made like any other.

Everything App Store Connect asks for, answered. Copy the fields straight
across; the notes say why an answer is what it is where that matters.

**The one that gets apps like this rejected** is near the bottom, under *Review
notes*. Read that one even if you skip the rest.

**The version in the store and the next one are kept apart.** The store has
had 1.87.11 since 12 October 2026, and everything down to *Review notes* (the
listing, the privacy answers and the rest) is for it. The texts it was
reviewed with are near the bottom, under *1.87.11, the version in the store
now*, and the next version's notes start from those. The *Review notes* block
is the 1.86.83 one Apple approved on 8 October, and the 1.87.1 texts are at
the very end. Both are kept for the record and are not for pasting.

**The next two versions are written already.** 1.88.3's notes (TestFlight
build 29, Bluetooth still the developer's alone) are in the 1.87.11 section,
under *Notes for App Review, 1.88.3*, and go to Apple first. 1.89.0, the
version that opens Bluetooth (beta) to customers on both phones, has a
section of its own near the end, *1.89.0: Bluetooth (beta) for customers*,
with every text it needs and the steps for the day it is sent. None of
1.89.0's texts is pasted before that day. And 1.90.0, the version that opens
Edit over Bluetooth to customers on the AM4, FM3, FM9 and Axe-Fx III, has
its own after it, *1.90.0: Editing over Bluetooth for customers*, written
the same way.

---

## The listing

| Field | Limit | Value |
|---|---|---|
| **Name** | 30 | `Fractal Remote` |
| **Subtitle** | 30 | `Independent · needs a computer` |
| **Category** | — | Primary: **Music**. Secondary: **Utilities** |
| **Price** | — | **Free** (USD 0.00). The $9.99 unlock is an in-app purchase, set up separately under In-App Purchases |

**Say how it connects before anything else.** "I think we need to make it
more clear that this app requires a computer connected to the fractal to work…
It's a lot of reading to get to that point." So the promotional text, the
description and the Play summary all opened on REQUIRES A COMPUTER (in
capitals everywhere but the Play summary, which Google asks not to shout), and
the demo paragraph says the demo is the one part that needs nothing.

**Not "requires a computer" any more** (30 October 2026, with 1.89.3 live in
both stores): "It doesn't require a computer anymore if people are using
Bluetooth instead. So we can drop that now." So what opens the listing is the
two ways, the computer first: the promotional text and the Play summary now,
since both change any time, and the Description and the subtitle with the
next version, since Apple changes those only with one. The App Store's live
Description is Justin's own edit of the 1.89.0 block: it opens "REQUIRES A
COMPUTER, RASPBERRY PI, OR BLUETOOTH ADAPTER" and lists the VP4 with no
warnings. The next version's Description starts from that live one, not from
the blocks below, with the opening changed to the two ways.

**No VP4 warnings in the listing** (30 October 2026): "Don't give any
warnings about VP4 I removed all those." So the promotional text, the
Description and the custom product pages say nothing about what does not
work on a VP4. They still promise it nothing it does not do: a VP4 page says
presets and scenes, never the tuner or knobs. The app itself keeps its VP4
notes (the purchase page, Play and Edit), which are not the listing.

**Never call the computer app free.** "That could confuse people thinking the
iOS/android app is free." Call it the desktop app. A test holds every block
here to both rules.

**And say whose app it is not, near the top** (18 October 2026). Fractal
Audio's letter on Approved Vendor status asks for a clear statement that the
app "is independently developed and is not affiliated with, endorsed by, or
supported by Fractal Audio Systems, LLC", for their products to be named in
plain text only to say what the app works with, and for support to come
through Justin's own channels. Justin: "I wanna comply as much as I can. I'm
just not gonna change the app name unless Fractal pushes back on it." So:

- The **subtitle**, the one short line under the name, says it:
  `Independent · needs a computer` (30 of 30, and it still says computer).
  Apple changes the subtitle only with a new version, so it goes in with the
  next one.
- The **promotional text** carries the short form, after the two ways.
- The **Description** carries the full sentence and the trademark line as its
  second paragraph, straight after REQUIRES A COMPUTER, not at the very end
  where both stores' "more" hides it.
- The **Google Play short description** says "Not made or supported by
  Fractal Audio."
- **Never "official", "certified", "approved" or "endorsed"** about the app,
  here, on the website or in the app, and a test holds the listing to it. If
  Approved Vendor status ever comes, the letter itself says it "does not
  constitute certification or endorsement": it is forum participation, and
  no badge or line in a listing presents it as more.
- **The name stays "Fractal Remote"**, by Justin's decision, unless Fractal
  sends a formal demand. The letter does not approve it; it says naming
  Fractal's products in plain text to state compatibility is fine, which is
  all the listing does.

Each block below is pasted as it stands: one line per paragraph, so the store
keeps the paragraphs and adds no line breaks of its own.

### Promotional text (170, editable any time without a new build)

The paragraph at the very top of the listing, and the one part of it that
changes without a build or a review. It is not pasted: Actions → store-text →
Run workflow, tick **Write it**, and it goes straight to the live version.
Unticked, it only shows what is there now. **Run it again after each new
version is released:** a version in review keeps its own copy of the
paragraph, and that copy can be empty. 1.87.11 came out on 12 October 2026
with no promotional text at all. The run warns about any version it could not
change.

**It said what does not work on a VP4** from 15 October 2026, the five
things the purchase page names, while the live Description promised a VP4
the tuner and tap tempo. Since 30 October 2026 it does not: Justin took the
VP4 warnings out of the listing (above).

**And it says whose app it is not** (18 October 2026), in the short form of
Fractal Audio's sentence (NOT_AFFILIATED_SHORT in shared/affiliation.mjs).
How it connects first, then what it does, then the disclaimer. It opened on
REQUIRES A COMPUTER until 30 October 2026, when Bluetooth made that untrue
(above): "By computer or by Bluetooth." in its place. 158 of 170. It goes live only when the
store-text workflow is run with **Write it**, which is Justin's call, not a
merge's. **And since 30 October 2026 it is never run with Write it:** "No
don't put any text live on the App Store. I already updated it the way I
want it." Justin sets the App Store's texts himself, so the block below is a
suggestion, not what is live; the store-text run without Write it shows
what is. And whether the App Store's web page shows promotional text at all
(the App Store app on an iPhone does, above the description) is worth a look
in a desktop browser before anybody is told it is there.

```
By computer or by Bluetooth. Your presets, scenes and setlists, from your phone. Not affiliated with, endorsed by, or supported by Fractal Audio Systems, LLC.
```

### Keywords (100, commas, no spaces after them)

```
guitar,amp,fm3,fm9,axefx,am4,vp4,preset,scene,setlist,tuner,rig,stage,pedalboard
```

Naming the hardware you work with is ordinary and allowed — it is how someone
searching for it finds you. It is also why the affiliation disclaimer matters:
the listing says which gear this works with, and never implies it comes from
the people who make that gear.

### Description

Changes only with a new version, so it goes in with the next build. The same
text goes on Google Play, where it can change any time (see below).

**The disclaimer is its second paragraph now** (18 October 2026), Fractal
Audio's sentence and the trademark line, straight after REQUIRES A COMPUTER.
It was the very last paragraph, below "more" on both stores, so a reader met
the brand dozens of times before the line that says the app is not theirs.
And WHAT IT DOES says "Colors that can match your Fractal unit (Settings →
Colors)": since 18 October 2026 without the words that tied the app's look
to Fractal's own editing software, and since 19 October 2026 with "can" and
where, because the app starts in its own colors (Fractal Remote) now and
matching the unit is a look you pick. **On the
App Store this waits for the next version**: the live 1.87.11 page keeps the
old Description, whose last line says "Not affiliated with, authorised by,
or endorsed by Fractal Audio Systems", until then. On Google Play it can go
on now.

**This is the one written for 1.87.11, and the one the next version keeps.**
It says nothing about Bluetooth. If the live App Store page does not show it,
it goes in with the next version, since Apple changes it only with one.
For one day (10 October 2026) it did: the demo paragraph and HOW IT WORKS
both said that, in beta, a Bluetooth MIDI adapter could take the computer's
place. Then, on 11 October: "Is there any way to just get the Bluetooth on
the developers mode for my own phone? I just feel like it's not ready to
have public." So Bluetooth (beta) shows on Justin's account alone, and a
listing that promoted it would be promising customers something they cannot
open (Apple's 2.3, and Google Play's rule that the listing matches the app).
Both places say the computer again. **On Google Play it can go on whenever
it suits:** nothing in it waits for 1.87.11 any more.

**From 1.89.0 it is replaced** by the Description under *1.89.0: Bluetooth
(beta) for customers*, near the end of this file: this one with a sentence
on Bluetooth (beta) after REQUIRES A COMPUTER, the demo paragraph's last
sentence and HOW IT WORKS's first made true of an AM4 on Bluetooth, and a
BLUETOOTH (BETA), FOR THE AM4 section after HOW IT WORKS. Until 1.89.0 is
sent to Apple, and rolled out to everybody on Google Play, this one stays on
both stores: a
listing that offered Bluetooth before the copy in a customer's hand had it
would be wrong the other way.

**And on a VP4 it says what the app does there, and no more** (15 October
2026). It said "FM3, FM9, Axe-Fx III, AM4 and VP4" and then promised every
one of them presets, scenes, channels, the tuner and tap tempo, and on a VP4
the app did little more than switch effects on and off. "I didn't know that those
settings didn't work on the VP4. I thought that they did, so yeah, if they
don't, we need to put that in there for now." So SUPPORTED UNITS gives the
VP4 a line of its own, the purchase page's sentence word for word
(VP4_SO_FAR in shared/vp4-safety.mjs; test/vp4-safety.mjs holds this file,
the download page and both purchase pages to it): effects on and off,
presets, and scenes once one number is set on the VP4, by the same MIDI
messages a foot controller sends (until the 2 November 2026 audit it said
they were new and untried by us, and what has been tried is ours to keep,
not the customer's to read); knobs, the tuner, tap tempo, channels and
saving not yet; and
what a VP4 owner meets on the first screen, since WHAT IT DOES, just under
it, promises presets "by name, in slot order": the list shows A1 to Z4, not
names, the effects say neither on nor off until tapped, and Previous and Next
go through a setlist or the stars, not slot by slot.
"Not yet", never "coming": Apple's 2.3.1(a) forbids "promoting content or
services that it does not actually offer", and a promise with no date is
that. Presets and scenes on a VP4 need the computer app that carries them,
so this goes on Google Play once that computer app is out, by hand (see
*Google Play*, below). The App Store gets it with the next version; until
then the promotional text, above, says what does not work. The day one of
the five works, the sentence changes in shared/vp4-safety.mjs and here
together.

```
REQUIRES A COMPUTER. Your Fractal unit plugs into a Mac, Windows or Linux computer with a USB cable, and that computer runs the Fractal Remote desktop app (get it at fractal.newbold.cloud/downloads). Your phone controls the unit through it, so the computer has to stay on and connected while you play.

Fractal Remote is independently developed and is not affiliated with, endorsed by, or supported by Fractal Audio Systems, LLC. “Fractal Audio”, “Axe-Fx”, “FM3”, “FM9”, “AM4” and “VP4” are trademarks of Fractal Audio Systems, LLC, used here only to say which hardware this app works with.

Fractal Remote turns your phone into a remote control for your Fractal Audio rig. Switch presets and scenes, turn blocks on and off, change channels, tune up and tap tempo, without walking back to your unit. Build a setlist for tonight and step through it with two big buttons you can hit in the dark.

SUPPORTED UNITS
FM3, FM9, Axe-Fx III and AM4, and the VP4 in part.
On a VP4, the app turns effects on and off, changes presets, and changes scenes once you set one number on the VP4 itself. It changes presets and scenes with the same MIDI messages a foot controller sends. Knobs, the tuner, tap tempo, channels and saving don't work on a VP4 from the app yet. The app can't show the names of a VP4's presets, except the one it is on, or whether its effects are on or off, yet. On a VP4, Previous and Next go through a setlist or your starred presets, not slot by slot.

TRY THE DEMO, FOR AS LONG AS YOU LIKE
The demo is the whole app running against a simulated unit. Nothing is cut short and nothing expires. The demo needs no hardware and no computer. Controlling your real unit needs the computer described at the top.

WHAT IT DOES
• Switch any of your presets, by name, in slot order or from a setlist
• Scenes, with the names your unit already uses
• Turn blocks on and off, and pick channels A to D
• Open a block and change its real parameters on real knobs
• Tuner, with the note and how far off you are
• Tap tempo, with the tempo on the button
• Setlists and starred presets, kept with your account across devices
• Colors that can match your Fractal unit (Settings → Colors), so you find things by looking

HOW IT WORKS
A phone needs something between it and your Fractal unit: the desktop app. It runs on your Mac, Windows PC or Linux computer, holds the USB cable, and your phone talks to it. Get it at fractal.newbold.cloud/downloads.

Once the two are paired, the phone works from anywhere: the same room, the far side of the stage, or a different building.

ONE PAYMENT, LIFETIME UNLOCK
Controlling real hardware is a single purchase. It unlocks the full app on every device you own, forever, including every future update, on all supported Fractal units (on a VP4, what SUPPORTED UNITS says). No subscription.
```

### Google Play

Both of these change any time, with no build: Play Console → Fractal Remote →
**Grow users → Store presence → Store listings** → the default listing. Paste
them, press **Save**, then **Publishing overview → Send changes for review**.
Google usually passes a text change within a day. While Managed publishing
is on (only around 1.89.0: *Submission day for 1.89.0*, steps 3 to 16), a
change Google has passed also waits under Changes ready to publish until
**Publish changes** is pressed.

- **Full description (4000):** the Description above, exactly. It mentions
  no Bluetooth, so it does not wait for 1.87.11. *By hand in Play Console for
  1.87.11*, at the bottom, says the rest. Its VP4 lines say the VP4 changes
  presets and scenes, which is true once the computer app that does it is
  out, so they are pasted once it is, not before.
- **Short description (80):** the line under the app's name. **Not in
  capitals.** Google's help for this one field says "Do not use capitalization
  for emphasis", and its metadata policy lists "ALL CAPS although not part of
  brand name" as a violation. Apple has no such rule, so the capitals stay on
  the App Store, and the headings in the full description (SUPPORTED UNITS and
  the rest) have been on Play since launch.

Both can also go from GitHub, from store/google-play/: *Google Play from
GitHub (play-text)*, after the short description.

### Google Play: short description (80)

The line right under the app's name on Play. It said "Control your Fractal
from your phone", which, under the name Fractal Remote, reads as Fractal's
own remote for your Fractal. Since 18 October 2026 it says whose app it is
not instead, cut to fit, in ordinary letters. It opened "Requires a computer
and our desktop app" until 30 October 2026, when Bluetooth made that untrue:
now the two ways, Bluetooth first since Justin set it so in Play Console
(read from Play on 9 December 2026), 75 of 80. Play changes it any time:
Play Console → Grow users → Store presence → Store listings → Short
description.

```
By Bluetooth or through a computer. Not made or supported by Fractal Audio.
```

### Google Play from GitHub (play-text)

Since 4 November 2026 the listing jobs in Play Console can be done from
GitHub, with nothing pasted anywhere: **Actions → play-text → Run workflow**,
from main. Its robot is fractal-remote-listing (the GOOGLE_PLAY_KEY
secret). The job only reads and changes the listing's three texts, and
reads its pictures and Google's crash figures. The key can do more than the
job does: on Fractal Remote, Google's Manage store presence also changes the
price, the in-app products, the countries and the content rating, and
Manage policy declarations, which Google adds with it, edits Data safety.
It cannot touch a release or another app. So the key is in one step's
environment and nowhere else, masked in the log, and the job takes that
robot's key and no other, so a key that can send a build is never handed
to it. "From main" is the workflow file's own rule: it stops a run from
another branch by mistake, not on purpose, since anyone who can push a
branch can change the file there, as with every other secret this repo has.
scripts/play-text.mjs does the work.

Pick one of three:

- **listing** (the default): what Play's listing says now, language by
  language, next to the copy in store/google-play/ (a folder per language,
  a file each for the title, the short description and the full
  description, one paragraph a line), and what would change, line by line.
  The run's summary has Play's three texts in full, to copy in exactly.
- **images**: the screenshots, the icon and the feature graphic for each
  language, with a link to each. Only read. Chromebook screenshots are not
  in Google's interface for this; Play Console shows them.
- **vitals**: how often the app crashed and froze in the last 28 days,
  against Google's lines (1.09% of people for crashes, 0.47% for freezes),
  and the ten problems that came up most, most first, each with its link in
  Play Console. Only read. Google's interface does not say whether its rates
  are fractions or percentages, so each rate line prints Google's own figure
  beside it: check the first run against Play Console → Android vitals. The
  first run may also answer that the Google Play Developer Reporting API is
  switched off: that one is separate from the API that was already on, and
  is switched on in Google Cloud → fractal-remote → APIs & Services →
  Library.

**Nothing goes live without Write it.** Unticked, the job opens a draft in
Play Console, reads it, and throws it away. Ticked, it changes only the
languages that differ from the repo, never adds one, sends the change to
Google's review, and reads it back; the second box, hold, leaves it in Play
Console under Changes not yet sent for review instead, to send by hand
(Google sometimes says this change cannot go to review by itself, or that
it cannot be held back; the job then says which boxes to run it with). If
the answer to a send is lost on the way back, the job says to check
Publishing overview before running it again, since Google may have taken
it. Write it is ticked only when Justin has asked for that change on Google
Play.

Before anything is sent, Write it is refused for a title over 30
characters, a short description over 80 or a full description over 4000; a
title that is not Fractal Remote; a full description without Fractal
Audio's sentence and the trademark line, word for word
(shared/affiliation.mjs); any of the words the app is never called, or
"officially" and the rest of official's family (test/independent.mjs has
the list, and a character nobody sees inside a word does not hide it);
"beta" anywhere in a text about Bluetooth, apart from Edit (Beta); anything
that says what has been tried; the desktop app called free ("hands-free" is
not "free"); and capitals for emphasis in the short description (MIDI and
WIDI are names, not emphasis). And while Google is reviewing anything
else for the app, such as a new Android build, the job tells Google to say
no rather than cancel that review, so nothing is sent until it is over.

**store/google-play/en-US is Play's own text since 9 December 2026**, read
from Play that day with a run without Write it (Justin had rewritten the
listing in Play Console himself: Bluetooth first, no "requires a computer"),
with the lines 2.0.0 made untrue put right on top: a computer is optional
(less lag and a steadier connection), a USB cable into the phone is said,
editing and saving are no longer "with a computer" or missing over
Bluetooth, the FM3's "never" is the warning, and the line that the app
gets nothing from its links to the parts is gone (they carry his Amazon
tag since 9 November). The marker UNCHECKED.txt is deleted, so Write it
would send it. Write it is still ticked only when Justin has asked for that
change on Google Play. test/play-text.mjs holds the repo's copy to every
rule above.

**The log is public**, as the repository is: the listing and the pictures
are public anyway, and vitals prints rates and each problem's kind, place,
version codes and last day, never a count of reports or people (they would
say how many people use the app; Play Console has them behind each link),
and never a crash report, which can carry what a player typed. Run
Write it when no build is being sent to Google from mobile.yml: committing a
change closes any other draft open in Play Console.

### URLs

| Field | Value |
|---|---|
| Support URL | `https://fractal.newbold.cloud/support.html` |
| Marketing URL | `https://fractal.newbold.cloud` |
| Privacy Policy URL | `https://fractal.newbold.cloud/privacy.html` |

---

## Screenshots

Required for **6.9" iPhone** (1290 × 2796 or 1320 × 2868). Because
`supportsTablet` is on, **13" iPad** (2064 × 2752) is required too — turning
tablet support off is the alternative and would be a worse app.

Up to 10 each; 3–5 is plenty. Take them **in the demo**, so every screen is
full of real-looking presets rather than "no computer".

**iPhone Duo screenshots: optional now, required from April 2027.** Apple's
post of 5 October 2026 ("Prepare and submit your apps for iPhone Duo"): the
Duo went on sale on 23 October 2026, its screenshots put a badge on the
product page, and "starting April 2027, all submitted apps and games must
include iPhone Duo screenshots". So the first submission from April 2027
needs a set taken on a Duo, opened up, in the demo, with Play's wide layout.

Worth showing, in this order:

1. The stage screen with a preset up and scenes along the bottom
2. The chain, with blocks on and off
3. The tuner
4. A setlist
5. Setup, showing it connected

**Never a Fractal logo, a product photo or a real Fractal unit** (18 October
2026), in any screenshot, App Preview, Play feature graphic, store video or
picture on the website. Fractal Audio's letter asks for no logos, no
official product photographs and no other proprietary artwork, and names in
plain text are the one use it allows. That includes a photograph of
Justin's own FM3: the hardware wears Fractal's logo. Google Play's welcome
screenshot, with the FM3 photograph that has since left the app, is exactly
what this rule is for. **The one exception is the review videos** linked in
App Review Information (*Notes for App Review*, below): they have to show the
real hardware, under Apple's 2.1, and they stay private links for the
reviewer. Never an App Preview, never on the website, never posted.

---

## App Privacy (the nutrition label)

Answer **Yes** to collecting data, then declare exactly these. Everything is
**"used for App Functionality"**; Purchase History and User ID are **also
used for Analytics**, because RevenueCat charts the purchases on its own
dashboard, by account. And **nothing is used for tracking** — say No
to the tracking question, because it is true and it keeps you out of App
Tracking Transparency entirely.

| Data type | Collected | Linked to the user | Why |
|---|---|---|---|
| Contact Info → **Name** | Yes | Yes | The first and last name Create account asks for (optional since 8 November 2026: either may be left empty), kept on the account so Justin knows who it belongs to and who he is helping when they write in. App Functionality. Added 5 November 2026: published before the update that asks for it merges (see below). Apple's label has no optional box, so nothing changes on it for the 8 November change |
| Contact Info → **Email Address** | Yes | Yes | Account sign-in, and answering a support message: the address they leave, or, when they leave none and are signed in, the account's own (22 October 2026) |
| User Content → **Other User Content** | Yes | Yes | Setlists, so they follow you between devices |
| User Content → **Photos or Videos** | Yes | Yes | Screenshots and photos somebody chooses to add to a bug report (up to five, pasted or picked on a phone, picked on the website; three until 7 November 2026, a number the label does not carry, so nothing to publish for it), and from 29 October 2026 one video picked on a phone or tablet, sent only when they press Send. Linked unless they untick Include my email. And from 7 November 2026 the profile photo an account may add in the phone app (Settings → your account → Add a photo), kept with the account and deleted with it: the same data type, linked, App Functionality, so nothing to publish for it. Added 22 October 2026: on the live label since 1 November 2026 |
| User Content → **Customer Support** | Yes | Yes | What somebody writes in a bug report or suggestion: the Feedback form, and the note beside Send logs to developer. It was true before the note came, and was never on the label; add it with Photos or Videos. on the live label since 1 November 2026 |
| Identifiers → **User ID** | Yes | Yes | The account id that ties your setlists to you, and the number RevenueCat files purchases under. App Functionality and **Analytics** (RevenueCat's own guidance: say how the id is used, as for Purchase History). Analytics added 25 October 2026: on the live label since 1 November 2026 |
| Diagnostics → **Other Diagnostic Data** | Yes | Yes | The debug log, when somebody presses Send on a bug report, and, for somebody who said Yes to it, by itself when something went wrong (27 December 2026) |
| Purchases → **Purchase History** | Yes | Yes | The unlock. RevenueCat keeps the purchase record so it follows the account to other devices. App Functionality and **Analytics**: RevenueCat's App Privacy page says "All RevenueCat users must select these two options", because its dashboard charts the purchases. Analytics added 25 October 2026: on the live label since 1 November 2026 |
| Identifiers → **Device ID** | Yes | Yes | The random number Expo's update check carries for that install, made up the first time the app runs, so Expo can tell one install from another. App Functionality and **Analytics**: Expo's dashboard counts the installs that took each update and the ones that crashed, by this number, which is measuring audience size in Apple's words. **Linked since 7 November 2026**: the free trial reads that same number and sends it, with the signed-in account, to the `trial` function, which keeps a salted hash of it beside the account's trial (one trial per device). Play's Data safety declares it too (*Device or other IDs*, below), and the privacy page describes it, its counts and the trial. Added 25 October 2026, on the live label since 1 November 2026; Linked published by Justin on 7 November 2026, on App Store Connect and Play's Data safety |
| Diagnostics → **Performance Data** | Yes | No | How long the unit took to connect and, through a computer, how quickly it answered a tap, rounded, in a What works gear note, sent only after somebody said Yes, share. **Analytics** only, not tracking. Added 4 November 2026: on the live label since 5 November 2026, Justin published it (*What works: the gear notes*, below) |
| Diagnostics → **Crash Data** | Yes | No | After a launch that crashed, the phone's update check sends Expo the error message the app stopped on, so a broken update can be found and taken back. The privacy page says so. Added 11 October 2026, and on the live label by 24 October 2026 (apps.apple.com shows Crash Data under Not Linked) |

Do **not** declare location, contacts, audio, search history, browsing
history or advertising data. None are collected — and the
privacy page says so, so a wrong answer here contradicts a published document.
(Search history since TONE3000: the privacy page does say what the app
sends TONE3000, a search's words among it. Why Apple's label still has no
row for it is under 2.0.0, *App Privacy label: no new row*; Google's form
declares it from the 12 December 2026 set-up sheet on.)
Photos are declared only for the screenshots somebody adds to a report and,
from 7 November 2026, the one profile photo an account may add: the
app reads nothing from the photo library itself (the phone's own picker hands
it only the pictures picked, and Paste takes a copied one), which the privacy
page says too. Add a photo opens the picker with its square crop
(`allowsEditing`), which on an iPhone is the system's own picker sheet and,
like the other, asks no permission, so the photos sentence below is never
shown for it either. That sentence names only bug-report screenshots: widen
it to the profile photo at the next build (it is in app.json, so changing it
moves the fingerprint). The build carries NSPhotoLibraryUsageDescription for the
picker, and a camera sentence that says the camera is never used: the
picker's own code asks about the camera, and Apple's upload check refuses a
binary with no purpose string for an API its code reaches (ITMS-90683), so
switching the sentence off would have cost the build. The app never opens
the camera, so nobody is ever shown it. On Android the camera is blocked,
and the microphone is off on both.

**THE APP STORE LABEL IS UP TO DATE, 1 November 2026** (Justin published it
in App Store Connect, from a screenshot checked here). It shows ten data
types, none used for tracking: Email Address, Other User Content, Photos or
Videos and Customer Support (App Functionality, linked); User ID, Purchase
History and Other Diagnostic Data (App Functionality and Analytics,
linked); Product Interaction (App Functionality, linked); Device ID (App
Functionality and Analytics, not linked); Crash Data (App Functionality,
not linked). Everything asked of the label below is done, but for the
Performance Data row of 4 November 2026 (*What works: the gear notes*). Google Play's
Data safety is done too, the same day (Justin: "Google play is done also
with the updates like Apple"), to the table under *Google Play's Data
safety, the whole list*.

**Before the next version is sent to Apple** (still not on the live label
on 24 October 2026, which shows Purchase History, Email Address, Other User
Content, User ID, Other Diagnostic Data and Crash Data). **22 October 2026:
two rows to add in App Store Connect → App Privacy**, both
"used for App Functionality", linked to the user, not used for tracking:
Photos or Videos, and Customer Support. **25 October 2026: one more to add
and two to edit**: Identifiers → Device ID (App Functionality and Analytics,
not linked to the user, not used for tracking), and Purchase History and User ID each get
Analytics ticked beside App Functionality (RevenueCat requires it for
Purchase History, above). Email
Address needs no change: replying to a support message from the account's
own address is App Functionality, which Apple's definition of it names
("perform customer support"). None needs a build.
Justin makes these; nothing here says they are done until he has.

**1 November 2026: one more row, for the setup emails.** The app now tells
the account server once, the first time it connects to the account's unit
over Bluetooth, so the setup emails go only to buyers who have connected
neither way (supabase/migrations/20261101_bluetooth_seen.sql). One date
beside the account and nothing else. In App Store Connect → App Privacy:
Usage Data → Product Interaction, "used for App Functionality", linked to
the user, not used for tracking. In Google Play's Data safety: App activity →
App interactions, collected, not shared, for App functionality. Neither
needs a build. The privacy page says it under *Help getting connected*.
Justin makes these; nothing here says they are done until he has.

**5 November 2026: the name, on both stores, BEFORE the update merges.**
Create account now asks for a first name and a last name, on the phones,
the website and the computer app (a new account only: nobody who already
has one is asked). It is kept on the account and deleted with it, and the
privacy page says so under *An account*. It goes out as an ordinary update,
no build, but both labels have to say it first, because the label must say
what the live app collects:

- **App Store Connect → App Privacy → Contact Info → Name**: Collected,
  used for **App Functionality**, **linked to the user**, **not** used for
  tracking. Nothing else on the label changes.
- **Google Play → Data safety → Personal info → Name**: Collected yes,
  Shared no, Processed ephemerally no, **Required**, purposes **App
  functionality** and **Account management**.

Both are published by Justin before the pull request that adds the name
fields is merged. Done 5 November 2026 (Justin: Apple, then Google).

**8 November 2026: the name is optional.** "I don't really need their
names, it just helps sometimes" (Justin). Create account still shows the
two fields, now marked "(optional)", and makes the account with either or
both left empty; they can be added, changed or removed later under
Settings → your account. Apple's guideline 5.1.1 lets an app require only
data relevant to what it does, so a required name was a review risk for
1.90.0. Apple's label stays as it is (it has no optional box). For Justin,
in plain words: in Google Play → Data safety → Personal info → Name, change
**Required** to **Optional**, then save. No build, and no hurry: until it
is changed the form says the name is needed when it is not, which says
more than the app does, never less. Not done until he says it is.

**4 November 2026: one tick needed, for How many people.** Developer →
Customers → People counts how many people used the app (today, the last 7
and the last 30 days, where, on which app version, and since today on which
phone system), and from today the server keeps each UTC day's totals so the
page can draw them day by day (supabase/migrations/20261104_usage_days.sql).
Nothing new is collected from anybody: it is counted from the sign-in and
check-in times and what RevenueCat already notes when the app opens, and
what is kept is numbers that name nobody. But counting app opens to see how
many people use the app is what Apple's label calls Analytics ("measure
audience size"), and the privacy page already says these counts are what
the label means by Analytics, while the live label has Product Interaction
for App Functionality only. So the label says less than the privacy page,
and has since People began on 2 November; keeping the totals for two years
widens that. For Justin, in plain words: in App Store Connect → App Privacy
→ Usage Data → Product Interaction, tick **Analytics** next to App
Functionality (still linked to the user, still not tracking), then
Publish. The privacy page already calls these counts analytics, so the
label should match. No build needed. Google Play needs nothing: its App
interactions row already lists Analytics (the 1 November table below).
Done 5 November 2026 (Justin).

**Google Play's Data safety, the whole list as it should stand (1 November
2026, with the name added 5 November 2026, and made optional 8 November
2026).** Written for Justin to hand to his browser assistant, and the one
place it is all together: everything in the notes above and below, with the
setup emails added (Email address gains Developer communications for them,
and App interactions is Required now, because the Bluetooth date goes with
no choice to opt out). Each is Collected yes, Shared no, Processed
ephemerally no. Nothing else is declared: no Location, no Messages.

| Data type | Required or optional | Purposes |
|---|---|---|
| Personal info → Name | Optional | App functionality, Account management |
| Personal info → Email address | Required | App functionality, Account management, Developer communications |
| Personal info → User IDs | Optional | App functionality, Account management |
| Financial info → Purchase history | Required | App functionality, Analytics |
| Photos and videos → Photos | Optional | App functionality |
| Photos and videos → Videos | Optional | App functionality |
| App activity → App interactions | Required | App functionality, Analytics |
| App activity → Other user-generated content | Optional | App functionality |
| App info and performance → Crash logs | Required | App functionality |
| App info and performance → Diagnostics | Optional | App functionality, Analytics |
| Device or other IDs | Required | App functionality, Analytics |

Done on 1 November 2026 (Justin), through his browser assistant.

**13 December 2026: emails about big updates, and capture notes.** Settings
→ Account has Email me about big updates (off unless turned on; the choice
and when it was made are kept with the account, public.news_optin). Apple:
Contact Info → Email Address gains **Developer's Advertising or Marketing**
(still linked, not tracking): GrokBot's sheet,
docs/app-store-connect/sheet-privacy-news.txt (App Store Connect has no API
for the label). Google: nothing, Email address already lists Developer
communications, which is Google's purpose for news about the app. The
capture notes (public.capture_reports, opt-in and anonymous, under the gear
notes' Yes) are Usage Data → Product Interaction, which the label already
declares for Analytics, and App activity → App interactions on Google's form,
which already lists Analytics: no change on either. Every news email needs a
working unsubscribe link and a postal address in it (the US's CAN-SPAM law);
nothing sends one yet.

**24 December 2026: what a free trial is being tried with.** While a trial
runs, the phone app tells the account server the unit, how it is connected
and the adapter's name, and Developer → Trials shows them with the
account's name (supabase/migrations/20261224_trial_gear.sql). Linked to the
account, not tracking, for helping somebody who writes in: the same kind of
thing as the Bluetooth date of 1 November, so it is under rows that are
there already, Usage Data → Product Interaction (linked, App Functionality)
on Apple's label and App activity → App interactions (Required, App
functionality) on Google's form. Nothing to change on either. The privacy
page says it under *The free trial*. It is never put beside the gear or
problem notes, which name nobody.

**Why the log is declared even though it is opt-in:** Apple asks what the app
is *capable* of sending, not what it usually sends. Declaring it and being able
to point at a policy that explains it is the strong position.

### What went wrong: the problem notes (22 December 2026)

Under the same Yes as the gear notes, once it was given to words that name
problems (a Yes from before is asked once more): once a day, and again when
something new goes wrong, the kinds of problem the app ran into and how many
times (public.problem_notes, lib/problem-rules, anonymous, kept 90 days).
Never the log. **Neither store's form changes.** Apple: Other Diagnostic Data
is declared for App Functionality and Analytics, and Crash Data for App
Functionality, which is Apple's purpose for minimizing crashes. Google:
Diagnostics (optional; App functionality, Analytics) and Crash logs (App
functionality) are both declared.

### The log, by itself (27 December 2026)

Under the same Yes, once it was given to words that say the log goes and that
it goes with the account (a Yes from before is asked once more): the debug
log, after something went wrong (public.auto_logs, lib/auto-log-rules, linked,
kept 30 days). **Neither store's form changes.** Apple: Other Diagnostic Data
is declared Linked, for App Functionality and Analytics. Google: Diagnostics,
optional, App functionality and Analytics.

### What gets used (31 December 2026)

Under one question that covers how the app gets used, the gear, the settings
and what goes wrong with the log (lib/gear-share-rules shareAllWords), a phone
or tablet counts which screens are open and for how long, which kinds of button
are pressed, and a few choices from Settings (public.feature_use,
lib/feature-use-rules; anonymous, a tag made up for this, kept a year). Every
account's since 3.0.97 (`USE_NOTES_FOR_EVERYONE`), with no build in review at
either store: everybody who said Yes to the older words is asked once more, and
nothing is counted before the answer. **Neither store's form changes.** Apple:
Product Interaction (App Functionality, Analytics; linked, which says more than
these are), Device ID for the tag (App Functionality, Analytics; not linked) and
Purchase History for full version or trial (App Functionality, Analytics) are
all declared. Google: App interactions, Device or other IDs and Purchase
history, each with Analytics. Apple asks for the Yes even of numbers that name
nobody (5.1.1(ii)), and the words have to name what goes, never "anything".

### What works: the gear notes (26 October 2026)

"Help make Fractal Remote better?" asks once, Yes, share or No thanks, and is
off unless Yes (Settings → Troubleshooting → Share gear and problems, called Share what gear works until 22 December 2026, changes it).
When on, a phone or tablet sends one short note when a unit connects: the
unit, and its firmware when it connects through a computer (none can be read
over Bluetooth or a USB cable), whether it went through a computer, Bluetooth
or a USB cable (4 November 2026), the kind of computer and its system
(Apple silicon, ARM, 32- or 64-bit; never its name) and the computer app's
version, or the Bluetooth adapter's or the cable's name (an owner's name
taken off), whether the unit answered, how long it took to connect and,
through a computer, how quickly the unit answers a tap (4 November 2026,
timed from the player's own taps, nothing new asked of a unit, rounded to a
tenth and a hundredth of a second), the phone's system, version and model
(on an iPhone only "iPhone" or "iPad"), and the app's version. The same gear
on the same versions goes once in 30 days, at a random moment a little after
it connects. A VP4 over Bluetooth or a cable sends none (the phone cannot
hear one). A Yes given before 4 November 2026 is asked once more, and sends
only what the card said then until it is answered. No account, no install
number, no email, nothing typed, no location, sent signed out. The privacy
page says so under *Which gear works*. It is not Apple's tracking prompt and
needs none: nothing is tracking.

It comes by update, not a build, so **these go on the label and in Data
safety before the update that asks the question is merged** (any day: both
publish at once and need no version):

- **App Store Connect → App Privacy → Diagnostics → Other Diagnostic
  Data**: the row is already there (the debug log, linked). Edit it: tick
  **Analytics** beside App Functionality. Leave Linked to the user as
  **Yes**, because the log in a signed-in bug report still is, and Apple
  takes one answer per data type; saying more than the gear notes need is
  the safe side. Used for tracking: **No**. Nothing else changes: the note
  carries no Device ID (the Device ID row stays as it is, for Expo), no User
  ID, no location.
- **App Store Connect → App Privacy → Diagnostics → Performance Data**
  (4 November 2026, for the two times, connect_ms and tap_ms): a new row,
  published before the update that sends them is merged.
  Collected **Yes**, used for **Analytics**, Linked to the user **No** (the
  note carries no account and is sent signed out), used for tracking **No**.
  Apple's own words for it are "launch time, hang rate, or energy use", and
  how long a unit took to connect and a tap took to answer is that kind of
  measure. Done 5 November 2026 (Justin).
- **Play Console → App content → Data safety → App info and performance →
  Diagnostics**: Collected **yes**, Shared **no**, processed ephemerally
  **no**, **optional** (users can choose), purpose **Analytics** (beside the
  App functionality it already has for the log). **Device or other IDs:
  no change** for this: the note carries none (the row stays only for Expo's
  update check). The two times need **no change** on Play: Google's
  Diagnostics already means performance measures like these.
- **A USB cable** (4 November 2026) needs no change on either: it is the
  same note, with the cable's name where an adapter's goes.

Not touched: the 1.89.0 review notes. The question is on screen for anybody
signed in, and the Developer page that reads the notes is his account's
alone, like the others.

---

## Age rating

**Social media features: No.** From September 2026 every update is asked this
in the age-rating questionnaire. The app has no feed, no profiles and nothing
one user can show another.

**4+.** Every question in the questionnaire is None / No — including the newer
ones about parental controls, age assurance, unrestricted web access,
user-generated content, messaging, advertising, and medical or wellness
topics. Links to the downloads page open in the phone's own browser; that is
not unrestricted web access inside the app. There is no user
generated content shown to other people, no web browsing, no gambling, no
contests and no messaging between users — a bug report goes to one inbox and
is never shown to anyone else.

---

## Content rights

**Yes, it contains third-party content**: the names of Fractal Audio's
hardware (FM3, FM9, Axe-Fx, AM4, VP4), in plain text only, to say which
hardware the app works with. **Yes, it has the rights to use it**: naming a
product to say truthfully what yours works with is ordinary, and the
affiliation line near the top of the Description says the app is not
theirs.

No pictures of those units any more (18 October 2026). The FM3 photograph,
the FM3 with Fractal's logo on its screen, the rack front with the FRACTAL
AUDIO logo and the 35 gear drawings of Fractal's own models (34 of them with
a FRACTAL AUDIO badge) are all gone from the app and the website, so there
is no Fractal logo, product photo or artwork left for this answer to cover.

**What Fractal's letter does and does not say.** Fractal Audio's letter of
18 October 2026 says naming its products in plain text to state
compatibility is fine. It does not approve the name "Fractal Remote", which
it asked to be changed before Approved Vendor status goes ahead, and it is
not a licence for the app. Never call it written permission for the app, here
or anywhere.

---

## Export compliance

**Already handled — nothing to do.** The app uses HTTPS and nothing else,
which is standard encryption and exempt, and `mobile/app.json` already carries
`ITSAppUsesNonExemptEncryption: false` in its `infoPlist`. That answers the
question automatically on every submission rather than asking you each time.

---

## Only you can do these

- **Paid Applications Agreement** — App Store Connect → Business. Until it is
  signed and active, a paid app cannot be sold at all.
- **Banking and tax forms** — same place. These take the longest, sometimes
  days, so start them before you need them.
- **The app record itself** — bundle ID `cloud.newbold.fractalremote`.
- **Pricing and Availability** — App Store Connect → the app → Pricing and
  Availability: price **Free**, and the countries it is sold in. Without it an
  approved app is listed nowhere. The EU asks for a trader-status declaration
  (Digital Services Act) before it will list the app there.
- **After approval, give it a few hours.** "Ready for Distribution" means
  released, but on 8 October 2026 the listing answered 404 for some hours —
  with Pricing and Availability already set — and then came up by itself.

---

## Review notes

**The notes Apple approved for 1.86.83 on 8 October 2026, kept as they were
sent.** This is the paragraph that decides whether the app is rejected as
non-functional, and every later version's notes open on the same four taps.

**This block is no longer the one to paste.** The store has 1.87.11 now, and
the notes Apple approved for it are at the bottom, under *1.87.11, the version
in the store now*. The next version's notes start from those.

```
This app is a remote control for Fractal Audio guitar hardware. Normally it
connects to a computer that has the guitar unit plugged into it over USB.

You will not have that hardware, so the app includes a full demo mode that
needs nothing but the phone, and no account:

  1. Tap "Get started"
  2. Tap "Got it"
  3. Tap "Start free demo"
  4. Choose any unit, then tap "Play with ..."

That loads a simulated unit with twelve presets and named scenes. Every
screen works — presets, scenes, the signal chain, the tuner, tap tempo,
setlists, settings. Nothing in the demo reaches real hardware.

The demo is free and needs no account. An account is used for one thing
only: joining this phone to a computer that has the guitar unit plugged
into it.

A demo account for the signed-in screens is in App Review Information
(Sign-in required).

Deleting an account (Guideline 5.1.1(v)): tap the gear at the top right for
Settings, tap the account card at the top, then Delete account, then
"Delete my account". It deletes the account and everything stored under it
straight away. To try it, please create a new account rather than deleting
the demo account, which the rest of the review needs. A new account that has
not bought the full version opens on the purchase page instead of Settings;
Delete account is at the foot of that page, and does the same.

Hardware (Guideline 2.1): a video filmed on an iPhone with a real FM3 on
screen, from the first pairing through the whole workflow, is linked in App
Review Information.

Apple Watch: the watch app comes with the iPhone app. It works in the demo
too. Start the demo as above, keep the Play screen open on the iPhone, then
open Fractal on the watch. Swipe up or down between Scenes, Pedals, Presets
and Tuner.
```

**Why this matters more than anything else here.** A reviewer opens the app,
sees "no computer", and has no way to know there is anything behind it. The
demo is three taps in, but only if somebody tells them it is there.

**AND WHY IT IS WRITTEN OUT TAP BY TAP.** The paragraph that used to be here
said *"On the first screen, tap 'Just looking? Try the demo'"* — and the trap
is that this was a REAL button. It sat on the sign-in screen, which is not the
first screen: a fresh install opens the walkthrough, and the sign-in screen is
only reached after it. So a reviewer looked for a button that exists, on a
screen that does not have it, and had nothing to go on. Right button, wrong
screen, same rejection.

It also claimed the app worked "on a local network" without an account, and
that signing in was only for reaching a computer from outside your home wifi.
Both stopped being true when pairing became account-only.

Store copy goes stale silently, because nothing in the build reads it. Two
tests read it instead — one holds every label here against the walkthrough's
own strings, the other against the sign-in screen's — and both read only the
fenced block above, because this paragraph quotes the wording it replaced and
a search of the whole file finds the explanation rather than the instruction.

---

## 1.87.11, the version in the store now (approved 12 October 2026)

**These are the texts that went with the 1.87.11 build,** made on 11 October
2026 from main 3e7ffbf (mobile.yml run 38162666072, one iOS build to
TestFlight and one Android build straight to Google Play production): the
Notes for App Review and What's New that Apple approved, and the App access
note and release notes for Google. The next version's texts start from these.
The 1.87.1 texts they replaced are kept at the very end, under *Kept for the
record*, and are not for pasting.

**Since 12 October 2026 this is the version in the store** (1.87.11, build
27). The *Review notes* block above is the 1.86.83 one, kept as Apple approved
it on 8 October. The next version's notes start from the block below, with
*New since 1.87.11* in place of *New since 1.86.83*. The Description and the
Subtitle above were written to go in with 1.87.11 (Apple changes both only
with a new version). If the live listing does not show them, they go in with
the next one.

Why the notes change at all: Apple's guideline 2.3.1(a) says every new feature
"must be described with specificity in the Notes for Review", and 2.3.12 says
What's New has to list the bigger changes. Five things are new to a reviewer
since 1.86.83 was approved: an account can be made before buying; Edit says
(Beta); on iPhone, Appearance set to Auto now follows the phone's light or
dark setting (in 1.86.83 Auto was always dark, so a reviewer whose phone is
set to light now sees the light theme first); paying once, which is what the
purchase page now says to somebody who bought on another device, and the
account the app asks for after a purchase made with nobody signed in; and
the metronome's switch in the volume pop-up. And one sentence in the old
notes stopped being true: "An account is used for one thing only: joining
this phone to a computer". An account also carries the full version and the
setlists to other devices, and anybody can make one now, so it is rewritten
below.

The one of those most likely to draw a question is the account after a
purchase. Read quickly, "we paid and were then asked to make an account"
can look like a breach of 5.1.1(v), which says an app may not make you sign
up for what does not need an account. So the notes say why (an account is
what joins the phone to the computer the unit is plugged into) and that
nothing is forced: the demo keeps working and the purchase waits on the
phone. (What the app does after such a purchase: bought from the
walkthrough, the sign-in screen opens on Create account; bought in the
demo, the Play screen says the purchase is only on this phone so far, with
a button to make an account or sign in.) And the reviewer's demo account
already has the full version, so they would never see the price at all
unless the notes say where it is: they do, in the demo.

**And Bluetooth (beta), which is in the build but not for customers.** On 10
October 2026 it was to go in this version for every paying customer ("If
Bluetooth is ready, let's get it submitted ... let's just say that Bluetooth
is beta though in the app"), and the 1.87.1 builds were made that day with
the native Bluetooth MIDI module in them. On 11 October Justin took it back:
"Is there any way to just get the Bluetooth on the developers mode for my own
phone? I just feel like it's not ready to have public." So it is switched on
for his account alone, by an update, and the code stays in the binary (taking
it out is a new build, and the iPhone's Bluetooth permission text has to stay
with the module or the build is refused). 2.3.1(a) said, and 2.5.19 says
since 16 October 2026, "Don't include any hidden, dormant, or undocumented
features in your app", so the notes below
say in one paragraph that the code is there, whom it is for, and that in
that build nobody else is shown it or asked for Bluetooth. The same guideline also wants new features "accessible for review", and this
one is described rather than reachable. That was the one place Apple could
have pushed back, and with 1.87.11 it did not: the build was approved with the
paragraph below as it stands. A later review could still ask. If one does, the
choice is Justin's: show it to the review account too, with a video of it
working, or a build without the module.

**Apple's guidelines of 16 October 2026, read on 24 October** (the page says
"Last Updated: October 16, 2026"). The sentence quoted above left 2.3.1 for
a guideline of its own, word for word: 2.5.19, which Apple's post of the
same day says "clarifies long-standing policy" and aims at "bait-and-switch"
apps that add features after approval. The rule is the same, so the answer
is too: the next notes keep the Bluetooth paragraph, saying the code is
there and whose it is, and this file names 2.5.19 for it from now on. The
two things the app keeps for the developer's account alone are both said in
the next notes: Bluetooth (beta) and the Developer pages (below, no longer
left out). Nothing is ever opened
to customers by an update (CLAUDE.md's Bluetooth rule is this guideline),
and the fractalremote:// links, Justin's alone by update until now, open to
everybody in the next build, which is the version whose notes say so.
The same update added 2.3.14 on creative assets (the new product page
headers and search result pictures): the app uses none, and any made later
carry no Fractal logo or artwork, no price and no claim that cannot be
checked. 1.2, 3.1.1(a) and section 5 changed in ways that do not touch the
app. 2.5.11, Siri and Shortcuts, did not change; the Siri paragraph below
was checked against it.

**For the next version's notes: Dark by default** (18 October 2026). "Can
we make the default dark mode on the app?" Settings → Play screen still has
Auto, Light and Dark, and Auto still follows the iPhone's own setting
(app.json keeps userInterfaceStyle "automatic"), but a phone, browser or
computer that never chose now starts dark rather than on Auto. Anybody who
chose Auto or Light keeps it. For the Notes for Review and What's New:
"The app starts in Dark appearance; Settings, under Play screen, has Auto,
Light and Dark."

**For the next version's notes: the app's own colors by default** (19
October 2026). "Can we change it so the fractal remote colors scene is the
default? But then the first time the app loads, also let people know that
they can change the theme to match their actual unit in settings?" A phone,
browser or computer that never chose a look now starts in Fractal Remote,
the app's own colors, rather than Match my unit; anybody who chose a look
keeps it. Once on every device, after the startup card, the walkthrough
and Play's other one-time notes, Play says "Match your unit’s colors in
Settings", and pressing it opens Settings → Colors. The looks and
Settings → Colors are not in the app Apple reviewed: they came after
1.87.11, by update (1.87.40, 18 October 2026), so 2.3.1(a) wants the next
version's *New since 1.87.11* to describe the Colors page as new, with the
looks it offers and which one a first launch wears. For the Notes for
Review and What's New: "New: Settings → Colors, with six looks for the
tiles and scenes: Fractal Remote (the app's own colors, which a first
launch wears), Match my unit (the colors of your Fractal unit), Footswitch
lights, Color-blind safe, Sunlight and Stompbox." The Description above
already says it ("Colors that can match your Fractal unit (Settings →
Colors)").

**For the next version's notes: the startup card** (18 October 2026). Since
then the app opens, once on every device, on a card headed "An independent
app", with Fractal Audio's sentence, where help comes from, and an OK
button, before the walkthrough or anything else; and Fractal's sentence sits
under the spinner and "Finding your computer…" while the app starts. A
reviewer's first launch meets the card before "Get started", so the next
version's demo steps open on it: "1. Tap "OK" on the card that says the app
is independent", then the four taps as they are. 2.3.1(a) wants what is new
described, so *New since 1.87.11* gets one paragraph on it, and nothing in
the notes calls the app approved by, or connected with, Fractal. A test
holds the steps to the walkthrough's own words, and that test learns the
card's OK on the day those notes are written. (The next build carries the
card inside it, so a reviewer's very first launch has it. The 1.87.1 and
1.87.11 builds do not: on the first launch after a fresh install or a store
update they run the copy built into them, `fallbackToCacheTimeout` being 0.
After a fresh install that is the old first screen, with the FM3 photograph
and no card, once; after a store update, the walkthrough long since seen, it
is only no card on that one launch. The card and the plain box come with the
update, from the next launch. Only the next build pair closes that, and it
is asked for like any other.)

**For the next version's notes: the VP4** (15 October 2026). Its presets and
scenes reach phones by an update and the computer app, not by a build, and
2.3.1(a) wants a new feature described in the next notes, so the next
version's *New since 1.87.11* says it in a paragraph: on a VP4 the app now
changes presets (a MIDI Program Change, A1 to Z4) and scenes (the VP4's own
Scene Select message, on a number the player sets on the VP4 and types into
a "VP4 scenes & presets" page in Settings, which shows only with a real VP4
connected), new and not yet tried on a VP4 by us; and on a VP4 the app says
in words, rather than doing, what it can't do there yet: knobs, the tuner,
tap tempo, channels and saving. The review account has no VP4, so the page
is described rather than reachable, as Bluetooth is above; the demo's VP4
says what a real one does not do. What's New gets one line: "On a VP4, the
app changes presets, and scenes once you set one number on the VP4." The
Description above already says it.

**For the next version's notes: the AM4's amp pedal is its boost** (22
October 2026). "On the AM4 the amp on off button should do an amp boost
instead of turning the amp completely off. It should say Boost on, Boost off
when they tap it." Since 1.87.49, by update, on an AM4 the amp's pedal on
Play, on the phone, the watch and the browser, switches the amp's Out Boost
and never turns the amp off. On the phone and in the browser it says Boost
on or Boost off; Amp off when the amp itself is off in that scene; no word,
with a dashed edge, until the unit has said. The watch says the same words
from this version on (23 October 2026, the build pair after 1.87.52): under
the AMP pedal's name, Boost on, Boost off or Amp off, and nothing until the
unit has said, sent by the phone with the pedal in Play's own words; the
pedal is lit for Boost on and dark otherwise, as it already was. The watch
app in 1.87.11 has no words to draw, so there the AMP pedal is only lit or
dark. The amp's own on and off is where a block is edited: Edit, the amp,
Engaged / Bypassed.
That is a change to what a control in the reviewed app does, so 2.3.1(a)
wants it in the next *New since 1.87.11*: one paragraph, saying the demo's
AM4 shows it, and that on the Apple Watch the amp's pedal says Boost on,
Boost off or Amp off under its name. What's New gets one line: "On an AM4,
the amp's pedal on Play now switches the amp's boost, and says Boost on or
Boost off, on the Apple Watch too. Turn the amp itself on and off in Edit."
The Description's "Turn blocks on and off" is still true (Edit does it for
every block).

**For the next version's notes: Siri, and the links** (23 October 2026).
"Let's add all of the Siri commands to the build that we can and update a
section in the app that will say how to manage Siri." The build pair after
1.87.52 carries nine App Shortcuts in the iPhone app (mobile/targets/watch/
_shared/SiriShortcuts.swift), each phrase with the app's name and no other
(2.5.11(ii): no "Fractal" or "FM3" alias), and a Settings → Siri page that
says every command by a phrase, the one rule, the Shortcuts app, the Action
button, Back Tap and how to turn it off. The same build opens the fractalremote:// links
(next, previous, scene/1 to scene/8, tuner/off, never tuner on) to everybody:
before it they answer Justin's account alone, by update. Both are new
features, so 2.3.1(a) wants them described in the next *New since 1.87.11*,
and 2.5.11(iii) allows the two follow-up questions (which number, which
tempo) because each is needed. For the Notes for Review, one paragraph:

```
Siri (new in this version). Nine App Shortcuts, each with the app's name: "Scene [1-8] in Fractal Remote", "Next song in Fractal Remote", "Previous song in Fractal Remote", "Load a preset in Fractal Remote" (Siri asks for the number), "Set the tempo in Fractal Remote" (Siri asks for the tempo), "Tuner on in Fractal Remote", "Tuner off in Fractal Remote", "[pedal] on in Fractal Remote" and "[pedal] off in Fractal Remote" (Delay, Drive, Reverb and other pedal kinds). Each opens the app and does what the matching control on the Play screen does. They work with the Play screen open; on any other screen the app says to open Play. Tuner off works from any screen. To try them without hardware, start the demo as above, keep the Play screen open, and say "Scene 3 in Fractal Remote". The same actions are in the Shortcuts app, and the links fractalremote://next, /previous, /scene/1 to /scene/8 and /tuner/off do the same from a shortcut. Settings, then Siri, explains it all. The app receives only the command, never the audio.
```

What's New gets one line: "Siri: say "Scene 3 in Fractal Remote", "Next song in Fractal Remote" and
more, with the Play screen open. Settings → Siri lists every command, and how
to use them with Shortcuts, the Action button and Back Tap." Google Play's
release notes get one line on the links, which are all Android has (Google
opens no voice route to apps like this one): "Links for Tasker and similar
apps: fractalremote://next, previous, scene/1 to 8 and tuner/off. Settings →
Links for Tasker says how."

**The privacy label is unchanged, and so is Google's Data safety.** Siri does
the listening and the recognizing, under Apple's own privacy policy, and
hands the app only the command it recognized: which scene, which pedal, a
number. The app sends that to the computer exactly as it sends the same tap
from the Play screen, and nothing new leaves the phone. No Siri entitlement
and no usage string either: Apple's Siri entitlement is for "Intents app
extensions that handle any Siri requests other than shortcut requests", and
the usage string is for SiriKit's permission prompt, which nothing here
calls. Check the build log on the day for any request for one.

**Before this version goes to Apple**, try Siri on the TestFlight copy, since
nothing before a build can show Siri hearing the phrases, and phrases cannot
be reworded by an update: each phrase; a scene said as a word ("scene three")
as well as a number, because the scene list has no spoken synonyms (those are
iOS 17 only, and the app still installs on iOS 16.4); the two follow-up
questions, which developers report Siri sometimes asking again; and whether
Siri speaks the reply when the app comes forward, which Apple promises
nothing about, so the notes and the page promise only what Play shows. If a
phrase fails, the fix is another iPhone and Android build pair before Apple.
And on an iPhone on iOS 27, look at Settings → Siri → App Access → Fractal
Remote: Apple's iOS 27 guide names no switch there for Siri's requests (the
privacy page's Use with Siri Requests is in iOS 26's words), so the page
says "turn its switches off". If the switch is there by that name, the page
can say so in an update.
And on an iPhone on iOS 27.2 or later (the 2 November 2026 audit): look for
Settings → Siri → Excluded Apps → Add Apps, which the press says replaced
App Access in 27.2 but nobody has read on Apple's own page yet. Look on an
iPhone without Apple Intelligence too, or with Siri Classic, if one is to
hand. Then put Fractal Remote in the list and try a phrase ("Scene 3 in
Fractal Remote"): the press says it limits what Siri reads, and nobody says
whether it stops the app's own commands. Until that is seen, the page gives
27.2 Excluded Apps first and App Access after it, for a device that has no
Excluded Apps (lib/siri-help.js TURN_OFF). If App Access is gone on 27.2, or
the phrases still run with the app left out, the page says so in an update.

**For the next version's notes: the AM4's own tuner stays up** (23 October
2026). Waiting: not for a store version until Justin has watched his own
AM4 hold its tuner steady past 15 seconds, opened from the app through the
newest desktop app. Nobody has seen it on an AM4 yet. If the AM4's tuner
goes off and on every three seconds instead, these words are wrong and the
change comes out first.

"On the AM4 when turning on the tuner it stays on for about 15 seconds on
the unit and then turns off. On the phone it stays on until you hit close.
We want it to stay on until the user hits close." With an AM4 whose Tuner
setting has a MIDI number, the tuner on the AM4 itself stays up for as long
as the tuner is open in the app and the app is on screen: the newest
desktop app sends the AM4's Tuner number again every three seconds, and so
does Bluetooth (the developer's only). Put the phone away or hide the page
with the tuner open, and the AM4 goes back to letting go of its tuner by
itself, within about 35 seconds. Control Center or Notification Center
pulled down over the tuner, Siri listening, or the first peek of the app
switcher is not putting it away: the AM4 stays on its tuner through those.
While the tuner is open in the app, a
tuner left at the AM4 itself comes back within three seconds; Close in the
app is what closes it. An older desktop app still lets the AM4's tuner go
after about 15 seconds, and the tuner in the app works the same with
either. It makes a reviewed feature do what its words already say, so the
review notes need nothing new. What's New gets one line: "With an AM4, the
tuner on the AM4 itself now stays up until you close the tuner in the app.
Needs the newest desktop app."

**For the next version's notes: the top bar** (24 October 2026). "Can we
list the computer and device it's connected to like this instead of the
word connected? Also have that be the button that can switch what unit it's
connected to?" Since 1.87.60, by update, Play's top bar says the state, the
unit and, under them, the computer ("Live ● AM4 / on raspberry pi 3"), and
tapping it opens the demo's units, Which unit with two computers, or Phone &
computer. It is in the 1.88.0 build and the notes have one line for it; the
startup card and Colors lines were cut to make the room.

### Notes for App Review, 1.88.3 (the next version)

**Not sent: 1.88.3 is not going to the App Store** (25 October 2026, "Wait
till the Bluetooth version"). It stays on TestFlight, and the next App Store
version is 1.89.0, whose notes and What's New carry this block's paragraphs
too, because Apple's reviewer last saw 1.87.11. The block is kept as it was
checked against the app, to be folded into 1.89.0's.

**Written on 24 October 2026 for the next build pair, to paste when it goes
to Apple.** It is the block for 1.88.3 (build 29), which keeps Bluetooth
the developer's; 1.89.0's, which opens it to customers, is in its own
section near the end. It starts from the 1.87.11 block below, with the five
*New since 1.86.83* paragraphs out (Apple has seen them) and one paragraph
for each *For the next version's notes* above, cut to fit: every one
together came to about 5300 bytes, and Apple's box takes 4000. The longer
words for each stay in their paragraphs above, and the Siri page in the app
says the rest, so the notes point at it rather than listing every phrase.
The 2.5.19 pair is in it whole: the Bluetooth code, and the Developer pages.
test/limits.mjs holds it under 3950 bytes with the brackets filled the way
it holds the 1.87.11 block, and to the facts below. The four things to do
every time a block is pasted (under the 1.87.11 block) apply to this one
too, and so does the AM4 tuner paragraph's wait: until Justin has seen it on
his own AM4, What's New leaves that line out.

**The listing goes in with 1.88.3 too** (25 October 2026): a new version
page starts with 1.87.11's text, so on the 1.88.3 page the Description is
replaced with the one under *Description* in *The listing* (not the 1.89.0
one), the Keywords are checked against *Keywords* (no "bluetooth,midi"),
and the Subtitle under App Information is set to the one in *The listing*.
The old Description still promised the tuner, tap tempo, channels and knobs
on a VP4.

```
This app is a remote control for Fractal Audio guitar units, through a computer the unit is plugged into by USB.

Without that hardware, use the demo. It needs no account:

1. Tap "OK" on the card that says the app is independent
2. Tap "Get started"
3. Tap "Got it"
4. Tap "Start free demo"
5. Choose any unit, tap "Play with ...", then "Open Play"

Every screen works in the demo, and nothing in it reaches real hardware. The in-app purchase: in the demo, tap Unlock at the top of the Play screen; Restore a purchase is under the price. For the signed-in screens, use the demo account in App Review Information. It has the full version.

New since 1.87.11:

Siri. Nine App Shortcuts, each phrase with the app's name, like "Scene 3 in Fractal Remote". Settings, then Siri, lists them. Try them on the demo's Play screen. Elsewhere the app says to open Play (a closed app is only opened); Tuner off works anywhere. The links fractalremote://next, /previous, /scene/1 to /scene/8 and /tuner/off do the same. The app gets only the command, never the audio.

Colors. Settings, then Colors, has six looks for the tiles.

Bigger screens. On iPad and an opened iPhone Duo, Play spreads across the wider screen.

Top bar. Play's top bar says which unit, on which computer; tap it to change unit.

AM4. The amp's pedal on Play now switches the amp's boost, saying Boost on or Boost off, on the watch too. The demo's AM4 shows it.

VP4. The app changes a VP4's presets, and its scenes once a number is set on the VP4 (Settings, VP4 scenes & presets, shown only with a real VP4).

Apple Watch. Hold a pedal on the watch to choose its channel. The watch app is now named Fractal Remote.

Screenshots. Feedback and Log (Settings, Troubleshooting) can add up to three screenshots, picked or pasted. Only those are sent; the camera is never used.

Bluetooth. This build contains Bluetooth MIDI code for a feature that lets the phone reach the guitar unit through a Bluetooth MIDI adapter instead of a computer. While it is tested, it is switched on only for the developer's own account. Customers and the review account don't see it in this build, and the app doesn't ask them for Bluetooth permission. If it is offered to customers, that will be in a later version, sent for review with notes that describe it.

Settings also has Developer pages (accounts, sales, messages, giving an account the full version) that open only for the developer's own account; the server checks which account is asking.

Deleting an account (Guideline 5.1.1(v), video 3 below): tap the gear at the top right for Settings, the account card at the top, Delete account, then "Delete my account". It deletes the account and all its data at once. An account that has not bought the full version opens on the purchase page instead of Settings, and Delete account is at the foot of that page. Please try it on a new account, not the demo account. Create account is on the sign-in screen; the code it emails confirms it.

Hardware (Guideline 2.1): video 1 below, filmed on an iPhone, shows a real FM3 from the first pairing through the whole workflow.

Apple Watch: with the demo's Play screen open on the iPhone, open Fractal Remote on the watch and swipe up or down between Scenes, Pedals, Presets and Tuner.

Tested on: iPhone 17 Pro Max, iOS [version]; Apple Watch [model], watchOS [version].

Services the app uses: Supabase (accounts, setlists, the phone-to-computer link), RevenueCat with Apple in-app purchase, Resend (emails), Expo (updates).

Regions: the app works the same in every country.

Videos:
1. FM3 hardware: [FM3 video link]
2. Presets: [presets video link]
3. Deleting an account: [account deletion video link]
```

### What's New in This Version, 1.88.3

App Store Connect → the 1.88.3 version → What's New in This Version.
Written for 1.88.0 and the same for 1.88.3: the iPhone that goes to Apple is
1.88.3 (build 29, 24 October 2026), which is 1.88.0 with Apple's iOS 27 fix
for the Bluetooth pairing screen, and Bluetooth is still the developer's
alone, so nothing a customer sees changed. Build 28 (1.88.0) was never sent
for review, and no 1.88.0 version page was made in App Store Connect, so the
version page is made as 1.88.3. Android stays 1.88.0 (version code 12), whose
notes are below. Plain
words, one change a line, everything since 1.87.11, the version on the App
Store before it, written on 24 October 2026 from the *For the next version's
notes* paragraphs above and the changes since. Apple takes 4000 characters,
and all of it fits. No Bluetooth line (it is still the developer's alone),
and no line for the AM4's tuner staying up until Justin has seen it on his
own AM4 (that paragraph's wait, above).

```
• Siri: say "Scene 3 in Fractal Remote", "Next song in Fractal Remote" and more, with the Play screen open. Settings → Siri lists every command, and how to use them with Shortcuts, the Action button and Back Tap.
• Play's top bar now names your unit and the computer it goes through. Tap it to switch units, or to see Phone & computer.
• On iPad and an opened iPhone Duo, Play spreads across the wider screen.
• New: Settings → Colors, with six looks for the tiles and scenes: Fractal Remote (the app's own colors, which a first launch wears), Match my unit (the colors of your Fractal unit), Footswitch lights, Color-blind safe, Sunlight and Stompbox.
• The app starts in Dark appearance; Settings, under Play screen, has Auto, Light and Dark.
• On an AM4, the amp's pedal on Play now switches the amp's boost, and says Boost on or Boost off, on the Apple Watch too. Turn the amp itself on and off in Edit.
• On a VP4, the app changes presets, and scenes once you set one number on the VP4.
• Apple Watch: hold a pedal to choose its channel. The watch app is now called Fractal Remote.
• Feedback and Log (Settings → Troubleshooting) can add up to three screenshots, picked from your photos or pasted.
• The app opens once on a card saying it is independent of Fractal Audio.
• Next and Previous now show the name of what each will load.
• The tempo box opens with the tempo selected, and has the metronome switch in it.
• Two computers on one account? Which unit shows the unit on each, and switches between them.
• A new account can be confirmed with the code in its email.
• Play says NOT CONNECTED as soon as the link drops, and a tap that can't get through is dropped instead of landing late.
• No unit on the computer you picked? Play says where your unit is, with one tap to switch.
• No computer signed in yet? The app says so, and where to get the computer app.
• The looper's Rec and Play no longer sit under its picture.
```

### Google Play release notes, 1.88.0

Play Console → Test and release → Production → the 1.88.0 release → Edit
release → Release notes (en-US). Play takes 500 characters. The build
reaches Play with none, because EAS cannot send them; if Play will not let
the release be edited while it is in review, leave it, as with 1.87.11.
Android has no Siri, so its line is the links instead.

```
• Play's top bar names your unit and the computer it goes through. Tap it to switch units.
• Feedback and Log can add up to three screenshots from your photos.
• Links for Tasker and similar apps: fractalremote://next, previous, scene/1 to 8 and tuner/off. Settings → Links for Tasker says how.
• Settings → Colors: six looks. The app starts in its own colors, and Dark.
• On an AM4, the amp's pedal switches its boost.
• Tablets and opened foldables get a wider Play screen.
```

### Notes for App Review, 1.87.11

**These are the ones Apple approved with this build,** and the ones the next
version's notes start from.

**Sent and approved: the 1.87.11 build, made from main 3e7ffbf on 11 October
2026 (run 38162666072), not the 10 October build 26, whose first launch still
shows Bluetooth.** Build 26 stays on TestFlight and is never sent for review.
Every later version is a build made from main after 1.87.8 was merged, so it
has the hidden version built in too.

Why: a fresh install runs the copy of the app built into it on its very first
launch, and only takes the latest update on the launch after
(`fallbackToCacheTimeout` is 0 in mobile/app.json, so the app never waits for
an update before it opens). Build 26's built-in copy is the 10 October one,
which shows a BLUETOOTH (BETA) card under Settings → Phone & computer to any
account with the full version, and Apple's demo account has the full
version. So a reviewer installing build 26 can meet Bluetooth on that first
launch, and the paragraph about it below would not be true for them. A build
made from main after 11 October has the hidden version built in, and the
notes below are written for that build. The 1.87.11 pair is that build: one
iOS and one Android, agreed by Justin on 11 October ("Yes spend the
builds").

**This is what went into App Review Information → Notes** for 1.87.11, in
place of the block above. **Apple's Notes box takes 4000 bytes**
(App Store Connect's own reference: "The Notes field can contain up to 4000
bytes"; a dash or an arrow counts as three), and the first draft of these
notes was over 5000, so the block is cut to what the reviewer needs and the
reasons stay out here. It is one line per paragraph, so the box shows
paragraphs rather than lines broken where this file wraps them.

**The three videos are in it, at the end.** On 11 October 2026 the notes as
they stood came to 3897 characters, and the three Google Drive links (the
FM3, presets, and deleting an account) would not fit after them. So the
block was cut again, and a test holds it under 3950 bytes with each Videos
bracket filled in by something as long as a Drive link and each Tested on
bracket by 30 characters, so it fits with the real ones in (about 3835 with
real values). The brackets here stay empty, for the next version to fill.

**And the way to delete a new account is in the deletion paragraph.** The
notes ask the reviewer to try Delete account on a new account, and one that
has not bought opens on the purchase page, with no gear: its Delete account
is at the foot of that page. That used to be said six paragraphs earlier,
under Accounts before buying, so a reviewer following the deletion steps
alone would look for a gear that is not there. The 1.86.83 notes Apple
approved had it in the deletion paragraph, and 1.86.8 was refused under
5.1.1(v), so it is back there. Auto is named by where it is (Settings, under
Play screen), since nothing on that row says Appearance.

```
This app is a remote control for Fractal Audio guitar units, through a computer the unit is plugged into by USB.

Without that hardware, use the demo. It needs only the phone, and no account:

1. Tap "Get started"
2. Tap "Got it"
3. Tap "Start free demo"
4. Choose any unit, then tap "Play with ..."

Every screen works in the demo, and nothing in it reaches real hardware.

The demo is free. An account joins the phone to the user's computer, and carries the full version and their setlists to their other devices.

The in-app purchase: in the demo, tap Unlock at the top of the Play screen. Buying needs no account, and Restore a purchase is the button under the price.

For the signed-in screens, use the demo account in App Review Information. It has the full version.

New since 1.86.83:

Accounts before buying. Anybody can now make an account, before buying: Create account is on the sign-in screen. Making one unlocks nothing. A new account is confirmed from its email before it can be signed in to.

Paying once. With nobody signed in, the purchase page now tells someone who bought on another device to sign in instead of buying again, and the app checks again just before charging, so nothing is charged twice. After a purchase with nobody signed in, the app offers to make an account, since an account is what joins the phone to the user's computer. Nothing is forced: the demo keeps working, and the purchase waits on the phone.

Edit (Beta). Edit, at the bottom of the Play screen, is now marked Beta. Everything it shows works, in the demo too. It is marked Beta because it does not yet cover every block and control of every unit, and a control may not yet move quite the way it does on the unit itself.

Bluetooth MIDI code, switched on only for the developer. This build contains Bluetooth MIDI code for a feature that lets the phone reach the guitar unit through a Bluetooth MIDI adapter instead of a computer. While it is tested, it is switched on only for the developer's own account. Customers and the review account don't see it in this build, and the app doesn't ask them for Bluetooth permission. If it is offered to customers, that will be in a later version, sent for review with notes that describe it.

Appearance. On iPhone, Auto (Settings, under Play screen), which is the default, now follows the phone's own light or dark setting.

Metronome. The volume pop-up (the speaker at the top) now has a metronome on/off switch.

Deleting an account (Guideline 5.1.1(v), video 3 below): tap the gear at the top right for Settings, the account card at the top, Delete account, then "Delete my account". It deletes the account and everything stored under it at once. An account that has not bought the full version opens on the purchase page instead of Settings, and Delete account is at the foot of that page. Please try it on a new account, not the demo account.

Hardware (Guideline 2.1): a video filmed on an iPhone with a real FM3 on screen, from the first pairing through the whole workflow, is video 1 below.

Apple Watch (it comes with the iPhone app): keep the demo's Play screen open on the iPhone, open Fractal on the watch, and swipe up or down between Scenes, Pedals, Presets and Tuner.

Tested on: iPhone 17 Pro Max, iOS [version]; Apple Watch [model], watchOS [version].

Services the app uses: Supabase (accounts, setlists, the phone-to-computer link), RevenueCat with Apple in-app purchase, Resend (emails), Expo (updates).

Regions: the app works the same in every country.

Videos:
1. FM3 hardware: [FM3 video link]
2. Presets: [presets video link]
3. Deleting an account: [account deletion video link]
```

**Bluetooth is in this build, switched on for Justin's account alone.** The
Bluetooth (beta) row on Settings, and the page it opens, are drawn only for
the account that opens his Developer pages, read from the sign-in kept on
the phone (CLAUDE.md, *Bluetooth (beta) is the developer's only*). The
review account is not that account, so in a build made after 11 October the
reviewer is not shown it, and the paragraph above says so instead of telling
them where it is. No video of Bluetooth goes with this version, because that
build does not let the reviewer open it. (Build 26 would, on its first
launch: see the line at the top of these notes. The Hardware paragraph's FM3
video, which is about the computer, still goes.) The AM4's own tuner screen
over Bluetooth, new in 1.87.11, works only over that Bluetooth link, so the
notes say nothing of it either.

**Never switched on for customers by an update.** When it is ready, it goes
in a new store version whose review notes describe it, the way this
section's notes did on 10 October (they are in this file's history), with
the video and the setup guide. Turning
it on for everybody over the air instead, after Apple has reviewed a build
that hides it, is the hidden feature 2.5.19 forbids, and a change to what
the app does that Apple's licence (3.3.1(C)) and Google's rule on features
activated remotely both keep for reviewed versions. **And while a version is in review,** nothing is merged that changes what its
notes describe (the purchase page, Bluetooth, Delete account): from its second
launch, the reviewer's copy runs whatever is on main. Apple has finished with
1.87.11, so nothing waits on Apple now. Whether Google has finished with the
1.87.11 Android build was not known on 12 October, and Google's reviewer takes
updates from main the same way, so keep the same care until Play Console shows
1.87.11 out in production.

**The Developer pages: left out of 1.87.11's notes, in the next ones.**
Justin's own account also has Settings → Developer (accounts, sales,
messages, account help with its Confirm button, What's live). No other
account is shown it, the review account included, and the server checks
which account is asking. They were already there when Apple approved
1.86.83 with nothing said about them, and nobody but Justin can reach them,
so 1.87.11's notes left them out. Since 16 October 2026 2.5.19 says an
app's functionality "should be clear to end users and App Review", so the
next notes say them in the one line Google's App access note already has:
"Settings also has Developer pages (accounts, sales, messages, giving an
account the full version) that open only for the developer's own account;
the server checks which account is asking." (The fourth was added on 25
October 2026: the account help can give an account the full version by
hand, and 2.5.19 wants what a page can do said, not only that it is
there.) If Apple asks, they are the developer's own support tools.

**Four things every time that block is pasted** (done for 1.87.11; the
brackets here are still empty, so the next version needs them again):

- **The three lines Apple's help page asks for.** Fill in the brackets in
  "Tested on" with the iOS version on the iPhone and the watch model and
  watchOS version it was tried with (Settings → General → About on each).
  Apple's 2.1(a) says placeholder text has to be gone before it is sent.
- **The demo account has the full version.** The signed-in screens are
  behind the unlock, so the account Apple signs in with has to have it, or
  the reviewer stops at the purchase page. If that account opens on the
  purchase page, it does not have it yet.
- **The demo account is not Justin's own.** His is the only account that
  shows Bluetooth (beta) and the Developer pages, and those pages show
  customers' email addresses. Sign in once on a phone with the account in
  App Review Information: it opens on Play (saying no computer is signed in
  yet), not on the purchase page; tap the gear, and there is no Bluetooth
  (beta) row under My rig and no Developer section. On Justin's own phone,
  signing out leaves his Bluetooth (beta) off afterwards: it comes back by
  Settings → My rig → Bluetooth (beta) → Connect once he is signed in again.
  Google's App access had the same account until 3 November 2026; it has
  its own now (below).
- **The three video links replace the brackets under Videos,** at the very
  end: the FM3 video (the Hardware paragraph calls it video 1), the presets
  video, and the one of deleting an account (video 3). Each is a Google
  Drive link whose sharing is set to Anyone with the link: Apple's reviewers
  are not signed in to Google, and a link that asks them to is the same as
  no video under 2.1.

**Marked beta, not a beta app.** Guideline 2.2 keeps test versions of whole
apps off the store. A finished app with one feature marked beta is what Edit
(Beta) already is in these notes, and the notes say everything else works
without it. The Edit paragraph keeps its one honest sentence on why it is a
Beta, which matches the note on that screen, and no longer adds "It is still
being improved", which reads as unfinished. And the Bluetooth page, with its
Testing tools (a bench that says "For testing." and offers write checks),
shows only on Justin's own account, so in a build made after 11 October the
reviewer meets neither; the one Bluetooth paragraph in the notes says the code is there and whose it
is, so nothing in the app is undescribed.

### What's New in This Version, 1.87.11

App Store Connect → the 1.87.11 version → What's New in This Version. Plain
words, one change a line, everything since 1.86.83, the version on the App
Store before it. Apple takes 4000 characters, and all of it fits. No Bluetooth
line: since 11 October Bluetooth (beta) is the developer's alone, so What's
New does not announce what customers cannot open. Google Play gets its own
shorter list, under *Google Play release notes* below.

```
• Bought it on another device? The purchase page now says to sign in with that account instead of buying again.
• Paid before you had an account? The app now points you straight to making one, and your purchase goes with it.
• Turn the metronome on and off from the volume pop-up.
• The metronome's flash and click now land on the same beat.
• With an AM4, the tuner can now open on the AM4 itself too, once its Tuner setting has a MIDI number (SETUP > MIDI/Remote > Tuner). Needs the newest desktop app.
• No confirmation email? The app now says to look in Spam, Junk or Promotions.
• On iPhone, Appearance set to Auto now follows your phone's light or dark setting.
• You can now make an account before buying.
• Delete account is also at the bottom of the purchase page.
• Edit is marked Beta while more blocks are added. If anything on it looks wrong, tell us with Feedback in Settings.
• Tap tempo ignores stray taps outside the tempos your unit can use.
• A message about a problem now floats over the screen instead of pushing it down.
• Phone & computer in Settings says in red when the desktop app needs updating.
• Preset names no longer go blank again after Refresh names.
• With the phone's own metronome click on, the screen stays awake on every screen, so the click no longer stops when the phone would have gone to sleep.
• The metronome's flash follows the rounded corners of your screen.
• Scrolling the signal chain sideways on Edit no longer swipes you back to Play.
• The Mac, Windows and Linux icons on Connect a computer open the download page.
• The demo no longer says NO COMPUTER a moment after it starts.
```

### Google Play release notes, 1.87.11

Play Console → Test and release → Production → the 1.87.11 release → Edit
release → Release notes (en-US). Play takes 500 characters. These are the
changes since 1.87.1, the version on Google Play before it (and still the one
there until Google has finished with 1.87.11), and say nothing about
Bluetooth. The build reaches Play with no release notes, because EAS cannot
send them. If Play will not let the release be edited while it is in
review, leave it: release notes are optional, and Google does not turn an
update down for missing them.

```
• Bought it on another device? The purchase page now says to sign in with that account instead of buying again.
• Paid before you had an account? The app now points you straight to making one, and your purchase goes with it.
• Turn the metronome on and off from the volume pop-up. Its flash and click now land on the same beat.
• No confirmation email? The app now says to look in Spam, Junk or Promotions.
• Tap tempo ignores stray taps outside the tempos your unit can use.
```

### The Description with Bluetooth (beta): withdrawn

There was a draft here, for Justin to say yes to, of a Description and
Subtitle that opened "REQUIRES A COMPUTER, OR (IN BETA) A BLUETOOTH MIDI
ADAPTER." and gave Bluetooth a paragraph of its own, in an App Store copy and
a Google Play copy. It was withdrawn on 11 October 2026, when Bluetooth (beta)
went back to Justin's account alone: a listing has to describe the app its
readers get. When Bluetooth goes to customers in a new store version, the
draft is in this file's history (git log -p docs/app-store.md, the commit
that withdrew it), and it is checked again against that version before it is
used.

That version is 1.89.0, and its Description was not taken from the draft:
it is written fresh from the app as it is on 25 October 2026 (the AM4
alone, REQUIRES A COMPUTER still first, as Justin asked, and the computer
said to be the best way), under *1.89.0: Bluetooth (beta) for customers*,
below.

### By hand in Play Console for 1.87.11

None of this needs a build. It is all typed into Play Console, and each part
ends with **Save**, then **Publishing overview → Send changes for review**.
Google usually passes it within a day (and while Managed publishing is on,
around 1.89.0 only, it then waits for **Publish changes**). Do the first two first, at the next
sitting: Google can hold back any update over them, 1.87.11 included, and
whether Google had finished reviewing 1.87.11 was not known on 12 October
2026.

**1. Data safety** (App content → Data safety → Manage). **The four below
are done:** on 24 October 2026 Google Play's public page shows User IDs,
Purchase history, Device or other IDs and App interactions. What is left is
Photos and the Email address purpose, further down. As it was, **still not
done on 11 October 2026:** Google Play's public Data safety page for the app lists
only Email address, Other user-generated content, Crash logs and
Diagnostics. Add these four, each **collected** and **not shared**:

- **Financial info → Purchase history.** Required. For App functionality and
  Analytics. RevenueCat keeps the purchase record, the app reads it every
  time it opens, and RevenueCat's own Play guide says to declare it. Apple's
  label already has it.
- **Personal info → User IDs.** Optional (only for somebody signed in). For
  App functionality and Account management. The account's number goes to
  RevenueCat and with every bug report.
- **Device or other IDs.** Required. For App functionality and Analytics.
  The number RevenueCat makes up for a phone that is not signed in, sent
  every time the app opens, and the number Expo's update check carries for
  that install; Expo's and RevenueCat's dashboards count installs and opens
  by them (25 October 2026: Analytics added for those counts).
- **App activity → App interactions.** Optional (only inside a bug report,
  when Send is pressed). For Analytics. The debug log records the buttons
  pressed.

And, from 22 October 2026 (screenshots in reports), one more, **collected**
and **not shared**:

- **Photos and videos → Photos.** Optional (only the screenshots somebody
  adds to a bug report, up to five, sent when they press Send; three until
  7 November 2026, a number Data safety does not carry; and from 7 November
  2026 the profile photo an account may add, kept with the account, which is
  the same type, optional, for the same purpose, so nothing changes on the
  form). For App
  functionality. Not processed ephemerally: they are kept a week in storage
  (an hour, if their report never arrived), and in the report's email.
- **Photos and videos → Videos.** From 29 October 2026 (the phone's report
  form: "upload a photo or video"). Optional (one video somebody adds to a
  bug report, sent when they press Send). For App functionality. Not
  processed ephemerally: kept a week in storage (an hour, if its report
  never arrived), reached from the report's email by a link that stops
  working when it is deleted.

Email address, already declared, now also answers a report from the
account's own address when nobody typed one: keep App functionality and
Account management ticked for it (tick App functionality: on 24 October
2026 Google's page showed only Account management). Nothing else changes.

Keep **No data shared with third parties**: RevenueCat, Supabase, Resend and
Expo only do their part of the job for the app. In the same form, the
delete-account link is https://fractal.newbold.cloud/privacy.html#delete,
which opens the privacy page at "Deleting your data" (its `id="delete"`,
since 8 November 2026; before that the link was the page's top, and Google
wants the way to delete "prominent and easy to find on the page"). Changing
it is saved under Publishing overview and sent for review there, with no
build.

Leave **Location** out, the same as Apple's answers ("Do not declare location"
above). The country RevenueCat notes is worked out by RevenueCat from the
internet connection, not read from the phone, and the privacy page says so
under "No location". Declaring it here would contradict that page.

**2. App access** (App content → App access → All or some functionality is
restricted → the instruction with the review account, or Add instructions).
Google's reviewer needs the same thing Apple's does: a review account with
the full version for good, with nothing that runs out, or it stops at the
purchase page. Its email and password go in their own boxes.

**Google has its own review account, since 3 November 2026.** It was Apple's
until then. The new one was made for Google alone: it has the full version
for good, it is left out of the setup emails, and it is not Justin's, so it
shows no Developer pages. Its email and password are only in Play Console's
App access boxes, never here, because this repository is public. Apple's
stays in App Store Connect → App Review Information.

GOOGLE'S WAS DELETED FROM INSIDE THE APP ON 12 DECEMBER 2026, 06:47 UTC (the
server's own "Account deleted" email dates it), within the hour of the 3.0.0
build reaching Google Play. Google tries every build on machines of its own,
signed in as that account, and most likely one of them pressed Delete account.
The reviews of 3.0.0 and of the watch passed without it. It was found on 31
December, with 3.0.80 in review: those machines tried the login thirty-five
times and never got in. Only Play Console has its password, which nobody can
read from a cloud session, so GrokBot made it again on the website's own sign-up
the same day (18:08 UTC), and its email was confirmed on the server at 18:51. The
address waited on public.waiting_grants, so it had the full version from its first
sign-in. THE PASSWORD IS PLAY CONSOLE'S: Google's network signed in with it at 20:54
UTC that day, the first 200, and used the app for some seventeen minutes. Both
stores' logins are refused a deletion since then, in the app and on the Accounts
page (REVIEW_LOGINS in delete-account, REVIEW_LOGINS and GOOGLE_REVIEW_LOGIN in
grant-access, by their digests; live on the server the same day).

AFTER EVERY ANDROID SUBMISSION, LOOK WHETHER IT WORKS. Supabase's edge_logs,
an hour or so after the build is sent: requests to /auth/v1/token from Google's
network (`request.cf.asOrganization`), user agent okhttp. A 200 is the login
working; 400s alone are not.

Replace whatever is in "Any other information" now (the 1.87.1 note, if it
was pasted: it described a first-launch Bluetooth card that this build does
not have) with this:

```
This account has the full version.

No hardware? The app has a full demo that needs no account and no gear:
  1. Tap "OK" on the card that says the app is independent
  2. Tap "Get started"
  3. Tap "Got it"
  4. Tap "Start free demo"
  5. Choose any unit, tap "Play with ...", then "Open Play"

Delete account: Settings (the gear, top right) → the account card at the top → Delete account → "Delete my account". A new account, without the full version, opens on the purchase page instead, and Delete account is at the foot of that page. Please try it on a new account, not this one.

This build contains Bluetooth MIDI code for a feature (reaching the guitar unit through a Bluetooth MIDI adapter instead of a computer) that is switched on only for the developer's own account while it is tested. No other account sees it, this one included. That code is why the app declares Nearby devices, and Location on Android 11 and older, where Android needs it to find a Bluetooth device; it never reads where the phone is. They are asked for only after Connect is tapped on the Bluetooth page, which this account cannot open. If it is offered to everyone, that will be in a later version, sent for review with a description of it.

Settings also has Developer pages (accounts, sales, messages, giving an account the full version) that open only for the developer's own account; the server checks which account is asking.
```

If the box will not take all of it, drop the last paragraph first. If it is
still too long, use this short version instead:

```
This account has the full version. No hardware? Demo, no account needed: OK on the independent-app card → Get started → Got it → Start free demo → any unit → Play with ... → Open Play

This build has Bluetooth MIDI code for a feature switched on only for the developer's own account while it is tested; this account never sees it. It is why Nearby devices (Location on Android 11 and older) is declared. They are asked for only after Connect on the Bluetooth page, which this account can't open.
```

The Bluetooth paragraph is the same disclosure as Apple's notes, in
Android's words, and says the one thing Apple's does not have to: why the
manifest declares Nearby devices (and Location on Android 11 and older),
and when they are asked for. The 1.87.1 note said the first launch after an
install or a Play update could still show a BLUETOOTH (BETA) card. That was
true of the 1.87.1 build, whose built-in copy was made on 10 October; the
1.87.11 build carries the hidden version inside it, so it never shows the
card, and 1.87.11 is the build Google's reviewer now has.

**A risk to know about: permissions the listing gives no reason for.** The
manifest (1.87.1's, and 1.87.11's, which is the same) declares Nearby
devices, and Location up to Android 11, while
nothing in the listing promotes a feature that needs them: the Description
says nothing about Bluetooth, because customers cannot open it. Google asks
that declared permissions serve something the app offers, and could flag
that. Nothing in the listing changes for it now. If Google does flag it,
there are two ways out, and the choice is Justin's:

- **A build without the Android Bluetooth permissions.** That moves the
  fingerprint, so it is a new build for both phones, one iOS and one Android
  slot, and Bluetooth stops working on Android for his phone too until it
  comes back.
- **Listing Bluetooth, once customers have it.** Only in the version that
  opens it to them, never before (*Never switched on for customers by an
  update*, above).

I would wait: answer Google with the App access note above if they ask, and
take the build only if they insist.

**3. The listing** (Grow users → Store presence → Store listings → the default
listing), any time: nothing in it waits for 1.87.11 now. Checked on 11
October 2026, the live listing had two faults below, in the short
description and the trademark line; checked again on 15 October, both had
been put right on Play, and what it still lacked was the VP4 line (the last
one). Since 18 October 2026 it also lacks Fractal Audio's sentence near the
top, the new short description, and a screenshot set without the FM3
photograph, each below. Google reviews the listing along with a
build, so the next one is cheapest done in the same sitting.

- **Short description:** the one under *Google Play: short description*,
  which starts "Requires a computer" in ordinary letters and, since 18
  October 2026, ends "Not made or supported by Fractal Audio." That second
  half is new and is still to be pasted.
- **The welcome-screen screenshot.** One of the phone screenshots is the
  walkthrough's old first screen, with the FM3 product photograph and
  "CONTROL YOUR FRACTAL FROM YOUR PHONE", which is exactly what Fractal's
  letter asks not to be used (*Screenshots*, above). Delete it; the other
  three are enough. Look in the 7-inch tablet, 10-inch tablet and
  Chromebook boxes and at the feature graphic too, and take out any copy of
  that screen there.
- **Full description:** the Description at the top of this file. It says
  nothing about Bluetooth, because customers cannot open it. It once said
  Bluetooth (beta) could take the computer's place, partly so that the
  Nearby devices permission 1.87.1 declares matched something the listing
  promoted; the App access note above now says why that permission is
  declared and when it is asked for instead, and the risk that leaves is
  named under it.
- **The trademark line** in the second paragraph has to be the one in this
  file, which names the VP4 and Fractal Audio, with Fractal's sentence
  before it (18 October 2026: "independently developed", "supported by",
  "LLC"). Play had the old one, at the end, since before 15 October 2026;
  delete that paragraph at the end when pasting the new one up top. The
  live App Store page still says "FM3, FM9, Axe-Fx and AM4 are trademarks
  of their respective owner" and leaves the VP4 out; it goes right with the
  next version, which brings this Description.
- **The VP4 line** under SUPPORTED UNITS (15 October 2026). The live
  listing still says "FM3, FM9, Axe-Fx III, AM4 and VP4." and promises all
  five presets, scenes, channels, the tuner and tap tempo. Paste the whole
  Description once the computer app that changes a VP4's presets and scenes
  is out, since the VP4 line says it does.

**4. Old testing tracks** (Test and release → Testing → Closed testing, and
Internal testing). Google Play's public page for the app lists the camera,
USB storage and "draw over other apps" among its permissions, and neither
1.87.1 nor 1.87.11 asks for any of them (the camera was taken out in
1.86.8, the other three in 1.87.1), while the privacy page says the camera is never
used. The likeliest reason is an old release still live on a testing
track, which Google's page counts too. Everything is production now ("I
don't do any close testing anymore"), so pause any testing track that still
has a release live. Once 1.87.11 is processed, App bundle explorer → 1.87.11
→ Permissions should show none of the three.

---

## 1.89.0: Bluetooth (beta) for customers

**The next App Store version, on both phones, and the one that opens
Bluetooth (beta) to customers on every unit** (rewritten on 25 October
2026). Three things decided it:

- "Wait till the Bluetooth version" (when asked whether to send 1.88.3 to
  the App Store with Bluetooth still hidden). So 1.88.3 stays on
  TestFlight, and 1.89.0 is the first App Store version since 1.87.11: its
  Apple notes and What's New say what is new since 1.87.11, the 1.88.3
  block's paragraphs folded in, and the listing changes held for 1.88.3
  (Description, Keywords, Subtitle) go in with it. On Google Play, 1.89.0
  follows 1.88.0 (version code 12).
- "I also dont want to only turn Bluetooth on only for the AM4 I want it
  built out for all users ... I just want to submit with notes for users
  that Bluetooth is in beta and some features might not work as expected.
  And make it super easy for all users to submit bugs and feedback."
- "I don't wanna wait for the FM3 test. Just get it built and pushed to
  Apple. as long as there's warnings for user that it's in beta and
  they're free to test it and submit feedback, but it might not work
  properly." And: "I'm curious why the VP4 is not listed? ... it uses the
  same architecture as the AM4."

So 1.89.0 opens Bluetooth (beta) to everybody with the full version, on the
AM4, FM3, FM9, Axe-Fx III and VP4. It opens by the version built into the
copy (`BLUETOOTH_FROM_STORE` in mobile/src/lib/ble-rule.js, set in the
build pull request, and every unit keyed to it, `UNITS_FROM_STORE`), never
by an update (CLAUDE.md, *It is switched on for customers*). Every block
here but the last (Google's location question, for 2027) is pasted on the
day 1.89.0 is sent (Google Play's Description later still, on the day its
rollout reaches everybody), and none of it before: until then every copy in
a customer's hand was reviewed with notes that say customers are not shown
it.

**What a customer gets, which every text below says and no more.** Each
line is the app as it is on 25 October 2026:

- **Where:** Settings → My rig → Bluetooth, and on the screen that
  waits for a computer, "No computer? Use Bluetooth". Only with the
  full version (a purchase or a grant, never "the store cannot be
  reached": `mayDriveBluetooth`), and only on a phone or tablet that can do
  Bluetooth MIDI. On Android that is a device with both MIDI and Bluetooth
  LE (FractalBleMidiModule.kt `supported()`), so a device or emulator
  without them never shows it.
- **Which units:** all five the page offers (`CUSTOMER_UNITS`), in that
  order: AM4, FM3, FM9, Axe-Fx III, VP4. The AM4 and (since 26 October
  2026, with a U2MIDI Pro) the FM3 have run it, from an iPhone and an
  Android phone. The FM9, Axe-Fx III and VP4 say "Not tried yet" under
  their names and "Not tried on the … yet" wherever else they are read,
  with the report button. The FM3's warning (FM3_NEVER) is drawn whenever
  it is picked: the U2MIDI Pro, never the WIDI Master or the C2MIDI Pro,
  which got very hot on it and did not work. Everybody is told under step
  1 to use the U2MIDI Pro on an FM3.
- **No longer called a beta** (26 October 2026: "I also think we're ready
  to get the Bluetooth out of beta so remove anything that says beta on it
  for Bluetooth"). The note under the rows on the Bluetooth page, drawn on
  every visit, says where it has been tried, and the one-tap **Report a
  Bluetooth problem** is straight under it ("It works on my unit" among
  its answers), with Report this beside every fault line.
- **The two ways, the computer first:** `BLUETOOTH_WAYS` in
  shared/bluetooth-gear.mjs, "There are two ways to connect. The computer
  is the best one. Bluetooth needs no computer, but it has more lag
  and fewer features." It is said on the page, the row, the waiting
  screen's button and the purchase page.
- **What it does:** presets, scenes, effects on and off, channels, tempo and
  the tuner. No editing or saving, no looper, volume button, unit metronome
  click or Footswitches page, and about 30 feet of range (the page's *What's
  different from USB*). On a VP4, presets and scenes only, by the two MIDI
  messages a foot controller sends, and nothing read back (VP4_OVER_BLUETOOTH):
  no effects, names or tuner, and nothing to check a preset or scene landed.
- **What it asks:** nothing touches Bluetooth before Connect is tapped. On
  an iPhone or iPad, Connect asks to use Bluetooth and opens Apple's own
  Bluetooth MIDI screen; on Android it asks for Nearby devices (Location on
  Android 11 and older) and looks for ten seconds.
- **What it needs:** parts sold separately, by other companies: a CME WIDI
  Uhost and a CME C2MIDI Pro, plus two Type-A MIDI to 3.5 mm adapters
  (LOOTOOLS) for an AM4 or VP4, and a USB charger or power bank. The View
  on Amazon buttons open plain amazon.com pages with no tracking, and the
  app earns nothing from them.

**Not one word of Android in Apple's texts** (2.3.10: "don't include names,
icons, or imagery of other mobile platforms"). The notes, What's New, the
Description and the keywords below name no other platform, and the
Description, which both stores share, names neither phone: it says where
Bluetooth was tried by the unit and the parts, not the phone.

### The guideline pass for 1.89.0 (25 October 2026)

Read against https://developer.apple.com/app-store/review/guidelines/,
"Last Updated: October 16, 2026", and Apple's news since 1.87.11 (12
October 2026): the guidelines update of 16 October (2.5.19 on hidden or
dormant features, moved out of 2.3.1; 2.3.14 on creative assets), the
licence agreement of 13 October, iPhone Duo (5 October: its screenshots are
required from April 2027, not now), and the age-rating questionnaire's
social media questions, which must be answered on any update. Against what
1.89.0 does, and what was done about each. **The day's pass on submission
day still runs** (step 11), against the guidelines as they are then.

- **2.1 (completeness, hardware).** A hardware feature needs a video of the
  hardware: video 4, on a real AM4. The FM3 has run it too since 26 October
  2026 (with a U2MIDI Pro); the other three units have never been on
  the other end, so the notes say so outright rather than leave a reviewer
  to find it, and say the computer way is complete and unchanged. Risk
  left: a reviewer may ask for a video on another unit. Nobody here has one.
- **2.2 (betas).** "Demos, betas, and trial versions of your app don't
  belong on the App Store." 1.87.11's notes dropped "It is still being
  improved" because it read as unfinished (*Notes for App Review, 1.87.11*),
  and "Edit (Beta)" was refused once. Bluetooth was marked beta in his
  words until 26 October 2026, when he took it out of beta ("remove
  anything that says beta on it for Bluetooth"): no store text and nothing
  on the app's Bluetooth page says beta from 1.89.2. One gap an update
  cannot close: build 30 runs the copy built into it on its first launch
  after an install, which still says "Bluetooth (beta)" and "Bluetooth is in
  beta", until its first update has downloaded (usually by the next launch),
  and that only the AM4 has run it, with no parts for an FM3. A reviewer
  who opens it once may see that beside notes that say otherwise: older
  wording on one launch, not a hidden feature, and the next launch has the
  update.
- **2.3.1(a) and 2.5.19 (every feature described, nothing hidden).** The
  Bluetooth paragraph names every unit and says which have been tried, the
  VP4's presets-and-scenes-only, the report button, and where everything
  is. What only the developer's account sees (the Developer pages, the
  testing tools) is its own paragraph. No unit is held back for his account
  any more, so no unit is named there.
- **2.3.1(a), the other half (promoting what it does not offer).** No text
  says Bluetooth works on a unit it has not run on: they say "offered on"
  and "tried on the AM4 and the FM3", and the app says "Not tried yet" on the
  unit's own button. The VP4 is promised presets and scenes only.
- **2.3.10 (other platforms).** None named in Apple's texts; the
  Description, shared with Google, names neither phone. Held by
  test/limits.mjs.
- **2.3.12 (What's New).** Bluetooth first, then everything since 1.87.11.
- **2.3.7 (keywords).** `bluetooth,midi` only; never `cme` or `widi`.
- **1.4 (physical harm).** New on this pass: "If your app behaves in a way
  that risks physical harm, we may reject it." The FM3 is offered while the
  one cable tried on it ran very hot. The app never sends anybody a part for
  an FM3, warns in red before any pick and whenever the FM3 is picked, and
  tells every untried unit's owner to feel the cable in the first minute.
  Nothing the app sends makes an adapter hot; it is the jack. Said here so
  it is known, not because a guideline names it.
- **3.1.1 (in-app purchase).** Bluetooth is part of the one unlock, bought
  through Apple; nothing new to buy in the app. The parts are physical goods
  sold by others, used outside the app (3.1.3(e)), linked as plain pages with no affiliate code.
- **4.1(c) and 5.2.1 (trademarks).** Unit names in plain text, the
  trademark line in the Description, no logo or artwork. CME and LOOTOOLS
  are named only as the makers of parts, with SELLERS_LINE under them.
- **5.1.1(i) (privacy policy).** public/privacy.html now lists the one-tap
  Bluetooth report and what it carries, and the table row gains the
  computer app's version, how the app is connected and the last fault
  (with the log only). Bluetooth: "From version 1.89.0 it is in the app for
  everyone with the full version." Justin's label rows for the report
  details stay as they are (Diagnostics, linked, not tracking).
- **5.1.1(v) (account deletion).** Unchanged, in the notes, video 3.
- **5.1.2 (data use).** Bluetooth goes from the phone to the adapter,
  through no server; a report is sent only on a tap. Nearby devices and
  Location are asked for only on Connect.
- **Agreements.** The licence update of 13 October 2026: Justin accepts it
  in App Store Connect → Business before Add for Review (step 11).

### Notes for App Review, 1.89.0

App Store Connect → the 1.89.0 version → App Review Information → Notes.
*New since 1.87.11*: the 1.88.3 block's paragraphs cut to one line each
(they are in its own block, above, in full), then Bluetooth, which is most
of the space. Every line that said the app works only through a computer is
made true: the opening line, the Hardware line (video 4 is Bluetooth) and
the Services line (Bluetooth goes through no server). Three things a
reviewer would trip over are said outright: nothing is picked on the
Bluetooth page at first and Connect stays dimmed until a unit is, so the
steps say to tap AM4 first; the demo with no account has no Bluetooth (the
row waits for the full version), so it is found signed in; and with no
adapter Apple's screen finds nothing and the page says so, which is not a
fault. The developer-only paragraph is 2.5.19's: everything his account
sees and the review account does not.

test/limits.mjs holds it to 3950 bytes with the brackets filled the way the
1.87.11 block's are, to four videos, to every unit customers are offered
(`CUSTOMER_UNITS`), to the beta sentence in Justin's words, and to the
labels the Bluetooth page and Settings really draw. One paragraph a line,
as before.

```
This app is a remote control for Fractal Audio guitar units, through a computer the unit is plugged into by USB, or, new in this version, through a Bluetooth MIDI adapter plugged into the unit, with no computer.

Without that hardware, use the demo. It needs no account:

1. Tap "OK" on the card that says the app is independent
2. Tap "Get started"
3. Tap "Got it"
4. Tap "Start free demo"
5. Choose any unit, tap "Play with ...", then "Open Play"

Every screen but Bluetooth works in the demo, and nothing in it reaches real hardware. The in-app purchase: in the demo, tap Unlock at the top of Play; Restore a purchase is under the price. For signed-in screens, use the demo account in App Review Information, which has the full version.

New since 1.87.11:

Bluetooth, part of the full version, offered on the AM4, FM3, FM9, Axe-Fx III and VP4: with a Bluetooth MIDI adapter on the unit, the app controls it with no computer: presets, scenes, effects, channels, tempo and the tuner, with no editing or saving (a VP4: presets and scenes only). It is not in the no-account demo. Signed in with the demo account: tap the gear at the top right for Settings, then Bluetooth under My rig. On that page, tap AM4 under "1 · Pick your unit" first (Connect stays dimmed until a unit is picked), then tap Connect. Only then does the app ask for Bluetooth permission, and Apple's Bluetooth MIDI screen opens. With no adapter it finds none, and the page says no adapter was connected. Video 4 below shows it working: filmed on an iPhone signed in with the demo account, on a real AM4. Tried so far on the AM4 and the FM3; the FM9, Axe-Fx III and VP4 each say on the page that they have not been tried yet, and Report a Bluetooth problem sends a report in one tap. View on Amazon opens amazon.com pages for parts other companies make and sell; the app earns nothing from them.

Also new: Siri App Shortcuts (Settings, then Siri; it gets only the command, never audio), Settings, then Colors, a wider Play on iPad and iPhone Duo, the unit named in Play's top bar, the AM4 amp pedal as its boost, VP4 presets and scenes through the computer, and up to three screenshots in Feedback and Log (never the camera).

Only on the developer's own account: Settings' Developer pages (access, sales, accounts, messages, Bluetooth testing tools and the like). No other account is shown them, the demo account included.

Deleting an account (Guideline 5.1.1(v), video 3 below): Settings (the gear, top right), the account card at the top, Delete account, then "Delete my account"; it deletes the account and its data at once. An account without the full version opens on the purchase page instead, with Delete account at its foot. Please try a new account (Create account, on the sign-in screen).

Hardware (Guideline 2.1): video 1 below, on an iPhone with a real FM3, shows the computer way from pairing through the whole workflow. Video 4 shows Bluetooth with a real AM4.

Apple Watch: open Fractal Remote on the watch with the demo's Play open on the iPhone.

Tested on: iPhone 17 Pro Max, iOS [version]; Apple Watch [model], watchOS [version].

Services the app uses: Supabase (accounts, setlists, the phone-to-computer link), RevenueCat with Apple in-app purchase, Resend (emails), Expo (updates). Bluetooth goes from the phone straight to the adapter, through no server.

Videos:
1. FM3 hardware: [FM3 video link]
2. Presets: [presets video link]
3. Deleting an account: [account deletion video link]
4. Bluetooth with an AM4: [Bluetooth video link]
```

**Four things every time this block is pasted** (the 1.87.11 list, as it
stands for 1.89.0):

- **The three lines Apple's help page asks for:** the brackets in "Tested
  on", from Settings → General → About on the iPhone and the watch the
  build was tried on.
- **The demo account, on TestFlight build 30.** Signed in with the account
  in App Review Information, it opens with the full version, a Bluetooth
  row under My rig, and on that page all five units to pick, the FM9,
  Axe-Fx III and VP4 marked not tried. The testing tools are on the
  Developer pages since 1.89.3, so Settings has no Developer section
  and nothing on the Bluetooth page says testing. If the row is not there,
  stop: the notes would send Apple to something it cannot find. (Its log's
  head says "store copy: 1.89.0 · Bluetooth for customers: open".)
- **The four video links** replace the brackets under Videos, the fourth
  being video 4 below. Each is a Google Drive link shared as Anyone with the
  link.
- **The day's guideline pass** (CLAUDE.md, *Before anything goes to
  Apple*): the guidelines as they are that day, Apple's news posts since
  the pass above, and every URL in the app and the listing answering, the
  setup guide the Bluetooth page opens among them.

### What's New in This Version, 1.89.0

App Store Connect → the 1.89.0 version → What's New in This Version.
Everything a customer sees that changed since 1.87.11, Bluetooth first, in
Justin's terms: two ways, the computer still the best one, Bluetooth with
more lag and fewer features, in beta. Then the 1.88.3 list, which never
reached the App Store. 2.3.12 wants the bigger changes listed, and this is
the biggest since launch. Apple takes 4000 characters, and no other
platform is named. The Apple Watch fill line is there because the build
pull request applies docs/pending/watch-fill.patch; if it did not, that
line comes out. The AM4 tuner line still waits for Justin to see it hold on
his own AM4 (*For the next version's notes: the AM4's own tuner stays up*,
above).

```
• New: Bluetooth, offered on the AM4, FM3, FM9, Axe-Fx III and VP4. With a Bluetooth MIDI adapter plugged into your unit's MIDI jacks, the app controls it with no computer: presets, scenes, effects on and off, channels, tempo and the tuner (on a VP4, presets and scenes). There are now two ways to connect, and the computer is still the best one: Bluetooth has more lag and fewer features, with no editing or saving. So far it has been tried on the AM4 and the FM3, and Report a Bluetooth problem, on its page, sends us a report in one tap. It is part of the full version, and the adapter parts are sold separately, by other companies. On the Bluetooth page (Settings → My rig → Bluetooth), How to connect my Bluetooth device shows every way to hook up your unit, simplest first, with what to buy and how it plugs in.
• No computer signed in yet? The app now offers Bluetooth as the other way.
• No signal at a gig? The app no longer stops on the sign-in screen when your sign-in has run out.
• Siri: say "Scene 3 in Fractal Remote", "Next song in Fractal Remote" and more, with the Play screen open. Settings → Siri lists every command, and how to use them with Shortcuts, the Action button and Back Tap.
• Play's top bar now names your unit and the computer it goes through. Tap it to switch units, or to see Phone & computer.
• On iPad and an opened iPhone Duo, Play spreads across the wider screen.
• New: Settings → Colors, with six looks for the tiles and scenes: Fractal Remote (the app's own colors, which a first launch wears), Match my unit (the colors of your Fractal unit), Footswitch lights, Color-blind safe, Sunlight and Stompbox.
• The app starts in Dark appearance; Settings, under Play screen, has Auto, Light and Dark.
• On an AM4, the amp's pedal on Play now switches the amp's boost, and says Boost on or Boost off, on the Apple Watch too. Turn the amp itself on and off in Edit.
• On a VP4, the app changes presets, and scenes once you set one number on the VP4.
• Apple Watch: hold a pedal to choose its channel. On an AM4 or a VP4, the scenes and pedals fill the watch's page. The watch app is now called Fractal Remote.
• Feedback and Log (Settings → Troubleshooting) can add up to three screenshots, picked from your photos or pasted.
• The app opens once on a card saying it is independent of Fractal Audio.
• Next and Previous now show the name of what each will load.
• Scene names on Play are as big as their tiles have room for.
• The tempo box opens with the tempo selected, and has the metronome switch in it.
• Two computers on one account? Which unit shows the unit on each, and switches between them.
• A new account can be confirmed with the code in its email.
• Play says NOT CONNECTED as soon as the link drops, and a tap that can't get through is dropped instead of landing late.
• No unit on the computer you picked? Play says where your unit is, with one tap to switch.
• The looper's Rec and Play no longer sit under its picture.
```

### Description, from 1.89.0 (App Store and Google Play)

The *Description* at the top of this file, with four changes and nothing
else: one sentence after REQUIRES A COMPUTER, which stays first, as Justin
asked; the demo paragraph's last sentence and HOW IT WORKS's first, which
said the computer is the only way; and a BLUETOOTH (BETA) section after HOW
IT WORKS, which opens on `BLUETOOTH_WAYS` word for word. Fractal Audio's
sentence and the trademark line stay the second paragraph, SUPPORTED UNITS
and the VP4 line are unchanged (they are about the computer way, and the
Bluetooth section says what a VP4 gets over Bluetooth), and the parts are
named in plain words, with who makes them and that the app earns nothing
from the links. Within both stores' 4000 characters (test/limits.mjs).

On the App Store it goes in with 1.89.0 (Apple changes it only with a
version, and anybody reading it can get 1.89.0 that day, by downloading it
or updating by hand, even while the phased release holds back the copies
that update by themselves). On Google Play it is pasted on the day the
1.89.0 rollout reaches everybody (*Submission day*, step 17), not with the
release and not before: until then most Android customers, new ones
included, are given 1.88.0, which has no Bluetooth row, and Google's own
staged-rollout page says "If your app update requires changes to the store
listing, we recommend updating your store listing after your release rolls
out to 100% of users." Once it is live, the risk named under *By hand in
Play Console for 1.87.11*, permissions the listing gives no reason for, is
closed: the listing now promotes what Nearby devices is declared for.

The block below is kept as the record of what went in with 1.89.0, never
as a source: the next version's Description starts from the live one (*Not
"requires a computer" any more*, at the top of this file). Its BLUETOOTH
section's sentence "So far it has been tried on the AM4 and the FM3: ..."
stays here only as that record, and goes into no later Description, since
no store text says what has been tried (31 October 2026). Its SUPPORTED
UNITS VP4 line is today's words (2 November 2026), not 1.89.0's, because
test/limits.mjs holds that paragraph to the *Description* at the top.

```
REQUIRES A COMPUTER. Your Fractal unit plugs into a Mac, Windows or Linux computer with a USB cable, and that computer runs the Fractal Remote desktop app (get it at fractal.newbold.cloud/downloads). Your phone controls the unit through it, so the computer has to stay on and connected while you play. There is also Bluetooth, with more lag: see below.

Fractal Remote is independently developed and is not affiliated with, endorsed by, or supported by Fractal Audio Systems, LLC. “Fractal Audio”, “Axe-Fx”, “FM3”, “FM9”, “AM4” and “VP4” are trademarks of Fractal Audio Systems, LLC, used here only to say which hardware this app works with.

Fractal Remote turns your phone into a remote control for your Fractal Audio rig. Switch presets and scenes, turn blocks on and off, change channels, tune up and tap tempo, without walking back to your unit. Build a setlist for tonight and step through it with two big buttons you can hit in the dark.

SUPPORTED UNITS
FM3, FM9, Axe-Fx III and AM4, and the VP4 in part.
On a VP4, the app turns effects on and off, changes presets, and changes scenes once you set one number on the VP4 itself. It changes presets and scenes with the same MIDI messages a foot controller sends. Knobs, the tuner, tap tempo, channels and saving don't work on a VP4 from the app yet. The app can't show the names of a VP4's presets, except the one it is on, or whether its effects are on or off, yet. On a VP4, Previous and Next go through a setlist or your starred presets, not slot by slot.

TRY THE DEMO, FOR AS LONG AS YOU LIKE
The demo is the whole app running against a simulated unit. Nothing is cut short and nothing expires. The demo needs no hardware and no computer. Controlling your real unit needs the computer described at the top (or Bluetooth).

WHAT IT DOES
• Switch any of your presets, by name, in slot order or from a setlist
• Scenes, with the names your unit already uses
• Turn blocks on and off, and pick channels A to D
• Open a block and change its real parameters on real knobs
• Tuner, with the note and how far off you are
• Tap tempo, with the tempo on the button
• Setlists and starred presets, kept with your account across devices
• Colors that can match your Fractal unit (Settings → Colors), so you find things by looking

HOW IT WORKS
A phone needs something between it and your Fractal unit, and the best one is the desktop app. It runs on your Mac, Windows PC or Linux computer, holds the USB cable, and your phone talks to it. Get it at fractal.newbold.cloud/downloads.

Once the two are paired, the phone works from anywhere: the same room, the far side of the stage, or a different building.

BLUETOOTH
There are two ways to connect. The computer is the best one. Bluetooth needs no computer, but it has more lag and fewer features. It is offered on the AM4, FM3, FM9, Axe-Fx III and VP4: with a Bluetooth MIDI adapter on the unit's MIDI jacks, your phone controls it directly, with presets, scenes, effects on and off, channels, tempo and the tuner, within about 30 feet (on a VP4, presets and scenes only). No editing or saving, and no looper. It is part of the full version. So far it has been tried on the AM4 and the FM3: on the AM4 with a CME WIDI Master, or a CME WIDI Uhost and C2MIDI Pro cable (each with two Type-A MIDI to 3.5 mm adapters), and on the FM3 with a CME WIDI Uhost and a CME U2MIDI Pro cable. The parts are sold separately, by other companies (CME, LOOTOOLS, Eldraqth and Anker); Fractal Remote has nothing to do with them or with Amazon, and gets nothing from the app's links to them. Never plug the C2MIDI Pro or a WIDI Master into an FM3: both got very hot on one. What to buy and how to plug it in: Settings → My rig → Bluetooth.

ONE PAYMENT, LIFETIME UNLOCK
Controlling real hardware is a single purchase. It unlocks the full app on every device you own, forever, including every future update, on all supported Fractal units (on a VP4, what SUPPORTED UNITS says). No subscription.
```

### Keywords, from 1.89.0

App Store only, with 1.89.0: the keywords above with `bluetooth,midi` on
the end, 95 of 100 characters. Never `cme` or `widi`: they are another
company's names and say nothing about this app, which is the packing
2.3.7 warns against.

```
guitar,amp,fm3,fm9,axefx,am4,vp4,preset,scene,setlist,tuner,rig,stage,pedalboard,bluetooth,midi
```

### Google Play release notes, 1.89.0

Play Console → the 1.89.0 release → Release notes (en-US). Within Play's
500 characters (test/limits.mjs; 496 since 26 October 2026): the changes
Android customers see since 1.88.0, Bluetooth first, and last the tablet
line for docs/pending's tablet-turns, logbox-android and shrink-resources
(applied in the build pull request). The block was already at 498 by then,
so the tablet line went in with the Bluetooth line and the sign-in line
made shorter, saying the same things. This time they go in before Google's review,
because the release is made by hand (*Submission day*, below) rather than
by EAS, which cannot send them.

```
• New: Bluetooth, on the AM4, FM3, FM9, Axe-Fx III and VP4 (a VP4: presets and scenes). With the full version and a Bluetooth MIDI adapter, no computer is needed. The computer is still the best way: Bluetooth has more lag and fewer features, with no editing or saving. Tried so far on the AM4 and the FM3. Report problems in one tap.
• No signal? The app no longer stops at sign-in.
• Android tablets and foldables now turn sideways.
```

### Google Play App access, 1.89.0

App content → App access → the instruction with the review account → "Any
other information", in the same sitting as the release, in place of the
1.87.11 note: on 1.89.0 every sentence of that note's Bluetooth paragraph
stops being true. The same review account, with the full version. Three
things Google's reviewer would otherwise miss: the row is there only on a
device with both MIDI and Bluetooth LE, so a device or emulator without
them, which a review may well run on, shows none; Connect stays dimmed
until a unit is picked; and with no adapter, it looks for ten seconds and
says "No adapter found", which is not a fault. And where a new account
deletes itself: it opens on the purchase page, not Settings, as Apple's
notes say. The video is the same video 4 Apple gets (filmed on an iPhone:
nothing in Google's rules asks for an Android one, and Justin takes Android
by update, not by installing the APK).

```
This account has the full version.

No hardware? The app has a full demo that needs no account and no gear:
  1. Tap "OK" on the card that says the app is independent
  2. Tap "Get started"
  3. Tap "Got it"
  4. Tap "Start free demo"
  5. Choose any unit, tap "Play with ...", then "Open Play"

Delete account: Settings (the gear, top right) → the account card at the top → Delete account → "Delete my account". A new account, without the full version, opens on the purchase page instead, and Delete account is at the foot of that page. Please try it on a new account, not this one.

Bluetooth, new in this version and part of the full version: the phone controls an AM4, FM3, FM9, Axe-Fx III or VP4 with no computer (a VP4, presets and scenes only), through a Bluetooth MIDI adapter plugged into the unit's MIDI jacks. It has been tried on the AM4 and the FM3 so far, and each other unit says so. Signed in with this account: Settings (the gear, top right) → My rig → Bluetooth. The row is there only on a device that has both MIDI and Bluetooth LE, so a device or emulator without them does not show it. On the page, tap AM4 under "1 · Pick your unit" first (Connect stays dimmed until a unit is picked), then Connect. Only then does Android ask for Nearby devices (Location on Android 11 and older, where Android needs it to find a Bluetooth device); the app never reads where the phone is. With no adapter, it looks for ten seconds and says No adapter found. A video of it working on a real AM4: [Bluetooth video link]

Only on the developer's own account: Settings has Developer pages (access, sales, accounts, messages, Bluetooth testing tools and the like). No other account sees them, this one included; for the Developer pages, the server checks which account is asking.
```

If the box will not take all of it, drop the last paragraph first. If it is
still too long, paste the short one instead:

```
This account has the full version. Demo, no account: OK on the independent-app card → Get started → Got it → Start free demo → a unit → Play with ... → Open Play

Bluetooth on AM4, FM3, FM9, Axe-Fx III, VP4: Settings → My rig → Bluetooth, only on devices with MIDI and Bluetooth LE. Tap AM4, then Connect: only then is Nearby devices asked for (Location on Android 11 and older), never to read location. Video: [Bluetooth video link]. Developer pages, testing tools: developer's only.
```

### Video 4: Bluetooth with an AM4 (Justin films it)

Apple's rule for an app that needs hardware (2.1) is a video, not a screen
recording, of the app on a real iPhone as it pairs with the hardware and
works it. The reviewer has no AM4 and no adapter, so this video is the only
way they see Bluetooth do anything. Google's reviewer gets the same link.

**When:** on TestFlight build 30 (1.89.0), once it is on your iPhone, and
before 1.89.0 is sent to Apple.

**Before you start:**

- Delete the app and install it again from TestFlight. That way the
  iPhone's "use Bluetooth" question comes up in the video, as it will for
  the reviewer.
- Then sign in with the review account (the one in App Review Information),
  not yours. The video then shows exactly what a customer gets: all five
  units to pick, the FM9, Axe-Fx III and VP4 marked not tried, and no Testing
  tools. It also proves the new version opens
  Bluetooth for a customer.
- Film with a second phone or a camera, in one take, with the iPhone's
  screen readable. Not a screen recording.
- Keep anything else with Fractal's name or logo out of the shot: no box,
  poster, sticker or Fractal web page. The AM4 itself is the one exception,
  and only in a private review video like this one (CLAUDE.md: the review
  videos are the one place a real unit is seen).

**What to film, in this order:**

1. **The plugs first.** Start on the AM4 and the parts: the WIDI Uhost,
   with the C2MIDI Pro's USB-C plug in its left-hand socket and the charger
   in its right-hand one, and the C2MIDI Pro's black plug in the AM4's MIDI
   IN and its white plug in MIDI OUT, through the two 3.5 mm adapters. Hold
   the shot long enough to read the jacks. If your plugs go in differently
   from the app's steps, film yours, and say so: the app's steps and the
   guide change to match what works.
2. On the iPhone: the gear for Settings, then Bluetooth (beta) under My rig.
3. Tap **AM4** under "1 · Pick your unit", then **Connect**.
4. The iPhone asks to use Bluetooth: tap **Allow**.
5. Apple's Bluetooth screen opens. Tap the Uhost, wait until it says
   Connected, then tap **Done**.
6. Back on the Bluetooth page, it says it is connected and the AM4 is
   answering.
7. Go to Play. Change a preset, then a scene, then turn an effect off and
   on, turning the camera to the AM4 each time so the change shows on the
   unit.
8. Back in Settings → Bluetooth (beta), tap **Stop using Bluetooth**.

A minute or two is plenty. Afterwards, sign out and back in with your own
account, and turn Bluetooth on again on the Bluetooth page: signing out
turns it off.

**Sharing:** upload it to Google Drive, then Share → General access →
**Anyone with the link**. Apple's reviewers are not signed in to Google, and
a link that asks them to sign in is the same as no video. **Never make it
public**: not YouTube, not the website, not the store listing, not social
media. It is a private link for the two reviewers, and nothing else.

Paste the link in place of `[Bluetooth video link]` in the Apple notes and
in Google's App access note.

### Submission day for 1.89.0, step by step

In order. The steps marked **Justin** are his (App Store Connect, Play
Console, his phones); the rest are pull requests and runs on GitHub. Only
step 7 spends builds, and it waits for his yes, as every build does.

**A. Any day before the build**

1. **Justin: App Store Connect → App Privacy**, the rows owed since 22
   October (*App Privacy*, above): add Photos or Videos and Customer Support,
   add Device ID (App Functionality and Analytics, not linked), and tick Analytics on Purchase History and
   User ID (Email Address needs no change). Any day: Publish takes effect
   at once and needs no version. Bluetooth adds nothing to the label:
   nothing it touches leaves the phone.
2. **Justin: Macs and Apple Vision Pro.** App Store Connect → the app →
   Pricing and Availability. Unless it was switched off, the App Store also
   offers the iPad app on Macs with Apple silicon and on Apple Vision Pro,
   and Bluetooth (beta) would open there too. Nobody has tried the app on
   either, Bluetooth or not. Look for "iPhone and iPad Apps on Apple Silicon
   Mac" and the Apple Vision Pro setting beside it, and choose:
   - **Untick both.** Nobody new gets the app on a Mac or a Vision Pro.
     Costs no build and no review. My pick.
   - **Leave them.** The first customer on a Mac is the first test, and
     nothing in the notes or the listing says a Mac was tried.
3. **Justin: Play Console → Publishing overview → Managed publishing →
   on.** From then on nothing Google approves goes live until he presses
   Publish. It has to be on before the Android build reaches Google, and it
   also catches a run 1 started with the Send box ticked by mistake:
   Android would still reach Google's review too early, but no customer
   would get it. (If 1.88.0 is still in review when it goes on, 1.88.0
   waits for his Publish too.) **So when Google approves 1.88.0, go to
   Publishing overview and press Publish changes straight away**, and if
   1.88.0 already shows under Changes ready to publish when Managed
   publishing goes on, press it now, before step 4. Step 4 needs 1.88.0 on
   your Android phone from Play, and step 5 means 1.88.0 is live, not only
   approved.
4. **Justin's logs**, from his iPhone on 1.88.3 and his Android phone on
   1.88.0, with "store copy: 1.88.3" and "store copy: 1.88.0" at the top
   (CLAUDE.md: the threshold is set only once these are seen).
5. **Both stores have finished with the version they have:** Apple with
   nothing in review and nothing waiting at Pending Developer Release (one
   version in review at a time, and an approved one left at Pending
   Developer Release keeps the + in step 13 from making 1.89.0; 1.88.3 is
   never sent: "Wait till the Bluetooth version"), Google with 1.88.0 live
   in Production,
   not waiting under Changes ready to publish (no new Android release while
   one is in review).

**B. The build, after Justin's yes**

6. **GitHub: the build pull request**, merged right before the build:
   version 1.89.0, `BLUETOOTH_FROM_STORE` set to '1.89.0' on both phones,
   every patch in docs/pending applied (watch-fill, tablet-turns,
   logbox-android, shrink-resources). Its fingerprint moves on both phones
   and the watch, so it waits for the yes like a build and is never merged
   on green alone; from its merge on, no update reaches TestFlight's 1.88.3
   or Play's 1.88.0, which keep the last update made before it until they
   take 1.89.0 from the store. CLAUDE.md's build rule already says 1.89.0 is built with
   the Send box unticked and the iPhone sent by a second run (25 October
   2026), so a session that reads only CLAUDE.md does not send Android to
   Google's review with nothing in.
7. **GitHub: mobile.yml, run 1, the build pair.** Actions → mobile → Run
   workflow, from main:
   - Which platform to build: **all**
   - Which eas.json build profile: **production**
   - Send it to TestFlight, and to Google Play production (everyone), when
     it finishes: **unticked**
   - Skip building; send the last build that succeeded: unticked
   - Publish a JS update instead of building: unticked

   One iPhone and one Android build slot, and nothing is sent anywhere:
   both builds wait on Expo's servers. **This is the one build whose Send
   box stays unticked.** Ticked, it sends Android straight to Google's
   review, before its release notes and App access note are in, and, were
   Managed publishing off, from there to every Android customer the moment
   it is approved. mobile/eas.json is not changed for
   it: Android goes by hand (step 14), which is the one way the release
   notes go in before the review.

   What was done instead (26 October 2026, run 40257649461): the box was
   ticked, Justin's call ("I don't want managed publishing on in Android.
   Just do it."), so Android went straight to Google Play production with
   Managed publishing off and the iPhone to TestFlight (build 30) with no
   run 2, and Justin still adds build 30 to the 1.89.0 version for review
   in App Store Connect.
8. **GitHub: the ledger row**, in the first pull request after the build is
   started: 1.89.0, one and one, "Bluetooth (beta) for customers", and
   `OPENED_AT` in test/ledger.mjs (docs/expo-builds.md says how).
9. **GitHub: mobile.yml, run 2, the iPhone to TestFlight**, once expo.dev
   shows the iOS 1.89.0 build finished:
   - Which platform to build: **ios**
   - Which eas.json build profile: **production**
   - Skip building; send the last build that succeeded: **ticked**

   No slot: it sends the build that already exists, and it becomes
   TestFlight build 30. Not before the build has finished: until then "the
   last build that succeeded" is 1.88.3 (build 29), already on TestFlight.
   **Never with all or android** for 1.89.0: Skip building sends Android to
   Google's review straight away too, the same as the ticked box in run 1.

**C. Justin, on TestFlight build 30**

10. Signed in with the review account: the Bluetooth row under My
    rig, all five units on its page (AM4, FM3, FM9, Axe-Fx III, VP4), the
    FM9, Axe-Fx III and VP4 marked not tried, the FM3's warning when it is
    tapped, and the note with Report a Bluetooth problem under it, with no
    "beta" anywhere, and nothing that says testing (the testing tools are
    on the Developer pages since 1.89.3); and the log's head says "store copy: 1.89.0 · Bluetooth for customers:
    open". Then video 4 (above).

**D. Submission day**

11. **The guideline pass** (CLAUDE.md, *Before anything goes to Apple*),
    against the guidelines as they are that day, and what it found said to
    Justin in plain words before he sends anything. The pass of 25 October
    2026 is written above (*The guideline pass for 1.89.0*); on submission
    day it is run again from there, and only what has changed since is
    new. On 25 October 2026 they say "Last Updated: October 16, 2026", the
    update that added 2.5.19 (hidden or dormant features), which the
    developer-only paragraph of the notes answers. And App Store Connect → Business (and the banner at the
    top of developer.apple.com/account): if an agreement is waiting to be
    accepted, such as the licence agreement update Apple posted on 13
    October 2026, Justin accepts it first, or Add for Review and Submit in
    step 13 can be refused.
12. **GitHub: the website, merged before anything is sent**, in words that
    are true both before and after approval. Done with the 1.89.0 texts (25
    October 2026), in the pull request that opened every unit: check on the
    day that each still says it:
    - **bluetooth-guide.html**, the page the app's Full setup guide button
      opens, which a reviewer may well tap: Bluetooth is in the app
      from version 1.89.0, with the full version, on the AM4, FM3, FM9,
      Axe-Fx III and VP4, tried on the AM4 and the FM3; if Settings
      has no Bluetooth row, update the app from the store; and the
      Settings → My rig path. It stays unlisted (noindex) until the live
      day.
    - **privacy.html**, both stores' Privacy Policy URL: from version 1.89.0
      Bluetooth is in the app for everyone with the full version, and
      earlier versions show it only on the developer's own account; an
      iPhone or iPad asks only to use Bluetooth; Nearby devices, and
      Location on Android 11 and older, as it says now.
      And **Report a Bluetooth problem**, on the Bluetooth page
      (and from Report this beside a fault there and on Play's fault card,
      Report a problem under Play's pill, and Report a Bluetooth problem on
      the waiting screen), which today's page does not cover: one tap on an answer sends a bug report at once, with the
      answer tapped, the line that was on screen, this session's log and
      the runs before it, and, when the app is connected to a computer,
      the computer's own record. The log can be read first (See what is
      sent, on that screen), and a report goes without it only by "Write
      it out, or add a screenshot", which is the Feedback form with its
      log switch. And while the app is on Bluetooth, the head of every
      log that is sent (any bug report with its log: this one, the
      Feedback form, Send logs to developer) and of Copy Logs also says
      the unit picked, the unit that answered instead, whether Bluetooth
      is off, not allowed or blocked on the device (Screen Time, or
      whoever manages it), and the adapter by its name, never its
      address; and, for a unit other than the AM4 and the VP4, how each command is
      sent and the Program Change channel. A report from this screen (or
      Write it out from it) says the same even when it is sent with
      Bluetooth off.
      And the table's "App version, your unit, your OS, screen size" row,
      which leaves out the computer app's version and the link, and, on a
      report that carries the log, the last fault the screen showed
      (`lastError`). The phone and the website both send that last fault
      only with the log since 25 October 2026 (mobile/src/lib/reports.js
      and src/lib/reports.js sendReport, apartFromLog): never with a
      suggestion, or with a bug report whose log is turned off.
    - **support.html**, the App Store's Support URL, which a reviewer
      checking the listing's links reads: one sentence after "The phone
      doesn't talk to the unit directly, which is why there is a computer
      in the middle.", saying "From version 1.89.0, the app can also
      connect to your unit with no computer, by Bluetooth through an
      adapter; the computer is still the best way, and Bluetooth has more
      lag and fewer features." The rest of its
      rewrite waits for the live day (step 18).
    - **Not yet** /bluetooth (bluetooth.html), which says the app has no
      Bluetooth: until the live day that is true of every copy a customer
      can get.
13. **Justin: App Store Connect.**
    1. The + beside iOS App → 1.89.0 (or, if 1.88.3 was skipped, the page
       made for it, renamed 1.89.0).
    2. Build: **30** (1.89.0).
    3. What's New, Description and Keywords: the 1.89.0 blocks above. The
       subtitle and the promotional text stay as they are.
    4. App Review Information → Notes: the 1.89.0 block, with the Tested on
       brackets and the four video links filled in. The review account's
       email and password as before.
    5. Version Release: **Manually release this version**, so it waits at
       Pending Developer Release for step 15. And Phased Release for
       Automatic Updates: **Release update over 7-day period using phased
       release**, the iPhone's twin of Android's 20% (step 14). Once
       released, iPhones that update by themselves get it a share at a time
       (1% the first day, then 2, 5, 10, 20 and 50%, and everybody on the
       seventh); anybody can still download it new or update by hand from
       the first day, so the listing is never ahead of what a customer can
       get. While it runs it can be paused (the plan below). After a few
       quiet days, **Release to All Users** ends it early.
    6. Add for Review, then Submit.
14. **Justin: Play Console, in one sitting**, Managed publishing on since
    step 3:
    1. expo.dev → Fractal Remote → Builds → the Android 1.89.0 production
       build → **Download**. It is an .aab file: the same file EAS would
       have sent, signed the same way.
    2. Test and release → Production → **Create new release** → upload the
       .aab. The release name fills itself in (1.89.0, version code 13).
       Release notes: the 1.89.0 block above. Rollout: **20%** (see below).
       **Save**, not send.
    3. App content → App access → the review account's instruction → Any
       other information: the 1.89.0 note. **Save**.
    4. Data safety: no change for Bluetooth. Check its privacy policy link
       still answers.
    5. The store listing: **no change today.** The Full description and the
       short description stay as they are until the rollout reaches
       everybody (step 17).
    6. Publishing overview → Changes not yet sent for review: the release
       and App access, both → **Send changes for review**. If anything else
       is listed there, it would go out with them: stop and ask.

    **Rollout, a choice, and the listing follows it:**
    - **20% first, then everybody after three quiet days.** My pick. If
      something goes wrong early, four in five Android customers never got
      it, and Halt rollout stops it with no build (the plan below): the twin
      of the iPhone's phased release (step 13.5). The listing changes only
      once the rollout reaches everybody (step 17), as Google's own
      staged-rollout page advises: "If your app update requires changes to
      the store listing, we recommend updating your store listing after
      your release rolls out to 100% of users." Google picks the 20% at
      random, new installs included, so a listing that offered Bluetooth on
      the first day would sell it to people who are given 1.88.0, which has
      no Bluetooth row. For those few days the listing says less than the
      app does, which is the safe way round.
    - **Everybody at once.** The listing goes in this same sitting (step
      17's Full description moved here, and sent with the release), so app
      and listing always match. Halt rollout still works on a release that
      is fully out (Google, answer/16285429: new installs, and anyone not
      yet on 1.89.0, are given 1.88.0 instead; copies already on 1.89.0 keep
      it), but by then most customers who update by themselves have it.

    Either way, Android's live day is the day it reaches everybody.

**E. Each store's live day**

15. **Both stores approve, then both go out in the same hour.** Apple
    approves: it waits at Pending Developer Release (step 13.5); do not
    release it yet. Google approves: it waits under Changes ready to
    publish (Managed publishing, step 3). **Release only once both have
    approved**, then, in the same hour: App Store Connect → the 1.89.0
    version → **Release This Version** (the 7-day phased release starts),
    Play Console → Publishing overview → **Publish changes** (the 20%
    starts), and the iPhone's pull request in step 18 merged. Why together:
    if either store says no to Bluetooth, no customer on either phone has
    it yet, so "both wait" stays a choice that costs nothing extra (the plan
    below). What it costs: iPhone customers wait for however long Google's
    review takes, usually a few days.
16. **Justin: Play Console → Publishing overview → Managed publishing →
    off**, right after that Publish. Raising the rollout from 20% to
    everybody does not need it on (Google lets a rise to 100% through
    either way). Left on, every later Android release and listing change
    would pass Google's review and then sit under Changes ready to publish,
    reaching nobody, the next build pair included.
17. **Justin: Android's 100% day**, after three quiet days at 20% (if
    everybody at once was picked, both of these were done in step 14, and
    the 100% day is step 15's):
    1. Test and release → Production → the 1.89.0 release → raise the
       rollout to **100%**.
    2. Grow users → Store presence → Store listings → the default listing
       → Full description: the 1.89.0 Description. The short description
       stays. **Save**, then Publishing overview → **Send changes for
       review**. With Managed publishing off, it goes live as soon as
       Google passes it, usually within a day.
18. **Done for both stores on 30 October 2026**, in one pull request, once
    the App Store's listing and Google Play both showed 1.89.3 (the
    version that went in, in 1.89.0's place): /bluetooth, support.html,
    the guide listed, and store-versions.json at 1.89.3 on both.
    **GitHub, a pull request for each store as it goes live**, the iPhone
    the hour it is released (step 15), Android on its 100% day (step 17):
    - /bluetooth (bluetooth.html) becomes the real page, naming only the
      store or stores that are live, and links the guide.
    - support.html: "The phone doesn't talk to the unit directly" becomes
      the two ways, the computer first, with help through Justin's own
      channels and nobody else's.
    - bluetooth-guide.html: the noindex comes off (with the first of them).
    - public/store-versions.json: that store's number to 1.89.0 (ios once
      it is Ready for Distribution, android once it has rolled out to
      everybody), that day and not before.
    - CLAUDE.md's lines on which copies show Bluetooth to customers.
19. **The setup emails' Bluetooth paragraph**, only once 1.89.0 is live in
    both stores (Android at 100%): supabase/README.md, *Bluetooth in the
    emails, from 1.89.0*. Emails off, the function redeployed, Justin
    reads the sample, emails on.
20. **The promotional text:** Actions → store-text → Run workflow, **Write
    it** ticked, once 1.89.0 is released (a version in review keeps its own
    copy of the paragraph, and that copy can be empty). Since 30 October
    2026 it opens on the two ways, not REQUIRES A COMPUTER (see
    *Promotional text*).

### If Bluetooth has to be switched off, or Apple says no to it

Written down before the day, because two of these cost a build and the
first launch of a copy decides more than an update can. Two facts sit under
all of it:

- **A fresh install's first launch runs the copy built into it**
  (`fallbackToCacheTimeout` is 0 in mobile/app.json), and build 30's has
  the threshold set. So no update can make a 1.89.0 copy keep Bluetooth
  closed from its very first launch: only another build can.
- **Once a 1.89.0 copy reached customers, the threshold is not moved by an
  update in the ordinary way** (CLAUDE.md, and the `OPENED_AT` pin in
  test/ledger.mjs): it would take a reviewed feature away from the copies
  Apple and Google approved with it, and customers would lose it mid-gig.

**While Apple is reviewing it:**

- **Apple asks a question, or wants a better video or clearer notes.** Answer
  in App Store Connect, with a new video link if asked. No build.
- **Apple wants different words in the listing** (What's New, the
  Description, the keywords). Change them in App Store Connect. No build.
- **Apple wants different words in the app**, for instance no "(beta)" under
  2.2 (Apple accepted Edit (Beta) in 1.87.11, so this is unlikely). The
  words go out as an update, with no build, but the reviewer sees them only
  after a restart: the first launch after the update is out still runs the
  words the device already had, whether build 30 is a fresh install (then
  the words built into it: *Two facts*, above) or the copy already on their
  device, and the update comes in from a later launch. So the reply to Apple
  says how to see the change, for example: "The new words come as an app
  update. Open the app and wait about ten seconds. When 'A new version is
  ready' appears, tap Restart now, or close the app fully and open it again.
  The change shows from then on." A build only if Apple wants the change in
  the build itself.
- **Apple says no to Bluetooth itself.** First, if it reads like a
  misunderstanding (the reviewer could not find the row, or thought the
  empty Apple screen was a fault), reply with the steps and video 4, or ask
  the App Review Board. No build. If Apple still says no, no customer on
  either phone has Bluetooth yet (step 15 releases the two only once both
  have approved), so the choice is:
  - **Both phones wait for Bluetooth.** Android's 1.89.0 is taken back out
    of Play's queue, the day Apple's no is final, in this order:
    1. Publishing overview: move the 1.89.0 release and the App access
       change back to "Changes not yet sent for review", whether they are
       still in review or already under Changes ready to publish (Google's
       help, answer/9859654, says approved changes can be moved back there).
    2. Test and release → Production: discard the 1.89.0 draft release, or
       replace it with the closed Android build.
    3. App content → App access: paste the 1.87.11 note (*By hand in Play
       Console for 1.87.11*) back in. With 20% first the store listing was
       never changed; if everybody at once was picked and the 1.89.0
       Description went in, paste the Description at the top of this file
       back in too. Do this before anything else is sent for review or
       published.

    **Never leave approved changes waiting under Changes ready to
    publish:** Publish puts out everything listed there, and changes saved
    for later come back with the next send, so the next Publish for anything
    else would put Bluetooth out on Android after Apple refused it. Then one
    new iPhone build, 1.89.1 or later, goes to Apple with the threshold back
    to null and the 1.88.3 notes' disclosure paragraph. One iPhone slot, and
    an Android one unless the 1.89.0 release was discarded (replacing it
    needs the closed Android build). Setting the threshold back is allowed
    here, and only here, because no copy that opens it ever reached a
    customer; it is the three deliberate edits docs/expo-builds.md describes
    (the row's marker, `OPENED_AT`, the threshold), with the reason written
    in. On the website, only the guide, the privacy page and support.html
    said "from 1.89.0", and they go back to what they said before. My pick:
    it keeps the two phones the same, and every page true.
  - **Android goes ahead without the iPhone.** Android's 1.89.0 is
    published with Bluetooth; one iPhone build with the threshold null on
    iOS alone. One iPhone slot, and the two phones disagree: the setup
    emails, the guide and /bluetooth have to say which phone, and the
    ledger test, which refuses an opening on one phone alone, is changed
    first, on purpose, saying why.

**While Google is reviewing it:** the same, in Play Console. Words in the
listing, the release notes or App access change there, with no build; words
in the app go as an update, with the same restart line in the reply. If
Google says no to Bluetooth itself, the Android release is not published,
and Apple's approved 1.89.0 waits unreleased at Pending Developer Release
(step 15 holds it until both have approved), so the same choice is made the
other way round:

- **Both wait.** App Store Connect → the 1.89.0 version → cancel the pending
  release, so the version reads **Developer Rejected**. App Store Connect
  takes no other build or version for review while 1.89.0 sits at Pending
  Developer Release, so this comes first. Then one Android build and one
  iPhone build, the threshold back to null on both (the same three
  deliberate edits), with the 1.88.3 notes' disclosure paragraph for Apple
  and the 1.87.11 App access note for Google, and Android's 1.89.0 taken out
  of Play's queue as above. One slot each.
- **The iPhone goes ahead alone.** Apple's 1.89.0 is released with
  Bluetooth, and Android's 1.89.0 is never published. One Android build
  follows with the threshold null on Android alone: the ledger test, which
  refuses an opening on one phone alone, and `OPENED_AT`'s android value are
  changed first, on purpose, saying why, and the setup emails, the guide,
  /bluetooth and support.html say "iPhone only". One Android slot.

If the iPhone had been released before Google decided (not what step 15
says), only the second would be left: "both wait" would then be the
emergency threshold update, which this plan keeps for a unit at risk, not
for a refusal.

**After it is out, if something goes wrong** (a unit or a cable harmed, the
way the FM3's cable ran hot, or a crash on connect):

1. **Words, the same day, no build:** a warning on the Bluetooth page by
   update (words are an update), the same on the guide and /bluetooth, and
   the promotional text through store-text (Write it) if it is serious.
   Help stays Justin's own channels.
2. **Android:** Play Console → Production → **Halt rollout**. No build, at
   any share. At 20%, customers who have 1.89.0 keep it and nobody new gets
   it, and the listing, never changed, stays as it is. Google can halt a
   release that is fully out too (answer/16285429): new installs, and
   anyone not yet on 1.89.0, are given 1.88.0 instead, and copies already
   on 1.89.0 keep it; then the Description at the top of this file goes
   back into the listing the same day. A halted 1.88.0 copy no longer takes
   updates: the build pull request moved both phones' fingerprints, so it
   keeps the last update made before that merge, and gets no fix by update
   until another build reaches it.
3. **Apple:** if 1.89.0 is approved but not yet released, do not release
   it. No build. While the 7-day phased release is running (step 13.5), App
   Store Connect → the 1.89.0 version → Phased Release for Automatic
   Updates → **Pause Phased Release** stops automatic updates to 1.89.0. It
   costs no build. Pauses can add up to 30 days in all, and resuming carries
   on from the day it stopped. A pause does not stop new downloads or
   people who update by hand, and once the rollout reaches everybody (or
   Release to All Users is clicked) the only halt left is taking the app
   off sale, which ends the phased release for that version for good.
4. **Bluetooth closed on the 1.89.0 copies, an emergency step only,** with
   Justin's say-so and only when a unit is at risk: an update that moves the
   threshold above 1.89.0 closes it on every 1.89.0 copy from the launch
   after it downloads. It costs no build, but it changes what a reviewed
   version does, so it is the three deliberate edits again (the tests fail
   on it otherwise, as they should), the setup emails' paragraph is
   switched off and redeployed the same hour, and a store version follows,
   a build pair whose notes and What's New say Bluetooth is off and why. A
   fresh install's first launch still opens it until that version is out.
5. **One unit closed on the 1.89.0 copies, the same emergency step,** for
   one unit at risk (a unit that freezes, an adapter that runs hot on it)
   while the rest stay open. Every unit is keyed in `UNITS_FROM_STORE`
   (mobile/src/lib/ble-rule.js), and once the opening row is written
   `OPENED_AT.units` in test/ledger.mjs pins the five, so this too is
   deliberate edits: that unit keyed to a later store version, and taken
   out of `OPENED_AT.units`, with the reason in the pull request. The
   page then stops offering it, and a copy left on it goes back to the
   computer at the next launch (lib/bluetooth allowBluetooth, the unit
   cleared). A store version follows whose notes say so. A fresh install's
   first launch still offers it until that version is out.

| What happens | What it costs |
|---|---|
| Apple or Google asks a question, or wants other words in the store | Nothing: answer, or change it in the console |
| Other words in the app | An update, no build, as long as the reply tells the reviewer to restart once. A build only if Apple wants the change in the build itself |
| Apple says no to Bluetooth, and still no after a reply | One iPhone build (and Android's 1.89.0 taken back out of Play's queue) |
| Google says no to Bluetooth, and still no after a reply | One Android build (and, for both to wait, an iPhone one, once the pending release is cancelled) |
| Trouble after release: a warning | An update and the website, no build |
| Trouble after release: Android halted | No build to halt it: Halt rollout, at 20% or after it is out (halted before 100%, the listing keeps the old Description). But the 1.88.0 copies left behind take no update made since the build pull request, so a fix for them is a build |
| Trouble after release: iPhone paused | Nothing: Pause Phased Release, while it is still phasing (automatic updates only) |
| Trouble after release: Bluetooth closed for customers | An emergency update, then a build pair to say so |

### Later: Google's question about location (from 27 January 2027)

Nothing to do for 1.89.0. Today Play's location form is only for location in
the background, which the app never uses. Google's preview of its next
policy (answer/16909972, read on 25 October 2026) says that from 27 January
2027 "Apps that request device location permissions ... will be subject to
a developer console declaration process", and that precise location goes
only to apps that cannot make do with the approximate one. The app asks for
precise location on Android 11 and older alone, only when Connect is tapped
on the Bluetooth page, because Android 10 and 11 give an app no Bluetooth
LE scan results without it. On Android 7 to 9 approximate location would
do, but the one permission line in the manifest (ACCESS_FINE_LOCATION up to
Android 11) and the one request in FractalBleMidiModule.kt cover every
version below 12, so the answer says so rather than claim otherwise. When
Play Console asks, this is the answer:

```
Fractal Remote asks for precise location only on Android 11 and older, and only when the user taps Connect on its Bluetooth page, because Android 10 and 11 return no Bluetooth LE scan results to an app targeting Android 10 or newer without ACCESS_FINE_LOCATION; approximate location is not enough there. On Android 9 and older, where approximate location would be enough, the same single permission declaration applies. It uses it only to find the user's own Bluetooth MIDI adapter, and never reads, stores or sends where the device is. On Android 12 and newer it uses BLUETOOTH_SCAN with neverForLocation and asks for no location at all.
```

**Before it is sent, one question to settle:** Google may push back on
Android 7 to 9, where precise location is more than the scan needs. If an
Android build comes before January for another reason, it can ask for
approximate location below Android 10 instead (ACCESS_COARSE_LOCATION up
to Android 9, ACCESS_FINE_LOCATION only for 10 and 11, and the module's
request to match), and the Android 9 sentence comes out of the answer.
Otherwise the answer goes as it is, saying it plainly.

If Google refuses it, the way out is an Android build that drops Location
and hides Bluetooth (beta) on Android 11 and older: Android's fingerprint
alone moves, so it is one Android slot.

---

## The seven-day free trial (approved 7 November 2026)

"Okay, let's get the seven-day trial built out." One free trial per account,
ever, and one per device (the install number the update check already
sends, kept only as a salted hash), of everything the full version gives on
that copy, with the player's own rig. Play says "Trial: 3 days left ·
Unlock" (on the last day "Trial ends today · Unlock"); day 8 is back to the
purchase page with setlists and settings kept; buying at any time ends it
for good. The demo stays free, unlimited and needs no account, as before.
The length is `TRIAL_DAYS` in shared/trial-rule.mjs. A trial stands in for
the purchase and nothing else: `BLUETOOTH_FROM_STORE`, `UNITS_FROM_STORE`
and `EDIT_FROM_STORE` gate exactly as they did (test/trial.mjs holds it).

### How each copy starts one

- **iPhone and iPad.** Apple's guideline 3.1.1: an app that is not a
  subscription may offer a free time-based trial only as a Non-Consumable
  in-app purchase at price tier 0, named like "7-Day Trial". So the button
  buys that free item through RevenueCat (Apple's own sheet, $0), and the
  `trial` function starts the trial from the moment it was bought, once it
  sees the item on the account in RevenueCat. A test purchase (RevenueCat's
  `environment: "sandbox"`: App Review's test Apple IDs, TestFlight) starts
  it from the tap instead, so a reviewer whose test Apple ID bought the item
  while the item was in review is not told it has had its trial already
  (8 November 2026); a real purchase keeps its own date. Until the item
  exists in the store, the button does not show at all (lib/purchases `findStoreTrial`),
  so the code ships safely before Apple approves the item.
- **Android, the website and the computer app.** No store item: the `trial`
  function starts it on request. Google Play allows a free trial of a
  one-time unlock done in the app.

### App Store Connect: the free item

Made by GitHub, with the App Store Connect key the builds already use:
Actions → **iap-trial** → Run workflow. Unticked, it only reads and says
what it would make. **Make it** ticked makes every part below that is
missing (the item, its English words, the Free price, its countries and the
review picture) and leaves what is there alone, so running it twice changes
nothing. **Send for review** ticked also sends it to Apple, once it is
complete (scripts/iap-trial.mjs, which reads this table and the notes
under it, so the two cannot disagree). By hand it is My apps → Fractal
Remote → Monetization → In-App Purchases → +, with the same values.

| Field | Value |
| --- | --- |
| Type | **Non-Consumable** |
| Reference Name | `7-day Trial` |
| Product ID | `trial_7day` (exactly; it is `TRIAL_PRODUCT_ID` in shared/trial-rule.mjs) |
| Price | **Free** (price tier 0), all countries |
| Availability | all countries the app is sold in |
| Family Sharing | off |
| Localization (English (U.S.)) Display Name | `7-day Trial` (3.1.1's own naming, "XX-day Trial"; Apple takes 30 characters) |
| Localization Description | `Try the full version free for 7 days.` (Apple takes 45 characters) |
| Review screenshot | `docs/iap/trial-7day-review.png`: the purchase page showing "Start 7-day free trial" and the words under it, 1290×2796 (an iPhone screenshot size, no transparency) |
| Review notes | below |

Review notes for the item:

```
A free 7-day trial of the full version, offered under guideline 3.1.1 as a Non-Consumable at price tier 0. Before it starts, the purchase page says how long it lasts (7 days), what stops when it ends (connecting to the player's own rig, until they unlock the full version), and what the full version costs after ($9.99, one-time, nothing charged automatically). One trial per account and one per device. The trial reached version 1.89.3 in the app's update, so on a fresh install the very first launch can open without the button while the update downloads: if the purchase page has no "Start 7-day free trial", tap Restart now on the "A new version is ready" note, or close the app fully and open it again. To see it: sign in with a NEW account (not the review account, which has the full version) and tap "Start 7-day free trial" on the purchase page.
```

It can be sent on its own, with no new app version: Apple takes a second
Non-Consumable alone once one has been approved and the app has an approved
version (App Store Connect Help, "Submit an In-App Purchase"), and the full
version's item is both. Send for review checks that before it sends. The
other way is to attach it to the next version for review (the version page
→ In-App Purchases and Subscriptions → select `7-day Trial`), which puts the
trial inside a reviewed build but needs that build. Either way, send it only
once the App Privacy label's Device ID row says Linked (below), and an hour
or more after Make it, the time Apple says a new item can take to reach the
store a reviewer's copy asks.

### RevenueCat

0. **Project settings → General → Restore behavior: Transfer to new App
   User ID**, RevenueCat's default, left as it is (Justin's call, 7 November
   2026). That day Justin made a new account on an iPhone whose Apple ID had
   bought the full version for another account (justinnewbold@mac.com),
   tapped Start 7-day free trial, and buying the free item sent the Apple
   ID's history across: the new account came out with the full version and
   the old one without it. Transfer MOVES a purchase and never copies it, so
   only one account has it at a time, and "if it's only a problem with new
   accounts, we shouldn't have much to worry about, as I don't think anyone
   with an unlocked account is gonna try to do a free trial. I'm just doing
   it for testing purposes." The other setting, Keep with original App User
   ID, would also stop a customer who made a second account by mistake from
   bringing the purchase across with Restore. The trial says plainly when the
   Apple ID's own purchase arrives ('apple-id-owns' in shared/trial-words.mjs:
   on this account now, no trial, and gone from any other account). To put
   mac.com's purchase back: sign in to it on that iPhone and tap Restore a
   purchase. Should the setting ever be Keep, any other account on the same
   Apple ID or Google account is refused with receipt_already_in_use, which
   the app already says in plain words on Buy, Restore and the trial
   (lib/purchases `otherAccountWords`). A purchase made with nobody signed in
   (RevenueCat's anonymous id) follows the first account signed in to under
   either setting.
1. Product catalog → Products → + New → App Store app → identifier
   `trial_7day`, type Non-Consumable.
   Leave it **NOT attached to the `full` entitlement**, and to no entitlement at all. On `full` it would make a
   free item the full version, for good; the server reads the item from
   the customer's purchases instead.
2. Optional: Offerings → the current offering → + Package → identifier
   `trial`, product `trial_7day` (App Store). The app finds the item in an
   offering first and by its id otherwise, and never sells it as the unlock
   (`theUnlockIn` leaves it out).
3. Nothing to change in the webhook: it re-reads `full` only, and the free
   item does not move it.

### Supabase (in this order)

Done on 7 November 2026, before #808 was merged: the migration applied, and
`trial`, `entitlement` and `grant-access` deployed from the branch. The
salt secret was not set then; until it is, `trial` hashes with its built-in
salt, which works the same (the install numbers it hashes are random, so a
known salt gives nobody a way back to one). Set it before the first trial
is started, or never: changing it later lets every device that has had a
trial take another.

1. Apply `supabase/migrations/20261107_trials.sql` (the trials tables,
   `start_trial`, `trial_of`, `owner_trials`, and `is_entitled` with a
   running trial in it, so the relay opens for one).
2. Edge Functions → Secrets: `TRIAL_DEVICE_SALT`, a long random string, set
   once and never changed.
3. Deploy `trial` (new; verify JWT on), then `entitlement` (adds `trial`
   to its answer), then `grant-access` (Sales: the free trials, and the
   free item left out of sales).

All three before the pull request is merged: the Android, website and
computer buttons ask `trial` from the moment the update lands.

### Notes for App Review: the paragraph for the next submission

```
New: a free 7-day trial of the full version (guideline 3.1.1: a Non-Consumable in-app purchase at price tier 0, "7-day Trial", product trial_7day). On the purchase page, "Start 7-day free trial" sits above "Unlock Full Version"; the words under it say how long it lasts, what stops when it ends (connecting to the player's own rig) and what the full version costs after, before anything is tapped. It is one per account and one per device. While it runs, Play shows "Trial: 3 days left · Unlock", which opens the purchase page. On day 8 the purchase page comes back, with everything the player set up kept. The demo is unchanged: free, unlimited, no account. To try the trial, make a NEW account (the review account already has the full version).
```

### What's New line

```
Try the full version free for 7 days with your own rig: tap Start 7-day free trial on the purchase page. The demo is still free and unlimited.
```

### App Privacy label and Play's Data safety: one row changes

The Device ID row (Identifiers → Device ID) says "Linked: No" and "The app
itself never reads it". With the trial, the app reads that same install
number and sends it, with the signed-in account, to the `trial` function,
which keeps a salted hash of it beside the account's trial. Nothing new is
collected, but the row's answers change, the same day the update goes out:
Identifiers → Device ID: **Linked to the user: Yes**, purposes App
Functionality (the one-trial-per-device limit) and Analytics (Expo, as
before); not used for tracking. Play's Data safety, *Device or other IDs*:
collected, App functionality and Analytics, not shared, not optional.
public/privacy.html says it under "The free trial".

### Google Play

Release notes: the What's New line above. App access → "Any other
information": add one line under the review account's paragraph:

```
Free 7-day trial: a NEW account (not this one, which has the full version) sees "Start 7-day free trial" on the purchase page. One per account and device; it ends by itself after 7 days and charges nothing.
```

The Play listing needs no change for it; if the short description is ever
rewritten, "Free 7-day trial" may go in it.

## Later: Edit over Bluetooth for customers (the AM4, FM3, FM9 and Axe-Fx III)

**Done for 1.90.0** (8 November 2026): all four open in it, and its texts
are in *1.90.0: Editing over Bluetooth for customers*, below. This section
stays for the rules, which hold for any unit a later version opens.

Since 29 October 2026 Edit opens over Bluetooth on an AM4 and an FM3 for
Justin's account only, and since 8 November 2026 on an FM9 and an Axe-Fx
III too, all four over Bluetooth or a USB cable into the phone: knobs, models and
on/off, with no saving, moving blocks, modifiers or names, and no cab
picking on an FM3, FM9 or Axe-Fx III (CLAUDE.md, "Edit over Bluetooth and
USB"). Each unit opens on its own entry, so the notes name the unit or
units that version opens, and only a unit Edit has run on by then. Every text in the
stores and on the website still says Bluetooth has "no editing or saving",
which stays true for customers until a store version opens it. That version
is a build like any other, and in its pull request:

- `EDIT_FROM_STORE` in mobile/src/lib/ble-rule.js sets each unit that
  version opens to it on both phones (`am4: { ios: '1.90.0', android:
  '1.90.0' }`), and nothing else in the switch moves: a unit it does not
  open stays null, and one an earlier version opened keeps that version;
- the Notes for App Review describe it, and where to find it: Play →
  Edit, with Bluetooth on and an AM4 picked, and what it does not do;
- What's New, the Description, the Google Play release notes and App
  access say editing works over Bluetooth on that unit, without saving;
- public/bluetooth-guide.html ("No editing or saving over Bluetooth") and
  the Bluetooth page's own words say the same;
- after the build is started, its row in docs/expo-builds.md says
  "Editing over Bluetooth for customers: " and the units that version
  opened, by name ("Editing over Bluetooth for customers: AM4, FM3"), and
  the entry of each of those units in `EDIT_OPENED_AT` in test/ledger.mjs
  is set to it, in the first pull request after. A unit that version does
  not open stays null in both, and opens later on its own row and pin.

## Later: a USB cable (the next store version)

**Said for 1.90.0** (8 November 2026): its texts carry the cable in the
words of the rule below, with Edit included (*1.90.0: Editing over
Bluetooth for customers*, below). The Apple blocks here are the record of
what was proposed; the 1.90.0 ones went in their place, shorter, in
Justin's own words. Google's two
blocks here still wait for Justin's Android phone to run a unit by cable
from a Play build.

Since 3 November 2026 (1.89.35, an update) the iPhone and iPad say "USB
cable" wherever they said Bluetooth for a unit plugged straight in: the
Bluetooth page, the Live pill, Settings and Phone & computer. With a cable
plugged in and nothing else that could be meant (no Bluetooth adapter
connected beside it, none kept from last time, and the cable not named for
another unit than the one picked), Connect uses it and opens no Bluetooth
screen and asks for no Bluetooth permission; otherwise Apple's screen opens
as before. The Bluetooth page says the FM3 cannot plug in by its own USB
port. That is all the update does: it names what the reviewed copies
already did. **The reviewed 1.89.0 and 1.89.3 iPhone builds already
connect by cable** (Justin, 27 October 2026, on store copy 1.89.3: an AM4
on its own USB-C cable, and a C2MIDI Pro from the iPhone to the AM4's MIDI
jacks), because the Bluetooth module lists every two-way MIDI port; their
notes simply did not say it, and the update offers no new way to connect
(no instructions, no store text, no purchase-page line). Its one mention of
a cable outside the places a cable is in use is What's new's line, iPhone
and iPad only, in the app and on the website's What's new page: it says
what the app now calls a cable you have plugged in, and names no unit. Android cannot
connect by cable at all until the build that carries
docs/pending/android-usb-midi.patch (docs/pending/README.md).

So the next store version on each phone describes it, the same rules as
Bluetooth itself (2.3.1(a) on the App Store: every feature in the Notes for
Review; Google: nothing switched on after review that the review did not
see). No store-version key is needed: on the iPhone it changes nothing a
reviewed copy does not already do, and on Android the code exists only in
the new build. In that version's pull request:

- the Notes for App Review carry the paragraph below, in the version's
  list of what is new, and its What's New the line below;
- **only the units that have run by cable by then are named.** Today that
  is the AM4 alone. The FM9 and Axe-Fx III (USB-C to USB-B) and the VP4
  (USB-C) have class-compliant MIDI over USB by their manuals, and every
  rule holds over a cable as over Bluetooth, but no text says a cable works
  on one of them until it has (shared/bluetooth-gear.mjs, TRIED_NOTES, is
  the record);
- **no Android words in Apple's texts** (2.3.10): not the OTG hint, not
  Google's notes;
- **a short hardware clip is worth considering** for 2.1: the AM4 plugged
  into an iPhone, the Bluetooth page saying USB cable, and a scene changed
  on Play. Filmed on the review account like video 4, shared as Anyone with
  the link, never public; if it is made, the notes' Videos list gets a
  fifth line;
- the website guide (bluetooth-guide.html), /bluetooth, support.html and
  the purchase page get the cable in the same words (docs/later.md);
- for the Android build: Google's release notes and the App access
  paragraph below, in the release's own sitting. **Nothing new in the Data
  safety form:** the cable asks for no permission and sends nothing
  anywhere. The manifest is unchanged, so the row still needs MIDI and
  Bluetooth LE, and Google's reviewer is told so. Before it is pasted,
  Justin's phone has run the cable from that build, and the block names
  only what ran.

**Apple: a paragraph for the next Notes for App Review.**

```
A unit on a USB cable, described for the first time in this version: an AM4 plugged straight into the iPhone or iPad with a USB cable (its own USB-C cable, or a USB MIDI cable from the iPhone or iPad to the AM4's MIDI jacks) connects through the same Bluetooth page, with no computer and no adapter: plug it in, then Settings → My rig → Bluetooth, tap AM4 under "1 · Pick your unit", then Connect. The page, the Live pill and Settings then say USB cable instead of Bluetooth. With a cable plugged in, the app asks for no Bluetooth permission and opens no Bluetooth screen. It has the same features and limits as Bluetooth in this version. The FM3 cannot plug in this way, because its USB port is not a MIDI device, and the page says so when the FM3 is picked. The builds already reviewed (1.89.0 and 1.89.3) connected by cable the same way, and called it Bluetooth.
```

**Apple: a line for the next What's New.**

```
• A unit plugged into your iPhone or iPad by USB cable, such as an AM4 on its own USB-C cable, now shows as USB cable instead of Bluetooth, and Connect uses it straight away, with no Bluetooth screen. The FM3 can't plug in this way: its USB port isn't MIDI.
```

**Google Play: release notes for the Android build** (within Play's 500
characters with the build's other lines; this one is 380).

```
• New: plug your unit into the phone by USB cable, with no computer and no Bluetooth adapter, such as an AM4 on its own USB-C cable. Plug it in, then Settings → My rig → Bluetooth → pick the unit → Connect. Nothing is asked for. It has the same features as Bluetooth. Some phones need USB OTG switched on in their settings. The FM3 can't plug in this way: its USB port isn't MIDI.
```

**Google Play: a paragraph for App access** (App content → App access →
"Any other information"), after the Bluetooth paragraph of the note in use.

```
USB cable, new in this version and part of the full version: the phone controls an AM4 plugged straight into its USB port with a USB-C cable, with no computer and no adapter, through Android's own MIDI service. Signed in with this account: plug the unit in, then Settings (the gear, top right) → My rig → Bluetooth → tap AM4 under "1 · Pick your unit" → Connect. Nothing is asked for: no permission, and Bluetooth may be on or off. The row is still there only on a device that has both MIDI and Bluetooth LE. With nothing plugged in, Connect looks for a Bluetooth adapter as before.
```

**The Description: a proposal for Justin**, who sets the listing himself
("No don't put any text live on the App Store"), so nothing here is put
live. His live Description opens "REQUIRES A COMPUTER, RASPBERRY PI, OR
BLUETOOTH ADAPTER"; this section would go after its Bluetooth section, on
the App Store with the next iPhone version and on Google Play once the
Android build has rolled out to everybody (before that it would promise
Android customers something their copy does not do). It names neither
platform, since both stores share the text.

```
USB CABLE
An AM4 can also plug straight into your phone or tablet with a USB cable: no computer and no adapter, with the same features as Bluetooth. Plug it in, then Settings → My rig → Bluetooth. The FM3 can't plug in this way, because its USB port isn't MIDI.
```

## 1.90.0: Editing over Bluetooth for customers

**The next store version, on both phones, and the one that opens Edit over
Bluetooth (and on a unit's own USB cable into the phone) to customers on
the AM4, FM3, FM9 and Axe-Fx III** (written 8 November 2026). Two things
decided it:

- "I have an FM3 and AM4 I can test on. But I wanna make it an easy switch
  if it works to be able to get it out to everyone" (29 October 2026), and
  "Push the edit over Bluetooth and USB to FM9 and AxeFX 3 as the over the
  air update asap" (8 November 2026), which put all four on his account.
- "I'm fine with turning them on for those devices that we haven't actually
  turned on Bluetooth yet. It says it's in beta, so if there's problems,
  they can notify us." (8 November 2026, for the FM9 and the Axe-Fx III,
  whose Edit has not yet run through the phone on a real unit.) So all four
  open together, with no hardware check first on the FM9 and the III.

**Sent to Apple on 9 November 2026**, and Waiting for Review, with texts
Justin and the lead wrote that day in place of the long drafts this section
held until then: "We really don't need that much" (CLAUDE.md, *No VP4 in
anything that goes to Apple*). The App Store blocks below are those texts
as submitted, read back from App Store Connect the same day (store-text's
Show the texts, scripts/store-read.mjs), each with its measured length.
They are the record, not for pasting again, and test/limits.mjs pins each
to the words that went. The Google Play blocks are still the drafts, for
Android's own day.

It opens by the version built into the copy (`EDIT_FROM_STORE` in
mobile/src/lib/ble-rule.js, every unit set to '1.90.0' on both phones in
the build pull request), never by an update (CLAUDE.md, *Edit over
Bluetooth and USB*). The App Store's 1.89.3 (build 31, the last thing Apple
reviewed) and Google Play's 1.89.36 take that update and stay closed, as
their notes say. 1.90.0 is also the first store copy with everything merged
since those builds built in (the free trial, the Bluetooth-first start,
names and the profile photo), so a fresh install's first launch has them
(`fallbackToCacheTimeout` is 0). No native change: docs/pending holds only
its README, and the fingerprint is expected to stay 1.89.3's on iOS and
1.89.36's on Android (CI's check job says so on the pull request; it is not
run in a worktree whose node_modules are borrowed).

**What a customer gets** (what the app does; the texts as submitted say
less of it, in Justin's words):

- **Where:** Settings → My rig → Bluetooth, the unit under "1 · Pick your
  unit", Connect, then Play → Edit, with the full version. The same on a
  unit plugged into the phone by USB cable, which the app calls USB cable.
- **What:** knobs, amp and effect models, blocks on and off, and a block's
  channel, read from and written to the unit by the phone, playing at once.
- **What not:** no saving (save on the unit itself), no moving, adding or
  removing blocks, no modifiers, no renaming, no channel copy, and no cab
  picking on an FM3, FM9 or Axe-Fx III. Edit says so at the top (`BLE_NOTE`,
  `CABLE_EDIT_NOTE` on a cable) and in place of the chain editor
  (`BLE_NO_CHAIN`). It still says Edit (Beta), which Apple has accepted
  since 1.87.11.
- **Not on a VP4**, which is not in the switch and has no Edit over
  Bluetooth or through a computer. Google's texts below say so; Apple's
  never name the VP4, but for the keywords, which went as 1.89.3's (below).
- **The Bluetooth page's editing lines** follow the same switch
  (lib/editWords `editingLine`, `limitsLine`): on a 1.90.0 copy, "Knobs,
  models and effects on and off change in Edit. No saving over Bluetooth:
  save on the unit itself."; on every older copy, today's "No editing or
  saving over Bluetooth."

**The word rules.** Google's blocks below keep the ones they were drafted
to: every Edit line says Edit opens **over Bluetooth** on the four units,
never that it works there; the cable is said once, as doing what Bluetooth
does, Edit included, and Google's texts leave it out until Justin's Android
phone has run a unit by cable from a Play build (*Later: a USB cable*);
nothing tried, untried or tested; no "beta" beside Bluetooth (Edit (Beta)
is the app's own name for Edit, and no text here repeats it); Bluetooth
named first, with no ranking; the desktop app never called free; Fractal
Audio's sentence word for word as the Description's second paragraph;
nothing official, certified, approved or endorsed; help only through
Justin's own channels; no Apple words in Google's texts; "Let’s go", never
"Open Play"; never "this phone".

The App Store's texts, as submitted, keep the rules Fractal Audio's letter
and the house hang on: Fractal Audio's sentence word for word in the
Description, with the trademark line that leaves the VP4 out
(`AFFILIATION_APPLE` in shared/affiliation-apple.mjs, Justin's 9 November rule);
nothing official, certified, approved or endorsed; help only through
Justin's own channels; nothing tried and no beta; no other platform
(2.3.10); Bluetooth first; "Let’s go". Where they part from the drafts, it
is Justin's text and his call, recorded as it went:

- What's New says Play's Edit "now works" with no computer.
- The Description names the iPhone, the iPad, the Apple Watch and Siri, so
  it is the App Store's alone; Google Play keeps its own (*Google Play
  Description, from 1.90.0*, below).
- Fractal Audio's sentence and the trademark line are the Description's
  second-last paragraph, not its second.
- No subtitle, and the keywords are 1.89.3's, `vp4` among them.
- Four videos, the same four as 1.89.3's notes: no Edit video.
- The notes' Tested on line went with its `[version]` and `[model]`
  brackets unfilled.

### The guideline pass for 1.90.0 (8 November 2026)

Read against https://developer.apple.com/app-store/review/guidelines/,
"Last Updated: October 16, 2026" (the same as at 1.89.0's pass), Apple's
news since 8 October 2026, and Google Play's policy pages and announcements
(29 October 2026 the newest). Written against the drafts; the texts that
went on 9 November are shorter and say less (above), and step 12 was the
day's own pass.

- **2.1 (hardware).** Edit over Bluetooth needs a unit. The notes point to
  four videos, the same four as 1.89.3's, video 1 a real FM3 through a
  computer and video 4 Bluetooth on a real AM4, and the editor itself opens
  in the no-account demo. No Edit video went: Justin's call (*No Edit
  video*, below, says how to film one if Apple asks). The FM9
  and Axe-Fx III have not been edited through the phone on a real unit:
  Justin's call to open them anyway (above). Risk left: a customer's FM9 or
  III takes an edit differently from the computer, in a version whose notes
  say Edit opens there; the phone sends exactly what the computer sends for
  the same edit, and a test holds it there.
- **2.1(b) (in-app purchases).** The trial is reachable on a new account;
  the item `7-day Trial` must be approved before 1.90.0 is released
  (step 3).
- **2.3.1(a) and 2.5.19 (every feature described, nothing hidden).** The
  notes as submitted describe Edit over Bluetooth with where it is and what
  it does not do, the trial, the cable, and in one line what else reached
  App Store copies by update since build 31 (the name and photo, pictures
  and a video in reports, the usage share, What's new, the glass look);
  What's New adds the quicker start, steadier Bluetooth and the Axe-Fx
  III's NAM and IR Player blocks. The tablet layouts are in neither, as
  layouts rather than features. What only the developer's account sees has
  its own line, with the Axiom switch. No unit is held back for his
  account, so no unit is named there.
- **2.3.12 (What's New).** Edit first, then the rest since 1.89.3, a line
  each.
- **2.3 (metadata).** The live Description says "No editing or saving" and
  "(computer only)" or "(with a computer)", which become untrue on four
  units: the 1.90.0 Description below replaces them, and the subtitle is
  empty (below).
- **2.3.10 (other platforms).** None named in Apple's texts. The App
  Store's Description names the iPhone and iPad, so Google Play has its
  own, which names neither phone.
- **3.1.1 (the trial).** Length, what stops and the price after are said
  before the tap; one per account and per device.
- **4.1(c) and 5.2.1 (trademarks).** Unit names in plain text, the
  trademark line in the Description (for Apple without the VP4,
  `TRADEMARKS_APPLE`), no logo or artwork. The name stays
  (Justin's decision).
- **5.1.1(v) and (x) (account deletion, personal data).** Deletion
  unchanged (video 3). First and last name are optional at sign-up since
  1.89.75, so nothing the full version or the trial needs hangs on a name.
- **5.1.1(i) and 5.1.2 (privacy).** Edit over Bluetooth talks to the unit
  and nothing else, through no server: nothing new for the policy or the
  label.
- **Google: Behavior Transparency.** Edit opens only on a copy whose built-in
  version is 1.90.0 or later, the copy Google reviews; the release notes and
  the App access note describe it, and everything that reached Android
  copies by update since 1.89.36.
- **Agreements.** Apple revised the licence agreement again on 29 October
  2026: Justin accepts it before Add for Review (step 1).
- **Age rating.** From 16 November 2026 the questionnaire asks two more
  questions (Shared Location; Dating and Relationships): both No (step 14).

### Notes for App Review, 1.90.0

App Store Connect → the 1.90.0 version → App Review Information → Notes,
**as submitted on 9 November 2026** and read back from App Store Connect:
2351 bytes (2341 characters), inside Apple's 4000. What the app is,
the demo, the review account and the purchase, *New in 1.90.0*, the
developer's own pages, deleting an account, the hardware, the watch, the
Tested on line, the services, and four videos, the same four links as
1.89.3's: no Edit video (Justin's call). The Tested on line went with its
`[version]` and `[model]` brackets unfilled, and is kept here as it went.
The four video links are the one thing changed: they went as Google Drive
links, and stand here as the house's brackets, as in every block in this
file, since the repository is public and the review videos never are. The
lengths above are with the links; test/limits.mjs puts links of the same
shape back in and measures them.

```
A remote for Fractal Audio guitar units, by a Bluetooth MIDI adapter or a USB cable with no computer, or through a computer.

No hardware? Use the demo, no account needed: tap OK on the independent-app card, Get started, Got it, Start free demo, pick any unit, Play with ..., then Let’s go. Every screen but Bluetooth works in the demo, Edit included.

The demo account in App Review Information has the full version. In-app purchase: Unlock, at the top of the demo's Play; Restore is under Unlock Full Version.

New in 1.90.0:
• Edit over Bluetooth on the AM4, FM3, FM9 and Axe-Fx III: Settings, Bluetooth under My rig, pick the unit, Connect, then Play's Edit. Knobs, models, blocks on and off, channels. It does not save, move blocks or rename, and says so.
• Free 7-day trial (Non-Consumable, tier 0): Start 7-day free trial on the purchase page, with its length, what stops after and the price shown before any tap. One per account and device; try it with a NEW account.
• A unit on a USB cable into the iPhone or iPad connects on the same page, shown as USB cable.
• Also: optional name and profile photo (deleted with the account), up to five pictures and a video in reports (Apple's picker), an opt-in anonymous usage share, What's new under About, a frosted glass look.

Developer pages and the Axiom switch in Settings show only on the developer's own account, checked by the server.

Delete account: Settings, the account card, Delete account, "Delete my account" (video 3). Without the full version, it is at the foot of the purchase page.

Hardware: video 1, a real FM3 through a computer; video 4, Bluetooth on a real AM4.

Apple Watch: open its app with the demo's Play on the iPhone.

Tested on: iPhone 17 Pro Max, iOS [version]; Apple Watch [model], watchOS [version].

Services: Supabase (accounts), RevenueCat with Apple in-app purchase, Resend (email), Expo (updates). Bluetooth and USB use no server.

Videos:
1. FM3 hardware: [FM3 video link]
2. Presets: [presets video link]
3. Deleting an account: [account deletion video link]
4. Bluetooth with an AM4: [Bluetooth video link]
```

### What's New in This Version, 1.90.0

App Store Connect → the 1.90.0 version → What's New in This Version, **as
submitted on 9 November 2026**: 788 characters of Apple's 4000. Edit over
Bluetooth first, then the trial, the USB cable, the quicker start, and the
rest in a line each.

```
• New: Edit over Bluetooth. On an AM4, FM3, FM9 or Axe-Fx III, Play's Edit now works with no computer: turn knobs, change models, switch blocks on and off and pick channels. Save on the unit itself to keep a change.
• New: try the full version free for 7 days with your own rig. Nothing is charged when it ends.
• A unit plugged into your iPhone or iPad by USB cable now shows as USB cable and connects with no Bluetooth adapter (not the FM3, whose USB port isn't MIDI).
• A quicker start, Bluetooth first, and Bluetooth connects more reliably.
• Add your name and a profile photo, send up to five pictures and a video with feedback, see What's new under Settings → About, and try the new frosted glass look.
• On an Axe-Fx III over Bluetooth, Play now shows the NAM and IR Player blocks.
```

### Description, 1.90.0 (App Store)

The App Store's, **as submitted on 9 November 2026**: 2760 characters of
4000. Justin's own, written that day in place of the draft: Bluetooth
first, the trial, how Bluetooth works, Edit, what it does, the computer,
the units, the one payment, then Fractal Audio's sentence with the
trademark line that leaves the VP4 out (`AFFILIATION_APPLE`), and where
help is. It names the iPhone, the iPad, the Apple Watch and Siri, so it is
the App Store's alone; Google Play keeps its own (below). It goes live when
1.90.0 is released.

```
Control your Fractal Audio rig from your iPhone or iPad. Plug a small Bluetooth MIDI adapter into your unit and your phone becomes a wireless remote: switch presets and scenes, turn effects on and off, tune up and even shape your tone, all without walking back to your rig. No computer needed.

TRY IT FREE FOR 7 DAYS
Start a free 7-day trial of the full version and use it with your own rig. Nothing is charged when it ends, and the demo is always there to play with first.

HOW BLUETOOTH WORKS
1. Plug a Bluetooth MIDI adapter into your unit's MIDI jacks.
2. In the app, open Settings → My rig → Bluetooth and pick your unit.
3. Tap Connect. Your phone talks straight to your unit, from up to about 30 feet away.

The app shows you which adapter to get and exactly how it plugs in, step by step. The adapter is sold separately.

EDIT YOUR TONE OVER BLUETOOTH
On an AM4, FM3, FM9 or Axe-Fx III, open Edit and turn real knobs, change amp and effect models, switch blocks on and off and pick their channels. You hear every change right away. Save on the unit when you find a sound you love.

An AM4 can even plug straight into your iPhone or iPad with its own USB cable, no adapter needed.

WHAT IT DOES
• Switch any of your presets, by name, in slot order or from a setlist
• Scenes, with the names your unit already uses
• Turn effects on and off, and pick channels A to D
• Tuner, with the note and how far off you are
• Tap tempo, with the tempo right on the button
• Setlists and starred presets that follow your account to every device
• Two big Previous and Next buttons you can hit in the dark
• Colors that can match your Fractal unit, so you find things at a glance
• An Apple Watch app, and Siri for hands-free scene and song changes

PREFER A COMPUTER?
Plug your unit into a Mac, Windows PC, Linux computer or Raspberry Pi and run the Fractal Remote desktop app (fractal.newbold.cloud/downloads). A computer has less lag and more features, and once the two are paired your phone works from anywhere: the same room, across the stage or another building.

SUPPORTED UNITS
FM3, FM9, Axe-Fx III and AM4.

ONE PAYMENT, YOURS FOR GOOD
The demo is the whole app running on a simulated unit, with nothing cut short and nothing that expires. When your 7-day trial ends, one payment unlocks everything on every device you own, forever, with every future update. No subscription.

Fractal Remote is independently developed and is not affiliated with, endorsed by, or supported by Fractal Audio Systems, LLC. “Fractal Audio”, “Axe-Fx”, “FM3”, “FM9” and “AM4” are trademarks of Fractal Audio Systems, LLC, used here only to say which hardware this app works with.

Questions or ideas? Settings → Troubleshooting → Feedback, or fractal.newbold.cloud/support.html.
```

### Subtitle, 1.90.0: none

App Information's subtitle is empty, on the live version and on 1.90.0
alike (read back on 9 November 2026), so no subtitle went with 1.90.0, and
the draft (`Independent · Bluetooth remote`) was not used. *The listing*
table at the top of this file keeps the line planned before Bluetooth, as
the record of what was planned.

### Keywords, 1.90.0 (1.89.3's, unchanged)

Unchanged from 1.89.3, **as submitted on 9 November 2026**: 99 characters
of 100. The drafted swap (`editor` in) was not made. They still name
`vp4`, the one VP4 left in what went to Apple for 1.90.0. Keywords change
only with a version, so taking it out waits for the next one, if Justin
wants it out (CLAUDE.md, *No VP4 in anything that goes to Apple*).

```
fractal,audio,guitar,amp,fm3,fm9,axefx,am4,vp4,preset,scene,setlist,tuner,pedalboard,bluetooth,midi
```

### Promotional text, 1.90.0

On the 1.90.0 version, **as submitted on 9 November 2026**: 163 characters
of 170. It shows once 1.90.0 is released (1.89.3's is empty), and can
change any time without a version, by Justin in App Store Connect, never by
store-text's Write it. It leaves out the short form of Fractal Audio's
sentence that *Promotional text* at the top of this file suggests; the
Description carries the full one.

```
Control your Fractal rig from your iPhone over Bluetooth or a computer bridge. Switch presets and scenes, edit your tone, and try the full version free for 7 days.
```

### Google Play Description, from 1.90.0

Google Play's alone now: the App Store went with Justin's own (above).
Started from the live Google Play Description (updated 4 November 2026),
which is Justin's own text and already the two ways, Bluetooth first, with
the trial in it. Five changes from the live Play text and nothing else, so
he is not surprised by any: "free" taken out before "Fractal Remote desktop app" and before
"desktop app" (CLAUDE.md: never call the computer app free); "and per
device" on the trial; WHAT IT DOES's knob line; the BLUETOOTH section's
"No editing or saving" sentence made what Edit does there; and a USB CABLE
section after it. Fractal Audio's sentence and the trademark line stay the
second paragraph. It names neither phone. Within 4000 characters
(test/limits.mjs); tight, so if anything is added, take "(get it at
fractal.newbold.cloud/downloads)" out of the first paragraph (it is in the
computer section too).

- **Google Play:** once 1.90.0 is live on Android, not before (until then
  the copies Google hands out are 1.89.36, whose Edit stays closed over
  Bluetooth), and without the USB CABLE section until Justin's Android phone
  has run a unit by cable from a Play build.

```
Control your Fractal unit from your phone, by Bluetooth or through a computer. With Bluetooth, a Bluetooth MIDI adapter goes on the unit's MIDI jacks and your phone controls it directly, with no computer at all. With a computer, your unit plugs into a Mac, Windows PC, Linux computer or Raspberry Pi with a USB cable, and that computer runs the Fractal Remote desktop app (get it at fractal.newbold.cloud/downloads). A computer has less lag and more features.

Fractal Remote is independently developed and is not affiliated with, endorsed by, or supported by Fractal Audio Systems, LLC. “Fractal Audio”, “Axe-Fx”, “FM3”, “FM9”, “AM4” and “VP4” are trademarks of Fractal Audio Systems, LLC, used here only to say which hardware this app works with.

Fractal Remote turns your phone into a remote control for your Fractal Audio rig. Switch presets and scenes, turn blocks on and off, change channels, tune up and tap tempo, without walking back to your unit. Build a setlist and step through it with two big buttons you can hit in the dark.

SUPPORTED UNITS
FM3, FM9, Axe-Fx III and AM4, and the VP4 (presets, scenes and effects on and off).

TRY IT FREE
The demo is the whole app running against a simulated unit. Nothing is cut short and nothing expires. The demo needs no hardware, no computer and no Bluetooth adapter. Or try the full version with your own rig free for 7 days: after that, connecting to your rig stops until you unlock the full version, a one-time payment. Nothing is charged automatically, and your setlists and settings are kept. One free trial per account and per device.

WHAT IT DOES
• Switch any of your presets, by name, in slot order or from a setlist
• Scenes, with the names your unit already uses
• Turn blocks on and off, and pick channels A to D
• Open a block and change its real parameters on real knobs, through a computer, or by Bluetooth on an AM4, FM3, FM9 or Axe-Fx III
• Tuner, with the note and how far off you are
• Tap tempo, with the tempo on the button
• Setlists and starred presets, kept with your account across devices
• Colors that can match your Fractal unit (Settings → Colors), so you find things by looking

BLUETOOTH: NO COMPUTER NEEDED
With a Bluetooth MIDI adapter on the unit's MIDI jacks, your phone controls an AM4, FM3, FM9, Axe-Fx III or VP4 directly, with presets, scenes, effects on and off, channels, tempo and the tuner, within about 30 feet (on a VP4, presets and scenes). On an AM4, FM3, FM9 or Axe-Fx III, Edit opens over Bluetooth too: turn knobs, change models and switch blocks on and off. Changes play right away; to keep one, save it on the unit itself. No looper. It is part of the full version. The parts are sold separately, by other companies (CME, LOOTOOLS, Eldraqth and Anker); Fractal Remote has nothing to do with them or with Amazon, and gets nothing from the app's links to them. Never plug the C2MIDI Pro or a WIDI Master into an FM3: both got very hot on one. What to buy and how to plug it in: Settings → My rig → Bluetooth.

USB CABLE
An AM4 can also plug straight into your phone or tablet with a USB cable: no computer and no adapter, with the same features as Bluetooth. Plug it in, then Settings → My rig → Bluetooth. The FM3 can't plug in this way, because its USB port isn't MIDI.

THE COMPUTER: LESS LAG, MORE FEATURES
The desktop app runs on your Mac, Windows PC, Linux computer or Raspberry Pi, holds the USB cable, and your phone talks to it. Get it at fractal.newbold.cloud/downloads. Once the two are paired, the phone works from anywhere: the same room, the far side of the stage, or a different building.

ONE PAYMENT, LIFETIME UNLOCK
Controlling real hardware is a single purchase. It unlocks the full app on every device you own, forever, including every future update, on all supported Fractal units. No subscription.

HELP
For help with this app, use Settings → Troubleshooting → Feedback or visit fractal.newbold.cloud/support.html. Fractal Audio does not provide support for this app.
```

### Google Play release notes, 1.90.0

Play Console → the 1.90.0 release → Release notes (en-US), within Play's
500 characters. Expo's Send cannot carry them: they go in only if the
Android build is uploaded by hand (Send unticked for Android). With Send
ticked, the release goes with none, and the app's own What's new says it
(Justin's steps, below, step 7). No cable line until Justin's Android phone
has run a unit by cable from a Play build; then
`• Plug an AM4 into the phone by USB cable, no adapter. Edit opens on it too.`
goes after the Edit line, and `• Bluetooth connects more reliably.` comes
out: 489 of the 500 then, and test/limits.mjs makes that swap and measures
it.

```
• New: edit over Bluetooth on an AM4, FM3, FM9 or Axe-Fx III: turn knobs, change models, switch blocks on and off and pick channels. Changes play right away; save on the unit to keep them. Not on a VP4.
• Try the full version free for 7 days with your own rig. Nothing is charged.
• Getting started is shorter, Bluetooth first.
• Bluetooth connects more reliably.
• Add your name and a photo to your account. Reports take five pictures and a video.
```

### Google Play App access, 1.90.0

App content → App access → the review account's instruction → "Any other
information", in place of the 1.89.0 note, whose "tried" sentence and
"Open Play" are no longer true. Google's own review account stays as it
is. It can go in before the build is started (step 8): the trial and the
Bluetooth parts are true of today's copies, the Edit paragraph says "new in
this version", and its video is video 4, which exists already (Google asked
for no video; 1.89.0's note used the same one). The cable paragraph (*Later: a USB cable*, below, with "Edit opens
on it the same way." on its end) goes after the Edit paragraph only once
Justin's Android phone has run a unit by cable from a Play build. Google
publishes no limit for the box; 1.89.0's note, which went in, was 1780
characters.

```
This account has the full version.

No hardware? The app has a full demo that needs no account and no gear:
  1. Tap "OK" on the card that says the app is independent
  2. Tap "Get started"
  3. Tap "Got it"
  4. Tap "Start free demo"
  5. Choose any unit, tap "Play with ...", then "Let’s go"
The demo's Edit opens the editor on a simulated unit, the way it works through a computer.

Delete account: Settings (the gear, top right) → the account card at the top → Delete account → "Delete my account". A new account without the full version opens on the purchase page instead, and Delete account is at the foot of that page. Please try it on a new account, not this one.

Free 7-day trial: a NEW account (not this one) sees "Start 7-day free trial" on the purchase page. One per account and one per device, so a device that has had a trial says so. It ends by itself after 7 days and charges nothing. A new account is confirmed with the code in its email; once its trial starts, Play asks once "How do you connect to your unit?", and either answer carries on.

Bluetooth, part of the full version: the phone controls an AM4, FM3, FM9, Axe-Fx III or VP4 with no computer (a VP4: presets and scenes), through a Bluetooth MIDI adapter on the unit's MIDI jacks. Signed in with this account: Settings (the gear, top right) → My rig → Bluetooth. The row is there only on a device with both MIDI and Bluetooth LE, so an emulator without them does not show it. Tap a unit under "1 · Pick your unit" (Connect stays dimmed until one is picked), then Connect. Only then does Android ask for Nearby devices (Location on Android 11 and older, which Android needs to find a Bluetooth device; the app never reads where the phone is). With no adapter it looks for ten seconds and says No adapter found.

Edit over Bluetooth, new in this version, on an AM4, FM3, FM9 or Axe-Fx III: once connected, Play → Edit reads the unit's preset to turn knobs, change models, switch blocks on and off and pick a block's channel. Changes play right away; it does not save (save on the unit itself), move blocks, change modifiers or names, copy channels, or pick cabs on an FM3, FM9 or Axe-Fx III, and Edit says so at the top. Not on a VP4. It talks only to the unit, through no server. A video of Bluetooth on a real AM4: [Bluetooth video link]

Only on the developer's own account: Settings has Developer pages (messages, customers, sales, trials, giving access, app health, testing tools) and a switch for his other app, Axiom. No other account sees them, this one included; the server checks which account is asking.
```

If the box will not take all of it, drop the Delete account paragraph first
(the in-app path is unchanged, and Data safety carries the web link). If it
still will not, paste the short one instead:

```
This account has the full version. Demo, no account: OK on the independent-app card → Get started → Got it → Start free demo → a unit → Play with ... → Let’s go

Trial: a NEW account sees "Start 7-day free trial" on the purchase page; one per account and device, nothing charged. Bluetooth on AM4, FM3, FM9, Axe-Fx III, VP4: Settings → My rig → Bluetooth, only on devices with MIDI and Bluetooth LE. Tap AM4, then Connect: only then is Nearby devices asked for (Location on Android 11 and older), never to read location. New: Play → Edit over Bluetooth on AM4, FM3, FM9, Axe-Fx III, no saving; not VP4. Video: [Bluetooth video link]. Developer pages: developer's only.
```

### No Edit video (Justin's call), and if Apple asks for one

The 1.90.0 notes point to four videos, the same four links as 1.89.3's: an
FM3 through a computer, presets, deleting an account, and Bluetooth on a
real AM4. Edit over Bluetooth has no video of its own (Justin's call, 9
November 2026), and nor has the USB cable. If Apple asks to see Edit on a
unit, it is a reply in App Store Connect with a link, and no build:

- On the 1.90.0 build, sign in with the review account (the one in App
  Review Information), not yours, so the video shows what a customer gets.
- Film with a second phone or a camera, in one take, the screen readable.
  Not a screen recording. Nothing with Fractal's name or logo in the shot
  but the AM4 itself, and only in a private review video like this one.
- Settings → My rig → Bluetooth → **AM4** → **Connect**, then Play →
  **Edit**: turn Gain and change the amp model, the camera on the AM4 each
  time, then a drive block off and on, and channel B on the amp.
- Google Drive, Share → General access → **Anyone with the link**. **Never
  make it public**: not YouTube, the website, the listing or social media.

### The free item's review note, only if it goes with 1.90.0

Only if `7-day Trial` is still not approved on submission day and is
attached to the 1.90.0 version (the version page → In-App Purchases and
Subscriptions → `7-day Trial`) instead of left in its own review. Its
current note (*App Store Connect: the free item*, above) says the trial
reached 1.89.3 by update and offers a Restart now workaround, which a
1.90.0 copy does not need, since the trial is built into it:

```
A free 7-day trial of the full version, offered under guideline 3.1.1 as a Non-Consumable at price tier 0. Before it starts, the purchase page says how long it lasts (7 days), what stops when it ends (connecting to the player's own rig, until they unlock the full version), and what the full version costs after ($9.99, one-time, nothing charged automatically). One trial per account and one per device. To see it on version 1.90.0: sign in with a NEW account (not the review account, which has the full version) and tap "Start 7-day free trial" on the purchase page.
```

### Submission day for 1.90.0, step by step

In order. Only Justin's steps are marked **Justin** (App Store Connect, Play
Console, his phones and the yes to the build); the rest are pull requests
and runs on GitHub. Only step 9 spends builds, and it waits for his yes.

**1.90.0 was added for review on 9 November 2026** (step 15), with the
texts above, and is Waiting for Review: what is left is E.

**A. Any day before the build (Justin, no build, no version needed)**

1. **App Store Connect → Business** (or the banner on
   developer.apple.com/account): accept the licence agreement Apple revised
   on 29 October 2026, and anything else waiting there. Without it, Add for
   Review can be refused.
2. **App Store Connect → App Privacy:** Identifiers → Device ID says
   **linked** to the user (App Functionality, for one trial per device), and
   Usage Data → Product Interaction has **Analytics** ticked. The public
   page still showed Device ID as not linked on 8 November. If App Store
   Connect shows either wrong, correct it and press **Publish**.
3. **App Store Connect → In-App Purchases → `7-day Trial`:** look at its
   status. Approved: nothing to do. Still in review: leave it. Refused:
   send it again with the 1.90.0 version, with the note above. Either way,
   **1.90.0 is not released until the item is approved** (step 17): an
   iPhone shows Start 7-day free trial only once Apple has approved it, and
   the notes and What's New describe that button.
4. **App Store Connect → Pricing and Availability:** the App Store also
   offers the iPad app on Macs with Apple silicon and on Apple Vision Pro,
   and Edit over Bluetooth would open on either; nobody has tried either.
   "iPhone and iPad Apps on Apple Silicon Mac" and the Apple Vision Pro
   setting beside it: **untick both** (my pick, as for 1.89.0), or leave
   them.
5. **Play Console → App content → Data safety:** Personal info → **Name →
   Optional** (the names have been optional at sign-up since 1.89.75), and
   Device or other IDs → also tick **Fraud prevention, security, and
   compliance** (the trial keeps a scrambled device code after an account
   is deleted, so a device cannot take a second trial). In the same form,
   once the privacy page with its `#delete` mark is live on the website
   (the trial-sandbox pull request, 1.89.76), set the delete-account link
   to https://fractal.newbold.cloud/privacy.html#delete, which opens the
   page at Deleting your data (Google wants the way to delete "prominent
   and easy to find on the page"); if it is not live yet, leave the link
   as it is and change it once it is, with its own Send changes for review.
   **Save.**
6. **Play Console → Publishing overview → Send changes for review**, in the
   same sitting as step 5, the delete-account link included (and step 8,
   if it is done then too). Saved
   changes only sit under "Changes not yet sent for review" until then: left
   there, Google's reviewer may not see them, and the automatic Android
   submission in step 9 can stop with "Changes cannot be sent for review
   automatically" (then it is a Submit only run, not a new build). If
   anything else is listed there, stop and ask.
7. **Both stores clear, before the build:** Apple with nothing in review
   and nothing waiting at Pending Developer Release (one version in review
   at a time, and a version left at Pending Developer Release keeps the +
   in step 13 from making 1.90.0); the `7-day Trial` item in its own review
   does not block this, a version does. Google with 1.89.36 live in
   Production and nothing still in review under Publishing overview.

**B. The build, after Justin's yes**

8. **Justin: Play Console → App content → App access → "Any other
   information":** the 1.90.0 note above, **Save**, then Publishing overview
   → **Send changes for review** (step 6). Right before the build, so it is
   there when Android reaches Google's review. Its video is video 4, which
   exists.
9. **Justin: the yes to the build pair**, one iPhone and one Android slot,
   leaving 11 of each for November, and how Android goes:
   - **Send ticked** (the usual way, one run, my pick, as on 26 October):
     Android goes straight into Google's review as it finishes, with the App
     access note already in (step 8) and no release notes; the app's own
     What's new tells players. Managed publishing is off (Justin, 26 October
     2026: "I don't want managed publishing on in Android"), so **Android
     goes to every Android customer the moment Google approves it**, whatever
     Apple says.
   - **Send unticked:** both builds wait on Expo's servers; the iPhone goes
     by a second run (platform ios, Skip building ticked, never all or
     android), and Android is uploaded by hand with the release notes above
     (step 19). Two runs and an upload.

   Then **GitHub: the build pull request is merged right before the pair is
   started** (its merge also publishes apk-v1.90.0, which opens Edit, before
   either store has reviewed it), and mobile.yml is run: platform **all**,
   profile **production**, Send as chosen.
10. **GitHub: the ledger row**, in the first pull request after the build is
   started, before any other merge: the 1.90.0 row in docs/expo-builds.md,
   one and one, "Editing over Bluetooth for customers: AM4, FM3, FM9 and
   Axe-Fx III", the "Left this month" line at 11 and 11, and each unit's
   `EDIT_OPENED_AT` in test/ledger.mjs set to `{ version: '1.90.0', ios:
   '1.90.0', android: '1.90.0' }`, with the version moved on to 1.90.1.
   **While 1.90.0 is in review on either store, merge fixes only:** every
   merge reaches the reviewer's 1.90.0 copy by update from its second
   launch, so nothing big goes in between submission and approval
   (CLAUDE.md: a big new phone feature waits until any review in progress
   is over).

**C. Justin, on the 1.90.0 TestFlight build**

11. Signed in with the review account: the full version, the Bluetooth row,
    Edit opening over Bluetooth on an AM4, and the log's head saying "store
    copy: 1.90.0". No Edit video was filmed (Justin's call, *No Edit
    video*, above).

**D. Submission day**

12. **The guideline pass** (CLAUDE.md, *Before anything goes to Apple*),
    against the guidelines as they are that day, said to Justin in plain
    words before he sends anything; every URL in the app and the listing
    answering.
13. **Justin: App Store Connect.**
    1. The **+** beside iOS App → **1.90.0** → Build: the 1.90.0 build.
    2. **What's New, Description, Keywords and promotional text:** what
       went is the 1.90.0 blocks above, as submitted; the keywords stayed
       1.89.3's, and the Subtitle under App Information stayed empty.
    3. **App Review Information → Notes:** the 1.90.0 block above, as it
       went: four video links, and the Tested on brackets unfilled. The
       review account's email and password as before.
    4. **Version Release: Manually release this version**, so it waits at
       Pending Developer Release for step 17, and Phased Release for
       Automatic Updates: **Release update over 7-day period using phased
       release**.
14. **Age rating:** if it is 16 November 2026 or later, the questionnaire
    has two new questions (Shared Location; Dating and Relationships): both
    **No**. The rating stays 4+.
15. **Add for Review → Submit.**

**E. Each store's live day**

16. **Google:** with Send ticked, nothing more to do: once Google approves,
    Android 1.90.0 is live to everybody. With Send unticked, step 19 first.
17. **Apple:** once approved, it waits at Pending Developer Release.
    **Release This Version only once `7-day Trial` is approved.** With Send
    ticked, Android may well be out by then; if Apple says no to Edit after
    Google has approved, Android customers already have it, and the plan
    below says what that costs. The only way to hold both phones together is
    Managed publishing on before step 9, which reverses Justin's 26 October
    call, so it is his to say.
18. **The Play Description**, once 1.90.0 is live on Android: Store
    presence → Store listings → Full description: *Google Play Description,
    from 1.90.0*
    (without USB CABLE until his Android phone has run a unit by cable).
    Save, then **Send changes for review**.
19. *(Send unticked only)* expo.dev → the Android 1.90.0 build →
    Download; Test and release → Production → Create new release, upload,
    paste the 1.90.0 release notes, then Send changes for review.
20. **GitHub: the live day**, below, for each store as it goes live (the
    website's words with the second).

### Live day for 1.90.0

**Done on 10 November 2026.** The App Store's pull request moved its number
on 9 November (#845). Google Play's own listing showed 1.90.0 on the 10th
(Justin: "Google's 1.9 0.0 is already live"), and that day's pull request
moved public/store-versions.json to 1.90.0 for android, put the words below
on public/bluetooth.html and public/support.html, and set `EDIT_IN_EMAILS`
to true in the repository. Three things about how it went:

- **The cable sentences say "into your iPhone or iPad".** The record of
  what has been tried (shared/bluetooth-gear.mjs `TRIED_NOTES`) has an AM4
  by USB cable from an iPhone only, so the rule in the list below applies;
  test/limits.mjs lets "phone or tablet" in only once that record says an
  Android phone has run a unit by cable.
- **public/bluetooth-guide.html was not changed.** It was cut to a tenth on
  9 November 2026 ("This Bluetooth guide is insanely complicated"), and the
  list its editing bullet was written for (*What's different from USB*) is
  gone: what Bluetooth can't do is one tap away in the app. So the guide
  says nothing of editing, either way, and test/limits.mjs holds it there.
  The bullet below is kept as it was written, as a record.
- **The setup emails still go out with the old sentence** until the
  deployed function is redeployed: emails off, redeploy, Justin reads the
  sample, emails on (supabase/README.md, *Editing in the emails, from
  1.90.0*, steps 3 to 6).

What the section said before that day, which is still the rule for the
next version that waits on two stores:

Not before: every merge publishes the website at once, before either store
has reviewed 1.90.0, and until 1.90.0 is live in both stores these pages are
true of every copy a customer can get as they stand. **A pull request for
each store as it goes live**, the iPhone the hour it is released and Android
the day Google's copy is out. The first store's moves only
public/store-versions.json and CLAUDE.md; the website's words go only in
the pull request that brings the second store to 1.90.0, the way /bluetooth
waited for 1.89.3 in both stores (test/limits.mjs refuses "From version
1.90.0" on these pages until store-versions.json says 1.90.0 on both):

- **public/store-versions.json:** that store's number to 1.90.0, that day
  and not before (each pull request).
- **CLAUDE.md:** which copies open Edit over Bluetooth to customers (each
  pull request).
- **public/bluetooth.html, public/bluetooth-guide.html and
  public/support.html**, in the words below, with the test/limits.mjs check
  that moves with them (below), only in the pull request that brings the
  second store to 1.90.0. Until Justin's Android phone has run a unit by
  cable from a Play build, the cable sentences say "into your iPhone or
  iPad" in place of "into your phone or tablet".
- **The setup emails' editing sentence**, only once 1.90.0 is live in both
  stores: supabase/README.md, *Editing in the emails, from 1.90.0*
  (`EDIT_IN_EMAILS` set to true with store-versions.json at 1.90.0 on both;
  emails off, the function redeployed, Justin reads the sample, emails on).
- **The App Store promotional text** went with 1.90.0, Edit in it ("edit
  your tone"; *Promotional text, 1.90.0*, above), and shows once 1.90.0 is
  released: nothing to do. Any change to it is Justin's, in App Store
  Connect, never by store-text's Write it.

**public/bluetooth.html, *What it does*,** in place of today's paragraph
("No editing or saving over Bluetooth: for those, use the desktop app, on
any unit but the VP4, which the app doesn't edit or save either way.").
test/limits.mjs holds today's sentence (the "/bluetooth sends a VP4 owner
to the computer" check); it moves to the new one in the same pull request,
keeping its point: no VP4 owner is sent to the computer for editing.

```html
<p>
  Presets, scenes, effects on and off, channels, tempo and the tuner (on a VP4, presets and
  scenes). From version 1.90.0 of the app, Edit opens over Bluetooth on an AM4, FM3, FM9 or
  Axe-Fx III too: turn knobs, change models and switch blocks on and off. Changes play right
  away; to keep one, save it on the unit itself. No saving over Bluetooth: for saving, moving
  blocks and renaming, use the <a href="/downloads">desktop app</a>, on any unit but the VP4,
  which the app doesn’t edit or save either way.
</p>
```

**public/bluetooth.html, after *Which units*,** a section the page does not
have yet:

```html
<h2>USB cable</h2>
<p>
  An AM4 can also plug straight into your phone or tablet with a USB cable: no computer and no
  adapter, with the same features as Bluetooth, Edit included. Plug it in, then Settings → My
  rig → Bluetooth. The FM3 can’t plug in this way, because its USB port isn’t MIDI.
</p>
```

**public/bluetooth-guide.html, *What's different from USB*,** the first
bullet, in place of "No editing or saving over Bluetooth.". The app's own
list no longer carries the editing line (it comes from the switch,
lib/editWords `editingLine`), so the guide's test reads this bullet apart
from the rest of the list.

```html
<li>No saving over Bluetooth: save on the unit itself. From version 1.90.0 of the app,
  knobs, models and effects on and off change in Edit on an AM4, FM3, FM9 or Axe-Fx III;
  before that version, and on a VP4, there is no editing over Bluetooth.</li>
```

**public/support.html, *By Bluetooth, with no computer*,** in place of
today's bullet ("...lets the app control it directly, with no editing or
saving."):

```html
<li><strong>By Bluetooth, with no computer.</strong> From version 1.89.0, a Bluetooth MIDI
  adapter plugged into your unit’s MIDI jacks lets the app control it directly, and from
  version 1.90.0 Edit opens over it on an AM4, FM3, FM9 or Axe-Fx III, with no saving: save
  on the unit itself. An AM4 can also plug straight into your phone or tablet with a USB
  cable, and does the same. It is part of the full version, under Settings → My rig →
  Bluetooth. The <a href="/bluetooth">Bluetooth page</a> says what it does and on which
  units, and Report a Bluetooth problem, on the app’s Bluetooth page, sends us a report in
  one tap. Bluetooth is in the iPhone, iPad and Android apps only: a web browser connects
  through a computer.</li>
```

### If Apple or Google says no to Edit

The same plan as Bluetooth's (*If Bluetooth has to be switched off, or
Apple says no to it*, above), for Edit:

- **A question, other words in the listing, or a better video:** answered in
  the console; no build (*No Edit video*, above, says how to film Edit). Other words in the app go as an update, with the
  restart line in the reply.
- **No to Edit itself, after a reply:** the entries in `EDIT_FROM_STORE` go
  back to null only if no 1.90.0 copy that opens it ever reached a customer,
  in a new build pair whose notes say editing over Bluetooth is not offered
  (one slot each, or one on the refusing phone alone, with the ledger's
  both-phones rule changed first, on purpose). And in the next update, with
  the website's "From version 1.90.0" sentences: the 9 November line in
  shared/whats-new.json, which says Edit opens from 1.90.0, comes out, since
  it reached every copy by update on the build pull request's merge.
- **After it is out, a unit at risk:** Edit closed on that unit alone, by
  the deliberate edits (its entry keyed to a later store version, its row
  and pin with the reason written in), Justin's say-so only, and a store
  version after it whose notes say so. Android: Halt rollout. iPhone: Pause
  Phased Release.

## 2.0.0: What had been the developer's own, for customers

**The store version that opens everything built on Justin's account since
1.90.0** (written 17 November 2026, release day):

> "I'm gonna go ahead and submit the build to Apple. Go ahead and submit
> the android build now. for 2.0.0. Enable all new features for all users
> that were on my account. Except for the scroll wheel for presets, I wanna
> just get rid of that altogether."

No new build. The builds are the pair of 16 November (TestFlight build 33,
Google Play's internal testing track), made for testers with five native
pieces in (CLAUDE.md, *Or build them for testers first*). Three pull
requests that day, in this order: the wheel out (#933, 1.92.7), release day
itself (#934, 2.0.0: the same five pieces into main, the fingerprint the
build's own, nothing switched on), and the one that opens the features
(2.0.1). From #934 on, an update reaches a 2.0.0 copy and no other, so the
1.90.0 copies in the stores, reviewed with notes that say there is no
saving and no moving blocks over Bluetooth, never get any of it. That is
why a plain switch was enough here where the notes had asked for a key to
the store version.

**The build carries none of it switched on.** Build 33's own copy of the
app is main as it was on 16 November, every one of these his account's.
A copy runs what is built into it on its first launch and takes the update
by the next (`fallbackToCacheTimeout` is 0), so the review notes say to
close the app and open it again.

What opens, each on every unit and connection its own section in CLAUDE.md
names:

- a phone turned on its side on Play, on what opens beside it and in Stage
  view (the smallest phones stay upright; iPads turn as before);
- over Bluetooth or the unit's USB cable: Save over the preset the unit is
  on (AM4, FM3, FM9, Axe-Fx III), Quick build and Starter chains on an
  empty preset, blocks in the unit's own order, knobs that follow the unit,
  the Output block's and each scene's level with the volume button (FM3,
  FM9, Axe-Fx III);
- a block's list settings under its knobs in Edit;
- on an Axe-Fx III: the NAM block's capture picked in Edit, and TONE3000
  from a held NAM block and from Edit's Capture screen;
- through a computer: the Axe-Fx III's and FM9's own blocks named on Play
  and in the chain editor (and in the browser and the computer's window);
- the metronome's choices (where it clicks, the flash, lining it up,
  following the unit's beat where it sends one);
- the Apple Watch's pages, Tempo page, tuner buttons, edge light and quick
  edit;
- the Done button on Apple's Bluetooth MIDI screen;
- the computer app's update shown on Phone & computer, with Update now for
  a Raspberry Pi.

**Most of it has never run on a real unit.** He chose to open it all the
same; CLAUDE.md, *Everything that was his account's is open*, keeps the
list of what is not proven, feature by feature. No text here says any of
it has been tried, and none promises more than the code does.

### The guideline pass for 2.0.0 (17 November 2026)

Apple's guidelines page said **Last Updated: October 16, 2026** that day,
the same as at the 1.90.0 pass, so nothing in them has moved since the last
submission. Apple's news since 8 November: macOS data-access changes (16
November, nothing to do with the phone app) and the Swift Student Challenge.
The two age-rating questions of 2 November (Shared Location; Dating and
Relationships) are due by 12 January 2027: both No.

What the pass found, and what was done:

- **Order (2.5.19, 2.3.1(a), the licence's 3.3.1(C); Google's rule on
  features switched on after review).** Sent for review as it sat, the
  build would have been reviewed with every new feature hidden and had them
  switched on afterwards. So the features open by update BEFORE Add for
  Review, on a copy only 2.0.0 owners have, and the notes describe each.
- **A customer could not sign out of TONE3000 (5.1.1(v)).** The only Sign
  out was on the Developer page. There is one for customers now, and the
  app's own Sign out and Delete account take the TONE3000 sign-in off the
  device too.
- **TONE3000's sign-in page could open any web address (2.3.6, the age
  rating's "no unrestricted web access").** It is held to TONE3000's own
  pages; anything else opens in the device's browser or not at all.
- **The privacy page did not name TONE3000 (5.1.1(i), 5.1.2(i)).** It has a
  section now, and TONE3000 is in its list of services.
- **A reviewer cannot reach TONE3000, or saving and Quick build over
  Bluetooth, without a unit (2.1).** The demo has no NAM block, and the
  notes say so; Save in the demo goes through its own pretend computer. A short private video of TONE3000 on his Axe-Fx III (hold a
  NAM block, TONE3000, sign in, Preview, Get) as video 5 is the cheap
  insurance, and is his to film; without it, the answer if Apple asks is a
  reply with that video, not a build (as *No Edit video* for 1.90.0).
- **The preset wheel (2.5.19).** A choice only the developer's account
  could see: taken out whole.
- **4.8 (login services) does not apply**: TONE3000 is not how anyone signs
  in to Fractal Remote. **2.5.6**: the sign-in page is Apple's WebKit.
- **App Privacy label: no new row**, and written down here because the
  label's own notes say search history is not declared. What goes to
  TONE3000 (a search, the tone and capture picked) goes under the player's
  own TONE3000 account, to a service the screen names, only when they open
  it; nothing of it reaches our servers. If Apple reads it otherwise, the
  row is Search History (App Functionality, linked, not tracking). Google's
  Data safety: the same reading (a transfer the person starts and expects
  is not "sharing"). (READ AGAIN ON 12 DECEMBER 2026, for Google only:
  "not sharing" stands, but Google's "collected" is any transfer off the
  device, "irrespective of whether data is transmitted to you or a
  third-party server", so the set-up sheet for 3.0.0 declares In-app search
  history as collected. Apple's label is as it was.)
- **Content rights**: the answer now covers TONE3000's tones, pictures and
  names as well as Fractal's product names: third-party content, shown with
  TONE3000's permission (keep their written approval to hand: 5.2.2 says it
  is "provided upon request").
- **User-made content (1.2, and the age rating's question).** TONE3000's
  list shows what its members uploaded: tones, pictures, descriptions, the
  maker's name. The age rating says the app has none. Apple may or may not
  count a catalogue from a third party. HIS TO DECIDE in App Store Connect;
  if it is raised, a "Report on TONE3000" link on each tone is an update.
- **Two permission texts are built into build 33 and are true as they
  stand**: Bluetooth ("change presets and scenes": it does more now, which
  understates and is not false) and Photos (bug-report screenshots; the
  profile photo uses the same picker, which asks nothing).
- Every address in the app and the listing answered that day.

### Notes for App Review, 2.0.0

App Store Connect → the 2.0.0 version → App Review Information → Notes. A
draft for pasting, started from the 1.90.0 notes as submitted (the reader
could not read App Store Connect on 17 November: its key answered "not
authorised"). About 2,760 bytes with four links of the usual shape, inside
Apple's 4000. No VP4 anywhere. The Tested on line has his iPhone's version;
the watch's brackets are his to fill. If video 5 is filmed, it goes on the
list as `5. TONE3000 on an Axe-Fx III: [link]` and "see video 5" after "The
demo has no NAM block."

```
A remote for Fractal Audio guitar units, by a Bluetooth MIDI adapter or a USB cable with no computer, or through a computer.

No hardware? Use the demo, no account needed: tap OK on the independent-app card, Get started, Got it, Start free demo, pick any unit, Play with ..., then Let’s go. Every screen but Bluetooth and TONE3000 works in the demo.

The demo account in App Review Information has the full version. In-app purchase: Unlock, at the top of the demo's Play; Restore is under Unlock Full Version.

If something below is missing, close the app fully and open it again: it finishes updating on its first launch.

New in 2.0.0:
• Turn the iPhone on its side on Play: scenes on one half, the chain on the other. Settings, sign-in and the purchase page stay upright.
• Over Bluetooth or USB, with a unit: Save over the preset the unit is on; Quick build and Starter chains fill an empty preset; blocks in the unit's own order; knobs that follow the unit; output and scene levels. Edit shows a block's list settings under its knobs.
• TONE3000 (tone3000.com, a third-party library of NAM captures, shown with its permission), Axe-Fx III only: hold a NAM block on Play, tap TONE3000, then search, Preview and Get. Sign-in is TONE3000's own page, with a free TONE3000 account. Once signed in, Settings, My rig, TONE3000 signs out of it, and so does the app's own Sign out. The demo has no NAM block.
• Settings, Metronome: where it clicks, an edge flash, lining it up with the unit.
• Apple Watch: Settings, Apple Watch, Watch pages orders and hides its pages; a Tempo page; hold a pedal for quick edit with the Digital Crown. On screen, the watch messages the iPhone app about every 20 seconds so taps go through; no background mode.
• Apple's Bluetooth MIDI screen has Done again.

Developer pages and the Axiom switch in Settings show only on the developer's own account, checked by the server.

Delete account: Settings, the account card, Delete account, "Delete my account" (video 3). Without the full version, it is at the foot of the purchase page.

Hardware: video 1, a real FM3 through a computer; video 4, Bluetooth on a real AM4.

Tested on: iPhone 17 Pro Max, iOS 27.2.1; Apple Watch [model], watchOS [version].

Services: Supabase (accounts), RevenueCat with Apple in-app purchase, Resend (email), Expo (updates), TONE3000 (captures, only when opened). Bluetooth and USB use no server.

Videos:
1. FM3 hardware: [FM3 video link]
2. Presets: [presets video link]
3. Deleting an account: [account deletion video link]
4. Bluetooth with an AM4: [Bluetooth video link]
```

### What's New in This Version, 2.0.0

App Store Connect → the 2.0.0 version → What's New in This Version. A draft
for pasting: 1085 characters of Apple's 4000.

```
• New: turn your iPhone on its side on Play and the screen splits in two, your scenes on one side and your pedals on the other.
• New: save from the app over Bluetooth or a USB cable. On an AM4, FM3, FM9 or Axe-Fx III, Save keeps your changes in the preset, with no computer.
• New: Quick build. On an empty preset, tap the blocks you want and the app puts them in and joins them up. Keep your own Starter chains in Settings.
• On an FM3, FM9 or Axe-Fx III over Bluetooth: your blocks in the unit's own order, knobs that follow the unit, and the output and each scene's level.
• Edit shows a block's list settings, like Bypass Mode, under its knobs.
• Axe-Fx III: pick the NAM block's capture in Edit, or hold a NAM block on Play and tap TONE3000 to browse, preview and get new captures.
• Metronome: choose where it clicks, flash the edge of the screen with or without sound, and line it up with your unit's click.
• Apple Watch: choose and order its pages, a new Tempo page, and hold a pedal for quick edit with the Digital Crown.
• Apple's Bluetooth screen has its Done button back.
```

### Description, 2.0.0 (App Store): one paragraph, his to change

He sets the listing himself, and nothing here writes to App Store Connect.
The live Description's EDIT YOUR TONE OVER BLUETOOTH paragraph ends "Save
on the unit when you find a sound you love.", which is out of date once
the app saves. A paragraph to put in its place, if he wants it:

```
On an AM4, FM3, FM9 or Axe-Fx III, open Edit and turn real knobs, change amp and effect models, switch blocks on and off and pick their channels. You hear every change right away, and Save keeps it in the preset, with no computer. On an empty preset, Quick build lays out a chain for you.
```

Keywords, subtitle and promotional text: as they are. No `tone3000` or
`nam` in the keywords (another company's name; 2.3.7).

### Google Play release notes, 2.0.0

Play Console → the release being promoted → Release notes (en-US): 444 of
Play's 500 characters. No Apple device named.

```
• Turn your phone on its side on Play: scenes on one side, pedals on the other.
• Save from the app over Bluetooth or USB on an AM4, FM3, FM9 or Axe-Fx III.
• Quick build fills an empty preset and joins it up.
• FM3, FM9, Axe-Fx III over Bluetooth: blocks in the unit's order, knobs that follow the unit, scene levels.
• Axe-Fx III: pick NAM captures, and get new ones from TONE3000.
• Metronome: where it clicks, an edge flash, and line it up.
```

### Google Play App access, 2.0.0: what to change

App content → App access → "Any other information". In 1.90.0's note, the
Edit paragraph says "it does not save (save on the unit itself), move
blocks…": replace that paragraph with the first below, and add the second.

```
Edit over Bluetooth, on an AM4, FM3, FM9 or Axe-Fx III: once connected, Play → Edit reads the unit's preset to turn knobs, change models, switch blocks on and off, pick a block's channel and its list settings, and Save over the preset the unit is on. On an empty preset, Quick build puts blocks in and joins them. It does not move or remove a block in a chain that has blocks, change modifiers or names, or pick cabs on an FM3, FM9 or Axe-Fx III. Not on a VP4. It talks only to the unit, through no server. A video of Bluetooth on a real AM4: [Bluetooth video link]

TONE3000, new in this version, on an Axe-Fx III only: holding a NAM block on Play offers TONE3000 (tone3000.com, a third-party library of NAM captures) to search, preview and get a capture onto the unit. It needs a real Axe-Fx III with a NAM block, which the demo does not have, and a free TONE3000 account, made on TONE3000's own sign-in page inside the app; this review account is not a TONE3000 account. Once signed in, Settings, My rig, TONE3000 signs out of it, and so does the app's own Sign out.
```

### Submission day for 2.0.0

Everything on GitHub is done by the time the features-on pull request has
merged and its update is out. What is left is Justin's:

1. **Before Promote release: one Android phone on the 2.0.0 test copy,
   connected through a computer or the Pi, and a report sent from it.**
   Google's own test machines never joined the relay on that build
   (report a345130c), and no Android copy of 2.0.0 has been seen
   connecting (CLAUDE.md has the whole of it, and the log line to read).
2. **App Store Connect:** a new version 2.0.0; build 33; paste the notes
   and What's New above; the Description's paragraph if he wants it;
   Content Rights (third-party content, with the rights: TONE3000 now as
   well as Fractal's product names); the age rating's two new questions,
   both No, and his answer on user-made content; anything waiting under
   Business; Add for Review.
3. **Play Console:** Test and release → Internal testing → the 2.0.0
   release → Promote release → Production; the release notes above; App
   access as above. Managed publishing is off, so it goes live when Google
   approves.
4. **The watch's two tuner pictures** in App Store Connect are his to
   replace: watch.yml, started by hand on main after release day, puts the
   new ones in the watch-screenshots release.

### Live day for 2.0.0 (each store's own day, not before)

**Done on 25 November 2026**, both stores at once, on Justin's word ("2.0.0
are live in both stores so please update that"): the numbers, and the two
pages, which now say saving, Quick build, the chain editor and renaming
work over Bluetooth from 2.0.0. The setup email and the Google Play
Description are still as they were (the two bullets below).

- public/store-versions.json: that store's number to 2.0.0. Moved early,
  it tells every 1.90.0 copy to update to a version its store cannot give.
- public/bluetooth.html and public/support.html still say there is no
  saving over Bluetooth and that moving blocks needs the desktop app: true
  of 1.90.0, which is what the stores offer until then. On the day 2.0.0
  is live in BOTH stores they say Save and Quick build, and that changing
  one block in a chain that has blocks still needs the computer.
- The setup email's "with no saving (save on the unit itself)" changes
  only with his yes and a redeploy (supabase/README.md).
- The Google Play Description (store/google-play) still says "No editing
  or saving" over Bluetooth: it changes when he asks for it on Google Play.
- CLAUDE.md's "is live in both stores" paragraph.

## 3.0.0: the next store version, both phones (drafted 11 December 2026)

**Marked [CHECK AT THE FINAL REVIEW]** below: what the final review (11
December 2026, against main at 2.7.20) could not settle by itself. Each
mark is taken out when its answer is in:

1. The Wear OS watch's switch: SETTLED 12 December 2026. "Yes switch the
   watch on for all users" (Justin). `WEAR_WATCH_FOR_EVERYONE` is true
   since 2.7.23, in a pull request merged before the build was started
   (docs/wear/README.md, step 11), so the Android build carries it
   switched on. With it false in the build, Google's reviewer (not his
   account, and on the copy built into a fresh install) would have got a
   watch that only waits.
2. The trial email [CHECK AT THE FINAL REVIEW]: App access says nothing of
   it while its switch is off. If it is on when Android goes for review,
   App access gains: "Trial emails: a trial account may get up to two
   emails from the developer about its trial, and one of them can add 7
   days (never to a trial started on an iPhone or iPad). Nothing changes in
   the app."
3. Build day: the build number in store/app-store/3.0.0.json is 35 since
   12 December 2026 (Expo build 1647094b…, the 3.0.0 pair's iPhone half;
   docs/expo-builds.md). Its Tested on line (`testedOn`) is his since
   12 December 2026: "I tested on an iPhone 17 pro max, iPhone Duo and
   watch ultra 2 all on 27.2.1" (the watch's 27.2.1 is read as watchOS
   27.2.1). No placeholder is left in the file. The store job refuses to
   write a text with a bracketed placeholder left in it; an unticked run
   only shows.

**Settled at the final review:**

- The developer-only sentence in the notes: Play's views
  (`PLAY_VIEWS_FOR_EVERYONE`, false) and the iPhone Duo's extras
  (`sidesAdmin`, `duoMine`) are his account's alone. If he opens either
  before the build, the third swap in store/app-store/3.0.0.json and App
  access's last paragraph change in that pull request. AND THE HOLD MENUS
  ON PLAY (`PLAY_HOLDS_FOR_EVERYONE`, false, 2.7.22, the day after the
  final review) are in both sentences since 12 December 2026: the read
  before the build found a his-account feature in the build that no
  review text named. The build's own copy has them shut either way. If he
  wants customers to have them during 3.0's life, they are opened by
  update BEFORE he sends 3.0 for review (the testers-first line allows
  it, as 2.0.1 did for 2.0.0), and that pull request takes them out of
  both sentences and adds a What's new line, a What's New line for Apple
  and a `notesNew` bullet. Opened after the review, with notes that call
  them the developer's, is what both stores forbid.
- The guideline pass's findings that were code are on main since 2.7.19
  (#1017); what is left is listed below, each with whose it is.
- TONE3000 in the demo: merged in 2.7.19 (Preview and Get say what they
  need), so the notes' sentence is true.
- The Wear OS watch app is on main (2.7.20), asleep. Every word about it
  for Google Play is in one place, store/google-play/wear-drafts.md.
- Every claim in the notes and What's New was traced to a switch that is
  true for every account on main, and the demo was traced through to the
  watch: with the switch on and the phone's half in the build, the phone's
  demo feeds the watch and takes its taps (read from the code; not seen on
  a watch).

**What it is.** Both phones' next store version, built for testers first
and released on Justin's word, exactly as 2.0.0 was (CLAUDE.md, *Or build
them for testers first*): no new feature is opened by it. It carries what
waits in docs/pending (the iPhone's MIDI-on-the-main-thread patch, and the
two permission sentences), and on Android the Wear OS watch app if it is
merged by then. Its texts are mostly catching up: Apple last reviewed 2.0.0
(18 November 2026), and 2.3.5's notes were never sent for review, so the
notes list what is new since 2.0.0. Google last reviewed 2.0.0 as well,
and much of what is listed below reached Android copies by update since.

### The guideline pass for 3.0.0 (11 December 2026)

Apple's guidelines page said **Last Updated: October 16, 2026**, the same
as at the 2.0.0 pass. Apple's news since 17 November: the tax and price
post (17 November) and the award winners (3 December), read by title only.
Still in force: the two age-rating questions of 2 November (Shared
Location; Dating and Relationships), due by 12 January 2027, both No; and
iPhone Duo screenshots, wanted from April 2027.

Google (fetched the same day; most of its pages show no date): phone apps
target API 36 and Wear OS apps API 35, from 31 August 2026; the Wear OS
quality checklist's newest entry is 15 June 2026 (since 12 March 2026 a
Wear app no longer has to be named in the listing); 16 KB page sizes from
1 February 2027; DEX optimization from 15 February 2027; Play Billing
Library 8 by 31 August 2027; Data safety's newest change-log entry is 5
December 2023.

What the pass found, one line each, and where it stands on main at 2.7.20
(the final review, 11 December 2026):

- **The review notes carried over were wrong for a build made from main**
  (the independent-app card step, "close the app and open it again", and
  TONE3000 "Axe-Fx III only"). Written fresh: store/app-store/3.0.0.json,
  below.
- **Google's App access note had the same card step and an old Bluetooth
  and TONE3000 paragraph.** Written fresh, below; his to paste.
- **The privacy page's trial paragraph** says one trial email, never more;
  since 2.7.15 there can be a second. On main since 2.7.19 (#1017), and
  live on the website with it.
- **The privacy page's TONE3000 paragraph** named the Axe-Fx III only; it
  works on the FM9 and AM4 too, and from Settings. On main since 2.7.19
  (#1017).
- **The two permission sentences** (photos, Bluetooth) understated what the
  app does. In the 3.0.0 build, and on main since release day (12 December
  2026); it waited as docs/pending/purpose-strings.patch.
- **The store-text job reported a deletion swap as done** without cutting
  anything. On main since 2.7.19 (#1017), tested in test/limits.mjs; none
  of 3.0.0's swaps is a deletion.
- **The website's walkthrough said the app works with a computer** to every
  phone browser. On main since 2.7.19 (#1017).
- **What's new names 2.3.5 as a store version.** For the release-day pull
  request: "From version 3.0.0 of the app (2.3.5 on TestFlight)".
- **Three server emails**: the setup email said the app does not save over
  Bluetooth; the full-access email said the computer app is needed; the
  download-link email had no reply address and did not say why it came.
  Each is changed in the repository and waits for his yes and a redeploy
  (supabase/README.md, *Words changed in three emails on 11 December 2026*).
- **Play's Data safety**, his: TONE3000's search words (declare In-app
  search history, or write down why not), and whether Device or other IDs
  has "Fraud prevention, security, and compliance" ticked. BOTH ARE IN THE
  SET-UP SHEET of 12 December 2026 (docs/play-console/sheet-1-setup.txt,
  Job 2): In-app search history declared as collected, not shared,
  optional, for App functionality, and the Fraud purpose ticked. Whether
  the sheet has been run is his to say; until he does, the form is as it
  was.
- **Trials lengthened by hand**: Give 7 more days on Developer → Trials
  also lengthens an iPhone or iPad trial. Apple asks only that the length
  be stated before a trial starts. His call.
- **TONE3000 in the demo**: a reviewer can now browse TONE3000's
  member-made captures without a unit, which makes the user-made-content
  question (1.2, and the age rating) easier to notice. His to answer, as at
  2.0.0; keep TONE3000's written approval to hand.
- **The two permission sentences, again**: the photos one left out the
  video a bug report can carry. The waiting patch says "a screenshot or
  video" since the final review.
- **The Wear OS watch**: the switch on before the build, on his word
  (mark 1, above); the watch opted in only after the phone's 3.0.0 is live
  on Google Play; a closed Wear track with only his address only if Play
  insists, and on his yes (the one exception to "no closed testing", the
  watch only); the watch sent apart from listing changes. Its steps are
  docs/wear/README.md's.

### Notes for App Review, 3.0.0

Written to App Store Connect by the store-text workflow's "A new version's
texts" box from store/app-store/3.0.0.json, on his word, never by hand
here. It changes the notes already there in place: the card step out, the
demo sentence shortened, the developer-only sentence, and 2.3.5's "New in"
block replaced whole by "New since 2.0.0". **They are 2,431 characters
(2,445 bytes)**, measured by running the script's own steps over 1.90.0's
notes as submitted, then 2.0.0's file, 2.3.5's and 3.0.0's, with four
links of the usual Google Drive length (what he changed by hand in App
Store Connect since then is not counted). That is 81 over the 2,350 he
liked; to come under it, the brackets after Play's views go. No VP4,
nothing about Android or a watch other than Apple's.

```
A remote for Fractal Audio guitar units, by a Bluetooth MIDI adapter or a USB cable with no computer, or through a computer.

No hardware? Use the demo, no account needed: Get started, Got it, Start free demo, pick any unit, Play with ..., then Let’s go. Every screen but Bluetooth works in the demo, Edit included.

The demo account in App Review Information has the full version. In-app purchase: Unlock, at the top of the demo's Play; Restore is under Unlock Full Version.

New since 2.0.0:
• Bluetooth: the app reconnects an adapter picked once in Apple's Bluetooth MIDI screen (CoreBluetooth, foreground only).
• With a unit over Bluetooth or USB: Edit chain, Rename, Copy channel, looper, modifiers, cab picker, the unit's click.
• NAM on the AM4 and FM9 too. Settings, TONE3000: in the demo it signs in and searches (a free TONE3000 account); Preview and Get need a unit with a NAM block.
• Hold a pedal on Play: Swap for another pedal or a NAM block; on an AM4's amp, Amp on / Amp off.
• Edit chain: Clear this preset (asks first, saves nothing).
• Settings, My rig, Backups, Restore preset in Edit and the AM4's volume button need a unit.

Developer pages and the Axiom switch in Settings show only on the developer's own account, checked by the server. Still being finished, and shown only there too: Play's views (preset tiles, iPad and iPhone Duo layouts), menus on a held scene or preset name, and the iPhone Duo's extras.

Delete account: Settings, the account card, Delete account, "Delete my account" (video 3). Without the full version, it is at the foot of the purchase page.

Hardware: video 1, a real FM3 through a computer; video 4, Bluetooth on a real AM4.

Apple Watch: open its app with the demo's Play on the iPhone.

Tested on: iPhone 17 Pro Max and iPhone Duo, iOS 27.2.1; Apple Watch Ultra 2, watchOS 27.2.1.

Services: Supabase (accounts), RevenueCat with Apple in-app purchase, Resend (email), Expo (updates), TONE3000 (captures, only when opened). Bluetooth and USB use no server.

Videos:
1. FM3 hardware: [FM3 video link]
2. Presets: [presets video link]
3. Deleting an account: [account deletion video link]
4. Bluetooth with an AM4: [Bluetooth video link]
```

Left out on purpose: Restart now (Expo updates are named under
Services), the setlist tap, Big pedals, Fit to screen, Done on every
sheet, the colour of the Axe-Fx III's name, the bigger account photo
(ordinary screens); the trial extensions (on the server; no new purchase,
price or trial length); the computer app's own changes; the Bluetooth
parts and their Amazon links (2.3.5's draft had a line; Apple asks for no
such line, and it was the largest to cut).

### What's New in This Version, 3.0.0

In the same file (`whatsNew`): 1,034 characters of Apple's 4000. Written for
an App Store 2.0.0 owner, whose copy stopped taking updates on 25
November, so it leads with what they have not had as a store version. No
Wear OS, no VP4, nothing that is the developer's only.

```
• Over Bluetooth or USB: Edit chain moves, adds and removes blocks; rename presets and scenes; and on an FM3, FM9 or Axe-Fx III, the looper, modifiers, cab picker and the unit’s own metronome click.
• Your Bluetooth adapter connects by itself after you choose it once, and again when it drops.
• NAM and TONE3000 on more units: the AM4 (firmware 3.00) and the FM9 (firmware 13.00), as well as the Axe-Fx III. TONE3000 has its own button in Settings.
• Hold a pedal on Play to swap it for another block, or swap the Amp for a NAM block. Its quick edit now says what the channel it’s on is playing.
• Backups: keep copies of your presets on your computer, or on your device over Bluetooth, and put one back. A save through a computer keeps the version it replaces, under Restore preset at the bottom of Edit.
• The AM4 has a volume button, for the preset and for the scene you’re on.
• Clear this preset, in Edit chain, to start fresh with Quick build.
• Tapping a song in a setlist sets its scene and tempo too.
• Many Bluetooth fixes.
```

### Description, 3.0.0 (App Store): two sentences, his to take or leave

The file's `description` is empty, so the job writes nothing to the
Description. The live one is not untrue, only short of the FM9 and AM4 for
NAM. If he wants it brought up to date, these two pairs go into
`description` in store/app-store/3.0.0.json before the job is run:

```
"NAM AND TONE3000 ON THE AXE-FX III"  →  "NAM AND TONE3000 ON THE AXE-FX III, FM9 AND AM4"
"Or hold a NAM block, tap TONE3000 and browse"  →  "Or hold a NAM block, or open TONE3000 in Settings, and browse"
```

### Description, the next App Store version: the VP4 among the units

"Yes, you can send a wording to Google and you can add the VP4 into the
Apple stuff. That's fine. I just didn't want the VP4 listing as limited with
Apple. Definitely add that it's a supported device, just like everything
else" (Justin, 17 December 2026). Since 3.0.23 a VP4 is driven as an AM4 for
every account. Apple changes a live version's Description only with a new
version, so these two lines go into the next one's texts (its
store/app-store/<version>.json, start from Show the texts), and nothing else
about the VP4: no "in part", no list of what it does not do.

- SUPPORTED UNITS: `FM3, FM9, Axe-Fx III, AM4 and VP4.`
- The trademark line: `“Fractal Audio”, “Axe-Fx”, “FM3”, “FM9”, “AM4” and “VP4” are trademarks of Fractal Audio Systems, LLC, used here only to say which hardware this app works with.`

Google Play's Description says the same since 17 December 2026 (play-text,
Write it, run 50117651126, sent to Google's review).

### Google Play release notes, 3.0.0

Play Console → Production → the new release (made from the library,
version code 18) → Release notes (en-US): 334 of
Play's 500 characters. No Apple device named. Android owners have had
nearly all of this by update.

```
• Over Bluetooth or USB: Edit chain, rename, the looper, modifiers, cab picker and the unit’s click.
• NAM and TONE3000 on the AM4 and FM9 too. TONE3000 is in Settings.
• Hold a pedal to swap it for another block.
• Backups, and Restore preset after a save.
• AM4 volume button.
• Tapping a song in a setlist sets its scene and tempo.
```

No line about the watch here: the phone is promoted before the watch is
opted in, so the phone's public notes would promise a watch app nobody can
install yet. The watch's own track carries its notes
(store/google-play/wear-drafts.md). Release notes are public: no
reviewer's steps in them, the watch's least of all (they go in App access,
below).

### Google Play App access, 3.0.0

App content → App access → the review account's instruction → "Any other
information", in place of the whole of what is there now. The card step,
the Bluetooth paragraph ("does not move or remove a block … change
modifiers or names, or pick cabs") and TONE3000 "on an Axe-Fx III only"
are not true of the 3.0 build. IT GOES IN ON RELEASE DAY, WITH THE
PRODUCTION RELEASE (Create new release → Add from library, version code
18; "the promote" in older words here), NOT BEFORE. This section said "any day, before the build", because
the card left main with 2.4.5; but a fresh install of Android's live 2.0.0
build runs the copy built into it on its first launch
(`fallbackToCacheTimeout` 0), card and all, so until 3.0 is what a reviewer
installs, the note that is in Play Console now (with its card step) is the
true one. An independent read of the sheet written for his browser
assistant found it (12 December 2026; *Google Play Console by a browser
assistant*, below).
The review login and the video link stay the placeholders they are here.

```
This account has the full version.

No hardware? The app has a full demo that needs no account and no gear:
  1. Tap "Get started"
  2. Tap "Got it"
  3. Tap "Start free demo"
  4. Choose any unit, tap "Play with ...", then "Let’s go"
The demo's Edit opens the editor on a simulated unit, the way it works through a computer.

Delete account: Settings (the gear, top right) → the account card at the top → Delete account → "Delete my account". A new account without the full version opens on the purchase page instead, and Delete account is at the foot of that page. Please try it on a new account, not this one.

Free 7-day trial: a NEW account (not this one) sees "Start 7-day free trial" on the purchase page. One per account and one per device. It ends by itself after 7 days and charges nothing.

Bluetooth, part of the full version: the phone controls an AM4, FM3, FM9, Axe-Fx III or VP4 with no computer (a VP4: presets and scenes), through a Bluetooth MIDI adapter on the unit's MIDI jacks, or a USB cable into the phone. Settings (the gear, top right) → My rig → Bluetooth. The row is there only on a device with both MIDI and Bluetooth LE, so an emulator without them does not show it. Tap a unit, then Connect. Only then does Android ask for Nearby devices (Location on Android 11 and older, which Android needs to find a Bluetooth device; the app never reads where the phone is).

Edit over Bluetooth or a USB cable, on an AM4, FM3, FM9 or Axe-Fx III: once connected, Play → Edit turns knobs, changes models, switches blocks on and off, picks a block's channel and its list settings, and Saves over the preset the unit is on. Edit chain moves, adds and removes blocks, Clear this preset empties one, and Quick build fills an empty preset. Rename, Copy channel, modifiers, the cab picker, the looper's buttons, the unit's metronome click and an FM3's Footswitches page work there too. Not on a VP4. It talks only to the unit, through no server. A video of Bluetooth on a real AM4: [Bluetooth video link]

NAM and TONE3000: on an Axe-Fx III, an AM4 with firmware 3.00 or an FM9 with firmware 13.00, holding a NAM block on Play, or Settings → TONE3000, opens TONE3000 (tone3000.com, a third-party library of NAM captures) to search, preview and get a capture onto the unit. Searching and TONE3000's own sign-in page work in the demo, with a free TONE3000 account (this review account is not one); Preview and Get need a real unit with a NAM block. Settings → My rig → TONE3000 signs out of it, and so does the app's own Sign out.

Backups (Settings → My rig → Backups), Restore preset in Edit and the AM4's volume button need a real unit.

Only on the developer's own account: Settings has Developer pages (messages, customers, sales, trials, giving access, app health, testing tools) and a switch for his other app, Axiom; and Play has things still being finished (preset tiles, layouts for tablets and folding phones, and menus on a held scene or preset name). No other account sees them, this one included: the Developer pages are checked by the server, and the rest go by the account signed in.
```

The watch's paragraph for App access is store/google-play/wear-drafts.md's
(*App access: a paragraph for the review*), pasted after the NAM one with
the phone's own 3.0 or, at the latest, when the watch is opted in. It is
the only one: a second draft that stood here told the reviewer to sign in
and then open the demo, which is reached before the sign-in, not after it.

### Google Play: the Wear OS sentence and the watch's pictures

The Description's line for the watch is store/google-play/wear-drafts.md's
(one bullet at the end of WHAT IT DOES), sent by play-text only when he
asks, once the watch itself is live. It says "Wear OS" and promises only
the watch's pages: no tile, complication or always-on screen is named,
since the first watch app has none.

The pictures Google asks for (Wear OS quality checklist, WO-G5): at least
one, square (1:1), the app's own screen only, no device frame, no text or
graphics added, no transparent background or masking. wear.yml's emulator
job takes them from the real app on a large round Wear OS emulator, in the
watch's own demo (the `wear-play-screens` artifact: Scenes, Pedals,
Presets, Tempo, the Tuner and quick edit). The ones he picks are kept in
store/google-play/screenshots/3.0.0/wear/ and added in Play Console.

### Submission day for 3.0.0

Testers first, then release on his word, as 2.0.0 (CLAUDE.md, *Or build
them for testers first*):

0. **Before the build, on his word:** the pull request that turns the
   watch on for every account (`WEAR_WATCH_FOR_EVERYONE`, with its What's
   new line marked for Android and worded "From version 3.0.0 of the
   app"). Its checks green, and the free compiles green on main with every
   waiting patch in (duo.yml by hand for the iPhone, android-minified's r8
   job for Android, wear.yml for the watch).
1. **His yes to the build pair.** Then mobile.yml by hand: platform `all`,
   profile `production`, Send ticked, "Build the next store version"
   ticked, "The version number the stores show for this build" at 3.0.0,
   "Send Android to Google Play's internal testing track" ticked, AND
   keep_packages ticked: seven Expo packages are behind Expo's newest
   patches (11 December), and without the box the run stops at expo-doctor
   before anything is queued (no slot spent, a run wasted). Lining the
   packages up is never done in this build: it would move main's own
   fingerprint. The iPhone goes to TestFlight, Android to Play's internal
   track.
2. **The first pull request after it** writes a December section in
   docs/expo-builds.md (the build's row, and a "Left this month: N iOS, N
   Android" line from his own count), and docs/pending/next-store.json:
   the two phones' values from the build's runtime version on expo.dev,
   checked against `npm run fingerprint` with the patches in, and the Apple
   Watch's hash, which no waiting patch moves. THE BUILD WAS STARTED ON 12
   DECEMBER 2026 (docs/expo-builds.md), and its runtime versions are ios
   51fc6f1b…, android d0ced8b5…, with the watch 34149f04…: those are what
   next-store.json holds. The figures measured here at 2.7.20 (ios
   6976f477…, android 14143ee7…) were NOT the build's: a fingerprint
   measured in a working copy here is not GitHub's, even in a real copy,
   so only the build's own record and web.yml's `testers` job are believed.
   `node scripts/next-store.mjs --strict` (that job) before it merges.
3. **The iPhone's testers try it on TestFlight; the Android build is on
   no phone before release day** (no testing track for the phone app, his
   word of 12 December 2026: step 6). Every merge publishes twice until
   release day.
4. **Release day, on his word. IT WAS 12 DECEMBER 2026**: "Yes, release
   3.0 now on both Android and Apple" (Justin, the day of the build, with
   the iPhone build run on his iPhone 17 Pro Max, iPhone Duo and Apple
   Watch Ultra 2). Done in one pull request, as written here: the pull
   request that applies docs/pending
   to main, deletes the patches and next-store.json, moves the app's number
   to 3.0.0 and records the fingerprint, which has to be next-store.json's
   own; What's new's 2.3.5 line to "From version 3.0.0 of the app (2.3.5 on
   TestFlight)"; the privacy page's paragraph about a watch (a computer
   release: what the phone sends a watch and the watch sends back, and
   that each keeps the last picture until the next replaces it; never
   "nothing is kept"); the README's table emptied with the patch files;
   and test/bluetooth.mjs keeping only the new permission sentences.
   `WEAR_WATCH_FOR_EVERYONE` is already true by then (step 0). When to
   merge it WAS his, and he chose the first, 12 December 2026 ("release
   3.0 now"): on the day he submits, as at 2.0.0, which freezes
   every Android 2.0.0 copy on its last update for as long as the review
   takes; or once both stores have approved, which keeps those copies on
   fixes until then (the testers' second update reaches the 3.0 builds,
   the reviewers' included, either way).
5. **App Store Connect.** There can be only one version in preparation,
   and 2.3.5 is there (PREPARE_FOR_SUBMISSION, never sent). Since the
   final review the job gives that version the number 3.0.0 itself and
   keeps the notes he left on it (the unticked run says "would be
   renumbered"); he can also change the number by hand in App Store
   Connect first, which comes to the same. NOT deleted: then the job
   starts from 2.0.0's notes, finds the developer-only sentence missing
   and writes nothing. Apple's answer to the renumbering has not been
   seen: if it is refused, the run stops there with Apple's own reason,
   and the by-hand way is the fallback. Put the build number in store/app-store/3.0.0.json and
   fill in its Tested on line. Run store-text's "A new version's texts"
   UNTICKED first: a "missing" means that swap's left side has to be copied
   from what is really there. THE UNTICKED RUN OF 12 DECEMBER 2026 (run
   48942144977, with build 35 in the file) said: version 2.3.5
   (PREPARE_FOR_SUBMISSION) would be renumbered to 3.0.0 keeping its
   notes; "build 3.0.0 (35) is VALID", so the iPhone build reached App
   Store Connect; What's New would change; the first two note swaps
   match; and the third was MISSING. The notes Apple holds on 2.3.5 (Show
   the texts, the same morning) have the developer sentence in its short
   form, ending "checked by the server.", with no word of the two
   layouts: the sentence added to store/app-store/2.3.5.json on 3
   December is not in App Store Connect. So the third swap's left side is
   the short sentence since 2.7.26, and its right side is unchanged. The
   Tested on line is his since the same day (item 3, above). THE UNTICKED
   RUN FROM MAIN AFTER THAT (run 48945200733, main at 2.7.26) said every
   note change "changed", build 35 VALID, 2,445 bytes of 4,000 and no
   placeholder left. WRITTEN THE SAME DAY, on his go-ahead for that one
   run (run 48946243773): "renumbered: version 2.3.5
   (PREPARE_FOR_SUBMISSION) to 3.0.0, keeping the notes on it", "attached:
   build 35", "written: en-US whatsNew", "the notes are written and read
   back the same"; a Show run after it (48946305595) has 3.0.0 in
   preparation with What's New at 1,034 characters, the New since 2.0.0
   block and his Tested on line. So Apple took the renumbering. Left, his: the age rating's two
   questions (both No), his answer on user-made content, Content Rights as
   before, and Add for Review, which is his.
6. **Play Console, his.** App access as above (with the production
   release, not before). Data safety's two changes are in: his assistant made them and
   sent them for review on 12 December 2026 (sheet 1, below). NO INTERNAL
   TESTING TRACK FOR THE PHONE: "I don't want to do an internal testing
   track. Why are we doing that?" (Justin, 12 December 2026, after being
   told to start the paused track again.) So the phone's internal track
   stays paused, he joins no tester link, and Android 3.0.0 (version code
   18) goes straight to production on release day, his word. HOW depended
   on whether Expo's upload of 12 December landed on the paused track, AND
   IT DID: Expo's own record of the build (its GraphQL API, read on release
   day with the session's Expo token: the build's `submissions`) has one
   submission, FINISHED, no error, track internal, release status
   COMPLETED. So version code 18 is in Play's library and the second way
   below is the one (sheet 2). If it had not, mobile.yml sends
   the same build with platform android, profile production and Skip
   building ticked, the testing box UNTICKED, after release day's merge
   (the job refuses it while docs/pending/next-store.json is there). If
   it did, Play will not take the same version code twice, so the release
   is made inside Play Console: Production → Create new release → Add
   from library, choosing version code 18, with the release notes above
   (Google's documented way to reuse an uploaded bundle; NEVER Promote
   release from the paused internal track, which Google's help does not
   say can be promoted from, and which sheet 2 forbids). No second build
   either way.
7. **The watch**: opted in only after the phone's 3.0.0 is live on Google
   Play (docs/wear/README.md, step 12), promoted from its internal testing
   track (a closed Wear track only if Play insists, on his yes), on its
   own, with no listing change beside it.

### Google Play Console by a browser assistant

"Give me the instructions on what to do in Google play console for grok
bot to submit whatever you can't yourself" (Justin, 12 December 2026). He
hands a sheet of clicks to an assistant that drives his browser. What
GitHub can do is not in a sheet (the watch to its test track with wear.yml,
Android 3.0 to Google Play with the build, the listing's words and the
phone's pictures with play-text, on his word). What only Play Console does
is: a user's permissions, form factors and their tracks, tester lists, App
access, Data safety, Send for review, a promote to production, and the
Wear OS opt-in.

Three sheets, two written:

1. **Set-up, any day** (docs/play-console/sheet-1-setup.txt, given to him
   12 December 2026, AND DONE THAT DAY: *What sheet 1 found*, below): the
   listing robot's "Release apps to testing tracks" tick; Data safety's
   two changes, sent for review alone; the Wear OS form factor added, NOT
   opted in; the phone's tester list ticked on the Wear OS internal
   testing track. Nothing in it releases anything.
2. **Release day for Android 3.0.0** (docs/play-console/sheet-2-release.txt,
   written on release day, 12 December 2026; with step 6 above): the 3.0.0
   release saved in production from Play's library (Production → Create
   new release → Add from library, version code 18), then App access
   replaced with the 3.0.0 note, then one Send for review of exactly those
   two. The release first, so one that fails leaves the old note in
   place. No testing track is started or joined for the phone.
3. **The watch, after Android 3.0.0 is live** (not written;
   docs/wear/README.md steps 9 and 12): the Wear OS pictures, the watch's
   paragraph in App access, the opt-in, the promote. Google's own page
   (developer.android.com, *distribute-wear*) says a release has to be in
   a CLOSED testing track before the opt-in is offered; Play Console's
   own list under Wear OS, as his assistant read it, asks only for "a
   testing track". NOT SETTLED until the opt-in is tried: his yes may
   still be needed for a closed Wear OS track with just his own account
   (docs/wear/README.md step 13).

Two skeptics went through the first draft before he had it (one against
this repository, one against Google's help pages as they were that day),
and what they found is how the next sheet is written:

- **A STOP ends one job, not the sheet**, and says to leave without
  saving. The draft's STOP in a job did not say whether to save.
- **Nothing private rides on the clipboard.** The draft copied the
  private video link, then pasted the new note, which overwrites it, with
  the old text already deleted. For sheet 2: the link is kept in the
  assistant's own notes for that job, never reported back; the box is
  checked (first words, last words, no square brackets, the link in its
  place) BEFORE saving; on any doubt, Cancel, so the old text stays.
- **The note has never been in at that length.** Google publishes no
  limit; the longest known to have gone in was 1,780 characters, and the
  3.0.0 note is about 3,100. A box that cuts text off says nothing. Sheet
  2 has to stop, unsaved, if the end of the text is missing.
- **More than one set of sign-in details, or an empty username or
  password box when the set is opened, is a STOP**: saving could wipe the
  reviewer's password.
- **Send for review is by what is listed, never "everything".** Only
  items the sheet's own jobs made; anything about Wear OS, a form factor
  or a track is never sent by a set-up sheet (a refused Wear OS item can
  hold the phone's listing changes: docs/wear/README.md step 14). An empty
  list is reported, not explained away: with Managed publishing off,
  nothing is SENT by itself, only published once approved.
- **Data safety ends on the form's own last button**, never "Save as
  draft". The draft said "Submit"; on 12 December 2026 it read "Save".
- **The Wear OS internal track needed no making**: the draft allowed a
  "Create track" press, and with "Wear OS only" chosen the page was
  already there. Still no "Create new release", ever, from a sheet.
- **The assistant types no email address** (but the robot's, into the
  user search) and uploads nothing. A demand for a Wear OS screenshot at
  the form factor step is a STOP: the pictures are in wear.yml's
  wear-play-screens artifact, and adding them from GitHub is not built
  yet (the Publisher API takes them as `wearScreenshots`).

#### What sheet 1 found (his assistant's report, 12 December 2026)

It did every job but two small things: Job 4 had no track to choose, and
it could not read the testers' link. Play Console as it was that day,
which is how the next sheets and docs/wear/README.md are worded now:

- **The robot.** fractal-remote-listing has, on Fractal Remote: View app
  information (read-only), View app quality information (read-only, locked
  on), **Release apps to testing tracks** (new), Manage store presence,
  Manage policy declarations (locked on). The way in was tick, Apply, Save
  changes, Yes ("User details updated"). Release to production is
  unticked, and Play ticked nothing by itself. One stray click on "Set
  access expiry date" on the robot's page: the switch stayed off and
  nothing was saved (worth a look that it is still off if the robot is
  ever refused). fractal-remote-play was not touched. (Not from the
  report, and Google's general caution: a new permission can take up to a
  day to reach its interface.)
- **Data safety.** Under Device or other IDs, "Fraud prevention, security,
  and compliance" was NOT ticked, and is now. In-app search history was
  added: collected, not shared, not ephemeral, optional, App functionality
  only. The last button read "Save", not "Submit". Publishing overview had
  one item, "App content › Data safety", under a heading the assistant
  read as "Changes not yet submitted for review" (Google's help calls it
  "Changes not yet sent for review"); it was sent with "Send changes for
  review" ("1 change sent for review") and then stood alone under
  "Changes in review".
- **Wear OS.** Add form factor → Wear OS applied at once: no Save, no
  question about tracks, no picture asked for, no review item made. The
  row has Remove, and no Manage and no Releases choice. It lists three
  things: "Upload Wear OS
  screenshots for all store listings", "Release a Wear OS app bundle or
  APK to a testing track", and "Opt-in to Wear OS and agree to the review
  policy", locked until the first two are done. Google's help page
  (answer 13295490) still describes a "Use a dedicated release track"
  choice; the console no longer has one, and Wear OS gets its own tracks
  by itself, as "Wear OS only" in the list at the top right of each
  testing page. Android XR read "Active" on that page before and after:
  not ours, left alone. A hidden "Accept the Terms of Service to start
  using inline installs" dialog on the same page was left alone too.
- **Testers.** The phone's internal testing track has the list "Testers"
  (1 tester) ticked and "Closed testers" (19) unticked. With "Wear OS
  only" chosen the internal testing page was already there (no Create
  track); "Testers" is ticked on it and saved. The link was copied ("Web
  link copied") and could not be read by the assistant: Copy link on the
  Wear OS Testers tab is his. Google says the link shows only once the
  app is published (it is), and that it can take some hours after a
  track's first release.
- **THE PHONE'S INTERNAL TESTING TRACK IS PAUSED** ("This track is
  paused", Inactive, 2.0.0 on it). Google: after a test is ended "testers
  do not receive updates". So the 3.0 Android build, which is sent there,
  reaches nobody until the track is started again (his click, and not in
  any sheet's allowed list: Google's help describes only pausing, Manage
  track and then Pause track near the top right, so the button is most
  likely there and called Resume track, and that is not certain). Whether an upload to a
  paused track is taken at all is NOT KNOWN; a submission that fails needs
  no second build (mobile.yml's Skip building box, with the testing box).
  KNOWN SINCE RELEASE DAY: it was taken (Expo's record of the build:
  FINISHED, track internal; step 6), so production is made from the
  library.
  SINCE THE SAME DAY HE DOES NOT WANT THE TRACK ("I don't want to do an
  internal testing track"): it stays paused, nobody is told to start it
  again, and Android 3.0.0 goes to production on release day, with Skip
  building, profile production and the testing box UNTICKED, or from
  Play's library where the upload landed (step 6, above).
- **App access was not opened**, as the sheet said.

What it changes here: the watch's send (scripts/wear-release.mjs) now
refuses while Google is reviewing something else for the app, because
Google's default for a commit is to CANCEL a review in progress and send
everything again, and Data safety was in review the day the watch was
ready to go. Its "over_review" box sends anyway (right for a form, wrong
while an Android build is in review). EXPO'S OWN SUBMIT IS NOT OURS TO
SET: whether the 3.0 Android upload to internal testing cancels and
resends a review in progress is not known (the repository has no copy of
eas-cli's submit to read). For Data safety that costs its place in the
queue and nothing more; ON ANDROID'S RELEASE DAY, NOTHING IS UPLOADED OR
SENT BY GITHUB WHILE 3.0 IS IN GOOGLE'S REVIEW without thinking of this
first.

STILL NOT KNOWN: whether a Wear OS release on the internal track needs
its pictures first (the console lists them as two separate things to do,
which suggests not); whether the internal track is enough for the opt-in;
whether one join link covers both tracks (each has its own Testers tab,
so take both).

### Live day for 3.0.0 (each store's own day, not before)

- public/store-versions.json: that store's number to 3.0.0. Moved early, it
  tells every 2.0.0 copy to update to a version its store cannot give.
- When both are live: the website's pages for anything they say only from
  3.0.0, and CLAUDE.md's "is live in both stores" paragraph.
- The Wear OS sentence in the Google Play Description, when he asks, once
  the watch is live.

## 3.0.80: the next store version, both phones (built 29 December 2026)

"I do wanna do the android and iPhone builds today" (Justin, 29 December
2026). Built for testers first, as 2.0.0 and 3.0.0 were (docs/expo-builds.md
has the row; CLAUDE.md, *Or build them for testers first*). What it carries
that an update cannot: the store's own review pop-up, two Android Bluetooth
crash fixes, and the Apple Watch's words while the tuner shows on the unit
alone. (An Android phone that keeps going for its watch while locked was in
the first Android build, version code 19, and is out of the one that goes to
Google: below.)

THE iPHONE GOES FIRST, BY ITSELF: "can you submit the iOS to review so that
will release automatically once it's done being checked by Apple?" (Justin,
29 December 2026). Its texts are written by store-text and it is sent by
store-submit (CLAUDE.md, *THE iPHONE'S 3.0.80 GOES FIRST*). SENT TO APPLE 29
December 2026 (store-submit run 52588974920: WAITING_FOR_REVIEW, release
after approval). APPROVED AND LIVE 31 December 2026, 00:11 UTC, by Apple's own
listing. Android's was handed to GrokBot the same day it was sent, with
docs/play-console/sheet-4-release.txt, first WITHOUT THE VIDEO, on his word
("send without video"), and GOOGLE WOULD NOT TAKE IT: the form's Save stays
grey until its Video link has something in it, and the release cannot be
saved without the form. Nothing was sent.

ANDROID GOES WITHOUT THE VIDEO, FROM A SECOND BUILD: "Yeah, let's skip the
video for now. Just put it on the back burner for later on. ... go ahead and
send the android build without that" (Justin, 30 December 2026). wear-wakes
is on the shelf (docs/shelf/README.md) and the new build, version code 20,
has no service for Google to ask about. docs/play-console/sheet-5-release.txt
puts it in the draft in place of 19 and sends it.

SENT TO GOOGLE'S REVIEW ON 31 DECEMBER 2026, by GrokBot with sheet 5: version
code 20 at 100%, no error and no warning on the preview, nothing about a
foreground service. APPROVED AND LIVE THE SAME DAY: the public listing says
"Updated on Dec 31, 2026" and carries the release notes below, in every country
looked at (read 19:57 UTC). public/store-versions.json says 3.0.80 for both
stores.

STILL TO DO ON GOOGLE PLAY: the reviewer note. It was NOT replaced: "Sign in
details" lists three sets of instructions now, and sheet 5 stops at more than
one. So the note Google has is 3.0.0's (sheet 4 stopped before that job too, so
nothing in it speaks of a service). docs/play-console/sheet-6-reviewer-note.txt
replaces it, in the set named "Full version (review account)" and no other.
ITS FIRST VERSION STOPPED TOO (GrokBot, 31 December 2026, nothing changed): it
looked for a web link to keep and the note Google has holds none. So the second
version puts the note in without its sentence about the video; Google approved
3.0.80 with no link there. What GrokBot found on that page, for the next sheet:
the sets are "Demo, no account", "Full version (review account)" and "Wear OS
watch"; the username and the password box of the second both hold something; and
the editor's three buttons are "Close", "Add" and "Discard changes" (no Apply,
Save or Update), so "Add" is what keeps a change, and the list is counted again
after it.

### Before it can go to either store

1. **No video** (30 December 2026, above): the Android build that goes out
   has nothing Google wants one for.
2. **The iPhone's Tested on line** (`testedOn` in store/app-store/3.0.80.json):
   what it was really run on. On 29 December TestFlight had build 36 on no
   device (Show the texts says it), so the line names his iPhone with 3.0.0
   and its updates, and the simulator GitHub opened this version on (duo.yml
   run 52571917243).
3. **The guideline pass, 29 December 2026**: Apple's page still says "Last
   Updated: October 16, 2026", as at 3.0.0, and nothing in Apple's news since
   then asks anything of this app. New in this version for a reviewer: the
   review pop-up (5.6.1: only StoreKit's own ever asks, never a card of the
   app's first; lib/reviews) and the log sent by itself after a Yes (5.1.1,
   5.1.2: asked first, said on the privacy page, linked to the account, and
   the label's Other Diagnostic Data already says so). The privacy label
   needs no change (*App Privacy*, above).
4. **The Description's two lines that name the VP4** (*Description, the next
   App Store version*, above): in the file, as two swaps on what is live.
5. **Release day's pull request**, about a week after 3.0.80 is live in BOTH
   stores (it is, since 31 December 2026, so about 7 January 2027): until
   then the 3.0.0 copies take main's own update and the 3.0.80 copies the
   second one, so nobody is left behind. The three patches into main in
   the README's order (store-review brings a package: `npm ci` in mobile
   from the patched lock, then `npm run notices`), the patch files and
   next-store.json deleted, the recorded fingerprint next-store.json's own.

### Notes for App Review, 3.0.80

3.0.0's, with the New since block and the Tested on line replaced by the
store job. They are 2,247 characters with the links' names in.
SENT SAYING THE LAYOUTS ARE THE DEVELOPER'S ACCOUNT'S ALONE, and since 3.0.84
(29 December 2026) every account has them, by update, while this version waited
for review: Justin was told that and said yes. If Apple asks about Settings →
Appearance → Layout, that is the answer, and the next version's notes say it.

```
A remote for Fractal Audio guitar units, by a Bluetooth MIDI adapter or a USB cable with no computer, or through a computer.

No hardware? Use the demo, no account needed: Get started, Got it, Start free demo, pick any unit, Play with ..., then Let’s go. Every screen but Bluetooth works in the demo, Edit included.

The demo account in App Review Information has the full version. In-app purchase: Unlock, at the top of the demo's Play; Restore is under Unlock Full Version.

New since 3.0.0:
• Rating: after a saved preset the app may ask for one with Apple's own pop-up (StoreKit), once a real unit has been connected on four different days, and no more than every 120 days. Never in the demo.
• Hold a pedal on Play, tap its model's name: pick another model.
• Edit: a dot marks where a knob started, a double tap goes back. Scene levels in the Output block are knobs.
• Settings, Appearance: the tuner on the unit only.
• The unit's name, top right: a card for each unit connected over Bluetooth.
• Settings, Feedback: a message, a picture and the app's log. "Help make Fractal Remote better?" asks once; only after a Yes is the log sent by itself when something goes wrong.

Developer pages and the Axiom switch in Settings show only on the developer's own account, checked by the server. Still being finished, and shown only there too: Play's views (preset tiles, iPad and iPhone Duo layouts), menus on a held scene or preset name, and the iPhone Duo's extras.

Delete account: Settings, the account card, Delete account, "Delete my account" (video 3). Without the full version, it is at the foot of the purchase page.

Hardware: video 1, a real FM3 through a computer; video 4, Bluetooth on a real AM4.

Apple Watch: open its app with the demo's Play on the iPhone.

Tested on: iPhone 17 Pro Max, iOS 27.3 (3.0.0 with its updates); iPhone 18 Pro Max simulator, iOS 27.0 (this version).

Services: Supabase (accounts), RevenueCat with Apple in-app purchase, Resend (email), Expo (updates), TONE3000 (captures, only when opened). Bluetooth and USB use no server.

Videos:
1. FM3 hardware: [FM3 video link]
2. Presets: [presets video link]
3. Deleting an account: [account deletion video link]
4. Bluetooth with an AM4: [Bluetooth video link]
```

### What's New in This Version, 3.0.80

```
• Hold a pedal on Play and tap its model’s name to pick another, like one drive for a different drive.
• Edit: a dot shows where a knob started, and a double tap goes back to it. Scene levels in the Output block are knobs now.
• New amps, effects and cabs from the latest AM4, FM3, FM9 and Axe-Fx III firmware. On an FM9 or Axe-Fx III, pick a DynaCab by name.
• Axe-Fx III Mark II and Turbo: all 1,024 presets.
• Tap your unit’s name to switch between the units you’ve connected over Bluetooth.
• The tuner can show on your unit only, if you like.
• Over Bluetooth: an AM4 is quicker, a tap that gets lost is sent again, and a pedal you switch at the unit shows on Play.
• iPad: the scene buttons keep one place and size for every preset.
• iPhone Duo: the buttons run down the side strip, so Play gets the whole height.
• Send feedback, with the app’s log, from the front of Settings.
```

### Google Play release notes, 3.0.80

417 of Play's 500 characters. "Your Wear OS watch works with the phone
locked." was the fourth line until 30 December 2026: that part is on the
shelf (docs/shelf/README.md), and not in the build that goes out.

```
• Hold a pedal and tap its model’s name to pick another.
• A dot shows where a knob started. Double-tap to go back.
• Scene levels are knobs.
• New amps, effects and cabs from the latest Fractal firmware.
• Axe-Fx III Mark II and Turbo: all 1,024 presets.
• Switch between units you’ve connected over Bluetooth with one tap.
• The tuner can show on the unit only.
• Quicker, steadier Bluetooth, and two crashes fixed.
```

### Google Play App access, 3.0.80

The whole note, in place of 3.0.0's, in docs/play-console/sheet-5-release.txt.
SHEET 6 PUTS IT IN WITHOUT ITS SENTENCE ABOUT THE VIDEO (above), and the next
version's note starts from that.
What changed: a VP4 is driven as an AM4 for every account (3.0.23), so
nothing leaves it out; and after the NAM paragraph, the watch
(store/google-play/wear-drafts.md's, shorter, with the phone kept unlocked)
and Google's review dialog. A paragraph on the foreground service was in it
until 30 December 2026 and comes back with wear-wakes.

```
This account has the full version.

No hardware? The app has a full demo that needs no account and no gear:
  1. Tap "Get started"
  2. Tap "Got it"
  3. Tap "Start free demo"
  4. Choose any unit, tap "Play with ...", then "Let’s go"
The demo's Edit opens the editor on a simulated unit, the way it works through a computer.

Delete account: Settings (the gear, top right) → the account card at the top → Delete account → "Delete my account". A new account without the full version opens on the purchase page instead, and Delete account is at the foot of that page. Please try it on a new account, not this one.

Free 7-day trial: a NEW account (not this one) sees "Start 7-day free trial" on the purchase page. One per account and one per device. It ends by itself after 7 days and charges nothing.

Bluetooth, part of the full version: the phone controls an AM4, FM3, FM9, Axe-Fx III or VP4 with no computer, through a Bluetooth MIDI adapter on the unit's MIDI jacks, or a USB cable into the phone. Settings (the gear, top right) → My rig → Bluetooth. The row is there only on a device with both MIDI and Bluetooth LE, so an emulator without them does not show it. Tap a unit, then Connect. Only then does Android ask for Nearby devices (Location on Android 11 and older, which Android needs to find a Bluetooth device; the app never reads where the phone is).

Edit over Bluetooth or a USB cable, on any of those units: once connected, Play → Edit turns knobs, changes models, switches blocks on and off, picks a block's channel and its list settings, and Saves over the preset the unit is on. Edit chain moves, adds and removes blocks, Clear this preset empties one, and Quick build fills an empty preset. Rename, Copy channel, modifiers, the cab picker, the looper's buttons, the unit's metronome click and an FM3's Footswitches page work there too, where the unit has them. It talks only to the unit, through no server. A video of Bluetooth on a real AM4: [Bluetooth video link]

NAM and TONE3000: on an Axe-Fx III, a VP4, an AM4 with firmware 3.00 or an FM9 with firmware 13.00, holding a NAM block on Play, or Settings → TONE3000, opens TONE3000 (tone3000.com, a third-party library of NAM captures) to search, preview and get a capture onto the unit. Searching and TONE3000's own sign-in page work in the demo, with a free TONE3000 account (this review account is not one); Preview and Get need a real unit with a NAM block. Settings → My rig → TONE3000 signs out of it, and so does the app's own Sign out.

Wear OS watch: the watch app works through the phone app and has no sign-in of its own. Pair the watch with an Android phone that has this version, sign in on the phone with this account (or use the demo) and open Play. Keep the phone unlocked, with Play on its screen: locked, the watch asks for the phone. Then open Fractal Remote on the watch and swipe up or down between Scenes, Pedals, Presets, Tempo and Tuner. A scene or a pedal tapped on the watch changes on the phone's Play screen too; hold a pedal for its channels and quick edit. A Wear OS watch paired with an iPhone cannot use Google's watch link, and the watch app says so.

Review dialog, new in this version: after a preset is saved the app may show Google Play's own review dialog, on a phone that has had a unit connected on four different days, and at most every 120 days. Never in the demo.

Layout (Settings → Appearance → Layout) picks what Play shows: presets, scenes, pedals, or round switches like the unit's. It works in the demo.

Backups (Settings → My rig → Backups), Restore preset in Edit and the AM4's volume button need a real unit.

Only on the developer's own account: Settings has Developer pages (messages, customers, sales, trials, giving access, app health, testing tools) and a switch for his other app, Axiom; and Play has menus on a held scene or preset name that are still being finished. No other account sees them, this one included: the Developer pages are checked by the server, and the rest go by the account signed in.
```

## Kept for the record: the 1.87.1 texts (not for pasting)

These were written for the 1.87.1 builds of 10 October 2026, and the 1.87.11
texts above replace them. Apple never got them: build 26 went to TestFlight
only, and is not to be submitted. The App access note may be in Play Console
now, if it was pasted for 1.87.1; the 1.87.11 note above goes in its place.
They are quoted here rather than fenced, so nothing in this part is mistaken
for a block to paste.

**The 1.87.1 Notes for App Review** were the 1.87.11 notes above without
three paragraphs (*The in-app purchase*, *Paying once* and *Metronome*) and
the sentence on the confirmation email, and with "New in this version:"
where the 1.87.11 notes say which version they are new since. The full text
is in this file's history (git log -p docs/app-store.md).

**The 1.87.1 What's New** (the first five lines were the Play copy):

> - You can now make an account before buying.
> - Delete account is also at the bottom of the purchase page.
> - Edit is marked Beta while more blocks are added. If anything on it looks wrong, tell us with Feedback in Settings.
> - Preset names no longer go blank again after Refresh names.
> - With the phone's own metronome click on, the screen stays awake on every screen, so the click no longer stops when the phone would have gone to sleep.
> - On iPhone, Appearance set to Auto now follows your phone's light or dark setting.
> - The metronome's flash follows the rounded corners of your screen.
> - Scrolling the signal chain sideways on Edit no longer swipes you back to Play.
> - The Mac, Windows and Linux icons on Connect a computer open the download page.
> - The demo no longer says NO COMPUTER a moment after it starts.

**The 1.87.1 App access note for Google** ("Any other information"):

> This account has the full version.
>
> No hardware? The app has a full demo that needs no account and no gear:
> 1. Tap "Get started"
> 2. Tap "Got it"
> 3. Tap "Start free demo"
> 4. Choose any unit, then tap "Play with ..."
>
> This build also contains Bluetooth MIDI code for a feature switched on only for the developer's own account while it is tested. Once the app has downloaded its first update, usually from its second launch, this account does not see it. On the first launch after this version is installed or updated, the copy built into it can still show a BLUETOOTH (BETA) card under Settings → Phone & computer; the app asks for Nearby devices (or Location, on Android 11 and older) only if Connect is tapped on the page it opens.

# What we changed in the two projects we ship

Fractal Remote's desktop apps carry a copy of two separate open-source
projects, and we run modified copies of both. This file states what we
changed.

**It is here because Apache-2.0 requires it.** Section 4(b) says a modified
file carried in a derivative work must carry "prominent notices stating that
You changed the files". `forgefx-midi` is Apache-2.0, so that is an
obligation rather than a courtesy. ForgeFX itself is MIT and asks only that
its copyright notice travel with it — but saying what we changed there too
costs nothing and is the same information anybody debugging would want.

The authoritative record of *which commit* we ship is
[`desktop/forgefx.lock.json`](../desktop/forgefx.lock.json), whose `_why`
block explains each change in full, with the symptom that caused it. This is
the summary.

---

## forgefx — the device server

**Upstream:** https://github.com/sKuhLight/forgefx · MIT · Copyright (c) 2026 sKuhLight
**We ship:** a branch off `v0.7.5-beta`, not upstream `main`

Every change below exists because a player hit something on real hardware.
None of them changes what the server is or how it talks to a unit; they are
fixes and additions around the edges of the remote path, which upstream has
no reason to care about because upstream has no phone on the other end.

| What we changed | Why |
|---|---|
| Allow renaming a preset or scene over the remote channel | The host refused it, and it was absent from both the allowed list and the never-allowed list — an oversight rather than a boundary. It is an edit-buffer write like the others; committing to a slot is still refused. |
| Honour an optional `host` field naming which computer a request is for | The remote channel is per account, so a request is shouted, not sent. With two Macs signed in, one write was carried out twice on two different units. |
| Carry tuner readings across the relay, throttled to one per 80 ms | They were dropped along with the meter and CPU feeds. Right for those; wrong for the tuner, whose only real use is tuning from a phone away from the computer. |
| Re-read a preset dump whose header is missing | The server took the header on trust, so a dump that lost it was handed to the codec instead of being retried. Players saw a codec error mid-song. |
| Let each driver state its own preset count | The count was inferred from the shape of the signal chain, so a VP4 was served an AM4's 104 slots and an Axe-Fx II was told it held 512 where the codec says 384. |
| Grid cache 500 ms → 15 s, and read a slot's name without loading the preset | The app walks all 512 slots shortly after connecting, and every name cost a full ~24KB preset dump on a port that takes one request at a time. |
| `POST /telemetry/meters` so a client can say whether it is drawing meters; the reads start off, and an on lapses unless it is said again | The meter loop is ~40 SysEx transactions a second at the control processor of a unit that is also making sound. The audio cut out while the app was open; and the relay host's own standing subscription kept the reads going whenever the computer was signed in, for readings nothing draws. |
| Allow `DELETE /device/cache` remotely | Verifying a write means clearing the cache and reading back. With no DELETE branch, nothing a phone wrote could be verified — five parameters in a row reported unverifiable, all of which had landed. |
| Reopen a serial port that closed underneath the server | One shared open was only ever cleared on a *failed* open, so a port that opened and later went away stayed resolved for good and every later request got the same dead port. |
| Report on `/diag` when the port was lost, why, and the last lines said | An app launched from the Finder inherits nowhere to print, so every line about a port closing went nowhere and a phone saw only "port not open". |
| Pick MIDI before serial for AM4 and VP4 | The AM4's serial node answers the handshake and then loses the port on the first real read. On MIDI the same unit completed 59 of 59 writes. |
| Judge a placement or rename by reading it back, not by the ack | Over USB-MIDI the AM4's command ack has not been observed once, while the writes all land — so a block that was placed correctly was reported refused. |
| Slice a block's channels by the unit's own item count | The per-channel stride came from a table that can disagree with the bulk read, so channel A read correctly and every other channel was offset — knobs that "did not take". |
| Wait for the port to go quiet before re-requesting an incomplete dump | The re-request sent into the previous dump's tail collected the same stale terminator three times over. |
| Allow the looper's buttons (`POST /preset/looper/control`) over the remote channel | A phone could see the Looper block and never press Record or Play. It is a performance control like a scene tap: no parameter written, nothing stored, no slot reached. |
| Retry an AM4's whole-preset dump, take only the dump that was asked for, and keep each failed attempt in `/diag` | One short, merged or stale dump was a 503, so a phone showed an AM4's scenes as 1–4 for good, most of all through a slow computer such as a Raspberry Pi 3. |
| On Linux, read MIDI input through ForgeFX's own ALSA sequencer client (a small `python3` + libasound reader); output stays on RtMidi | RtMidi's sequencer input pool holds about 4.6 KB of SysEx, less than two chunks of an AM4 preset dump, and the kernel throws away what does not fit. The new reader's pool is the largest the kernel allows, about 46 KB, and it gives way to RtMidi when python3 or the sequencer is missing. |
| Return an AM4's loaded-preset scene names from the structure read the server already makes | `GET /preset/scenes` answered nothing on an AM4, so the only road to its scene names was a 12,352-byte dump that a Raspberry Pi's MIDI input cut short. Nothing new is sent to the unit. |
| Say on `/diag` what Linux holds for a USB-MIDI unit, cut a glued SysEx at each `F0`, and stop an AM4 dump read that the kernel's buffer cut, with the fix in its words | On a Raspberry Pi 3 the kernel's 4 KB buffer cut every AM4 preset dump to 3,095 bytes, RtMidi glued what was left to the next reply, and each retry lost the same bytes. |
| Send an AM4 amp's Out Boost switch, written from a phone's Play screen, the way a bypass is sent: queued, without waiting for the command ack | The AM4 never sends that ack over USB-MIDI, so each boost tap held the one MIDI queue for 600 ms and a scene tapped just after it went out late. Same bytes as before; every other parameter write is unchanged. |
| Never keep the copy of an AM4 preset dump that a write, a scene, a preset select or a channel change landed in the middle of | That dump began before the write, so it holds what the unit had before it, and reads asked just after the write were answered from it: a boost tapped during a scene's read showed as off again after the next scene. The dump's own caller still gets it. A read asked after a crossed dump makes its own dump, so on an AM4 a pedal tapped during a scene's read can cost one more whole-preset dump, for the boost read after it. |
| Drop the copy of the preset after an AM4 write by catalog key and after the probe tempo, as after every other write | Neither dropped it, so a read asked just after one was answered from the copy made before it, and the edit watch could take the write for an edit made at the unit. The same bytes are written; a read just after one makes its own dump. |
| Send an AM4's Tuner CC at 127 again every 3 seconds while the app's tuner is open, after reading the Tuner setting again, and only on the number it went out on | The AM4 lets go of its own tuner screen about 15 seconds after the CC opens it, while the app's tuner stays open. The CC is taken to be a level (127 opens, 0 closes), so a 127 to an open tuner leaves it open; no capture on an AM4 proves it. The same two reads and the same 3-byte message as an open; nothing goes after a Close. |
| Keep the AM4's tuner screen up only on a lease, 20 seconds from the open and from each renewal (POST /tuner with on and keep both true), which the app sends only while its tuner is on screen | Without it a Close that never arrived (a phone gone flat or put away, a tab shut) held the AM4 on its tuner, muted, until the computer app was quit. A lease nobody renews ends by itself, and the AM4 lets go as before. A renewal opens nothing and sends nothing to the unit. |
| Sign out on the computer with scope `local` (`POST /cloud/logout`), and close `POST /cloud/delete-account` | `auth.signOut()` with no scope signs out every session on the account, so one Sign out on the computer signed out every phone and browser too. Nothing called the delete route; the apps delete an account through the account service's own function. |
| Answer only the device server's own callers: a Host check, an Origin check (its own page, the Wi-Fi page it served, or one named in `FORGEFX_ALLOWED_ORIGINS`), and the account, library and restore routes for this computer alone | CORS for any origin let any web page open on the computer, and anyone on the same Wi-Fi, sign the computer out, sign it into another account and turn its phone remote on there, or read its saved sign-in. The store answers its `config` collection only, which upstream's other collections would need. |
| Check the relay's rule on the path the router will match, refuse the store's other collections and `/local` over it, and mark every relay request | An absolute URL, a percent-escape or a `..` passed the rule as written and reached `/cloud/status` or the computer's saved sign-in. The mark only takes rights away. |
| Let a page named in `FORGEFX_DEVICE_ORIGINS` onto the open routes only: the unit's own routes answer it, and the account, computer-only and closed routes refuse it | Since the Origin check, another app's page on the same computer (Axiom, on a Raspberry Pi) could not use the unit at all. The computer app names it only while its own switch is on; unset or empty, nothing changes. |
| Watch the unit's MIDI port every 2 seconds, sending nothing, and treat a port that went away, came back as a new USB device, or stopped reaching ForgeFX's reader as lost: let it go, identify what is there now with the handshake detect already sends, and reopen by itself with backoff | A unit unplugged and plugged back in under the same name left the server sending into a dead connection and hearing nothing until the app was quit (a Raspberry Pi 5 with an AM4, for hours). Nothing new is sent to the unit. |
| Read, for an FM3, which layout and view are on, the layout names and what each footswitch's tap and hold pick (Preset, Scene, Effect), with the same read message and pace as the existing switch read; and refuse every write to the footswitch setup (block 199) and to the unit's own settings (block 1, the metronome aside), from the relay and through the gen-3 driver | The phone's Footswitches page shows what a switch does without a guess, and nothing can change the footswitch setup or the unit's settings, which every preset shares, by accident. Nothing new is written to the unit. |
| Open an Axe-Fx III's Vocoder, Crossover, Tone Match, IR Player, Dynamic Distortion and NAM blocks with their knobs and switches, from a hand-written list of each block's settings read off a unit (`server/src/ownBlocks.ts`), in place of no answer | A phone through the computer can turn these blocks' knobs, as it can over Bluetooth. Only settings whose name, range and reading were checked on a unit are listed; the chain read and every other block are unchanged. |
| Send a NAM capture's record into an empty capture slot of an Axe-Fx III, find the first empty slot, and point a NAM block at a slot (`server/src/namCaptures.ts`, three routes under `/nam`), and let a phone ask for them through the relay | A capture chosen on a phone can be put on the unit through the computer, as it can over Bluetooth. The messages are the unit's own editor's, from a recording of it; a slot is written only when it reads as empty, and there is no replace. |
| Send a NAM capture to an Axe-Fx III as one piece: the whole send is one turn on the transport's queue (`Transport.exclusive`, `server/src/transport/midi.ts` and `serial.ts`, counted by the registry), with the editor's own rests in it, a second look at the slot before the answer, a line in the log with how long the unit took over the closing message, and the name's check byte put into a record that came without it (`namNameChecked`) | The first capture sent from the app was answered "taken" at every message and not kept. The unit's own editor sends nothing else between a capture's messages and rests round its end; the server now does the same, and sends the byte the editor's record carries whichever copy of the phone app packed it. |
| Answer the list of an Axe-Fx III’s NAM captures in pieces (`GET /nam/heads/<from>/<count>`, `namHeads`: up to 32 slots' heads a request, one question a slot, reads only), hold every slot question until a late answer can no longer come after one went unanswered (`NAM_LATE_MS`), and say which capture a NAM block is on in the block's own read (`capture: { slot }` in `blockParams`) | A NAM block's capture could only be chosen on the unit. The phone app's Edit now shows which capture the block is on and lists the unit's captures to choose from, and needs the list and the block's slot from the device server when it is connected through the computer. A slot's answer does not say which slot it is, so a late one must never be taken for the next question's. |
| Send a capture’s record with the 32nd byte of its name as the phone packed it (`namNameChecked` puts the name XORed in only where the record came with a nought there), and answer which byte went and how long the unit took over the closing message (`nameByte`, `closing`) | An Axe-Fx III kept two captures sent through the computer and dropped three, and what told them apart was that byte: every one kept had 0x60's two bits set, as Axe-Edit III's own 0x60 has. The server wrote the name XORed over whatever byte the phone sent, so the phone could not try the byte Axe-Edit sent. It now sends what it is given, and tells the phone what went so its log can say which a unit keeps. |
| Build a cable's three "where" bytes on a six-row grid (FM9, Axe-Fx III) as the two cells' own numbers, in the codec's frame with the checksum to match (`server/src/gridCable.ts`, `cableFrame`, called from the gen-3 driver's `cable`); the codec still validates and still refuses the top row from an even column, and an FM3's frames are left as the codec builds them | A row built on an Axe-Fx III's second row came back with every block in and its first cable not there (15 November 2026): the codec's fitted six-row law is that packing only into rows 3 and 4 and out of an odd column into rows 1, 5 and 6, and names another cell for the other 162 of its 432 cables. Not seen on a unit yet in the cables that changed |
| Note the moment each of a gen-3 unit's tempo beat messages arrives and answer how long ago the last one was (`GET /tempo/beat`, `server/src/unitBeat.ts`: `{ ok, count, age, gap }`), listening only: nothing is sent to the unit and no driver is woken; a tap the server sends forgets the beat, and its answer is not counted as one | The phone app kept the unit's tempo and never knew its beat, so a phone lighting or clicking beside a unit's own metronome sat a part of a beat away from it. The phone now times its own question and moves its beat onto the unit's. Only an Axe-Fx III, an FM3 and an FM9 are listened to, and only with the unit's Send Realtime Sysex on. Not seen on a unit yet: that one sends the message down its USB port. |
| Cut a gen-3 block's whole read by the block's own channel count where its profile has one (`server/src/ownBlocks.ts` `channels`, carried by `devices.ts` ownSections into the gen-3 driver's `#channelSlice`), believe a table stride only where it makes four channels or fewer, and never count more than four | An Axe-Fx III sent a NAM block's read as four channels of 27 values where the table says 18, and 18 divides 108, so the read was taken as six channels and channel B was read from the middle of A: knobs on B and D showed the wrong numbers and did not read back after a turn. The phone app's own reader has the same rule. Not seen on a unit through the computer yet. |
| Put 0x60 in the 32nd byte of a capture’s name where the record came with a nought there (`namNameChecked`, `NAM_NAME_BYTE`), never the name XORed; any other byte still goes as the phone packed it | An Axe-Fx III dropped a capture every time it went with its name XORed in that place and kept it the first time it went with 0x60, the byte Axe-Edit III sends; every byte the unit kept had 0x60's two bits set and none it dropped had. The byte is no check of the name, so a record from a copy of the phone app old enough to leave it out now gets Axe-Edit's byte. |
| Answer for an AM4's NAM Player block, which firmware 3.00 brought and the codec does not know (`am4Nam.ts`, and the AM4 driver's `placedBlocks`, `blockParams`, `setParam`, `setChannel` and capture methods): the block sent on with no slug and its on and off read from it, its settings read one at a time and written only where they are on its list, the captures' routes answered for an AM4, and `GET /nam/blocks/:eid/slot` | The server sent the block on as a number with nothing to switch, and answered an AM4 none of the capture routes. Every message is the one AM4-Edit sent in a recording of it on an AM4; the block is never asked for its whole register, which nobody has seen it answer, and a capture goes only into a slot that reads empty. |
| Answer for an AM4's own Preset Level and four scene levels at register 42, which no slot holds (`server/src/am4Levels.ts`, and the AM4 driver's `blockParams`, `setParam` and `setParamByKey`): read one setting at a time by the editor's long read, each row the unit's own words in dB with the preset it was read on, the answer marked `levels: 'am4'`; written as the dB itself, -20 to +20 to a tenth, only to the preset the level was read on (asked afresh before every write, and the asker's own `at`, an optional field of the write's body carried by `runtime/router.ts`, `app.ts` and `runtime/handlers.ts`) and a scene's level only for the scene the unit is on, both under the driver's reader lock | An AM4 lists no Output block, so the server answered an empty list there and a write sent whatever it was handed: a place along a travel, or a raw number, to any setting, with no floor. A phone's volume button for an AM4 needs the level as the unit words it, and a write that can only land where it was read. The frames are the codec's own long read and typed write, the same bytes the phone's own wire sends over Bluetooth. Every other writer in the AM4 driver refuses that register, a `which preset?` left unanswered vouches for nothing for two seconds, and the level read's own status reaches the route. Nothing of it has run on a unit. |
| Drive a VP4 as an AM4 when the computer app says so (`server/src/drivers/modelSwap.ts`, `POST /vp4/as-am4`, the registry's detect): the AM4 driver over a transport that swaps the model byte 0x15 for the VP4's 0x14 each way, check byte and all; off by default | A recording of VP4-Edit showed it sends a VP4 the AM4's own messages with that one byte different, so a VP4 can have the AM4's editing, saving, names, levels and NAM through the computer. Off unless asked for, so every other VP4 is driven as it was |
| Say how the computer has been doing (`server/src/pulse.ts`, `GET /pulse`): a quarter of an hour of how late the server ran, memory, swap, load, heat, low power, Wi-Fi signal and each loss of the relay; and a 12 s relay heartbeat in place of 25 | A Raspberry Pi went slow and then silent for half a minute, and nothing could say whether the Pi or its network was the cause. Nothing is asked of the unit, and no network or address is named |

## forgefx-midi — the preset codec

**Upstream:** https://github.com/sKuhLight/forgefx-midi · Apache-2.0 · Copyright 2026 Stephen Staker
**We ship:** a branch off `v0.5.0`

| What we changed | Why |
|---|---|
| Guard the gen-3 Huffman tree builder against an empty or truncated bitstream | The reader answers 0 past the end of its buffer and a 0 bit means "internal node, read two more subtrees", so it recursed for ever. Six slots of one FM3 answered every summary request with a stack overflow. |

Its `NOTICE` file is reproduced at
[`forgefx-midi-NOTICE.txt`](forgefx-midi-NOTICE.txt), as its author wrote
it, and its trademark statement applies to this app too, in the words
Fractal Audio asked for in October 2026: **Fractal Remote is independently
developed and is not affiliated with, endorsed by, or supported by Fractal
Audio Systems, LLC.** "Fractal Audio", "Axe-Fx", "FM3", "FM9", "AM4" and
"VP4" are trademarks of Fractal Audio Systems, LLC, used here only to say
which hardware this app works with.

---

## Why we ship a fork at all

Two reasons, and both are in `desktop/forgefx.lock.json`.

What goes inside something we sign should not depend on someone else's
repository still being there, still being public, and still having the
history it had last week — so we vendor from our own mirror and pin the
commit rather than a tag, because a tag can be moved and a commit cannot.

And the changes above sit on a branch rather than on the mirror's `main`, so
`main` stays a clean copy of upstream and the next upstream release is a
rebase rather than a merge conflict. Every one of them is a candidate to
send upstream; none has been sent yet.

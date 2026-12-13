/* Generated from src/lib/slots.js by scripts/sync-relay-rules.mjs.
 * Do not edit. Change the source and run `npm run sync:rules`; the test suite
 * fails on any difference between the two. */

/**
 * How a unit addresses its stored slots.
 *
 * The AM4 keeps 104 presets in lettered banks of four — A01 to Z04 — and says
 * so on its own display. Gen-3 units keep 512 and simply number them; there are
 * no banks in the firmware or on the front panel, and ForgeFX reports the
 * difference as `presets.addressing`.
 *
 * The preset list lettered both. That works for the first 104 slots and then
 * runs out of alphabet: an FM3's slot 200 was labelled "s1" and slot 460 "À1",
 * addresses that name nothing on a unit that has no banks to begin with.
 */
const PER_BANK = 4
const LAST_BANK = 25 // Z

/*
 * AND THE VP4'S, which are lettered banks of four as well, but named A1 to
 * Z4 on its own screen and in Fractal's VP4 manual — one digit, not the
 * AM4's A01. ForgeFX calls that 'bankLetterShort'; a computer app from before
 * it says nothing of the kind, and its VP4 has no count at all.
 */
export const isBanked = (addressing) => addressing === 'bankLetter' || addressing === 'bankLetterShort'

/**
 * How many stored slots this unit actually has, or null when it has not said.
 *
 * The app used to answer this with `?? 512`, which is the gen-3 number and a
 * guess about somebody else's hardware. On a unit whose driver reports no
 * preset count at all, that guess became a fact: the picker offered 512 slots,
 * the background name scan walked toward 512, and a save could be aimed at a
 * slot the unit has never had. A phone parked one for slot 500, the Mac carried
 * it out, and the unit answered "Preset location index must be integer 0..103,
 * got 500" — every six seconds, because the parked request kept being retried.
 *
 * Null is the honest answer to a question the unit has not answered, and every
 * caller now has to decide what to do about it. Not scanning and not offering
 * slots is a smaller failure than inventing four hundred that do not exist.
 */
export function slotCount(capabilities) {
  const count = capabilities?.presets?.count
  return Number.isInteger(count) && count > 0 ? count : null
}

/*
 * AN AXE-FX III MARK II (AND THE TURBO) HOLDS 1,024 PRESETS; THE ORIGINAL
 * AXE-FX III HOLDS 512.
 *
 * "The app only displays presets from 0 to 511. The Axe-Fx III Mark II
 * supports 1,024 presets, and many of my custom presets are stored above slot
 * 511." (a customer on a Mark II, firmware 34.00 beta, 12 December 2026.)
 *
 * Both say they are an Axe-Fx III in the same words: one model byte, one
 * firmware file, and nothing Fractal publishes lets an app ask which it is.
 * So every Axe-Fx III was given the 512 both are sure to have, and a Mark
 * II's upper half could not be listed, stepped to, starred or put in a
 * setlist; on one of those presets Previous and Next went dead.
 *
 * THE ONE SIGN THAT CANNOT BE WRONG is the unit itself saying which preset it
 * is on: an original can never be on one from 512 up. So a unit that says so
 * is a Mark II from then on, and the device remembers it (provesMarkTwo). And
 * the player can simply say so in Settings, for a unit that has not been on
 * one of those presets with the app watching.
 *
 * Nothing here asks a unit anything. What an original answers when asked
 * about a preset it does not have is NOT KNOWN, which is why this is not
 * found out by asking.
 */
export const MARK_TWO_FROM = 512
export const MARK_TWO_COUNT = 1024
/* The unit's slug, as shared/device-slug makes it from "Axe-Fx III". Never an Axe-Fx II, whose slug is another. */
export const MARK_TWO_SLUG = 'axefxiii'
/* Where each end keeps "this is a Mark II": the phone's own storage, the browser's. */
/* A new key since 13 December 2026, when 1,024 became where every Axe-Fx III starts ("AX3 users should not have to switch this on", Justin): an off kept under the old key was most often never a choice. */
export const MARK_TWO_KEY = 'fractal.axefx3.presets1024'
/* The Settings row, at both ends, and what it says of how the unit is being read. */
export const MARK_TWO_ROW = 'Axe-Fx III presets'
export const markTwoRowStatus = (on) => (on ? '1,024 presets · Mark II or Turbo' : '512 presets · original Axe-Fx III')
export const MARK_TWO_LABEL = 'My Axe-Fx III is a Mark II or Turbo'
/* At the foot of the phone's preset list, under preset 511, on an Axe-Fx III offered 512: where the customer who wrote in looked. It names the section, since Settings' sections start shut. */
export const MARK_TWO_LIST_LINE = 'Mark II or Turbo? Presets 512 to 1023 were switched off in Settings → My rig → Axe-Fx III presets. Switch them back on there.'
export const MARK_TWO_SUB =
  'A Mark II or Turbo holds 1,024 presets, and the original Axe-Fx III holds 512. The unit can’t tell the app which it is, so every Axe-Fx III starts on 1,024. Switch this off if yours is an original, so presets 512 to 1023 aren’t offered. It switches itself off when the unit refuses preset 512 on the phone, and on again when the unit says it is on one of them.'

/*
 * A SAVE FROM A PHONE, CARRIED OUT BY THE COMPUTER'S WINDOW. Each end keeps
 * its own word on the unit being a Mark II, and the window lets a save to a
 * preset from 512 up through only where the unit itself says it is on one
 * (so an original Axe-Fx III is never written past what it has). Where it
 * does not say so, this is the refusal, in place of "it holds 512".
 */
export const markTwoNotShown = (slot) =>
  `Preset ${slot} is one only an Axe-Fx III Mark II or Turbo has, and the unit didn’t say it is one. Nothing was saved. Load any preset from 512 up on the unit, then save again.`
/* And where the unit did not answer at all: not "it is not one", which a Mark II's owner on preset 700 would read as the app being wrong. */
export const markTwoNoAnswer = (slot, put = false) =>
  `The unit didn’t say which preset it’s on, so nothing was ${put ? 'changed' : 'saved'} to preset ${slot}. Try again in a moment.`
/* Which of the two refusals, from what the unit said: null where it vouched (onUpperPreset). */
export const markTwoRefusal = (where, slot, put = false) =>
  onUpperPreset(where?.number) ? null : Number.isInteger(where?.number) && where.number >= 0 ? (put ? markTwoNotShownPut(slot) : markTwoNotShown(slot)) : markTwoNoAnswer(slot, put)
/* The same for a Put back (lib/restoreViaComputer), which saves nothing of the player's and changes nothing when refused. */
export const markTwoNotShownPut = (slot) =>
  `Preset ${slot} is one only an Axe-Fx III Mark II or Turbo has, and the unit didn’t say it is one. Nothing was changed. Load any preset from 512 up on the unit, then try again.`
/*
 * AND A COMPUTER APP FROM BEFORE IT KNEW ANY OF THIS refuses every such save
 * in its old words ("Slot 600 isn't on this unit — it holds 512, numbered 0
 * to 511. Nothing was saved."), which to a Mark II's owner reads as the app
 * being wrong about the unit. The device that asked says what to do, after
 * those words and only for them: the new window never says "it holds 512"
 * of a preset from 512 up on an Axe-Fx III (markTwoNotShown, above).
 */
export const MARK_TWO_OLD_COMPUTER = 'Update the computer app to save to a Mark II’s presets from 512 up.'
export function markTwoSaveSaid(error, number, capabilities) {
  const said = String(error || '')
  if (!offersMarkTwo(capabilities) || !Number.isInteger(number) || number < MARK_TWO_FROM) return error
  if (!/isn['’]t on this unit — it holds 512\b/.test(said)) return error
  return `${said} ${MARK_TWO_OLD_COMPUTER}`
}

/** Whether this is an Axe-Fx III offered the 512 presets every one of them has: the only unit that could be a Mark II. */
export function couldBeMarkTwo(capabilities, slug) {
  return slug === MARK_TWO_SLUG && capabilities?.presets?.count === MARK_TWO_FROM && !isBanked(capabilities?.presets?.addressing)
}

/*
 * A SAVE OR A PUT BACK TO A PRESET FROM 512 UP ON AN AXE-FX III WAITS FOR THE
 * UNIT'S OWN WORD, every time, whatever this device has been told. The box in
 * Settings can be ticked by mistake on an original, and the flag is one for
 * the device, so a Mark II seen once (a friend's rig, a second computer)
 * leaves it on for every Axe-Fx III after (an independent read, 12 December
 * 2026). What an original does with a store to a preset it has not got is
 * NOT KNOWN: it may write over another. So the unit is asked which preset it
 * is on, straight before the write, and only one from 512 up lets it through
 * (onUpperPreset): an original can never say so. Never for a count the
 * computer stated itself (a unit that says it holds 1,024 is believed).
 */
export function markTwoAsks(slot, capabilities, slug) {
  if (slug !== MARK_TWO_SLUG || !Number.isInteger(slot) || slot < MARK_TWO_FROM || slot >= MARK_TWO_COUNT) return false
  return couldBeMarkTwo(capabilities, slug) || offersMarkTwo(capabilities)
}

/** The unit's own answer to "which preset are you on?" is one only a Mark II has. */
export const onUpperPreset = (number) => Number.isInteger(number) && number >= MARK_TWO_FROM && number < MARK_TWO_COUNT

/** Whether these capabilities are an Axe-Fx III's being offered a Mark II's 1,024 (withMarkTwo). */
export const offersMarkTwo = (capabilities) => capabilities?.presets?.markTwo === true

/**
 * Whether the unit has just proved it is a Mark II: it said it is ON this
 * preset, and an original Axe-Fx III has none from 512 up. `number` has to be
 * the unit's own answer to "which preset are you on?", never a preset the app
 * asked for and never a Program Change heard on the line, which a controller
 * can send to any unit.
 */
export function provesMarkTwo(number, capabilities, slug) {
  return Number.isInteger(number) && number >= MARK_TWO_FROM && number < MARK_TWO_COUNT && couldBeMarkTwo(capabilities, slug)
}

/** The capabilities with a Mark II's 1,024 presets, where the unit is an Axe-Fx III known to be one; anything else as it came. */
export function withMarkTwo(capabilities, slug, known) {
  if (!known || !couldBeMarkTwo(capabilities, slug)) return capabilities
  return { ...capabilities, presets: { ...capabilities.presets, count: MARK_TWO_COUNT, markTwo: true } }
}

/** And back to the 512 every Axe-Fx III has; anything else as it came. */
export function withoutMarkTwo(capabilities) {
  if (!offersMarkTwo(capabilities)) return capabilities
  const presets = { ...capabilities.presets, count: MARK_TWO_FROM }
  delete presets.markTwo
  return { ...capabilities, presets }
}

/** Whether this device offers an Axe-Fx III a Mark II's 1,024 presets. On unless the player switched it off. */
export function loadMarkTwo(storage) {
  try {
    return storage?.getItem(MARK_TWO_KEY) !== '0'
  } catch {
    return true
  }
}

export function saveMarkTwo(on, storage) {
  try {
    storage?.setItem(MARK_TWO_KEY, on ? '1' : '0')
    return true
  } catch {
    return false
  }
}

/**
 * The next slot in a direction, or null when there isn't one.
 *
 * Clamped rather than wrapped: on stage, stepping off the end of the list and
 * landing back at slot 0 is worse than the button doing nothing. A unit that
 * never reported a count is given the benefit of the doubt, the same way
 * slotOutside does — refusing every step would turn a rare wrong slot into a
 * feature that never works.
 *
 * This is the fallback, not the rule. What Previous and Next walk in a
 * setlist is decided by `setlists.stepTarget`, which wraps within a setlist
 * because a running order does come back round to the first song. Slot by
 * slot has no such order to come back to, so it stops: at the unit's last
 * slot, where the AM4 demo used to go on to a "104 Untitled" that does not
 * exist. Both Plays step the slots by this one function; the phone's
 * mobile/src/lib/unit.mjs re-exports it rather than keeping a copy.
 */
export function stepSlot(number, by, capabilities) {
  if (!Number.isInteger(number)) return null
  const next = number + by
  if (next < 0) return null
  const count = slotCount(capabilities)
  if (count !== null && next >= count) return null
  return next
}

/**
 * Whether this slot is one the unit has said it does not have.
 *
 * Only ever true when the unit has stated a count. A unit that has not said is
 * given the benefit of the doubt, because the alternative is refusing every
 * save on hardware whose driver simply never reports the number — turning a
 * rare wrong slot into a feature that never works. The count learned from a
 * refusal (see countFromRefusal) is what closes that gap.
 */
export function slotOutside(number, capabilities) {
  const count = slotCount(capabilities)
  if (count === null) return false
  return !Number.isInteger(number) || number < 0 || number >= count
}

/**
 * The top of a range a unit has just refused, read out of its own complaint.
 *
 * Drivers say "must be integer 0..103" when asked for something outside what
 * they hold. That sentence is the only place some units ever state their size,
 * so rather than showing it to a guitarist verbatim it is read: the app learns
 * the real count from the refusal and stops offering what does not exist.
 *
 * Deliberately narrow. It matches a stated range and nothing else, so an
 * unrelated message with numbers in it teaches the app nothing.
 */
export function countFromRefusal(message) {
  const found = /\b0\s*\.\.\s*(\d{1,5})\b/.exec(String(message || ''))
  if (!found) return null
  const top = Number(found[1])
  return Number.isInteger(top) && top >= 0 ? top + 1 : null
}

/**
 * What to print in front of a name.
 *
 * Numeric slots are padded so the column lines up. A banked unit gets both:
 * the number the app uses and the address the unit shows on its own display.
 *
 * "Can we also add the slot number in front of the A to Z bank numbers in this
 * preset menu." Right, and it matters more than it looks: everything else in
 * this app talks in numbers — save to slot 5, the bar says SLOT 99 — while the
 * unit's front panel and this list talked in letters. Anyone reading one and
 * typing the other had to do the arithmetic themselves, and the arithmetic is
 * only obvious once you know a bank holds four.
 *
 * The number first, because it is the one you type.
 */
export function slotLabel(number, addressing) {
  if (!Number.isFinite(number) || number < 0) return '—'
  const padded = String(number).padStart(3, '0')
  if (!isBanked(addressing)) return padded
  const bank = Math.floor(number / PER_BANK)
  // Past Z there is no letter left, and inventing one is worse than a number.
  if (bank > LAST_BANK) return padded
  const place = String((number % PER_BANK) + 1)
  return `${padded} ${String.fromCharCode(65 + bank)}${addressing === 'bankLetterShort' ? place : place.padStart(2, '0')}`
}

/** Whether this slot opens a bank — the only place the list draws a rule. */
export function startsBank(number, previous, addressing) {
  if (!isBanked(addressing)) return false
  if (previous === null || previous === undefined) return true
  return Math.floor(number / PER_BANK) !== Math.floor(previous / PER_BANK)
}

/**
 * How much longer a scan has to run, in words.
 *
 * A progress bar answers "how far", which is the wrong question when the
 * remaining work is four minutes of the unit dumping presets one at a time.
 */
export function timeLeft(remaining, msPerSlot) {
  if (!remaining || !msPerSlot || !Number.isFinite(msPerSlot)) return null
  const seconds = Math.round((remaining * msPerSlot) / 1000)
  if (seconds < 45) return 'under a minute left'
  const minutes = Math.round(seconds / 60)
  return `about ${minutes} minute${minutes === 1 ? '' : 's'} left`
}

/* --------------------------------------------------- the chain, not the bank -- */

/**
 * Whether this unit's chain is four slots in a line rather than a grid.
 *
 * A separate question from how it addresses its *presets*, which is what the
 * rest of this file is about — but the same word, so it lives here rather than
 * being asked with a raw string comparison in four places.
 */
export const isLinearChain = (capabilities) => capabilities?.slotModel === 'linear'

/**
 * Put a unit's reported chain into the one convention the app uses: from zero.
 *
 * The app's rule is stated in GridEditor: columns are zero-based inside, and
 * the wire's one-based numbering is added once, at the boundary. Gen-3 obeys
 * it. The AM4 does not, and reports its four slots as 1..4 — the driver's own
 * two methods disagree with each other, `grid()` answering `slot - 1` and
 * `placedBlocks()` answering `slot`.
 *
 * So every column arrived one too high, and everything downstream was wrong in
 * the same direction: a chain of four drew five slots, the phantom one labelled
 * 1, and putting a block in it wrote to wire slot 1 — on top of the block the
 * screen was calling 2. "It shows five blocks when there's only four... if you
 * add one, it actually saves it to the first block, but overwrites the one that
 * is listed as number two."
 *
 * Corrected on the way in rather than at each use, because there were four uses
 * and the next one would have been wrong too.
 */
export function zeroBasedChain(list, capabilities) {
  if (!Array.isArray(list) || !isLinearChain(capabilities)) return list
  /* Only when it really is one-based. A driver that is fixed upstream, or one
     that reports an empty chain, must not be shifted into negative slots. */
  const cols = list.map((b) => b?.col).filter((c) => Number.isInteger(c))
  if (!cols.length || Math.min(...cols) < 1) return list
  return list.map((b) => (Number.isInteger(b?.col) ? { ...b, col: b.col - 1 } : b))
}

/**
 * Whether an answer is about a different preset than the one that was asked for.
 *
 * "On the Cowboys From Hell rig it's still showing the Distortion Rigs scenes."
 * Slot 97 showed 96's scene names and kept showing them: the app asked for 97,
 * was answered about 96, believed it, and cached it under 97 — and on a phone
 * that cache is the only source there is, because an AM4 cannot be dumped over
 * the relay. One bad answer outlived the read that produced it.
 *
 * Deliberately one-sided: only a stated, disagreeing identity counts. A driver
 * that does not echo which slot it read says nothing either way, and treating
 * silence as a mismatch would throw away every name on every unit that does not
 * report one. `null` is not silence — an AM4 says null when it dumped the
 * active buffer rather than the stored slot, which is a real disagreement.
 */
export function wrongSlot(asked, got) {
  if (typeof asked !== 'number') return false
  if (got === undefined) return false
  return got !== asked
}

/**
 * Runs of consecutive numbers, as "0-119" rather than a hundred and twenty of them.
 *
 * A slot list is mostly runs — a unit is factory presets up to some point and
 * empty after it — and the shape it goes to the model in is what decides
 * whether it can be sent at all.
 */
export function runsOf(numbers = []) {
  const sorted = [...new Set(numbers.filter((n) => Number.isInteger(n)))].sort((a, b) => a - b)
  const out = []
  let start = null
  let last = null
  for (const n of sorted) {
    if (start === null) {
      start = n
      last = n
      continue
    }
    if (n === last + 1) {
      last = n
      continue
    }
    out.push(start === last ? `${start}` : `${start}-${last}`)
    start = n
    last = n
  }
  if (start !== null) out.push(start === last ? `${start}` : `${start}-${last}`)
  return out
}

/**
 * What the unit holds, as the chat has to see it to answer for it.
 *
 * "What presets do we have named Metallica?" — "I don't have a way to browse
 * your slot list or library by name from here." The app had the list on screen
 * at the time. It was never sent, so three things in one conversation failed
 * for the same reason: a preset could not be found by name, an empty slot could
 * not be found at all, and "switch to an empty preset first" came back as an
 * offer to delete every block on the one that was loaded.
 *
 * Three states, and the third is the one that matters. A name this app has
 * learned is a name; a slot the unit has answered "nothing stored here" about
 * is empty; a slot nobody has read yet is neither, and saying so is what stops
 * "you have no preset called Metallica" being said about a list that has barely
 * been looked at. Learning a name costs a preset dump on a gen-3 unit, so a
 * partly-read list is the ordinary case rather than the exception.
 *
 * Names go one per line because they are the part that is looked up; the other
 * two are runs, because nobody looks up an empty slot by number.
 */
export function slotsForChat(names = [], capabilities = null, loaded = null, cap = 400) {
  const total = slotCount(capabilities)
  const held = new Map()
  for (const row of names || []) {
    if (!Number.isInteger(row?.number)) continue
    if (total !== null && slotOutside(row.number, capabilities)) continue
    held.set(row.number, typeof row.name === 'string' ? row.name.trim() : '')
  }
  /*
   * The loaded preset's name came from the unit itself a moment ago, and it is
   * the one name that is certainly right. It can be missing from the cache on
   * a phone that has scanned nothing yet, which is exactly when being asked
   * "what is this?" is most likely.
   */
  if (Number.isInteger(loaded?.number) && !held.has(loaded.number)) {
    held.set(loaded.number, loaded.empty ? '' : String(loaded.name || '').trim())
  }

  const named = []
  const empty = []
  for (const [number, name] of [...held.entries()].sort((a, b) => a[0] - b[0])) {
    if (name) named.push(`${number} ${name}`)
    else empty.push(number)
  }

  const unread = []
  if (total !== null) {
    for (let i = 0; i < total; i++) if (!held.has(i)) unread.push(i)
  }

  return {
    count: total,
    named: named.slice(0, cap),
    /* Said rather than left to be inferred from a short list — a cap that is
       silent is a list the model will answer "no" from. */
    moreNamed: named.length > cap ? named.length - cap : undefined,
    empty: runsOf(empty),
    unread: runsOf(unread)
  }
}

/*
 * WHAT IS WRONG WITH WHAT WAS TYPED IN THE SLOT BOX, or null.
 *
 * The box used to strip anything that was not a digit as it was typed, so
 * "-1" became slot 1 and "abc" became the loaded slot, silently: "Reject
 * invalid entries rather than silently converting them." And a slot past the
 * end was only refused after Save was pressed. Now the box keeps what was
 * typed, says what is wrong under it, and Save waits until it is right.
 *
 * Empty is still fine: it means the slot that is loaded, as it always has.
 */
export function slotProblem(slot, count) {
  if (slot === '' || slot === null || slot === undefined) return null
  if (!/^\d+$/.test(String(slot))) return 'A slot is a whole number.'
  if (Number.isInteger(count) && count > 0 && Number(slot) >= count) return `This unit’s slots run from 0 to ${count - 1}.`
  return null
}

import { useSyncExternalStore } from 'react'
import { invalidateSchema, resetSchemaCache } from './schemaCache.js'
import {
  CHAIN_FRESH_MS,
  OWN_SETTLE_MS,
  PRESET_SETTLE_MS,
  announcementKind,
  classifyGridNews,
  createOwnEchoes,
  judgeCopy
} from '../../shared/own-echo.mjs'
import { CHAIN_WORDS, chainActs, chainSwitches, chainView } from '../../shared/chain-view.mjs'
import { OUTLINE_AFTER_MS, READ_AHEAD_ON, aheadChain, createReadAhead, fillOutline, outlineChain } from '../../shared/chain-outline.mjs'
import { STAGE_HIDDEN } from './guardrails.js'
import { linkIsDown } from './tapGate.js'
import { notSentError, pressesInTheAir, tapDeadline } from '../../shared/relay-rules.mjs'
import { vp4PresetCode, vp4PresetOn, vp4RecordNames } from '../../shared/vp4-safety.mjs'
import { heardTempo } from '../../shared/tempo.mjs'
import { DEFAULT_SLUG, unitMoved } from '../../shared/device-slug.mjs'
import { AMP_BOOST, AMP_OFF_SAYS, BOOST, BOOST_LOADING, BOOST_NO_UNIT, BOOST_UNREAD, BOOST_WAIT, OTHER_AMP_SAYS, ampPedal, boostAt, boostFor, boostOf, boostRequest, boostState, isAm4, keptBoost, pedalUnit, unitMissing } from '../../shared/am4-boost.mjs'

export { CHAIN_FRESH_MS, OWN_ECHO_MS, OWN_SETTLE_MS, PRESET_SETTLE_MS } from '../../shared/own-echo.mjs'
export { OUTLINE_AFTER_MS, READ_AHEAD_MS } from '../../shared/chain-outline.mjs'

/**
 * One device, one copy of what it is doing.
 *
 * Before this, the unit's state lived in as many places as there were panels
 * that cared. App held the blocks, the preset, the scene, the tempo and the
 * tuner. Gig held its own blocks, its own scene, its own tuner and its own
 * event subscription — it was not a view over App's state, it was a second
 * client to the same serial port. Scenes read the scene once at mount and never
 * again, so changing scenes anywhere else left that panel confidently wrong
 * until it remounted.
 *
 * Two subscriptions to one event stream is the part that actually bites: a
 * scene change on a footswitch arrived twice, and each listener answered it by
 * re-reading the block list down a port that serialises every request. So the
 * store owns the subscription, and everything else reads.
 *
 * The visible win: today only the gig screen follows a scene changed on the
 * floor. Afterwards every surface does.
 *
 * ## Why the device functions are injected
 *
 * This module deliberately does not import the device client. That client
 * imports the mock, and the mock imports JSON, which node cannot load — so
 * anything that reaches it becomes untestable outside a browser, which is
 * exactly what happened to App.jsx. With the driver injected, the whole write
 * path — optimistic set, confirm, roll back on refusal, and the echo guard —
 * runs against a fake in `test/run.mjs` with no hardware and no browser.
 */

/* Shared empties, so an unchanged snapshot is referentially unchanged and
   useSyncExternalStore doesn't re-render the app forever. */
const NO_BLOCKS = Object.freeze([])
const NO_NAMES = Object.freeze([])

const BLANK = {
  preset: null,
  blocks: NO_BLOCKS,
  sceneIndex: 0,
  sceneNames: NO_NAMES,
  bpm: null,
  tunerOn: false,
  tuning: null,
  /*
   * Which load of the edit buffer this is.
   *
   * On the play test a Gain turned to 25 still read 25 after Revert. The
   * open editor re-reads when its block, channel or scene changes — and a
   * Revert changes none of them: it is the same slot loaded again, the same
   * amp on the same channel on the same scene, with every value underneath
   * put back. So the knob went on saying what the unit no longer had.
   *
   * A number that moves every time the buffer is loaded again — a preset
   * chosen here, one changed at the unit, a Revert, a pre-edit copy put back
   * — is what tells an editor its values are someone else's now. See
   * bufferReloaded.
   */
  editRev: 0,
  /*
   * Which preset the blocks on screen were read for, whether a read of the
   * chain is on its way, and which preset this window has just asked the
   * unit for while that select is still in the air.
   *
   * The name of a new preset goes up at once and its chain a moment later,
   * on purpose (see readPresetSoon). These say so, so that the screens can:
   * the last song's tiles are not drawn under this song's name, and cannot
   * switch its blocks. See shared/chain-view.mjs.
   */
  chainFor: null,
  chainBusy: false,
  chainGoing: null,
  /*
   * The preset whose chain is on screen from memory, not from a read: the
   * chain it had the last time it was loaded here, put up on the tap (see
   * knownChain). The read after the switch confirms or replaces it.
   */
  chainKnown: null,
  /*
   * The preset whose chain on screen is only its outline: the pedals its own
   * status read listed, up before the chain read (see drawOutline). Always
   * chainKnown too, and gone with it (see set). A tap switches one on or off;
   * channels, knobs and moves wait for the read.
   */
  chainOutline: null,
  /*
   * ON AN AM4, WHAT ITS AMP'S BOOST IS: its pedal on Play is the boost there
   * (shared/am4-boost.mjs). Which load of the preset (boostAt: this unit,
   * this computer, this preset, this time it was loaded) and which channel
   * it was read or sent for, and on or off. null until then, and on every
   * other unit. The phone keeps the
   * same.
   */
  boost: null,
  /* The last real unit read (realUnit), which the pedals on screen are judged by while the computer says no unit is there (shared/am4-boost.mjs pedalUnit). */
  lastUnit: null
}

let state = BLANK
const listeners = new Set()
let driver = null
let stopEvents = null

/** The current snapshot. Frozen in practice: never mutate it, replace it. */
export const getSnapshot = () => state

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/**
 * Apply a patch, and say whether anything actually moved.
 *
 * The equality check is not an optimisation. useSyncExternalStore compares
 * snapshots by identity and re-reads on every notify, so a set() that always
 * built a new object would loop the app on every inbound event — and the tuner
 * pushes several a second.
 */
export function set(patch) {
  /* An outline is a chain up before its read, and goes when that one does. */
  if ('chainKnown' in patch && !('chainOutline' in patch) && patch.chainKnown !== state.chainOutline) {
    patch = { ...patch, chainOutline: null }
  }
  let next = null
  for (const key of Object.keys(patch)) {
    if (Object.is(state[key], patch[key])) continue
    if (!next) next = { ...state }
    next[key] = patch[key]
  }
  if (!next) return false
  state = next
  for (const listener of [...listeners]) listener()
  return true
}

/**
 * The edit buffer has just been loaded again, so every value read off it
 * before now is stale. Anything showing values keys its read on `editRev`.
 */
export function bufferReloaded() {
  set({ editRev: state.editRev + 1 })
}

/** The preset the chain on screen is for: one being loaded, or the one on screen. */
export const chainNumberOf = (s) => (Number.isInteger(s.chainGoing) ? s.chainGoing : s.preset?.number)

/** 'ready', 'updating', 'loading' or 'failed'; see shared/chain-view.mjs. */
export const chainViewOf = (s) =>
  chainView({ want: chainNumberOf(s), chainFor: s.chainFor, busy: s.chainBusy, known: s.chainKnown, outline: s.chainOutline })

/** This preset's chain up from memory, the read after the switch still to come. */
export const chainKnownOf = (s) => Number.isInteger(s.chainKnown) && s.chainKnown === chainNumberOf(s) && s.chainFor === s.chainKnown

/**
 * The echo guard.
 *
 * A local write and the device's own event for that write are the same fact
 * arriving twice. Without this the optimistic set lands, the SSE echo lands a
 * beat later, and a scene button flickers through the old value on its way back
 * to the one you pressed — or worse, a second write races the first.
 *
 * Time-boxed rather than counted: a dropped echo must not leave the guard armed
 * against a genuine footswitch press a minute later.
 */
export const ECHO_MS = 600
const recent = new Map()

export function markLocal(field, value, now = Date.now()) {
  recent.set(field, { value, at: now })
}

export function isEcho(field, value, now = Date.now()) {
  const seen = recent.get(field)
  if (!seen) return false
  if (now - seen.at > ECHO_MS) {
    recent.delete(field)
    return false
  }
  if (!Object.is(seen.value, value)) return false
  // One echo per write. A second event carrying the same value is the device
  // saying it again, and the screen should follow it.
  recent.delete(field)
  return true
}

/*
 * The clock the preset reads wait on. Handed in by the tests, so "a second
 * and a half later" costs nothing to run; the real one otherwise.
 */
const REAL_CLOCK = {
  now: () => Date.now(),
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (id) => clearTimeout(id)
}
let clock = REAL_CLOCK

export function attachClock(next) {
  clock = next || REAL_CLOCK
}

/*
 * READS OF THE CHAIN IN THE AIR, counted rather than flagged: App's own read,
 * a Try again and the one after a preset change can overlap, and the first
 * one finishing does not mean the others have.
 */
let chainReads = 0
/* Moved by reset(), so a read from before it cannot take one off after it. */
let chainEra = 0

/*
 * Whether the chain is on its way: a read in the air, or a wait before one —
 * a preset change settling, another client's change being given its moment,
 * the computer's copy of another preset being waited out. Put in the store
 * each time one of those moves, so a screen can say so. It costs nothing: it
 * counts reads, it never makes one.
 */
function syncChainBusy() {
  const busy = presetBusy() || (staleTimer !== null && !staleOwn) || gridTimer !== null || chainReads > 0 || judging !== null
  if (state.chainBusy !== busy) set({ chainBusy: busy })
}

/**
 * A read of the chain this window makes on its own, marked for as long as it
 * is in the air. App's read() uses it; the store's own reads mark themselves.
 * Returns the function that says it is over.
 */
export function beginChainRead() {
  chainReads += 1
  syncChainBusy()
  const era = chainEra
  let done = false
  return () => {
    if (done || era !== chainEra) return
    done = true
    chainReads = Math.max(0, chainReads - 1)
    syncChainBusy()
  }
}

/*
 * THIS WINDOW'S OWN WRITES, WAITING FOR THEIR ANNOUNCEMENT.
 *
 * Not the same thing as the guard above, which keeps a button from flickering
 * back through a value. This one decides whether an announcement is worth
 * reading the unit over: a scene, bypass or preset written here is announced
 * straight back by the computer, and each write owes exactly one. See
 * shared/own-echo.mjs, which the phone uses too.
 */
const echoes = createOwnEchoes({ now: () => clock.now() })

/** Everything the store needs from the device, so tests can hand it a fake. */
export function attachDriver(next) {
  driver = next
}

export const attachedDriver = () => driver

/*
 * A document in the computer's store changed.
 *
 * The computer announces every write to its store on the same stream as a
 * footswitch, and this window used to drop the announcement on the floor. A
 * save asked for from a phone is exactly such a write — the request, then the
 * answer — so the Mac window hears a request the moment it is left rather than
 * on its next six-second look, which a hidden window stretches to a minute.
 * Matched on the document's name, never on who wrote it: both ends write as
 * the same app.
 */
const configWatchers = new Set()
export function onConfigDoc(fn) {
  configWatchers.add(fn)
  return () => configWatchers.delete(fn)
}

/**
 * Inbound device events, from the one subscription.
 *
 * Exported rather than closed over so the event handling is testable on its
 * own — this is where a footswitch, a tap tempo and a tuner reading all land.
 */
export function handleEvent(event) {
  if (!event) return

  if (event.type === 'config' && typeof event.id === 'string') {
    for (const fn of [...configWatchers]) {
      try {
        fn(event.id, event.data)
      } catch {
        // One listener's fault is not the others' news.
      }
    }
    return
  }

  if (event.type === 'scene' && typeof event.index === 'number') {
    if (!isEcho('sceneIndex', event.index)) set({ sceneIndex: event.index })
  }

  /* A tempo outside what the unit takes, 0 among them, is the unit not answering: the last figure stays (heardTempo). */
  if (event.type === 'tempo' && typeof event.bpm === 'number' && heardTempo(event.bpm, driver?.tempoRange?.())) {
    if (!isEcho('bpm', event.bpm)) set({ bpm: event.bpm })
  }

  /*
   * The tuner pushes readings rather than answering requests, so the stream is
   * the only thing that makes the display move — but only while the tuner is
   * actually on. ForgeFX starts its poll for any client and the demo device
   * pushes a reading every 400ms unconditionally, so an ungated store would
   * re-render every surface holding a reading two and a half times a second,
   * forever, with no tuner open anywhere.
   */
  if ((event.type === 'tuner' || event.note !== undefined) && state.tunerOn) {
    /* Whole cents, whoever sent them: an AM4's came through an older computer app as the unit's own float ("-9.249712944030762 cents"). */
    const cents = typeof event.cents === 'number' && Number.isFinite(event.cents) ? Math.round(event.cents) : event.cents
    set({ tuning: cents === event.cents ? event : { ...event, cents } })
  }

  /*
   * WHAT AN ANNOUNCEMENT IS ALLOWED TO COST THE UNIT.
   *
   * "The Fractals are set up to have gapless switching of scenes and effects
   * ... the sound should never cut out." Every scene and every announcement
   * used to read the chain here — a whole preset dumped down the port, about
   * 24KB, landing on a unit still in the middle of the switch. And the Mac
   * window heard the phone's switches too, so it added its own dump to every
   * tap on the phone.
   *
   *   - this window's own scene, bypass and preset writes are consumed here;
   *     the write that caused them makes whatever small read it needs.
   *   - a scene from anywhere else is the small status read, and a one-line
   *     "which preset is this" to catch a preset change that came with it.
   *   - a preset changed somewhere else gets ONE chain read, a moment later.
   *   - a "changed the chain" from anywhere else is asked about first with
   *     the small status read, because the computer says exactly that about
   *     an effect switched on the phone. A block added, moved, removed or
   *     swapped really did change the chain, and still reads it — once, a
   *     moment later.
   */
  const kind = announcementKind(event)
  if (!kind) return
  if (echoes.take(kind, kind === 'scene' ? event.index : undefined)) return
  if (kind === 'scene') followScene()
  else if (kind === 'preset') followPresetNews()
  else followGridNews()
}

/*
 * ANOTHER CLIENT CHANGED THE CHAIN — or says it did. An effect tapped on the
 * phone is announced here as a change to the chain, with nothing to say whose
 * it was, and reading the chain over it was a dump of the preset on every
 * phone tap while the Mac window was open. The status read says which it was;
 * see classifyGridNews. One in the air at a time, and one chain read a moment
 * later however many announcements arrive in the moment.
 */
let gridFollowing = null
let gridAgain = false
let gridTimer = null
/* Whether a read in this run of announcements has found a switch. */
let gridSwitched = false
/* What the last status read listed, for a block it lists and the chain does not draw. */
let statusIds = new Set()
async function followGridNews() {
  if (gridFollowing) {
    gridAgain = true
    return gridFollowing
  }
  gridFollowing = (async () => {
    /* A preset change's own chain read is coming, and carries all of it. */
    if (presetBusy()) return
    let states = null
    const asked = boostAsked()
    if (driver?.sceneState) {
      try {
        states = await driver.sceneState()
      } catch {
        states = null
      }
    }
    if (presetBusy()) return
    const news = classifyGridNews(state.blocks, states, statusIds)
    /* Known from here on, so a block the status read lists and the chain
       never draws is not taken for a new one at every announcement. */
    if (Array.isArray(states) && states.length) statusIds = new Set(states.map((x) => x.effectId))
    if (news === 'switch') {
      layStates(states, asked)
      gridSwitched = true
      return
    }
    /* Nothing new, straight after a read that found a switch: that read
       already carried this one too, the pair having landed together. */
    if (news === 'same' && gridSwitched) return
    chainSoon()
  })()
  try {
    await gridFollowing
  } finally {
    gridFollowing = null
    if (gridAgain) {
      gridAgain = false
      followGridNews()
    } else gridSwitched = false
  }
}

/*
 * One chain read a moment from now; a further ask inside the moment starts it
 * again. `read` is what that read is: the chain on its own, or the whole read
 * of a preset when the last one of those failed.
 */
function chainSoon(read = () => refreshBlocks()) {
  clock.clearTimeout(gridTimer)
  gridTimer = clock.setTimeout(() => {
    gridTimer = null
    syncChainBusy()
    if (presetBusy()) return
    read()
  }, PRESET_SETTLE_MS)
  syncChainBusy()
}

/*
 * Whether the chain on screen was read for another preset than the one on
 * screen: the read after a preset change failed, however many times it was
 * asked, and the last song's blocks are still up. Not while a preset change
 * is being read, or while the computer's copy is being waited out.
 */
const otherPresetsChain = () =>
  !presetBusy() && staleTimer === null && !!chainRead && chainRead.number !== state.preset?.number

/*
 * Whether the computer keeps a copy of the loaded preset that a second read
 * costs the unit nothing: a gen-3, whose copy lasts a quarter of a minute.
 * See forgefx.hostKeepsCopy. null when the driver cannot say.
 */
const hostKeepsCopy = () => {
  const says = driver?.hostKeepsCopy?.()
  return typeof says === 'boolean' ? says : null
}

/*
 * Which unbroken run of listening this is. Everything announced reached this
 * store while it stays the same, so a chain read in it has been kept up to
 * date since, however long ago it was read. The event stream dropping starts
 * a new run: whatever was announced in the gap was lost. See chainFollowed.
 */
let followGen = 0
const gap = () => {
  followGen += 1
}

/** Start the one subscription. Safe to call repeatedly; only the first binds. */
export function listen() {
  if (stopEvents || !driver?.subscribeEvents) return stopListening
  gap()
  stopEvents = driver.subscribeEvents(handleEvent, { onGap: gap })
  return stopListening
}

export function stopListening() {
  if (!stopEvents) return
  const off = stopEvents
  stopEvents = null
  gap()
  off()
}

export const isListening = () => !!stopEvents

/* ---------------------------------------------------------------- reads --- */

/**
 * Re-read the chain.
 *
 * Returns the list, or null if the unit wouldn't answer. The event path ignores
 * the result — it runs behind every scene change and a lost race for the port
 * is not worth a message — but the gig screen shows "couldn't read the chain"
 * rather than an empty row, because an empty row reads as an empty preset.
 */
/**
 * How many times a unit that was answering gets asked again before it is
 * declared gone, and how long between asks.
 *
 * A real unplug is still reported inside a second and a half. A preset change
 * on an FM3 takes a fraction of that, which is the whole problem this exists
 * for.
 */
export const SETTLE_TRIES = 3
export const SETTLE_MS = 700

/**
 * How many times a phone asks before believing "no unit".
 *
 * "Says it's connected but says no unit. The unit is connected — if I hit Try
 * again like five or six times it will actually connect."
 *
 * Every ask from a phone becomes a real handshake down the Mac's serial port
 * with a 1.5-second window, on a port the Mac's own page is polling for meters
 * every half second and an AM4 answers with 500ms structure reads. A handshake
 * that lands in the middle of one of those misses, and a miss reads as "no
 * unit". Five or six taps is what it took by hand; this is those taps, taken
 * automatically, with a gap between them so each lands at a different phase
 * of whatever the port is doing.
 */
export const RELAY_TRIES = 5

/**
 * The asking a read is worth when the app itself just told the unit to do
 * something slow, and how long between asks.
 *
 * "The screen popped up while it was saving a preset" — THE MAC CAN'T SEE
 * YOUR UNIT, over a save that was going through.
 *
 * A save is the one thing the app asks for that takes the unit away for
 * seconds rather than milliseconds: the whole preset goes to flash and
 * nothing is answered while it does. Both ends re-read the moment the save
 * reports done — the Mac from its own write, the phone from the Mac's word
 * that it landed — so that read is aimed at a port that is still busy with
 * the very thing it was asked to do. The answer is "no unit", and the app
 * was replacing a working screen with a cable to go and check.
 *
 * A unit the app was talking to a second ago has not been unplugged in the
 * meantime. So a read that follows an order the app gave keeps asking for
 * several seconds before it believes a no — five and a bit, here, which is a
 * long time to wait only in the case where the unit really did go.
 */
export const SETTLING_TRIES = 6
export const SETTLING_MS = 900

/**
 * Whether a failure means the Mac never heard the question.
 *
 * `linkDown` is set by remote.js on anything that did not leave the phone; a
 * request that left and was never answered rejects with the sentence below and
 * carries no flag, and the two mean the same thing here — nobody at the other
 * end. Worth telling apart from a unit that answered "no", because asking a
 * dead line again is a twenty-second timeout each time and the screen cannot
 * say anything true until they are all spent.
 */
export const macSilent = (err) =>
  err?.linkDown === true || /didn’t answer|didn't answer/i.test(err?.message || '')

/**
 * Ask whether the unit is there, and do not take the first no for an answer.
 *
 * "I'm on the FM3. As soon as I hit next or select a scene, it goes to the
 * screen where it says not connected again."
 *
 * Next tells the unit to load a preset and then immediately reads back what is
 * loaded. On real hardware that read lands while the unit is still working —
 * a preset load takes the port for a moment — and the answer that comes back
 * is "no unit". The app believed it: one negative answer, and a working rig
 * became a No unit found screen with the guitar still plugged in.
 *
 * A unit that answered a second ago has almost certainly not been unplugged in
 * the meantime; it is busy doing the thing it was just told to do. So a no is
 * confirmed before it is acted on — but only when there was something to
 * confirm. Nothing was ever live, and the first answer stands, so a genuinely
 * empty rig still says so as fast as it always did.
 *
 * Except from a phone. There the question travels a relay to a Mac whose port
 * is already busy with its own page, and a first no is the least trustworthy
 * answer in the app — see RELAY_TRIES. A rig that really is empty costs a few
 * extra seconds on the phone to say so; a rig that is not costs six taps of
 * Try again without this.
 *
 * Takes its detect and its wait, so the whole policy is tested in node against
 * a fake that never touches a port.
 */
export async function confirmedDetect({
  detect,
  wait,
  wasLive,
  remote = false,
  tries = SETTLE_TRIES,
  relayTries = RELAY_TRIES,
  gap = SETTLE_MS,
  least = 1,
  /*
   * How many times it has now asked, as it asks.
   *
   * The notice a phone gets said the unit was asked five times whatever
   * happened, and how many asks this makes depends on every reason to be
   * patient that applies — so the only honest way to say it is to count.
   * Reported as it goes, so a failure on the third ask still knows it was
   * the third.
   */
  onAsk
}) {
  /*
   * Every reason to keep asking, and the most patient one wins.
   *
   * This used to read `wasLive ? tries : remote ? relayTries : 1`, which hands
   * the fewest asks to the case that needs the most: a phone, on a unit that
   * was answering a moment ago, got three asks over a second and a half —
   * while a phone that had never seen the unit at all got five. The two
   * reasons are not alternatives. A live unit deserves confirming AND a
   * relayed ask is the least trustworthy answer in the app, so a read that is
   * both takes the larger budget, and `least` raises the floor again for a
   * read that follows an order the app itself gave.
   */
  const attempts = Math.max(
    1,
    Math.floor(least) || 1,
    wasLive ? Math.max(1, tries) : 1,
    remote ? Math.max(1, relayTries) : 1
  )
  let info = null
  let failure = null

  for (let i = 0; i < attempts; i++) {
    if (i) await wait(gap)
    onAsk?.(i + 1)
    try {
      info = await detect()
      failure = null
      if (info?.connected) return info
    } catch (err) {
      failure = err
      info = null
      /*
       * A dead line is not a busy port, and this is the difference between a
       * screen that says something true in six seconds and one that says
       * nothing for a minute and a half.
       *
       * The asking exists because a unit answers "no" while it is loading a
       * preset. A Mac that is switched off does not answer at all: every
       * attempt spends its whole timeout, five of them back to back, and for
       * all of that time the screen is still showing what it last knew — a
       * green light, and a notice about a unit — with no way to know it is
       * out of date. One attempt is enough to learn that nobody is there.
       */
      if (macSilent(err)) break
    }
  }

  // Every attempt threw: that is the caller's to report, not a quiet null.
  if (failure) throw failure
  return info
}

/**
 * Why the last chain read failed, or null if it didn't.
 *
 * The read itself answers with a list or a null, which is all a caller needs
 * to draw something — but "the port was busy for a moment" and "there is no
 * port any more" are the same null, and they deserve opposite treatment. One
 * is worth asking again five times; the other is worth stopping.
 */
let lastReadFailure = null

export const chainReadFailure = () => lastReadFailure

export async function refreshBlocks({ reloaded = false } = {}) {
  if (!driver?.presetBlocks) return null
  lastReadFailure = null
  const number = state.preset?.number
  /* Which preset tap this read went out under: see takeVp4Name. */
  const era = vp4Era
  const gen = followGen
  const done = beginChainRead()
  const asked = boostAsked()
  try {
    const list = await driver.presetBlocks()
    if (!Array.isArray(list)) return null
    noteChainRead(number, gen)
    lastRead = { key: keyFor(number), number, list, asked }
    /*
     * Never over a chain up from memory, by a read that may not be its
     * preset's: one for the preset this window has since left, or one whose
     * copy is still to be judged. It stays until a read that is this
     * preset's replaces it (see markJudged).
     */
    const known = state.chainKnown
    const heldNow = judging === number || (staleTimer !== null && !staleOwn)
    if (Number.isInteger(known) && known === chainNumberOf(state) && state.chainFor === known && (heldNow || number !== known)) {
      if (number === known) {
        chainForBefore = state.chainFor
        /* The load this read carries goes up with the chain, once judged. */
        if (reloaded) revOwed = true
      }
      return list
    }
    /*
     * A block that changed channel changed its values.
     *
     * The chat's parameter cache is keyed by block, and a value belongs to the
     * block's channel — so after a scene change that moves the amp from C to
     * D, the cached Treble is scene 1's, and the next "brighten it a little"
     * is computed from and labelled with a number scene 2 is not playing.
     * Dropped per block rather than wholesale: re-reading every block down a
     * serial port is the slowest thing this app does, and most scene changes
     * move no channels at all.
     */
    const before = new Map((state.blocks || []).map((b) => [b.effectId, b.channel]))
    for (const b of list) {
      if (before.has(b.effectId) && before.get(b.effectId) !== b.channel) invalidateSchema(b.effectId)
    }
    /* A preset loaded again moves editRev in the same change that puts its
       chain up. Apart, an editor whose block changed channel read once for
       the new chain and again for the new rev — two reads at a unit that has
       just loaded, the first one thrown away. */
    /* And which preset they are, in the same change: apart, a screen would
       draw this song's blocks as the last song's for a moment. */
    /* Not while the copy they came out of is still to be judged, or is being
       waited out as another preset's: up at once, they were the last song's
       tiles drawn live under this song's name for as long as the computer
       took to answer. See judgeCopy below. */
    const held = heldNow
    chainForBefore = state.chainFor
    const whose = held ? {} : { chainFor: number, chainKnown: null }
    set(reloaded ? { blocks: list, ...whose, editRev: state.editRev + 1 } : { blocks: list, ...whose })
    if (!held) takeVp4Name(number, era)
    /*
     * And an AM4 amp's boost: it comes with the chain (takeBoost), or from a
     * computer app older than 3.0.88 is read straight after. Not while
     * another preset picked since is still loading (loadWaits), and not over
     * a boost tapped since the last scene or preset sent (refreshBoost).
     */
    if (!held) boostFrom(list, asked)
    return list
  } catch (err) {
    // The last known chain stays on screen: better than emptying it because
    // one poll lost a race for the port.
    lastReadFailure = err
    return null
  } finally {
    done()
  }
}

/**
 * Read the chain, and do not take the first no for an answer.
 *
 * "Now I'm switching seems I keep getting this error message. Couldn't read
 * the chain from the phone... Hitting the try again button always fixes it,
 * but it really shouldn't happen."
 *
 * Right on both counts. This is the same fault confirmedDetect exists for, on
 * a different read: a chain read fired straight after a preset change lands
 * while the unit is still loading that preset, the port is busy, and the read
 * comes back empty. One empty answer became "couldn't read the chain". Try
 * again works because trying again is all that was ever needed — the second
 * ask lands after the unit has finished.
 *
 * The presence check was hardened against exactly this and this read never
 * was, so it kept the old behaviour: one ask, one verdict.
 *
 * Retries cost nothing when the read works, because a good read returns on the
 * first attempt. They only spend time on the case that used to show an error.
 *
 * Takes its read and its wait, so the policy is tested in node against a fake
 * that never touches a port.
 */
export async function confirmedChain({
  read,
  wait,
  remote = false,
  tries = SETTLE_TRIES,
  relayTries = RELAY_TRIES,
  gap = SETTLE_MS,
  /*
   * Whether the last read failed because the unit is not reachable at all.
   *
   * Asking again is for a port that was busy. A Mac that has lost its port
   * answers every ask the same way, instantly, and on a phone each one is a
   * round trip down the relay — so a single tap on a dead link spent five of
   * them before showing anything, and the debug log from a stage is pages of
   * exactly that. Injected so the policy is testable without a port.
   */
  gone = () => chainReadFailure()?.unitGone === true
}) {
  const attempts = remote ? Math.max(1, relayTries) : Math.max(1, tries)
  /* One read to the screens, the waits between asks included: a chain that
     said it could not be read between two asks, and then could, flickers. */
  const done = beginChainRead()
  try {
    for (let i = 0; i < attempts; i++) {
      if (i) await wait(gap)
      const list = await read()
      if (Array.isArray(list)) return list
      if (gone()) return null
    }
    return null
  } finally {
    done()
  }
}

export async function refreshScene() {
  if (!driver?.getScene) return
  try {
    const era = unitEra
    const res = await driver.getScene()
    /* An answer from before the unit changed is the other unit's (startClean), and so is one before the new computer's unit is read (computerChanged). */
    if (!sameUnit(era)) return
    const patch = {}
    if (typeof res?.index === 'number' && res.index >= 0) patch.sceneIndex = res.index
    if (Array.isArray(res?.names)) patch.sceneNames = res.names
    set(patch)
  } catch {
    /* a unit without scenes just shows none */
  }
}

export async function refreshTempo() {
  if (!driver?.getTempo) return
  try {
    const era = unitEra
    const res = await driver.getTempo()
    /*
     * "Tap showed 180 and then 0": an AM4's computer answers 0 when the unit
     * did not answer it. No answer, so the last figure stays up, as on the
     * phone (shared/tempo heardTempo). And not one from before the unit changed.
     */
    if (heardTempo(res?.bpm, driver.tempoRange?.()) && sameUnit(era)) set({ bpm: res.bpm })
  } catch {
    /* keep the last known value */
  }
}

/**
 * One tap, forwarded to the unit for the unit to make sense of.
 *
 * NOT USED BY THE TAP BUTTON ANY MORE, and the reason is worth keeping where
 * anybody reaching for it will read it. The unit computes the tempo from the
 * spacing between taps as they ARRIVE, and over a network that spacing is the
 * thumb's plus whatever the wifi, the relay and the computer's queue added to
 * each press — different every time. So the unit answered, correctly, with
 * the tempo of something nobody played: "I tap it a few times slowly, it'll
 * send a number and then I'm done tapping and it sends back a different one."
 *
 * The timing is destroyed on the way, so nothing at the far end can recover
 * it. The gaps are measured in the app now and the tempo goes over as a
 * NUMBER — see Gig.jsx and shared/tempo.mjs.
 *
 * This is kept because it is the right call for a unit on the end of a cable
 * in the same room, with no network in between, if that case ever wants it.
 */
export function tapBeat() {
  return driver.tapTempo()
}

export async function refreshSceneNames(number) {
  if (!driver?.readSceneNames) return
  const run = presetRun
  /* Which unit they are read for: a late answer after another unit came is dropped, not put on its tiles (startClean). */
  const era = unitEra
  /* What the preset on screen is called now, while it is still `number`: an AM4's
     loaded-preset names are believed only under it (lib/forgefx.js readSceneNames). */
  const shown = () => (state.preset?.number === number ? state.preset?.name : undefined)
  /* Whether the preset on screen is still the one asked about: the same number, or
     the same buffer saved over another slot since (presetSaved moves the number, not
     the preset, and the names read for the buffer are still its names). And still
     the same unit. */
  const still = () =>
    sameUnit(era) &&
    (state.preset?.number === number || (run === presetRun && savedOver?.from === number && savedOver.to === state.preset?.number))
  /* And, on it, whether the unit is: names read once another computer is driven are neither returned nor kept under this one's slot (lib/forgefx.js readSceneNames). */
  still.unit = () => sameUnit(era)
  try {
    const found = await driver.readSceneNames(number, { shown, still })
    /* A slow read that lands after the next preset would put the last song's names on this song's tiles. */
    if (!still()) return
    set({ sceneNames: Array.isArray(found) ? found : NO_NAMES })
  } catch {
    if (!still()) return
    set({ sceneNames: NO_NAMES })
  }
}

/**
 * The LOADED preset's scene names, out of the read the chain has just made.
 *
 * refreshSceneNames asks for /presets/{n}/summary first, which on a gen-3 is
 * the stored slot dumped again from scratch: a second 24KB read of the preset
 * the chain read dumped a moment before. GET /preset/grid hands the names
 * over out of the computer's copy of that first dump, with the name that says
 * whether the copy is this preset at all (see judgeCopy). The summary is asked
 * only when that has nothing — an AM4, whose chain carries no names, or a
 * computer that could not answer — and then once, after the chain.
 *
 * A copy of another preset is neither shown nor kept, and the chain read out
 * of it is read again once that copy has run out.
 */
export async function refreshLoadedSceneNames(number) {
  if (!Number.isInteger(number)) return
  /* A VP4's came with its chain (takeVp4Name), from the one record it is read by. Asked again here they were a 501 and an empty list, put up over the names. */
  if (driver?.vp4Here?.()) return
  /* Only where the copy is free: on an Axe-Fx II GET /preset/grid is a whole
     second read of the preset, and a gen-1 has no copy at all. */
  if (driver?.presetCopy && hostKeepsCopy() === true) {
    const era = unitEra
    let copy = null
    try {
      copy = await driver.presetCopy()
    } catch {
      copy = null
    }
    /* The preset moved on, or another unit came (startClean), or another computer is driven (computerChanged): this copy is nobody's on screen. */
    if (state.preset?.number !== number || !sameUnit(era)) return
    const here = judgeCopy(copy, state.preset?.name)
    if (here === 'stale') {
      if (staleAgain !== number) {
        copyWasStale(number)
        return
      }
      /* The second mismatch: a rename, and the chain stands. */
      markJudged(number)
      return
    }
    markJudged(number)
    if (here?.length) {
      /* Named: kept for this slot. All blank: the unit says the scenes are
         unnamed, and a name this browser kept for the slot is shown. */
      if (here.some((n) => n)) {
        driver.keepSceneNames?.(number, here)
        set({ sceneNames: here })
      } else {
        const kept = rememberedNames(number)
        set({ sceneNames: kept.length ? kept : here })
      }
      return
    }
  }
  if (state.preset?.number !== number) return
  await refreshSceneNames(number)
}

/**
 * REFRESH NAMES on Play: this preset's scene names off the unit again, past
 * anything kept in this browser or on the computer, and what came of it:
 * 'found', 'none' (the unit says they are unnamed) or 'failed'. The phone's
 * rig.rereadSceneNames. The same route a preset change reads them by
 * (refreshLoadedSceneNames: the computer's copy first, where it is free), so
 * a press never dumps a slot the copy already answers for. A copy of another
 * preset is the phone's 'failed' too, with the one more read it owes
 * (copyWasStale), never a dump of the slot on top of it.
 *
 * Not through refreshSceneNames, which puts no names up for a failed read:
 * a press that could not reach the unit leaves the names on the tiles as
 * they were, and says so in words.
 */
export async function rereadSceneNames() {
  const number = state.preset?.number
  if (!Number.isInteger(number)) return 'failed'
  const era = unitEra
  const still = () => sameUnit(era) && state.preset?.number === number
  still.unit = () => sameUnit(era)
  /* A VP4's come with its chain, off its one record (takeVp4Name). */
  if (driver?.vp4Here?.()) {
    const list = await refreshBlocks().catch(() => null)
    if (!Array.isArray(list) || !still()) return 'failed'
    return (state.sceneNames || []).some((n) => (n || '').trim()) ? 'found' : 'none'
  }
  let found = null
  if (driver?.presetCopy && hostKeepsCopy() === true) {
    const copy = await driver.presetCopy().catch(() => null)
    if (!still()) return 'failed'
    const here = judgeCopy(copy, state.preset?.name)
    if (here === 'stale') {
      copyWasStale(number)
      return 'failed'
    }
    if (Array.isArray(here) && here.length) found = here
  }
  if (!found) {
    if (!driver?.readSceneNames) return 'failed'
    const shown = () => (state.preset?.number === number ? state.preset?.name : undefined)
    found = await driver.readSceneNames(number, { shown, still, fresh: true }).catch(() => null)
  }
  if (!still() || !Array.isArray(found)) return 'failed'
  if (!found.some((n) => (n || '').trim())) return 'none'
  const clean = found.map((n) => (n || '').trim())
  driver.keepSceneNames?.(number, clean)
  set({ sceneNames: clean })
  return 'found'
}

/*
 * THE COMPUTER ANSWERED WITH THE LAST SONG: its copy of the preset carries no
 * preset number, and a dump of the one just left can land in it after the
 * next was chosen, or a front-panel change never reaches it. One more read
 * once that copy has certainly run out, and only one — off the preset-change
 * timer, which would hold back every footswitch scene meanwhile. A second
 * mismatch after that is this preset's copy with another name on it (a
 * rename), and the chain stands.
 */
let staleTimer = null
let staleAgain = null
/*
 * Whether the copy found stale is of this preset's own chain — one already on
 * screen as this preset's before the read, as after a rename: "the chain goes
 * grey for fifteen seconds after I rename it" was that copy being taken for
 * the last song's. The one more read still goes; the chain stays up and live
 * meanwhile, and the wait is not counted as the chain being on its way.
 */
let staleOwn = false
/* What the chain on screen was for just before the last read put it up. */
let chainForBefore = null
/* The preset whose chain came out of a copy not yet judged; see judgeCopy. */
let judging = null
/* A chain up before its read, held while that read is judged, owes the load
   it carries: editRev moves when the read's chain goes up, not before. */
let revOwed = false
const markJudged = (n) => {
  if (judging !== n) return
  judging = null
  /* The chain up from memory waited for the read to be judged; this is it. */
  if (state.chainKnown === n && lastRead?.number === n && lastRead.key === keyFor(n)) {
    /* With the load it carries, in the same change: apart, an open editor
       read its block for the chain and again for the load. */
    set({ blocks: lastRead.list, chainFor: n, chainKnown: null, ...(revOwed ? { editRev: state.editRev + 1 } : {}) })
    revOwed = false
  } else set({ chainFor: n })
  syncChainBusy()
  /* And an AM4 amp's boost, now the chain is this preset's: the read held for judging skipped it (refreshBlocks), and the demo's, whose reads are all judged, had no word until a tap. */
  if (lastRead?.number === n && lastRead.key === keyFor(n)) boostFrom(lastRead.list, lastRead.asked)
  else refreshBoost().catch(() => {})
}
function copyWasStale(number) {
  if (staleAgain === number) return
  chainRead = null
  clock.clearTimeout(staleTimer)
  staleTimer = clock.setTimeout(async () => {
    staleTimer = null
    syncChainBusy()
    if (state.preset?.number !== number || presetBusy()) return
    staleAgain = number
    try {
      await readChainAndNames()
    } catch {
      /* each read keeps its own failure */
    } finally {
      staleAgain = null
    }
  }, CHAIN_FRESH_MS + 250)
  /* The blocks just read came out of that copy too: the last song's — unless
     they were already up as this one's, and it is this one's with its old name. */
  staleOwn = chainForBefore === number
  if (!staleOwn) set({ chainFor: null })
  syncChainBusy()
}

/**
 * Which blocks are on, and on which channel, without reading the chain.
 *
 * A scene moves no block; it only switches them. The small status read says
 * exactly that, where the chain is the whole preset. If the status read
 * cannot be had, the chain is read instead, as it always was.
 */
export async function refreshSceneState() {
  if (!driver?.sceneState) return refreshBlocks()
  /* This read answers for any retry still waiting. */
  clock.clearTimeout(sceneRetryTimer)
  sceneRetryTimer = null
  let states = null
  const asked = boostAsked()
  try {
    states = await driver.sceneState()
  } catch (err) {
    /* Only a computer that cannot answer this read at all gets the chain. A
       read that timed out was most likely a unit busy switching, and a dump
       of the whole preset then is the drop this read exists to avoid. */
    if (err?.status === 404 || err?.status === 501) return refreshBlocks()
    sceneStateSoon()
    return state.blocks
  }
  /* An older computer answers a route it does not have with its web page. */
  if (!Array.isArray(states)) return refreshBlocks()
  if (!states.length) {
    sceneStateSoon()
    return state.blocks
  }
  layStates(states, asked)
  return state.blocks
}

/*
 * THE STATUS READ ONCE MORE, when the unit was too busy to answer it. A scene
 * changes no bypass or channel on screen by itself, so a miss left the last
 * scene's on/off and channels under the new scene's number. The small read
 * again, a moment later — never the chain. A second miss marks the chain as
 * not followed, so the Play screen reads it when it next appears.
 */
export const SCENE_RETRY_MS = 600
let sceneRetryTimer = null
function sceneStateSoon() {
  clock.clearTimeout(sceneRetryTimer)
  const run = presetRun
  sceneRetryTimer = clock.setTimeout(async () => {
    sceneRetryTimer = null
    if (presetBusy() || run !== presetRun) return
    let states = null
    const asked = boostAsked()
    try {
      states = await driver?.sceneState?.()
    } catch {
      states = null
    }
    if (presetBusy() || run !== presetRun) return
    if (Array.isArray(states) && states.length) layStates(states, asked)
    else chainRead = null
  }, SCENE_RETRY_MS)
}

/*
 * THE NAME OF THE PRESET A VP4 IS ON, off the record its chain was just read
 * from (lib/forgefx.js vp4PresetName): a VP4 cannot say which preset it is
 * on, so nothing else ever names it, and this end showed "Untitled". Only
 * onto the preset this read was for, or onto none at all at the start.
 *
 * And onto its place only when nothing can have moved the VP4 since this
 * window put it there (shared/vp4-safety.mjs vp4RecordNames, the phone's rule
 * too): the first read after this window's own Program Change landed
 * (vp4Owed), or while the name up is only a stand-in. A later read naming
 * another preset is the VP4's own footswitch: the name goes up with the place
 * unknown ("--"), rather than on a slot that holds another preset.
 *
 * `era` is the preset tap the read went out under (vp4ReadFresh); a read App
 * made itself passes none.
 */
function takeVp4Name(number, era) {
  if (!driver?.vp4Here?.()) return
  /* Not off a read that was on its way across a preset tap or its answer: it may carry the record of the preset being left. */
  if (era !== undefined && !vp4ReadFresh(era)) return
  const p = state.preset
  if (p && p.number !== number) return
  const name = driver.vp4PresetName?.()
  const said = vp4RecordNames(p, number, name, vp4Owed)
  /* The first read after the landing has come: from here on, a different name is the VP4's own doing. */
  if (name && Number.isInteger(number) && number === vp4Owed) vp4Owed = null
  if (said) {
    const moved = said.place === null && Number.isInteger(p?.number)
    /* A VP4 that moved by itself: this chain is the preset it is on, wherever that is. */
    set({ preset: { ...(p || {}), number: said.place, name: said.name, empty: false }, ...(moved ? { chainFor: null } : {}) })
  }
  /*
   * And its scene names, off the same record (lib/forgefx.js vp4SceneNames),
   * by the same rule. The buttons said 1 to 4 over scenes the player had
   * named: the names were asked for again by routes a VP4 has none of, and
   * refreshLoadedSceneNames, below, no longer asks them on a VP4 at all.
   */
  const names = driver.vp4SceneNames?.()
  const now = state.sceneNames || []
  if (names && !(names.length === now.length && names.every((n, i) => n === (now[i] || '')))) set({ sceneNames: names })
}

/** The same, for a chain App read itself (its read at the start, and after a reconnect), which the store's own chain read never sees. */
export const takeVp4Record = (number) => takeVp4Name(number)

/*
 * The place this window's own Program Change last landed on, until the first
 * read of the VP4's record after it (takeVp4Name). null otherwise.
 */
let vp4Owed = null
/*
 * Moved at every preset tap and every answer to one, and the selects still
 * in the air: a chain read that was on its way across either may carry the
 * record of the preset being left, so it names nothing.
 */
let vp4Era = 0
const vp4Selecting = new Set()
const vp4ReadFresh = (era) => era === vp4Era && vp4Selecting.size === 0

/** A status read, laid over the chain on screen. `asked`: boostAsked() as the read went out. */
function layStates(states, asked) {
  statusIds = new Set(states.map((s) => s.effectId))
  const byId = new Map(states.map((s) => [s.effectId, s]))
  const before = state.blocks
  let moved = false
  /*
   * On a VP4, a null is "not known", not "as it was". Nothing reads a VP4's
   * on/off, and a scene moves them: the one the player's last tap set is
   * another scene's now, so the pedal says nothing again until the next tap
   * (shared/vp4-safety.mjs VP4_ON_OFF_UNKNOWN). The phone does the same.
   */
  const vp4 = Boolean(driver?.vp4Here?.())
  const next = before.map((b) => {
    const s = byId.get(b.effectId)
    if (!s) return b
    const bypassed = vp4 ? s.bypassed ?? null : s.bypassed ?? b.bypassed
    const channel = s.channel ?? b.channel
    if (bypassed === b.bypassed && channel === b.channel) return b
    /* A value belongs to the block's channel; see refreshBlocks. */
    if (channel !== b.channel) invalidateSchema(b.effectId)
    moved = true
    return { ...b, bypassed, channel }
  })
  if (moved) set({ blocks: next })
  /* A scene that moved an AM4's amp to a channel whose boost is not known: read it, where the answer did not bring it (the demo's scenes come this way). */
  if (!takeBoost(states, asked) && boostAmp() && !boostFor(state.boost, boostAtNow(), boostAmp())) refreshBoost().catch(() => {})
}

/* ------------------------------------------------- a preset change, once --- */

/*
 * THE CHAIN AFTER A PRESET CHANGE IS READ ONCE, AND NOT STRAIGHT AWAY.
 *
 * "The preset changes almost immediately on the unit, but after that there is
 * drop in sound, until the android app loads the new page." From this window
 * a preset change was a presence check, the preset, the chain, a dump of the
 * slot for its scene names, then the Play screen noticing a new preset and
 * reading the chain and the slot again, and the announcement reading the
 * chain a third time — all while the unit was loading.
 *
 * Now: the select, which preset, which scene, and after a moment ONE chain
 * read with the names out of it. A further change inside the wait starts the
 * wait again, so three presses of Next are one read of where they ended up.
 */
let presetRun = 0
let presetLoads = 0
/* The buffer on screen saved over another slot ({ from, to }), until another preset comes: see refreshSceneNames. */
let savedOver = null
let settleTimer = null
let settleWaiting = []
let settleReading = null
/* A scene heard while a settled read was already reading, owed its status read. */
let sceneMissed = false
/* What else the waiting read has been asked to re-check, kept across
   restarts; `names` is whether it reads the scene names too (see
   followPresetNews). */
const settleAlso = { preset: false, scene: false, names: false, reloaded: false }
/* The last chain read, and for which preset. */
let chainRead = null

const presetBusy = () => presetLoads > 0 || settleTimer !== null || settleReading !== null

/*
 * THE CHAIN EACH PRESET HAD, the last time it was loaded in this window, and
 * what the preset was called — the phone's rig.knownChain, here.
 *
 * "Presets are loading much slower now when switching." Grey cards stood in
 * for the whole wait on a preset played a song ago, whose chain was on
 * screen then. So the chain read straight after a preset is loaded — the
 * slot as stored, before anything is edited — is kept for that slot, and a
 * tap on it puts the preset, its scene names and that chain up at once. The
 * one read after the switch still goes, when it always did, and replaces it.
 *
 * Per unit and per side of the demo switch (driver.unitKey; nothing is kept
 * without one), for this run of the window only. Dropped when this app
 * changes the chain (chainChanged) or saves over the slot (presetSaved).
 */
const KNOWN_MAX = 128
const knownChains = new Map()
const knownPresets = new Map()
let lastRead = null
const keyFor = (number) => {
  const unit = driver?.unitKey?.()
  return unit && Number.isInteger(number) && number >= 0 ? `${unit}:${number}` : null
}
const keep = (map, key, value) => {
  if (!key) return
  map.delete(key)
  map.set(key, value)
  while (map.size > KNOWN_MAX) map.delete(map.keys().next().value)
}
/* A preset this window has been told the name of, for the next tap on it. */
function seePreset(p) {
  if (p && typeof p.name === 'string') keep(knownPresets, keyFor(p.number), { ...p })
}
/* The load whose buffer this window has since changed: nothing read off it is kept. */
let touchedRun = null
function keepChain(number) {
  const key = keyFor(number)
  if (!key || !lastRead || lastRead.key !== key || touchedRun === presetRun) return
  keep(knownChains, key, lastRead.list.map((b) => ({ ...b })))
}
function forgetChain(number) {
  const key = keyFor(number)
  if (key) knownChains.delete(key)
  if (key) aheadChains.delete(key)
  if (state.chainKnown === number) set({ chainKnown: null })
}

/**
 * This app has just changed the loaded preset's chain, or a slot: a block
 * added, moved or removed, a model, a Revert, a version put back. `all`
 * forgets every slot, for a change that may have landed in another one.
 */
export function chainChanged({ all = false } = {}) {
  touchedRun = presetRun
  if (all) {
    knownChains.clear()
    aheadChains.clear()
    if (state.chainKnown !== null) set({ chainKnown: null })
    return
  }
  forgetChain(state.preset?.number)
}

/*
 * THE PRESETS EITHER SIDE — the slots Previous and Next would land on, read
 * once the unit is quiet and kept per unit like the chains above, so a tap on
 * one puts its pedals up with its name. See shared/chain-outline.mjs, which
 * the phone runs too. Play says which slots those are (readAhead).
 */
const aheadChains = new Map()
/* Off: reading another slot moved the computer's idea of the loaded one — see READ_AHEAD_ON. */
const aheadHere = () => READ_AHEAD_ON && typeof driver?.presetSummary === 'function' && Array.isArray(driver?.outlineCatalog?.())
const ahead = createReadAhead({
  read: async (n) => aheadChain(await driver.presetSummary(n), n, driver.outlineCatalog()),
  has: (n) => {
    const key = keyFor(n)
    return !aheadHere() || !key || n === state.preset?.number || knownChains.has(key) || aheadChains.has(key)
  },
  keep: (n, list) => keep(aheadChains, keyFor(n), list),
  ready: () => !presetBusy() && chainReads === 0 && !state.tunerOn,
  wait: (go, ms) => clock.setTimeout(go, ms),
  clear: (timer) => clock.clearTimeout(timer)
})

/** Where Previous and Next would land now, for their pedals to be read ahead. */
export function readAhead(numbers) {
  ahead.want(numbers)
}

/** A chain read for this preset has just landed. App's own read calls it too. */
export function chainWasRead(number = state.preset?.number, gen = followGen) {
  noteChainRead(number, gen)
  chainForBefore = state.chainFor
  set({ chainFor: Number.isInteger(number) ? number : null, chainKnown: null })
}

function noteChainRead(number, gen) {
  chainRead = { number, at: clock.now(), gen }
}

/**
 * Whether a screen that has just appeared needs to read the chain.
 *
 * Not while a preset change is being read — that read is coming — and not
 * when the chain on screen was read for this preset within the time the
 * computer keeps its own copy anyway. The Try again button still reads,
 * because that is somebody asking.
 */
export function chainIsCurrent() {
  if (presetBusy()) return true
  return !!chainRead && chainRead.number === state.preset?.number && clock.now() - chainRead.at < CHAIN_FRESH_MS
}

/**
 * Whether the chain on screen has been FOLLOWED since it was read: read for
 * this preset, and every announcement since has reached this store, which
 * kept it up to date. Its age says nothing about that — the store listens
 * whichever screen is up, so the Play screen appearing a minute after the
 * last read is not a reason to dump the preset. Not after a read that
 * failed, and not across a gap in the event stream.
 */
export function chainFollowed() {
  if (presetBusy()) return true
  return (
    !!stopEvents &&
    !lastReadFailure &&
    !!chainRead &&
    chainRead.number === state.preset?.number &&
    chainRead.gen === followGen
  )
}

/**
 * The chain read a preset change is waiting on, or null when there is none.
 * Resolves with the chain, or null if it could not be read.
 */
export function presetReadPending() {
  if (settleReading) return settleReading
  if (presetLoads > 0 || settleTimer !== null) return new Promise((resolve) => settleWaiting.push(resolve))
  return null
}

function readPresetSoon(wait, { scene = false, preset = false, names = true, reloaded = false } = {}) {
  clock.clearTimeout(settleTimer)
  if (scene) settleAlso.scene = true
  if (preset) settleAlso.preset = true
  if (names) settleAlso.names = true
  if (reloaded) settleAlso.reloaded = true
  const done = new Promise((resolve) => settleWaiting.push(resolve))
  settleTimer = clock.setTimeout(() => {
    settleTimer = null
    const waiting = settleWaiting.splice(0)
    const also = { ...settleAlso }
    settleAlso.preset = false
    settleAlso.scene = false
    settleAlso.names = false
    settleAlso.reloaded = false
    const reading = (async () => {
      let list = null
      const was = state.preset?.number
      const rev = state.editRev
      try {
        if (also.preset) await refreshPresetOnly()
        if (also.scene) await refreshScene()
        /* A scene heard from here on comes after whatever the chain read carries. */
        sceneMissed = false
        /* A preset the unit turned out to have moved to is read whole. */
        const moved = state.preset?.number !== was
        list = await readChainAndNames({ names: also.names || moved, reloaded: also.reloaded || moved })
      } catch {
        /* Each read keeps its own failure; this is only so a timer never
           throws where nobody is listening. */
      }
      /* Once the unit has settled, not the moment it was asked: an editor
         that re-read mid-load would read the preset being left. Carried by
         the chain read when that worked; on its own only when it didn't. */
      if (state.editRev === rev && (also.reloaded || state.preset?.number !== was)) bufferReloaded()
      revOwed = false
      return list
    })()
    settleReading = reading
    syncChainBusy()
    reading.then((list) => {
      /* Only this read's own mark: a newer one may have started meanwhile,
         and this one finishing does not mean that one is done. */
      const mine = settleReading === reading
      if (mine) settleReading = null
      /* The preset asked for has been read, or read as far as it will be. */
      if (mine && !presetBusy()) set({ chainGoing: null })
      syncChainBusy()
      for (const resolve of waiting) resolve(list)
      if (mine && sceneMissed) {
        sceneMissed = false
        followScene()
      }
    })
  }, wait)
  syncChainBusy()
  return done
}

/** The one read of a preset: the chain, then the names out of it, then its tempo. */
async function readChainAndNames({ names = true, reloaded = false } = {}) {
  const number = state.preset?.number
  /* Where the copy is judged, the chain is this preset's only once it has
     been: see refreshBlocks. */
  if (names && !!driver?.presetCopy && hostKeepsCopy() === true && Number.isInteger(number)) {
    judging = number
    syncChainBusy()
  }
  let list
  try {
    list = await confirmedChain({
      read: () => refreshBlocks({ reloaded }),
      wait: (ms) => new Promise((go) => clock.setTimeout(go, ms)),
      /* A first no means even less from a phone's browser; see RELAY_TRIES. */
      remote: driver?.isRemote?.() === true
    })
    /* Not after a read that failed: on a gen-3 the names come out of the same
       copy of the preset, which a failed read did not leave, so asking was one
       more dump, and the summary after it another, at a unit still loading. */
    /* A chain up from memory that the read could not confirm is not kept up as this preset's. */
    if (!Array.isArray(list) && Number.isInteger(number) && state.chainKnown === number && state.preset?.number === number) {
      set({ chainKnown: null, chainFor: null })
    }
    if (names && Array.isArray(list) && state.preset?.number === number) {
      await refreshLoadedSceneNames(number)
      /* Judged this preset's own, not another's copy waited out: kept for next time. */
      if (state.preset?.number === number && staleTimer === null && state.chainFor === number) keepChain(number)
    }
  } finally {
    if (judging === number) {
      judging = null
      syncChainBusy()
    }
  }
  await refreshTempo()
  return list
}

/**
 * Try again, from a chain that could not be read for this preset: the chain,
 * its scene names out of the same copy, and its tempo — the read a preset
 * change makes, asked for by somebody.
 */
export function retryChain() {
  return readChainAndNames().catch(() => null)
}

/** GET /preset onto the screen, and what changes with it when it moved. */
async function refreshPresetOnly() {
  if (!driver?.currentPreset) return
  try {
    const fresh = await driver.currentPreset()
    if (!Number.isInteger(fresh?.number) || fresh.number < 0) return
    if (fresh.number !== state.preset?.number) enterPreset(fresh)
    else set({ preset: fresh })
    seePreset(fresh)
  } catch {
    /* the name on screen stays until the next read */
  }
}

/* A different preset means different blocks, values and scene names. */
function enterPreset(fresh) {
  savedOver = null
  resetSchemaCache()
  seePreset(fresh)
  /* A chain up from memory for another preset than the one the unit is on is nobody's now. */
  const known = state.chainKnown === fresh.number ? {} : { chainKnown: null }
  set({ preset: fresh, sceneNames: rememberedNames(fresh.number), ...known })
}

/* What this browser already knows about a slot's scenes, costing the unit nothing. */
function rememberedNames(number) {
  const known = driver?.rememberedSceneNames?.(number)
  return Array.isArray(known) && known.some((n) => (n || '').trim()) ? known : NO_NAMES
}

/**
 * A save has just landed: the buffer on screen is slot `number` now.
 *
 * "Save takes 60-90 s and locks the page." Part of the lock was what came
 * after the write — a full read of the unit, presence check and chain dump
 * and all, with the whole page busy — to learn two things the save had just
 * settled: which slot the unit is on, and what it is called. The buffer did
 * not change. The chain on screen is the chain that was saved, so it is not
 * read again; it belongs to the new slot now, and the bookkeeping says so,
 * or a screen opened next would take it for another preset's chain.
 *
 * So the answer goes up at once, and then one small quiet question confirms
 * it, asked again a few times while the unit is still writing to flash.
 * Nothing waits on it. A preset changed somewhere else in the meantime wins:
 * that change has its own read.
 */
export async function presetSaved(number, name) {
  if (!Number.isInteger(number) || number < 0) return
  /* What was kept for the slot is what it held before this save. */
  forgetChain(number)
  const run = presetRun
  const was = state.preset
  const kept = typeof name === 'string' ? name.trim() : ''
  /* The chain belongs to whichever number the buffer is under now — the
     bookkeeping and the screens both, in the one change that moves the
     number, or the chain on screen reads for a moment as another preset's. */
  const carry = (to) => {
    if (chainRead && chainRead.number === state.preset?.number && to !== chainRead.number) chainRead = { ...chainRead, number: to }
    return state.chainFor === state.preset?.number ? { chainFor: to } : {}
  }
  set({ ...carry(number), preset: { ...(was || {}), number, ...(kept ? { name: kept, empty: false } : {}) } })
  savedOver = Number.isInteger(was?.number) && was.number !== number ? { from: was.number, to: number } : null
  seePreset(state.preset)
  if (!driver?.currentPreset) return
  for (let i = 0; i < SETTLING_TRIES; i++) {
    await new Promise((go) => clock.setTimeout(go, SETTLING_MS))
    if (run !== presetRun || presetBusy()) return
    let fresh = null
    try {
      fresh = await driver.currentPreset()
    } catch {
      continue
    }
    if (run !== presetRun || presetBusy()) return
    if (!Number.isInteger(fresh?.number) || fresh.number < 0) continue
    if (fresh.number === number || fresh.number === was?.number) {
      /* Same buffer either way; only the number and the name can move. */
      set({ ...carry(fresh.number), preset: fresh })
    } else presetMovedAtUnit(fresh, presetRun)
    return
  }
}

/** What a select the unit answered with {ok:false} says. */
export const SELECT_REFUSED = "The unit didn't load that preset."

/**
 * Load a preset from this window: the select, which preset, which scene, and
 * ONE chain read a moment later. Resolves once that read is done; throws only
 * when the unit refused the select. `selected` is called the moment the unit
 * has taken it, for whatever the caller keeps about where it has been.
 * Resolves null for a tap whose answer came back garbled past its deadline
 * and that no read since has said landed (see retry.js), and for one a newer
 * load took over: the preset it chose is not the one the unit ends up on,
 * and a setlist song's scene and tempo are not for it.
 */
export async function loadPreset(number, { selected, at = Date.now() } = {}) {
  /* Refused before anything goes on screen while the link is down: see tapRefused. */
  tapRefused()
  const deadline = tapDeadline(at)
  /* Not const: a newer press refused while this one is still on its way hands this one the screen (see presetPresses). */
  let run = ++presetRun
  /* No read owes this tap a name until it lands: see takeVp4Name. */
  vp4Owed = null
  savedOver = null
  presetLoads += 1
  /*
   * A preset loaded here before goes up on the tap: its name, its scene
   * names and the chain it had then, as this preset's (see knownChain). Not
   * the same slot again — a Revert — whose chain is up already and is being
   * put back. A preset never loaded here waits for the unit, as it did.
   */
  const sameSlot = number === state.preset?.number
  const seen = sameSlot ? null : knownPresets.get(keyFor(number)) || null
  const chainThen = seen ? knownChains.get(keyFor(number)) || null : null
  /* Never played here, but read ahead as the next or the last slot: its pedals, as an outline. */
  const readFirst = !chainThen && !sameSlot ? aheadChains.get(keyFor(number)) || null : null
  ahead.nudge()
  const before = seen || readFirst
    ? { preset: state.preset, blocks: state.blocks, sceneNames: state.sceneNames, chainFor: state.chainFor, chainKnown: state.chainKnown }
    : null
  /* What the chain on screen was — up from memory, or only the outline — for a refusal to put back. */
  const wasKnown = { chainKnown: state.chainKnown, chainOutline: state.chainOutline }
  /* What was up before the tap: for a refusal to put back (below), and for a VP4 preset nobody saw land. */
  const left = {
    preset: state.preset,
    blocks: state.blocks,
    sceneNames: state.sceneNames,
    chainFor: state.chainFor,
    chainKnown: state.chainKnown,
    chainOutline: state.chainOutline
  }
  /* This press among the others of Previous, Next and the list still in the air: see the put-back below. */
  const press = inTheAir.press('preset', left)
  /* And among the presets still on their way, for a newer press's refusal (see presetPresses). */
  const landingsThen = presetLandings
  const onItsWay = {
    number,
    state: 'air',
    landing: 0,
    sentAt: 0,
    vp4Code: null,
    /* The screen handed back under a new run; the select in the air is marked by it from here (vp4Selecting). */
    adopt: () => {
      const was = run
      run = ++presetRun
      if (vp4Selecting.delete(was)) vp4Selecting.add(run)
    }
  }
  pressPreset(onItsWay)
  if (seen) resetSchemaCache()
  /* From the tap, not from the unit's answer: a tile drawn for the preset
     being left must not switch anything while the select is in the air. */
  set({
    chainGoing: number,
    ...(seen ? { preset: { ...seen }, sceneNames: rememberedNames(number) } : {}),
    /* The same slot tapped twice keeps whatever it has. */
    ...(chainThen
      ? { blocks: chainThen, chainFor: number, chainKnown: number }
      : readFirst
        ? { blocks: readFirst.map((b) => ({ ...b })), chainFor: number, chainKnown: number, chainOutline: number }
        : sameSlot
          ? {}
          : { chainKnown: null })
  })
  /* A read still waiting to go is for a preset this tap has just left. */
  clock.clearTimeout(settleTimer)
  settleTimer = null
  const hadStale = staleTimer !== null
  clock.clearTimeout(staleTimer)
  staleTimer = null
  clock.clearTimeout(sceneRetryTimer)
  sceneRetryTimer = null
  syncChainBusy()
  const token = echoes.owe('preset')
  let again = false
  let unconfirmed = false
  /*
   * A VP4'S PROGRAM CHANGE THAT WENT, WITH NO SIGN THE VP4 CHANGED (the
   * computer's `landed: false`; shared/vp4-safety.mjs), and the words for it.
   * Not put back — it was sent, and two presets can look alike — and not a
   * preset that landed either: no setlist song is set up on it, and the
   * words are thrown once the reads are done. Its own flag, because nothing
   * read below settles it: a VP4 never says which preset it is on.
   */
  let unseen = null
  /*
   * AND ONE A NEWER PRESS OVERTOOK at the computer, while it was still reading
   * whether this one landed (the computer's `overtaken`). A newer press from
   * this page already stops this one by its run; one from anywhere else — the
   * computer's window, a phone — did not, and this answered with the preset,
   * so Gig put a setlist song's scene onto a preset nobody saw land, and
   * `selected` logged it as loaded. Not landed, and nothing said: the press
   * that overtook it is the news.
   */
  let overtaken = false
  /* And one that did land, which nothing below will say either: its number is the one on screen. */
  let vp4Landed = false
  /* What the VP4 calls the place, for the bar until its record names the preset (B1, not "Untitled"). */
  let vp4Code = null
  /* When the unit was asked: the wait before the chain read counts from here. */
  const sentAt = clock.now()
  try {
    try {
      /*
       * A no is a no whichever way it arrives. The computer answers a select
       * the unit did not take with {ok:false} and a 200, and that was read as
       * a yes: the slot was logged as loaded, and a Revert said it had put
       * the saved preset back with nothing put back at all.
       */
      /*
       * Answered garbled and not asked again past its deadline (see
       * retry.js): not a no, so nothing is put back. The reads below say
       * where the unit is, as for any select, and until one says it is on
       * this slot the answer is null, which Gig takes as "not landed" and
       * gives a setlist song's scene and tempo to nothing.
       */
      /* A preset sent after a boost tap: the boost may be read again (boostHeld). */
      boostHeld = null
      /* A select in the air, for the reads that cross it: see takeVp4Name. */
      vp4Era += 1
      vp4Selecting.add(run)
      let res
      try {
        res = await driver.selectPreset(number, { deadline }).catch((err) => {
          if (!err?.answeredGarbled) throw err
          unconfirmed = true
          return null
        })
      } finally {
        vp4Selecting.delete(run)
        vp4Era += 1
      }
      if (res && res.ok === false) throw new Error(SELECT_REFUSED)
      /*
       * `again`: the computer saw the VP4 was on this preset already and
       * loaded it again (two setlist songs on one preset). Not unseen, and a
       * landing as far as a song's scene goes (vp4PresetOn): the VP4 is on it.
       */
      if (res?.overtaken === true) overtaken = true
      if (res?.landed === false && !res?.overtaken && !res?.again) unseen = res.message || 'Sent, but the app couldn’t confirm the VP4 changed preset.'
      if (vp4PresetOn(res)) vp4Landed = true
      if (vp4Landed) vp4Code = typeof res?.code === 'string' && res.code ? res.code : vp4PresetCode(number)
      /* This window put the VP4 there: the next read of its record may name the place (takeVp4Name). */
      if (vp4Landed && run === presetRun) vp4Owed = number
      inTheAir.landed(press)
      /* Where the unit is now, for a newer press refused while this one was landing (see presetPresses); not a press it may not have taken. */
      if (unseen || overtaken) onItsWay.state = 'unsure'
      else {
        presetLandings += 1
        Object.assign(onItsWay, { state: 'landed', landing: presetLandings, sentAt, vp4Code: vp4Landed ? vp4Code : null })
      }
      /*
       * AND THE PLACE IT WAS SENT TO IS NOT PUT UP AS THE PLACE IT IS ON. A
       * preset played here before went up on the tap with its number, and an
       * unseen one left it there: B1 in the bar while a VP4 with Receive MIDI
       * PC off was still on A1. The phone did the same for every unseen
       * preset, under the name the VP4's record still carried. One rule at
       * both ends now (mobile/src/lib/rig.js, the same): what was up before
       * the tap goes back — the VP4 did not visibly change, so its name,
       * scene names and pedals are still the best word on what it is on —
       * with its place unknown ("--"), and the reads below name it off the
       * record. Nothing is put back as a failure: it was sent.
       */
      if (unseen && run === presetRun) set({ ...left, preset: left.preset ? { ...left.preset, number: null } : null, chainGoing: null })
    } catch (err) {
      echoes.disown(token)
      /*
       * Two Nexts in one drop, both dropped: what was up before this one is
       * what the first put up, which the unit never loaded. Then it is what
       * was up before the oldest of them it did not take (shared/relay-rules
       * pressesInTheAir).
       */
      const from = inTheAir.failed(press)
      const older = from && from !== press ? from.before : null
      onItsWay.state = 'failed'
      /* What the unit is on, if an older press of these has it or may yet: see presetPresses. */
      const unitHas = run === presetRun ? olderPress(onItsWay, landingsThen) : null
      /* The preset still loaded may be one whose read this tap called off —
         the settled read, or the one more read the computer's copy of
         another preset was owed. */
      if (unitHas?.state === 'air') {
        /* Still on its way: the screen is that press's again, as it was while it was the newest, and its landing puts it up. */
        set({ ...(before || {}), ...wasKnown, chainGoing: unitHas.number })
        unitHas.adopt()
      } else if (unitHas) {
        /* Landed while this one was in the air: the unit is on it, and it is read there, once the unit has settled. */
        set({ ...(before || {}), ...wasKnown, chainGoing: unitHas.number })
        /* A VP4 cannot say which preset it is on: the place the computer saw it land is put up, as for any landing (below). */
        if (unitHas.vp4Code !== null && state.preset?.number !== unitHas.number) {
          enterPreset({ number: unitHas.number, name: unitHas.vp4Code || '', empty: false })
        }
        if (unitHas.vp4Code !== null) vp4Owed = unitHas.number
        readPresetSoon(settleFrom(unitHas.sentAt), { preset: unitHas.vp4Code === null, reloaded: true })
      } else if (run === presetRun) {
        /* What was up before the tap goes back with the preset it belongs to. */
        set(older ? { ...older, chainGoing: null } : { ...(before || {}), ...wasKnown, chainGoing: null })
        if (settleWaiting.length) readPresetSoon(OWN_SETTLE_MS)
        else if (hadStale && Number.isInteger(state.preset?.number)) copyWasStale(state.preset.number)
      }
      throw err
    }
    echoes.restamp(token)
    /* A chain read owed to the preset just left: this one's read carries it. */
    clock.clearTimeout(gridTimer)
    gridTimer = null
    syncChainBusy()
    /* Not yet for an answer that came back garbled: once the read below says the unit took it. */
    if (!unconfirmed && !unseen && !overtaken) selected?.()
    /* A newer tap owns the reads from here. */
    if (run !== presetRun) return null
    /*
     * Asked this soon, a unit still loading can answer with the preset it is
     * leaving. That answer is not put over the one just chosen; it is asked
     * again with the chain, once the unit has settled.
     */
    /* Only the slot just chosen is taken from this answer: the preset being
       left, or -1 (the unit too busy loading to say its name in time), is
       asked again once it has settled. */
    /* Not for an unseen VP4 preset: nothing a VP4 answers says where it is, and its place stays unknown (above). */
    if (unseen) again = true
    else {
      try {
        const fresh = await driver.currentPreset()
        if (!(Number.isInteger(fresh?.number) && fresh.number === number)) again = true
        else if (run === presetRun) enterPreset(fresh)
      } catch {
        again = true
      }
    }
    /* A VP4 the computer saw land, which cannot say so itself (its read is empty or refused): this is the preset on screen now. */
    if (again && vp4Landed && run === presetRun && state.preset?.number !== number) enterPreset({ number, name: vp4Code || '', empty: false })
    /* The unit says it is on this slot: a garbled answer to the select is settled. */
    if (!again && unconfirmed) {
      unconfirmed = false
      selected?.()
    }
    if (run !== presetRun) return null
    await refreshScene()
    if (run !== presetRun) return null
    /* The pedals, from one small read, while the chain read waits for the
       unit: only for a preset nothing here knows the chain of yet, once the
       unit has said it is on it. See drawOutline. */
    /* Never past the moment the chain read is due: a status read the relay
       lost holds nothing up, and one that lands late is still drawn if the
       chain has not beaten it there. */
    if (!chainThen && !sameSlot && !again) {
      await Promise.race([drawOutline(number, run, sentAt), new Promise((go) => clock.setTimeout(go, settleFrom(sentAt)))])
    }
    if (run !== presetRun) return null
  } finally {
    /* Never below nothing: reset() zeroes it under a load still in the air. */
    presetLoads = Math.max(0, presetLoads - 1)
    syncChainBusy()
  }
  await readPresetSoon(settleFrom(sentAt), { preset: again, reloaded: true })
  /* The VP4's words, once the reads are done, for the newest press only: Gig and the preset list say them. */
  /* Marked as a VP4's, so App says it over Play's tiles and never under "Didn't work": it was sent (App jumpTo). */
  if (unseen && run === presetRun) throw Object.assign(new Error(unseen), { vp4: true, unconfirmed: true })
  /* Nor for a load a newer press took over, here or at the computer: that press's song is the one to set up (Gig.step). */
  return unconfirmed || unseen || overtaken || run !== presetRun ? null : state.preset
}

/*
 * The wait before the chain read, counted from the select rather than from
 * the end of the small reads after it: the unit starts loading when it is
 * asked, and those reads happen inside the wait instead of before it.
 */
const settleFrom = (sentAt) => Math.max(0, OWN_SETTLE_MS - (clock.now() - sentAt))

/*
 * THE PEDALS FIRST, THE CHAIN AFTER — the phone's rig.drawOutline, here.
 *
 * "Is there any way to pull like the label in the pedal outline or something
 * real fast first before it actually pulls the rest of the info from the
 * device." A preset never loaded here had grey cards until the one chain read,
 * a whole preset dump that waits for the unit to settle. The status read is
 * not a dump — every placed block's effect id, bypass and channel, the read a
 * scene tap already makes — and an id is enough to name and colour a tile. So
 * the tiles go up from it a moment after the select, in the order chains
 * usually run (shared/chain-outline.mjs), and the chain read still goes when
 * it always did and replaces them.
 *
 * Only where the driver hands over a catalog to name the ids by (a gen-3, or a
 * grid unit in the demo), for the newest tap, on the preset the unit has said
 * it is on. A read that fails, comes back empty or lists nothing Play draws
 * puts nothing up: the cards stay, as they did.
 */
async function drawOutline(number, run, sentAt) {
  const catalog = driver?.outlineCatalog?.()
  if (!Array.isArray(catalog) || !driver?.sceneState) return
  const wait = OUTLINE_AFTER_MS - (clock.now() - sentAt)
  if (wait > 0) await new Promise((go) => clock.setTimeout(go, wait))
  /* Whose chain is up may have been settled meanwhile: a newer tap, or a read. */
  /* And only while the read after the switch is still to come: drawn after
     it, an outline would be left standing with nothing to replace it. */
  /* Pedals read ahead are up already, with no states: the status read still fills those in. */
  const stillWanted = () =>
    run === presetRun && presetBusy() && chainNumberOf(state) === number && (state.chainFor !== number || state.chainOutline === number)
  if (!stillWanted()) return
  let states = null
  try {
    states = await driver.sceneState()
  } catch {
    return
  }
  if (!stillWanted()) return
  /* Over pedals read ahead, their order and names stay: see fillOutline. */
  const list = state.chainFor === number && state.chainOutline === number ? fillOutline(state.blocks, states, catalog) : outlineChain(states, catalog)
  if (!list || !list.some((b) => !STAGE_HIDDEN.includes(b.slug))) return
  statusIds = new Set(states.map((s) => s?.effectId))
  set({ blocks: list, chainFor: number, chainKnown: number, chainOutline: number })
}

/*
 * A SCENE THIS WINDOW DID NOT ASK FOR — a footswitch, the front panel, the
 * phone. The small status read, and "which preset is this", because a preset
 * changed on the unit that opens on a different scene is announced as
 * nothing but that scene. One at a time: a run of presses is one read in the
 * air and one more after it.
 */
let sceneFollowing = null
let sceneAgain = false
async function followScene() {
  if (sceneFollowing) {
    sceneAgain = true
    return sceneFollowing
  }
  sceneFollowing = (async () => {
    /* A preset still being read has its chain read coming, which carries all
       of this; the scene number is already on screen from the event. Unless
       that read is already under way: then it is owed when that is done. */
    if (presetBusy()) {
      if (settleReading) sceneMissed = true
      return
    }
    const run = presetRun
    /* The chain on screen is another preset's, its read having failed:
       this scene's states laid over it would light the wrong song's blocks. */
    if (otherPresetsChain()) {
      chainSoon(() => readChainAndNames())
      return
    }
    await refreshSceneState()
    if (presetBusy() || run !== presetRun) return
    await askUnitsPreset(run)
  })()
  try {
    await sceneFollowing
  } finally {
    sceneFollowing = null
    if (sceneAgain) {
      sceneAgain = false
      followScene()
    }
  }
}

/* ANOTHER CLIENT CHANGED THE PRESET. The name now, which is small; the chain
   once, a moment later. */
async function followPresetNews() {
  /* The buffer may have changed without this window: a boost tapped is not believed over it (boostHeld). */
  boostHeld = null
  const run = presetRun
  if (presetLoads) return
  if (await askUnitsPreset(run, { hostForgot: true })) return
  if (run !== presetRun || presetLoads) return
  /*
   * Asked this soon the unit may still name the preset it is leaving, so the
   * settled read asks again. The same number is not a preset change, and the
   * scene names are not read again: on an AM4 this is the unit's own edit
   * watch — a knob at the front panel, a channel, a save, a rename — and its
   * names come out of a dump of the STORED slot, one more each time, carrying
   * the old names over a rename not yet saved.
   *
   * On a gen-3 unit this news only ever comes from a select, so the same
   * number is the buffer loaded again — a Revert from the other device — and
   * an open editor has to be told. The AM4's is its edit watch, left alone.
   */
  readPresetSoon(PRESET_SETTLE_MS, { preset: true, names: false, reloaded: !!driver?.presetCopy && hostKeepsCopy() === true })
}

async function askUnitsPreset(run, how) {
  if (!driver?.currentPreset) return false
  let fresh = null
  try {
    fresh = await driver.currentPreset()
  } catch {
    return false
  }
  return presetMovedAtUnit(fresh, run, how)
}

/**
 * What the timed presence check heard, for the preset it names.
 *
 * A preset changed on the front panel that opens on the same scene is
 * announced by nothing at all, and this read always knew which preset it was
 * on and threw the answer away.
 */
export function presetHeard(fresh) {
  /* Not while a preset change is settling: a unit still loading can answer
     with the preset it is leaving, and the read to come asks again anyway. */
  if (presetBusy()) return false
  return presetMovedAtUnit(fresh, presetRun)
}

/*
 * THE UNIT IS ON ANOTHER PRESET THAN THE ONE ON SCREEN, and this window did
 * not put it there. The name goes up at once; the chain follows once.
 *
 * `hostForgot` is for a change the computer made itself, which throws away
 * its copy of the chain. One made at the unit's front panel does not reach
 * the computer, so for a quarter of a minute after the last read the computer
 * would answer with the preset just left; the read waits that out rather than
 * putting the last song's blocks under this song's name.
 */
function presetMovedAtUnit(fresh, run, { hostForgot = false } = {}) {
  const number = fresh?.number
  if (run !== presetRun || presetLoads) return false
  if (!Number.isInteger(number) || number < 0 || !state.preset || number === state.preset.number) return false
  presetRun += 1
  boostHeld = null
  /* Somebody else moved it; whatever this window last asked for is moot. */
  set({ chainGoing: null, chainKnown: null })
  enterPreset(fresh)
  clock.clearTimeout(staleTimer)
  staleTimer = null
  clock.clearTimeout(sceneRetryTimer)
  sceneRetryTimer = null
  clock.clearTimeout(gridTimer)
  gridTimer = null
  /* The wait knows only this window's own last read; the read after it checks
     the computer's copy is this preset (judgeCopy), and asks which preset
     again, for a second change at the front panel inside the wait. */
  /* Only where the computer keeps its copy that long (a gen-3); unknown is
     taken as the long one. An Axe-Fx II's lasts half a second, an AM4's a
     couple, and a quarter of a minute there held every footswitch back. */
  const longCopy = hostKeepsCopy() !== false
  const stale = hostForgot || !chainRead || !longCopy ? 0 : chainRead.at + CHAIN_FRESH_MS + 250 - clock.now()
  readPresetSoon(Math.max(PRESET_SETTLE_MS, stale), { scene: true, preset: true, reloaded: true })
  return true
}

/* --------------------------------------------------------------- writes --- */

/**
 * Every write follows the same three steps: show it immediately, send it, and
 * put it back if the device refuses.
 *
 * Optimistic because these are stage controls — a scene button that waits for a
 * serial round trip before it looks pressed reads as a button that didn't work,
 * and gets pressed again.
 */
/*
 * NOTHING IS SENT, OR SHOWN AS SENT, WHILE THE LINK IS KNOWN TO BE DOWN.
 *
 * "When the link drops, Play says so right away. The tiles go dim under NOT
 * CONNECTED, and a scene tap that can't get through is dropped." Every write
 * somebody presses asks this before anything goes on screen, so a tile never
 * lights for a tap that cannot leave, and the refusal is thrown at once in
 * the words Play shows. Only a phone on the web app is ever down (tapGate.js):
 * the computer's own window and its wifi page never are.
 *
 * And each one carries a deadline from the press (`at`, now unless the caller
 * says; TAP_DEADLINE_MS in shared/relay-rules.mjs), which the relay holds it
 * to: a scene that would land seconds after the tap is not sent at all.
 */
function tapRefused() {
  if (linkIsDown()) throw notSentError()
}

/* Every control's presses still in the air, for what a failed one puts back (shared/relay-rules pressesInTheAir). */
const inTheAir = pressesInTheAir()

/*
 * THE PRESETS STILL ON THEIR WAY, OLDEST FIRST, FOR THE NEWEST ONE'S REFUSAL.
 *
 * Two quick Nexts are two presets, and the second can be refused or dropped
 * after the first went. What it put back was what was up before it: here a
 * preset never loaded does not go up on the press, so that was the preset
 * before BOTH, while the unit was on the first, under live pedals whose taps
 * went to the unit's real preset by the old one's effect ids. Now the newest
 * press's refusal asks this list first (olderPress):
 *
 *   - an older press still on its way is handed the screen back, as it was
 *     while it was the newest, under a new run (its `adopt`), so its own
 *     landing puts its preset up and its own refusal puts back what was
 *     before it;
 *   - one that landed while the refused press was in the air is where the
 *     unit is: its number goes up as the preset going, and the settled read
 *     asks the unit and reads its chain there.
 *
 * Only when neither is so does the refusal put back what was up before it.
 * Each landing counts (presetLandings), so a press that landed before the
 * refused one was made is not taken for news. A press the computer could
 * not say landed (a VP4's unseen, one overtaken elsewhere) is not where the
 * unit is, and is passed over.
 */
let presetPresses = []
let presetLandings = 0

function pressPreset(record) {
  /* Nothing older than the last landing matters any more, nor anything that failed or is unsure. */
  let floor = -1
  presetPresses.forEach((r, i) => {
    if (r.state === 'landed') floor = i
  })
  presetPresses = presetPresses.filter((r, i) => i >= floor && (r.state === 'air' || r.state === 'landed'))
  presetPresses.push(record)
}

/* The newest older press still on its way, or the one that landed since `landingsThen`, or null. */
function olderPress(record, landingsThen) {
  for (let i = presetPresses.indexOf(record) - 1; i >= 0; i -= 1) {
    const r = presetPresses[i]
    if (r.state === 'air') return r
    if (r.state === 'landed') return r.landing > landingsThen ? r : null
  }
  return null
}

async function write(field, value, send) {
  const before = state[field]
  const press = inTheAir.press(field, before)
  set({ [field]: value })
  markLocal(field, value)
  try {
    const res = await send()
    inTheAir.landed(press)
    return res
  } catch (err) {
    /*
     * Not over a newer press of the same control, which a dropped older one
     * would undo (shared/relay-rules newestPresses), nor while one is still
     * in the air. And one that never left goes back to what the unit is on:
     * before the oldest press of it in one drop that the unit never took,
     * and only while the screen still shows this one.
     */
    const from = inTheAir.failed(press)
    const back = !from || err?.overtaken ? null : from !== press || err?.notSent ? (Object.is(state[field], value) ? from : null) : press
    if (back) {
      set({ [field]: back.before })
      recent.delete(field)
    }
    throw err
  }
}

export function writeScene(index, at = Date.now()) {
  try {
    tapRefused()
  } catch (err) {
    return Promise.reject(err)
  }
  const deadline = tapDeadline(at)
  /* The computer announces this scene straight back; that announcement is
     this tap, not news, and the status read below is the only read it costs.
     A scene moves no block, so it is not a dump of the whole preset. */
  const token = echoes.owe('scene', index)
  return write('sceneIndex', index, async () => {
    let res
    try {
      /* A scene sent after a boost tap: the boost may be read again (boostHeld). */
      boostHeld = null
      res = await driver.setScene(index, { deadline })
      echoes.restamp(token)
    } catch (err) {
      echoes.disown(token)
      if (!err?.answeredGarbled) throw err
      /*
       * ANSWERED, BUT GARBLED, AND NOT ASKED AGAIN PAST ITS DEADLINE (see
       * retry.js). Not a no: the unit took the scene, most likely, and it is
       * what came back that was garbled. So the tile is not put back on the
       * word of it and the codec's words are not shown; where the unit is is
       * read now, and the tile follows that, whichever scene it says.
       */
      res = null
      await refreshScene()
    }
    await refreshSceneState()
    return res
  })
}

export function writeTempo(bpm, at = Date.now()) {
  try {
    tapRefused()
  } catch (err) {
    return Promise.reject(err)
  }
  const deadline = tapDeadline(at)
  return write('bpm', bpm, () => driver.setTempo(bpm, { deadline }))
}

/**
 * Bypass, which is a write into an array rather than to a field.
 *
 * Rolls back to the exact array it started from, not to a recomputed one: a
 * refresh that landed while the write was in flight must not be undone by a
 * failure that has nothing to do with it.
 */
export async function writeBypass(effectId, bypassed, at = Date.now()) {
  /*
   * Not from a tile drawn for another preset. The screens stop drawing those
   * the moment a preset is chosen, but a tap already on its way — the second
   * half of a double-tap — used to land here and switch whatever block the
   * NEW preset has under that number.
   */
  /* An outline's tiles may switch theirs: the ids are this preset's own, from
     its own status read. Never an id the chain on screen does not hold — a
     tap from the last song's tile, still on its way when this one's went up. */
  if (!chainSwitches(chainViewOf(state)) || !state.blocks.some((b) => b.effectId === effectId)) {
    throw Object.assign(new Error(CHAIN_WORDS.refused), { notThisChain: true })
  }
  tapRefused()
  const deadline = tapDeadline(at)
  /* A chain read after this is this buffer's, not the slot's: not kept for it. */
  touchedRun = presetRun
  const before = state.blocks
  const blockNow = () => state.blocks.find((b) => b.effectId === effectId)
  /* This pedal's press among its others still in the air (shared/relay-rules pressesInTheAir). */
  const press = inTheAir.press(`bypassed ${effectId}`, blockNow()?.bypassed)
  set({
    blocks: before.map((b) => (b.effectId === effectId ? { ...b, bypassed } : b))
  })
  /*
   * The computer announces a bypass as a change to the chain, which it is
   * not: a block switched on or off has not moved. Read as news, that was a
   * whole preset dump after every effect tap. The tile already shows what was
   * sent, so this costs no read at all.
   */
  const token = echoes.owe('grid')
  try {
    const res = await driver.setBypass(effectId, bypassed, { deadline })
    inTheAir.landed(press)
    echoes.restamp(token)
    return res
  } catch (err) {
    echoes.disown(token)
    const from = inTheAir.failed(press)
    /* A newer press of this pedal owns it now (shared/relay-rules newestPresses), or is still in the air. */
    if (!from || err?.overtaken) throw err
    /*
     * One that never left, or the newest of several in one drop: this pedal
     * alone goes back, to what the unit is on — never the whole row as it
     * was when it was pressed, over a pedal that landed since — and only
     * while it still shows this press. A no to a press alone puts back the
     * row it started from, as it always did.
     */
    if (from === press && !err?.notSent) {
      if (state.blocks !== before) set({ blocks: before })
    } else if (blockNow()?.bypassed === bypassed) {
      set({ blocks: state.blocks.map((b) => (b.effectId === effectId ? { ...b, bypassed: from.before } : b)) })
    }
    throw err
  }
}

/* ------------------------------------------------- an AM4's amp: its boost -- */

/*
 * ON AN AM4 THE AMP'S PEDAL IS ITS BOOST (shared/am4-boost.mjs, the phone's
 * rule too): Play's tile for it switches the amp's Out Boost and never turns
 * the amp off. The amp's own on and off stays in the editor (the block's
 * Engaged / Bypassed, and the chain's own switch), which still write the
 * bypass through writeBypass. The switch is read after every chain read,
 * which the computer answers out of the copy it made for that read, and
 * after a status read that moved the amp to a channel whose boost is not
 * known; and after nothing else: never on a timer, and never after a tap.
 */
/* And not while another computer, or another unit, is still being found (cleanOwed): the read would go to a unit that has not said it is an AM4 (tapBoost's BOOST_WAIT). */
const readsBoost = () => !cleanOwed && isAm4(driver?.unitSlug?.()) && typeof driver?.blockParams === 'function'
/** The unit the pedals on screen are judged by: the live one, or while the computer says none is there, the last real one (shared/am4-boost.mjs pedalUnit). */
export const pedalSlug = () => pedalUnit(driver?.unitSlug?.(), realUnit)
/* The AM4 amp on screen whose pedal is its boost, or null. */
const boostAmp = () => {
  const amp = state.blocks.find((b) => b.effectId === AMP_BOOST.eid) || null
  return ampPedal(pedalSlug(), amp) === 'boost' ? amp : null
}
/* Which load of which preset, on which unit through which computer, a boost is kept for (shared/am4-boost.mjs boostAt). */
const boostAtNow = () => boostAt(unitEra, presetRun, state.preset?.number)
/** The load key the stage tile is drawn with (shared/am4-boost.mjs pedalBoost). */
export const boostKey = () => boostAtNow()
/** What the AM4 amp's pedal shows now, or null when there is no such pedal: see shared/am4-boost.mjs boostState. */
export const boostNow = () => (boostAmp() ? boostState(state.boost, boostAtNow(), boostAmp()) : null)
/** Whether this pedal is an AM4 amp's: 'boost', 'other', or null for every other pedal. */
export const pedalOf = (block) => ampPedal(pedalSlug(), block)

let boostInFlight = null
let boostAgain = false
/* Moved by a clean start, a reset and another computer: a read from before any of them lands on nothing. */
let boostEra = 0
/*
 * A BOOST TAPPED IS BELIEVED until the next scene or preset sent after it
 * (the phone's rig.boostHeld, the same rule): for the load and channel it was
 * tapped on, no read of it is asked meanwhile, none answered meanwhile is put
 * over it, and none asked before the tap ever is (`boostPresses`). A computer
 * app older than this release keeps the copy of a dump a write crossed, for
 * a moment (ForgeFX before 924ecfa), and on any computer a read whose own
 * dump the tap crossed is answered from it: the boost the unit had before the
 * tap. Held as the very boost the tap put on screen, so whatever replaces it
 * (a failed tap put back, another channel read, another unit) ends it too.
 * And so does anything that says the unit's buffer may have changed without
 * this window: news of the preset, another preset found on the unit, and
 * App's own read (unitRead). The unit can be back on the stored boost by
 * then, and a tap still believed sent the very boost it had.
 */
let boostHeld = null
let boostPresses = 0
const heldFor = (at, channel) => boostHeld !== null && state.boost === boostHeld && boostHeld.at === at && boostHeld.channel === channel
/* A preset picked a moment ago, whose chain read has not been asked yet: the unit may still be loading it, and nothing reads the boost then (the phone's rig.js loadWaits, the same). */
const loadWaits = () => presetLoads > 0 || settleTimer !== null

/**
 * Read the AM4 amp's boost for the load and channel on screen; one read at a
 * time, and one more if asked meanwhile. Not over a boost tapped since the
 * last scene or preset sent (boostHeld). The phone's rig.refreshBoost, the same.
 */
export async function refreshBoost() {
  if (!readsBoost() || !boostAmp() || loadWaits()) return undefined
  if (heldFor(boostAtNow(), boostAmp()?.channel ?? null)) return undefined
  if (boostInFlight) {
    boostAgain = true
    return boostInFlight
  }
  boostInFlight = readBoost()
  try {
    return await boostInFlight
  } finally {
    boostInFlight = null
    if (boostAgain) {
      boostAgain = false
      refreshBoost().catch(() => {})
    }
  }
}

/* The boost that came with the pedals, as the amp's `boost` in the chain and after a scene: the phone's rig.takeBoost, the same, and its reasons there. True where there is nothing left to read. */
export const boostAsked = () => ({ era: boostEra, run: presetRun, unit: unitEra, number: state.preset?.number, presses: boostPresses })
function takeBoost(list, asked) {
  const amp = readsBoost() ? boostAmp() : null
  const on = amp ? list.find((b) => b.effectId === amp.effectId)?.boost : undefined
  if (typeof on !== 'boolean' || loadWaits()) return false
  if (asked.era !== boostEra || asked.unit !== unitEra || asked.run !== presetRun || (Number.isInteger(asked.number) && asked.number !== state.preset?.number)) return false
  const at = boostAtNow()
  const channel = amp.channel ?? null
  if (asked.presses === boostPresses && !heldFor(at, channel)) set({ boost: keptBoost(at, channel, on) })
  return true
}

/* The boost out of a chain just read, or read on its own where it is not in there. */
export const boostFrom = (list, asked) => {
  if (!takeBoost(list, asked)) refreshBoost().catch(() => {})
}

/* true or false, kept; undefined when nothing is kept: a tap since it was asked, or one still believed (boostHeld), or an answer with no Out Boost in it that can be shown (what the computer answers when its read of the preset failed), after which the next tap reads it again. The phone's rig.readBoost, the same. */
async function readBoost() {
  const at = boostAtNow()
  const channel = boostAmp()?.channel ?? null
  const era = boostEra
  const presses = boostPresses
  let on
  try {
    on = boostOf(await driver.blockParams(AMP_BOOST.eid))
  } catch {
    return undefined
  }
  if (era !== boostEra || boostAtNow() !== at || (boostAmp()?.channel ?? null) !== channel || presses !== boostPresses || heldFor(at, channel) || on === null) return undefined
  set({ boost: keptBoost(at, channel, on) })
  return on
}

/* A tap that sent nothing, in its words: the screen says them, and has nothing to read back. */
const sentNothing = (words) => Object.assign(new Error(words), { nothingSent: true })
/* Whether a tap may still go on this tile: the chain switches, and the block is on screen. */
const onScreen = (effectId) => chainSwitches(chainViewOf(state)) && state.blocks.some((b) => b.effectId === effectId)

/**
 * ONE TAP OF AN AM4'S AMP PEDAL: the phone's rig.tapBoost. Never a bypass,
 * and never a blind toggle: the opposite of what the unit said, or of what
 * was last sent, for this load of this preset and this channel. The amp
 * itself off in this scene, or a boost that is not known and cannot be read,
 * sends nothing and says so; so does a tap while another computer or another
 * unit is still being found (cleanOwed: the write would reach a unit that may
 * not be an AM4), or while the computer says no unit is there. Throws as
 * writeBypass does, and puts back what it showed.
 */
export async function tapBoost(effectId, at = Date.now()) {
  if (!onScreen(effectId)) throw Object.assign(new Error(CHAIN_WORDS.refused), { notThisChain: true })
  /* Only an AM4's amp at its own code: anything else sends nothing, and never falls back to a bypass. */
  if (pedalOf(state.blocks.find((b) => b.effectId === effectId)) !== 'boost') throw sentNothing(OTHER_AMP_SAYS)
  tapRefused()
  if (cleanOwed) throw sentNothing(BOOST_WAIT)
  if (unitMissing(driver?.unitSlug?.(), realUnit)) throw sentNothing(BOOST_NO_UNIT)
  const deadline = tapDeadline(at)
  /* Where it was pressed: a read first that lands on another load or channel sends nothing. */
  const where = boostAtNow()
  const pressedOn = boostAmp()?.channel ?? null
  let shown = boostNow()
  if (shown === BOOST.ampOff) throw sentNothing(AMP_OFF_SAYS)
  if (shown === BOOST.unknown) {
    /* Not while the preset is still loading, before its chain read is over, landed or not (presetBusy): the read would be a whole dump at it (loadWaits). */
    if (presetBusy()) throw sentNothing(BOOST_LOADING)
    /* Read first. One on its way is waited for, with no second read asked after it beside this tap's write. */
    await (boostInFlight || refreshBoost())
    if (boostAtNow() !== where || (boostAmp()?.channel ?? null) !== pressedOn || !onScreen(effectId)) {
      throw Object.assign(new Error(CHAIN_WORDS.refused), { notThisChain: true })
    }
    shown = boostNow()
    if (shown === BOOST.ampOff) throw sentNothing(AMP_OFF_SAYS)
    if (shown !== BOOST.on && shown !== BOOST.off) throw sentNothing(BOOST_UNREAD)
  }
  const want = shown !== BOOST.on
  const channel = boostAmp()?.channel ?? null
  const before = state.boost
  /* A chain read after this is this buffer's, not the slot's: not kept for it. */
  touchedRun = presetRun
  const press = inTheAir.press(`boost ${effectId}`, before)
  /* Believed until the next scene or preset sent (boostHeld). */
  const kept = keptBoost(where, channel, want)
  boostHeld = kept
  boostPresses += 1
  set({ boost: kept })
  const showsIt = () => state.boost?.on === want && state.boost?.at === where && state.boost?.channel === channel
  try {
    const res = await driver.setAmpBoost(boostRequest(want), { deadline })
    inTheAir.landed(press)
    return res
  } catch (err) {
    const from = inTheAir.failed(press)
    /* A newer press of this pedal owns it now (shared/relay-rules newestPresses), or is still in the air. */
    if (!from || err?.overtaken) throw err
    if (showsIt()) set({ boost: from === press ? before : from.before })
    throw err
  }
}

/**
 * The tuner is a mode, not a value: the device answers {ok:false} rather than
 * failing when the attached unit has no tuner path, and a silent refusal looked
 * exactly like a tuner warming up, forever.
 */
/*
 * THE AM4'S OWN TUNER, KEPT UP ONLY WHILE THIS TUNER IS ON SCREEN, as on the
 * phone (rig.js keepUnitTuner). A computer that keeps it up until Close does
 * so on a lease, and says how long in the open's answer (`keepMs`): nobody
 * renewing it, it stops by itself, and the AM4 lets go of its tuner about 15
 * seconds later, as it always did. So a tab shut, a page reloaded or a link
 * gone with the tuner open no longer holds the AM4 on its tuner, muted, for
 * as long as the computer runs. This renews it a few times a lease while the
 * tuner it was opened for is open and the page has stayed in view; once the
 * page is hidden during it, never again for that tuner, so coming back does
 * not put the AM4 back on its tuner before Close can be clicked. Only to a
 * computer that said keepMs (to an older one a renewal would be an open).
 * Each renewal is a tap, dropped rather than late; what it answers is not
 * shown.
 */
let tunerPress = 0
let tunerKeep = null
let pageOnScreen = true
function stopTunerKeep() {
  if (tunerKeep) clock.clearTimeout(tunerKeep.timer)
  tunerKeep = null
}
function keepUnitTuner(press, keepMs) {
  stopTunerKeep()
  if (!pageOnScreen || !Number.isFinite(keepMs) || keepMs <= 0 || !driver?.renewTuner) return
  const every = Math.max(1000, Math.floor(keepMs / 4))
  const keep = { timer: null }
  const renew = () => {
    if (tunerKeep !== keep) return
    if (press !== tunerPress || !state.tunerOn) return stopTunerKeep()
    Promise.resolve()
      .then(() => driver.renewTuner({ deadline: tapDeadline(clock.now()) }))
      .catch(() => {})
    keep.timer = clock.setTimeout(renew, every)
  }
  keep.timer = clock.setTimeout(renew, every)
  tunerKeep = keep
}

/** Whether the page is in view (App's visibilitychange): hidden, the tuner's keep stops for good. */
export function setOnScreen(on) {
  pageOnScreen = on !== false
  if (!pageOnScreen) stopTunerKeep()
}

/*
 * Opening is a tap; closing never is. A close is never refused and never
 * given a deadline: the tuner mutes the unit, and a dropped close would leave
 * it muted on its tuner screen.
 */
export async function writeTuner(on, at = Date.now()) {
  if (on) tapRefused()
  const before = state.tunerOn
  const press = ++tunerPress
  stopTunerKeep()
  set({ tunerOn: on, tuning: on ? state.tuning : null })
  try {
    const res = await driver.setTuner(on, on ? { deadline: tapDeadline(at) } : undefined)
    if (on && res && res.ok === false) {
      set({ tunerOn: false, tuning: null })
      return res
    }
    if (on && press === tunerPress && state.tunerOn) keepUnitTuner(press, res?.keepMs)
    return res
  } catch (err) {
    /* An opening taken over by a newer one leaves the tuner that one opened (shared/relay-rules newestPresses). */
    if (!err?.overtaken) set({ tunerOn: before, tuning: null })
    throw err
  }
}

/* --------------------------------------------------------------- plumbing -- */

/** Fields the app owns outright — a read it performed, not a write it made. */
export function put(patch) {
  return set(patch)
}

/** Back to blank. Tests use it; so does losing the device. */
export function reset() {
  revOwed = false
  /* The AM4's own tuner is no longer kept up for a tuner that is going (see keepUnitTuner). */
  stopTunerKeep()
  recent.clear()
  echoes.clear()
  lastReadFailure = null
  clock.clearTimeout(settleTimer)
  settleTimer = null
  settleWaiting = []
  settleReading = null
  settleAlso.preset = false
  settleAlso.scene = false
  settleAlso.names = false
  settleAlso.reloaded = false
  sceneMissed = false
  presetLoads = 0
  presetRun += 1
  savedOver = null
  chainRead = null
  clock.clearTimeout(staleTimer)
  staleTimer = null
  staleAgain = null
  clock.clearTimeout(gridTimer)
  gridTimer = null
  clock.clearTimeout(sceneRetryTimer)
  sceneRetryTimer = null
  statusIds = new Set()
  gridSwitched = false
  sceneFollowing = null
  sceneAgain = false
  gridFollowing = null
  gridAgain = false
  chainReads = 0
  chainEra += 1
  judging = null
  staleOwn = false
  chainForBefore = null
  lastRead = null
  /* A VP4's place this window put it on belongs to the unit that was: see takeVp4Name. */
  vp4Owed = null
  vp4Selecting.clear()
  vp4Era += 1
  presetPresses = []
  knownChains.clear()
  knownPresets.clear()
  aheadChains.clear()
  ahead.stop()
  stopListening()
  /* The unit that was, for startClean: the next one read is a first one. */
  realUnit = null
  realDemo = false
  cleanOwed = false
  unitEra += 1
  boostEra += 1
  state = BLANK
  for (const listener of [...listeners]) listener()
}

/*
 * A CLEAN START FOR ANOTHER UNIT: the phone's rule (mobile/src/lib/rig.js
 * startClean says why). When the computer driven changes (link.js, after the
 * roll call or Which unit: computerChanged) or the unit read is another than
 * the last real one (unitRead), what was read off the other goes: the scene
 * names, the chain and its stale-copy wait, the tempo, and every read of
 * names still on its way (unitEra). The read that follows fills it in again.
 */
let unitEra = 0
/* The last real unit read (never the starting 'device'), for unitMoved. */
let realUnit = null
/* The computer driven changed, and App's next read starts clean: see computerChanged. */
let cleanOwed = false
/* Whether the last unit read was the demo's: from one demo unit to the next is never a clean start, as on the phone (rig.js readAll). */
let realDemo = false

/* Whether what was asked in `era` is still the unit on screen's, and that unit has been read since another computer was driven. */
const sameUnit = (era) => era === unitEra && !cleanOwed

/* Where the eras stand, for App's read to hand back to unitRead: see there. */
export const unitEraNow = () => unitEra

export function startClean() {
  cleanOwed = false
  unitEra += 1
  clock.clearTimeout(staleTimer)
  staleTimer = null
  staleAgain = null
  staleOwn = false
  judging = null
  chainRead = null
  lastRead = null
  chainForBefore = null
  knownChains.clear()
  knownPresets.clear()
  aheadChains.clear()
  ahead.stop()
  boostEra += 1
  set({ sceneNames: NO_NAMES, chainFor: null, chainKnown: null, bpm: null, boost: null })
  syncChainBusy()
}

/**
 * The unit a read found, by its slug: another than the last real one starts
 * clean (shared/device-slug unitMoved), as does one on another computer.
 * Never from one demo unit to the next (`demo`: this read and the last were
 * both the demo's), which the phone has never done either: the demo keeps
 * the last one's pedals up until the next is read. `since` is unitEraNow()
 * as App's read began: a read that asked before another computer was driven
 * may have been answered by the one left, and is not what starts the new
 * one clean; the read App makes for the new one is.
 */
export function unitRead(slug, { demo = false, since } = {}) {
  /* App's own read of the unit (on connect, a reconnect, a unit found again, Try again): its buffer may have changed meanwhile, and a boost tapped is not believed over it (boostHeld). */
  boostHeld = null
  if (since !== undefined && since !== unitEra) return false
  const both = demo && realDemo
  const moved = (unitMoved(realUnit, slug) && !both) || cleanOwed
  if (slug && slug !== DEFAULT_SLUG) {
    realUnit = slug
    realDemo = demo
  }
  if (moved) startClean()
  /* The last real unit, for the pedals on screen while a detect says no unit (shared/am4-boost.mjs pedalUnit). */
  if (state.lastUnit !== realUnit) set({ lastUnit: realUnit })
  return moved
}

/*
 * ANOTHER COMPUTER IS DRIVEN NOW (link.js): every read of names on its way
 * is the last computer's and is dropped from here (unitEra), and the stale-copy
 * wait goes. What is on screen goes when App's read of the new one has the
 * unit's answer in hand (unitRead), so the chain is never shown as one that
 * could not be read while that read is still asking.
 */
export function computerChanged() {
  unitEra += 1
  cleanOwed = true
  /* An AM4 amp's boost read off the computer left is not this one's, and is not shown over the new one's pedal (tapBoost waits for the new unit to say what it is). */
  boostEra += 1
  set({ boost: null })
  clock.clearTimeout(staleTimer)
  staleTimer = null
  staleAgain = null
  staleOwn = false
  syncChainBusy()
}

/* ------------------------------------------------------------------ react -- */

const identity = (s) => s

/**
 * Read the store from a component.
 *
 * The selector must return something stable — a field, or a value derived with
 * Object.is-stable parts. Returning a fresh object each call re-renders on
 * every notify, which with a running tuner is several times a second.
 */
export function useDevice(selector = identity) {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(BLANK)
  )
}

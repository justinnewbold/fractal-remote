/**
 * What the phone believes about the unit, and the one place it changes.
 *
 * A screen per fact would mean a subscription per screen, and every one of them
 * asking the Mac the same questions — down a serial port that answers one at a
 * time. The gig screen in the web app was built that way once and a single
 * footswitch press produced two full preset dumps.
 *
 * So: one store, one event subscription, and every screen a view over it.
 *
 * Writes here are optimistic and roll back. On stage the difference between a
 * button that responds now and one that responds after a round trip to a Mac in
 * the wings is the difference between usable and not — but a change that the
 * unit then refuses must not be left on screen, because the whole point of this
 * app is that what it shows is what the unit holds.
 */
import { useSyncExternalStore } from 'react'
import { firmwareOf } from './firmware'
import { faultFrom, faultLeft, withdrawsDropped, withdrawsFault } from './fault-rule'

import * as device from './device'
import { VP4_NO_TEMPO, aboutVp4, vp4PresetCode, vp4PresetOn, vp4RecordNames } from './vp4-safety'
import { idOf, sameBlock } from './unit.mjs'
import { TAP_REREAD_MS, heardTempo, keepTaps, tappedBpm, tempoRange, tempoSender } from './tempo'
import { watchEvery, probeUnit, countQuiet, unitGone } from './unit-watch'
import { withLast } from './lastKnown'
import { DEFAULT_SLUG, deviceSlug, isAm4Like, unitMoved } from './device-slug'
import { MARK_TWO_COUNT, MARK_TWO_FROM, couldBeMarkTwo, offersMarkTwo, onUpperPreset, provesMarkTwo, withMarkTwo, withoutMarkTwo } from './slots'
import { rememberMarkTwo } from './markTwo'
import { setColourUnit } from './looks'
import { adopt as adoptNames, forget as forgetNames, heardName, learn as learnName, nameOf } from './presetNames'
import { forget as forgetControls } from './paramIndex'
import { forgetSceneNames, recallSceneNames, rememberSceneNames, sceneNamesKnown } from './sceneNameCache'
import { subscribeHostSeen, subscribeRemoteEvents, subscribeRemoteState } from './relay'
import { demoUnit, isDemo } from './demo'
import { logDebug } from './debugLog'
import { NO_TEMPO, isUnsupported } from './unsupported'
import { linkAwayMs, linkIsDown } from './tapGate'
import { notSentError, pressesInTheAir, songNotSent, songWouldLandLate, tapDeadline } from './relay-rules'
import {
  CHAIN_FRESH_MS,
  OWN_SETTLE_MS,
  PRESET_SETTLE_MS,
  announcementKind,
  classifyGridNews,
  createOwnEchoes,
  judgeCopy
} from './own-echo'
import { chainActs, chainSwitches, chainView } from './chain-view'
import { OUTLINE_AFTER_MS, READ_AHEAD_ON, aheadChain, createReadAhead, fillOutline, outlineChain } from './chain-outline'
import { blockCatalog } from './blockCatalog'
import { unitBeatHeard } from './beatBus'
import { countUse } from './countUse'
import { unitByKey } from './demoUnits'
import { AMP_BOOST, AMP_OFF_SAYS, BOOST, BOOST_LOADING, BOOST_NO_UNIT, BOOST_UNREAD, BOOST_WAIT, OTHER_AMP_SAYS, ampPedal, boostAt, boostFor, boostOf, boostReadPath, boostRequest, boostState, isAm4, keptBoost, pedalUnit, unitMissing } from './am4-boost'

export { CHAIN_FRESH_MS, OWN_ECHO_MS, OWN_SETTLE_MS, PRESET_SETTLE_MS } from './own-echo'
export { OUTLINE_AFTER_MS, READ_AHEAD_MS } from './chain-outline'

const initial = {
  /** null until the unit has said what it is. */
  capabilities: null,
  firmware: null,
  deviceName: '',
  /*
   * Whether the unit is there and answering, as distinct from whether the
   * computer is. 'unknown' until asked; 'missing' when the computer has no
   * unit; 'silent' when it has one that stopped answering (a frozen FM3
   * answers nothing: no preset number, no chain, every read times out);
   * 'present' when it answers. The bar and Setup say this before they say
   * "connected" -- see shared/link-word unitWord.
   */
  unit: 'unknown',
  /*
   * The same unit, as the key its setlists and stars are filed under.
   *
   * Kept beside the name rather than derived at each call site, because the
   * derivation has to match the Mac's exactly — see lib/device-slug, which both
   * apps are handed a copy of. A screen that rolled its own would build a
   * perfectly good setlist in a drawer the Mac never opens.
   *
   * The shared default until the unit has said what it is, and that default is
   * a real bucket rather than null: a unit that answered without naming itself
   * still has setlists worth keeping.
   */
  deviceSlug: DEFAULT_SLUG,
  preset: null,
  /**
   * Names renamed on this phone and not yet saved to a slot: which preset,
   * and what the names were before. See noteSceneName.
   */
  unsaved: null,
  /** What the stage screen draws: everything but the four you never kick. */
  blocks: [],
  /** What the edit screen draws: the chain as the unit reports it, ends and all. */
  allBlocks: [],
  sceneIndex: 0,
  sceneNames: [],
  bpm: null,
  tunerOn: false,
  tuning: null,
  /*
   * What the unit's own tuner screen did when this tuner opened: 'opened',
   * 'none' (its Tuner setting has no MIDI number, so it stayed on its
   * preset) or 'unknown'. Only the AM4 says; null for everything else.
   */
  unitTuner: null,
  /* Whether the tuner that is on has had its answer: until then nobody knows whether the unit's own came up (lib/tunerWhere). */
  tunerAnswered: false,
  /** 'idle' | 'reading' | 'ok' | 'failed' — a failed read and an empty preset are not the same. */
  chain: 'idle',
  /*
   * ON AN AM4, WHAT ITS AMP'S BOOST IS: the pedal on Play is the boost there
   * (lib/am4-boost). Which load of the preset (boostAt: this unit, this
   * computer, this preset, this time it was loaded) and which channel it was
   * read or sent for, and on or off. null until then, and on every other
   * unit. Play shows it only for
   * the load and the channel it was kept for; see boostNow.
   */
  boost: null,
  /*
   * The last real unit read (realUnit), for the pedals on screen while the
   * computer says no unit is there: the chain still up is that unit's, and
   * an AM4 amp's pedal stays its boost (lib/am4-boost pedalUnit).
   */
  lastUnit: null,
  /*
   * Which preset the blocks on screen were read for, and whether a read of
   * the chain is on its way — a wait before one included.
   *
   * The name of a preset picked here goes up on the tap, and its chain a
   * moment later, on purpose (see readPresetSoon). In between, the stage
   * tiles were the last song's and live: a tap switched whatever the new
   * preset has under the same number. These say so, so the screens can draw
   * grey cards instead and the writes below refuse. See lib/chain-view.
   */
  chainFor: null,
  chainBusy: false,
  /*
   * The preset whose chain is on screen from memory rather than from a read:
   * the chain it had the last time it was loaded, put up on the tap (see
   * knownChain). The read after the switch confirms it or replaces it, and
   * until then it is this preset's chain — drawn, and live. null otherwise.
   */
  chainKnown: null,
  /*
   * The preset whose chain on screen is only its outline: the pedals the
   * small status read listed, drawn before the chain read has landed (see
   * drawOutline). Always also chainKnown — it is this preset's, up before its
   * read — and gone with it: whatever puts chainKnown to anything else takes
   * this with it (see set). A tap on one switches it on or off; a channel,
   * a knob or a move waits for the read.
   */
  chainOutline: null,
  error: null,
  /* Whether `error` is a complaint about the link, and so is withdrawn
     when the link comes back. See faultFrom. */
  errorLink: false,
  /* A tap that was dropped ("Not sent — not connected"): its words, said
     briefly under NOT CONNECTED, and never in `error`, so the card about the
     link stays where it is. See faultFrom. `droppedLate` is one dropped with
     the link up, which the link coming back does not take down. */
  dropped: null,
  droppedLate: false,
  droppedAt: 0,
  /* When `error` was raised, so the Play screen can let it go after a while
     (lib/fault-rule faultLeft) without clearing it. */
  faultAt: 0,
  /*
   * Whether what answered is the simulation rather than a rig.
   *
   * Held because the SLUG cannot tell them apart: the demo's FM3 and a real
   * FM3 both answer 'fm3', so leaving the demo with an FM3 plugged in looked
   * to this store like the same unit it already had — and the 512 preset
   * names read off the simulation stayed on screen over the real one's slots.
   */
  simulated: false,
  /*
   * Which load of the edit buffer this is — moved every time the preset is
   * loaded again, the same slot included.
   *
   * The block editor re-reads when its block, channel or scene changes. The
   * same slot chosen again changes none of those and puts every value back,
   * and a different preset with its amp in the same place on the same
   * channel and scene changes none of them either: the knobs went on showing
   * the preset that was. The browser's editor had exactly this after a
   * Revert. See Edit.js, which keys the panel on it.
   */
  bufferRev: 0
}

let state = initial
const subscribers = new Set()

const emit = () => {
  for (const fn of subscribers) fn()
}

export function set(patch) {
  /*
   * A preset change drops a rename that was never saved — on the unit, which
   * throws its edit buffer away, so here too. Caught at the one place every
   * change of preset passes through, whichever route it came by.
   */
  if (patch.preset && state.unsaved && patch.preset.number !== state.unsaved.number) {
    patch = { ...patch, unsaved: null }
    discardUnsaved(state.unsaved)
  }
  /* An outline is a chain up before its read, and goes when that one does. */
  if ('chainKnown' in patch && !('chainOutline' in patch) && patch.chainKnown !== state.chainOutline) {
    patch = { ...patch, chainOutline: null }
  }
  /* Stamped where every fault passes. The same words raised again are news
     again, and get their full time on screen. */
  if (patch.error) patch = { ...patch, faultAt: Date.now() }
  /*
   * AND WRITTEN INTO THE LOG, where every fault passes, as the browser does
   * (src/App.jsx, its `error` effect). Nothing on the phone wrote an 'error'
   * line, so a report's "Last error" (shared/report-rules lastErrorFrom, in
   * lib/reports context) was nearly always empty, and the log a Bluetooth
   * report carries said what was asked but not what the screen then said.
   * The words alone, as the screen shows them: a fault is the app's own
   * sentence, never a preset's contents. Not the card about the link put
   * back over a dropped tap (keptOver): that is the fault already written,
   * and a few dropped taps on a weak link wrote it again each time, as if it
   * had happened again.
   */
  const kept = patch.kept === true
  if ('kept' in patch) patch = (({ kept: _, ...rest }) => rest)(patch)
  if (patch.error && !kept) logDebug('error', patch.error)
  /* And a dropped tap where it is said, so the same words again are said again. */
  if (patch.dropped) patch = { ...patch, droppedAt: Date.now() }
  state = { ...state, ...patch }
  emit()
}

export const getState = () => state

/** 'ready', 'updating', 'loading' or 'failed' for the chain on screen; see lib/chain-view. */
export const chainViewOf = (s) =>
  chainView({ want: s.preset?.number, chainFor: s.chainFor, busy: s.chainBusy, known: s.chainKnown, outline: s.chainOutline })
/*
 * Back to nothing: on sign-out, and on the way into or out of the demo.
 *
 * The store is not all there is to put back. A preset read still waiting to
 * go, a status read owed, this phone's own writes waiting for their echo —
 * each of those belongs to the rig that was, and left running it lands on
 * the one that is: a read of the simulation, or a chain marked current that
 * this store has never read. `presetLoads` is left alone on purpose; each
 * load in the air takes itself off it when it finishes, and zeroing it here
 * would leave it at -1 for good.
 */
export function reset() {
  /* The AM4's own tuner is no longer kept up for a tuner that is going (see keepUnitTuner). */
  stopTunerKeep()
  clearTimeout(settleTimer)
  settleTimer = null
  for (const done of settleWaiting.splice(0)) done()
  settleAlso.preset = false
  settleAlso.scene = false
  settleAlso.names = false
  settleAlso.reloaded = false
  bufferOwed = false
  sceneMissed = false
  /* A load, a follow or a settled read still in the air stops at its next check. */
  presetRun += 1
  chainRead = null
  lastRead = null
  earlyNames = null
  knownChains.clear()
  aheadChains.clear()
  ahead.stop()
  clearTimeout(staleTimer)
  staleTimer = null
  staleAgain = null
  clearTimeout(gridTimer)
  gridTimer = null
  clearTimeout(sceneRetryTimer)
  sceneRetryTimer = null
  chainAgainOver()
  statusIds = new Set()
  gridSwitched = false
  sceneFollowing = null
  sceneAgain = false
  followGen += 1
  chainWork = 0
  chainEra += 1
  judging = null
  staleOwn = false
  chainForBefore = null
  following = null
  namesRead = null
  /* A VP4's place this phone put it on belongs to the rig that was: see vp4NameFor. */
  vp4Owed = null
  vp4Selecting.clear()
  vp4Era += 1
  /* The presets on their way belong to the rig that was: see presetPresses. */
  presetPresses = []
  echoes.clear()
  /* The unit that was, for startClean: the next one read is a first one. */
  realUnit = null
  unitEra += 1
  unitSettled = true
  boostEra += 1
  set(initial)
}

/*
 * A CLEAN START FOR ANOTHER UNIT.
 *
 * Two computers on one account, an FM3 on one and an AM4 on the other. Read
 * first off the FM3's computer, and then off the AM4's, the phone kept what
 * the FM3 had said: its scene names for slot 53 ("FREAK ON A LEASH") on the
 * AM4's preset 53, because a row of tiles that has names is never asked
 * again; a quarter of a minute of blank pedals, held for a copy of the
 * preset only an FM3's computer keeps; and the FM3's tempo on Tap.
 *
 * So when the computer driven changes (link.js, after the roll call or a tap
 * under Which unit), or the unit read is another than the last real one
 * (readAll), what was read off the other goes: the scene names, the chain
 * and its stale-copy wait, the tempo, and every read of names still on its
 * way (unitEra, which a late answer is held to). The read that follows is
 * the one that fills it all in again. Only then: the first unit read after
 * launch is not another one (unitMoved), so an ordinary connect never comes
 * here, and a rig with one computer only when its unit is swapped for
 * another. Never from one demo unit to the next, which no computer is
 * behind: the demo keeps the last one's pedals up until the next is read,
 * as it always did.
 *
 * AND NOTHING IS FILED UNTIL THE NEW UNIT HAS SAID WHAT IT IS. Between the
 * clean start and the next read's detect, the rig still holds the slug the
 * other computer gave it, so an answer from the new one would pass for the
 * old unit's and be kept under its slot: a names read made in the second and
 * a half a pick under Which unit takes to prove was asked of the new
 * computer and filed under the unit being left. Until readAll's detect is in
 * (unitSettled), no scene names, scene, tempo or stale-copy verdict is taken
 * from any read; readAll's own, which asked after the clean start, is the
 * first that is.
 */
let unitEra = 0
/* The last real unit read (never the starting 'device'), for unitMoved. */
let realUnit = null
/* Whether the unit has been read since the last clean start or change of computer: see startClean. */
let unitSettled = true
/* When it last said what it is, off the computer driven (readAll): see unitReadSince. */
let unitReadAt = 0
/* Reads of the whole unit under way (refreshAll): see watchUnit. */
let readingAll = 0
/* When Which unit moved to another computer whose clean start has not come yet (computerChanged): see watchUnit. */
let changedAt = 0

/*
 * Whether the unit has said what it is since `t`, off the computer driven,
 * and nothing has changed since. link.js reads it again after a roll call
 * that picked one of two only when it has not: its detect lost or refused,
 * nothing else would ask again, and Play would wait for good.
 */
export const unitReadSince = (t) => unitSettled && unitReadAt >= t

/*
 * ANOTHER COMPUTER IS DRIVEN FROM NOW (link.js chooseHost, told by relay.js
 * before any read is asked of it): what is on its way from the one left is
 * dropped (unitEra), and nothing is filed until the unit is read again
 * (unitSettled). What is on screen stays up until the proof is in and
 * startClean takes it down, as before.
 */
export function computerChanged() {
  unitEra += 1
  /* No level read off the computer left opens a write to this one (lib/device am4LevelShut). */
  device.forgetAm4Levels()
  unitSettled = false
  lastAt = null
  changedAt = Date.now()
  /* An AM4 amp's boost read off the computer left is not this one's, and is not shown over the new one's pedal (tapBoost waits for the new unit to say what it is). */
  boostEra += 1
  set({ boost: null })
  clearTimeout(staleTimer)
  staleTimer = null
  staleAgain = null
  staleOwn = false
  syncChainBusy()
}

/*
 * `header`: what the bar and the card at the top say goes too, the unit's
 * name, whether it is there, the fault and the preset, for a screen built
 * out of several computers' answers (link.js, relay.js subscribeMixed): Play
 * says Looking… until the computer driven has been read, rather than one
 * computer's unit over another's card.
 *
 * `unit`: the unit's name and whether it is there, and nothing else, for
 * Which unit's switch (link.js chooseHost). The top bar names the computer
 * since 24 October 2026, and the unit left of the last one read beside the
 * new computer's name says "Live ● FM3 / on raspberry pi 3" about an FM3
 * that is on the Mac. Play keeps what it can do meanwhile (capabilities), so
 * the switch does not take Play down to the waiting screen: the bar says
 * Looking until the new unit answers (rig readAll, or the watch's own read
 * if that one never does).
 */
export function startClean({ header = false, unit = false } = {}) {
  unitEra += 1
  device.forgetAm4Levels()
  unitSettled = false
  lastAt = null
  changedAt = 0
  clearTimeout(staleTimer)
  staleTimer = null
  staleAgain = null
  staleOwn = false
  judging = null
  chainRead = null
  lastRead = null
  chainForBefore = null
  knownChains.clear()
  aheadChains.clear()
  ahead.stop()
  namesRead = null
  following = null
  earlyNames = null
  tempoSetAt = 0
  taps = []
  unitBpm = null
  boostEra += 1
  chainAgainOver()
  set({
    sceneNames: [],
    chain: 'idle',
    chainFor: null,
    chainKnown: null,
    bpm: null,
    boost: null,
    /*
     * And the rest of the other unit with the header: its pedals and what it
     * says it can do (the slot count, the scene tiles). Left up, Play said
     * Looking… over the MacBook FM3's chain, lit as it was, eight scene
     * tiles and "OF 512" while the AM4 was being read, where the browser
     * shows nothing of it. Play then shows what it shows before a first read.
     */
    ...(header
      ? { deviceName: '', unit: 'unknown', error: null, errorLink: false, preset: null, sceneIndex: 0, blocks: [], allBlocks: [], capabilities: null }
      : unit
        ? { deviceName: '', unit: 'unknown' }
        : {})
  })
  syncChainBusy()
}

/* Whether this read is of another unit than the last real one (unitMoved), and that one remembered. */
function anotherUnit(slug) {
  const moved = unitMoved(realUnit, slug)
  if (slug !== DEFAULT_SLUG) realUnit = slug
  return moved
}

/* Whether names read for `slug` in `era` are still the unit's on screen, and that unit has been read since the last clean start: see startClean. */
const sameUnit = (slug, era) => unitSettled && state.deviceSlug === slug && unitEra === era

/**
 * Put the last failure away.
 *
 * Nothing else clears an error until the next thing goes wrong or the next
 * write succeeds, and on a rig that is working again neither may happen for a
 * song — so the red bar stays above the preset being played, about a read that
 * has since been answered. The ✕ on it comes here.
 */
export const clearError = () => set({ error: null, errorLink: false })
/* Words for the fault card from a screen (a VP4's Previous with no setlist, lib/vp4-safety): said the way any refusal is. */
export const sayFault = (words) => set(faultFrom(new Error(words)))

/*
 * "Says I'm not connected to the computer, but it also says I'm connected."
 *
 * Both were drawn from the truth at the time and only one of them had been
 * kept up to date. At launch the relay is not joined yet, the first read
 * throws "Not connected to your computer.", and that sentence goes on the
 * screen — correctly. A second later the channel joins, the bar turns green,
 * the chain arrives, and the note is still sitting under it saying the
 * opposite, with a "what to try" button under THAT, because nothing ever told
 * it the thing it describes had stopped being true.
 *
 * The rule itself is in lib/fault-rule, where node can call it.
 */

/** The link is back, so a complaint about it having gone is over. */
export function clearLinkFault(link = 'connected') {
  if (!withdrawsFault(state, link)) return afterLinkNews(link)
  set({ error: null, errorLink: false })
  afterLinkNews(link)
}

/* What else the link's news settles: a dropped tap's "not connected", and a tap that may have landed. */
function afterLinkNews(link) {
  if (withdrawsDropped(state, link)) set({ dropped: null, droppedLate: false })
  readBackUnsure(link)
}

/*
 * A TAP THAT WENT AND LOST ITS ANSWER MAY HAVE LANDED.
 *
 * Sent, and then the connection dropped before the computer said so: the
 * tile went back to where it was, and the note says the connection dropped
 * before the computer answered — but the unit may well be on the new scene,
 * and what it announced in the gap was lost with the link. So once the link
 * is back the scene and its pedals are read once, and the tiles show what
 * the unit is really on. Not while a preset is loading: that read is coming
 * anyway, and is the one that counts.
 */
let unsure = false
function readBackUnsure(link) {
  if (!unsure || link !== 'connected') return
  unsure = false
  if (presetBusy()) return
  logDebug('write', 'reading the scene again: a tap went just before the link dropped')
  refreshScene()
    .then(() => (presetBusy() || otherPresetsChain() ? null : refreshSceneState()))
    .catch(() => {})
}

/*
 * NOTHING IS SENT, OR SHOWN AS SENT, WHILE THE LINK IS KNOWN TO BE DOWN.
 *
 * "When the link drops, Play says so right away. The tiles go dim under NOT
 * CONNECTED, and a scene tap that can't get through is dropped." Every write
 * the player presses asks this first, before anything goes on screen, so a
 * tile never lights for a tap that cannot leave; the note says why, briefly,
 * and the tile stays on what the unit is really on. Never in the demo, which
 * has no link to lose.
 */
function refusedNow(what) {
  if (isDemo() || !linkIsDown()) return false
  logDebug('write', what, 'not sent — not connected')
  /* Into its own field (faultFrom): the card about the link, if one is up, stays up. */
  set(faultFrom(notSentError()))
  return true
}

/*
 * THE CARD ABOUT THE LINK, KEPT THROUGH A TAP THAT WAS DROPPED.
 *
 * A press clears the card at the top, so an old fault does not sit over a
 * new action; if the tap lands, that is right. But a tap dropped at its
 * deadline proves nothing about the link that the card was saying — and the
 * card can be the only thing on screen saying the tap before it may have
 * reached the unit ("The connection dropped before your computer
 * answered."). So it is taken before the press, and put back when the press
 * was dropped. Only a card about the link: anything else was answered by the
 * press, and goes as it always went.
 */
const linkCard = () => (state.error && state.errorLink ? { error: state.error, errorLink: true } : null)
/* Marked `kept`, so set() does not write it into the log again: it is the fault already written, put back, not a new one. */
const keptOver = (err, card) => (err?.notSent && card ? { ...card, kept: true } : null)

/*
 * A SETLIST SONG'S SCENE AND TEMPO, AND WHETHER THEY WOULD NOW LAND LATE.
 *
 * Stage.step takes `awayNow()` as Next is pressed and asks `songLate` once
 * the preset has loaded: true when the link was away for longer than a
 * tap's deadline in between (relay-rules songWouldLandLate), so the preset's
 * reads were held and the song's scene would go out seconds after Next,
 * mid-verse. Then they are not sent, and that is said like any dropped tap,
 * briefly and in its own field. Nothing to put back: nothing of them went on
 * screen, and the tiles show the scene the preset loaded on, which is where
 * the unit is. A link that stayed up is never late, however long the reads.
 */
export const awayNow = () => linkAwayMs(Date.now())

export function songLate(song, awayAtNext) {
  if (!songWouldLandLate(linkAwayMs(Date.now()) - awayAtNext)) return false
  const words = songNotSent({ scene: Number.isInteger(song?.scene), tempo: Number.isFinite(song?.bpm) })
  logDebug('write', 'song setup', 'not sent — the link was away while its preset loaded')
  set(faultFrom(notSentError({ late: true, words })))
  return true
}

/*
 * A COMMAND FROM OUTSIDE THE SCREEN THAT COULD NOT GO IN TIME: Siri, or a
 * fractalremote:// link (lib/siri), held past its tap's deadline while the
 * app started, or while the link came back after a sleep. Said on Play the
 * way a dropped tap is, briefly and in its own field, and nothing is sent.
 * `late` false for one that could not reach the rig at all.
 */
export function notSentNow(what, { late = true } = {}) {
  logDebug('write', what, late ? 'not sent — it would have landed late' : 'not sent — not connected')
  set(faultFrom(notSentError({ late })))
}

/* A failure that may have reached the unit, for readBackUnsure. */
const mayHaveLanded = (err) => Boolean(err?.aboutLink) && !err?.notSent

function subscribe(fn) {
  subscribers.add(fn)
  return () => subscribers.delete(fn)
}

/* The same, outside React: lib/gearShare.js hears the unit answer (or not) through it. */
export const subscribeRig = subscribe

/**
 * A view over one fact.
 *
 * The selector must be defined outside a component or the store is re-read on
 * every notify — useSyncExternalStore compares the selected value by identity,
 * and a selector rebuilt each render defeats that.
 */
export function useRig(select) {
  return useSyncExternalStore(
    subscribe,
    () => select(state),
    () => select(state)
  )
}

/* ---------------------------------------------------------------- */
/* Events                                                            */
/* ---------------------------------------------------------------- */

/**
 * Our own writes come back as events. Ignore the echo, follow everything else.
 *
 * Without this a write is applied twice — once optimistically, once when the
 * unit reports it — which is invisible for a scene index and very visible for
 * anything that toggles: the button flickers back and forth as the echo lands.
 */
const ECHO_MS = 1200
const recent = new Map()

export const expect = (field, value) => recent.set(field, { value, at: Date.now() })

function isEcho(field, value) {
  const seen = recent.get(field)
  if (!seen) return false
  if (Date.now() - seen.at > ECHO_MS) {
    recent.delete(field)
    return false
  }
  if (!Object.is(seen.value, value)) return false
  // One echo per write. A second event carrying the same value is the unit
  // saying it again, and the screen should follow it.
  recent.delete(field)
  return true
}

/*
 * A document in the computer's store changed, as the computer announces it.
 *
 * The computer tells every screen the moment something is written to its
 * store, and until now the phone threw that away. A save asked for from here
 * waits on exactly such a write — the computer's answer — so the answer is
 * heard as it lands instead of on the next three-second look. Matched on the
 * document's name, never on who wrote it: both ends write as the same app.
 */
const configWatchers = new Set()
export function onConfigDoc(fn) {
  configWatchers.add(fn)
  return () => configWatchers.delete(fn)
}

/*
 * A KNOB MOVED ON THE UNIT, as the computer app or the Bluetooth wire says
 * it: the computer's {type: 'param', effectId, paramId, norm} for every knob
 * it sees move (ForgeFX relays them: FM9 and Axe-Fx III reports, its FM3
 * watch, and every write it makes, this device's included), and the wire's
 * {type: 'blockReport', eid} for the unit's own block report
 * (bleWire heardReport). The phone threw the first away. It is told to an
 * open block panel whose knobs follow the unit (lib/liveKnobsHere, his
 * account until lib/features LIVE_KNOBS_FOR_EVERYONE), which reads the block
 * again, and to nothing else: with no panel listening, it goes nowhere, as
 * it always went.
 */
const knobWatchers = new Set()
export function onKnobNews(fn) {
  knobWatchers.add(fn)
  return () => knobWatchers.delete(fn)
}

/**
 * Everything the unit says while nobody asked.
 *
 * A footswitch press, the front panel, another app — all of it arrives here,
 * and all of it is worth following. This is what makes the phone a view of the
 * unit rather than a record of what the phone last did to it.
 */
/*
 * A TUNER READING'S CENTS ARE A WHOLE NUMBER BEFORE ANYTHING DRAWS THEM.
 *
 * "A#2 -9.249712944030762 cents" (Justin's tuner, 25 November 2026): through a
 * computer an AM4's reading came with the unit's own float for its cents,
 * where every other unit's is whole, and the tuner drew it as it came. The
 * computer app rounds it now; this is for one that does not yet, and for
 * anything else that ever hands a reading on unrounded. A reading with no
 * cents (no note sounding: null) is left exactly as it is. Pure:
 * test/tuner-hosts.mjs runs it.
 */
export function wholeCents(reading) {
  const cents = reading?.cents
  if (typeof cents !== 'number' || !Number.isFinite(cents)) return reading
  const whole = Math.round(cents)
  return Object.is(whole, cents) ? reading : { ...reading, cents: whole === 0 ? 0 : whole }
}

/*
 * AND A READING ONLY AN AM4 SENDS IS NOT USED WHILE ANOTHER UNIT IS DRIVEN.
 *
 * For a computer app too old to say whose its events are (lib/relay, the
 * 'evt' handler): two computers on one account, both tuners going, and
 * nothing in a reading to say which it came from. One thing does tell, one
 * way round. Only the AM4's driver ever sent cents that are not whole
 * (ForgeFX drivers/am4.ts readTuner, the unit's own float); every other
 * unit's come from one sum that rounds them (registryCore freqToNote). So a
 * reading with part of a cent, while the unit driven is known and is not an
 * AM4, is another computer's AM4, and is dropped.
 *
 * NOT THE OTHER WAY ROUND: with an AM4 driven, a whole number of cents may be
 * its own (a float can land on one), so nothing is dropped there, and those
 * two tuners stay mixed until the other computer's app is updated. Never
 * while the unit has not said what it is. Over Bluetooth and in the demo
 * every reading is whole, so this drops nothing there. Pure:
 * test/tuner-hosts.mjs runs it.
 */
export function anotherUnitsTuner(reading, { slug, settled } = {}) {
  const cents = reading?.cents
  if (typeof cents !== 'number' || !Number.isFinite(cents) || Number.isInteger(cents)) return false
  return settled === true && !!slug && slug !== DEFAULT_SLUG && !isAm4(slug) && slug !== 'vp4am4'
}
/* Said once for each time the tuner is opened. */
let otherTunerSaid = false

export function handleEvent(event) {
  if (!event) return

  /* The unit's own tempo beat, heard over Bluetooth or the cable: for whoever is keeping this device's beat (lib/beatBus, lib/unitBeat), and nothing else here. */
  if (event.type === 'beat') {
    unitBeatHeard(event.at)
    return
  }

  if (event.type === 'param' || event.type === 'blockReport') {
    for (const fn of [...knobWatchers]) {
      try {
        fn(event)
      } catch {
        // One panel's listener cannot stop the others hearing it.
      }
    }
    return
  }

  /*
   * THE BLUETOOTH WIRE'S OWN WORD THAT THE UNIT HAS GONE QUIET, AND THAT IT
   * ANSWERS AGAIN (bleWire missedPoll, heardAgain; 12 December 2026). Three
   * of the wire's watch questions in a row went unanswered, on a connection
   * the unit had answered on. The timed check below would say the same after
   * its own two misses, up to a minute later, and until then every screen
   * went on saying the unit was answering (a customer's FM9, report
   * 7031138a). So the word is 'silent' now, on the wire's three. Only from
   * 'present': a word already 'silent' or 'missing' is the check's own, and
   * one still 'unknown' is a new connection being asked.
   *
   * AND THE UNIT IS LEFT IN PEACE AS BEFORE. The wire sends nothing for
   * `ms` from here, since a unit switched off and on must not have MIDI at
   * its jack while it starts (bleWire QUIET_MS), and the timed check's own
   * question is not the wire's to hold. It used to fall once in that time,
   * wherever the half-minute put it. It is asked once still: ten seconds
   * on (watchHand.soon), so a unit that was only slow is back then, or by
   * the timed check that was already out when the wire spoke; and if that
   * goes unanswered, not again until the wire's time is up (quietHold,
   * nextWatch). Once, whatever the check's own count had reached: the
   * wire's three are the evidence, so the count starts again and that one
   * check is never the second miss that asks a second time (refreshPreset).
   * A unit that says anything meanwhile ('answers') is checked there and
   * then, and that check's answer is what reads it again. THE HOLD IS THIS
   * WATCH'S ONLY: one started afresh (the screen back, a new connection,
   * another link) asks at a silent unit's own pace (watchUnit), since the
   * wire that asked for the quiet may be gone and nothing else would ask;
   * and it is never longer than the wire said, whatever the device's clock
   * does meanwhile (quietFor).
   */
  if (event.type === 'quiet') {
    if (state.unit === 'present') {
      logDebug('unit', 'the unit stopped answering the adapter', event.since === 0 ? 'three questions in a row, and nothing at all came in meanwhile' : 'three questions in a row; what came in meanwhile was no answer')
      quietFor = Number(event.ms) > 0 ? Number(event.ms) : 0
      quietHold = Date.now() + quietFor
      set({ unit: 'silent' })
      watchHand?.soon()
    }
    return
  }
  if (event.type === 'answers') {
    quietHold = 0
    if (state.unit === 'silent') watchHand?.now()
    return
  }

  if (event.type === 'config' && typeof event.id === 'string') {
    for (const fn of [...configWatchers]) {
      try {
        fn(event.id, event.data)
      } catch {
        // One screen's listener cannot stop the others hearing it.
      }
    }
    return
  }

  if (event.type === 'scene' && typeof event.index === 'number') {
    if (!isEcho('sceneIndex', event.index)) set({ sceneIndex: event.index })
  }

  /* A tempo outside what the unit takes, 0 among them, is the unit not answering: the last figure stays (heardTempo). */
  if (event.type === 'tempo' && typeof event.bpm === 'number' && heardTempo(event.bpm, unitTempos())) {
    if (!isEcho('bpm', event.bpm)) set({ bpm: event.bpm })
  }

  /*
   * Gated on the tuner actually being open. ForgeFX starts its poll for any
   * client, so an ungated store would re-render every screen holding a reading
   * several times a second with no tuner in sight.
   */
  if ((event.type === 'tuner' || event.note !== undefined) && state.tunerOn) {
    if (anotherUnitsTuner(event, { slug: state.deviceSlug, settled: unitSettled })) {
      if (!otherTunerSaid) {
        otherTunerSaid = true
        logDebug('tuner', `a tuner reading with part of a cent (${event.note ?? '?'}${event.octave ?? ''} ${event.cents}), which only an AM4 through an older computer app sends, while the unit driven is ${state.deviceName || state.deviceSlug}: another computer's, not used`)
      }
    } else {
      /* Whole cents, whoever sent them (wholeCents, above). */
      set({ tuning: wholeCents(event) })
    }
  }

  /*
   * WHAT AN ANNOUNCEMENT IS ALLOWED TO COST THE UNIT.
   *
   * "The Fractals are set up to have gapless switching of scenes and effects
   * ... the sound should never cut out." And from a tester: "the preset
   * changes almost immediately on the unit, but after that there is drop in
   * sound, until the android app loads the new page."
   *
   * The switch was never the problem; what followed it was. Every scene and
   * every announcement used to ask for the chain, and the chain is the whole
   * preset dumped down the port, about 24KB, landing on a unit that is still
   * in the middle of the switch. So:
   *
   *   - this phone's own scene, bypass and preset writes come back as
   *     announcements, and those are consumed here (see owe). The write that
   *     caused them makes whatever small read it needs itself.
   *   - a scene from the front panel or a foot controller is the small status
   *     read, and a one-line "which preset is this" to catch a preset change
   *     that came with it. No dump.
   *   - a preset changed somewhere else gets ONE chain read, after the unit
   *     has had a moment to finish loading it.
   *   - a "changed the chain" from another client is asked about first with
   *     the small status read. The computer says exactly that about an
   *     effect switched on at the Mac, and reading the chain over it was the
   *     same dump as reading it over this phone's own tap. A block added,
   *     moved, removed or swapped really did change the chain, and still
   *     reads it — once, after the moment the unit needs.
   */
  const kind = announcementKind(event)
  if (!kind) return
  /* Preset news folded into a chain write's one read below still ends a boost tapped, as followPresetNews does. */
  if (chainWrites && kind === 'preset') boostHeld = null
  if (ownEcho(kind, kind === 'scene' ? event.index : undefined)) return
  if (chainWrites) {
    chainAsked = true
    return
  }
  if (kind === 'scene') followScene()
  else if (kind === 'preset') followPresetNews()
  else followGridNews()
}

/*
 * THIS PHONE'S OWN WRITES, WAITING FOR THEIR ANNOUNCEMENT.
 *
 * Each scene, bypass and preset write owes one announcement, noted just
 * before it is sent, and the first matching one pays it off. The ledger and
 * its timings are shared with the browser (shared/own-echo.mjs), because the
 * Mac window re-reading the chain after a phone tap is the same dump on the
 * same unit.
 */
const echoes = createOwnEchoes({ now: () => Date.now() })
const owe = (kind, value) => echoes.owe(kind, value)
const restamp = (token) => echoes.restamp(token)
const disown = (token) => echoes.disown(token)
const ownEcho = (kind, value) => echoes.take(kind, value)

/*
 * A SCENE THIS PHONE DID NOT ASK FOR — a footswitch, the front panel, another
 * app. Which blocks are on is the small status read. And it is the only sign
 * the phone gets of a preset changed on the unit itself, because a preset
 * that opens on a different scene is announced as nothing but that scene; so
 * a one-line "which preset is this" goes with it.
 *
 * One at a time: a run of footswitch presses is one read in the air and one
 * more after it, the way refreshBlocks does it.
 */
let sceneFollowing = null
let sceneAgain = false
async function followScene() {
  if (sceneFollowing) {
    sceneAgain = true
    return sceneFollowing
  }
  sceneFollowing = (async () => {
    /* A preset still being read has its chain read coming, which carries
       all of this; the scene number is already on screen from the event.
       Unless that read is already under way, and has read the chain: then
       the scene is owed its status read when it is done. */
    if (presetBusy()) {
      if (settleReads) sceneMissed = true
      return
    }
    const run = presetRun
    /* The tiles are another preset's, because the read after the last preset
       change failed: laying this scene's states over them would light the
       wrong song's blocks, and a tap would switch whatever shares an id. */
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

/*
 * ANOTHER CLIENT CHANGED THE PRESET, or an AM4 marked its own as edited. The
 * name is asked for now, which is small; the chain once, a moment later.
 */
async function followPresetNews() {
  /* The buffer may have changed without this phone: a boost tapped is not believed over it (boostHeld). */
  boostHeld = null
  const run = presetRun
  if (presetLoads) return
  if (await askUnitsPreset(run, { hostForgot: true })) return
  if (run !== presetRun || presetLoads) return
  /*
   * Asked this soon the unit may still name the preset it is leaving, so
   * the settled read asks again.
   *
   * The same preset number is not a preset change, and its scene names are
   * not read again. On an AM4 this announcement is the unit's own edit watch
   * — a knob turned at the front panel, a channel, a save, a rename — fired
   * again and again while a knob moves; the names there come out of a dump
   * of the STORED slot, which is one more dump each time, and the old names
   * over a rename that has not been saved.
   *
   * On a unit whose computer keeps a copy of the preset (a gen-3) this news
   * only ever comes from a select, so the same number is the buffer loaded
   * again — a Revert from the other device — and an open editor has to be
   * told. The AM4's is its edit watch, left alone.
   */
  readPresetSoon(PRESET_SETTLE_MS, { preset: true, names: false, reloaded: hostKeepsCopy() === true })
}

/*
 * ANOTHER CLIENT CHANGED THE CHAIN — or says it did. The computer announces an
 * effect switched on at the Mac exactly as it announces a block moved, so the
 * small status read goes first and says which. A switch is laid over the
 * tiles and costs nothing more. Anything else is one chain read, after the
 * moment the unit needs, however many announcements arrive in it. See
 * classifyGridNews.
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
    try {
      states = await device.sceneState()
    } catch {
      states = null
    }
    if (presetBusy()) return
    const news = classifyGridNews(state.allBlocks, states, statusIds, idOf)
    /* Known from here on, so a block the status read lists and the chain
       never draws is not taken for a new one at every announcement. */
    if (Array.isArray(states) && states.length) statusIds = new Set(states.map((x) => x.effectId))
    if (news === 'switch') {
      layStates(states)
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
function chainSoon(read = () => refreshBlocks({ quiet: true })) {
  clearTimeout(gridTimer)
  gridTimer = setTimeout(() => {
    gridTimer = null
    syncChainBusy()
    if (presetBusy()) return
    if (chainWrites) {
      chainAsked = true
      return
    }
    read()
  }, PRESET_SETTLE_MS)
  syncChainBusy()
}

/*
 * WHETHER THE CHAIN IS ON ITS WAY: a read in the air, or a wait before one —
 * a preset change settling, another client's change given its moment, the
 * computer's copy of another preset waited out, or the whole rig being read.
 * Put in the store whenever one of those moves, so the screens can say so.
 * It counts reads; it never makes one.
 */
let chainWork = 0
/* Moved by reset(), so work from before it cannot take one off after it. */
let chainEra = 0
function chainWorking() {
  chainWork += 1
  syncChainBusy()
  const era = chainEra
  return () => {
    if (era !== chainEra) return
    chainWork = Math.max(0, chainWork - 1)
    syncChainBusy()
  }
}
function syncChainBusy() {
  const busy = presetBusy() || (staleTimer !== null && !staleOwn) || gridTimer !== null || !!blocksInFlight || chainWork > 0 || judging !== null || (chainAgainTimer !== null && chainMisses === 1)
  if (state.chainBusy !== busy) set({ chainBusy: busy })
}

/**
 * Try again, on a preset whose chain never arrived: the read a preset change
 * makes, with the scene names out of the same copy, asked for by somebody.
 */
export async function retryChain() {
  /* Somebody asked for it read again: a boost tapped is not believed over the read (boostHeld). */
  boostHeld = null
  const done = chainWorking()
  try {
    /* The unit not read since the computer driven changed (that read lost): read whole, the chain with it (see watchUnit). */
    if (!unitSettled) {
      await refreshAll()
      return unitSettled
    }
    return await readChainAndNames()
  } catch {
    return false
  } finally {
    done()
  }
}

/*
 * Whether the chain on screen was read for another preset than the one on
 * screen: the read after a preset change failed, and the last song's blocks
 * are still up. Not while a preset change is being read (its read is coming)
 * or while the computer's copy is being waited out (see copyWasStale).
 */
const otherPresetsChain = () => !presetBusy() && staleTimer === null && !!chainRead && chainRead.key !== chainKey()

/** GET /preset, and what to do when the answer is not the preset on screen. True when it moved. */
async function askUnitsPreset(run, how) {
  let fresh = null
  try {
    fresh = await device.currentPreset()
  } catch {
    return false
  }
  return presetMovedAtUnit(fresh, run, how)
}

/*
 * WHILE THIS PHONE IS WRITING THE CHAIN, ITS OWN WRITES ARE NOT NEWS.
 *
 * A move is six cell writes, and the unit announces every one; each
 * announcement asked for the chain, and each of those is a preset dump down
 * the same serial port the writes are waiting on. A log showed the read after
 * a move taking thirty seconds, the phone locking its screen while it waited,
 * and the pending write coming back as "your computer didn't answer" — so
 * the move was rolled back: "it just put it right back where it was."
 *
 * So the screen doing the writing says when it starts and when it is done,
 * announcements in between are noted rather than acted on, and the chain is
 * read once at the end — by the writer, which drops the computer's copy first.
 */
let chainWrites = 0
let chainAsked = false
export function beginChainWrite() {
  /* Every add, move and remove comes through here, which is why the mark
     goes here rather than on each of them. */
  noteEdited()
  chainChanged()
  chainWrites += 1
  countUse('chain-change')
}

/**
 * WHICH PRESET THE UNIT IS ON, AGAINST THE ONE A PLAN WAS MADE FOR: 'same',
 * 'moved', or 'unknown' when it would not say.
 *
 * A plan of many writes (Quick build) asks this before every step. Nothing
 * else can be gone by. The preset on the screen is held still while a
 * chain write is going (its news is noted, not followed, above). And the
 * news itself does not always come: through a computer a preset changed
 * at the unit is announced as a scene, or as nothing at all when the new
 * preset opens on the same scene; over Bluetooth a gen-3 unit says nothing
 * of its own footswitch, and the clock that asks is held off while the
 * line is busy, which a build keeps it. So the unit is asked, each time:
 * one small read. A unit mid-switch names slot -1, which is 'unknown'.
 */
export async function unitOnPreset(n) {
  let fresh = null
  try {
    fresh = await device.currentPreset()
  } catch {
    return 'unknown'
  }
  const number = fresh?.number
  if (!Number.isInteger(number) || number < 0) return 'unknown'
  return number === n ? 'same' : 'moved'
}

/** The preset news a chain write noted and did not follow, followed now: what the writer calls once it has found the unit on another preset, or could not find out. */
export function followPresetAfterChainWrite() {
  return followPresetNews()
}
export function endChainWrite({ refresh = true } = {}) {
  if (!chainWrites) return
  chainWrites -= 1
  if (chainWrites) return
  const asked = chainAsked
  chainAsked = false
  if (asked && refresh) refreshBlocks({ quiet: true })
  readOnceCopyRunsOut()
}

/*
 * ONE MORE READ ONCE THE COMPUTER'S COPY HAS RUN OUT, after the chain was
 * changed or saved.
 *
 * "After adding the looper … it takes you back to the gig screen but doesn't
 * register the looper, but then if I hit previous or next and go back, then it
 * shows the looper." The computer keeps a fifteen-second copy of the chain,
 * and a read already on its way when a block was placed — the Mac window's
 * own, say — finished after the placement and was kept as the copy. Every read
 * for the next fifteen seconds was the chain from before the looper, and the
 * phone kept the last of those until the preset changed. The computer no
 * longer keeps a read like that (ForgeFX, gen3 grid()); this puts it right on
 * a Mac that has not been updated yet, quietly, once the copy has certainly
 * gone. Not when the preset has moved on, and not while it is being read.
 */
let copyOutTimer = null
function readOnceCopyRunsOut() {
  const number = state.preset?.number
  if (!Number.isInteger(number) || isDemo()) return
  clearTimeout(copyOutTimer)
  copyOutTimer = setTimeout(() => {
    copyOutTimer = null
    if (state.preset?.number !== number || chainWrites || presetBusy()) return
    logDebug('chain', `reading ${number} again now the computer's copy has run out`, '')
    refreshBlocks({ quiet: true }).catch(() => {})
  }, CHAIN_FRESH_MS + 250)
}

let stopEvents = null

/*
 * Which unbroken run of listening this is. Everything the unit announced
 * reached this store while it stays the same, so a chain read in it has been
 * kept up to date since, however long ago it was. The relay going down or
 * coming back, or the computer going quiet, starts a new run: whatever was
 * announced in the gap was lost. See chainFollowed.
 */
let followGen = 0
const gap = () => {
  followGen += 1
}

/** Start the one subscription. Safe to call repeatedly; only the first binds. */
export function listen() {
  if (stopEvents) return stopListening
  gap()
  const offs = [
    subscribeRemoteEvents(handleEvent),
    subscribeRemoteState(gap),
    subscribeHostSeen((up) => {
      if (!up) gap()
    })
  ]
  stopEvents = () => offs.forEach((off) => off())
  return stopListening
}

export function stopListening() {
  if (!stopEvents) return
  const off = stopEvents
  stopEvents = null
  gap()
  off()
  stopWatching()
}

/* ---------------------------------------------------------------- */
/* Is the unit still there?                                          */
/* ---------------------------------------------------------------- */

/*
 * "I purposefully unplugged the FM3 from the computer and it still said
 * connected. I waited a few minutes, went ahead and tried to click some
 * buttons, go to different presets, still said connected, so it's lying."
 *
 * Nothing asked. `unit` was set by refreshAll at the moment of connecting
 * and by whatever reads a screen happened to make after that — and the
 * screens that matter most on stage make none, because everything they draw
 * is already in this store.
 *
 * Pressing buttons could not settle it either. A preset change, a bypass, a
 * scene: those are writes, and a write into a port whose far end has been
 * pulled out does not have to come back as an error. Only an ANSWER proves
 * anybody is home, so this asks for one on a timer — which preset is loaded,
 * the first thing a unit that has gone stops being able to say.
 *
 * refreshPreset already knows that rule (-1 means the computer asked and the
 * unit said nothing) and already sets `unit: 'silent'`, which the top bar
 * already draws in red. Everything needed was here except somebody asking.
 */
let watchTimer = null
/*
 * Which run of the watch this is.
 *
 * A read is in the air for as long as the far end takes, and stopWatching can
 * land in the middle of one. Clearing the timer does not reach that read, so
 * without a generation the tick it belongs to would come back and arm the
 * next one — a watch that carries on after it was stopped, invisibly, and a
 * second watchUnit() would then leave two of them running.
 */
let watchRun = 0
/*
 * THE RUN WHOSE CHECK IS OUT NOW, waiting on its answer, or 0. The timer is
 * empty while a check waits (each tick clears it first), so watchUnit took a
 * check that was out for no watch at all, and started a new run: the answer
 * on its way was thrown away (`run !== watchRun`), the two-quiet count went
 * back to nothing, and the next check was a fresh half-minute off. Since 7
 * November 2026 link.js asks for the watch at every keepalive, every nine
 * seconds or so, so that happened often, and an FM3 unplugged at the
 * computer was said to be gone a minute or more late. A run with a check
 * out is a watch.
 */
let checkingRun = 0
/*
 * WHAT THE WIRE'S NEWS MAY ASK OF THE WATCH THAT IS RUNNING (handleEvent
 * 'quiet' and 'answers'), or null with none. `soon` puts the check that is
 * waiting at the pace of the unit's word as it is now, counted from now;
 * `now` makes it at once. Neither does anything for a watch that was
 * stopped, or while a check is out: that check arms the next one itself, at
 * the pace of the word by then, and two checks at once are never made.
 */
let watchHand = null
/* Until when the wire that said the unit had gone quiet sends nothing itself (handleEvent 'quiet'): after the one check ten seconds on, a silent unit is not asked again before it (nextWatch). */
let quietHold = 0
/* And for how long that wire said (the event's `ms`): no wait for it is longer, so a device clock set back meanwhile cannot park the watch. */
let quietFor = 0

/** Ask about the unit from now on. Safe to call repeatedly. */
export function watchUnit() {
  if (watchTimer || (checkingRun !== 0 && checkingRun === watchRun)) return stopWatching
  const run = ++watchRun
  /* A watch started afresh keeps nothing of a hold set under the last one (handleEvent 'quiet'). */
  quietHold = 0
  let quiet = 0
  const check = async () => {
    watchTimer = null
    const loadRun = presetRun
    /* A VP4 is asked which scene it is on: it can never say which preset,
       and that was taken for silence every time, with "the unit stopped
       answering" in the log every minute. See lib/unit-watch probeUnit. */
    const { said, heard } = await probeUnit({ vp4: Boolean(device.vp4Here?.()), currentPreset: () => device.currentPreset(), getScene: () => device.getScene() })
    if (run !== watchRun) return
    /*
     * AND A UNIT NOT READ SINCE THE COMPUTER DRIVEN CHANGED. The read after
     * a clean start (link.js, after the roll call or Which unit) is the one
     * that says which unit the new computer has, and until it has said,
     * nothing a read brings is taken (sameUnit). One whose detect was lost
     * or refused was never asked again: no scene names, no tempo, the lit
     * scene stuck, and "Couldn't read this preset's chain" through every Try
     * again, until a pull-down. The unit answering this check, with no read
     * of it under way, is read whole, at the missing unit's pace. Not while
     * Which unit's own read is still to come (the pick proved, then a clean
     * start and its read, link.js chooseHost), for up to MISSING_WATCH_MS: a
     * tick inside that second and a half read the new unit whole twice, and
     * a scene tapped on a Pi 3 then waited behind the second chain dump.
     */
    if (said === 'answering' && !unitSettled && readingAll === 0 && Date.now() - changedAt >= MISSING_WATCH_MS) {
      logDebug('unit', 'reading the unit again: the read after the change of computer did not answer')
      quiet = 0
      try {
        await refreshAll()
      } catch {
        /* refreshAll records its own failure; the next tick tries again. */
      }
      if (run !== watchRun) return
      watchTimer = setTimeout(tick, nextWatch())
      return
    }
    /*
     * AND WHICH PRESET IT IS, which this read always knew and threw away. A
     * preset changed on the front panel that opens on the same scene is
     * announced by nothing at all, so this is the only thing that notices —
     * the name on screen follows within the half-minute instead of staying on
     * the last song until somebody pulls down. Not while a preset change is
     * settling: a unit still loading can answer with the preset it is
     * leaving, and the read that is coming asks again anyway.
     */
    if (said === 'answering' && heard && state.unit === 'present' && !presetBusy()) presetMovedAtUnit(heard, loadRun)
    /*
     * AND BACK AGAIN, WITHOUT A TAP. "If they do have the fractal software
     * open when they first try to connect and then they close that app, will
     * they have to like refresh or something?" They did: this only ever
     * decided a unit had GONE, and a unit that started answering again — the
     * editor quit, the cable back in — stayed "no unit" until somebody
     * pressed Look for the computer again. An answer after a quiet spell is
     * now the cue to read the whole rig again.
     */
    if (said === 'answering' && (state.unit === 'missing' || state.unit === 'silent')) {
      logDebug('unit', 'the unit is answering again')
      quiet = 0
      try {
        await refreshAll()
      } catch {
        /* refreshAll records its own failure; the next tick tries again. */
      }
      if (run !== watchRun) return
      watchTimer = setTimeout(tick, nextWatch())
      return
    }
    quiet = countQuiet(quiet, said)
    /*
     * One quiet answer is not evidence — the computer asks this same port
     * several times a second and a question that loses that race looks
     * exactly like a unit that has gone. Two in a row is not a race.
     */
    if (unitGone(quiet)) {
      quiet = 0
      if (state.unit !== 'silent' && state.unit !== 'missing') {
        logDebug('unit', 'the unit stopped answering the timed check')
      }
      /* refreshPreset is what decides the word, so it decides it here too
         rather than this reaching into the store with its own opinion. */
      await refreshPreset()
      if (run !== watchRun) return
    }
    watchTimer = setTimeout(tick, nextWatch())
  }
  /* One check at a time, marked while it is out (checkingRun), and unmarked however it ends. */
  const tick = async () => {
    checkingRun = run
    try {
      await check()
    } finally {
      if (checkingRun === run) checkingRun = 0
    }
  }
  /* Waiting on its timer: a stopped watch has none, and nor has one whose check is out (each tick clears it first). */
  const waiting = () => run === watchRun && Boolean(watchTimer)
  watchHand = {
    soon() {
      /* The count starts again, also for a check that is out: its miss is then the first, never the second that asks again. */
      quiet = 0
      if (!waiting()) return
      clearTimeout(watchTimer)
      watchTimer = setTimeout(tick, MISSING_WATCH_MS)
    },
    now() {
      if (!waiting()) return
      clearTimeout(watchTimer)
      watchTimer = null
      tick()
    }
  }
  watchTimer = setTimeout(tick, nextWatch())
  return stopWatching
}

/*
 * Sooner while the unit is missing. The half-minute is for checking a unit
 * that is there is still there; somebody who has just quit FM3-Edit is
 * looking at the screen waiting for it to come back, and ten seconds is the
 * browser's "every few seconds".
 */
const MISSING_WATCH_MS = 10000
const nextWatch = () => {
  const pace = !unitSettled || state.unit === 'missing' || state.unit === 'silent' ? MISSING_WATCH_MS : watchEvery(true)
  /* A unit the wire has just called quiet is not asked again before the wire's own quiet is over (quietHold). */
  return state.unit === 'silent' ? Math.max(pace, Math.min(quietFor, quietHold - Date.now())) : pace
}

export function stopWatching() {
  watchRun += 1
  if (!watchTimer) return
  clearTimeout(watchTimer)
  watchTimer = null
}

/* ---------------------------------------------------------------- */
/* Reads                                                             */
/* ---------------------------------------------------------------- */

/**
 * Ask the unit everything, in the order a screen needs it.
 *
 * Sequential because every one of these travels down the same serial port at
 * the far end; firing them together only queues them somewhere less visible.
 * Capabilities first, because the shape of every other answer depends on what
 * the unit turns out to be.
 */
export async function refreshAll() {
  /* The preset goes up before its chain is read; in between, this is the
     chain on its way rather than another preset's that nobody is reading. */
  const done = chainWorking()
  readingAll += 1
  try {
    await readAll()
  } finally {
    readingAll -= 1
    done()
  }
}

async function readAll() {
  /* The unit read whole (a reconnect, a unit found again, a pull-down): its buffer may have changed meanwhile, and a boost tapped is not believed over it (boostHeld). */
  boostHeld = null
  /* A clean start while the unit was being asked (another computer picked meanwhile): this answer may be the one left's, and the read that follows the clean start reads it all. */
  const era = unitEra
  const caps = await device.detect()
  if (era !== unitEra) return
  const slug = deviceSlug(caps)
  /*
   * A different unit means the names read off the last one are wrong, not
   * merely old. Slot 45 on an FM3 and slot 45 on an AM4 are different presets,
   * and a picker showing one unit's names over the other's slots would send
   * somebody to the wrong song by its right name.
   */
  /*
   * A different unit means the names read off the last one are wrong — and so
   * does the same unit arriving from the other side of the demo switch.
   *
   * "It's also still showing demo presets when I'm no longer in the demo."
   * The demo's FM3 and his FM3 share a slug, so this comparison said nothing
   * had changed and the simulation's names were served over the real rig's
   * slots. They are lazily filled and never re-read wholesale, so nothing
   * later corrected them; signing out was the only thing that cleared them,
   * which is exactly what he had to do.
   */
  const simulated = isDemo()
  if (slug !== state.deviceSlug || simulated !== state.simulated) forgetNames()
  if (anotherUnit(slug) && !(simulated && state.simulated)) startClean()
  /* The unit has said what it is, off the computer driven: what is read from here is its own (sameUnit). */
  unitSettled = true
  /*
   * And which unit's colours the tiles wear. "The button and effects pedal
   * colors dont match the colors on real fractal units": an AM4 has its own,
   * and so has an Axe-Fx II. Told here, where the unit is learned, so the
   * palette changes in the same moment the names do (lib/looks remembers it
   * for the next launch, and keeps the demo's to itself).
   */
  setColourUnit(slug, { demo: simulated })
  /* And when, for link.js after a roll call (unitReadSince). */
  unitReadAt = Date.now()
  const unit = caps?.connected === false ? 'missing' : 'present'
  /* Over Bluetooth (beta) the answer came through the adapter, not a computer
     (bleWire's detect carries capabilities.via 'bluetooth'). */
  const blue = caps?.capabilities?.via === 'bluetooth'
  /* And the demo's unit as the demo's: "the computer has a unit — Axe-Fx III" read as a computer in a log that had none (7 November 2026). */
  if (unit !== state.unit) {
    logDebug(
      'unit',
      blue
        ? unit === 'missing'
          ? 'the unit does not answer through the Bluetooth adapter'
          : 'the unit answers through the Bluetooth adapter'
        : simulated
          ? unit === 'missing'
            ? 'the demo has no unit'
            : 'the demo’s unit'
          : unit === 'missing'
            ? 'the computer has no unit'
            : 'the computer has a unit',
      caps?.short || caps?.name || undefined
    )
  }
  set({
    capabilities: caps?.capabilities ?? null,
    /* A VP4 driven as an AM4 is named as the unit it is (capabilities.shownAs), never "AM4". */
    deviceName: caps?.capabilities?.shownAs || caps?.short || caps?.name || '',
    /* Kept rather than dropped on the floor, which is what happened to the
       computer's own version for eighty releases. A unit that does not report
       one leaves this null and the screen draws nothing. */
    firmware: firmwareOf(caps),
    deviceSlug: slug,
    /* The last real unit, for the pedals on screen while this one says no unit (lib/am4-boost pedalUnit). */
    lastUnit: realUnit,
    simulated,
    unit,
    /*
     * The old failure is over, because this one worked.
     *
     * "Says I'm not connected but I'm clearly connected based on the green
     * FM3 and connected button." Both were true: the bar reads the live link
     * and was right, and the note reads this field, which no successful read
     * ever cleared. So a message from a minute ago sat over a working rig
     * until the app was signed out. A detect that answers IS the evidence
     * that whatever failed before is no longer failing; anything that fails
     * after this sets its own.
     *
     * NOT ENOUGH ON ITS OWN, as it turned out: this clears the note when a
     * detect SUCCEEDS, and the note he photographed was set by a read that
     * failed a moment after one did — while the relay was still joining. The
     * link coming back is the other half of the same evidence; see
     * clearLinkFault.
     */
    error: null,
    errorLink: false
  })
  /* An Axe-Fx III offered 1,024 is asked once whether it is an original (seenOriginal). */
  askOriginal(slug, unitEra)
  /*
   * The preset names, from disk now and from the computer's list when it
   * answers — one small request that never touches the unit, so it is not
   * waited on and not in the port's queue. See presetNames.adopt.
   */
  adoptNames(device.nameOwner(slug)).catch(() => {})
  await refreshPreset()
  await refreshScene()
  await readChainAndNames()
}

/**
 * The chain, and the scene names if nobody has them, and the tempo: the one
 * read of a preset.
 *
 * Shared by the first read of the unit and by every preset change, so the two
 * cannot drift into asking for different things. The tempo is in it because
 * a preset carries its own and nothing announces it: the BPM tile stayed on
 * the last song's once coming back to the stage screen stopped reading it.
 */
async function readChainAndNames({ names = true } = {}) {
  const number = state.preset?.number
  /* The unit this read is for: a copy read after another computer was picked is the other unit's, and is neither judged nor kept (startClean). */
  const slug = state.deviceSlug
  const era = unitEra
  /* The names this phone or the computer already has, before the chain: a
     small read, and the tiles are named while the chain is still coming. */
  const quick = names ? await quickSceneNames() : true
  /* The chain first: it is most of what the stage screen draws, and the scene
     names are the least urgent thing on it. */
  /* Where the copy is judged, the chain is this preset's only once it has
     been: see readBlocks. */
  if (names && hostKeepsCopy() === true && Number.isInteger(number)) {
    judging = number
    syncChainBusy()
  }
  let read = false
  try {
    read = await refreshBlocks()
    /*
     * Nothing more when the chain could not be read. On a gen-3 the names come
     * out of the same copy of the preset, which a failed read did not leave
     * behind, so asking was another dump — and then the summary, a third — at a
     * unit still loading. The next read that works fills them in.
     */
    if (names && read && state.preset?.number === number) {
      /* Whether the copy the chain came out of is this preset at all. */
      const copy = await loadedCopy()
      if (state.preset?.number !== number || !sameUnit(slug, era)) return read
      if (copy === 'stale' && copyWasStale(number)) return read
      markJudged(number)
      /* The chain this preset had, for the next time it is chosen. */
      keepChain(number)
      if (copy !== 'stale' && !quick) await refreshSceneNames(copy)
    }
  } finally {
    if (judging === number) {
      judging = null
      syncChainBusy()
    }
  }
  followComputerNames()
  await refreshTempo()
  /* Not waited for: the preset is loaded, and a tap goes ahead of it. */
  if (names && quick && read && state.preset?.number === number) checkKeptNames(number).catch(() => {})
  return read
}

/*
 * THE NAMES KEPT ARE CHECKED AGAINST THE UNIT, over Bluetooth or its USB cable.
 *
 * "The App doesn't show the own scenes names" (a customer's FM9 through a WIDI
 * Master, 28 December 2026). Once this device had a preset's scene names it
 * never asked the unit for them again, so scenes renamed on the unit or in
 * FM9-Edit since kept their old names on Play until Refresh names was pressed.
 * What is kept still goes up at once; then, with the preset loaded and the
 * line quiet, the eight small questions go (about a third of a second), and
 * what the unit says replaces what was kept. Not again for the same preset
 * within NAMES_CHECK_MS: "it doesn't have to constantly be rereading them".
 *
 * A gen-3 unit only: an AM4 or a VP4 driven as one says its names with every
 * scene answer (refreshScene). A whole read only: one with a name that never
 * came changes nothing. And nothing over a name written meanwhile (a rename).
 */
export const NAMES_CHECK_MS = 60000
const namesCheckedAt = new Map()
async function checkKeptNames(number) {
  if (!viaBluetooth() || bluetoothAm4() || device.vp4Here?.() || !Number.isInteger(number)) return
  const key = keyFor(number)
  const at = Date.now()
  if (at - (namesCheckedAt.get(key) ?? -Infinity) < NAMES_CHECK_MS) return
  namesCheckedAt.set(key, at)
  const slug = state.deviceSlug
  const era = unitEra
  const shown = state.sceneNames
  device.freshSceneNames?.()
  const names = await device.unitSceneNames(number)
  if (!sameUnit(slug, era) || state.preset?.number !== number || state.sceneNames !== shown) {
    namesCheckedAt.delete(key)
    return
  }
  if (names === null) {
    namesCheckedAt.delete(key)
    logDebug('scenes', `the scene names of ${number} could not be checked on the unit; showing the ones kept`)
    return
  }
  const said = (list) => Array.from({ length: 8 }, (_, i) => (list?.[i] || '').trim()).join('\n')
  if (said(names) === said(shown)) {
    logDebug('scenes', `the scene names kept for ${number} are the unit's (${names.filter((n) => n).length} named)`)
    return
  }
  set({ sceneNames: names })
  if (names.length) rememberSceneNames(device.nameOwner(slug), number, names)
  else forgetSceneNames(device.nameOwner(slug), number)
  logDebug('scenes', `the scene names kept for ${number} were out of date: the unit's are up now (${names.filter((n) => n).length} named)`)
}

/*
 * Whether the computer keeps a copy of the loaded preset that a second read
 * costs the unit nothing: a gen-3 (FM3, FM9, Axe-Fx III), whose copy lasts a
 * quarter of a minute. The one family that reports its output meters is the
 * same one, and it is what the computer's report tells them apart by. An
 * Axe-Fx II keeps its copy for half a second, and GET /preset/grid there is a
 * whole second read of the preset; a gen-1 has no copy at all. null while
 * the unit has not said what it is.
 */
function hostKeepsCopy() {
  if (isDemo()) return true
  if (!state.capabilities) return null
  return state.capabilities.meters?.outputLevels === true
}

/*
 * judgeCopy's answer for the loaded preset, asking only where the copy is
 * free. A name this phone has not learned yet (a slot tapped before its
 * name was known) is not a blank name, and cannot say either way.
 */
async function loadedCopy() {
  if (hostKeepsCopy() !== true) return null
  return judgeCopy(await device.presetCopy(), state.preset?.pending ? undefined : state.preset?.name)
}

/*
 * THE COMPUTER ANSWERED WITH THE LAST SONG. Its copy of the preset is a
 * quarter of a minute long and carries no preset number: a dump of the preset
 * just left can land in it after the next one was chosen, and a preset changed
 * at the front panel never reaches it. So the chain just read is not this
 * preset's, and the names in it are not either — those are not shown or kept,
 * because kept names are what every later load puts on the tiles.
 *
 * One more read once the copy has certainly run out, and only one. Not on the
 * preset-change timer: that would hold back every footswitch scene for
 * fifteen seconds. True when that read is now coming.
 */
let staleTimer = null
let staleAgain = null
/*
 * Whether the copy found stale is of this preset's own chain — already up as
 * this preset's before the read, as after a rename in Settings. That was
 * taken for the last song's, and the stage tiles went grey for fifteen
 * seconds and refused every tap. The one more read still goes; the chain
 * stays up and live meanwhile.
 */
let staleOwn = false
/* What the chain on screen was for just before the last read put it up. */
let chainForBefore = null
/* The preset whose chain came out of a copy not yet judged; see readBlocks. */
let judging = null
function markJudged(n) {
  if (judging !== n) return
  judging = null
  /* The chain up from memory waited for the read to be judged; this is it. */
  if (state.chainKnown === n && lastRead?.key === keyFor(n)) {
    const patch = { allBlocks: lastRead.all, blocks: device.stageBlocks(lastRead.all), chainFor: n, chainKnown: null }
    /* And the load it carries, in the same change: apart, an open panel
       remounted for the chain and again for the load. See readBlocks. */
    if (bufferOwed) {
      bufferOwed = false
      patch.bufferRev = state.bufferRev + 1
    }
    set(patch)
  } else set({ chainFor: n })
  syncChainBusy()
  /*
   * And an AM4 amp's boost, now the chain is this preset's: the read held
   * for judging skipped it (readBlocks), and nothing else came back for it,
   * so the demo's AM4 amp, whose reads are all judged, had no word on it at
   * all until somebody tapped it.
   */
  if (lastRead?.key === keyFor(n)) boostFrom(lastRead.all, lastRead.asked)
  else refreshBoost().catch(() => {})
}
function copyWasStale(number) {
  if (staleAgain === number) {
    /* The second time, after the copy had certainly run out: that copy is this
       preset's and the names differ for some other reason, a rename perhaps.
       The chain stands; the names come from elsewhere. */
    logDebug('chain', `the computer's copy of ${number} still carries another name; keeping the chain`)
    set({ chain: 'ok' })
    return false
  }
  logDebug('chain', `the computer's copy of the preset was not ${number}; reading it again once that copy runs out`)
  chainRead = null
  /* The blocks just read came out of that copy too: the last song's — unless
     they were already up as this one's, and it is this one's with its old name. */
  staleOwn = chainForBefore === number
  set(staleOwn ? { chain: 'reading' } : { chain: 'reading', chainFor: null })
  clearTimeout(staleTimer)
  staleTimer = setTimeout(async () => {
    staleTimer = null
    syncChainBusy()
    if (state.preset?.number !== number || presetBusy()) return
    staleAgain = number
    try {
      await readChainAndNames()
    } catch {
      /* each read records its own failure */
    } finally {
      staleAgain = null
    }
  }, CHAIN_FRESH_MS + 250)
  syncChainBusy()
  return true
}

/*
 * WHETHER THE STAGE SCREEN NEEDS TO READ THE UNIT WHEN IT APPEARS.
 *
 * It read everything every time it was shown — back from the preset list,
 * back from Settings — and the preset list is where a preset change comes
 * from, so the rig was already reading the new preset when the screen came
 * back and asked for all of it again, plus a dump of the slot for its scene
 * names: two or three preset dumps landing on a unit that was still loading.
 *
 * Not needed while a preset change is being read, or when the chain on screen
 * was read for this same preset within the time the computer keeps its own
 * copy anyway. Pulling down still reads everything, because that is somebody
 * asking.
 */
let chainRead = null
/* Which unit, which side of the demo switch, which slot: slot 97 on an AM4 is not slot 97 on an FM3. */
const keyFor = (number) => `${isDemo() ? `demo:${demoUnit()}` : 'rig'}:${state.deviceSlug}:${number}`
const chainKey = () => keyFor(state.preset?.number)

/*
 * THE CHAIN EACH PRESET HAD, the last time it was loaded here.
 *
 * "Presets are loading much slower now when switching, taking about 3
 * seconds to load scene name and pedals." The grey cards stand in for a
 * chain nobody has read yet — right for a preset never seen, and a wait for
 * nothing on one played a song ago, whose chain was on screen then. So the
 * chain read straight after a preset is loaded — the slot as stored, nothing
 * edited yet — is kept for that slot, and a tap on it puts it up at once as
 * this preset's (chainKnown). The one read after the switch still goes, at
 * the same moment it always did, and whatever it finds replaces it.
 *
 * Kept for this run of the app only, and not for a chain that was edited:
 * a read made while this preset has unsaved changes is not kept, a change
 * this app makes to the chain's structure forgets it (chainChanged), and so
 * does a save over the slot. Another client's save is not heard of here; the
 * read after the switch is what puts that right.
 */
const KNOWN_CHAINS_MAX = 128
const knownChains = new Map()
/* The last chain read: which key it was read for, and what came back. */
let lastRead = null

function keepChain(number) {
  if (!Number.isInteger(number) || number < 0) return
  if (!lastRead || lastRead.key !== keyFor(number)) return
  if (state.unsaved && state.unsaved.number === number) return
  knownChains.delete(lastRead.key)
  knownChains.set(lastRead.key, lastRead.all.map((b) => ({ ...b })))
  while (knownChains.size > KNOWN_CHAINS_MAX) knownChains.delete(knownChains.keys().next().value)
}

function knownChain(number) {
  if (!Number.isInteger(number) || number < 0) return null
  return knownChains.get(keyFor(number)) || null
}

function forgetChain(number) {
  if (!Number.isInteger(number)) return
  knownChains.delete(keyFor(number))
  aheadChains.delete(keyFor(number))
  if (state.chainKnown === number) set({ chainKnown: null })
}

/*
 * THE PRESETS EITHER SIDE — the slots Previous and Next would land on, read
 * once the unit is quiet and kept like the chains above, so a tap on one puts
 * its pedals up at once. See lib/chain-outline (shared/chain-outline.mjs), the
 * browser's own. Play says which slots those are (readAhead).
 */
const aheadChains = new Map()
const ahead = createReadAhead({
  read: async (n) => aheadChain(await device.presetSummary(n), n, blockCatalog),
  /* Off: reading another slot moved the computer's idea of the loaded one — see READ_AHEAD_ON. */
  has: (n) =>
    !READ_AHEAD_ON || !outlinesHere() || n === state.preset?.number || knownChains.has(keyFor(n)) || aheadChains.has(keyFor(n)),
  keep: (n, list) => {
    const key = keyFor(n)
    aheadChains.delete(key)
    aheadChains.set(key, list)
    while (aheadChains.size > KNOWN_CHAINS_MAX) aheadChains.delete(aheadChains.keys().next().value)
  },
  ready: () => !presetBusy() && state.chain !== 'reading' && !state.tunerOn,
  wait: (go, ms) => setTimeout(go, ms),
  clear: (timer) => clearTimeout(timer)
})

/** Where Previous and Next would land now, for their pedals to be read ahead. */
export function readAhead(numbers) {
  ahead.want(numbers)
}

/**
 * This app has just changed the loaded preset's structure — a block added,
 * moved or removed, a model changed or put back. The chain kept for it is
 * the slot as stored; forgotten anyway, so no tap can put up a chain this
 * app has seen go out of date.
 */
export function chainChanged() {
  forgetChain(state.preset?.number)
}

export function chainIsCurrent() {
  /* A store that has read nothing — just after a reset — has nothing current. */
  if (!state.preset) return false
  if (presetBusy()) return true
  return !!chainRead && chainRead.key === chainKey() && Date.now() - chainRead.at < CHAIN_FRESH_MS
}

/*
 * Whether the chain on screen has been FOLLOWED since it was read: read for
 * this preset, and every announcement since has reached this store, which
 * has kept it up to date — the scenes, the switches, another client's
 * changes. Its age says nothing about that. The store listens across every
 * screen, so coming back to the stage screen from Settings or a setlist a
 * minute later is not a reason to dump the preset over a song.
 *
 * Not after the read failed, and not across a gap in listening (see
 * followGen), when announcements may have been lost.
 */
export function chainFollowed() {
  if (!state.preset) return false
  if (presetBusy()) return true
  return (
    !!stopEvents &&
    !!chainRead &&
    chainRead.key === chainKey() &&
    chainRead.gen === followGen &&
    state.chain !== 'failed'
  )
}

/**
 * What the stage screen appearing costs. True when it needs nothing more:
 * the chain was read a moment ago, or has been followed since (then one
 * "which preset is this", for a preset changed at the front panel that
 * nothing announced; the timed check would find it too, only later). False
 * when it has to read everything.
 */
export async function arrivedCurrent() {
  if (chainIsCurrent()) return true
  if (!chainFollowed()) return false
  await askUnitsPreset(presetRun)
  return true
}

/**
 * A rename this phone just made, taken as true without asking.
 *
 * "Renaming a preset doesn't work, just goes right back to the original
 * name." It did not go back: the write landed, and the read that followed it
 * came back out of the computer's cache with the old name, which then
 * overwrote the new one on screen. The write is better evidence than any
 * read, so it is what the screen and the name list are told. And the name
 * the next Save carries is this one — the computer renames the preset to
 * whatever the save request says, so a stale name here would have undone
 * the rename on the way into the slot.
 */
export function notePresetName(name) {
  const preset = state.preset
  if (!preset || typeof name !== 'string') return
  const unsaved = pendingFor(preset.number)
  if (unsaved && unsaved.presetName === null) unsaved.presetName = preset.name || ''
  set({ preset: { ...preset, name }, unsaved })
  if (Number.isInteger(preset.number)) learnName(preset.number, name)
}

/**
 * The same for a scene: on the tiles now, and kept on this phone so the
 * tiles still say it after a trip to another screen.
 *
 * NOT KEPT FOR GOOD UNTIL IT IS SAVED. "I renamed two scenes, then switched
 * to a different preset without saving, and when I went back it still showed
 * those names." The unit had dropped them with its edit buffer; the phone
 * had written them to its disk and to the computer's store as if they were
 * the preset's. So a rename is pending: what the names were is remembered,
 * a preset change puts them back (see set), and only a save that succeeds
 * sends them to the computer's store, where every phone reads them from.
 */
export function noteSceneName(index, name) {
  if (!Number.isInteger(index) || index < 0 || typeof name !== 'string') return
  const names = [...(state.sceneNames || [])]
  while (names.length <= index) names.push('')
  names[index] = name
  const number = state.preset?.number
  const unsaved = pendingFor(number)
  set({ sceneNames: names, unsaved })
  const slug = state.deviceSlug
  if (!Number.isInteger(number) || !slug) return
  rememberSceneNames(device.nameOwner(slug), number, names)
}

/**
 * Something changed on this preset that a save would keep.
 *
 * "The save button is visible and able to be clicked even though there's
 * nothing that I change and nothing to save. Can we set that to only show up
 * after a parameter has been changed?"
 *
 * There was already a flag for this and it only knew about NAMES — a renamed
 * preset or scene, because those are the two the phone has to remember for
 * itself in order to put them back. A moved knob needs no remembering: the
 * unit is holding it and drops it at the next preset change, all by itself.
 * So nothing marked the preset as touched when the thing that touched it was
 * a knob, and the Save button had no way to know whether there was anything
 * to save.
 *
 * This is that mark, and it deliberately shares the one record. A save writes
 * the unit's whole edit buffer, so knobs and names are not two kinds of
 * unsaved work with two kinds of button — they are one question, "is there
 * anything here that dies at the next preset change", and one answer.
 *
 * WHAT COUNTS is anything that ends up in the edit buffer: a parameter, a
 * bypass, a channel, a model, a chain move, a modifier, a tempo, a name.
 * What does NOT count is changing scene or preset, or turning the tuner on —
 * those move you around the rig rather than altering it.
 */
export function noteEdited() {
  const number = state.preset?.number
  if (!Number.isInteger(number)) return
  const unsaved = pendingFor(number)
  /* Over Bluetooth, where the app cannot save (every account but one the
     wire says it can for: bleWire `supportsSave`, lib/bleSave), nothing is
     left unsaved: a Save button there would be one that cannot work. */
  if (state.capabilities?.via === 'bluetooth' && state.capabilities?.supportsSave !== true) return
  /* Already marked: the record is the same object, and setting it again
     would re-render every screen watching it on every knob of a drag. */
  if (unsaved === state.unsaved) return
  set({ unsaved })
}

/** The pending record for this preset, started from what the names are now. */
function pendingFor(number) {
  if (!Number.isInteger(number)) return state.unsaved
  if (state.unsaved && state.unsaved.number === number) return state.unsaved
  return { number, sceneNames: [...(state.sceneNames || [])], presetName: null }
}

/** The preset moved on without a save: the names go back to what they were. */
function discardUnsaved(unsaved) {
  const slug = state.deviceSlug
  if (!unsaved || !slug) return
  /* A slot that had no names before the rename gets none back — remembering
     eight blanks writes nothing, which would have left the renamed ones. */
  if (!rememberSceneNames(device.nameOwner(slug), unsaved.number, unsaved.sceneNames)) {
    forgetSceneNames(device.nameOwner(slug), unsaved.number)
  }
  if (typeof unsaved.presetName === 'string') learnName(unsaved.number, unsaved.presetName)
}

/** A save landed in `slot`: what was pending there is the preset's now. */
/* What was kept for the slot is what it held before this save: forgotten. */
export function savedToSlot(slot) {
  forgetChain(slot)
  /* The gig screen comes back after a save: what it shows is read fresh. */
  if (slot === state.preset?.number) readOnceCopyRunsOut()
  const unsaved = state.unsaved
  if (!unsaved || unsaved.number !== slot) return
  const slug = state.deviceSlug
  if (slug) device.keepSceneNames(slug, slot, state.sceneNames)
  set({ unsaved: null })
}

export async function refreshPreset() {
  try {
    takePreset(await device.currentPreset())
  } catch (err) {
    /* A VP4 cannot say which preset it is on (lib/vp4-safety vp4Said): not a fault to raise on every check. */
    if (err?.quiet) return
    /* The unit watch asks this on a timer: the same fault again, while it is
       still on screen, is not news, and raising it again would bring the
       toast back every few seconds. Once it has gone, the same fault later
       is a new outage, and is said. */
    const fault = faultFrom(err)
    if (fault.error === state.error && fault.errorLink === state.errorLink && faultLeft(state, Date.now()) > 0) return
    set(fault)
  }
}

/*
 * THE LAST PRESET THIS UNIT WAS KNOWN TO BE ON: its own word, or the last one
 * this phone had it load. A unit that stops saying goes up as preset -1 with
 * this beside it, which is what Previous and Next count from (lib/lastKnown:
 * from the -1 itself, Next loaded preset 0 and a setlist started over). Let
 * go of with the unit it was said of (startClean, computerChanged).
 */
let lastAt = null

/** What GET /preset said, onto the screen, with the unit's word to go with it. */
function takePreset(fresh) {
  /* A name this phone renamed and has not saved outranks the read: the
     read can come out of the computer's copy from before the rename, and
     the next Save carries whatever name is here. */
  const pending = state.unsaved
  if (fresh && pending && pending.number === fresh.number && typeof pending.presetName === 'string') {
    fresh.name = state.preset?.name ?? fresh.name
  }
  /*
   * A preset number of -1 is the computer saying the unit did not answer
   * its own name -- the first thing a frozen unit stops doing. Said on the
   * bar as "unit not answering" rather than a slot -1 under a green word.
   */
  const answered = Number.isInteger(fresh?.number) && fresh.number >= 0
  if (fresh?.number === -1 && state.unit !== 'silent') {
    logDebug('unit', viaBluetooth() ? 'the unit did not answer through the Bluetooth adapter' : 'the unit did not answer the computer', 'no preset number')
  }
  if (answered && state.unit === 'silent') logDebug('unit', 'the unit is answering again')
  if (answered) lastAt = fresh.number
  set({ preset: withLast(fresh, lastAt), ...(fresh?.number === -1 ? { unit: 'silent' } : answered && state.unit !== 'missing' ? { unit: 'present' } : {}) })
  if (answered) seenOnPreset(fresh.number)
  if (answered) keepUnitsName(fresh)
}

/*
 * AND THE PRESET LIST TAKES THE NAME. "The preset list on the left side
 * doesn't completely correspond to the actual preset" (a customer's FM9 over
 * Bluetooth, 31 December 2026): this name went up at the top of Play, off the
 * unit, and the list beside it went on with the one it had kept for the slot
 * from before he moved his presets (lib/presetNames, WHAT THE UNIT SAYS).
 *
 * Only a unit whose one answer carries the number and the name together, so
 * no name can land under the preset it was stepped away from: an FM3, FM9 and
 * Axe-Fx III, an AM4, and a VP4 driven as one. Not between two computers
 * (seenOnPreset), and never the demo's. A name changed here and not saved yet
 * is what takePreset has already put in the answer's place, above.
 */
const NAMED_IN_ONE = ['fm3', 'fm9', 'axefxiii', 'am4', 'vp4am4']
function keepUnitsName(fresh) {
  if (!unitSettled || isDemo() || !NAMED_IN_ONE.includes(state.deviceSlug)) return
  if (heardName(device.nameOwner(state.deviceSlug), fresh.number, fresh.name, { empty: fresh.empty === true }) === 'changed') logDebug('names', `the name kept for preset ${fresh.number} was not the unit's: the unit's is up now`)
}

/*
 * THE UNIT SAYS IT IS ON A PRESET FROM 512 UP, WHICH ONLY AN AXE-FX III MARK
 * II HAS (lib/slots provesMarkTwo). "The app only displays presets from 0 to
 * 511 ... many of my custom presets are stored above slot 511" (a customer
 * on a Mark II, 12 December 2026). An Axe-Fx III cannot be asked which it
 * is, so every one was offered the 512 both have; on one of the upper
 * presets the bar read "PRESET 700 OF 512" and Previous and Next went dead.
 *
 * `number` is only ever the unit's own answer to "which preset are you on?"
 * (GET /preset: takePreset's callers hand it nothing else), which an
 * original Axe-Fx III cannot give for a preset it does not have. So from
 * here it is a Mark II: 1,024 on every screen now, and remembered on the
 * device for every later read (lib/markTwo, lib/device detect). Never in
 * the demo, whose unit is not anybody's.
 */
function seenOnPreset(number) {
  /*
   * Only while the unit on screen is the one being read (unitSettled): between
   * a change of computer and the next whole read, the capabilities are the
   * last unit's and the answer may be the next one's, which proves nothing
   * about this one (an independent read, 12 December 2026).
   */
  /* Already offered 1,024: nothing to reshape, but this unit has said it is a Mark II, so no refusal after outranks it (seenOriginal). */
  if (unitSettled && !isDemo() && onUpperPreset(number) && offersMarkTwo(state.capabilities)) provedEra = unitEra
  if (!unitSettled || isDemo() || !provesMarkTwo(number, state.capabilities, state.deviceSlug)) return
  logDebug('unit', `the unit says it is on preset ${number}, which only an Axe-Fx III Mark II holds`, `${MARK_TWO_COUNT} presets from here, and remembered on this device`)
  rememberMarkTwo(true)
  provedEra = unitEra
  set({ capabilities: withMarkTwo(state.capabilities, state.deviceSlug, true) })
}

/*
 * AND AN ORIGINAL AXE-FX III SHOWS ITSELF (13 December 2026). Every Axe-Fx
 * III starts on 1,024 (lib/slots loadMarkTwo): "AX3 users should not have to
 * switch this on" (Justin). An original holds 512, so once a unit is read
 * the app asks it, once, for preset 512's name. A Mark II names it; the
 * unit refusing, or answering for another preset, is an original, and the
 * app goes to 512 and remembers it (lib/device onOriginalSeen). Never on
 * silence, which a dropped answer looks like too, never in the demo, never
 * after this unit said it is on a preset from 512 up (provedEra), and the
 * same from the preset list's own name reads.
 */
let provedEra = -1
let askedOriginalEra = -1
const ORIGINAL_ASK_MS = 4000
function seenOriginal(number) {
  if (!unitSettled || isDemo() || provedEra === unitEra || !offersMarkTwo(state.capabilities)) return
  logDebug('unit', `the unit would not name preset ${number}: an original Axe-Fx III, which holds 512`, '512 presets from here, and remembered on this device')
  rememberMarkTwo(false)
  set({ capabilities: withoutMarkTwo(state.capabilities) })
}
device.onOriginalSeen(seenOriginal)
function askOriginal(slug, era) {
  if (isDemo() || askedOriginalEra === era || !offersMarkTwo(state.capabilities)) return
  askedOriginalEra = era
  setTimeout(() => {
    if (!sameUnit(slug, era) || provedEra === era || !offersMarkTwo(state.capabilities)) return
    device.presetName(MARK_TWO_FROM).catch(() => {})
  }, ORIGINAL_ASK_MS)
}

/**
 * The player's own word, from Settings → My rig: this Axe-Fx III is a Mark II
 * (1,024 presets), or is not (512). Kept on the device, and the unit on
 * screen is reshaped there and then, with nothing asked of it. Switched off
 * on a unit that is ON one of the upper presets, the next read of where it
 * is switches it on again (seenOnPreset): the unit's word outranks the box.
 */
export function setMarkTwo(on) {
  rememberMarkTwo(!!on)
  if (isDemo()) return
  const caps = state.capabilities
  if (on ? couldBeMarkTwo(caps, state.deviceSlug) : offersMarkTwo(caps)) {
    logDebug('unit', on ? `Settings says this Axe-Fx III is a Mark II: ${MARK_TWO_COUNT} presets` : 'Settings says this Axe-Fx III is not a Mark II: 512 presets')
    set({ capabilities: on ? withMarkTwo(caps, state.deviceSlug, true) : withoutMarkTwo(caps) })
  }
}

export async function refreshScene() {
  try {
    const slug = state.deviceSlug
    const era = unitEra
    const res = await device.getScene()
    /* An answer from before the unit changed is the other unit's (startClean). */
    if (!sameUnit(slug, era)) return
    const index = typeof res === 'number' ? res : res?.index
    if (Number.isInteger(index)) set({ sceneIndex: index })
    /*
     * Some units hand the names over with the scene. A gen-3 does not — see
     * device.sceneNames, which is why the tiles were numbered squares.
     *
     * An AM4 over Bluetooth says which preset they are of as well (bleWire
     * am4Scene). Put up only on that preset: a footswitch can have moved the
     * unit on since the preset on screen was read. And kept on this device,
     * so the tiles are named with the tap the next time it is chosen.
     */
    const of = Number.isInteger(res?.number) ? res.number : null
    if (Array.isArray(res?.names) && res.names.some((n) => (n || '').trim()) && (of === null || of === state.preset?.number)) {
      set({ sceneNames: res.names })
      if (of !== null) rememberSceneNames(device.nameOwner(slug), of, res.names)
    }
  } catch {
    // A unit that won't report its scene still gets buttons; it just starts on
    // the one the app last saw rather than pretending to know.
  }
}

/**
 * How long a tempo this phone just set on the unit outranks a read of it.
 *
 * "After doing tap tempo, if I go to the edit screen and then go back to the
 * main screen, the tap tempo doesn't save." It had saved — on the unit. The
 * main screen re-reads everything when it appears, and the computer answers
 * a tempo read out of the preset copy it took for the chain, which is good
 * for fifteen seconds and was taken before the taps. So the old figure came
 * back onto the button over the one the unit was actually playing.
 *
 * A tempo the phone set — by tapping or by typing — is therefore held for a
 * while: a read that disagrees inside this window is the stale copy, not
 * news. Longer than the copy lives, and short enough that a tempo changed at
 * the front panel is followed within the minute.
 */
export const TEMPO_KEEP_MS = 20 * 1000
let tempoSetAt = 0
const tempoJustSet = () => Date.now() - tempoSetAt < TEMPO_KEEP_MS

/* The tempos this unit takes: a read back outside them is no answer (shared/tempo heardTempo). */
const unitTempos = () => tempoRange(state.deviceSlug, state.capabilities?.via)

export async function refreshTempo() {
  try {
    const slug = state.deviceSlug
    const era = unitEra
    const res = await device.getTempo()
    const bpm = typeof res === 'number' ? res : res?.bpm
    /*
     * "Tap showed 180 and then 0": an AM4's computer answers 0 when the unit
     * did not answer it. No answer, so the last figure stays up. And an
     * answer from before the unit changed is the other unit's (startClean).
     */
    if (!heardTempo(bpm, unitTempos()) || !sameUnit(slug, era)) return
    if (tempoJustSet() && Number.isFinite(state.bpm) && bpm !== state.bpm) return
    set({ bpm })
  } catch {
    // Tempo is a nice-to-have on this screen; its absence is not a fault worth
    // a banner over a preset someone is about to play.
  }
}

/**
 * Re-read the chain.
 *
 * A read that fell over and a preset with nothing in it used to look the same:
 * no buttons, no explanation. They are not the same, and the difference matters
 * most where you can't see the unit.
 */
/**
 * The LOADED preset's scene names, from the read the chain has just made.
 *
 * This used to ask for /presets/{n}/summary, which on a gen-3 is the stored
 * slot dumped again from scratch — a second 24KB read of the preset the chain
 * read had dumped a moment before, and it went out on every preset change and
 * every return to the stage screen, while the unit was loading. The names are
 * in that first dump, and the computer keeps it: GET /preset/grid hands them
 * over out of its copy, with the name that says the copy is this preset.
 *
 * The summary is only asked when that has nothing (an AM4, whose chain read
 * carries no names, or a computer that could not answer), and then once. An
 * AM4 through a computer asks the computer for its loaded preset's names
 * first (am4LoadedNames), and its own read of the slot comes last, as it
 * always did.
 *
 * `copy` is judgeCopy's answer when the caller has just asked for it. `asked`
 * is Refresh names, somebody's own tap: an AM4 that says its scenes have no
 * names has its slot read all the same then, as over Bluetooth, and its first
 * word stands where the slot cannot be read.
 *
 * null when nothing could be read, or the computer's copy is another preset;
 * a list, possibly all blank, when the unit answered.
 */
async function namesOfLoaded(number, copy, asked = false) {
  /* A VP4's come with its chain, off the one record it is read by (vp4ScenesFor), and the routes below are ones it has none of: a 501, and nothing to put up. */
  if (device.vp4Here?.()) return null
  /* Whose they are, taken before anything is asked: the unit can change under a read (startClean). Nothing more is asked for it then, and what was asked is dropped by the caller (readNamesOf, rereadSceneNames). */
  const slug = state.deviceSlug
  const era = unitEra
  const gone = () => state.preset?.number !== number || !sameUnit(slug, era)
  const here = copy === undefined ? await loadedCopy() : copy
  if (gone()) return null
  if (here === 'stale') {
    copyWasStale(number)
    return null
  }
  if (here?.length) return here
  const loaded = await am4LoadedNames(number)
  if ((loaded && !(asked && blank(loaded))) || state.preset?.number !== number) return loaded
  if (gone()) return null
  /* An AM4 over Bluetooth has no summary to give: it says the loaded
     preset's names itself (lib/bleWire am4SceneNames). */
  if (!bluetoothAm4()) {
    const summary = await device.sceneNames(number)
    if (summary.length || state.preset?.number !== number) return summary
  }
  return (await device.unitSceneNames(number)) ?? loaded
}
const blank = (names) => !names.some((n) => n)

/*
 * AN AM4'S LOADED PRESET, OFF THE COMPUTER'S STRUCTURE READ.
 *
 * "The same names are not showing up again at all. on the AM4." Through a
 * computer an AM4's names came only from the stored slot's dump, 12,352
 * bytes, and a Raspberry Pi 3's MIDI input cut that to 3,095 every time.
 * The small read of the preset's structure the computer already makes
 * every few seconds carries the loaded preset's four names as well, and
 * GET /preset/grid hands them over with the preset's name beside them:
 * one short request, nothing new sent to the unit, never a dump.
 *
 * Believed only when that name is the one on screen (judgeCopy). The read
 * is of whatever is loaded, which a footswitch can have moved on from, and
 * names put up from it are kept for the slot for good: the last song's,
 * on this song's tiles.
 *
 * FOUR BLANK NAMES ARE THE UNIT SAYING ITS SCENES HAVE NONE (29 December
 * 2026). They were not believed, in case it was a computer app from before
 * 1.87.47; but that one answered an EMPTY LIST (ForgeFX 296a1ac), which
 * judgeCopy already takes for no answer. So at every preset with unnamed
 * scenes the whole stored slot was read as well, a second and more of the
 * unit's time in front of the next tap, only to say the same; and a Raspberry
 * Pi with the small MIDI input failed it every time.
 *
 * The one case the name cannot see: two slots holding presets of the same
 * name, a working copy one along with other scene names, while the unit is
 * on the other one. The structure read carries the slot it was stored from
 * as well, and no computer app says it beside the names yet; the day one
 * does, judgeCopy refuses another slot's number whatever its name.
 *
 * null for anything else: another unit, Bluetooth (no computer), an answer
 * that cannot be tied to the preset on screen, a read that failed.
 */
async function am4LoadedNames(number) {
  if (!isAm4Like(state.deviceSlug) || viaBluetooth() || hostKeepsCopy() === true) return null
  const era = unitEra
  const slug = state.deviceSlug
  const copy = await device.presetCopy()
  if (state.preset?.number !== number || !sameUnit(slug, era)) return null
  const here = judgeCopy(copy, state.preset?.pending ? undefined : state.preset?.name, number)
  if (here === 'stale') logDebug('scenes', `the AM4's loaded preset was not ${number} when the computer read it; reading the stored slot instead`)
  /* Said, so a log tells an unnamed preset from a read that failed (a VP4's names "not showing", 18 December 2026). */
  else if (!copy) logDebug('scenes', `the computer gave no copy of the loaded preset for ${number}; reading the stored slot instead`)
  else if (here === null) logDebug('scenes', `the computer's copy of the loaded preset could not be tied to ${number} (its name “${copy.name ?? ''}”, this phone's “${state.preset?.name ?? ''}”); reading the stored slot instead`)
  if (!Array.isArray(here)) return null
  if (blank(here)) {
    logDebug('scenes', `the scenes of ${number} have no names on the unit`)
    return here
  }
  logDebug('scenes', `the scene names for ${number} came off the AM4's loaded preset`)
  return here
}

/* Whether the unit is reached over Bluetooth (beta): no computer, no computer's store.
   Read off the capabilities, as noteEdited does, so the bench can say so too. */
const viaBluetooth = () => state.capabilities?.via === 'bluetooth'
/* An AM4 over Bluetooth or its USB cable: no summary to give, and no computer to have read it first. */
const bluetoothAm4 = () => viaBluetooth() && isAm4Like(state.deviceSlug)

/**
 * What this preset's scenes are called, when the unit did not volunteer them.
 *
 * Its own read because it belongs to the PRESET rather than to the scene: it is
 * worth doing once when a preset loads and not again when somebody steps
 * between scenes with a footswitch. Never fails a screen — a unit with no scene
 * names gets numbered tiles, which is what it had before.
 */
/*
 * One read of a preset's scene names at a time: a second pass over the same
 * preset (both out of the one chain read together, refreshBlocks handing the
 * second the first's promise) waits on the first instead of asking again.
 */
let namesRead = null
export async function refreshSceneNames(copy) {
  const number = state.preset?.number
  /* -1 is a unit that did not answer its computer: there is no preset to ask about. */
  if (!Number.isInteger(number) || number < 0) return
  const key = keyFor(number)
  if (namesRead?.key === key) return namesRead.done
  const done = readNamesOf(number, copy)
  namesRead = { key, done }
  try {
    await done
  } finally {
    if (namesRead?.done === done) namesRead = null
  }
}

async function readNamesOf(number, copy) {
  /*
   * Which unit they are read for, taken at the start. A late answer after the
   * unit changed (the roll call moved to the AM4's computer while the FM3's
   * answer was still on its way) is dropped, not put on the AM4's tiles and
   * filed under the AM4's slot for good. See startClean.
   */
  const slug = state.deviceSlug
  const era = unitEra
  const names = await namesOfLoaded(number, copy)
  if (!sameUnit(slug, era)) return
  /* The unit has just said this preset's scenes have no names: the computer
     files none for it, so its store is not asked again (followComputerNames). */
  if (Array.isArray(names) && names.length && !names.some((n) => (n || '').trim()) && state.preset?.number === number) unnamedAt = visitKey(number)
  /* Over Bluetooth, a slot read and found unnamed is written down too, so
     it is not read again after the next reconnect. */
  if (Array.isArray(names) && names.length && !names.some((n) => n) && viaBluetooth() && state.preset?.number === number) {
    rememberSceneNames(device.nameOwner(state.deviceSlug), number, names, { blank: true })
  }
  /* Still the same preset: a slow read that lands after the next tap would
     otherwise put the last song's names on this song's tiles. */
  if (!names?.some((n) => n) || state.preset?.number !== number) return
  set({ sceneNames: names })
  /* Read the slow way once; never again on this phone, and not on the next
     device either. */
  rememberSceneNames(device.nameOwner(slug), number, names)
  device.keepSceneNames(slug, number, names)
}

/**
 * READ THEM AGAIN, NOW, whatever is remembered.
 *
 * "The presets have a way to refresh — have a way to refresh them." Names are
 * kept once read, on this phone and on the computer, which is what makes a
 * preset change instant — and what makes a wrong or missing copy stick. This
 * goes past both to the unit, and writes what it finds over them.
 *
 * 'found' with names, 'none' when the unit answered and every scene is
 * unnamed, 'failed' when nothing could be read (an older computer app, a unit
 * that did not answer). Only a real answer replaces what is on the tiles.
 */
export async function rereadSceneNames() {
  if (device.vp4Here?.()) return rereadVp4SceneNames()
  const number = state.preset?.number
  if (!Number.isInteger(number) || number < 0) return 'failed'
  device.freshSceneNames?.()
  const slug = state.deviceSlug
  const era = unitEra
  const names = await namesOfLoaded(number, undefined, true)
  /* Read for a unit that has gone since (startClean): nothing was read for this one. */
  if (!sameUnit(slug, era)) return 'failed'
  if (names === null || state.preset?.number !== number) return 'failed'
  if (!names.some((n) => n)) return 'none'
  set({ sceneNames: names })
  rememberSceneNames(device.nameOwner(slug), number, names)
  device.keepSceneNames(slug, number, names)
  logDebug('scenes', `re-read the scene names for ${number} off the unit`)
  return 'found'
}

/*
 * A VP4'S, READ AGAIN: its chain, which carries them off the one record a VP4
 * is read by (vp4ScenesFor), and nothing else. Not kept on the phone or the
 * computer under the preset's number, as the others are: a VP4 cannot say
 * which preset it is on, so a number is only the one this phone last picked.
 */
async function rereadVp4SceneNames() {
  const number = state.preset?.number ?? null
  const read = await refreshBlocks({ quiet: true }).catch(() => false)
  /* Unknown now is still this read: the VP4 changed preset by itself, and its record named the one it is on (vp4NameFor). */
  const now = state.preset?.number ?? null
  if (!read || (now !== number && now !== null)) return 'failed'
  const names = device.vp4SceneNames?.()
  if (!names) return 'failed'
  logDebug('scenes', 're-read a VP4’s scene names off its record')
  return names.some((n) => n) ? 'found' : 'none'
}

/**
 * The scene names without asking the unit: this phone's disk first, then the
 * computer's store. True when the computer had them, in which case the dump
 * is not needed at all.
 *
 * "When you switch preset, it takes about 5 to 10 seconds for the scene names
 * to load." That was the summary read, a preset dump, queued behind the chain
 * read, another dump. Names hardly ever change, so what was read last time
 * goes on the tiles at once and the slow read only runs when nobody has them.
 */
export async function quickSceneNames() {
  const number = state.preset?.number
  if (!Number.isInteger(number) || number < 0) return false
  /* A unit that handed the names over with the scene has already answered,
     and fresher than any copy: nothing to fetch and no dump to run. */
  /* Not the ones this phone put up on the tap: those are its own copy, and
     the computer's store is still asked. */
  if (state.sceneNames !== earlyNames && (state.sceneNames || []).some((n) => (n || '').trim())) return true
  const slug = state.deviceSlug
  const era = unitEra
  const owner = device.nameOwner(slug)
  const kept = await recallSceneNames(owner, number)
  if (kept.length && state.preset?.number === number) set({ sceneNames: kept })
  /* Kept for the unit this started on: another since (startClean) is not given them, and they come down again. */
  if (!sameUnit(slug, era)) {
    if (kept.length && state.sceneNames === kept) set({ sceneNames: [] })
    return false
  }
  /*
   * Over Bluetooth there is no computer's store to ask, and what this phone
   * kept IS the record. "It doesn't have to constantly be rereading them once
   * it reads them once, it can go off the remembered names unless they hit
   * refresh." A preset whose names are kept is not read again.
   */
  if (viaBluetooth()) return (kept.length > 0 || (await sceneNamesKnown(owner, number))) && state.preset?.number === number
  let held = null
  try {
    held = await device.storedSceneNames(slug, number)
  } catch {
    held = null
  }
  if (!held || state.preset?.number !== number || !sameUnit(slug, era)) return false
  set({ sceneNames: held })
  rememberSceneNames(owner, number, held)
  return true
}

/**
 * AND AGAIN IN A MOMENT, when the computer is still reading them.
 *
 * "It's not showing the scene names." On an AM4 the phone cannot read them at
 * all: they are only in a full preset dump, which the host will not run for a
 * phone. The computer app can, and does, the moment the preset changes — then
 * files them where the phone looks (storedSceneNames). But that dump takes a
 * few seconds, and the phone looked once, straight away, found nothing, and
 * never looked again: numbered tiles for a preset whose scenes were named on
 * the unit's own screen.
 *
 * So, while the tiles have no names and this is still the preset, the
 * computer's store is asked again a few times. One small read each, no unit
 * involved, and it stops the moment names arrive or the preset changes.
 */
export const COMPUTER_NAMES_AFTER_MS = [4000, 9000, 18000]

const named = () => (state.sceneNames || []).some((n) => (n || '').trim())

/* The preset change whose names are being followed, and when its last ask is due. */
let following = null
/*
 * The preset change whose own read said every scene is unnamed. The computer
 * files a preset's names only when one exists, so for such a preset its store
 * answers "not found" at every ask: the follow is not made for it. Keyed to
 * the preset change and the unit, so a later visit, or another unit, whose
 * read does not answer (a stale copy, an AM4's failed read, an older
 * computer app) is followed as before.
 */
let unnamedAt = null
const visitKey = (number) => `${presetRun}:${unitEra}:${keyFor(number)}`

function followComputerNames() {
  const number = state.preset?.number
  /* Over Bluetooth there is no computer to have them: every ask was refused. */
  if (viaBluetooth()) return
  if (!Number.isInteger(number) || named()) return
  /* Two passes over one preset change (the settled read, and a pull-down
     landing meanwhile) are one follow, not two sets of asks in one millisecond. */
  const key = `${presetRun}:${keyFor(number)}`
  if (following?.key === key && Date.now() < following.until) return
  if (unnamedAt === visitKey(number)) return
  following = { key, until: Date.now() + COMPUTER_NAMES_AFTER_MS[COMPUTER_NAMES_AFTER_MS.length - 1] }
  /* The unit they are followed for: another since is not asked for this one's (startClean). */
  const slug = state.deviceSlug
  const era = unitEra
  for (const wait of COMPUTER_NAMES_AFTER_MS) {
    setTimeout(async () => {
      if (state.preset?.number !== number || named()) return
      if (!sameUnit(slug, era)) return
      let held = null
      try {
        held = await device.storedSceneNames(slug, number)
      } catch {
        held = null
      }
      if (!held || state.preset?.number !== number || named() || !sameUnit(slug, era)) return
      set({ sceneNames: held })
      rememberSceneNames(device.nameOwner(slug), number, held)
      logDebug('scenes', `the computer had the scene names for ${number} after ${wait / 1000}s`)
    }, wait)
  }
}

export async function refreshBlocks({ quiet = false } = {}) {
  /*
   * ONE READ AT A TIME, HOWEVER MANY TIMES WE ARE ASKED — and this is the
   * reason the whole app felt slow.
   *
   * "App is very laggy especially on the set list screen." The log said why,
   * and it was nothing to do with setlists:
   *
   *   23:02:50.187 [wire] GET /preset/blocks — 2878ms
   *   23:02:50.748 [wire] GET /preset/blocks — 3123ms
   *   23:03:00.265 [wire] GET /preset/blocks — 3219ms
   *
   * Three of the same slow read, two of them half a second apart. The unit
   * emits an event per change, `handleEvent` asked for the chain on each one,
   * and every one of those asks is a preset dump down a serial port with a
   * relay in front of it — one at a time, in a queue. A preset change that
   * fires six events puts twenty seconds of reading in front of the next thing
   * anybody presses, on any screen. That is what "laggy" was.
   *
   * So: while one is in flight, another ask does not queue. It notes that the
   * answer now on its way is already out of date and asks ONE more time when
   * that lands — once, no matter how many asks arrived meanwhile. The last read
   * is still the true one, which is the only thing that has to stay true.
   */
  if (blocksInFlight) {
    blocksAgain = true
    return blocksInFlight
  }
  blocksInFlight = readBlocks(quiet)
  syncChainBusy()
  try {
    return await blocksInFlight
  } finally {
    blocksInFlight = null
    syncChainBusy()
    if (blocksAgain) {
      blocksAgain = false
      /* Quiet: the chain on screen is a moment old, not missing, and flipping
         it to 'reading' would blank a row of buttons somebody is aiming at. */
      refreshBlocks({ quiet: true })
    }
  }
}

/** Whether a chain read is on the wire, and whether one more is owed after it. */
let blocksInFlight = null
let blocksAgain = false
/* The preset was loaded again, and the next chain that lands carries the new
   bufferRev with it — one change, so an open panel remounts once, not twice. */
let bufferOwed = false

/*
 * THE NAME OF THE PRESET A VP4 IS ON, onto the preset on screen. A VP4
 * cannot say which preset it is on (GET /preset is its quiet refusal), so
 * nothing else ever names it: the bar said "Untitled" at the start and "…"
 * for good after any pick. The record its chain comes from carries the name,
 * so the chain read puts it up. Only onto the preset that read was for, or
 * onto none at the start. null when there is nothing to change.
 *
 * And onto its place only when nothing can have moved the VP4 since this
 * phone put it there (lib/vp4-safety vp4RecordNames, the browser's rule too):
 * the first read after this phone's own Program Change landed (vp4Owed), or
 * while the name up is only a stand-in. A later read naming another preset
 * is the VP4's own footswitch: the name goes up with the place unknown. It
 * was "PRESET 004 B1 / Fuzz Wall" over a B1 that holds Edge of Breakup, and
 * the list said B1 was Fuzz Wall.
 */
function vp4NameFor(number) {
  const name = device.vp4PresetName?.()
  const p = state.preset
  const said = vp4RecordNames(p, number, name, vp4Owed)
  /* The first read after the landing has come: from here on, a different name is the VP4's own doing. */
  if (name && Number.isInteger(number) && number === vp4Owed && (p?.number ?? null) === number) vp4Owed = null
  if (!said) return null
  if (said.place === null && Number.isInteger(p?.number)) {
    logDebug('preset', `the VP4's record names "${said.name}", not the preset this phone put on ${vp4PresetCode(p.number) || p.number}: it changed preset by itself, so its place is unknown now`)
  }
  return { ...(p || {}), number: said.place, name: said.name, empty: false, pending: false }
}

/*
 * The place this phone's own Program Change last landed on, until the first
 * read of the VP4's record after it (vp4NameFor). null otherwise.
 */
let vp4Owed = null
/*
 * Moved at every preset tap and every answer to one, and the selects still
 * in the air: a chain read that was on its way across either may carry the
 * record of the preset being left, so it names nothing (vp4ReadFresh).
 */
let vp4Era = 0
const vp4Selecting = new Set()
const vp4ReadFresh = (era) => era === vp4Era && vp4Selecting.size === 0

/*
 * AND ITS SCENE NAMES, off the same record, by the same rule: only onto the
 * preset that read was for, or onto none at the start. The scene buttons
 * said 1 to 4 over scenes the player had named — the names were asked for
 * again by routes a VP4 has none of (device.vp4SceneNames). null when there
 * is nothing to change.
 */
function vp4ScenesFor(number) {
  const names = device.vp4SceneNames?.()
  if (!names) return null
  const p = state.preset
  if (p && p.number !== number) return null
  const now = state.sceneNames || []
  if (names.length === now.length && names.every((n, i) => n === (now[i] || ''))) return null
  return names
}

/*
 * A CHAIN THAT COULD NOT BE READ IS ASKED FOR AGAIN BY ITSELF, WHERE THE PHONE
 * ASKS AN AM4 ITSELF (its Bluetooth adapter or its USB cable).
 *
 * "50% of the time you still get non-response ... It gets confusing" (a
 * customer's AM4 through a WIDI Jack, 24 December 2026), with a picture of
 * the chain editor under "The unit didn't answer when we asked what's in this
 * preset, so these are whatever it last told us." Nothing asked again: that
 * stood until the next preset or a pull down.
 *
 * So it is asked again a second later, then after longer and longer waits,
 * for as long as nothing has read it. THE FIRST MISS IS NOT SAID: the screen
 * goes on saying the chain is being read, which it is. The second is, once
 * (`chainMisses`), and one that lands takes the words down again. Through a
 * computer, and on every other unit, a failed read is what it always was.
 */
export const CHAIN_AGAIN_MS = [1000, 2500, 5000, 10000, 20000]
let chainAgainTimer = null
let chainMisses = 0
let chainFault = null
function chainAgainOver() {
  clearTimeout(chainAgainTimer)
  chainAgainTimer = null
  chainMisses = 0
  chainFault = null
}
/** Whether a chain that could not be read is asked for again by itself here. */
export const chainAsksAgain = () => bluetoothAm4()
/** One more miss: how many running, or 0 where it is not asked again by itself. */
function chainMissed() {
  if (!bluetoothAm4()) return 0
  chainMisses += 1
  chainAgainSoon()
  return chainMisses
}
function chainAgainSoon() {
  clearTimeout(chainAgainTimer)
  chainAgainTimer = setTimeout(() => {
    chainAgainTimer = null
    syncChainBusy()
    /* Read since, or another read is on its way, and its own miss would bring this back. */
    if (!chainMisses || !bluetoothAm4() || presetBusy() || chainWrites || blocksInFlight || gridTimer !== null) return
    /* The adapter away, or an AM4 gone quiet: nothing is asked of it until it is back, and this looks again then. */
    if (linkIsDown() || state.unit === 'silent' || state.unit === 'missing') return chainAgainSoon()
    /* The tiles are another preset's: the whole read of this one, as after a preset change. */
    if (otherPresetsChain()) readChainAndNames().catch(() => {})
    else refreshBlocks({ quiet: true }).catch(() => {})
  }, CHAIN_AGAIN_MS[Math.min(chainMisses, CHAIN_AGAIN_MS.length) - 1])
  syncChainBusy()
}

async function readBlocks(quiet) {
  /* A chain up from memory is this preset's already; the read confirms it quietly. */
  if (!quiet && state.chainKnown !== state.preset?.number) set({ chain: 'reading' })
  const key = chainKey()
  /* Which preset these are, for the screens: see chainViewOf. */
  const number = state.preset?.number
  /* Which preset tap this read went out under: see vp4ReadFresh. */
  const era = vp4Era
  try {
    /*
     * One read, two lists. The unit is asked once — it is a slow read and the
     * relay is one channel — and each screen is handed the blocks it is for.
     * See device.presetBlocks for why the two differ.
     */
    const gen = followGen
    const asked = boostAsked()
    const all = await device.presetBlocks()
    chainRead = { key, at: Date.now(), gen }
    lastRead = { key, all, asked }
    /* Read after all (chainMissed): the words about it go, and only those. */
    if (chainFault !== null && state.error === chainFault) set({ error: null, errorLink: false })
    chainAgainOver()
    /* Not while the copy they came out of is still to be judged, or is being
       waited out as another preset's: up at once, they were the last song's
       tiles, live, under this song's name for a whole round trip. */
    const held = judging === number || (staleTimer !== null && !staleOwn)
    /*
     * And never over a chain up from memory, by a read that may not be its
     * preset's: one for the preset this phone has since left, or one whose
     * copy is still to be judged. The known chain stays until a read that is
     * this preset's replaces it (see markJudged).
     */
    const known = state.chainKnown
    if (Number.isInteger(known) && known === state.preset?.number && state.chainFor === known && (held || number !== known)) {
      if (number === known) chainForBefore = state.chainFor
      set({ chain: 'ok' })
      return true
    }
    const patch = { allBlocks: all, blocks: device.stageBlocks(all), chain: 'ok' }
    if (!held) {
      patch.chainFor = Number.isInteger(number) ? number : null
      patch.chainKnown = null
      /* A VP4's name rides on the record this chain came from (device.vp4PresetName): see vp4NameFor. */
      /* Not off a read that was on its way across a preset tap or its answer: see vp4ReadFresh. */
      const fresh = vp4ReadFresh(era)
      const named = fresh ? vp4NameFor(number) : null
      /* And its scene names: see vp4ScenesFor. Read before the name goes up: they are for the same preset. */
      const scenes = fresh ? vp4ScenesFor(number) : null
      if (named) {
        patch.preset = named
        /* A VP4 that moved by itself: this chain is the preset it is on, wherever that is. */
        if (named.number === null) patch.chainFor = null
      }
      if (scenes) patch.sceneNames = scenes
    }
    if (bufferOwed) {
      bufferOwed = false
      patch.bufferRev = state.bufferRev + 1
    }
    chainForBefore = state.chainFor
    set(patch)
    /*
     * And an AM4 amp's boost: it comes with the chain (takeBoost), or from a
     * computer app older than 3.0.88 is read straight after, out of the copy
     * this read was made from. Not while another preset picked since is
     * still loading (loadWaits), and not over a boost tapped since the last
     * scene or preset sent (refreshBoost).
     */
    if (!held) boostFrom(all, asked)
    /* A pedal the AM4 never answered for (lib/bleWire am4Placed), asked again and again: it shows what it did, and is asked once more in a moment. */
    if (all.some((b) => b.unsure === true)) sceneStateSoon()
    return true
  } catch (err) {
    // The last chain stays on screen. It is the best thing anyone knows, and a
    // row of buttons vanishing mid-song is worse than a row that is a moment
    // out of date and says so.
    /* Said in the log as well as on screen: "Chain — out of date" and the
       note under it used to be the only record that this read failed. */
    logDebug('chain', 'the chain could not be read — buttons kept from the last read', err.message)
    const misses = chainMissed()
    if (misses === 1) return false
    /* Not a chain up from memory, though: unconfirmed, it is not kept up as
       this preset's past a read that could not say so. The cards, and a way
       to ask again, as for a preset never read. */
    const unconfirmed = state.chainKnown === number && state.preset?.number === number
    /* Said once, however often it is asked again (chainMissed). */
    const said = misses > 2 ? {} : faultFrom(err)
    if (misses === 2) chainFault = said.error ?? null
    set({ chain: 'failed', ...said, ...(unconfirmed ? { chainKnown: null, chainFor: null } : {}) })
    return false
  }
}

/* ---------------------------------------------------------------- */
/* Writes                                                            */
/* ---------------------------------------------------------------- */

/**
 * Show it, send it, and put it back if the unit says no.
 *
 * `revert` is captured before the optimistic change rather than rebuilt after
 * the failure: rebuilding it re-derives from a state that has already moved,
 * which is how a refused bypass once restored a chain that never existed.
 */
/*
 * `air` is this press among the others of its control still in the air
 * (relay-rules pressesInTheAir): `control`, `before` (what this control
 * showed before the press), `shows()` (whether the screen still shows what
 * was pressed) and `undo(before)` (that put back, as a patch).
 */
async function optimistic(patch, revert, send, air) {
  const card = linkCard()
  const press = inTheAir.press(air.control, air.before)
  /* A new press answers an old dropped tap's note as it answers the card: its own outcome is the news now. */
  set({ ...patch, error: null, errorLink: false, dropped: null })
  try {
    await send()
    inTheAir.landed(press)
    return true
  } catch (err) {
    const from = inTheAir.failed(press)
    /*
     * Dropped for a newer press of the same control (relay-rules
     * newestPresses): that press owns the tile and the news now, so nothing
     * is put back over it and nothing is said. Put back, this tile's `revert`
     * is the scene before both presses, under a unit on the newer one.
     */
    if (err?.overtaken) return false
    if (mayHaveLanded(err)) unsure = true
    /*
     * PUT BACK ON WHAT THE UNIT IS ON. A newer press of this control in the
     * air owns the tile: nothing. One that never left goes back on this
     * control alone — never the whole row as it was when it was pressed,
     * over a pedal that landed since — and to before the oldest press of it
     * the unit never took, when there were several in one drop; and only
     * while the tile still shows this press. A no from the unit to a press
     * alone puts back what it always did.
     */
    const back = !from ? {} : from === press && !err?.notSent ? revert : air.shows() ? air.undo(from.before) : {}
    set({ ...back, ...faultFrom(err), ...keptOver(err, card) })
    return false
  }
}

/* Every control's presses still in the air, for what a failed one puts back: see optimistic. The preset's are presetPresses, below. */
const inTheAir = pressesInTheAir()
const same = (b) => b

/*
 * THE PRESETS STILL ON THEIR WAY, OLDEST FIRST, FOR THE NEWEST ONE'S REFUSAL.
 *
 * Two quick Nexts are two presets, and the second can be refused or dropped
 * (the unit's no, a VP4's "Tap it again", a request the relay lost) while
 * the first is still on its way, or after it landed. The second's put-back
 * walked the presses in the air (inTheAir) back to the first, which had not
 * landed yet, and put up the preset from before BOTH: 12 on Play, live,
 * while the unit loaded 13, and the first's landing then put nothing up, no
 * longer being the newest. A pedal tapped then went out by 12's effect ids,
 * and a VP4, which cannot say which preset it is on, never corrected it.
 * The other way round, the first landed and then the second refused, 13
 * went back up, but nothing ever read it: its name, its scene and its
 * pedals stayed unread. Now the newest press's refusal asks this list first
 * (olderPress):
 *
 *   - an older press still on its way is handed the screen back, as it was
 *     while it was the newest, under a new run (its `adopt`), so its own
 *     landing puts its preset up and its own refusal puts back what was
 *     before it;
 *   - one that landed while the refused press was in the air is where the
 *     unit is: it goes back up, and the settled read asks the unit and reads
 *     its name, scene and chain there, as its own landing would have.
 *
 * Only when neither is so does the refusal put back what was up before it.
 * Nothing more is sent: no select again, nothing to the unit at all, only
 * the reads a landing makes. Each landing counts (presetLandings), so one
 * that landed before the refused press was made is not taken for news,
 * unless its own reads were cut short by the next press before they got as
 * far as the settled read (`armed`): then nothing would ever read it. A
 * press the computer could not say landed (a VP4's unseen, one overtaken
 * elsewhere) is not where the unit is, and is passed over. The browser keeps
 * the same list (src/lib/deviceState.js presetPresses), as yet without
 * `armed`, `back` or `whileNewest`.
 *
 * WHAT GOES BACK UP IS KEPT ON THE LIST TOO (`back`): the screen at the
 * press's own tap, until an older press just before it is refused, whose
 * own `back` it takes then (refusedPress), since the unit never left what
 * was up before that one either. An older press handed the screen gets it
 * as it was at the tap of the press that took over from it, which is when
 * it was the newest (`whileNewest`, kept on it at that tap). So three quick
 * Nexts, 13 to 15: 14 refused, then 15, and the screen is 13's, never 14's,
 * a preset nothing loaded; and 13, then 15, then 14 refused, and 14 puts
 * back the 12 from before 13, not 13's blank name. It is the walk
 * relay-rules pressesInTheAir makes for the other controls, kept here for
 * the preset because an older press handed the screen has to put back, in
 * its turn, what was before it.
 */
let presetPresses = []
let presetLandings = 0
/* The press whose screen is up: the newest, or one handed the screen back since. */
let newestPress = null

function pressPreset(record) {
  /* What is up now is that one's screen, as it was while it was the newest: for a refusal that hands it back. */
  if (newestPress) newestPress.whileNewest = record.back
  newestPress = record
  /* Nothing older than the last landing matters any more, nor anything that failed or is unsure: a failed one's `back` is on the press after it already. */
  let floor = -1
  presetPresses.forEach((r, i) => {
    if (r.state === 'landed') floor = i
  })
  presetPresses = presetPresses.filter((r, i) => i >= floor && (r.state === 'air' || r.state === 'landed'))
  presetPresses.push(record)
}

/* Refused or dropped: the presses after it, up to the first not refused too, put back what it would have. */
function refusedPress(record) {
  record.state = 'failed'
  for (let i = presetPresses.indexOf(record) + 1; i > 0 && i < presetPresses.length; i += 1) {
    presetPresses[i].back = record.back
    if (presetPresses[i].state !== 'failed') break
  }
}

/* The newest older press still on its way, or the one that landed since `landingsThen` (or that nothing has read), or null. */
function olderPress(record, landingsThen) {
  for (let i = presetPresses.indexOf(record) - 1; i >= 0; i -= 1) {
    const r = presetPresses[i]
    if (r.state === 'air') return r
    if (r.state === 'landed') return r.landing > landingsThen || !r.armed ? r : null
  }
  return null
}

/**
 * A rig write for a tool of several steps, which must STOP at a step that
 * did not go.
 *
 * The writes here never throw: a tap that was refused, dropped at its
 * deadline or said no to resolves false, and the screen says why. That is
 * right for a tile, and wrong for Copy a scene, which goes to one scene,
 * reads it, goes to the other and writes what it read. With its first switch
 * dropped — "a scene tap that can't get through is dropped", 13 October 2026
 * — the read after it waited for the link and read whatever scene the unit
 * was really on, and that scene's pedals were written onto the target and
 * called a success. So false becomes a throw here, in the words the screen
 * gave it, and the copy stops there and says so, as the browser's does
 * (its writes throw).
 */
export const WRITE_DID_NOT_GO = 'That change did not reach the unit.'
export function orStop(write) {
  return async (...args) => {
    const was = state
    if ((await write(...args)) !== false) return true
    /* Only what this write put there: a write turned away before it was tried leaves the store as it was, and an older note is not its reason. */
    const said = state !== was ? state.dropped || state.error : null
    throw Object.assign(new Error(said || WRITE_DID_NOT_GO), { notSent: state !== was && Boolean(state.dropped) })
  }
}

/*
 * `at` is when the player pressed, for the deadline (relay-rules
 * TAP_DEADLINE_MS): now, from a tile, or the moment the phone heard a tap
 * from the watch, which can be a second after the wrist. The same write
 * from a setlist song after its preset has loaded is stamped then, and is
 * bound the same way: a song's scene that would land late is not sent late.
 */
export function writeScene(index, at = Date.now()) {
  if (refusedNow(`scene ${index + 1}`)) return Promise.resolve(false)
  const deadline = tapDeadline(at)
  const was = state.sceneIndex
  expect('sceneIndex', index)
  /* The computer announces this scene straight back; that announcement is
     this tap, not news, and the read below is the only one it costs. */
  const token = owe('scene', index)
  const air = { control: 'scene', before: { sceneIndex: was }, shows: () => state.sceneIndex === index, undo: same }
  return optimistic({ sceneIndex: index }, { sceneIndex: was }, async () => {
    try {
      /* A scene sent after a boost tap: the boost may be read again (boostHeld). */
      boostHeld = null
      await device.setScene(index, { deadline })
      restamp(token)
    } catch (err) {
      disown(token)
      if (!err?.answeredGarbled) throw err
      /*
       * ANSWERED, BUT GARBLED, AND NOT ASKED AGAIN PAST ITS DEADLINE (see
       * retry.js). Not a no: the unit took the scene, most likely, and it is
       * what came back that was garbled. So the tile is not put back on the
       * word of it, and the codec's words are not shown. Where the unit is is
       * read now, and the tile follows that, whichever scene it says.
       */
      logDebug('write', `scene ${index + 1}: its answer came back garbled past its deadline; reading where the unit is`)
      await refreshScene()
    }
    /* The tiles are the last preset's, its read having failed: the new
       scene's states laid over them would light the wrong song's blocks. */
    if (otherPresetsChain()) {
      chainSoon(() => readChainAndNames())
      return
    }
    // Bypass states belong to the scene, so the chain on screen is about the
    // one we just left until this comes back. A scene moves no block, so this
    // is the small status read, not a dump of the whole preset -- see
    // device.sceneState for what the dump did here.
    await refreshSceneState()
  }, air)
}

/**
 * Re-read each block's bypass and channel and lay them over the chain on
 * screen. Falls back to the full read only when the computer cannot answer
 * the small one at all, so an older Mac still gets the right picture, just
 * slower.
 *
 * NOT when the unit simply did not answer it in time. That happens most while
 * the unit is busy switching, and turning the one small read into a dump of
 * the whole preset at that moment is the drop this read exists to avoid. The
 * tiles keep what was sent; the next status read puts them right.
 */
export async function refreshSceneState() {
  /* This read answers for any retry still waiting. */
  clearTimeout(sceneRetryTimer)
  sceneRetryTimer = null
  let states = null
  const asked = boostAsked()
  try {
    states = await device.sceneState()
  } catch (err) {
    if (err?.status === 404 || err?.status === 501) return refreshBlocks({ quiet: true })
    logDebug('chain', 'scene state could not be read; asking once more in a moment', err?.message)
    sceneStateSoon()
    return false
  }
  /* An older computer, which answered with its web page. */
  if (states === null) return refreshBlocks({ quiet: true })
  if (!states.length) {
    sceneStateSoon()
    return false
  }
  layStates(states, asked)
  /* One of them never said, asked again and again (lib/bleWire am4Placed): laid as it was, so it is asked once more. */
  if (states.some((s) => s.unsure === true)) sceneStateSoon()
  return true
}

/*
 * THE STATUS READ ONCE MORE, when the unit was too busy to answer it.
 *
 * A scene tap never changes a bypass or a channel on screen by itself, so a
 * status read that missed left the last scene's on/off and channels under
 * the new scene's number until the next scene or a pull-down. The small read
 * again, a moment later when the switch is done — never the chain. A second
 * miss marks the chain as not followed, so the stage screen reads it when it
 * next appears.
 *
 * WHERE THE PHONE ASKS AN AM4 ITSELF, a few times more, each after a longer
 * wait: nothing announces a pedal there, so one left as the last scene had it
 * stayed lit the wrong way until somebody noticed (the bench, 24 December
 * 2026, over a link that loses one message in ten).
 */
export const SCENE_RETRY_MS = 600
const SCENE_RETRY_AM4_MS = [SCENE_RETRY_MS, 1500, 3000, 6000]
let sceneRetryTimer = null
function sceneStateSoon(turn = 0) {
  clearTimeout(sceneRetryTimer)
  const run = presetRun
  const waits = bluetoothAm4() ? SCENE_RETRY_AM4_MS : [SCENE_RETRY_MS]
  sceneRetryTimer = setTimeout(async () => {
    sceneRetryTimer = null
    if (presetBusy() || run !== presetRun) return
    let states = null
    const asked = boostAsked()
    try {
      states = await device.sceneState()
    } catch {
      states = null
    }
    if (presetBusy() || run !== presetRun) return
    const read = Array.isArray(states) && states.length > 0
    if (read) layStates(states, asked)
    /* All of them said, or a scene tapped meanwhile has this asked again already. */
    if ((read && !states.some((s) => s.unsure === true)) || sceneRetryTimer !== null) return
    if (turn + 1 < waits.length) sceneStateSoon(turn + 1)
    else if (!read) chainRead = null
  }, waits[Math.min(turn, waits.length - 1)])
}

/** A status read, laid over both lists. `asked`: boostAsked() as the read went out. */
function layStates(states, asked) {
  statusIds = new Set(states.map((s) => s.effectId))
  const byId = new Map(states.map((s) => [s.effectId, s]))
  /*
   * On a VP4, a null is "not known", not "as it was". Nothing reads a VP4's
   * on/off, and a scene moves them: the one the player's last tap set belongs
   * to another scene now, so the pedal says nothing again until the next tap
   * (lib/vp4-safety VP4_ON_OFF_UNKNOWN). The browser does the same.
   */
  const vp4 = Boolean(device.vp4Here?.())
  const lay = (b) => {
    const s = byId.get(idOf(b))
    return s ? { ...b, bypassed: vp4 ? s.bypassed ?? null : s.bypassed ?? b.bypassed, channel: s.channel ?? b.channel } : b
  }
  set({ blocks: state.blocks.map(lay), allBlocks: state.allBlocks.map(lay) })
  /*
   * A scene that moved an AM4's amp to a channel whose boost is not known
   * (lib/am4-boost): read it, where the answer did not bring it.
   */
  if (!takeBoost(states, asked) && boostAmp() && !boostFor(state.boost, boostAtNow(), boostAmp())) refreshBoost().catch(() => {})
}

/*
 * Both lists move together, because they are one chain seen by two screens.
 * Toggling a drive on the stage screen and then opening it on the edit screen
 * must not show it still engaged.
 */
const patchBlock = (id, patch) => ({
  blocks: state.blocks.map((b) => (sameBlock(b, id) ? { ...b, ...patch } : b)),
  allBlocks: state.allBlocks.map((b) => (sameBlock(b, id) ? { ...b, ...patch } : b))
})

const asWas = () => ({ blocks: state.blocks, allBlocks: state.allBlocks })

/* One block's press, for what a failed one puts back (see optimistic): that block, and only it. */
const blockNow = (id) => state.allBlocks.find((b) => sameBlock(b, id)) || state.blocks.find((b) => sameBlock(b, id))
const blockAir = (id, field, value) => ({
  control: `${field} ${id}`,
  before: { [field]: blockNow(id)?.[field] },
  shows: () => blockNow(id)?.[field] === value,
  undo: (before) => patchBlock(id, before)
})

/*
 * Not from a tile drawn for another preset. The screens stop drawing those
 * the moment a preset is picked, but a tap already on its way used to land
 * and switch whatever block the NEW preset has under that number. Nothing is
 * sent, and nothing is marked as edited.
 */
const notThisChain = () => !chainActs(chainViewOf(state))
/*
 * A switch on or off may come from an outline's tiles too: their effect ids
 * are this preset's own, out of its own status read (see drawOutline). Only
 * an id the chain on screen holds, though, whichever chain that is — a tap
 * from the last song's tile, still on its way when this song's pedals went
 * up, is not one of this preset's.
 */
const notSwitchable = (id) => !chainSwitches(chainViewOf(state)) || !state.allBlocks.some((b) => sameBlock(b, id))

/**
 * Whether this preset's own chain, as it is on screen, has a block switched
 * off: true or false, and null where it cannot say (the chain is another
 * preset's, or does not hold the block, or the scene's own on and off is
 * still owed: a status read that missed after a scene change is asked again
 * a moment later, `sceneRetryTimer`, and until it lands the on and off on
 * screen is the last scene's). By the rule a switch is sent by
 * (`notSwitchable`), so where this answers, writeBlockBypass is not refused
 * for the chain. A read: nothing is sent and nothing is marked as edited.
 */
export const blockIsOff = (id) => (notSwitchable(id) || sceneRetryTimer !== null ? null : blockNow(id)?.bypassed === true)

/*
 * A PEDAL SET ON OR OFF: the Apple Watch's pedals (lib/watchBridge comes here
 * by this name, with the state the wrist asked for) and every pedal of Play's
 * but an AM4's amp. On an AM4 the amp's pedal is its boost and never turns
 * the amp off (lib/am4-boost): from here that is the boost the wrist asked
 * for, `bypassed` false for Boost on, sent as it is, so a message the watch
 * sends twice is the same boost twice. Play's own amp tile toggles it, and
 * calls tapBoost. Every other pedal, and every pedal of every other unit, is
 * switched on or off as it always was.
 *
 * The block's own page in Edit, and Copy a scene, switch the block itself,
 * the AM4's amp included: they call writeBlockBypass.
 */
export function writeBypass(id, bypassed, at = Date.now()) {
  if (ampPedal(pedalSlug(), blockNow(id))) return tapBoost(id, at, bypassed === true || bypassed === false ? !bypassed : undefined)
  return writeBlockBypass(id, bypassed, at)
}

/** Engage or bypass the block itself, whatever it is: Edit's block page, and Copy a scene. */
export function writeBlockBypass(id, bypassed, at = Date.now()) {
  if (notSwitchable(id)) return Promise.resolve(false)
  if (refusedNow(`block ${id} ${bypassed ? 'off' : 'on'}`)) return Promise.resolve(false)
  const deadline = tapDeadline(at)
  const was = asWas()
  noteEdited()
  /*
   * The computer announces a bypass as a change to the chain, which it is
   * not: a block switched on or off has not moved. Read as news, that was a
   * whole preset dump after every effect tap, while the unit was switching.
   * The tile is already showing what was sent, so this costs no read at all.
   */
  const token = owe('grid')
  const air = blockAir(id, 'bypassed', bypassed)
  return optimistic(patchBlock(id, { bypassed }), was, async () => {
    try {
      await device.setBypass(id, bypassed, { deadline })
    } catch (err) {
      disown(token)
      throw err
    }
    restamp(token)
  }, air)
}

export function writeChannel(id, channel, at = Date.now()) {
  if (notThisChain()) return Promise.resolve(false)
  if (refusedNow(`block ${id} channel ${channel}`)) return Promise.resolve(false)
  const deadline = tapDeadline(at)
  const was = asWas()
  noteEdited()
  const air = blockAir(id, 'channel', channel)
  /*
   * An AM4 amp's boost is the channel's own, so on the new channel it is
   * unknown (lib/am4-boost), and it is NOT read here: the computer threw its
   * copy of the preset away when it wrote the channel, so the read would be a
   * dump of the whole preset straight after a channel swap, which is when
   * ForgeFX heard dumps glitch an AM4's sound (FORGEFX-25). The next chain
   * read reads it, at the next scene or preset; a tap before that reads first.
   */
  return optimistic(patchBlock(id, { channel }), was, () => device.setChannel(id, channel, { deadline }), air)
}

/* ---------------------------------------------------------------- */
/* An AM4's amp pedal: its boost                                      */
/* ---------------------------------------------------------------- */

/*
 * ON AN AM4 THE AMP'S PEDAL IS ITS BOOST (lib/am4-boost, the browser's rule
 * too). The switch is read after every chain read, which the computer answers
 * out of the copy it made for that chain read, and after a status read that
 * moved the amp to a channel whose boost is not known; and after nothing
 * else: never on a timer, never after a channel change (the computer has
 * just thrown its copy away), and never after a tap, whose read-back would be
 * a whole dump of the preset (the write throws the copy away). Over Bluetooth
 * it is not read at all: there is no read for it yet.
 */
/* And not while another computer, or another unit, is still being found: the read would go to a unit that has not said it is an AM4 (tapBoost's BOOST_WAIT). */
const readsBoost = () => unitSettled && isAm4(state.deviceSlug) && !viaBluetooth()
/* The unit the pedals on screen are judged by: the live one, or while the computer says none is there, the last real one (lib/am4-boost pedalUnit). */
export const pedalSlug = () => pedalUnit(state.deviceSlug, realUnit)
/* The AM4 amp on screen whose pedal is its boost, or null. */
const boostAmp = () => {
  const amp = blockNow(AMP_BOOST.eid)
  return ampPedal(pedalSlug(), amp) === 'boost' ? amp : null
}
/* Which load of which preset, on which unit through which computer, a boost is kept for (lib/am4-boost boostAt). */
const boostAtNow = () => boostAt(unitEra, presetRun, state.preset?.number)
/** What the AM4 amp's pedal shows now, the watch's picture included: see lib/am4-boost boostState. */
export const boostNow = () => boostState(state.boost, boostAtNow(), boostAmp())
/** The load key Play's tile is drawn with (lib/am4-boost pedalBoost): moved by another unit or computer, and by every preset load. */
export const boostKey = () => boostAtNow()

let boostInFlight = null
let boostAgain = false
/* Moved by a clean start, a reset and another computer: a read from before any of them lands on nothing. */
let boostEra = 0
/*
 * A BOOST TAPPED IS BELIEVED until the next scene or preset sent after it.
 * The computer answers a boost read out of its copy of the preset, and a copy
 * begun before the tap says the boost the unit had before it: a computer app
 * older than this release keeps the copy of a dump a write crossed, for a
 * moment after it (ForgeFX before 924ecfa), and on any computer a read whose
 * own dump the tap crossed is answered from it. So tap the solo scene, tap
 * Boost during that scene's chain read, and the read after it put Boost off
 * back over a boosted amp. Now, for the load and the channel it was tapped
 * on, a boost tapped is what is shown until a scene or a preset is sent after
 * it: no read of it is asked meanwhile, none answered meanwhile is put over
 * it, and none asked before the tap ever is (`boostPresses`). Held as the
 * very boost the tap put on screen, so whatever replaces that (a failed tap
 * put back, another channel read, another unit) ends it too. And so does
 * anything that says the unit's buffer may have changed without this phone:
 * news of the preset (the same one loaded again from the Mac window, AM4-Edit
 * or the unit, the AM4's own edit watch), another preset found on the unit,
 * the unit read whole again (a reconnect, a unit found again, a pull-down),
 * and Try again. The unit can be back on the stored boost by then, and a tap
 * still believed sent the very boost it had, a tap that changed nothing.
 */
let boostHeld = null
let boostPresses = 0
const heldFor = (at, channel) => boostHeld !== null && state.boost === boostHeld && boostHeld.at === at && boostHeld.channel === channel
/*
 * A preset picked a moment ago, whose chain read has not been asked yet: the
 * unit may still be loading it, and the computer threw its copy away with the
 * select, so a boost read then is a whole preset dump at a unit still loading
 * (PRESET_SETTLE_MS is there to avoid it). Nothing reads the boost then; the
 * chain read after the wait does. A tap on a boost not read yet waits for
 * that read to be over, landed or not (presetBusy, tapBoost).
 */
const loadWaits = () => presetLoads > 0 || settleTimer !== null

/*
 * Read the AM4 amp's boost for the load and channel on screen; one read at a
 * time, and one more if asked meanwhile. Not over a boost tapped since the
 * last scene or preset sent (boostHeld).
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

/*
 * THE BOOST THAT CAME WITH THE PEDALS. The computer app asks an AM4 for its
 * amp's boost beside the amp's on and off (ForgeFX am4.ts #pedals), and says
 * it as the amp's `boost` in the chain and after a scene. Reading it on its
 * own was the amp's whole register after every scene and preset, which an
 * AM4's sound is interrupted by (30 December 2026). True where there is
 * nothing left to read: it was taken, or one tapped since the read went out,
 * or still believed (boostHeld), is what is shown. `asked` is boostAsked()
 * from before the read; the channel is the one the same answer gave.
 */
const boostAsked = () => ({ era: boostEra, run: presetRun, unit: unitEra, number: state.preset?.number, presses: boostPresses })
function takeBoost(list, asked) {
  const amp = readsBoost() ? boostAmp() : null
  const on = amp ? list.find((b) => idOf(b) === idOf(amp))?.boost : undefined
  if (typeof on !== 'boolean' || loadWaits()) return false
  if (asked.era !== boostEra || asked.unit !== unitEra || asked.run !== presetRun || (Number.isInteger(asked.number) && asked.number !== state.preset?.number)) return false
  const at = boostAtNow()
  const channel = amp.channel ?? null
  if (asked.presses === boostPresses && !heldFor(at, channel)) set({ boost: keptBoost(at, channel, on) })
  return true
}

/* The boost out of a chain just read, or read on its own where it is not in there. */
const boostFrom = (list, asked) => {
  if (!takeBoost(list, asked)) refreshBoost().catch(() => {})
}

/*
 * true or false, kept for this load and channel; undefined, with nothing
 * kept, when nothing came back, or what came back is for a load or a channel
 * left since, or a boost was tapped since it was asked, or one tapped is
 * still believed (boostHeld), or it has no Out Boost in it that can be shown.
 * That last is what the computer answers when its read of the preset failed
 * (named and enums both empty, a unit still busy): kept as read, it refused
 * every tap of that load for good. Nothing kept, the next tap reads it again.
 */
async function readBoost() {
  const amp = boostAmp()
  const at = boostAtNow()
  const channel = amp?.channel ?? null
  const era = boostEra
  const presses = boostPresses
  let on
  try {
    on = boostOf(await device.readAmpBoost(boostReadPath()))
  } catch (err) {
    logDebug('chain', 'the amp’s boost could not be read', err?.message)
    return undefined
  }
  if (era !== boostEra || boostAtNow() !== at || (boostAmp()?.channel ?? null) !== channel) return undefined
  if (presses !== boostPresses || heldFor(at, channel)) {
    logDebug('chain', 'the amp’s boost was tapped since the last scene or preset, or while this read was on its way: the tap is shown, not the read')
    return undefined
  }
  if (on === null) {
    logDebug('chain', 'the amp’s boost was read, and said nothing that can be shown: nothing kept, so a tap reads it again')
    return undefined
  }
  set({ boost: keptBoost(at, channel, on) })
  return on
}

/*
 * ONE TAP OF AN AM4'S AMP PEDAL. Never a bypass, and never a blind toggle.
 *
 * `want` is the boost asked for, true for Boost on: the watch says which it
 * wants, and that is sent as it is (writeBypass). Play's own tile leaves it
 * out, and the value sent is the opposite of what the unit said, or of what
 * this phone last sent it, for this load of this preset and this channel:
 *
 *   - The amp itself off in this scene: nothing is sent (its boost could not
 *     be heard, and Play does not turn an amp on), and the words say so.
 *   - Not known yet: read first. Still not known: nothing is sent, and the
 *     words say so. Over Bluetooth there is no read, so the first tap sends
 *     Boost on, as a VP4's unread pedal is turned off by its first tap.
 *   - Known: the other one goes, shown at once and put back if it fails.
 *
 * And nothing at all while the unit is still being found (another computer
 * picked under Which unit, or the launch's roll call, until the new one has
 * said what it is: the write would be held and handed to it, and an FM3's
 * amp takes 150 as another setting altogether), or while the computer says
 * no unit is there.
 *
 * A press like any other: refused while the link is down, bound by the
 * deadline from the press, and marked as unsaved work. The AM4 answers ok:
 * false to writes that landed, so only a throw is a failure.
 */
export async function tapBoost(id, at = Date.now(), want) {
  if (notSwitchable(id)) return false
  if (ampPedal(pedalSlug(), blockNow(id)) === 'other') {
    logDebug('write', `block ${id}: an AM4 amp at another code, whose boost is not known — nothing sent`)
    sayFault(OTHER_AMP_SAYS)
    return false
  }
  if (!boostAmp() || !sameBlock(boostAmp(), id)) return false
  if (refusedNow('amp boost')) return false
  if (!unitSettled) {
    logDebug('write', 'amp boost: the unit is still being found — nothing sent')
    sayFault(BOOST_WAIT)
    return false
  }
  if (unitMissing(state.deviceSlug, realUnit)) {
    logDebug('write', 'amp boost: the computer says no unit is there — nothing sent')
    sayFault(BOOST_NO_UNIT)
    return false
  }
  const deadline = tapDeadline(at)
  /* Where it was pressed: a read first that lands on another load or channel sends nothing. */
  const where = boostAtNow()
  const pressedOn = boostAmp()?.channel ?? null
  let shown = boostNow()
  if (shown === BOOST.ampOff) {
    logDebug('write', 'amp boost: the amp is off in this scene — nothing sent')
    sayFault(AMP_OFF_SAYS)
    return false
  }
  const asked = want === true || want === false
  if (!asked && shown === BOOST.unknown && readsBoost()) {
    /*
     * Not while the preset is still loading, before its chain read is over,
     * landed or not (presetBusy): that read reads the boost with it, and a
     * read now would be a whole dump at a unit still loading (loadWaits).
     */
    if (presetBusy()) {
      logDebug('write', 'amp boost: the preset is still loading, and its boost is read with its chain — nothing read or sent')
      sayFault(BOOST_LOADING)
      return false
    }
    /*
     * Read first. One already on its way is waited for, and no second one is
     * asked for after it: that one would go beside this tap's write, and be
     * answered out of the copy from before it.
     */
    await (boostInFlight || refreshBoost())
    if (boostAtNow() !== where || (boostAmp()?.channel ?? null) !== pressedOn || notSwitchable(id)) {
      logDebug('write', 'amp boost: the preset or the channel moved while its boost was read — nothing sent')
      return false
    }
    shown = boostNow()
    if (shown === BOOST.ampOff) {
      sayFault(AMP_OFF_SAYS)
      return false
    }
    if (shown === BOOST.unknown) {
      logDebug('write', 'amp boost: not known, and could not be read — nothing sent')
      sayFault(BOOST_UNREAD)
      return false
    }
    /* The deadline is the press's, read first or not: a read that took past it (a whole dump on a slow computer) leaves a boost that would land late, and the link drops it, as every late tap is. Said here so the log says why. */
    if (Date.now() > deadline) logDebug('write', 'amp boost: reading it first took past the tap’s deadline, so it is not sent late')
  }
  if (notSwitchable(id) || !boostAmp()) return false
  const on = asked ? want : shown !== BOOST.on
  const channel = boostAmp()?.channel ?? null
  const was = state.boost
  const press = keptBoost(where, channel, on)
  noteEdited()
  const air = {
    control: `boost ${id}`,
    before: { boost: was },
    shows: () => state.boost?.on === on && state.boost?.at === where && state.boost?.channel === channel,
    undo: (before) => before
  }
  /* Believed until the next scene or preset sent (boostHeld). */
  boostHeld = press
  boostPresses += 1
  return optimistic({ boost: press }, { boost: was }, () => device.setAmpBoost(boostRequest(on), { deadline }), air)
}

/**
 * One tap of the tempo.
 *
 * Nothing optimistic here and nothing expected back: a tap is not a statement
 * about where the tempo should end up, it is one beat among several, and the
 * unit works out the BPM from the spacing. The number on screen follows what
 * the unit reports rather than anything this app computed.
 */
/**
 * One tap, and the number that follows it.
 *
 * THE TAP GOES NOW; THE READ-BACK WAITS FOR THE BURST TO END. The unit works
 * the tempo out from the SPACING between taps, so a tap held back by a debounce
 * is a different rhythm, not a late one. And the figure can only be read once
 * tapping has stopped — reading mid-burst answers with the tempo of the taps
 * before this one and puts a stale number on the button still under your thumb.
 *
 * WHY THE PHONE NEEDS THIS AND THE BROWSER GOT AWAY WITHOUT IT FOR LONGER.
 * There is a `tempo` event, and the phone was relying on it entirely: tap, and
 * wait to be told. Over the relay that event is not reliably carried — the same
 * filtering that keeps the tuner's readings at the Mac — so the unit's tempo
 * changed and the screen did not. "Tap tempo isn't changing on the phone screen,
 * but it does update the unit."
 *
 * The event still works where it arrives; this just stops the screen depending
 * on it. The delay is shared with the browser so the two cannot drift.
 */
let reread = null

/** The read after a burst of taps: the tempo the unit settled on, held from then. */
async function readTappedTempo() {
  tempoSetAt = 0
  await refreshTempo()
  tempoSetAt = Date.now()
}

/* When each tap happened, so the tempo they mean can be shown at once rather
   than waited for. Module-level beside `reread` because a burst of taps is one
   rhythm however many screens come and go during it. */
let taps = []
/* Which preset they were tapped on: another song starts another count. */
let tapsOn = null

/*
 * What crosses the network is the NUMBER, not the taps.
 *
 * "Right now after I tap it a few times slowly, it'll send a number and then
 * I'm done tapping and it sends back a different one."
 *
 * Because every press was forwarded as a tap — POST /tempo/tap — and the unit
 * worked the tempo out from the spacing between them AS THEY ARRIVED. That is
 * the thumb's spacing plus whatever the wifi, the relay server and the
 * computer's own queue added to each press, differently each time, and the
 * further apart the taps the more of it accumulates. The unit then reported,
 * correctly, the tempo of what it had actually heard.
 *
 * Nothing at the far end can undo that; the timing is gone by the time it
 * arrives. The only clock that knows the rhythm is the one in the hand. So
 * the gaps are measured here and the answer is SET, with the same call a
 * typed tempo uses. See shared/tempo.mjs.
 *
 * One write in the air at a time, newest number wins — a burst of taps must
 * not queue five writes and have the last one land after the read-back.
 */
/*
 * Each number goes with the deadline of the tap it came from (tempoSender
 * hands `send` the moment it was pushed): one that waited past it behind a
 * write the link could not carry is dropped, not sent seconds after the
 * thumb. `unitBpm` is what the unit is on while the taps run — the figure
 * before the first write of this run, then each one the unit took — so a
 * number that was dropped puts the button back on it: "the tile goes back to
 * what the unit is really on", here the number on Tap.
 */
let unitBpm = null
/*
 * WHAT A UNIT WITH NO TEMPO IS TOLD, in a VP4's own words on one — the
 * browser's TapTempo, word for word. NO_TEMPO names no unit, and it replaced
 * the VP4's sentence the computer's 501 had been turned into (device.js), so
 * the two ends said different things about the same Tap.
 */
const noTempo = (err) => (aboutVp4(err) ? err.message : device.vp4Here?.() ? VP4_NO_TEMPO : NO_TEMPO)
const sendTempo = tempoSender(
  async (bpm, at) => {
    await device.setTempo(bpm, { deadline: tapDeadline(at) })
    unitBpm = bpm
  },
  (err) => {
    /* Taken over by a newer tempo (relay-rules newestPresses): that one owns the number now. */
    if (err?.overtaken) return
    if (err?.notSent && unitBpm != null) set({ bpm: unitBpm })
    set(faultFrom(isUnsupported(err) ? { message: noTempo(err) } : err))
  },
  () => Date.now()
)

/**
 * WHERE TAP SENDS NOTHING, AND WHAT PLAY SAYS FOR IT: the sentence, or ''
 * where Tap is a tap. A unit that has said it has no tempo the app can set;
 * and a VP4 from the first tap, as the browser: no computer app sets one, so
 * nothing is sent to find that out.
 *
 * tapTempo asks this before it counts a tap, and the Apple Watch's Tempo
 * page is told the same answer in its picture (lib/watchBridge), so the
 * wrist never offers a Tap that Play would refuse, and says why in Play's
 * own words.
 */
export const noTapTempo = () => (device.vp4Here?.() || device.refusedAlready('POST', '/tempo') ? noTempo(null) : '')

export async function tapTempo() {
  /* The link down: nothing counted, nothing shown, nothing waiting to go —
     and the read-back of the last burst left to finish. */
  if (refusedNow('tap tempo')) return false
  clearTimeout(reread)
  /* Where Tap sends nothing (noTapTempo, above): say so, send nothing. */
  const no = noTapTempo()
  if (no) {
    set(faultFrom({ message: no }))
    return false
  }
  /*
   * WHAT THE TAPS MEAN, SHOWN NOW AND SENT NOW.
   *
   * "It should change the tempo based on the tap and change the number
   * immediately … you can't even tell the tempo you're tapping at."
   *
   * tempoSetAt is stamped so the ordinary stale-read guard protects this the
   * same way it protects a typed tempo. readTappedTempo clears it deliberately,
   * which is how the unit's own answer gets to win a moment later — and now
   * that answer is the number this sent, so it agrees.
   */
  /* The unit's own range: an AM4 refuses past 250, and a mis-tap is not a tempo. */
  const range = tempoRange(state.deviceSlug, state.capabilities?.via)
  /* "Press Next by accident, then one tap" sent the new song 200, worked out
     from the last song's taps. A new preset is a new count. */
  const on = chainKey()
  if (on !== tapsOn) {
    taps = []
    tapsOn = on
  }
  taps = keepTaps(taps, Date.now(), range)
  const guess = tappedBpm(taps, range)
  if (guess != null) {
    /* The tempo lives in the preset, so a tap is a change to it — and a save
       that dropped the tempo somebody just set would be a save that lied. */
    noteEdited()
    /* Nothing on its way: the unit is on what the button shows now. */
    if (sendTempo.idle) unitBpm = state.bpm
    set({ bpm: guess })
    tempoSetAt = Date.now()
    expect('bpm', guess)
    sendTempo.push(guess)
  }
  /* The read after the burst confirms what the unit ended up on. It waits for
     the last write to land, or it answers about the one before it. */
  reread = setTimeout(function settle() {
    if (!sendTempo.idle) {
      reread = setTimeout(settle, TAP_REREAD_MS)
      return
    }
    readTappedTempo()
  }, TAP_REREAD_MS)
  return true
}

export function writeTempo(bpm, at = Date.now()) {
  if (refusedNow(`tempo ${bpm}`)) return Promise.resolve(false)
  const deadline = tapDeadline(at)
  const was = state.bpm
  noteEdited()
  expect('bpm', bpm)
  tempoSetAt = Date.now()
  const air = { control: 'tempo', before: { bpm: was }, shows: () => state.bpm === bpm, undo: same }
  return optimistic(
    { bpm },
    { bpm: was },
    () =>
      device.setTempo(bpm, { deadline }).catch((err) => {
        throw isUnsupported(err) ? Object.assign(new Error(noTempo(err)), { status: 501 }) : err
      }),
    air
  )
}

/*
 * The demo's tuner, which on a phone was a needle that never moved.
 *
 * "Demo tuner animations." The simulation has had a proper tuner in it the
 * whole time — lib/tunerStream, which holds a note for the life of a ring and
 * only picks a new string coming out of a quiet gap, because a real detector
 * cannot hop mid-note. The browser subscribes to it and animates.
 *
 * The phone never did. Its readings arrive as events off the relay, and in
 * the demo there is no relay to carry them — so the tuner opened, the timer
 * ran, and nothing ever reached the needle. Which is the one screen in the
 * app where "nothing happens" and "it is broken" look identical.
 *
 * So in the demo the phone drives the same stream itself, at the same 400ms
 * the browser polls it, straight into the same handleEvent every real reading
 * goes through. Nothing downstream can tell the difference, which is the
 * point: the tuner screen is being demonstrated, not a second copy of it.
 */
let tunerTimer = null

function stopDemoTuner() {
  if (!tunerTimer) return
  clearInterval(tunerTimer)
  tunerTimer = null
}

function startDemoTuner() {
  stopDemoTuner()
  const source = device.demoTuner?.()
  if (!source) return
  tunerTimer = setInterval(() => handleEvent(source.next()), 400)
}

/*
 * What the unit's own screen did, in the answer to the tuner opening: the
 * phone's Bluetooth wire says `unitTuner`, the computer `screen`. Only the
 * three words the tuner can show something for.
 */
const UNIT_TUNER = ['opened', 'none', 'unknown']
const unitTunerOf = (res) => {
  const said = res?.unitTuner ?? res?.screen
  return UNIT_TUNER.includes(said) ? said : null
}
/* Which press of the tuner this is, so a slow answer to an earlier one is not shown under a later one. */
let tunerPress = 0

/*
 * OPENS OF THE TUNER NOT YET ANSWERED. tunerOn goes up as an open is
 * pressed, long before the unit has it: pressed is not landed, and an open
 * dropped at its deadline, refused or failed puts it back down. So every
 * open is counted from its press until its answer (writeTuner), and a
 * request that has to wait for the link before it can press, as a watch
 * tap that woke the phone does, from the moment it arrives. A close tried
 * a second time waits until none is left, then goes only over a tuner
 * that is not open (lib/watchBridge): never over an open that landed, nor
 * first to the link ahead of one still on its way, and never kept back by
 * one that opened nothing.
 */
let tunerWaiting = 0
/** An open of the tuner is on its way: call what this returns once it has its answer, or never will press. */
export function tunerAskWaits() {
  tunerWaiting++
  let open = true
  return () => {
    if (!open) return
    open = false
    tunerWaiting--
  }
}
/** How many opens of the tuner are on their way, unanswered. */
export const tunerAsksWaiting = () => tunerWaiting

/*
 * THE AM4'S OWN TUNER, KEPT UP ONLY WHILE THIS TUNER IS ON SCREEN.
 *
 * A computer that keeps the AM4's own tuner up until Close does it on a
 * lease, and says how long in the open's answer (`keepMs`): with nobody
 * renewing it, it stops by itself, and the AM4 lets go of its tuner about
 * 15 seconds later, as it always did. Without that, a Close that never
 * arrived (the battery gone flat, the app swiped away, the link gone, a
 * sign-out, which resets this tuner with no close sent) held the AM4 on its
 * tuner, muted, for as long as the computer ran.
 *
 * So this renews it, a few times a lease, for as long as the tuner it was
 * opened for is open and the app has stayed on screen. Once the app goes
 * off screen during it, that is the end for this tuner: a phone in a pocket
 * stops holding the AM4 on its tuner, and coming back does not put the AM4
 * back on its tuner, muted, before Close can be tapped. Opening the tuner
 * again starts it again.
 *
 * Never over Bluetooth, which keeps the AM4's tuner itself, nor to an older
 * computer, whose answer has no `keepMs`: there a renewal would be an open.
 * Each renewal is a tap, so it is dropped rather than sent late, and a Close
 * made after it goes after it. What it answers is not shown.
 */
let tunerKeep = null
let appOnScreen = true
function stopTunerKeep() {
  if (tunerKeep) clearTimeout(tunerKeep.timer)
  tunerKeep = null
}
function keepUnitTuner(press, keepMs) {
  stopTunerKeep()
  if (!appOnScreen || !Number.isFinite(keepMs) || keepMs <= 0) return
  const every = Math.max(1000, Math.floor(keepMs / 4))
  const keep = { timer: null }
  const renew = () => {
    if (tunerKeep !== keep) return
    if (press !== tunerPress || !state.tunerOn) return stopTunerKeep()
    device.renewTuner({ deadline: tapDeadline() }).catch(() => {})
    keep.timer = setTimeout(renew, every)
  }
  keep.timer = setTimeout(renew, every)
  tunerKeep = keep
}

/** Whether the app is on screen, as the link hears it from the phone: gone off it, the tuner's keep stops for good. */
export function setOnScreen(on) {
  appOnScreen = on !== false
  if (!appOnScreen) stopTunerKeep()
}

/**
 * Turn the tuner on or off.
 *
 * The flag goes down before the request, not after: a tuner the unit refuses to
 * start must not leave a screen waiting for readings that are never coming.
 *
 * OPENING IS A TAP; CLOSING NEVER IS. A tuner that cannot open in time is
 * dropped like a scene. A close is never refused and never given a deadline:
 * the tuner mutes the unit, and a close that was dropped would leave it
 * muted on its tuner screen. It goes the way it always went.
 */
export async function writeTuner(on, at = Date.now()) {
  if (on && refusedNow('tuner on')) return false
  const press = ++tunerPress
  const card = linkCard()
  stopTunerKeep()
  otherTunerSaid = false
  set({ tunerOn: on, tuning: on ? state.tuning : null, unitTuner: null, tunerAnswered: false, error: null, errorLink: false, dropped: null })
  if (!on) stopDemoTuner()
  /* An open is on its way until its answer, whatever tunerOn says meanwhile (tunerAskWaits). */
  const answered = on ? tunerAskWaits() : () => {}
  try {
    const res = await device.setTuner(on, on ? { deadline: tapDeadline(at) } : undefined)
    /* Kept only while it is still the open tuner it is about, and so is the keep of the AM4's own. */
    if (on && press === tunerPress && state.tunerOn) {
      set({ unitTuner: unitTunerOf(res), tunerAnswered: true })
      keepUnitTuner(press, res?.keepMs)
    }
    /* Only once the unit has agreed, and only in the demo — on a real rig the
       readings come off the relay and a second source would fight them. */
    if (on) startDemoTuner()
    return true
  } catch (err) {
    /*
     * An older press's failure is not said over a newer one, which is the
     * tuner now and says its own. An opening a newer one took over
     * (relay-rules newestPresses) leaves the tuner that one opened; and a
     * close that failed 20 seconds late used to put the flag down over an
     * open made since and landed, so the screens said off over a tuner on,
     * and the watch's second close then shut it mid-tune.
     *
     * Taken over while it is still the newest press, though, an opening can
     * only have been overtaken by a close pressed before it and handed to
     * the relay after (a close has no deadline, so it is stamped as it is
     * sent): the unit is closed, so the flag goes down here too, with the
     * open said as not sent.
     */
    if (press !== tunerPress) return false
    stopDemoTuner()
    set({ tunerOn: false, tuning: null, ...faultFrom(err), ...keptOver(err, card) })
    return false
  } finally {
    answered()
  }
}

/**
 * The player's tap under the tuner that opens the unit's own as well, where
 * its Tuner setting has no MIDI number: the unit is given a free one
 * (lib/am4-tuner-set). `unitTuner` says how it goes: asking, then given,
 * failed, or old for a computer app that does not know how.
 */
export async function giveUnitTuner() {
  if (!state.tunerOn || !['none', 'failed'].includes(state.unitTuner)) return false
  const press = tunerPress
  const mine = () => press === tunerPress && state.tunerOn
  set({ unitTuner: 'asking' })
  try {
    const res = await device.giveTuner()
    if (!mine()) return false
    const now = res?.assigned === true ? 'given' : res?.assigned === false ? 'failed' : 'old'
    set({ unitTuner: now })
    logDebug('tuner', `asked to give the unit's Tuner setting a MIDI number: ${now}`)
    if (now === 'given') keepUnitTuner(press, res?.keepMs)
    return now === 'given'
  } catch (err) {
    logDebug('tuner', `asked to give the unit's Tuner setting a MIDI number: ${err?.message || err}`)
    if (mine()) set({ unitTuner: 'failed' })
    return false
  }
}

/*
 * WHEN A PRESET'S SELECT IS ANSWERED, for whoever has to say so before the
 * reads behind it are done: Siri (lib/siri), which must be answered within
 * seconds, while loadPreset goes on to read the preset, its scene and its
 * chain. Told the slot and how it went: `ok` true when the unit took it,
 * false when it did not (the words are then the store's, as for any tap, or
 * `words` for a VP4 that took it and showed no change), null when a newer
 * press overtook it at the computer.
 */
const presetWatchers = new Set()
export function onPresetAnswered(fn) {
  presetWatchers.add(fn)
  return () => presetWatchers.delete(fn)
}
function presetAnswered(number, ok, words = null) {
  for (const fn of [...presetWatchers]) {
    try {
      fn({ number, ok, words })
    } catch {
      /* One that throws is not the rig's problem. */
    }
  }
}

/**
 * Load another slot.
 *
 * Everything about the preset changes, so everything is re-read rather than
 * patched — including the name, which is the one thing on this screen read from
 * arm's length.
 */
/**
 * Load a stored slot, and show it before the unit has finished saying so.
 *
 * "When tapping a preset there is about a 2 second delay before it highlights
 * it and goes back to the main screen."
 *
 * It waited for the lot: the select, then the preset, the scene, the scene
 * names and the whole chain — six round trips, two of them among the SLOW reads
 * that make the unit dump a preset over serial. Only then did anything move. A
 * control that waits that long before acknowledging a press reads as a control
 * that did not register it, which is how a preset gets loaded twice.
 *
 * So it is optimistic, like every other write in this file. The new slot is on
 * screen on the press; the reads that confirm it happen behind that. If the
 * unit refuses the select, the old preset goes back — captured before the
 * change rather than rebuilt after the failure, for the reason `optimistic`
 * gives above.
 *
 * THE NAME COMES FROM WHAT HAS ALREADY BEEN READ. The picker has it — it is
 * drawn on the row somebody just tapped — and lib/presetNames is where it is
 * kept, so this looks there rather than taking it as an argument. When nothing
 * is known, `pending` says so and the screen shows the slot rather than
 * inventing "Untitled" for the one round trip it takes to find out.
 */
export async function loadPreset(number, at = Date.now()) {
  /* Before anything goes on screen: a preset that cannot be asked for is not shown as loading. */
  if (refusedNow(`select preset ${number}`)) return false
  const deadline = tapDeadline(at)
  const was = state.preset
  /*
   * The control index is about the preset that was loaded, not this one. Slot
   * 45's Presence is not slot 46's, and a search box answering from the last
   * preset sends somebody to a control that is not there.
   */
  forgetControls()
  const known = nameOf(number)
  /*
   * This preset's chain as it was the last time it was loaded, if it has
   * been: up now, as this preset's, rather than grey cards for as long as the
   * unit takes to settle and the read to come back. Not for the same slot
   * chosen again — a Revert — whose chain is on screen already and is being
   * put back to the stored one. See knownChain.
   */
  const recall = number !== was?.number ? knownChain(number) : null
  /* Never played here, but read ahead as the next or the last slot: its pedals, as an outline. */
  const readFirst = !recall && number !== was?.number ? aheadChains.get(keyFor(number)) || null : null
  ahead.nudge()
  const wasChain = {
    allBlocks: state.allBlocks,
    blocks: state.blocks,
    chainFor: state.chainFor,
    chainKnown: state.chainKnown,
    chainOutline: state.chainOutline
  }
  /*
   * The scene names go with it too. They belong to the preset being left, so
   * carrying them across would put the last song's names on this song's tiles —
   * which is worse than the numbers, because numbers are never wrong.
   *
   * AND THEY COME BACK WITH IT. A refused select puts the preset being left
   * back up, and its names belong to it: they were cleared here and never put
   * back, so the scene buttons fell to bare 1 2 3 4, shrank, and moved
   * everything under them on Play, right under words saying nothing changed.
   * On most units a read by number fills them in again a moment later; a VP4's
   * come only off its one record (namesOfLoaded has nothing for one), so they
   * stayed blank until the next preset. Kept with the rest of what was up.
   */
  const wasNames = state.sceneNames
  /*
   * All of what was up, for a refusal to put back: this press's own `back`
   * on the list of presets on their way, until an older one refused hands it
   * its own (see presetPresses). With whether that chain was still being
   * read, for a refusal that hands this screen back to this press.
   */
  const left = { preset: was, pedals: wasChain, sceneNames: wasNames, chain: state.chain }
  const card = linkCard()
  set({
    error: null,
    errorLink: false,
    dropped: null,
    chain: recall || readFirst ? 'ok' : 'reading',
    sceneNames: [],
    /* The same slot tapped twice keeps whatever it has; another has nothing known unless recalled. */
    ...(recall
      ? { allBlocks: recall, blocks: device.stageBlocks(recall), chainFor: number, chainKnown: number }
      : readFirst
        ? {
            allBlocks: readFirst.map((b) => ({ ...b })),
            blocks: device.stageBlocks(readFirst.map((b) => ({ ...b }))),
            chainFor: number,
            chainKnown: number,
            chainOutline: number
          }
        : number === was?.number
        ? {}
        : { chainKnown: null }),
    preset: {
      number,
      name: typeof known === 'string' ? known : '',
      empty: false,
      pending: typeof known !== 'string'
    }
  })
  /* Not const: a newer press refused while this one is still on its way hands this one the screen (see presetPresses). */
  let run = ++presetRun
  /* No read owes this tap a name until it lands: see vp4NameFor. */
  vp4Owed = null
  /* Handed it so, it is still a press a newer one took over: no setlist song is set up for it (Stage.step), as before. */
  let adopted = false
  /* And among the presets still on their way, for a newer press's refusal (see presetPresses). */
  const landingsThen = presetLandings
  const eraThen = unitEra
  const onItsWay = {
    number,
    state: 'air',
    landing: 0,
    sentAt: 0,
    vp4Code: null,
    /* Its own reads got as far as the settled read: see olderPress. */
    armed: false,
    back: left,
    /* The screen as it was while it was the newest, kept at the tap that took over from it. */
    whileNewest: null,
    /* The screen handed back under a new run; the select in the air is marked by it from here (vp4Selecting). */
    adopt: () => {
      const was = run
      run = ++presetRun
      adopted = true
      newestPress = onItsWay
      if (vp4Selecting.delete(was)) vp4Selecting.add(run)
    }
  }
  pressPreset(onItsWay)
  namesAtOnce(number, run)
  presetLoads += 1
  /* A read still waiting to go is for a preset this tap has just left. */
  clearTimeout(settleTimer)
  settleTimer = null
  const hadStale = staleTimer !== null
  clearTimeout(staleTimer)
  staleTimer = null
  clearTimeout(sceneRetryTimer)
  sceneRetryTimer = null
  syncChainBusy()
  const token = owe('preset')
  /* When the unit was asked: the wait before the chain read counts from here. */
  const sentAt = Date.now()
  /*
   * A select answered garbled and not asked again past its deadline (see
   * retry.js): not a no, so it is not put back. The reads below are what
   * say where the unit is, as for any select — and until one of them says
   * it is on this slot, a setlist song's scene and tempo wait (Stage.step
   * applies them only to a select that landed).
   */
  let unconfirmed = false
  /*
   * A VP4'S PROGRAM CHANGE THAT WENT, WITH NO SIGN THE VP4 CHANGED (the
   * computer's `landed: false`; lib/vp4-safety). Not put back — it was sent,
   * and two presets can look alike — but not a preset that landed either: the
   * words go up, and a setlist song's scene is not sent onto whatever the VP4
   * is really on. Its own flag, because nothing read below can settle it: a
   * VP4 never says which preset it is on.
   */
  let unseen = null
  /*
   * AND ONE A NEWER PRESS OVERTOOK at the computer, while it was still reading
   * whether this one landed (the computer's `overtaken`). From this phone, the
   * newer press's own run already stops this one; from anywhere else — the
   * computer's window, another phone, the browser — nothing here would, and
   * this answered "landed", so a setlist song's scene went onto a preset
   * nobody saw land. Not landed, and nothing said: the press that overtook it
   * is the news.
   */
  let overtaken = false
  /* What the VP4 calls the place it landed on, for the name until its record says one (B1, not "…"). */
  let vp4Code = null
  try {
    try {
      /* A preset sent after a boost tap: the boost may be read again (boostHeld). */
      boostHeld = null
      /* A select in the air, for the reads that cross it: see vp4ReadFresh. */
      vp4Era += 1
      vp4Selecting.add(run)
      let answer
      try {
        answer = await device.selectPreset(number, { deadline }).catch((err) => {
          if (!err?.answeredGarbled) throw err
          unconfirmed = true
          logDebug('write', `select preset ${number}: its answer came back garbled past its deadline; reading where the unit is`)
        })
      } finally {
        vp4Selecting.delete(run)
        vp4Era += 1
      }
      /*
       * `again`: the computer saw the VP4 was on this preset already and
       * loaded it again — two setlist songs on one preset. Nothing moved,
       * and nothing is wrong: not unseen, no fault card sending the player
       * into the VP4's MIDI settings mid-set, and the song's scene still
       * goes onto it (vp4PresetOn), since the VP4 is on it.
       */
      if (answer?.overtaken === true) overtaken = true
      if (answer?.landed === false && !answer?.overtaken && !answer?.again) unseen = answer.message || 'Sent, but the app couldn’t confirm the VP4 changed preset.'
      if (vp4PresetOn(answer)) vp4Code = typeof answer?.code === 'string' && answer.code ? answer.code : vp4PresetCode(number)
      /* This phone put the VP4 there: the next read of its record may name the place (vp4NameFor). */
      if (vp4PresetOn(answer) && run === presetRun) vp4Owed = number
    } catch (err) {
      disown(token)
      if (mayHaveLanded(err)) unsure = true
      /*
       * Two Nexts in one drop, both dropped: this one's `was` is the slot
       * the first put up, which the unit never loaded. What goes back then
       * is what was up before the oldest of them it did not take — that
       * preset, with its chain: the `back` the older one's refusal handed
       * this one (see presetPresses).
       */
      refusedPress(onItsWay)
      /*
       * A screen put back, with this refusal said over it. The chain goes
       * back with the preset it belongs to: whole when it is another tap's
       * screen, and from this tap's own only what this tap changed (up from
       * memory, or only the outline). And the card about the link the press
       * cleared, when the select was only dropped (see linkCard).
       */
      const putBack = (back, chain) => {
        set(back !== left || recall || readFirst ? back.pedals : { chainKnown: back.pedals.chainKnown, chainOutline: back.pedals.chainOutline })
        set({ ...faultFrom(err), chain, preset: back.preset, sceneNames: back.sceneNames })
        const kept = keptOver(err, card)
        if (kept) set(kept)
      }
      /* What the unit is on, if an older press of these has it or may yet: see presetPresses. */
      const unitHas = run === presetRun ? olderPress(onItsWay, landingsThen) : null
      if (unitHas) {
        /*
         * The screen is that press's again, as it was while it was the
         * newest: its preset, its pedals and its scene names, and whether its
         * chain was being read. Not this press's `was`, which is that one's
         * only when nothing was pressed in between (`whileNewest`).
         */
        putBack(unitHas.whileNewest, unitHas.whileNewest.chain)
        if (unitHas.state === 'air') {
          /* Still on its way: its own landing puts its preset up, and its own refusal what was before it. */
          unitHas.adopt()
        } else {
          /*
           * Landed while this one was in the air, and read nowhere, being no
           * longer the newest: the unit is on it, and it is read there once
           * the unit has settled, as its own landing would have. A VP4
           * cannot say which preset it is on: the place the computer saw it
           * land is up (it went up on its tap), and its record names it
           * (vp4NameFor), or its place does. Named there as this phone's own
           * landing only when this refusal cannot have moved the VP4 after
           * it: a Program Change that went and lost its answer may have.
           */
          const vp4 = unitHas.vp4Code !== null
          if (vp4 && !mayHaveLanded(err)) vp4Owed = unitHas.number
          /* Read once: a refusal after this one leaves it to this read (see olderPress). */
          unitHas.armed = true
          const runNow = presetRun
          readPresetSoon(settleFrom(unitHas.sentAt), { preset: !vp4, scene: true, reloaded: true }).then(() => {
            /* A VP4 whose record has not named it: its place, not "…" for good (as below). */
            const p = state.preset
            if (unitHas.vp4Code && runNow === presetRun && p?.number === unitHas.number && p?.pending && !p?.name) {
              set({ preset: { ...p, name: unitHas.vp4Code, pending: false } })
            }
          })
        }
      } else if (run === presetRun) {
        /* Only the newest tap decides what is on screen. */
        putBack(onItsWay.back, 'ok')
        /* The preset put back may be one whose read this tap called off —
           the settled read, or the one more read the computer's copy of
           another preset was owed (which puts 'reading' back up). */
        if (settleWaiting.length) readPresetSoon(settleMs())
        else if (hadStale && Number.isInteger(was?.number)) copyWasStale(was.number)
      }
      presetAnswered(number, false)
      return false
    }
    /* Where the unit is now, for a newer press refused while this one was landing (see presetPresses); not a press it may not have taken. */
    if (unseen || overtaken) onItsWay.state = 'unsure'
    else {
      presetLandings += 1
      Object.assign(onItsWay, { state: 'landed', landing: presetLandings, sentAt, vp4Code })
      /* In the order they land, so the last to land is where the unit is (lastAt); never one that lands after a move to another unit. */
      if (eraThen === unitEra) lastAt = number
    }
    restamp(token)
    presetAnswered(number, unseen ? false : overtaken ? null : true, unseen)
    /*
     * AND THE PLACE IT WAS SENT TO IS NOT PUT UP AS THE PLACE IT IS ON. The
     * tap put up "PRESET 004 B1 OF 104", and an unseen one left it there with
     * the name of the preset the VP4's record still carried under it: a header
     * that contradicted itself, and that said B1 while a VP4 with Receive MIDI
     * PC off was still on A1. The browser showed "--" over the same answer.
     * One rule at both ends now (src/lib/deviceState.js, the same): what was
     * up before the tap goes back — the VP4 did not visibly change, so its
     * name, scene names and pedals are still the best word on what it is on —
     * with its place unknown ("PRESET — OF 104"), and the reads below name it
     * off the record. Nothing is put back as a failure: it was sent.
     */
    if (unseen && run === presetRun) {
      set(recall || readFirst ? wasChain : { chainKnown: wasChain.chainKnown, chainOutline: wasChain.chainOutline })
      set({ preset: was ? { ...was, number: null } : null, sceneNames: wasNames })
    }
    /* A chain read owed to the preset just left: this one's read carries it. */
    clearTimeout(gridTimer)
    gridTimer = null
    syncChainBusy()
    /*
     * NO CACHE DROP HERE ANY MORE. This sent DELETE /device/cache first, to
     * make the computer forget a fifteen-second copy of "which preset is
     * loaded". The device server keeps no such copy — its preset read goes to
     * the unit every time, and choosing a preset already throws its copy of
     * the chain away — and that DELETE is something else entirely: it deletes
     * the saved profile of the unit. One more request in the pile after every
     * preset change, doing the wrong thing.
     *
     * And a newer tap owns the reads from here: three presses of Next are one
     * read of the preset landed on, not one of each slot passed on the way.
     */
    if (run !== presetRun) return false
    /*
     * Asked this soon, a unit still loading can answer with the preset it
     * is leaving. That answer is not put over the one just chosen; it is
     * asked again with the chain, once the unit has settled, and whatever
     * the unit says then is what the screen says.
     */
    /*
     * Only the slot just chosen is taken from this answer. The preset being
     * left, or -1 (the unit too busy loading to say its name in time), or no
     * answer at all is asked again once the unit has settled — and a -1 that
     * is still there then is what the bar reports.
     */
    /* Not for an unseen VP4 preset: nothing a VP4 answers says where it is, and its place stays unknown (above). */
    let again = Boolean(unseen)
    if (!again) {
      try {
        const fresh = await device.currentPreset()
        if (!(Number.isInteger(fresh?.number) && fresh.number === number)) again = true
        else if (run === presetRun) takePreset(fresh)
      } catch {
        again = true
      }
    }
    /* The unit says it is on this slot: a garbled answer to the select is settled. */
    if (!again) unconfirmed = false
    if (run !== presetRun) return false
    if (again) settleAlso.preset = true
    await refreshScene()
    if (run !== presetRun) return false
    /* The pedals, from one small read, while the chain read waits for the
       unit. Only for a preset whose chain nothing on screen knows yet, and
       only once the unit has said it is on it. See drawOutline. */
    /* Never past the moment the chain read is due: a status read the relay
       lost holds nothing up, and one that lands late is still drawn if the
       chain has not beaten it there. */
    if (!recall && !again && number !== was?.number) {
      await Promise.race([drawOutline(number, run, sentAt), new Promise((go) => setTimeout(go, settleFrom(sentAt)))])
    }
    if (run !== presetRun) return false
    /* What is already known about this slot's scenes, at once — off this
       phone and the computer's store, not the unit. See quickSceneNames. */
    await quickSceneNames()
  } finally {
    presetLoads -= 1
    syncChainBusy()
  }
  /* Read from here, whatever is pressed next: see olderPress. */
  onItsWay.armed = true
  await readPresetSoon(settleFrom(sentAt), { reloaded: true })
  /* A VP4 whose record has not named it yet (the read failed, or has not come): its place, not "…" for good. */
  if (vp4Code && run === presetRun && state.preset?.number === number && state.preset?.pending && !state.preset?.name) {
    set({ preset: { ...state.preset, name: vp4Code, pending: false } })
  }
  /* Said once the reads are done, so nothing they say is put over it; only for the newest press. */
  if (unseen && run === presetRun) set(faultFrom(new Error(unseen)))
  /* Not for a load a newer press took over, here or at the computer, even one handed the screen back when that press was refused (adopted): that press's song is the one to set up (Stage.step). */
  return run === presetRun && !adopted && !unconfirmed && !unseen && !overtaken
}

/*
 * THE WAIT BEFORE THE CHAIN READ, COUNTED FROM THE SELECT.
 *
 * The unit starts loading when it is asked, not when the phone has finished
 * asking it which preset and which scene. Counted from the end of those, the
 * wait was OWN_SETTLE_MS on top of three round trips down the relay — most
 * of the three seconds on the play test. Counted from the select, the small
 * reads happen inside it, and the one chain read still lands on a unit that
 * has had the whole wait to settle.
 */
const settleFrom = (sentAt) => Math.max(0, settleMs() - (Date.now() - sentAt))

/*
 * AN AM4 OVER BLUETOOTH IS READY SOONER, and its chain is a handful of small
 * questions, not a dump. A recording of VP4-Edit, whose messages are the
 * AM4's (16 December 2026): six presets chosen, each answered in 99 to 139
 * ms, and every pedal's on and off and channel asked for from 209 ms on
 * right the first time, none of them another a moment later. So the read
 * waits this long and not OWN_SETTLE_MS, half a second sooner on every
 * preset change. Through a computer it is as it was.
 */
export const AM4_SETTLE_MS = 300
const settleMs = () => (bluetoothAm4() ? AM4_SETTLE_MS : OWN_SETTLE_MS)

/*
 * THE PEDALS FIRST, THE CHAIN AFTER. "Is there any way to pull like the label
 * in the pedal outline or something real fast first before it actually pulls
 * the rest of the info from the device."
 *
 * A preset never seen here had grey cards until the one chain read — a whole
 * preset dump, on purpose not asked for until the unit has settled. The status
 * read is not a dump: every placed block's effect id, bypass and channel,
 * about forty bytes, the same read a scene tap makes. An id is enough to name
 * and colour a tile, so the tiles go up from it a moment after the select,
 * in the order chains usually run (lib/chain-outline), dimmed a little. The
 * chain read still goes when it always did, and replaces them.
 *
 * Only where the ids are the catalog's — a gen-3 on a rig, a grid unit in the
 * demo — and only for the tap that is still the newest, on the preset the unit
 * has said it is on. Nothing is put up for a read that failed, came back
 * empty, or listed nothing a stage draws: the cards stay, as they did.
 */
const outlinesHere = () => hostKeepsCopy() === true && (!isDemo() || !!unitByKey(demoUnit())?.grid)

async function drawOutline(number, run, sentAt) {
  if (!outlinesHere()) return
  const wait = OUTLINE_AFTER_MS - (Date.now() - sentAt)
  if (wait > 0) await new Promise((go) => setTimeout(go, wait))
  /* Whose chain is up may have been settled meanwhile: a newer tap, or a read. */
  /* And only while the read after the switch is still to come: drawn after
     it, an outline would be left standing with nothing to replace it. */
  /* Pedals read ahead are up already, with no states: the status read still fills those in. */
  const stillWanted = () =>
    run === presetRun &&
    presetBusy() &&
    state.preset?.number === number &&
    (state.chainFor !== number || state.chainOutline === number)
  if (!stillWanted()) return
  let states = null
  try {
    states = await device.sceneState()
  } catch (err) {
    logDebug('chain', 'the pedals could not be listed ahead of the chain', err?.message)
    return
  }
  if (!stillWanted()) return
  /* Over pedals read ahead, their order and names stay: see fillOutline. */
  const all =
    state.chainFor === number && state.chainOutline === number
      ? fillOutline(state.allBlocks, states, blockCatalog)
      : outlineChain(states, blockCatalog)
  const blocks = all ? device.stageBlocks(all) : []
  if (!blocks.length) return
  statusIds = new Set(states.map((s) => s?.effectId))
  set({ allBlocks: all, blocks, chain: 'ok', chainFor: number, chainKnown: number, chainOutline: number })
}

/*
 * The scene names this phone kept for the slot, on the tap — before the
 * select has gone, let alone been answered. What the computer's store and the
 * unit say later still goes over them (see quickSceneNames, which knows these
 * by `earlyNames` and asks anyway).
 */
let earlyNames = null
function namesAtOnce(number, run) {
  const slug = state.deviceSlug
  const era = unitEra
  const owner = device.nameOwner(slug)
  recallSceneNames(owner, number)
    .then((kept) => {
      if (run !== presetRun || state.preset?.number !== number || !kept.length || !sameUnit(slug, era)) return
      if ((state.sceneNames || []).some((n) => (n || '').trim())) return
      earlyNames = kept
      set({ sceneNames: kept })
    })
    .catch(() => {})
}

/* ---------------------------------------------------------------- */
/* A preset change, read once                                        */
/* ---------------------------------------------------------------- */

/*
 * THE CHAIN AFTER A PRESET CHANGE IS READ ONCE, AND NOT STRAIGHT AWAY.
 *
 * "The preset changes almost immediately on the unit, but after that there is
 * drop in sound, until the android app loads the new page." That drop was the
 * reading: fourteen requests in the first few seconds after a tap, two or
 * three of them whole preset dumps, all landing while the unit was loading
 * the preset from memory.
 *
 * So the chain read waits for the unit to settle, and a further change inside
 * the wait starts the wait again — however many presses of Next, one read of
 * where they ended up. The name and the scene are already on screen by then;
 * it is the row of blocks that follows a moment later.
 *
 * Longer for a change made somewhere else: the phone hears of it late, and it
 * is somebody else's change to finish.
 */

/** Which preset change is the newest, and how many loads from this phone are in the air. */
let presetRun = 0
let presetLoads = 0
let settleTimer = null
let settleWaiting = []
/* Counted rather than a flag: a second read can start while the first is
   still going, and the first finishing must not say the second is done. */
let settleReads = 0
/* A scene heard while a settled read was already reading, owed its status read. */
let sceneMissed = false
/*
 * What else the waiting read has been asked to re-check, kept across
 * restarts. `names` is whether it reads the scene names too: not for an
 * announcement about the preset already on screen (see followPresetNews).
 */
const settleAlso = { preset: false, scene: false, names: false, reloaded: false }

/** A preset change whose chain has not been read yet. */
const presetBusy = () => presetLoads > 0 || settleTimer !== null || settleReads > 0

function readPresetSoon(wait, { scene = false, preset = false, names = true, reloaded = false } = {}) {
  clearTimeout(settleTimer)
  if (scene) settleAlso.scene = true
  if (preset) settleAlso.preset = true
  if (names) settleAlso.names = true
  if (reloaded) settleAlso.reloaded = true
  return new Promise((resolve) => {
    settleWaiting.push(resolve)
    settleTimer = setTimeout(async () => {
      settleTimer = null
      const waiting = settleWaiting.splice(0)
      const also = { ...settleAlso }
      settleAlso.preset = false
      settleAlso.scene = false
      settleAlso.names = false
      settleAlso.reloaded = false
      settleReads += 1
      syncChainBusy()
      const was = state.preset?.number
      const rev = state.bufferRev
      try {
        if (also.preset) await settledPreset()
        if (also.scene) await refreshScene()
        /* A scene heard from here on comes after whatever the chain read carries. */
        sceneMissed = false
        const number = state.preset?.number
        if (also.reloaded || number !== was) bufferOwed = true
        /* A preset the unit turned out to have moved to is read whole. */
        const read = await readChainAndNames({ names: also.names || number !== was })
        /*
         * A chain that could not be read — "PRESET_DUMP_HEADER ... got 0x78",
         * a unit still loading — is asked for once more, a moment later.
         * Nothing else would: a footswitch scene only lays its states over
         * the tiles, and those are the last song's until a read works.
         */
        if (read === false && state.preset?.number === number) chainSoon(() => readChainAndNames())
      } catch (err) {
        /* Each read records its own failure; this is only so a timer never
           throws where nobody is listening. */
        logDebug('preset', 'the read after a preset change stopped', err?.message || String(err))
      } finally {
        /* Once the unit has settled, not when it was asked: a panel that
           re-read mid-load would read the preset being left. Carried by the
           chain read when that worked; on its own only when it didn't. */
        bufferOwed = false
        if (state.bufferRev === rev && (also.reloaded || state.preset?.number !== was)) set({ bufferRev: state.bufferRev + 1 })
        settleReads -= 1
        syncChainBusy()
        for (const done of waiting) done()
        if (sceneMissed && !settleReads) {
          sceneMissed = false
          followScene()
        }
      }
    }, wait)
    syncChainBusy()
  })
}

/*
 * Which preset the unit settled on, once it has. When that is not the one on
 * screen, the scene names and controls on screen belong to another preset:
 * they go, the way they do in presetMovedAtUnit, so the read that follows
 * fetches this one's rather than keeping the last song's on its tiles.
 */
async function settledPreset() {
  let fresh = null
  try {
    fresh = await device.currentPreset()
  } catch (err) {
    /* A VP4's "can't tell which preset" is not news after every load (see refreshPreset). */
    if (!err?.quiet) set(faultFrom(err))
    return
  }
  const n = fresh?.number
  if (Number.isInteger(n) && n >= 0 && state.preset && n !== state.preset.number) {
    forgetControls()
    set({ sceneNames: [], chainKnown: null })
  }
  takePreset(fresh)
}

/*
 * THE UNIT IS ON ANOTHER PRESET THAN THE ONE ON SCREEN, and this phone did
 * not put it there — the front panel, a foot controller, another app. The
 * name goes up at once, from the small read that noticed; the chain follows
 * once, after the wait above.
 *
 * `hostForgot` is for a change the computer made itself, which throws away
 * its copy of the chain. One made at the unit's front panel does not reach
 * the computer at all, so for a quarter of a minute after the last read the
 * computer would answer with the preset just left; the read waits that out
 * rather than putting the last song's blocks under this song's name.
 */
function presetMovedAtUnit(fresh, run, { hostForgot = false } = {}) {
  const number = fresh?.number
  if (run !== presetRun || presetLoads) return false
  if (!Number.isInteger(number) || number < 0 || !state.preset || number === state.preset.number) return false
  presetRun += 1
  boostHeld = null
  logDebug('preset', `the unit is on preset ${number} now, changed away from this phone`)
  forgetControls()
  set({ sceneNames: [], chain: 'reading', chainKnown: null })
  takePreset(fresh)
  clearTimeout(staleTimer)
  staleTimer = null
  clearTimeout(sceneRetryTimer)
  sceneRetryTimer = null
  clearTimeout(gridTimer)
  gridTimer = null
  quickSceneNames().catch(() => {})
  /*
   * The wait only knows this phone's own last read; another client's can have
   * refreshed the computer's copy since. So the read that follows checks the
   * copy is this preset before believing it (see judgeCopy), and asks which
   * preset again: a second change at the front panel inside the wait is
   * announced by nothing this phone is listening for.
   */
  /* Only a unit whose computer keeps its copy that long: an Axe-Fx II's
     lasts half a second, an AM4's a couple, and waiting out a quarter of a
     minute there held every footswitch scene back for nothing. Unknown is
     taken as the long one. */
  const longCopy = hostKeepsCopy() !== false
  const stale = hostForgot || !chainRead || !longCopy ? 0 : chainRead.at + CHAIN_FRESH_MS + 250 - Date.now()
  /* An AM4 over Bluetooth is what said so itself, and is on it already (AM4_SETTLE_MS); another change there is heard by the wire's own watch. */
  readPresetSoon(bluetoothAm4() ? AM4_SETTLE_MS : Math.max(PRESET_SETTLE_MS, stale), { scene: true, preset: true, reloaded: true })
  return true
}

/**
 * The unit, as the phone can reach it.
 *
 * Deliberately a fraction of `src/lib/forgefx.js`. That module drives
 * generation, grid editing, backups and saves — none of which travel the relay,
 * and none of which belong under a thumb on a dark stage. What is here is what
 * a player reaches for between songs: which preset, which scene, what's on,
 * what tempo, and is it in tune.
 *
 * Every call goes through the relay, so every call can be refused by the host
 * or answered slowly by a unit dumping a preset down a serial port. Callers get
 * the error and decide; nothing here retries or invents a value, because a
 * screen showing something plausible it made up is the failure this whole app
 * exists to stop.
 *
 * What a unit is — how an empty slot reads, how many slots it has, which blocks
 * are not stage controls — is in unit.mjs, where the tests can reach it.
 */
import { remoteChosenHost, remoteHosts, remoteRequest as overTheWire } from './relay'
import { firmwareOf } from './firmware'
import { fixRead } from './param-fixes'
import { demoDevice } from './demo'
import { demoRequest } from './demoWire'
import { bluetoothWire } from './bleSwitch'
import { namRecordTravels } from './nam-travel'
import { linkIsDown } from './tapGate'
import { notSentError } from './relay-rules'
import { logDebug } from './debugLog'
import { tapTime } from './tapTimes'
import { chainFromZero, withGridEdit } from './chainShape'
import { deviceSlug } from './device-slug'
import { withMarkTwo } from './slots'
import { markTwoSettled } from './markTwo'
import { AM4_LEVEL_BLOCK, AM4_LEVEL_OTHER_SCENE, AM4_LEVEL_SILENT, AM4_LEVEL_UNREAD, am4LevelPlace, am4LevelRowOk, am4Tenth, isAm4Level } from './am4-level'
import { am4Block } from './fractal-sysex.mjs'

/**
 * Every question this app asks a unit, and the one place the demo answers.
 *
 * "Yes I want the demo mode on the phone as well." One seam rather than
 * twenty-eight, because a demo wired in at each call site is a second
 * implementation of the app — and a second implementation is how a demo starts
 * telling you things that are not true about the real one.
 *
 * Nothing below this line knows which it is talking to, which is the property
 * worth having: the screens are the same screens.
 *
 * BLUETOOTH (BETA) IS THE SAME SEAM, one line under the demo. With it on, the
 * phone talks to the unit itself through a Bluetooth MIDI adapter, and
 * everything is answered or refused in bleWire.js without a byte going to the
 * computer. It comes before the memo of refusals on purpose: the wire refuses
 * what it cannot do by itself, with nothing sent, so there is nothing to
 * remember. With it off, bluetoothWire() is null and this is exactly the path
 * it always was.
 *
 * AND A TAP WHILE THE LINK IS KNOWN TO BE DOWN GOES NOWHERE. "When the link
 * drops, Play says so right away … and a scene tap that can't get through is
 * dropped." A tap is a request with a `deadline` (relay-rules TAP_DEADLINE_MS);
 * with the link down it is refused here, at once, in the words the screen
 * shows, and never put in a queue to land when the link comes back. Under
 * the demo, which is never down, and before anything else is asked. Nothing
 * without a deadline is touched: reads, saves and every edit go as before.
 */
const remoteRequest = (path, options) => {
  /* When Play was last tapped (lastTapAt): only a press carries a deadline. Nothing else is read from it here. */
  if (Number.isFinite(options?.deadline)) tappedAt = Date.now()
  const demo = demoDevice()
  if (demo) return demoRequest(demo, path, options)
  if (options?.deadline && linkIsDown()) return Promise.reject(notSentError())
  const ble = bluetoothWire()
  if (ble) {
    /*
     * A VP4 over Bluetooth is a VP4 like any other to the screens (see
     * onVp4): knobs, a save and a stored preset's name answered here first,
     * the chain asked for the way it is over the computer, and a refusal
     * said in the VP4's own words. Every other unit's wire, as it was.
     */
    const method = options?.method || 'GET'
    const vp4 = onVp4 && vp4Instead(method, path, options)
    if (vp4) return vp4
    return ble.request(path, options).catch((err) => Promise.reject(said(method, path, tapOverBle(options, err))))
  }
  /* What this unit has already refused as unsupported is not asked again. */
  const method = options?.method || 'GET'
  /* Which computer this is asked of, taken BEFORE it goes: an AM4's level read marks only the computer it was sent to (am4LevelsNoted, below). */
  const asked = am4Computer()
  if (refused.known(method, path)) return Promise.reject(rememberedRefusal(method, path))
  const vp4 = onVp4 && vp4Instead(method, path, options)
  if (vp4) return vp4
  return overTheWire(path, options)
    .catch((err) => {
      refused.heard(method, path, err)
      throw am4LevelsMissed(method, path, said(method, path, err))
    })
    .then((res) => am4LevelsNoted(method, path, res, asked))
}

/*
 * A tap the Bluetooth (beta) wire could not send, in the words every other
 * dropped tap is said in: the adapter away (`away`, from the switch's
 * stand-in wire), or the wire still busy with something else at the tap's
 * deadline (`late`, from bleWire). Anything else the wire says is said as it
 * was, and nothing that is not a tap is touched.
 *
 * ONE THE AM4 NEVER GOT (`lost`: sent until its tries were out, with nothing
 * to say it arrived) is a dropped tap too, in the wire's own words: it was
 * sent, so "Not sent" would not be so, and what to do is tap it again. And
 * one a newer press took over (`overtaken`) says and puts back nothing.
 */
const tapOverBle = (options, err) =>
  options?.deadline && !err?.notSent && (err?.away || err?.late) ? notSentError({ late: err.late === true, words: err.lost === true ? err.message : null, overtaken: err.overtaken === true }) : err

/* What the attached unit has refused as unsupported: see shared/unsupported.mjs. */
const refused = unsupportedMemo()

/*
 * WHEN PLAY WAS LAST TAPPED: a scene, a preset, an effect's on and off or
 * its channel, the tempo, the tuner (every request with a deadline). Edit's
 * knobs that follow the unit read nothing for a moment after one
 * (lib/liveKnobs LIVE_AFTER_MOVE_MS), so a read is never what a tap waits
 * behind. Written down, and nothing else done with it.
 */
let tappedAt = -Infinity
export const lastTapAt = () => tappedAt

/*
 * WHETHER THE UNIT IS A VP4, from the last detect: on the computer, or, since
 * 25 October 2026, over Bluetooth (beta), whose VP4 wire (bleVp4.js) is sent
 * presets and scenes by plain MIDI and nothing else. Never in the demo.
 * Over Bluetooth every rule below holds the same: the VP4 numbers kept on
 * this phone go with each preset and scene, a scene with no number is not
 * sent, and knobs and a save are refused here, before the wire.
 *
 * A VP4 is asked for its chain the safe way, and not for its knobs or a save
 * at all. On the computer apps out there now, the chain read and a block's
 * knobs send a VP4 the sweep that froze an AM4, and a save writes over Y1
 * whatever slot was picked. So at the seam above (vp4Instead), GET
 * /preset/blocks is answered from GET /preset/grid, which reads the one
 * record VP4-Edit polls (on those old computers a grid read whose record does
 * not come still falls back to the sweep: fewer sweeps, not none), and the
 * rest is refused in words. The browser does the same at its own seam. See
 * lib/vp4-safety.
 */
let onVp4 = false

/*
 * AND WHAT ITS COMPUTER CAN DO FOR IT: the VP4's capabilities from the same
 * detect. A computer app that changes a VP4's scenes and presets says
 * `plainMidi`; one from before it does not, and a scene or preset tap is
 * then answered here, with the words to update it, rather than sent.
 */
let vp4Caps = null

/*
 * WHERE THE PLAYER'S VP4 NUMBERS ARE KEPT: the phone's store, handed in by
 * App.js (keepVp4SetupIn). Not imported here, so this file stays loadable
 * without React Native; with none handed in, a VP4 is simply not set up.
 */
let vp4Storage = null
export const keepVp4SetupIn = (storage) => {
  vp4Storage = storage || null
}
/** The player's Scene Select number and MIDI channel for the VP4, as kept on this phone. */
export const vp4Setup = () => readVp4Setup(vp4Storage)
/** Whether the unit is a VP4, on the computer or over Bluetooth (never the demo's). */
export const vp4Here = () => onVp4
/** What the computer said this VP4 can do (null when the unit is not a VP4). */
export const vp4Capabilities = () => (onVp4 ? vp4Caps : null)

/* A VP4's "unsupported" in words (lib/vp4-safety vp4Said), fresh or remembered; anything else as it was. */
const said = (method, path, err) => (onVp4 ? vp4Said(method, path, err) : err)

/* What a VP4 is answered in place of a request (see onVp4), or null when the request goes as it is. */
function vp4Instead(method, path, options) {
  const v = vp4Route(method, path)
  if (v?.refuse) return Promise.reject(vp4Refusal(v.refuse))
  if (v?.local) return Promise.resolve(v.local)
  if (v?.path)
    return remoteRequest(v.path, options).then((grid) => {
      noteVp4Name(grid)
      return v.answer(grid)
    })
  return null
}

/*
 * THE NAME OF THE PRESET A VP4 IS ON, off the grid answer its chain is read
 * from. A VP4 cannot say which preset it is on (GET /preset is its quiet
 * refusal), so the name was never shown: "Untitled" at the start, and "…" for
 * good after any pick. The record the chain comes from carries the name, so
 * each chain read leaves it here, and rig.readBlocks puts it on the preset on
 * screen. null until a read has carried one.
 */
let vp4Name = null
/* And its scene names, off the same answer (lib/vp4-safety vp4SceneNamesFromGrid): the scene buttons said 1 to 4 over scenes the player had named. */
let vp4Scenes = null
const noteVp4Name = (grid) => {
  vp4Name = vp4NameFromGrid(grid)
  vp4Scenes = vp4SceneNamesFromGrid(grid)
}
/** The name the last VP4 chain read carried, or null. */
export const vp4PresetName = () => (onVp4 ? vp4Name : null)
/** The scene names the last VP4 chain read carried (blank where unnamed), or null. */
export const vp4SceneNames = () => (onVp4 && vp4Scenes ? [...vp4Scenes] : null)

/** Whether this unit has already refused this kind of request as unsupported. */
export const refusedAlready = (method, path) => !demoDevice() && refused.known(method, path)
import { withLineage } from './lineage'
import { cableColumns, toWireCable, toWireCell } from './grid-plan'
import { isNewBlock, markNewBlocks } from './new-block'
import { cleanPresetName, isEmptySlotName } from './unit.mjs'
import { preferredEncoding, rememberEncoding } from './encoding'
import { toNormalized } from './scale'
import { unitMetronome, unitMetronomeRequest } from './metronome-rules'
import { rememberedRefusal as refusalFromMemory, unsupportedMemo } from './unsupported'

/* The memo's answer, said in a VP4's words on a VP4 (lib/vp4-safety vp4Said): the seam above asks for it by the memo's own name. */
const rememberedRefusal = (method, path) => said(method, path, refusalFromMemory(method, path))
import {
  holdVp4Setup,
  isVp4,
  readVp4Setup,
  vp4NameFromGrid,
  vp4SceneNamesFromGrid,
  vp4ScreenUnit,
  vp4PresetFields,
  vp4PresetGate,
  vp4Refusal,
  vp4Route,
  vp4Said,
  vp4SceneFields,
  vp4SceneGate,
  vp4SceneMissed,
  vp4SceneUnconfirmed
} from './vp4-safety'

export {
  EXCLUDED_BLOCKS,
  idOf,
  isBanked,
  presetLabel,
  sceneShape,
  slotCount,
  sameBlock,
  slotLabel,
  stepSlot
} from './unit.mjs'
import { EXCLUDED_BLOCKS, STAGE_HIDDEN } from './unit.mjs'
import { deviceNoun } from './device-word'

/*
 * `tap` is the deadline of something the player pressed (see tapOf), kept
 * beside the request and never in it: the body is the bytes it always was.
 */
const post = (path, body, tap) =>
  remoteRequest(path, { method: 'POST', body: body === undefined ? null : JSON.stringify(body), ...(tap || {}) })

/**
 * A tap's options: `{ deadline }` when the caller gave one, nothing otherwise.
 *
 * Only what the player pressed has one — rig.js stamps it at the press — and
 * the same write without it (a song's own scene, a tuner closing, a looper
 * button let go) goes exactly as it always went.
 */
const tapOf = (opts) => (Number.isFinite(opts?.deadline) ? { deadline: opts.deadline } : undefined)

/*
 * AND HOW LONG THE TAP TOOK, for What works (lib/tapTimes, lib/gearShare):
 * a preset, a scene, an effect's on and off or its channel the player
 * pressed (a deadline), from the request to an answer that took. Never in
 * the demo, where nothing real answered, nor on a VP4, which is only sent
 * to, so its answers say nothing about how quickly it answers, nor over
 * Bluetooth or a cable, where an accepted write has no answer at all: the
 * wire calls it taken when no refusal came in its short watch (bleWire
 * fire), so the time would be the phone's own wait. A refusal, an error or
 * a tap not sent is not counted. The request is the one it always was: this
 * only holds a stopwatch beside it.
 */
const timedTap = (opts, send) => {
  if (Number.isFinite(opts?.deadline) && !onVp4 && !demoDevice() && !bluetoothWire()) {
    const began = Date.now()
    return send().then((r) => {
      if (r?.ok !== false) tapTime(Date.now() - began)
      return r
    })
  }
  return send()
}

const put = (path, body, opts) => remoteRequest(path, { method: 'PUT', body: JSON.stringify(body), ...(opts || {}) })

/*
 * EDIT'S OWN READS AND WRITES SAY SO: a block's settings, its models, a knob,
 * a switch, a model. Over the computer it changes nothing (the relay reads
 * method, body and deadline, and nothing else). Over Bluetooth it is the
 * whole difference: the phone answers these itself only while Edit is open
 * to this account on this unit (bleWire routeFor, ble-rule editOffered), and
 * only when they come from here, so Play's own read of the AM4 amp's
 * settings (its boost, lib/am4-boost) is refused there as it always was.
 */
const EDITING = Object.freeze({ editing: true })

/*
 * EVERY WRITE IS IN THE LOG WITH THE UNIT'S ANSWER.
 *
 * "Is the log showing all the edit failures?" It was not. It had every step
 * of a chain move and a knob that did not take, and nothing about a scene, a
 * bypass, a channel, a model change, a rename, a modifier or a tap of the
 * tempo -- so a preset that came out wrong had no line to point at. Now each
 * of those is one line: what was asked, and ok, refused, no answer, or the
 * error. The wire's own line still says the path and how long it took.
 *
 * AN AM4 THROUGH A COMPUTER: "not ok" there is no refusal. It is a change
 * whose receipt the computer did not hear, which a computer app before 3.0.79
 * says of every one (it knew one shape of receipt, and a channel's is the
 * other), and the log called each of them refused.
 */
const told = (what, req) =>
  req.then(
    (r) => {
      logDebug('write', what, r?.ok === false ? (onAm4() && !bluetoothWire() && !r.refused ? 'sent, with no receipt from the unit' : 'refused') : r?.ok === true ? (r.sends > 1 ? `ok, at send ${r.sends}` : 'ok') : 'no answer')
      return r
    },
    (err) => {
      logDebug('write', what, `failed — ${err?.message || err}`)
      throw err
    }
  )

/* ---------------------------------------------------------------- */
/* Reading                                                           */
/* ---------------------------------------------------------------- */

/**
 * What the unit is and what it can do — grid shape, scene count, channel names.
 *
 * Read rather than assumed, because Fractal units don't agree on what a preset
 * is. An AM4 is four slots in a chain with no routing; an FM3 is a matrix with
 * eight scenes. The shape of every other answer depends on this one.
 */
/* The capabilities of the last unit detected: what the chain read's columns are judged by. */
let chainCaps = null

export const detect = async () => {
  /* A unit detected afresh is asked everything afresh: see shared/unsupported.mjs. */
  refused.forget()
  let res = await remoteRequest('/device/detect')
  onVp4 = !demoDevice() && isVp4(res)
  vp4Caps = onVp4 ? res?.capabilities ?? null : null
  vp4Name = null
  vp4Scenes = null
  /* A VP4's screens offer no channels: nothing can switch one from the app (lib/vp4-safety vp4ScreenCaps). What the computer said stays in vp4Caps. */
  if (onVp4) res = vp4ScreenUnit(res)
  /*
   * Whether blocks can be placed in its grid, said where the computer leaves
   * it out (lib/chainShape withGridEdit), and the capabilities kept for the
   * chain read's columns (`presetBlocks`).
   */
  if (res?.capabilities) res = { ...res, capabilities: withGridEdit(res.capabilities, { demo: !!demoDevice(), vp4: isVp4(res) }) }
  /*
   * AND A MARK II'S 1,024 PRESETS, where this device knows its Axe-Fx III is
   * one (lib/slots: the computer and the Bluetooth wire both say 512, which
   * is all an Axe-Fx III can be asked to be sure of). By either road, never
   * the demo's unit, and anything that is not an Axe-Fx III saying 512 is
   * left exactly as it came.
   */
  if (res?.capabilities && !demoDevice()) res = { ...res, capabilities: withMarkTwo(res.capabilities, deviceSlug(res), await markTwoSettled()) }
  chainCaps = res?.capabilities ?? null
  /* A unit detected afresh has had none of its levels read through this computer (am4LevelsRead, below). */
  am4LevelsRead = null
  /*
   * AND THE FIRMWARE, WHICH IS ON THE OTHER ENDPOINT. `/device/detect` answers
   * with the capabilities rather than the whole unit, so a version read only
   * from here is a version this app never sees. Best-effort: the capabilities
   * above decide what every screen draws and are already in hand, while the
   * firmware is one line on Setup — a host too old to answer, or a relay that
   * drops it, costs that line and never the connection. The browser does the
   * same thing for the same reason; see src/lib/forgefx.js.
   */
  try {
    const whole = await remoteRequest('/device')
    return { ...whole, ...res, firmware: firmwareOf(whole) ?? firmwareOf(res) }
  } catch {
    return res
  }
}

/** The loaded preset, with the empty marker read rather than printed. */
export async function currentPreset() {
  const res = await remoteRequest('/preset')
  if (!res || typeof res.name !== 'string') return res
  return { ...res, name: cleanPresetName(res.name), empty: isEmptySlotName(res.name) }
}

/**
 * Every block in the loaded preset, exactly as the unit reports it.
 *
 * A slow read on purpose — on an AM4 this makes the unit dump its whole preset
 * over serial before answering, which is why the relay allows it 45 seconds
 * rather than the usual 20. Giving up early here is what once showed a preset
 * with nothing in it.
 *
 * NOT FILTERED HERE ANY MORE, and the distinction is the point. The stage
 * screen hides the input, the output, the looper and the gate, because nobody
 * kicks an input block between two bars. The edit screen shows them, because
 * that screen is the chain being LOOKED at — and a diagram that silently drops
 * two of its blocks disagrees with the unit about what the preset is. Which
 * ones a screen wants is that screen's business; see `stageBlocks`.
 */
export async function presetBlocks() {
  const ask = placedAsk()
  let read
  try {
    read = await remoteRequest('/preset/blocks', ask)
  } finally {
    if (ask) tellPlaced(null)
  }
  if (!Array.isArray(read)) return []
  /* AN AM4'S SLOTS COUNT FROM ONE in this read, through the computer and over Bluetooth alike; put back to zero here, as the browser does (lib/chainShape chainFromZero). */
  const list = chainFromZero(read, chainCaps, { demo: !!demoDevice(), vp4: onVp4 })
  /*
   * AND A BLOCK NEWER THAN THE APP IS KEPT, MARKED `unknown` (lib/new-block).
   * Every block with no slug used to be dropped here, so the Axe-Fx III's NAM
   * block (firmware 33) was missing from the chain the Edit screen draws, its
   * cell looked empty, and a block put there went over it on the unit. Kept,
   * its cell is taken; the screens that switch or turn blocks still leave it
   * out (stageBlocks, knobBlocks, Edit's own list).
   */
  const marked = markNewBlocks(list)
  /*
   * AND ONE THE COMPUTER HAS NO NAME FOR MAY BE ONE THE PHONE HAS (see
   * setChainNamer, below): named here, on the way in, and still `unknown`
   * to everything that moves or edits the chain.
   */
  const named = chainNamer ? chainNamer(marked) : marked
  /* A namer names; it never drops or adds a block. One that answered anything else is not listened to. */
  const out = Array.isArray(named) && named.length === marked.length ? named : marked
  sayNewBlocks(out)
  return out
}


/*
 * THE CHAIN WITH EVERY BLOCK'S PLACE, OVER BLUETOOTH OR A USB CABLE, WHILE
 * THE CHAIN EDITOR IS OPEN.
 *
 * Through the computer the chain always comes with each block's row, column
 * and joins. On the device's own wire Play's read is a small status answer
 * with no places, and the places are the preset read whole: half a minute
 * down an adapter from an Axe-Fx III. So the wire is asked for them only
 * while somebody has the chain editor open (Edit says so here), and only
 * the wire: the computer and the demo are asked exactly as before, since
 * the option never leaves the device.
 *
 * `onPlacedProgress(fn)` is told how far that slow read has got ({ got, of },
 * or null when one ends), for the editor's own line.
 */
let placedChain = false
const placedHears = new Set()
const tellPlaced = (p) => {
  for (const fn of [...placedHears]) {
    try {
      fn(p)
    } catch {
      /* A screen's own line; it can never stop a read. */
    }
  }
}
export const wantPlacedChain = (on) => {
  placedChain = on === true
}
export const placedChainWanted = () => placedChain
export const onPlacedProgress = (fn) => {
  if (typeof fn !== 'function') return () => {}
  placedHears.add(fn)
  return () => placedHears.delete(fn)
}
/* What the chain read is asked with: nothing, or, on the device's own wire with the editor open, the places (and Edit's mark, which the wire wants on anything of Edit's). */
const placedAsk = () => (placedChain && !demoDevice() && !onVp4 && bluetoothWire() ? { ...EDITING, placed: true, onProgress: tellPlaced } : undefined)
/* The same for the grid: kept as long as the placed chain is (bleWire PLACED_FRESH_MS), so the editor's own look at the joins straight after the chain read is not a second half minute. */
const keptAsk = () => (placedChain && !demoDevice() && !onVp4 && bluetoothWire() ? { kept: true } : {})

/*
 * THE NAMER. Whoever knows the unit's own blocks hands one in
 * (lib/ownBlocksHere, with lib/ownBlocks: an Axe-Fx III's NAM through the
 * computer, which the engine passes on with no slug). It is given the marked
 * chain and answers the same chain with what it can name named: a slug, a
 * name, `knobs: false` and `onPlay: true`, and `unknown` left as it was.
 * None set, which is every test that copies this file alone, and the chain
 * is exactly what it always was.
 */
let chainNamer = null
export const setChainNamer = (fn) => {
  chainNamer = typeof fn === 'function' ? fn : null
}

/*
 * And the same in the log as over Bluetooth (bleWire sayStrangers): each block
 * newer than the app by the name the computer gives it (eid_N, its effect id)
 * and where it sits, once, and again only when that changes.
 */
let newBlocksSaid = ''
function sayNewBlocks(blocks) {
  const line = blocks
    .filter((b) => b?.unknown && b.onPlay !== true)
    .map((b) => `${b.name || 'no name'}${Number.isInteger(b.effectId) ? ` (id ${b.effectId})` : ''}${Number.isInteger(b.row) && Number.isInteger(b.col) ? ` at row ${b.row}, column ${b.col}` : ''}${b.bypassed === true ? ', off' : b.bypassed === false ? ', on' : ''}`)
    .join('; ')
  if (!line || line === newBlocksSaid) return
  newBlocksSaid = line
  logDebug('blocks', `this app has no name for yet: ${line}`)
}

/**
 * Just what a scene changes: each block's bypass and channel.
 *
 * A scene switch never moves a block; it only changes which are on and which
 * channel each is set to. The full chain read makes the unit dump its whole
 * preset, which takes seconds and, asked for right after a scene switch,
 * lands while the unit is still rebuilding and comes back without its header:
 * "PRESET_DUMP_HEADER: expected func 0x77 at offset 0, got 0x78", four times
 * in a row in one log, each one leaving the chain "out of date" on screen.
 * This is one small status read instead.
 *
 * null when the computer is too old to answer it (it hands back its web page
 * for a route it does not have), and the caller falls back to the full read.
 * An empty list is different: the route is there and the unit did not answer
 * in time, which is most likely while it is busy switching — the worst moment
 * to dump the preset over it.
 */
export async function sceneState() {
  const list = await remoteRequest('/preset/scene-state')
  return Array.isArray(list) ? list : null
}

/**
 * A stored preset decoded without loading it — its name, scenes and the
 * blocks in it. Play reads the slots either side of this one with it, so a
 * press of Next puts the pedals up at once (see rig.readAhead).
 */
export const presetSummary = (number) => remoteRequest(`/presets/${number}/summary`)

/* Over Bluetooth the wire keeps the loaded preset's scene names; a fresh read
   asks it to let them go first. Through a computer, nothing to do. */
export const freshSceneNames = () => bluetoothWire()?.forgetSceneNames?.()

/**
 * The ones that belong on a stage: everything but the three you never kick. The gate is one you do.
 *
 * And a block the computer has no name for that the phone has named for
 * Play (`onPlay`, lib/ownBlocks): it is still a New block to every list that
 * moves or edits the chain, and it is switched like any other.
 */
export const stageBlocks = (blocks) =>
  (blocks || []).filter((b) => b && (!isNewBlock(b) || b.onPlay === true) && !STAGE_HIDDEN.includes(b.slug))

/** The ones whose controls may be searched and turned: not the gate's threshold (EXCLUDED_BLOCKS), and not a block whose knobs the app has no catalog for on this wire (bleWire `knobs: false`: an Axe-Fx III's NAM and IR Player over Bluetooth). */
export const knobBlocks = (blocks) =>
  (blocks || []).filter((b) => b && (!isNewBlock(b) || b.turns === true) && !EXCLUDED_BLOCKS.includes(b.slug) && b.knobs !== false)

/**
 * The ones Edit opens: every block the app knows, and one the computer has
 * no name for whose knobs it can still answer (`turns`, lib/ownBlocks: an
 * Axe-Fx III's NAM through the computer). Such a block is in Edit's own list
 * and nowhere that moves or edits the chain, which goes by lib/new-block.
 */
export const editBlocks = (blocks) => (Array.isArray(blocks) ? blocks : []).filter((b) => b && (!isNewBlock(b) || b.turns === true))

/**
 * What this preset's scenes are called.
 *
 * WHY THIS IS NOT JUST `getScene().names`, which is what the phone used to ask
 * and why its scene tiles were numbered squares with nothing on them.
 *
 * A gen-3 unit does not hand over scene names with the current scene. They live
 * in the preset, and the host will read them out of it — `/presets/{n}/summary`
 * answers with a `scenes` array — but only if somebody asks. The browser has
 * always asked. The phone never did, so it drew "1" through "8" while the Mac
 * two feet away drew DETUNERS, TRI CHORUS, WALL DELAY.
 *
 * Which matters more on the phone than on the Mac: the whole reason the tiles
 * are two across rather than four is to leave room for the NAME, because a name
 * is what a player thinks in between two bars. Without it the extra width buys
 * nothing.
 *
 * Empty rather than a throw. An AM4's summary never carries them — its names
 * are only in a full dump, which the phone may not ask for — so on an AM4 they
 * come from the computer's store instead (storedSceneNames), and until then
 * the tiles are numbered.
 */
export async function sceneNames(number) {
  if (!Number.isInteger(number)) return []
  try {
    const summary = await remoteRequest(`/presets/${number}/summary`)
    /*
     * The answer has to be about the preset we asked for. The host serves this
     * from whatever the unit last dumped, and a slow unit can answer for the
     * preset before this one — which would put the last song's scene names on
     * this song's tiles.
     */
    if (Number.isInteger(summary?.number) && summary.number !== number) return []
    const names = summary?.scenes
    if (!Array.isArray(names)) return []
    const clean = names.map((n) => (typeof n === 'string' ? n.trim() : ''))
    return clean.some((n) => n) ? clean : []
  } catch {
    return []
  }
}

/**
 * The computer's copy of the LOADED preset: its name and its scene names.
 *
 * GET /preset/grid answers from the same copy of the preset /preset/blocks
 * was built from, which the computer keeps for fifteen seconds — so asked just
 * after the chain it costs the unit nothing, where the summary above makes the
 * unit dump the whole slot again. The name is what says whether the copy is of
 * the preset on screen at all; see judgeCopy in own-echo.
 *
 * null when there is no answer (an older computer, a read that failed). An
 * AM4's answer comes out of the computer's small read of the preset's
 * structure rather than a copy of it, and from computer app 1.87.47 carries
 * the loaded preset's four scene names (rig.js am4LoadedNames); before that
 * its scene list was always empty.
 */
export async function presetCopy() {
  try {
    const res = await remoteRequest('/preset/grid')
    if (!Array.isArray(res?.scenes)) return null
    return {
      name: typeof res.name === 'string' ? cleanPresetName(res.name) : null,
      scenes: res.scenes.map((n) => (typeof n === 'string' ? n.trim() : '')),
      /* Which slot it is of, when the computer says (none does yet; see judgeCopy). */
      ...(Number.isInteger(res.number) && res.number >= 0 ? { number: res.number } : {})
    }
  } catch {
    return null
  }
}

/**
 * One preset's scene names, read off the unit by the computer.
 *
 * "Keep having issues showing the scene names on the AM4. Some of them work
 * some of them don't." An AM4's names are only inside a full preset dump, and
 * until now the only way to get one was a backup, which the host rightly will
 * not run for a phone. So the phone saw names only for presets the computer's
 * own window had happened to open. GET /presets/{n}/scenes is that dump as a
 * read that returns only the names, and the relay carries it.
 *
 * Three answers, never a throw: the names; an empty list when the unit
 * answered and its scenes are unnamed; null when nothing could be read — an
 * older computer app has no such route, or the unit did not answer. An answer
 * for another slot is null too: the last song's names must not land on this
 * song's tiles.
 */
export async function unitSceneNames(number) {
  if (!Number.isInteger(number) || number < 0 || demoDevice()) return null
  try {
    const res = await remoteRequest(`/presets/${number}/scenes`)
    if (!Array.isArray(res?.names)) return null
    if (Number.isInteger(res?.number) && res.number !== number) return null
    const names = res.names.map((n) => (typeof n === 'string' ? n.trim() : ''))
    return names.some((n) => n) ? names : []
  } catch {
    return null
  }
}

/** Which scene is live. Bypass states are per-scene, so this changes what else is true. */
export const getScene = () => remoteRequest('/scene')

/** Current tempo, in BPM. */
export const getTempo = () => remoteRequest('/tempo')

/*
 * WHEN THE UNIT'S OWN BEAT LAST FELL (lib/beatLock, lib/unitBeat).
 *
 * `unitBeatRoad` says how the beat can be heard here: 'computer', where the
 * computer app is asked how long ago the unit's last beat was; 'wire', over
 * Bluetooth or the USB cable, where the beat reaches this device itself and
 * nothing is asked; null in the demo and on a VP4, which is only ever sent
 * to. `askUnitBeat` is the computer's question, with this device's clock
 * read as it leaves and as the answer comes: the answer is only as good as
 * that round trip is quick, so the two are read here, right beside it.
 * The computer answers from what it has heard and asks the unit nothing.
 */
export const unitBeatRoad = () => (demoDevice() || onVp4 ? null : bluetoothWire() ? 'wire' : 'computer')
export async function askUnitBeat() {
  const asked = Date.now()
  const answer = await remoteRequest('/tempo/beat')
  return { answer, asked, answered: Date.now() }
}

/**
 * Every knob on one block, with the range each one moves over.
 *
 * The read a tone is designed against, and the one the write check below reads
 * back through. Live off the hardware rather than out of the host's grid cache
 * — gen3's blockParams opens a connection rather than reusing the dump — which
 * is what makes confirming a write mean anything from a phone, where the cache
 * cannot be cleared.
 *
 * With the catalog's known mistakes put right on the way in (Presence
 * Frequency is kHz, not Hz) — see lib/param-fixes.js.
 */
export const blockParams = async (eid) => fixRead(await remoteRequest(`/preset/blocks/${eid}/params`, EDITING))

/*
 * THE SAME READ, FOR EDIT'S KNOBS THAT FOLLOW THE UNIT (lib/liveKnobs, his
 * account until lib/features LIVE_KNOBS_FOR_EVERYONE). Over Bluetooth or the
 * unit's cable the wire reads it from the unit and never from the copy it
 * keeps a moment (`fresh`), and the timer's (`ifIdle`) only on a quiet line,
 * answered `skipped` with nothing sent otherwise (bleWire gen3Params); a
 * read of the unit's own report (`fresh: false`) is answered from that.
 * Through the computer it is the read above: the relay reads method, body
 * and deadline and nothing else, and the computer reads the unit each time.
 */
const LIVE_READS = Object.freeze({
  fresh: Object.freeze({ editing: true, fresh: true }),
  idle: Object.freeze({ editing: true, fresh: true, ifIdle: true }),
  kept: EDITING
})
export const liveBlockParams = async (eid, { fresh = true, ifIdle = false } = {}) =>
  fixRead(await remoteRequest(`/preset/blocks/${eid}/params`, ifIdle ? LIVE_READS.idle : fresh ? LIVE_READS.fresh : LIVE_READS.kept))
/** Whether the unit has sent a block report of its own on this Bluetooth or cable connection (bleWire reportsHeard). */
export const unitReportsHeard = () => (bluetoothWire()?.reportsHeard?.() ?? 0) > 0

/*
 * THE DEVELOPER'S BLOCK READER (lib/gen3-describe, bleWire gen3Describe): a
 * block of the preset the unit is on, read whole and asked to describe its
 * own settings. For a block no catalog names yet (the Axe-Fx III's NAM).
 * Only over the phone's own wire (Bluetooth, or the unit's USB cable into
 * this device), only on a gen-3 unit, and only for his account: the wire
 * answers it for nobody else, and never unless the request says it is the
 * reader's. It only asks; nothing is written.
 */
const READING = Object.freeze({ reading: true })
/* What is said where the reader cannot run: through the computer, in the demo, on a VP4. */
export const READER_NEEDS_THE_WIRE = 'The reader works through an adapter, or with the unit’s USB cable plugged into this device.'
const readerAsks = (path, more = null) => {
  const ble = demoDevice() || onVp4 ? null : bluetoothWire()
  if (!ble) return Promise.reject(Object.assign(new Error(READER_NEEDS_THE_WIRE), { status: 501 }))
  return ble.request(path, more ? { ...READING, ...more } : READING)
}
/** What it may be pointed at: the blocks of the preset the unit is on, [{effectId, name, known}], the ones Edit has no knobs for first. */
export const readerBlocks = () => readerAsks('/reader/blocks')
/** One block, read whole and asked about itself: {block, settings, asked, stopped, bulk, channel, channels, bypassed, unit}. */
export const describeBlockHere = (eid) => readerAsks(`/reader/blocks/${eid}`)
/** The developer's screen test (lib/screenTest): one page number to an AM4 or a VP4, and what it said of it: { ok, code }. */
export const sendUnitPage = (n) => readerAsks(`/reader/page/${n}`, { method: 'POST', body: {} })

/*
 * AN AXE-FX III'S NAM CAPTURES, FROM THIS DEVICE: the first empty slot, a
 * capture's record sent into a slot, a NAM block pointed at one.
 *
 * Over the device's own wire (an adapter, or the unit's USB cable into it)
 * the device sends the unit's messages itself (lib/nam-install, bleWire
 * namEmptySlot, namInstall, namPick): only on an Axe-Fx III, and only for
 * his account, since the wire answers it for nobody else and never unless
 * the request says it is the captures'.
 *
 * THROUGH THE COMPUTER (or the Raspberry Pi) the computer app sends them
 * (ForgeFX's three /nam routes, from the computer release that carries
 * them): "Why not over a raspberry pi?" (Justin, 14 November 2026). The
 * device hands it the packed record (lib/nam-travel) in one message, so
 * there is no count as it goes, and it is never sent twice (relay-rules
 * NOT_REPEATABLE). The computer writes a slot only when it reads <EMPTY>:
 * it has no replace, so `replace` is the wire's alone. An older computer
 * app is said in words. Only the developer's TONE3000 card calls these
 * (a test holds that), which is what keeps this his account's.
 */
const CAPTURING = Object.freeze({ capturing: true })
/* What is said where there is no unit to send to: the demo, and a VP4. */
export const CAPTURES_NEED_A_UNIT = 'Sending a capture needs an Axe-Fx III, through a computer, an adapter or its USB cable.'
export const CAPTURES_NEED_COMPUTER = 'Update the computer app to send a capture through it.'
/* Said of a unit the capture tools do not answer for: an FM3 or an older unit over the device's own wire, and through a computer app from before it knew the unit (an FM9's NAM came with firmware 13.00, in December 2026, and an AM4's with 3.00). The name is from when only an Axe-Fx III had captures. */
export const CAPTURES_ONLY_A_III = 'Captures go to an Axe-Fx III, an FM9 or an AM4. If yours is one of those, update the computer app.'
/* The picker's own words for a computer app from before the list of captures (lib/captureList): it sends nothing, so "send a capture" would be the wrong thing to say. */
export const CAPTURE_LIST_NEEDS_COMPUTER = 'Update the computer app to choose a capture from here.'
/* A computer app from before the routes answers 404 to the read and 403 to the writes; a unit that is not a III, 501. */
const captureSaid = (needsComputer) => (err) => {
  if (err?.status === 404 || (err?.status === 403 && err?.remoteBlocked)) throw Object.assign(new Error(needsComputer), { status: err.status })
  if (err?.status === 501) throw Object.assign(new Error(CAPTURES_ONLY_A_III), { status: 501 })
  throw err
}
/*
 * ONE CAPTURE JOB AT A TIME FROM THIS DEVICE. The capture tools take one job
 * and refuse a second ("already at work"), and since the picker in Edit
 * (lib/captureList) the device has two askers: the list, read a piece at a
 * time in the background, and the Developer card's send. Asked together, a
 * send was refused whenever a piece of the list was out, and the list gave
 * up during a send. So every capture request waits here for the one before
 * it: a send waits for one piece of the list at most (about a second), and
 * the list's pieces wait out a send.
 */
let captureLane = Promise.resolve()
const inCaptureLane = (run) => {
  const job = captureLane.then(run, run)
  captureLane = job.then(
    () => {},
    () => {}
  )
  return job
}
const captureAsks = (path, onWire = {}, throughComputer = undefined, needsComputer = CAPTURES_NEED_COMPUTER) =>
  inCaptureLane(() => captureAsksNow(path, onWire, throughComputer, needsComputer))
const captureAsksNow = async (path, onWire, throughComputer, needsComputer) => {
  if (demoDevice() || onVp4) throw Object.assign(new Error(CAPTURES_NEED_A_UNIT), { status: 501 })
  const ble = bluetoothWire()
  /* A unit that is not an Axe-Fx III (or an account the captures are not open to: lib/bluetooth capturesOverBluetooth) is answered "unsupported" by the wire, which is no sentence: the computer's own words for it. */
  if (ble) {
    return ble.request(path, { ...CAPTURING, ...onWire }).catch((err) => {
      if (err?.unsupported === true) throw Object.assign(new Error(CAPTURES_ONLY_A_III), { status: 501 })
      throw err
    })
  }
  return remoteRequest(path, typeof throughComputer === 'function' ? throughComputer() : undefined).catch(captureSaid(needsComputer))
}
/** Whether a capture sent now goes through the computer (one message, no count as it goes) and not the device's own wire. */
export const capturesThroughComputer = () => !demoDevice() && !onVp4 && !bluetoothWire()
/**
 * The first empty capture slot: { slot, heads: [{ slot, name, empty }], from? }, slot null where the first 128 are all taken.
 *
 * Over the device's own wire the search goes on from where this connection
 * has read every slot full (`from`, with only the slots read this time in
 * `heads`), a slot that says nothing is asked again, and `onProgress(slot,
 * again)` is told each slot as it is asked: a question a slot is a quarter
 * of a second each over an adapter, and thirty-odd of them were ten seconds
 * with nothing on the screen (15 November 2026). Through the computer it is
 * one request, answered whole from the first slot, and nothing is told.
 */
export const namEmptySlotHere = ({ onProgress } = {}) => captureAsks('/nam/empty', typeof onProgress === 'function' ? { onProgress } : {})
/* Whoever keeps a list of the unit's captures (lib/captureListHere) is told when one has been sent: its list is out of date. */
const captureWatchers = new Set()
/* How many sends of a capture are waiting or going from this device (the card sends one at a time). */
let capturesGoing = 0
/** Whether a capture is being sent from this device now: Edit's knobs that follow the unit read nothing meanwhile (lib/liveKnobs). */
export const captureGoing = () => capturesGoing > 0
/** Be told when the app has put a capture on the unit. Returns the way to stop being told. */
export const onCaptureSent = (fn) => {
  captureWatchers.add(fn)
  return () => captureWatchers.delete(fn)
}
/** A capture's record (lib/nam-install namRecord) into a slot: { slot, name, replaced, seconds, nameByte, closing } (the last two from the device's own wire and from a computer app that sends the name byte as packed; lib/captureSend reads them). `onProgress(sent, of)` as each message is taken, over the device's own wire. `filled` is for the wire's log alone: the name was filled out to all 31 places (namRecord's `fill`). */
export const namInstallHere = (slot, words, { replace = false, onProgress, filled = false } = {}) => {
  capturesGoing++
  return captureAsks(`/nam/slots/${slot}`, { method: 'POST', body: { words, replace, filled: filled === true }, onProgress }, () => {
    const record = namRecordTravels(words)
    if (!record) throw new Error('That is not a capture’s record.')
    return { method: 'POST', body: JSON.stringify({ record }) }
  })
    .finally(() => {
      capturesGoing--
    })
    .then((got) => {
      for (const fn of [...captureWatchers]) {
        try {
          fn(got)
        } catch {
          // A listener that fails is its own trouble, never the send's.
        }
      }
      return got
    })
}
/** What a pick asked while a capture is being sent is told: a send can take half a minute, and a pick that waited it out would land long after the tap. */
export const CAPTURE_BEING_SENT = 'A capture is being sent to the unit. Try again when it has finished.'
/**
 * NAM 1 (206) or NAM 2 (207) pointed at a slot: { block, slot, name }.
 * Refused at once while a capture is being sent from this device (the one
 * job the line above would make it wait half a minute for); behind a piece
 * of the list it waits its turn, about a second.
 */
export const namPickHere = (block, slot) => {
  if (capturesGoing > 0) return Promise.reject(Object.assign(new Error(CAPTURE_BEING_SENT), { status: 409 }))
  return captureAsks(`/nam/blocks/${block}/slot`, { method: 'POST', body: { slot } }, () => ({ method: 'POST', body: JSON.stringify({ slot }) }))
}
/** Which capture a NAM block is on now, asked of the unit: { block, slot, name }. An AM4's only (its wire answers it; an Axe-Fx III's comes with the block's own read). */
export const namWhichHere = (block) => captureAsks(`/nam/blocks/${block}/slot`)
/**
 * Some of the unit's capture slots' heads, in order from `from`, for the
 * picker in Edit (lib/captureList): { from, heads: [{ slot, name, by, make,
 * model, gearType, toneType, empty }], stopped? }. `stopped` is the slot
 * that said nothing, where one did. Reads only, the same either way the
 * device is connected: the wire's, or the computer's from the release that
 * has the list.
 */
export const namHeadsHere = (from, count) => captureAsks(`/nam/heads/${from}/${count}`, {}, undefined, CAPTURE_LIST_NEEDS_COMPUTER)

/** What the unit's footswitches can do — see lib/footswitches and the Footswitches page. */
export const fcModel = () => remoteRequest('/fc/model')
/** One switch's settings, by its path from fcStatePath; paced by readView. */
export const fcSwitch = (path) => remoteRequest(path)
/** Which layout and view are on now, and the layout names. Reads only; asked only where the computer has them (lib/footswitches). */
export const fcCurrent = () => remoteRequest('/fc/current')
export const fcNames = () => remoteRequest('/fc/names')

/**
 * What each knob of a kind of block does, from the computer's own help —
 * { params: { [paramId]: { blurb, tip? } } }, or null for a family or a unit
 * it has none for. See the "?" under a knob in Edit.
 */
export const blockHelp = async (slug) => {
  try {
    const h = await remoteRequest(`/help/blocks/${slug}`)
    return h && typeof h === 'object' && h.params ? h : null
  } catch {
    return null
  }
}

/*
 * ONE KNOB ASKED BY ITSELF, ON AN AM4 (or a VP4 driven as one). "After you
 * press buttons ... I hear an interruption from my amp" (a customer, 30
 * December 2026): sending the settings of a whole block interrupts an AM4's
 * sound, and every knob let go of had the block read whole to check it. The
 * unit answers one setting by itself in 64 bytes, which is how AM4-Edit
 * reads. Null where it did not, and the block is read as before: a computer
 * app older than 3.0.88 answers that address with its web page, and is not
 * asked it again (`refused`, which a new unit clears).
 *
 * NEVER FOR A BLOCK THAT IS READ ONE SETTING AT A TIME ANYWAY (the NAM
 * block, Pitch, a VP4's own: fractal-sysex AM4_NEW_BLOCKS). Both ends turn
 * that question down for those, the computer in words that say the unit did
 * not answer, so every NAM knob let go of was a failed request first and
 * counted as a problem (2 January 2027).
 */
async function oneKnob(eid, paramId) {
  if (!onAm4() || am4LevelHere(eid, paramId) || am4Block(Number(eid))?.own) return null
  const path = `/preset/blocks/${eid}/params/${paramId}`
  try {
    const one = await remoteRequest(path, EDITING)
    if (typeof one?.value === 'number' && one.id === paramId) return one
    refused.heard('GET', path, { status: 501 })
  } catch (err) {
    if (err?.linkDown) throw err
  }
  return null
}

/** One knob's current value, read back off the unit: { value }, with its place beside it (`norm`) where it was asked by itself. */
async function readParam(eid, paramId) {
  const one = await oneKnob(eid, paramId)
  if (one) return one
  const res = await blockParams(eid)
  return { value: (res?.named || []).find((p) => p.id === paramId)?.value }
}

/* ---------------------------------------------------------------- */
/* Changing                                                          */
/* ---------------------------------------------------------------- */

/** Load a stored slot into the edit buffer. Nothing is committed by doing this. */
export const selectPreset = (number, opts) =>
  told(`select preset ${number}`, timedTap(opts, () => (onVp4 ? vp4Preset(number, opts) : post('/preset/select', { number }, tapOf(opts)))))

/*
 * A VP4'S PRESET, BY PROGRAM CHANGE (lib/vp4-safety). The channel the player
 * set travels with it, as a field a computer app from before this ignores;
 * on one of those, nothing is sent, and the words say to update it. The
 * answer's `landed` is the computer's: false when it sent the Program Change
 * and could not see the VP4 change, which rig.loadPreset says in its words
 * and does not treat as a preset that landed.
 */
async function vp4Preset(number, opts) {
  const gate = vp4PresetGate(vp4Caps)
  if (gate) throw vp4Refusal(gate)
  return post('/preset/select', { number, ...vp4PresetFields(vp4Setup()) }, tapOf(opts))
}

/**
 * What a stored slot is called, without loading it.
 *
 * The one thing that turns Previous and Next into a preset list. Stepping
 * blind is fine for the slot either side of the one you are on and useless for
 * "get me to the one called SCHISM", which between songs is the whole question.
 *
 * `/presets/{n}` is the short read and the host allows it over the relay —
 * `relay-rules` lists it among the SLOW_READS, because on some units answering
 * means dumping the preset over serial first. That is why this is asked for one
 * slot at a time by the caller rather than in a loop here: a unit with 512
 * slots would be 512 serial reads, and the screen wants the first twenty.
 *
 * An empty slot is named as such rather than left blank, the same way the
 * loaded preset is, so a list of slots reads the same as the header does.
 */
/*
 * Told when the unit itself shows it is an original Axe-Fx III: asked for a
 * preset's name from 512 up it refused, or answered for another preset
 * (lib/rig seenOriginal). Never for silence, which a dropped answer looks
 * like too. The unit's own refusal, never the computer's: an engine that
 * refuses a number past its own count says nothing of the unit.
 */
let originalSeen = null
export const onOriginalSeen = (fn) => {
  originalSeen = fn
}
const saysOriginal = (number) => {
  try {
    originalSeen?.(number)
  } catch {}
}

export async function presetName(number, how) {
  let res
  try {
    res = await remoteRequest(`/presets/${number}`, how)
  } catch (e) {
    if (e?.original && number >= 512) saysOriginal(number)
    throw e
  }
  /*
   * From 512 up, an answer for another preset is that one missing (an
   * original Axe-Fx III asked about a Mark II's preset), never its name: the
   * engine passes on the number the unit answered for (an independent read,
   * 12 December 2026).
   */
  if (number >= 512 && Number.isInteger(res?.number) && res.number !== number) {
    saysOriginal(number)
    throw Object.assign(new Error(`This unit has no preset ${number}.`), { status: 404, original: true })
  }
  const name = typeof res?.name === 'string' ? res.name : null
  if (name === null) return { number, name: null, empty: false }
  return { number, name: cleanPresetName(name), empty: isEmptySlotName(name) }
}

/*
 * A NAME ALREADY IN THE LIST, ASKED OF THE UNIT AGAIN (lib/nameCheck).
 *
 * `namesCheckable` is where that may be done: the rows of the preset list on
 * any unit that can name a preset it is not on, over its own wire, and on an
 * FM3, FM9 or Axe-Fx III through a computer too, where a name is one small
 * question; and the names Play shows (`play`) only on those three over
 * Bluetooth or the cable, where the wire asks on an empty line and nowhere
 * else. Never in the demo, whose presets nobody moves, and never on a plain
 * VP4, which names no preset it is not on.
 */
const SMALL_NAMES = ['fm3', 'fm9', 'axefxiii']
export function namesCheckable(slug) {
  if (!slug || demoDevice() || onVp4) return { list: false, play: false }
  const small = SMALL_NAMES.includes(slug)
  const wire = Boolean(bluetoothWire())
  return { list: wire || small, play: wire && small }
}
const NAME_CHECKS = Object.freeze({ list: Object.freeze({ check: true }), play: Object.freeze({ check: true, calm: true }) })
/**
 * The unit's own word for one slot: `{ name, empty }`, or null where it gave
 * none: a blank through a computer is a unit that said nothing (the engine
 * never fails on silence), and an answer for another slot is not this one's.
 * Throws as any read does; `skipped` on the error is the wire saying the line
 * was in use and nothing was sent.
 */
export async function checkPresetName(number, { play = false } = {}) {
  const res = await remoteRequest(`/presets/${number}`, play ? NAME_CHECKS.play : NAME_CHECKS.list)
  if (typeof res?.name !== 'string' || (Number.isInteger(res.number) && res.number !== number)) return null
  const name = cleanPresetName(res.name)
  const empty = isEmptySlotName(res.name) || (!name && Boolean(bluetoothWire()))
  return name || empty ? { name, empty } : null
}

/**
 * Every name the computer has learned for this unit, in one request.
 *
 * The browser at the computer reads the stored names in the background — it
 * has the cable, and it leaves the port alone between slots — and writes the
 * lot into the computer's own document store as `preset-names-{unit}`. That
 * read costs the unit nothing at all: it never touches the serial port. Slot
 * number → name, where '' is a slot the unit said is empty. Null when the
 * computer has no list yet (an older app, or a unit it has not scanned), and
 * in the demo, which has no computer.
 */
export async function storedNames(slug) {
  /*
   * IN THE DEMO, THE UNIT ITSELF ANSWERS THIS.
   *
   * This used to return null in demo — correctly, on the face of it, since
   * there is no computer to have filed anything. But the other way a name can
   * be learned is GET /presets/{n}, and that is a stub on every gen-3 unit
   * and in the mock: 200 OK with an empty name. So the demo had NO source of
   * preset names at all, and the list drew 512 rows of "Empty" over a bank
   * that was sitting in the mock the whole time.
   *
   * "All presets are blank in the demo."
   *
   * The mock answers the same shape the computer's file does, so this is the
   * same read with a different post office.
   */
  const mock = demoDevice()
  if (mock) return typeof mock.storedNames === 'function' ? mock.storedNames() : null
  if (!slug) return null
  const doc = await remoteRequest(`/store/config/preset-names-${encodeURIComponent(slug)}`)
  const data = doc && typeof doc === 'object' && 'data' in doc ? doc.data : doc
  return data && typeof data === 'object' && !Array.isArray(data) ? data : null
}

/**
 * The scene names the computer has kept for one slot, or null.
 *
 * The browser writes them into the computer's store the moment it reads them —
 * `scene-names-{unit}:{slot}` — precisely so a phone can have them without the
 * dump. One small request; the unit is not involved.
 */
export async function storedSceneNames(slug, number) {
  /* A unit mid-switch can report slot -1; there is nothing filed under it.
     Over Bluetooth there is no computer, and no store to ask. */
  if (!slug || !Number.isInteger(number) || number < 0 || demoDevice() || bluetoothWire()) return null
  const doc = await remoteRequest(`/store/config/${encodeURIComponent(`scene-names-${slug}:${number}`)}`)
  const data = doc && typeof doc === 'object' && 'data' in doc ? doc.data : doc
  if (!Array.isArray(data)) return null
  const names = data.map((n) => (typeof n === 'string' ? n.trim() : ''))
  return names.some((n) => n) ? names : null
}

/**
 * Give the computer a slot's scene names this phone had to read the slow way,
 * so the next device to load the slot — this one included — gets them at once.
 * The same document the browser writes, in the same shape. Never awaited and
 * never fails anything: it only helps a later load.
 */
export function keepSceneNames(slug, number, names) {
  if (!slug || !Number.isInteger(number) || number < 0 || demoDevice() || bluetoothWire()) return
  if (!Array.isArray(names) || !names.some((n) => n)) return
  put(`/store/config/${encodeURIComponent(`scene-names-${slug}:${number}`)}`, { data: names, origin: 'fractal' }).catch(
    () => {}
  )
}

/**
 * The save handshake with the computer. See lib/saveViaComputer.
 *
 * A phone cannot write a slot — the computer refuses it — so it leaves the
 * request in the computer's store, and reads the computer's answer back from
 * the store. Both documents are the ones the browser has used for this since
 * the Save sheet learned to say "the computer writes it".
 */
export function parkSave(slug, request) {
  if (!slug) throw new Error('No unit to save on.')
  return put(`/store/config/${encodeURIComponent(`fractal.pendingSave.${slug}`)}`, {
    data: { ...request, at: Date.now() },
    origin: 'fractal'
  })
}

/**
 * Save with no computer, on the unit's own wire (lib/bleSave, bleWire
 * storePreset): the unit's edit buffer over the preset it is on. Handed to
 * the wire directly, as the demo's save is to the simulated unit below, and
 * never sent as POST /preset/store. With no such wire, or one that has no
 * save, it answers null and the caller says so.
 */
export async function saveOnWire(slot) {
  const wire = bluetoothWire()
  if (!wire || typeof wire.storePreset !== 'function') return null
  return wire.storePreset(slot)
}

/**
 * A backup kept on this device (lib/presetDump, bleWire presetDump and
 * presetLoad): the preset the unit has loaded, read whole on the unit's own
 * wire, and one sent back into its edit buffer. Handed to the wire directly,
 * as a save is. With no such wire, or one that has neither, null.
 */
export async function presetDumpOnWire(onProgress) {
  const wire = bluetoothWire()
  if (!wire || typeof wire.presetDump !== 'function') return null
  return wire.presetDump(onProgress)
}
export async function presetLoadOnWire(frames, options) {
  const wire = bluetoothWire()
  if (!wire || typeof wire.presetLoad !== 'function') return null
  return wire.presetLoad(frames, options)
}

/**
 * Save in the demo, which has no computer to ask: the simulated unit keeps the
 * preset on this phone.
 *
 * Handed to the simulated unit directly rather than sent as POST
 * /preset/store: that route is refused from a phone, rightly, and a phone
 * that asks for it anywhere is a phone with a Save that dies on a real rig.
 * On a rig, askComputerToSave is the way.
 */
export async function saveInDemo(slot) {
  const demo = demoDevice()
  if (!demo) throw new Error(`Only the demo saves on the ${deviceNoun()}.`)
  const res = demo.storePreset(slot)
  if (res && res.kept === false) throw new Error(`This ${deviceNoun()} would not keep it. It is saved until the app is closed.`)
  return Number.isInteger(res?.slot) ? res.slot : slot
}

export async function readSaveResult(slug) {
  if (!slug) return null
  const doc = await remoteRequest(`/store/config/${encodeURIComponent(`fractal.saveResult.${slug}`)}`)
  const data = doc && typeof doc === 'object' && 'data' in doc ? doc.data : doc
  return data && typeof data === 'object' ? data : null
}

/* Whether the computer has picked a request up: its own document, because
   phone builds already out there take any answer as the last word. */
export async function readSaveProgress(slug) {
  if (!slug) return null
  const doc = await remoteRequest(`/store/config/${encodeURIComponent(`fractal.saveProgress.${slug}`)}`)
  const data = doc && typeof doc === 'object' && 'data' in doc ? doc.data : doc
  return data && typeof data === 'object' ? data : null
}

/**
 * Backups (lib/backups): the computer's list of snapshots, and the request
 * left for it to take one, play one or put one back. The list is a read
 * and travels the relay; the three asks are documents in the computer's
 * store, as a save's is, since every /backup and /version write is refused
 * from a handset. Never in the demo or on the unit's own wire, where there
 * is no computer: the list is empty and an ask is refused.
 */
export async function listSnapshots(slot) {
  if (demoDevice() || bluetoothWire()) return []
  const res = await remoteRequest(`/versions${Number.isInteger(slot) ? `?location=${slot}` : ''}`)
  return Array.isArray(res?.versions) ? res.versions : []
}

export function parkBackupAsk(slug, request) {
  if (!slug || demoDevice() || bluetoothWire()) throw new Error('There is no computer to ask.')
  return put(`/store/config/${encodeURIComponent(`fractal.pendingRestore.${slug}`)}`, { data: request, origin: 'fractal' })
}

const backupDoc = async (name) => {
  const doc = await remoteRequest(`/store/config/${encodeURIComponent(name)}`)
  const data = doc && typeof doc === 'object' && 'data' in doc ? doc.data : doc
  return data && typeof data === 'object' ? data : null
}
export const readBackupResult = (slug) => (slug ? backupDoc(`fractal.restoreResult.${slug}`) : Promise.resolve(null))
export const readBackupProgress = (slug) => (slug ? backupDoc(`fractal.restoreProgress.${slug}`) : Promise.resolve(null))

/**
 * One of the computer's own settings, kept in its store's `config`
 * collection by name: its data, null when the computer has none by that name
 * (a 404, which is normal for one never written), or undefined when the
 * computer could not be asked. Never in the demo or over Bluetooth, where
 * there is no computer to ask. "Also let Axiom use this pedal" is one
 * (shared/axiom.mjs, components/AxiomSwitch).
 */
export async function readComputerSetting(id) {
  if (!id || demoDevice() || bluetoothWire()) return undefined
  try {
    const doc = await remoteRequest(`/store/config/${encodeURIComponent(id)}`)
    return doc && typeof doc === 'object' && 'data' in doc ? doc.data : (doc ?? null)
  } catch (err) {
    return err?.status === 404 ? null : undefined
  }
}

/** And write one, as the browser writes the computer's documents. */
export function writeComputerSetting(id, data) {
  if (!id || demoDevice() || bluetoothWire()) return Promise.reject(new Error('There is no computer to tell.'))
  return put(`/store/config/${encodeURIComponent(id)}`, { data, origin: 'fractal' })
}

/**
 * Whose names these are, on disk. The demo's are kept apart from the real
 * unit's — the browser does the same — so a look around the demo never leaves
 * a made-up name over a real slot.
 */
export const nameOwner = (slug) => (slug ? (demoDevice() ? `${slug}:demo` : slug) : null)

/** Switch scenes. */
export const setScene = (index, opts) => told(`scene ${index + 1}`, timedTap(opts, () => (onVp4 ? vp4Scene(index, opts) : post('/scene', { index }, tapOf(opts)))))

/*
 * A VP4'S SCENE, ON THE NUMBER THE PLAYER SET ON IT (lib/vp4-safety). Nothing
 * is sent until there is one, on a computer app that cannot, or on a number
 * held after a scene the VP4 did not show; the words say which. Sent, it
 * carries the number, the channel and which save of them this is. A scene
 * the computer sent and the VP4 did not show is an error in the computer's
 * words, and the number is held here until the player saves it again — as
 * it is at the computer. Never asked again by itself.
 */
async function vp4Scene(index, opts) {
  const setup = vp4Setup()
  const gate = vp4SceneGate(setup, vp4Caps)
  if (gate) throw vp4Refusal(gate)
  let res
  try {
    res = await post('/scene', { index, ...vp4SceneFields(setup) }, tapOf(opts))
  } catch (err) {
    if (vp4SceneMissed(null, err, setup)) holdVp4Setup(vp4Storage, undefined, setup.savedAt)
    throw err
  }
  if (vp4SceneMissed(res, null, setup)) {
    holdVp4Setup(vp4Storage, undefined, setup.savedAt)
    throw vp4Refusal(res.message || vp4SceneUnconfirmed(index, setup.sceneCc, setup.midiChannel))
  }
  return res
}

/** Engage or bypass a block. The live scene is what remembers it. */
export const setBypass = (eid, bypassed, opts) =>
  told(`block ${eid} ${bypassed ? 'off' : 'on'}`, timedTap(opts, () => post(`/preset/blocks/${eid}/bypass`, { bypassed }, tapOf(opts))))

/** Switch a block's channel. Channels are A–D and hold independent settings. */
export const setChannel = (eid, channel, opts) =>
  told(`block ${eid} channel ${channel}`, timedTap(opts, () => post(`/preset/blocks/${eid}/channel`, { channel }, tapOf(opts))))

/** Set the tempo outright. */
export const setTempo = (bpm, opts) => told(`tempo ${bpm}`, post('/tempo', { bpm }, tapOf(opts)))

/**
 * One tap of the tempo.
 *
 * The single relayed request that must never be sent twice — it is a beat, and
 * a resend is a beat that never happened. The relay knows; see `repeatable` in
 * the rules.
 */
export const tapTempo = () => told('tap tempo', post('/tempo/tap'))

/**
 * One looper button, down (on) or up. Never sent twice by the relay: a second
 * press is a second press. See lib/looper for which ones latch.
 */
export const looperControl = (eid, action, on, opts) =>
  told(`looper ${action} ${on ? 'down' : 'up'}`, post('/preset/looper/control', { eid, action, on }, tapOf(opts)))

/** Where the looper's playhead is and what the loop looks like. A read; empty for a block that is not a looper. */
export const looperTelemetry = (eid) => remoteRequest(`/preset/looper?eid=${eid}`)

/**
 * Start or stop the unit's tuner.
 *
 * Starting it is allowed remotely and works. Seeing the readings is a different
 * question, and the answer is at the Mac rather than here: the host bridges
 * discrete change events and filters the roughly eight-per-second telemetry
 * streams, the tuner among them. So a phone can start the poll and then never
 * see a needle move. The tuner says exactly that after five silent seconds.
 */
export const setTuner = (on, opts) => post('/tuner', { on }, tapOf(opts))

/** The same, and the AM4's or VP4's Tuner setting given a free MIDI number where it has none (lib/am4-tuner-set). The answer's `assigned` says whether it took; a computer app from before 3.0.63 answers without it. */
export const giveTuner = () => post('/tuner', { on: true, assign: true })

/**
 * Keep the AM4's own tuner up a while longer, on a computer whose open said
 * it would (`keepMs`; see rig.keepUnitTuner). It opens nothing: with the
 * tuner closed, that computer answers {ok: false} and does nothing.
 */
export const renewTuner = (opts) => post('/tuner', { on: true, keep: true }, tapOf(opts))

/**
 * The demo's tuner readings, for the phone to drive itself.
 *
 * Null on a real rig, where the readings arrive off the relay and a second
 * source would fight them. See rig.writeTuner for why the phone needs this at
 * all and the browser does not.
 */
export const demoTuner = () => demoDevice()?.tunerStream?.() || null


/* ---------------------------------------------------------------- */
/* Writing a tone                                                    */
/* ---------------------------------------------------------------- */

/**
 * Swap the model on a block — a Plexi for a Recto.
 *
 * Discrete by nature: a model is an ordinal out of a fixed list, and
 * normalising one would be meaningless. Option 2 of 5 is not "40% of the way
 * along".
 */
export const setType = (eid, value) => told(`block ${eid} model ${value}`, post(`/preset/blocks/${eid}/type`, { value }, EDITING))

/**
 * A cab block as the host sees it: which mode it is in (an IR, or DynaCab),
 * which DynaCab and which IR each slot holds, and which parameter holds each.
 *
 * The browser's `cabState`, on the same route. A cab has no "type" for the
 * model change above to write — see lib/cab-pick.js — so this is where the
 * cab picker reads what the block is really playing.
 */
export const cabState = (eid) => remoteRequest(`/preset/blocks/${eid}/cab`, EDITING)

/**
 * The unit's IR names by bank — the browser's `listIrBanks`, on the same
 * route. A bare bank → names map; his own User IRs are not in it, because the
 * host cannot read their names yet. See irBanks in lib/cab-pick.js.
 */
export const listIrBanks = () => remoteRequest('/cab/irs', EDITING)

/**
 * The unit's own metronome, on or off: Setup → Global → Metronome.
 *
 * Which number that is depends on the unit (see shared/metronome.mjs), so a
 * unit with none the app knows how to switch answers unsupported rather than
 * having a guessed number written to it. Never in the demo: the simulation
 * makes no sound, and nothing should be written on its behalf.
 */
export const setUnitMetronome = (slug, on) => {
  const ask = unitMetronomeRequest(slug, on)
  /* The demo's units click in the demo: "the unit didn't take it" there was a fault nobody had. */
  if (!ask || demoDevice()) return Promise.resolve(ask ? { ok: true, simulated: true } : { ok: false, unsupported: true })
  return told(`metronome ${on ? 'on' : 'off'}`, put(ask.path, ask.body))
}

/**
 * What the unit says its metronome switch is at, for the log only.
 *
 * "The unit metronome click is not working." The write is answered "ok"
 * whenever the unit does not object, so "ok" proves nothing — and nobody has
 * yet seen an FM3 act on its switch. This reads it straight back, so the next
 * pasted log says whether it landed. Never shown on screen: reading the
 * Global block back is as unproven as the switch itself. null when nothing
 * came back.
 */
export async function readUnitMetronome(slug) {
  const how = unitMetronome(slug)
  if (!how || how.kind !== 'block' || demoDevice()) return null
  const eid = how.eid
  try {
    const res = await post(`/preset/blocks/${eid}/readrange`, { pids: [how.paramId] })
    const value = res?.[how.paramId] ?? res?.[String(how.paramId)]
    return Number.isFinite(value) ? value : null
  } catch {
    return null
  }
}

/**
 * Set a discrete selector — a cab's mode, a slot's DynaCab — to an ordinal.
 *
 * Not a knob, so not normalised: option 11 of 45 is the eleventh cab, not a
 * quarter of the way along. It goes out on the discrete path with the number
 * intact, the way the browser's `setEnum` sends it.
 */
export const setEnum = (eid, paramId, ordinal) =>
  told(`block ${eid} param ${paramId} → ${ordinal}`, put(`/preset/blocks/${eid}/params/${paramId}`, { value: ordinal, continuous: false }, EDITING))

/*
 * THE AM4 AMP'S OUT BOOST, for its pedal on Play (lib/am4-boost, which says
 * which route and which body; rig.js hands them in).
 *
 * The read is the amp's own params read, which the computer answers out of
 * the copy of the preset it made for the chain read just before: asked
 * straight after one, nothing goes to the unit.
 */
export const readAmpBoost = (path) => remoteRequest(path)

/*
 * The write is a tap, so it carries the press's deadline, which a knob's PUT
 * never does. One absolute value. And the AM4 answers ok:false to writes that
 * landed (it never confirms one over USB: the lock's _why), so that answer is
 * logged as sent, never as refused.
 */
export const setAmpBoost = (ask, opts) => {
  const what = `amp boost ${ask?.body?.value === 1 ? 'on' : 'off'}`
  return remoteRequest(ask.path, { method: ask.method, body: JSON.stringify(ask.body), ...(tapOf(opts) || {}) }).then(
    (r) => {
      logDebug('write', what, r?.ok === true ? 'ok' : 'sent (the AM4 does not confirm it)')
      return r
    },
    (err) => {
      logDebug('write', what, `failed — ${err?.message || err}`)
      throw err
    }
  )
}

/**
 * Every model a block family offers, with what each one is modelled on.
 *
 * The lineage is put on here rather than asked for: an FM3 reading from its own
 * device cache does carry it and wins, and an AM4 carries none of it at all. So
 * the catalog fills in the nulls — the same catalog the browser uses, copied by
 * `npm run sync:rules`, because the same amp being two amps on two screens is
 * worse than it being a code word on both.
 */
export const blockTypes = async (slug) =>
  withLineage(slug, (await remoteRequest(`/blocks/${slug}/types`, EDITING)) || [])

/* ---------------------------------------------------------------- */
/* Changing the chain itself                                         */
/* ---------------------------------------------------------------- */

/**
 * Placeable blocks for whichever unit is attached.
 *
 * It has to come from the unit: an FM3 and an AM4 use entirely different type
 * numbering, so a hardcoded list would place the wrong blocks on the wrong unit
 * while looking like it worked. `page` is the block's own type code and goes
 * straight back to `placeBlock`.
 */
export const blockCatalog = async () => {
  const res = await remoteRequest('/blocks')
  const list = Array.isArray(res) ? res : []
  /* A VP4 driven as an AM4 (capabilities.likeAm4): the AM4's list, less the amp a VP4 does not have. Quick build put one in his VP4's preset, which then held a block nothing could read (16 December 2026). */
  return chainCaps?.likeAm4 === true ? list.filter((b) => String(b?.slug || b?.family || b?.id || '').toLowerCase() !== 'amp') : list
}

/**
 * Put a block in a cell, or clear it with blockId 0.
 *
 * THIS WRITES STRUCTURE RATHER THAN A VALUE, which is the reason everything
 * around it is careful. A knob written wrongly sounds wrong and is one drag
 * from right; a block placed in the wrong cell is a preset somebody has to
 * rebuild. The row and column are DISPLAY coordinates — the ones /preset/blocks
 * reports — and the wire's own numbering is added once, here, by the shared
 * rule both apps are handed.
 *
 * The unit answers `ok:false` to writes that landed. See `doubtfulWrite`: that
 * answer is reported and never acted on.
 */
export const placeBlock = async (row, col, blockId) => {
  await chainReadFirst()
  return put('/preset/grid/cell', { ...toWireCell(row, col), blockId })
}

/*
 * OVER BLUETOOTH, WITH THE CHAIN EDITOR OPEN, THE GRID IS READ BEFORE A
 * WRITE THAT WOULD BE REFUSED FOR WANT OF IT. The wire takes a place or a
 * cable only for the chain as it was read since the last scene or preset
 * change (bleWire chainSeen). Quick build and a move read the grid first
 * themselves; the editor's Add and Remove, written for the computer, which
 * has no such rule, do not, and a scene tapped since the chain was read (or
 * an AM4, whose chain read is not its grid read) had every Add answered
 * "Try it again", for good. The layout is the same after a scene change,
 * so the read vouches for what is on screen; the wire's own checks still
 * stand behind it. Nothing through the computer or in the demo.
 */
async function chainReadFirst() {
  const wire = placedChain && !demoDevice() && !onVp4 ? bluetoothWire() : null
  if (!wire || typeof wire.chainRead !== 'function' || wire.chainRead()) return
  try {
    await remoteRequest('/preset/grid', { kept: true, onProgress: tellPlaced })
  } finally {
    tellPlaced(null)
  }
}

export const clearCell = (row, col) => placeBlock(row, col, 0)

/**
 * Every occupied cell of the grid, blocks AND the bare wires (shunts) between
 * them, each with the rows of the column before it that feed it. What the
 * row editor draws its joins from — see shared/split-chain.mjs. The same
 * preset read the chain comes from, so the computer usually answers it out of
 * the copy it has just made.
 *
 * `onProgress({ got, of })` is told how far the read has got where the
 * device's own wire reads the whole preset for it (bleWire gen3DumpGrid: half
 * a minute from an Axe-Fx III over an adapter), as a capture's send is told
 * (namInstallHere). Through the computer only `{ id, method, path, body }`
 * goes on the relay (relay.js relaySend), so it never leaves the phone and is
 * never told: that read takes half a second.
 */
export async function gridCells({ onProgress } = {}) {
  const kept = keptAsk()
  const res = await remoteRequest('/preset/grid', typeof onProgress === 'function' ? { ...kept, onProgress } : kept.kept ? kept : undefined)
  return Array.isArray(res?.cells) ? res.cells : []
}

/** Connect or cut a cable from one cell to a row in the next column. */
export const setCable = (srcRow, srcCol, destRow, connect = true) =>
  told(
    `cable row ${srcRow + 1} column ${srcCol + 1} → row ${destRow + 1}${connect ? '' : ' cut'}`,
    chainReadFirst().then(() =>
      post('/preset/grid/cable', {
        ...toWireCable(srcRow, srcCol, destRow),
        connect
      })
    )
  )

/**
 * Run a wire the length of a row: every cell through to the one feeding the
 * output.
 *
 * WITHOUT THIS A BUILT CHAIN MAKES NO SOUND. Placing a block fills a cell; it
 * does not join that cell to anything, and an empty slot has no cabling in it
 * at all. Five blocks went in, every value landed, the unit read them back, the
 * preset saved — and none of it was in the signal path.
 *
 * Every answer is collected rather than thrown: a refusal is worth saying out
 * loud, but it must not undo a placement that worked, and re-asserting a cable
 * that already exists is not an error either.
 */
export async function wireRow(row, lastCol) {
  const results = []
  for (const col of cableColumns(lastCol)) {
    try {
      const res = await setCable(row, col, row)
      results.push({ col, ok: res?.ok !== false })
    } catch {
      results.push({ col, ok: false })
    }
  }
  const refused = results.filter((r) => !r.ok).length
  return { cables: results.length, refused }
}

/**
 * What this unit can attach to a control, and where.
 *
 * A modifier is what makes a preset RESPOND rather than sit still: an envelope
 * follower on drive so it cleans up when you back off, an expression pedal on
 * delay mix. Everything else this app writes is a static value.
 *
 * The answer carries `bindingSupported`. An AM4 serves the modifier list and
 * reports the wire binding unsupported — the data is there, the binding is not —
 * so the screen that offers this has to read that flag rather than assume. An
 * Attach button that cannot attach is worse than no Attach button.
 */
export const modifierModel = () => remoteRequest('/mod/model', EDITING)

/** A block's stored values as whole numbers — a modifier slot's binding. See lib/mod-read. */
export const rawBlock = (eid) => remoteRequest(`/preset/blocks/${Number(eid)}/raw`, EDITING)

/** Attach a source to a control, in one of the unit's modifier slots. */
export const bindModifier = (slot, targetEffectId, targetParam, source) =>
  told(
    `modifier ${slot}: ${source} → block ${targetEffectId} param ${targetParam}`,
    post('/mod/bind', { slot, targetEffectId, targetParam, source }, EDITING)
  )

/** Name the preset, and name a scene. Both land in the edit buffer only. */
export const setPresetName = (name) => told(`preset name “${name}”`, post('/preset/name', { name }, EDITING))
export const setSceneName = (index, name) => told(`scene ${index + 1} name “${name}”`, post('/scene/name', { index, name }, EDITING))

/**
 * Write one knob and do not wait to be told it landed.
 *
 * `setParamConfirmed` below is the right call for a knob somebody let go of:
 * it reads the value back, because this hardware accepts a write it then
 * ignores and reports success either way.
 *
 * It is the WRONG call for a slider being dragged. Confirming costs a second
 * round trip per value, and the volume slider sends one per frame — so the
 * read-backs alone would put the unit minutes behind a thumb. The volume
 * control uses this instead and coalesces on the way in (see lib/volume's
 * `latestWriter`, shared with the Mac): one write on the wire, newest value
 * wins, and the last one is confirmed when the drag ends.
 */
export function setParam(eid, paramId, value, param, continuous) {
  if (am4LevelHere(eid, paramId)) return setAm4Level(eid, paramId, value, param)
  const norm = toNormalized(value, param)
  if (norm === null) {
    // A guessed value is worse than no value: it lands somewhere real and
    // sounds like a decision somebody made.
    return Promise.reject(new Error(`No range known for ${param?.name || `parameter ${paramId}`}.`))
  }
  return put(
    `/preset/blocks/${eid}/params/${paramId}`,
    {
      value: norm,
      continuous: continuous ?? preferredEncoding(eid, paramId)
    },
    EDITING
  )
}

/**
 * Write one knob, on whichever of the two paths the unit actually honours.
 *
 * The device accepts a write it then ignores, and reports success either way,
 * so confirming is the only way to know it landed. Tolerance is proportional
 * because the unit rounds — asking for 40 Hz can read back 39.998.
 *
 * Which path to try first is not a guess: encoding.js records that starting on
 * the discrete path slams every AM4 knob to its minimum before the retry
 * corrects it, which is audible. That file is generated from the browser's copy
 * so the two apps cannot drift on it.
 *
 * THE READ-BACK IS READ TWICE BEFORE A MISS IS CALLED. "The volume didn't
 * take" on a slider whose level was exactly where it had been put: a check
 * that reads once and believes it calls a write that landed a write that did
 * not. So if the number does not agree, the check waits a moment and reads
 * once more before saying so. A miss costs two reads and half a second. A
 * false "didn't take" costs trust in the one screen that has to be believed.
 *
 * It used to send DELETE /device/cache before each read, to make the computer
 * "forget what it last read". The computer keeps no copy of a block's values
 * to forget — they are read off the unit every time — and that route deletes
 * its saved profile of the FM3, which is only missed at the next reconnect.
 */

/** How long to give the unit before the second read of a value that came back wrong. */
export const READ_BACK_AGAIN_MS = 400

/*
 * A setting the unit keeps as a whole number (over Bluetooth or a cable,
 * gen3-edit isWhole: Bit Reduce, Number of Taps) is asked for, and checked,
 * as the whole number it will be: 10.46 is sent as 10, and a read of 10 is
 * what was asked, not a miss.
 */
const askedAs = (value, param) => (param?.whole === true && Number.isFinite(value) ? Math.round(value) : value)

/*
 * A unit whose every knob goes one way only (setParamConfirmed): the three
 * gen-3 units, by the computer's own word for them, and an AM4 (and a VP4
 * driven as one). The other way is taken in the setting's OWN units there
 * too: an Attack of 0.525 ms that a rounded read called a miss was sent
 * again and went to 100 ms (his VP4, 20 December 2026). VP4-Edit sends a
 * knob its place and never anything else.
 */
const oneWayKnobs = () => chainCaps?.gridRouting === true || onAm4()

/*
 * AN AM4'S OWN LEVELS (lib/am4-level: its Preset Level and its four scene
 * levels, at register 42, which no slot holds), by their address: on an AM4
 * (four slots in a line, not a VP4, not the demo) and nowhere else. Block
 * 42 is an FM3's, FM9's and Axe-Fx III's Output 1 too, and nothing of
 * theirs is touched by any of this.
 *
 *   - THE PLACE IS THE APP'S OWN, along -20 to +20 dB to a tenth
 *     (am4LevelPlace), never worked out from the range of the row handed in:
 *     the wire turns it back along -20 to +20, and a row from any other
 *     range (an FM3's Output Level is -80 to +20) would be another level.
 *     A row that is not one of the levels' own (dB, -20 to +20, carrying
 *     the preset it was read on), or a value outside it, sends nothing.
 *   - The write carries the preset the row was read on (`at`), which the
 *     wire holds it to.
 *   - ONE WAY ONLY, and never remembered: a miss is answered with what the
 *     AM4 holds, never a second write, and the encoding store's key (42:id)
 *     is a gen-3 Output 1's too.
 *   - THROUGH A COMPUTER ONLY AFTER A READ THE NEW ENGINE MARKED
 *     (am4LevelShut, am4LevelsRead). Every computer app before lib/am4Volume
 *     AM4_VOLUME_FROM answers an empty list at that register and would send
 *     another write there (the place write, or the raw number, any setting,
 *     no floor). The engine from that release (ForgeFX am4Levels.ts) marks
 *     its answer `levels: 'am4'`; a level is written through a computer only
 *     where the last read of the register on this unit came back so marked,
 *     from the computer driven now. Anything else: nothing is sent. WHICH
 *     COMPUTER is taken before the read is sent and again as its answer
 *     comes (another picked, or the relay's own move, while the read was
 *     out: the answer may be either's, and marks neither), by the pick and
 *     by the computer's own name where one is known (am4Computer). A read
 *     there that fails lets go of the mark, and so does a unit detected
 *     afresh and the rig's own word that the computer changed or the link
 *     started clean (forgetAm4Levels).
 *   - `silent` (the AM4 did not say which preset it is on) is thrown as
 *     not answering, with the level kept: the engine keeps its read too.
 *     A READ the engine answers 409 (the AM4 changed preset under it,
 *     twice) is said as that ('moved'), every other failure as silence.
 *   - THE ENGINE'S TWO REFUSALS ARE THE WIRE'S (am4LevelAnswered): `moved`
 *     (the AM4 is on another preset than the level was read on, or it has
 *     not been read) and `scene` (another scene than that level's) are
 *     thrown as the 409s the wire throws, in its words, so the pop-up treats
 *     both roads alike. Never PUT /device/param, the engine's other door.
 */
const onAm4 = () => !demoDevice() && !onVp4 && chainCaps?.slotModel === 'linear' && chainCaps?.slotCount === 4
const am4LevelHere = (eid, paramId) => onAm4() && isAm4Level(eid, paramId)
/* The last read of an AM4's level register that came THROUGH A COMPUTER marked as the new engine's own, and which computer answered it. Null after any read there that was not, and at every detect. */
let am4LevelsRead = null
/* The computer the reads go to now: the one picked (null with one computer, or none picked yet), and its own name where the relay knows it (the pick's, or the one computer heard). */
function am4Computer() {
  const chosen = remoteChosenHost() ?? null
  const hosts = remoteHosts()
  return { chosen, name: chosen ?? (Array.isArray(hosts) && hosts.length === 1 ? hosts[0] : null) }
}
const am4SameComputer = (a, b) => !!a && !!b && a.chosen === b.chosen && a.name === b.name
const am4LevelsPath = (method, path) => method === 'GET' && path === `/preset/blocks/${AM4_LEVEL_BLOCK}/params` && onAm4()
/* Called by the seam (remoteRequest) with every answer that came through a computer, and by nothing else: never the demo's, never the wire's. `asked`: the computer as it was when the read was sent. */
function am4LevelsNoted(method, path, read, asked) {
  if (am4LevelsPath(method, path)) {
    const now = am4Computer()
    am4LevelsRead = read?.levels === 'am4' && Array.isArray(read?.named) && am4SameComputer(asked, now) ? now : null
  }
  return read
}
/* And with every failure there: the mark goes, and the engine's 409 (the AM4 changed preset under the read) is said as the wire says its own. */
function am4LevelsMissed(method, path, err) {
  if (am4LevelsPath(method, path)) {
    am4LevelsRead = null
    if (err?.status === 409 && err.am4Level === undefined) err.am4Level = 'moved'
  }
  return err
}
/** The rig's word that the computer changed, or the link started clean: no level read before it opens a write after it. */
export function forgetAm4Levels() {
  am4LevelsRead = null
}
const am4LevelShut = (eid, paramId) => am4LevelHere(eid, paramId) && !bluetoothWire() && !am4SameComputer(am4LevelsRead, am4Computer())
/* What the engine answered a level write with, as the wire would have said it: its `moved` and `scene` thrown, anything else handed on. */
function am4LevelAnswered(res) {
  if (bluetoothWire() || res === null || typeof res !== 'object') return res
  if (res.silent === true) throw Object.assign(new Error(AM4_LEVEL_SILENT), { status: 504 })
  if (res.moved === true) throw Object.assign(new Error(AM4_LEVEL_UNREAD), { status: 409, am4Level: 'unread' })
  if (res.scene === true) throw Object.assign(new Error(AM4_LEVEL_OTHER_SCENE), { status: 409 })
  return res
}
const AM4_LEVEL_UNSENT = Object.freeze({ ok: false, unsent: true })
/* What goes to the wire for an AM4 level, or null where nothing may. */
const am4LevelBody = (eid, paramId, value, param) => {
  if (am4LevelShut(eid, paramId) || !am4LevelRowOk(param)) return null
  const place = am4LevelPlace(am4Tenth(value))
  return place === null ? null : { value: place, continuous: true, at: param.at }
}
function setAm4Level(eid, paramId, value, param) {
  const body = am4LevelBody(eid, paramId, value, param)
  if (!body) return Promise.resolve({ ...AM4_LEVEL_UNSENT })
  return put(`/preset/blocks/${eid}/params/${paramId}`, body, EDITING).then(am4LevelAnswered)
}

export async function setParamConfirmed(eid, paramId, value, param, { still } = {}) {
  value = am4LevelHere(eid, paramId) ? am4Tenth(value) : askedAs(value, param)
  const norm = toNormalized(value, param)
  if (norm === null && !am4LevelHere(eid, paramId)) {
    // A guessed value is worse than no value: it lands somewhere real and
    // sounds like a decision somebody made.
    throw new Error(`No range known for ${param?.name || `parameter ${paramId}`}.`)
  }

  const write = (continuous) =>
    put(`/preset/blocks/${eid}/params/${paramId}`, { value: norm, continuous }, EDITING)
  /* An AM4's own level (above): the app's own place and the row's preset, one way, or nothing at all ("not sent", which is its answer below). */
  const level = am4LevelHere(eid, paramId)
  const send = (continuous) => (level ? setAm4Level(eid, paramId, value, param) : write(continuous))

  /* What the unit read back last, so a write that did not take can say what
     the unit is holding instead — which is the difference between "the app
     is broken" and "the unit is setting this itself". */
  let actual = null
  /* What the last read was, where the unit was asked for this knob by itself: { value, norm }, and nothing else of the block has been read. */
  let one = null
  /* Whether a read of the check now running came back with a number at all. */
  let heard = false
  const agrees = () =>
    typeof actual === 'number' && Math.abs(actual - value) <= Math.max(0.05, Math.abs(value) * 0.02)
  const who = `${param?.name || `param ${paramId}`} on block ${eid}`
  /*
   * WRITTEN TO THE LOG WHEN IT MISSES, in numbers. "The volume didn't take.
   * The unit is holding it at +0.8 dB" — and nothing said what had been
   * asked for, which encoding went, or what the second read saw. Every miss
   * now leaves that line, so the next log says which of those it was instead
   * of leaving it to be guessed.
   */
  /*
   * A VALUE NOBODY WANTS ANY MORE IS NOT JUDGED (`still`, which whoever
   * asked may hand in: does it still want THIS value checked?). The volume's
   * − and + send each press at once and check once the presses stop, and a
   * press made while a check is reading back is read back in its place:
   * "asked 1.5, read 0.5 … read -0.5 … did not take", three presses of − on
   * an AM4 that had taken every one (Justin's log, 9 December 2026). A check
   * that finds its value superseded stops there: no second read, no "did
   * not take", and above all no write of the OLD value the other way, which
   * on a unit with two ways would have put the level back where the thumb
   * had just left. The newer value's own check follows it. Nothing changes
   * for a caller that hands in no `still`.
   */
  const dropped = () => typeof still === 'function' && still() !== true
  /*
   * What this function knows is only that the value is no longer wanted:
   * a newer one was asked for, or whatever it was for has gone (the volume
   * pop-up's level after another preset). So the line says that, with the
   * last read where there was one, and `retried` says whether the other way
   * had already been sent (an independent read, 9 December 2026: the line
   * blamed a newer value for a footswitch, and dropped the number read).
   */
  const superseded = (retried = false) => {
    logDebug(
      'set',
      `${who}: ${value} is no longer wanted (a newer value was asked for, or what it was for has gone)`,
      `not judged${actual === null ? '' : `, the last read said ${actual}`}; nothing more is read or sent for it`
    )
    return { ok: false, superseded: true, continuous: null, retried, actual }
  }
  const landed = async (continuous) => {
    heard = false
    for (let go = 0; go < 2; go++) {
      if (go) await new Promise((r) => setTimeout(r, READ_BACK_AGAIN_MS))
      if (dropped()) return null
      try {
        const read = await readParam(eid, paramId)
        actual = read.value
        one = typeof read.norm === 'number' ? { value: read.value, norm: read.norm } : null
      } catch {
        actual = null
        one = null
      }
      if (typeof actual !== 'number') actual = null
      else heard = true
      if (agrees()) return true
      if (dropped()) return null
      logDebug(
        'set',
        `${who}: asked ${value}, read ${actual === null ? 'nothing' : actual}`,
        `${continuous ? 'continuous' : 'discrete'}, read ${go + 1} of 2`
      )
    }
    return false
  }

  /*
   * A WAY THIS WIRE NEVER SENDS. Over Bluetooth or a unit's own USB cable a
   * gen-3 knob is only ever sent its place along its travel (gen3-edit ONE
   * WAY ONLY), and the other way is answered {ok: false, unsent: true}:
   * nothing went, so there is nothing to read back for it.
   */
  const unsent = (r) => r !== null && typeof r === 'object' && r.unsent === true

  /*
   * AND THROUGH THE COMPUTER THE SAME (16 November 2026). An FM3, FM9 or
   * Axe-Fx III (the units whose driver lays cables, `gridRouting`) is sent a
   * knob's place and nothing else, by this end, whatever the wire would do:
   * ForgeFX's other way (setParam with continuous false) sends the 0-to-1
   * place as a TYPED value, which the unit takes in the setting's own units,
   * so a miss the check heard was followed by a write that put the knob at
   * its minimum or maximum. What the check read is the answer.
   */
  const oneWay = oneWayKnobs() || level
  let first = oneWay ? true : preferredEncoding(eid, paramId)
  let sent = await send(first)
  /* The way remembered for this knob (through a computer, say) is one this wire never sends: the other one is the first. */
  if (unsent(sent)) {
    /* An AM4's level has no other way: unsent is the answer. */
    if (level) return { ok: false, continuous: null, retried: false, unsent: true, actual: null }
    first = !first
    sent = await send(first)
    if (unsent(sent)) return { ok: false, continuous: null, retried: false, unsent: true, actual: null }
  }
  /* An AM4 the computer had to tell more than once (ForgeFX am4Receipt): how lossy its cable or its computer is, in the log. */
  if (sent?.sends > 1) logDebug('set', `${who}: ${sent.ok ? 'got through' : 'no receipt'} at send ${sent.sends}`, `asked ${value}`)
  const took = await landed(first)
  if (took === true) {
    if (!level) rememberEncoding(eid, paramId, first)
    return { ok: true, continuous: first, retried: false, ...(one ? { one } : {}) }
  }
  if (took === null) return superseded()

  /*
   * A CHECK THAT HEARD NOTHING IS NOT A REASON TO WRITE AGAIN (the browser's
   * rule, src/lib/forgefx.js, which the phone had lost). The other way is
   * there for one fault: a unit that took the write and holds another
   * number. A unit that answered neither read has said nothing of the kind,
   * and the other way is no repeat of the first: on an FM3 a typed write is
   * taken in the setting's OWN units, so the 0-to-1 place sent that way put
   * Look-Ahead Time (0 to 2 ms) at its maximum and Bit Reduce at nought
   * (his FM3, 16 November 2026), after a check that had read nothing at all.
   * So: no second write, no more reads, and Edit says it could not check.
   */
  if (!heard) {
    logDebug('set', `${who}: the unit answered neither read, so nothing more was sent`, `asked ${value}, sent ${first ? 'continuous' : 'discrete'}`)
    return { ok: false, continuous: null, retried: false, unverified: true, actual: null }
  }

  if (oneWay) {
    logDebug('set', `${who} did not take`, `asked ${value}, unit holds ${actual === null ? 'nothing readable' : actual}; ${level ? 'an AM4’s level' : 'a knob of this unit’s'} is never sent the other way`)
    return { ok: false, continuous: null, retried: false, actual }
  }

  /* And never the old value the other way once a newer one has gone (`still`, above). */
  if (dropped()) return superseded()
  sent = await send(!first)
  /* The other way is never sent to this knob (gen3-edit ONE WAY ONLY): what the first check read is the answer, and it is not read twice more. */
  if (unsent(sent)) {
    logDebug('set', `${who} did not take`, `asked ${value}, unit holds ${actual === null ? 'nothing readable' : actual}; the other way is never sent to it`)
    return { ok: false, continuous: null, retried: false, unsent: true, actual }
  }
  const tookOther = await landed(!first)
  if (tookOther === true) {
    rememberEncoding(eid, paramId, !first)
    return { ok: true, continuous: !first, retried: true }
  }
  if (tookOther === null) return superseded(true)
  logDebug('set', `${who} did not take`, `asked ${value}, unit holds ${actual === null ? 'nothing readable' : actual}`)

  /* And a second check that heard nothing is said as one, not as a write the unit ignored (the browser's rule too). */
  return { ok: false, continuous: null, retried: true, actual, ...(heard ? {} : { unverified: true }) }
}

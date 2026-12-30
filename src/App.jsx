import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { shownName } from './lib/shownName.js'
import TopBar from './components/TopBar'
import { ChangeLog } from './components/ChangeLog'
import Diagnostics from './components/Diagnostics'
import Volume from './components/Volume'
import DebugLog from './components/DebugLog'
import PresetReport from './components/PresetReport'
import { installCrashCapture, logDebug, getDebugLog } from './lib/debugLog'
import Scenes from './components/Scenes'
import SceneCopy from './components/SceneCopy'
import { CabPicker, Backup } from './components/Hardware'
import Gig from './components/Gig'
import TapTempo from './components/TapTempo'
import MetronomeBeat from './components/MetronomeBeat'
import { setMetronome, useMetronome, useUnitHeardOn, useUnitMetronome, wakeScreenClick } from './lib/metronome'
import { metronomeNote, placeLit, placesFor, unitClick } from '../shared/metronome.mjs'
import { deviceSlug as slugOfUnit, stageKey } from '../shared/device-slug.mjs'
import { NEW_BLOCK_NAME, isNewBlock } from '../shared/new-block.mjs'
import { ownBlocksOpenTo } from '../shared/own-blocks.mjs'
import SaveBar, { SaveLate, useSaidSaved } from './components/SaveBar'
import SaveSheet, { SaveFooter } from './components/SaveSheet'
import { overwriteCheck } from './lib/overwrite'
import { SAVE_CANCELLED, SAVE_FRESH_MS, SAVE_WORKING_WORDS, startSaveWait, stillOnPreset } from '../shared/save-wait.mjs'
import { aboutVp4, isVp4, VP4_NO_SAVE } from '../shared/vp4-safety.mjs'
import { RESET_SENT_TO } from '../shared/password-reset.mjs'
import {
  carryOutRestore,
  dirtyAfterRestore,
  KEEP,
  keepBeforeSave,
  restoreNow,
  restoreRequest,
  startRestoreWait,
  RESTORE_LATE_WORDS,
  RESTORE_UNREACHED
} from './lib/restoreViaComputer'
import { getMode } from './lib/theme'
import { Modifiers, SceneMatrix } from './components/Modifiers'
import Feedback from './components/Feedback'
import { platform } from './lib/platform'
import { Versions, DeviceBackup } from './components/Versions'
import GridEditor from './components/GridEditor'
import Ports from './components/Ports'
import LocalLibrary from './components/LocalLibrary'
import GearNames from './components/GearNames'
import PhoneApp from './components/PhoneApp'
import SetupRow from './components/SetupRow'
import SetupGroup from './components/SetupGroup'
import SetupHead from './components/SetupHead'
import MetronomeSwitch from './components/MetronomeSwitch'
import Onboarding, { onboarded, markOnboarded } from './components/Onboarding'
import { ALREADY_UNLOCKED, REPLAY } from '../shared/onboarding.mjs'
import { FULL, BUILT_AT, VERSION } from './lib/version'
import Theme from './components/Theme'
import Section from './components/Section'
import Footswitches from './components/Footswitches'
import { fcReadable } from '../shared/footswitches.mjs'
import Sheet from './components/Sheet'
import DeviceDetail from './components/DeviceDetail'
import {
  attachDriver,
  listen as listenToDevice,
  useDevice,
  put as putDevice,
  getSnapshot as deviceSnapshot,
  macSilent,
  refreshScene,
  refreshSceneState,
  refreshLoadedSceneNames,
  refreshTempo,
  chainWasRead,
  takeVp4Record,
  beginChainRead,
  loadPreset as loadPresetInStore,
  SELECT_REFUSED,
  bufferReloaded,
  presetHeard,
  tapBeat,
  writeScene,
  writeTempo,
  confirmedDetect,
  SETTLING_TRIES,
  SETTLING_MS,
  writeBypass,
  boostAsked,
  boostFrom,
  writeTuner,
  setOnScreen as storeOnScreen,
  onConfigDoc,
  presetSaved,
  chainChanged,
  unitRead,
  unitEraNow
} from './lib/deviceState'
import { tempoRange } from '../shared/tempo.mjs'
import ParamSearch from './components/ParamSearch'
import UpdateNotice from './components/UpdateNotice'
import Updates, { UpdateReadyNotice } from './components/Updates'
import StartAtBoot from './components/StartAtBoot'
import AxiomSwitch from './components/AxiomSwitch'
import Am4Check from './components/Am4Check'
import RenamePreset from './components/RenamePreset'
import {
  MARK_TWO_LABEL,
  MARK_TWO_ROW,
  MARK_TWO_SUB,
  couldBeMarkTwo,
  countFromRefusal,
  markTwoAsks,
  markTwoRefusal,
  markTwoRowStatus,
  offersMarkTwo,
  slotCount,
  slotLabel,
  slotOutside,
  slotProblem,
  slotsForChat,
  timeLeft,
  withMarkTwo,
  withoutMarkTwo
} from './lib/slots'
import { checkRevert, noteEdit, revertSaid, revertTook, stuckLines } from './lib/revertCheck'
import { inDesktopApp } from './lib/desktop'
import { createNameScan } from './lib/nameScan'
import { Chain, PresetList, BlockPanel, Tuner } from './components/Console'
import Looper, { stopLooper } from './components/Looper'
import { findLooper } from '../shared/looper.mjs'
import { useChain } from './components/ChainWait'
import Screens, { viewsFor } from './components/Screens'
import SceneArrange from './components/SceneArrange'
import Colours, { LookUndo } from './components/Colours'
import { coloursStatus } from './lib/colourPage'
import { useLooks } from './lib/useLooks'
import { useAsks } from './lib/asks'
import { SIDEWAYS_ASKS, phoneBrowser, webSidewaysOn } from './lib/sidewaysPlay'
import { useHeldLink } from './lib/useHeldLink'
import {
  SIZES,
  loadSize,
  saveSize,
  sizeChosen,
  clampSize,
  loadFit,
  saveFit,
  loadIcons,
  saveIcons,
  loadSceneLayout,
  saveSceneLayout,
  loadSceneOrder,
  saveSceneOrder,
  SCENE_LAYOUTS
} from './lib/gigSize'
import { editButtonShows } from './lib/playMode'
import { FIXES, FIRMWARE_NOTE, fixById, fixFor, versionsInSync } from '../shared/troubleshooting.mjs'
import { osGuess, waysFor, waysWord } from '../shared/ways-in.mjs'
import { AFFILIATION, SUPPORT_LINE, SUPPORT_URL, WHATS_NEW_URL } from '../shared/affiliation.mjs'
import { deviceKind, pairTitle } from '../shared/device-word.mjs'
/* Settings' front list in the phone's words, the same file the phone draws them from. */
import {
  ACCOUNT_LINE,
  DEVELOPER_HINT_BROWSER,
  FEEDBACK_LINE,
  FOOTSWITCHES_AWAY,
  FOOTSWITCHES_LINE,
  HELP_HINT,
  PLAY_SCREEN_HINT,
  REPLAY_LINE,
  SMALL_PRINT_LINE,
  TROUBLE_LINE,
  pairLine
} from '../shared/settings-words.mjs'
import { isAdmin } from '../shared/admin.mjs'
import AccessTool from './components/AccessTool'
import SalesTool from './components/SalesTool'
import AccountsTool from './components/AccountsTool'
import MessagesTool from './components/MessagesTool'
import LiveTool from './components/LiveTool'
import UsageTool from './components/UsageTool'
import TrialsTool from './components/TrialsTool'
import { remember as rememberPreset, CHANGED as MARKS_CHANGED } from './lib/presetMarks'
import { CHANGED as SETLISTS_CHANGED } from './lib/setlists'
import { syncSetlists, setlistCloudReady } from './lib/cloudSetlists'
import {
  getTempo,
  setTempo,
  tapTempo,
  setBypass,
  setTuner,
  renewTuner,
  subscribeEvents,
  cachedPresetNames,
  knowsName,
  unreadSlots,
  learnName,
  importHostNames,
  publishNames,
  namesCostADump,
  parkSave,
  takeParkedSave,
  clearParkedSave,
  cancelParkedSave,
  reportSave,
  readSaveResult,
  reportSavePicked,
  readSaveProgress,
  pendingSaveKey,
  saveResultKey,
  saveProgressKey,
  parkRestore,
  takeParkedRestore,
  clearParkedRestore,
  cancelParkedRestore,
  reportRestore,
  readRestoreResult,
  reportRestorePicked,
  readRestoreProgress,
  pendingRestoreKey,
  listVersions,
  versionBytes,
  snapshotSlot,
  restorePresetDump,
  presetName as storedSlotName,
  loadPresetBytes,
  lookUpName,
  forgetPresetName,
  forgetAllPresetNames,
  notePresetName,
  noteSceneNames,
  readSceneNames,
  presetCopy,
  hostKeepsCopy,
  keepSceneNames,
  rememberedSceneNames,
  currentDeviceSlug,
  setTelemetryMode,
  placeableBlocks
} from './lib/forgefx'
import { isDemo, setDemo, demoUnit, setDemoUnit } from './lib/forgefx'
import { markTwoProvedHere, onMarkTwo, setMarkTwo } from './lib/forgefx'
import { UNITS as DEMO_UNITS, demoSentence, unitByKey } from './lib/demoUnits'
import blockCatalog from './data/blocks.json' with { type: 'json' }
import { askUntilUnlocked, buyOnWeb, checkUnlocked, startTrialOnWeb, webPrice } from './lib/webPurchase'
import { timeOf, trialLive, trialOffered } from '../shared/trial-rule.mjs'
import {
  DEMO_NUDGE_AFTER_MS,
  DEMO_NUDGE_GO,
  DEMO_TRIAL_NUDGE,
  DEMO_TRIAL_PILL,
  TRIAL_BUTTON,
  TRIAL_OVER,
  TRIAL_STARTED,
  trialAccountWord,
  trialLine,
  trialRefusal,
  trialRunning,
  trialTerms
} from '../shared/trial-words.mjs'
import {
  detect,
  currentPreset,
  presetBlocks,
  readSchema,
  resetSchemaCache,
  applyChanges,
  applyScenes,
  verifyChanges,
  storePreset,
  selectPreset,
  getScene,
  setScene,
  sceneChannels,
  sceneState,
  presetSummary,
  setPresetName,
  setChannel,
  blockParams,
  presetParams,
  backupPreset,
  parkPresetName,
  takeParkedPresetName,
  clearParkedPresetName,
  getHost,
  servedLocally,
  vp4Bench,
  vp4Capabilities,
  vp4Here,
  vp4PresetName,
  vp4SceneNames,
  vp4Setup,
  setAmpBoost
} from './lib/forgefx'
import Vp4Setup from './components/Vp4Setup'
import { MIDI_SETUP_TITLE, VP4_NO_EDITS, VP4_NO_KNOBS, VP4_NO_RENAME, vp4ComputerLacks, vp4SetupStatus } from '../shared/vp4-safety.mjs'
/* What a VP4 gets from the app, on the unlock page: the phone paywall's line, word for word. */
import { VP4_SO_FAR } from '../shared/vp4-safety.mjs'
import ConnectScreen, { AccountCheck } from './components/ConnectScreen'
import BluetoothInApps from './components/BluetoothInApps'
import PhoneRemote from './components/PhoneRemote'
import WifiQr from './components/WifiQr'
import PhoneWalkthrough from './components/PhoneWalkthrough'
import { ChainCards, TipCard } from './components/Walk'
import { linkChain } from '../shared/link-chain.mjs'
import { UPDATE_STEPS } from '../shared/computer-update.mjs'
import { DOWNLOADS_URL } from '../mobile/src/lib/downloadLink'
import CopyAddress, { withAddressBreak } from './components/CopyAddress'
import laptopIcon from '../mobile/assets/icons/laptop.png'
import setupIcon from '../mobile/assets/icons/setup.png'
import sendIcon from '../mobile/assets/icons/send.png'
import { firmwareOf } from '../shared/firmware.mjs'
import LinkDetails from './components/LinkDetails'
import SignInSheet from './components/SignInSheet'
import { arrivedToJoin } from './lib/joinLink.js'
import { loadedNote, presetLabel } from './lib/presetName.js'
import {
  bootLink,
  linkState,
  subscribeLink,
  describeLink,
  pokeLink,
  connectPhone,
  reconnectPhone,
  disconnectPhone,
  setUpMac,
  deviceServerAfterDemo,
  signInAccount,
  signInErrand,
  createAccount,
  isPairAccount,
  setMacRemote,
  signOutHere,
  recheckHosts,
  chooseHost,
  keepThisOne,
  forgetMissing,
  watchUnits,
  askUnknownUnits,
  faultCopy,
  nextDelay,
  unitStateOf
} from './lib/link'
import { loadSession, saveSession, interrupted } from './lib/session'
import { pushEntry, replaceEntry } from './lib/nav'
import { useDismiss } from './lib/dismiss'
import {
  deleteAccount,
  remoteActive,
  remoteHostSeen,
  remoteReadsAskedOf,
  hostResponds,
  loadRemoteConfig,
  sendPasswordReset,
  subscribeRemoteState,
  unitCards,
  readOthersPlaying,
  playingOf,
  missingPickCard,
  missingPickRow,
  unitElsewhereCard
} from './lib/remote'
import UnitCard, { NotUsingOne } from './components/UnitCard'
import { CardButtons, MissingRow } from './components/ComputerCard'
import { newEntry, append } from './lib/log'
import { watchEvery, probeUnit, countQuiet, unitGone } from '../shared/unit-watch.mjs'

/* Session-only: "open the unlock page once the demo has ended" — see afterAccount. */
const UNLOCK_NEXT = 'fractal.unlockNext'
/* "Nothing was charged", carried across the reload that ends the demo after an unlock (nowUnlocked). */
const PAID_SAID = 'fractal.paidSaid'


/**
 * Which log entries are worth telling the assistant about.
 *
 * Changes to the sound and to what is loaded, so "put that back" and "what did
 * I just do" work after a hand edit. Not asks — those are already turns — and
 * not housekeeping like port choice or backups, which say nothing about the
 * tone.
 */
/**
 * Past this many changes in one request, show them before doing them.
 *
 * Four is roughly the line between "turn the gain up and cut the bass" and
 * reshaping the sound. Below it you know what you asked for; above it you want
 * to read the list first.
 */
/*
 * What the device store is allowed to do to the unit.
 *
 * Handed over rather than imported by the store, so the store stays a pure
 * module that node can load and the whole optimistic-write path is testable
 * without a browser. Done once, at module scope: there is one unit.
 */
attachDriver({
  subscribeEvents,
  presetBlocks,
  /* A real VP4, and the names its chain read carried: see deviceState.takeVp4Name. */
  vp4Here,
  vp4PresetName,
  vp4SceneNames,
  sceneState,
  currentPreset,
  selectPreset,
  getScene,
  setScene,
  getTempo,
  setTempo,
  tapTempo,
  setBypass,
  setTuner,
  renewTuner,
  readSceneNames,
  presetCopy,
  hostKeepsCopy,
  keepSceneNames,
  rememberedSceneNames,
  isRemote: () => remoteActive(),
  /*
   * What a status read's effect ids are named by, for the pedals drawn ahead
   * of the chain read (see deviceState.drawOutline) — only where those ids
   * are this catalog's: a gen-3 on the desk, or a grid unit in the demo. An
   * AM4 or a VP4 keeps its grey cards until the chain read, as before.
   */
  outlineCatalog: () => (hostKeepsCopy() === true && (!isDemo() || !!unitByKey(demoUnit())?.grid) ? blockCatalog : null),
  /* The slots either side of this one, read ahead for Play: see deviceState.readAhead. */
  presetSummary,
  /* Which unit a remembered chain belongs to: see deviceState.knownChain. */
  unitKey: () => `${isDemo() ? `demo:${demoUnit()}` : remoteActive() ? 'away' : 'rig'}:${currentDeviceSlug()}`,
  /* The tempos this unit takes: a read back outside them, 0 among them, is no answer (shared/tempo heardTempo). */
  tempoRange: () => tempoRange(currentDeviceSlug()),
  /* An AM4's amp pedal is its boost: which unit, the read and the write (shared/am4-boost.mjs, deviceState.tapBoost). */
  unitSlug: () => currentDeviceSlug(),
  blockParams,
  setAmpBoost
})

/*
 * Where this unit's stars and recents are filed: under its slug, or in the
 * demo the demo's own drawer (shared/device-slug stageKey), which never goes
 * to the account. The demo's FM3 and a real FM3 are both 'fm3', and a star
 * tapped in the demo replaced the account's real stars at the first sync (the
 * 2 November 2026 audit). Play files its setlists the same way (Gig `stage`).
 */
const stageNow = () => stageKey(currentDeviceSlug(), isDemo())

/* Whether the page is in view, for the AM4's own tuner, kept up only while it is (deviceState keepUnitTuner). */
if (typeof document !== 'undefined') {
  storeOnScreen(document.visibilityState !== 'hidden')
  document.addEventListener('visibilitychange', () => storeOnScreen(document.visibilityState !== 'hidden'))
}

/* Hoisted so each is one function for the life of the module: a selector
   rebuilt every render makes useSyncExternalStore re-read on every notify. */
const ofPreset = (s) => s.preset
const ofBlocks = (s) => s.blocks
const ofScene = (s) => s.sceneIndex
const ofSceneNames = (s) => s.sceneNames


/** How long the "Done" card stays on a screen before it takes itself off. */
const DID_STAYS_MS = 20000

/**
 * The one-time note on Play about holding a block for its channels.
 *
 * "On the play screen the first time it's opened, have another pop up that
 * also tells them to hold down those buttons to switch channels... I actually
 * believe we had this previously set up, but I'm not seeing it working."
 *
 * It was not. Nothing on Play has ever said this, which is why it reads as
 * something that used to work: the gesture is real and has been since the
 * channel sheet was built, and a gesture with nothing on screen pointing at it
 * is indistinguishable from one that is broken.
 *
 * Its own key rather than the tour's. Somebody who skipped the introduction,
 * or who met this app before the card existed, still gets told once — and put
 * away, it stays away.
 */
/* Change password's word while the account service is being asked. */
const PASSWORD_SENDING = 'Sending the link…'

const HOLD_NOTE_KEY = 'fab.play.hold'
const holdNoteWasSeen = () => {
  try {
    return localStorage.getItem(HOLD_NOTE_KEY) === 'seen'
  } catch {
    return false
  }
}
const rememberHoldNote = () => {
  try {
    localStorage.setItem(HOLD_NOTE_KEY, 'seen')
  } catch {
    // Private windows throw; it comes back next time, which is fine.
  }
}

/**
 * The one-time note about the demo, once put away.
 *
 * A VP4 HAS ITS OWN. The note says the unit the demo is, and Got it put it
 * away for every unit: after Got it on the first one (an FM3), switching the
 * demo to a VP4 reloaded the page with no note at all, and the VP4's sentence
 * (VP4_DEMO: which parts of the demo a real VP4 doesn't do from the app yet)
 * was left in a hover tooltip — the exact path a VP4 owner trying the demo
 * before paying takes. So a VP4 has a key of its own, and its note comes up
 * the first time the demo is a VP4, whatever was put away before.
 */
const DEMO_NOTE_KEY = 'fab.demo.note'
const DEMO_NOTE_KEY_VP4 = 'fab.demo.note.vp4'
/*
 * And the demo's card on Play ("This is the demo", Unlock and its price: the
 * phone's components/UnlockOffer), put away with its ×. Its own key, so the
 * card comes up after the demo's line above, as the phone's comes after its
 * VP4 note, and stays away once put away.
 */
const OFFER_KEY = 'fab.demo.offer'
const offerWasPutAway = () => {
  try {
    return localStorage.getItem(OFFER_KEY) === 'away'
  } catch {
    return false
  }
}
const demoNoteKey = (unit) => (unit === 'vp4' ? DEMO_NOTE_KEY_VP4 : DEMO_NOTE_KEY)
const demoNoteWasSeen = (unit) => {
  try {
    return localStorage.getItem(demoNoteKey(unit)) === 'seen'
  } catch {
    return false
  }
}
const rememberDemoNote = (unit) => {
  try {
    localStorage.setItem(demoNoteKey(unit), 'seen')
  } catch {
    // Private windows throw; the note comes back next time, which is fine.
  }
}

/**
 * Write down what a slot is called, the moment a save puts a name in it.
 *
 * Three routes end in a preset landing in a slot — a save at the Mac, the Mac
 * carrying out a save the phone asked for, and the phone hearing back that it
 * landed — and all three used to do the same thing to the list: forget that
 * slot's name and wait for somebody to read it again. On a phone nobody can:
 * an AM4 will not dump a preset over the relay, so the old name simply stayed,
 * through a restart and for good. "It says TIGHT MODERN on 98 when it's Three
 * Days Grace."
 *
 * A buffer with no name of its own is the one case with nothing to state, and
 * that one is still forgotten rather than asserted as empty.
 */
function keepSavedName(number, name) {
  const kept = (name || '').trim()
  if (kept) notePresetName(number, kept)
  else forgetPresetName(number)
}

/**
 * The slot the unit says it is on, under the name it says it has. A buffer
 * with no name is not evidence of anything and leaves the row alone.
 */
function noteLoadedName(p) {
  if (typeof p?.number !== 'number') return
  const kept = (p.name || '').trim()
  if (kept) notePresetName(p.number, kept)
}

/**
 * And the scenes that went with it, from the buffer that became that slot.
 *
 * Every index, including the blank ones: the buffer is the truth for this slot
 * now, so a scene left unnamed here really is unnamed there.
 */
function keepSavedScenes(number, names) {
  if (!Array.isArray(names) || !names.some((n) => (n || '').trim())) return
  noteSceneNames(number, new Map(names.map((n, i) => [i, (n || '').trim()])))
}

/**
 * What a remote session cannot do.
 *
 * ForgeFX's allowlist stops at live performance edits — anything that
 * permanently overwrites is local-only. Mirroring the list here is what lets the
 * app explain itself instead of relaying a 403.
 */

/**
 * Kinds that leave the preset holding unsaved changes.
 *
 * Narrower than HAND_EDIT_KINDS: loading a preset or writing to the library
 * tells the assistant something useful but doesn't make the edit buffer dirty.
 */
const UNSAVES_PRESET = new Set(['edit', 'grid', 'scene', 'cab', 'modifier', 'tempo'])
/* What changes the loaded preset's chain, and what can land in a stored slot. */
const CHANGES_CHAIN = new Set(['edit', 'grid', 'revert'])
const CHANGES_SLOTS = new Set(['save', 'version', 'restore', 'library'])

/**
 * What the chat is told about a design: enough to explain it, not the spec.
 *
 * The result panel holds the whole validated plan. The chat needs the name,
 * what was asked for, the designer's summary and notes — that summary is the
 * reasoning, "matched the 2204 Angus and Malcolm actually ran" — and, per
 * block, the model chosen and the settings moved. `applied` flips when the
 * plan is written, so "did you change my amp" has a true answer.
 */
function designMemory(validated) {
  if (!validated || !Array.isArray(validated.changes)) return null
  return {
    name: validated.presetName || '',
    description: validated.description || '',
    summary: validated.summary || '',
    notes: validated.notes || '',
    applied: false,
    changes: validated.changes.map((c) => ({
      name: c.name,
      typeName: c.typeName || null,
      bypassed: c.bypassed === true,
      params: (c.params || []).map((p) => ({ name: p.name, to: p.to, unit: p.unit || '' }))
    }))
  }
}

const HAND_EDIT_KINDS = new Set([
  'edit',
  'scene',
  'grid',
  'cab',
  'modifier',
  'tempo',
  'save',
  'select',
  'library'
])

/** The pages behind Setup's rows, by key, in the words on the rows. */
/*
 * The doors, in the order somebody meets them.
 *
 * "Unit" was the top row and it held two unrelated things: whether the unit
 * is answering, and the way in to renaming presets and scenes. The first of
 * those is what "Phone & computer" is ABOUT — the cable, the computer, the
 * unit on the end of it, one chain — and splitting the chain over two rows
 * meant neither row could say whether it was working. So the state went
 * there, the row kept the errand, and the row is named after the errand:
 * "Rename presets and scenes" is a thing you came here to DO, where "Unit"
 * was a thing you had to open to find out what was inside.
 *
 * "Help & fixes" is "Troubleshooting" for the same reason the log and the
 * feedback form now live behind it: they are three stages of one errand —
 * read what to try, read what happened, tell somebody — and they were three
 * rows that each looked like a different errand.
 */
/*
 * THE PHONE & COMPUTER ROW'S NAME, and its page's: "Phone & computer", or
 * "iPad & computer" on an iPad and "Browser & computer" in a laptop's
 * browser, as the phone names its row (shared/device-word.mjs pairTitle).
 * Read each time it is drawn: the website learns which device it is on once
 * its role is known, after this file has loaded. The computer app's window
 * says "Phone & computer", and so does the demo on every device: it plays the
 * computer app, and its page says "This computer" over "Your phone or
 * tablet", which under "Browser & computer" read as two different ends.
 */
const pairName = () => pairTitle(isDemo() ? 'computer' : undefined)

const SETUP_PAGES = {
  get link() {
    return pairName()
  },
  phone: 'Get it on your phone or tablet',
  demo: 'Demo Unit',
  /* What the red line on the computer's card opens — see shared/computer-update.mjs. */
  updating: UPDATE_STEPS.title,
  account: 'Account',
  appearance: 'Tiles & scenes',
  /* "Let's make the colors match better", and choose your own: the phone's page, from the same lib/colourPage. */
  colours: 'Colors',
  help: 'Troubleshooting',
  updates: 'Updates',
  about: 'The small print',
  /* Justin's own tools, on his account only — see shared/admin.mjs. Their rows
     are under the Developer heading on the front list (2 November 2026). */
  access: 'Give someone access',
  sales: 'Sales at a glance',
  trials: 'Free trials',
  accounts: 'Everyone with an account',
  messages: 'Messages from users',
  live: "What's live",
  metronome: 'Metronome',
  usage: 'How many people',
  am4check: 'AM4 check',
  /* A VP4's Scene Select number and MIDI channel: shared/vp4-safety.mjs. */
  vp4: MIDI_SETUP_TITLE,
  /* The phone's sheet is titled Unlock; so is this page. */
  unlock: 'Unlock',
  /* Two rows the phone has on its front list, opening the same panels this end already had (3 November 2026). */
  feedback: 'Feedback',
  footswitches: 'Footswitches',
  /* An Axe-Fx III Mark II's 1,024 presets: lib/slots. */
  marktwo: MARK_TWO_ROW
}

/**
 * WHICH PAGE A PAGE CAME FROM, for the two that are no longer on the front list.
 *
 * "It looks like some of the menus aren't matching up, some of the changes we
 * made recently, like nesting some of the menus."
 *
 * Troubleshooting moved inside About and the demo picker inside Phone &
 * computer, matching the phone — and the moment a page sits one level down, a
 * Back button that always says "‹ Settings" and always goes to the front list
 * walks straight past the page you were standing on. The phone hit this same
 * wall when About swallowed three rows and grew the same map; this is the
 * browser's copy of it.
 *
 * A map rather than an `if`, so the next nested page is a line rather than a
 * branch.
 */
const SETUP_PARENT = { demo: 'link', updating: 'link' }
const upFrom = (page) => SETUP_PARENT[page] || null
const upLabel = (page) => `\u2039 ${SETUP_PAGES[upFrom(page)] || 'Settings'}`
/** What the chat says when a request needed the model and the model is off. */

export default function App() {
  const [status, setStatus] = useState('idle')
  /*
   * Which of the ways a read can fail this one was.
   *
   * 'no-unit' — the Mac answered and nothing is plugged into it.
   * 'no-answer' — the question never came back.
   * 'unreadable' — the Mac answered and the read failed anyway.
   *
   * The screen used to work this out from `device`, which cannot tell the
   * first from the other two: a question that never came back leaves `device`
   * exactly as it was, and before the first answer of the session that is
   * null — the same null a fresh phone starts with. So a Mac that had gone
   * quiet was described as a Mac that had answered. See faultCopy.
   */
  const [faultReason, setFaultReason] = useState(null)
  /*
   * The walkthrough, and whether it has been through.
   *
   * Opened from `onboarded()` rather than a fresh false, so a reload does not
   * start it again — and marked the moment it opens rather than when it
   * finishes. Somebody who opens it, reads a screen and closes the tab has
   * seen it; offering it again treats closing as an accident, and a tutorial
   * that keeps coming back is the thing everybody remembers hating.
   *
   * "Opens" is when it can be seen, not when it is drawn: on a first visit it
   * was once drawn under a startup card; that card is gone (25 November
   * 2026), so it is marked as it opens.
   */
  const [walkthrough, setWalkthrough] = useState(() => !onboarded())
  /* Opened again from Settings, which is when the phone's walkthrough offers a way out at the top. */
  const [walkReplay, setWalkReplay] = useState(false)
  /*
   * WHAT PLAY'S ONE-TIME NOTES WAIT BEHIND: the walkthrough, which is drawn
   * over the page with Play running under it. A note "shown" under it is a
   * note nobody saw but the app remembers as said. (The startup card, "An
   * independent app", stood here too until 25 November 2026, when Justin
   * had it taken out: the sentence is on the walkthrough's first screen,
   * the connect screens and About.)
   */
  const startupOver = walkthrough
  /*
   * On the computer, whether the walkthrough has moved on from its phone-style
   * welcome and choice to the computer's own plug-in steps — which is where
   * "Use it on this computer" goes.
   */
  const [computerSetup, setComputerSetup] = useState(false)
  useEffect(() => {
    if (walkthrough) markOnboarded()
  }, [walkthrough])
  const [device, setDevice] = useState(null)
  /*
   * AN AXE-FX III FOUND TO BE A MARK II, or said to be one (or not) in
   * Settings: the unit on screen is given its 1,024 presets, or its 512 back,
   * there and then, with nothing asked of it (lib/slots; lib/forgefx
   * onMarkTwo, which the unit's own "I am on preset 600" sets off). "The app
   * only displays presets from 0 to 511 ... many of my custom presets are
   * stored above slot 511" (a customer on a Mark II, 12 December 2026).
   * Never the demo's unit.
   */
  useEffect(
    () =>
      onMarkTwo((on) => {
        if (isDemo()) return
        setDevice((prev) =>
          prev?.capabilities ? { ...prev, capabilities: on ? withMarkTwo(prev.capabilities, slugOfUnit(prev), true) : withoutMarkTwo(prev.capabilities) } : prev
        )
      }),
    []
  )
  /*
   * The unit's own state comes from the store, not from here.
   *
   * These used to be App's useStates, and Gig kept a second copy of four of
   * them with its own event subscription — two clients contending for one
   * serial port, and two answers to "which scene is live". The setters below
   * keep their old names so every call site reads the same; what changed is
   * where the value lives.
   */
  const preset = useDevice(ofPreset)
  const blocks = useDevice(ofBlocks)
  /* The metronome: the setting, the unit's half and this screen's half. */
  const clickSetting = useMetronome()
  const rigBpm = useDevice((s) => s.bpm)
  const [clickSaid, setClickSaid] = useState(null)
  useUnitMetronome(slugOfUnit(device), status === 'live' && !isDemo())
  /* Where the unit's click can be switched (not an AM4, not the demo), and whether the unit has said it is on. */
  const clickHere = { demo: isDemo(), ours: 'this screen' }
  const unitCan = unitClick(slugOfUnit(device), clickHere)
  const clickHeard = useUnitHeardOn(slugOfUnit(device))
  /*
   * The block the volume moves, which is also the reason there is a speaker in
   * the bar at all. The output block's Level is the whole preset's volume —
   * lib/volume.js says why that one is the player's to move — and a preset
   * that has no output block has no volume, so it gets no speaker rather than
   * a speaker that opens an empty sheet.
   */
  const outputEid = useMemo(
    () => blocks.find((b) => b.slug === 'output')?.effectId ?? null,
    [blocks]
  )
  /*
   * An effect id turned back into the name on the unit.
   *
   * The model answers in ids, because that is what it was given. "eid 58" is
   * the unit's word for Amp 1 and nobody else's, and it was being printed
   * straight onto the screen while a tone was building.
   */
    const [error, setErrorText] = useState(null)
  /*
   * WHEN the message on screen was raised, as well as what it says.
   *
   * "I tap one of the buttons and nothing happens." The second tap of a button
   * that has already failed once set the same string into the same state, React
   * saw no change, and nothing re-rendered and nothing was logged — so a
   * failure that is happening over and over looks exactly like a button that
   * is doing nothing at all. This is what makes a repeat count as news: the
   * notice is keyed on it and remounts, which is also what makes a screen
   * reader say it again.
   */
  const [errorAt, setErrorAt] = useState(0)
  /* The far end's own words for the last failure, where it had any. See setError. */
  const [errorDetail, setErrorDetail] = useState(null)
  /*
   * Whether the unit itself has gone, as opposed to one write being refused.
   *
   * Set when a call comes back saying the Mac has no port to the unit any
   * more. It decides which fault notice is shown, and it is cleared by the
   * next read that works.
   */
  const [lostUnit, setLostUnit] = useState(false)
  /*
   * How many times the unit was actually asked before this was called a fault.
   *
   * The notice said "five times" whatever happened. Five is what a phone that
   * was not already live does; a unit that WAS answering a moment ago is asked
   * three times and a screen at the Mac once, so the same sentence was being
   * shown over two asks that never happened. See faultCopy.
   */
  const [asks, setAsks] = useState(0)
  /*
   * Which sheet was over the screen when the message was raised, so the sheet
   * can show its own failures and none of anybody else's. A ref, updated in
   * render, because the one way in below is built once and would otherwise
   * close over whichever sheet was open at mount — which is none of them.
   */
  const sheetNow = useRef(null)
  const [errorSheet, setErrorSheet] = useState(null)
  /*
   * One way in for everything that failed, taking the error itself or a
   * sentence. The error is worth having whole: only the object carries
   * `unitGone`, and that is the difference between "that write was refused"
   * and "nothing on this screen is true any more".
   */
  const setError = useCallback((value) => {
    const text =
      value == null ? null : typeof value === 'string' ? value : value.message || String(value)
    setErrorText(text)
    /*
     * What the far end actually said, kept beside the sentence a player reads.
     *
     * Only the errors that carry one — today that is the port being shut, where
     * the sentence on screen is this app's translation and "port not open" is
     * the server's own four words. Nobody can act on those four words, which is
     * why they are not the notice; they are the difference between a screenshot
     * that raises a question and one that answers it.
     */
    setErrorDetail(value && typeof value !== 'string' ? value.detail || null : null)
    setErrorAt(text ? Date.now() : 0)
    setErrorSheet(text ? sheetNow.current : null)
    if (value && typeof value !== 'string' && value.unitGone) setLostUnit(true)
  }, [])
  /*
   * Every error the screen shows is a line in the debug log too, and so is a
   * crash the screen never got to show. One place, so a report has both.
   */
  useEffect(() => {
    if (error) logDebug('error', error)
  }, [error, errorAt])
  useEffect(() => installCrashCapture(), [])
  const [busy, setBusy] = useState(false)
  /*
   * Saving needs its own flag, because `busy` is not about saving.
   *
   * One boolean guards ten different operations here — generating, applying,
   * jumping slots, reading the chain — and the save button was rendering
   * `busy ? 'Saving…'`. So designing a tone lit up a button claiming to be
   * writing to a slot, which is the one thing in this app you most want to be
   * sure isn't happening by surprise. `busy` still does the disabling; only
   * the word belongs to the save.
   */
  const [saving, setSaving] = useState(false)

  /*
   * What was on screen when this page last existed.
   *
   * Read once, synchronously, before the first render — a phone coming back
   * from the background must not flash an empty conversation on its way to the
   * real one. See lib/session.js for why this state has to leave memory at all.
   */
  const restored = useRef(loadSession()).current
  const [result, setResult] = useState(restored?.result ?? null)
  /*
   * The most recent design, kept after the panel that showed it has gone.
   *
   * "Why did you choose the tones that you did?" was asked of a chat that
   * could see fifty-two changes had been written and nothing about why: the
   * designer's summary lived in the result panel, and the result panel is
   * cleared by the next design, a reload, or a Leave it. This survives all
   * three so the conversation can answer from the record. See designMemory.
   */
    /*
   * The tones asked for earlier in this conversation.
   *
   * There was one slot for a design, so a second tone destroyed the first —
   * ask for "something darker" and the thing you were comparing it against was
   * gone from the screen, with nothing anywhere that remembered it. History
   * only keeps what was saved, so a tone that was generated and turned down
   * left no trace at all.
   *
   * "Like most chat bots" is the whole specification: what was said stays
   * said. Each entry keeps the tone exactly as it was, where it was asked for,
   * the two choices that were on it, and what became of it.
   */
      /*
   * Whether to write the scene plan too. Off by default: it is the one part of
   * a generation that walks the unit through every scene, and someone who
   * asked for a sound has not asked for their scene layout to be rearranged.
   */
  const [withScenes, setWithScenes] = useState(!!restored?.withScenes)
  /*
   * Whether to put the generated name on the preset itself.
   *
   * Naming the scenes and naming the preset are two different decisions, and
   * the app used to make them together: every generation renamed the slot,
   * whatever it was already called. Someone laying a set of scenes into a
   * preset they have already named does not want it renamed underneath them.
   */
  const [renamePreset, setRenamePreset] = useState(restored?.renamePreset !== false)
  /*
   * Whether this tone, exactly as it now stands, has already been written.
   *
   * "After sending changes, it still says send changes." It did: the button
   * counted the writes in the plan and went on offering them for ever, so the
   * one question it answered — have I sent this? — it answered wrongly from
   * the moment you pressed it, and pressing it again wrote all sixty-four a
   * second time.
   *
   * "Exactly as it now stands" is the whole of it. Scenes and the rename are
   * tick boxes on the card, and turning one on after sending genuinely does
   * leave something unsent, so the offer has to come back.
   *
   * Held as the plan that was sent rather than a flag, and compared, so no
   * setter has to remember to clear it — there are eight places that replace
   * the result and three that change a tick box, and a flag would have to be
   * cleared correctly in all eleven for ever. Identity on `result` is exact:
   * every generation, refine and restore builds a new object. Turning a tick
   * box back to where it was makes this true again, which is right — that plan
   * really was sent.
   */
    /*
   * A build waiting on one question. A preset where no scene has a name has
   * nothing to lose, so this is the moment to ask whether they want one sound
   * or a set of them — before the model runs, rather than after, when the
   * answer would cost a second generation.
   */
    /*
   * A saved tone waiting on the same kind of question, asked the other way
   * round. A tone made on an eight-scene unit holds scenes the unit in front
   * of you may not have, and which of them come across is the player's call —
   * see lib/sceneFit.js. Null whenever the tone fits, which is most of them.
   */
    const [progress, setProgress] = useState(null)
  const [applied, setApplied] = useState(null)
  /*
   * What a request in words just did, for the screen it takes you to.
   *
   * The chat already said it — "Done — 3 changes." goes into the conversation
   * — and then the app immediately walks away from the conversation to put the
   * thing that changed on screen. So the answer was written to the one screen
   * the person was no longer looking at, and what they got was a jump to Edit
   * with nothing said: "it pulled up the screen automatically, but didn't tell
   * me that anything got changed, so I'm confused."
   *
   * The report travels with them now. Only where the conversation isn't —
   * saying it twice on the Ask screen would be noise, not reassurance.
   */
  const [justDid, setJustDid] = useState(null)
  const [slot, setSlot] = useState('')
  const [saveName, setSaveName] = useState(restored?.saveName || '')
  /*
   * The save name follows the unit's name, unless somebody typed another.
   *
   * "Rename preset to Tool" — done, said the chat. Six seconds later the
   * save sheet asked the Mac to save it as "Tool - Adam Jones", the name the
   * design had proposed, and the Mac renames before it stores, so the old
   * name went straight back on. The field is seeded when the SLOT changes
   * and left alone after that, on purpose (see the seeding effect): a
   * generation's suggested name must survive the re-reads its writes cause.
   * So this only moves it when the unit's name changes AND the field still
   * says what the unit used to — the one case where it was plainly not a
   * name anybody typed.
   */
  const unitName = useRef(null)
  const followUnitName = (p) => {
    const now = typeof p?.name === 'string' ? p.name.trim() : null
    const was = unitName.current
    unitName.current = now
    if (now === null || was === null || now === was) return
    setSaveName((field) => (field.trim() === was ? now : field))
  }
  /*
   * What the loaded slot was called when it was loaded.
   *
   * The buffer came out of that slot, so until a save lands this is what the
   * slot still holds — whatever the buffer has been renamed to since. The
   * save sheet compares against it: saving the loaded slot under a new name
   * writes over the preset that was there, and used to do it on one tap with
   * nothing said. Only taken from a buffer nobody has changed yet.
   */
  const loadedAs = useRef(null)
  const noteLoadedAs = (p) => {
    if (Number.isInteger(p?.number) && typeof p?.name === 'string') loadedAs.current = { number: p.number, name: p.name.trim() }
  }
  // A failed save is shown on the save bar as well as in the banner — the bar is
  // where the tap happened, and on a phone the banner is off-screen above it.
  const [saveError, setSaveError] = useState(null)
  const [log, setLog] = useState([])
      /*
   * The last call, so a failure can still say what it spent.
   *
   * "When there's errors and it doesn't write, it doesn't show me any tokens
   * that were used." The tone card is where that number lives and a failed run
   * has no card — so the error says it instead, including when the honest
   * answer is that nothing was reported.
   */
    const [lastPrompt, setLastPrompt] = useState(restored?.lastPrompt || '')
  /*
   * A failed generation, kept so it can be asked again with one tap.
   *
   * "Said working on tone for over 3 minutes then just disappeared and nothing
   * was generated." At the end of that the only thing on offer was Dismiss, so
   * the cost of the failure was the wait plus typing it all again. Every one of
   * these failures ends with nothing written to the unit, which is exactly the
   * condition that makes asking again safe to offer.
   */
  const [retryAsk, setRetryAsk] = useState(null)
  /*
   * The ask currently in flight, or null.
   *
   * Not state: nothing renders from it, and it has to be readable by the save
   * below without adding a render to every generation. Its whole job is to be
   * on disk when the page dies, so the next load can say the answer is not
   * coming rather than waiting for it forever.
   */
  const pending = useRef(restored?.pending || null)
  const [historyKey, setHistoryKey] = useState(0)
  /*
   * Designs kept in a chosen folder.
   *
   * When a folder is picked it becomes the home for designs, and browser
   * storage is skipped rather than written to as well — which is right, and
   * left them invisible: the list only ever read browser storage, so on a Mac
   * with a folder chosen every tone was saved somewhere the app could never
   * show. "I generated a new papa roach tone and it didn't save it to
   * history." It did. Nothing could list it.
   */
  const [folderSaves, setFolderSaves] = useState([])
  /*
   * The account's presets, held so the taste profile can see them.
   *
   * Read once when signed in rather than before every generation: this is
   * background for a request, not a value the request depends on, and a round
   * trip to Supabase in front of every "make it brighter" would be felt.
   */

  /*
   * What this player tends to like, read off what they have kept.
   *
   * Recomputed rather than stored. There is no taste table: the presets are
   * the profile, so deriving it here means it can never disagree with the
   * library it describes — deleting a preset un-learns it, which a cached
   * profile would not.
   *
   * Both stores feed it. Someone who has copied this browser's presets to
   * their account holds every one of them twice, and profileFrom dedupes for
   * exactly that reason.
   */
  

  /*
   * Read the folder's designs whenever the history moves.
   *
   * Names and times only: listing is cheap, and opening forty files to show a
   * list nobody has clicked yet is not. The full entry is read on demand when
   * one is opened, the same way a preset in a slot is.
   *
   * Silent on failure by design — a folder the browser has forgotten
   * permission for, or one that has been moved, must leave the rest of the
   * history working rather than emptying the screen.
   */
  useEffect(() => {
    let stop = false
    ;(async () => {
      try {
        const { savedFolder, listPresetFiles } = await import('./lib/localFolder')
        const folder = await savedFolder().catch(() => null)
        if (!folder || folder.needsPermission) {
          if (!stop) setFolderSaves([])
          return
        }
        const files = await listPresetFiles(folder.handle || folder)
        if (stop) return
        setFolderSaves(
          files
            .filter((f) => f.kind === 'design')
            .map((f) => ({ id: f.file, name: f.name, at: f.at, where: 'folder', file: f.file }))
        )
      } catch {
        if (!stop) setFolderSaves([])
      }
    })()
    return () => {
      stop = true
    }
  }, [historyKey])

  
  
    /*
   * The habits behind the values this player fixes by hand.
   *
   * Re-read on a counter rather than on every render, because it comes out of
   * localStorage and the only things that change it are a correction being
   * recorded and the player forgetting them all — both of which bump the
   * counter. Same shape as taste: computed from the record, never stored, so
   * forgetting the record genuinely un-learns it.
   */
      const [turns, setTurns] = useState(() => {
    const back = restored?.turns || []
    // A generation that was in flight died with the page. Say so where the
    // question was asked, rather than coming back looking as if nothing had
    // been happening.
    const cut = interrupted(restored?.pending)
    return cut ? [...back, cut] : back
  })
  /*
   * Which conversation the one on screen IS.
   *
   * Null until it has been put on the shelf once. It exists so that archiving
   * the same chat twice — start a new one, open an old one, start another —
   * updates the row it already has instead of leaving a second copy of one
   * conversation down the list. Kept with the session, so a phone that was put
   * in a pocket comes back still knowing which chat it is in.
   */
  const [chatId, setChatId] = useState(restored?.chatId || null)
  /*
   * When a chat was last put down on this device.
   *
   * "When I hit new chat, it just shows the same chat." New chat empties the
   * box here and the account a couple of seconds later, and a phone loses the
   * page inside those seconds all the time — so the account was still holding
   * the conversation that had just been discarded, and the empty box filled
   * back up with it on the next load. This is the moment that says which of
   * the two is the stale one. See cloudChat.pickChat.
   */
  const [chatClearedAt, setChatClearedAt] = useState(restored?.clearedAt || 0)
  const [remote, setRemote] = useState(false)
  // A slot write asked for from the phone: what it's waiting on there, and
  // what has arrived here.
  const [queuedSave, setQueuedSave] = useState(null)
  /*
   * Requests already dealt with, by id.
   *
   * "This notification doesn't disappear after clicking one of the options."
   *
   * Both buttons cleared the state and then cleared the parked request on the
   * host — in that order, with awaits in between. Clearing the state re-runs
   * the effect below, which looks again immediately, finds the request still
   * parked, and raises it a second time. The same happens whenever the clear
   * fails at all: the notice returns six seconds later, for ever.
   *
   * So the decision is remembered here the moment it is made, before anything
   * is awaited. A ref rather than state because it must be true instantly, in
   * the same tick, for the look() that is about to run.
   */
  const handledSaves = useRef([])
  const markHandled = useCallback((id) => {
    if (!id || handledSaves.current.includes(id)) return
    // Bounded: this only has to outlive the request that is on screen.
    handledSaves.current = [...handledSaves.current.slice(-19), id]
  }, [])
  /*
   * Whether this is the machine with the cable in it.
   *
   * Asked of localhost rather than guessed from the user agent, and asked
   * independently of the relay: a browser AT the Mac can perfectly well be in a
   * remote session — the page had been relaying to a host that wasn't on — and
   * it is still the machine where the host switch lives.
   */
  /*
   * Which end of the phone remote this is, and whether the other end answers.
   * One object from one place; every indicator draws from it, and "connected"
   * in it means the Mac answered, never merely that a channel was joined.
   */
  const [link, setLink] = useState(() => linkState())
    /* false, true for the sign-in this end's role calls for, or 'account'
       for a sign-in with no errand attached — see signInAccount. */
    const [signIn, setSignIn] = useState(false)
    /* Which side the form opens on: 'up' when a Create Account button opened it. */
    const [signInStart, setSignInStart] = useState('in')
    useEffect(() => {
      if (!signIn) setSignInStart('in')
    }, [signIn])
    /* Opened from fractal.newbold.cloud/join: straight onto Create Account,
       over the welcome, and the address back to plain `/`. See lib/joinLink.

       (It once waited for a startup card's OK; the card is gone since 25
       November 2026, so the form opens at once.) */
    const joinOwed = useRef(null)
    if (joinOwed.current === null) joinOwed.current = arrivedToJoin()
    useEffect(() => {
      if (!joinOwed.current) return
      joinOwed.current = false
      window.history.replaceState(null, '', '/')
      setSignInStart('up')
      setSignIn('account')
    }, [])
    /* WHETHER THE SIGN-IN SHEET IS OVER PLAY, or the join link's is owed:
       Play's colours line waits for it (Gig `noteAbove`), as it waits for the
       startup card. The link's own answer counts as well as the sheet,
       because the line's effect runs before the one above that opens the
       sheet, in the same moment OK is pressed: waiting on the sheet alone,
       the line was said and remembered under it, and a sign-in from the demo
       then reloads the page, so a player who came in through the link was
       never told where the unit's colours are. */
    const signInOver = Boolean(signIn) || Boolean(joinOwed.current)
  /*
   * Whether the phone has ever had the Mac answer this session. A blip after
   * that keeps the screen (the chip goes red; the loop retries); before it,
   * the connect screen is the screen.
   */
  const [everLinked, setEverLinked] = useState(false)
  const [tick, setTick] = useState(0)
  /*
   * Whether the phone's screen is the connect screen. Signed out or
   * deliberately disconnected: at once. Not answering: after a ten-second
   * grace if the Mac has answered before this session — a socket lost for a
   * moment in a pocket keeps Play and gets it back unnoticed. `tick` is
   * bumped when that grace runs out so this is re-read.
   */
  const showConnect =
    link.role === 'remote' &&
    (link.link === 'signed-out' ||
      link.link === 'off' ||
      (link.link !== 'connected' && (!everLinked || Date.now() - link.since > 10000 || tick < 0)))
  /*
   * And in the ten seconds before that, Play stays up and says NOT CONNECTED
   * over dimmed tiles: "When the link drops, Play says so right away." Only
   * a phone on the web app; link.js never sets `down` for any other role, and
   * the demo takes the computer's.
   */
  const linkShowsDown = link.down === true && !isDemo()
  /* A pick under Which unit that never answers, while another computer is driven in its place (remote.js remoteMissingPick). */
  const missingCard = missingPickCard({ missing: link.missingPick, driving: link.chosenHost, hosts: link.hosts, units: link.units })
  const missingRow = missingPickRow(link.missingPick)
  // What the notice says when the unit cannot be read — by role, in one tested
  // place, and nothing at all until the role is known.
  const fault =
    status === 'fault'
      ? faultCopy({
          role: link.role,
          device,
          reason: faultReason,
          asks,
          secure: typeof window !== 'undefined' && window.location.protocol === 'https:',
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : ''
        })
      : null
  /*
   * THE UNIT IS ON ANOTHER COMPUTER: the one driven answered with no unit,
   * and another computer on the account has one (shared/relay-rules.mjs
   * unitElsewhere, judged by plugged, never the model). The notice says
   * both, with a button for each computer with a unit, Which unit's own
   * proved pick, in place of "the computer can't see your unit", which sent
   * him to check a cable that was fine. The units are asked again while it
   * is up (link.js watchUnits). The phone's Play says it in the same words.
   */
  /*
   * And A PICK THAT NEVER ANSWERS, the one driven in its place with no unit
   * either: named in that notice, with its two ways out, as on the phone's
   * Play, where it is said before where any unit is. The Gig card that says
   * it otherwise is only on Play, which this notice stands in for.
   */
  const missingHere =
    link.role === 'remote' && status === 'fault' && device?.connected === false
      ? missingPickCard({ missing: link.missingPick, driving: link.chosenHost, hosts: link.hosts, units: link.units, unitState: 'missing' })
      : null
  const elsewhere =
    link.role === 'remote' && status === 'fault' && device?.connected === false && !missingHere
      ? unitElsewhereCard({ hosts: link.hosts, units: link.units, chosen: link.chosenHost, unitState: 'missing' })
      : null
  /* Where the unit is, said by the missing pick's card instead (its `buttons`): taken as that notice for the words under it, and the units asked again the same. */
  const unitAway = Boolean(elsewhere || missingHere?.buttons.length)
  const watchingUnits = Boolean(unitAway || (link.role === 'remote' && missingCard?.buttons.length))
  useEffect(() => (watchingUnits ? watchUnits() : undefined), [watchingUnits])
  /*
   * What came back, when the notice above has nothing specific to say.
   *
   * The three named cases — the unit gone, the Mac gone quiet, a Mac with
   * nothing plugged into it — explain themselves, and repeating the message
   * underneath them is noise. Everything else lands on the generic copy, and
   * that is exactly where the one useful fact was being dropped: a screenshot
   * of "your Mac answered, but the unit didn't" with no way to tell whether it
   * was a timeout, a refusal, or something the Mac said.
   */
  const faultWhy =
    status !== 'fault'
      ? null
      : errorDetail || (faultReason === null || faultReason === 'unreadable' ? error : null)
  // Where "Leave gig" returns to. Gig takes the screen over, so coming back out
  // should land where you were rather than at a fixed default.
      /*
   * Whether the step list under Thinking is open. Open to begin with: the
   * list was asked for so the scenes could be watched being written, and a
   * chevron that starts closed hides the thing that was asked for behind a
   * tap nobody knows to make. Closing it is one tap and sticks for the
   * session.
   */
    /* The full feed of every control and value, offered by its own chip once
     the run has finished. Its own state, so opening the steps mid-run does
     not pop this panel open the moment the run ends. */
    const [thinking, setThinking] = useState(false)
  // The live request, and when it started — what Stop acts on and what the
  // elapsed clock counts from.
      /*
   * Where the design sits in the conversation.
   *
   * How many turns had been said when this generation began, so the chat can
   * put the design there rather than always last. See Assistant.jsx.
   */
    /*
   * How long the conversation is right now, as opposed to when this function
   * was made.
   *
   * A generation is started from inside an async chain — something typed, a
   * turn recorded, a round trip to the model, then the design request. By the
   * time that last step runs, `turns` in its closure is several turns out of
   * date, so a design read its position from the conversation as it stood
   * before the request that asked for it. Every tone landed one exchange too
   * high: above the sentence that produced it.
   */
  const turnsNow = useRef(0)
  turnsNow.current = turns.length

  // Anything written but not stored lives only in the edit buffer. Tracking it
  // is what lets the app say "this is not saved yet" instead of leaving someone
  // to wonder whether they just overwrote a preset.
  const [dirty, setDirty] = useState(false)
  /* A request in words just wrote to the unit and nothing has kept it. Shown
     beside Save until a save lands or the preset is clean again. */
  const [askedUnsaved, setAskedUnsaved] = useState(false)
  /* The count the profile was last updated at, so ten more messages mean one
     more update and not one per render. */
      /* Whether the line explaining the demo has been put away. */
  const [holdNoteSeen, setHoldNoteSeen] = useState(() => holdNoteWasSeen())
  const dismissHoldNote = () => {
    rememberHoldNote()
    setHoldNoteSeen(true)
  }
  /* The page reloads when the demo's unit changes, so which unit it is is read once here. */
  const [demoNoteSeen, setDemoNoteSeen] = useState(() => demoNoteWasSeen(demoUnit()))
  /* What Change password on the Account page last said. */
  const [passwordSaid, setPasswordSaid] = useState(null)
  /* Delete account: null, 'asking' (the warning is open), 'deleting', or a fault. */
  const [deleting, setDeleting] = useState(null)
  const dismissDemoNote = () => {
    setDemoNoteSeen(true)
    rememberDemoNote(demoUnit())
  }
  /* The blocks the last plan was checked against, kept so a plan re-made
     from a question in the chat (see scopeTurn) is checked against the same
     chain without another read. */
    useEffect(() => {
    if (!dirty) setAskedUnsaved(false)
  }, [dirty])
  /*
   * The knobs turned by hand since the preset was last clean — which control,
   * on which channel, from what to what. The log keeps these as sentences;
   * a Revert needs them as something it can read back and compare. See
   * lib/revertCheck.js. A ref: nothing draws from it.
   */
  const edits = useRef([])
  useEffect(() => {
    if (!dirty) edits.current = []
  }, [dirty])
  /* A different preset is a different buffer. A footswitch or the phone
     move the preset without clearing `dirty`, and a knob turned on the last
     one is not on this one: checked against the new preset, its "before"
     cost a dump of the slot, or read as a Revert that couldn't be checked. */
  useEffect(() => {
    edits.current = []
  }, [preset?.number])
  // Read inside read(), which is built once and never sees state change.
  const dirtyRef = useRef(false)
  dirtyRef.current = dirty
  /*
   * Whether this preset has actually been saved from here.
   *
   * "This says 'Saved' when there is nothing saved yet. It should say SAVE if
   * it hasn't been saved yet."
   *
   * The button said "Saved" whenever nothing was unsaved — which is a claim
   * about pending changes, not about having saved anything, and on a preset
   * freshly loaded or just generated it reads as a lie. Kept separate from
   * `dirty` because they answer different questions, and cleared whenever a
   * different preset arrives: saving slot 93 says nothing about slot 2.
   *
   * A time rather than a flag, because the button now goes away when there is
   * nothing to do and "Saved" has to stop being said at some point. A flag has
   * no way to expire, and a remounted component would start its own timer and
   * say it again for an old save.
   */
  const [savedAt, setSavedAt] = useState(null)
  const [safety, setSafety] = useState(null)

  // Fifteen stacked sections was a long scroll with the important things buried.
  // Grouped by what you're doing rather than by which endpoint it calls.
  /*
   * Three screens, not four plus a mode.
   *
   * Play is the stage screen and the one you land on: it is what this app is
   * for when a guitar is plugged in. Shape is everything that changes the
   * sound. Ask is the conversation, which used to sit above every screen at
   * once and is a surface in its own right — it renders progress, streaming,
   * cost, a preview and the applied report.
   */
  const [view, setView] = useState('play')
  const [selectedBlock, setSelectedBlock] = useState(null)
  /*
   * Whether the block editor is *showing*, which is not the same question as
   * which block is selected. A refresh picks the amp so the chain has something
   * highlighted; if that alone opened the sheet, every connect and every read
   * would drop the editor over the screen unasked. Opening is a tap.
   */
  /*
   * Which sheet is over the screen: 'block' | 'presets' | 'scenes' | 'settings'.
   *
   * One at a time, deliberately. Each sheet pushes a history entry so the back
   * gesture closes it; two open at once would push two, and closing the outer
   * one would take the inner one's entry with it.
   */
  const [sheet, setSheet] = useState(null)
  /*
   * Which sheet the block editor was opened FROM.
   *
   * Only one sheet is open at a time — `sheet` is a single name — so tapping a
   * block inside the chain sheet replaces it with the block editor. Closing
   * that editor with nothing remembered would drop you on the Play screen,
   * two taps from the chain you were working through. This is the way back.
   */
  const [sheetBack, setSheetBack] = useState(null)
  /*
   * The failure this sheet is responsible for showing.
   *
   * The message belongs to the tap that caused it: one raised on the Play
   * screen ten minutes ago is not something to greet somebody with when they
   * open the chain. Matched on the sheet that was open when it was raised
   * rather than on a clock, so there is no frame in which an old message is
   * still on the way out of a sheet that has just arrived.
   */
  sheetNow.current = sheet
  const sheetAlert = sheet && error && errorSheet === sheet ? error : null
  /* Open a block's knobs, and remember what to return to. */
  const openBlockFrom = useCallback((id, from = null) => {
    setSelectedBlock(id)
    setSheetBack(from)
    setSheet('block')
  }, [])

  /*
   * The preset menu is a menu, not a sheet.
   *
   * Changing preset is the single most frequent thing anyone does here, and it
   * was two taps and a full-screen surface away. This drops the list under the
   * bar the way the caret beside the name has always implied it would.
   */
  const [presetMenu, setPresetMenu] = useState(false)
  const presetMenuRef = useRef(null)
  /*
   * On a phone the picker is a sheet, not a popover. The popover filled the
   * screen with a list and left no room outside it to tap, no X, and no swipe
   * — a sheet has all three, and Back closes it. A desktop keeps the popover
   * under the bar, where there is a page around it to tap.
   */
  const narrow = useAsks('(max-width: 620px)')
  /*
   * PLAY AS A PHONE DRAWS IT: a browser on a phone (the device word's 'phone',
   * from link.js and the browser's own user agent, so turning it sideways does
   * not change Play under the player's hands) or on a phone-sized screen (the
   * 620px line every phone rule in styles.css already uses). Never the
   * computer app's own window, which keeps its Play at any width
   * (lib/desktop inDesktopApp). A laptop browser made that narrow counts: it
   * is a phone-sized screen. It turns Fit on for somebody who never chose,
   * takes the LEVEL bar away and shortens the pedals, as the phone app's Play.
   */
  const phoneScreen = (narrow || deviceKind() === 'phone') && !inDesktopApp()
  /*
   * A PHONE'S BROWSER, THE PHONE HELD ON ITS SIDE (lib/sidewaysPlay): Play in
   * two halves of square tiles. The window is asked the way `narrow` is; the
   * phone is the browser's own word for itself, never the page's role (the
   * demo borrows the computer's), and never the computer app's own window.
   * His account only until the switch in that file says everyone.
   */
  const lowWide = useAsks(SIDEWAYS_ASKS)
  const [headSlot, setHeadSlot] = useState(null)

  /*
   * Which screens this viewport reaches.
   *
   * Edit is bench work and a phone is not a bench: rebuilding a chain is a
   * drag around a 4x12 grid, and it sat one sideways swipe from the stage
   * screen, which put a grid editor within reach of a thumb mid-song.
   *
   * Hidden on a phone rather than deleted, because a desktop browser is
   * exactly where it belongs.
   */
  const views = useMemo(() => viewsFor(narrow), [narrow])

  /*
   * How big the buttons on Play are.
   *
   * It lives up here rather than in Gig because it is drawn in the tab row,
   * which Gig does not own — and the tab row is where it belongs on a phone:
   * that row carries one word now that Ask and Edit are gone, and the control
   * had been costing a whole line of its own directly above the scenes.
   *
   * Read synchronously for the first paint rather than in an effect: a stage
   * screen that paints at one size and jumps to another is worse than either,
   * and the jump lands exactly when someone is reaching for it.
   */
  /*
   * Whether the Ask button is drawn, decided once and named.
   *
   * It used to end in `views.includes('ask')`, which is false on a phone — the
   * line that took tone generation off a handset altogether. It does not
   * belong to the viewport any more: Ask is a SHEET, not one of the screens
   * the tab row and the swipe move between, so a phone can open it without Ask
   * becoming somewhere a stray drag can land. That distinction is the whole
   * change, and the bench screens are still bench screens.
   *
   * The rule itself lives in lib/playMode.js — testable without a browser, and
   * out of reach of a comment in this file impersonating it.
   */
  /* The chain editor is there whenever there is a unit, play mode or not.
     A ✦ Ask button stood beside it until the chat came out. */
  const chainShows = editButtonShows({ status, view })

  const [size, setSize] = useState(loadSize)
  /*
   * Whether Play sizes its tiles from the screen instead of the step: as
   * chosen in this browser, true or false, or null for never chosen (lib/
   * gigSize loadFit's three states). Never chosen is on for a phone, as the
   * phone app's Play is out of the box ("Play fills the screen like the
   * app"), and off everywhere else, as it always was. A choice either way is
   * kept: the Settings switch is the only thing that writes one. And a size
   * chosen is a choice of how Play is drawn too: a phone's browser set to
   * Largest before this keeps Largest, not Fit (gigSize sizeChosen).
   */
  const [fitChoice, setFit] = useState(() => loadFit(undefined, null))
  const [sizePicked, setSizePicked] = useState(() => sizeChosen())
  const fit = fitChoice ?? (phoneScreen && !sizePicked)
  const [icons, setIcons] = useState(loadIcons)
  /* Where the scenes sit on Play — across, down the two sides, like the
     unit, or in his own dragged order. See gigSize. */
  const [sceneLayout, setSceneLayout] = useState(loadSceneLayout)
  const [sceneOrder, setSceneOrder] = useState(loadSceneOrder)
  /* What Setup's Stop the looper row last did, in words, in place of its hint. */
  const [looperSaid, setLooperSaid] = useState(null)
  /* Which page of Setup is open; null is the list of rows. */
  /* Which computer this browser is on, read once. The guide's routes are
     sorted by it; see shared/ways-in.mjs for why only this end sorts them. */
  const thisComputer = useMemo(
    () => osGuess(typeof navigator === 'undefined' ? '' : navigator.userAgent),
    []
  )
  const [setupPage, setSetupPage] = useState(null)
  /*
   * Which unit on screen (the sheet off the corner, or Phone & computer): a
   * computer that has not said its unit is asked again, with longer
   * (link.js askUnknownUnits). Named, not written as the page's own test.
   */
  const whichUnitShown = sheet === 'units' || (sheet === 'settings' && setupPage === 'link')
  useEffect(() => {
    if (whichUnitShown) askUnknownUnits()
  }, [whichUnitShown])
  /* And what the other computers' units are on, once each time Which unit is shown: reads only (remote.js readOthersPlaying). */
  const [othersPlaying, setOthersPlaying] = useState({})
  const [switchingTo, setSwitchingTo] = useState(null)
  useEffect(() => {
    if (!whichUnitShown) return undefined
    let alive = true
    setOthersPlaying({})
    readOthersPlaying()
      .then((found) => {
        if (alive) setOthersPlaying(found || {})
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [whichUnitShown])
  /* The Colours row's line names the look and the unit's colours, so it is
     redrawn when either changes (lib/useLooks). */
  useLooks()
  /* A real VP4 on the computer, not the demo's: it gets the Scene Select card (components/Vp4Setup). Follows each detect through `device`. */
  const onRealVp4 = Boolean(device) && vp4Here()
  /*
   * And Edit's VP4, the demo's included (lib/forgefx vp4Bench): the chain and
   * its effects on and off, no knobs, no chain editor, no modifiers and no
   * renaming, as a real VP4 has through the computer. Edit, its chain sheet
   * and its scenes sheet only; everything else keeps onRealVp4 (Save and
   * Revert included: saving works in the demo, VP4_DEMO, as on the phone).
   */
  const vp4Edit = Boolean(device) && vp4Bench()
  /* Whether the unit can be told to attach a modifier, as the computer says (capabilities.modifiers.bind: false on an AM4, ForgeFX drivers/am4.ts modBind); absent, from an older computer, offered as before. */
  const modifiersBind = device?.capabilities?.modifiers?.bind !== false
  /*
   * THE TOP BAR, AS THE PHONE'S IS TOLD IT (mobile/App.js).
   *
   * The link held through a stretch of looking, so the pill does not flick
   * between Connecting and Disconnected at every retry while the computer
   * sleeps (lib/useHeldLink). Only the bar reads it.
   */
  const shownLink = useHeldLink(link)
  /*
   * Where the pill goes, named once, so the tap and what a screen reader says
   * it does cannot disagree: the five demo units in the demo; Which unit with
   * two computers on the account, only while the link is up (over a dropped
   * link its rows are computers nobody can reach, and Phone & computer has
   * the retry); and Phone & computer otherwise. The phone's own expression.
   */
  const unitGoes = isDemo() ? 'demo' : link.role === 'remote' && link.hosts.length > 1 && link.link === 'connected' ? 'which' : 'link'
  /*
   * Whether Save, Saving… or ✓ Saved is in the bar: what SaveBar draws, asked
   * here too, because on a phone the version gives it the room.
   */
  const justSaved = useSaidSaved(savedAt)
  const saveUp = status === 'live' && !onRealVp4 && (dirty || Boolean(queuedSave) || saving || justSaved)
  /*
   * WHETHER HOLDING A BLOCK ON PLAY DOES WHAT THE TIP SAYS: brings up its
   * channels. Only where the unit has more than one to pick from — the rule
   * Gig's BlockTile holds by, and the phone's tip (Stage holdDoesSomething).
   * On a VP4 the screens are given no channels (vp4ScreenCaps), so a hold is
   * a tap: "Hold a block … to bring up its channels" had a player following
   * it switch an effect off mid-song. Named, so the hint's condition says
   * what it is about.
   */
  const holdOpensChannels = (device?.capabilities?.channelNames?.length || 0) > 1
  /*
   * A VP4'S OWN WORDS ABOUT A PRESET PICKED FROM THE LIST, said over Play in
   * its band (Gig's `said`), not as "Didn't work" in the page. "Sent, but the
   * app couldn't confirm the VP4 changed preset" is not a failure — the
   * Program Change went — and the notice it went in pushed the preset bar,
   * the scenes and the pedals down, 470 pixels at 320 wide. The phone floats
   * the same words as a toast. Elsewhere it is the notice, with no heading.
   */
  const [vp4Said, setVp4Said] = useState(null)
  /*
   * WHETHER THIS ACCOUNT HAS PAID, asked of the server rather than decided here.
   *
   * "We already decided that we ARE gonna offer the purchases on the desktop
   * apps and the web app." A browser has no App Store and no Play Store, so it
   * asks the `entitlement` function — the same one the phone calls — which
   * reads who is asking out of the session and asks RevenueCat. A purchase
   * made on a phone shows as paid here without this page knowing anything
   * about Apple or Google, and the answer is written where the relay reads it.
   *
   * `checked` so the unlock row does not flash up for somebody who has paid
   * during the second it takes to find out that they have.
   */
  const [paid, setPaid] = useState({ checked: false, unlocked: false })
  const [webPriceText, setWebPriceText] = useState(null)
  /*
   * THE FREE TRIAL (7 November 2026): what the server said with the purchase
   * (`paid.trial`, { startedAt, endsAt, live } or null), and whether it is
   * running now. A trial stands in for the purchase until its end and for
   * nothing else; `paid.unlocked` stays "bought", so the unlock page can
   * still be opened to buy. Redrawn on the second it ends.
   */
  const trialEndsAt = timeOf(paid.trial?.endsAt)
  const onTrial = Boolean(paid.for && paid.checked && !paid.unlocked && trialLive(trialEndsAt))
  const [, setTrialTick] = useState(0)
  useEffect(() => {
    if (!onTrial) return undefined
    const t = setTimeout(() => setTrialTick((n) => n + 1), Math.min(trialEndsAt - Date.now() + 50, 2 ** 31 - 1))
    return () => clearTimeout(t)
  }, [onTrial, trialEndsAt])
  const [trialSaid, setTrialSaid] = useState(null)
  /* The demo's one card about the trial, after a few minutes in it, put away for good with its × (shared/trial-words.mjs). */
  const [nudgeDue, setNudgeDue] = useState(false)
  const [nudgeAway, setNudgeAway] = useState(() => {
    try {
      return localStorage.getItem('fractal.trialNudgeAway') === 'yes'
    } catch {
      return false
    }
  })
  useEffect(() => {
    if (!isDemo()) return undefined
    const t = setTimeout(() => setNudgeDue(true), DEMO_NUDGE_AFTER_MS)
    return () => clearTimeout(t)
  }, [])
  const putNudgeAway = () => {
    setNudgeAway(true)
    try {
      localStorage.setItem('fractal.trialNudgeAway', 'yes')
    } catch {
      // A private window brings it back next visit, which is fine.
    }
  }
  /*
   * PLAY'S ONE-TIME NOTES, ONE AT A TIME, in the phone's order (Stage.js
   * `wants`): the demo's line (over every screen, its own key per unit),
   * then the demo's card on Play, then the hold tip over the pedals, then
   * the colours' line. Named, every one, and declared here, after `paid`
   * and `holdOpensChannels`, which they read: a const that reads one declared
   * further down the component throws on the first draw.
   */
  const demoNoteUp = isDemo() && status === 'live' && !demoNoteSeen
  const [offerAway, setOfferAway] = useState(offerWasPutAway)
  const putOfferAway = () => {
    setOfferAway(true)
    try {
      localStorage.setItem(OFFER_KEY, 'away')
    } catch {
      // Private windows throw; the card comes back next time, which is fine.
    }
  }
  /* The card wants Play while the bar's Unlock would show (TopBar's onUnlock: the demo, not paid), and also while the purchase is still being checked, so the hold tip does not come up and go. */
  const offerWanted = isDemo() && status === 'live' && !paid.unlocked && !offerAway
  /* Shown once the purchase has been checked, after the demo's line has been put away: never stacked under it. */
  const offerShown = offerWanted && paid.checked && !demoNoteUp
  const playNotesUp = demoNoteUp || offerWanted
  /* The hold tip's card, in its turn: over the pedals, on a unit where a hold opens channels (Gig waits for a preset where it does). */
  const holdTipDue = !holdNoteSeen && holdOpensChannels && !playNotesUp
  const [buying, setBuying] = useState(false)
  const [buySaid, setBuySaid] = useState(null)
  /* What Buy found, when it took no money: said after the page unlocks and goes. */
  const [paidSaid, setPaidSaid] = useState(() => {
    try {
      const said = sessionStorage.getItem(PAID_SAID)
      sessionStorage.removeItem(PAID_SAID)
      return said || null
    } catch {
      return null
    }
  })
  /* Which fix the guide opens on, when an error notice sent you there. Null is
     the guide with everything folded shut, which is what Setup opens on. */
  const [fix, setFix] = useState(null)
  /* Troubleshooting, open on the fix for a link that will not come up. */
  const openConnectFix = () => {
    setFix('connect')
    setSheet('settings')
    setSetupPage('help')
  }
  /*
   * Named rather than written inline in the tab row.
   *
   * test/structure.mjs locates the Play screen by searching the source for the
   * literal conditional that opens it, and takes the first hit. A second one
   * written above, in the tab row, hands that test the tab row instead — so
   * the condition is given a name here and the row asks for the name.
   *
   * Which is also why this comment describes that string rather than quoting
   * it: quoting it put a third hit above both of them, and the test then
   * measured the chrome from a comment.
   */
    /* A row of tabs is worth a row of the screen only when it can take you
     somewhere. On a phone it cannot: Play is the only screen there is. */
  /* A phone on its side, in its browser, for an account that is let in (lib/sidewaysPlay). */
  const sidewaysPlay = webSidewaysOn({ lowWide, phone: phoneBrowser({ desktopApp: inDesktopApp() }), accountId: link.account?.id })
  /* And Play is the screen on show: the bar slims, and the tab row gives its height to the squares, since Play's own Edit button is the way to Edit there (the row is back on Edit, and stays wherever Play has no Edit button). */
  const sideUp = sidewaysPlay && status === 'live' && view === 'play'
  const tabsWorthShowing = status === 'live' && views.length > 1 && !(sideUp && chainShows)
  const resize = (by) => {
    const next = clampSize(size + by)
    if (next === size) return
    setSize(next)
    saveSize(next)
    setSizePicked(true)
  }

  /*
   * A window narrowed while Ask was open leaves `view` naming a screen that no
   * longer has a tab, a swipe or a rendered body — an app showing nothing, with
   * no way back. Turning a phone sideways does the same thing in reverse.
   */
  useEffect(() => {
    if (!views.includes(view)) setView('play')
  }, [views, view])

  /* A tap outside and Escape are the two ways anyone expects to dismiss a
     menu; without them the only way out is finding the button again. The
     sheet on a phone brings its own, so the listener stands down under it. */
  /* The colour panel a preset held or right-clicked opens is drawn over the page, not in the menu: a click in it is not a click away. */
  useDismiss(presetMenuRef, () => setPresetMenu(false), { open: presetMenu && !narrow, ignore: '.topbar-preset, .colour-layer' })
  const [slots, setSlots] = useState([])
  const [scanning, setScanning] = useState(false)
  const scene = useDevice(ofScene)
  const sceneNames = useDevice(ofSceneNames)
  /*
   * What Which unit's cards say beside the computers: the one in use is on
   * what Play shows (while its unit answers), the others what they said
   * when the list was shown, and the tags only while the link is up.
   */
  const whichUnitFacts = {
    here: unitStateOf({ status, device, reason: faultReason }) === 'present' ? playingOf(preset, scene, sceneNames) : null,
    others: othersPlaying,
    connected: link.link === 'connected'
  }
  // How many scenes this unit actually has. Eight is the gen-3 answer and the
  // safe fallback, but it is a capability, not a constant.
    // Which channels a block can be put on. A scene remembers one per block, so
  // a generated scene plan can name them and this is what a name is checked
  // against.
      // One tempo read per burst of taps, not one per tap.
      
  /*
   * Setter-shaped writers over the store, for the two facts App still reads
   * and writes directly. Scene, tempo and the tuner have proper writers on the
   * store — optimistic, confirmed, rolled back on refusal — and no longer need
   * one of these; when the preset and the chain get theirs, these go too.
   */
  const into = useCallback((field) => (next) => {
    putDevice({
      [field]: typeof next === 'function' ? next(deviceSnapshot()[field]) : next
    })
  }, [])
  const setPreset = useMemo(() => into('preset'), [into])
  const setBlocks = useMemo(() => into('blocks'), [into])
  const [editorFocus, setEditorFocus] = useState(null)
  const [scanProgress, setScanProgress] = useState(null)
  // The scan that reads names on its own, and what it waits for. See readNames.
  const nameScan = useRef(null)
  const namesHeld = useRef(false)
  const unitInUse = useRef({ busy: false, working: false, touched: 0 })

  /**
   * Everything that changed, in one place.
   *
   * Hand edits also land in the conversation. Without that the assistant is
   * blind to half of what happens: turn a knob yourself, say "put that back",
   * and it has no idea what "that" was. Since every manual control already
   * reports here, this is the one place that has to know.
   *
   * `fromAssistant` marks the changes it made itself, which are already in the
   * transcript and must not appear twice.
   */
  const record = useCallback((kind, summary, detail = [], fromAssistant = false, stepped = false) => {
    setLog((prev) => append(prev, newEntry(kind, summary, detail)))
    // The same line in the debug log, where it sits in order with the wire.
    logDebug('app', `${kind}: ${summary}`, detail?.length ? detail : undefined)

    /*
     * Anything that alters the sound leaves the preset unsaved.
     *
     * This was set by two components out of nine. The grid editor and the hand
     * editor — the two that change the most — never set it, so placing blocks or
     * turning a knob left the save bar hidden and there was no way to keep the
     * work. On an empty slot that reads as "it won't let me save", because
     * building a chain is the only change there is.
     *
     * Every one of those components already reports here, so here is the place
     * that has to know. The assistant's own writes are excluded: perform()
     * decides that case, since a plan containing a save leaves things clean.
     */
    /* `stepped`: a chain move the unit's preset change stopped part-way, whose line is kept, but which wrote nothing to the preset it stepped to. */
    if (!fromAssistant && !stepped && UNSAVES_PRESET.has(kind)) setDirty(true)
    /* The chain this window kept for the preset, or for a slot, is out of date. */
    if (CHANGES_CHAIN.has(kind)) chainChanged()
    else if (CHANGES_SLOTS.has(kind)) chainChanged({ all: true })

    if (fromAssistant || !HAND_EDIT_KINDS.has(kind)) return
    setTurns((prev) => [...prev, { role: 'hand', text: summary }])
  }, [])

  /**
   * Flip one block on or off, straight from its chain tile.
   *
   * Optimistic, like the gig screen's toggles: the tile flips now, the write
   * follows, and a refusal flips it back with the reason. Deliberately NOT a
   * full read() — reloading the whole device state to change one bypass bit is
   * what makes the screen lurch.
   */
  const toggleBlock = async (block) => {
    const wanted = !block.bypassed
    try {
      // Optimistic-then-roll-back, in the store, where every write does it the
      // same way — rather than hand-rolled once per call site.
      await writeBypass(block.effectId, wanted)
      record('edit', `${block.name || block.slug} ${wanted ? 'bypassed' : 'engaged'}`)
    } catch (err) {
      /* A tile drawn for the preset just left: the store sent nothing. */
      if (err?.notThisChain) return
      /*
       * Whole, not flattened to its sentence.
       *
       * "When I tap one of the buttons it will turn it off on the unit, but
       * there's no way to turn it back on, and the buttons always say on."
       * Every write was failing with the Mac's port shut, the store put the
       * block back the way it found it, and the message went to a notice
       * behind the sheet. So the strip sat there claiming everything was on,
       * tap after tap, with nothing anywhere saying otherwise.
       */
      setError(err)
      /*
       * And ask the unit what it actually has, rather than trusting the way
       * the store put it back. The status read, which says which blocks are
       * on: not the chain, which is the whole preset.
       *
       * A write that came back as a failure may still have landed — the frame
       * goes out and the answer is what got lost — and then the strip is
       * showing the opposite of the truth, so the next tap sends the same
       * thing again and the block can never come back on. The gig screen has
       * always re-read after a refused toggle; this one never did. Skipped
       * when the unit is gone, because there is nobody to ask.
       */
      if (!err?.unitGone) refreshSceneState()
    }
  }

  /*
   * Whether the unit was answering before this read started.
   *
   * A ref because read() is built once and would otherwise close over the
   * status as it stood at mount — which is 'idle', i.e. exactly the value that
   * turns the confirmation off.
   */
  const liveRef = useRef(false)
  /*
   * WHEN A ROLL CALL LAST FOUND THE SCREEN BUILT OUT OF SEVERAL COMPUTERS'
   * ANSWERS (link.mixedAt, remote.js subscribeMixed): the MacBook's FM3 in
   * the bar over a Pi's "no device". The unit comes off the screen then,
   * Looking… in the bar, and a read that was out when it happened puts none
   * of what it brings up; the read after the roll call, of the one driven,
   * does (the effect on chosenHost, below). The phone's Play the same
   * (rig.startClean, header and all).
   */
  const mixedRef = useRef(0)
  /* Whether the unit is still to be read again for that mix: by any read begun after it (the effect on chosenHost's), or once the count is in. */
  const mixReadOwed = useRef(false)
  useEffect(() => {
    if (!link.mixedAt || link.mixedAt === mixedRef.current) return
    mixedRef.current = link.mixedAt
    mixReadOwed.current = true
    setDevice(null)
    setStatus('idle')
    setError(null)
  }, [link.mixedAt])
  /*
   * Whether a read is already in flight, for the timed check below to stand
   * clear of. In a ref rather than the dependency list: the check is a loop
   * that schedules itself, and restarting that loop every time a button goes
   * busy would reset its own timer and mean it never reached the end of one.
   */
  const busyRef = useRef(false)
  useEffect(() => {
    liveRef.current = status === 'live'
  }, [status])
  useEffect(() => {
    busyRef.current = busy
  }, [busy])

  /*
   * `settling` is for a read that follows an order this app gave the unit —
   * a save, which takes it away for seconds while the preset goes to flash.
   * It keeps asking rather than believing the first "no unit" from a port
   * that is busy doing what it was just told to do. See SETTLING_TRIES.
   *
   * An options object, because `read` is also handed straight to children as
   * an onChanged callback and is called with whatever they pass; anything
   * that is not this flag reads as absent.
   */
  const read = useCallback(async (opts) => {
    const settling = opts?.settling === true
    /* A mix of computers' answers found while this read was out: what it brings is not put up (mixedRef). One begun after it is the read it was owed. */
    const mixAt = mixedRef.current
    mixReadOwed.current = false
    setBusy(true)
    setError(null)
    let fresh = null
    // Whether the unit answered this pass, which decides what a later failure
    // means: a read that lost a race, or a unit that has gone.
    let answered = false
    /* Marked while the chain is being read, so the panels drawing it can say
       so — greyed, "Updating…", after an Add or a Remove. See ChainWait. */
    let doneReading = null
    try {
      /*
       * A channel with nothing answering on it is the worst case: every call
       * below waits out its own timeout — 20 s, 45 s for the block list —
       * before this admits the fault. One short question first bounds that
       * at six seconds.
       */
      if (remoteActive() && !remoteHostSeen() && !(await hostResponds())) {
        setFaultReason('no-answer')
        setStatus('fault')
        // Nothing has asked the unit anything, so the notice must not say how
        // many times it did.
        setAsks(0)
        return null
      }
      /*
       * A no from a unit that was answering a moment ago is confirmed before
       * it is believed. Next tells the unit to load a preset and reads back
       * immediately; on real hardware that read lands while the unit is still
       * busy, and the answer is "no unit". See confirmedDetect.
       */
      let asked = 0
      /* Where the unit's eras stood as this read asked: see deviceState.unitRead. */
      const unitAt = unitEraNow()
      const info = await confirmedDetect({
        detect,
        wait: (ms) => new Promise((go) => setTimeout(go, ms)),
        wasLive: liveRef.current,
        /* A phone's first no is the least trustworthy answer in the app —
           the handshake races the Mac's own polling. See RELAY_TRIES. */
        remote: remoteActive(),
        // Counted rather than assumed, because the notice says the number out
        // loud and how many asks this makes depends on every reason to be
        // patient that applies to this read.
        onAsk: (n) => {
          asked = n
        },
        ...(settling ? { least: SETTLING_TRIES, gap: SETTLING_MS } : {})
      })
      if (mixedRef.current !== mixAt) return null
      setAsks(asked)
      setDevice(info)
      if (!info?.connected) {
        setFaultReason('no-unit')
        setStatus('fault')
        setError('Your computer is connected, but no Fractal is plugged into it.')
        return
      }
      /*
       * Past here the unit has answered. Anything that fails now is one read
       * that lost a race for the port, not a unit that has gone — so it is
       * reported without tearing down a working screen. See the catch.
       */
      answered = true
      /* Another unit than the last real one: what was read off that one goes before this one is read (deviceState.unitRead). Never between two demo units, as on the phone. */
      unitRead(currentDeviceSlug(), { demo: isDemo(), since: unitAt })
      doneReading = beginChainRead()
      const boostAt = boostAsked()
      const [p, b] = await Promise.all([currentPreset(), presetBlocks()])
      if (mixedRef.current !== mixAt) return null
      setPreset(p)
      followUnitName(p)
      /*
       * The unit has just said which slot it is on and what that slot is
       * called, in one answer. That is the one name in the list this app can
       * be sure of, so it is written down — unless the buffer has been edited
       * here, when the name on it may not be the name in the slot. Nothing
       * else corrects a row for a preset stored from AM4-Edit or renamed at
       * the front panel: "98 · 3DG Verse-Rhythm-Lead is loaded" over a list
       * still reading 098 TIGHT MODERN, for days.
       */
      if (!dirtyRef.current) noteLoadedName(p)
      if (!dirtyRef.current) noteLoadedAs(p)
      const list = Array.isArray(b) ? b : []
      setBlocks(list)
      /* A VP4's preset and scene names ride on the record this chain came
         from, and nothing else names them: see deviceState.takeVp4Name. */
      if (vp4Here()) takeVp4Record(p?.number ?? null)
      /* So a screen that appears next does not read the same chain again. */
      chainWasRead(p?.number)
      /* And an AM4 amp's boost, which its pedal on Play shows: in this chain, or read after it (deviceState.boostFrom). Every later chain read asks it itself; this first one is App's own, and asked nothing, so Play opened with the pedal unread. A boost tapped since the last scene or preset sent is believed over it (deviceState.refreshBoost). */
      boostFrom(list, { ...boostAt, number: p?.number ?? null })
      setFaultReason(null)
      setStatus('live')
      // The unit answered, so whatever was lost is back.
      setLostUnit(false)
      // Returned as well as stored: a caller that reads and then acts in the
      // same tick still has the old array in its closure, and state won't have
      // caught up yet.
      fresh = list

      // Keep a sensible selection: the amp if nothing is chosen, and drop a
      // selection that no longer exists rather than showing a stale panel.
      setSelectedBlock((current) => {
        if (current && list.some((x) => x.effectId === current)) return current
        return list.find((x) => x.slug === 'amp')?.effectId ?? list[0]?.effectId ?? null
      })

      // The active index is a cheap query; the names require decoding the
      // preset body, so they're fetched separately and only when the preset
      // changes rather than on every refresh. Both land in the store, so the
      // gig screen and the scene panel get them without asking again.
      refreshScene()

      if (typeof p?.number === 'number') {
        /* Out of the chain just read, rather than a second dump of the slot. */
        refreshLoadedSceneNames(p.number)

        /*
         * A name a phone couldn't write, written now.
         *
         * Generating from a remote session leaves the name parked on the host,
         * because ForgeFX refuses renames over the relay. This is the other end
         * of that: at the Mac, where a rename IS allowed, the parked name is
         * applied to the preset it was designed for and then cleared. Guarded
         * on the slot matching and on the name actually differing, so a stale
         * doc can't rename a preset someone has since moved on from.
         */
        if (!remoteActive()) {
          takeParkedPresetName(p.number)
            .then(async (parked) => {
              if (!parked || parked === p.name?.trim()) return
              await setPresetName(parked)
              await clearParkedPresetName(p.number)
              setPreset((prev) => (prev ? { ...prev, name: parked } : prev))
              setDirty(true)
              record('rename', `Applied the name “${parked}” designed on the phone`, [
                'Not permanent until saved to a slot.'
              ])
            })
            .catch(() => {
              // Nothing parked, or the unit refused: the preset keeps its name.
            })
        }
      }

      refreshTempo()

    } catch (err) {
      /*
       * Losing one read is not losing the unit.
       *
       * This used to answer every failure with a fault, which on a stage means
       * the whole app replaced by a "no unit" screen because one call lost the
       * port to a preset that was still loading. If the unit answered at the
       * top of this pass and was live before it, the chain on screen is still
       * the truth: say what failed and leave it up.
       */
      // The error itself, not its sentence: `unitGone` is the part that decides
      // which notice this becomes, and a string cannot carry it.
      if (answered && liveRef.current) setError(err)
      else {
        /*
         * A relay that dropped is not a unit that went. `linkDown` is set by
         * remote.js on every failure that never left the phone, and that is
         * the whole difference between "your Mac stopped answering" and "the
         * unit wouldn't read" — two sentences that send someone to two
         * different rooms.
         */
        setFaultReason(
          // A Mac with no port to the unit says so outright, and that is more
          // specific than either of the two below: not "the read failed" but
          // "there is nothing at the other end of the cable to read".
          err?.unitGone ? 'unit-gone' : macSilent(err) ? 'no-answer' : 'unreadable'
        )
        /*
         * And nothing may be said about the unit on the strength of an answer
         * that came before the Mac went quiet. "This is lying saying that a Mac
         * is connected. My Mac is turned off completely" — over a notice about
         * a unit, written from a `device` the last good read left behind. The
         * reason above decides the words, and this makes sure the old answer
         * cannot decide them instead.
         */
        if (macSilent(err)) setDevice(null)
        setStatus('fault')
        setError(err)
      }
    } finally {
      doneReading?.()
      setBusy(false)
    }
    return fresh
  }, [])

  /*
   * A DIFFERENT COMPUTER IS A DIFFERENT UNIT, so read it again.
   *
   * Picked under Which unit, or by the roll call when two answered and this
   * browser had never been told which (firstUnitHost in shared/relay-rules):
   * either way what is on screen was read off the other one, or off both.
   * Not when every read of the roll call was asked of the computer it then
   * chose (remote.js holdReads): what is on screen is that unit's already,
   * and reading it again doubled the load in a slow computer's first seconds.
   * The phone's link.js keeps it the same way.
   */
  const lastHost = useRef(link.chosenHost)
  useEffect(() => {
    if (lastHost.current === link.chosenHost) return
    lastHost.current = link.chosenHost
    if (remoteReadsAskedOf() === link.chosenHost) return
    if (link.role === 'remote' && link.chosenHost) read()
  }, [link.chosenHost, link.role, read])
  /* And after a mix on screen, the unit is read again once the count is in, whichever computer it chose: the screen was taken down for it (mixedAt). */
  useEffect(() => {
    if (!mixReadOwed.current || !link.countedAt || link.role !== 'remote') return
    mixReadOwed.current = false
    read()
  }, [link.countedAt, link.role, read])

  /*
   * Below read(), and that is not a matter of taste.
   *
   * A dependency array is evaluated DURING RENDER, so an effect that names
   * `read` while `read` is a const declared further down the component throws
   * on its temporal dead zone — before anything is drawn. Minified, that read
   * as "Cannot access 'we' before initialization" over a blank page.
   * Console.jsx carries the same warning about the same trap.
   */
  /*
   * A unit that has gone takes the sheet with it — once a READ says so too.
   *
   * A sheet is a surface over an inert page, so the notice explaining the
   * failure was being drawn underneath a chain sheet that could not be
   * reached, behind blocks still reading On. There is nothing to edit in a
   * preset the app cannot reach: close it, and let the fault notice — the one
   * screen in the app with a way back on it — actually be on screen.
   *
   * But one write is not evidence. "My Mac is connected just fine. The phone
   * app says it has lost the unit." A single call can come back with the port
   * shut while the next one is answered perfectly — the Mac's own screen is
   * asking that same port several times a second — and tearing the whole app
   * down to a red screen over one of those is how a working rig ends up
   * looking like a broken one. So the claim is checked before it is acted on:
   * a read, which sets the screen live again on its own if the unit answers,
   * and only a read that fails too closes what is open. The re-reading loop
   * below keeps asking after that, so a unit that comes back comes back.
   */
  useEffect(() => {
    if (!lostUnit) return undefined
    let live = true
    read().then((fresh) => {
      // read() has already set the screen: live if the unit answered, the
      // fault notice if it did not. What is left is the sheet over it.
      if (live && !fresh) setSheet(null)
    })
    return () => {
      live = false
    }
  }, [lostUnit, read])

  /*
   * Ask, on a timer, whether the unit is still there.
   *
   * "I purposefully unplugged the FM3 from the computer and it still said
   * connected. I waited a few minutes, went ahead and tried to click some
   * buttons, go to different presets, still said connected, so it's lying."
   *
   * It was, and nothing here ever asked. `status` was set by the last read
   * that ran, and after startup a read only runs when something on screen
   * wants a fresh answer — so "connected" was a fact about the past, drawn
   * as a fact about now, ageing quietly.
   *
   * Pressing buttons did not settle it, and that is the part worth knowing:
   * a preset change is a WRITE, and a write to a port whose far end has gone
   * away does not have to fail. The bytes leave. Only an ANSWER proves the
   * unit is there, so this asks for one — which preset is loaded, the first
   * thing a unit that has gone stops being able to say.
   *
   * A good answer changes the screen in one case only: when it names a
   * different preset from the one shown, which means it was changed at the
   * front panel. Then presetHeard puts the new name up and reads the chain
   * once, a moment later. Nothing else it reads is applied, and it never acts
   * while this window is loading a preset (the tick is skipped while busy,
   * and the store ignores it while a preset change is settling) — anything
   * more would fight whoever is working at the Mac. When the answer is bad
   * twice running it hands over to read(), which confirms it properly and
   * puts up the notice that says what to check.
   *
   * See shared/unit-watch.mjs for the two numbers and why they are those.
   */
  useEffect(() => {
    if (status !== 'live') return undefined
    let live = true
    let timer = null
    let quiet = 0
    const every = watchEvery(remoteActive())
    const ask = async () => {
      if (!live) return
      /* A tab nobody is looking at is a tab that can be wrong for free, and a
         phone in a pocket should not be holding a relay open to ask. */
      const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden'
      if (hidden || busyRef.current) {
        timer = setTimeout(ask, every)
        return
      }
      /* A VP4 is asked which scene it is on: it can never say which preset,
         and taking that for silence re-read it from scratch every second
         tick, for as long as the page was open. See probeUnit. */
      const { said, heard } = await probeUnit({ vp4: vp4Here(), currentPreset, getScene })
      if (!live) return
      /* And which preset it is, which this read always knew and threw away:
         a preset changed on the front panel that opens on the same scene is
         announced by nothing else. The store puts the name up and reads the
         chain once. */
      if (said === 'answering') presetHeard(heard)
      quiet = countQuiet(quiet, said)
      if (unitGone(quiet)) {
        logDebug('unit', 'the unit stopped answering the timed check', `${quiet} quiet answers`)
        quiet = 0
        await read()
        if (!live) return
      }
      timer = setTimeout(ask, every)
    }
    timer = setTimeout(ask, every)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [status, read])

  /**
   * What a reload does, without the reload.
   *
   * Reconnect only re-read the unit, and a reload does two things: it re-reads,
   * and it rejoins the relay from the session this browser already holds. So
   * when the link had dropped, pressing the button read over nothing and
   * refreshing the page "fixed" it — which is the wrong lesson to teach anyone
   * about a button called Reconnect.
   *
   * A relay that has stopped answering is worse than no relay at all: every
   * request goes into it and waits out its own timeout. So a dead one is
   * dropped before anything else is tried.
   */
  const reconnect = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      /*
       * The rejoin is AWAITED, which is the whole difference between this
       * button working and this button appearing to do nothing.
       *
       * It used to call pokeLink and move straight on to the read. pokeLink
       * schedules a timer; it does not connect. So the read ran first, over
       * whatever the link was a moment ago — over a dead socket it failed
       * instantly and put the same fault screen back up, and the rejoin it had
       * asked for landed seconds later with nothing looking at it. "Hitting
       * try again did nothing. Refreshing browser reconnect." A reload worked
       * because a reload rebuilds the channel BEFORE reading.
       */
      /*
       * On a NEW socket, not the one that is already there.
       *
       * "I have to force close the app completely and then reopen it for it to
       * connect again." A force-quit's only power is that it rebuilds every
       * piece, and the channel was the piece a reconnect kept: realtime-js
       * still called it joined, so it was handed back unchanged and this read
       * went down the same dead line as the last one. A socket the phone
       * believes in and the server has let go of cannot be told from a working
       * one from in here — so the button stops trying to tell and just asks
       * for a new one.
       */
      if (linkState().role === 'remote') await reconnectPhone({ fresh: true })
    } catch {
      // A rejoin that failed still leaves the read below to say so plainly.
    }
    await read()
  }, [read])

  /**
   * What the chip, the connect screen and the Setup section ask for.
   *
   * One handler, because the same five things are asked from three places
   * and the failure of three copies is a Disconnect that behaves differently
   * depending on which surface it was tapped on.
   */
  /*
   * Written down on every change, so the phone can be put in a pocket.
   *
   * Cheap enough to do on each render that matters: a transcript is text and a
   * spec is a few kilobytes, and the alternative — a timer — loses whatever
   * happened in the last tick, which on iOS is exactly the moment the page is
   * taken away. See lib/session.js.
   */
  useEffect(() => {
    saveSession({
      turns,
      chatId,
      clearedAt: chatClearedAt,
      result,
      withScenes,
      renamePreset,
      saveName,
      lastPrompt,
      pending: pending.current
    })
  }, [turns, chatId, chatClearedAt, result, withScenes, renamePreset, saveName, lastPrompt, thinking])

  /*
   * And up to the account, so the conversation is the same on the next device.
   *
   * Debounced rather than written per turn: a reply arrives as several state
   * changes in a row — the turn, then the tone, then what landed — and each one
   * would otherwise be its own round trip. Two seconds after the last of them
   * is still well inside the time it takes to pick up another device.
   *
   * Skipped until this device has had a conversation of its own, so opening
   * the app signed in does not immediately push an empty chat over the one on
   * the Mac. See saidSomething — an empty box after a conversation is a
   * different thing entirely, and it does go up.
   */


  
  /*
   * The setlists and the stars, with the account.
   *
   * "This says that setlists stay in this browser. Can we set that up to save
   * to the database across the cloud if user is signed in?" They were browser
   * storage because they started as a convenience; a night's running order
   * built at the bench and then absent from the phone on the stand is not one.
   *
   * One round on sign-in — read the account, merge it with what is here, write
   * both back — and another two seconds after any change made here, which is
   * long enough for a drag through a running order to settle into one write.
   *
   * lib/cloudSetlists does the merging, per setlist and per star rather than
   * per device, so a list built on the Mac and one built on the phone both
   * survive meeting each other.
   */
  const syncedLists = useRef(false)
  useEffect(() => {
    if (!link.account || !setlistCloudReady()) return undefined
    let live = true

    const pull = async () => {
      const res = await syncSetlists().catch(() => null)
      if (!live || !res?.changedHere) return
      const { lists, stars } = res.gained || {}
      const parts = [
        lists ? `${lists} setlist${lists === 1 ? '' : 's'}` : null,
        stars ? `${stars} star${stars === 1 ? '' : 's'}` : null
      ].filter(Boolean)
      if (parts.length) {
        record('setlists', `Picked up ${parts.join(' and ')} from ${res.from || 'your other device'}`)
      }
    }

    if (!syncedLists.current) {
      syncedLists.current = true
      pull()
    }

    /* And after anything changes here. Both stores announce their own writes,
       which is what the stage screen and the picker already listen to. */
    let timer = null
    const later = () => {
      clearTimeout(timer)
      timer = setTimeout(pull, 2000)
    }
    window.addEventListener(SETLISTS_CHANGED, later)
    window.addEventListener(MARKS_CHANGED, later)
    return () => {
      live = false
      clearTimeout(timer)
      window.removeEventListener(SETLISTS_CHANGED, later)
      window.removeEventListener(MARKS_CHANGED, later)
    }
  }, [link.account, record])

  /*
   * Ask again whenever the account changes: signing in, signing out, or a
   * different person signing in on the same browser. Signed out is simply
   * unpaid — there is nobody for a purchase to belong to.
   */
  const accountId = link.account?.id || null
  /*
   * `for` says whose answer this is. Signing in changes the account a render
   * before the question has been put again, and without it the answer that
   * belonged to nobody — not paid — reads for a moment as the new account's.
   */
  useEffect(() => {
    let live = true
    if (!accountId) {
      setPaid({ checked: true, unlocked: false, for: null })
      /* The demo shows the price to somebody not signed in: see TopBar. */
      if (isDemo()) webPrice(null).then((price) => live && setWebPriceText(price))
      else setWebPriceText(null)
      return () => {
        live = false
      }
    }
    setPaid((p) => ({ ...p, checked: false }))
    /* `unknown` kept: a question that could not be put is not a no, and the
       one place that shuts a door on "not paid" — mustPay — leaves it open. */
    checkUnlocked().then(
      (out) => live && setPaid({ checked: true, unlocked: out.unlocked, unknown: out.unknown, trial: out.trial, for: accountId })
    )
    webPrice(accountId).then((price) => live && setWebPriceText(price))
    return () => {
      live = false
    }
  }, [accountId])

  /*
   * UNLOCK in the demo's top bar, and the price beside it.
   *
   * "When someone's on the demo, it should always say unlock, and then the
   * price at the top? Otherwise, how's a user supposed to know how to go to
   * settings to sign in?"
   *
   * A purchase here has to belong to an account, so somebody not signed in
   * is asked to sign in first and lands on the unlock page the moment they
   * have — one press from the bar to the checkout, with the sign-in on the
   * way rather than a hunt through Settings for it. Somebody who turns out
   * to have paid already, on a phone, is not shown the unlock page at all.
   */
  /*
   * The price on Settings' Unlock row for somebody not signed in, fetched
   * when Settings opens rather than on every page load — the payment library
   * is a download nobody who never looks at the row should pay for.
   */
  useEffect(() => {
    if (sheet !== 'settings' || accountId || webPriceText) return undefined
    let live = true
    webPrice(null).then((price) => live && setWebPriceText(price))
    return () => {
      live = false
    }
  }, [sheet, accountId, webPriceText])

  /*
   * THE PHONE'S RULES, NAMED ONCE, so the browser on a phone plays by them.
   *
   * "We need to make sure we're on the same page as far as what the app does
   * and what the web app does." Two of the phone's rules had never reached
   * this end:
   *
   * OWNED — somebody signed in who has paid. The phone offers them "Demo",
   * never "Try the Demo".
   *
   * MUST PAY — a phone signed in, not paid, and not in the demo. The phone
   * puts the unlock in front of everything before it will drive a rig
   * (shouldAskToPay, mobile/src/lib/unlock-rule.js); this end connected
   * anyway. Only the browser acting as a phone: the computer driving its
   * own unit over USB is free, and always has been. And only on a definite
   * no — a question the server could not answer lets them through, as the
   * phone does, so a bad minute on a venue's wifi does not lock out somebody
   * who paid.
   */
  /* Which walkthrough this end gets — see where they are drawn. The demo takes
     the computer's role everywhere, so a phone in it is told apart by whether
     it could really host. */
  const phoneEnd = link.role === 'remote' || link.role === 'wifi' || (isDemo() && link.canHost === false)
  const computerEnd = link.role === 'mac' && !phoneEnd

  /* Signed in with a real account — not the hidden one an old pairing code made. */
  const signedInHere = Boolean(link.account?.email && !isPairAccount(link.account.email))

  /*
   * SETTINGS' FRONT LIST, worded as the phone's (shared/settings-words.mjs).
   *
   * The account card at the top, in the phone's AccountCard words: who, then
   * the full version or not and the version, then what is behind it.
   */
  const accountWho = signedInHere ? link.account.email : isPairAccount(link.account?.email) ? 'Paired, no account' : 'Not signed in'
  const accountWhat = isDemo() ? 'Demo' : paid.unlocked ? 'Full version' : onTrial ? trialAccountWord(trialEndsAt) : 'Not unlocked yet'
  /*
   * The Phone & computer row's name and line, which My rig says too while it
   * is shut: how far along the chain gets, in the phone's words, over the
   * link as the top bar shows it (useHeldLink), so the line does not flip
   * between two words while the computer sleeps. The computer app's window
   * IS the computer, so outside the demo it keeps its own words, about the
   * phone remote it serves.
   */
  const PAIR_TITLE = pairName()
  const pairSaid =
    link.role === 'mac' && !isDemo()
      ? [describeLink(link).note || 'Phone remote off', status === 'live' ? `${shownName(device) || 'Unit'} · connected` : 'No unit'].join(' · ')
      : pairLine({
          demo: isDemo(),
          demoName: isDemo() ? unitByKey(demoUnit()).name : '',
          link: shownLink.link,
          unitState: unitStateOf({ status, device, reason: faultReason }),
          unit: shownName(device)
        })
  /* Done, on every page of Settings: straight back to Play, from any depth (components/SetupHead). */
  const leaveSettings = () => {
    setSetupPage(null)
    setSheet(null)
  }

  const answeredFor = accountId && paid.checked && paid.for === accountId
  const owned = Boolean(answeredFor && paid.unlocked)
  /* Owned, and known to be: `owned` also counts the server's "could not ask
     RevenueCat", which is right for holding Buy back and wrong for telling
     anybody they have it. Every "nothing more to pay" goes by this one. */
  const ownedSure = owned && !paid.unknown
  const mustPay = Boolean(link.role === 'remote' && !isDemo() && answeredFor && !paid.unlocked && !paid.unknown) && !onTrial
  /*
   * WHETHER THIS PAGE OFFERS THE FREE TRIAL: not bought, never had one on
   * this account (the server's word, `paid.trial` null), on the website or
   * the computer app, where the server starts it. Signed out, the button
   * asks for an account first.
   */
  const trialHere = trialOffered({ platform: link.role === 'mac' ? 'computer' : 'web', unlocked: paid.unlocked, used: Boolean(paid.trial) })
  const startTrialHere = async () => {
    if (!accountId) {
      setUnlockAfterSignIn(true)
      setSignInStart('up')
      setSignIn('account')
      return
    }
    setBuying(true)
    setTrialSaid(null)
    const out = await startTrialOnWeb(link.role === 'mac' ? 'computer' : 'web')
    setBuying(false)
    if (!out.ok) {
      if (out.trial) setPaid((p) => ({ ...p, trial: out.trial }))
      return setTrialSaid(trialRefusal(out.why))
    }
    setPaid({ checked: true, unlocked: false, trial: out.trial, for: accountId })
    setPaidSaid(TRIAL_STARTED)
    /* As a purchase does: the phone remote on, on the computer; out of the demo, elsewhere. */
    if (!isDemo() && linkState().role === 'mac') {
      try {
        await setMacRemote(true)
        record('remote', 'Phone remote turned on for the free trial')
      } catch {
        setSignIn(true)
      }
      setSetupPage(null)
      setSheet(null)
      return
    }
    if (isDemo()) {
      try {
        sessionStorage.setItem(PAID_SAID, TRIAL_STARTED)
      } catch {
        /* Unsaid after the reload; the account card says the trial. */
      }
      setDemo(false)
      window.location.reload()
      return
    }
    setSetupPage(null)
    setSheet(null)
    if (linkState().role === 'remote') await reconnectPhone()
  }
  /* Either of the two places the unlock is drawn (unlockBody), on screen now.
     A name, so the asking below does not spell out their conditionals. */
  const unlockOnScreen = mustPay || (sheet === 'settings' && setupPage === 'unlock')

  /* Carried across the reload that ends the demo (see afterAccount), so the
     computer still lands on the unlock page it was heading for. */
  const [unlockAfterSignIn, setUnlockAfterSignIn] = useState(() => {
    try {
      const next = sessionStorage.getItem(UNLOCK_NEXT) === '1'
      sessionStorage.removeItem(UNLOCK_NEXT)
      return next
    } catch {
      return false
    }
  })

  /*
   * WHAT SIGNING IN LEADS TO, from the sign-in with no errand attached.
   *
   * SIGNING IN ENDS THE DEMO, as it does on the phone (App.js's onSignedIn).
   * "Make sure demos disappear when you're logged in." Somebody signing in is
   * heading for their own rig, and the simulated unit would otherwise go on
   * answering in its place. A reload, because which end this is was decided
   * when the page loaded — the same as leave-demo. What comes up after it is
   * the phone's order: the unlock if it is not paid for, else the computer.
   *
   * THE SHEET STAYS OPEN FOR THE RELOAD, and that is the fix for a reload
   * that went missing about one time in ten. Closing a sheet steps the
   * browser's history back (lib/nav.js), and a history step still in flight
   * when reload() is called cancels the reload — so the demo's switch went
   * off and the page carried on showing the demo. The reload clears the
   * sheet anyway.
   *
   * Out of the demo, a phone signed in connects rather than stopping on
   * "Connect as …" and waiting for another tap.
   *
   * AND ON A COMPUTER, THE DEVICE SERVER TOO. `details` is the email and
   * password just signed in with. The demo also runs in the computer app's
   * own window, with a real device server behind it, and a sign-in there
   * ended the demo with the window signed in and the device server not, so
   * a phone on that account found no computer (the audit's live-1 by
   * another way in, found in review, 2 November 2026). So on a computer
   * that can host (computerEnd: not a phone or a laptop pretending), the
   * device server is signed in and the phone remote turned on on the way
   * out (deviceServerAfterDemo, the same steps as setUpMac's, which ends
   * the demo itself before it tells the device server anything), and then
   * the reload; an account that has not bought it comes back to the
   * unlock, as the computer's own sign-in sends it. A failure there is a
   * line in the log and never stops the reload: the window is signed in,
   * and Phone & computer still offers "Sign in to set up the phone remote".
   */
  const afterAccount = async (details = null) => {
    if (isDemo()) {
      let unlockNext = unlockAfterSignIn && !phoneEnd
      if (details && computerEnd) {
        try {
          const { remote } = await deviceServerAfterDemo(details)
          record('remote', remote ? `Phone remote set up for ${details.email}` : `Signed in as ${details.email}; the phone remote needs the unlock`)
          if (!remote) unlockNext = true
        } catch (err) {
          record('remote', `Signed in as ${details.email}, but the device server was not: ${err?.message || err}`)
        }
      }
      if (unlockNext) {
        try {
          sessionStorage.setItem(UNLOCK_NEXT, '1')
        } catch {
          /* The unlock row in Settings is still there. */
        }
      }
      setDemo(false)
      window.location.reload()
      return
    }
    if (linkState().role === 'remote') await reconnectPhone()
  }
  const openUnlock = () => {
    if (accountId) {
      setSheet('settings')
      /* Somebody who has paid is shown that it is unlocked, never a Buy
         button. The walkthrough's Unlock card used to open the page for
         anybody signed in. */
      setSetupPage(ownedSure ? 'account' : 'unlock')
      return
    }
    setUnlockAfterSignIn(true)
    /* Somebody buying who is not signed in is nearly always new, so the form
       opens on making the account — "I already have one" is right under it. */
    setSignInStart('up')
    setSignIn('account')
  }
  useEffect(() => {
    if (!unlockAfterSignIn || !accountId || paid.for !== accountId || !paid.checked) return
    setUnlockAfterSignIn(false)
    if (paid.unlocked) return
    setSheet('settings')
    setSetupPage('unlock')
  }, [unlockAfterSignIn, accountId, paid])

  /* Bought here, or found to have been bought on a phone while the unlock
     page was up (the asking below): the same next step either way. `said`
     is Buy finding it bought already, which took no money and says so. */
  const nowUnlocked = async (said = null) => {
    setPaid({ checked: true, unlocked: true, for: accountId })
    if (said) setPaidSaid(said)
    /*
     * On the computer, what was bought is the phone remote, so it comes on
     * now. The server is asked first, which writes the purchase where the
     * relay reads it; then the host is switched on. If this computer's
     * device server was never signed in, the one sheet that does that opens
     * instead — "Set up phone remote", with the email filled in.
     */
    if (!isDemo() && linkState().role === 'mac') {
      await checkUnlocked()
      try {
        await setMacRemote(true)
        record('remote', 'Phone remote turned on after the unlock')
        setSetupPage(null)
        setSheet(null)
      } catch {
        setSetupPage(null)
        setSheet(null)
        setSignIn(true)
      }
      return
    }
    /*
     * Buying ends the demo, as it does on the phone. A reload, because
     * which end this is was decided when the page loaded — see leave-demo.
     * Before the page is put away, not after: moving the sheet steps the
     * browser's history, and a step in flight cancels the reload (see
     * afterAccount).
     */
    if (isDemo()) {
      if (said) {
        try {
          sessionStorage.setItem(PAID_SAID, said)
        } catch {
          /* Unsaid after the reload; the page still says it has the full version. */
        }
      }
      setDemo(false)
      window.location.reload()
      return
    }
    setSetupPage(null)
  }

  const buyHere = async () => {
    setBuying(true)
    setBuySaid(null)
    const out = await buyOnWeb({ accountId, email: link.account?.email })
    setBuying(false)
    if (out.ok) return nowUnlocked(out.message)
    if (!out.cancelled) setBuySaid(out.message)
  }

  /*
   * ASK AGAIN WHILE THE UNLOCK IS ON SCREEN, until it says yes.
   *
   * A customer paid on his iPhone before he had an account, made the account
   * here, and was sold it again by card two minutes before his phone signed
   * in. Asked once per account, this page could not have known: a phone's
   * purchase reaches the account only when the phone signs in. The page says
   * so now (unlockBody), and keeps asking until that has happened — see
   * askUntilUnlocked for how often. Not while a checkout is open over it:
   * that is RevenueCat's, and nothing here can take it down.
   *
   * And while the answer is the server's "could not ask", which holds Buy
   * back: the first definite no gives it back.
   */
  useEffect(() => {
    if (!unlockOnScreen || !accountId || ownedSure || buying) return undefined
    const ask = async () => {
      const out = await checkUnlocked()
      if (!out.unknown && !out.unlocked) {
        setPaid((p) => (p.for === accountId && p.unknown ? { checked: true, unlocked: false, unknown: false, for: accountId } : p))
      }
      return out
    }
    return askUntilUnlocked(nowUnlocked, ask)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlockOnScreen, accountId, ownedSure, buying])

  const linkAction = useCallback(
    async (kind) => {
      setError(null)
      try {
        if (kind === 'connect') {
          if (linkState().account) await reconnectPhone()
          else setSignIn(true)
        } else if (kind === 'retry') {
          /*
           * The connect screen's Try again, and the same new socket the fault
           * screen's asks for. This is the screen someone reaches when the Mac
           * has stopped answering, which is exactly when the channel is most
           * likely to be one realtime-js still calls joined and the server has
           * long since dropped — the state that used to need a force-quit.
           */
          pokeLink()
          await reconnectPhone({ fresh: true })
        } else if (kind === 'disconnect') {
          await disconnectPhone()
          record('remote', 'Disconnected from the computer')
          resetSchemaCache()
          read()
        } else if (kind === 'switch') {
          await disconnectPhone()
          setSignIn(true)
        } else if (kind === 'mac-setup') {
          setSignIn(true)
        } else if (kind === 'leave-demo') {
          /*
           * The whole of "connect this phone" for someone stuck in the demo.
           *
           * A reload, because which end this is was decided when the page
           * loaded. After it there is nothing left to do by hand: the phone
           * reads as a phone, and bootLink connects a saved sign-in on its own
           * or shows the connect screen to someone who has none.
           */
          setDemo(false)
          window.location.reload()
        } else if (kind === 'mac-on') {
          await setMacRemote(true)
          record('remote', 'Phone remote turned on')
        } else if (kind === 'mac-off') {
          await setMacRemote(false)
          record('remote', 'Phone remote turned off')
        } else if (kind === 'signout') {
          await signOutHere()
          record('remote', 'Signed out on this device')
          resetSchemaCache()
          read()
        }
      } catch (err) {
        setError(err.message)
      }
    },
    [read, record]
  )

  /** The sign-in sheet's submit: the same form does a different job per role. */
  const signInSubmit = useCallback(
    async ({ email, password }) => {
      /*
       * Which job, from signInErrand: on the computer itself every sign-in
       * is the computer's, the plain one on the Account page included, so
       * the device server is signed in with the window and the phone can
       * find this computer. It was plain there too, and an account switched
       * on the Account page left the device server signed out (the audit's
       * live-1, 2 November 2026).
       */
      const errand = signInErrand({ asked: signIn, role: linkState().role, demo: isDemo() })
      if (errand === 'account') {
        await signInAccount({ email, password })
        record('remote', `Signed in as ${email}`)
        /* Not closed first when the demo is about to end — see afterAccount. */
        if (!isDemo()) setSignIn(false)
        await afterAccount({ email, password })
        return
      } else if (errand === 'computer') {
        try {
          await setUpMac({ email, password })
        } catch (err) {
          /*
           * SIGNED IN, BUT NOT UNLOCKED. "It gave that error… realtime
           * CHANNEL_ERROR… no way to unlock it at that point." The relay only
           * lets an account that has bought the phone remote through, so the
           * phone remote cannot come on — and what that needs is the unlock,
           * not an error. The sign-in stands; the unlock page opens (see
           * unlockAfterSignIn), and buying it turns the phone remote on
           * (buyHere).
           */
          if (err?.code !== 'not-unlocked') throw err
          record('remote', `Signed in as ${email}; the phone remote needs the unlock`)
          setSignIn(false)
          setWalkthrough(false)
          setComputerSetup(false)
          setUnlockAfterSignIn(true)
          return
        }
        record('remote', `Phone remote set up for ${email}`)
      } else {
        await connectPhone({ email, password })
        record('remote', `Connected to the computer as ${email}`)
      }
      setSignIn(false)
    },
    [record, signIn, afterAccount]
  )

  /** Do at the Mac what the phone asked for, and say so at both ends. */
  const carryOutSave = useCallback(
    async (req) => {
      /*
       * First, before anything is awaited.
       *
       * The watcher looks again every six seconds, and it looks while this is
       * still part-way through with the request still parked on the host.
       * Without marking it first it finds it and carries it out a second time.
       */
      markHandled(req?.id)
      setBusy(true)
      /*
       * EVERY STEP, TIMED, IN THE LOG. "When I hit save, it just kept saying
       * saving the whole time and never confirmed." The phone waited on a
       * save this window had picked up and never answered, and nothing here
       * said which step it was waiting in. Now the log does.
       */
      const began = Date.now()
      const step = (what) => logDebug('save', `phone save to slot ${req?.slot}: ${what}`, `${Date.now() - began} ms`)
      step('picked up')
      try {
        /*
         * Picked up, said at once and in its own document: the phone waiting
         * on this gives a computer that has it longer than one that has not
         * answered at all. Not in the answer — phones already out there take
         * any answer as the last word.
         */
        await reportSavePicked(req.id)
        step('told the phone it was picked up')
        /*
         * Never on a VP4, from any phone, old or new. The only save a VP4 has
         * been seen to accept writes Y1 whatever slot was picked, and the
         * computer apps out there send exactly that. Refused here, before the
         * name or anything else is written, and the phone is told why. See
         * shared/vp4-safety.mjs.
         */
        if (isVp4(device)) throw new Error(VP4_NO_SAVE)
        /*
         * A slot this unit does not have is refused here, not by the unit.
         *
         * A save is parked on one machine and carried out on another, and the
         * two need not be looking at the same hardware — a phone in the demo
         * offers 512 slots, and the unit with the cable in it may hold 104.
         * Sent on, that becomes "Preset location index must be integer 0..103,
         * got 500" in front of a guitarist, once every six seconds, because the
         * parked request keeps being retried.
         */
        /*
         * EXCEPT A MARK II'S UPPER HALF, where this window has not yet learned
         * what the phone knows. Each end keeps its own word on whether the
         * Axe-Fx III is a Mark II (lib/slots), and the computer says 512 for
         * every one. A phone saving over preset 600 is on a unit that is ON
         * 600, so the unit is asked where it is: on a preset from 512 up it
         * is a Mark II by its own word, this window remembers it (forgefx
         * currentPreset), and the slot is there. An original Axe-Fx III can
         * never say so, and is refused as before.
         */
        /* A preset from 512 up on an Axe-Fx III: asked every time, whatever this window's own flag says (lib/slots markTwoAsks). */
        let holds = device?.capabilities
        if (markTwoAsks(req.slot, holds, slugOfUnit(device))) {
          /* The unit's own word this session (forgefx markTwoProvedHere), else asked now. */
          if (!markTwoProvedHere()) {
            const refused = markTwoRefusal(await currentPreset().catch(() => null), req.slot)
            if (refused) throw new Error(refused)
          }
          holds = withMarkTwo(holds, slugOfUnit(device), true)
        }
        if (slotOutside(req.slot, holds)) {
          const has = slotCount(holds)
          throw new Error(
            `Slot ${req.slot} isn't on this unit — it holds ${has}, numbered 0 to ${has - 1}. Nothing was saved.`
          )
        }
        /*
         * Still wanted? A phone that gave up or pressed Cancel wrote over the
         * request, since it cannot delete it. Asked once more here, just
         * before the one step that cannot be taken back.
         */
        step('checking it is still wanted')
        const still = await takeParkedSave()
        if (still && (still.id !== req.id || still.cancelled)) {
          record('save', `The phone canceled its save to slot ${req.slot}; nothing was written`)
          /* Said, too: the phone saw "picked up" and is waiting to hear. */
          await reportSave({ id: req.id, ok: false, cancelled: true, slot: req.slot, error: SAVE_CANCELLED }).catch(() => {})
          return
        }
        /* A copy of the slot as it is saved, first, where the phone asked for one (lib/restoreViaComputer keepBeforeSave): never in the save's way. */
        const before = await keepBeforeSave(req, { snapshotSlot })
        if (before.asked) step(before.kept ? 'kept a copy of the slot first' : `no copy kept first${before.why ? `: ${before.why}` : ''}`)
        const name = (req.name || '').trim()
        if (name && name !== preset?.name?.trim()) await setPresetName(name)
        step('asking the unit to store it')
        await storePreset(req.slot)
        step('the unit stored it')
        // What that slot is called is now known exactly, and the phone that
        // asked for this reads it back off the host. See notePresetName.
        keepSavedName(req.slot, name || preset?.name)
        keepSavedScenes(req.slot, sceneNames)
        setSlots(cachedPresetNames())
        await clearParkedSave()
        // The phone is watching for this; without it, "asked" never becomes
        // "done" over there and the only honest thing it could say is nothing.
        await reportSave({ id: req.id, ok: true, slot: req.slot, ...(before.asked ? { kept: before.kept } : {}) })
        step('told the phone it was saved')
        setDirty(false)
        setSavedAt(Date.now())
        record('save', `Saved "${name || preset?.name}" to slot ${req.slot}, asked for from the phone`)
        // And here, where the Mac carries out the phone's save: the number
        // and the name, quietly, and not the whole unit again. See presetSaved.
        loadedAs.current = { number: req.slot, name: (name || preset?.name || '').trim() }
        presetSaved(req.slot, name || preset?.name)
      } catch (err) {
        /*
         * The unit's own complaint often states its size — "must be integer
         * 0..103" — and that sentence is the only place some units ever say it.
         * So it is read rather than shown: the count is corrected here, which
         * stops the picker offering slots that do not exist and stops this
         * happening again.
         */
        /*
         * Only where the unit has said nothing itself.
         *
         * A refusal is weaker evidence than a stated count, and taking it as
         * stronger is how this fix could become a worse bug than the one it
         * fixes: a unit that reports 512 slots, refused once by something that
         * quotes an AM4's range, would have four hundred real slots hidden
         * from its owner. What the unit says about itself wins.
         */
        const learned = slotCount(device?.capabilities) ? null : countFromRefusal(err.message)
        if (learned) {
          setDevice((prev) =>
            prev
              ? {
                  ...prev,
                  capabilities: {
                    ...prev.capabilities,
                    presets: { ...prev.capabilities?.presets, count: learned }
                  }
                }
              : prev
          )
        }
        step(`failed — ${err?.message || err}`)
        await clearParkedSave().catch(() => {})
        await reportSave({ id: req.id, ok: false, slot: req.slot, error: err.message }).catch((e) =>
          step(`could not tell the phone it failed — ${e?.message || e}`)
        )
        setError(
          learned
            ? `Slot ${req.slot} isn't on this unit — it holds ${learned}, numbered 0 to ${learned - 1}. Nothing was saved.`
            : err.message
        )
      } finally {
        setBusy(false)
      }
    },
    [preset?.name, sceneNames, record, device, markHandled]
  )

  /*
   * At the Mac: anything the phone has asked for.
   *
   * Applied without ceremony when it is plainly the thing that is loaded — that
   * is someone saving the tone they have been editing, and a confirmation step
   * at a machine they are not standing at helps nobody.
   *
   * And when it is NOT: the answer goes to the phone, not to the Mac.
   *
   * "Every time I open the Mac app it shows me 'the phone asked to save'. I
   * have dismissed this notification multiple times and it shows up every
   * time." It did, and it would have for ever: dismissing recorded the id in a
   * ref, which a restart empties, so the only durable record was the delete —
   * and `deleteHostDoc` swallows its own failure and returns false, which the
   * caller then dropped on the floor. One failed DELETE and the question came
   * back at every launch until the end of time.
   *
   * The deeper problem is that it was the wrong question to ask. Once the unit
   * has moved on, the edited buffer the phone was working on is gone — there is
   * nothing correct left to save, and "Save it anyway" would store whatever is
   * loaded now under somebody's name. The only sound answer is no, so asking a
   * person at a machine they walked away from to give it is a notice that can
   * only ever be dismissed. The phone is told instead, where the person who
   * asked actually is.
   *
   * So there are two outcomes now and neither one interrupts the Mac: it is
   * saved, or it is dropped and reported.
   */
  useEffect(() => {
    if (status !== 'live' || remote || isDemo()) return
    let stop = false
    const lookOnce = async () => {
      const req = await takeParkedSave()
      /* A cancelled request has no slot, so it is passed over here too. */
      if (stop || !req?.id || !Number.isInteger(req.slot)) return
      if (handledSaves.current.includes(req.id)) return
      /* Fresh for as long as anybody could still be waiting on it; see SAVE_FRESH_MS. */
      const fresh = Date.now() - (req.at || 0) < SAVE_FRESH_MS

      /*
       * Ask the unit what is loaded. Do not ask the screen.
       *
       * "I keep seeing the 'Mac has moved to slot 7' but it had never moved."
       * It hadn't. What had moved was this page's idea of it, in the opposite
       * direction: the unit was on 501 and the Mac was still remembering 7.
       *
       * `preset.number` is React state, filled by `read()` and by nothing else.
       * The device event stream carries scene, tempo and tuner — see
       * deviceState.handleEvent — and has never carried a preset change. So
       * selecting a preset from the phone, or turning the knob on the unit
       * itself, moves the hardware and leaves this page's number exactly where
       * it was, indefinitely. The guard then compared a phone that knew the
       * truth against a Mac that did not, found them different, and refused a
       * save that was perfectly good — naming the stale number as the one the
       * Mac had "moved to", which is precisely backwards.
       *
       * One read settles it. It costs a round trip and happens only when there
       * is actually a request parked, which is rare.
       *
       * The store follows a preset changed elsewhere now, from small reads —
       * but a front-panel change that opens on the same scene is announced by
       * nothing, and waits for the timed check. This cannot wait for that.
       */
      let loaded = preset?.number ?? null
      try {
        const now = await currentPreset()
        if (Number.isInteger(now?.number)) {
          loaded = now.number
          /*
           * And the screen was wrong too, so it is corrected here rather than
           * left to say one thing while the decision was made on another.
           * Handed to the store's own follow, not App's full read(), which
           * from a six-second poll would fight whoever is working at the Mac:
           * one chain read after the settle, as any preset change gets. The
           * number moved on its own left the chain the last preset's, and the
           * screen said the read had failed when none was tried.
           */
          if (now.number !== preset?.number && !presetHeard(now)) setPreset(now)
        }
      } catch {
        // The unit would not answer. What the screen has is all there is, and
        // it is what this used to use for everything.
      }
      if (stop) return

      const sameBuffer = req.fromSlot == null || req.fromSlot === loaded
      if (fresh && sameBuffer) {
        await carryOutSave(req)
        return
      }
      /*
       * Dropped, and said so — in that order, so a failed delete cannot leave
       * the phone waiting on an answer that has already been decided.
       */
      handledSaves.current = [...handledSaves.current.slice(-19), req.id]
      await clearParkedSave()
      await reportSave({
        id: req.id,
        ok: false,
        slot: req.slot,
        error: sameBuffer
          ? 'The computer did not pick this up in time, so it was dropped rather than written to a preset that may have moved on. Nothing was saved — ask again with Fractal Remote open on the computer.'
          : `The computer had moved to slot ${loaded ?? 'another preset'} by the time it saw this, so the sound you edited was no longer loaded. Nothing was saved.`
      }).catch(() => {})
    }
    /*
     * One look at a time. The announcement and the timed look can land
     * together, and two looks at one request both found it before either had
     * marked it — the same save, written twice.
     */
    let looking = null
    let again = false
    const look = async () => {
      if (looking) {
        again = true
        return
      }
      looking = lookOnce().catch(() => {})
      await looking
      looking = null
      if (again && !stop) {
        again = false
        look()
      }
    }
    /*
     * The moment it is left, not on the next look.
     *
     * "Save takes 60-90 s." The write is one message to the unit; the wait
     * was this window only looking every six seconds, which macOS stretches
     * to about once a minute when the window is behind others. The computer
     * announces every write to its store the moment it lands, on the stream
     * this window already listens to, and a hidden window still hears it.
     * The timed look stays, for an announcement lost on the way.
     */
    const offAsk = onConfigDoc((id) => {
      if (id === pendingSaveKey()) look()
    })
    look()
    const timer = setInterval(look, 6000)
    return () => {
      stop = true
      offAsk()
      clearInterval(timer)
    }
  }, [status, remote, preset?.number, carryOutSave])

  /*
   * On the phone: what became of it.
   *
   * Heard the moment the computer writes its answer, rather than on the next
   * three-second look; the look stays as the fallback. And no longer for
   * ever: the browser waited on a computer that was off until the page was
   * closed, with Saving… on the button the whole time and nothing to press.
   * Now it says so after a while, can be cancelled, and gives up after two
   * minutes — writing over the request as it does, so a computer woken later
   * does not save what this said was not saved. The waiting is the phone
   * app's too; see shared/save-wait.mjs.
   *
   * Taken once. Two ticks could be in flight over a slow relay, and both came
   * back with the same answer before the state change had torn the interval
   * down — so "The Mac saved it to slot 499" landed in the conversation
   * twice. The wait answers once.
   */
  const [saveLate, setSaveLate] = useState(false)
  const queuedWait = useRef(null)
  useEffect(() => {
    if (!queuedSave) return undefined
    let live = true
    setSaveLate(false)
    const wait = startSaveWait({
      id: queuedSave.id,
      resultDoc: saveResultKey(),
      progressDoc: saveProgressKey(),
      readResult: readSaveResult,
      readProgress: readSaveProgress,
      /* A cancel that did not land must not read as "nothing was saved". */
      cancelRequest: async () => {
        if (!(await cancelParkedSave(queuedSave.id))) throw new Error('not written')
      },
      listen: onConfigDoc,
      /* 'waiting' for a computer that has not answered, 'working' for one that
         has it and is slow; both show, with Cancel. See SAVE_WORKING_WORDS. */
      onState: ({ late, picked }) => live && setSaveLate(late ? (picked ? 'working' : 'waiting') : false),
      startedAt: queuedSave.at
    })
    queuedWait.current = wait
    wait.done.then((said) => {
      if (!live || said.stopped) return
      live = false
      queuedWait.current = null
      setQueuedSave(null)
      setSaveLate(false)
      if (said.ok) {
        const res = { ...said, slot: Number.isInteger(said.slot) ? said.slot : queuedSave.slot }
        setDirty(false)
        setSavedAt(Date.now())
        /*
         * The list on this phone still has that slot under its old name, and
         * nothing here can re-read it. See keepSavedName.
         */
        keepSavedName(res.slot, queuedSave.name)
        keepSavedScenes(res.slot, queuedSave.scenes)
        setSlots(cachedPresetNames())
        record('save', `The computer saved it to slot ${res.slot}`)
        /* The number and the name, quietly: the chain here is the one that
           was saved, and a full read locked the page to learn nothing new. */
        loadedAs.current = { number: res.slot, name: (queuedSave.name || '').trim() }
        presetSaved(res.slot, queuedSave.name)
      } else if (said.cancelled) {
        record('save', `Canceled the save to slot ${queuedSave.slot}; nothing was saved`)
      } else {
        /* On the bar's page as well as in the sheet: the sheet closed when
           the save was asked for, and a failure only inside it said nothing. */
        setSaveError(said.error)
        setError(said.error)
      }
    })
    return () => {
      live = false
      queuedWait.current = null
      wait.stop()
    }
  }, [queuedSave, record])
  const cancelQueuedSave = useCallback(() => queuedWait.current?.cancel(), [])

  /*
   * Snapshots: "Put back" and "Play it", at the Mac or from away.
   *
   * Both buttons went to the unit as /version/…, and the relay refuses every
   * one of those — so on a phone they failed with "You can't load or restore
   * a version from your phone". The refusal stays; what travels instead is a
   * request left in the computer's store, carried out below by the Mac window,
   * exactly as a save from the phone is. The waiting is held here rather than
   * in the panel, so closing the Presets sheet does not lose the answer.
   *
   * At the Mac it is done at once, by the same restoreNow the Mac uses for a
   * phone — so a Put back keeps a copy of the slot first wherever it was
   * pressed. See lib/restoreViaComputer.js.
   */
  const restoreApi = useCallback(
    () => ({
      listVersions: () => listVersions(),
      versionBytes,
      snapshotSlot,
      /* Raw, `<EMPTY>` and all: the one proof a 422 means an empty slot. */
      slotName: (n) => storedSlotName(n).then((r) => r?.name),
      loadPresetBytes,
      storePreset,
      /* An AM4's way back, and the slot loaded again where it is the one playing (lib/restoreViaComputer VERBATIM_UNITS). */
      restoreDump: restorePresetDump,
      reload: (n) => (deviceSnapshot().preset?.number === n ? selectPreset(n) : null),
      unitSlug: currentDeviceSlug,
      slotOutside: (n) => slotOutside(n, device?.capabilities),
      /* A Put back from 512 up on an Axe-Fx III waits for the unit to say it is a Mark II, now (lib/slots markTwoAsks). */
      /* A string refuses; true is the unit's own word that it is a Mark II, so the count the computer said (512) does not refuse it either; null is nothing to ask. */
      upperRefused: async (n) => {
        if (isDemo() || !markTwoAsks(n, device?.capabilities, slugOfUnit(device))) return null
        if (markTwoProvedHere()) return true
        return markTwoRefusal(await currentPreset().catch(() => null), n, true) || true
      },
      demo: isDemo()
    }),
    [device]
  )
  /*
   * What a finished restore leaves unsaved — see dirtyAfterRestore. The ref
   * too, because read() in this same pass checks it before taking the
   * loaded name as the slot's.
   */
  const afterRestore = (mode) => {
    const unsaved = dirtyAfterRestore(mode)
    dirtyRef.current = unsaved
    setDirty(unsaved)
    setSavedAt(null)
    /* A whole new buffer: the knobs turned before it are not on the unit. */
    edits.current = []
  }
  const [queuedRestore, setQueuedRestore] = useState(null)
  const restoreWait = useRef(null)
  useEffect(() => () => restoreWait.current?.stop(), [])
  const restoreFromVersion = useCallback(
    async (version, mode) => {
      if (!remoteActive()) {
        setBusy(true)
        try {
          const done = await restoreNow(
            { versionId: version.id, mode, slot: version.location, model: version.model },
            restoreApi()
          )
          afterRestore(done.mode)
          record('version', done.said)
          /* Same slot, block, channel and scene, every value changed: an
             open editor has to be told, as a Revert tells it. */
          await read()
          bufferReloaded()
          return done
        } finally {
          setBusy(false)
        }
      }
      /*
       * From away. The unsaved-changes warning has already been given, by the
       * panel, before this: once it is parked the computer may act on it.
       */
      const req = restoreRequest(version, mode)
      if (!(await parkRestore(req))) throw new Error(RESTORE_UNREACHED)
      setQueuedRestore({ versionId: version.id, mode, late: false })
      const wait = startRestoreWait({
        id: req.id,
        slug: currentDeviceSlug(),
        readResult: readRestoreResult,
        readProgress: readRestoreProgress,
        /* A cancel that did not land must not read as "nothing was changed". */
        cancelRequest: async () => {
          if (!(await cancelParkedRestore(req.id))) throw new Error('not written')
        },
        listen: onConfigDoc,
        onState: ({ late, picked }) =>
          setQueuedRestore((q) => (q && q.versionId === version.id ? { ...q, late: late && !picked } : q)),
        startedAt: Date.now()
      })
      restoreWait.current = wait
      record(
        'version',
        mode === 'put'
          ? `Asked the computer to put back slot ${version.location}`
          : `Asked the computer to play a snapshot of slot ${version.location}`
      )
      const said = await wait.done
      if (restoreWait.current === wait) restoreWait.current = null
      if (said.stopped) return said
      setQueuedRestore(null)
      if (said.ok) {
        afterRestore(said.mode || mode)
        record('version', said.said || 'The computer put the snapshot back')
        await read()
        bufferReloaded()
      } else if (said.cancelled) {
        record('version', said.error)
      } else {
        setError(said.error)
      }
      return said
    },
    [record, read, restoreApi]
  )
  const cancelQueuedRestore = useCallback(() => restoreWait.current?.cancel(), [])

  /*
   * At the Mac: a snapshot the phone asked for. Looked for the moment it is
   * left and every six seconds after, one look at a time, as a parked save
   * is — see the save watcher above for why each of those.
   *
   * No question at the Mac, and nothing dropped silently: the phone is told
   * what happened, whatever happened. The checks — still wanted, still the
   * same snapshot, the right unit, a copy of the slot kept first — are
   * carryOutRestore's.
   */
  const handledRestores = useRef(new Set())
  const readLater = useRef(read)
  readLater.current = read
  const recordLater = useRef(record)
  recordLater.current = record
  const afterRestoreLater = useRef(afterRestore)
  afterRestoreLater.current = afterRestore
  useEffect(() => {
    if (status !== 'live' || remote || isDemo()) return undefined
    let stop = false
    const api = {
      ...restoreApi(),
      take: takeParkedRestore,
      clear: clearParkedRestore,
      picked: reportRestorePicked,
      report: reportRestore
    }
    const lookOnce = async () => {
      const req = await takeParkedRestore()
      /* A keep (a copy of a slot taken now, asked for from the phone app's Backups page) has no version in it. */
      if (stop || !req?.id || req.cancelled || (!req.versionId && req.mode !== KEEP)) return
      if (handledRestores.current.has(req.id)) return
      setBusy(true)
      try {
        const out = await carryOutRestore(req, api, { handled: handledRestores.current })
        if (!out) return
        if (out.ok && out.mode === KEEP) {
          /* Nothing on the unit changed: no unsaved mark moved, nothing read again. */
          recordLater.current('version', `${out.said} Asked for from the phone.`)
        } else if (out.ok) {
          afterRestoreLater.current(out.mode)
          recordLater.current('version', `${out.said} Asked for from the phone.`)
          await readLater.current()
          bufferReloaded()
        } else if (!out.cancelled) {
          recordLater.current('version', `The phone asked for a snapshot, and it wasn’t done: ${out.error}`)
        }
      } finally {
        setBusy(false)
      }
    }
    let looking = null
    let again = false
    const look = async () => {
      if (looking) {
        again = true
        return
      }
      looking = lookOnce().catch(() => {})
      await looking
      looking = null
      if (again && !stop) {
        again = false
        look()
      }
    }
    const offAsk = onConfigDoc((id) => {
      if (id === pendingRestoreKey()) look()
    })
    look()
    const timer = setInterval(look, 6000)
    return () => {
      stop = true
      offAsk()
      clearInterval(timer)
    }
  }, [status, remote, restoreApi])

  /*
   * The unit, once it is known which end this is.
   *
   * At the Mac and in the demo the role is decided without asking anyone, so
   * the read starts at once. Anywhere else it waits for the role: the first
   * read used to go straight to localhost from a phone, fail, and put the
   * Mac's error on the screen for the second it took to learn this was a
   * phone. A phone reads once the Mac answers, from the effect below.
   */
  useEffect(() => {
    if (isDemo() || servedLocally()) {
      read()
      return undefined
    }
    let done = false
    const onRole = (s) => {
      if (done || s.role === 'unknown') return
      done = true
      if (s.role !== 'remote') read()
    }
    onRole(linkState())
    return subscribeLink(onRole)
  }, [read])

  /*
   * Which end this is, and the saved sign-in, before anything else is judged.
   *
   * Once, at mount. This is what used to happen inside a panel that only
   * mounted after the app had already failed — so a phone always saw an
   * error screen first, and "not signed in" was shown over a good session.
   */
  useEffect(() => {
    const stop = subscribeLink(setLink)
    bootLink().then(setLink)
    return stop
  }, [])

  /*
   * A sheet belongs to the screen it was opened from. A block sheet left open
   * across a tab press sat over Create with its scrim taking the first tap.
   * On `view` alone: a handler that opens a sheet never changes the screen in
   * the same breath, so this cannot close what it just opened.
   */
  useEffect(() => setSheet(null), [view])

  /*
   * Back moves between screens.
   *
   * There is no router, so without an entry per screen Back left the app from
   * any of them. The entries go through the same ledger the sheets use
   * (lib/nav.js); this listener reads the entry's state and never swallows a
   * pop, so it does not count as a sheet in the sheets' books.
   */
  const fromPop = useRef(false)
  const viewRef = useRef(view)
  viewRef.current = view
  /* Read through a ref so the listener still subscribes once: the reachable
     set changes when a window is resized, and this must not resubscribe. */
  const viewsRef = useRef(views)
  viewsRef.current = views
  useEffect(() => {
    replaceEntry({ view: viewRef.current })
    const onPop = (e) => {
      const st = e.state
      if (!st || st.sheet || typeof st.view !== 'string') return
      if (st.view === viewRef.current) return
      /* Entries pushed while the window was wide outlive the width that made
         them. Back should not restore a screen this viewport has no tab for. */
      if (!viewsRef.current.includes(st.view)) return
      fromPop.current = true
      setView(st.view)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  useEffect(() => {
    if (fromPop.current) {
      fromPop.current = false
      return
    }
    if (window.history.state?.view === view) return
    pushEntry({ view })
  }, [view])

  /*
   * The Mac answering is the moment the phone's view of the unit is worth
   * reading. Everything about the device is re-read down the new path.
   */
  useEffect(() => {
    if (link.role !== 'remote') return
    if (link.link === 'connected') {
      setEverLinked(true)
      setError(null)
      /*
       * A fault that was the computer going quiet is over now it has
       * answered: the unit is being read again, not refusing to answer.
       * Left up while that read ran (a few seconds over the relay), the
       * bar's pill read "Not answering ● AM4" in red, about a unit nobody
       * had asked yet, and the notice under it said the computer had
       * stopped. So the screen goes back to looking, as at the first read
       * and after a mix of computers' answers: "Looking ● AM4" until it
       * lands. A fault about the unit itself is left for the read to settle.
       */
      if (status === 'fault' && faultReason === 'no-answer') {
        setFaultReason(null)
        setStatus('idle')
      }
      resetSchemaCache()
      read()
    }
    // Wait out a blip before swapping the screen: a second look at the same
    // state ten seconds on is what decides between "reconnecting" and "gone".
    if (link.link === 'no-answer') {
      const id = setTimeout(() => setTick((t) => t + 1), 10500)
      return () => clearTimeout(id)
    }
    return undefined
  }, [link.role, link.link, read])

  /*
   * While the connect screen is up, the unit is not: the views are gated on
   * a live status, and a Play screen under a "Connect to your Mac" heading
   * would be two answers to one question. Coming back, the read that follows
   * the Mac answering sets it live again.
   */
  useEffect(() => {
    if (showConnect && status === 'live') {
      // The connect screen is only up while the Mac is not answering, so that
      // is what this fault is — not a unit that went missing.
      setFaultReason('no-answer')
      setStatus('fault')
    }
  }, [showConnect, status])

  /*
   * A fault keeps looking, instead of waiting to be tapped.
   *
   * "This keeps saying I'm not connected, but yet the Mac app says I am
   * connected to the remote." It kept saying it because nothing ever asked
   * again. One read runs when the Mac first answers, and if that read loses a
   * race — the port busy with the Mac's own polling, a preset still loading,
   * one relay message that went astray — the red notice is where the phone
   * stays. The link is up, so the effect above never fires again; the only way
   * out is the Try again button, and the reason that button "works on the
   * fifth or sixth tap" is that tapping is the only thing still asking.
   *
   * So the asking carries on by itself, backing off the way the Mac probe
   * does: three seconds, then six, then twelve, up to every thirty. A rig that
   * comes good comes back on its own, with nothing in anyone's hand.
   *
   * Not while the connect screen is up (that screen does its own asking and
   * says so), and not in the demo, which has nothing to ask.
   */
  useEffect(() => {
    if (isDemo() || status !== 'fault' || showConnect) return undefined
    let live = true
    let timer = null
    let delay = 0
    const again = () => {
      delay = nextDelay(delay)
      timer = setTimeout(async () => {
        if (!live) return
        try {
          await read()
        } catch {
          // read() reports through status and error; a throw here is nothing
          // extra to say, and must not stop the next attempt.
        }
        // A read that worked left status 'live' and this effect is already
        // torn down; getting here means it did not.
        if (live) again()
      }, delay)
    }
    again()
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [status, showConnect, read])

  /*
   * A relay that comes and goes, followed rather than assumed.
   *
   * A phone put in a pocket drops its socket, and realtime-js rejoins on its
   * own when the network returns — but nothing here noticed either event. The
   * screen went on saying "remote session" over a dead channel, and the way
   * back was to reload the page, which is not a thing to be doing between
   * songs. Coming back re-reads the unit, because whatever happened while the
   * link was down happened without us.
   */
  useEffect(
    () =>
      subscribeRemoteState((up) => {
        setRemote(up)
        // Coming back is handled where the Mac is known to have answered, not
        // merely where the socket came up; going down is said by the chip.
      }),
    [read]
  )

  /*
   * Seed the name field from whatever is loaded.
   *
   * It used to fall back to the preset name while displaying, which meant
   * clearing the box put the old name straight back and there was no way to
   * type a different one from empty. Seeding on load instead leaves the field
   * genuinely editable — including blank, which is what an empty slot starts as
   * and what naming a new preset needs.
   */
  useEffect(() => {
    setSaveName(preset?.name?.trim() || '')
    // Keyed on the slot alone, not the name. A generation suggests a name and
    // the writes that follow re-read the preset; including the name here would
    // let that read overwrite the suggestion before it could be saved.
  }, [preset?.number])

  /*
   * The one subscription to the unit's event stream.
   *
   * There used to be two — this one, opened only while the tuner was on, and
   * Gig's, opened always. A footswitch scene change therefore arrived twice and
   * each listener answered it by re-reading the block list down a port that
   * serialises every request. The store owns it now, and every surface reads
   * the result, so a scene changed on the floor moves all of them.
   */
  useEffect(() => {
    if (status !== 'live') return undefined
    return listenToDevice()
  }, [status])


  
  /**
   * Nothing here is named yet, so nothing here can be overwritten.
   *
   * The signal is the scene names as the unit reports them. A preset somebody
   * has laid out has Rhythm and Lead on it; a blank slot has eight empty
   * strings. That is the difference between "build this over what is there"
   * and "there is nothing here yet — what do you want?"
   */
  
  /**
   * The tone on screen, as it will be kept in the conversation.
   *
   * Read from this render, so it is the design the person is actually looking
   * at, with the two choices as they left them. The outcome is the plain fact
   * of what happened to it — sent or not — rather than anything about what
   * came next: a line saying "replaced" would be a lie if the generation that
   * was supposed to replace it then failed.
   */
  
  /** Put a tone into the conversation for good. */
  
  /**
   * Has this exact plan already been written?
   *
   * Every part of what a send would do: the tone itself, and the three choices
   * on the card that change what goes with it. Change any of them and this goes
   * false and the button offers again, which is the whole point.
   *
   * Down here rather than beside the state it reads, because `scene` is a
   * `useDevice` subscription declared much further down the component and a
   * `const` cannot be read above its own declaration. Written up there first,
   * this threw "Cannot access 'scene' before initialization" — but only on the
   * render after a write, which is the one render no unit test performs. The
   * error boundary caught it and replaced the whole app with "The app couldn't
   * draw"; every test still passed.
   */
  
  
  
  const save = async () => {
    // An empty slot field means "the one that's loaded" — the save bar shows
    // that number, so the button does what it says without anything typed.
    /*
     * WHETHER A SAVE STARTED, as the answer: true once it was written or handed
     * to the computer, false for every refusal below. The sheet closes only on
     * true. It closed on anything, so a refusal put its words on a sheet that
     * was gone the same moment, and a VP4's "can't save" read as a save.
     */
    const number = slot === '' ? preset?.number : Number(slot)
    if (!Number.isInteger(number) || number < 0) {
      setSaveError('Enter a preset slot number.')
      return false
    }
    /*
     * Caught here rather than by the unit, and caught before it is parked: a
     * save asked for from the phone is carried out later, on the Mac, and a
     * slot that does not exist becomes a driver message in front of a
     * guitarist minutes after they typed it.
     */
    if (slotOutside(number, device?.capabilities)) {
      const has = slotCount(device?.capabilities)
      setSaveError(`This unit holds ${has} presets, numbered 0 to ${has - 1}.`)
      return false
    }
    /* Not on a VP4: its only known save writes Y1, whatever slot is typed here. See shared/vp4-safety.mjs. */
    if (isVp4(device) && !isDemo()) {
      setSaveError(VP4_NO_SAVE)
      return false
    }
    /*
     * A preset from 512 up on an Axe-Fx III only on the unit's own word, asked
     * now (lib/slots markTwoAsks): the box ticked by mistake on an original
     * must never send a store past 511. Through the relay the computer asks
     * again before it writes.
     */
    if (!isDemo() && markTwoAsks(number, device?.capabilities, slugOfUnit(device)) && !markTwoProvedHere()) {
      const refused = markTwoRefusal(await currentPreset().catch(() => null), number)
      if (refused) {
        setSaveError(refused)
        return false
      }
    }
    setBusy(true)
    setSaving(true)
    setError(null)
    setSaveError(null)
    try {
      /*
       * From the phone, the Mac does the writing.
       *
       * ForgeFX refuses a slot write over the relay by design, and that refusal
       * is worth keeping — but it was being handed to the player as "you can't
       * save from here", which is the wrong answer to ten minutes of work on a
       * tone with the amp across the room. The request goes into the host's
       * document store, which the relay does allow, and the page at the Mac
       * carries it out where writing was always permitted.
       */
      if (remoteActive()) {
        /* Still on the preset being saved? See shared/save-wait.mjs. */
        const here = await stillOnPreset(currentPreset, preset?.number)
        if (!here.ok) {
          setSaveError(here.error)
          return false
        }
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
        const parked = await parkSave({
          id,
          slot: number,
          name: saveName.trim(),
          fromSlot: preset?.number ?? null,
          fromName: preset?.name ?? null
        })
        /* A request that never reached the computer is not one to wait on. */
        if (!parked) throw new Error('Couldn’t reach the computer to ask it to save. Nothing was saved.')
        /*
         * What the slot will be called, and what its scenes are, carried with
         * the request rather than read back later: an AM4 will not dump a
         * preset over the relay, so when the Mac says this landed, THIS is the
         * only description of slot ${number} the phone will ever have.
         */
        setQueuedSave({
          id,
          at: Date.now(),
          slot: number,
          name: saveName.trim().slice(0, 31) || preset?.name || '',
          scenes: Array.isArray(sceneNames) ? [...sceneNames] : []
        })
        record('save', `Asked the computer to save "${saveName.trim() || preset?.name}" to slot ${number}`)
        return true
      }

      // Name first: /preset/name writes the working buffer, and storePreset is
      // what makes it permanent. Doing it the other way round saves the old name.
      /* The unit's 31, however the text got into the box. */
      const name = saveName.trim().slice(0, 31)
      if (name && name !== preset?.name?.trim()) {
        await setPresetName(name)
      }
      await storePreset(number)
      // The list is holding that slot's old name, and this is the name that
      // just replaced it — better evidence than any read. See notePresetName.
      keepSavedName(number, name || preset?.name)
      /*
       * And the slot now holds this buffer's scenes, so its names are these.
       *
       * "Saving a scene and the unit confirmed it was saved — when I go back on
       * the phone and then forward again it's not there anymore." Navigating to
       * a slot asks what its scenes are called, and on a phone the answer can
       * only come from what somebody wrote down: dumps do not travel the relay.
       * Nothing wrote anything down at the one moment the answer was certain —
       * the moment the buffer became that slot.
       */
      keepSavedScenes(number, sceneNames)
      setSlots(cachedPresetNames())
      setApplied((prev) => ({ ...prev, savedTo: number }))
      record('save', `Saved "${name || preset?.name}" to slot ${number}`)
      setDirty(false)
      setSavedAt(Date.now())
      /*
       * And not a whole read of the unit after it. That read was most of the
       * wait and all of the lock — "Save takes 60-90 s and locks the page" —
       * to learn which slot the unit is on and what it is called, which the
       * save had just settled. See presetSaved.
       */
      loadedAs.current = { number, name: (name || preset?.name || '').trim() }
      presetSaved(number, name || preset?.name)
      return true
    } catch (err) {
      // Shown on the save bar itself as well as the banner. A refusal that
      // appears only at the top of a page you aren't looking at reads as a
      // button that did nothing.
      setSaveError(err.message)
      setError(err.message)
      return false
    } finally {
      setBusy(false)
      setSaving(false)
    }
  }

  /*
   * What App keeps about a preset that the store has just loaded and read:
   * the name in the list, and a block selection that still exists. `fresh`
   * is a preset loaded from the list, whose buffer is clean by definition.
   */
  const presetLanded = ({ fresh = false } = {}) => {
    const { preset: p, blocks: list } = deviceSnapshot()
    if (p) {
      followUnitName(p)
      if (fresh || !dirtyRef.current) {
        noteLoadedName(p)
        noteLoadedAs(p)
      }
    }
    setSelectedBlock((current) => {
      if (current && list.some((x) => x.effectId === current)) return current
      return list.find((x) => x.slug === 'amp')?.effectId ?? list[0]?.effectId ?? null
    })
  }

  const jumpTo = async (number) => {
    setBusy(true)
    setError(null)
    // A different preset means different blocks, values and ranges.
    resetSchemaCache()
    /*
     * The select, which preset, which scene, and one chain read a moment
     * later — and nothing else, in the store. This used to be a whole read():
     * a presence check, the chain straight away and a dump of the slot for
     * its names, while the unit was still loading the preset. "The preset
     * changes almost immediately on the unit, but after that there is drop
     * in sound." The chain read waits for the unit; see loadPreset.
     *
     * No cache drop either. It sent DELETE /device/cache to make the
     * computer forget "which preset is loaded", and the computer keeps no
     * such copy: that route deletes its saved profile of the unit.
     */
    try {
      await loadPresetInStore(number, {
        selected: () => {
          record('select', `Loaded slot ${number}`)
          /*
           * Recorded after the unit took it, not when it was asked for: a slot
           * the device refuses is not one you were recently on. Every route
           * counts — the list, Previous and Next, a footswitch — because
           * "recent" is about where you have been, not how you got there.
           */
          rememberPreset(stageNow(), number)
          setDirty(false)
          setSavedAt(null)
          setSafety(null)
          setResult(null)
          setApplied(null)
        }
      })
      presetLanded({ fresh: true })
    } catch (err) {
      if (onRealVp4 && view === 'play' && aboutVp4(err)) setVp4Said({ words: err.message, at: Date.now() })
      else setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const rename = async (name) => {
    setBusy(true)
    setError(null)
    try {
      const res = await setPresetName(name)
      if (res && res.ok === false) throw new Error('The unit refused the rename.')
      record('rename', `Renamed to "${name}"`, ['Not permanent until saved to a slot.'])
      // The save sheet proposes this name from now on, and the buffer no
      // longer matches the slot it came from.
      setSaveName(name)
      setDirty(true)
      await read()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  /**
   * Replay a saved preset.
   *
   * Re-reads the schema and re-validates rather than writing the stored values
   * directly — the preset loaded now may have a different block layout, and a
   * model swap since then may have moved the ranges those values were computed
   * against. Stops at the preview like any other generation.
   */
  /**
   * Put a freshly proposed design where it can be seen.
   *
   * The preview renders inside the assistant, which sits at the top of the
   * page on every view. Ask for something from the bottom of Presets — Reload
   * on a saved preset is the clearest case — and the result lands a screen and
   * a half above you, with nothing near the button you pressed. It looked
   * exactly like a button that does nothing.
   *
   * One scroll, on an explicit request, after the commit that renders it. This
   * is deliberately not the assistant's old auto-scroll, which ran on every
   * turn and every progress tick and fought the player for the scroll position
   * all through a generation. Wanting to be shown the thing you just asked for
   * is not the same as being dragged there ten times a minute.
   */
  /**
   * Say in the conversation that the tone is ready, and offer to send it.
   *
   * "This is what shows after generation is complete. No user notification.
   * No idea what happened. User has to scroll down to bottom to see Send
   * changes." The Thinking line vanished, the card appeared below the
   * conversation, and its Send button was a screen further down. Nothing in
   * the chat — the place the player was looking — said the run had finished,
   * let alone what it made. So the run ends the way a write does: a line in
   * the conversation, with the count, and a Send button on the line itself.
   * Marked `tone` so the transcript can draw those buttons on the newest one
   * while the design is still unsent, and drop them once it has gone.
   */
  
  
  
  /**
   * Adjust the tone that's currently proposed or written.
   *
   * Sends the previous spec as the subject rather than a fresh brief, so the
   * model moves one thing instead of redesigning around a new sentence.
   */
  
  /**
   * Reload the current slot from flash, discarding anything unsaved — and
   * only say so once the unit shows it.
   *
   * Everything this app writes lands in the edit buffer; a store is the only
   * thing that makes it permanent, so choosing the same slot again is the
   * whole of a Revert. What was missing was looking. On the play test a
   * Gain turned to 25 still read 25 after Revert: Save and Revert went away
   * on the strength of having asked, a refusal that came back as {ok:false}
   * was taken for a yes, and the open editor had no reason to read its
   * knobs again.
   *
   * So the reload goes through the store like any other preset load — its
   * refusals are refusals, and its settled read tells every open editor the
   * buffer is new (editRev). Then the knobs turned since the last save are
   * read back, and Save and Revert go only once they are back. When they
   * are not, it says so and leaves both where they are: the changes are
   * still on the unit and still worth keeping or throwing away.
   */
  const revert = async () => {
    resetSchemaCache()
    if (typeof preset?.number !== 'number') return
    const number = preset.number
    const unit = device?.short || device?.name || null
    const turned = edits.current
    const refused = (msg, detail) => {
      record('revert', msg, detail)
      setError(msg)
      setSaveError(msg)
    }
    setBusy(true)
    setError(null)
    setSaveError(null)
    try {
      /* Which channel each block was on before: one that comes back on
         another is the buffer loaded again, whatever channel the knobs were on. */
      const chanBefore = new Map(deviceSnapshot().blocks.map((b) => [b.effectId, b.channel ?? null]))
      try {
        await loadPresetInStore(number)
      } catch (err) {
        /* Only the unit's own no is a certain no. A relay that timed out after
           sending may still have carried the select, so that is not known, and
           an open editor reads again rather than keep the old knobs. A Mac
           that couldn't be reached never sent it: say what went wrong. */
        if (err?.message === SELECT_REFUSED) return refused(revertSaid('stuck', unit), [err.message])
        if (macSilent(err) && !err.linkDown) {
          bufferReloaded()
          return refused(revertSaid('unknown', unit), [err.message])
        }
        return refused(err.message, [err.message])
      }
      const check = await checkRevert({
        edits: turned,
        readBlock: blockParams,
        readSaved: () => presetParams(number),
        channelOf: (eid) => deviceSnapshot().blocks.find((b) => b.effectId === eid)?.channel,
        channelBefore: (eid) => chanBefore.get(eid) ?? null,
        channels: device?.capabilities?.channelNames
      })
      /* The buffer's name is the slot's only once the reload is shown to have
         taken: a reload the unit ignored still carries an unsaved rename. */
      const took = revertTook(check)
      presetLanded({ fresh: took })
      if (!took) return refused(revertSaid(check.state, unit), stuckLines(check))
      record('revert', `Reverted slot ${number} to its saved version`)
      setDirty(false)
      setSavedAt(null)
      setResult(null)
      setApplied(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  /** Push the pre-edit copy back, for when revert is no longer enough. */
  const restoreSafety = async () => {
    resetSchemaCache()
    if (!safety) return
    setBusy(true)
    setError(null)
    try {
      await loadPresetBytes(safety.bytes)
      record('restore', `Loaded the pre-edit copy of "${safety.name}" into the edit buffer`)
      setDirty(true)
      /* A whole new buffer: the knobs turned before it are not on the unit
         any more, and "before" for them was the copy this just replaced. */
      edits.current = []
      await read()
      /* The same slot, block, channel and scene as a moment ago, with every
         value changed — the same stale editor a Revert had. */
      bufferReloaded()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  /**
   * Work out what an instruction means, without doing any of it.
   *
   * The schema read is the same one generation uses — the model can only act on
   * ids and ranges the device actually reported.
   */
  /* How often the local matcher could have answered, this session. Refs, not
     state: nothing renders from them and a re-render per chat turn would be a
     re-render for a number only the debug log reads. */
    
  
  /**
   * Run a checked list and report back into the conversation.
   *
   * Failures are attached to the turn that proposed them rather than only
   * raised as an error, so the transcript stays an honest record of what
   * actually reached the unit.
   */
  /**
   * A screen the person went to themselves.
   *
   * Which clears the report of what the last request did: they have either
   * read it or gone somewhere it does not answer, and both mean it has stopped
   * being the thing on screen.
   */
  const changeView = (next) => {
    // A swipe cannot reach an unreachable screen, but a caller might.
    if (!views.includes(next)) return
    setJustDid(null)
    setView(next)
  }

  /*
   * And it goes on its own, after long enough to be read.
   *
   * The card sat on Play until Got it was pressed — through closing the chat,
   * through a song. It is a report, not a dialog: twenty seconds is long
   * enough to read six lines, and the chat still holds the same answer.
   */
  useEffect(() => {
    if (!justDid) return undefined
    const t = setTimeout(() => setJustDid(null), DID_STAYS_MS)
    return () => clearTimeout(t)
  }, [justDid])

  
  /**
   * Put the thing that just changed on screen.
   *
   * A change you asked for in words and can't see is worse than no change: you
   * are left checking the unit to find out whether it worked. So the view
   * follows the work, and the relevant section is scrolled to rather than left
   * somewhere below the fold.
   */
  
  
  /**
   * Do it, but with the scene on its own channel first.
   *
   * The plan is re-made from the turn's own actions with a setChannel ahead of
   * each shared value, checked again against the same chain the first plan
   * was, and run. The re-check is what turns "shared with scenes 1, 3 and 4"
   * into "this scene only" on the labels, so the Done card tells the truth.
   */
  
  
    
  const hasScenes = device?.capabilities?.hasScenes !== false
  /* Only a unit that says its switches can be read gets the panel — the FM3,
     today. An FM9 or a III describes them but cannot answer for one. */
  const switchesReadable = fcReadable(device?.capabilities)

  /*
   * ANOTHER UNIT, ANOTHER LIST. `slots` is a copy of the names, taken again
   * when a scan learns one, a save writes one, or the computer's list brings
   * something new, and a change of unit was none of those. An FM3 swapped
   * for an AM4 this browser already knew, with nothing new on the computer,
   * left the picker showing the FM3's names over the AM4's slots, and the
   * line under Next on Play reads the same list. So the copy is let go the
   * moment the unit is another one, before anything is drawn with it, and
   * the list is read as a fresh page reads it: straight from what this
   * browser already holds for the unit there now (knownSlots, below).
   * Nothing is read from the unit or the computer for it.
   */
  const namesUnit = currentDeviceSlug()
  const namesWere = useRef(namesUnit)
  useLayoutEffect(() => {
    if (namesWere.current === namesUnit) return
    namesWere.current = namesUnit
    setSlots([])
  }, [namesUnit])
  /*
   * Every slot the unit has, whether or not its name has been read.
   *
   * The preset menu was empty until someone ran a scan — and on a gen-3 unit a
   * full scan is minutes of one-dump-per-slot down a serial port, because the
   * firmware has no query for a stored name. So a dropdown you opened to
   * change preset offered nothing to change to.
   *
   * The slots exist regardless; only the names are unknown. Listing them by
   * number means "go to 46" works on the first tap, and the names fill in
   * behind as they are learned.
   */
  const knownSlots = slots.length ? slots : cachedPresetNames()
  /*
   * What the save is about to write over, asked for when it is not known.
   *
   * The slot a save targets, as the sheet works it out, and what that slot
   * holds: from the names already learned when it is there, from the unit
   * when it is not — and "couldn't read it" kept apart from "empty", which
   * the sheet used to run together. Only while the sheet is open, and a
   * moment after the slot stops changing, so typing 1-2-3 is one question.
   */
  const saveTarget = slotProblem(slot, device?.capabilities?.presets?.count)
    ? NaN
    : slot === ''
      ? preset?.number
      : Number(slot)
  const [slotHolds, setSlotHolds] = useState(null)
  useEffect(() => {
    /* Forgotten when the sheet closes: a save may have changed it since. */
    if (sheet !== 'save') {
      setSlotHolds(null)
      return undefined
    }
    if (!Number.isInteger(saveTarget)) return undefined
    let live = true
    const timer = setTimeout(
      () => {
        lookUpName(saveTarget).then((r) => {
          if (live) setSlotHolds({ number: saveTarget, ...r })
        })
      },
      /* A name already learned costs nothing to look at. */
      knowsName(saveTarget) ? 0 : 350
    )
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [sheet, saveTarget])
  const saveCheck = overwriteCheck({
    target: saveTarget,
    loaded: preset?.number,
    /* Only a preset actually loaded can answer: with none loaded yet, both
       numbers are undefined, "match", and .name was read off null — which
       took the whole web app down before a unit was even connected. */
    loadedName:
      loadedAs.current && Number.isInteger(preset?.number) && loadedAs.current.number === preset.number
        ? loadedAs.current.name
        : null,
    holds: slotHolds,
    saveAs: saveName.trim().slice(0, 31) || preset?.name || ''
  })

  const allSlots = useMemo(() => {
    const count = device?.capabilities?.presets?.count
    if (!count) return knownSlots
    const byNumber = new Map(knownSlots.map((s) => [s.number, s]))
    // The loaded preset's name is one the unit has already told us, and it
    // wins over a cached name for its slot: a slot read as EMPTY and then saved
    // into kept its blank, the blank hid the row, and the list opened at 000.
    if (
      typeof preset?.number === 'number' &&
      typeof preset?.name === 'string' &&
      (!byNumber.has(preset.number) || preset.name.trim())
    ) {
      byNumber.set(preset.number, { number: preset.number, name: preset.name })
    }
    return Array.from({ length: count }, (_, i) => byNumber.get(i) || { number: i })
    // knownSlots is rebuilt each render while `slots` is empty, so its length
    // stands for it then; `slots` itself, so a copy let go for another unit
    // (or one taken again) is not passed over when the lengths agree.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slots, knownSlots.length, device?.capabilities?.presets?.count, preset?.number, preset?.name])

  /*
   * Whether browser storage still holds anything.
   *
   * The panel that lists it is kept — it holds real work someone saved — but
   * it is a migration route, not a feature. An empty one explains browser
   * storage to a person who has never used it, which is a panel for nobody.
   * Re-read on the key that changes when something moves out of it.
   */
  
  /*
   * The names read themselves.
   *
   * On a gen-3 unit a stored name costs a preset dump, so the list opened
   * empty until someone pressed ⟳ and waited minutes. Now, once the unit is
   * live: the host's copy first (the Mac learned them, the phone reads them
   * back), then a scan of whatever is left. At the Mac the scan runs quietly
   * — it leaves the port alone between slots and waits while the unit is in
   * use — so the names are there before the picker is opened. When the picker
   * opens with names still missing, the scan turns eager and the list fills in
   * front of you; ■ holds it for the session and ⟳ resumes it. Over the relay
   * there is no quiet pace: a phone reads only while its picker is open, so
   * the relay carries nothing nobody is looking at. The demo has no port to
   * protect and reads eagerly from the start.
   */
  /*
   * How many slots to read, and nothing invented.
   *
   * This was `?? 512`, which is the gen-3 count and a guess about hardware the
   * app may not be attached to. On a unit whose driver reports no count, the
   * guess became a fact: the scan walked toward slot 512 on a unit that holds
   * 104, and the picker offered every one of them to be saved into. Zero means
   * there is nothing to scan, which is the right amount of a unit's attention
   * to spend on slots nobody has said exist.
   *
   * And none on a VP4. Every computer before said it did not know how many
   * presets a VP4 holds; the one that changes them by Program Change says
   * 104, which started this scan on a VP4 — 4 s after the computer's own
   * window went live, and whenever the picker opened on the website. No read
   * names a VP4 preset it is not on, so each slot came back "Empty" and was
   * published to the computer's store for every phone to draw (see
   * lib/forgefx.js storedName). The list draws a VP4's places, A1 to Z4.
   */
  const namesTotal = onRealVp4 ? 0 : slotCount(device?.capabilities) ?? 0

  useEffect(() => {
    unitInUse.current.busy = busy
  }, [busy])
  useEffect(() => {
    unitInUse.current.working = !!progress
  }, [progress])
  useEffect(() => {
    const touch = () => {
      unitInUse.current.touched = Date.now()
    }
    document.addEventListener('pointerdown', touch, { passive: true })
    document.addEventListener('keydown', touch, { passive: true })
    return () => {
      document.removeEventListener('pointerdown', touch)
      document.removeEventListener('keydown', touch)
    }
  }, [])

  /*
   * Ask the Mac to poll the unit gently while a phone is the one watching.
   *
   * ForgeFX starts its telemetry supervisor as soon as anything subscribes to
   * its event stream, and the relay bridge subscribing on this phone's behalf
   * is enough. At the balanced default that is a 100ms tick of FOUR output
   * meter round trips — about forty SysEx transactions a second at the unit's
   * control processor, for as long as this screen is open. Reported as the
   * sound cutting in and out whenever the app was open and stopping the moment
   * it was closed.
   *
   * A phone cannot use that rate for anything. Its own meter read is on a
   * 2000ms tick over the relay, so twenty of every twenty-one of those polls
   * are thrown away before they reach a screen — and the one thing they draw
   * is a peak bar. 'reduced' quarters the tick, which is still five times
   * faster than the phone reads.
   *
   * Only over the relay. At the Mac the cable is short, the meters are drawn
   * at full rate, and nothing here has been shown to cost that end anything.
   */
  useEffect(() => {
    if (status !== 'live' || !remote || isDemo()) return
    setTelemetryMode('reduced').catch(() => {
      /* An older host without the route is not a problem worth a banner. */
    })
  }, [status, remote])

  /** Start the scan, or change its pace. Nothing to do once every slot is known. */
  const readNames = useCallback(
    (eager) => {
      const scan = nameScan.current
      if (!scan || namesHeld.current) return
      scan.setEager(eager)
      if (scan.running || !unreadSlots(namesTotal)) return
      setScanning(true)
      scan.run()
    },
    [namesTotal]
  )

  /** ■ — and it stays stopped until ⟳, however many times the picker opens. */
  const stopNames = () => {
    namesHeld.current = true
    nameScan.current?.stop()
  }

  /** ⟳ — read the rest now, back to back. */
  const scanPresets = () => {
    namesHeld.current = false
    readNames(true)
  }

  /**
   * Every name off the unit again, from nothing.
   *
   * ⟳ reads what has not been read; it cannot fix a name that was read and
   * has since changed under it — a preset stored from AM4-Edit, a rename at
   * the front panel. A running scan is stopped first and restarted from its
   * end, because a run that has already walked past slot 98 would not come
   * back for it.
   */
  const namesAgain = useRef(false)
  const rereadNames = () => {
    forgetAllPresetNames()
    setSlots(cachedPresetNames())
    namesHeld.current = false
    const scan = nameScan.current
    if (scan?.running) {
      namesAgain.current = true
      scan.stop()
      return
    }
    readNames(true)
  }

  useEffect(() => {
    if (status !== 'live') return undefined
    let gone = false
    /*
     * The pace is measured over the last stretch and smoothed, never taken
     * from the start of the run: a resumed scan skips hundreds of known slots
     * in a blink, and an average carrying that would promise four hundred
     * dumps in ten seconds. Shown only while eager: a quiet scan's pace is
     * mostly waiting, which is not a promise about anything.
     */
    const pace = { at: Date.now(), done: 0, each: null }
    const scan = createNameScan({
      total: namesTotal,
      isKnown: knowsName,
      read: learnName,
      onProgress: (done, all) => {
        if (gone) return
        const since = done - pace.done
        if (since >= 8) {
          const each = (Date.now() - pace.at) / since
          pace.each = pace.each ? (pace.each + each) / 2 : each
          pace.at = Date.now()
          pace.done = done
        }
        setScanProgress({
          done,
          total: all,
          pct: Math.round((done / all) * 100),
          left: scan.eager ? timeLeft(all - done, pace.each) : null
        })
        setSlots(cachedPresetNames())
        publishNames()
      },
      onDone: () => {
        if (gone) return
        setScanning(false)
        setScanProgress(null)
        setSlots(cachedPresetNames())
        publishNames()
        // Stopped only to start over — see rereadNames.
        if (namesAgain.current) {
          namesAgain.current = false
          readNames(true)
        }
      }
    })
    scan.setHold(() => {
      const use = unitInUse.current
      return use.busy || use.working || Date.now() - use.touched < 2000
    })
    nameScan.current = scan
    importHostNames().then((added) => {
      if (gone) return
      if (added) setSlots(cachedPresetNames())
      if (isDemo()) readNames(true)
      else if (!remote) setTimeout(() => !gone && readNames(false), 4000)
    })
    return () => {
      gone = true
      scan.stop()
      nameScan.current = null
    }
  }, [status, namesTotal, remote, readNames])

  /*
   * The preset that is loaded, as the colour sheet names it — "012 Lead Rig" —
   * so a scene can be painted for just this one (lib/colourPage sceneTarget).
   */
  const presetHere = Number.isInteger(preset?.number)
    ? { number: preset.number, words: `${slotLabel(preset.number, device?.capabilities?.presets?.addressing)} ${presetLabel(preset)}` }
    : undefined

  // The picker: eager while it is open; quiet — or, over the relay, stopped — when it closes.
  const pickerOpen = presetMenu || sheet === 'presets'
  useEffect(() => {
    if (pickerOpen) readNames(true)
    else if (remote) nameScan.current?.stop()
    else nameScan.current?.setEager(false)
  }, [pickerOpen, remote, readNames])

  // The block the sheet is showing. Resolved once: a selection can outlive the
  // chain it pointed into (a preset change lands before the refresh does), and
  // an id with no block behind it must not open an empty sheet.
  /* And not while the blocks are another preset's: a knob on the last song's
     amp would be turned on this song's, found by its number. It comes back
     when this preset's chain lands, read for this preset. */
  const chainNow = useChain({ editing: true })
  const openBlock = selectedBlock && !chainNow.elsewhere ? blocks.find((b) => b.effectId === selectedBlock) : null



  /*
   * The picker, written once and shown in one of two places: a popover under
   * the bar on a desktop, a sheet on a phone. Changing preset is the bar's
   * job; keeping, backing up and restoring them is a different job with its
   * own surface, which the last line hands over to.
   */
  const presetPicker = (
    <>
      <PresetList
        slots={allSlots}
        slowNames={namesCostADump()}
        device={stageNow()}
        unit={slugOfUnit(device)}
        current={preset?.number}
        deviceSlots={device?.capabilities?.presets?.count}
        addressing={device?.capabilities?.presets?.addressing}
        scanning={scanning}
        progress={scanProgress}
        onStop={stopNames}
        onScan={scanPresets}
        onReread={rereadNames}
        onSelect={(n) => {
          jumpTo(n)
          setPresetMenu(false)
        }}
      />
      {/*
        The way to the save sheet when nothing has been edited.

        Save is gone from the bar unless there is something to save, which is
        what was asked for and is right — a button that does nothing is worse
        than no button. But it was also the only door to that sheet, and the
        sheet is how you put a preset in a DIFFERENT slot: load 45, change
        nothing, keep it as 46. Losing that quietly would have been a feature
        removed under cover of a tidy-up.
      */}
      {/* Not on a VP4, which the app cannot save on (shared/vp4-safety.mjs VP4_NO_SAVE). */}
      {onRealVp4 ? null : (
        <button
          className="chip preset-menu-more"
          onClick={() => {
            setPresetMenu(false)
            setSheet('save')
          }}
        >
          Save to a slot…
        </button>
      )}
      <button
        className="chip preset-menu-more"
        onClick={() => {
          setPresetMenu(false)
          setSheet('presets')
        }}
      >
        Saved presets and backups…
      </button>
    </>
  )

  /*
   * THE UNLOCK, IN THE PHONE PAYWALL'S OWN WORDS — drawn in two places, so
   * written once: the Unlock page in Settings, and the screen a phone that
   * has not paid sees in place of connecting (mustPay, above).
   *
   * Every sentence here is copied from mobile/src/screens/Paywall.js, and
   * test/both-ends.mjs holds them to it — but for the lines above Buy about
   * what this account has, which say why they are there.
   */
  const unlockBody = (
    <>
      <p className="device-meta">One payment, once</p>
      <h3 className="unlock-head">Phone Remote</h3>
      <p className="hint">
        {`One-time payment, with every future update, on the ${
          DEMO_UNITS.slice(0, -1).map((u) => u.name).join(', ') + ' and ' + DEMO_UNITS[DEMO_UNITS.length - 1].name
        }. It unlocks on every phone or tablet you sign in on.`}
      </p>
      <p className="unlock-features">
        Presets, scenes, amp &amp; effect blocks, the tuner, tap tempo, setlists and more.
      </p>
      {/*
        What a VP4 gets of that, under the list it is an exception to, one tap
        away: the phone paywall's line, from shared/vp4-safety.mjs, behind the
        phone's own words for it ("Way too much text, should not have to
        scroll", 7 November 2026).
      */}
      <details className="unlock-vp4">
        <summary>On a VP4? See what works</summary>
        <p className="hint">{VP4_SO_FAR}</p>
      </details>
      {/* And where Bluetooth is: the phone apps, never a browser (shared/stores.mjs). */}
      <BluetoothInApps />
      {/*
        THE LINES HERE THAT ARE NOT THE PHONE'S: only this end can be looking
        at an account that a phone's purchase has not reached yet, because
        that phone has not signed in. The page keeps asking while it is up
        (see ASK AGAIN), so "unlocks by itself" is what it does — for the
        email named, which is why a phone on another one is told apart. And
        Buy held back on a question that could not be put says so, rather
        than that this account has paid.
      */}
      {ownedSure ? (
        <p className="hint">This account has the full version already. There is nothing more to pay.</p>
      ) : owned ? (
        <p className="hint">Couldn&rsquo;t check your purchase just now, so Buy is off for a moment. This page asks again by itself.</p>
      ) : signedInHere ? (
        <p className="hint unlock-phone">
          Bought it on your phone or tablet? Don&rsquo;t pay again. Open the app there and sign in with{' '}
          <strong>{link.account.email}</strong> — this page unlocks by itself as soon as you do. If the app there is
          signed in with a different email, sign in here with that one instead.
        </p>
      ) : null}
      {/*
        THE FREE TRIAL, beside Unlock (7 November 2026): the button, and under
        it how long, what stops after, and the price after, before anybody
        taps it. While one runs, its days; once over, that it is over.
      */}
      {onTrial ? <p className="hint">{trialRunning(trialEndsAt)}</p> : null}
      {!onTrial && !paid.unlocked && paid.trial ? <p className="hint">{TRIAL_OVER}</p> : null}
      {trialHere ? (
        <>
          <button type="button" className="primary unlock-trial" disabled={buying || busy} onClick={startTrialHere}>
            {TRIAL_BUTTON}
          </button>
          <p className="hint">{trialTerms(webPriceText)}</p>
        </>
      ) : null}
      {trialSaid ? <p className="hint tone-bad">{trialSaid}</p> : null}
      {buySaid ? <p className="hint tone-bad">{buySaid}</p> : null}
      <button type="button" className="primary unlock-buy" disabled={buying || !accountId || owned} onClick={buyHere}>
        {webPriceText ? `Unlock Full Version — ${webPriceText}` : 'Unlock Full Version'}
      </button>
      {/*
        "On the paywall unlock screen, also add the button that says I'm
        already unlocked, sign in." For somebody who paid on another device,
        or was given access, and is looking at this page on an account that
        does not have it — or on no account at all. His words, and the same
        button on the phone's paywall.
      */}
      <button
        type="button"
        className="chip unlock-signin"
        onClick={() => {
          setSheet(null)
          linkAction('switch')
        }}
        disabled={busy}
      >
        {ALREADY_UNLOCKED}
      </button>
    </>
  )

  return (
    <div className="shell" data-sideways={sideUp ? 'yes' : undefined}>
      {/*
        NOTHING RENDERS ABOVE THE BAR, which is what lets the bar be pinned.

        "Can you pin the header to the top of the screen — right now when you
        scroll a little bit it comes down slightly and moves with the scroll."
        It was sticky already; what moved it was the page reserving a strip
        above it for whatever might be up there. The update notices were up
        there, and on a notched phone that strip also had to clear the clock —
        so the bar sat some seventy pixels down at rest and travelled up to
        nothing every time the screen was touched.

        The notices are below it now. They are still the first thing on the
        page and still say that a stale tab is lying to you; they say it under
        a bar that does not move, and the bar's own inset covers the notch.
      */}
      {/*
        Saving rides in the bar, and only while there is something to save
        (SaveBar), on every screen, Play's included, as on the phone's bar.
        What marks a preset unsaved here is a change of one of the kinds in
        UNSAVES_PRESET; a block switched on Play is not one (Gig's toggle
        writes the bypass and reports nothing), though on the phone it is. It opens the Save sheet rather than writing, so a slot
        overwrite is still two taps from a mis-tap mid-song. Never on a VP4,
        which cannot save here.
      */}
      <TopBar
        status={status}
        /* In the demo: UNLOCK and the price for somebody who has not paid,
           Exit demo for somebody who has. As on the phone. */
        onUnlock={isDemo() && paid.checked && !paid.unlocked ? openUnlock : null}
        unlockPrice={webPriceText}
        /* "7 Day Free Trial" over Unlock, where the trial is offered (shared/trial-words.mjs). */
        unlockTrial={trialHere ? DEMO_TRIAL_PILL : null}
        onExitDemo={isDemo() && paid.unlocked ? () => linkAction('leave-demo') : null}
        device={device}
        faultReason={faultReason}
        preset={preset}
        presetsOpen={presetMenu}
        /* Not on Play: the preset tile under the bar is the same button. */
        showPreset={view !== 'play'}
        onOpenPresets={() => setPresetMenu((v) => !v)}
        onOpenSettings={() => setSheet('settings')}
        /* The pill goes where `unitGoes` says, and a screen reader is told the same (TopBar's goes). */
        onOpenUnit={() => {
          if (unitGoes === 'which') {
            setSheet('units')
            return
          }
          setSheet('settings')
          setSetupPage(unitGoes === 'demo' ? 'demo' : 'link')
        }}
        unitGoes={unitGoes}
        onOpenVolume={status === 'live' && outputEid !== null ? () => setSheet('volume') : null}
        menu={
          presetMenu && !narrow ? (
            <div className="preset-menu" ref={presetMenuRef}>
              {presetPicker}
            </div>
          ) : null
        }
        link={shownLink}
        onLinkAction={linkAction}
        saveUp={saveUp}
        sideways={sideUp}
        headSlot={setHeadSlot}
      >
        {status === 'live' && !onRealVp4 ? (
          <SaveBar
            savedAt={savedAt}
            preset={preset}
            dirty={dirty}
            busy={busy}
            saving={saving}
            compact
            hint={askedUnsaved ? (narrow ? 'dot' : 'words') : false}
            queued={queuedSave}
            onOpenSave={() => setSheet('save')}
          />
        ) : null}
      </TopBar>

      {queuedSave && saveLate ? (
        <SaveLate onCancel={cancelQueuedSave} words={saveLate === 'working' ? SAVE_WORKING_WORDS : undefined} />
      ) : null}
      {/* A restore from here still waiting on the computer, with the Presets
          sheet shut: the panel's own notice and Cancel went with it, and the
          sound can still change when the computer gets to it. */}
      {queuedRestore && sheet !== 'presets' ? (
        <SaveLate
          onCancel={cancelQueuedRestore}
          words={
            queuedRestore.late
              ? RESTORE_LATE_WORDS
              : queuedRestore.mode === 'play'
                ? 'Loading the snapshot…'
                : 'Putting the snapshot back…'
          }
        />
      ) : null}

      {/* First on the page, under the bar: a stale tab makes every other thing
          on this screen a possible lie about what the code does. */}
      <UpdateNotice />

      {/*
        The Mac app's update, when one is downloaded and waiting. Renders
        nothing anywhere else — a phone has no updater to talk to.
      */}
      <UpdateReadyNotice />

      {/*
        Said once. The sentence took a full line at the top of every screen for
        as long as the demo ran, and the word DEMO is already in the bar with
        the same sentence behind it. Got it puts it away for good.
      */}
      {isDemo() && status === 'live' && !demoNoteSeen ? (
        <p className="demo-banner">
          <span>{demoSentence(demoUnit())}</span>
          <button className="chip" onClick={dismissDemoNote}>
            Got it
          </button>
        </p>
      ) : null}

      {/*
        A phone that is not connected is not broken; it has one thing to do.
        The connect screen says what and offers the button. It is also the
        screen while the Mac stops answering mid-set — after a ten-second
        grace, so a phone in a pocket losing a socket for a moment keeps the
        Play screen and gets it back without anyone noticing.
      */}
      {mustPay ? (
        /*
         * The phone's imposed paywall, on the phone's terms: the unlock, then
         * its three ways out in its own words — a different account, the
         * demo, or back to the start signed out.
         */
        <section className="connect connect-unlock">
          {/* Its sign-in button is inside unlockBody now, in his words — it
              used to be here as "Sign in with an email and password". */}
          {unlockBody}
          <button
            type="button"
            className="connect-demo"
            onClick={() => {
              setDemo(true)
              window.location.reload()
            }}
            disabled={busy}
          >
            Keep using the demo
          </button>
          <button type="button" className="signin-link" onClick={() => linkAction('signout')} disabled={busy}>
            Back
          </button>
        </section>
      ) : showConnect ? (
        <ConnectScreen
          key={tick}
          link={link}
          busy={busy}
          onConnect={() => linkAction('connect')}
          onRetry={() => linkAction('retry')}
          onSwitchAccount={() => linkAction('switch')}
          onCreateAccount={() => {
            setSignInStart('up')
            linkAction('switch')
          }}
          owned={owned}
          onTroubleshoot={openConnectFix}
          /* The form on the screen itself, as in his mockup — the same two
             calls the sign-in sheet makes from here. */
          onSignIn={signInSubmit}
          onCreate={async (details) => {
            const out = await createAccount(details)
            if (out.needsConfirmation) return out
            record('remote', `Account made for ${details.email}`)
            await signInSubmit(details)
            return out
          }}
          onUnpair={() => linkAction('signout')}
          onDemo={() => {
            setDemo(true)
            window.location.reload()
          }}
        />
      ) : status === 'fault' && fault ? (
        <div className="notice" data-kind="fault">
          <h2>{elsewhere ? elsewhere.title : missingHere?.title || fault.title}</h2>
          {missingHere ? <p>{missingHere.words}</p> : null}
          {missingHere ? (
            <CardButtons
              buttons={[
                ...(missingHere.keep ? [{ label: missingHere.keep, onClick: () => keepThisOne() }] : []),
                ...missingHere.buttons.map((b) => ({ key: b.name, label: b.label, onClick: () => chooseHost(b.name) })),
                { label: missingHere.list, onClick: () => setSheet('units') }
              ]}
            />
          ) : null}
          {/* No cable advice when the unit is on another computer: the cable is fine. */}
          {unitAway && !elsewhere ? null : <p>{elsewhere ? elsewhere.words : fault.body}</p>}
          {/* Switching… on the one pressed while its pick is proved, as on the phone's card and the Which unit sheet. */}
          {elsewhere ? <CardButtons buttons={elsewhere.buttons.map((b) => ({ key: b.name, label: b.label, onClick: () => chooseHost(b.name) }))} /> : null}
          {faultWhy && !unitAway ? <p className="hint">What came back: {faultWhy}</p> : null}
          {/* Which account this is, and whether a computer on this wifi is on
              another one — see AccountCheck. */}
          <AccountCheck link={link} />
          <p>
            {/*
              The label moves, because this button takes several seconds and
              said nothing while it worked: a rejoin, then the five reads it
              takes to be sure a unit really is missing. "Hitting try again did
              nothing" was partly that it did not work and partly that there
              was no way to tell.
            */}
            <button className="chip" onClick={reconnect} disabled={busy}>
              {busy ? 'Trying…' : 'Try again'}
            </button>{' '}
            <button
              className="chip"
              onClick={() => {
                setDemo(true)
                window.location.reload()
              }}
            >
              {/* "Demo" to somebody who owns it, as on the phone. */}
              {owned ? 'Demo' : 'Try the demo'}
            </button>{' '}
            {/* "Open the troubleshooting if it doesn't connect." */}
            <button className="chip" onClick={openConnectFix}>
              Troubleshooting
            </button>
          </p>
          {/*
            Said, because it is now true and nobody could tell. The screen goes
            on asking every few seconds and comes back by itself; without this
            line it looks like the same dead red notice it was when the only
            thing still asking was a thumb.
          */}
          {/* Not over the unit on another computer: it does not come back to this one by itself, and the way out is its button. */}
          {unitAway ? null : <p className="notice-note">Still checking every few seconds — this comes back on its own.</p>}
        </div>
      ) : null}

      {/*
        Errors are raised from every view, so the one place they're shown has to
        be outside all of them. This banner lived inside Design, which meant a
        failure anywhere else — a rejected sign-in, a refused write — set the
        message and rendered nothing. Silence read as "the button does nothing".
      */}

      {/*
        Two Macs on one account share one line, and a change made here would be
        made on every unit on it — so this is said before anybody tries, not
        after. The refusal in remoteRequest is the guarantee; this is the part
        that explains it while there is still time to do something about it.
      */}
      {link.clash ? (
        <div className="notice" data-kind="fault" role="alert">
          <h2>Two Macs are answering</h2>
          <p>{link.clash}</p>
          <p className="host-pick">
            {/*
              The choice itself, where the problem is explained rather than a
              screen away. Naming the Macs is the whole of the fix: they are
              told apart by the name each one calls itself, so the button says
              exactly what will be driven.

              Only offered when there is something to choose between. Two Macs
              with one name between them cannot be addressed separately, and a
              picker there would promise something it cannot do.
            */}
            {new Set(link.hosts).size === link.hosts.length
              ? link.hosts.map((name) => (
                  <button
                    key={name}
                    className={`chip ${link.chosenHost === name ? 'current' : ''}`}
                    onClick={() => chooseHost(name)}
                    disabled={busy}
                  >
                    Drive {name}
                  </button>
                ))
              : null}
            {/* The fix may also be at the other Mac — turning its phone remote
                off, or updating it — and neither drops this connection, so
                nothing here would ever notice on its own. */}
            <button className="chip" onClick={() => recheckHosts()} disabled={busy}>
              Check again
            </button>
          </p>
        </div>
      ) : null}

      {status === 'live' && error ? (
        /* Keyed on when it was raised, so the same failure happening again
           remounts the notice rather than looking like nothing happened. */
        <div className="notice" data-kind="fault" role="alert" key={errorAt}>
          {/* Not over a VP4's own sentence: "Sent, but the app couldn't confirm…" did not fail, and each of them says what happened (shared/vp4-safety.mjs). */}
          {onRealVp4 && aboutVp4(error) ? null : <h2>Didn&rsquo;t work</h2>}
          <p>{error}</p>
          {/*
            And what to do about it, when this app can tell.

            A message that says what went wrong and offers nothing to do next
            is where the troubleshooting guide came from. fixFor reads the
            message for a handful of plain signals and names one of four
            fixes; anything it cannot place gets no button, which is the
            honest answer — a wrong fix offered confidently costs more than no
            fix offered at all.
          */}
          <div className="history-actions">
            {fixFor(error) ? (
              <button
                className="chip"
                onClick={() => {
                  setFix(fixFor(error))
                  setError(null)
                  setSheet('settings')
                  setSetupPage('help')
                }}
              >
                {fixById(fixFor(error)).title}
              </button>
            ) : null}
            <button
              className="chip"
              onClick={() => {
                setError(null)
                setRetryAsk(null)
              }}
            >
              Dismiss
            </button>
          </div>
        </div>
      ) : null}

      {/*
        No tab row when there is one screen.

        A phone reaches Play and nothing else — Ask and Edit are bench work and
        were taken off it deliberately. What was left was a row containing the
        word "Play", underlined, which cannot be pressed to any effect and
        cannot be left. "An entire row with no buttons that can even be
        changed."

        It earned its keep while it also held the size control; that moved to
        the preset row, and this had nothing.

        The condition is named rather than written inline: test/structure.mjs
        reads this file as text and takes the first hit, so a second
        `views.length > 1` higher up — a comment included — hands it the wrong
        block. See CLAUDE.md.
      */}
      {tabsWorthShowing ? (
        <nav className="views" aria-label="Screens">
          {/* The ids are the app's own vocabulary and stay put. Only the
              words a player reads change: "Shape" described what the screen
              was to the person building it, not what you go there to do.

              There were three tabs. The middle one was the conversation, and
              it went with the AI. */}
          {[
            ['play', 'Play'],
            ['shape', 'Edit']
          ].filter(([id]) => views.includes(id)).map(([id, label]) => (
            <button
              key={id}
              className={`view-tab ${view === id ? 'current' : ''}`}
              /* changeView, not setView: a tab is the person going somewhere
                 themselves, and the report of what the last request did stops
                 being the thing on screen when they do. Through setView it
                 stayed pinned on Play until Got it. */
              onClick={() => changeView(id)}
              aria-current={view === id}
            >
              {label}
            </button>
          ))}
        </nav>
      ) : null}

      {/*
        BUY FOUND IT BOUGHT ALREADY, and took nothing. The page it was on
        unlocks and goes, so this is said out here, where it is still on
        screen once it has: somebody who pressed the price and watched it
        unlock otherwise reads it as a second charge.
      */}
      {paidSaid ? (
        <div className="notice" data-kind="did" role="status">
          <h2>{paidSaid}</h2>
          <div className="history-actions">
            <button className="chip" onClick={() => setPaidSaid(null)}>
              Got it
            </button>
          </div>
        </div>
      ) : null}

      {/*
        What the last request in words did, on the screen it moved you to.

        Outside the screens rather than inside one, because the whole problem
        is that the answer was tied to a screen: the conversation says "Done —
        3 changes" and then the app switches tabs, so the report and the person
        end up in different places. Not shown on Ask, where the conversation is
        already saying it — an answer repeated beside itself reads as two
        different answers.
      */}
      {justDid ? (
        <div className="notice" data-kind="did" role="status">
          <h2>
            {justDid.labels.length === 1
              ? 'Done — one change'
              : `Done — ${justDid.labels.length} changes`}
          </h2>
          {/* Named, not counted. "3 changes" and a jump to a screen full of
              blocks still leaves you looking for which three. */}
          <ul className="did-list">
            {justDid.labels.map((label, i) => (
              <li key={i}>{label}</li>
            ))}
          </ul>
          {/* Where those values landed: one scene, or the whole preset, and
              which other scenes share the channel. Without it "Done — 2
              changes" on Play could not be told from a preset-wide edit. */}
          {justDid.where ? <p className="did-where">{justDid.where}</p> : null}
          <div className="history-actions">
            <button className="chip" onClick={() => setJustDid(null)}>
              Got it
            </button>
          </div>
        </div>
      ) : null}

      {/*
        The three screens, one shown, swiped between on a phone. The wrapper
        takes nothing on touchstart — every control on every screen is inside
        it — and only claims a drag that has plainly gone sideways.
      */}
      <Screens view={view} enabled={status === 'live'} order={views} onChange={changeView}>
      {status === 'live' && view === 'play' ? (
        <>
        <Gig
          preset={preset}
          device={device}
          /* The stars and setlists are kept per unit; the slot list gives
             the setlist sheet its names. Both are what the picker gets. */
          deviceKey={currentDeviceSlug()}
          slots={allSlots}
          capabilities={device?.capabilities}
          size={size}
          fit={fit}
          icons={icons}
          sceneLayout={sceneLayout}
          sceneOrder={sceneOrder}
          /*
           * NOT CONNECTED over dimmed tiles: link.js's own word, true only for
           * a phone on the web app whose link has been down long enough to
           * mean it (shared/relay-rules.mjs LINK_DOWN_HOLD_MS) — never the
           * computer's own window or its wifi page, never the demo.
           */
          down={linkShowsDown}
          /* The startup card or the walkthrough is over the page, or the sign-in sheet is (the join link opens it the moment OK is pressed, and a sign-in from the demo reloads the page under it), or the demo's line or card is up, or the hold tip is due: the colours' one-time line waits for them all. */
          noteAbove={startupOver || signInOver || playNotesUp || holdTipDue}
          /*
           * THE DEMO'S CARD, the first thing on Play, as the phone's: "This is
           * the demo", what unlocking gives, and Unlock with its price. Drawn
           * by Gig (components/UnlockOffer), so Play is still the gig screen
           * alone, and inside it rather than in the strip between the bar and
           * the first screen, which is held to the bar, the states that mean
           * the app cannot work yet, and the assistant (test/structure.mjs).
           *
           * One note at a time: on the play test the demo's note and the hold
           * tip stood stacked over the scenes and took a third of the screen.
           * So this waits for the demo's line to be put away, and the hold
           * tip (holdTipDue) waits for this one.
           */
          demoCard={offerShown ? { price: webPriceText, trial: trialHere, onUnlock: openUnlock, onPutAway: putOfferAway } : null}
          trialNote={
            onTrial && !isDemo()
              ? { kind: 'line', text: trialLine(trialEndsAt), onGo: () => {
                  setSheet('settings')
                  setSetupPage('unlock')
                } }
              : isDemo() && nudgeDue && !nudgeAway && !offerShown && !playNotesUp && trialHere
                ? { kind: 'nudge', text: DEMO_TRIAL_NUDGE, go: DEMO_NUDGE_GO, onGo: openUnlock, onPutAway: putNudgeAway }
                : null
          }
          /* A phone, or a phone-sized screen (phoneScreen): the pedals shorter than the scenes, three-letter names and no LEVEL bar, as the phone app's Play. */
          phoneScreen={phoneScreen}
          /* On its side, in a phone's browser: two halves of squares, and the place in the bar for the preset's row. */
          sideways={sidewaysPlay}
          /* An Axe-Fx III's NAM block and the others the engine sends unnamed, on Play for whoever they are open to (shared/own-blocks.mjs). */
          ownOpen={ownBlocksOpenTo(link.account?.id)}
          headSlot={headSlot}
          /* The hold tip's card over the pedals (components/Coach): due, remembered on Try it or the hold itself, and put away on Skip or Got it. */
          holdTip={holdTipDue}
          onHoldTipSeen={rememberHoldNote}
          onHoldTipClosed={dismissHoldNote}
          /* The colours' line, pressed: Setup is a sheet, so open it AND land on the page. */
          onOpenColours={() => {
            setSheet('settings')
            setSetupPage('colours')
          }}
          onError={setError}
          /*
           * A PICK THAT NEVER ANSWERS, named on Play with the computer driven
           * in its place, and the two ways out: keep the one driven, or the
           * list. In the phone's words (shared/relay-rules.mjs missingPickCard).
           */
          card={
            link.role === 'remote' && missingCard
              ? {
                  words: missingCard.words,
                  buttons: [
                    ...(missingCard.keep ? [{ label: missingCard.keep, onClick: () => keepThisOne() }] : []),
                    ...missingCard.buttons.map((b) => ({ key: b.name, label: b.label, onClick: () => chooseHost(b.name) })),
                    { label: missingCard.list, onClick: () => setSheet('units') }
                  ]
                }
              : null
          }
          /* A VP4's words about a preset picked from the list, for the band over the tiles (vp4Said). */
          said={vp4Said}
          /* A typed tempo, or a burst of taps once it settles and if the
             unit took it on this same preset: logged, and the preset left
             unsaved — not a re-read of the whole rig, which was a chain dump
             straight after the tempo write. */
          onChanged={(summary) => record('tempo', summary)}
          onPresetLoaded={() => {
            /* Next and Previous land on the slot as it is stored: the unit
               throws its edit buffer away on a preset change, so a tempo
               tapped on the last song is not unsaved on this one. As jumpTo
               does. `fresh`, because dirtyRef still says true this tick. */
            setDirty(false)
            setSavedAt(null)
            presetLanded({ fresh: true })
          }}
          onPickPreset={() => setPresetMenu(true)}
          /*
           * On a phone this opens the chain in a sheet, because the Edit
           * screen is not reachable there on purpose. On a screen wide enough
           * to have that screen it simply goes there, rather than opening a
           * second copy of the same editor in the rail beside it.
           */
          onChain={
            chainShows
              ? () => (views.includes('shape') ? changeView('shape') : setSheet('chain'))
              : null
          }
        />
        </>
      ) : null}

      {status === 'live' && view === 'shape' ? (
        <>
          {/*
            Everything that changes the sound, on one screen, with the chain as
            the object you work through.

            This is Home and Controls merged. Home drew the chain and then a
            preset name, a scene list and a device strip that said what the bar
            above already said; Controls drew a second chain, a third scene
            list, a second tempo and a second tuner, behind twelve folds. The
            chain is rendered once now, and tapping a block opens it.
          */}
          <Chain
            blocks={blocks}
            selected={selectedBlock}
            onSelect={(id) => openBlockFrom(id)}
            onToggle={toggleBlock}
          />

          <div className="shape-row">
            {/*
              Which scene an edit lands in.

              Every knob turned and every block switched on this screen writes
              into the scene that is live — and nothing on this screen said
              which one that was. A chip reading "Scenes" is a door; a chip
              reading "Scene 2 · Lead" is the answer to the question you have
              while you are turning the knob.
            */}
            <button
              className={`chip ${hasScenes ? 'scene-now' : ''}`}
              onClick={() => setSheet('scenes')}
              disabled={!hasScenes}
              /* The whole name, for one longer than two lines of chip. */
              title={hasScenes ? sceneNames[scene] || undefined : undefined}
            >
              {hasScenes ? (
                <>
                  <span className="scene-now-tag mono">Scene {scene + 1}</span>
                  <span className="scene-now-name">{sceneNames[scene] || `Scene ${scene + 1}`}</span>
                </>
              ) : (
                'Scenes'
              )}
            </button>
            {/*
              Tap tempo, beside the scene.

              "There's no tempo control on the Edit screen." It went when Home
              and Controls merged, as "a second tempo" — but Edit is where the
              delay time is set, and that is exactly when you want to tap one
              in. Play's own button, not a second one: see TapTempo. A tempo
              set here leaves the preset unsaved, typed or tapped.
            */}
            <TapTempo where="row" onError={setError} onChanged={(summary) => record('tempo', summary)} />
            <button className="chip" onClick={() => setSheet('presets')}>
              Presets and backups
            </button>
            {/*
              Not on a VP4, which the phone has no Revert for either. Revert is
              "load the preset again", and a VP4 cannot say which preset it is
              on: with the place unknown it did nothing and said nothing, and
              with it known it sent a Program Change for the preset this app
              last picked, which is another preset if the player has moved at
              the footswitch since. The preset list loads one again, with its
              warning (VP4_RELOAD).
            */}
            {dirty && !onRealVp4 ? (
              <button className="chip armed" onClick={revert} disabled={busy}>
                Revert
              </button>
            ) : null}
          </div>

          {/*
            Search opens the block that holds the control and lands on it. It
            used to feed a separate staged editor, which is why the same knob
            existed twice with two different write contracts.

            Not on a VP4, whose knobs the app cannot read: the box offered
            "gain, mix, presence…" and answered "No control called “gain” in
            this preset" over a preset with a Drive in it. The knobs' words
            stand where it was, once — the phone's rule (mobile Edit.js) — and
            a block opened on a VP4 has its on/off and no read (BlockPanel).
          */}
          {vp4Edit ? (
            <p className="hint">{VP4_NO_KNOBS}</p>
          ) : (
            <ParamSearch
              blocks={blocks}
              onError={setError}
              onPick={(eid, paramId) => {
                openBlockFrom(eid)
                setEditorFocus({ eid, paramId, nonce: Date.now() })
              }}
            />
          )}

          {/* Not on a VP4: one sentence where the chain editor and the modifiers were, the phone's (shared/vp4-safety.mjs VP4_NO_EDITS). */}
          {vp4Edit ? (
            <p className="hint">{VP4_NO_EDITS}</p>
          ) : (
            <>
              <Section key="chain" title="Chain" note="Add, remove and move blocks" defaultOpen>
                <GridEditor
                  blocks={blocks}
                  capabilities={device?.capabilities}
                  /* An Axe-Fx III's NAM and the other blocks the engine has no name for, in the list and in the chain, for the accounts they are shown to (shared/own-blocks.mjs). */
                  deviceKey={currentDeviceSlug()}
                  ownOpen={ownBlocksOpenTo(link.account?.id)}
                  busy={busy}
                  /* His account: a move's settings are measured for his log (shared/chain-move.mjs), nobody else's drag slowed by it. */
                  admin={isAdmin(link.account?.id)}
                  onError={setError}
                  onChanged={(summary, how) => {
                    record('grid', summary, [], false, how?.stepped === true)
                    read()
                  }}
                  /* A re-read and nothing else: a move that sent nothing (the chain had changed on the unit, or it was on another preset) is no edit, and marks nothing unsaved. */
                  onReread={() => read()}
                />
              </Section>

              {/* Not where the computer says the unit cannot bind one (modifiersBind): an AM4's door only ever said it can't. */}
              {modifiersBind ? (
                <Section key="modifiers" title="Modifiers" note="Let a pedal or the volume knob move a control">
                  <Modifiers
                    blocks={blocks}
                    busy={busy}
                    onError={setError}
                    onChanged={(summary) => record('modifier', `Modifier bound: ${summary}`)}
                  />
                </Section>
              ) : null}
            </>
          )}

          {/*
            "See what the footswitches do." Read-only, and read only while
            this fold is open — see Footswitches for how, and
            shared/footswitches.mjs for why it is that careful.
          */}
          {switchesReadable ? (
            <Section key="footswitches" title="Footswitches" note="What each switch does. Best opened between songs: reading them keeps the unit busy">
              <Footswitches />
            </Section>
          ) : null}

        </>
      ) : null}

      </Screens>

      {/* ---------------------------------------------------------------
          Sheets. Things you open, act on and dismiss — not places you go.
          --------------------------------------------------------------- */}


      {/*
        The chain, and everything that changes it, on a phone.

        "On the PWA we need to be able to see what chain was written or what
        chain is currently on a setting."

        The Edit screen where this lives is deliberately unreachable on a phone
        — see BENCH in components/Screens.jsx, and the same rule the phone apps
        in mobile/ have always had: a generate button within reach of a stage
        tap is a hazard. That rule is about what a SWIPE lands on in the dark,
        not about what the app is capable of showing. Nothing here is one
        gesture from the stage screen; it is behind the gear, which is where
        somebody goes when they have stopped playing and want to look at
        something.

        The same contents as the Edit screen, in a sheet, so there is one chain
        editor in this app rather than a second one written for a small screen.
      */}
      {/*
        WHICH UNIT, off the name in the corner — the live twin of the demo's
        five. "Can we make it a quick switch by making it so if they are live
        they can click the unit name in the top left to pull up the switch like
        it does on the demo version?" The same buttons as Phone & computer →
        Which unit; picking one reads the new unit and closes.
      */}
      <Sheet open={sheet === 'units'} onClose={() => setSheet(null)} title="Which unit" note="Tap one to switch">
        <div className="unit-cards">
          {unitCards(link.hosts, link.units, link.chosenHost, link.unitsAsking, whichUnitFacts).map((card) => (
            <UnitCard
              key={card.key}
              card={card}
              busy={switchingTo === card.name}
              disabled={switchingTo !== null}
              onClick={async () => {
                setBusy(true)
                setSwitchingTo(card.name)
                try {
                  await chooseHost(card.name)
                } finally {
                  setBusy(false)
                  setSwitchingTo(null)
                }
                setSheet(null)
              }}
            />
          ))}
          {missingRow ? <MissingRow row={missingRow} onForget={() => forgetMissing()} /> : null}
        </div>
        {/* How one you don't use comes off this list: at that computer (shared/relay-rules.mjs notUsingOne), a link that opens to the words. Only with two or more listed, as on the page. */}
        {link.hosts.length > 1 ? <NotUsingOne /> : null}
      </Sheet>

      <Sheet
        open={sheet === 'chain'}
        onClose={() => setSheet(null)}
        title="Chain"
        alert={sheetAlert}
        note={
          hasScenes
            ? `Scene ${scene + 1}${sceneNames[scene] ? ` · ${sceneNames[scene]}` : ''}`
            : preset?.name || null
        }
      >
        {sheet === 'chain' ? (
          <>
            {/* What is in the preset, in signal order. Tapping one opens its
                knobs and closing them comes back here. */}
            <Chain
              blocks={blocks}
              selected={selectedBlock}
              onSelect={(id) => openBlockFrom(id, 'chain')}
              onToggle={toggleBlock}
            />

            {/* Not on a VP4: its knobs' words instead, once, as on the Edit screen above. */}
            {vp4Edit ? (
              <p className="hint">{VP4_NO_KNOBS}</p>
            ) : (
              <ParamSearch
                blocks={blocks}
                onError={setError}
                onPick={(eid, paramId) => {
                  openBlockFrom(eid, 'chain')
                  setEditorFocus({ eid, paramId, nonce: Date.now() })
                }}
              />
            )}

            {/* Folded until asked for, unless there is nothing to show yet: open,
                it drew the chain a second and third time above the knobs
                somebody opened Edit for. */}
            {/* Not on a VP4, the same as the Edit screen above (VP4_NO_EDITS). */}
            {vp4Edit ? (
              <p className="hint">{VP4_NO_EDITS}</p>
            ) : (
              <>
                <Section
                  key="chain-blocks"
                  title="Add, remove and move blocks"
                  defaultOpen={!blocks.some((b) => b.slug && b.slug !== 'input' && b.slug !== 'output')}
                >
                  <GridEditor
                    blocks={blocks}
                    capabilities={device?.capabilities}
                    /* The same as the Edit screen's above. */
                    deviceKey={currentDeviceSlug()}
                    ownOpen={ownBlocksOpenTo(link.account?.id)}
                    busy={busy}
                    admin={isAdmin(link.account?.id)}
                    onError={setError}
                    onChanged={(summary, how) => {
                      record('grid', summary, [], false, how?.stepped === true)
                      read()
                    }}
                    /* A re-read and nothing else: a move that sent nothing (the chain had changed on the unit, or it was on another preset) is no edit, and marks nothing unsaved. */
                    onReread={() => read()}
                  />
                </Section>

                {/* The same as the Edit screen above (modifiersBind). */}
                {modifiersBind ? (
                  <Section key="chain-modifiers" title="Modifiers" note="Let a pedal or the volume knob move a control">
                    <Modifiers
                      blocks={blocks}
                      busy={busy}
                      onError={setError}
                      onChanged={(summary) => record('modifier', `Modifier bound: ${summary}`)}
                    />
                  </Section>
                ) : null}
              </>
            )}

            {/*
              RENAME THE PRESET AND ITS SCENES, beside the preset rather than
              in Settings: "I think we should move rename presets and scenes
              out of settings onto the edit screen." The phone's Edit has the
              same button, in the same place under Modifiers.
            */}
            <div className="history-actions chain-rename">
              {vp4Edit ? null : (
                <button
                  type="button"
                  className="chip"
                  disabled={busy || status !== 'live'}
                  onClick={() => {
                    setSheetBack('chain')
                    setSheet('scenes')
                  }}
                >
                  Rename preset and scenes
                </button>
              )}
              {/* "Add the amps and pedals names as a link in the edit area." */}
              <button
                type="button"
                className="chip"
                onClick={() => {
                  setSheetBack('chain')
                  setSheet('gear')
                }}
              >
                Amp &amp; pedal names
              </button>
            </div>
          </>
        ) : null}
      </Sheet>

      <Sheet
        open={sheet === 'block' && !!openBlock}
        onClose={() => {
          setSheet(sheetBack)
          setSheetBack(null)
        }}
        title={isNewBlock(openBlock) ? NEW_BLOCK_NAME : openBlock?.name || 'Block'}
        alert={sheetAlert}
        /* Where these knobs land. A block's settings are per-scene, so an
           editor that doesn't name the scene is an editor you have to
           remember the context for. */
        note={
          [
            openBlock?.bypassed ? 'Bypassed' : null,
            hasScenes ? `Scene ${scene + 1}${sceneNames[scene] ? ` · ${sceneNames[scene]}` : ''}` : null
          ]
            .filter(Boolean)
            .join(' · ') || null
        }
      >
        {/* "If you click the looper pedal, it pops up the looper controls."
            Above its knobs, which still set the loop's level and mix. */}
        {openBlock?.slug === 'looper' ? <Looper block={openBlock} presetNumber={preset?.number} /> : null}

        <BlockPanel
          block={openBlock}
          channels={device?.capabilities?.channelNames}
          busy={busy}
          focus={editorFocus}
          onError={setError}
          onChanged={(summary, change, { chain = true } = {}) => {
            record('edit', summary)
            edits.current = noteEdit(edits.current, change)
            /*
             * A knob turned after a generation was written is a correction of
             * it: the model chose one value and the player wanted another.
             * That is the strongest signal this app can collect, and until now
             * it fixed one tone and was forgotten.
             *
             * Only while a generation is on the unit. A knob turned on a
             * preset someone built themselves corrects nobody, and counting it
             * would teach the model about their rig rather than about its own
             * misses.
             */
            setDirty(true)
            // A knob is not a change to the chain: the panel has already read
            // the new value back, and a full re-read of the unit per knob is
            // what made the sheet jump every time one was turned.
            if (chain) read()
          }}
        />

        {/*
          Which impulse responses this cab is actually loaded with.
          It had its own section, which is one panel for one read-only fact
          about one block. Here it is where you would look for it — inside the
          cab — and only when the cab is what you opened.
        */}
        {openBlock?.slug === 'cab' && device?.capabilities?.cabIrs !== false ? (
          <CabPicker
            blocks={blocks}
            busy={busy}
            onError={setError}
            onChanged={(summary) => record('cab', summary)}
          />
        ) : null}
      </Sheet>

      <Sheet
        open={presetMenu && narrow}
        onClose={() => setPresetMenu(false)}
        title="Choose a preset"
        note={loadedNote(preset)}
      >
        {presetPicker}
      </Sheet>

      {/*
        Saving is a sheet now, not a button that writes.

        The bar's Save opens this; the write happens on the button inside,
        which names the slot and sits under the list of what is in it. Two taps
        for the common case, and an overwrite you can see before you commit it.
      */}
      {/*
        The same conversation, over whatever you were looking at.

        Only mounted while open: the Assistant holds a live turn list and a
        running generation, and a second copy of it existing quietly behind
        Create would be a second place for those to diverge.
      */}
      {/* The one sign-in, as a sheet: it pops up, you do the thing, it goes. */}
      {/*
        Not a sheet over the app: a page instead of it. There is nothing
        useful behind this until the unit is plugged in, and showing the app
        greyed out behind a dialog shows somebody a thing they cannot use yet.
      */}
      {/*
        WHICH WALKTHROUGH, by which end this is. The computer's — "YOU ARE
        HERE · This computer", "Plug your unit into this computer" — was shown
        to every browser, and most of them are phones. A phone now gets the
        phone app's own, and nobody gets either until the page knows which end
        it is, so the wrong one never flashes up first.
      */}
      {/*
        THE COMPUTER GETS THE PHONE'S WELCOME TOO. "Make sure that the desktop
        apps have been updated with all of the new features and icons and
        screens that we created for the phones, but it needs to be desktop
        related." The same welcome and the same three pieces, and at the
        choice three ways in — use it here, the demo, or the phone remote's
        unlock. "Use it here" hands over to the computer's own steps below.
      */}
      <PhoneWalkthrough
        open={walkthrough && (phoneEnd || (computerEnd && !computerSetup))}
        replay={walkReplay}
        computer={computerEnd}
        onClose={() => {
          setWalkthrough(false)
          setWalkReplay(false)
        }}
        /* A phone with nobody signed in is already looking at the sign-in
           form once the walkthrough goes — his mockup of the first screen
           puts it there — so a sheet over it would be the same form twice. */
        onAccount={() =>
          computerEnd
            ? linkAction('mac-setup')
            : link.account || isDemo()
              ? linkAction('connect')
              : null
        }
        onUnlock={openUnlock}
        /* The free trial on its Connect my real rig card, where this page offers it. */
        trial={trialHere}
        /* So its phone-remote card says an owner has it, rather than selling it. */
        paid={ownedSure}
        onHere={() => setComputerSetup(true)}
      />
      <Onboarding
        open={walkthrough && computerEnd && computerSetup}
        start="unit"
        onClose={() => {
          setWalkthrough(false)
          setWalkReplay(false)
          setComputerSetup(false)
        }}
        device={device}
        status={status}
        faultReason={faultReason}
        link={link}
        onLookAgain={() => read()}
        onSignIn={() => linkAction('mac-setup')}
        /* Only a definite answer: "hasn't unlocked yet" is not said on a fault. */
        paid={answeredFor && !paid.unknown ? paid.unlocked : null}
        onUnlock={openUnlock}
      />
      {/* A look just applied in Settings → Colors: "Now: Sunlight · Undo" for a
          moment over Play, which Apply closes Settings onto, and out of sight
          under any sheet (components/Colours). */}
      <LookUndo hidden={sheet !== null} />

      <SignInSheet
        open={Boolean(signIn)}
        account={signIn === 'account'}
        startIn={signInStart}
        forUnlock={unlockAfterSignIn}
        onCreate={async (details) => {
          const out = await createAccount(details)
          if (out.needsConfirmation) return out
          record('remote', `Account made for ${details.email}`)
          /* Then the errand the sheet was opened for — connect this phone, or
             turn the computer's phone remote on — as the sign-in would have.
             Asked of signInErrand, as the sign-in asks: an account made on
             the computer's Account page signs its device server in too. */
          if (signInErrand({ asked: signIn, role: linkState().role, demo: isDemo() }) === 'account') {
            if (!isDemo()) setSignIn(false)
            await afterAccount(details)
          } else await signInSubmit(details)
          return out
        }}
        role={link.role}
        email={[link.account?.email, loadRemoteConfig()?.email].find((e) => e && !isPairAccount(e)) || ''}
        busy={busy}
        onClose={() => {
          setSignIn(false)
          /* Closed without signing in: nobody is waiting for the unlock page. */
          setUnlockAfterSignIn(false)
        }}
        onSubmit={signInSubmit}
      />

      <Sheet
        open={sheet === 'save'}
        onClose={() => setSheet(null)}
        title="Save"
        note={preset?.name?.trim() || null}
        footer={
          <SaveFooter
            preset={preset}
            slot={slot}
            /*
             * Closed after a press, as it always was — except a VP4's refusal,
             * which stays on the sheet in its words. Every other unit's failed
             * save closes it as before, its words on the banner.
             */
            onSave={async () => {
              if ((await save()) || !onRealVp4) setSheet(null)
            }}
            refused={onRealVp4 ? VP4_NO_SAVE : null}
            onCancel={cancelQueuedSave}
            busy={busy}
            saving={saving}
            remote={remote}
            queued={queuedSave}
            slots={allSlots}
            deviceSlots={device?.capabilities?.presets?.count}
            check={saveCheck}
          />
        }
      >
        <SaveSheet
          preset={preset}
          saveName={saveName}
          onName={setSaveName}
          slot={slot}
          onSlot={setSlot}
          onSave={async () => {
            /* As the footer's: only a VP4's refusal keeps the sheet open. */
            if ((await save()) || !onRealVp4) setSheet(null)
          }}
          /* Not on a VP4: see the Revert chip in the Edit row. */
          onRevert={onRealVp4 ? null : revert}
          safety={safety}
          onRestoreSafety={restoreSafety}
          busy={busy}
          saving={saving}
          dirty={dirty}
          remote={remote}
          queued={queuedSave}
          late={saveLate}
          check={saveCheck}
          error={saveError}
          onDismissError={() => setSaveError(null)}
          slots={allSlots}
          deviceSlots={device?.capabilities?.presets?.count}
          addressing={device?.capabilities?.presets?.addressing}
          scanning={scanning}
          progress={scanProgress}
          onScan={scanPresets}
          onStopScan={stopNames}
          device={stageNow()}
          unit={slugOfUnit(device)}
        />
      </Sheet>

      <Sheet
        open={sheet === 'presets'}
        onClose={() => setSheet(null)}
        title="Presets"
        note={device?.capabilities?.presets?.count ? `${device.capabilities.presets.count} slots` : null}
      >
        <PresetList
          slots={allSlots}
          slowNames={namesCostADump()}
          device={stageNow()}
          unit={slugOfUnit(device)}
          current={preset?.number}
          deviceSlots={device?.capabilities?.presets?.count}
          addressing={device?.capabilities?.presets?.addressing}
          scanning={scanning}
          progress={scanProgress}
          onStop={stopNames}
          onScan={scanPresets}
          onReread={rereadNames}
          onSelect={(n) => {
            jumpTo(n)
            setSheet(null)
          }}
        />

        {/* The folder, which survives a browser being reinstalled.

            There were three panels here: the account, the folder and browser
            storage. The other two held DESIGNS — tones the AI had made — and
            went with it. What is left is the one that was always about the
            unit: preset files you captured, in a folder you chose. */}
        <Section key="saved-presets" title="Saved presets" note="Captures, as files in a folder you choose">
          <LocalLibrary
            preset={preset}
            busy={busy}
            remote={remote}
            onError={setError}
            onChanged={(summary) => record('library', summary)}
          />
        </Section>

        <Section key="backups" title="Backups" note="This preset, and every slot at once">
          <Backup
            preset={preset}
            busy={busy}
            onError={setError}
            onChanged={(summary) => {
              record('backup', summary)
              read()
            }}
          />
          <Versions
            preset={preset}
            busy={busy}
            dirty={dirty}
            remote={remote}
            deviceSlots={device?.capabilities?.presets?.count}
            onError={setError}
            onRestore={restoreFromVersion}
            waiting={queuedRestore}
            onCancelWait={cancelQueuedRestore}
          />
          <DeviceBackup
            busy={busy}
            deviceSlots={device?.capabilities?.presets?.count}
            onError={setError}
            onChanged={(summary) => record('backup', summary)}
          />
        </Section>
      </Sheet>



      <Sheet
        open={sheet === 'scenes'}
        /*
         * Back to whatever opened it. The scene chip on the Edit screen wants
         * the Edit screen; Setup's rename page wants Setup — "when you go
         * deeper into the settings menu have swiping down or clicking the X
         * take you back to the settings menu instead of the home screen".
         */
        onClose={() => {
          setSheet(sheetBack)
          setSheetBack(null)
        }}
        title="Scenes"
        alert={sheetAlert}
      >
        {/* The preset's own name first: the pencil on the Play screen opens
            here, and a name is the one thing about a preset with no other
            place to be typed. */}
        {/*
          ON A VP4, THE FOUR SCENE BUTTONS AND NOTHING ELSE. The scene chip on
          Edit still opens this sheet there, and it offered Rename, Edit name,
          Copy a scene and the scene map under the sentence saying the app
          can't rename on a VP4. The map and the copy go through every scene
          reading on/offs a VP4 never reports: "Read scenes" sent five Scene
          Select messages from one click and drew every effect On, and the
          copy changed scene twice to copy nothing. A tap of a scene button is
          one message, as on Play. The phone's Edit offers none of them on a
          VP4 (RenameDoor); forgefx.js vp4SceneWalk refuses the walk anyway.
          The demo's VP4 too (vp4Edit), as on the phone: the sheet opens only
          from Edit.
        */}
        {vp4Edit ? null : <RenamePreset preset={preset} busy={busy} onRename={rename} />}
        <Scenes
          /* Not the outline drawn ahead of the chain read: a channel waits for it. */
          blocks={chainNow.outline ? [] : blocks}
          preset={preset}
          count={device?.capabilities?.sceneCount || 8}
          channelNames={device?.capabilities?.channelNames}
          hasScenes={hasScenes}
          canRename={!vp4Edit}
          presetHere={presetHere}
          busy={busy}
          onChanged={(summary, { reread = true } = {}) => {
            record('scene', summary)
            /* A scene or a channel switched here has read what it changed
               already, and a whole read() is a dump of the preset. */
            if (reread) read()
          }}
          onError={setError}
        />

        {vp4Edit ? (
          <p className="hint">{VP4_NO_RENAME}</p>
        ) : (
          <>
            {/* Start a scene from another one. See SceneCopy. */}
            {hasScenes && !chainNow.elsewhere ? (
              <SceneCopy
                count={device?.capabilities?.sceneCount || 8}
                names={sceneNames}
                busy={busy || status !== 'live'}
                onChanged={(summary) => record('scene', summary)}
                onError={setError}
              />
            ) : null}

            {/* A map read for the last song switched this song's blocks by number;
                it starts again, empty, for each preset. */}
            <SceneMatrix
              key={chainNow.number ?? 'none'}
              blocks={blocks}
              count={device?.capabilities?.sceneCount || 8}
              names={sceneNames}
              busy={busy || chainNow.elsewhere}
              onError={setError}
              onChanged={(summary) => {
                record('scene', summary)
                setDirty(true)
              }}
            />
          </>
        )}
      </Sheet>

      {/*
        The volume, on a sheet the speaker in the bar opens.

        "Put a sound button that looks like a speaker in the header, and when
        it's tapped you can slide the volume left or right or do the plus minus
        thing that's already set up, but it's not there on the main screen."

        The same control, unchanged — the slider, the two steps and the figure —
        just no longer holding a strip of the stage screen open all night for
        the two moments it is wanted.
      */}
      <Sheet
        open={sheet === 'volume'}
        onClose={() => setSheet(null)}
        title="Volume"
        note={preset?.name?.trim() || null}
      >
        {sheet === 'volume' && outputEid !== null ? (
          <Volume eid={outputEid} preset={preset} onError={setError} />
        ) : null}
        {/* "Make it so the metronome can be turned on and off in the volume section of the app." */}
        {sheet === 'volume' ? <MetronomeSwitch slug={slugOfUnit(device)} /> : null}
      </Sheet>

      {/*
        Tall, and mounted only while it is open. Four hundred rows is a real
        amount of DOM to keep alive behind a sheet nobody has open, and the
        search box inside starts empty every time it is opened, which is what
        somebody coming back to look up a second amp wants anyway.
      */}
      <Sheet
        open={sheet === 'gear'}
        /* Back to whatever opened it: Setup's row, or the chain sheet's link. */
        onClose={() => {
          setSheet(sheetBack || 'settings')
          setSheetBack(null)
        }}
        title="Amp and pedal names"
        note={shownName(device) || null}
        tall
      >
        {sheet === 'gear' ? <GearNames /> : null}
      </Sheet>

      <Sheet
        open={sheet === 'settings'}
        /*
          "When you go deeper into the settings menu have swiping down or
          clicking the X take you back to the settings menu instead of the
          home screen." A page's way out is the list; only the list's way out
          is the app. 'stay' tells the sheet it is still open — see Sheet's
          Back handling.
        */
        onClose={() => {
          if (setupPage) {
            setSetupPage(null)
            return 'stay'
          }
          setSheet(null)
          return undefined
        }}
        title="Settings"
        /*
          The height of the screen, as the phone's Settings is, and one height
          whatever is open. A sheet as tall as what it holds grew upwards when a
          section opened, so the heading left the thumb that opened it and a
          second tap there, the phone's way to shut it, landed on a row: Help
          tapped twice started the walkthrough, Play screen tapped twice
          switched to Light. At this height a section opens downwards.
        */
        tall
      >
        {/*
          Setup, as a list.

          "I wanna overhaul this whole settings set-up screen." It was four
          doors with five unrelated buttons over them — History, Demo mode,
          Read the unit again, Rename, a theme switch — and two panels that had
          fallen off the end. Nothing on it said what state anything was in
          until a door was opened.

          Now: the version line he likes at the top, then seven rows, each
          carrying the one fact you would have opened it for, each opening its
          own page. Rename stays on the Unit page beside Read the unit again —
          "move the rename presets and scenes button to the settings menu" —
          History moved in with the AI's work, the theme switch in with the
          Play screen, and the real amp names got a row of their own.
        */}
        {setupPage === null ? (
          <div className="setup-front">
            {/*
              SETTINGS, IN SECTIONS THAT FOLD — the phone's layout, at this end
              too.

              "Think of anything that can be made so that the user has an
              easier time quickly locating settings they wanna check out." The
              account sits on top as a card, and the rest is under headings
              that say what each group is for. Then, on the phone, "Make it so
              each section under the settings menu is collapsible and collapse
              by default" (29 October 2026), and here on 3 November 2026: "Is
              there anything else we need to do to match the apps? Settings
              menus?" So each heading is a fold, shut until clicked, with a
              green line saying what matters inside (components/SetupGroup),
              and the words are the phone's own (shared/settings-words.mjs).
            */}
            {/*
              WHICH ACCOUNT, AT THE TOP. "Can we also list the user account if
              they're signed in and if they're not signed in, have it say not
              signed in. Then clicking on it will take them to where they can
              sign in or otherwise show them their account info." The phone's
              card: who, then the full version or not and the version (the
              build code is on The small print), then what is behind it.
            */}
            <button
              type="button"
              className={`setup-account-card${signedInHere ? '' : ' out'}`}
              onClick={() => setSetupPage('account')}
              aria-label={`Account, ${accountWho}, ${accountWhat}`}
            >
              <span className="setup-account-text">
                <span className="setup-account-who">{accountWho}</span>
                <span className="setup-account-what">
                  {accountWhat} · v{VERSION}
                </span>
                {signedInHere ? <span className="setup-account-options">{ACCOUNT_LINE}</span> : null}
              </span>
              <span className="setup-row-chevron" aria-hidden="true">
                ›
              </span>
            </button>

            {/*
              AMP & PEDAL NAMES, ITS OWN BUTTON, RIGHT UNDER THE ACCOUNT, as
              on the phone: "Let's move the amp and pedal button out of the
              Help menu and make it its own button in the settings menu. Put
              it right below the profile menu." (Justin, 12 November 2026.)
              The row it always was, in a list of one, in no section.
            */}
            <div className="setup-rows setup-door">
              <SetupRow key="gear-names" title="Amp & pedal names" status="What each model on your unit really is" onClick={() => {
                  setSheetBack('settings')
                  setSheet('gear')
                }} />
            </div>

            {/*
              FEEDBACK, ITS OWN BUTTON ON THE FRONT, at both ends. "Can we make
              it easier to send logs? ... Just seems buried in a lot of menus
              right now." (Justin, 27 December 2026.) It was a row inside Help.
              Troubleshooting keeps its own Feedback row, word for word, because
              the fixed help sentence (shared/affiliation.mjs), the website's
              pages and the store text all name that path.
            */}
            <div className="setup-rows setup-door">
              <SetupRow key="feedback" title="Feedback" status={FEEDBACK_LINE} onClick={() => setSetupPage('feedback')} />
            </div>

            <SetupGroup title="My rig" hint={pairSaid}>
              <div className="setup-rows">
                {/* One row for the whole chain: this end, the computer, and the unit plugged into it. */}
                <SetupRow key="link" title={PAIR_TITLE} status={pairSaid} onClick={() => setSetupPage('link')} />
                {/* What each switch does, read off the unit, as on the phone:
                    the Edit sheet's Footswitches panel, on a page of its own.
                    Only where the switches can be read. */}
                {(status === 'live' || isDemo()) && switchesReadable ? (
                  <SetupRow key="footswitches" title="Footswitches" status={FOOTSWITCHES_LINE} onClick={() => setSetupPage('footswitches')} />
                ) : null}
                {/* "A metronome that plays out loud that can be toggled on and
                    off in settings." On the unit, this screen or both. */}
                <SetupRow
                  key="metronome"
                  title="Metronome"
                  status={metronomeNote(clickSetting, slugOfUnit(device), rigBpm, { ...clickHere, heard: clickHeard })}
                  onClick={() => setSetupPage('metronome')}
                />
                {/* A real VP4's Scene Select number and MIDI channel, as on the
                    phone: components/Vp4Setup, the words shared/vp4-safety.mjs's. */}
                {onRealVp4 ? (
                  <SetupRow
                    key="vp4"
                    title={MIDI_SETUP_TITLE}
                    status={vp4SetupStatus(vp4Setup(), device?.capabilities)}
                    onClick={() => setSetupPage('vp4')}
                  />
                ) : null}
                {/* An Axe-Fx III Mark II's 1,024 presets, as on the phone (lib/slots): only
                    while an Axe-Fx III is the unit, never the demo's. */}
                {!isDemo() && (couldBeMarkTwo(device?.capabilities, slugOfUnit(device)) || offersMarkTwo(device?.capabilities)) ? (
                  <SetupRow
                    key="marktwo"
                    title={MARK_TWO_ROW}
                    status={markTwoRowStatus(offersMarkTwo(device?.capabilities))}
                    onClick={() => setSetupPage('marktwo')}
                  />
                ) : null}
                {/* The one row the phone has not got, and only at the computer
                    end: somebody with a rig on the desk who wants the remote in
                    their pocket. A phone in a browser is already holding one. */}
                {phoneEnd ? null : (
                  <SetupRow
                    key="phone-app"
                    title="Get it on your phone or tablet"
                    status="The remote, for a stage"
                    onClick={() => setSetupPage('phone')}
                  />
                )}
              </div>
            </SetupGroup>

            <SetupGroup title="Help" hint={HELP_HINT}>
              <div className="setup-rows">
                <SetupRow key="help" title="Troubleshooting" status={TROUBLE_LINE} onClick={() => setSetupPage('help')} />
                <SetupRow
                  key="walkthrough"
                  title={REPLAY}
                  status={REPLAY_LINE}
                  onClick={() => {
                    setSheet(null)
                    setWalkReplay(true)
                    setComputerSetup(false)
                    setWalkthrough(true)
                  }}
                />
              </div>
            </SetupGroup>

            {/*
              THE ROWS THEMSELVES, as on the phone. "Can you make it so that
              when you click on that, it shows the sub menus instead of just
              another button that says the same word?" (Justin, 2 November
              2026, of About and Developer.) There was one row here, About,
              opening a page with these on it.

              The pedalboard computer's switch is in About too, where the
              Raspberry Pi guide says to tick it: it draws nothing unless the
              computer can do it, which is the Linux app only. While it is on
              it stays in sight under the heading with About shut, so a switch
              that is on is never folded out of sight.
            */}
            <SetupGroup title="About" hint={`v${VERSION}`} whileShut={<StartAtBoot onlyOn />}>
              <div className="setup-rows">
                {inDesktopApp() ? (
                  <SetupRow key="updates" title="Updates" status="This app, not your unit" onClick={() => setSetupPage('updates')} />
                ) : null}
                {/*
                  WHAT EACH UPDATE CHANGED, the website's page, as the phone's
                  All updates opens it: the list itself stays out of the web
                  app, so a new line is never a new computer release.
                */}
                <SetupRow
                  key="whats-new"
                  title="What’s new"
                  status="What each update changed"
                  onClick={() => window.open(WHATS_NEW_URL, '_blank', 'noopener')}
                />
                {/*
                  HELP WITH THIS APP, IN SIGHT. Fractal Audio's letter (18
                  October 2026) asks for support through the developer's own
                  channels. The website's address, never a local link: the
                  computer window is served from the computer's own copy of
                  the site, and the support page is website-only, so that copy
                  of it is never kept current (WEBSITE_ONLY in
                  scripts/computer-fingerprint.mjs).
                */}
                <SetupRow
                  key="help"
                  title="Help with this app"
                  status="Questions, problems, a person"
                  onClick={() => window.open(SUPPORT_URL, '_blank', 'noopener')}
                />
                {/* The version is on the account card, so the line says what is behind the row. */}
                <SetupRow key="about" title="The small print" status={SMALL_PRINT_LINE} onClick={() => setSetupPage('about')} />
              </div>
              <StartAtBoot />
            </SetupGroup>
            {/*
              "Also let Axiom use this pedal" (shared/axiom.mjs), in the
              computer app's window only, under Developer: "It should be under
              my developer section, correct? Not in the section where the
              other users see it?" (3 November 2026). With his account signed
              in to the window it sits in the Developer section below. Here,
              for every other case, under a Developer heading of its own that
              never folds: his account signed in to the computer but not the
              window, and, whoever is signed in, while the switch is on, so one
              that is on is never out of sight on the computer it is on.
            */}
            {!isAdmin(link.account?.id) ? (
              <AxiomSwitch admin={isAdmin(link.cloud?.user?.id)} heading={<p className="silk-label setup-group axiom-heading">Developer</p>} />
            ) : null}

            {/*
              Justin's own tools, on his account only (shared/admin.mjs), every
              one of them as before, in one section that folds like the
              phone's. The Axiom switch goes with them; while it is on it stays
              in sight under the heading with the section shut.
            */}
            {isAdmin(link.account?.id) ? (
              <SetupGroup title="Developer" hint={DEVELOPER_HINT_BROWSER} whileShut={<AxiomSwitch stay />}>
                <div className="setup-rows">
                  <SetupRow key="access" title="Give someone access" status="Look someone up, or unlock them" onClick={() => setSetupPage('access')} />
                  <SetupRow key="sales" title="Sales at a glance" status="Today, this week, all time" onClick={() => setSetupPage('sales')} />
                  <SetupRow key="trials" title="Free trials" status="Who is on one now, and how many started" onClick={() => setSetupPage('trials')} />
                  <SetupRow key="usage" title="How many people" status="Who used it today, this week, this month" onClick={() => setSetupPage('usage')} />
                  <SetupRow key="accounts" title="Everyone with an account" status="Who has signed up" onClick={() => setSetupPage('accounts')} />
                  <SetupRow key="messages" title="Messages from users" status="Bug reports and suggestions, with their logs" onClick={() => setSetupPage('messages')} />
                  <SetupRow key="live" title="What's live" status="Which version each piece is on" onClick={() => setSetupPage('live')} />
                  {/* Only in the Mac app's own window, with an AM4 on it: the check
                      talks to the unit directly, which nothing over the relay may. */}
                  {inDesktopApp() && slugOfUnit(device) === 'am4' ? (
                    <SetupRow key="am4check" title="AM4 check" status="Read one AM4 setting at a time" onClick={() => setSetupPage('am4check')} />
                  ) : null}
                </div>
                {/* "Also let Axiom use this pedal", his account signed in here (see above for every other case). */}
                <AxiomSwitch admin />
              </SetupGroup>
            ) : null}
            {/* Last: "Move the Play Screen section down to the bottom of the list." */}
            <SetupGroup title="Appearance" hint={PLAY_SCREEN_HINT}>
              <div className="setup-rows">
                <SetupRow key="appearance" title="Tiles & scenes" status="Tile size, effect pictures, scene layout" onClick={() => setSetupPage('appearance')} />
                {/* "Let's make the colors match better", and choose your own. */}
                <SetupRow key="colours" title="Colors" status={coloursStatus({ unitName: device?.short || device?.name || undefined, capabilities: device?.capabilities })} onClick={() => setSetupPage('colours')} />
              </div>
              {/* Light or dark right here, as on the phone: one click, not a
                  page. The phone's three buttons at phone width (styles.css). */}
              <div className="setup-inline-theme">
                <Theme />
              </div>
            </SetupGroup>
          </div>
        ) : null}

        {setupPage === 'appearance' ? (
          <div className="setup-page">
            <SetupHead back={upLabel('appearance')} onBack={() => setSetupPage(upFrom('appearance'))} onDone={leaveSettings} title={SETUP_PAGES.appearance} />
            <div className="setup-loose">
              {/*
                Not <Section>. That is a <details> that starts CLOSED, which is
                the drop-down this was asked out of — moving a fold from one
                page to another would have changed nothing. These are headings
                over controls that are simply there.
              */}
              <div className="setup-open">
                <p className="silk-label setup-open-title">Stage tiles</p>
                <div className="size-steps" role="group" aria-label="Stage tiles">
                  <button
                    className="size-step"
                    onClick={() => resize(-1)}
                    disabled={fit || size <= 0}
                    aria-label="Smaller buttons"
                  >
                    &minus;
                  </button>
                  <span className="size-name">{fit ? 'Fit to screen' : SIZES[size].name}</span>
                  <button
                    className="size-step"
                    onClick={() => resize(1)}
                    disabled={fit || size >= SIZES.length - 1}
                    aria-label="Bigger buttons"
                  >
                    +
                  </button>
                </div>
                <p className="hint">
                  Bigger tiles are easier to hit without looking; smaller ones fit more of the rig
                  on screen. This device remembers it.
                </p>
                {/*
                  "It would be nice just to have everything static on the screen
                  without being able to scroll." A step is a fixed height, so
                  whether the rig fits depends on the preset. This hands the
                  height to the screen instead: Play measures what is left and
                  sizes the tiles so the last row of effects sits above the footer.
                */}
                <label className="rename-choice">
                  <input
                    type="checkbox"
                    checked={fit}
                    onChange={(e) => {
                      const on = e.target.checked
                      setFit(on)
                      saveFit(on)
                    }}
                  />
                  <span>
                    Fit everything on one screen
                    <span className="hint">
                      Sizes the scenes and effects so the whole rig is on screen at once, with no
                      scrolling. Bigger presets get smaller buttons, never under a thumb&rsquo;s
                      width. Overrides the size above while it is on.
                    </span>
                  </span>
                </label>
                {/* "Is it something that could be turned on and off?" The phone's
                    Tile size section has the same box. */}
                <label className="rename-choice">
                  <input
                    type="checkbox"
                    checked={icons}
                    onChange={(e) => {
                      const on = e.target.checked
                      setIcons(on)
                      saveIcons(on)
                    }}
                  />
                  <span>
                    Show effect pictures
                    <span className="hint">
                      A small picture on each effect in the chain &mdash; a flame for drive, a wave
                      for chorus &mdash; above its letters. Off leaves the letters alone.
                    </span>
                  </span>
                </label>
                {/* "Make an option in settings to select on the left side one, two,
                    three, four for the scenes, and on the right side five, six,
                    seven, eight, instead of them just going across like a snake."
                    One choice of four. The phone's Appearance page has the same. */}
                <p className="silk-label setup-open-title">Scene layout</p>
                {SCENE_LAYOUTS.map((l) => (
                  <label key={l.id} className="rename-choice">
                    <input
                      type="radio"
                      name="scene-layout"
                      checked={sceneLayout === l.id}
                      onChange={() => {
                        setSceneLayout(l.id)
                        saveSceneLayout(l.id)
                      }}
                    />
                    <span>
                      {l.name}
                      <span className="hint">{l.sub}</span>
                    </span>
                  </label>
                ))}
                {/* "Can you make it so you can grab and drop the scenes wherever
                    you want them on the screen?" Here, not on Play. */}
                {sceneLayout === 'mine' ? (
                  <div className="scene-arrange-box">
                    <p className="silk-label setup-open-title">Arrange scenes</p>
                    <p className="hint">
                      Tap a scene, then tap the one to swap it with. Or drag one onto another.
                      This order is used for every preset.
                    </p>
                    <SceneArrange
                      order={sceneOrder}
                      onChange={(next) => {
                        setSceneOrder(next)
                        saveSceneOrder(next)
                      }}
                    />
                    <button
                      type="button"
                      className="chip scene-arrange-reset"
                      onClick={() => {
                        const back = [0, 1, 2, 3, 4, 5, 6, 7]
                        setSceneOrder(back)
                        saveSceneOrder(back)
                      }}
                    >
                      Put them back in order
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {setupPage === 'colours' ? (
          <div className="setup-page">
            <SetupHead back={upLabel('colours')} onBack={() => setSetupPage(upFrom('colours'))} onDone={leaveSettings} title={SETUP_PAGES.colours} />
            {/* The loaded preset's effects go first, and the scene tiles carry
                their names — as many of them as the unit has scenes. */}
            <Colours blocks={blocks} sceneNames={sceneNames} preset={presetHere} capabilities={device?.capabilities} icons={icons} onApplied={leaveSettings} />
          </div>
        ) : null}

        {/* Its page has the way back and Done like every other: it had neither, and × was the only way off it. */}
        {setupPage === 'phone' ? (
          <div className="setup-page">
            <SetupHead back={upLabel('phone')} onBack={() => setSetupPage(upFrom('phone'))} onDone={leaveSettings} title={SETUP_PAGES.phone} />
            <PhoneApp />
          </div>
        ) : null}

        {setupPage === 'demo' ? (
          <div className="setup-page">
            <SetupHead back={upLabel('demo')} onBack={() => setSetupPage(upFrom('demo'))} onDone={leaveSettings} title={SETUP_PAGES.demo} />
            {/*
              Each of these carries its own real factory bank — the preset and
              scene names the unit ships with — so picking one is not a label
              change. It is a different simulated rig, which is why it reloads.
            */}
            <p className="hint">
              Each one holds the factory presets and scenes that unit really ships with, and the
              right number of scenes and slots. Picking one starts the demo again as that unit.
            </p>
            <div className="demo-units" role="group" aria-label="Demo Unit">
              {DEMO_UNITS.map((u) => (
                <button
                  key={u.key}
                  className={`chip${u.key === demoUnit() ? ' active' : ''}`}
                  aria-pressed={u.key === demoUnit()}
                  onClick={() => {
                    setDemoUnit(u.key)
                    window.location.reload()
                  }}
                >
                  {u.name}
                </button>
              ))}
            </div>
            {/* And on a VP4, what this page is for a VP4 owner: which parts of the demo a real one doesn't do from the app yet. */}
            {demoUnit() === 'vp4' ? <p className="hint">{demoSentence(demoUnit())}</p> : null}
          </div>
        ) : null}

        {/*
          HOW TO UPDATE THE COMPUTER APP, a child of Phone & computer like the
          demo picker above, opened by the red line on the computer's card.
          "Change red text about updating computer to a link that shows
          instructions when tapped on how to update it." Every word is
          shared/computer-update.mjs's, the same steps the phone's page draws,
          in the same numbered cards. Only a browser reaching the computer
          through the phone remote is ever shown that line (linkChain wants the
          computer's name and version), so this is a phone's page in practice.
        */}
        {setupPage === 'updating' ? (
          <div className="setup-page">
            <SetupHead back={upLabel('updating')} onBack={() => setSetupPage(upFrom('updating'))} onDone={leaveSettings} title={SETUP_PAGES.updating} />
            <div className="updating">
              <p className="updating-lead">{UPDATE_STEPS.intro}</p>
              {/* The address again under the step that gives it, to copy. Card and box both break it only after the slash. */}
              {UPDATE_STEPS.steps.map((step, i) => (
                <Fragment key={step.label}>
                  <TipCard icon={[laptopIcon, setupIcon, sendIcon][i]} label={step.label} body={withAddressBreak(step.body)} />
                  {step.body.includes(DOWNLOADS_URL) ? <CopyAddress /> : null}
                </Fragment>
              ))}
              <p className="updating-lead">{UPDATE_STEPS.after}</p>
              {UPDATE_STEPS.ifItSays.map((entry) => (
                <p key={entry.says} className="updating-says">
                  <strong>{entry.says}</strong>
                  {entry.body}
                </p>
              ))}
            </div>
          </div>
        ) : null}

        {setupPage === 'link' ? (
          <div className="setup-page">
            <SetupHead back={upLabel('link')} onBack={() => setSetupPage(upFrom('link'))} onDone={leaveSettings} title={SETUP_PAGES.link} />
            {/*
              THE CHAIN, AS CARDS, the same three the phone's page opens on.
              "Always make sure you're updating all the platforms." The words
              are shared/link-chain.mjs's, so the two ends cannot word the
              same chain two ways; which card is "this" follows which end the
              browser is.

              The red "Update the computer app" line is a link here too: the
              card becomes the button and opens the steps, as on the phone.
            */}
            {/* Bluetooth first, and where it is: the phone apps, never a browser (shared/stores.mjs, 7 November 2026). */}
            <BluetoothInApps />
            <ChainCards
              cards={linkChain({
                here: link.role === 'remote' || link.role === 'wifi' ? 'phone' : 'computer',
                demo: isDemo(),
                unit: {
                  name: isDemo() ? unitByKey(demoUnit()).name : device?.short || device?.name || null,
                  firmware: firmwareOf(device),
                  /* As the top bar's pill says it (link.js unitStateOf), so the bar and the cards agree. */
                  state: unitStateOf({ status, device, reason: faultReason })
                },
                computer:
                  link.role === 'remote'
                    ? { name: link.macName, version: link.macVersion, link: link.link, lacks: vp4ComputerLacks(onRealVp4, vp4Capabilities()) }
                    : link.role === 'wifi'
                      ? { link: 'connected' }
                      : { version: VERSION },
                phone:
                  link.role === 'remote' || link.role === 'wifi'
                    ? { version: VERSION, email: signedInHere ? link.account.email : null }
                    : {
                        remote: link.link === 'connected' ? 'on' : link.link === 'signed-out' ? 'signed-out' : 'off',
                        email: signedInHere ? link.account.email : null
                      }
              })}
              onWarn={() => setSetupPage('updating')}
            />
            {/*
              The unit's own state leads, because it is the far end of the
              chain this page is about and the thing that was hardest to find:
              it used to be behind a row called "Unit", one door along.
            */}
            <DeviceDetail status={status} device={device} onRetry={reconnect} busy={busy} />
            {/*
              WHICH UNIT, when more than one computer on this account answers
              — the phone's section of the same name, the same words
              (unitChoices in shared/relay-rules.mjs). Picking one reads the
              unit again: the AM4 and the FM3 are different chains.
            */}
            {link.role === 'remote' && link.hosts.length > 1 ? (
              <Section key="which-unit" title="Which unit" note="Each computer on this account, by the unit plugged into it">
                <div className="unit-cards">
                  {unitCards(link.hosts, link.units, link.chosenHost, link.unitsAsking, whichUnitFacts).map((card) => (
                    <UnitCard
                      key={card.key}
                      card={card}
                      busy={switchingTo === card.name}
                      disabled={switchingTo !== null}
                      onClick={async () => {
                        setBusy(true)
                        setSwitchingTo(card.name)
                        try {
                          await chooseHost(card.name)
                        } finally {
                          setBusy(false)
                          setSwitchingTo(null)
                        }
                      }}
                    />
                  ))}
                  {missingRow ? <MissingRow row={missingRow} onForget={() => forgetMissing()} /> : null}
                </div>
                {/* How one you don't use comes off this list, at that computer: the phone's link, with a reload for a fresh roll call. */}
                <NotUsingOne />
              </Section>
            ) : null}
            {/*
              WHICH UNIT THE DEMO IS, on the page about the unit — where the
              phone keeps it, as a "Which unit" section on its own link page.
              Only while the demo is on: there is nothing to choose when a real
              rig is answering.
            */}
            {isDemo() ? (
              <div className="setup-rows">
                <SetupRow
                  key="demo-unit"
                  title="Demo Unit"
                  status={`${unitByKey(demoUnit()).name} · five to choose from`}
                  onClick={() => setSetupPage('demo')}
                />
              </div>
            ) : null}
<Section key="connection" title="Connection" note="Which unit this app is talking to">
            <Ports
              busy={busy}
              onError={setError}
              onChanged={(summary) => {
                record('port', summary)
                read()
              }}
            />
          </Section>
<Section key="phone-remote" title="Phone remote" note={describeLink(link).note}>
            {/*
              One panel for both ends. It says which end this is, whether the
              other end answers, and offers the one thing that state calls for.
              The four panels it replaces — each written for the person who built
              the app — are gone, and the words they used with them.
            */}
            <PhoneRemote link={link} onAction={linkAction} onError={setError} error={error} busy={busy} />
          </Section>
          {/* The no-internet route as a code the phone's own camera opens.
              Draws nothing outside the computer app's window. */}
          {inDesktopApp() ? (
            <Section key="no-internet" title="Playing with no internet" note="Same wifi, no internet needed">
              <WifiQr />
            </Section>
          ) : null}
          {/*
            THE WAY IN, FROM THE DEMO. "There's actually no place to even sign
            in anywhere on the web app." In the demo the panel above says the
            phone remote is not part of it, and that was the whole page. The
            phone's Setup has had this since "there is no way to login with
            user name and password after you are in the app on the demo", and
            these are its words.
          */}
          {/*
            AND THE WAY OUT, in the same place — the phone's Account section,
            both halves of it. Signing out was four doors deep here: Settings,
            Phone & computer, the Phone remote fold, then an Account fold
            inside that. On the phone it is on this page, open. The computer
            signed out keeps its own sign-in, the phone remote's, above.
          */}
          {/* Who this device is signed in as moved to its own Account page,
              off the top of Settings — see setupPage 'account'. */}
          {/*
            How to get a computer on the other end at all, which is the
            question somebody has when there is nothing on the other end.

            The routes are shared with the phone — see shared/ways-in.mjs —
            and THIS end is the one where sorting them means something. A
            browser is running on the computer in question, so waysFor can put
            the routes for it first; a handset cannot know whether there is a
            Mac or a PC on the desk and leaves the order alone.
          */}
          <Section
            key="ways-in"
            title="Connect a computer"
            note={
              thisComputer === 'mac'
                ? `${waysWord()} ways, with the Mac one first`
                : thisComputer === 'windows'
                  ? `${waysWord()} ways, with the Windows one first`
                  : `${waysWord()} ways, and what each one costs you`
            }
          >
            <p className="hint">
              Your unit plugs into a computer with a USB cable. That computer talks to the unit, and
              your phone or tablet tells the computer what to do — over wifi at the venue, or over the
              internet from anywhere. It never talks to the unit directly.
            </p>
            <div className="ways">
              {waysFor(thisComputer).map((way, i) => (
                /*
                  All four shut. "When opening the connect a computer menu the
                  Mac app is expanded by default. Have it collapsed like the
                  windows and Linux apps."

                  The first one used to open itself, on the reasoning that
                  waysFor puts the route for YOUR computer first so the open
                  one is the one you want. What that actually produced was a
                  page where one route is a wall of steps and the other three
                  are one line each — which reads as one real answer with
                  three footnotes, rather than a set of ways to choose between.
                  Four summaries, each saying what it costs you, is the list
                  somebody came here to read; the steps are for after choosing.
                */
                <details key={way.id} className="way" data-status={way.status}>
                  <summary>
                    <span className="way-n">{i + 1}</span>
                    <span className="way-title">{way.title}</span>
                    <span className="hint">{way.note}</span>
                  </summary>
                  <ol className="way-steps">
                    {way.steps.map((step, n) => (
                      /* The one step that is a command gets drawn as one. See ways-in.mjs. */
                      <li key={n}>{step === way.command ? <code className="way-command">{step}</code> : step}</li>
                    ))}
                  </ol>
                  {way.links.length ? (
                    <div className="history-actions">
                      {way.links.map((to) => (
                        <a key={to.url} className="chip" href={to.url} target="_blank" rel="noreferrer">
                          {to.label}
                        </a>
                      ))}
                    </div>
                  ) : null}
                </details>
              ))}
            </div>
            <p className="footnote">
              Whichever way you go: only one program at a time can hold the unit&rsquo;s USB port. If
              the computer says it cannot find your unit, something else has it — the Fractal editor,
              or a second copy of this app.
            </p>
          </Section>

          <Section key="link-details" title="Link details" note="What the phone or tablet and the computer say about the line between them">
            <LinkDetails />
          </Section>
          </div>
        ) : null}

        {/*
          WHAT IS RUNNING, AND HOW TO GET THE NEWEST — a page of its own now,
          because it is a row inside About rather than a panel on it. The phone
          reached the same shape from the same instruction.

          Desktop only: a browser tab updates by being reloaded, and there is
          nothing here for it to offer.
        */}
        {setupPage === 'updates' ? (
          <div className="setup-page">
            <SetupHead back={upLabel('updates')} onBack={() => setSetupPage(upFrom('updates'))} onDone={leaveSettings} title={SETUP_PAGES.updates} />
            <Updates />
          </div>
        ) : null}

        {setupPage === 'help' ? (
          <div className="setup-page">
            <SetupHead back={upLabel('help')} onBack={() => setSetupPage(upFrom('help'))} onDone={leaveSettings} title={SETUP_PAGES.help} />
<Section
            key="fixes"
            title="Fixes"
            note="What to try, in the order worth trying it"
            defaultOpen={!!fix}
          >
            {/*
              The guide is shared with the phone — see shared/troubleshooting.mjs
              — so a fix reads the same wherever somebody standing in front of a
              dead rig happens to look it up.
            */}
            {/* Bluetooth first, and where it is: in the apps, never a browser (BluetoothInApps), as the phone's Fixes opens on its own Bluetooth line. */}
            <BluetoothInApps />
            <div className="fixes">
              {FIXES.map((entry) => (
                <details key={entry.id} className="fix" open={fix === entry.id}>
                  <summary>
                    {entry.title}
                    <span className="hint">{entry.when}</span>
                  </summary>
                  <ol className="fix-steps">
                    {entry.steps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                  {entry.id === 'versions' ? (
                    <div className="fix-versions">
                      {/*
                        The check itself, rather than a step telling somebody to
                        go and compare two numbers by hand. Two of the three:
                        the unit's firmware is not something either end can
                        read, and this says so rather than leaving a row that
                        looks like a check nobody ran.
                      */}
                      <p className="mono" data-sync={versionsInSync({ app: VERSION, host: link.macVersion, lacks: vp4ComputerLacks(onRealVp4, vp4Capabilities()) }).state}>
                        {versionsInSync({ app: VERSION, host: link.macVersion, lacks: vp4ComputerLacks(onRealVp4, vp4Capabilities()) }).says}
                      </p>
                      <p className="hint">{FIRMWARE_NOTE}</p>
                    </div>
                  ) : null}
                </details>
              ))}
            </div>
          </Section>
            {/*
              THE LOOPER'S EMERGENCY STOP, with the fixes, as on the phone since
              29 October 2026 ("Move stop the looper to the troubleshooting
              menu"). "There needs to be something in settings … for when it
              keeps playing." Not on a real VP4: no computer app can work its
              looper (VP4_NO_LOOPER), and the phone leaves it out there too.
            */}
            <div className="setup-rows setup-page-rows">
              {status === 'live' && !onRealVp4 ? (
                <SetupRow
                  key="looper-stop"
                  title="Stop the looper"
                  status={looperSaid || 'If a loop keeps playing'}
                  onClick={async () => {
                    const looper = findLooper(blocks)
                    if (!looper) return setLooperSaid('This preset has no looper, so nothing is looping')
                    setLooperSaid('Stopping…')
                    try {
                      await stopLooper(looper.effectId)
                      setLooperSaid('Stopped')
                    } catch (e) {
                      setLooperSaid(`Didn’t stop — ${e?.message || 'the unit did not answer'}`)
                    }
                  }}
                />
              ) : null}
            </div>
<Section
            key="preset-check"
            title="This preset"
            note="Read every value in this scene, and what would stop it making a sound"
          >
            <PresetReport device={device} link={link} />
          </Section>
<Section key="debug-log" title="Debug log" note="Send it to the developer when something goes wrong">
            {/*
              One log, one Copy button. "Make a unified debug log with a copy
              log button to send back to you for debugging in the settings menu.
              Any debugging info already in menus move to debug log." The AI's
              timeline, the wire, the app's own changes, every error: one list,
              in order. The two detailed views under it are the same facts as
              tables, for reading rather than sending.
            */}
            <DebugLog device={device} link={link} />
            <Diagnostics />

            {/*
              This used to sit under every screen, permanently, including the one
              you look at on a stage. It is worth saying once and worth being
              findable — which is here, not there.
            */}
            <p className="footnote">
              Models and parameter ranges are read off the attached unit at generation time, so the
              designer can only pick models that unit actually has and only set values inside each
              control&rsquo;s real range. Anything outside it is rejected before a single write goes
              out. Device access via{' '}
              <a href="https://github.com/sKuhLight/ForgeFX" target="_blank" rel="noreferrer">
                ForgeFX
              </a>
              , an independent project not affiliated with Fractal Audio Systems.
            </p>
          </Section>
<Section key="feedback" title="Feedback" note={FEEDBACK_LINE}>
            {/*
              Where a person looks when the app has annoyed them: behind the
              same door as the checks and the log, because "it's broken" and
              "here is what broke" are one errand. It needs no account, because
              most people driving a unit from their own Mac never sign in and
              are exactly the ones who find the bugs.
            */}
            {/* macVersion too: "the phone is on 7.344 and the Mac is on 7.191"
                is the answer to a surprising number of reports, and it is the
                one fact nobody would think to type. */}
            <Feedback device={device} link={link} platform={platform()} macVersion={link.macVersion} />
          </Section>
<Section key="what-s-changed-this-session" title="What's changed this session">
            <ChangeLog log={log} onClear={() => setLog([])} />
          </Section>
          </div>
        ) : null}

        {/*
          FEEDBACK, A PAGE OF ITS OWN, opened from its row under Help, as the
          phone's is: the same form as Troubleshooting's, which keeps it.
        */}
        {setupPage === 'feedback' ? (
          <div className="setup-page">
            <SetupHead back={upLabel('feedback')} onBack={() => setSetupPage(upFrom('feedback'))} onDone={leaveSettings} title={SETUP_PAGES.feedback} />
            <Feedback device={device} link={link} platform={platform()} macVersion={link.macVersion} />
          </div>
        ) : null}

        {/*
          WHAT EACH SWITCH DOES, from its row under My rig, as on the phone:
          the Edit sheet's panel, which stays there too. Outside a fold it
          counts as open, so it reads the switches while the page is up, and
          it says first that this is best done between songs.

          The page and its head are drawn whatever the unit is doing, as the
          phone's are; only the panel waits for switches that can be read. A
          unit that drops while the page is open (the computer asleep, the
          cable out) left a sheet with nothing in it but the ×.
        */}
        {setupPage === 'footswitches' ? (
          <div className="setup-page">
            <SetupHead back={upLabel('footswitches')} onBack={() => setSetupPage(upFrom('footswitches'))} onDone={leaveSettings} title={SETUP_PAGES.footswitches} />
            {switchesReadable ? <Footswitches /> : <p className="hint">{FOOTSWITCHES_AWAY}</p>}
          </div>
        ) : null}

        {/*
          THE UNLOCK PAGE, in the phone paywall's own words.

          Every sentence here is copied from mobile/src/screens/Paywall.js, and
          test/both-ends.mjs holds them to it: the same offer, worded the same
          way at both ends, and none of it written fresh for the browser. What
          is left out is what a browser cannot do — Restore asks Apple or
          Google, and there is neither here; a purchase made on a phone already
          shows as paid on this page, through the account.

          The checkout itself is RevenueCat's, drawn over this page by the
          library. It takes real cards: webPurchase.js is on the live key since
          the sandbox checkout was walked through end to end.
        */}
        {setupPage === 'account' ? (
          <div className="setup-page">
            <SetupHead back={upLabel('account')} onBack={() => setSetupPage(upFrom('account'))} onDone={leaveSettings} title={SETUP_PAGES.account} />
            {/* Everything about who this is, in one place: signing in and out,
                and unlocking. It was the bottom of Phone & computer. */}
            <Section
              key="account"
              title="Account"
              note={signedInHere ? link.account.email : 'Not signed in on this device.'}
              defaultOpen
            >
              {/* Which version this account has, said where the account is.
                  It was only in the line under the email on Settings. */}
              {signedInHere && paid.checked ? (
                <p className="hint">{paid.unlocked ? 'Full version — the phone remote is unlocked.' : 'Free — the phone remote is not unlocked yet.'}</p>
              ) : null}
              {passwordSaid ? <p className="hint" role="status">{passwordSaid}</p> : null}
              <div className="history-actions">
                {signedInHere ? (
                  <>
                    {/* A new password by the same link Forgot password sends:
                        the account service checks it is really you. */}
                    <button
                      type="button"
                      className="chip"
                      disabled={busy || passwordSaid === PASSWORD_SENDING}
                      onClick={async () => {
                        setPasswordSaid(PASSWORD_SENDING)
                        try {
                          const c = loadRemoteConfig() || {}
                          await sendPasswordReset({ url: c.url, anonKey: c.anonKey, email: link.account.email, redirectTo: window.location.origin })
                          setPasswordSaid(RESET_SENT_TO(link.account.email))
                        } catch (err) {
                          setPasswordSaid(err?.message || 'The account service did not answer. Try again in a moment.')
                        }
                      }}
                    >
                      Change password
                    </button>
                    <button type="button" className="chip" onClick={() => linkAction('signout')} disabled={busy}>
                      Sign out on this device
                    </button>
                    <button type="button" className="chip" onClick={() => setDeleting('asking')} disabled={busy || !!deleting}>
                      Delete account
                    </button>
                  </>
                ) : (
                  <button type="button" className="primary" onClick={() => setSignIn('account')} disabled={busy}>
                    Sign in with an email and password
                  </button>
                )}
              </div>
              {/* Delete account, as on the phone: one warning, then one more
                  click. The same server (supabase/functions/delete-account). */}
              {signedInHere && deleting ? (
                <div className="facts-open" role="alertdialog" aria-label="Delete account">
                  <p className="hint">
                    This deletes your account for good: your sign-in, your set lists, bug reports you sent from it and
                    everything else stored under it. It happens straight away and cannot be undone. Any computer,
                    phone or tablet signed in to this account is signed out. A full version bought in the App Store or on Google
                    Play stays with that Apple ID or Google account, and Restore a purchase in the app on your phone or
                    tablet brings it back on a new account. One bought with a card on the website or in the computer app, or given to
                    you, belongs to this account and goes with it for good.
                  </p>
                  {typeof deleting === 'object' ? (
                    <p className="save-error" role="status">
                      {deleting.fault}
                    </p>
                  ) : null}
                  <div className="history-actions">
                    <button
                      type="button"
                      className="primary"
                      disabled={deleting === 'deleting'}
                      onClick={async () => {
                        const who = link.account.email
                        setDeleting('deleting')
                        try {
                          await deleteAccount()
                          setDeleting(null)
                          linkAction('signout')
                          setPasswordSaid(`${who} has been deleted, and you are signed out.`)
                        } catch (err) {
                          setDeleting({ fault: err?.message || String(err) })
                        }
                      }}
                    >
                      {deleting === 'deleting' ? 'Deleting…' : 'Delete my account'}
                    </button>
                    <button type="button" className="chip" disabled={deleting === 'deleting'} onClick={() => setDeleting(null)}>
                      Keep my account
                    </button>
                  </div>
                </div>
              ) : null}
            </Section>
            {paid.checked && !paid.unlocked ? (
              <div className="setup-rows">
                <SetupRow
                  key="unlock"
                  title="Unlock the full version"
                  status={webPriceText ? `Drive a real rig · ${webPriceText}` : 'Drive a real rig'}
                  onClick={openUnlock}
                />
              </div>
            ) : null}
          </div>
        ) : null}

        {setupPage === 'unlock' ? (
          <div className="setup-page">
            <SetupHead back={upLabel('unlock')} onBack={() => setSetupPage(upFrom('unlock'))} onDone={leaveSettings} title={SETUP_PAGES.unlock} />
            {unlockBody}
          </div>
        ) : null}

        {setupPage === 'access' && isAdmin(link.account?.id) ? (
          <div className="setup-page">
            <SetupHead back={upLabel('access')} onBack={() => setSetupPage(upFrom('access'))} onDone={leaveSettings} title={SETUP_PAGES.access} />
            <AccessTool />
          </div>
        ) : null}

        {setupPage === 'sales' && isAdmin(link.account?.id) ? (
          <div className="setup-page">
            <SetupHead back={upLabel('sales')} onBack={() => setSetupPage(upFrom('sales'))} onDone={leaveSettings} title={SETUP_PAGES.sales} />
            <SalesTool />
          </div>
        ) : null}

        {setupPage === 'vp4' && onRealVp4 ? (
          <div className="setup-page">
            <SetupHead back={upLabel('vp4')} onBack={() => setSetupPage(upFrom('vp4'))} onDone={leaveSettings} title={SETUP_PAGES.vp4} />
            <Vp4Setup caps={device?.capabilities} firmware={firmwareOf(device)} />
          </div>
        ) : null}

        {/* Settings → My rig → Axe-Fx III presets: the one box, as on the phone. Nothing is sent to the unit for it. */}
        {setupPage === 'marktwo' ? (
          <div className="setup-page">
            <SetupHead back={upLabel('marktwo')} onBack={() => setSetupPage(upFrom('marktwo'))} onDone={leaveSettings} title={SETUP_PAGES.marktwo} />
            <div className="setup-rows">
              <SetupRow
                key="marktwo-on"
                title={`${MARK_TWO_LABEL}${offersMarkTwo(device?.capabilities) ? ' ✓' : ''}`}
                status={offersMarkTwo(device?.capabilities) ? 'Tap to turn it off' : 'Tap to turn it on'}
                onClick={() => setMarkTwo(!offersMarkTwo(device?.capabilities))}
              />
            </div>
            <p className="hint">{MARK_TWO_SUB}</p>
          </div>
        ) : null}

        {setupPage === 'metronome' ? (
          <div className="setup-page">
            <SetupHead back={upLabel('metronome')} onBack={() => setSetupPage(upFrom('metronome'))} onDone={leaveSettings} title={SETUP_PAGES.metronome} />
            <div className="setup-rows">
              <SetupRow
                key="metronome-on"
                title={clickSetting.on ? 'Metronome on ✓' : 'Metronome off'}
                status={clickSetting.on ? 'Tap to turn it off' : 'Tap to turn it on'}
                onClick={async () => {
                  setClickSaid(null)
                  const said = await setMetronome({ on: !clickSetting.on }, slugOfUnit(device))
                  if (said?.ok === false && !said?.unsupported) setClickSaid('The unit didn’t take it. Check it’s connected, then try again.')
                }}
              />
            </div>
            <p className="silk-label setup-group">Where it clicks</p>
            <div className="setup-rows">
              {placesFor(unitCan.can).map((p) => (
                <SetupRow
                  key={`metronome-${p.key}`}
                  title={`${p.key === 'phone' ? 'This screen' : p.key === 'both' ? 'Both' : p.label}${placeLit(clickSetting, p.key, unitCan.can) ? ' ✓' : ''}`}
                  status={p.key === 'phone' ? 'Beeps and flashes here' : p.key === 'both' ? 'The unit clicks and this screen keeps time with it' : p.note}
                  onClick={async () => {
                    /* The only row where the unit cannot click: a saved Unit stays for when it can,
                       and the press still lets this screen's beep start. */
                    if (!unitCan.can) return wakeScreenClick()
                    setClickSaid(null)
                    const said = await setMetronome({ where: p.key }, slugOfUnit(device))
                    if (said?.ok === false && !said?.unsupported) setClickSaid('The unit didn’t take it. Check it’s connected, then try again.')
                  }}
                />
              ))}
            </div>
            {clickSaid ? (
              <p className="save-error" role="status">
                {clickSaid}
              </p>
            ) : null}
            <p className="footnote">
              {`It keeps the unit’s tempo${Number.isFinite(rigBpm) ? `, ${Math.round(rigBpm)} BPM right now` : ''}: tap tempo changes it. ${
                unitCan.can
                  ? 'The unit’s click comes out of the unit with your guitar, in steady time — the one to play to.'
                  : unitCan.why
              }${
                unitCan.can && clickSetting.on && clickSetting.where === 'unit' && !clickHeard
                  ? ' Until the unit says its click is on, this screen keeps time as well.'
                  : ''
              }`}
            </p>
          </div>
        ) : null}

        {setupPage === 'am4check' && isAdmin(link.account?.id) ? (
          <div className="setup-page">
            <SetupHead back={upLabel('am4check')} onBack={() => setSetupPage(upFrom('am4check'))} onDone={leaveSettings} title={SETUP_PAGES.am4check} />
            <Am4Check />
          </div>
        ) : null}

        {setupPage === 'trials' && isAdmin(link.account?.id) ? (
          <div className="setup-page">
            <SetupHead back={upLabel('trials')} onBack={() => setSetupPage(upFrom('trials'))} onDone={leaveSettings} title={SETUP_PAGES.trials} />
            <TrialsTool />
          </div>
        ) : null}

        {setupPage === 'usage' && isAdmin(link.account?.id) ? (
          <div className="setup-page">
            <SetupHead back={upLabel('usage')} onBack={() => setSetupPage(upFrom('usage'))} onDone={leaveSettings} title={SETUP_PAGES.usage} />
            <UsageTool />
          </div>
        ) : null}

        {setupPage === 'live' && isAdmin(link.account?.id) ? (
          <div className="setup-page">
            <SetupHead back={upLabel('live')} onBack={() => setSetupPage(upFrom('live'))} onDone={leaveSettings} title={SETUP_PAGES.live} />
            <LiveTool />
          </div>
        ) : null}

        {setupPage === 'messages' && isAdmin(link.account?.id) ? (
          <div className="setup-page">
            <SetupHead back={upLabel('messages')} onBack={() => setSetupPage(upFrom('messages'))} onDone={leaveSettings} title={SETUP_PAGES.messages} />
            <MessagesTool />
          </div>
        ) : null}

        {setupPage === 'accounts' && isAdmin(link.account?.id) ? (
          <div className="setup-page">
            <SetupHead back={upLabel('accounts')} onBack={() => setSetupPage(upFrom('accounts'))} onDone={leaveSettings} title={SETUP_PAGES.accounts} />
            <AccountsTool />
          </div>
        ) : null}

        {setupPage === 'about' ? (
          <div className="setup-page">
            <SetupHead back={upLabel('about')} onBack={() => setSetupPage(upFrom('about'))} onDone={leaveSettings} title={SETUP_PAGES.about} />
            <p className="device-meta mono">{FULL} · built {BUILT_AT} UTC</p>
            {/* Reachable from inside the app, which is the point of writing
                them. Same two links as the phone's small print. Open, not a
                fold: this page is the small print (2 November 2026). */}
            <div className="small-print">
              {/* Said in the app rather than only in a file somebody would have
                  to go looking for. One string, shared with the phone — see
                  shared/affiliation.mjs for why it is not typed twice. */}
              <p className="hint">{AFFILIATION}</p>
              {/*
                AND WHERE HELP COMES FROM, which is never Fractal Audio, in
                the same words as the phone's small print. The row that opens
                the support page is up with Updates, in sight.
              */}
              <p className="hint">{SUPPORT_LINE}</p>
              <div className="history-actions">
                <a className="chip" href="/privacy.html" target="_blank" rel="noreferrer">
                  Privacy
                </a>
                <a className="chip" href="/notices.txt" target="_blank" rel="noreferrer">
                  Licenses
                </a>
              </div>
            </div>
          </div>
        ) : null}
      </Sheet>

      {/* The metronome's beat: a beep and a frame round the page. */}
      <MetronomeBeat bpm={rigBpm} />
    </div>
  )
}


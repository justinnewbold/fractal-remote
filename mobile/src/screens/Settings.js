import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Alert, BackHandler, Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native'

import { color, font, mono, radius, space, TAP, MODES, getMode, setMode } from '../lib/theme'
import { trialAccountWord } from '../lib/trial-words'
import { APP_VERSION } from '../lib/version'
import { AFFILIATION, SUPPORT_LINE, SUPPORT_URL } from '../lib/affiliation'
import { setDemo, useDemo, useDemoUnit, setDemoUnit } from '../lib/demo'
import { UNITS as DEMO_UNITS, demoSentence } from '../lib/demoUnits'
import { getDebugLog } from '../lib/debugLog'
import { tick } from '../lib/feedback'
import { NOT_ACROSS, NOT_ACROSS_SIGNED_OUT, ONLY_HERE, unlockedFrom, usePurchase } from '../lib/purchases'
import { applyNow, checkNow, describeRunning, useUpdates } from '../lib/updates'

/** How long Checking… stays up after a tap on Updates, however quick the answer. */
const CHECK_SHOWN_MS = 1200
import { openStore, useStoreNote } from '../lib/storeVersion'
import NewerInStore from '../components/NewerInStore'
import {
  changeName,
  changePassword,
  currentAccount,
  deleteAccount,
  hostConflict,
  keptAccount,
  remoteChosenHost,
  remoteHosts,
  remoteMissingPick,
  remoteUnits,
  readOthersPlaying,
  sendPasswordReset,
  unitCards
} from '../lib/relay'
import { RESET_CHECK, RESET_NOT_SENT, RESET_ROW_SUB, RESET_SENT_TO } from '../lib/password-reset'
import { askUnknownUnits, chooseHost, forgetMissing } from '../lib/link'
import MissingPick from '../components/MissingPick'
import { playingOf } from '../lib/relay-rules'
import { NotUsingOne } from '../components/UnitCard'
import { setMarkTwo, useRig } from '../lib/rig'
import { MARK_TWO_LABEL, MARK_TWO_ROW, MARK_TWO_SUB, couldBeMarkTwo, markTwoRowStatus, offersMarkTwo } from '../lib/slots'
import { setEdgeFlash, setFlashTiming, setMetronome, setMetronomeSound, useEdgeFlash, useFlashTiming, useInStep, useMetronome, useUnitHeardOn } from '../lib/metronome'
import { EDGE_WORDS, SOUND_OFF, SOUND_WORDS, apartOrInStep, deviceSounds, placeNote, soundLine } from '../lib/edgeFlash'
import { FLASH_NUDGE, clicks, flashTimingNote, metronomeNote, nudgeFloor, placeLit, placesFor, unitClick } from '../lib/metronome-rules'
import { fcReadable } from '../lib/footswitches'
import Footswitches from '../components/Footswitches'
import Colours, { LookApply } from '../components/Colours'
import { coloursStatus } from '../lib/colourPage'
import {
  SIZES,
  clampSize,
  loadFit,
  loadIcons,
  loadSceneLayout,
  loadSceneOrder,
  loadSize,
  saveFit,
  saveIcons,
  saveSceneLayout,
  saveSceneOrder,
  saveSize,
  SCENE_LAYOUTS
} from '../lib/gigSize'
import { REPLAY } from '../lib/onboarding'
import { sync, useStored } from '../lib/store'
import { BIG_FOUR_LABEL, BIG_FOUR_SUB, loadBigFour, saveBigFour } from '../lib/bigFour'
import { PRESET_PLACE_LABEL, PRESET_PLACE_SUB, loadPresetBottom, savePresetBottom } from '../lib/presetPlace'
import { usePresetPlaceOpen } from '../lib/usePresetPlace'
import { DUO_EXTRAS, DUO_EXTRAS_LABEL, DUO_EXTRAS_SUB, loadDuoExtra, loadDuoExtras, saveDuoExtra, saveDuoExtras } from '../lib/duoExtras'
import { isPairAccount } from '../lib/pairing'
import { mayDrive, mayDriveBluetooth } from '../lib/unlock-rule'
import { useComputerElsewhere } from '../lib/useComputerElsewhere'
import NoComputerWords, { NoComputerOtherWay } from '../components/NoComputer'
import UnlessPage from '../components/UnlessPage'
import SendLinkButton from '../components/SendLinkButton'
import { quitEditor } from '../lib/editors'
import { isAdmin } from '../lib/admin'
import { watchHow, watchPaired, watchSupported, wearOpen } from '../lib/watchBridge'
import { WEAR_KEEP, WEAR_NOT_PAIRED, WEAR_PAIRED, WEAR_ROW_OFF, WEAR_ROW_ON, WEAR_SETUP, WEAR_TAP_LINE, WEAR_TITLE, onWear } from '../lib/wearHere'
import { useSiriLinksOpen } from '../lib/siri'
import { siriRow } from '../lib/siri-help'
import { siriPresent } from '../lib/siriPipe'
import SiriHelp from '../components/SiriHelp'
import WatchPageOrder from '../components/WatchPageOrder'
import WatchTunerStays from '../components/WatchTunerStays'
import WearStays from '../components/WearStays'
import WatchCheck from '../components/WatchCheck'
import BluetoothUnits from '../components/BluetoothUnits'
import TunerWhere from '../components/TunerWhere'
import { APPEARANCE_HINT, TUNER_WHERE_BOTH_SAYS, TUNER_WHERE_ONLY_SAYS, unitTunes } from '../lib/tunerWhere'
import { useTunerOnly } from '../lib/tunerWhereHere'
import LineUp from '../components/LineUp'
import { useWatchPages } from '../lib/watchPages'
import { useWearStays } from '../lib/wearStays'
import { appleScreenOpens, bluetoothSupported, lookForAdapterAgain, openForCustomersHere, opensApplesScreen, useBluetoothAdmin, useBluetoothAllowed, useBluetoothNoClick, useBluetoothOn, useCableNow, useMidiJacks, useUnitsOnBluetoothCount } from '../lib/bluetooth'
import { CABLE_LOOK_AGAIN, CABLE_NO_SIGNAL, CABLE_PAGE_SUB, CABLE_ROW_ON, cableChain, cableComputerNote, cableRowWord } from '../lib/cableWords'
import { BLUETOOTH_ROW_OFF, BLUETOOTH_WAYS_SHORT, NO_SIGNAL_BLUETOOTH, quietCardLine } from '../lib/bluetooth-gear'
import { overBluetooth } from '../lib/bleSwitch'
import BluetoothPage, { BluetoothLimits, BluetoothTools, BluetoothTried, BluetoothTrouble, BluetoothWays } from './Bluetooth'
import BlockReader from '../components/BlockReader'
import PlayLayout, { useLayoutRow } from '../components/PlayLayout'
import { LAYOUT_TITLE } from '../lib/playView'
import ScreenTest from '../components/ScreenTest'
import Tone3000Test from '../components/Tone3000Test'
import { NAM_HELP_LINE, NAM_HELP_TITLE } from '../lib/namHelp'
import { useTone3000SignedIn } from '../lib/useTone3000SignedIn'
import { T3K_FRONT_LINE, T3K_FRONT_TITLE, T3K_KEEP, T3K_ROW_TITLE, T3K_SIGN_OUT, T3K_SIGN_OUT_ASK, T3K_SIGN_OUT_FAILED, t3kRowLine, t3kSignOutBody } from '../lib/tone3000Words'
import AccessTool from '../components/AccessTool'
import AccountsTool from '../components/AccountsTool'
import SalesTool from '../components/SalesTool'
import MessagesTool from '../components/MessagesTool'
import WhatWorksTool from '../components/WhatWorksTool'
import WhatGetsUsedTool from '../components/WhatGetsUsedTool'
import { countUse } from '../lib/countUse'
import GearShareSwitch from '../components/GearShareSwitch'
import NewsSwitch from '../components/NewsSwitch'
import AxiomSwitch from '../components/AxiomSwitch'
import LiveTool from '../components/LiveTool'
import UsageTool from '../components/UsageTool'
import TrialsTool from '../components/TrialsTool'
import StuckTool from '../components/StuckTool'
import Lamp from '../components/Lamp'
import { ChainCards, TipCard } from '../components/Walk'
import { linkChain } from '../lib/link-chain'
import { UPDATE_STEPS } from '../lib/computer-update'
import { DOWNLOADS_URL } from '../lib/downloadLink'
import CopyAddress, { breakableAddress } from '../components/CopyAddress'
import playIcon from '../../assets/icons/play.png'
import laptopIcon from '../../assets/icons/laptop.png'
import mailIcon from '../../assets/icons/mail.png'
import phoneIcon from '../../assets/icons/phone.png'
import sendIcon from '../../assets/icons/send.png'
import setupIcon from '../../assets/icons/setup.png'
import NamHelp from '../components/NamHelp'
import Note from '../components/Note'
import HostUpdate, { HostUnitCard } from '../components/HostUpdate'
import { GlassCard } from '../components/Glass'
import { classic, glassCard } from '../lib/glass'
import PasswordBox from '../components/PasswordBox'
import NameBox from '../components/NameBox'
import Avatar from '../components/Avatar'
import { choosePhoto, removePhoto, showPhotoFor, useProfilePhoto } from '../lib/accountPhoto'
import { PHOTO_WORDS } from '../lib/profile-photo'
import { askAgainHere } from '../lib/howConnect'
import Press from '../components/Press'
import { stopLooper } from '../components/Looper'
import Vp4Setup from '../components/Vp4Setup'
import { vp4Here } from '../lib/device'
import { MIDI_SETUP_TITLE, VP4_SETUP, readVp4Setup, vp4ComputerLacks, vp4SetupStatus } from '../lib/vp4-safety'
import { findLooper } from '../lib/looper'
import SceneArrange from '../components/SceneArrange'
import EdgeBack from '../components/EdgeBack'
import Sheet from '../components/Sheet'
import { deviceKind, deviceNoun, pairTitle } from '../lib/device-word'
/* The front list's words, shared with the browser's Settings (shared/settings-words.mjs). */
import {
  ACCOUNT_LINE,
  DEVELOPER_HINT,
  FEEDBACK_LINE,
  FOOTSWITCHES_LINE,
  HELP_HINT,
  REPLAY_LINE,
  SMALL_PRINT_LINE,
  TROUBLE_LINE,
  pairLine
} from '../lib/settings-words'
import WhatsNew, { latestLine } from './WhatsNew'
import { WHATS_NEW_PAGE } from '../lib/whats-new-rule'
import { STAGE_VIEW_NAME, STAGE_VIEW_SUB } from '../lib/stageView'
import { CONNECT_ROW, IN_USE, PI_TITLE, PI_TROUBLE_PAGE, STILL_STUCK, TROUBLE_ASK, connectRowStatus, troubleWays, wayInUse } from '../lib/setupWays'
import { ConnectWays, PiSetup, PiTrouble } from '../components/SetupWays'
import StarterChains from '../components/StarterChains'
import Backups from '../components/Backups'
import { BACKUPS_ROW_STATUS, BACKUPS_TITLE } from '../lib/backups'
import { useBackups } from '../lib/useBackups'
import { useQuickBuild } from '../lib/useQuickBuild'
import { useStarterChains } from '../lib/starterChainsHere'
import { STARTERS_TITLE, startersStatus } from '../lib/starter-chains'
import { RATE_ROW, rateLine } from '../lib/review-rules'
import { openReviewPage } from '../lib/reviews'

/* "Phone & computer", or "iPad & computer" on an iPad (device-word.mjs). Read
   once: App.js says which device this is before this file is loaded. */
const PAIR_TITLE = pairTitle()

/* "Siri" on an iPhone or iPad, "Links for Tasker" on Android (lib/siri-help): a row's name, as PAIR_TITLE is one. */
const SIRI_TITLE = siriRow({ os: Platform.OS }).title

const face = Platform.select(mono)

const ofDeviceName = (s) => s.deviceName
const ofFirmware = (s) => s.firmware

const ofUnitState = (s) => s.unit
const ofRigPreset = (s) => s.preset
const ofRigScene = (s) => s.sceneIndex
const ofRigSceneNames = (s) => s.sceneNames
const ofAllBlocks = (s) => s.allBlocks
const ofCapabilities = (s) => s.capabilities

/**
 * Everything that isn't playing.
 *
 * Folded off the stage screen on purpose: which Mac, which account, and a new
 * password are all things done about once, and none of them should be within
 * reach of a thumb that is looking for the next scene.
 */
/* The sections below that write to the unit are the ones the browser keeps
   under "Unit" in its own Setup: renaming is bench work, not something a thumb
   crosses between songs, which is exactly why neither app puts it on Play. */
export default function Settings({
  /* The iPhone Duo's two Settings (components/DuoSettings): 'list' stays on the list and hands each pick over. Null everywhere else. */
  pane = null,
  onPick = null,
  onUnlock,
  onOpenConnect,
  link,
  /* No computer has ever signed in with this account, for certain: the
     email to name, or null (App's useNoComputer). */
  noComputer = null,
  macName,
  hostVersion,
  onBack,
  onReconnect,
  onSignOut,
  onOpenGear,
  onReplay,
  onViewAsCustomer,
  onOpenLog,
  onOpenFixes,
  onOpenReport,
  /* Report a Bluetooth problem, from the Bluetooth page: App's own, through the page's gate, or null. */
  onReportBluetooth = null,
  onSignIn,
  /* Making an account, for a phone whose purchase is on no account yet. */
  onMakeAccount,
  /* The page to open on, and who to tell when it changes — see App.js's
     openSettings. */
  startPage = null,
  onPage,
  /* Opened from the top bar's photo: Your account's sheet comes up on its own, once (App's openAccount), and App is told it has. */
  openAccountSheet = false,
  onAccountSheet,
  /* The room under the top bar (App.js), for the Layout page (lib/layoutRoom). */
  frame = null,
  /* Stage view (lib/stageView), for an account that has it: App's own way in, or null and no row. */
  onStageView = null
}) {
  const deviceName = useRig(ofDeviceName)
  const firmware = useRig(ofFirmware)
  const unitState = useRig(ofUnitState)
  /* What the unit in use is on, for its card under Which unit: Play's own reads. */
  const rigPreset = useRig(ofRigPreset)
  const rigScene = useRig(ofRigScene)
  const rigSceneNames = useRig(ofRigSceneNames)
  const [account, setAccount] = useState(null)
  /* A computer on this wifi signed into another account — the likeliest
     reason nothing answers, and until now one nothing on this page could see. */
  const elsewhere = useComputerElsewhere(link === 'no-answer')
  /*
   * And "No computer is signed in with this account yet" in place of "make
   * sure the computer is awake", once the account server has said so for
   * certain and the account warning has had its answer and it was no.
   */
  const noneSaid = link === 'no-answer' && Boolean(noComputer) && elsewhere === false
  /*
   * Whether the account service has answered yet.
   *
   * `account` is null both before the question is asked and when nobody is
   * signed in, and those are opposite answers. Without this the line below
   * has to guess during the first frame, and the old code guessed "Signed
   * in." — which is how a demo with no session at all came to say it was
   * signed in.
   */
  const [asked, setAsked] = useState(false)
  /*
   * AND WHOSE SIGN-IN THIS PHONE STILL HOLDS, when the account service has
   * not vouched for one: no signal at a gig, a sign-in past its hour that
   * could not be renewed, or the first seconds before the service answers.
   *
   * The door lets a customer in on that sign-in (relay.js keptSession), and
   * this page used to call them "Not signed in" beside "Full version", and
   * offer "Sign in with an email and password": a form that cannot work with
   * no signal, which they could only leave by Try the Demo or by closing the
   * app — and which, on Justin's phone, wrote his Bluetooth off on the way.
   * So it says the email, and that what needs the internet comes back with
   * it. Kept APART from `account`, which stays the account service's answer:
   * Delete account and the password sheet still need it, because both ask
   * the account service, and neither can be done offline.
   *
   * Read at once, off the phone, so the email is up while the service is
   * asked (up to twenty-five seconds of supabase-js's retries with no
   * signal), and read again when the service says nobody, because a sign-in
   * it turned away has been taken off the phone by then.
   */
  const [kept, setKept] = useState(null)
  const keptHere = account ? null : kept
  const keptEmail = keptHere?.email && !isPairAccount(keptHere.email) ? keptHere.email : null
  const [leaving, setLeaving] = useState(false)
  const [hosts, setHosts] = useState(remoteHosts())
  const [chosen, setChosen] = useState(remoteChosenHost())
  const [units, setUnits] = useState(remoteUnits())
  /* While a computer that has not said its unit is asked again (link.js askUnknownUnits). */
  const [unitsAsking, setUnitsAsking] = useState(false)
  const [missing, setMissing] = useState(remoteMissingPick())
  /* Which unit's cards: the one tapped while it is switched to, and what the other computers' units are on (relay.js readOthersPlaying). */
  const [switching, setSwitching] = useState(null)
  const [others, setOthers] = useState({})
  /*
   * The account line opens a small sheet of the things done about once —
   * change the password, or have a reset link sent. "Change it to where the
   * box isn't just showing New password": it sat open on this page for
   * everyone who came to change the tile size.
   */
  const [accountMenu, setAccountMenu] = useState(false)
  const [naming, setNaming] = useState(false)
  /* The account's photo (lib/accountPhoto), and while it is being saved or removed, and what that came to, said in the sheet. */
  const photo = useProfilePhoto()
  const [photoBusy, setPhotoBusy] = useState(null)
  const [photoSaid, setPhotoSaid] = useState(null)
  /* A scene being dragged on the Appearance page holds the page still — see
     components/SceneArrange. */
  const [held, setHeld] = useState(false)
  /* The account's email, when there is a real one: a pairing code's account
     is not somebody's email and is not called one. */
  const signedInAs = account?.email && !isPairAccount(account.email) ? account.email : null
  /* The photo rows, for the account the service vouched for and the top bar draws. */
  const photoHere = Boolean(signedInAs && photo.id && photo.id === account?.id)
  const [changing, setChanging] = useState(false)
  /* Delete account: Apple's 5.1.1(v). A sheet that says what goes, then one
     more tap — never one tap from the page. */
  const [deleting, setDeleting] = useState(false)
  /* Where the full version came from, asked as the sheet opens: what
     deleting costs depends on it (purchases.js, unlockedFrom). */
  const [from, setFrom] = useState(null)
  useEffect(() => {
    if (!deleting) return undefined
    let alive = true
    unlockedFrom().then((store) => alive && setFrom(store))
    return () => {
      alive = false
    }
  }, [deleting])
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let alive = true
    /* The second read is the one that counts, if the first is somehow the later. */
    let reread = false
    keptAccount()
      .then((k) => alive && !reread && setKept(k))
      .catch(() => {})
    currentAccount()
      .then(async (a) => {
        if (!alive) return
        setAccount(a)
        if (a) return
        reread = true
        const k = await keptAccount().catch(() => null)
        if (alive) setKept(k)
      })
      .catch(() => {})
      .finally(() => alive && setAsked(true))
    return () => {
      alive = false
    }
  }, [])

  /*
   * WHICH PAGE IS OPEN, declared before anything that reads it during a
   * render. The two effects below list it as a dependency, and a dependency
   * list is read as the screen draws: declared further down, as it was until
   * 2 November 2026, `page` was still undefined there on every render (the
   * phone's compiler turns const into var), so opening Phone & computer never
   * asked for the computers and their units again. test/structure.mjs holds
   * every screen to this now.
   */
  const [page, setPage] = useState(startPage)
  /* The Duo's list half never leaves the list: a row's page goes to the other half, before anything is drawn. */
  useLayoutEffect(() => {
    if (pane !== 'list' || page === null) return
    onPick?.(page)
    setPage(null)
  }, [pane, page])
  /* Starter chains (lib/quickBuild): every account's since features QUICK_BUILD_FOR_EVERYONE (2.0.0, 17 November 2026; his alone before), the row and the page alike. */
  const startersOpen = useQuickBuild()
  /* Backups (lib/backups): his account's until features BACKUPS_FOR_EVERYONE, the row and the page alike. */
  const backupsOpen = useBackups()
  /* A TONE3000 sign-in kept on this device, for its row in My rig: asked each time the front list comes up. */
  const t3kHere = useTone3000SignedIn(page === null)
  const starterChains = useStarterChains()
  /* Play's layout (components/PlayLayout), its row and its page alike: every account's, by features PLAY_VIEWS_FOR_EVERYONE. */
  const layoutRow = useLayoutRow(frame)

  /* Each page as it opens, for the counts of what gets used (lib/feature-use-rules PAGES). */
  useEffect(() => {
    if (page) countUse(`page ${page}`)
  }, [page])

  /* An account the service has vouched for is the top bar's photo's (lib/accountPhoto; nothing to do when App has said so already). */
  useEffect(() => {
    if (account) showPhotoFor(account)
  }, [account])

  /*
   * FROM THE TOP BAR'S PHOTO, Your account's sheet, with Add a photo in it,
   * as soon as the account service has answered: "if they tap that, it will
   * take them to their profile to edit it" (Justin, 7 November 2026). Once:
   * App is told at that answer, whatever it was, so coming back to this page
   * later does not open it again. Not for a sign-in the service has not
   * vouched for, which has no sheet to open.
   */
  useEffect(() => {
    if (!openAccountSheet || !asked) return
    onAccountSheet?.()
    if (page !== 'account' || !signedInAs) return
    setNote(null)
    setError(null)
    setPhotoSaid(null)
    setAccountMenu(true)
  }, [openAccountSheet, asked])

  /* Again on opening a page: the roll call finishes a few seconds after the
     link does, so the list can arrive while nothing about the link changes. */
  useEffect(() => {
    setHosts(remoteHosts())
    setChosen(remoteChosenHost())
    setUnits(remoteUnits())
    setMissing(remoteMissingPick())
  }, [link, page])

  /* Which unit on screen: a computer that has not said its unit is asked again, with longer. */
  useEffect(() => {
    if (page !== 'link' || remoteHosts().length < 2) return undefined
    let alive = true
    const unknown = remoteHosts().some((name) => !remoteUnits()[name])
    if (unknown) setUnitsAsking(true)
    askUnknownUnits().finally(() => {
      if (!alive) return
      setUnitsAsking(false)
      setUnits(remoteUnits())
    })
    return () => {
      alive = false
    }
  }, [link, page])
  /* And what the other computers' units are on, asked once when the page opens: reads only. */
  useEffect(() => {
    if (page !== 'link' || remoteHosts().length < 2) return undefined
    let alive = true
    readOthersPlaying()
      .then((found) => {
        if (alive) setOthers(found || {})
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [link, page])

  const conflict = hostConflict(hosts, chosen)
  const clickSetting = useMetronome()
  /* The watch's pages and its tuner's switch (lib/watchPages), read here so the tips on the Apple Watch page (watchHow) are drawn again when one changes; and, on an Android phone, whether the watch works with the phone locked (lib/wearStays), which changes the first of them. */
  useWatchPages()
  useWearStays()
  const rigSlug = useRig((s) => s.deviceSlug)
  const tunerOnly = useTunerOnly()
  const rigBpm = useRig((s) => s.bpm)
  const [clickSaid, setClickSaid] = useState(null)
  const changeClick = async (patch) => {
    setClickSaid(null)
    const said = await setMetronome(patch, rigSlug, clickHere)
    if (said?.ok === false && !said?.unsupported) setClickSaid('The unit didn’t take it. Check it’s connected, then try again.')
  }
  /* The sound, for an account offered it as a choice: Off, or a place, which lets go of Off (lib/edgeFlash). The volume pop-up's row comes through the same setMetronomeSound. */
  const changeSound = async (key) => {
    setClickSaid(null)
    const said = await setMetronomeSound(key, rigSlug, clickHere)
    if (said?.ok === false && !said?.unsupported) setClickSaid('The unit didn’t take it. Check it’s connected, then try again.')
  }
  /* What the Stop the looper row last did, in words, in place of its hint. */
  const allBlocks = useRig(ofAllBlocks)
  /* A unit whose switches can be read — see the Footswitches page. */
  const caps = useRig(ofCapabilities)
  const switchesReadable = fcReadable(caps)
  /* A real VP4, on the computer or over Bluetooth (not the demo's): it gets the Scene Select card, whose number and channel both ways send. Read again on every change to the rig or to storage. */
  useStored()
  const onRealVp4 = vp4Here()
  /* Bluetooth (beta): whether the phone is talking to the unit itself. */
  const bluetooth = useBluetoothOn()
  /* For the metronome: Bluetooth where the unit's own click cannot be switched over it (lib/bluetooth useBluetoothNoClick). */
  const noClick = useBluetoothNoClick()
  /*
   * And through a USB cable rather than an adapter (lib/bleAdapters isCable):
   * the same link with no computer, said as the cable wherever these pages
   * say how it is connected (lib/cableWords).
   */
  const cableKept = useCableNow()
  const cable = bluetooth && cableKept
  /* A USB MIDI cable on the unit's MIDI jacks, whose plugs can be swapped: the cards keep the plug line (lib/bluetooth midiJacks). */
  const jacks = useMidiJacks()
  /*
   * And whether it is open to the account signed in here at all: Justin's on
   * every copy, and anybody else's only on a copy whose built-in store
   * version opens it, which no copy today does (lib/bluetooth.js
   * allowBluetooth, and lib/ble-rule.js). Decided in App.js from the session
   * kept on the phone rather than from `account` above: that one asks the
   * account server, and Bluetooth is for playing where there may be no
   * signal. A row that vanished offline would take the page, and its Stop
   * button, with it while Bluetooth was still on.
   */
  const bluetoothAllowed = useBluetoothAllowed()
  /*
   * AND THE FULL VERSION, AS BLUETOOTH READS IT (unlock-rule mayDriveBluetooth):
   * the purchase itself for a customer, the one remembered on the phone
   * included, never "the store cannot be reached", which mayDrive takes as a
   * yes and which no signal always is; mayDrive's answer for his account.
   */
  const bluetoothAdmin = useBluetoothAdmin()
  /*
   * The purchase, read before the gate below. It was declared about eighty
   * lines further down until 2 November 2026, so `purchase` was undefined
   * here on every render: the gate said no to every customer, and the
   * Bluetooth page's How to connect, Troubleshooting and What Bluetooth can't
   * do opened onto an empty screen, and Phone & computer had no Connect over
   * Bluetooth, for everybody but Justin's account.
   */
  const purchase = usePurchase()
  /* Whether this account is offered the Bluetooth page at all: the row, its pages, and the button on Phone & computer all ask this. */
  const bluetoothOffered = mayDriveBluetooth(purchase, bluetoothAdmin) && bluetoothAllowed && bluetoothSupported()
  /* How many units this device has reached over Bluetooth: each is a card under Which unit. */
  const unitsOverBluetooth = useUnitsOnBluetoothCount()
  /*
   * WHAT TO BUY, FOR EVERYBODY, since 7 December 2026 (Amazon's Associates
   * review: "all Amazon links must be accessible without paying for
   * access"). The How to connect page, with its View on Amazon buttons,
   * opened only off the Bluetooth page, behind the purchase or a trial. On
   * a copy that opens Bluetooth to customers, on a device that has it, the
   * same page opens look-only (BluetoothWays lookOnly) wherever Settings
   * is open and the Bluetooth page is not: in practice the demo (and an
   * account let in while the store can't be asked). A signed-in account
   * with no purchase or trial never reaches Settings (App.js puts it on the
   * purchase page), and gets the same links there, under "Which adapter do
   * I need?" (components/PartsLinks). Its row is in My rig where the
   * Bluetooth row is not, and the page stays open if a trial starts
   * meanwhile. It reads and links; nothing connects.
   */
  const buyHelpHere = openForCustomersHere() && bluetoothSupported()
  /*
   * SETTINGS → SIRI, where the links are open (lib/siri useSiriLinksOpen):
   * on an iPhone or iPad whose copy has the Siri phrases, on Android from
   * the store version after 1.87.11, and on Justin's account anywhere. That
   * gate is a fact about the copy of the app, never a switch an update can
   * flip (lib/siri-rule linksOpen), so the page cannot reach customers on a
   * store version whose review notes do not describe it. Which page is
   * lib/siri-help's: the phrases where this copy has them (siriPresent),
   * the links where it does not, and the links for Tasker on Android.
   */
  const siriOpen = useSiriLinksOpen()
  const siriNative = siriPresent()
  const siriStatus = siriRow({ os: Platform.OS, native: siriNative }).status
  const [looperSaid, setLooperSaid] = useState(null)
  async function stopTheLooper() {
    const looper = findLooper(allBlocks)
    if (!looper) {
      setLooperSaid('This preset has no looper, so nothing is looping')
      return
    }
    setLooperSaid('Stopping…')
    try {
      await stopLooper(looper.effectId)
      setLooperSaid('Stopped')
    } catch (e) {
      setLooperSaid(`Didn’t stop — ${e?.message || 'the unit did not answer'}`)
    }
  }

  const unitDown = link === 'connected' && (unitState === 'missing' || unitState === 'silent')
  const lamp = unitDown ? 'fault' : link === 'connected' ? 'live' : link === 'no-answer' ? 'fault' : 'idle'

  /**
   * Which page of Setup is open, or null for the list of them.
   *
   * SETUP IS A LIST OF DOORS, not a scroll of everything at once. That is the
   * browser's shape and it was arrived at the hard way — "I wanna overhaul this
   * whole settings set-up screen" — and the phone had the pile it replaced, with
   * eight scene-name boxes as the FIRST thing you saw. Nobody opens Setup to
   * rename scene 6.
   *
   * Each row carries the one fact you would have opened it to learn: which unit
   * and whether it answers, which Mac the phone is on, what size the tiles are.
   */
  const demo = useDemo()
  /*
   * Troubleshooting's four ways (the page, below). The Bluetooth page's
   * troubleshooting, told which way it was asked about (`troubleWay`: the
   * adapter's steps or the cable's, whichever is kept), goes back to
   * Troubleshooting; reached from the Bluetooth page it is as it was.
   */
  const [troubleWay, setTroubleWay] = useState(null)
  useEffect(() => {
    if (page !== 'bt-trouble') setTroubleWay(null)
  }, [page])
  const troubleOpens = {
    adapter: bluetoothOffered ? () => (setTroubleWay('adapter'), setPage('bt-trouble')) : null,
    cable: bluetoothOffered ? () => (setTroubleWay('cable'), setPage('bt-trouble')) : null,
    computer: onOpenFixes || null,
    pi: () => setPage('pi-trouble')
  }
  const inUse = demo ? null : wayInUse({ bluetooth, cable, link })
  /* Where the unit's own click can be switched from here: not over Bluetooth, not on an AM4, not in the demo. */
  const clickHere = { bluetooth: noClick && !demo, demo }
  const unitCan = unitClick(rigSlug, clickHere)
  /* And whether the unit has said its click is on: until it does, the phone keeps time under Unit too. */
  const clickHeard = useUnitHeardOn(rigSlug)
  /* Flash timing, offered wherever the phone's own click can be the one that sounds. */
  const flashTiming = useFlashTiming()
  /* The flash round the edge as a choice, and whether this account is offered it (lib/edgeFlash). */
  const edgeChoice = useEdgeFlash()
  /* Whether this device's beat is on the unit's right now (lib/beatLock). */
  const beatInStep = useInStep()
  /* Never with the sound picked Off: there is no click then for the flash to be moved to meet. */
  const phoneMayClick = deviceSounds({ clicks: clicks({ ...clickSetting, on: true }, unitCan.can, clickHeard).phone, offered: edgeChoice.offered, quiet: edgeChoice.quiet })
  /* Which one, and told when it changes. Read as `demoUnit()` this never
     redrew, so the five buttons stayed lit on whichever unit the app started
     as however many times they were pressed. */
  const unit = useDemoUnit()
  /* Bluetooth (beta) with no demo: no computer in the chain. bleLink puts the
     adapter's name where the computer's goes (macName), and never a version. */
  const throughAdapter = bluetooth && !demo

  /* Which tool each Developer page has open, kept while Settings is open. */
  const [devTab, setDevTab] = useState({ customers: 'sales', health: 'live' })
  useEffect(() => {
    onPage?.(page)
  }, [page, onPage])
  /*
   * EVERY PAGE OPENS AT ITS TOP. One scroll holds every page here, so a page
   * opened from a row far down Settings opened as far down itself: Colours,
   * from near the bottom of the list, came up with its title, its way back
   * and its first heading above the screen. Going back up a page returns to
   * where its row was, so the list is not read from the top again.
   */
  const scroller = useRef(null)
  const offsets = useRef({})
  const lastPage = useRef(page)
  useEffect(() => {
    const from = lastPage.current
    lastPage.current = page
    if (from === page) return
    const up = upFrom(from) === page
    scroller.current?.scrollTo({ y: up ? offsets.current[page ?? ''] || 0 : 0, animated: false })
  }, [page])
  const updates = useUpdates()
  /*
   * A CHECK THAT CAN BE SEEN. "It also doesn't act like it's actually checking
   * anything when I push that button" (Justin, 6 November 2026). The answer
   * often comes back in a fraction of a second, so the row went from "up to
   * date" to "up to date" with nothing between. Checking… stays up at least
   * CHECK_SHOWN_MS after the tap, and the answer says when it was checked.
   */
  const [checkShown, setCheckShown] = useState(false)
  const checkTimer = useRef(null)
  const showCheck = () => {
    setCheckShown(true)
    clearTimeout(checkTimer.current)
    checkTimer.current = setTimeout(() => setCheckShown(false), CHECK_SHOWN_MS)
  }
  useEffect(() => () => clearTimeout(checkTimer.current), [])
  /* This phone's copy older than the store's: the card at the top, once, and the line under Updates. See lib/store-rule.js. */
  const newer = useStoreNote()
  /* Which bundle is running, asked once when Setup opens. It settles "did an
     update ever land" without anybody comparing numbers off two screens. */
  useEffect(() => {
    describeRunning()
  }, [])

  /* Over Bluetooth (beta) the row is about the adapter on the unit, not a computer; on a USB cable, the cable. */
  const bluetoothWord = cable
    ? cableRowWord({ link, unitState, unit: deviceName })
    : link === 'connected'
      ? unitState === 'missing' || unitState === 'silent'
        ? `Bluetooth · ${deviceName || 'unit'} not answering`
        : `${deviceName || 'Unit'} · Bluetooth`
      : link === 'joining'
        ? 'Bluetooth · looking for the adapter'
        : 'Bluetooth · not connected'
  /* The Phone & computer row's line: how far along the chain gets. My rig's heading says it too while it is closed.
     The words are the browser's too (shared/settings-words.mjs pairLine); over Bluetooth they are this end's own. */
  const pairStatus = bluetooth && !demo
    ? bluetoothWord
    : pairLine({ demo, demoName: DEMO_UNITS.find((u) => u.key === unit)?.name, link, unitState, unit: deviceName })
  /* Phone & computer's cards on a USB cable: the unit and this device, with the cable between them, and no adapter (lib/cableWords cableChain). */
  /*
   * Over Bluetooth with the adapter connected and the unit silent, the card's
   * line (shared/link-chain, the computer's too) names the black and white
   * plugs of the Uhost's cable. A WIDI Jack, a Yamaha MD-BT01 or an adapter
   * the app has no name for has neither, so its card says the plugs with no
   * color (shared/bluetooth-gear quietCardLine; null for a Uhost or a WIDI
   * Master, whose lines link-chain has right). Over Bluetooth macName is the
   * adapter's name.
   */
  const quietLine = throughAdapter && !cable && link === 'connected' && unitState === 'missing' ? quietCardLine(deviceName, macName) : null
  const onTheCable = (cards) =>
    throughAdapter && cable ? cableChain(cards, { link, unitState, unit: deviceName, jacks }) : quietLine ? cards.map((c) => (c.key === 'unit' ? { ...c, body: quietLine } : c)) : cards

  /*
   * TWO WAYS OUT OF EVERY PAGE, and they go to different places on purpose.
   *
   * "Add the done button to all submenus, and if they click done, it takes
   * them directly back to the play screen, no matter how deep they are in the
   * submenus. Swiping back should always take them to the previous screen."
   *
   * Back is one step — a submenu to the list, the list to Play. Done is the
   * whole way out from any depth. A submenu had only Back, so leaving from
   * three levels in meant tapping out one level at a time; the list had only
   * Done, so there was no step back from it at all. Both now have both.
   *
   * The submenu head is two rows rather than three things crammed across one:
   * Back and Done on the top, the title under them with the width to itself.
   * "Rename presets and scenes" is four words that will not share a line with
   * two buttons on a phone.
   */
  /*
   * WHICH PAGE A BACK GOES TO, which was not a question until now.
   *
   * Every page came off the front list, so back was always the front list and
   * the button could say "‹ Settings" without thinking. Troubleshooting is
   * inside About now, and a back that walked past the page you came from
   * would be the app forgetting where you were standing.
   *
   * One entry, because there is one nested page. It is a map rather than an
   * `if` so the next one is a line rather than a branch.
   */
  const PARENT = { offline: 'link', updating: 'link', 'bt-ways': 'bluetooth', 'bt-trouble': 'bluetooth', 'bt-limits': 'bluetooth', pi: 'setup', 'pi-trouble': 'trouble' }
  const UP_LABEL = { link: `‹ ${PAIR_TITLE}`, bluetooth: '‹ Bluetooth', setup: `‹ ${CONNECT_ROW}`, trouble: '‹ Troubleshooting' }
  /* The Bluetooth page's troubleshooting opened from Troubleshooting goes back there (`troubleWay`, below), not to the Bluetooth page. */
  const upFrom = (p) => (p === 'bt-trouble' && troubleWay ? 'trouble' : PARENT[p] || null)
  const upLabel = (p) => UP_LABEL[upFrom(p)] || '‹ Settings'

  const head = (title, onDone) =>
    onDone === 'back' ? (
      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md }}>
          <Press label={upLabel(page)} height={40} onPress={() => setPage(upFrom(page))} />
          <Press label="Done" height={40} onPress={onBack} />
        </View>
        <Text accessibilityRole="header" style={{ color: color.silk, fontSize: font.title, fontWeight: '700' }}>
          {title}
        </Text>
      </View>
    ) : (
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md }}>
        <Text accessibilityRole="header" style={{ color: color.silk, fontSize: font.title, fontWeight: '700' }}>
          {title}
        </Text>
        <Press label="Done" height={40} onPress={onBack} />
      </View>
    )

  /* One step up, whatever that means from where you are standing. The swipe
     and the Back button are the same errand, so they ask the same function. */
  const goBack = () => (page === null ? onBack?.() : setPage(upFrom(page)))
  /* Android's back, one page up, the same as the swipe and the Back button —
     heard here before App.js hears it, because only this screen knows it has
     pages inside it. */
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      goBack()
      return true
    })
    return () => sub.remove()
  })

  return (
    <EdgeBack onBack={goBack}>
    <ScrollView
      ref={scroller}
      style={{ flex: 1 }}
      /* The front page's cards sit close (FRONT_GAP): "put each section closer together so we can fit more on the screen ... but still clear that they're separate sections" (Justin, 21 November 2026). Every page inside keeps its own roomier gap. */
      contentContainerStyle={{ padding: space.lg, gap: page === null ? FRONT_GAP : space.xl, paddingBottom: space.xxl }}
      keyboardShouldPersistTaps="handled"
      scrollEnabled={!held}
      /* Where each page is scrolled to, for coming back up to it (above). */
      onScroll={(e) => {
        offsets.current[page ?? ''] = e.nativeEvent.contentOffset.y
      }}
      scrollEventThrottle={100}
    >
      {page === null ? (
        <>
          {head('Settings')}
          {/* A newer version in the store, said once for each store version. Here, never on Play. With What's new, one page in. */}
          <NewerInStore onWhatsNew={() => setPage(WHATS_NEW_PAGE)} />
          {/*
            SETTINGS, IN GROUPS.

            "Think of anything that can be made so that the user has an easier
            time quickly locating settings they wanna check out. As right now
            I don't think it's very clear." Ten rows of the same weight meant
            reading every one to find anything. Now the account sits on top as
            a card, and the rest is under five headings that say what each
            group is for: the rig, the play screen, help, about, and — on his
            account only — developer.

            Two rows left. Renaming presets and scenes is part of the preset,
            so it went to the Edit screen beside it. Troubleshooting came up
            out of About, where it was two taps deep on the evening it is
            needed most.
          */}
          <AccountCard
            asked={asked}
            email={signedInAs || keptEmail}
            offline={Boolean(keptEmail)}
            paired={isPairAccount((account || kept)?.email)}
            unlocked={purchase.unlocked}
            trialWord={trialAccountWord(purchase.trialEndsAt)}
            demo={demo}
            onPress={() => {
              setNote(null)
              setError(null)
              setPage('account')
            }}
          />

          {/*
            AMP & PEDAL NAMES, ITS OWN BUTTON, RIGHT UNDER THE PROFILE. "Let's
            move the amp and pedal button out of the Help menu and make it its
            own button in the settings menu. Put it right below the profile
            menu." (Justin, 12 November 2026.) It was the third row inside
            Help, two taps away and behind a heading that does not say it. It
            is looked up while playing, so it is one tap from Settings now:
            the row it always was, in a card of its own, in no section.
          */}
          {onOpenGear ? (
            <GlassCard clip bare>
              <SetupRow title="Amp & pedal names" status="What each model on your unit really is" onPress={onOpenGear} />
            </GlassCard>
          ) : null}

          {/*
            NAM & TONE3000, ITS OWN BUTTON ON THE FRONT, under Amp & pedal
            names. "Can we put something in the app that explains people how
            to use tone 3000 and NAM?" and then "Move the NAM and tone 3000
            help section to the main settings screen" (Justin, 19 November
            2026): it was a row inside Help. TONE3000's two ways in are both
            on a NAM block already in the preset, so somebody without one saw
            neither and nothing said why. Always drawn: it is read before a
            unit is linked too.
          */}
          {/*
            AND SINCE 9 DECEMBER 2026 THIS PLACE IS TONE3000'S OWN PAGE, for
            every account: "take the tone 3000 card out of my developer list
            and put that in the main settings menu in place of where the NAM
            and tone 3000 card was ... this should be live for all customers".
            The help page above is a row in Help again.
          */}
          <GlassCard clip bare>
            <SetupRow title={T3K_FRONT_TITLE} status={T3K_FRONT_LINE} onPress={() => setPage('tone3000')} />
          </GlassCard>

          {/*
            FEEDBACK, ITS OWN BUTTON ON THE FRONT, at both ends. "Can we make
            it easier to send logs? ... Just seems buried in a lot of menus
            right now." (Justin, 27 December 2026.) It was a row inside Help.
            Troubleshooting keeps its own Feedback row, word for word, because
            the fixed help sentence (shared/affiliation.mjs), the website's
            pages and the store text all name that path.
          */}
          {onOpenReport ? (
            <GlassCard clip bare>
              <SetupRow title="Feedback" status={FEEDBACK_LINE} onPress={onOpenReport} />
            </GlassCard>
          ) : null}

          <Group title="My rig" hint={pairStatus}>
            {/*
              CONNECT YOUR UNIT, FIRST, since 10 November 2026: "easier for a
              user to select which device they're setting up and get the
              proper instructions for it" (Justin). One row, the four ways on
              its page, Bluetooth first, each with its own short steps
              (lib/setupWays, components/SetupWays). The Bluetooth row and
              Phone & computer stay under it, because the store texts, the
              guides and the setup email name Settings → My rig → Bluetooth.
            */}
            <SetupRow
              title={CONNECT_ROW}
              status={connectRowStatus({ bluetooth, cable, link, macName, offered: bluetoothOffered })}
              onPress={() => setPage('setup')}
            />
            {/*
              BLUETOOTH (BETA), ITS OWN ROW. "Move the Bluetooth card from the
              phone and computer menu to its own menu under the settings menu.
              Still saying Bluetooth (beta)." The phone straight to the unit,
              through a Bluetooth MIDI adapter on its MIDI In and Out, with no
              computer. Behind the purchase (mayDriveBluetooth, above: with no
              signal, "the store cannot be reached" lets a free account drive
              the computer's link, which needs the internet anyway, but would
              give it Bluetooth for good), and only in a build that carries
              the Bluetooth code on a phone that can do it: anybody else never
              sees it. The page it opens carries the beta note, the
              iPhone's or Android's own (betaNote), always shown under
              Connect and the rows that open.

              AND ONLY WHERE IT IS OPEN. "Is there any way to just get the
              Bluetooth on the developers mode for my own phone? I just feel
              like it's not ready to have public." So the row also waits for
              bluetoothAllowed, and is asked that before the build check, so a
              customer's phone is never even asked whether it can do
              Bluetooth. Yes on his account; for anybody else, only on a copy
              whose built-in store version opens it (lib/ble-rule.js): a new
              store version whose review notes say so, never an update
              (CLAUDE.md).

              Off, the row says what it is for, in the one line it has
              (BLUETOOTH_ROW_OFF, beside the Bluetooth page's own sentence in
              the gear file).

              FIRST IN MY RIG, over Phone & computer, since 7 November 2026:
              "make sure it's Bluetooth first as far as connection options
              go" (Justin). Where it is not offered, Phone & computer is first,
              as it was.
            */}
            {mayDriveBluetooth(purchase, bluetoothAdmin) && bluetoothAllowed && bluetoothSupported() ? (
              <SetupRow
                title="Bluetooth"
                status={cable ? CABLE_ROW_ON : bluetooth ? `On · the ${deviceNoun()} talks to the unit itself` : BLUETOOTH_ROW_OFF}
                onPress={() => setPage('bluetooth')}
              />
            ) : null}
            {/* Where the Bluetooth row is not: what to buy and how it plugs in, look-only, with no purchase (buyHelpHere, above). */}
            {!bluetoothOffered && buyHelpHere ? <SetupRow title={BUY_ROW} status={BUY_ROW_STATUS} onPress={() => setPage('bt-buy')} /> : null}
            {/*
              One row for the whole chain: this phone, the computer, and the
              unit plugged into it — the status says how far along it gets.
            */}
            <SetupRow title={PAIR_TITLE} status={pairStatus} onPress={() => setPage('link')} />
            {/* What each switch does, read off the unit — the browser's
                Footswitches panel, here. Only where the switches can be read. */}
            {(link === 'connected' || demo) && switchesReadable ? (
              <SetupRow title="Footswitches" status={FOOTSWITCHES_LINE} onPress={() => setPage('footswitches')} />
            ) : null}
            {/* "A metronome that plays out loud that can be toggled on and
                off in settings." On the unit, the phone or both. */}
            <SetupRow
              title="Metronome"
              status={metronomeNote(clickSetting, rigSlug, rigBpm, { ...clickHere, heard: clickHeard })}
              onPress={() => setPage('metronome')}
            />
            {/* A VP4's Scene Select number and MIDI channel, on a real VP4
                only: presets by Program Change, scenes on the number the
                player set on the pedal (components/Vp4Setup). */}
            {onRealVp4 ? (
              <SetupRow title={MIDI_SETUP_TITLE} status={vp4SetupStatus(readVp4Setup(sync), caps)} onPress={() => setPage('vp4')} />
            ) : null}
            {/*
              AN AXE-FX III MARK II'S 1,024 PRESETS (lib/slots): "the app only
              displays presets from 0 to 511 ... many of my custom presets are
              stored above slot 511" (a customer on a Mark II, 12 December
              2026). A Mark II and the original both answer as an Axe-Fx III,
              so the player says which here; and the row says so by itself
              once the unit has said it is on a preset from 512 up (lib/rig
              seenOnPreset). Only while an Axe-Fx III is the unit linked, and
              never for the demo's.
            */}
            {!demo && (couldBeMarkTwo(caps, rigSlug) || offersMarkTwo(caps)) ? (
              <SetupRow title={MARK_TWO_ROW} status={markTwoRowStatus(offersMarkTwo(caps))} onPress={() => setPage('mark-two')} />
            ) : null}
            {/* The chains Quick build offers on an empty preset, kept for this unit (components/StarterChains). */}
            {startersOpen ? <SetupRow title={STARTERS_TITLE} status={startersStatus(starterChains)} onPress={() => setPage('starters')} /> : null}
            {/* A preset kept on the computer, and put back from it (components/Backups). */}
            {backupsOpen ? <SetupRow title={BACKUPS_TITLE} status={BACKUPS_ROW_STATUS} onPress={() => setPage('backups')} /> : null}
            {/*
              SIGNED IN TO TONE3000, AND THE WAY OUT (17 November 2026, for
              the store version that opens TONE3000 to everybody: Apple's
              5.1.1(v) asks that a sign-in to another service can be ended in
              the app). Drawn only while a TONE3000 sign-in is kept on this
              device, whoever's account this is: it names whose, where
              TONE3000 has said, and a tap asks once and signs out (the pass,
              and what TONE3000's page in the app remembers: lib/tone3000Here
              signOutHere). The app's own Sign out does the same.
            */}
            {t3kHere.signedIn ? (
              <SetupRow
                title={T3K_ROW_TITLE}
                status={t3kRowLine(t3kHere.name)}
                onPress={() =>
                  Alert.alert(T3K_SIGN_OUT_ASK, t3kSignOutBody(t3kHere.name), [
                    { text: T3K_KEEP, style: 'cancel' },
                    {
                      text: T3K_SIGN_OUT,
                      style: 'destructive',
                      onPress: () => t3kHere.signOut().catch(() => Alert.alert(T3K_ROW_TITLE, T3K_SIGN_OUT_FAILED))
                    }
                  ])
                }
              />
            ) : null}
          </Group>

          <Group title="Help" hint={HELP_HINT}>
            {/* Up from inside About: the page needed most on a bad evening
                is now one tap from Settings, not two. */}
            {onOpenFixes || onOpenLog || onOpenReport ? (
              <SetupRow title="Troubleshooting" status={TROUBLE_LINE} onPress={() => setPage('trouble')} />
            ) : null}
            {onReplay ? <SetupRow title={REPLAY} status={REPLAY_LINE} onPress={onReplay} /> : null}
            {/* "Add a watch section to the iOS app so that people know how to
                use it and how to set it up, and then they know that there is
                a watch companion app." iPhone only: there is no Android watch,
                and an iPad cannot be paired with one. */}
            {Platform.OS === 'ios' && deviceKind() !== 'ipad' && watchSupported() ? (
              <SetupRow
                title="Apple Watch"
                status={watchPaired() ? 'On your watch · how to use it' : 'Scenes, pedals, presets and the tuner on your wrist'}
                onPress={() => setPage('watch')}
              />
            ) : null}
            {/* And on an Android phone, a Wear OS watch (lib/wearHere): the
                same page, in a Wear OS watch's words, only on a build that
                carries the Android half of the link and for an account it is
                open to (every account since features WEAR_WATCH_FOR_EVERYONE
                went to true, 2.7.23). One page for both watches, so its rows
                are drawn once. */}
            {Platform.OS === 'android' && wearOpen() ? (
              <SetupRow title={WEAR_TITLE} status={watchPaired() ? WEAR_ROW_ON : WEAR_ROW_OFF} onPress={() => setPage('watch')} />
            ) : null}
            {/* "Update a section in the app that will say how to manage
                Siri." The phrases, the one rule, the shortcuts and how to
                turn it off; on Android, the links for Tasker. */}
            {siriOpen ? <SetupRow title={SIRI_TITLE} status={siriStatus} onPress={() => setPage('siri')} /> : null}
            {/* How to use NAM and TONE3000, a row in Help again since 9 December 2026 (its place on the front is TONE3000's own page now). */}
            <SetupRow title={NAM_HELP_TITLE} status={NAM_HELP_LINE} onPress={() => setPage('nam-help')} />
          </Group>

          <Group title="About" hint={updates.phase === 'ready' ? 'Update ready' : `v${APP_VERSION}`}>
            {/*
              THE ROWS THEMSELVES, open as soon as About is. "Can you make it
              so that when you click on that, it shows the sub menus instead
              of just another button that says the same word?" (Justin,
              2 November 2026, of About and Developer.) There was one row
              here, About, opening a page with these on it.
            */}
            {/*
              * WHAT IS RUNNING, AND HOW TO GET THE NEWEST.
              *
              * "I have not yet successfully had a single over-the-air update
              * work correctly. They never come through, so I keep refreshing
              * the android app, closing it, force closing it, reopening it
              * over and over again."
              *
              * They were arriving. What was missing was any way to SEE it,
              * plus one detail that makes a working app look stuck: this app
              * never waits for a download at launch — app.json sets
              * fallbackToCacheTimeout to 0, so it starts on the bundle it
              * already has, fetches the new one in the BACKGROUND, and runs it
              * the NEXT time it opens.
              *
              * First launch downloads. Second launch shows it. Somebody
              * force-closing once, seeing the same number and concluding
              * nothing happened was one restart short, with nothing on screen
              * to say so.
              *
              * That default is right for a stage and is not what changes here.
              * This says what is going on, and offers the restart instead of
              * waiting for it to happen by accident.
              */}
            <SetupRow
              title="Updates"
              status={
                updates.phase === 'ready'
                  ? updates.error
                    ? 'Couldn’t restart — tap to try again, or close the app and open it again'
                    : 'Ready — tap to restart into it'
                  : updates.phase === 'downloading'
                    ? 'Downloading…'
                    : updates.phase === 'checking' || checkShown
                      ? 'Checking…'
                      : updates.phase === 'current'
                        ? `v${APP_VERSION} · up to date${updates.checkedAt ? ` · checked ${new Date(updates.checkedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}`
                        : updates.phase === 'off'
                          ? 'Not available in this build'
                          : updates.error
                            ? 'Could not check — tap to try again'
                            : `v${APP_VERSION} · running ${updates.source === 'update' ? 'an update' : 'the installed build'} · tap to check`
              }
              onPress={() => {
                if (updates.phase === 'ready') return applyNow()
                showCheck()
                return checkNow()
              }}
            />
            {/*
              AND WHEN THE COPY ITSELF IS OLD. An update changes what the app
              does; only the store changes the copy it runs in, and once a new
              store version changes what an update needs, the older copies stop
              getting updates. Said here, quietly, for as long as it is true.
            */}
            {newer.note ? <SetupRow title={newer.note.row} status={newer.note.line} onPress={() => openStore(newer.note)} /> : null}
            {/*
              WHAT EACH UPDATE CHANGED, beside Updates, which says which one is
              running (screens/WhatsNew, from shared/whats-new.json): "a change
              log that shows what each update change was made" (Justin,
              1 November 2026).
            */}
            <SetupRow title="What’s new" status={latestLine()} onPress={() => setPage('whats-new')} />
            {/*
              HELP WITH THIS APP, A ROW OF ITS OWN, at both ends in the same
              place. Fractal Audio's letter (18 October 2026) asks that support
              come through the developer's own channels. The browser's way to
              the support page sat in its small print, which opens closed, so
              it went up beside Updates there, and here too, so the two lists
              stay one list. Its line is short because a row's line is one line
              (SetupRow): "The support page, and how to reach a person" stopped
              at "a p…" on a 320-wide phone.
            */}
            <SetupRow
              title="Help with this app"
              status="Questions, problems, a person"
              onPress={() => Linking.openURL(SUPPORT_URL)}
            />
            {/* The app's own review page in this device's store (lib/review-rules): nothing had ever asked. */}
            <SetupRow title={RATE_ROW} status={rateLine(Platform.OS)} onPress={openReviewPage} />
            {/* What was left on the About page: the version, Fractal Audio's sentence, where help comes from, privacy and licenses. */}
            <SetupRow title="The small print" status={SMALL_PRINT_LINE} onPress={() => setPage('about')} />
          </Group>

          {/* Justin's own tools, on his account only — see lib/admin.js.
              Their rows sit here under the Developer heading (2 November
              2026), rather than behind a Developer row of the same name. */}
          {isAdmin(account?.id) ? (
            <Group title="Developer" hint={DEVELOPER_HINT}>
              {/* The four rows themselves (2 November 2026): there was one, Developer, opening a page with these on it. */}
              <SetupRow title="Messages from users" status="Bug reports and suggestions, with their logs" onPress={() => setPage('messages')} />
              <SetupRow title="Customers" status="Sales, sign-ups, and giving access" onPress={() => setPage('customers')} />
              <SetupRow title="App health" status="What's live, what works, and what's been tried" onPress={() => setPage('health')} />
              <SetupRow title="Testing" status="View as a new customer, Bluetooth check" onPress={() => setPage('testing')} />
              {/*
                "Also let Axiom use this pedal" (shared/axiom.mjs), for the
                computer this phone is connected to: in his Developer section
                ("It should be under my developer section, correct? Not in
                the section where the other users see it?", 3 November 2026),
                where it had been at the foot of Phone & computer under a
                Developer heading of its own. His account only, as the whole
                group is, and drawn only for a computer app that reads it.
              */}
              <AxiomSwitch link={link} demo={demo} throughAdapter={throughAdapter} hostVersion={hostVersion} macName={macName} />
            </Group>
          ) : null}

          {/* Last: "Move the Play Screen section down to the bottom of the list." */}
          <Group title="Appearance" hint={APPEARANCE_HINT}>
            {/* What Play shows: it was a round button on Play's own top bar (components/PlayLayout). */}
            {layoutRow.open ? <SetupRow title={LAYOUT_TITLE} status={layoutRow.line} onPress={() => setPage('layout')} /> : null}
            <SetupRow
              title="Tiles & scenes"
              status="Tile size, effect pictures, scene layout"
              onPress={() => setPage('appearance')}
            />
            {/* "Let's make the colors match better", and choose your own. */}
            <SetupRow title="Colors" status={coloursStatus({ unitName: deviceName, capabilities: caps })} onPress={() => setPage('colours')} />
            {/* Light or dark right here: one tap, not a page to open for it. */}
            <View style={{ paddingVertical: space.md, paddingHorizontal: space.md }}>
              <Appearance />
            </View>
            {/* Where the tuner shows, for a unit whose own can come up with it, or with none linked to say. */}
            {unitTunes(rigSlug) || !deviceName ? (
              <View style={{ paddingVertical: space.md, paddingHorizontal: space.md }}>
                <TunerWhere row says={tunerOnly ? TUNER_WHERE_ONLY_SAYS : TUNER_WHERE_BOTH_SAYS} />
              </View>
            ) : null}
            {/* Play read from a stand: its way in on every screen, since only a big window has room for it in the top bar. */}
            {onStageView ? <SetupRow title={STAGE_VIEW_NAME} status={STAGE_VIEW_SUB} onPress={onStageView} /> : null}
          </Group>
        </>
      ) : null}

      {/* -------------------------------------------------------- account */}
      {page === 'account' ? (
        <>
          {head('Account', 'back')}
          {/* Everything about who this is, in one place. It was the bottom of
              Phone & computer, which nobody would think to open to change a
              password. */}
          <View style={{ gap: space.md }}>
            {signedInAs ? (
              <TipCard
                icon={mailIcon}
                label="SIGNED IN"
                body={`${account.email}\nTap for your name, photo and password`}
                onPress={() => {
                  setNote(null)
                  setError(null)
                  setPhotoSaid(null)
                  setAccountMenu(true)
                }}
              />
            ) : keptEmail ? (
              /* Signed in by the sign-in kept on the phone, which the account
                 service has not vouched for: no password sheet to open, since
                 it needs the service, and no Sign in, which needs it too. */
              <TipCard icon={mailIcon} label="SIGNED IN" body={`${keptEmail}\n${asked ? KEPT_OFFLINE : 'Checking…'}`} />
            ) : (
              <>
                <Text style={{ color: color.silkDim, fontSize: font.small }}>
                  {!asked
                    ? 'Checking…'
                    : isPairAccount((account || kept)?.email)
                      ? `Paired with your computer, no account. What you save stays on this ${deviceNoun()}.`
                      : 'Not signed in on this device.'}
                </Text>
                {/* Paid on this phone with no account yet: until there is one,
                    the computer and the website see nothing bought. */}
                {asked && !account?.email && !keptHere && purchase.onlyHere && onMakeAccount ? (
                  <>
                    <Note>{ONLY_HERE}</Note>
                    <Press label="Make an account" tone="signal" onPress={onMakeAccount} />
                  </>
                ) : null}
                {/* Not while a sign-in is kept on the phone (a phone paired by
                    code, with no signal): the form needs the internet the
                    phone does not have, and is no way back from itself. */}
                {asked && onSignIn && !keptHere ? <Press label="Sign in with an email and password" onPress={onSignIn} /> : null}
              </>
            )}

            {/* Paid on this phone, sent to this account and not arrived yet:
                said where the account is looked at (purchases.js, stuck).
                With nobody signed in, its own line, which offers no Restore:
                the Sign in above is the way. */}
            {purchase.stuck ? (
              <Note tone="warn">{purchase.held === NOT_ACROSS_SIGNED_OUT ? NOT_ACROSS_SIGNED_OUT : NOT_ACROSS}</Note>
            ) : null}
            {note ? <Note>{note}</Note> : null}
            {error ? <Note tone="fault">{error}</Note> : null}

            {/* Emails about updates: off unless the account turns them on (components/NewsSwitch). Only for an account the server vouches for. */}
            {signedInAs ? <NewsSwitch /> : null}

            {/* Busy while it goes: with no signal it can take a couple of
                seconds (relay.js signOut), and a button that does nothing for
                that long gets tapped again, or the app closed. */}
            <Press
              label={leaving ? 'Signing out…' : `Sign out on this ${deviceNoun()}`}
              disabled={leaving}
              onPress={async () => {
                setLeaving(true)
                try {
                  await onSignOut?.()
                } finally {
                  setLeaving(false)
                }
              }}
            />
            <Text style={{ color: color.silkFaint, fontSize: font.micro, lineHeight: 18 }}>
              The computer stays signed in — signing out here must not drop the link mid-set.
            </Text>

            {/* Apple Guideline 5.1.1(v): an account made in the app can be
                deleted in the app. On this page, and named plainly, so it is
                found where an account is looked for. */}
            {signedInAs ? (
              <Press
                label="Delete account"
                sub="Remove this account and everything saved under it"
                onPress={() => {
                  setNote(null)
                  setError(null)
                  setDeleting(true)
                }}
              />
            ) : null}
          </View>

          <Sheet open={deleting} onClose={() => (busy ? null : setDeleting(false))} title="Delete account" note={account?.email || ''}>
            <Text style={{ color: color.silk, fontSize: font.small, lineHeight: 21 }}>
              This deletes your account and everything saved in it, straight away. It can’t be undone, and any
              computer signed in to it is signed out.
            </Text>
            {/*
              TRUE ONLY OF A STORE PURCHASE, and it was said to everybody.
              Deleting the account deletes the customer that holds a website
              purchase or a gift, and no Restore brings either back — so
              somebody who bought on the website was told it would survive,
              made the account again, and could have paid again.
            */}
            <Text style={{ color: color.silkDim, fontSize: font.small, lineHeight: 21 }}>
              {deleteCosts(from)}
            </Text>
            <Press
              label={busy ? 'Deleting…' : 'Delete my account'}
              tone="live"
              disabled={busy}
              onPress={async () => {
                setBusy(true)
                try {
                  await deleteAccount()
                  setDeleting(false)
                  Alert.alert('Account deleted', `${account?.email || 'Your account'} has been deleted, and you are signed out.`)
                  onSignOut?.()
                } catch (err) {
                  setDeleting(false)
                  setError(err.message)
                } finally {
                  setBusy(false)
                }
              }}
            />
            <Press label="Keep my account" disabled={busy} onPress={() => setDeleting(false)} />
          </Sheet>

          {/*
            THE FULL VERSION, AND THE WAY BACK TO ONE ALREADY PAID FOR.

            The Restore a purchase Apple requires, for somebody who paid and
            is on a new handset — and gone once the app is unlocked: "the
            unlock full version needs to disappear if it has been unlocked."
          */}
          <View style={{ gap: 0 }}>
            {purchase.unlocked ? null : (
              <SetupRow
                title="Unlock the full version"
                status={purchase.price ? `Drive a real rig · ${purchase.price}` : 'Drive a real rig, or restore a purchase'}
                onPress={onUnlock}
              />
            )}
          </View>

          <Sheet open={accountMenu} onClose={() => (photoBusy ? null : setAccountMenu(false))} title="Your account" note={account?.email || ''}>
            {/*
              THE PHOTO, as the top bar draws it, bigger: Add a photo, or
              Change photo and Remove photo once there is one (lib/accountPhoto).
              The phone's own picker opens over this sheet, crops the picture
              square, and the sheet stays up to show what it came to. Only once
              the top bar's photo is this account's (App, or this page, said
              so), so a photo is never saved to an account the sheet is not
              about.
            */}
            {photoHere ? (
              <>
                <View style={{ alignItems: 'center', paddingVertical: space.sm }}>
                  <Avatar uri={photo.uri} size={72} />
                </View>
                {photoSaid ? <Note tone={photoSaid.ok ? 'hint' : 'fault'}>{photoSaid.text}</Note> : null}
                <Press
                  label={photoBusy === 'saving' ? PHOTO_WORDS.saving : photo.uri ? PHOTO_WORDS.change : PHOTO_WORDS.add}
                  sub={photo.uri ? PHOTO_WORDS.changeSub : PHOTO_WORDS.addSub}
                  disabled={Boolean(photoBusy)}
                  onPress={async () => {
                    setPhotoSaid(null)
                    /* Held while the picker is up, and Saving… only once a picture is picked. */
                    setPhotoBusy('picking')
                    try {
                      if (await choosePhoto({ onPicked: () => setPhotoBusy('saving') })) setPhotoSaid({ ok: true, text: PHOTO_WORDS.saved })
                    } catch (err) {
                      setPhotoSaid({ ok: false, text: err.message })
                    } finally {
                      setPhotoBusy(null)
                    }
                  }}
                />
                {photo.uri ? (
                  <Press
                    label={photoBusy === 'removing' ? PHOTO_WORDS.removing : PHOTO_WORDS.remove}
                    sub={PHOTO_WORDS.removeSub}
                    disabled={Boolean(photoBusy)}
                    onPress={async () => {
                      setPhotoSaid(null)
                      setPhotoBusy('removing')
                      try {
                        await removePhoto()
                        setPhotoSaid({ ok: true, text: PHOTO_WORDS.removed })
                      } catch (err) {
                        setPhotoSaid({ ok: false, text: err.message })
                      } finally {
                        setPhotoBusy(null)
                      }
                    }}
                  />
                ) : null}
              </>
            ) : null}
            <Press
              label={account?.first || account?.last ? `${account.first} ${account.last}`.trim() : 'Add your name'}
              sub={account?.first || account?.last ? 'Change your name' : 'Your first and last name'}
              onPress={() => {
                setAccountMenu(false)
                setNaming(true)
              }}
            />
            <Press
              label="Change password"
              sub="Type a new one here, twice"
              onPress={() => {
                setAccountMenu(false)
                setChanging(true)
              }}
            />
            {/* The address before the tap, and a message in front of everything
                after it (shared/password-reset.mjs): the line on the page
                behind the sheet went unseen, and the email went to an inbox
                that was not the one looked in. The message opens over the
                sheet, which closes when it is put away: a message asked for
                while a sheet is sliding shut can fail to show on an iPhone. */}
            <Press
              label={busy ? 'Sending…' : 'Email me a link to reset it'}
              sub={RESET_ROW_SUB(account?.email)}
              disabled={busy}
              onPress={async () => {
                const email = account?.email
                const close = () => setAccountMenu(false)
                setBusy(true)
                try {
                  await sendPasswordReset(email)
                  const said = RESET_SENT_TO(email)
                  setNote(said)
                  Alert.alert(RESET_CHECK, said, [{ text: 'OK', onPress: close }], { cancelable: true, onDismiss: close })
                } catch (err) {
                  setError(err.message)
                  Alert.alert(RESET_NOT_SENT, err.message, [{ text: 'OK', onPress: close }], { cancelable: true, onDismiss: close })
                } finally {
                  setBusy(false)
                }
              }}
            />
          </Sheet>

          <NameBox
            open={naming}
            first={account?.first}
            last={account?.last}
            onSave={async (typed) => {
              const had = Boolean(account?.first || account?.last)
              const kept = await changeName(typed)
              setAccount((a) => (a ? { ...a, ...kept } : a))
              /* Both emptied takes the name off the account (optional since 8 November 2026), and is
                 said only when there was one to take off. */
              setNote(kept.first || kept.last ? 'Name saved.' : had ? 'Name removed.' : null)
            }}
            onClose={() => setNaming(false)}
          />

          <PasswordBox
            open={changing}
            onChange={async (next) => {
              await changePassword(next)
              setNote('Password changed.')
            }}
            onClose={() => setChanging(false)}
          />
        </>
      ) : null}

      {/* ------------------------------------------------------ developer */}
      {/*
        FOUR ROWS, NOT TEN. "Can we consolidate any of this developer stuff?
        It's kind of confusing and a lot to have so many different menus"
        (Justin, 30 October 2026). There were ten rows, each to a page of its
        own. Now Messages from users keeps its own row, being the one opened
        most, and the rest are three pages, each with its tools in a row of
        buttons across the top (DevTabs): Customers (sales, how many people,
        accounts, paid but no computer, giving access), App health (what's
        live, what works) and Testing (view as a new customer, and the
        Bluetooth check). Every tool is the same one it was, opened the same
        way, on his account alone.
      */}
      {page === 'customers' && isAdmin(account?.id) ? (
        <>
          {head('Customers', 'back')}
          <DevTabs tabs={CUSTOMER_TABS} on={devTab.customers} onPick={(t) => setDevTab({ ...devTab, customers: t })} />
          {devTab.customers === 'sales' ? <SalesTool /> : null}
          {devTab.customers === 'trials' ? <TrialsTool /> : null}
          {devTab.customers === 'usage' ? <UsageTool /> : null}
          {/* Which screens and buttons people use, from everybody whose Yes covers it (31 December 2026). */}
          {devTab.customers === 'used' ? <WhatGetsUsedTool /> : null}
          {devTab.customers === 'accounts' ? <AccountsTool /> : null}
          {/* "A 'paid but stuck' list on your Developer page" (15 October 2026). */}
          {devTab.customers === 'stuck' ? <StuckTool /> : null}
          {devTab.customers === 'access' ? <AccessTool /> : null}
        </>
      ) : null}

      {page === 'health' && isAdmin(account?.id) ? (
        <>
          {head('App health', 'back')}
          <DevTabs tabs={HEALTH_TABS} on={devTab.health} onPick={(t) => setDevTab({ ...devTab, health: t })} />
          {devTab.health === 'live' ? <LiveTool /> : null}
          {/* The gear notes from everybody who said Yes to "Help make Fractal Remote better?" (26 October 2026). */}
          {devTab.health === 'works' ? <WhatWorksTool /> : null}
          {/* Which units Bluetooth has run on: ours to keep, never said to a customer (31 October 2026). */}
          {devTab.health === 'tried' ? <BluetoothTried /> : null}
        </>
      ) : null}

      {page === 'testing' && isAdmin(account?.id) ? (
        <>
          {head('Testing', 'back')}
          {onViewAsCustomer ? (
            <Press label="View as a new customer" sub="The walkthrough and the paywall, as a stranger sees them" height={52} onPress={onViewAsCustomer} />
          ) : null}
          {/* The card asks once per device and never on one that has connected, so his own need this to see it (lib/howConnect askAgainHere). */}
          <Press
            label="Ask How do you connect again"
            sub="The next account, trial or purchase on this device asks, as on a new one"
            height={52}
            onPress={() => {
              askAgainHere()
              Alert.alert('Ask again', 'The next account, trial or purchase made on this device asks How do you connect to your unit?')
            }}
          />
          {/* Its testing tools, moved off the Bluetooth page onto the Developer pages: his account's alone, as they always were. */}
          {bluetoothOffered ? (
            <>
              <Section>Bluetooth check</Section>
              <BluetoothTools />
              {/* "Yes build the NAM reader now" (12 November 2026): a block the app has no knobs for, asked about itself. His account's, as this page is. */}
              <BlockReader />
              {/* Whether the app can move an AM4's or a VP4's own screen (lib/screenTest, 28 December 2026). */}
              <ScreenTest />
            </>
          ) : null}
        </>
      ) : null}

      {/*
        "Next I want to add TONE3000" (13 November 2026), and "actually
        native in our app using the API" (14 November 2026): its list, a
        tone's captures, and the send to the unit. Needs no unit to browse;
        every account's since 9 December 2026 (it was his account's alone). The card says TONE3000's name itself, so the
        page's head is the only other place it is written.
      */}
      {/* Settings → My rig → Axe-Fx III presets: the one box, with why it has to be asked (lib/slots MARK_TWO_SUB). Nothing is sent to the unit for it. */}
      {page === 'mark-two' ? (
        <>
          {head(MARK_TWO_ROW, 'back')}
          <GlassCard>
            <Choice on={offersMarkTwo(caps)} label={MARK_TWO_LABEL} sub={MARK_TWO_SUB} onPress={() => setMarkTwo(!offersMarkTwo(caps))} />
          </GlassCard>
        </>
      ) : null}

      {/* Settings → Starter chains (mock-up 4): the chains an empty preset is offered, made, named, ordered and removed here. */}
      {page === 'starters' && startersOpen ? (
        <>
          {head(STARTERS_TITLE, 'back')}
          <StarterChains />
        </>
      ) : null}

      {/* Settings → Backups: the computer's snapshots listed, one played or put back, and a copy of the preset taken now. */}
      {page === 'backups' && backupsOpen ? (
        <>
          {head(BACKUPS_TITLE, 'back')}
          <Backups />
        </>
      ) : null}

      {page === 'tone3000' ? (
        <>
          {head('TONE3000', 'back')}
          <Tone3000Test />
        </>
      ) : null}

      {/* ------------------------------------------------------ appearance */}
      {page === 'footswitches' ? (
        <>
          {head('Footswitches', 'back')}
          <Footswitches />
        </>
      ) : null}

      {page === 'layout' && layoutRow.open ? (
        <>
          {head(LAYOUT_TITLE, 'back')}
          <PlayLayout frame={frame} />
        </>
      ) : null}

      {page === 'appearance' ? (
        <>
          {head('Tiles & scenes', 'back')}
          <View style={{ gap: space.md }}>
            <Section>Stage tiles</Section>
            <TileSize onScrollLock={setHeld} />
          </View>
        </>
      ) : null}

      {/* ---------------------------------------------------------- colours */}
      {page === 'colours' ? (
        <>
          {head('Colors', 'back')}
          <Colours />
        </>
      ) : null}

      {/* -------------------------------------------------- troubleshooting */}
      {page === 'trouble' ? (
        <>
          {head('Troubleshooting', 'back')}
          {/*
            BY HOW YOU'RE CONNECTED, since 10 November 2026 ("limiting the
            amount of text for troubleshooting steps", Justin): Connect your
            unit's four ways (lib/setupWays), each opening only its own
            fixes, the one in use saying so. The computer's are Fixes.
          */}
          <Text style={{ color: color.silk, fontSize: font.lead, fontWeight: '600' }}>{TROUBLE_ASK}</Text>
          <View style={{ gap: 0 }}>
            {troubleWays()
              .filter((w) => troubleOpens[w.key])
              .map((w) => (
                <SetupRow key={w.key} title={w.title} status={w.key === inUse ? `${IN_USE} · ${w.sub}` : w.sub} onPress={troubleOpens[w.key]} />
              ))}
          </View>
          <Text accessibilityRole="header" style={{ color: color.silk, fontSize: font.lead, fontWeight: '600' }}>
            {STILL_STUCK}
          </Text>
          <View style={{ gap: 0 }}>
            {/*
              THE LOOPER'S EMERGENCY STOP. "There needs to be something in
              settings … for when it keeps playing." It carries on across a
              preset change when the next preset has a Looper block too, and
              this stops it on one tap. Here with the fixes since 29 October
              2026 ("Move stop the looper to the troubleshooting menu"), out
              of My rig, which is for setting things up.

              Not over Bluetooth: the looper is left off its chain. And not
              on a real VP4: no computer app can work its looper, so the row
              could only say "Didn’t stop" (lib/vp4-safety VP4_NO_LOOPER).
              The browser's Setup leaves it out too.
            */}
            {(link === 'connected' || demo) && !overBluetooth(caps) && !onRealVp4 ? (
              <SetupRow
                title="Stop the looper"
                status={looperSaid || 'If a loop keeps playing'}
                onPress={stopTheLooper}
              />
            ) : null}
            {/* Called Log, because that is what it opens. It said "Help &
                fixes" — the name of the row directly above it, which opens
                something else entirely. */}
            {onOpenLog ? (
              <SetupRow
                title="Log"
                status={`${getDebugLog().length} line${getDebugLog().length === 1 ? '' : 's'} in the log`}
                onPress={onOpenLog}
              />
            ) : null}
            {/* Last of the three, and the one that goes the other way: Fixes
                and the log are things to read, this is the thing to send when
                neither helped. */}
            {onOpenReport ? (
              <SetupRow title="Feedback" status={FEEDBACK_LINE} onPress={onOpenReport} />
            ) : null}
          </View>
          {/*
            "Help make Fractal Remote better?", changed any time: the one-time
            card's answer (components/GearShareNotice), off unless Yes.
          */}
          <GearShareSwitch />
        </>
      ) : null}

      {/* ------------------------------------------------------ phone & mac */}
      {page === 'link' ? (
        <>
          {head(PAIR_TITLE, 'back')}
          {/* Said first, because everything under it is about a computer
              this phone is not using while it is on. */}
          {/* Somebody already on Bluetooth is not sold either way again (7 November 2026): what is on, and nothing more. */}
          {bluetooth && !demo ? (
            <Note tone="warn">
              {cable
                ? cableComputerNote(deviceNoun())
                : `Bluetooth is on: this ${deviceNoun()} talks to the unit directly, not through the computer.`}
            </Note>
          ) : null}
          {/*
            BLUETOOTH FROM THE LIVE PILL. "On the home screen where it shows
            which live device you're connected to ... when you click on that,
            I want it to show the Bluetooth button where they can click that
            to pull up and connect to Bluetooth" (Justin, 26 October 2026).
            The pill opens this page, so the button is the first thing on it,
            for whoever is offered the Bluetooth page.
          */}
          {bluetoothOffered && !demo ? (
            <Press
              label={bluetooth ? 'Bluetooth' : 'Connect over Bluetooth'}
              sub={cable ? CABLE_PAGE_SUB : bluetooth ? 'Bluetooth is on: open its page' : BLUETOOTH_WAYS_SHORT}
              tone="live"
              height={52}
              onPress={() => setPage('bluetooth')}
            />
          ) : null}

          <View style={{ gap: space.md }}>
            <Section>The link</Section>
            {/*
              THE CHAIN, AS CARDS. "I thought we updated this to a new
              format… always make sure you're updating all the platforms."
              The unit, the computer and this phone, each with a lamp, joined
              by the two wires from How it works — and the words come from
              lib/link-chain, the same file the browser's page draws from.
              The unit's firmware and both version numbers live on the cards
              now; they were three separate lines under a lamp.

              The computer card's red "Update the computer app" line is a
              link: "change red text about updating computer to a link that
              shows instructions when tapped on how to update it." The card
              takes the tap and opens page 'updating'.
            */}
            <ChainCards
              cards={onTheCable(linkChain({
                here: 'phone',
                demo,
                via: throughAdapter ? 'bluetooth' : 'computer',
                unit: {
                  name: demo ? DEMO_UNITS.find((u) => u.key === unit)?.name || 'FM3' : deviceName,
                  firmware,
                  state: unitState
                },
                /* A VP4 on a computer that cannot change its scenes and presets: the red line says so too (lib/vp4-safety vp4ComputerLacks). */
                computer: { name: macName, version: hostVersion, link, lacks: vp4ComputerLacks(onRealVp4, caps) },
                /* Over Bluetooth, link.js's macName is the adapter's name. */
                adapter: { name: macName, link },
                phone: {
                  version: APP_VERSION,
                  email: account?.email && !isPairAccount(account.email) ? account.email : null
                }
              }))}
              onWarn={() => setPage('updating')}
            />

            {/* The computer app's own update and Update now: his account only (components/HostUpdate draws nothing for anybody else). */}
            <HostUpdate demo={demo} throughAdapter={throughAdapter} onOpenUpdating={() => setPage('updating')} />

            {/* What to do about a unit that is missing or silent, under the
                card that says so. The usual reason besides the cable is
                Fractal's own editor holding the unit — named, per unit where
                it is known (lib/editors.js). */}
            {link === 'connected' && !demo && !throughAdapter && (unitState === 'missing' || unitState === 'silent') ? (
              <Note tone="fault">
                {unitState === 'missing'
                  ? `${quitEditor(deviceName)} This finds the unit again by itself once it is free.`
                  : `A frozen unit looks like this. ${quitEditor(deviceName)}`}
              </Note>
            ) : null}

            {/*
              The demo says what it is and offers the way out, first, because
              everything under it is about a computer this is not talking to.
            */}
            {demo ? (
              <>
                {/*
                  A VP4 says its own sentence (VP4_DEMO, by demoSentence). "Every
                  screen works" is true of the demo's VP4 and the opposite of a
                  real one's, and this page is where a VP4 owner trying the demo
                  before paying looks to see what it is.
                */}
                <Note tone="warn">
                  {unit === 'vp4'
                    ? demoSentence(unit)
                    : `This is the demo: a simulated ${DEMO_UNITS.find((u) => u.key === unit)?.name || 'FM3'}. Nothing here reaches real hardware.`}
                </Note>
                {/*
                  Which unit, because the demo was an FM3 and only an FM3 —
                  and an AM4 owner opening it saw eight scene tiles their unit
                  has not got. Each of these holds its own real factory bank:
                  the preset names and the scene names the unit ships with.
                */}
                <Section>Which unit</Section>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                  {DEMO_UNITS.map((u) => (
                    <Press
                      key={u.key}
                      label={u.name}
                      tone="signal"
                      on={u.key === unit}
                      height={44}
                      style={{ paddingHorizontal: space.md }}
                      onPress={() => setDemoUnit(u.key)}
                    />
                  ))}
                </View>
                {/*
                  THE WAY OUT IS FOR SOMEBODY WHO HAS PAID.

                  "Someone should only be able to exit a demo if they've
                  already purchased the app or paid."

                  It used to be here for everybody, and for somebody who has
                  not paid it was a door to an empty room: the live app with
                  no unlock is a screen that cannot drive anything. The demo
                  IS the app until it is bought.

                  Nobody is shut in. Heading for Sign in ends the demo too —
                  see App.js's toSignIn — and the sign-in screen offers the
                  demo again, so the way out for somebody who has not paid is
                  the one they would take anyway.

                  The same words as the bar, because it is the same errand and
                  two words for one action is how the two ends drifted apart
                  everywhere else in this app.
                */}
                {purchase.unlocked ? (
                  <TipCard icon={playIcon} label="EXIT DEMO" body="Back to your own rig" onPress={() => setDemo(false)} />
                ) : null}
              </>
            ) : null}
            {/*
              No DEMO card here any more. "Remove the demo card from the phone
              and computer screen. If a user wants to access it again, they can
              still access it from the show walkthrough." Settings → Show the
              walkthrough → Try the demo is the way in, for everybody.
            */}

            {/*
              What the computer is running, and whether that is behind, is on
              the YOUR COMPUTER card now, in red: "instead of having that
              warning, just use the 'your computer' card instead, and have a
              very short message". See shared/link-chain.mjs.
            */}

            {/* A computer on this wifi on another account is the reason, and it is
                said instead — see useComputerElsewhere. */}
            {link === 'no-answer' && elsewhere ? (
              <Note tone="fault">
                {account?.email && !isPairAccount(account.email)
                  ? `The computer on this wifi is on a different account. Sign it in with ${account.email}, or sign this ${deviceNoun()} into its account.`
                  : `The computer on this wifi is on a different account than this ${deviceNoun()}. Sign both into the same one.`}
              </Note>
            ) : noneSaid ? (
              <>
                {/* And, where this copy offers Bluetooth, the other way first, over the computer's words and their button, never between them (components/NoComputer.js NoComputerOtherWay). */}
                <NoComputerOtherWay />
                <Note tone="warn">
                  <NoComputerWords email={noComputer.email} />
                </Note>
              </>
            ) : link === 'no-answer' ? (
              <Note tone="warn">
                <UnlessPage>Open the Fractal Remote app on the computer, and check the computer is awake.</UnlessPage>
              </Note>
            ) : null}
            {/* And the download link to their inbox, under those words and
                only with them: to the account's own address, which they name. */}
            {noneSaid ? <SendLinkButton email={noComputer.email} /> : null}
            {/* Which account this is — his words: "make sure you're connected
                to your computer using and then show the user's email
                address". A computer signed in as somebody else is the
                likeliest reason nothing answers. */}
            {/* And not under "No computer is signed in with this account yet",
                which names the account already, and beside which "make sure
                you're connected" is about a computer that is not there. */}
            {/* Nor under the account warning, which names the account itself: the same email twice, one under the other (his tablet's report, 7 November 2026). So it waits for the account server's definite no (`elsewhere` false), as the website does, rather than coming up a moment before the warning takes its place. */}
            {link === 'no-answer' && account?.email && !isPairAccount(account.email) && !noneSaid && elsewhere === false ? (
              <Note>{`Make sure you’re connected to your computer using ${account.email}.`}</Note>
            ) : null}

            {/*
              The way in to getting a computer on the other end at all.

              It was a row of its own on the front of Setup, called
              "Connecting a computer", sitting between two rows about a
              computer that was already connected. It belongs here, on the
              page about the line to that computer — and it stays offered even
              once the line is up, because the second computer somebody wants
              to add is one they add on an evening when the first one works.
            */}
            {onOpenConnect ? (
              <TipCard icon={laptopIcon} label="CONNECT A COMPUTER" body="How do I connect a computer?" onPress={onOpenConnect} />
            ) : null}

            {/*
              PLAYING WITH NO INTERNET, told to the people who paid for the app.
              
              "Let's make that some kind of option in the app or to tell people
              how to do it to connect without internet and give instructions to
              people that have already unlocked it."

              The route is real and it is the only one that works in a room with
              no signal, but it was advertised in the wrong place: the website's
              signed-out screen, headed "no account, no code", where it read as
              a way around paying. It is off that screen now. This is where it
              belongs instead — behind the unlock, told to somebody who has
              already bought the thing.

              AND IT IS NOT THIS APP THAT DOES IT, which is the part that has to
              be said plainly rather than implied. Everything here goes through
              the relay, which is on the internet; there is no code in this app
              that speaks to a computer over wifi, and pretending otherwise
              would have somebody trying it on a stage. What works is the phone's
              WEB BROWSER on the computer's own page, so that is what the
              instructions say to open.

              `mayDrive` rather than `purchase.unlocked` on purpose: it also says
              yes when the store could not be reached, and a person whose signal
              is bad is exactly the person who needs to read this.
            */}
            {/*
              A card of its own, like Connect a computer, opening a page of its
              own. "Let's make the how to connect without internet its own
              button… the text on it right now is extremely small and hard to
              read, so it would be nice to have it bigger and everything on its
              own page." The words are the same; they are on page 'offline'.
            */}
            {mayDrive(purchase) ? (
              <TipCard
                icon={phoneIcon}
                label="PLAYING WITH NO INTERNET"
                body="How do I play with no internet?"
                onPress={() => setPage('offline')}
              />
            ) : null}


            {/*
              Only while there is something to try. "The Try now button is
              there and if you click it it does — I'm not sure why it's even
              there if we're already all connected." It looks for the computer
              again, which on a live link is a button that does nothing you
              can see. Said as what it does, too.
            */}
            {/* Over Bluetooth, on an iPhone whose adapter has gone, Apple's
                screen first (lib/bluetooth lookForAdapterAgain), and said
                under the button whenever the tap will open it
                (appleScreenOpens), as on the waiting screen. */}
            {link !== 'connected' ? (
              <Press
                label={throughAdapter ? (cable ? CABLE_LOOK_AGAIN : 'Look for the adapter again') : 'Look for the computer again'}
                sub={throughAdapter && opensApplesScreen() ? appleScreenOpens() : undefined}
                onPress={throughAdapter ? () => lookForAdapterAgain(onReconnect) : onReconnect}
              />
            ) : null}
          </View>

          {/*
            WHICH UNIT, when more than one computer on this account answers.
            "Instead of which computer, have it say which unit, and list the
            units online." The unit leads and its computer is the line under
            it; each phone remembers its own, so one phone can run the FM3
            while another runs the AM4. See unitChoices in relay-rules. One card per
            computer since 6 November 2026, as the sheet off the unit's name has
            them (components/UnitCard, relay-rules unitCards).
          */}
          {/* And each unit this device has reached over Bluetooth is a card of its own there (components/BluetoothUnits, 28 December 2026): one computer and one of those are two to choose from. */}
          {hosts.length > 1 || (bluetoothOffered && hosts.length + unitsOverBluetooth > 1) ? (
            <View style={{ gap: space.md }}>
              <Section>Which unit</Section>
              {conflict ? <Note tone="fault">{conflict}</Note> : null}
              {unitCards(hosts, units, chosen, unitsAsking, {
                here: unitState === 'present' ? playingOf(rigPreset, rigScene, rigSceneNames) : null,
                others,
                connected: link === 'connected' && !bluetooth
              }).map((card) => (
                <HostUnitCard
                  key={card.key}
                  /* Its computer app's version is on the card itself (components/HostUpdate HostUnitCard). */
                  card={card}
                  driven={card.name === chosen}
                  busy={switching === card.name}
                  disabled={switching !== null}
                  onPress={async () => {
                    setSwitching(card.name)
                    try {
                      await chooseHost(card.name)
                    } finally {
                      setSwitching(null)
                    }
                    setChosen(remoteChosenHost())
                    setUnits(remoteUnits())
                    setMissing(remoteMissingPick())
                  }}
                />
              ))}
              {bluetoothOffered ? (
                <BluetoothUnits
                  up={bluetooth && link === 'connected'}
                  here={bluetooth && unitState === 'present' ? playingOf(rigPreset, rigScene, rigSceneNames) : null}
                  disabled={switching !== null}
                  onPage={() => setPage('bluetooth')}
                />
              ) : null}
              {/* The pick that does not answer, grayed, with Forget. */}
              <MissingPick
                name={missing}
                onForget={() => {
                  forgetMissing()
                  setMissing(remoteMissingPick())
                }}
              />
              {/* How one you don't use comes off this list: at that computer (relay-rules notUsingOne), a link that opens to the words. */}
              {hosts.length > 1 ? <NotUsingOne /> : null}
            </View>
          ) : null}

          {/* Who this is signed in as moved to its own Account page, off the
              top of Settings: "change password" under "Phone & computer" was
              somewhere nobody would look. */}
        </>
      ) : null}

      {/* ------------------------------------------------------- bluetooth */}
      {/* The page, behind the same gate as its row on Settings, his account
          included. Its Testing tools are Justin's alone (admin), as the
          Developer pages are: Apple's 2.2 keeps test benches out of what
          customers see. */}
      {page === 'bluetooth' && mayDriveBluetooth(purchase, bluetoothAdmin) && bluetoothAllowed && bluetoothSupported() ? (
        <>
          {head('Bluetooth', 'back')}
          <BluetoothPage purchase={purchase} admin={isAdmin(account?.id)} onReport={onReportBluetooth} onOpen={setPage} onConnected={onBack} />
        </>
      ) : null}
      {/* The Bluetooth page's own pages, one button each under its steps, behind the same gate, with ‹ Bluetooth back. */}
      {page === 'bt-ways' && bluetoothOffered ? (
        <>
          {head('How to connect my Bluetooth device', 'back')}
          <BluetoothWays />
        </>
      ) : null}
      {/* The same page, look-only, off My rig's Bluetooth adapters row: open with no purchase (buyHelpHere). Back is Settings. */}
      {page === 'bt-buy' && buyHelpHere ? (
        <>
          {head(BUY_ROW, 'back')}
          <BluetoothWays lookOnly />
        </>
      ) : null}
      {page === 'bt-trouble' && bluetoothOffered ? (
        <>
          {head(troubleWay === 'cable' ? 'Troubleshooting the USB cable' : 'Troubleshooting Bluetooth', 'back')}
          <BluetoothTrouble onReport={onReportBluetooth} way={troubleWay} />
        </>
      ) : null}
      {page === 'bt-limits' && bluetoothOffered ? (
        <>
          {head('What Bluetooth can’t do', 'back')}
          <BluetoothLimits />
        </>
      ) : null}

      {/* ------------------------------------------------------- metronome */}
      {/* ------------------------------------------- connect your unit, the Pi */}
      {page === 'setup' ? (
        <>
          {head(CONNECT_ROW, 'back')}
          <ConnectWays
            open={{
              adapter: bluetoothOffered ? () => setPage('bluetooth') : null,
              cable: bluetoothOffered ? () => setPage('bluetooth') : null,
              computer: onOpenConnect || (() => setPage('link')),
              pi: () => setPage('pi')
            }}
          />
        </>
      ) : null}
      {page === 'pi' ? (
        <>
          {head(PI_TITLE, 'back')}
          <PiSetup />
        </>
      ) : null}
      {page === 'pi-trouble' ? (
        <>
          {head(PI_TROUBLE_PAGE, 'back')}
          <PiTrouble onComputerFixes={onOpenFixes || null} />
        </>
      ) : null}

      {page === 'metronome' ? (
        <>
          {head('Metronome', 'back')}
          <View style={{ gap: space.md }}>
            <Press
              label={clickSetting.on ? 'Metronome on' : 'Metronome off'}
              tone="live"
              on={clickSetting.on}
              height={TAP}
              onPress={() => changeClick({ on: !clickSetting.on })}
            />
            {/* Off, for an account offered the sound as a choice: a pick on this page is kept and starts nothing, where the volume pop-up's starts it (lib/edgeFlash offLine). Said, so the two are not mistaken for each other. */}
            {edgeChoice.offered && !clickSetting.on ? (
              <Text style={{ color: color.silkDim, fontSize: font.small, paddingHorizontal: space.sm }}>{`${SOUND_WORDS.offSettings}.`}</Text>
            ) : null}
            <Section>Where it clicks</Section>
            {/*
              NO SOUND, for an account offered it as a choice (lib/edgeFlash):
              the first of the row, as it is the first in the volume pop-up.
              Lit, nothing below it is: the place it leaves behind is the
              device, and the device is silent. The line under it is the
              volume pop-up's own for the same state (soundLine): what
              picking it gives, the light alone, or, lit with the flash
              switched off since, that nothing keeps time.
            */}
            {edgeChoice.offered ? (
              <View style={{ gap: space.xs }}>
                <Press label={SOUND_WORDS.noSound} tone="live" on={edgeChoice.quiet} onPress={() => changeSound(SOUND_OFF)} />
                <Text style={{ color: color.silkDim, fontSize: font.small, paddingHorizontal: space.sm }}>
                  {soundLine({ quiet: true, edge: edgeChoice.quiet ? edgeChoice.on : true, unit: unitCan.can, demo, noun: deviceNoun() })}
                </Text>
              </View>
            ) : null}
            {/* Only Phone where the unit's click cannot be switched: Unit and Both would click nowhere.
                It is lit then, being what clicks, and a tap on it keeps a saved Unit for when the unit can. */}
            {placesFor(unitCan.can).map((p) => (
              <View key={p.key} style={{ gap: space.xs }}>
                <Press
                  label={p.label}
                  tone="live"
                  on={!edgeChoice.quiet && placeLit(clickSetting, p.key, unitCan.can)}
                  onPress={() => (edgeChoice.offered ? changeSound(p.key) : unitCan.can ? changeClick({ where: p.key }) : null)}
                />
                <Text style={{ color: color.silkDim, fontSize: font.small, paddingHorizontal: space.sm }}>
                  {placeNote(p, { offered: edgeChoice.offered, edge: edgeChoice.on, noun: deviceNoun() })}
                </Text>
              </View>
            ))}
            {clickSaid ? <Note tone="fault">{clickSaid}</Note> : null}
            <Note tone="hint">
              {`Follows the unit’s tempo${Number.isFinite(rigBpm) ? ` (${Math.round(rigBpm)} BPM now)` : ''}.${
                /* Under No sound the line there has said what is left and what to do about the unit's own click: not "so the phone keeps time" under a phone that is silent. */
                unitCan.can ? ' The unit’s own click is the steadiest one to play to.' : edgeChoice.quiet ? '' : ` ${unitCan.why}`
              }${
                unitCan.can && clickSetting.on && clickSetting.where === 'unit' && !clickHeard
                  ? ` Until the unit says its click is on, the ${deviceNoun()} keeps time as well.`
                  : ''
              }`}
            </Note>
            {/*
              THE FLASH, AS A CHOICE (lib/edgeFlash). "On the phone have an
              option for the screen to flash somewhere like the outside edge
              of the screen." Off, the click and the tap carry on with no
              light; on with the click on the unit alone, the edge lights in
              silence. Drawn only for an account it is offered to.
            */}
            {edgeChoice.offered ? (
              <>
                <Section>{EDGE_WORDS.section}</Section>
                <Press label={edgeChoice.on ? EDGE_WORDS.on : EDGE_WORDS.off} tone="live" on={edgeChoice.on} onPress={() => setEdgeFlash(!edgeChoice.on)} />
                <Text style={{ color: color.silkDim, fontSize: font.small, paddingHorizontal: space.sm }}>
                  {`${EDGE_WORDS.note(deviceNoun())}${edgeChoice.on && unitCan.can && clickSetting.where !== 'phone' ? ` ${apartOrInStep(beatInStep)}.` : ''}`}
                </Text>
              </>
            ) : null}
            {/*
              FLASH TIMING. "The visual edge screen flash is not actually
              matching up with the sound that the phone makes." The flash now
              waits for the click by as long as this phone usually takes to
              make it, but a Bluetooth speaker or headphones take longer, and
              the phone cannot tell from here which it is playing through.
              So the flash can be moved to meet the click, by ear.
            */}
            {phoneMayClick ? (
              <>
                <Section>Flash timing</Section>
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <Press
                    label="Earlier"
                    grow
                    disabled={flashTiming <= nudgeFloor(Platform.OS)}
                    onPress={() => setFlashTiming(flashTiming - FLASH_NUDGE.step)}
                  />
                  <Press
                    label="Later"
                    grow
                    disabled={flashTiming >= FLASH_NUDGE.max}
                    onPress={() => setFlashTiming(flashTiming + FLASH_NUDGE.step)}
                  />
                </View>
                <Text style={{ color: color.silkDim, fontSize: font.small, paddingHorizontal: space.sm }}>
                  {`${flashTimingNote(flashTiming, Platform.OS)}. Flash before the click? Tap Later. After it? Tap Earlier. Bluetooth headphones usually need Later a few times.`}
                </Text>
                {flashTiming !== 0 ? <Press label="Back to standard" onPress={() => setFlashTiming(0)} /> : null}
              </>
            ) : null}
            {/*
              LINE UP THE LIGHT AND CLICK (lib/lineUp). "Will you make sure
              everything's in sync properly somehow or have a way for a user
              to calibrate". Two nudges and Tap along, for an account it is
              offered to; it draws nothing for any other.
            */}
            <LineUp setting={clickSetting} can={unitCan.can} quiet={edgeChoice.quiet} />
            {/* "Same with the watch, metronome that can beep on the watch."
                Its own switch: the wrist keeps time whichever end clicks. */}
            {Platform.OS === 'ios' && deviceKind() !== 'ipad' && watchSupported() ? (
              <>
                <Section>Apple Watch</Section>
                <Press
                  label={clickSetting.watch ? 'Tap on the watch: on' : 'Tap on the watch: off'}
                  tone="live"
                  on={clickSetting.watch}
                  onPress={() => changeClick({ watch: !clickSetting.watch })}
                />
                <Text style={{ color: color.silkDim, fontSize: font.small, paddingHorizontal: space.sm }}>
                  A tap and a tick on every beat, while the Fractal Remote app is open on the watch.
                </Text>
              </>
            ) : null}
            {/* The same switch for a Wear OS watch, on an Android phone it is open to (lib/wearHere): the wrist keeps time whichever end clicks. */}
            {Platform.OS === 'android' && wearOpen() ? (
              <>
                <Section>{WEAR_TITLE}</Section>
                <Press
                  label={clickSetting.watch ? 'Tap on the watch: on' : 'Tap on the watch: off'}
                  tone="live"
                  on={clickSetting.watch}
                  onPress={() => changeClick({ watch: !clickSetting.watch })}
                />
                <Text style={{ color: color.silkDim, fontSize: font.small, paddingHorizontal: space.sm }}>{WEAR_TAP_LINE}</Text>
              </>
            ) : null}
          </View>
        </>
      ) : null}

      {/* ------------------------------------------------------------- vp4 */}
      {page === 'vp4' && onRealVp4 ? (
        <>
          {head(VP4_SETUP.title, 'back')}
          <Vp4Setup caps={caps} firmware={firmware} />
        </>
      ) : null}

      {/* -------------------------------------------------------- messages */}
      {page === 'messages' && isAdmin(account?.id) ? (
        <>
          {head('Messages from users', 'back')}
          <MessagesTool />
        </>
      ) : null}

      {/* ----------------------------------------------------------- about */}
      {/* -------------------------------------------------------- offline */}
      {/*
        PLAYING WITH NO INTERNET, on a page of its own, one step to a card and
        at a size that can be read — see the card on Phone & computer.

        AND IT IS NOT THIS APP THAT DOES IT, which is the part that has to be
        said plainly rather than implied. Everything here goes through the
        relay, which is on the internet; there is no code in this app that
        speaks to a computer over wifi. What works is the phone's WEB BROWSER
        on the computer's own page, so that is what the steps say to open.

        Behind `mayDrive` like the card, because it is told to the people who
        paid — see the note that used to sit on the link page.
      */}
      {page === 'offline' && mayDrive(purchase) ? (
        <>
          {head('Playing with no internet', 'back')}
          {/* Where Bluetooth is offered, it first: it needs no internet at all (NO_SIGNAL_BLUETOOTH). Everywhere else, as it was. */}
          <Text style={{ color: color.silk, fontSize: font.body + 1, lineHeight: 24 }}>
            {bluetoothOffered
              ? cable
                ? CABLE_NO_SIGNAL
                : NO_SIGNAL_BLUETOOTH[bluetooth ? 'on' : 'off'](deviceNoun())
              : `No signal? Use the computer’s own page in the ${deviceNoun()}’s web browser instead.`}
          </Text>
          {bluetoothOffered && !bluetooth ? <Press label={NO_SIGNAL_BLUETOOTH.go} tone="signal" height={TAP} onPress={() => setPage('bluetooth')} /> : null}
          {bluetoothOffered ? (
            <Text style={{ color: color.silk, fontSize: font.body + 1, lineHeight: 24 }}>{NO_SIGNAL_BLUETOOTH.browser(deviceNoun())}</Text>
          ) : null}
          <View style={{ gap: space.md }}>
            <TipCard icon={sendIcon} label="1  SAME WIFI" body={`Put the ${deviceNoun()} on the same wifi as the computer.`} />
            <TipCard
              icon={laptopIcon}
              label="2  OPEN THE CODE"
              body="On the computer, open the Fractal Remote app’s Settings → Phone & computer → Playing with no internet."
            />
            <TipCard
              icon={phoneIcon}
              label="3  POINT THE CAMERA"
              body={`Point the ${deviceNoun()}’s camera at the code there — it opens in the ${deviceNoun()}’s web browser.`}
            />
            <TipCard
              icon={setupIcon}
              label="OR TYPE THE ADDRESS"
              body="The address is also in the computer’s menu bar (the system tray on Windows), to type in."
            />
          </View>
          <Text style={{ color: color.silk, fontSize: font.body + 1, lineHeight: 24 }}>
            You get the same screens, and no part of it goes near the internet.
          </Text>
          <Note size={font.body}>
            Changes made there stay in that browser, not in your account.
          </Note>
        </>
      ) : null}

      {/* -------------------------------------------------------- updating */}
      {/*
        HOW TO UPDATE THE COMPUTER APP, the page the red line on the YOUR
        COMPUTER card opens. "Change red text about updating computer to a
        link that shows instructions when tapped on how to update it."

        In the shape of Playing with no internet beside it — numbered cards,
        in type that can be read — because that is what he asked for on these
        pages. The words are lib/computer-update's (shared/computer-update.mjs),
        the same ones the browser's page draws, and each name in them is the
        computer app's own word for the thing.

        Not behind the purchase: a computer can be behind whoever is holding
        the phone.
      */}
      {page === 'updating' ? (
        <>
          {head(UPDATE_STEPS.title, 'back')}
          <Text style={{ color: color.silk, fontSize: font.body + 1, lineHeight: 24 }}>{UPDATE_STEPS.intro}</Text>
          {/*
            The address again under the step that gives it, and a tap copies
            it. In the card's narrow column it could split as "…cloud/download"
            and "s", and "/download" sends somebody to the web app instead of
            the downloads page, so both the card and the box break it only
            after the slash: the card where its line runs out
            (breakableAddress), the box always, on two lines in type no
            smaller than the page's (split). CopyAddress is the Connect a
            computer page's box, so a Mac on the same Apple account pastes it.
          */}
          <View style={{ gap: space.md }}>
            {UPDATE_STEPS.steps.map((step, i) => (
              <View key={step.label} style={{ gap: space.sm }}>
                <TipCard icon={[laptopIcon, setupIcon, sendIcon][i]} label={step.label} body={breakableAddress(step.body)} />
                {step.body.includes(DOWNLOADS_URL) ? <CopyAddress row split size={font.lead} saidSize={font.body} /> : null}
              </View>
            ))}
          </View>
          <Text style={{ color: color.silk, fontSize: font.body + 1, lineHeight: 24 }}>{UPDATE_STEPS.after}</Text>
          {/* What the computer's menu can say instead, each with the one thing to do. */}
          <View style={{ gap: space.md }}>
            {UPDATE_STEPS.ifItSays.map((entry) => (
              <Note key={entry.says} size={font.body}>
                <Text style={{ color: color.silk, fontWeight: '700' }}>{entry.says}</Text>
                {`\n${entry.body}`}
              </Note>
            ))}
          </View>
        </>
      ) : null}

      {page === 'watch' ? (
        <>
          {/* One page for both watches: on an Android phone its title, its
              note and its set-up lines are a Wear OS watch's (lib/wearHere),
              and the rows below are the same rows. */}
          {head(onWear() ? WEAR_TITLE : 'Apple Watch', 'back')}
          <View style={{ gap: space.md }}>
            <Note tone={watchPaired() ? undefined : 'fault'}>
              {onWear()
                ? watchPaired()
                  ? WEAR_PAIRED
                  : WEAR_NOT_PAIRED
                : watchPaired()
                  ? 'Fractal Remote is on your Apple Watch.'
                  : 'No Apple Watch with Fractal Remote on it is paired with this iPhone yet.'}
            </Note>

            {/* The watch's pages, which are shown and in what order: "can we
                add a way for a user to select which order their pages show up
                in on the Watch app?" and "Yes, add hiding pages." (11 November
                2026). Draws nothing until the watch has said it takes its
                pages from the phone, which only a watch from the build that
                carries it does (components/WatchPageOrder). */}
            <WatchPageOrder />
            {/* And whether its tuner stays on when its page is left: "Could we
                make out a setting? That they turn on and off?" (the same
                day). Draws nothing until the watch has said it knows how
                (components/WatchTunerStays). */}
            <WatchTunerStays />
            {/* "Why does the phone app have to stay open?" (28 December 2026). Draws nothing but on an Android phone that can keep the app going for its watch (components/WearStays). */}
            <WearStays />
            {/* "How can we diagnose this?" (28 December 2026, of a Wear OS watch that did not answer): which half of the link is silent, with nothing sent to the unit. */}
            <WatchCheck />

            <Section>What it does</Section>
            <Text style={{ color: color.silk, fontSize: font.body, lineHeight: 24 }}>
              Switch scenes, turn pedals on and off, step through presets and tune, from your wrist.
            </Text>

            <Section>Setting it up</Section>
            {(onWear() ? WEAR_SETUP : WATCH_SETUP).map((line) => (
              <Text key={line} style={{ color: color.silk, fontSize: font.body, lineHeight: 24 }}>
                {line}
              </Text>
            ))}

            <Section>Keeping it on screen</Section>
            {(onWear() ? WEAR_KEEP : WATCH_KEEP).map((line) => (
              <Text key={line} style={{ color: color.silk, fontSize: font.body, lineHeight: 24 }}>
                {line}
              </Text>
            ))}

            <Section>Using it</Section>
            {watchHow().map((line) => (
              <Text key={line} style={{ color: color.silk, fontSize: font.body, lineHeight: 24 }}>
                {line}
              </Text>
            ))}
          </View>
        </>
      ) : null}

      {page === 'siri' && siriOpen ? (
        <>
          {head(SIRI_TITLE, 'back')}
          <SiriHelp os={Platform.OS} kind={deviceKind()} native={siriNative} noun={deviceNoun()} version={Platform.Version} />
        </>
      ) : null}

      {page === 'nam-help' ? (
        <>
          {head(NAM_HELP_TITLE, 'back')}
          <NamHelp deviceName={deviceName} />
        </>
      ) : null}

      {page === 'whats-new' ? (
        <>
          {head('What’s new', 'back')}
          <WhatsNew />
        </>
      ) : null}

      {page === 'about' ? (
        <>
          {head('The small print', 'back')}
          <Text style={{ color: color.silk, fontSize: font.body, fontFamily: face }}>
            {`Fractal Remote v${APP_VERSION}`}
          </Text>

          {/*
            No "What stays at the computer" box any more. It said saving was
            refused from a phone, and saving works from the phone now (the
            computer writes it — see lib/saveViaComputer). "Update or remove
            that message."
          */}
          {/*
            Reachable from inside the app, which is the point of writing them.
            A store requires a privacy policy at a URL and the licences we ship
            under require their notices travel with the software; neither is
            satisfied by a file nobody can open from the thing it describes.
          */}
          <View style={{ gap: space.md }}>
            {/* Said in the app, not only in a file somebody would have to go
                looking for. Same string as the browser — shared/affiliation.mjs. */}
            <Note>{AFFILIATION}</Note>
            {/*
              AND WHERE HELP COMES FROM, which is never Fractal Audio. Their
              letter (18 October 2026) asks that support come through the
              developer's own channels, and nothing in the app named the
              support page until then. The line says both ways in; the row
              that opens the page is up with Updates.
            */}
            <Note>{SUPPORT_LINE}</Note>
            <Press
              label="Privacy"
              sub="What this sends, and what it never does"
              onPress={() => Linking.openURL('https://fractal.newbold.cloud/privacy.html')}
            />
            <Press
              label="Licenses"
              sub="The open-source work this is built on"
              onPress={() => Linking.openURL('https://fractal.newbold.cloud/notices.txt')}
            />
          </View>
        </>
      ) : null}
    </ScrollView>
    {/* The Colours page's Apply, floating over the bottom of the screen while
        a look is picked, and back to Play once it is on, where its Undo
        waits a moment (components/Colours). Nothing otherwise. */}
    <LookApply onApplied={onBack} />
    </EdgeBack>
  )
}

/**
 * One row of Setup: a name, one line of live status, and a way in.
 *
 * The browser's own row, in this app's materials. Each carries the one fact you
 * would have opened it to learn, so the list answers most questions without
 * anybody tapping anything.
 */
/* How the watch app gets onto a watch. It comes with this app; nothing
   separate is bought or downloaded. */
const WATCH_SETUP = [
  'It comes with Fractal Remote, and usually installs by itself.',
  'Not on your watch? In the Watch app on this iPhone, scroll to Available Apps and tap Install next to Fractal Remote.',
  'Needs watchOS 10 or later.'
]

/*
 * KEEPING IT ON THE WRIST. "It doesn't stay on very long, and then it'll
 * disappear." A watch goes back to the clock about two minutes after the
 * wrist drops, whatever the app, and dims sooner. Apple keeps both as the
 * wearer's own settings — no app may hold the screen on by itself — so the
 * help is telling him where they are.
 */
const WATCH_KEEP = [
  'Watch app on this iPhone → General → Return to Clock → Fractal Remote → Custom → After 1 hour.',
  'Watch app → Display & Brightness → turn on Always On.',
  'Display & Brightness → Wake Duration → Wake for 70 Seconds.'
]

/* The Developer pages' tools, in the order their buttons go across the top. */
const CUSTOMER_TABS = [
  { key: 'sales', label: 'Sales' },
  /* Who is on a free trial now, and how many started today, this week and this month (8 November 2026). */
  { key: 'trials', label: 'Trials' },
  { key: 'usage', label: 'People' },
  { key: 'used', label: 'What gets used' },
  { key: 'accounts', label: 'Accounts' },
  { key: 'stuck', label: 'No computer' },
  { key: 'access', label: 'Give access' }
]
const HEALTH_TABS = [
  { key: 'live', label: "What's live" },
  { key: 'works', label: 'What works' },
  { key: 'tried', label: 'Tried' }
]

/* A row of buttons across the top of a Developer page, one per tool: the one open is lit. */
function DevTabs({ tabs, on, onPick }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {tabs.map((t) => (
        <Press key={t.key} label={t.label} tone="signal" on={t.key === on} height={40} style={{ paddingHorizontal: space.md }} onPress={() => onPick(t.key)} />
      ))}
    </View>
  )
}

function SetupRow({ title, status, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={status ? `${title}, ${status}` : title}
      onPress={() => {
        tick()
        onPress()
      }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: TAP + 8,
        paddingHorizontal: space.md,
        paddingVertical: space.md,
        borderBottomWidth: 1,
        borderBottomColor: color.glassRim,
        backgroundColor: pressed ? color.glassFillHi : 'transparent'
      })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: color.silk, fontSize: font.lead, fontWeight: '600' }}>{title}</Text>
        {/* Green, like the browser's: each of these is a live answer rather
            than small print, and `ok` is already what both apps use for a
            thing said in words they are sure of. */}
        {status ? (
          <Text numberOfLines={1} style={{ color: color.ok, fontSize: font.small }}>
            {status}
          </Text>
        ) : null}
      </View>
      <Text style={{ color: color.silkFaint, fontSize: font.lead }}>›</Text>
    </Pressable>
  )
}

/**
 * How big the stage tiles are.
 *
 * Five steps, the browser's own, because they are about a thumb rather than
 * about a window: Smallest is for somebody who wants the whole rig on one
 * screen and Largest for somebody playing in the dark. Kept under the same key
 * as the browser's, so a phone and a laptop on one account agree.
 */
/**
 * Stage tiles: a stepper and a tick box, the same two controls as the browser.
 *
 * "Update the mobile app's tile size screen to look like this with the +/-
 * buttons instead of the tab buttons."
 *
 * Five buttons in a wrapping row said five things at once and took two lines
 * to do it. A stepper says the one thing that matters — what it is set to
 * now — and the two ways to change it sit either side of the answer.
 *
 * FIT IS A TICK BOX UNDER IT, NOT A SIXTH STEP, because it is not a size: it
 * is the screen deciding instead of you. While it is on the stepper reads
 * "Fit to screen" and its buttons go quiet, which is the honest way to show a
 * control whose value is being overridden — greying them says "not now"
 * where hiding them would say "never".
 *
 * On out of the box. It is the right answer for everybody who has not got an
 * opinion yet, which is everybody on the first launch.
 */
function TileSize({ onScrollLock }) {
  useStored()
  const now = loadSize(sync)
  const fit = loadFit(sync, true)
  const icons = loadIcons(sync)
  const bigFour = loadBigFour(sync)
  /* The preset's name at the bottom of Play (lib/presetPlace): his account until he says. */
  const presetPlaceOpen = usePresetPlaceOpen()
  const presetBottom = loadPresetBottom(sync)
  /* The Duo's extras and their switch are his account's, on an iPhone only (lib/duoExtras). */
  const duoMine = useBluetoothAdmin() && Platform.OS === 'ios' && deviceKind() !== 'ipad'
  const duoExtras = loadDuoExtras(sync)
  const layout = loadSceneLayout(sync)
  const step = (by) => saveSize(clampSize(now + by), sync)
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Press
          label="−"
          accessibilityLabel="Smaller tiles"
          height={TAP}
          disabled={fit || now <= 0}
          style={{ paddingHorizontal: space.lg }}
          onPress={() => step(-1)}
        />
        <Text
          style={{
            flex: 1,
            textAlign: 'center',
            color: color.silk,
            fontSize: font.lead,
            fontWeight: '700'
          }}
        >
          {fit ? 'Fit to screen' : SIZES[now]?.name || SIZES[0].name}
        </Text>
        <Press
          label="+"
          accessibilityLabel="Bigger tiles"
          height={TAP}
          disabled={fit || now >= SIZES.length - 1}
          style={{ paddingHorizontal: space.lg }}
          onPress={() => step(1)}
        />
      </View>
      <Note>
        Bigger is easier to hit without looking; smaller fits more on screen.
      </Note>
      <Choice
        on={fit}
        label="Fit everything on one screen"
        sub="The whole rig on one screen, no scrolling. Overrides the size above."
        onPress={() => saveFit(!fit, sync)}
      />
      {/* "If we can make that a setting, the user can change in settings as well" (lib/bigFour). */}
      <Choice on={bigFour} label={BIG_FOUR_LABEL} sub={BIG_FOUR_SUB} onPress={() => saveBigFour(!bigFour, sync)} />
      {presetPlaceOpen ? <Choice on={presetBottom} label={PRESET_PLACE_LABEL} sub={PRESET_PLACE_SUB} onPress={() => savePresetBottom(!presetBottom, sync)} /> : null}
      {duoMine ? <Choice on={duoExtras} label={DUO_EXTRAS_LABEL} sub={DUO_EXTRAS_SUB} onPress={() => saveDuoExtras(!duoExtras, sync)} /> : null}
      {/* Each of the other Duo extras has a switch of its own, so he can compare with and without. */}
      {duoMine ? DUO_EXTRAS.filter((x) => x.name !== 'open').map((x) => <Choice key={x.name} on={loadDuoExtra(x.name, sync)} label={x.label} sub={x.sub} onPress={() => saveDuoExtra(x.name, !loadDuoExtra(x.name, sync), sync)} />) : null}
      {/* "Is it something that could be turned on and off?" */}
      <Choice
        on={icons}
        label="Show effect pictures"
        sub="A small picture on each effect, like a flame for drive."
        onPress={() => saveIcons(!icons, sync)}
      />
      {/*
        WHERE THE SCENES SIT. "Make an option in settings to select on the left
        side one, two, three, four for the scenes, and on the right side five,
        six, seven, eight, instead of them just going across like a snake."
        One choice of four, not four boxes: only one of them can be true.
      */}
      <Section>Scene layout</Section>
      {SCENE_LAYOUTS.map((l) => (
        <Choice
          key={l.id}
          role="radio"
          on={layout === l.id}
          label={l.name}
          sub={l.sub}
          onPress={() => saveSceneLayout(l.id, sync)}
        />
      ))}
      {layout === 'mine' ? <ArrangeScenes onScrollLock={onScrollLock} /> : null}
    </View>
  )
}

/**
 * ARRANGE SCENES, for "My own order".
 *
 * "And actually, can you make it so you can grab and drop the scenes wherever
 * you want them on the screen? Because that would be cool." Here rather than
 * on Play, so a mis-drag mid-song cannot happen. One order for every preset;
 * a preset with fewer scenes keeps the ones it has in the same order, and
 * gigSize mends the rest.
 */
function ArrangeScenes({ onScrollLock }) {
  const order = loadSceneOrder(sync)
  return (
    <View style={{ gap: space.md }}>
      <Section>Arrange scenes</Section>
      <Note>Tap two scenes to swap them, or drag one onto another. Used for every preset.</Note>
      <SceneArrange order={order} onChange={(next) => saveSceneOrder(next, sync)} onScrollLock={onScrollLock} />
      <Press label="Put them back in order" onPress={() => saveSceneOrder([0, 1, 2, 3, 4, 5, 6, 7], sync)} />
    </View>
  )
}

/*
 * A tick box row's least height is its label and one line of its sentence
 * under it: about 42 on an iPhone at the usual text size, under a thumb's 44.
 * Two points more above and below reach it, and never the row beside it,
 * which is 12 away.
 */
const CHOICE_SLOP = { top: 2, bottom: 2 }

/**
 * A tick box with a sentence under it.
 *
 * The browser has a real checkbox and this end has none, so it is drawn:
 * a square that fills when it is on, the way the one on the computer does.
 * `accessibilityRole` is checkbox rather than button, because that is what it
 * is — a screen reader should say "checked", not "selected".
 */
function Choice({ on, label, sub, onPress, role = 'checkbox' }) {
  return (
    <Pressable
      accessibilityRole={role}
      hitSlop={CHOICE_SLOP}
      accessibilityState={{ checked: !!on }}
      accessibilityLabel={label}
      onPress={() => {
        tick()
        onPress?.()
      }}
      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}
    >
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: radius.sm,
          borderWidth: on ? 0 : 1,
          borderColor: color.glassRim,
          backgroundColor: on ? color.signal : color.panel,
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        {on ? (
          <Text style={{ color: color.onSignal, fontSize: font.body, fontWeight: '700' }}>✓</Text>
        ) : null}
      </View>
      <View style={{ flex: 1, gap: space.xs }}>
        <Text style={{ color: color.silk, fontSize: font.body }}>{label}</Text>
        <Text style={{ color: color.silkDim, fontSize: font.small, lineHeight: font.small * 1.5 }}>
          {sub}
        </Text>
      </View>
    </Pressable>
  )
}

function Section({ children }) {
  return (
    <Text
      accessibilityRole="header"
      style={{
        color: color.silkFaint,
        fontSize: font.micro,
        letterSpacing: 1.5,
        textTransform: 'uppercase'
      }}
    >
      {children}
    </Text>
  )
}

/**
 * What deleting the account does to the full version, by where it came from
 * (RevenueCat's store name; see purchases.js, unlockedFrom). A store purchase
 * stays with the Apple ID or Google account that paid; a website purchase and
 * a gift belong to the account, and go with it. Said without naming the
 * website, as the phone's other words about paying are (Apple 3.1.3).
 */
const deleteCosts = (from) => {
  const mine = Platform.OS === 'ios' ? 'Apple ID' : 'Google account'
  if (['RC_BILLING', 'STRIPE', 'PADDLE'].includes(from)) {
    return `Your full version belongs to this account, not to your ${mine}, so deleting the account gives it up for good: Restore can’t bring it back.`
  }
  if (from === 'PROMOTIONAL') {
    return 'The full version was given to this account, so deleting the account gives it up for good.'
  }
  /* Not known yet, or not known at all: both ways, rather than the store's
     promise to somebody it may not be true for. */
  if (!from) {
    return `If you paid for the full version with your ${mine}, it stays with your ${mine}, and Restore a purchase brings it back on a new account. If it came to this account any other way, deleting the account gives it up for good.`
  }
  /* Bought through the other phone's store: said without naming it, which
     an iPhone may not do (Apple 2.3.10). */
  const here = Platform.OS === 'ios' ? ['APP_STORE', 'MAC_APP_STORE'] : ['PLAY_STORE']
  if (!here.includes(from)) {
    return 'The full version you bought stays with the store account you paid with. Restore a purchase on the phone or tablet you bought it on brings it back on a new account.'
  }
  return `The full version you bought stays with your ${mine}. Restore a purchase brings it back on a new account.`
}

/** A heading and the rows under it: one group of Settings, closed until tapped.
 *
 * "Make it so each section under the settings menu is collapsible and
 * collapse by default. For example My rigs, Help, About, Play screen"
 * (Justin, 29 October 2026). So the front of Settings is the account and a
 * short list of headings, each saying in a line what is inside it, or what
 * matters from it (`hint`): My rig says how the unit is connected, About the
 * version, or that an update is ready, so nothing that wants seeing is
 * folded away unseen. Tapping a heading opens it; tapping it again closes
 * it. Said open or closed to a screen reader.
 *
 * FROSTED GLASS (lib/glass): the whole group is one card of glass, its
 * heading clear on it and pressed in the glass's own press, so the open rows
 * sit inside the card with it. The card's rim is a ring drawn inside it, so
 * nothing moves, and it cuts the rows to its corner. In Classic it is the
 * plain stack it was (GlassCard `bare`).
 */
/* Between the cards on the front of Settings: each still its own card with its own rim, a thumb's sliver apart. */
const FRONT_GAP = space.sm

function Group({ title, hint, children }) {
  const [open, setOpen] = useState(() => OPEN_GROUPS.has(title))
  const toggle = () => {
    tick()
    if (open) OPEN_GROUPS.delete(title)
    else OPEN_GROUPS.add(title)
    setOpen(!open)
  }
  return (
    <GlassCard clip bare>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={open || !hint ? title : `${title}, ${hint}`}
        onPress={toggle}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
          minHeight: TAP + 8,
          paddingHorizontal: space.md,
          paddingVertical: space.md,
          borderRadius: radius.card,
          /* In Classic the heading is the panel it was, the group having no card. */
          backgroundColor: pressed ? color.glassFillHi : classic() ? color.panel : 'transparent'
        })}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text accessibilityRole="header" style={{ color: color.silk, fontSize: font.lead, fontWeight: '700' }}>
            {title}
          </Text>
          {hint && !open ? (
            <Text numberOfLines={1} style={{ color: color.ok, fontSize: font.small }}>
              {hint}
            </Text>
          ) : null}
        </View>
        {/* The row's own chevron, turned down when the group is open. */}
        <Text style={{ color: color.silkFaint, fontSize: font.lead, transform: [{ rotate: open ? '90deg' : '0deg' }] }}>›</Text>
      </Pressable>
      {open ? <View style={{ gap: 0, paddingLeft: space.sm }}>{children}</View> : null}
    </GlassCard>
  )
}

/*
 * Which groups are open, for as long as the app runs: back in Settings, a
 * group opened a minute ago is still open. Every launch starts them closed.
 */
const OPEN_GROUPS = new Set()

/**
 * Who this is, at the top of Settings: the account, and whether the app is
 * the full version. Tapping it opens the Account page — signing in and out,
 * the password, unlocking or restoring a purchase.
 */
/*
 * The account line for a sign-in the phone holds and the account service
 * has not vouched for, said in place of the password and account options it
 * cannot offer: no signal at a gig, most often. See `kept` in Settings.
 *
 * NOT "NO INTERNET". It said that for a day, but the account service says
 * nobody with a signal too: in an outage, and for the minute after the
 * signal comes back while supabase-js holds on to its failed renewal. A
 * customer on working wifi was told they had no internet. What is true in
 * every one of those is that the account cannot be reached.
 */
const KEPT_OFFLINE = 'Can’t reach your account now. Password and account options come back when it can.'
/* My rig's row for the look-only How to connect page (buyHelpHere), where the Bluetooth row is not. */
const BUY_ROW = 'Bluetooth adapters'
const BUY_ROW_STATUS = 'What to buy and how it plugs in'

/*
 * `email` is the account service's, or the one kept on the phone while it
 * has not vouched for it (`offline`), which is up at once rather than after
 * "Checking…": with no signal the service takes up to twenty-five seconds to
 * say nothing. A card of glass on the page, its border the glass's rim.
 */
function AccountCard({ asked, email, offline, paired, unlocked, trialWord = null, demo, onPress }) {
  const who = email || (!asked ? 'Checking…' : paired ? 'Paired, no account' : 'Not signed in')
  const said = demo ? 'Demo' : unlocked ? 'Full version' : 'Not unlocked yet'
  /* A free trial running says its days (shared/trial-words.mjs), where it would say Not unlocked yet. */
  const what = !demo && !unlocked && trialWord ? trialWord : said
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Account, ${who}, ${what}`}
      onPress={() => {
        tick()
        onPress()
      }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        padding: space.md,
        borderWidth: 1,
        ...glassCard({ bordered: true, pressed })
      })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={1} ellipsizeMode="middle" style={{ color: email ? color.silk : color.signal, fontSize: font.lead, fontWeight: '600' }}>
          {who}
        </Text>
        <Text numberOfLines={1} style={{ color: color.ok, fontSize: font.small }}>
          {`${what} · v${APP_VERSION}`}
        </Text>
        {/* Said on the card, so Delete account is found from the first page
            of Settings rather than guessed at (Apple 5.1.1(v)). Not for a
            sign-in only the phone vouches for: none of that works offline. */}
        {email ? (
          <Text numberOfLines={offline && asked ? 2 : 1} style={{ color: color.silkDim, fontSize: font.micro }}>
            {offline ? (asked ? KEPT_OFFLINE : 'Checking…') : ACCOUNT_LINE}
          </Text>
        ) : null}
      </View>
      <Text style={{ color: color.silkFaint, fontSize: font.lead }}>›</Text>
    </Pressable>
  )
}

/**
 * Light, dark, or the handset's own setting.
 *
 * Auto first, then Light and Dark. Dark is the default since 18 October
 * 2026 ("Can we make the default dark mode on the app?"): the stage is dark,
 * and a phone set to light came up on the paper theme there. Auto still
 * follows the handset for anybody who picks it.
 */
function Appearance() {
  const [mode, setLocal] = useState(getMode())
  const LABEL = { auto: 'Auto', light: 'Light', dark: 'Dark' }
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      {MODES.map((m) => (
        <Press
          key={m}
          grow
          label={LABEL[m]}
          tone="signal"
          on={m === mode}
          height={TAP}
          onPress={() => {
            setMode(m, sync)
            setLocal(m)
          }}
        />
      ))}
    </View>
  )
}

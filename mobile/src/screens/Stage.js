import { cloneElement, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Image, PixelRatio, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useKeepAwake } from 'expo-keep-awake'

import { color, font, radius, space, TAP } from '../lib/theme'
import { bandTop, pedalName, tileWidth as tileWidthIn } from '../lib/tileGrid'
import { BIG_FOUR_ACROSS, bigFourOn, bigFourTile, loadBigFour } from '../lib/bigFour'
import { squeezeKey, squeezeNow } from '../lib/fitSqueeze'
import { SOURCE_SAID, songBig, showsSwitches, bigDrawn, columnEven, crampKey, listCramps, columnTiles, columnWidth, listFor, listResizes, loadCount, loadListWidth, loadPlace, loadSource, loadView, postureOf, presetCols, presetColumn, presetTall, presetsLow, roomUnder, showsPedals, showsPresets, showsScenes, tilesFor, viewDrawn } from '../lib/playView'
import { notePlayPosture, usePlayViews } from '../lib/usePlayViews'
import { loadPresetBottom } from '../lib/presetPlace'
import FootswitchMirror from '../components/FootswitchMirror'
import { layoutsFor, loadLayout, pagesFor, rowsFor, saveLayout, switchCount } from '../lib/footswitchMirror'
import { usePresetPlaceOpen } from '../lib/usePresetPlace'
import PresetTiles from '../components/PresetTiles'
import PresetList from '../components/PresetList'
import ListLine from '../components/ListLine'
import { together } from '../lib/name-fit'
import { firstFrame } from '../lib/screenShape'
import { hostConflict, remoteChosenHost, remoteHosts } from '../lib/relay'
import { idOf, presetLabel, sameBlock, sceneShape, slotCount, slotLabel, stepSlot, vp4Here } from '../lib/device'
import { VP4_ON_OFF_UNKNOWN, vp4StepWords } from '../lib/vp4-safety'
import { BOOST, boostLabel, boostWord, pedalBoost, pedalUnit } from '../lib/am4-boost'
import {
  applySong,
  listsFor,
  marksFor,
  nextWords,
  orderFor,
  positionIn,
  previousWords,
  songFor,
  sourceFor,
  sourceLabel,
  stepTarget
} from '../lib/lists'
import { sync, useStored } from '../lib/store'
import { nameOf, useNamesHeard } from '../lib/presetNames'
import { useNameCheck } from '../lib/nameCheckHere'
import { lastKnown } from '../lib/lastKnown'
import { setPlayHands } from '../lib/playHands'
import { SIZES, loadFit, loadIcons, loadSceneLayout, loadSceneOrder, loadSize, sceneOrderFor } from '../lib/gigSize'
import { PAGE_MAX, fitWide, foldInset, pageRow, playShape } from '../lib/playShape'
import { linedName, linedOn, linedPlan, linedRowsTall, linedTile } from '../lib/linedPlay'
import { bigTilesOn, gridWide, halfPlan, steadyPlan, tilePlan } from '../lib/squarePlay'
import { foldSeam } from '../lib/foldSeam'
import { sidewaysPlan } from '../lib/sidewaysPlay'
import { sayPlayHead, setPlayHeadHold } from '../lib/playHead'
import { HOLD_FOR_KNOBS, panelLane } from '../lib/twoSides'
import { HOLD_FOR_QUICK_EDIT, POP_CHANNEL_TALL, popKnobsFor } from '../lib/holdPop'
import BlockSide from '../components/BlockSide'
import { titled } from '../lib/blockTitle'
import HeldCapture from '../components/HeldCapture'
import { AmpSwapDoor, useAmpSwap } from '../components/AmpToNam'
import { logDebug } from '../lib/debugLog'
import { fire } from '../lib/tapped'
import { SwapBlockDoor, useSwapDoor } from '../components/SwapBlock'
import { besideChange } from '../components/PanelDoors'
import AmpOnOff, { useAmpOnOff } from '../components/AmpOnOff'
import PopKnobs from '../components/PopKnobs'
import { popStaysOpen } from '../lib/popNow'
import { KNOBS_NOTE, STORY_NOTE } from '../lib/gearNow'
import { CAPTURES_NOTE, popSavedDoes, SAVED_NOTE, saySaved } from '../lib/popSaved'
import { sheetsUp } from '../lib/sheetsUp'
import { usePopNow } from '../lib/usePopNow'
import { useSlimCard } from '../lib/useSlimCard'
import { Tone3000Door, Tone3000InPop, useTone3000Door } from '../components/Tone3000Quick'
import StageView from '../components/StageView'
import LaptopView from '../components/LaptopView'
import { LAPTOP_FOOT } from '../lib/duoLaptop'
import { setlistOn } from '../lib/songNotes'
import {
  arrivedCurrent,
  clearError,
  loadPreset,
  readAhead,
  refreshAll,
  awayNow,
  boostKey,
  rereadSceneNames,
  sayFault,
  songLate,
  tapBoost,
  tapTempo,
  useRig,
  writeBypass,
  writeChannel,
  writeScene,
  writeTempo,
  writeTuner
} from '../lib/rig'
import { useDemoUnit } from '../lib/demo'
import { coachSeen, markCoach, markWatchTip, turnTaken, watchTipSeen } from '../lib/coach'
import { nope, thud } from '../lib/feedback'
import { blockColor } from '../lib/blockColors'
import { blockIcon, blockIconOwn } from '../lib/blockIcons'
/*
 * The pictures, cut out of Justin's own mockup of this screen. Assets rather
 * than an icon font on purpose: a font is native code, and native code costs a
 * build — see mobile/assets/icons. These are white in the file and tinted
 * wherever they land.
 */
import chevronIcon from '../../assets/icons/chevron.png'
import chainIcon from '../../assets/icons/chain.png'
import editIcon from '../../assets/icons/edit.png'
import tempoIcon from '../../assets/icons/tempo.png'
import tunerIcon from '../../assets/icons/tuner.png'
import { sceneColor } from '../lib/sceneColors'
import { sceneTileName } from '../lib/sceneTileName'
import { presetTag } from '../lib/colourPage'
import { tagEdge } from '../components/PresetTag'
import { shortBlock } from '../lib/shortName'
import { useWatchBridge, watchHow, watchPaired } from '../lib/watchBridge'
import { TUNER_HOLD_HINT, TUNER_HOLD_SAYS } from '../lib/tunerWhere'
import { useTunerHold, useTunerWhere } from '../lib/tunerWhereHere'
import { WEAR_TIP_TITLE, onWear } from '../lib/wearHere'
import { useSiriPlay } from '../lib/siri'
import { findLooper } from '../lib/looper'
import UnlockOffer from '../components/UnlockOffer'
import TrialLine from '../components/TrialLine'
import DemoTrialNudge from '../components/DemoTrialNudge'
import Vp4DemoNote from '../components/Vp4DemoNote'
import OnlyOnThisPhone from '../components/OnlyOnThisPhone'
import ColoursNotice from '../components/ColoursNotice'
import Toast, { useStillNews } from '../components/Toast'
import { droppedLeft, faultLeft } from '../lib/fault-rule'
import { overBluetooth } from '../lib/bleSwitch'
import { VP4_OVER_BLUETOOTH } from '../lib/bluetooth-gear'
import { NOT_CONNECTED, missingPickCard, unitElsewhereCard } from '../lib/relay-rules'
import { chooseHost, keepThisOne, watchUnits } from '../lib/link'
import ComputerCard from '../components/ComputerCard'
import Note from '../components/Note'
import { useSaveAfterGet } from '../components/SaveAfterGet'
import NoComputerWords from '../components/NoComputer'
import UnlessPage from '../components/UnlessPage'
import SendLinkButton from '../components/SendLinkButton'
import { fixById, fixFor } from '../lib/troubleshooting'
import Press from '../components/Press'
import { CHAIN_TAP_SLOP } from '../lib/chainTap'
import { chainTapOnPlay } from '../lib/chainTapHere'
import { PRESET_HOLD, heldSceneNow, presetHoldHere, sceneHoldHere } from '../lib/playHolds'
import { renameOnPlayHere } from '../lib/playHoldsHere'
import { usePlayHolds } from '../lib/usePlayHolds'
import SceneHold from '../components/SceneHold'
import PresetHold from '../components/PresetHold'
import { MORE_ROWS } from '../lib/editMore'
import { askQuickBuild, quickBuildHere } from '../lib/quickBuild'
import { useQuickBuild } from '../lib/useQuickBuild'
import { QUICK_BUILD_SUB, QUICK_BUILD_TITLE, isBareChain } from '../lib/starter-chains'
import TempoDot from '../components/TempoDot'
import Tile from '../components/Tile'
import Coach from '../components/Coach'
import Looper from '../components/Looper'
import { NowPlayingCard } from '../components/SentCard'
import Sheet from '../components/Sheet'
import TempoBox from '../components/TempoBox'
import { tempoRange } from '../lib/tempo'
import Tuner from '../components/Tuner'
import ChainWait, { ChainUpdating, useChain } from '../components/ChainWait'
import { deviceNoun } from '../lib/device-word'
/* Play's words, the browser's too (shared/play-words.mjs). */
import { ALL_PRESETS, CHAIN_EMPTY, CHAIN_OUT_OF_DATE, HOLD_FOR_CHANNELS, REFRESH_NAMES, REFRESH_NAMES_SAID_MS, chainHeading, presetLine } from '../lib/play-words'

/* Hoisted: a selector rebuilt each render re-reads the store on every notify. */
const ofPreset = (s) => s.preset
const ofBlocks = (s) => s.blocks
const ofAllBlocks = (s) => s.allBlocks
const ofScene = (s) => s.sceneIndex
const ofSceneNames = (s) => s.sceneNames
const ofCaps = (s) => s.capabilities
const ofChain = (s) => s.chain
const ofTunerOn = (s) => s.tunerOn
const ofTuning = (s) => s.tuning
const ofBpm = (s) => s.bpm
const ofError = (s) => s.error
const ofErrorLink = (s) => s.errorLink
const ofDropped = (s) => s.dropped
const ofDroppedAt = (s) => s.droppedAt
const ofFaultAt = (s) => s.faultAt
const ofSlug = (s) => s.deviceSlug
const ofBoost = (s) => s.boost
const ofLastUnit = (s) => s.lastUnit
const ofUnit = (s) => s.unit
/*
 * Play as it was last drawn, kept while the app runs: { width, window, shape },
 * the width Play measured, how wide the window said it was at that moment,
 * and the shape it was drawn in (lib/playShape's `was`, so a line Play was
 * inside the gap of is remembered across a return too). Play is drawn afresh
 * every time it comes back (from Setlists, Settings, Edit), and its first
 * frame is drawn before it can be measured: from this while the window is the
 * width it was (lib/screenShape firstFrame), rather than a phone's shape for
 * a frame on an iPad or a Duo opened. null until Play has been drawn once in
 * this run of the app.
 */
let lastPlay = null
/* No extra padding on either side: every shape but the spread one. */
const NO_FOLD = { left: 0, right: 0 }
const NO_TILES = Object.freeze({ numbers: [], source: 'around', fell: false })
/** The presets wearing the colour tag preset `n` wears; every tagged preset where it wears none (lib/playView tilesFor). */
function sameColourAs(n, slots) {
  const mine = Number.isInteger(n) ? presetTag(n) : null
  const out = []
  for (let i = 0; i < slots; i++) {
    const tag = presetTag(i)
    if (tag && (!mine || tag === mine)) out.push(i)
  }
  return out
}
/* The chain where Play's view leaves the pedals out (lib/playView): kept in the tree, so nothing it holds is unmounted, and given no room. */
const HIDDEN = { display: 'none' }
/* Lined up (lib/linedPlay): each half's heading is this tall, so the two grids start level. */
const LANE_HEAD = 18
/* The two halves side by side, the fold's gap between them; and each half, its heading over its grid. */
const LANES = { flexDirection: 'row', gap: space.xl, alignItems: 'flex-start' }
/*
 * Each half is given its width (laneRow, worked out from Play's own width),
 * never flex: 1 to share out. On an iPad Pro on its side (7 November 2026)
 * flex: 1 gave the scenes 661 points and the chain 463, so the chain's
 * 277-point pedals went one to a row and ran off the bottom. Play's first
 * frame is always stacked (its height is not known yet, so it cannot line
 * up), and these same two Views are laid out one under the other in it;
 * Yoga keeps that frame's flex basis on each (their heights, 314 and 116),
 * flex: 1 never works a basis out again, and grow then adds half of what is
 * left to each. A width is the one basis Yoga works out on every pass, so
 * both halves are laneRow, the row their tiles were sized from. Grow and
 * shrink stay on, never flex: for the frame between a turn or a split-view
 * drag and the next layout, laneRow is the old width, and the two equal
 * bases stretch or shrink together into the row instead of one running off
 * it. (Checked against React Native 0.86's own Yoga, built and run on the
 * iPad's numbers: flex: 1 gives 661 and 463, a width gives 562 and 562.)
 */
const LANE = { flexGrow: 1, flexShrink: 1, gap: space.sm }
const LANE_HEADING = { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: LANE_HEAD }
/* Filling the screen (lib/squarePlay): side by side, the two grids centred in the row, which they reach across but for a point or two of rounding; one over the other, each grid centred under its heading. */
const LANES_FILL = { ...LANES, justifyContent: 'center' }
/* With a block's knobs where the scenes were: the panel from the page's left edge, the blocks after it, where they were (lib/twoSides panelLane). */
const LANES_KNOBS = { ...LANES, justifyContent: 'flex-start' }
/* The panel's own frame: a card, so it reads as one thing beside the blocks. */
const KNOBS_BOX = { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.card, overflow: 'hidden' }
const FILL_LANE = { gap: space.sm }
const CENTRED = { alignSelf: 'center' }
/* The least a scene's or a pedal's side may be in the column beside a block's knobs, where the scenes sit over the pedals (`laneStack`). */
const LANE_LEAST = 56
/** That column: the scenes over the pedals, `wide` across. Off, its children as they are, side by side in the lanes' own row. */
function LaneStack({ on, wide, gap, keep = false, children }) {
  /* `keep`: always one View, its style the only thing that moves, so a plan that flips between side by side and one over the other never throws the lanes and their tiles away (a press held through it would be lost). Off, it is a row as the lanes' own row is (LANES). */
  if (keep) return <View style={on ? { width: wide, gap } : LANES}>{children}</View>
  return on ? <View style={{ width: wide, gap }}>{children}</View> : children
}
/* The least width of a grid of tiles with the chain's hold line beside its heading. */
const HOLD_LINE_ROOM = 320
/* On a phone held on its side: how tall the preset's row and the five buttons are (a thumb's 44), and the gap over, under and between Play's parts there. */
const LOW_HEAD = 44
const LOW_GAP = space.sm
/* Play's page there, opened up (its own row, the fold's padding added where it is drawn) and in a half: the page's own, with LOW_GAP over, under and between. */
const LOW_PAGE_WIDE = { width: '100%', maxWidth: PAGE_MAX, alignSelf: 'center', paddingTop: LOW_GAP, gap: LOW_GAP, paddingBottom: LOW_GAP }
const LOW_PAGE = { padding: space.lg, paddingTop: LOW_GAP, gap: LOW_GAP, paddingBottom: LOW_GAP }
/* The mark over the preset's row there: no height, and the page's gap under it taken back, so it moves nothing. */
const LOW_MARK = { height: 0, marginBottom: -LOW_GAP }
/* The strip of buttons there: less over and under them, laid over the strip's own style. */
const LOW_STRIP = { paddingTop: space.xs, paddingBottom: LOW_GAP }
/* The two halves there, each grid in the middle of its own half. */
const LANES_LOW = { ...LANES, justifyContent: 'space-around' }
/* What sits round the pedals, measured (`round`, in Stage): a measure that changes more than this many times, with less than this long between changes, only ever grows from there. */
const ROUND_MOVES = 6
const ROUND_QUIET_MS = 1000
/* The raw words a computer with nothing plugged in answers every unit read with (ForgeFX, registryCore). */
const NO_DEVICE = /no fractal device found/i
/* The fault for the card at the top, but not those words while Play says where the unit is instead. */
const noDevice = (fault, where) => (where && NO_DEVICE.test(String(fault)) ? null : fault)

/**
 * The stand, not the bench.
 *
 * Nothing here designs anything. On stage you need to know what preset you're
 * on, get to the next one, switch scenes, turn a block off, and check you're in
 * tune — with targets big enough to hit without looking closely, on a phone, in
 * the dark, possibly mid-song.
 *
 * Everything the desktop app can do and this cannot is deliberate. A generate
 * button within reach of a stage tap is a hazard, and saving to a slot is
 * refused by the Mac anyway.
 */

export default function Stage({
  onOpenPresets,
  onOpenSetlists,
  onOpenEdit,
  onOpenFix,
  /* Report a Bluetooth problem, with the fault's words: App's own, through the Bluetooth page's gate, or null. */
  onReport = null,
  onUnlock,
  onAccount,
  /* Settings → Colors, which the colours' one-time line opens when pressed (components/ColoursNotice). */
  onOpenColours,
  /* Edit, with Edit chain already open: what a tap on the CHAIN heading does (lib/chainTap). App's, and null wherever Edit does not open. */
  onEditChain = null,
  /*
   * PLAY ON ONE SIDE OF A WINDOW SHOWING TWO (components/Sides, lib/
   * twoSides): the buttons fixed to the bottom whatever the row, and no
   * fold padding (lib/playShape `inSide`). False on every phone.
   */
  inSide = false,
  /*
   * A PHONE HELD ON ITS SIDE (lib/twoSides phoneSidewaysOn; App asks it, for
   * his account until features PHONE_SIDEWAYS_FOR_EVERYONE): "let's split
   * the screen in half kind of like the iPhone duo ... instead of just
   * stretching everything", and "make the icons more square looking instead
   * of stretched" (Justin, 10 November 2026). There Play is two halves of
   * SQUARE tiles (lib/sidewaysPlay): the scenes on the left and the chain
   * on the right with Play alone, the scenes over the chain in a half
   * beside a tool; its preset and Setlists in one short row, or up in the
   * app's top bar where that buys bigger squares; and Previous, Tuner,
   * Edit, Tap and Next in one row along the bottom. False on every phone
   * held upright, every tablet and every other account, and there every
   * line below draws what it always drew: each thing it changes is its own
   * `low` branch beside the one that was there.
   */
  low = false,
  /*
   * ONE HALF OF THE iPHONE DUO HELD UPRIGHT (lib/duoStack; App's `stacked`,
   * with a tool on the other half): "Need to make it more like an iPad view
   * on the top type screen" (Justin, 23 December 2026, of a picture with the
   * pedals cut off under two rows of buttons). A half there is as wide as a
   * small iPad and about 330 points tall, so Play is an iPad's on its side:
   * the scenes on the left, the pedals on the right, filling the room with
   * nothing to scroll (lib/squarePlay halfPlan), the
   * six buttons in one short row, and the preset's name up in the app's top
   * bar (lib/playHead). False everywhere else.
   */
  stacked = false,
  /*
   * AND WHETHER ANYBODY CAN SEE IT. False while a tool fills the window and
   * Play is kept beside it at no width: then the quick tip, the colours line
   * and the demo's nudge wait for Play to be back, and the Apple Watch's
   * pages go down as they do when Play is not open. (The watch's own
   * one-time tip is not held: it comes once, the first time a paired watch
   * is seen from here, which is at a launch on Play.) The screen stays
   * awake, and App tells Siri Play is elsewhere. True everywhere Play is
   * drawn.
   */
  awake = true,
  /*
   * AND WHETHER THE TUNER IS IN THE SIDE BESIDE PLAY (lib/twoSides, step 3).
   * Then it is not drawn over everything here as well: the side has it.
   * False on every phone, where the tuner covers the screen as it always has.
   */
  tunerBeside = false,
  /*
   * DEREK'S IDEA: HOLD A BLOCK, GET ITS KNOBS (lib/twoSides holdGoes;
   * components/BlockSide). Where a hold opens a block's knobs, from App:
   * 'lane' is here, where the scenes were, with Play filling a big screen;
   * 'edit' and 'side' are the other side of two, which App draws. Null
   * everywhere else (every phone, anything held upright, where editing does
   * not work, a VP4, an account the two sides are not open to), and the hold
   * is the channel pop-up it always was.
   */
  holdOpens = null,
  /* The block whose knobs are open where the scenes were, by its effect id, or null. */
  knobsAt = null,
  onHoldBlock = null,
  onCloseKnobs = null,
  /*
   * THE HOLD POP-UP CARRIES THE BLOCK'S KNOBS, OVER ITS CHANNELS (lib/holdPop
   * popKnobsOn, asked by App): "have the knobs only pop up above the
   * channels so some one can quick change a setting" (Justin, 10 November
   * 2026). True only where Edit's door opens and the account is one it is
   * open to (his, until features HOLD_POPUP_KNOBS_FOR_EVERYONE). False
   * everywhere else, and the pop-up is the channels alone, exactly as it
   * was. Where the hold opens the panel (`knobsHere`), no pop-up opens.
   */
  popKnobs = false,
  /*
   * AND ON THE APPLE WATCH (lib/watchQuick watchQuickOn, asked by App): "On
   * the watch, we have pushed to hold on the channels to switch amps. Can
   * we set up quick edits on that as well?" (Justin, 12 November 2026).
   * True only where that pop-up carries knobs here and the account is one
   * the watch's quick edit is open to (his, until features
   * WATCH_QUICK_EDIT_FOR_EVERYONE). It goes in the watch's picture and
   * nowhere else on this screen; false, a pedal held on the watch opens
   * its channels alone, as it always did.
   */
  watchQuick = false,
  /*
   * STAGE VIEW (lib/stageView, components/StageView): the preset, the scene
   * and what comes next, big enough to read from a stand, laid over this
   * page while App's screen says so (his account until features
   * STAGE_VIEW_FOR_EVERYONE). It is drawn from here, with this screen's own
   * Previous, Next, scene and tuner calls, so a press there is a press
   * here. `onCloseStageView` is its Done. And `songNotes` is whether this
   * account has a setlist song's notes (lib/songNotes, features
   * SONG_NOTES_FOR_EVERYONE), for its Notes button. Both false, and nothing
   * below is drawn or done differently.
   */
  stageView = false,
  onCloseStageView,
  songNotes = false,
  /* Stage view across a fold (App: his account, the Duo extra 'stageSpread'; components/StageView `spread`). */
  stageSpread = false,
  /* Stage view with the Duo half folded like a laptop (App: his account, the Duo extra 'laptop'; components/LaptopView): the words on the screen that faces you, the tiles and Play's buttons on the one that lies flat. */
  laptop = false,
  /*
   * THE COMPUTERS ON THE ACCOUNT, from App (link.js's own word for them):
   * every one that answered, the units on them, the one driven, and a pick
   * that does not answer. With two or more, Play says when the one driven is
   * not the one picked, or has no unit while another has (ComputerCard).
   * \`onOpenUnits\` opens Which unit off the unit's name.
   */
  computers = null,
  onOpenUnits,
  /*
   * NO COMPUTER HAS EVER SIGNED IN WITH THIS ACCOUNT, for certain: the email
   * to name, from App (lib/useNoComputer.js), and null for anything less
   * than a definite no. The advice card below then says that instead of
   * "make sure the computer is awake", which for somebody who never set one
   * up was advice about nothing.
   */
  noComputer = null,
  /*
   * THE LINK TO THE RIG IS DOWN (`down`, from App: link.js's own word for it,
   * never in the demo). "When the link drops, Play says so right away. The
   * tiles go dim under NOT CONNECTED." Opacity and one floating word, below:
   * nothing moves, and a tap still says why it went nowhere.
   */
  down = false,
  lost = false,
  lostAway = false,
  onPutAway,
  onLookAgain
}) {
  /* The hold pop-up says what the channel plays, and stays up through a channel tap, for an account that has it (lib/popNow). */
  const popNowOn = usePopNow()
  // The screen is the instrument panel for as long as this is open. A phone
  // that locks itself between songs is a phone you have to wake and unlock
  // while the count-in is happening.
  useKeepAwake()

  const preset = useRig(ofPreset)
  const blocks = useRig(ofBlocks)
  /* Every block, the three the stage leaves out included — for the looper line. */
  const allBlocks = useRig(ofAllBlocks)
  const scene = useRig(ofScene)
  const sceneNames = useRig(ofSceneNames)
  const caps = useRig(ofCaps)
  const chain = useRig(ofChain)
  /*
   * Whose tiles these are. A preset picked here goes up by name on the tap
   * and its chain a moment later; in between the tiles were the last song's,
   * live, and a tap switched whatever the new preset has under the same
   * number. Now grey cards stand in for them. See lib/chain-view.
   */
  const chainNow = useChain()
  /*
   * QUICK BUILD FROM PLAY (lib/quickBuild): on a preset with nothing but its
   * Input and Output, one button under Play's empty-chain line that opens
   * Edit with Quick build's sheet up. By the same door as
   * Edit's, and only where Play has an Edit to open.
   */
  const quickOn = useQuickBuild()
  const quickBuildOnPlay =
    !!onOpenEdit && chain === 'ok' && isBareChain(allBlocks) && quickBuildHere({ on: quickOn, vp4: vp4Here(), caps, elsewhere: chainNow.elsewhere })
  /*
   * A TAP ON "CHAIN" OPENS THE CHAIN EDITOR (lib/chainTap): "where it says
   * chains, make it so that if you tap that, it brings up the actual chain
   * and edit" (Justin, 11 December 2026). The heading over the pedals is a
   * button exactly where Edit offers Edit chain, only where Play has an
   * Edit that opens (`onEditChain`, App's: never the button that says why
   * Edit is shut), and only while it is the plain word: while it says the
   * chain is being read, or is out of date, it is news and no button. Asked
   * with Edit's own "another preset's" (components/ChainWait `editing`:
   * a chain up from memory before its read counts too), so the heading is
   * never a button where Edit would open with no editor. App's handler
   * leaves the ask and opens Edit, which takes it (screens/Edit).
   */
  const chainTap = chainTapOnPlay({ opens: !!onEditChain, chain, caps, elsewhere: chainNow.elsewhere || chainNow.known })
  const tunerOn = useRig(ofTunerOn)
  const tuning = useRig(ofTuning)
  /* Whether the tuner is drawn here, or shown on the unit alone (lib/tunerWhere): the button says it is on either way. */
  const tunerAt = useTunerWhere()
  const tunerHere = tunerAt === 'both'
  /* What a hold on the Tuner button does while the tuner shows on the unit alone: brings it back here. */
  const tunerHold = useTunerHold()
  const bpm = useRig(ofBpm)
  const device = useRig(ofSlug)
  /* On an AM4, what its amp's boost is: the amp's pedal shows it (lib/am4-boost). */
  const boostKept = useRig(ofBoost)
  /* The last real unit, which the pedals on screen are judged by while the computer says no unit is there (lib/am4-boost pedalUnit). */
  const lastUnit = useRig(ofLastUnit)
  /*
   * What Previous and Next step through, and where you are in it.
   *
   * Re-read on every write to storage — the star is pressed on the picker and
   * the setlist is chosen on the screen behind this one, and the count between
   * the two buttons has to follow both. `useStored` is the phone's version of
   * the browser's two window listeners and its counter in state.
   */
  useStored()
  const favourites = marksFor(device).favourites
  const lists = listsFor(device)
  const source = sourceFor(device)
  const order = orderFor(source, { favourites, lists })
  /* The preset everything here counts from: the one the unit is on, or while it isn't saying, the last it was known to be on (lib/lastKnown). What is lit as playing goes by `preset` alone. */
  const stepsFrom = lastKnown(preset)
  /*
   * Whether somebody is typing a tempo. The box itself, what is in it and what
   * it refuses all live in components/TempoBox — it is an overlay, and holding
   * its state out here is how the keyboard came to be covering it.
   */
  const [typing, setTyping] = useState(false)
  const unitState = useRig(ofUnit)
  /* A pick that never answers, named with the computer driven in its place, and whether that one has a unit (shared relay-rules missingPickCard). */
  const missingCard = missingPickCard({ missing: computers?.missingPick, driving: computers?.chosenHost, hosts: computers?.hosts, units: computers?.units, unitState })
  /*
   * THE UNIT IS ON ANOTHER COMPUTER (shared relay-rules unitElsewhere): the
   * one driven has none, and another on the account has one. Said with a
   * button for each, in place of the raw "No Fractal device found" card,
   * which said nothing about where the unit was: that fault is not the card
   * at the top while this is up (`fault`, below). Not over a pick that never
   * answers, whose card says it too, with these buttons. The units are asked
   * again while either is up (link.js watchUnits).
   */
  const elsewhereCard = unitElsewhereCard({ hosts: computers?.hosts, units: computers?.units, chosen: computers?.chosenHost, unitState })
  const whereCard = missingCard ? null : elsewhereCard
  /* Asked again under either card that says where the unit is: that one, or the missing pick's when it says so too. */
  const watchingUnits = Boolean(whereCard || missingCard?.buttons.length)
  useEffect(() => (watchingUnits ? watchUnits() : undefined), [watchingUnits])
  /* Nor under the card for a pick that never answers: floated over it, the raw words hid its first sentence. That card says the one driven has no unit. */
  const fault = noDevice(useRig(ofError), whereCard || missingCard)
  const faultLink = useRig(ofErrorLink)
  const faultAt = useRig(ofFaultAt)
  const dropped = useRig(ofDropped)
  const droppedAt = useRig(ofDroppedAt)
  /* The fault while it is still news (lib/fault-rule faultLeft). Hidden, never
     cleared: App tells a rig that failed its first read by the store's copy.
     And kept up while nothing has been read at all: on an empty screen it is
     the only thing saying why. */
  const left = caps ? faultLeft({ error: fault, errorLink: faultLink, faultAt }, Date.now()) : Infinity
  const news = useStillNews(fault, faultAt, left)
  /* And a dropped tap's note while it is still news: briefly (lib/fault-rule droppedLeft). */
  const droppedNews = useStillNews(dropped, droppedAt, droppedLeft({ dropped, droppedAt }, Date.now()))
  /*
   * THE COMPUTER GONE FOR FIFTEEN SECONDS (`lost`, from App: a rig on this
   * screen, the link down that long, not over Bluetooth). A complaint about
   * the link itself gives way to the advice card (the second Toast, below),
   * which says the same thing and what to do about it; anything else wrong is
   * still said first, and the advice waits behind it.
   */
  /*
   * A DROPPED TAP IS SAID UNDER NOT CONNECTED, NEVER IN THE CARD
   * (`dropped`: "Not sent — not connected", lib/fault-rule). In the one
   * card at the top it did four things wrong: its words matched the
   * troubleshooting guide's "not connected", so every refused tap also put
   * up a big "What to try" button over the preset button for a thumb on its
   * way there; it pushed the fifteen-second advice and its Look for the
   * computer again off the screen for as long as somebody kept tapping; with
   * a screen reader on, which holds a note until its ✕, one refused tap kept
   * the advice away until the link was back; and it took the place of the
   * card about the link — "The connection dropped before your computer
   * answered.", the one thing saying the tap before may have landed — which
   * never came back after it. So it has its own field in the store, floats
   * in the middle with NOT CONNECTED (below), takes no touch, and the card
   * is left for faults and the advice. The browser says it in the same place.
   */
  const error = news && !(lost && faultLink) ? fault : null
  const droppedNote = droppedNews ? dropped : null
  /* Put away with its ✕ until the computer has answered again (`lostAway`).
     Held by App, not here: a look at Setlists or Settings takes this screen
     away, and the card came straight back with it. */

  const [refreshing, setRefreshing] = useState(false)
  /*
   * How wide a row of tiles actually is. Measured rather than assumed, because
   * the answer is the phone's width less this screen's padding, and neither is
   * a number worth writing down twice.
   */
  const [grid, setGrid] = useState(0)
  /*
   * And what to draw with until the measurement lands.
   *
   * "After going to setlists and going back it shows this screen sized wrong
   * for a split second." It did, every time, and on every cold start too — a
   * screen that comes back is a screen that mounts again, so `grid` was 0 for
   * the first frame, `tileWidth` had no width to divide, and every tile fell
   * back to the width of the word on it. Eight scenes six across, then a jump.
   *
   * The honest width is no mystery: this screen is the window less its own
   * padding, and both numbers are right here. So that is what the first frame
   * uses, and the measurement corrects it the moment it arrives — which keeps
   * `onLayout` the authority for anything this arithmetic cannot know about,
   * a tablet in split view among them.
   */
  const { width: screen } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  /*
   * Play's first frame, before it can be measured (lib/screenShape
   * firstFrame): the width and shape it was last drawn in while the window
   * is the width it was then, and otherwise the window's width less the
   * phone's own down its sides. On a phone held upright that is the window's
   * width, to the fraction an Android phone's has: what the first frame was
   * always drawn at.
   */
  const [first] = useState(() => firstFrame(screen, [lastPlay], insets))
  /*
   * HOW WIDE PLAY ITSELF IS, measured on the page that fills it, with the
   * height the fit already measures there: never the window's width, and
   * never which kind of device this is or which way up it is held. An iPad
   * beside another app, a Galaxy Fold opened, and the iPhone Duo opened or
   * closed each change it while a song plays, and a measurement of Play
   * itself hears every one of them, whatever the window's own size says.
   * Kept as measured, fraction and all, so the row is the one the grid
   * measures; only where one width is told from another is it taken to the
   * point (`widthKey`). On a phone held upright it is measured once, in the
   * same moment as the height, and is the number the first frame had.
   */
  const [playWidth, setPlayWidth] = useState(first.width)
  /*
   * How big the tiles are, chosen in Setup and kept under the browser's own
   * key. Read here rather than passed down, because `useStored` above already
   * re-renders this screen on every write to storage.
   */
  const size = SIZES[loadSize(sync)] || SIZES[1]
  /* The effect pictures, unless they were turned off in Settings. */
  const showIcons = loadIcons(sync)
  /* Across, down the two sides, like the unit, or in his own order — chosen
     on the Appearance page and only there. See gigSize. */
  const sceneLayout = loadSceneLayout(sync)
  /*
   * PLAY'S SHAPE, FROM PLAY'S OWN WIDTH (lib/playShape). Under 550 points
   * of row it is today's Play, exactly: the size step's own counts, the
   * scene layout's own columns, Fit's own caps, three letters on the pedals,
   * the buttons at the end of the page. From 550 the pedals spell their
   * names, the buttons are fixed to the bottom and the page stops at 1180;
   * from 700, at Smallest or Small with the scenes Across or Like the unit,
   * four scenes and six pedals to a row and the buttons in one row. The last
   * shape is remembered so each line goes off 40 under where it came on.
   */
  const shapeWas = useRef(first.shape)
  const shape = playShape(pageRow(playWidth, space.lg), SIZES.indexOf(size), sceneLayout, shapeWas.current, inSide)
  shapeWas.current = shape
  /* Kept for the next time Play is drawn (see lastPlay): a Play that comes
     back from Setlists to a window the same width draws its first frame in
     the shape it left in. */
  useEffect(() => {
    if (playWidth > 0) lastPlay = { width: playWidth, window: screen, shape }
  })
  const sceneCols = shape.sceneCols
  /*
   * And, on the spread layout only, Play centered on the screen rather than
   * between its own edges: the iPhone Duo opened like a book has its fold
   * down the middle and its clock and camera down one side, so the side
   * without them is padded out to match and every row's middle gap is the
   * fold. Nothing on any other shape.
   */
  const fold = shape.foldPad ? foldInset(insets.left, insets.right) : NO_FOLD
  /*
   * The row the tiles share: measured, or until it is (the first frame of
   * every mount) Play's own width less its padding, by the same rule the
   * shape is worked out with. On a phone held upright that is the window's
   * width less 16 a side, exactly the number it always was.
   */
  const row = grid || Math.max(0, pageRow(playWidth, space.lg) - fold.left - fold.right)
  /*
   * SMALLEST MEANS IT FITS. "On the smallest setting, if we could make it so
   * the screen won't scroll and everything fits on the screen — it's barely
   * hanging off the edge." The tiles were already at their smallest, but
   * everything around them was at its ordinary size: the gaps between
   * sections, the padding under the foot, the preset button's extra height,
   * and a chain tile that would not go below the stage floor of 56 even when
   * the scene tiles beside it were 48. At the smallest step the screen is
   * being asked to fit, so all of that gives too — and nothing pressable goes
   * below the platform's own 44.
   */
  /* Or when Fit needs it: its tiles at their least and the page still too tall (lib/fitSqueeze). */
  const [squeezed, setSqueezed] = useState(false)
  const tight = size === SIZES[0] || squeezed === true

  /*
   * FIT ON SCREEN: the screen decides the height, not a step on the ladder.
   *
   * "Make one that says fit on screen, and if they click that, it'll just make
   * sure whatever size device they're on, all of those will fit onto the
   * screen so they don't have to manually push up and down for sizes and then
   * go back to the play screen to see what it did and then go back."
   *
   * That round trip is the whole complaint, and no fixed step can end it: a
   * step is a number of pixels, and whether a rig fits at that number depends
   * on the preset in front of you and the phone in your hand. So this measures
   * instead — the browser has done it this way since "everything static on the
   * screen without being able to scroll", and this is the same arithmetic
   * against React Native's measurements rather than the DOM's.
   *
   * CHROME IS WHAT IS LEFT OVER. Everything here that is not a tile — the
   * preset button, the notes, the tempo and tuner at the foot — has a height
   * that does not depend on the tile size. So it is the content's whole height
   * less the two grids, and whatever the viewport has left after THAT is what
   * the grids may share.
   *
   * It settles rather than oscillating: the grids are subtracted out of the
   * measurement, so the chrome figure does not move when the tiles resize.
   */
  /*
   * PLAY'S VIEW (lib/playView): preset tiles over the scenes and pedals, or
   * with the scenes alone, or alone. For an account the views are open to
   * (lib/usePlayViews: everybody, by features PLAY_VIEWS_FOR_EVERYONE); for
   * every other, `view` is 'rig' and nothing below changes a number.
   *
   * Each way of holding the device keeps its own view (`posture`, from
   * Play's own shape and size), and the two that hide something are drawn
   * only where Play is a phone's plain page: never in a half beside a tool,
   * on a phone on its side, or on a big screen, which are offered presets
   * on top. A hidden part counts as no tiles everywhere below (`scenes`,
   * `fitBlocks`, and its grid's height put back to nought, below), so every layout rule
   * reads a preset with no scenes, or an empty chain, as it always has.
   */
  const playViews = usePlayViews()
  /* The preset's block at the bottom, over Previous and Next, where the player chose it (lib/presetPlace). Not on a phone on its side, whose preset row is its own. */
  const presetPlaceOpen = usePresetPlaceOpen()
  const presetAtBottom = presetPlaceOpen && !low && !stacked && loadPresetBottom(sync)
  /* The footswitch mirror's page, and what each switch is (lib/footswitchMirror): built below, once the scenes and blocks are known. */
  const [switchPage, setSwitchPage] = useState(0)
  /* Wider than tall or not, from Play's own width and height, as every shape of Play is (never the window, never the kind of device). Its height is measured further down, so it is kept here from the draw before and set again there when it moves. */
  const [playTall, setPlayTall] = useState(0)
  const posture = postureOf({ wide: shape.wide, across: playWidth, tall: playTall })
  /*
   * PLAY'S VIEWS ON A BIG SCREEN (lib/playView bigDrawn): offered by the room
   * Play has across, its page less a fold's padding (`viewRoom`), and
   * whether a fold runs down its middle (`viewFold`, asked as `seam` asks it
   * below). On a phone, and for every account the views are not open to,
   * `bigView` is null and the view is what it always was.
   */
  const viewFold = foldSeam({ os: Platform.OS, wide: shape.wide, inSide, across: playWidth, tall: playTall, left: insets.left, right: insets.right })
  const viewEdge = viewFold ? foldInset(insets.left, insets.right) : NO_FOLD
  /* No room for presets as well in a short window: a phone on its side, or one half of the Duo held upright. */
  const brief = low || stacked
  const viewRoom = { row: Math.max(0, pageRow(playWidth, space.lg) - viewEdge.left - viewEdge.right), fold: viewFold, low: brief }
  /* The list on a fold, seen not to fit its scenes and pedals in the other half on these counts and this row (lib/playView listCramps, set below once the tiles are planned). */
  const [crampedAt, setCrampedAt] = useState(null)
  const crampAt = crampKey({ posture, row: viewRoom.row, scenes: sceneShape(caps).count, pedals: blocks.length })
  const bigView = playViews && posture !== 'phone' ? bigDrawn(loadView(sync, posture, viewRoom), { posture, room: viewRoom, inSide, low: brief, knobs: knobsAt !== null, cramped: crampedAt === crampAt }) : null
  const view = playViews ? (bigView ? bigView.view : viewDrawn(loadView(sync, posture), { plain: posture === 'phone' && !inSide && !low, short: brief })) : 'rig'
  /* A preset list, or a column of preset tiles, down the side of the scenes and pedals: null in every view but the big screen's three. */
  const column = presetColumn(view)
  const scenesAll = sceneShape(caps)
  const scenes = showsScenes(view) ? scenesAll : { ...scenesAll, hasScenes: false }
  const hideChain = !showsPedals(view)
  const [presetGrid, setPresetGrid] = useState(0)
  /* The whole block of preset tiles as drawn, its heading too: what the layouts that end at the bottom of the page leave for it where it is under them (lib/playView presetsLow). */
  const [presetBlock, setPresetBlock] = useState(0)
  const presetsUnder = presetsLow(view, loadPlace(sync))
  const [viewport, setViewport] = useState(0)
  const [content, setContent] = useState(0)
  const [sceneGrid, setSceneGrid] = useState(0)
  const [blockGrid, setBlockGrid] = useState(0)
  const fitOn = loadFit(sync, true)
  const chrome = Math.max(0, content - sceneGrid - blockGrid)
  /*
   * WHAT THE PREDICTION MISSED, MEASURED RATHER THAN GUESSED AT AGAIN.
   *
   * "This is set to the fit to screen setting but the tempo numbers are
   * cutting off."
   *
   * fitTiles works out how tall a tile may be and assumes every row comes out
   * that tall. Tiles take it as a MINIMUM — a scene tile carrying a number
   * over a name grows past it — so the grids landed taller than the budget
   * they were given, and the footer went off the bottom of the screen. Worse,
   * it was STABLE there: chrome and the budget both stay put, so it settled
   * overflowing and stayed overflowing.
   *
   * Rather than teach the prediction about every way a tile can grow — the
   * two-line name, the block rows being 12 shorter, whatever is added next —
   * this measures what actually happened and takes it off the budget. It only
   * ever grows within a layout, so it converges in a frame or two instead of
   * oscillating, and it is thrown away whenever the thing being fitted
   * changes.
   */
  const [trim, setTrim] = useState(0)
  /*
   * AND LOOKED AT AGAIN ONCE FIT'S NEW ANSWER IS ON THE SCREEN. A trim that
   * moves Fit's answer without moving anything drawn (the pedals already at
   * their 44 floor, the scene tiles as tall as their words) left the page's
   * height where it was, so the check below never ran again and Play stayed
   * overflowing: a Galaxy Fold folded shut on Play left the cover screen
   * scrolling, with fewer pedals to a row than it had room for. So an unseen
   * box the size of Fit's answer is laid out beside the page, and its size is
   * one more thing the check waits on: it looks again in the same layout pass
   * as the page's own new height, so a trim that only moved Fit's answer is
   * followed by another, until Fit takes more pedals to a row and the page
   * fits. It stops when the answer stops changing (44 tall and the widest
   * row, or a trim too small to move the tile a whole point), so a rig that
   * fits nowhere does not go round for ever.
   */
  const [laid, setLaid] = useState('')
  /*
   * THE PEDALS' ROOM IS KEPT WHILE THE NEXT PRESET LOADS.
   *
   * "When changing presets using previous or Next it shrinks the screen down
   * for about a half a second." Between a preset change and its chain the
   * tiles go and grey cards stand in — and the cards were a different size
   * from the tiles, so the pedal area shrank, the fit worked the screen out
   * again for a chain of no blocks, and Previous, Next, Tap and the rest
   * jumped up the screen and back down when the chain landed.
   *
   * So the wait takes the last drawn chain's place exactly: as many cards as
   * there were tiles, in the same height, and the fit keeps counting those
   * blocks until the real ones arrive.
   */
  /*
   * THE LOOPER IS A PEDAL IN THE CHAIN. "Looper button should show up as a
   * button in the chain like all the other effects — it should not be visible
   * as its own button all the time. Then tapping the looper pedal button is
   * what will bring up the controls." So it is one more tile, last in the
   * chain where the unit puts it, and the fit counts it like any other.
   */
  /* Never one whose buttons cannot be sent from here (`noControls`: the chain editor's read over Bluetooth, bleWire gen3PlacedBlocks; lib/chainOnWire withControls is the same rule). */
  const looperHere = findLooper((allBlocks || []).filter((b) => b?.noControls !== true))
  const looperTile = !chainNow.elsewhere && !!looperHere
  /* Its colour, asked once: the look's, or the player's own (Tile `picked`). */
  const looperHue = blockColor('looper')
  /*
   * ON A REAL VP4 IT OPENS ONE SENTENCE, not Rec and Play. No computer app can
   * work a VP4's looper (each of its eight buttons was refused, "The app can't
   * do that on a VP4 yet"), and nothing reads a VP4's on/off, so the pedal was
   * drawn lit, as if on, right above "The app can't see whether a VP4's
   * effects are on or off". So on a VP4 it is drawn like the other pedals:
   * lit only when the VP4's on/off is known to be on, with no Rec and no Play,
   * and a tap opens the sheet with lib/vp4-safety VP4_NO_LOOPER in it
   * (components/Looper). The browser's Play does the same.
   */
  const vp4Looper = looperTile && vp4Here()
  const looperState = typeof looperHere?.bypassed === 'boolean' ? (looperHere.bypassed ? 'Off' : 'On') : '\u00a0'
  const tiles = blocks.length + (looperTile ? 1 : 0)
  const heldGrid = useRef({ count: 0, height: 0 })
  /*
   * AND ITS HEIGHT FORGOTTEN WHEN PLAY CHANGES WIDTH. The room is a height
   * measured at one width, and a chain of nine is two rows on one screen and
   * three on a narrower one: an iPad's divider dragged, or a Duo folded,
   * while the next preset loads drew the grey cards at the old screen's
   * height, and the fit counted that height until the chain landed. So a new
   * width drops the height and keeps the count: the wait is that many cards
   * at the new width, in as many rows as the chain will take there, with no
   * height held over them. Not four cards and a sentence, which is the wait
   * of a first load with nothing known, and moved everything under it up
   * and back down when the chain landed. The first measurement is not a
   * change: there was nothing kept before it.
   */
  /* Play's width to the point: what tells one width from another, so a fraction of a point of layout is never a new width. */
  const widthKey = Math.round(playWidth)
  const heldAt = useRef(widthKey)
  if (heldAt.current !== widthKey) {
    if (heldAt.current > 0) heldGrid.current = { count: heldGrid.current.count, height: 0 }
    heldAt.current = widthKey
  }
  if (!chainNow.elsewhere && tiles > 0 && blockGrid > 0) heldGrid.current = { count: tiles, height: blockGrid }
  const held = chainNow.elsewhere && heldGrid.current.count > 0 ? heldGrid.current : null
  const fitBlocks = hideChain ? 0 : held ? held.count : tiles
  /* The "Updating…" line stands in for a moment and goes: a trim measured
     over it is not the grid's, and is dropped with it. The grey cards no
     longer count — they hold the grid's own height.
     And Play's width beside its height: the trim is an overflow measured at
     one size, and only ever grows, so a screen that only got WIDER (an iPad's
     divider dragged, a Duo opened sideways) kept the narrow screen's
     correction and drew every tile smaller than it had room for until the
     next preset. */
  const fitKey = `${viewport}:${widthKey}:${scenes.hasScenes ? scenes.count : 0}:${fitBlocks}:${fitOn}:${sceneCols}:${chainNow.late}`
  const lastKey = useRef(fitKey)
  if (lastKey.current !== fitKey) {
    lastKey.current = fitKey
    if (trim !== 0) setTrim(0)
  }
  /* The squeeze is kept for this screen and this many tiles, loading or not, and let go of when either changes (lib/fitSqueeze). */
  const squeezeAt = squeezeKey({ viewport, width: widthKey, scenes: scenes.hasScenes ? scenes.count : 0, blocks: fitBlocks, fitOn, sceneCols })
  const lastSqueeze = useRef(squeezeAt)
  if (lastSqueeze.current !== squeezeAt) {
    lastSqueeze.current = squeezeAt
    if (squeezed) setSqueezed(false)
  }
  /* What Fit last answered, for the check below: it runs after the draw that answer is in. */
  const fitTile = useRef(0)
  useEffect(() => {
    if (!fitOn || !viewport || !content) return
    const over = content - viewport
    /* The tiles at their least and still over: everything round them gives too, and Fit starts its sums again in the room that frees. */
    if (!squeezed && squeezeNow({ fitOn, plain: !shape.wide && !inSide && !low, tile: fitTile.current, over })) {
      setSqueezed(true)
      setTrim(0)
      return
    }
    /* A pixel or two is rounding, not an overflow worth another pass. */
    if (over > 2) setTrim((was) => was + over)
  }, [fitOn, content, viewport, laid])
  /* Only once every piece has been measured. Fitting against a chrome of
     zero would hand the grids the whole screen for one frame, which is the
     flash of wrong sizes this screen already learned to avoid. */
  /* fitWide is fitTiles' phone-only twin (lib/playShape): fitTiles exactly,
     answer for answer, except that on the spread layout it may go past the
     phone's four pedals to a row. */
  const fitted =
    fitOn && viewport > 0 && content > 0 && (sceneGrid > 0 || blockGrid > 0)
      ? fitWide({
          available: viewport - chrome - trim,
          scenes: scenes.hasScenes ? scenes.count : 0,
          blocks: fitBlocks,
          sceneCols,
          fxCols: shape.fxCols,
          /* Four, the phone's own most, except on the spread layout; and
             fitTiles' own 96 under 550 points, 120 from there. */
          most: shape.fxMost,
          max: shape.tileMax,
          gap: space.sm,
          /* The row the blocks sit in, so a small phone is not sent six
             across with tiles too narrow for a picture — see fitTiles. */
          width: row
        })
      : null
  fitTile.current = fitted ? fitted.tile : 0
  /** The two numbers the tiles are actually drawn with. */
  const tileH = fitted ? fitted.tile : size.tile
  const fxCols = fitted ? fitted.fxCols : shape.fxCols
  if (playTall !== viewport) setPlayTall(viewport)
  /* And thrown away when Play's view changes (lib/playView): the trim only ever grows, and a view with fewer tiles has the room back. */
  const viewKey = view === 'rig' ? 'rig' : `${view}:${loadCount(sync)}:${loadSource(sync)}`
  const lastView = useRef(viewKey)
  if (lastView.current !== viewKey) {
    lastView.current = viewKey
    if (trim !== 0) setTrim(0)
  }
  /* A part the view leaves out has no grid: its last measured height would otherwise stay in the fit's sums. */
  useEffect(() => {
    if (hideChain) setBlockGrid(0)
    if (!scenes.hasScenes) setSceneGrid(0)
  }, [hideChain, scenes.hasScenes])
  /*
   * THE PRESET TILES (lib/playView): which presets, how many to a row, how
   * tall. On top they are a fixed block, which the fit above already leaves
   * room for (it is part of `chrome`). Sharing the screen with the scenes,
   * or alone, they take their share of what Play has for tiles: its height
   * less everything that is neither their grid nor the scenes' (`chrome`
   * less their own grid, so the figure does not move as they resize) and
   * less the same trim the fit takes.
   */
  const presetSource = loadSource(sync)
  const tileAsk = {
    source: presetSource,
    count: loadCount(sync),
    current: stepsFrom ?? null,
    slots: slotCount(caps),
    order,
    starred: favourites,
    sameColour: presetSource === 'colour' ? sameColourAs(stepsFrom ?? null, slotCount(caps)) : null
  }
  /* The block over or under the lanes; or, in a view with a column (`column`), the column's tiles or the list's presets, and no block. */
  const presetTiles = showsPresets(view) && !column ? tilesFor(tileAsk) : NO_TILES
  const columnTiled = column === 'tiles' ? tilesFor(tileAsk) : NO_TILES
  const listed = column === 'list' ? listFor(tileAsk) : NO_TILES
  const presetAcross = presetCols(view, { posture, count: presetTiles.numbers.length })
  const presetRows = Math.ceil(presetTiles.numbers.length / presetAcross)
  const presetHigh = presetTall({
    view,
    room: viewport > 0 && content > 0 ? viewport - (chrome - presetGrid) - trim : 0,
    presetRows,
    sceneRows: scenes.hasScenes ? Math.ceil(scenes.count / Math.max(1, sceneCols)) : 0,
    gap: space.sm,
    plainTall: size.tile,
    most: shape.tileMax,
    fit: fitOn
  })
  /* Settings → Appearance → Layout picks for the posture Play says it is in (lib/layoutRoom): said each time it changes, and still there once Settings has Play's place. */
  const viewKept = playViews && posture !== 'phone' ? loadView(sync, posture, viewRoom) : null
  const viewRow = Math.round(viewRoom.row)
  useEffect(
    () => notePlayPosture(posture, { across: widthKey, side: inSide === true, row: viewRow, fold: viewFold, low: brief, kept: viewKept, drawn: viewKept !== null ? view : null, why: bigView?.why ?? null }),
    [posture, widthKey, inSide, viewRow, viewFold, brief, viewKept, view, bigView?.why]
  )
  /*
   * PLAY LINED UP (lib/linedPlay), Justin's "A1": on a screen big both ways
   * (Play opened up, and at least LINED_TALL of its own height), the scenes
   * on the left half and the chain on the right, in the same number of rows
   * so each row of scenes is level with a row of pedals, every tile the same
   * height, and the tiles as big as the room under the preset allows. The
   * same tiles, doing the same things, as every other shape of Play: only
   * their counts and sizes come from here. Everywhere else every number
   * below is the one Play has always drawn with.
   */
  const linedWas = useRef(false)
  /*
   * Asked on the height Play WILL have. Lined up, the buttons are one row of
   * five; until then, at Medium and up or with the scenes Down or in My own
   * order, they are two rows of three, so Play measures a row and a gap
   * shorter than it would be lined up, and a small tablet on its side
   * (Galaxy Tab A 8.0: 356 against 420 at Medium) never got there. So the
   * second row is counted back in while it is there. The least that row
   * takes: once lined up Play measures at least this, so it never flips
   * back. A phone on its side, at most 340 with one row, stays under.
   */
  const footSpare = shape.footFixed && !shape.footRow && !linedWas.current ? (tight ? 48 : TAP) + space.sm : 0
  const lined = linedOn({ wide: shape.wide, tall: viewport + footSpare, across: playWidth }, linedWas.current)
  linedWas.current = lined
  const plan = linedPlan({ scenes: scenes.hasScenes ? scenes.count : 0, pedals: fitBlocks })
  /* Where the two halves start down the page: everything above them (the notes, the preset) does not change with the tiles, so their room does not either. */
  const [lanesAt, setLanesAt] = useState(0)
  /* What the preset tiles take under the scenes and pedals, where they go above the buttons (lib/playView roomUnder): nought everywhere else. */
  const underLanes = roomUnder({ low: presetsUnder, shown: presetTiles.numbers.length > 0, block: presetBlock, gap: tight ? space.md : space.lg })
  const laneRoom = lanesAt > 0 ? viewport - lanesAt - LANE_HEAD - space.sm - (tight ? space.md : space.lg) - underLanes : viewport / 2
  const cell = linedTile({ room: laneRoom, rows: plan.rows, gap: space.sm })
  /** What the scenes and the pedals are drawn with: the lined-up cell, or Play's own numbers as they always were. */
  const sceneTall = lined ? cell : tileH
  const pedalTall = lined ? cell : Math.max(tight || fitted ? 44 : TAP, tileH - 12)
  const sceneAcross = lined ? plan.sceneCols : sceneCols
  /* Four pedals or fewer on a phone held upright: two to a row, as big as the scenes, filling the screen (lib/bigFour, a choice in Settings). */
  const big = bigFourOn({ on: loadBigFour(sync), plain: !lined && !inSide && !shape.wide, scenes: scenes.hasScenes ? scenes.count : 0, pedals: fitBlocks })
  const pedalsAcross = lined ? plan.chainCols : big ? BIG_FOUR_ACROSS : fxCols
  const bigTall = big
    ? bigFourTile({
        room: viewport > 0 && content > 0 ? viewport - chrome : 0,
        sceneRows: scenes.hasScenes ? Math.ceil(scenes.count / Math.max(1, sceneAcross)) : 0,
        pedalRows: Math.ceil(fitBlocks / BIG_FOUR_ACROSS),
        gap: space.sm,
        least: fitOn ? 44 : sceneTall,
        wide: tileWidth(row, BIG_FOUR_ACROSS) || 0
      })
    : 0
  /*
   * PLAY'S TILES FILL THE SCREEN ON A BIG SCREEN (lib/squarePlay): "it should
   * be taking full advantage of the iPad screen and all scenarios" (Justin, 9
   * November 2026). Opened up or in a side, the scenes and the pedals fill
   * the room under the preset, across and down, side by side or one over the
   * other, whichever leaves the tiles closest to square. Asked once Play has
   * measured its height and where the scenes start; until then, and on every
   * phone held upright, the tiles are drawn as they always were.
   */
  const bigTiles = bigTilesOn({ wide: shape.wide, inSide })
  /* A SCREEN WITH A FOLD DOWN ITS MIDDLE (lib/foldSeam: the Duo opened and held sideways, an Android fold opened): Play is centred on the screen whatever the size step, and its two halves are equal, so the gap between the scenes and the chain is the fold. */
  const seam = bigTiles && !lined && foldSeam({ os: Platform.OS, wide: shape.wide, inSide, across: playWidth, tall: playTall, left: insets.left, right: insets.right })
  const fillEdge = lined || seam ? foldInset(insets.left, insets.right) : fold
  /* The page's row; and with a column of presets beside the scenes and pedals (lib/playView presetColumn), the room left for them. */
  const fullRow = Math.max(0, pageRow(playWidth, space.lg) - fillEdge.left - fillEdge.right)
  const sideWide = column && bigTiles && !inSide && viewport > 0 && lanesAt > 0 ? columnWidth({ view, row: fullRow, fold: viewRoom.fold, kept: loadListWidth(sync, posture) }) : 0
  const fillRow = sideWide > 0 ? Math.max(0, fullRow - sideWide - space.xl) : fullRow
  /* The page's own padding under the tiles: the ScrollView's paddingBottom, below, by the same two questions. */
  const pageFoot = stacked ? LOW_GAP : shape.wide ? (tight ? space.md : space.lg) : tight ? space.lg : space.xxl
  /* The height from the top of the scenes' heading to the bottom of Play's page. */
  const fillRoom = viewport - lanesAt - pageFoot - underLanes
  /* The column's tiles: how many across, how tall, and whether they scroll in the column (lib/playView columnTiles). */
  const sideTiles = sideWide > 0 && column === 'tiles' ? columnTiles({ width: sideWide, count: columnTiled.numbers.length, room: fillRoom - LANE_HEAD - space.sm, gap: space.sm }) : null
  /*
   * WHAT SITS ROUND THE PEDALS THAT A PLAN CANNOT KNOW, MEASURED. Tiles that
   * end at the bottom of the page leave no room for anything else in the
   * chain's half: the quick tip or a note over the pedals, a VP4's sentence
   * under them, or with no pedals at all the chain's heading and its note.
   * So where the pedals start under their heading (`head`), how tall the
   * VP4's sentence is (`foot`) and how tall a chain with no pedals is
   * (`alone`) are measured as drawn, and taken out of the room the tiles
   * share. None of the three moves with the tiles' size; but a note wraps by
   * its half's width, and that is the plan's to change, so a measure that
   * keeps going back and forth (ROUND_MOVES changes with no ROUND_QUIET_MS
   * between them) only ever grows from there, and it stops.
   */
  const round = useRef({ head: null, foot: null, alone: null, at: 0, moves: 0 })
  const [, drawRound] = useState(0)
  const noteRound = (part, value) => {
    const r = round.current
    if (r[part] != null && Math.abs(r[part] - value) < 0.5) return
    const now = Date.now()
    if (now - r.at > ROUND_QUIET_MS) r.moves = 0
    r.at = now
    r.moves += 1
    if (r.moves > ROUND_MOVES && r[part] != null && value < r[part]) return
    r[part] = value
    drawRound((n) => n + 1)
  }
  /* A VP4's sentence under its pedals (lib/vp4-safety VP4_ON_OFF_UNKNOWN), where it is drawn. */
  const vp4Says = vp4Here() && blocks.length > 0 && !chainNow.elsewhere
  const fillAsk = {
    gap: space.sm,
    head: LANE_HEAD + space.sm,
    between: tight ? space.md : space.lg,
    beside: space.xl,
    chainHead: round.current.head ?? LANE_HEAD + space.sm,
    chainFoot: vp4Says && round.current.foot != null ? round.current.foot + space.sm : 0
  }
  /* With no pedals the chain's half is still drawn, under the scenes: its heading and its note, or the cards of a first load. Not in a layout that leaves the pedals out (`hideChain`). */
  const chainAlone = fitBlocks > 0 || hideChain ? 0 : (tight ? space.md : space.lg) + (round.current.alone ?? LANE_HEAD)
  /* The scenes hold still from preset to preset (lib/squarePlay steadyPlan), except where the two halves are to be equal: a screen with a fold, and Play's view of all three. Nor in a layout with no pedals: there is no chain to move them, and steadyPlan would leave a chain's room empty under them (Scenes only on an iPad was one row at the top of an empty page, 29 December 2026). */
  const steady = !seam && !hideChain && !(sideWide > 0 && columnEven(view))
  const fillOwn =
    bigTiles && viewport > 0 && lanesAt > 0
      ? (stacked ? halfPlan : steady ? steadyPlan : tilePlan)({
          width: fillRow,
          room: fillRoom - chainAlone,
          full: fillRoom,
          scenes: scenes.hasScenes ? scenes.count : 0,
          pedals: fitBlocks,
          seam: sideWide > 0 ? columnEven(view) : seam,
          besideOnly: sideWide > 0 && columnEven(view),
          ...fillAsk
        })
      : null
  /* The list on a fold whose scenes and pedals scroll in the half left to them: kept for these counts and this row, and Play draws presets on top (bigDrawn `cramped`). */
  const listCramped = listCramps({ view, fold: viewRoom.fold, sideWide, plan: fillOwn })
  useEffect(() => {
    if (listCramped && crampedAt !== crampAt) setCrampedAt(crampAt)
  }, [listCramped, crampedAt, crampAt])
  /*
   * ON A PHONE HELD ON ITS SIDE (`low`), SQUARES IN PLACE OF THAT PLAN
   * (lib/sidewaysPlay): square wins over filling there. With Play alone the
   * scenes take the left half and the chain the right; in a half beside a
   * tool the scenes are over the chain.
   *
   * Asked on the room the tiles have WITH the preset's row in the page,
   * and never on where the tiles happen to start: the plan itself decides
   * whether that row is in the page or up in the app's top bar (`headUp`),
   * so a room measured under the row would move with the answer. `lowTop`
   * is where the row starts (a mark of no height drawn just over it,
   * measured), and `headTall` the row's own height with the gap under it,
   * as last measured; the tiles' room is what is left under the two.
   * `headUp` only with Play alone and on screen, since beside a tool the
   * top bar holds the two sides' names (components/SidesLead).
   */
  const [lowTop, setLowTop] = useState(-1)
  const [headTall, setHeadTall] = useState(LOW_HEAD + LOW_GAP)
  const headWas = useRef(false)
  const lowFill =
    low && viewport > 0 && lowTop >= 0
      ? sidewaysPlan({
          width: fillRow,
          room: viewport - lowTop - headTall - LOW_GAP - chainAlone,
          scenes: scenes.hasScenes ? scenes.count : 0,
          pedals: fitBlocks,
          gap: space.sm,
          head: LANE_HEAD + space.sm,
          between: tight ? space.md : space.lg,
          beside: space.xl,
          headRow: headTall,
          split: !inSide,
          canHeadUp: !inSide && awake,
          headWas: headWas.current
        })
      : null
  const headUp = low && lowFill?.headUp === true
  headWas.current = headUp
  /* The preset is in the app's top bar: there for the height on a phone on its side, and always in one half of the Duo held upright. */
  const headOver = headUp || (stacked && awake)
  /*
   * A BLOCK'S KNOBS WHERE THE SCENES WERE (Derek's idea, `holdOpens` 'lane';
   * lib/twoSides panelLane). With the scenes and the blocks side by side, the
   * blocks stay exactly where they are and the panel takes everything to
   * their left. With the scenes in a row over the blocks (eight scenes and
   * seven pedals on an 11-inch iPad on its side, or a very long chain) there
   * is no column to take, so the panel gets one and the blocks fill what is
   * left beside it. `knobsHere` is whether a hold opens knobs at all,
   * for the hold itself and the words over the blocks. An open panel
   * (`knobsAt`) is planned for whether or not a hold would open one this
   * moment: App keeps it through a blink of the link, when it would not.
   */
  const lanePlan = (holdOpens === 'lane' || knobsAt !== null) && fillOwn ? panelLane({ width: fillRow, plan: fillOwn, gap: space.sm, beside: space.xl }) : null
  const knobsHere = holdOpens === 'lane' ? lanePlan !== null : Boolean(holdOpens)
  const laneAgain =
    lanePlan && knobsAt !== null && !lanePlan.stays
      ? tilePlan({
          width: lanePlan.chain,
          room: fillRoom,
          scenes: 0,
          pedals: fitBlocks,
          ...fillAsk
        })
      : null
  /*
   * THE SCENES STAY UP BESIDE THE PANEL (Justin, 29 November 2026, of the Duo
   * opened with a block's knobs up and only the pedals beside them: "The
   * pedals and scenes should be shown on the right side just like in how the
   * normal phone is viewed, so we can still access the scenes not just the
   * pedals"). The column beside the panel holds the scenes over the pedals,
   * as a phone held upright does, planned for that column alone (tilePlan
   * `stacked`, tiles down to LANE_LEAST). Where even that does not fit, the
   * pedals alone, as before.
   */
  const laneWide = lanePlan && knobsAt !== null ? Math.max(0, fillRow - lanePlan.panel - space.xl) : 0
  /* Even rows first (two by two, four across), as a phone draws them; any count across where no even one fits. */
  const laneAsk = (even) =>
    tilePlan({
      width: laneWide,
      room: fillRoom,
      scenes: scenes.count,
      pedals: fitBlocks,
      ...fillAsk,
      seam: even,
      stacked: true,
      least: LANE_LEAST
    })
  const laneEven = laneWide > 0 && scenes.hasScenes && fitBlocks > 0 ? laneAsk(true) : null
  const laneBoth = laneEven && laneEven.scrolls ? laneAsk(false) : laneEven
  const laneStack = laneBoth && !laneBoth.scrolls ? laneBoth : null
  /* The panel's place, while one is open here: null everywhere else, and Play is drawn as it always was. */
  const knobsLane = lanePlan && knobsAt !== null && (laneStack || lanePlan.stays || laneAgain) ? lanePlan : null
  /* The tiles everything below is drawn with: Play's own, or with the panel open, the blocks beside it. */
  const fill = knobsLane ? (laneStack ? { ...laneStack, half: 0 } : { ...(knobsLane.stays ? fillOwn : laneAgain), beside: true, half: 0 }) : low ? lowFill : fillOwn
  /* A knob in the panel has the finger: Play's page does not scroll under it (components/Knob). */
  const [knobHeld, setKnobHeld] = useState(false)
  /** The scenes and the chain side by side: filling the screen that way, or lined up. */
  const halves = fill ? fill.beside : lined
  /** A grid's box, filling the screen: its tiles' own width (the whole row for a half with no tiles), centred under its heading when one is over the other. */
  const fillGrid = (cols, wide) => [FILL_LANE, fill.beside ? null : CENTRED, { width: fill.beside && fill.half ? fill.half : cols > 0 ? gridWide(cols, wide, space.sm) : fillRow }]
  /* The chain's frame: a scroll the scenes' height when the chain has more rows than they do, lined up; a plain box otherwise. */
  const chainScrolls = lined && !fill && plan.scrolls
  const ChainFrame = chainScrolls ? ScrollView : View
  /*
   * The three measures of `round`, above, taken only where the tiles fill
   * the screen: on a phone held upright nothing here is listened for, and
   * Play is laid out and drawn exactly as it always was. Where the pedals
   * start is not taken while "Updating…" stands over them for a moment: it
   * goes, and the tiles would have moved for it twice.
   */
  const noteChainHead = bigTiles
    ? (e) => {
        if (!chainNow.late) noteRound('head', e.nativeEvent.layout.y)
      }
    : undefined
  const noteChainFoot = bigTiles ? (e) => noteRound('foot', e.nativeEvent.layout.height) : undefined
  const noteChainAlone = bigTiles
    ? (e) => {
        if (fitBlocks === 0) noteRound('alone', e.nativeEvent.layout.height)
      }
    : undefined
  const chainFrame = chainScrolls
    ? { style: { height: linedRowsTall(plan.rows, cell, space.sm) }, nestedScrollEnabled: true, contentContainerStyle: { paddingBottom: 0 } }
    : noteChainHead
      ? { onLayout: noteChainHead }
      : {}
  /* And Play centered on the screen, so the Duo's fold runs down the gap between the halves. */
  const centre = lined || seam ? foldInset(insets.left, insets.right) : fold
  /* The row each half's tiles share, lined up: half the page less the gap between the halves, worked out rather than measured, so the first frame after a switch is already the right width. */
  const laneRow = lined ? Math.max(0, (pageRow(playWidth, space.lg) - centre.left - centre.right - space.xl) / 2) : row
  /** Each half, lined up: its own width, never flex's share of the row (LANE says why). */
  const laneBox = lined ? [LANE, { width: laneRow }] : null
  /* Which tiles the plan sized: a kind it has none of (no pedals yet, with the cards of a first load in their place) is drawn as it always was. */
  const fillScenes = fill && fill.sceneCols > 0 ? fill.scene : null
  const fillPedals = fill && fill.chainCols > 0 ? fill.pedal : null
  /* A pedal's name a size up on a big tile: by the tile's shorter side, so a long tile's name is never stretched with it. */
  const pedalWords = fillPedals ? linedName({ height: fillPedals.high, width: fillPedals.wide }) : lined ? linedName({ height: cell, width: tileWidth(laneRow, pedalsAcross) }) : big ? linedName({ height: bigTall, width: tileWidth(row, BIG_FOUR_ACROSS) }) : undefined
  /** Each tile's height and width as drawn: the plan's, or as they always were. */
  const sceneHigh = fillScenes ? fillScenes.high : big ? bigTall : sceneTall
  const pedalHigh = fillPedals ? fillPedals.high : big ? bigTall : pedalTall
  const sceneWide = fillScenes ? fillScenes.wide : tileWidth(laneRow, sceneAcross)
  const pedalWide = fillPedals ? fillPedals.wide : tileWidth(laneRow, pedalsAcross)
  /** Each half's box: its tiles' own width, lined up's half, or the phone's column. */
  const sceneLane = fill ? fillGrid(fill.sceneCols, fill.scene.wide) : lined ? laneBox : { gap: space.sm }
  const chainLane = fill ? fillGrid(fill.chainCols, fill.pedal.wide) : lined ? laneBox : { gap: space.sm }
  /* Over a narrow grid the chain's heading has no room for its hold line beside it. */
  const holdRoom = !fill || gridWide(fill.chainCols, fill.pedal.wide, space.sm) >= HOLD_LINE_ROOM
  /*
   * ONE SIZE FOR EVERY SCENE'S NAME (lib/name-fit `together`): each tile says
   * the biggest size its name fits at, and every tile draws the smallest of
   * them, so a short name is not drawn twice the size of a long one beside it.
   * Kept by scene, and read only for the scenes this unit has.
   */
  const [sceneFits, setSceneFits] = useState({})
  const noteSceneFit = useCallback((i, size, name) => {
    setSceneFits((was) => (was[i]?.name === name && was[i]?.size === size ? was : { ...was, [i]: { name, size } }))
  }, [])
  /*
   * Only once every named scene has said, for the name it has now: until
   * then, and while any one fits at no size, every scene is drawn as it
   * always was, so the grid is never two sizes at once.
   */
  const sceneNameSize = useMemo(() => {
    const sizes = []
    for (let i = 0; i < (scenes.hasScenes ? scenes.count : 0); i++) {
      const name = sceneTileName(sceneNames, i)
      const told = sceneFits[i]
      if (told?.name !== name || told.size == null) return null
      sizes.push(told.size > 0 ? { size: told.size, fits: true } : { size: 0, fits: false })
    }
    return together(sizes)
  }, [sceneFits, sceneNames, scenes.hasScenes, scenes.count])
  /** Which block's channel picker is open, by effect id. */
  const [picking, setPicking] = useState(null)
  /* Closed, not only hidden: kept, the sheet came back over the new song's
     tiles the moment its chain landed, and a tap changed its block. */
  useEffect(() => {
    if (chainNow.elsewhere) setPicking(null)
  }, [chainNow.elsewhere])
  /* And on any other preset: a chain up from memory is drawn at once, and a
     sheet left open would be over the new song's block of the same number. */
  useEffect(() => setPicking(null), [chainNow.number])
  /* The looper's buttons, opened from the Looper pedal in the chain. */
  const [looping, setLooping] = useState(false)
  /*
   * HOLD A SCENE, HOLD THE PRESET'S NAME (lib/playHolds; "like scene names
   * and the preset name", Justin, 12 December 2026), for an account they
   * are open to (lib/usePlayHolds). `heldScene` is the scene whose menu is
   * up, by its index, and `presetHeld` whether the preset's is. A hold only
   * opens the menu: the scene is not switched and All presets is not
   * opened (a press that becomes a hold never fires the tap). A scene's
   * menu is offered where Edit would offer Rename (`renameHere`, Edit's own
   * rule asked from Play); the preset's wherever the unit and its preset
   * are known and the preset's button is live (it is shut while the link
   * is down, and a shut button takes no hold). Never over Stage view,
   * which has its own scene buttons.
   * Both are closed, not only hidden, on any other preset, as the pop-up
   * above is: a menu opened on scene 3 of one song is never the next
   * song's, and one whose hold stopped being offered does not come back.
   * What the rows do is in the two components; no name is written from
   * this file.
   */
  const playHolds = usePlayHolds()
  const renameHere = renameOnPlayHere({ opens: !!onEditChain, caps, elsewhere: chainNow.elsewhere || chainNow.known })
  const sceneHolds = sceneHoldHere({ on: playHolds && !stageView, hasScenes: scenes.hasScenes, rename: renameHere })
  const presetHolds = presetHoldHere({ on: playHolds && !stageView && !!onOpenPresets, device, preset })
  const [heldScene, setHeldScene] = useState(null)
  const [presetHeld, setPresetHeld] = useState(false)
  useEffect(() => {
    setHeldScene(null)
    setPresetHeld(false)
  }, [chainNow.number])
  useEffect(() => {
    if (!sceneHolds) setHeldScene(null)
  }, [sceneHolds])
  useEffect(() => {
    if (!presetHolds) setPresetHeld(false)
  }, [presetHolds])
  const holdScene = (i) => {
    logDebug('play', `scene ${i + 1} held`, 'its menu opened; the scene was not switched')
    setHeldScene(i)
  }
  const holdPreset = () => setPresetHeld(true)
  /* While the preset is up in the app's top bar (a phone on its side, `headUp`), the hold is that button's too: Play leaves its opener there (lib/playHead), and takes it back when the row comes down, the hold stops being offered, or Play goes. */
  useEffect(() => {
    setPlayHeadHold(headOver && presetHolds ? holdPreset : null)
    return () => setPlayHeadHold(null)
  }, [headOver, presetHolds])

  const channels = caps?.channelNames
  const slots = slotCount(caps)
  const conflict = hostConflict(remoteHosts(), remoteChosenHost())

  /*
   * PLAY'S ONE-TIME NOTES TAKE TURNS: ONE AT A TIME, IN THIS ORDER.
   *
   * On a 320 by 568 phone the demo card and the colours' one-time line
   * stood one above the other and pushed Tuner, Edit and Tap off the bottom
   * of Play. The browser had already learned it (its hold tip and its
   * colours line wait for the demo's line), and this is the phone doing the
   * same, for every note that can be up at the top of Play:
   *
   *   1. a purchase made on this phone that has not reached an account
   *      (OnlyOnThisPhone), first because it is money;
   *   2. the demo VP4's sentence (Vp4DemoNote), what a real VP4 does not do
   *      from the app yet, before anything is offered for one;
   *   3. the demo card (UnlockOffer);
   *   4. the quick tip on holding a block (Coach, below);
   *   5. how the watch is used (its sheet, below);
   *   6. "Match your unit’s colors in Settings" (ColoursNotice), last.
   *
   * The first three say whether they want the top of Play: true, false, or
   * null while the phone's storage has not answered them yet, so nothing
   * after them flashes up and away in the moment before they know. Each
   * waits while any before it wants it or has not answered (lib/coach
   * turnTaken). The startup card and the walkthrough are drawn by App in
   * place of this screen, so nothing here is ever up beside them.
   *
   * The quick tip and the watch's sheet have a "not answered yet" of their
   * own (`coachPending`, `watchPending`, below), for the colours line: it is
   * not asked for, or drawn, while either might still take the turn.
   */
  const [wants, setWants] = useState({ only: null, vp4: null, offer: null })
  const says = useMemo(() => {
    const say = (which) => (up) => setWants((was) => (was[which] === up ? was : { ...was, [which]: up }))
    return { only: say('only'), vp4: say('vp4'), offer: say('offer') }
  }, [])
  const noteBefore = (which) => turnTaken(wants, which)
  const notesUp = turnTaken(wants)

  /*
   * The channel tip, and the conditions it waits for.
   *
   * "This tip appears here - exactly when the gesture becomes useful." So it
   * does not open on the first launch, or the first time this screen is
   * drawn: it opens on the first preset that has blocks to hold AND a unit
   * with more than one channel to choose between. On anything else the tip
   * would be teaching a gesture that does nothing — the same hold is wired to
   * `undefined` down in the grid for exactly that reason.
   *
   * The chain has to have been read, too. A chain that failed leaves the last
   * blocks it knew on screen, and a tip over stale tiles is a tip about a
   * preset that may not be loaded.
   */
  const holdDoesSomething = chain === 'ok' && blocks.length > 0 && channels?.length > 1 && !chainNow.elsewhere && !chainNow.outline
  const [coach, setCoach] = useState(false)
  /*
   * Whether the phone's storage has answered for the tip yet, here. Until it
   * has, on a preset where the hold does something, the tip may be about to
   * take the turn, and what comes after it waits (`coachPending`). Found in
   * review: the demo card put away, the colours line and the tip asked the
   * storage in the same moment, the line answered first and was remembered
   * as said, and the tip came up over it before it was ever drawn.
   */
  const [coachHeard, setCoachHeard] = useState(false)
  const coachPending = holdDoesSomething && !coachHeard
  /* 'tip', then after Try it 'trying' until a block is held, then 'done'. */
  const [coachStage, setCoachStage] = useState('tip')

  useEffect(() => {
    if (!holdDoesSomething) return undefined
    /* Its turn after the notes at the top of Play (`wants`, above). */
    if (notesUp) return undefined
    let live = true
    coachSeen().then((seen) => {
      if (!live) return
      if (!seen) setCoach(true)
      setCoachHeard(true)
    })
    return () => {
      live = false
    }
  }, [holdDoesSomething, notesUp])

  /*
   * HOW THE WATCH IS USED, once, the first time a paired watch with the app on
   * it is seen from here. "We don't need to do a swipe left and right as long
   * as there's a thing that pops up the first time explaining how the user
   * uses the Apple Watch." Waits for the channel tip, so two cards never stack,
   * and for the notes at the top of Play: it is remembered the moment it is
   * shown, so it is not shown until its turn. The tip's turn includes the
   * moment before its answer (`coachPending`), or the sheet could be marked
   * seen and then go under a tip that answered second.
   *
   * And it has an unanswered moment of its own (`watchPending`), which the
   * colours line waits out. `paired` is read on every draw and the question
   * asked again when it changes, so a watch paired with Play open is noticed
   * and the colours line is never left waiting on a question nobody asked.
   */
  const [watchTip, setWatchTip] = useState(false)
  const [watchHeard, setWatchHeard] = useState(false)
  const paired = watchPaired()
  const watchPending = paired && !watchHeard
  useEffect(() => {
    if (coach || coachPending || notesUp || !paired) return undefined
    let live = true
    watchTipSeen().then((seen) => {
      if (!live) return
      if (!seen) {
        markWatchTip()
        setWatchTip(true)
      }
      setWatchHeard(true)
    })
    return () => {
      live = false
    }
  }, [coach, coachPending, notesUp, paired])

  /* Shown once, and remembered the moment it is shown rather than when it is
     answered — killing the app with the card up is not an accident to correct
     on the next launch. */
  const closeCoach = useCallback(() => {
    markCoach()
    setCoach(false)
  }, [])

  /* Try it waits for the hold rather than closing like Skip — see P5.trying. */
  const tryCoach = useCallback(() => {
    markCoach()
    setCoachStage('trying')
  }, [])

  /* And it notices the moment somebody does the thing: a channel picker
     opening is the hold having worked, so the card says so, once, and goes
     when Got it is pressed. */
  useEffect(() => {
    if (picking && coach && coachStage !== 'done') {
      markCoach()
      setCoachStage('done')
    }
  }, [picking, coach, coachStage])
  /* A hold where it opens the block's knobs (`knobsHere`, below): App opens them, and the quick tip hears the hold as it does the pop-up's. */
  const holdForKnobs = (eid) => {
    if (coach && coachStage !== 'done') {
      markCoach()
      setCoachStage('done')
    }
    onHoldBlock?.(eid)
  }

  /*
   * `arriving` is the screen being shown again rather than pulled down, and
   * then it reads only when the rig has nothing current: coming back from
   * the preset list, the preset just chosen is already being read, and doing
   * it all again here was two more preset dumps landing on a unit that was
   * still loading — the sound dropping "until the android app loads the new
   * page". Nor when the store has followed the unit since its last read,
   * however long ago: it listens on every screen. See rig.arrivedCurrent.
   */
  const reload = useCallback(async ({ arriving = false } = {}) => {
    if (arriving && (await arrivedCurrent())) return
    setRefreshing(true)
    try {
      await refreshAll()
      /* Pulling down reads the scene names fresh too, past anything kept. */
      if (!arriving) await rereadSceneNames()
    } catch {
      // refreshAll puts what it learned in the store, including the failure.
      // Nothing to add here that the screen is not already showing.
    } finally {
      setRefreshing(false)
    }
  }, [])

  /*
   * And again when the demo becomes a different unit.
   *
   * "It's not letting you switch to a different demo. It's stuck on the FM3."
   * Picking one rebuilt the simulated unit immediately — but this read ran
   * once, on mount, so the screen went on showing the old unit's presets, its
   * scenes and its chain. The rig underneath had changed and nothing had asked
   * it anything since.
   *
   * Harmless outside the demo: `demoUnit` never moves there, so this is the
   * same single read on mount it has always been.
   */
  const demoIs = useDemoUnit()

  useEffect(() => {
    reload({ arriving: true })
  }, [reload, demoIs])

  /*
   * Where a press of Previous or Next would land, or null when the button has
   * nothing to do.
   *
   * Two rules, not one, and the split is deliberate. Inside a setlist or the
   * stars the order wraps, because a running order does come back round to the
   * first song — that is `stepTarget`, the browser's own. Slot by slot has no
   * such order to come back to, so it stops at the ends: `stepSlot` knows how
   * many slots the unit reported and greys the button rather than sending a
   * press the unit is going to refuse.
   *
   * COUNTED FROM `stepsFrom`, NEVER FROM THE NUMBER ON SCREEN: a unit that
   * missed the question is preset -1 there, and Next from -1 loaded preset 0,
   * or went back to song 1 of the setlist (lib/lastKnown).
   */
  /*
   * AND NOT SLOT BY SLOT ON A VP4. It cannot say which preset it is on, so
   * "the next slot" is a guess from the last one this phone picked, and one
   * changed at its footswitch since makes Next land somewhere nobody meant.
   * A setlist or the stars know their own order and send the preset itself,
   * so those still step. With neither, the buttons say why (VP4_NO_STEP, or
   * on a computer too old for any of it the update words: vp4StepWords)
   * rather than doing nothing. Never in the demo, whose VP4 knows.
   */
  const noSlotSteps = vp4Here()
  const landing = (by) =>
    order
      ? stepTarget({ source, current: stepsFrom, delta: by, favourites, lists })
      : noSlotSteps
        ? null
        : stepSlot(stepsFrom, by, caps)

  /*
   * And the pedals of where each would land, read while nothing else is going
   * on, so the press puts them up with the name. "Preload the next one and
   * keep the previous one." See rig.readAhead.
   */
  const nextAt = landing(1)
  const lastAt = landing(-1)
  useEffect(() => readAhead([nextAt, lastAt]), [nextAt, lastAt])
  useEffect(() => () => readAhead([]), [])

  /*
   * The line under Next: the name of what it will load, or at the end of a
   * setlist that the set starts over. "'Next: song name' under the Next
   * button. You see what's coming before the count-in, so a wrong running
   * order gets caught in time."
   *
   * Asked about `nextAt` and nothing else, the same landing(1) the button is
   * greyed by and steps to, so it cannot name a different slot from the one
   * a press loads. And it is the preset list's own name for that slot
   * (presetNames.nameOf, the list Presets draws), for this unit: a change of
   * unit empties that list (rig readAll, forgetNames) before the new one's
   * names come in. `useNamesHeard` redraws as names arrive and never asks the
   * unit for one, because a name read from here can be a preset dump down the
   * serial port in the middle of a song (what may be asked, and when, is just
   * below). Not known yet is a blank line, never a guess. See nextWords.
   */
  useNamesHeard()
  /*
   * AND THOSE NAMES ARE ASKED OF THE UNIT AGAIN, a few at a time and only
   * while nothing is going on, on an FM3, FM9 or Axe-Fx III over Bluetooth or
   * its cable (lib/nameCheck): what Previous and Next will load, the preset
   * tiles, and the rows of the list down the side, whose names stood as they
   * were first learned however the presets were moved since.
   */
  const listRows = useRef(NO_TILES.numbers)
  useNameCheck('play', () => (awake ? [lastAt, nextAt, ...presetTiles.numbers, ...columnTiled.numbers, ...(column === 'list' ? listRows.current : NO_TILES.numbers)] : NO_TILES.numbers))
  const ahead = nextWords({ order, current: stepsFrom, next: nextAt, nameOf })

  /*
   * And the line under Previous, by the same rule the other way round: the
   * name of what it will load, or on song 1 of a setlist that it goes to the
   * end. "Can we add that to the previous button as well?" Asked about
   * `lastAt` and nothing else, the landing(-1) Previous steps to.
   */
  const behind = previousWords({ order, current: stepsFrom, previous: lastAt, nameOf })

  /*
   * Which press of Previous or Next is the newest, from these buttons or the
   * watch's (both come through `step`). Two quick Nexts had the skipped
   * song's scene and tempo sent onto the unit loading the next song. Only
   * the newest press's song is set up: rig.loadPreset answers false for a
   * load any newer one took over — from here, the preset list or Setlists'
   * Play — and this count is the second guard, for two from this screen.
   */
  const stepsRef = useRef(0)

  /* `at` is when it was pressed: now from the buttons, or when the phone heard a watch's Previous or Next. */
  const step = async (by, at = Date.now()) => {
    const next = landing(by)
    if (next === null) {
      // The end of the list. Wrapping round to slot 0 mid-set is worse than a
      // button that does nothing, so it does nothing and says so in the case.
      /* And on a computer that can't change a VP4's presets at all, only that (vp4StepWords). */
      if (!order && noSlotSteps) sayFault(vp4StepWords(caps))
      nope()
      return
    }
    thud()
    /* How long the link has been away so far, for the song's setup to ask after the load (rig.songLate). */
    const awayAtNext = awayNow()
    const mine = ++stepsRef.current
    /* Not awaited: the rig puts the new slot on screen immediately and confirms
       it behind that. Waiting here would make Next feel like it missed. */
    const loading = loadPreset(next, at)
    /* And the song's own scene and tempo, once its preset is in, when the
       setlist gives it some: one tap is the whole change between songs.
       ONLY ONCE THE SELECT HAS LANDED. A select that was dropped or refused
       leaves the unit on the last song, and that song's preset would be
       handed this song's scene. AND NOT LATE: a link that was away while the
       preset loaded held its reads, and the scene would go out seconds after
       Next, mid-verse (relay-rules songWouldLandLate) — so it is not sent,
       and said (rig.songLate). A link that stayed up changes nothing. AND
       ONLY FOR THE NEWEST PRESS (stepsRef, above): a song skipped past is
       not set up on the next one. */
    const song = order ? songFor(source, lists, next) : null
    if (song) {
      Promise.resolve(loading)
        .then((landed) =>
          landed === true && mine === stepsRef.current && !songLate(song, awayAtNext) ? applySong(song, { scene: writeScene, tempo: writeTempo }) : null
        )
        .catch(() => {})
    }
    /* The load itself, for a caller that has to say how it went: Siri (lib/siri). The buttons and the watch ignore it. */
    return loading
  }

  /*
   * A PRESET TILE (lib/playView): load that preset and, in a setlist, set
   * its song up, exactly as Next does once it knows where it lands (`step`,
   * above, whose rules about a late or skipped song are these). Kept beside
   * it and not inside it, so Previous and Next are the code they were.
   */
  const goTo = (next, at = Date.now()) => {
    const awayAtNext = awayNow()
    const mine = ++stepsRef.current
    const loading = loadPreset(next, at)
    const song = order ? songFor(source, lists, next) : null
    if (song) {
      Promise.resolve(loading)
        .then((landed) => (landed === true && mine === stepsRef.current && !songLate(song, awayAtNext) ? applySong(song, { scene: writeScene, tempo: writeTempo }) : null))
        .catch(() => {})
    }
    return loading
  }

  /*
   * PLAY'S HANDS, FOR WHAT IS BESIDE IT ON THE iPHONE DUO (lib/playHands;
   * components/DuoSides: the Gig and Preset tiles sides). Left after each
   * draw, and taken away with Play; nothing else reads them.
   */
  const handsSlots = slotCount(caps)
  const handsColour = presetSource === 'colour' ? sameColourAs(stepsFrom ?? null, handsSlots) : null
  useEffect(() => {
    setPlayHands(
      { step, goTo, current: preset?.number ?? null, from: stepsFrom ?? null, slots: handsSlots, order, starred: favourites, colour: handsColour, addressing: caps?.presets?.addressing, nextAt, lastAt, ahead, behind },
      [preset?.number, stepsFrom, handsSlots, order ? order.join(',') : '', favourites ? favourites.length : 0, presetSource, nextAt, lastAt, ahead?.shown, behind?.shown].join('|')
    )
  })
  useEffect(() => () => setPlayHands(null, ''), [])

  /*
   * DIMMED, NEVER MOVED. Opacity only — on the two grids and on the four
   * buttons at the foot that send something — so nothing on the screen is a
   * pixel out of place while the link is down, and nothing jumps when it is
   * back. Press's own `disabled` is not used: it recolours the words and
   * blocks the press, and a press while NOT CONNECTED is still answered, with
   * "Not sent — not connected". The tuner is left alone while it is open:
   * Stop tuner always goes. Setlists and Edit need no rig and stay as they are.
   */
  const dim = down ? DOWN_DIM : null
  const dimmed = dim ? { opacity: dim } : undefined

  /*
   * AND NOT CONNECTED NEVER UNDER A CARD. Each card at the top says where its
   * bottom edge is, and the word floats below whichever one is up (see
   * lib/tileGrid bandTop): on the smallest phones the fifteen-second advice
   * reached past a third of the way down and covered it.
   */
  const [cardEnd, setCardEnd] = useState({ fault: 0, advice: 0 })
  const endOf = (which) => (e) => {
    const { y, height } = e.nativeEvent.layout
    const end = Math.ceil(y + height)
    setCardEnd((was) => (was[which] === end ? was : { ...was, [which]: end }))
  }
  const adviceUp = lost && !lostAway && !error
  const bandAt = bandTop(viewport, error ? cardEnd.fault : adviceUp ? cardEnd.advice : 0, space.sm)

  /*
   * The button between the two: what they walk, and where you are in it.
   *
   * "Starred 3/7" is the third starred preset of seven; a setlist shows its
   * name. Off the list altogether it shows only the count, and Next goes to the
   * The word SETLIST sits above it because a lone "All" between Previous and
   * Next reads as a caption rather than as the button that decides what those
   * two do — and because setlist is what the thing IS called everywhere else
   * in the app. "Source" was the word for the mechanism: All, Starred or a
   * list, three things a programmer would group and nobody else would.
   */
  const at = order ? positionIn(order, stepsFrom) : 0
  const where = order ? (at ? `${at}/${order.length}` : `${order.length}`) : ''

  /* The foot's buttons: the stage floor, or 48 when the screen is asked to fit. */
  const foot = tight ? 48 : TAP
  /* Everything the six buttons show and do, for PlayFoot in whichever place this shape draws it. */
  const footing = {
    oneRow: shape.footRow,
    lined,
    foot,
    dimmed,
    behind,
    ahead,
    landing,
    noSlotSteps,
    order,
    step,
    source,
    favourites,
    lists,
    where,
    onOpenSetlists,
    caps,
    tunerOn,
    tunerHold,
    onOpenEdit,
    bpm,
    setTyping
  }
  /*
   * ON A PHONE HELD ON ITS SIDE (`low`): one row of five, as lined up, since
   * Setlists is in the preset's row there or up in the top bar; a thumb's 44
   * tall, where every point of height is the tiles'; and in a half beside a
   * tool, short words with no pictures (PlayFoot `short`), so five fit a row
   * about 350 across. Laid over the same list, so everywhere else it is the
   * list above, untouched.
   */
  if (low) Object.assign(footing, { lined: true, foot: LOW_HEAD, short: inSide })
  /* In one half of the Duo held upright: all six in one short row, as a small iPad has them, Setlists among them since the preset is up in the top bar. */
  if (stacked) Object.assign(footing, { oneRow: true, lined: false, foot: LOW_HEAD, snug: true })

  /*
   * THE PRESET'S ROW THERE, in the words Play's own button uses: its name,
   * and under it the slot with the way to all presets, since the line over
   * the button is not drawn. Said to the app's top bar too while the row is
   * up there for the height (`headUp`; lib/playHead, components/PlayHead),
   * and taken back out of it when the row comes down or Play goes.
   */
  const presetSays = (preset?.pending && !preset?.name) || (!preset && unitState === 'unknown') ? '…' : presetLabel(preset)
  const presetSlot = Number.isInteger(preset?.number) ? slotLabel(preset.number, caps?.presets?.addressing) : null
  const presetUnder = [presetSlot, onOpenPresets ? ALL_PRESETS : null].filter(Boolean).join(' · ') || undefined
  useEffect(() => {
    sayPlayHead(
      headOver
        ? {
            preset: presetSays,
            sub: presetUnder || '',
            edge: tagEdge(presetTag(preset?.number)) || null,
            /* No Setlists up there in the Duo's half: it is in Play's own row. */
            setlists: stacked ? null : order ? sourceLabel(source, { favourites, lists }) : 'All',
            where: where || '',
            on: Boolean(order)
          }
        : null
    )
  })
  useEffect(() => () => sayPlayHead(null), [])

  /*
   * STAGE VIEW GONE WITH THE TUNER ON (its Done, Android's back, the swipe
   * back, Settings): the tuner goes off with it. In Stage view the tuner is
   * a strip of its own, and on a big screen Play has no tuner over it at
   * all (`tunerBeside`), so a tuner left on would be the unit muted with
   * nothing on screen saying why, as a tuner's side that has gone never
   * leaves it (lib/twoSides tunerStops).
   */
  const stageViewWas = useRef(stageView)
  useEffect(() => {
    const was = stageViewWas.current
    stageViewWas.current = stageView
    if (was && !stageView && tunerHere) writeTuner(false)
  }, [stageView])

  /*
   * The Apple Watch's four pages, drawn from this screen and worked by its own
   * buttons: the scenes, the pedals, Previous and Next, the tuner. Nothing at
   * all on a build without the watch in it. See lib/watchBridge.
   */
  useWatchBridge(
    {
      preset,
      label: Number.isInteger(preset?.number) ? slotLabel(preset.number, caps?.presets?.addressing) : '',
      scene,
      sceneNames,
      sceneCount: scenesAll.hasScenes ? scenesAll.count : 0,
      /* Not another preset's: a tap would switch whatever shares the id. */
      chain: chainNow.elsewhere ? [] : blocks,
      /* What holding a pedal offers on the wrist: what holding its tile does
         here, so none on the outline (see the tiles' onLongPress) and none
         while another preset's chain is up. */
      channels: channels?.length > 1 && !chainNow.outline && !chainNow.elsewhere ? channels : [],
      /* And whether that hold offers quick edit on the wrist, the block's knobs under its channels (`watchQuick`, above): sent only to a watch that has said it knows how. */
      quickEdit: watchQuick,
      tunerOn,
      /* Shown on the unit alone, it is not read out on the wrist either. */
      tuning: tunerHere ? tuning : null,
      tunerOnUnit: tunerAt === 'unit',
      /* Down while Play is kept out of sight beside a tool filling the window (components/Sides), as when Play is not open at all. */
      awake,
      /*
       * Not while NOT CONNECTED: the watch shows its own "isn't connected"
       * page instead of buttons that would only be refused — EXCEPT WHILE
       * THE TUNER IS ON. Taking the watch's pages away takes its Tuner page
       * with them, and that page turns the tuner off as it goes (Pages.swift,
       * onDisappear: "Leaving the tuner page turns it back off"). That close
       * is never dropped, so it waited for the link and shut the unit's tuner
       * the moment the link came back, mid-tuning, or failed and left the
       * unit muted on it with both screens saying off. The watch can only
       * change by a build, so the phone keeps its pages up instead; a tap on
       * them is still refused at once by the rig while the link is down.
       */
      linked: Number.isInteger(preset?.number) && (!down || tunerOn),
      canPrevious: lastAt !== null,
      canNext: nextAt !== null
    },
    step
  )

  /*
   * And Siri's Next song and Previous song, which are these buttons: the same
   * step, the same landing, and the same reason a VP4 cannot step slot by
   * slot. Every Siri command but Tuner off works only while this is on
   * screen, which is what this says. See lib/siri.
   */
  useSiriPlay({ step, landing, stuck: () => (!order && noSlotSteps ? vp4StepWords(caps) : null) })

  /* Preset tiles (lib/playView), for an account Play's views are open to: over the scenes and the chain, where everything above the two is room the fit already leaves alone; or under them, right above Play's buttons (`presetsUnder`), where the layouts that end at the bottom of the page leave their measured height (`underLanes`). */
  const presetBlockDrawn =
    showsPresets(view) && presetTiles.numbers.length ? (
      <View key="preset-tiles" onLayout={(e) => setPresetBlock(e.nativeEvent.layout.height)}>
          <PresetTiles
            numbers={presetTiles.numbers}
            current={preset?.number ?? null}
            cols={presetAcross}
            tall={presetHigh}
            row={row}
            said={SOURCE_SAID[presetTiles.source]}
            labelOf={(n) => slotLabel(n, caps?.presets?.addressing)}
            nameOf={nameOf}
            tagOf={presetTag}
            onPick={(n) => goTo(n)}
            onGrid={setPresetGrid}
            dimmed={Boolean(dim)}
          />
      </View>
    ) : null

  /* A preset list or a column of preset tiles down the side of the scenes and pedals (lib/playView presetColumn), as tall as the room under the preset: a tap loads, as a preset tile does. */
  const presetColumnDrawn =
    sideWide > 0 ? (
      <View key="preset-column" style={{ width: sideWide, height: Math.max(0, fillRoom) }}>
        {column === 'list' ? (
          <PresetList
            key={listed.source}
            numbers={listed.numbers}
            current={preset?.number ?? null}
            said={SOURCE_SAID[listed.source]}
            labelOf={(n) => slotLabel(n, caps?.presets?.addressing)}
            nameOf={nameOf}
            tagOf={presetTag}
            onPick={(n) => goTo(n)}
            onRows={(rows) => {
              listRows.current = rows
            }}
            dimmed={Boolean(dim)}
            height={Math.max(0, fillRoom)}
          />
        ) : (
          <ScrollView nestedScrollEnabled scrollEnabled={Boolean(sideTiles?.scrolls)}>
            <PresetTiles
              numbers={columnTiled.numbers}
              current={preset?.number ?? null}
              cols={sideTiles?.cols ?? 2}
              tall={sideTiles?.tall ?? 44}
              row={sideWide}
              head={LANE_HEAD}
              said={SOURCE_SAID[columnTiled.source]}
              labelOf={(n) => slotLabel(n, caps?.presets?.addressing)}
              nameOf={nameOf}
              tagOf={presetTag}
              onPick={(n) => goTo(n)}
              dimmed={Boolean(dim)}
            />
          </ScrollView>
        )}
      </View>
    ) : null

  /*
   * THE PRESET'S BLOCK: its line, the scene names' refresh and the chain's
   * door, and the preset's own button. At the top of Play, or since 3.0.12,
   * for an account the choice is open to, at the bottom just over Previous and
   * Next (lib/presetPlace): "Can we make an option so that the preset menu
   * can be at the bottom of the screen, right above the other buttons?"
   * (Justin, 14 December 2026). The same block either way.
   */
  /*
   * THE FOOTSWITCH MIRROR'S SWITCHES: the unit's rows (or an FC's), the pages
   * (scenes, then effects, as many as there are switches), and on the page
   * shown what each switch is and does: a scene picked as Play's scene tile
   * picks it, a block switched or its boost tapped as Play's pedal does, and
   * held, its quick edit as a pedal's hold opens it.
   */
  const switchLayout = loadLayout(sync, device)
  const switchRows = showsSwitches(view) ? rowsFor(device, switchLayout) : []
  const switchPages = pagesFor({ count: switchCount(switchRows), scenes: scenesAll.hasScenes ? scenesAll.count : 0, effects: blocks.length, vp4: vp4Here() })
  const switchAt = Math.min(switchPage, Math.max(0, switchPages.length - 1))
  const switchItems = (() => {
    const pg = switchPages[switchAt]
    if (!pg) return []
    const out = []
    for (let i = pg.from; i < pg.to; i++) {
      if (pg.kind === 'scenes') {
        const hue = sceneColor(i, preset?.number)
        out.push({ caption: String(i + 1), label: sceneTileName(sceneNames, i), fill: hue.fill, ink: hue.ink, on: i === scene, onPress: () => writeScene(i) })
      } else {
        const block = blocks[i]
        const hue = blockColor(block.slug)
        const boost = pedalBoost(pedalUnit(device, lastUnit), block, boostKept, boostKey())
        const on = boost ? boost === BOOST.on : typeof block.bypassed === 'boolean' && !block.bypassed
        out.push({
          caption: block.channel || undefined,
          label: shortBlock(block),
          fill: hue.fill,
          ink: hue.ink,
          on,
          onPress: () => {
            if (chainNow.outline && typeof block.bypassed !== 'boolean') return
            if (boost) tapBoost(idOf(block))
            else writeBypass(idOf(block), !block.bypassed)
          },
          onLongPress: chainNow.outline ? undefined : () => (knobsHere ? holdForKnobs(idOf(block)) : setPicking(picking === idOf(block) ? null : idOf(block)))
        })
      }
    }
    return out
  })()

  /*
   * PLAY'S OWN TILES: every scene, every pedal and the looper, made once
   * here and drawn in the page below; or, with the iPhone Duo standing like a
   * laptop, on its bottom screen at the size that screen gives them
   * (`laptop`; components/LaptopView). One of each, so a tap, a hold, a
   * colour or a word can never be one thing on Play and another there.
   */
  const sceneTiles = sceneOrderFor(sceneLayout, laptop ? (scenesAll.hasScenes ? scenesAll.count : 0) : scenes.count, loadSceneOrder(sync)).map((i) => {
    /* This preset's own colour where it has one ("Just this
       preset"), then yours for every preset, then the look's. */
    const hue = sceneColor(i, preset?.number)
    return (
      <Tile
        key={i}
        caption={String(i + 1)}
        label={sceneTileName(sceneNames, i)}
        /* The rule under the name, from his mockup of this screen.
           Scenes wear one; the chain tiles below do not, which is
           how he drew them. */
        bar={!stacked}
        snug={stacked}
        fill={hue.fill}
        ink={hue.ink}
        picked={hue.picked}
        on={i === scene}
        height={sceneHigh}
        haptic={thud}
        onPress={() => writeScene(i)}
        /* Held, for an account it is open to: this scene's menu, and no switch (lib/playHolds). */
        onLongPress={sceneHolds ? () => holdScene(i) : undefined}
        /* Amber round the live one, as in the browser: every scene
           can be the same red now, and so can an AM4's drive. */
        ring
        /* Two lines, a size down, at every width: "Scene names
           cut short." Wrapping fixes it for everyone, hold or no
           hold: a name is never something to hold a scene for. */
        wrap
        /* As big as its tile has room for: "the text is bigger on
           screens that allow it, and if there's more scenes like on
           an FM3, the text can shrink" (lib/name-fit). */
        fit
        fitCap={sceneNameSize}
        onFit={(size, name) => noteSceneFit(i, size, name)}
        style={{ width: sceneWide }}
        use="scene"
      />
    )
  })
  const pedalTiles = blocks.map((block) => {
    const hue = blockColor(block.slug)
    /* Named here rather than inline: the word the unit uses for this is
       not a word anybody says out loud, and it has no business sitting
       next to the text that gets drawn. */
    /* Read ahead of the switch, on or off not said yet: dim and no
       word, so the ones that are on light up rather than half of
       them flipping from On to Off. */
    /* And every pedal of a real VP4 the player has not tapped: nothing
       reads a VP4's on/off (lib/vp4-safety VP4_ON_OFF_UNKNOWN). Its
       tap still goes — it turns the effect off first. */
    /* On an AM4 the amp's pedal is its boost (lib/am4-boost): Boost on, Boost
       off, Amp off while the amp itself is off in this scene, and no word
       until the unit has said, with a dashed edge. Lit for Boost on only.
       The word is always seen (Tile mustSay). Its tap is rig.tapBoost,
       which sends the boost and never a bypass; the amp's own on and off
       is on its page in Edit. */
    const boost = pedalBoost(pedalUnit(device, lastUnit), block, boostKept, boostKey())
    const unread = boost === BOOST.unknown || boost === BOOST.other
    const unknown = boost ? unread : (chainNow.outline || vp4Here()) && typeof block.bypassed !== 'boolean'
    const engaged = boost ? boost === BOOST.on : !unknown && !block.bypassed
    const state = boost ? boostWord(boost) || '\u00a0' : unknown ? '\u00a0' : engaged ? 'On' : 'Off'
    return (
      <Tile
        key={idOf(block)}
        label={shortBlock(block)}
        /* The whole name from 550 points of row, where it fits; the three letters otherwise, as always. */
        full={shape.names ? pedalName(block) : undefined}
        nameSize={pedalWords}
        icon={showIcons ? blockIcon(block.slug) : undefined}
        iconOwn={showIcons ? blockIconOwn(block.slug) : undefined}
        topLeft={state}
        topRight={block.channel || undefined}
        mustSay={!!boost}
        saysLeft={boost ? boostLabel(boost) : undefined}
        unread={!!boost && unread}
        fill={hue.fill}
        ink={hue.ink}
        picked={hue.picked}
        on={engaged}
        /* A switch: grey when off, if that is the choice in Settings → Colours. */
        effect
        height={pedalHigh}
        /* A pedal read ahead of the switch, whose on or off the unit
           has not said yet: a tap would be a guess, so it waits. */
        onPress={() => {
          if (chainNow.outline && typeof block.bypassed !== 'boolean') return
          if (boost) tapBoost(idOf(block))
          else writeBypass(idOf(block), !block.bypassed)
        }}
        /* Not on the outline: a channel waits for the chain read. */
        onLongPress={
          channels?.length > 1 && !chainNow.outline
            ? () => (knobsHere ? holdForKnobs(idOf(block)) : setPicking(picking === idOf(block) ? null : idOf(block)))
            : undefined
        }
        style={{ width: pedalWide }}
        use="pedal"
      />
    )
  })
  const looperPedal = looperTile ? (
    <Tile
      key="looper"
      label={shortBlock(looperHere)}
      icon={showIcons ? blockIcon('looper') : undefined}
      topLeft={vp4Looper ? looperState : 'Rec'}
      topRight={vp4Looper ? undefined : 'Play'}
      pair={!vp4Looper}
      fill={looperHue.fill}
      ink={looperHue.ink}
      picked={looperHue.picked}
      on={vp4Looper ? looperHere.bypassed === false : !looperHere.bypassed}
      effect
      height={pedalHigh}
      onPress={() => setLooping(true)}
      onLongPress={() => setLooping(true)}
      /* "Looper" from 550 points of row, as the other pedals spell theirs. */
      full={shape.names ? pedalName(looperHere) : undefined}
      nameSize={pedalWords}
      style={{ width: pedalWide }}
      use="looper"
    />
  ) : null

  const presetHead = (
        <View style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: color.silkFaint, fontSize: font.micro, letterSpacing: 1.5 }}>
              {presetLine(Number.isInteger(preset?.number) ? slotLabel(preset.number, caps?.presets?.addressing) : null, slots)}
            </Text>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              {/*
                What is up here rather than down among the scenes.

                This corner takes you OFF the screen, which is the honest
                grouping: everything below the preset name acts on the rig you
                are playing, and this does not. It is also the corner furthest
                from where a thumb rests during a song.

                The speaker and Setup used to be in this row too. They are on the
                bar at the top of the app now, where the browser keeps them — see
                components/TopBar.

                A ✦ Tone button stood here until the tone designer was taken out
                of the app. A row that closes up around a button it was not given
                is the same row either way.
              */}
              {/*
                EDIT IS NOT HERE ANY MORE. "On the phone versions move the edit
                button down to the bottom tab bar exactly like it's set up on the
                web app." It sat up here beside the preset name on the reasoning
                that neither of them acts on the rig you are playing — true, and
                it put the way to the bench in the row your eye goes to first,
                at 36 points, above everything you actually press on a stage.

                The browser has always had it on the bottom bar beside the tuner
                and the tempo. That bar is the strip for what you do BETWEEN
                songs rather than during one, which is exactly what opening the
                chain is.
              */}
            </View>
          </View>

          {/*
            The preset is a button now, not a heading.

            It reads the same and does the thing the browser's does: tapping it
            opens every slot by name. Previous and Next stay either side of it
            because they are the mid-song controls and a list is not — but
            "get me to SCHISM" was unanswerable on this screen until now.
          */}
          {/*
            "…" rather than "Untitled" for the one round trip between pressing a
            preset and the unit saying what it is called. The slot is already in
            the line above, so nothing here is a guess. See rig.loadPreset.
          */}
          {/* And while nothing is read at all (Looking…): no preset is not one named "Untitled". */}
          {/* Lined up, the preset runs the whole width with Setlists at its right-hand end: the one row the halves do not split, and Setlists stays in reach without a seventh button in the bottom row. */}
          <View style={lined ? PRESET_ROW : undefined}>
          <Press
            grow={lined}
            label={(preset?.pending && !preset?.name) || (!preset && unitState === 'unknown') ? '…' : presetLabel(preset)}
            sub={onOpenPresets ? ALL_PRESETS : undefined}
            /* No list picture on the left any more: "take that off of that
               one", and make the name "a little bit bigger". The chevron on
               the right still says the tap opens something. */
            after={onOpenPresets ? chevronIcon : undefined}
            labelSize={songBig(view) ? font.lead + 14 : font.lead + 2}
            height={songBig(view) ? TAP * 2 : tight ? TAP : TAP + 12}
            disabled={!onOpenPresets}
            onPress={onOpenPresets}
            /* Held, for an account it is open to: this preset's menu, and All presets is not opened (lib/playHolds). */
            onLongPress={presetHolds ? holdPreset : undefined}
            accessibilityHint={presetHolds ? PRESET_HOLD.hint : undefined}
            /* The preset's colour tag, as a bar down the left of its button —
               the bar its row in the list wears, by the same rule
               (lib/colourPage tagFill). None for a preset without one, so
               Play is as it was for everybody who never tags one; `bar`
               keeps the button's own corner and glass either way, so only
               the bar comes and goes from one preset to the next. */
            bar
            style={[{ paddingHorizontal: space.lg }, tagEdge(presetTag(preset?.number))]}
            use="preset-name"
          />
          {lined ? <SetlistsPress {...footing} height={tight ? TAP : TAP + 12} style={SETLISTS_BESIDE} /> : null}
          </View>
          {/* The Setlist view: what Next loads, by name, as a button that loads it (lib/playView songBig). */}
          {songBig(view) && ahead.shown ? <Press label={`Next: ${ahead.shown}`} after={chevronIcon} height={TAP} onPress={() => void step(1)} accessibilityLabel={ahead.said} /> : null}

        </View>
  )

  return (
    <View style={{ flex: 1 }}>
      {fitted ? (
        <View
          /* Fit's answer, laid out unseen and untouchable: its size changing
             is what lets the overflow check look again (`laid`, above). */
          pointerEvents="none"
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          collapsable={false}
          onLayout={(e) => setLaid(`${e.nativeEvent.layout.width}:${e.nativeEvent.layout.height}`)}
          style={{ position: 'absolute', left: 0, top: 0, width: fitted.fxCols, height: fitted.tile, opacity: 0 }}
        />
      ) : null}
      <ScrollView
        style={{ flex: 1 }}
        /* The viewport, and everything in it: fit is the difference between
           the two, less the grids. And how wide Play is, from the same
           measurement, so the two always change together. */
        onLayout={(e) => {
          setViewport(e.nativeEvent.layout.height)
          setPlayWidth(e.nativeEvent.layout.width)
        }}
        onContentSizeChange={(_w, h) => setContent(h)}
        contentContainerStyle={
          shape.wide
            ? {
                /* The page no wider than PAGE_MAX, centered, as the browser's;
                   the fold's padding on the spread layout; and only the
                   section gap under the chain, since the buttons are in their
                   own strip below. */
                width: '100%',
                maxWidth: PAGE_MAX,
                alignSelf: 'center',
                paddingTop: space.lg,
                paddingLeft: space.lg + centre.left,
                paddingRight: space.lg + centre.right,
                gap: tight ? space.md : space.lg,
                paddingBottom: tight ? space.md : space.lg
              }
            : {
                padding: space.lg,
                gap: tight ? space.md : space.lg,
                paddingBottom: tight ? space.lg : space.xxl
              }
        }
        /* On a phone held on its side, the same page with less over, under and between (LOW_GAP): said after the page's own, so it takes its place there and nowhere else. */
        {...(brief ? { contentContainerStyle: shape.wide ? [LOW_PAGE_WIDE, { paddingLeft: space.lg + centre.left, paddingRight: space.lg + centre.right }] : LOW_PAGE } : null)}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => fire('pull down on Play', () => reload())} tintColor={color.silkDim} />
        }
        /* Only ever off while a knob in the panel where the scenes were is held (`knobsLane`); everywhere else it is on, as always. */
        scrollEnabled={!(knobHeld && knobsLane)}
      >
        {/* The first thing on the first screen, because the top of it is where
            an eye starts. A fault is not in here any more: it floats over the
            screen (the Toast at the end), so it never moves what is under it. */}
        {/* One at a time, each in its turn (`wants`, above). */}
        {/* The free trial's days left, tappable to buy; and the demo's one card about the trial (7 November 2026). */}
        <TrialLine onUnlock={onUnlock} />
        <UnlockOffer onUnlock={onUnlock} waiting={noteBefore('offer')} onWant={says.offer} />
        {/* The demo's VP4 says what a real one doesn't do from the app yet, once, as the browser's banner does. */}
        <Vp4DemoNote waiting={noteBefore('vp4')} onWant={says.vp4} />
        {/* Paid in the demo with no account yet: see the component. */}
        <OnlyOnThisPhone onAccount={onAccount} onWant={says.only} />
        {/* "Match your unit’s colors in Settings", once: last, after every other note. Pressed, it opens Settings → Colors. */}
        {awake ? <ColoursNotice waiting={notesUp || coach || watchTip} unanswered={coachPending || watchPending} onOpen={onOpenColours} /> : null}
        {/* The demo's one card about the free trial, after a few minutes, once every note before it is away. */}
        {/* Neither of these two, nor the quick tip below, on a Play nobody can see (`awake`): drawn again, and asked again, when it is back. */}
        {awake ? <DemoTrialNudge onUnlock={onUnlock} waiting={notesUp || coach || watchTip} /> : null}
        {conflict ? <Note tone="fault">{conflict}</Note> : null}
        {missingCard ? (
          <ComputerCard
            words={missingCard.words}
            buttons={[
              ...(missingCard.keep ? [{ label: missingCard.keep, onPress: () => keepThisOne() }] : []),
              /* And where the unit is, when the one driven has none and another has one: its buttons, as the card below has them. */
              ...missingCard.buttons.map((b) => ({ key: b.name, label: b.short, sub: b.sub, onPress: () => chooseHost(b.name) })),
              ...(onOpenUnits ? [{ label: missingCard.list, onPress: () => onOpenUnits() }] : [])
            ]}
          />
        ) : null}
        {/* Each button is Which unit's own proved pick: nothing switches until it is pressed. */}
        {/* The unit over the computer, as Which unit has them: one line cut the computer's name on a narrow phone. */}
        {whereCard ? <ComputerCard words={whereCard.words} buttons={whereCard.buttons.map((b) => ({ key: b.name, label: b.short, sub: b.sub, onPress: () => chooseHost(b.name) }))} /> : null}

        {/* ---------------------------------------------------------- preset */}
        {/* On a phone held on its side (`low`): a mark of no height where the preset's row starts, measured for the tiles' room; then the row itself, the preset over the scenes' half and Setlists over the chain's with Play alone, Setlists at the row's end in a half, and no row at all while it is up in the app's top bar (`headUp`). */}
        {low ? <View collapsable={false} onLayout={(e) => setLowTop(e.nativeEvent.layout.y)} style={LOW_MARK} /> : null}
        {low ? (
          headUp ? null : (
            <View onLayout={(e) => setHeadTall(Math.round(e.nativeEvent.layout.height) + LOW_GAP)} style={inSide ? PRESET_ROW : PRESET_HALVES}>
              <Press
                grow
                label={presetSays}
                sub={presetUnder}
                after={onOpenPresets ? chevronIcon : undefined}
                labelSize={font.lead}
                height={LOW_HEAD}
                disabled={!onOpenPresets}
                onPress={onOpenPresets}
                onLongPress={presetHolds ? holdPreset : undefined}
                accessibilityHint={presetHolds ? PRESET_HOLD.hint : undefined}
                bar
                style={[LOW_PRESET, tagEdge(presetTag(preset?.number))]}
                use="preset-name"
              />
              <SetlistsPress {...footing} grow={!inSide} height={LOW_HEAD} style={inSide ? SETLISTS_IN_HALF : LOW_PRESS} />
            </View>
          )
        ) : presetAtBottom || stacked ? null : (
          presetHead
        )}

        {presetsUnder ? null : presetBlockDrawn}

        {/* The scenes and the chain: one under the other, as always, or lined up side by side (`lined`). */}
        <View
          onLayout={(e) => setLanesAt(e.nativeEvent.layout.y)}
          style={knobsLane ? LANES_KNOBS : halves ? (fill ? LANES_FILL : LANES) : { gap: tight ? space.md : space.lg }}
          /* On a phone held on its side with Play alone, each grid in the middle of its own half, whatever room its squares leave. */
          {...(low && !inSide && halves && fill ? { style: LANES_LOW } : null)}
          /* With a column of presets down its side (lib/playView presetColumn): a row from the page's left edge, the column first. */
          {...(sideWide > 0 ? { style: LANES_KNOBS } : null)}
        >

        {/* ------------------------------------------------- a column of presets */}
        {presetColumnDrawn}

        {/* ----------------------------------------------------- a block's knobs */}
        {/* Derek's panel, where the scenes were (`knobsLane`): as tall as the room under the preset, with its own scroll, so the blocks beside it never move for it. */}
        {knobsLane ? (
          <View style={[KNOBS_BOX, { borderColor: color.rule, width: knobsLane.panel, height: Math.max(0, fillRoom) }]}>
            <BlockSide eid={knobsAt} onClose={onCloseKnobs} onScrollLock={setKnobHeld} onMove={onHoldBlock} />
          </View>
        ) : null}

        {/* ---------------------------------------------------------- scenes */}
        {/*
          Two across, named, and each one its own colour — the browser's Play
          screen, tile for tile.

          Four across with nothing but a numeral was a reading task: eight
          identical panels, and between two bars of a song you are counting
          squares. Two across buys the width for the NAME, which is the thing a
          player actually thinks in — RHYTHM, LEAD, CLEAN — and the colour means
          the right tile is found before any of it is read.

          The number stays, small, above the name. It is what the unit calls the
          scene and what a setlist written on paper says.
        */}
        <LaneStack keep={sideWide > 0} on={sideWide > 0 && !knobsLane && Boolean(fill) && !fill.beside} wide={fillRow} gap={fillAsk.between}>
        <LaneStack on={Boolean(knobsLane && laneStack)} wide={laneWide} gap={fillAsk.between}>
        {scenes.hasScenes && (!knobsLane || laneStack) ? (
          <View style={sceneLane}>
            {/*
              "Keep having issues showing the scene names on the AM4. Have a way to
              refresh them." Beside the heading, the size of the heading: a thing
              reached for now and then, not a control on the stage.
            */}
            <View style={lined || fill ? LANE_HEADING : { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Label>Scenes</Label>
              {/*
                On an AM4 over Bluetooth too, now. "It does say refresh names
                already right above the scenes, so if they click refresh names,
                it should do it." Its names come in the whole stored preset, a
                few seconds of it there (lib/bleWire am4SceneNames): read once
                when a preset is first seen, remembered after, and read again
                only from here.
              */}
              <RefreshNames />
            </View>
            <View
              onLayout={(e) => {
                setGrid(e.nativeEvent.layout.width)
                setSceneGrid(e.nativeEvent.layout.height)
              }}
              style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, opacity: dim ?? 1 }}
            >
              {/* Drawn in the layout's order, but each tile is still its own
                  scene: "5" says 5, wears 5's colour and selects scene 5. */}
              {sceneTiles}
            </View>
          </View>
        ) : null}

        {/* ---------------------------------------------------------- blocks */}
        {/* Lined up with no scenes, the chain keeps its own half. */}
        {lined && !fill && !scenes.hasScenes ? <View style={laneBox} /> : null}
        <View onLayout={noteChainAlone} style={hideChain ? HIDDEN : chainLane}>
          {/*
            "Where it says chain above the pedals, also put hold to switch
            channels. So users know that they can just hold the things to switch
            between channels, A B C and D." Beside the heading, in the heading's
            own size, the way Refresh names sits beside Scenes. Only when a hold
            does something: a unit with no channels has nothing to switch.
            Where the hold's pop-up carries the block's knobs it says "Hold for
            quick edit" (lib/holdPop), his words of 12 November 2026.
          */}
          <View style={lined || fill ? LANE_HEADING : { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            {/* A button where Edit has a chain editor to open (lib/chainTap, above): the word, and a small chevron after it, so it reads as a way in. */}
            <ChainHead onPress={chainTap ? onEditChain : null} says={chainHeading(chain)}>
              <Label icon={chainIcon}>{chainHeading(chain)}</Label>
            </ChainHead>
            {channels?.length > 1 && blocks.length && holdRoom ? (
              <Text numberOfLines={1} style={{ flexShrink: 1, color: color.silkDim, fontSize: font.micro, letterSpacing: 1.5, textTransform: 'uppercase' }}>
                {knobsHere ? HOLD_FOR_KNOBS : popKnobs ? HOLD_FOR_QUICK_EDIT : HOLD_FOR_CHANNELS}
              </Text>
            ) : null}
          </View>

          {chain === 'failed' && !chainNow.elsewhere ? (
            <Note tone="warn">{CHAIN_OUT_OF_DATE} Pull down to ask again.</Note>
          ) : null}

          <ChainUpdating chain={chainNow} />

          {/* A VP4 over Bluetooth is sent presets and scenes and read nothing (lib/bleVp4.js): its chain is empty because it cannot be read, and Play says that, not that the preset is empty. */}
          {blocks.length === 0 && chain === 'ok' && !chainNow.elsewhere ? (
            <Note>{vp4Here() && overBluetooth(caps) ? VP4_OVER_BLUETOOTH : CHAIN_EMPTY}</Note>
          ) : null}
          {quickBuildOnPlay ? (
            <Press
              label={QUICK_BUILD_TITLE}
              sub={QUICK_BUILD_SUB}
              tone="signal"
              on
              onPress={() => {
                askQuickBuild()
                onOpenEdit()
              }}
            />
          ) : null}

          {/*
            The channel tip, directly over the tiles it is about.

            Inside the chain's own block rather than at the top of the screen,
            because "this tip appears here" is a promise about WHERE: the
            gesture it describes belongs to the squares eight points below it,
            and a card up by the preset name would be describing something off
            the bottom of somebody's phone.
          */}
          {awake ? <Coach open={coach && !notesUp} stage={coachStage} onTry={tryCoach} onSkip={closeCoach} onDone={closeCoach} /> : null}

          {/*
            A wrapped grid of coloured tiles, which is the browser's chain and
            also the unit's own screen.

            A full-width row per block was honest and unreadable: seven rows of
            "Delay 1 / Channel A" is a list to be read top to bottom, and it
            pushed the tempo and the tuner off the bottom of the phone. Four
            across fits the whole chain in the space two rows used to take, and
            the colour does the finding — the drive is red on the AM4's display,
            so it is red here.

            The abbreviation is shortName's, shared with the browser: DLY, and
            DLY 2 only when there is more than one, because a preset can hold a
            second delay without holding the first.

            Tapping still toggles. The channel moved into the tile as a sub-line
            and onto a hold, because a separate square per block doubled the
            number of targets on the busiest part of the screen.
          */}
          {/* Lined up with more rows of pedals than the scenes have (a chain of more than sixteen), the chain's half scrolls inside itself rather than every tile shrinking: the frame is the scenes' height. Otherwise the frame is a plain box and changes nothing. */}
          <ChainFrame {...chainFrame}>
          <View
            /* Both grids measure, because a unit that reports no scenes never
               draws the other one and these tiles would have no width. */
            onLayout={(e) => {
              setGrid(e.nativeEvent.layout.width)
              setBlockGrid(e.nativeEvent.layout.height)
            }}
            /* Dimmed a little while they are only the outline: this preset's
               pedals, the chain read still finishing behind them. */
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, opacity: dim ?? (chainNow.late ? 0.55 : chainNow.outline ? 0.72 : 1) }}
          >
            {chainNow.elsewhere ? (
              <View style={{ width: '100%', height: held?.height || undefined, overflow: 'hidden' }}>
                <ChainWait
                  chain={chainNow}
                  height={pedalHigh}
                  cards={held ? held.count : 4}
                  width={held ? pedalWide : 84}
                  overlay={!!held}
                />
              </View>
            ) : pedalTiles}
            {/*
              The Looper's pedal. Not an on/off switch like the others — see
              STAGE_HIDDEN, which still keeps the looper out of the on/off
              tiles — but the door to Record, Play and Stop. Tapping it opens
              the looper's buttons; it never bypasses the block.

              Rec in the top left and Play in the top right, the two corners
              an effect uses for On/Off and its channel, with the picture
              between them. "Looks like we need to fix the overlapping play
              word on the looper": the whole phrase in one corner reached past
              the middle of the tile at three and four across, and the picture
              sat on top of Play. They are one phrase, so they are a pair:
              where either has no room beside the picture, neither is drawn.
            */}
            {looperPedal}
          </View>
          </ChainFrame>
          {/* Why a real VP4's pedals say nothing until tapped. Always there on
              a VP4, so nothing moves when it would go; the browser says the same. */}
          {vp4Here() && blocks.length && !chainNow.elsewhere ? (
            <Text onLayout={noteChainFoot} style={{ color: color.silkDim, fontSize: font.small }}>{VP4_ON_OFF_UNKNOWN}</Text>
          ) : null}

        </View>
        </LaneStack>
        </LaneStack>
        {sideWide > 0 && listResizes({ view, fold: viewRoom.fold }) ? <ListLine line={sideWide} row={fullRow} fold={viewRoom.fold} posture={posture} height={Math.max(0, fillRoom)} /> : null}
        </View>

        {presetsUnder ? presetBlockDrawn : null}

        {/* The footswitch mirror, in the scenes' and pedals' place (lib/footswitchMirror). */}
        {showsSwitches(view) ? (
          <FootswitchMirror
            rows={switchRows}
            pages={switchPages}
            items={switchItems}
            page={switchPage}
            onPage={setSwitchPage}
            layouts={layoutsFor(device)}
            slug={device}
            layout={switchLayout}
            onLayout={(l) => {
              saveLayout(sync, device, l)
              setSwitchPage(0)
            }}
            width={Math.max(0, pageRow(playWidth, space.lg))}
          />
        ) : null}

        {/* The preset's block at the bottom, just over Previous and Next, where the player chose it (presetAtBottom). */}
        {presetAtBottom ? <View style={{ marginTop: tight ? space.md : space.lg }}>{presetHead}</View> : null}

        {/* ------------------------------------------------------------ foot */}
        {/*
          Previous / Next, then Tuner and Tap. One block at the bottom, which is
          the browser's own arrangement and was Justin's correction to it:

          "Move Previous / Next directly above the bottom tap bar."

          They sat up by the preset name, which is where you READ, not where your
          thumb rests. The phone had them there too — the same mistake, made a
          second time — so stepping presets was at the top of the screen and the
          tuner was off the bottom of it.
        */}
        {/* In the page under 550 points of row, as it always was; from there in
            its own strip fixed to the bottom, below the page (`footFixed`). */}
        {shape.footFixed ? null : <PlayFoot {...footing} />}

        {/*
          NO FOOTER. "Get rid of the everything you change here text at the bottom
          of the screen."

          It explained where changes land — true, and the kind of thing you read
          once and then scroll past for the rest of the app's life. The bar at the
          top already says which unit is being driven and that the link is up,
          which is the part that goes on mattering.
        */}
      </ScrollView>

      {/*
        THE SIX BUTTONS FIXED TO THE BOTTOM, from 550 points of row: in their
        own strip under the page rather than at the end of it, so a short
        preset leaves its spare room above them and they never float up the
        screen. Its width and padding are the page's, so its buttons line up
        with the tiles over them, and on the spread layout the gap between
        its two halves is the fold. Never drawn under 550: there they are in
        the page, as they always were.
      */}
      {shape.footFixed ? (
        <View
          style={[{
            borderTopWidth: StyleSheet.hairlineWidth,
            /* The bottom bar of glass: the top bar's frosted fill and the light along its top, under its soft rim. No blur: nothing scrolls under it. */
            borderTopColor: color.glassRim,
            backgroundColor: color.glassBar,
            boxShadow: color.glassTop,
            paddingTop: space.sm,
            paddingBottom: tight ? space.lg : space.xxl
          }, brief ? LOW_STRIP : null]}
        >
          <View
            style={{
              width: '100%',
              maxWidth: PAGE_MAX,
              alignSelf: 'center',
              paddingLeft: space.lg + centre.left,
              paddingRight: space.lg + centre.right
            }}
          >
            <PlayFoot {...footing} />
          </View>
        </View>
      ) : null}

      {/*
        WHAT COMES UP OVER PLAY, on Play's own frame and never inside its
        scrolling page: the tempo box, the channel picker, the Looper, the
        tuner and the Apple Watch tip. Each is a modal, so where it sits in
        here moves nothing on the screen; what it sits IN decides what can
        take it away. Inside the page, anything that ever draws the page
        again in another shape (the iPhone Duo opened or folded, an iPad's
        divider dragged, a layout for a wider screen) could take an open
        picker with it, and a tempo typed half-way into the box. This frame
        is the one part of Play that every shape of screen keeps, so a resize
        leaves each one open as it was.

        The volume is not among them any more: the speaker moved to the bar at
        the top of the app, which is where the browser keeps it, and the sheet
        moved with the button that opens it. See components/TopBar.
      */}
      {/*
        The channel picker, over the screen rather than inside it.

        "When holding a block to change channel have it be an overlay on the
        screen instead of inserting itself into the screen like the web
        version." It opened underneath the chain, which pushed everything below
        it down — so the tiles a thumb was aimed at moved while the thumb was on
        its way, on the one screen where that can happen mid-song.
      */}
      {/*
        Typing a tempo, high on the screen.

        "When holding tap button to manually enter tempo the keyboard blocks the
        numbers so you can see what your typing." It was in the foot — which is
        where a thumb rests and therefore exactly where the keyboard opens.
      */}
      <TempoBox
        open={typing}
        bpm={bpm}
        range={tempoRange(device, caps?.via)}
        onSet={writeTempo}
        onClose={() => setTyping(false)}
      />

      <ChannelSheet
        block={chainNow.elsewhere || chainNow.outline ? null : blocks.find((b) => sameBlock(b, picking)) || null}
        channels={channels}
        onClose={() => setPicking(null)}
        onPick={(ch) => {
          writeChannel(picking, ch)
          /* With the line that says what the channel plays (lib/popNow), the pop-up stays up: the line and the knobs change to the channel tapped. Only where the pop-up drew knobs for THIS block (popKnobsFor, as ChannelSheet asks): a block with none (`knobs: false`) has its channels alone and no line, and a tap closes it as ever. */
          const shown = chainNow.elsewhere || chainNow.outline ? null : blocks.find((b) => sameBlock(b, picking)) || null
          if (!popStaysOpen({ knobs: popKnobsFor(popKnobs, shown), on: popNowOn })) setPicking(null)
        }}
        knobs={popKnobs}
        onSwapped={(id) => setPicking(id)}
        blocks={blocks}
        elsewhere={chainNow.elsewhere}
        held={picking}
      />

      {/* A held scene's menu and the held preset name's (lib/playHolds), on Play's own frame as the pop-up above is. */}
      <SceneHold index={heldSceneNow({ here: sceneHolds, held: heldScene, count: scenes.count })} onClose={() => setHeldScene(null)} />
      <PresetHold open={presetHolds && presetHeld} rename={renameHere} onClose={() => setPresetHeld(false)} />

      <Sheet open={looping && !!looperHere && !chainNow.elsewhere} onClose={() => setLooping(false)} title="Looper">
        {looperHere ? <Looper block={looperHere} /> : null}
      </Sheet>

      {/* Closing the tuner stops it at the unit, which is what the button does. It says NOT CONNECTED itself: nothing here is drawn over it. */}
      {/* Not over Stage view, which has the tuner as a strip of its own (below). */}
      <Tuner on={tunerHere && !tunerBeside && !stageView} reading={tuning} onClose={() => writeTuner(false)} down={down} />

      {/* The Apple Watch's one-time tip, after the channel tip: a sheet like
          the others, so on the frame with them. On an Android phone it is a
          Wear OS watch's, by the same turn and the same once (lib/coach's
          key: no Android phone has ever been shown the Apple Watch's), with
          its own title laid over the Apple Watch's (lib/wearHere) and
          watchHow's lines in a Wear OS watch's words. It comes up there only
          for an account the Wear OS watch is open to: watchPaired says no
          for any other (lib/watchBridge). */}
      <Sheet open={watchTip && !coach && !notesUp} onClose={() => setWatchTip(false)} title="Your Apple Watch" {...(onWear() ? { title: WEAR_TIP_TITLE } : null)} note="Fractal Remote is on your watch">
        <View style={{ gap: space.md }}>
          {watchHow().map((line) => (
            <Text key={line} style={{ color: color.silk, fontSize: font.small, lineHeight: 21 }}>
              {line}
            </Text>
          ))}
          <Press label="Got it" tone="signal" on onPress={() => setWatchTip(false)} />
        </View>
      </Sheet>

      {/*
        NOT CONNECTED, OVER THE TILES AND NEVER AMONG THEM. "When the link
        drops, Play says so right away. The tiles go dim under NOT
        CONNECTED." A word floating in the middle of the screen, where the
        eye already is, rather than a row that would push the scenes down
        under a thumb on its way to one. Not a Toast: the top of the screen
        is the fault's and the advice's, one card at a time, and this is not
        a card — it says what is true for as long as it is true, and goes the
        moment the link is back. It takes no touch, so a tap through it
        reaches the tile beneath and is told, in a note under the word, that
        it went nowhere.
      */}
      {down || droppedNote ? (
        <View
          pointerEvents="none"
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
          /* Above the tiles, whose own elevation is 3, as the Toast is: on Android the higher one is drawn on top. */
          style={{ position: 'absolute', left: space.lg, right: space.lg, top: bandAt, alignItems: 'center', gap: space.sm, zIndex: 1, elevation: 6 }}
        >
          {down ? (
            <View
              style={{
                paddingHorizontal: space.lg,
                paddingVertical: space.sm,
                borderRadius: radius.pill,
                borderWidth: 1,
                borderColor: color.fault,
                backgroundColor: color.chassis,
                /* Opaque over the tiles, and the glass's light along its top (lib/glass glassFloat). */
                boxShadow: color.glassTop
              }}
            >
              <Text style={{ color: color.fault, fontSize: font.small, fontWeight: '700', letterSpacing: 2 }}>{NOT_CONNECTED}</Text>
            </View>
          ) : null}
          {/* And a tap that went nowhere, for its few seconds: under the word while the link is down, on its own when it was dropped as late with the link up. */}
          {droppedNote ? (
            <View style={{ paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.md, backgroundColor: color.panel, boxShadow: color.glassTop }}>
              <Text style={{ color: color.silk, fontSize: font.small, textAlign: 'center' }}>{droppedNote}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/*
        THE FAULT, OVER THE SCREEN AND NEVER IN IT. "Can we just have it be
        like an overlay toast notification that doesn't move the screen at
        all?" In the scrolling content it was one more row above everything,
        and the foot slid down under a thumb already on its way to Tap. It
        also counted toward the fit, so every tile shrank to make room for it.
      */}
      <Toast open={!!error} onLayout={endOf('fault')}>
        {error ? (
          <Note tone="fault" onDismiss={clearError}>
            {error}
          </Note>
        ) : null}
        {/*
          And what to do about it, when this app can tell.

          A message that says what went wrong and offers nothing to do next is
          where the guide came from. fixFor reads the message for a handful of
          plain signals; anything it cannot place gets no button, which is the
          honest answer — a wrong fix offered confidently costs more than no fix
          offered at all.

          Its own conditional rather than a fragment inside the note's: the note
          above is read by a test for the exact shape that makes it dismissible,
          and wrapping it was how that broke.
        */}
        {error && onOpenFix && fixFor(error) ? (
          <Press
            label={fixById(fixFor(error)).title}
            sub="What to try"
            height={44}
            onPress={() => onOpenFix(fixFor(error))}
          />
        ) : null}
        {/*
          REPORT THIS, over Bluetooth only, with the fault's own words
          going with it. Its own conditional, for the same reason What to
          try has one. One compact button: the card is up for seconds
          (lib/fault-rule) and floats over the tiles. Never on the dropped
          tap's note under NOT CONNECTED, which is not a fault (`dropped`,
          drawn above), and never through a computer, whose faults the
          Feedback form already takes.
        */}
        {error && onReport && overBluetooth(caps) ? (
          <Press label="Report this" sub="Bluetooth" height={44} onPress={() => onReport(error)} />
        ) : null}
      </Toast>

      {/*
        AND WHAT TO CHECK WHEN THE COMPUTER HAS GONE, over the screen like the
        fault and never in it. "App keeps jumping back-and-forth from this
        page every few seconds instead of offering suggestions on what to
        check." The waiting screen used to cover this screen at every drop;
        now this one stays, DISCONNECTED says the link is down, and after
        fifteen seconds of it the waiting screen's own advice and buttons
        float here, until the computer answers or the ✕ puts them away.
        Never with the fault up: one card at a time, in the same place.
      */}
      <Toast open={lost && !lostAway && !error} onLayout={endOf('advice')}>
        <Note tone="warn" onDismiss={() => onPutAway?.()}>
          {noComputer ? (
            <NoComputerWords email={noComputer.email} />
          ) : (
            <UnlessPage>
              Can’t reach your computer. Open the Fractal Remote app on the computer, and check the computer is
              awake. If it was working a moment ago, give it a minute: it comes back by itself.
            </UnlessPage>
          )}
        </Note>
        {/* The download link to their inbox, under the words that say no
            computer was ever set up, and only then. A label at 44 like the
            two below, so the card is one height whatever it says and NOT
            CONNECTED under it stays put (components/SendLinkButton.js).
            And never the Bluetooth line Phone & computer draws under
            that button (NoComputerOtherWay): this card
            does not scroll, the line roughly doubled it, and on a 320-point
            phone NOT CONNECTED went off the bottom. Troubleshooting, below,
            opens the fix that says it. */}
        {noComputer ? <SendLinkButton email={noComputer.email} height={44} /> : null}
        <Press label="Look for the computer again" height={44} onPress={() => onLookAgain?.()} />
        {onOpenFix ? <Press label="Troubleshooting" height={44} onPress={() => onOpenFix('connect')} /> : null}
      </Toast>

      {/*
        STAGE VIEW, over all of it (`stageView`, above): what this screen
        already knows, drawn big, and this screen's own calls. The same
        `step` Previous and Next press (so a setlist song is set up, and only
        the newest of two quick presses), the same landing they are greyed
        by, the same lines under them, writeScene and writeTuner as the
        tiles and the Tuner button send them, and the Tuner button only
        where this unit has one, by the rule the button below uses.
      */}
      {/* And with the Duo standing like a laptop, drawn for its two screens instead: Play's own tiles and Play's own row of buttons on the flat one. */}
      {stageView && laptop ? (
        <LaptopView
          presetName={presetSays}
          presetSlot={presetSlot || ''}
          presetNumber={preset?.number ?? null}
          scene={scenesAll.hasScenes ? scene : null}
          sceneNames={sceneNames}
          sceneCount={scenesAll.hasScenes ? scenesAll.count : 0}
          canNext={nextAt !== null}
          ahead={ahead}
          setlist={setlistOn(source, lists) !== null}
          bpm={bpm}
          tunerOn={tunerHere}
          tuning={tuning}
          down={down}
          dim={DOWN_DIM}
          notes={songNotes && setlistOn(source, lists) !== null}
          scenes={sceneTiles}
          pedals={chainNow.elsewhere ? [] : looperPedal ? [...pedalTiles, looperPedal] : pedalTiles}
          says={chainNow.elsewhere || chain !== 'ok' ? chainHeading(chain) : vp4Here() && overBluetooth(caps) ? VP4_OVER_BLUETOOTH : CHAIN_EMPTY}
          foot={<PlayFoot {...footing} lined short={false} foot={LAPTOP_FOOT} />}
          onOpenPresets={onOpenPresets}
          onDone={onCloseStageView}
        />
      ) : null}
      {stageView && !laptop ? (
        <StageView
          presetName={presetSays}
          presetSlot={presetSlot || ''}
          presetNumber={preset?.number ?? null}
          scene={scenesAll.hasScenes ? scene : null}
          sceneNames={sceneNames}
          sceneCount={scenesAll.hasScenes ? scenesAll.count : 0}
          onScene={writeScene}
          onStep={step}
          canPrevious={lastAt !== null}
          canNext={nextAt !== null}
          behind={behind}
          ahead={ahead}
          setlist={setlistOn(source, lists) !== null}
          bpm={bpm}
          tunerOffered={caps?.tuner !== false}
          tunerOn={tunerOn}
          tunerHere={tunerHere}
          tuning={tuning}
          onTuner={() => writeTuner(!tunerOn)}
          onTunerHold={tunerHold}
          down={down}
          dim={DOWN_DIM}
          notes={songNotes && setlistOn(source, lists) !== null}
          /* Across the Duo's fold, where Play's screen has one (lib/foldSeam) and the Duo extra is on (App). */
          spread={stageSpread && viewFold}
          onDone={onCloseStageView}
        />
      ) : null}
    </View>
  )
}

/**
 * How wide a tile is when `n` of them share a row.
 *
 * A percentage rather than a measured width: the gap between tiles is real
 * pixels and the row is however wide the phone is, so asking for exactly 100/n
 * puts the last tile of every row on a line of its own. Two points of slack per
 * tile is what leaves room for the gaps at every one of the five sizes.
 */
/**
 * How wide one tile is when `n` share a row of `width` points.
 *
 * MEASURED RATHER THAN A PERCENTAGE, for two reasons that only show up on
 * hardware. `flexGrow: 1` fills the row, which is right until the last row is
 * short — nine blocks four across leaves one on its own, and it stretched the
 * whole width of the screen: a reverb the size of the preset name beside four
 * normal tiles. And a percentage cannot pay for the gaps, so four at 22% leave
 * a ragged strip down the right.
 *
 * The browser gets both for free from a CSS grid, which has real columns. This
 * is a wrapped row, so the arithmetic is done here: the row less its gaps,
 * divided by the tiles in it, and rounded down to the screen's pixels — see
 * lib/tileGrid for the tablet that wrapped every row without it.
 */
const tileWidth = (width, n) => tileWidthIn(width, n, space.sm, PixelRatio.get())

/**
 * PLAY'S SIX BUTTONS: Previous, Setlists and Next over Tuner, Edit and Tap.
 *
 * At the end of Play's page under 550 points of row, exactly as they always
 * were; from there in a strip fixed to the bottom, below the page, so on a
 * short preset the spare room gathers above them and Previous, Next and Tap
 * never move from preset to preset (the browser's .gig-foot does the same).
 * On the spread layout (`oneRow`, lib/playShape `footRow`) they are one
 * row in two halves: the three that change the preset on the left, the tools
 * on the right, so with Play centered on the iPhone Duo's fold the fold runs
 * between Next and Tuner. Tap is the rightmost in every shape: only Tuner
 * and Edit are ever left out (a unit with no tuner, nowhere to edit).
 *
 * Its own component so the one set of buttons can be drawn in either place;
 * everything it shows and does is Play's, handed in by name.
 */
function PlayFoot({
  oneRow,
  lined = false,
  /* In a half on a phone held on its side: each button's word alone (shortOf, below), so five fit a row about 350 across. */
  short = false,
  /* In one half of the Duo held upright: each button no taller than `foot` with two lines in it, whatever the phone's text size (snugOf, below). */
  snug = false,
  foot,
  dimmed,
  behind,
  ahead,
  landing,
  noSlotSteps,
  order,
  step,
  source,
  favourites,
  lists,
  where,
  onOpenSetlists,
  caps,
  tunerOn,
  tunerHold,
  onOpenEdit,
  bpm,
  setTyping
}) {
  const previous = (
    <Press
      grow
      label="Previous"
      icon={chevronIcon}
      flip
      /* What Previous will load, on a line as tall as Next's, so the two words sit level. */
      under={behind.shown}
      /* The word and the name drawn smaller rather than cut: "Previ..." over "OLIVIA RODRI..." on a third of an iPhone (Press `fit`), at one size with Next's. */
      fit
      fitWith={STEP_BESIDE_PREVIOUS}
      accessibilityLabel={behind.said}
      height={foot}
      disabled={landing(-1) === null && !(noSlotSteps && !order)}
      onPress={() => step(-1)}
      style={dimmed}
    />
  )
  const setlists = <SetlistsPress grow order={order} source={source} favourites={favourites} lists={lists} where={where} onOpenSetlists={onOpenSetlists} height={foot} />
  const next = (
    <Press
      grow
      label="Next"
      after={chevronIcon}
      under={ahead.shown}
      fit
      fitWith={STEP_BESIDE_NEXT}
      accessibilityLabel={ahead.said}
      height={foot}
      disabled={landing(1) === null && !(noSlotSteps && !order)}
      onPress={() => step(1)}
      style={dimmed}
    />
  )
  /*
    Tuner and Tap on one row, and the tempo ON the Tap button rather than
    beside it as its own heading with a forty-point number. That number
    was answering "what is this preset at" with a third of the screen; on
    the button it answers the same question and costs nothing.

    Tuner only where the unit has one. Absent means unknown — an older
    host predating the flag — and unknown still gets to try.
   */
  const tuner = caps?.tuner !== false ? (
    <Press
      grow
      label={tunerOn ? 'Stop tuner' : 'Tuner'}
      /* The longer words have the button to themselves: with the picture beside them they ran to its edge on a phone. */
      icon={tunerOn ? undefined : tunerIcon}
      /* For the line under it, below, and given with or without that line: a button learns its width as it is first drawn (Press `fit`), which is before the unit is known. */
      fit="line"
      tone="live"
      on={tunerOn}
      height={foot}
      onPress={() => writeTuner(!tunerOn)}
      /* Chosen to show on the unit alone (lib/tunerWhere): nothing of it is on this screen, so the button says how to bring it back. */
      {...(tunerHold ? { onLongPress: tunerHold, under: TUNER_HOLD_SAYS, accessibilityHint: TUNER_HOLD_HINT } : null)}
      style={tunerOn ? undefined : dimmed}
    />
  ) : null
  /*
    The way to the bench, in the middle. "Let's move the edit button to
    the center and the tap tempo button to the right."

    It sat on the right because it is the only one of the three that
    leaves this screen, and last felt like the place for that. What
    that reasoning missed is which hand is holding the phone: the
    right edge is where a thumb rests, and the button under the thumb
    should be the one pressed mid-song, not the one pressed between
    them.
   */
  const edit = onOpenEdit ? (
    <Press grow label="Edit" icon={editIcon} height={foot} onPress={onOpenEdit} />
  ) : null
  /*
    Tap Tempo on the right, where the thumb is.

    The one thing in this app that must never be sent twice. A parameter
    arriving twice leaves the unit where it was; a beat arriving twice is
    a beat that never happened, so the relay excludes this route from its
    retry.

    Hold it to type a tempo: "on the tap button, let's do where they hold
    the tap button they can manually enter in the beats per minute they
    want."
   */
  const tap = (
    <Press
      grow
      /* "Change the label on the tap tempo button to just say Tap." */
      label="Tap"
      accessibilityLabel={Number.isFinite(bpm) ? `Tap tempo, ${Math.round(bpm)}` : 'Tap tempo'}
      sub={Number.isFinite(bpm) ? String(Math.round(bpm)) : undefined}
      icon={tempoIcon}
      tone="signal"
      height={foot}
      onPress={tapTempo}
      onLongPress={() => setTyping(true)}
      /* "A green light dot ... that flashes at the current tempo." */
      badge={<TempoDot bpm={bpm} />}
      style={dimmed}
    />
  )
  /*
   * ON THE SPREAD LAYOUT, PREVIOUS AND NEXT AT THE TWO ENDS. "This is an
   * iPad screenshot can you make it so the previous Next buttons are the
   * buttons on the end of each side?" (Justin, 31 October 2026.) One row,
   * Previous on the far left and Next on the far right, the way a pedal
   * board's step switches sit, with Setlists and Tuner in the left half and
   * Edit and Tap in the right: Tap beside Next, where the thumb is. The
   * opened iPhone Duo is the same row, with its fold between the halves.
   * Under the line it stays today's two rows of three, whose own ends are
   * Previous and Next already.
   */
  /*
   * LINED UP, ONE ROW OF FIVE (lib/linedPlay): Previous at the far left,
   * Tuner, Edit and Tap in the middle, Next at the far right, Justin's A1.
   * Setlists is at the end of the preset's row there, so it is not here.
   */
  /*
   * AND IN A HALF ON A PHONE HELD ON ITS SIDE (`short`), the same five with
   * the word alone: the buttons above, each given SHORT over what it had
   * (shortOf), so what a press does, what it says to a screen reader and
   * when it is dimmed are the button's own.
   */
  if (lined && short) {
    return (
      <View style={FOOT_ROW}>
        {shortOf(previous, SHORT_PREVIOUS)}
        {shortOf(tuner, { label: tunerOn ? 'Stop' : 'Tuner' })}
        {shortOf(edit)}
        {shortOf(tap)}
        {shortOf(next)}
      </View>
    )
  }
  if (lined) {
    return (
      <View style={FOOT_ROW}>
        {previous}
        {tuner}
        {edit}
        {tap}
        {next}
      </View>
    )
  }
  /*
   * The two shapes below are keyed apart, so turning the one into the other
   * makes new Views: reused, the two-row shape's rows (laid out one under
   * the other) would hand FOOT_HALF their heights as its flex basis, the
   * way the lined-up halves once got theirs (LANE says how), and the halves
   * would come out unequal with the middle gap off the Duo's fold.
   */
  const own = snug ? snugOf : (button) => button
  return oneRow ? (
    <View key="one-row" style={FOOT_ONE_ROW}>
      <View style={FOOT_HALF}>
        {own(previous)}
        {own(setlists)}
        {own(tuner, tunerOn ? STOP : null)}
      </View>
      <View style={FOOT_HALF}>
        {own(edit)}
        {own(tap)}
        {own(next)}
      </View>
    </View>
  ) : (
    <View key="two-rows" style={{ gap: space.sm }}>
      <View style={FOOT_ROW}>
        {previous}
        {setlists}
        {next}
      </View>
      <View style={FOOT_ROW}>
        {tuner}
        {edit}
        {tap}
      </View>
    </View>
  )
}

/**
 * SETLISTS: what Previous and Next walk, and where you are in it. Among the
 * six buttons at the foot, or lined up at the end of the preset's row; the
 * same button in both places.
 */
function SetlistsPress({ grow = false, order, source, favourites, lists, where, onOpenSetlists, height, style }) {
  return (
    <Press
      grow={grow}
      caption="Setlists"
      label={order ? sourceLabel(source, { favourites, lists }) : 'All'}
      sub={where || undefined}
      tone="signal"
      on={Boolean(order)}
      height={height}
      disabled={!onOpenSetlists}
      onPress={onOpenSetlists}
      style={style}
    />
  )
}

/* Lined up, the preset's row: the preset growing to fill it, Setlists at its end. */
const PRESET_ROW = { flexDirection: 'row', gap: space.sm }
const SETLISTS_BESIDE = { minWidth: 150 }
/* On a phone held on its side with Play alone: the preset over the scenes' half and Setlists over the chain's, the halves' own gap between them. */
const PRESET_HALVES = { flexDirection: 'row', gap: space.xl }
/* The row's two buttons keep to their 44 with two lines in them. */
const LOW_PRESS = { paddingVertical: space.xs }
const LOW_PRESET = { paddingHorizontal: space.lg, paddingVertical: space.xs }
/* In a half there, Setlists at the end of the preset's row, as wide as its words. */
const SETLISTS_IN_HALF = { minWidth: 86, paddingVertical: space.xs }
/* What Previous, Tuner, Edit, Tap and Next say in a half there (PlayFoot `short`): the word alone, a size down, with no picture and no preset's name under it. Laid over each button's own list, so it is the button it always was with fewer things in it. */
const SHORT = { icon: undefined, after: undefined, under: undefined, labelSize: font.small }
const SHORT_PREVIOUS = { ...SHORT, label: 'Prev' }
/* And less padding down each side of the word, beside whatever the button's own style was. */
const SHORT_PAD = { paddingHorizontal: space.xs }
/** One of Play's buttons with the word alone: itself, with SHORT (and `more`) laid over what it had. Nothing for a button this unit does not have. */
const shortOf = (button, more) => (button ? cloneElement(button, { ...SHORT, ...more, style: [button.props.style, SHORT_PAD] }) : null)
/** One of them with less over and under its words (PlayFoot `snug`). */
const SNUG = { paddingVertical: 1, paddingHorizontal: space.xs }
const snugOf = (button, more) => (button ? cloneElement(button, { ...more, style: [button.props.style, SNUG] }) : null)
/* "Stop tuner" is wider than a sixth of that row. */
const STOP = { label: 'Stop', accessibilityLabel: 'Stop tuner' }

/* The spread layout's one row of buttons, in two halves with the gap between them in the middle. */
const FOOT_ONE_ROW = { flexDirection: 'row', gap: space.sm }
/* Previous and Next drawn at one size (Press `fitWith`): each names the other. */
const STEP_BESIDE_PREVIOUS = ['Next']
const STEP_BESIDE_NEXT = ['Previous']
const FOOT_HALF = { flex: 1, flexDirection: 'row', gap: space.sm }
/* Under the line, each of the two rows of three. */
const FOOT_ROW = { flexDirection: 'row', gap: space.sm }

/**
 * Which channel a block is on.
 *
 * Each channel keeps its own model and settings, and the SCENE remembers which
 * one this block plays — which is the fact worth having in front of somebody
 * before they change it, because it is the difference between "this sounds
 * different now" and "scene 2 sounds different now".
 *
 * The same words the browser uses, because they are the same fact.
 */
/* How long the hold pop-up stays held still with no word from a knob (components/Knob says it at every move). */
const HELD_STALE_MS = 2500
/* The amp's on and off over the channels: a row shorter than theirs, so the knobs keep their height (components/AmpOnOff). */
const AMP_ON_OFF_TALL = 44

function ChannelSheet({ block, channels, onClose, onPick, knobs = false, onSwapped = null, blocks = null, elsewhere = false, held: asked = null }) {
  /* Given its capital where it came in small letters (an AM4's amp through a computer comes as "amp"), as the knobs panel's title is (lib/blockTitle). */
  const name = titled(block?.name || block?.slug || '')
  /*
   * THE AMP'S OWN ON AND OFF, where its pedal on Play is its boost (an
   * AM4's amp: lib/ampOnOff, components/AmpOnOff). "Can you add a button in
   * the hold to edit menu on the amp only where you can turn the amp block
   * on and off as well as change the channels?" (Justin, 2 December 2026.)
   * Over the channels, in both pop-ups, so it is in reach with them.
   */
  const ampOnOff = useAmpOnOff(block)
  /*
   * WITH THE BLOCK'S KNOBS OVER THE CHANNELS (`knobs`, from Stage's popKnobs;
   * lib/holdPop): "have the knobs only pop up above the channels so some one
   * can quick change a setting" (Justin, 10 November 2026). The knobs scroll
   * in the sheet (components/PopKnobs, Edit's own); the channels are its
   * foot, so they are under a thumb the moment it opens and never scroll
   * away, a little shorter than alone so the knobs have the height. A pick
   * writes the channel; where the line that says what it plays is drawn
   * (lib/popNow) the sheet stays up, and otherwise it closes, as it always
   * has. Not
   * for a block the wire has no knobs for (popKnobsFor), and with `knobs`
   * false the sheet below is the one it always was.
   */
  const withKnobs = popKnobsFor(knobs, block)
  /* A knob has the finger: the sheet holds still under it (components/Knob). Let go with the knobs. */
  const [held, setHeld] = useState(false)
  useEffect(() => {
    if (!withKnobs) setHeld(false)
  }, [withKnobs])
  /*
   * AND LET GO OF WHEN THE LAST FINGER LIFTS, whoever had it. "This isn't
   * letting me swipe down to see what's below it" (Justin, 21 November 2026,
   * a reverb's pop-up that would not scroll). A knob asks for the hold as a
   * finger lands on it and hands it back when it lets go; a touch it never
   * got to finish (taken from it, or never granted) left the hold on, and
   * the sheet still for as long as it stayed open. The log says when this
   * had to do it.
   */
  const heldNow = useRef(false)
  heldNow.current = held
  /*
   * AND A HOLD NOTHING HAS RENEWED IS LET GO OF. "It won't let me scroll, so
   * I can see the bottom part" (Justin, 23 November 2026, a reverb's pop-up
   * again, after the fix above). A knob says it has the finger as it lands
   * and again at every move (components/Knob); a hold with no such word for
   * HELD_STALE_MS has no finger turning anything, whatever became of its
   * release, and the sheet scrolls again. The log says when this had to.
   */
  const heldAt = useRef(0)
  const holdStill = useCallback((on) => {
    heldAt.current = Date.now()
    setHeld(on)
  }, [])
  useEffect(() => {
    if (!held) return undefined
    const t = setInterval(() => {
      if (Date.now() - heldAt.current < HELD_STALE_MS) return
      logDebug('play', 'the hold pop-up was held still with no knob turning', 'let go, so it scrolls')
      setHeld(false)
    }, 500)
    return () => clearInterval(t)
  }, [held])
  const fingersOff = useCallback(() => {
    if (!heldNow.current) return
    /* After the knob's own release, which runs first where it runs at all. */
    setTimeout(() => {
      if (!heldNow.current) return
      logDebug('play', 'the hold pop-up was still held with no finger on it', 'let go, so it scrolls')
      setHeld(false)
    }, 0)
  }, [])
  /*
   * A NAM BLOCK'S POP-UP OFFERS ITS CAPTURES' LIBRARY (components/
   * Tone3000Quick, which says where and for whom): a button over the knobs,
   * and the library's page in the knobs' place, in this same sheet, until a
   * capture is got or Back is tapped. `came` is what the block said it is
   * playing when a Get handed the sheet back. Both are the held block's:
   * another block, or the pop-up closed, starts with neither. Only in the
   * pop-up that has the knobs ("the quick edit screen"): the one with the
   * channels alone is word for word what it was.
   */
  const library = useTone3000Door(withKnobs ? block : null, withKnobs ? null : block)
  const [browsing, setBrowsing] = useState(false)
  const [came, setCame] = useState('')
  /* Save beside the title once a Get has handed the pop-up back (components/SaveAfterGet). */
  const keep = useSaveAfterGet(came)
  /*
   * AND A SAVE MADE HERE THAT HAS LANDED GOES BACK TO PLAY (lib/popSaved):
   * "After hitting save on this screen, have it go back to the play screen
   * automatically" (Justin, 1 December 2026). Only the pop-up it was
   * confirmed in closes, and only once the unit has it; Play then says
   * "Saved" under the top bar. A save that failed leaves this up, with why,
   * and so does one that lands while this pop-up is in use, with its own
   * Saved line.
   */
  /* Which pedal's pop-up this is, by what Play is holding (`held`), never by `block`: the chain is read again as a save lands, and `block` can be nothing for that moment with the pop-up still wanted. */
  const here = asked ?? null
  const savedFrom = useRef(null)
  /*
   * Touches on the pop-up's page, counted as each ends (the sheet's own
   * word for it, which the knobs' hold already listens to). One since the
   * save was confirmed means the pop-up is being used for something else,
   * and it is not shut. The Save button is in the title's row, not the
   * page, so the Confirm tap itself is never one. A channel picked in the
   * knobs pop-up's foot is not on the page either, and says so itself:
   * where a pick keeps the pop-up open, it is somebody using it.
   */
  const touches = useRef(0)
  const touchesAtSave = useRef(0)
  const touchOver = useCallback(() => {
    touches.current += 1
    fingersOff()
  }, [fingersOff])
  useEffect(() => {
    if (!keep.saving) return
    savedFrom.current = here
    touchesAtSave.current = touches.current
  }, [keep.saving])
  /* The pop-up closed while a save is out: where it began is let go of, so the same pedal held again is a pop-up opened since, left up with its own Saved line, like another pedal's. */
  useEffect(() => {
    if (here === null) savedFrom.current = null
  }, [here])
  useEffect(() => {
    if (!keep.landed) return
    /* In use as it lands (lib/popSaved): its page touched since the save was confirmed, a finger on a knob, a number box still open, a list or a swap over it (lib/sheetsUp: this sheet and one more), or on its captures' library. */
    const touched = touches.current !== touchesAtSave.current
    const typing = TextInput.State?.currentlyFocusedInput?.() != null
    const busy = touched || heldNow.current || typing || sheetsUp() > 1 || (browsing && library.offered)
    const does = popSavedDoes({ from: savedFrom.current, now: here, busy })
    savedFrom.current = null
    if (does === 'stay') return
    saySaved(keep.landed.text)
    keep.clear()
    if (does !== 'close') return
    logDebug('play', 'the hold pop-up closed itself', 'its save landed: back to Play')
    onClose()
  }, [keep.landed])
  /* A held amp swapped for a NAM block (components/AmpToNam): the pop-up becomes that block's, and opens on its captures. */
  const openOn = useRef(null)
  const ampSwap = useAmpSwap(
    block,
    onSwapped &&
      ((id, note) => {
        openOn.current = id
        onSwapped(id, note)
      })
  )
  /* Any held pedal swapped for another from a list (components/SwapBlock): the pop-up becomes the new block's. */
  const swap = useSwapDoor({
    block,
    blocks,
    elsewhere,
    onSwapped:
      onSwapped &&
      ((id, note, how) => {
        /* A NAM block swapped in opens on its captures, as the amp's swap does (lib/swapBlock namOnTop). */
        if (how?.captures) openOn.current = id
        onSwapped(id, note)
      })
  })
  /* The story behind the block's card is up, in the knobs' place (components/GearStory). Another pedal held, or none: its knobs again. */
  const [story, setStory] = useState(false)
  useEffect(() => setStory(false), [here])
  /* A phone on its side has room for the slim card only (lib/gearNow slimCard). */
  const slim = useSlimCard(true)
  /* Which of the three has its button beside Change amp, under that card (components/PanelDoors besideChange); none where the pop-up is the channels alone. */
  const beside = withKnobs ? besideChange({ slug: block.slug, amp: ampSwap, library, browse: () => setBrowsing(true), swap, slim }) : null
  const swapDoor = swap.offered ? <SwapBlockDoor key={idOf(block)} swap={swap} button={beside !== swap} /> : null
  useEffect(() => {
    const straight = openOn.current !== null && openOn.current === library.id
    if (library.id !== null) openOn.current = null
    setBrowsing(straight)
    setCame('')
  }, [library.id])
  /*
   * AND LET GO OF WHEN IT CAN NO LONGER APPLY: another pedal (or none) held,
   * or the block swapped in on screen and not offered its captures (a
   * computer app too old to name it, say). Left set, the next hold of that
   * block, once it was named, opened straight on its captures (an
   * independent read, 2 December 2026). After the effect above, so a block
   * that is offered them is opened first.
   */
  useEffect(() => {
    if (openOn.current !== null && (here !== openOn.current || (block && library.id === null))) openOn.current = null
  }, [here, block, library.id])
  if (browsing && library.offered) {
    return (
      <Sheet
        open={!!block && channels?.length > 1}
        onClose={onClose}
        title={name}
        /* A save that landed is said in the small line under the title, in one word no longer than the one it replaces, so it adds no height at any text size (lib/popSaved SAVED_NOTE): a line in the head moved the captures under a thumb as it came and went, and a wrong Get fills a slot for good. The head is for a save that failed (it stays until tapped) and for one running late, with its Cancel: that note goes as the save lands, which moves the page once, for a save more than fifteen seconds late. */
        note={keep.landed ? SAVED_NOTE : CAPTURES_NOTE}
        head={keep.landed ? null : keep.answer}
        tall
        scrollKey="library"
      >
        <Tone3000InPop
          id={library.id}
          n={library.n}
          from={library.from}
          onBack={(line) => {
            setCame(line)
            setBrowsing(false)
          }}
        />
      </Sheet>
    )
  }
  /* What the block said it is playing, after a Get. */
  const cameCard = library.offered && came ? <NowPlayingCard line={came} unit={library.unit} /> : null
  if (withKnobs) {
    return (
      <Sheet
        open={!!block && channels?.length > 1}
        onClose={onClose}
        title={name}
        note={story ? STORY_NOTE : KNOBS_NOTE}
        beside={keep.button}
        head={keep.notes}
        tall
        page={story}
        still={held}
        onTouchesOver={touchOver}
        foot={
          <View style={{ gap: space.sm }}>
            {/* Not on the page, so it says it is somebody using the pop-up itself, as a channel picked here does. */}
            {ampOnOff ? <AmpOnOff block={block} height={AMP_ON_OFF_TALL} onTouch={touchOver} /> : null}
            <View style={{ flexDirection: 'row', gap: space.sm }} accessibilityRole="radiogroup">
              {(channels || []).map((ch) => (
                <Press
                  key={ch}
                  grow
                  label={ch}
                  height={POP_CHANNEL_TALL}
                  tone="live"
                  on={block?.channel === ch}
                  accessibilityLabel={`Channel ${ch}`}
                  onPress={() => {
                    touchOver()
                    onPick(ch)
                  }}
                />
              ))}
            </View>
          </View>
        }
      >
        {/* What a swap whose button is under the card had to say, over it. */}
        {beside === ampSwap ? <AmpSwapDoor swap={ampSwap} button={false} /> : null}
        {beside === swap ? swapDoor : null}
        {story ? null : cameCard}
        <PopKnobs block={block} onScrollLock={holdStill} slim={slim} beside={beside} story={story} onStory={setStory} />
        {/* No sentence about channels here: with the knobs up it was the one thing pushed off the bottom of a page that otherwise fits (23 November 2026). The pop-up with the channels alone keeps it. */}
        {ampSwap.offered && beside !== ampSwap && !story ? <AmpSwapDoor swap={ampSwap} /> : null}
        {story || beside === swap ? null : swapDoor}
      </Sheet>
    )
  }
  return (
    <Sheet open={!!block && channels?.length > 1} onClose={onClose} onTouchesOver={touchOver} title={name} note="Channel" beside={keep.button} head={keep.notes}>
      {ampSwap.offered ? <AmpSwapDoor swap={ampSwap} /> : null}
      {library.offered ? <Tone3000Door n={library.n} onPress={() => setBrowsing(true)} /> : null}
      {cameCard}
      {/* An AM4's NAM block whose knobs the app does not have, so no place in Edit for its Capture button: it is here, over its channels (components/HeldCapture). */}
      {library.offered ? <HeldCapture block={block} /> : null}
      {ampOnOff ? <AmpOnOff block={block} height={AMP_ON_OFF_TALL} /> : null}
      <View style={{ flexDirection: 'row', gap: space.sm }} accessibilityRole="radiogroup">
        {(channels || []).map((ch) => (
          <Press
            key={ch}
            grow
            label={ch}
            height={TAP + 28}
            tone="live"
            on={block?.channel === ch}
            accessibilityLabel={`Channel ${ch}`}
            onPress={() => onPick(ch)}
          />
        ))}
      </View>
      <Text style={{ color: color.silkDim, fontSize: font.small, lineHeight: 20 }}>
        {block?.channel ? `${name} is on channel ${block.channel}. ` : ''}
        Each channel keeps its own model and settings; the scene remembers which one this block
        plays.
      </Text>
      {swapDoor}
    </Sheet>
  )
}

/*
 * How far the tiles dim while NOT CONNECTED: further than an outline's 0.72
 * and a late chain's 0.55, so it reads as "not now" and not as "still
 * loading", and still enough to read every name through it.
 */
export const DOWN_DIM = 0.35

/* Beside CHAIN, what holding a block does (HOLD_FOR_CHANNELS), and what the
   Refresh names link says before and after a press (REFRESH_NAMES), are
   shared/play-words.mjs's: the browser's Play says them too. */

function RefreshNames() {
  const [said, setSaid] = useState('idle')
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  const press = async () => {
    if (said === 'reading') return
    clearTimeout(timer.current)
    setSaid('reading')
    const out = await rereadSceneNames().catch(() => 'failed')
    setSaid(out)
    timer.current = setTimeout(() => setSaid('idle'), REFRESH_NAMES_SAID_MS)
  }
  return (
    <Pressable
      /* In the log as every button is ("press …"): it wrote nothing, so a log could not show the names read again. */
      onPress={() => fire(`press ${REFRESH_NAMES.idle}`, press)}
      hitSlop={{ top: 14, bottom: 14, left: 14, right: 8 }}
      accessibilityRole="button"
      accessibilityLabel="Refresh scene names"
    >
      <Text
        style={{
          color: said === 'failed' ? color.fault : said === 'idle' ? color.silkDim : color.silk,
          fontSize: font.micro,
          letterSpacing: 1.5,
          textTransform: 'uppercase'
        }}
      >
        {REFRESH_NAMES[said] || REFRESH_NAMES.idle}
      </Text>
    </Pressable>
  )
}

/*
 * THE CHAIN HEADING AS A BUTTON (lib/chainTap): one tap opens Edit with Edit
 * chain up. Only the word and its small chevron take the tap, and hardly
 * anything under them (CHAIN_TAP_SLOP): the pedals are eight points below,
 * and a thumb that lands just over a pedal must not leave Play in the middle
 * of a song. In the log as every button is. It is read out as the heading's
 * own word, with what a tap opens as its hint. With no `onPress` it is the
 * bare heading, as on every screen where Edit has no chain editor to open
 * and whenever the heading is saying something else.
 */
function ChainHead({ onPress, says, children }) {
  if (!onPress) return children
  return (
    <Pressable
      onPress={() => fire(`press ${MORE_ROWS.chain.label}, from Play’s Chain heading`, onPress)}
      hitSlop={CHAIN_TAP_SLOP}
      accessibilityRole="button"
      accessibilityLabel={says}
      accessibilityHint={`Opens ${MORE_ROWS.chain.label}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, opacity: pressed ? 0.5 : 1 })}
    >
      {children}
      <Image source={chevronIcon} accessible={false} resizeMode="contain" style={{ width: 9, height: 9, tintColor: color.silkFaint }} />
    </Pressable>
  )
}

function Label({ children, icon }) {
  const word = (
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
  /*
   * The link beside CHAIN, which is the only heading in the mockup that has a
   * picture. Wrapped only when there is one so every other heading stays the
   * bare Text it has always been.
   */
  if (!icon) return word
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Image
        source={icon}
        accessible={false}
        resizeMode="contain"
        style={{ width: 13, height: 13, tintColor: color.silkFaint }}
      />
      {word}
    </View>
  )
}

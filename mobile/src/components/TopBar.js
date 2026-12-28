import { useEffect, useState } from 'react'
import { Alert, Image, Platform, Pressable, Text, View, useWindowDimensions } from 'react-native'
import { BlurView } from 'expo-blur'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { color, font, mono, radius, space, isDark } from '../lib/theme'
import { at } from '../lib/vivid'
import { tick } from '../lib/feedback'
import { toneOfRemote, unitWord } from '../lib/link-word'
import { pillWords } from '../lib/pill-words'
import { APP_VERSION } from '../lib/version'
import { useRig } from '../lib/rig'
import { setDemo, useDemo } from '../lib/demo'
import { shouldOffer, trialOnOffer, usePurchase } from '../lib/purchases'
import { trialRunning } from '../lib/unlock-rule'
import { DEMO_TRIAL_PILL } from '../lib/trial-words'
import setupIcon from '../../assets/icons/setup.png'
import volumeIcon from '../../assets/icons/volume.png'
import bluetoothIcon from '../../assets/icons/bluetooth.png'
import { adapterInsteadOfCable, setBluetooth, useBluetoothAnsweredAs, useBluetoothOn, useBluetoothUnit, useCableNow, useNothingBack, useOutputAndSceneLevels } from '../lib/bluetooth'
import { speakerHere, volumeTarget } from '../lib/am4Volume'
import { useAm4VolumeShut, useAm4VolumeWay } from '../lib/useAm4Volume'
import { connectBluetoothAgain } from '../lib/bleLink'
import { SWITCH_UNIT } from '../lib/unitSwitch'
import { CONNECT_AGAIN, FIX_STEP_BY_STEP, connectAgainSub, notAnAdapter, notAnsweringLine, nothingBackLine } from '../lib/bluetooth-gear'
import { CABLE_OFF, CABLE_TO_ADAPTER, CABLE_WHERE, cableNote } from '../lib/cableWords'
import { idOf } from '../lib/device'
import Lamp from './Lamp'
import { GlassDisc } from './Glass'
import { classic } from '../lib/glass'
import Volume from './Volume'
import { fire } from '../lib/tapped'
import { useSaveToSlot } from './SaveToSlot'
import { clearSaved } from '../lib/popSaved'
import { usePopSaved } from '../lib/usePopSaved'
import { SAVE_LATE_WORDS, SAVE_WORKING_WORDS } from '../lib/save-wait'
import { deviceNoun } from '../lib/device-word'
import Avatar from './Avatar'
import CycleName from './CycleName'
import PlayViewButton from './PlayViewButton'
import { InRail } from './RailIcon'
import { InStrip, RoundWords } from './RailUnit'
import { usePlayViews } from '../lib/usePlayViews'
import { useProfilePhoto } from '../lib/accountPhoto'
import { avatarShown } from '../lib/profile-photo'

const face = Platform.select(mono)

/* The trial's line over Unlock: "make the text slightly bigger" (Justin, 11 November 2026). One step over the button's own micro. */
const TRIAL_PILL_SIZE = font.micro + 2

/**
 * One line, above everything, in every state — the browser's bar, on a phone.
 *
 * "Make sure the iOS app shows this exact header." It was a different bar
 * saying a different thing: a sentence, "Connected to MacBook Pro SG 566",
 * which named the Mac and nothing else. The unit was not on it, the version was
 * two sheets away under Setup, and the speaker and the gear were down in the
 * slot row competing with Edit for a corner of the stage screen.
 *
 * Left to right: the version, the pill (the state in a word, the lamp, the
 * unit, and the computer under them), the volume, and setup. Every one of them
 * is a fact somebody checks BEFORE playing — what am I plugged into, through
 * what, what am I running, is it live — and none of them belongs on a screen
 * you have to go and find.
 *
 * AND WHICH COMPUTER AGAIN, since 24 October 2026. The bar had left the
 * computer out ("there is normally one Mac"), until Justin asked for his
 * other app's pill: "Live ● AM4" over "on Raspberry Pi", and for it to be the
 * way to switch units. With two computers on one account the computer is half
 * of which unit you are driving, so it is on the bar again, under the unit.
 *
 * The words come from shared/link-word.mjs rather than from here, so the two
 * apps cannot drift into saying different things about the same link.
 */
/* The bar on a phone held on its side (`slim`): less over and under its row, laid over the bar's own style. */
/*
 * The account's photo: as big as the round of glass behind the speaker and
 * the gear. "Also make the profile little picture the same size as those
 * ones as well. It's a little small" (Justin, 23 November 2026). It was 24.
 */
const PHOTO = 30
const SLIM = { paddingVertical: space.xs }
/* The bar as a column in the side strip: the strip's height, its width, its buttons at its foot, and no glass of its own (the strip is the system's ground). */
const railStyle = (side, wide) => ({
  position: 'absolute',
  top: 0,
  bottom: 0,
  /* In the strip App's SafeAreaView keeps clear, not over the page: an absolute child's edge is its parent's padding edge, and the strip is that padding. */
  [side]: 0,
  width: wide,
  flexDirection: 'column',
  justifyContent: 'flex-end',
  alignItems: 'center',
  gap: space.md,
  /* iOS stands its clock and battery 6 points toward the page from the strip's middle (his pictures), so these stand under them. */
  paddingLeft: side === 'left' ? 14 : 2,
  paddingRight: side === 'left' ? 2 : 14,
  paddingVertical: space.lg,
  borderBottomWidth: 0,
  backgroundColor: 'transparent'
})
/* With the bar a column, the notes that hang under it hang beside it, from the top of the screen, toward the screen: a box of their own whose foot they hang from. */
const railNotes = (side) => ({ position: 'absolute', top: 0, height: 0, width: 300, [side === 'left' ? 'left' : 'right']: '100%' })
/* What App puts on the bar's left (`lead`), in the version's place and taking the slack it took; with the version kept in front of it on a big screen, the bar's own gap between them. */
/* The notes under the bar as they always were, or beside the column (`railNotes`). */
function Notes({ rail, children }) {
  return rail ? <View pointerEvents="box-none" style={railNotes(rail)}>{children}</View> : children
}
const LEAD_ROW = { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: space.md }

export default function TopBar({ link, onOpenSettings, onOpenUnit, unitGoes, onUnlock, onReport = null, onBluetoothPage = null, onSwitchUnit = null, connectFirst = false, saveHere: saveWanted = true, onOpenAccount = null, lead = null, slim = false, leadKeepsVersion = false, leadWide = 0, onPlay = false, rail: railAsked = null, railLead = false }) {
  const unit = useRig(ofDeviceName)
  const unitState = useRig(ofUnitState)
  const blocks = useRig(ofAllBlocks)
  /* Output 1 for an account the levels are open to, the first Output block for every other, as the volume pop-up asks it (lib/sceneLevel volumeOutput). */
  const levels = useOutputAndSceneLevels()
  /* An AM4 lists no Output block: where its own volume is offered (lib/useAm4Volume: his account, over Bluetooth or the unit's cable) the speaker stands for its output register, never a block of the chain. */
  const am4 = useAm4VolumeWay()
  /* And where it is shut for a reason the pop-up can give (a computer app from before it), the speaker stays (lib/am4Volume am4VolumeShut). */
  const am4Shut = useAm4VolumeShut()
  const [volume, setVolume] = useState(false)
  const [failed, setFailed] = useState(null)
  /* Whether the note under the pill is open: over Bluetooth only, with Turn off Bluetooth in it. */
  const [saying, setSaying] = useState(false)
  /*
   * SAVE, HERE, AS SOON AS THERE IS SOMETHING TO SAVE.
   *
   * "If you could hit the save button after you have turned the block on or
   * off or switch the scene, that way it doesn't revert… add a save to the top
   * menu bar anytime that changes are made, kind of like we already have with
   * the edit screen." A block turned on or off, or a channel changed, on Play
   * is in the unit's edit buffer and gone at the next preset change; the only
   * Save was two screens away in Edit. The browser has had one in its bar all
   * along. It shows only while the preset has unsaved changes, asks before it
   * overwrites, and stays out of the way on Edit, which has its own.
   */
  const saveTo = useSaveToSlot()
  /* Never on a VP4, which the app cannot save on: a lit Save that only says so after a tap is a promise (lib/vp4-safety VP4_NO_SAVE). */
  const saveHere = saveWanted && !saveTo.notHere
  /*
   * A save made in Play's hold pop-up, which closed itself as it landed
   * (lib/popSaved): said here, where this bar's own Save says it. It is the
   * NEWER answer, so an older line of this bar's own Save (a failure or a
   * cancel stays until it is tapped away) is put away as it arrives: Play
   * never says a save failed straight after one that worked. And it is said
   * whether or not this bar's own Save is offered (`saveHere` keeps a second
   * Save button off the screen, not an answer): with Edit beside Play on a
   * phone held on its side the pop-up is still Play's, and this line is all
   * that says its save landed.
   */
  const popSaved = usePopSaved()
  useEffect(() => {
    if (popSaved) saveTo.dismiss()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [popSaved])
  const preset = useRig(ofPreset)
  const unsaved = useRig(ofUnsaved)
  /* Up while it saves, too: its "Saving…" is the only sign one is running. */
  const canSave = saveHere && (saveTo.saving || (!!unsaved && unsaved.number === preset?.number && saveTo.can))
  const askSave = () =>
    Alert.alert('Save preset?', 'This will overwrite the current preset.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Save', onPress: () => saveTo.write() }
    ])
  const purchase = usePurchase()
  /*
   * The demo says Demo, and "simulated" where a computer would be.
   *
   * It reads as a connected link everywhere else on purpose — the questions do
   * get answered — but the bar is the one place somebody looks to know what
   * they are driving, and a simulated FM3 wearing the same green Live as a
   * real one is the app telling a lie in the one spot that exists to prevent
   * that. "It does sound connected, even in demo."
   */
  const demo = useDemo()
  /*
   * OVER BLUETOOTH, THE BAR SAYS SO. "Can we change the connected thing to be
   * blue when it's on a Bluetooth connection instead of green? And instead of
   * a green dot next to the unit name have a Bluetooth icon when it's
   * connected via Bluetooth." So the word goes blue and the lamp becomes the
   * Bluetooth symbol: what an eye lands on before a song now says which way
   * the phone is reaching the unit, not only that it is. Never in the demo,
   * which is reaching nothing, and never on a USB cable (below), which is not
   * Bluetooth. BluetoothMark below says why it is the real symbol again.
   */
  const bluetooth = useBluetoothOn() && !demo
  /*
   * AND A UNIT ON A USB CABLE IS NOT BLUETOOTH. "It just says it's a
   * Bluetooth connection and not USB, even though it is USB." (Justin, 3
   * November 2026.) The same link with no computer, through a cable
   * (lib/bleAdapters isCable): the pill says "by USB cable" under the unit,
   * the lamp is the plain one, green as through a computer, and its note
   * says the cable, with the same one way back to the computer.
   */
  const cableKept = useCableNow()
  const cable = bluetooth && cableKept
  const wireless = bluetooth && !cable
  /* The unit picked on the Bluetooth page: a VP4 never answers over it, so its silence is not offered Connect again. */
  const bleUnit = useBluetoothUnit()
  /* Another unit answered on the adapter: a fresh connection would only hear it again, so no Connect again (the Bluetooth page offers Switch to). */
  const bleAnswered = useBluetoothAnsweredAs()
  /* Nothing at all coming back through the adapter (lib/bluetooth nothingBack, 16 November 2026): the note says so, and opens the page's reset steps. */
  const bleNothing = useNothingBack()
  /* The note under the pill is Bluetooth's alone: put away when Bluetooth goes, so it is not open on its own when Bluetooth next comes on. */
  useEffect(() => {
    if (!bluetooth) setSaying(false)
  }, [bluetooth])

  /*
   * Named once, for the unlock pill below.
   *
   * BELOW `demo`, and that is not tidiness. It sat ABOVE it and read `demo`
   * from the line under itself — a const, so the read lands in the temporal
   * dead zone. Depending on how the bundler lowers block scoping that is
   * either a ReferenceError on every render of this bar or, quietly, a
   * `demo` of undefined: shouldOffer({ demo: undefined }) is always false,
   * so the unlock NEVER appeared in the demo. Which is the exact fault the
   * offer was added to fix — "where is the unlock button? I don't see it
   * anywhere" — reintroduced one line above the fix.
   *
   * NOT gated on `purchase.available`, which was the first version of that
   * same bug. The store not being ready made the whole offer vanish rather
   * than explain itself — see shouldOffer in lib/purchases. The paywall is
   * where "we cannot take your money this second" belongs; the bar's job is
   * to be findable.
   */
  const canBuy = Boolean(onUnlock) && shouldOffer({ demo }) && !trialRunning(purchase.trialEndsAt)
  /* And the free trial over it, where this copy offers one: "7 Day Free Trial", with Unlock under it (7 November 2026; the words and their size, 11 November). */
  const offerTrial = Boolean(onUnlock) && shouldOffer({ demo }) && trialOnOffer(purchase)
  /*
   * THE WAY OUT, FOR SOMEBODY WHO HAS ALREADY PAID.
   *
   * "There needs to be a more clear way to exit the demo if it's registering
   * the purchase... instead of it saying unlock 999 at the top have it just
   * clearly say exit demo if they're in the demo and they've already paid."
   *
   * The demo does not stop being useful the moment somebody buys the app —
   * "it would be a good idea for somebody that wants to maybe view what it
   * looks like having an AxeFX 3 or another model they don't have yet" — so
   * it stays reachable. What it needed was a door on the same wall as the
   * one they came in by.
   *
   * Until now the only way out was Settings, two screens away, because the
   * pill beside DEMO is the unlock and an unlock is exactly what this person
   * does not need. The pill is not gone for them, it changes job.
   *
   * `unlocked` rather than `!canBuy`, and the difference matters: canBuy is
   * also false on a screen that was handed no onUnlock, and on a phone where
   * the store is having a bad minute. Neither of those is somebody who has
   * paid, and neither should be told the demo is all they have left.
   */
  const canLeave = demo && purchase.unlocked || (demo && trialRunning(purchase.trialEndsAt))
  const connected = link?.link === 'connected'
  const tone = toneOfRemote(link?.link)
  /*
   * THE UNLOCK SAYS ITS OWN NAME NOW. "Change this word demo to Unlock and
   * bring up the unlock page when it's tapped." The word in the demo said
   * UNLOCK and the pill beside it carried the price, reading UNLOCK $9.99
   * across the two. The word became the pill that switches units, so the
   * unlock pill says the whole of it, Unlock $9.99, and is there even before
   * the store has said the price. Only while there is something to buy:
   * somebody who has paid gets Exit demo instead.
   */

  /*
   * TWO TRUTHS, ONE PILL. The computer and the unit used to be two spots,
   * CONNECTED on the right and the lamp and the name on the left; a frozen
   * FM3 under a green lamp is what that split was for. They share the pill
   * now, and still do not share a verdict: the lamp is green only while the
   * unit answers, red with No unit or Not answering when the computer has
   * none or one gone quiet (unitWord), and red too when the computer itself
   * is out of reach.
   */
  const unitSaid = demo ? null : unitWord(tone, unitState)
  /* Green when connected to the unit, red when not — including when the
     computer itself is out of reach, since the unit is then out of reach
     too. Unlit only while nobody has been asked yet, and in the demo. */
  const unitLamp = demo ? 'idle' : connected && unitState === 'present' ? 'good' : !connected || unitSaid ? 'fault' : 'idle'

  /*
   * The pill's words: the state, the unit, the computer (shared/pill-words.mjs
   * pillWords). A dash or "Looking…" used to stand in for a unit not yet
   * heard; the pill says Looking and leaves the name out until the unit has
   * said it, since 'FM3' comes back from the unit itself.
   */
  const pill = pillWords({ tone, unitState, unit, computer: link?.macName, demo, bluetooth })
  if (cable) pill.where = CABLE_WHERE
  /*
   * NOT CONNECTED · TAP TO CONNECT, for somebody with no computer. The pill
   * said "Disconnected · on your computer" to a customer who bought the app
   * for a Bluetooth adapter and has never signed a computer in (Justin, 7
   * November 2026): the problem it named was a computer they do not have.
   * App says when (connectFirst: Bluetooth offered here and off, nothing
   * connected, and the account server sure no computer has ever signed in
   * with this account), and the tap opens the Bluetooth page, through the
   * same gate as the note's own button (onBluetoothPage). Here and not in
   * shared/pill-words.mjs, which the browser draws: a browser has no
   * Bluetooth.
   */
  const toBluetooth = connectFirst && !demo && !bluetooth && Boolean(onBluetoothPage)
  if (toBluetooth) Object.assign(pill, { status: 'Not connected', mark: 'off', unit: '', where: 'tap to connect' })
  /*
   * Blue rather than green over Bluetooth, as the word was. Looking and No
   * computer in silkDim, not the faint grey the word had: on the pill's fill
   * that grey was under 4.5:1 in Light mode, and these are the words read
   * under stage light to see whether the rig is ready.
   */
  const pillHue =
    pill.mark === 'ok' ? (wireless ? color.ble : color.ok) : pill.mark === 'no' ? color.fault : pill.mark === 'wait' ? color.signal : color.silkDim
  /*
   * And where the pill goes, in words, for a screen reader: App.js decides it
   * (unitGoes) and the tap goes there, so the two cannot disagree. "Switch
   * unit" on a pill that opened Phone & computer named a page with nothing
   * to switch to.
   */
  const pillGoes = demo
    ? 'Change the demo unit'
    : toBluetooth
      ? 'Connect over Bluetooth'
    : cable
      ? 'How it’s connected'
      : bluetooth
        ? 'Which adapter'
      : unitGoes === 'which'
        ? 'Which unit'
        : 'Phone and computer'

  /*
   * Only where there is an output block to move, the same rule the browser
   * uses: a speaker that opens an empty sheet is worse than no speaker.
   *
   * AND ONLY WHERE IT CAN BE WRITTEN TO, which is not the same thing and cost
   * an evening to tell apart. This asked whether a block called "output" was
   * in the chain; the slider asks whether that block has an id to address. A
   * unit that reports the block without one satisfies the first and fails the
   * second, so the speaker appeared and every press of it answered "the chain
   * has not been read" about a chain that had:
   *
   *   01:24:41 [set] volume: no Output block known yet — the chain has not been read
   *   01:25:04 [set] volume: no Output block known yet — the chain has not been read
   *
   * — twenty seconds apart, on a preset whose chain had just been edited block
   * by block. One question now, asked in one place, so the button and the
   * write can no longer disagree about whether there is a volume to move.
   *
   * THOSE TWO LINES WERE PROBABLY NOT THAT (16 November 2026). A block with
   * no id is logged in other words ("the unit reported an Output block with
   * no id to write to"); "the chain has not been read" is what the slider
   * wrote at the end of every DRAG, from a touch handler that kept the
   * render from before any chain was read (components/Volume, the note over
   * its landing). The one question asked here is still the right one; it was
   * not what those lines were about.
   *
   * AND THE SAME BLOCK AS THE POP-UP, by the same question (lib/sceneLevel
   * volumeOutput): Output 1 where the levels are open to this account, the
   * first Output block the chain lists for every other. Over Bluetooth or a
   * USB cable the wire hands an Output block on only where they are open
   * (bleWire `io`), so that is the only place the speaker is there.
   *
   * AND ON AN AM4, which lists no Output block at all, the speaker is drawn
   * from the unit, the account and the connection (lib/am4Volume
   * volumeTarget, `am4`), before anything is read: whether the AM4 answers
   * with a level is the pop-up's to say. The stand-in is never put in
   * `blocks`.
   *
   * AND IT STAYS where the AM4's volume is shut for a reason the pop-up can
   * give (`am4Shut`: the driven computer's app has said a version from
   * before it). The version arrives some seconds after the unit does, and a
   * speaker that came and went left an open pop-up telling an AM4's owner to
   * use a knob the unit does not have (lib/am4Volume am4VolumeShut).
   */
  const hasOutput = connected && speakerHere(idOf(volumeTarget(blocks, levels, am4)), am4Shut)

  /*
   * THE ACCOUNT'S PHOTO, beside the pill, or a silhouette where there is
   * none, and a tap on it opens Settings → your account (Justin, 7 November
   * 2026). Only for somebody signed in to an account on this device, never
   * in the demo (shared/profile-photo avatarShown), and out of the way while
   * Save needs the room, as the version is: beside Save, a 320-point phone
   * has no room left for it without cutting into the pill.
   *
   * And out of the way while the pill's own words need its room: the photo
   * and its gap are 36 points, and on a 360-wide phone "Not answering ●
   * Axe-Fx III" beside the speaker, or on a 320 "Disconnected ● Axe-Fx III",
   * fit without it and not with it. So the pill's first line is measured as
   * it is drawn (mono, 0.602 of a letter, at the phone's text size; its
   * border, its padding, and the lamp or the Bluetooth mark's 10 with their
   * gaps) against what the row leaves it beside the photo (the side padding,
   * three gaps, the photo and the gear, and the speaker with its gap when it
   * shows). Beside Live it fits on every phone; a longer word moves it aside
   * until the word is gone.
   */
  const photo = useProfilePhoto()
  /* The round View button (components/PlayViewButton), between the speaker and the gear: only while Play is the screen, for an account Play's views are open to (lib/usePlayViews). */
  const views = usePlayViews()
  const viewHere = Boolean(onPlay) && views
  const { width: across, fontScale = 1 } = useWindowDimensions()
  /* The bar is the window less the side strips App's SafeAreaView keeps clear of (the Duo closed, a tablet with its camera down one side): 0 on a phone held upright. */
  const { left: stripLeft = 0, right: stripRight = 0 } = useSafeAreaInsets()
  /*
   * ON AN iPHONE DUO, DOWN THE SYSTEM'S SIDE STRIP (App `rail`, lib/barEdge): the bar's buttons stand
   * in the strip under its clock and battery, at its foot, as the Claude app's do, and Play gets the
   * height the bar took. Only where the strip is a button wide; everywhere else the bar is as it was.
   */
  const railWide = railAsked === 'right' ? stripRight : railAsked === 'left' ? stripLeft : 0
  /* Not while the bar carries the two sides' names or Play's preset (`lead`): those need a row, and the bar keeps it. */
  const rail = railAsked && railWide >= 44 && (!lead || railLead) ? railAsked : null
  const letter = 0.602 * font.small * (fontScale || 1)
  const pillNeeds = 2 + 2 * space.sm + (String(pill.status || '').length + String(pill.unit || '').length) * letter + (demo ? 0 : 2 * space.sm + 10)
  /* And its second line, where the computer is ("on Justins MacBook Pro"), in the system font at micro: 0.56 of a letter errs wide, so a long name moves the photo aside rather than being cut by it. */
  const whereNeeds = 2 + 2 * space.sm + String(pill.where || '').length * 0.56 * font.micro * (fontScale || 1)
  /* And less what the two sides' buttons keep on the bar's left on a big screen (`leadWide`, below: from the bar's edge, so its own left padding is already in it). Nothing on any other window. */
  const leadKeeps = Math.max(0, (Number(leadWide) || 0) - space.lg)
  const besidePhoto = across - stripLeft - stripRight - 2 * space.lg - 3 * space.md - PHOTO - 22 - (hasOutput ? space.md + 24 : 0) - (viewHere ? space.md + 24 : 0) - leadKeeps
  const showPhoto = !rail && Boolean(onOpenAccount) && avatarShown({ demo, account: photo }) && !canSave && Math.max(pillNeeds, whereNeeds) <= besidePhoto
  /*
   * ON A PHONE HELD ON ITS SIDE (App: lib/twoSides phoneSidewaysOn, his
   * account until features PHONE_SIDEWAYS_FOR_EVERYONE), two things from
   * App, and nothing on any other screen or account: `slim`, the bar a
   * little shorter, since that window is about 330 points tall under it;
   * and `lead`, what takes the version's place on the left, either the two
   * sides' names and Swap (components/SidesLead) or Play's preset and
   * Setlists (components/PlayHead). App hands no way to the account then,
   * so the photo gives its room up, as it does for Save.
   *
   * AND ON A BIG SCREEN, SINCE 10 NOVEMBER 2026, the two sides' buttons are
   * in this bar too (App `sideLead`): "The play and two sides buttons take
   * up a whole row on iPad" (Justin). There is room there, so the version
   * stays in front of them (`leadKeepsVersion`: he reads it to see which
   * update he is on), the bar keeps its height, and the photo stays where
   * the pill's words still fit beside what those buttons keep (`leadWide`,
   * how far they reach from the bar's left edge: to the far edge of Swap,
   * which sits on the line between the two sides).
   */

  return (
    /*
     * GLASS, AND IT COSTS NOTHING TO ADD.
     *
     * "I want this to look more like the liquid glass type stuff that Apple
     * does." expo-blur is already a dependency — the sheets, the tuner and the
     * password box have used it for a long time — so this bar can sit on real
     * translucency rather than a flat panel without moving the native
     * fingerprint. A blur is the one part of that look that cannot be faked
     * with a colour, and it was already paid for.
     *
     * `experimentalBlurMethod` is the same incantation the sheets use, and on
     * Android it buys a tint, not a blur: expo-blur blurs there only through
     * a native target view, which this app does not use (too costly on an
     * older phone). So the bar's frosted fill (color.glassBar, lib/glass) is
     * chosen to read with no blur behind it at all, and in the Sunlight look
     * or under Reduce Transparency it is solid.
     */
    <BlurView
      accessibilityLiveRegion="polite"
      intensity={40}
      tint={isDark() ? 'dark' : 'light'}
      experimentalBlurMethod="dimezisBlurView"
      style={[{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        paddingHorizontal: space.lg,
        paddingVertical: space.sm,
        borderBottomWidth: 1,
        /* The glass's soft rim, not the page's rule. No drop shadow under the bar: it does not float, it is the top of the screen. */
        borderBottomColor: color.glassRim,
        /* Translucent, or the blur has nothing to do: a solid panel in front
           of it hides the very thing it is blurring. The panel at 0.55, as it
           always was, and solid in Sunlight (lib/theme setSolidChrome). */
        backgroundColor: classic() ? at(color.panel, 0.55) : color.glassBar,
        /*
         * ABOVE THE SCREEN UNDER IT. The bar's notes (Saved, a volume that
         * would not take, a save running late) hang below it, over the top of
         * the screen, by design. Drawn before that screen, they were drawn
         * UNDER it: "The app can't save…" came out with PRESET 004 B1 OF 104
         * printed through the middle of it. So the whole bar is lifted, notes
         * and all, over the screens drawn after it — and only over those: the
         * metronome's flash, which is over everything, sits higher still
         * (MetronomeBeat's zIndex), and a sheet is a Modal of its own.
         */
        zIndex: 3
      }, slim ? SLIM : null, rail ? railStyle(rail, railWide) : null]}
    >
      {/*
        The version, where it can be read without opening anything.

        "The app version number is listed only in settings. I like to always
        know easily what version we are working on." It is the first thing
        either of us needs when something looks wrong, and on the phone it was
        behind Setup — which is the screen you cannot reach when the thing that
        looks wrong is the link.

        On the left now, where Axiom has its own: the unit's name went into
        the pill. `flex: 1` so it takes the slack: it is the one thing in the
        row that can give.
      */}
      {/* Out of the way while Save needs the room; it is in Settings too. */}
      {lead && rail ? (
        /* Down the Duo's strip: the buttons one over the other, and the version left to Settings. */
        <View style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', gap: space.md }}>{lead}</View>
      ) : lead ? (
        /* A row, so what App puts here is as tall as it is and takes the slack across, as the version did. On a big screen the version is still first in it, as wide as its words. */
        <View style={LEAD_ROW}>
          {leadKeepsVersion ? (
            <Text numberOfLines={1} style={{ color: color.silkFaint, fontSize: font.micro, fontFamily: face, letterSpacing: 1 }}>
              {`v${APP_VERSION}`}
            </Text>
          ) : null}
          {lead}
        </View>
      ) : canSave || rail ? (
        <View style={{ flex: 1 }} />
      ) : (
        <Text
          numberOfLines={1}
          style={{
            flex: 1,
            color: color.silkFaint,
            fontSize: font.micro,
            fontFamily: face,
            letterSpacing: 1
          }}
        >
          {`v${APP_VERSION}`}
        </Text>
      )}

      {/* A thumb's 44 each way round its 24: the version beside it takes no touch, and the pill, drawn after, has the 12 between them. */}
      {showPhoto ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Your account"
          accessibilityHint="Your name, photo and password"
          hitSlop={{ top: 10, bottom: 10, left: 14, right: 6 }}
          onPress={() => {
            tick()
            onOpenAccount()
          }}
        >
          <Avatar uri={photo.uri} size={PHOTO} />
        </Pressable>
      ) : null}

      {/*
        THE PILL: WHICH UNIT, ON WHICH COMPUTER, AND THE WAY TO ANOTHER.

        "This is from my other app axiom. Can we list the computer and device
        it's connected to like this instead of the word connected? Also have
        that be the button that can switch what unit it's connected to?"
        Axiom's bar says "Live ● AM4" over "on Raspberry Pi". This is the
        same: the state in a word, the lamp, the unit, and under them the
        computer, by the name it gives itself. It takes the place of two
        things that were at either end of the bar, the unit's name and the
        word CONNECTED, and does what the name did: in the demo it opens the
        five demo units, with two or more computers Which unit, and with one,
        or with the link down, Phone & computer (App.js unitGoes). Over Bluetooth there is one
        adapter and nothing to switch to, so it opens the note with Turn off
        Bluetooth, as the word did.

        The words come from shared/pill-words.mjs pillWords, so the lamp and
        the word cannot drift apart: NO UNIT and NOT ANSWERING in red, a frozen
        unit never Live. `flexShrink` so that on a narrow phone it gives way,
        a line at a time, after the version has.
      */}
      <InStrip rail={rail} face={<RoundWords pill={pill} hue={pillHue} lamp={demo ? null : unitLamp} mark={!demo && wireless ? <BluetoothMark state={unitLamp} /> : null} />}>
      <Pressable
        onPress={() =>
          fire(`press the unit (${[pill.status, pill.unit, pill.where].filter(Boolean).join(', ')})`, () => {
            tick()
            if (bluetooth) {
              setSaying((open) => !open)
              return
            }
            if (toBluetooth) {
              onBluetoothPage()
              return
            }
            ;(onOpenUnit || onOpenSettings)?.()
          })
        }
        accessibilityRole="button"
        accessibilityLabel={`${[pill.status, pill.unit, pill.where].filter(Boolean).join(', ')}. ${pillGoes}`}
        hitSlop={6}
        style={({ pressed }) => ({
          flexShrink: 1,
          minWidth: 0,
          alignItems: 'center',
          /* space.sm, not md: in the demo on a 360-wide phone the unit's name was what paid for the wider edge. */
          paddingHorizontal: space.sm,
          paddingVertical: 3,
          borderRadius: classic() ? radius.lg : radius.pill,
          borderWidth: 1,
          /*
           * A capsule, as the glass's pills are (React Native rounds 999 to half
           * the pill's height). Its padding stays space.sm: the words' box sits
           * inside the curve for a pill up to 43pt tall (its two lines at the
           * usual text size make about 37), and past that only the empty top
           * corner of a line box meets it. Nothing is clipped either way.
           *
           * The glass's rim, with its light along the top and its soft drop
           * (lib/glass): the pill floats on the bar. Its edge and fill stay as
           * they were.
           */
          borderColor: color.glassRim,
          /*
           * The panel's own colour, which is lighter than the bar in Light
           * mode and darker in Dark: the text on it reads at 4.5:1 or better
           * in both (panelHi under it took Connecting and Demo below that in
           * Light). The border is what draws the pill.
           */
          backgroundColor: pressed ? color.panelHi : at(color.panel, 0.6),
          boxShadow: color.glassLift
        })}
      >
        {/* Held inside the pill on a narrow phone: the unit's name gives way (an ellipsis), never the edge of the pill. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minWidth: 0, maxWidth: '100%', flexShrink: 1 }}>
          <Text numberOfLines={1} style={{ flexShrink: 0, color: pillHue, fontSize: font.small, fontFamily: face, fontWeight: '700' }}>
            {pill.status}
          </Text>
          {/* Not in the demo: its lamp is always grey there and says nothing, and on a narrow phone its room is the version's. */}
          {demo ? null : wireless ? <BluetoothMark state={unitLamp} /> : <Lamp state={unitLamp} size={8} />}
          {pill.unit ? (
            /* An Axe-Fx III's name goes round the colours, as on its card (components/CycleName); every other is plain. */
            <CycleName label={pill.unit} numberOfLines={1} style={{ flexShrink: 1, color: color.silk, fontSize: font.small, fontFamily: face, fontWeight: '700' }} />
          ) : null}
        </View>
        {/* Always two lines, so the bar is one height whatever has been heard: a space where there is nothing to say (No computer). */}
        <Text numberOfLines={1} style={{ maxWidth: '100%', color: color.silkDim, fontSize: font.micro }}>
          {pill.where || '\u00a0'}
        </Text>
      </Pressable>
      </InStrip>

      {/*
       * THE WAY OUT OF THE DEMO AND INTO THE PAID APP, and until now there
       * was not one.
       *
       * The paywall was shown at one moment only: somebody with a pairing
       * code who had not paid. Which meant the demo — the entire shop window,
       * the thing a person spends an hour in before deciding — had no way to
       * buy anything at all. "Where is the unlock button to unlock to the
       * full version? I don't see it anywhere in the app."
       *
       * It was not buried. It was not there.
       *
       * So it sits next to the pill that says Demo, the one part of this bar
       * that is already saying "this is not your real rig". Amber, because
       * every other amber thing in this app is the signal path and this is
       * the one exception worth making: it has to be findable by somebody who
       * is not looking for it.
       *
       * Only in the demo, only when there is something to buy, and never once
       * it is bought — a button that charges a person twice, or that cannot
       * take money at all, is worse than no button.
       */}
      {canLeave ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Exit demo"
          onPress={() => {
            tick()
            setDemo(false)
          }}
          hitSlop={8}
          /* The same pill as the unlock, in the same place, doing the job
             that person actually has. Amber for the same reason it is amber
             there: in this bar it is the one thing anybody is being asked to
             do, and a quieter treatment would read as another label in a row
             that is already mostly labels. It cannot be mistaken for buying,
             because it says what it does. Lit glass: the light along its
             top, its soft drop and the sheen (lib/glass glassLit). */
          style={({ pressed }) => ({
            paddingHorizontal: space.md,
            paddingVertical: 4,
            borderRadius: radius.pill,
            backgroundColor: pressed ? color.signalWash : color.signal,
            boxShadow: color.glassLit,
            experimental_backgroundImage: color.glassSheen
          })}
        >
          <Text
            style={{
              color: color.onSignal,
              fontSize: font.micro,
              fontWeight: '700',
              letterSpacing: 0.6
            }}
          >
            {/* His words, not a tidied-up version of them. */}
            Exit demo
          </Text>
        </Pressable>
      ) : null}

      {canBuy ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Unlock the full version"
          onPress={() => {
            tick()
            onUnlock()
          }}
          accessibilityHint={offerTrial ? DEMO_TRIAL_PILL : undefined}
          hitSlop={8}
          /* FILLED, not outlined. An outline reads as one more piece of
             chrome in a bar that is mostly lamps and labels; this is the only
             thing on the screen anybody is being asked to DO. Lit glass, as
             Exit demo is; its corner stays radius.lg, for its two lines. */
          style={({ pressed }) => ({
            alignItems: 'center',
            paddingHorizontal: space.md,
            paddingVertical: 4,
            borderRadius: radius.lg,
            backgroundColor: pressed ? color.signalWash : color.signal,
            boxShadow: color.glassLit,
            experimental_backgroundImage: color.glassSheen
          })}
        >
          {/* The price belongs on the button. "Unlock" alone asks somebody
              to tap to find out what it costs, which is the tap most people
              will not make; but before the store has said the price,
              "Unlock" alone is still the way in.

              The verb is back on it: it had moved onto the word beside it,
              UNLOCK $9.99 reading across the two, and that word is the
              pill now. Over the price rather than beside it, as the pill
              has the computer under the unit: "Unlock $9.99" in one line
              took the demo unit's name off a 360-wide phone. */}
          {offerTrial ? (
            <Text numberOfLines={2} style={{ color: color.onSignal, fontSize: TRIAL_PILL_SIZE, fontWeight: '700', textAlign: 'center', maxWidth: 140 }}>
              {DEMO_TRIAL_PILL}
            </Text>
          ) : null}
          <Text style={{ color: color.onSignal, fontSize: font.micro, fontWeight: '700', letterSpacing: 0.6 }}>Unlock</Text>
          {purchase.price ? (
            <Text numberOfLines={1} style={{ color: color.onSignal, fontSize: font.micro, fontWeight: '700', letterSpacing: 0.6 }}>
              {purchase.price}
            </Text>
          ) : null}
        </Pressable>
      ) : null}

      {canSave ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Save the preset"
          onPress={() => {
            tick()
            askSave()
          }}
          hitSlop={8}
          disabled={saveTo.saving}
          style={({ pressed }) => ({
            paddingHorizontal: space.md,
            paddingVertical: 4,
            borderRadius: radius.pill,
            backgroundColor: pressed ? color.signalWash : color.signal,
            /* Lit glass, as Exit demo and Unlock are. */
            boxShadow: color.glassLit,
            experimental_backgroundImage: color.glassSheen,
            opacity: saveTo.saving ? 0.6 : 1
          })}
        >
          <Text style={{ color: color.onSignal, fontSize: font.micro, fontWeight: '700', letterSpacing: 0.6 }}>
            {saveTo.saving ? 'Saving…' : 'Save'}
          </Text>
        </Pressable>
      ) : null}

      {hasOutput ? (
        <InRail rail={rail}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volume"
          hitSlop={10}
          onPress={() => fire('press Volume', () => setVolume(true))}
        >
          {/* A round of glass behind the speaker, drawn first so the speaker sits on it: it takes no room and no touch (components/Glass). 24 and 10 each side is a thumb's 44. */}
          <GlassDisc size={30} box={24} />
          {/* The browser's speaker, drawn the same: "make the mobile app
              volume icon look like the web icon". A colour emoji at this size
              was a smudge that no theme could tint; this takes the bar's grey,
              the way the browser's takes its ink. */}
          <Image
            source={volumeIcon}
            accessible={false}
            resizeMode="contain"
            style={{ width: 24, height: 24, tintColor: color.silkDim }}
          />
        </Pressable>
        </InRail>
      ) : null}

      {viewHere ? <InRail rail={rail}><PlayViewButton /></InRail> : null}

      {/*
        The gear is a picture now, and it is his own.

        It was the character ⚙, and that cost a bug: "The settings icon is too
        dark to even see, but if I click where it's supposed to be" — on
        Android. The character is drawn from the phone's text font in the text
        colour, which nobody had set, so it took the default: black, on a bar
        that is nearly black. Giving it a colour fixed the invisibility and
        left the real problem, which is that the two platforms were drawing
        two different gears: Apple swaps that character for its own picture,
        Android draws the outline from its font.

        The one in the file is cut out of Justin's mockup of the play screen,
        so both phones now show the gear he drew. Tinted rather than coloured
        in, for the same reason every other picture here is — see
        mobile/assets/icons. The speaker beside it is one too now, the browser's shape.
      */}
      <InRail rail={rail}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Connection and setup"
        /*
         * A thumb's 44 each way round the 22 of the gear, grown AWAY from the
         * speaker: the two reaches overlap in the 12 between them, and the
         * gear, drawn later, wins an overlap on both phones. 8 on its left
         * leaves the speaker 2pt more than the old 10 did; 14 on its right
         * stays inside the bar's 16 of side padding.
         */
        hitSlop={{ top: 11, bottom: 11, left: 8, right: 14 }}
        onPress={onOpenSettings}
      >
        {/* The same round of glass behind the gear, drawn first, taking no room and no touch. */}
        <GlassDisc size={30} box={22} />
        <Image
          source={setupIcon}
          accessible={false}
          resizeMode="contain"
          style={{ width: 22, height: 22, tintColor: color.silk }}
        />
      </Pressable>
      </InRail>

      {/*
        The volume opens from here now rather than from the stage screen, which
        is what moving the speaker up means: the sheet belongs to the button.
        It is a modal, so it does not care which screen is behind it.
      */}
      <Volume blocks={blocks} open={volume} onClose={() => setVolume(false)} onError={setFailed} />
      <Notes rail={rail}>
      {failed ? <Reported said={failed} onClear={() => setFailed(null)} /> : null}
      {saying && bluetooth ? (
        <Which
          link={link}
          cable={cable}
          /* The adapter connected and the unit silent: Connect again beside Turn off Bluetooth (not a VP4, which never answers, nor a cable). */
          quiet={!cable && bleUnit !== 'vp4' && !bleAnswered && link?.link === 'connected' && (unitState === 'missing' || unitState === 'silent')}
          unit={bleUnit}
          onClose={() => setSaying(false)}
          onReport={onReport}
          onBluetoothPage={onBluetoothPage}
          onSwitchUnit={onSwitchUnit}
          /* Nothing at all coming back: the note says so, and opens the page's reset steps (Which, `nothing`). */
          nothing={bleNothing}
        />
      ) : null}
      {saveTo.said && saveHere ? <Saved said={saveTo.said} onClear={saveTo.dismiss} /> : null}
      {popSaved && !(saveTo.said && saveHere) ? <Saved said={popSaved} onClear={() => clearSaved()} /> : null}
      {/*
        A save from Play runs late the same as one from Edit, and Play has no
        notes under a button to say so. The same strip, with its Cancel.
      */}
      {saveHere && saveTo.saving && saveTo.late ? <Late onCancel={saveTo.cancel} picked={saveTo.picked} /> : null}
      </Notes>
    </BlurView>
  )
}

/**
 * The lamp, over Bluetooth: the Bluetooth symbol in the lamp's place, lit the
 * way the lamp would be. Blue, not green, while the unit answers, to match
 * the blue CONNECTED beside it; red while it does not, as the lamp is; dim
 * while it has not been asked yet. A mark that stayed blue over a unit that
 * had stopped answering would be the bar saying all is well in the one place
 * that exists to say when it is not.
 *
 * The picture is the Bluetooth symbol, the Runic B (icons/bluetooth.png),
 * again since 6 November 2026, by Justin's decision: "Well, we're connecting
 * official Bluetooth devices to our app, so I think it would be fine. So
 * please make a note that we are allowed to use the Bluetooth icon." From 25
 * October to then it was a plain aerial (icons/wireless.png), which is kept
 * so the symbol can come out again by update if the Bluetooth group or Apple
 * ever asks (CLAUDE.md, "The Bluetooth symbol is allowed"). Only on the
 * wireless way: a unit on a USB cable keeps the plain lamp.
 */
function BluetoothMark({ state }) {
  const tint = state === 'good' ? color.ble : state === 'fault' ? color.fault : color.silkFaint
  return (
    <Image
      source={bluetoothIcon}
      accessible={false}
      resizeMode="contain"
      /* 14 high to read as the mark, and in the dot's 10 of width (the symbol itself is
         about 8 wide), so the unit's name does not jump sideways when Bluetooth comes on. */
      style={{ width: 14, height: 14, marginHorizontal: -2, tintColor: tint }}
    />
  )
}

/* A VP4 driven as an AM4 over Bluetooth (lib/bleWire vp4AsAm4Wire) answers as an AM4; the bar says the unit it is. */
const ofDeviceName = (s) => s.capabilities?.shownAs || s.deviceName
const ofPreset = (s) => s.preset
const ofUnsaved = (s) => s.unsaved
const ofUnitState = (s) => s.unit
const ofAllBlocks = (s) => s.allBlocks

/**
 * Over Bluetooth, under the pill: which adapter, and Turn off Bluetooth. A tap
 * on it puts it away.
 *
 * It used to say which computer too, from the word CONNECTED ("Connected to
 * MacBook Pro", with Try now when it had stopped answering). The pill says the
 * computer on its second line now and opens Which unit or Phone & computer
 * instead, where Look for the computer again is. Over Bluetooth there is one
 * adapter and nothing to switch to, so this note, and the switch back to the
 * computer, stay one tap from the bar.
 */
/* The Bluetooth page's own button's words (screens/Bluetooth), for the way to it from the pill's note. */
const DIFFERENT_ADAPTER = 'Use a different adapter'

function Which({ link, cable = false, quiet = false, nothing = false, unit = null, onClose, onReport = null, onBluetoothPage = null, onSwitchUnit = null }) {
  const adapter = link?.macName || 'the adapter'
  /*
   * NOTHING AT ALL COMING BACK (`nothing`, 16 November 2026) is not "check
   * the plugs" first: his WIDI Uhost, plugged in right, carried not one byte
   * back until the iPhone forgot it and it was restarted. So the note leads
   * with that (shared/bluetooth-gear nothingBackLine), and its button opens
   * the Bluetooth page, where the reset steps are, in place of Use a
   * different adapter, which is on that page too. Where some bytes came back
   * and no answer (a plug in THRU), and before the link has asked enough to
   * know, the plugs line as before. And never for a footswitch picked as the
   * adapter (notAnAdapter), which sends nothing until it is stepped on: its
   * own line names it, with Use a different adapter, and the page draws no
   * reset steps for one.
   */
  const silentNothing = quiet && nothing && !notAnAdapter(link?.macName)
  /*
   * A unit on a USB cable: the cable's words (lib/cableWords cableNote), and
   * the same one way back to the computer, named for it.
   *
   * THE ADAPTER CONNECTED AND THE UNIT SILENT (`quiet`) IS NOT "CONNECTED".
   * A customer's Axe-Fx III never answered through their WIDI Master (14
   * November 2026), and through twenty minutes of Connect again this note
   * went on saying "Connected over Bluetooth, through WIDI Master
   * Bluetooth." What to check was on the Bluetooth page, which they were
   * not on. So here it is the page's own line (lib/bluetooth-gear
   * notAnsweringLine: the plugs, by unit and by adapter).
   */
  const said = cable
    ? cableNote(link)
    : quiet
      ? silentNothing
        ? nothingBackLine(unit, link?.macName)
        : notAnsweringLine(unit, link?.macName)
      : link?.link === 'connected'
        ? `Connected over Bluetooth, through ${adapter}.`
        : link?.link === 'joining'
          ? `Finding ${adapter}…`
          : 'Not connected to the Bluetooth adapter.'
  const off = cable ? CABLE_OFF : 'Turn off Bluetooth'
  /* The two buttons side by side, wrapping on a narrow screen, each its own element to a screen reader. */
  /* Each a capsule of frosted glass on the opaque strip (lib/glass glassControl): its size, padding and words as they were. */
  const button = ({ pressed }) => ({
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    borderRadius: classic() ? radius.md : radius.pill,
    borderWidth: 1,
    borderColor: color.glassRim,
    /* Classic: the chassis on the strip, and the panel pressed, as they were. */
    backgroundColor: classic() ? (pressed ? color.panel : color.chassis) : pressed ? color.glassFillHi : color.glassFill,
    boxShadow: color.glassLift
  })
  return (
    <Pressable
      /* Not one element to a screen reader, or VoiceOver reads the note as
         a single button and never reaches Turn off Bluetooth inside it. The
         pill above closes it again. */
      accessible={false}
      onPress={onClose}
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: '100%',
        zIndex: 3,
        gap: space.md,
        padding: space.lg,
        borderBottomWidth: 1,
        borderBottomColor: color.rule,
        backgroundColor: color.panelHi,
        /* Opaque, over Play, with the glass's light along its top and its soft drop (lib/glass). */
        boxShadow: color.glassLift
      }}
    >
      <Text style={{ color: color.silk, fontSize: font.body }}>{said}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {/*
          TURN OFF BLUETOOTH, from the pill that says it is on. "Make it so you
          can click the connected button at the top of the screen and have a
          button that pop up that says turn off Bluetooth." The same switch as
          the page's Stop and the waiting screen's Use the computer instead,
          in every state of the link: the device goes looking for the computer
          the moment it is off (App.js). Its hint names the device in hand
          (lib/device-word deviceNoun), an iPad's "The iPad goes back".
        */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={off}
          accessibilityHint={`The ${deviceNoun()} goes back to using the computer`}
          onPress={() => {
            tick()
            fire(`press ${off}`, () => setBluetooth(false))
            onClose()
          }}
          style={button}
        >
          <Text style={{ color: color.silk, fontSize: font.body }}>{off}</Text>
        </Pressable>
        {/* Another unit this device has reached over Bluetooth, on Which unit's own cards. */}
        {onSwitchUnit ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={SWITCH_UNIT}
            onPress={() => {
              tick()
              fire(`press ${SWITCH_UNIT}`, () => onSwitchUnit())
              onClose()
            }}
            style={button}
          >
            <Text style={{ color: color.silk, fontSize: font.body }}>{SWITCH_UNIT}</Text>
          </Pressable>
        ) : null}
        {/*
          CONNECT AGAIN, with the adapter connected and the unit saying
          nothing: a fresh connection to the same adapter, the cure that took
          Turn off Bluetooth and two taps on the Bluetooth page on 7 November
          2026 (lib/bleLink connectBluetoothAgain). Its own element to
          VoiceOver, as Turn off Bluetooth is.
        */}
        {quiet ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={CONNECT_AGAIN}
            accessibilityHint={connectAgainSub(Platform.OS)}
            onPress={() => {
              tick()
              fire(`press ${CONNECT_AGAIN}`, () => connectBluetoothAgain())
              onClose()
            }}
            style={button}
          >
            <Text style={{ color: color.silk, fontSize: font.body }}>{CONNECT_AGAIN}</Text>
          </Pressable>
        ) : null}
        {/*
          AND THE WAY TO ANOTHER ADAPTER (14 November 2026). A silent unit is
          as likely on another adapter as on the wrong plugs: his Axe-Fx III
          was on the WIDI Uhost while the phone kept the WIDI Master, and
          after each restart he landed here, where Connect again only made a
          fresh connection to the same wrong one. This opens the Bluetooth
          page, where Use a different adapter is, only where that page is
          drawn for this account (App's onBluetoothPage).
        */}
        {quiet && !silentNothing && onBluetoothPage ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={DIFFERENT_ADAPTER}
            accessibilityHint="Opens the Bluetooth page, where another adapter is chosen"
            onPress={() => {
              tick()
              fire(`press ${DIFFERENT_ADAPTER}`, () => onBluetoothPage())
              onClose()
            }}
            style={button}
          >
            <Text style={{ color: color.silk, fontSize: font.body }}>{DIFFERENT_ADAPTER}</Text>
          </Pressable>
        ) : null}
        {/* Nothing at all coming back: the Bluetooth page, where the reset steps are, one at a time (screens/Bluetooth ResetCard). */}
        {silentNothing && onBluetoothPage ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={FIX_STEP_BY_STEP}
            accessibilityHint="Opens the Bluetooth page, with the steps that get the unit answering again"
            onPress={() => {
              tick()
              fire(`press ${FIX_STEP_BY_STEP}`, () => onBluetoothPage())
              onClose()
            }}
            style={button}
          >
            <Text style={{ color: color.silk, fontSize: font.body }}>{FIX_STEP_BY_STEP}</Text>
          </Pressable>
        ) : null}
        {/*
          ON A USB CABLE, THE OTHER WAY OFF IT TOO: "Use computer instead
          should say use Bluetooth or computer instead" (Justin, 6 November
          2026). The Bluetooth adapter kept before the cable, straight away,
          or, with none, the Bluetooth page to connect one (lib/bluetooth
          adapterInsteadOfCable), only where that page is drawn for this
          account (App's onBluetoothPage, the row's own gate).
        */}
        {cable && onBluetoothPage ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={CABLE_TO_ADAPTER}
            accessibilityHint="Connects through a Bluetooth adapter instead of the USB cable"
            onPress={() => {
              tick()
              fire(`press ${CABLE_TO_ADAPTER}`, () => {
                if (!adapterInsteadOfCable({ byHand: true })) onBluetoothPage()
              })
              onClose()
            }}
            style={button}
          >
            <Text style={{ color: color.silk, fontSize: font.body }}>{CABLE_TO_ADAPTER}</Text>
          </Pressable>
        ) : null}
        {/*
          REPORT A PROBLEM, beside it, in every state of the link: the
          one-tap Bluetooth report, with what this note says going with it,
          and back to the screen it was opened over (App's reportBluetooth,
          which hands it only to an account the Bluetooth page is drawn for).
          Its own element to VoiceOver, as Turn off Bluetooth is.
        */}
        {onReport ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Report a problem"
            accessibilityHint="Opens Report a Bluetooth problem, which sends in one tap"
            onPress={() => {
              tick()
              fire('press Report a problem', () => onReport(said))
              onClose()
            }}
            style={button}
          >
            <Text style={{ color: color.silk, fontSize: font.body }}>Report a problem</Text>
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  )

}

/** What a save from the bar came to, under the bar; a tap puts it away. */
function Saved({ said, onClear }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${said.text} Dismiss`}
      onPress={onClear}
      style={{
        position: 'absolute',
        left: space.lg,
        right: space.lg,
        top: '100%',
        zIndex: 2,
        borderLeftWidth: 3,
        borderLeftColor: said.tone === 'warn' ? color.fault : color.ok,
        backgroundColor: color.panelHi,
        boxShadow: color.glassLift,
        paddingVertical: space.sm,
        paddingHorizontal: space.md
      }}
    >
      <Text style={{ color: color.silk, fontSize: font.small }}>{`${said.text}  ✕`}</Text>
    </Pressable>
  )
}

/** A save from the bar that the computer has not answered yet, and a way out. */
function Late({ onCancel, picked = false }) {
  return (
    <View
      style={{
        position: 'absolute',
        left: space.lg,
        right: space.lg,
        top: '100%',
        zIndex: 2,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        borderLeftWidth: 3,
        borderLeftColor: color.ok,
        backgroundColor: color.panelHi,
        boxShadow: color.glassLift,
        paddingVertical: space.sm,
        paddingHorizontal: space.md
      }}
    >
      <Text style={{ flex: 1, color: color.silk, fontSize: font.small }}>{picked ? SAVE_WORKING_WORDS : SAVE_LATE_WORDS}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cancel the save"
        hitSlop={8}
        onPress={() => {
          tick()
          onCancel()
        }}
        /* A capsule of frosted glass on the opaque strip, as Which's buttons are; its size, reach and word as they were. */
        style={({ pressed }) => ({
          minHeight: 36,
          justifyContent: 'center',
          paddingHorizontal: space.md,
          borderRadius: classic() ? radius.md : radius.pill,
          borderWidth: 1,
          borderColor: color.glassRim,
          backgroundColor: classic() ? (pressed ? color.panel : color.chassis) : pressed ? color.glassFillHi : color.glassFill,
          boxShadow: color.glassLift
        })}
      >
        <Text style={{ color: color.silk, fontSize: font.small }}>Cancel</Text>
      </Pressable>
    </View>
  )
}

/**
 * A volume that would not take, said on the bar that owns the speaker.
 *
 * Small and absolutely positioned under the bar rather than in it: the bar is
 * one line and has to stay one line, and a failure here is rare enough that it
 * can afford to sit over the top of the screen for as long as it takes to read.
 */
function Reported({ said, onClear }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Dismiss"
      onPress={onClear}
      style={{
        position: 'absolute',
        left: space.lg,
        right: space.lg,
        top: '100%',
        zIndex: 2,
        borderLeftWidth: 3,
        borderLeftColor: color.fault,
        backgroundColor: color.panelHi,
        boxShadow: color.glassLift,
        paddingVertical: space.sm,
        paddingHorizontal: space.md
      }}
    >
      <Text style={{ color: color.silk, fontSize: font.small }}>{`${said}  ✕`}</Text>
    </Pressable>
  )
}

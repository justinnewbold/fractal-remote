import { useEffect, useRef, useState } from 'react'
import { Modal, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native'
import { BlurView } from 'expo-blur'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { at as tint } from '../lib/vivid'

import { color, font, mono, radius, space, TAP } from '../lib/theme'
import { paneRim } from '../lib/glass'
import { ANY_WAY_UP, clearSides } from '../lib/screenShape'
import Note from './Note'
import Press from './Press'
import TunerWhere from './TunerWhere'
import { useBluetoothOn, useBluetoothUnit } from '../lib/bluetooth'
import { tunerQuietLine } from '../lib/bluetooth-gear'
import { unitTunerSays } from '../lib/am4-tuner-set'
import { giveUnitTuner, useRig } from '../lib/rig'
import { NOT_CONNECTED } from '../lib/relay-rules'
import { deviceNoun } from '../lib/device-word'
import { TUNER_MUTES } from '../lib/twoSides'
import { useDemo } from '../lib/demo'
import { tunerHereInstead, tunerWhereBack, unitTunes } from '../lib/tunerWhere'
import { useTunerOnly } from '../lib/tunerWhereHere'

const ofUnitTuner = (s) => s.unitTuner
const ofTuning = (s) => s.tuning
const ofTunerOn = (s) => s.tunerOn
const ofUnitName = (s) => s.deviceName
const ofSlug = (s) => s.deviceSlug
const ofAnswered = (s) => s.tunerAnswered

const face = Platform.select(mono)

/**
 * The needle, over everything else.
 *
 * "Tuner displays under the tuner button and isn't visible without scrolling."
 * It was drawn in the flow of a screen that scrolls, at the bottom, under the
 * button that turns it on — so switching the tuner on did nothing you could
 * see. Tuning is not a thing you do alongside something else: for as long as it
 * is on, it is the only thing on the screen, and it is the size of the screen.
 *
 * A modal rather than a panel, because it has to cover the link bar and the
 * preset and everything else. Tapping anywhere closes it and stops the tuner at
 * the unit, which is the gesture somebody makes without looking.
 *
 * WHY THE READING CAN BE ABSENT, which is most of why this file is longer than
 * a needle needs to be. `POST /tuner` is allowed over the relay, so a phone can
 * start the unit's tuner and then never see a reading: the relay bridges
 * discrete change events and deliberately filters the roughly eight-per-second
 * telemetry streams to keep the channel quiet, and the tuner is one of them. The
 * poll runs at the Mac and every answer stays there.
 *
 * So after five silent seconds it says exactly that, rather than showing a
 * needle that will never move while somebody stands there playing an open E.
 * Tracked by time rather than by a flag, so a newer host that does bridge the
 * stream lights this up with no change here.
 */
export default function Tuner({ reading, on, onClose, down = false }) {
  const { width, height } = useWindowDimensions()
  const insets = useSafeAreaInsets()

  /* The dial is as wide as the phone allows, less a comfortable margin. Read
     from the window rather than measured, because this covers the window.
     The margin is taken from the phone's own down each side, where it has
     any (lib/screenShape clearSides: the Duo's strip), not from under it. */
  const sides = clearSides(insets, space.xl)
  const dial = Math.min(width - sides.paddingLeft - sides.paddingRight, 420)

  return (
    <Modal visible={on} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent supportedOrientations={ANY_WAY_UP}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close the tuner"
        onPress={onClose}
        style={{ flex: 1 }}
      >
        {/*
          The glass. A real blur rather than a dark panel, because the thing
          underneath is a lit-up rig and the point of glass is that you can
          still tell it is there.
        */}
        <BlurView
          intensity={70}
          tint="dark"
          experimentalBlurMethod="dimezisBlurView"
          /*
           * NEARLY SOLID BEHIND IT. "Overlay opacity is too low for me. Is
           * there a need to see things behind the tuner? Maybe 0% so the
           * tuner is focused?" There is no need: on an Android phone the blur
           * often draws as barely anything, and scene names showed through
           * the middle of the reading. The screen behind goes almost black.
           */
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: space.xl,
            ...sides,
            backgroundColor: tint(color.chassis, 0.94)
          }}
        >
          <TunerPane dial={dial} reading={reading} on={on} onClose={onClose} down={down} tapToClose choose={height >= CHOICE_TALL} />
        </BlurView>
      </Pressable>
    </Modal>
  )
}

/* The least window the choice of where the tuner shows is drawn in, over the whole screen: a phone on its side has the note and Stop tuner, and the choice in Settings. */
const CHOICE_TALL = 600

/**
 * THE TUNER'S PANE: the note, the bar, the cents and Stop tuner, `dial`
 * points wide. Over everything on one screen (Tuner, above), and in a side
 * of its own with two sides up (TunerSide, below): the same pane, word for
 * word, without "Tap anywhere to close", since in a side Stop tuner is the
 * way out and a tap beside the pane does nothing.
 */
export function TunerPane({ dial, reading, on, onClose, down = false, tapToClose = false, footnote = null, roomy = true, choose = false }) {
  const [stalled, setStalled] = useState(false)
  /* Over Bluetooth there is no computer to blame: the unit itself is quiet. */
  const bluetooth = useBluetoothOn()
  /* On an FM9 or Axe-Fx III over Bluetooth, the readings come only with the unit's Send Realtime Sysex on: the quiet note says where (shared/bluetooth-gear tunerQuietLine). */
  const quietLine = tunerQuietLine(useBluetoothUnit())
  /*
   * Whether the AM4's own tuner screen came up with this one. The phone opens
   * it with the number set under the unit's Tuner setting, the one a MIDI
   * pedal uses; with none set there, the unit stays on its preset, and this
   * offers to set one (lib/am4-tuner-set), by the unit's own name.
   */
  const unitTuner = useRig(ofUnitTuner)
  const unitName = useRig(ofUnitName)
  const own = unitTunerSays(on ? unitTuner : null, unitName)
  /*
   * Where the tuner shows (lib/tunerWhere): asked on the tuner itself, for a
   * unit whose own can come up with it. Not over the words that set the
   * unit's own up, which come first; and once the unit alone was chosen and
   * its own did not open, the choice is here with the reason.
   */
  const only = useTunerOnly()
  const chooses = choose && !useDemo() && unitTunes(useRig(ofSlug)) && !own
  const instead = useRig(ofAnswered) && only && chooses
  const big = roomy ? 160 : 96
  const lastAt = useRef(0)

  useEffect(() => {
    if (!reading) return
    lastAt.current = Date.now()
    setStalled(false)
  }, [reading])

  useEffect(() => {
    if (!on) {
      setStalled(false)
      return undefined
    }
    const since = Date.now()
    const timer = setTimeout(() => {
      if (lastAt.current < since) setStalled(true)
    }, 5000)
    return () => clearTimeout(timer)
  }, [on])

  const cents = reading?.cents ?? 0
  const inTune = Math.abs(cents) <= 3
  /* Clamped to the width of the bar. A string a whole tone flat is off the
     scale, and pinning the needle at the end is the honest picture of that. */
  const offset = Math.max(-50, Math.min(50, cents))
  const ink = inTune ? color.ok : color.signal

  return (
    <View
      style={[{
        width: dial,
        alignItems: 'center',
        gap: space.lg,
        paddingVertical: space.xl,
        paddingHorizontal: space.lg,
        borderRadius: radius.lg * 2,
        /* A hairline of light along the edge, which is what makes a pane
           of glass read as a pane rather than as a stain: the glass's rim,
           its light along the top and a soft shadow (lib/glass). The fill
           stays the panel's own, opaque, so the reading is never over
           anything but the pane. */
        borderWidth: 1,
        borderColor: paneRim(),
        boxShadow: color.glassLift,
        backgroundColor: color.panel,
        overflow: 'hidden'
      }, roomy ? null : { gap: space.md, paddingVertical: space.lg }]}
    >
      {/* ------------------------------------------------------- note */}
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        <Text
          accessibilityLabel={reading?.note ? `${reading.note}${reading.octave ?? ''}` : 'no note'}
          accessibilityLiveRegion="polite"
          style={{
            color: reading?.note ? ink : color.silkFaint,
            fontSize: Math.min(dial * 0.5, big),
            fontWeight: '800',
            lineHeight: Math.min(dial * 0.55, big * 1.1)
          }}
        >
          {reading?.note || '—'}
        </Text>
        {reading?.octave !== undefined && reading?.note ? (
          <Text style={{ color: color.silkDim, fontSize: font.hero, fontFamily: face }}>
            {reading.octave}
          </Text>
        ) : null}
      </View>

      {/* -------------------------------------------------------- bar */}
      <View
        style={{
          width: '100%',
          height: 22,
          borderRadius: radius.pill,
          backgroundColor: 'rgba(0,0,0,0.35)',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.12)',
          justifyContent: 'center'
        }}
      >
        {/* Centre first, so the needle draws over it. */}
        <View
          style={{
            position: 'absolute',
            left: '50%',
            width: 2,
            marginLeft: -1,
            top: 0,
            bottom: 0,
            backgroundColor: color.silkFaint
          }}
        />
        {/* Nothing to show is the centre, not wherever the last string
            left it. */}
        <View
          style={{
            position: 'absolute',
            left: `${50 + (reading?.note ? offset : 0)}%`,
            marginLeft: -11,
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: ink
          }}
        />
      </View>

      {/*
        NOT CONNECTED, IN HERE TOO. "When the link drops, Play says so
        right away." The word Stage floats over the tiles is drawn
        under this: the tuner is a modal, over the whole screen and
        everything on it, the link bar as well. So with the tuner open
        the needle simply stopped and the screen said "Play a string"
        to somebody playing one, with no reason given. While the link
        is down this one line says it instead — the same line, the
        same size, so nothing in the pane moves when it comes or goes.
        Stop tuner below stays lit and works: a close always goes.
      */}
      <Text
        numberOfLines={1}
        accessibilityLiveRegion="polite"
        style={
          down
            ? { color: color.fault, fontSize: font.lead, fontFamily: face, fontWeight: '700', letterSpacing: 2 }
            : { color: color.silk, fontSize: font.lead, fontFamily: face }
        }
      >
        {down ? NOT_CONNECTED : reading?.note ? `${cents > 0 ? '+' : ''}${cents} cents` : 'Play a string'}
      </Text>

      {stalled && bluetooth && quietLine ? (
        <Note tone="warn">{quietLine}</Note>
      ) : stalled && bluetooth ? (
        <Note tone="warn">
          The tuner is on, but the unit isn’t sending readings over Bluetooth. Use the unit’s own
          display for now.
        </Note>
      ) : stalled ? (
        <Note tone="warn">
          The tuner is running on the unit, but the readings aren’t reaching this {deviceNoun()} — your
          computer keeps them to itself over a remote link. Use the unit’s own display, or tune at
          the computer.
        </Note>
      ) : null}

      {own ? <Note tone={own.tone}>{own.words}</Note> : null}
      {own?.button ? <Press label={own.button} height={TAP} tone="signal" onPress={giveUnitTuner} style={{ alignSelf: 'stretch' }} /> : null}

      <Press label="Stop tuner" height={TAP} tone="live" onPress={onClose} style={{ alignSelf: 'stretch' }} />
      {chooses ? <TunerWhere middle says={instead ? tunerHereInstead(unitName) : tunerWhereBack(unitName)} /> : null}
      {tapToClose ? <Text style={{ color: color.silkFaint, fontSize: font.micro }}>Tap anywhere to close</Text> : null}
      {footnote ? <Text style={{ color: color.silkFaint, fontSize: font.micro, textAlign: 'center' }}>{footnote}</Text> : null}
    </View>
  )
}

/**
 * THE TUNER IN A SIDE, with two sides up (lib/twoSides, step 3): the same
 * pane as the tuner over everything, in the side beside Play, as wide as
 * the side allows (it is measured, since a side is not the window) and no
 * wider than the pane ever is. The side's own bar is over it; Stop tuner
 * turns the tuner off, and the side is given back (App.js). Under Stop
 * tuner, one line: whether the sound mutes is the unit's own setting.
 */
export function TunerSide({ onClose, down = false }) {
  const reading = useRig(ofTuning)
  const on = useRig(ofTunerOn)
  const [{ width: room, height: tall }, setRoom] = useState({ width: 0, height: 0 })
  const dial = Math.min(Math.max(0, room - space.lg * 2), 420)
  return (
    <View
      style={{ flex: 1, backgroundColor: color.chassis }}
      onLayout={(e) => setRoom({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
    >
      {/* A side can be shorter than the pane (the Duo held upright): a smaller note, and it scrolls, so it never runs under the buttons over it. */}
      <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', padding: space.lg }}>
        {/* Centred by its margins, which give way where it is taller than the side. */}
        <View style={{ marginVertical: 'auto' }}>
      {dial > 0 ? <TunerPane dial={dial} reading={reading} on={on} onClose={onClose} down={down} footnote={TUNER_MUTES} roomy={tall >= 640} choose /> : null}
        </View>
      </ScrollView>
    </View>
  )
}

/**
 * THE TUNER AS A STRIP, for Stage view (lib/stageView, components/
 * StageView): "with the tuner as a strip". The same reading the pane
 * draws, by the pane's own arithmetic (in tune within three cents, the
 * needle held at the ends of the bar, green in tune and amber out), laid
 * along one row `tall` points high: the note, the bar, the cents. No Stop
 * tuner in it: Stage view's own Tuner button is beside it and turns it
 * off. With the link down it says NOT CONNECTED where the cents were, as
 * the pane does.
 */
export function TunerStrip({ reading, down = false, tall = 72 }) {
  const cents = reading?.cents ?? 0
  const inTune = Math.abs(cents) <= 3
  const offset = Math.max(-50, Math.min(50, cents))
  const ink = inTune ? color.ok : color.signal
  const dot = Math.round(tall * 0.36)
  return (
    <View
      accessibilityLabel={down ? NOT_CONNECTED : reading?.note ? `${reading.note}${reading.octave ?? ''}, ${cents > 0 ? '+' : ''}${cents} cents` : 'Tuner, play a string'}
      accessibilityLiveRegion="polite"
      style={{
        height: tall,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.lg,
        paddingHorizontal: space.lg,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: paneRim(),
        backgroundColor: color.panel
      }}
    >
      <Text
        numberOfLines={1}
        style={{ minWidth: tall, textAlign: 'center', color: reading?.note ? ink : color.silkFaint, fontSize: Math.round(tall * 0.6), fontFamily: face, fontWeight: '700' }}
      >
        {reading?.note || '—'}
      </Text>
      <View style={{ flex: 1, height: dot, borderRadius: radius.pill, backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', left: '50%', width: 2, marginLeft: -1, top: 0, bottom: 0, backgroundColor: color.silkFaint }} />
        <View style={{ position: 'absolute', left: `${50 + (reading?.note ? offset : 0)}%`, marginLeft: -dot / 2, width: dot, height: dot, borderRadius: dot / 2, backgroundColor: ink }} />
      </View>
      <Text
        numberOfLines={1}
        style={
          down
            ? { minWidth: 120, textAlign: 'right', color: color.fault, fontSize: font.small, fontFamily: face, fontWeight: '700', letterSpacing: 1.5 }
            : { minWidth: 120, textAlign: 'right', color: color.silk, fontSize: font.lead, fontFamily: face }
        }
      >
        {down ? NOT_CONNECTED : reading?.note ? `${cents > 0 ? '+' : ''}${cents} cents` : 'Play a string'}
      </Text>
    </View>
  )
}

import { memo, useEffect, useRef, useState } from 'react'
import { PanResponder, Platform, Text, View } from 'react-native'

import { color, font, mono } from '../lib/theme'
import { fromNormalized, toNormalized } from '../lib/scale'
import { tick } from '../lib/feedback'
import { keyTarget, settleWrites } from '../lib/knob-keys'
import { dialAngle, litMarks } from '../lib/knob-dial'
import { HOLD_MS, HOLD_SLOP } from '../lib/editMore'
import { DOUBLE_TAP_MS, hasMoved, isTap } from '../lib/knobStart'
import { countUse } from '../lib/countUse'

const face = Platform.select(mono)

/* Where the dial points (lib/knob-dial, the browser's knob's too): from half past seven through twelve to half past four, clockwise from twelve. */
/** How many marks go round the dial. Odd, so one of them sits at twelve. */
const TICKS = 21
/** The dot that says where it started, and how far outside the ring it sits. */
const START_DOT = 6
const START_OUT = 5

/** What VoiceOver's rotor offers on a knob. */
const ROTOR = [{ name: 'increment' }, { name: 'decrement' }]
/** And while it has moved from where it started. */
const ROTOR_BACK = [...ROTOR, { name: 'back', label: 'Back to where it started' }]

/**
 * A rotary control.
 *
 * Fractal's editors use knobs because the hardware does, and because a knob
 * shows where a value sits in its range at a glance in a way a number never
 * does.
 *
 * WHY A RING OF MARKS RATHER THAN A SWEPT ARC. The browser draws the sweep as
 * an SVG path. There is no SVG here and adding it would mean a native module in
 * the build — and the build is the one thing in this project that costs Justin
 * something that does not come back, so it is not a dependency to take on for a
 * curve. A ring of marks, lit up to the current value, says the same thing out
 * of plain views: where you are in the range, from arm's length, without
 * reading the number. It is also what the unit's own display does.
 *
 * DRAGGING IS VERTICAL ONLY, and that is not a simplification. Circular
 * tracking sounds right and isn't — the finger leaves the knob, and small
 * movements near the centre produce huge jumps. Every hardware editor uses a
 * vertical drag for the same reason.
 *
 * THE DRAG CLAIMS THE GESTURE ON TOUCH, not on the first movement. A knob lives
 * inside a screen that scrolls vertically, and a drag that waits to see which
 * way the finger is going has already given the gesture to the scroll view on a
 * phone. The browser's copy of this makes exactly the same trade, by calling
 * preventDefault in a non-passive touchstart. The cost is that a finger landing
 * on a knob cannot then scroll the page, which is the right way round: the
 * knobs are what the screen is for.
 *
 * `live` holds the current props for the responder, which is created once. Not
 * a micro-optimisation — a responder rebuilt mid-drag is a drag that stops.
 */
/*
 * `onHold`: a knob held still (lib/editMore HOLD_MS, moving no more than
 * HOLD_SLOP), on Edit only, where it opens Modifiers on this knob. The
 * value is untouched and nothing is written for it. Left out, as it is in
 * every other view of the knobs, a hold is the start of a turn as ever.
 *
 * `start` is where the setting started (lib/knobStart): a dot outside the
 * dial while the value is anywhere else, and two quick taps call `onBack`.
 * `onTap` says a touch was only a tap: whatever a point or two of it moved
 * is put back and not written. `here` lights the name, for the scene that is
 * playing among eight scenes' levels.
 */
export default function Knob({ param, value, onChange, onCommit, size = 64, label, onScrollLock, onHold = null, start, onBack = null, onTap = null, here = false }) {
  const [dragging, setDragging] = useState(false)

  const norm = clamp01(toNormalized(value, param) ?? 0)

  const away = hasMoved(param, value, start)
  const live = useRef({ norm, param, onChange, onCommit, onScrollLock, onHold, onBack, onTap })
  useEffect(() => {
    live.current = { norm, param, onChange, onCommit, onScrollLock, onHold, onBack, onTap }
  })
  /* This touch: when it landed and how far it has been. And when the last tap ended. */
  const touch = useRef({ at: 0, far: 0 })
  const tapped = useRef(0)
  /* The hold's wait, and whether this touch became a hold (then its release writes nothing). */
  const holdWait = useRef(null)
  const holding = useRef(false)
  const stopHold = () => {
    if (holdWait.current) clearTimeout(holdWait.current)
    holdWait.current = null
  }
  useEffect(() => stopHold, [])

  /* A screen left locked by a drag that never released will not scroll again. */
  useEffect(() => () => onScrollLock?.(false), [onScrollLock])

  /** Where the value was when the finger landed. */
  const origin = useRef(0)
  /* Where this drag has got to, handed to the commit so it writes the value
     the thumb reached and not one read out of state a render behind. */
  const dragged = useRef(undefined)
  const release = () => {
    const v = dragged.current
    dragged.current = undefined
    live.current.onCommit?.(v)
  }

  /*
   * VoiceOver's swipes, written once they stop — see lib/knob-keys.js.
   *
   * Each swipe used to ask for the write in the same instant it moved the
   * knob, and the write read the value from before the swipe: every other one
   * missed, the knob flicked back, and the last was never sent. Now the value
   * a swipe reaches is the value written, a run of swipes is one write a
   * quarter of a second after the last, and the editor closing sends what is
   * waiting at once.
   */
  const swipes = useRef(null)
  if (!swipes.current) swipes.current = settleWrites((v) => live.current.onCommit?.(v))
  useEffect(() => () => swipes.current.flush(), [])

  const pan = useRef(
    PanResponder.create({
      /*
       * THE LOCK GOES ON HERE, IN THE CAPTURE PHASE, and that is the whole
       * difference between a knob that turns and one that scrolls the page.
       *
       * Claiming the responder is not enough. On iOS the scroll view's pan
       * gesture recogniser is NATIVE: it takes the touch back and terminates
       * the drag rather than losing to a JavaScript responder. "The knobs just
       * scroll the screen up and down when trying to change them."
       *
       * Capture runs on touch-down, from the root inward, before anything has
       * been granted and before the scroll view has decided this is a scroll.
       * Doing it in onPanResponderGrant is one hop later and one re-render
       * closer to the first move — which is a race this does not need to be in.
       */
      onStartShouldSetPanResponderCapture: () => {
        live.current.onScrollLock?.(true)
        return true
      },
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      /*
       * And never handed back. When the scroll view asks for the touch mid-drag
       * — which iOS does on the first movement, before the lock above has
       * reached the native side — the answer is no. Without this the first
       * drag on a fresh screen scrolled the page and turned nothing.
       */
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        origin.current = live.current.norm
        touch.current = { at: Date.now(), far: 0 }
        setDragging(true)
        tick()
        holding.current = false
        stopHold()
        if (live.current.onHold) {
          holdWait.current = setTimeout(() => {
            holdWait.current = null
            holding.current = true
            setDragging(false)
            live.current.onScrollLock?.(false)
            tick()
            live.current.onHold?.()
          }, HOLD_MS)
        }
      },
      onPanResponderMove: (_, gesture) => {
        touch.current.far = Math.max(touch.current.far, Math.abs(gesture.dy), Math.abs(gesture.dx))
        /* Moved: a turn, not a hold. Held: nothing more moves this knob. */
        if (holdWait.current && (Math.abs(gesture.dy) > HOLD_SLOP || Math.abs(gesture.dx) > HOLD_SLOP)) stopHold()
        if (holding.current) return
        /* Said again as it turns: whoever holds the page still for this knob knows the finger is still on it (Play's hold pop-up lets go of a hold nothing has renewed, screens/Stage HELD_STALE_MS). */
        live.current.onScrollLock?.(true)
        const { param: p, onChange: change } = live.current
        /*
         * 260 points of travel covers the whole range. Longer than the
         * browser's mouse throw of 180 on purpose: a thumb is less precise
         * than a pointer, and a gain control that crosses its whole range in
         * an inch is one nobody can land on 4.00 with.
         */
        const next = clamp01(origin.current - gesture.dy / 260)
        const v = round3(fromNormalized(next, p))
        dragged.current = v
        change?.(v)
      },
      onPanResponderRelease: () => {
        stopHold()
        setDragging(false)
        live.current.onScrollLock?.(false)
        if (holding.current) {
          holding.current = false
          dragged.current = undefined
          return
        }
        if (dragged.current !== undefined) countUse('knob')
        const now = Date.now()
        if (live.current.onTap && isTap({ ms: now - touch.current.at, moved: touch.current.far })) {
          dragged.current = undefined
          live.current.onTap()
          const second = now - tapped.current <= DOUBLE_TAP_MS
          tapped.current = second ? 0 : now
          if (second && live.current.onBack) {
            tick()
            live.current.onBack()
          }
          return
        }
        tapped.current = 0
        release()
      },
      onPanResponderTerminate: () => {
        stopHold()
        setDragging(false)
        live.current.onScrollLock?.(false)
        if (holding.current) {
          holding.current = false
          dragged.current = undefined
          return
        }
        release()
      }
    })
  ).current

  /* Lit from the lowest mark, or from twelve for a setting centred on nought (Balance, Pan, an EQ's gain). */
  const [lo, hi] = litMarks(norm, param, TICKS)
  const angle = dialAngle(norm)

  return (
    <View style={{ alignItems: 'center' }}>
      <View
        {...pan.panHandlers}
        accessibilityRole="adjustable"
        accessibilityLabel={label || param?.name}
        accessibilityValue={{
          min: param?.min,
          max: param?.max,
          now: value,
          text: `${fmt(value)}${param?.unit ? ` ${param.unit}` : ''}`
        }}
        /*
         * The whole range in a hundred steps, for anyone driving this with
         * VoiceOver's rotor rather than a thumb. A rotor turn has no "let go"
         * to commit on, so the pause after the last swipe is the let-go.
         * Each swipe starts from where the last one reached, even before the
         * screen has caught up with it.
         */
        accessibilityActions={away && onBack ? ROTOR_BACK : ROTOR}
        onAccessibilityAction={(e) => {
          const { param: p, onChange: change } = live.current
          if (e.nativeEvent.actionName === 'back') return live.current.onBack?.()
          const waiting = swipes.current.held()
          const from = waiting !== undefined ? clamp01(toNormalized(waiting, p) ?? live.current.norm) : live.current.norm
          const to = keyTarget(e.nativeEvent.actionName, from)
          if (to === null) return
          const v = round3(fromNormalized(to, p))
          change?.(v)
          swipes.current.push(v)
        }}
        style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      >
        <Ring size={size} lo={lo} hi={hi} />
        {away ? <Start size={size} angle={dialAngle(clamp01(toNormalized(start, param) ?? 0))} /> : null}

        {/* The body, and the pointer on it. */}
        <View
          pointerEvents="none"
          style={{
            width: size - 20,
            height: size - 20,
            borderRadius: (size - 20) / 2,
            backgroundColor: dragging ? color.panelHi : color.panel,
            borderWidth: 1,
            borderColor: dragging ? color.signal : color.rule,
            alignItems: 'center',
            justifyContent: 'center'
          }}
        />
        <Pointer size={size} angle={angle} />

        {/*
          A finger covers the knob and the number under it at the same time, so
          while it is being turned the value floats above where it can be seen.
          The browser's copy does this for the same reason and it is the one
          thing about a knob on a phone that is not optional.
        */}
        {dragging ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              bottom: size + 4,
              paddingHorizontal: 6,
              paddingVertical: 2,
              borderRadius: 6,
              backgroundColor: color.signal
            }}
          >
            <Text style={{ color: color.onSignal, fontSize: font.small, fontFamily: face }}>
              {fmt(value)}
              {param?.unit ? ` ${param.unit}` : ''}
            </Text>
          </View>
        ) : null}
      </View>

      {label ? (
        <Text
          numberOfLines={1}
          style={{ color: here ? color.live : color.silkDim, fontSize: font.micro, marginTop: 4, maxWidth: size + 24 }}
        >
          {label}
        </Text>
      ) : null}
    </View>
  )
}

/**
 * The ring. Each mark is a view rotated about the centre of the dial, with the
 * mark itself sitting at the top of it.
 *
 * MEMOISED, AND THAT IS MOST OF WHAT "VERY LAGGY" WAS. Every movement of a
 * finger on one knob changes the block's local values, which redraws the block
 * — nine knobs, each of them twenty-one marks and a pointer, some two hundred
 * views laid out again per touch event, sixty times a second, for eight knobs
 * whose value had not moved. The ring only redraws when the count of lit marks
 * changes, which for the eight is never and for the ninth is a few times a
 * second.
 */
const Ring = memo(function Ring({ size, lo, hi }) {
  return Array.from({ length: TICKS }, (_, i) => {
    const on = i >= lo && i <= hi
    return (
      <View
        key={i}
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: size,
          height: size,
          alignItems: 'center',
          transform: [{ rotate: `${dialAngle(i / (TICKS - 1))}deg` }]
        }}
      >
        <View
          style={{
            width: 2,
            height: on ? 7 : 5,
            borderRadius: 1,
            backgroundColor: on ? color.signal : color.rule
          }}
        />
      </View>
    )
  })
})

/** Where it started: a dot just outside the ring, in the colour nothing else on the dial has. */
const Start = memo(function Start({ size, angle }) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size + 2 * START_OUT,
        height: size + 2 * START_OUT,
        alignItems: 'center',
        transform: [{ rotate: `${angle}deg` }]
      }}
    >
      <View style={{ width: START_DOT, height: START_DOT, borderRadius: START_DOT / 2, backgroundColor: color.live }} />
    </View>
  )
})

/** The pointer on the body. Redrawn only when the angle moves. */
const Pointer = memo(function Pointer({ size, angle }) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        alignItems: 'center',
        transform: [{ rotate: `${angle}deg` }]
      }}
    >
      <View
        style={{
          marginTop: 14,
          width: 2,
          height: size / 2 - 20,
          borderRadius: 1,
          backgroundColor: color.silk
        }}
      />
    </View>
  )
})

/** How a value is written down, here and in the box under the knob. */
export function fmt(n) {
  if (typeof n !== 'number') return '—'
  if (Math.abs(n) >= 1000) return String(Math.round(n))
  return n.toFixed(2)
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v))
}

function round3(v) {
  return Math.round(v * 1000) / 1000
}

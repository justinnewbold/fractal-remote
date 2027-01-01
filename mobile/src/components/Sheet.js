import { useEffect, useRef, useState } from 'react'
import { Animated, Modal, PanResponder, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native'
import { BlurView } from 'expo-blur'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { color, font, radius, space } from '../lib/theme'
import { paneRim } from '../lib/glass'
import { ANY_WAY_UP, clearSides, firstFrame } from '../lib/screenShape'
import { SHEET_MAX, pageRow, playLines } from '../lib/playShape'
import { halfForSheet } from '../lib/duoHalf'
import { sheetUp } from '../lib/sheetsUp'

/* A `locked` sheet's ✕: there, and plainly not a way out just now. */
const LOCKED_LOOK = { opacity: 0.4 }
/* The grabber takes a thumb a little under and beside its line. */
const GRAB_SLOP = { top: 4, bottom: 14 }
/*
 * THE GRABBER DRAGS (Justin, 29 November 2026: "make it so the screen can be
 * swiped down from the top of the window where the horizontals line is, like
 * a grabber"). A pull down on it this far, or a flick this fast, closes the
 * sheet; anything less and it springs back.
 */
export const PULL_CLOSES = 90
export const FLICK_CLOSES = 0.8
/** Whether a pull that ended `dy` points down at `vy` points a millisecond closes the sheet. */
export const pullCloses = (dy, vy) => Number(dy) > PULL_CLOSES || (Number(dy) > 12 && Number(vy) > FLICK_CLOSES)
/* Above a tall sheet: the status bar — this much where the phone does not say — and a strip of glass. */
const STATUS_AT_LEAST = 20
const GLASS = 8
/*
 * And under the last row: the phone's own bottom edge by its own measure
 * (the home bar, Android's buttons, an iPad's or a turned screen's), and
 * never less than the 32 every sheet had when this was a fixed number. So no
 * sheet comes up shorter at its foot than it did, on any phone, and on a
 * screen whose bottom edge is taller than 32 (Android's three buttons, which
 * a sheet is drawn behind) the last row now clears it.
 */
const FOOT_AT_LEAST = space.xxl
/*
 * How wide the last sheet found the screen it came up over, and how wide the
 * window was then ({ width, window }), kept while the app runs: a sheet
 * opening in a window that width starts from it (lib/screenShape
 * firstFrame). null until a sheet has been shown.
 */
let lastFrame = null

/**
 * Something that comes up over the screen rather than into it.
 *
 * "When holding a block to change channel have it be an overlay on the screen
 * instead of inserting itself into the screen like the web version."
 *
 * WHY INSERTING IS WORSE THAN IT SOUNDS, and it is not only a matter of taste.
 * A panel that opens inside a scrolling page pushes everything below it down —
 * so the tiles a thumb was aimed at move while the thumb is on its way, and on
 * the one screen where that happens mid-song. The browser learned this and made
 * every one of these a sheet; the phone had the panel version of the same idea.
 *
 * A sheet comes up from the bottom because that is where a thumb is, and it
 * covers the page rather than resizing it, so nothing underneath moves at all.
 *
 * THE BACKDROP CLOSES IT AND THE PANEL DOES NOT. A press that lands on the sheet
 * is a press on the sheet, including one that started as a slip off a control.
 * Only the glass around it is a way out.
 *
 * `foot` is what stays at the bottom however far the rest scrolls: the
 * colour sheet's Cancel and Use it, and the big Put back and Keep mine of
 * the Colours page's confirm. "Built for one thumb": the buttons that finish
 * the errand sit where the thumb already is, never scrolled off the bottom
 * of a small phone by the grid above them.
 *
 * `head` is the other half of that: what stays at the top, under the title,
 * while only the rest scrolls between it and the foot — the colour sheet's
 * tiles, Lighter and Darker, over a grid of swatches that scrolls on its own.
 * And `tall` lets a sheet like that come up to just under the status bar,
 * rather than four fifths of the screen: on a 568-point phone four fifths
 * left the colour sheet no room for a single row of colours between its head
 * and its foot. Under the status bar and never into it, by the phone's own
 * measure of it, so a tall sheet on a phone with an island keeps its title
 * clear of the clock. Every other sheet keeps the four fifths.
 *
 * `wide` is how wide a sheet may come up on a tablet, in place of SHEET_MAX:
 * the Unlock page's (screens/Paywall, lib/tabletScale), which was a 480-point
 * strip down the middle of an iPad. Still centred, and never wider than the
 * screen. null, which every other sheet and every phone is, changes nothing.
 *
 * `still` holds the scrolling part where it is while something in it has
 * the finger: a knob in Play's hold pop-up turns on a drag up and down
 * (components/Knob), and the sheet must not scroll under it. False, which
 * every other sheet is, and it scrolls as it always did.
 *
 * `page`: back to its top as this changes. For a page put in another's place
 * where what was there has to live on (the hold pop-up's story, over knobs
 * already read); `scrollKey` makes everything in it afresh.
 *
 * `locked` is a sheet that cannot be closed just now (Quick build while it
 * builds, whose onClose then does nothing): its ✕ is drawn faded and said
 * as not available, so it does not look like a way out that has frozen.
 * False, which every other sheet is, and the ✕ is as it always was.
 */
export default function Sheet({ open, onClose, title, note, beside = null, head, foot, tall = false, fill = false, wide = null, still = false, scrollKey = undefined, page = undefined, locked = false, onTouchesOver = null, children }) {
  const { width: across, height } = useWindowDimensions()
  const { top, bottom, left, right } = useSafeAreaInsets()
  /* Tall: everything but the status bar and a strip of glass to tap out on. */
  const highest = tall ? Math.max(height * 0.8, height - Math.max(top, STATUS_AT_LEAST) - GLASS) : height * 0.8
  /*
   * NO WIDER THAN SHEET_MAX, CENTERED, on a screen where Play opens up
   * (lib/playShape): the channel picker and Which unit ran nine hundred
   * points edge to edge on an iPad on its side or a Duo opened. By the same
   * line as Play's, from 550 points of row, and off 40 under it, measured on
   * the sheet's own frame (the screen it comes up over) and never the
   * window's size or the kind of device. Under the line, as on every phone,
   * the sheet is the full width it always was.
   *
   * Until it has measured itself in this window, it is drawn at what a sheet
   * last measured in a window this wide, or else at the window's own width,
   * which is what a sheet fills: so the first sheet on an iPad slides up
   * 480 wide rather than snapping to it half way, and one last opened on a
   * Duo folded does not open full width on the Duo opened, nor capped on a
   * phone-sized window after a wide one. Each sheet stays drawn while it is
   * shut, so what it measured is kept with the window it measured it in.
   */
  const [seen, setSeen] = useState(null)
  useEffect(() => {
    if (seen) lastFrame = seen
  }, [seen])
  const frame = firstFrame(across, [seen, lastFrame]).width
  const linesWere = useRef(null)
  const lines = playLines(pageRow(frame, space.lg), linesWere.current)
  linesWere.current = lines
  const capped = lines.opens
  /* On the iPhone Duo opened, with that extra on: over the half last touched, so the other half stays in view (lib/duoHalf). Settled as the sheet opens; null everywhere else. */
  const [half, setHalf] = useState(null)
  useEffect(() => {
    if (open) setHalf(halfForSheet())
  }, [open])
  /* Counted while it is open (lib/sheetsUp), so a sheet under another knows one is over it. */
  useEffect(() => (open ? sheetUp() : undefined), [open])
  const scroller = useRef(null)
  useEffect(() => scroller.current?.scrollTo?.({ y: 0, animated: false }), [page])
  /* The pull on the grabber. Its handler is made once, so what it reaches is read from a ref, never from the draw it was made in. */
  const drag = useRef(new Animated.Value(0)).current
  const pull = useRef({ onClose, locked })
  pull.current = { onClose, locked }
  useEffect(() => {
    if (open) drag.setValue(0)
  }, [open, drag])
  const grab = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !pull.current.locked,
      onMoveShouldSetPanResponder: (e, g) => !pull.current.locked && g.dy > 4,
      onPanResponderMove: (e, g) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (e, g) => {
        if (pullCloses(g.dy, g.vy)) pull.current.onClose?.()
        else Animated.spring(drag, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start()
      },
      onPanResponderTerminate: () => Animated.spring(drag, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start()
    })
  ).current

  return (
    <Modal visible={!!open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent supportedOrientations={ANY_WAY_UP}>
      {/* The glass, and the way out. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Close ${title || 'this'}`}
        onPress={onClose}
        onLayout={(e) => setSeen({ width: e.nativeEvent.layout.width, window: across })}
        style={{ flex: 1 }}
      >
        <BlurView
          intensity={60}
          tint="dark"
          experimentalBlurMethod="dimezisBlurView"
          /* A dim over the screen behind, so the sheet stands out from it on
             Android too, where the blur draws as a flat tint (lib/glass). */
          style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: color.scrim }}
        >
          <Animated.View style={{ transform: [{ translateY: drag }] }}>
          <Pressable
            /* Swallows presses so the sheet does not close under the thing you
               are reaching for. */
            onPress={() => {}}
            style={[{
              /* Its sides edged like its top, since it no longer meets the screen's;
                 or, edge to edge, everything on it kept clear of the phone's own
                 down its sides (lib/screenShape clearSides: the Duo's strip). A
                 sheet capped in the middle of a wide screen is already clear. */
              ...(capped ? { width: '100%', maxWidth: SHEET_MAX, alignSelf: 'center', borderLeftWidth: 1, borderRightWidth: 1 } : clearSides({ left, right })),
              maxHeight: highest,
              /* Frosted glass (lib/glass): a fill that reads at 4.5:1 with no
                 help from the blur, a soft rim, a light along the top edge and
                 a shadow cast up over the screen behind. Opaque in Sunlight
                 and with Reduce Transparency on (lib/theme setSolidChrome). */
              backgroundColor: color.sheetFill,
              borderTopLeftRadius: radius.lg * 2,
              borderTopRightRadius: radius.lg * 2,
              borderTopWidth: 1,
              borderColor: paneRim(),
              boxShadow: color.sheetLift,
              paddingBottom: Math.max(bottom, FOOT_AT_LEAST)
            }, wide ? { width: '100%', maxWidth: wide, alignSelf: 'center' } : null,
            half ? { width: half.width, maxWidth: half.width, marginLeft: half.at, alignSelf: 'flex-start', paddingLeft: 0, paddingRight: 0, borderLeftWidth: 1, borderRightWidth: 1 } : null,
            /*
             * `fill`: as high as it may be, whatever is in it. A sheet is as
             * tall as its rows, from the bottom of the screen up; one with a
             * find box in its head (the chain editor's list of blocks) shrank
             * as the rows were narrowed, until the box being typed in and
             * the one row it had found were both behind the keyboard. Held
             * at its full height, the head stays at the top of the screen,
             * over any keyboard.
             */
            fill ? { height: highest } : null]}
          >
            {/* The grab handle: pull it down and the sheet goes with the finger, and closes past PULL_CLOSES. */}
            <View {...grab.panHandlers} hitSlop={GRAB_SLOP} style={{ alignItems: 'center', paddingTop: space.sm, paddingBottom: space.xs }}>
              <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: color.grabber }} />
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: space.md,
                paddingHorizontal: space.lg,
                paddingVertical: space.md,
                borderBottomWidth: 1,
                borderBottomColor: color.glassRim
              }}
            >
              <View style={{ flexShrink: 1 }}>
                <Text
                  accessibilityRole="header"
                  numberOfLines={1}
                  style={{ color: color.silk, fontSize: font.title, fontWeight: '700' }}
                >
                  {title}
                </Text>
                {note ? (
                  <Text style={{ color: color.silkDim, fontSize: font.small }}>{note}</Text>
                ) : null}
              </View>
              {/* `beside`: one small thing next to the title, before the ✕ (the hold pop-up's Save after a capture is got). Nothing for every other sheet. */}
              {beside ? <View style={{ flexGrow: 1, alignItems: 'flex-end' }}>{beside}</View> : null}
              {/* Faded as a whole while the sheet is `locked`, its own look untouched: every other sheet's ✕ is the one it was, in both looks (test/glass-classic). */}
              <View style={locked ? LOCKED_LOOK : undefined}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={locked ? { disabled: true } : undefined}
                  disabled={locked}
                  accessibilityLabel="Done"
                  onPress={onClose}
                  style={({ pressed }) => ({
                    minWidth: 44,
                    paddingHorizontal: space.md,
                    height: 44,
                    borderRadius: 22,
                    alignItems: 'center',
                    justifyContent: 'center',
                    /* A round glass button: its rim a ring inside it, so it is the 44 it was. */
                    backgroundColor: pressed ? color.glassFillHi : color.glassFill,
                    boxShadow: color.glassLiftRing
                  })}
                >
                  <Text style={{ color: color.silk, fontSize: font.body, fontWeight: '600' }}>Done</Text>
                </Pressable>
              </View>
            </View>

            {head ? <View style={{ gap: space.sm, paddingHorizontal: space.lg, paddingTop: space.sm }}>{head}</View> : null}
            <ScrollView
              /* Another page in the same sheet (`scrollKey`) starts at its own top: left where the last one was scrolled to, a short page under a long one came up blank. */
              key={scrollKey}
              ref={scroller}
              contentContainerStyle={{ padding: space.lg, paddingTop: head ? space.sm : space.lg, gap: space.md }}
              keyboardShouldPersistTaps="handled"
              /* In a sheet that fills the screen, a drag on the rows puts the keyboard down, so the rows under it can be reached. */
              keyboardDismissMode={fill ? 'on-drag' : 'none'}
              scrollEnabled={!still}
              /* `onTouchesOver`: told when the last finger has left the scrolling part, however the touch ended. The hold pop-up lets go of `still` on it, so a knob's hold that was never handed back cannot leave the sheet unable to scroll. */
              onTouchEnd={onTouchesOver ? (e) => e.nativeEvent.touches.length === 0 && onTouchesOver() : undefined}
              onTouchCancel={onTouchesOver ? () => onTouchesOver() : undefined}
            >
              {children}
            </ScrollView>
            {foot ? <View style={{ gap: space.sm, paddingHorizontal: space.lg, paddingTop: space.sm }}>{foot}</View> : null}
          </Pressable>
          </Animated.View>
        </BlurView>
      </Pressable>
    </Modal>
  )
}

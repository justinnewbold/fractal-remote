import { memo, useEffect, useRef, useState } from 'react'
import { Platform, Pressable, ScrollView, Text, View } from 'react-native'

import { color, font, mono, radius, space } from '../lib/theme'
import { thud } from '../lib/feedback'
import { countUse } from '../lib/countUse'
import { LIST_QUIET_MS, LIST_ROW, listCentre, listFollows, listInView, listTapLoads, listWindow } from '../lib/playView'
import { tagEdge } from './PresetTag'

/*
 * THE PRESET LIST DOWN THE SIDE OF PLAY (lib/playView, the view 'list': his
 * picture of an Android fold opened, approved 24 November 2026). "The list
 * scrolls, the one playing stays lit, and a tap loads it without leaving
 * Play."
 *
 * Three rules a gig screen needs, each in lib/playView and run there:
 *
 *   A TAP LOADS, A SCROLL NEVER DOES. A row's press is the one way to load
 *   (`onPick`, once, below), and not while the list moves or a moment after
 *   it stopped (`listTapLoads`): a finger that stops a flick is not a pick.
 *
 *   THE ONE PLAYING STAYS IN VIEW, BUT NEVER UNDER A FINGER. When the
 *   preset changes (Next, a footswitch, a tap here) and its row is not in
 *   view, the list scrolls to it, only with no hand on it for LIST_QUIET_MS
 *   (`listFollows`); otherwise once that time is up.
 *
 *   ONLY THE ROWS NEAR WHAT SHOWS ARE DRAWN (`listWindow`): an Axe-Fx III has
 *   up to 1024 presets. A plain ScrollView, not React Native's virtual list, which inside
 *   Play's own scroll is React Native's "should never be nested" error.
 *
 * NAMES ARE ONLY WHAT THE APP ALREADY KNOWS (`nameOf`, lib/presetNames, read
 * from memory; Play redraws as a name lands). Nothing here asks the unit or
 * the computer for one, and a name not known is "…". The rows near what shows
 * are said to whoever drew the list (`onRows`), and Play has the unit asked
 * about those while nothing is going on, never mid-song (lib/nameCheck).
 */
const FACE = Platform.select(mono)
const WORD = { fontSize: font.micro, letterSpacing: 1.5, textTransform: 'uppercase' }
const HEAD_TALL = 18

const Row = memo(function Row({ n, on, slot, name, tag, dimmed, top, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name ? `Preset ${slot}, ${name}` : `Preset ${slot}`}
      accessibilityState={{ selected: on }}
      onPress={() => onPress(n, on)}
      style={({ pressed }) => ({
        position: 'absolute',
        left: 0,
        right: 0,
        top,
        height: LIST_ROW,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        paddingHorizontal: space.sm,
        borderRadius: on ? radius.md : 0,
        borderBottomWidth: on ? 0 : 1,
        borderBottomColor: color.rule,
        backgroundColor: on ? color.signalWash : pressed ? color.panelHi : 'transparent',
        opacity: dimmed ? 0.5 : 1,
        ...(on ? { borderLeftWidth: 3, borderLeftColor: color.signal } : tagEdge(tag))
      })}
    >
      <Text numberOfLines={1} style={{ color: on ? color.signal : color.silkDim, fontSize: font.micro, fontFamily: FACE }}>
        {slot}
      </Text>
      <Text numberOfLines={1} style={{ flex: 1, color: on ? color.signal : color.silk, fontSize: font.small, fontWeight: '600' }}>
        {name || '…'}
      </Text>
    </Pressable>
  )
})

export default function PresetList({ numbers, current, said, labelOf, nameOf, tagOf, onPick, onRows, dimmed = false, height = 0 }) {
  const view = Math.max(0, height - HEAD_TALL - space.sm)
  const rows = numbers.length
  const scroll = useRef(null)
  const y = useRef(0)
  const moving = useRef(false)
  const scrolledAt = useRef(0)
  const touchedAt = useRef(0)
  const laid = useRef(false)
  const pending = useRef(null)
  const timer = useRef(null)
  const [win, setWin] = useState(() => listWindow({ y: 0, height: view, rows }))
  const currentNow = useRef(current)
  currentNow.current = current
  const hands = useRef({ onPick })
  hands.current = { onPick }

  const show = (at) => {
    const next = listWindow({ y: at, height: view, rows })
    setWin((was) => (was.from === next.from && was.to === next.to ? was : next))
  }
  const indexOf = (n) => numbers.indexOf(n)
  const centre = (n, animated) => {
    const index = indexOf(n)
    if (index < 0 || !scroll.current) return
    const at = listCentre({ index, height: view, rows })
    scroll.current.scrollTo({ y: at, animated })
    y.current = at
    show(at)
  }

  /* The preset playing changed: into view, only with no hand on the list. */
  useEffect(() => {
    if (!laid.current || current === null) return
    const index = indexOf(current)
    if (index < 0 || listInView({ index, y: y.current, height: view })) return
    const now = Date.now()
    if (listFollows({ now, touchedAt: touchedAt.current, moving: moving.current })) {
      pending.current = null
      centre(current, true)
      return
    }
    pending.current = current
    clearTimeout(timer.current)
    timer.current = setTimeout(
      () => {
        const n = pending.current
        pending.current = null
        if (n === null || n !== currentNow.current) return
        const at = indexOf(n)
        if (at < 0 || listInView({ index: at, y: y.current, height: view })) return
        if (listFollows({ now: Date.now(), touchedAt: touchedAt.current, moving: moving.current })) centre(n, true)
      },
      Math.max(0, touchedAt.current + LIST_QUIET_MS - now)
    )
  }, [current, rows, view])
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => show(y.current), [rows, view])
  /* The rows drawn, said as they change: by what they are, since the list handed in is a new one at every draw of Play. */
  const drawn = numbers.slice(win.from, win.to)
  useEffect(() => {
    onRows?.(drawn)
  }, [drawn.join()])

  /* A row's press: the only load from here. */
  const press = (n, on) => {
    if (on) return
    if (!listTapLoads({ now: Date.now(), scrolledAt: scrolledAt.current, moving: moving.current })) return
    thud()
    hands.current.onPick(n)
    countUse('preset-tile')
  }

  const ended = () => {
    scrolledAt.current = Date.now()
  }

  return (
    <View style={{ gap: space.sm }}>
      <View style={{ height: HEAD_TALL, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text accessibilityRole="header" style={[WORD, { color: color.silkFaint }]}>
          Presets
        </Text>
        {said ? <Text style={[WORD, { color: color.silkDim }]}>{said}</Text> : null}
      </View>
      <ScrollView
        ref={scroll}
        nestedScrollEnabled
        scrollEventThrottle={32}
        style={{ height: view }}
        onLayout={() => {
          if (laid.current) return
          laid.current = true
          if (current !== null) centre(current, false)
        }}
        onTouchStart={() => {
          touchedAt.current = Date.now()
        }}
        onScroll={(e) => {
          y.current = e.nativeEvent.contentOffset.y
          scrolledAt.current = Date.now()
          show(y.current)
        }}
        onScrollBeginDrag={() => {
          moving.current = true
          touchedAt.current = Date.now()
        }}
        onScrollEndDrag={() => {
          /* Momentum may follow and say so; until it does, the list has stopped. */
          moving.current = false
          ended()
        }}
        onMomentumScrollBegin={() => {
          moving.current = true
        }}
        onMomentumScrollEnd={() => {
          moving.current = false
          ended()
        }}
      >
        <View style={{ height: rows * LIST_ROW }}>
          {drawn.map((n, i) => {
            const index = win.from + i
            return <Row key={n} n={n} on={n === current} slot={labelOf(n)} name={nameOf(n)} tag={tagOf(n)} dimmed={dimmed} top={index * LIST_ROW} onPress={press} />
          })}
        </View>
      </ScrollView>
    </View>
  )
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from 'react-native'

import { color, font, mono, radius, space, TAP } from '../lib/theme'
import { glassField } from '../lib/glass'
import { Platform } from 'react-native'
import { slotCount, slotLabel, vp4Here, vp4PresetName } from '../lib/device'
import { VP4_NO_NAMES, VP4_RELOAD, VP4_UPDATE_COMPUTER, vp4ComputerCan, vp4PresetCode } from '../lib/vp4-safety'
import { jumpsFor } from '../lib/presetJumps'
import { knownCount, nameOf, namedSlots, readFailed, refresh, useNames, wantOnly } from '../lib/presetNames'
import { useNameCheck } from '../lib/nameCheckHere'
import { marksFor, toggleFavourite } from '../lib/lists'
/* Hold a preset to add it to a setlist (lib/addToSetlist), by the Setlists page's own calls: his account until its switch. */
import { addTo, createList, listsFor, sourceFor, updateList } from '../lib/lists'
import { ADDED_MS, ADD_WORDS, COLOUR_AFTER_MS, addChoices, addedSays, landedIn } from '../lib/addToSetlist'
import { useAddToSetlist } from '../lib/useAddToSetlist'
import { useStored } from '../lib/store'
import { loadPreset, useRig } from '../lib/rig'
import { MARK_TWO_LIST_LINE, couldBeMarkTwo } from '../lib/slots'
import { thud, tick } from '../lib/feedback'
import { TAG_HOLD, presetTag, presetTarget } from '../lib/colourPage'
import Note from '../components/Note'
import Press from '../components/Press'
import JumpRow from '../components/JumpRow'
import ColourSheet from '../components/ColourSheet'
import Sheet from '../components/Sheet'
import Toast, { useStillNews } from '../components/Toast'
import { tagEdge } from '../components/PresetTag'
import { useDoneLeft } from '../lib/doneSide'
import { countUse } from '../lib/countUse'

const face = Platform.select(mono)

const ofPreset = (s) => s.preset
const ofCaps = (s) => s.capabilities
const ofSlug = (s) => s.deviceSlug
const ofSimulated = (s) => s.simulated

/**
 * How tall one row is, and the space under it.
 *
 * WRITTEN DOWN RATHER THAN MEASURED, because `getItemLayout` needs a number and
 * a list of five hundred slots cannot be measured to find one. Everything in a
 * row is pinned to this: the button, the star, and the gap. A row that grew
 * taller than this without the number moving would send "jump to preset 99" to
 * somewhere near preset 99, which is worse than not jumping.
 *
 * The gap is a margin rather than the container's `gap` for the same reason —
 * `gap` is invisible to getItemLayout, so the error would compound down the
 * list and be fine at the top and useless at the bottom.
 */
const ROW = TAP
const GAP = 8
const STRIDE = ROW + GAP

/**
 * Every slot on the unit, by name, so you can get to one.
 *
 * Previous and Next are the right controls mid-song and the wrong ones between
 * songs. "Two more presses and I am on SCHISM" is a thing you can do; finding
 * SCHISM among five hundred slots by stepping is not, and that was the whole of
 * the phone's preset story until now.
 *
 * WHY THE NAMES ARRIVE SLOWLY, which is the thing worth understanding before
 * changing anything here. Asking the unit what slot 412 is called makes it read
 * that preset off its own hardware — `relay-rules` counts `/presets/{n}` among
 * the slow reads for exactly that reason. Five hundred of them on opening this
 * screen would lock up the unit for a minute while somebody waited to press one
 * button.
 *
 * So the list draws immediately with numbers, and names fill in for the rows
 * actually on screen, a few at a time. Scrolling asks for more. A row whose
 * name has not arrived yet is not blank — it says its number, which is what it
 * had before and is never wrong. The reading itself lives in lib/presetNames,
 * shared with the setlist sheet so the same slot is never read twice.
 *
 * THE STAR is the second thing this list does. Starred presets are one of the
 * three things Previous and Next can walk, and the star belongs where you are
 * looking at the preset — so it is the right-hand end of every row, on its own
 * target, away from the part of the row that loads the preset.
 *
 * AND ITS COLOUR, by holding the row: "make a section where a user can edit
 * the colors of the blocks/presets and effects". A tag, the editors' Assign
 * Color, drawn as a bar down the row's left edge here, in a setlist and on
 * Play, and kept per unit and preset number like the star. It had a button
 * of its own between the row and the star, and that button came out of the
 * name's width on every row of the screen a player reads most: the names
 * were cut short to make room for something done once a song. So a hold
 * opens it — a press that becomes a hold never loads (Press), so tagging can
 * never change what the unit is playing — and the bar stays on the row. The
 * line at the end of the list says so, and so does Settings → Colours,
 * which can tag the loaded preset with a tap.
 *
 * AND INTO A SETLIST, by the same hold, for an account lib/addToSetlist is
 * open to (his, until features ADD_TO_SETLIST_FOR_EVERYONE): there the
 * hold opens a sheet with his setlists on it, a tap adds the preset to the
 * end of one (the Setlists page's own addTo and updateList), a line says
 * "Added to …", and the colour is the sheet's last row. Closed to an
 * account, the hold is the colour tag and nothing else, as above.
 *
 * THE LIST IS THE ONE WAY THROUGH THE PRESETS. For six days in November
 * 2026 there was a click wheel beside it, on his account only, as a choice
 * in Settings. He took it out: "Except for the scroll wheel for presets, I
 * wanna just get rid of that altogether. That still doesn't work better on
 * the new build. So let's just keep the original way that we've been
 * scrolling to select presets" (Justin, 17 November 2026). Nothing of it is
 * left here; the list was never changed for it.
 */
export default function Presets({ onBack, stay = false }) {
  const doneLeft = useDoneLeft()
  const preset = useRig(ofPreset)
  const caps = useRig(ofCaps)
  const device = useRig(ofSlug)
  const slots = slotCount(caps)
  /* The demo's unit, which is nobody's Mark II (upperLine, below). */
  const simulated = useRig(ofSimulated)
  const addressing = caps?.presets?.addressing
  /* A real VP4: no name of its stored presets can be read (lib/vp4-safety VP4_NO_NAMES). */
  const noNames = vp4Here()
  /*
   * And one behind a computer app too old to change its presets: it reports
   * no preset count for a VP4, so the list had no rows — a spinner that never
   * stopped, under the names note and the reload warning. The one true thing
   * is said instead (VP4_UPDATE_COMPUTER), as the browser's list says it.
   */
  const vp4Old = noNames && !vp4ComputerCan(caps)
  /*
   * THE ONE A VP4 IS ON, BY NAME. VP4_NO_NAMES says "A preset you pick from
   * the app shows its name once the VP4 has loaded it", and the browser's row
   * does ("004 B1: Edge of Breakup"); this one said "Slot 004 B1" under that
   * sentence with Play showing the name. The name is the one the VP4's own
   * record carried (device.vp4PresetName, put on the preset by the chain
   * read), and only on the row of a preset that is up and not still being
   * changed to: never one remembered, never under a slot nobody saw land
   * (an unseen preset leaves the place unknown, so no row is it).
   */
  const vp4Playing =
    noNames && Number.isInteger(preset?.number) && !preset.pending && !preset.empty && typeof preset.name === 'string' && preset.name.trim() && preset.name === vp4PresetName()
      ? preset.name
      : null
  const nameHere = (n) => (vp4Playing !== null && n === preset.number ? vp4Playing : nameOf(n))

  /* Re-renders as names land, and keeps the reading queue draining. */
  useNames()
  /* And the rows on show asked about again, so a name kept from before the presets were moved is put right (lib/nameCheck). */
  useNameCheck('list')
  /* Re-renders when a star is pressed — here or on the setlist sheet. */
  useStored()
  const favourites = marksFor(device).favourites

  const [query, setQuery] = useState('')
  /* The preset whose colour tag the colour sheet is open on, or null. */
  const [painting, setPainting] = useState(null)
  /*
   * HOLD A PRESET TO ADD IT TO A SETLIST (lib/addToSetlist). `held` is the
   * row that was held ({ n, words, target }), kept after the sheet shuts so
   * its words do not empty out while it slides away; `adding` is whether
   * the sheet is up; `added` the line that says what happened, for a few
   * seconds. Nothing to file a setlist under before a unit has answered.
   */
  const addOpen = useAddToSetlist() && Boolean(device)
  const [held, setHeld] = useState(null)
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(null)
  const hold = (row) => {
    setHeld(row)
    setAdding(true)
  }
  const choices = addOpen && held ? addChoices({ lists: listsFor(device), source: sourceFor(device), favourites, slot: held.n }) : []
  /* The sheet away, and what happened said: "Added to …" only of a save that reads back with the preset in it. */
  const done = (ok, name) => {
    setAdding(false)
    setAdded({ said: ok ? addedSays(name) : ADD_WORDS.failed, tone: ok ? 'hint' : 'fault', at: Date.now() })
  }
  /* The Setlists page's own two calls: the preset on the end of the list's, and the list saved. Starred by the star's own call. */
  const addHere = (choice) => {
    if (!held || choice.has) return
    if (choice.kind === 'starred') {
      const stars = toggleFavourite(device, held.n)
      done(Array.isArray(stars) && stars.includes(held.n), 'Starred')
      return
    }
    const list = listsFor(device).find((l) => l.id === choice.id)
    const after = list ? updateList(device, list.id, { presets: addTo(list.presets, held.n) }) : null
    done(Boolean(list) && landedIn(after, list.id, held.n), list?.name)
  }
  /* A new setlist with the preset in it, made the way the Setlists page makes one; Previous and Next keep following what they followed. */
  const addToNew = () => {
    if (!held) return
    const list = createList(device)
    const after = list ? updateList(device, list.id, { presets: addTo(list.presets, held.n) }) : null
    done(Boolean(list) && landedIn(after, list.id, held.n), list?.name)
  }
  /* The colour tag, which the hold used to open: after this sheet is away, so one sheet is never opened over another closing. */
  const colourTimer = useRef(null)
  useEffect(() => () => clearTimeout(colourTimer.current), [])
  const toColour = () => {
    const target = held?.target
    setAdding(false)
    if (!target) return
    clearTimeout(colourTimer.current)
    colourTimer.current = setTimeout(() => setPainting(target), COLOUR_AFTER_MS)
  }
  const addedLeft = added ? Math.max(0, added.at + ADDED_MS - Date.now()) : 0
  const addedNews = useStillNews(added ? added.said : null, added?.at, addedLeft)

  /*
   * Refresh: the computer's list again, and the rows on screen read again.
   *
   * "Then we could put a button that will manually refresh them if the user
   * wants to, if some things change." Most of the names arrive from the
   * computer's own list the moment the phone connects (see presetNames), so
   * this is for the day something was renamed after that. The rows on screen
   * are the only ones re-read from the unit, because each of those is a
   * preset dump; the computer's list is free.
   */
  const [refreshing, setRefreshing] = useState(false)
  const refreshNow = useCallback(async () => {
    if (refreshing) return
    setRefreshing(true)
    try {
      await refresh()
    } finally {
      setRefreshing(false)
    }
  }, [refreshing])

  const rows = Array.from({ length: slots || 0 }, (_, i) => i)
  const hunting = query.trim().length > 0
  const shown = hunting
    ? rows.filter((n) => {
        const name = nameHere(n)
        const q = query.trim().toLowerCase()
        if (String(n).includes(q)) return true
        /* A VP4 owner knows his presets by the pedal's own A1 to Z4, which the list says it shows: "B1" finds 004 B1, "B" the B bank. The browser's search the same. */
        if (noNames && vp4PresetCode(n)?.toLowerCase().startsWith(q)) return true
        return typeof name === 'string' && name.toLowerCase().includes(q)
      })
    : rows

  /*
   * What is on screen is what gets asked for, and nothing else.
   *
   * This used to ask for every row it saw and never take one back, so a flick
   * down the list queued hundreds of preset dumps at the unit and the whole app
   * waited behind them. See presetNames.wantOnly.
   */
  const seen = useCallback(({ viewableItems }) => {
    wantOnly(viewableItems.map((v) => v.item).filter((n) => typeof n === 'number'))
  }, [])
  /* The list's own measure of "on screen". */
  const viewability = useRef({ itemVisiblePercentThreshold: 10 }).current

  /*
   * Open on the preset you are playing, in the middle of the screen.
   *
   * "I'm on preset 99. When preset button is tapped have it go to the current
   * preset on the list in the middle of the screen." It opened at slot 0 every
   * time, so the first thing the list did was hide the one row you already knew
   * you wanted — five hundred slots away.
   *
   * `initialScrollIndex` gets the list to render THERE rather than rendering a
   * hundred rows on the way, and the nudge below centres it: the index alone
   * puts the row at the top of the screen, which answers "where is it" and not
   * "what is around it". Once, on opening — a re-centre every time the preset
   * changed would yank the list out from under a thumb that is scrolling it.
   */
  const list = useRef(null)
  const centred = useRef(false)
  useEffect(() => {
    if (centred.current || hunting) return
    if (!slots || !Number.isInteger(preset?.number)) return
    centred.current = true
    const at = Math.min(preset.number, slots - 1)
    /* A frame later, so the jump happens to a list that has been laid out. */
    const id = requestAnimationFrame(() => {
      try {
        list.current?.scrollToIndex({ index: at, viewPosition: 0.5, animated: false })
      } catch {
        /* A list that will not scroll there is a list showing the top of
           itself, which is where it used to always be. Not worth a message. */
      }
    })
    return () => cancelAnimationFrame(id)
  }, [slots, preset?.number, hunting])

  /*
   * A SEARCH STARTS AT THE TOP OF ITS RESULTS.
   *
   * "Preset search isn't working." It was finding them. The list opens
   * centred on the preset being played — row 444, say — and typing shrank it
   * to a handful of matches without moving it, so it sat scrolled far past
   * the end of its own results and showed nothing. Every change of the query
   * goes back to the first match; clearing it goes back to the preset being
   * played, the way the list opened.
   */
  const searchedBefore = useRef(false)
  useEffect(() => {
    if (!hunting && !searchedBefore.current) return
    const id = requestAnimationFrame(() => {
      try {
        if (hunting) list.current?.scrollToOffset({ offset: 0, animated: false })
        else if (slots && Number.isInteger(preset?.number)) {
          list.current?.scrollToIndex({ index: Math.min(preset.number, slots - 1), viewPosition: 0.5, animated: false })
        }
      } catch {
        /* Still measuring; the next keystroke tries again. */
      }
    })
    searchedBefore.current = hunting
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  /*
   * THE JUMPS. "Can we add the 100 200 300 400 500 thing to the mobile apps
   * as well? And obviously on the AM4/VP4 since they have less slots, maybe
   * just make those like 20 40 60 80 100?"
   *
   * The browser's rule, the same file (lib/presetJumps.js). Since 12 December
   * 2026 the AM4, FM3, FM9 and Axe-Fx III step as their own editors do (16,
   * 64, 64 and 128), so it is asked with the unit; any other unit keeps about
   * five stops on round numbers from its own size.
   *
   * They SCROLL, they do not load: tapping 300 mid-set must not change what
   * comes out of the amp. Every slot is a row here, so row n is slot n, and
   * the row lands at the top of the screen with the run after it below.
   *
   * Drawn whole, and sliding sideways where eight of them do not fit
   * (components/JumpRow), with the light along the top only: a drop shadow
   * would sit over the first row of the list.
   */
  const jumps = jumpsFor(slots, device)
  const jumpTo = (n) => {
    try {
      list.current?.scrollToIndex({ index: Math.min(n, (slots || 1) - 1), viewPosition: 0, animated: true })
    } catch {
      /* Only while the list is still measuring; the next tap works. */
    }
  }

  /* One preset's row. */
  const rowOf = (n) => {
    const name = nameHere(n)
    const here = n === preset?.number
    const starred = favourites.includes(n)
    const tag = presetTag(n)
    /* What the colour sheet calls it: "012 Lead Rig", or the slot alone before its name is known. */
    const words = typeof name === 'string' && name.trim() ? `${slotLabel(n, addressing)} ${name.trim()}` : slotLabel(n, addressing)
    const target = presetTarget(n, { words })
    return (
      <View style={{ flexDirection: 'row', gap: space.sm, height: ROW, marginBottom: GAP }}>
        {/*
          The one you are on, in the amber this app uses for "this is
          live" everywhere else — the lit scene, the engaged block. It was
          already marked; the trouble was that the list opened five
          hundred slots away from it, so nobody ever saw the mark.

          The caption says so in a word as well as in a colour, because
          amber on its own is a thing to learn and "Playing" is not.
        */}
        <Press
          use="preset-row"
          grow
          height={ROW}
          label={typeof name === 'string' ? (name || 'Empty') : `Slot ${slotLabel(n, addressing)}`}
          /* Two lines on every row, always: a third one on the current
             row alone would make it taller than ROW and put the jump to
             slot 99 somewhere near slot 99. */
          sub={here ? `${slotLabel(n, addressing)} · Playing` : slotLabel(n, addressing)}
          tone="signal"
          on={here}
          haptic={thud}
          /*
           * Not awaited, deliberately. The rig shows the new slot on the
           * press and confirms it behind this screen; waiting here is
           * what put two seconds between the tap and anything happening.
           */
          onPress={() => {
            /* Beside Play (components/Sides, `stay`) the list stays open after a pick, so you can keep browsing while the rig plays it; on its own it goes back to Play, as it always has. */
            loadPreset(n)
            if (!stay) onBack?.()
          }}
          /* Held, its colour tag — nothing to file one under before a unit has answered (colourPage presetTarget). Or, for an account Add to setlist is open to, the sheet that has both (lib/addToSetlist). */
          onLongPress={addOpen ? () => hold({ n, words, target }) : target ? () => setPainting(target) : undefined}
          accessibilityHint={addOpen ? ADD_WORDS.hint : target ? TAG_HOLD.hint : undefined}
          /* Its colour tag, down the left edge: none for a preset without one.
             Every row is the same flat glass at the bar's corner, tagged or not. */
          bar
          flat
          style={tagEdge(tag)}
        />
        <Star
          on={starred}
          label={`${starred ? 'Unstar' : 'Star'} ${name || `slot ${slotLabel(n, addressing)}`}`}
          onPress={() => toggleFavourite(device, n)}
        />
      </View>
    )
  }

  /* What the list says with no rows, and the line at its end. */
  /* An Axe-Fx III offered 512 that may be a Mark II (lib/slots), never the demo's unit: where the other 512 are is said (upperLine, emptyRows). */
  const upperHere = !simulated && couldBeMarkTwo(caps, device)
  const emptyRows =
    /* Nothing under the update note: there is nothing to wait for (vp4Old). */
    vp4Old ? null : slots ? (
      <>
        <Note>
          {knownCount() >= slots || noNames
            ? 'Nothing matches that.'
            : 'Nothing matches that among the names known so far. Tap Refresh to get the rest from the computer.'}
        </Note>
        {/* A search on an Axe-Fx III offered 512 finds nothing past 511: where the rest are is said here too, the moment it is looked for (an independent read, 12 December 2026). */}
        {upperHere ? <Text style={{ color: color.silkFaint, fontSize: font.small, textAlign: 'center', paddingTop: space.sm }}>{MARK_TWO_LIST_LINE}</Text> : null}
      </>
    ) : (
      <View style={{ alignItems: 'center', paddingVertical: space.xl }}>
        <ActivityIndicator color={color.silkDim} />
      </View>
    )
  /* How a preset gets its colour, at the end of the list where it costs no row its width. */
  const lastLine =
    shown.length && (addOpen || presetTarget(shown[0])) ? (
      <Text style={{ color: color.silkFaint, fontSize: font.small, textAlign: 'center', paddingTop: space.sm }}>
        {addOpen ? ADD_WORDS.hold : TAG_HOLD.phone}
      </Text>
    ) : null
  /*
   * AND, ON AN AXE-FX III OFFERED 512, WHERE THE OTHER 512 ARE (lib/slots):
   * "the app only displays presets from 0 to 511" (a customer on a Mark II,
   * 12 December 2026). A Mark II and the original look the same to the app,
   * so the list ends at 511 until the player says which it is, and this is
   * the line under its last row. Never for the demo's unit, nor once the
   * 1,024 are offered.
   */
  const upperLine =
    shown.length && upperHere ? (
      <Text style={{ color: color.silkFaint, fontSize: font.small, textAlign: 'center', paddingTop: space.sm }}>{MARK_TWO_LIST_LINE}</Text>
    ) : null
  const listFoot =
    lastLine || upperLine ? (
      <>
        {lastLine}
        {upperLine}
      </>
    ) : null

  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: space.lg,
          gap: space.md
        }}
      >
        {/* Done by the screen's edge with this side on the left of Split View (lib/doneSide). */}
        {doneLeft ? <Press label="Done" height={40} onPress={onBack} /> : null}
        <Text accessibilityRole="header" style={{ color: color.silk, fontSize: font.title, fontWeight: '700' }}>
          Presets
        </Text>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {/* Not on a VP4: there are no names to read (VP4_NO_NAMES below), and a Refresh that reads nothing looks broken. */}
          {noNames ? null : <Press label={refreshing ? 'Reading…' : 'Refresh'} height={40} onPress={refreshNow} />}
          {doneLeft ? null : <Press label="Done" height={40} onPress={onBack} />}
        </View>
      </View>

      {/*
        How full the list is, so "still loading" and "that slot has no name"
        stop looking the same. Most of it arrives from the computer at once;
        this is the line that shows it did.
      */}
      {/*
        Except on a VP4, whose names no computer app can read: "the rest fill
        in as you scroll" was a promise nothing keeps. Said as it is instead,
        in the browser's words too (lib/vp4-safety VP4_NO_NAMES).
      */}
      {noNames ? (
        <View style={{ paddingHorizontal: space.lg, paddingBottom: space.xs }}>
          <Text style={{ color: color.silkDim, fontSize: font.small }}>{vp4Old ? VP4_UPDATE_COMPUTER : VP4_NO_NAMES}</Text>
        </View>
      ) : slots ? (
        <View style={{ paddingHorizontal: space.lg, paddingBottom: space.xs }}>
          <Text style={{ color: color.silkFaint, fontSize: font.micro }}>
            {knownCount() >= slots
              ? `All ${slots} names known`
              : `${knownCount()} of ${slots} names known · the rest fill in as you scroll`}
          </Text>
        </View>
      ) : null}

      {vp4Old ? null : (
        <View style={{ paddingHorizontal: space.lg, paddingBottom: space.sm }}>
          <TextInput
            value={query}
            onChangeText={(t) => {
              if (t && !query) countUse('preset-search')
              setQuery(t)
            }}
            placeholder="Find by name or number"
            placeholderTextColor={color.silkFaint}
            autoCorrect={false}
            autoCapitalize="none"
            /* A frosted glass field (lib/glass): rounded like a card, rimmed, no shadow. */
            style={{
              minHeight: TAP,
              paddingHorizontal: space.md,
              borderWidth: 1,
              ...glassField(),
              color: color.silk,
              fontSize: font.body
            }}
          />
        </View>
      )}

      {jumps.length && !hunting ? <JumpRow jumps={jumps} onJump={jumpTo} edge={space.lg} lit={{ boxShadow: color.glassTop }} style={{ marginBottom: space.sm }} /> : null}

      {/* A VP4 cannot say which preset it is on, so nothing here can warn
          at the one it is on: tapping that one loads it again. Said once,
          above the list, rather than on a row it may not be (lib/vp4-safety). */}
      {vp4Here() && !vp4Old ? (
        <View style={{ paddingHorizontal: space.lg, paddingBottom: space.sm }}>
          <Note tone="hint">{VP4_RELOAD}</Note>
        </View>
      ) : null}

      {readFailed() ? (
        <View style={{ paddingHorizontal: space.lg, paddingBottom: space.sm }}>
          <Note tone="warn">
            The unit stopped answering while we were reading names. The slots already listed are
            still right, and the rest show their numbers.
          </Note>
        </View>
      ) : null}

      {/*
        Searching only matches names that have arrived. Said out loud rather
        than left to be discovered, because a search that silently misses the
        preset you are looking for is worse than one that admits it is still
        filling in.
      */}
      {hunting && !noNames ? (
        <View style={{ paddingHorizontal: space.lg, paddingBottom: space.sm }}>
          <Text style={{ color: color.silkDim, fontSize: font.micro }}>
            {knownCount() >= slots
              ? `Searching all ${slots} names.`
              : `Searching the ${namedSlots().length} names known so far. Tap Refresh to get the rest from the computer.`}
          </Text>
        </View>
      ) : null}

      <FlatList
        ref={list}
        data={shown}
        keyExtractor={(n) => String(n)}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: space.xxl }}
        initialNumToRender={20}
        windowSize={5}
        onViewableItemsChanged={seen}
        viewabilityConfig={viewability}
        /* Fixed rows, so the list can be told to go to one without having drawn
           the ones before it. See ROW. */
        getItemLayout={(_, i) => ({ length: STRIDE, offset: STRIDE * i, index: i })}
        initialScrollIndex={
          !hunting && slots && Number.isInteger(preset?.number)
            ? Math.min(preset.number, slots - 1)
            : undefined
        }
        onScrollToIndexFailed={() => {
          /* Only reachable while the list is still measuring. The centring
             effect has already run by then; the list simply stays where it is,
             which is the top — the behaviour this replaced. */
        }}
        renderItem={({ item: n }) => rowOf(n)}
        ListEmptyComponent={emptyRows}
        ListFooterComponent={listFoot}
      />

      {/* The colour sheet every colour is chosen on, here for a preset's tag. */}
      <ColourSheet target={painting} onClose={() => setPainting(null)} />

      {/* A held preset's sheet (lib/addToSetlist): his setlists, Starred and a new one, then the colour the hold used to open. Only in the tree of an account it is open to. */}
      {addOpen ? (
        <Sheet open={adding && held !== null} onClose={() => setAdding(false)} title={held?.words || ''}>
          <View style={{ gap: space.sm }}>
            <Text accessibilityRole="header" style={{ color: color.silkDim, fontSize: font.small, fontWeight: '700' }}>
              {ADD_WORDS.section}
            </Text>
            {choices.map((c) => (
              <Press
                key={c.id}
                label={c.name}
                sub={c.sub}
                disabled={c.has}
                onPress={() => addHere(c)}
                accessibilityLabel={c.has ? `${c.name}. ${c.sub}` : `Add to ${c.name}. ${c.sub}`}
              />
            ))}
            <Press label={ADD_WORDS.fresh} sub={ADD_WORDS.freshSub} onPress={addToNew} />
            {held?.target ? <Press label={ADD_WORDS.colour} onPress={toColour} /> : null}
          </View>
        </Sheet>
      ) : null}
      {/* "Added to Friday gig", floated over the top of this list for a few seconds (components/Toast), so no row moves under a thumb. */}
      {addOpen ? (
        <Toast open={addedNews}>
          {addedNews ? (
            <Note tone={added.tone} onDismiss={() => setAdded(null)}>
              {added.said}
            </Note>
          ) : null}
        </Toast>
      ) : null}
    </View>
  )
}

/**
 * The star at the end of a row.
 *
 * Its own target rather than a corner of the preset button, because the two do
 * opposite things: one loads a preset and one does not, and a mis-hit while
 * building a setlist between songs would change what the unit is playing.
 */
function Star({ on, label, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={label}
      onPress={() => {
        tick()
        onPress()
      }}
      style={({ pressed }) => ({
        width: TAP,
        minHeight: TAP,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.md,
        borderWidth: 1,
        /* Frosted glass with the light along its top, and no drop: it is a row in a long list. */
        borderColor: on ? color.signal : color.glassRim,
        backgroundColor: color.glassFill,
        boxShadow: color.glassTop,
        opacity: pressed ? 0.7 : 1
      })}
    >
      <Text style={{ color: on ? color.signal : color.silkFaint, fontSize: font.title, fontFamily: face }}>
        {on ? '★' : '☆'}
      </Text>
    </Pressable>
  )
}

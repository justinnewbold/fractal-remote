import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import * as w from '../mobile/src/lib/tunerWhere.js'

/*
 * WHERE THE TUNER SHOWS (28 December 2026): in the app and on the unit, or on
 * the unit alone, with nothing over Play and nothing on the watch. The rule
 * is mobile/src/lib/tunerWhere.js, run whole; the screens by their words; and
 * Play's and Stage view's Tuner buttons as they are, under a finger.
 */
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const flat = (path) => read(path).replace(/\s+/g, ' ')
/** One thing a screen makes, cut out of its file: from `from` to the line that ends it. */
const cut = (path, from, until = '\n  ) : null\n') => {
  const s = read(path)
  const at = s.indexOf(from)
  const end = s.indexOf(until, at)
  assert.ok(at > 0 && end > at, `${path} no longer makes ${from}`)
  return s.slice(at, end + until.length)
}

/**
 * A TUNER BUTTON, AND A FINGER ON IT. The button is the screen's own (Play's or
 * Stage view's, cut out of its file) drawn by the app's own Press, its hold is
 * the real lib/tunerWhereHere, over a rig and a storage kept here; and the
 * finger follows React Native's rule (Libraries/Pressability): a hold is heard
 * while the finger is down, and as it lifts the button is pressed unless it
 * STILL has a hold and this finger made one.
 */
async function bench({ where = 'play', only = true, on = false, slug = 'vp4am4', unitTuner = null, answered = false, demo = false, keeps = null } = {}) {
  const { transformSync } = await import('esbuild')
  const jsx = (code) => transformSync(code, { loader: 'jsx', format: 'cjs', jsx: 'transform' }).code
  const rig = { tunerOn: on, deviceSlug: slug, unitTuner, tunerAnswered: answered }
  const kept = new Map(only ? [['fractal.tuner.unitOnly', '1']] : [])
  const storage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)) }
  const sent = []
  const said = []
  const timers = []
  let cells = []
  let i = 0
  const React = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
    useState: (first) => {
      const at = i++
      if (!(at in cells)) cells[at] = typeof first === 'function' ? first() : first
      return [cells[at], (v) => (cells[at] = typeof v === 'function' ? v(cells[at]) : v)]
    },
    useRef: (v) => {
      const at = i++
      return (cells[at] ||= { current: v })
    },
    useEffect: () => {},
    useSyncExternalStore: (_, get) => get()
  }
  const writeTuner = (next) => {
    sent.push(next)
    Object.assign(rig, { tunerOn: next, unitTuner: null, tunerAnswered: false })
  }
  const load = (path, mods) => {
    const mod = { exports: {} }
    new Function('require', 'module', 'exports', 'React', 'setTimeout', jsx(read(path)))(
      (name) => {
        assert.ok(name in mods, `${path} imports ${name}: the bench needs telling`)
        return mods[name]
      },
      mod,
      mod.exports,
      React,
      (f) => timers.push(f)
    )
    return mod.exports
  }
  const any = new Proxy({}, { get: (_, k) => (k === '__esModule' ? false : 10) })
  const here = load('mobile/src/lib/tunerWhereHere.js', {
    react: React,
    'react-native': { AppState: {} },
    './debugLog': { logDebug: (...m) => said.push(m.join(': ')) },
    './demo': { useDemo: () => demo },
    './rig': { getState: () => rig, useRig: (f) => f(rig), writeTuner },
    './store': { sync: storage, watch: () => () => {} },
    './tunerWhere': w
  })
  const Press = load('mobile/src/components/Press.js', {
    react: React,
    'react-native': { Image: 'Image', PixelRatio: { getFontScale: () => 1 }, Pressable: 'Pressable', Text: 'Text', View: 'View' },
    '../lib/theme': { color: any, font: { micro: 11, small: 13, body: 15, lead: 18 }, radius: any, space: { xs: 4, sm: 8, md: 12, lg: 16 }, TAP: 56 },
    '../lib/glass': { capsule: () => 28, classic: () => false },
    '../lib/line-fit': await import('../mobile/src/lib/line-fit.js'),
    '../lib/feedback': { tick: () => {} },
    '../lib/tapped': { fire: (what, run) => (said.push(what), run?.()), said: (...p) => p.filter(Boolean).join(' ') }
  }).default
  const made =
    where === 'play'
      ? cut('mobile/src/screens/Stage.js', "  const tuner = caps?.tuner !== false ? (").replace('const tuner =', 'return')
      : cut('mobile/src/components/StageView.js', '  const tunerButton = tunerOffered ? (').replace('const tunerButton =', 'return')
  const names = { React, Press, TUNER_HOLD_SAYS: w.TUNER_HOLD_SAYS, TUNER_HOLD_HINT: w.TUNER_HOLD_HINT, caps: {}, tunerIcon: 1, foot: 56, dimmed: null, STAGE_TOP: 56, faded: null, tunerOffered: true, writeTuner }
  const make = (given) => {
    const all = { ...names, ...given }
    return new Function(...Object.keys(all), jsx(`function button() {${made}}`) + '\nreturn button()')(...Object.values(all))
  }
  let button = null
  let drawn = null
  const draw = () => {
    i = 0
    /* `keeps`: a hold that stays on the button whatever it did, as every other one in the app does. */
    const hold = keeps || here.useTunerHold()
    button = make({ tunerOn: rig.tunerOn, tunerHold: hold, onTunerHold: hold, onTuner: () => writeTuner(!rig.tunerOn) }).props
    drawn = Press(button).props
    return button
  }
  draw()
  return {
    here,
    sent,
    said,
    draw,
    button: () => button,
    at: () => w.tunerWhere({ on: rig.tunerOn, only: w.loadTunerOnly(storage), slug, unitTuner: rig.unitTuner, answered: rig.tunerAnswered, demo }),
    only: () => w.loadTunerOnly(storage),
    later: () => timers.splice(0).forEach((f) => f()),
    /* A press with no finger in it: a screen reader's. */
    press: () => drawn.onPress(),
    /* What is drawn in the button, and the phone saying how wide each thing came out. */
    find(is, n = drawn.children, out = []) {
      if (Array.isArray(n)) n.forEach((c) => this.find(is, c, out))
      else if (n?.props) {
        if (is(n)) out.push(n)
        this.find(is, n.props.children, out)
      }
      return out
    },
    wide(px, words) {
      drawn.onLayout({ nativeEvent: { layout: { width: px, height: 56 } } })
      for (const t of this.find((n) => n.type === 'Text' && n.props.onLayout)) t.props.onLayout({ nativeEvent: { layout: { width: words[t.props.children[0]], height: 18 } } })
      draw()
    },
    finger() {
      let long = false
      return {
        hold() {
          long = true
          drawn.onLongPress?.()
          draw()
        },
        lift() {
          drawn.onPressOut()
          if (!(drawn.onLongPress != null && long)) drawn.onPress()
          draw()
        }
      }
    }
  }
}

export function run(test) {
  const AM4 = ['am4', 'vp4am4']
  const GEN3 = ['fm3', 'fm9', 'axefxiii']

  test('tuner: shown on the unit alone only where the unit’s own tuner is known to be up, and never nowhere', () => {
    const at = (o) => w.tunerWhere({ on: true, only: true, ...o })
    for (const slug of [...AM4, ...GEN3, 'axefxii', 'vp4', '']) {
      assert.equal(w.tunerWhere({ on: false, only: true, slug, unitTuner: 'opened', answered: true }), 'off')
      assert.equal(w.tunerWhere({ on: true, only: false, slug, unitTuner: 'opened', answered: true }), 'both', slug)
      assert.equal(at({ slug, unitTuner: 'opened', answered: true, demo: true }), 'both', 'the demo has no unit to look at')
    }
    for (const slug of GEN3) assert.equal(at({ slug }), 'unit', slug)
    for (const slug of AM4) {
      assert.equal(at({ slug }), 'wait', 'the tuner flashes up here before the AM4 has said whether its own opened')
      assert.equal(at({ slug, answered: true, unitTuner: 'opened' }), 'unit')
      /* Did not open, would not say, or an older computer app that says nothing: here, with the way to set it up. */
      for (const unitTuner of ['none', 'unknown', 'asking', 'failed', 'old', 'given', null]) assert.equal(at({ slug, answered: true, unitTuner }), 'both', String(unitTuner))
    }
    /* A unit whose own the app cannot open: always here. */
    for (const slug of ['axefxii', 'vp4', 'standard', '', undefined]) assert.equal(at({ slug, answered: true, unitTuner: 'opened' }), 'both', String(slug))
  })

  test('tuner: the choice is kept on the device, and starts on both', () => {
    const kept = new Map()
    const storage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)) }
    assert.equal(w.loadTunerOnly(storage), false)
    w.saveTunerOnly(true, storage)
    assert.deepEqual([...kept], [['fractal.tuner.unitOnly', '1']])
    assert.equal(w.loadTunerOnly(storage), true)
    w.saveTunerOnly(false, storage)
    assert.equal(w.loadTunerOnly(storage), false)
    assert.equal(w.loadTunerOnly(null), false)
    const broken = { getItem: () => { throw new Error('no') }, setItem: () => { throw new Error('no') } }
    assert.equal(w.loadTunerOnly(broken), false)
    w.saveTunerOnly(true, broken)
  })

  test('tuner: back in the app after the AM4 has let go of its own, the button does not go on saying it is on', () => {
    const now = 1_000_000
    const gone = (o) => w.unitLetGo({ where: 'unit', slug: 'am4', leftAt: now - 20_000, openedAt: now - 60_000, now, ...o })
    assert.equal(gone(), true)
    assert.equal(gone({ slug: 'vp4am4' }), true)
    assert.equal(gone({ leftAt: now - 14_000 }), false, 'a glance at another app turns the tuner off')
    assert.equal(gone({ openedAt: now - 5_000 }), false, 'one opened from the watch while the app was away is turned off')
    assert.equal(gone({ openedAt: null }), true)
    /* The other units keep theirs up until they are told; one drawn here is closed by hand; never without having been away. */
    for (const slug of GEN3) assert.equal(gone({ slug }), false, slug)
    for (const where of ['both', 'off', 'wait']) assert.equal(gone({ where }), false, where)
    assert.equal(gone({ leftAt: null }), false)
    assert.equal(w.unitLetGo(), false)
  })

  test('tuner: the words name the unit in hand, and never a unit that is not there', () => {
    assert.deepEqual(w.tunerWhereWords('AM4'), { both: 'App and AM4', only: 'AM4 only' })
    assert.deepEqual(w.tunerWhereWords('Axe-Fx III'), { both: 'Both', only: 'Axe-Fx III only' })
    assert.deepEqual(w.tunerWhereWords(''), { both: 'App and unit', only: 'Unit only' })
    assert.equal(w.tunerOnUnitSays('VP4'), 'The VP4’s tuner is on.')
    assert.equal(w.tunerHereInstead(''), 'The unit’s own tuner didn’t open, so the tuner is showing here.')
    for (const says of [w.tunerWhereBack(''), w.TUNER_HOLD_SAYS, w.TUNER_HOLD_HINT, w.TUNER_WHERE_BOTH_SAYS, w.TUNER_WHERE_ONLY_SAYS, w.APPEARANCE_HINT]) assert.doesNotMatch(says, /phone|AM4|VP4/i)
    assert.equal(w.tunerWhereBack('VP4'), 'If you pick VP4 only, hold the Tuner button to bring it back here.')
    assert.ok(w.tunerWhereBack('').includes(w.tunerWhereWords('').only), 'the words name a button that is not the one under them')
  })

  test('tuner: on the unit alone, nothing of it is drawn here or sent to the watch, the button stays lit, and every other screen has a way to stop it', () => {
    const stage = flat('mobile/src/screens/Stage.js')
    const app = flat('mobile/App.js')
    for (const file of [stage, app]) assert.match(file, /const tunerAt = useTunerWhere\(\) const tunerHere = tunerAt === 'both'/)
    /* Play's pop-up, Stage view's strip and Laptop mode's: only where it is here. The buttons: wherever it is on. */
    assert.match(stage, /<Tuner on=\{tunerHere && /)
    assert.match(stage, /<LaptopView [^]*? tunerOn=\{tunerHere\}/)
    const view = flat('mobile/src/components/StageView.js')
    assert.equal((view.match(/\{tunerHere \? <TunerStrip /g) || []).length, 2)
    assert.doesNotMatch(view, /tunerOn \? <TunerStrip/)
    assert.match(view, /const tunerButton = tunerOffered \? \( <Press label=\{tunerOn \? 'Stop tuner' : 'Tuner'\}/)
    assert.equal((view.match(/\{tunerButton\}/g) || []).length, 2)
    /* The watch: no needle, and told where it is. */
    assert.match(stage, /tuning: tunerHere \? tuning : null, tunerOnUnit: tunerAt === 'unit',/)
    /* Off Play: the strip, never over Play's own lit button. */
    assert.match(app, /\{tunerAt === 'unit' && !playOnScreen && !stageViewUp && !playBeside \? <TunerOnUnit \/> : null\}/)
    assert.match(flat('mobile/src/components/TunerOnUnit.js'), /<Press label="Stop tuner" height=\{44\} tone="live" on onPress=\{\(\) => writeTuner\(false\)\} \/>/)
    assert.match(app, /useTunerLetsGo\(tunerAt\)/)
    /* The answer the rule waits for: down as the tuner is pressed, up with the open's own. */
    const rig = flat('mobile/src/lib/rig.js')
    assert.match(rig, /unitTuner: null, tunerAnswered: false, error: null/)
    assert.match(rig, /if \(on && press === tunerPress && state\.tunerOn\) \{ set\(\{ unitTuner: unitTunerOf\(res\), tunerAnswered: true \}\)/)
    assert.equal((rig.match(/tunerAnswered: true/g) || []).length, 1)
  })

  test('tuner: the choice is on the tuner itself and in Settings → Appearance, and is one thing kept in one place', () => {
    const pane = flat('mobile/src/components/Tuner.js')
    /* Not over the words that set the AM4's own up, nor in the demo, nor for a unit whose own cannot open. */
    assert.match(pane, /const chooses = choose && !useDemo\(\) && unitTunes\(useRig\(ofSlug\)\) && !own/)
    assert.match(pane, /const instead = useRig\(ofAnswered\) && only && chooses/)
    assert.match(pane, /\{chooses \? <TunerWhere middle says=\{instead \? tunerHereInstead\(unitName\) : tunerWhereBack\(unitName\)\} \/> : null\}/)
    const settings = flat('mobile/src/screens/Settings.js')
    /* And its row names the tuner while it is shut: it did not, and the choice was not found. */
    const at = settings.indexOf('<Group title="Appearance" hint={APPEARANCE_HINT}>')
    assert.ok(at > 0)
    assert.match(w.APPEARANCE_HINT, /tuner/)
    const group = settings.slice(at)
    assert.match(group.slice(0, group.indexOf('</Group>')), /\{unitTunes\(rigSlug\) \|\| !deviceName \? \( <View [^>]*> <TunerWhere row says=\{tunerOnly \? TUNER_WHERE_ONLY_SAYS : TUNER_WHERE_BOTH_SAYS\} \/> <\/View> \) : null\}/)
    const choice = flat('mobile/src/components/TunerWhere.js')
    assert.match(choice, /on=\{!only\} height=\{44\} onPress=\{\(\) => setTunerOnly\(false\)\}/)
    assert.match(choice, /on=\{only\} height=\{44\} onPress=\{\(\) => setTunerOnly\(true\)\}/)
    assert.match(choice, /<Text style=\{row \? \{ color: color\.silk, fontSize: font\.lead, fontWeight: '600' \} : line\}>\{TUNER_WHERE\}<\/Text>/)
  })

  test('tuner: the Tuner button has a hold only where the tuner is not here because the unit alone was chosen', () => {
    const shows = (o) => w.tunerHoldShows({ at: 'off', only: true, slug: 'fm3', ...o })
    for (const slug of [...AM4, ...GEN3]) for (const at of ['off', 'unit', 'wait']) assert.equal(shows({ slug, at }), true, `${slug} ${at}`)
    assert.equal(shows({ at: 'both' }), false, 'it is here already')
    assert.equal(shows({ only: false }), false, 'a slow press on everybody else’s button is a hold')
    assert.equal(shows({ demo: true }), false)
    for (const slug of ['axefxii', 'vp4', '', undefined]) assert.equal(shows({ slug }), false, String(slug))
    assert.equal(w.tunerHoldShows(), false)
  })

  for (const where of ['play', 'stage view']) {
    test(`tuner, held, on ${where}: it comes back here and stays when the finger lifts, and the choice with it`, async () => {
      /* "How do I get the tuner to show back on the screen?" (1 January 2027): lit, and on the VP4 alone. */
      const b = await bench({ where, on: true, unitTuner: 'opened', answered: true })
      assert.equal(b.at(), 'unit')
      assert.equal(b.button().label, 'Stop tuner')
      assert.equal(b.button().under, 'Hold to show here')
      assert.equal(b.button().accessibilityHint, 'Hold to show the tuner here')
      const f = b.finger()
      f.hold()
      assert.equal(b.at(), 'both', 'a hold did not bring it here')
      assert.equal(b.only(), false)
      assert.deepEqual(b.sent, [], 'a tuner that was on was switched')
      /* Nothing left to hold for: the button is as it always was, and this finger’s lift is not a press on it. */
      assert.equal(b.button().onLongPress, undefined)
      assert.equal(b.button().under, undefined)
      f.lift()
      assert.deepEqual(b.sent, [], 'lifting the finger turned the tuner straight off again')
      b.later()
      assert.deepEqual(b.said, ['hold Stop tuner', 'tuner: the tuner is to show here and on the unit'])
      /* And the next tap stops it. */
      b.finger().lift()
      assert.deepEqual(b.sent, [false])
    })

    test(`tuner, held, on ${where}: from off it is opened here, once`, async () => {
      const b = await bench({ where })
      assert.equal(b.button().label, 'Tuner')
      /* Play says so from the start; in Stage view the line would take the tempo’s room, so it comes with the tuner. */
      assert.equal(b.button().under, where === 'play' ? 'Hold to show here' : undefined)
      assert.equal(b.button().accessibilityHint, 'Hold to show the tuner here')
      const f = b.finger()
      f.hold()
      f.lift()
      b.later()
      assert.deepEqual(b.sent, [true])
      assert.equal(b.at(), 'both')
      assert.equal(b.only(), false)
    })
  }

  test('tuner: a tap is a tap whatever was chosen, and with the tuner shown here a slow press is one too', async () => {
    const b = await bench({})
    b.finger().lift()
    assert.deepEqual(b.sent, [true])
    assert.equal(b.only(), true, 'a tap changed the choice')
    assert.equal(b.at(), 'wait')
    for (const o of [{ only: false }, { demo: true }, { slug: 'axefxii' }]) {
      const c = await bench(o)
      assert.equal(c.button().under, undefined)
      assert.equal(c.button().accessibilityHint, undefined)
      const f = c.finger()
      f.hold()
      assert.deepEqual(c.sent, [])
      f.lift()
      assert.deepEqual(c.sent, [true], 'a slow press did nothing')
      assert.equal(c.said[0], 'press Tuner')
    }
  })

  test('the app’s button: a hold is never a press as well, and never costs the next press, a finger’s or a screen reader’s', async () => {
    let held = 0
    const b = await bench({ keeps: () => held++ })
    const f = b.finger()
    f.hold()
    f.lift()
    assert.deepEqual([held, b.sent], [1, []])
    /* With no finger down there is nothing but the last lift to have let go of the last hold. */
    b.later()
    b.press()
    assert.deepEqual(b.sent, [true], 'the press after a hold is thrown away')
    b.draw()
    b.finger().lift()
    assert.deepEqual(b.sent, [true, false])
  })

  test('tuner: picked for the other half of the screen, it shows there, and is never left on the unit alone', async () => {
    const app = flat('mobile/App.js')
    assert.match(app, /const openTool = \(tool\) => \(tool === 'tuner' \? showTunerHere\(\) : setScreen\(tool\)\)/)
    const b = await bench({})
    b.here.showTunerHere()
    assert.deepEqual([b.sent, b.only()], [[true], false])
    /* With the choice on both already, nothing is written down for it, and a tuner that is on is left as it is. */
    const c = await bench({ only: false, on: true })
    c.here.showTunerHere()
    assert.deepEqual([c.sent, c.said], [[], []])
  })

  test('tuner: the line under Play’s button is drawn smaller on a small phone rather than cut, and the word over it as it always was', async () => {
    const b = await bench({ where: 'play' })
    /* A third of a 320-point phone, and the two texts’ widths at their usual sizes (the word’s at a large text size, where all of `fit` would take its picture and then shrink it). */
    b.wide(90, { Tuner: 70, [w.TUNER_HOLD_SAYS]: 94 })
    const line = b.find((n) => n.type === 'Text' && n.props.style.lineHeight === 14)
    assert.deepEqual(line.map((n) => [n.props.children[0], n.props.style.fontSize, n.props.style.opacity]), [[w.TUNER_HOLD_SAYS, 9, 1]])
    /* The word keeps its size, its picture and its row: with the whole of `fit` it would have lost one of them here. */
    const word = b.find((n) => n.type === 'Text' && 'adjustsFontSizeToFit' in n.props)
    assert.deepEqual(word.map((n) => [n.props.children[0], n.props.style.fontSize, n.props.adjustsFontSizeToFit]), [['Tuner', 15, undefined]])
    assert.equal(b.find((n) => typeof n.type === 'function').length, 1, 'the picture beside Tuner has gone')
    assert.equal(b.find((n) => n.props.style?.flexDirection === 'row')[0].props.style.minHeight, undefined)
  })

  test('tuner: Play’s button always measures itself, so the line fits a small phone, and its hold goes wherever the buttons are drawn', () => {
    const stage = flat('mobile/src/screens/Stage.js')
    /* A button learns its width as it is first drawn, before the unit is known: `fit` only with the line would be too late. */
    assert.match(stage, /icon=\{tunerOn \? undefined : tunerIcon\} \{?[^]{0,260}? fit="line" tone="live" on=\{tunerOn\}/)
    assert.match(stage, /\{\.\.\.\(tunerHold \? \{ onLongPress: tunerHold, under: TUNER_HOLD_SAYS, accessibilityHint: TUNER_HOLD_HINT \} : null\)\}/)
    assert.match(stage, /const tunerHold = useTunerHold\(\)/)
    assert.match(stage, /const footing = \{[^}]* tunerOn, tunerHold,/)
    assert.match(stage, /onTuner=\{\(\) => writeTuner\(!tunerOn\)\} onTunerHold=\{tunerHold\}/)
    assert.ok(w.TUNER_HOLD_SAYS.length <= 17, 'the line no longer fits a third of a small phone')
  })
}

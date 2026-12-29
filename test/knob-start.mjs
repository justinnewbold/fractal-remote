/**
 * WHERE A KNOB STARTED (mobile/src/lib/knobStart.js, lib/knobStartHere.js,
 * components/Knob.js, screens/Edit.js). "It would be great if the original
 * value is marked so you can always return to it" (a customer, 29 December
 * 2026). The rule is run as it is; the panel's side and the knob are run with
 * a small stand-in for React, a rig and a thumb.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const flat = (s) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\s+/g, ' ')
const src = fileURLToPath(new URL('../mobile/src/', import.meta.url))

/** Enough of React to draw one component again and again: state by the order it is asked for, effects run after. */
function hooks() {
  const kept = []
  let at = 0
  let due = []
  const slot = (make) => {
    const i = at++
    if (!(i in kept)) kept[i] = make()
    return kept[i]
  }
  const same = (a, b) => a && b && a.length === b.length && a.every((x, i) => Object.is(x, b[i]))
  return {
    React: {
      useRef: (v) => slot(() => ({ current: v })),
      useState: (v) => {
        const s = slot(() => ({ v }))
        return [s.v, (n) => (s.v = typeof n === 'function' ? n(s.v) : n)]
      },
      useEffect: (f, deps) => {
        const s = slot(() => ({ deps: null, stop: null }))
        if (same(s.deps, deps)) return
        due.push(() => {
          s.stop?.()
          s.stop = f() || null
        })
        s.deps = deps
      },
      useSyncExternalStore: (_, get) => get(),
      memo: (f) => f,
      createElement: (type, props, ...kids) => ({ type, props: props || {}, kids })
    },
    draw: (f) => {
      at = 0
      due = []
      const out = f()
      for (const d of due) d()
      return out
    },
    gone: () => kept.forEach((s) => s?.stop?.())
  }
}

async function bundled(entry, stubs) {
  const { build } = await import('esbuild')
  const out = await build({
    entryPoints: [src + entry],
    bundle: true,
    write: false,
    format: 'cjs',
    loader: { '.js': 'jsx' },
    jsx: 'transform',
    jsxFactory: 'React.createElement',
    logLevel: 'silent',
    plugins: [
      {
        name: 'stubs',
        setup(b) {
          b.onResolve({ filter: /.*/ }, (a) => (a.path in stubs ? { path: a.path, namespace: 'stub' } : undefined))
          b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: `module.exports = STUBS[${JSON.stringify(a.path)}]`, loader: 'js' }))
        }
      }
    ]
  })
  const module = { exports: {} }
  new Function('module', 'exports', 'STUBS', 'React', out.outputFiles[0].text)(module, module.exports, stubs, stubs.react)
  return module.exports
}

const GAIN = { id: 11, name: 'Gain', min: 0, max: 10, value: 3.88 }
const BASS = { id: 12, name: 'Bass', min: 0, max: 10, value: 1.09 }

export function run(test) {
  test('where a knob started: the first read’s value stands, a read with no ranges is nobody’s start, and it is kept by block, channel and model until the preset changes', async () => {
    const k = await import('../mobile/src/lib/knobStart.js')
    const first = k.withStarts(null, [GAIN, BASS, { id: 13, name: 'Odd', value: 0 }, { id: 14, min: 0, max: 1, value: null }])
    assert.deepEqual([...first], [[11, 3.88], [12, 1.09]])
    /* Turned since: the start is still the start, and the very same map, so nothing is drawn for it. */
    assert.equal(k.withStarts(first, [{ ...GAIN, value: 7 }, BASS]), first)
    assert.deepEqual([...k.withStarts(first, [{ ...GAIN, value: 7 }, { id: 15, min: 0, max: 1, value: 0.5 }])].at(-1), [15, 0.5], 'a setting seen later has no start')
    assert.equal(first.size, 2, 'the map handed in was written over')

    const s = k.createStarts()
    assert.equal(s.known('p1', '58|A|3'), null)
    s.keep('p1', '58|A|3', first)
    s.keep('p1', '58|A|3', new Map([[11, 9], [16, 2]]))
    assert.deepEqual([...s.known('p1', '58|A|3')].sort((a, b) => a[0] - b[0]), [[11, 3.88], [12, 1.09], [16, 2]], 'a later read moved a start')
    assert.equal(s.known('p1', '58|B|3'), null, 'another channel has this one’s starts')
    assert.equal(s.known('p2', '58|A|3'), null)
    assert.equal(s.known('p1', '58|A|3'), null, 'another preset did not start it afresh')
  })

  test('where a knob started: a dot only for a value that has left it, never for the unit’s own rounding, a log setting by its travel', async () => {
    const { hasMoved, isTap } = await import('../mobile/src/lib/knobStart.js')
    assert.equal(hasMoved(GAIN, 3.88, 3.88), false)
    assert.equal(hasMoved(GAIN, 3.8803, 3.88), false, 'a read back a hair off is a move')
    assert.equal(hasMoved(GAIN, 3.9, 3.88), true)
    assert.equal(hasMoved({ min: -80, max: 20 }, 0.1, 0), true, 'a tenth of a dB is no move')
    const cut = { min: 20, max: 20000, log: true }
    assert.equal(hasMoved(cut, 11664, 11663), false)
    assert.equal(hasMoved(cut, 12000, 11663), true)
    assert.equal(hasMoved(cut, 21, 20), true, 'a hertz at the bottom of a log travel is no move')
    for (const [v, s, p] of [[1, undefined, GAIN], [undefined, 1, GAIN], [NaN, 1, GAIN], [1, 2, {}], [1, 2, { min: 1, max: 1 }], [1, 2, undefined]]) assert.equal(hasMoved(p, v, s), false)
    assert.equal(isTap({ ms: 120, moved: 2 }), true)
    assert.equal(isTap({ ms: 120, moved: 9 }), false, 'a turn is a tap')
    assert.equal(isTap({ ms: 600, moved: 0 }), false, 'a rest is a tap')
  })

  test('where a knob started: the panel keeps it across a close and an open, for each channel its own, and a load or a save starts it afresh', async () => {
    const h = hooks()
    let rig = { deviceSlug: 'fm9', preset: { number: 397 }, bufferRev: 2 }
    let saved = null
    const real = [globalThis.setTimeout, globalThis.clearTimeout]
    let timers = []
    globalThis.setTimeout = (f, ms) => (timers.push({ f, ms }), timers.length)
    globalThis.clearTimeout = (i) => i && (timers[i - 1] = null)
    const pass = () => {
      const now = timers
      timers = []
      for (const t of now) t?.f()
    }
    try {
      const stubs = { react: h.React, './rig': { useRig: (f) => f(rig) }, './savedToast': { onSaved: (f) => (saved = f) } }
      const { useKnobStarts } = await bundled('lib/knobStartHere.js', stubs)
      let panel = h
      const open = () => {
        const next = hooks()
        Object.assign(stubs.react, next.React)
        panel = next
      }
      const ask = (over) => panel.draw(() => useKnobStarts({ eid: 58, channel: 'A', type: { value: 3 }, params: [GAIN, BASS], loading: false, ...over }))
      open()
      assert.equal(ask({ params: [], loading: true }).of(11), undefined, 'a start before anything was read')
      let s = ask({})
      assert.equal(s.of(11), 3.88)
      s.settle()
      assert.equal(ask({ params: [{ ...GAIN, value: 8 }, BASS] }).of(11), 3.88, 'a turn moved the start')
      panel.gone()
      /* Closed, and opened again on the turned value. */
      open()
      assert.equal(ask({ params: [{ ...GAIN, value: 8 }, BASS] }).of(11), 3.88, 'the start was lost with the panel')
      panel.gone()
      open()
      assert.equal(ask({ channel: 'B', params: [{ ...GAIN, value: 5 }] }).of(11), 5, 'another channel has this one’s start')
      /* Another model is another set of knobs, and the first one's stand for when it is put back. */
      assert.equal(ask({ channel: 'A', type: { value: 9 }, params: [{ ...GAIN, value: 6 }] }).of(11), 6)
      assert.equal(ask({ channel: 'A', params: [{ ...GAIN, value: 8 }] }).of(11), 3.88)
      /* A save: where it is now is where it starts. */
      saved({ text: 'Saved.' })
      assert.equal(ask({ params: [{ ...GAIN, value: 8 }] }).of(11), 8, 'a save did not start it afresh')
      ask({ params: [{ ...GAIN, value: 8 }] }).settle()
      saved(null)
      assert.equal(ask({ params: [{ ...GAIN, value: 9 }] }).of(11), 8, 'the Saved card going away was taken for a save')
      /* The preset loaded again, and another preset. */
      rig = { ...rig, bufferRev: 3 }
      assert.equal(ask({ params: [{ ...GAIN, value: 2 }] }).of(11), 2)
      rig = { ...rig, preset: { number: 398 } }
      assert.equal(ask({ params: [{ ...GAIN, value: 1 }] }).of(11), 1)
      panel.gone()

      /*
       * A scene's change: for a moment the block has the last channel's name
       * over the new one's values. The view of that moment goes before its
       * read is kept, so channel C's start is never channel A's value.
       */
      timers = []
      open()
      ask({ channel: 'C', params: [{ ...GAIN, value: 0.3 }] })
      assert.deepEqual(timers.map((t) => t?.ms), [2500], 'a read is kept at once')
      panel.gone()
      pass()
      open()
      assert.equal(ask({ channel: 'C', params: [{ ...GAIN, value: 7.7 }] }).of(11), 7.7, 'another channel’s value was kept as this one’s start')
      pass()
      panel.gone()
      open()
      assert.equal(ask({ channel: 'C', params: [{ ...GAIN, value: 1 }] }).of(11), 7.7, 'a read that stood was not kept')
    } finally {
      ;[globalThis.setTimeout, globalThis.clearTimeout] = real
    }
  })

  test('where a knob started: two quick taps go back, one does nothing, a tap that slid a point writes nothing, and a turn is a turn', async () => {
    const h = hooks()
    let clock = 1000
    const RealDate = globalThis.Date
    globalThis.Date = class extends RealDate {
      static now() {
        return clock
      }
    }
    try {
      const stubs = {
        react: h.React,
        'react-native': { PanResponder: { create: (panHandlers) => ({ panHandlers }) }, Platform: { select: () => 'mono' }, Text: 'Text', View: 'View' },
        '../lib/theme': { color: { live: 'teal', signal: 'amber', silkDim: 'dim' }, font: {}, mono: {} },
        '../lib/feedback': { tick: () => {} }
      }
      const { default: Knob } = await bundled('components/Knob.js', stubs)
      const done = []
      let props = { param: GAIN, value: 3.88, start: 3.88, onChange: (v) => done.push(['turn', v]), onCommit: (v) => done.push(['write', v]), onTap: () => done.push(['tap']), onBack: () => done.push(['back']) }
      const all = (n, out = []) => (Array.isArray(n) ? n.forEach((x) => all(x, out)) : n && typeof n === 'object' && (out.push(n), all(n.kids, out)), out)
      const draw = (over) => {
        props = { ...props, ...over }
        const parts = all(h.draw(() => Knob(props)))
        return { dial: parts.find((p) => p.props.accessibilityRole === 'adjustable').props, dot: parts.find((p) => /^Start/.test(p.type?.name || '')), name: parts.at(-1) }
      }
      const touch = (dy, ms) => {
        const { dial } = draw()
        dial.onPanResponderGrant()
        if (dy) dial.onPanResponderMove(null, { dy, dx: 0 })
        clock += ms
        draw().dial.onPanResponderRelease()
        const said = done.splice(0).filter(([what]) => what !== 'turn')
        return said.map((x) => x.join(' ')).join(', ')
      }
      assert.equal(draw().dot, undefined, 'a dot on a knob where it started')
      const away = draw({ value: 9 })
      assert.ok(away.dot, 'no dot on a knob that has moved')
      /* At the start's own place along the travel, by the dial's rule: half past seven and 270 degrees round. */
      assert.equal(Math.round(away.dot.props.angle), Math.round(-135 + 0.388 * 270))
      assert.deepEqual(away.dial.accessibilityActions.map((a) => a.name), ['increment', 'decrement', 'back'])
      away.dial.onAccessibilityAction({ nativeEvent: { actionName: 'back' } })
      assert.deepEqual(done.splice(0), [['back']])

      assert.equal(touch(0, 80), 'tap')
      clock += 150
      assert.equal(touch(2, 80), 'tap, back', 'a second tap that slid two points does not go back, or writes the nudge')
      clock += 100
      assert.equal(touch(0, 80), 'tap', 'three taps go back twice')
      clock += 900
      assert.equal(touch(0, 80), 'tap', 'two slow taps go back')
      clock += 900
      /* A turn, quick or slow, is written, and breaks a pair of taps. */
      assert.match(touch(-60, 120), /^write [\d.]+$/)
      clock += 50
      assert.equal(touch(0, 80), 'tap')
      clock += 50
      assert.match(touch(-3, 400), /^write [\d.]+$/, 'a slow nudge of a point or two is not written')
      clock += 900
      assert.equal(touch(0, 80), 'tap')
      assert.match(touch(-40, 60), /^write [\d.]+$/)
      assert.equal(touch(0, 80), 'tap', 'a tap, a turn and a tap go back')
      /* And a knob handed no onTap is the knob it was. */
      draw({ onTap: null })
      assert.match(touch(-2, 60), /^write [\d.]+$/)
    } finally {
      globalThis.Date = RealDate
    }
  })

  test('where a knob started: Edit sends it back as any turn, never during an Undo, keeps the starts before the first write, and says what the dot is under everything it draws', async () => {
    const edit = flat(read('mobile/src/screens/Edit.js'))
    assert.match(edit, /const starts = useKnobStarts\(\{ eid, channel: block\.channel, type, params, loading \}\)/)
    assert.match(edit, /back: \(p\) => \{ const start = starts\.of\(p\.id\) if \(restoring \|\| !hasMoved\(p, valueOf\(p\), start\)\) return setLocal\(\(prev\) => \(\{ \.\.\.prev, \[p\.id\]: start \}\)\) commit\(p, start\) \},/)
    assert.match(edit, /starts\.settle\(\) return writes\.current\.send\(p\.id, \{ p, next \}\)/, 'a knob turned at once loses its start')
    assert.match(edit, /start=\{start\} here=\{here\} onTap=\{\(\) => setTurning\(undefined\)\} onBack=\{\(\) => acts\.current\.back\(p\)\} \/>/)
    const line = edit.indexOf('? <StartLine /> : null}')
    assert.ok(line > edit.indexOf('{sceneRows.map((p) => ('), 'the line about the dot moves the scenes’ knobs when it comes')
    assert.ok(line < edit.indexOf('<BlockSettings settings={pageSettings}'))
    /* Eight scene levels in even rows: eight, or four and four. */
    const { knobCell, knobsAcross, levelsWide } = await import('../mobile/src/lib/tidyEdit.js')
    for (const w of [360, 440, 552, 660, 736, 800, 1000, 1200]) {
      const cols = knobsAcross(w, 12)
      const most = levelsWide(w, 12) || w
      const fit = Math.floor((most + 12) / (knobCell(w, 12) + 12))
      assert.equal(fit, cols >= 8 ? 8 : cols >= 4 ? 4 : 3, `${w}: ${fit} scene levels to a row`)
    }
    assert.equal(levelsWide(0, 12), 0)
  })
}

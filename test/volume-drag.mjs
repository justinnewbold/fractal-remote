/**
 * THE VOLUME POP-UP, RUN: a drag on the slider, from the launch that draws it
 * before the chain is read to the thumb coming off
 * (mobile/src/components/Volume.js).
 *
 * "When I tried to turn the decibels up or down, it gave me an error, which
 * is showing on the play screen right now": No output level to move yet — the
 * chain is still loading. (Justin, 16 November 2026, an Axe-Fx III through a
 * Raspberry Pi, with the pop-up showing 0.0 dB.)
 *
 * The slider's touch handler is made once, on the pop-up's first render, and
 * the top bar draws that first render when the app opens: before any chain
 * has been read. The landing it called at the end of a drag was that first
 * render's, holding no Output block for the life of the screen. So the drag
 * moved the level (the writer reads the block off a ref) and then said there
 * was nothing to move; the value the thumb came off on was never confirmed,
 * and Save was never told.
 *
 * Every other check on this file reads it as text, and the text was right
 * line by line: two guards, both refusing. What was wrong is WHICH render's
 * guard ran, and only running it over several renders shows that. So the
 * real file is bundled here with stand-ins for everything it draws with and
 * everything it sends through, and driven the way the top bar drives it.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const repo = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url))
const read = (p) => readFileSync(repo(p), 'utf8')

/*
 * Hooks kept by the order they are called in, for one pop-up: a state keeps
 * its value between renders, a ref is the same object every render, and an
 * effect runs after the render when what it depends on changed. Setting a
 * state draws nothing by itself: the bench says when the pop-up is drawn
 * again, which is what lets it leave a drag between two draws.
 *
 * AND AN EFFECT CAN RUN LATER THAN ITS DRAW. On a phone, the draw a
 * touch-move asks for leaves its after-work for later, and the next move of
 * the thumb can run first. \`draw\` runs it at once, as a press's draw does;
 * \`render\` draws and leaves it waiting, and \`flush\` runs what waits. A
 * check that only ever used \`draw\` could not see a value the after-work
 * put back over a newer one, and for one commit that was exactly the fault.
 */
const STANDINS = `
export const H = { slots: [], i: 0, effects: [], log: [], made: 0, window: { width: 390, height: 844 }, rig: { deviceSlug: 'fm3', preset: { number: 12 } }, levels: false, am4: null }
/* Whether, and which way, an AM4's own volume is offered (lib/useAm4Volume): nowhere, unless a test says 'wire'. */
export const useAm4VolumeWay = () => H.am4
/* The driven computer's name, for the sentence about a computer app from before the AM4's volume. */
export const useAm4VolumeComputer = () => H.computer ?? null
/* Why an AM4's volume is shut where it would be offered ('old': the driven computer's app has said a version from before it), and that version: nowhere, unless a test says. */
export const useAm4VolumeShut = () => H.am4Shut ?? null
export const useAm4VolumeVersion = () => H.version ?? null
/* What Settings calls the page with the computer's card on this device. */
export const am4VolumePage = () => H.page ?? 'Phone & computer'
/* The rig's store: which unit, which preset is on it, and (where a test says) which scene and the scenes' names. */
export const useRig = (pick) => pick(H.rig)
/* Whether the Output block's levels are open to this account (lib/bluetooth): his, or the switch. Closed unless a test opens them. */
export const useOutputAndSceneLevels = () => H.levels === true
export function useState(init) {
  const k = H.i++
  if (!(k in H.slots)) H.slots[k] = { v: typeof init === 'function' ? init() : init }
  const s = H.slots[k]
  return [s.v, (n) => { s.v = typeof n === 'function' ? n(s.v) : n }]
}
export function useRef(init) {
  const k = H.i++
  if (!(k in H.slots)) H.slots[k] = { current: init }
  return H.slots[k]
}
export function useEffect(fn, deps) {
  const k = H.i++
  const prev = H.slots[k]
  const changed = !prev || !deps || deps.some((d, j) => !Object.is(d, prev.deps[j]))
  if (changed) H.effects.push(() => { prev?.cleanup?.(); const cleanup = fn(); H.slots[k] = { deps, cleanup } })
}
export const createElement = (type, props, ...children) => ({ type, props: props || {}, children })
export const Fragment = 'Fragment'
/* react-native: the touch handler is the handlers it was made with, so the bench can call them as a thumb does. */
export const PanResponder = { create: (handlers) => { H.made++; return { panHandlers: handlers } } }
export const Platform = { select: (o) => o?.ios ?? o?.default, OS: 'ios' }
export const Modal = 'Modal', Pressable = 'Pressable', ScrollView = 'ScrollView', Text = 'Text', View = 'View', BlurView = 'BlurView'
export const useWindowDimensions = () => H.window
export const useSafeAreaInsets = () => H.insets || { top: 0, bottom: 0, left: 0, right: 0 }
/* The look: any colour, any size. */
export const color = new Proxy({}, { get: () => '#000' }), font = new Proxy({}, { get: () => 12 }), mono = {}, radius = { lg: 8 }, space = new Proxy({}, { get: () => 8 }), TAP = 44
export const paneRim = () => '#fff', ANY_WAY_UP = [], clearSides = () => ({ paddingLeft: 16, paddingRight: 16 })
export const at = () => '#000'
/* Note, Press and the metronome's switch: drawn as their names. */
export default 'Drawn'
/*
 * The unit: an Output level per block, answered as it stands when it is
 * asked, and everything sent to it written down in order. A write is
 * written down as it goes out and takes when it lands, \`unit.slow\`
 * milliseconds later (none, unless a test says the wire is slow).
 *
 * AND EACH SCENE'S LEVEL where a test gives the unit some (\`unit.scenes\`,
 * by setting id: the Output block's Scene N Level, as each unit's catalog
 * has them), read with the block and written down with the setting it went
 * to: ['write', block, v, id]. The main level's lines are as they always were.
 */
export const unit = { level: 0, levels: {}, holds: null, slow: 0, scenes: null, sceneHolds: null, sceneCheckSlow: 0, readFails: false, am4: null, writeFails: null }
/*
 * AN AM4'S LEVELS where a test gives the unit some (\`unit.am4\`: { at, readFails, none, writeFails, confirmFails }): block 42 answered as the wire answers it (lib/am4-level am4LevelRow: dB, -20 to +20, the preset it was read on), with \`unit.scenes\` by setting 24 to 27.
 * A write the wire refuses is written down as ['refused', block, v, id] and thrown.
 */
const am4Row = (id, name, value) => ({ id, name, value, norm: 0, unit: 'dB', min: -20, max: 20, at: unit.am4.at ?? 0 })
const am4Read = () => {
  if (unit.am4.readFails) throw unit.am4.readFails
  /* A computer app from before the AM4's volume: its own answer at the register, an empty list with no mark. */
  if (unit.am4.old) return { block: '0x2a', slug: '', page: -1, named: [], enums: [], type: null }
  if (unit.am4.none) return { named: [], levels: 'am4', gone: unit.am4.gone ?? null }
  return { levels: 'am4', named: [...(unit.am4.noLevel ? [] : [am4Row(0, 'Level', unit.level)]), ...Object.entries(unit.scenes || {}).map(([id, v]) => am4Row(Number(id), \`Scene \${Number(id) - 23} Level\`, v))] }
}
const landed = () => (unit.slow ? new Promise((done) => setTimeout(done, unit.slow)) : null)
export const idOf = (b) => b?.effectId
const sceneRows = () => (unit.scenes ? Object.entries(unit.scenes).map(([id, value]) => ({ id: Number(id), name: \`Scene \${Number(id) - 17} Level\`, min: -20, max: 20, value })) : [])
export const blockParams = async (eid) => { H.log.push(['read', eid]); if (unit.am4 && eid === 42) return am4Read(); if (unit.readFails) throw new Error('The unit didn’t answer.'); return { named: [{ id: 0, name: 'Level', unit: 'dB', min: -80, max: 20, value: eid in unit.levels ? unit.levels[eid] : unit.level }, ...sceneRows()] } }
export const setParam = async (block, id, v, p) => {
  if (unit.am4?.writeFails) { H.log.push(['refused', block, v, id]); throw unit.am4.writeFails }
  /* Any unit's write the wire refuses (\`unit.writeFails\`), thrown as it is. */
  if (unit.writeFails) { H.log.push(['refused', block, v, id]); throw unit.writeFails }
  if (unit.am4) H.log.push(['row', id, p?.at, p?.min, p?.max])
  if (id !== 0) { H.log.push(['write', block, v, id]); await landed(); unit.scenes[id] = v; return }
  H.log.push(['write', block, v]); await landed(); unit.level = v
}
export const setParamConfirmed = async (block, id, v) => {
  if (unit.am4?.confirmFails) { H.log.push(['refused', block, v, id]); await landed(); throw unit.am4.confirmFails }
  if (id !== 0) {
    /* A scene level's check takes \`unit.sceneCheckSlow\` ms where a test says so, and says when it is over: ['checked', block, v, id]. */
    H.log.push(['confirmed', block, v, id])
    await landed()
    if (unit.sceneCheckSlow) await new Promise((done) => setTimeout(done, unit.sceneCheckSlow))
    H.log.push(['checked', block, v, id])
    if (unit.sceneHolds !== null) return { ok: false, actual: unit.sceneHolds }
    unit.scenes[id] = v
    return { ok: true, actual: v }
  }
  H.log.push(['confirmed', block, v])
  await landed()
  if (unit.holds !== null) return { ok: false, actual: unit.holds }
  unit.level = v
  return { ok: true, actual: v }
}
export const noteEdited = () => { H.log.push(['edited']) }
export const tick = () => {}
export const logDebug = (...said) => { H.log.push(['log', ...said]) }
`

/*
 * THE CHECK ITSELF, THE REAL ONE (`real`, an independent read, 9 December
 * 2026). The stand-in above for setParamConfirmed is a write that always
 * agrees: it never reads back and never looks at `still`, so nothing here
 * could show what the pop-up does with a check that was let go of, nor the
 * three presses of − in Justin's log that the `still` change was for. With
 * `real`, the stand-in is device.js's OWN function, cut out of the file's
 * text and run against this bench's unit: a put that writes the unit
 * (['confirmed', block, v], or ['confirmed-other', …] for the other way), a
 * read that answers what it holds (`unit.holds`, or nothing while
 * `unit.checkQuiet` counts down, after `unit.readSlow` ms), and the wait
 * before a second read (`unit.readAgainMs`, 5 ms unless a test says).
 * ['result', block, v, id, answer] is written down when the check answers.
 */
function withRealCheck(standins) {
  const dev = read('mobile/src/lib/device.js')
  const start = dev.indexOf('export async function setParamConfirmed(')
  const end = dev.indexOf('\n}\n', start)
  assert.ok(start > 0 && end > start, 'device.js no longer has setParamConfirmed where the bench cuts it')
  const body = dev.slice(start, end + 2).replace('export async function setParamConfirmed', 'async function realSetParamConfirmed')
  const REAL = `
/* ---- device.js's own setParamConfirmed, against this bench's unit ---- */
const EDITING = {}
const am4LevelHere = (eid) => !!unit.am4 && eid === 42
const am4Tenth = (v) => Math.round(v * 10) / 10
const askedAs = (v) => v
const toNormalized = (v, p) => (p ? { v } : null)
const READ_BACK_AGAIN_MS = -7
const setTimeout = (f, ms) => globalThis.setTimeout(f, ms === -7 ? (unit.readAgainMs ?? 5) : ms)
const preferredEncoding = () => true
const oneWayKnobs = () => unit.oneWay !== false
const rememberEncoding = () => {}
const put = async (path, b) => {
  const m = path.match(/blocks\\/(\\d+)\\/params\\/(\\d+)/)
  const block = Number(m[1]), id = Number(m[2]), v = b.value.v
  if (unit.am4?.confirmFails) { H.log.push(['refused', block, v, id]); await landed(); throw unit.am4.confirmFails }
  const tag = b.continuous === false ? 'confirmed-other' : 'confirmed'
  if (id !== 0) { H.log.push([tag, block, v, id]); await landed(); if (unit.sceneCheckSlow) await new Promise((done) => setTimeout(done, unit.sceneCheckSlow)); if (unit.sceneHolds === null) unit.scenes[id] = v; return { ok: true } }
  H.log.push([tag, block, v]); await landed()
  if (unit.holds === null) { unit.level = v; if (block in unit.levels) unit.levels[block] = v }
  return { ok: true }
}
const setAm4Level = (eid, id, value) => put('/preset/blocks/' + eid + '/params/' + id, { value: { v: value }, continuous: true })
const readParam = async (eid, id) => ({ value: await heldBy(eid, id) })
const heldBy = async (eid, id) => {
  H.log.push(['check-read', eid, id])
  if (unit.readSlow) await new Promise((done) => setTimeout(done, unit.readSlow))
  if (unit.checkQuiet > 0) { unit.checkQuiet--; throw new Error('quiet') }
  if (id !== 0) return unit.sceneHolds !== null ? unit.sceneHolds : unit.scenes[id]
  return unit.holds !== null ? unit.holds : eid in unit.levels ? unit.levels[eid] : unit.level
}
${body}
export const setParamConfirmed = async (block, id, v, p, opts) => {
  const res = await realSetParamConfirmed(block, id, v, p, opts)
  H.log.push(['result', block, v, id, res])
  if (id !== 0) H.log.push(['checked', block, v, id])
  return res
}
`
  const a = standins.indexOf('export const setParamConfirmed = async (block, id, v) => {')
  const z = standins.indexOf('export const noteEdited')
  assert.ok(a > 0 && z > a, 'the stand-in for the check is no longer where the bench cuts it')
  return standins.slice(0, a) + REAL + standins.slice(z)
}

/**
 * The pop-up on a bench. `source` is the file's text, so a check can run a
 * copy with the fault put back and see that the bench catches it. `real`
 * runs the check on device.js's own function (withRealCheck, above).
 */
async function bench(source = read('mobile/src/components/Volume.js'), { real = false } = {}) {
  const { build } = await import('esbuild')
  const dir = mkdtempSync(join(tmpdir(), 'volume-drag-'))
  try {
    const standins = join(dir, 'standins.mjs')
    writeFileSync(join(dir, 'package.json'), '{ "type": "module" }')
    writeFileSync(standins, real ? withRealCheck(STANDINS) : STANDINS)
    writeFileSync(join(dir, 'Volume.js'), source)
    await build({
      entryPoints: [join(dir, 'Volume.js')],
      bundle: true,
      format: 'esm',
      outfile: join(dir, 'out.mjs'),
      loader: { '.js': 'jsx' },
      jsx: 'transform',
      jsxFactory: '__h',
      jsxFragment: '__F',
      /* By its name beside the bundle, never by its path: a Windows path ("C:\\…") is no address Node will import from. */
      banner: { js: `import { createElement as __h, Fragment as __F } from './standins.mjs';` },
      logLevel: 'silent',
      plugins: [
        {
          name: 'standins',
          setup(b) {
            b.onResolve({ filter: /.*/ }, (a) => {
              if (a.kind === 'entry-point') return undefined
              /* The slider's own rules are the real ones: the writer that coalesces a drag, the step of a press, the label. */
              if (a.path === '../lib/volume') return { path: repo('mobile/src/lib/volume.js') }
              /* And the scene levels' and the Output's own rules (lib/sceneLevel), the real file too. */
              if (a.path === '../lib/sceneLevel') return { path: repo('mobile/src/lib/sceneLevel.js') }
              /* And an AM4's own rules and words (lib/am4Volume, with lib/am4-level under it), the real files; which way it is offered is the stand-in's (H.am4). */
              if (a.path === '../lib/am4Volume') return { path: repo('mobile/src/lib/am4Volume.js') }
              if (a.importer === repo('mobile/src/lib/volume.js')) return { path: repo(`mobile/src/lib/${a.path.replace(/^\.\//, '')}`) }
              if (a.importer.startsWith(repo('mobile/src/lib/'))) return undefined
              return { path: './standins.mjs', external: true }
            })
          }
        }
      ]
    })
    const { default: Volume } = await import(pathToFileURL(join(dir, 'out.mjs')).href)
    const { H, unit } = await import(pathToFileURL(standins).href)
    const errors = []
    /* The top bar hands over one function for errors, the same one every render. */
    const onError = (m) => errors.push(m)
    const wait = (ms) => new Promise((done) => setTimeout(done, ms))
    let tree = null
    const find = (n, is) => {
      if (!n || typeof n !== 'object') return null
      if (Array.isArray(n)) {
        for (const c of n) {
          const f = find(c, is)
          if (f) return f
        }
        return null
      }
      if (n.props && is(n)) return n
      return find(n.children, is) || find(n.props?.children, is)
    }
    /* Draw, and leave the after-work waiting. */
    const render = (props) => {
      H.i = 0
      tree = Volume({ onClose() {}, onError, ...props })
    }
    /* Run the after-work that waits, oldest first. */
    const flush = async () => {
      const run = H.effects
      H.effects = []
      for (const fn of run) fn()
      await wait(2)
    }
    const draw = async (props) => {
      render(props)
      await flush()
    }
    return {
      H,
      unit,
      errors,
      wait,
      draw,
      render,
      flush,
      find: (is) => find(tree, is),
      slider: () => find(tree, (n) => n.props.accessibilityRole === 'adjustable'),
      button: (label) => find(tree, (n) => n.props.accessibilityLabel === label),
      /** As the top bar does it: drawn at launch with no chain, then with the chain, then opened and its level read. */
      async open(blocks, { launch = [] } = {}) {
        await draw({ blocks: launch, open: false })
        await draw({ blocks, open: false })
        await draw({ blocks, open: true })
        await draw({ blocks, open: true })
        const track = find(this.slider(), (n) => typeof n.props.onLayout === 'function')
        track?.props.onLayout({ nativeEvent: { layout: { width: 300 } } })
        await draw({ blocks, open: true })
      },
      /* What went to the unit, in order: writes, and the confirmed ones. */
      sent: () => H.log.filter((l) => l[0] === 'write' || l[0] === 'confirmed'),
      /* How many times Save was told there is something to save. */
      told: () => H.log.filter((l) => l[0] === 'edited').length,
      said: () => H.log.filter((l) => l[0] === 'log')
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const OUTPUT = [{ slug: 'output', name: 'Output 1', effectId: 46 }]
const LOADING = 'No output level to move yet — the chain is still loading.'

export function run(test) {
  test('volume: a drag on the slider lands on the Output block the unit has now, confirmed, with no error, though the pop-up was first drawn before the chain was read', async () => {
    const b = await bench()
    await b.open(OUTPUT)
    const slider = b.slider()
    assert.ok(slider, 'the slider was not drawn with an Output block and its level read')
    /* A track 300 wide over 100 dB: 30 across is 10 dB up from 0. */
    slider.props.onPanResponderGrant()
    slider.props.onPanResponderMove({}, { dx: 30 })
    await b.draw({ blocks: OUTPUT, open: true })
    slider.props.onPanResponderRelease()
    await b.wait(20)
    assert.deepEqual(b.errors, [], 'letting go of the slider said there was nothing to move')
    assert.deepEqual(b.sent(), [['write', 46, 10], ['confirmed', 46, 10]], 'the value the thumb came off on was not confirmed on the Output block')
    assert.ok(b.told() > 0, 'Save was not told')
    assert.deepEqual(b.said(), [], 'the log says the chain has not been read')
  })

  test('volume: two quick taps on the slider put the level back to 0 dB, sent and confirmed; one tap sends nothing new', async () => {
    const b = await bench()
    await b.open(OUTPUT)
    const slider = b.slider()
    slider.props.onPanResponderGrant()
    slider.props.onPanResponderMove({}, { dx: 30 })
    slider.props.onPanResponderRelease({}, { dx: 30, dy: 0 })
    await b.wait(20)
    await b.draw({ blocks: OUTPUT, open: true })
    b.H.log.length = 0
    const tap = () => {
      const now = b.slider()
      now.props.onPanResponderGrant()
      now.props.onPanResponderRelease({}, { dx: 0, dy: 0 })
    }
    tap()
    await b.wait(20)
    assert.deepEqual(b.sent().filter((l) => l[0] === 'write' && l[2] !== 10), [], 'one tap moved the level')
    tap()
    await b.wait(20)
    assert.deepEqual(b.errors, [])
    assert.deepEqual(b.sent().slice(-2), [['write', 46, 0], ['confirmed', 46, 0]], 'a double tap did not put the volume back to 0 dB')
  })

  test('volume: the thumb can come off before the screen has drawn the last value, and a drag that is taken away lands as one let go does', async () => {
    const b = await bench()
    await b.open(OUTPUT)
    const slider = b.slider()
    slider.props.onPanResponderGrant()
    slider.props.onPanResponderMove({}, { dx: 30 })
    /* No draw between the move and the release: the value is only on the ref. */
    slider.props.onPanResponderRelease()
    await b.wait(20)
    assert.deepEqual(b.errors, [])
    assert.deepEqual(b.sent(), [['write', 46, 10], ['confirmed', 46, 10]], 'the landing confirmed the level from before the last move')

    /* Taken away (a call coming in, the system's own gesture): the same landing. */
    b.H.log.length = 0
    await b.draw({ blocks: OUTPUT, open: true })
    const again = b.slider()
    again.props.onPanResponderGrant()
    again.props.onPanResponderMove({}, { dx: -15 })
    again.props.onPanResponderTerminate()
    await b.wait(20)
    assert.deepEqual(b.errors, [])
    assert.deepEqual(b.sent(), [['write', 46, 5], ['confirmed', 46, 5]])
  })

  test('volume: a draw’s after-work that runs late never puts an older level back over the one the thumb has moved to', async () => {
    /*
     * The draw of +10 leaves its after-work waiting; the thumb moves on to
     * +15; the after-work of the +10 draw runs; the thumb comes off. What is
     * confirmed is where the thumb came off, +15: not the +10 that was drawn
     * last, which would leave the unit at +10 under a slider showing +15.
     */
    const b = await bench()
    await b.open(OUTPUT)
    const slider = b.slider()
    slider.props.onPanResponderGrant()
    slider.props.onPanResponderMove({}, { dx: 30 })
    b.render({ blocks: OUTPUT, open: true })
    slider.props.onPanResponderMove({}, { dx: 45 })
    await b.flush()
    slider.props.onPanResponderRelease()
    await b.wait(20)
    assert.deepEqual(b.errors, [])
    assert.deepEqual(b.sent(), [['write', 46, 10], ['write', 46, 15], ['confirmed', 46, 15]], 'the level confirmed is one the thumb had already left')
    await b.draw({ blocks: OUTPUT, open: true })
    assert.equal(b.slider().props.accessibilityValue.now, 15)

    /* The same for presses: three quick ones with a late draw between them step from each other, never from what was last drawn. */
    b.H.log.length = 0
    b.button('Volume up').props.onPress()
    b.render({ blocks: OUTPUT, open: true })
    b.button('Volume up').props.onPress()
    await b.flush()
    b.button('Volume up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(420)
    assert.deepEqual(b.errors, [])
    assert.deepEqual(b.sent().filter((l) => l[0] === 'confirmed'), [['confirmed', 46, 18]], 'three presses of + from +15 did not land on +18')
  })

  test('volume: a chain that goes away under the thumb takes its level with it: nothing is confirmed on a block that is not there', async () => {
    /*
     * The unit drops off mid-drag: the chain is emptied, and the thumb comes
     * off after it. The level belonged to the block that went, and is
     * forgotten with it, so there is nothing to land and nothing to say.
     * (The two "nothing to write to" sentences are for a slider and a chain
     * that disagree, which the drawing rules out: they are checked as words
     * below, and cannot be reached from here.)
     */
    for (const gone of [[], [{ slug: 'output', name: 'Output 1' }]]) {
      const b = await bench()
      await b.open(OUTPUT)
      const slider = b.slider()
      slider.props.onPanResponderGrant()
      slider.props.onPanResponderMove({}, { dx: 30 })
      await b.draw({ blocks: gone, open: true })
      slider.props.onPanResponderRelease()
      await b.wait(20)
      assert.deepEqual(b.sent(), [['write', 46, 10]], 'a level was confirmed on a block that is no longer there')
      assert.deepEqual(b.errors, [])
      await b.draw({ blocks: gone, open: true })
      assert.equal(b.slider(), null, 'the slider is still drawn with no Output block to move')
    }
  })

  test('volume: the metronome’s part scrolls on its own in what the window leaves, and the slider is never inside anything that scrolls', async () => {
    const b = await bench()
    await b.open(OUTPUT)
    const inside = (n, is) => {
      if (!n || typeof n !== 'object') return false
      if (Array.isArray(n)) return n.some((c) => inside(c, is))
      return (n.props && is(n)) || inside(n.children, is) || inside(n.props?.children, is)
    }
    const scrolls = b.find((n) => n.type === 'ScrollView')
    assert.ok(scrolls, 'the metronome’s part cannot be scrolled: on a short window Done is pushed off the bottom')
    /* Only the metronome is in it. The slider is dragged sideways, and a scroll view under a drag is the fight this pop-up was made to end. */
    assert.ok(!inside(scrolls, (n) => n.props.accessibilityRole === 'adjustable'), 'the slider is inside a scroll view')
    assert.ok(!inside(scrolls, (n) => n.props.label === 'Done'), 'Done scrolls away with the metronome')
    assert.equal(scrolls.children.flat().filter(Boolean).length, 1, 'more than the metronome scrolls')
    /* No taller than the window leaves once everything round it is drawn, and it does not grow to fill the panel when it is short. */
    const around = (height, insets) => {
      b.H.window = { width: 390, height }
      b.H.insets = insets
      b.render({ blocks: OUTPUT, open: true })
      return height - (insets?.top || 0) - (insets?.bottom || 0) - b.find((n) => n.type === 'ScrollView').props.style.maxHeight
    }
    const fixed = around(844, { top: 0, bottom: 0, left: 0, right: 0 })
    assert.ok(fixed > 0)
    for (const height of [640, 667, 740, 956]) {
      assert.equal(around(height, { top: 0, bottom: 0, left: 0, right: 0 }), fixed, `${height}: what is left for the metronome does not follow the window`)
      assert.equal(around(height, { top: 47, bottom: 34, left: 0, right: 0 }), fixed, `${height}: the screen’s own edges are not left clear`)
    }
    assert.equal(b.find((n) => n.type === 'ScrollView').props.style.flexGrow, 0)
    /* On a window with no room at all, the switch and a line of words are still whole. */
    b.H.window = { width: 844, height: 300 }
    b.H.insets = null
    b.render({ blocks: OUTPUT, open: true })
    assert.ok(b.find((n) => n.type === 'ScrollView').props.style.maxHeight >= 44, 'no room is left for the switch itself')
    /* The sizes round it are the theme’s, so they move with it. */
    const src = read('mobile/src/components/Volume.js')
    assert.match(src, /const AROUND_METRONOME = 4 \* space\.xl \+ 4 \* space\.lg \+ VOLUME_ROW \+ 2 \* TAP \+ CLOSE_LINE\n/)
    /* Less this scene's row where it is drawn (lib/sceneLevel; the scene levels' own test runs it). */
    assert.match(src, /style=\{\{ flexGrow: 0, maxHeight: metronomeRoom\(height0, insets, sceneRow, under\) \}\}/)
    assert.match(src, /const SCENE_ROW = space\.lg \+ CLOSE_LINE \+ space\.xs \+ TAP\n/)
  })

  test('volume: a press still settling when the Output block changes is dropped with its block, and the new block’s level is shown and stepped from', async () => {
    /*
     * A press of +, then inside the same second a footswitch to a preset
     * whose Output is another block, holding +5. The read of the new block
     * used to be held back for the press still waiting (a press on the OLD
     * block), so its level was never shown: the slider read "—", and the
     * next + stepped from the bottom of the range and wrote −79 dB.
     */
    const b = await bench()
    await b.open(OUTPUT)
    b.unit.levels[47] = 5
    const other = [{ slug: 'output', name: 'Output 1', effectId: 47 }]
    b.H.log.length = 0
    b.button('Volume up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    await b.draw({ blocks: other, open: true })
    await b.draw({ blocks: other, open: true })
    await b.wait(20)
    await b.draw({ blocks: other, open: true })
    assert.equal(b.slider()?.props.accessibilityValue.now, 5, 'the new block’s level is not shown: a press on the block before it is still being waited for')
    await b.wait(420)
    await b.draw({ blocks: other, open: true })
    assert.deepEqual(b.sent(), [['write', 46, 1]], 'the press on the old block was landed on the new one')
    assert.equal(b.told(), 1, 'Save was lit for a change nobody made on the new block, or never told of the press')
    assert.deepEqual(b.errors, [])
    /* And the next press steps from what the new block holds. */
    b.button('Volume up').props.onPress()
    await b.draw({ blocks: other, open: true })
    await b.wait(420)
    assert.deepEqual(b.sent().slice(1), [['write', 47, 6], ['confirmed', 47, 6]], 'the next press did not step from the new block’s level')
  })

  test('volume: another preset under the same Output block is another level: read again, and a press still waiting is not confirmed on it', async () => {
    /*
     * On an FM3, FM9 or Axe-Fx III the Output block is the same id in every
     * preset. A press of +, then a footswitch to the next preset inside the
     * same second: the wait used to fire and confirm +1 on a preset that
     * was at −6, with Save lit, and the slider went on showing the last
     * preset's level.
     */
    const b = await bench()
    await b.open(OUTPUT)
    b.H.log.length = 0
    b.button('Volume up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(10)
    /* The footswitch: the same block, another preset, holding −6. */
    b.unit.level = -6
    b.H.rig = { deviceSlug: 'fm3', preset: { number: 13 } }
    await b.draw({ blocks: OUTPUT, open: true })
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(10)
    await b.draw({ blocks: OUTPUT, open: true })
    assert.equal(b.slider()?.props.accessibilityValue.now, -6, 'the last preset’s level is still on the slider')
    await b.wait(420)
    assert.deepEqual(b.sent(), [['write', 46, 1]], 'a press made on the last preset was confirmed on this one')
    assert.equal(b.unit.level, -6)
    assert.deepEqual(b.errors, [])
    /* Save was told once, at the press, for the preset it was made on: nothing is told for this one, which nobody changed. */
    assert.equal(b.told(), 1, 'Save was told of a change on a preset nobody changed, or never told of the press')
    /* The same for another unit with the same preset number and the same block. */
    b.H.rig = { deviceSlug: 'fm9', preset: { number: 13 } }
    b.unit.level = 3
    await b.draw({ blocks: OUTPUT, open: true })
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(10)
    await b.draw({ blocks: OUTPUT, open: true })
    assert.equal(b.slider()?.props.accessibilityValue.now, 3, 'another unit’s level is not read')
    /* And nothing is read again for a draw that changes neither. */
    const reads = b.H.log.filter((l) => l[0] === 'read').length
    await b.draw({ blocks: OUTPUT, open: true })
    await b.draw({ blocks: [...OUTPUT], open: true })
    assert.equal(b.H.log.filter((l) => l[0] === 'read').length, reads, 'the level is read again with nothing changed')
  })

  test('volume: a preset change that did not happen (put up at once, then put back) drops the press’s wait, and Save still knows of the level that went', async () => {
    /*
     * The watch's Next puts the new preset number up at once; the unit
     * refuses it, and the old number is put back. The level is the preset's,
     * so it is dropped and read again both times, and the press's wait to
     * be confirmed goes with it. The unit is still on the same preset,
     * holding the level the press sent: it is on the slider again once
     * read, and Save was told as it was sent.
     */
    const b = await bench()
    await b.open(OUTPUT)
    b.H.log.length = 0
    b.button('Volume up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(10)
    b.H.rig = { deviceSlug: 'fm3', preset: { number: 13 } }
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(10)
    b.H.rig = { deviceSlug: 'fm3', preset: { number: 12 } }
    await b.draw({ blocks: OUTPUT, open: true })
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(10)
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(420)
    assert.deepEqual(b.sent(), [['write', 46, 1]])
    assert.ok(b.told() > 0, 'the unit holds a level Save has never heard of')
    assert.equal(b.slider()?.props.accessibilityValue.now, 1, 'the level the unit holds is not on the slider')
    assert.deepEqual(b.errors, [])
    /* The same for a unit that stops answering for a moment (no preset number), then is back. */
    b.H.log.length = 0
    b.button('Volume up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    b.H.rig = { deviceSlug: 'fm3', preset: { number: -1 } }
    await b.draw({ blocks: OUTPUT, open: true })
    b.H.rig = { deviceSlug: 'fm3', preset: { number: 12 } }
    await b.draw({ blocks: OUTPUT, open: true })
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(10)
    await b.draw({ blocks: OUTPUT, open: true })
    assert.ok(b.told() > 0)
    assert.equal(b.slider()?.props.accessibilityValue.now, 2)
  })

  test('volume: a chain read again while a drag is still being confirmed leaves the slider working, on the level the unit has', async () => {
    /*
     * The drag's confirm is still out on a slow wire when the chain is
     * emptied and read again, the Output block back under the same id. The
     * read of it used to be held back for the landing from before it went:
     * the slider read "—", and every press was dropped with nothing said,
     * until the pop-up was closed and opened.
     */
    const b = await bench()
    await b.open(OUTPUT)
    b.unit.slow = 120
    b.H.log.length = 0
    const slider = b.slider()
    slider.props.onPanResponderGrant()
    slider.props.onPanResponderMove({}, { dx: 30 })
    slider.props.onPanResponderRelease()
    await b.wait(20)
    await b.draw({ blocks: [], open: true })
    b.unit.slow = 0
    b.unit.levels[46] = -6
    await b.draw({ blocks: OUTPUT, open: true })
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(300)
    await b.draw({ blocks: OUTPUT, open: true })
    assert.equal(b.slider()?.props.accessibilityValue.now, -6, 'the slider is left with no level after the chain was read again')
    assert.deepEqual(b.errors, [])
    b.H.log.length = 0
    b.button('Volume up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(420)
    assert.deepEqual(b.sent(), [['write', 46, -5], ['confirmed', 46, -5]], 'a press is dropped after the chain was read again')
  })

  test('volume: a drag still going out when the Output block changes is not confirmed on the block that has gone', async () => {
    const b = await bench()
    await b.open(OUTPUT)
    b.unit.levels[47] = 5
    const other = [{ slug: 'output', name: 'Output 1', effectId: 47 }]
    /* A slow wire: the drag's write is still on its way when the other unit's preset arrives. */
    b.unit.slow = 60
    b.H.log.length = 0
    const slider = b.slider()
    slider.props.onPanResponderGrant()
    slider.props.onPanResponderMove({}, { dx: 30 })
    slider.props.onPanResponderRelease()
    await b.draw({ blocks: other, open: true })
    await b.draw({ blocks: other, open: true })
    await b.wait(250)
    await b.draw({ blocks: other, open: true })
    assert.deepEqual(b.sent(), [['write', 46, 10]], 'the old block’s level was confirmed after its block had gone')
    assert.ok(b.told() > 0, 'a level that went out was never told to Save: its confirm was dropped, and that was the only place Save heard')
    assert.deepEqual(b.errors, [])
    assert.equal(b.slider()?.props.accessibilityValue.now, 5, 'the new block’s level is not shown')
  })

  test('volume: a level the unit did not give is never stepped or dragged from: nothing is sent from the bottom of the range', async () => {
    const b = await bench()
    b.unit.level = undefined
    await b.open(OUTPUT)
    b.H.log.length = 0
    assert.ok(b.slider(), 'this check needs the slider drawn with no level known')
    b.button('Volume up').props.onPress()
    b.button('Volume down').props.onPress()
    const slider = b.slider()
    slider.props.onPanResponderGrant()
    slider.props.onPanResponderMove({}, { dx: 30 })
    slider.props.onPanResponderRelease()
    await b.wait(420)
    assert.deepEqual(b.sent(), [], 'a level was sent with none known to count from')
    assert.equal(b.told(), 0, 'Save was told of a level that was never sent')
    assert.deepEqual(b.errors, [])
  })

  test('volume: a quick close and open while a drag is still landing keeps the level the thumb left, not the one the unit held when the open asked', async () => {
    const b = await bench()
    await b.open(OUTPUT)
    /* A slow wire: each write takes 30 ms to land. +10 is going out and +15 waits behind it when the thumb comes off. */
    b.unit.slow = 30
    b.H.log.length = 0
    const slider = b.slider()
    slider.props.onPanResponderGrant()
    slider.props.onPanResponderMove({}, { dx: 30 })
    slider.props.onPanResponderMove({}, { dx: 45 })
    slider.props.onPanResponderRelease()
    await b.draw({ blocks: OUTPUT, open: false })
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(150)
    await b.draw({ blocks: OUTPUT, open: true })
    assert.deepEqual(b.errors, [])
    assert.deepEqual(b.sent(), [['write', 46, 10], ['write', 46, 15], ['confirmed', 46, 15]])
    assert.equal(b.unit.level, 15)
    assert.equal(b.slider().props.accessibilityValue.now, 15, 'the slider shows the level the unit held when the open asked, under the one it now has')
    /* And a press steps from it. */
    b.unit.slow = 0
    b.button('Volume up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(420)
    assert.deepEqual(b.sent().slice(4).filter((l) => l[0] === 'confirmed'), [['confirmed', 46, 16]])

    /* A drag let go while presses still wait lands once for both, on where the thumb came off. */
    b.H.log.length = 0
    b.button('Volume up').props.onPress()
    const again = b.slider()
    again.props.onPanResponderGrant()
    again.props.onPanResponderMove({}, { dx: -30 })
    again.props.onPanResponderRelease()
    await b.wait(450)
    assert.deepEqual(b.sent().filter((l) => l[0] === 'confirmed'), [['confirmed', 46, 7]], 'the presses’ own landing came after the drag’s, a second time')
  })

  test('volume: after another unit’s chain is read, a drag lands on that unit’s Output block, not the one the pop-up first saw', async () => {
    const b = await bench()
    /* First drawn WITH an Output block this time: a touch handler that kept the first render’s block would write to 46 for good. */
    await b.open(OUTPUT, { launch: OUTPUT })
    const other = [{ slug: 'output', name: 'Output 1', effectId: 50 }]
    await b.draw({ blocks: other, open: true })
    await b.draw({ blocks: other, open: true })
    await b.draw({ blocks: other, open: true })
    b.H.log.length = 0
    const slider = b.slider()
    assert.ok(slider, 'the slider is gone after the other unit’s level was read')
    slider.props.onPanResponderGrant()
    slider.props.onPanResponderMove({}, { dx: 30 })
    await b.draw({ blocks: other, open: true })
    slider.props.onPanResponderRelease()
    await b.wait(20)
    assert.deepEqual(b.errors, [])
    assert.deepEqual(b.sent(), [['write', 50, 10], ['confirmed', 50, 10]], 'the landing went to the Output block of the unit that was there first')
  })

  test('volume: a press of + and a turn of the screen reader’s dial are written, confirmed once the presses stop, and say nothing', async () => {
    const b = await bench()
    await b.open(OUTPUT)
    b.H.log.length = 0
    b.button('Volume up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    b.slider().props.onAccessibilityAction({ nativeEvent: { actionName: 'decrement' } })
    await b.wait(420)
    assert.deepEqual(b.errors, [])
    const sent = b.sent()
    assert.deepEqual(sent[0], ['write', 46, 1], 'a press of + did not go to the unit at once')
    assert.deepEqual(sent.filter((l) => l[0] === 'confirmed'), [['confirmed', 46, 0]], 'the burst was not confirmed once, on the value it ended on')
    assert.ok(b.told() > 0, 'Save was not told')
  })

  test('volume: a level the unit will not hold is said where errors are said NOW, with what it holds, and the slider goes back to it', async () => {
    const b = await bench()
    await b.open(OUTPUT)
    b.unit.holds = 0.8
    /* Whoever draws the pop-up may hand it another place to say errors: the landing says them there, not where the first render was told. */
    const now = []
    const props = { blocks: OUTPUT, open: true, onError: (m) => now.push(m) }
    await b.draw(props)
    await b.draw(props)
    const slider = b.slider()
    slider.props.onPanResponderGrant()
    slider.props.onPanResponderMove({}, { dx: 30 })
    await b.draw(props)
    slider.props.onPanResponderRelease()
    await b.wait(20)
    assert.deepEqual(now, ['The volume didn’t take. You asked for +10.0 dB; the unit says +0.8 dB.'])
    assert.deepEqual(b.errors, [], 'the error was said where the first render was told to say it')
    await b.draw(props)
    assert.equal(b.slider().props.accessibilityValue.now, 0.8, 'the slider is left pointing at a level the unit refused')
  })

  test('volume: with no chain read there is no slider to drag, and the two reasons for nothing to write to keep their own words', async () => {
    const b = await bench()
    await b.draw({ blocks: [], open: false })
    await b.draw({ blocks: [], open: true })
    await b.draw({ blocks: [], open: true })
    assert.equal(b.slider(), null, 'a slider is drawn with no Output block to move')
    assert.equal(b.button('Volume up'), null)
    const src = read('mobile/src/components/Volume.js')
    assert.ok(src.includes(`'${LOADING}'`), 'the still-loading sentence changed: the check below looks for it')
    assert.match(src, /'This preset’s Output block came back without a level this app can move\.'/)
  })

  /*
   * THIS SCENE'S LEVEL, AND OUTPUT 1 (lib/sceneLevel), for an account the
   * levels are open to (lib/bluetooth outputAndSceneLevels: his, until
   * lib/features OUTPUT_AND_SCENE_LEVELS_FOR_EVERYONE). "Scenes levels" was
   * a customer's ask (an FM9 over Bluetooth): the Output block's Scene 1 to
   * 8 Level, at ids 18 to 25, -20 to +20 dB. Run on the real pop-up.
   */
  const SCENES = { 18: 1, 19: 2, 20: 3, 21: 4, 22: 5, 23: 6, 24: 7, 25: 8 }
  const said = (n) => [n?.children].flat(Infinity).filter((x) => typeof x === 'string').join('')
  async function onAScene(index, { levels = true, scenes = SCENES, names = ['CLEAN', 'CRUNCH', 'LEAD'] } = {}) {
    const b = await bench()
    b.H.levels = levels
    b.H.rig = { deviceSlug: 'fm9', preset: { number: 12 }, sceneIndex: index, sceneNames: names }
    b.unit.scenes = scenes === null ? null : { ...scenes }
    await b.open(OUTPUT)
    return b
  }
  const sceneShown = (b, n) => said(b.find((x) => x.props.accessibilityLabel === `Scene ${n} level`))

  test('volume: this scene’s row reads the level of the scene the unit is on out of the same read, writes that scene’s own setting a dB a press, confirms it once the presses stop, and follows a scene change', async () => {
    const b = await onAScene(2)
    assert.equal(sceneShown(b, 3), '+3.0 dB', 'the row does not show scene 3’s level as the unit holds it')
    assert.ok(b.find((n) => said(n) === 'Scene 3 · LEAD'), 'the row does not name the scene')
    assert.deepEqual(b.H.log.filter((l) => l[0] === 'read'), [['read', 46]], 'the scene’s level asked the unit something more than the one read of the Output block')
    b.H.log.length = 0
    b.button('Scene 3 level up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    b.button('Scene 3 level up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    assert.equal(sceneShown(b, 3), '+5.0 dB')
    await b.wait(420)
    assert.deepEqual(b.sent(), [['write', 46, 4, 20], ['write', 46, 5, 20], ['confirmed', 46, 5, 20]], 'two presses on scene 3 did not go to Scene 3 Level, each at once, and confirmed once on where they ended')
    /* Told at each press, as the level is sent, and once more as it is confirmed: the main level's own rule. */
    assert.equal(b.told(), 3, 'Save was not told at each press and at the landing')
    assert.deepEqual(b.errors, [])
    /* A footswitch to scene 5: its own level, out of the read already made, and its own setting. */
    b.H.log.length = 0
    b.H.rig = { ...b.H.rig, sceneIndex: 4 }
    await b.draw({ blocks: OUTPUT, open: true })
    assert.equal(b.button('Scene 3 level up'), null, 'scene 3’s row is still up on scene 5')
    assert.equal(sceneShown(b, 5), '+5.0 dB', 'scene 5’s level is not shown on scene 5')
    b.button('Scene 5 level down').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(420)
    assert.deepEqual(b.sent(), [['write', 46, 4, 22], ['confirmed', 46, 4, 22]], 'a press on scene 5 did not go to Scene 5 Level')
    assert.deepEqual(b.H.log.filter((l) => l[0] === 'read'), [], 'a scene change read the Output block again')
    /* And the main level is untouched by all of it. */
    assert.equal(b.slider().props.accessibilityValue.now, 0)
    assert.equal(b.unit.level, 0)
  })

  test('volume: this scene’s row never goes past −20 or +20 dB, never steps from a level it does not know, and never shows for a scene the unit has not said', async () => {
    /* At the top, + sends nothing; − comes down. At the bottom (the floor), − sends nothing. */
    const top = await onAScene(2, { scenes: { ...SCENES, 20: 20 } })
    top.H.log.length = 0
    top.button('Scene 3 level up').props.onPress()
    await top.draw({ blocks: OUTPUT, open: true })
    await top.wait(420)
    assert.deepEqual(top.sent(), [], 'a press of + at +20 dB was sent')
    assert.equal(sceneShown(top, 3), '+20.0 dB')
    top.button('Scene 3 level down').props.onPress()
    await top.draw({ blocks: OUTPUT, open: true })
    await top.wait(420)
    assert.deepEqual(top.sent(), [['write', 46, 19, 20], ['confirmed', 46, 19, 20]])
    const bottom = await onAScene(2, { scenes: { ...SCENES, 20: -19.7 } })
    bottom.H.log.length = 0
    bottom.button('Scene 3 level down').props.onPress()
    await bottom.draw({ blocks: OUTPUT, open: true })
    bottom.button('Scene 3 level down').props.onPress()
    await bottom.draw({ blocks: OUTPUT, open: true })
    await bottom.wait(420)
    assert.deepEqual(bottom.sent(), [['write', 46, -20, 20], ['confirmed', 46, -20, 20]], 'a scene level went under the floor, or the press at the floor was sent')
    /* A level the read did not give as a number: drawn as not known, and no press sends anything. */
    const unknown = await onAScene(2, { scenes: { ...SCENES, 20: null } })
    unknown.H.log.length = 0
    assert.equal(sceneShown(unknown, 3), '—')
    unknown.button('Scene 3 level up').props.onPress()
    unknown.button('Scene 3 level down').props.onPress()
    await unknown.draw({ blocks: OUTPUT, open: true })
    await unknown.wait(420)
    assert.deepEqual(unknown.sent(), [], 'a press stepped from a scene level nobody read')
    assert.equal(unknown.told(), 0)
    /* No scene said (the unit has not answered which), a scene past the eighth, or a read that names no scene levels: no row at all. */
    for (const [index, scenes] of [[undefined, SCENES], [-1, SCENES], [8, SCENES], [2, null], [2, { 18: 1 }]]) {
      const b = await onAScene(index, { scenes })
      assert.equal(b.find((n) => said(n) === 'THIS SCENE'), null, `a scene row was drawn for scene ${index} with ${JSON.stringify(scenes)}`)
    }
  })

  test('volume: a scene level the unit will not hold is said with what it holds and shown, and a press still waiting is not confirmed on another preset', async () => {
    const b = await onAScene(2)
    b.unit.sceneHolds = 1.5
    b.H.log.length = 0
    b.button('Scene 3 level up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(420)
    await b.draw({ blocks: OUTPUT, open: true })
    assert.deepEqual(b.errors, ['Scene 3’s level didn’t take. You asked for +4.0 dB; the unit says +1.5 dB.'])
    assert.equal(sceneShown(b, 3), '+1.5 dB', 'the row is left on a level the unit refused')
    /* A press, then a footswitch to another preset inside the same second: the press is not confirmed there, and the new preset's levels are read. */
    const moved = await onAScene(2)
    moved.H.log.length = 0
    moved.button('Scene 3 level up').props.onPress()
    await moved.draw({ blocks: OUTPUT, open: true })
    moved.unit.scenes = { ...SCENES, 20: -6 }
    moved.H.rig = { ...moved.H.rig, preset: { number: 13 } }
    await moved.draw({ blocks: OUTPUT, open: true })
    await moved.draw({ blocks: OUTPUT, open: true })
    await moved.wait(420)
    await moved.draw({ blocks: OUTPUT, open: true })
    assert.deepEqual(moved.sent(), [['write', 46, 4, 20]], 'a press made on the last preset was confirmed on this one')
    assert.equal(sceneShown(moved, 3), '−6.0 dB', 'the last preset’s scene level is still shown')
    assert.equal(moved.told(), 1)
    assert.deepEqual(moved.errors, [])
  })

  test('volume: the levels open, the speaker moves Output 1 whatever order the chain lists the Outputs in; closed, the pop-up sees and sends exactly what it always did', async () => {
    const TWO = [{ slug: 'output', name: 'Output 2', effectId: 43 }, { slug: 'output', name: 'Output 1', effectId: 42 }]
    /* Open: Output 1, block 42. */
    const open = await onAScene(2)
    await open.open(TWO)
    open.H.log.length = 0
    open.button('Volume up').props.onPress()
    open.button('Scene 3 level up').props.onPress()
    await open.draw({ blocks: TWO, open: true })
    await open.wait(420)
    assert.deepEqual(open.sent().filter((l) => l.length === 3), [['write', 42, 1], ['confirmed', 42, 1]], 'the volume did not move Output 1')
    assert.deepEqual(open.sent().filter((l) => l.length === 4), [['write', 42, 4, 20], ['confirmed', 42, 4, 20]], 'the scene’s level did not go to Output 1')
    /* Closed, with the unit holding scene levels and a scene said: the first Output listed, no row, and the same reads and writes, line for line, as with no scene levels at all. */
    const run = async (levels, scenes) => {
      const b = await onAScene(2, { levels, scenes })
      await b.open(TWO)
      b.H.log.length = 0
      b.button('Volume up').props.onPress()
      await b.draw({ blocks: TWO, open: true })
      await b.wait(420)
      const slider = b.slider()
      slider.props.onPanResponderGrant()
      slider.props.onPanResponderMove({}, { dx: 30 })
      slider.props.onPanResponderRelease()
      await b.wait(20)
      await b.draw({ blocks: TWO, open: false })
      await b.draw({ blocks: TWO, open: true })
      await b.draw({ blocks: TWO, open: true })
      return { log: b.H.log.filter((l) => l[0] !== 'edited'), row: b.find((n) => said(n) === 'THIS SCENE'), tree: b }
    }
    const closed = await run(false, SCENES)
    const none = await run(false, null)
    assert.equal(closed.row, null, 'a scene row is drawn for an account the levels are closed to')
    assert.deepEqual(closed.log, none.log, 'an account the levels are closed to sees or sends something it did not before')
    assert.deepEqual(closed.log.filter((l) => l[0] !== 'read').map((l) => l[1]), [43, 43, 43, 43], 'the volume left the first Output the chain lists, for an account the levels are closed to')
    assert.ok(closed.log.every((l) => l.length === 3 || l[0] === 'read'), 'a scene level went to the unit')
  })

  test('volume: another preset while a scene press is still going out: its check is not sent to the new preset, and a check already out says nothing there', async () => {
    /* The write is still on its way when the press's wait runs out, and the preset changes before it lands. */
    const b = await onAScene(2)
    b.unit.slow = 600
    b.H.log.length = 0
    b.button('Scene 3 level up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(400)
    b.H.rig = { ...b.H.rig, preset: { number: 13 } }
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(900)
    await b.draw({ blocks: OUTPUT, open: true })
    assert.deepEqual(b.sent().filter((l) => l.length === 4), [['write', 46, 4, 20]], 'a press made on the last preset was checked on this one')
    assert.deepEqual(b.errors, [])
    /* The check is already out when the preset changes, the unit holds +1.5 for it, and the new preset happens to be at +4 on scene 3. */
    const out = await onAScene(2)
    out.unit.sceneCheckSlow = 500
    out.unit.sceneHolds = 1.5
    out.H.log.length = 0
    out.button('Scene 3 level up').props.onPress()
    await out.draw({ blocks: OUTPUT, open: true })
    await out.wait(400)
    out.unit.scenes = { ...SCENES, 20: 4 }
    out.H.rig = { ...out.H.rig, preset: { number: 13 } }
    await out.draw({ blocks: OUTPUT, open: true })
    await out.draw({ blocks: OUTPUT, open: true })
    await out.wait(700)
    await out.draw({ blocks: OUTPUT, open: true })
    assert.deepEqual(out.errors, [], 'the last preset’s check spoke over the new one')
    assert.equal(sceneShown(out, 3), '+4.0 dB', 'the last preset’s check put its level on the new preset’s row')
  })

  test('volume: another preset whose read fails shows none of the last preset’s scene levels, and a press steps from nothing', async () => {
    const b = await onAScene(2)
    b.unit.readFails = true
    b.H.rig = { ...b.H.rig, preset: { number: 13 } }
    await b.draw({ blocks: OUTPUT, open: true })
    await b.draw({ blocks: OUTPUT, open: true })
    await b.draw({ blocks: OUTPUT, open: true })
    assert.deepEqual(b.errors, ['The unit didn’t answer.'])
    assert.equal(b.find((n) => said(n) === 'THIS SCENE'), null, 'the last preset’s scene level is drawn on this one')
    assert.equal(b.button('Scene 3 level up'), null)
  })

  test('volume: an account signed out with the pop-up open takes this scene’s row with it, and a press already in hand sends nothing', async () => {
    const b = await onAScene(2)
    const up = b.button('Scene 3 level up').props.onPress
    b.H.log.length = 0
    b.H.levels = false
    await b.draw({ blocks: OUTPUT, open: true })
    assert.equal(b.find((n) => said(n) === 'THIS SCENE'), null, 'the row is still up for an account the levels are closed to')
    up()
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(420)
    assert.deepEqual(b.sent(), [], 'a press went for an account the levels are closed to')
    assert.equal(b.told(), 0)
  })

  test('volume: a read that comes back while a scene press is still landing does not put the older level over it', async () => {
    const b = await onAScene(2)
    /* The write takes a moment to land, and the pop-up is closed and opened inside it: the read asks the unit, which still holds +3. */
    b.unit.slow = 100
    b.H.log.length = 0
    b.button('Scene 3 level up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    await b.draw({ blocks: OUTPUT, open: false })
    await b.draw({ blocks: OUTPUT, open: true })
    await b.draw({ blocks: OUTPUT, open: true })
    assert.ok(b.H.log.some((l) => l[0] === 'read'), 'the open did not read the block again')
    assert.equal(sceneShown(b, 3), '+4.0 dB', 'the read put scene 3’s older level over the press')
    await b.wait(520)
    assert.deepEqual(b.sent(), [['write', 46, 4, 20], ['confirmed', 46, 4, 20]])
  })

  test('volume: one scene level’s check at a time, and a check overtaken by a newer press says nothing of its own', async () => {
    /* A check that takes half a second, and a unit that holds +1.5 whatever is asked. */
    const b = await onAScene(2)
    b.unit.sceneCheckSlow = 500
    b.unit.sceneHolds = 1.5
    b.H.log.length = 0
    b.button('Scene 3 level up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(370)
    /* The first check is out; a second press, and its own wait runs out while the first is still out. */
    b.button('Scene 3 level up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(1400)
    await b.draw({ blocks: OUTPUT, open: true })
    const checks = b.H.log.filter((l) => l[0] === 'confirmed' || l[0] === 'checked')
    assert.deepEqual(checks, [['confirmed', 46, 4, 20], ['checked', 46, 4, 20], ['confirmed', 46, 5, 20], ['checked', 46, 5, 20]], 'two checks of scene 3’s level ran at once, or the second never ran')
    assert.deepEqual(b.errors, ['Scene 3’s level didn’t take. You asked for +5.0 dB; the unit says +1.5 dB.'], 'the check overtaken by the second press spoke, or the second did not')
    assert.equal(sceneShown(b, 3), '+1.5 dB')
  })

  test('scene levels, the rules on their own: a press from what is known, a whole dB, the floor and the top; Output 1 by its id', async () => {
    const s = await import('../mobile/src/lib/sceneLevel.js')
    const p = { id: 20, name: 'Scene 3 Level', min: -20, max: 20 }
    assert.equal(s.sceneNudged(3, p, 1), 4)
    assert.equal(s.sceneNudged(3, p, -1), 2)
    assert.equal(s.sceneNudged(2.3, p, 1), 3.5, 'a press does not land on the half dB')
    assert.equal(s.sceneNudged(19.6, p, 1), 20)
    assert.equal(s.sceneNudged(-19.6, p, -1), -20)
    for (const [from, d] of [[20, 1], [-20, -1], [null, 1], [undefined, -1], [NaN, 1], ['3', 1], [3, 0], [3, 2], [3, undefined]]) assert.equal(s.sceneNudged(from, p, d), null, `${from} ${d}`)
    assert.equal(s.sceneNudged(3, { id: 20, name: 'Scene 3 Level', min: 0, max: 0 }, 1), null, 'a level with no range is stepped')
    assert.equal(s.sceneNudged(3, { name: 'Scene 3 Level', min: -20, max: 20 }, 1), null, 'a level with no setting to write is stepped')
    /* By its name, the scene the unit says. */
    const named = [{ id: 12, name: 'Level', min: -80, max: 20 }, ...Array.from({ length: 8 }, (_, i) => ({ id: 18 + i, name: `Scene ${i + 1} Level`, min: -20, max: 20, value: i }))]
    for (let i = 0; i < 8; i++) assert.equal(s.sceneLevelParam(named, i).id, 18 + i)
    for (const i of [-1, 8, 2.5, null, undefined, '2']) assert.equal(s.sceneLevelParam(named, i), null, `scene ${i}`)
    assert.equal(s.sceneLevelParam(null, 2), null)
    /* Output 1: the lowest id of an Output block that has one, wherever it is listed. */
    const chain = [{ slug: 'amp', effectId: 58 }, { slug: 'output', effectId: 44 }, { slug: 'output' }, { slug: 'output', effectId: 42 }, { slug: 'output', effectId: 43 }]
    assert.equal(s.outputOne(chain).effectId, 42)
    assert.equal(s.outputOne([{ slug: 'output' }, { slug: 'output', effectId: 43 }]).effectId, 43)
    assert.equal(s.outputOne(null), undefined)
    assert.equal(s.volumeOutput(chain, true).effectId, 42)
    /* Closed: the first Output listed, as it always was, id or none. */
    assert.equal(s.volumeOutput(chain, false).effectId, 44)
    assert.equal(s.volumeOutput([{ slug: 'output' }, { slug: 'output', effectId: 43 }], false).effectId, undefined)
    for (const v of [undefined, 1, 'yes']) assert.equal(s.volumeOutput(chain, v).effectId, 44, `${v} opens Output 1`)
    assert.equal(s.volumeOutput(null, false), undefined)
  })

  test('volume: the metronome’s room is less this scene’s row where the row is drawn, and only there', async () => {
    const room = async (levels) => {
      const b = await onAScene(2, { levels })
      b.H.window = { width: 390, height: 844 }
      b.render({ blocks: OUTPUT, open: true })
      return b.find((n) => n.type === 'ScrollView').props.style.maxHeight
    }
    /* The bench's theme has every space 8 and TAP 44: the row is its gap, its heading's line, its gap and its buttons. */
    assert.equal((await room(false)) - (await room(true)), 8 + 16 + 8 + 44, 'the scene row takes room the metronome’s part still counts as its own')
  })

  test('volume: this bench catches the fault when it is put back', async () => {
    /*
     * A check that cannot fail is not a check. The landing is given back the
     * render it was made in, as it had it, and the same drag is run: the
     * bench has to see the error he saw, or nothing above proves anything.
     */
    const now = read('mobile/src/components/Volume.js')
    const fixed = [
      ['const { param: p, eid: block, present, onError: say } = live.current\n    const v = level.current', 'const { param: p } = live.current\n    const v = level.current'],
      ['if (!Number.isInteger(block)) {\n      noOutput(present, say)\n      return\n    }\n    const turn = settle.current.turn\n    try {', 'if (!Number.isInteger(eid)) {\n      noOutput(!!output, onError)\n      return\n    }\n    const turn = settle.current.turn\n    try {'],
      ['if (failed) say?.(failed.message)', 'if (failed) onError?.(failed.message)'],
      ['await setParamConfirmed(block, p.id, v, p, { still: wanted })', 'await setParamConfirmed(eid, p.id, v, p, { still: wanted })']
    ]
    let old = now
    for (const [is, was] of fixed) {
      assert.equal(old.split(is).length, 2, `the landing no longer reads “${is}”: this check puts the old line back by its text`)
      old = old.replace(is, was).replace(/\bsay\?\.\(\n/g, 'onError?.(\n').replace('say?.(err.message)', 'onError?.(err.message)')
    }
    const b = await bench(old)
    await b.open(OUTPUT)
    const slider = b.slider()
    slider.props.onPanResponderGrant()
    slider.props.onPanResponderMove({}, { dx: 30 })
    await b.draw({ blocks: OUTPUT, open: true })
    slider.props.onPanResponderRelease()
    await b.wait(20)
    assert.deepEqual(b.errors, [LOADING], 'the old landing ran clean on this bench, so the bench does not see what he saw')
    assert.deepEqual(b.sent(), [['write', 46, 10]], 'the old landing confirmed the level after all')
  })

  /*
   * AN AM4'S VOLUME (lib/am4-level, lib/am4Volume; his account until
   * lib/features AM4_VOLUME_FOR_EVERYONE). The pop-up is handed a stand-in
   * Output (block 42) where the hook says 'wire', and reads and writes it
   * by narrower rules than any other unit's slider. The chain is an AM4's
   * four slots: no Output block in it at all.
   */
  const AM4_SLOTS = [{ slug: 'drive', effectId: 0x76 }, { slug: 'amp', effectId: 0x3a }, { slug: 'delay', effectId: 0x46 }, { slug: 'reverb', effectId: 0x42 }]
  const onAm4 = async ({ level = 0, scenes = null, at = 12, sceneIndex = null, way = 'wire', lateWay = false, source } = {}) => {
    const b = await bench(source)
    b.H.rig = { deviceSlug: 'am4', preset: { number: at }, sceneIndex, sceneNames: [] }
    b.H.levels = true
    b.H.am4 = lateWay ? null : way
    b.unit.level = level
    b.unit.scenes = scenes
    b.unit.am4 = { at }
    b.noteWith = (words) => b.find((n) => n.type === 'Drawn' && n.props.tone === 'warn' && n.children.flat().join('').includes(words))
    b.opened = async () => {
      if (lateWay) {
        /* The top bar draws the pop-up before the unit is known to be an AM4: the handlers are that render's. */
        await b.draw({ blocks: [], open: false })
        b.H.am4 = way
      }
      await b.open(AM4_SLOTS)
      return b
    }
    return b
  }
  const am4Words = () => import('../mobile/src/lib/am4Volume.js')

  test('an AM4’s volume: with no Output block in its four slots, the pop-up reads register 42 and draws its Level; a drag goes to a tenth of a dB with the preset the level was read on, and lands once', async () => {
    const b = await (await onAm4({ level: 0 })).opened()
    assert.deepEqual(b.H.log.filter((l) => l[0] === 'read').map((l) => l[1]), [42], 'the AM4’s level was not read from its output register, once')
    const slider = b.slider()
    assert.ok(slider, 'no slider for an AM4 whose Level was read')
    assert.deepEqual([slider.props.accessibilityValue.min, slider.props.accessibilityValue.max, slider.props.accessibilityValue.now], [-20, 20, 0])
    /* A track 300 wide over 40 dB: 23.55 across is +3.14 dB, which is +3.1 to a tenth. */
    slider.props.onPanResponderGrant()
    slider.props.onPanResponderMove({}, { dx: 23.55 })
    slider.props.onPanResponderRelease()
    await b.wait(20)
    assert.deepEqual(b.errors, [])
    assert.deepEqual(b.sent(), [['write', 42, 3.1], ['confirmed', 42, 3.1]], 'the level did not go to a tenth, or did not land once')
    assert.deepEqual(b.H.log.filter((l) => l[0] === 'row'), [['row', 0, 12, -20, 20]], 'the write was not handed the row with the preset it was read on')
    assert.ok(b.told() > 0, 'Save was not told')
  })

  test('an AM4’s volume: a drag stops at -20 dB and nothing under it is ever sent; − stops there too, and + at +20', async () => {
    const b = await (await onAm4({ level: -18 })).opened()
    const slider = b.slider()
    slider.props.onPanResponderGrant()
    for (const dx of [-10, -100, -300, -3000]) slider.props.onPanResponderMove({}, { dx })
    slider.props.onPanResponderRelease()
    await b.wait(20)
    const values = b.H.log.filter((l) => l[0] === 'write' || l[0] === 'confirmed').map((l) => l[2])
    assert.ok(values.length > 0)
    assert.ok(values.every((v) => v >= -20 && v <= 20 && Math.round(v * 10) / 10 === v), `a level outside -20 to +20, or not a tenth, was sent: ${values}`)
    assert.equal(values[values.length - 1], -20)
    b.H.log.length = 0
    await b.draw({ blocks: AM4_SLOTS, open: true })
    b.button('Volume down').props.onPress()
    await b.wait(400)
    assert.deepEqual(b.sent(), [], 'a press of − at the floor sent something')
  })

  test('an AM4’s volume: a read that fails draws no slider and says why in its place, never as a fault over Play, and nothing can be sent', async () => {
    const { AM4_SILENT, AM4_MOVED } = await am4Words()
    for (const [fails, words] of [[Object.assign(new Error('The AM4 didn’t say its level. Try again.'), { status: 504 }), AM4_SILENT], [Object.assign(new Error('The AM4 changed preset while its level was read. Try again.'), { status: 409, am4Level: 'moved' }), AM4_MOVED], [Object.assign(new Error('The scene or preset changed before that was sent. Try it again.'), { status: 409 }), AM4_SILENT]]) {
      const b = await onAm4({ level: 0 })
      b.unit.am4.readFails = fails
      await b.opened()
      assert.equal(b.slider(), null, 'a slider with no level read')
      assert.ok(b.noteWith(words), `the pop-up does not say “${words}”`)
      assert.equal(b.noteWith('Use the knob on the unit'), null, 'an AM4 is told to use a knob it does not have')
      assert.deepEqual(b.errors, [], 'the failed read was said as a fault over Play')
      assert.equal(b.button('Volume up'), null)
      assert.deepEqual(b.sent(), [])
    }
  })

  test('an AM4’s volume: an answer with no Level (an empty list, or a scene’s level alone) draws no slider and no scene row, and says so', async () => {
    const { AM4_NONE_WIRE } = await am4Words()
    const b = await onAm4({ level: 0, sceneIndex: 0 })
    b.unit.am4.none = true
    await b.opened()
    assert.equal(b.slider(), null)
    assert.ok(b.noteWith(AM4_NONE_WIRE), 'the pop-up does not say the AM4 answered with no level')
    assert.deepEqual(b.errors, [])
    assert.deepEqual(b.sent(), [])
    /* A level-named setting that is not the Level is never taken for it (lib/volume outputLevelParam would): a scene's level alone draws no slider, and no row either. */
    const c = await onAm4({ level: 0, scenes: { 24: 3 }, sceneIndex: 0 })
    c.unit.am4.noLevel = true
    await c.opened()
    assert.equal(c.slider(), null, 'a scene’s level was taken for the AM4’s Level')
    assert.equal(c.button('Scene 1 level up'), null, 'a scene’s row with no Level read')
    assert.ok(c.noteWith(AM4_NONE_WIRE))
    /* And the writer itself holds an AM4's level to what may be sent, whatever handed it the value. */
    assert.match(read('mobile/src/components/Volume.js'), /if \(own\.current\.am4 && !am4Sends\(p, v\)\) return Promise\.resolve\(null\)\n      return setParam\(block, p\.id, v, p\)/)
  })

  test('an AM4’s volume through a computer: the same pop-up by the same rules; a computer app from before it is named and told to update, and the new engine’s own empty answer is not', async () => {
    const { AM4_NONE_WIRE, am4NoneComputer } = await am4Words()
    /* The new engine's rows are the wire's rows: the Level drawn, a press sent with the row it was read with. */
    const a = await onAm4({ level: 0, scenes: { 24: 1 }, sceneIndex: 0, way: 'computer' })
    a.H.computer = 'raspberry pi 3'
    await a.opened()
    assert.ok(a.slider(), 'no slider through a computer')
    a.button('Volume up').props.onPress()
    await a.wait(400)
    assert.ok(a.H.log.some((l) => l[0] === 'row' && l[1] === 0 && l[2] === 12 && l[3] === -20 && l[4] === 20), 'the press did not carry the row it was read with')
    assert.deepEqual(a.errors, [])
    /* An older computer app: no slider, no row, nothing sent, and the sentence names the computer and the version. */
    const b = await onAm4({ level: 0, scenes: { 24: 1 }, sceneIndex: 0, way: 'computer' })
    b.H.computer = 'raspberry pi 3'
    b.unit.am4.old = true
    await b.opened()
    assert.equal(b.slider(), null)
    assert.equal(b.button('Scene 1 level up'), null)
    assert.ok(b.noteWith(am4NoneComputer('raspberry pi 3')), 'the pop-up does not say which computer app to update')
    assert.ok(b.noteWith('Update the computer app to version 2.7.2 or later'))
    assert.equal(b.noteWith(AM4_NONE_WIRE), null, 'an old computer app was said as the AM4 answering with nothing')
    assert.deepEqual(b.errors, [])
    assert.deepEqual(b.sent(), [])
    /* With no name known, the sentence still stands. */
    const n = await onAm4({ way: 'computer' })
    n.unit.am4.old = true
    await n.opened()
    assert.ok(n.noteWith(am4NoneComputer(null)))
    /* The new engine's own empty answer (a Level that is not dB) is the AM4's, not a computer to update. */
    const c = await onAm4({ way: 'computer' })
    c.H.computer = 'raspberry pi 3'
    c.unit.am4.none = true
    await c.opened()
    assert.ok(c.noteWith(AM4_NONE_WIRE))
    assert.equal(c.noteWith('Update the computer app'), null)
    /* And over the wire that unmarked answer could only be the AM4's own: never a computer named. */
    const w = await onAm4({ way: 'wire' })
    w.H.computer = 'raspberry pi 3'
    w.unit.am4.old = true
    await w.opened()
    assert.ok(w.noteWith(AM4_NONE_WIRE))
    assert.equal(w.noteWith('Update the computer app'), null)
  })

  test('an AM4’s volume through a computer: the same preset loaded again drops the level and reads it afresh, with a press still waiting let go; over the wire the pop-up is as it was', async () => {
    const reads = (b) => b.H.log.filter((l) => l[0] === 'read' && l[1] === 42).length
    const again = async (b) => {
      await b.draw({ blocks: AM4_SLOTS, open: true })
      await b.draw({ blocks: AM4_SLOTS, open: true })
      await b.wait(10)
      await b.draw({ blocks: AM4_SLOTS, open: true })
    }
    const c = await (await onAm4({ level: 3, way: 'computer' })).opened()
    assert.equal(c.slider()?.props.accessibilityValue.now, 3)
    const before = reads(c)
    /* A press, and inside its wait the same preset is chosen again: the stored one is loaded, holding −6. */
    c.button('Volume up').props.onPress()
    await again(c)
    c.unit.level = -6
    c.H.rig = { ...c.H.rig, bufferRev: 1 }
    await again(c)
    assert.ok(reads(c) > before, 'the same preset loaded again was not read afresh through a computer')
    assert.equal(c.slider()?.props.accessibilityValue.now, -6, 'the level from before the load is still on the slider')
    await c.wait(420)
    assert.equal(c.H.log.some((l) => l[0] === 'confirmed' || l[0] === 'checked'), false, 'a press made before the load was confirmed after it')
    assert.equal(c.unit.level, -6)
    /* Over the wire the key is the unit and the preset, as it was: a load counted by the rig reads nothing more. */
    const w = await (await onAm4({ level: 3, way: 'wire' })).opened()
    const was = reads(w)
    w.H.rig = { ...w.H.rig, bufferRev: 1 }
    await again(w)
    assert.equal(reads(w), was, 'the wire’s pop-up read again on the rig’s load count')
  })

  test('an AM4’s volume: a level the AM4 holds under -20 dB is shown as it is with a line under the slider; a drag and − send nothing, and + brings it to -20', async () => {
    const { am4BelowFloor } = await am4Words()
    const b = await (await onAm4({ level: -32 })).opened()
    const slider = b.slider()
    assert.ok(slider, 'no slider for a level under the floor')
    assert.equal(slider.props.accessibilityValue.now, -32, 'the true level is not shown')
    assert.ok(b.noteWith(am4BelowFloor('−32.0 dB')), 'the line under the slider is missing')
    slider.props.onPanResponderGrant()
    slider.props.onPanResponderMove({}, { dx: 60 })
    slider.props.onPanResponderMove({}, { dx: -60 })
    slider.props.onPanResponderRelease()
    b.button('Volume down').props.onPress()
    await b.wait(400)
    assert.deepEqual(b.sent(), [], 'a drag or a − from under the floor sent a level')
    b.button('Volume up').props.onPress()
    await b.wait(400)
    assert.deepEqual(b.sent(), [['write', 42, -20], ['confirmed', 42, -20]], 'a + from under the floor did not go to -20, once')
    /* And no such line once the level is in range. */
    await b.draw({ blocks: AM4_SLOTS, open: true })
    assert.equal(b.noteWith('lower than this slider goes'), null)
  })

  test('an AM4’s volume: THIS SCENE moves the level of the scene the AM4 is on and no other, and a footswitch to another scene shows that scene’s own', async () => {
    const b = await (await onAm4({ level: 0, scenes: { 24: -1, 25: 2, 26: 4, 27: 6 }, sceneIndex: 2 })).opened()
    assert.equal(b.button('Scene 3 level').children.flat().join(''), '+4.0 dB')
    b.button('Scene 3 level up').props.onPress()
    await b.wait(400)
    assert.deepEqual(b.sent(), [['write', 42, 5, 26], ['confirmed', 42, 5, 26]], 'the press did not move scene 3’s level, setting 26, alone')
    b.H.rig = { ...b.H.rig, sceneIndex: 0 }
    await b.draw({ blocks: AM4_SLOTS, open: true })
    assert.equal(b.button('Scene 1 level').children.flat().join(''), '−1.0 dB')
    assert.equal(b.button('Scene 3 level'), null)
  })

  test('an AM4’s volume: a press still waiting when the preset changes is dropped, and the new preset’s level is read and shown', async () => {
    const b = await (await onAm4({ level: 0 })).opened()
    b.button('Volume up').props.onPress()
    b.H.rig = { ...b.H.rig, preset: { number: 13 } }
    b.unit.level = -6
    b.unit.am4.at = 13
    b.H.log.length = 0
    await b.draw({ blocks: AM4_SLOTS, open: true })
    await b.draw({ blocks: AM4_SLOTS, open: true })
    await b.wait(400)
    assert.deepEqual(b.H.log.filter((l) => l[0] === 'confirmed'), [], 'a press made on the last preset was confirmed on this one')
    assert.equal(b.slider().props.accessibilityValue.now, -6, 'the new preset’s level was not read and shown')
  })

  test('an AM4’s volume: a drag begun on one preset’s level sends nothing more once that level has been dropped and another read', async () => {
    const b = await (await onAm4({ level: 0 })).opened()
    const slider = b.slider()
    slider.props.onPanResponderGrant()
    slider.props.onPanResponderMove({}, { dx: 30 })
    await b.wait(5)
    b.H.rig = { ...b.H.rig, preset: { number: 13 } }
    b.unit.level = -6
    b.unit.am4.at = 13
    await b.draw({ blocks: AM4_SLOTS, open: true })
    await b.draw({ blocks: AM4_SLOTS, open: true })
    b.H.log.length = 0
    slider.props.onPanResponderMove({}, { dx: 60 })
    slider.props.onPanResponderMove({}, { dx: 90 })
    await b.wait(5)
    assert.deepEqual(b.H.log.filter((l) => l[0] === 'write'), [], 'a drag worked out from the last preset’s level was sent to this one')
    assert.equal(b.slider().props.accessibilityValue.now, -6, 'the thumb’s old value was drawn over the new preset’s level')
  })

  test('an AM4’s volume: an AM4 given up on for the connection is said as not answering (or refusing), never as having answered with something unreadable', async () => {
    const { AM4_GONE, AM4_REFUSED, AM4_NONE_WIRE } = await am4Words()
    for (const [gone, words] of [['gone', AM4_GONE], ['refused', AM4_REFUSED], [null, AM4_NONE_WIRE]]) {
      const b = await onAm4({ level: 0 })
      b.unit.am4.none = true
      b.unit.am4.gone = gone
      await b.opened()
      assert.equal(b.slider(), null)
      assert.ok(b.noteWith(words), `${gone}: the pop-up does not say “${words}”`)
      for (const other of [AM4_GONE, AM4_REFUSED, AM4_NONE_WIRE]) if (other !== words) assert.equal(b.noteWith(other), null, `${gone}: it also says “${other}”`)
      assert.deepEqual(b.errors, [])
      assert.deepEqual(b.sent(), [])
    }
  })

  test('an AM4’s volume: a write the wire refuses as another preset’s (409) drops the level; it is said once in the wire’s own words, and nothing more can be pressed', async () => {
    const { AM4_MOVED } = await am4Words()
    const words = 'The AM4’s level hasn’t been read on the preset it is on now. Nothing was changed. Tap Done, then the speaker, to read it again.'
    for (const where of ['writeFails', 'confirmFails']) {
      const b = await (await onAm4({ level: 0, scenes: { 24: 0 }, sceneIndex: 0 })).opened()
      const up = b.button('Volume up')
      const sceneUp = b.button('Scene 1 level up')
      b.unit.am4[where] = Object.assign(new Error(words), { status: 409, am4Level: 'unread' })
      up.props.onPress()
      await b.wait(400)
      await b.draw({ blocks: AM4_SLOTS, open: true })
      assert.equal(b.slider(), null, `${where}: the slider is still there after the wire refused the level as another preset’s`)
      assert.equal(b.button('Scene 1 level up'), null, `${where}: the scene’s row is still there`)
      assert.ok(b.noteWith(AM4_MOVED), `${where}: the pop-up does not say to read it again`)
      assert.deepEqual(b.errors, [words], `${where}: the refusal was not said once, in the wire’s own words`)
      /* Presses on what was drawn before it went send nothing. */
      b.unit.am4[where] = null
      b.H.log.length = 0
      up.props.onPress()
      sceneUp.props.onPress()
      await b.wait(400)
      assert.deepEqual(b.sent(), [], `${where}: a press after the level was dropped was sent`)
    }
    /*
     * A 409 THAT IS NOT THE WIRE'S WORD FOR ANOTHER PRESET drops nothing: the
     * scene or preset changed before a write was sent, another scene's level,
     * a capture going. Each is said as any failure is, and the level kept:
     * the next read decides. (An independent read: any 409 took the slider
     * away under "The AM4 changed preset", until the pop-up was opened again.)
     */
    for (const bare of ['The scene or preset changed before that was sent. Try it again.', 'The AM4 is on another scene now, so that scene’s level wasn’t sent.', 'The AM4 is taking a capture. Try again when it has finished.']) {
      for (const where of ['writeFails', 'confirmFails']) {
        const b = await (await onAm4({ level: 0, scenes: { 24: 0 }, sceneIndex: 0 })).opened()
        b.unit.am4[where] = Object.assign(new Error(bare), { status: 409 })
        b.button('Scene 1 level up').props.onPress()
        b.button('Volume up').props.onPress()
        await b.wait(450)
        await b.draw({ blocks: AM4_SLOTS, open: true })
        assert.ok(b.slider(), `${where}, “${bare}”: a 409 that names no other preset took the slider away`)
        assert.ok(b.button('Scene 1 level up'), `${where}: the scene’s row went`)
        assert.equal(b.noteWith(AM4_MOVED), null, `${where}: the pop-up says the AM4 changed preset, which nothing said`)
        assert.ok(b.errors.length >= 1 && b.errors.every((e) => e === bare), `${where}: said as ${JSON.stringify(b.errors)}`)
      }
    }
    /* Given up on for the connection, said by the wire on a write: the level goes, and the words are that it did not answer (or refused), never that it changed preset. */
    const { AM4_GONE, AM4_REFUSED } = await am4Words()
    for (const [kind, note] of [['gone', AM4_GONE], ['refused', AM4_REFUSED]]) {
      const g = await (await onAm4({ level: 0 })).opened()
      g.unit.am4.writeFails = Object.assign(new Error('The AM4 isn’t answering its level on this connection. Nothing was changed.'), { status: 409, am4Level: kind })
      g.button('Volume up').props.onPress()
      await g.wait(400)
      await g.draw({ blocks: AM4_SLOTS, open: true })
      assert.equal(g.slider(), null)
      assert.ok(g.noteWith(note), `${kind}: the pop-up does not say why there is no level`)
      assert.equal(g.noteWith(AM4_MOVED), null)
    }
    /* AND NEVER ON ANOTHER UNIT: an FM3's refused write, the wire's own word on it or not, is said and the slider kept. */
    for (const flag of [{}, { am4Level: 'unread' }, { am4Level: 'gone' }]) {
      for (const where of ['writeFails', 'holds']) {
        const f = await bench()
        f.H.levels = true
        await f.open(OUTPUT)
        if (where === 'writeFails') f.unit.writeFails = Object.assign(new Error('The scene or preset changed before that was sent. Try it again.'), { status: 409, ...flag })
        else f.unit.holds = 0.8
        f.button('Volume up').props.onPress()
        await f.wait(400)
        await f.draw({ blocks: OUTPUT, open: true })
        assert.ok(f.slider(), `an FM3’s slider went after a 409 (${JSON.stringify(flag)})`)
        assert.ok(f.button('Volume up'))
        f.unit.writeFails = null
      }
    }
    /* Two checks out together, each refused: said once, not once each. */
    const d = await (await onAm4({ level: 0, scenes: { 24: 0 }, sceneIndex: 0 })).opened()
    d.unit.slow = 30
    d.unit.am4.confirmFails = Object.assign(new Error(words), { status: 409, am4Level: 'unread' })
    d.button('Scene 1 level up').props.onPress()
    d.button('Volume up').props.onPress()
    await d.wait(500)
    assert.deepEqual(d.errors, [words], 'two refusals of one dropped level were each said')
    /* Any other failure is said and the level kept, as on every unit. */
    const c = await (await onAm4({ level: 0 })).opened()
    c.unit.am4.writeFails = Object.assign(new Error('The unit refused it.'), { status: 502 })
    c.button('Volume up').props.onPress()
    await c.wait(400)
    await c.draw({ blocks: AM4_SLOTS, open: true })
    assert.ok(c.slider(), 'a failure that is no 409 took the slider away')
  })

  test('an AM4’s volume: when it stops being offered with the pop-up open the slider goes and nothing more is sent; and a handler made before the unit was known to be an AM4 still takes the AM4’s rules', async () => {
    const b = await (await onAm4({ level: 0 })).opened()
    const up = b.button('Volume up')
    b.H.am4 = null
    await b.draw({ blocks: AM4_SLOTS, open: true })
    await b.draw({ blocks: AM4_SLOTS, open: true })
    assert.equal(b.slider(), null, 'the slider stayed after the AM4’s volume was shut')
    b.H.log.length = 0
    up.props.onPress()
    await b.wait(400)
    assert.deepEqual(b.sent(), [])
    /* Drawn first with no AM4 known (the top bar draws it at launch): the touch handler is that render's for good. */
    const late = await (await onAm4({ level: 0, lateWay: true })).opened()
    const slider = late.slider()
    slider.props.onPanResponderGrant()
    slider.props.onPanResponderMove({}, { dx: 23.55 })
    slider.props.onPanResponderRelease()
    await late.wait(20)
    assert.deepEqual(late.sent(), [['write', 42, 3.1], ['confirmed', 42, 3.1]], 'a handler from the first render did not take the AM4’s rules')
  })

  test('an AM4’s volume through a computer app that has SAID it is too old: the pop-up names the computer, its version and where the update is, asks the unit nothing, and never says to use a knob', async () => {
    /*
     * 9 December 2026, Justin's AM4 through a Raspberry Pi 3 on computer app
     * 2.5.5: "This unit's output block has no level this app can move. Use
     * the knob on the unit." The speaker is drawn while the computer's
     * version is not known (it arrives some seconds after the unit does),
     * the hook then says the volume is not offered, and the open pop-up fell
     * through to the other units' line.
     */
    const { am4OldComputer, am4NoneComputer } = await am4Words()
    const b = await onAm4({ way: 'computer' })
    b.H.am4 = null
    b.H.am4Shut = 'old'
    b.H.computer = 'raspberry pi 3'
    b.H.version = '2.5.5'
    await b.opened()
    assert.equal(b.slider(), null)
    assert.ok(b.noteWith(am4OldComputer('raspberry pi 3', '2.5.5')), 'the pop-up does not say which computer app is too old')
    assert.ok(b.noteWith('is version 2.5.5. The AM4’s volume needs version 2.7.2 or later'))
    /* On an iPad the page it names is the iPad's own. */
    b.H.page = 'iPad & computer'
    await b.draw({ blocks: AM4_SLOTS, open: true })
    assert.ok(b.noteWith(am4OldComputer('raspberry pi 3', '2.5.5', { page: 'iPad & computer' })), 'the pop-up names a Settings page this device does not have')
    assert.ok(b.noteWith('Settings → iPad & computer shows how its update is going.'))
    b.H.page = undefined
    await b.draw({ blocks: AM4_SLOTS, open: true })
    assert.ok(!b.find((n) => n.type === 'Drawn' && n.children.flat().join('').includes('Use the knob on the unit')), 'an AM4 was told to use a knob it does not have')
    assert.deepEqual(b.H.log.filter((l) => l[0] === 'read'), [], 'a computer app that said it is too old was asked for the level all the same')
    assert.deepEqual(b.sent(), [])
    assert.deepEqual(b.errors, [])

    /* THE MOMENT IT HAPPENED IN: opened while the version was not known (the way is the computer's, and it answers as an old one), and the version arrives with the pop-up open. */
    const c = await onAm4({ way: 'computer' })
    c.H.computer = 'raspberry pi 3'
    c.unit.am4.old = true
    await c.opened()
    assert.ok(c.noteWith(am4NoneComputer('raspberry pi 3')), 'before the version is known, the old computer app’s empty answer is not said')
    c.H.am4 = null
    c.H.am4Shut = 'old'
    c.H.version = '2.5.5'
    await c.draw({ blocks: AM4_SLOTS, open: true })
    assert.ok(c.noteWith(am4OldComputer('raspberry pi 3', '2.5.5')), 'the version arrived with the pop-up open, and it does not say so')
    assert.ok(!c.find((n) => n.type === 'Drawn' && n.children.flat().join('').includes('Use the knob on the unit')), 'the other units’ line came up on an AM4 when the version arrived')
    assert.equal(c.slider(), null)
    assert.deepEqual(c.sent(), [])

    /* A reason is only said where there is no way: with a way, the pop-up is the way's own, whatever the reason says. */
    const d = await onAm4({ level: 0, way: 'computer' })
    d.H.am4Shut = 'old'
    d.H.version = '2.5.5'
    await d.opened()
    assert.ok(d.slider(), 'a reason hid a level the way had read')

    /* And the order in the file: the reason is asked before the read's own line and the other units' line. */
    const src = read('mobile/src/components/Volume.js')
    assert.match(src, /\{am4Shut === 'old' && !am4 \? \(\n[^\n]*\n\s*<Note tone="warn">\{am4OldComputer\(am4Computer, am4Version, \{ page: am4VolumePage\(\) \}\)\}<\/Note>\n\s*\) : Number\.isInteger\(eid\) && reading \? \(/)
  })

  /*
   * WHAT THE POP-UP DOES WITH THE CHECK'S ANSWER, RUN ON THE REAL CHECK
   * (bench's `real`). An independent read of the `still` change, 9 December
   * 2026, found the stand-in could show none of this; each case here failed
   * on the pop-up as it was that day.
   */
  const realOn = async (source) => {
    const b = await bench(source, { real: true })
    return b
  }
  const press = async (b, label, blocks = OUTPUT) => {
    b.button(label).props.onPress()
    await b.draw({ blocks, open: true })
  }
  const results = (b) => b.H.log.filter((l) => l[0] === 'result')

  test('the real check under the pop-up: three presses of − while a check reads back say nothing, and the last level is the one checked', async () => {
    /* Justin's log, 9 December 2026: "asked 1.5, read 0.5 … read -0.5 … did not take", on an AM4 that had taken every press. */
    const b = await realOn()
    await b.open(OUTPUT)
    b.unit.readSlow = 150
    await press(b, 'Volume down')
    await b.wait(370)
    await press(b, 'Volume down')
    await b.wait(100)
    await press(b, 'Volume down')
    await b.wait(1500)
    await b.draw({ blocks: OUTPUT, open: true })
    assert.deepEqual(b.errors, [], 'a press made while a check read back was said as a miss')
    assert.equal(b.unit.level, -3)
    const last = results(b).at(-1)
    assert.equal(last[2], -3, 'the last level pressed was never checked')
    assert.equal(last[4].ok, true)
    assert.ok(!b.said().some((l) => /did not take|read 2 of 2/.test(l.join(' '))), 'a check that was let go of was logged as a miss, or read a second time')
    assert.ok(b.said().some((l) => /is no longer wanted/.test(l.join(' '))), 'the case itself: no check was let go of')
  })

  test('the real check under the pop-up: a press made while the landing waits for the writer is never followed by the OLD level', async () => {
    /* The unit went 1, 2, 1, 2 on two presses: the landing for +1 sent +1 again after the writer had sent +2. */
    const b = await realOn()
    await b.open(OUTPUT)
    b.H.log.length = 0
    b.unit.slow = 400
    await press(b, 'Volume up')
    await b.wait(370)
    await press(b, 'Volume up')
    await b.wait(3000)
    await b.draw({ blocks: OUTPUT, open: true })
    const wire = b.sent().map((l) => `${l[0]} ${l[2]}`)
    assert.deepEqual(wire, ['write 1', 'write 2', 'confirmed 2'], `the old level was sent again after the newer one had gone: ${wire.join(' -> ')}`)
    assert.equal(b.unit.level, 2)
    assert.deepEqual(b.errors, [])
    assert.equal(results(b).at(-1)[4].ok, true)
  })

  test('the real check under the pop-up: a level read again while its check waits is not said as "didn’t take", and the slider stays on the unit’s level', async () => {
    /* The watch's Next puts the next preset's number up and a unit that refuses it puts the old one back: the level is dropped and read again, the SAME number. */
    const flicker = async (b, blocks = OUTPUT, rig = b.H.rig) => {
      b.H.rig = { ...rig, preset: { number: rig.preset.number + 1 } }
      await b.draw({ blocks, open: true })
      b.H.rig = rig
      await b.draw({ blocks, open: true })
      await b.draw({ blocks, open: true })
      await b.wait(10)
      await b.draw({ blocks, open: true })
      await b.wait(800)
      await b.draw({ blocks, open: true })
    }
    /* The check's first read hears nothing, then the flicker. */
    const a = await realOn()
    await a.open(OUTPUT)
    a.unit.readAgainMs = 300
    a.unit.checkQuiet = 1
    await press(a, 'Volume up')
    await a.wait(370)
    await flicker(a)
    assert.equal(a.unit.level, 1, 'the case itself: the unit did not take the press')
    assert.deepEqual(a.errors, [], 'a check let go of because the level was read again was said as a miss')
    assert.ok(results(a).some((r) => r[4].superseded === true), 'the case itself: the check was not let go of')
    /* The first read is behind the unit (it answers the level from before the press), then the flicker: the slider is not moved onto that old number. */
    const c = await realOn()
    await c.open(OUTPUT)
    c.unit.readAgainMs = 300
    await press(c, 'Volume up')
    c.unit.holds = 0
    await c.wait(370)
    c.unit.holds = null
    await flicker(c)
    assert.equal(c.unit.level, 1)
    assert.deepEqual(c.errors, [])
    assert.equal(c.slider()?.props.accessibilityValue.now, 1, 'the slider was moved off the level the unit holds')
    /* An AM4 through a computer: the same preset counted as loaded again (the rig's bufferRev) while the check waits. */
    const d = await realOn()
    d.H.rig = { deviceSlug: 'am4', preset: { number: 5 }, bufferRev: 0 }
    d.H.am4 = 'computer'
    d.unit.am4 = { at: 5 }
    d.unit.level = 3
    await d.open(AM4_SLOTS)
    d.unit.readAgainMs = 300
    d.unit.checkQuiet = 1
    await press(d, 'Volume up', AM4_SLOTS)
    await d.wait(370)
    d.H.rig = { ...d.H.rig, bufferRev: 1 }
    await d.draw({ blocks: AM4_SLOTS, open: true })
    await d.draw({ blocks: AM4_SLOTS, open: true })
    await d.wait(10)
    await d.draw({ blocks: AM4_SLOTS, open: true })
    await d.wait(800)
    await d.draw({ blocks: AM4_SLOTS, open: true })
    assert.equal(d.unit.level, 4)
    assert.deepEqual(d.errors, [], 'an AM4’s check let go of by a reload was said as a miss')
  })

  test('the real check under the pop-up: Save is not told again when a check comes back on another preset, for the level or a scene’s', async () => {
    const b = await realOn()
    await b.open(OUTPUT)
    b.unit.readSlow = 200
    await press(b, 'Volume up')
    await b.wait(370)
    const told = b.told()
    assert.ok(told >= 1, 'the case itself: Save was not told at the press')
    b.unit.level = -6
    b.H.rig = { deviceSlug: 'fm3', preset: { number: 13 } }
    await b.draw({ blocks: OUTPUT, open: true })
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(900)
    await b.draw({ blocks: OUTPUT, open: true })
    assert.equal(b.told(), told, 'Save was lit on a preset nobody changed')
    assert.deepEqual(b.errors, [])
    /* A scene's level the same. */
    const s = await realOn()
    s.H.levels = true
    s.H.rig = { deviceSlug: 'fm9', preset: { number: 12 }, sceneIndex: 2, sceneNames: ['CLEAN', 'CRUNCH', 'LEAD'] }
    s.unit.scenes = { 18: 1, 19: 2, 20: 3, 21: 4, 22: 5, 23: 6, 24: 7, 25: 8 }
    await s.open(OUTPUT)
    s.unit.readSlow = 200
    s.button('Scene 3 level up').props.onPress()
    await s.draw({ blocks: OUTPUT, open: true })
    await s.wait(370)
    const toldScene = s.told()
    s.H.rig = { ...s.H.rig, preset: { number: 13 } }
    await s.draw({ blocks: OUTPUT, open: true })
    await s.draw({ blocks: OUTPUT, open: true })
    await s.wait(900)
    assert.equal(s.told(), toldScene, 'a scene level’s check lit Save on a preset nobody changed')
    assert.deepEqual(s.errors, [])
  })

  test('the real check under the pop-up: a scene level’s check let go of says nothing, and a newer press is the one checked', async () => {
    const b = await realOn()
    b.H.levels = true
    b.H.rig = { deviceSlug: 'fm9', preset: { number: 12 }, sceneIndex: 2, sceneNames: ['CLEAN', 'CRUNCH', 'LEAD'] }
    b.unit.scenes = { 18: 1, 19: 2, 20: 3, 21: 4, 22: 5, 23: 6, 24: 7, 25: 8 }
    await b.open(OUTPUT)
    /* The level read again while the check waits to read a second time. */
    b.unit.readAgainMs = 300
    b.unit.checkQuiet = 1
    b.button('Scene 3 level up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(370)
    b.H.rig = { ...b.H.rig, preset: { number: 13 } }
    await b.draw({ blocks: OUTPUT, open: true })
    b.H.rig = { ...b.H.rig, preset: { number: 12 } }
    await b.draw({ blocks: OUTPUT, open: true })
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(10)
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(800)
    assert.deepEqual(b.errors, [], 'the scene row said a check that was let go of as a miss')
    /* A newer press while its check reads back. */
    b.H.log.length = 0
    b.unit.readSlow = 150
    b.button('Scene 3 level up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(370)
    b.button('Scene 3 level up').props.onPress()
    await b.draw({ blocks: OUTPUT, open: true })
    await b.wait(1500)
    assert.deepEqual(b.errors, [])
    const last = results(b).at(-1)
    assert.equal(last[4].ok, true, 'the newest scene level was never checked')
    assert.equal(last[2], b.unit.scenes[20])
  })

  test('the real check under the pop-up runs every other case of this file the same', async () => {
    /* The bench with the real check is the same bench: a press, a drag and a miss come out as they do on the stand-in. */
    const b = await realOn()
    await b.open(OUTPUT)
    await press(b, 'Volume up')
    await b.wait(450)
    assert.deepEqual(b.sent().map((l) => `${l[0]} ${l[2]}`), ['write 1', 'confirmed 1'])
    assert.equal(b.told() >= 1, true)
    assert.deepEqual(b.errors, [])
    /* A unit that holds another number is still said, with the number. */
    b.unit.holds = -4
    await press(b, 'Volume up')
    await b.wait(900)
    assert.equal(b.errors.length, 1)
    assert.match(b.errors[0], /^The volume didn’t take\. You asked for \+2\.0 dB; the unit says −4\.0 dB\.$/)
  })

  test('an AM4’s volume: with it not offered, an AM4’s pop-up is what it always was, and every other unit’s is untouched by the hook', async () => {
    const b = await bench()
    b.H.rig = { deviceSlug: 'am4', preset: { number: 12 } }
    await b.open(AM4_SLOTS)
    assert.equal(b.slider(), null)
    assert.deepEqual(b.H.log.filter((l) => l[0] === 'read'), [], 'an AM4 with no volume offered was asked for a level')
    assert.ok(b.find((n) => n.type === 'Drawn' && n.children.flat().join('').includes('Use the knob on the unit')), 'the old line is gone for an account the volume is shut for')
    /* The pinned lines the AM4's path sits beside. */
    const src = read('mobile/src/components/Volume.js')
    assert.match(src, /const am4 = useAm4VolumeWay\(\)\n  const output = volumeTarget\(blocks, levels, am4\)\n  const eid = idOf\(output\)\n/)
    assert.match(src, /own\.current = \{ am4: !!am4 \}/)
    assert.doesNotMatch(src.slice(src.indexOf('PanResponder.create('), src.indexOf('const land = async')), /[^.\w]am4 \?|\(am4\b|!am4\b/, 'the touch handler reads the AM4’s flag from the render it was made in')
  })
}

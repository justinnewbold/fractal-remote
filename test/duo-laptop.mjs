/*
 * LAPTOP MODE ON THE iPHONE DUO (mobile/src/lib/duoLaptop.js, components/
 * LaptopView.js, App.js, screens/Stage.js): half folded and standing up,
 * the top screen is for reading and the bottom one for pressing.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ')
const flat = (src) => code(src).replace(/\s+/g, ' ')
const VIEW = 'stageview'

export function run(test) {
  const rules = () => import('../mobile/src/lib/duoLaptop.js')
  /* A reading as the phone sends it, by his own logs: the fold across the window, 40 tall. */
  const across = (angle, status = 'partiallyOpen') => ({ hinge: { status, angle }, fold: { x: 0, y: 456, width: 669, height: 40, active: true } })

  test('Laptop mode: the hinges his Duo reported are laptops; flat, shut, held like a book and unread are not', async () => {
    const r = await rules()
    for (const a of [91, 105, 117]) assert.equal(r.laptopFolded(across(a)), true, `${a} degrees`)
    assert.equal(r.laptopFolded(across(180, 'fullyOpen')), false)
    assert.equal(r.laptopFolded(across(175)), false, 'nearly flat is propped up')
    assert.equal(r.laptopFolded(across(20)), false, 'nearly shut is propped up')
    assert.equal(r.laptopFolded(across(0, 'closed')), false)
    assert.equal(r.laptopFolded({ hinge: { status: 'partiallyOpen', angle: 100 }, fold: { x: 456, y: 0, width: 40, height: 669 } }), false, 'half open like a book is a laptop')
    for (const none of [null, undefined, {}, { hinge: null, fold: null }, { hinge: { status: 'partiallyOpen', angle: 100 } }, { hinge: { status: 'partiallyOpen' }, fold: { width: 2, height: 1 } }]) assert.equal(r.laptopFolded(none), false)
    /* Once up, a screen tipped a little further does not drop it. */
    assert.equal(r.laptopFolded(across(150)), false)
    assert.equal(r.laptopFolded(across(150), true), true)
    assert.equal(r.laptopFolded(across(165), true), false)
  })

  test('Laptop mode: opening the phone past every angle says nothing; standing there does, once; and it is let go of the same way', async () => {
    const r = await rules()
    const said = []
    let due = null
    const w = r.laptopWatch({ onFolded: (v) => said.push(v), later: (f, ms) => (assert.equal(ms, r.LAPTOP_SETTLE_MS), (due = f), 1), cancel: () => (due = null) })
    for (const a of [30, 60, 100, 140, 170]) w.seen(across(a))
    assert.equal(due, null, 'swept past and still waiting to say yes')
    w.seen(across(110))
    w.seen(across(112))
    due()
    assert.deepEqual(said, [true])
    w.seen(across(118))
    assert.equal(due === null || said.length === 1, true)
    w.seen(across(180, 'fullyOpen'))
    w.seen(across(110))
    assert.equal(due, null, 'a moment’s wrong reading was not let go of')
    w.seen(across(180, 'fullyOpen'))
    due()
    assert.deepEqual(said, [true, false])
    w.seen(across(100))
    w.stop()
    assert.equal(due, null, 'the timer outlives the watch')
  })

  /* App's own loop: ask, go where it says, ask again until it stays. */
  const app = (r, over = {}) => {
    const a = { screen: 'stage', up: false, tool: null, lent: null, full: false, ready: true, held: false, wide: true, was: r.LAPTOP_REST, shrunk: null, ...over }
    const TOOLS = ['edit', 'setlists', 'presets', 'tuner', 'notes']
    a.draw = (next = {}) => {
      Object.assign(a, next)
      for (let i = 0; i < 6; i++) {
        a.tool = a.wide && TOOLS.includes(a.screen) ? a.screen : null
        const g = r.laptopNext({ was: a.was, up: a.up, view: VIEW, screen: a.screen, tool: a.tool, lent: a.lent, full: a.full, ready: a.ready, held: a.held, wide: a.wide })
        a.was = g.next
        if (g.keep) a.shrunk = g.keep
        if (!g.screen || g.screen === a.screen) return a.screen
        a.screen = g.screen
      }
      throw new Error('Laptop mode never settles')
    }
    a.draw()
    return a
  }

  test('Laptop mode: propped up on Play it comes up, and opened flat puts back what was there', async () => {
    const r = await rules()
    let a = app(r)
    assert.equal(a.draw({ up: true }), VIEW)
    assert.equal(a.draw(), VIEW)
    assert.equal(a.draw({ up: false }), 'stage')
    /* With Edit beside Play: put away while it stands, back when flat. */
    a = app(r, { screen: 'edit' })
    assert.equal(a.draw({ up: true }), VIEW)
    assert.equal(a.draw({ up: false }), 'edit')
    /* Shut instead: Play on the outside screen, Edit kept for when it is wide again. */
    a = app(r, { screen: 'edit' })
    a.draw({ up: true })
    assert.equal(a.draw({ up: false, wide: false }), 'stage')
    assert.equal(a.shrunk, 'edit')
    /* With the tuner in the side: what the tuner had borrowed is what comes back. */
    a = app(r, { screen: 'tuner', lent: 'setlists' })
    assert.equal(a.draw({ up: true }), VIEW)
    assert.equal(a.draw({ up: false }), 'setlists')
  })

  test('Laptop mode: never over a tool filling the window, a block’s knobs, Settings, or before Play is there', async () => {
    const r = await rules()
    assert.equal(app(r, { screen: 'edit', full: true }).draw({ up: true }), 'edit')
    assert.equal(app(r, { held: true }).draw({ up: true }), 'stage')
    const s = app(r, { screen: 'settings' })
    assert.equal(s.draw({ up: true }), 'settings')
    assert.equal(s.draw({ screen: 'stage' }), VIEW, 'back on Play with the phone standing')
    const w = app(r, { ready: false })
    assert.equal(w.draw({ up: true }), 'stage')
    assert.equal(w.draw({ ready: true }), VIEW)
    /* The unit goes: Play's waiting screen gets its place, and Laptop mode comes back with the unit. */
    assert.equal(w.draw({ ready: false }), 'stage')
    assert.equal(w.draw({ ready: true }), VIEW)
  })

  test('Laptop mode: Done leaves Play alone until it is propped up again; Edit from it comes back to it; Stage view by hand stays by hand', async () => {
    const r = await rules()
    let a = app(r)
    a.draw({ up: true })
    assert.equal(a.draw({ screen: 'stage' }), 'stage', 'Done brought it straight back')
    assert.equal(a.draw({ screen: 'settings' }), 'settings')
    assert.equal(a.draw({ screen: 'stage' }), 'stage', 'it came back by itself after Done')
    a.draw({ up: false })
    assert.equal(a.draw({ up: true }), VIEW, 'propped up again it does not come')
    /* Edit opened from it is left alone, and closing Edit is Laptop mode again. */
    a = app(r, { screen: 'setlists' })
    a.draw({ up: true })
    assert.equal(a.draw({ screen: 'edit' }), 'edit')
    assert.equal(a.draw({ screen: 'stage' }), VIEW)
    assert.equal(a.draw({ up: false }), 'stage', 'Setlists came back over a side the player had since closed')
    /* Opened flat with Edit up: Edit stays. */
    a = app(r)
    a.draw({ up: true })
    a.draw({ screen: 'edit' })
    assert.equal(a.draw({ up: false }), 'edit')
    /* Stage view opened by hand, before or after Done, is still up when the phone is flat. */
    a = app(r, { screen: VIEW })
    assert.equal(a.draw({ up: true }), VIEW)
    assert.equal(a.draw({ up: false }), VIEW)
    a = app(r)
    a.draw({ up: true })
    a.draw({ screen: 'stage' })
    assert.equal(a.draw({ screen: VIEW }), VIEW)
    assert.equal(a.draw({ up: false }), VIEW)
  })

  test('Laptop mode: on the Duo’s bottom screen every real preset fits, with tiles a finger can hit', async () => {
    const r = await rules()
    /* The bottom screen by his Duo's numbers: 637 across inside the padding, about 395 tall. */
    for (const height of [380, 395, 410])
      for (const [scenes, pedals] of [[4, 4], [4, 2], [8, 8], [8, 12], [8, 13], [8, 18], [8, 24], [8, 0], [0, 6], [4, 1]]) {
        const p = r.laptopPlan({ width: 637, height, scenes, pedals })
        const say = `${scenes} and ${pedals} in ${height}`
        assert.equal(p.scrolls, false, say)
        const rows = p.scenes.rows + p.pedals.rows
        const parts = (scenes ? 1 : 0) + (pedals ? 1 : 0)
        const used = rows * p.tall + (Math.max(0, p.scenes.rows - 1) + Math.max(0, p.pedals.rows - 1)) * r.LAPTOP_GAP + parts * r.LAPTOP_BETWEEN + r.LAPTOP_FOOT
        assert.ok(used <= height, `${say} is ${used} tall`)
        assert.ok(p.tall >= r.LAPTOP_TILE.tall && p.tall <= r.LAPTOP_TILE.most, say)
        for (const [one, n] of [[p.scenes, scenes], [p.pedals, pedals]]) {
          if (!n) continue
          assert.ok(one.wide >= r.LAPTOP_TILE.wide, say)
          assert.ok(one.cols * one.wide + (one.cols - 1) * r.LAPTOP_GAP <= 637, `${say} runs off the side`)
          assert.ok(one.cols * one.rows >= n, `${say} leaves one out`)
        }
      }
    /* His FM3 pictures: eight scenes four across, twelve pedals six across. */
    const fm3 = r.laptopPlan({ width: 637, height: 395, scenes: 8, pedals: 12 })
    assert.deepEqual([fm3.scenes.cols, fm3.pedals.cols], [4, 6])
    assert.equal(r.laptopPlan({ width: 637, height: 120, scenes: 8, pedals: 12 }).scrolls, true)
    assert.equal(r.laptopPlan({ width: 0, height: 0, scenes: 8, pedals: 12 }), null)
  })

  test('Laptop mode is his account’s, with a switch of its own, listens to the fold only then, and presses only Play’s own buttons', () => {
    const app = flat(read('mobile/App.js'))
    assert.match(app, /const laptopFold = useLaptopFold\(sidesAdmin && stageViewAllowed && loadDuoExtra\('laptop', sync\)\)/)
    assert.match(app, /const laptopUp = laptopFold && duoUprightHere\(frame \|\| \{\}\)/)
    assert.match(app, /ready: turnsInApp && !settling, held: blockAt !== null, wide \}\)/)
    assert.match(app, /tool: twoSidesUp \? sideTool : null, lent: tunerLent\.current, full: sideFull,/)
    assert.match(app, /if \(laptopGoes\.keep\) shrunk\.current = laptopGoes\.keep if \(laptopGoes\.screen && laptopGoes\.screen !== screen\) setScreen\(laptopGoes\.screen\)/)
    assert.match(app, /laptop=\{laptopUp\}/)
    const here = flat(read('mobile/src/lib/duoLaptopHere.js'))
    assert.match(here, /if \(!on\) \{ setFolded\(false\) return undefined \}/)
    assert.match(here, /return on && folded/)
    const stage = flat(read('mobile/src/screens/Stage.js'))
    assert.match(stage, /laptop = false,/)
    assert.match(stage, /\{stageView && laptop \? \( <LaptopView /)
    assert.match(stage, /scenes=\{sceneTiles\} pedals=\{chainNow\.elsewhere \? \[\] : looperPedal \? \[\.\.\.pedalTiles, looperPedal\] : pedalTiles\}/)
    /* The page draws those very tiles. */
    assert.match(stage, /\{sceneTiles\} <\/View>/)
    assert.match(stage, /\) : pedalTiles\}/)
    const view = code(read('mobile/src/components/LaptopView.js'))
    assert.doesNotMatch(view, /useRig|writeScene|writeTuner|writeBypass|loadPreset|lib\/rig|lib\/relay'|fetch\(/, 'Laptop mode reaches for the rig itself')
    assert.match(flat(view), /stackSplit\(\{ screen: screenTall, top, height: room\.height, band: LAPTOP_BAND \}\)/)
  })
}

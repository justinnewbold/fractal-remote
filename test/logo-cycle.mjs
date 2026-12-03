/**
 * The Axe-Fx III's name in slowly changing colours on its card in Which unit
 * (mobile/src/lib/logoCycle.js, components/CycleName.js).
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

export function run(test) {
  test('logo cycle: only an Axe-Fx III’s name wears it, one colour at a time round the wheel with no jump, slowly', async () => {
    const c = await import('../mobile/src/lib/logoCycle.js')
    for (const yes of ['Axe-Fx III', 'axe-fx iii', 'Axe-Fx III Mark II', 'AxeFx 3']) assert.equal(c.cyclesFor(yes), true, yes)
    for (const no of ['FM3', 'FM9', 'AM4', 'VP4', 'Axe-Fx II', 'Axe-Fx II XL+', 'No unit plugged in', 'raspberry pi 5', '', null]) assert.equal(c.cyclesFor(no), false, String(no))
    assert.ok(c.CYCLE_MS >= 15000, 'the colours go round faster than "slow"')
    const { inputRange, outputRange } = c.cycleStops()
    assert.equal(inputRange.length, outputRange.length)
    assert.equal(inputRange[0], 0)
    assert.equal(inputRange.at(-1), 1)
    for (let i = 1; i < inputRange.length; i++) assert.ok(inputRange[i] > inputRange[i - 1])
    assert.equal(outputRange[0], outputRange.at(-1), 'the loop jumps where it starts again')
    assert.ok(new Set(outputRange.slice(0, -1)).size === outputRange.length - 1, 'two stops are the same colour')
    for (const col of outputRange) {
      const m = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(col)
      assert.ok(m, col)
      /* Bright enough to read on the dark card: no stop near black. */
      assert.ok(Math.max(+m[1], +m[2], +m[3]) >= 200, `${col} is too dark to read`)
    }
    assert.equal(c.hueColor(0), c.hueColor(360))
  })

  test('logo cycle: every account’s since 2.6.8, still where the device asks for less motion, and the card draws its name through it', () => {
    assert.match(read('mobile/src/lib/features.js'), /export const AX3_NAME_COLORS_FOR_EVERYONE = true\n/)
    const comp = read('mobile/src/components/CycleName.js')
    assert.match(comp, /return AX3_NAME_COLORS_FOR_EVERYONE \|\| his/)
    assert.match(comp, /const on = open && !still && cyclesFor\(label\)/)
    assert.match(comp, /isReduceMotionEnabled/)
    assert.match(comp, /if \(!on\) return <Text \{\.\.\.rest\} style=\{style\}>\{label\}<\/Text>/)
    /* Moved on a fifth of a second at a time, never drawn every frame from JavaScript (the pill is on every screen), and still while the app is not in front. */
    assert.doesNotMatch(comp, /Animated|useNativeDriver|requestAnimationFrame/, 'the name is animated every frame again, on the thread that times the click')
    assert.match(comp, /const id = setInterval\(\(\) => setMs\(Date\.now\(\)\), STEP_MS\)/)
    assert.match(comp, /const going = on && front/)
    assert.match(comp, /AppState\.addEventListener\?\.\('change', \(s\) => setFront\(s === 'active'\)\)/)
    assert.match(comp, /const ms = useTurnClock\(on\)\n\s*const dark = isDark\(\)/)
    assert.match(comp, /const on = open && !still && cyclesFor\(label\)\n\s*const ms = useTurnClock\(on\)/)
    assert.match(read('mobile/src/components/UnitCard.js'), /<CycleName label=\{card\.label\} style=\{\{ color: color\.silk, fontSize: 19, fontWeight: '700' \}\} \/>/)
    /* And the top bar's pill, beside Live, on one line. */
    assert.match(read('mobile/src/components/TopBar.js'), /<CycleName label=\{pill\.unit\} numberOfLines=\{1\} style=/)
    assert.match(read('mobile/src/components/CycleName.js'), /return <Text \{\.\.\.rest\} style=\{\[style, \{ color: colorAt\(ms, \{ light: !isDark\(\) \}\) \}\]\}>\{label\}<\/Text>/)
    /* The app's own type: no picture of anybody's logo comes with it. */
    assert.doesNotMatch(comp, /Image|\.png|\.svg/)
  })

  test('logo cycle: an Axe-Fx III’s tab among the units wears the same colours, bright unlit and deep on a lit tab, and no other tab does', async () => {
    const c = await import('../mobile/src/lib/logoCycle.js')
    assert.ok(c.STEP_MS >= 100 && c.STEP_MS <= 500)
    assert.equal(c.colorAt(0), c.hueColor(0))
    assert.equal(c.colorAt(c.CYCLE_MS), c.colorAt(0), 'the colour jumps where the turn starts again')
    assert.equal(c.colorAt(c.CYCLE_MS / 2), c.hueColor(180))
    /* On a lit (amber) tab the words are deep, so they read: no channel near white. */
    for (let ms = 0; ms < c.CYCLE_MS; ms += 1000) {
      const m = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(c.colorAt(ms, { lit: true }))
      assert.ok(m && Math.max(+m[1], +m[2], +m[3]) <= 120, `${ms}: too pale for a lit tab`)
      assert.notEqual(c.colorAt(ms, { lit: true }), c.colorAt(ms))
    }
    const tabs = read('mobile/src/components/Tabs.js')
    assert.match(tabs, /const hue = useCycleInk\(items\.some\(\(it\) => cyclesFor\(it\.label\)\)\)/)
    const comp = read('mobile/src/components/CycleName.js')
    assert.match(comp, /const on = Boolean\(wanted\) && open && !still/)
    /* On the light theme a lit tab keeps its own ink: its amber is dark there (#a8650a), and a deep colour on it reads at about 1:1. */
    assert.match(comp, /return on \? \{ ink: colorAt\(ms, \{ light: !dark \}\), lit: dark \? colorAt\(ms, \{ lit: true \}\) : null \} : null/)
    assert.match(comp, /return \(\) => clearInterval\(id\)/)
    /* Press keeps its own colour while disabled, and its unlit rule is as it was. */
    const press = read('mobile/src/components/Press.js')
    assert.match(press, /color: inkOn && on && !disabled \? inkOn : wordInk,/)
    /* The Bluetooth page's unit is named as the card's is. */
    assert.match(read('mobile/src/lib/bleWire.js'), /\{ key: 'axefx3', name: 'Axe-Fx III' \}/)
    assert.equal(c.cyclesFor('Axe-Fx III'), true)
  })

  test('logo cycle: on the light theme the name is drawn deep, and reads at 4.5:1 on its card, its page and a pressed row at every colour', async () => {
    const c = await import('../mobile/src/lib/logoCycle.js')
    const linear = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    const lum = ([r, g, b]) => 0.2126 * linear(r / 255) + 0.7152 * linear(g / 255) + 0.0722 * linear(b / 255)
    const rgb = (s) => /^rgb\((\d+), (\d+), (\d+)\)$/.exec(s).slice(1).map(Number)
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
    const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)
    /* The light theme's panel, page and pressed row (mobile/src/lib/theme.js LIGHT), read from the file so a new shade is measured too. */
    const theme = read('mobile/src/lib/theme.js')
    const light = /const LIGHT = \{([^]*?)\n\}/.exec(theme)[1]
    const grounds = ['panel', 'chassis', 'panelHi'].map((k) => new RegExp(`\\b${k}: '(#[0-9a-f]{6})'`).exec(light)[1])
    assert.equal(grounds.length, 3)
    for (let ms = 0; ms < c.CYCLE_MS; ms += 250) {
      for (const g of grounds) {
        const r = ratio(rgb(c.colorAt(ms, { light: true })), hex(g))
        assert.ok(r >= 4.5, `${ms} ms on ${g}: ${r.toFixed(2)}:1, too faint to read on the light theme`)
      }
    }
    /* And the name itself is drawn with those colours there. */
    const comp = read('mobile/src/components/CycleName.js')
    assert.match(comp, /color: colorAt\(ms, \{ light: !isDark\(\) \}\)/, 'the name keeps its bright colours on the light theme')
    /* A LIT tab on the light theme is left its own ink: no turning colour reads on that theme's dark amber. */
    const amber = /\bsignal: '(#[0-9a-f]{6})'/.exec(light)[1]
    assert.ok(ratio(rgb(c.colorAt(c.CYCLE_MS / 6, { lit: true })), hex(amber)) < 3, 'the deep colours read on the light amber after all: then a lit tab could wear them')
    /* The dark theme's are as they were. */
    assert.equal(c.colorAt(0), c.hueColor(0))
    assert.equal(c.colorAt(0, { light: true }), c.colorAt(0, { lit: true }))
  })
}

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

  test('logo cycle: his account only until the switch, still where the device asks for less motion, and the card draws its name through it', () => {
    assert.match(read('mobile/src/lib/features.js'), /export const AX3_NAME_COLORS_FOR_EVERYONE = (false|true)\n/)
    const comp = read('mobile/src/components/CycleName.js')
    assert.match(comp, /return AX3_NAME_COLORS_FOR_EVERYONE \|\| his/)
    assert.match(comp, /const on = open && !still && cyclesFor\(label\)/)
    assert.match(comp, /isReduceMotionEnabled/)
    assert.match(comp, /if \(!on\) return <Text style=\{style\}>\{label\}<\/Text>/)
    assert.match(comp, /useNativeDriver: false/)
    assert.match(read('mobile/src/components/UnitCard.js'), /<CycleName label=\{card\.label\} style=\{\{ color: color\.silk, fontSize: 19, fontWeight: '700' \}\} \/>/)
    /* The app's own type: no picture of anybody's logo comes with it. */
    assert.doesNotMatch(comp, /Image|\.png|\.svg/)
  })
}

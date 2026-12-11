/*
 * A tap on "Chain", on Play, opens the chain editor (lib/chainTap): where the
 * heading is a button, the ask Play leaves for Edit, and the wiring in Play,
 * the app and Edit.
 *
 * "On the play screen where it says chains, make it so that if you tap that,
 * it brings up the actual chain and edit. So you can edit the chain directly
 * from that." (Justin, 11 December 2026.)
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ')
const flat = (src) => code(src).replace(/\s+/g, ' ')

export async function run(test) {
  const t = await import('../mobile/src/lib/chainTap.js')
  const w = await import('../mobile/src/lib/chainOnWire.js')

  test('chain tap: the heading is a button exactly where Edit offers its chain editor, and only where Play has an Edit to open', () => {
    const computer = { opens: true, vp4: false, viaBle: false, caps: {}, elsewhere: false }
    assert.equal(t.chainTapHere(computer), true)
    /* No Edit to open (a VP4's Play, Edit shut over Bluetooth on an old copy): the plain word. */
    assert.equal(t.chainTapHere({ ...computer, opens: false }), false)
    assert.equal(t.chainTapHere({ ...computer, opens: null }), false)
    assert.equal(t.chainTapHere({ ...computer, opens: 'yes' }), false, 'anything but a plain yes opened it')
    /* Never a VP4, and never over another preset's chain. */
    assert.equal(t.chainTapHere({ ...computer, vp4: true }), false)
    assert.equal(t.chainTapHere({ ...computer, elsewhere: true }), false)
    /* Over Bluetooth or a USB cable: only where the wire answers the editor. */
    assert.equal(t.chainTapHere({ ...computer, viaBle: true }), false)
    assert.equal(t.chainTapHere({ ...computer, viaBle: true, caps: { chainEditor: false } }), false)
    assert.equal(t.chainTapHere({ ...computer, viaBle: true, caps: { gridEdit: true } }), false, 'Quick build’s word opened the editor')
    assert.equal(t.chainTapHere({ ...computer, viaBle: true, caps: { chainEditor: true } }), true)
    assert.equal(t.chainTapHere(), false)
    /* And it is Edit's own rule, asked whole, for every mix of the four. */
    for (const vp4 of [false, true])
      for (const viaBle of [false, true])
        for (const elsewhere of [false, true])
          for (const caps of [null, {}, { chainEditor: true }, { chainEditor: false }]) {
            const asks = { vp4, viaBle, caps, elsewhere }
            assert.equal(t.chainTapHere({ opens: true, ...asks }), w.chainEditorHere(asks), `the heading and Edit’s own row disagree for ${JSON.stringify(asks)}`)
            assert.equal(t.chainTapHere({ opens: false, ...asks }), false)
          }
  })

  test('chain tap: hardly any of the tap is taken under the word, where the pedals are', () => {
    const s = t.CHAIN_TAP_SLOP
    assert.deepEqual(Object.keys(s).sort(), ['bottom', 'left', 'right', 'top'])
    for (const k of Object.keys(s)) assert.ok(Number.isInteger(s[k]) && s[k] >= 0, `${k} is no whole number of points`)
    /* The pedals start eight points under the heading (theme space.sm): a thumb just over a pedal is never a trip to Edit. */
    assert.ok(s.bottom <= 4, 'the heading takes taps down towards the pedals')
    assert.ok(s.top >= 8 && s.left >= 8 && s.right >= 8, 'the word is as small a target as its own letters')
    assert.ok(s.top <= 16, 'the heading takes taps up into the scenes over it')
  })

  test('chain tap: the ask is taken once, by Edit, and is too old after ten seconds', () => {
    /* Nothing asked: nothing to take. */
    t.takeChainAsk(0)
    assert.equal(t.takeChainAsk(1000), false)
    assert.equal(t.chainAskWaiting(1000), false)
    /* Asked, and taken once. */
    t.askChainEditor(5000)
    assert.equal(t.chainAskWaiting(5001), true)
    assert.equal(t.takeChainAsk(5400), true)
    assert.equal(t.takeChainAsk(5401), false, 'the same ask opened the editor twice')
    assert.equal(t.chainAskWaiting(5402), false)
    /* Ten seconds, to the millisecond, and not one more. */
    assert.equal(t.CHAIN_ASK_FOR_MS, 10000)
    t.askChainEditor(20000)
    assert.equal(t.chainAskWaiting(30000), true)
    assert.equal(t.takeChainAsk(30000), true)
    t.askChainEditor(20000)
    assert.equal(t.chainAskWaiting(30001), false)
    assert.equal(t.takeChainAsk(30001), false, 'a tap long ago opened the editor by itself')
    /* An old ask is gone once looked at: it is not there for a later, luckier clock. */
    assert.equal(t.takeChainAsk(20001), false)
    /* A clock that went backwards is no fresh ask. */
    t.askChainEditor(50000)
    assert.equal(t.takeChainAsk(40000), false)
    /* Looking is not taking. */
    t.askChainEditor(60000)
    assert.equal(t.chainAskWaiting(60001), true)
    assert.equal(t.chainAskWaiting(60002), true)
    assert.equal(t.takeChainAsk(60003), true)
    /* A newer tap replaces an older one: one editor, counted from the last tap. */
    t.askChainEditor(70000)
    t.askChainEditor(79000)
    assert.equal(t.takeChainAsk(88000), true)
    assert.equal(t.takeChainAsk(88001), false)
  })

  test('chain tap: an Edit already open beside Play hears of each ask, and a listener that throws costs nobody the tap', () => {
    t.takeChainAsk(0)
    const before = t.chainAsks()
    let heard = 0
    let other = 0
    const stop = t.onChainAsk(() => {
      heard += 1
    })
    const stopBad = t.onChainAsk(() => {
      throw new Error('a screen that fell over')
    })
    const stopOther = t.onChainAsk(() => {
      other += 1
    })
    t.askChainEditor(1000)
    assert.equal(heard, 1)
    assert.equal(other, 1, 'a listener after one that threw never heard')
    assert.equal(t.chainAsks(), before + 1)
    assert.equal(t.takeChainAsk(1001), true, 'the ask was lost with the listener that threw')
    t.askChainEditor(2000)
    assert.equal(heard, 2)
    assert.equal(t.chainAsks(), before + 2, 'two asks read as one: a screen watching the count would miss the second')
    /* Stopped: never told again. */
    stop()
    stopBad()
    t.askChainEditor(3000)
    assert.equal(heard, 2)
    assert.equal(other, 3)
    stopOther()
    /* The count only ever goes up, taken or not. */
    t.takeChainAsk(3001)
    assert.equal(t.chainAsks(), before + 3)
  })

  test('chain tap: Edit opens its chain editor from the ask on a phone, beside Play, and when the editor is offered a moment later; never twice, never late', () => {
    /* Edit's own two lines, run as they are written (screens/Edit): the effect's body, with its two words handed in. */
    const edit = flat(read('mobile/src/screens/Edit.js'))
    const body = edit.match(/const chainAsked = useSyncExternalStore\(onChainAsk, chainAsks, chainAsks\) useEffect\(\(\) => \{ (.*?) \}, \[chainAsked, chainTools\]\)/)
    assert.ok(body, 'Edit no longer takes Play’s ask in an effect of its own, on the ask and on the editor being offered')
    assert.equal(body[1], "if (chainTools && takeChainAsk()) openTool('chain')")
    let now = 0
    const opened = []
    // eslint-disable-next-line no-new-func
    const effect = new Function('chainTools', 'takeChainAsk', 'openTool', body[1])
    const runEffect = (chainTools) => effect(chainTools, () => t.takeChainAsk(now), (which) => opened.push(which))

    /* A phone: the tap, then Edit drawn afresh. */
    t.takeChainAsk(0)
    now = 1000
    t.askChainEditor(now)
    now = 1100
    runEffect(true)
    assert.deepEqual(opened, ['chain'])
    /* Drawn again (a redraw, Done and Edit once more): no second opening. */
    now = 1200
    runEffect(true)
    assert.deepEqual(opened, ['chain'])

    /* Beside Play: Edit is open already and hears of the ask. */
    opened.length = 0
    let redraws = 0
    const stop = t.onChainAsk(() => {
      redraws += 1
    })
    now = 5000
    t.askChainEditor(now)
    assert.equal(redraws, 1, 'an Edit already open is never told')
    runEffect(true)
    assert.deepEqual(opened, ['chain'])
    stop()

    /* The editor not offered yet (the chain still another preset's): the ask is left, and taken the moment it is. */
    opened.length = 0
    now = 10000
    t.askChainEditor(now)
    now = 10050
    runEffect(false)
    assert.deepEqual(opened, [])
    assert.equal(t.chainAskWaiting(now), true, 'an Edit that could not open the editor threw the ask away')
    now = 12000
    runEffect(true)
    assert.deepEqual(opened, ['chain'])

    /* Not offered until too late: nothing opens by itself. */
    opened.length = 0
    now = 30000
    t.askChainEditor(now)
    runEffect(false)
    now = 40001
    runEffect(true)
    assert.deepEqual(opened, [])
    /* And Edit opened by its own button, with no tap on the heading, opens no editor. */
    now = 50000
    runEffect(true)
    assert.deepEqual(opened, [])
  })

  test('chain tap: Play’s heading is the button, the app leaves the ask and opens Edit, and Edit asks its own rule with the same four', () => {
    const stage = flat(read('mobile/src/screens/Stage.js'))
    /* The heading itself is what it was, inside the button. */
    assert.match(stage, /<ChainHead onPress=\{chainTap \? onEditChain : null\} mark=\{chain === 'ok'\}> <Label icon=\{chainIcon\}>\{chainHeading\(chain\)\}<\/Label> <\/ChainHead>/, 'the CHAIN heading is not the button, or is a button everywhere')
    assert.match(stage, /const chainTap = chainTapOnPlay\(\{ opens: !!onEditChain, caps, elsewhere: chainNow\.elsewhere \}\)/, 'the heading is a button by something other than the one rule')
    assert.match(stage, /onEditChain = null,/)
    /* With nothing to open it is the bare heading: no button, no chevron, no View around it. */
    assert.match(stage, /function ChainHead\(\{ onPress, mark = false, children \}\) \{ if \(!onPress\) return children return \( <Pressable /)
    const head = stage.slice(stage.indexOf('function ChainHead('), stage.indexOf('function Label('))
    assert.match(head, /hitSlop=\{CHAIN_TAP_SLOP\}/, 'the button takes taps by a slop of its own')
    assert.match(head, /accessibilityRole="button" accessibilityLabel=\{MORE_ROWS\.chain\.label\}/, 'VoiceOver is not told what the heading opens')
    assert.match(head, /onPress=\{\(\) => fire\(`press \$\{MORE_ROWS\.chain\.label\}, from Play’s Chain heading`, onPress\)\}/, 'the tap is not in the log')
    assert.match(head, /\{mark \? <Image source=\{chevronIcon\} accessible=\{false\}/, 'the chevron is drawn whatever the heading says, or not at all')
    /* Play sends nothing and asks nothing itself: the ask is the app's. */
    assert.doesNotMatch(stage, /askChainEditor|takeChainAsk/)

    /* The device's side of the rule: Edit's own VP4 (the demo's too) and Edit's own word for the connection. */
    const here = flat(read('mobile/src/lib/chainTapHere.js'))
    assert.match(here, /export const chainTapOnPlay = \(\{ opens = false, caps = null, elsewhere = false \} = \{\}\) => chainTapHere\(\{ opens, vp4: vp4Here\(\) \|\| \(isDemo\(\) && demoUnit\(\) === 'vp4'\), viaBle: overBluetooth\(caps\), caps, elsewhere \}\)/)
    const edit = flat(read('mobile/src/screens/Edit.js'))
    assert.match(edit, /const vp4Bench = \(\) => vp4Here\(\) \|\| \(isDemo\(\) && demoUnit\(\) === 'vp4'\)/, 'Edit knows a VP4 another way now: Play’s heading has to follow it')
    assert.match(edit, /const viaBle = overBluetooth\(caps\)/, 'Edit knows its connection another way now: Play’s heading has to follow it')
    assert.match(edit, /const chainTools = chainEditorHere\(\{ vp4: vp4Bench\(\), viaBle, caps, elsewhere: chainNow\.elsewhere \}\)/, 'Edit offers its chain editor by another rule now: Play’s heading has to follow it')
    /* Edit opens the editor the way its own More row does. */
    assert.match(edit, /\{chainTools \? <Press label=\{MORE_ROWS\.chain\.label\} sub=\{MORE_ROWS\.chain\.sub\} onPress=\{\(\) => openTool\('chain'\)\} \/> : null\}/)
    assert.match(edit, /import \{ chainAsks, onChainAsk, takeChainAsk \} from '\.\.\/lib\/chainTap'/)

    /* The app: only where Edit opens (never the button that says why it is shut), the ask first, then Edit. */
    const app = flat(read('mobile/App.js'))
    assert.match(app, /onEditChain=\{ editOpens \? \(\) => \{ askChainEditor\(\) setScreen\('edit'\) \} : null \}/, 'the app opens Edit chain where Edit does not open, or opens Edit without leaving the ask')
    assert.equal(app.match(/askChainEditor\(/g).length, 1, 'the ask is left from somewhere else too')
    assert.match(app, /import \{ askChainEditor \} from '\.\/src\/lib\/chainTap'/)

    /* The rule and its store import nothing but Edit's own rule, so they are read here as they are. */
    const lib = code(read('mobile/src/lib/chainTap.js'))
    assert.deepEqual(lib.match(/^import .*$/gm), ["import { chainEditorHere } from './chainOnWire.js'"])
    assert.doesNotMatch(code(read('mobile/src/lib/chainOnWire.js')), /^import /m)
  })
}

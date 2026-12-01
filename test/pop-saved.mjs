/*
 * A save made in Play's hold pop-up takes you back to Play (lib/popSaved):
 * the rule for which pop-up closes, the small store for what Play then says,
 * and the wiring in the pop-up, its Save and the top bar.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ')
const flat = (src) => code(src).replace(/\s+/g, ' ')

export async function run(test) {
  const p = await import('../mobile/src/lib/popSaved.js')

  test('pop saved: only the pop-up the save was confirmed in closes; none up is said on Play; another pedal’s is left alone', () => {
    assert.equal(p.popSavedDoes({ from: 209, now: 209 }), 'close')
    /* Closed by hand while the save was out: nothing to close, and Play says it. */
    assert.equal(p.popSavedDoes({ from: 209, now: null }), 'said')
    assert.equal(p.popSavedDoes({ from: 209, now: undefined }), 'said')
    /* Another pedal held meanwhile: its pop-up stays. */
    assert.equal(p.popSavedDoes({ from: 209, now: 78 }), 'stay')
    /* Where the save began is not known: never a close. */
    assert.equal(p.popSavedDoes({ from: null, now: 78 }), 'stay')
    assert.equal(p.popSavedDoes({ now: 78 }), 'stay')
    assert.equal(p.popSavedDoes(), 'said')
    /* The same pop-up, in use as the save lands (a knob in hand, a list open over it, its captures' library): never shut under a thumb, and it keeps its own Saved line. */
    assert.equal(p.popSavedDoes({ from: 209, now: 209, busy: true }), 'stay')
    assert.equal(p.popSavedDoes({ from: 209, now: 209, busy: false }), 'close')
    assert.equal(p.popSavedDoes({ from: 209, now: 78, busy: true }), 'stay')
    /* None up: there is nothing to be busy in, and Play says it. */
    assert.equal(p.popSavedDoes({ from: 209, now: null, busy: true }), 'said')
    /* Block ids of nought are ids too. */
    assert.equal(p.popSavedDoes({ from: 0, now: 0 }), 'close')
    assert.equal(p.popSavedDoes({ from: 0, now: 1 }), 'stay')
  })

  test('pop saved: what Play says is one line at a time, for as long as every other Saved line, and an old clock never takes a newer line down', () => {
    assert.equal(p.SAVED_SAID_MS, 10000)
    assert.match(read('mobile/src/components/SaveToSlot.js'), /export const SAID_FOR_MS = 10000\n/, 'the two Saved lines no longer stay up as long as each other')
    p.clearSaved()
    assert.equal(p.readSaved(), null)
    let told = 0
    const off = p.watchSaved(() => told++)
    p.saySaved('  ', 1000)
    p.saySaved(null, 1000)
    assert.equal(p.readSaved(), null, 'an empty line was put up')
    assert.equal(told, 0)
    p.saySaved('Saved to slot 101.', 1000)
    const first = p.readSaved()
    assert.deepEqual(first, { text: 'Saved to slot 101.', tone: 'hint', at: 1000 })
    assert.equal(told, 1)
    assert.equal(p.savedLeft(first, 1000), 10000)
    assert.equal(p.savedLeft(first, 4000), 7000)
    assert.equal(p.savedLeft(first, 11000), 0)
    assert.equal(p.savedLeft(first, 99999), 0)
    /* A clock set back never makes it longer than its time. */
    assert.equal(p.savedLeft(first, 0), 10000)
    assert.equal(p.savedLeft(null, 0), 0)
    assert.equal(p.savedLeft({ text: '', at: 0 }, 0), 0)
    /* A newer save's line takes its place, and the older line's clock leaves the newer one up. */
    p.saySaved('Saved to slot 102.', 5000)
    const second = p.readSaved()
    assert.notEqual(second, first)
    p.clearSaved(first)
    assert.equal(p.readSaved(), second, 'the older line’s clock took the newer line down')
    p.clearSaved(second)
    assert.equal(p.readSaved(), null)
    assert.equal(told, 3)
    /* And the ✕ puts away whatever is up. */
    p.saySaved('Saved to slot 103.', 6000)
    p.clearSaved()
    assert.equal(p.readSaved(), null)
    off()
    p.saySaved('Saved to slot 104.', 7000)
    assert.equal(told, 5, 'a watcher that left was still told')
    p.clearSaved()
    /* The rule and the store reach nothing: no unit, no screen. */
    assert.ok(!/\bimport\b|require\(/.test(code(read('mobile/src/lib/popSaved.js'))))
  })

  test('pop saved: the pop-up closes only on a save that landed, by the pedal Play is holding, and the top bar says Saved', () => {
    /* The Save hands on the answer of a save that LANDED, never of one that failed, was cancelled or was refused. */
    const hook = flat(read('mobile/src/components/SaveAfterGet.js'))
    assert.match(hook, /saving: saveTo\.saving, landed: saveTo\.said\?\.done \? saveTo\.said : null, clear: saveTo\.dismiss \}/)
    const saver = flat(read('mobile/src/components/SaveToSlot.js'))
    /* `done` is only ever on a hint: the demo's, the wire's and the computer's "Saved to slot". */
    const dones = [...saver.matchAll(/\{ tone: '(\w+)', text: (?:(?!tone:).)*?, done: true \}/g)].map((m) => m[1])
    assert.equal((saver.match(/done: true/g) || []).length, 3, 'a new place marks a save done: is it one that landed?')
    assert.deepEqual(dones, ['hint', 'hint', 'hint'], 'a save that did not land is marked done somewhere')
    /* The whole choice through the computer, both arms and what picks between them: `done` now closes the pop-up and drops its reason, so a save the computer never answered must not be marked so. */
    assert.match(saver, /setSaid\( res\.ok \? \{ tone: 'hint', text: savedWords\(res\.slot, res\.kept\), done: true \} : \{ tone: res\.cancelled \? 'hint' : 'warn', text: res\.error \} \)/, 'a cancelled or failed save through the computer is marked done')

    const stage = code(read('mobile/src/screens/Stage.js'))
    const sheet = stage.slice(stage.indexOf('function ChannelSheet('), stage.indexOf('export const DOWN_DIM'))
    /* By what Play holds, not by the block drawn: the chain is read again as a save lands. */
    assert.match(sheet, /const here = asked \?\? null\n/)
    assert.match(stage, /elsewhere=\{chainNow\.elsewhere\}\s+held=\{picking\}\s+\/>/)
    assert.match(sheet, /const savedFrom = useRef\(null\)\s+useEffect\(\(\) => \{\s+if \(keep\.saving\) savedFrom\.current = here\s+\}, \[keep\.saving\]\)/)
    assert.match(
      sheet,
      /useEffect\(\(\) => \{\s+if \(!keep\.landed\) return\s+const busy = \(browsing && library\.offered\) \|\| heldNow\.current \|\| sheetsUp\(\) > 1\s+const does = popSavedDoes\(\{ from: savedFrom\.current, now: here, busy \}\)\s+savedFrom\.current = null\s+if \(does === 'stay'\) return\s+saySaved\(keep\.landed\.text\)\s+keep\.clear\(\)\s+if \(does !== 'close'\) return\s+logDebug\('play', 'the hold pop-up closed itself', 'its save landed: back to Play'\)\s+onClose\(\)\s+\}, \[keep\.landed\]\)/
    )
    /* The knob in hand is the sheet's own word for it, kept where a handler made once can read it. */
    assert.match(sheet, /const heldNow = useRef\(false\)\s+heldNow\.current = held\n/)
    /* Nothing else in the pop-up closes it for a save: one onClose in that effect, and the sheets' own. */
    assert.equal((sheet.match(/\bonClose\(\)/g) || []).length, 1)

    /*
     * The top bar says it where its own Save says it. The pop-up's line is
     * the newer answer: it puts an older line of the bar's own away as it
     * arrives (a failure stays until tapped, and would hide it), it is drawn
     * whether or not the bar's own Save is offered (Edit beside Play), never
     * together with the bar's own strip, and its ✕ puts it away.
     */
    const bar = flat(read('mobile/src/components/TopBar.js'))
    assert.match(bar, /const popSaved = usePopSaved\(\) useEffect\(\(\) => \{ if \(popSaved\) saveTo\.dismiss\(\) \}, \[popSaved\]\)/)
    assert.match(bar, /\{saveTo\.said && saveHere \? <Saved said=\{saveTo\.said\} onClear=\{saveTo\.dismiss\} \/> : null\} \{popSaved && !\(saveTo\.said && saveHere\) \? <Saved said=\{popSaved\} onClear=\{\(\) => clearSaved\(\)\} \/> : null\}/)
    assert.equal((bar.match(/<Saved /g) || []).length, 2)
    /* The two strips, by the bar's own rule, for every case: never both, and the pop-up's whenever the bar's own is not drawn. */
    for (const own of [null, { text: 'Couldn’t save.' }])
      for (const pop of [null, { text: 'Saved to slot 101.' }])
        for (const saveHere of [true, false]) {
          const first = Boolean(own && saveHere)
          const second = Boolean(pop && !(own && saveHere))
          assert.ok(!(first && second), 'two Saved strips at once')
          if (pop) assert.ok(first || second, 'a save that landed in the pop-up is said nowhere')
          if (pop && !saveHere) assert.ok(second, 'with Edit beside Play the pop-up’s Saved is not drawn')
        }
    /* The hook whole: it follows the store, puts its line away after its time and only its own, and starts the clock again for a newer line. */
    const use = flat(read('mobile/src/lib/usePopSaved.js'))
    assert.match(
      use,
      /export function usePopSaved\(\) \{ const entry = useSyncExternalStore\(watchSaved, readSaved, readSaved\) useEffect\(\(\) => \{ if \(!entry\) return undefined const t = setTimeout\(\(\) => clearSaved\(entry\), savedLeft\(entry, Date\.now\(\)\)\) return \(\) => clearTimeout\(t\) \}, \[entry\]\) return entry \}/
    )
    /* The big screen's knobs panel is beside Play already, and is left as it was. */
    assert.ok(!/popSaved|saySaved/.test(read('mobile/src/components/BlockSide.js')))
  })

  test('pop saved: a sheet open over the pop-up is counted, so a save that lands never shuts a list under a thumb', async () => {
    const s = await import('../mobile/src/lib/sheetsUp.js')
    assert.equal(s.sheetsUp(), 0)
    const popUp = s.sheetUp()
    assert.equal(s.sheetsUp(), 1, 'the pop-up alone is one sheet: nothing is over it')
    const list = s.sheetUp()
    assert.equal(s.sheetsUp(), 2)
    list()
    assert.equal(s.sheetsUp(), 1)
    /* Shut twice (an effect cleaned up again) is shut once. */
    list()
    assert.equal(s.sheetsUp(), 1, 'a sheet that shut was counted out twice')
    popUp()
    popUp()
    assert.equal(s.sheetsUp(), 0)
    assert.ok(!/\bimport\b|require\(/.test(code(read('mobile/src/lib/sheetsUp.js'))))
    /* Every sheet counts itself while it is open and at no other time, and nothing else does. */
    const sheet = flat(read('mobile/src/components/Sheet.js'))
    assert.match(sheet, /useEffect\(\(\) => \(open \? sheetUp\(\) : undefined\), \[open\]\)/)
    assert.equal((sheet.match(/sheetUp\(/g) || []).length, 1)
    assert.match(sheet, /<Modal visible=\{!!open\}/, 'a sheet is no longer a window over everything: is one open still over the pop-up?')
  })
}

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
    /* The same pop-up, in use as the save lands (touched since the save was confirmed, a knob in hand, a number box open, a list or a swap over it, its captures' library): never shut under a thumb, and it keeps its own Saved line (held below, where the pop-up draws it). */
    assert.equal(p.popSavedDoes({ from: 209, now: 209, busy: true }), 'stay')
    assert.equal(p.popSavedDoes({ from: 209, now: 209, busy: false }), 'close')
    assert.equal(p.popSavedDoes({ from: 209, now: 78, busy: true }), 'stay')
    /* None up: there is nothing to be busy in, and Play says it. */
    assert.equal(p.popSavedDoes({ from: 209, now: null, busy: true }), 'said')
    /* What the captures' page says of a landed save is one word, no longer than the word it takes the place of, so the small line under the title never grows to a second line where it had one. */
    assert.equal(p.CAPTURES_NOTE, 'Captures')
    assert.equal(p.SAVED_NOTE, 'Saved')
    assert.ok(p.SAVED_NOTE.length <= p.CAPTURES_NOTE.length && !/\s/.test(p.SAVED_NOTE), 'the Saved word is longer than the line it replaces: it can wrap and move the captures under a thumb')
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
    /* And with no time handed in, which is how the pop-up calls it: from now, for its whole ten seconds. */
    p.saySaved('Saved to slot 105.')
    const left = p.savedLeft(p.readSaved(), Date.now())
    assert.ok(left > 9000 && left <= 10000, `a line said now has ${left} ms left`)
    p.clearSaved()
    /* The rule and the store reach nothing: no unit, no screen. */
    assert.ok(!/\bimport\b|require\(/.test(code(read('mobile/src/lib/popSaved.js'))))
  })

  test('pop saved: the pop-up closes only on a save that landed, by the pedal Play is holding, and the top bar says Saved', () => {
    /* The Save hands on the answer of a save that LANDED, never of one that failed, was cancelled or was refused. */
    const hook = flat(read('mobile/src/components/SaveAfterGet.js'))
    assert.match(hook, /saving: saveTo\.saving, landed: saveTo\.said\?\.done \? saveTo\.said : null, clear: saveTo\.dismiss \}/)
    /* A pop-up that is left up says Saved, or why not, in its own head: the notes are up for a save going or answered, and on the captures' page (no Save button there) only then. */
    assert.match(hook, /const busy = saveTo\.saving \|\| !!saveTo\.said return \{/)
    assert.match(hook, /notes: \(pending && saveTo\.armed\) \|\| busy \? <SaveNotes s=\{saveTo\} \/> : null, answer: busy \? <SaveNotes s=\{saveTo\} \/> : null,/)
    const saver = flat(read('mobile/src/components/SaveToSlot.js'))
    /* `done` is only ever on a hint: the demo's, the wire's and the computer's "Saved to slot". */
    const dones = [...saver.matchAll(/\{ tone: '(\w+)', text: (?:(?!tone:).)*?, done: true \}/g)].map((m) => m[1])
    assert.equal((saver.match(/done: true/g) || []).length, 3, 'a new place marks a save done: is it one that landed?')
    assert.deepEqual(dones, ['hint', 'hint', 'hint'], 'a save that did not land is marked done somewhere')
    /* The whole choice through the computer, both arms and what picks between them: `done` now closes the pop-up and drops its reason, so a save the computer never answered must not be marked so. */
    assert.match(saver, /setSaid\( res\.ok \? \{ tone: 'hint', text: savedWords\(res\.slot, res\.kept\), done: true \} : \{ tone: res\.cancelled \? 'hint' : 'warn', text: res\.error \} \)/, 'a cancelled or failed save through the computer is marked done')

    /* What the Save says is drawn, with its own way of putting it away, and that way does put it away: the pop-up's line is cleared by it, and so is the top bar's older one. */
    assert.match(saver, /\{s\.said \? \( <Note tone=\{s\.said\.tone\} onDismiss=\{s\.dismiss\}> \{s\.said\.text\} <\/Note> \) : null\}/)
    assert.match(saver, /dismiss: \(\) => setSaid\(null\) \}/)
    /* A Save is never armed while one is going or has answered, which is what lets the captures' page draw the answer with no Confirm under it: arming puts the last answer away, writing disarms first, and the button is dead while it saves. */
    assert.match(saver, /if \(!armed\) \{ setArmed\(true\) setSaid\(null\) return \} await write\(\)/)
    assert.match(saver, /const write = async \(\) => \{ setArmed\(false\) setSaving\(true\)/)
    assert.match(saver, /can: !saving && Number\.isInteger\(preset\?\.number\),/)
    assert.match(saver, /disabled=\{!s\.can\} onPress=\{s\.save\}/)

    const stage = code(read('mobile/src/screens/Stage.js'))
    const sheet = stage.slice(stage.indexOf('function ChannelSheet('), stage.indexOf('export const DOWN_DIM'))
    /* By what Play holds, not by the block drawn: the chain is read again as a save lands. */
    assert.match(sheet, /const here = asked \?\? null\n/)
    assert.match(stage, /elsewhere=\{chainNow\.elsewhere\}\s+held=\{picking\}\s+\/>/)
    /* Where the save was confirmed, and how many touches the pop-up's page had had by then, noted as the save starts. */
    assert.match(
      sheet,
      /const savedFrom = useRef\(null\)\s+const touches = useRef\(0\)\s+const touchesAtSave = useRef\(0\)\s+const touchOver = useCallback\(\(\) => \{\s+touches\.current \+= 1\s+fingersOff\(\)\s+\}, \[fingersOff\]\)\s+useEffect\(\(\) => \{\s+if \(!keep\.saving\) return\s+savedFrom\.current = here\s+touchesAtSave\.current = touches\.current\s+\}, \[keep\.saving\]\)/
    )
    /* Closed while the save is out: where it began is let go of, so the same pedal held again is left up like another pedal's. */
    assert.match(sheet, /\}, \[keep\.saving\]\)\s+useEffect\(\(\) => \{\s+if \(here === null\) savedFrom\.current = null\s+\}, \[here\]\)/)
    assert.equal((sheet.match(/savedFrom\.current = /g) || []).length, 3)
    assert.match(
      sheet,
      /useEffect\(\(\) => \{\s+if \(!keep\.landed\) return\s+const touched = touches\.current !== touchesAtSave\.current\s+const typing = TextInput\.State\?\.currentlyFocusedInput\?\.\(\) != null\s+const busy = touched \|\| heldNow\.current \|\| typing \|\| sheetsUp\(\) > 1 \|\| \(browsing && library\.offered\)\s+const does = popSavedDoes\(\{ from: savedFrom\.current, now: here, busy \}\)\s+savedFrom\.current = null\s+if \(does === 'stay'\) return\s+saySaved\(keep\.landed\.text\)\s+keep\.clear\(\)\s+if \(does !== 'close'\) return\s+logDebug\('play', 'the hold pop-up closed itself', 'its save landed: back to Play'\)\s+onClose\(\)\s+\}, \[keep\.landed\]\)/
    )
    /* The knob in hand is the sheet's own word for it, kept where a handler made once can read it. */
    assert.match(sheet, /const heldNow = useRef\(false\)\s+heldNow\.current = held\n/)
    /* The page's touches are heard on both pop-ups (the sheet says when a touch on its page is over), and nothing else counts one: never the Save button, which is in the title's row, so the Confirm tap is not a touch on the page. */
    assert.equal((sheet.match(/onTouchesOver=\{touchOver\}/g) || []).length, 2)
    assert.equal((sheet.match(/touches\.current \+= 1/g) || []).length, 1)
    /* And a channel picked in the knobs pop-up's foot, which is not the page: where the pick keeps the pop-up open it is somebody using it. */
    assert.match(sheet, /accessibilityLabel=\{`Channel \$\{ch\}`\}\s+onPress=\{\(\) => \{\s+touchOver\(\)\s+onPick\(ch\)\s+\}\}/)
    assert.equal((sheet.match(/touchOver\(\)/g) || []).length, 1)
    assert.ok(!/onTouchesOver=\{fingersOff\}/.test(sheet))
    const shared = flat(read('mobile/src/components/Sheet.js'))
    assert.match(shared, /\{beside \? <View style=\{\{ flexGrow: 1, alignItems: 'flex-end' \}\}>\{beside\}<\/View> : null\}/)
    assert.ok(shared.indexOf('{beside ?') < shared.indexOf('<ScrollView'), 'the Save beside the title is inside the page that counts touches')
    assert.match(shared, /onTouchEnd=\{onTouchesOver \? \(e\) => e\.nativeEvent\.touches\.length === 0 && onTouchesOver\(\) : undefined\}/)
    /* All three of the pop-up's pages say what became of the save: the two with a Save button its notes, the captures' page its answer alone. */
    assert.equal((sheet.match(/beside=\{keep\.button\}\s+head=\{keep\.notes\}/g) || []).length, 2)
    /* The captures' page says a save that landed in the small line under its title, which adds no height (a line in the head moved the captures under a thumb), and keeps the head for what stays until it is tapped. */
    assert.match(sheet, /note=\{keep\.landed \? SAVED_NOTE : CAPTURES_NOTE\}\s+head=\{keep\.landed \? null : keep\.answer\}\s+tall\s+scrollKey="library"/)
    /* And the sheet draws that line as it draws every sheet's, with nothing added round it. */
    assert.match(shared, /\{note \? \( <Text style=\{\{ color: color\.silkDim, fontSize: font\.small \}\}>\{note\}<\/Text> \) : null\}/)
    assert.equal((sheet.match(/<Sheet\b/g) || []).length, 3, 'the pop-up has another page: does it say what became of a save?')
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
    /* The strip says the words and a tap puts it away. */
    assert.match(bar, /function Saved\(\{ said, onClear \}\) \{ return \( <Pressable accessibilityRole="button" accessibilityLabel=\{`\$\{said\.text\} Dismiss`\} onPress=\{onClear\}/)
    assert.match(bar, /\{`\$\{said\.text\} ✕`\}<\/Text> <\/Pressable>/)
    /* The two strips BY THE BAR'S OWN CONDITIONS, read out of the file, for every case: never both, and the pop-up's whenever the bar's own is not drawn. */
    const conds = [...bar.matchAll(/\{([^{}]+?) \? <Saved said=/g)].map((m) => m[1])
    assert.equal(conds.length, 2)
    const [ownIf, popIf] = conds.map((c) => new Function('saveTo', 'saveHere', 'popSaved', `return Boolean(${c})`))
    for (const own of [null, { text: 'Couldn’t save.' }])
      for (const pop of [null, { text: 'Saved to slot 101.' }])
        for (const saveHere of [true, false]) {
          const first = ownIf({ said: own }, saveHere, pop)
          const second = popIf({ said: own }, saveHere, pop)
          assert.ok(!(first && second), 'two Saved strips at once')
          assert.equal(first, Boolean(own && saveHere), 'the bar’s own line is drawn by another rule')
          if (pop) assert.ok(first || second, 'a save that landed in the pop-up is said nowhere')
          if (pop && !saveHere) assert.ok(second, 'with Edit beside Play the pop-up’s Saved is not drawn')
          if (!pop) assert.ok(!second, 'a pop-up’s Saved strip with nothing to say')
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
    /*
     * And a swap of the held block counts itself for as long as it works,
     * whatever becomes of it: it asks with the phone's own alert, which is
     * no sheet, and says how it went on the pop-up that asked.
     */
    for (const [f, call, lib, how = ''] of [
      ['mobile/src/components/AmpToNam.js', 'swapAmpForNam\\(block\\)', 'mobile/src/lib/ampToNamHere.js'],
      /* A NAM block swapped in says so, which opens its captures (test/swap-block.mjs). */
      ['mobile/src/components/SwapBlock.js', 'swapBlockNow\\(block, pick\\)', 'mobile/src/lib/swapBlockHere.js', ', \\{ captures: isNam\\(pick\\) \\}']
    ]) {
      const door = flat(read(f))
      assert.match(
        door,
        new RegExp(`setBusy\\(true\\) setSaid\\(''\\) const over = sheetUp\\(\\) let r try \\{ r = await ${call} \\} finally \\{ over\\(\\) \\} setBusy\\(false\\) if \\(!r\\.ok\\) return setSaid\\(r\\.words\\) onSwapped\\(r\\.id, r\\.note \\|\\| ''${how}\\) \\}`),
        `${f} does not count its swap over the pop-up, or can leave it counted`
      )
      assert.equal((door.match(/sheetUp\(/g) || []).length, 1)
      /* And the swap marks the preset changed again as its writes end, on the preset it was made on: a save that landed part-way cleared the mark, with what was written after it not stored. */
      const swap = flat(read(lib))
      assert.match(swap, /\} finally \{ if \(getState\(\)\.preset\?\.number === n\) noteEdited\(\) endChainWrite\(\{ refresh: false \}\) await refreshBlocks\(\{ quiet: true \}\)\.catch\(\(\) => \{\}\) \}/, `${lib} leaves the preset marked saved after a save that landed mid-swap`)
      assert.match(swap, /import \{[^}]*\bnoteEdited\b[^}]*\} from '\.\/rig'/)
    }
    /* Whatever the pop-up draws that asks with the phone's own alert is one of those two: a new one has to count itself too. */
    const stage = code(read('mobile/src/screens/Stage.js'))
    const pop = stage.slice(stage.indexOf('function ChannelSheet('), stage.indexOf('export const DOWN_DIM'))
    assert.ok(!/Alert\.alert/.test(pop), 'the pop-up asks with an alert of its own: is it counted as in use?')
  })
}

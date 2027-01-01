/*
 * Restart now refreshes the app again on every phone (lib/restartRule), and
 * nothing asks for a close to take a new version. And the iPhone Duo's Gig
 * side: its two buttons, and what it says with no setlist on.
 */
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ')
const flat = (src) => code(src).replace(/\s+/g, ' ')

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const full = `${dir}/${name}`
    if (statSync(full).isDirectory()) walk(full, out)
    else if (/\.js$/.test(name)) out.push(full)
  }
  return out
}

/*
 * Every <Press …> element in a file, whole: read to the `>` that closes it
 * with the braces counted, so an arrow function's `=>` inside a prop does
 * not end it early. (The first cut of the guard below was one pattern that
 * stopped at the first `>`, and missed a button whose onPress came before
 * its style: an independent read.)
 */
function pressElements(text) {
  const out = []
  /* Press and the app's own buttons that hand their style on to it (SetlistsPress, RoomPress and the like); never Pressable, which is not one. */
  const opens = /<((?:[A-Z]\w*)?Press)(?![\w])/g
  let m
  while ((m = opens.exec(text))) {
    const i = m.index
    let depth = 0
    let quote = null
    let j = i + m[0].length
    for (; j < text.length; j++) {
      const c = text[j]
      if (quote) {
        if (c === '\\') j += 1
        else if (c === quote) quote = null
        continue
      }
      if (c === '"' || c === "'" || c === '`') quote = c
      else if (c === '{') depth += 1
      else if (c === '}') depth -= 1
      else if (c === '>' && depth === 0) break
    }
    out.push(text.slice(i, j + 1))
    opens.lastIndex = j
  }
  return out
}

/* A flex in a style that is not nought: 1, 2, 0.5, or one picked by a condition (`flex: wide ? 1 : undefined`). Any of them takes the basis to nought. Not flexGrow, flexShrink or flexBasis, which are other words. */
const FLEX = /\bflex: ?(?!0(?:\.0+)?(?![\w.]))\S/

/*
 * What a name stands for in the same file: every `const`, `let` or `var` of
 * that name, whatever stands after its `=` (an object, an array, a
 * condition, a call), read to the end of its statement with brackets
 * counted; '' where there is none. A condition was missed at first (`const
 * dimmed = dim ? { opacity: dim } : undefined`, Play's foot row), which a
 * third read found. Coarse on purpose: a flex anywhere in what the name
 * holds counts, which errs on the safe side.
 */
function constantIn(file, name) {
  let out = ''
  for (const m of file.matchAll(new RegExp(`\\b(?:const|let|var) ${name} = `, 'g'))) {
    let depth = 0
    let j = m.index + m[0].length
    const from = j
    for (; j < file.length; j++) {
      const c = file[j]
      if ('{[('.includes(c)) depth += 1
      else if ('}])'.includes(c)) {
        if (depth === 0) break
        depth -= 1
      } else if ((c === '\n' || c === ';') && depth === 0) break
    }
    out += `${file.slice(from, j)}\n`
  }
  return out
}

/*
 * Whether a button's own `style` prop, braces counted, hands it a flex:
 * written in place, inside an array, or behind a constant of the same file
 * (`file`, where given: a third of the app's styled buttons take theirs so).
 */
function flexAsStyle(el, file = '') {
  /* A style handed in a spread (`{...FILL}` where FILL holds a style). */
  for (const [, name] of el.matchAll(/\{\.\.\.([A-Za-z_$][\w$]*)\}/g)) {
    if (file && /\bstyle:/.test(constantIn(file, name)) && FLEX.test(constantIn(file, name))) return true
  }
  let k = el.indexOf('style={')
  while (k >= 0) {
    let depth = 0
    let j = k + 6
    for (; j < el.length; j++) {
      if (el[j] === '{') depth += 1
      else if (el[j] === '}') {
        depth -= 1
        if (depth === 0) break
      }
    }
    const handed = el.slice(k + 6, j + 1)
    if (FLEX.test(handed)) return true
    for (const name of new Set(handed.match(/\b[A-Za-z_$][\w$]*\b/g) || [])) {
      if (file && FLEX.test(constantIn(file, name))) return true
    }
    k = el.indexOf('style={', j)
  }
  return false
}

export async function run(test) {
  const r = await import('../mobile/src/lib/restartRule.js')

  test('restart rule: Restart now refreshes the app on every phone and tablet again, and nothing asks for a close to take a new version', () => {
    /* The update library's count: nought is opened from closed, and anything that is not a count is not a restart. */
    assert.equal(r.beganWithRestart(0), false)
    assert.equal(r.beganWithRestart(1), true)
    assert.equal(r.beganWithRestart(3), true)
    for (const not of [NaN, undefined, null, '1', -1, Infinity]) assert.equal(r.beganWithRestart(not), false, `${String(not)} was taken for a restart`)
    assert.ok(!/\bimport\b|require\(/.test(code(read('mobile/src/lib/restartRule.js'))))
    /* Nothing of 2.6.5's close-to-update card is left in the rule, nor the card for a stuck restart that came up on a timer. */
    assert.deepEqual(Object.keys(r), ['beganWithRestart'])
    const root = fileURLToPath(new URL('../mobile', import.meta.url))
    for (const f of [...walk(`${root}/src`), `${root}/App.js`]) {
      const text = code(readFileSync(f, 'utf8'))
      assert.ok(!/UpdateByClosing|UpdateDue|restartsHere|restartsInApp|saysAfterRestart|AfterRestart\b|afterRestart'|bluetoothPage'|CLOSE_TO_UPDATE|NOT_BY_ITSELF/.test(text), `${f.replaceAll('\\', '/').split('/mobile/')[1]} still reaches the close-to-update card`)
    }

    /*
     * THE NEW-VERSION CARD IS THE ONE IT WAS BEFORE 2.6.5, for every phone:
     * Restart now in both its places, the restart behind each, its two
     * sentences, and What's new beside it.
     */
    const card = flat(read('mobile/src/components/UpdateReady.js'))
    assert.equal((card.match(/<Press label="Restart now"/g) || []).length, 2)
    assert.equal((card.match(/onPress=\{\(\) => applyNow\(\)\}/g) || []).length, 2)
    assert.match(card, /const FLOATING = 'A new version is ready\. Restart to use it\.'/)
    assert.match(card, /<Note tone="warn" onDismiss=\{dismissReady\}> A new version of the app is ready\. Restart to use it — it takes a second\. <\/Note>/)
    assert.equal((card.match(/<WhatsNewLink\b/g) || []).length, 2)
    assert.ok(!/close the app/i.test(card))
    /* Over Play only while the rig is not connected, as always: Restart now never comes up under a thumb mid-song. */
    const app = flat(read('mobile/App.js'))
    assert.match(app, /const readyOverPlay = playOnScreen && \(link\.link !== 'connected' \|\| readyStays\)/)
    assert.match(app, /\{readyOverPlay \? <UpdateReady over onWhatsNew=\{openWhatsNew\} \/> : null\}/)
    /* Settings → About → Updates: a tap restarts into it, everywhere, and a restart that failed says so there. */
    const settings = flat(read('mobile/src/screens/Settings.js'))
    assert.match(settings, /updates\.phase === 'ready' \? updates\.error \? 'Couldn’t restart — tap to try again, or close the app and open it again' : 'Ready — tap to restart into it'/)
    assert.match(settings, /if \(updates\.phase === 'ready'\) return applyNow\(\)/)
  })

  test('restart rule: the restart lets go of Bluetooth first on an iPhone or iPad, mends it if the restart fails, and every log says how its copy began', async () => {
    const up = flat(read('mobile/src/lib/updates.js'))
    /* The restart asks nothing about the kind of device: the error cleared, Bluetooth let go of, the restart; and on a restart that failed, the adapter hooked up again only where it was let go of. */
    assert.match(
      up,
      /export const applyNow = async \(\) => \{ const api = await load\(\) if \(!api\) return false set\(\{ error: null \}\) let letGo = false try \{ letGo = \(await letGoBeforeRestart\(\)\) === true \} catch \(err\) \{ logDebug\(`updates: could not let go of Bluetooth before the restart [^`]*`\) \} logDebug\('updates: restarting into the new version now'\) try \{ await Promise\.race\(\[writeLogNow\(\), new Promise\(\(resolve\) => setTimeout\(resolve, LOG_BEFORE_RESTART_MS\)\)\]\) \} catch \{ \} try \{ await api\.reloadAsync\(\) return true \} catch \(err\) \{ logDebug\(`updates: reload failed [^`]*`\) if \(letGo\) connectBluetoothAgain\(\) set\(\{ error: 'Could not restart\. Close the app fully and open it again\.' \}\) return false \} \}/
    )
    /* The log written down before the restart, never in its way (lib/logKeep writeLogNow): half a second at most. */
    assert.match(up, /const LOG_BEFORE_RESTART_MS = 500/)
    const keep = flat(read('mobile/src/lib/logKeep.js'))
    assert.match(keep, /export async function writeLogNow\(\) \{ if \(!writeNow\) return ending = true if \(timer\) clearTimeout\(timer\) timer = null await writeNow\(\) \}/)
    assert.match(keep, /writeNow = write const off = onDebugLog/)
    for (const gone of ['restartsHere', 'restartsInApp', 'NOT_BY_ITSELF', 'refreshWaiting', 'due:', 'restarted:', 'afterDismissed', 'dismissAfterRestart']) assert.ok(!up.includes(gone), `${gone} is still in lib/updates`)
    /* The switch after a break is the one it always was: its rule, its log line, and the restart. */
    assert.match(up, /function switchIfDue\(awayMs, left\) \{ const leftAgoMs = left \? Date\.now\(\) - left\.at : 0 const decision = shouldApplyNow\(\{ phase: state\.phase, back: true, awayMs, left, leftAgoMs, now: rigNow\(\) \}\) if \(state\.phase === 'ready'\) \{ logDebug/)
    assert.match(up, /if \(!decision\.yes\) return false applyNow\(\) return true \}/)
    assert.match(up, /const askQuietly = \(\) => \{ if \(\['checking', 'downloading', 'ready', 'off'\]\.includes\(state\.phase\)\) return/)
    assert.match(up, /if \(got === 'ready'\) logDebug\('updates', 'a new version has downloaded; it goes in when the app is next opened after two hours away from the rig, or with Restart now'\)/)

    /*
     * LETTING GO OF BLUETOOTH, on an iPhone or iPad only: the app's port
     * unhooked and a connect still waiting given up, the adapter left
     * connected to the device, a line in the log, and a short wait. Nothing
     * else: no Bluetooth switched off, nothing forgotten. True only where
     * it let go, which is what the mend after a failed restart asks.
     */
    const bt = flat(read('mobile/src/lib/bluetooth.js'))
    const letGo = bt.slice(bt.indexOf('export async function letGoBeforeRestart()'), bt.indexOf('export function stopRejoin()'))
    assert.match(letGo, /^export async function letGoBeforeRestart\(\) \{ if \(Platform\.OS !== 'ios' \|\| !bluetoothSupported\(\)\) return false const mod = ble\(\) if \(!mod\) return false/)
    assert.match(letGo, /mod\.stopRejoin\?\.\(\)/)
    assert.match(letGo, /mod\.disconnect\?\.\(\)/)
    assert.match(letGo, /logDebug\('ble', 'let go of the adapter before the app restarts for a new version'\)/)
    assert.match(letGo, /await new Promise\(\(done\) => setTimeout\(done, LET_GO_SETTLE_MS\)\) return true \}/)
    assert.ok(!/setBluetooth|forget|saved\.|keep\(|write/.test(letGo), 'letting go before the restart changes what is kept')
    assert.match(bt, /const LET_GO_SETTLE_MS = 400/)
    /* The mend is the link's own "connect again", which does nothing without a live connection. */
    assert.match(flat(read('mobile/src/lib/bleLink.js')), /export function connectBluetoothAgain\(\) \{ if \(!running \|\| held \|\| letting \|\| !wire\) return false/)

    /*
     * HOW THE COPY BEGAN IS IN EVERY LOG'S HEAD (lib/howItBegan, read by
     * lib/logHead), not only a line in the run: a run keeps its newest lines,
     * and a stuck copy's first ones were gone by the time it was read.
     */
    const began = await import('../mobile/src/lib/howItBegan.js')
    assert.equal(began.beganWords(), undefined, 'the head says how a copy began before anything asked')
    began.noteBegan('closed')
    assert.equal(began.beganWords(), 'opened from closed')
    began.noteBegan(2)
    assert.equal(began.beganWords(), 'by a restart from inside the app (2 since it was opened from closed)')
    began.noteBegan('unknown')
    assert.match(began.beganWords(), /^not known/)
    assert.ok(!/\bimport\b|require\(/.test(code(read('mobile/src/lib/howItBegan.js'))))
    assert.match(flat(read('mobile/src/lib/logHead.js')), /platform: `\$\{Platform\.OS\} \$\{Platform\.Version\}`, began: beganWords\(\),/)
    assert.match(up, /if \(!Number\.isFinite\(count\)\) \{ noteBegan\('unknown'\) logDebug/)
    assert.match(up, /if \(!beganWithRestart\(count\)\) \{ noteBegan\('closed'\) logDebug/)
    assert.match(up, /noteBegan\(count\) logDebug\('updates', `this copy of the app began with a restart from inside the app/)
    assert.match(up, /export function watchForUpdates\(\) \{ noteHowItBegan\(\) const first = setTimeout\(askQuietly, FIRST_ASK_MS\)/)
    assert.match(up, /const count = Number\(api\.latestContext\?\.restartCount \?\? NaN\)/)

    /*
     * WHERE THERE IS A PROBLEM, closing the app is still asked for, by what
     * was there before 2.6.5 and only after Apple's screen has closed with
     * nothing listed: the Bluetooth page's line and the waiting screen's
     * steps, which both start with the close.
     */
    const words = await import('../mobile/src/lib/offerWords.js')
    assert.equal(words.SEEN_NOT_HERE_AFTER, 1)
    assert.match(words.SEEN_NOT_HERE, /close the app completely/)
    assert.equal(words.stillAwaySteps({ adapter: 'WIDI Master', unit: 'axefx3', misses: 1 })[0].key, 'close')
    assert.match(words.stillAwaySteps({ adapter: 'WIDI Master', unit: 'axefx3', misses: 1 })[0].text, /^Close the app completely/)
  })

  test('the Gig side: Previous and Next share the row, and with no setlist on it says what the side is for', async () => {
    const side = flat(read('mobile/src/components/DuoSides.js'))
    assert.match(side, /<Press label="‹ Previous" height=\{TAP \+ 16\} grow disabled=\{!can\(hands\?\.lastAt\)\} onPress=\{\(\) => playHands\(\)\?\.step\?\.\(-1\)\} \/>/)
    assert.match(side, /<Press label="Next ›" height=\{TAP \+ 16\} tone="signal" on grow disabled=\{!can\(hands\?\.nextAt\)\} onPress=\{\(\) => playHands\(\)\?\.step\?\.\(1\)\} \/>/)
    /* The notes only with a setlist on; otherwise the side's own words, which know the stars from nothing at all. In the notes' own file: the Duo's sides do not read the rig themselves. */
    assert.match(side, /<GigNotes \/>/)
    assert.ok(!/<NotesPage/.test(side))
    const notes = flat(read('mobile/src/components/SongNotes.js'))
    assert.match(notes, /export function GigNotes\(\) \{ useStored\(\) const device = useRig\(ofSlug\) const source = sourceFor\(device\) const lists = listsFor\(device\) if \(setlistOn\(source, lists\) !== null\) return <NotesPage \/>/)
    /*
     * AND HIS SETLISTS ARE THERE TO PICK, one button each. Setlists itself
     * opens in this side's place and its Done does not bring Gig back, so
     * words that sent him there cost a step they did not say (an independent
     * read). A tap is the call a tap on a setlist in Setlists makes, and
     * nothing else.
     */
    const gig = notes.slice(notes.indexOf('export function GigNotes()'))
    assert.match(gig, /<Text [^>]*>\{gigEmpty\(\{ starred: source === STARRED, lists: named\.length \}\)\}<\/Text> \{named\.map\(\(l\) => \( <Press key=\{l\.id\} label=\{l\.name \|\| 'Setlist'\} onPress=\{\(\) => setSource\(device, l\.id\)\} \/> \)\)\}/)
    assert.equal((gig.match(/setSource\(/g) || []).length, 1)
    assert.match(read('mobile/src/screens/Setlists.js'), /setSource\(device, src\)/)

    const n = await import('../mobile/src/lib/songNotes.js')
    for (const lists of [0, 3]) {
      assert.match(n.gigEmpty({ starred: true, lists }), /^Starred is on/)
      assert.ok(!/Starred/.test(n.gigEmpty({ starred: false, lists })))
      for (const said of [n.gigEmpty({ starred: true, lists }), n.gigEmpty({ lists })]) {
        assert.match(said, /lyrics, chords or cues/)
        assert.ok(!/No setlist is on/.test(said))
      }
    }
    /* With setlists to pick, the words end on the list under them and send him nowhere. */
    for (const starred of [true, false]) {
      const said = n.gigEmpty({ starred, lists: 2 })
      assert.ok(said.endsWith(n.GIG_PICK), said)
      assert.ok(!/Tap Setlists/.test(said), 'the words send him to Setlists, which takes this side’s place')
    }
    /* With none there is nothing to pick: where one is made, and how to come back to Gig. */
    for (const starred of [true, false]) {
      const said = n.gigEmpty({ starred })
      assert.match(said, /Make a setlist first: tap Setlists on Play\./)
      assert.match(said, /choose Gig again\.$/)
      assert.ok(!said.includes(n.GIG_PICK))
    }
    assert.equal(n.gigEmpty(), n.gigEmpty({ starred: false, lists: 0 }))
    /* Play's own button is the one the words name. */
    assert.match(read('mobile/src/screens/Stage.js'), /caption="Setlists"|caption=\{?['"]Setlists['"]/)

    /*
     * NO BUTTON IS HANDED `flex: 1` AS STYLE, anywhere in the app. The button
     * says its own grow and basis, which win over a flex handed in, and the
     * flex still takes its basis to nought: the button is drawn with no
     * width, a blank sliver (the Gig side's two, on his Duo). `grow` is the
     * button's own word for sharing a row.
     */
    /* The scan itself, seen to catch what the first one missed and to leave the rest alone. */
    const caught = (jsx) => pressElements(jsx).some((el) => flexAsStyle(el, jsx))
    assert.equal(caught('<Press label="Next" style={{ flex: 1 }} />'), true)
    /* Any positive flex does it, not only 1; and a style behind a name of the same file is read through the name. */
    assert.equal(caught('<Press label="Next" style={{ flex: 2 }} />'), true)
    assert.equal(caught('<Press label="Next" style={{ flex: 0.5 }} />'), true)
    assert.equal(caught('const FILL = { flex: 1 }\nconst x = <Press label="Next" style={FILL} />'), true, 'a style behind a constant gets past the scan')
    assert.equal(caught('const FILL = { opacity: 1, flex: 1 }\nconst x = <Press label="Next" onPress={() => go()} style={[FILL, on && LIT]} />'), true)
    assert.equal(caught('const CHIP = { paddingHorizontal: 8 }\nconst x = <Press label="Next" style={CHIP} />'), false)
    assert.equal(caught('const HALF = { flex: 1 }\nconst x = <View style={HALF}><Press label="Next" grow /></View>'), false, 'a view’s own flex was taken for the button’s')
    assert.equal(caught('<Press label="Next" style={{ flex: 0 }} />'), false)
    assert.equal(caught('<Press label="Next" style={{ flexGrow: 1, flexShrink: 1 }} />'), false)
    /* The second read's ways past the scan, each caught now. */
    assert.equal(caught('<Press label="Next" accessibilityLabel="Louder > quieter" style={{ flex: 1 }} />'), true, 'a > inside a quoted word ended the button early')
    assert.equal(caught('<SetlistsPress height={56} style={{ flex: 1 }} />'), true, 'a button of the app’s own that hands its style to Press was not read')
    assert.equal(caught('const FILL = { style: { flex: 1 } }\nconst x = <Press label="Next" {...FILL} />'), true, 'a style handed in a spread was not read')
    assert.equal(caught('<Press label="Next" style={{ flex: wide ? 1 : undefined }} />'), true, 'a flex picked by a condition was not read')
    assert.equal(caught('let FILL = { flex: 1 }\nconst x = <Press label="Next" style={FILL} />'), true)
    assert.equal(caught('const dimmed = dim ? { opacity: dim, flex: 1 } : undefined\nconst x = <Press label="Next" style={dimmed} />'), true, 'a style picked by a condition behind a name was not read')
    assert.equal(caught('const FILL = useMemo(() => ({ flex: 1 }), [])\nconst x = <Press label="Next" style={FILL} />'), true)
    assert.equal(caught('const dimmed = dim ? { opacity: dim } : undefined\nconst x = <Press label="Next" style={dimmed} />'), false)
    /* And it still leaves alone what it must. */
    assert.equal(caught('<Pressable style={{ flex: 1 }} />'), false)
    assert.equal(caught('<Press label="Next" style={{ flex: 0.0 }} />'), false)
    assert.equal(caught('const FILL = { onPress: go }\nconst x = <Press label="Next" {...FILL} style={{ flex: 0 }} />'), false)
    assert.equal(caught('<Press label="Next" onPress={() => go()} style={{ flex: 1 }} />'), true, 'a button whose onPress comes before its style gets past the scan')
    assert.equal(caught('<Press label="Next" onPress={() => (a > b ? go() : null)} style={[ROW, { flex: 1 }]} />'), true)
    assert.equal(caught('<Press label="Next" grow style={{ marginTop: 4 }} />'), false)
    assert.equal(caught('<Press label="Next" grow />\n<View style={{ flex: 1 }} />'), false, 'a view after the button was taken for the button')
    assert.equal(caught('<Pressable style={{ flex: 1 }} />'), false)
    assert.equal(caught('<Press label="Next" labelStyle={{ flex: 1 }} />'), false)
    const root = fileURLToPath(new URL('../mobile', import.meta.url))
    let buttons = 0
    for (const f of [...walk(`${root}/src`), `${root}/App.js`]) {
      /* Comments out, but a line comment only where it starts a line or follows a space: `code` above also cuts an address ('https://…') in half, and the brace it takes with it runs one button into the next. */
      const text = readFileSync(f, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, ' ')
        .replace(/(^|\s)\/\/[^\n]*/g, '$1')
      const all = pressElements(text)
      buttons += all.length
      const hit = all.find((el) => flexAsStyle(el, text))
      assert.ok(!hit, `${f.replaceAll('\\', '/').split('/mobile/')[1]} hands a button flex: 1 as style: it is drawn with no width. Use grow. (${String(hit).slice(0, 120)})`)
    }
    assert.ok(buttons > 300, `the scan found only ${buttons} buttons in the whole app: it is not reading them`)
  })
}

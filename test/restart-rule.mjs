/*
 * Restart now refreshes the app again on every phone (lib/restartRule): the
 * card that asks to close the app only where Bluetooth will not connect
 * after the app's own restart. And the iPhone Duo's Gig side: its two
 * buttons, and what it says with no setlist on.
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

  test('restart rule: Restart now refreshes the app on every phone and tablet again; only an iPhone or iPad with Bluetooth MIDI is watched for a stuck restart', () => {
    /* Where a restart has been seen to leave Bluetooth stuck: an iPhone or iPad whose build has Bluetooth MIDI, and nowhere else. */
    assert.equal(r.restartMayStick({ os: 'ios', bluetooth: true }), true)
    assert.equal(r.restartMayStick({ os: 'ios', bluetooth: false }), false)
    assert.equal(r.restartMayStick({ os: 'android', bluetooth: true }), false)
    assert.equal(r.restartMayStick({ os: 'web', bluetooth: true }), false)
    assert.equal(r.restartMayStick(), false)
    /* Only a plain yes counts as having Bluetooth. */
    assert.equal(r.restartMayStick({ os: 'ios', bluetooth: 'yes' }), false)
    assert.ok(!/\bimport\b|require\(/.test(code(read('mobile/src/lib/restartRule.js'))))
    /* Nothing of 2.6.5's close-to-update card is left in the rule: no words that tell a player to close the app for a new version. */
    for (const gone of ['restartsInApp', 'CLOSE_TO_UPDATE', 'closeToUpdateSaid', 'NOT_BY_ITSELF']) assert.ok(!(gone in r), `${gone} is still in the rule`)

    /*
     * THE CARD FOR A STUCK RESTART IS NO BIGGER THAN THE NEW-VERSION CARD,
     * read off that card itself: floating, its line was measured at two
     * lines on the narrowest phone, and a longer one reaches down over the
     * scenes; in the column the card sits over the frame the two sides are
     * measured in.
     */
    const ready = read('mobile/src/components/UpdateReady.js')
    const floating = ready.match(/const FLOATING = '([^']+)'/)[1]
    const column = ready.match(/<Note tone="warn" onDismiss=\{dismissReady\}>\s+(A new version of the app is ready\.[^<]+?)\s+<\/Note>/)[1]
    assert.equal(floating, 'A new version is ready. Restart to use it.')
    assert.equal(column, 'A new version of the app is ready. Restart to use it — it takes a second.')
    assert.ok(r.AFTER_RESTART_SHORT.length <= floating.length, `the floating line "${r.AFTER_RESTART_SHORT}" is ${r.AFTER_RESTART_SHORT.length} characters, over ${floating.length}`)
    assert.ok(r.AFTER_RESTART.length <= column.length, `the column's line "${r.AFTER_RESTART}" is ${r.AFTER_RESTART.length} characters, over ${column.length}`)
    for (const said of [r.AFTER_RESTART, r.AFTER_RESTART_SHORT, r.HOW_TO_CLOSE, r.AFTER_RESTART_TITLE]) {
      assert.match(said, /[Cc]lose/)
      /* The words name no kind of device: the same card is an iPad's. */
      assert.ok(!/iPhone|iPad|phone/i.test(said))
    }
    /* Said only about Bluetooth, which is the only problem it is for. */
    assert.match(r.AFTER_RESTART, /^Bluetooth not connecting\?/)
    assert.equal(r.afterRestartSaid('To close it: swipe.'), 'The app restarted itself without being closed. After a restart like that, Bluetooth can fail to connect until the app is closed. To close it: swipe.')
    /* It names no reason for the restart: a new version is the usual one, the app's own recovery from a fault the other. */
    assert.ok(!/new version/.test(r.afterRestartSaid('')))
  })

  test('restart rule: closing the app is asked for only where Bluetooth has not connected twenty seconds after the app’s own restart', () => {
    /* The update library's count: nought is opened from closed, and anything that is not a count is not a restart. */
    assert.equal(r.beganWithRestart(0), false)
    assert.equal(r.beganWithRestart(1), true)
    assert.equal(r.beganWithRestart(3), true)
    for (const not of [NaN, undefined, null, '1', -1, Infinity]) assert.equal(r.beganWithRestart(not), false, `${String(not)} was taken for a restart`)

    assert.equal(r.AFTER_RESTART_WAIT_MS, 20000)
    const W = r.AFTER_RESTART_WAIT_MS
    const yes = { may: true, restarted: true, bluetoothOn: true, phase: 'connecting', joined: false, waitedMs: W, cable: false, trouble: null, dismissed: false }
    assert.equal(r.saysAfterRestart(yes), true)
    assert.equal(r.saysAfterRestart({ ...yes, phase: 'no-adapter' }), true)
    /* NEVER RIGHT AFTER AN ORDINARY REFRESH: the adapter is back in a second or two, so nothing is said before the wait is over. */
    assert.equal(r.saysAfterRestart({ ...yes, waitedMs: W - 1 }), false)
    assert.equal(r.saysAfterRestart({ ...yes, waitedMs: 0 }), false)
    assert.equal(r.saysAfterRestart({ ...yes, waitedMs: NaN }), false)
    assert.equal(r.saysAfterRestart({ ...yes, waitedMs: W * 30 }), true)
    /* Connected once in this copy: the restart did not break it, so a later drop is never put down to it. */
    assert.equal(r.saysAfterRestart({ ...yes, joined: true }), false)
    assert.equal(r.saysAfterRestart({ ...yes, phase: 'connected' }), false)
    /* Locked, no unit picked, held, off, or a word nobody knows: the Bluetooth page says what is wrong there, and closing the app is not it. */
    for (const phase of ['locked', 'no-unit', 'held', 'off', '', 'failed', undefined]) assert.equal(r.saysAfterRestart({ ...yes, phase }), false, `said in phase ${String(phase)}`)
    /* Bluetooth off in the app: never (the Bluetooth page itself says to close the app after a look that finds nothing, lib/offerWords SEEN_NOT_HERE). */
    assert.equal(r.saysAfterRestart({ ...yes, bluetoothOn: false }), false)
    assert.equal(r.saysAfterRestart({ ...yes, bluetoothOn: 'yes' }), false)
    /* Bluetooth's own trouble in the way: the page says it, and closing the app is not the cure. */
    for (const trouble of ['bluetooth-off', 'permission', 'restricted']) assert.equal(r.saysAfterRestart({ ...yes, trouble }), false, `said over ${trouble}`)
    /* A unit on a USB cable waits for a plug, not for the app. */
    assert.equal(r.saysAfterRestart({ ...yes, cable: true }), false)
    /* A copy opened from closed has nothing to cure. */
    assert.equal(r.saysAfterRestart({ ...yes, restarted: false }), false)
    assert.equal(r.saysAfterRestart({ ...yes, restarted: 1 }), false)
    /* Android, or an iPhone build with no Bluetooth MIDI: the restart is the ordinary way in, never a fault. */
    assert.equal(r.saysAfterRestart({ ...yes, may: false }), false)
    assert.equal(r.saysAfterRestart({ ...yes, may: 1 }), false)
    /* Put away with its ✕. */
    assert.equal(r.saysAfterRestart({ ...yes, dismissed: true }), false)
    assert.equal(r.saysAfterRestart(), false)

    /*
     * THE TRYING CLOCK, one step at a time: `since` is when the phase went
     * into trying, kept while it stays there (between its two words too),
     * dropped when it leaves; `joined` once connected, for the rest of the
     * copy.
     */
    let seen = r.stepTrying({}, 'off', 100)
    assert.deepEqual(seen, { since: null, joined: false })
    seen = r.stepTrying(seen, 'connecting', 1000)
    assert.deepEqual(seen, { since: 1000, joined: false })
    seen = r.stepTrying(seen, 'no-adapter', 5000)
    assert.deepEqual(seen, { since: 1000, joined: false }, 'the clock started again between the two words for trying')
    seen = r.stepTrying(seen, 'connecting', 9000)
    assert.deepEqual(seen, { since: 1000, joined: false })
    seen = r.stepTrying(seen, 'locked', 9500)
    assert.deepEqual(seen, { since: null, joined: false }, 'the clock ran on through a phase that is not trying')
    seen = r.stepTrying(seen, 'connecting', 12000)
    assert.deepEqual(seen, { since: 12000, joined: false })
    seen = r.stepTrying(seen, 'connected', 13000)
    assert.deepEqual(seen, { since: null, joined: true })
    seen = r.stepTrying(seen, 'connecting', 60000)
    assert.deepEqual(seen, { since: 60000, joined: true }, 'a copy that has connected forgot it')
    assert.deepEqual(r.stepTrying(undefined, 'connecting', 7), { since: 7, joined: false })
  })

  test('restart rule: Restart now and the switch after a break restart the app again on every phone, letting go of Bluetooth first; the card for a stuck restart comes before Restart now', async () => {
    const up = flat(read('mobile/src/lib/updates.js'))
    /* The restart asks nothing about the kind of device: it lets go of Bluetooth, and restarts. */
    assert.match(up, /export const applyNow = async \(\) => \{ const api = await load\(\) if \(!api\) return false try \{ await letGoBeforeRestart\(\) \} catch \(err\) \{ logDebug\(`updates: could not let go of Bluetooth before the restart [^`]*`\) \} try \{ await api\.reloadAsync\(\) return true \}/)
    for (const gone of ['restartsHere', 'restartsInApp', 'NOT_BY_ITSELF', 'refreshWaiting', 'due:']) assert.ok(!up.includes(gone), `${gone} is still in lib/updates`)
    /* The switch after a break is the one it always was: its rule, its log line, and the restart. */
    assert.match(up, /function switchIfDue\(awayMs, left\) \{ const leftAgoMs = left \? Date\.now\(\) - left\.at : 0 const decision = shouldApplyNow\(\{ phase: state\.phase, back: true, awayMs, left, leftAgoMs, now: rigNow\(\) \}\) if \(state\.phase === 'ready'\) \{ logDebug/)
    assert.match(up, /if \(!decision\.yes\) return false applyNow\(\) return true \}/)
    assert.match(up, /const askQuietly = \(\) => \{ if \(\['checking', 'downloading', 'ready', 'off'\]\.includes\(state\.phase\)\) return/)
    assert.match(up, /if \(got === 'ready'\) logDebug\('updates', 'a new version has downloaded; it goes in when the app is next opened after two hours away from the rig, or with Restart now'\)/)
    /* The two cards' ✕ are two words. */
    assert.match(up, /export const dismissReady = \(\) => set\(\{ dismissed: true \}\)/)
    assert.match(up, /export const dismissAfterRestart = \(\) => set\(\{ afterDismissed: true \}\)/)

    /*
     * LETTING GO OF BLUETOOTH, on an iPhone or iPad only: the app's port
     * unhooked and a connect still waiting given up, the adapter left
     * connected to the device, a line in the log, and a short wait. Nothing
     * else: no Bluetooth switched off, nothing forgotten.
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
    assert.match(up, /noteBegan\(count\) set\(\{ restarted: true \}\)/)
    assert.match(up, /export function watchForUpdates\(\) \{ noteHowItBegan\(\) const first = setTimeout\(askQuietly, FIRST_ASK_MS\)/)
    assert.match(up, /const count = Number\(api\.latestContext\?\.restartCount \?\? NaN\)/)

    /* THE NEW-VERSION CARD: Restart now in both places for everybody, and the card for a stuck restart before it, handed the same two places. */
    const card = flat(read('mobile/src/components/UpdateReady.js'))
    const hand = 'if (stuck) return <AfterRestart over={over} shown />'
    assert.ok(card.includes('const stuck = useAfterRestart()'))
    assert.ok(card.includes(hand))
    assert.ok(card.indexOf(hand) < card.indexOf('<Toast open={open} yields>'), 'Restart now is drawn before the card for a stuck restart is asked')
    assert.equal((card.match(/<Press label="Restart now"/g) || []).length, 2)
    assert.equal((card.match(/onPress=\{\(\) => applyNow\(\)\}/g) || []).length, 2)
    assert.ok(!/restartsHere|UpdateByClosing/.test(card))
    /* The waiting version's lines are asked for before anything is handed over. */
    const asks = card.indexOf('askWaiting(updates.waitingVersion)')
    assert.ok(asks >= 0 && asks < card.indexOf(hand))

    /* THE CARD FOR A STUCK RESTART: one note over one row, one button, no Restart now, and its own ✕. */
    const after = flat(read('mobile/src/components/AfterRestart.js'))
    assert.ok(!/applyNow|Restart now|reloadAsync/.test(after), 'the card for a stuck restart offers another restart')
    const body = after.slice(after.indexOf('export default function AfterRestart'))
    assert.match(body, /const row = \( <View style=\{ROW\}> <Press label=\{HOW_TO_CLOSE\} height=\{over \? 44 : undefined\} grow onPress=\{sayHowToClose\} \/> <\/View> \)/)
    assert.match(body, /if \(over\) \{ return \( <Toast open=\{shown\} yields> <Note tone="warn" onDismiss=\{dismissAfterRestart\}> \{AFTER_RESTART_SHORT\} <\/Note> \{row\} <\/Toast> \) \}/)
    assert.match(body, /if \(!shown\) return null return \( <View style=\{\{ paddingHorizontal: space\.lg, paddingTop: space\.sm, gap: space\.sm \}\}> <Note tone="warn" onDismiss=\{dismissAfterRestart\}> \{AFTER_RESTART\} <\/Note> \{row\} <\/View> \) \}/)
    assert.equal((body.match(/<Note\b/g) || []).length, 2)
    assert.equal((body.match(/<Press\b/g) || []).length, 1)
    const rowOf = (src) => (code(src).match(/const ROW = \{[^}]*\}/) || [''])[0]
    assert.equal(rowOf(read('mobile/src/components/AfterRestart.js')), rowOf(read('mobile/src/components/UpdateReady.js')), 'the card’s row is not the new-version card’s row')
    /* Who it is said to: the rule, handed what the device knows, and the clock from launch. */
    assert.match(after, /return saysAfterRestart\(\{ may: restartMayStick\(\{ os: Platform\.OS, bluetooth: bluetoothSupported\(\) \}\), restarted: updates\.restarted, bluetoothOn, phase, joined: seen\.joined, waitedMs: seen\.since === null \? 0 : Date\.now\(\) - seen\.since, cable, trouble, dismissed: updates\.afterDismissed \}\)/)
    assert.match(after, /export const sayHowToClose = \(\) => Alert\.alert\(AFTER_RESTART_TITLE, afterRestartSaid\(howToClose\(Platform\.OS\)\)\)/)

    /* The clock is watched from launch, and it never reaches a restart. */
    const clock = read('mobile/src/lib/afterRestart.js')
    assert.ok(!/updates|reloadAsync|applyNow/.test(code(clock)), 'the card’s clock reaches the restart')
    assert.match(flat(clock), /const look = \(\) => \{ const next = stepTrying\(seen, bluetoothPhase\(\), Date\.now\(\)\)/)
    assert.match(flat(clock), /export function watchAfterRestart\(\) \{ look\(\) const off = subscribeBluetooth\(look\)/)
    const app = flat(read('mobile/App.js'))
    assert.match(app, /useEffect\(\(\) => watchForUpdates\(\), \[\]\) useEffect\(\(\) => watchAfterRestart\(\), \[\]\)/)
    /* Over Play only while the rig is not connected, as always: Restart now never comes up under a thumb mid-song. */
    assert.match(app, /const readyOverPlay = playOnScreen && link\.link !== 'connected'/)
    assert.match(app, /\{readyOverPlay \? <UpdateReady over onWhatsNew=\{openWhatsNew\} \/> : null\}/)
    assert.ok(!/UpdateDue|UpdateByClosing/.test(app))

    /* Settings → About → Updates: a tap restarts into it, everywhere. */
    const settings = flat(read('mobile/src/screens/Settings.js'))
    assert.match(settings, /updates\.phase === 'ready' \? 'Ready — tap to restart into it'/)
    assert.match(settings, /if \(updates\.phase === 'ready'\) return applyNow\(\)/)
    assert.ok(!/sayHowToClose|CLOSE_TO_UPDATE|restartsHere/.test(settings))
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

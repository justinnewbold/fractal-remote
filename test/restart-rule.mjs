/*
 * The app does not restart itself for a new version on an iPhone or iPad
 * (lib/restartRule), and the iPhone Duo's Gig side: its two buttons, and
 * what it says with no setlist on.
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
  let at = 0
  for (;;) {
    const i = text.indexOf('<Press', at)
    if (i < 0) break
    at = i + 6
    if (/\w/.test(text[at] || '')) continue
    let depth = 0
    let j = at
    for (; j < text.length; j++) {
      const c = text[j]
      if (c === '{') depth += 1
      else if (c === '}') depth -= 1
      else if (c === '>' && depth === 0) break
    }
    out.push(text.slice(i, j + 1))
    at = j
  }
  return out
}

/* A positive flex in a style: 1, 2, 0.5. Any of them takes the basis to nought. Not flexGrow, flexShrink or flexBasis, which are other words. */
const FLEX = /\bflex: ?(?:[1-9]|0?\.\d*[1-9])/

/* What a name stands for where the same file says `const NAME = { … }` or `[ … ]`, brackets counted; '' where it does not. */
function constantIn(file, name) {
  const at = file.search(new RegExp(`\\bconst ${name} = [\\[{]`))
  if (at < 0) return ''
  const from = file.indexOf('=', at) + 2
  let depth = 0
  let j = from
  for (; j < file.length; j++) {
    if (file[j] === '{' || file[j] === '[') depth += 1
    else if (file[j] === '}' || file[j] === ']') {
      depth -= 1
      if (depth === 0) break
    }
  }
  return file.slice(from, j + 1)
}

/*
 * Whether a button's own `style` prop, braces counted, hands it a flex:
 * written in place, inside an array, or behind a constant of the same file
 * (`file`, where given: a third of the app's styled buttons take theirs so).
 */
function flexAsStyle(el, file = '') {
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

  test('restart rule: an iPhone or iPad with Bluetooth MIDI never restarts itself for a new version; everything else does as before', () => {
    assert.equal(r.restartsInApp({ os: 'ios', bluetooth: true }), false)
    /* A build with no Bluetooth MIDI in it has nothing for a restart to trip up. */
    assert.equal(r.restartsInApp({ os: 'ios', bluetooth: false }), true)
    assert.equal(r.restartsInApp({ os: 'android', bluetooth: true }), true)
    assert.equal(r.restartsInApp({ os: 'android', bluetooth: false }), true)
    assert.equal(r.restartsInApp({ os: 'web', bluetooth: true }), true)
    assert.equal(r.restartsInApp(), true)
    /* Only a plain yes counts as having Bluetooth. */
    assert.equal(r.restartsInApp({ os: 'ios', bluetooth: 'yes' }), true)
    assert.ok(!/\bimport\b|require\(/.test(code(read('mobile/src/lib/restartRule.js'))))

    /*
     * NO SENTENCE ON THE CARD IS LONGER THAN THE ONE IT STANDS IN FOR, read
     * off the card with Restart now itself. Floating, that one was measured
     * at two lines on the narrowest phone, and a longer one reaches down
     * over the scenes. In the column the card sits over the frame the two
     * sides are measured in, and a taller card took the second half away
     * from an iPhone Duo and from a phone on its side.
     */
    const old = read('mobile/src/components/UpdateReady.js')
    const floating = old.match(/const FLOATING = '([^']+)'/)[1]
    const column = old.match(/<Note tone="warn" onDismiss=\{dismissReady\}>\s+(A new version of the app is ready\.[^<]+?)\s+<\/Note>/)[1]
    assert.equal(floating.length, 42)
    assert.equal(column.length, 73)
    for (const said of [r.CLOSE_TO_UPDATE_SHORT, r.AFTER_RESTART_SHORT]) assert.ok(said.length <= floating.length, `the floating line "${said}" is ${said.length} characters, over ${floating.length}`)
    for (const said of [r.CLOSE_TO_UPDATE, r.AFTER_RESTART]) assert.ok(said.length <= column.length, `the column's line "${said}" is ${said.length} characters, over ${column.length}`)
    for (const said of [r.CLOSE_TO_UPDATE, r.CLOSE_TO_UPDATE_SHORT, r.CLOSE_TO_UPDATE_ROW, r.AFTER_RESTART, r.AFTER_RESTART_SHORT, r.HOW_TO_CLOSE]) {
      assert.match(said, /[Cc]lose/)
      assert.ok(!/restart/i.test(said), `"${said}" offers a restart the app will not make`)
      /* The words name no kind of device: the same card is an iPad's. */
      assert.ok(!/iPhone|iPad|phone/i.test(said))
    }
    /* The alerts' titles are read too: neither promises a restart or names a device. */
    for (const said of [r.CLOSE_TO_UPDATE_TITLE, r.AFTER_RESTART_TITLE, r.closeToUpdateSaid('')]) {
      assert.ok(said.length > 0)
      assert.ok(!/restart/i.test(said), `"${said}" offers a restart the app will not make`)
      assert.ok(!/iPhone|iPad|phone/i.test(said))
    }
    /* What the button says: what closing is for, then how, as one alert. */
    assert.equal(r.closeToUpdateSaid('To close it: swipe.'), 'The app takes it the next time it is opened from closed. To close it: swipe.')
    assert.match(r.afterRestartSaid('To close it: swipe.'), /^The app restarted itself to take a new version\. .*Bluetooth can fail to connect until the app is closed\. To close it: swipe\.$/)
    assert.match(r.NOT_BY_ITSELF, /^not switching to the new version from inside the app/)
  })

  test('restart rule: a copy that began with the app’s own restart says the cure, only where it matters', () => {
    /* The update library's count: nought is opened from closed, and anything that is not a count is not a restart. */
    assert.equal(r.beganWithRestart(0), false)
    assert.equal(r.beganWithRestart(1), true)
    assert.equal(r.beganWithRestart(3), true)
    for (const not of [NaN, undefined, null, '1', -1, Infinity]) assert.equal(r.beganWithRestart(not), false, `${String(not)} was taken for a restart`)

    const yes = { restarts: false, restarted: true, bluetoothOn: true, phase: 'connecting', dismissed: false }
    assert.equal(r.saysAfterRestart(yes), true)
    for (const phase of ['off', 'idle', 'connecting', '', 'failed']) assert.equal(r.saysAfterRestart({ ...yes, phase }), true, phase)
    /* Connected, it is not stuck: nothing to say. */
    assert.equal(r.saysAfterRestart({ ...yes, phase: 'connected' }), false)
    /* Somebody who does not use Bluetooth is asked nothing. */
    assert.equal(r.saysAfterRestart({ ...yes, bluetoothOn: false }), false)
    /* A copy opened from closed has nothing to cure. */
    assert.equal(r.saysAfterRestart({ ...yes, restarted: false }), false)
    /* Where the app still restarts itself (Android) the restart is its ordinary way in, never a fault. */
    assert.equal(r.saysAfterRestart({ ...yes, restarts: true }), false)
    /* Put away with its ✕. */
    assert.equal(r.saysAfterRestart({ ...yes, dismissed: true }), false)
    assert.equal(r.saysAfterRestart(), false)
    assert.equal(r.saysAfterRestart({ restarted: true, bluetoothOn: true }), false, 'said without being told the app no longer restarts itself')
  })

  test('restart rule: nothing restarts the app where the rule says no, by itself or from a button, and the card says how the version goes in', () => {
    const up = flat(read('mobile/src/lib/updates.js'))
    assert.match(up, /export const restartsHere = \(\) => restartsInApp\(\{ os: Platform\.OS, bluetooth: bluetoothSupported\(\) \}\)/)
    /* The restart itself asks first, so no caller can get past it. */
    assert.match(up, /export const applyNow = async \(\) => \{ if \(!restartsHere\(\)\) return false const api = await load\(\)/)
    /* And the switch the app makes by itself stands back, whatever its rule says: at a yes it puts the card back and marks the version due, and never reaches the restart. */
    assert.match(
      up,
      /function switchIfDue\(awayMs, left\) \{ const leftAgoMs = left \? Date\.now\(\) - left\.at : 0 const decision = shouldApplyNow\(\{ phase: state\.phase, back: true, awayMs, left, leftAgoMs, now: rigNow\(\) \}\) if \(!restartsHere\(\)\) \{ if \(state\.phase === 'ready'\) logDebug\('updates', decision\.yes \? `\$\{NOT_BY_ITSELF\}; the card says so again \(\$\{decision\.why\}\)` : NOT_BY_ITSELF\) if \(decision\.yes\) set\(\{ dismissed: false, due: true \}\) return false \}/
    )
    /* With a version waiting there, the half-hourly ask looks for a newer one, and never touches the phase. */
    assert.match(up, /const askQuietly = \(\) => \{ if \(state\.phase === 'ready' && !restartsHere\(\)\) \{ refreshWaiting\(\) return \} if \(\['checking', 'downloading', 'ready', 'off'\]\.includes\(state\.phase\)\) return/)
    const refresh = up.slice(up.indexOf('const refreshWaiting = async () => {'), up.indexOf('const askQuietly = () => {'))
    assert.ok(refresh.length > 100)
    assert.ok(!/phase:/.test(refresh), 'looking for a newer version changes the phase, so the card goes away while it looks')
    assert.ok(!/reloadAsync|applyNow/.test(refresh))
    /* How the copy began is asked at the start, before the first ask. */
    assert.match(up, /export function watchForUpdates\(\) \{ noteHowItBegan\(\) const first = setTimeout\(askQuietly, FIRST_ASK_MS\)/)
    assert.match(up, /const count = Number\(api\.latestContext\?\.restartCount \?\? NaN\)/)
    /* The log's line for a download says how it will go in on this device. */
    assert.match(up, /if \(got === 'ready'\) \{ logDebug\('updates', restartsHere\(\) \? 'a new version has downloaded; it goes in when the app is next opened after two hours away from the rig, or with Restart now' : 'a new version has downloaded; it goes in the next time the app is closed and opened'\) \}/)

    /* The card: where the app does not restart itself it is another card, handed the same two places, before either Restart now is reached. */
    const card = flat(read('mobile/src/components/UpdateReady.js'))
    const hand = 'if (!restartsHere()) return <UpdateByClosing over={over} open={open} onWhatsNew={onWhatsNew} />'
    assert.ok(card.includes(hand), 'the card no longer asks whether the app restarts itself')
    assert.ok(card.indexOf(hand) < card.indexOf('<Toast open={open} yields>'), 'a Restart now is drawn before the card asks')
    /* And the hook that asks for the waiting version's lines runs before it hands over. */
    const asks = card.indexOf('askWaiting(updates.waitingVersion)')
    assert.ok(asks >= 0 && asks < card.indexOf(hand), 'the waiting version’s lines are not asked for before the card is handed over')
    const byClosing = flat(read('mobile/src/components/UpdateByClosing.js'))
    assert.ok(!/applyNow|Restart now|reloadAsync/.test(byClosing), 'the card offers a restart where the app does not make one')
    /*
     * THE SAME SHAPE AS THE CARD IT STANDS IN FOR, in both places: ONE note
     * over ONE row, the row one button and What's new. Nothing else is
     * drawn, so the card is never taller than the one with Restart now. And
     * the button is that one's height: 44 floating, a button's own in the
     * column.
     */
    const body = byClosing.slice(byClosing.indexOf('export default function UpdateByClosing'), byClosing.indexOf('export function UpdateDue'))
    assert.match(body, /const row = \( <View style=\{ROW\}> <Press label=\{HOW_TO_CLOSE\} height=\{over \? 44 : undefined\} grow onPress=\{\(\) => sayHowToClose\(after\)\} \/> \{onWhatsNew && !after \? <WhatsNewLink onPress=\{onWhatsNew\} \/> : null\} <\/View> \)/)
    assert.match(body, /if \(over\) \{ return \( <Toast open=\{shown\} yields> <Note tone="warn" onDismiss=\{dismissReady\}> \{words\} <\/Note> \{row\} <\/Toast> \) \}/)
    assert.match(body, /if \(!shown\) return null return \( <View style=\{\{ paddingHorizontal: space\.lg, paddingTop: space\.sm, gap: space\.sm \}\}> <Note tone="warn" onDismiss=\{dismissReady\}> \{words\} <\/Note> \{row\} <\/View> \) \}/)
    assert.equal((body.match(/<Note\b/g) || []).length, 2, 'a second note makes the card taller than the one it stands in for')
    assert.equal((body.match(/<Press\b/g) || []).length, 1)
    assert.equal((body.match(/<WhatsNewLink\b/g) || []).length, 1)
    /* The column's padding and gap are the old card's own. */
    assert.ok(card.includes("<View style={{ paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.sm }}>"))
    /* Which words: a waiting version's own first, and the after-restart ones only with none waiting. */
    assert.match(body, /const after = restart && !open && saysAfterRestart\(\{ restarts: restartsHere\(\), restarted: updates\.restarted, bluetoothOn, phase, dismissed: updates\.dismissed \}\)/)
    assert.match(body, /const shown = open \|\| after const words = after \? \(over \? AFTER_RESTART_SHORT : AFTER_RESTART\) : over \? CLOSE_TO_UPDATE_SHORT : CLOSE_TO_UPDATE/)
    /* What the button says, for the device in hand. */
    assert.match(byClosing, /export const sayHowToClose = \(after = false\) => after \? Alert\.alert\(AFTER_RESTART_TITLE, afterRestartSaid\(howToClose\(Platform\.OS\)\)\) : Alert\.alert\(CLOSE_TO_UPDATE_TITLE, closeToUpdateSaid\(howToClose\(Platform\.OS\)\)\)/)

    /*
     * OVER PLAY ON THE RIG: only a version that is due (it has waited
     * through a break), only where the app does not restart itself, never
     * the after-restart card (connected, nothing is stuck), and App draws it
     * only where the floating card is not already.
     */
    const due = byClosing.slice(byClosing.indexOf('export function UpdateDue'))
    assert.match(due, /const open = !restartsHere\(\) && updates\.due === true && updates\.phase === 'ready' && !updates\.dismissed/)
    assert.match(due, /if \(!open\) return null return <UpdateByClosing over open restart=\{false\} onWhatsNew=\{onWhatsNew\} \/>/)
    const app = flat(read('mobile/App.js'))
    assert.match(app, /\{readyOverPlay \? <UpdateReady over onWhatsNew=\{openWhatsNew\} \/> : null\} (?:\{ \} )?\{playOnScreen && !readyOverPlay \? <UpdateDue onWhatsNew=\{openWhatsNew\} \/> : null\}/)
    assert.equal((app.match(/<UpdateDue\b/g) || []).length, 1)

    /* Settings → About → Updates: the row says it, and a tap says what the card's button says, in place of restarting. */
    const settings = flat(read('mobile/src/screens/Settings.js'))
    assert.match(settings, /updates\.phase === 'ready' \? restartsHere\(\) \? 'Ready — tap to restart into it' : CLOSE_TO_UPDATE_ROW/)
    assert.match(settings, /if \(updates\.phase === 'ready' && !restartsHere\(\)\) return sayHowToClose\(\) if \(updates\.phase === 'ready'\) return applyNow\(\)/)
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

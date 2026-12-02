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

    /* The floating card's line is no longer than the one it stands in for, which was measured at two lines on the narrowest phone: a longer one reaches down over the scenes. */
    assert.ok(r.CLOSE_TO_UPDATE_SHORT.length <= 42, `the floating line grew to ${r.CLOSE_TO_UPDATE_SHORT.length} characters`)
    for (const said of [r.CLOSE_TO_UPDATE, r.CLOSE_TO_UPDATE_SHORT, r.CLOSE_TO_UPDATE_ROW]) {
      assert.match(said, /[Cc]lose/)
      assert.ok(!/restart/i.test(said), `"${said}" offers a restart the app will not make`)
      /* The words name no kind of device: the same card is an iPad's. */
      assert.ok(!/iPhone|iPad|phone/i.test(said))
    }
    assert.match(r.NOT_BY_ITSELF, /^not switching to the new version from inside the app/)
  })

  test('restart rule: nothing restarts the app where the rule says no, by itself or from a button, and the card says how the version goes in', () => {
    const up = flat(read('mobile/src/lib/updates.js'))
    assert.match(up, /export const restartsHere = \(\) => restartsInApp\(\{ os: Platform\.OS, bluetooth: bluetoothSupported\(\) \}\)/)
    /* The restart itself asks first, so no caller can get past it. */
    assert.match(up, /export const applyNow = async \(\) => \{ if \(!restartsHere\(\)\) return false const api = await load\(\)/)
    /* And the switch the app makes by itself stands back before it asks its own rule, saying why once there is a version waiting. */
    assert.match(up, /function switchIfDue\(awayMs, left\) \{ if \(!restartsHere\(\)\) \{ if \(state\.phase === 'ready'\) logDebug\('updates', NOT_BY_ITSELF\) return false \} const leftAgoMs/)
    /* The log's line for a download says how it will go in on this device. */
    assert.match(up, /restartsHere\(\) \? 'a new version has downloaded; it goes in when the app is next opened after two hours away from the rig, or with Restart now' : 'a new version has downloaded; it goes in the next time the app is closed and opened'/)

    /* The card: where the app does not restart itself it is another card, handed the same two places, before either Restart now is reached. */
    const card = flat(read('mobile/src/components/UpdateReady.js'))
    const hand = 'if (!restartsHere()) return <UpdateByClosing over={over} open={open} onWhatsNew={onWhatsNew} />'
    assert.ok(card.includes(hand), 'the card no longer asks whether the app restarts itself')
    assert.ok(card.indexOf(hand) < card.indexOf('<Toast open={open} yields>'), 'a Restart now is drawn before the card asks')
    /* And the hook that asks for the waiting version's lines runs before it hands over. */
    assert.ok(card.indexOf('askWaiting(updates.waitingVersion)') < card.indexOf(hand))
    const byClosing = flat(read('mobile/src/components/UpdateByClosing.js'))
    assert.ok(!/applyNow|Restart now|reloadAsync/.test(byClosing), 'the card offers a restart where the app does not make one')
    assert.match(byClosing, /if \(over\) \{ return \( <Toast open=\{open\} yields> <Note tone="warn" onDismiss=\{dismissReady\}> \{CLOSE_TO_UPDATE_SHORT\} <\/Note>/)
    assert.match(byClosing, /if \(!open\) return null return \( <View [^>]*> <Note tone="warn" onDismiss=\{dismissReady\}> \{CLOSE_TO_UPDATE\} <\/Note> <Note>\{howToClose\(Platform\.OS\)\}<\/Note>/)
    /* What's new is still one tap away on both, and nothing else can be pressed. */
    assert.equal((byClosing.match(/<WhatsNewLink onPress=\{onWhatsNew\} \/>/g) || []).length, 2)
    assert.ok(!/<Press\b/.test(byClosing))

    /* Settings → About → Updates: the row says it, and a tap says how to close an app in place of restarting. */
    const settings = flat(read('mobile/src/screens/Settings.js'))
    assert.match(settings, /updates\.phase === 'ready' \? restartsHere\(\) \? 'Ready — tap to restart into it' : CLOSE_TO_UPDATE_ROW/)
    assert.match(settings, /if \(updates\.phase === 'ready' && !restartsHere\(\)\) return Alert\.alert\(CLOSE_TO_UPDATE_TITLE, howToClose\(Platform\.OS\)\) if \(updates\.phase === 'ready'\) return applyNow\(\)/)
  })

  test('the Gig side: Previous and Next share the row, and with no setlist on it says what the side is for', async () => {
    const side = flat(read('mobile/src/components/DuoSides.js'))
    assert.match(side, /<Press label="‹ Previous" height=\{TAP \+ 16\} grow disabled=\{!can\(hands\?\.lastAt\)\} onPress=\{\(\) => playHands\(\)\?\.step\?\.\(-1\)\} \/>/)
    assert.match(side, /<Press label="Next ›" height=\{TAP \+ 16\} tone="signal" on grow disabled=\{!can\(hands\?\.nextAt\)\} onPress=\{\(\) => playHands\(\)\?\.step\?\.\(1\)\} \/>/)
    /* The notes only with a setlist on; otherwise the side's own words, which know the stars from nothing at all. In the notes' own file: the Duo's sides do not read the rig themselves. */
    assert.match(side, /<GigNotes \/>/)
    assert.ok(!/<NotesPage/.test(side))
    const notes = flat(read('mobile/src/components/SongNotes.js'))
    assert.match(notes, /export function GigNotes\(\) \{ useStored\(\) const device = useRig\(ofSlug\) const source = sourceFor\(device\) if \(setlistOn\(source, listsFor\(device\)\) !== null\) return <NotesPage \/> return \( <View [^>]*> <Text [^>]*>\{gigEmpty\(source === STARRED\)\}<\/Text> <\/View> \) \}/)

    const n = await import('../mobile/src/lib/songNotes.js')
    assert.match(n.gigEmpty(true), /^Starred is on/)
    assert.ok(!/Starred/.test(n.gigEmpty(false)))
    for (const said of [n.gigEmpty(true), n.gigEmpty(false), n.gigEmpty()]) {
      assert.match(said, /Tap Setlists on Play and pick a setlist/)
      assert.match(said, /lyrics, chords or cues/)
      assert.ok(!/No setlist is on/.test(said))
    }
    assert.equal(n.gigEmpty(), n.gigEmpty(false))
    /* Play's own button is the one the words name. */
    assert.match(read('mobile/src/screens/Stage.js'), /caption="Setlists"|caption=\{?['"]Setlists['"]/)

    /*
     * NO BUTTON IS HANDED `flex: 1` AS STYLE, anywhere in the app. The button
     * says its own grow and basis, which win over a flex handed in, and the
     * flex still takes its basis to nought: the button is drawn with no
     * width, a blank sliver (the Gig side's two, on his Duo). `grow` is the
     * button's own word for sharing a row.
     */
    const root = fileURLToPath(new URL('../mobile', import.meta.url))
    for (const f of [...walk(`${root}/src`), `${root}/App.js`]) {
      const text = code(readFileSync(f, 'utf8'))
      const hit = text.match(/<Press\b[^>]*?style=\{\{[^}]*\bflex: ?1\b/)
      assert.ok(!hit, `${f.replaceAll('\\', '/').split('/mobile/')[1]} hands a button flex: 1 as style: it is drawn with no width. Use grow.`)
    }
  })
}

/**
 * TONE3000 FROM A HELD NAM BLOCK (mobile/src/lib/tone3000Quick.js,
 * tone3000Words.js, useTone3000Quick.js, components/Tone3000Quick.js, and
 * their place in screens/Stage's hold pop-up and components/Tone3000Test).
 *
 * "I want it in the app in a few places. One is if they hold a nam block it
 * pulls up the quick edit screen on top of it have it say tone 3000 where
 * they can click on it and browse tones preview them and then download them
 * directly and then it'll take them back to that screen so it's very
 * streamlined." (Justin, 14 November 2026.)
 *
 * Held here: it is offered on a NAM block and nothing else, to his account
 * until the switch says everybody; the pop-up everybody else gets is the
 * one it was; Preview plays in the block that was held, Get plays it there
 * and hands the pop-up back to its knobs only when the block has said it is
 * playing; and every word says what happens in the place it is said.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const read = (p) => readFileSync(join(ROOT, p), 'utf8')
const flat = (s) => s.replace(/\s+/g, ' ')
const code = (s) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ')

const rule = () => import('../mobile/src/lib/tone3000Quick.js')
const words = () => import('../mobile/src/lib/tone3000Words.js')

export function run(test) {
  test('tone3000 quick: an AM4’s NAM block (firmware 3.00) is offered it over its channels, and every sentence names the AM4', async () => {
    const { tone3000QuickFor, namNumber, doorBlock } = await rule()
    const u = await import('../mobile/src/lib/captureUnit.js')
    const { AM4_NAM_BLOCKS } = await import('../mobile/src/lib/am4-nam.js')
    assert.deepEqual([...AM4_NAM_BLOCKS], [0xd1, 0xd2])
    const nam = (more = {}) => ({ slug: 'nam', name: 'NAM 1', ...more })
    /* Its two blocks, by the family and the number, as an Axe-Fx III's are. */
    assert.equal(tone3000QuickFor(true, nam(), 0xd1), true)
    assert.equal(tone3000QuickFor(true, nam(), 0xd2), true)
    assert.equal(tone3000QuickFor(false, nam(), 0xd1), false)
    assert.equal(tone3000QuickFor(true, { slug: '0xd1' }, 0xd1), false, 'a block the wire did not name NAM (the switch closed) was offered it')
    assert.deepEqual([namNumber(0xd1), namNumber(0xd2), namNumber(0xd3)], [1, 2, 0])
    /* With no knobs up, only an AM4's NAM block that has none: never an Axe-Fx III's, whose pop-up without knobs is word for word what it was. */
    const bare = nam({ knobs: false })
    assert.equal(doorBlock(false, bare, 0xd1), bare)
    assert.equal(doorBlock(false, nam(), 0xd1), null)
    assert.equal(doorBlock(false, bare, 206), null)
    assert.equal(doorBlock(false, null, 0xd1), null)
    assert.equal(doorBlock(true, bare, 206), bare)
    /* Which unit: an AM4's by its own numbers, whatever the name; the III's two numbers are an FM9's too since its firmware 13.00, so those go by the unit linked. */
    assert.deepEqual([u.unitOfNam(0xd1), u.unitOfNam(0xd2), u.unitOfNam(206), u.unitOfNam(null)], ['AM4', 'AM4', 'Axe-Fx III', 'Axe-Fx III'])
    assert.deepEqual([u.unitOfNam(0xd1, 'FM9'), u.unitOfNam(0xd2, 'Axe-Fx III'), u.unitOfNam(0xd1, 'AM4')], ['AM4', 'AM4', 'AM4'])
    assert.deepEqual([u.namBlocksOf(206), u.namBlocksOf(207)].map((b) => [...b]), [[206, 207], [206, 207]])
    assert.deepEqual([[...u.namBlocksOf(0xd2)], [...u.namBlocksOf(207)], u.namBlocksOf(58)], [[0xd1, 0xd2], [206, 207], null])
    assert.deepEqual([u.firstNamOf('AM4'), u.firstNamOf('Axe-Fx III'), u.firstNamOf(''), u.firstNamOf('FM3'), u.firstNamOf('FM9')], [0xd1, 206, 206, 206, 206])
    /* The words are the Axe-Fx III's with the name put in: none of them still says Axe-Fx III of an AM4, and of an Axe-Fx III each is untouched. */
    const w = await words()
    const all = [...w.stepsFor({ n: 1, held: true, back: 'channels' }), w.stepsFoot({ n: 1, held: true }), w.capturesNote({ n: 1, held: true, back: 'channels' }), w.getSays('X', { n: 1, held: true, back: 'channels' }), w.previewSays('X', 1), w.ON_UNIT, w.SENT_TO_UNIT, w.SENDING_TO_UNIT, w.NOT_ON_UNIT, 'An Axe-Fx III plays it', 'on an Axe-Fx III']
    for (const said of all) {
      assert.equal(u.forUnit(said, 'Axe-Fx III'), said)
      assert.equal(u.forUnit(said), said)
      const am4 = u.forUnit(said, 'AM4')
      assert.ok(!/Axe-Fx/.test(am4), am4)
      assert.ok(!/\ban? AM4\b/.test(am4) || /\b[Aa]n AM4\b/.test(am4), am4)
    }
    assert.equal(u.forUnit(w.ON_UNIT, 'AM4'), 'On your AM4')
    assert.equal(u.forUnit(null, 'AM4'), null)
    /* A Get from there goes back to the block's channels, and says so. */
    assert.equal(w.backToChannels(1), '‹ Back to NAM 1’s channels')
    assert.match(w.getSays('X', { n: 1, held: true, back: 'channels' }), /goes back to its channels$/)
    assert.match(w.capturesNote({ n: 1, held: true, back: 'channels' }), /takes you back to its channels\./)
    /* The page says each of its sentences through that one door, and plays in the unit's own blocks. */
    const card = flat(code(read('mobile/src/components/Tone3000Test.js')))
    assert.match(card, /const deviceName = useDeviceName\(\) const NAM_BLOCKS = namBlocksOf\(block\) \|\| namBlocksOf\(firstNamOf\(deviceName\)\) const playIn = NAM_BLOCKS\.includes\(block\) \? block : NAM_BLOCKS\[0\] const unit = unitOfNam\(playIn, deviceName\) const u = \(text\) => forUnit\(text, unit\)/)
    /* Every note through it too, but the one that names the three units a capture can go to (lib/captureLine `raw`, test/tone3000-no-unit.mjs). */
    assert.match(card, /head=\{u\(x\.head\)\} line=\{u\(x\.line\)\} more=\{u\(x\.more\)\} sent=\{x\.sent\} of=\{x\.of\} left=\{x\.left\} \/> : <Note key=\{i\}>\{x\.raw \? x\.note : u\(x\.note\)\}<\/Note>/)
    assert.match(card, /\{said \? <Note>\{u\(said\)\}<\/Note> : null\} \{fault \? <Note tone="warn">\{u\(fault\)\}<\/Note> : null\}/)
    assert.ok(!/Axe-Fx III[^'`]*<\//.test(card.replace(/\{u\('[^']*'\)\}/g, '')), 'a sentence drawn on the page names the Axe-Fx III outright')
  })

  test('tone3000 quick: an FM9’s NAM block (firmware 13.00) is the III’s two ids, and every sentence names the FM9 where an FM9 is linked', async () => {
    const u = await import('../mobile/src/lib/captureUnit.js')
    const { tone3000QuickFor, namNumber, doorBlock } = await rule()
    assert.equal(u.FM9, 'FM9')
    /* The same two numbers, so the same door and the same NAM 1 and NAM 2. */
    const nam = (more = {}) => ({ slug: 'nam', name: 'NAM 1', ...more })
    assert.equal(tone3000QuickFor(true, nam(), 206), true)
    assert.equal(tone3000QuickFor(true, nam({ name: 'NAM 2' }), 207), true)
    assert.deepEqual([namNumber(206), namNumber(207)], [1, 2])
    /* Its pop-up with no knobs is never given the door: that is an AM4's alone. */
    assert.equal(doorBlock(false, nam({ knobs: false }), 206), null)
    /* Which unit: the FM9 where an FM9 is linked, the III's otherwise, and an AM4's numbers the AM4's whatever is linked. */
    assert.equal(u.unitOfNam(206, 'FM9'), 'FM9')
    assert.equal(u.unitOfNam(207, ' FM9 '), 'FM9')
    for (const other of ['Axe-Fx III', 'FM3', 'AM4', 'fm9', '', null, undefined]) assert.equal(u.unitOfNam(206, other), 'Axe-Fx III', String(other))
    assert.equal(u.unitOfNam(206), 'Axe-Fx III')
    assert.equal(u.unitOfNam(0xd1, 'FM9'), 'AM4')
    assert.equal(u.unitOfNam(null, 'FM9'), 'FM9')
    /* The FM9's Preview plays in its first NAM block, the III's own number. */
    assert.equal(u.firstNamOf('FM9'), 206)
    /* The III's words with the FM9's name put in: none says Axe-Fx III of an FM9, and "an" stays right. */
    const w = await words()
    const all = [...w.stepsFor({ n: 1, held: true, back: 'knobs' }), w.stepsFoot({ n: 1, held: true }), w.capturesNote({ n: 2, held: true, back: 'captures' }), w.getSays('X', { n: 1, held: true, back: 'knobs' }), w.previewSays('X', 2), w.ON_UNIT, w.SENT_TO_UNIT, w.SENDING_TO_UNIT, w.NOT_ON_UNIT, 'An Axe-Fx III plays it', 'on an Axe-Fx III']
    for (const said of all) {
      const fm9 = u.forUnit(said, 'FM9')
      assert.ok(!/Axe-Fx|AM4/.test(fm9), fm9)
      if (said.includes('Axe-Fx III')) assert.ok(fm9.includes('FM9'), fm9)
      assert.equal(u.forUnit(said, 'Axe-Fx III'), said)
    }
    assert.equal(u.forUnit(w.ON_UNIT, 'FM9'), 'On your FM9')
    assert.equal(u.forUnit('An Axe-Fx III plays it, on an Axe-Fx III', 'FM9'), 'An FM9 plays it, on an FM9')
    assert.equal(u.forUnit(null, 'FM9'), null)
  })

  test('tone3000 quick: it is offered on a NAM block and nothing else, and only where the account is let in', async () => {
    const { tone3000QuickFor, namNumber } = await rule()
    const { NAM_BLOCKS } = await import('../mobile/src/lib/nam-install.js')
    assert.deepEqual([...NAM_BLOCKS], [206, 207])
    const nam = (more = {}) => ({ slug: 'nam', name: 'NAM 1', ...more })
    /* The two NAM blocks, for an account it is open to. */
    assert.equal(tone3000QuickFor(true, nam(), 206), true)
    assert.equal(tone3000QuickFor(true, nam({ name: 'NAM 2' }), 207), true)
    assert.deepEqual([namNumber(206), namNumber(207), namNumber(58), namNumber(null)], [1, 2, 0, 0])
    /* The family AND the number: another unit's block with the same number is never offered it, nor a NAM-named block with another number. */
    for (const [block, id] of [[{ slug: 'amp' }, 206], [{ slug: 'cab' }, 207], [nam(), 58], [nam(), 205], [nam(), null], [nam(), '206'], [{ slug: 'NAM' }, 206], [{}, 206], [null, 206], [undefined, 207]]) {
      assert.equal(tone3000QuickFor(true, block, id), false, JSON.stringify([block, id]))
    }
    /* An answer that is not exactly yes is a no: closed, not yet known, or anything else. */
    for (const allowed of [false, null, undefined, 1, 'yes', {}]) assert.equal(tone3000QuickFor(allowed, nam(), 206), false, String(allowed))
    /* Pure: it imports the capture units' own lists of NAM blocks (lib/captureUnit, which imports the two units' lists) and nothing else. */
    assert.deepEqual([...code(read('mobile/src/lib/tone3000Quick.js')).matchAll(/from '([^']+)'/g)].map((m) => m[1]), ['./captureUnit.js'])
    assert.deepEqual([...code(read('mobile/src/lib/captureUnit.js')).matchAll(/from '([^']+)'/g)].map((m) => m[1]), ['./am4-nam.js', './nam-install.js'])
  })

  test('tone3000 quick: his account first, behind a switch of its own, and the pop-up everybody else gets is the one it was', async () => {
    const features = await import('../mobile/src/lib/features.js')
    assert.equal(features.TONE3000_QUICK_FOR_EVERYONE, true, 'TONE3000 from a held NAM block is his account’s alone again: it opened to everyone with 2.0.0 (17 November 2026)')
    const hook = flat(code(read('mobile/src/lib/useTone3000Quick.js')))
    /* His account by the sign-in kept on the device, as the capture picker's is: never a question asked of the server. */
    assert.match(hook, /import \{ useBluetoothAdmin \} from '\.\/bluetooth' import \{ TONE3000_QUICK_FOR_EVERYONE \} from '\.\/features' export const useTone3000Quick = \(\) => \{ const his = useBluetoothAdmin\(\) return TONE3000_QUICK_FOR_EVERYONE \|\| his \}/)
    const door = flat(code(read('mobile/src/components/Tone3000Quick.js')))
    assert.match(door, /export function useTone3000Door\(block, bare = null\) \{ const allowed = useTone3000Quick\(\) const deviceName = useDeviceName\(\) const held = block \|\| doorBlock\(false, bare, bare \? idOf\(bare\) : null\) const id = held \? idOf\(held\) : null const offered = tone3000QuickFor\(allowed, held, id\) return \{ offered, id: offered \? id : null, n: offered \? namNumber\(id\) : 0, unit: unitOfNam\(offered \? id : null, deviceName\), from: offered && !block \? 'channels' : 'knobs' \} \}/)
    /* The unit linked comes from the rig's own name for it, the one hook the capture page reads too. */
    assert.match(door, /import \{ useDeviceName \} from '\.\.\/lib\/namPlayingHere'/)

    /* Play's pop-up. Only the one with the knobs ("the quick edit screen") is asked; the one with the channels alone is held word for word by test/hold-pop.mjs. */
    const stage = flat(code(read('mobile/src/screens/Stage.js')))
    const sheet = stage.slice(stage.indexOf('function ChannelSheet('), stage.indexOf('export const DOWN_DIM'))
    assert.match(sheet, /const library = useTone3000Door\(withKnobs \? block : null, withKnobs \? null : block\)/)
    /* Nothing is drawn where it is not offered: no button, and the page cannot be up. */
    assert.match(sheet, /const libraryDoor = library\.offered \? \( <> <Tone3000Door n=\{library\.n\} onPress=\{\(\) => setBrowsing\(true\)\} \/>/)
    assert.match(sheet, /if \(browsing && library\.offered\) \{/)
    /* Twice: over the knobs, and over the channels of the pop-up that has no knobs, where only an AM4's NAM block is offered it (lib/tone3000Quick doorBlock). */
    assert.equal((sheet.match(/\{libraryDoor\}/g) || []).length, 2)
    assert.match(sheet, /note="Channel" beside=\{keep\.button\} head=\{keep\.notes\}> \{ampDoor\} \{libraryDoor\} \{ampOnOff \? <AmpOnOff block=\{block\} height=\{AMP_ON_OFF_TALL\} \/> : null\} <View/)
    /* Over the knobs, in the pop-up that has them: "on top of it have it say tone 3000". */
    assert.match(sheet, /\{libraryDoor\} <PopKnobs block=\{block\} onScrollLock=\{holdStill\} \/>/)
    /* The page is in the SAME pop-up (same title, same way out, open on the same condition), with the channels put away while it is up. */
    assert.match(sheet, /<Sheet open=\{!!block && channels\?\.length > 1\} onClose=\{onClose\} title=\{name\} note=\{keep\.landed \? SAVED_NOTE : CAPTURES_NOTE\} head=\{keep\.landed \? null : keep\.answer\} tall scrollKey="library" > <Tone3000InPop id=\{library\.id\} n=\{library\.n\} from=\{library\.from\} onBack=\{\(line\) => \{ setCame\(line\) setBrowsing\(false\) \}\} \/> <\/Sheet>/)
    /* It is one sheet, so each of its two pages starts at its own top: left where a long list was scrolled to, the knobs came up blank. */
    const sheetSrc = flat(code(read('mobile/src/components/Sheet.js')))
    assert.match(sheetSrc, /<ScrollView key=\{scrollKey\} contentContainerStyle=/)
    assert.match(sheetSrc, /still = false, scrollKey = undefined, locked = false, onTouchesOver = null, children \}\)/)
    /* Another block held, or the pop-up closed, starts on the knobs with nothing said. */
    assert.match(sheet, /useEffect\(\(\) => \{ const straight = openOn\.current !== null && openOn\.current === library\.id if \(library\.id !== null\) openOn\.current = null setBrowsing\(straight\) setCame\(''\) \}, \[library\.id\]\)/)
    /* And what the block said it is playing is over the knobs when a Get hands them back. */
    assert.match(sheet, /\{came \? <NowPlayingCard line=\{came\} unit=\{library\.unit\} \/> : null\}/)
    /* Play's own file holds the door and nothing of TONE3000's: no client, no card, no words of its own. */
    const src = code(read('mobile/src/screens/Stage.js'))
    assert.deepEqual([...src.matchAll(/from '([^']*[Tt]one3000[^']*)'/g)].map((m) => m[1]), ['../components/Tone3000Quick'])
    assert.ok(!/TONE3000|t3k\b|tone3000Here|Tone3000Test/.test(src))
  })

  test('tone3000 quick: Preview plays in the block that was held, and Get plays it there and gives the pop-up back to its knobs only once the block says it is playing', () => {
    const door = flat(code(read('mobile/src/components/Tone3000Quick.js')))
    const card = flat(code(read('mobile/src/components/Tone3000Test.js')))
    /* The page is the Developer page's own, told which block it was opened from. */
    assert.match(door, /<Press label=\{from === 'captures' \? BACK_TO_CAPTURES : from === 'channels' \? backToChannels\(n\) : backToKnobs\(n\)\} height=\{44\} disabled=\{working\} onPress=\{\(\) => onBack\(''\)\} \/> <Tone3000Test block=\{id\} held backTo=\{from\} onDone=\{\(line\) => onBack\(line \|\| ''\)\} onWorking=\{setWorking\} onPointed=\{onPointed\} \/>/)
    assert.match(door, /export function Tone3000InPop\(\{ id, n, onBack, from = 'knobs', onPointed = null \}\)/)
    /* The button's words are in the live colour: over the captures on the unit it is a row's size and shape, and in plain ink read as one more capture. */
    assert.match(door, /export function Tone3000Door\(\{ n, onPress \}\) \{ return <Press label=\{T3K_QUICK\} sub=\{quickSub\(n\)\} tone="live" inkColor=\{color\.live\} subInk=\{color\.live\} height=\{56\} onPress=\{onPress\} \/> \}/)
    /* Both lines of it, and only while it is neither lit nor disabled, like the label's own colour. */
    assert.match(flat(code(read('mobile/src/components/Press.js'))), /color: on \? color\.onSignal : subInk && !disabled \? subInk : color\.silkDim,/)
    /* The way back waits while a capture is being fetched, sent or pointed at, as the page's own Back does; not while TONE3000's page opens or a tone is read. */
    assert.match(card, /const working = busy !== null && busy !== 'open' && busy !== 'back' && busy !== 'tone' useEffect\(\(\) => \{ onWorking\?\.\(working\) \}, \[working\]\)/)
    /*
     * And a send that lands after the page has gone (the pop-up closed, a
     * preset changed on the unit) is still written down as on the unit,
     * before anything asks whether the page is there: forgotten, the same
     * capture was offered again and went into a second slot.
     */
    assert.match(card, /const \{ slot, went \} = await captureToSlot\(\{ id: m\.id, name: rec\.name, again, find, send, log: \(line\) => logDebug\('tone3000', `capture \$\{m\.id\}: \$\{line\}`\) \}\) if \(went === null\) return if \(went\.ok && went\.got\.name && went\.got\.name !== NAM_EMPTY && Number\.isInteger\(went\.way\)\) keptWay = went\.way if \(!alive\.current\) return if \(!went\.ok\) \{/)
    /* Placed by lib/captureSend captureToSlot (run whole in test/bluetooth.mjs, "one capture into one slot"), which has no page to ask after: never by the page itself. */
    assert.ok(!/\bplace\(m\.id/.test(card), 'the page places a capture itself')
    /* The steps and the note are said for the place the page is in, never the Developer page's by default. */
    assert.match(card, /\{stepsFor\(where\)\.map\(u\)\.map\(/)
    assert.match(card, /\{u\(stepsFoot\(where\)\)\}/)
    assert.match(card, /\{u\(capturesNote\(where\)\)\}/)
    assert.ok(!/stepsFor\(\)|stepsFoot\(\)|capturesNote\(\)/.test(card))
    /* The word on the button that was tapped: Get's, though from a held block it plays too. */
    assert.match(card, /setTapped\(play && !back \? 'play' : 'keep'\)/)
    /* Two ways back on a tone there, one over the other: each says where it goes. And no sign-out in a quick-edit pop-up. */
    assert.match(card, /\{where\.held \? BACK_TO_LIST_HELD : BACK_TO_LIST\}/)
    assert.match(card, /export const BACK_TO_LIST_HELD = '‹ Back to the tones'/)
    /* Never "the list": from Edit's capture list the other way back goes to a list too. Read aloud the same. */
    assert.match(card, /accessibilityLabel=\{where\.held \? 'Back to the tones' : 'Back to the list'\}/)
    assert.match(card, /\{signedIn && !where\.held \? <Press label="Sign out of TONE3000"/)
    /* Never a block that is not a NAM, whatever is handed in; and "held" needs a way back to mean anything. */
    assert.match(card, /const playIn = NAM_BLOCKS\.includes\(block\) \? block : NAM_BLOCKS\[0\]/)
    assert.match(card, /const where = \{ n: NAM_BLOCKS\.indexOf\(playIn\) \+ 1, held: held === true && typeof onDone === 'function', back: backTo === 'captures' \? 'captures' : backTo === 'channels' \? 'channels' : 'knobs' \}/)
    /* Preview: the one send, then the held block pointed at it. It stays on the page. One already on the unit (`there`) is pointed at with nothing sent. */
    assert.match(card, /onPress=\{\(\) => \(there \? useIn\(playIn, at\.slot, m\.id\) : sendToUnit\(m, null, false, true\)\)\} \/>/)
    assert.match(card, /setBusy\(`pick \$\{playIn\}`\) const nowPlaying = await point\(playIn, slot, m\.id, tappedAt\)/)
    /* Get, from a held block: the same, and then back, but only where the block answered with what it is playing. */
    assert.match(card, /onPress=\{\(\) => \(there \? useIn\(playIn, at\.slot, m\.id, true\) : sendToUnit\(m, null, false, where\.held, where\.held\)\)\} \/>/)
    assert.match(card, /if \(back && nowPlaying && alive\.current\) onDone\?\.\(nowPlaying\)/)
    assert.equal((card.match(/if \(back && nowPlaying && alive\.current\) onDone\?\.\(nowPlaying\)/g) || []).length, 2)
    assert.equal((card.match(/onDone\?\.\(/g) || []).length, 2, 'the pop-up is handed back from somewhere else')
    /*
     * `point` answers with the block's own line only where the unit named
     * what it is playing. A slot it names empty, a pick it refused and one
     * that never came back all answer nothing, so the page stays up with
     * the reason on it rather than going back to knobs over nothing.
     */
    const point = card.slice(card.indexOf('const point = async (block, slot, id, tapped = null) => {'), card.indexOf('const useIn = async'))
    assert.deepEqual(point.match(/return [^ ]+/g), ['return line', 'return null'])
    assert.match(point, /if \(got\.name === NAM_EMPTY\) \{ played\(/)
    /* The block is told where it is before it is switched on (which can take a moment), and the line says what became of a block that was off (test/nam-playing.mjs). */
    assert.match(point, /\} else \{ if \(isPlaced\(id\)\) place\(id, slot, true\) if \(block === playIn\) onPointed\?\.\(slot\) const on = await hear\(block, tapped \|\| asked\) const line = pickedLine\(\{ n, name: got\.name, before, on \}\) if \(!saysPlaying\(on\)\) heard\(\{ off: true \}\) played\(line, \{ playing: saysPlaying\(on\) \}\) return line \}/)
    const answered = point.indexOf('return line')
    assert.ok(answered > 0 && answered < point.indexOf('} catch (err) {'), 'only a pick the unit answered returns a line')
    /* A send that stopped part-way and is sent again is still the button it was: a Get from a held block still goes back. */
    assert.match(card, /\[m\.id\]: \{ again: err\.slot, way: Number\.isInteger\(err\?\.way\) \? err\.way : null, play, back, line \}/)
    assert.match(card, /sendToUnit\(m, halted\.again, halted\.way, halted\.play, halted\.back === true\)/)
    /*
     * A capture already on the unit, there, keeps the same two buttons as one that is not ("what's the difference between get it
     * and use it and go back? Little confusing", 17 November 2026): Preview plays it in that block, Get plays it and goes back.
     * No button of another name, and never the other block's, which is not what was held. On the Developer page the two give way
     * to a Play button for each block, as they did.
     */
    assert.match(card, /\{noUse \|\| \(there && !where\.held\) \? null : \( <> <LineButton icon=\{playIcon\} label=\{word\('play', PREVIEW\)\} says=\{u\(previewSays\(named, where\.n, there\)\)\} disabled=\{!!busy\} onPress=\{\(\) => \(there \? useIn\(playIn, at\.slot, m\.id\) : sendToUnit\(m, null, false, true\)\)\} \/> <LineButton icon=\{saveIcon\} label=\{word\('keep', GET\)\} says=\{u\(getSays\(named, \{ \.\.\.where, there \}\)\)\} lit disabled=\{!!busy\} onPress=\{\(\) => \(there \? useIn\(playIn, at\.slot, m\.id, true\) : sendToUnit\(m, null, false, where\.held, where\.held\)\)\} \/> <\/> \)\}/)
    assert.doesNotMatch(card, /there && where\.held|USE_AND_BACK|useAndBackSub/)
    assert.equal((card.match(/useIn\(/g) || []).length, 3, 'a capture on the unit is played from some other button')
    /* The Developer page is handed nothing, so it is what it was: NAM 1, Get leaves what is playing alone, and nothing goes back anywhere. */
    assert.match(flat(code(read('mobile/src/screens/Settings.js'))), /\{head\('TONE3000', 'back'\)\} <Tone3000Test \/>/)
  })

  test('tone3000 quick: every word says what happens where it is said, for NAM 1 and NAM 2, and none says a preview is not kept', async () => {
    const w = await words()
    assert.deepEqual([w.namBlockSaid(1), w.namBlockSaid(2), w.namBlockSaid(0), w.namBlockSaid(undefined)], ['NAM 1', 'NAM 2', 'NAM 1', 'NAM 1'])
    /* The door, and the way back. */
    assert.equal(w.T3K_QUICK, 'TONE3000')
    assert.equal(w.quickSub(2), 'Browse captures, preview them, and get one for NAM 2')
    assert.equal(w.backToKnobs(2), '‹ Back to NAM 2’s knobs')
    /* The two buttons a capture already on the unit used to have there are gone, words and all (17 November 2026): it keeps Preview and Get. */
    assert.equal(w.USE_AND_BACK, undefined)
    assert.equal(w.useAndBackSub, undefined)
    /* From a held block: Preview plays there; Get does the same and goes back. Both keep the capture on the unit, and say so. One plain sentence each, over the captures. */
    assert.equal(w.capturesNote({ n: 2, held: true }), 'Preview plays a capture in NAM 2, so you hear it through your own rig. Get does the same and takes you back to its knobs. Either way the capture goes on the unit and stays there. If NAM 2 is switched off in the scene you are on, it is switched on so you hear it.')
    assert.equal(w.getSays('Plexi', { n: 2, held: true }), 'Get Plexi: puts it on the Axe-Fx III, plays it in NAM 2 and goes back to its knobs')
    assert.equal(w.previewSays('Plexi', 2), 'Preview Plexi: puts it on the Axe-Fx III and plays it in NAM 2')
    /* On the unit already (`there`): read aloud as what the button does then, which is nothing put there a second time. */
    assert.equal(w.previewSays('Plexi', 2, true), 'Preview Plexi: plays it in NAM 2')
    assert.equal(w.getSays('Plexi', { n: 2, held: true, there: true }), 'Get Plexi: plays it in NAM 2 and goes back to its knobs')
    assert.equal(w.getSays('Plexi', { n: 2, held: true, there: false }), w.getSays('Plexi', { n: 2, held: true }))
    assert.equal(w.previewSays('Plexi', 2, false), w.previewSays('Plexi', 2))
    /* The steps keep "once NAM 2 is playing it": a Get whose send or pick fails stays on the page with the reason, and the words allow for it. */
    assert.match(w.stepsFor({ n: 2, held: true })[1], /Preview puts it on the Axe-Fx III and plays it in NAM 2, so you hear it through your own rig\. Get does the same and, once NAM 2 is playing it, takes you back to its knobs\.$/)
    /* And the last step says what happens to a capture already there, and to a block that is off, in the scene the unit is on. */
    assert.equal(w.stepsFor({ n: 2, held: true }).at(-1), 'A capture already on the unit is not sent again: Preview and Get play it where it is. If NAM 2 is switched off in the scene you are on, it is switched on so you hear the capture.')
    assert.equal(w.stepsFor().at(-1), 'A NAM block that is switched off in the scene you are on is switched on when a capture is played in it, so you hear it.')
    assert.equal(w.stepsFoot({ n: 2, held: true }), 'Which capture NAM 2 plays, and its being switched on, are not saved until you save the preset. A capture already on the unit is never written over.')
    /* On its own page they are what they were: NAM 1, and Get leaves what is playing alone. */
    assert.equal(w.capturesNote(), 'Preview and Get both put the capture in an empty slot on the unit, and it stays there. Preview also plays it in NAM 1.')
    assert.match(w.stepsFor()[1], /Get puts it on the unit and leaves what you are playing alone\.$/)
    assert.match(w.stepsFoot(), /^For Preview, the preset you are on needs NAM 1 in it/)
    /* Four steps, the last what happens to a block that is off; a fifth named TONE3000's own page, which is not offered (T3K_CATALOG_PAGE). No step names a button the page does not have. */
    assert.equal(w.stepsFor().length, 4)
    assert.equal(w.stepsFor({ n: 1, held: true }).length, 4)
    assert.equal(w.T3K_CATALOG_PAGE, false)
    for (const at of [{}, { n: 2, held: true }, { n: 1, held: true, back: 'captures' }]) assert.ok(!/Browse TONE3000/.test(w.stepsFor(at).join(' ')))
    /* A held block's page never names the block that was not held, and never says the preset needs a block: it was opened from one. */
    for (const n of [1, 2]) {
      const said = [...w.stepsFor({ n, held: true }), w.stepsFoot({ n, held: true }), w.capturesNote({ n, held: true }), w.getSays('X', { n, held: true }), w.getSays('X', { n, held: true, there: true }), w.previewSays('X', n), w.previewSays('X', n, true), w.quickSub(n), w.backToKnobs(n)].join(' ')
      assert.ok(!said.includes(`NAM ${n === 1 ? 2 : 1}`), said)
      assert.ok(!/needs NAM/.test(said), said)
      /* Plain words, and the house rules for them. */
      assert.ok(!/\b(Safari|Chrome|beta|soon|coming|official|this phone|this device)\b/i.test(said), said)
      assert.ok(!/without keeping|try before|temporar|not (be )?kept|isn’t kept|isn't kept|removed after|goes away|quick listen|just listen/i.test(said), said)
      assert.match(said, /stays there|stays on the unit/)
    }
    /* No phone and no screen in the words: a test reads them as they are. */
    assert.ok(!/\bimport\b|\brequire\(/.test(code(read('mobile/src/lib/tone3000Words.js'))))
  })

  test('tone3000 quick: on the capture list in Edit it is a button over the captures on the unit, the page takes the list’s place in the same sheet, and Edit reads the block again when the list comes back', async () => {
    const picker = flat(code(read('mobile/src/components/CapturePicker.js')))
    const edit = flat(code(read('mobile/src/screens/Edit.js')))
    const card = flat(code(read('mobile/src/components/Tone3000Test.js')))
    /* The same door as Play's pop-up, by the same rule (a NAM block, an account it is open to): the picker is handed the block it is drawn for. */
    assert.match(picker, /import \{ Tone3000Door, Tone3000InPop, useTone3000Door \} from '\.\/Tone3000Quick'/)
    assert.match(picker, /const library = useTone3000Door\(block\)/)
    assert.match(edit, /<CapturePicker slot=\{capture\.slot\} choosing=\{capturing\} disabled=\{!!restoring \|\| capturing !== null \|\| rereading\} onPick=\{pickCapture\} block=\{block\} onChanged=\{captureChanged\} \/>/)
    /* Over the list ("they see the ones they've already downloaded but then they can also click tone 3000 from that"), and nothing where it is not offered. */
    assert.match(picker, /<View style=\{\{ gap: space\.sm \}\}> \{library\.offered \? <Tone3000Door n=\{library\.n\} onPress=\{browse\} \/> : null\} \{came \? <NowPlayingCard line=\{came\} unit=\{library\.unit\} \/> : null\} \{reading \? <Note>\{reading\}<\/Note> : null\}/)
    assert.equal((picker.match(/<Tone3000Door /g) || []).length, 1)
    /* The page is in the SAME sheet, in the list's place, taller while it is up and starting at its own top; never where it is not offered. */
    assert.match(picker, /tall=\{browsing && library\.offered\} scrollKey=\{browsing && library\.offered \? 'library' : undefined\}/)
    assert.match(picker, /\{open && browsing && library\.offered \? \( <Tone3000InPop id=\{library\.id\} n=\{library\.n\} from="captures" onPointed=\{\(at\) => \{ pointed\.current = at if \(left\.current\) changed\.current\?\.\(at\) \}\} onBack=\{\(line\) => \{ setCame\(line\) setBrowsing\(false\) setNewest\(captures\.done\) loadCaptures\(\) leave\(\) \}\} \/> \) : open \? \(/)
    /*
     * Edit is told with the slot the unit last said the block was pointed
     * at in the library (none at each new visit), through the newest
     * `onChanged`, and a pick that lands after the library was left tells
     * it again.
     */
    assert.match(picker, /const pointed = useRef\(null\) const left = useRef\(true\) const changed = useRef\(onChanged\) changed\.current = onChanged const browse = \(\) => \{ pointed\.current = null left\.current = false setBrowsing\(true\) \} const leave = \(\) => \{ left\.current = true changed\.current\?\.\(pointed\.current\) \}/)
    assert.equal((picker.match(/onChanged/g) || []).length, 3, 'Edit is told from somewhere that does not go through the newest onChanged')
    /* And the page says it: by the unit's own word, for the block it is drawn for, before anything asks whether the page is still up, and before the block is switched on, which is another message and can take a moment. */
    assert.match(card, /if \(isPlaced\(id\)\) place\(id, slot, true\) if \(block === playIn\) onPointed\?\.\(slot\) const on = await hear\(block, tapped \|\| asked\)/)
    /* An empty slot is said too (the block is on it), and a pick that failed says none: it may have landed, so the slot said before it is not vouched for any more. */
    assert.match(card, /unplace\(id\) if \(block === playIn\) onPointed\?\.\(slot\) \} else \{/)
    assert.match(card, /played\(err\?\.message \|\| `\$\{which\} was not changed\.`, \{ playing: false \}\) if \(block === playIn\) onPointed\?\.\(null\) \} return null/)
    assert.equal((card.match(/onPointed\?\.\(/g) || []).length, 3)
    /* And the picker keeps whatever it was last told, none included. */
    assert.match(picker, /onPointed=\{\(at\) => \{ pointed\.current = at /)
    assert.equal((picker.match(/<Sheet /g) || []).length, 1)
    /*
     * When the list comes back: it is read again if a capture was sent
     * (lib/captureListHere marks it changed; loadCaptures asks nothing
     * otherwise), and Edit is told to read the block, which the page may
     * have put on another capture by its own pick. The same when the sheet
     * is closed from the page; and the page is not what is up the next time.
     */
    assert.match(picker, /const close = \(\) => \{ setOpen\(false\) setFind\(''\) if \(browsing\) leave\(\) setBrowsing\(false\) setCame\(''\) \}/)
    assert.match(flat(code(read('mobile/src/lib/captureListHere.js'))), /onCaptureSent\(\(got\) => list\.stale\(got\?\.slot, got\?\.name\)\)/)
    /* The picker still writes nothing to the unit itself, and Edit's own file still holds nothing of TONE3000's. */
    assert.ok(!/chooseCapture|namPickHere|setEnum|setParam|blockParams|lib\/device|Tone3000Test|tone3000Here/.test(picker))
    assert.ok(!/tone3000|t3k/i.test(code(read('mobile/src/screens/Edit.js'))))
    /* Edit's read after it: drawn only where the read says which capture the block is on, and a different capture is a changed preset. */
    assert.match(edit, /const captureChanged = \(pointedAt = null\) => \{ if \(!recapture\.current\) recapture\.current = captureReread\(\(\) => captureEnds\.current\) return recapture\.current\(pointedAt\) \}/)
    assert.match(edit, /captureEnds\.current = \{ read: \(\) => blockParams\(eid\), held: \(\) => !!restoring \|\| ownPick\.current, now: \(\) => captureNow\.current\?\.slot, show: \(fresh\) => \{ setParams\(fresh\.named \|\| \[\]\) setEnums\(fresh\.enums \|\| \[\]\) setLayout\(fresh\.layout \|\| null\) setCapture\(fresh\.capture\) captureNow\.current = fresh\.capture \}, point: \(slot\) => \{ setCapture\(\{ slot \}\) captureNow\.current = \{ slot \} \}, edited: noteEdited, busy: setRereading \}/)
    assert.match(edit, /const captureNow = useRef\(null\) captureNow\.current = capture const captureEnds = useRef\(null\) const recapture = useRef\(null\) const ownPick = useRef\(false\)/)
    /* A pick of Edit's own, its read after a failure included, holds the outside one back, and lets it read when it is over. */
    assert.match(edit, /const pickCapture = async \(slot\) => \{ if \(restoring \|\| capturing !== null \|\| rereading\) return ownPick\.current = true setCapturing\(slot\)/)
    assert.match(edit, /\} finally \{ ownPick\.current = false setCapturing\(null\) setRereading\(false\) recapture\.current\?\.after\(\) \} \}/)
    assert.equal((edit.match(/ownPick\.current = /g) || []).length, 2)
    /* The words there: where Get goes back to is the captures on the unit, never "its knobs". */
    const w = await words()
    assert.equal(w.BACK_TO_CAPTURES, '‹ Back to the captures on the unit')
    const at = { n: 1, held: true, back: 'captures' }
    assert.equal(w.capturesNote(at), 'Preview plays a capture in NAM 1, so you hear it through your own rig. Get does the same and takes you back to the captures on the unit. Either way the capture goes on the unit and stays there. If NAM 1 is switched off in the scene you are on, it is switched on so you hear it.')
    assert.equal(w.getSays('Plexi', at), 'Get Plexi: puts it on the Axe-Fx III, plays it in NAM 1 and goes back to the captures on the unit')
    assert.equal(w.getSays('Plexi', { ...at, there: true }), 'Get Plexi: plays it in NAM 1 and goes back to the captures on the unit')
    assert.match(w.stepsFor(at)[1], /Get does the same and, once NAM 1 is playing it, takes you back to the captures on the unit\.$/)
    const said = [...w.stepsFor(at), w.stepsFoot(at), w.capturesNote(at), w.getSays('X', at), w.getSays('X', { ...at, there: true }), w.BACK_TO_CAPTURES].join(' ')
    assert.ok(!/knobs/.test(said), said)
    assert.ok(!/\b(Safari|Chrome|beta|soon|coming|official|this phone|this device)\b/i.test(said), said)
    assert.ok(!/without keeping|try before|temporar|not (be )?kept|isn’t kept|isn't kept|removed after|goes away|quick listen|just listen/i.test(said), said)
    /* From the knobs they are what they were. */
    assert.equal(w.getSays('Plexi', { n: 2, held: true, back: 'anything else' }), 'Get Plexi: puts it on the Axe-Fx III, plays it in NAM 2 and goes back to its knobs')
    /* The sheet's own note while the page is up says what it is, in the picker's own plain words. */
    assert.match(picker, /note=\{browsing && library\.offered \? 'Captures from TONE3000\. One you preview or get plays on the channel this block is on\.' : newest \? 'The captures on the unit, newest first\. The one picked plays on the channel this block is on\.' : 'The captures on the unit\. The one picked plays on the channel this block is on\.'\}/)
  })

  test('tone3000 quick: Edit reads the block again after the capture list’s page changed its capture: no call dropped, and the unit’s own word believed where the read fails', async () => {
    const { captureReread } = await import('../mobile/src/lib/captureReread.js')
    /* A stand-in for Edit: what the button is on, what was drawn, and reads that answer when told to. */
    const bench = (slot = 5) => {
      const b = { slot, held: false, edited: 0, shown: [], pointed: [], busy: [], reads: [] }
      b.ends = {
        read: () => new Promise((resolve, reject) => b.reads.push({ resolve, reject })),
        held: () => b.held,
        now: () => b.slot,
        show: (fresh) => {
          b.shown.push(fresh.capture.slot)
          b.slot = fresh.capture.slot
        },
        point: (at) => {
          b.pointed.push(at)
          b.slot = at
        },
        edited: () => b.edited++,
        busy: (yes) => b.busy.push(yes)
      }
      b.go = captureReread(() => b.ends)
      return b
    }
    const tick = () => new Promise((r) => setImmediate(r))

    /* A read that says another capture: drawn, and the preset is changed. */
    let b = bench(5)
    let done = b.go()
    assert.deepEqual(b.busy, [true])
    b.reads[0].resolve({ capture: { slot: 29 }, named: [] })
    await done
    assert.deepEqual([b.shown, b.edited, b.busy, b.pointed], [[29], 1, [true, false], []])

    /* The same capture as before: drawn, nothing changed. */
    b = bench(5)
    done = b.go()
    b.reads[0].resolve({ capture: { slot: 5 } })
    await done
    assert.deepEqual([b.shown, b.edited], [[5], 0])

    /* A read with no capture (through the computer, a read that failed) and no word from the unit: nothing drawn, nothing changed. */
    b = bench(5)
    done = b.go()
    b.reads[0].resolve({ named: [], enums: [] })
    await done
    assert.deepEqual([b.shown, b.pointed, b.edited, b.slot, b.busy], [[], [], 0, 5, [true, false]])

    /* The same read, with the slot the unit said the block was pointed at: the button goes there and the preset is changed. */
    b = bench(5)
    done = b.go(29)
    b.reads[0].resolve({ named: [] })
    await done
    assert.deepEqual([b.shown, b.pointed, b.edited, b.slot], [[], [29], 1, 29])

    /* A read that throws, the same. And pointed at the slot it was on already: no change to save. */
    b = bench(5)
    done = b.go(29)
    b.reads[0].reject(new Error('no answer'))
    await done
    assert.deepEqual([b.pointed, b.edited, b.busy], [[29], 1, [true, false]])
    b = bench(29)
    done = b.go(29)
    b.reads[0].reject(new Error('no answer'))
    await done
    assert.deepEqual([b.pointed, b.edited], [[29], 0])

    /* A read that answers is the unit's word on the whole block, and wins over the slot handed in. */
    b = bench(5)
    done = b.go(29)
    b.reads[0].resolve({ capture: { slot: 30 } })
    await done
    assert.deepEqual([b.shown, b.pointed, b.slot], [[30], [], 30])

    /*
     * One that comes while a read is out is not dropped: the read out may
     * have left before the change, so the block is read once more, and what
     * the unit said the second time is what a failed second read falls back
     * on.
     */
    b = bench(5)
    done = b.go()
    await b.go(31)
    assert.equal(b.reads.length, 1, 'two reads of the block are out at once')
    b.reads[0].resolve({ capture: { slot: 5 } })
    await tick()
    assert.equal(b.reads.length, 2, 'a change told while the block was being read is dropped')
    assert.deepEqual(b.busy, [true], 'the picker is let go between the two reads')
    b.reads[1].resolve({})
    await done
    assert.deepEqual([b.shown, b.pointed, b.edited, b.slot, b.busy], [[5], [31], 1, 31, [true, false]])
    /* And three while one is out are one more read, not three. */
    b = bench(5)
    done = b.go()
    b.go()
    b.go()
    b.go()
    b.reads[0].resolve({ capture: { slot: 5 } })
    await tick()
    b.reads[1].resolve({ capture: { slot: 5 } })
    await done
    await tick()
    assert.equal(b.reads.length, 2)

    /* While a pick or a restore of Edit's own is under way it reads the block itself: nothing is asked, and the slot handed in is not kept for a later call. */
    b = bench(5)
    b.held = true
    await b.go(29)
    assert.deepEqual([b.reads.length, b.busy], [0, []])
    b.held = false
    done = b.go()
    b.reads[0].resolve({})
    await done
    assert.deepEqual([b.pointed, b.edited], [[], 0], 'a slot from a call that was not taken up is used by a later one')
    /*
     * But the call is remembered: the pick's own read may have left before
     * the change, so when the pick is over the block is read once more.
     * With no slot vouched for (which pick reached the unit last is not
     * known), once, and not at all where nothing was told meanwhile.
     */
    b = bench(5)
    assert.equal(b.go.after(), undefined)
    assert.equal(b.reads.length, 0, 'the block is read after a pick though nothing was told')
    b.held = true
    await b.go(29)
    await b.go.after()
    assert.equal(b.reads.length, 0, 'read while the pick still holds it')
    b.held = false
    done = b.go.after()
    assert.equal(b.reads.length, 1, 'a change told during a pick of Edit’s own is lost')
    b.reads[0].resolve({})
    await done
    assert.deepEqual([b.pointed, b.edited, b.busy], [[], 0, [true, false]])
    assert.equal(b.go.after(), undefined)
    assert.equal(b.reads.length, 1, 'read again with nothing new told')
    /* A read of its own since then covers it. */
    b = bench(5)
    b.held = true
    await b.go()
    b.held = false
    done = b.go()
    b.reads[0].resolve({ capture: { slot: 5 } })
    await done
    assert.equal(b.go.after(), undefined)
    assert.equal(b.reads.length, 1)

    /* What it goes by is asked for when it runs: a closure made before a drawing still reaches the newest ends. */
    b = bench(5)
    const old = b.go
    b.ends = { ...b.ends, now: () => 29 }
    done = old()
    b.reads[0].resolve({ capture: { slot: 29 } })
    await done
    assert.equal(b.edited, 0, 'the slot the button is on is the one from when the closure was made')

    /* The slot handed in is forgotten when the job ends. */
    b = bench(5)
    done = b.go(29)
    b.reads[0].resolve({ capture: { slot: 29 } })
    await done
    done = b.go()
    b.reads[1].resolve({})
    await done
    assert.deepEqual(b.pointed, [])

    /* It imports nothing, so this test is the whole of it. */
    assert.ok(!/\bimport\b|require\(/.test(code(read('mobile/src/lib/captureReread.js'))))
  })
  test('tone3000 quick: after a Get the pop-up has Save beside its title, the app’s own Save with its warning, as after any change made in the pop-up', () => {
    const stage = flat(read('mobile/src/screens/Stage.js'))
    assert.match(stage, /const keep = useSaveAfterGet\(came\)/, 'Save is not keyed to what a Get handed back')
    assert.match(stage, /note="Knobs and channel" beside=\{keep\.button\} head=\{keep\.notes\}/, 'Save is not beside the title of the pop-up with the knobs')
    const hook = flat(read('mobile/src/components/SaveAfterGet.js'))
    assert.match(hook, /useEffect\(\(\) => \{ if \(came\) noteEdited\(\) \}, \[came\]\)/, 'a Get does not mark the preset changed')
    assert.match(hook, /const pending = !!unsaved && unsaved\.number === preset\?\.number/, 'Save is offered for another preset, or not after a knob turned in the pop-up')
    assert.match(hook, /<SaveButton s=\{saveTo\} waiting \/>/)
    assert.match(hook, /<SaveNotes s=\{saveTo\} \/>/, 'the warning that it overwrites the preset is not the app’s own')
    assert.ok(read('mobile/src/components/SaveToSlot.js').includes('This will overwrite the current preset'))
    assert.match(flat(read('mobile/src/components/Sheet.js')), /\{beside \? <View style=\{\{ flexGrow: 1, alignItems: 'flex-end' \}\}>\{beside\}<\/View> : null\}/)
  })

}

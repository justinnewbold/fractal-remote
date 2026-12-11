/*
 * A tap on "Chain", on Play, opens the chain editor (lib/chainTap): where the
 * heading is a button, the ask Play leaves for Edit, what Edit does with it
 * (open, open with the slow read waiting, or nothing), and the wiring in
 * Play, the app and Edit.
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
  const v = await import('../mobile/src/lib/chain-view.js')

  test('chain tap: the heading is a button exactly where Edit offers its chain editor, only where Play has an Edit to open, and only while it is the plain word', () => {
    const computer = { opens: true, chain: 'ok', vp4: false, viaBle: false, caps: {}, elsewhere: false }
    assert.equal(t.chainTapHere(computer), true)
    /* No Edit to open (a VP4's Play, Edit shut over Bluetooth on an old copy): the plain word. */
    assert.equal(t.chainTapHere({ ...computer, opens: false }), false)
    assert.equal(t.chainTapHere({ ...computer, opens: null }), false)
    assert.equal(t.chainTapHere({ ...computer, opens: 'yes' }), false, 'anything but a plain yes opened it')
    /* While the heading is news ("Reading the chain…", "Chain — out of date") it is no button: nothing marks it as one there. */
    for (const chain of ['reading', 'failed', null, undefined, '', 'OK']) assert.equal(t.chainTapHere({ ...computer, chain }), false, `a button while the chain is ${chain}`)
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
            assert.equal(t.chainTapHere({ opens: true, chain: 'ok', ...asks }), w.chainEditorHere(asks), `the heading and Edit’s own row disagree for ${JSON.stringify(asks)}`)
            assert.equal(t.chainTapHere({ opens: false, chain: 'ok', ...asks }), false)
            assert.equal(t.chainTapHere({ opens: true, chain: 'reading', ...asks }), false)
          }
  })

  test('chain tap: Play asks with Edit’s own “another preset’s”, so the heading is never a button where Edit would open with no editor', () => {
    /* Edit counts a chain up from memory, before its read has landed, as another preset's (components/ChainWait `editing`); Play's own tiles do not. The heading asks as Edit does. */
    const wait = flat(read('mobile/src/components/ChainWait.js'))
    assert.match(wait, /elsewhere: chainElsewhere\(view\) \|\| \(editing && known\)/, 'ChainWait decides “another preset’s” another way now: Play’s heading has to follow Edit’s')
    assert.match(wait, /return \{ view, number, known, /, 'ChainWait no longer hands out whether the chain is up from memory')
    const stage = flat(read('mobile/src/screens/Stage.js'))
    assert.match(stage, /const chainNow = useChain\(\)/)
    assert.match(stage, /const chainTap = chainTapOnPlay\(\{ opens: !!onEditChain, chain, caps, elsewhere: chainNow\.elsewhere \|\| chainNow\.known \}\)/, 'the heading is a button by Play’s own notion of the chain, not Edit’s')
    const edit = flat(read('mobile/src/screens/Edit.js'))
    assert.match(edit, /const chainNow = useChain\(\{ editing: true \}\)/, 'Edit reads the chain’s state another way now')
    assert.match(edit, /const chainTools = chainEditorHere\(\{ vp4: vp4Bench\(\), viaBle, caps, elsewhere: chainNow\.elsewhere \}\)/, 'Edit offers its chain editor by another rule now: Play’s heading has to follow it')
    /* The two, worked out from the same states: whatever the chain's view and whether it is up from memory, the heading is a button only where Edit's own row is there. */
    for (const view of ['loading', 'failed', 'outline', 'updating', 'ready', 'ok'])
      for (const known of [false, true]) {
        const plays = v.chainElsewhere(view) || known
        const edits = v.chainElsewhere(view) || (true && known)
        const heading = t.chainTapHere({ opens: true, chain: 'ok', caps: {}, elsewhere: plays })
        const row = w.chainEditorHere({ caps: {}, elsewhere: edits })
        assert.equal(heading, row, `the heading and Edit’s row disagree with the chain ${view}${known ? ', up from memory' : ''}`)
        if (known) assert.equal(heading, false, 'a button over a chain drawn from memory')
      }
  })

  test('chain tap: hardly any of the tap is taken under the word, where the pedals are, and less over it than the least gap under the scenes', () => {
    const s = t.CHAIN_TAP_SLOP
    assert.deepEqual(Object.keys(s).sort(), ['bottom', 'left', 'right', 'top'])
    for (const k of Object.keys(s)) assert.ok(Number.isInteger(s[k]) && s[k] >= 0, `${k} is no whole number of points`)
    /* The pedals start eight points under the heading (theme space.sm): a thumb just over a pedal is never a trip to Edit. */
    assert.ok(s.bottom <= 4, 'the heading takes taps down towards the pedals')
    /* The scenes are twelve points over the chain at the least (theme space.md, Play squeezed): clear air is left under them. */
    const theme = read('mobile/src/lib/theme.js')
    assert.match(theme, /export const space = \{ xs: 4, sm: 8, md: 12, lg: 16, /, 'the gaps changed: read the slop against them again')
    assert.ok(s.top <= 8, 'the heading takes taps up to the scenes over it')
    assert.ok(s.top >= 6 && s.left >= 8 && s.right >= 8, 'the word is as small a target as its own letters')
  })

  test('chain tap: the ask is taken once, by Edit, and is too old after three seconds', () => {
    /* Nothing asked: nothing to take. */
    t.takeChainAsk(0)
    assert.equal(t.takeChainAsk(1000), false)
    /* Asked, and taken once. */
    t.askChainEditor(5000)
    assert.equal(t.takeChainAsk(5400), true)
    assert.equal(t.takeChainAsk(5401), false, 'the same ask opened the editor twice')
    /* Three seconds, to the millisecond, and not one more: an ask Edit never took cannot open an editor on a later visit. */
    assert.equal(t.CHAIN_ASK_FOR_MS, 3000)
    t.askChainEditor(20000)
    assert.equal(t.takeChainAsk(23000), true)
    t.askChainEditor(20000)
    assert.equal(t.takeChainAsk(23001), false, 'a tap long ago opened the editor by itself')
    /* An old ask is gone once looked at: it is not there for a later, luckier clock. */
    assert.equal(t.takeChainAsk(20001), false)
    /* A clock that went backwards is no fresh ask. */
    t.askChainEditor(50000)
    assert.equal(t.takeChainAsk(40000), false)
    /* A newer tap replaces an older one: one editor, counted from the last tap. */
    t.askChainEditor(70000)
    t.askChainEditor(72500)
    assert.equal(t.takeChainAsk(75000), true)
    assert.equal(t.takeChainAsk(75001), false)
    /* Nothing else in the file hands the ask out. */
    assert.deepEqual(Object.keys(t).sort(), ['CHAIN_ASK_FOR_MS', 'CHAIN_ASK_SAID', 'CHAIN_TAP_SLOP', 'askChainEditor', 'chainAskDoes', 'chainAsks', 'chainHoldOver', 'chainTapHere', 'onChainAsk', 'takeChainAsk'])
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

  test('chain tap: what Edit does with the ask: open it, open it with a slow read waiting, or nothing where the editor is up or names are being typed', () => {
    assert.equal(t.chainAskDoes(), 'open')
    assert.equal(t.chainAskDoes({ slow: false }), 'open')
    /* The whole preset down a Bluetooth adapter: opened, and not one byte asked until Read the chain is tapped. */
    assert.equal(t.chainAskDoes({ slow: true }), 'held')
    /* Already open (reading, read, or its read waiting): a second tap on Play changes nothing, and never starts a read that was waiting. */
    assert.equal(t.chainAskDoes({ open: true }), 'leave')
    assert.equal(t.chainAskDoes({ open: true, slow: true }), 'leave')
    /* Rename open (whatever is typed there is written only by its own button, and Edit cannot see whether anything is): left as it is. */
    assert.equal(t.chainAskDoes({ renaming: true }), 'leave')
    assert.equal(t.chainAskDoes({ renaming: true, slow: true }), 'leave')
    /* And the log has a line for each, so a tap that changed nothing is never a tap with nothing after it. */
    assert.deepEqual(Object.keys(t.CHAIN_ASK_SAID).sort(), ['held', 'leave', 'open'])
    for (const does of ['open', 'held', 'leave']) assert.ok(typeof t.CHAIN_ASK_SAID[does] === 'string' && t.CHAIN_ASK_SAID[does].length > 10)
    assert.match(t.CHAIN_ASK_SAID.held, /waiting for Read the chain/)
    assert.match(t.CHAIN_ASK_SAID.leave, /left as it is/)
    assert.ok(Object.isFrozen(t.CHAIN_ASK_SAID))
    /* Only a plain yes is a yes. */
    assert.equal(t.chainAskDoes({ slow: 1 }), 'open')
    assert.equal(t.chainAskDoes({ open: 'yes', renaming: 1 }), 'open')
    /* What the held editor says, and the button that starts its read. */
    const line = w.placedHeldLine('Axe-Fx III')
    assert.equal(line, 'Over Bluetooth the Axe-Fx III’s chain is read first, which takes about half a minute to a minute. Scene and pedal taps may not get through while it reads.')
    assert.match(w.placedHeldLine(), /^Over Bluetooth the unit’s chain is read first/)
    assert.equal(w.PLACED_HELD_GO, 'Read the chain')
    assert.equal(w.PLACED_HELD_SUB, 'About half a minute to a minute')
  })

  test('chain tap: a held read stops waiting once the cable or a computer is in, and never because the capabilities went missing for a moment', () => {
    const adapter = { via: 'bluetooth', slotModel: 'grid', chainEditor: true }
    /* Still down the adapter: it waits. */
    assert.equal(t.chainHoldOver({ onCable: false, caps: adapter }), false)
    /* The unit's USB cable plugged into the phone (the same wire, so the capabilities still say Bluetooth): the read is a moment, and "Over Bluetooth… half a minute" would be untrue. */
    assert.equal(t.chainHoldOver({ onCable: true, caps: adapter }), true)
    /* Through a computer now. */
    assert.equal(t.chainHoldOver({ onCable: false, caps: { slotModel: 'grid' } }), true)
    assert.equal(t.chainHoldOver({ onCable: false, caps: { via: 'computer' } }), true)
    /* No capabilities for a moment (the adapter reconnecting): the hold STAYS, or the half-minute read would start by itself. */
    assert.equal(t.chainHoldOver({ onCable: false, caps: null }), false)
    assert.equal(t.chainHoldOver({ onCable: false }), false)
    assert.equal(t.chainHoldOver(), false)
    assert.equal(t.chainHoldOver({ onCable: null, caps: undefined }), false)
    assert.equal(t.chainHoldOver({ onCable: 'yes', caps: adapter }), false, 'anything but a plain yes let the hold go')
    /* Edit lets go by that rule, and by nothing looser (never "the read is not known to be slow"). */
    const edit = flat(read('mobile/src/screens/Edit.js'))
    assert.match(edit, /useEffect\(\(\) => \{ if \(chainHeld && chainHoldOver\(\{ onCable, caps \}\)\) setChainHeld\(false\) \}, \[chainHeld, onCable, caps\]\)/, 'a held read goes on waiting on a USB cable, or is let go some other way')
    assert.doesNotMatch(edit, /!chainSlow\) setChainHeld\(false\)|chainHeld && !chainSlow/, 'the hold is let go whenever the read is not known to be slow: with no capabilities for a moment the read would start by itself')
  })

  test('chain tap: Edit opens its chain editor from the ask on a phone, beside Play, and when the editor is offered a moment later; held on a slow wire; never twice, never late', () => {
    /* Edit's own effect, run as it is written (screens/Edit): its body, with every word it uses handed in. */
    const edit = flat(read('mobile/src/screens/Edit.js'))
    const body = edit.match(/const chainAsked = useSyncExternalStore\(onChainAsk, chainAsks, chainAsks\) useEffect\(\(\) => \{ (.*?) \}, \[chainAsked, chainTools\]\)/)
    assert.ok(body, 'Edit no longer takes Play’s ask in an effect of its own, on the ask and on the editor being offered')
    assert.equal(
      body[1],
      "if (!chainTools || !takeChainAsk()) return const does = chainAskDoes({ open: toolShown && tool === 'chain', renaming: toolShown && tool === 'rename', slow: chainSlow }) logDebug('chain', 'Play’s Chain heading', CHAIN_ASK_SAID[does]) if (does === 'leave') return openTool('chain') if (does === 'held') setChainHeld(true)"
    )
    /* The flattened text has no line ends: the statements are put back on lines of their own to be run. */
    const lines = body[1]
      .replace(') return const does', ') return\nconst does')
      .replace('}) logDebug(', '})\nlogDebug(')
      .replace("[does]) if (does === 'leave') return openTool('chain') if", "[does])\nif (does === 'leave') return\nopenTool('chain')\nif")
    let now = 0
    let did = []
    let logged = []
    // eslint-disable-next-line no-new-func
    const effect = new Function('chainTools', 'takeChainAsk', 'chainAskDoes', 'toolShown', 'tool', 'chainSlow', 'logDebug', 'CHAIN_ASK_SAID', 'openTool', 'setChainHeld', lines)
    const runEffect = ({ chainTools = true, toolShown = false, tool = null, chainSlow = false } = {}) =>
      effect(
        chainTools,
        () => t.takeChainAsk(now),
        t.chainAskDoes,
        toolShown,
        tool,
        chainSlow,
        (tag, what, detail) => logged.push(`${tag}: ${what}: ${detail}`),
        t.CHAIN_ASK_SAID,
        /* Edit's own openTool lets go of the hold before it opens anything (held below). */
        (which) => did.push(`held off`, `open ${which}`),
        (held) => did.push(held ? 'held on' : 'held off')
      )
    const fresh = () => {
      did = []
      logged = []
      t.takeChainAsk(0)
    }

    /* A phone, through a computer: the tap, then Edit drawn afresh. */
    fresh()
    now = 1000
    t.askChainEditor(now)
    now = 1100
    runEffect()
    assert.deepEqual(did, ['held off', 'open chain'])
    assert.deepEqual(logged, ['chain: Play’s Chain heading: Edit chain opened'])
    /* Drawn again (a redraw, Done and Edit once more): no second opening. */
    now = 1200
    runEffect()
    assert.deepEqual(did, ['held off', 'open chain'])

    /* Down a Bluetooth adapter: opened, and held AFTER the opening let go of any older hold, so the read waits. */
    fresh()
    now = 2000
    t.askChainEditor(now)
    runEffect({ chainSlow: true })
    assert.deepEqual(did, ['held off', 'open chain', 'held on'], 'the slow read is not left waiting for a tap of its own')
    assert.deepEqual(logged, ['chain: Play’s Chain heading: Edit chain opened, its read waiting for Read the chain'])

    /* Beside Play: Edit is open already and hears of the ask. */
    fresh()
    let redraws = 0
    const stop = t.onChainAsk(() => {
      redraws += 1
    })
    now = 5000
    t.askChainEditor(now)
    assert.equal(redraws, 1, 'an Edit already open is never told')
    runEffect()
    assert.deepEqual(did, ['held off', 'open chain'])
    stop()

    /* The editor already open beside Play (its read waiting, going or done): the tap changes nothing, and the ask does not linger. */
    fresh()
    now = 6000
    t.askChainEditor(now)
    runEffect({ toolShown: true, tool: 'chain', chainSlow: true })
    assert.deepEqual(did, [], 'a second tap on Play started the read that was waiting')
    assert.deepEqual(logged, ['chain: Play’s Chain heading: left as it is: Edit chain or Rename is open already'], 'a tap that changed nothing left no line in the log')
    assert.equal(t.takeChainAsk(now + 1), false, 'the ask was left for a later visit')

    /* Rename open beside Play: left alone, and the ask gone. */
    fresh()
    now = 7000
    t.askChainEditor(now)
    runEffect({ toolShown: true, tool: 'rename' })
    assert.deepEqual(did, [])
    assert.equal(t.takeChainAsk(now + 1), false)
    /* A tool that is chosen and not shown (this preset no longer offers it) is in nobody's way. */
    fresh()
    now = 7500
    t.askChainEditor(now)
    runEffect({ toolShown: false, tool: 'rename' })
    assert.deepEqual(did, ['held off', 'open chain'])

    /* The editor not offered yet: the ask is left, and taken the moment it is. */
    fresh()
    now = 10000
    t.askChainEditor(now)
    now = 10050
    runEffect({ chainTools: false })
    assert.deepEqual(did, [])
    now = 12000
    runEffect()
    assert.deepEqual(did, ['held off', 'open chain'], 'an Edit that could not open the editor at once threw the ask away')

    /* Not offered until too late: nothing opens by itself. */
    fresh()
    now = 30000
    t.askChainEditor(now)
    runEffect({ chainTools: false })
    now = 33001
    runEffect()
    assert.deepEqual(did, [])
    /* And Edit opened by its own button, with no tap on the heading, opens no editor, and writes nothing down. */
    now = 50000
    runEffect()
    assert.deepEqual(did, [])
    assert.deepEqual(logged, [])
  })

  test('chain tap: the held editor asks the unit nothing until Read the chain is tapped, and any opening from inside Edit reads at once', () => {
    const edit = flat(read('mobile/src/screens/Edit.js'))
    assert.match(edit, /const \[chainHeld, setChainHeld\] = useState\(false\)/)
    /* The read that asks for the chain with its places (the whole preset, over an adapter) stands back while held: before anything is counted, wanted or read. */
    assert.match(edit, /useEffect\(\(\) => \{ if \(chainHeld\) return undefined if \(!chainOnWire\) return undefined placedAsks\.current \+= 1 setPlacedRead\(false\) wantPlacedChain\(true\) readPlaced\(\)/, 'the slow read starts with the hold on')
    assert.match(edit, /refreshBlocks\(\{ quiet: true \}\)\.catch\(\(\) => \{\}\) \} \}, \[chainOnWire, chainHeld, readPlaced\]\)/, 'letting go of the hold does not start the read')
    /* Nothing else starts it: the only other caller of the read is Try again, which is not drawn while held. */
    assert.equal(edit.match(/readPlaced\(\)/g).length, 1)
    assert.equal(edit.match(/wantPlacedChain\(true\)/g).length, 1)
    /* So the editor itself is never drawn from a chain with no places: it waits for a read of this visit, and none has been made. */
    assert.match(edit, /const chainPlaced = !chainOnWire \|\| \(placedRead && placedReady\(chainForEditor\)\)/)
    /* In the editor's place: the words, then the button that lets the read go. Before the failure and the reading lines, which have nothing to say yet. */
    assert.match(
      edit,
      /\{toolShown && tool === 'chain' && !chainPlaced \? \( <View style=\{\{ gap: space\.md \}\}> <View [^>]*> <Label>The chain<\/Label> <Press label="Close" height=\{40\} onPress=\{\(\) => setTool\(null\)\} \/> <\/View> \{chainHeld \? \( <> (?:\{ \} )?<Note>\{placedHeldLine\(deviceName\)\}<\/Note> <Press label=\{PLACED_HELD_GO\} sub=\{PLACED_HELD_SUB\} tone="signal" on onPress=\{\(\) => setChainHeld\(false\)\} \/> <\/> \) : placedFailed \? \(/,
      'the held editor has no words, no button, or draws the reading line with nothing being read'
    )
    /* The hold is put on in one place (the ask, where the read is slow) and let go in two: its own button, and every opening from inside Edit. */
    assert.equal(edit.match(/setChainHeld\(true\)/g).length, 1)
    assert.equal(edit.match(/setChainHeld\(false\)/g).length, 3, 'the hold is let go somewhere new: its own button, every opening from inside Edit, and the cable or a computer coming in are the three')
    /* And nothing opens the chain editor round openTool, which is what lets go of a hold left on by a visit that was closed. */
    assert.doesNotMatch(edit, /setTool\('chain'\)/, 'the chain editor is opened without openTool: a hold left on would keep its read waiting')
    assert.equal(edit.match(/setTool\(which\)/g).length, 1)
    assert.match(edit, /const openTool = \(which, start = null\) => \{ setMoreOpen\(false\) setFinding\(false\) setModStart\(start\) setChainHeld\(false\) setTool\(which\) page\.current\?\.scrollTo\(\{ y: 0, animated: true \}\) \}/, 'More’s Edit chain and the + tile no longer read at once, or the hold outlives the visit it was for')
    /* Slow is the one word the rest of the app uses for it: a gen-3 unit's whole preset down a Bluetooth adapter, never a cable, an AM4 or a computer. */
    assert.match(edit, /const chainSlow = gridReadTakesLong\(caps, onCable\)/)
    assert.equal(edit.match(/const chainSlow = /g).length, 1)
    const sw = flat(read('mobile/src/lib/bleSwitch.js'))
    assert.match(sw, /export const gridReadTakesLong = \(caps, onCable\) => overBluetooth\(caps\) && onCable !== true && caps\?\.slotModel === 'grid'/)
    /* Everything the effect names exists before it runs: no word used above its own line. */
    const at = (what) => {
      const i = edit.indexOf(what)
      assert.ok(i > 0, `Edit has no ${what}`)
      return i
    }
    const effect = at('const chainAsked = useSyncExternalStore(')
    for (const made of ['const chainTools = ', 'const openTool = ', 'const toolShown = ', 'const chainSlow = ', 'const [chainHeld, setChainHeld]', 'const [tool, setTool]']) assert.ok(at(made) < effect, `${made} is made after the effect that uses it`)
    assert.ok(effect < at('const chainOnWire = '), 'the hold is decided after the read it holds')
  })

  test('chain tap: Play’s heading is the button, the app leaves the ask and opens Edit, and Edit asks its own rule with the same four', () => {
    const stage = flat(read('mobile/src/screens/Stage.js'))
    /* The heading itself is what it was, inside the button. */
    assert.match(stage, /<ChainHead onPress=\{chainTap \? onEditChain : null\} says=\{chainHeading\(chain\)\}> <Label icon=\{chainIcon\}>\{chainHeading\(chain\)\}<\/Label> <\/ChainHead>/, 'the CHAIN heading is not the button, or is a button everywhere')
    assert.match(stage, /onEditChain = null,/)
    /* With nothing to open it is the bare heading: no button, no chevron, no View around it. */
    assert.match(stage, /function ChainHead\(\{ onPress, says, children \}\) \{ if \(!onPress\) return children return \( <Pressable /)
    const head = stage.slice(stage.indexOf('function ChainHead('), stage.indexOf('function Label('))
    assert.match(head, /hitSlop=\{CHAIN_TAP_SLOP\}/, 'the button takes taps by a slop of its own')
    /* The word and its chevron side by side, centred: stacked, the heading would be taller as a button than as a word, and Play's pedals would jump each time it became one. */
    assert.match(head, /style=\{\(\{ pressed \}\) => \(\{ flexDirection: 'row', alignItems: 'center', /, 'the chevron is not beside the word')
    /* Read out as the heading's own word, with what a tap opens as its hint: the word is not swapped for the button's name. */
    assert.match(head, /accessibilityRole="button" accessibilityLabel=\{says\} accessibilityHint=\{`Opens \$\{MORE_ROWS\.chain\.label\}`\}/, 'VoiceOver is not told the heading, or not told what it opens')
    assert.match(head, /onPress=\{\(\) => fire\(`press \$\{MORE_ROWS\.chain\.label\}, from Play’s Chain heading`, onPress\)\}/, 'the tap is not in the log')
    /* The chevron is the button's own mark: always with it, never without it. */
    assert.match(head, /\{children\} <Image source=\{chevronIcon\} accessible=\{false\} resizeMode="contain" style=\{\{ width: 9, height: 9, tintColor: color\.silkFaint \}\} \/> <\/Pressable>/, 'a button with no mark, or a mark that comes and goes')
    assert.equal(head.match(/chevronIcon/g).length, 1)
    /* The words beside it give way before they push the row off the screen. */
    assert.match(stage, /<Text numberOfLines=\{1\} style=\{\{ flexShrink: 1, color: color\.silkDim, fontSize: font\.micro, letterSpacing: 1\.5, textTransform: 'uppercase' \}\}> \{knobsHere \? HOLD_FOR_KNOBS : popKnobs \? HOLD_FOR_QUICK_EDIT : HOLD_FOR_CHANNELS\} <\/Text>/)
    /* Play sends nothing and asks nothing itself: the ask is the app's. */
    assert.doesNotMatch(stage, /askChainEditor|takeChainAsk/)

    /* The device's side of the rule: Edit's own VP4 (the demo's too) and Edit's own word for the connection. */
    const here = flat(read('mobile/src/lib/chainTapHere.js'))
    assert.match(
      here,
      /export const chainTapOnPlay = \(\{ opens = false, chain = null, caps = null, elsewhere = false \} = \{\}\) => chainTapHere\(\{ opens, chain, vp4: vp4Here\(\) \|\| \(isDemo\(\) && demoUnit\(\) === 'vp4'\), viaBle: overBluetooth\(caps\), caps, elsewhere \}\)/
    )
    const edit = flat(read('mobile/src/screens/Edit.js'))
    assert.match(edit, /const vp4Bench = \(\) => vp4Here\(\) \|\| \(isDemo\(\) && demoUnit\(\) === 'vp4'\)/, 'Edit knows a VP4 another way now: Play’s heading has to follow it')
    assert.match(edit, /const viaBle = overBluetooth\(caps\)/, 'Edit knows its connection another way now: Play’s heading has to follow it')
    /* Edit opens the editor the way its own More row does. */
    assert.match(edit, /\{chainTools \? <Press label=\{MORE_ROWS\.chain\.label\} sub=\{MORE_ROWS\.chain\.sub\} onPress=\{\(\) => openTool\('chain'\)\} \/> : null\}/)
    assert.match(edit, /import \{ CHAIN_ASK_SAID, chainAskDoes, chainAsks, chainHoldOver, onChainAsk, takeChainAsk \} from '\.\.\/lib\/chainTap'/)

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

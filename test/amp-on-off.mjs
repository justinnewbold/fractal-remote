/*
 * The amp's own on and off in the hold pop-up and the knobs panel, where its
 * pedal on Play is its boost (mobile/src/lib/ampOnOff.js,
 * mobile/src/components/AmpOnOff.js).
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const flat = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\s*\}/g, '{}').replace(/\s+/g, ' ')

export async function run(test) {
  const a = await import('../mobile/src/lib/ampOnOff.js')
  const amp = (over = {}) => ({ slug: 'amp', effectId: 0x3a, name: 'Amp 1', bypassed: false, ...over })

  test('amp on and off: offered only on an AM4 amp (its pedal is the boost), only once its on and off is known, only where the account has it', () => {
    assert.equal(a.ampOnOffFor({ open: true, slug: 'am4', block: amp() }), true)
    assert.equal(a.ampOnOffFor({ open: true, slug: 'am4', block: amp({ bypassed: true }) }), true)
    /* A second amp, whose pedal switches nothing: it gets the button too, being its only on and off from Play. */
    assert.equal(a.ampOnOffFor({ open: true, slug: 'am4', block: amp({ effectId: 0x3b }) }), true)
    /* Every other unit's amp, and every other AM4 block: the tap already is its on and off. */
    for (const slug of ['fm3', 'fm9', 'axefx3', 'vp4', 'device', '']) assert.equal(a.ampOnOffFor({ open: true, slug, block: amp() }), false, slug)
    assert.equal(a.ampOnOffFor({ open: true, slug: 'am4', block: { slug: 'delay', effectId: 0x46, bypassed: false } }), false)
    assert.equal(a.ampOnOffFor({ open: true, slug: 'am4', block: { slug: 'nam', effectId: 0xd1, bypassed: false } }), false)
    /* Not said by the chain yet: no guess. */
    assert.equal(a.ampOnOffFor({ open: true, slug: 'am4', block: amp({ bypassed: undefined }) }), false)
    assert.equal(a.ampOnOffFor({ open: true, slug: 'am4', block: null }), false)
    /* The account's switch. */
    assert.equal(a.ampOnOffFor({ open: false, slug: 'am4', block: amp() }), false)
    assert.equal(a.ampOnOffFor({ slug: 'am4', block: amp() }), false)
    assert.equal(a.ampOnOffFor(), false)
  })

  test('amp on and off: the words say what the amp is now, and what a tap does', () => {
    assert.deepEqual(a.ampOnOffWords(amp()), { label: 'Amp on', a11y: 'Amp 1 is on in this scene. Turn it off' })
    assert.deepEqual(a.ampOnOffWords(amp({ bypassed: true })), { label: 'Amp off', a11y: 'Amp 1 is off in this scene. Turn it on' })
    assert.equal(a.ampOnOffWords(amp({ name: '' })).a11y, 'The amp is on in this scene. Turn it off')
    /* An AM4's amp through a computer comes as "amp": said with its capital, as the title is. */
    assert.equal(a.ampOnOffWords(amp({ name: 'amp' })).a11y, 'Amp is on in this scene. Turn it off')
    /* The same word the boost pedal's tile says while the amp is off. */
    const boost = read('mobile/src/lib/am4-boost.js')
    assert.match(boost, /export const AMP_OFF = 'Amp off'/)
    assert.equal(a.AMP_IS_OFF, 'Amp off')
  })

  test('amp on and off: the button sends the block itself, Edit’s own On/Off, never the boost; his account until the switch', () => {
    const comp = flat(read('mobile/src/components/AmpOnOff.js'))
    assert.match(comp, /onPress=\{\(\) => \{ onTouch\?\.\(\) writeBlockBypass\(idOf\(block\), on\) \}\}/, 'a tap does not turn the block itself on or off')
    assert.doesNotMatch(comp, /writeBypass\(|tapBoost|setParam|setEnum/, 'the button reaches the unit some other way than the block’s own on and off')
    assert.match(comp, /const on = block\?\.bypassed === false/)
    assert.match(comp, /on=\{on\}/, 'the button is not lit while the amp is on')
    assert.match(comp, /return ampOnOffFor\(\{ open: AMP_ON_OFF_FOR_EVERYONE \|\| his, slug: pedalUnit\(slug, lastUnit\), block \}\)/)
    assert.match(read('mobile/src/lib/features.js'), /export const AMP_ON_OFF_FOR_EVERYONE = false\n/)
  })

  test('amp on and off: over the channels in both hold pop-ups, and over the knobs on the big screen’s panel', () => {
    const stage = flat(read('mobile/src/screens/Stage.js'))
    assert.match(stage, /const ampOnOff = useAmpOnOff\(block\)/)
    /* The pop-up with the knobs: in its foot, over the channels, telling the pop-up it is in use as a channel tapped there does. */
    assert.match(stage, /foot=\{ <View style=\{\{ gap: space\.sm \}\}> (?:\{\} )?\{ampOnOff \? <AmpOnOff block=\{block\} height=\{AMP_ON_OFF_TALL\} onTouch=\{touchOver\} \/> : null\} <View style=\{\{ flexDirection: 'row', gap: space\.sm \}\} accessibilityRole="radiogroup">/)
    /* The pop-up with the channels alone: over its channels. */
    assert.match(stage, /\{libraryDoor\} \{ampOnOff \? <AmpOnOff block=\{block\} height=\{AMP_ON_OFF_TALL\} \/> : null\} <View style=\{\{ flexDirection: 'row', gap: space\.sm \}\} accessibilityRole="radiogroup"> \{\(channels \|\| \[\]\)\.map\(\(ch\) => \( <Press key=\{ch\} grow label=\{ch\} height=\{TAP \+ 28\}/)
    const doors = flat(read('mobile/src/components/PanelDoors.js'))
    assert.match(doors, /const ampOnOff = useAmpOnOff\(block\)/)
    assert.match(doors, /over: ampOnOff \|\| ampSwap \|\| library\.offered \? \( <> \{ampOnOff \? <AmpOnOff block=\{block\} height=\{44\} \/> : null\}/)
    /* The swap's "open on its captures" is let go of once it cannot apply, in the pop-up and the panel (an independent read). */
    assert.match(stage, /useEffect\(\(\) => \{ if \(openOn\.current !== null && \(here !== openOn\.current \|\| \(block && library\.id === null\)\)\) openOn\.current = null \}, \[here, block, library\.id\]\)/)
    assert.ok(stage.indexOf('openOn.current = null }, [here, block, library.id])') > stage.indexOf('setBrowsing(straight)'), 'the swap’s flag is let go of before the block is opened on its captures')
    assert.match(doors, /useEffect\(\(\) => \{ if \(straight !== null && block && \(idOf\(block\) !== straight \|\| library\.id === null\)\) straight = null \}, \[block, library\.id\]\)/)
    assert.ok(doors.indexOf('straight = null }, [block, library.id])') > doors.indexOf('setBrowsing(open)'))
  })

  test('amp on and off: the pop-up’s title takes its capital where it came in small letters, by the panel’s own rule', async () => {
    const stage = read('mobile/src/screens/Stage.js')
    assert.match(stage, /import \{ titled \} from '\.\.\/lib\/blockTitle'/)
    assert.match(stage, /\n {2}const name = titled\(block\?\.name \|\| block\?\.slug \|\| ''\)\n/)
    assert.match(read('mobile/src/components/SwapBlock.js'), /\n {2}const name = titled\(block\?\.name \|\| block\?\.slug \|\| ''\)\n/)
    const { titled } = await import('../mobile/src/lib/blockTitle.js')
    assert.equal(titled('amp'), 'Amp')
    assert.equal(titled('chorus'), 'Chorus')
    assert.equal(titled('Amp 1'), 'Amp 1')
  })
}

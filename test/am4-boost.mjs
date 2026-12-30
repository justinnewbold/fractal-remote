/**
 * ON AN AM4, THE AMP'S PEDAL IS ITS BOOST (1.87.49).
 *
 * "On the AM4 the amp on off button should do an amp boost instead of turning
 * the amp completely off. It should say Boost on, Boost off when they tap it."
 * (Justin, 22 October 2026.)
 *
 * The rule (shared/am4-boost.mjs), the browser's stage and its store, the
 * demo at both ends, and the places that must still switch the amp itself.
 * The phone's store is run on its bench in test/mobile.mjs, and Bluetooth's
 * frame and route in test/bluetooth.mjs.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const ds = await import('../src/lib/deviceState.js')

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')
const flat = (rel) => read(rel).replace(/\s+/g, ' ')

/* What a real AM4's computer answers for its amp (ForgeFX am4.ts blockParams), with every entry the switch must never be taken for. */
const ampParams = (boost, extra = {}) => ({
  block: 'amp',
  slug: 'amp',
  page: -1,
  named: [
    { id: 8, name: 'Out Boost Level', value: 4, min: 0, max: 4 },
    { id: 10, name: 'Gain', value: 6, min: 0, max: 10 }
  ],
  enums: [
    { id: 0xffff, name: 'Bypass', value: 1, options: [{ value: 0, label: 'Engaged' }, { value: 1, label: 'Bypassed' }] },
    { id: 42, name: 'Input Boost', value: 1, options: [{ value: 0, label: 'OFF' }, { value: 1, label: 'ON' }] },
    { id: 0x3a0096, name: 'Out Boost', value: 1, options: [{ value: 0, label: 'OFF' }, { value: 1, label: 'ON' }] },
    { id: 0x3e0096, name: 'Mid/Gain Boost', value: 1, options: [{ value: 0, label: 'OFF' }, { value: 1, label: 'ON' }] },
    ...(boost === undefined ? [] : [{ id: 150, name: 'Out Boost', value: boost, options: [{ value: 0, label: 'OFF' }, { value: 1, label: 'ON' }] }])
  ],
  type: { value: 3, name: 'Brit 800' },
  ...extra
})

export function run(test) {
  test('the boost is the amp’s Out Boost, 150, found by its number and name, and only exactly 0 or 1', async () => {
    const b = await import('../shared/am4-boost.mjs')
    assert.deepEqual({ ...b.AMP_BOOST }, { eid: 58, paramId: 150 }, 'not the codec’s amp.out_boost (0x3a / 0x96)')
    assert.equal(b.boostOf(ampParams(1)), true)
    assert.equal(b.boostOf(ampParams(0)), false)
    /* Never the made-up Bypass, an input boost, the level, the cab's numbers or a mid boost, whatever they say. */
    assert.equal(b.boostOf(ampParams(undefined)), null, 'something else was taken for the boost')
    for (const odd of [2, 65534, 0.5, '1', 'ON', null, undefined, -1]) assert.equal(b.boostOf(ampParams(odd)), null, `${JSON.stringify(odd)} was believed`)
    /* Only where its options say OFF and ON, when it lists any; and only off the amp. */
    const swapped = ampParams(1)
    swapped.enums.at(-1).options = [{ value: 0, label: 'ON' }, { value: 1, label: 'OFF' }]
    assert.equal(b.boostOf(swapped), null)
    const bare = ampParams(1)
    delete bare.enums.at(-1).options
    assert.equal(b.boostOf(bare), true)
    assert.equal(b.boostOf(ampParams(1, { slug: 'drive' })), null, 'another block’s answer was read for the amp’s boost')
    for (const nothing of [null, undefined, {}, { enums: 'no' }, []]) assert.equal(b.boostOf(nothing), null)
    /* The write: the computer's discrete path, the value whole, nothing else; never a toggle. */
    assert.deepEqual(b.boostRequest(true), { method: 'PUT', path: '/preset/blocks/58/params/150', body: { value: 1, continuous: false }, eid: 58, paramId: 150 })
    assert.deepEqual(b.boostRequest(false).body, { value: 0, continuous: false })
    assert.throws(() => b.boostRequest(), /never toggled/)
    assert.throws(() => b.boostRequest(1), /never toggled/)
    assert.equal(b.boostReadPath(), '/preset/blocks/58/params')
    /* Both routes are ones every computer app lets a phone use. */
    const { hostAllows } = await import('../shared/relay-rules.mjs')
    assert.ok(hostAllows('GET', b.boostReadPath()))
    assert.ok(hostAllows('PUT', b.boostRequest(true).path))
  })

  test('only an AM4’s amp, at its own code, is a boost pedal; every other block and unit is an on and off', async () => {
    const b = await import('../shared/am4-boost.mjs')
    const amp = { slug: 'amp', effectId: 58, channel: 'A', bypassed: false }
    assert.equal(b.ampPedal('am4', amp), 'boost')
    assert.equal(b.ampPedal('AM4', amp), 'boost')
    /* A second amp, whose addressing nobody has seen: never a boost, never a bypass from Play. */
    assert.equal(b.ampPedal('am4', { ...amp, effectId: 59 }), 'other')
    for (const slug of ['fm3', 'fm9', 'axefxiii', 'vp4', 'device', '', null, undefined]) assert.equal(b.ampPedal(slug, amp), null, `${slug}’s amp is a boost`)
    for (const block of [{ slug: 'drive', effectId: 118 }, { slug: 'reverb', effectId: 66 }, { slug: 'cab', effectId: 62 }, null]) assert.equal(b.ampPedal('am4', block), null)
    /*
     * The unit the pedals are judged by while the computer says no unit is
     * there: the last real one, whose chain is still up. A detect of "no
     * device" turned the amp's pedal back into an on and off for those
     * seconds, and its tap a bypass that reached the AM4 once it answered.
     */
    assert.equal(b.pedalUnit('device', 'am4'), 'am4')
    assert.equal(b.pedalUnit('', 'am4'), 'am4')
    assert.equal(b.pedalUnit(undefined, 'am4'), 'am4')
    assert.equal(b.pedalUnit('fm3', 'am4'), 'fm3', 'another real unit is judged by the last one')
    assert.equal(b.pedalUnit('device', null), 'device')
    assert.equal(b.pedalUnit('device', 'device'), 'device')
    assert.equal(b.ampPedal(b.pedalUnit('device', 'am4'), amp), 'boost')
    assert.equal(b.unitMissing('device', 'am4'), true)
    assert.equal(b.unitMissing('am4', 'am4'), false)
    assert.equal(b.unitMissing('device', null), false)
    /* And one pedal state for both ends' tiles: the boost, 'other', or nothing for any other pedal. */
    const at = b.boostAt(1, 2, 12)
    assert.equal(b.pedalBoost('am4', amp, b.keptBoost(at, 'A', true), at), 'on')
    assert.equal(b.pedalBoost('am4', { ...amp, effectId: 59 }, null, at), 'other')
    assert.equal(b.pedalBoost('fm3', amp, b.keptBoost(at, 'A', true), at), null)
    assert.equal(b.pedalBoost('am4', { slug: 'drive', effectId: 118 }, null, at), null)
  })

  test('the pedal says Boost on, Boost off, Amp off, or nothing, only for the load of the preset and the channel it was read for', async () => {
    const b = await import('../shared/am4-boost.mjs')
    const amp = { slug: 'amp', effectId: 58, channel: 'B', bypassed: false }
    const at = b.boostAt(3, 7, 12)
    const kept = b.keptBoost(at, 'B', true)
    assert.deepEqual(kept, { at: '3:7:12', channel: 'B', on: true })
    assert.equal(b.boostState(kept, at, amp), 'on')
    assert.equal(b.boostState(b.keptBoost(at, 'B', false), at, amp), 'off')
    assert.equal(b.boostState(kept, b.boostAt(3, 7, 13), amp), 'unknown', 'one preset’s boost was shown on another')
    assert.equal(b.boostState(kept, at, { ...amp, channel: 'C' }), 'unknown', 'one channel’s boost was shown on another')
    /*
     * The same preset loaded again is another load: the unit has its stored
     * boost back, whatever was sent before. Over Bluetooth, where nothing
     * reads, the phone showed what it last sent over a unit that had reloaded.
     */
    assert.equal(b.boostState(kept, b.boostAt(3, 8, 12), amp), 'unknown', 'a preset loaded again kept the boost from before')
    /* Another computer, or another unit (the unit era): never the one left's. */
    assert.equal(b.boostState(kept, b.boostAt(4, 7, 12), amp), 'unknown', 'another unit’s boost was shown')
    assert.equal(b.boostState(b.keptBoost(at, 'B', null), at, amp), 'unknown')
    assert.equal(b.boostState(b.keptBoost(null, 'B', true), null, amp), 'unknown', 'a boost kept for nowhere was shown')
    assert.equal(b.boostState(null, at, amp), 'unknown')
    assert.equal(b.boostState(kept, at, { ...amp, bypassed: true }), 'amp-off', 'a boost was offered on an amp that is off')
    assert.equal(b.boostWord('on'), 'Boost on')
    assert.equal(b.boostWord('off'), 'Boost off')
    assert.equal(b.boostWord('amp-off'), 'Amp off')
    assert.equal(b.boostWord('unknown'), null)
    assert.equal(b.boostWord('other'), null, 'an amp whose boost cannot be switched says On or Off')
    /* What a screen reader hears: the word, or why there is none, never an empty item. */
    assert.equal(b.boostLabel('on'), 'Boost on')
    assert.equal(b.boostLabel('unknown'), 'Boost not read yet')
    assert.equal(b.boostLabel('other'), 'Boost can’t be switched yet')
    /* Plain words, US spelling, never "this phone". */
    for (const w of [b.BOOST_ON, b.BOOST_OFF, b.AMP_OFF, b.AMP_OFF_SAYS, b.BOOST_UNREAD, b.OTHER_AMP_SAYS, b.BOOST_WAIT, b.BOOST_NO_UNIT, b.BOOST_NOT_READ, b.BOOST_CANT, b.COACH_BODY_AM4, b.COACH_DONE_AM4]) {
      /* A name that is gone would be tested as the word "undefined" and pass: every one is a sentence. */
      assert.equal(typeof w, 'string', 'a word in this list is gone, so the check below tests nothing')
      assert.ok(!/this phone|colour|grey|favourite|first amp/i.test(w), w)
    }
    /* One sentence for an amp at another code, at every end: Play's and Bluetooth's guard. */
    assert.equal(b.OTHER_AMP_SAYS, 'The app can’t switch this amp’s boost yet.')
    assert.ok(read('mobile/src/lib/bleWire.js').includes(`badInput('${b.OTHER_AMP_SAYS}')`), 'Bluetooth says another amp’s refusal in other words')
  })

  test('the watch’s AM4 amp pedal is lit for Boost on and says Play’s word under its name, and nothing else on the wrist changes', async () => {
    const b = await import('../shared/am4-boost.mjs')
    const chain = [
      { slug: 'drive', effectId: 118, channel: 'A', bypassed: false },
      { slug: 'amp', effectId: 58, channel: 'A', bypassed: false }
    ]
    const on = b.boostPedals(chain, { slug: 'am4', shown: 'on' })
    assert.deepEqual(on.map((p) => p.bypassed), [false, false])
    const off = b.boostPedals(chain, { slug: 'am4', shown: 'off' })
    assert.deepEqual(off.map((p) => p.bypassed), [false, true], 'the wrist shows the amp lit over Boost off')
    assert.deepEqual(b.boostPedals(chain, { slug: 'am4', shown: 'unknown' }).map((p) => p.bypassed), [false, true], 'an unread boost is lit on the wrist')
    assert.deepEqual(b.boostPedals(chain, { slug: 'am4', shown: 'amp-off' }).map((p) => p.bypassed), [false, true])
    assert.equal(b.boostPedals(chain, { slug: 'fm3', shown: 'off' }), chain, 'another unit’s pedals were touched')
    /* An amp whose boost cannot be switched is dark on the wrist, as it is on Play. */
    assert.deepEqual(b.boostPedals([{ slug: 'amp', effectId: 59, bypassed: false }], { slug: 'am4', shown: 'on' }).map((p) => p.bypassed), [true])
    /*
     * And Play's word under the amp's name (23 October 2026, for the build
     * pair after 1.87.52): the same boostWord Play's tile says, so a dark AMP
     * on the wrist says whether it is Boost off, the amp off, or not read.
     * '' where Play has no word; no word at all on any other pedal.
     */
    for (const [shown, word] of [['on', 'Boost on'], ['off', 'Boost off'], ['amp-off', 'Amp off'], ['unknown', '']]) {
      const pedals = b.boostPedals(chain, { slug: 'am4', shown })
      assert.equal(pedals[1].word, word, `the wrist’s amp does not say what Play says for ${shown}`)
      assert.equal(pedals[1].word, b.boostWord(shown) || '', 'the wrist’s word is not Play’s own')
      assert.ok(!('word' in pedals[0]), 'a pedal other than the AM4 amp was given a word')
    }
    assert.equal(b.boostPedals([{ slug: 'amp', effectId: 59, bypassed: false }], { slug: 'am4', shown: 'on' })[0].word, '', 'an amp whose boost cannot be switched says a boost on the wrist')
    assert.ok(b.boostPedals(chain, { slug: 'fm3', shown: 'on' }).every((p) => !('word' in p)), 'another unit’s amp was given a word')
    /* The phone's end: the picture is mapped from what Play shows before it is sent, and a wrist tap is still rig.writeBypass, which sends the boost the wrist asked for there. */
    const bridge = flat('mobile/src/lib/watchBridge.js')
    assert.match(bridge, /import \{ boostPedals \} from '\.\/am4-boost' import \{ boostNow, pedalSlug \} from '\.\/rig'/)
    assert.match(bridge, /picture = \{ \.\.\.picture, chain: boostPedals\(picture\?\.chain, \{ slug: pedalSlug\(\), shown: boostNow\(\) \}\) \}/)
    assert.match(bridge, /channels, word: b\.word \}\)\)/, 'the word boostPedals puts on the amp never reaches the watch')
    assert.match(bridge, /if \(cmd\.do === 'pedal'\) return writeBypass\(cmd\.id, !cmd\.on, receivedAt\)/)
    const rig = flat('mobile/src/lib/rig.js')
    assert.match(rig, /export function writeBypass\(id, bypassed, at = Date\.now\(\)\) \{ if \(ampPedal\(pedalSlug\(\), blockNow\(id\)\)\) return tapBoost\(id, at, bypassed === true \|\| bypassed === false \? !bypassed : undefined\)/, 'a pedal tap on an AM4 amp can bypass it, or a wrist tap is a toggle')
  })

  test('the amp’s own on and off stays where the block is edited, at both ends, and Copy a scene copies the amp itself', () => {
    /* The phone: Edit's block page and Copy a scene call the real bypass. */
    assert.match(flat('mobile/src/screens/Edit.js'), /onPress=\{\(\) => writeBlockBypass\(eid, engaged\)\}/)
    assert.match(flat('mobile/src/components/SceneCopy.js'), /setBypass: orStop\(writeBlockBypass\)/)
    assert.ok(!/\bwriteBypass\b/.test(read('mobile/src/screens/Edit.js')), 'Edit’s on and off goes through the pedal’s tap, which is a boost on an AM4 amp')
    /* The browser: the block panel and the chain strip still write the bypass; only the stage tile taps the boost. */
    const consoleSrc = flat('src/components/Console.jsx')
    assert.ok(!/tapBoost/.test(consoleSrc), 'the browser’s editor switches a boost')
    assert.match(consoleSrc, /className=\{`bypass-btn /, 'the browser’s block panel lost its Engaged / Bypassed')
    const gig = flat('src/components/Gig.jsx')
    assert.match(gig, /const boosts = boostOf\(block\) !== null if \(!boosts\) setToggling\(eid\) try \{ if \(boosts\) await tapBoost\(eid\) else await writeBypass\(eid, wanted\)/)
    assert.match(gig, /boost=\{boostOf\(block\)\}/)
    assert.match(gig, /const boostOf = \(block\) => pedalBoost\(pedalUnit\(deviceKey, lastUnit\), block, boostKept, boostKey\(\)\)/)
    /*
     * A boost tap is not held disabled while its write is answered: it is up
     * at once and puts itself back, and an older computer took over half a
     * second to answer one, which lost a quick second tap.
     */
    assert.match(gig, /\} finally \{ if \(!boosts\) setToggling\(null\) \}/, 'the browser’s boost tile stays disabled for the whole answer')
  })

  test('the stage tile says Boost on or Boost off, lit only for on, at both ends, and says it to a screen reader too', () => {
    const stage = flat('mobile/src/screens/Stage.js')
    assert.match(stage, /const boost = pedalBoost\(pedalUnit\(device, lastUnit\), block, boostKept, boostKey\(\)\)/)
    /* Its tap is the boost's own toggle (rig.tapBoost); every other pedal's is the pedal's tap; never the block's own switch. */
    assert.match(stage, /if \(boost\) tapBoost\(idOf\(block\)\) else writeBypass\(idOf\(block\), !block\.bypassed\)/)
    /* The amp's own on and off from Play is the hold pop-up's button alone (components/AmpOnOff, test/amp-on-off.mjs), never the tile. */
    assert.ok(!/writeBlockBypass/.test(stage), 'Play switches an AM4 amp itself')
    assert.equal(stage.split('<AmpOnOff ').length - 1, 2, 'the amp’s own on and off is drawn somewhere on Play besides the two hold pop-ups')
    assert.ok(stage.indexOf('<AmpOnOff ') > stage.indexOf('function ChannelSheet('), 'the amp’s own on and off is on Play outside the hold pop-up')
    assert.match(stage, /const engaged = boost \? boost === BOOST\.on : !unknown && !block\.bypassed/, 'the phone’s boost pedal is lit for anything but Boost on')
    assert.match(stage, /const state = boost \? boostWord\(boost\) \|\| '\\u00a0' : unknown \? '\\u00a0' : engaged \? 'On' : 'Off'/)
    /* Always seen, said to a screen reader in words, and dashed while unread (components/Tile). */
    assert.match(stage, /mustSay=\{!!boost\} saysLeft=\{boost \? boostLabel\(boost\) : undefined\} unread=\{!!boost && unread\}/)
    /* The phone's tile reads its corner words out, never an empty item ("AMP,  , C"). */
    const tile = flat('mobile/src/components/Tile.js')
    assert.match(tile, /accessibilityLabel=\{\[label, saysLeft \?\? topLeft, topRight, sub, caption\]\.filter\(\(part\) => !!String\(part \?\? ''\)\.trim\(\)\)\.join\(', '\)\}/)
    assert.equal(String('\u00a0').trim(), '', 'a no-break space is not taken for blank')
    assert.match(tile, /\.\.\.\(unread \? \{ borderStyle: 'dashed' \} : null\)/)
    const gig = flat('src/components/Gig.jsx')
    assert.match(gig, /aria-pressed=\{door \|\| unknown \? undefined : !dark\}/)
    assert.match(gig, /\[block\.name \|\| block\.slug, boost \? boostLabel\(boost\) : unknown \? null : block\.bypassed \? 'Off' : 'On', block\.channel\]\.filter\(Boolean\)\.join\(', '\)/)
    /* An unread boost, or one that cannot be switched, wears the browser's dashed ring, as an unread VP4 pedal does. */
    assert.match(gig, /data-unknown=\{unknown && \(vp4Here\(\) \|\| boost\) \? 'yes' : undefined\}/)
    assert.match(gig, /const unknown = boost \? boost === BOOST\.unknown \|\| boost === BOOST\.other :/)
  })

  /*
   * "It should say Boost on, Boost off when they tap it." On most phones the
   * corner had no room for the word beside the picture, so it was hidden and
   * the tile was a dark AMP that looked bypassed. Now, wherever its corner is
   * crowded, the picture is cleared from under it and the word stays in its
   * corner, the channel beside it where the row holds both; only a word too
   * wide for its row goes across the tile. One rule at both ends
   * (shared/tile-corners.mjs mustSayFit), held to numbers below.
   */
  test('an AM4 amp’s Boost on, Boost off and Amp off are always seen: in the corner, or in the picture’s place, at both ends', async () => {
    const tile = flat('mobile/src/components/Tile.js')
    assert.match(tile, /import \{ cornerFit, mustSayFit \} from '\.\.\/lib\/tile-corners'/)
    assert.match(tile, /const say = mustSay && cornered && !!String\(topLeft \|\| ''\)\.trim\(\) && current \? mustSayFit\(/, 'the phone’s word is not placed by the shared rule when its corner is crowded')
    /*
     * The moved word is the corner word, in its own face, and its whole width
     * decides: taken on the word across the tile, which its row does not cut
     * short (laid.middle). Taken on the corner word, laid out no wider than
     * its row, a word too wide for the row always fitted it.
     */
    assert.match(tile, /\{ moved: laid\.middle, movedTop: picture \? laid\.top : 0 \}/)
    assert.match(tile, /<Text numberOfLines=\{1\} onLayout=\{\(e\) => keep\('middle', e\.nativeEvent\.layout\.width\)\} style=\{\{ color: cornerInk, fontSize: font\.micro, fontWeight: '600' \}\}>\s*\{topLeft \|\| ''\}/, 'the word that must be seen is measured where its row cuts it short')
    assert.match(tile, /const leftShown = say \? say\.at !== 'across' : shows\.left const rightShown = say \? say\.right : shows\.right/)
    /* Over the picture's own box, across the tile's whole inside, only for a word too wide for its row; and the picture kept in its place, unseen, whenever the word has moved. */
    assert.match(tile, /position: 'absolute', left: 0, right: 0, top: picture \? Math\.max\(0, \(laid\.top \?\? BORDER\) - BORDER\) : 3, height: picture \|\| undefined/)
    assert.match(tile, /opacity: middle \? 1 : 0 \}\}/)
    assert.match(tile, /\.\.\.\(ownPicture \? null : \{ tintColor: quiet \? foreground : pictureTint \}\), \.\.\.\(cleared \? \{ opacity: 0 \} : null\)/)
    const gig = flat('src/components/Gig.jsx')
    assert.match(gig, /import \{ cornerFit, mustSayFit \} from '\.\.\/\.\.\/shared\/tile-corners\.mjs'/)
    assert.match(gig, /const say = mustSayFit\(corners, \{ moved: whole\(word\), movedTop: top \+ Math\.max\(0, \(height - tall\) \/ 2\), lift \}\)/, 'the browser’s word is not placed by the shared rule')
    assert.match(gig, /className="gig-block-state gig-block-said"/)
    assert.match(gig, /data-said=\{shows\.middle \? 'yes' : undefined\}/)
    assert.match(gig, /data-at=\{shows\.middle \? shows\.at : undefined\} style=\{shows\.at === 'across' \? \{ top: `\$\{shows\.top\}px`, height: `\$\{shows\.height\}px` \} : undefined\}/)
    const css = read('src/styles.css')
    assert.match(css, /button\.gig-block \.gig-block-state\.gig-block-said \{[^}]*font-family: var\(--body\);[^}]*visibility: hidden;\s*\}/)
    assert.ok(!/button\.gig-block \.gig-block-state\.gig-block-said \{[^}]*left: 2px/.test(css), 'the moved word is drawn across the tile even where its corner has room')
    assert.match(css, /button\.gig-block \.gig-block-state\.gig-block-said\[data-at='across'\] \{\s*left: 2px;\s*right: 2px;\s*justify-content: center;\s*align-items: center;\s*\}/)
    assert.match(css, /button\.gig-block \.gig-block-state\.gig-block-said\[data-shown='yes'\] \{\s*visibility: visible;/)
    assert.match(css, /\.gig-block-icon\[data-said='yes'\] \{\s*visibility: hidden;/)
    /* Taken on the unlit tile's row, lit or not: the lift is the unlit edge's 2px less this tile's own, and the 2px is the stylesheet's. */
    assert.match(gig, /const lift = Math\.max\(0, UNLIT_EDGE - \(parseFloat\(getComputedStyle\(box\)\.borderTopWidth\) \|\| 0\)\)/)
    assert.match(gig, /const UNLIT_EDGE = 2\b/)
    assert.match(css, /button\.gig-block\.off \{\s*border: 2px solid/, 'the browser’s unlit edge is not the 2px the boost word is measured with')
    assert.match(css, /button\.gig-block \{[^}]*border: 1px solid var\(--rule\);/, 'the browser’s lit edge is not the 1px the lift makes up')
    /*
     * And there is room for it across every tile Play draws at 320 and 375,
     * every size: the phone's grid at each step (tileWidth), less the two
     * borders, against the widest of the three words at 11pt: "Boost
     * off", 48 points in Arial's measure (a phone's own font is near it) and
     * 56 in DejaVu Sans, a wide one, so 58 with room to spare. Fit's
     * narrowest tile is 56, the floor it never goes under.
     */
    const { SIZES } = await import('../src/lib/gigSize.js')
    const { tileWidth } = await import('../mobile/src/lib/tileGrid.js')
    const WIDEST_WORD = 58
    for (const screen of [320, 375]) {
      for (const size of SIZES) {
        const w = tileWidth(screen - 16 * 2, size.fx, 8, 3)
        assert.ok(w - 4 >= WIDEST_WORD, `${screen} wide at ${size.name}: a tile ${w} wide has no room across for the boost’s word`)
      }
    }
    assert.ok(56 - 4 >= 49, 'Fit’s narrowest tile has no room for the word in a phone’s own font')
  })

  /*
   * THE RULE, HELD TO NUMBERS. The phone's are an AMP tile on Play, measured
   * in the phone's own layout (react-native-web, the iOS face): 65.5 wide at
   * 320, 79 at 375 and 75.5 at 360 Small, its corner words 7 in, the row
   * ending at 15, the picture 14 square starting at 4, Boost off 48 wide and
   * the channel 8. In 1.87.49's first build the word went to the middle of
   * the tile at all three widths and the channel went with it; 1.87.48 showed
   * On and C at each. The browser's: 390 Medium, row bottom 19.8 and the
   * picture's top 18.9 on the unlit tile, a pixel higher and further in on
   * the lit one, whose edge is 1px to the unlit's 2px.
   */
  test('a word that must be seen keeps its corner, with the channel beside it where the row holds both, and lit or not is placed alike', async () => {
    const { mustSayFit } = await import('../shared/tile-corners.mjs')
    const phone = (width, more = {}) => ({ width, picture: 14, pictureTop: 4, bandBottom: 15, inset: 7, left: 48, right: 8, ...more })
    const at = (corners, moved = corners.left, extra = {}) => mustSayFit(corners, { moved, movedTop: corners.picture ? corners.pictureTop : 0, ...extra })
    /* The picture is cleared and the word stays in its corner; the channel beside it at 360 and 375. */
    assert.deepEqual(at(phone(79)), { left: false, right: true, at: 'corner' }, '375: the channel was crowded out by a word moved to the middle')
    assert.deepEqual(at(phone(75.5)), { left: false, right: true, at: 'corner' }, '360: the channel was crowded out')
    /* At 320 the two do not fit one row: the word stays, the channel goes, as cornerFit chooses for every tile. */
    assert.deepEqual(at(phone(65.5)), { left: false, right: false, at: 'corner' })
    /* Amp off is shorter, and has its channel at 320. */
    assert.deepEqual(at(phone(65.5, { left: 40 })), { left: false, right: true, at: 'corner' })
    /* Beside the picture where it fits there, as any corner word (a tall tile, its picture under the row). */
    assert.deepEqual(at(phone(83, { pictureTop: 20 })), { left: true, right: true, at: null })
    /* Pictures off: nothing to clear, the word in its corner and the channel left out where both do not fit. */
    assert.deepEqual(at(phone(65.5, { picture: 0 })), { left: true, right: false, at: null })
    /* A word too wide for its row (a large system text size): across the tile, the channel only where it clears it. */
    assert.deepEqual(at(phone(65.5, { left: 56 })), { left: false, right: false, at: 'across' })
    assert.deepEqual(at(phone(100, { left: 56 })), { left: false, right: true, at: 'corner' })
    /*
     * The browser's tile, the same placement lit and unlit: measured as
     * drawn, the lit tile's row ended under the picture's top and the unlit
     * one's above it, and every tap moved the word, the picture and the
     * channel. Boost on in the corner's face is 58, Boost off 65; moved, in
     * the body face, 42 and 46. The channel's pill is 18 with its padding.
     */
    const unlit = { width: 114, picture: 28, pictureTop: 18.9, bandBottom: 19.8, inset: 10, left: 65, right: 18, between: 8 }
    const lit = { ...unlit, bandBottom: 18.8, inset: 9, left: 58 }
    const onUnlit = mustSayFit(unlit, { moved: 46, movedTop: 20.9 })
    const onLit = mustSayFit(lit, { moved: 42, movedTop: 20.9, lift: 1 })
    assert.deepEqual(onUnlit, { left: false, right: true, at: 'corner' })
    assert.deepEqual(onLit, onUnlit, 'a tap changed where the boost’s word, the picture and the channel are')
    assert.notDeepEqual(mustSayFit(lit, { moved: 42, movedTop: 20.9 }), onUnlit, 'the bench no longer shows the lit tile’s own row placing the word apart')
    /* Across the tile, the channel is measured against where the word is drawn, not the picture's top: a word wholly under the row leaves the channel alone. */
    const narrow = { width: 60, picture: 28, pictureTop: 18.9, bandBottom: 19.8, inset: 10, left: 65, right: 10, between: 8 }
    assert.deepEqual(mustSayFit(narrow, { moved: 46, movedTop: 20.9 }), { left: false, right: true, at: 'across' })
    assert.deepEqual(mustSayFit(narrow, { moved: 46, movedTop: 18.9 }), { left: false, right: false, at: 'across' })
    /* The phone's copy is the shared one (npm run sync:rules). */
    const copy = await import('../mobile/src/lib/tile-corners.js')
    assert.deepEqual(copy.mustSayFit(phone(79), { moved: 48, movedTop: 4 }), at(phone(79)))
  })

  /*
   * THE PHONE'S CORNER ROW, AS EVERY PEDAL BUT THE BOOST HAD IT IN 1.87.48.
   *
   * 1.87.49 had taken a word the rule does not draw out of the row, on every
   * pedal of every unit. But what a drawn word measures can depend on whether
   * its unseen neighbour is beside it (it does wherever a word can be
   * squeezed: the browser the phone is drawn in to be measured), and the rule
   * reads that measurement, so its answer moved the word that moved its
   * answer: at a large text size on a 320 phone the channel letter of every
   * effect pedal blinked, frame after frame, and the looper's Rec and Play
   * hidden together had left the row with no height at all. Now every pedal
   * but an AM4 amp's boost draws its corners with 1.87.48's own two words,
   * which differ from one answer to the next in their opacity alone, so the
   * row, and what is measured in it, cannot move with the answer. The boost
   * pedal, placed by a width no corner word changes (laid.middle), has its
   * own: its words never shrink, and only its word moved across the tile
   * leaves the row, while the channel letter is drawn, so the row always
   * keeps a line.
   *
   * Run on the code itself: the corner words are evaluated out of Tile.js for
   * an FM3 effect pedal (On over its channel), a drive with a channel, and
   * the looper's Rec and Play, at every answer the rule can give.
   */
  test('every pedal but an AM4 amp’s boost draws its corner row as 1.87.48 did, whatever the rule answers; the boost’s own words never shrink', () => {
    const tile = flat('mobile/src/components/Tile.js')
    /* The word that must be seen is the boost's alone: for every other pedal there is no `say`, and the rule's answer is cornerFit's. */
    assert.match(tile, /const say = mustSay && cornered && /)
    const src = read('mobile/src/components/Tile.js')
    const from = src.indexOf('  const leftShown = ')
    const to = src.indexOf('\n', src.indexOf('  const rightWord = '))
    assert.ok(from > 0 && to > from, 'the corner words moved')
    const words = new Function('say', 'shows', 'mustSay', 'topLeft', 'topRight', 'quiet', 'grey', 'foreground', 'on', 'lit', 'quietWords', 'font', `${src.slice(from, to)}\nreturn { leftWord, rightWord }`)
    const font = { micro: 11 }
    const ink = '#abc'
    /* 1.87.48's (a7f02ed's Tile.js), word for word. */
    const was = (shows) => ({
      leftWord: { color: ink, fontSize: font.micro, fontWeight: '600', opacity: shows.left ? 1 : 0 },
      rightWord: { color: ink, fontSize: font.micro, fontWeight: '700', opacity: shows.right ? 1 : 0 }
    })
    const answers = [{ left: true, right: true }, { left: true, right: false }, { left: false, right: true }, { left: false, right: false }]
    const unopaque = ({ opacity, ...rest }) => rest
    for (const [what, topLeft, topRight] of [['an FM3 effect pedal', 'On', 'A'], ['a drive with a channel', 'Off', 'B'], ['the looper', 'Rec', 'Play']]) {
      const drawn = answers.map((shows) => words(null, shows, false, topLeft, topRight, false, false, '#fff', false, '#000', ink, font))
      answers.forEach((shows, i) => assert.deepEqual(drawn[i], was(shows), `${what}: not 1.87.48’s corner row for ${JSON.stringify(shows)}`))
      for (const d of drawn) {
        assert.deepEqual(unopaque(d.leftWord), unopaque(drawn[0].leftWord), `${what}: the rule’s answer moves its top-left word`)
        assert.deepEqual(unopaque(d.rightWord), unopaque(drawn[0].rightWord), `${what}: the rule’s answer moves its top-right word`)
      }
    }
    /* The boost: its words never shrink, its channel letter always stays in the row, and its word leaves the row only when moved across with the letter drawn. */
    for (const say of [{ left: false, right: true, at: 'across' }, { left: false, right: false, at: 'across' }, { left: false, right: true, at: 'corner' }, { left: false, right: false, at: 'corner' }, { left: true, right: true, at: null }, null]) {
      for (const shows of answers) {
        const { leftWord, rightWord } = words(say, shows, true, 'Boost off', 'C', false, false, '#fff', false, '#000', ink, font)
        assert.equal(leftWord.flexShrink, 0, 'the boost’s word can be squeezed by its unseen neighbour')
        assert.equal(rightWord.flexShrink, 0, 'the boost’s channel letter can be squeezed by its unseen neighbour')
        assert.ok(!('position' in rightWord), 'the boost’s channel letter leaves the row')
        const leftShown = say ? say.at !== 'across' : shows.left
        const rightShown = say ? say.right : shows.right
        assert.equal(leftWord.position === 'absolute', !leftShown && rightShown, `the boost’s word left the row wrongly for ${JSON.stringify(say)}`)
      }
    }
    assert.match(tile, /keep\('band', y \+ tall\)/, 'the band is not the corner row’s own bottom')
    assert.match(read('src/styles.css'), /\.gig-block-state \[data-crowded\] \{\s*visibility: hidden;\s*min-width: 0;/)
  })

  /*
   * What the notes say about this change, where a reader acts on them. The
   * notes for the App Store's next review once said the watch's pedal shows
   * the words, when no watch app could draw them; the lock said an older
   * computer sends "the same frame, only later", leaving out the scene that
   * waits behind it. The words reach the wrist with the build pair after
   * 1.87.52 (23 October 2026), and the notes say so for that version, and
   * that 1.87.11's watch app has only lit and dark.
   */
  test('the notes say what the watch shows and what an older computer does after a boost', () => {
    const store = read('docs/app-store.md')
    const para = store.slice(store.indexOf("**For the next version's notes: the AM4's amp pedal is its boost**"), store.indexOf('### Notes for App Review, 1.87.11'))
    assert.ok(para.length > 200, 'the next version’s boost paragraph is gone')
    const flatPara = para.replace(/\s+/g, ' ')
    assert.match(flatPara, /The watch says the same words from this version on \(23 October 2026, the build pair after 1\.87\.52\): under the AMP pedal's name, Boost on, Boost off or Amp off, and nothing until the unit has said/)
    assert.match(flatPara, /The watch app in 1\.87\.11 has no words to draw, so there the AMP pedal is only lit or dark\./, 'the notes promise words on a watch app that cannot draw them')
    assert.match(flatPara, /What's New gets one line: "On an AM4, the amp's pedal on Play now switches the amp's boost, and says Boost on or Boost off, on the Apple Watch too\. Turn the amp itself on and off in Edit\."/)
    /* And the watch's half is in this tree, so the promise is kept: the phone sends the word, the watch draws it. */
    assert.ok(read('mobile/targets/watch/Model.swift').includes('var word: String? = nil') && read('mobile/targets/watch/Pages.swift').includes('if let word {'), 'the notes promise words on the watch, and the watch app draws none')
    const lock = JSON.parse(read('desktop/forgefx.lock.json'))
    const why = lock._why.find((w) => /e2bfe70/.test(w))
    assert.ok(why, 'the lock says nothing of the boost tap commit')
    assert.match(why, /a scene or a preset tapped within 0\.6 s of a boost still goes out up to 0\.6 s late/)
    assert.ok(!/nothing on the phone waits for this/.test(why))
    /* And the copy a write crossed, never kept (ForgeFX 924ecfa): the pin carries it, and the lock and MODIFICATIONS say so. */
    assert.match(lock.forgefx.tag, /\+am4boosttap\+am4crossedcopy(\+|$)/, 'the computer app does not carry the server that never keeps a copy a write crossed')
    /* And on top of it, every AM4 write drops the copy, a write by key and the probe tempo among them (ForgeFX 5b6e889). */
    assert.match(lock.forgefx.tag, /\+am4crossedcopy\+am4keywrite(\+|$)/, 'the computer app carries a server whose write by key keeps the copy from before it')
    const keyWrite = lock._why.find((w) => /5b6e889/.test(w))
    assert.ok(keyWrite && /setParamByKey/.test(keyWrite) && /probeSetTempo/.test(keyWrite) && /#invalidate\(\)/.test(keyWrite) && /COMPUTER_NEEDED stays/.test(keyWrite) && /on top of 924ecfa/.test(keyWrite), 'the lock does not say why it moved again')
    assert.match(read('licences/MODIFICATIONS.md'), /\| Drop the copy of the preset after an AM4 write by catalog key and after the probe tempo, as after every other write \|/)
    const crossed = lock._why.find((w) => /924ecfa/.test(w))
    assert.ok(crossed && /write generation/.test(crossed) && /COMPUTER_NEEDED stays/.test(crossed), 'the lock does not say why it moved')
    assert.match(read('licences/MODIFICATIONS.md'), /\| Never keep the copy of an AM4 preset dump that a write, a scene, a preset select or a channel change landed in the middle of \|/)
    /* Not "nothing new is sent": a read asked after a crossed dump makes its own, one more whole dump on an AM4. */
    const row = read('licences/MODIFICATIONS.md').split('\n').find((l) => l.startsWith('| Never keep the copy of an AM4 preset dump'))
    for (const [where, words] of [['the lock', crossed], ['MODIFICATIONS.md', row]]) {
      assert.ok(!/nothing new (is sent|goes) to the unit/i.test(words), `${where} says the crossed copy sends nothing new to the unit`)
      assert.match(words, /a pedal tapped during a scene's (chain )?read can cost one more whole-preset dump, for the boost read/, `${where} leaves out the one more dump a crossed copy can cost`)
    }
    assert.match(read('shared/versions.mjs').replace(/\s*\n\s*\*\s*/g, ' ').replace(/ +/g, ' '), /1\.87\.49 an AM4 amp's boost tap \(its pedal on Play\) goes out like a bypass \(ForgeFX \+am4boosttap\)\. Older, the boost still switches, but the computer holds its MIDI queue up to 0\.6 s after it, so a scene or a preset tapped in that time goes out that much late\. Degrades\./)
    assert.ok(!/same frame, only later/.test(read('shared/am4-boost.mjs')))
  })

  /* --------------------------------------------------------------- the browser's store -- */

  /* An AM4 through a computer, whose params read carries the amp's boost for the channel it is on. */
  function am4(over = {}) {
    const calls = []
    const unit = {
      slug: 'am4',
      boosts: { A: 0, B: 1, C: 0, D: 0 },
      chain: [
        { slug: 'drive', name: 'Drive 1', effectId: 118, bypassed: true, channel: 'A' },
        { slug: 'amp', name: 'Amp 1', effectId: 58, bypassed: false, channel: 'A' }
      ],
      reads: 0,
      paramsFail: false,
      ...over
    }
    const ch = () => unit.chain.find((b) => b.effectId === 58)?.channel || 'A'
    const driver = {
      calls,
      unitSlug: () => unit.slug,
      presetBlocks: async () => unit.chain.map((b) => ({ ...b })),
      blockParams: async (eid) => {
        unit.reads += 1
        calls.push(['blockParams', eid])
        if (unit.paramsFail) throw Object.assign(new Error('the unit did not answer'), { status: 503 })
        /* `empty`: what the computer answers when its read of the preset failed (ForgeFX am4.ts blockParams with no snapshot). */
        if (unit.empty) return { block: 'amp', slug: 'amp', page: -1, named: [], enums: [] }
        /* `lag`: a read slow to come back, answered with the value it is handed (what the computer's copy held when it was asked). */
        if (unit.lag) {
          const lag = unit.lag
          unit.lag = null
          return ampParams(await lag)
        }
        return ampParams(unit.boosts[ch()])
      },
      setAmpBoost: async (ask, opts) => {
        calls.push(['setAmpBoost', ask.path, ask.body, opts])
        if (unit.refuse) throw Object.assign(new Error('The unit refused it.'), { status: 409 })
        unit.boosts[ch()] = ask.body.value
        return { ok: false }
      },
      setBypass: async (eid, bypassed, opts) => {
        calls.push(['setBypass', eid, bypassed, opts])
        return { ok: true }
      },
      getScene: async () => ({ index: 0, names: [] })
    }
    ds.reset()
    ds.attachDriver(driver)
    ds.set({ preset: { number: 12, name: 'SONG' } })
    return { unit, driver, calls }
  }
  const settled = () => new Promise((go) => setImmediate(go))

  test('browser: on an AM4 the amp’s stage tile sends its Out Boost, the opposite of what the unit said, and never a bypass', async () => {
    const { unit, calls } = am4()
    await ds.refreshBlocks()
    await settled()
    assert.deepEqual({ ...ds.getSnapshot().boost, at: undefined }, { at: undefined, channel: 'A', on: false }, 'the boost was not read after the chain')
    assert.equal(ds.getSnapshot().boost.at, ds.boostKey(), 'the boost was kept for another load of the preset')
    assert.equal(ds.boostNow(), 'off')
    const before = Date.now()
    await ds.tapBoost(58)
    const sent = calls.filter((c) => c[0] === 'setAmpBoost')
    assert.equal(sent.length, 1)
    assert.equal(sent[0][1], '/preset/blocks/58/params/150')
    assert.deepEqual(sent[0][2], { value: 1, continuous: false })
    assert.ok(sent[0][3].deadline >= before + 1500, 'the boost is not a tap with a deadline')
    assert.ok(!calls.some((c) => c[0] === 'setBypass'), 'the amp was turned off')
    assert.equal(unit.boosts.A, 1)
    assert.equal(ds.boostNow(), 'on', 'the AM4’s ok:false was taken for a no')
    await ds.tapBoost(58)
    assert.deepEqual(calls.filter((c) => c[0] === 'setAmpBoost').at(-1)[2], { value: 0, continuous: false })
    assert.equal(ds.boostNow(), 'off')
    /* Read once after the chain, and never after a tap. */
    assert.equal(unit.reads, 1, 'a tap read the amp back')
  })

  test('browser: the boost is per channel and per preset, unknown until read, and an unreadable one sends nothing', async () => {
    const { unit, calls } = am4()
    await ds.refreshBlocks()
    await settled()
    /* The scene moved the amp to B: unknown until the chain read after it, which reads B's. */
    unit.chain.find((b) => b.effectId === 58).channel = 'B'
    ds.set({ blocks: ds.getSnapshot().blocks.map((b) => (b.effectId === 58 ? { ...b, channel: 'B' } : b)) })
    assert.equal(ds.boostNow(), 'unknown', 'channel A’s boost was shown on channel B')
    await ds.refreshBlocks()
    await settled()
    assert.equal(ds.boostNow(), 'on')
    /* Another preset: unknown until its own read. */
    ds.set({ preset: { number: 13, name: 'NEXT' } })
    assert.equal(ds.boostNow(), 'unknown', 'the last preset’s boost was shown on this one')
    /* Its chain read, and the boost read after it fails: not known, and a tap reads first, then sends nothing, in words. */
    unit.paramsFail = true
    await ds.refreshBlocks()
    await settled()
    assert.ok(ds.getSnapshot().boost?.at !== ds.boostKey(), 'a failed read was kept as an answer')
    assert.equal(ds.boostNow(), 'unknown')
    await assert.rejects(ds.tapBoost(58), (e) => e.nothingSent === true && e.message === 'The amp’s boost couldn’t be read from the unit, so nothing was sent. Try it again in a moment.')
    assert.ok(!calls.some((c) => c[0] === 'setAmpBoost' || c[0] === 'setBypass'), 'an unread boost was sent, or fell back to a bypass')
    /* Read, and said nothing that can be shown: nothing kept, so a tap reads it again, and goes once the unit says. */
    unit.paramsFail = false
    unit.boosts.B = 65534
    await ds.refreshBoost()
    assert.ok(ds.getSnapshot().boost?.at !== ds.boostKey(), 'an answer with no boost that can be shown was kept as read')
    const reads = unit.reads
    await assert.rejects(ds.tapBoost(58), (e) => e.nothingSent === true)
    assert.equal(unit.reads, reads + 1, 'a tap on a boost not read did not read it first')
    unit.boosts.B = 0
    await ds.tapBoost(58)
    assert.equal(unit.reads, reads + 2)
    assert.deepEqual(calls.filter((c) => c[0] === 'setAmpBoost').at(-1)[2], { value: 1, continuous: false })
  })

  /*
   * When the computer's read of the preset fails (a unit still busy, "got
   * 0x78"), it answers the amp's params with none of them: named and enums
   * both empty. That answer was kept as "read, nothing to show" for the rest
   * of that load, and every tap after it said the boost couldn't be read and
   * never asked again, until a scene or another preset. It keeps nothing
   * now, so the next tap reads first, and sends once the unit answers.
   */
  test('browser: an empty answer to the boost read (the computer’s read of the preset failed) leaves it unknown, and the next tap reads again and sends', async () => {
    const { unit, calls } = am4()
    unit.empty = true
    await ds.refreshBlocks()
    await settled()
    assert.equal(unit.reads, 1)
    assert.equal(ds.boostNow(), 'unknown')
    assert.ok(ds.getSnapshot().boost?.at !== ds.boostKey(), 'an empty answer was kept as the boost read')
    await assert.rejects(ds.tapBoost(58), (e) => e.nothingSent === true && e.message === 'The amp’s boost couldn’t be read from the unit, so nothing was sent. Try it again in a moment.')
    assert.equal(unit.reads, 2, 'a tap after an empty answer did not read again')
    unit.empty = false
    await ds.tapBoost(58)
    assert.equal(unit.reads, 3, 'a tap after an empty answer did not read again')
    assert.deepEqual(calls.filter((c) => c[0] === 'setAmpBoost').map((c) => c[2]), [{ value: 1, continuous: false }], 'the boost was never sent after an empty answer')
    assert.equal(ds.boostNow(), 'on')
  })

  test('browser: an AM4 amp off in this scene sends nothing and says so; other pedals and units are unchanged', async () => {
    const { calls } = am4({
      chain: [
        { slug: 'drive', name: 'Drive 1', effectId: 118, bypassed: true, channel: 'A' },
        { slug: 'amp', name: 'Amp 1', effectId: 58, bypassed: true, channel: 'A' }
      ]
    })
    await ds.refreshBlocks()
    await settled()
    assert.equal(ds.boostNow(), 'amp-off')
    await assert.rejects(ds.tapBoost(58), (e) => e.nothingSent === true && /Turn the amp on in Edit/.test(e.message))
    assert.ok(!calls.some((c) => c[0] === 'setAmpBoost' || c[0] === 'setBypass'))
    /* The editor's own switch still turns it on. */
    await ds.writeBypass(58, false)
    assert.deepEqual(calls.at(-1).slice(0, 3), ['setBypass', 58, false])
    /* A tap on a non-amp pedal is never routed to the boost. */
    await assert.rejects(ds.tapBoost(118), (e) => e.nothingSent === true)
    /* An FM3: nothing reads a boost, and its amp is an on and off. */
    const fm3 = am4({ slug: 'fm3' })
    await ds.refreshBlocks()
    await settled()
    assert.equal(fm3.unit.reads, 0, 'an FM3’s amp was read for a boost')
    assert.equal(ds.boostNow(), null)
    await assert.rejects(ds.tapBoost(58), (e) => e.nothingSent === true)
    assert.ok(!fm3.calls.some((c) => c[0] === 'setAmpBoost'), 'an FM3 was sent the AM4’s boost')
  })

  test('browser: a boost tap is refused while the link is down and put back when the unit says no', async () => {
    const { unit } = am4()
    await ds.refreshBlocks()
    await settled()
    const gate = await import('../src/lib/tapGate.js')
    gate.setLinkDown(true)
    try {
      await assert.rejects(ds.tapBoost(58), (e) => e.notSent === true)
      assert.equal(ds.boostNow(), 'off', 'a boost that never left is shown')
    } finally {
      gate.setLinkDown(false)
    }
    unit.refuse = true
    await assert.rejects(ds.tapBoost(58), /refused/)
    assert.equal(ds.boostNow(), 'off', 'a refused boost stayed on screen')
    /* A clean start for another unit forgets it. */
    ds.startClean()
    assert.equal(ds.getSnapshot().boost, null)
  })

  /*
   * Two computers on one account, an FM3 on one and an AM4 on the other (his
   * own rig). Under Which unit, or at the launch's roll call, the AM4's chain
   * stays up until the new unit says what it is, and a write made in that
   * gap is held and handed to the new computer: an amp tap there went to the
   * FM3 as PUT /preset/blocks/58/params/150, Amp 1's setting 150 on a unit
   * nobody has read it on. Now the kept boost goes with the computer, and a
   * tap sends nothing until the new unit has said what it is.
   */
  test('browser: another computer driven, a boost tap sends nothing, reads nothing, and says why, until the new unit is read', async () => {
    const { calls } = am4()
    await ds.refreshBlocks()
    await settled()
    assert.equal(ds.boostNow(), 'off')
    ds.computerChanged()
    assert.equal(ds.getSnapshot().boost, null, 'the AM4’s boost stayed up over the next computer')
    assert.equal(ds.boostNow(), 'unknown')
    const before = calls.length
    await assert.rejects(ds.tapBoost(58), (e) => e.nothingSent === true && e.message === 'The unit is still being found, so the boost wasn’t sent. Try it again in a moment.')
    assert.deepEqual(calls.slice(before), [], 'a boost tap reached the next computer before it said what unit it has')
    /* And once it has (App's read: unitRead), the tap goes again. */
    ds.unitRead('am4', { demo: false })
    await ds.refreshBlocks()
    await settled()
    await ds.tapBoost(58)
    assert.deepEqual(calls.filter((c) => c[0] === 'setAmpBoost').at(-1)[2], { value: 1, continuous: false })
  })

  /*
   * A detect that finds no unit (a cable out for a moment, AM4-Edit holding
   * the port) made the live slug 'device', and the amp's pedal an ordinary
   * on and off whose tap was a bypass. The pedals are judged by the last
   * real unit while none is there, and a boost tap then sends nothing.
   */
  test('browser: while the computer says no unit is there, the AM4 amp’s pedal is still its boost and a tap sends nothing', async () => {
    const { unit, calls } = am4()
    ds.unitRead('am4', { demo: false })
    await ds.refreshBlocks()
    await settled()
    unit.slug = 'device'
    ds.unitRead('device', { demo: false })
    assert.equal(ds.getSnapshot().lastUnit, 'am4')
    assert.equal(ds.pedalOf(ds.getSnapshot().blocks.find((b) => b.effectId === 58)), 'boost', 'the amp’s pedal turned back into an on and off')
    const before = calls.length
    await assert.rejects(ds.tapBoost(58), (e) => e.nothingSent === true && e.message === 'The unit isn’t answering, so the boost wasn’t sent.')
    assert.deepEqual(calls.slice(before), [], 'a tap with no unit there sent something')
    const gig = flat('src/components/Gig.jsx')
    assert.match(gig, /pedalBoost\(pedalUnit\(deviceKey, lastUnit\), block, boostKept, boostKey\(\)\)/, 'the stage judges the amp by the live slug alone')
  })

  /*
   * A read on its way when the pedal is tapped answers with what the unit had
   * before the tap (the computer answers it out of its copy until the write
   * lands), and it was put over the tap: the tile said Boost off over a unit
   * that was boosted, and the next tap sent Boost on again.
   */
  test('browser: a boost read asked before a tap and answered after it is not put over the tap', async () => {
    const { unit, calls } = am4()
    await ds.refreshBlocks()
    await settled()
    assert.equal(ds.boostNow(), 'off')
    /* A scene's chain read asks the boost; it is slow to come back. */
    let answer
    const real = unit.boosts.A
    unit.lag = new Promise((go) => (answer = go))
    const reading = ds.refreshBoost()
    await ds.tapBoost(58)
    assert.equal(unit.boosts.A, 1)
    assert.equal(ds.boostNow(), 'on')
    answer(real)
    await reading
    await settled()
    assert.equal(ds.boostNow(), 'on', 'the read from before the tap put Boost off back over a boosted unit')
    /* And a tap waiting on a read in flight asks for no second read beside its write. */
    ds.set({ boost: null })
    let answer2
    unit.lag = new Promise((go) => (answer2 = go))
    const reads = unit.reads
    const reading2 = ds.refreshBoost()
    const tapping = ds.tapBoost(58)
    answer2(1)
    await reading2
    await tapping
    await settled()
    assert.equal(unit.reads, reads + 1, 'the tap that waited for a read asked for another beside its write')
    assert.equal(ds.boostNow(), 'off', 'the tap did not send the other way from what the read said')
  })

  /*
   * App's own chain read (on connecting and reconnecting, a lost unit found
   * again, the timed check, Try again) reads the boost after it, and a boost
   * tapped while it was on its way was answered out of the copy that read was
   * made from, taken before the tap: Boost off went back over a boosted amp.
   * A boost tapped is believed until the next scene or preset sent after it,
   * so App's read reads nothing over it. Driven here the way App.jsx drives
   * it, and App.jsx held to that.
   */
  test('browser: a boost tapped while App’s own chain read is on its way is not put back by the copy that read was made from', async () => {
    const app = flat('src/App.jsx')
    assert.match(app, /const boostAt = boostAsked\(\) const \[p, b\] = await Promise\.all\(\[currentPreset\(\), presetBlocks\(\)\]\)[^]*?chainWasRead\(p\?\.number\) \/\*[^]*?\*\/ boostFrom\(list, \{ \.\.\.boostAt, number: p\?\.number \?\? null \}\)/, 'App’s own chain read does not read the boost after it')
    assert.ok(!/boostPressCount/.test(app), 'App still counts the boost taps itself')
    const { unit, driver } = am4()
    await ds.refreshBlocks()
    await settled()
    assert.equal(ds.boostNow(), 'off')
    /* App.jsx read(): the chain asked (slow to come back), and a tap meanwhile. */
    let land
    const slow = new Promise((go) => (land = go))
    const chain = driver.presetBlocks
    driver.presetBlocks = async () => (await slow, chain())
    const done = ds.beginChainRead()
    const reading = (async () => {
      const b = await driver.presetBlocks()
      ds.chainWasRead(12)
      /* The computer answers out of the copy that dump began with: Boost off. */
      unit.lag = Promise.resolve(0)
      await ds.refreshBoost()
      done()
      return b
    })()
    await ds.tapBoost(58)
    assert.equal(unit.boosts.A, 1)
    land()
    await reading
    await settled()
    assert.equal(ds.boostNow(), 'on', 'the copy App’s read was made from put Boost off back over a boosted amp')
    unit.lag = null
  })

  /*
   * THE TAP IS BELIEVED UNTIL THE NEXT SCENE OR PRESET SENT AFTER IT. A
   * computer app older than this release kept the copy of a dump a write
   * crossed, for a moment after it, so a chain read asked AFTER the tap (one
   * waiting behind the dump the tap crossed, or asked within that moment) was
   * answered from the copy made before it, and its boost read put Boost off
   * back over a boosted amp. Noting the taps as each chain read is asked does
   * not catch that one: it was asked after the tap. Now nothing reads the
   * boost over a tap until a scene or a preset is sent after it; then it is
   * read again, out of a copy made after the tap.
   */
  test('browser: a boost tapped is believed over a chain read answered from a copy made before the tap, until the next scene sent after it', async () => {
    const { unit, driver } = am4()
    driver.setScene = async () => ({ ok: true })
    await ds.refreshBlocks()
    await settled()
    assert.equal(ds.boostNow(), 'off')
    await ds.tapBoost(58)
    assert.equal(unit.boosts.A, 1)
    /* Another chain read, asked after the tap, answered out of the copy a dump the tap crossed made: Boost off. */
    const reads = unit.reads
    unit.lag = Promise.resolve(0)
    await ds.refreshBlocks()
    await settled()
    assert.equal(ds.boostNow(), 'on', 'a read answered from the copy made before the tap put Boost off back over a boosted amp')
    assert.equal(unit.reads, reads, 'the boost was read while its tap is believed')
    unit.lag = null
    /* The next scene sent after it: the boost is read again, and says what the unit has. */
    await ds.writeScene(1)
    await ds.refreshBlocks()
    await settled()
    assert.ok(unit.reads > reads, 'the boost was never read again after the next scene')
    assert.equal(ds.boostNow(), 'on')
    /* And a tap that did not land is not believed: the next read is. */
    unit.refuse = true
    await assert.rejects(ds.tapBoost(58), /refused/)
    unit.refuse = false
    assert.equal(ds.boostNow(), 'on', 'a refused boost stayed on screen')
    const after = unit.reads
    await ds.refreshBoost()
    assert.equal(unit.reads, after + 1, 'a tap that was put back still holds the boost read off')
  })

  test('browser: a tap whose read first lands on another preset or channel sends nothing there', async () => {
    const { unit, calls } = am4()
    await ds.refreshBlocks()
    await settled()
    ds.set({ boost: null })
    let answer
    unit.lag = new Promise((go) => (answer = go))
    const tapping = ds.tapBoost(58)
    /* Next, while the read is out. */
    ds.set({ preset: { number: 13, name: 'NEXT' } })
    answer(0)
    await assert.rejects(tapping, (e) => e.notThisChain === true)
    assert.ok(!calls.some((c) => c[0] === 'setAmpBoost'), 'a tap made on one preset was sent to the next')
  })

  /*
   * The demo answers as a computer that keeps a copy, so every chain read is
   * held to be judged, and the boost read after it was skipped and never
   * asked again: the demo's AM4 amp had no word on it until it was tapped.
   * A held read is judged in markJudged, which now reads the boost; a scene
   * that moves the amp to a channel whose boost is not known reads it too.
   */
  test('browser: a judged chain read and a scene that moves the amp’s channel read the boost, with no tap', async () => {
    const { unit, driver } = am4()
    driver.hostKeepsCopy = () => true
    driver.presetCopy = async () => ({ name: 'SONG', scenes: ['VERSE', 'CHORUS', '', ''] })
    driver.sceneState = async () => unit.chain.map((b) => ({ effectId: b.effectId, bypassed: b.bypassed, channel: b.channel }))
    await ds.retryChain()
    await settled()
    assert.equal(ds.boostNow(), 'off', 'a judged read never read the boost')
    assert.equal(unit.reads, 1)
    /* A scene that moves the amp to B, laid from the status read (the demo's road). */
    unit.chain.find((b) => b.effectId === 58).channel = 'B'
    await ds.refreshSceneState()
    await settled()
    assert.equal(ds.boostNow(), 'on', 'a scene that moved the amp to B left its boost unknown')
    assert.equal(unit.reads, 2)
    /* One that moves nothing reads nothing. */
    await ds.refreshSceneState()
    await settled()
    assert.equal(unit.reads, 2, 'a status read that moved nothing read the boost again')
  })

  /*
   * "The preset is still loading, so the boost wasn't sent. Try it again in
   * a moment." has the word preset in it, and the phone's notice put "A
   * preset will not load — What to try" under it, whose first step is to
   * pick the preset again: a reload, which throws away what has not been
   * saved, when all it needed was a moment. The browser showed no link. No
   * boost sentence takes one, at either end.
   */
  test('the boost’s sentences offer no help link, at either end: “still loading” is not a preset that will not load', async () => {
    const b = await import('../shared/am4-boost.mjs')
    const shared = (await import('../shared/troubleshooting.mjs')).fixFor
    const phone = (await import('../mobile/src/lib/troubleshooting.js')).fixFor
    const sentences = [b.BOOST_LOADING, b.BOOST_WAIT, b.BOOST_NO_UNIT, b.BOOST_UNREAD, b.AMP_OFF_SAYS, b.OTHER_AMP_SAYS]
    for (const words of sentences) {
      assert.equal(shared(words), null, `“${words}” offers ${shared(words)}`)
      assert.equal(phone(words), null, `the phone’s copy: “${words}” offers ${phone(words)}`)
    }
    /* And a preset that would not load still has its help. */
    assert.equal(shared('The unit didn’t load that preset.'), 'preset')
  })

  /*
   * In the browser the boost's word was drawn in the corner's own face where
   * it fitted beside the picture, and in the body face, narrower, wherever it
   * did not: with pictures off, Boost on fitted in the corner's face and
   * Boost off did not, so each tap changed the face (360 Smallest), and at
   * 390 Medium the channel came and went with it. It is drawn in the body
   * face at every placement now, and placed by its width in that face, as
   * the phone's is in its own one face. The numbers are the browser's AMP
   * tile with pictures off, measured as the hook measures it: at 390 Medium
   * 114 wide, 10 in, the channel's pill 24 and the row's gap 8; at 360
   * Smallest 76 wide and 6 in, the pill 16. Boost off is 65 and Boost on 58
   * in the corner's face, and either is 46 in the body's.
   */
  test('browser: the boost’s word is in one face wherever it goes, so a tap changes the word and the lighting and not the face or the channel', async () => {
    const gig = flat('src/components/Gig.jsx')
    assert.match(gig, /corners\.left = whole\(word\) const say = mustSayFit\(corners, \{ moved: whole\(word\)/, 'the word is placed by its width in a face it is not drawn in')
    assert.match(gig, /next = \{ left: false, right: say\.right, middle: !!say\.at, at: say\.at \|\| 'beside', top, height \}/, 'the word beside the picture is drawn in the corner’s face')
    assert.match(gig, /data-shown=\{shows\.at \? 'yes' : undefined\}/)
    assert.match(gig, /data-said=\{shows\.middle \? 'yes' : undefined\}/, 'the picture is cleared when the word beside it has room')
    const { mustSayFit } = await import('../shared/tile-corners.mjs')
    const medium = { width: 114, picture: 0, bandBottom: 19.8, inset: 10, right: 24, between: 8 }
    const smallest = { width: 76, picture: 0, bandBottom: 18.6, inset: 6, right: 16, between: 8 }
    /* As it was: the corner's face beside where it fitted, the body face where it did not. */
    const was = (row, corner) => mustSayFit({ ...row, left: corner }, { moved: 46, movedTop: 0 })
    assert.notDeepEqual(was(medium, 65), was(medium, 58), 'the bench no longer shows the channel coming and going at 390 Medium')
    assert.notDeepEqual(was(smallest, 65).at, was(smallest, 58).at, 'the bench no longer shows the face changing at 360 Smallest')
    /* Now: the word as drawn, the same for Boost on and Boost off. */
    const now = (row) => mustSayFit({ ...row, left: 46 }, { moved: 46, movedTop: 0 })
    assert.deepEqual(now(medium), { left: true, right: true, at: null }, '390 Medium: the channel is not beside the word')
    assert.deepEqual(now(smallest), { left: true, right: false, at: null })
  })

  test('browser: the hold tip says what the amp’s tap does on an AM4, in the shared words', async () => {
    const b = await import('../shared/am4-boost.mjs')
    const { coachWords } = await import('../shared/play-words.mjs')
    const { P5 } = await import('../shared/onboarding.mjs')
    /* The phone's card (P5, his copy), with the AM4's amp's boost said on an AM4, where P5's "Tap toggles the block" is not true of the amp. */
    assert.equal(coachWords('tip', 'am4').body, b.COACH_BODY_AM4)
    assert.match(b.COACH_BODY_AM4, /boost/)
    assert.match(b.COACH_BODY_AM4, /in Edit/)
    assert.equal(coachWords('done', 'am4').body, b.COACH_DONE_AM4)
    assert.match(b.COACH_DONE_AM4, /boost/)
    assert.equal(coachWords('trying', 'am4').body, P5.trying.body, 'the card while it waits for the hold says something other than P5')
    /* Every other unit: P5 word for word. */
    assert.equal(coachWords('tip', 'fm3').body, P5.body)
    assert.equal(coachWords('done', 'fm3').body, P5.done.body)
    /* P5's own sentences, with the amp said: its gesture sentence kept whole. */
    assert.ok(b.COACH_BODY_AM4.endsWith(P5.body.slice(P5.body.indexOf('Press and hold'))), 'the AM4’s card lost P5’s channels sentence')
    assert.ok(b.COACH_DONE_AM4.startsWith(P5.done.body.slice(0, P5.done.body.indexOf(' A quick tap'))), 'the AM4’s card lost P5’s hold sentence')
    const gig = flat('src/components/Gig.jsx')
    assert.match(gig, /<Coach stage=\{tipStage\} slug=\{deviceKey\}/, 'the hold tip promises an AM4 player that a tap on the amp turns it off')
    assert.match(flat('src/App.jsx'), /deviceKey=\{currentDeviceSlug\(\)\}/, 'Play is not told which unit the tip is about')
    const app = flat('src/App.jsx')
    /* And App's own first read of the chain reads the boost after it, or Play opened on an unread amp. */
    assert.match(app, /chainWasRead\(p\?\.number\) \/\*[^]*?\*\/ boostFrom\(list, /)
  })

  /* ------------------------------------------------------------------- the demo -- */

  test('the demo’s AM4 amp has an Out Boost, per channel, at both ends; the FM3 demo amp has none', async () => {
    const { createMockDevice } = await import('../src/lib/mockDevice.js')
    const b = await import('../shared/am4-boost.mjs')
    const unit = createMockDevice('am4')
    const amp = unit.presetBlocks().find((x) => x.slug === 'amp')
    assert.equal(amp.effectId, 58)
    assert.equal(b.boostOf(unit.blockParams(58)), false)
    unit.setEnum(58, 150, 1)
    assert.equal(b.boostOf(unit.blockParams(58)), true)
    /* Not the bypass: the amp is still on. */
    assert.equal(unit.presetBlocks().find((x) => x.effectId === 58).bypassed, false)
    /* Its own channel's: switched to D and set off there, the channel it was on keeps it on. */
    const was = amp.channel
    unit.setChannel(58, 'D')
    unit.setEnum(58, 150, 0)
    assert.equal(b.boostOf(unit.blockParams(58)), false)
    unit.setChannel(58, was)
    assert.equal(b.boostOf(unit.blockParams(58)), true, 'the demo’s boost is not per channel')
    /* Other blocks and other units' amps report none. */
    assert.deepEqual(unit.blockParams(118).enums, [])
    assert.equal(b.boostOf(createMockDevice('fm3').blockParams(58)), null)
    assert.deepEqual(createMockDevice('fm3').blockParams(58).enums, [])

    /* The phone's demo answers the same two routes at the same door (demoWire), from its copy of the same unit. */
    const { demoRequest } = await import('../mobile/src/lib/demoWire.js')
    const phone = (await import('../mobile/src/lib/mockDevice.js')).createMockDevice('am4')
    assert.equal(b.boostOf(await demoRequest(phone, b.boostReadPath())), false)
    const ask = b.boostRequest(true)
    await demoRequest(phone, ask.path, { method: ask.method, body: JSON.stringify(ask.body) })
    assert.equal(b.boostOf(await demoRequest(phone, b.boostReadPath())), true, 'the phone’s demo did not take the boost')
    assert.equal((await demoRequest(phone, '/preset/blocks')).find((x) => x.effectId === 58).bypassed, false)
  })
}

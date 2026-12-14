import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(ROOT, p), 'utf8')
const flat = (p) => read(p).replace(/\s+/g, ' ')
const count = (text, piece) => text.split(piece).length - 1

/*
 * AN AXE-FX III MARK II'S 1,024 PRESETS (src/lib/slots.js, the phone's file
 * too). "The app only displays presets from 0 to 511. The Axe-Fx III Mark II
 * supports 1,024 presets, and many of my custom presets are stored above slot
 * 511." (a customer, 12 December 2026.) The original Axe-Fx III holds 512 and
 * both answer as an Axe-Fx III, so the unit cannot be asked: it is a Mark II
 * where it says it is ON a preset from 512 up, or where the player says so.
 *
 * The rig, the device layer, the Bluetooth wire and the browser's reader are
 * each run for real in their own files (test/mobile.mjs, test/bluetooth.mjs,
 * test/link-now.mjs). This file holds the rule itself and where each end
 * asks it.
 */
export function run(test) {
  const ax3 = { scenes: 8, gridRouting: true, presets: { count: 512, addressing: 'numeric', canScanNames: false } }

  test('Mark II: only an Axe-Fx III that says 512 numbered presets could be one, and only its own word on a preset from 512 to 1023 proves it', async () => {
    const s = await import('../src/lib/slots.js')
    assert.equal(s.MARK_TWO_FROM, 512)
    assert.equal(s.MARK_TWO_COUNT, 1024)
    const { deviceSlug } = await import('../shared/device-slug.mjs')
    assert.equal(deviceSlug('Axe-Fx III'), s.MARK_TWO_SLUG, 'the slug the rule goes by is no longer the Axe-Fx III’s')
    assert.equal(s.couldBeMarkTwo(ax3, 'axefxiii'), true)
    /* Never another unit, whatever it holds: an Axe-Fx II's slug is another, and so is an FM3's, an FM9's, an AM4's. */
    for (const name of ['FM3', 'FM9', 'AM4', 'VP4', 'Axe-Fx II', 'Axe-Fx II XL', 'Axe-Fx II XL+', 'AX8', 'device', '']) {
      assert.equal(s.couldBeMarkTwo(ax3, deviceSlug(name)), false, `${name || '(no name)'} could be a Mark II`)
      assert.equal(s.provesMarkTwo(600, ax3, deviceSlug(name)), false, name)
      assert.equal(s.withMarkTwo(ax3, deviceSlug(name), true), ax3, `${name}: reshaped`)
    }
    /* Nor an Axe-Fx III that says something else of itself: another count (a computer app that states 1,024 one day), no count, lettered banks. */
    for (const presets of [{ count: 1024, addressing: 'numeric' }, { count: 384, addressing: 'numeric' }, { addressing: 'numeric' }, { count: 512, addressing: 'bankLetter' }, undefined]) {
      const caps = { scenes: 8, presets }
      assert.equal(s.couldBeMarkTwo(caps, 'axefxiii'), false, JSON.stringify(presets))
      assert.equal(s.withMarkTwo(caps, 'axefxiii', true), caps)
      assert.equal(s.provesMarkTwo(600, caps, 'axefxiii'), false)
    }
    assert.equal(s.couldBeMarkTwo(null, 'axefxiii'), false)
    /* The proof: 512 to 1023, whole numbers, nothing else. */
    for (const n of [512, 600, 1023]) assert.equal(s.provesMarkTwo(n, ax3, 'axefxiii'), true, `${n}`)
    for (const n of [-1, 0, 511, 1024, 16383, 600.5, '600', null, undefined, NaN]) assert.equal(s.provesMarkTwo(n, ax3, 'axefxiii'), false, `${n} was taken as proof`)
  })

  test('Mark II: 1,024 presets where it is known, everything else the unit said as it came, and back to 512; every screen’s own sums follow the count', async () => {
    const s = await import('../src/lib/slots.js')
    const { jumpsFor } = await import('../src/lib/presetJumps.js')
    assert.equal(s.withMarkTwo(ax3, 'axefxiii', false), ax3, 'not known, and reshaped')
    const two = s.withMarkTwo(ax3, 'axefxiii', true)
    assert.deepEqual(two, { scenes: 8, gridRouting: true, presets: { count: 1024, addressing: 'numeric', canScanNames: false, markTwo: true } })
    assert.deepEqual(ax3.presets, { count: 512, addressing: 'numeric', canScanNames: false }, 'the unit’s own answer was changed in place')
    assert.equal(s.offersMarkTwo(two), true)
    assert.equal(s.offersMarkTwo(ax3), false)
    /* Once it is offered, it is not "could be" any more, so nothing is proved or reshaped twice. */
    assert.equal(s.couldBeMarkTwo(two, 'axefxiii'), false)
    assert.equal(s.provesMarkTwo(600, two, 'axefxiii'), false)
    assert.equal(s.withMarkTwo(two, 'axefxiii', true), two)
    /* And back. */
    assert.deepEqual(s.withoutMarkTwo(two), ax3)
    assert.equal(s.withoutMarkTwo(ax3), ax3, 'a unit that was never reshaped was touched')
    const stated = { presets: { count: 1024, addressing: 'numeric' } }
    assert.equal(s.withoutMarkTwo(stated), stated, 'a count the computer stated itself was cut to 512')
    /* What the screens work out from the count: the bar's "of", Previous and Next, the list, the quick jumps. */
    assert.equal(s.slotCount(two), 1024)
    assert.equal(s.stepSlot(511, 1, ax3), null)
    assert.equal(s.stepSlot(511, 1, two), 512, 'Next stops at 511 on a Mark II')
    assert.equal(s.stepSlot(700, -1, two), 699)
    assert.equal(s.stepSlot(700, 1, two), 701)
    /* What it was on a Mark II read as an original, on preset 700: Previous and Next both dead. */
    assert.equal(s.stepSlot(700, -1, ax3), null)
    assert.equal(s.stepSlot(700, 1, ax3), null)
    assert.equal(s.stepSlot(1023, 1, two), null)
    assert.equal(s.slotOutside(600, ax3), true)
    assert.equal(s.slotOutside(600, two), false)
    assert.equal(s.slotOutside(1024, two), true)
    assert.equal(s.slotLabel(1023, 'numeric'), '1023')
    assert.deepEqual(jumpsFor(1024, 'axefxiii'), [0, 128, 256, 384, 512, 640, 768, 896, 1023], 'a Mark II is not offered the jumps past 511')
  })

  test('Mark II: kept under its own key, ON until the player switches it off, and a storage that will not answer is 1,024', async () => {
    const s = await import('../src/lib/slots.js')
    const kept = new Map()
    const store = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, v) }
    assert.equal(s.loadMarkTwo(store), true, 'an Axe-Fx III nobody has said anything of does not start on 1,024')
    /* An off kept under the old key is not read: 1,024 is where everyone starts again. */
    kept.set('fractal.axefx3.markTwo', '0')
    assert.equal(s.loadMarkTwo(store), true)
    assert.equal(s.saveMarkTwo(true, store), true)
    assert.equal(kept.get('fractal.axefx3.presets1024'), '1')
    assert.equal(s.loadMarkTwo(store), true)
    s.saveMarkTwo(false, store)
    assert.equal(kept.get('fractal.axefx3.presets1024'), '0')
    assert.equal(s.loadMarkTwo(store), false)
    assert.equal(s.loadMarkTwo(null), true)
    assert.equal(s.loadMarkTwo({ getItem: () => { throw new Error('no') } }), true)
    assert.equal(s.saveMarkTwo(true, { setItem: () => { throw new Error('no') } }), false)
    assert.equal(s.saveMarkTwo(true, null), true)
  })

  test('Mark II: the words say what each unit holds and that the unit cannot say which it is, and a save an older computer app refuses says to update it', async () => {
    const s = await import('../src/lib/slots.js')
    assert.equal(s.MARK_TWO_ROW, 'Axe-Fx III presets')
    assert.equal(s.markTwoRowStatus(false), '512 presets · original Axe-Fx III')
    assert.equal(s.markTwoRowStatus(true), '1,024 presets · Mark II or Turbo')
    assert.match(s.MARK_TWO_SUB, /holds 1,024 presets, and the original Axe-Fx III holds 512/)
    assert.match(s.MARK_TWO_SUB, /can’t tell the app which it is/)
    assert.match(s.MARK_TWO_SUB, /presets 512 to 1023/)
    assert.match(s.MARK_TWO_SUB, /on again when the unit says it is on one of them/)
    assert.match(s.MARK_TWO_SUB, /switches itself off when the unit refuses preset 512/)
    assert.match(s.MARK_TWO_SUB, /every Axe-Fx III starts on 1,024/)
    /* Never a promise that the app works it out by asking, which it cannot. */
    for (const text of [s.MARK_TWO_SUB, s.MARK_TWO_LABEL, s.markTwoRowStatus(true), s.markTwoRowStatus(false)]) assert.ok(!/detect|automatic|\bfinds? out\b/i.test(text), text)
    const two = s.withMarkTwo(ax3, 'axefxiii', true)
    const old = "Slot 600 isn't on this unit — it holds 512, numbered 0 to 511. Nothing was saved."
    assert.equal(s.markTwoSaveSaid(old, 600, two), `${old} Update the computer app to save to a Mark II’s presets from 512 up.`)
    /* Only for those words, on a preset from 512 up, on a unit this device is treating as a Mark II. */
    assert.equal(s.markTwoSaveSaid(old, 600, ax3), old)
    assert.equal(s.markTwoSaveSaid(old, 12, two), old)
    assert.equal(s.markTwoSaveSaid("Slot 600 isn't on this unit — it holds 104, numbered 0 to 103. Nothing was saved.", 600, two), "Slot 600 isn't on this unit — it holds 104, numbered 0 to 103. Nothing was saved.")
    assert.equal(s.markTwoSaveSaid('The unit refused it.', 600, two), 'The unit refused it.')
    assert.equal(s.markTwoSaveSaid(undefined, 600, two), undefined)
    /* And the new window never says "it holds 512" of such a preset: its own refusal is another sentence, which the phone leaves alone. */
    assert.equal(s.markTwoSaveSaid(s.markTwoNotShown(600), 600, two), s.markTwoNotShown(600))
    assert.match(s.markTwoNotShown(600), /^Preset 600 is one only an Axe-Fx III Mark II or Turbo has, and the unit didn’t say it is one\. Nothing was saved\. Load any preset from 512 up on the unit, then save again\.$/)
  })

  test('Mark II: each end shapes the unit where it is read, takes the proof only from the unit’s own "which preset", never the demo’s, and asks the unit nothing for it', () => {
    /* The phone: the device layer, by either road, after the storage has been read. */
    const device = flat('mobile/src/lib/device.js')
    assert.ok(device.includes("if (res?.capabilities && !demoDevice()) res = { ...res, capabilities: withMarkTwo(res.capabilities, deviceSlug(res), await markTwoSettled()) }"), 'the phone no longer shapes the unit it reads by what the device knows')
    assert.ok(device.indexOf('withMarkTwo(res.capabilities') < device.indexOf('chainCaps = res?.capabilities ?? null'), 'the capabilities kept for the chain are from before the reshape')
    const kept = read('mobile/src/lib/markTwo.js')
    assert.match(kept, /export async function markTwoSettled\(\) \{\s+await hydrate\(\)\s+return loadMarkTwo\(sync\)\s+\}/)
    /* The rig: one place takes the proof, and only what GET /preset said reaches it. */
    const rig = flat('mobile/src/lib/rig.js')
    assert.equal(count(rig, 'seenOnPreset('), 2, 'the proof is taken somewhere besides takePreset')
    assert.ok(rig.includes('if (answered) seenOnPreset(fresh.number)'))
    assert.ok(rig.includes('if (!unitSettled || isDemo() || !provesMarkTwo(number, state.capabilities, state.deviceSlug)) return'), 'the phone takes the proof while the unit on screen is not the one being read')
    assert.equal(count(rig, 'rememberMarkTwo('), 3, 'the device’s word is written somewhere besides the proof, the box and an original’s refusal')
    assert.ok(rig.includes('if (!unitSettled || isDemo() || provedEra === unitEra || !offersMarkTwo(state.capabilities)) return'), 'an original’s refusal is taken in the demo, over a unit just proved a Mark II, or where 1,024 are not offered')
    const handed = [...rig.matchAll(/takePreset\((fresh\)|await device\.currentPreset\(\)\))?/g)]
    assert.ok(handed.length >= 5, 'takePreset’s callers were not found')
    for (const m of handed) assert.ok(m[1], `takePreset is handed something else near “${rig.slice(m.index, m.index + 60)}”: only the unit’s own answer to GET /preset may reach the proof`)
    /* And what reaches it through presetMovedAtUnit is that answer too: the read that noticed (`fresh`), or the timed check's own (`heard`, from probeUnit's currentPreset). Never a Program Change heard on the line, which a controller can send to any unit. */
    const movers = [...rig.matchAll(/presetMovedAtUnit\(([A-Za-z]+)[,)]/g)].map((m) => m[1])
    assert.ok(movers.length >= 3, 'presetMovedAtUnit’s callers were not found')
    for (const name of movers) assert.ok(['fresh', 'heard'].includes(name), `presetMovedAtUnit is handed ${name}`)
    assert.ok(rig.includes('const { said, heard } = await probeUnit({ vp4: Boolean(device.vp4Here?.()), currentPreset: () => device.currentPreset(), getScene: () => device.getScene() })'))
    assert.ok(rig.includes('async function askUnitsPreset(run, how) { let fresh = null try { fresh = await device.currentPreset() } catch { return false } return presetMovedAtUnit(fresh, run, how) }'))
    /* The wire still says what every Axe-Fx III has: the reshape is the device layer's, for both roads. */
    assert.ok(flat('mobile/src/lib/bleWire.js').includes('presets: { count: EVERY_GEN3_HOLDS, addressing: \'numeric\', canScanNames: false }'))
    /* The browser: the reader shapes and takes the proof, App follows, and the demo's unit is nobody's. */
    const ffx = flat('src/lib/forgefx.js')
    assert.ok(ffx.includes('if (res?.capabilities) res = { ...res, capabilities: withMarkTwo(res.capabilities, label ? unitSlug : DEFAULT_SLUG, markTwoKnown()) }'))
    assert.ok(ffx.indexOf('if (mock) return res') < ffx.indexOf('withMarkTwo(res.capabilities, label'), 'the demo’s unit is reshaped')
    assert.equal(count(ffx, 'seenOnPreset('), 2, 'the browser takes the proof somewhere besides its own read of the preset')
    assert.ok(ffx.includes('if (mock || gen !== detectGen || !provesMarkTwo(number, lastCaps, unitSlug)) return provedGen = gen if (!loadMarkTwo(browserStore())) setMarkTwo(true)'), 'the browser takes the proof from a read asked before the last detect, or does not keep this unit’s own word for the session')
    assert.ok(ffx.includes('const gen = detectGen const res = mock'), 'the browser does not note which detect its preset read was asked under')
    assert.ok(ffx.includes('seenOnPreset(res?.number, gen)'))
    assert.ok(/detectGen \+= 1 upperNamesOff = false upperSilent = 0 upperHeard = false/.test(ffx), 'a detect does not start a new count, or keeps the last unit’s upper-name stop')
    assert.ok(ffx.includes('export const backupDevice = (label, from = 0, to = lastSlotToBackUp()) =>'))
    const app = flat('src/App.jsx')
    assert.ok(app.includes('onMarkTwo((on) => { if (isDemo()) return setDevice((prev) => prev?.capabilities ? { ...prev, capabilities: on ? withMarkTwo(prev.capabilities, slugOfUnit(prev), true) : withoutMarkTwo(prev.capabilities) } : prev ) })'), 'the browser’s App no longer follows what its reader learns')
  })

  test('Mark II: a phone’s save to a preset from 512 up is let through by the computer’s window only on the unit’s own word, and the phone words an older computer app’s refusal', () => {
    const app = flat('src/App.jsx')
    const at = app.indexOf('let holds = device?.capabilities')
    assert.notEqual(at, -1)
    const block = app.slice(at, app.indexOf("step('checking it is still wanted')", at))
    assert.ok(
      block.startsWith(
        'let holds = device?.capabilities if (markTwoAsks(req.slot, holds, slugOfUnit(device))) { /* The unit\'s own word this session (forgefx markTwoProvedHere), else asked now. */ if (!markTwoProvedHere()) { const refused = markTwoRefusal(await currentPreset().catch(() => null), req.slot) if (refused) throw new Error(refused) } holds = withMarkTwo(holds, slugOfUnit(device), true) } if (slotOutside(req.slot, holds)) { const has = slotCount(holds)'
      ),
      block.slice(0, 500)
    )
    /*
     * AND THE WINDOW'S OWN SAVE, the same rule (an independent read, 12
     * December 2026): with the box ticked by mistake on an original, Save to
     * 600 at the computer's window went straight to the unit. Asked before
     * the relay's branch, so a browser away from the computer asks too.
     */
    const own = app.slice(app.indexOf('const save = async () => {'), app.indexOf('setBusy(true) setSaving(true)', app.indexOf('const save = async () => {')))
    assert.ok(
      own.includes("if (!isDemo() && markTwoAsks(number, device?.capabilities, slugOfUnit(device)) && !markTwoProvedHere()) { const refused = markTwoRefusal(await currentPreset().catch(() => null), number) if (refused) { setSaveError(refused) return false } }"),
      'the window’s own Save sends a preset from 512 up with nothing asked of the unit'
    )
    /* And Put back, the other store a player starts (lib/restoreViaComputer). */
    assert.ok(app.includes("upperRefused: async (n) => { if (isDemo() || !markTwoAsks(n, device?.capabilities, slugOfUnit(device))) return null if (markTwoProvedHere()) return true return markTwoRefusal(await currentPreset().catch(() => null), n, true) || true },"), 'Put back from 512 up asks the unit nothing')
    /* It is still refused before anything is written: the name, the copy kept first and the store all come after. */
    assert.ok(app.indexOf('let holds = device?.capabilities') < app.indexOf('const still = await takeParkedSave()'))
    const save = flat('mobile/src/components/SaveToSlot.js')
    assert.ok(save.includes('if (!res.ok && !res.cancelled) res.error = markTwoSaveSaid(res.error, preset?.number, caps) setSaid('), 'the phone no longer says what to do after an older computer app’s refusal')
  })

  test('Mark II: a store from 512 up on an Axe-Fx III always waits for the unit’s own word, whatever the device was told, and Put back is refused before anything is read or written', async () => {
    const s = await import('../src/lib/slots.js')
    const ax3 = { presets: { count: 512, addressing: 'numeric' } }
    const two = s.withMarkTwo(ax3, 'axefxiii', true)
    /* Asked on an original and on one the device reckons is a Mark II alike: the flag is never the unit's word. */
    for (const caps of [ax3, two]) {
      for (const n of [512, 600, 1023]) assert.equal(s.markTwoAsks(n, caps, 'axefxiii'), true, `${n} saved with nothing asked`)
      for (const n of [0, 511, 1024, -1, 600.5, null]) assert.equal(s.markTwoAsks(n, caps, 'axefxiii'), false, `${n} asked about`)
    }
    /* Never another unit, and never a count the computer stated itself. */
    assert.equal(s.markTwoAsks(600, ax3, 'fm3'), false)
    assert.equal(s.markTwoAsks(600, { presets: { count: 1024, addressing: 'numeric' } }, 'axefxiii'), false)
    for (const n of [512, 1023]) assert.equal(s.onUpperPreset(n), true)
    for (const n of [511, 1024, -1, null, '600', 600.5]) assert.equal(s.onUpperPreset(n), false, `${n} taken as the unit's word`)
    assert.match(s.markTwoNotShownPut(700), /^Preset 700 is one only an Axe-Fx III Mark II or Turbo has, and the unit didn’t say it is one\. Nothing was changed\./)

    const { restoreNow } = await import('../src/lib/restoreViaComputer.js')
    const touched = []
    const api = (refused) => ({
      listVersions: async () => ({ versions: [{ id: 'v1', location: 700, model: 'Axe-Fx III' }] }),
      versionBytes: async () => (touched.push('read'), new Uint8Array(4)),
      snapshotSlot: async () => (touched.push('keep'), { version: { id: 'k' } }),
      loadPresetBytes: async () => touched.push('load'),
      storePreset: async () => touched.push('store'),
      slotName: async () => 'A',
      unitSlug: () => 'axefxiii',
      slotOutside: () => false,
      upperRefused: async () => refused
    })
    await assert.rejects(() => restoreNow({ versionId: 'v1', mode: 'put', slot: 700 }, api('no')), /^Error: no$/)
    assert.deepEqual(touched, [], 'a Put back the unit did not vouch for read or wrote something')
    /* Vouched for: the 512 the computer states does not refuse it (a second read: a Mark II's Put back to 700 was refused as "isn't on this unit"). */
    const outside = { ...api(true), slotOutside: () => true }
    const done = await restoreNow({ versionId: 'v1', mode: 'put', slot: 700 }, outside)
    assert.equal(done.ok, true)
    assert.ok(touched.includes('store'), 'a Put back the unit vouched for was not written')
    /* Nothing to ask (another unit, under 512): the count refuses as before. */
    touched.length = 0
    await assert.rejects(() => restoreNow({ versionId: 'v1', mode: 'put', slot: 700 }, { ...api(null), slotOutside: () => true }), /isn’t on this unit/)
    assert.deepEqual(touched, [])
    /* The words: "is not one" only where the unit named a preset under 512; where it said nothing, try again. */
    assert.equal(s.markTwoRefusal({ number: 600 }, 700), null)
    assert.equal(s.markTwoRefusal({ number: 100 }, 700), s.markTwoNotShown(700))
    assert.equal(s.markTwoRefusal({ number: 100 }, 700, true), s.markTwoNotShownPut(700))
    for (const where of [null, { number: -1 }, {}]) {
      assert.equal(s.markTwoRefusal(where, 700), s.markTwoNoAnswer(700), JSON.stringify(where))
      assert.match(s.markTwoRefusal(where, 700, true), /nothing was changed to preset 700\. Try again in a moment\.$/)
    }
  })

  test('Mark II: the list says where the other 512 are under its last row and when a search finds nothing, never in the demo or once they are offered; a preset the unit has not got is not "stopped answering"; an answer for another preset is never filed as a name', () => {
    const list = flat('mobile/src/screens/Presets.js')
    assert.ok(list.includes('const upperHere = !simulated && couldBeMarkTwo(caps, device)'), 'the line shows in the demo, or once 1,024 are offered')
    assert.ok(list.includes('const upperLine = shown.length && upperHere ? ('), 'the line under the last row asks something else')
    const empty = list.slice(list.indexOf('const emptyRows ='), list.indexOf('const lastLine'))
    assert.ok(empty.includes('{upperHere ? <Text style={{ color: color.silkFaint, fontSize: font.small, textAlign: \'center\', paddingTop: space.sm }}>{MARK_TWO_LIST_LINE}</Text> : null}'), 'a search that finds nothing past 511 does not say where the rest are')
    /* A 404 from 512 up is that preset, not the unit gone quiet (lib/presetNames drain). */
    const names = flat('mobile/src/lib/presetNames.js')
    assert.ok(names.includes('const missing = n >= 512 if (!failed && !missing) {'), 'a preset an original has not got says the unit stopped answering')
    /* Through a computer, an answer for another preset from 512 up is that preset missing (lib/device presetName). */
    const device = flat('mobile/src/lib/device.js')
    assert.ok(device.includes("if (number >= 512 && Number.isInteger(res?.number) && res.number !== number) { saysOriginal(number) throw Object.assign(new Error(`This unit has no preset ${number}.`), { status: 404, original: true }) }"), 'another preset’s name is filed under one from 512 up')
    /* The Bluetooth testing tools never ask an original for 512 from 511. */
    assert.ok(flat('mobile/src/lib/bleWire.js').includes('now.number === EVERY_GEN3_HOLDS - 1 ? now.number - 1 : now.number + 1'), 'the stored-name check asks for preset 512 from 511')
  })

  test('Mark II: Settings has the row and its one box at both ends, only while an Axe-Fx III is the unit and never for the demo’s', () => {
    const phone = flat('mobile/src/screens/Settings.js')
    assert.ok(phone.includes("{!demo && (couldBeMarkTwo(caps, rigSlug) || offersMarkTwo(caps)) ? ( <SetupRow title={MARK_TWO_ROW} status={markTwoRowStatus(offersMarkTwo(caps))} onPress={() => setPage('mark-two')} /> ) : null}"))
    assert.ok(phone.includes("{page === 'mark-two' ? ( <> {head(MARK_TWO_ROW, 'back')} <GlassCard> <Choice on={offersMarkTwo(caps)} label={MARK_TWO_LABEL} sub={MARK_TWO_SUB} onPress={() => setMarkTwo(!offersMarkTwo(caps))} /> </GlassCard> </> ) : null}"))
    const web = flat('src/App.jsx')
    assert.ok(
      web.includes(
        "{!isDemo() && (couldBeMarkTwo(device?.capabilities, slugOfUnit(device)) || offersMarkTwo(device?.capabilities)) ? ( <SetupRow key=\"marktwo\" title={MARK_TWO_ROW} status={markTwoRowStatus(offersMarkTwo(device?.capabilities))} onClick={() => setSetupPage('marktwo')} /> ) : null}"
      )
    )
    assert.ok(web.includes("onClick={() => setMarkTwo(!offersMarkTwo(device?.capabilities))}"))
    assert.ok(web.includes('<p className="hint">{MARK_TWO_SUB}</p>'))
    assert.ok(web.includes('marktwo: MARK_TWO_ROW'))
  })
}

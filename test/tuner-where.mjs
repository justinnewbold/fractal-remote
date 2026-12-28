import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import * as w from '../mobile/src/lib/tunerWhere.js'

/*
 * WHERE THE TUNER SHOWS (28 December 2026): in the app and on the unit, or on
 * the unit alone, with nothing over Play and nothing on the watch. The rule
 * is mobile/src/lib/tunerWhere.js, run whole; the screens by their words.
 */
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const flat = (path) => read(path).replace(/\s+/g, ' ')

export function run(test) {
  const AM4 = ['am4', 'vp4am4']
  const GEN3 = ['fm3', 'fm9', 'axefxiii']

  test('tuner: shown on the unit alone only where the unit’s own tuner is known to be up, and never nowhere', () => {
    const at = (o) => w.tunerWhere({ on: true, only: true, ...o })
    for (const slug of [...AM4, ...GEN3, 'axefxii', 'vp4', '']) {
      assert.equal(w.tunerWhere({ on: false, only: true, slug, unitTuner: 'opened', answered: true }), 'off')
      assert.equal(w.tunerWhere({ on: true, only: false, slug, unitTuner: 'opened', answered: true }), 'both', slug)
      assert.equal(at({ slug, unitTuner: 'opened', answered: true, demo: true }), 'both', 'the demo has no unit to look at')
    }
    for (const slug of GEN3) assert.equal(at({ slug }), 'unit', slug)
    for (const slug of AM4) {
      assert.equal(at({ slug }), 'wait', 'the tuner flashes up here before the AM4 has said whether its own opened')
      assert.equal(at({ slug, answered: true, unitTuner: 'opened' }), 'unit')
      /* Did not open, would not say, or an older computer app that says nothing: here, with the way to set it up. */
      for (const unitTuner of ['none', 'unknown', 'asking', 'failed', 'old', 'given', null]) assert.equal(at({ slug, answered: true, unitTuner }), 'both', String(unitTuner))
    }
    /* A unit whose own the app cannot open: always here. */
    for (const slug of ['axefxii', 'vp4', 'standard', '', undefined]) assert.equal(at({ slug, answered: true, unitTuner: 'opened' }), 'both', String(slug))
  })

  test('tuner: the choice is kept on the device, and starts on both', () => {
    const kept = new Map()
    const storage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)) }
    assert.equal(w.loadTunerOnly(storage), false)
    w.saveTunerOnly(true, storage)
    assert.deepEqual([...kept], [['fractal.tuner.unitOnly', '1']])
    assert.equal(w.loadTunerOnly(storage), true)
    w.saveTunerOnly(false, storage)
    assert.equal(w.loadTunerOnly(storage), false)
    assert.equal(w.loadTunerOnly(null), false)
    const broken = { getItem: () => { throw new Error('no') }, setItem: () => { throw new Error('no') } }
    assert.equal(w.loadTunerOnly(broken), false)
    w.saveTunerOnly(true, broken)
  })

  test('tuner: back in the app after the AM4 has let go of its own, the button does not go on saying it is on', () => {
    const now = 1_000_000
    const gone = (o) => w.unitLetGo({ where: 'unit', slug: 'am4', leftAt: now - 20_000, openedAt: now - 60_000, now, ...o })
    assert.equal(gone(), true)
    assert.equal(gone({ slug: 'vp4am4' }), true)
    assert.equal(gone({ leftAt: now - 14_000 }), false, 'a glance at another app turns the tuner off')
    assert.equal(gone({ openedAt: now - 5_000 }), false, 'one opened from the watch while the app was away is turned off')
    assert.equal(gone({ openedAt: null }), true)
    /* The other units keep theirs up until they are told; one drawn here is closed by hand; never without having been away. */
    for (const slug of GEN3) assert.equal(gone({ slug }), false, slug)
    for (const where of ['both', 'off', 'wait']) assert.equal(gone({ where }), false, where)
    assert.equal(gone({ leftAt: null }), false)
    assert.equal(w.unitLetGo(), false)
  })

  test('tuner: the words name the unit in hand, and never a unit that is not there', () => {
    assert.deepEqual(w.tunerWhereWords('AM4'), { both: 'App and AM4', only: 'AM4 only' })
    assert.deepEqual(w.tunerWhereWords('Axe-Fx III'), { both: 'Both', only: 'Axe-Fx III only' })
    assert.deepEqual(w.tunerWhereWords(''), { both: 'App and unit', only: 'Unit only' })
    assert.equal(w.tunerOnUnitSays('VP4'), 'The VP4’s tuner is on.')
    assert.equal(w.tunerHereInstead(''), 'The unit’s own tuner didn’t open, so the tuner is showing here.')
    for (const says of [w.TUNER_WHERE_BACK, w.TUNER_WHERE_BOTH_SAYS, w.TUNER_WHERE_ONLY_SAYS]) assert.doesNotMatch(says, /phone|AM4|VP4/i)
  })

  test('tuner: on the unit alone, nothing of it is drawn here or sent to the watch, the button stays lit, and every other screen has a way to stop it', () => {
    const stage = flat('mobile/src/screens/Stage.js')
    const app = flat('mobile/App.js')
    for (const file of [stage, app]) assert.match(file, /const tunerAt = useTunerWhere\(\) const tunerHere = tunerAt === 'both'/)
    /* Play's pop-up, Stage view's strip and Laptop mode's: only where it is here. The buttons: wherever it is on. */
    assert.match(stage, /<Tuner on=\{tunerHere && /)
    assert.match(stage, /<LaptopView [^]*? tunerOn=\{tunerHere\}/)
    const view = flat('mobile/src/components/StageView.js')
    assert.equal((view.match(/\{tunerHere \? <TunerStrip /g) || []).length, 2)
    assert.doesNotMatch(view, /tunerOn \? <TunerStrip/)
    assert.equal((view.match(/label=\{tunerOn \? 'Stop tuner' : 'Tuner'\}/g) || []).length, 2)
    /* The watch: no needle, and told where it is. */
    assert.match(stage, /tuning: tunerHere \? tuning : null, tunerOnUnit: tunerAt === 'unit',/)
    /* Off Play: the strip, never over Play's own lit button. */
    assert.match(app, /\{tunerAt === 'unit' && !playOnScreen && !stageViewUp && !playBeside \? <TunerOnUnit \/> : null\}/)
    assert.match(flat('mobile/src/components/TunerOnUnit.js'), /<Press label="Stop tuner" height=\{44\} tone="live" on onPress=\{\(\) => writeTuner\(false\)\} \/>/)
    assert.match(app, /useTunerLetsGo\(tunerAt\)/)
    /* The answer the rule waits for: down as the tuner is pressed, up with the open's own. */
    const rig = flat('mobile/src/lib/rig.js')
    assert.match(rig, /unitTuner: null, tunerAnswered: false, error: null/)
    assert.match(rig, /if \(on && press === tunerPress && state\.tunerOn\) \{ set\(\{ unitTuner: unitTunerOf\(res\), tunerAnswered: true \}\)/)
    assert.equal((rig.match(/tunerAnswered: true/g) || []).length, 1)
  })

  test('tuner: the choice is on the tuner itself and in Settings → Appearance, and is one thing kept in one place', () => {
    const pane = flat('mobile/src/components/Tuner.js')
    /* Not over the words that set the AM4's own up, nor in the demo, nor for a unit whose own cannot open. */
    assert.match(pane, /const chooses = choose && !useDemo\(\) && unitTunes\(useRig\(ofSlug\)\) && !own/)
    assert.match(pane, /const instead = useRig\(ofAnswered\) && only && chooses/)
    assert.match(pane, /\{chooses \? <TunerWhere middle says=\{instead \? tunerHereInstead\(unitName\) : TUNER_WHERE_BACK\} \/> : null\}/)
    const settings = flat('mobile/src/screens/Settings.js')
    const group = settings.slice(settings.indexOf('<Group title="Appearance" hint={PLAY_SCREEN_HINT}>'))
    assert.match(group.slice(0, group.indexOf('</Group>')), /\{unitTunes\(rigSlug\) \|\| !deviceName \? \( <View [^>]*> <TunerWhere says=\{tunerOnly \? TUNER_WHERE_ONLY_SAYS : TUNER_WHERE_BOTH_SAYS\} \/> <\/View> \) : null\}/)
    const choice = flat('mobile/src/components/TunerWhere.js')
    assert.match(choice, /on=\{!only\} height=\{44\} onPress=\{\(\) => setTunerOnly\(false\)\}/)
    assert.match(choice, /on=\{only\} height=\{44\} onPress=\{\(\) => setTunerOnly\(true\)\}/)
    assert.match(w.TUNER_WHERE_BACK, /Settings → Appearance/)
  })
}

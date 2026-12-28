import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(join(ROOT, p), 'utf8')
const words = (p) =>
  read(p)
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&rsquo;/g, '’')
    .replace(/&rarr;/g, '→')
    .replace(/\s+/g, ' ')

/*
 * The privacy page's trial emails and TONE3000, and the website's
 * walkthrough in a phone's browser (the 3.0.0 review, 11 December 2026).
 */
export function run(test) {
  test('privacy page: it names up to two trial emails, and no longer promises one at most', () => {
    const page = words('public/privacy.html')
    assert.doesNotMatch(page, /Never more than that one/, 'the page still says there is one trial email at most; trial-nudge sends a follow-up too')
    const trial = page.slice(page.indexOf('The free trial — only if you start one'), page.indexOf('Your setlists — only if you are signed in'))
    assert.ok(trial.length > 200, 'the free trial section moved; this check reads it')
    assert.match(trial, /Up to two emails may go/, 'the trial section does not say there may be two emails')
    assert.match(trial, /on the trial's last day/, 'the last-day email is not said')
    /* nudgePlan answers 'ask', never 'extend', for an iPhone or iPad trial: the first email's own sentence has to say so, not a later one. */
    assert.match(trial, /on the trial's last day: if the app has not connected to a unit yet and the trial was not started on an iPhone or iPad, it says a week was added to the trial; otherwise it asks how it is going and, for a trial started on an iPhone or iPad, says to reply if you would like a week more\./, 'the last-day email is said to add a week to a trial that never connected, iPhone or not, or its offer is not said')
    assert.match(trial, /a week or more after the trial has ended, only if the app did connect to a unit and you have not bought/, 'the follow-up email is not said, or not who gets it')
    assert.match(trial, /At most one week is added by itself to an account, with either email, and never to a trial started on an iPhone or iPad/, 'the one automatic week, and never on an iPhone or iPad, is not said')
    assert.match(trial, /when each of those emails went or was refused/, 'the record of each email is not said')
    /* The mail service list names them too. */
    assert.match(page, /Emails this app sends \([^)]*the trial emails/, 'the trial emails are missing from the list of emails sent through the mail service')
    /* And the date moved with them (the page's own Changes promise). */
    const when = page.match(/last updated (\d{1,2} \w+ 2026)/)?.[1]
    assert.ok(when && Date.parse(`${when} UTC`) >= Date.parse('11 December 2026 UTC'), `the privacy page says it was last updated ${when}`)
  })

  test('privacy page: what the trial section says holds to the trial rule', async () => {
    const r = await import('../shared/trial-rule.mjs')
    /* "never to a trial started on an iPhone or iPad" is true only while FOLLOW_ON_IOS is false, and the last day never extends one. */
    assert.equal(r.FOLLOW_ON_IOS, false, 'an iPhone trial can now get the follow-up week: the privacy page says it never does')
    assert.equal(r.nudgePlan({ platform: 'ios', connected: false, endsAt: 10 * 3600e3, now: 0 }), 'ask')
    /* And which trials are told to reply for one. */
    assert.deepEqual(['ios', 'android', 'web', 'computer'].filter(r.nudgeOffers), ['ios'])
    /* "a week or more after", and one automatic week an account. */
    assert.equal(r.FOLLOW_AFTER_MS, 7 * 24 * 3600e3)
    assert.equal(r.followPlan({ platform: 'android', connected: true, endsAt: 0, autoExtendedAt: -1, now: 8 * 24 * 3600e3 }), 'none')
    assert.equal(r.followPlan({ platform: 'android', connected: true, endsAt: 0, now: 8 * 24 * 3600e3 }), 'extend')
    assert.equal(r.TRIAL_EXTRA_DAYS, 7, 'the page says a week')
  })

  test('privacy page: TONE3000 is said for the three units and its three ways in', () => {
    const page = words('public/privacy.html')
    assert.match(page, /On an Axe-Fx III, FM9 or AM4, the phone and tablet app can search TONE3000/)
    assert.match(page, /from Settings → TONE3000, by holding a NAM block on Play, or from a NAM block’s captures in Edit/)
    assert.match(page, /Preset backups you make are kept on the device you made them on, or on your own computer, never on our servers/)
    assert.doesNotMatch(page, /kept on that device or on your own computer/, 'the backups sentence names "that device" with no device before it')
  })

  test('privacy page: a watch is said for both watches, by what the phone really sends it, and never as nothing kept', async () => {
    /*
     * Release day for store version 3.0.0 (12 December 2026): the page had
     * never named a watch, the Apple Watch included. What it says is held to
     * the one function that builds everything a watch is sent
     * (shared/watch-link.mjs watchState): every field it sends for a
     * picture with everything in it, and the names of everything it can be
     * handed, so a field added there later fails here until somebody has
     * read the page's sentence again.
     */
    const page = words('public/privacy.html')
    const at = page.indexOf('A watch talks only to your phone.')
    assert.ok(at > 0, 'the privacy page says nothing of a watch')
    const li = page.slice(at, page.indexOf('Nothing is sold or shared with anyone', at))
    assert.ok(li.length > 300 && li.length < 1600, 'the watch paragraph moved; this check reads it')
    assert.match(li, /an Apple Watch or a Wear OS watch/, 'both watches are not named')
    assert.match(li, /Nothing about your account or your sign-in goes to the watch/)
    assert.match(li, /None of it goes to this app’s servers\./)
    /*
     * But the app's own debug log writes down each thing a watch asks for
     * (lib/watchBridge logDebug('watch', …)), and that log goes with a report
     * the player sends: so never "the builder never sees it", which a first
     * cut said (an independent read, before it went out).
     */
    assert.match(li, /If you send a report with its log, the log notes what the watch asked for/, 'the log that goes with a report is not said')
    assert.doesNotMatch(li, /never sees it/)
    assert.match(read('mobile/src/lib/watchBridge.js'), /logDebug\('watch', cmd\.do,/, 'the phone no longer logs what a watch asks for: the page says it does')
    /* The road: Bluetooth, or Wi-Fi or cellular when apart. Google's own page says its servers carry it then; Apple's pages name no service, so none is named for Apple. */
    assert.match(li, /over Bluetooth or, when they are apart, over Wi-Fi or a cellular connection \(on a Wear OS watch, through Google’s own servers\)/, 'the road between a phone and a watch is not said')
    assert.doesNotMatch(li, /Apple’s (own )?(service|servers)/, 'an Apple service is named, and no page of Apple’s says one carries it')
    /* What a watch sends by itself: its hello (what its version knows) and its check-in while it is open (shared/watch-link.mjs WATCH_KNOWS, WATCH_HERE_MS). */
    assert.match(li, /The watch sends back what you tap and turn, and, by itself, a short note that it is open and which features its version has/)
    /* Each keeps the last picture (the Apple Watch's application context, Wear OS's data item): never "nothing is kept". */
    assert.match(li, /The phone and the watch each keep the last picture/)
    assert.doesNotMatch(li, /nothing is kept|keeps nothing|not kept|is not stored|encrypted/i, 'the page promises what nobody has checked')

    const { watchState } = await import('../shared/watch-link.mjs')
    const pic = watchState({
      preset: { number: 3, name: 'Lead' },
      label: '004',
      scene: 0,
      sceneNames: ['Clean'],
      sceneCount: 1,
      pedals: [{ id: 1, name: 'Amp', short: 'AMP', on: true, channel: 'A', channels: ['A', 'B'] }],
      tunerOn: true,
      tuning: { note: 'A', octave: 2, cents: 1 },
      linked: true,
      metronome: { on: true, bpm: 120 },
      pages: ['scenes', 'pedals', 'presets', 'tempo', 'tuner'],
      hidden: [],
      tempo: { bpm: 120, canTap: true },
      tunerStays: false,
      tunerOnUnit: true,
      quickEdit: true,
      quick: { id: 1, knobs: [{ key: 'gain', name: 'Gain', text: '5.0', at: 0.5, min: 0, max: 10 }] },
      beat: { at: 1, bpm: 120, nudge: 0 },
      at: 5
    })
    const keys = (o, pre = '') =>
      Object.entries(o).flatMap(([k, v]) =>
        v && typeof v === 'object' && !Array.isArray(v)
          ? keys(v, `${pre}${k}.`)
          : Array.isArray(v) && v[0] && typeof v[0] === 'object'
            ? keys(v[0], `${pre}${k}[].`)
            : [`${pre}${k}`]
      )
    /* Everything a watch is sent, field by field. A new field here is a new thing on a watch: read the privacy page's sentence before adding it to this list. */
    assert.deepEqual(keys(pic).sort(), [
      'at', 'canNext', 'canPrevious', 'hidden', 'linked',
      'metronome.beat.at', 'metronome.beat.bpm', 'metronome.beat.nudge', 'metronome.bpm', 'metronome.on',
      'pages',
      'pedals[].channel', 'pedals[].channels', 'pedals[].fill', 'pedals[].id', 'pedals[].ink', 'pedals[].name', 'pedals[].on', 'pedals[].short', 'pedals[].word',
      'preset.label', 'preset.name', 'preset.number',
      'quick.id', 'quick.knobs[].at', 'quick.knobs[].key', 'quick.knobs[].log', 'quick.knobs[].max', 'quick.knobs[].min', 'quick.knobs[].name', 'quick.knobs[].text', 'quick.knobs[].unit',
      'quickEdit', 'scene', 'scenes',
      'tempo.bpm', 'tempo.running', 'tempo.tap', 'tempo.why', 'tempo.wrist',
      'tuner.cents', 'tuner.inTune', 'tuner.note', 'tuner.octave', 'tuner.on', 'tuner.onUnit',
      'tunerStays', 'v'
    ], 'what a watch is sent has changed: the privacy page lists it')
    /*
     * And everything it can be handed, by name, read from its own source: an
     * optional field is sent only when it is given, so one added later and
     * left out of the picture above would pass the list of fields unseen
     * (the same read).
     */
    const src = read('shared/watch-link.mjs')
    const from = src.indexOf('export function watchState({')
    const params = src
      .slice(from + 'export function watchState({'.length, src.indexOf('} = {}) {', from))
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split(',')
      .map((p) => p.trim().split('=')[0].trim())
      .filter(Boolean)
    assert.deepEqual(params, ['preset', 'label', 'scene', 'sceneNames', 'sceneCount', 'pedals', 'tunerOn', 'tuning', 'linked', 'canPrevious', 'canNext', 'metronome', 'pages', 'hidden', 'tempo', 'tunerStays', 'tunerOnUnit', 'quickEdit', 'quick', 'beat', 'at'], 'watchState takes something new: the privacy page lists what a watch is sent')
    /* And what the page names is in it: preset, scenes, pedals, tempo, tuner, a held pedal's knobs. */
    for (const [said, field] of [
      [/the preset’s number and name/, 'preset.name'],
      [/the scene names and which scene is on/, 'scenes'],
      [/the pedals and whether each is on/, 'pedals[].on'],
      [/the tempo/, 'tempo.bpm'],
      [/the tuner’s note while the tuner is open/, 'tuner.note'],
      [/the knobs of a pedal you hold for quick edit/, 'quick.knobs[].name'],
      /* And what is not on Play (a second read, release day): the pedals' own channels and colours, the metronome, the watch's settings. */
      [/with each one’s channels and colors/, 'pedals[].channels'],
      [/with each one’s channels and colors/, 'pedals[].fill'],
      [/the metronome \(on or off, and where its beats fall\)/, 'metronome.beat.at'],
      [/the watch settings you choose on the phone, such as which pages show and in what order/, 'pages'],
      [/the watch settings you choose on the phone/, 'tunerStays'],
      /* Whether the tuner is shown on the unit alone: chosen on the phone. */
      [/the watch settings you choose on the phone/, 'tuner.onUnit']
    ]) {
      assert.match(li, said, `the page does not say ${said}`)
      assert.ok(keys(pic).includes(field), `${field} is no longer sent, and the page says it is`)
    }
    /* Nothing of the account rides in it, by name. */
    assert.doesNotMatch(JSON.stringify(keys(pic)), /account|email|user|token|session|password|purchase/i)
    /* The tuner's note only while the tuner is open, as the page says. */
    assert.equal(watchState({ tunerOn: false, tuning: { note: 'A', octave: 2, cents: 1 } }).tuner.note, '')
    const when = page.match(/last updated (\d{1,2} \w+ 2026)/)?.[1]
    assert.ok(when && Date.parse(`${when} UTC`) >= Date.parse('12 December 2026 UTC'), `the privacy page says it was last updated ${when}`)
  })

  test('walkthrough: a phone’s browser is not told the app works with a computer by USB', () => {
    const src = read('src/components/PhoneWalkthrough.jsx').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\{\s*\}/g, ' ').replace(/\s+/g, ' ')
    const at = src.indexOf("at === 'connected'")
    assert.ok(at > 0, 'the walkthrough’s last step moved; this check reads it')
    const block = src.slice(at, src.indexOf(') : null}', at))
    /* P9.demo.sub only in the computer's own window; the browser's one line otherwise. */
    const uses = block.split('{P9.demo.sub}').length - 1
    assert.equal(uses, 1, 'P9.demo.sub is drawn more than once on the last step')
    assert.match(block, /\{computer \? <p className="pw-sub">\{P9\.demo\.sub\}<\/p> : <BluetoothInApps className="pw-sub" \/>\}/, 'the computer-only sentence is drawn to a phone’s browser')
    assert.match(src, /import BluetoothInApps from '\.\/BluetoothInApps'/)
  })
}

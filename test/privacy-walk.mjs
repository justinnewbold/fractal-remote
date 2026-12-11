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
    assert.match(trial, /on the trial's last day: if the app has not connected to a unit yet and the trial was not started on an iPhone or iPad, it says a week was added to the trial; otherwise it asks how it is going/, 'the last-day email is said to add a week to a trial that never connected, iPhone or not')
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

/*
 * THE WEAR OS WATCH'S GUIDE AND ITS GOOGLE PLAY DRAFTS (W10 of the Wear OS
 * work, 11 December 2026).
 *
 * docs/wear/README.md is what Justin follows, click by click, to get the
 * watch onto Google Play, and store/google-play/wear-drafts.md is what he is
 * asked to say yes to. Both name things that live elsewhere: a workflow's
 * box, an artifact, a Play Console tick, a switch, a robot. A guide whose
 * names have drifted sends a guitarist hunting for a button that is not
 * there, so each name is held to the file that owns it. And the drafts are
 * held to Google's own limits and the house's words, so a yes to them is a
 * yes to something Play will take.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const GUIDE = 'docs/wear/README.md'
const DRAFTS = 'store/google-play/wear-drafts.md'
const flat = (s) => s.replace(/\s+/g, ' ')

/** The block of text under a heading, as store-text's fenced() reads one. */
function block(md, heading) {
  const at = md.indexOf(heading)
  if (at < 0) throw new Error(`${DRAFTS} has no "${heading}"`)
  const open = md.indexOf('```', at)
  const close = md.indexOf('```', open + 3)
  return md.slice(md.indexOf('\n', open) + 1, close).trim()
}

/** What a person reads that the house never writes: "beta", "this phone", a long dash, Google's old name. */
export function wordProblems(text, where) {
  const out = []
  if (/\bbeta\b/i.test(text)) out.push(`${where} says "beta"`)
  if (/\bthis phone\b/i.test(text)) out.push(`${where} says "this phone"`)
  if (/[—–]/.test(text)) out.push(`${where} has a long dash`)
  if (/Android Wear\b/i.test(text)) out.push(`${where} says "Android Wear", which Google refuses; it is Wear OS`)
  return out
}

export function run(test) {
  test('wear docs: the guide names what the workflow, the scripts and the switch really call it', async () => {
    const guide = read(GUIDE)
    const g = flat(guide)
    const yml = read('.github/workflows/wear.yml')

    /* The boxes on Run workflow, and the artifacts he is sent to. */
    assert.ok(/^\s{6}send:\s*$/m.test(yml) && g.includes('**send**'), 'the guide and wear.yml disagree on the send box')
    for (const art of ['wear-release-bundle', 'wear-play-screens', 'wear-screens']) {
      assert.ok(yml.includes(`name: ${art}`), `wear.yml uploads no artifact called ${art}`)
      assert.ok(g.includes(art), `the guide does not name the ${art} artifact`)
    }
    const { ARTIFACT, tickFor, TRACK, wearVersionCode } = await import('../scripts/wear-release.mjs')
    assert.equal(ARTIFACT, 'wear-release-bundle')

    /* The one tick, word for word as the run asks for it, on the robot play-text already uses. */
    const tick = tickFor({ step: 'commit' })
    assert.ok(g.includes(`**${tick}**`), `the guide does not name the tick the run asks for, "${tick}"`)
    const { LISTING_ROBOT } = await import('../scripts/play-text.mjs')
    assert.ok(g.includes(LISTING_ROBOT), 'the guide names another robot than the listing one')
    assert.equal(TRACK, 'wear:internal')
    assert.ok(g.includes('Wear OS internal testing'), 'the guide does not say where a send lands')

    /* The by-hand way is the one the run itself prints. */
    for (const step of ['Test and release → Testing → Internal testing', 'Create new release', 'Wear OS only', 'Form factors']) {
      assert.ok(g.includes(step), `the guide does not say "${step}"`)
    }
    /*
     * PLAY CONSOLE AS IT WAS FOUND ON 12 DECEMBER 2026 (his browser
     * assistant's report of sheet 1): adding Wear OS applies at once, with
     * no Manage button and no choice of track, and the page's list at the
     * top right says "Wear OS only". A step that sends him to click
     * something that is not there is a step he cannot do.
     */
    const steps = flat(guide.slice(guide.indexOf('### Once, before the first send'), guide.indexOf('### Trying it on the wrist')))
    assert.ok(!/\*\*Manage\*\*|tick \*\*Use a dedicated/.test(steps), 'the guide still sends him to a Manage button or a dedicated-track tick that Play no longer has')
    assert.ok(!/choose \*\*Wear OS\*\* at the top/.test(g), 'the guide names the list’s choice "Wear OS", and Play’s says "Wear OS only"')
    const run = read('scripts/wear-release.mjs')
    assert.ok(!/Use a dedicated release track|then Manage/.test(run), 'the run still tells him to choose a dedicated track')
    assert.ok(run.includes('choose Wear OS only'), 'the run’s by-hand way names another choice than the guide’s')
    /* The box that sends over a review in progress, by the words Run workflow shows for it, in the guide and in the run's own refusal. */
    const box = yml.match(/\n {6}over_review:\n {8}description: ([^\n(]+?)(?: for the app)? \(/)?.[1]
    assert.ok(box, 'wear.yml has no over_review box')
    assert.ok(g.includes(`**${box}**`), `the guide does not name the "${box}" box`)
    assert.ok(run.includes(`"${box}"`), 'the run’s refusal names the box by other words than Run workflow shows')
    assert.ok(read('scripts/wear-release.mjs').includes('Test and release → Testing → Internal testing'), 'the run and the guide give two ways to upload by hand')

    /* The switch, by its name, and it is still shut while the guide says his account first. */
    const features = read('mobile/src/lib/features.js')
    assert.ok(g.includes('WEAR_WATCH_FOR_EVERYONE'), 'the guide does not name the switch')
    const shut = /export const WEAR_WATCH_FOR_EVERYONE = false\b/.test(features)
    assert.equal(shut, g.includes('It is false.'), 'the guide says the switch is false and features.js disagrees, or the other way round')

    /* The secrets it names are ones the workflow reads; and the owner is never asked for a key or a new robot. */
    for (const secret of ['EXPO_SECRET', 'GOOGLE_PLAY_KEY', 'WEAR_PLAY_KEY', 'WEAR_KEYSTORE_B64', 'WEAR_KEYSTORE_PASSWORD', 'WEAR_KEY_ALIAS', 'WEAR_KEY_PASSWORD']) {
      if (g.includes(secret)) assert.ok(yml.includes(`secrets.${secret}`), `the guide names ${secret}, which wear.yml never reads`)
    }
    const his = flat(guide.slice(guide.indexOf('## What Justin does'), guide.indexOf('## What only a real watch can show')))
    assert.ok(his.length > 2000, 'the guide has no section of his steps')
    for (const never of [/keystore/i, /service account/i, /WEAR_KEYSTORE/, /WEAR_PLAY_KEY/, /keytool/i, /credentials\.json/i, /npx\b/i]) {
      assert.ok(!never.test(his), `his steps ask him for ${never}`)
    }

    /* The version code it quotes is the rule's. */
    const [, ver, code] = g.match(/(\d+\.\d+\.\d+) is (\d{9})/) ?? []
    assert.ok(ver && code, 'the guide gives no worked version code')
    const toml = read('wear/gradle/libs.versions.toml')
    const target = Number(toml.match(/^targetSdk\s*=\s*"(\d+)"/m)?.[1])
    assert.equal(Number(code), wearVersionCode({ version: ver }, target), `the guide's ${ver} is not code ${code} by the rule`)

    /* The Help row it points at is where Settings draws it. */
    const settings = read('mobile/src/screens/Settings.js')
    const help = settings.indexOf('<Group title="Help"')
    assert.ok(help > 0 && settings.indexOf('<SetupRow title={WEAR_TITLE}', help) > help, 'the Wear OS row is no longer under Help')
    const where = [...g.matchAll(/Settings → ([^→]+?) → Wear OS watch/g)].map((m) => m[1])
    assert.ok(where.length > 0, 'the guide does not say where the Wear OS row is')
    assert.deepEqual([...new Set(where)], ['Help'], 'the guide puts the Wear OS row somewhere else than Help')

    assert.deepEqual(wordProblems(guide, GUIDE), [])
  })

  test('wear docs: the Play drafts are what Google takes, and the live listing is untouched by them', async () => {
    const md = read(DRAFTS)
    const { readRepo, problems, LIMITS } = await import('../scripts/play-text.mjs')

    /* The drafts file is not a language: play-text still reads en-US alone. */
    const repo = readRepo()
    assert.deepEqual(Object.keys(repo), ['en-US'], 'the drafts are read as a language of the listing')

    /* The Description line names Wear OS and, put in, keeps the Description within Google's limit and the house's rules. */
    const line = block(md, '### Description: one line for WHAT IT DOES')
    assert.ok(line.startsWith('• ') && !line.includes('\n'), 'the Description line is not one bullet')
    assert.ok(/\bWear OS\b/.test(line), 'the Description line does not say Wear OS')
    const full = repo['en-US'].fullDescription
    assert.ok(!full.includes(line), 'the live Description already has the Wear OS line: this draft is out of date')
    const at = full.indexOf('WHAT IT DOES')
    const end = full.indexOf('\n\n', at)
    assert.ok(at > 0 && end > at, 'the live Description has no WHAT IT DOES list to add the line to')
    const withIt = `${full.slice(0, end)}\n${line}${full.slice(end)}`
    assert.ok([...withIt].length <= LIMITS.fullDescription, `with the line, the Description is ${[...withIt].length} characters`)
    assert.deepEqual(problems({ ...repo['en-US'], fullDescription: withIt }), [], 'with the line, play-text would refuse the Description')

    /* The review paragraph: the watch's pages as the phone's own help names them, and the demo's buttons as the app words them. */
    const access = block(md, '### App access: a paragraph for the review')
    const bridge = read('mobile/src/lib/watchBridge.js')
    const pages = bridge.match(/WEAR_HOW_PAGES_TEMPO = '[^']*pages: ([^.']+)\./)?.[1]
    assert.ok(pages, 'watchBridge has no Wear OS line naming the pages')
    assert.ok(access.includes(pages), `the review note does not name the pages as the phone does: "${pages}"`)
    const onboarding = read('shared/onboarding.mjs')
    for (const button of ['Get started', 'Got it', 'Start free demo', 'Let’s go']) {
      assert.ok(access.includes(button), `the review note does not say ${button}`)
      assert.ok(onboarding.includes(`'${button}'`), `the walkthrough has no button "${button}" any more`)
    }
    assert.ok(/Android phone/.test(access) && /iPhone/.test(access), 'the review note does not say it wants an Android phone')

    /* The release notes fit Play's box. */
    const notes = block(md, '### Release notes for the Wear OS track')
    const { NOTES_MOST } = await import('../scripts/wear-release.mjs')
    assert.ok([...notes].length <= NOTES_MOST, `the release notes are ${[...notes].length} characters`)

    for (const [name, text] of [['the Description line', line], ['the review note', access], ['the release notes', notes]]) {
      assert.deepEqual(wordProblems(text, name), [])
      assert.ok(!/\bVP4\b/.test(text), `${name} names the VP4`)
    }
    assert.deepEqual(wordProblems(md, DRAFTS), [])
  })
}

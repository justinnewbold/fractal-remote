/**
 * THE 3.0.0 STORE TEXTS (drafted 11 December 2026, from the 3.0.0 review).
 *
 * store/app-store/3.0.0.json is what the store-text workflow writes to App
 * Store Connect on Justin's word (scripts/store-release.mjs), and
 * docs/app-store.md's "3.0.0" section is the record of it, with Google
 * Play's texts beside it. Held here:
 *
 *   - the file has the shape the script reads, and nothing for Apple names
 *     a VP4, Android, Google, Wear OS, a beta, "official", or a mark left
 *     for the final review;
 *   - the notes, run through the script's own steps from 1.90.0's notes as
 *     submitted (then 2.0.0's file, 2.3.5's and this one), change every
 *     line they mean to, keep the independent-app card and "close the app
 *     and open it again" out (gone from main since 2.4.5, and the 3.0.0
 *     build is made from main), come to the block written in docs/app-store.md
 *     word for word, and stay inside Apple's 4000 bytes;
 *   - Google's release notes fit Play's 500 and name no Apple device, and
 *     App access has no card step;
 *   - every "[CHECK AT THE FINAL REVIEW]" is in the 3.0.0 section, which
 *     opens on the list of them.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const MARK = '[CHECK AT THE FINAL REVIEW]'

/** The first fenced block after a heading in docs/app-store.md. */
function fenced(doc, heading, from = 0) {
  const at = doc.indexOf(heading, from)
  assert.ok(at > -1, `docs/app-store.md has no "${heading}"`)
  const start = doc.indexOf('```\n', at) + 4
  return doc.slice(start, doc.indexOf('\n```', start))
}

export function run(test) {
  test('3.0.0 for Apple: the file has the shape the store job reads, and nothing in it is for Android, a VP4 or the final review', () => {
    const plan = JSON.parse(read('store/app-store/3.0.0.json'))
    const shape = JSON.parse(read('store/app-store/2.3.5.json'))
    assert.deepEqual(Object.keys(plan).sort(), Object.keys(shape).sort(), 'the 3.0.0 file has other keys than the one before it')
    assert.equal(plan.version, '3.0.0')
    assert.deepEqual(plan.description, [], 'the job would write the Description, which is his (docs/app-store.md offers the swaps)')
    for (const pair of plan.notes) assert.ok(Array.isArray(pair) && pair.length === 2 && pair.every((s) => typeof s === 'string' && s), 'a notes swap is not a pair of sentences')
    /* No deletion and no trim: the job's "already" for those is the old side gone (REVIEW 2.7). */
    for (const [from, to] of plan.notes) assert.ok(to !== '' && !from.includes(to), `a deletion or a trim among 3.0.0's swaps: "${from.slice(0, 40)}…"`)
    assert.match(plan.notesNew, /^New since 2\.0\.0:\n•/, 'the New block is not headed "New since 2.0.0"')
    const apple = [plan.whatsNew, plan.notesNew, plan.testedOn, ...plan.notes.flat()]
    for (const t of apple) {
      assert.doesNotMatch(t, /VP4|\bbeta\b|official|certified|endorsed/i, 'a word Apple is never sent')
      assert.doesNotMatch(t, /Android|Google|Wear OS|Pixel|\bfold(ing)? phone/i, 'Apple is sent another platform')
      assert.doesNotMatch(t, /\[CHECK/, 'a mark for the final review would go to Apple')
      if (t !== plan.testedOn) assert.doesNotMatch(t, /\btried\b|\btested\b|not seen/i, 'Apple is told what was tried')
    }
    assert.ok([...plan.whatsNew].length <= 4000)
    assert.ok(plan.build === '[build number]' || /^\d+$/.test(plan.build), 'the build is neither a number nor its placeholder')
    /* The independent-app card is not in a build from main, and the review's line about TONE3000 in the demo is in the New block. */
    assert.match(plan.notesNew, /Settings, TONE3000: in the demo it signs in and searches \(a free TONE3000 account\); Preview and Get need a unit with a NAM block\./)
  })

  test('3.0.0 for Apple: the notes run through the store job from 1.90.0’s come out as docs/app-store.md has them, with no card and inside 4000 bytes', async () => {
    const { newNotes } = await import('../scripts/store-release.mjs')
    const doc = read('docs/app-store.md')
    /* Four links of the shape they went with, as test/limits.mjs measures them. */
    const link = (i) => `https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz01234${i}/view?usp=sharing`
    const holders = /\[(FM3|presets|account deletion|Bluetooth) video link\]/g
    let text = fenced(doc, '### Notes for App Review, 1.90.0')
    const kept = [...text.matchAll(holders)].map((m) => m[0])
    assert.equal(kept.length, 4)
    text = text.replace(holders, (m) => link(kept.indexOf(m)))
    for (const v of ['2.0.0', '2.3.5', '3.0.0']) {
      const r = newNotes(text, JSON.parse(read(`store/app-store/${v}.json`)))
      assert.deepEqual(r.bad, [], `${v}'s swaps do not find their lines`)
      if (v === '3.0.0') {
        assert.ok(r.report.filter((l) => / changed$/.test(l)).length === r.report.length, `3.0.0 leaves a line as it was: ${r.report.join('; ')}`)
        assert.ok(Buffer.byteLength(r.text) <= 4000, 'the 3.0.0 notes are over Apple’s 4000 bytes')
      }
      text = r.text
    }
    assert.doesNotMatch(text, /independent-app card|close the app fully|New in 2\.3\.5|New in 2\.0\.0|Axe-Fx III only/, 'a line true only of an older build is still in the notes')
    assert.doesNotMatch(text, /VP4/)
    const shown = kept.reduce((t, h, i) => t.replace(link(i), h), text)
    assert.equal(shown, fenced(doc, '### Notes for App Review, 3.0.0'), 'docs/app-store.md does not show the 3.0.0 notes the job would write')
    /* The size said in the section is the size measured. */
    assert.ok(doc.includes(`They are ${[...text].length.toLocaleString('en-US')} characters\n(${Buffer.byteLength(text).toLocaleString('en-US')} bytes)`), 'the size docs/app-store.md gives the 3.0.0 notes is not theirs')
    /* And What's New there is the file's, word for word. */
    assert.equal(fenced(doc, '### What\'s New in This Version, 3.0.0'), JSON.parse(read('store/app-store/3.0.0.json')).whatsNew)
  })

  test('3.0.0 for Google: the release notes fit Play’s 500 and name no Apple device, App access has no card step, and the watch’s steps are not public', () => {
    const doc = read('docs/app-store.md')
    const at = doc.indexOf('## 3.0.0:')
    const notes = fenced(doc, '### Google Play release notes, 3.0.0', at)
    assert.ok([...notes].length <= 500, `Google Play's release notes are ${[...notes].length} characters`)
    assert.doesNotMatch(notes, /iPhone|iPad|Apple|App Store|TestFlight|review login|sign in with/i)
    const access = fenced(doc, '### Google Play App access, 3.0.0', at)
    assert.doesNotMatch(access, /independent|"OK"/i, 'App access still starts with the card that is gone')
    assert.doesNotMatch(access, /does not (save|move)|Axe-Fx III only|on an Axe-Fx III only/, 'App access says an old limit')
    assert.match(access, /Nearby devices \(Location on Android 11 and older/, 'App access lost the sentence on Nearby devices and Location')
    assert.doesNotMatch(access, /\[[^\]]*(password|login)[^\]]*\]|@/i, 'App access carries a login')
  })

  test('3.0.0: every mark for the final review is in its section, which opens on the list of them', () => {
    const doc = read('docs/app-store.md')
    const at = doc.indexOf('## 3.0.0:')
    const end = doc.indexOf('\n## ', at + 1)
    assert.ok(at > -1 && end > at)
    const section = doc.slice(at, end)
    const marks = doc.split(MARK).length - 1
    assert.ok(marks > 1 && section.split(MARK).length - 1 === marks, 'a final-review mark is outside the 3.0.0 section')
    assert.ok(section.indexOf(MARK) < section.indexOf('### '), 'the section does not open on the list of its marks')
    assert.doesNotMatch(read('store/app-store/3.0.0.json'), /\[CHECK/)
  })
}

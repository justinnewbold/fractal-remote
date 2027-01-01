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
 *   - every "[CHECK AT THE FINAL REVIEW]" still left is in the 3.0.0
 *     section, which opens on the list of them.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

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

  test('the store job refuses a placeholder left in a text for Apple, and names it', async () => {
    const { placeholders } = await import('../scripts/store-release.mjs')
    const plan = JSON.parse(read('store/app-store/3.0.0.json'))
    /* As drafted, before its build: the build number and the Tested on line are still placeholders, and both are found. */
    const left = placeholders(plan)
    if (plan.build === '[build number]') assert.ok(left.includes('build: [build number]'))
    if (/\[/.test(plan.testedOn)) assert.ok(left.some((l) => l.startsWith('testedOn: [')), 'a bracket in the Tested on line is not seen')
    /* Filled in, nothing is found: a real line has no brackets. */
    const filled = { ...plan, build: '35', testedOn: 'Tested on: iPhone 17 Pro Max, iOS 27.2.1; Apple Watch Ultra 2, watchOS 27.2.' }
    assert.deepEqual(placeholders(filled), [])
    /* And one anywhere else that goes to Apple is found too. */
    assert.deepEqual(placeholders({ ...filled, whatsNew: 'New: [to write]' }), ['whatsNew: [to write]'])
    assert.deepEqual(placeholders({ ...filled, notes: [['old', 'new [link]']] }), ['notes: [link]'])
    assert.deepEqual(placeholders({ ...filled, build: 'next' }), [], 'a build that is no number is the build lookup’s to refuse, not a placeholder')
    /* Write it stops on one before anything is asked of Apple; without it the run only says so. */
    const code = read('scripts/store-release.mjs')
    const at = code.indexOf('const left = placeholders(plan)')
    assert.ok(at > 0 && at < code.indexOf('ASC_KEY_ID'), 'the placeholders are looked for after Apple has been asked something')
    assert.match(code, /if \(left\.length && apply\) throw new Error\(/)
  })

  test('the store job gives a version still in preparation the new number, where the new one is not there yet', async () => {
    const { toRenumber } = await import('../scripts/store-release.mjs')
    const v = (versionString, appVersionState, id = versionString) => ({ id, attributes: { versionString, appVersionState } })
    const live = v('2.0.0', 'READY_FOR_DISTRIBUTION')
    const draft = v('2.3.5', 'PREPARE_FOR_SUBMISSION')
    assert.equal(toRenumber([draft, live], '3.0.0'), draft, 'the unsent 2.3.5 is not the one 3.0.0 takes over')
    assert.equal(toRenumber([v('3.0.0', 'PREPARE_FOR_SUBMISSION'), live], '3.0.0'), null, 'a version already at the new number was renumbered')
    assert.equal(toRenumber([live], '3.0.0'), null, 'with nothing in preparation a version is made, not renumbered')
    assert.equal(toRenumber([v('2.3.5', 'WAITING_FOR_REVIEW'), live], '3.0.0'), null, 'a version sent for review was renumbered')
    assert.equal(toRenumber([v('2.3.5', 'REJECTED'), live], '3.0.0')?.attributes.versionString, '2.3.5')
    /* The older name for the state is read too. */
    assert.equal(toRenumber([{ id: 'x', attributes: { versionString: '2.3.5', appStoreState: 'PREPARE_FOR_SUBMISSION' } }], '3.0.0')?.id, 'x')
    /* It is a rename of that one version, never a second version made beside it. */
    const code = read('scripts/store-release.mjs')
    assert.match(code, /const other = mine \? null : toRenumber\(versions, version\)\n  if \(other\) \{[\s\S]{0,500}method: 'PATCH',\n\s+body: JSON\.stringify\(\{ data: \{ type: 'appStoreVersions', id: other\.id, attributes: \{ versionString: version \} \} \}\)/)
    assert.match(code, /\} else if \(!mine\) \{\n    say\('made', `version \$\{version\}`\)/)
  })

  test('3.0.0: every mark for the final review is in its section, which opens on the list of them', () => {
    const doc = read('docs/app-store.md')
    const at = doc.indexOf('## 3.0.0:')
    const end = doc.indexOf('\n## ', at + 1)
    assert.ok(at > -1 && end > at)
    const section = doc.slice(at, end)
    /*
     * Any number of them, none included: the final review (11 December
     * 2026) settled three and left three for his answers and for build day,
     * and each goes as its answer comes. What is held is that none strays
     * outside the section, and that while any is left the section still
     * opens on the list of them.
     */
    const marks = doc.split(MARK).length - 1
    assert.equal(section.split(MARK).length - 1, marks, 'a final-review mark is outside the 3.0.0 section')
    if (marks > 0) assert.ok(section.indexOf(MARK) < section.indexOf('### '), 'the section does not open on the list of its marks')
    assert.doesNotMatch(read('store/app-store/3.0.0.json'), /\[CHECK/)
  })

  test('sheet 2 for Play Console carries Google’s two 3.0.0 texts word for word, and never a button that sends a release out by itself', () => {
    /*
     * docs/play-console/sheet-2-release.txt is handed to a browser
     * assistant, which pastes what is between its rows of equals signs
     * into Play Console. The record of those two texts is docs/app-store.md.
     * A sheet that drifts from the record puts words nobody reviewed in
     * front of Google, so the two are held to each other here.
     */
    const doc = read('docs/app-store.md')
    const sheet = read('docs/play-console/sheet-2-release.txt')
    const at = doc.indexOf('## 3.0.0:')
    const between = (name) => {
      const open = `==================== ${name}: COPY FROM THE NEXT LINE ====================\n`
      const close = `\n==================== ${name}: STOP AT THE LINE ABOVE ====================`
      assert.equal(sheet.split(open).length, 2, `the sheet has ${name} opened once`)
      const start = sheet.indexOf(open) + open.length
      const end = sheet.indexOf(close, start)
      assert.ok(end > start, `the sheet never closes ${name}`)
      return sheet.slice(start, end)
    }
    const notes = between('RELEASE NOTES')
    assert.equal(notes, fenced(doc, '### Google Play release notes, 3.0.0', at))
    assert.ok([...notes].length <= 500, 'the release notes are over Play’s 500 characters')
    const access = between('APP ACCESS NOTE')
    assert.equal(access, fenced(doc, '### Google Play App access, 3.0.0', at))
    /* The one thing the assistant fills in is the link, taken from what is there now. */
    assert.equal(access.split('[Bluetooth video link]').length, 2, 'the note has one place for the video link')
    assert.doesNotMatch(access, /https?:\/\//, 'a link is written into the sheet')
    /*
     * Managed publishing stays off, so a release that is rolled out or
     * published goes to Google at once: the sheet saves, and sends once,
     * from Publishing overview. Each of these has to be named as a button
     * NOT to click.
     */
    const never = sheet.split('\n').find((line) => line.startsWith('3. Do NOT click any of these, anywhere:'))
    assert.ok(never, 'the sheet has lost its list of buttons never to click')
    /*
     * Every one of them, not a sample: a second read found the first cut of
     * this check held seven of the twenty, so the rule could have lost
     * "Remove changes from review" or "Discard release" unseen, and those
     * change what is already with Google.
     */
    const NEVER = [
      'Publish', 'Save and publish', 'Start rollout', 'Start rollout to Production', 'Save as draft', 'Save for later',
      'Promote release', 'Upload', 'Remove changes from review', 'Halt rollout', 'Pause track', 'Resume track',
      'Create track', 'Create closed testing track', 'Opt in', 'Opt out', 'Unpublish', 'Delete', 'Discard release'
    ]
    const list = never.slice(never.indexOf(':') + 1, never.indexOf(', or anything about'))
    assert.deepEqual([...list.matchAll(/"([^"]+)"/g)].map((m) => m[1]), NEVER, 'the list of buttons never to click has changed')
    assert.match(never, /or anything about Wear OS, a form factor or a testing track\./)
    /*
     * And it starts nothing while something else is waiting to be sent:
     * Play sends that whole list together, so the release and the note
     * would sit saved and unsendable beside it (the same read).
     */
    const job1 = sheet.slice(sheet.indexOf('JOB 1.'), sheet.indexOf('JOB 2.'))
    assert.match(job1, /If Managed publishing is ON: STOP THE WHOLE SHEET here/)
    assert.match(job1, /If "Changes not yet sent for review" is NOT empty: STOP THE WHOLE SHEET here/)
    /* No report quotes a word out of the private note. */
    assert.doesNotMatch(sheet, /cut off after the word/)
    /* And the one button a job does press on a release is the plain Save. */
    assert.match(sheet, /Click the button that reads exactly "Save" \(or "Save changes"\)\. Never "Save as draft"/)
    /* Nothing private is in it: no address to sign in with, and the phone's paused testing track is left alone. */
    assert.doesNotMatch(sheet, /@[a-z0-9-]+\.[a-z]{2,}/i, 'an email address is in the sheet')
    assert.match(sheet, /the internal testing track is paused: leave it exactly as it is/)
  })

  /* THE NEXT ONE, 3.0.80 (built 29 December 2026): its drafts by the same steps, from 3.0.0's notes. */
  test('3.0.80’s texts: the store job turns 3.0.0’s notes into what docs/app-store.md has, inside Apple’s size, with nothing in them for another platform', async () => {
    const { newNotes, swap } = await import('../scripts/store-release.mjs')
    const doc = read('docs/app-store.md')
    const at = doc.indexOf('## 3.0.80:')
    assert.ok(at > -1)
    const plan = JSON.parse(read('store/app-store/3.0.80.json'))
    assert.deepEqual(Object.keys(plan).sort(), Object.keys(JSON.parse(read('store/app-store/3.0.0.json'))).sort())
    assert.deepEqual([plan.version, plan.build, plan.description.length], ['3.0.80', '36', 2])
    /* The Description that is live, with the VP4 among the units and in the trademark line and nothing else of it touched ("Definitely add that it's a supported device, just like everything else", 17 December 2026). */
    const live = read('store/app-store/2.0.0-description.txt').trim()
    let next = live
    for (const pair of plan.description) {
      const s = swap(next, pair)
      assert.equal(s.did, 'changed')
      next = s.text
    }
    const was = live.split('\n')
    assert.deepEqual(next.split('\n').filter((l, i) => l !== was[i]).map((l) => l.match(/VP4/g)?.length), [1, 1])
    for (const line of ['FM3, FM9, Axe-Fx III, AM4 and VP4.', '“Fractal Audio”, “Axe-Fx”, “FM3”, “FM9”, “AM4” and “VP4” are trademarks of Fractal Audio Systems, LLC, used here only to say which hardware this app works with.']) assert.ok(next.includes(line) && doc.includes(line))
    assert.ok([...next].length <= 4000)
    const r = newNotes(fenced(doc, '### Notes for App Review, 3.0.0'), plan)
    assert.deepEqual(r.bad, [])
    assert.ok(r.report.every((l) => / changed$/.test(l)), r.report.join('; '))
    assert.equal(r.text, fenced(doc, '### Notes for App Review, 3.0.80', at))
    /* Room for the four links in place of their names. */
    assert.ok(Buffer.byteLength(r.text) + 4 * 70 <= 4000)
    assert.equal(fenced(doc, '### What\'s New in This Version, 3.0.80', at), plan.whatsNew)
    for (const t of [plan.whatsNew, plan.notesNew]) assert.doesNotMatch(t, /VP4|\bbeta\b|official|certified|endorsed|Android|Google|Wear OS|Pixel|\btested\b|\btried\b/i)
    /* What the review pop-up is said to do is what it does (lib/review-rules). */
    const { DAYS_BEFORE, ASK_AGAIN_DAYS } = await import('../mobile/src/lib/review-rules.js')
    assert.deepEqual([DAYS_BEFORE, ASK_AGAIN_DAYS], [4, 120])
    assert.match(plan.notesNew, /after a saved preset .* four different days, and no more than every 120 days\. Never in the demo\./)
    const play = fenced(doc, '### Google Play release notes, 3.0.80', at)
    assert.ok([...play].length <= 500, `${[...play].length} characters`)
    assert.doesNotMatch(play, /iPhone|iPad|Apple|App Store|TestFlight/i)
  })

  test('sheet 5 for Play Console carries Google’s 3.0.80 texts word for word, swaps the build, fills in no form and sends once', () => {
    const doc = read('docs/app-store.md')
    const at = doc.indexOf('## 3.0.80:')
    const sheet = read('docs/play-console/sheet-5-release.txt')
    const between = (name) => {
      const open = `==================== ${name}: COPY FROM THE NEXT LINE ====================\n`
      assert.equal(sheet.split(open).length, 2, `the sheet has ${name} opened once`)
      const start = sheet.indexOf(open) + open.length
      const end = sheet.indexOf(`\n==================== ${name}: STOP AT THE LINE ABOVE ====================`, start)
      assert.ok(end > start, `the sheet never closes ${name}`)
      return sheet.slice(start, end)
    }
    assert.equal(between('RELEASE NOTES'), fenced(doc, '### Google Play release notes, 3.0.80', at))
    const access = between('APP ACCESS NOTE')
    assert.equal(access, fenced(doc, '### Google Play App access, 3.0.80', at))
    assert.equal(access.split('[Bluetooth video link]').length, 2)
    assert.doesNotMatch(sheet, /https?:\/\/\w|@[a-z0-9-]+\.[a-z]{2,}/i, 'a link or an address is in the sheet')
    /*
     * The watch with the phone locked is on the shelf (30 December 2026), so
     * Google is told of no service and no player is promised it, for as long
     * as it is there; and the sheet fills in no form for one.
     */
    if (existsSync(new URL('../docs/shelf/wear-wakes.patch', import.meta.url))) {
      assert.doesNotMatch(between('RELEASE NOTES') + access, /Foreground service|works with the phone locked/i)
      assert.match(access, /Keep the phone unlocked, with Play on its screen/)
      assert.match(sheet, /one about "Foreground Service permissions" included: do not open or fill in any form\. STOP THIS JOB/)
    }
    /* The build is his link, never one in the repository; 19 comes out of the draft and 20 goes in. */
    assert.match(sheet, /If he has not given you that link, STOP and ask him for it\./)
    assert.match(sheet, /4\. Remove version code 19 from this draft: .* nothing on any other row\./)
    assert.match(sheet, /6\. It should show version code 20 and version name 3\.0\.80, and version code 19 must not be in the draft any more\./)
    assert.deepEqual([...sheet.matchAll(/^JOB (\d)\./gm)].map((m) => m[1]), ['1', '2', '3', '4'])
    /* Sheet 2's list of buttons never to click, and the one more this sheet has no use for; its Upload is allowed in one job, for one file. */
    const never = (s) => [...s.split('\n').find((l) => l.startsWith('3. Do NOT click any of these, anywhere:')).split(', or anything about')[0].matchAll(/"([^"]+)"/g)].map((m) => m[1])
    assert.deepEqual(never(sheet).filter((b) => b !== 'Create new release'), never(read('docs/play-console/sheet-2-release.txt')).filter((b) => b !== 'Upload'))
    assert.match(sheet, /"Upload" only in Job 2\. "Send for review" only in Job 4\./)
    assert.match(sheet, /5\. Do not upload any file or picture, except the one \.aab file in Job 2\./)
    assert.match(sheet, /If "Changes not yet sent for review" is NOT empty: STOP THE WHOLE SHEET here/)
  })

  test('sheet 6 for Play Console changes the reviewer note alone, in the one set that is named, and only once 3.0.80 is approved', () => {
    const doc = read('docs/app-store.md')
    const sheet = read('docs/play-console/sheet-6-reviewer-note.txt')
    const row = (words) => `==================== APP ACCESS NOTE: ${words} ====================`
    const note = sheet.split(`${row('COPY FROM THE NEXT LINE')}\n`)[1].split(`\n${row('STOP AT THE LINE ABOVE')}`)[0]
    /* The note Google has holds no link (GrokBot, 31 December 2026), and it approved 3.0.80 so: the sentence about the video is left out, and nothing in square brackets with it. */
    const video = ' A video of Bluetooth on a real AM4: [Bluetooth video link]'
    const whole = fenced(doc, '### Google Play App access, 3.0.80', doc.indexOf('## 3.0.80:'))
    assert.equal(whole.split(video).length, 2)
    assert.equal(note, whole.replace(video, ''))
    assert.doesNotMatch(note, /[[\]]|\bvideo\b/i)
    assert.doesNotMatch(sheet, /https?:\/\/\w|@[a-z0-9-]+\.[a-z]{2,}/i, 'a link or an address is in the sheet')
    /* The one button that keeps a change reads "Add" in that editor: allowed there, once, and the sets are counted again after it. */
    assert.match(sheet, /One button that reads only "Add" is allowed, once: in Job 2, step 8, inside the editor of "Full version \(review account\)"\./)
    assert.match(sheet, /\n8\. Click the button that keeps your change on this set\. .*"Add" is the one\..*\n9\. Look at the list of sets again\. It must have the SAME sets as in step 1/)
    assert.match(sheet, /^USE THIS SHEET ONLY AFTER GOOGLE HAS APPROVED ANDROID 3\.0\.80\./m)
    assert.match(sheet, /If it is not, or it still says "In review": STOP THE WHOLE SHEET/)
    assert.match(sheet, /One of them must be "Full version \(review account\)"\..*\n2\. Do NOT open or change any other set\./)
    assert.deepEqual([...sheet.matchAll(/^JOB (\d)\./gm)].map((m) => m[1]), ['1', '2', '3'])
  })
}

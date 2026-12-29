import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

/*
 * SENDING A VERSION TO APPLE'S REVIEW (scripts/store-submit.mjs), run whole
 * against a pretend App Store Connect.
 *
 * "Also, can you submit the iOS to review so that will release automatically
 * once it's done being checked by Apple?" (Justin, 29 December 2026.) What it
 * must never do: send anything unticked, send a version that is not ready or
 * a second time, or put the review notes in a public log.
 */
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

const PLAN = { version: '3.0.80', build: '36', whatsNew: '• New.', notesNew: 'New since 3.0.0:\n• A thing.', testedOn: 'Tested on: iPhone 17 Pro Max, iOS 27.3.', notes: [], description: [] }
const NOTES = `Hello.\n\n${PLAN.notesNew}\n\n${PLAN.testedOn}\n\nVideo: https://example.com/private Password: Hunter2`

/** App Store Connect, as far as this job sees it. `over` changes what is there. */
function apple(over = {}) {
  const v = { id: 'v1', attributes: { versionString: '3.0.80', appVersionState: 'PREPARE_FOR_SUBMISSION', releaseType: 'MANUAL', ...over.version } }
  const at = {
    build: { id: 'b1', attributes: { version: '36', processingState: 'VALID', expired: false, usesNonExemptEncryption: false, ...over.build } },
    whatsNew: over.whatsNew ?? PLAN.whatsNew,
    notes: over.notes ?? NOTES,
    open: over.open ?? [],
    items: over.items ?? [],
    calls: []
  }
  const asc = async (path, init = {}) => {
    const method = init.method ?? 'GET'
    const body = init.body ? JSON.parse(init.body).data : null
    if (method !== 'GET') at.calls.push([method, path, body])
    const p = path.split('?')[0]
    if (method === 'GET') {
      if (/\/appStoreVersions$/.test(p)) return { data: over.none ? [] : [v, { id: 'v0', attributes: { versionString: '3.0.0', appVersionState: 'READY_FOR_DISTRIBUTION' } }] }
      if (p === '/v1/betaTesters') return { data: [{ attributes: { firstName: 'Somebody', appDevices: [{ model: 'iPhone 17 Pro Max', platform: 'IOS', osVersion: '27.3', appBuildVersion: '3.0.80 (36)' }, { model: 'iPhone 12', platform: 'IOS', osVersion: '26.1', appBuildVersion: '3.0.0 (35)' }] } }] }
      if (p === '/v1/appStoreVersions/v1/build') return over.noBuild ? { data: null } : { data: at.build }
      if (p === '/v1/appStoreVersions/v1/appStoreVersionLocalizations') return { data: [{ id: 'l1', attributes: { locale: 'en-US', whatsNew: at.whatsNew } }] }
      if (p === '/v1/appStoreVersions/v1/appStoreReviewDetail') {
        assert.match(path, /\?fields\[appStoreReviewDetails\]=notes$/, 'the review account is asked for')
        return { data: { id: 'd1', attributes: { notes: at.notes } } }
      }
      if (p === '/v1/reviewSubmissions') return { data: at.open }
      if (/^\/v1\/reviewSubmissions\/[^/]+\/items$/.test(p)) return { data: at.items }
      if (p === '/v1/appStoreVersions/v1') return { data: v }
    }
    if (method === 'PATCH' && p === '/v1/appStoreVersions/v1') return Object.assign(v.attributes, body.attributes) && { data: v }
    if (method === 'POST' && p === '/v1/reviewSubmissions') return { data: { id: 's-new', attributes: { state: 'READY_FOR_REVIEW' } } }
    if (method === 'POST' && p === '/v1/reviewSubmissionItems') return { data: { id: 'i-new' } }
    if (method === 'PATCH' && /^\/v1\/reviewSubmissions\//.test(p)) {
      if (body.attributes.submitted && !over.stuck) v.attributes.appVersionState = 'WAITING_FOR_REVIEW'
      return { data: { id: p.split('/').pop() } }
    }
    throw new Error(`nothing answers ${method} ${path}`)
  }
  return { asc, at, v }
}

async function run_(over, apply, plan = PLAN) {
  const { submit } = await import('../scripts/store-submit.mjs')
  const a = apple(over)
  const said = []
  let end, err
  try {
    end = await submit({ asc: a.asc, plan, version: '3.0.80', apply, say: (s) => said.push(s), wait: async () => {} })
  } catch (e) {
    err = e.message
  }
  const log = said.join('\n') + (err ?? '')
  assert.doesNotMatch(log, /Hunter2|example\.com|Somebody|A thing/, 'the notes or a tester’s name reached the public log')
  return { ...a, end, err, log, writes: a.at.calls.map(([m, p]) => `${m} ${p}`) }
}

export function run(test) {
  test('to Apple’s review: unticked nothing is written, and it says what is ready', async () => {
    const r = await run_({}, false)
    assert.deepEqual([r.end, r.writes], ['ready', []])
    assert.match(r.log, /3\.0\.80 was NOT sent/)
    assert.match(r.log, /release: MANUAL, changed to AFTER_APPROVAL/)
    assert.match(r.log, /TestFlight has build 36 on: iPhone 17 Pro Max, IOS 27\.3$/m)
  })

  test('to Apple’s review: sent once, with that version alone on it, set to release itself first, and read back', async () => {
    const r = await run_({}, true)
    assert.equal(r.err, undefined)
    assert.equal(r.end, 'sent')
    assert.deepEqual(r.writes, ['PATCH /v1/appStoreVersions/v1', 'POST /v1/reviewSubmissions', 'POST /v1/reviewSubmissionItems', 'PATCH /v1/reviewSubmissions/s-new'])
    const [release, made, item, send] = r.at.calls.map(([, , b]) => b)
    assert.deepEqual(release.attributes, { releaseType: 'AFTER_APPROVAL' })
    assert.deepEqual([made.attributes, made.relationships.app.data.type], [{ platform: 'IOS' }, 'apps'])
    assert.deepEqual([item.relationships.appStoreVersion.data.id, item.relationships.reviewSubmission.data.id], ['v1', 's-new'])
    assert.deepEqual(send.attributes, { submitted: true })
    assert.match(r.log, /SENT: 3\.0\.80 is WAITING_FOR_REVIEW, and releases by itself once approved\./)
  })

  test('to Apple’s review: a draft submission left open is used, and nothing is put on it twice', async () => {
    const open = [{ id: 's-old', attributes: { state: 'READY_FOR_REVIEW' } }]
    const empty = await run_({ open, version: { releaseType: 'AFTER_APPROVAL' } }, true)
    assert.deepEqual([empty.end, empty.writes], ['sent', ['POST /v1/reviewSubmissionItems', 'PATCH /v1/reviewSubmissions/s-old']])
    const on = await run_({ open, items: [{ relationships: { appStoreVersion: { data: { id: 'v1' } } } }] }, true)
    assert.deepEqual([on.end, on.writes], ['sent', ['PATCH /v1/appStoreVersions/v1', 'PATCH /v1/reviewSubmissions/s-old']])
    for (const data of [{ id: 'v-other' }, null]) {
      const other = await run_({ open, items: [{ relationships: { appStoreVersion: { data } } }] }, true)
      assert.deepEqual([other.end, other.writes], [undefined, []])
      assert.match(other.log, /something else on it/)
    }
  })

  test('to Apple’s review: anything not ready stops it before one write, and says what', async () => {
    for (const [over, why, plan] of [
      [{ none: true }, /no version 3\.0\.80 yet/],
      [{ noBuild: true }, /no build is attached/],
      [{ build: { version: '35' } }, /the build on it is 35, not 36/],
      [{ build: { processingState: 'PROCESSING' } }, /its build is PROCESSING/],
      [{ build: { expired: true } }, /expired/],
      [{ build: { usesNonExemptEncryption: null } }, /encryption/],
      [{ whatsNew: 'old words' }, /What's New \(en-US\) is not the one/],
      [{ notes: PLAN.testedOn }, /New since block/],
      [{ notes: PLAN.notesNew }, /Tested on line/],
      [{ version: { appVersionState: 'SOMETHING_NEW' } }, /is SOMETHING_NEW/],
      [{ open: [{ id: 's', attributes: { state: 'IN_REVIEW' } }] }, /already has a submission for this app \(IN_REVIEW\)/],
      [{ open: [{ id: 's', attributes: { state: 'UNRESOLVED_ISSUES' } }] }, /UNRESOLVED_ISSUES/],
      [{}, /a placeholder is still in the texts/, { ...PLAN, testedOn: 'Tested on: iPhone, iOS [version].' }]
    ]) {
      const dry = await run_(over, false, plan)
      assert.deepEqual([dry.end, dry.writes], ['stopped', []])
      assert.match(dry.log, why)
      const go = await run_(over, true, plan)
      assert.deepEqual([go.end, go.writes], [undefined, []], `sent all the same: ${why}`)
      assert.match(go.err, /^not sent: \d+ in the way$/)
    }
  })

  test('to Apple’s review: a version Apple already has is left alone, and one it does not own up to is not called sent', async () => {
    for (const appVersionState of ['WAITING_FOR_REVIEW', 'IN_REVIEW', 'READY_FOR_DISTRIBUTION']) {
      const r = await run_({ version: { appVersionState } }, true)
      assert.deepEqual([r.end, r.writes], ['already', []])
    }
    const stuck = await run_({ stuck: true }, true)
    assert.match(stuck.err, /App Store Connect does not say so yet/)
    assert.doesNotMatch(stuck.log, /SENT:/)
  })

  test('to Apple’s review: where TestFlight has a build is said by model and system, and "no device" says what the devices do have', async () => {
    const { ranOn, whereIs } = await import('../scripts/store-submit.mjs')
    const d = (model, b) => ({ model, platform: 'IOS', osVersion: '27.3', appBuildVersion: b })
    const testers = [{ attributes: { appDevices: [d('iPhone Duo', '3.0.80 (36)'), d('iPhone Duo', '3.0.80 (36)'), d('iPhone 12', '3.0.0 (35)')] } }, { attributes: {} }]
    assert.deepEqual(ranOn(testers, 36), ['iPhone Duo, IOS 27.3 (2)'])
    assert.deepEqual(ranOn([{ attributes: { appDevices: [d('iPad', '36')] } }], '36'), ['iPad, IOS 27.3'])
    assert.equal(whereIs(testers, '37'), 'TestFlight has build 37 on no device yet (the devices it knows of: 2 on 3.0.80 (36), 1 on 3.0.0 (35))')
    assert.equal(whereIs([], '37'), 'TestFlight has build 37 on no device yet (it names no device at all)')
  })

  test('to Apple’s review: a job of its own, started by hand, that sends only when Send it is ticked', () => {
    const wf = read('.github/workflows/store-submit.yml')
    assert.match(wf, /\non:\n {2}workflow_dispatch:\n/)
    assert.doesNotMatch(wf, /\n {2}(push|pull_request|schedule|workflow_run):/)
    assert.match(wf, /apply:\n\s+description: Send it \(unticked only shows whether it is ready\)\n\s+type: boolean\n\s+default: false/)
    assert.match(wf, /VERSION: \$\{\{ inputs\.version \}\}\n\s+run: node scripts\/store-submit\.mjs "\$VERSION" \$\{\{ inputs\.apply && '--apply' \|\| '' \}\}/)
    for (const f of ['store-text.yml', 'mobile.yml', 'play-text.yml']) assert.doesNotMatch(read(`.github/workflows/${f}`), /run: node scripts\/store-submit/, `${f} can send a version for review`)
  })
}

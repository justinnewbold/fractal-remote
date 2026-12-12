/*
 * THE WEAR OS WATCH SPEAKS THE APPLE WATCH'S PROTOCOL, AND THIS HOLDS IT TO
 * THAT (W1 of the Wear OS work, 11 December 2026).
 *
 * The Wear watch app (wear/, Kotlin, built on GitHub) and the Android phone's
 * half of the link (mobile/modules/fractal-wear, a waiting patch until the
 * 3.0 build pair) are written to shared/watch-link.mjs's picture and its
 * eleven commands, unchanged, and to the names in shared/wear-link.mjs. None
 * of that Kotlin runs here. So this file does three things:
 *
 *   1. It writes down, from watch-link's own builders, every command a
 *      watch sends, as the exact JSON the Apple Watch sends it, with what
 *      the phone answers to it (mobile/watch-ci/Tests/WatchModelTests/
 *      commands.json). The Kotlin's own tests read that file, as the Swift
 *      reads state.json and pages.json, so the watch is held to the phone
 *      by the phone's own code, not by a copy of it.
 *   2. It holds the Apple Watch's Swift to the same file today, so the
 *      file is known to say what a working watch sends.
 *   3. It reads the Kotlin as text, as run.mjs reads the Swift, and holds
 *      its names, fields, constants, paths and capabilities to the shared
 *      ones. Those checks wait while their files are not in the tree (no
 *      wear/, no phone module and no patch) and bind the day they are.
 *      They are written as functions of a root, so they can be (and were)
 *      run against a Kotlin tree made up to break each one.
 *
 * To write commands.json again after watch-link changes on purpose:
 *   node scripts/wear-commands.mjs
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p, root = ROOT) => readFileSync(join(root, p), 'utf8')
const there = (p, root = ROOT) => existsSync(join(root, p))
/* Comments out, so a name written in a note never passes for one in the code. */
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ')
/* A Kotlin string written with \" reads as the JSON it makes. */
const unescaped = (src) => src.replace(/\\"/g, '"')

export const COMMANDS_AT = 'mobile/watch-ci/Tests/WatchModelTests/commands.json'
const STATE_AT = 'mobile/watch-ci/Tests/WatchModelTests/state.json'
const PAGES_AT = 'mobile/watch-ci/Tests/WatchModelTests/pages.json'
const WEAR_MAIN = 'wear/app/src/main'

const link = () => import('../shared/watch-link.mjs')
const names = () => import('../shared/wear-link.mjs')

/** Every file under a folder, as paths from the root. */
function walk(dir, root = ROOT) {
  const out = []
  if (!there(dir, root)) return out
  for (const name of readdirSync(join(root, dir))) {
    const p = `${dir}/${name}`
    if (statSync(join(root, p)).isDirectory()) out.push(...walk(p, root))
    else out.push(p)
  }
  return out.sort()
}

/** Every field name in a picture, nested ones and those of a list's first item included (run.mjs's rule for the Swift). */
export function pictureFields(o, out = new Set()) {
  for (const [k, v] of Object.entries(o)) {
    out.add(k)
    if (v && typeof v === 'object' && !Array.isArray(v)) pictureFields(v, out)
    if (Array.isArray(v) && v[0] && typeof v[0] === 'object') pictureFields(v[0], out)
  }
  return out
}

/** The keys of a JSON object's text after "do", in the order written: what a hand-written encoder has to keep. */
const keysAfterDo = (line, name) => {
  const from = line.indexOf(`"do":"${name}"`)
  if (from < 0) return null
  return [...line.slice(from).matchAll(/"(\w+)":/g)].map((m) => m[1]).filter((k) => k !== 'do')
}

/**
 * THE COMMANDS FIXTURE. Every command a watch sends, as the Apple Watch's
 * WatchCommand.json writes it (keys in that order, no spaces), with the
 * phone's own answer for the picture beside it; and commands the phone has
 * to refuse for that picture, each with why. The picture is pages.json's,
 * which carries every optional field (pages, tempo, quick edit and an open
 * sheet), so every command has something to be checked against.
 *
 * Each knob's `at` is a number with a fraction on purpose: Swift and Kotlin
 * write 1.0 where JavaScript writes 1, and a fixture that compares text must
 * not depend on which.
 */
export async function commandsFixture() {
  const { watchCommand, WATCH_KNOWS } = await link()
  const { WEAR_ONCE } = await names()
  const { pagesFixture } = await import('./watch-pages.mjs')
  const state = (await pagesFixture()).state
  const pedal = state.pedals[0]
  const knobs = state.quick.knobs
  const send = [
    { do: 'hello', knows: [...WATCH_KNOWS] },
    { do: 'here' },
    { do: 'tap' },
    { do: 'wrist', on: true },
    { do: 'wrist', on: false },
    { do: 'scene', index: 0 },
    { do: 'scene', index: state.scenes.length - 1 },
    { do: 'pedal', id: pedal.id, on: false },
    { do: 'pedal', id: pedal.id, on: true },
    { do: 'channel', id: pedal.id, channel: 'C' },
    { do: 'preset', step: -1 },
    { do: 'preset', step: 1 },
    { do: 'tuner', on: true },
    { do: 'tuner', on: false },
    { do: 'knobs', id: pedal.id },
    { do: 'knobs', id: null },
    { do: 'knob', id: pedal.id, key: knobs[0].key, at: 0.437 },
    { do: 'knob', id: pedal.id, key: knobs[1].key, at: 0.05 }
  ].map((cmd) => {
    const json = JSON.stringify(cmd)
    return { json, once: WEAR_ONCE.includes(cmd.do), phone: watchCommand(JSON.parse(json), state) }
  })
  const refuse = [
    [{ do: 'scene', index: state.scenes.length }, 'a scene past the last one the picture showed'],
    [{ do: 'scene', index: -1 }, 'a scene before the first'],
    [{ do: 'scene', index: '1' }, 'a scene by text, not a number'],
    [{ do: 'pedal', id: 51, on: true }, 'a pedal the picture never showed'],
    [{ do: 'pedal', id: pedal.id, on: 'true' }, 'on or off by text, not true or false'],
    [{ do: 'channel', id: pedal.id, channel: 'E' }, 'a channel the pedal was not offered'],
    [{ do: 'channel', id: pedal.id, channel: 'c' }, 'a channel in small letters'],
    [{ do: 'preset', step: 2 }, 'a step of more than one preset'],
    [{ do: 'preset', step: 0 }, 'a step of none'],
    [{ do: 'tuner', on: 1 }, 'the tuner by a number, not true or false'],
    [{ do: 'knobs', id: 70 }, 'the knobs of a pedal the picture never showed'],
    [{ do: 'knob', id: pedal.id, key: '99', at: 0.5 }, 'a knob the open sheet did not list'],
    [{ do: 'knob', id: pedal.id, key: knobs[0].key, at: 1.5 }, 'a knob past the end of its travel'],
    [{ do: 'knob', id: 51, key: knobs[0].key, at: 0.5 }, 'a knob of another pedal than the open sheet’s'],
    [{ do: 'save' }, 'something a watch may never ask'],
    [{ do: 'select', number: 5 }, 'a preset by number, which a watch may never ask'],
    [{ do: 'tempo', bpm: 120 }, 'a tempo by number, which a watch may never set'],
    [{}, 'no command at all']
  ].map(([cmd, why]) => ({ json: JSON.stringify(cmd), why, phone: watchCommand(cmd, state) }))
  return {
    about: [
      'Every command a watch sends, as the exact JSON the Apple Watch sends it (Model.swift, WatchCommand.json), with the phone’s answer to it (shared/watch-link.mjs, watchCommand) for `state`.',
      '`once`: sent once or not at all, never tried again (WatchCommand.once; shared/wear-link.mjs WEAR_ONCE).',
      '`refuse`: commands the phone answers with null for `state`; a watch must never build them.',
      'Written by `node scripts/wear-commands.mjs` from shared/watch-link.mjs; test/wear-link.mjs fails when it is not what that writes.'
    ],
    state,
    send,
    refuse
  }
}

export const commandsText = async () => `${JSON.stringify(await commandsFixture(), null, 2)}\n`

/*
 * THE WATCH'S KOTLIN, HELD TO THE SHARED NAMES. A list of what is wrong,
 * empty when nothing is, and empty while wear/ is not in the tree at all.
 * Each group binds once the file that needs it exists:
 *   always (with wear/)    app/build.gradle.kts's applicationId and namespace;
 *                          Model.kt and Commands.kt are there; every
 *                          /fractal/ path and fractal_remote_ capability
 *                          written in the Kotlin is one of the shared ones;
 *                          a constant of a shared name has the shared value.
 *   Model.kt               reads every field the phone sends; the model's
 *                          constants are declared; the knows list is
 *                          WATCH_KNOWS in its order.
 *   Commands.kt            writes "do" for every command, with the keys in
 *                          the fixture's order.
 *   res/values/wear.xml    (the link's piece) advertises the watch's
 *                          capability and not the phone's; the Kotlin names
 *                          the phone's capability and every path; the link's
 *                          constants are declared; a listener service in
 *                          the manifest listens under /fractal/.
 *   a held pedal           (the UI's piece, combinedClickable or
 *                          PedalsPage.kt) WEAR_HOLD_MS is declared.
 */
export async function watchKotlinProblems(root = ROOT) {
  if (!there('wear', root)) return []
  const L = await link()
  const N = await names()
  const problems = []
  const files = walk(WEAR_MAIN, root)
  const kt = files.filter((f) => f.endsWith('.kt'))
  const src = Object.fromEntries(kt.map((f) => [f, code(read(f, root))]))
  const all = unescaped(Object.values(src).join('\n'))
  const named = (name) => kt.find((f) => basename(f) === name)

  const gradle = there('wear/app/build.gradle.kts', root) ? read('wear/app/build.gradle.kts', root) : ''
  if (!gradle.includes(`applicationId = "${N.WEAR_APPLICATION_ID}"`)) problems.push(`wear/app/build.gradle.kts does not say applicationId = "${N.WEAR_APPLICATION_ID}"`)
  if (!gradle.includes(`namespace = "${N.WEAR_NAMESPACE}"`)) problems.push(`wear/app/build.gradle.kts does not say namespace = "${N.WEAR_NAMESPACE}"`)

  problems.push(...literalProblems(all, 'the watch’s Kotlin', N))
  problems.push(...constProblems(all, 'the watch’s Kotlin', L, N))

  const model = named('Model.kt')
  if (!model) problems.push('wear/ has no Model.kt')
  else {
    const fixtures = [JSON.parse(read(STATE_AT)), JSON.parse(read(PAGES_AT)).state]
    const fields = new Set(fixtures.flatMap((f) => [...pictureFields(f)]))
    const m = src[model]
    for (const f of fields) {
      if (!m.includes(`@SerialName("${f}")`) && !new RegExp(`\\b(val|var) ${f}\\b`).test(m)) problems.push(`Model.kt does not read the picture’s "${f}"`)
    }
    for (const c of N.WEAR_KOTLIN_MODEL_CONSTS) if (!declared(all, c)) problems.push(`the watch’s Kotlin does not declare ${c}`)
    const knows = L.WATCH_KNOWS.map((k) => `"${k}"`).join(',')
    if (!all.replace(/\s+/g, '').includes(knows)) problems.push(`the watch’s Kotlin does not say it knows ${knows}, in that order`)
  }

  const commands = named('Commands.kt')
  if (!commands) problems.push('wear/ has no Commands.kt')
  else {
    const lines = unescaped(src[commands]).split('\n')
    const fixture = JSON.parse(read(COMMANDS_AT))
    for (const { json } of fixture.send) {
      const cmd = JSON.parse(json)
      const line = lines.find((l) => l.includes(`"do":"${cmd.do}"`))
      if (!line) problems.push(`Commands.kt never writes "do":"${cmd.do}"`)
      else {
        const want = Object.keys(cmd).filter((k) => k !== 'do')
        const got = keysAfterDo(line, cmd.do)
        if (got.join() !== want.join()) problems.push(`Commands.kt writes ${cmd.do} with keys ${got.join(',') || 'none'}, not ${want.join(',') || 'none'}`)
      }
    }
  }

  const xml = files.find((f) => /\/res\/values\/wear\.xml$/.test(f))
  if (xml) {
    const x = read(xml, root)
    if (!x.includes(`<item>${N.WEAR_CAPABILITY_WATCH}</item>`)) problems.push(`${xml} does not advertise ${N.WEAR_CAPABILITY_WATCH}`)
    if (x.includes(N.WEAR_CAPABILITY_PHONE)) problems.push(`${xml} advertises the phone’s capability, ${N.WEAR_CAPABILITY_PHONE}`)
    if (!all.includes(`"${N.WEAR_CAPABILITY_PHONE}"`)) problems.push(`the watch’s Kotlin never looks for the phone’s capability, ${N.WEAR_CAPABILITY_PHONE}`)
    for (const p of N.WEAR_PATHS) if (!all.includes(`"${p}"`)) problems.push(`the watch’s Kotlin never names ${p}`)
    for (const c of N.WEAR_KOTLIN_LINK_CONSTS) if (!declared(all, c)) problems.push(`the watch’s Kotlin does not declare ${c}`)
    problems.push(...manifestProblems(files, root, N, 'the watch’s manifest'))
  }

  if (named('PedalsPage.kt') || /\bcombinedClickable\b/.test(all)) {
    for (const c of N.WEAR_KOTLIN_UI_CONSTS) if (!declared(all, c)) problems.push(`the watch’s Kotlin does not declare ${c}`)
  }
  return problems
}

/*
 * THE PHONE'S ANDROID MODULE, HELD TO THE SAME NAMES. Read from the tree,
 * where it is since release day for 3.0.0 (12 December 2026). The two
 * other ways in are from while it waited as docs/pending/wear-link.patch
 * (read from the lines the patch adds; with neither, nothing to hold yet),
 * and are kept for the tests that hand this a tree of their own. Its JavaScript name is the iOS module's, it is built
 * for Android alone, it advertises the phone's capability and looks for the
 * watch's, and it names every path, listening under the shared prefix.
 */
export async function phoneModuleProblems(root = ROOT) {
  const N = await names()
  const dir = N.WEAR_PHONE_MODULE_DIR
  let files
  if (there(dir, root)) files = Object.fromEntries(walk(dir, root).map((f) => [f, read(f, root)]))
  else if (there('docs/pending/wear-link.patch', root)) files = patchedFiles(read('docs/pending/wear-link.patch', root), dir)
  else return []
  const problems = []
  const paths = Object.keys(files)
  const config = paths.find((f) => f.endsWith('/expo-module.config.json'))
  if (!config) problems.push(`${dir} has no expo-module.config.json`)
  else {
    let c = null
    try {
      c = JSON.parse(files[config])
    } catch {
      problems.push(`${config} is not JSON`)
    }
    if (c && JSON.stringify(c.platforms) !== '["android"]') problems.push(`${config} is not for Android alone: the iPhone build would link it too`)
  }
  const kt = unescaped(paths.filter((f) => f.endsWith('.kt')).map((f) => code(files[f])).join('\n'))
  if (!kt.includes(`Name("${N.WEAR_JS_MODULE}")`)) problems.push(`the phone module is not named "${N.WEAR_JS_MODULE}", which watchBridge.js asks for`)
  if (!kt.includes(`"${N.WEAR_CAPABILITY_WATCH}"`)) problems.push(`the phone module never looks for the watch’s capability, ${N.WEAR_CAPABILITY_WATCH}`)
  for (const p of N.WEAR_PATHS) if (!kt.includes(`"${p}"`)) problems.push(`the phone module never names ${p}`)
  problems.push(...literalProblems(kt, 'the phone module', N))
  const xml = paths.find((f) => /\/res\/values\/wear\.xml$/.test(f))
  if (!xml) problems.push(`${dir} has no res/values/wear.xml to advertise ${N.WEAR_CAPABILITY_PHONE}`)
  else {
    if (!files[xml].includes(`<item>${N.WEAR_CAPABILITY_PHONE}</item>`)) problems.push(`${xml} does not advertise ${N.WEAR_CAPABILITY_PHONE}`)
    if (files[xml].includes(N.WEAR_CAPABILITY_WATCH)) problems.push(`${xml} advertises the watch’s capability, ${N.WEAR_CAPABILITY_WATCH}`)
  }
  const manifest = paths.find((f) => f.endsWith('/AndroidManifest.xml'))
  if (!manifest) problems.push(`${dir} has no AndroidManifest.xml for its listener service`)
  else if (!files[manifest].includes(`android:pathPrefix="${N.WEAR_PATH_PREFIX}"`)) problems.push(`the phone module’s listener does not listen under ${N.WEAR_PATH_PREFIX}`)
  const gradle = paths.find((f) => f.endsWith('/build.gradle') || f.endsWith('/build.gradle.kts'))
  if (gradle && !files[gradle].includes(N.WEAR_PHONE_NAMESPACE)) problems.push(`${gradle} does not use the namespace ${N.WEAR_PHONE_NAMESPACE}`)
  return problems
}

/** What a patch adds under a folder, file by file: its "+" lines, for a file the patch makes. */
export function patchedFiles(patch, dir) {
  const out = {}
  for (const part of patch.split(/^diff --git /m).slice(1)) {
    const at = /^a\/(\S+) b\/(\S+)/.exec(part)
    if (!at || !at[2].startsWith(`${dir}/`)) continue
    out[at[2]] = part
      .split('\n')
      .filter((l) => l.startsWith('+') && !l.startsWith('+++'))
      .map((l) => l.slice(1))
      .join('\n')
  }
  return out
}

/* A constant written as `const val NAME = value` (a Long's L and a number's underscores allowed). */
const declared = (src, name) => new RegExp(`\\bconst val ${name}\\b`).test(src)

function constProblems(src, who, L, N) {
  const want = { ...L, WEAR_RETRY_MS: N.WEAR_RETRY_MS, WEAR_AWAY_MS: N.WEAR_AWAY_MS, WEAR_REPLY_LISTENING: N.WEAR_REPLY_LISTENING, WEAR_HOLD_MS: N.WEAR_HOLD_MS }
  const problems = []
  for (const name of [...N.WEAR_KOTLIN_MODEL_CONSTS, ...N.WEAR_KOTLIN_LINK_CONSTS, ...N.WEAR_KOTLIN_UI_CONSTS]) {
    for (const m of src.matchAll(new RegExp(`\\bconst val ${name}\\b(?:\\s*:\\s*\\w+)?\\s*=\\s*([-0-9_.]+)[LlFf]?`, 'g'))) {
      const got = Number(m[1].replace(/_/g, ''))
      if (got !== want[name]) problems.push(`${who} says ${name} = ${m[1]}, and it is ${want[name]}`)
    }
  }
  return problems
}

/* Every /fractal/ path and fractal_remote_ capability written in the Kotlin is one of the shared ones: a misspelt one is a message nobody hears. */
function literalProblems(src, who, N) {
  const problems = []
  const paths = new Set([...N.WEAR_PATHS, N.WEAR_PATH_PREFIX])
  for (const m of src.matchAll(/"(\/fractal\/[^"]*)"/g)) if (!paths.has(m[1])) problems.push(`${who} names the path "${m[1]}", which is not one of shared/wear-link.mjs’s`)
  const caps = new Set([N.WEAR_CAPABILITY_PHONE, N.WEAR_CAPABILITY_WATCH])
  for (const m of src.matchAll(/\bfractal_remote_\w+/g)) if (!caps.has(m[0])) problems.push(`${who} names the capability "${m[0]}", which is not one of shared/wear-link.mjs’s`)
  return problems
}

function manifestProblems(files, root, N, who) {
  const manifest = files.find((f) => f.endsWith('/AndroidManifest.xml'))
  if (!manifest) return [`${who} is missing`]
  const m = read(manifest, root)
  if (/com\.google\.android\.gms\.wearable\./.test(m) && !m.includes(`android:pathPrefix="${N.WEAR_PATH_PREFIX}"`)) return [`${who}’s listener does not listen under ${N.WEAR_PATH_PREFIX}`]
  return []
}

export function run(test) {
  test('wear link: commands.json is every command a watch sends, as shared/watch-link.mjs answers it, and the phone refuses what it should', async () => {
    const want = await commandsText()
    assert.ok(there(COMMANDS_AT), `${COMMANDS_AT} is missing: run node scripts/wear-commands.mjs`)
    assert.equal(read(COMMANDS_AT), want, `${COMMANDS_AT} is not what the phone’s rules make any more: run node scripts/wear-commands.mjs, and read the change`)
    const fixture = JSON.parse(want)
    /* Every one of the phone's cases, so a twelfth command cannot be added without the watch's fixture saying it. */
    const src = read('shared/watch-link.mjs')
    const body = src.slice(src.indexOf('export function watchCommand('), src.indexOf('export function sameWatchState('))
    const cases = [...body.matchAll(/case '(\w+)':/g)].map((m) => m[1]).sort()
    assert.equal(cases.length, 11, 'the phone answers other than eleven commands: say so here and in the fixture')
    assert.deepEqual([...new Set(fixture.send.map((s) => JSON.parse(s.json).do))].sort(), cases, 'a command the phone takes is not in the watch’s fixture')
    for (const s of fixture.send) {
      assert.ok(s.phone, `the phone refuses ${s.json}, which a watch sends`)
      assert.equal(JSON.stringify(s.phone), s.json, `the phone does not take ${s.json} as it is sent`)
      for (const at of [...s.json.matchAll(/"at":([-0-9.e]+)/g)].map((m) => Number(m[1]))) assert.ok(!Number.isInteger(at), 'a knob’s place is a whole number, which Swift and Kotlin write as 1.0')
    }
    assert.ok(fixture.refuse.length >= 10)
    for (const r of fixture.refuse) assert.equal(r.phone, null, `the phone takes ${r.json}, which it should refuse (${r.why})`)
    /* The picture is pages.json's, so the Kotlin can read either file for it. */
    assert.deepEqual(fixture.state, JSON.parse(read(PAGES_AT)).state, 'commands.json’s picture is not pages.json’s')
  })

  test('wear link: the Apple Watch’s Swift writes every command as commands.json says, and sends the same ones once', async () => {
    const { WATCH_KNOWS } = await link()
    const { WEAR_ONCE } = await names()
    const swift = read('mobile/targets/watch/Model.swift')
    const enc = swift.slice(swift.indexOf('var json: String {'))
    const lines = enc.split('\n')
    for (const { json } of JSON.parse(read(COMMANDS_AT)).send) {
      const cmd = JSON.parse(json)
      const line = lines.find((l) => l.includes(`"do":"${cmd.do}"`))
      assert.ok(line, `the Apple Watch never sends ${cmd.do}`)
      assert.deepEqual(keysAfterDo(line, cmd.do), Object.keys(cmd).filter((k) => k !== 'do'), `the Apple Watch writes ${cmd.do} with other keys, or in another order`)
    }
    assert.ok(enc.includes(`#"{"do":"hello","knows":${JSON.stringify(WATCH_KNOWS)}}"#`), 'the Apple Watch’s hello is not the fixture’s')
    const once = /var once: Bool \{[\s\S]*?case ([^:]+): return true/.exec(swift)?.[1]
    assert.ok(once, 'Model.swift no longer says which commands are sent once')
    assert.deepEqual(once.split(',').map((s) => s.trim().replace(/^\./, '')).sort(), [...WEAR_ONCE].sort(), 'the Apple Watch sends other commands once than shared/wear-link.mjs says')
  })

  test('wear link: state.json and pages.json still read by the shared rule, and the largest picture fits a watch’s message', async () => {
    const { watchState, watchCommand, sameWatchState, WATCH_LINK_VERSION } = await link()
    const { WEAR_PICTURE_MAX_BYTES } = await names()
    const c = '\u0001'
    const s = (n) => c.repeat(n)
    /* Every field at its longest, each character one JSON writes as six bytes. */
    const largest = watchState({
      linked: true, preset: { number: 999, name: s(40) }, label: s(10), scene: 0, sceneNames: Array(8).fill(s(20)), sceneCount: 8, canPrevious: true, canNext: true,
      pedals: Array.from({ length: 30 }, (_, i) => ({ id: 1000 + i, name: s(30), short: s(9), on: true, fill: '#ffffff', ink: '#ffffff', channel: 'A', channels: ['A', 'B', 'C', 'D'], word: s(20) })),
      tunerOn: true, tuning: { note: s(5), octave: 12, cents: -49 }, metronome: { on: true, bpm: 399.9 },
      pages: ['scenes', 'pedals', 'presets', 'tempo', 'tuner'], hidden: ['tempo'], tempo: { bpm: 399.9, why: s(300), wrist: true, running: true }, tunerStays: true,
      quickEdit: true, quick: { id: 1000, knobs: Array.from({ length: 20 }, (_, i) => ({ key: `${i}`.padEnd(24, c), name: s(30), text: s(20), at: 0.123456, min: -123456.789, max: 987654.321, log: true, unit: s(10) })) },
      beat: { at: 1759363200000, bpm: 399.9, nudge: -200 }, at: 1759363200000
    })
    const bytes = Buffer.byteLength(JSON.stringify(largest))
    assert.ok(bytes > 10000, `the largest picture is only ${bytes} bytes: this test no longer builds it`)
    assert.ok(bytes <= WEAR_PICTURE_MAX_BYTES, `the largest picture is ${bytes} bytes, past ${WEAR_PICTURE_MAX_BYTES}`)
    const every = pictureFields(largest)
    for (const at of [STATE_AT, PAGES_AT]) {
      const raw = JSON.parse(read(at))
      const picture = raw.state || raw
      assert.equal(picture.v, WATCH_LINK_VERSION, `${at}’s picture is not link version ${WATCH_LINK_VERSION}`)
      for (const f of pictureFields(picture)) assert.ok(every.has(f), `${at} has "${f}", which the phone never sends`)
      assert.equal(sameWatchState(picture, { ...picture, at: picture.at + 1 }), true)
      assert.deepEqual(watchCommand({ do: 'scene', index: 0 }, picture), { do: 'scene', index: 0 }, `${at}’s picture is not one the phone checks commands against`)
    }
  })

  test('wear link: the shared names are the app’s, and each clock is the Apple Watch’s own', async () => {
    const N = await names()
    assert.equal(N.WEAR_APPLICATION_ID, JSON.parse(read('mobile/app.json')).expo.android.package, 'the watch’s package is not the phone app’s, and the Data Layer would never join them')
    assert.ok(N.WEAR_NAMESPACE.startsWith(`${N.WEAR_APPLICATION_ID}.`) && N.WEAR_PHONE_NAMESPACE.startsWith(`${N.WEAR_APPLICATION_ID}.`) && N.WEAR_NAMESPACE !== N.WEAR_PHONE_NAMESPACE)
    assert.match(read('mobile/src/lib/watchBridge.js'), new RegExp(`requireOptionalNativeModule\\('${N.WEAR_JS_MODULE}'\\)`), 'the bridge asks for another module than the Android one is named')
    assert.match(read('mobile/modules/fractal-watch/ios/FractalWatchModule.swift'), new RegExp(`Name\\("${N.WEAR_JS_MODULE}"\\)`))
    assert.equal(new Set(N.WEAR_PATHS).size, 3)
    for (const p of N.WEAR_PATHS) assert.ok(p.startsWith(N.WEAR_PATH_PREFIX) && /^\/fractal\/[a-z]+$/.test(p), p)
    assert.notEqual(N.WEAR_CAPABILITY_PHONE, N.WEAR_CAPABILITY_WATCH)
    for (const c of [N.WEAR_CAPABILITY_PHONE, N.WEAR_CAPABILITY_WATCH]) assert.match(c, /^fractal_remote_[a-z]+$/)
    const phoneLink = read('mobile/targets/watch/PhoneLink.swift')
    assert.equal(Number(/private let grace: Double = (\d+(?:\.\d+)?)/.exec(phoneLink)?.[1]) * 1000, N.WEAR_AWAY_MS, 'the Apple Watch waits another time before its waiting page')
    assert.equal(Number(/asyncAfter\(deadline: \.now\(\) \+ (\d+(?:\.\d+)?)\)/.exec(phoneLink)?.[1]) * 1000, N.WEAR_RETRY_MS, 'the Apple Watch tries a command again after another time')
    const mod = read('mobile/modules/fractal-watch/ios/FractalWatchModule.swift')
    assert.equal(Number(/HOLD_SECONDS: Double = (\d+)/.exec(mod)?.[1]) * 1000, N.WEAR_HELD_MS)
    assert.equal(Number(/if held\.count > (\d+)/.exec(mod)?.[1]), N.WEAR_HELD_MAX)
    assert.match(read('mobile/targets/watch/Pages.swift'), new RegExp(`LongPressGesture\\(minimumDuration: ${N.WEAR_HOLD_MS / 1000}\\)`))
    assert.match(read('mobile/src/components/Tile.js'), new RegExp(`delayLongPress=\\{${N.WEAR_HOLD_MS}\\}`))
    const L = await link()
    for (const c of N.WEAR_KOTLIN_MODEL_CONSTS) assert.equal(typeof L[c], 'number', `${c} is not one of shared/watch-link.mjs’s numbers`)
  })

  test('wear link: the watch’s Kotlin is held to the shared names and the phone’s picture (binds once wear/ is in the tree)', async () => {
    const problems = await watchKotlinProblems()
    assert.deepEqual(problems, [], problems.join('\n      '))
  })

  test('wear link: the phone’s Android module is held to the same names (in the tree since release day for 3.0.0)', async () => {
    const problems = await phoneModuleProblems()
    assert.deepEqual(problems, [], problems.join('\n      '))
    /* With the module gone the check above finds nothing to hold and passes: it has to be there. */
    const N = await names()
    assert.ok(there(N.WEAR_PHONE_MODULE_DIR), `${N.WEAR_PHONE_MODULE_DIR} is gone, so nothing holds the phone’s half of the watch link`)
  })
}

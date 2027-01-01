import AsyncStorage from '@react-native-async-storage/async-storage'

import { formatLine, getDebugLog, logDebug, onDebugLog } from './debugLog'

const KEY = 'fractal.log.lastrun'

/*
 * How many lines of the last run to keep, and how often to write them.
 *
 * The whole log is four hundred lines and most of them are the ordinary
 * business of a working evening. What a crash needs is the end of it, so this
 * keeps the tail — enough to see the shape of what led up to it, small enough
 * that writing it is not itself a cost.
 *
 * Written on a timer rather than per line, for the reason the app is in this
 * state to begin with: a write per line is a write per request, and this phone
 * has already been made unusable once by work done more often than it needed to
 * be. Two seconds is long enough to be free and short enough that a crash loses
 * at most the last couple of lines — which are rarely the interesting ones,
 * because the interesting one is what happened before.
 */
const TAIL = 120
const EVERY_MS = 2000
/**
 * How many runs are kept, not just the last one.
 *
 * "It looks like the debug log is not persisting through crashes." One slot
 * was being overwritten two seconds into the next run — so a crash, a relaunch
 * to look, and a second crash before the log screen was reached left the run
 * that mattered gone and a twelve-line run in its place. Three keeps a bad
 * evening's worth.
 */
const KEEP_RUNS = 3

/**
 * Keep the end of this run on disk, so the next one can show what killed it.
 *
 * "It crashes within a few minutes and is virtually unusable. I can't get to
 * the log before it crashes."
 *
 * That is the whole problem with a log that lives in memory: the run that
 * needed reading is the run that ended. Every crash so far has had to be
 * reconstructed from screenshots and a guess, and a guess is what this project
 * keeps paying for.
 *
 * NOT A CRASH HANDLER, deliberately. A handler that tries to write while the
 * process is going down is a handler that usually does not finish — and the
 * kind of death that matters most here, iOS killing an app it thinks is wedged,
 * does not run JavaScript on the way out at all. Writing as it goes survives
 * anything, including the power going.
 */
let stop = null
let timer = null
let dirty = false
/* The write itself, for writeLogNow: there once keepLog has started. */
let writeNow = null
/* The app is restarting itself (writeLogNow): nothing else closed this run. */
let ending = false

/*
 * THE PREVIOUS RUN, TAKEN BEFORE ANYTHING IS ALLOWED TO OVERWRITE IT.
 *
 * The first version of this read it when the log screen opened, by which time
 * this run had been writing over it for minutes — so the "run before this one"
 * was this one, printed twice. It went out and Justin pasted it back:
 *
 *   07:57:34.857 [tap] press Just looking? Try the demo — 1993ms
 *   THE RUN BEFORE THIS ONE — 12 lines
 *   07:57:34.857 [tap] press Just looking? Try the demo — 1993ms
 *
 * Same timestamps, both halves. Useless, and worse than useless: it looks like
 * evidence. So the read happens once, at launch, and nothing may write until it
 * has finished.
 */
/** The runs before this one, newest first, as read at launch. */
let held = []
let taken = null

/** What the disk holds, in either shape it has ever been written in. */
function runsFrom(raw) {
  const was = JSON.parse(raw)
  const list = Array.isArray(was?.runs) ? was.runs : was ? [was] : []
  return list
    .filter((r) => Array.isArray(r?.lines) && r.lines.length)
    .map((r) => ({ at: Number(r.at) || null, lines: r.lines, on: r.on === true }))
    .slice(0, KEEP_RUNS)
}

/**
 * `app` is the phone's word for whether the app is on the screen (AppState,
 * handed in by App.js). Kept with the run as `on`, so the next launch can
 * tell a run that was put away from one that ended in front of somebody: a
 * crash in the built-in part of the app, which no JavaScript hears, or the
 * phone closing it. On 1 January 2027 two customers' runs ended with nothing
 * said, and nothing could tell which it was. Asked of the phone and not read
 * off the log: on the sign-in page and in the demo nobody writes "put to
 * sleep". Not known is not on the screen.
 */
export function keepLog(app = null) {
  if (stop) return stop
  /* Started at launch, which is the fix: the read is asked for before this run
     has written a word. The wait on it below is only insurance. */
  taken = readHeld()
  /* `said`: a crash line has just said how this run ends, so the next launch does not say it again. A run that goes on after one puts that right with its next line. */
  const write = async (said = false) => {
    timer = null
    if (!dirty) return
    dirty = false
    try {
      /* Storage hands back what it held when it was ASKED, so the read above is
         already safe. This wait costs an already-started promise and removes
         the question entirely, which is worth it for the one bug this file has
         had. */
      await taken
      const tail = getDebugLog().slice(-TAIL).map(formatLine)
      /* This run at the front, the runs before it behind, the oldest dropped. */
      const on = app?.currentState === 'active' && !ending && !said
      const runs = [{ at: Date.now(), lines: tail, on }, ...held].slice(0, KEEP_RUNS)
      await AsyncStorage.setItem(KEY, JSON.stringify({ runs }))
    } catch {
      /* A log that cannot be written down is not worth failing a launch over.
         It is a diagnostic, and the app still runs without one. */
    }
  }
  writeNow = write
  const off = onDebugLog((entry) => {
    dirty = true
    /* The one line that cannot wait its two seconds. A fatal error ends the
       app a quarter of a second after it is logged (CRASH_FLUSH_MS, in
       debugLog), so the crash line goes now. This is still not a crash
       handler: it is the same write the timer would have made, made sooner,
       and it carries the run that led up to the crash along with it. */
    if (entry?.source === 'crash') {
      if (timer) clearTimeout(timer)
      write(true)
      return
    }
    if (timer) return
    timer = setTimeout(write, EVERY_MS)
  })
  /*
   * GOING OFF THE SCREEN, AND COMING BACK, IS WRITTEN DOWN AT ONCE. No timer
   * runs there on Android, and on an iPhone not for long, so "put to sleep"
   * and the two seconds before it were never in the run that was kept. That
   * line is written by others who hear this (lib/link, lib/bleLink), maybe
   * after this: `write` reads the log a moment on, once they have.
   */
  const sub = app?.addEventListener?.('change', () => {
    if (timer) clearTimeout(timer)
    dirty = true
    write()
  })
  stop = () => {
    off()
    sub?.remove?.()
    if (timer) clearTimeout(timer)
    timer = null
    writeNow = null
    stop = null
  }
  return stop
}

/**
 * Write this run's tail down NOW, not at the end of its two seconds.
 *
 * For the one moment the app ends itself on purpose: its restart into a new
 * version (lib/updates applyNow). The restart came 0.4 s after the last
 * lines before it, so the tap on Restart now and "let go of the adapter
 * before the app restarts" were never in the run the next copy kept, and no
 * log could say whether the letting go had run before a restart that left
 * Bluetooth stuck (his log of 9 December 2026: the run before ended at
 * "press Done", 4.6 s before the restarted copy began). The same write the
 * timer would have made, made sooner, as the crash line's is. Nothing to
 * write, or not started: nothing happens.
 */
export async function writeLogNow() {
  if (!writeNow) return
  ending = true
  if (timer) clearTimeout(timer)
  timer = null
  await writeNow()
}

/** Take what is on disk into memory. Started at launch, and only then. */
async function readHeld() {
  try {
    const raw = await AsyncStorage.getItem(KEY)
    if (raw) held = runsFrom(raw)
  } catch {
    /* Nothing kept, then — which is the ordinary first launch. */
    held = []
  }
  /*
   * Said in this run's own log, so a paste answers "did the keeper work" on
   * its own. "It looks like the debug log is not persisting through crashes"
   * could not be told apart from "the log screen never showed it" without
   * this line.
   */
  const last = held[0]
  logDebug(
    'app',
    last ? 'kept from the run before' : 'nothing kept from the run before',
    last ? `${last.lines.length} lines, last written ${when(last.at)}` : ''
  )
  /* Counted as a problem, and its log sent, where the player said yes to that (lib/problem-rules). */
  if (last?.on) logDebug('app', 'the run before ended while it was on the screen', 'a crash, or the phone closed it')
}

const when = (at) => (at ? new Date(at).toLocaleTimeString() : 'at an unknown time')

/**
 * What the last run had to say before it stopped, or null.
 *
 * Shown on the log screen under its own heading, and kept rather than cleared:
 * a crash that happens twice is two runs worth comparing, and the next launch
 * overwrites it anyway.
 */
export async function lastRun() {
  /* Whatever was on disk when this run started, never what is on disk now. */
  if (taken) await taken
  return held[0] || null
}

/** Every run kept, newest first. Up to KEEP_RUNS of them. */
export async function pastRuns() {
  if (taken) await taken
  return held.slice()
}

export async function forgetLastRun() {
  held = []
  try {
    await AsyncStorage.removeItem(KEY)
  } catch {
    /* Nothing to do about it, and nothing depends on it. */
  }
}

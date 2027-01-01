import { AppState } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

import { createAutoLog } from './auto-log-rules'
import { formatLine, getDebugLog, logDebug, onDebugLog } from './debugLog'
import { onSharing, sharingLogs } from './gearShare'
import { logHeader, runsBefore } from './logHead'
import { pastRuns } from './logKeep'
import { createAway, problemOf } from './problem-rules'
import { factsNow, inDemo, nobodyThere } from './problemNotes'
import { noteLog } from './relay'
import { headLines, reportLog } from './report-rules'
import { getState as rigState } from './rig'

/**
 * THE APP'S LOG, SENT BY ITSELF WHEN SOMETHING WENT WRONG (lib/auto-log-rules
 * has when, and why). Only where the answer on this device is a Yes to words
 * that say the log goes, and only signed in: it is kept with the account
 * (supabase/migrations/20261228_auto_logs.sql). The same text a report's log
 * has, head and runs before included. Never in the demo.
 */
const FIRST_MS = 30 * 1000
const LOOK_MS = 60 * 1000

async function sendIt(kinds) {
  const rig = rigState()
  const log = reportLog({
    lines: getDebugLog(),
    format: formatLine,
    head: headLines(logHeader({ deviceName: rig.deviceName, preset: rig.preset })),
    before: runsBefore(await pastRuns())
  })
  const kept = await noteLog({ log, problems: kinds, facts: factsNow() })
  if (kept) logDebug('app', 'something went wrong, so this log was sent to the developer (Settings → Troubleshooting turns that off)')
  return kept
}

const auto = createAutoLog({ storage: AsyncStorage, send: sendIt })

let on = false
const away = createAway()
/* Never throws: it is called from inside the log. */
function hear(entry) {
  try {
    const asleep = away(entry)
    if (!on || !entry || inDemo()) return
    const problem = problemOf(entry, [], asleep || nobodyThere())
    if (problem) auto.add(problem.kind)
  } catch {
    /* A problem that could not be counted is not another problem. */
  }
}
const look = (leaving = false) => {
  if (on && !inDemo()) auto.look({ leaving }).catch(() => {})
}

let started = false
/** Start listening, once, for the life of the app. Sends nothing unless the answer on this device says so. */
export async function startAutoLog() {
  if (started) return
  started = true
  onDebugLog(hear)
  const answered = async (first = false) => {
    const yes = await sharingLogs()
    if (yes === on) return
    if (!yes) {
      on = false
      await auto.clear()
      return
    }
    await auto.load()
    on = true
    /* What this launch had already written by the time the answer was read. */
    if (first) for (const entry of getDebugLog()) hear(entry)
  }
  await answered(true).catch(() => {})
  onSharing(() => answered().catch(() => {}))
  setTimeout(look, FIRST_MS)
  setInterval(() => {
    if (AppState.currentState === 'active') look()
  }, LOOK_MS)
  AppState.addEventListener('change', (status) => {
    if (status === 'background') look(true)
  })
}

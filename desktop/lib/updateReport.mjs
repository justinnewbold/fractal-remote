/**
 * WHAT A COMPUTER TELLS THE SERVER ABOUT ITS OWN UPDATE (13 December 2026).
 *
 * "It seems like some of the Raspberry Pis are still having trouble
 * auto-updating. Is there a way you can check logs to see what's going on?"
 * then "Yes build that" (Justin). A Pi's own log stays on its own card, so
 * nobody could see why one sat on an old version without a phone connected
 * to it. Now each computer app sends one short row, the same as what it
 * already tells the phones about its update (updateNote in updates.mjs), to
 * public.computer_updates, through note_computer_update
 * (supabase/migrations/20261213_computer_updates.sql).
 *
 * NOT LINKED TO ANYBODY. The row is keyed by a random number this computer
 * made for itself the first time (`id`), and carries no account, no name,
 * no address: the app's version, the kind of computer as the phones are told
 * it, the board's name on a Pi, whether it takes its own updates, whether it
 * is signed in to the developer's own account (`owner`), and the update note.
 *
 * WHEN. As the note changes, and once every six hours while it does not
 * (REPORT_EVERY_MS), so a Pi that is stuck is seen to be stuck now, not only
 * the day it got stuck. Never more often than once a minute.
 */
export const REPORT_EVERY_MS = 6 * 60 * 60 * 1000
export const REPORT_GAP_MS = 60 * 1000

/*
 * Control characters out too: a Raspberry Pi's board name ends in a NUL
 * (/proc/device-tree/model), which \s does not match and which Postgres
 * refuses in text, so every Pi's row was turned away and no Pi was ever seen
 * (14 December 2026: "they're both on 3.06", and not one Pi row).
 */
const text = (value, max) => {
  if (value === null || value === undefined) return null
  const t = String(value).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  return t ? t.slice(0, max) : null
}

/** The row to send, or null where there is nothing to say (no id). */
export function reportRow({ id, version, os, model, note, owner = false, selfUpdating = false } = {}) {
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id)) return null
  const n = note && typeof note === 'object' ? note : null
  return {
    computer: id,
    app_version: text(version, 24),
    os: text(os, 60),
    model: text(model, 80),
    self_updating: selfUpdating === true,
    owner: owner === true,
    kind: text(n?.kind, 16),
    waiting: text(n?.version, 24),
    why: text(n?.waits?.why, 16),
    sign: text(n?.waits?.sign, 16),
    mins: Number.isFinite(n?.waits?.mins) ? Math.max(0, Math.min(100000, Math.round(n.waits.mins))) : null,
    asked: text(n?.asked?.result, 16)
  }
}

/* What a row is told apart by: everything but `mins`, which moves every five minutes while somebody uses the computer and would send a row each time. */
const keyOf = (row) => (row ? JSON.stringify({ ...row, mins: null }) : '')

/**
 * Whether to send `row` now: { send, key }. `last` is { key, at } of the
 * last send, or null. A changed row goes (not within REPORT_GAP_MS of the
 * last), and the same row again after REPORT_EVERY_MS.
 */
export function reportDue(last, row, now) {
  if (!row) return { send: false }
  const key = keyOf(row)
  if (!last) return { send: true, key }
  const since = now - last.at
  if (!(since >= 0)) return { send: true, key }
  if (since < REPORT_GAP_MS) return { send: false, key }
  if (key !== last.key) return { send: true, key }
  return { send: since >= REPORT_EVERY_MS, key }
}

/**
 * HOW THE COMPUTER HAS BEEN DOING, ASKED AFTER A BAD SPELL.
 *
 * "App drops connection to the computer, and then I have to select a
 * different computer and go back to fix it" (Justin, 23 December 2026, a VP4
 * on a Raspberry Pi 3). His log had every request taking two to twelve
 * seconds for a minute, one that only writes a file among them, then nothing
 * for half a minute; the phone's own connection never broke. What it could
 * not say was whether the Pi was out of breath or its Wi-Fi was. Since then
 * the computer keeps that (ForgeFX server/src/pulse.ts, GET /pulse: how late
 * its own clock ran, memory, power, heat, the Wi-Fi's signal, and each time
 * its connection was lost), and this device asks for it after a spell of
 * slow answers or a computer that went away and came back, and writes it in
 * the log.
 *
 * It only ever asks the computer about itself: nothing reaches the unit.
 * Imports nothing, so test/pulse.mjs runs all of it; lib/pulse.js is the
 * phone's side.
 */

/** A request through the computer at least this slow is a bad spell. */
export const SLOW_MS = 3000
/** How long after the first sign the computer is asked: the spell should be over, not made worse. */
export const ASK_AFTER_MS = 5000
/** And not again for this long. */
export const ASK_AGAIN_MS = 3 * 60 * 1000

/** Whether a log line says the computer has just had a bad spell: a slow answer, or it is back after not answering. */
export function badSpell(entry) {
  if (entry?.source === 'wire') {
    const m = /^[A-Z]+ (\S+) — (\d+)ms$/.exec(String(entry.message))
    return !!m && m[1] !== '/pulse' && Number(m[2]) >= SLOW_MS
  }
  return entry?.source === 'link' && entry.message === 'up — Play is live again'
}

const num = (n) => (typeof n === 'number' && Number.isFinite(n) ? n : null)

/** What was wrong with the computer, worst first, in a guitarist's words; [] where nothing it measured was bad. */
export function whatHurt(p) {
  const w = p?.worst || {}
  const out = []
  if (w.lowPower === true) out.push('short of power (its power supply or cable)')
  if (num(w.freeMb) !== null && w.freeMb < 80) out.push('almost out of memory')
  if (num(w.lateMs) !== null && w.lateMs >= 2000) out.push('frozen for a moment')
  if (num(w.wifiDbm) !== null && w.wifiDbm <= -75) out.push('weak Wi-Fi')
  if (num(w.tempC) !== null && w.tempC >= 80) out.push('too hot')
  return out
}

/** Whether an answer is one at all: a computer app from before it answers with its web page. */
export const isPulse = (p) => !!p && typeof p === 'object' && Array.isArray(p.drops) && 'worst' in p

/** The two halves of the log's line: { message, detail }. */
export function pulseWords(p) {
  if (!isPulse(p)) return { message: 'it cannot say how it has been doing: its computer app is older', detail: '' }
  const w = p.worst
  const hurt = whatHurt(p)
  const bits = []
  if (w) {
    bits.push(`the worst of ${p.minutes} min: held up ${(w.lateMs / 1000).toFixed(1)} s`, `${w.freeMb} of ${p.totalMb} MB free`)
    if (num(w.swapMb) !== null) bits.push(`${w.swapMb} MB swapped`)
    bits.push(`load ${w.load} on ${p.cpus}`)
    if (num(w.tempC) !== null) bits.push(`${w.tempC}°C`)
    if (w.lowPower !== null && w.lowPower !== undefined) bits.push(w.lowPower ? 'SHORT OF POWER' : 'power fine')
    bits.push(num(w.wifiDbm) !== null ? `Wi-Fi ${w.wifiDbm} dBm` : 'no Wi-Fi in use')
  }
  const drops = p.drops.slice(-4).map((d) => `${d.agoS} s ago for ${d.outS === null ? 'so far' : `${d.outS} s`} (${d.why})`)
  bits.push(drops.length ? `its connection was lost ${drops.join(', ')}` : 'its own connection was never lost')
  return { message: hurt.length ? `it struggled: ${hurt.join(', ')}` : w ? 'nothing it measures was bad' : 'it has only just started', detail: bits.join('; ') }
}

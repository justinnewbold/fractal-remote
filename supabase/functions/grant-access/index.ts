/**
 * GIVE SOMEBODY THE UNLOCK BY HAND, OR TAKE A HAND-GIVEN ONE BACK.
 *
 * "If for some reason there's something weird where somebody makes a purchase
 * but it's not registering, do I have an ability to manually activate an
 * account for somebody?" and "Yes, build that in and only when logged into
 * the [his iCloud address] account."
 *
 * One request, four actions, the first three by the customer's email:
 *
 *   check   does this email have an account, and does it have the unlock
 *   grant   give it the unlock for good (a RevenueCat granted entitlement)
 *   revoke  take back an unlock given here — a purchase is not touched
 *   confirm mark their email confirmed, for the email that never reaches them
 *   sales   every sale so far, for Sales at a glance
 *   usage   how many people used it lately, for How many people, with the
 *           days kept for Day by day
 *   usage-day        the night's count for Day by day, asked by the database
 *                    alone, with its own secret (usageDayHook, below)
 *   stuck   paid but no computer yet, for the list of that name
 *   reminders        the setup emails on or off ({ on: true } is on)
 *   leave-out        one email left out of them ({ out: false } puts it back)
 *   try-again        a refused setup email, by its address, due again
 *   reminder-sample  both setup emails to his own inbox, to read first
 *   trials           every free trial, for the Trials page
 *   extend-trial     more days on one account's trial ({ days }, 7 unless said)
 *   trial-nudge-switch  the trial email on or off ({ enabled: true } is on;
 *                    with no `enabled`, only read)
 *   trial-nudge-sample  the trial emails to his own inbox, to read first
 *   handled          a Paid twice (or never confirmed) row on Sales, dealt with
 *   delete           one account deleted for good, from Everyone with an
 *                    account: asked once without { confirm } to look, then
 *                    with it and the id that look gave (deleteByHand, below)
 *
 * All three by email also answer with the Customer lookup: their name (from
 * 5 November 2026, nameOf below), when they signed
 * up, whether they confirmed, what they paid for and where, which devices
 * they have signed in on, and the app version they were last on. "Do number
 * one and five for now."
 *
 * WHO MAY CALL IT is the whole of the safety, and it is decided here, on the
 * server, from a token Supabase has signed: the caller's own email has to be
 * the one below. The app hides the page from everybody else, but the page is
 * a convenience; this check is the lock.
 *
 * WHY REVENUECAT AND NOT JUST THE TABLE. Every end asks RevenueCat whether an
 * account has paid — the phone's store library, the browser's Web Billing and
 * the entitlement function behind the relay — so an unlock only counts
 * everywhere if RevenueCat says so. A granted entitlement is RevenueCat's own
 * way of saying "this account has it, without a purchase". The relay's table
 * is written as well, so the computer link works the same second rather than
 * the next time the customer opens the app.
 */
import { forgetAccount } from '../_shared/forget-account.ts'
import { dayCounts } from '../_shared/usage-count.mjs'
import { TRIAL_EXTRA_DAYS, TRIAL_EXTRA_MOST, TRIAL_PRODUCT_ID, extraDaysOk } from '../_shared/trial-rule.mjs'

const RC = 'https://api.revenuecat.com/v2'
const DEFAULT_PROJECT = 'proj827190e9'
/** The entitlement's lookup key in RevenueCat: the one "unlocked" means. */
const ENTITLEMENT = 'full'
/** A grant with no end: RevenueCat wants a date, so the far future. */
const FOREVER = Date.UTC(2100, 0, 1)

/*
 * The one account that may use this, by its id: the id Supabase put in the
 * token, which nobody can choose. It used to be an eight-character hash of the
 * address, and a made-up address with the same hash could be found in a second
 * (shared/owner-unlock.mjs says how this was found). Copied from
 * shared/admin.mjs, which is the source; test/mobile.mjs fails if the two ever
 * differ.
 */
const ADMINS = ['7dfe6912-e43b-49bf-84e4-b56afbd442b1']

/*
 * APPLE'S REVIEW LOGIN, by the sha256 of its trimmed, lower-case address:
 * the account Apple signs in with at every review, which Delete never
 * touches and the list labels (shared/admin.mjs says why, and is the source;
 * a test holds this copy to it). The address itself is kept out of this
 * public repository.
 */
const REVIEW_LOGINS = ['132dcf3f4a48ad6cad50a6389e88c02c2f27a09e3ec89f92b67987a1d592acb9']
/* Google's own, since 3 November 2026: Delete never touches it either. Not labelled on the list, whose words are Apple's (shared/admin.mjs REVIEW_LOGIN_LINE). */
const GOOGLE_REVIEW_LOGIN = 'c94219680c7f64b71da6da53c6a41f743cd846fb9e7e7b2c7c5496bb08d3be4c'

async function digestOf(address: unknown): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(address || '').trim().toLowerCase()))
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const isReviewLogin = async (address: unknown) => Boolean(String(address || '').trim()) && REVIEW_LOGINS.includes(await digestOf(address))

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

const env = (name: string) => Deno.env.get(name) || ''

/** Who is calling, from their signed token. */
async function caller(token: string): Promise<{ id: string; email: string } | null> {
  try {
    const res = await fetch(`${env('SUPABASE_URL')}/auth/v1/user`, {
      headers: { apikey: env('SUPABASE_ANON_KEY') || env('SUPABASE_SERVICE_ROLE_KEY'), Authorization: `Bearer ${token}` }
    })
    if (!res.ok) return null
    const user = await res.json()
    return user?.id ? { id: String(user.id), email: String(user.email || '') } : null
  } catch {
    return null
  }
}

/** Call a database function as the service role. */
async function rpc(name: string, args: Record<string, unknown>): Promise<unknown> {
  const key = env('SUPABASE_SERVICE_ROLE_KEY')
  const res = await fetch(`${env('SUPABASE_URL')}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args)
  })
  if (!res.ok) throw new Error(`${name}: ${res.status} ${await res.text()}`)
  /*
   * A function that returns nothing (record_entitlement) answers 204 with an
   * empty body, and reading that as JSON threw "Unexpected end of JSON input"
   * AFTER the unlock had already been given — so the page said it failed
   * when it had worked. Nothing back is null, not an error.
   */
  const text = await res.text()
  return text ? JSON.parse(text) : null
}

/** RevenueCat, with the project's secret key. */
async function rc(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${RC}/projects/${env('REVENUECAT_PROJECT') || DEFAULT_PROJECT}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env('REVENUECAT_SECRET')}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(init.headers || {})
    }
  })
}

/** RevenueCat's id for the entitlement whose lookup key is ENTITLEMENT. */
async function entitlementId(): Promise<string | null> {
  const res = await rc('/entitlements')
  if (!res.ok) return null
  const body = await res.json()
  const found = (body?.items || []).find((e: { lookup_key?: string }) => e?.lookup_key === ENTITLEMENT)
  return found?.id ? String(found.id) : null
}

/** Whether this account has the unlock right now, by RevenueCat's word. */
async function unlocked(account: string, entitlement: string): Promise<boolean> {
  const res = await rc(`/customers/${encodeURIComponent(account)}/active_entitlements`)
  if (res.status === 404) return false
  if (!res.ok) throw new Error(`RevenueCat answered ${res.status} to the question`)
  const body = await res.json()
  return (body?.items || []).some((e: { entitlement_id?: string }) => e?.entitlement_id === entitlement)
}

/** A RevenueCat answer as JSON, or null for anything but a yes. */
async function rcJson(path: string): Promise<any> {
  try {
    const res = await rc(path)
    return res.ok ? await res.json() : null
  } catch {
    return null
  }
}

type Sale = { store: string; at: number | null; sandbox: boolean; refunded: boolean; product: string; gross: number | null }

/**
 * What this account has bought, by RevenueCat's word. A hand-given unlock is
 * not in here: RevenueCat keeps a grant as a promotional subscription, not a
 * purchase, which is exactly what lets the lookup tell the two apart.
 */
async function purchasesOf(account: string): Promise<Sale[] | null> {
  const body = await rcJson(`/customers/${encodeURIComponent(account)}/purchases?limit=100`)
  if (!body) return null
  /*
   * NOT THE FREE TRIAL. An iPhone starts the 7-day trial by "buying" the App
   * Store's free 7-Day Trial item (trial_7day), and RevenueCat keeps that as
   * a purchase like any other. Counted, it would be a sale of nothing, and
   * a customer who tried it and then bought would show as Paid twice. Only
   * a purchase that took no money can be it, so the product list is read
   * only when one of those is there.
   */
  const free = (body?.items || []).some((p: any) => p?.revenue_in_usd?.gross === 0)
  const trialIds = free ? await trialProductIds() : new Set<string>()
  return (body?.items || []).filter((p: any) => !trialIds.has(String(p?.product_id || ''))).map((p: any) => ({
    store: String(p?.store || 'unknown'),
    at: typeof p?.purchased_at === 'number' ? p.purchased_at : null,
    sandbox: p?.environment === 'sandbox' || p?.store === 'test_store',
    refunded: p?.status === 'refunded',
    product: String(p?.product_id || ''),
    gross: typeof p?.revenue_in_usd?.gross === 'number' ? p.revenue_in_usd.gross : null
  }))
}

/* RevenueCat's own ids for the App Store's free trial item, and the store's name for it. */
let trialIdsKept: Set<string> | null = null
async function trialProductIds(): Promise<Set<string>> {
  if (trialIdsKept) return trialIdsKept
  const ids = new Set<string>([TRIAL_PRODUCT_ID])
  const body = await rcJson('/products?limit=100')
  for (const p of body?.items || []) if (p?.store_identifier === TRIAL_PRODUCT_ID && p?.id) ids.add(String(p.id))
  if (body) trialIdsKept = ids
  return ids
}

/*
 * THE FREE TRIALS, for Sales: whose, when, where, and whether they bought
 * since (20261107_trials.sql owner_trials). Null when the table is not there
 * yet, and then Sales has no trials section rather than a wrong one.
 */
async function trialsList(): Promise<unknown[] | null> {
  try {
    /*
     * Each row as the database gives it, so what 20261125_trial_extensions.sql
     * and 20261211_trial_follow.sql added goes through with nothing to list
     * here: whether the account ever connected a unit, when the trial email
     * went and which, when the follow-up went and what became of it, and the
     * days it was extended by, by whom and when. Never an account's id.
     */
    const rows = await rpc('owner_trials', {})
    return Array.isArray(rows) ? rows : null
  } catch {
    return null
  }
}

/*
 * MORE TIME ON SOMEBODY'S TRIAL, from the Trials page (25 November 2026):
 * `days` more, by Justin's own hand ('owner'), written down by the database
 * (extend_trial, 20261125_trial_extensions.sql), which is also what refuses
 * an account with no trial or one that has the full version. Their app shows
 * the new end the next time it asks the server. Nothing is emailed.
 */
async function extendTrial(found: Record<string, any> | null, email: string, asked: unknown) {
  const account = found?.id ? String(found.id) : null
  if (!account) return { ok: false, found: false, email, message: `No account uses ${email}.` }
  const days = asked === undefined || asked === null ? TRIAL_EXTRA_DAYS : asked
  if (!extraDaysOk(days)) return { ok: false, found: true, email, message: `More time is a whole number of days, from 1 to ${TRIAL_EXTRA_MOST}.` }
  const said = (await rpc('extend_trial', { uid: account, days, who: 'owner' })) as { ok?: boolean; why?: string; ends_at?: string; old_ends_at?: string } | null
  if (said?.ok === true) {
    return { ok: true, found: true, email, days, endsAt: said.ends_at ?? null, was: said.old_ends_at ?? null, message: `${email} has ${days} more ${days === 1 ? 'day' : 'days'}.` }
  }
  const message =
    said?.why === 'none'
      ? `${email} has not started a free trial, so there is nothing to add days to.`
      : said?.why === 'bought'
        ? `${email} has the full version already, so there is no trial to add days to.`
        : 'The database would not add the days.'
  return { ok: false, found: true, email, why: said?.why ?? null, message }
}

/*
 * THE TRIAL EMAIL'S SWITCH, off until he turns it on. Asked with `enabled`
 * exactly true or false it is set; asked with anything else it is only
 * read, which is how the Trials page shows it.
 */
async function trialNudgeSwitch(enabled: unknown) {
  const set = enabled === true || enabled === false
  const on = set ? (await rpc('set_trial_nudge_switch', { turn_on: enabled })) === true : (await rpc('trial_nudge_sending', {})) === true
  return {
    ok: true,
    enabled: on,
    message: !set
      ? `The trial email is ${on ? 'on' : 'off'}.`
      : on
        ? 'The trial email is on. Anybody on their trial’s last day gets it within the hour.'
        : 'The trial email is off. Nothing is sent, and nobody is given more time by itself, until you turn it on.'
  }
}

/*
 * THE TRIAL EMAILS, MARKED [Sample], to read before turning the email on.
 * Sent by the trial-nudge function itself, so the words are the ones a
 * customer would get; it sends them to the address replies go to, his own,
 * and to nobody else. Nothing in the database is touched.
 */
async function trialNudgeSample() {
  const service = env('SUPABASE_SERVICE_ROLE_KEY')
  try {
    const res = await fetch(`${env('SUPABASE_URL')}/functions/v1/trial-nudge`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${service}`, apikey: service, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sample' })
    })
    const body = await res.json().catch(() => ({}))
    if (res.status === 404) return { ok: false, message: 'The trial email isn’t on the server yet, so there is no sample to send.' }
    if (body?.why === 'not configured') return { ok: false, message: 'The server has no mail key set, so nothing was sent.' }
    if (!res.ok || !body?.ok) return { ok: false, message: `The sample didn’t send (${res.status}).` }
    return { ok: true, message: 'The trial emails are on their way to your Gmail, marked [Sample]: the last-day one that adds a week, the last-day one that asks, and the follow-up a week after a trial ends. Replies to the real ones land there too.' }
  } catch (err) {
    return { ok: false, message: `Could not reach the trial email (${String((err as Error)?.message || err).slice(0, 120)}).` }
  }
}

/**
 * Where and on what RevenueCat last saw them, for "which app version".
 *
 * Null when RevenueCat has never seen them (404: an account only ever used
 * on the computer or the website is not one of its customers) and null when
 * it did not answer. Only the second is a gap in a count, so How many people
 * passes `onMiss` to be told of each one; the lookup passes nothing.
 */
async function lastSeen(account: string, onMiss?: () => void) {
  let c: any = null
  try {
    const res = await rc(`/customers/${encodeURIComponent(account)}`)
    if (res.status === 404) return null
    c = res.ok ? await res.json() : null
  } catch {
    c = null
  }
  if (!c) {
    onMiss?.()
    return null
  }
  return {
    first: c.first_seen_at ?? null,
    last: c.last_seen_at ?? null,
    version: c.last_seen_app_version ?? null,
    platform: c.last_seen_platform ?? null,
    platformVersion: c.last_seen_platform_version ?? null,
    country: c.last_seen_country ?? null
  }
}

/** Run `job` over `items`, a few at a time, so a long list does not trip RevenueCat's rate limit. */
async function eachFew<T, R>(items: T[], few: number, job: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(few, items.length) }, async () => {
      while (next < items.length) {
        const i = next++
        out[i] = await job(items[i])
      }
    })
  )
  return out
}

/*
 * SALES AT A GLANCE. Every account the relay's table holds as bought, asked
 * about in turn. The totals are counted by the app, in Justin's own time zone:
 * "today" is his today, not the server's.
 */
const MOST_BUYERS = 500

/*
 * PAID, ACCOUNT NEVER CONFIRMED. A phone that paid before it had an account
 * puts the purchase on the account made on it at once, before its email is
 * confirmed — and if that account is never confirmed (a mistyped address, a
 * confirmation that never came), nothing ever signs in to it. RevenueCat
 * sends no webhook for that move and no app ever asks about the account, so
 * the relay's table has no row for it and the buyers list above never
 * names it. If the same person then paid by card on the website, under the
 * right address, each account holds one purchase and Paid twice cannot see
 * it: the very case it was built for. So recent unconfirmed accounts are
 * asked about too, and any card sale on the website within a day of one of
 * their purchases is named beside it.
 */
const UNCONFIRMED_DAYS = 30
const MOST_UNCONFIRMED = 100
const PAGE = 200
const DAY = 86400000
/* The ways to pay by card, as RevenueCat names the store: shared/admin.mjs calls these "by card on the website". */
const CARD = ['rc_billing', 'stripe', 'paddle']

/* The recent accounts that never confirmed their email, from the account
   service itself. Every page is read, whichever order it answers in: there
   are a few hundred accounts, not millions. */
async function unconfirmedAccounts(): Promise<{ id: string; email: string }[]> {
  const key = env('SUPABASE_SERVICE_ROLE_KEY')
  const since = Date.now() - UNCONFIRMED_DAYS * DAY
  const found: { id: string; email: string }[] = []
  try {
    for (let page = 1; page <= 10 && found.length < MOST_UNCONFIRMED; page++) {
      const res = await fetch(`${env('SUPABASE_URL')}/auth/v1/admin/users?page=${page}&per_page=${PAGE}`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` }
      })
      if (!res.ok) break
      const users = ((await res.json())?.users || []) as { id?: string; email?: string; created_at?: string; email_confirmed_at?: string | null }[]
      for (const u of users) {
        const made = Date.parse(String(u?.created_at || ''))
        if (!(made >= since)) continue
        if (u?.id && !u.email_confirmed_at) found.push({ id: String(u.id), email: String(u.email || '') })
      }
      if (users.length < PAGE) break
    }
  } catch {
    /* Not asked is not none: the rest of the page still stands. */
  }
  return found.slice(0, MOST_UNCONFIRMED)
}

/*
 * HANDLED. "I've already handled this paid twice thing ... I wanna [be able
 * to] mark as completed or so that it doesn't appear anymore after it's been
 * handled." (15 October 2026.) A row he marks is kept in
 * supabase/migrations/20261015_sales_handled.sql by the account, the list
 * ('twice' or 'unconfirmed') and what the row showed: the newest purchase it
 * is about (`until`), how many purchases (`count`), and for a never-confirmed
 * one how many card sales were beside it (`nearCount`). All three are worked
 * out here and put on the row, and the page sends them back as they came, so
 * a mark is always this function's own numbers. Sales leaves the row out
 * only while all three are still no more than that, so the same person
 * paying again shows again, however it happens:
 *
 *   - a purchase dated after the newest one marked;
 *   - a purchase dated BEFORE it that lands on the account later, which is
 *     how paying twice happens here: a phone that bought before it signed in
 *     brings its purchase across with its own date (PAID, ACCOUNT NEVER
 *     CONFIRMED above);
 *   - a card sale on the website to another address, within a day, which
 *     adds nothing to the row's own purchases and is the only sign that a
 *     never-confirmed buyer paid twice. For a never-confirmed row the newest
 *     purchase it is about takes those card sales in too, so a card sale
 *     made after the mark brings the row back by its date alone: whoever
 *     made it, and the same address paying again after its refund as well.
 *
 * The row's own purchases are counted with refunded ones in. RevenueCat keeps
 * a refunded purchase on the account, marked refunded, so that count never
 * goes down: a refund never brings a row back, and a refund followed by a
 * new payment still does (counting only the purchases still paid for, that
 * new payment would just put the count back where it was).
 *
 * The card sales beside a never-confirmed row are counted one sale at a time,
 * refunded ones too, and that count CAN go down: an account whose only
 * purchase was refunded is no longer a paying one (owner_overview lists the
 * active ones), so Sales stops asking about it. That is why the date takes
 * the card sales in. A refund adds no new date, so it never brings the row
 * back, and a new card sale always does, even when the one it replaces has
 * dropped out of the count.
 */
const HANDLED = ['twice', 'unconfirmed']
/* The newest purchase time, as shared/admin.mjs's newestPaid counts it: 0 when none says when. */
const newestOf = (at: (number | null)[]) => {
  const times = at.filter((t): t is number => typeof t === 'number' && Number.isFinite(t))
  return times.length ? Math.max(0, ...times) : 0
}
/* What a mark remembers, as the row it was made from showed it. */
type Mark = { until: number; count: number; near: number }
/* A count the page sends: a whole number, 0 up to `most`. */
const wholeUpTo = (n: unknown, most: number) => (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= most ? n : null)
/* purchasesOf reads at most 100 purchases a person, so no row counts more. */
const MOST_PURCHASES = 100

/* The marks, as `kind:account` → what was marked. Not there (the database
   change not put live yet) is no marks: Sales still stands. A count it does
   not give is 0, which hides nothing. */
async function handledMarks(): Promise<Map<string, Mark> | null> {
  try {
    const rows = await rpc('sales_handled_list', {})
    const marks = new Map<string, Mark>()
    for (const r of (Array.isArray(rows) ? rows : []) as {
      id?: string
      kind?: string
      paid_until?: number | string
      bought_count?: number | string
      near_count?: number | string
    }[]) {
      if (r?.id && r?.kind) {
        marks.set(`${r.kind}:${r.id}`, { until: Number(r.paid_until) || 0, count: Number(r.bought_count) || 0, near: Number(r.near_count) || 0 })
      }
    }
    return marks
  } catch {
    return null
  }
}

async function sales() {
  const overview = ((await rpc('owner_overview', {})) || {}) as {
    accounts?: number
    accounts_day?: number
    accounts_week?: number
    buyers?: { id: string; email: string }[]
  }
  const buyers = (overview.buyers || []).slice(0, MOST_BUYERS)
  let unanswered = 0
  let givenByHand = 0
  const sold: (Sale & { email: string })[] = []
  /*
   * PAID TWICE. A customer bought it on his iPhone and again by card on the
   * website, because the website asked before his phone had signed in. Both
   * are on the one account once it has, so they can be seen here: anybody
   * holding more than one real purchase, meaning money taken, not a test and
   * not refunded.
   */
  const twice: { email: string; stores: string[]; at: (number | null)[]; count: number; until: number }[] = []
  const marks = await handledMarks()
  /* Marked handled, and nothing more since (see HANDLED above): left out, and counted. */
  const handled = { twice: 0, unconfirmed: 0 }
  const isHandled = (kind: 'twice' | 'unconfirmed', id: string, row: { until: number; count: number; nearCount?: number }) => {
    const mark = marks?.get(`${kind}:${id}`)
    return mark !== undefined && row.until <= mark.until && row.count <= mark.count && (row.nearCount ?? 0) <= mark.near
  }
  const answers = await eachFew(buyers, 5, async (b) => ({ b, bought: await purchasesOf(b.id) }))
  for (const { b, bought } of answers) {
    if (!bought) {
      unanswered += 1
      continue
    }
    const real = bought.filter((p) => p.store !== 'promotional')
    if (!real.some((p) => !p.refunded)) givenByHand += 1
    for (const p of real) sold.push({ ...p, email: b.email })
    const paid = real.filter((p) => !p.sandbox && !p.refunded)
    if (paid.length > 1) {
      /* count: every real purchase, refunded ones too, so Handled can tell a new one from a refund. until: the newest one paid for (see HANDLED). */
      const row = { email: b.email, stores: paid.map((p) => p.store), at: paid.map((p) => p.at), count: real.filter((p) => !p.sandbox).length, until: newestOf(paid.map((p) => p.at)) }
      if (isHandled('twice', b.id, row)) handled.twice += 1
      else twice.push(row)
    }
  }
  /* And the accounts nothing has asked about (see PAID, ACCOUNT NEVER CONFIRMED). */
  const known = new Set(buyers.map((b) => b.id))
  const quiet = (await unconfirmedAccounts()).filter((u) => !known.has(u.id))
  const quietAnswers = await eachFew(quiet, 5, async (u) => ({ u, bought: await purchasesOf(u.id) }))
  const neverConfirmed: { id: string; email: string; stores: string[]; at: (number | null)[]; count: number }[] = []
  for (const { u, bought } of quietAnswers) {
    const real = (bought || []).filter((p) => p.store !== 'promotional')
    for (const p of real) sold.push({ ...p, email: u.email })
    const paid = real.filter((p) => !p.sandbox && !p.refunded)
    if (!paid.length) continue
    neverConfirmed.push({ id: u.id, email: u.email, stores: paid.map((p) => p.store), at: paid.map((p) => p.at), count: real.filter((p) => !p.sandbox).length })
  }
  /*
   * A card sale on the website within a day of one of theirs, to another
   * address: maybe the same person, twice. `near` names the addresses with
   * one still paid for. What Handled compares (see HANDLED above) counts the
   * sales themselves, refunded ones too, one sale at a time, so the same
   * address paying again is one more (`nearCount`), and takes their dates
   * into the newest purchase the row is about (`until`), so a card sale made
   * after the mark brings the row back even when the one it replaces was
   * refunded and has dropped out of the count.
   */
  const besideOf = (n: { email: string; at: (number | null)[] }) =>
    sold
      .filter((s) => CARD.includes(s.store) && !s.sandbox && s.email !== n.email && s.at !== null)
      .filter((s) => n.at.some((at) => at !== null && Math.abs((s.at as number) - at) <= DAY))
  const unconfirmed: { email: string; stores: string[]; at: (number | null)[]; count: number; near: string[]; nearCount: number; until: number }[] = []
  for (const { id, ...n } of neverConfirmed) {
    const beside = besideOf(n)
    const near = [...new Set(beside.filter((s) => !s.refunded).map((s) => s.email))]
    const row = { ...n, near, nearCount: beside.length, until: newestOf([...n.at, ...beside.map((s) => s.at)]) }
    if (isHandled('unconfirmed', id, row)) handled.unconfirmed += 1
    else unconfirmed.push(row)
  }
  sold.sort((a, b) => (b.at || 0) - (a.at || 0))
  return {
    ok: true,
    accounts: overview.accounts ?? 0,
    accountsDay: overview.accounts_day ?? 0,
    accountsWeek: overview.accounts_week ?? 0,
    unlocked: buyers.length,
    more: Math.max(0, (overview.buyers || []).length - buyers.length),
    givenByHand,
    unanswered,
    /* The free trials, newest first; null before the table is there. */
    trials: await trialsList(),
    sales: sold,
    /* New: a phone too old to know it leaves it alone. */
    twice,
    /* Newer still, and the same: a purchase on an account nobody ever confirmed. */
    unconfirmed,
    /* And how many of each he marked handled, which are not in the two lists above. */
    handled
  }
}

/*
 * Mark one row handled. Found by the account's address, as Leave them out
 * is, and kept by the account: the list it was on, and what the row showed
 * when he tapped it, as Sales put it on the row: the newest purchase it is
 * about (until, which for a never-confirmed one takes the card sales beside
 * it in), how many purchases (count) and, for a never-confirmed one, how
 * many card sales beside it (nearCount), so any purchase after the mark
 * brings them back (see HANDLED above).
 */
async function markHandled(found: Record<string, any> | null, email: string, kind: unknown, until: unknown, count: unknown, nearCount: unknown) {
  const what = String(kind || '')
  if (!HANDLED.includes(what)) return { ok: false, email, message: 'Only a Paid twice row, or a Paid, account never confirmed row, can be marked handled.' }
  const upTo = typeof until === 'number' ? until : Number.NaN
  if (!Number.isFinite(upTo) || upTo < 0 || upTo > Date.now() + DAY) {
    return { ok: false, email, message: 'That row has no purchase time to mark, so nothing was marked. Refresh the page and try again.' }
  }
  /* A row always has a purchase; a twice row has two. Too high a count would hide the next payment. */
  const bought = wholeUpTo(count, MOST_PURCHASES)
  /* Card sales, not addresses: every account Sales asks about, each with as many purchases as purchasesOf reads. */
  const near = what === 'unconfirmed' ? wholeUpTo(nearCount, (MOST_BUYERS + MOST_UNCONFIRMED) * MOST_PURCHASES) : 0
  if (bought === null || bought < (what === 'twice' ? 2 : 1) || near === null) {
    return { ok: false, email, message: 'That row doesn’t say how many purchases it showed, so nothing was marked. Refresh the page and try again.' }
  }
  const account = found?.id ? String(found.id) : null
  if (!account) return { ok: false, found: false, email, message: `No account uses ${email}, so nothing was marked.` }
  await rpc('mark_sales_handled', { uid: account, what, newest: Math.floor(upTo), bought, near })
  return { ok: true, found: true, email, kind: what, until: Math.floor(upTo), count: bought, nearCount: near, message: `${email} is marked handled.` }
}

/*
 * HOW MANY PEOPLE. "Is there a way for me to see how many users are actively
 * using the app?" Counted from what the server already keeps about every
 * account, and nothing new: when they last signed in, when each of their
 * signed-in devices last checked in (auth.sessions, through account_details),
 * and the app version RevenueCat last saw. No hours, no screens, nothing
 * recorded while the app is in use: the privacy policy says there is no
 * analytics kit, and this keeps that true. The one thing kept for it is each
 * day's totals, numbers that name nobody (usageDay, below), which the
 * privacy policy says too.
 *
 * The answer names nobody. The phone counts it (usageSections in
 * shared/admin.mjs), in Justin's own time zone.
 */
const MOST_PEOPLE = 500
const MONTH = 30 * 86400000

async function usage({ history = true } = {}) {
  const all = ((await rpc('owner_accounts', {})) || {}) as { total?: number; accounts?: { email: string }[] }
  /* Not the hidden accounts the old pairing codes stood for: devices, not people. */
  const listed = all.accounts || []
  const everyone = listed.filter((a) => a?.email && !/@pair\.fractal\.newbold\.cloud$/i.test(a.email))
  const people = everyone.slice(0, MOST_PEOPLE)
  const found = await eachFew(people, 8, (a) => rpc('account_details', { address: a.email }) as Promise<Record<string, any> | null>)
  const when = (at: unknown) => (at ? new Date(String(at)).getTime() || 0 : 0)
  /* How many RevenueCat did not answer about (a refusal, a busy minute), so a short night says so instead of looking like a quiet one. */
  let unanswered = 0
  const missed = () => {
    unanswered += 1
  }
  const out = await eachFew(found, 5, async (d) => {
    if (!d?.id) return null
    const devices = Array.isArray(d.devices) ? d.devices : []
    const latest = Math.max(when(d.last_sign_in), ...devices.map((x: any) => when(x?.last_seen)))
    /* RevenueCat only for anyone about this month: the version is only counted for them. */
    const seen = Date.now() - latest < MONTH || !latest ? await lastSeen(String(d.id), missed) : null
    return { lastSignIn: d.last_sign_in ?? null, devices, seen }
  })
  return {
    ok: true,
    total: Math.max(people.length, (Number(all.total) || 0) - (listed.length - everyone.length)),
    counted: out.filter(Boolean).length,
    unanswered,
    people: out.filter(Boolean),
    /* The days kept for Day by day (usageDays, below), and People answers whatever happens to them. */
    ...(history ? await usageDays() : {})
  }
}

/*
 * The days kept for Day by day, newest first: numbers only, naming nobody.
 * A database without the function answers 404 (PostgREST's PGRST202), and
 * that alone is `days: null`, which the page words as the database change
 * not being live yet. Anything else (a busy minute, a timeout, a 500) is
 * `daysError`, which the page words as "couldn't be read just now": the
 * days are there, and a Refresh should find them.
 */
async function usageDays(): Promise<{ days: unknown; daysError?: true }> {
  try {
    return { days: await rpc('owner_usage_days', { most: 31 }) }
  } catch (err) {
    const said = String((err as Error)?.message || err)
    if (said.startsWith('owner_usage_days: 404 ') || said.includes('PGRST202')) return { days: null }
    console.error(`grant-access: the days kept could not be read (${said.slice(0, 120)})`)
    return { days: null, daysError: true }
  }
}

/*
 * HOW MANY PEOPLE, DAY BY DAY. "A day-by-day history of how many people use
 * the app, on your Developer page" (approved 4 November 2026). Each of the
 * times People counts from keeps only the latest one, so a day can only be
 * counted on that day: the database asks for it a few minutes before each UTC
 * midnight (run_usage_day, supabase/migrations/20261104_usage_days.sql),
 * through the hook below, and this counts exactly what People counts, by the
 * same rule (dayCounts, ../_shared/usage-count.mjs, a copy of
 * shared/usage-count.mjs), and hands the totals to record_usage_day, which
 * keeps only today and only totals. What it answers is totals too.
 *
 * About as many RevenueCat questions as opening People once (one per person
 * about this month, five at a time). Past about 400 people a month that
 * nears RevenueCat's 480 a minute, and both should move to its customer list
 * (GET /customers?limit=100, which carries the same last-seen fields).
 */
async function usageDay() {
  const answer = await usage({ history: false })
  const counts = dayCounts(answer, Date.now())
  const kept = await rpc('record_usage_day', { d: counts.day, counts })
  return { ok: true, day: counts.day, kept: kept === true, counted: counts.counted, unanswered: counts.unanswered }
}

/** The secret the night's call carries, read from where the database keeps it, every time: nothing is held between calls. */
async function usageDayHookSecret(): Promise<string | null> {
  try {
    const value = await rpc('usage_day_hook_secret', {})
    return typeof value === 'string' && value ? value : null
  } catch (err) {
    console.error(`grant-access: could not read the usage-day hook secret (${String((err as Error)?.message || err).slice(0, 80)})`)
    return null
  }
}

/*
 * THE THIRD CALLER: the database, for the night's count, and for nothing
 * else. It cannot send Justin's token, and the service key is not where the
 * database can read it, so it sends a secret it made itself and keeps in its
 * vault (usage_day_hook_secret, its own, so it opens this one door), with the
 * project's public key to get past the gateway (verify_jwt stays on). Compared
 * in full, and both halves must exist; the only action is 'usage-day'.
 */
async function usageDayHook(req: Request, given: string): Promise<Response> {
  const expected = await usageDayHookSecret()
  if (!expected || !given || given !== expected) return json({ ok: false, message: 'Not allowed.' }, 403)
  let input: { action?: unknown } = {}
  try {
    input = await req.json()
  } catch {
    /* an empty body is no action, said below */
  }
  if (input?.action !== 'usage-day') return json({ ok: false, message: 'Unknown action.' }, 400)
  if (!env('REVENUECAT_SECRET')) return json({ ok: false, message: 'The server has no RevenueCat key set.' }, 500)
  try {
    const done = await usageDay()
    console.log(`grant-access: ${done.day} counted (${done.counted} accounts, ${done.unanswered} RevenueCat did not answer about${done.kept ? '' : ', an earlier fuller count kept'})`)
    return json(done)
  } catch (err) {
    console.error(`grant-access: the day could not be counted (${String((err as Error)?.message || err).slice(0, 200)})`)
    return json({ ok: false, message: 'The day could not be counted.' }, 500)
  }
}

/*
 * PAID BUT NO COMPUTER YET. "Get new buyers past 'no computer yet.' ... and a
 * 'paid but stuck' list on your Developer page." Everybody with the full
 * version that no computer app has ever been seen signed in on, with what the
 * setup emails have done for them (supabase/migrations/20261015_setup_reminders.sql
 * keeps those dates; owner_setup_stuck reads them). RevenueCat says how each
 * got it, with the real date: the database only knows the day it first SAW
 * the full version, which for anybody from before the list is a guess on the
 * late side. The words are made on the phone (stuckSections, shared/admin.mjs).
 */
const MOST_STUCK = 200

async function stuck() {
  const answer = ((await rpc('owner_setup_stuck', {})) || {}) as {
    sending?: boolean
    due_first?: number
    due_reminder?: number
    set_up_after?: number
    stuck?: Record<string, any>[]
  }
  const all = Array.isArray(answer.stuck) ? answer.stuck : []
  const rows = all.slice(0, MOST_STUCK)
  const labelled = await eachFew(rows, 5, async (row) => {
    const bought = row?.id ? await purchasesOf(String(row.id)) : null
    /* RevenueCat did not answer: say nothing rather than guess. */
    if (!bought) return { ...row, paid: null }
    let first: Sale | null = null
    for (const p of bought) {
      if (p.store === 'promotional' || p.refunded) continue
      if (!first || (p.at ?? Infinity) < (first.at ?? Infinity)) first = p
    }
    /* A hand-given unlock is a promotional grant, not a purchase: none here. */
    return { ...row, paid: first ? { store: first.store, at: first.at, sandbox: first.sandbox } : { store: 'promotional', at: null, sandbox: false } }
  })
  return {
    ok: true,
    sending: answer.sending === true,
    dueFirst: Number(answer.due_first) || 0,
    dueReminder: Number(answer.due_reminder) || 0,
    setUpAfter: Number(answer.set_up_after) || 0,
    total: all.length,
    stuck: labelled
  }
}

/* The setup emails' switch, off until he turns it on from the list. */
async function reminderSwitch(on: boolean) {
  const sending = (await rpc('set_setup_reminder_switch', { turn_on: on })) === true
  return {
    ok: true,
    sending,
    message: sending
      ? 'Setup emails are on. Anybody due one gets it within the hour.'
      : 'Setup emails are off. Nothing more is sent until you turn them on.'
  }
}

/* Leave somebody out of the setup emails for good, or put them back. */
async function leaveOut(found: Record<string, any> | null, email: string, out: boolean) {
  const account = found?.id ? String(found.id) : null
  if (!account) return { ok: false, found: false, email, message: `No account uses ${email}.` }
  const left = (await rpc('set_setup_left_out', { uid: account, leave_out: out })) === true
  return {
    ok: true,
    found: true,
    email,
    leftOut: left,
    message: left
      ? `${email} is left out. They won’t get the setup emails.`
      : `${email} is back in. They get the setup emails if they still have no computer.`
  }
}

/*
 * TRY THE EMAIL AGAIN. A setup email the mail service refused for the
 * person's address is never tried again by itself (failed_at), and before
 * this only SQL typed by hand could undo it. Now his tap does: the refusal is
 * forgotten and that one email is due again by the usual rule
 * (clear_setup_reminder_refusal), so it goes at the next hourly run if the
 * emails are on and they still have no computer. Never a second copy: a
 * refused email never went.
 */
async function tryAgain(found: Record<string, any> | null, email: string) {
  const account = found?.id ? String(found.id) : null
  if (!account) return { ok: false, found: false, email, message: `No account uses ${email}.` }
  const cleared = (await rpc('clear_setup_reminder_refusal', { uid: account })) === true
  return {
    ok: true,
    found: true,
    email,
    cleared,
    message: cleared
      ? `The email to ${email} will be tried again within the hour, if the setup emails are on and they still have no computer.`
      : `Nothing to them was refused, so there is nothing to try again.`
  }
}

/*
 * BOTH SETUP EMAILS, MARKED [Sample], to read before turning them on. Sent by
 * the setup-reminder function itself, so the words are the ones customers
 * would get, from the one place they are written; it sends them to the
 * address replies go to, his own, and to nobody else.
 */
async function reminderSample() {
  const service = env('SUPABASE_SERVICE_ROLE_KEY')
  try {
    const res = await fetch(`${env('SUPABASE_URL')}/functions/v1/setup-reminder`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${service}`, apikey: service, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sample' })
    })
    const body = await res.json().catch(() => ({}))
    if (res.status === 404) return { ok: false, message: 'The setup email isn’t on the server yet, so there is no sample to send.' }
    if (body?.why === 'not configured') return { ok: false, message: 'The server has no mail key set, so nothing was sent.' }
    if (!res.ok || !body?.ok) return { ok: false, message: `The sample didn’t send (${res.status}).` }
    return { ok: true, message: 'Both setup emails are on their way to your Gmail, marked [Sample]. Replies to the real ones land there too.' }
  } catch (err) {
    return { ok: false, message: `Could not reach the setup email (${String((err as Error)?.message || err).slice(0, 120)}).` }
  }
}

/*
 * "Is there any way we can send an email to them when I grant access to
 * somebody?"
 *
 * The unlock lands without the person knowing, and a tester who is never told
 * goes on seeing a paywall in an app they already closed. So a grant that
 * CHANGED something sends one email, from the same verified address the
 * download link uses. A grant to somebody who already had it sends nothing:
 * pressing Give twice must not mean two emails.
 *
 * Every word is fixed here. The only thing from outside is the recipient, and
 * that is the address on the account itself (account_details), not what was
 * typed into the box: a typo in the box finds no account and never gets here.
 */
const FROM = 'Fractal Remote <noreply@newbold.cloud>'
const SITE = 'https://fractal.newbold.cloud'
/*
 * Where a reply lands: Justin's own inbox, as the setup and trial emails
 * (SETUP_REPLY_TO, the same secret, read the same way; this address is the
 * fallback they use). Until 11 December 2026 this email went from noreply
 * with no reply address at all, so "thanks, how do I connect?" went nowhere.
 */
const DEFAULT_REPLY_TO = 'justinnewbold@gmail.com'
/*
 * How to connect, by the 9 December 2026 rule ("a computer is required ...
 * should be optional for faster speeds and more reliable connections, but
 * not required. And you should not say that."): Bluetooth or a USB cable
 * into the phone first, the computer app after them, optional. Until 11
 * December 2026 it said "you also need the free computer app, which holds
 * the USB cable". The download link follows it on its own line.
 */
export const CONNECT_WORDS =
  'To connect to your Fractal unit, use a Bluetooth MIDI adapter on its MIDI jacks or a USB cable into your phone, with no computer: in the app, Settings → My rig → Bluetooth. The free computer app is optional, for less lag and a steadier connection:'

const escape = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

async function tellThem(to: string): Promise<boolean> {
  const key = env('RESEND_API_KEY')
  if (!key || !to) return false
  const shown = escape(to)
  const html = `
    <div style="font:15px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#1a1d21">
      <p style="margin:0 0 16px;font-size:18px;font-weight:700">You have full access to Fractal Remote.</p>
      <p style="margin:0 0 16px">Everything in the app is unlocked for this account, for good. There is nothing to pay.</p>
      <p style="margin:0 0 20px">Sign in with this email address, <b>${shown}</b>, in the Fractal Remote app on your phone, or on the website:</p>
      <p style="margin:0 0 20px">
        <a href="${SITE}" style="background:#7c5cff;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block;font-weight:600">Open Fractal Remote</a>
      </p>
      <p style="margin:0 0 16px">The phone app is free on the <a href="https://apps.apple.com/app/id6812916461">App Store</a> (iPhone and iPad) and on <a href="https://play.google.com/store/apps/details?id=cloud.newbold.fractalremote">Google Play</a> (Android).</p>
      <p style="margin:0 0 16px">${CONNECT_WORDS}<br><a href="${SITE}/downloads">${SITE}/downloads</a></p>
      <p style="margin:0;color:#8b9099;font-size:13px">If the app was already open, close it and open it again to see the unlock.</p>
    </div>`
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM,
        to: [to],
        reply_to: env('SETUP_REPLY_TO') || DEFAULT_REPLY_TO,
        subject: 'You have full access to Fractal Remote',
        html
      })
    })
    if (!res.ok) console.error('grant-access: the email was refused', res.status, await res.text())
    return res.ok
  } catch (err) {
    console.error('grant-access: the email did not go', err)
    return false
  }
}

/* One address, one domain with a dot, no spaces or separators: the same rule
   as download-link's, because this is typed into a box too. */
const LOOKS_LIKE_EMAIL = /^[^@\s,;<>"]+@[^@\s,;<>".]+\.[^@\s,;<>"]{2,}$/

/*
 * An address nobody has signed up with yet.
 *
 * "So I can't give access to someone until after they have created an account
 * themselves?" Now he can: Give access puts it on the waiting list
 * (supabase/migrations/20260924_waiting_grants.sql), and the first time that
 * person signs in, the entitlement function claims it through here. Check says
 * whether it is waiting; Take it back takes it off.
 */
async function noAccountYet(action: string, email: string): Promise<Record<string, unknown>> {
  const waiting = Boolean(await rpc('is_waiting_grant', { address: email }))
  if (action === 'grant') {
    if (email.length > 254 || !LOOKS_LIKE_EMAIL.test(email)) {
      return { ok: false, found: false, email, message: `${email} does not look like an email address, so nothing was added.` }
    }
    await rpc('wait_for_grant', { address: email })
    return {
      ok: true,
      found: false,
      waiting: true,
      email,
      message: `${email} hasn't signed up yet, so they're on the waiting list. The first time they sign in with this email, they'll be unlocked and emailed to say so.`
    }
  }
  if (action === 'revoke') {
    const dropped = Boolean(await rpc('drop_waiting_grant', { address: email }))
    return {
      ok: true,
      found: false,
      waiting: false,
      email,
      message: dropped ? `${email} is off the waiting list.` : `No account uses ${email}, and they weren't on the waiting list.`
    }
  }
  if (action === 'claim') return { ok: false, found: false, email, message: 'No account.' }
  return {
    ok: true,
    found: false,
    waiting,
    email,
    message: waiting
      ? `${email} hasn't signed up yet. They're on the waiting list, and will be unlocked the first time they sign in.`
      : `No account uses ${email} yet. Give access puts them on the waiting list, and they're unlocked the first time they sign in.`
  }
}

/*
 * CONFIRM SOMEBODY'S EMAIL BY HAND.
 *
 * "How can I resend a verification email to this person. He said he didn't
 * get it. Can we set up a way for me to do that myself?" Resend shows the
 * confirmation emails as delivered, and people still say they never saw them:
 * most likely Spam or Promotions. Sending it again is already on the page
 * (signInHelp in shared/admin.mjs); this is for when that does not help. It
 * marks the address confirmed, as tapping the link would, through the account
 * service's own admin call, so they sign in with the password they chose.
 *
 * Nothing is emailed and nothing else about the account changes. Only an
 * address that already has an account, and only behind the lock below.
 */
async function confirmByHand(found: Record<string, any> | null, email: string): Promise<Response> {
  const account = found?.id ? String(found.id) : null
  if (!account) return json({ ok: false, found: false, email, message: `No account uses ${email}, so there is nothing to confirm.` })
  if (found?.confirmed) return json({ ok: true, found: true, already: true, email, message: `${email} had already confirmed their email.` })
  const key = env('SUPABASE_SERVICE_ROLE_KEY')
  const res = await fetch(`${env('SUPABASE_URL')}/auth/v1/admin/users/${encodeURIComponent(account)}`, {
    method: 'PUT',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email_confirm: true })
  })
  /* Logged by the account's id, never the address, and not the answer's body,
     which could carry it. */
  if (!res.ok) {
    console.error(`grant-access: the account service would not confirm ${account} (${res.status})`)
    return json({ ok: false, found: true, email, message: `The account service would not confirm it (${res.status}).` }, 502)
  }
  console.log(`grant-access: confirmed ${account} by hand`)
  return json({ ok: true, found: true, confirmed: true, email, message: `${email} is confirmed. They can sign in now.` })
}

/*
 * EVERYONE WITH AN ACCOUNT, MARKED. The list as owner_accounts gives it, and
 * three things on top, so the page can keep Delete off the two accounts that
 * must never go without ever knowing their addresses' rules itself:
 *
 *   review   Apple's review login, by its digest (REVIEW_LOGINS above)
 *   admin    an ADMINS account, his own: its address read from the account
 *            service by its id, the id being the lock, never the address
 *   deletes  this server can delete, so the page may offer it at all; an
 *            older one sends no such word, and no row offers Delete
 *
 * Only marks: the server refuses both accounts in deleteByHand whatever the
 * page sends, and a look that fails here marks nothing and takes nothing
 * away. The list itself is as it was.
 */
async function adminAddresses(): Promise<string[]> {
  const key = env('SUPABASE_SERVICE_ROLE_KEY')
  const found = await Promise.all(
    ADMINS.map(async (id) => {
      try {
        const res = await fetch(`${env('SUPABASE_URL')}/auth/v1/admin/users/${encodeURIComponent(id)}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
        if (!res.ok) return ''
        const user = await res.json()
        return String(user?.email || '').trim().toLowerCase()
      } catch {
        return ''
      }
    })
  )
  return found.filter(Boolean)
}

/*
 * THE NAME ON AN ACCOUNT, for the Customer lookup and Everyone with an
 * account. Create account asks for a first and a last name since 5 November
 * 2026 and keeps them on the account itself, as the account service's
 * user_metadata (shared/account-name.mjs, the source of the two keys and of
 * how they are put together; a test holds this copy to it). Read from the
 * account service here, so no database function changes: an account made
 * before then has none, and says '' rather than nothing, so the page can
 * tell "no name" from a server too old to have asked.
 */
const NAME_KEYS = { first: 'first_name', last: 'last_name' }
const cleanName = (typed: unknown) => String(typed ?? '').replace(/\s+/g, ' ').trim()
const nameOn = (meta: Record<string, unknown> | null | undefined) =>
  meta && typeof meta === 'object' ? [meta[NAME_KEYS.first], meta[NAME_KEYS.last]].map(cleanName).filter(Boolean).join(' ') : ''

/* One account's name, by its id; null when it could not be asked, which is not "none". */
async function nameOf(id: string): Promise<string | null> {
  const key = env('SUPABASE_SERVICE_ROLE_KEY')
  try {
    const res = await fetch(`${env('SUPABASE_URL')}/auth/v1/admin/users/${encodeURIComponent(id)}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
    if (!res.ok) return null
    return nameOn((await res.json())?.user_metadata)
  } catch {
    return null
  }
}

/* Every account's name, by its lower-case address, read page by page as unconfirmedAccounts reads them. Empty if it could not be asked. */
async function namesByEmail(): Promise<Map<string, string>> {
  const key = env('SUPABASE_SERVICE_ROLE_KEY')
  const names = new Map<string, string>()
  try {
    for (let page = 1; page <= 10; page++) {
      const res = await fetch(`${env('SUPABASE_URL')}/auth/v1/admin/users?page=${page}&per_page=${PAGE}`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` }
      })
      if (!res.ok) break
      const users = ((await res.json())?.users || []) as { email?: string; user_metadata?: Record<string, unknown> }[]
      for (const u of users) {
        const at = String(u?.email || '').trim().toLowerCase()
        const name = nameOn(u?.user_metadata)
        if (at && name) names.set(at, name)
      }
      if (users.length < PAGE) break
    }
  } catch {
    /* Not asked is not none: the list still stands, without names. */
  }
  return names
}

async function markEveryone(list: Record<string, any>) {
  if (!Array.isArray(list.accounts)) return { ...list, deletes: true }
  const [admins, names] = await Promise.all([adminAddresses(), namesByEmail()])
  const accounts = await Promise.all(
    list.accounts.map(async (a: Record<string, any>) => {
      const at = String(a?.email || '').trim().toLowerCase()
      return {
        ...a,
        ...(names.has(at) ? { name: names.get(at) } : {}),
        ...((await isReviewLogin(at)) ? { review: true } : {}),
        ...(at && admins.includes(at) ? { admin: true } : {})
      }
    })
  )
  return { ...list, accounts, deletes: true }
}

/*
 * DELETE AN ACCOUNT FOR GOOD, FROM DEVELOPER → ACCOUNTS.
 *
 * "How do I remove accounts altogether like the irecon one that's
 * misspelled?" (Justin, 2 November 2026.) An account made with a typo in its
 * address can never be signed in to by its owner, and only the Supabase
 * dashboard could delete it. Now his page can, the same way a person deleting
 * their own account in the app does: ../_shared/forget-account.ts is the one
 * place that says what goes with it (rows, report pictures and videos, the
 * note about report emails, the account, its RevenueCat customer).
 *
 * THREE ACCOUNTS NEVER GO, whatever the page sends, and the page is told so in
 * words: an ADMINS account, his own (deleting it would take every tool on
 * both ends with it, shared/admin.mjs ADMINS says why), and the stores' review
 * logins (REVIEW_LOGINS and GOOGLE_REVIEW_LOGIN), which Apple and Google sign
 * in with at every review.
 *
 * ASKED TWICE. Without { confirm: 'delete' } it deletes nothing: it looks,
 * and answers with the account's id and what it holds (`paid`), for the
 * page's question (accountDeleteAsk in shared/admin.mjs). With it, the id
 * that look gave has to come back, and the id and the address have to be the
 * account the server finds now: an account deleted and made again under the
 * same address in between is somebody else, and is not deleted. The list
 * itself carries no ids.
 */
type DeleteInput = { id?: unknown; confirm?: unknown }

async function deleteByHand(found: Record<string, any> | null, email: string, input: DeleteInput): Promise<Response> {
  const account = found?.id ? String(found.id) : null
  if (!account) return json({ ok: false, found: false, email, message: `No account uses ${email} any more, so nothing was deleted.` })
  const address = String(found?.email || '').trim().toLowerCase()
  if (ADMINS.includes(account)) {
    return json({ ok: false, found: true, kept: 'admin', email, message: 'That’s your own account, which holds every tool on this page, so it can’t be deleted from here.' }, 403)
  }
  if (await isReviewLogin(address)) {
    return json({ ok: false, found: true, kept: 'review', email, message: 'That’s Apple’s review login. Apple signs in with it for every review, so it stays.' }, 403)
  }
  if ((await digestOf(address)) === GOOGLE_REVIEW_LOGIN) {
    return json({ ok: false, found: true, kept: 'review', email, message: 'That’s Google’s review login. Google signs in with it for every review, so it stays.' }, 403)
  }

  if (input.confirm !== 'delete') {
    /* The look: who it is now, and what goes with it. Unknown is null, never a guess. */
    const bought = await purchasesOf(account)
    const kept = (bought || []).filter((p) => !p.refunded && !p.sandbox)
    const stores = [...new Set(kept.filter((p) => p.store !== 'promotional').map((p) => p.store))]
    /*
     * Given by hand: a grant, or an unlock with no store purchase behind it.
     * But an unlock whose only purchase was a test one (TestFlight, a
     * sandbox) is that test purchase's, and is said as one, never as a full
     * version he gave them.
     */
    const granted = kept.some((p) => p.store === 'promotional')
    const testOnly = !stores.length && !granted && (bought || []).some((p) => !p.refunded && p.sandbox)
    const byHand = !stores.length && (granted || (found?.unlock?.active === true && !testOnly))
    const test = testOnly
    return json({ ok: true, found: true, ask: true, email: address, id: account, paid: bought ? { stores, byHand, test } : null })
  }

  if (String(input.id || '') !== account || email !== address) {
    return json({ ok: false, found: true, email, message: `${email} isn’t the account the page last looked at any more, so nothing was deleted. Refresh and try again.` }, 409)
  }
  const done = await forgetAccount(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { id: account, email: address }, 'grant-access')
  /* Logged by the account's id, never the address, as Confirm now is. */
  if (!done.ok) {
    console.error(`grant-access: could not delete ${account} (${done.why})`)
    return json({ ok: false, found: true, email, message: 'The account could not be deleted. Try again in a minute.' }, 502)
  }
  console.log(`grant-access: deleted ${account} by hand`)
  return json({ ok: true, found: true, deleted: true, email, message: `${email} is deleted, with everything saved under it.` })
}

/** The plain sentence for a RevenueCat refusal. */
async function refusal(res: Response, doing: string): Promise<string> {
  const said = await res.text().catch(() => '')
  if (res.status === 401 || res.status === 403) {
    return `RevenueCat would not let this ${doing}. In RevenueCat, open Project settings → API keys, and give the secret key "Customer information" read and write.`
  }
  return `RevenueCat could not ${doing} (${res.status}${said ? `: ${said.slice(0, 160)}` : ''}).`
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ ok: false, message: 'Method not allowed' }, 405)

  /* The night's count for Day by day, by the database's own secret, before any token is read (usageDayHook, above). */
  const hook = req.headers.get('x-hook-secret')
  if (hook !== null) return await usageDayHook(req, hook)

  const auth = req.headers.get('Authorization') || ''
  const token = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : ''
  /*
   * Two callers by token, and only two. Justin, proved by his signed token. And the
   * entitlement function beside this one, proved by the service role key that
   * Supabase gives every function here and nothing outside it: that is how a
   * waiting address is claimed when its owner first signs in, and 'claim' is
   * the only thing it may ask for.
   */
  const service = env('SUPABASE_SERVICE_ROLE_KEY')
  const internal = Boolean(token && service && token === service)
  const me = token && !internal ? await caller(token) : null
  /* The lock. Anybody else gets the same answer as nobody at all. */
  if (!internal && (!me || !ADMINS.includes(me.id))) return json({ ok: false, message: 'Not allowed.' }, 403)

  let input: { action?: string; email?: string; on?: unknown; out?: unknown; kind?: unknown; until?: unknown; count?: unknown; nearCount?: unknown; days?: unknown; enabled?: unknown } & DeleteInput = {}
  try {
    input = await req.json()
  } catch {
    /* an empty body is a missing email, said below */
  }
  const action = String(input.action || 'check')
  const email = String(input.email || '').trim().toLowerCase()
  const ACTIONS = ['check', 'grant', 'revoke', 'confirm', 'sales', 'accounts', 'usage', 'trials', 'stuck', 'reminders', 'leave-out', 'try-again', 'reminder-sample', 'handled', 'delete', 'extend-trial', 'trial-nudge-switch', 'trial-nudge-sample']
  if (internal ? action !== 'claim' : !ACTIONS.includes(action)) {
    return json({ ok: false, message: 'Unknown action.' }, 400)
  }
  if (!['sales', 'accounts', 'usage', 'trials', 'stuck', 'reminders', 'reminder-sample', 'trial-nudge-switch', 'trial-nudge-sample'].includes(action) && !email.includes('@')) return json({ ok: false, message: 'Type the email address they signed up with.' }, 400)
  if (!env('REVENUECAT_SECRET')) return json({ ok: false, message: 'The server has no RevenueCat key set.' }, 500)

  try {
    if (action === 'sales') return json(await sales())
    if (action === 'usage') return json(await usage())
    /*
     * "Can we add people that are on trials currently into the developer
     * section?" (8 November 2026.) The free trials and nothing else: one
     * query, no RevenueCat, so the Trials page opens at once (trialsPageSections
     * in shared/admin.mjs words it). Null, before the table is there.
     */
    if (action === 'trials') return json({ ok: true, trials: await trialsList() })
    /* "How do I see a list of who has set up an account?" Marked, so Delete stays off the two that must never go (markEveryone above). */
    if (action === 'accounts') return json(await markEveryone({ ok: true, ...((await rpc('owner_accounts', {})) as Record<string, unknown>) }))
    /* Paid but no computer yet, and the setup emails (see stuck() above). Only exactly true turns them on. */
    if (action === 'stuck') return json(await stuck())
    if (action === 'reminders') return json(await reminderSwitch(input.on === true))
    if (action === 'reminder-sample') return json(await reminderSample())
    /* The trial email (25 November 2026): its switch, read or set, and the trial emails to his own inbox. */
    if (action === 'trial-nudge-switch') return json(await trialNudgeSwitch(input.enabled))
    if (action === 'trial-nudge-sample') return json(await trialNudgeSample())

    const found = (await rpc('account_details', { address: email })) as Record<string, any> | null
    /* More days on their trial, by his hand (extendTrial above). */
    if (action === 'extend-trial') return json(await extendTrial(found, email, input.days))
    if (action === 'leave-out') return json(await leaveOut(found, email, input.out !== false))
    if (action === 'try-again') return json(await tryAgain(found, email))
    /* A row of Sales at a glance, dealt with (see markHandled above). */
    if (action === 'handled') return json(await markHandled(found, email, input.kind, input.until, input.count, input.nearCount))
    const account = found?.id ? String(found.id) : null
    /* Before the waiting list: an address with no account has nothing to confirm. */
    if (action === 'confirm') return await confirmByHand(found, email)
    /* Nor anything to delete; and the waiting list is never touched by asking (see deleteByHand above). */
    if (action === 'delete') return await deleteByHand(found, email, input)
    if (!account) return json(await noAccountYet(action, email))

    /* A claim is only ever for an address Justin put on the list. */
    if (action === 'claim' && !(await rpc('is_waiting_grant', { address: email }))) {
      return json({ ok: false, message: 'Not waiting.' }, 404)
    }
    const entitlement = await entitlementId()
    if (!entitlement) return json({ ok: false, message: 'Could not find the unlock in RevenueCat.' }, 502)

    /* Whether this grant is news to them, which is when they are told. */
    const giving = action === 'grant' || action === 'claim'
    const before = giving ? await unlocked(account, entitlement) : false

    if (giving) {
      /* RevenueCat only grants to a customer it knows; somebody who has never
         opened the app signed in is not one yet. Creating one that exists
         answers 409, which is fine. */
      const known = await rc(`/customers/${encodeURIComponent(account)}`)
      if (known.status === 404) {
        const made = await rc('/customers', { method: 'POST', body: JSON.stringify({ id: account }) })
        if (!made.ok && made.status !== 409) return json({ ok: false, message: await refusal(made, 'add them as a customer') }, 502)
      }
      const res = await rc(`/customers/${encodeURIComponent(account)}/actions/grant_entitlement`, {
        method: 'POST',
        body: JSON.stringify({ entitlement_id: entitlement, expires_at: FOREVER })
      })
      if (!res.ok) return json({ ok: false, message: await refusal(res, 'give them the unlock') }, 502)
      await rpc('record_entitlement', { uid: account, is_active: true, from_source: 'revenuecat' })
      /* Given, so no longer waiting — whichever way it was given. */
      await rpc('drop_waiting_grant', { address: email })
    }

    if (action === 'revoke') {
      const res = await rc(`/customers/${encodeURIComponent(account)}/actions/revoke_granted_entitlement`, {
        method: 'POST',
        body: JSON.stringify({ entitlement_id: entitlement })
      })
      if (!res.ok && res.status !== 404) return json({ ok: false, message: await refusal(res, 'take the unlock back') }, 502)
    }

    const has = await unlocked(account, entitlement)
    /* The relay's table follows RevenueCat's answer, whichever way it went. */
    if (action !== 'check') await rpc('record_entitlement', { uid: account, is_active: has, from_source: 'revenuecat' })

    const told = giving && has && !before ? await tellThem(String(found?.email || email)) : null
    if (action === 'claim') return json({ ok: true, unlocked: has, emailed: told === true })

    /* The Customer lookup. Asked after the change, so it shows the result. */
    const [bought, seen, waiting, name] = await Promise.all([
      purchasesOf(account),
      lastSeen(account),
      /*
       * Only for an account that never confirmed, which is when Confirm now is
       * offered. The waiting list is claimed at the first sign-in, and the
       * confirmation email was the only proof of whose address it is, so
       * confirming by hand hands the unlock to whoever made the account: the
       * page says so before he taps it. Unknown is not a reason to fail the
       * lookup.
       */
      found?.confirmed ? false : rpc('is_waiting_grant', { address: email }).then(Boolean, () => null),
      /* The first and last name it was made with, '' for an account made before names were asked (nameOf above). */
      nameOf(account)
    ])
    const details = {
      name,
      signedUp: found?.signed_up ?? null,
      confirmed: found?.confirmed ?? null,
      lastSignIn: found?.last_sign_in ?? null,
      devices: found?.devices || [],
      /* One of the accounts shared/owner-unlock.mjs unlocks without a purchase. */
      owner: found?.unlock?.source === 'owner',
      purchases: bought,
      seen,
      waiting
    }
    const message =
      action === 'grant'
        ? before
          ? `${email} already had the unlock, so no email was sent.`
          : told
            ? `${email} has the unlock now, and they've been emailed to say so.`
            : `${email} has the unlock now. The email to tell them did not go out, so let them know yourself. They may need to close and reopen the app.`
        : action === 'revoke'
          ? has
            ? `The unlock given here is taken back, but ${email} still has one — they bought it, and a purchase is not touched here.`
            : `${email} no longer has the unlock.`
          : has
            ? `${email} has the unlock.`
            : `${email} has an account but not the unlock.`
    return json({ ok: true, found: true, email, unlocked: has, emailed: told === true, message, details })
  } catch (err) {
    console.error(`grant-access: ${err}`)
    return json({ ok: false, message: `Something went wrong: ${String((err as Error)?.message || err).slice(0, 200)}` }, 500)
  }
})

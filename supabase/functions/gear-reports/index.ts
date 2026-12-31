/**
 * WHAT WORKS — read inside the app, by Justin only.
 *
 * Every note a phone sends after its owner said Yes to "Help make Fractal
 * Remote better?" lands in public.gear_reports
 * (migrations/20261026_gear_reports.sql, with a USB cable's 'usb' and the two
 * times, connect_ms and tap_ms, from 20261104_gear_reports_usb_and_times.sql),
 * which no client may read back.
 * This reads it with the service role, for one caller: the owner's account,
 * proved by a token Supabase has signed. The same lock as owner-messages and
 * grant-access, on the same account id: test/gear-share.mjs holds this copy
 * to shared/admin.mjs.
 *
 *   list   the newest notes (up to MOST), every field but the row's id;
 *          the phone adds them up into Settings → Developer → What works
 *          (mobile/src/lib/gear-share-rules.js gearSections)
 *   use    what gets used, the last 90 days of public.feature_use
 *          (migrations/20261231_feature_use.sql), for What gets used
 *          (mobile/src/lib/feature-use-rules.js usedSections)
 *
 * Read-only, but for the sweep (public.sweep_gear_reports), asked for on the
 * way, so no page shows a note older than the privacy page says is kept.
 * Nothing here can change a note.
 */

/* His account's id, as in grant-access: never a hash of an address, which a made-up address could match. */
const ADMINS = ['7dfe6912-e43b-49bf-84e4-b56afbd442b1']

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

const env = (name: string) => Deno.env.get(name) || ''

/** Who is calling, from their signed token. */
async function caller(token: string): Promise<{ id: string } | null> {
  try {
    const res = await fetch(`${env('SUPABASE_URL')}/auth/v1/user`, {
      headers: { apikey: env('SUPABASE_ANON_KEY') || env('SUPABASE_SERVICE_ROLE_KEY'), Authorization: `Bearer ${token}` }
    })
    if (!res.ok) return null
    const user = await res.json()
    return user?.id ? { id: String(user.id) } : null
  } catch {
    return null
  }
}

const service = () => {
  const key = env('SUPABASE_SERVICE_ROLE_KEY')
  return { apikey: key, Authorization: `Bearer ${key}` }
}

/** The most notes one answer carries, newest first. */
const MOST = 20000

/**
 * The notes, read as the service role, until an answer comes back empty: the
 * project gives a thousand rows at a time and no more (its "Max rows"),
 * whatever `limit` asks for, and says nothing of the ones it left out.
 */
async function rows(table: 'gear_reports' | 'feature_use', query: string): Promise<Record<string, unknown>[]> {
  const all: Record<string, unknown>[] = []
  while (all.length < MOST) {
    const res = await fetch(`${env('SUPABASE_URL')}/rest/v1/${table}?${query}&limit=1000&offset=${all.length}`, { headers: service() })
    if (!res.ok) throw new Error(`${table}: ${res.status} ${await res.text()}`)
    const page = await res.json()
    if (!page.length) break
    all.push(...page)
  }
  return all
}

/** Anything past its two years, gone. A failure is logged and the page still answers. */
async function sweep(): Promise<void> {
  try {
    const res = await fetch(`${env('SUPABASE_URL')}/rest/v1/rpc/sweep_gear_reports`, {
      method: 'POST',
      headers: { ...service(), 'Content-Type': 'application/json' },
      body: '{}'
    })
    if (!res.ok) console.error(`gear-reports: sweep ${res.status} ${await res.text()}`)
  } catch (err) {
    console.error(`gear-reports: sweep ${err}`)
  }
}

const LIST =
  'select=created_at,via,unit,firmware,adapter,outcome,computer_os,computer_version,phone_os,phone_os_version,phone_model,app_version,connect_ms,tap_ms&order=created_at.desc,id'
const USE = 'select=day,tag,plan,via,unit,runs,secs,screens,uses,choices,phone_os,phone_model,app_version&order=day.desc,id'
const USE_DAYS = 90

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ ok: false, message: 'Method not allowed' }, 405)

  const auth = req.headers.get('Authorization') || ''
  const token = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : ''
  const me = token ? await caller(token) : null
  /* The lock, before anything is read. */
  if (!me || !ADMINS.includes(me.id)) return json({ ok: false, message: 'Not allowed.' }, 403)

  let input: { action?: string } = {}
  try {
    input = await req.json()
  } catch {
    /* an empty body is a list */
  }
  const action = String(input.action || 'list')
  if (action !== 'list' && action !== 'use') return json({ ok: false, message: 'Unknown action.' }, 400)

  try {
    await sweep()
    if (action === 'use') {
      const from = new Date(Date.now() - USE_DAYS * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
      return json({ ok: true, use: await rows('feature_use', `day=gte.${from}&${USE}`) })
    }
    return json({ ok: true, reports: await rows('gear_reports', LIST) })
  } catch (err) {
    console.error(`gear-reports: ${err}`)
    return json({ ok: false, message: 'The notes could not be read just now.' }, 502)
  }
})

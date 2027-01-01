/**
 * The phone end of the link to the Mac.
 *
 * ForgeFX on the Mac acts as a host agent: signed in to Supabase, it subscribes
 * to the private channel `remote:<uid>` and executes allowlisted requests
 * against its own local server, replying on the same channel. This is the other
 * end of that — the phone in your hand at the far side of a stage.
 *
 * The channel is private and RLS-scoped to one user, so both ends must be
 * signed in as the same person. That is the whole of the security model, and it
 * is a good one: nobody else can join, by construction rather than by
 * convention.
 *
 * This is a port of src/lib/remote.js, not a redesign. Every behaviour here was
 * paid for on a stage — the grace period around a dropped socket, the roll call
 * that counts how many Macs are listening, the refusal to write while more than
 * one is. Three things differ, and only because the platform differs: the
 * session is kept in AsyncStorage rather than localStorage, payloads are
 * decoded without browser APIs (see decode.js), and the rules that must match
 * the host word for word are a generated copy (see relay-rules.js).
 */
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient, isAuthRetryableFetchError } from '@supabase/supabase-js'
import { logDebug } from './debugLog'

import { DEFAULT_PROJECT } from './project'
import { decode } from './decode'
import { withRetry } from './retry'
import { accountFetch, pageWords } from './accountFetch'
import { socketWatch } from './socketWatch'
import {
  RELAY_GRACE,
  NOT_IN_INBOX,
  explainAuth,
  forbiddenRemotely,
  notConfirmed,
  sentAgain,
  hostConflict as conflictBetween,
  hostNamesFrom as namesFrom,
  firstUnitHost,
  onceNames,
  rollCallLine,
  unitChoices,
  unitCards,
  unitFrom,
  OTHERS_READ,
  PLAYING_ASK_MS,
  othersToAsk,
  playingFrom,
  repeatable,
  timeoutFor,
  notSentError,
  pastDeadline,
  newestPresses,
  sendsOnce,
  tapDeadline,
  readPicks,
  writePicks,
  pickEntry,
  tapsGoTo,
  knownAfter,
  countsFree,
  hadTwo,
  mayBeTwo
} from './relay-rules'
import { CODE_DIDNT_WORK, CODE_NOT_DIGITS, CONFIRMED_SIGN_IN, cleanCode, codeRefused } from './confirm-code'
import { deviceNoun } from './device-word'
import { NAME_KEYS, nameChange, nameData } from './account-name'

export { DEFAULT_PROJECT, RELAY_GRACE, forbiddenRemotely, explainAuth, NOT_IN_INBOX, sentAgain }

let client = null
let channel = null // the joined channel, and null the moment it stops being joined
let session = null // what we built: the channel object and the client it belongs to
let userId = null
/* supabase-js's own sign-out, while it is still finishing after signOut has gone on without it; null otherwise (see signOut). */
let signingOut = null
/*
 * A rejoin is under way. Between disconnect tearing the old session down and
 * the new one being registered there is no session at all, and a request caught
 * in that window would otherwise be told "not connected" and give up — over a
 * link that was seconds from coming back.
 */
let connecting = false
/* That join itself, shared by everybody who asks for one while it runs (remoteConnect). */
let joining = null
let hostSeen = false
let answeredAt = 0

const waiting = new Map()
const listeners = new Set()
const watchers = new Set()
const seers = new Set()

/* Every Mac that answered the last roll call, by the name it calls itself. */
let hosts = []
/* And the answers they were read from, kept as they came: what each said beside its name (version, kind, update) is read from them for Which unit, his account (lib/hostUpdateHere, hostUpdate hostFactsFrom). */
let rollAnswers = []
/** Which of them requests are addressed to. Null while there is only one. */
let chosen = null
/* The other computers whose events were dropped on this connection, each said once in the log (the 'evt' handler). */
const eventsNotUsed = new Set()
/** How that one was chosen, for the log: 'pick' or 'first' (see rollCallLine). */
let chosenWhy = null
/** Whether addressing one Mac has been PROVED to leave the others out. */
let targeted = false
/** Which unit each of them is driving, by name, when it could be told: see readUnits. */
let units = {}
/** Roll calls in progress: an id, and every answer that has come back to it. */
const censuses = new Map()
/*
 * The computer picked under Which unit on this account, and whether the last
 * roll call this account finished heard two or more (readPick): null until
 * the disk has been read for the account signed in.
 */
let pickRecord = null
/** Reads waiting for the roll call to say who they are asked of: see holdReads. */
let readsHeld = null
/** The computer a read is asked of by name before the proof is in, or null: see holdReads. */
let readsTo = null
/** Who each read since the link came up was asked of ('' for nobody in particular), to the end of its roll call. */
let readsAsked = null
/** The same, for the last roll call that finished: see remoteReadsAskedOf. */
let rollCallAsked = null
/** The computer a TAP is asked of by name while the count is still running, or null while it has to wait for it (shared relay-rules tapsGoTo). */
let tapsTo = null
/** What the taps waiting for that wait on: opened as a name comes, and when the count ends. */
let tapsGate = null
/** A pick made under Which unit, being proved or waiting for a count to end first: no tap goes ahead of it. */
let proving = null
/** Whether a roll call has been started on this link, and whether one has finished with anybody in it. */
let countTried = false
let countedOnLink = false
/*
 * A ROLL CALL THE CHANNEL DROPPED UNDER IS NOT A ROLL CALL. realtime-js
 * rejoins the same channel after a drop, so the link this module sees never
 * ends: a count whose questions went into the drop (the pick's proof among
 * them, unanswered) was kept as the one count of the link, the pick never
 * proved, and from then on every read went to whoever answered first and
 * every write to every computer, for the rest of the link. `drops` counts
 * this link's drops, so a count or a proof can tell one happened under it;
 * `recountOwed` is a count cut short that way, taken again when the channel
 * is back (remoteCountDue), with writes waiting for it meanwhile (countDone).
 * Only on an account that has two computers or may have (takeCensus): one
 * computer goes on exactly as before.
 */
let drops = 0
let recountOwed = false
/** Writes waiting for that count to begin: opened the moment one does, or the link goes (owedOver). */
let owedGate = null
/*
 * THE PICK THAT DID NOT ANSWER, while another is driven in its place: Play
 * says so, with Keep this one and the list (shared relay-rules
 * missingPickCard), and Which unit lists it grayed with Forget. Null when
 * the pick is driven, nothing was picked, or one computer answered.
 */
let missingPick = null
/** How many answered the last pick's proof: 0 is no answer, never a computer app too old (rollCallLine). And the drops before it was asked (cutShort). */
let proofAnswers = null
let proofFrom = null

/* ------------------------------------------------------------------ */
/* Signing in                                                          */
/* ------------------------------------------------------------------ */

/**
 * One client for the life of the app.
 *
 * supabase-js writes its session through the storage adapter it was built
 * with, so building a second one mid-session gives you two views of the same
 * account that disagree about whether it is signed in. `remoteConnect` already
 * refuses to reuse a channel that belongs to a different client; this keeps
 * there from being a different client to begin with.
 */
function supabase() {
  if (!client) {
    client = createClient(DEFAULT_PROJECT.url, DEFAULT_PROJECT.anonKey, {
      global: { fetch: accountFetch },
      /*
       * A socket that died quietly — the phone stepped from wifi to cellular,
       * the screen locked — is only found out by a missed heartbeat, and the
       * default is one every twenty-five seconds. Ten, so a dead link is
       * noticed inside twenty seconds rather than fifty.
       *
       * And the socket's own log is listened to for one thing (socketWatch):
       * a socket that fails says why in its close, which no channel is told.
       */
      realtime: { heartbeatIntervalMs: HEARTBEAT_MS, logger: socketWatch((words) => logDebug('relay', 'socket closed after an error', words)) },
      auth: {
        storage: AsyncStorage,
        persistSession: true,
        autoRefreshToken: true,
        /*
         * A phone has no URL to read a session out of. Left on, supabase-js
         * looks for one at startup and, on some versions, warns about a
         * `window` it will never find.
         */
        detectSessionInUrl: false
      }
    })
  }
  return client
}

export const supabaseClient = () => supabase()

export async function signIn({ email, password }) {
  await afterSignOut()
  const { data, error } = await supabase().auth.signInWithPassword({ email, password })
  /* `noMatch` says it was the details, not the line: on a phone that paid
     before any account existed, the likeliest reason is that there is no
     account with that email yet (SignIn says so). `notConfirmed` is the
     email never confirmed, which SignIn offers to send again. */
  if (error) {
    throw Object.assign(new Error(error.message === pageWords() ? pageWords({ signingIn: true }) : explainAuth(error.message)), {
      noMatch: error.code === 'invalid_credentials' || /invalid login/i.test(error.message || ''),
      notConfirmed: notConfirmed(error)
    })
  }
  userId = data?.user?.id || null
  if (!userId) throw new Error('Signed in but the account service returned no id.')
  return userId
}

/**
 * Create the account, when there isn't one yet. Same project, same policies.
 *
 * With the first and last name Create account offers, kept on the account
 * itself (shared/account-name.mjs): both optional since 8 November 2026, so
 * only the names typed go with it (none at all is an account with no name),
 * and one too long is refused here, before anything is asked.
 */
export async function signUp({ email, password, firstName, lastName }) {
  const name = nameData({ first: firstName, last: lastName })
  await afterSignOut()
  const { data, error } = await supabase().auth.signUp({ email, password, options: { data: name } })
  if (error) throw new Error(explainAuth(error.message))
  /*
   * An address that already has an account is not an error to the account
   * service: it answers as if it had made one — a user with no identities and
   * no session — so a stranger cannot learn which addresses are taken. Read
   * as a new account, that told somebody coming back "Account made, confirm
   * it from the email" for an email that never comes. Their details are the
   * sign-in they meant, so this signs them in, as the browser does
   * (src/lib/link.js, createAccount); only a wrong password gets a message.
   */
  if (Array.isArray(data?.user?.identities) && data.user.identities.length === 0) {
    try {
      return { needsConfirmation: false, userId: await signIn({ email, password }) }
    } catch {
      throw new Error('That email already has an account. Sign in with it, or reset the password.')
    }
  }
  // Confirmation may be required, in which case there is no session yet.
  if (data?.session?.user?.id) userId = data.session.user.id
  return { needsConfirmation: !data?.session, userId: data?.user?.id || null }
}

/**
 * Pick up the session left over from last time.
 *
 * Returns the user id when one is still good, null otherwise. Never throws and
 * never prompts: an expired session is a normal thing to find, and the answer
 * is to show the sign-in form, not an error.
 *
 * The relay's own question, and everything that talks to the account service
 * asks this one: a sign-in that could not be renewed is no good to them. The
 * door asks keptSession, below, which tells "could not be renewed" apart from
 * "gone", and what only asks whether anybody is signed in here asks
 * signedInOnPhone, which tells them apart the same way.
 */
export async function restoreSession() {
  try {
    const { data } = await supabase().auth.getSession()
    userId = data?.session?.user?.id || null
    return userId
  } catch {
    return null
  }
}

/**
 * WHO THIS PHONE IS SIGNED IN AS, FOR THE DOOR: restoreSession's answer, and
 * the one yes it could not give.
 *
 * "A customer at a gig with no phone signal can be locked out of the whole
 * app, Bluetooth included." The sign-in kept on the phone is two tokens: one
 * that says who you are for a while (an hour, by the account service's
 * default), and one that buys the next while. Past the first, getSession asks
 * the account service for a new one, and with no signal it gets no answer.
 * supabase-js keeps the sign-in on the phone untouched when that happens and
 * says there is no session; restoreSession took that for nobody, App.js drew
 * the sign-in screen, and a player with an AM4 on Bluetooth, the full version
 * bought and no computer in the building, was left at a form that needs the
 * internet he did not have. Justin's own phone fell into the same hole;
 * only his Bluetooth setting had a way around it.
 *
 * So the two kinds of no are told apart, by what supabase-js said and by
 * what it kept:
 *
 *   - THE RENEWAL GOT NO ANSWER (no signal, the twelve seconds of notForever
 *     run out, the account service down: an AuthRetryableFetchError) and the
 *     sign-in is still on the phone: that account, as it was. supabase-js
 *     tries the renewal again by itself while the app is open — its ticker
 *     runs every thirty seconds on a phone, and asks again at most once a
 *     minute after a failure — so the next hour arrives with the signal, and
 *     nothing here has to ask for it.
 *   - THE ACCOUNT SERVICE ANSWERED AND SAID NO (the sign-in ended somewhere
 *     else, the account deleted, a renewal token used twice): supabase-js has
 *     already taken it off the phone, and it is nobody, the sign-in screen,
 *     exactly as before.
 *   - Nothing on the phone, or signed out here (signOut makes sure): nobody,
 *     as before.
 *
 * AND THE DOOR DOES NOT WAIT HALF A MINUTE TO FIND OUT. With no signal,
 * supabase-js does not give up on a renewal at once: it tries eight times,
 * further apart each time, for twenty-five seconds (measured, 25.4 s, in the
 * copy the phone ships and in the root's), and getSession waits for all of
 * it. That was twenty-five seconds of spinner before the sign-in screen, and
 * would have been twenty-five before the app; "twenty seconds of a frozen
 * phone is indistinguishable from a crash" (notForever). So the door waits
 * KEPT_WAIT_MS for supabase-js's answer, longer than a renewal takes on any
 * working signal, and goes by that answer when it comes in time; past it, a
 * sign-in on the phone lets the phone in as that account while supabase-js
 * carries on trying. The one thing given up: a renewal that the account service
 * turns away AFTER that wait (a bad signal and an account deleted elsewhere,
 * both at once) has already let the phone in. App.js asks again the moment
 * the door is open (its demo-and-sign-in check, haveSession once more, up to
 * KEPT_WAIT_MS again), so a refusal that lands inside that second ask still
 * reaches the sign-in screen on this launch, a few seconds after the app
 * opened; only one later than that waits for the next launch, as a sign-in
 * turned away while the app is open always has. Nothing that needs the
 * account works on it meanwhile.
 *
 * FOR THE DOOR, AND FOR WHAT ASKS THE DOOR'S QUESTION. `userId` is set
 * exactly as restoreSession sets it, from supabase-js's own answer, and never
 * from a sign-in that could not be renewed or an answer the door did not wait
 * for. So the relay's join asks again for itself, and fails with its own
 * "Sign in first." (a line in the debug log, never on screen) until the
 * renewal goes through: the link's loop goes on trying, and once the signal
 * is back and supabase-js's minute after a failed renewal has passed, the
 * next try renews the sign-in and the computer comes back by itself, with
 * no relaunch. The Developer pages, the relay pass and the account's own
 * questions fail as they always have with no signal. What a phone let in
 * this way can do is what needs no internet: Bluetooth (beta), the
 * purchase it already knew, and the computer again once the signal is back.
 * The few places that only ask WHETHER somebody is signed in on the phone —
 * the purchase's (signedInOnPhone), and Settings' account line (keptAccount)
 * — ask it the door's way too, so a customer let in at a gig is not called
 * nobody inside the app that just let them in.
 *
 * ONE KIND OF SIGN-IN THIS LETS BACK IN THAT NOBODY MEANT TO KEEP: one
 * signed out of with no signal under an earlier version. supabase-js's own
 * sign-out gives up on a sign-in that has run out when its renewal gets no
 * answer, and leaves it on the phone; signOut, below, takes it off since
 * this version, but nothing earlier did. Those phones showed the sign-in
 * screen there and then, and their next launch with a signal already signed
 * the account back in; with this, their next launch without one does too.
 * It needs an offline sign-out, on a sign-in past its hour, before this
 * update arrived, and no sign-in since, so it is left as it is: a
 * sign-in screen opened on purpose (toSignIn) keeps whatever is on the
 * phone, so a phone paired by code is not cost its pairing for a form
 * somebody may back out of, and a launch that cannot tell this sign-in from
 * one kept on purpose cannot take it off either.
 *
 * Read off the phone's storage at the key supabase-js was built with
 * (storageKey), in the shape supabase-js writes it. A shape it no longer
 * writes (a later supabase-js keeping the user somewhere else) finds nobody,
 * which was the answer before this: it can only fail closed.
 */
export const KEPT_WAIT_MS = 3000

/* What within() hands back when supabase-js has not answered yet. */
const NOT_YET = Symbol('not answered yet')

export async function keptSession() {
  try {
    const asked = supabase()
      .auth.getSession()
      .then(({ data, error }) => ({ id: data?.session?.user?.id || null, error }))
    /* Still trying after the door has gone on without it: its outcome is supabase-js's to keep, and nobody else's to hear. */
    asked.catch(() => {})
    let answer = await within(asked, KEPT_WAIT_MS, NOT_YET)
    if (answer === NOT_YET) {
      const kept = await keptOnPhone()
      if (kept) return kept
      /* Nothing on the phone to go in on: wait for the answer after all. */
      answer = await asked
    }
    userId = answer.id
    if (answer.id || !isAuthRetryableFetchError(answer.error)) return answer.id
    return await keptOnPhone()
  } catch {
    return null
  }
}

/*
 * The account whose sign-in is on the phone, renewable or not, read without
 * asking anybody: { id, email }, or null when there is none, or it is not
 * one. Held to what supabase-js itself keeps (its _isValidSession: an access
 * token, a renewal token, and when the first runs out), and an account id
 * beside them: anything less supabase-js throws away at its next look,
 * without asking the account service, and nothing it is about to throw away
 * lets the phone in.
 *
 * Read by the door past its wait (keptSession), by the purchase
 * (signedInOnPhone), and by Settings, whose account line asks the account
 * service first (currentAccount) and, when that says nobody, says whose
 * sign-in the phone still holds rather than "Not signed in".
 */
export async function keptAccount() {
  try {
    const kept = JSON.parse((await AsyncStorage.getItem(sessionKey())) || 'null')
    if (!kept || typeof kept !== 'object') return null
    if (!('access_token' in kept) || !('expires_at' in kept) || !kept.refresh_token) return null
    const id = kept.user?.id
    if (typeof id !== 'string' || !id) return null
    return { id, email: typeof kept.user.email === 'string' ? kept.user.email : '' }
  } catch {
    return null
  }
}

const keptOnPhone = async () => (await keptAccount())?.id || null

/**
 * WHETHER ANYBODY IS SIGNED IN ON THIS PHONE, asked the door's way, for the
 * purchase: the id, or null.
 *
 * "Read from the phone's own sign-in, never the account server: no signal
 * must not make a signed-in customer look like nobody" is what purchases.js
 * and the Paywall have always meant by restoreSession, and since keptSession
 * it is not what restoreSession says. A customer let in on a sign-in that
 * ran out with no signal to renew it is signed in, by the door; restoreSession
 * says nobody. Read as nobody, Buy took the store off the account before
 * selling (the guard for a sign-out whose logOut failed), the sale landed on
 * the phone's nameless id, and the account they were signed in to still did
 * not have it: the 8 October shape, on a computer or the website signed in
 * to it, until the phone's next launch with the account service back.
 *
 * So: supabase-js's own answer, as before, and when it says nobody, the
 * sign-in still on the phone. One the account service turned away is not on
 * the phone any more (supabase-js takes it off), so it is nobody here too.
 * Not keptSession itself, and the relay's `userId` is set only by
 * restoreSession's own answer, as always. Where a token that works is needed
 * (the relay pass), that is asked for by itself, and fails with no signal as
 * it always has.
 *
 * AND NOT HALF A MINUTE OF A BUSY BUY BUTTON. restoreSession waits out
 * supabase-js's whole round of renewal retries, twenty-five seconds in
 * airplane mode and thirty-seven with no bars, so a customer let in at a gig
 * who tapped Buy or Restore with the account service out of reach (and the
 * store answering) sat on a busy button for that long. So it is waited for
 * KEPT_WAIT_MS, the door's own wait, and past it the sign-in still on the
 * phone answers, as at the door. The order is kept: supabase-js's answer
 * first, when it comes in time.
 *
 * The one thing given up is the door's own (keptSession): a renewal the
 * account service turns away AFTER that wait, a slow signal and a sign-in
 * ended elsewhere (or the account deleted) both on the same tap. Buy then
 * sells onto that account's id, not the phone's nameless one, and a moment
 * later the phone is on the sign-in screen; the account made or signed in
 * to next does not get the purchase by itself, Restore brings it across, and
 * a second Buy answers "bought already" rather than charging again. Restore,
 * the held-purchase line and the paywall's sign-in-first line are wrong in
 * the same few seconds, and harmlessly. Left as it is: narrower than the
 * half-minute of busy button it buys back.
 */
export async function signedInOnPhone() {
  return (await within(restoreSession(), KEPT_WAIT_MS, null)) || (await keptOnPhone())
}

/* Where supabase-js keeps the sign-in on this phone: the key it was built with. */
const sessionKey = () => supabase().auth.storageKey

/** Who is signed in, or null. Email included because that is what a person recognises. */
export async function currentAccount() {
  try {
    const { data } = await supabase().auth.getUser()
    if (!data?.user) return null
    /* The name kept on the account (shared/account-name.mjs), empty for an account with none: made before names were asked, or with them left empty. */
    const meta = data.user.user_metadata || {}
    return {
      id: data.user.id,
      email: data.user.email || '',
      first: typeof meta[NAME_KEYS.first] === 'string' ? meta[NAME_KEYS.first] : '',
      last: typeof meta[NAME_KEYS.last] === 'string' ? meta[NAME_KEYS.last] : ''
    }
  } catch {
    return null
  }
}

/**
 * Whether a computer on this wifi is signed into a different account.
 *
 * "I was signed into the wrong account, but it didn't notify me at all." A
 * phone and a computer on two accounts never hear each other, and to the
 * phone that looks exactly like a computer that is off. The account server
 * can tell them apart, and answers yes or no and nothing more
 * (supabase/migrations/20260923_computer_elsewhere.sql). Any failure is a
 * no, so this can only ever add a sentence.
 */
export async function computerElsewhere() {
  try {
    const { data, error } = await supabase().rpc('computer_elsewhere')
    return !error && data === true
  } catch {
    return false
  }
}

/**
 * Whether any computer has signed in with this phone's account: true, false,
 * or null for can't tell.
 *
 * "No computer is signed in with this account yet, here's the download"
 * instead of "make sure it's awake", for the customers who never set one up
 * (supabase/migrations/20261014_account_has_computer.sql). It answers only
 * about the caller's own account. Null is never a no: an error, no signal, a
 * database without the function, or no caller all keep today's words. The
 * same reading as shared/no-computer.mjs's hasComputerFrom, written out here
 * so the relay imports nothing new.
 */
export async function accountHasComputer() {
  try {
    const { data, error } = await supabase().rpc('account_has_computer')
    if (error) return null
    return data === true ? true : data === false ? false : null
  } catch {
    return null
  }
}

/**
 * Tell the account server this account has connected over Bluetooth, so the
 * setup emails leave it alone (lib/bluetoothSeen.js, and
 * supabase/migrations/20261015_setup_reminders.sql's
 * note_bluetooth_connected, which takes nothing and keeps the first date
 * only). True only when the server said it has it; anything else is asked
 * again later.
 */
export async function noteBluetoothConnected() {
  try {
    const { data, error } = await supabase().rpc('note_bluetooth_connected')
    return !error && data === true
  } catch {
    return false
  }
}

/**
 * What a running free trial is being tried with, told to the account server
 * (lib/trialGear): the unit, how it is connected, and the adapter's name.
 * True when it was kept, false when the server says there is no trial
 * running on this account, null when it could not be asked.
 */
export async function noteTrialGear({ unit, via, adapter } = {}) {
  try {
    const { data, error } = await supabase().rpc('note_trial_gear', { unit_name: unit, how: via, adapter_name: adapter || null })
    return error || typeof data !== 'boolean' ? null : data
  } catch {
    return null
  }
}

/**
 * The app's log, sent by itself when something went wrong (lib/autoLog;
 * supabase/migrations/20261228_auto_logs.sql). True kept, false the server's
 * own no, null not asked: signed out, or no answer.
 */
export async function noteLog({ log, problems, facts } = {}) {
  try {
    if (!(await sessionAccount())) return null
    const { data, error } = await supabase().rpc('note_log', { log_text: log, what: problems || {}, how: facts || {} })
    return error || typeof data !== 'boolean' ? null : data
  } catch {
    return null
  }
}

/**
 * EMAILS ABOUT BIG UPDATES (Settings → Account; supabase/migrations/
 * 20261213_captures_and_news.sql). Whether the account signed in asked for
 * them: true, false, or null where the server could not be asked. Off unless
 * the account turned it on.
 */
export async function newsWanted() {
  try {
    const { data, error } = await supabase().rpc('news_wanted')
    return error || typeof data !== 'boolean' ? null : data
  } catch {
    return null
  }
}
/** Turn them on or off for the account signed in: the answer the server kept, or null where it took none. */
export async function setNewsWanted(want) {
  try {
    const { data, error } = await supabase().rpc('set_news_wanted', { want: want === true })
    return error || typeof data !== 'boolean' ? null : data
  } catch {
    return null
  }
}

/**
 * Who the session kept on this phone belongs to, read off the phone: no
 * question to the account server, so it answers with no signal as well.
 */
export async function sessionAccount() {
  try {
    const { data } = await supabase().auth.getSession()
    const user = data?.session?.user
    return user?.id ? { id: user.id, email: user.email || '' } : null
  } catch {
    return null
  }
}

/**
 * Sign out here, and nowhere else.
 *
 * Scope 'local' on purpose: signing out on a phone must not sign out the Mac
 * that is hosting, which would drop the link for everyone mid-set.
 *
 * AND NOTHING LEFT ON THE PHONE, WHATEVER supabase-js DECIDED. Its signOut
 * renews a sign-in that has run out before it signs out of it, and when the
 * renewal gets no answer it gives up and hands back an error, with the
 * sign-in still on the phone. Before keptSession that was a sign-out
 * undone at the next launch with a signal, which renewed it; with
 * keptSession it would be undone at the next launch without one as well.
 * Somebody who tapped Sign out is signed out of this phone, so what
 * supabase-js left is taken off here, as its own sign-out would have taken
 * it. With no signal the account service never hears of it — that sign-in
 * stays good on the server with no phone holding it, as one on a lost phone
 * does — and the computer's sign-in is its own. Not waited for past a
 * second, on a disk that does not answer.
 *
 * AND supabase-js DOES NOT DECIDE HOW LONG IT TAKES. Its signOut waits for
 * its own start-up, then renews a sign-in past its hour before signing out
 * of it, or waits on the renewal its ticker already has going; with no
 * signal that renewal is eight tries over twenty-five seconds (thirty-seven
 * with no bars rather than airplane mode, at notForever's twelve a try), and
 * the ticker starts another about every minute and a half, so it was any
 * time offline, not only just after launch. Measured on the phone's auth-js, 2.115.0: 25.4
 * seconds, an AuthRetryableFetchError, and the sign-in still on the phone.
 * All that time the Sign out button showed nothing and the app stayed signed
 * in, and somebody who gave up and closed it left the sign-in behind, for the
 * next launch with no signal to open as the account they had asked to
 * leave. So it is waited for SIGN_OUT_WAIT_MS, which a sign-out with a
 * signal fits inside (the account service hears of it as before), and the
 * phone is signed out here whether it has finished or not:
 *
 *   - a renewal still running when the sign-in is taken off is thrown away
 *     by supabase-js itself: it started from a sign-in on the phone and
 *     finds none afterwards (its commit guard), so it saves nothing and
 *     answers AuthRefreshDiscardedError, and supabase-js's signOut, hearing
 *     that, removes nothing more;
 *   - but a NEW sign-in is something it would remove. supabase-js's sign-in
 *     does not wait for its start-up the way its sign-out does, so a sign-out
 *     still waiting on start-up could find the new sign-in there when it
 *     goes on, sign it out on the account service and take it off the phone.
 *     signIn, signUp and confirmWithCode wait for it first (afterSignOut).
 *     That wait is bounded by supabase-js's own retries and notForever's
 *     cap, and it is only ever there after a sign-out made with no signal.
 */
export const SIGN_OUT_WAIT_MS = 2000

export async function signOut() {
  await remoteDisconnect()
  /* Never rejects: whatever supabase-js answers, or throws, this phone is signed out below. */
  const going = Promise.resolve()
    .then(() => supabase().auth.signOut({ scope: 'local' }))
    .catch(() => {})
  signingOut = going
  going.then(() => {
    if (signingOut === going) signingOut = null
  })
  try {
    await within(going, SIGN_OUT_WAIT_MS)
  } finally {
    userId = null
    /* The pick was this account's: the next to sign in reads its own (readPick). */
    forgetPick()
    await within(dropKeptSession(), 1000)
  }
}

/* What a new sign-in waits for first: a sign-out still finishing in supabase-js, which would take it off the phone (see signOut). */
const afterSignOut = () => signingOut || Promise.resolve()

/* What supabase-js keeps of a sign-in on this phone, gone: the sign-in, and the user it keeps beside it when told to. */
async function dropKeptSession() {
  try {
    await AsyncStorage.removeItem(sessionKey())
    await AsyncStorage.removeItem(`${sessionKey()}-user`)
  } catch {
    /* A disk that refuses this refused supabase-js's own removal too: there is nothing more to try from here. */
  }
}

/**
 * Delete this account for good: Apple's Guideline 5.1.1(v). The server
 * (supabase/functions/delete-account) deletes the account its own session token
 * names, and everything saved under it goes with it. Throws a sentence for the
 * screen if it could not; on success the caller signs out as usual.
 */
export async function deleteAccount() {
  const { data } = await supabase().auth.getSession()
  const token = data?.session?.access_token
  if (!token) throw new Error('Sign in again, then delete the account.')
  let res
  try {
    res = await fetch(`${DEFAULT_PROJECT.url}/functions/v1/delete-account`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: DEFAULT_PROJECT.anonKey,
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ confirm: 'delete' })
    })
  } catch {
    throw new Error('No connection to the account server. Check the internet and try again.')
  }
  const body = await res.json().catch(() => ({}))
  logDebug(`delete account: ${res.status}`)
  if (!res.ok || !body?.deleted) throw new Error(body?.error || 'The account could not be deleted. Try again in a minute.')
  /* Its pick, and what its last roll call heard, go with it: not waited for past a second, on a disk that does not answer. */
  await within(dropPick(data?.session?.user?.id), 1000)
}

/**
 * Add, change or clear the name on the signed-in account, where sign-up
 * keeps it (the account's own metadata, shared/account-name.mjs), with the
 * same rules and words as Create account: either may be empty, and an
 * emptied one is taken off the account (nameChange sends it as null).
 * Returns the names as kept, '' for none.
 */
export async function changeName({ first, last } = {}) {
  const name = nameChange({ first, last })
  const { error } = await supabase().auth.updateUser({ data: name })
  if (error) throw new Error(explainAuth(error.message))
  logDebug('account: name saved')
  return { first: name[NAME_KEYS.first] || '', last: name[NAME_KEYS.last] || '' }
}

export async function changePassword(password) {
  const { error } = await supabase().auth.updateUser({ password })
  if (error) throw new Error(explainAuth(error.message))
}

/** A fresh confirmation email (its code; no link since 7 November 2026), for an address that never used the first. */
export async function resendConfirmation(email) {
  const { error } = await supabase().auth.resend({ type: 'signup', email })
  if (error) throw new Error(explainAuth(error.message))
}

/**
 * Confirm a new account with the code in its email, and be signed in by it.
 *
 * The second way past the confirmation email, beside its link: the same
 * email carries a code, and typing it here confirms the account without
 * leaving the app (shared/confirm-code.mjs says why). The account service
 * answers a good code with a session, so this is a sign-in as much as
 * signIn is, and it ends the same way — the id kept, and returned.
 *
 * What was typed is checked first, so a letter or a short code is said
 * without a round trip; a code the service turns down is said in plain
 * words rather than as "Token has expired or is invalid".
 */
export async function confirmWithCode({ email, code }) {
  const token = cleanCode(code)
  if (!token) throw new Error(CODE_NOT_DIGITS)
  await afterSignOut()
  const { data, error } = await supabase().auth.verifyOtp({ email, token, type: 'email' })
  if (error) throw new Error(codeRefused(error) ? CODE_DIDNT_WORK : explainAuth(error.message))
  userId = data?.session?.user?.id || null
  /* Confirmed but not signed in: unheard of, and the password still works. */
  if (!userId) throw new Error(CONFIRMED_SIGN_IN)
  return userId
}

export async function sendPasswordReset(email) {
  const { error } = await supabase().auth.resetPasswordForEmail(email)
  if (error) throw new Error(explainAuth(error.message))
}

/* ------------------------------------------------------------------ */
/* What the link is doing                                              */
/* ------------------------------------------------------------------ */

export const remoteUserId = () => userId
export const remoteActive = () => !!channel
export const remoteLinked = () => !!session
export const remoteHostSeen = () => hostSeen
export const lastAnswerAt = () => answeredAt
export const remoteHosts = () => hosts
/** The last roll call's answers and how to read one, for what each computer said beside its name (hostUpdate hostFactsFrom). */
export const remoteRollCall = () => ({ answers: rollAnswers, read: decode })

/** Which unit each answering computer has, by its name: { model, plugged }. */
export const remoteUnits = () => units

export { unitChoices, unitCards }
export const remoteChosenHost = () => chosen

/**
 * The computer every read since the link came up, to the end of the last
 * roll call, was asked of by name, or null when any of them went elsewhere
 * or to nobody in particular (a hold that ran out lets them go that way).
 * With a pick on an account of two, the reads wait for the roll call and go
 * to the pick (holdReads), so the unit on screen was read off the computer
 * driven and link.js has nothing to read again. Only once the roll call has
 * PROVED that asking it by name leaves the others out: a computer app too
 * old to honour a name answers everything, and its answers may have been the
 * first in.
 */
export const remoteReadsAskedOf = () =>
  Array.isArray(rollCallAsked) && rollCallAsked.length === 1 && rollCallAsked[0] && rollCallAsked[0] === chosen && targeted ? chosen : null

/**
 * Whether link.js should take the roll call now, with the computer
 * answering: only when none has been taken on this link yet. ONCE PER LINK,
 * as in 1.87.47, and never again on that link: a count mid-set holds every
 * tap for its window, and a second computer waking mid-set (an old laptop
 * on the account) is not a reason to hold them, nor to move them; counting
 * again on evidence of one is for a later release, with words on screen.
 * And a count that heard nobody (its answer lost, or slower than the
 * window) is not taken again a minute on, and again after that, for the
 * life of the link: one computer is never held twice.
 */
export function remoteCountDue() {
  return Boolean(channel && isJoined(channel) && hostSeen && !counting && !countTried)
}

/**
 * Whether the count of this link was cut short by a drop and is owed
 * (recountOwed): link.js takes it the moment the computer answers again,
 * even while the join that took the one cut short is still reading the
 * unit, since writes wait for it.
 */
export const remoteCountOwed = () => recountOwed

/**
 * Whether which computer is driven is still to be said on this link: no roll
 * call tried on it yet, one running, or one a drop cut short and owed. For
 * link.js readMacName, whose read is never held (neverHeld) and so, on an
 * account that may have two computers, is answered by whichever is quicker
 * until the count has picked (lib/hostName).
 */
export const remoteCountPending = () => !countTried || recountOwed || Boolean(counting && countingLink === session)

/**
 * Whether this account's record says it may have two computers (shared
 * relay-rules mayBeTwo): its last count heard two, or it has a 1.87.47 pick
 * not counted since. link.js keeps 1.87.47's order at join for every other
 * account, a record not read off the disk yet among them.
 */
export const remoteMayBeTwo = () => mayBeTwo(pickOf())

/** The same, or it has had two on before tonight (shared relay-rules hadTwo): link.js counts first there, before the computer's name is read. */
export const remoteHadTwo = () => hadTwo(pickOf())

/** Whether a computer has ever answered a count on this account here: null while its record has not been read. */
export const remoteEverCounted = () => {
  const record = pickOf()
  return record ? record.many !== null || Boolean(record.name) : null
}

export const hostConflict = (list = hosts, pick = chosen, proved = targeted) =>
  conflictBetween(list, pick, proved)

export const hostNamesFrom = (answers, read = decode) => namesFrom(answers, read)

/**
 * The one way `hostSeen` changes, so anyone who cares hears about it.
 *
 * Every answered request is proof the Mac is there and every timeout is proof
 * it is not. Announced on change, ordinary traffic keeps every indicator honest
 * for free — a screen that went red turns green again on the next thing that
 * works, without polling for it.
 */
function seen(v) {
  const now = !!v
  if (now) answeredAt = Date.now()
  if (now === hostSeen) return
  hostSeen = now
  for (const fn of seers) {
    try {
      fn(now)
    } catch {
      // One bad listener shouldn't stop the others.
    }
  }
}

export function subscribeHostSeen(fn) {
  seers.add(fn)
  return () => seers.delete(fn)
}

let lastState = false
function announce() {
  const up = !!channel
  if (up === lastState) return
  lastState = up
  for (const fn of watchers) {
    try {
      fn(up)
    } catch {
      // One bad watcher shouldn't stop the others.
    }
  }
}

export function subscribeRemoteState(fn) {
  watchers.add(fn)
  return () => watchers.delete(fn)
}

/** Device events bridged from the host, same shape as the Mac's own event stream. */
export function subscribeRemoteEvents(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/**
 * Ask the Mac whether it's there, and remember the answer.
 *
 * Short-fused on purpose: this is asked at moments someone is waiting through —
 * just after connecting, and on a screen already saying something is wrong. A
 * host that is there answers /healthz in well under a second, so a probe that
 * took eight seconds to answer "no" would itself be the reason a lamp was slow.
 */
export async function hostResponds() {
  if (!channel) {
    seen(false)
    return false
  }
  try {
    await remoteRequest('/healthz', { timeoutMs: 6000, graceMs: 0 })
    seen(true)
  } catch {
    seen(false)
  }
  return hostSeen
}

/* ------------------------------------------------------------------ */
/* Joining                                                             */
/* ------------------------------------------------------------------ */

/** realtime-js keeps its own channel state; 'joined' is the only one that can carry a request. */
const isJoined = (chan) => {
  try {
    return chan?.state === 'joined'
  } catch {
    return false
  }
}

/**
 * Whether an existing channel is worth keeping instead of rebuilding.
 *
 * A channel whose socket has closed is still an object and still truthy, and a
 * channel wired to a client the app no longer holds has nothing keeping its
 * socket alive. Both look connected and neither can carry a request.
 */
export function canReuseChannel(chan, sess, c) {
  return !!chan && !!c && sess?.client === c && isJoined(chan)
}

/** How often the relay socket proves it is alive. See supabase(). */
export const HEARTBEAT_MS = 10000

export async function remoteConnect() {
  if (!userId) await restoreSession()
  if (!userId) throw new Error('Sign in first.')
  /* This account's pick, off the disk while the link is being joined: see holdReads. */
  if (!pickOf()) readPick()
  if (canReuseChannel(channel, session, supabase())) return userId
  /* A join already under way is the one this caller waits on: a second would take its channel from it (see joinChannel). */
  if (joining) return joining
  connecting = true
  joining = joinChannel().finally(() => {
    joining = null
    connecting = false
  })
  return joining
}

/*
 * A JOIN CARRIES A TOKEN THAT IS STILL GOOD (9 December 2026: "InvalidJWTToken:
 * Token has expired 18736 seconds ago", then the join after it, 3 s on, went
 * through). realtime-js puts the token it last held into the join, and only
 * starts asking for a new one as its socket connects, so a join made after the
 * app has slept past the token's life went with the old one. So the sign-in is
 * asked first (getSession renews a token that has run out or is about to) and
 * the token handed to the socket before the join. A good token is the one it
 * already holds, and nothing changes. A renewal that cannot be made (no
 * signal) is not waited for past JOIN_TOKEN_WAIT_MS, and nothing is cleared:
 * the join goes with what there is, as before, and the usual retry follows.
 */
const JOIN_TOKEN_WAIT_MS = 4000
async function freshTokenForJoin(c) {
  let late = null
  try {
    const asked = (async () => {
      const { data } = await c.auth.getSession()
      const token = data?.session?.access_token
      if (token && c.realtime?.setAuth) await c.realtime.setAuth(token)
    })()
    asked.catch(() => {})
    await Promise.race([asked, new Promise((go) => (late = setTimeout(go, JOIN_TOKEN_WAIT_MS)))])
  } catch {
    // Joined with what there is: the retry after a refused join is as it was.
  } finally {
    clearTimeout(late)
  }
}

async function joinChannel() {
  await remoteDisconnect()
  const c = supabase()
  await freshTokenForJoin(c)

  /*
   * Clear out anything left from a previous attempt first.
   *
   * client.channel(topic) returns the EXISTING channel when one is registered
   * for that topic rather than making a new one. So a connect that failed after
   * subscribing leaves a joined channel behind, every retry is handed that same
   * joined channel, and registering presence on it throws — an error that
   * repeats until the app is force-quit.
   */
  for (const existing of c.getChannels()) {
    try {
      await c.removeChannel(existing)
    } catch {
      // Already gone is the outcome we wanted anyway.
    }
  }

  /*
   * Presence has to be declared before subscribe, not after. realtime-js
   * decides whether to enable presence at join time, and the host only bridges
   * live device events while it can see something watching — so getting this
   * wrong means a screen that never updates itself, which is worse than a crash
   * because it looks like it is working.
   */
  const chan = c.channel(`remote:${userId}`, {
    config: { private: true, broadcast: { ack: false }, presence: { key: 'phone', enabled: true } }
  })

  chan.on('broadcast', { event: 'res' }, ({ payload }) => {
    /*
     * A roll call keeps every answer; an ordinary request keeps the first.
     * `waiting.delete` runs before the resolve, so a duplicate finds nothing
     * pending and is dropped without trace — which is exactly how two Macs went
     * unnoticed for as long as they did.
     */
    const census = payload?.id && censuses.get(payload.id)
    if (census) census.push(payload)
    census?.heard?.(payload)

    const pending = payload?.id && waiting.get(payload.id)
    if (pending) {
      waiting.delete(payload.id)
      pending.resolve(payload)
    }
  })

  /*
   * Bound, and deliberately says nothing. The Mac never tracks presence, so the
   * only key ever in the state is our own — reading that as "nobody else here"
   * turns a working link red on every sync. The binding stays because presence
   * has to be enabled for the Mac to bridge events to us; the conclusion is
   * gone.
   */
  chan.on('presence', { event: 'sync' }, () => {})

  /*
   * AN EVENT FROM A COMPUTER THAT IS NOT THE ONE DRIVEN IS NOT USED.
   *
   * The channel is the account's, so every computer signed in to it sends its
   * events here, and they were all handed on. Justin's tuner, 25 November
   * 2026, flipping some twenty times a second between "C#2 -36 cents" and
   * "A#2 -9.249712944030762 cents": two Raspberry Pis on his account, an AM4
   * on one and another unit on the other, both tuners open, both readings on
   * one screen. The same went for a scene, a tempo or a knob changed on the
   * computer nobody was driving.
   *
   * A computer app new enough says whose each event is (`host`, the name it
   * calls itself, the one requests are addressed by). With a computer chosen
   * (two or more answered the roll call), an event that names another is
   * dropped, and said once in the log for each of them on a connection. With
   * none chosen (one computer, or the count still going) nothing is dropped.
   * An event with no name, from an older computer app, is handed on as it
   * always was: nothing in it says whose it is. The name is taken off before
   * the event is handed on, so the screens get what they always got.
   */
  chan.on('broadcast', { event: 'evt' }, ({ payload: heard }) => {
    let payload = heard
    if (heard && typeof heard === 'object' && typeof heard.host === 'string' && heard.host) {
      const { host, ...event } = heard
      if (chosen && host !== chosen) {
        if (!eventsNotUsed.has(host)) {
          eventsNotUsed.add(host)
          logDebug('link', `an event (${event.type ?? 'no type'}) from ${host}, which is not the computer driven (${chosen}): not used`)
        }
        return
      }
      payload = event
    }
    for (const fn of listeners) {
      try {
        fn(payload)
      } catch {
        // One bad listener shouldn't stop the others.
      }
    }
  })

  /*
   * The callback stays live for the life of the channel, not just the join.
   * realtime-js calls it again on every state change — which is the only notice
   * we get that a socket died, and the only notice that it came back.
   */
  session = { chan, client: c }
  let settled = false
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      reject(new Error('Finding your computer timed out.'))
    }, 12000)

    /*
     * REPLACED, IT ENDS NOW (remoteDisconnect, which every join begins with).
     * The callback below hears nothing more for a channel already replaced,
     * so a replaced join used to wait out its twelve seconds and end as a
     * failure, closing the socket on its way out: the newer channel's
     * socket. Justin's launch of 22 October 2026 lost the link that way
     * twelve seconds in, "socket closed: 1000" then "join failed after
     * 12.2s", for sixteen seconds.
     */
    session.replaced = () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(Object.assign(new Error('Replaced by a newer join.'), { replaced: true }))
    }

    /*
     * AND WHY IT DROPPED, IN THE LOG. On 12 October 2026 a phone's channel
     * dropped about five seconds after every rejoin, for minutes, and the log
     * could only show the link flipping: this callback threw away the reason
     * realtime-js hands it as the second argument. A drop and a rejoin are now
     * both written down, with that reason, so the next log names the cause.
     */
    chan.subscribe((status, err) => {
      if (session?.chan !== chan) return // a channel we've already replaced

      if (status === 'SUBSCRIBED') {
        if (settled && channel !== chan) logDebug('relay', 'channel back')
        channel = chan
        /* Back with a count owed: the reads it holds wait for that count from here, before any waiting for the channel goes (keepHeld). */
        if (settled && recountOwed) keepHeld()
        chan.track({ at: Date.now() }).catch(() => {})
        if (!settled) {
          /* A fresh link, on an account of two with a pick: no read goes to whoever answers first (holdReads). Before anybody hears it is up. */
          holdForPick()
          settled = true
          clearTimeout(timer)
          resolve()
        }
        announce()
        return
      }

      if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        /* A roll call or a proof this went under is cut short: see recountOwed. */
        drops += 1
        if (channel === chan || !settled) logDebug('relay', `channel ${status.toLowerCase().replace('_', ' ')}`, err?.message)
        if (channel === chan) {
          channel = null
          seen(false)
          failWaiting('The connection dropped before your computer answered.')
        }
        if (!settled) {
          settled = true
          clearTimeout(timer)
          reject(new Error(`Couldn’t connect (${status.toLowerCase().replace('_', ' ')}).`))
        }
        announce()
      }
    })
  }).catch(async (err) => {
    /* Replaced: remoteDisconnect has taken its channel down, and the socket is not this join's to close. */
    if (err?.replaced) throw err
    // Leave nothing registered on the way out, or the next attempt inherits it.
    if (session?.chan === chan) session = null
    await c.removeChannel(chan).catch(() => {})
    /*
     * AND THE SOCKET GOES TOO. A join that failed was handing the next attempt
     * the same socket, and a socket that has quietly died — the phone moved
     * from wifi to cellular, or was locked — stays dead until a heartbeat
     * finds it out. Every attempt in between waited its twelve seconds on it
     * and backed off: one log has the link "joining" for two and a half
     * minutes, another for six. Closed here, the next subscribe opens a fresh
     * socket, which is the one thing a dead one cannot become. Never under
     * a newer channel, though: the socket is that one's now.
     */
    if (!session) await c.realtime?.disconnect?.().catch?.(() => {})
    throw err
  })

  return userId
}

export async function remoteDisconnect() {
  const going = session
  session = null
  /* A join still waiting on this channel ends now, as replaced (joinChannel). */
  going?.replaced?.()
  channel = null
  seen(false)
  // Who answered belongs to the channel that is going away. Carrying it over
  // would keep writes refused on a link where the second Mac is long gone.
  hosts = []
  rollAnswers = []
  units = {}
  chosen = null
  targeted = false
  censuses.clear()
  eventsNotUsed.clear()
  chosenWhy = null
  /* Reads held for a roll call on this link are let go: the link they were waiting on has gone. */
  readsHeld?.open()
  readsTo = null
  readsAsked = null
  rollCallAsked = null
  proving = null
  tapsOver()
  /* And the next link counts again from the start (remoteCountDue). */
  countTried = false
  countedOnLink = false
  recountOwed = false
  proofAnswers = null
  missingPick = null
  owedOver()
  failWaiting('Disconnected.')
  announce()

  if (going?.chan) {
    try {
      // Removed, not merely unsubscribed: a channel left registered is handed
      // back by the next `client.channel(topic)`, already joined.
      await going.client.removeChannel(going.chan)
    } catch {
      // Already gone is the outcome we wanted anyway.
    }
  }
}

/* ------------------------------------------------------------------ */
/* How many Macs are listening                                         */
/* ------------------------------------------------------------------ */

/**
 * Count the Macs on the channel, and learn what each is called.
 *
 * A request is a broadcast on one channel per ACCOUNT — `remote:<uid>` — and it
 * carries an id but no address. It is not sent to a Mac; it is shouted, and
 * every Mac signed into that account hears it and answers. With one Mac that is
 * a perfectly good design. With two it is a fault, and the halves fail
 * differently: a read resolves on whichever Mac was quicker, and a write is
 * carried out on both units.
 *
 * Slow on purpose — it waits out the window even when the first answer is
 * instant, because "no second answer yet" and "no second answer at all" are the
 * same thing until the clock runs out. Taken once per link, when the computer
 * first answers on it, and never again on that link (remoteCountDue).
 */
async function takeCensus({
  windowMs = 1500,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms))
} = {}) {
  if (!channel || !isJoined(channel)) return hosts
  const link = session
  countTried = true
  /* A drop under it from here cuts it short (recountOwed). */
  const dropsAt = drops
  let cut = false
  /* The roll call's own question, kept open to the end of the units' window (a slow pick). */
  let roll = null
  /* No proof asked by this count yet (confirmTargeting). */
  proofAnswers = null
  proofFrom = null
  tapsTo = null
  /*
   * Reads while it counts: on to the pick already proved, held for this
   * account's pick when its last roll call heard two or more, or as they
   * always went (see holdReads). The account's record is the one read off
   * the disk while the link was joined, and no read waits for it: a record
   * not read when the link came up held nothing (holdForPick), and is taken
   * up here if it is in by now and every read so far has waited. One
   * computer is never held for it; only the choice between two waits for it,
   * while the units are read.
   */
  const proved = Boolean(hosts.length > 1 && chosen && targeted)
  const known = pickOf()
  /* Held only while every read on this link has waited: once one has gone to nobody in particular, what is on screen is read again anyway (remoteReadsAskedOf). */
  if (!proved && holdsFor(known) && readsOnlyTo(known.name)) holdReads()
  /* The hold a count cut short kept for this one (oweCount) is this count's from now (keepHeld). */
  keepHeld()
  readsTo = proved ? chosen : null
  if (!readsAsked) readsAsked = []
  try {
    /*
     * The pick's own answer, as it comes in: reads are asked of it by name
     * from that moment rather than from the end of the window. With only the
     * pick switched on tonight, that answer is the whole of the wait.
     *
     * And a second answer is two computers known: a write waits for the
     * count from that moment, in a count that let writes go at once
     * (censusHosts), not from the end of the window.
     */
    let answered = 0
    /* When each answered, after the question went: a pick heard late is proved over as long (confirmTargeting below). */
    const heardAfter = new Map()
    /* Every name as it was heard, one for each answer: whether a tap may go already (tapsGoTo). */
    const names = []
    let askedAt = 0
    const heard = (payload) => {
      if (++answered > 1 && session === link) countFree = false
      const after = Date.now() - askedAt
      if (proved) return
      namesFrom([payload], decode).then(
        ([name]) => {
          if (!heardAfter.has(name)) heardAfter.set(name, after)
          names.push(name)
          if (session === link && !proving) tapsGo(tapsGoTo(pickOf(), names))
          const held = readsHeld
          const record = pickOf()
          /* Let go only to be asked of it: where a read has gone to nobody in particular, they wait for the first window, which takes the mix down first. */
          if (!held || session !== link || !holdsFor(record) || name !== record.name || !readsOnlyTo(name)) return
          readsTo = name
          held.open()
        },
        () => {}
      )
    }
    // A read every host allows and every host answers differently: its own name,
    // written into its store by the launcher on that Mac. Kept open while the
    // units are read, for a pick that answers late (below).
    askedAt = Date.now()
    roll = shout({ path: '/store/config/host.name', heard })
    if (await roll.sent) await sleep(windowMs)
    const answers = roll.answers.slice()
    /* A link that went while it counted: what it heard is not the next link's. */
    if (session !== link) return hosts
    hosts = await namesFrom(answers, decode)
    rollAnswers = answers
    /* Two or more heard: a write waits for the rest of this count, even one taken while writes went at once (censusHosts). */
    if (hosts.length > 1) countFree = false

    // A choice made before is honoured if that Mac is still one of the answers.
    if (!hosts.includes(chosen)) chosen = null
    /*
     * The record as it stands now, the disk's answer in if it has come since
     * the count began: it says which was picked. Two heard and nothing chosen,
     * with the record still not off the disk (a slow Android disk at a cold
     * start): it is looked for while the units are read, as 1.87.47 waited
     * for the disk here (it read it at this very line), and no longer, so the
     * count takes no longer for it. Taken for no pick at once, it drove
     * whichever answered first for the whole link, the FM3 with the AM4
     * picked, and moved to the AM4 by itself at the next rejoin. Writes are
     * held here already (two heard), and one computer never comes this far.
     */
    let record = pickOf()
    const looking = hosts.length > 1 && !chosen && !record ? within(readPick().catch(() => null), windowMs) : null
    let pick = record?.name || null
    if (hosts.length > 1 && !chosen && hosts.includes(pick)) {
      chosen = pick
      chosenWhy = 'pick'
    }
    /*
     * The first window is in. The pick among two or more: reads are asked of
     * it from here on, while the count goes on, if every read so far was too.
     * One that went to nobody in particular was answered by whichever came
     * first, and the rig put that unit's answer up; a read asked of the pick
     * now would be filed under that other unit. So they go on as they went,
     * and the screen is read again from a clean start once the count is in
     * (link.js countHosts). One computer: reads go as they always went. A
     * pick that did not answer: they wait for the end of the count, which
     * says where they go.
     */
    /*
     * A MIX ON SCREEN. Two or more heard, and a read already answered by
     * whoever was first: the screen may be holding several computers'
     * answers. Justin's launch of 22 October 2026 put the MacBook's FM3 in
     * the header and its scene 7 lit, beside a Pi's "No Fractal device
     * found" card and blank pedals, for three and a half seconds. Whoever
     * subscribed (subscribeMixed) is told now, and link.js takes it all down
     * to Looking… (rig.startClean, header and all), so it is read again
     * off the one driven once the count has said which. From here on reads
     * go to the pick by name where it was heard (nothing from before is
     * filed under it now), and wait for the end of the count where it was not.
     */
    const mixed = hosts.length > 1 && !proved && Array.isArray(readsAsked) && readsAsked.includes('')
    if (mixed) {
      for (const fn of [...mixedWatchers]) {
        try {
          fn()
        } catch {
          // The count goes on, whatever the screen made of it.
        }
      }
      if (!chosen) holdReads()
    }
    readsTo = hosts.length > 1 && chosen && (mixed || readsOnlyTo(chosen)) ? chosen : null
    if (readsHeld && (hosts.length < 2 || chosen)) readsHeld.open()
    /*
     * A SLOW PICK IS STILL THE PICK. One that did not answer inside the first
     * window, with two or more that did: asked by name while their units are
     * read, in the same window, and its answer to the roll call itself still
     * heard until then. Left at the first window, a Pi 3 two seconds slow was
     * "did not answer", and the taps went to the first computer with a unit:
     * a switch on a timeout, which nothing else does. One computer heard asks
     * nothing more.
     */
    const slow = hosts.length > 1 && !chosen && !proved && pick && !hosts.includes(pick) ? askAlone(pick, { windowMs, sleep }) : null
    units = hosts.length > 1 ? await readUnits({ windowMs, sleep }) : {}
    if (session !== link) return hosts
    /* The record, in while the units were read: its pick is driven as if it had been in at the first window. */
    if (looking) {
      record = await looking
      pick = record?.name || null
      if (session !== link) return hosts
      if (!chosen && hosts.includes(pick)) {
        chosen = pick
        chosenWhy = 'pick'
        readsTo = mixed || readsOnlyTo(chosen) ? chosen : null
        readsHeld?.open()
      }
    }
    /* The pick, late to the roll call or answering its name alone while the units were read: it is the pick, and is driven. */
    if (hosts.length > 1 && !chosen && pick && !hosts.includes(pick)) {
      const asked = slow ? await slow : { names: [], unit: null }
      const heardLate = await namesFrom(roll.answers.slice(answers.length), decode)
      if (session !== link) return hosts
      if (heardLate.includes(pick) || asked.names.includes(pick)) {
        hosts = [...hosts, pick]
        if (asked.unit) units = { ...units, [pick]: asked.unit }
        chosen = pick
        chosenWhy = 'pick'
        readsTo = mixed || readsOnlyTo(chosen) ? chosen : null
        readsHeld?.open()
      }
    }
    /*
     * A pick heard after the first window answers that slowly: asked alone
     * in the ordinary window, its one answer came after it, and a slow pick
     * driven unproved is a write to every computer. So it is asked over as
     * long as it took, and a little more, and no longer than three seconds.
     */
    const late = chosen && chosenWhy === 'pick' ? heardAfter.get(chosen) ?? 0 : 0
    const proofMs = late > windowMs ? Math.min(2 * windowMs, late + windowMs / 3) : windowMs
    /*
     * Nobody said which: drive one rather than all of them (firstUnitHost).
     * A pick is never left for another, not even for one with a unit when the
     * pick has none: nothing would bring the taps back when its unit comes on.
     */
    if (hosts.length > 1 && !chosen) chosenWhy = 'first'
    if (hosts.length > 1 && !chosen) chosen = firstUnitHost(hosts, units)
    /* Not the one taps were going to: they wait for its proof. */
    tapsGo(tapsTo)
    targeted = false
    if (hosts.length > 1 && chosen) await confirmTargeting({ windowMs: proofMs, sleep })
    /*
     * CUT SHORT: the channel dropped under it (recountOwed). Questions that
     * went into the drop were never answered, so what it found is not the
     * answer: it is not this link's count, and it is taken again when the
     * channel is back. A drop before the proof was asked (the names, or the
     * units the first with a unit is chosen by), or under a proof that then
     * had no answer, or two. Not one that came after the proof's one answer:
     * that proof is as good as any. On an account with two or more heard, or
     * whose record says it may have two (a drop can take the second answer
     * with it); one computer's count is kept as it always was.
     */
    if (session === link && cutShort(dropsAt) && (hosts.length > 1 || hadTwo(pickOf()))) {
      cut = true
      logDebug('link', rollCallLine({ hosts, units, cut: true }))
      return hosts
    }
    /* Said once, so a log shows which computer the phone drives and why (rollCallLine). */
    const missing = !proved && pick && !hosts.includes(pick) && (hosts.length > 1 || record?.many === true) ? pick : null
    if (hosts.length > 1 || missing) logDebug('link', rollCallLine({ hosts, units, chosen, why: chosenWhy, addressed: targeted, missing, proof: proofAnswers }))
    /* And on Play, while another is driven in its place (missingPickCard). */
    if (session === link) missingPick = missing && hosts.length > 1 && chosen && chosen !== missing ? missing : null
    /* Counted on this link; and whether it heard two or more, which the next fresh link goes by (holdsFor, remoteMayBeTwo). */
    if (session === link && hosts.length) {
      countedOnLink = true
      noteCount(hosts.length > 1, knownAfter(pickOf()?.known, hosts, proofAnswers, chosen))
    }
    return hosts
  } finally {
    roll?.close()
    /* A link that went while it counted is not this one's to tidy: the next has its own (holdForPick). */
    if (session === link) {
      tapsOver()
      if (cut) oweCount()
      else {
        readsTo = null
        rollCallAsked = readsAsked
        readsAsked = null
        /* A count owed is taken: writes go by what it found. */
        recountOwed = false
        owedOver()
        /* And whatever held reads for it, the join's own hold too, is over: the count has said where they go. One cut short has not (oweCount). */
        readsHeld?.open()
      }
    }
  }
}

/*
 * A COUNT CUT SHORT, OWED (recountOwed). What it heard stays, so writes know
 * two answered and wait (countDone, owedNow), but nothing is decided by it:
 * no computer is driven, and none proved. A choice made by it alone (the
 * first with a unit, from units it may not have finished reading) is no
 * choice, and the pick is chosen again by the count that is owed, so the
 * screen is read again for it then (link.js afterCount). Meanwhile reads go
 * to the pick by name, where the count had heard it and every read so far
 * went to it; who they went to is still written down, for that count to go
 * by (remoteReadsAskedOf).
 *
 * AND WHERE IT HAD NOT HEARD THE PICK, THEY STAY HELD, on an account whose
 * reads wait for its pick (holdsFor): the drop took the pick's answer, or
 * the pick is slow. Let go here, every read made while the link was down or
 * coming back went to whoever answered first, and the mix the launch no
 * longer shows (the MacBook's FM3 over a Pi's "No Fractal device found")
 * came back after the drop. They wait for the count owed, as at a launch:
 * the pick's answer to it lets them go, asked of it, or its first window
 * says where they go. Held COUNT_WAIT_MS from here at most, as any hold is.
 */
function oweCount() {
  /* Asked of the pick already (after a mix on screen, or with every read so far its own): it goes on being. */
  readsTo = chosenWhy === 'pick' && chosen && (readsTo === chosen || readsOnlyTo(chosen)) ? chosen : null
  chosen = null
  chosenWhy = null
  targeted = false
  rollCallAsked = null
  countTried = false
  countedOnLink = false
  recountOwed = true
  if (readsTo || !holdsFor(pickOf())) readsHeld?.open()
  else {
    const held = holdReads()
    held.until = Math.max(held.until, Date.now() + COUNT_WAIT_MS)
    held.kept = true
  }
}

/*
 * AND THE HOLD A COUNT CUT SHORT KEPT RUNS SIX SECONDS FROM THE CHANNEL'S
 * RETURN, and again from when the count owed begins, as a launch's runs
 * from its join: the channel can be back long after the drop. Run from the
 * drop alone, it was over by the time a channel down seven seconds or more
 * came back, and the reads that had waited for the channel went to whoever
 * answered first, the MacBook's FM3 in the header over the Pi's "No Fractal
 * device found".
 */
function keepHeld() {
  if (readsHeld?.kept) readsHeld.until = Math.max(readsHeld.until, Date.now() + COUNT_WAIT_MS)
}

/** Whether a drop since `from` cut a count (or a proof) short: one before its proof was asked, or under a proof it left with no answer or two. See takeCensus. */
const cutShort = (from) =>
  proofFrom === null ? drops !== from || !isJoined(channel) : proofFrom !== from || ((drops !== proofFrom || !isJoined(channel)) && proofAnswers !== 1)

/** Whether a write waits for a count owed: one is, and no computer is proved to be driven alone (see recountOwed). */
const owedNow = () => recountOwed && !(hosts.length > 1 && chosen && targeted)

/** The gate a write waits on while a count is owed and none has begun. */
function owedWait() {
  if (!owedGate) {
    let go = null
    const gate = new Promise((open) => (go = open))
    owedGate = { gate, go }
  }
  return owedGate.gate
}

/** A count has begun, or the link went: whatever waited for one goes on (countDone looks again). */
function owedOver() {
  const was = owedGate
  owedGate = null
  was?.go()
}

/** What a tap waits on beside the count: a name it may be asked of (tapsGoTo). */
function tapsWait() {
  if (!tapsGate) {
    let go = null
    const gate = new Promise((open) => (go = open))
    tapsGate = { gate, go }
  }
  return tapsGate.gate
}

/** Somebody else has answered the count, or it has chosen: who a tap goes to now, or nobody (a name not known, one heard twice, or another is the one driven). */
function tapsGo(name) {
  tapsTo = name && !(hosts.length > 1 && chosen && chosen !== name) ? name : null
  if (tapsTo) openTaps()
}

/** The count is over, or the link went: taps go by what it found, and whatever waited for a name looks again (countDone). */
function tapsOver() {
  tapsTo = null
  openTaps()
}

function openTaps() {
  const was = tapsGate
  tapsGate = null
  was?.go()
}

/** Whether every read on this link so far was asked of `name` (none at all counts): see takeCensus. */
const readsOnlyTo = (name) => !readsAsked || readsAsked.every((host) => host === name)

/** A promise's value, or `value` once `ms` have passed without one. */
function within(promise, ms, value = null) {
  let timer = null
  const late = new Promise((go) => (timer = setTimeout(() => go(value), Math.max(0, ms))))
  return Promise.race([promise, late]).finally(() => clearTimeout(timer))
}

/*
 * NO READ GOES TO WHOEVER ANSWERS FIRST, ON AN ACCOUNT OF TWO COMPUTERS WITH A PICK.
 *
 * Two Raspberry Pis on one account, an FM3 on "fractalpi" and an AM4 on
 * "raspberry pi 3", the AM4 picked under Which unit. At every launch the
 * first reads went to nobody in particular, the FM3's computer answered them
 * first, and for the first few seconds the phone was on the FM3: the AM4's
 * chain blanked for about fifteen seconds, the FM3's scene names for slot 53
 * on the AM4's preset 53, the tempo 180 and then 0, and the log naming the
 * wrong computer.
 *
 * So on a fresh link, where this account has a pick written down and the
 * last roll call it finished heard two or more computers, a read waits for
 * the roll call. The moment the pick's own answer to it comes in, reads are
 * asked of the pick by name, while the rest of the count goes on. A pick
 * that is not heard in the first window holds them for the rest of the
 * count, which then says where they go; a first window that hears one
 * computer lets them go as they always went. A read waits no longer than
 * COUNT_WAIT_MS from when it was made, and no hold outlasts COUNT_WAIT_MS
 * from when it was made (or, kept by a count a drop cut short, from the
 * drop or the channel's return: oweCount, keepHeld): a link where no count
 * comes reads as it always did, and what was read that way is counted as
 * asked of nobody, so it is read again once the count has picked
 * (remoteReadsAskedOf).
 *
 * A tap waits the same way on a link where no roll call has finished yet
 * (countDone), and is dropped at its deadline rather than sent to both
 * units. It goes by name while the count runs only where an earlier one
 * proved that everybody heard so far stays out when another is asked (shared
 * relay-rules tapsGoTo). Other writes wait for the count and its proof, as
 * they always did.
 *
 * ONE COMPUTER IS NEVER HELD. An account that has never picked, or whose
 * last roll call heard one computer, waits for nothing and is addressed to
 * nobody, exactly as in 1.87.47, and that includes a pick left over from
 * when there were two: the first launch that counts one is the last that
 * waits. The pick is the account's own (readPick), so another account
 * signed in on this phone never waits for it. Nor for the disk: the record
 * is read while the link is joined, and one not read by the time the link
 * is up is no pick (holdForPick): nothing waits on a disk (a roll call
 * that has heard two looks for it while it reads their units, takeCensus,
 * and takes no longer for it). Two reads are
 * never held: /healthz, which only asks whether anything is there, and the
 * computer's own name, which link.js reads again once the count has picked
 * (countHosts).
 */
function holdReads() {
  if (readsHeld && Date.now() < readsHeld.until) return readsHeld
  /* One that ran out is over: a count after it holds again, for its own six seconds. */
  readsHeld?.open()
  let open = null
  const gate = new Promise((go) => (open = go))
  const held = { gate, until: Date.now() + COUNT_WAIT_MS }
  held.open = () => {
    if (readsHeld === held) readsHeld = null
    open()
  }
  readsHeld = held
  return held
}

/*
 * On a fresh link, before anybody hears it is up: held when this account's
 * pick holds reads (holdsFor). And from here on, who each read is asked of
 * is written down, for the roll call to come (remoteReadsAskedOf).
 *
 * A RECORD NOT READ YET HOLDS NOTHING. The record is asked of the disk as
 * the link is joined (remoteConnect), and a phone's disk answers in a few
 * milliseconds, long before the join does. An Android disk with other work
 * queued ahead of it at a cold start can take seconds, or never answer, and
 * a short hold for it held the reads and the taps of one computer, the
 * earliest tap dropped, at every launch on such a phone: a slow disk is no
 * pick, as in 1.87.47. When the record does come, a pick that holds holds
 * from then, so long as no read on this link has gone to anybody else and
 * no roll call has finished on it (takeCensus takes it up the same way).
 */
function holdForPick() {
  readsAsked = []
  const record = pickOf()
  if (record) {
    if (holdsFor(record)) holdReads()
    return
  }
  const link = session
  readPick().then(
    (found) => {
      if (session !== link || countedOnLink || readsHeld || !holdsFor(found) || !readsOnlyTo(found.name)) return
      holdReads()
    },
    () => {}
  )
}

const neverHeld = (path) => path === '/healthz' || path === '/store/config/host.name'

/** Resolves once reads may go (holdReads), or at the hold's end, or at a read's own deadline, and never more than COUNT_WAIT_MS after it was asked. */
async function readsWait(deadline) {
  const most = Date.now() + COUNT_WAIT_MS
  for (;;) {
    const held = readsHeld
    if (!held) return
    /*
     * Six seconds from when it was made, or, under a hold a count cut short
     * kept (oweCount), to that hold's end: six seconds from the drop, or
     * from the channel's return (keepHeld). A read
     * made before the drop had spent its own six on the drop, and let go then
     * it went to whoever answered first a moment before the pick's answer to
     * the count owed (a Pi 3 two seconds slow), the other computer's FM3 in
     * the header over a "No Fractal device found".
     */
    const end = Math.min(held.until, held.kept ? held.until : most, Number.isFinite(deadline) ? deadline : Infinity)
    if (Date.now() >= end) return
    let timer = null
    await Promise.race([held.gate, new Promise((go) => (timer = setTimeout(go, end - Date.now())))])
    clearTimeout(timer)
  }
}

/*
 * A WRITE WAITS FOR THE ROLL CALL, so it lands on one unit and not two.
 *
 * Until the roll call has picked a computer (firstUnitHost), nothing is
 * addressed, so a press made in those first seconds went to every computer on
 * the account. Reads are left alone — they are re-read from the one chosen —
 * but a write is held until the count is in, and no longer than it can take.
 */
let counting = null
/** The link that count (or proof) is on. */
let countingLink = null
/** When the run writes are waiting on began: a proof chained behind a count begins when the count ends (countDone). */
let countingSince = 0
/*
 * Whether writes go at once while this count runs, as they did before it
 * (shared relay-rules countsFree): an account whose last count heard one
 * computer, and, for the count at the computer's first answer on a link whose
 * join was not answered, any whose record does not say it may have two
 * (censusHosts). Until it hears two: the second answer (takeCensus).
 */
let countFree = false
const COUNT_WAIT_MS = 6000

/** The run a write waits on, if any. */
const writesWaitOn = () => (counting && !countFree ? counting : null)

/*
 * One at a time. A roll call asked for while another, or the proof of a
 * pick under Which unit, is still running starts when that one ends, so two
 * never write over each other's answers; writes wait for both.
 *
 * `late` is the count link.js takes at the computer's first answer on a link
 * whose join went unanswered (countIfDue). 1.87.47 took none there, and sent
 * every tap at once: so a write still goes at once while it runs, rather
 * than being held a second and a half or dropped, until it hears a second
 * computer, on every account whose record does not say it may have two
 * (shared relay-rules mayBeTwo). That is one computer's every case: a count
 * that heard one, never counted, the record not read off the disk yet, a
 * disk that cannot be read. An account whose last count heard two, or with
 * a 1.87.47 pick not counted since, holds them as at any join. And where the
 * last count heard one they go at once at a join's own count too, since 1
 * January 2027 (countsFree says why, and who not).
 */
export function censusHosts(options = {}) {
  /* Only one on this link: a count left running by a link that has gone is nothing to wait for. */
  const before = counting && countingLink === session ? counting : null
  /* Never for a count owed: the one cut short heard two, or the record says it may have (takeCensus). */
  const free = !before && !recountOwed && countsFree(pickOf(), options?.late === true)
  const run = before
    ? before
        .catch(() => {})
        .then(() => {
          countingSince = Date.now()
          return takeCensus(options)
        })
    : takeCensus(options)
  counting = run
  countingLink = session
  countingSince = Date.now()
  countFree = free
  /* A count owed has begun: what waited for one waits for it now (countDone). */
  owedOver()
  run.finally(() => {
    if (counting !== run) return
    counting = null
    countFree = false
  }).catch(() => {})
  return run
}

/**
 * Resolves once no roll call (or proof) is running, or after COUNT_WAIT_MS at most.
 *
 * A TAP WAITS NO LONGER THAN ITS DEADLINE. The roll call runs after every
 * full join — launch, Android coming back, a join that failed — and a tap in
 * the second and a half after one can find it still counting. It is not cut
 * short for the tap: it is what stops one write landing on two units. The
 * tap waits for it inside its own deadline instead, and if the count outlasts
 * that, the tap is dropped (see remoteRequest) rather than sent late.
 *
 * AND A TAP BEFORE THE FIRST COUNT, on an account of two with a pick, waits
 * as its reads do (holdReads): between the link coming up and the count
 * beginning, nothing is counted yet, and a tap sent then went to both units.
 *
 * Each run is waited for COUNT_WAIT_MS from when it began, and a write never
 * less than that from when it was made: an edit made as a count began, with
 * Which unit tapped during it, waited six seconds from when it was made and
 * then went in the middle of the pick's proof, asked of nobody, to both units.
 *
 * AND A TAP GOES AS SOON AS THERE IS SOMEBODY TO ASK IT OF BY NAME (tapsTo),
 * with the rest of the count still running. `waited` is a write that waited
 * for the link itself (requestOnceNow): an edit too then waits for the
 * link's first count to begin, as a tap does (countDue).
 */
async function countDone(deadline, waited = false) {
  const made = Date.now()
  const tap = Number.isFinite(deadline)
  const cap = tap ? deadline : Infinity
  for (;;) {
    if (tap && tapsTo) return
    const run = writesWaitOn()
    const held = run ? null : pickHeld(deadline)
    /* A count cut short by a drop, owed and not begun, or this link's first: waited for as one running is (recountOwed, countDue). */
    const owed = run || held || !(owedNow() || countDue(deadline, waited)) ? null : owedWait()
    if (!run && !held && !owed) return
    const most = Math.min(cap, (run ? Math.max(made, countingSince) : made) + COUNT_WAIT_MS)
    const end = held ? Math.min(most, held.until) : most
    const left = end - Date.now()
    if (left <= 0) return
    let timer = null
    await Promise.race([run ? run.catch(() => {}) : held ? held.gate : owed, ...(tap ? [tapsWait()] : []), new Promise((go) => (timer = setTimeout(go, left)))])
    clearTimeout(timer)
  }
}

/** The hold a tap waits on before the first roll call of a link has finished: see countDone. */
const pickHeld = (deadline) => (Number.isFinite(deadline) && !countedOnLink && readsHeld && Date.now() < readsHeld.until ? readsHeld : null)

/** A link nobody has counted yet, on an account that has had two on: a tap, or an edit that waited for the link, waits for that count to begin. */
const countDue = (deadline, waited = false) => (waited || Number.isFinite(deadline)) && !countTried && Boolean(channel && isJoined(channel)) && hadTwo(pickOf())

/**
 * Whether a write may not go now. A TAP (it has a deadline): while anything
 * holds it and there is nobody to ask it of by name (tapsTo). An EDIT: while
 * two answer and the one driven is not proved, or a count cut short by a
 * drop is owed and has not been taken (recountOwed).
 */
const writeHeld = (deadline) =>
  Number.isFinite(deadline)
    ? !tapsTo && Boolean(writesWaitOn() || pickHeld(deadline) || owedNow() || countDue(deadline))
    : Boolean((writesWaitOn() && hosts.length > 1 && !(chosen && targeted)) || owedNow())

/** Shout one read and keep every answer, rather than the first; `heard` hears each as it comes. */
async function collectAnswers({ path, host = null, windowMs, sleep, heard = null }) {
  const asked = shout({ path, host, heard })
  try {
    if (await asked.sent) await sleep(windowMs)
  } catch {
    // A question that could not be asked tells us nothing, which is what the
    // empty answer list already says.
  } finally {
    asked.close()
  }
  return asked.answers
}

/**
 * The same question, kept open until `close()`: every answer to it is kept
 * meanwhile. `sent` is false for one that could not be asked, which tells
 * nothing, as the empty list already says.
 */
function shout({ path, host = null, heard = null }) {
  const id = `census-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
  const answers = []
  if (heard) answers.heard = heard
  censuses.set(id, answers)
  const payload = { id, method: 'GET', path, body: null }
  if (host) payload.host = host
  let sent
  try {
    sent = Promise.resolve(channel.send({ type: 'broadcast', event: 'req', payload })).then(
      () => true,
      () => false
    )
  } catch {
    sent = Promise.resolve(false)
  }
  return {
    answers,
    sent,
    close: () => {
      censuses.delete(id)
      return answers
    }
  }
}

/** A pick not heard in the roll call's first window, asked its name alone, and its unit: see takeCensus. */
async function askAlone(name, { windowMs, sleep }) {
  const [named, health, device] = await Promise.all([
    collectAnswers({ path: '/store/config/host.name', host: name, windowMs, sleep }),
    collectAnswers({ path: '/healthz', host: name, windowMs, sleep }),
    collectAnswers({ path: '/device', host: name, windowMs, sleep })
  ])
  return { names: await namesFrom(named, decode), unit: await unitFrom(health, decode, device) }
}

/**
 * Ask each computer, by name, what it has plugged in.
 *
 * Only when there is more than one: with one computer there is nothing to
 * choose, and the unit is on the screen already. All at once, so the wait is
 * one window however many there are. A name two computers share cannot be
 * addressed to one of them, so it is not asked; see unitFrom for why an
 * answer that does not come back alone is not believed either.
 */
async function readUnits({ windowMs, sleep, only = null }) {
  const once = onceNames(hosts).filter((name) => !only || only.includes(name))
  const found = await Promise.all(
    once.map(async (name) => {
      const [health, device] = await Promise.all([
        collectAnswers({ path: '/healthz', host: name, windowMs, sleep }),
        collectAnswers({ path: '/device', host: name, windowMs, sleep })
      ])
      return [name, await unitFrom(health, decode, device)]
    })
  )
  return Object.fromEntries(found.filter(([, unit]) => unit))
}

/**
 * WHICH UNIT EACH COMPUTER HAS, ASKED AGAIN: the roll call's own addressed
 * /healthz and /device to each, and nothing else (readUnits). For Play's card
 * that says the unit is on another computer (shared relay-rules
 * unitElsewhere): asked when it comes up and every ELSEWHERE_WATCH_MS while
 * it is up (link.js watchUnits), so a unit plugged in, or taken away, on any
 * of them is said within seconds. Reads only, and no tap waits for them;
 * not while a roll call or a proof is running, which reads its own; and
 * only with two or more computers, so one computer is never asked anything
 * more. A computer that does not answer keeps what it said last. `only`
 * asks just those names: the ones that have not said, given longer
 * (link.js askUnknownUnits, relay-rules UNIT_ASK_MS).
 */
export async function refreshUnits({ windowMs = 1500, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), only = null } = {}) {
  if (hosts.length < 2 || !channel || !isJoined(channel) || counting) return units
  const link = session
  const asked = hosts
  const found = await readUnits({ windowMs, sleep, only })
  if (session !== link || counting || hosts !== asked) return units
  const next = { ...units, ...found }
  /* The same object while nothing changed, so nobody redraws for it. */
  if (JSON.stringify(next) !== JSON.stringify(units)) units = next
  return units
}

/**
 * WHAT EACH OTHER COMPUTER'S UNIT IS ON, for Which unit's cards (shared
 * relay-rules OTHERS_READ): GET /preset and GET /scene, asked by name of each
 * computer that is not the one driven and has a unit plugged in, once, when
 * Which unit opens. Reads only, shouted the way the roll call's are (always
 * GET), so nothing can change which computer is driven or what any unit is
 * doing. No tap waits for them, and not while a roll call or a proof is
 * running. Only with two or more computers. A computer that does not answer
 * in PLAYING_ASK_MS, or answers with another (two answers), is left out: its
 * card has no preset line. What the one driven is on is the screen's own.
 */
export async function readOthersPlaying({ windowMs = PLAYING_ASK_MS, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  if (hosts.length < 2 || !channel || !isJoined(channel) || counting) return {}
  const names = othersToAsk(hosts, units, chosen)
  if (!names.length) return {}
  const link = session
  const asked = hosts
  const found = await Promise.all(
    names.map(async (name) => {
      const [preset, scene] = await Promise.all(OTHERS_READ.map((path) => collectAnswers({ path, host: name, windowMs, sleep })))
      return [name, await playingFrom(preset, scene, decode)]
    })
  )
  if (session !== link || hosts !== asked) return {}
  return Object.fromEntries(found.filter(([, now]) => now))
}

/**
 * Prove that addressing a request to one Mac actually leaves the others out.
 *
 * The host end of this only exists in a new enough ForgeFX; an older one has
 * never heard of an addressed request and answers it like any other. So the app
 * does not take the feature on trust — it asks the chosen Mac one addressed
 * question and counts the answers. Exactly one means every other Mac stayed out
 * of it, which is the only evidence that a write will land in one place.
 */
async function confirmTargeting({ windowMs, sleep }) {
  if (!chosen) return false
  /* When it was asked, for whether a drop cut it short (cutShort). */
  proofFrom = drops
  const answers = await collectAnswers({
    path: '/store/config/host.name',
    host: chosen,
    windowMs,
    sleep
  })
  proofAnswers = answers.length
  targeted = answers.length === 1
  /* What this proof proved, and on what: see stillProved. */
  provedOn = targeted ? { name: chosen, session, drops: proofFrom, unit: JSON.stringify(units[chosen] ?? null) } : null
  return targeted
}

/*
 * A TAP ON THE COMPUTER ALREADY DRIVEN, PROVED ON THIS VERY CONNECTION, WITH
 * THE SAME UNIT, IS NOT PROVED AGAIN (9 December 2026: "press AM4 on raspberry
 * pi 3 — 2775ms" on the one already driven, a 1.5 s proof and a fresh read of
 * the unit for no change). Only that: the same name, driven and proved
 * (targeted), on the same channel with no drop since the proof was asked, no
 * count or proof running or owed, and the unit it said then the one it says
 * now. Anything else is proved as it always was, so two computers answering
 * to one name are never both driven.
 */
let provedOn = null
function stillProved(name) {
  return Boolean(
    provedOn &&
      name === chosen &&
      /* Already the remembered pick: a tap on one driven 'first', or in a missing pick's place, makes it the pick (provePick). */
      chosenWhy === 'pick' &&
      !missingPick &&
      provedOn.name === name &&
      targeted &&
      hosts.length > 1 &&
      hosts.includes(name) &&
      onceNames(hosts).includes(name) &&
      !counting &&
      !recountOwed &&
      session &&
      provedOn.session === session &&
      provedOn.drops === drops &&
      channel &&
      isJoined(channel) &&
      provedOn.unit === JSON.stringify(units[name] ?? null)
  )
}
/** pickHost's answer for that tap: truthy, as a proof that held is, and told apart by link.js chooseHost. */
export const PICK_ALREADY = 'already'

/**
 * Drive this Mac and no other.
 *
 * Remembered, because the answer does not change between one visit and the
 * next: the phone in your pocket belongs to the rig you play, not to whichever
 * Mac happened to answer first.
 *
 * A pick tapped while a roll call is still running waits for it to end, so
 * nothing the count decides lands over the tap; and writes wait for the
 * count and for the pick's proof (whileProving), unaddressed for not a
 * moment in between. That includes the first window of a fresh link (Android
 * back on screen), when nothing is counted yet: the count is what lists the
 * computer tapped, and a tap then was dropped and the screen read again.
 *
 * Whoever subscribed (subscribeSwitching) is told the moment another
 * computer than the one driven is picked, before any read is asked of it:
 * link.js drops what is on its way from the one left, so none of it is filed
 * under the unit on screen, and nothing the new one answers is either until
 * its unit has been read.
 */
export async function pickHost(
  name,
  { windowMs = 1500, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}
) {
  const before = countingLink === session ? counting : null
  if (!before && !hosts.includes(name)) return false
  if (!before && stillProved(name)) return PICK_ALREADY
  return whileProving(provePick(name, before, { windowMs, sleep }))
}

/** The pick that did not answer while another is driven in its place, or null: see missingPick. */
export const remoteMissingPick = () => missingPick

/**
 * KEEP THIS ONE, on Play's card for a pick that never answers: the computer
 * driven in its place becomes the pick, and the card is not shown again. It
 * was proved by the roll call that drove it, so nothing is asked of it.
 */
export function keepDriven() {
  if (!missingPick || !chosen || hosts.length < 2) return false
  missingPick = null
  chosenWhy = 'pick'
  rememberHost(chosen).catch(() => {})
  return true
}

/**
 * FORGET, beside a pick that does not answer under Which unit: nothing is
 * picked from now on, so the next roll call drives the first computer with
 * a unit, as with nothing ever picked (firstUnitHost), and says nothing.
 */
export function forgetMissingPick() {
  const name = missingPick
  if (!name) return false
  missingPick = null
  dropName(name).catch(() => {})
  return true
}

/** Told when a roll call's first window heard two or more after a read went to whoever answered first: see takeCensus. */
const mixedWatchers = new Set()
export function subscribeMixed(fn) {
  mixedWatchers.add(fn)
  return () => mixedWatchers.delete(fn)
}

/** Told when Which unit moves to another computer, before a read is asked of it: see pickHost. */
const switchWatchers = new Set()
export function subscribeSwitching(fn) {
  switchWatchers.add(fn)
  return () => switchWatchers.delete(fn)
}

async function provePick(name, before, { windowMs, sleep }) {
  if (before) {
    await before.catch(() => {})
    /* Its own proof begins now: see countDone. */
    countingSince = Date.now()
  }
  if (!hosts.includes(name)) return false
  if (name !== chosen) {
    /* What the reads of the last roll call were asked of is not this one's (remoteReadsAskedOf). */
    rollCallAsked = null
    for (const fn of [...switchWatchers]) {
      try {
        fn(name)
      } catch {
        // The pick stands, whatever the screen made of it.
      }
    }
  }
  chosen = name
  chosenWhy = 'pick'
  targeted = false
  /* Picked: the one that did not answer is no longer the pick. */
  missingPick = null
  if (hosts.length > 1) readsTo = name
  /* Written down, not waited for: a disk that does not answer never holds the proof, nor every write behind it. */
  rememberHost(name).catch(() => {})
  const link = session
  const dropsAt = drops
  proofFrom = null
  if (hosts.length > 1) await confirmTargeting({ windowMs, sleep })
  /*
   * A PROOF THE CHANNEL DROPPED UNDER PROVES NOTHING, unless its one answer
   * was in: its question went into the drop, and no answer is not a
   * computer app too old to be asked alone. Taken again with the count,
   * when the channel is back (see recountOwed): the pick is this one,
   * written down, and it stays the one reads are asked of meanwhile. A
   * write waits for it (owedNow).
   */
  if (hosts.length > 1 && session === link && cutShort(dropsAt)) {
    logDebug('link', `the link dropped while ${name}, picked under Which unit, was asked alone: the computers are counted again when it is back`)
    targeted = false
    countTried = false
    countedOnLink = false
    recountOwed = true
  }
  return targeted
}

/*
 * AND A PICK UNDER WHICH UNIT IS PROVED BEFORE A WRITE GOES. Between the tap
 * and the proof (confirmTargeting), nothing was addressed: a scene tapped in
 * that second and a half went to every computer on the account, both units.
 * Now a write waits for the proof as it waits for the roll call (countDone),
 * and a read goes to the one just picked.
 */
function whileProving(run) {
  counting = run
  countingLink = session
  countingSince = Date.now()
  countFree = false
  /* No tap goes to the computer picked before, nor to this one until it is proved. */
  proving = run
  tapsTo = null
  owedOver()
  run
    .finally(() => {
      if (proving === run) proving = null
      if (counting !== run) return
      counting = null
      /* A proof cut short leaves reads with the pick, until the count owed (provePick). */
      if (!recountOwed) readsTo = null
    })
    .catch(() => {})
  return run
}

/*
 * THE PICK IS THE ACCOUNT'S, NOT THE PHONE'S. Kept under the account's own id,
 * with what its last roll call heard beside it (two or more, or one), so
 * another account signed in on this phone never waits for a computer it has
 * never seen, nor finds that computer's name in its log; Sign out forgets it
 * from memory, and Delete account from the disk too. All in the one key the
 * pick was always kept in (shared/relay-rules readPicks): the one bare name
 * 1.87.47 and earlier kept for the whole phone is taken as the account's
 * that reads it first, and then is gone. What the count heard is kept for
 * every account, a pick or none: one computer goes as in 1.87.47 from its
 * second launch on (censusHosts, remoteMayBeTwo).
 *
 * A disk that could not be read is no pick for now, and it is never written
 * over: every other account's pick is still on it, and the next read asks
 * it again.
 */
const HOST_KEY = 'fractal.remote.host'
/* The key as last read or written: every account's entry, and a bare name not yet taken. */
let book = null
let bookReading = null

/** The record for the account signed in, once read; null before. */
const pickOf = () => (pickRecord && pickRecord.uid === userId ? pickRecord : null)
/** Reads wait for a pick only when the account's last roll call heard two or more: never for one computer. */
const holdsFor = (record) => Boolean(record?.name && record.many === true)

function loadBook() {
  if (book) return Promise.resolve(book)
  if (!bookReading) {
    bookReading = (async () => {
      await null
      let text = null
      let failed = false
      try {
        text = await AsyncStorage.getItem(HOST_KEY)
      } catch {
        failed = true
      }
      bookReading = null
      /* Not kept, and so never saved over (saveBook): everything goes as it always did meanwhile. */
      if (failed) return { ...readPicks(null), unread: true }
      if (!book) book = readPicks(text)
      return book
    })()
  }
  return bookReading
}

function saveBook() {
  if (!book) return Promise.resolve()
  try {
    return Promise.resolve(AsyncStorage.setItem(HOST_KEY, writePicks(book.accounts))).catch(() => {})
  } catch {
    // A choice we cannot write down still holds for this session.
    return Promise.resolve()
  }
}

function readPick() {
  const uid = userId
  if (!uid) return Promise.resolve(null)
  if (pickOf()) return Promise.resolve(pickOf())
  return loadBook().then((kept) => {
    if (userId !== uid) return null
    /* A pick written while the disk was being read wins over what the read finds. */
    if (pickOf()) return pickOf()
    /* Not read: no pick this time, and asked again at the next link. */
    if (kept.unread) return { uid, ...pickEntry(null) }
    if (!kept.accounts[uid] && kept.legacy) {
      kept.accounts[uid] = { name: kept.legacy, many: null }
      kept.legacy = null
      saveBook()
    }
    pickRecord = { uid, ...pickEntry(kept.accounts[uid]) }
    return pickRecord
  })
}

/** Who a proof has found stays out when another is asked by name, for the disk: nothing at all while there is nobody (shared relay-rules knownAfter). */
const knownOf = (record) => (record?.known?.length ? { known: record.known } : {})

const rememberHost = async (name) => {
  const uid = userId
  if (!uid) return
  const record = { uid, ...pickEntry(pickOf()), name }
  pickRecord = record
  const kept = await loadBook()
  kept.accounts[uid] = { name, many: record.many, ...knownOf(record) }
  await saveBook()
}

/** The account's pick let go, when it is still `name`: what it last counted is kept. */
async function dropName(name) {
  const uid = userId
  const record = pickOf()
  if (!uid || record?.name !== name) return
  pickRecord = { uid, name: null, many: record.many, ...knownOf(record) }
  const kept = await loadBook()
  kept.accounts[uid] = { name: null, many: record.many, ...knownOf(record) }
  await saveBook()
}

/** Whether the roll call just finished heard two or more, and who has been proved: kept for the account's next launch, a pick or none. */
function noteCount(many, known = []) {
  const record = pickOf()
  if (!record || (record.many === many && JSON.stringify(record.known ?? []) === JSON.stringify(known))) return
  record.many = many
  record.known = known
  loadBook()
    .then((kept) => {
      kept.accounts[record.uid] = { name: record.name, many, ...knownOf({ known }) }
      return saveBook()
    })
    .catch(() => {})
}

/** Signed out: the next account reads its own. */
function forgetPick() {
  pickRecord = null
}

/** The account is gone: its pick and its count go from the disk too. */
async function dropPick(uid) {
  forgetPick()
  if (!uid) return
  const kept = await loadBook()
  if (!(uid in kept.accounts)) return
  delete kept.accounts[uid]
  await saveBook()
}

/* ------------------------------------------------------------------ */
/* Sending                                                             */
/* ------------------------------------------------------------------ */

/**
 * The socket went, as an error anything upstream can recognise without reading
 * English.
 *
 * Several sentences mean "the relay dropped", and every one of them used to
 * arrive at a caller as an ordinary failure indistinguishable from "the unit
 * refused this". The flag is what lets a caller tell "this never left the
 * phone" from "the unit said no".
 */
function linkDown(message) {
  const err = new Error(message)
  err.linkDown = true
  /*
   * A SECOND FLAG, DELIBERATELY NOT THE SAME ONE.
   *
   * `linkDown` decides whether `request` tries again, and adding anything to
   * that set changes what gets RESENT — which for the tap tempo route means a
   * beat sent twice, and a beat sent twice is a beat that never happened. So
   * "the link is why this failed" is said separately from "ask again", and
   * only the screens read it. See rig.clearLinkFault.
   */
  err.aboutLink = true
  return err
}

/** Nothing can be answered on a channel that has gone. Fail them now, loudly. */
function failWaiting(message) {
  for (const [, pending] of waiting) pending.reject(linkDown(message))
  waiting.clear()
}

/**
 * Wait for the relay to come back, for a little while.
 *
 * realtime-js rejoins on its own after a socket closes — a phone locked, a hand
 * from wifi to cellular, a tunnel — and it takes a second or two. On a phone
 * that is not an edge case, it is Tuesday. Polled rather than subscribed
 * because the case this exists for is realtime-js flipping its own channel back
 * to joined underneath us.
 */
export async function waitForRelay(
  ms = RELAY_GRACE,
  step = 150,
  sleep = (n) => new Promise((r) => setTimeout(r, n)),
  { socket = false } = {}
) {
  const until = Date.now() + ms
  for (;;) {
    const chan = session?.chan || channel
    /* A tap waits for the socket as well as the channel: see socketUp. */
    if (chan && isJoined(chan) && (!socket || socketUp())) {
      if (channel !== chan) {
        channel = chan
        announce()
      }
      return true
    }
    if (Date.now() >= until) return false
    await sleep(step)
  }
}

/**
 * Send one request over the relay and wait for its reply.
 *
 * Every message carries an id because replies arrive on a shared broadcast
 * channel with no ordering guarantee — matching on id is the only way to know
 * which answer belongs to which question.
 *
 * A dropped socket is not a failed request. A request that could not travel
 * waits for the relay to come back and goes again, once. Repeating is safe
 * because everything relayed says where something should END UP rather than
 * what should happen next — see `repeatable`, and the one route that isn't.
 */
export async function remoteRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase()
  /* The newest press of its control, written down before anything can hold it: see relaySend.
     A write with no deadline is a press made now, never dropped itself — closing the tuner, so an
     opening still waiting in a drop is not sent after the close (shared/relay-rules newestPresses). */
  presses.made(path, options.body, method === 'GET' || Number.isFinite(options.deadline) ? options.deadline : tapDeadline(Date.now()))
  /* Held while the roll call picks a computer: see countDone. */
  if (method !== 'GET') await countDone(options.deadline)
  /*
   * A tap the roll call held past its deadline is dropped, not sent late —
   * and so is one the roll call is STILL holding, whatever the clock says. A
   * timer can go off a millisecond early by Date.now() (link.js downNow says
   * how often Node's did), and then the clock alone read "a millisecond to
   * spare" and let the tap through mid-count, addressed to nobody: on an
   * account with two computers, computer app 1.87.4 carries out a write
   * addressed to nobody on both, which is the one thing the roll call is
   * there to stop. A count that has finished is never mistaken for one still
   * running: censusHosts lets go of `counting` before countDone's wait ends.
   */
  if (Number.isFinite(options.deadline) && ((method !== 'GET' && writeHeld(options.deadline)) || pastDeadline(options.deadline, Date.now()))) {
    logDebug('wire', `${method} ${path} not sent — past its deadline while the computers were counted`)
    /* With a newer press of its control held too, that one's business: see requestOnce's end. */
    const over = presses.overtaken(path, options.body, options.deadline)
    throw notSentError({ late: over || linkLooksUp(), overtaken: over })
  }
  /*
   * NEVER ASKED OF NOBODY WHILE TWO ANSWER AND THE ONE DRIVEN IS NOT PROVED.
   * A write with no deadline (an edit) that has waited out a count or a
   * pick's proof that is still running, one that hangs, is refused rather
   * than sent to both units.
   */
  /* Nor while a count cut short by a drop is owed and has not been taken: see recountOwed. */
  if (method !== 'GET' && writeHeld(options.deadline)) {
    logDebug('wire', `${method} ${path} not sent — two computers answer, and the one driven is not proved yet`)
    throw notSentError({ late: linkLooksUp() })
  }
  /*
   * A dump that arrived in the wrong order is asked for again, not shown.
   *
   * See lib/retry.js for what that message is and why it happens. The browser
   * has wrapped its requests this way for as long as the message has existed;
   * the phone showed it raw, on stage, in the codec's own words. Wrapped here
   * rather than in device.js because every read that wants a preset dump —
   * the block list, the scene names, the volume slider's level — passes
   * through this one function.
   *
   * A tap asked again goes in with `went` set: the unit answered the first
   * one, so the tap reached it, and nothing after may call it "not sent".
   */
  return withRetry((again) => requestOnce(path, method, options, { went: again > 0 }), {
    method,
    path,
    deadline: options.deadline,
    /* An answer that came back garbled went: a VP4's preset or scene is not sent again for it. */
    once: sendsOnce(method, path, options.body)
  })
}

/**
 * Whether the link reads as up right now: joined, its socket open, and the
 * computer answering. Only for choosing the words a dropped tap is said in.
 */
const linkLooksUp = () => !!channel && isJoined(channel) && socketUp() && hostSeen

/* When each control's newest tap was pressed (shared/relay-rules newestPresses). */
const presses = newestPresses()

/*
 * WHETHER THE SOCKET UNDER THE CHANNEL IS OPEN, which 'joined' does not say.
 *
 * realtime-js keeps a channel 'joined' across a socket that has closed, and a
 * broadcast sent on it then is not refused: it is posted to the relay server
 * over HTTPS instead (RealtimeChannel.send, "falling back to REST API"), with
 * a ten-second timeout, and this end has never read whether that worked. A
 * tap that went that way could reach the computer ten seconds after the
 * press. So a tap waits for the socket, inside its deadline, and is never
 * handed to that fallback. Reads keep going as they always went.
 *
 * True when the client cannot say — an older realtime-js, or a test's
 * stand-in — so nothing that worked before is held up by not knowing.
 */
function socketUp() {
  try {
    const rt = session?.client?.realtime ?? client?.realtime
    return typeof rt?.isConnected === 'function' ? rt.isConnected() !== false : true
  } catch {
    return true
  }
}

/*
 * WHETHER A SEND ON THIS CHANNEL GOES ON ITS SOCKET, asked the way
 * realtime-js itself asks before choosing (RealtimeChannel.send:
 * `channelAdapter.canPush()`), not the way socketUp does. On the socket, with
 * `ack: false`, a send always answers 'ok'. Off it, send() posts the message
 * over HTTPS, and that road answers 'error' for any fetch that failed —
 * including one that failed after the relay server had taken the post and
 * passed it on. For a VP4's preset or scene that 'error' is the one answer
 * that must not be read as "never left" (see relaySend).
 *
 * Asked of the channel, so it cannot disagree with send(). A channel with no
 * adapter to ask (a test's stand-in) is read as socketUp reads it.
 */
function pushesNow(chan) {
  try {
    const adapter = chan?.channelAdapter
    if (typeof adapter?.canPush === 'function') return adapter.canPush() === true
  } catch {
    return false
  }
  return isJoined(chan) && socketUp()
}

/*
 * WHAT THIS DEVICE IS SENDING THE COMPUTER, for Update now (lib/hostUpdate
 * busySending): writes still out, and when the last one finished. Every
 * write but the phone's own note (written every few minutes whatever is
 * happening) and the update request itself: a save, a capture and a change
 * of the chain are all writes, and a computer that restarts under one cuts
 * it off. Only counted; nothing is held or sent differently for it.
 */
let sendsOut = 0
let lastSentAt = 0
/* Spelled out rather than imported (the relay's benches stand in for every import): phone-note PHONE_NOTE_PATH and hostUpdate HOST_UPDATE_PATH, held equal by test/host-update.mjs. */
const NOT_SENDING = ['/store/config/phone.seen', '/store/config/host.update']
const countsAsSending = (method, path) => method !== 'GET' && !NOT_SENDING.includes(path)
/** { out, at }: writes to the computer still out, and when the last one finished (0 for none yet). */
export const sendingHere = () => ({ out: sendsOut, at: lastSentAt })

async function requestOnce(path, method, options, trip = { went: false }) {
  if (!countsAsSending(method, path)) return requestOnceNow(path, method, options, trip)
  sendsOut++
  try {
    return await requestOnceNow(path, method, options, trip)
  } finally {
    sendsOut = Math.max(0, sendsOut - 1)
    lastSentAt = Date.now()
  }
}

async function requestOnceNow(path, method, options, trip = { went: false }) {
  /*
   * Nothing is changed while two Macs are listening. A write is not sent to the
   * wrong unit — it is carried out on both. Reads are left alone deliberately:
   * they are a coin flip rather than a hazard, and the screen that has to
   * explain this is built out of reads.
   */
  if (method !== 'GET') {
    const clash = hostConflict()
    if (clash) {
      const err = new Error(clash)
      err.status = 409
      err.hostConflict = true
      throw err
    }
  }

  const why = forbiddenRemotely(method, path)
  if (why) {
    const err = new Error(`You can't ${why} from your ${deviceNoun()} — do that at the computer.`)
    err.status = 403
    err.remoteBlocked = true
    logDebug('wire', `${method} ${path} refused here`, why)
    throw err
  }

  /*
   * One budget for the whole request, not one per attempt. A flapping link
   * would otherwise cost double on every request, and the screen deciding
   * whether a unit is really gone asks several in a row.
   */
  const graceUntil = Date.now() + (options.graceMs ?? RELAY_GRACE)
  /*
   * A TAP'S BUDGET ENDS AT ITS DEADLINE, not at the grace. Everything below
   * is the same for a tap as for anything else — the wait for a channel
   * coming back, the second attempt after a drop — only shorter: what fits
   * inside the deadline still happens, so a connected rig, and a sub-second
   * blip, go exactly as they always did. What does not fit is not sent.
   */
  const tap = Number.isFinite(options.deadline)
  const until = tap ? Math.min(graceUntil, options.deadline) : graceUntil
  const attempts = repeatable(path) ? 2 : 1
  /*
   * A VP4'S PRESET OR SCENE GOES ON THE WIRE ONCE. A second Program Change
   * loads the preset again, losing what the player had not saved, and the
   * computer cannot tell it from the first (shared/relay-rules sendsOnce). So
   * the second try is only for one that never left.
   */
  const once = sendsOnce(method, path, options.body)

  /*
   * Every request passes here, which is why the log is written here and nowhere
   * else. A phone has no console to open — a failure on a stage had nowhere at
   * all to go, and a bad evening could not be reconstructed afterwards.
   *
   * What is kept is the shape of the trip, not its contents: the method, the
   * path, how long it took, and what went wrong. Bodies are deliberately left
   * out — this log is written to be pasted into a chat, and a preset dump is
   * neither readable nor anybody else's business.
   */
  const began = Date.now()
  let last = null
  let overtaken = false
  for (let attempt = 0; attempt < attempts; attempt++) {
    /* The second attempt is checked too: it is the one that used to land late. */
    if (tap && pastDeadline(options.deadline, Date.now())) break
    if (attempt > 0 && once && trip.went) break
    try {
      const waited = !channel || !isJoined(channel)
      await relayReady(until - Date.now(), tap)
      /* A read on a fresh link waits for the roll call to say who it is asked of: see holdReads. */
      if (method === 'GET' && readsHeld && !neverHeld(path)) await readsWait(options.deadline)
      /*
       * AND A WRITE THAT WAITED FOR THE LINK IS HELD AS ONE MADE ON IT. Made
       * while the app was still coming back, it had been let through the count
       * before there was one, and went the moment the channel was up, asked of
       * nobody: on an account of two or more, carried out on every unit.
       */
      if (method !== 'GET' && (waited || writeHeld(options.deadline))) {
        await countDone(options.deadline, waited)
        if (writeHeld(options.deadline)) throw tap ? tooLate() : notSentError({ late: linkLooksUp() })
      }
      const answer = await relaySend(method, path, options, trip)
      const took = Date.now() - began
      /* Only the slow ones. Logging every read would bury the one line that
         matters under four hundred that do not. */
      if (took > 1500) logDebug('wire', `${method} ${path} — ${took}ms`)
      return answer
    } catch (err) {
      /* Too late to put on the wire, or a newer press of the same control was made: no attempt after this one either. */
      if (err?.late) {
        overtaken = err.overtaken === true
        break
      }
      // Only a relay that went missing is worth repeating. A 403, a 409, a unit
      // that answered "no" — those are answers, and asking again gets the same
      // one a second slower.
      if (!err?.linkDown) {
        /* A computer's store with no such document is an answer, not a failure: the browser does not log it either (src/lib/forgefx.js routine). Nor is a block the computer has no help for, which on an AM4 or a VP4 is every one of them: logged as failed, holding a pedal counted as a problem and sent the log. */
        if (!(method === 'GET' && /^\/(store\/config|help\/blocks)\//.test(path) && err?.status === 404)) logDebug('wire', `${method} ${path} failed`, err?.message)
        throw err
      }
      last = err
      logDebug('wire', `${method} ${path} — link down, attempt ${attempt + 1} of ${attempts}`)
    }
  }
  /*
   * A TAP THAT NEVER LEFT IS SAID AS ONE, and a tap that did is not. One that
   * went on the wire and lost its answer to a drop may well have landed, so
   * it keeps the sentence it always had — "The connection dropped before your
   * computer answered." — and is never sent again past its deadline. Only one
   * that never went is "Not sent".
   */
  /*
   * And one a newer press of its control took over, whether or not a first
   * try of it went, is dropped as late and marked `overtaken`: the screen
   * leaves the newer press's tile up and says nothing for it (see
   * shared/relay-rules newestPresses).
   */
  /*
   * And one the clock dropped — its deadline passed waiting for the channel —
   * while a newer press of its control was made: the same, since it is that
   * newer press the player meant. Said as plainly not sent, its screen put
   * back the tile the newer press had lit, over a unit on the newer one.
   */
  if (tap && !overtaken && !trip.went) overtaken = presses.overtaken(path, options.body, options.deadline)
  if (tap && (overtaken || !trip.went)) {
    logDebug('wire', `${method} ${path} not sent${trip.went ? ' again' : ''} — ${overtaken ? 'a newer press of it was made' : 'the link could not carry it before its deadline'}`)
    throw notSentError({ late: overtaken || linkLooksUp(), overtaken })
  }
  logDebug('wire', `${method} ${path} gave up`, last?.message)
  throw last || linkDown('The connection dropped before your computer answered.')
}

async function relayReady(grace, tap = false) {
  if (channel && isJoined(channel)) {
    if (!tap || socketUp()) return
    /* Joined over a socket that has closed: a tap waits for the socket, inside its deadline. */
    if (grace > 0 && (await waitForRelay(grace, 150, undefined, { socket: true }))) return
    throw linkDown('The connection to your computer dropped.')
  }
  if (channel) {
    channel = null
    seen(false)
    announce()
  }
  // Nothing was ever set up, and nothing is coming: say so now rather than
  // making someone watch a grace period elapse over an empty session.
  if (!session && !connecting) throw linkDown('Not connected to your computer.')
  if (grace > 0 && (await waitForRelay(grace, 150, undefined, { socket: tap }))) return
  throw linkDown('The connection to your computer dropped.')
}

/** Too late to send: said by relaySend, read by requestOnce, never shown. */
const tooLate = (overtaken = false) => Object.assign(linkDown('Too late to send.'), { late: true }, overtaken ? { overtaken } : {})

/** One trip: shout the question, match the answer by id, unwrap it. */
async function relaySend(method, path, options, trip = { went: false }) {
  const tap = Number.isFinite(options.deadline)
  /*
   * THE LAST LOOK AT THE CLOCK before a tap goes on the wire, whichever way
   * it got here: the first attempt, the second after a drop, or a dump asked
   * for again. relayReady returns at once on a joined channel however long
   * the request has waited, so this is the one check every send passes.
   */
  if (tap && pastDeadline(options.deadline, Date.now())) throw tooLate()
  /* And not after a newer press of the same control: it would land over the newer one (shared/relay-rules newestPresses). */
  if (tap && presses.overtaken(path, options.body, options.deadline)) throw tooLate(true)
  /*
   * A VP4'S PRESET OR SCENE NEVER TAKES THE HTTPS ROAD. A send there that
   * answers 'error' may already be on the computer, and below an 'error' is
   * read as refused, so the second try would send it again: a second Program
   * Change, which reloads the preset and loses what the player had not saved.
   * relayReady has already waited for the socket, so this is the last look,
   * asked the way send() will ask. Not on the socket: not sent, and nothing
   * went, so a second try inside the deadline is its first.
   */
  if (tap && sendsOnce(method, path, options.body) && !pushesNow(channel)) {
    throw linkDown('The connection to your computer dropped.')
  }
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
  let doubt = null
  const reply = new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      waiting.delete(id)
      // Nothing came back: whatever we last believed about the Mac being there,
      // this is better evidence.
      seen(false)
      const quiet = new Error('Your computer didn’t answer.')
      /* About the link, but NOT retryable — see linkDown above. */
      quiet.aboutLink = true
      reject(quiet)
    }, options.timeoutMs || timeoutFor(method, path))
    const done = () => {
      clearTimeout(timer)
      if (doubt) clearTimeout(doubt)
    }
    waiting.set(id, {
      resolve: (v) => {
        done()
        resolve(v)
      },
      reject: (e) => {
        done()
        reject(e)
      }
    })
  })

  /*
   * Addressed once there is more than one Mac to address, and never before. A
   * single-host session sends exactly what it always sent, so nothing depends
   * on the host being new until the moment two are listening — and by then
   * confirmTargeting has proved they understand it.
   *
   * The deadline is not in it. Computer app 1.87.4 reads these four fields
   * and the host and nothing else, and has no clock in common with this
   * phone to read a deadline by.
   *
   * AND A PROOF WITH NO ANSWER IS STILL ASKED BY NAME. A computer app too
   * old to know names answers every name, so it gives the proof two
   * answers; none is an answer lost or a computer slower than the window
   * (Justin's Pi 3, its name asked alone answered in 2.2 s against a proof
   * of 2.1). Sent to nobody in particular, every tap after it went to all
   * three computers, the FM3 and the AM4 changing scene together. Asked of
   * the one driven by name, it reaches that one alone, or that one and an
   * app too old to tell, which nothing sent can keep out.
   */
  const ask = { id, method, path, body: options.body ?? null }
  if (hosts.length > 1 && chosen && (targeted || proofAnswers === 0)) ask.host = chosen
  /* A read while the pick is still being proved: asked of it already (holdReads). */
  else if (method === 'GET' && readsTo) ask.host = readsTo
  /* And a tap, where an earlier count proved everybody heard so far (shared relay-rules tapsGoTo). No other write is. */
  else if (method !== 'GET' && tap && tapsTo) ask.host = tapsTo
  /* Who the roll call's reads were asked of, for link.js (remoteReadsAskedOf). */
  if (readsAsked && method === 'GET' && !neverHeld(path) && !readsAsked.includes(ask.host || '')) readsAsked.push(ask.host || '')

  const before = trip.went
  try {
    const msg = { type: 'broadcast', event: 'req', payload: ask }
    trip.went = true
    /* A tap is given the time it has left, should realtime-js ever have to post it the slow way. */
    const said = tap ? await channel.send(msg, { timeout: Math.max(1, options.deadline - Date.now()) }) : await channel.send(msg)
    /* Refused before it left: not on the wire, and the link is why. */
    if (tap && said === 'error') throw new Error('the relay would not take it')
  } catch (err) {
    trip.went = before
    /*
     * A send that throws never reached the wire, and the promise above is still
     * parked in `waiting` holding a timer. Left there it fires twenty seconds
     * later against a request nobody made — and, forgotten but not stopped, it
     * still did: twenty seconds on it called the computer unanswered, which
     * would now dim a working rig for a request that was never asked. So it
     * is settled here, which stops the timer, as well as forgotten.
     */
    waiting.get(id)?.resolve?.(null)
    waiting.delete(id)
    throw linkDown(
      err?.message ? `Couldn’t reach your computer — ${err.message}` : 'Couldn’t reach your computer.'
    )
  }

  /*
   * A TAP WITH NO ANSWER BY ITS DEADLINE IS A REASON TO ASK. Computer app
   * 1.87.4 can go deaf on a channel the relay server closed under it — sleep,
   * a network change — while this end still reads joined; a tap sent into it
   * is lost, and the bar went on saying connected until a keepalive missed,
   * up to fourteen seconds later. One /healthz at the deadline finds out now.
   * It changes nothing about the tap, and a computer that is merely busy
   * answers it at once: /healthz never waits on the serial port.
   */
  if (tap && hostSeen) {
    doubt = setTimeout(() => {
      doubt = null
      if (waiting.has(id) && hostSeen) hostResponds().catch(() => {})
    }, Math.max(0, options.deadline - Date.now()))
  }

  const payload = await reply
  // An answer is proof the Mac is on the channel — better proof than any probe,
  // and free. Every request the app makes keeps this current.
  seen(true)
  const text = await decode(payload)

  let parsed = null
  if (typeof text === 'string' && text) {
    try {
      parsed = JSON.parse(text)
    } catch {
      parsed = text
    }
  } else if (text) {
    parsed = text
  }

  if (payload.status >= 400) {
    const err = new Error(parsed?.message || parsed?.error || `Host returned ${payload.status}`)
    err.status = payload.status
    if (payload.status === 403) err.remoteBlocked = true
    throw err
  }
  return parsed
}

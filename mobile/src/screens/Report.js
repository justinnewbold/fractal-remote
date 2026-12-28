import { useEffect, useRef, useState } from 'react'
import { Alert, BackHandler, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native'

import { color, font, mono, radius, space } from '../lib/theme'
import { glassCard, glassField } from '../lib/glass'
import { MAX_MESSAGE, SENT_WORDS, computerPart, context, logPreview, sendReport, shotsLostWords, videoLostWords } from '../lib/reports'
import { formMessage, headLines } from '../lib/report-rules'
import { logHeader, runsBefore } from '../lib/logHead'
import { pastRuns } from '../lib/logKeep'
import { keptAccount } from '../lib/relay'
import { isPairAccount } from '../lib/pairing'
import { useRig } from '../lib/rig'
import Attach from '../components/Attach'
import EdgeBack from '../components/EdgeBack'
import Note from '../components/Note'
import Press from '../components/Press'
import TickBox from '../components/TickBox'
import { deviceNoun } from '../lib/device-word'

const face = Platform.select(mono)

/* Read off the rig here rather than handed down, the way the log screen does
   it: which unit is attached is a live fact, not something a caller should be
   trusted to have passed the current value of. */
const ofDeviceName = (s) => s.deviceName
const ofPreset = (s) => s.preset

/* Every report from here is one kind: it carries the log when the box says so (shared/report-rules carriesLog). */
const KIND = 'bug'

/** The screen's title, and the name it goes by wherever it is pointed at. */
export const REPORT_TITLE = 'Leave feedback or report a problem'

/**
 * LEAVE FEEDBACK OR REPORT A PROBLEM: one screen for both, from the phone.
 *
 * "What's clean this up? It should basically be Leave feedback or report a
 * problem. Then a box to type out a message, upload a photo or video, and
 * have the log sent with what devices they're using. For their email since
 * they already have an account, they should be able to just click a checkbox
 * that says include email instead of having to type it out. Have that check
 * box checked by default. It would be nice to know what user it's coming
 * from unless they want it anonymous." (Justin, 29 October 2026, holding
 * Report a Bluetooth problem, which was seven buttons that each sent a report
 * in one tap, and a Feedback form with Problem and Idea.)
 *
 * So, from top to bottom: Back and Send; the title; the box; Add a photo or
 * video (components/Attach); and two tick boxes, both ticked to start:
 *
 *   - INCLUDE MY EMAIL, with the address the phone is signed in with
 *     (lib/relay keptAccount, read off the phone, never asking the server).
 *     Ticked, the report goes from the account, with its address to reply
 *     to. Unticked, it goes anonymously: no account and no address, on a
 *     client with no sign-in at all (lib/reports `anonymous`). Signed out
 *     there is no account to include, so the old box for an address is
 *     there instead, and the report is anonymous as it always was.
 *   - INCLUDE THE LOG AND WHAT I'M USING: the log of what the app just did,
 *     and with it the unit, the phone's model and system, and the versions
 *     (lib/reports context). It can be read first (See what is sent, by the
 *     function that sends it) and unticked, as the log always could.
 *
 * Every Report a problem, Report this and Report a Bluetooth problem in the
 * app opens this one screen. One opened from Bluetooth's own places carries
 * the Bluetooth lines in its log's head (`bluetooth`, lib/logHead) and what
 * the app was saying when it was opened (`said`, a fault line), shown above
 * the box and sent under what was written.
 *
 * THE BOX, A PICTURE AND SEND, AND THE REST BEHIND ONE LINE (27 December
 * 2026). "It seems like a lot of work and confusing even for me. Should be
 * simple like send feedback. Type a message and optionally a screen shot."
 * The two tick boxes, See what is sent and the small print are under Change,
 * beside a line that says what goes as it stands. Send works with nothing
 * written while the log is going, so this one screen also does what the log
 * page's Send logs does, the computer's own log with it.
 *
 * Nothing is gathered while somebody types. The log is read when Send is
 * pressed and at no other moment, so a report half-written and abandoned
 * leaves no copy of anything anywhere.
 */
export default function Report({ onBack, bluetooth = false, said = null }) {
  const deviceName = useRig(ofDeviceName)
  const preset = useRig(ofPreset)
  const [message, setMessage] = useState('')
  const [contact, setContact] = useState('')
  const [includeMe, setIncludeMe] = useState(true)
  const [withLog, setWithLog] = useState(true)
  const [preview, setPreview] = useState(null)
  const [more, setMore] = useState(false)
  const [shots, setShots] = useState([])
  const [video, setVideo] = useState(null)
  const [busy, setBusy] = useState(false)
  const [moved, setMoved] = useState(null)
  const [sent, setSent] = useState(null)
  const [error, setError] = useState(null)

  /*
   * WHO IS SIGNED IN ON THE PHONE, read off the phone: undefined until it
   * answers, then { id, email } or null. An account made by the old pairing
   * has a made-up address nobody reads, so it is offered as the account and
   * not as an email.
   */
  const [account, setAccount] = useState(undefined)
  useEffect(() => {
    let alive = true
    keptAccount().then((a) => alive && setAccount(a || null))
    return () => {
      alive = false
    }
  }, [])
  const email = account?.email && !isPairAccount(account.email) ? account.email : ''

  /* The runs before this one, as the log screen has them: a report's log carries them (lib/logHead runsBefore). */
  const [before, setBefore] = useState([])
  useEffect(() => {
    let alive = true
    pastRuns().then((runs) => alive && setBefore(runs))
    return () => {
      alive = false
    }
  }, [])

  /* What the log carries besides its lines: the same head and runs before as the log screen's send. */
  const extra = () => ({ head: headLines(logHeader({ deviceName, preset, bluetooth })), before: runsBefore(before) })

  /* The log by itself is a report: it is what the developer asks for. */
  const somethingToSend = withLog || !!message.trim() || shots.length > 0 || !!video
  const anonymous = !!account && !includeMe

  const send = async () => {
    if (busy || !somethingToSend) return
    setBusy(true)
    setError(null)
    setMoved(null)
    try {
      /* The computer's own log too, when there is a computer: five seconds at most, and words if it does not answer. */
      const computer = withLog ? await computerPart() : ''
      const done = await sendReport({
        kind: KIND,
        /* What they wrote, with a line under it when Bluetooth or a fault opened this (shared/report-rules formMessage). */
        message: formMessage({ typed: message, bluetooth, said }),
        contact: account ? (includeMe ? email : '') : contact,
        anonymous,
        context: context({ deviceName }),
        withLog,
        computer,
        ...extra(),
        shots,
        video,
        onVideoProgress: (part) => setMoved(part)
      })
      // The text goes only once it is actually gone.
      setSent({ lost: [shotsLostWords(done?.shotsLost), videoLostWords(done?.videoLost)].filter(Boolean).join(' ') })
      setMessage('')
      setContact('')
      setPreview(null)
      setShots([])
      setVideo(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      setMoved(null)
    }
  }

  /*
   * BACK, NOT DONE, AND NEVER A LOST REPORT. "Instead of saying done it should
   * say back instead of done because done sounds like it's ready to send", and
   * "we need to make sure that clicking the done button doesn't get rid of
   * whatever they type ... Send should be up at the top right and then there
   * should be a back button that also warns them that whatever they typed has
   * not been sent yet" (Justin, 27 October 2026). So the head is Back on the
   * left and Send on the right; Back with something written, or a picture or
   * video added, and not yet sent asks first. Straight back when there is
   * nothing to lose (nothing typed, or it has gone).
   *
   * AND DONE ONCE IT HAS GONE. "Can we have this say done instead of back?"
   * (Justin, 14 November 2026, a picture of the screen after sending: "Sent
   * to the developer — thank you." under a button that said Back.) Both hold:
   * while it is being written the button is Back, since Done there sounds
   * like Send; once it is sent there is nothing left to send or lose, and the
   * same button says Done. It does what it always did.
   */
  const unsent = !sent && (!!message.trim() || !!contact.trim() || shots.length > 0 || !!video)
  const back = () => {
    if (!unsent || busy) return onBack?.()
    Alert.alert('Not sent yet', 'What you wrote has not been sent. Leave without sending it?', [
      { text: 'Keep writing', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => onBack?.() }
    ])
  }

  /*
   * AND ANDROID'S BACK AND THE SWIPE ASK THE SAME. Only the Back button
   * asked: Android's back went through App.js, and the swipe through App's
   * own EdgeBack, both straight to where the report was opened from, and a
   * report half written was gone with no "Not sent yet" (the 2 November 2026
   * audit). So this screen hears Android's back for itself, ahead of App.js,
   * and wraps itself in the swipe the way Settings does, and both are this
   * back(). The listener is added once and reads back() out of a ref, so it
   * always asks about what is on the screen now.
   */
  const backNow = useRef(back)
  backNow.current = back
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      backNow.current()
      return true
    })
    return () => sub.remove()
  }, [])

  /* A field of frosted glass (lib/glass): its rim, and the card's corner, a rounded box and never a capsule. */
  const box = {
    color: color.silk,
    fontSize: font.body,
    borderWidth: 1,
    ...glassField(),
    padding: space.md
  }

  /* What goes as it stands, in one line: the boxes under Change say each in full. */
  const goes = [withLog ? 'the log' : null, 'your unit', `your ${deviceNoun()}’s model`, account && includeMe ? (email ? 'your email' : 'your account') : null].filter(Boolean)
  const goesLine = `Goes with it: ${goes.slice(0, -1).join(', ')} and ${goes[goes.length - 1]}.${withLog ? '' : ' No log.'}${anonymous ? ' Sent anonymously.' : ''}`

  /* While a video goes, how much of it has: a minute of video on a phone's connection is not a moment. */
  const sending = moved === null ? 'Sending…' : `Sending… ${Math.round(moved * 100)}%`

  return (
    <EdgeBack onBack={back}>
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      /* The message box sits low on the screen and the keyboard covers it on
         iOS. Android resizes the window itself, so asking twice there pushes
         the whole screen up and leaves a gap under it. */
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: space.xxl }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md }}>
          <Press label={sent ? 'Done' : 'Back'} height={40} onPress={back} />
          {sent ? null : (
            <Press label={busy ? sending : 'Send'} tone="signal" height={40} on={!busy && somethingToSend} disabled={busy || !somethingToSend} onPress={send} />
          )}
        </View>

        <Text accessibilityRole="header" style={{ color: color.silk, fontSize: font.title, fontWeight: '700' }}>
          {REPORT_TITLE}
        </Text>

        {sent ? (
          /* Said, and nothing more: "Remove 'send another'" (Justin, 29 October 2026). The button over it, Done by now, is the way on. */
          <Note tone="hint" strong size={font.body}>{`${SENT_WORDS}${sent.lost ? ` ${sent.lost}` : ''}`}</Note>
        ) : (
          <>
            {/* The fault it was opened from, said so they know it goes too. */}
            {said ? <Note>{`This goes with it: ${said}`}</Note> : null}

            <TextInput
              value={message}
              onChangeText={setMessage}
              editable={!busy}
              multiline
              maxLength={MAX_MESSAGE}
              textAlignVertical="top"
              placeholder="What happened, or what would you like it to do? (optional)"
              placeholderTextColor={color.silkFaint}
              accessibilityLabel="Your message"
              style={{ ...box, minHeight: 140, lineHeight: 22 }}
            />

            <Attach shots={shots} onShots={setShots} video={video} onVideo={setVideo} disabled={busy} />

            {account === null ? (
              <TextInput
                value={contact}
                onChangeText={setContact}
                editable={!busy}
                placeholder="Email, if you want an answer (optional)"
                placeholderTextColor={color.silkFaint}
                accessibilityLabel="Your email, if you want an answer"
                autoCapitalize="none"
                autoCorrect={false}
                inputMode="email"
                style={box}
              />
            ) : null}

            <Press label={busy ? sending : 'Send'} tone="signal" on={!busy && somethingToSend} disabled={busy || !somethingToSend} onPress={send} />

            {error ? <Note tone="fault">{error}</Note> : null}

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Text style={{ flex: 1, color: color.silkDim, fontSize: font.small, lineHeight: font.small * 1.4 }}>{goesLine}</Text>
              <Press label={more ? 'Hide' : 'Change'} height={44} accessibilityLabel={more ? 'Hide what goes with it' : 'Change what goes with it'} onPress={() => setMore(!more)} />
            </View>

            {more ? (
            <>
            <View style={{ gap: space.xs, padding: space.md, borderWidth: 1, ...glassCard({ bordered: true }) }}>
              {account ? (
                <TickBox
                  on={includeMe}
                  label={email ? 'Include my email' : 'Include my account'}
                  sub={
                    includeMe
                      ? email
                        ? `${email}, so the answer comes back to you.`
                        : 'So the developer knows whose report it is.'
                      : 'Sent anonymously: no name, no email, no account.'
                  }
                  disabled={busy}
                  onPress={() => setIncludeMe(!includeMe)}
                />
              ) : null}

              <TickBox
                on={withLog}
                label="Include the log and what I’m using"
                sub={
                  withLog
                    ? `The log of what the app just did, your unit, and your ${deviceNoun()}’s model and system.`
                    : 'Only what you wrote, and any picture or video, goes.'
                }
                disabled={busy}
                onPress={() => {
                  setWithLog(!withLog)
                  /* A preview belongs to a report that sends the log: left up with it unticked, it would show a log that is not going. */
                  setPreview(null)
                }}
              />
              <Press
                label={preview === null ? 'See what is sent' : 'Hide it'}
                height={44}
                disabled={busy || !withLog}
                onPress={() => setPreview(preview === null ? logPreview(KIND, extra()) : null)}
              />
              {preview !== null ? (
                /* Its own scroller, capped: the log is long by design and a
                   screen that grew by two hundred lines would put the rest
                   off the bottom of the phone. */
                <ScrollView nestedScrollEnabled style={{ maxHeight: 220, backgroundColor: color.glassWell, borderRadius: radius.sm }} contentContainerStyle={{ padding: space.sm }}>
                  <Text selectable style={{ color: color.silkDim, fontSize: font.micro, fontFamily: face, lineHeight: 16 }}>
                    {preview || '(nothing has been logged yet this session)'}
                  </Text>
                </ScrollView>
              ) : null}
            </View>

            <Text style={{ color: color.silkFaint, fontSize: font.micro, lineHeight: 18 }}>
              Your version, your {deviceNoun()}&rsquo;s model and OS, and which unit you&rsquo;re on are sent too, so it
              can be looked into.
              {withLog ? ' The log goes as well — you can read it above first.' : ''}
              {shots.length ? ' The pictures you added go too.' : ''}
              {video ? ' The video goes too, and is deleted after 7 days.' : ''} Nothing you&rsquo;ve built goes with it.
              {anonymous
                ? ' Sent anonymously, it is linked to nobody.'
                : account
                  ? ' It is linked to your account, so deleting the account deletes it too.'
                  : ''}
            </Text>
            </>
            ) : null}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
    </EdgeBack>
  )
}

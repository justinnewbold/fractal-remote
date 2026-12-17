import { useEffect, useRef, useState } from 'react'
import { holdInert } from '../lib/inert'
import { TRIAL_BUTTON } from '../../shared/trial-words.mjs'

import { C3, CHAIN, CLOSE, P1, P2, P3, P4, P9, WALK_STEPS } from '../../shared/onboarding.mjs'
import { walkthroughTips } from '../../shared/vp4-safety.mjs'
import { WELCOME_NOTICE } from '../../shared/affiliation.mjs'
import { UNITS } from '../lib/demoUnits'
import { setDemo, setDemoUnit } from '../lib/forgefx'
import { markOnboarded } from './Onboarding'
/* His own pictures, the phone's files — one copy of the artwork for both ends. */
/*
 * THE UNIT, AS A PLAIN BOX THE APP DREW ITSELF, in all three places it is
 * shown: the first screen, the demo card and the three pieces. They were an
 * FM3 photograph ("I included the photo of the fractal device separately"),
 * an FM3 with Fractal's logo on its screen and a rack front with the FRACTAL
 * AUDIO logo, and Fractal Audio's letter of 18 October 2026 asks for no
 * logos, no official product photographs and no other proprietary artwork.
 * The phone's walkthrough draws the same file (mobile/src/screens/Onboarding.js
 * says what it is). The old files are gone from the website with the build
 * that stopped importing them.
 */
import unitShot from '../../mobile/assets/unit-plain.png'
/* And the five tile pictures cut from his mockup, the phone's same files. */
import featurePresets from '../../mobile/assets/welcome/presets.png'
import featureScenes from '../../mobile/assets/welcome/scenes.png'
import featureBlocks from '../../mobile/assets/welcome/blocks.png'
import featureTuner from '../../mobile/assets/welcome/tuner.png'
import featureTempo from '../../mobile/assets/welcome/tempo.png'
import pieceComputer from '../../mobile/assets/piece-computer.png'
import piecePhone from '../../mobile/assets/piece-phone.png'
import playIcon from '../../mobile/assets/icons/play.png'
import slidersIcon from '../../mobile/assets/icons/sliders.png'
import saveIcon from '../../mobile/assets/icons/save.png'
import { Cta, FootRow, Steps, TipCard } from './Walk'
import BluetoothInApps from './BluetoothInApps'
import { AGREE_IN_BROWSER, BROWSER_HOW_BLUETOOTH, STORES } from '../../shared/stores.mjs'

const PIECES = { unit: unitShot, computer: pieceComputer, phone: piecePhone }

/* The stores that are open, the visitor's own phone's first (an Android browser says so in its user agent). */
const appStores = () => {
  const open = STORES.filter((s) => s.live)
  const android = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent || '')
  return android ? [...open].sort((a) => (a.key === 'android' ? -1 : 1)) : open
}

/*
 * FOR SOMEBODY WHO HAS IT ALREADY, the last card stops selling. The
 * walkthrough is opened again from Settings by people who have paid, and its
 * Unlock went straight to the unlock page and an enabled Buy. This end's
 * words alone, so not in shared/onboarding.mjs, which the phone's copy is
 * made from.
 */
const OWNED = {
  body: 'Already unlocked on this account. Nothing more to pay.',
  computerGo: 'Set up phone remote',
  phoneGo: 'Connect'
}

/**
 * THE PHONE APP'S WALKTHROUGH, for the browser on a phone.
 *
 * "We need to make sure we're on the same page as far as what the app does
 * and what the web app does… Go through all of the screens… make sure… that
 * the whole on boarding flow is set up properly. Everything's chaos."
 *
 * The browser has one walkthrough, and it is the computer's: "YOU ARE HERE ·
 * This computer", then "Plug your unit into this computer." Opened on a
 * phone, which is where fractal.newbold.cloud mostly is opened, that is the
 * wrong app's first screen. The phone app has its own — welcome, the three
 * pieces, the choice between the demo and the unlock — and this is that one,
 * step for step, from the same words (shared/onboarding.mjs, the file the
 * phone's copy is generated from) and the same pictures.
 *
 * WHAT DIFFERS, and only because a browser is not a phone app:
 *  - No "Restore purchase". Restoring asks Apple or Google, and there is
 *    neither here: a purchase follows the account, so signing in is the
 *    restore. The footnote keeps its other link, "Sign in".
 *  - Unlock opens the browser's unlock, which asks for the account first —
 *    a card taken here has to belong to one.
 *  - The demo starts with a reload, because which end this is was decided
 *    when the page loaded; the phone flips a switch.
 */
/*
 * AND FOR THE COMPUTER APP TOO, with `computer`.
 *
 * "It's not showing any unlock options, basically in the beginning… I didn't
 * see any demo options whatsoever… there needs to be a clear way to unlock it
 * from the beginning or try a demo or just use the Mac app without the phone…
 * make sure that the desktop apps have been updated with all of the new
 * features and icons and screens that we created for the phones, but it needs
 * to be desktop related."
 *
 * The same welcome and the same three pieces. At the choice the computer has
 * three cards (C3): use it here — which hands over to the computer's own
 * plug-in steps, `onHere` — the demo, and the phone remote's unlock.
 */
export default function PhoneWalkthrough({ open, replay = false, computer = false, paid = false, trial = false, onClose, onAccount, onUnlock, onHere }) {
  const [at, setAt] = useState('welcome')
  const [unit, setUnit] = useState(UNITS[0].key)
  /* The box under Connect my real rig. Unlock stays grey until it is ticked. */
  const [agreed, setAgreed] = useState(false)
  /* How it works opens on Bluetooth in a browser (BROWSER_HOW_BLUETOOTH); the computer's own window has only its own way. */
  const [howWay, setHowWay] = useState('bluetooth')
  const howBluetooth = !computer && howWay === 'bluetooth'

  /* Back to the start when it is asked for again from Settings, on Bluetooth, as the phone's opens every time. */
  useEffect(() => {
    if (open) {
      setAt('welcome')
      setHowWay('bluetooth')
    }
  }, [open])

  /*
   * NOTHING BEHIND IT FOR THE KEYBOARD while it is up: Tab went on from Got
   * it to the top bar under it. Everything beside it inside #root is held
   * inert (lib/inert, which stacks with the startup card's hold and a
   * sheet's); the sign-in and unlock sheets it opens are drawn outside #root,
   * so they stay usable over it.
   */
  const own = useRef(null)
  useEffect(() => {
    if (!open || !own.current || typeof document === 'undefined') return undefined
    const root = document.getElementById('root')
    const gives = []
    for (let at = own.current; at.parentElement && at !== root && at !== document.body; at = at.parentElement) {
      for (const other of at.parentElement.children) if (other !== at) gives.push(holdInert(other))
    }
    return () => gives.forEach((give) => give())
  }, [open])

  if (!open) return null

  const unitName = UNITS.find((u) => u.key === unit)?.name || UNITS[0].name
  const leave = (then) => {
    markOnboarded()
    onClose?.()
    then?.()
  }
  const intoDemo = () =>
    leave(() => {
      setDemoUnit(unit)
      setDemo(true)
      window.location.reload()
    })

  return (
    <div ref={own} className={`onb pw${at === 'welcome' ? ' pw-at-welcome' : ''}`} role="dialog" aria-modal="true" aria-label={P1.head}>
      <div className="pw-sheet">
        {replay ? (
          <button type="button" className="chip pw-close" onClick={() => leave()}>
            {CLOSE}
          </button>
        ) : null}

        {/*
          THE FIRST SCREEN, FROM HIS MOCKUP. "Redo the initial landing page…
          use the mockup - keep it the same except remove the text 'official
          remote app'." The unit in a card (the plain box, a picture and not
          a thing to read, so it has no words for a screen reader), the
          heading, the line under it, the five things the app does as tiles,
          the two ways in, and Fractal Audio's sentence at the foot.
        */}
        {at === 'welcome' ? (
          <div className="pw-welcome">
            <div className="pw-welcome-shot">
              <img src={unitShot} alt="" />
            </div>
            <h1 className="pw-welcome-head">{P1.head}</h1>
            <p className="pw-welcome-sub">{computer ? C3.welcomeSub : P1.sub}</p>
            <ul className="pw-features">
              {P1.features.map((label) => (
                <li key={label}>
                  <span className="pw-feature-tile" aria-hidden="true">
                    {/* White on clear, so a mask takes the theme's colour. */}
                    <span
                      className="pw-feature-picture"
                      style={{ WebkitMaskImage: `url(${FEATURE_PICTURES[label]})`, maskImage: `url(${FEATURE_PICTURES[label]})` }}
                    />
                  </span>
                  <span className="pw-feature-label">{label}</span>
                </li>
              ))}
            </ul>
            <button type="button" className="primary pw-go pw-welcome-go" onClick={() => setAt('how')}>
              <span>{P1.go}</span>
              <span className="pw-welcome-arrow" aria-hidden="true">→</span>
            </button>
            <button type="button" className="chip pw-go" onClick={() => leave(onAccount)}>
              {P1.haveCode}
            </button>
            <p className="pw-welcome-notice">{WELCOME_NOTICE}</p>
          </div>
        ) : null}

        {at === 'how' ? (
          <>
            <Steps at={0} of={WALK_STEPS} />
            <h1 className="pw-head">{P2.head}</h1>
            {/* The two ways, the phone's choice row: Bluetooth first and
                picked (shared/stores.mjs, 8 November 2026). In a browser
                only: the computer's own window is the computer. */}
            {computer ? null : (
              <div className="pw-ways" role="group" aria-label="How you connect">
                {BROWSER_HOW_BLUETOOTH.ways.map((w) => (
                  <button key={w.key} type="button" className={`pw-way${howWay === w.key ? ' on' : ''}`} aria-pressed={howWay === w.key} onClick={() => setHowWay(w.key)}>
                    {w.label}
                  </button>
                ))}
              </div>
            )}
            {howBluetooth ? (
              <>
                {/*
                  Where Bluetooth is, said plainly, and the app one tap away:
                  the visitor's own phone first. Straight under the choice,
                  over the boxes: under them, the held Got it covered both
                  store links on an iPhone SE in Safari (375 by 548).
                */}
                <p className="pw-note pw-get-app">{BROWSER_HOW_BLUETOOTH.getApp}</p>
                <div className="pw-stores">
                  {appStores().map((s) => (
                    <a key={s.key} className="chip pw-store" href={s.url} target="_blank" rel="noreferrer">
                      <span className="pw-store-name">{s.name}</span>
                      <span className="pw-store-where">{s.store}</span>
                    </a>
                  ))}
                </div>
              </>
            ) : null}
            <div className="pw-chain">
              {(howBluetooth
                ? [
                    { key: 'unit', phoneTitle: CHAIN[0].phoneTitle, phoneBody: CHAIN[0].phoneBody, phoneWire: BROWSER_HOW_BLUETOOTH.wire },
                    { key: 'phone', phoneTitle: BROWSER_HOW_BLUETOOTH.appTitle, phoneBody: BROWSER_HOW_BLUETOOTH.appBody }
                  ]
                : CHAIN
              ).map((box, i) => (
                <div key={box.key}>
                  <div className="pw-box">
                    <span className="pw-n">{i + 1}</span>
                    <span className="pw-box-words">
                      <span className="pw-box-title">{box.phoneTitle}</span>
                      <span className="pw-box-body">{box.phoneBody}</span>
                    </span>
                    <img className="pw-art" src={PIECES[box.key] || PIECES.unit} alt="" />
                  </div>
                  {box.phoneWire ? (
                    <div className="pw-wire">
                      <span className="pw-wire-line" aria-hidden="true" />
                      <span className="pw-wire-label">{box.phoneWire}</span>
                      <span className="pw-wire-line" aria-hidden="true" />
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
            {howBluetooth ? (
              <>
                <p className="pw-note">{BROWSER_HOW_BLUETOOTH.foot}</p>
                <p className="pw-note">
                  <button type="button" className="pw-note-link" onClick={() => setAt('pick')}>
                    {P2.footGo}
                  </button>
                </p>
              </>
            ) : (
              <p className="pw-note">
                {P2.foot}{' '}
                <button type="button" className="pw-note-link" onClick={() => setAt('pick')}>
                  {P2.footGo}
                </button>
              </p>
            )}
            {/* Held at the bottom of the screen while the boxes scroll under
                it, so a phone too short for the whole page still shows the
                way on. */}
            <Cta stick label={P2.go} onClick={() => setAt('mode')} />
          </>
        ) : null}

        {at === 'mode' ? (
          <>
            <Steps at={1} of={WALK_STEPS} />
            <h1 className="pw-head">{P3.head}</h1>
            <p className="pw-sub">{computer ? C3.sub : P3.sub}</p>

            {/* The computer's first card: it works on its own, free. */}
            {computer ? (
              <div className="pw-choice lit">
                <div className="pw-choice-top">
                  <div className="pw-choice-words">
                    <p className="pw-choice-eyebrow">{C3.here.eyebrow}</p>
                    <p className="pw-choice-title">{C3.here.title}</p>
                    <p className="pw-choice-body">{C3.here.body}</p>
                  </div>
                  <img className="pw-unit-shot" src={pieceComputer} alt="" />
                </div>
                <Cta label={C3.here.go} onClick={() => onHere?.()} />
              </div>
            ) : null}

            {/* Two cards, and only one lit, as on the phone: the demo costs
                nothing and works this second; the real rig wants a computer
                and a purchase. */}
            <div className={computer ? 'pw-choice' : 'pw-choice lit'}>
              <div className="pw-choice-top">
                <div className="pw-choice-words">
                  <p className="pw-choice-eyebrow">{P3.demo.eyebrow}</p>
                  <p className="pw-choice-title">{P3.demo.title}</p>
                  <p className="pw-choice-body">{computer ? C3.demoBody : P3.demo.body}</p>
                </div>
                <img className="pw-unit-shot" src={unitShot} alt="" />
              </div>
              {computer ? (
                <button type="button" className="chip pw-go" onClick={() => setAt('pick')}>
                  {P3.demo.go}
                </button>
              ) : (
                <Cta label={P3.demo.go} onClick={() => setAt('pick')} />
              )}
            </div>

            <div className="pw-choice">
              <div className="pw-choice-top">
                <div className="pw-choice-words">
                  <p className="pw-choice-eyebrow">{computer ? C3.phone.eyebrow : P3.real.eyebrow}</p>
                  <p className="pw-choice-title">{computer ? C3.phone.title : P3.real.title}</p>
                  <p className="pw-choice-body">{paid ? OWNED.body : computer ? C3.phone.body : P3.real.body}</p>
                </div>
                {paid ? null : <span className="pw-lock" aria-hidden="true" />}
              </div>
              {/* Paid: on to setting it up — the sign-in that turns the phone
                  remote on, or connecting — with no box to tick and no sale. */}
              {paid ? (
                <button type="button" className="chip pw-go" onClick={() => leave(onAccount)}>
                  {computer ? OWNED.computerGo : OWNED.phoneGo}
                </button>
              ) : (
                <>
                  {/* The free trial first, as on the phone (8 November 2026): it opens the unlock page, where the trial starts with its terms under it; no box to tick, since nothing is paid. */}
                  {trial ? (
                    <button type="button" className="primary pw-go" onClick={() => leave(onUnlock)}>
                      {TRIAL_BUTTON}
                    </button>
                  ) : null}
                  <label className="pw-agree">
                    <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
                    {/* Both ways, in a browser (AGREE_IN_BROWSER, shared/stores.mjs); his sentence in the computer app's window. */}
                    <span>{computer ? P3.real.agree : AGREE_IN_BROWSER}</span>
                  </label>
                  <button type="button" className="chip pw-go" disabled={!agreed} onClick={() => agreed && leave(onUnlock)}>
                    {computer ? C3.phone.go : P3.real.go}
                  </button>
                </>
              )}
            </div>

            <div className="pw-foot">
              <div className="pw-foot-q">
                <span className="pw-rule" />
                <span>{P3.already}</span>
                <span className="pw-rule" />
              </div>
              <button type="button" className="signin-link pw-link" onClick={() => leave(onAccount)}>
                {P3.signIn}
              </button>
            </div>
          </>
        ) : null}

        {at === 'pick' ? (
          <>
            <Steps at={2} of={WALK_STEPS} />
            <p className="pw-eyebrow">{P4.eyebrow}</p>
            <h1 className="pw-head">{P4.head}</h1>
            <p className="pw-sub">{P4.sub}</p>
            <div className="walk-units">
              {UNITS.map((u) => (
                <button
                  type="button"
                  key={u.key}
                  className={`walk-unit${u.key === unit ? ' on' : ''}`}
                  aria-pressed={u.key === unit}
                  onClick={() => setUnit(u.key)}
                >
                  {u.name}
                </button>
              ))}
            </div>
            <Cta label={P4.go(unitName)} onClick={() => setAt('connected')} />
            <button type="button" className="chip pw-go" onClick={() => setAt('mode')}>
              {P4.back}
            </button>
          </>
        ) : null}

        {at === 'connected' ? (
          <>
            {/* His "Here's the app" mockup, which every page now copies.
                The unit's name came off the top for the one sentence that
                matters. In the computer's own window that is P9.demo.sub,
                the computer with the unit on USB. In a phone's browser it is
                the browser's own truth (11 December 2026: a computer is
                never said to be required): a web browser connects through a
                computer, and Bluetooth with no computer is in the free apps
                (BluetoothInApps, shared/stores.mjs BLUETOOTH_IN_APPS). The
                foot row says where the walkthrough lives afterwards; the
                browser reloads into the demo, so it has nowhere to go. */}
            <Steps at={3} of={WALK_STEPS} />
            <h1 className="pw-head">{P9.demo.head}</h1>
            {computer ? <p className="pw-sub">{P9.demo.sub}</p> : <BluetoothInApps className="pw-sub" />}
            {/* Every unit, a VP4 too since 3.0.23, is shown all three: see walkthroughTips. */}
            {walkthroughTips(P9.tips, unit).map((tip) => (
              <TipCard key={tip.key} icon={TIP_ICONS[tip.key]} label={tip.label} body={tip.body} onClick={intoDemo} />
            ))}
            <Cta stick label={P9.go} onClick={intoDemo} />
            <FootRow text={P9.foot} />
          </>
        ) : null}
      </div>
    </div>
  )
}

/* The three cards' pictures, by tip. */
const TIP_ICONS = { play: playIcon, edit: slidersIcon, save: saveIcon }

const FEATURE_PICTURES = {
  PRESETS: featurePresets,
  SCENES: featureScenes,
  BLOCKS: featureBlocks,
  TUNER: featureTuner,
  'TAP TEMPO': featureTempo
}

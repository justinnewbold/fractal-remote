import { useState, useSyncExternalStore } from 'react'
import { Linking, Text, View } from 'react-native'

import { color, font, space } from '../lib/theme'
import { deviceNoun } from '../lib/device-word'
import { linkState, subscribeLink } from '../lib/link'
import {
  CONNECT_ASK,
  PI_BOARDS,
  PI_BOARDS_NAME,
  PI_COMPUTER_FIXES,
  PI_COMPUTER_FIXES_SUB,
  PI_GUIDE,
  PI_MORE,
  PI_TROUBLE_TITLE,
  boardFor,
  connectWays,
  piBuy,
  piBuyUrl,
  piGuideUrl,
  piLead,
  piSteps,
  piTrademark,
  piTrouble,
  piTroubleUrl
} from '../lib/setupWays'
import { TipCard } from './Walk'
import Press from './Press'
import Tabs from './Tabs'
import { Step } from '../screens/Connect'
import bluetoothIcon from '../../assets/icons/bluetooth.png'
import usbIcon from '../../assets/icons/usb.png'
import laptopIcon from '../../assets/icons/laptop.png'
import boardIcon from '../../assets/icons/board.png'

/*
 * Settings → My rig → Connect your unit, and the Raspberry Pi or Orange Pi
 * page it opens (the words, and why, are lib/setupWays). Settings draws each
 * page's head; these draw what is under it.
 */

/* Plain drawings, never a maker's logo: the Bluetooth symbol (allowed, CLAUDE.md), a USB plug, a laptop, a bare board. */
const ICONS = { adapter: bluetoothIcon, cable: usbIcon, computer: laptopIcon, pi: boardIcon }

/* Built when drawn, never at load, so it follows the look chosen in Settings. */
const lead = () => ({ color: color.silkDim, fontSize: font.body, lineHeight: 21 })

/**
 * The four ways, Bluetooth first. `open` is what each card does, by its key;
 * a way with nothing to open is not drawn (the adapter and the cable where
 * this copy does not offer Bluetooth).
 */
export function ConnectWays({ open = {} }) {
  const ways = connectWays(deviceNoun()).filter((w) => typeof open[w.key] === 'function')
  return (
    <View style={{ gap: space.md }}>
      <Text style={{ color: color.silk, fontSize: font.lead, fontWeight: '600' }}>{CONNECT_ASK}</Text>
      {ways.map((w) => (
        <TipCard key={w.key} icon={ICONS[w.key]} tile={52} label={w.title} body={w.sub} onPress={open[w.key]} />
      ))}
    </View>
  )
}

/**
 * Which board's page is showing: the tab tapped, and until one is, the board
 * the computer driven now says it is (boardFor).
 */
function useBoard() {
  const { hostOs } = useSyncExternalStore(subscribeLink, linkState, linkState)
  const [tapped, setTapped] = useState(null)
  return [tapped || boardFor(hostOs), setTapped]
}

const BoardTabs = ({ board, onPick }) => <Tabs items={PI_BOARDS} picked={board} onPick={onPick} name={PI_BOARDS_NAME} />

/** A Raspberry Pi or an Orange Pi, a tab each: its steps, its guide, and the things that go wrong most. */
export function PiSetup() {
  const noun = deviceNoun()
  const [board, setBoard] = useBoard()
  return (
    <View style={{ gap: space.xl }}>
      <BoardTabs board={board} onPick={setBoard} />
      <Text style={lead()}>{piLead(noun)}</Text>
      {piSteps(noun, board).map((step, i) => (
        <Step key={step.title} n={i + 1} title={step.title}>
          <Text style={lead()}>{step.body}</Text>
          {i === 0 ? <Press label={piBuy(board)} onPress={() => Linking.openURL(piBuyUrl(board))} /> : null}
        </Step>
      ))}
      <Press label={PI_GUIDE} tone="signal" onPress={() => Linking.openURL(piGuideUrl(board))} />
      <View style={{ gap: space.md }}>
        <Text accessibilityRole="header" style={{ color: color.silk, fontSize: font.lead, fontWeight: '700' }}>
          {PI_TROUBLE_TITLE}
        </Text>
        <PiFixes board={board} />
      </View>
      <Trademark board={board} />
    </View>
  )
}

/** The things that go wrong most on that board, a problem and its fix each. */
function PiFixes({ board }) {
  return (
    <View style={{ gap: space.md }}>
      {piTrouble(deviceNoun(), board).map((t) => (
        <View key={t.problem} style={{ gap: 2 }}>
          <Text style={{ color: color.silk, fontSize: font.body, fontWeight: '600' }}>{t.problem}</Text>
          <Text style={lead()}>{t.fix}</Text>
        </View>
      ))}
    </View>
  )
}

const Trademark = ({ board }) => <Text style={{ color: color.silkFaint, fontSize: font.micro, lineHeight: 18 }}>{piTrademark(board)}</Text>

/**
 * Troubleshooting → Raspberry Pi or Orange Pi: each board's own few, its
 * guide's whole list one tap away, and the computer's fixes, which either
 * needs as well (`onComputerFixes`, Fixes; not drawn when there is none).
 */
export function PiTrouble({ onComputerFixes = null }) {
  const [board, setBoard] = useBoard()
  return (
    <View style={{ gap: space.xl }}>
      <BoardTabs board={board} onPick={setBoard} />
      <PiFixes board={board} />
      <View style={{ gap: space.sm }}>
        <Press label={PI_MORE} onPress={() => Linking.openURL(piTroubleUrl(board))} />
        {onComputerFixes ? <Press label={PI_COMPUTER_FIXES} sub={PI_COMPUTER_FIXES_SUB} onPress={onComputerFixes} /> : null}
      </View>
      <Trademark board={board} />
    </View>
  )
}

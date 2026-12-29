import { useState } from 'react'
import { Image, Pressable, Text, View } from 'react-native'

import { NOT_USING_ONE, SWITCHING, notUsingOneHow } from '../lib/relay-rules'
import { color, font, space } from '../lib/theme'
import { cardCorner, classic } from '../lib/glass'
import { tick } from '../lib/feedback'
import { fire, said } from '../lib/tapped'
import CycleName from './CycleName'
import bluetoothIcon from '../../assets/icons/bluetooth.png'

/* The dot before the unit's name, and how far the lines under it sit in, so they line up with the name. */
const DOT = 8
const INDENT = DOT + space.sm
/* "Preset" and "Scene" in one column, so the two values start level. */
const LABEL_WIDTH = 52

/** A theme colour ('#rrggbb') at so much of itself: the green of the card in use, in either palette. */
export function tint(hex, alpha) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || ''))
  if (!m) return hex
  return `rgba(${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}, ${alpha})`
}

/**
 * ONE COMPUTER UNDER WHICH UNIT, AS A CARD, and the whole card one button
 * (Justin's mockup, 6 November 2026): a dot, the unit's name with the
 * computer it is on beside it, a tag on the right (CONNECTED for the one in
 * use, ONLINE for the others that answered), and under a unit the preset and
 * the scene it is on, when they are known. The words are shared relay-rules
 * unitCards, from unitChoices' own, so Settings, this sheet and the website
 * name a unit the same way.
 *
 * The one in use has no outline of its own: a card a little greener than
 * the rest, a faint green ring, and a soft green glow. The glow is a
 * box-shadow, which Android 9 and older skip without a word (lib/glass), and
 * Classic draws neither the glow nor the green wash (no shadow and no sheen
 * there): the ring, the dot and the tag say it. `busy` is the
 * card tapped while it is switched to: Switching… in place of its tag.
 *
 * `hue` is the colour that means good on it: the green of a computer that
 * answers, or Bluetooth's blue on a unit reached over Bluetooth, as the top
 * bar's own word is ("Make it so the Bluetooth things that say ready and
 * online are blue instead of green", Justin, 29 December 2026).
 */
export default function UnitCard({ card, busy = false, disabled = false, onPress, version = null, hue = color.ok }) {
  /* The computer app's version, beside the computer's name, handed in by whoever draws the card. */
  const where = [card.where, version].filter(Boolean).join(' · ')
  const spoken = version ? `${card.said}, computer app version ${String(version).replace(/^v/, '')}` : card.said
  const lit = card.on
  const glow = lit && !classic()
  const dot = lit ? hue : card.plugged ? tint(hue, 0.55) : color.silkFaint
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={busy ? `${spoken}, ${SWITCHING}` : spoken}
      accessibilityState={{ selected: lit, disabled, busy }}
      disabled={disabled}
      onPress={() => {
        tick()
        fire(`press ${said(card.label, card.where)}`, onPress)
      }}
      style={({ pressed }) => ({
        borderRadius: cardCorner(),
        borderWidth: 1,
        borderColor: lit ? tint(hue, 0.25) : color.rule,
        backgroundColor: color.panel,
        experimental_backgroundImage: glow ? `linear-gradient(180deg, ${tint(hue, 0.09)} 0%, ${tint(hue, 0.03)} 100%)` : undefined,
        boxShadow: glow ? `0 0 12px ${tint(hue, 0.35)}` : undefined,
        paddingHorizontal: space.md,
        paddingVertical: space.md,
        gap: space.xs,
        opacity: disabled && !busy ? 0.45 : pressed ? 0.7 : 1
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <View style={{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: dot }} />
        <Text numberOfLines={2} style={{ flex: 1 }}>
          <CycleName label={card.label} style={{ color: color.silk, fontSize: 19, fontWeight: '700' }} />
          {where ? <Text style={{ color: color.silkDim, fontSize: font.body, fontWeight: '400' }}>{`  ${where}`}</Text> : null}
        </Text>
        {busy ? <Text style={{ color: color.silkDim, fontSize: font.micro, fontWeight: '600' }}>{SWITCHING}</Text> : card.tag ? <Tag word={card.tag} lit={lit} hue={hue} /> : null}
      </View>
      {card.note ? <Text style={{ color: color.silkDim, fontSize: font.small, paddingLeft: INDENT }}>{card.note}</Text> : null}
      {card.lines.map((line) => (
        <View key={line.label} style={{ flexDirection: 'row', paddingLeft: INDENT }}>
          <Text style={{ width: LABEL_WIDTH, color: color.silkDim, fontSize: font.small }}>{line.label}</Text>
          <Text numberOfLines={1} style={{ flex: 1, color: color.silk, fontSize: font.small, fontWeight: '600' }}>
            {line.value}
          </Text>
        </View>
      ))}
    </Pressable>
  )
}

/** CONNECTED, ink on the colour; ONLINE and READY, words in it in a thin ring of it. */
function Tag({ word, lit, hue }) {
  return (
    <View
      style={{
        paddingHorizontal: space.sm,
        paddingVertical: 2,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: lit ? hue : tint(hue, 0.4),
        backgroundColor: lit ? hue : 'transparent'
      }}
    >
      <Text style={{ color: lit ? color.onSignal : hue, fontSize: font.micro, fontWeight: '700', letterSpacing: 0.8 }}>{word}</Text>
    </View>
  )
}

/**
 * The other way, under the cards: Bluetooth, for whoever is offered its
 * page. A dashed edge, since it is not a computer on this list, and the
 * Bluetooth symbol (icons/bluetooth.png) in Bluetooth's blue (TopBar
 * BluetoothMark says why it is allowed).
 */
export function BluetoothCard({ label, sub, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[label, sub].filter(Boolean).join(', ')}
      onPress={() => {
        tick()
        fire(`press ${said(label)}`, onPress)
      }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        borderRadius: cardCorner(),
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: color.rule,
        paddingHorizontal: space.md,
        paddingVertical: space.md,
        opacity: pressed ? 0.7 : 1
      })}
    >
      <Image source={bluetoothIcon} accessible={false} resizeMode="contain" style={{ width: 18, height: 18, tintColor: color.ble }} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: color.silk, fontSize: font.body, fontWeight: '600' }}>{label}</Text>
        {sub ? <Text style={{ color: color.silkDim, fontSize: font.small }}>{sub}</Text> : null}
      </View>
    </Pressable>
  )
}

/**
 * How a computer you don't use comes off the list (relay-rules notUsingOne),
 * as a small link: the question, and the rest only when it is tapped. The
 * caller shows it only with two or more computers listed.
 */
export function NotUsingOne() {
  const [shown, setShown] = useState(false)
  return (
    <View style={{ gap: space.xs, paddingHorizontal: space.sm }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: shown }}
        hitSlop={12}
        onPress={() => fire(`press ${NOT_USING_ONE}`, () => setShown((was) => !was))}
      >
        <Text style={{ color: color.live, fontSize: font.small, fontWeight: '600' }}>{NOT_USING_ONE}</Text>
      </Pressable>
      {shown ? <Text style={{ color: color.silkDim, fontSize: font.small }}>{notUsingOneHow('app')}</Text> : null}
    </View>
  )
}

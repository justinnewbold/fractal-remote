/**
 * THE SAVED CARD, drawn (lib/savedToast): a tick and the save's own words in the middle of the
 * screen, over everything and pressing nothing, fading in and out on its own.
 */
import { useEffect, useRef, useState } from 'react'
import { Animated, Text, View } from 'react-native'

import { color, font, radius, space } from '../lib/theme'
import { SAVED_CARD_MS, clearSaved, onSaved, savedNow } from '../lib/savedToast'

export default function SavedToast() {
  const [card, setCard] = useState(savedNow())
  const fade = useRef(new Animated.Value(0)).current
  useEffect(() => onSaved(setCard), [])
  useEffect(() => {
    if (!card) return undefined
    fade.setValue(0)
    Animated.timing(fade, { toValue: 1, duration: 160, useNativeDriver: true }).start()
    const at = card.at
    const out = setTimeout(() => Animated.timing(fade, { toValue: 0, duration: 260, useNativeDriver: true }).start(() => clearSaved(at)), SAVED_CARD_MS)
    return () => clearTimeout(out)
  }, [card, fade])
  if (!card) return null
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <Animated.View
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={{
          opacity: fade,
          transform: [{ scale: fade.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
          minWidth: 220,
          maxWidth: 320,
          paddingVertical: space.xl,
          paddingHorizontal: space.xl,
          borderRadius: radius.lg,
          backgroundColor: color.panel,
          borderWidth: 2,
          borderColor: color.ok,
          alignItems: 'center',
          gap: space.sm,
          boxShadow: '0 10px 30px rgba(0,0,0,0.45)'
        }}
      >
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: color.ok, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: color.onSignal, fontSize: 30, fontWeight: '900' }}>✓</Text>
        </View>
        <Text style={{ color: color.silk, fontSize: font.lead, fontWeight: '800' }}>Saved</Text>
        <Text style={{ color: color.silkDim, fontSize: font.body, textAlign: 'center' }}>{card.text}</Text>
      </Animated.View>
    </View>
  )
}

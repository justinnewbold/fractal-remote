import { Linking, Text, View } from 'react-native'
import { color } from '../lib/theme'
import { AMAZON_DISCLOSURE, PARTS } from '../lib/bluetooth-gear'

/*
 * EVERY PART'S LINK, FOR SOMEBODY WHO HAS NOT PAID (7 December 2026).
 * Amazon's Associates review: "all Amazon links must be accessible without
 * paying for access". The View on Amazon buttons were only on the Bluetooth
 * page's How to connect, which is behind the full version or a trial. So the
 * purchase page's own parts list, one tap under its Bluetooth line, has the
 * same links (shared/bluetooth-gear PARTS, tag and all), and Amazon's
 * sentence once, at the foot. Links out to hardware only: nothing is sold
 * here. Sizes come from the page (lib/useRoom), as the rest of it.
 */
const open = (url) => Linking.openURL(url).catch(() => {})

export default function PartsLinks({ font, space }) {
  const parts = Object.entries(PARTS).filter(([, p]) => p.amazon || p.maker)
  return (
    <View style={{ gap: space.sm }}>
      {parts.map(([key, p]) => (
        <Text
          key={key}
          accessibilityRole="link"
          accessibilityLabel={p.amazon ? `View the ${p.name} on Amazon` : `View the ${p.name} on the maker’s site`}
          onPress={() => open(p.amazon || p.maker)}
          style={{ color: color.signal, fontSize: font.small, lineHeight: font.small * 1.5, minHeight: 44, textAlignVertical: 'center', paddingVertical: space.sm, textDecorationLine: 'underline' }}
        >
          {p.amazon ? `${p.name}: view on Amazon` : `${p.name}: view on the maker’s site`}
        </Text>
      ))}
      {parts.some(([, p]) => p.amazon) ? (
        <Text style={{ color: color.silkDim, fontSize: font.small, lineHeight: font.small * 1.5 }}>{AMAZON_DISCLOSURE}</Text>
      ) : null}
    </View>
  )
}

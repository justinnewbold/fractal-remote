import { Image, View } from 'react-native'

import { color } from '../lib/theme'
import { blockColor } from '../lib/blockColors'
import { blockIcon, blockIconOwn } from '../lib/blockIcons'
import { GEAR_THUMBS } from '../lib/gearThumbs'

/**
 * A square picture of the real thing, by its name in lib/gearPhotos
 * (photoKey), or where there is none the block's own drawing from Play. In
 * the app, so it is there at once and with no internet; whoever draws one
 * says where its credit is (components/GearStory, components/ModelRows).
 */
export default function GearPicture({ picture, slug, size }) {
  const box = { width: size, height: size, borderRadius: Math.round(size / 6) }
  if (GEAR_THUMBS[picture]) return <Image source={GEAR_THUMBS[picture]} accessible={false} resizeMode="cover" style={box} />
  const own = blockIconOwn(slug)
  const icon = own || blockIcon(slug)
  return (
    <View style={{ ...box, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: color.rule, backgroundColor: color.panel }}>
      {icon ? <Image source={icon} accessible={false} resizeMode="contain" style={{ width: size * 0.56, height: size * 0.56, tintColor: own ? undefined : blockColor(slug).fill }} /> : null}
    </View>
  )
}

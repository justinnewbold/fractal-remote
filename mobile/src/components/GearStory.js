import { useState } from 'react'
import { Image, Linking, Text, View } from 'react-native'

import { color, font, radius, space } from '../lib/theme'
import { GEAR_THUMBS } from '../lib/gearThumbs'
import { gearStory, NO_STORY, storyBack, unbroken } from '../lib/gearNow'
import { HOSTED_ORIGIN } from '../lib/pairing'
import Note from './Note'
import Press from './Press'

/* As wide as a picture is worth drawing: across a phone, and no wider on a big screen's panel; and where the screen is short, so the whole of it is there, with its name over it. */
const WIDEST = 420
const SHORT = 200
const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }

/**
 * The story behind the card (components/GearNow), in the knobs' place: the
 * real thing's picture with its credit, its name, and what it is known for.
 * The words are lib/gearNow's, which takes them from lib/lineage.
 *
 * It follows the block: a channel tapped while it is up is read as ever, and
 * this is then that channel's amp. `model` is '' until the unit has said.
 * `slim` is where the card is (lib/gearNow slimCard).
 */
export default function GearStory({ slug, name, model, onBack, slim = false }) {
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row' }}>
        <Press label={storyBack(name)} height={44} onPress={onBack} />
      </View>
      {model ? <Story key={model} slim={slim} {...gearStory(slug, model, `${HOSTED_ORIGIN}/gear`)} /> : <Note>{`Reading ${name}…`}</Note>}
    </View>
  )
}

function Story({ big, unit, specs, about, photo, picture, slim }) {
  /* The website's picture is over the app's own small one, which goes once that is up: with no internet the small one stays. */
  const [here, setHere] = useState(false)
  const called = (
    <View style={{ gap: 2 }}>
      <Text accessibilityRole="header" style={{ color: color.silk, fontSize: font.title, fontWeight: '700' }}>
        {unbroken(big)}
      </Text>
      {unit ? <Text style={{ color: color.live, fontSize: font.body, fontWeight: '700' }}>{unit}</Text> : null}
    </View>
  )
  return (
    <>
      {slim ? called : null}
      {photo ? (
        <View style={{ gap: space.xs, width: '100%', maxWidth: slim ? SHORT : WIDEST }}>
          <View style={{ aspectRatio: 4 / 3, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: color.panel }}>
            {here ? null : <Image source={GEAR_THUMBS[picture]} accessible={false} resizeMode="contain" style={FILL} />}
            {/* resizeMethod: Android opens it near the size it is drawn at, not at the file's own (components/GearCard has the why). */}
            <Image source={{ uri: photo.src }} accessibilityLabel={photo.alt} resizeMode="cover" resizeMethod="resize" onLoad={() => setHere(true)} style={FILL} />
          </View>
          {/* The credit is part of the picture: naming the photographer is a condition of showing it. */}
          <Text onPress={() => Linking.openURL(photo.rights)} style={{ color: color.silkFaint, fontSize: font.micro }}>
            {photo.credit}
          </Text>
        </View>
      ) : null}
      {slim ? null : called}
      {specs ? <Text style={{ color: color.silk, fontSize: font.body, fontWeight: '600' }}>{specs}</Text> : null}
      {(about.length ? about : [NO_STORY]).map((para, i) => (
        <Text key={i} style={{ color: color.silkDim, fontSize: font.body, lineHeight: 22 }}>
          {para}
        </Text>
      ))}
    </>
  )
}

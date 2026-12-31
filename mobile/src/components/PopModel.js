/*
 * THE MODEL, IN PLAY'S HOLD POP-UP: the line that says what the channel is
 * playing (lib/popNow) is a button, and a tap brings up the other models of
 * the same kind.
 *
 * "It lets you swap it, but doesn't let you change what type of effects
 * pedal ... you can swap it between a different pedal quickly, like a
 * different drive pedal I mean, if I'm on drive" (Justin, 26 December 2026,
 * a held Drive on Micro Boost).
 *
 * It draws and asks. The list is the one Edit offers for the block and a
 * pick is Edit's own (screens/Edit BlockPanel `swap`): read, changed, read
 * back, with the same Undo. The list is a sheet of its own over the pop-up,
 * at its full height, so the find box is never behind the keyboard, as the
 * swap list's is (components/BlockMenu).
 */
import { Text, TextInput, View } from 'react-native'

import { color, font, radius, space, TAP } from '../lib/theme'
import { popModelSub, popModelTitle, popNowLine } from '../lib/popNow'
import { MODEL_HINT } from '../lib/model-undo'
import Note from './Note'
import Press from './Press'
import Sheet from './Sheet'

/**
 * @param {string} name       the block's name, for the list's heading
 * @param {{ value: number, name: string }} current  the model it is on
 * @param {object[]} matches  the rows to draw (Edit's own, narrowed by what is typed)
 * @param {number} more       how many the rows leave out
 * @param {(name: string) => string} note  what a model is based on, by its name (Edit's own word)
 * @param {string} changing   the model just picked, while the unit is changing to it
 */
export default function PopModel({ name, channel, current, matches, more, hunt, onHunt, open, onOpen, changing = '', disabled = false, note, onPick }) {
  const line = popNowLine({ channel, model: current?.name })
  return (
    <>
      <Press
        label={line}
        sub={popModelSub(changing)}
        inkColor={color.live}
        height={52}
        disabled={disabled || !!changing}
        accessibilityLabel={`${line}. ${changing ? popModelSub(changing) : 'Opens the list of models.'}`}
        onPress={() => onOpen(true)}
      />
      <Sheet
        open={open}
        onClose={() => onOpen(false)}
        title={popModelTitle(name)}
        note={MODEL_HINT}
        tall
        fill
        head={
          <TextInput
            value={hunt}
            onChangeText={onHunt}
            placeholder="Find a model"
            placeholderTextColor={color.silkFaint}
            autoCorrect={false}
            autoCapitalize="none"
            accessibilityLabel="Find a model"
            style={{ minHeight: TAP, paddingHorizontal: space.md, borderWidth: 1, borderColor: color.live, borderRadius: radius.md, backgroundColor: color.chassis, color: color.silk, fontSize: font.body }}
          />
        }
      >
        <View style={{ gap: space.sm }}>
          {matches.map((m) => (
            <Press
              key={m.value}
              label={m.name}
              sub={m.basedOn || note(m.name) || undefined}
              tone="signal"
              on={m.value === current?.value}
              onPress={() => (m.value === current?.value ? onOpen(false) : onPick(m))}
              use="model"
            />
          ))}
          {more > 0 ? <Text style={{ color: color.silkDim, fontSize: font.micro }}>{`${more} more — type to narrow it down.`}</Text> : null}
          {!matches.length ? <Note>Nothing named like that.</Note> : null}
        </View>
      </Sheet>
    </>
  )
}

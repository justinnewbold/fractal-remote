import { useLayoutEffect, useRef, useState } from 'react'
import { Modal, Platform, Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { color, font, radius, space, TAP } from '../lib/theme'
import { ANY_WAY_UP, clearSides } from '../lib/screenShape'
import { NAME_MOST, RENAME_BOX, nameCommitted } from '../lib/playHolds'
import { fieldSelection, fieldSelectionMoved, fieldTyped } from '../lib/value-field'
import Note from './Note'
import Press from './Press'

/**
 * ONE NAME, TYPED IN A BOX UP HIGH: a scene's or the preset's, from a held
 * menu on Play (lib/playHolds, components/SceneHold and PresetHold).
 *
 * UP HIGH BECAUSE THE MENU IS NOT. A held menu is a sheet at the bottom of
 * the screen, which is exactly where the keyboard comes up, and a sheet does
 * not move for one. So the name is typed here, in the top of the screen
 * where the keyboard cannot reach, as the account's name (components/
 * NameBox) and a typed tempo (components/TempoBox) are. A solid panel, like
 * NameBox's: the frosted glass is kept to the pop-ups that had it.
 *
 * It writes nothing itself. `onSave(name)` is the menu's own rename, and
 * whatever it throws is said here, with the box left open and the typing
 * kept. A name left as it was closes the box and sends nothing; nothing
 * typed, or nothing a unit keeps, is said in the box. What is sent is the
 * name as the unit will hold it (lib/playHolds nameAsked): plain letters,
 * numbers and signs, no longer than the unit keeps (NAME_MOST).
 *
 * THE WHOLE NAME IS SELECTED AS THE BOX OPENS, so a new name typed straight
 * in replaces the old one, on both phones. Two things make that so:
 *
 *   - The name is in the field's state BEFORE the field is drawn (set as
 *     `open` turns true, in the same draw), and the field is a new one at
 *     each opening (its `key`). Put in by an effect afterwards, the field
 *     came up holding what was typed and cancelled LAST time, took its focus
 *     on that, and then had the name swapped in under the cursor: on an
 *     iPhone that leaves the cursor after the name, and typing adds to it.
 *   - And the selection is handed to the field with the text and held until
 *     the player takes over (a keystroke, or a cursor move that is theirs),
 *     by the rule Edit's number box goes by (lib/value-field).
 *
 * Not seen on a phone yet.
 */
/** The dim over the screen behind it. */
const DIM = 'rgba(0, 0, 0, 0.55)'

/** A box just opened: the name in it, the selection held on the whole of it (lib/value-field's own shape). */
const openedOn = (value, now) => {
  const text = String(value || '')
  return { typed: text, from: text, held: true, seen: false, at: now }
}

export default function RenameBox({ open, heading, value = '', onSave, onClose }) {
  const [field, setField] = useState(() => openedOn('', 0))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const { height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const box = useRef(null)

  /*
   * Each opening starts from the name as it is then, not from what was typed
   * and cancelled last time, and it is set HERE, as `open` turns true, so
   * the field is drawn with it. ONLY AS IT OPENS: the name under the box can
   * be read again while somebody is typing (an AM4's scene names arrive some
   * seconds after its preset does), and that must not wipe what was typed.
   */
  const [turn, setTurn] = useState(0)
  const [wasOpen, setWasOpen] = useState(false)
  if (!!open !== wasOpen) {
    setWasOpen(!!open)
    if (open) {
      setTurn(turn + 1)
      setField(openedOn(value, Date.now()))
      setBusy(false)
      setError(null)
    }
  }
  /*
   * Which opening this is, for an answer that comes back to an older one;
   * -1 while the box is shut, and for good once it has gone. GONE IS SAID BY
   * A CLEANUP, not by a last draw: the box is drawn inside the menu's sheet,
   * and on Android a sheet that closes takes its children away without
   * drawing them shut first, so a box closed that way (Play shut the menu
   * under a rename) kept its number, and its late answer closed the box the
   * player had opened since.
   */
  const opening = useRef(0)
  opening.current = open ? turn : -1
  useLayoutEffect(
    () => () => {
      opening.current = -1
    },
    []
  )

  /* What a typed name does is lib/playHolds nameCommitted, which the tests run. */
  const commit = () => {
    if (busy) return undefined
    return nameCommitted({ typed: field.typed, was: value, opening: () => opening.current, onSave, onClose, setBusy, setError })
  }

  /* On Android a pop-up is its own window, and a field that asked for the keyboard before that window had focus can be focused with none up: ask again once it is shown (components/TempoBox). */
  const shown = () => {
    if (Platform.OS === 'android') box.current?.focus()
  }
  /* Android's back button while a rename is on its way does what the dim and Cancel do then: nothing. Closed under it, a failure would be said in a box nobody can see. */
  const back = () => {
    if (!busy) onClose()
  }

  return (
    <Modal visible={!!open} transparent animationType="fade" onRequestClose={back} onShow={shown} statusBarTranslucent supportedOrientations={ANY_WAY_UP}>
      {/* Neither the dim nor the panel is one element to a screen reader, or the whole box is read as a single button and the field is never reached (components/NameBox). Cancel is its way out. */}
      <Pressable accessible={false} onPress={busy ? undefined : onClose} style={{ flex: 1 }}>
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            paddingTop: Math.max(space.xxl, height * 0.1),
            ...clearSides(insets, space.xl),
            backgroundColor: DIM
          }}
        >
          <Pressable
            accessible={false}
            onPress={() => box.current?.focus()}
            style={{
              width: '100%',
              maxWidth: 420,
              gap: space.md,
              padding: space.lg,
              borderRadius: radius.lg * 2,
              borderWidth: 1,
              borderColor: color.rule,
              backgroundColor: color.panel
            }}
          >
            <Text style={{ color: color.silkFaint, fontSize: font.micro, letterSpacing: 1.5 }}>{String(heading || '').toUpperCase()}</Text>

            <TextInput
              key={turn}
              ref={box}
              autoFocus
              selectTextOnFocus
              value={field.typed}
              /* The whole name while it is held: handed down with the text, which both phones honour (lib/value-field). */
              selection={fieldSelection(field)}
              onSelectionChange={(e) => {
                const at = e?.nativeEvent?.selection
                setField((f) => fieldSelectionMoved(f, at, Date.now()))
              }}
              onChangeText={(t) => {
                setField((f) => fieldTyped(f, t))
                setError(null)
              }}
              placeholder="Untitled"
              placeholderTextColor={color.silkFaint}
              accessibilityLabel={heading}
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={NAME_MOST}
              returnKeyType="done"
              onSubmitEditing={commit}
              style={{
                minHeight: TAP,
                backgroundColor: color.chassis,
                borderWidth: 1,
                borderColor: color.live,
                borderRadius: radius.md,
                paddingHorizontal: space.md,
                color: color.silk,
                fontSize: font.lead
              }}
            />

            {error ? <Note tone="fault">{error}</Note> : null}

            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <Press grow label={RENAME_BOX.cancel} disabled={busy} onPress={onClose} />
              <Press grow label={busy ? RENAME_BOX.going : RENAME_BOX.go} tone="signal" on disabled={busy} onPress={commit} />
            </View>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  )
}

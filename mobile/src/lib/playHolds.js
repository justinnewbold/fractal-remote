/*
 * HOLD A SCENE, AND HOLD THE PRESET'S NAME, ON PLAY.
 *
 * "We still have a lot of buttons that don't really have a have to hold
 * feature, like scene names and the preset name. Is there anything you
 * think that would be helpful on those" (Justin, 12 December 2026), and
 * "Yes" to the two that were offered first:
 *
 *   - HOLD A SCENE: a small menu for that scene, WITHOUT switching to it.
 *     Rename it, set its level, copy another scene onto it, and Save.
 *   - HOLD THE PRESET'S NAME: a menu for the preset the unit is on. Rename
 *     it, star it, add it to a setlist, give it a color, Save, and Restore
 *     an earlier version where the computer keeps one.
 *
 * NOTHING NEW IS SENT TO A UNIT. Every row is a shortcut to something the
 * app already does a few taps deep: the names are Edit's own Rename
 * (lib/device), the level is the Output block's own "Scene N Level" written
 * as Edit's Output block writes it (lib/sceneLevel), the copy is Edit's Copy
 * a scene (lib/copy-tools), the star, the setlists and the color are All
 * presets' own held sheet (lib/addToSetlist, lib/lists, lib/colourPage),
 * Save is the app's one Save (components/SaveToSlot) and Restore is Edit's
 * own button (components/RestorePreset).
 *
 * A HOLD ONLY OPENS SOMETHING. Holding a scene does not switch to it and
 * holding the preset's name does not open All presets: a press that becomes
 * a hold never fires the tap (components/Tile, components/Press). The one
 * row that does change what is heard is Copy, which asks first and says so:
 * copying reads the other scene by going to it, and leaves the unit on the
 * scene copied onto.
 *
 * THE COST, said plainly because it reverses an older rule: until now a
 * scene tile did nothing on a hold, on purpose ("on the stage a scene tile
 * is a footswitch", test/mobile.mjs). With this open, a finger that rests on
 * a scene for about half a second opens its menu and the scene is NOT
 * switched, exactly as a pedal held that long opens its quick edit instead
 * of switching. His call, on his account first.
 *
 * WHERE. His account until features PLAY_HOLDS_FOR_EVERYONE (lib/
 * usePlayHolds). A scene's menu is offered where Edit would offer Rename
 * for this unit on this connection (`renameOnPlay`, Edit's own `renameHere`
 * asked from Play): where Edit opens at all, never a VP4, over Bluetooth
 * only where the wire says names can be written, and never over a chain
 * that is another preset's or has not been read. The preset's menu is
 * offered wherever the unit is known and has said which preset it is on:
 * its star, setlists and color are kept on this device, and its Rename row
 * is drawn only where a scene's would be.
 *
 * Nothing here imports anything, so the tests run it as it is.
 */

/** Whether the two holds are open to whoever is signed in here: his account (`admin`), or everyone once the switch says so. */
export const playHoldsOn = ({ admin = false, everyone = false } = {}) => everyone === true || admin === true

/**
 * Edit's rule for Rename (screens/Edit `renameHere`), asked from Play:
 * `opens` is whether Edit opens here at all (App's `editOpens`, which Play
 * knows as "the CHAIN heading has somewhere to go"), `elsewhere` whether the
 * chain on screen is not this preset's own, read (as Play asks lib/chainTap).
 */
export const renameOnPlay = ({ opens = false, vp4 = false, viaBle = false, caps = null, elsewhere = false } = {}) =>
  opens === true && vp4 !== true && (viaBle !== true || caps?.namesWritable === true) && elsewhere !== true

/** Whether a hold on a scene tile opens that scene's menu: open to the account, on a unit with scenes, where Rename is offered. */
export const sceneHoldHere = ({ on = false, hasScenes = false, rename = false } = {}) => on === true && hasScenes === true && rename === true

/** Whether a hold on the preset's name opens the preset's menu: open to the account, a unit known (its stars and setlists are filed under it), and a preset it has said it is on. */
export const presetHoldHere = ({ on = false, device = null, preset = null } = {}) =>
  on === true && typeof device === 'string' && device.length > 0 && Number.isInteger(preset?.number) && preset.number >= 0 && preset.pending !== true

/**
 * WHICH EDIT BUFFER IS LOADED, as one word: the unit, the preset's number
 * and the count of loads (the rig's `bufferRev`). Both menus take it when
 * something is asked for and again when the answer is in: a name the unit
 * took for one preset is never noted on the next, a level is never stepped
 * from another preset's read, and a copy confirmed after the unit has moved
 * sends nothing. A footswitch closes the menus too (screens/Stage), but an
 * answer already on its way, and a confirm already on the screen, outlive
 * the menu that asked.
 */
export const holdKey = ({ slug = '', number = null, reloads = 0 } = {}) => `${slug || ''}:${Number.isInteger(number) ? number : '?'}:${Number.isInteger(reloads) ? reloads : 0}`

/** Which scene's menu is up: the scene held, while the hold is still offered and the unit has that scene; null otherwise. */
export const heldSceneNow = ({ here = false, held = null, count = 0 } = {}) => (here === true && Number.isInteger(held) && held >= 0 && held < count ? held : null)

/** "Scene 3 · Lead", or "Scene 3" for one with no name. */
export const sceneTitle = (index, name) => {
  const n = Number.isInteger(index) ? index + 1 : '?'
  const called = typeof name === 'string' ? name.trim() : ''
  return called ? `Scene ${n} · ${called}` : `Scene ${n}`
}

/** "012 Lead Rig", or the slot alone before the preset has a name. */
export const presetTitle = (slot, name) => [typeof slot === 'string' ? slot.trim() : '', typeof name === 'string' ? name.trim() : ''].filter(Boolean).join(' ')

/** The most letters a name has on any of these units (lib/bleNames NAME_PLACES, the computer's own rule). */
export const NAME_MOST = 32

/**
 * A NAME AS THE UNIT WILL HOLD IT. Both roads write printable ASCII and
 * nothing else (lib/bleNames cleanName, the computer's own rule), and drop
 * whatever is not: so the name is cleaned HERE, before it is sent, noted or
 * said, and the menu never says "is called X now" of letters the unit threw
 * away. One kindness first: a phone's keyboard types curly quotes, which
 * are not ASCII, so those become the straight ones a unit keeps ("Bob’s
 * Clean" is held as "Bob's Clean", not "Bobs Clean").
 */
export const nameCleaned = (typed) =>
  String(typed ?? '')
    .replace(/[\u2018\u2019\u201b\u2032]/g, "'")
    .replace(/[\u201c\u201d\u201f\u2033]/g, '"')
    .replace(/[^\x20-\x7e]/g, '')
    .trim()
    .slice(0, NAME_MOST)
    .trim()

/**
 * What a typed name means: `{ send }` the name to write, as the unit will
 * hold it; `{ same: true }` for the name it already has (nothing is sent);
 * `{ empty: true }` for nothing a unit keeps (nothing typed, or only letters
 * it drops: nothing is sent, and the box says so).
 */
export function nameAsked(typed, was) {
  const wanted = nameCleaned(typed)
  if (!wanted) return { empty: true }
  if (wanted === nameCleaned(was)) return { same: true }
  return { send: wanted }
}

/** The words of a held scene's menu. */
export const SCENE_HOLD = Object.freeze({
  playing: 'Playing now',
  rename: 'Rename this scene',
  noName: 'No name yet',
  box: (index) => `Scene ${index + 1} name`,
  renamed: (index, name) => `Scene ${index + 1} is called ${name} now. Tap Save, at the top, to keep it.`,
  renameFailed: 'The unit didn’t take that name. Try again.',
  level: 'Level',
  reading: 'Reading this scene’s level…',
  unread: 'The unit didn’t give this scene’s level.',
  again: 'Ask again',
  notPlaying: 'This scene isn’t the one playing, so you’ll hear the change when you switch to it.',
  am4: 'On an AM4, a scene’s level is under the speaker at the top of Play while that scene is playing.',
  moved: 'The preset changed, so that wasn’t sent. The level has been read again.',
  unsent: (index) => `Scene ${index + 1}’s level wasn’t sent. Try again.`,
  missed: (index, asked, holds) =>
    holds ? `Scene ${index + 1}’s level didn’t take. You asked for ${asked}; the unit says ${holds}.` : `Scene ${index + 1}’s level didn’t take. You asked for ${asked}.`,
  unverified: (index) => `Couldn’t check that scene ${index + 1}’s level took: the unit didn’t answer. It may have.`,
  down: (index) => `Scene ${index + 1} level down`,
  up: (index) => `Scene ${index + 1} level up`,
  said: (index) => `Scene ${index + 1} level`,
  copy: 'Copy another scene onto this one',
  /* After the confirm's own two sentences (components/SceneCopy): what the copy does to what is heard, since a hold was promised to switch nothing. "Goes to", never "stays on": a copy that stops part-way can leave the unit on the scene it was reading. */
  copySwitches: (from, to) => `The unit goes to scene ${from + 1} to read it, then to scene ${to + 1}.`,
  /* A confirm tapped after the unit went to another preset, or the same one loaded again: nothing is sent. */
  copyNotStarted: 'The preset changed, so nothing was copied.',
  copyOtherPreset: 'The unit is on another preset now, so nothing was copied.',
  copyQuiet: 'The unit didn’t say which preset it’s on, so nothing was copied. Try again.',
  /* The same, found part-way: the reason a copy gives for stopping (it follows "Copying stopped: "). */
  copyMoved: 'the preset changed, so nothing more was sent.',
  /* After a copy that stopped: where that left the unit. */
  copyLeftOn: (index) => `The unit is on scene ${index + 1} now.`
})

/** The words of the held preset's menu. */
export const PRESET_HOLD = Object.freeze({
  /* What a screen reader adds to the preset's button. */
  hint: 'Hold for this preset’s menu',
  rename: 'Rename this preset',
  box: 'Preset name',
  renamed: (name) => `This preset is called ${name} now. Tap Save, at the top, to keep it.`,
  renameFailed: 'The unit didn’t take that name. Try again.',
  star: '☆ Star it',
  starSub: 'Adds it to Starred',
  starred: '★ Starred',
  starredSub: 'Tap to take the star off',
  starFailed: 'That did not save. Try again.'
})

/** The words of the box a name is typed in (components/RenameBox). */
export const RENAME_BOX = Object.freeze({
  go: 'Rename',
  going: 'Renaming…',
  cancel: 'Cancel',
  empty: 'A name needs at least one letter or number. A unit keeps plain letters, numbers and signs only.'
})

/**
 * What a held menu does when a save made in it lands. 'close': back to
 * Play, which says Saved (lib/popSaved), as the hold pop-up does. 'stay':
 * something in the menu is still going (a name being typed, a level on its
 * way, a copy, a list open over it), so it stays up with its own Saved
 * line. 'said': the menu was closed while the save was out, so Play says it.
 */
export const holdSavedDoes = ({ open = false, busy = false } = {}) => (open !== true ? 'said' : busy === true ? 'stay' : 'close')

/*
 * WHAT A HELD PEDAL REALLY IS: the card over its knobs, the story behind the
 * card, and the rows of the list another model is picked from.
 *
 * "Right now we have amps and pedal name section. Is there a way to integrate
 * that into the app and other places for example if they hold down like the
 * amp or the number button it'll show them what amp or capture they're
 * currently have" (Justin, 31 December 2026), and of five pictures: "Yes do 1
 * and 2 and then 5". So:
 *
 *   1  the card (components/GearNow): the real thing's picture and name, the
 *      channel, and the unit's own name for it; a NAM block's capture, who
 *      made it and of what. It took the place of the one line that named the
 *      model ("so you know which amp you're switching to", 30 November 2026).
 *   2  a tap on it: a big picture and what the amp is known for, in the same
 *      pop-up, then back to the knobs (components/GearStory).
 *   5  the list of models with a picture each and the real name first, in
 *      the pop-up and in Edit (components/ModelRows).
 *
 * NOTHING IS ASKED OF THE UNIT for any of it: the model comes with the
 * block's own read, and the rest is in the app. Nor is anything guessed. The
 * names, the specs and the stories are lib/lineage's, where a wrong one is
 * worse than none, so a model with no real thing behind it says its own name
 * and what it is, and a capture is never given an amp's picture: its maker's
 * words say what it was made from, and a picture would be the app's guess.
 *
 * Pure: words and picture names. test/gear-now.mjs runs all of it.
 */
import { captureMore, captureNumber } from './captureList.js'
import { photoFor, photoKey } from './gearPhotos.js'
import { descriptionFor, familyFor, lineageFor, paragraphsOf, realName, specsFor } from './lineage.js'

const said = (x) => (typeof x === 'string' ? x.trim() : '')
/* Two spellings of one thing read as one: "MXR Distortion +" and "MXR Distortion+". */
const plain = (x) => said(x).toLowerCase().replace(/[^a-z0-9]+/g, '')

/* The kinds of block whose unit names a model (or a capture), and what the button that picks another is called. */
const CHANGE = { amp: 'amp', drive: 'drive', cab: 'cab', nam: 'capture', comp: 'compressor', compressor: 'compressor', wah: 'wah', delay: 'delay', reverb: 'reverb', chorus: 'chorus', flanger: 'flanger', phaser: 'phaser', tremolo: 'tremolo', pitch: 'pitch', filter: 'filter', gate: 'gate', enhancer: 'enhancer', geq: 'EQ', megatap: 'delay', tentap: 'delay', ringmod: 'type', volume: 'type' }
/** Whether a held block of this kind has the card from the moment it is held, before its read says what it is on, so nothing under it moves. */
export const hasCard = (slug) => Object.hasOwn(CHANGE, slug)
export const changeLabel = (slug) => `Change ${CHANGE[slug] || 'model'}`
/** The same beside a slim card. */
export const CHANGE_SHORT = 'Change'

/** The kinds with pictures of the real thing: their card is the tall one and their list has a picture a row, whether or not this one has been photographed. */
export const pictured = (slug) => ['amp', 'drive', 'cab', 'nam'].includes(slug)
/* By the kind too: a spring reverb called after an amp is not that amp. */
const pictureOf = (slug, model) => (pictured(slug) ? photoKey(model) : null)

/**
 * A word about a model whose name says nothing.
 *
 * "In the edit menu it says Null on the current effect." It does: the Filter
 * block's flat type is called Null on the unit itself — no filtering at all,
 * the block passing the sound through unchanged, which is what you pick when
 * a Filter is there to be a level or pan control. A real name, read as an
 * error by anyone who has not met it. So it is explained where it is shown.
 */
export const modelNote = (name) =>
  typeof name === 'string' && name.trim().toLowerCase() === 'null'
    ? 'Flat: the sound passes through unchanged. For a level or pan control.'
    : null

/** What a model is, in a line, where no more is known than the record says: nothing where that only says the name again. */
function inALine(slug, model) {
  const specs = specsFor(slug, model)
  if (specs) return specs
  const based = said(lineageFor(slug, model)?.basedOn)
  return based && plain(based) !== plain(realName(slug, model)) ? based : modelNote(model) || ''
}

/**
 * The card over a held block's knobs, or null where the unit names nothing
 * for it to say (a mixer, a looper, an AM4's Pitch).
 *
 * @param {string} slug       the block's kind
 * @param {string} name       the block's own name, said while it is being read
 * @param {string} channel    the channel it is on
 * @param {string} model      the unit's name for what it is on
 * @param {object} capture    a NAM block's: { slot, head }, `head` what is known of that slot (lib/captureListHere)
 * @param {boolean} reading   the block's read has not come back yet
 * @param {string} changing   the model just picked, while the unit is changing to it
 * @param {boolean} ir        a cab playing an impulse response: `model` is that response's name, no cabinet's
 * @returns {{ big: string, second: string, third: string, picture: string|null, tall: boolean, story: boolean }|null}
 */
export function gearCard({ slug = '', name = '', channel = '', model = '', capture = null, reading = false, changing = '', ir = false } = {}) {
  const ch = said(channel)
  const on = (what) => [ch ? `Channel ${ch}` : '', what].filter(Boolean).join(' · ')
  const plainly = { third: '', picture: null, tall: pictured(slug), story: false }
  if (Number.isInteger(capture?.slot)) {
    const head = capture.head || {}
    const number = captureNumber(capture.slot)
    return {
      ...plainly,
      big: head.empty ? 'Empty slot' : said(head.name) || `Capture ${number}`,
      second: on(`capture ${number}`),
      third: head.empty ? '' : captureMore(head)
    }
  }
  const is = said(model)
  if (!is) return reading && hasCard(slug) ? { ...plainly, big: said(name), second: on('reading…') } : null
  const real = ir ? null : realName(slug, is)
  return {
    ...plainly,
    big: real || is,
    second: changing ? `Changing to ${realName(slug, changing) || changing}…` : on(real && real !== is ? is : ''),
    third: ir ? 'Playing an impulse response' : inALine(slug, is),
    picture: ir ? null : pictureOf(slug, is),
    story: !ir && hasStory(slug, is)
  }
}

/**
 * Where the card is the slim one: a small picture and two lines with Change
 * beside them, so the knobs start where they did before there was a card.
 * "We want as many knobs visible in edit" (10 November 2026), and with the
 * tall one a phone on its side and the Duo opened showed none without
 * scrolling (drawn on 1 January 2027). By the window's height: a phone on
 * its side is 440 points at the most and the shortest one upright 667; the
 * panel has what Play's rows leave, so there every window but a 13-inch
 * iPad's is short.
 */
export const slimCard = (height, pop) => height < (pop ? 560 : 900)

/** A name as it is drawn: "5F6-A" and "JMP-1" stay in one piece at the end of a line. */
export const unbroken = (name) => String(name || '').replace(/-/g, '\u2011')

/** Whether there is anything behind the card to read: a story is words, never a picture alone. */
export const hasStory = (slug, model) => paragraphsOf(descriptionFor(slug, model)).length > 0

/**
 * The story: what the real thing looks like and is known for.
 *
 * @param {string} site  where the big pictures are
 */
export function gearStory(slug, model, site) {
  const is = said(model)
  const real = realName(slug, is)
  return {
    big: real || is,
    unit: real && real !== is ? `On your unit: ${is}` : '',
    specs: inALine(slug, is),
    about: paragraphsOf(descriptionFor(slug, is)),
    photo: pictured(slug) ? photoFor(is, site) : null,
    picture: pictureOf(slug, is)
  }
}

/** The way back from it, the small line under the pop-up's title with the knobs up and with the story, and what a channel with nothing written about its model says. */
export const storyBack = (name) => `‹ Back to ${said(name) || 'the pedal'}’s knobs`
export const KNOBS_NOTE = 'Knobs and channel'
export const STORY_NOTE = 'What it really is'
export const NO_STORY = 'Nothing more is written about this one.'

/** One row of the list: the real name big with the unit's under it, or the unit's own with what it is. */
export function modelRow(slug, m) {
  const is = said(m?.name)
  const real = realName(slug, is)
  return {
    big: real || is,
    small: real && real !== is ? is : inALine(slug, is) || said(m?.basedOn),
    picture: pictureOf(slug, is)
  }
}

/**
 * The models that hold every word typed, in the unit's name, the real one or
 * the record's: "jcm800 2203", "2203 marshall" and "brit 800" all find the
 * same amp, in the order the unit lists them.
 */
export function modelsFound(slug, models, typed) {
  const level = (x) => String(x || '').toLowerCase().replace(/[’']/g, '')
  const words = level(typed).split(/\s+/).filter(Boolean)
  return (models || []).filter((m) => {
    const hay = level(`${m?.name} ${realName(slug, m?.name) || ''} ${m?.basedOn || ''}`)
    return words.every((w) => hay.includes(w))
  })
}

/**
 * The order the list comes up in, with nothing typed: what the block is on,
 * then the rest of that same amp, then its maker's others, then everything
 * else as the unit lists it. Three hundred amps are not read from the top;
 * what somebody wants next is most often near what they have.
 */
export function modelsNear(slug, models, current) {
  const is = said(current)
  const family = familyFor(slug, is)
  const maker = lineageFor(slug, is)?.manufacturer
  const far = (m) => (m?.name === is ? 0 : family && familyFor(slug, m?.name) === family ? 1 : maker && lineageFor(slug, m?.name)?.manufacturer === maker ? 2 : 3)
  const list = models || []
  return is ? list.map((m, i) => [far(m) * list.length + i, m]).sort(([a], [b]) => a - b).map(([, m]) => m) : list
}

/** Under a list with pictures in it: that they are cut down, and where the names of the people who took them are. */
export const WHOSE_PICTURES = 'Pictures are cropped. Who took or drew each one is in Settings → Amp & pedal names.'

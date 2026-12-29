/*
 * PLAY'S TILES FILL THE SCREEN ON A BIG SCREEN, AS CLOSE TO SQUARE AS
 * FILLING ALLOWS.
 *
 * (The file keeps the name it was given when every tile was a square.)
 *
 * It began as squares: "it would be better if they looked like square boxes
 * as much as possible ... Also show me what the portrait view looks like on
 * the iPad, as I don't want those stretched out either." (Justin, 9 November
 * 2026.) Squares never stretched, so they left whatever room they did not
 * need: an AM4's four scenes and four pedals on an iPad held upright were
 * big squares with empty screen round them. The same day, on that iPad:
 *
 *   "I'm on my iPad. We need to fix this view. That's not right."
 *
 *   "What I meant was it's not right is that it should be taking full
 *   advantage of the iPad screen and all scenarios."
 *
 * SO THE RULE IS: the tiles fill all the room they have, across and down,
 * and are as close to square as filling allows. Filling wins over
 * squareness; squareness picks the arrangement.
 *
 * WHERE. Wherever Play is big: opened up (lib/playShape `wide`, a row of at
 * least 550 points: an iPad either way up, a tablet, a fold opened) or in a
 * side of two (`inSide`, the Duo's half among them). Never on a phone held
 * upright, whose Play is exactly what it always was.
 *
 * WHAT. Two arrangements, each with any number of scenes and of pedals to a
 * row:
 *
 *   side by side   the scenes on the left, the chain on the right. Every
 *                  tile is the same width, the row shared out evenly; each
 *                  half's tiles are as tall as the room allows for its own
 *                  number of rows.
 *   one over the   the scenes over the chain. Every row is the same height,
 *   other          the room shared out evenly; each grid's tiles are as wide
 *                  as the row allows for its own number across.
 *
 * So the grids end at the right-hand edge and at the bottom of Play's page,
 * with the same gaps as ever. All the scenes are one size and all the pedals
 * are one size; the two kinds may differ.
 *
 * WHICH. The arrangement whose tiles are closest to square: the smallest
 * worst |log(width / height)| over the two kinds. Counted against a plan on
 * top of that: tiles of very different sizes (one kind's more than twice
 * the other's area, so four scenes are not giants beside twelve small
 * pedals), and places left empty in a last row (eight scenes three across
 * leave one; a lone tile on a row of its own leaves most of it). Ties go to
 * the bigger tiles, then the bigger scenes, then the order tried: side by
 * side first, fewer to a row first.
 *
 * LIMITS. No side of a tile is under SQUARE_LEAST: when nothing fits, the
 * tiles are that tall, one grid over the other, and the page scrolls
 * (`scrolls`), as it does on a phone. And no tile is more than ASPECT_MOST
 * times as long as it is tall or wide: past that the long side is held and
 * the room left (`capped`), rather than one scene drawn as a banner. That
 * only bites with very few tiles (one scene and one pedal), and a plan that
 * needs it loses to any that does not.
 *
 * `room` is the height from the top of the scenes' heading to the bottom of
 * Play's page, `width` the page's row; `head` is each heading with the gap
 * under it, `between` the gap between the scenes and the chain one over the
 * other, `beside` the gap between them side by side. The chain's half can
 * hold more than its heading: `chainHead` is everything over its pedals (its
 * heading, and a note or a tip when one is up; `head` when not said) and
 * `chainFoot` whatever is drawn under them (a VP4's sentence), both taken
 * out of the room its tiles share.
 *
 * AND SINCE 29 DECEMBER 2026 THE SCENES HOLD STILL on an iPad or a tablet:
 * steadyPlan, below, which screens/Stage asks there in tilePlan's place.
 *
 * Nothing here imports anything, so the tests run it as it is.
 */

/** The least either side of a tile may be before the page scrolls instead: a thumb's tile with room for a name. */
export const SQUARE_LEAST = 72
/** The most a tile may be longer than it is tall or wide: past this it is a banner, and the room is better left. */
export const ASPECT_MOST = 2

/* What counts against a plan, on the scale of |log(width / height)| (a tile twice as long as tall is 0.69). */
/* One kind's tile past this many times the other's area... */
const UNEVEN_FROM = 2
/* ...costs this for each further doubling's worth (a natural log). */
const UNEVEN_COSTS = 0.5
/* Every place in the grids left empty, as a share of all of them. */
const EMPTY_COSTS = 1.5
/* A tile held at ASPECT_MOST: more than any plan that fills can cost for its shape alone. */
const CAPPED_COSTS = 1

/** Whether Play's tiles fill the screen: opened up or in a side, never a phone held upright. */
export const bigTilesOn = ({ wide = false, inSide = false } = {}) => wide === true || inSide === true

const whole = (n) => Math.max(0, Math.floor(Number(n)) || 0)
const pts = (n) => Math.max(0, Number(n) || 0)
/** How wide `cols` tiles `wide` across are with `gap` between them. */
export const gridWide = (cols, wide, gap = 8) => (cols > 0 ? cols * wide + (cols - 1) * gap : 0)
/** And how tall `rows` of them `high` are. */
export const gridTall = gridWide

const NONE = { wide: 0, high: 0 }

/** A tile in whole points, neither side past ASPECT_MOST times the other; `open` is the share of its long side given up to that. */
function tile(wide, high) {
  let w = Math.floor(wide)
  let h = Math.floor(high)
  let open = 0
  if (w > ASPECT_MOST * h) {
    open = 1 - (ASPECT_MOST * h) / w
    w = ASPECT_MOST * h
  } else if (h > ASPECT_MOST * w) {
    open = 1 - (ASPECT_MOST * w) / h
    h = ASPECT_MOST * w
  }
  return { wide: w, high: h, open }
}

/**
 * The tiles for `scenes` scenes and `pedals` pedals (the looper's included)
 * in `width` by `room` points:
 *
 *   { beside, sceneCols, chainCols, scene: { wide, high }, pedal: { wide, high }, capped, scrolls }
 *
 * and, side by side on a screen with a fold (`seam`), `half`: how wide each
 * half is, so the gap between them is the fold.
 *
 * in whole points. A kind with nothing to draw is 0 across and 0 by 0.
 * `capped` says a tile was held at ASPECT_MOST and room is left; `scrolls`
 * that nothing fits and the page scrolls. Nothing to draw, nothing measured
 * yet: null, and Play draws as it did.
 *
 * `stacked` asks for one over the other only (the scenes over the pedals in
 * the column beside a block's knobs, Stage `laneStack`), and `least` is the
 * least a tile's side may be there, in place of SQUARE_LEAST: a narrow
 * column of eight scenes over twelve pedals fits at a little under it, and
 * small tiles beat no scenes at all.
 */
export function tilePlan({ width = 0, room = 0, scenes = 0, pedals = 0, gap = 8, head = 26, between = 16, beside = 24, chainHead = head, chainFoot = 0, seam = false, stacked = false, besideOnly = false, least: floor = SQUARE_LEAST } = {}) {
  const s = whole(scenes)
  const p = whole(pedals)
  const w = pts(width)
  const h = pts(room)
  if ((!s && !p) || !w || !h) return null
  /* Over and under the pedals, in the chain's half. */
  const round = pts(chainHead) + pts(chainFoot)
  let best = null
  const keep = (plan) => {
    const kinds = [s ? plan.scene : null, p ? plan.pedal : null].filter(Boolean)
    if (kinds.some((k) => k.wide < floor || k.high < floor)) return
    /* How far from square the worse of the two kinds is. */
    const shape = Math.max(...kinds.map((k) => Math.abs(Math.log(k.wide / k.high))))
    const areas = kinds.map((k) => k.wide * k.high)
    const uneven = Math.max(0, Math.log(Math.max(...areas) / Math.min(...areas) / UNEVEN_FROM))
    const places = (plan.sceneCols ? Math.ceil(s / plan.sceneCols) * plan.sceneCols : 0) + (plan.chainCols ? Math.ceil(p / plan.chainCols) * plan.chainCols : 0)
    const empty = (places - s - p) / places
    const open = Math.max(...kinds.map((k) => k.open))
    const cost = shape + UNEVEN_COSTS * uneven + EMPTY_COSTS * empty + (open > 0 ? CAPPED_COSTS + open : 0)
    const least = Math.min(...areas)
    const scene = s ? plan.scene.wide * plan.scene.high : 0
    const better =
      !best ||
      cost < best.cost - 1e-9 ||
      (Math.abs(cost - best.cost) <= 1e-9 && (least > best.least || (least === best.least && scene > best.sceneArea)))
    if (better) best = { plan, cost, least, sceneArea: scene, capped: open > 0 }
  }
  /* Side by side: only with both to show. Every tile one width; each half as tall as the room for its own rows. */
  if (s && p && stacked !== true) {
    for (let sc = 1; sc <= s; sc++) {
      for (let cc = 1; cc <= p; cc++) {
        const sr = Math.ceil(s / sc)
        const cr = Math.ceil(p / cc)
        /* ON A SCREEN WITH A FOLD (`seam`, lib/foldSeam): the two halves are equal, so the gap between them is the fold, and each half's tiles are as wide as their own half allows. */
        const half = (w - beside) / 2
        const across = (w - beside - (sc + cc - 2) * gap) / (sc + cc)
        keep({
          beside: true,
          sceneCols: sc,
          chainCols: cc,
          ...(seam === true ? { half: Math.floor(half) } : null),
          scene: tile(seam === true ? (half - (sc - 1) * gap) / sc : across, (h - head - (sr - 1) * gap) / sr),
          pedal: tile(seam === true ? (half - (cc - 1) * gap) / cc : across, (h - round - (cr - 1) * gap) / cr)
        })
      }
    }
  }
  /* One over the other. Every row one height; each grid as wide as the row for its own number across. Not where the two must be side by side (`besideOnly`: Play's view of all three, lib/playView, where they are two of three equal columns); with too many to fit, the end below still answers. */
  const heads = (s ? head : 0) + (p ? round : 0) + (s && p ? between : 0)
  for (let sc = s ? 1 : 0; sc <= s && !(besideOnly === true && s && p && stacked !== true); sc++) {
    for (let cc = p ? 1 : 0; cc <= p; cc++) {
      /* On a screen with a fold, a row is an even count, so the fold runs down a gap and never down a tile (a kind with one tile has no choice). */
      if (seam === true && ((s > 1 && sc % 2) || (p > 1 && cc % 2))) continue
      const sr = sc ? Math.ceil(s / sc) : 0
      const cr = cc ? Math.ceil(p / cc) : 0
      const gaps = (sr ? sr - 1 : 0) + (cr ? cr - 1 : 0)
      const down = (h - heads - gaps * gap) / (sr + cr)
      keep({
        beside: false,
        sceneCols: sc,
        chainCols: cc,
        scene: sc ? tile((w - (sc - 1) * gap) / sc, down) : NONE,
        pedal: cc ? tile((w - (cc - 1) * gap) / cc, down) : NONE
      })
    }
  }
  const size = (t) => ({ wide: t.wide, high: t.high })
  if (best) {
    const { plan } = best
    return { beside: plan.beside, sceneCols: plan.sceneCols, chainCols: plan.chainCols, scene: size(plan.scene), pedal: size(plan.pedal), capped: best.capped, scrolls: false, ...(plan.half ? { half: plan.half } : null) }
  }
  /* Too many to fit: one over the other, the least height, as many to a row as the width takes, each as wide as that leaves, and the page scrolls. */
  const fits = (n) => Math.max(1, Math.min(n, Math.floor((w + gap) / (SQUARE_LEAST + gap))))
  const least = (n) => {
    const cols = fits(n)
    const across = Math.floor((w - (cols - 1) * gap) / cols)
    const most = ASPECT_MOST * SQUARE_LEAST
    return { cols, held: across > most, size: { wide: Math.max(SQUARE_LEAST, Math.min(most, across)), high: SQUARE_LEAST } }
  }
  const scene = s ? least(s) : { cols: 0, held: false, size: NONE }
  const pedal = p ? least(p) : { cols: 0, held: false, size: NONE }
  return { beside: false, sceneCols: scene.cols, chainCols: pedal.cols, scene: size(scene.size), pedal: size(pedal.size), capped: scene.held || pedal.held, scrolls: true }
}

/*
 * THE SCENES STAY WHERE THEY ARE, WHATEVER THE PRESET (29 December 2026).
 *
 * "Please make the scenes buttons in 4 by 2 rows ... or just 8 by 1 row.
 * Depending on how many blocks are used in a preset the buttons sizes are
 * always changing which looks very confusing." (A customer on an iPad with
 * an FM9, with two presets side by side: the scenes in two tall columns,
 * then in rows of five and three. Justin: "build the suggestions".) tilePlan
 * looks for the best of all arrangements for each preset by itself, so the
 * same eight scenes had four arrangements on one iPad by the number of
 * pedals, and Next moved every button on the screen.
 *
 * steadyPlan sizes the scenes from the screen alone: where they are, how
 * many to a row and how big are the same for every preset, and with no
 * pedals yet. The pedals then take what is left, across and down, as close
 * to square as that allows, so the tiles still fill the screen.
 *
 *   more than four scenes   over the pedals: four to a row, or all of them
 *                           in one row on a screen wide enough for their
 *                           names. As tall as if the preset had three rows
 *                           of pedals (two under a single row of scenes),
 *                           never taller than wide.
 *   four or fewer           what tilePlan gives them with four pedals: an
 *                           AM4's own full preset, as it always was.
 *
 * An iPad's and a tablet's only. A screen with a fold down it keeps
 * tilePlan `seam`, and a row under STEADY_LEAST (either half of a fold)
 * keeps tilePlan, as it was. So does a chain too long to fit under them.
 */
/** The least row the scenes hold still in: every half of an iPad, and neither half of a fold. */
export const STEADY_LEAST = 440
/** All the scenes in one row only where each is at least this wide: room for a name of two words. */
export const ONE_ROW_LEAST = 100
/** How much wider than tall the room has to be for that row: an iPad on its side, never one held upright with a note up. */
const ON_ITS_SIDE = 1.25
/** As many scenes as an AM4 has: these keep the arrangement they have over (or beside) four pedals. */
const FEW_SCENES = 4

/** Where the scenes are and how big, from the screen alone; null where nothing steady fits. */
function steadyScenes({ width, room, scenes, gap, head, between, beside }) {
  if (scenes <= FEW_SCENES) {
    const full = tilePlan({ width, room, scenes, pedals: FEW_SCENES, gap, head, between, beside })
    return full && !full.scrolls ? { beside: full.beside, cols: full.sceneCols, scene: full.scene, chainCols: full.chainCols, pedal: full.pedal } : null
  }
  const across = (cols) => (width - (cols - 1) * gap) / cols
  const cols = width > ON_ITS_SIDE * room && across(scenes) >= ONE_ROW_LEAST ? scenes : Math.ceil(scenes / 2)
  const rows = Math.ceil(scenes / cols)
  const under = rows === 1 ? 2 : 3
  const share = (room - 2 * head - between - (rows + under - 2) * gap) / (rows + under)
  const wide = Math.floor(across(cols))
  if (wide < SQUARE_LEAST) return null
  const size = tile(wide, Math.max(SQUARE_LEAST, Math.min(share, wide)))
  return { beside: false, cols, scene: { wide: size.wide, high: size.high }, chainCols: 0, pedal: NONE }
}

/** `pedals` pedals in `width` by `room` points: as close to square as filling them allows, or null when they do not fit. */
function pedalsIn({ width, room, pedals, gap }) {
  let best = null
  for (let cols = 1; cols <= pedals; cols++) {
    const rows = Math.ceil(pedals / cols)
    const t = tile((width - (cols - 1) * gap) / cols, (room - (rows - 1) * gap) / rows)
    if (t.wide < SQUARE_LEAST || t.high < SQUARE_LEAST) continue
    const cost = Math.abs(Math.log(t.wide / t.high)) + (EMPTY_COSTS * (cols * rows - pedals)) / (cols * rows) + (t.open > 0 ? CAPPED_COSTS + t.open : 0)
    if (!best || cost < best.cost - 1e-9) best = { cols, cost, size: { wide: t.wide, high: t.high }, capped: t.open > 0 }
  }
  return best
}

/**
 * The tiles with the scenes held still. `ask` is tilePlan's own, and `full`
 * the whole room under the scenes' heading where `room` has the chain's
 * empty half taken out of it. The answer has tilePlan's shape.
 */
export function steadyPlan(ask = {}) {
  const { width = 0, room = 0, full = room, scenes = 0, pedals = 0, gap = 8, head = 26, between = 16, beside = 24, chainHead = head, chainFoot = 0 } = ask
  const s = whole(scenes)
  const p = whole(pedals)
  const w = pts(width)
  if (!s || w < STEADY_LEAST || !pts(room)) return tilePlan(ask)
  const at = steadyScenes({ width: w, room: pts(full), scenes: s, gap, head, between, beside })
  if (!at) return tilePlan(ask)
  const plan = (scene, best) => ({ beside: at.beside, sceneCols: at.cols, chainCols: best ? best.cols : at.chainCols, scene, pedal: best ? best.size : at.pedal, capped: best ? best.capped : false, scrolls: false })
  if (!p) return plan(at.scene, null)
  const round = pts(chainHead) + pts(chainFoot)
  const under = (high) => {
    if (at.beside) return pedalsIn({ width: w - beside - gridWide(at.cols, at.scene.wide, gap), room: pts(room) - round, pedals: p, gap })
    const over = head + gridTall(Math.ceil(s / at.cols), high, gap) + between
    return pedalsIn({ width: w, room: pts(room) - over - round, pedals: p, gap })
  }
  const best = under(at.scene.high)
  if (best) return plan(at.scene, best)
  /* A chain too long for that: the scenes in their places at their least height, before anything else moves. */
  const low = at.beside ? null : under(SQUARE_LEAST)
  if (low) return plan({ wide: Math.min(at.scene.wide, ASPECT_MOST * SQUARE_LEAST), high: SQUARE_LEAST }, low)
  return tilePlan(ask)
}

/** The least a tile's side may be in one half of the iPhone Duo held upright: a long chain, small, before the page scrolls. */
export const HALF_LEAST = 52
/** And the least a scene's width there with the pedals beside it: under it a word of its name is cut in two. */
export const HALF_SCENE = 70

/**
 * The tiles in one half of the iPhone Duo held upright (screens/Stage
 * `stacked`): as wide as a small iPad and about 270 points tall. An iPad's
 * own shape, the scenes on the left and the pedals on the right, wherever
 * that leaves a scene room for its name; with a long chain (sixteen pedals)
 * the scenes in one row over the pedals, unless only the first fits without
 * a scroll. `ask` is tilePlan's own.
 */
export function halfPlan(ask) {
  const beside = tilePlan({ ...ask, least: HALF_LEAST, besideOnly: true })
  if (beside?.beside && beside.scene.wide >= HALF_SCENE) return beside
  const over = tilePlan({ ...ask, least: HALF_LEAST, stacked: true })
  return over?.scrolls && beside && !beside.scrolls ? beside : over
}

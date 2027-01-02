/* React Native for scripts/phone-in-browser/picture.mjs: react-native-web, as an iPhone, with what it leaves out of Text put in. */
import * as RN from 'rnw'
import React from 'react'

const SCALE = Number(new URLSearchParams(location.search).get('scale') || 1)
const Inside = React.createContext(false)

/* The system's text size on every Text that allows it, words that shrink to fit, and the lines a Text laid out (the app measures names with them). */
export const Text = React.forwardRef(function Text({ allowFontScaling = true, adjustsFontSizeToFit, minimumFontScale, maxFontSizeMultiplier, onTextLayout, ellipsizeMode, style, ...rest }, ref) {
  const inside = React.useContext(Inside)
  const own = React.useRef(null)
  const asked = RN.StyleSheet.flatten(style) || {}
  const by = allowFontScaling ? Math.min(SCALE, maxFontSizeMultiplier || SCALE) : 1
  const out = { ...asked }
  if (asked.fontSize || !inside) out.fontSize = (asked.fontSize || 14) * by
  if (asked.lineHeight) out.lineHeight = asked.lineHeight * by
  /* One line reaching into its button's side padding (Press `under`): the web holds it to the padding's width, which a phone does not, and drew it short and to the left. */
  if (asked.marginHorizontal < 0) out.maxWidth = 'none'
  React.useLayoutEffect(() => {
    const el = own.current
    if (!el || !adjustsFontSizeToFit || !rest.numberOfLines) return
    /* Two lines or more shrink until they hold all of it, as on a phone: the clamped box is shorter than what is in it until then. */
    const over = () => (rest.numberOfLines === 1 ? el.scrollWidth > el.clientWidth + 1 : el.scrollHeight > el.clientHeight + 1)
    let size = out.fontSize
    el.style.fontSize = `${size}px`
    while (over() && size > out.fontSize * (minimumFontScale || 0.5)) el.style.fontSize = `${(size -= 0.5)}px`
  })
  React.useLayoutEffect(() => {
    const el = own.current
    if (!el || !onTextLayout) return
    const css = getComputedStyle(el)
    const pen = (window.pen ||= document.createElement('canvas').getContext('2d'))
    pen.font = `${css.fontWeight} ${css.fontSize} Inter, system-ui, sans-serif`
    const wide = (t) => pen.measureText(t).width + (parseFloat(css.letterSpacing) || 0) * t.length
    const most = el.clientWidth + 0.5
    const lines = []
    for (const para of String(el.textContent).split('\n')) {
      let line = ''
      for (const word of para.split(' ')) {
        /* A word wider than the box is broken where it ends, as a phone breaks it. */
        const parts = ['']
        for (const ch of word) wide(parts.at(-1) + ch) > most && parts.at(-1) ? parts.push(ch) : (parts[parts.length - 1] += ch)
        for (const part of parts) {
          const next = line ? `${line} ${part}` : part
          if (line && wide(next) > most) {
            lines.push(line)
            line = part
          } else line = next
        }
      }
      lines.push(line)
    }
    const key = `${lines.join('|')}${out.fontSize}@${el.clientWidth}`
    if (el.said === key) return
    el.said = key
    onTextLayout({ nativeEvent: { lines: lines.map((text) => ({ text, width: wide(text), height: out.lineHeight || out.fontSize * 1.21 })) } })
  })
  const keep = (el) => {
    own.current = el
    if (typeof ref === 'function') ref(el)
    else if (ref) ref.current = el
  }
  return (
    <Inside.Provider value={true}>
      <RN.Text {...rest} ref={keep} style={out} />
    </Inside.Provider>
  )
})

export const Platform = { ...RN.Platform, OS: 'ios', isPad: false, Version: '27.2', select: (o) => o.ios ?? o.native ?? o.default }
export const PixelRatio = { get: () => 3, getFontScale: () => SCALE, getPixelSizeForLayoutSize: (n) => n * 3, roundToNearestPixel: (n) => Math.round(n * 3) / 3 }
export const useWindowDimensions = () => ({ ...RN.useWindowDimensions(), fontScale: SCALE })
export const Alert = { alert: (...said) => console.log('ALERT', JSON.stringify(said.slice(0, 2))) }
export const Keyboard = { ...RN.Keyboard, addListener: () => ({ remove() {} }) }
export const NativeModules = {}
export const RefreshControl = () => null
export const InputAccessoryView = () => null
export const requireNativeComponent = () => RN.View
export const TurboModuleRegistry = { get: () => null }
export const Settings = { get: () => null, set() {} }
export * from 'rnw'

/* The packages the phone app asks for, as scripts/phone-in-browser/picture.mjs hands them over: the few that draw or keep something, and for every other a thing that answers anything and does nothing. */
const React = require('react')
const { View } = require('rnw')

const ask = new URLSearchParams(location.search)
const edge = (name, usual) => Number(ask.get(name) ?? usual)
/* The clock's row and the home bar of a Duo held upright, unless the query says. */
const insets = { top: edge('top', 82), bottom: edge('bottom', 34), left: edge('left', 0), right: edge('right', 0) }
const optional = (name) => window.NATIVE?.[name] || null

const known = {
  'react-native-safe-area-context': {
    SafeAreaProvider: ({ children }) => <View style={{ flex: 1 }}>{children}</View>,
    SafeAreaView: ({ children, style }) => <View style={[style, { paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }]}>{children}</View>,
    useSafeAreaInsets: () => insets,
    SafeAreaInsetsContext: React.createContext(insets),
    initialWindowMetrics: null
  },
  '@react-native-async-storage/async-storage': {
    __esModule: true,
    default: {
      getItem: async (k) => localStorage.getItem(k),
      setItem: async (k, v) => localStorage.setItem(k, v),
      removeItem: async (k) => localStorage.removeItem(k),
      getAllKeys: async () => Object.keys(localStorage),
      multiGet: async (ks) => ks.map((k) => [k, localStorage.getItem(k)]),
      multiSet: async () => {},
      multiRemove: async () => {}
    }
  },
  expo: { requireOptionalNativeModule: optional, registerRootComponent() {} },
  'expo-modules-core': { requireOptionalNativeModule: optional },
  'expo-blur': { BlurView: ({ children, style }) => <View style={style}>{children}</View> },
  'expo-constants': { __esModule: true, default: { expoConfig: { version: '3.0.0', extra: {} }, nativeAppVersion: '3.0.0' } },
  'expo-keep-awake': { useKeepAwake() {}, activateKeepAwakeAsync: async () => {}, deactivateKeepAwake() {} },
  'expo-status-bar': { StatusBar: () => null },
  'expo-updates': { isEnabled: false, checkForUpdateAsync: async () => ({ isAvailable: false }), addListener: () => ({ remove() {} }) }
}

const anything = () =>
  new Proxy(function () {}, {
    get: (_, k) => (k === 'then' ? undefined : k === Symbol.toPrimitive ? () => '' : k === '__esModule' ? true : anything()),
    apply: () => anything(),
    construct: () => ({})
  })
/* Behind an empty object, where the bundler looks for a name it was not given. */
const ghost = new Proxy({}, { get: (_, k) => (k === 'then' ? undefined : k === '__esModule' ? true : anything()), has: () => true })

exports.stub = (name) => known[name] || Object.create(ghost)

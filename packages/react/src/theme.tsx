import { ConfigContext, development } from './appearance'
import {
  preferences,
  defaults,
  foreground,
  type Preference,
  inspectConfig,
  parseConfig,
  type PrismConfig,
  type Variables,
} from '@crackrammer/prism-design-tokens'
export {
  inspectConfig,
  parseConfig,
  fields,
  palette,
  resolveColor,
  isHexColor,
  type Color,
  type ColorPair,
  family,
  builtins,
  baseline,
  type Visual,
  type ComponentName,
  type PrismConfig,
  type Variables,
} from '@crackrammer/prism-design-tokens'
export type { Appearance } from './appearance'
import { sharedContext } from './context'
import { LocaleProvider, type LocaleProps } from './locale'
import {
  useMemo,
  useContext,
  useRef,
  useState,
  useEffect,
  type CSSProperties,
  type ReactNode,
} from 'react'
export { defaults, preferences, type Preference } from '@crackrammer/prism-design-tokens'
export type PreferenceStore = {
  read(): unknown | Promise<unknown>
  write(p: Preference): void | Promise<void>
}
export const browserStore = (key = 'pd-preferences'): PreferenceStore => ({
  read: () => JSON.parse(localStorage.getItem(key) ?? 'null'),
  write: (p) => localStorage.setItem(key, JSON.stringify(p)),
})
export function readPreferencesCookie(header: string, key = 'pd-preferences') {
  const raw = header
    .split(';')
    .map((x) => x.trim())
    .find((x) => x.startsWith(key + '='))
  if (!raw) return undefined
  try {
    return preferences(JSON.parse(decodeURIComponent(raw.slice(key.length + 1))))
  } catch {
    return undefined
  }
}
export function cookieStore(key = 'pd-preferences'): PreferenceStore {
  if (!/^[a-zA-Z0-9_-]+$/.test(key)) throw Error('Invalid preference key')
  return {
    read: () => readPreferencesCookie(document.cookie, key),
    write: (value) => {
      document.cookie =
        key +
        '=' +
        encodeURIComponent(JSON.stringify(preferences(value))) +
        '; Path=/; SameSite=Lax; Max-Age=31536000'
    },
  }
}
const Context = sharedContext('theme', defaults)
export const useTheme = () => useContext(Context)
export function usePreferences(
  store?: PreferenceStore,
  initial: Preference = defaults,
  allow?: readonly (keyof Preference)[],
) {
  const allowed = allow?.join(',')
  const [value, set] = useState(() => preferences(initial)),
    [error, setError] = useState<unknown>(),
    generation = useRef(0),
    queue = useRef(Promise.resolve())
  useEffect(() => {
    set((current) => preferences(current, initial, allow))
    if (!store) return
    const current = generation.current
    let cancelled = false
    Promise.resolve()
      .then(() => store.read())
      .then((v) => {
        if (!cancelled && generation.current === current && v) set(preferences(v, initial, allow))
      })
      .catch((e) => {
        if (!cancelled) setError(e)
      })
    return () => {
      cancelled = true
    }
  }, [store, allowed])
  async function update(next: Preference) {
    const id = ++generation.current
    setError(undefined)
    next = preferences(next, initial, allow)
    set(next)
    if (store)
      queue.current = queue.current
        .then(() => store.write(next))
        .catch((e) => {
          if (generation.current === id) setError(e)
        })
  }
  return { value, update, error }
}

const fonts = {
  sans: 'system-ui, sans-serif',
  serif: 'Georgia, "Songti SC", serif',
  mono: 'ui-monospace, monospace',
}
function variables(v: Variables, p: Preference) {
  const vars: Record<string, string> = {}
  for (const mode of ['light', 'dark'] as const) {
    for (const [name, color] of Object.entries(v[mode] ?? {})) vars['--pd-' + mode + '-' + name] = color
    const accent = p.accent ?? v[mode]?.accent
    if (accent) {
      vars['--pd-' + mode + '-accent'] = accent
      vars['--pd-' + mode + '-on-accent'] = foreground(accent)
    }
  }
  const metrics = {
    radius: v.radius,
    'font-size': p.fontSize ?? v.fontSize,
    height: v.height,
    spacing: v.gap,
  }
  for (const [name, n] of Object.entries(metrics))
    if (n !== undefined) vars['--pd-base-' + name] = n + 'px'
  if (v.font) vars['--pd-family'] = fonts[v.font]
  if (v.weight) vars['--pd-weight'] = String(v.weight)
  if (v.duration !== undefined) vars['--pd-duration'] = v.duration + 'ms'
  return vars
}
export function PrismProvider({
  locale,
  messages,
  children,
  config,
  className,
  style,
  ...p
}: Partial<Preference> &
  LocaleProps & {
    children: ReactNode
    config?: PrismConfig
    className?: string
    style?: CSSProperties
  }) {
  const parent = useTheme(),
    inherited = useContext(ConfigContext)
  const value = preferences(p, parent)
  const current = useMemo(
    () =>
      config === undefined
        ? inherited
        : development
          ? parseConfig(config)
          : inspectConfig(config).config,
    [config, inherited],
  )
  return (
    <LocaleProvider locale={locale} messages={messages}>
      <Context.Provider value={value}>
        <ConfigContext.Provider value={current}>
          <div
            data-pd-root=""
            data-pd-mode={value.mode}
            data-pd-density={value.density}
            data-pd-motion={value.motion}
            style={{ ...variables(current.variables ?? {}, value), ...style } as CSSProperties}
            className={className}
          >
            {children}
          </div>
        </ConfigContext.Provider>
      </Context.Provider>
    </LocaleProvider>
  )
}

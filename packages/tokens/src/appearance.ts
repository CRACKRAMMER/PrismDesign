// The editor, CLI and components all consume the same set of visual fields.
const common = {
  size: ['small', 'medium', 'large'],
  shape: ['default', 'square', 'round'],
  shadow: ['none', 'soft', 'raised', 'print'],
  surface: ['opaque', 'glass'],
} as const
export type ColorPair = { light: string; dark: string }
export const palette = {
  red: { light: '#c32742', dark: '#ff92a3' },
  orange: { light: '#b74d00', dark: '#ffad73' },
  gold: { light: '#936000', dark: '#ffcf66' },
  green: { light: '#087552', dark: '#67deb2' },
  cyan: { light: '#007584', dark: '#5cdae7' },
  blue: { light: '#195bc6', dark: '#89baff' },
  indigo: { light: '#4842c6', dark: '#aaa7ff' },
  purple: { light: '#7c3aed', dark: '#c7a6ff' },
  magenta: { light: '#ad287e', dark: '#ff9ad7' },
  gray: { light: '#505b72', dark: '#bdc7df' },
} as const satisfies Record<string, ColorPair>
const color = [
  'default',
  'primary',
  'danger',
  'success',
  'warning',
  ...(Object.keys(palette) as (keyof typeof palette)[]),
] as const
declare global {
  interface PrismDesignColors {}
}
export type Color = (typeof color)[number] | `#${string}` | Extract<keyof PrismDesignColors, string>
export const isHexColor = (v: unknown): v is `#${string}` =>
  typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
export function resolveColor(value: string, colors?: Record<string, ColorPair>): ColorPair | undefined {
  if (isHexColor(value)) return { light: value, dark: value }
  if (Object.hasOwn(palette, value)) return palette[value as keyof typeof palette]
  if (colors && Object.hasOwn(colors, value)) return colors[value]
}

const field = { ...common, variant: ['outlined', 'filled', 'underline'] } as const
const mark = { size: common.size, color } as const
const frame = { shadow: common.shadow, shape: common.shape } as const
const action = {
  ...common,
  color,
  variant: ['solid', 'outlined', 'dashed', 'filled', 'text', 'link'],
  effect: ['press', 'lift', 'none'],
} as const
const families = {
  iconAction: { ...action, iconPlacement: ['start', 'end'] },
  text: { color, weight: ['regular', 'medium', 'bold'] },
  chip: { ...mark, shape: common.shape, variant: ['filled', 'outlined', 'solid'] },
  media: frame,
  frame: { shadow: common.shadow, variant: ['plain', 'outlined'] },
  layout: { spacing: ['default', 'compact', 'loose', 'none'] },
  line: { color, variant: ['solid', 'dashed', 'dotted'] },
  box: {
    ...frame,
    variant: ['plain', 'outlined', 'filled'],
    inset: ['default', 'none', 'small', 'medium', 'large'],
  },
  menu: { size: common.size, shape: common.shape, variant: ['filled', 'solid', 'underline'] },
  field,
  choice: { ...mark, shape: common.shape },
  mark,
  track: { ...mark, shape: common.shape },
  card: { ...common, variant: ['outlined', 'plain'] },
  modal: common,
  popup: common,
  upload: { ...common, color, variant: ['outlined', 'solid', 'dashed', 'filled'] },
  table: { size: common.size, variant: ['plain', 'striped', 'outlined'], shape: common.shape },
  stamp: { color, intensity: ['subtle', 'medium', 'strong'] },
} as const
export const family = {
  Button: 'iconAction',
  Icon: 'text',
  Link: 'text',
  Typography: 'text',
  Flex: 'layout',
  Grid: 'layout',
  Divider: 'line',
  Splitter: 'line',
  Container: 'box',
  ScrollArea: 'box',
  AppShell: 'layout',
  Menu: 'menu',
  CommandPalette: 'modal',
  Tabs: 'menu',
  Breadcrumb: 'layout',
  Pagination: 'layout',
  Steps: 'menu',
  Dropdown: 'popup',
  SpeedDial: 'layout',
  Form: 'layout',
  Input: 'field',
  Textarea: 'field',
  Mentions: 'field',
  Upload: 'upload',
  Checkbox: 'choice',
  Radio: 'mark',
  Switch: 'choice',
  Slider: 'mark',
  Segmented: 'menu',
  Rating: 'menu',
  Select: 'field',
  Combobox: 'field',
  TreeSelect: 'field',
  Transfer: 'layout',
  Cascader: 'layout',
  ColorPicker: 'field',
  Calendar: 'box',
  DatePicker: 'field',
  TimePicker: 'field',
  Avatar: 'media',
  Tag: 'chip',
  Card: 'card',
  Image: 'media',
  Table: 'table',
  Tree: 'box',
  List: 'box',
  VirtualList: 'box',
  InfiniteScroll: 'layout',
  Collapse: 'box',
  Descriptions: 'box',
  Carousel: 'box',
  QRCode: 'frame',
  CodeBlock: 'card',
  DiffViewer: 'card',
  Watermark: 'stamp',
  Dialog: 'modal',
  Popover: 'popup',
  Tooltip: 'popup',
  Toast: 'card',
  Spinner: 'mark',
  Progress: 'track',
  Skeleton: 'track',
  Empty: 'box',
} as const
export type ComponentName = keyof typeof family
function perComponent<T>(fn: (name: ComponentName) => T) {
  return Object.fromEntries((Object.keys(family) as ComponentName[]).map((name) => [name, fn(name)]))
}
export const fields = perComponent((name) => families[family[name]]) as {
  readonly [C in ComponentName]: (typeof families)[(typeof family)[C]]
}
export type Visual<C extends ComponentName> = {
  [K in keyof (typeof fields)[C]]?: K extends 'color'
    ? Color
    : (typeof fields)[C][K] extends readonly (infer V)[]
      ? V
      : never
}

const shortcuts = {
  primary: { color: 'primary', variant: 'solid' },
  secondary: { color: 'default', variant: 'outlined' },
  danger: { color: 'danger', variant: 'solid' },
} as const satisfies Record<string, Visual<'Button'>>
export const builtins = {
  ...(perComponent(() => ({})) as Record<ComponentName, {}>),
  Button: shortcuts,
}
const defaultsByField = {
  size: 'medium',
  color: 'default',
  shape: 'default',
  surface: 'opaque',
  shadow: 'none',
  effect: 'press',
  iconPlacement: 'start',
}
const overrides = {
  Button: { variant: 'outlined' },
  Link: { color: 'primary' },
  Checkbox: { color: 'primary' },
  Radio: { color: 'primary' },
  Switch: { color: 'primary', shape: 'round' },
  Progress: { color: 'primary' },
  Slider: { color: 'primary' },
  Spinner: { color: 'primary' },
  Avatar: { shape: 'round' },
  Tag: { shape: 'round', color: 'primary' },
  Tabs: { variant: 'solid' },
  Rating: { variant: 'solid' },
  Watermark: { intensity: 'medium' },
} as const satisfies { [C in ComponentName]?: Visual<C> }
export const baseline = perComponent((name) => {
  const result: Record<string, string> = {}
  for (const [key, options] of Object.entries(fields[name]) as [string, readonly string[]][]) {
    const value = defaultsByField[key as keyof typeof defaultsByField]
    result[key] = options.includes(value) ? value : options[0]
  }
  if (family[name] === 'modal' || family[name] === 'popup') result.shadow = 'raised'
  return Object.assign(result, (overrides as Partial<Record<ComponentName, object>>)[name])
}) as { [C in ComponentName]: Required<Visual<C>> }
export const paletteKeys = ['accent', 'canvas', 'surface', 'text', 'muted', 'border'] as const
type Palette = Partial<Record<(typeof paletteKeys)[number], string>>
const ranges = {
  radius: [0, 32],
  fontSize: [10, 28],
  height: [24, 64],
  gap: [0, 40],
  duration: [0, 800],
  weight: [400, 800],
}
export type Variables = Partial<Record<keyof typeof ranges, number>> & {
  light?: Palette
  dark?: Palette
  font?: 'sans' | 'serif' | 'mono'
}
export type PrismConfig = {
  version: 1
  variables?: Variables
  colors?: Record<string, ColorPair>
  components?: {
    [C in ComponentName]?: { defaults?: Visual<C>; presets?: Record<string, Visual<C>> }
  }
}
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
export function inspectConfig(raw: unknown) {
  const errors: string[] = []
  const config: PrismConfig = { version: 1 }
  const fail = (path: string) => {
    errors.push(path)
  }
  function visit(value: unknown, path: string, fn: (key: string, v: unknown, p: string) => void) {
    if (!object(value)) return fail(path)
    for (const [k, v] of Object.entries(value)) fn(k, v, path ? path + '.' + k : k)
  }
  if (!object(raw) || raw.version !== 1)
    return { config, errors: ['version: expected prism.json version 1'] }
  // Validate the palette before its users, independent of JSON key order.
  if (Object.hasOwn(raw, 'colors')) {
    const colors: Record<string, ColorPair> = {}
    visit(raw.colors, 'colors', (name, value, path) => {
      if (
        !/^[a-zA-Z][\w-]{0,63}$/.test(name) ||
        name in colors ||
        color.some((c) => c === name) ||
        !object(value)
      )
        return fail(path)
      if (!isHexColor(value.light)) fail(path + '.light')
      if (!isHexColor(value.dark)) fail(path + '.dark')
      for (const key of Object.keys(value)) if (!['light', 'dark'].includes(key)) fail(path + '.' + key)
      if (isHexColor(value.light) && isHexColor(value.dark))
        colors[name] = { light: value.light, dark: value.dark }
    })
    config.colors = colors
  }
  visit(raw, '', (k, v, path) => {
    if (k === 'colors') return
    if (k === 'version') return
    if (k === 'variables') {
      const result: Record<string, unknown> = {}
      visit(v, path, (name, val, p) => {
        if (name === 'light' || name === 'dark') {
          const colors: Record<string, string> = {}
          visit(val, p, (key, c, at) => {
            if (
              (paletteKeys as readonly string[]).includes(key) &&
              typeof c === 'string' &&
              /^#[a-f0-9]{6}$/i.test(c)
            )
              colors[key] = c
            else fail(at)
          })
          result[name] = colors
        } else if (name === 'font' && typeof val === 'string' && ['sans', 'serif', 'mono'].includes(val))
          result[name] = val
        else if (Object.hasOwn(ranges, name)) {
          const [min, max] = ranges[name as keyof typeof ranges]
          if (typeof val === 'number' && Number.isInteger(val) && val >= min && val <= max)
            result[name] = val
          else fail(p)
        } else fail(p)
      })
      config.variables = result
    } else if (k === 'components') {
      const parts: NonNullable<PrismConfig['components']> = {}
      visit(v, path, (name, part, p) => {
        if (!Object.hasOwn(fields, name)) return fail(p)
        const id = name as ComponentName
        const props: Record<string, readonly string[]> = fields[id]
        function visual(v: unknown, p: string) {
          const result: Record<string, string> = {}
          visit(v, p, (k, val, at) => {
            if (
              Object.hasOwn(props, k) &&
              typeof val === 'string' &&
              (props[k].includes(val) || (k === 'color' && resolveColor(val, config.colors)))
            )
              result[k] = val
            else fail(at)
          })
          return result
        }
        const section: Record<string, unknown> = {}
        visit(part, p, (key, data, at) => {
          if (key === 'defaults') section.defaults = visual(data, at)
          else if (key === 'presets') {
            const presets: Record<string, unknown> = {}
            visit(data, at, (n, item, loc) => {
              if (!/^[a-zA-Z][\w-]{0,63}$/.test(n) || n in builtins[id]) return fail(loc)
              presets[n] = visual(item, loc)
            })
            section.presets = presets
          } else fail(at)
        })
        parts[id] = section
      })
      config.components = parts
    } else fail(path)
  })
  return { config, errors }
}
export function parseConfig(raw: unknown): PrismConfig {
  const { config, errors } = inspectConfig(raw)
  if (errors.length) throw Error('Invalid prism.json: ' + errors.join(', '))
  return config
}

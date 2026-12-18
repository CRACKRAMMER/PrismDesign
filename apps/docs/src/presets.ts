import {
  family,
  type ComponentName,
  parseConfig,
  type PrismConfig,
  type Variables,
  type Visual,
} from '@crackrammer/prism-design-react'
import themes from '../../../packages/tokens/src/themes.json'

function palette(line: string) {
  const [accent, , canvas, surface, text, muted, border] = line.split(' ').map((c) => '#' + c)
  return { accent, canvas, surface, text, muted, border }
}
export const titles = {
  core: 'Core',
  glass: 'Glass',
  material: 'Material',
  fluent: 'Fluent',
  paper: 'Paper',
  mono: 'Mono',
}
export type StyleName = keyof typeof titles
export const styles = Object.keys(titles) as StyleName[]
function create(
  name: StyleName,
  variables: Variables,
  button: Visual<'Button'>,
  input: Visual<'Input'>,
  card: Visual<'Card'>,
  checkbox: Visual<'Checkbox'> = {},
): PrismConfig {
  const [radius, light, dark] = themes[name]
  // Reuse the same visual vocabulary across related parts, without coupling
  // the components at runtime. Only persist actual overrides.
  const { variant: __, ...panel } = card
  const shared: Record<(typeof family)[ComponentName], object> = {
    iconAction: button,
    text: {
      weight:
        name === 'material' ? 'bold' : name === 'fluent' || name === 'glass' ? 'medium' : undefined,
    },
    line: { variant: name === 'paper' ? 'dashed' : name === 'mono' ? 'dotted' : undefined },
    layout: {
      spacing:
        name === 'mono' || name === 'fluent' ? 'compact' : name === 'material' ? 'loose' : undefined,
    },
    frame: {
      shadow: card.shadow,
      variant: name === 'paper' || name === 'mono' ? 'outlined' : undefined,
    },
    mark: {
      size: name === 'material' ? 'large' : name === 'mono' ? 'small' : undefined,
      color: checkbox.color,
    },
    stamp: {
      intensity:
        name === 'paper' || name === 'glass' ? 'subtle' : name === 'mono' ? 'strong' : undefined,
    },
    field: input,
    card,
    modal: panel,
    popup: panel,
    choice: checkbox,
    menu: {
      shape: button.shape,
      variant:
        name === 'material' ? 'solid' : name === 'paper' || name === 'mono' ? 'underline' : undefined,
    },
    chip: { shape: checkbox.shape, variant: name === 'paper' ? 'outlined' : undefined },
    table: {
      shape: card.shape,
      variant: name === 'fluent' ? 'striped' : name === 'paper' ? 'outlined' : undefined,
    },
    track: { shape: checkbox.shape },
    media: { shadow: card.shadow, shape: card.shape },
    box: {
      shape: card.shape,
      variant: name === 'paper' ? 'outlined' : name === 'glass' ? 'filled' : undefined,
    },
    upload: { shape: button.shape, shadow: button.shadow, surface: button.surface },
  }
  const components = Object.fromEntries(
    (Object.keys(family) as ComponentName[]).flatMap((id) => {
      const defaults = Object.fromEntries(
        Object.entries(shared[family[id]] ?? {}).filter(([, v]) => v !== undefined),
      )
      return Object.keys(defaults).length ? [[id, { defaults }]] : []
    }),
  )
  return parseConfig({
    version: 1,
    variables: { radius, light: palette(String(light)), dark: palette(String(dark)), ...variables },
    components,
  })
}
export const presets = {
  core: create(
    'core',
    { font: 'sans', weight: 550, height: 36, gap: 12, fontSize: 14, duration: 150 },
    { shadow: 'soft' },
    {},
    { shadow: 'soft' },
  ),
  glass: create(
    'glass',
    { font: 'sans', weight: 550, height: 40, gap: 14, fontSize: 14, duration: 200 },
    { surface: 'glass', shadow: 'raised', effect: 'lift' },
    { surface: 'glass' },
    { surface: 'glass', shadow: 'raised' },
    { shape: 'round' },
  ),
  material: create(
    'material',
    { font: 'sans', weight: 600, height: 42, gap: 16, fontSize: 15, duration: 220 },
    { shape: 'round', shadow: 'raised', variant: 'filled', color: 'primary' },
    { variant: 'underline' },
    { variant: 'plain', shape: 'round' },
  ),
  fluent: create(
    'fluent',
    { font: 'sans', weight: 500, height: 34, gap: 10, fontSize: 14, duration: 120 },
    { shadow: 'soft', effect: 'lift' },
    { shadow: 'soft' },
    { shadow: 'soft', variant: 'plain' },
  ),
  paper: create(
    'paper',
    { font: 'serif', weight: 600, height: 38, gap: 14, fontSize: 16, duration: 160 },
    { shadow: 'print', variant: 'dashed' },
    { variant: 'filled' },
    { shadow: 'print' },
    { shape: 'square' },
  ),
  mono: create(
    'mono',
    { font: 'mono', weight: 500, height: 32, gap: 8, fontSize: 13, duration: 0 },
    { shape: 'square', effect: 'none', variant: 'solid' },
    { shape: 'square' },
    { shape: 'square' },
    { shape: 'square', color: 'default' },
  ),
}

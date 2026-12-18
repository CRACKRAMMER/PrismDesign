export * from './appearance'
export type Preference = {
  fontSize?: number
  mode: 'light' | 'dark' | 'system'
  density: 'compact' | 'default' | 'comfortable'
  accent?: string
  motion: 'full' | 'reduced' | 'system'
}
export const defaults: Preference = {
  mode: 'system',
  density: 'default',
  motion: 'system',
}
export function preferences(
  data: unknown,
  parent = defaults,
  allow?: readonly (keyof Preference)[],
): Preference {
  const raw = (data && typeof data === 'object' ? data : {}) as Partial<Preference>
  const v = allow ? (Object.fromEntries(allow.map((k) => [k, raw[k]])) as Partial<Preference>) : raw
  const options = {
    mode: ['light', 'dark', 'system'],
    density: ['compact', 'default', 'comfortable'],
    motion: ['full', 'reduced', 'system'],
  }
  const value: Preference = { mode: parent.mode, density: parent.density, motion: parent.motion }
  if (parent.accent !== undefined) value.accent = parent.accent
  if (parent.fontSize !== undefined) value.fontSize = parent.fontSize
  for (const k of Object.keys(options) as (keyof typeof options)[])
    if ((options[k] as readonly unknown[]).includes(v[k])) Object.assign(value, { [k]: v[k] })
  if (v.accent === '') delete value.accent
  else if (typeof v.accent === 'string' && /^#[a-f0-9]{6}$/i.test(v.accent)) value.accent = v.accent
  if (
    typeof v.fontSize === 'number' &&
    Number.isInteger(v.fontSize) &&
    v.fontSize >= 10 &&
    v.fontSize <= 28
  )
    value.fontSize = v.fontSize
  return value
}
export function foreground(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000000' : '#ffffff'
}

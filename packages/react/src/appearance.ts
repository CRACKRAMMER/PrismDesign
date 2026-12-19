import { useContext, createElement, type ComponentType } from 'react'
import {
  family,
  resolveColor,
  foreground,
  baseline,
  builtins,
  fields,
  type ComponentName,
  type Visual,
  type PrismConfig,
} from '@crackrammer/prism-design-tokens'
import { sharedContext } from './context'

declare global {
  // Augmented by prism-design sync in the consuming project's src directory.
  interface PrismDesignPresets {}
}
type Preset<C extends ComponentName> = Extract<
  keyof (typeof builtins)[C] | (C extends keyof PrismDesignPresets ? PrismDesignPresets[C] : never),
  string
>
export type Appearance<C extends ComponentName> = Visual<C> & { preset?: Preset<C> }
export const ConfigContext = sharedContext<PrismConfig>('appearance', { version: 1 })
declare const process: { env: { NODE_ENV?: string } }
export const development =
  (typeof process !== 'undefined' && !!process.env && process.env.NODE_ENV === 'development') ||
  (import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV === true

export function useAppearance<C extends ComponentName, P extends object>(
  id: C,
  props: P,
  internal = false,
) {
  const config = useContext(ConfigContext)
  const section = config.components?.[id]
  const rest = { ...props } as Record<string, unknown>
  const name = rest.preset
  delete rest.preset
  const attrs: Skin = { 'data-pd-component': id, 'data-pd-kind': family[id] }
  if (!['Button', 'Checkbox', 'Input', 'Card', 'Select'].includes(id))
    attrs['data-slot'] = id.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
  const presets: Record<string, unknown> = builtins[id]
  const custom: Record<string, unknown> = section?.presets ?? {}
  let selected
  if (typeof name === 'string') {
    selected = Object.hasOwn(presets, name)
      ? presets[name]
      : Object.hasOwn(custom, name)
        ? custom[name]
        : undefined
    if (selected) attrs['data-preset'] = name
    else if (development) throw Error('Unknown ' + id + ' preset: ' + name)
  }
  const values: Record<string, string> = {}
  Object.assign(values, baseline[id], internal ? undefined : section?.defaults, selected)
  for (const [key, options] of Object.entries(fields[id]) as [string, readonly string[]][]) {
    const val = rest[key]
    delete rest[key]
    if (
      typeof val === 'string' &&
      (options.includes(val) || (key === 'color' && resolveColor(val, config.colors)))
    )
      values[key] = val
    else if (val !== undefined && development) throw Error('Invalid ' + id + '.' + key)
    attrs[`data-${key.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}`] = values[key]
  }
  const pair = values.color && resolveColor(values.color, config.colors)
  if (pair) {
    const themed = (light: string, dark: string) =>
      light === dark ? light : 'light-dark(' + light + ', ' + dark + ')'
    attrs.style = {
      '--pd-control-ink': themed(pair.light, pair.dark),
      '--pd-control-contrast': themed(foreground(pair.light), foreground(pair.dark)),
    }
    // Upload styles its visible trigger, leaving the caller's input styles intact.
    if (id !== 'Upload' && rest.style) {
      Object.assign(attrs.style, rest.style)
      delete rest.style
    }
  }
  return { attrs, rest: rest as Omit<P, keyof Appearance<C>> }
}

// Only public entry points consume project defaults. Internal renderers get
// resolved data attributes explicitly and never forward visual props to DOM.
export type Skin = Record<`data-${string}`, string> & {
  style?: import('react').CSSProperties & Record<`--pd-${string}`, string>
}
export type Part = { skin?: Skin }
export function styled<C extends ComponentName, P extends Part>(id: C, Base: ComponentType<P>) {
  function Styled(props: Omit<P, 'skin' | keyof Appearance<C>> & Appearance<C>) {
    const { attrs, rest } = useAppearance(id, props)
    return createElement(Base, { ...rest, skin: attrs } as unknown as P)
  }
  Styled.displayName = id
  return Styled
}

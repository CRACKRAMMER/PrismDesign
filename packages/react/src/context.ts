import { createContext, type Context } from 'react'

// CLI copies and published components must read the same provider. Only share the
// context identity. React scopes the active value to the render tree/request.
export function sharedContext<T>(name: string, initial: T): Context<T> {
  const key = Symbol.for('prism-design.context.v1.' + name)
  const existing = Reflect.get(globalThis, key)
  if (existing) return existing
  const value = createContext(initial)
  Reflect.set(globalThis, key, value)
  return value
}

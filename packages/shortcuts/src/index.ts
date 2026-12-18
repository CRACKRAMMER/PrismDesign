export function shortcuts() {
  const bindings = new Map<string, () => void>()
  return {
    register(key: string, fn: () => void) {
      if (bindings.has(key)) throw Error('Shortcut conflict: ' + key)
      bindings.set(key, fn)
      return () => {
        if (bindings.get(key) === fn) bindings.delete(key)
      }
    },
    trigger(key: string) {
      const fn = bindings.get(key)
      fn?.()
      return !!fn
    },
    dispose() {
      bindings.clear()
    },
  }
}

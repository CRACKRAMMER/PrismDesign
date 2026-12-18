export function store<T>(initial: T) {
  let state = initial
  const listeners = new Set<() => void>()
  return {
    read: () => state,
    write(next: T) {
      if (Object.is(next, state)) return
      state = next
      listeners.forEach((fn) => fn())
    },
    subscribe(fn: () => void) {
      listeners.add(fn)
      return () => {
        listeners.delete(fn)
      }
    },
  }
}

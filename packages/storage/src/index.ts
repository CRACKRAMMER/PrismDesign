export function memoryStorage() {
  const data = new Map<string, string>()
  return {
    get: (k: string) => data.get(k),
    set: (k: string, v: string) => {
      data.set(k, v)
    },
    remove: (k: string) => {
      data.delete(k)
    },
  }
}

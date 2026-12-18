export function permissions(grants: Iterable<string>) {
  const list = new Set(grants)
  return { allows: (action: string) => list.has(action) }
}

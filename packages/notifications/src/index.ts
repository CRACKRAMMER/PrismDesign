import { store } from '@crackrammer/prism-design-state'
export function notifications() {
  const queue = store<string[]>([])
  return {
    queue,
    show: (message: string) => queue.write([...queue.read(), message]),
    dismiss: () => queue.write(queue.read().slice(1)),
  }
}

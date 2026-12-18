import { store } from '@crackrammer/prism-design-state'
export function layout(initial = { sidebar: true, width: 240 }) {
  const value = store(initial)
  return {
    ...value,
    toggle() {
      value.write({ ...value.read(), sidebar: !value.read().sidebar })
    },
    resize(width: number) {
      if (Number.isFinite(width))
        value.write({ ...value.read(), width: Math.max(160, Math.min(width, 640)) })
    },
  }
}

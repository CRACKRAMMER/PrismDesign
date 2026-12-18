export interface Context {
  get<T>(key: string): T
  provide<T>(key: string, value: T): void
  cleanup(fn: () => void | Promise<void>): void
}
export type PrismModule = {
  id: string
  provides: string[]
  requires?: string[]
  optional?: string[]
  setup(ctx: Context): void | Promise<void>
  start?(ctx: Context): void | Promise<void>
  dispose?(): void | Promise<void>
}
export async function createApp(modules: PrismModule[]) {
  const providers = new Map<string, PrismModule>(),
    ids = new Set<string>()
  for (const m of modules) {
    if (ids.has(m.id)) throw Error('Duplicate module: ' + m.id)
    ids.add(m.id)
    for (const key of m.provides) {
      if (providers.has(key)) throw Error('Duplicate service: ' + key)
      providers.set(key, m)
    }
  }
  const sorted: PrismModule[] = [],
    visiting: string[] = []
  function visit(m: PrismModule) {
    if (sorted.includes(m)) return
    if (visiting.includes(m.id)) throw Error('Dependency cycle: ' + [...visiting, m.id].join(' -> '))
    visiting.push(m.id)
    for (const key of [...(m.requires ?? []), ...(m.optional ?? []).filter((k) => providers.has(k))]) {
      const dep = providers.get(key)
      if (!dep) throw Error(m.id + ' requires ' + key)
      visit(dep)
    }
    visiting.pop()
    sorted.push(m)
  }
  modules.forEach(visit)
  const services = new Map<string, unknown>(),
    cleanup: (() => void | Promise<void>)[] = [],
    contexts = new Map<string, Context>()
  const get = <T>(key: string) => {
    if (!services.has(key)) throw Error('No service: ' + key)
    return services.get(key) as T
  }
  let disposed = false
  async function dispose() {
    if (disposed) return
    disposed = true
    const errors = []
    for (const fn of cleanup.reverse()) {
      try {
        await fn()
      } catch (e) {
        errors.push(e)
      }
    }
    services.clear()
    if (errors.length) throw new AggregateError(errors, 'Cleanup failed')
  }
  try {
    for (const m of sorted) {
      const ctx: Context = {
        get,
        provide(key, v) {
          if (!m.provides.includes(key) || services.has(key)) throw Error('Invalid service: ' + key)
          services.set(key, v)
        },
        cleanup(fn) {
          cleanup.push(fn)
        },
      }
      contexts.set(m.id, ctx)
      if (m.dispose) cleanup.push(() => m.dispose!())
      await m.setup(ctx)
      for (const key of m.provides) get(key)
    }
    for (const m of sorted) await m.start?.(contexts.get(m.id)!)
  } catch (e) {
    try {
      await dispose()
    } catch (other) {
      throw new AggregateError([e, other])
    }
    throw e
  }
  return { get, dispose }
}
export function service<T>(id: string, value: T): PrismModule {
  return { id, provides: [id], setup: (ctx) => ctx.provide(id, value) }
}
export * from '@crackrammer/prism-design-state'
export * from '@crackrammer/prism-design-storage'
export * from '@crackrammer/prism-design-i18n'
export * from '@crackrammer/prism-design-router'
export * from '@crackrammer/prism-design-permissions'
export * from '@crackrammer/prism-design-notifications'
export * from '@crackrammer/prism-design-layout'
export * from '@crackrammer/prism-design-shortcuts'
export * from '@crackrammer/prism-design-theme-manager'
export * from '@crackrammer/prism-design-window'
export * from '@crackrammer/prism-design-updater'

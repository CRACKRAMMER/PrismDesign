import { store } from '@crackrammer/prism-design-state'
export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'current'
  | 'failed'
  | 'installing'
  | 'installed'
export function updater(check: () => Promise<{ version: string; install: () => Promise<void> } | null>) {
  const status = store<UpdateStatus>('idle')
  let target: Awaited<ReturnType<typeof check>> = null
  return {
    status,
    async refresh() {
      if (['checking', 'installing'].includes(status.read())) throw Error('Busy')
      status.write('checking')
      try {
        target = await check()
        status.write(target ? 'available' : 'current')
        return target?.version
      } catch (e) {
        target = null
        status.write('failed')
        throw e
      }
    },
    async install() {
      if (!target || !['available', 'failed'].includes(status.read())) throw Error('No update')
      status.write('installing')
      try {
        await target.install()
        status.write('installed')
      } catch (e) {
        status.write('failed')
        throw e
      }
    },
  }
}

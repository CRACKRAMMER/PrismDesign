export interface WindowAdapter {
  close(): Promise<void>
  minimize(): Promise<void>
  toggleMaximize(): Promise<void>
}
export function windowService(adapter?: WindowAdapter) {
  return {
    available: Boolean(adapter),
    async run(action: keyof WindowAdapter) {
      if (!adapter) throw Error('Window unavailable')
      await adapter[action]()
    },
  }
}

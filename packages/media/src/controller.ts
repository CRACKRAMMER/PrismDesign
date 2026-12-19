export interface MediaSnapshot {
  readonly position: number
  readonly duration: number
  readonly playing: boolean
  readonly volume: number
  readonly muted: boolean
  readonly rate: number
  readonly busy?: boolean
  readonly ended?: boolean
  readonly error?: string
  readonly canPlay?: boolean
  readonly canSeek?: boolean
  readonly buffered?: number
  readonly canPrevious?: boolean
  readonly canNext?: boolean
  readonly sourceId?: string
}
type Action<T extends unknown[] = []> = (...args: T) => void | Promise<void>
/** Keep snapshots immutable and stable until a notification. Times are seconds. */
export interface MediaController {
  getSnapshot(): MediaSnapshot
  subscribe(listener: () => void): () => void
  play: Action
  pause: Action
  seek?: Action<[seconds: number]>
  setVolume?: Action<[volume: number]>
  setMuted?: Action<[muted: boolean]>
  setRate?: Action<[rate: number]>
  previous?: Action
  next?: Action
  stop?: Action
  retry?: Action
}
export interface CaptionTrack {
  label: string
  src: string
  srcLang: string
  kind?: 'captions' | 'subtitles'
  default?: boolean
}
export const idle: MediaSnapshot = {
  position: 0,
  duration: 0,
  volume: 1,
  rate: 1,
  playing: false,
  muted: false,
  canPlay: false,
}
export function clamp(v: number, max = 1) {
  return Math.min(max, Math.max(0, Number.isFinite(v) ? v : 0))
}
export function formatTime(value: number) {
  if (!Number.isFinite(value) || value < 0) return '--:--'
  const n = Math.floor(value)
  const pad = (x: number) => String(x).padStart(2, '0')
  return (n >= 3600 ? Math.floor(n / 3600) + ':' : '') + pad(Math.floor(n / 60) % 60) + ':' + pad(n % 60)
}

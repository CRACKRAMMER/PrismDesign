import { useEffect, useState } from 'react'
import { idle, clamp, type MediaController, type MediaSnapshot } from './controller'
export type MediaSourceProps =
  | {
      src: string | Blob
      controller?: never
      surface?: never
      preload?: 'auto' | 'metadata' | 'none'
      crossOrigin?: 'anonymous' | 'use-credentials'
      autoPlay?: boolean
      muted?: boolean
    }
  | {
      src?: never
      controller: MediaController
      surface?: HTMLElement | null
      preload?: never
      crossOrigin?: never
      autoPlay?: never
      muted?: never
    }
export interface MediaSession {
  controller: MediaController
  surface?: HTMLElement | null
}
const empty: MediaController = {
  getSnapshot: () => idle,
  subscribe: () => () => {},
  play() {},
  pause() {},
}
function create(
  kind: 'audio' | 'video',
  src: string | Blob,
  preload: HTMLMediaElement['preload'],
  autoPlay: boolean,
  muted: boolean,
  crossOrigin?: string,
) {
  const el = document.createElement(kind)
  if (el instanceof HTMLVideoElement) el.playsInline = true
  el.preload = preload
  el.muted = muted
  if (crossOrigin) el.crossOrigin = crossOrigin
  const url = typeof src === 'string' ? src : URL.createObjectURL(src)
  let live = true,
    waiting = false,
    denied = false
  let snapshot = idle
  const listeners = new Set<() => void>()
  function sync(event?: Event) {
    if (!live) return
    if (event?.type === 'waiting') waiting = true
    if (['playing', 'pause', 'canplay', 'ended', 'error'].includes(event?.type ?? '')) waiting = false
    if (event?.type === 'playing') denied = false
    const duration = Number.isFinite(el.duration) ? el.duration : 0
    const buffered = el.buffered
    snapshot = {
      position: el.currentTime || 0,
      duration,
      playing: !el.paused && !el.ended,
      ended: el.ended,
      volume: el.volume,
      muted: el.muted,
      rate: el.playbackRate,
      buffered: buffered.length ? buffered.end(buffered.length - 1) : 0,
      busy: !el.error && !denied && (waiting || el.seeking || (!el.paused && el.readyState < 2)),
      canPlay: !el.error,
      canSeek: duration > 0 && el.seekable.length > 0 && !el.error,
      error: el.error ? 'unavailable' : denied ? 'denied' : undefined,
    }
    listeners.forEach((fn) => fn())
  }
  const events =
    'loadedmetadata durationchange play playing pause timeupdate progress ratechange volumechange seeking seeked waiting canplay ended error emptied'.split(
      ' ',
    )
  for (const name of events) el.addEventListener(name, sync)
  async function play() {
    if (!live) return
    denied = false
    try {
      await el.play()
    } catch (error) {
      if (!live || (error instanceof DOMException && error.name === 'AbortError')) return
      denied = true
      sync()
    }
  }
  const controller: MediaController = {
    getSnapshot: () => snapshot,
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    play,
    pause: () => el.pause(),
    seek: (t) => {
      if (snapshot.canSeek) el.currentTime = clamp(t, snapshot.duration)
    },
    setVolume: (v) => {
      el.volume = clamp(v)
    },
    setMuted: (v) => {
      el.muted = v
    },
    setRate: (v) => {
      el.playbackRate = v
    },
    retry() {
      if (el.error) el.load()
      return play()
    },
  }
  el.src = url
  sync()
  if (autoPlay) void play()
  return {
    controller,
    surface: el,
    dispose() {
      live = false
      listeners.clear()
      for (const name of events) el.removeEventListener(name, sync)
      el.pause()
      el.removeAttribute('src')
      el.load()
      if (typeof src !== 'string') URL.revokeObjectURL(url)
    },
  }
}
export function useSession(
  kind: 'audio' | 'video',
  {
    src,
    controller,
    surface,
    preload = 'metadata',
    autoPlay = false,
    muted = false,
    crossOrigin,
  }: MediaSourceProps,
): MediaSession {
  const [local, set] = useState<{ src: string | Blob; session: MediaSession }>()
  useEffect(() => {
    if (src === undefined) {
      set(undefined)
      return
    }
    const session = create(kind, src, preload, autoPlay, muted, crossOrigin)
    set({ src, session })
    // Only source identity and CORS policy require a new DOM node. Mute
    // and preload changes must preserve currentTime and playback intent.
    return session.dispose
  }, [src, kind, crossOrigin])
  useEffect(() => {
    const el = local?.session.surface
    if (el instanceof HTMLMediaElement && local?.src === src) el.muted = muted
  }, [local, src, muted])
  useEffect(() => {
    const el = local?.session.surface
    if (el instanceof HTMLMediaElement && local?.src === src) el.preload = preload
  }, [local, src, preload])
  if (controller) return { controller, surface }
  return local?.src === src ? local.session : { controller: empty }
}

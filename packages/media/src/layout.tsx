import { useLayoutEffect, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { formatTime } from './controller'
export type PlayerLayoutPreset = 'listening' | 'theater'
export interface PlayerLayoutProps {
  preset: PlayerLayoutPreset
  media: ReactNode
  metadata?: ReactNode
  transport?: ReactNode
  secondary?: ReactNode
  mediaWidth?: number
  className?: string
}
export function PlayerLayout({
  preset,
  media,
  metadata,
  transport,
  secondary,
  mediaWidth = 58,
  className,
}: PlayerLayoutProps) {
  return (
    <section
      data-pd-component="PlayerLayout"
      data-slot="player-layout"
      data-preset={preset}
      data-secondary={secondary != null}
      className={className}
      style={{ '--pd-media-width': Math.min(75, Math.max(40, mediaWidth)) + '%' } as CSSProperties}
    >
      <div data-slot="player-layout-media">{media}</div>
      <div data-slot="player-layout-metadata">{metadata}</div>
      <div data-slot="player-layout-transport">{transport}</div>
      {secondary != null && <div data-slot="player-layout-secondary">{secondary}</div>}
    </section>
  )
}
export interface TimedText {
  id?: string | number
  start: number
  end: number
  text: string
}
export interface LyricsProps {
  cues: readonly TimedText[]
  currentTime: number
  delay?: number
  onSeek?: (seconds: number) => void
  className?: string
  label?: string
}
export function LyricsView({ cues, currentTime, delay = 0, onSeek, className, label }: LyricsProps) {
  const pane = useRef<HTMLDivElement>(null)
  const index = cues.findIndex((c) => currentTime - delay >= c.start && currentTime - delay < c.end)
  useEffect(() => {
    const el = pane.current,
      line = el?.children[index]
    if (el && line instanceof HTMLElement)
      el.scrollTop = line.offsetTop - (el.clientHeight - line.offsetHeight) / 2
  }, [index, cues])
  return (
    <div data-pd-component="LyricsView" ref={pane} className={className} role="group" aria-label={label}>
      {cues.map((cue, i) => (
        <button
          key={cue.id ?? i}
          aria-current={i === index ? 'true' : undefined}
          type="button"
          disabled={!onSeek}
          onClick={() => onSeek?.(Math.max(0, cue.start + delay))}
        >
          <span>{formatTime(cue.start)}</span>
          {cue.text}
        </button>
      ))}
    </div>
  )
}
export function Surface({ element, children }: { element?: HTMLElement | null; children?: ReactNode }) {
  const host = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const container = host.current
    if (!element || !container) return
    // Returning a borrowed node synchronously avoids browser auto-pause on detach.
    const home = element.parentElement
    const next = element.nextSibling
    container.appendChild(element)
    return () => {
      if (element.parentElement !== container) return
      if (home?.isConnected) home.insertBefore(element, next?.parentNode === home ? next : null)
      else element.remove()
    }
  }, [element])
  return (
    <>
      <div data-slot="player-surface" ref={host} />
      {children}
    </>
  )
}

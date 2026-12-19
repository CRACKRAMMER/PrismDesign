import { useState, useEffect, type ReactNode } from 'react'
import {
  Root,
  Status,
  PlayerControls,
  MediaButton,
  useMedia,
  type ControlsProps,
  type RootProps,
} from './controls'
import type { CaptionTrack } from './controller'
import { Surface, type TimedText } from './layout'
import { useSession, type MediaSourceProps } from './native'

export function SubtitleOverlay({
  cues,
  currentTime,
  delay = 0,
}: {
  cues: readonly TimedText[]
  currentTime: number
  delay?: number
}) {
  return (
    <div data-slot="media-subtitles">
      {cues
        .filter((c) => c.start <= currentTime - delay && currentTime - delay < c.end)
        .map((c, i) => (
          <span key={c.id ?? i}>{c.text}</span>
        ))}
    </div>
  )
}

// The browser parses WebVTT. Render active cues as text above our controls.
function Captions({ video, track }: { video: HTMLVideoElement; track: CaptionTrack }) {
  const { t } = useMedia()
  const [lines, setLines] = useState<string[]>([])
  const [failed, fail] = useState(false)
  useEffect(() => {
    fail(false)
    setLines([])
    const node = document.createElement('track')
    node.kind = track.kind ?? 'captions'
    node.label = track.label
    node.srclang = track.srcLang
    node.src = track.src
    node.onerror = () => fail(true)
    function sync() {
      setLines(Array.from(node.track.activeCues ?? [], (c) => (c as VTTCue).text))
    }
    node.onload = sync
    node.track.addEventListener('cuechange', sync)
    video.appendChild(node)
    node.track.mode = 'hidden'
    return () => {
      node.onerror = null
      node.onload = null
      node.track.removeEventListener('cuechange', sync)
      node.remove()
    }
  }, [video, track.kind, track.label, track.src, track.srcLang])
  return (
    <div data-slot="media-subtitles">
      {failed ? (
        <span role="status">{t('Subtitles unavailable', '字幕不可用')}</span>
      ) : (
        lines.map((text, i) => <span key={i}>{text}</span>)
      )}
    </div>
  )
}
export function VideoActions({ surface }: { surface?: HTMLElement | null }) {
  const { t, run } = useMedia()
  // Server markup and first client render must agree before capability detection.
  const [ready, setReady] = useState(false)
  const [full, setFull] = useState(false)
  const [pip, setPip] = useState(false)
  const video = surface?.tagName === 'VIDEO' ? (surface as HTMLVideoElement) : null
  useEffect(() => {
    function fullscreen() {
      setFull(!!surface && !!document.fullscreenElement?.contains(surface))
    }
    function picture() {
      setPip(!!video && document.pictureInPictureElement === video)
    }
    setReady(true)
    fullscreen()
    picture()
    document.addEventListener('fullscreenchange', fullscreen)
    video?.addEventListener('enterpictureinpicture', picture)
    video?.addEventListener('leavepictureinpicture', picture)
    return () => {
      document.removeEventListener('fullscreenchange', fullscreen)
      video?.removeEventListener('enterpictureinpicture', picture)
      video?.removeEventListener('leavepictureinpicture', picture)
    }
  }, [video, surface])
  return (
    <>
      {video &&
        ready &&
        document.pictureInPictureEnabled &&
        !video.disablePictureInPicture &&
        typeof video.requestPictureInPicture === 'function' && (
          <MediaButton
            name="pip"
            label={pip ? t('Exit picture in picture', '退出画中画') : t('Picture in picture', '画中画')}
            onClick={() =>
              run(async () => {
                if (pip) await document.exitPictureInPicture()
                else await video.requestPictureInPicture()
              })
            }
          />
        )}
      {ready && document.fullscreenEnabled && (
        <MediaButton
          name={full ? 'shrink' : 'expand'}
          label={full ? t('Exit fullscreen', '退出全屏') : t('Fullscreen', '全屏')}
          onClick={(e) => {
            const node =
              e.currentTarget.closest<HTMLElement>('[data-slot="player-layout"]') ??
              e.currentTarget.closest<HTMLElement>('[data-pd-media]')
            if (node)
              run(() =>
                document.fullscreenElement === node
                  ? document.exitFullscreen()
                  : node.requestFullscreen(),
              )
          }}
        />
      )}
    </>
  )
}
export type VideoPlayerProps = MediaSourceProps &
  ControlsProps &
  Omit<RootProps, 'controller' | 'kind' | 'children'> & {
    title?: string
    poster?: string
    tracks?: readonly CaptionTrack[]
    overlay?: ReactNode
    controls?: boolean
    onRetry?: () => void | Promise<void>
  }
function CaptionSelector({
  tracks,
  value,
  onChange,
}: {
  tracks: readonly CaptionTrack[]
  value: number
  onChange: (n: number) => void
}) {
  const { t } = useMedia()
  return (
    <select
      aria-label={t('Subtitles', '字幕')}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
    >
      <option value={-1}>{t('CC off', '无字幕')}</option>
      {tracks.map((track, i) => (
        <option key={i} value={i}>
          {track.label}
        </option>
      ))}
    </select>
  )
}
export function VideoPlayer(props: VideoPlayerProps) {
  const { controller, surface } = useSession('video', props)
  const {
    title,
    poster,
    label,
    style,
    className,
    shortcuts,
    locale,
    onError,
    tracks,
    overlay,
    autoHide = true,
    controls = true,
    onRetry,
  } = props
  const [selected, select] = useState<number>()
  const index = selected ?? tracks?.findIndex((track) => track.default) ?? -1
  const active = tracks?.[index]
  useEffect(() => {
    select(undefined)
  }, [surface])
  useEffect(() => {
    if (!props.controller && surface instanceof HTMLVideoElement) {
      if (poster) surface.poster = poster
      else surface.removeAttribute('poster')
    }
  }, [surface, poster, props.controller])
  return (
    <Root
      {...{ controller, style, className, shortcuts, locale, onError, autoHide }}
      kind="video"
      label={label ?? title ?? (locale === 'en' ? 'Video player' : '视频播放器')}
    >
      <div data-slot="player-viewport">
        <Surface element={surface}>{overlay}</Surface>
        {active && surface?.tagName === 'VIDEO' && (
          <Captions key={active.src} video={surface as HTMLVideoElement} track={active} />
        )}
        <Status onRetry={onRetry} />
        {controls && (
          <PlayerControls
            {...props}
            actions={
              <>
                {props.actions}
                {tracks?.length ? (
                  <CaptionSelector tracks={tracks} value={active ? index : -1} onChange={select} />
                ) : null}
                <VideoActions surface={surface} />
              </>
            }
          />
        )}
      </div>
    </Root>
  )
}

import {
  createContext,
  useContext,
  useCallback,
  useSyncExternalStore,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useMemo,
  type ReactNode,
  type CSSProperties,
  type ComponentProps,
  type PointerEvent,
} from 'react'
import { clamp, formatTime, idle, type MediaController, type MediaSnapshot } from './controller'
import { Icon, type IconName } from './icons'
export type { MediaController, MediaSnapshot, CaptionTrack } from './controller'
export { formatTime }
export type MediaLocale = 'en' | 'zh-CN'
type Command = () => void | Promise<void>
interface Context {
  controller: MediaController
  visible: boolean
  run: (fn: Command) => void
  t: (en: string, zh: string) => string
}
const Context = createContext<Context | null>(null)
export function useMedia() {
  const value = useContext(Context)
  if (!value) throw Error('Media controls require MediaPlayer.Root')
  return value
}
export function useMediaValue<K extends keyof MediaSnapshot>(key: K) {
  const { controller } = useMedia()
  const subscribe = useCallback((notify: () => void) => controller.subscribe(notify), [controller])
  return useSyncExternalStore(
    subscribe,
    () => controller.getSnapshot()[key],
    () => idle[key],
  )
}
export interface RootProps {
  controller: MediaController
  locale?: MediaLocale
  label?: string
  children?: ReactNode
  className?: string
  style?: CSSProperties
  autoHide?: boolean
  shortcuts?: boolean
  onError?: (error: unknown) => void
  kind?: 'video' | 'audio' | 'controls'
}
export function Root({
  controller,
  locale = 'zh-CN',
  label,
  children,
  className,
  style,
  autoHide = false,
  shortcuts = true,
  onError,
  kind = 'controls',
}: RootProps) {
  const [hidden, hide] = useState(false)
  const [locked, lock] = useState(false)
  const [hover, hovering] = useState(false)
  const [failed, fail] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const callback = useRef(onError)
  const t = useCallback((en: string, zh: string) => (locale === 'en' ? en : zh), [locale])
  useEffect(() => {
    callback.current = onError
  }, [onError])
  const subscribe = useCallback((cb: () => void) => controller.subscribe(cb), [controller])
  const sourceId = useSyncExternalStore(
    subscribe,
    () => controller.getSnapshot().sourceId,
    () => undefined,
  )
  // A queue can advance while a command is still in flight on the same controller.
  const commandId = useRef(0)
  useLayoutEffect(() => {
    fail(false)
    return () => {
      commandId.current++
    }
  }, [controller, sourceId])
  const run = useCallback(
    (command: Command) => {
      fail(false)
      const request = ++commandId.current
      const origin = controller.getSnapshot().sourceId
      function reject(error: unknown) {
        if (commandId.current === request && controller.getSnapshot().sourceId === origin) {
          fail(true)
          callback.current?.(error)
        }
      }
      try {
        Promise.resolve(command()).catch(reject)
      } catch (e) {
        reject(e)
      }
    },
    [controller],
  )
  const state = useSyncExternalStore(
    subscribe,
    () => {
      const s = controller.getSnapshot()
      return s.error
        ? 'error'
        : s.busy
          ? 'loading'
          : s.ended
            ? 'ended'
            : s.playing
              ? 'playing'
              : s.canPlay === false
                ? 'idle'
                : 'paused'
    },
    () => 'idle',
  )
  const playing = state === 'playing'
  const canHide = autoHide && playing && !locked && !hover && !failed
  const reveal = useCallback(() => {
    clearTimeout(timer.current)
    hide(false)
    if (canHide) timer.current = setTimeout(() => hide(true), 2800)
  }, [canHide])
  useEffect(() => {
    reveal()
    return () => clearTimeout(timer.current)
  }, [reveal, controller, sourceId])
  const visible = !hidden || !canHide
  const value = useMemo(() => ({ controller, t, run, visible }), [controller, t, run, visible])
  return (
    <Context.Provider value={value}>
      <div
        role="region"
        data-slot="player-root"
        data-pd-component={
          kind === 'video' ? 'VideoPlayer' : kind === 'audio' ? 'AudioPlayer' : 'MediaPlayer'
        }
        data-pd-media=""
        data-status={state}
        data-visible={visible}
        className={className}
        style={style}
        aria-label={label ?? t('Media player', '媒体播放器')}
        tabIndex={shortcuts || autoHide ? 0 : undefined}
        onFocus={(e) => {
          lock(e.target.matches(':focus-visible,select,input'))
          reveal()
        }}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') hovering(true)
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') hovering(false)
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) lock(false)
        }}
        onPointerMove={reveal}
        onPointerDown={reveal}
        onKeyDown={(e) => {
          if (
            !shortcuts ||
            e.defaultPrevented ||
            e.nativeEvent.isComposing ||
            e.altKey ||
            e.ctrlKey ||
            e.metaKey ||
            e.target !== e.currentTarget
          )
            return
          const s = controller.getSnapshot(),
            key = e.key.toLowerCase()
          const c = controller
          if ((key === ' ' || key === 'k') && s.canPlay !== false)
            run(() => (s.playing ? c.pause() : c.play()))
          else if (key === 'm' && c.setMuted) run(() => c.setMuted!(!s.muted))
          else if (
            (key === 'arrowleft' || key === 'arrowright') &&
            c.seek &&
            s.canSeek !== false &&
            Number.isFinite(s.duration) &&
            s.duration > 0
          )
            run(() => c.seek!(clamp(s.position + (key === 'arrowleft' ? -5 : 5), s.duration)))
          else if ((key === 'arrowup' || key === 'arrowdown') && c.setVolume)
            run(() => c.setVolume!(clamp(s.volume + (key === 'arrowup' ? 0.05 : -0.05))))
          else if (key === 'f' && kind === 'video' && document.fullscreenEnabled) {
            const root =
              e.currentTarget.closest<HTMLElement>('[data-slot=player-layout]') ?? e.currentTarget
            run(() =>
              document.fullscreenElement === root ? document.exitFullscreen() : root.requestFullscreen(),
            )
          } else return
          reveal()
          e.preventDefault()
        }}
      >
        {children}
        {failed && (
          <div data-slot="media-failure" role="alert">
            {t('Operation unavailable', '当前无法完成操作')}{' '}
            <button type="button" onClick={() => fail(false)}>
              {t('Dismiss', '关闭')}
            </button>
          </div>
        )}
      </div>
    </Context.Provider>
  )
}
export function Status({ onRetry }: { onRetry?: Command }) {
  const { controller, t, run } = useMedia()
  const error = useMediaValue('error'),
    busy = useMediaValue('busy')
  const retry = onRetry ?? (controller.retry ? () => controller.retry!() : undefined)
  if (error)
    return (
      <div data-slot="player-error" role="alert">
        {error === 'unavailable'
          ? t('Unable to play this source', '资源不可用或格式不支持')
          : error === 'denied'
            ? t('Playback blocked. Press play to continue.', '播放被阻止，请点击播放。')
            : error}
        {retry && (
          <button type="button" onClick={() => run(retry)}>
            {t('Try again', '重试')}
          </button>
        )}
      </div>
    )
  return busy ? (
    <div role="status" data-slot="player-loading">
      {t('Loading…', '加载中…')}
    </div>
  ) : null
}
export function MediaButton({
  name,
  label,
  ...props
}: { name: IconName; label: string } & ComponentProps<'button'>) {
  return (
    <button type="button" title={label} aria-label={label} data-action={name} {...props}>
      <Icon name={name} />
    </button>
  )
}
export function PlayButton() {
  const { controller: c, t, run } = useMedia()
  const playing = useMediaValue('playing'),
    ended = useMediaValue('ended'),
    canPlay = useMediaValue('canPlay')
  return (
    <MediaButton
      name={playing ? 'pause' : ended ? 'replay' : 'play'}
      label={playing ? t('Pause', '暂停') : ended ? t('Replay', '重播') : t('Play', '播放')}
      disabled={canPlay === false}
      onClick={() => run(() => (playing ? c.pause() : c.play()))}
    />
  )
}
export function Time() {
  const position = useMediaValue('position'),
    duration = useMediaValue('duration')
  return (
    <span data-slot="media-time">
      {formatTime(position)} / {duration > 0 ? formatTime(duration) : '--:--'}
    </span>
  )
}
export interface MediaChapter {
  start: number
  title?: string
}
export function MediaTimeline({ chapters }: { chapters?: readonly MediaChapter[] }) {
  const { controller: c, t, run } = useMedia()
  const duration = useMediaValue('duration'),
    position = useMediaValue('position'),
    buffered = useMediaValue('buffered')
  const id = useMediaValue('sourceId')
  const enabled =
    useMediaValue('canSeek') !== false && !!c.seek && Number.isFinite(duration) && duration > 0
  const [preview, set] = useState<number>()
  const [pending, wait] = useState<number>()
  useEffect(() => {
    if (pending === undefined) return
    if (Math.abs(position - pending) < 0.3) {
      wait(undefined)
      return
    }
  }, [pending, position])
  useEffect(() => {
    if (pending === undefined) return
    const timeout = setTimeout(() => wait(undefined), 1500)
    return () => clearTimeout(timeout)
  }, [pending])
  const drag = useRef<number | undefined>(undefined)

  const max = enabled ? duration : 1
  const value = enabled ? clamp(preview ?? pending ?? position, max) : 0
  const commit = useCallback(
    (n: number) => {
      if (enabled) {
        const seconds = clamp(n, max)
        wait(seconds)
        run(() => c.seek!(seconds))
      }
    },
    [c, run, enabled, max],
  )
  useLayoutEffect(() => {
    drag.current = undefined
    set(undefined)
    wait(undefined)
  }, [c, id, enabled])
  function point(e: PointerEvent<HTMLInputElement>) {
    const bounds = e.currentTarget.getBoundingClientRect()
    return clamp((e.clientX - bounds.left - 7) / Math.max(1, bounds.width - 14)) * max
  }
  return (
    <div data-slot="media-timeline">
      <span>{formatTime(preview ?? pending ?? position)}</span>
      <div
        data-slot="media-track"
        style={
          {
            '--played': (value / max) * 100 + '%',
            '--buffered': enabled ? clamp((buffered ?? 0) / max) * 100 + '%' : '0%',
          } as CSSProperties
        }
      >
        {enabled &&
          chapters?.map((ch, i) => (
            <i key={i} title={ch.title} style={{ left: clamp(ch.start / max) * 100 + '%' }} />
          ))}
        <input
          type="range"
          aria-label={t('Playback position', '播放进度')}
          min={0}
          max={max}
          step={0.01}
          disabled={!enabled}
          value={value}
          aria-valuetext={formatTime(value)}
          onPointerDown={(e) => {
            if (enabled && e.button === 0 && e.isPrimary) {
              e.preventDefault()
              e.currentTarget.focus({ preventScroll: true })
              drag.current = e.pointerId
              e.currentTarget.setPointerCapture(e.pointerId)
              set(point(e))
            }
          }}
          onPointerMove={(e) => {
            if (drag.current === e.pointerId) set(point(e))
          }}
          onInput={(e) => {
            const n = e.currentTarget.valueAsNumber
            if (drag.current === undefined) commit(n)
            else set(n)
          }}
          onChange={() => {}}
          onKeyDown={(e) => {
            if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
              e.preventDefault()
              commit(
                e.key === 'Home' ? 0 : e.key === 'End' ? max : value + (e.key === 'ArrowLeft' ? -5 : 5),
              )
            }
          }}
          onPointerUp={(e) => {
            if (drag.current !== e.pointerId) return
            drag.current = undefined
            commit(point(e))
            set(undefined)
          }}
          onLostPointerCapture={() => {
            drag.current = undefined
            set(undefined)
          }}
          onPointerCancel={() => {
            drag.current = undefined
            set(undefined)
          }}
          onBlur={() => {
            drag.current = undefined
            set(undefined)
          }}
        />
      </div>
      <span>
        {enabled || (Number.isFinite(duration) && duration > 0) ? formatTime(duration) : '--:--'}
      </span>
    </div>
  )
}
export function VolumeControl() {
  const { controller: c, t, run } = useMedia()
  const volume = clamp(useMediaValue('volume')),
    muted = useMediaValue('muted')
  if (!c.setVolume && !c.setMuted) return null
  return (
    <div data-slot="media-volume">
      {c.setMuted && (
        <MediaButton
          label={muted ? t('Unmute', '取消静音') : t('Mute', '静音')}
          name={muted ? 'mute' : 'sound'}
          onClick={() => run(() => c.setMuted!(!muted))}
        />
      )}
      {c.setVolume && (
        <input
          type="range"
          aria-label={t('Volume', '音量')}
          value={volume}
          min={0}
          max={1}
          step={0.01}
          aria-valuetext={Math.round(volume * 100) + '%'}
          style={{ '--played': volume * 100 + '%' } as CSSProperties}
          onChange={(e) => {
            const n = e.currentTarget.valueAsNumber
            run(() => c.setVolume!(n))
          }}
        />
      )}
    </div>
  )
}
export function PlaybackRate() {
  const { controller: c, t, run } = useMedia()
  const rate = useMediaValue('rate')
  if (!c.setRate) return null
  return (
    <select
      aria-label={t('Playback speed', '播放速度')}
      value={rate}
      onChange={(e) => {
        const v = Number(e.target.value)
        run(() => c.setRate!(v))
      }}
    >
      {[...new Set([0.5, 0.75, 1, 1.25, 1.5, 2, rate])]
        .sort((a, b) => a - b)
        .map((v) => (
          <option key={v} value={v}>
            {v}×
          </option>
        ))}
    </select>
  )
}
export interface ControlsProps {
  chapters?: readonly MediaChapter[]
  actions?: ReactNode
  showVolume?: boolean
  showRate?: boolean
  compact?: boolean
}
export function PlayerControls({
  chapters,
  actions,
  showVolume = true,
  showRate = true,
  compact,
}: ControlsProps) {
  const { controller: c, t, run, visible } = useMedia()
  const prev = useMediaValue('canPrevious'),
    next = useMediaValue('canNext')
  return (
    <div
      data-slot="player-controls"
      role="group"
      aria-label={t('Player controls', '播放控制')}
      data-visible={visible}
      inert={!visible}
      data-compact={compact}
    >
      <MediaTimeline chapters={chapters} />
      <div data-slot="media-actions">
        {c.previous && (
          <MediaButton
            name="previous"
            label={t('Previous', '上一首')}
            disabled={prev === false}
            onClick={() => run(() => c.previous!())}
          />
        )}
        <PlayButton />
        {c.next && (
          <MediaButton
            name="next"
            label={t('Next', '下一首')}
            disabled={next === false}
            onClick={() => run(() => c.next!())}
          />
        )}
        {c.stop && !compact && (
          <MediaButton name="stop" label={t('Stop', '停止')} onClick={() => run(() => c.stop!())} />
        )}
        <span style={{ flex: 1 }} />
        {showVolume && <VolumeControl />}
        {showRate && <PlaybackRate />}
        {actions}
      </div>
    </div>
  )
}
export const MediaPlayer = {
  Root,
  PlayButton,
  Timeline: MediaTimeline,
  Time,
  Volume: VolumeControl,
  Rate: PlaybackRate,
  Controls: PlayerControls,
  Status,
}

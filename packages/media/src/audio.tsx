import { Root, Status, PlayerControls, type ControlsProps, type RootProps } from './controls'
import { Surface } from './layout'
import { Icon } from './icons'
import { useSession, type MediaSourceProps } from './native'
export { LyricsView } from './layout'
export type { LyricsProps, TimedText } from './layout'
export type AudioPlayerProps = MediaSourceProps &
  ControlsProps &
  Omit<RootProps, 'controller' | 'kind' | 'autoHide' | 'children'> & {
    title?: string
    artist?: string
    artwork?: string
  }
export function AudioPlayer(props: AudioPlayerProps) {
  const { controller, surface } = useSession('audio', props)
  const { title, artist, artwork, label, style, className, shortcuts, locale, onError } = props
  return (
    <Root
      {...{ controller, style, className, shortcuts, locale, onError }}
      kind="audio"
      label={label ?? title ?? (locale === 'en' ? 'Audio player' : '音频播放器')}
    >
      <Surface element={surface} />
      <div data-slot="audio-meta">
        {artwork ? (
          <img src={artwork} alt="" />
        ) : (
          <span>
            <Icon name="music" />
          </span>
        )}
        <div>
          <strong title={title}>{title ?? (locale === 'en' ? 'Audio' : '音频')}</strong>
          {artist && <small title={artist}>{artist}</small>}
        </div>
      </div>
      <PlayerControls {...props} />
      <Status />
    </Root>
  )
}

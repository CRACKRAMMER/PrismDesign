# PrismDesign Media

音频与视频使用各自独立的播放节点，可接入外部播放控制器。需要 React 19 和独立样式，核心组件包不会引入播放器或播放引擎。

```tsx
import { AudioPlayer } from '@crackrammer/prism-design-media/audio'
import { VideoPlayer } from '@crackrammer/prism-design-media/video'
import '@crackrammer/prism-design-media/styles.css'

export function Samples() {
  return (
    <>
      <AudioPlayer src="/track.mp3" title="和弦练习" artist="PrismDesign" />
      <VideoPlayer
        src="/clip.webm"
        poster="/cover.jpg"
        tracks={[{ label: '中文', srcLang: 'zh', src: '/clip.vtt', default: true }]}
      />
    </>
  )
}
```

每个实例独立创建一个音频或视频元素，默认点击后播放。支持 URL、File 和 Blob。组件回收自己创建的对象 URL。可播放格式由运行环境决定。远程文件若需跳转，请提供 HTTP Range 支持。跨域字幕需配置媒体的 crossOrigin 和相应的服务端响应头。

## 已有播放会话

```tsx
import { MediaPlayer, type MediaController } from '@crackrammer/prism-design-media/controls'

export function Transport({ controller }: { controller: MediaController }) {
  return (
    <MediaPlayer.Root controller={controller} label="播放控制" locale="zh-CN">
      <MediaPlayer.Controls />
    </MediaPlayer.Root>
  )
}
```

- `src` 与 `controller` 二选一。对接已有引擎时，外部拥有资源、播放队列和销毁时机。可仅接控制条，也可向 AudioPlayer 或 VideoPlayer 传入 controller 与 surface。切换节点时让宿主传入新 surface。
- getSnapshot 返回稳定快照。subscribe 返回退订函数。时间单位为秒，音量范围为 0 到 1。切源时更新 sourceId。按能力提供 seek、setRate、setMuted、setVolume、previous、next、stop 和 retry。无有效时长或不可跳转时进度条禁用。
- 界面卸载后要继续播放时，预先将 surface 放在持久挂载的宿主容器内。组件卸载会归还节点。直接从页面移除正在播放的媒体可能触发浏览器自动暂停。
- 根入口还提供 PlayerLayout、LyricsView、SubtitleOverlay。布局采用 listening 或 theater 预设。歌词和字幕接收以秒计的 start、end 和纯文本 text。应用自行解析复杂字幕和歌词格式。
- 聚焦根区域后可用空格或 K 播放与暂停，方向键调整时间与音量，M 静音，视频用 F 全屏。宿主接管快捷键时设 shortcuts={false}。支持 zh-CN 和 en。全屏和画中画按钮按环境能力显示。
- 使用 data-pd-component、data-slot、data-status 和 data-visible 定位部件与状态。外观沿用 --pd-surface、--pd-text、--pd-radius、--pd-accent 等变量。可覆盖 --pd-media-accent 和 --pd-media-on-accent。

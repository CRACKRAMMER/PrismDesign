import { useState } from 'react'
import { AudioPlayer } from '@crackrammer/prism-design-media/audio'
import { VideoPlayer } from '@crackrammer/prism-design-media/video'
import '@crackrammer/prism-design-media/styles.css'
import chord from './prism-chord.mp3?url'
import wave from './prism-wave.webm?url'

const tracks = [
  {
    label: '中文',
    srcLang: 'zh',
    src:
      'data:text/vtt;charset=utf-8,' +
      encodeURIComponent(
        'WEBVTT\n\n00:00.000 --> 00:05.000\n波形 · 起伏\n\n00:05.000 --> 00:11.800\n波形 · 交叠\n',
      ),
  },
]
export default function Demo() {
  const [audio, setAudio] = useState<File>()
  const [video, setVideo] = useState<File>()
  return (
    <>
      <div className="extTools">
        <label className="pickFile">
          打开音频
          <input
            type="file"
            accept="audio/*"
            onChange={(e) => {
              const file = e.currentTarget.files?.[0]
              if (file) setAudio(file)
              e.currentTarget.value = ''
            }}
          />
        </label>
        <label className="pickFile">
          打开视频
          <input
            type="file"
            accept="video/*"
            onChange={(e) => {
              const file = e.currentTarget.files?.[0]
              if (file) setVideo(file)
              e.currentTarget.value = ''
            }}
          />
        </label>
        <button
          type="button"
          onClick={() => {
            setVideo(undefined)
            setAudio(undefined)
          }}
        >
          恢复示例
        </button>
      </div>
      <div style={{ display: 'grid', gap: 20, gridTemplateColumns: 'minmax(0,1fr)' }}>
        <AudioPlayer
          src={audio ?? chord}
          title={audio?.name ?? '和弦练习'}
          artist={audio ? '本地文件' : '220 / 330 / 440 Hz'}
        />
        <VideoPlayer
          src={video ?? wave}
          title={video?.name ?? '波形练习'}
          tracks={video ? undefined : tracks}
          chapters={video ? undefined : [{ start: 5, title: '交叠' }]}
        />
      </div>
      <p style={{ marginTop: 16 }}>
        两台播放器独立运行。聚焦播放器后，空格键控制播放，方向键调节进度和音量，M
        切换静音。文件仅在本机播放。下载示例文件{' '}
        <a download="prism-chord.mp3" href={chord}>
          和弦 MP3
        </a>
        、
        <a download="prism-wave.webm" href={wave}>
          波形 WebM
        </a>
        。
      </p>
    </>
  )
}

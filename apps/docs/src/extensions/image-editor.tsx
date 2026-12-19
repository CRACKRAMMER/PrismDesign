import { useState } from 'react'
import { ImageEditor } from '@crackrammer/prism-design-image-editor'
import '@crackrammer/prism-design-image-editor/styles.css'
function sample() {
  const c = document.createElement('canvas')
  c.width = 720
  c.height = 360
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#e8ebff'
  ctx.fillRect(0, 0, 720, 360)
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = ['#312f75', '#5650c4', '#a4a0ff', '#ff906d', '#ffb891'][i]
    ctx.beginPath()
    ctx.arc(184 + i * 88, 180, 122 - i * 11, 0, 2 * Math.PI)
    ctx.fill()
  }
  return c.toDataURL()
}
export default function Example() {
  const [src, open] = useState<string | Blob>(sample)
  return (
    <>
      <div className="extTools">
        <label className="pickFile">
          打开图片
          <input
            aria-label="打开图片"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => open(e.target.files?.[0] ?? sample())}
          />
        </label>
        <span>{(src instanceof File ? src.name : null) ?? '内置示例'}</span>
      </div>
      <ImageEditor
        src={src}
        onExport={(blob) => {
          const a = document.createElement('a')
          a.href = URL.createObjectURL(blob)
          a.download = '画稿-副本.' + blob.type.slice(6)
          a.click()
          setTimeout(() => URL.revokeObjectURL(a.href), 30000)
        }}
      />
    </>
  )
}

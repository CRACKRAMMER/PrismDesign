import { useEffect, useState, useRef, useImperativeHandle, type Ref, type PointerEvent } from 'react'
type Format = 'image/png' | 'image/jpeg' | 'image/webp'
type Frame = {
  x: number
  y: number
  w: number
  h: number
  width: number
  height: number
  angle: number
  flip: boolean
}
export type ImageDraft = { frame: Frame; format: Format; quality: number }
type History = { frames: Frame[]; index: number }
export interface ImageEditorHandle {
  exportImage: () => Promise<Blob>
  reset: () => void
}
export interface ImageEditorProps {
  src: Blob | string
  ref?: Ref<ImageEditorHandle>
  readOnly?: boolean
  className?: string
  onExport?: (blob: Blob) => void
  initialDraft?: ImageDraft
  onChange?: (dirty: boolean, draft: ImageDraft) => void
  onError?: (error: unknown) => void
}
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(n)))
function check(w: number, h: number) {
  if (
    !Number.isInteger(w) ||
    !Number.isInteger(h) ||
    w < 1 ||
    h < 1 ||
    w * h > 24000000 ||
    Math.max(w, h) > 16384
  )
    throw Error('尺寸超限，每边最多 16384 像素，总计不超过 2400 万像素')
}
function draw(image: HTMLImageElement, f: Frame, jpeg: boolean) {
  check(f.width, f.height)
  const canvas = document.createElement('canvas')
  canvas.width = f.angle % 180 ? f.height : f.width
  canvas.height = f.angle % 180 ? f.width : f.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('无法创建画布')
  if (jpeg) {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.rotate((f.angle * Math.PI) / 180)
  if (f.flip) ctx.scale(-1, 1)
  ctx.drawImage(image, f.x, f.y, f.w, f.h, -f.width / 2, -f.height / 2, f.width, f.height)
  return canvas
}
export function ImageEditor({
  src,
  initialDraft,
  ref,
  readOnly,
  className,
  onExport,
  onChange,
  onError,
}: ImageEditorProps) {
  const originalFormat =
    src instanceof Blob && (src.type === 'image/webp' || src.type === 'image/jpeg')
      ? src.type
      : 'image/png'
  const [image, load] = useState<HTMLImageElement>()
  const [state, set] = useState<History>({ frames: [], index: 0 })
  const [format, choose] = useState<Format>('image/png')
  const [quality, adjust] = useState(90),
    [zoom, magnify] = useState(100)
  const [error, fail] = useState(''),
    [cropping, crop] = useState(false)
  const [preview, change] = useState<Frame>()
  const drag = useRef<{ x: number; y: number; id: number } | undefined>(undefined)
  const stage = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ onChange, onError })
  const [exporting, busy] = useState(false)
  const active = useRef<HTMLImageElement | undefined>(undefined)
  useEffect(() => {
    if (readOnly) {
      crop(false)
      drag.current = undefined
      change(undefined)
    }
  }, [readOnly])
  useEffect(() => {
    callbacks.current = { onChange, onError }
  })
  useEffect(() => {
    load(undefined)
    active.current = undefined
    busy(false)
    fail('')
    crop(false)
    drag.current = undefined
    change(undefined)
    magnify(100)
    adjust(90)
    set({ frames: [], index: 0 })
    const img = new Image()
    img.crossOrigin = 'anonymous'
    const url = typeof src === 'string' ? src : URL.createObjectURL(src)
    choose(originalFormat)
    img.onload = () => {
      const w = img.naturalWidth,
        h = img.naturalHeight
      try {
        check(w, h)
      } catch (e) {
        fail(String(e))
        callbacks.current.onError?.(e)
        return
      }
      const base = { x: 0, y: 0, w, h, width: w, height: h, angle: 0, flip: false }
      if (initialDraft) {
        const { frame, format, quality } = initialDraft
        try {
          check(frame.width, frame.height)
          if (
            ![frame.w, frame.h, frame.x, frame.y, frame.width, frame.height].every(Number.isInteger) ||
            frame.w < 1 ||
            frame.h < 1 ||
            frame.x < 0 ||
            frame.y < 0 ||
            frame.w + frame.x > w ||
            frame.h + frame.y > h ||
            ![0, 90, 180, 270].includes(frame.angle) ||
            !['image/png', 'image/jpeg', 'image/webp'].includes(format) ||
            typeof frame.flip !== 'boolean' ||
            !Number.isInteger(quality) ||
            !(quality >= 10 && quality <= 100)
          )
            throw Error()
        } catch {
          const error = Error('无法恢复图片草稿，请核对原图')
          fail(error.message)
          callbacks.current.onError?.(error)
          return
        }
        choose(format)
        adjust(quality)
        set({ index: 1, frames: [base, frame] })
      } else set({ index: 0, frames: [base] })
      active.current = img
      load(img)
    }
    img.onerror = () => {
      fail('无法读取图片')
      callbacks.current.onError?.(Error('Image load failed'))
    }
    img.src = url
    return () => {
      active.current = undefined
      img.onload = null
      img.onerror = null
      if (typeof src !== 'string') URL.revokeObjectURL(url)
    }
  }, [src])
  const frame = state.frames[state.index],
    f = preview ?? frame
  const base = state.frames[0]
  // Cropping uses source coordinates. Resize controls describe the exported
  // canvas, while drafts keep the unrotated frame dimensions.
  const fields = cropping
    ? ([
        ['x', '左'],
        ['y', '上'],
        ['w', '裁剪宽'],
        ['h', '裁剪高'],
      ] as const)
    : f && f.angle % 180
      ? ([
          ['height', '宽'],
          ['width', '高'],
        ] as const)
      : ([
          ['width', '宽'],
          ['height', '高'],
        ] as const)
  function notify(frame: Frame, mime = format, q = quality) {
    if (!frame) return
    const dirty =
      mime !== originalFormat ||
      (mime !== 'image/png' && q !== 90) ||
      Object.keys(base).some((k) => frame[k as keyof Frame] !== base[k as keyof Frame])
    callbacks.current.onChange?.(dirty, { frame, format: mime, quality: q })
  }
  function commit(next: Frame) {
    if (readOnly || !next) return
    fail('')
    try {
      check(next.width, next.height)
    } catch (e) {
      fail(String(e))
      return
    }
    const frames = [...state.frames.slice(0, state.index + 1), next]
    set({ frames, index: frames.length - 1 })
    notify(next)
  }
  function seek(index: number) {
    change(undefined)
    fail('')
    set({ ...state, index })
    notify(state.frames[index])
  }
  useEffect(() => {
    if (!image || !frame || !stage.current || cropping) return
    let canvas: HTMLCanvasElement
    try {
      canvas = draw(image, frame, format === 'image/jpeg')
    } catch (e) {
      fail(String(e))
      callbacks.current.onError?.(e)
      return
    }
    stage.current.replaceChildren(canvas)
    return () => {
      canvas.remove()
      canvas.width = canvas.height = 0
    }
  }, [image, frame, cropping, format])
  async function exportImage() {
    if (!image || !frame || image !== active.current) throw Error('图片未就绪')
    const canvas = draw(image, frame, format === 'image/jpeg')
    try {
      return await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (blob) =>
            blob && blob.type === format ? resolve(blob) : reject(Error('浏览器不支持所选格式')),
          format,
          quality / 100,
        ),
      )
    } finally {
      canvas.width = canvas.height = 0
    }
  }
  function reset() {
    if (!base || readOnly) return
    choose(originalFormat)
    adjust(90)
    set({ index: 0, frames: [base] })
    notify(base, originalFormat, 90)
    magnify(100)
    crop(false)
    drag.current = undefined
    change(undefined)
    fail('')
  }
  useImperativeHandle(ref, () => ({ exportImage, reset }))
  function position(e: PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    return {
      x: clamp(((e.clientX - r.left) / r.width) * base.w, 0, base.w - 1),
      y: clamp(((e.clientY - r.top) / r.height) * base.h, 0, base.h - 1),
      id: e.pointerId,
    }
  }
  function update(field: keyof Pick<Frame, 'x' | 'y' | 'w' | 'h' | 'width' | 'height'>, n: number) {
    const next = { ...f, [field]: n }
    next.x = clamp(next.x, 0, base.w - 1)
    next.y = clamp(next.y, 0, base.h - 1)
    next.w = clamp(next.w, 1, base.w - next.x)
    next.h = clamp(next.h, 1, base.h - next.y)
    if (cropping) {
      next.width = next.w
      next.height = next.h
    }
    commit(next)
  }
  return (
    <section data-pd-component="ImageEditor" className={className}>
      {error && (
        <div role="alert" data-info="">
          {error}
        </div>
      )}
      {image && f ? (
        <>
          <div data-tools="">
            {!readOnly && (
              <>
                <button type="button" disabled={!state.index} onClick={() => seek(state.index - 1)}>
                  撤销
                </button>
                <button
                  type="button"
                  disabled={state.index === state.frames.length - 1}
                  onClick={() => seek(state.index + 1)}
                >
                  重做
                </button>
                <button type="button" aria-pressed={cropping} onClick={() => crop(!cropping)}>
                  {cropping ? '完成裁剪' : '裁剪'}
                </button>
                <button
                  type="button"
                  disabled={cropping}
                  onClick={() => commit({ ...f, angle: (f.angle + 90) % 360 })}
                >
                  旋转
                </button>
                <button
                  type="button"
                  disabled={cropping}
                  onClick={() => {
                    // The stored mirror precedes rotation. Reflecting the
                    // displayed view therefore also reverses the angle.
                    commit({ ...f, angle: (360 - f.angle) % 360, flip: !f.flip })
                  }}
                >
                  水平翻转
                </button>
                <button
                  type="button"
                  onClick={() => {
                    reset()
                  }}
                >
                  重置
                </button>
              </>
            )}
            <label>
              缩放{' '}
              <select value={zoom} onChange={(e) => magnify(+e.target.value)}>
                {[50, 100, 150, 200, 300].map((n) => (
                  <option key={n} value={n}>
                    {n}%
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div data-slot="stage">
            <div style={{ width: zoom + '%', margin: 'auto' }}>
              {cropping ? (
                <div
                  data-slot="crop"
                  onPointerDown={(e) => {
                    if (readOnly || !e.isPrimary || e.button !== 0) return
                    e.currentTarget.setPointerCapture(e.pointerId)
                    drag.current = position(e)
                  }}
                  onPointerMove={(e) => {
                    if (readOnly) return
                    const a = drag.current
                    if (!a || a.id !== e.pointerId) return
                    const b = position(e),
                      w = Math.abs(a.x - b.x) + 1,
                      h = Math.abs(a.y - b.y) + 1
                    change({
                      ...frame,
                      x: Math.min(a.x, b.x),
                      y: Math.min(a.y, b.y),
                      w,
                      h,
                      width: w,
                      height: h,
                    })
                  }}
                  onPointerUp={(e) => {
                    if (drag.current?.id !== e.pointerId) return
                    if (preview) commit(preview)
                    drag.current = undefined
                    change(undefined)
                  }}
                  onPointerCancel={(e) => {
                    if (drag.current?.id !== e.pointerId) return
                    drag.current = undefined
                    change(undefined)
                  }}
                >
                  <img src={image.src} alt="裁剪原图" draggable={false} />
                  <div
                    style={{
                      left: (f.x / base.w) * 100 + '%',
                      top: (f.y / base.h) * 100 + '%',
                      width: (f.w / base.w) * 100 + '%',
                      height: (f.h / base.h) * 100 + '%',
                    }}
                  />
                </div>
              ) : (
                <div ref={stage} />
              )}
            </div>
          </div>
          {!readOnly && (
            <div data-tools="">
              {fields.map(([k, label]) => (
                <label key={k}>
                  {label}
                  <input
                    type="number"
                    key={f[k]}
                    defaultValue={f[k]}
                    min={k === 'x' || k === 'y' ? 0 : 1}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                        e.preventDefault()
                        e.currentTarget.blur()
                      }
                    }}
                    onBlur={(e) => {
                      const n = e.target.valueAsNumber
                      if (Number.isInteger(n) && n !== f[k]) update(k, n)
                      e.target.value = String(f[k])
                    }}
                  />
                </label>
              ))}
              <select
                aria-label="输出格式"
                value={format}
                onChange={(e) => {
                  choose(e.target.value as Format)
                  notify(frame, e.target.value as Format)
                }}
              >
                {['png', 'jpeg', 'webp'].map((s) => (
                  <option key={s} value={'image/' + s}>
                    {s.toUpperCase()}
                  </option>
                ))}
              </select>
              {format !== 'image/png' && (
                <label>
                  质量{' '}
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={quality}
                    onChange={(e) => {
                      adjust(+e.target.value)
                      notify(frame, format, +e.target.value)
                    }}
                  />
                </label>
              )}
              {onExport && (
                <button
                  type="button"
                  disabled={exporting}
                  onClick={async () => {
                    busy(true)
                    try {
                      const blob = await exportImage()
                      if (image === active.current) await onExport(blob)
                    } catch (e) {
                      if (image === active.current) {
                        fail(String(e))
                        onError?.(e)
                      }
                    } finally {
                      if (image === active.current) busy(false)
                    }
                  }}
                >
                  导出图片
                </button>
              )}
            </div>
          )}
          <small data-info="">
            {cropping ? '拖动原图选区或键入像素值，完成后应用旋转和翻转。' : ''}
            {format === 'image/jpeg' ? 'JPEG 将用白色填充透明区域。' : ''}
            导出会重新编码并移除原始元数据。
          </small>
        </>
      ) : (
        !error && <span data-info="">读取图片…</span>
      )}
    </section>
  )
}

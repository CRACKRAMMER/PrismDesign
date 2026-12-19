import { styled, type Part } from './appearance'
import { useMessages } from './locale'
import { useEffect, useRef } from 'react'
function Canvas({
  skin,
  value,
  size = 144,
  label,
}: Part & { value: string; size?: number; label?: string }) {
  const t = useMessages()
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let active = true
    import('qrcode')
      .then((q) => {
        if (active && canvas.current)
          return q.default.toCanvas(canvas.current, value, { width: size, margin: 2 })
      })
      .catch(() => {
        if (active && canvas.current)
          canvas.current.getContext('2d')?.clearRect(0, 0, canvas.current.width, canvas.current.height)
      })
    return () => {
      active = false
    }
  }, [value, size])
  return (
    <canvas {...skin} ref={canvas} width={size} height={size} role="img" aria-label={label ?? t.qr} />
  )
}
export const QRCode = styled('QRCode', Canvas)

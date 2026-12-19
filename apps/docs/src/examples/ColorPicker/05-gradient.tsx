// 透明度与双色渐变
// 选中起点或终点后调整色板和透明度。确认后输出可直接用于背景的 CSS 值。
import { ColorPicker } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <ColorPicker
      alpha
      gradient
      defaultValue="linear-gradient(90deg, #2255ff, #10bb8880)"
      presets={['#2255ff', '#10bb88', '#f59e0b', '#c026d3']}
    />
  )
}

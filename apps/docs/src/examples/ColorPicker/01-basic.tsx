// 选择品牌色
// 选取预设色或调节 RGB 滑块，确认后写入六位十六进制颜色。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return <P.ColorPicker aria-label="品牌色" defaultValue="#5b48ee" />
}

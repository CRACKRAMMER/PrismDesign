// 锁定颜色
// 禁用时输入框和面板触发器一起锁定。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return <P.ColorPicker aria-label="锁定颜色" disabled defaultValue="#9c83ef" />
}

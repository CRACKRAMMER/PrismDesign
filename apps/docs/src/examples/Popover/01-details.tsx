// 展开信息
// 点击触发器打开浮层，按 Esc 收起。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <div>
      <P.Popover trigger="查看用量">已使用 12 GB，共 50 GB。</P.Popover>
    </div>
  )
}

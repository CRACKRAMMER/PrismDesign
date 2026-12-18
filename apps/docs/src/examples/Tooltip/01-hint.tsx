// 操作提示
// 悬停或聚焦触发器查看提示。
import * as P from '@prism-design/react'
import '@prism-design/react/styles.css'

export default function Example() {
  return (
    <div>
      <P.Tooltip label="按 Ctrl + S 保存">保存快捷键</P.Tooltip>
    </div>
  )
}

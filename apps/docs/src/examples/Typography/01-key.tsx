// 键盘按键
// 使用 as="kbd" 标记键盘输入，文字保留按键语义。
import * as P from '@prism-design/react'
import '@prism-design/react/styles.css'
export default function Example() {
  return (
    <span>
      按 <P.Typography as="kbd">Ctrl</P.Typography> + <P.Typography as="kbd">K</P.Typography> 搜索
    </span>
  )
}

// 按需展开
// 点击标题查看补充说明。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Collapse label="修改可以撤销吗？" variant="outlined">
      保存前可以随时撤销修改。
    </P.Collapse>
  )
}

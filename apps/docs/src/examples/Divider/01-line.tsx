// 内容分隔
// 用虚线划分正文和补充信息。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <div>
      发布说明
      <P.Divider variant="dashed" color="primary" />
      最后编辑于周一
    </div>
  )
}

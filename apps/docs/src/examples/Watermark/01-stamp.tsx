// 文档水印
// 用 intensity 调节水印强度。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Watermark text="预览" intensity="strong">
      <P.Card>
        <p>季度报告</p>
        <p>本月完成 18 项任务。</p>
      </P.Card>
    </P.Watermark>
  )
}

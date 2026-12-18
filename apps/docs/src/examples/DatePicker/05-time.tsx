// 精确到分钟
// DatePicker showTime 先选日期再选时间。按确认写入，按 Esc 放弃面板里的修改。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return <P.DatePicker showTime aria-label="发布时间" defaultValue="2026-12-18T09:30" />
}

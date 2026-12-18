// 限定可选范围
// 用 min 和 max 限定 2026 年 12 月 10 日至 24 日，包含首尾两天。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.DatePicker
      aria-label="预约日期"
      min="2026-12-10"
      max="2026-12-24"
      placeholder="12 月 10 日至 24 日"
    />
  )
}

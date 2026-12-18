// 比较版本
// 在新增一行后对齐未改动的行。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return <P.DiffViewer before={'草稿\n审阅\n发布'} after={'草稿\n校对\n审阅\n发布'} />
}

// 拖放文件
// drop 启用拖放，也可通过按钮选取文件。选择后只在本地显示文件名。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  return <P.Upload drop multiple />
}

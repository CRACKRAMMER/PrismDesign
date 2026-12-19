// 一万条选项
// 虚拟滚动适用于单行等高选项。搜索后用方向键选择，按回车确认。
import { Select } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <Select.List
      virtual
      label="编号"
      options={Array.from({ length: 10000 }, (_, i) => ({
        label: '编号 ' + (i + 1),
        value: String(i + 1),
      }))}
    />
  )
}

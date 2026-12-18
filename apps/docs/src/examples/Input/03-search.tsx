// 搜索框
// 使用 clearable 清空搜索词，焦点保留在输入框内。
import { Input } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return <Input type="search" placeholder="搜索文档" aria-label="搜索文档" clearable />
}

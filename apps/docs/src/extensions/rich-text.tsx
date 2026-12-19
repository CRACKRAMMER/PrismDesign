import { useState } from 'react'
import { RichTextEditor } from '@crackrammer/prism-design-rich-text'
import '@crackrammer/prism-design-rich-text/styles.css'
export default function Example() {
  const [value, change] = useState(
    '<h2>协作手册</h2><p>选中一段文字，尝试调整<strong>排版</strong>。</p><blockquote><p>用简短的标题概括每节内容。</p></blockquote>',
  )
  return <RichTextEditor value={value} onChange={change} />
}

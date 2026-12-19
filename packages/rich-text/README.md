# Prism Design · RichTextEditor

React 19 可选扩展。单独引入组件和样式。

```tsx
import { RichTextEditor } from '@crackrammer/prism-design-rich-text'
import '@crackrammer/prism-design-rich-text/styles.css'

<RichTextEditor value={html} onChange={setHtml} />
```

输入 HTML 片段，`onChange` 接收编辑器序列化后的 HTML。完整网页、内联样式和未知标签默认保留源码。用户确认转换时通过 `onConversion(before, after)` 通知宿主。建议另存副本，源码和富文本之间不保证字节一致。

切换到内容不同的 HTML 源码后，重新进入富文本会开启新的撤销历史。只读模式下无法确认有损转换。

在文档站打开 `#extensions/rich-text` 查看完整示例和源码。

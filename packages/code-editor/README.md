# Prism Design · CodeEditor

React 19 可选扩展。单独引入组件和样式。

```tsx
import { CodeEditor } from '@crackrammer/prism-design-code-editor'
import '@crackrammer/prism-design-code-editor/styles.css'

<CodeEditor documentId={path} language="typescript" value={text} onChange={setText} onSave={save} />
```

语言可选 `javascript`、`typescript`、`json`、`go`、`markdown`、`text`。组件存活期间按 `documentId` 缓存最近 8 份文档的选区、滚动和历史。切换文档须同步更新 `value`。`onSave` 接收当前文本，`onError` 报告语言加载失败。

在文档站打开 `#extensions/code-editor` 查看完整示例和源码。

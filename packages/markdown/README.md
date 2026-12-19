# Prism Design · Markdown

React 19 可选扩展。单独引入组件和样式。

```tsx
import { Markdown } from '@crackrammer/prism-design-markdown'
import '@crackrammer/prism-design-markdown/styles.css'

<Markdown value={source} onChange={setSource} defaultMode="split" />
```

`value` 始终保存 Markdown 源码。`defaultMode` 可选 `source`、`preview` 和 `split`。仅在 `resolveImage` 返回地址时加载图片。`onLink` 由宿主决定如何跳转。原始 HTML 默认跳过。

编辑时保留未改区域的 CRLF、CR 或 LF 换行符。混用多种换行符的文件以首个换行符补齐新增行。

在文档站打开 `#extensions/markdown` 查看完整示例和源码。

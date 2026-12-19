# Prism Design · PDFViewer

React 19 可选扩展。单独引入组件和样式。

```tsx
import { PDFViewer } from '@crackrammer/prism-design-pdf-viewer'
import '@crackrammer/prism-design-pdf-viewer/styles.css'

<PDFViewer src={file} onError={reportError} />
```

`src` 接受 Blob、Uint8Array 或 URL。支持分页、搜索、文本选择、缩放与旋转。扫描件无 OCR。`workerSrc` 可覆盖随包 Worker，显式部署时使用当前包的 `./worker` 导出。`assetBase` 指向带末尾斜杠的同版本 PDF.js 资源目录，按文档需要提供 cmaps、standard_fonts、wasm。受保护文件会提示错误。

查找按页列出匹配结果。跨字体或排版片段的连续匹配会一并高亮。

在文档站打开 `#extensions/pdf-viewer` 查看完整示例和源码。

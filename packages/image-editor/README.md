# Prism Design · ImageEditor

React 19 可选扩展。单独引入组件和样式。

```tsx
import { ImageEditor } from '@crackrammer/prism-design-image-editor'
import '@crackrammer/prism-design-image-editor/styles.css'

<ImageEditor src={file} onExport={download} onError={reportError} />
```

`src` 传 Blob 或 URL，目标为 PNG、JPEG 或 WebP。通过 `ref.exportImage()` 异步取回 Blob。`onChange(dirty, draft)` 给出裁剪等参数，绑定原文件版本保存后用 `initialDraft` 恢复。上限为 2400 万像素，每边最多 16384。重新编码会移除元数据，JPEG 使用白底。

裁剪框按原图坐标定位。旋转后，宽、高和水平翻转均以当前预览和导出结果为准。

在文档站打开 `#extensions/image-editor` 查看完整示例和源码。

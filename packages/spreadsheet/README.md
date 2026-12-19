# Prism Design · Spreadsheet

React 19 可选扩展。单独引入组件和样式。

```tsx
import { Spreadsheet } from '@crackrammer/prism-design-spreadsheet'
import '@crackrammer/prism-design-spreadsheet/styles.css'

<Spreadsheet src={file} format="xlsx" onExport={download} />
```

`src` 接受 UTF-8 文本、Blob 或 Uint8Array。`format` 为 `csv`、`tsv` 或 `xlsx`。通过 `ref.exportFile()` 导出 Blob，按文件版本保存 `onChange(dirty, draft)` 的第二个参数，重开传入 `initialDraft`。仅编辑已有范围。XLSX 保留其余工作表与文件部件，显示原始值，公式和合并单元格只读，公式结果不重算。每张表最多 10 万行、256 列且不超过 200 万格。损坏或不支持的输入会提示。

保存前会提交正在编辑的单元格。数字或布尔值不合法时，导出会失败并保留输入。CSV 和 TSV 保留未编辑字段的引号及各行的换行符。撤销最多回溯 50 步。

在文档站打开 `#extensions/spreadsheet` 查看完整示例和源码。

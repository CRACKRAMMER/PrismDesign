# Prism Design · DataGrid / TreeGrid

React 19 可选扩展。单独引入组件和样式。

```tsx
import { DataGrid, TreeGrid } from '@crackrammer/prism-design-grid'
import '@crackrammer/prism-design-grid/styles.css'

<DataGrid rows={items} rowKey={item => item.id} columns={columns} />
```

列需要 `key`、`title` 和 `value(row)`。按需设置 `width`、`render`、`editable`、`validate`。`onEdit(row, key, value)` 回传提交。`TreeGrid` 同时传 `childrenOf`、`expanded` 与 `onExpand`。行键全局唯一，固定行高，仅纵向虚拟化，`ref.focusCell` 按行键和从零开始的列号定位。

在文档站打开 `#extensions/grid` 查看完整示例和源码。

// 可搜索的选择器
// 推荐使用 Select.List。宽度小于 600 px 时切换到底部面板，搜索词和选中项随之保留。
import { Select } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <Select.List
      label="文档权限"
      multiple
      defaultValue={['edit']}
      sheetWhen={(width) => width < 600}
      options={[
        { label: '查看', value: 'view' },
        { label: '编辑', value: 'edit' },
        { label: '管理', value: 'admin', disabled: true },
      ]}
    />
  )
}

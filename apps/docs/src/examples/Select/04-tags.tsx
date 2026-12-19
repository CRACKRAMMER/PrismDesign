// 添加标签
// 输入新标签后按回车，或粘贴用逗号分隔的多个值。最多选择四项。
import { Select } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <Select.List
      multiple
      tags
      tokenSeparators={[',', '，']}
      maxCount={4}
      label="文档标签"
      placeholder="添加标签"
      options={['组件', '样式', '交互'].map((value) => ({ label: value, value }))}
      filterSort={(a, b) => a.label.localeCompare(b.label, 'zh-CN')}
    />
  )
}

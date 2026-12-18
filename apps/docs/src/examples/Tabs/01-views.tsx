// 切换视图
// 使用方向键切换标签，禁用项会被跳过。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Tabs
      label="项目详情"
      items={[
        { value: 'overview', label: '概览', content: '进行中的任务 · 3' },
        { value: 'done', label: '归档', content: '已完成的任务 · 12' },
        { value: 'admin', label: '管理', disabled: true, content: null },
      ]}
    />
  )
}

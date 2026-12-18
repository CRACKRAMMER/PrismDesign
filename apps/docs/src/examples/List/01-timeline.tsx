// 时间轴
// 按时间顺序显示带有时间标记的事件。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  return <P.List timeline items={['09:30 创建项目', '10:15 提交设计稿', '14:00 评审通过']} />
}

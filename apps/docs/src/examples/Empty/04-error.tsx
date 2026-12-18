// 错误边界
// 用框架的 React 入口捕获子树渲染错误，用 Empty 展示恢复操作。修改 key 可重新挂载。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
import { ErrorBoundary } from '@crackrammer/prism-design-framework/react'
function Preview({ failed }: { failed: boolean }) {
  if (failed) throw Error('示例异常')
  return <p>文档已加载</p>
}
export default function Example() {
  const [failed, set] = useState(false)
  return (
    <ErrorBoundary
      key={String(failed)}
      fallback={
        <P.Empty title="加载失败" action={<P.Button onClick={() => set(false)}>重新加载</P.Button>} />
      }
    >
      <Preview failed={failed} />
      <P.Button onClick={() => set(true)}>模拟渲染异常</P.Button>
    </ErrorBoundary>
  )
}

// 左右分栏
// 第一栏初始宽度为可用空间的 36%，拖动范围为 20% 到 70%。聚焦分隔条后可用左右方向键调整。
import { Splitter } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const panel = { padding: 12, background: 'var(--pd-canvas)', borderRadius: 8, height: 144 }
  return (
    <Splitter defaultValue={36} min={20} max={70} label="目录宽度">
      <div style={panel}>
        <strong>目录</strong>
        <p>概览</p>
        <p>设计规范</p>
      </div>
      <div style={panel}>
        <strong>设计规范</strong>
        <p>在此预览当前章节，拖动左侧分隔条调整阅读空间。</p>
      </div>
    </Splitter>
  )
}

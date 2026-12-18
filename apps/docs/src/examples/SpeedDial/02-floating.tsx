// 容器内悬浮
// 由容器提供定位，操作组向上展开。这里的悬浮效果通过 CSS 组合实现。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [message, setMessage] = useState('选择操作')
  return (
    <div
      style={{
        position: 'relative',
        height: 180,
        background: 'var(--pd-canvas)',
        borderRadius: 8,
        padding: 12,
      }}
    >
      <output>{message}</output>
      <div style={{ position: 'absolute', bottom: 12, right: 12 }}>
        <P.SpeedDial
          trigger="操作"
          items={[
            { value: '收藏', label: '收藏' },
            { value: '分享', label: '分享' },
          ]}
          onChange={setMessage}
        />
      </div>
    </div>
  )
}

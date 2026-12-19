// 展开信息
// 沿触发器末端对齐，保留 10 px 边距。下方不足 160 px 且上方更宽裕时向上展开。第一次按 Esc 退出编辑，再按一次关闭浮层。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [editing, set] = useState(false)
  return (
    <div>
      <P.Popover
        trigger="查看用量"
        align="end"
        viewportPadding={10}
        flipThreshold={160}
        onOpenChange={() => set(false)}
        onEscapeKeyDown={(e) => {
          if (editing) {
            e.preventDefault()
            set(false)
          }
        }}
      >
        <P.Flex vertical>
          已使用 12 GB，共 50 GB。
          {editing ? (
            <P.Input autoFocus aria-label="用量提醒阈值" type="number" defaultValue={40} />
          ) : (
            <P.Button autoFocus onClick={() => set(true)}>
              编辑提醒阈值
            </P.Button>
          )}
        </P.Flex>
      </P.Popover>
    </div>
  )
}

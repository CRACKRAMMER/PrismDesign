// 分步引导
// 用 Dialog 和 Pagination 组织步骤，按 Esc 可随时退出。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [open, set] = useState(false)
  const [page, go] = useState(1)
  const steps = ['填写工作区名称', '邀请协作成员', '创建第一份文档']
  return (
    <>
      <P.Button
        onClick={() => {
          go(1)
          set(true)
        }}
      >
        打开引导
      </P.Button>
      <P.Dialog
        open={open}
        title="使用引导"
        onOpenChange={set}
        footer={
          <>
            <P.Pagination page={page} total={steps.length} onChange={go} />
            {page === steps.length && <P.Button onClick={() => set(false)}>完成</P.Button>}
          </>
        }
      >
        {steps[page - 1]}
      </P.Dialog>
    </>
  )
}

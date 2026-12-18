// 异步确认
// Dialog.Confirm 在请求期间拦截重复提交和关闭，失败后允许重试，成功后由调用方关闭。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [open, set] = useState(false)
  const [failed, fail] = useState(false)
  const [done, finish] = useState(false)
  return (
    <>
      <P.Button
        onClick={() => {
          set(true)
          fail(false)
          finish(false)
        }}
      >
        确认归档
      </P.Button>
      {open && (
        <P.Dialog.Confirm
          open
          title="归档文档？"
          onOpenChange={set}
          confirmLabel={failed ? '再次归档' : '归档'}
          onConfirm={async () => {
            await new Promise((resolve) => setTimeout(resolve, 500))
            if (!failed) {
              fail(true)
              throw Error('模拟网络中断')
            }
            set(false)
            finish(true)
          }}
        >
          首次请求模拟网络中断，重试后完成归档。
        </P.Dialog.Confirm>
      )}
      {done && <span role="status">已归档</span>}
    </>
  )
}

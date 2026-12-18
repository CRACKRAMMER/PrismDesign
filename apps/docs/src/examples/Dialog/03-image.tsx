// 图片预览
// 在对话框内放置自适应宽度的 Image，关闭后焦点返回触发按钮。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const [open, set] = useState(false)
  return (
    <>
      <P.Button onClick={() => set(true)}>打开图片预览</P.Button>
      <P.Dialog open={open} onOpenChange={set} title="图片预览">
        <P.Image
          alt="山间日出"
          style={{ width: '100%' }}
          src={
            'data:image/svg+xml,' +
            encodeURIComponent(
              '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="#dfe9ff"/><circle cx="205" cy="64" r="36" fill="#ffbd64"/><path fill="#817bda" d="M0 145L105 48L270 180H0Z"/><path fill="#413897" d="M50 180L252 70L320 135V180Z"/></svg>',
            )
          }
        />
      </P.Dialog>
    </>
  )
}

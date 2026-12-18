// 回到顶部
// 只滚动当前内容区域，保留页面位置。
import { useRef } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  const ref = useRef<HTMLDivElement>(null)
  return (
    <P.Flex vertical>
      <div ref={ref} tabIndex={0} style={{ height: 96, overflow: 'auto' }}>
        <P.List items={Array.from({ length: 20 }, (_, i) => '第 ' + (i + 1) + ' 行')} />
      </div>
      <P.Button onClick={() => ref.current?.scrollTo({ top: 0 })}>回到顶部</P.Button>
    </P.Flex>
  )
}

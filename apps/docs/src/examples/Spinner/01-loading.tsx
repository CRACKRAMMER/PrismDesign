// 加载状态
// 用 label 说明正在执行的任务。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Flex align="center">
      <P.Spinner label="正在同步" />
      同步中
      <P.Spinner color="green" size="small" label="正在连接" />
    </P.Flex>
  )
}

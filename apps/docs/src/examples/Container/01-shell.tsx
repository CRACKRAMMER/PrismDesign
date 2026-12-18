// 标题栏、侧边栏和状态栏
// 通过 as 指定区域语义，用 fluid 占满所在列。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  return (
    <P.Flex vertical>
      <P.Container fluid as="header" variant="filled">
        设计文档
      </P.Container>
      <P.Grid>
        <P.Container fluid as="aside" variant="outlined">
          目录
        </P.Container>
        <P.Container fluid as="section">
          工作区
        </P.Container>
      </P.Grid>
      <P.Container fluid as="footer" role="status">
        所有修改已保存
      </P.Container>
    </P.Flex>
  )
}

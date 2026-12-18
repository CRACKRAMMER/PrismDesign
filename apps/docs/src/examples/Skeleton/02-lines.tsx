// 标题与段落
// 分别指定标题和段落的尺寸、宽度与行数。默认单行占位也可以独立使用。
import { Skeleton, Flex } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <Flex vertical>
      <Skeleton size="large" widths={['45%']} />
      <Skeleton size="small" rows={4} />
    </Flex>
  )
}

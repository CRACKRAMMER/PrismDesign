// 材质与阴影
// surface 设置背景材质，shadow 控制投影。卡片内容可以独立选择按钮外观。
import { Button, Card, Flex } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <Card surface="glass" shadow="raised">
      <Flex vertical>
        <strong>项目邀请</strong>
        <Button preset="primary" variant="outlined">
          查看详情
        </Button>
      </Flex>
    </Card>
  )
}

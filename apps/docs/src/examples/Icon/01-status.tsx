// 状态图标
// 用路径绘制图标。独立表达状态时，提供可读名称。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Flex align="center">
      <P.Icon aria-label="已通过" color="success" size={24} weight="bold">
        <path d="M3 12l6 6L21 6" />
      </P.Icon>
      <P.Icon color="warning" size={24} aria-label="注意">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 6v8m0 2v2" />
      </P.Icon>
    </P.Flex>
  )
}

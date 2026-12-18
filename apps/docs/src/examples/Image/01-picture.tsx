// 圆角和阴影
// 同一张插图使用不同的边角和阴影。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const src =
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"><rect width="120" height="80" fill="#d5efff"/><circle cx="83" cy="23" r="13" fill="#ffac49"/><path d="M0 64L35 24 85 80H0" fill="#5281b9"/><path d="M34 80L92 40 120 58V80" fill="#224879"/></svg>',
    )
  return (
    <P.Flex wrap>
      <P.Image alt="山景" src={src} width={100} />
      <P.Image alt="山景" src={src} width={100} shape="round" shadow="raised" />
    </P.Flex>
  )
}

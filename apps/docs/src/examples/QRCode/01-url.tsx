// 分享网址
// 传入网址，设置二维码尺寸和边框。
import * as P from '@prism-design/react'
import '@prism-design/react/styles.css'

export default function Example() {
  return (
    <P.QRCode
      label="项目官网"
      value="https://projects.crackrammer.com/prism-design/"
      size={128}
      variant="outlined"
    />
  )
}

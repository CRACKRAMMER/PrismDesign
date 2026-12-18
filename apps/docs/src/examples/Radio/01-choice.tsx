// 单选组
// 同一组使用相同的 name，第二个选项使用自定义颜色。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Flex wrap>
      <P.Radio label="公开" name="access" value="public" defaultChecked />
      <P.Radio label="私密" name="access" value="private" color="#B74861" />
    </P.Flex>
  )
}

// 分栏布局
// 用 Grid 排列同名字段。原生表单可以通过 getAll 取回全部选项。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <P.Grid columns={2}>
      {['文档', '图片', '音频', '视频'].map((v) => (
        <P.Checkbox key={v} name="media" value={v} label={v} />
      ))}
    </P.Grid>
  )
}

// 表单项与校验
// Form.Item 将字段名称、标签和错误说明关联到输入框。
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
export default function Example() {
  return (
    <P.Form
      validate={(data): P.ValidationErrors =>
        String(data.get('title')).trim() ? {} : { title: '请填写标题' }
      }
    >
      <P.Form.Item label="标题">
        <P.Input name="title" />
      </P.Form.Item>
      <P.Button type="submit">校验</P.Button>
    </P.Form>
  )
}

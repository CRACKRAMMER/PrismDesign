// 联动校验
// 修改密码时同步校验确认字段。Form.Watch 读取原生 FormData，提交失败后聚焦第一个错误项。
import { useState } from 'react'
import { Form, Input, Button } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [saved, set] = useState(false)
  return (
    <Form
      validateOn="change"
      rules={{
        password: (d) => (d.get('password') ? '' : '请填写密码'),
        confirm: (d) => (d.get('password') === d.get('confirm') ? '' : '两次输入不一致'),
      }}
      onValuesChange={() => set(false)}
      onValid={() => set(true)}
    >
      <Form.Item label="密码">
        <Input name="password" type="password" autoComplete="new-password" />
      </Form.Item>
      <Form.Item label="确认密码">
        <Input name="confirm" type="password" autoComplete="new-password" />
      </Form.Item>
      <Form.Watch>
        {(data) => (
          <output>{saved ? '已保存' : String(data.get('password') ?? '').length + ' 个字符'}</output>
        )}
      </Form.Watch>
      <Button type="submit" preset="primary">
        保存
      </Button>
    </Form>
  )
}

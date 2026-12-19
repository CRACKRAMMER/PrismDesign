// 动态字段
// 使用稳定的 key 保存输入状态，移动或删除行后按顺序更新 contacts[0].name 这类表单键。
import { Form, Input, Button, Flex } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <Form>
      <Form.List name="contacts">
        {(rows, { add, remove, move }) => (
          <>
            {rows.map((row) => (
              <Flex key={row.key} vertical>
                <Input
                  aria-label={'联系人 ' + (row.index + 1)}
                  name={row.name + '.name'}
                  placeholder="姓名"
                />
                <Flex>
                  <Button disabled={!row.index} onClick={() => move(row.index, row.index - 1)}>
                    上移
                  </Button>
                  <Button onClick={() => remove(row.index)}>移除</Button>
                </Flex>
              </Flex>
            ))}
            <Button onClick={add}>添加联系人</Button>
          </>
        )}
      </Form.List>
    </Form>
  )
}

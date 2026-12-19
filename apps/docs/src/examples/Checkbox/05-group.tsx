// 选项组
// 全选只修改可用项，禁用选项保留已有值。
import { Checkbox } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <Checkbox.Group
      name="permissions"
      vertical
      selectAll="全部权限"
      defaultValue={['read', 'write']}
      options={[
        { value: 'read', label: '查看', disabled: true },
        { value: 'write', label: '编辑' },
        { value: 'share', label: '分享' },
      ]}
    />
  )
}

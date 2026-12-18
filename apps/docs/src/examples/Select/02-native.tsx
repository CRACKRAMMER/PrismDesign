// 原生表单
// Select 通过 name 提交单个值，弹出菜单使用当前设备的系统样式。
import { Select } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  return (
    <Select aria-label="默认权限" name="permission" defaultValue="edit">
      <option value="view">查看</option>
      <option value="edit">编辑</option>
    </Select>
  )
}

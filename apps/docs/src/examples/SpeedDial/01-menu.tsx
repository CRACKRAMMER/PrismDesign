// 快捷操作组
// 展开后选择一个操作，菜单会收起。按 Esc 可取消。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const [status, setStatus] = useState('未选择操作')
  return (
    <P.Flex vertical>
      <P.SpeedDial
        trigger="＋ 新建"
        items={[
          { value: '文档', label: '文档' },
          { value: '文件夹', label: '文件夹' },
        ]}
        onChange={(v) => setStatus('已选择 · ' + v)}
      />
      <output>{status}</output>
    </P.Flex>
  )
}

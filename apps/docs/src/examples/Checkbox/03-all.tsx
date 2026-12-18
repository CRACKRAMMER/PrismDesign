// 全选与半选
// 仅部分渠道选中时，父项显示半选。由项目持有已选值数组。
import { useState } from 'react'
import * as P from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export default function Example() {
  const channels = ['邮件', '桌面', '移动端']
  const [selected, setSelected] = useState(['邮件'])
  return (
    <P.Flex vertical>
      <P.Checkbox
        label="全部渠道"
        checked={selected.length === channels.length}
        indeterminate={selected.length > 0 && selected.length < channels.length}
        onChange={(e) => setSelected(e.target.checked ? channels : [])}
      />
      <P.Divider />
      <P.Flex wrap align="center">
        {channels.map((c) => (
          <P.Checkbox
            key={c}
            label={c}
            checked={selected.includes(c)}
            onChange={(e) =>
              setSelected(e.target.checked ? [...selected, c] : selected.filter((x) => x !== c))
            }
          />
        ))}
      </P.Flex>
    </P.Flex>
  )
}

import { useState, useEffect } from 'react'
import * as P from '@crackrammer/prism-design-react'

export default function App() {
  const [count, set] = useState(0)
  return (
    <P.Card>
      <P.Flex vertical>
        <h2>你好，Prism</h2>
        <P.Button preset="primary" onClick={() => set(count + 1)}>
          点击次数 · {count}
        </P.Button>
      </P.Flex>
    </P.Card>
  )
}

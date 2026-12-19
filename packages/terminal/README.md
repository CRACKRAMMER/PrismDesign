# Prism Design · Terminal

React 19 可选扩展。单独引入组件和样式。

```tsx
import { Terminal } from '@crackrammer/prism-design-terminal'
import '@crackrammer/prism-design-terminal/styles.css'

<Terminal onReady={screen => screen.write("Ready")} readOnly />
```

通过 ref 调用 `write(string | Uint8Array)`、`focus()`、`fit()`、`reset()`。`onInput` 输出原始输入，`onResize` 报告列数与行数，`onLink` 委托宿主处理链接，`onError` 报告引擎加载失败。连接、控制权、恢复会话和移动输入由宿主管理。

在文档站打开 `#extensions/terminal` 查看完整示例和源码。

# 组件边界与组合示例

1.0.0 的[组件目录](../packages/react/registry.json)共有 63 项，按八类组织。每个公开组件拥有独立的外观配置、交互测试或语义契约。固定选项、文案、布局方向和应用业务状态由示例组合。目录、工坊、CLI 与包导出不为这些场景提供别名。

## 按场景选用

| 场景 | 推荐写法 | 可运行示例 |
| --- | --- | --- |
| 系统、浅色、深色 | 用 Select.List 选值，应用控制 PrismProvider 的 mode | [明暗模式](../apps/docs/src/examples/Select/03-mode.tsx) |
| 语言切换 | Segmented 配合 locale | [中英文](../apps/docs/src/examples/Segmented/01-language.tsx) |
| 搜索设置、数字与验证码 | Input 配置 type、inputMode 与 autoComplete，业务过滤留在页面 | [输入示例](../apps/docs/src/examples/Input/) |
| 状态与数字徽标 | Tag 设置 color，状态变化配合 role | [连接状态](../apps/docs/src/examples/Tag/01-status.tsx) |
| 横排、堆叠、间距与工具栏 | Flex 的 vertical、wrap、align、gap 及语义属性 | [弹性布局](../apps/docs/src/examples/Flex/) |
| 自动分栏 | Grid 设置 columns="auto" | [响应式分栏](../apps/docs/src/examples/Grid/01-auto.tsx) |
| 侧边栏、标题栏、状态栏与设置行 | Container 选择语义标签，Flex 排列内容，桌面窗口命令留在模板 | [容器](../apps/docs/src/examples/Container/) |
| 横纵导航、菜单栏和锚点 | Menu 的 orientation、keyboard 和 items[].href | [导航](../apps/docs/src/examples/Menu/) |
| 抽屉、底部面板与图片预览 | Dialog 控制 placement，按需开启 swipeToClose，内容可放 Image | [弹窗](../apps/docs/src/examples/Dialog/) |
| JSON 展示 | CodeBlock 展示格式化字符串 | [格式化](../apps/docs/src/examples/CodeBlock/01-json.tsx) |
| 纯图标操作、回到顶部 | Button 传 iconOnly、icon 与 aria-label，应用指定滚动目标 | [按钮](../apps/docs/src/examples/Button/) |
| 警告、通知、统计与更新 | Card 组合语义角色、onDismiss 与业务操作。悬浮计时通知使用 Toast | [卡片](../apps/docs/src/examples/Card/) |
| 操作结果 | Empty 组合图标、标题、说明与后续操作 | [操作结果](../apps/docs/src/examples/Empty/03-result.tsx) |
| 时间轴 | List 设置 timeline，按时间顺序传入内容 | [时间轴](../apps/docs/src/examples/List/01-timeline.tsx) |
| 异步确认、分步引导 | Dialog.Confirm 接收 Promise，Dialog 组合 Pagination 展示多步内容 | [确认与引导](../apps/docs/src/examples/Dialog/) |
| 密码、前后缀、标签录入 | Input 的 type、附加内容和 Tag 组合 | [输入](../apps/docs/src/examples/Input/) |
| 表单字段、拖放上传 | Form.Item 关联标签，Upload 开启 drop | [字段](../apps/docs/src/examples/Form/) · [拖放](../apps/docs/src/examples/Upload/) |
| 日期时间、起止值 | DatePicker showTime、DatePicker.Range、TimePicker.Range | [日期](../apps/docs/src/examples/DatePicker/) · [时间](../apps/docs/src/examples/TimePicker/) |
| 右键操作、下拉刷新 | Dropdown 的 triggerMode 和 ScrollArea 的 onRefresh | [菜单](../apps/docs/src/examples/Dropdown/) · [刷新](../apps/docs/src/examples/ScrollArea/) |
| 复制、按键和快捷键 | Button 绑定动作，Typography as="kbd" 展示按键，useShortcuts 在应用限定的范围内响应 | [操作](../apps/docs/src/examples/Button/) · [快捷键](../apps/docs/src/examples/CommandPalette/) |
| 渲染失败 | 框架 ErrorBoundary 搭配 Empty，自行决定何时重试 | [错误恢复](../apps/docs/src/examples/Empty/) |

## 仍需要独立验证的行为

- Dialog 管理弹层和焦点，CommandPalette 还要处理搜索、组合输入与命令选择。Tooltip 只补充描述，Popover 可承载交互，Dropdown 负责菜单键盘导航。
- Textarea 保留多行编辑语义。Combobox 允许输入，TreeSelect 从树中选值，Cascader 逐级选择并清理无效路径。
- List 展示线性内容，Table 管理行列、排序和勾选，Tree 管理分支展开。ScrollArea 提供滚动边界和刷新。

- 原生 Select 使用设备菜单并提供原生事件和引用。Select.List 共享外观，管理搜索、分组、批量勾选、焦点和自绘浮层。Dropdown 用于执行动作，默认不承担表单选值。
- Checkbox、Radio、Switch 的表单和读屏语义不同。Tabs 关联选项卡与内容，Menu 用于导航，Segmented 用于互斥选择。
- Dialog.Confirm 处理异步确认、防止重复提交和失败恢复。Dialog 提供弹层管理、关闭拦截和焦点恢复。
- 日期、时间、组合与区间控件共享面板实现，各自处理格式、边界与端点校验。
- InfiniteScroll 管理追加加载和失败重试，VirtualList 管理渲染范围与滚动锚点，两者可以组合。日志查看见[组合示例](../apps/docs/src/examples/VirtualList/02-logs.tsx)。

原 24 项专业待办中已纳入 Splitter、VirtualList、CommandPalette。剩余 21 项见[架构附录 B](../ARCHITECTURE.review.md)。复杂停靠布局继续单列。

[1.1.0 工作计划](ROADMAP-1.1.0.md)逐项列出核心组件验收目标、专业组件分工和[PrismRover 参考方案](PRISMROVER-REFERENCE.md)。五个文件组件优先，音频与视频共用一个可选媒体包，专业扩展尚未发布。

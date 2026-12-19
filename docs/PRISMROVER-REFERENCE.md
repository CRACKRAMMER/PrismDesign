# 从 PrismRover 提炼编辑器、终端与表格

2026-12-19 · [1.1.0 范围](ROADMAP-1.1.0.md) · 核对 PrismRover 的本地工作区，HEAD 为 `57ce6c0`，包含未提交修改。下列路径相对于其 `apps/web/src/components/`。本文记录交互和职责，未复制业务源码或变更 PrismRover 依赖。

## 隔离试接进展

工作区新增了 `documents/DocumentStage.tsx` 和 `documents/FileDocument.tsx`。本次在副本的 FileDocument 中接入 5 个文件视图与 CodeEditor。文件选择、冲突处理和版本校验继续由宿主负责。服务端已有 `fs.createFile`，可直接用于仅新建操作。终端在 `pty/TerminalView.tsx` 保留原有会话控制。下面保留最初观察窗口和职责依据，实际范围见[验收记录](EXTENSIONS-1.1.0.md)。

## 代码编辑

`inspector/FileBrowserEditor.tsx` 用逐行着色预览 Go、TS 和 Markdown。超过 300 行后用 PrismDesign 的 VirtualList。编辑使用 TextField，按工作树与路径保留草稿，Ctrl / ⌘ + S 保存。应用读取文件编码，写入时带上期望版本，避免旧请求更新另一个文件的界面。

[代码预览与草稿](../apps/docs/src/examples/CodeBlock/02-editor.tsx) 用 CodeBlock、Textarea、Segmented 和 VirtualList 演示短文件、千行文件、独立草稿、还原与保存。编辑只更新当前示例内存。300 行是演示阈值。文件系统、编码判定、权限、版本冲突与草稿持久化由应用负责。

1.1.0 已将代码编辑器放进可选的 `code-editor` 包。先确定文档标识、受控文本、只读、保存事件和选区恢复，语言服务及 Worker 按需加载。富文本、Markdown 渲染分别评估，避免把渲染用户内容的逻辑带进纯文本预览。

## 终端

`pty/LazyTerminal.tsx` 按需加载视图。`pty/TerminalView.tsx` 使用 xterm.js、FitAddon 与 WebLinksAddon。视图监听尺寸，容器隐藏时暂缓 fit。移动端使用单独的输入区，控制权变化时切换输入能力。应用还负责会话标识、快照、输出序号、重连和控制权。

1.1.0 已提供独立的 `terminal` 包。公共 React 包、官网首页与默认模板都不加载 xterm.js。

| 接口提案 | 视图负责 | 应用负责 |
|---|---|---|
| `write(bytes)`、`reset()` | 按传入顺序显示字节流，重置缓冲区 | 解码传输封装、去重、补缺、切换会话 |
| `readOnly`、`onInput(data)` | 只读时保留选择和复制，禁止发出输入 | 控制权、权限复核、PTY 生命周期与传输 |
| `fit()`、`onResize(cols, rows)` | 容器恢复可见时适配，只通知有效尺寸变化 | 根据会话能力决定是否同步尺寸 |
| `focus()`、`onLink(url)` | 聚焦实际输入区，链接只发出意图 | 移动输入策略、链接打开策略与用户确认 |

首个样板使用本地字节回放。验证拆分的中文字符、重复挂载卸载、隐藏后恢复、只读切换、组合输入、滚动历史与焦点恢复。通过后再由应用接回真实会话。日志查看仅需要文本和虚拟滚动，继续用[日志示例](../apps/docs/src/examples/VirtualList/02-logs.tsx)。

## 普通表格与高级表格

`modals/SettingsManagementModal.tsx` 中 Bound Devices 使用 flex 列表，主信息与次级标识上下排列，行操作靠右。`inspector/DiffReviewer.tsx` 的双栏用于对照差异。两者都没有通用单元格编辑、树表和电子表格模型。

- [文件管理](../apps/docs/src/examples/Tree/02-manager.tsx) 复用 Table。宽屏保留可排序的名称、大小和操作列。容器窄到 410 px 时，大小移到文件名下方，操作仍可见。只保留所选文件的名称和大小。
- [万行样板](../apps/docs/src/extensions/grid.tsx) 在 `#extensions/grid` 和本地 `integration.html?case=grid-lab` 共用。DataGrid 与 TreeGrid 共享行键、可见行序列、草稿和焦点。分组时增加 100 行分组头。方向键换行换列，Home / End 跳到首尾，Enter 提交，Esc 取消。折叠后按原行键恢复。测试见 [patterns.test.mjs](../tests/patterns.test.mjs)。
- 1.1.0 用一个 `grid` 包提供平铺和树形两个入口。已提供网格和树形网格语义、跨列导航和列宽配置。尚未实现锁列。本地样板仅验证固定行高、一级分组、单个数量字段和按需挂载。Spreadsheet 负责格式解析、工作表与多格粘贴，列入首批文件组件，保存与保真要求见[工作计划](ROADMAP-1.1.0.md)。

# Prism Design 组件复审

2026-12-19 · 1.0.0 · [在线组件目录](https://projects.crackrammer.com/prism-design/#components/Button)

## 复审结论

1.0.0 保留上一版的组件边界，补充原生宿主保护、编辑器分层退出、密码输入可选操作、逻辑末端定位、动态行高、稳定样式接口、按组件样式和工坊预设导出。现有 63 个组件、125 个可独立运行的代码示例。按钮、标签、输入、布局、菜单与对话框等组合场景见[组件清单](COMPONENT_SCOPE.md)。应用升级需要调整导入、JSX 和配置，详见[版本说明](../releases/1.0.0.md)。

颜色检查覆盖 16 个公开 color 字段、浅深色值、实心按钮的前景色、无效输入、名称冲突、工坊导出与类型补全。另检查菜单跳过禁用选项、三种弹窗关闭、明暗切换的作用域和失效文档链接。

成员权限示例原先用通用浮层的内容宽度，列表收缩到 140 px，还沿用了多选的关闭按钮。现在按实际触发器定位，单选自动收起。选中状态显示勾号，键盘焦点与选中状态分别表示。测试覆盖窗口缩放、Esc 取消、再次展开、Tab 顺序、首次外点及防止误提交。多选和底部面板继续提供显式关闭。

标签原来直接输出浏览器按钮，示例收到移除事件后只更新提示。现在关闭键与通知共用图标及焦点样式，示例移除实体并提供撤销。密码框的显隐文字原来会被宽输入框挤到换行，现改为内部定宽图标。起止时间原来交给系统控件，现使用主题面板与 24 小时值。日期时间分步选择，避免滚动后误触。数值框、滑块示例补了可访问名称，排序表头取消系统按钮外观。

所有组件页都提供对应的 TSX 源码、复制、重置和直达链接。点击目录中可见的组件保持目录滚动位置。日期和时间视图预留相同空间，时间列仅在内部滚动。

### 1.0.0 本地候选验收

本轮补齐 [稳定性回归](../tests/stable.test.mjs) 和 [跨项目交互](../tests/integration.test.mjs)。原生表单关闭保护、输入框清空、存储切换、短页加载、提交按钮、选择控件引用、延迟挂载、确认重试、浮层重排和路由恢复均已验证。另覆盖了虚拟列表初次测量与用户滚动发生在同一帧的情况。

[八项组件增强](COMPONENT_ENHANCEMENTS.md)增加 11 个 TSX 示例，覆盖联动表单、长列表、表格、日期、颜色、选项组和紧凑布局。第三轮复审同时补齐工坊数值清空、模板跨页排序、树形标签、受控提及、无坐标点击、Shadow DOM 宿主与边框对比度。工作区测试 140 项通过。Chromium、Firefox、WebKit 分别通过 99 项组件、集成和稳定性测试。63 个页面在 360 和 1280 px 下共 378 次检查通过。各套测试有重叠。

工坊与独立工程对照曾在命令面板边缘和颜色选择器渐变出现单通道差值 1。测试先比较原始布局与样式，再对齐样例网格的截图原点，依次在同一标签页加载两个站点。各自连续两帧稳定后逐字节比较。连续两轮完整对照均通过 168 对截图、5,292 次组件检查和五个模板构建。上述结果来自本地候选构建。[官网部署记录](../WEBSITE.md)与[正式版说明](../releases/1.0.0.md)可供核对。

### preview.8 验收记录

- 79 项自动测试通过。四套隔离消费工程均完成锁文件重装、严格类型、SSR、生产构建和 22 项交互测试。新增 6 项覆盖原生弹层、手势中断、编辑退出、逻辑对齐、输入与动态测高，另在 Firefox 与 WebKit 中通过。
- 63 个组件页在 Chromium、Firefox、WebKit 下各测 360 与 1280 像素宽度，378 页次未发现脚本所查问题。各引擎原有 21 项交互测试通过。六套配置和混合外观完成 168 对截图、5,292 次组件对照。
- 复审中发现按需导入的通用 font 规则会覆盖先前组件的行高。已改为逐条选择器筛选，增加正反导入顺序测试。63 份演示的采样计算样式与全量入口一致。独立样式包含共享规则，使用多个入口仍可能增加体积。
- 测试结果适用于库和隔离工程。桌面原生容器、Android 真机和读屏软件需要在应用内验证。

### preview.8 发布后复核

[GitHub 预发布版](https://github.com/CRACKRAMMER/PrismDesign/releases/tag/v0.2.0-preview.8) 的归档通过 30 项校验。24 个公开 npm 包的 SHA-256 与清单一致，版本和 preview 标签已核对。四套隔离环境从公开仓库安装后各通过 22 项交互测试。首次 pnpm 验证读到旧的 preview.7 元数据，验证脚本现为公开首装单独创建临时缓存，再按锁文件离线安装。另验公开 CLI 生成的 Minimal 工程、framework 依赖及六套 JSON 快照。

### preview.7 验收记录

| 检查 | 结果 | 覆盖范围 |
| --- | --- | --- |
| 构建、类型和测试 | 70 项通过 | 本地构建、服务端渲染、交互、CLI 和项目配色 |
| 三引擎逐页检查 | 378 页次，无脚本报告问题 | 63 项分别检查 360 与 1280 像素宽度。自动巡检之外补看了关键组件截图 |
| 交互专项 | Chromium、Firefox、WebKit 各通过 21 项 | 含追加、重试、长列表节点数量与前插、键盘和失焦恢复 |
| 工坊与独立工程 | 168 对截图一致，共 5,292 次组件对照 | 同一浏览器和配置下对比。未验证各浏览器像素完全相同 |
| 模板与安装 | 五个模板构建通过，四套模拟项目依赖各通过 16 项接入测试 | 未改动四个业务仓库 |

### 跨端使用

- 统一外观用 Select.List、日期时间系列及 ColorPicker。原生 Select 仍保留表单、事件和 ref 语义，展开面板随平台变化。日期、时间和颜色的 native 选项同理。默认面板用文本输入，可按 ↓ 打开、Esc 取消。日期及时间约束沿用浏览器的校验能力。保存前检查有效性，尤其是手输未完成的内容。
- Checkbox、Radio、Switch、Slider、Progress 保留原生语义，主题控制外观。强制颜色模式尊重系统高对比度。文件、输入法、软键盘、复制权限仍由设备管理。Dialog、浮层和折叠项使用平台的语义与焦点机制，旧 WebView 需要设备验证。
- 组件样式使用 PrismProvider 与全量或按组件的 CSS 入口。应用在公开变量和 data-slot 上覆盖样式，避免依赖 CSS Modules 生成名。跨端统一目标包括颜色、尺寸、焦点、禁用和反馈，系统字体及平台辅助功能仍可能有差异。

### 验证方法

```sh
pnpm run release:prepare
pnpm exec playwright install chromium firefox webkit
pnpm run review:components chromium firefox webkit
pnpm run test:appearance
for browser in chromium firefox webkit; do
  PD_TEST_ENGINE=$browser node --test tests/components.test.mjs || exit 1
done
# 可选，验证已经公开的演示站
PD_LIVE_WEBSITE=1 node --test tests/components.test.mjs
```

按 [registry.json](../packages/react/registry.json) 枚举 63 项。Chromium 在六套工坊预设、明暗两种模式检查示例挂载。另用三引擎分别检查 360 像素触控深色 Material 和 1280 像素浅色 Fluent，记录页面及示例溢出、空白、默认按钮外观、选择面板、裁切、控件命名线索和异常请求。结果位于 `.artifacts/component-review/`。设置 CAPTURE=1 可保存代表性截图。

下表逐项记录代码与示例的检查要点。挂载检查只覆盖初始状态，具体操作回归见 [组件交互测试](../tests/components.test.mjs)、[控件契约](../tests/preview.test.mjs) 和 [接入场景](../tests/integration.test.mjs)。触控模拟未覆盖真机输入法、系统返回链路与读屏软件。命名线索检查也不能替代读屏验收。

## 通用组件（4）

| 组件 | 样式与语义 | 交互及边界 |
| --- | --- | --- |
| [Button](https://projects.crackrammer.com/prism-design/#components/Button) | 变体、项目色与图标位置 | iconOnly 需提供图标和可访问名称，加载中禁止重复点击 |
| [Icon](https://projects.crackrammer.com/prism-design/#components/Icon) | SVG 尺寸与当前颜色 | 装饰图标由外部按钮提供动作名称 |
| [Link](https://projects.crackrammer.com/prism-design/#components/Link) | 强调色链接 | 保留键盘、地址和新窗口行为 |
| [Typography](https://projects.crackrammer.com/prism-design/#components/Typography) | 继承主题字族与字号 | as 指定实际标题或段落语义 |

## 布局（7）

| 组件 | 样式与语义 | 交互及边界 |
| --- | --- | --- |
| [Flex](https://projects.crackrammer.com/prism-design/#components/Flex) | 方向、对齐、换行与间距 | gap 可覆盖默认间距，纵排显式设置 vertical |
| [Grid](https://projects.crackrammer.com/prism-design/#components/Grid) | 固定列数或自动换列 | 窄容器中自动列不会超过可用宽度 |
| [Divider](https://projects.crackrammer.com/prism-design/#components/Divider) | 主题色细线 | 只分隔内容 |
| [Splitter](https://projects.crackrammer.com/prism-design/#components/Splitter) | 百分比分栏与拖动 | 方向键、Home、End、受控上下限及两个方向 |
| [Container](https://projects.crackrammer.com/prism-design/#components/Container) | 语义区域、宽度与内边距 | as 选择标签，fluid 取消最大宽度 |
| [ScrollArea](https://projects.crackrammer.com/prism-design/#components/ScrollArea) | 限高滚动 | 内部滚动不应带动弹层重定位。onRefresh 在顶部下拉或点击刷新时触发 |
| [AppShell](https://projects.crackrammer.com/prism-design/#components/AppShell) | 页头、侧栏、正文和页脚 | 侧栏显隐交给宿主 |

## 导航（8）

| 组件 | 样式与语义 | 交互及边界 |
| --- | --- | --- |
| [Menu](https://projects.crackrammer.com/prism-design/#components/Menu) | 横向或纵向导航，当前页标记 | keyboard 启用方向键与首尾跳转，跳过禁用项。href 生成链接 |
| [CommandPalette](https://projects.crackrammer.com/prism-design/#components/CommandPalette) | 命令筛选与执行 | 方向键跳过禁用项，输入法确认不执行，关闭恢复焦点 |
| [Tabs](https://projects.crackrammer.com/prism-design/#components/Tabs) | 标签与内容区 | 方向键切换，核对当前项与面板关联 |
| [Breadcrumb](https://projects.crackrammer.com/prism-design/#components/Breadcrumb) | 斜线分隔 | 分隔符对读屏隐藏，链接由页面传入 |
| [Pagination](https://projects.crackrammer.com/prism-design/#components/Pagination) | 页码与前后按钮 | 检查首尾边界和页码回调 |
| [Steps](https://projects.crackrammer.com/prism-design/#components/Steps) | 当前进度强调 | 用于展示步骤，前进逻辑由页面处理 |
| [Dropdown](https://projects.crackrammer.com/prism-design/#components/Dropdown) | 触发器和选项菜单 | 选中即收起，Esc 逐层关闭。支持右键和 Shift+F10 |
| [SpeedDial](https://projects.crackrammer.com/prism-design/#components/SpeedDial) | 圆角触发器与关闭图标 | 展开后具有关闭名称，外点收起 |

## 表单与输入（5）

| 组件 | 样式与语义 | 交互及边界 |
| --- | --- | --- |
| [Form](https://projects.crackrammer.com/prism-design/#components/Form) | 字段与提交错误纵向排列 | 校验结果过期时丢弃，重置清除提示。Form.Item 关联标签 |
| [Input](https://projects.crackrammer.com/prism-design/#components/Input) | 清空键及首尾装饰 | 清空后焦点回到输入框，尊重只读和禁用。密码显隐与输入框附加内容 |
| [Textarea](https://projects.crackrammer.com/prism-design/#components/Textarea) | 多行边框和内边距 | 合并外部类名，保留编辑及 ref |
| [Mentions](https://projects.crackrammer.com/prism-design/#components/Mentions) | 候选按钮列表 | 匹配提及词并回填文本 |
| [Upload](https://projects.crackrammer.com/prism-design/#components/Upload) | 主题按钮和文件名 | 系统选文件，取消、重试交给回调。drop 使用同一文件处理入口 |

## 选择控件（12）

| 组件 | 样式与语义 | 交互及边界 |
| --- | --- | --- |
| [Checkbox](https://projects.crackrammer.com/prism-design/#components/Checkbox) | 勾选与半选 | 保留原生 change、ref 和外部标签 |
| [Radio](https://projects.crackrammer.com/prism-design/#components/Radio) | 圆形选中标记 | 同名互斥和键盘操作 |
| [Switch](https://projects.crackrammer.com/prism-design/#components/Switch) | 滑轨和滑块 | 保留原生勾选值并支持无包裹标签 |
| [Slider](https://projects.crackrammer.com/prism-design/#components/Slider) | 轨道、滑块与焦点 | 方向键调值，核对标签和步长 |
| [Segmented](https://projects.crackrammer.com/prism-design/#components/Segmented) | 当前段高亮 | 单选组支持方向键与禁用项 |
| [Rating](https://projects.crackrammer.com/prism-design/#components/Rating) | 星标与选中态 | 返回点击的评分值 |
| [Select](https://projects.crackrammer.com/prism-design/#components/Select) | 原生表单和自绘面板共享外观 | Select.List 单选也使用数组，明暗示例局部应用选择值 |
| [Combobox](https://projects.crackrammer.com/prism-design/#components/Combobox) | 输入及过滤列表 | 方向键、回车、Esc 与输入法组合 |
| [TreeSelect](https://projects.crackrammer.com/prism-design/#components/TreeSelect) | 选项按层级缩进 | 扁平化单选，节点值需要唯一 |
| [Transfer](https://projects.crackrammer.com/prism-design/#components/Transfer) | 待选与已选两列 | 按值移动项目，禁用项保留 |
| [Cascader](https://projects.crackrammer.com/prism-design/#components/Cascader) | 分级选择面板 | 上级变化移除失效的下级路径 |
| [ColorPicker](https://projects.crackrammer.com/prism-design/#components/ColorPicker) | 色板、RGB 滑块与色值 | 草稿确认后写入十六进制颜色 |

## 日期与时间（3）

| 组件 | 样式与语义 | 交互及边界 |
| --- | --- | --- |
| [Calendar](https://projects.crackrammer.com/prism-design/#components/Calendar) | 星期标题与日期网格 | 方向键按日或周移动，选择返回本地日期 |
| [DatePicker](https://projects.crackrammer.com/prism-design/#components/DatePicker) | 主题月历 | 切换月份，遵守起止限制，选日提交。showTime 切换面板保持锚点，Range 共用外观 |
| [TimePicker](https://projects.crackrammer.com/prism-design/#components/TimePicker) | 24 小时分列 | 上下键和首尾键调整，确认后提交。Range 支持起止值 |

## 数据展示（16）

| 组件 | 样式与语义 | 交互及边界 |
| --- | --- | --- |
| [Avatar](https://projects.crackrammer.com/prism-design/#components/Avatar) | 圆形头像与缺省文字 | 无地址时使用替代文字前两位 |
| [Tag](https://projects.crackrammer.com/prism-design/#components/Tag) | 状态、徽标与移除按钮 | 调用方控制移除与恢复 |
| [Card](https://projects.crackrammer.com/prism-design/#components/Card) | 容器与提示内容 | onDismiss 触发关闭请求，应用控制显隐及播报角色 |
| [Image](https://projects.crackrammer.com/prism-design/#components/Image) | 限制最大宽度 | 懒加载并要求传入 alt |
| [Table](https://projects.crackrammer.com/prism-design/#components/Table) | 主题表头与行选择框 | 列排序更新 aria-sort，行选择按键值回传 |
| [Tree](https://projects.crackrammer.com/prism-design/#components/Tree) | 缩进与折叠标记 | 父项展开，叶项触发选择 |
| [List](https://projects.crackrammer.com/prism-design/#components/List) | 默认无序列表，时间轴使用有序列表 | 内容顺序由应用提供 |
| [VirtualList](https://projects.crackrammer.com/prism-design/#components/VirtualList) | 按需挂载可见行 | 自动测高或逐行指定高度，历史前插保持可见记录，底部可组合加载 |
| [InfiniteScroll](https://projects.crackrammer.com/prism-design/#components/InfiniteScroll) | 加载、重试和结束状态 | 观察器与手动入口共用防重逻辑 |
| [Collapse](https://projects.crackrammer.com/prism-design/#components/Collapse) | 折叠摘要和展开内容 | 保留 details、summary 键盘行为 |
| [Descriptions](https://projects.crackrammer.com/prism-design/#components/Descriptions) | 键值分列 | 读取标签与对应值 |
| [Carousel](https://projects.crackrammer.com/prism-design/#components/Carousel) | 单项内容与页码 | 手动翻页，空列表显示 Empty |
| [QRCode](https://projects.crackrammer.com/prism-design/#components/QRCode) | 画布与替代名称 | 按需加载编码器，编码失败时需业务兜底 |
| [CodeBlock](https://projects.crackrammer.com/prism-design/#components/CodeBlock) | 等宽代码及独立横向滚动 | 保留换行和选择复制 |
| [DiffViewer](https://projects.crackrammer.com/prism-design/#components/DiffViewer) | 两栏对齐增删行 | 检查开头插入与换行差异，大文件需评估耗时 |
| [Watermark](https://projects.crackrammer.com/prism-design/#components/Watermark) | 低透明覆盖层 | 跳过指针事件及读屏，不阻挡内容 |

## 弹层与反馈（8）

| 组件 | 样式与语义 | 交互及边界 |
| --- | --- | --- |
| [Dialog](https://projects.crackrammer.com/prism-design/#components/Dialog) | 居中、两侧或底部 | Esc 关闭与焦点恢复。按需启用侧滑并排除冲突区域。Dialog.Confirm 在请求中阻止重复提交，失败后可重试 |
| [Popover](https://projects.crackrammer.com/prism-design/#components/Popover) | 相对触发器定位 | 随外部滚动重定位，内部滚动保留位置 |
| [Tooltip](https://projects.crackrammer.com/prism-design/#components/Tooltip) | 提示层和描述关联 | 悬停与焦点进入显示，离开收起 |
| [Toast](https://projects.crackrammer.com/prism-design/#components/Toast) | 浮动通知视口 | 队列由应用持有，支持暂停、续计与关闭内置计时 |
| [Spinner](https://projects.crackrammer.com/prism-design/#components/Spinner) | 圆形加载状态 | 提供可访问的加载名称 |
| [Progress](https://projects.crackrammer.com/prism-design/#components/Progress) | 统一轨道及进度色 | 传入进度值并保留原生进度语义 |
| [Skeleton](https://projects.crackrammer.com/prism-design/#components/Skeleton) | 头像、多行与可选动效 | 尊重降低动效偏好，加载完成显示子内容 |
| [Empty](https://projects.crackrammer.com/prism-design/#components/Empty) | 空状态插图与说明 | 支持替换插图、恢复操作与语言包 |

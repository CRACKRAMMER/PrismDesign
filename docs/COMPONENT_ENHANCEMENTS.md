# Prism Design 1.0.0 组件增强

本轮增强 8 个现有组件，增加 11 个独立 TSX 示例。下列示例包含导入、样式和可直接运行的组件。使用 React 19 和同一版的 Prism Design 包。完整入口见[组件清单](COMPONENT_SCOPE.md)。

## 表单与选项

- **Form** · [联动校验](../apps/docs/src/examples/Form/02-watch.tsx)与[动态联系人](../apps/docs/src/examples/Form/03-array.tsx)。按字段名提供 `rules`，每条规则读取整份 FormData，同步或异步返回错误文本。空白消息视为通过。默认提交时校验，`validateOn="change"` 会在输入时重新计算规则，过期校验结果会被丢弃。提交失败时聚焦首个可用错误字段，`scrollToError={false}` 关闭自动滚动。通过 `onValuesChange(data, field)` 观察输入，或用 `Form.Watch` 在挂载后渲染依赖值。
- **Form.List** 在上述 Form 下提供 `add()`、`remove(index)`、`move(from, to)`，默认一行，可传 `initialCount`。使用 `row.key` 作为 React 键，`row.name` 拼接字段路径。提交的 `contacts[0].name` 是 FormData 原始键。对象映射由应用处理。
- **Checkbox** · [选项组](../apps/docs/src/examples/Checkbox/05-group.tsx)。`Checkbox.Group` 接收 `options`、`value` 或 `defaultValue` 和数组回调 `onChange`。可用 `vertical` 纵排。传入 `selectAll` 文案开启全选与半选。全选时保留禁用项原值。读取同名原生字段请用 `FormData.getAll`，禁用控件不会进入原生提交。
- **Select** · [标签与分词](../apps/docs/src/examples/Select/04-tags.tsx)和[一万条选项](../apps/docs/src/examples/Select/05-long.tsx)。使用 `Select.List` 的 `multiple tags` 组合，配置 `tokenSeparators`、`filterSort` 与 `maxCount`。单行等高、无分组的列表可开启 `virtual`，默认行高 40 px，也可传 `{ itemHeight: 48 }`，最低 24 px。分组时完整渲染。输入达到上限时保留未处理的片段。分词优先使用精确值，再匹配标签，标签支持大小写变体。原生 Select 继续使用系统弹层。

## 日期与颜色

- **DatePicker** · [年、月、ISO 周](../apps/docs/src/examples/DatePicker/07-period.tsx)和[日期格式与受控区间](../apps/docs/src/examples/DatePicker/08-format.tsx)。`picker` 可取 date、year、month、week。周以星期一开始，跨年按 ISO 周年计算。单日 `format` 支持 YYYY-MM-DD、YYYY/MM/DD、DD/MM/YYYY、MM/DD/YYYY，显示、值和提交格式保持一致，日期边界仍用 ISO。通过 `disabledDate` 限制可选项。`DatePicker.Range` 的 `value` 或 `defaultValue` 使用起止字符串二元组，`onChange` 返回整组。两端互相限制，清空用两个空字符串。
- **ColorPicker** · [自定义色板与渐变](../apps/docs/src/examples/ColorPicker/05-gradient.tsx)。通过 `presets` 提供色板。开启 `alpha` 后可使用 #RRGGBBAA。开启 `gradient` 后支持两个色标和角度，例如 `linear-gradient(90deg, #2255ff, #10bb8880)`。请将渐变用于 CSS background，多色标及任意 CSS 表达式不在当前解析范围。

## 数据展示与布局

- **Table** · [筛选、分页、固定列与展开](../apps/docs/src/examples/Table/02-filter.tsx)。指定稳定的 `rowKey` 和列 `key`。通过列的 `sort` 比较函数、`filters` 选项和可选 `onFilter` 处理本地数据。受控时传表级 `sort`（列键 key 和方向 asc 或 desc，null 表示不排序）、`filters`（列键到筛选值）、`pagination={{ pageSize, page }}`，在 `onChange` 中接收 sort、filters、page。页码从 1 开始，改变排序或筛选会请求回到第一页。可启用 `stickyHeader`、列的 `fixed="start"` 或 `fixed="end"` 和 `expandedRowRender`。本地分页请传入全量数据，按筛选、排序、分页的顺序处理。非受控页码随数据缩减收敛，受控页码由项目更新。服务端取数及跨页状态由项目管理。
- **VirtualList** · [聊天记录](../apps/docs/src/examples/VirtualList/04-chat.tsx)。`followOutput` 初始定位底部，停在底部时跟随追加数据，向上阅读时保留位置。开启 `measure` 后用 `itemHeight` 估计未测量行高。前插历史时请按稳定 ID 设置 `itemKey`。离屏卸载的草稿和业务状态仍由应用持有。
- **Flex** · [紧凑工具栏与分隔符](../apps/docs/src/examples/Flex/05-compact.tsx)。普通布局通过 `separator` 插入分隔内容。`compact` 接合横向或纵向相邻控件边框，优先于 gap 与 separator，支持直接放入按钮和带清空、密码切换操作的 Input。

## 交互细节

- TreeSelect 使用唯一的 value。重复时保留前序遍历的首个节点，缩进只在选项列表内展示。Cascader 切换父项时重建子级。
- Mentions 可传 `value` 和 `onChange` 或使用 `defaultValue`。在光标位置按前缀查找用户，选择后输入焦点回到提及内容之后。
- 覆盖交互边框颜色请用 `--pd-control-border-color`。默认跟随 `--pd-muted`，装饰分隔线沿用 `--pd-border`。自定义背景、透明材质和配色需在项目中检查对比度。

另见[与 Ant Design 的能力对照](ANT_DESIGN_GAP.md)、[版本说明](../releases/1.0.0.md)及[回归测试](../tests/stable.test.mjs)。

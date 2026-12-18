# Prism Design 与 Ant Design 组件对照

Prism Design 0.2.0-preview.8 · [当前组件清单](COMPONENT_SCOPE.md)

参考 [Ant Design 总览](https://ant.design/components/overview-cn/)和[日期选择框文档](https://ant.design/components/date-picker-cn/)，以具体操作划分示例。Prism 的 63 个组件页共用检索、交互调试和 API 表。114 个独立示例可复制、重置并通过链接访问。对照以实际功能为准，组件计数受复合控件和应用场景的划分影响。

## 同名组件还缺哪些能力

| 场景与官方参考 | Prism 现状 | 主要差距或需要手动组合的部分 |
| --- | --- | --- |
| [日期和区间](https://ant.design/components/date-picker-cn/) | 月历选日、键盘导航、24 小时时间面板、min/max、分步日期时间、同日时间区间 | 年季月周选择、自定义显示格式和输入掩码、禁用回调、预设区间、多选、双面板范围高亮及受控区间 |
| [按钮](https://ant.design/components/button-cn/) | color、variant、preset、图标位置、三档尺寸、禁用和加载 | 占满宽度可设置 style，图标需由项目提供 |
| [弹性布局](https://ant.design/components/flex-cn/) | Flex 支持 vertical、wrap、align、justify、gap 和 spacing | 分隔符、紧凑控件组与边框衔接 |
| [复选框](https://ant.design/components/checkbox-cn/) | 受控、非受控、禁用、半选、原生事件与 ref。数组和全选可由父级实现 | 缺少 Group 的数组值、统一禁用与布局接口。全选时应保留禁用项的既有值 |
| [颜色](https://ant.design/components/color-picker-cn/) | 六位十六进制输入、固定色板、RGB 滑块和确认 | 透明度、渐变色、编码切换、可配置色板、触发器和面板插槽 |
| [悬浮操作](https://ant.design/components/float-button-cn/) | SpeedDial 负责开关、选择和退出，Button 示例滚动指定容器 | 固定位置、按方向展开的操作组、受控开关、角标、滚动目标和显示阈值 |
| [表单](https://ant.design/components/form-cn/) | FormData、异步表单校验、错误关联与过期结果丢弃 | 字段监听、依赖联动、嵌套路径、动态列表、按字段校验及滚动到错误项 |
| [选择器](https://ant.design/components/select-cn/) | 原生 Select 和支持分组搜索、多选、半选、批量操作的 Select.List | 标签创建与分词、搜索排序、最大选择数、响应式折叠及大列表性能。异步请求策略留给应用 |
| [表格](https://ant.design/components/table-cn/) | 单列本地排序、受控行选择、自定义单元格和加载反馈 | 筛选、受控排序与分页联动、固定表头和列、展开行。虚拟化与高级编辑留给后续专业项目 |

本地实现可定位到 [按钮](../packages/react/src/button.tsx)、[表单与基础控件](../packages/react/src/basic.tsx)、[日期和颜色](../packages/react/src/pickers.tsx)、[区间及表格](../packages/react/src/controls.tsx)、[选择列表](../packages/react/src/selection-list.tsx) 和 [示例源码](../apps/docs/src/examples/)。

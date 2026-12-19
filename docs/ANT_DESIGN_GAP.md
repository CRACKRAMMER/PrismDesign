# Prism Design 与 Ant Design 组件对照

Prism Design 1.0.0 · [当前组件清单](COMPONENT_SCOPE.md)

参考 [Ant Design 总览](https://ant.design/components/overview-cn/)和[日期选择框文档](https://ant.design/components/date-picker-cn/)，以具体操作划分示例。Prism 的 63 个组件页共用检索、交互调试和 API 表。125 个独立示例可复制、重置并通过链接访问。对照以实际功能为准，组件计数受复合控件和应用场景的划分影响。

## 同名组件还缺哪些能力

| 场景与官方参考 | Prism 现状 | 主要差距或需要手动组合的部分 |
| --- | --- | --- |
| [日期和区间](https://ant.design/components/date-picker-cn/) | 日、ISO 周、月、年面板，日期格式、禁用回调、受控区间、起止互相约束和区间高亮 | 季度、多选、输入掩码、双面板和跨日时间区间 |
| [按钮](https://ant.design/components/button-cn/) | color、variant、preset、图标位置、三档尺寸、禁用和加载 | 占满宽度可设置 style，图标需由项目提供 |
| [弹性布局](https://ant.design/components/flex-cn/) | 横纵布局、换行、对齐、间距、分隔符和紧凑控件组 | 复杂复合控件的边框衔接需项目处理 |
| [复选框](https://ant.design/components/checkbox-cn/) | Checkbox.Group 数组值、受控和非受控、全选、统一禁用及纵向排列 | 跨页批量选择范围由项目指定 |
| [颜色](https://ant.design/components/color-picker-cn/) | 自定义色板、RGB 与透明度、双色线性渐变与角度 | 多色标、编码切换、触发器和面板插槽 |
| [悬浮操作](https://ant.design/components/float-button-cn/) | SpeedDial 负责开关、选择和退出，Button 示例滚动指定容器 | 固定位置、按方向展开的操作组、受控开关、角标、滚动目标和显示阈值 |
| [表单](https://ant.design/components/form-cn/) | 原生 FormData、字段规则、联动、字段监听、动态列表和错误聚焦 | 保留原生字段键，嵌套对象的序列化与反序列化由项目处理 |
| [选择器](https://ant.design/components/select-cn/) | 原生 Select 与 Select.List，分组搜索、多选、标签分词、排序、最大数量和等高虚拟滚动 | 响应式标签折叠、分组虚拟化与异步查询策略 |
| [表格](https://ant.design/components/table-cn/) | 按键受控排序、筛选、分页、选中、展开、固定表头和列 | 服务端分页、虚拟化和高级编辑 |

本地实现可定位到 [按钮](../packages/react/src/button.tsx)、[表单与基础控件](../packages/react/src/basic.tsx)、[日期和颜色](../packages/react/src/pickers.tsx)、[区间及表格](../packages/react/src/controls.tsx)、[选择列表](../packages/react/src/selection-list.tsx) 和 [示例源码](../apps/docs/src/examples/)。

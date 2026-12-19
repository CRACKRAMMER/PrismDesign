# @crackrammer/prism-design-react

PrismDesign 的 React 19 组件包。提供 63 个组件，均支持独立外观属性、局部配置与项目预设。

宿主需要 React 19 和 React DOM 19。ESM 工程从包入口导入组件，在应用入口加载一次样式。

```tsx
import { Button, PrismProvider, Select } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export function Example() {
  return (
    <PrismProvider className="settings" mode="system">
      <Select aria-label="语言" className="language">
        <option value="zh">中文</option>
        <option value="en">English</option>
      </Select>
      <Button preset="primary">保存</Button>
    </PrismProvider>
  )
}
```

```css
@layer pd.override {
  .settings[data-pd-root] { --pd-h: 34px; }
  .settings [data-slot="select"].language { max-width: 16rem; }
}
```

Select、Textarea 和 Switch 同时保留基础类与项目类。Switch 的类名和 ref 作用于原生 input，外层自带 label。升级时请复测控件尺寸与焦点。请使用公开的 CSS 变量和状态标记，避免依赖生成类名。

自有代码使用 MIT 许可。完整文本见包内 LICENSE。

## 复杂选择

保留原生 `Select` 的值、事件与表单行为。需要自定义面板时可用 `Select.List`。它以唯一的字符串作为选项标识，单选也返回数组，提交表单时由宿主映射字段。单选下拉选中即收起，按 Esc 可取消。多选和底部面板保留关闭按钮。

```tsx
import { Select } from '@crackrammer/prism-design-react'

export function Nodes() {
  return (
    <Select.List
      label="节点"
      multiple
      defaultValue={['system']}
      options={[
        { value: 'system', label: '系统默认', disabled: true },
        { value: 'local', label: '本地', group: '可用', description: '当前设备' },
        { value: 'remote', label: '远端', group: '可用' },
      ]}
      bulkValues={['local', 'remote']}
      sheetWhen={(width) => width < 768}
      onChange={(keys) => console.log(keys)}
    />
  )
}
```

- 值、检索词、展开状态分别可用 `value/onChange`、`query/onQueryChange`、`open/onOpenChange` 控制。客户端以 `sheetWhen(width, count)` 决定面板位置，数量取过滤前的选项数。切换位置保持原控件。
- 批量仅作用于当前筛选结果中启用且在 `bulkValues` 范围内的值。省略范围表示所有可见且启用的项。禁止单独修改需另设 `disabled`。锁定、离页和其他未命中项保留。使用 `filter`、`renderOption` 或直接调用 `useSelection` 自定义列表，`batch(group)` 可获取单组的全选与半选属性。
- 键盘向下键展开，上下键跳过禁用项，回车确认，Esc 收起。输入法组字期间不触发确认。数据请求、跨页全选、权限和过期请求处理由应用负责。

## 弹层与返回

已有菜单可单独使用 `FloatingPanel`。复合触发器可将主按钮和清空按钮的共同容器传给 `anchor`，再用 `returnFocusRef` 指定关闭后回焦的主按钮。普通触发器将触发元素的 ref 传给 `anchor`，用 `open` 控制显示并在 `onDismiss` 中更新状态。`focusOnOpen` 可优先聚焦带有 `data-pd-autofocus` 的部件。容器优先使用有效的 `container`，模态内拒绝越出弹窗，默认沿用附近的主题。支持 `top`、`bottom`、`sheet`。为避免裁剪，目标浏览器需支持原生 Popover API。

```tsx
import { useRef, useState } from 'react'
import { FloatingPanel, handleBack } from '@crackrammer/prism-design-react'

export function LegacyMenu() {
  const anchor = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  return <>
    <button type="button" ref={anchor} onClick={() => setOpen(!open)}>选择</button>
    <FloatingPanel anchor={anchor} open={open} onDismiss={() => setOpen(false)} focusOnOpen>
      <button type="button" onClick={() => setOpen(false)}>完成</button>
    </FloatingPanel>
  </>
}

export function onSystemBack(navigateBack: () => void) {
  if (!handleBack()) navigateBack()
}
```

完全自绘可分别使用 `usePortalContainer`、`useFloatingPosition`、`useLayer`。同一面板仅注册一次。库接管已注册层的 Esc，应用移除重复监听。首次外点默认只关顶层，`allowSameLayerClick` 显式允许同一弹窗内的点击继续执行。系统返回只转交一次。`Dialog.beforeClose` 可返回布尔值或 Promise，拒绝和等待均消费本次返回，异常由 `onCloseError` 处理。受控组件需在回调中同步 open。

## 表单、文案与反馈

- 父级已有 label 时，Switch 和 Checkbox 可传 `wrapLabel={false}`，自行关联标签。ref 指向原生 input，读取 `event.target.checked`。Checkbox 支持 `indeterminate`。Input 的 `clearable` 在清空非空值时触发一次输入并回焦，额外副作用可放在 `onClear`。
- `PrismProvider locale="en-US"` 切换内置英文，默认中文。可用 `LocaleProvider messages={{retry: '再试一次'}}` 局部覆盖。支持 `zhCN`、`enUS` 和 `useMessages()`。业务文案由调用方提供。
- Dialog.Confirm 的 `onConfirm` 返回 Promise 时自动防重，失败显示重试提示并可用 `onConfirmError` 接收错误。成功后由宿主关闭受控弹窗。
- Dialog 默认居中，使用 `placement="left"`、`"right"` 或 `"bottom"` 切换位置。侧滑默认关闭，开启 `swipeToClose` 后可标记 `data-pd-no-swipe` 排除终端等区域。自定义 `swipeIgnore` 会替换默认选择器。移动端可覆盖 `--pd-safe-top/right/bottom/left` 对应的四个变量。
- 在 `Toast.Viewport` 中按业务 ID 作为 key 渲染 Toast。悬停、聚焦、`paused` 或 `expanded` 都会暂停计时，全部解除后续计。默认 4000 毫秒，`duration={0}` 禁用计时，变更 `resetKey` 或时长重新开始。应用持有队列、动作与移除逻辑。

## 统一选择面板

```tsx
import * as React from 'react'
import { Select, TimePicker, Tag } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export function Filters() {
  const [view, setView] = React.useState('list')
  const [visible, setVisible] = React.useState(true)
  return <>
    <Select.List searchable={false} label="视图" options={[{value:'list',label:'列表'}, {value:'grid',label:'网格'}]} value={[view]} onChange={([v])=>setView(v)} />
    <input type="hidden" name="view" value={view} />
    <TimePicker.Range name="work" label="工作时间" />
    {visible && <Tag onRemove={() => setVisible(false)}>临时筛选</Tag>}
  </>
}
```

使用示例时导入 React。区间提交 workStart、workEnd 两个字段。方向键 ↓ 打开面板，Esc 放弃面板草稿。日期、时间和颜色输入允许手输中间态，提交前应检查 validity。依赖原生 input 类型、valueAsDate 或系统面板时传 native。Select 保留原生 select 的事件和 ref。Select.List 回调接收字符串数组，支持搜索、分组与多选。文件选择对话框由设备提供。


## 组件颜色

支持 `color` 的控件可以直接写 `<Button color="purple" variant="solid">保存</Button>` 或 `<Tag color="#087552">在线</Tag>`。需要分别控制浅色和深色时，在 prism.json 中定义 `"colors": {"brand":{"light":"#6334c4","dark":"#e1c9ff"}}` 并运行 `prism-design sync`。确保生成的配置传给 PrismProvider，生成文件参与类型检查，即可使用 `color="brand"`。


### 组合用法

字段标签使用 Form.Item，密码输入使用 Input type="password"，拖入文件使用 Upload drop。DatePicker showTime 组合日期与时间，DatePicker.Range 与 TimePicker.Range 提供区间。Dropdown 支持 triggerMode="contextMenu"，ScrollArea 支持 onRefresh。[查看完整示例](https://projects.crackrammer.com/prism-design/#components/Dialog/confirm)。

## 接入选项

- `<Input type="password" visibilityToggle={false} />` 不增加密码包装层或按钮。默认开启。关闭时恢复掩码，清空按钮和前后缀由各自的属性控制。Input、Checkbox、Slider 支持 `nativeAppearance`，可撤销控件自身的样式层，保留项目覆盖。系统外观可能随平台变化。
- Popover、Dropdown、FloatingPanel、Select.List 的 `align` 默认为 `start`。传入 `end` 可在 LTR 靠右、RTL 靠左。直接使用定位 hook 时第七个参数为 align。底部面板仍按视口定位。
- `useLayer` 和以上浮层支持 `onEscapeKeyDown(event)`。有编辑草稿时调用 `event.preventDefault()` 并退出编辑，可阻止本次 Esc 关闭浮层。原生弹窗嵌套场景请将子层挂到所属 dialog 内。
- `<VirtualList measure itemHeight={40} ... />` 使用估计高度定位，再测量实际渲染的行，前插数据、行高变化时按首条可见记录恢复位置。请提供唯一且稳定的 itemKey，不要用数组下标。固定行高和已知高度函数无需启用测量。

## 样式和预设分发

只用少量组件时可按英文组件名的小写连字符形式导入样式，例如 `button.css`、`virtual-list.css`、`qr-code.css`。组件内部使用的基础控件已包含在内。自行组合的子组件需要各自的样式。独立入口会重复包含公共规则，组件较多时推荐只导入一次 styles.css。

```tsx
import { Button, PrismProvider } from '@crackrammer/prism-design-react'
import { presets } from '@crackrammer/prism-design-react/presets'
import '@crackrammer/prism-design-react/button.css'

export const Save = () => (
  <PrismProvider config={presets.paper}>
    <Button preset="primary">保存</Button>
  </PrismProvider>
)
```

六套配置的名称为 core、glass、material、fluent、paper、mono。需要单份 JSON 的项目可直接依赖相同版本的 tokens 包，从 `@crackrammer/prism-design-tokens/presets/paper.json` 导入。随 npm 版本锁定快照，配置格式为 v1。不要原地修改共享对象。显式视觉属性优先于快捷预设，快捷预设优先于组件默认值。

Checkbox、Slider、Textarea、Form、Tag、Card 保证公开 data-pd-component 名称、对应小写 data-slot 和 pd.base、pd.theme、pd.component、pd.override 的层级顺序。不要依赖内部生成类名。

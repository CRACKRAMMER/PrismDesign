# Prism Design 外观迁移与验收

`prism.json` 使用版本 1。官网工坊和应用可共用 `@crackrammer/prism-design-react/presets` 的六套配置。需要单一快照时可直接依赖相同版本的 tokens 包，从 `@crackrammer/prism-design-tokens/presets/glass.json` 等路径导入。组件按属性渲染，应用可以继续控制明暗、密度、字号、强调色和动效。

## 在项目中使用

从主题工坊选择起点，调整全局变量和组件默认外观。将当前外观另存为项目预设，或在 JSON 编辑器里单独定义预设。导出到项目根目录。切换工坊风格会重置正在编辑的配置，切换前请先导出。

```json
{
  "version": 1,
  "colors": { "brand": { "light": "#6334c4", "dark": "#e1c9ff" } },
  "variables": {
    "light": { "accent": "#4945ce" },
    "dark": { "accent": "#aaa5ff" },
    "height": 36,
    "radius": 9
  },
  "components": {
    "Button": {
      "defaults": { "size": "large" },
      "presets": { "download": { "color": "primary", "variant": "solid" } }
    },
    "Input": { "defaults": { "variant": "underline" } },
    "Card": { "defaults": { "surface": "glass" } }
  }
}
```

运行 `prism-design sync`，将 `src/prism/config.generated.ts` 纳入 TypeScript 工程。五个模板在启动和构建前自动执行。已有项目将该命令放在类型检查之前，例如 `prism-design sync && tsc --noEmit && vite build`。编辑配置后重新同步。声明和运行时值来自同一份配置，npm 入口和 CLI 复制的源码共用类型及上下文。保留 `.prism/lock.json`，手改生成文件会导致冲突。

```tsx
import { Button, Card, PrismProvider } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'
import { config } from './prism/config.generated'

export function Example() {
  return (
    <PrismProvider config={config} mode="system">
      <Card>
        <Button preset="download" variant="outlined">下载</Button>
      </Card>
    </PrismProvider>
  )
}
```

示例输出大号主色描边按钮。每个字段按显式属性、快捷预设、组件默认值、库默认值依次取值。开发者传入的子组件共享项目默认值。日期格、翻页按钮、列表内部的搜索框和批量选择框由父组件管理。

Button 的内置预设为 `primary`、`secondary`、`danger`。每种组件拥有自己的预设名集合，名称以英文字母开头，支持字母、数字、下划线和短横线，最长 64 位。内置名保留。配置只保存视觉属性，图标、事件、文案、表单行为和运行状态在 JSX 中传入。工坊及 CLI 拒绝无效字段。开发模式下未知预设抛错，生产环境跳过未知预设并保留显式属性和行为。

## 公开接口

工坊按官网注册表的八类组件分组。选中组件后可以调整默认外观，并在「实时预览」中直接操作。另存项目预设后，点击预设名试用，再次点击回到默认外观。弹层需要打开后查看。组件页的「套用外观」同步更新代码演示与交互调试。显式属性优先，调试面板的局部修改不会重写工坊配置。

[字段清单](../packages/tokens/src/appearance.ts) 同时驱动类型、校验器和工坊。组件文档的 API 表列出库默认值，当前生效的值以渲染部件的标记为准。用 `data-pd-component="DatePicker"` 识别外观所属组件，用 `data-slot="input"` 或 `data-slot="floating-panel"` 区分输入框和浮层。多个部件可以共享同一份外观。项目只需要配置使用到的条目。

| 场景 | 示例 | 属性说明 |
| --- | --- | --- |
| 操作 | Button | 可分别设置颜色、变体、材质、阴影和按压动效。Button 还支持图标位置 |
| 文字与标记 | Typography、Icon、Tag | weight 调节文字或图标粗细。标签支持 filled、outlined、solid |
| 布局 | Grid、Flex、AppShell | spacing 设置子项间距，支持 default、compact、loose、none |
| 容器 | Container、Calendar、Carousel | inset 设置内边距，variant 设置 plain、outlined 或 filled |
| 导航 | Menu、Tabs、Segmented | size、shape 和 variant 设置选项尺寸、圆角和选中状态外观 |
| 输入与选择 | Textarea、Input、DatePicker、TimePicker.Range | 输入部件共享 Input 的字段，各自配置。范围控件的两个端点使用对应单值组件的配置 |
| 数据展示 | Table、Watermark、QRCode | 表格支持行密度和斑马纹。水印可设 intensity。二维码保留数字像素尺寸 |
| 反馈 | Dialog、Tooltip、Toast | 弹层尺寸调节内边距，独立设置形状、材质和阴影。触发按钮保持自身样式 |
| 系统 | Select.List、Segmented | 选择和切换控件分别配置。Select.List 与 Select 共享外观 |



| 组件 | 适用属性 | 主要部件和状态 |
| --- | --- | --- |
| Button | color、variant、size、shape、surface、shadow、effect、iconPlacement | button、spinner、disabled、aria-busy、aria-pressed |
| Input | variant、size、shape、surface、shadow | input、input-group、disabled、aria-invalid、:focus |
| Checkbox | color、size、shape | checkbox、:checked、:indeterminate、disabled |
| Card | size、shape、variant、surface、shadow | card，size 调节内边距 |
| Select | variant、size、shape、surface、shadow | select、disabled、:focus，系统负责菜单绘制 |
| Select.List | 与 Select 共享配置 | select-trigger、floating-panel、selection、aria-expanded、aria-selected、data-active |

部件通过 `data-slot` 定位。预设名使用 `data-preset`，最终属性使用 `data-color`、`data-size`、`data-variant`、`data-shape`、`data-surface`、`data-shadow`、`data-effect` 和 `data-icon-placement`。属性取值见[共享字段定义](../packages/tokens/src/appearance.ts)。尺寸有 small、medium、large 三档。Select.List 使用字符串数组保存选中值，原生 Select 保持事件与表单提交能力。

## 颜色

16 个带有 color 字段的组件共享同一套规则。可使用 default、primary、danger、success、warning，十种内置色板，六位十六进制色值，或上方配置中的 brand。名称以字母开头，可包含数字、下划线和连字符，最多 64 位。内置名称不能覆盖。工坊的「项目色板」可编辑命名色，仍被引用时删除会阻止导出。

```tsx
<Button color="purple" variant="filled">预览</Button>
<Button color="#087552" variant="solid">保存</Button>
<Button color="brand" variant="outlined">分享</Button>
```

内置色板和项目色分别提供浅色、深色色值。直接传入的色值在两种模式下相同。实心控件按背景亮度选择黑白前景，使用文字、描边和浅填充时需自行核对与页面背景的对比度。输入的十六进制长度与字符在运行时校验。表单的 `type` 与外观分离，提交按钮显式设置 `type="submit"`。

项目可用 `usePreferences(store, defaults, ['mode'])` 只允许用户改变明暗。旧设备偏好中的风格名会被忽略，允许范围内的合法字段继续生效。工坊中的明暗与密度控制用于预览，项目启动时由应用传入。63 个公开组件共享全局变量，每个组件有独立配置。21 个专业组件仍在待办中。

```css
@layer pd.override {
  .toolbar [data-slot="button"][data-preset="primary"][data-size="small"] {
    min-height: 25px;
    padding: 0 4px;
    line-height: 1.2;
  }
}
```

`Icon`、`Avatar` 和 `QRCode` 的 `size` 保持数字像素值。布局间距、内边距、文字粗细和水印浓度分别通过 `data-spacing`、`data-inset`、`data-weight`、`data-intensity` 暴露。公开组件之间即使复用实现，也不会自动继承彼此的默认值。

## 本地验收

- `pnpm test` 构建包与官网，执行类型、组件、SSR、CLI、样式覆盖和接入场景测试。
- `pnpm run test:appearance` 在临时目录安装本地包，使用实际工坊导出、CLI 和独立项目进行比对。需要 Playwright 的 Chromium、Firefox 和 WebKit。若使用系统适配脚本，可设 `WEBKIT_PATH`。打开 `.artifacts/appearance/index.html` 查看两侧截图，`report.json` 提供逐组记录。
- Chromium、Firefox、WebKit 分别在 1280 px 和 390 px、浅色和深色、六套预设和一个混合方案下各比较首批 5 个组件和其余 58 个组件。共 84 组环境、168 对截图、5,292 次组件对照。首批直接取自工坊，扩展组件使用同一套 Demo 和工坊配置在本地专用页面渲染，对照项目使用实际导出并经 CLI 同步的配置。每对检查布局、计算样式和 PNG。弹层在独立视口中展开，ErrorBoundary 对照后备内容，InfiniteScroll 使用加载完毕状态。原生选择器只对照收起时的外观。
- 单独检查工坊中全部 63 个组件的项目预设和实际部件属性。交互测试覆盖表单、键盘、焦点、弹层、触控、应用接入等代表性场景。截图检查同环境下两端一致性，未覆盖每种属性组合、真机平台和所有交互状态。
- `pnpm run review:components chromium firefox webkit` 在 360 px 和 1280 px 逐页巡检 63 个演示中的布局、可访问名称和浏览器错误。官网构建排除 `integration.html` 和 `atlas.html`。

# Prism Design 1.1.0 · 非音视频扩展验收

2026-12-19 · 本地审阅 · [工作计划](ROADMAP-1.1.0.md) · [应用分工](PRISMROVER-REFERENCE.md)

**本轮新增 8 个可选包，共 9 个组件。** 五个文件视图优先支持 PrismRover。原有 63 个核心组件仍从 React 包导入。加上[音视频扩展](MEDIA-1.1.0.md)后，1.1.0 共 9 个可选包、11 个组件。公开的 1.0.0 不含这些扩展。

## 本地查看

运行 `pnpm dev`，在官网打开「扩展」。各页面提供可操作示例和源码。示例选取的文件在浏览器内处理，切换示例前先导出要保留的内容。组件按包引入，包名前缀为 `@crackrammer/prism-design-`，样式使用该包的 `/styles.css` 子路径。

| 入口及接口说明 | 验收操作 | 约束 |
|---|---|---|
| [Markdown](../packages/markdown/README.md) | 切换源码、预览、分栏并检查选区。预览任务、引用与 GFM 表格 | 保存源码。链接和图片由宿主处理，原始 HTML 默认跳过 |
| [RichTextEditor](../packages/rich-text/README.md) | 编辑 HTML 片段，切换源码。输入带内联样式的完整网页，核对两步转换提示 | 转换可能改变结构或丢失样式。完整网页优先保留源码 |
| [PDFViewer](../packages/pdf-viewer/README.md) | 搜索 viewer 跳第二页，旋转、适宽、选择文本、换入损坏文件再恢复 | 单页渲染，只读。无 OCR、批注和密码解锁。额外字符映射和字体资源按宿主需要部署 |
| [ImageEditor](../packages/image-editor/README.md) | 旋转、翻转、裁剪、改尺寸、撤销与重做，导出图像 | PNG、JPEG、WebP。JPEG 白底。重新编码移除元数据。浏览器无法编码的格式报告失败 |
| [Spreadsheet](../packages/spreadsheet/README.md) | 输入 B2 回车定位，双击或按 Enter 编辑。按住 Shift 扩选，复制粘贴，跨表导出 | UTF-8 CSV、TSV、XLSX。保留分隔符、BOM 与统一换行。公式只读且不重算，日期等显示底层值。仅改已有行列范围 |
| [CodeEditor](../packages/code-editor/README.md) | 切换 TS、JSON，撤销，Ctrl 或 ⌘ + S | 缓存与组件实例同寿命。宿主持有文件和持久草稿 |
| [Terminal](../packages/terminal/README.md) | 输入、只读切换、窗口调整与中文分段输出 | 示例只回显。PTY、设备权限和序号由应用处理 |
| [DataGrid 与 TreeGrid](../packages/grid/README.md) | 万行跳转、组折叠、错误校验、取消和提交 | 固定行高，纵向虚拟化。普通表格继续使用 Table |

## 文件与应用边界

- 工作区原件保存使用读取版本。Markdown、CSV、TSV 默认原件保存。图片、HTML 和 XLSX 默认在原目录另存。用户可显式确认覆盖同格式原件。转换图片格式时改用相应扩展名。PDF 只读。
- 仅新建使用 Rover 已有的 `fs.createFile`。同名时建议新名称，不直接重试。宿主在写入前复核权限、作用域、输出文件与请求大小。下载不会清除工作区草稿。
- 图片草稿保存参数，表格草稿保存按工作表和坐标索引的编辑值。与原字节和版本一起由宿主保存。现有本地存储容量不足时只能在内存保留，大文件不承诺跨进程恢复。
- XLSX 仅改动相关工作表 XML。自动化使用 ExcelJS 生成并重开三表样本，验证表名、顺序、布尔值、金额格式、日期、合并、粗体及公式，并比对额外 XML 部件。真实嵌入图表渲染和复杂 Office 文档仍需样本签收。受保护工作表只读，宏或签名工作簿拒绝编辑。

## 已执行的验收

| 范围 | 结果 |
|---|---|
| `pnpm test` | 构建、类型和 184 项测试通过。Firefox 与 WebKit 各通过 118 项，其中 22 项扩展、5 项工具和媒体、31 项接入和 60 项稳定性测试 |
| `node scripts/review-components.mjs chromium firefox webkit` | 63 个核心组件，360 与 1280 px，共 378 次扫描，规则内无异常 |
| `node scripts/consumer.mjs --visual` | 本地归档安装，9 个扩展通过 SSR、严格类型与浏览器挂载，5 套模板构建通过，CLI 混用验证通过。三引擎 168 对截图、5,292 项核心外观对比一致。比较对象为本轮源码和安装包 |
| 官网 | 开发服务器、生产构建及 `/prism-design/` 子路径检查通过。PDF Worker 从站内资源加载。内部验证页未进入公开构建 |
| Android 16 模拟器 | WebView 134 加载全部 9 个扩展示例。实测 Markdown 切换、PDF 旋转保持页码、图片旋转、表格编辑与折叠、短屏列表、触摸清空和系统返回 |
| PrismRover 副本 | 本地 daemon + Chromium，1366、390、320 px，验证文档读写、编码、同名副本、下载、取消与确认覆盖、切换草稿和版本冲突。前端 25 项测试通过，Go git 和 transport 测试通过。另用模拟传输验证断线、权限降级与 PTY 恢复 |
| 其他应用副本 | PrismRay 前端 26 项和双浏览器交互通过。PrismLink Web 与启动器构建、两浏览器三宽度菜单回归通过。OmniReader 构建和阅读器端到端回归通过 |

### 核心入口体积

同一 esbuild 配置，联合导入 JS 和 CSS，React、React DOM 与二维码依赖外置。下表为 JS 的 gzip 字节，CSS 另见[复审记录](RELEASE-REVIEW-1.1.0.md)。基准取 1.0.0 归档。两个入口都未引入扩展模块。

| 入口 | 1.0.0 | 当前 | 差值 |
|---|---:|---:|---:|
| Button | 3028 | 3073 | +45 |
| React 完整入口 | 36472 | 38149 | +1677 |

### 交付与回退

1. 只使用核心的应用保持现有导入。扩展和对应 CSS 从独立入口按需加载。详见[测试](../tests/extensions.test.mjs)、[隔离消费者](../scripts/extension-consumer.mjs)和[依赖清单](../THIRD_PARTY.md)。
2. 1.1.0 共 33 个包，原有 24 个与新增 9 个分组维护。四个项目仅在隔离副本验证。撤销试接时先导出草稿，再切回应用原视图和原依赖。
3. [Android 补验](RELEASE-REVIEW-1.1.0.md#android-补验)已覆盖中文 PDF、旋转搜索与含双轴组合图的三表 XLSX。公式由 LibreOffice 另行重算。真机、各应用原生端全量回归、真实远程 PTY 和 Microsoft Excel 兼容性尚未签收。

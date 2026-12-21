# Prism Design

React 19 + TypeScript 组件库、可替换的应用服务与跨平台模板。**1.1.0** 提供 [63 个核心组件](docs/COMPONENT_REVIEW.md) 和 127 个独立示例。参阅[外观配置](docs/APPEARANCE.md)、[八项组件增强](docs/COMPONENT_ENHANCEMENTS.md)和[升级指南](releases/1.1.0.md)。

[项目目录](https://projects.crackrammer.com/) · [Prism Design 官网](https://projects.crackrammer.com/prism-design/) · [独立部署与回滚](WEBSITE.md)

[npm React 包](https://www.npmjs.com/package/@crackrammer/prism-design-react) · [GitHub Releases](https://github.com/CRACKRAMMER/PrismDesign/releases)

[1.1.0 正式版下载与本地安装](https://github.com/CRACKRAMMER/PrismDesign/releases/tag/v1.1.0) · [版本说明](releases/1.1.0.md) · [复审与验收范围](docs/RELEASE-REVIEW-1.1.0.md) · [1.0.0 正式版](https://github.com/CRACKRAMMER/PrismDesign/releases/tag/v1.0.0)

**9 个可选包**共提供 11 个组件，涵盖[文件与工具](docs/EXTENSIONS-1.1.0.md)和[音视频](docs/MEDIA-1.1.0.md)。打开官网的 `#extensions/media` 可试用独立音频、视频节点。使用核心组件时无需安装扩展。

## 快速查看

使用开发环境中的 Node.js 26 与 pnpm 12.4.1。在仓库根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

首次启动先生成样式、原生变量、包入口、类型与文档元数据，然后打开终端中显示的 Vite 地址。修改组件包后重新执行 `pnpm dev`。文档页面可热更新。

| 路径 | 可验证内容 |
| --- | --- |
| `/integration.html` | 重放四个项目的弹窗、菜单、选择器和抽屉场景，检查回调记录 |
| `/#home` | 体验邀请表单、日历和通知设置。邀请操作仅用于演示 |
| `/#components/Dialog` | 查看组件、属性及 CLI 指令。Ctrl / Cmd + K 按名称搜索 |
| `/#studio` | 编辑全局变量、63 个组件的默认外观与预设，导出 prism.json |
| `/#templates/Desktop` | 浏览五个模板。浏览器预览不执行原生操作 |

## 项目结构

| 目录 | 职责 |
| --- | --- |
| [packages/tokens](packages/tokens/src) | 颜色、圆角、控件高度、间距、时长和字体尺寸。构建输出 prism.rs 与 PrismTokens.kt |
| [packages/headless](packages/headless/src/index.ts) | 可控状态、焦点、弹层关闭、分段选择与键盘行为 |
| [packages/react](packages/react/src) | 组件源码、CSS Modules 和 [63 项清单](packages/react/registry.json) |
| [packages/framework](packages/framework/src/index.ts) | 服务注册、依赖检测、启动与逆序清理，单独的模块包由入口再导出 |
| [packages/cli](packages/cli/src/cli.mjs) | 源码交付、基线记录、三方合并、备份与恢复 |
| [templates](templates) | Minimal、Dashboard、Desktop、Workbench、Mobile |
| [apps/docs](apps/docs/src) | 中文官网与组件演示。API 表来自 TypeScript 声明，原生 HTML 属性只列常用项 |
| [release-groups.json](release-groups.json) | 构建时校验六组内部版本的一致性 |

## 接入方式

**1.1.0 的 33 个包均可通过 npm 安装。** 9 个可选扩展按需安装，详见[扩展目录](https://projects.crackrammer.com/prism-design/#extensions)。也可下载 [GitHub 正式版归档](https://github.com/CRACKRAMMER/PrismDesign/releases/tag/v1.1.0)。

工作区内通过 workspace 依赖引用各包。在已有 React 19 和 React DOM 19 的工程中锁定版本。从本地归档迁移时，更新依赖和锁文件，确认能从 npm 重新安装后再移除旧归档。

```sh
npm install --save-exact @crackrammer/prism-design-react@1.1.0
# 需要源码模式或工坊配置同步时再安装 CLI
npm install --save-dev --save-exact @crackrammer/prism-design-cli@1.1.0
```

```tsx
import { Button, Dialog, PrismProvider } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

export function Example() {
  return (
    <PrismProvider mode="system">
      <Dialog.Root>
        <Dialog.Trigger>打开</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>预览设置</Dialog.Title>
          <Dialog.Body><Button preset="primary">保存</Button></Dialog.Body>
          <Dialog.Close>关闭</Dialog.Close>
        </Dialog.Content>
      </Dialog.Root>
    </PrismProvider>
  )
}
```

新版配置、破坏性改动及 25 px 工具栏样例见[外观迁移与验收](docs/APPEARANCE.md)。服务端与客户端首次渲染使用同一份配置与偏好。浏览器可用 `usePreferences` 恢复项目允许的字段，详见 [SSR 接管测试](tests/hydration.test.mjs)。

## 四项目接入验证

[复审结论及逐项验收](docs/COMPONENT_REVIEW.md) · [React API 示例](packages/react/README.md) · [独立样例](apps/docs/src/integration.tsx)

启动文档站后打开 `/integration.html`，切换场景并查看回调记录。只跑浏览器接入场景可执行 `pnpm run test:integration`。要检查真正的 npm 归档、四组工具链和模板，请执行以下完整流程。

## 本地候选验证

安装依赖及 Chromium 后，在仓库根目录执行以下命令。需要 Node.js 26、pnpm 12.4.1、npm、Git 和 tar，第三方包使用本机缓存或配置的包源。

```sh
pnpm run release:prepare
(cd .artifacts/releases/1.1.0 && sha256sum -c SHA256SUMS)
```

该流程只生成本地文件。它构建并运行单元、浏览器、SSR、CLI 与模板测试，检查清单内包的入口、版本、内部依赖及许可。随后在回环地址启动临时只读包源，分别用 npm 和 pnpm 从确切包名安装，删除安装目录后按锁文件离线重装，再检查 React 单例、严格类型、Vite 生产构建和浏览器中的局部配色与组件。按四个项目的 React、TypeScript 和 Vite 版本分别重跑接入场景，比对组件包及所有内部运行时依赖的锁文件摘要。临时包源仅提供本轮候选包，结束时自动关闭。

输出目录为 `.artifacts/releases/1.1.0/`。包含候选包的 tgz、总归档、SHA256SUMS、manifest.json、integration.tsx、许可与说明。再次运行会刷新同版本的本地候选目录。发布前仍需核对版权与命名空间授权，实际发包后另行验证 npm 公开安装、GitHub Release 归档和摘要。当前命令不含发布操作。

## CLI 与打包

```sh
pnpm build
pnpm run pack:local
pnpm run test:consumer
```

`test:consumer` 在临时目录中打包并安装本地依赖，从 CLI 生成五个项目并分别构建，完成后清理临时目录。该测试使用 npm 安装第三方依赖，需要网络或可用的本地缓存。本地归档仅用于库内验证。

已安装 CLI 的项目内可以运行以下命令。

```sh
prism-design create my-app --template dashboard
prism-design init
prism-design add button dialog
prism-design eject dialog
prism-design sync
prism-design diff
prism-design update --dry-run
prism-design update
prism-design doctor
prism-design rollback
```

新建模板包含 LICENSE。添加或导出组件源码时，同时写入 `src/prism/LICENSE`，不覆盖已有工程的根许可证。相互依赖的组件可能共用同一文件。工坊导出 prism.json 后使用 sync 更新类型。CLI 可调整项目的 package.json，请在实际写入后使用自己的包管理器同步依赖。升级按受管文件整批处理。三方合并和差异预览需要 Git。请保留 `.prism/lock.json` 中的基线并忽略本地回滚快照。

发生冲突时整批停止。运行期间异常退出时先确认没有活跃写入进程，再检查 `.prism/writing` 并清理遗留的写锁，执行 `prism-design recover`。回滚保护后来产生的编辑，范围不含外部包管理器的缓存、依赖安装和自定义脚本。

## 验证

```sh
pnpm exec playwright install chromium
pnpm test
pnpm run test:consumer
cargo check --locked --manifest-path templates/desktop/src-tauri/Cargo.toml
```

可用 `CHROMIUM_PATH` 指定浏览器。浏览器测试巡检所有组件演示在六套风格、明暗两种模式下的加载和浏览器异常。输入、按键与弹窗等行为另有针对性用例。巡检不等于所有状态的像素基准对比。原生模板需要宿主环境安装对应的 Tauri 依赖。用 `pnpm --filter prism-desktop tauri dev` 启动。实际更新检查需要项目自己的更新地址和公钥。

## 许可

自有代码与模板使用 [MIT](LICENSE)。[第三方依赖说明](THIRD_PARTY.md) 记录包边界和待核对的素材。分发复制的源码时保留相应的版权与许可文本。

## 后续工作

- 补全各组件的高阶行为、插槽文档与异常状态。对弹层定位、表单联动、读屏、长文本、RTL、触控和输入法进行专项验证。
- 记录目标浏览器及原生系统兼容下界、性能预算和可复核的视觉基线，实机验收窗口、托盘和更新流程。
- 补齐各发布组之间的兼容矩阵与迁移工具。
- 附录 B 的 24 项按[1.1.0 工作计划](docs/ROADMAP-1.1.0.md)归类。音视频通过独立包提供，复杂停靠等 8 项留待后续评估。

## 核验公开包

下载对应 GitHub Release 的 manifest.json。在同版本工作区运行 `node scripts/verify-public.mjs /path/to/manifest.json`，逐包核对 latest 标签、完整性与依赖，随后用四套隔离环境验证公开安装、冻结锁重装、SSR、生产构建和浏览器交互。

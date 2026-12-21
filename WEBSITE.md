# 项目官网部署与验收

2026-12-18 已部署到 Cloudflare Workers Static Assets。两个 Worker 独立维护。未使用 Google Cloud 主机、Tunnel、Citadel 后台或登录态。目录沿用已有星环标识，链接回 Waypost。

| 公开入口 | Worker | 绑定方式 | 独立上传目录 |
| --- | --- | --- | --- |
| [项目目录](https://projects.crackrammer.com/) | `projects-directory` | Custom Domain `projects.crackrammer.com` | `.artifacts/websites/projects/` |
| [Prism Design](https://projects.crackrammer.com/prism-design/) | `projects-prism-design` | Route `projects.crackrammer.com/prism-design/*` | `.artifacts/websites/prism-design/` |

目录只列已开放的官网。目录端把 `/prism-design` 永久重定向到 `/prism-design/`。项目内沿用哈希导航，例如 [Button](https://projects.crackrammer.com/prism-design/#components/Button)。项目站的入口文件在其上传目录下的 `prism-design/index.html`。保留这层路径，勿将两个上传目录合并。

## 本地准备

在仓库根目录运行以下命令。构建会刷新本地网站产物，不触发 Cloudflare、npm 或 GitHub 发布。

```sh
pnpm install --frozen-lockfile
pnpm run build:website
pnpm run check
node scripts/check-website.mjs
```

- [构建脚本](scripts/website.mjs) 使用 Vite 的 website 模式，只选取官网入口。构建包含依赖许可声明、六套工坊预设和混合风格。公开站排除应用验证页 integration.html、外观对照页 atlas.html、预览包归档和 review-doc。请勿直接上传 `apps/docs/dist`。
- [项目目录源码](apps/projects/index.html) 单独维护。更新组件文档时仅发布项目 Worker，目录使用的 `mark.svg` 和 `prism.svg` 保持原路径。
- [验收脚本](scripts/check-website.mjs) 使用 Playwright Chromium。本地以虚拟目录入口请求站点，真实的路径匹配和跳转由线上检查覆盖。

## 独立部署

在 Cloudflare 中选择要更新的现有 Worker，并在发布前记录当前线上版本。使用 [Workers 静态资源上传接口](https://developers.cloudflare.com/workers/static-assets/direct-upload/) 上传对应目录的完整清单。首次部署使用 Cloudflare 连接完成，未在仓库保存凭据。

1. 对照表格中的 Worker 和目录。资源路径以该上传目录为根，排除 `_headers`、`_redirects`，将两者的文本分别作为 `assets.config._headers`、`assets.config._redirects` 传入。某一文件不存在时省略相应配置。
2. 采用 `html_handling=auto-trailing-slash` 与 `not_found_handling=none`，按文件类型设置 Content-Type，保留现有域名和路由。散列资源使用长期缓存，HTML 及未带散列的资源允许重新验证。无需开启 workers.dev。
3. 发布后运行 `node scripts/check-website.mjs --live`，验证官网目录、无尾斜杠跳转、图片、主题、组件刷新、模板以及内部入口和缺失资源的 404。另复测移动布局。
4. 异常时仅恢复受影响 Worker 的上一版。首次上线没有上一版时，先撤下目录中的对应链接及重定向，再移除该项目的精确路由。不要删除其他项目的路由或共用域名。

版本记录由 Cloudflare 控制台维护。部署前记录当前版本以便回退。

## 2026-12-18 组件外观更新

仅更新 `projects-prism-design`，上线版本为 `a2c86ed6-454b-4da3-a3a8-b70b08904b81`，上一版本为 `9fa85628-a056-445a-97c2-90ac801260fd`。Worker 使用相同路由和 9 个静态文件。未改动项目目录。线上脚本检查通过，覆盖无尾斜杠跳转、组件刷新、图片、模板、工坊 112 项、360 px 下的表格变体与日期弹层、内部页面及缺失文件的 404。版本状态以后续 Cloudflare 记录为准。

## 2026-12-18 预览版 4 文案和单选面板修订

项目站版本 `a8255195-7082-4ce7-988b-00b7c581d677`，上一版 `a2c86ed6-454b-4da3-a3a8-b70b08904b81`。目录版本 `91297158-a09c-4b18-8e5b-c105170dd137`，上一版 `da8cfb21-ea07-437b-a6e0-abb42eb21b9e`。目录页面只调整 Prism Design 的一行介绍，保留路径和跳转。线上验收增加首页版本、元描述、排版示例和项目卡片的检查。单选下拉的交互复测见 `tests/components.test.mjs`。

## 2026-12-18 预览版 5 组件精简与补充

项目站版本 `7b965cc2-2fe3-497c-a5ed-6cfd5edda5fb`，可回退到 `a8255195-7082-4ce7-988b-00b7c581d677`。项目目录版本 `64597f12-6321-491d-87e5-4b5e3e46e2f6`，可回退到 `91297158-a09c-4b18-8e5b-c105170dd137`。目录去掉固定数量，官网从注册表读取 109 项。保留原有域名、路由、缓存及重定向。

首次线上检查仍读到旧版本。重新检查时，9 个公开文件与构建目录逐字节一致。官网、工坊、组件、模板、跳转和内部页面 404 均已通过线上验收。首次线上交互测试访问 VirtualList 时导航超时，整套重跑 16 项通过。npm 和 GitHub Release 未发布。

## 2026-12-18 预览版 6 组件合并与项目配色

仅更新 `projects-prism-design`。当前部署版本 `7e88ca76-7d43-4197-836d-889efa31571f`，上一版 `7b965cc2-2fe3-497c-a5ed-6cfd5edda5fb`。项目目录、域名、路由和缓存设置保持原状。

浏览器检查确认 9 个公开文件与本地构建逐字节相同。官网、80 项工坊选项、模板、移动布局、内部页面 404 和线上 18 项交互测试均通过。旧组件链接显示未找到提示。npm 包和 GitHub Release 未发布。

## 0.2.0-preview.7 官网验收

仅更新 `projects-prism-design`，版本 `83db94a5-3f41-492e-aff9-1628bd92e0f0`，上一版 `7e88ca76-7d43-4197-836d-889efa31571f`。对应源码 [e9f5296](https://github.com/CRACKRAMMER/PrismDesign/commit/e9f5296ec0300f7b3e85d49925fcd0bf1e87d834)。项目目录与路由未变。

63 个组件页包含 113 个代码示例。线上 9 个文件全部返回 200，内容与本地产物逐字节一致。目录跳转、工坊、代码展开、移动视图、模板与内部页面 404 检查通过。Chromium 在线上通过 21 项交互测试，包括确认失败后的重试、目录滚动和日期时间面板定位。

## 2026-12-19 · npm 作用域更新

官网与全部示例已使用 `@crackrammer/prism-design-*`。项目站版本 `b5337a29-6055-49db-8638-c5fb80d0a0da`，上一版 `83db94a5-3f41-492e-aff9-1628bd92e0f0`。对应源码 [0f71528](https://github.com/CRACKRAMMER/PrismDesign/commit/0f71528c0470da82323dbf881637489358f485c3)。项目目录和路由保持原样。

从该提交的干净源码重新构建，官网文件和 24 个 npm 归档均与提交验收的产物逐字节一致。线上 9 个静态文件全部匹配。首次检查中主页和 Input 页加载超时，重跑线上官网检查与 21 项浏览器交互测试全部通过。

## 2026-12-19 · 0.2.0-preview.8 官网验收

仅更新 `projects-prism-design`。当前版本 `55cfbe64-a6ae-4a9f-96c1-faea9fb8fdc4`，可回退到 `b5337a29-6055-49db-8638-c5fb80d0a0da`。对应[发布源码](https://github.com/CRACKRAMMER/PrismDesign/tree/7ff5882c4951e0de155029aa035d23095ff59607)。项目目录、路由与缓存策略不变。

从发布提交的干净源码重建，24 个 npm 归档和官网目录均可逐字节复现。63 个组件页共 114 个示例。9 个线上文件与构建目录逐字节一致。线上入口、跳转、工坊、模板、内部验证页和缺失资源的 404 检查通过。Chromium 的 21 项线上交互测试通过，另在 390 px 视口复测密码显隐开关、Esc 分层退出和动态行高列表前插。

## 2026-12-19 · 1.0.0 文档预览（已被正式版取代）

仅更新 `projects-prism-design`，版本 `0da8e6bd-94ad-49a9-82a8-812e014d84e3` 承接全部流量。回退版本为 `55cfbe64-a6ae-4a9f-96c1-faea9fb8fdc4`。保持项目目录、域名、路由和缓存策略不变。未发布 npm 或 GitHub Release。

[官网](https://projects.crackrammer.com/prism-design/)展示 1.0.0 候选版的 63 个组件和 125 个示例。公开 npm 安装仍指向 `0.2.0-preview.8`。[正式版](https://github.com/CRACKRAMMER/PrismDesign/releases/tag/v1.0.0)已完成这一步。

10 个公开文件与本地构建逐字节相同，带散列的资源保留不可变缓存。首次目录导航等待首页超时，重跑成功。复测覆盖安装提示、工坊、模板、无尾斜杠跳转、内部入口 404。390 px 下逐页比对示例数量，检查表格筛选、展开、源码以及 Dashboard 跨页排序。线上组件交互首轮通过 20 项，另 1 项等待 DatePicker 标题超时，原用例单独复跑通过。另以 390 和 1280 px 新会话分别验证目录访问、首页、日期页刷新、打开和 Esc 关闭，均通过。

## 2026-12-19 · 1.0.0 正式版

[发布源码](https://github.com/CRACKRAMMER/PrismDesign/tree/v1.0.0)对应 24 个公开 npm 包，均已核对 latest、SHA-512 和下载归档 SHA-256。四组公开安装各通过 27 项交互测试。官网安装示例指向 [React 1.0.0](https://www.npmjs.com/package/@crackrammer/prism-design-react/v/1.0.0)。

项目 Worker 版本 `76663348-7f24-4398-9ac1-858426723311` 承接 100% 流量。目录、路由和缓存策略不变。上一版文档预览为 `0da8e6bd-94ad-49a9-82a8-812e014d84e3`。正式版首次切换时有一次旧首页请求旧脚本返回 404。最终部署在构建的 10 个文件之外，保留上一版 `assets/docs-B20UAlJ5.js`。旧首页模拟首次等待标题超时，随后连续三组新旧入口均加载成功，脚本全部返回 200。后续发布可在部署目录保留上一版公开首页仍引用、且已核对摘要的哈希资源，避免切换期间旧页面失效。

线上 11 个文件与部署目录逐字节相同。21 项线上交互测试、390 px 下 63 个组件和 125 个示例、首页、安装命令、工坊、模板、缺失路由与内部页面 404 检查通过。

## 2026-12-20 · 1.1.0 正式版

[GitHub Release](https://github.com/CRACKRAMMER/PrismDesign/releases/tag/v1.1.0) 归档包含 33 个包。下载后 39 项校验通过，npm 与 pnpm 均能用归档安装并冻结重装。首批 npm 上线原有 24 个包及 CodeEditor，已逐项核对 latest、SHA-512 和下载 SHA-256。四套公开安装配置各通过 31 项交互。官网的 npm 指令已指向 [React 1.1.0](https://www.npmjs.com/package/@crackrammer/prism-design-react/v/1.1.0)。其余扩展在 npm 可安装之前链接到同版 GitHub 归档。

独立 Worker `projects-prism-design` 的版本 `193d930e-5cab-40d3-ba20-d4da280d1997` 承接 100% 流量。此前的归档入口版本为 `a988ebe4-1d38-457c-90f7-07660e26b645`。本次只更新项目站，保留原目录与路由，部署时补入两个上版入口引用的哈希资源。新旧首页实际请求成功，75 个静态文件与部署目录逐字节一致。

390 px 下核对 63 个核心组件和 127 个示例、表格筛选与模板排序。9 个可选扩展在 320 px 深色和 1280 px 浅色下逐页验证下载链接、代码与 API，无横向溢出。首轮归档站点检查等候媒体元数据超时，独立复测音频与视频正常，最终上线后重新验证了按需加载、两份媒体时长、PDF Worker、目录入口、安装指令、路径跳转和内部页 404。

## 2026-12-21 · 1.1.0 全部扩展上线

剩余 8 个包已在 npm 发布。33 个包的 latest 均为 1.1.0，下载摘要与 GitHub 归档一致。官网 9 个扩展页均链接到对应版本的 npm 包。公开安装检查覆盖四组工具链、每组 33 个包及 31 项交互。

项目 Worker 版本 `eb9ffad0-1d64-42cc-8f42-e2172ec782fc` 承接 100% 流量，保留上一版首页所需的资源。切换初期两个脚本短暂返回 404，媒体元数据检查曾超时。复测时 71 个文件全部与部署目录逐字节一致，新旧首页、媒体与 PDF Worker 均通过。320 和 1280 px 下验证 9 个扩展的 npm 链接、示例与 API。390 px 下复查 63 个核心组件和 127 个示例。

## 新项目接入

使用小写连字符路径，每个项目选择独立的 `projects-<slug>` Worker。设置资源前缀 `/<slug>/`，发布独立的静态资源目录，再添加 `projects.crackrammer.com/<slug>/*` 路由。先验证项目地址，再给目录添加卡片和无斜杠跳转。避免根级通配路由。路径匹配见 [Cloudflare Workers Routes](https://developers.cloudflare.com/workers/configuration/routing/routes/)。

这些路径共享浏览器源，适合相互信任的公开项目官网。存储键和服务工作线程作用域限定在各项目内，避免使用全站接管。管理入口、敏感会话和不受信任的用户内容使用独立站点。

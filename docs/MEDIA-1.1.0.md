# PrismDesign 1.1.0 · 音视频验收

2026-12-19 · [工作计划](ROADMAP-1.1.0.md) · [组件接口](../packages/media/README.md) · [交互示例](../apps/docs/src/extensions/media.tsx)

**结论**　可按需引入独立媒体包。PrismDesign 管理通用界面，LumaPlayer 管理播放内核。音频与视频有独立节点。Luma 的混合播放队列只允许当前节点播放。Luma Web 使用与 1.1.0 相同的本地归档，LumaPlayer 内核由应用单独分发。

## 如何查看

在 PrismDesign 运行 `pnpm dev`，在本地站点打开 `#extensions/media`。音频为自制和弦，视频为自制波形，均约 12 秒。两个示例互相独立。可选择本地文件，操作不会上传文件。部署构建中的示例路径为 `/prism-design/#extensions/media`。

## 维护边界

| 所属 | 实现与约束 |
| --- | --- |
| PrismDesign 的 media 包 | AudioPlayer、VideoPlayer、可组合的 MediaPlayer 控制条，另有布局、歌词与定时文本。使用独立 CSS、React 19 和局部快捷键，明确传入中英文语言。控制条按 controller 能力显示。 |
| 直接传 src | 使用浏览器原有的媒体元素 API，分别创建 audio 或 video。缓存、解码和格式支持取决于浏览器。组件负责清理自己创建的监听、节点和 Blob URL。 |
| 传外部 controller | 界面订阅不可变快照、发送指令。宿主负责加载、暂停策略和销毁。若传入 surface 并希望卸载后续播，请在挂载前将节点放到持久宿主容器中，卸载时同步归还。 |
| LumaPlayer | player-core 保留状态机、引擎选择接口、队列、历史、音量与倍速。应用按 MIME、文件名判断，未知资源回退到 video。引擎切换先销毁旧实例，释放旧地址。布局或路由变化只转移活动节点。 |
| Luma 的实际接入 | 沉浸和影院布局使用通用控制条，迷你栏使用只绑定 controller 的 AudioPlayer。应用保留 PlayerRoot、布局编排、快捷键、截图、歌词和复杂字幕。完整组件组合另在两个离线包的独立消费者中验证。 |

## 复审及修复

- 把引擎准备移到所有加载路径共同经过的位置，覆盖打开、跳转、队列自动前进和历史恢复。处理后到的路径解析、失效的加载、构建失败和 Blob 切换到 URL 的回收。旧请求不再改写当前播放和历史。
- 进度拖动按指针位置预览，松手只写一次。切源或取消手势清理预览。资源没有可跳转范围时禁用进度条。远程服务器应支持字节范围请求。
- 修复外部节点随视图卸载触发浏览器自动暂停的问题。双包测试验证回到宿主容器后仍在播放，只有宿主执行 destroy 后才停播并释放地址。
- WebVTT 由浏览器解析，界面按当前提示绘制纯文本，避开可见控制栏。字幕、全屏和画中画能力与播放内核解耦。

## 验证记录

| 范围 | 实测结果 |
| --- | --- |
| PrismDesign | `pnpm test` 184 项通过。9 个扩展包通过归档安装、SSR、类型检查和浏览器挂载，5 个模板构建通过。 |
| 核心组件 | Chromium、Firefox、WebKit 分别检查 360 与 1280 px 下的 63 个核心组件，均无发现。核心源码与安装包对比 168 对截图、5,292 项一致。此数据不包含新媒体界面。 |
| 媒体界面 | 三浏览器各通过 22 项扩展测试和 5 项工具及媒体回归，含媒体播放、暂停、键盘与拖动、倍速、静音、字幕、模拟播放拒绝与重试、损坏文件、更换文件及清理。全屏在浏览器声明支持时验证进入与退出。 |
| 双包隔离安装 | React 19.2.4、TypeScript 5.9.3、Vite 7.3.1。三浏览器各验证 audio 与 video，覆盖进度、布局、外部会话续播、无穷时长和销毁。 |
| LumaPlayer | `pnpm verify` 通过，150 个测试文件、3,234 项测试。Web 和示例站构建成功，根测试依赖已声明 fake-indexeddb。Chromium 21 项端到端测试通过，包含 WAV → MP4 → WAV、手动下一项、自动下一项、迷你栏往返、节点复用及静音、音量和倍速保留。 |
| Android | Android 16 模拟器，WebView 134，独立测试壳加载本地官网。实测 audio 和 video 触摸播放、暂停、跳至约第 6 秒，横竖屏检查。 |
| 静态官网 | 子路径构建与本地检查通过。进入示例前无音视频请求，示例从站点自身路径加载，默认不自动播放。 |

### 双包复跑

先在 LumaPlayer 运行 `pnpm exec node scripts/build-browser-core.mjs`，再在 PrismDesign 运行 `pnpm build` 和 `node scripts/media-consumer.mjs`。可把内核归档绝对路径作为脚本的第一个参数。脚本使用 npm 离线缓存、三个 Playwright 浏览器和可选的 WEBKIT_PATH。参见[隔离验证脚本](../scripts/media-consumer.mjs)、[浏览器测试](../tests/extensions.test.mjs)和[官网检查](../scripts/check-website.mjs)。

| 本地归档 | SHA-256 |
| --- | --- |
| PrismDesign media 1.1.0 | `54f04764084c6a5df1905ba9f117087238c93f1ddb14b46574d75f087efdaf28` |
| Luma player-browser 0.1.0（私有） | `63233a5f92cb347fa31272d97662079924254a9e4a8f3d709959c6024065f9fe` |

LumaPlayer 的 Web 工作区通过 vendor 中带摘要的本地归档锁定 UI。Luma 内核归档含 ESM、声明文件和三个来源包的版本与许可清单，源自 e3a8382 加本地修改。esbuild 压缩并排除 React 和 CSS 后，audio、video、controls 的 gzip 大小分别为 5,538、6,225、4,153 字节。三个入口均无 Luma 运行时依赖。音频入口不含画中画代码，控制条不引入对象 URL 创建逻辑。

## Android 补验

- Android 16 测试壳在 Home 后观察到音频继续播放、视频进入系统画中画，返回时仍为各自的原始节点。TalkBack 16 实听确认英文倍速选项、列表和双击提示。该 WebView 未开放网页画中画，由测试宿主监听视频播放并启用系统自动进入。
- Luma Web 生产构建通过本地 HTTP 测试 MP4、HLS、DASH 点播及 HLS、DASH 直播。普通 MP4 未请求 HLS 或 DASH 引擎。针对建议延迟 2 秒、最小缓冲 4 秒的动态 MPD，Luma 工作区调整延迟策略后，原流两轮复测通过。详见[复审记录](RELEASE-REVIEW-1.1.0.md#android-补验)。

## 限制和回退

- Luma 正式 Android 壳仍需接入画中画。真机扬声器、锁屏及长期后台、完整读屏流程、跨域字幕、弱网与 DRM 未验收。Luma 构建仍提示大分块。
- 独立内核仅覆盖浏览器直放。正式分发前还要确认版本、来源许可全文和发布渠道。应用负责桌面路径、权限、解码扩展和后台策略。
- 要退出本地试接，可恢复 Luma 原有控制条与迷你栏入口，移除 Web 项目的本地归档引用并同步锁文件。PrismDesign 的媒体包按需导入，现有核心项目无需修改依赖。

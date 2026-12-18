# 候选归档的依赖与素材

核对基线为 0.2.0-preview.7 工作区内的包清单及随附许可证。PrismDesign 的 MIT 文本适用于自有内容。各第三方项目的声明以实际安装版本的许可证为准。

| 用途 | 直接依赖 | 本地核对结果 |
| --- | --- | --- |
| React 运行时 | react、react-dom 19.2.4 | MIT。宿主提供，组件包声明 peer 范围 |
| 二维码 | qrcode 1.5.4 | MIT。React 包声明依赖，使用时动态加载 |
| 桌面适配及模板 | @tauri-apps/api、@tauri-apps/cli 2.10.1 | Apache-2.0 OR MIT。模板另含 Cargo 清单与锁文件，未附带 Rust 依赖源码或二进制 |
| 构建工具 | Vite 7.3.1、TypeScript 5.9.3 | 分别为 MIT 和 Apache-2.0。模板声明开发依赖 |
| 文档图标 | lucide-react 0.563.0 | 随包 LICENSE 包含 Lucide 的 ISC 及 Feather 相关声明。文档站构建不随本批 npm 归档交付 |

库的 JS 构建将第三方包保留为外部依赖。CLI 交付自有组件和模板源码，不复制 node_modules、Rust target 或官网构建目录。以上清单没有覆盖各下游应用最终打包的所有间接依赖。

公开分发前，维护者需确认根 LICENSE 中的贡献者署名、桌面模板图标 `templates/desktop/src-tauri/icons/icon.png` 的来源与分发权限，并按最终分发内容核对相应声明。若另行部署官网或发布原生应用，须按实际产物重新检查图标、字体和依赖。

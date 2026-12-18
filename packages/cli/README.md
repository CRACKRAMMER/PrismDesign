# @crackrammer/prism-design-cli

通过 `prism-design` 在本地创建模板、复制组件源码或检查更新。源码模式使用 React 19、TypeScript 和支持 CSS Modules 的构建工具。

```sh
prism-design create example --template minimal
cd example
prism-design add button select --dry-run
prism-design add button select
prism-design sync
prism-design doctor
```

模板可选 minimal、dashboard、desktop、workbench、mobile。创建模板后使用应用的包管理器安装依赖。CLI 写入 `src/prism` 以及 `.prism/lock.json`，可能更新依赖清单。复制源码后从本地模块导入相应组件。

将主题工坊导出的版本 1 配置保存为项目根目录的 `prism.json`。`prism-design sync` 会校验配置，并将运行时配置和组件预设类型写到 `src/prism/config.generated.ts`。新模板在开发和构建前自动同步，已有项目请在类型检查前执行同步。删除或改名预设后重新运行，旧名称会在类型检查时报错。

升级前查看 `prism-design diff` 和 `prism-design update --dry-run`。确认本地修改后可运行 `prism-design update`，冲突时整批停止。三方合并需要 Git。可用 `prism-design rollback` 恢复上一笔受管变更，锁文件和依赖安装需单独恢复。

自有代码使用 MIT 许可。新模板和复制的源码会随附相应 LICENSE。

## 同步项目颜色

`prism.json` 可包含 `"colors":{"brand":{"light":"#6334c4","dark":"#e1c9ff"}}`。执行 `prism-design sync` 后，生成文件中的 PrismDesignColors 为 color 提供补全。名称不能覆盖内置颜色。组件名称必须来自当前目录，未知名称会使校验失败。CLI 不会改写业务源码或自动转换配置。

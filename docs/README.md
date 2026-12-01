# 文档站维护

本目录是英文和简体中文 GitHub Pages 文档站，使用 GitHub Pages 自带的 Jekyll 构建，不需要增加项目的 npm 依赖。英文是默认语言；顶部的语言切换链接会打开另一语言的对应页面。

## 发布

1. 将 `docs/` 提交并推送到发布分支。
2. 在仓库 **Settings → Pages → Build and deployment** 中选择 **Deploy from a branch**。
3. 选择包含文档的分支和 `/docs` 目录，保存并等待 GitHub Pages 构建完成。
4. 在 Pages 设置中打开显示的网站地址。项目站点通常位于 `https://web-canvas-ui.github.io/web-canvas-ui/`。

自定义域名或组织站点的实际地址以 Pages 设置为准。模板中的资源和导航链接使用 Jekyll 的 `relative_url`，可适配项目站点的路径前缀。

## 维护

- `index.md` 是英文首页，`guide/` 是英文指南，`api/` 是英文 API 参考；`zh-CN/` 下是结构相同的简体中文页面。
- `_layouts/default.html` 和 `assets/style.css` 控制公共导航与样式；新增页面时补充适当的导航链接。
- `_data/components.yml` 维护组件菜单；共用 API 页面的组件可分别指向同一页面。
- `_includes/component-demo.html` 和 `assets/component-demo.js` 为 API 页面提供中英文共用的 Canvas 2D 交互示意。图标演示使用从组件源码生成的 `assets/icon-demo.js`；修改图标后运行 `npm run build:docs-icon` 并提交生成文件。其他演示不调用组件库本身。数据型组件的单个演示包含 10 条示例数据；新增组件时应同步补充对应绘制与交互逻辑。
- 两种语言的页面使用相同的相对路径，以支持切换到对应页面。新增或重命名页面时，请同步维护两个语言版本。
- 本站内容从根目录的 `README.md`、`README.zh-CN.md` 和 `COMPONENT-DEVELOPMENT.zh-CN.md` 整理而来。修改公共 API 时请同时更新两种语言的文档和现有多语言 README，避免内容不一致。
- 示例中可能包含 `{{ ... }}` 等框架模板语法；Markdown 页面用 Jekyll 的 raw 标签保护这些内容，避免发布时被 Liquid 解析。

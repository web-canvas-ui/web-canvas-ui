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
- 动画组件分组添加 `animation: true`，显示在与普通组件同级的独立菜单中；`sidebar_only: true` 可将分组从组件预览中隐藏。
- `components.html` 和 `zh-CN/components.html` 通过 `_includes/component-gallery.html` 按组件菜单生成双语总览；预览由 `assets/component-gallery.js` 在接近视口时按需加载，复用 API 页面的演示 bundle。
- 玻璃组件源码位于 `src/canvas-ui/glass-components/`，公开名称使用 `Glass` 前缀；菜单分组添加 `glass: true` 后显示在独立的 Glass 组件下拉菜单中。普通组件保留原分组，玻璃 API 页使用 `glass-` 页面名前缀。
- `_includes/component-demo.html` 在 API 页面嵌入真实的 React/Canvas 组件示例；演示定义在 `src/demos/docs-component-demo.tsx`，与首页共用。构建脚本会按组件拆分出独立的 `assets/component-demo/<component>.js` bundle，仅在演示进入视口时加载。修改演示后运行 `npm run build:docs-demos`，并提交生成的 `assets/component-demo/` 文件；可用 `npm run check:docs-demos` 检查生成文件是否最新。GitHub Pages 从 `/docs` 直接构建，因此生成的静态 bundle 也必须提交。
- `assets/icon-demo.js` 是旧版图标渲染器的生成文件，目前由图标回归测试覆盖；脚本由 `npm run build:docs-icon` 更新。
- 两种语言的页面使用相同的相对路径，以支持切换到对应页面。新增或重命名页面时，请同步维护两个语言版本。
- SEO：`_config.yml` 的 `url`/`baseurl` 决定 canonical、hreflang、OG 与 sitemap 的绝对地址；更换自定义域名或路径前缀时必须同步修改，并更新 `robots.txt` 中的 Sitemap 地址。当前值对应项目站点 `https://web-canvas-ui.github.io/web-canvas-ui/`。
- 页面 frontmatter 可用 `description`（页面描述）与 `seo_title`（完整标题）覆盖默认值；未填写时，布局为 API 页（`api/`，index 除外）按标题生成 `<标题> component API reference …`、为指南页按标题生成 `<标题> — Web Canvas UI guide …` 描述（中文页为对应中文模板），其余页面回退到站点描述。首页、索引等关键落地页应手写 `description`，英文约 150 字符内、中文约 70 字内。
- `sitemap.xml` 由 Jekyll 模板按 `site.pages` 生成并预留 `sitemap: false` 排除口，`robots.txt` 为静态文件，并注意项目站点子路径下的 `robots.txt` 不会作为域名根 `robots.txt` 被抓取，需在搜索引擎站长工具中手动提交 sitemap 地址。标题层级、canonical、hreflang 与 Open Graph/JSON-LD 由 `_layouts/default.html` 统一输出，无需引入 `jekyll-sitemap`/`jekyll-seo-tag` 插件；og:image 暂用 `assets/brand-mark.png`，如需替换为 1200×630 图片，直接替换该文件并保持引用。新增或重命名页面时保持 en/zh-CN 路径一致，否则 hreflang 与 sitemap alternate 会指向不存在的页面。
- 本站内容从根目录的 `README.md`、`README.zh-CN.md` 和 `COMPONENT-DEVELOPMENT.zh-CN.md` 整理而来。修改公共 API 时请同时更新两种语言的文档和现有多语言 README，避免内容不一致。
- 示例中可能包含 `{{ ... }}` 等框架模板语法；Markdown 页面用 Jekyll 的 raw 标签保护这些内容，避免发布时被 Liquid 解析。

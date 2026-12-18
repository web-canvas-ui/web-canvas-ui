---
layout: default
title: '主题'
---

{% raw %}
# 全局主题色

主题颜色集中定义在 [`theme.scss`](https://github.com/web-canvas-ui/web-canvas-ui/blob/main/src/canvas-ui/theme.scss) 的 `$primary: #1668dc`。只需修改这个主色变量，就会统一更新按钮、选中态、聚焦边框、进度条等强调色。浅色由主色与白色混合派生，按压深色由主色降低亮度派生；公共色阶也会输出为 `--canvas-ui-primary*` CSS 变量。`theme.css` 是编译输出，应用全局 CSS 引入它，不要直接编辑生成文件：

```css
@import '@web-canvas-ui/react/theme.css';
```

上例使用 React 包；其他 Web 框架请将 `react` 替换为 `vue`、`svelte` 或 `angular`。在 uni-app x 原生平台上，Canvas 上下文可能无法读取页面 CSS 自定义属性；为保证跨平台颜色一致，请显式设置组件颜色属性。修改 `theme.scss` 后运行 `npm run build:theme` 重新生成 CSS。编译后的 CSS 自定义属性适用于 React、Vue、Svelte 和 Angular，并提供 `.dark` 与 `[data-theme="dark"]` 深色主题。组件显式传入的颜色属性优先于主题变量。

内置主色主题为蓝、绿、紫、橙、红，给 Canvas 外层容器添加对应 class 即可切换；可以与深色主题组合：

```tsx
<div className="theme-green">
    <Canvas width={400} height={240}>
        <Button>Green theme</Button>
    </Canvas>
</div>
<p>--OR--</p>
<Canvas width={400} height={240} className="theme-green">
  <Button>Green theme</Button>
</Canvas>
```

| 主题         | class          | 主色      |
| ------------ | -------------- | --------- |
| 蓝色（默认） | `theme-blue`   | `#1668dc` |
| 绿色         | `theme-green`  | `#389e0d` |
| 紫色         | `theme-purple` | `#722ed1` |
| 橙色         | `theme-orange` | `#d46b08` |
| 红色         | `theme-red`    | `#cf1322` |

例如同时添加 `dark` 和 `theme-purple`，或添加 `data-theme="dark"` 与 `theme-purple`，即可使用紫色深色主题。所有主题的浅色/按压/深色强调色都根据对应主色由 Sass 统一派生，Collapse 标题栏的背景和边框也随主色变化。

主题 class 或 `data-theme` 应设置在 Canvas 或其祖先元素上，而不是单个 Canvas 组件上。表单字段使用各控件自身的主题，FormItem 错误提示使用语义化错误颜色。视频控件在所有主题中保持中性色，以便在视频画面上清晰显示。

| 组件                                        | CSS 自定义属性                                                                                                                                                                                                                                                                                       |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alert                                       | `--canvas-ui-alert-color`、`--canvas-ui-alert-{info,success,warning,error}-{background,border,icon}`                                                                                                                                                                                                 |
| Message                                     | Alert 颜色变量、`--canvas-ui-message-z-index`                                                                                                                                                                                                                                                        |
| Button / Upload                             | `--canvas-ui-button-background`、`--canvas-ui-button-color`、`--canvas-ui-button-border`、`--canvas-ui-button-pressed-background`                                                                                                                                                                    |
| Carousel                                    | `--canvas-ui-carousel-arrow`、`--canvas-ui-carousel-dot`、`--canvas-ui-carousel-active-dot`                                                                                                                                                                                                          |
| Radio / Checkbox                            | `--canvas-ui-choice-active`、`--canvas-ui-choice-border`、`--canvas-ui-choice-color`、`--canvas-ui-choice-disabled`、`--canvas-ui-choice-disabled-background`                                                                                                                                        |
| Collapse                                    | `--canvas-ui-collapse-header-background`、`--canvas-ui-collapse-border`、`--canvas-ui-collapse-color`、`--canvas-ui-collapse-disabled-color`                                                                                                                                                         |
| Dialog                                      | `--canvas-ui-dialog-mask`、`--canvas-ui-dialog-background`、`--canvas-ui-dialog-title-color`、`--canvas-ui-dialog-border`、`--canvas-ui-dialog-confirm-background`、`--canvas-ui-dialog-cancel-background`、`--canvas-ui-dialog-confirm-color`、`--canvas-ui-dialog-cancel-color`                    |
| Dropdown                                    | `--canvas-ui-dropdown-background`、`--canvas-ui-dropdown-color`、`--canvas-ui-dropdown-placeholder-color`、`--canvas-ui-dropdown-border`、`--canvas-ui-dropdown-focus-border`、`--canvas-ui-dropdown-option-background`、`--canvas-ui-dropdown-option-border`、`--canvas-ui-dropdown-disabled-color` |
| FormItem                                    | `--canvas-ui-form-error-color`                                                                                                                                                                                                                                                                       |
| Input / InputNumber / Textarea / DatePicker | `--canvas-ui-input-background`、`--canvas-ui-input-color`、`--canvas-ui-input-placeholder-color`、`--canvas-ui-input-border`、`--canvas-ui-input-focus-border`                                                                                                                                       |
| Menu                                        | `--canvas-ui-menu-background`、`--canvas-ui-menu-color`、`--canvas-ui-menu-hover-background`、`--canvas-ui-menu-selected`、`--canvas-ui-menu-selected-background`、`--canvas-ui-menu-disabled`、`--canvas-ui-menu-border`、`--canvas-ui-menu-scrollbar`                                              |
| Progress                                    | `--canvas-ui-progress-track`、`--canvas-ui-progress-active`、`--canvas-ui-progress-text`                                                                                                                                                                                                             |
| Rect / Circle / Text / Icon                 | `--canvas-ui-rect-background`、`--canvas-ui-rect-border`、`--canvas-ui-circle-background`、`--canvas-ui-circle-border`、`--canvas-ui-text-color`、`--canvas-ui-icon-color`                                                                                                                           |
| Slider                                      | `--canvas-ui-slider-track`、`--canvas-ui-slider-active`、`--canvas-ui-slider-thumb`                                                                                                                                                                                                                  |
| Switch                                      | `--canvas-ui-switch-on`、`--canvas-ui-switch-off`、`--canvas-ui-switch-thumb`                                                                                                                                                                                                                        |
| Table                                       | `--canvas-ui-table-header-background`、`--canvas-ui-table-border`、`--canvas-ui-table-row-hover-background`、`--canvas-ui-text-color`、复选框及滚动条颜色                                                                                                                                            |
| Tabs                                        | `--canvas-ui-tabs-background`、`--canvas-ui-tabs-color`、`--canvas-ui-tabs-active-color`、`--canvas-ui-tabs-indicator`、`--canvas-ui-tabs-disabled-color`                                                                                                                                            |
| Video                                       | `--canvas-ui-video-controls-bar`、`--canvas-ui-video-controls-color`、`--canvas-ui-video-controls-track`                                                                                                                                                                                             |
| ScrollView                                  | `--canvas-ui-scrollbar-track`、`--canvas-ui-scrollbar-thumb`                                                                                                                                                                                                                                         |

共享 Canvas 渲染器中，GlassSlider 的已选轨道渐变取自 `--canvas-ui-slider-active`，
GlassSwitch 的开启轨道渐变取自 `--canvas-ui-switch-on`；均从透明过渡到不透明，显式传入的
`gradient` 优先于主题。默认主题色支持十六进制和 RGB，包括内置深色主题中的百分比 RGB 值。
GlassTabs 使用 `--canvas-ui-text-color` 绘制标签，玻璃背景不自动应用主题色。

自定义某个应用主题时，可在自己的 CSS 覆盖所需变量，例如 `.brand { --canvas-ui-button-background: #6d4aff; }`。Upload 的按钮复用按钮背景和文字变量，文件名及删除图标使用 `--canvas-ui-input-color`；只有传入 `borderColor` 时才绘制边框。
{% endraw %}

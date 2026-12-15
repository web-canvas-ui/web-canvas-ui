---
layout: default
title: '安装与导入'
description: >-
    安装 Web Canvas UI 的 React、Vue、Svelte、Angular 或 uni-app x 适配器：npm 包名、导入入口与首个
    Canvas 场景准备。
---

{% raw %}
# 环境与导入

`web-canvas-ui`采用“核心引擎 + 框架适配器”的架构。uni-app x 项目请安装 `@web-canvas-ui/uniapp`；框架依赖由宿主项目提供。

```
npm install @web-canvas-ui/react

npm install @web-canvas-ui/vue

npm install @web-canvas-ui/svelte

npm install @web-canvas-ui/angular

npm install @web-canvas-ui/uniapp
```

| 框架        | 入口                     |
| ----------- | ------------------------ |
| React       | `@web-canvas-ui/react`   |
| Vue 3       | `@web-canvas-ui/vue`     |
| Svelte 5+   | `@web-canvas-ui/svelte`  |
| Angular 17+ | `@web-canvas-ui/angular` |
| uni-app x   | `@web-canvas-ui/uniapp`  |

组件必须放在对应适配器的 Canvas 容器内，并使用该框架入口导出的场景组件。不要在 Canvas 场景里放普通 DOM 元素。
{% endraw %}

## 下一步

选择与应用一致的适配器，按照示例创建第一个场景：

[React](react.html) · [Vue](vue.html) · [Svelte](svelte.html) · [Angular](angular.html) · [uni-app x](uniapp.html)

也可以直接查看[组件与 API 索引](../api/index.html)或[主题指南](theme.html)。

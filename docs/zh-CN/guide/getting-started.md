---
layout: default
title: '安装与导入'
---

{% raw %}
# 环境与导入

`web-canvas-ui`采用了“核心引擎 + 框架适配器”的架构设计。为了让你获得最佳的性能和原生开发体验，并确保主Canvas项目已配置相应框架：React 18+、Vue 3、Svelte 5+ 或 Angular 17+。

```
npm install @web-canvas-ui/react

npm install @web-canvas-ui/vue

npm install @web-canvas-ui/svelte

npm install @web-canvas-ui/angular
```

| 框架        | 入口                     |
| ----------- | ------------------------ |
| React       | `@web-canvas-ui/react`   |
| Vue 3       | `@web-canvas-ui/vue`     |
| Svelte 5+   | `@web-canvas-ui/svelte`  |
| Angular 17+ | `@web-canvas-ui/angular` |

组件必须放在对应适配器的 Canvas 容器内，并使用该框架入口导出的场景组件。不要在 Canvas 场景里放普通 DOM 元素。
{% endraw %}

## 下一步

选择与应用一致的适配器，按照示例创建第一个场景：

[React](react.html) · [Vue](vue.html) · [Svelte](svelte.html) · [Angular](angular.html)

也可以直接查看[组件与 API 索引](../api/index.html)或[主题指南](theme.html)。

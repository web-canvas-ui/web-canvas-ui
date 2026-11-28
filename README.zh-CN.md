<div align="center">
  <img src="./src/assets/web-canvas-ui-logo-bright.svg" alt="Project Logo" />
</div>

# Web Canvas UI (React, Vue 3, Svelte, Angular)

[English](./README.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [繁體中文](./README.zh-TW.md) · [Русский](./README.ru.md) · [简体中文](./README.zh-CN.md)

📚 [中文文档站](https://web-canvas-ui.github.io/web-canvas-ui/zh-CN/)

基于 Canvas 2D 的声明式组件库，提供 **React**、**Vue 3**、**Svelte 5+** 和 **Angular 17+** 适配器。各框架从独立入口导入并使用原生组件/模板语法；底层 Canvas engine 和控件绘制逻辑共用。控件外观由 Canvas 绘制。

> **适配器说明：** React、Vue、Svelte、Angular 分别从 `@web-canvas-ui/react`、`@web-canvas-ui/vue`、`@web-canvas-ui/svelte`、`@web-canvas-ui/angular` 导入。请根据主Canvas框架选择入口，不要混用组件。它们可以复用同一套 engine 和控件绘制实现。

> **共享组件契约：** 每个控件按 `src/canvas-ui/components/<Component>/` 归档，`<component>.ts` 定义 Props 类型和 Canvas 绘制函数，`logic.ts`（需要时）保存该控件独有的交互/业务逻辑。公共类型从 `components/types.ts` 汇总，再由 `src/canvas-ui/types.ts` 和各框架入口导出；React、Vue、Svelte、Angular 适配器共用此类型契约。新增组件的完整步骤见 [组件开发指南](./COMPONENT-DEVELOPMENT.zh-CN.md)。

### 克隆项目

首先，将代码克隆到本地并进入项目目录：

```bash
git clone https://github.com/web-canvas-ui/web-canvas-ui.git
cd web-canvas-ui
npm install
npm run dev

OR
```

[▶️ ui-demo](https://codesandbox.io/p/sandbox/web-canvas-ui-demo-2jhwsn)

[▶️ form-demo](https://codesandbox.io/p/sandbox/form-demo-drvqqk)

[▶️ echarts-demo](https://codesandbox.io/p/sandbox/echarts-demo-f348dg)

## 环境与导入

`web-canvas-ui`采用了“核心引擎 + 框架适配器”的架构设计。为了让你获得最佳的性能和原生开发体验，并确保主Canvas项目已配置相应框架：React 19+、Vue 3、Svelte 5+ 或 Angular 17+。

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

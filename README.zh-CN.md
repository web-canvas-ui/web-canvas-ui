<div align="center">
  <img src="./src/assets/web-canvas-ui-logo-bright.svg" alt="Project Logo" />
</div>

# Web Canvas UI (React, Vue 3, Svelte, Angular)

[English](./README.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [繁體中文](./README.zh-TW.md) · [Русский](./README.ru.md) · [简体中文](./README.zh-CN.md)

📚 [中文文档站](https://web-canvas-ui.github.io/web-canvas-ui/zh-CN/)

基于 Canvas 2D 的声明式组件库，提供 **React**、**Vue 3**、**Svelte 5+** 和 **Angular 17+** 适配器。各框架从独立入口导入并使用原生组件/模板语法；底层 Canvas engine 和控件绘制逻辑共用。控件外观由 Canvas 绘制。


![虚拟 DOM、真实 DOM 与 Canvas UI 渲染性能对比](./docs/assets/performance-comparison-chart.zh-CN.png)

| 指标        | 真实 DOM             | 虚拟 DOM                     | Canvas UI                     | 优势                     |
| ----------- | ------------------------ | ------------------------ | ------------------------ | ------------------------ |
| 首次渲染 (10k元素)       | 139.2 ms   | 418.3 ms   | 143.5 ms   | Canvas ≈ 原生 DOM，虚拟 DOM 慢 3 倍   |
| 空闲 FPS (1k节点)       | 58.2     | 55.8   | 59.5   | 三者接近 60fps 上限   |
| 空闲 FPS (10k节点)   | 42.5  | 28.3   | 58.7   | Canvas 保持高帧，虚拟 DOM 方案大幅下降   |
| 动画 FPS (1k节点) | 56.8 | 52.1   | 58.9   | Canvas 微弱领先   |
| 动画 FPS (10k节点) | 35.2 | 18.7   | 55.3   | Canvas 优势巨大：近 3 倍于 虚拟 DOM   |

Canvas UI 核心优势一眼可见：
<ol>
    <li>首屏渲染：与原生 DOM 持平，无虚拟 DOM 开销</li>
    <li>大量节点扩展性：10k 节点时仍保持 ~55-59 fps，DOM 方案降至 18-42 fps</li>
    <li>动画性能：无布局/重排开销，GPU 友好的即时模式渲染</li>
    <li>内存效率：无虚拟 DOM 树、无 Fiber 节点、无合成层开销</li>
</ol>


> **适配器说明：** React、Vue、Svelte、Angular 分别从 `@web-canvas-ui/react`、`@web-canvas-ui/vue`、`@web-canvas-ui/svelte`、`@web-canvas-ui/angular` 导入。请根据主Canvas框架选择入口，不要混用组件。它们可以复用同一套 engine 和控件绘制实现。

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

[▶️ table-demo](https://codesandbox.io/p/sandbox/table-demo-x3gtxx)

[▶️ Box2D-physics-demo](https://codesandbox.io/p/sandbox/22x9m6)

[▶️ bounce-demo](https://codesandbox.io/p/sandbox/bounce-demo-rcv23w)

## 环境与导入

`web-canvas-ui`采用了“核心引擎 + 框架适配器”的架构设计。为了让你获得最佳的性能和原生开发体验，并确保主Canvas项目已配置相应框架：React 19+、Vue 3、Svelte 5+ 或 Angular 17+。

| 框架        | 入口                     |
| ----------- | ------------------------ |
| React       | `@web-canvas-ui/react`   |
| Vue 3       | `@web-canvas-ui/vue`     |
| Svelte 5+   | `@web-canvas-ui/svelte`  |
| Angular 17+ | `@web-canvas-ui/angular` |

组件必须放在对应适配器的 Canvas 容器内，并使用该框架入口导出的场景组件。不要在 Canvas 场景里放普通 DOM 元素。

React 和 Vue 包使用内联 Worker。如果站点配置了内容安全策略（CSP），请在 `worker-src` 中允许 `blob:`。这些包仍为 ESM，需要支持 ESM 的打包工具。

Worker 的 Canvas 2D 上下文会请求低延迟渲染、避免频繁像素读取提示，并保留透明度和 sRGB 色彩。浏览器可以忽略这些提示；它们不能保证 GPU 加速，低延迟渲染也可能在部分设备上出现画面撕裂。

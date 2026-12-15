# Web Canvas UI (React, Vue 3, Svelte, Angular, uni-app x)

[English](./README.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [繁體中文](./README.zh-TW.md) · [Русский](./README.ru.md) · [简体中文](./README.zh-CN.md)

📚 [Documentation](https://web-canvas-ui.github.io/web-canvas-ui/)

A declarative component library built on Canvas 2D, with adapters for **React**, **Vue 3**, **Svelte 5+**, **Angular 17+**, and **uni-app x**. Each framework imports from its own entry and uses native component/template syntax, while the underlying Canvas engine and control drawing logic are shared. Controls are drawn by Canvas.

![Virtual DOM, Real DOM, and Canvas UI rendering performance comparison](./docs/assets/performance-comparison-chart.en.png)

| Metric                      | Real DOM | Virtual DOM | Canvas UI | Advantage                                                           |
| --------------------------- | -------- | ----------- | --------- | ------------------------------------------------------------------- |
| First render (10k elements) | 139.2 ms | 418.3 ms    | 143.5 ms  | Canvas ≈ native DOM; virtual DOM is 3x slower                       |
| Idle FPS (1k nodes)         | 58.2     | 55.8        | 59.5      | All three are near the 60 FPS limit                                 |
| Idle FPS (10k nodes)        | 42.5     | 28.3        | 58.7      | Canvas maintains a high frame rate as virtual DOM performance drops |
| Animation FPS (1k nodes)    | 56.8     | 52.1        | 58.9      | Canvas has a slight lead                                            |
| Animation FPS (10k nodes)   | 35.2     | 18.7        | 55.3      | Canvas has a major advantage: nearly 3x virtual DOM                 |

Canvas UI's core advantages at a glance:
<ol>
    <li>First render: on par with native DOM, with no virtual DOM overhead</li>
    <li>Scalability: maintains ~55–59 FPS at 10k nodes, while DOM drops to 18–42 FPS</li>
    <li>Animation performance: no layout/reflow overhead and GPU-friendly immediate-mode rendering</li>
    <li>Memory efficiency: no virtual DOM tree, Fiber nodes, or compositing-layer overhead</li>
</ol>

> **Adapters:** React, Vue, Svelte, Angular, and uni-app x import from
> `@web-canvas-ui/react`, `@web-canvas-ui/vue`, `@web-canvas-ui/svelte`,
> `@web-canvas-ui/angular`, and `@web-canvas-ui/uniapp` respectively. Choose the entry that
> matches your host Canvas framework and do not mix components. Those five adapters share the
> Canvas 2D engine and control drawing implementation. An experimental React Native WebGPU source
> entry is available in [`src/canvas-ui/react-native`](./src/canvas-ui/react-native/). It supports
> themed controls, tabs, collapsible panels, carousels, menus, selectable tables and glass effects.
> Some controls remain previews; see the [React Native demo](./src/demos/ReactNativeDemo.tsx).

### Clone the Repository

First, clone the code locally and enter the project directory:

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

## Environment and Imports

`web-canvas-ui` uses a “core engine + framework adapters” architecture. Use `@web-canvas-ui/uniapp` in a uni-app x project; the stable entries require React 18+, Vue 3, Svelte 5+, or Angular 17+ as appropriate. The experimental React Native entry requires React Native 0.81+ with the New Architecture and `react-native-webgpu`.

| Framework                   | Entry                         |
| --------------------------- | ----------------------------- |
| React                       | `@web-canvas-ui/react`        |
| Vue 3                       | `@web-canvas-ui/vue`          |
| Svelte 5+                   | `@web-canvas-ui/svelte`       |
| Angular 17+                 | `@web-canvas-ui/angular`      |
| uni-app x                   | `@web-canvas-ui/uniapp`       |
| React Native (experimental) | `@web-canvas-ui/react-native` |

Components must be placed inside the corresponding adapter's Canvas container and use the scene components exported by that framework's entry. Do not place plain DOM elements inside a Canvas scene.

The React, Vue, Svelte, and Angular packages use an inline Worker. If your site uses a Content
Security Policy, allow `blob:` in `worker-src`; uni-app x uses its native Canvas runtime instead.
All packages are ESM and require a compatible build setup.

The worker's Canvas 2D context requests low-latency rendering and avoids the frequent-readback
hint while retaining transparency and sRGB colors. Browsers may ignore these hints; they do not
guarantee GPU acceleration, and low-latency rendering can cause tearing on some systems.

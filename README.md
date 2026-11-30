<div align="center">
  <img src="./src/assets/web-canvas-ui-logo-bright.svg" alt="Project Logo" />
</div>

# Web Canvas UI (React, Vue 3, Svelte, Angular)

[English](./README.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [繁體中文](./README.zh-TW.md) · [Русский](./README.ru.md) · [简体中文](./README.zh-CN.md)

📚 [Documentation](https://web-canvas-ui.github.io/web-canvas-ui/)

A declarative component library built on Canvas 2D, with **React**, **Vue 3**, **Svelte 5+**, and **Angular 17+** adapters. Each framework imports from its own entry and uses native component/template syntax, while the underlying Canvas engine and control drawing logic are shared. Controls are drawn by Canvas.

> **Adapters:** React, Vue, Svelte, and Angular import from `@web-canvas-ui/react`, `@web-canvas-ui/vue`, `@web-canvas-ui/svelte`, and `@web-canvas-ui/angular` respectively. Choose the entry that matches your host Canvas framework and do not mix components. They all share the same engine and control drawing implementation.

> **Shared component contract:** Each control is organized under `src/canvas-ui/components/<Component>/`. `<component>.ts` defines the Props type and Canvas drawing function, while `logic.ts` (when needed) contains control-specific interaction and business logic. Public types are collected in `components/types.ts` and re-exported by `src/canvas-ui/types.ts` and each framework entry. React, Vue, Svelte, and Angular adapters share this type contract. See the [component development guide](https://web-canvas-ui.github.io/web-canvas-ui/guide/development.html) for the complete process.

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

## Environment and Imports

`web-canvas-ui` uses a “core engine + framework adapters” architecture. For the best performance and native development experience, make sure your host Canvas project is configured for the corresponding framework: React 19+, Vue 3, Svelte 5+, or Angular 17+.

```
npm install @web-canvas-ui/react

npm install @web-canvas-ui/vue

npm install @web-canvas-ui/svelte

npm install @web-canvas-ui/angular
```

| Framework   | Entry                    |
| ----------- | ------------------------ |
| React       | `@web-canvas-ui/react`   |
| Vue 3       | `@web-canvas-ui/vue`      |
| Svelte 5+   | `@web-canvas-ui/svelte`   |
| Angular 17+ | `@web-canvas-ui/angular`  |

Components must be placed inside the corresponding adapter's Canvas container and use the scene components exported by that framework's entry. Do not place plain DOM elements inside a Canvas scene.

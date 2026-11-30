<div align="center">
  <img src="./src/assets/web-canvas-ui-logo-bright.svg" alt="Project Logo" />
</div>

# Web Canvas UI (React, Vue 3, Svelte, Angular)

[English](./README.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [繁體中文](./README.zh-TW.md) · [Русский](./README.ru.md) · [简体中文](./README.zh-CN.md)

📚 [文件](https://web-canvas-ui.github.io/web-canvas-ui/)

基於 Canvas 2D 的宣告式元件庫，提供 **React**、**Vue 3**、**Svelte 5+** 和 **Angular 17+** 介面卡。各框架從獨立入口匯入並使用原生元件/範本語法；底層 Canvas engine 和控制項繪製邏輯共用，控制項外觀由 Canvas 繪製。

> **介面卡說明：** React、Vue、Svelte、Angular 分別從 `@web-canvas-ui/react`、`@web-canvas-ui/vue`、`@web-canvas-ui/svelte`、`@web-canvas-ui/angular` 匯入。請根據主 Canvas 框架選擇入口，不要混用元件。它們共用同一套 engine 和控制項繪製實作。

> **共用元件契約：** 每個控制項依 `src/canvas-ui/components/<Component>/` 歸檔。`<component>.ts` 定義 Props 型別和 Canvas 繪製函式，`logic.ts`（需要時）保存該控制項獨有的互動/業務邏輯。公共型別從 `components/types.ts` 彙整，再由 `src/canvas-ui/types.ts` 和各框架入口匯出；React、Vue、Svelte、Angular 介面卡共用此型別契約。完整流程請參閱[元件開發指南](https://web-canvas-ui.github.io/web-canvas-ui/guide/development.html)。

### 複製專案

首先將程式碼複製到本機並進入專案目錄：

```bash
git clone https://github.com/web-canvas-ui/web-canvas-ui.git
cd web-canvas-ui
npm install
npm run dev

或
```

[▶️ ui-demo](https://codesandbox.io/p/sandbox/web-canvas-ui-demo-2jhwsn)

[▶️ form-demo](https://codesandbox.io/p/sandbox/form-demo-drvqqk)

[▶️ echarts-demo](https://codesandbox.io/p/sandbox/echarts-demo-f348dg)

## 環境與匯入

`web-canvas-ui` 採用「核心引擎 + 框架介面卡」架構。為了獲得最佳效能和原生開發體驗，請確認主 Canvas 專案已設定對應框架：React 19+、Vue 3、Svelte 5+ 或 Angular 17+。

```
npm install @web-canvas-ui/react

npm install @web-canvas-ui/vue

npm install @web-canvas-ui/svelte

npm install @web-canvas-ui/angular
```

| 框架        | 入口                     |
| ----------- | ------------------------ |
| React       | `@web-canvas-ui/react`   |
| Vue 3       | `@web-canvas-ui/vue`      |
| Svelte 5+   | `@web-canvas-ui/svelte`   |
| Angular 17+ | `@web-canvas-ui/angular`  |

元件必須放在對應介面卡的 Canvas 容器內，並使用該框架入口匯出的場景元件。不要在 Canvas 場景裡放一般 DOM 元素。

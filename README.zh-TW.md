# Web Canvas UI (React、Vue 3、Svelte、Angular、uni-app x)

[English](./README.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [繁體中文](./README.zh-TW.md) · [Русский](./README.ru.md) · [简体中文](./README.zh-CN.md)

📚 [文件](https://web-canvas-ui.github.io/web-canvas-ui/)

基於 Canvas 2D 的宣告式元件庫，提供 **React**、**Vue 3**、**Svelte 5+**、**Angular 17+** 和 **uni-app x** 介面卡。各框架從獨立入口匯入並使用原生元件/範本語法；底層 Canvas engine 和控制項繪製邏輯共用，控制項外觀由 Canvas 繪製。

![虛擬 DOM、真實 DOM 與 Canvas UI 繪製效能比較](./docs/assets/performance-comparison-chart.zh-TW.png)

| 指標                  | 真實 DOM | 虛擬 DOM | Canvas UI | 優勢                                      |
| --------------------- | -------- | -------- | --------- | ----------------------------------------- |
| 首次繪製 (10k 個元素) | 139.2 ms | 418.3 ms | 143.5 ms  | Canvas 約等同原生 DOM；虛擬 DOM 慢約 3 倍 |
| 閒置 FPS (1k 個節點)  | 58.2     | 55.8     | 59.5      | 三種方式皆接近 60 FPS 上限                |
| 閒置 FPS (10k 個節點) | 42.5     | 28.3     | 58.7      | DOM 效能大幅下降時，Canvas 仍維持高 FPS   |
| 動畫 FPS (1k 個節點)  | 56.8     | 52.1     | 58.9      | Canvas 略勝                               |
| 動畫 FPS (10k 個節點) | 35.2     | 18.7     | 55.3      | Canvas 優勢明顯：接近虛擬 DOM 的 3 倍     |

Canvas UI 的核心優勢一目了然：
<ol>
    <li>首次繪製：與原生 DOM 相當，沒有虛擬 DOM 的額外負擔</li>
    <li>大量節點擴展性：10k 個節點時仍維持約 55～59 FPS，DOM 則降至 18～42 FPS</li>
    <li>動畫效能：沒有版面配置／重排負擔，採用 GPU 友善的即時模式繪製</li>
    <li>記憶體效率：沒有虛擬 DOM 樹、Fiber 節點或合成圖層的額外負擔</li>
</ol>

> **介面卡說明：** React、Vue、Svelte、Angular 和 uni-app x 分別從 `@web-canvas-ui/react`、`@web-canvas-ui/vue`、`@web-canvas-ui/svelte`、`@web-canvas-ui/angular` 和 `@web-canvas-ui/uniapp` 匯入。請根據主 Canvas 專案選擇入口，不要混用元件。它們共用同一套 engine 和控制項繪製實作。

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

[▶️ table-demo](https://codesandbox.io/p/sandbox/table-demo-x3gtxx)

[▶️ Box2D-physics-demo](https://codesandbox.io/p/sandbox/22x9m6)

[▶️ bounce-demo](https://codesandbox.io/p/sandbox/bounce-demo-rcv23w)

## 環境與匯入

`web-canvas-ui` 採用「核心引擎 + 框架介面卡」架構。uni-app x 專案請使用 `@web-canvas-ui/uniapp`；其他入口分別適用於 React 18+、Vue 3、Svelte 5+ 和 Angular 17+。

| 框架                        | 入口                          |
| --------------------------- | ----------------------------- |
| React                       | `@web-canvas-ui/react`        |
| Vue 3                       | `@web-canvas-ui/vue`          |
| Svelte 5+                   | `@web-canvas-ui/svelte`       |
| Angular 17+                 | `@web-canvas-ui/angular`      |
| uni-app x                   | `@web-canvas-ui/uniapp`       |
| React Native (experimental) | `@web-canvas-ui/react-native` |

元件必須放在對應介面卡的 Canvas 容器內，並使用該框架入口匯出的場景元件。不要在 Canvas 場景裡放一般 DOM 元素。

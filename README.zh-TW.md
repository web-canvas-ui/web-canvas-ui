<div align="center">
  <img src="./src/assets/web-canvas-ui-logo-bright.svg" alt="Project Logo" />
</div>

# Web Canvas UI (React, Vue 3, Svelte, Angular)

[English](./README.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [繁體中文](./README.zh-TW.md) · [Русский](./README.ru.md) · [简体中文](./README.zh-CN.md)

基於 Canvas 2D 的宣告式元件庫，提供 **React**、**Vue 3**、**Svelte 5+** 和 **Angular 17+** 介面卡。各框架從獨立入口匯入並使用原生元件/範本語法；底層 Canvas engine 和控制繪製邏輯共用。控制項外觀由 Canvas 繪製。

> **介面卡說明：** React、Vue、Svelte、Angular 分別從 `@web-canvas-ui/react`、`@web-canvas-ui/vue`、`@web-canvas-ui/svelte`、`@web-canvas-ui/angular` 匯入。請根據主 Canvas 框架選擇入口，不要混用元件。它們可以共用同一套 engine 和控制繪製實作。

> **共用元件契約：** 每個控制項依 `src/canvas-ui/components/<Component>/` 歸檔，入口 `index.ts` 統一匯出元件 API，`<component>.ts` 定義 Props 型別和 Canvas 繪製函式，`logic.ts`（需要時）保存該控制項獨有的互動/業務邏輯。公共型別從 `components/types.ts` 匯總，再由 `src/canvas-ui/types.ts` 和各框架入口匯出；React、Vue、Svelte、Angular 介面卡共用此型別契約。新增元件的完整步驟見[元件開發指南](./COMPONENT-DEVELOPMENT.zh-CN.md)。

### 複製專案

先將程式碼複製到本機並進入專案目錄：

```bash
git clone https://github.com/web-canvas-ui/web-canvas-ui.git
cd web-canvas-ui
npm install
npm run dev
```

或
[▶️ ui-demo](https://codesandbox.io/p/sandbox/web-canvas-ui-demo-2jhwsn)

[▶️ form-demo](https://codesandbox.io/p/sandbox/form-demo-drvqqk)

[▶️ echarts-demo](https://codesandbox.io/p/sandbox/echarts-demo-f348dg)

## 全域主題色

主題顏色集中定義在 [`theme.scss`](src/canvas-ui/theme.scss) 的 `$primary: #1668dc`。只需修改這個主色變數，就會統一更新按鈕、選取態、焦點邊框、進度條等強調色。淺色由主色與白色混合派生，按壓深色由主色降低亮度派生；公共色階也會輸出為 `--canvas-ui-primary*` CSS 變數。`theme.css` 是編譯輸出，應用程式的全域 CSS 匯入它，不要直接編輯產生檔案：

```css
@import '@web-canvas-ui/react/theme.css';
```

上例使用 React 套件；其他框架請將 `react` 替換為 `vue`、`svelte` 或 `angular`。修改 `theme.scss` 後執行 `npm run build:theme` 重新產生 CSS。編譯後的 CSS 自訂屬性適用於 React、Vue、Svelte 和 Angular，並提供 `.dark` 與 `[data-theme="dark"]` 深色主題。元件明確傳入的顏色屬性優先於主題變數。

內建主色主題為藍、綠、紫、橙、紅，給 Canvas 外層容器加入對應 class 即可切換；可以與深色主題組合：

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

| 主題         | class          | 主色      |
| ------------ | -------------- | --------- |
| 藍色（預設） | `theme-blue`   | `#1668dc` |
| 綠色         | `theme-green`  | `#389e0d` |
| 紫色         | `theme-purple` | `#722ed1` |
| 橙色         | `theme-orange` | `#d46b08` |
| 紅色         | `theme-red`    | `#cf1322` |

例如同時加入 `dark` 和 `theme-purple`，或加入 `data-theme="dark"` 與 `theme-purple`，即可使用紫色深色主題。所有主題的淺色/按壓/深色強調色都根據對應主色由 Sass 統一派生。

主題 class 或 `data-theme` 應設定在 Canvas 或其祖先元素上，而非個別 Canvas 元件上。表單欄位使用各控制項自身的主題，FormItem 錯誤提示使用語意化錯誤顏色。影片控制項在所有主題中保持中性色，以便在畫面上清楚顯示。

| 元件                          | CSS 自訂屬性                                                                                                                                                                                                                                                                                         |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button / Upload               | `--canvas-ui-button-background`、`--canvas-ui-button-color`、`--canvas-ui-button-border`、`--canvas-ui-button-pressed-background`                                                                                                                                                                    |
| Carousel                      | `--canvas-ui-carousel-arrow`、`--canvas-ui-carousel-dot`、`--canvas-ui-carousel-active-dot`                                                                                                                                                                                                          |
| Radio / Checkbox              | `--canvas-ui-choice-active`、`--canvas-ui-choice-border`、`--canvas-ui-choice-color`、`--canvas-ui-choice-disabled`、`--canvas-ui-choice-disabled-background`                                                                                                                                        |
| Collapse                      | `--canvas-ui-collapse-header-background`、`--canvas-ui-collapse-border`、`--canvas-ui-collapse-color`、`--canvas-ui-collapse-disabled-color`                                                                                                                                                         |
| Dialog                        | `--canvas-ui-dialog-mask`、`--canvas-ui-dialog-background`、`--canvas-ui-dialog-title-color`、`--canvas-ui-dialog-border`、`--canvas-ui-dialog-confirm-background`、`--canvas-ui-dialog-cancel-background`、`--canvas-ui-dialog-confirm-color`、`--canvas-ui-dialog-cancel-color`                    |
| Dropdown                      | `--canvas-ui-dropdown-background`、`--canvas-ui-dropdown-color`、`--canvas-ui-dropdown-placeholder-color`、`--canvas-ui-dropdown-border`、`--canvas-ui-dropdown-focus-border`、`--canvas-ui-dropdown-option-background`、`--canvas-ui-dropdown-option-border`、`--canvas-ui-dropdown-disabled-color` |
| FormItem                      | `--canvas-ui-form-error-color` |
| Input / Textarea / DatePicker | `--canvas-ui-input-background`、`--canvas-ui-input-color`、`--canvas-ui-input-placeholder-color`、`--canvas-ui-input-border`、`--canvas-ui-input-focus-border`                                                                                                                                       |
| Progress                      | `--canvas-ui-progress-track`、`--canvas-ui-progress-active`、`--canvas-ui-progress-text`                                                                                                                                                                                                             |
| Rect / Circle / Text / Icon   | `--canvas-ui-rect-background`、`--canvas-ui-rect-border`、`--canvas-ui-circle-background`、`--canvas-ui-circle-border`、`--canvas-ui-text-color`、`--canvas-ui-icon-color`                                                                                                                           |
| Slider                        | `--canvas-ui-slider-track`、`--canvas-ui-slider-active`、`--canvas-ui-slider-thumb`                                                                                                                                                                                                                  |
| Switch                        | `--canvas-ui-switch-on`、`--canvas-ui-switch-off`、`--canvas-ui-switch-thumb`                                                                                                                                                                                                                        |
| Tabs                          | `--canvas-ui-tabs-background`、`--canvas-ui-tabs-color`、`--canvas-ui-tabs-active-color`、`--canvas-ui-tabs-indicator`、`--canvas-ui-tabs-disabled-color`                                                                                                                                            |
| Video                         | `--canvas-ui-video-controls-bar`、`--canvas-ui-video-controls-color`、`--canvas-ui-video-controls-track` |

要自訂某個應用程式主題時，可在自己的 CSS 覆寫所需變數，例如 `.brand { --canvas-ui-button-background: #6d4aff; }`。Upload 的按鈕共用按鈕背景和文字變數，檔案名稱及刪除圖示使用 `--canvas-ui-input-color`；只有傳入 `borderColor` 時才繪製邊框。

下方屬性表中的「主題 / 值」表示未指定屬性時使用對應主題變數，變數不存在或為空時使用所列後備值。

## 環境與匯入

將 `web-canvas-ui` 目錄放入專案，並確保主 Canvas 專案已設定對應框架：React 19+、Vue 3、Svelte 5+ 或 Angular 17+。Vue 使用單一檔案元件範本，不需要 JSX 外掛或 `jsxImportSource` 設定；Svelte 專案需要 Svelte 編譯器及對應建置外掛；Angular 專案需要 `@angular/core` 和 Angular 建置設定。框架相依由主 Canvas 專案提供，本目錄不強制其他框架的相依。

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

元件必須放在對應介面卡的 Canvas 容器內，並使用該框架入口匯出的場景元件。不要在 Canvas 場景裡放一般 DOM 元素。

## 快速開始（React）

```tsx
import { useRef, useState } from 'react';
import { Canvas, Group, Rect, Text, Input, Button } from '@web-canvas-ui/react';
import type { CanvasHandle } from '@web-canvas-ui/react';
import './theme.css';

export function ProfileCanvas() {
    const [name, setName] = useState('');
    const canvasRef = useRef<CanvasHandle>(null);

    const exportPng = () => {
        const dataUrl = canvasRef.current?.toDataURL({
            type: 'image/png',
            pixelRatio: 2,
        });
        if (!dataUrl) return;

        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = 'profile.png';
        link.click();
    };

    return (
        <section>
            <Canvas ref={canvasRef} width={420} height={220}>
                <Group x={24} y={24}>
                    <Rect width={340} height={170} color="#f5f8fc" radius={12} />
                    <Text x={16} y={16} fontSize={20} color="#222" text="Profile" />
                    <Input
                        x={16}
                        y={54}
                        width={280}
                        padding={10}
                        value={name}
                        placeholder="Your name"
                        onChange={setName}
                    />
                    <Text
                        x={16}
                        y={108}
                        width={280}
                        fontSize={16}
                        text={name ? `Hello, ${name}` : 'Type your name'}
                    />
                    <Button
                        x={16}
                        y={136}
                        width={120}
                        height={36}
                        backgroundColor="#3478f6"
                        fontColor="#fff"
                        onClick={exportPng}
                    >
                        Export Image
                    </Button>
                </Group>
            </Canvas>
        </section>
    );
}
```

`x`、`y` 是元件相對於父層的位置，單位為 Canvas 邏輯像素。`Group` 可巢狀，子元件座標會累加父層的位置、縮放和旋轉。

## 快速開始（Vue 3 單一檔案元件）

Vue 介面卡位於獨立的 `web-canvas-ui/vue` 入口。直接在 `.vue` 檔案的範本中巢狀 Canvas UI 元件即可，不需要 TSX、JSX 外掛或手動建立 Canvas 節點陣列：

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { Canvas, Group, Rect, Text, Input, Button } from '@web-canvas-ui/vue';
import type { CanvasHandle } from '@web-canvas-ui/vue';
import './theme.css';

const name = ref('');
const canvasRef = ref<CanvasHandle | null>(null);

function exportPng() {
    const dataUrl = canvasRef.value?.toDataURL({
        type: 'image/png',
        pixelRatio: 2,
    });
    if (!dataUrl) return;

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'profile.png';
    link.click();
}
</script>

<template>
    <Canvas ref="canvasRef" :width="420" :height="220">
        <Group :x="24" :y="24">
            <Rect :width="340" :height="170" color="#f5f8fc" :radius="12" />
            <Text :x="16" :y="16" :font-size="20" text="Vue 3 Canvas" />
            <Input
                :x="16"
                :y="54"
                :width="280"
                :padding="10"
                :value="name"
                placeholder="Your name"
                @change="name = $event"
            />
            <Text
                :x="16"
                :y="104"
                :width="280"
                :text="name ? `Hello, ${name}` : 'Type your name'"
            />
            <Button :x="16" :y="142" :width="120" :height="36" @click="exportPng">
                匯出圖片
            </Button>
        </Group>
    </Canvas>
</template>
```

Vue 範本透過 `:value` 綁定響應式狀態、透過 `@change` 更新；Canvas 元件會在 Vue 更新後同步場景。

## 快速開始（Svelte 5+）

在 Svelte 5 範本中使用 Svelte 入口匯出的元件。`Canvas` 可用 `bind:this` 存取匯出方法：

```svelte
<script lang="ts">
  import { Canvas, Group, Rect, Text, Input, Button } from '@web-canvas-ui/svelte';
  import type { CanvasHandle } from '@web-canvas-ui/svelte';
  import './theme.css';

  let name = $state('');
  let canvas = $state<CanvasHandle>();

  function exportPng() {
    const dataUrl = canvas?.toDataURL({ type: 'image/png', pixelRatio: 2 });
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'profile.png';
    link.click();
  }
</script>

<Canvas bind:this={canvas} width={420} height={180}>
  <Group x={16} y={16}>
    <Rect width={340} height={140} color="#f5f8fc" radius={12} />
    <Text x={16} y={16} text="Svelte Canvas" />
    <Input
      x={16}
      y={48}
      value={name}
      placeholder="Your name"
      onChange={(value) => name = value}
    />
    <Text x={16} y={92} text={name ? `Hello, ${name}` : 'Type your name'} />
    <Button x={220} y={48} text="Export" onClick={exportPng} />
  </Group>
</Canvas>
```

Svelte 控制項屬性變化會同步到 Canvas 場景；

## 快速開始（Angular 17+）

Angular 入口提供 standalone `Canvas` 元件和場景指令。在使用它們的 standalone 元件中匯入所需符號：

```ts
import { Component, ViewChild } from '@angular/core';
import { Button, Canvas, Group, Input, Rect, Text } from '@web-canvas-ui/angular';

@Component({
    selector: 'app-root',
    styleUrl: './theme.css',
    standalone: true,
    imports: [Canvas, Group, Rect, Text, Input, Button],
    template: `
        <canvas-ui #canvas="canvasUi" [width]="420" [height]="180">
            <canvas-group [x]="16" [y]="16">
                <canvas-rect
                    [width]="340"
                    [height]="140"
                    color="#f5f8fc"
                    [radius]="12"
                ></canvas-rect>
                <canvas-text [x]="16" [y]="16" text="Angular Canvas"></canvas-text>
                <canvas-input
                    [x]="16"
                    [y]="48"
                    [value]="name"
                    placeholder="Your name"
                    (valueChange)="onInputChange($event)"
                ></canvas-input>
                <canvas-text
                    [x]="16"
                    [y]="92"
                    [text]="name ? 'Hello, ' + name : 'Type your name'"
                ></canvas-text>
                <canvas-button
                    [x]="220"
                    [y]="48"
                    text="Export"
                    (click)="exportPng()"
                ></canvas-button>
            </canvas-group>
        </canvas-ui>
    `,
})
export class ProfileCanvas {
    name = '';
    @ViewChild('canvas') canvas?: Canvas;

    exportPng() {
        const dataUrl = this.canvas?.toDataURL({ type: 'image/png', pixelRatio: 2 });
        if (!dataUrl) return;
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = 'profile.png';
        link.click();
    }
    onInputChange(e: any) {
        this.name = e;
    }
}
```

Angular 使用 `<canvas-...>` 指令選擇器宣告 Canvas 場景節點。輸入框、下拉選單和滑桿使用 `(valueChange)` 輸出，開關使用 `(checkedChange)`，按鈕使用 `(click)`。

互動屬性依框架習慣傳遞：React 使用 `onChange`/`onClick` props，Vue 使用 `@change`/`@click`，Svelte 使用 `onChange`/`onClick` 回呼 props；Angular 使用 `(valueChange)`、`(checkedChange)` 和 `(click)` 輸出綁定。

## 通用屬性

除 `Canvas` 外，所有可見元件都支援以下變換屬性：

| 屬性       | 型別      | 預設值 | 說明                                                      |
| ---------- | --------- | -----: | --------------------------------------------------------- |
| `x`        | `number`  |    `0` | 相對於父層的水平位置。                                    |
| `y`        | `number`  |    `0` | 相對於父層的垂直位置。                                    |
| `rotation` | `number`  |    `0` | 旋轉弧度。                                                |
| `scaleX`   | `number`  |    `1` | 水平變換縮放。                                            |
| `scaleY`   | `number`  |    `1` | 垂直變換縮放。                                            |
| `visible`  | `boolean` | `true` | 是否繪製；設為 `false` 時，其子元件也隱藏且不會回應點擊。 |

### 鍵盤與無障礙

`Input`、`Textarea`、`DatePicker`、`Button`、`Upload`、`Switch`、`Radio`、`Checkbox`、`Slider` 和 `Dropdown` 支援鍵盤焦點和原生無障礙語意。透過互動元件的 `ariaLabel` 設定易於理解的名稱，例如 `<Switch ariaLabel="接收通知" />`；輸入框未指定時使用 placeholder。表單錯誤會關聯到欄位的無障礙描述。

目前尚未涵蓋 Tabs、Collapse、Carousel、Video 和自訂繪製控制項的鍵盤操作。請針對實際應用繼續進行鍵盤與螢幕閱讀器測試。

### 尺寸規則

- `Rect`、`Upload`、`Dropdown`、`DatePicker`、`Slider`、`Switch`、`Button` 用 `width` 和 `height` 設定尺寸。
- `Circle` 使用 `radius`（預設 `10`）設定半徑，直徑為半徑的兩倍。
- `width`/`height` 未設定時使用各元件文件所列預設值。`Group` 是容器，沒有獨立寬高；`Grid` 依欄數和儲存格屬性佈局。
- `Grid` 依子元件順序自動排列，填滿指定欄數後換到下一行；可指定 `columns`、`cellHeight` 和可選的 `gap`；儲存格寬度可用 `cellWidth` 固定，也可透過 `width` 平均分配。直接子元件預設佔一個儲存格；用 `GridItem` 可以把多個控制項作為一組並設定跨欄/跨行，組內子元件尺寸仍由各自屬性決定。

## 元件參數

### `<Canvas>`

建立 Canvas 場景。尺寸為邏輯像素，實際點陣圖會乘以像素比。

| 屬性                                                | 型別                                                                          | 必需 |                                                           預設值 | 說明                                                                                                       |
| --------------------------------------------------- | ----------------------------------------------------------------------------- | ---: | ---------------------------------------------------------------: | ---------------------------------------------------------------------------------------------------------- |
| `width`                                             | `number`                                                                      |   是 |                                                                — | Canvas 邏輯寬度。                                                                                          |
| `height`                                            | `number`                                                                      |   是 |                                                                — | Canvas 邏輯高度。                                                                                          |
| 像素比                                              | 自動                                                                          |    — | 自動讀取 `window.devicePixelRatio`，且至少為 `1`；无需傳入屬性。 | Canvas 繪解像度比例。                                                                                      |
| `className`（React/Angular）/ `class`（Vue/Svelte） | `string`                                                                      |   否 |                                                                — | 外層容器的 CSS class。                                                                                     |
| `style`                                             | 對應框架的樣式物件或字串                                                      |   否 |                                                                — | 外層容器樣式；容器的 `position`、`width`、`height` 由元件設定。                                            |
| `ariaLabel`                                         | `string`                                                                      |   否 |                                                       `"Canvas"` | Canvas 的無障礙標籤。                                                                                      |
| `onFrame`                                           | `(time: number) => void`                                                      |   否 |                                                                — | 每幀回呼，`time` 是瀏覽器動畫幀時間戳。                                                                    |
| `onEvent`                                           | `(event: CanvasUIEvent) => void`                                              |   否 |                                                                — | Canvas 統一事件入口，接收 `pointerdown`、`pointermove`、`pointerup`、`pointercancel`、`click` 和 `wheel`。 |
| 子元件                                              | React children / Vue 預設 slot / Svelte children / Angular content projection |   否 |                                                                — | Canvas UI 元件樹。                                                                                         |

`onEvent` 事件包含 Canvas 邏輯座標 `x`/`y`、命中的 `target`（元件 `type` 和使用者 `key`；空白處為 `null`）以及命中元件區域座標 `localX`/`localY`。`wheel` 事件另含 `deltaY`，指標事件另含 `pointerId`。統一的 `click` 只在同一目標按下並釋放、移動距離不超過 8 個邏輯像素時觸發一次；拖動或取消不會觸發。各元件現有的 `onClick`、`onChange` 等回呼仍照常執行，`onEvent` 適合處理跨元件的業務邏輯或統一埋點。

```tsx
<Canvas
    width={420}
    height={220}
    onEvent={(event) => {
        if (event.type === 'click' && event.target?.type === 'button') {
            console.log('button clicked:', event.target.key);
        }
    }}
>
    {/* canvas components */}
</Canvas>
```

`CanvasHandle` 還提供 `requestRender()`，用於在來源 Canvas 更新後請求主 Canvas 重繪。

### `<CanvasView>`

將第三方或其他模組建立的同頁面 `HTMLCanvasElement` 畫面繪製到當前 Canvas 中。只嵌入像素畫面，不會把來源 Canvas 的 DOM 或事件處理器帶入當前 Canvas。

| 屬性               | 型別                                      | 必需 |      預設值 | 說明                                                                                                                          |
| ------------------ | ----------------------------------------- | ---: | ----------: | ----------------------------------------------------------------------------------------------------------------------------- |
| `source`           | `HTMLCanvasElement`                       |   是 |           — | 要顯示的來源 Canvas 實例。                                                                                                    |
| `width` / `height` | `number`                                  |   是 |           — | 在當前 Canvas 中佔用的邏輯尺寸。                                                                                              |
| `fit`              | `'contain' \| 'cover' \| 'fill'`          |   否 | `'contain'` | 保持比例完整顯示、保持比例裁剪填滿，或拉伸填滿。                                                                              |
| `onPointerEvent`   | `(event: CanvasViewPointerEvent) => void` |   否 |           — | 提供映射後的 `pointerdown`、`pointermove`、`pointerup`、`pointercancel` 和 `click` 事件；不會自動向來源 Canvas 派送合成事件。 |

```tsx
import { Canvas, CanvasView } from '@web-canvas-ui/react';

<Canvas ref={canvasRef} width={640} height={360}>
    <CanvasView
        x={20}
        y={20}
        source={thirdPartyCanvas}
        width={320}
        height={180}
        fit="contain"
        onPointerEvent={(event) => {
            thirdPartyApi.handlePointer({
                type: event.type,
                x: event.sourceX,
                y: event.sourceY,
                pointerId: event.pointerId,
            });
        }}
    />
</Canvas>;

// 第三方 Canvas 更新畫面後，通知主 Canvas 重新繪製：
canvasRef.current?.requestRender();
```

事件同時包含 `x`/`y`（CanvasView 區域邏輯座標）、`sourceX`/`sourceY`（來源 Canvas 點陣圖像素座標）、來源畫布尺寸、按鈕狀態、`pointerId`、`pointerType`、`pressure` 和 `isPrimary`。`contain` 留白區域不會命中；拖動期間事件繼續報告來源畫布座標，即使指標短暫移出元件範圍。開發者可使用這些資料呼叫第三方函式庫的互動 API。來源 Canvas 不會自動通知主 Canvas 內容變化；來源內容更新後呼叫主 Canvas 的 `requestRender()`，也可在動畫幀中更新來源畫布後呼叫。若來源 Canvas 含有未獲 CORS 授權的圖片，主 Canvas 畫布會被污染，匯出同樣會失敗；Canvas 的跨域限制無法透過此元件繞過。

### `<CustomDraw>`

當內建元件無法滿足繪製需求時，使用 `CustomDraw` 提供 Canvas 2D 繪製回呼。它會在每次場景重繪（包括圖片匯出）時執行；回呼座標原點為元件左上角，並可使用通用位置、旋轉、縮放屬性。

| 屬性               | 型別                                                                                   | 必需 | 說明                                                                                                      |
| ------------------ | -------------------------------------------------------------------------------------- | ---: | --------------------------------------------------------------------------------------------------------- |
| `width` / `height` | `number`                                                                               |   是 | 自訂繪製區域尺寸，非負有限數值。                                                                          |
| `draw`             | `(context: CanvasRenderingContext2D, size: { width: number; height: number }) => void` |   是 | 在區域內執行同步繪製；`size` 提供對應寬高。                                                               |
| `onClick`          | `(event: CustomDrawClickEvent) => void`                                                |   否 | 點擊回呼；座標 `x`/`y` 是元件區域座標，`canvasX`/`canvasY` 是 Canvas 邏輯座標，並提供尺寸和 `pointerId`。 |
| `hitTest`          | `(x: number, y: number, size: CustomDrawSize) => boolean`                              |   否 | 自訂圖形命中測試；不傳時使用整個寬高矩形。返回 `false` 時命中測試會繼續檢查下層元件。                     |

```tsx
import { Canvas, CustomDraw } from '@web-canvas-ui/react';

<Canvas width={320} height={180}>
    <CustomDraw
        x={20}
        y={20}
        width={160}
        height={100}
        hitTest={(x, y) => Math.abs(y - (x * 100) / 160) < 6}
        onClick={({ x, y }) => console.log('local position:', x, y)}
        draw={(ctx, { width, height }) => {
            ctx.strokeStyle = '#1668dc';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(width, height);
            ctx.stroke();
        }}
    />
</Canvas>;
```

每次呼叫都會隔離 Canvas 繪圖狀態，回呼設定的顏色、線寬、變換等不會污染其他元件。回呼只應繪製，不要在其中更新 UI 狀態或執行副作用；渲染器會將繪製錯誤記錄到主控台並跳過該節點，繼續繪製其他節點。

### `<Group>`

用於分組、定位和變換子元件。支援[通用屬性](#通用屬性)，以及：

| 屬性   | 型別                                                          | 說明                |
| ------ | ------------------------------------------------------------- | ------------------- |
| 子元件 | React children / Vue/Svelte slot / Angular content projection | 子 Canvas UI 元件。 |

```tsx
<Group x={20} y={30} scaleX={1.2}>
    <Text text="群組內文字" />
</Group>
```

### `<Form>` 和 `<FormItem>`

`Form` 管理欄位值、驗證和提交。每個 `FormItem` 的 `name` 必須唯一，並直接包含一個 `Input`、`Textarea`、`DatePicker`、`Radio`、`Checkbox`、`Dropdown`、`Slider`、`Switch` 或 `Upload`。元件位置相對於 `FormItem`；不要巢狀放置 `Form`。

```tsx
<Form
    initialValues={{ email: '', role: '個人' }}
    onSubmit={(values) => console.log(values)}
    onInvalid={(errors) => console.log(errors)}
>
    <FormItem
        x={20}
        y={20}
        name="email"
        rules={[
            { required: true, message: '請輸入電子郵件' },
            { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: '電子郵件格式不正確' },
        ]}
    >
        <Input placeholder="電子郵件" />
    </FormItem>
    <FormItem x={20} y={90} name="role">
        <Radio options={['個人', '團隊']} />
    </FormItem>
    <Button x={20} y={140} text="提交" formAction="submit" />
    <Button x={160} y={140} text="重設" formAction="reset" />
</Form>
```

`Form` 和 `FormItem` 均支援[通用屬性](#通用屬性)。

**Form 屬性**

| 屬性 | 型別 | 必需 | 說明 |
| ---- | ---- | ---- | ---- |
| `children` | 子元件 | 否 | 表單項目、按鈕及佈局元件。 |
| `initialValues` | `FormValues` | 否 | 依欄位名稱設定初值，優先於控制項初值。 |
| `controller` | `FormController` | 否 | 由 `createFormController()` 建立，用於讀取或設定欄位。 |
| `onSubmit` | `(values: FormValues) => void` | 否 | 提交且所有欄位驗證通過時呼叫。 |
| `onInvalid` | `(errors: FormErrors, values: FormValues) => void` | 否 | 提交驗證失敗時呼叫。 |
| `onValuesChange` | `(values: FormValues) => void` | 否 | 欄位值變更時呼叫，傳入所有目前欄位值。 |
| `onReset` | `() => void` | 否 | 重設表單後呼叫。 |

**FormItem 屬性**

| 屬性 | 型別 | 必需 | 預設值 | 說明 |
| ---- | ---- | ---- | ------ | ---- |
| `children` | 子元件 | 是 | — | 必須且只能直接包含一個支援的表單控制項。 |
| `name` | `string` | 是 | — | 非空欄位名稱，同一表單內必須唯一。 |
| `rules` | `FormRule[]` | 否 | `[]` | 依序執行的驗證規則。 |
| `errorY` | `number` | 否 | 控制項高度 + 4 | 錯誤文字相對 FormItem 的縱座標，橫座標為 `0`。 |
| `errorColor` | `string` | 否 | `'#d93025'` | 錯誤文字顏色。 |
| `errorFontSize` | `number` | 否 | `12` | 錯誤文字字級。 |

**FormRule 屬性**

| 屬性 | 型別 | 說明 |
| ---- | ---- | ---- |
| `required` | `boolean` | 為 `true` 時，空白字串、空陣列和 `false` 不通過驗證；數字 `0` 不視為空。 |
| `minLength` | `number` | 非空字串或陣列的最小長度。 |
| `maxLength` | `number` | 非空字串或陣列的最大長度。 |
| `pattern` | `RegExp` | 非空字串必須符合的正規表示式。 |
| `validator` | `(value: FormValue, values: Readonly<FormValues>) => string \| undefined \| Promise<string \| undefined>` | 支援同步或非同步驗證；回傳錯誤字串表示失敗，`undefined` 或空字串表示通過。 |
| `message` | `string` | 覆蓋規則失敗時的預設或自訂驗證訊息。 |

- `initialValues` 設定欄位初值；未指定時使用控制項的 `value` / `defaultValue`（Switch 為 `checked` / `defaultChecked`）或預設值。`Form` 接管欄位值，原有 `onChange` 仍會觸發。
- `rules` 依序執行；自訂驗證可回傳 Promise，拒絕時顯示 `Validation failed: ...`。必填時空白字串、空陣列和 `false` 視為空；長度規則適用字串和陣列，正規表示式適用字串。
- 欄位變更時觸發 `onValuesChange(values)`；重設按鈕恢復目前的 `initialValues` / 控制項初值、清除錯誤並呼叫 `onReset()`。移除的欄位不出現在提交值中。若回呼中有錯誤，請使用按鈕的 `formAction` 而非自行提交。
- Angular 使用 `<canvas-form>`、`<canvas-form-item>`，事件為 `(formSubmit)`、`(formInvalid)`、`(valuesChange)` 和 `(formReset)`。

透過各框架入口匯出的 `createFormController()` 建立控制器並傳給 `Form` 的 `controller`。表單掛載後可呼叫 `controller.getValues()`、`controller.getFieldValue('email')` 和 `controller.setFieldValue('email', 'a@example.com')`。設定會觸發 `onValuesChange` 和提交後的重新驗證，但不觸發控制項的 `onChange`；讀取的陣列為副本。未知欄位、型別不符、未掛載或同一控制器綁定多個表單都會報錯。Angular 使用 `[controller]`。

### `<Grid>`

依順序將子元件放入固定尺寸儲存格，填滿指定欄數後換到下一行。`Grid` 不繪製背景；它是佈局容器，可像 `Group` 一樣使用變換屬性。

| 屬性         | 型別                          | 必需 |  預設值 | 說明                                                                                                               |
| ------------ | ----------------------------- | ---: | ------: | ------------------------------------------------------------------------------------------------------------------ |
| `columns`    | `number`                      |   是 |       — | 每行欄數，必須是正整數。                                                                                           |
| `width`      | `number`                      |   否 |       — | Grid 總寬度。未傳 `cellWidth` 時必需，扣除欄間 gap 後平均分配給各欄；傳入 `cellWidth` 時也可省略，寬度按欄數計算。 |
| `height`     | `number`                      |   否 |       — | 固定可見高度。超出部分裁剪，並顯示捲軸；可在 Grid 內以滾輪捲動。                                                   |
| `cellWidth`  | `number`                      |   否 |       — | 固定儲存格邏輯寬度；傳入時優先於 `width` 自動分配。必須為正數。                                                    |
| `cellHeight` | `number`                      |   是 |       — | 儲存格邏輯高度，必須為正數。                                                                                       |
| `gap`        | `number`                      |   否 |     `0` | 行和列之間相同的間距，不能為負數。                                                                                 |
| `virtual`    | `boolean`                     |   否 | `false` | 啟用虛擬化，必須設定 `height`。                                                                                    |
| `onScroll`   | `(scrollTop: number) => void` |   否 |       — | 捲動位置變化回呼，單位為邏輯像素。                                                                                 |

直接子元件保留自己的 `x`、`y`，並疊加所在儲存格偏移。未傳 `cellWidth` 時按 `(width - gap * (columns - 1)) / columns` 計算等寬列；子元件自己的尺寸不會自動拉伸。

`<GridItem>` 會把跨格後的區域下發給它分組的控制項。明確宣告這兩個屬性時始終以宣告值為準，因此節點可以刻意比儲存格更窄。

需要依總寬度平均分欄時省略 `cellWidth`：

```tsx
<Grid columns={3} width={316} cellHeight={50} gap={8}>
    <Rect width={80} height={40} color="#f5f8fc" />
    <Rect width={80} height={40} color="#e5efff" />
    <Rect width={80} height={40} color="#d5e5ff" />
</Grid>
```

Angular 使用 `<canvas-grid [columns]="3" [width]="316" [cellHeight]="50" [gap]="8">`，並在對應元件中匯入 `Grid`。

給 Grid 設定 `height` 後，內容超出視窗時可以滾輪捲動，子項會被裁剪在固定高度內：

```tsx
<Grid columns={1} width={280} height={180} cellHeight={44} gap={4}>
    {items.map((item) => (
        <GridItem key={item.id}>
            <Text text={item.label} />
        </GridItem>
    ))}
</Grid>
```

大量資料可設定 `<Grid ... height={180} virtual>`（Angular 使用 `[virtual]="true"`）。引擎只掛載可見區域及上下各一行附近的項目，捲動時更新視窗；跨行和跨欄仍參與佈局。子項離開視窗後會卸載，非受控輸入等內部狀態會遺失，需由應用程式使用穩定 key 和受控狀態保存。虛擬化依儲存格區域判斷可見性，不保證顯示超出儲存格的內容、旋轉或縮放後的溢出。佈局及框架自身仍需處理全部傳入子項，因此首次載入或重建大量子項仍有成本。

條件允許時，靜態虛擬 Grid 在其他元件重繪時會重用快取；捲動、內容或主題變化時重新繪製。包含影片、圖片、`CustomDraw` 或 `CanvasView` 的 Grid 不使用該繪製快取，以保持動態內容更新。React 中還可用 `useMemo` 快取整個 Grid 元素，避免其他狀態變化時重新建立和編譯大量子項；相依項應包含資料及所有影響清單內容的值：

```tsx
import { useMemo } from 'react';

const grid = useMemo(
    () => (
        <Grid columns={1} width={280} height={180} cellHeight={44} virtual>
            {items.map((item) => (
                <GridItem key={item.id}>
                    <Text text={item.label} />
                </GridItem>
            ))}
        </Grid>
    ),
    [items],
);
```

### `<GridItem>`

`GridItem` 是 Grid 內的分組/佈局節點，不會獨立繪製。它可以包含多個控制項，並讓這些控制項作為一個柵格項一起定位；組內子元件仍使用自己的尺寸和區域座標。直接放在 `Grid` 下的普通控制項仍然有效，預設佔一個儲存格。

| 屬性                                         | 型別     | 預設值 | 說明                                           |
| -------------------------------------------- | -------- | -----: | ---------------------------------------------- |
| `columnSpan`                                 | `number` |    `1` | 佔用欄數，正整數且不能超過 Grid 的 `columns`。 |
| `rowSpan`                                    | `number` |    `1` | 佔用行數，正整數。                             |
| `backgroundColor`                            | `string` |      — | 繪製柵格項背景，覆蓋其跨列/跨行儲存格區域。    |
| `x` / `y`                                    | `number` |    `0` | 相對柵格儲存格起點的偏移。                     |
| `rotation` / `scaleX` / `scaleY` / `visible` | —        |      — | 與 `Group` 相同的變換和可見性屬性。            |

Grid 會依行優先放置項目，並跳過已被跨行/跨列項目佔用的儲存格：

```tsx
<Grid columns={3} width={316} cellHeight={50} gap={8}>
    <GridItem columnSpan={2}>
        <Rect width={180} height={40} color="#f5f8fc" />
        <Text x={8} y={8} text="跨兩列的內容群組" />
    </GridItem>
    <Rect width={80} height={40} color="#e5efff" />
</Grid>
```

Angular 使用 `<canvas-grid-item [columnSpan]="2">...</canvas-grid-item>`，並在對應元件中匯入 `GridItem`。

### `<Image>`

從 `src` 載入圖片並繪製到 Canvas 指定尺寸。`objectFit` 支援 `contain`（預設）、`cover`、`fill`、`none` 和 `scale-down`；載入失敗時呼叫 `onError(error)`。Angular 使用 `(imageError)` 事件綁定錯誤回呼。

| 屬性               | 型別                                                       | 必需 | 預設值      | 說明                 |
| ------------------ | ---------------------------------------------------------- | ---: | ----------- | -------------------- |
| `src`              | `string`                                                   |   是 | —           | 圖片 URL。           |
| `width` / `height` | `number`                                                   |   是 | —           | Canvas 邏輯尺寸。    |
| `objectFit`        | `"contain" \| "cover" \| "fill" \| "none" \| "scale-down"` |   否 | `"contain"` | 圖片縮放和裁剪方式。 |
| `onError`          | `(error: Error) => void`                                   |   否 | —           | 圖片載入失敗回呼。   |
| `onClick`          | `() => void`                                               |   否 | —           | 點擊回呼。           |

```tsx
<Image x={16} y={16} src="/avatar.png" width={96} height={96} objectFit="cover" />
```

遠端圖片可正常繪製，但瀏覽器的 CORS 規則仍適用於 Canvas 匯出：若圖片伺服器未授權跨域，包含該圖片的 Canvas 可能無法匯出為 PNG。

### `<Video>`

從 `src` 載入影片，並透過引擎統一的渲染迴圈把影片幀繪製到 Canvas——不會額外建立動畫迴圈。

| 屬性                 | 型別                                                       | 必需 | 預設值                     | 說明                                                                   |
| -------------------- | ---------------------------------------------------------- | ---: | -------------------------- | ---------------------------------------------------------------------- |
| `src`                | `string`                                                   |   是 | —                          | 影片 URL。                                                             |
| `width` / `height`   | `number`                                                   |   否 | 影片原始尺寸               | Canvas 邏輯尺寸；預設取影片固有尺寸。                                  |
| `objectFit`          | `"contain" \| "cover" \| "fill" \| "none" \| "scale-down"` |   否 | `"contain"`                | 影片縮放和裁剪方式，與 `<Image>` 一致。                                |
| `autoplay`           | `boolean`                                                  |   否 | `false`                    | 自動開始播放；瀏覽器要求搭配 `muted` 才能自動播放成功。                |
| `loop`               | `boolean`                                                  |   否 | `false`                    | 播放結束後從頭迴圈。                                                   |
| `muted`              | `boolean`                                                  |   否 | `false`                    | 靜音。                                                                 |
| `paused`             | `boolean`                                                  |   否 | —                          | 宣告式播放/暫停：`false` 播放，`true` 暫停；不傳時由 `autoplay` 控制。 |
| `currentTime`        | `number`                                                   |   否 | —                          | 跳轉目標秒數；設定一次即可跳轉，不要每幀回寫。                         |
| `controls`           | `boolean`                                                  |   否 | `false`                    | 顯示內建控件列，並接受其播放按鈕和進度條的指標互動。                   |
| `controlsOnHover`    | `boolean`                                                  |   否 | `false`                    | 滑鼠移入時顯示控件；觸控時點擊影片可顯示或隱藏控件。                   |
| `controlsBarColor`   | `string`                                                   |   否 | `"rgba(0,0,0,0.55)"`       | 控件列背景色。                                                         |
| `controlsColor`      | `string`                                                   |   否 | `"#fff"`                   | 播放/暫停圖示、已播放軌道、拖動塊和時間文字顏色。                      |
| `controlsTrackColor` | `string`                                                   |   否 | `"rgba(255,255,255,0.35)"` | 進度條未播放部分顏色。                                                 |
| `onError`            | `(error: Error) => void`                                   |   否 | —                          | 影片載入失敗回呼。                                                     |
| `onTimeUpdate`       | `(currentTime: number, duration: number) => void`          |   否 | —                          | 播放進度回呼，由影片原生 `timeupdate` 事件驅動。                       |
| `onPausedChange`     | `(paused: boolean) => void`                                |   否 | —                          | 使用者透過控件列切換播放/暫停時的回呼。                                |
| `onSeek`             | `(currentTime: number) => void`                            |   否 | —                          | 使用者透過控件列進度條跳轉（點擊或拖動）時的回呼。                     |

```tsx
<Video
    x={16}
    y={16}
    src="/clip.mp4"
    width={320}
    height={180}
    objectFit="cover"
    muted
    autoplay
    loop
    controls
    controlsOnHover
    onSeek={(currentTime) => console.log(currentTime)}
/>
```

受控使用 `paused` 時，應透過 `onPausedChange` 同步狀態，避免下次更新覆蓋控制項操作。

全螢幕按鈕使用瀏覽器原生播放器全螢幕顯示目前影片；全螢幕失敗透過 `onError` 報告，未設定回呼時輸出至主控台。

瀏覽器自動播放策略仍然適用：未設定 `muted` 時，需使用者手勢後才能開始播放。影片先以 CORS 模式載入；失敗時會嘗試一般模式，瀏覽器仍可能在主控台報告第一次跨域錯誤。一般模式的跨域影片可以播放，但繪製後會污染 Canvas，使像素讀取及 PNG 匯出失敗。如需匯出，請使用同源影片，或讓影片伺服器回傳允許目前網站的 `Access-Control-Allow-Origin` 回應標頭。Angular 使用 `<canvas-video>`，事件綁定包括 `(videoError)`、`(timeUpdate)`、`(pausedChange)` 和 `(seek)`。

### `<Progress>`

繪製非互動進度條。`value` 會限制在 `min` 至 `max` 範圍內。

| 屬性                                 | 型別      |       預設值 | 說明                                 |
| ------------------------------------ | --------- | -----------: | ------------------------------------ |
| `value`                              | `number`  |         必需 | 目前進度值。                         |
| `min` / `max`                        | `number`  |  `0` / `100` | 進度範圍。                           |
| `width` / `height`                   | `number`  | `200` / `12` | 軌道尺寸。                           |
| `color` / `trackColor` / `textColor` | `string`  |       主題色 | 進度、軌道和文字顏色；明確屬性優先。 |
| `borderRadius`                       | `number`  |   高度的一半 | 圓角半徑。                           |
| `showText`                           | `boolean` |      `false` | 是否在軌道右側繪製百分比。           |

### `<Carousel>` 和 `<CarouselItem>`

`Carousel` 依子項順序展示一個 `CarouselItem`，可自動輪播、迴圈切換，並使用左右箭頭或底部指示點切換。子項內容支援任意 Canvas UI 元件；未明確傳入 `activeIndex` 時為非受控模式，預設從第 0 項開始。

| 元件           | 屬性                      | 型別                      | 預設值                            | 說明                                              |
| -------------- | ------------------------- | ------------------------- | --------------------------------- | ------------------------------------------------- |
| `Carousel`     | `width` / `height`        | `number`                  | 必需                              | 輪播視窗尺寸，內容超出邊界會裁剪。                |
| `Carousel`     | `activeIndex`             | `number`                  | —                                 | 受控目前項索引；搭配 `onChange` 更新。            |
| `Carousel`     | `defaultActiveIndex`      | `number`                  | `0`                               | 非受控初始項索引。                                |
| `Carousel`     | `autoplay`                | `boolean`                 | `true`                            | 是否自動輪播；少於兩項時不自動切換。              |
| `Carousel`     | `interval`                | `number`                  | `3000`                            | 自動切換間隔，單位毫秒，最小按 `250` 毫秒處理。   |
| `Carousel`     | `transitionDuration`      | `number`                  | `450`                             | 橫向滑動過渡時長，單位毫秒；設為 `0` 可立即切換。 |
| `Carousel`     | `loop`                    | `boolean`                 | `true`                            | 到達末項後是否迴圈回首項。                        |
| `Carousel`     | `showArrows` / `showDots` | `boolean`                 | `true`                            | 是否顯示左右切換箭頭和底部指示點。                |
| `Carousel`     | `backgroundColor`         | `string`                  | `"transparent"`                   | 輪播背景色。                                      |
| `Carousel`     | `arrowColor`              | `string`                  | 主題 / `"#fff"`                   | 箭頭顏色。                                        |
| `Carousel`     | `dotColor`                | `string`                  | 主題 / `"rgba(255,255,255,0.65)"` | 未選取指示點顏色。                                |
| `Carousel`     | `activeDotColor`          | `string`                  | 主題 / `"#1677ff"`                | 選取指示點顏色。                                  |
| `Carousel`     | `onChange`                | `(index: number) => void` | —                                 | 目前項變化回呼。                                  |
| `CarouselItem` | 子元件                    | Canvas UI 元件            | —                                 | 目前頁要顯示的內容。                              |

```tsx
<Carousel width={320} height={180} interval={4000} onChange={setActiveIndex}>
    <CarouselItem>
        <Image width={320} height={180} src="/banner-one.jpg" objectFit="cover" />
    </CarouselItem>
    <CarouselItem>
        <Image width={320} height={180} src="/banner-two.jpg" objectFit="cover" />
    </CarouselItem>
</Carousel>
```

Angular 使用 `<canvas-carousel>` 和 `<canvas-carousel-item>`，受控索引變化使用 `(activeIndexChange)`。

### `<Tabs>` 和 `<TabItem>`

`Tabs` 用 `TabItem` 宣告標籤和對應 Canvas 子樹。預設選取第一個 TabItem。

| 元件      | 屬性                                                               | 型別                                  | 說明                                                     |
| --------- | ------------------------------------------------------------------ | ------------------------------------- | -------------------------------------------------------- |
| `Tabs`    | `width` / `height`                                                 | `number`                              | 標籤容器尺寸，必需。內容在標籤列下方繪製並裁剪到內容區。 |
| `Tabs`    | `activeKey` / `defaultActiveKey`                                   | `string`                              | 受控選取項 / 非受控初始項。                              |
| `Tabs`    | `headerHeight`                                                     | `number`                              | 標籤列高度，預設 `40`。                                  |
| `Tabs`    | `backgroundColor` / `textColor` / `activeColor` / `indicatorColor` | `string`                              | 標籤列、文字、選取態和指示線顏色。                       |
| `Tabs`    | `onChange`                                                         | `(key: string) => void`               | 標籤切換回呼。                                           |
| `TabItem` | `id` / `title`                                                     | `string`                              | 標籤唯一識別碼和標題，必需。                             |
| `TabItem` | `disabled`                                                         | `boolean`                             | 停用標籤點擊。                                           |
| `TabItem` | `size`                                                             | `{ width?: number; height?: number }` | 公開屬性；目前不參與標籤或內容佈局。                     |
| `TabItem` | 子元件                                                             | Canvas UI 元件                        | 該標籤的 Canvas 內容。                                   |

```tsx
<Tabs width={320} height={180} defaultActiveKey="profile">
    <TabItem id="profile" title="Profile">
        <Text x={12} y={12} text="Profile content" />
    </TabItem>
    <TabItem id="settings" title="Settings">
        <Text x={12} y={12} text="Settings content" />
    </TabItem>
</Tabs>
```

Angular 對應 `<canvas-tabs>` 和 `<canvas-tab-item>`，選取項變更使用 `(activeKeyChange)`。

### `<Collapse>` 和 `<CollapseItem>`

每個 `CollapseItem` 的標題列可點擊展開或摺疊，子元件作為面板內容。

| 元件           | 屬性                                            | 型別                       | 說明                                                                         |
| -------------- | ----------------------------------------------- | -------------------------- | ---------------------------------------------------------------------------- |
| `Collapse`     | `width`                                         | `number`                   | 面板寬度，必需。                                                             |
| `Collapse`     | `activeKeys` / `defaultActiveKeys`              | `string[]`                 | 受控展開項 / 非受控初始展開項。                                              |
| `Collapse`     | `accordion`                                     | `boolean`                  | 預設 `false`；為 `true` 時單項展開。                                         |
| `Collapse`     | `headerHeight`                                  | `number`                   | 標題列高度，預設 `40`。                                                      |
| `Collapse`     | `backgroundColor` / `textColor` / `borderColor` | `string`                   | 所有標題列的預設背景、文字和邊框顏色。                                       |
| `Collapse`     | `onChange`                                      | `(keys: string[]) => void` | 展開項變化回呼。                                                             |
| `CollapseItem` | `id` / `title`                                  | `string`                   | 面板唯一識別碼和標題，必需。                                                 |
| `CollapseItem` | `height`                                        | `number`                   | 展開內容高度。預設依子節點所需空間計算，且不低於 `100`；顯式指定時始終生效。 |
| `CollapseItem` | `disabled`                                      | `boolean`                  | 禁止展開/摺疊。                                                              |
| `CollapseItem` | `backgroundColor` / `textColor` / `borderColor` | `string`                   | 覆蓋該項標題列的顏色。                                                       |

```tsx
<Collapse width={320} defaultActiveKeys={['details']} accordion>
    <CollapseItem id="details" title="Details" height={72}>
        <Text x={12} y={8} text="Panel content" />
    </CollapseItem>
    <CollapseItem id="more" title="More">
        <Text x={12} y={8} text="Another panel" />
    </CollapseItem>
</Collapse>
```

Angular 對應 `<canvas-collapse>` 和 `<canvas-collapse-item>`，展開項變化使用 `(activeKeysChange)`。

### `<Dialog>`

確認對話框預設置中覆蓋 Canvas，並繪製遮罩、標題、內容區及內建取消/確認按鈕。遮罩和焦點限制作用於目前 Canvas，應用程式仍需處理 Canvas 以外的頁面內容。

| 屬性                         | 型別           |              預設值 | 說明                                      |
| ---------------------------- | -------------- | ------------------: | ----------------------------------------- |
| `open`                       | `boolean`      |                必需 | 是否顯示對話框。                          |
| `width` / `height`           | `number`       |       `420` / `240` | 對話框尺寸。                              |
| `title`                      | `string`       |         `"Confirm"` | 標題。                                    |
| `confirmText` / `cancelText` | `string`       | `"OK"` / `"Cancel"` | 內建按鈕文字。                            |
| `closeOnBackdrop`            | `boolean`      |              `true` | 點擊遮罩是否觸發取消回呼。                |
| `onConfirm` / `onCancel`     | `() => void`   |                   — | 確認和取消回呼。                          |
| 子元件                       | Canvas UI 元件 |                   — | 對話框內容區，可放置任意 Canvas UI 元件。 |

```tsx
<Dialog
    open={open}
    title="Delete item?"
    onConfirm={() => {
        deleteItem();
        setOpen(false);
    }}
    onCancel={() => setOpen(false)}
>
    <Text width={340} text="This action cannot be undone." />
</Dialog>
```

Angular 使用 `<canvas-dialog>`，對應 `open` 輸入及 `(confirm)` / `(cancel)` 輸出。

### `<Rect>`

繪製矩形。支援[通用屬性](#通用屬性)。

| 屬性          | 型別     |                 預設值 | 說明                         |
| ------------- | -------- | ---------------------: | ---------------------------- |
| `width`       | `number` |                  `100` | 寬度。                       |
| `height`      | `number` |                   `40` | 高度。                       |
| `color`       | `string` | 主題 / `"transparent"` | 填充顏色。                   |
| `radius`      | `number` |                    `0` | 圓角半徑。                   |
| `stroke`      | `string` |                      — | 描邊顏色；不傳時不繪製描邊。 |
| `strokeWidth` | `number` |                    `1` | 描邊寬度。                   |

### `<Circle>`

繪製圓形。支援[通用屬性](#通用屬性)。

| 屬性          | 型別     |             預設值 | 說明                         |
| ------------- | -------- | -----------------: | ---------------------------- |
| `radius`      | `number` |               `10` | 圓形半徑。                   |
| `color`       | `string` | 主題 / `"#e74c3c"` | 填充顏色。                   |
| `stroke`      | `string` |                  — | 描邊顏色；不傳時不繪製描邊。 |
| `strokeWidth` | `number` |                `1` | 描邊寬度。                   |

### `<Text>`

繪製單行或自動換行文字。節點會報告排版後各行的實際佔用尺寸，`<CollapseItem>` 等容器可據此自適應高度。支援[通用屬性](#通用屬性)。

| 屬性         | 型別                 |          預設值 | 說明                                                                                                                 |
| ------------ | -------------------- | --------------: | -------------------------------------------------------------------------------------------------------------------- |
| `text`       | `string`             |               — | 文字內容。                                                                                                           |
| `fontSize`   | `number`             |            `16` | 字級，單位為邏輯像素。                                                                                               |
| `width`      | `number`             |               — | 最大行寬；超出後自動換行。中文等寬字元也會依測量寬度換行。 |
| `maxLines`   | `number`             |               — | 最大顯示行數；最後一行超出部分以省略符號截斷。 |
| `fontFamily` | `string`             |  `"sans-serif"` | 字體族。                                                                                                             |
| `color`      | `string`             | 主題 / `"#333"` | 字型顏色。                                                                                                           |
| `baseline`   | `CanvasTextBaseline` |         `"top"` | Canvas 文字基線。                                                                                                    |
| `textAlign`  | `CanvasTextAlign`    |        `"left"` | 水平對齊；`center` 和 `right` 特別處理，其餘值按 `left`。設定 `width` 時相對文字區域對齊。                           |
| `onClick`    | `() => void`         |               — | 點擊回呼。                                                                                                           |

### `<Icon>`

原創通用向量圖示，不依賴圖示字型或外部圖片。支援[通用屬性](#通用屬性)。

| 屬性          | 型別                   |          預設值 | 說明                                                       |
| ------------- | ---------------------- | --------------: | ---------------------------------------------------------- |
| `name`        | `IconName`             |            必需 | 圖示名稱，見下方名稱清單。                                 |
| `size`        | `number`               |            `24` | 圖示寬高。                                                 |
| `color`       | `string`               | 主題 / `"#333"` | 圖示顏色；可透過 `--canvas-ui-icon-color` 設定主題預設色。 |
| `variant`     | `"outline" \| "solid"` |     `"outline"` | `outline` 為線框；`solid` 使用粗線並填充主要圖形。         |
| `strokeWidth` | `number`               |             `2` | 線框線寬；實底風格使用至少 `4` 的線寬。                    |
| `onClick`     | `() => void`           |               — | 點擊回呼。                                                 |

支援 `home`、`house`、`building`、`apartment`、`store`、`mapPin`、`map`、`globe`、`compass`、`navigation`、`flag`、`mountain`、`tree`、`leaf`、`flower`、`sun`、`moon`、`cloud`、`rain`、`snow`、`fire`、`water`、`wind`、`car`、`bus`、`train`、`plane`、`bicycle`、`ship`、`rocket`、`truck`、`walk`、`phone`、`message`、`mail`、`bell`、`calendar`、`clock`、`alarm`、`camera`、`image`、`video`、`music`、`microphone`、`headphones`、`play`、`pause`、`stop`、`record`、`volume`、`wifi`、`bluetooth`、`battery`、`signal`、`power`、`monitor`、`laptop`、`tablet`、`keyboard`、`mouse`、`printer`、`folder`、`file`、`document`、`download`、`upload`、`share`、`link`、`search`、`settings`、`sliders`、`menu`、`close`、`check`、`plus`、`minus`、`edit`、`trash`、`copy`、`save`、`lock`、`unlock`、`key`、`user`、`users`、`heart`、`star`、`bookmark`、`cart`、`bag`、`gift`、`creditCard`、`wallet`、`chart`、`pieChart`、`barChart`、`analytics`、`shield`、`warning`、`info`、`help`、`question`、`tag`、`puzzle`、`code`、`database` 和 `cloudDownload`。

```tsx
<Icon name="search" x={16} y={16} size={28} color="#1677ff" />
<Icon name="heart" x={56} y={16} variant="solid" color="#e74c3c" />
```

### `<Input>`

單行輸入框。控制項外觀繪製在 Canvas 上。

| 屬性               | 型別                               |             預設值 | 說明                                       |
| ------------------ | ---------------------------------- | -----------------: | ------------------------------------------ |
| `width`            | `number`                           |              `200` | 寬度；高度為 `fontSize * 1.35 + padding * 2`。 |
| `value`            | `string`                           |                  — | 受控輸入值；使用時應搭配 `onChange` 更新。 |
| `defaultValue`     | `string`                           |               `""` | 非受控初始值。                             |
| `placeholder`      | `string`                           |               `""` | 佔位文字。                                 |
| `type`             | `"text" \| "password" \| "number" \| "email" \| "tel" \| "url" \| "search"` | `"text"` | 原生輸入類型；密碼在 Canvas 上顯示為圓點。 |
| `fontSize`         | `number`                           |               `14` | 字級。                                     |
| `fontFamily`       | `string`                           |     `"sans-serif"` | 字體族。                                   |
| `color`            | `string`                           |    主題 / `"#333"` | 輸入文字顏色。                             |
| `bgColor`          | `string`                           |    主題 / `"#fff"` | 背景顏色。                                 |
| `borderColor`      | `string`                           | 主題 / `"#d9d9d9"` | 一般邊框顏色。                             |
| `focusBorderColor` | `string`                           | 主題 / `"#1677ff"` | 聚焦時邊框顏色。                           |
| `borderRadius`     | `number`                           |                `4` | 圓角半徑。                                 |
| `padding`          | `number`                           |                `8` | 四邊內距，單位為邏輯像素。 |
| `disabled`         | `boolean`                          |            `false` | 停用輸入。                                 |
| `readOnly`         | `boolean`                          |            `false` | 可聚焦和選取，但不能編輯。 |
| `clearable`        | `boolean`                          |            `false` | 可編輯且非空時顯示支援鍵盤操作的清除按鈕。 |
| `maxLength`        | `number`                           |                  — | 最大字元數；非負整數有效。                 |
| `onChange`         | `(value: string) => void`          |                  — | 輸入變化回呼。                             |
| `onFocus`          | `() => void`                       |                  — | 獲得焦點回呼。                             |
| `onBlur`           | `() => void`                       |                  — | 失去焦點回呼。                             |

清除會呼叫 `onChange('')`；停用或唯讀時不可清除。輸入類型提供瀏覽器原生行為，需要驗證時請設定 Form 規則。

### `<Textarea>`

多行文字框，繼承 `<Input>` 的值、尺寸、樣式和回呼屬性；超出固定高度時可在文字框內捲動並顯示捲軸；不支援 `type`、`readOnly` 和 `clearable`。額外屬性：

| 屬性   | 型別     | 說明                                               |
| ------ | -------- | -------------------------------------------------- |
| `rows` | `number` | 正整數，預設 `1`；高度為 `rows * fontSize * 1.35 + padding * 2`。 |

```tsx
<Textarea width={300} rows={5} value={notes} placeholder="輸入多行內容" onChange={setNotes} />
```

### `<Upload>`

繪製檔案選擇按鈕，內建向量圖示與文字會作為一個群組水平置中。點擊後開啟瀏覽器本地檔案選擇器；支援[通用變換屬性](#通用屬性)。

| 屬性               | 型別                      |                  預設值 | 說明                                                              |
| ------------------ | ------------------------- | ----------------------: | ----------------------------------------------------------------- |
| `width` / `height` | `number`                  |            `120` / `40` | 按鈕寬高。                                                        |
| `text`             | `string`                  |         `"Choose File"` | 按鈕文字。                                                        |
| `icon`             | `IconName`                |              `"upload"` | 顯示在文字前的內建圖示，可傳 [`<Icon>`](#icon) 中的任意圖示名稱。 |
| `iconSize`         | `number`                  | `round(fontSize × 1.1)` | 圖示尺寸。                                                        |
| `accept`           | `string`                  |                       — | 檔案類型篩選，例如 `"image/*,.pdf"`。                             |
| `multiple`         | `boolean`                 |                 `false` | 是否允許選擇多個檔案。                                            |
| `value` / `defaultValue` | `File[]` | `[]` | 受控檔案清單 / 非受控初始檔案清單。 |
| `maxSize` | `number` | — | 單一檔案大小上限，單位為位元組。 |
| `disabled`         | `boolean`                 |                 `false` | 停用檔案選擇。                                                    |
| `backgroundColor`  | `string`                  |      主題 / `"#1677ff"` | 按鈕背景色。                                                      |
| `textColor`        | `string`                  |         主題 / `"#fff"` | 文字與圖示顏色。                                                  |
| `borderColor`      | `string`                  |                       — | 邊框顏色；未指定時不繪製邊框。                                    |
| `borderRadius`     | `number`                  |                     `6` | 圓角半徑。                                                        |
| `fontSize`         | `number`                  |                    `15` | 文字字級。                                                        |
| `onChange` | `(files: File[]) => void` | — | 選擇或刪除檔案時回傳完整清單；取消時不觸發。 |
| `onReject` | `(files: UploadRejection[]) => void` | — | 被拒檔案及原因（`type` 或 `size`）。 |

```tsx
<Upload accept="image/*" multiple onChange={(files) => console.log(files)} />
<Upload icon="cloud" text="Upload Photos" />
```

檔案名稱和刪除按鈕顯示在上傳按鈕下方。單選取代原檔案，多選附加檔案；`accept` 和 `maxSize` 同時用於用戶端驗證，應用程式仍需在伺服器端驗證。Angular 使用 `<canvas-upload>`、`(change)` 和 `(reject)`。

### `<Dropdown>`

Canvas 繪製的下拉選單。支援[通用屬性](#通用屬性)。

| 屬性               | 型別                              |             預設值 | 說明                                       |
| ------------------ | --------------------------------- | -----------------: | ------------------------------------------ |
| `width` / `height` | `number`                          |       `200` / `36` | 控制項寬高。                               |
| `options`          | `Array<string \| DropdownOption>` |               必需 | 選項清單。字串選項的 label 和 value 相同。 |
| `value`            | `string`                          |                  — | 受控選取值。                               |
| `defaultValue`     | `string`                          |                  — | 非受控初始值。                             |
| `placeholder`      | `string`                          |      `"Select..."` | 未選擇時顯示的文字。                       |
| `searchable` | `boolean` | `false` | 展開後顯示搜尋輸入框，按標籤不區分大小寫地包含比對。 |
| `clearable` | `boolean` | `false` | 顯示清除按鈕；清除時呼叫 `onChange('')`。 |
| `maxVisibleOptions` | `number` | — | 最多顯示的選項列數，須為正整數；省略時不限制。 |
| `disabled`         | `boolean`                         |            `false` | 停用互動。                                 |
| `fontSize`         | `number`                          |               `14` | 字級。                                     |
| `color`            | `string`                          |    主題 / `"#333"` | 文字顏色；箭頭後備色為 `"#555"`。          |
| `bgColor`          | `string`                          |    主題 / `"#fff"` | 控制項背景色。                             |
| `borderColor`      | `string`                          | 主題 / `"#d9d9d9"` | 一般邊框顏色。                             |
| `focusBorderColor` | `string`                          | 主題 / `"#1677ff"` | 展開時邊框顏色。                           |
| `borderRadius`     | `number`                          |                `4` | 圓角半徑。                                 |
| `onChange`         | `(value: string) => void`         |                  — | 選擇變化回呼。                             |

`DropdownOption` 型別：

| 屬性       | 型別      | 說明             |
| ---------- | --------- | ---------------- |
| `label`    | `string`  | 顯示文字。       |
| `value`    | `string`  | 選項值。         |
| `disabled` | `boolean` | 是否停用該選項。 |

```tsx
<Dropdown
    value={role}
    options={['Admin', { label: '唯讀使用者', value: 'reader', disabled: false }]}
    onChange={setRole}
/>
```

搜尋結果可透過滑鼠、觸控或搜尋框中的方向鍵和 Enter 選擇，Escape 關閉搜尋框；原生選擇框仍支援鍵盤選擇。限定列數後可用滾輪或觸控拖動捲動清單。清除值為 `''`，因此使用清除功能時不要將空字串作為有效選項值。受控用法須在 `onChange` 中同步值；搜尋和清除按鈕的無障礙名稱使用英文前綴。

```tsx
<Dropdown options={['Apple', 'Banana', 'Cherry']} searchable clearable maxVisibleOptions={4} />
```

### `<DatePicker>`

Canvas 繪製日期輸入框，點擊後使用瀏覽器原生日期選擇器。

| 屬性                 | 型別                      |             預設值 | 說明                                  |
| -------------------- | ------------------------- | -----------------: | ------------------------------------- |
| `width` / `height`   | `number`                  |       `200` / `36` | 控制項寬高。                          |
| `value`              | `string`                  |                  — | 受控日期值，格式為 `YYYY-MM-DD`。     |
| `defaultValue`       | `string`                  |               `""` | 非受控初始日期值。                    |
| `placeholder`        | `string`                  |    `"Select date"` | 未選擇時顯示的文字。                  |
| `minDate` / `maxDate` | `string` | — | 日期上下限（包含邊界），格式為 `YYYY-MM-DD`。 |
| `disabled`           | `boolean`                 |            `false` | 停用日期選擇。                        |
| `fontSize`           | `number`                  |               `14` | 字級。                                |
| `color`              | `string`                  |    主題 / `"#333"` | 日期文字顏色；圖示後備色為 `"#666"`。 |
| `bgColor`            | `string`                  |    主題 / `"#fff"` | 背景顏色。                            |
| `borderColor`        | `string`                  | 主題 / `"#d9d9d9"` | 邊框顏色。                            |
| `focusBorderColor`   | `string`                  | 主題 / `"#1677ff"` | 聚焦時的邊框顏色。                    |
| `borderRadius`       | `number`                  |                `4` | 圓角半徑。                            |
| `onFocus` / `onBlur` | `() => void`              |                  — | 獲得 / 失去焦點的回呼。               |
| `onChange`           | `(value: string) => void` |                  — | 日期變化回呼。                        |

上下限須為有效日期，且 `minDate` 不能晚於 `maxDate`。超出範圍的編輯不會觸發 `onChange`；失焦時瀏覽器提示錯誤並恢復上一次接受的值。變更範圍不會自動修改既有值或外部傳入的值。

### `<Radio>` 和 `<Checkbox>`

兩者都接受 `options` 選項陣列；Radio 單選，Checkbox 多選。字串選項的 label 和 value 相同，也可以傳 `{ label, value, disabled }` 物件。

| 屬性               | 型別                                                                    |             預設值 | 說明                              |
| ------------------ | ----------------------------------------------------------------------- | -----------------: | --------------------------------- |
| `options`          | `Array<string \| ChoiceOption>`                                         |               必需 | 選項清單。                        |
| `value`            | Radio: `string`; Checkbox: `string[]`                                   |                  — | 受控選取值。                      |
| `defaultValue`     | Radio: `string`; Checkbox: `string[]`                                   |                  — | 非受控初始選取值。                |
| `direction`        | `"horizontal" \| "vertical"`                                            |     `"horizontal"` | 選項排列方向。                    |
| `width` / `height` | `number`                                                                |           自動計算 | 控制項尺寸。                      |
| `size`             | `{ width?: number; height?: number }`                                   |                  — | 各維度優先於 `width` / `height`。 |
| `disabled`         | `boolean`                                                               |            `false` | 停用整組選項。                    |
| `gap`              | `number`                                                                |               `12` | 選項間距。                        |
| `optionHeight`     | `number`                                                                |               `28` | 選項高度。                        |
| `fontSize`         | `number`                                                                |               `14` | 字級。                            |
| `color`            | `string`                                                                |    主題 / `"#333"` | 文字顏色。                        |
| `activeColor`      | `string`                                                                | 主題 / `"#1677ff"` | 選取顏色。                        |
| `disabledColor`    | `string`                                                                | 主題 / `"#bfbfbf"` | 停用文字和邊框顏色。              |
| `borderColor`      | `string`                                                                | 主題 / `"#d9d9d9"` | 一般邊框顏色。                    |
| `onChange`         | Radio: `(value: string) => void`; Checkbox: `(value: string[]) => void` |                  — | 選取項變化回呼。                  |

```tsx
<Radio options={['Small', 'Medium', 'Large']} value={size} onChange={setSize} />
<Checkbox options={['Email', 'SMS']} value={channels} onChange={setChannels} />
```

Angular 分別使用 `<canvas-date-picker>`, `<canvas-radio>` 和 `<canvas-checkbox>`；日期選擇透過 `(valueChange)` 或 `(change)` 監聽，Radio/Checkbox 使用 `(change)`。

### `<Slider>`

拖動滑桿。支援[通用屬性](#通用屬性)。

| 屬性               | 型別                      |             預設值 | 說明                 |
| ------------------ | ------------------------- | -----------------: | -------------------- |
| `width` / `height` | `number`                  |       `160` / `32` | 滑桿寬高。           |
| `min` / `max`      | `number`                  |        `0` / `100` | 最小值和最大值。     |
| `step`             | `number`                  |                `1` | 每次變化的步長。     |
| `value`            | `number`                  |                  — | 受控值。             |
| `defaultValue`     | `number`                  |              `min` | 非受控初始值。       |
| `disabled`         | `boolean`                 |            `false` | 停用拖動。           |
| `trackColor`       | `string`                  | 主題 / `"#f0f0f0"` | 軌道顏色。           |
| `activeColor`      | `string`                  | 主題 / `"#1677ff"` | 已選軌道及描邊顏色。 |
| `thumbColor`       | `string`                  |    主題 / `"#fff"` | 滑桿圓點顏色。       |
| `onChange`         | `(value: number) => void` |                  — | 值變化回呼。         |

### `<Switch>`

開關控制項。支援[通用屬性](#通用屬性)。

| 屬性               | 型別                         |             預設值 | 說明               |
| ------------------ | ---------------------------- | -----------------: | ------------------ |
| `width` / `height` | `number`                     |        `44` / `24` | 開關寬高。         |
| `checked`          | `boolean`                    |                  — | 受控開關狀態。     |
| `defaultChecked`   | `boolean`                    |            `false` | 非受控初始狀態。   |
| `disabled`         | `boolean`                    |            `false` | 禁止切換。         |
| `onColor`          | `string`                     | 主題 / `"#1677ff"` | 開啟時的軌道顏色。 |
| `offColor`         | `string`                     | 主題 / `"#d9d9d9"` | 關閉時的軌道顏色。 |
| `thumbColor`       | `string`                     |    主題 / `"#fff"` | 滑塊顏色。         |
| `onChange`         | `(checked: boolean) => void` |                  — | 狀態變化回呼。     |

### `<Button>`

Canvas 繪製按鈕。支援[通用屬性](#通用屬性)。

| 屬性               | 型別               |             預設值 | 說明                                                     |
| ------------------ | ------------------ | -----------------: | -------------------------------------------------------- |
| `width` / `height` | `number`           |       `120` / `40` | 按鈕寬高。                                               |
| 子內容             | `string \| number` |                  — | 按鈕文字，可用 `text` 替代。                             |
| `text`             | `string`           |                  — | 按鈕文字；同時提供時優先於 `children`。                  |
| `fontSize`         | `number`           |               `15` | 字級。                                                   |
| `fontColor`        | `string`           |    主題 / `"#fff"` | 文字顏色。                                               |
| `backgroundColor`  | `string`           | 主題 / `"#1677ff"` | 背景顏色；按下時使用按下態主題色，後備值為 `"#0958d9"`。 |
| `borderColor`      | `string`           |                  — | 描邊顏色；未指定時不繪製描邊。                           |
| `borderRadius`     | `number`           |                `6` | 圓角半徑。                                               |
| `disabled`         | `boolean`          |            `false` | 停用按鈕。                                               |
| `onClick`          | `() => void`       |                  — | 按鈕點擊回呼。                                           |

## 圖片匯出

透過 `CanvasHandle` 提供的 `ref` 匯出圖像：

```tsx
const canvasRef = useRef<CanvasHandle>(null);

// PNG Data URL，適合直接設定到 img.src
const dataUrl = canvasRef.current?.toDataURL({
    type: 'image/png',
    width: 840,
    height: 600,
    pixelRatio: 2,
});

// JPEG Blob，可建立下載連結或上傳
const blob = await canvasRef.current?.toBlob({
    type: 'image/jpeg',
    quality: 0.9,
    pixelRatio: 2,
});

// 取得底層 HTMLCanvasElement
const canvasElement = canvasRef.current?.getCanvas();
```

`CanvasExportOptions` 參數：

| 屬性         | 型別     |               預設值 | 說明                                                                                       |
| ------------ | -------- | -------------------: | ------------------------------------------------------------------------------------------ |
| `width`      | `number` | 目前 Canvas 邏輯寬度 | 匯出圖邏輯寬度。                                                                           |
| `height`     | `number` | 目前 Canvas 邏輯高度 | 匯出圖邏輯高度。                                                                           |
| `pixelRatio` | `number` |      Canvas 的像素比 | 輸出像素密度；最終點陣圖尺寸約為 `width × pixelRatio` 乘 `height × pixelRatio`。           |
| `type`       | `string` |        `"image/png"` | 圖片 MIME 類型，如 `image/png`、`image/jpeg`、`image/webp`。瀏覽器不支援的格式會退回 PNG。 |
| `quality`    | `number` |         瀏覽器預設值 | 有損格式的品質，範圍 `0` 到 `1`；PNG 通常不使用此參數。                                    |

相容簡寫呼叫：

```tsx
canvasRef.current?.toDataURL('image/png');
const jpegBlob = await canvasRef.current?.toBlob('image/jpeg', 0.9);
```

匯出尺寸和像素比必須為正數。若場景使用的跨網域圖片未獲圖片伺服器 CORS 授權，`toDataURL()` 會丟出帶有原因說明的錯誤，`toBlob()` 會以同樣的錯誤拒絕 Promise。請設定圖片伺服器傳回允許目前站點 `Access-Control-Allow-Origin` 響應標頭，或移除該圖片後再匯出。

## 檔案結構

以下路徑相對於 `src/canvas-ui/`。

| 檔案                      | 用途                                                                          |
| ------------------------- | ----------------------------------------------------------------------------- |
| `react/`                  | React 元件和 Canvas 容器介面卡。                                              |
| `vue/`                    | Vue 3 元件和 Canvas 容器介面卡。                                              |
| `svelte/`                 | Svelte 5+ 元件介面卡和範本元件。                                              |
| `angular/`                | Angular standalone Canvas 元件和場景指令。                                    |
| `components/`             | 共用元件實作；每個元件有獨立目錄、入口和 Props/繪製檔案，需要時另含互動邏輯。 |
| `components/types.ts`     | 匯總所有公開元件 Props 型別。                                                 |
| `theme.css`               | Canvas 元件的淺色/深色 CSS 主題變數。                                         |
| `types.ts`                | 元件 Props 匯總、場景節點和輸入橋接型別。                                     |
| `engine.ts`               | 場景同步、輸入橋接、命中測試和控制互動。                                      |
| `renderer.ts`             | 元件繪製註冊、場景遍歷及 Canvas 繪製排程。                                    |
| `scene.ts`                | 場景節點及子節點協調。                                                        |
| `input-bridge.ts`         | Input/Textarea 的透明 HTML 輸入橋接。                                         |
| `engine/transform.ts`     | 純矩陣運算。                                                                  |
| `engine/interaction.ts`   | pointer/wheel 轉換為元件狀態變更。                                            |
| `engine/layout.ts`        | 宣告式樹準備及正規化。                                                        |
| `engine/carousel.ts`      | 輪播狀態機及計時動畫。                                                        |
| `engine/images.ts`        | 圖片訂閱生命週期。                                                            |
| `engine/text-controls.ts` | DOM 輸入橋接同步。                                                            |
| `engine/events.ts`        | 公共事件及 CanvasView 事件發送。                                              |
| `engine/hit-test.ts`      | 座標解析及命中測試。                                                          |
| `engine/vnodes.ts`        | VNode 樹基本操作（如 layoutGridChildren）。                                   |
| `engine/nodes.ts`         | SceneNode 純判斷及衍生值（如 controlSize）。                                  |
| `engine/state.ts`         | 內部型別、EngineCore 介面及 EngineState 容器。                                |

只需修改元件外觀時，優先編輯對應的 `components/<Component>/<component>.ts` 繪製函式；元件專屬互動邏輯放在同目錄的 `logic.ts`。修改通用佈局、事件、匯出行為時再編輯對應介面卡、`engine.ts` 或 `renderer.ts`。

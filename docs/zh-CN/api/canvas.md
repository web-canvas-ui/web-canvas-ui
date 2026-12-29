---
layout: default
title: 'Canvas'
---

{% raw %}
# `<Canvas>`

Web 适配器的 `staticCache` 可选择启用静态层缓存，仅支持由 Group、Rect、Circle、Text、Button、Switch、Slider、Progress、Input、Checkbox 和 Radio 组成的场景；其他场景回退普通绘制。尺寸、字体、主题变化及显式 `requestRender()` 会使缓存失效。外部代码修改 Canvas 上下文（尤其是裁剪区域）时不要启用此功能。合成时可能产生轻微像素取整差异。

各适配器均可通过 `touchEnabled` 开启内容滚动和触摸拖动行为。React Native 的原生 ScrollView 滚动不受此开关影响。React、Vue、Svelte、Angular 和 uni-app 的 Web 画布开启后，从画布上开始的浏览器页面拖动和双指缩放会被禁用（`touch-action: none`）；画布外的页面滚动不受影响。

Web 端的滑块、滚动条、菜单、下拉列表、GlassTabs 和视频进度条的触摸拖动也由此开关控制；其他原有控件操作以及 React Native 控件操作不受影响。

| 属性                                                          | 类型                                                                                       | 必需 |                                                                                                    默认值 | 说明                                                                                                       |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---: | --------------------------------------------------------------------------------------------------------: | ---------------------------------------------------------------------------------------------------------- |
| `width`                                                       | `number`                                                                                   |   是 |                                                                                                         — | Canvas 逻辑宽度。                                                                                          |
| `height`                                                      | `number`                                                                                   |   是 |                                                                                                         — | Canvas 逻辑高度。                                                                                          |
| 像素比                                                        | 自动                                                                                       |    — | Web 读取 `window.devicePixelRatio`；uni-app x 读取 `uni.getDeviceInfo().devicePixelRatio`；无需传入属性。 | Canvas 绘制分辨率比例。                                                                                    |
| `className`（React/Angular）/ `class`（Vue/Svelte/uni-app x） | `string`                                                                                   |   否 |                                                                                                         — | 外层容器的 CSS class。                                                                                     |
| `style`                                                       | 对应框架的样式对象或字符串                                                                 |   否 |                                                                                                         — | 外层容器样式；容器的 `position`、`width`、`height` 由组件设置。                                            |
| `ariaLabel`                                                   | `string`                                                                                   |   否 |                                                                                                `"Canvas"` | Canvas 的无障碍标签。                                                                                      |
| `accessibility`                                               | `boolean`                                                                                  |   否 |                                                                                                   `false` | 为辅助技术创建 DOM 无障碍控件。                                                                            |
| `staticCache`                                                 | `boolean`                                                                                  |   否 |                                                                                                   `false` | 可选择在局部场景更新时缓存未变化的静态子树。                                                               |
| `touchEnabled`                                                | `boolean`                                                                                  |   否 |                                                                                                   `false` | 开启内容滚动和触摸拖动。                                                                                   |
| `showGridGuides`                                              | `boolean`                                                                                  |   否 |                                                                                                   `false` | 仅开发环境：显示对齐网格和坐标刻度。                                                                       |
| `showComponentBounds`                                         | `boolean`                                                                                  |   否 |                                                                                                   `false` | 仅开发环境：显示组件边框和逻辑尺寸。                                                                       |
| `onReady`                                                     | `() => void`                                                                               |   否 |                                                                                                         — | Web 在 Worker 首次绘制后调用；uni-app x 在 Canvas 引擎初始化后调用。远程媒体可能仍在加载。                 |
| `onFrame`                                                     | `(time: number, context: CanvasFrameContext) => void`                                      |   否 |                                                                                                         — | 在每帧渲染前执行的回调；`time` 为动画帧时间戳，`context` 提供 `deltaTime` 与按 `key` 操作节点的方法。      |
| `onEvent`                                                     | `(event: CanvasUIEvent) => void`                                                           |   否 |                                                                                                         — | Canvas 统一事件入口，接收 `pointerdown`、`pointermove`、`pointerup`、`pointercancel`、`click` 和 `wheel`。 |
| 子组件                                                        | React children / Vue 与 uni-app x 默认 slot / Svelte children / Angular content projection |   否 |                                                                                                         — | Canvas UI 组件树。                                                                                         |

```tsx
<Canvas width={400} height={300} showGridGuides showComponentBounds>
    <Rect x={40} y={40} width={120} height={60} />
</Canvas>
```

Vue 和 uni-app x 使用 `:show-grid-guides="true"`、`:show-component-bounds="true"`；Angular 使用 `[showGridGuides]="true"`、`[showComponentBounds]="true"`。

场景树只接受 Canvas UI 组件，不接受普通宿主 DOM 或框架包装组件；

React 示例：

```tsx
function NameInputs() {
    return (
        <>
            <Input x={40} y={130} width={280} placeholder="请输入姓名" value="Ada" />
            <Button x={340} y={130} text="提交" />
        </>
    );
}

<Canvas width={480} height={220}>
    <Group x={16} y={16}>
        {NameInputs()}
    </Group>
</Canvas>;
```

## Canvas ref

通过组件实例调用以下方法；图片导出方法请参阅[图片导出指南](../guide/export.html)。

| 方法              | 支持的适配器 | 说明                                                                           |
| ----------------- | ------------ | ------------------------------------------------------------------------------ |
| `getCanvas()`     | 所有适配器   | 返回当前画布对象；对象不可用时返回 `null`，具体类型和能力依平台而异。          |
| `getContext()`    | uni-app x    | 无需参数，返回已获取的 2D 绘图上下文；初始化前或卸载后返回 `null`。            |
| `requestRender()` | 所有适配器   | 请求重新绘制场景，无返回值；例如源 Canvas 更新后，可请求使用它的 Canvas 重绘。 |

`getCanvas()` 的返回值：

- iOS 和 Android 返回 `null`。
- React Native；uni-app 不一定返回 null。

按框架习惯获取实例：React 和 React Native 使用 `useRef`，Vue 和 uni-app x 使用 `ref`，
Svelte 使用 `bind:this`，Angular 使用 `@ViewChild`。uni-app x 可从适配器导入
`UniAppCanvasHandle` 作为 ref 类型。

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { Canvas, type CanvasHandle } from '@web-canvas-ui/vue';

const canvasRef = ref<CanvasHandle | null>(null);
function refresh() {
    canvasRef.value?.requestRender();
}
</script>

<template>
    <Canvas ref="canvasRef" :width="320" :height="180" />
    <button @click="refresh">刷新画布</button>
</template>
```

## 帧回调

`onFrame` 会在每帧渲染前执行，接收 `(time, context)`。其中 `context`（`CanvasFrameContext`）提供以下成员：

- `deltaTime`：距上一帧经过的毫秒数（首帧为 `0`，上限钳位为 `100` 毫秒）。
- `renderStats`：最近一次完成的渲染指标，首次渲染前为 `null`。同一渲染器的 `renderId` 每次渲染递增，可跨回调比较以避免重复统计；耗时仅表示 Canvas 渲染，并非浏览器完整帧耗时。若两次回调之间发生多次渲染，只会报告最近一次。
- `getNode(key)`：通过引擎内部索引以 $O(1)$ 复杂度按声明的 `key` 查找已挂载节点。
- `setNodeTransform(key, transform)` / `setNodeTransforms(updates)`：更新带 `key` 节点的变换属性（`x`、`y`、`rotation`、`scaleX`、`scaleY`、`visible`）。Web 适配器无需触发框架重渲染；React Native 通过 React 协调更新。运行时覆写会在后续树协调时保留，直到被清除或节点卸载。变换仍可能需要全画布重绘。
- `clearNodeTransform(key)`：释放节点的运行时变换覆写，使声明式 props 重新生效。
- `requestRender()`：请求重绘场景。React Native 通过 React 协调安排重绘。

```tsx
<Canvas
    width={420}
    height={220}
    onFrame={(_time, frame) => {
        const box = frame.getNode('box');
        const nextX = Number(box?.props.x ?? 0) + frame.deltaTime * 0.05;
        frame.setNodeTransform('box', { x: nextX });
    }}
>
    <Rect key="box" x={0} y={80} width={40} height={40} color="#3b82f6" />
</Canvas>
```

## 事件回调

`onEvent` 事件包含 Canvas 逻辑坐标 `x`/`y`、命中的 `target`（组件 `type` 和用户 `key`；空白处为 `null`）以及命中组件局部坐标 `localX`/`localY`。`wheel` 事件另含 `deltaY`，指针事件另含 `pointerId`。统一的 `click` 只在同一目标按下并释放、移动距离不超过 8 个逻辑像素时触发一次；拖动或取消不会触发。各组件已有的 `onClick`、`onChange` 等回调仍照常执行，`onEvent` 适合处理跨组件的业务逻辑或统一埋点。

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

{% endraw %}

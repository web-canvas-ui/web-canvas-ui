---
layout: default
title: 'Canvas'
---

{% raw %}
# `<Canvas>`

For web adapters, `staticCache` optionally enables static-layer caching. Only scenes containing Group, Rect, Circle, Text, Button, Switch, Slider, Progress, Input, Checkbox and Radio are supported; other scenes fall back to normal drawing. Resizing, font changes, theme changes and explicit `requestRender()` invalidate the cache. Do not enable it when external code modifies the Canvas context, especially its clipping region. Compositing can produce minor pixel-rounding differences.

All adapters use `touchEnabled` to enable content scrolling and touch dragging. React Native's native ScrollView scrolling is unaffected. On React, Vue, Svelte, Angular and uni-app web canvases, enabling it disables browser panning and pinch zoom starting on the Canvas (`touch-action: none`); page scrolling outside the Canvas is unchanged.

On web canvases, the switch also controls touch dragging of sliders, scrollbars, menus, dropdown lists, GlassTabs and video seek bars. Other existing control interactions and React Native control interactions are unaffected.

| Prop                                                         | Type                                                                                           | Required |                                                                                               Default | Description                                                                                                                                      |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | -------: | ----------------------------------------------------------------------------------------------------: | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `width`                                                      | `number`                                                                                       |      Yes |                                                                                                     — | Logical Canvas width.                                                                                                                            |
| `height`                                                     | `number`                                                                                       |      Yes |                                                                                                     — | Logical Canvas height.                                                                                                                           |
| Pixel ratio                                                  | Automatic                                                                                      |        — | Web: `window.devicePixelRatio`; uni-app x: `uni.getDeviceInfo().devicePixelRatio`; no prop is needed. | Canvas rendering resolution ratio.                                                                                                               |
| `className` (React/Angular) / `class` (Vue/Svelte/uni-app x) | `string`                                                                                       |       No |                                                                                                     — | CSS class for the outer container.                                                                                                               |
| `style`                                                      | Framework-specific style object or string                                                      |       No |                                                                                                     — | Style for the outer container; `position`, `width`, and `height` are managed by the component.                                                   |
| `ariaLabel`                                                  | `string`                                                                                       |       No |                                                                                            `"Canvas"` | Accessibility label for the Canvas element.                                                                                                      |
| `accessibility`                                              | `boolean`                                                                                      |       No |                                                                                               `false` | Create DOM-backed accessibility controls for assistive technology.                                                                               |
| `staticCache`                                                | `boolean`                                                                                      |       No |                                                                                               `false` | Opt into caching unchanged static subtrees during partial scene updates.                                                                         |
| `touchEnabled`                                               | `boolean`                                                                                      |       No |                                                                                               `false` | Enable content scrolling and touch dragging.                                                                                                     |
| `showGridGuides`                                             | `boolean`                                                                                      |       No |                                                                                               `false` | Development only: show an alignment grid with coordinate labels.                                                                                 |
| `showComponentBounds`                                        | `boolean`                                                                                      |       No |                                                                                               `false` | Development only: show component outlines and logical dimensions.                                                                                |
| `onReady`                                                    | `() => void`                                                                                   |       No |                                                                                                     — | Web: called after the first Worker render. Uni-app x: called after Canvas engine initialization; remote media may still be loading.              |
| `onFrame`                                                    | `(time: number, context: CanvasFrameContext) => void`                                          |       No |                                                                                                     — | Per-frame callback executed before rendering; `time` is the animation-frame timestamp and `context` provides `deltaTime` and keyed node helpers. |
| `onEvent`                                                    | `(event: CanvasUIEvent) => void`                                                               |       No |                                                                                                     — | Unified event entry point for the Canvas, receiving `pointerdown`, `pointermove`, `pointerup`, `pointercancel`, `click`, and `wheel`.            |
| Children                                                     | React children / Vue and uni-app x default slot / Svelte children / Angular content projection |       No |                                                                                                     — | Canvas UI component tree.                                                                                                                        |

```tsx
<Canvas width={400} height={300} showGridGuides showComponentBounds>
    <Rect x={40} y={40} width={120} height={60} />
</Canvas>
```

In Vue and uni-app x, use `:show-grid-guides="true"` and `:show-component-bounds="true"`; in Angular, use `[showGridGuides]="true"` and `[showComponentBounds]="true"`.

The scene tree accepts Canvas UI components, not ordinary host DOM or framework wrapper components.

Example in React:

```tsx
function NameInputs() {
    return (
        <>
            <Input x={40} y={130} width={280} placeholder="Type a name..." value="Ada" />
            <Button x={340} y={130} text="Submit" />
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

Call these methods on the component instance. For image export methods, see the
[image export guide](../guide/export.html).

| Method            | Adapters  | Description                                                                                                              |
| ----------------- | --------- | ------------------------------------------------------------------------------------------------------------------------ |
| `getCanvas()`     | All       | Returns the current canvas object, or `null` when unavailable. Its type and capabilities depend on the platform.         |
| `getContext()`    | uni-app x | Takes no arguments and returns the acquired 2D drawing context, or `null` before initialization or after unmount.        |
| `requestRender()` | All       | Requests a scene redraw and returns no value. For example, request a redraw of a Canvas after its source Canvas updates. |

`getCanvas()` return values:

- **React Native**: Returns `null` on iOS and Android.
- **uni-app**: Does not necessarily return `null`.

Access the instance using `useRef` in React and React Native, `ref` in Vue and uni-app x, `bind:this`
in Svelte, or `@ViewChild` in Angular. Uni-app x exports `UniAppCanvasHandle` for the ref type.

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
    <button @click="refresh">Refresh canvas</button>
</template>
```

## Frame callback

`onFrame` runs before the scene renders each frame and receives `(time, context)`. `context` (`CanvasFrameContext`) exposes:

- `deltaTime`: Milliseconds elapsed since the previous frame (`0` on the first frame, clamped to `100` ms).
- `renderStats`: Metrics from the latest completed render, or `null` before the first render. `renderId` increases for each render of the same renderer; compare it across callbacks to avoid counting the same render repeatedly. The duration measures Canvas rendering, not the complete browser frame. Only the latest render is reported if multiple renders occur between callbacks.
- `getNode(key)`: Looks up a mounted node by its declared `key` in $O(1)$ time via the engine index.
- `setNodeTransform(key, transform)` / `setNodeTransforms(updates)`: Updates transform props (`x`, `y`, `rotation`, `scaleX`, `scaleY`, `visible`) on keyed nodes. Web adapters do this without framework re-renders; React Native uses React reconciliation. Runtime overrides are preserved across reconciliations until cleared or unmounted. Transform changes can still require a full Canvas repaint.
- `clearNodeTransform(key)`: Releases a node's runtime transform override so its declarative props take effect again.
- `requestRender()`: Requests a scene redraw. React Native schedules it through React reconciliation.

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

## Event callback

`onEvent` payloads include the Canvas logical coordinates `x`/`y`, the hit `target` (the component's `type` and user `key`; `null` on empty space), and the hit component's local coordinates `localX`/`localY`. `wheel` events additionally expose `deltaY`, and pointer events expose `pointerId`. The unified `click` fires only when the same target is pressed and released with movement no greater than 8 logical pixels; drags or cancellations do not emit `click`. Existing per-component callbacks such as `onClick` and `onChange` still run as usual; `onEvent` is best suited for cross-component logic or unified analytics.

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
